/* Cuentas de prueba de "Mi alimentación": usuario + contraseña, un administrador y sugerencias.
 *
 * - Mientras no exista ninguna cuenta, el sitio sigue abierto. La primera cuenta (administrador) se crea en
 *   /ingresar con un código de un solo uso: aquí solo está su SHA-256 (el código no está en el repositorio).
 *   Apenas existe una cuenta, el sitio pide usuario y contraseña para todo (páginas y datos).
 * - Contraseñas: PBKDF2-SHA-256 con 100.000 vueltas y sal aleatoria; nunca se guardan legibles.
 * - Sesión: cookie HttpOnly + Secure + SameSite=Lax con un token aleatorio; en la base solo su SHA-256. Dura 30 días.
 * - Límite: 8 intentos fallidos por usuario o por IP cada 15 minutos.
 * - Sugerencias: cualquier cuenta puede enviar; solo el administrador las lee.
 *
 * API (JSON):
 *   GET  /api/auth/yo                        → {usuario, rol} | 401   ·   {abierto: true} si aún no hay cuentas
 *   POST /api/auth/ingresar      {usuario, clave}
 *   POST /api/auth/salir
 *   POST /api/auth/primer-admin  {codigo, usuario, clave}      (solo si no hay ninguna cuenta)
 *   POST /api/auth/clave         {actual, nueva}
 *   POST /api/sugerencias        {texto, pantalla}
 *   GET  /api/admin/usuarios     ·  POST /api/admin/usuarios {usuarios: ["ana", ...], clave?}
 *   POST /api/admin/usuarios/<u>/clave        → nueva contraseña generada
 *   POST /api/admin/usuarios/<u>/activo {activo}
 *   GET  /api/admin/sugerencias  ·  POST /api/admin/sugerencias/<id>/leida {leida}
 */
const HASH_CODIGO_INICIAL = "5658e8b49f504b68576e2724ea4c11cf70a906821cf1b7bba2201f88d9d5c473";
const VUELTAS = 100_000;
const DURA_SESION = 30 * 24 * 3600;          // segundos
const MAX_FALLOS = 8, VENTANA_FALLOS = 15 * 60;
const MAX_USUARIOS = 100;
const MAX_SUGERENCIAS_DIA = 30;
const COOKIE = "ma_s";
const RE_USUARIO = /^[a-z0-9][a-z0-9._-]{2,29}$/;

export const ESQUEMA_ACCESO = [
  `CREATE TABLE IF NOT EXISTS usuario (usuario TEXT PRIMARY KEY, hash TEXT NOT NULL, sal TEXT NOT NULL,
     rol TEXT NOT NULL DEFAULT 'usuario', activo INTEGER NOT NULL DEFAULT 1, creado TEXT NOT NULL, ultimo_ingreso TEXT)`,
  `CREATE TABLE IF NOT EXISTS sesion (hash TEXT PRIMARY KEY, usuario TEXT NOT NULL, expira INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS ingreso_fallido (clave TEXT NOT NULL, t INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS sugerencia (id INTEGER PRIMARY KEY AUTOINCREMENT, usuario TEXT NOT NULL, texto TEXT NOT NULL,
     pantalla TEXT, creada TEXT NOT NULL, leida INTEGER NOT NULL DEFAULT 0)`,
];

const enc = t => new TextEncoder().encode(t);
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
const deHex = h => new Uint8Array(h.match(/../g).map(x => parseInt(x, 16)));
const ahora = () => Math.floor(Date.now() / 1000);
export const json = (obj, status = 200, extra = {}) => new Response(JSON.stringify(obj), {
  status, headers: Object.assign({"content-type": "application/json; charset=utf-8", "cache-control": "no-store"}, extra)});

