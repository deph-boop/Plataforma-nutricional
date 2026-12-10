// Prueba de las cuentas (worker/acceso.js) con una base SQLite en memoria que imita a D1 (node:sqlite).
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import worker, { api } from "../worker/index.js";
import { _reiniciaCache } from "../worker/acceso.js";

const sql = new DatabaseSync(":memory:");
const stmt = (q, args = []) => ({
  bind: (...a) => stmt(q, a),
  all: async () => ({ results: sql.prepare(q).all(...args) }),
  first: async () => sql.prepare(q).get(...args) ?? null,
  run: async () => { sql.prepare(q).run(...args); return { success: true }; },
  _run() { sql.prepare(q).run(...args); },
});
const DB = { prepare: q => stmt(q), batch: async l => { sql.exec("BEGIN"); try { l.forEach(s => s._run()); sql.exec("COMMIT"); } catch (e) { sql.exec("ROLLBACK"); throw e; } return []; } };
const ASSETS = { fetch: async () => new Response("APP", { status: 200 }) };
const env = { DB, ASSETS, CODIGO_INICIAL_SHA256: createHash("sha256").update("PRUEBA-123").digest("hex") };
_reiniciaCache();

const pide = async (ruta, { metodo = "GET", cookie = "", cuerpo, tipo = "application/json", ip = "1.1.1.1" } = {}) => {
  const h = { "cf-connecting-ip": ip }; if (cookie) h.cookie = cookie; if (cuerpo !== undefined) h["content-type"] = tipo;
  const r = await api(new Request("https://x" + ruta, { method: metodo, headers: h, body: cuerpo === undefined ? undefined : (typeof cuerpo === "string" ? cuerpo : JSON.stringify(cuerpo)) }), env);
  const c = (r.headers.get("set-cookie") || "").match(/ma_s=([a-f0-9]*)/);
  return { st: r.status, j: await r.json(), cookie: c ? "ma_s=" + c[1] : null, setCookie: r.headers.get("set-cookie") };
};
const pagina = async (ruta, cookie = "", accept = "text/html") => {
  const h = { accept }; if (cookie) h.cookie = cookie;
  const r = await worker.fetch(new Request("https://x" + ruta, { headers: h, redirect: "manual" }), env);
  return [r.status, r.headers.get("location"), r.status === 200 ? (await r.text()).slice(0, 40) : null];
};
const out = {};
out.yoAbierto = (await pide("/api/auth/yo")).j;
out.abiertoSinCuentas = await pagina("/");
out.ingresarPrimera = (await pagina("/ingresar"))[2] !== null && (await (await worker.fetch(new Request("https://x/ingresar"), env)).text()).includes("Código inicial");
out.codigoMalo = (await pide("/api/auth/primer-admin", { metodo: "POST", cuerpo: { codigo: "X", usuario: "dueno", clave: "clave-larga-1" } })).st;
const adm = await pide("/api/auth/primer-admin", { metodo: "POST", cuerpo: { codigo: "prueba-123", usuario: "Dueno", clave: "clave-larga-1" } });
out.adminCreado = [adm.st, adm.j.usuario, adm.j.rol, /HttpOnly/.test(adm.setCookie) && /Secure/.test(adm.setCookie) && /SameSite=Lax/.test(adm.setCookie)];
out.segundoAdmin = (await pide("/api/auth/primer-admin", { metodo: "POST", cuerpo: { codigo: "PRUEBA-123", usuario: "otro", clave: "clave-larga-2" } })).st;
out.yoAdmin = (await pide("/api/auth/yo", { cookie: adm.cookie })).j;
out.yoSinSesion = (await pide("/api/auth/yo")).st;
out.paginaSinSesion = await pagina("/");
out.datosSinSesion = (await pagina("/datos/catalogo.json", "", "application/json"))[0];
out.paginaConSesion = await pagina("/Mi%20alimentacion%20v1.4.html", adm.cookie);
out.formularioAjeno = (await pide("/api/auth/ingresar", { metodo: "POST", cuerpo: "usuario=dueno&clave=clave-larga-1", tipo: "application/x-www-form-urlencoded" })).st;
const nuevas = await pide("/api/admin/usuarios", { metodo: "POST", cookie: adm.cookie, cuerpo: { usuarios: ["ana", "Beto", "ana"] } });
out.creadas = [nuevas.st, nuevas.j.creadas.map(c => c.usuario), nuevas.j.creadas.every(c => /^[a-z2-9]{4}-[a-z2-9]{4}-[a-z2-9]{4}$/.test(c.clave))];
out.repetida = (await pide("/api/admin/usuarios", { metodo: "POST", cookie: adm.cookie, cuerpo: { usuarios: ["ana"] } })).st;
out.nombreMalo = (await pide("/api/admin/usuarios", { metodo: "POST", cookie: adm.cookie, cuerpo: { usuarios: ["<b>"] } })).st;
const claveAna = nuevas.j.creadas[0].clave, claveBeto = nuevas.j.creadas[1].clave;
const ana = await pide("/api/auth/ingresar", { metodo: "POST", cuerpo: { usuario: "ana", clave: claveAna }, ip: "2.2.2.2" });
out.anaIngresa = [ana.st, (await pide("/api/auth/yo", { cookie: ana.cookie })).j];
out.anaNoEsAdmin = (await pide("/api/admin/usuarios", { cookie: ana.cookie })).st;
out.sugerencia = (await pide("/api/sugerencias", { metodo: "POST", cookie: ana.cookie, cuerpo: { texto: "Agregar más recetas de pescado", pantalla: "recetas" } })).st;
out.sugerenciaVacia = (await pide("/api/sugerencias", { metodo: "POST", cookie: ana.cookie, cuerpo: { texto: " " } })).st;
out.sugerenciaSinSesion = (await pide("/api/sugerencias", { metodo: "POST", cuerpo: { texto: "hola hola" } })).st;
const sug = (await pide("/api/admin/sugerencias", { cookie: adm.cookie })).j.sugerencias;
out.adminLee = sug.map(x => [x.usuario, x.texto, x.pantalla, x.leida]);
out.anaNoLee = (await pide("/api/admin/sugerencias", { cookie: ana.cookie })).st;
out.marcaLeida = (await pide(`/api/admin/sugerencias/${sug[0].id}/leida`, { metodo: "POST", cookie: adm.cookie, cuerpo: { leida: true } })).st;
out.leida = (await pide("/api/admin/sugerencias", { cookie: adm.cookie })).j.sugerencias[0].leida;
// cambio de contraseña propio
out.cambiaMala = (await pide("/api/auth/clave", { metodo: "POST", cookie: ana.cookie, cuerpo: { actual: "nop-nop-nop", nueva: "otra-clave-9" } })).st;
const cambio = await pide("/api/auth/clave", { metodo: "POST", cookie: ana.cookie, cuerpo: { actual: claveAna, nueva: "otra-clave-9" } });
out.cambia = cambio.st;
out.sesionViejaCae = (await pide("/api/auth/yo", { cookie: ana.cookie })).st;
out.conNueva = (await pide("/api/auth/ingresar", { metodo: "POST", cuerpo: { usuario: "ana", clave: "otra-clave-9" }, ip: "2.2.2.2" })).st;
// desactivar y reiniciar contraseña
const beto = await pide("/api/auth/ingresar", { metodo: "POST", cuerpo: { usuario: "beto", clave: claveBeto }, ip: "3.3.3.3" });
out.desactiva = (await pide("/api/admin/usuarios/beto/activo", { metodo: "POST", cookie: adm.cookie, cuerpo: { activo: false } })).st;
out.betoFuera = [(await pide("/api/auth/yo", { cookie: beto.cookie })).st, (await pide("/api/auth/ingresar", { metodo: "POST", cuerpo: { usuario: "beto", clave: claveBeto }, ip: "3.3.3.3" })).st];
out.noAutoDesactiva = (await pide("/api/admin/usuarios/dueno/activo", { metodo: "POST", cookie: adm.cookie, cuerpo: { activo: false } })).st;
await pide("/api/admin/usuarios/beto/activo", { metodo: "POST", cookie: adm.cookie, cuerpo: { activo: true } });
const reinicio = await pide("/api/admin/usuarios/beto/clave", { metodo: "POST", cookie: adm.cookie });
out.reinicio = [reinicio.st, (await pide("/api/auth/ingresar", { metodo: "POST", cuerpo: { usuario: "beto", clave: reinicio.j.clave }, ip: "3.3.3.4" })).st];
out.lista = (await pide("/api/admin/usuarios", { cookie: adm.cookie })).j.usuarios.map(u => [u.usuario, u.rol, u.activo, u.sugerencias]);
// límite de intentos
const fallos = [];
for (let i = 0; i < 9; i++) fallos.push((await pide("/api/auth/ingresar", { metodo: "POST", cuerpo: { usuario: "dueno", clave: "mala-mala-" + i }, ip: "9.9.9." + i })).st);
out.fallos = fallos;
out.bloqueadoAunConBuena = (await pide("/api/auth/ingresar", { metodo: "POST", cuerpo: { usuario: "dueno", clave: "clave-larga-1" }, ip: "8.8.8.8" })).st;
// salir
const salir = await pide("/api/auth/salir", { metodo: "POST", cookie: adm.cookie });
out.salir = [salir.st, /Max-Age=0/.test(salir.setCookie), (await pide("/api/auth/yo", { cookie: adm.cookie })).st];
// en la base no hay contraseñas ni tokens legibles
const filas = JSON.stringify(sql.prepare("SELECT * FROM usuario").all()) + JSON.stringify(sql.prepare("SELECT * FROM sesion").all());
out.sinClavesLegibles = !filas.includes("clave-larga-1") && !filas.includes("otra-clave-9") && !filas.includes(adm.cookie.slice(5));
// la sincronización anterior sigue funcionando
out.syncSigue = (await api(new Request("https://x/api/sync", { headers: { authorization: "Bearer " + "c".repeat(64) } }), env)).status;
console.log(JSON.stringify(out));
