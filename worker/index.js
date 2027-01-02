/* Worker de "Mi alimentación": sirve la app (carpeta app/) y la API de sincronización entre equipos.
 *
 * Privacidad: el navegador cifra cada sección con una llave que sale del código de sincronización
 * (AES-GCM). Aquí solo llegan datos cifrados y un "token" derivado del código; en la base se guarda
 * el SHA-256 de ese token. Ni el código ni los datos legibles pasan por el servidor.
 *
 * API (cabecera Authorization: Bearer <token>):
 *   GET  /api/sync            → {claves: {clave: t}}  (qué secciones hay y su fecha, sin datos)
 *   GET  /api/sync/<clave>    → {t, partes: [texto cifrado, ...]}
 *   PUT  /api/sync/<clave>    ← {t, partes}  (solo guarda si t es más nuevo que lo guardado)
 *   GET  /api/estado          → {activa: true/false}
 *
 * Versión 2 (Etapa 2, auditoría E1 · bloque 1): el SERVIDOR numera las revisiones; la hora del equipo no decide nada.
 *   GET  /api/sync2           → {revs: {clave: rev}}
 *   GET  /api/sync2/<clave>   → {rev, partes}
 *   PUT  /api/sync2/<clave>   ← {base, partes}  → guarda como rev = base + 1 solo si la revisión actual es `base`;
 *                                si otro equipo guardó antes → 409 {rev} (el equipo baja, combina y vuelve a subir).
 *   La comparación es atómica: las partes de cada revisión tienen clave primaria (cuenta, clave, rev, n), así dos
 *   escrituras con la misma base chocan en la base de datos y solo una entra. Cuando una cuenta ya usa la versión 2,
 *   la versión 1 queda de solo lectura (PUT → 410: «actualiza la app») para que un equipo con la app vieja no pise nada.
 *
 * Cuentas de prueba (usuario y contraseña, administrador, sugerencias): ver worker/acceso.js.
 */
import { ESQUEMA_ACCESO, apiAcceso, puerta } from "./acceso.js";
import { recetaEnlace } from "./receta.js";
import { fotoPrueba } from "./fotos.js";
import { apiFotos, buscaLote } from "./fotos_reales.js";
import { apiDictado } from "./dictado.js";
const CLAVES = ["perfil","prefs","tiendas","alimentos","precios","recetas","plan","registro","compras","despensa"];
const MAX_PARTE = 900_000;          // caracteres por fila (D1 admite filas de hasta ~2 MB)
const MAX_PARTES = 12;              // por sección
const MAX_CUENTA = 30_000_000;      // caracteres en total por cuenta

const ESQUEMA = [
  `CREATE TABLE IF NOT EXISTS sync_seccion (cuenta TEXT NOT NULL, clave TEXT NOT NULL, t INTEGER NOT NULL,
     partes INTEGER NOT NULL, tam INTEGER NOT NULL, actualizado TEXT NOT NULL, PRIMARY KEY (cuenta, clave))`,
  `CREATE TABLE IF NOT EXISTS sync_parte (cuenta TEXT NOT NULL, clave TEXT NOT NULL, n INTEGER NOT NULL,
     datos TEXT NOT NULL, PRIMARY KEY (cuenta, clave, n))`,
  `CREATE TABLE IF NOT EXISTS sync2_seccion (cuenta TEXT NOT NULL, clave TEXT NOT NULL, rev INTEGER NOT NULL,
     partes INTEGER NOT NULL, tam INTEGER NOT NULL, actualizado TEXT NOT NULL, PRIMARY KEY (cuenta, clave))`,
  `CREATE TABLE IF NOT EXISTS sync2_parte (cuenta TEXT NOT NULL, clave TEXT NOT NULL, rev INTEGER NOT NULL, n INTEGER NOT NULL,
     datos TEXT NOT NULL, PRIMARY KEY (cuenta, clave, rev, n))`,
  // 8.ª ronda (R7-05): versión MÍNIMA del protocolo de escritura de cada cuenta (la más alta que ya escribió)
  `CREATE TABLE IF NOT EXISTS sync2_proto (cuenta TEXT NOT NULL PRIMARY KEY, minimo INTEGER NOT NULL, actualizado TEXT NOT NULL)`,
];
let esquemaListo = false;

