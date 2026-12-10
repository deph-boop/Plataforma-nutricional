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
];
let esquemaListo = false;

const json = (obj, status = 200) => new Response(JSON.stringify(obj), {
  status, headers: {"content-type": "application/json; charset=utf-8", "cache-control": "no-store"}});

async function sha256hex(texto){
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto));
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, "0")).join("");
}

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