async function sha256(t){ return hex(await crypto.subtle.digest("SHA-256", enc(t))); }
async function derivar(clave, salHex){
  const k = await crypto.subtle.importKey("raw", enc(clave), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({name: "PBKDF2", hash: "SHA-256", salt: deHex(salHex), iterations: VUELTAS}, k, 256));
}
function iguales(a, b){                      // comparación en tiempo constante
  if(typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let d = 0; for(let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0;
}
const aleatorio = n => hex(crypto.getRandomValues(new Uint8Array(n)));
/* Contraseña legible: 12 letras y números sin confundibles (0/O, 1/l/I) ≈ 59 bits */
export function claveNueva(){
  const A = "abcdefghjkmnpqrstuvwxyz23456789", out = [];
  while(out.length < 12){ const b = crypto.getRandomValues(new Uint8Array(1))[0]; if(b < 248) out.push(A[b % 31]); }
  return out.slice(0, 4).join("") + "-" + out.slice(4, 8).join("") + "-" + out.slice(8).join("");
}
const claveValida = c => typeof c === "string" && c.length >= 8 && c.length <= 200;

let hayCuentasCache = false;
export async function hayCuentas(env){
  if(hayCuentasCache) return true;
  if(!env.DB) return false;
  try{
    const r = await env.DB.prepare("SELECT COUNT(*) AS n FROM usuario").first();
    hayCuentasCache = !!(r && r.n > 0);
  }catch(e){ return false; }               // la tabla aún no existe
  return hayCuentasCache;
}
export function _reiniciaCache(){ hayCuentasCache = false; }

function leeCookie(request){
  const c = request.headers.get("cookie") || "";
  const m = c.match(new RegExp("(?:^|;\\s*)" + COOKIE + "=([a-f0-9]{64})"));
  return m ? m[1] : null;
}
const cookieSesion = (token, max) => `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${max}`;

/* Cuenta de la sesión de esta petición, o null */
export async function sesionDe(request, env){
  const token = leeCookie(request); if(!token || !env.DB) return null;
  const h = await sha256("sesion:" + token);
  const r = await env.DB.prepare(`SELECT u.usuario, u.rol FROM sesion s JOIN usuario u ON u.usuario = s.usuario
    WHERE s.hash = ? AND s.expira > ? AND u.activo = 1`).bind(h, ahora()).first();
  return r || null;
}
async function abreSesion(env, usuario){
  const token = aleatorio(32), h = await sha256("sesion:" + token), t = ahora();
  await env.DB.batch([
    env.DB.prepare("DELETE FROM sesion WHERE expira < ?").bind(t),
    env.DB.prepare("INSERT INTO sesion (hash, usuario, expira) VALUES (?, ?, ?)").bind(h, usuario, t + DURA_SESION),
    env.DB.prepare("UPDATE usuario SET ultimo_ingreso = ? WHERE usuario = ?").bind(new Date().toISOString(), usuario),
  ]);
  return cookieSesion(token, DURA_SESION);
}
async function creaUsuario(env, usuario, clave, rol){
  const sal = aleatorio(16), hash = await derivar(clave, sal);
  await env.DB.prepare("INSERT INTO usuario (usuario, hash, sal, rol, activo, creado) VALUES (?, ?, ?, ?, 1, ?)")
    .bind(usuario, hash, sal, rol, new Date().toISOString()).run();
}
async function cuerpo(request){
  if(!/application\/json/i.test(request.headers.get("content-type") || "")) return null;   // evita formularios de otros sitios
  try{ return await request.json(); }catch(e){ return null; }
}
const normUsuario = u => typeof u === "string" ? u.trim().toLowerCase() : "";

/* Atiende /api/auth/*, /api/sugerencias y /api/admin/*. Devuelve null si la ruta no es de acceso. */
export async function apiAcceso(request, env, ruta){
  if(!/^\/api\/(auth|sugerencias|admin)(\/|$)/.test(ruta)) return null;
  if(!env.DB) return json({error: "Las cuentas aún no están activadas."}, 503);
  const M = request.method;

  if(ruta === "/api/auth/yo"){
    if(!(await hayCuentas(env))) return json({abierto: true});
    const s = await sesionDe(request, env);
    return s ? json({usuario: s.usuario, rol: s.rol}) : json({error: "Sin sesión."}, 401);
  }

  if(ruta === "/api/auth/primer-admin" && M === "POST"){
    const b = await cuerpo(request); if(!b) return json({error: "Datos inválidos."}, 400);
    if(await hayCuentas(env)) return json({error: "Ya existe una cuenta de administrador."}, 409);
    const ip = request.headers.get("cf-connecting-ip") || "ip?";
    if(await bloqueado(env, ["ip:" + ip])) return json({error: "Demasiados intentos. Espera 15 minutos."}, 429);
    if(!iguales(await sha256(String(b.codigo || "").trim().toUpperCase()), env.CODIGO_INICIAL_SHA256 || HASH_CODIGO_INICIAL)){
      await anotaFallo(env, ["ip:" + ip]); return json({error: "El código no es correcto."}, 403); }
    const u = normUsuario(b.usuario);
    if(!RE_USUARIO.test(u)) return json({error: "Usuario: 3 a 30 letras minúsculas, números, punto o guion."}, 400);
    if(!claveValida(b.clave)) return json({error: "La contraseña debe tener al menos 8 caracteres."}, 400);
    await creaUsuario(env, u, b.clave, "admin"); hayCuentasCache = true;
    return json({ok: true, usuario: u, rol: "admin"}, 200, {"set-cookie": await abreSesion(env, u)});
  }

  if(ruta === "/api/auth/ingresar" && M === "POST"){
    const b = await cuerpo(request); if(!b) return json({error: "Datos inválidos."}, 400);
    const u = normUsuario(b.usuario), ip = request.headers.get("cf-connecting-ip") || "ip?";
    const claves = ["u:" + u, "ip:" + ip];
    if(await bloqueado(env, claves)) return json({error: "Demasiados intentos. Espera 15 minutos."}, 429);
    const r = RE_USUARIO.test(u) ? await env.DB.prepare("SELECT hash, sal, activo FROM usuario WHERE usuario = ?").bind(u).first() : null;
    const ok = r && r.activo === 1 && claveValida(b.clave) && iguales(await derivar(b.clave, r.sal), r.hash);
    if(!ok){ await anotaFallo(env, claves); return json({error: "Usuario o contraseña incorrectos."}, 401); }
    return json({ok: true}, 200, {"set-cookie": await abreSesion(env, u)});
  }

  if(ruta === "/api/auth/salir" && M === "POST"){
    const token = leeCookie(request);
    if(token) await env.DB.prepare("DELETE FROM sesion WHERE hash = ?").bind(await sha256("sesion:" + token)).run();
    return json({ok: true}, 200, {"set-cookie": cookieSesion("", 0)});
  }

  // desde aquí, todo necesita sesión
  const s = await sesionDe(request, env);
  if(!s) return json({error: "Inicia sesión."}, 401);

  if(ruta === "/api/auth/clave" && M === "POST"){
    const b = await cuerpo(request); if(!b) return json({error: "Datos inválidos."}, 400);
    const r = await env.DB.prepare("SELECT hash, sal FROM usuario WHERE usuario = ?").bind(s.usuario).first();
    if(!claveValida(b.actual) || !iguales(await derivar(b.actual, r.sal), r.hash)) return json({error: "La contraseña actual no es correcta."}, 403);
    if(!claveValida(b.nueva)) return json({error: "La nueva contraseña debe tener al menos 8 caracteres."}, 400);
    const sal = aleatorio(16);
    await env.DB.batch([
      env.DB.prepare("UPDATE usuario SET hash = ?, sal = ? WHERE usuario = ?").bind(await derivar(b.nueva, sal), sal, s.usuario),
      env.DB.prepare("DELETE FROM sesion WHERE usuario = ?").bind(s.usuario),
    ]);
    return json({ok: true}, 200, {"set-cookie": await abreSesion(env, s.usuario)});
  }

  if(ruta === "/api/sugerencias" && M === "POST"){
    const b = await cuerpo(request); if(!b) return json({error: "Datos inválidos."}, 400);
    const texto = typeof b.texto === "string" ? b.texto.trim() : "";
    if(texto.length < 3 || texto.length > 3000) return json({error: "Escribe entre 3 y 3.000 caracteres."}, 400);
    const desde = new Date(Date.now() - 86400_000).toISOString();
    const c = await env.DB.prepare("SELECT COUNT(*) AS n FROM sugerencia WHERE usuario = ? AND creada > ?").bind(s.usuario, desde).first();
    if(c.n >= MAX_SUGERENCIAS_DIA) return json({error: "Llegaste al máximo de sugerencias por hoy. ¡Gracias!"}, 429);
    const pantalla = typeof b.pantalla === "string" ? b.pantalla.slice(0, 40) : null;
    await env.DB.prepare("INSERT INTO sugerencia (usuario, texto, pantalla, creada) VALUES (?, ?, ?, ?)")
      .bind(s.usuario, texto, pantalla, new Date().toISOString()).run();
    return json({ok: true});
  }

  if(ruta.startsWith("/api/admin")){
    if(s.rol !== "admin") return json({error: "Solo el administrador."}, 403);

    if(ruta === "/api/admin/usuarios" && M === "GET"){
      const {results} = await env.DB.prepare(`SELECT u.usuario, u.rol, u.activo, u.creado, u.ultimo_ingreso,
        (SELECT COUNT(*) FROM sugerencia g WHERE g.usuario = u.usuario) AS sugerencias FROM usuario u ORDER BY u.creado`).all();
      return json({usuarios: results, maximo: MAX_USUARIOS});
    }
    if(ruta === "/api/admin/usuarios" && M === "POST"){
      const b = await cuerpo(request); if(!b || !Array.isArray(b.usuarios)) return json({error: "Datos inválidos."}, 400);
      const nombres = [...new Set(b.usuarios.map(normUsuario))];
      if(!nombres.length || nombres.length > 30) return json({error: "Entre 1 y 30 cuentas a la vez."}, 400);
      const malo = nombres.find(u => !RE_USUARIO.test(u));
      if(malo !== undefined) return json({error: `"${malo}" no sirve: 3 a 30 letras minúsculas, números, punto o guion.`}, 400);
      if(b.clave != null && !claveValida(b.clave)) return json({error: "La contraseña debe tener al menos 8 caracteres."}, 400);
      const tot = await env.DB.prepare("SELECT COUNT(*) AS n FROM usuario").first();
      if(tot.n + nombres.length > MAX_USUARIOS) return json({error: `Máximo ${MAX_USUARIOS} cuentas.`}, 400);
      const ph = nombres.map(() => "?").join(",");
      const {results: ya} = await env.DB.prepare(`SELECT usuario FROM usuario WHERE usuario IN (${ph})`).bind(...nombres).all();
      if(ya.length) return json({error: "Ya existe: " + ya.map(r => r.usuario).join(", ")}, 409);
      const creadas = [];
      for(const u of nombres){ const clave = b.clave || claveNueva(); await creaUsuario(env, u, clave, "usuario"); creadas.push({usuario: u, clave}); }
      return json({creadas});
    }
    let m = ruta.match(/^\/api\/admin\/usuarios\/([a-z0-9._-]{3,30})\/(clave|activo)$/);
    if(m && M === "POST"){
      const u = m[1], r = await env.DB.prepare("SELECT rol FROM usuario WHERE usuario = ?").bind(u).first();
      if(!r) return json({error: "No existe esa cuenta."}, 404);
      if(m[2] === "clave"){
        const clave = claveNueva(), sal = aleatorio(16);
        await env.DB.batch([
          env.DB.prepare("UPDATE usuario SET hash = ?, sal = ? WHERE usuario = ?").bind(await derivar(clave, sal), sal, u),
          env.DB.prepare("DELETE FROM sesion WHERE usuario = ?").bind(u),
        ]);
        return json({usuario: u, clave});
      }
      const b = await cuerpo(request); if(!b || typeof b.activo !== "boolean") return json({error: "Datos inválidos."}, 400);
      if(u === s.usuario) return json({error: "No puedes desactivar tu propia cuenta."}, 400);
      await env.DB.batch([
        env.DB.prepare("UPDATE usuario SET activo = ? WHERE usuario = ?").bind(b.activo ? 1 : 0, u),
        ...(b.activo ? [] : [env.DB.prepare("DELETE FROM sesion WHERE usuario = ?").bind(u)]),
      ]);
      return json({ok: true});
    }
    if(ruta === "/api/admin/sugerencias" && M === "GET"){
      const {results} = await env.DB.prepare("SELECT id, usuario, texto, pantalla, creada, leida FROM sugerencia ORDER BY id DESC LIMIT 500").all();
      return json({sugerencias: results});
    }
    m = ruta.match(/^\/api\/admin\/sugerencias\/(\d+)\/leida$/);
    if(m && M === "POST"){
      const b = await cuerpo(request); if(!b || typeof b.leida !== "boolean") return json({error: "Datos inválidos."}, 400);
      await env.DB.prepare("UPDATE sugerencia SET leida = ? WHERE id = ?").bind(b.leida ? 1 : 0, Number(m[1])).run();
      return json({ok: true});
    }
  }
  return json({error: "No existe."}, 404);
}

async function bloqueado(env, claves){
  const desde = ahora() - VENTANA_FALLOS;
  for(const c of claves){
    const r = await env.DB.prepare("SELECT COUNT(*) AS n FROM ingreso_fallido WHERE clave = ? AND t > ?").bind(c, desde).first();
    if(r.n >= MAX_FALLOS) return true;
  }
  return false;
}
async function anotaFallo(env, claves){
  const t = ahora();
  await env.DB.batch([
    env.DB.prepare("DELETE FROM ingreso_fallido WHERE t < ?").bind(t - VENTANA_FALLOS),
    ...claves.map(c => env.DB.prepare("INSERT INTO ingreso_fallido (clave, t) VALUES (?, ?)").bind(c, t)),
  ]);
}

/* Página de ingreso (y de creación del administrador cuando aún no hay cuentas) */
export function paginaIngreso(primera){
  return new Response(`<!doctype html><html lang="es-CL"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Mi alimentación · Ingresar</title>
<style>
:root{--verde:#2f7a3e;--fondo:#f7f9f7;--tarjeta:#fff;--texto:#16211a;--suave:#5b6b60;--linea:#dbe4dd;--error:#b3261e}
@media (prefers-color-scheme: dark){:root{--verde:#6fcf86;--fondo:#0e1310;--tarjeta:#17201a;--texto:#e7efe9;--suave:#a5b5aa;--linea:#2c3a30;--error:#ff8a80}}
*{box-sizing:border-box}body{margin:0;font-family:system-ui,-apple-system,sans-serif;background:var(--fondo);color:var(--texto);
min-height:100vh;display:flex;align-items:center;justify-content:center;padding:16px}
main{width:100%;max-width:380px;background:var(--tarjeta);border:1px solid var(--linea);border-radius:18px;padding:24px}
h1{font-size:1.4rem;margin:0 0 .3rem}p{color:var(--suave);margin:.2rem 0 1rem;font-size:.92rem;line-height:1.4}
label{display:block;font-size:.85rem;margin:.8rem 0 .25rem;color:var(--suave)}
input{width:100%;font:inherit;font-size:16px;padding:.7rem .8rem;border:1px solid var(--linea);border-radius:10px;background:var(--fondo);color:var(--texto)}
button{width:100%;margin-top:1.2rem;font:inherit;font-weight:600;padding:.8rem;border:0;border-radius:12px;background:var(--verde);color:#fff;cursor:pointer}
@media (prefers-color-scheme: dark){button{color:#0e1310}}
#msg{color:var(--error);font-size:.9rem;min-height:1.2em;margin-top:.8rem}
</style></head><body><main>
<h1>🥗 Mi alimentación</h1>
${primera ? `<p>Primera vez: crea la cuenta de <strong>administrador</strong>. Necesitas el código de un solo uso que te dio el equipo.</p>
<form id="f"><label for="codigo">Código inicial</label><input id="codigo" autocomplete="off" autocapitalize="characters" required>
<label for="usuario">Tu usuario</label><input id="usuario" autocomplete="username" autocapitalize="none" required>
<label for="clave">Contraseña (mínimo 8)</label><input id="clave" type="password" autocomplete="new-password" minlength="8" required>
<label for="clave2">Repite la contraseña</label><input id="clave2" type="password" autocomplete="new-password" minlength="8" required>
<button>Crear administrador</button><div id="msg" role="alert"></div></form>`
: `<p>Versión de prueba. Ingresa con el usuario y la contraseña que te enviaron.</p>
<form id="f"><label for="usuario">Usuario</label><input id="usuario" autocomplete="username" autocapitalize="none" required>
<label for="clave">Contraseña</label><input id="clave" type="password" autocomplete="current-password" required>
<button>Ingresar</button><div id="msg" role="alert"></div></form>`}
</main><script>
const f = document.getElementById("f"), msg = document.getElementById("msg"), v = id => (document.getElementById(id)||{}).value;
f.addEventListener("submit", async e => { e.preventDefault(); msg.textContent = "";
  ${primera ? `if(v("clave") !== v("clave2")){ msg.textContent = "Las contraseñas no coinciden."; return; }` : ""}
  const datos = ${primera ? `{codigo: v("codigo"), usuario: v("usuario"), clave: v("clave")}` : `{usuario: v("usuario"), clave: v("clave")}`};
  const b = f.querySelector("button"); b.disabled = true;
  try{ const r = await fetch("/api/auth/${primera ? "primer-admin" : "ingresar"}", {method: "POST", headers: {"content-type": "application/json"}, body: JSON.stringify(datos)});
    const j = await r.json(); if(r.ok){ const q = new URLSearchParams(location.search).get("volver"); location.href = q && q.charAt(0) === "/" && q.charAt(1) !== "/" && q.charCodeAt(1) !== 92 ? q : "/"; return; }
    msg.textContent = j.error || "No se pudo ingresar."; }
  catch(err){ msg.textContent = "Sin conexión. Intenta de nuevo."; }
  b.disabled = false; });
</script></body></html>`, {headers: {"content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-frame-options": "DENY"}});
}

/* Puerta del sitio: null = pasa; si no, la respuesta (ingreso o 401) */
export async function puerta(request, env){
  const url = new URL(request.url), ruta = url.pathname;
  if(ruta === "/ingresar"){
    const primera = !(await hayCuentas(env));
    if(!primera && await sesionDe(request, env)) return Response.redirect(url.origin + "/", 302);
    return paginaIngreso(primera);
  }
  if(!(await hayCuentas(env))) return null;
  if(await sesionDe(request, env)) return null;
  const html = (request.headers.get("accept") || "").includes("text/html") || ruta === "/" || /\.html?$/.test(ruta);
  if(html) return Response.redirect(url.origin + "/ingresar?volver=" + encodeURIComponent(ruta + url.search), 302);
  return new Response("Inicia sesión.", {status: 401, headers: {"cache-control": "no-store"}});
}