const json = (obj, status = 200) => new Response(JSON.stringify(obj), {
  status, headers: {"content-type": "application/json; charset=utf-8", "cache-control": "no-store"}});

async function sha256hex(texto){
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto));
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, "0")).join("");
}

/* 13.ª ronda: «1».. «9999» activa el mínimo global; vacío, ausente o cualquier otro valor = inactivo (0) */
const protoMinimoGlobal = env => /^[1-9]\d{0,3}$/.test(String((env && env.PROTO_MINIMO_GLOBAL) || "")) ? Number(env.PROTO_MINIMO_GLOBAL) : 0;
export async function api(request, env){
  const url = new URL(request.url);
  const ruta = url.pathname.replace(/\/+$/, "");
  if(!env.DB) return ruta === "/api/estado" ? json({activa: false}) : json({error: "La sincronización aún no está activada."}, 503);
  if(ruta === "/api/estado") return json({activa: true});
  if(!esquemaListo){ await env.DB.batch(ESQUEMA.concat(ESQUEMA_ACCESO).map(q => env.DB.prepare(q))); esquemaListo = true; }
  const acceso = await apiAcceso(request, env, ruta);
  if(acceso) return acceso;
  if(ruta === "/api/receta-enlace") return recetaEnlace(request, env);
  const fotos = await apiFotos(request, env, ruta);
  if(fotos) return fotos;
  const dictado = await apiDictado(request, env, ruta);
  if(dictado) return dictado;
  if(ruta === "/api/foto-prueba" || ruta === "/api/foto-prueba/lista") return fotoPrueba(request, env, ruta, url);

  const token = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if(!/^[a-f0-9]{64}$/.test(token)) return json({error: "Falta el código de sincronización."}, 401);
  const cuenta = await sha256hex("cuenta:" + token);

  const m2 = ruta.match(/^\/api\/sync2(?:\/([a-z]+))?$/);
  if(m2) return sync2(request, env, cuenta, m2[1]);
  const m = ruta.match(/^\/api\/sync(?:\/([a-z]+))?$/);
  if(!m) return json({error: "No existe."}, 404);
  const clave = m[1];

  if(!clave){
    if(request.method !== "GET") return json({error: "Método no permitido."}, 405);
    const {results} = await env.DB.prepare("SELECT clave, t FROM sync_seccion WHERE cuenta = ?").bind(cuenta).all();
    return json({claves: Object.fromEntries(results.map(r => [r.clave, r.t]))});
  }
  if(!CLAVES.includes(clave)) return json({error: "Sección desconocida."}, 400);

  if(request.method === "GET"){
    const sec = await env.DB.prepare("SELECT t, partes FROM sync_seccion WHERE cuenta = ? AND clave = ?").bind(cuenta, clave).first();
    if(!sec) return json({error: "Sin datos."}, 404);
    const {results} = await env.DB.prepare("SELECT n, datos FROM sync_parte WHERE cuenta = ? AND clave = ? ORDER BY n").bind(cuenta, clave).all();
    return json({t: sec.t, partes: results.map(r => r.datos)});
  }

  if(request.method === "PUT"){
    /* 13.ª ronda: con el mínimo GLOBAL activo, la sincronización v1 (apps muy antiguas, sin x-ma-proto) tampoco escribe */
    if(protoMinimoGlobal(env)) return json({error: "Esta versión de la app es antigua: recarga la página para actualizarla. No se guardó nada.", minimo: protoMinimoGlobal(env)}, 426);
    const v2 = await env.DB.prepare("SELECT COUNT(*) AS n FROM sync2_seccion WHERE cuenta = ?").bind(cuenta).first();
    if(v2 && v2.n > 0) return json({error: "Actualiza la app (recarga la página) para seguir sincronizando."}, 410);
    let cuerpo;
    try { cuerpo = await request.json(); } catch(e){ return json({error: "Cuerpo inválido."}, 400); }
    const t = Number(cuerpo && cuerpo.t), partes = cuerpo && cuerpo.partes;
    if(!Number.isSafeInteger(t) || t <= 0 || !Array.isArray(partes) || !partes.length || partes.length > MAX_PARTES
       || partes.some(p => typeof p !== "string" || !p.length || p.length > MAX_PARTE || !/^[A-Za-z0-9+/=.]+$/.test(p)))
      return json({error: "Datos inválidos."}, 400);
    const tam = partes.reduce((a, p) => a + p.length, 0);
    const prev = await env.DB.prepare("SELECT t FROM sync_seccion WHERE cuenta = ? AND clave = ?").bind(cuenta, clave).first();
    if(prev && prev.t >= t) return json({error: "Hay una versión más nueva.", t: prev.t}, 409);
    const otros = await env.DB.prepare("SELECT COALESCE(SUM(tam),0) AS s FROM sync_seccion WHERE cuenta = ? AND clave <> ?").bind(cuenta, clave).first();
    if(otros.s + tam > MAX_CUENTA) return json({error: "La cuenta superó el espacio permitido."}, 413);
    const ahora = new Date().toISOString();
    await env.DB.batch([
      env.DB.prepare("DELETE FROM sync_parte WHERE cuenta = ? AND clave = ?").bind(cuenta, clave),
      ...partes.map((p, n) => env.DB.prepare("INSERT INTO sync_parte (cuenta, clave, n, datos) VALUES (?, ?, ?, ?)").bind(cuenta, clave, n, p)),
      env.DB.prepare(`INSERT INTO sync_seccion (cuenta, clave, t, partes, tam, actualizado) VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT (cuenta, clave) DO UPDATE SET t = excluded.t, partes = excluded.partes, tam = excluded.tam, actualizado = excluded.actualizado`)
        .bind(cuenta, clave, t, partes.length, tam, ahora),
    ]);
    return json({ok: true, t});
  }
  return json({error: "Método no permitido."}, 405);
}

const partesValidas = partes => Array.isArray(partes) && partes.length && partes.length <= MAX_PARTES
  && !partes.some(p => typeof p !== "string" || !p.length || p.length > MAX_PARTE || !/^[A-Za-z0-9+/=.]+$/.test(p));

async function sync2(request, env, cuenta, clave){
  if(!clave){
    if(request.method !== "GET") return json({error: "Método no permitido."}, 405);
    const {results} = await env.DB.prepare("SELECT clave, rev FROM sync2_seccion WHERE cuenta = ?").bind(cuenta).all();
    return json({revs: Object.fromEntries(results.map(r => [r.clave, r.rev]))});
  }
  if(!CLAVES.includes(clave)) return json({error: "Sección desconocida."}, 400);
  if(request.method === "GET"){
    const sec = await env.DB.prepare("SELECT rev, partes FROM sync2_seccion WHERE cuenta = ? AND clave = ?").bind(cuenta, clave).first();
    if(!sec) return json({error: "Sin datos."}, 404);
    const {results} = await env.DB.prepare("SELECT n, datos FROM sync2_parte WHERE cuenta = ? AND clave = ? AND rev = ? ORDER BY n")
      .bind(cuenta, clave, sec.rev).all();
    // otro equipo guardó justo entre las dos lecturas: se pide reintentar (nunca se entrega una mezcla de revisiones)
    if(results.length !== sec.partes) return json({error: "Cambió mientras se leía; reintenta.", rev: sec.rev}, 409);
    return json({rev: sec.rev, partes: results.map(r => r.datos)});
  }
  if(request.method === "PUT"){
    /* 8.ª ronda (R7-05): una app ANTIGUA (sin cabecera x-ma-proto, o con una versión menor que la que ya escribió en esta
       cuenta) no puede escribir: se responde 426 y no se guarda nada. Así una pestaña o un teléfono sin actualizar no
       pisa lo que guardó la versión nueva aunque no coopere. Leer sigue permitido. */
    const proto = /^\d{1,4}$/.test(request.headers.get("x-ma-proto") || "") ? Number(request.headers.get("x-ma-proto")) : 0;
    /* 13.ª ronda (preparado, NO activo): mínimo GLOBAL de protocolo para TODAS las cuentas, desde la variable
       PROTO_MINIMO_GLOBAL del Worker. Sin la variable (como hoy en producción) no hace nada. Se rechaza ANTES de leer el
       cuerpo: nada se guarda; leer sigue permitido; la app conserva lo pendiente (SYNC.sucio) y lo sube al actualizarse. */
    const glob = protoMinimoGlobal(env);
    if(glob && proto < glob) return json({error: "Esta versión de la app es antigua: recarga la página para actualizarla. No se guardó nada.", minimo: glob}, 426);
    const pr = await env.DB.prepare("SELECT minimo FROM sync2_proto WHERE cuenta = ?").bind(cuenta).first();
    if(pr && proto < pr.minimo) return json({error: "Esta versión de la app es antigua: recarga la página para actualizarla. No se guardó nada.", minimo: pr.minimo}, 426);
    let cuerpo;
    try { cuerpo = await request.json(); } catch(e){ return json({error: "Cuerpo inválido."}, 400); }
    const base = cuerpo && cuerpo.base, partes = cuerpo && cuerpo.partes;   // número entero, no texto
    if(!Number.isSafeInteger(base) || base < 0 || !partesValidas(partes)) return json({error: "Datos inválidos."}, 400);
    const prev = await env.DB.prepare("SELECT rev FROM sync2_seccion WHERE cuenta = ? AND clave = ?").bind(cuenta, clave).first();
    const actual = prev ? prev.rev : 0;
    if(actual !== base) return json({error: "Otro equipo guardó antes.", rev: actual}, 409);
    const tam = partes.reduce((a, p) => a + p.length, 0);
    const o1 = await env.DB.prepare("SELECT COALESCE(SUM(tam),0) AS s FROM sync_seccion WHERE cuenta = ?").bind(cuenta).first();
    const o2 = await env.DB.prepare("SELECT COALESCE(SUM(tam),0) AS s FROM sync2_seccion WHERE cuenta = ? AND clave <> ?").bind(cuenta, clave).first();
    if(o1.s + o2.s + tam > MAX_CUENTA) return json({error: "La cuenta superó el espacio permitido."}, 413);
    const rev = base + 1, ahora = new Date().toISOString();
    try {
      await env.DB.batch([
        // si otro equipo ya escribió la revisión base+1, esta inserción choca con la clave primaria y nada se guarda
        ...partes.map((p, n) => env.DB.prepare("INSERT INTO sync2_parte (cuenta, clave, rev, n, datos) VALUES (?, ?, ?, ?, ?)").bind(cuenta, clave, rev, n, p)),
        env.DB.prepare(`INSERT INTO sync2_seccion (cuenta, clave, rev, partes, tam, actualizado) VALUES (?, ?, ?, ?, ?, ?)
          ON CONFLICT (cuenta, clave) DO UPDATE SET rev = excluded.rev, partes = excluded.partes, tam = excluded.tam, actualizado = excluded.actualizado`)
          .bind(cuenta, clave, rev, partes.length, tam, ahora),
      ]);
    } catch(e){
      const ya = await env.DB.prepare("SELECT rev FROM sync2_seccion WHERE cuenta = ? AND clave = ?").bind(cuenta, clave).first();
      return json({error: "Otro equipo guardó antes.", rev: ya ? ya.rev : 0}, 409);
    }
    await env.DB.prepare("DELETE FROM sync2_parte WHERE cuenta = ? AND clave = ? AND rev < ?").bind(cuenta, clave, rev - 1).run();
    if(proto > (pr ? pr.minimo : 0)) await env.DB.prepare(`INSERT INTO sync2_proto (cuenta, minimo, actualizado) VALUES (?, ?, ?)
      ON CONFLICT (cuenta) DO UPDATE SET minimo = MAX(minimo, excluded.minimo), actualizado = excluded.actualizado`).bind(cuenta, proto, ahora).run();
    return json({ok: true, rev});
  }
  return json({error: "Método no permitido."}, 405);
}

export default {
  async fetch(request, env){
    const url = new URL(request.url);
    if(url.pathname.startsWith("/api/")){
      try { return await api(request, env); }
      catch(e){ return json({error: "Error del servidor."}, 500); }
    }
    try { const p = await puerta(request, env); if(p) return p; }
    catch(e){ return new Response("Error del servidor.", {status: 500}); }
    return env.ASSETS.fetch(request);
  },
  // Cron cada 10 min (wrangler.jsonc → triggers): 3 opciones de foto para 1 receta más, revisadas solas (tope diario gratis).
  async scheduled(evento, env, ctx){
    if(env.DB) ctx.waitUntil(buscaLote(env));
  }
};
