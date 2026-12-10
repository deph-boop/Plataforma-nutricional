// Prueba de las fotos de recetas (worker/fotos_reales.js) con una base SQLite en memoria que imita a D1 (node:sqlite).
// Bancos de fotos, miniaturas y Workers AI simulados: no sale nada a internet.
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import { api } from "../worker/index.js";
import { _reiniciaCache } from "../worker/acceso.js";
import { buscaLote, promptDe, busquedas } from "../worker/fotos_reales.js";
import { describePlato, conTildes } from "../worker/platos.js";

const sql = new DatabaseSync(":memory:");
const stmt = (q, args = []) => ({
  bind: (...a) => stmt(q, a),
  all: async () => ({ results: sql.prepare(q).all(...args) }),
  first: async () => sql.prepare(q).get(...args) ?? null,
  run: async () => { sql.prepare(q).run(...args); return { success: true }; },
  _run() { sql.prepare(q).run(...args); },
});
const DB = { prepare: q => stmt(q), batch: async l => { sql.exec("BEGIN"); try { l.forEach(s => s._run()); sql.exec("COMMIT"); } catch (e) { sql.exec("ROLLBACK"); throw e; } return []; } };
const R = [
  { id: "t:albondigas", nombre: "Albóndigas de pavo en salsa de tomate con puré de papas y brócoli", momento: "almuerzo" },
  { id: "t:nada", nombre: "Pantrucas", momento: "almuerzo" },
  { id: "t:salmon", nombre: "Salmón al horno con camote y espárragos", momento: "cena" }];
const LISTA = JSON.stringify({ recetas: R });
const ASSETS = { fetch: async (rq) => new URL(rq.url).pathname === "/datos/recetas_fotos.json" ? new Response(LISTA) : new Response("APP", { status: 200 }) };

// Miniaturas: los bytes llevan el nombre de la foto, así el revisor simulado sabe cuál está mirando.
const jpg = nombre => new Uint8Array([255, 216, 255, ...new TextEncoder().encode(nombre)]);
const hosts = {};
globalThis.fetch = async (u, op = {}) => {
  u = String(u); const h = new URL(u).host; hosts[h] = (hosts[h] || 0) + 1;
  const vacio = /pantrucas/i.test(decodeURIComponent(u));
  if (h === "api.pexels.com") {
    if ((op.headers || {}).authorization !== "clave-pexels") return new Response("no", { status: 401 });
    return new Response(JSON.stringify({ photos: vacio ? [] : [
      { url: "https://pexels/1", width: 4000, photographer: "Ana Pérez", alt: "Meatballs with mashed potatoes", src: { large: "https://img/buena-pexels" } },
      { url: "https://pexels/2", width: 300, photographer: "Chica", alt: "muy chica", src: { large: "https://img/chica" } }] }));
  }
  if (h === "api.openverse.org") return new Response(JSON.stringify({ results: vacio ? [] : [
    { title: "Plato casero", license: "by-sa", license_version: "2.0", thumbnail: "https://img/media-ov", foreign_landing_url: "https://flickr/1", creator: "Luis", source: "flickr", width: 1024, height: 768 },
    { title: "No comercial", license: "by-nc", thumbnail: "https://img/nc", foreign_landing_url: "https://flickr/2", width: 1024, height: 768 },
    { title: "Restaurant logo", license: "cc0", thumbnail: "https://img/logo", foreign_landing_url: "https://flickr/3", width: 1024, height: 768 },
    { title: "Otra", license: "cc0", thumbnail: "https://img/mala-ov", foreign_landing_url: "https://flickr/4", creator: "", source: "wikimedia", width: 900, height: 700 }] }));
  if (h === "commons.wikimedia.org") return new Response(JSON.stringify({ query: { pages: vacio ? {} : { 1: { index: 1, title: "File:Plato.jpg",
    imageinfo: [{ thumburl: "https://img/mala-commons", descriptionurl: "https://c/1", width: 1200, height: 900, mime: "image/jpeg",
      extmetadata: { LicenseShortName: { value: "CC0" }, Artist: { value: "<b>Pepa</b>" } } }] } } } }));
  if (h === "img") return new Response(jpg(u.slice(12)), { headers: { "content-type": "image/jpeg" } });
  return new Response("no", { status: 404 });
};
// Workers AI simulado: FLUX solo por el botón manual; el revisor pide "agree" la primera vez
let llamadas = { flux: 0, vision: 0, agree: 0 };
const AI = { run: async (modelo, e) => {
  if (modelo.includes("flux")) { llamadas.flux++; return { image: btoa("\xff\xd8\xffbuena-ia" + llamadas.flux) }; }
  if (modelo.includes("vision")) {
    if (e.prompt === "agree") { llamadas.agree++; return { response: "ok" }; }
    if (!llamadas.agree) throw new Error("5016: Prior to using this model, you must submit the prompt 'agree'");
    llamadas.vision++;
    const cual = atob(e.image.split(",")[1]).slice(3), n = (e.messages[0].content.match(/\d\) /g) || []).length;
    const buena = cual.startsWith("buena"), media = cual.startsWith("media");
    return { response: JSON.stringify({ components: Array.from({ length: n }, (_, i) => buena || (media && i === 0)), separated: true,
      realistic_photo: true, bright_and_appetizing: buena ? 9 : media ? 8 : 4, text_or_watermark: false }), usage: { prompt_tokens: 2000, completion_tokens: 60 } };
  }
  throw new Error("modelo desconocido " + modelo);
} };
const env = { AI, DB, ASSETS, PEXELS_API_KEY: "clave-pexels", CODIGO_INICIAL_SHA256: createHash("sha256").update("PRUEBA-123").digest("hex") };
_reiniciaCache();
const pide = async (ruta, { cuerpo, cookie = "" } = {}) => {
  const h = cookie ? { cookie } : {}; if (cuerpo !== undefined) h["content-type"] = "application/json";
  const r = await api(new Request("https://x" + ruta, { method: cuerpo === undefined ? "GET" : "POST", headers: h, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) }), env);
  const tipo = r.headers.get("content-type") || "";
  return [r.status, tipo.startsWith("image/") ? tipo : await r.json()];
};
const o = {};
o.plato = describePlato(R[0].nombre);
o.tildes = o.plato.partes.map(p => conTildes(R[0].nombre, p.es));
o.prompt = promptDe(R[0], 1);
o.busquedas = busquedas(R[0]);
// este archivo prueba el modo "fotos reales" (el modo por defecto ahora es el piloto con IA: tests/fotos_ia_prueba.mjs)
sql.exec("CREATE TABLE IF NOT EXISTS foto_config (clave TEXT PRIMARY KEY, valor TEXT NOT NULL); INSERT INTO foto_config VALUES ('modo', 'reales'), ('limpieza_fotos', 'ya')");   // flujo antiguo de fotos reales (código conservado)
o.lote1 = await buscaLote(env);                    // cron: fotos reales de la 1.ª receta, revisadas, quedan las 3 mejores
o.lote2 = await buscaLote(env);                    // "Pantrucas": nada encontrado → sin_real (no frena la cola)
o.llamadas = { ...llamadas };
o.hosts = { ...hosts };
const r = await api(new Request("https://x/api/auth/primer-admin", { method: "POST", headers: { "content-type": "application/json" },
  body: JSON.stringify({ codigo: "PRUEBA-123", usuario: "dueno", clave: "una-clave-larga-1" }) }), env);
const cookie = "ma_s=" + (r.headers.get("set-cookie") || "").match(/ma_s=([a-f0-9]*)/)[1];
o.sinSesion = (await pide("/api/fotos/pendientes"))[0];
let [st, pend] = await pide("/api/fotos/pendientes", { cookie });
o.pend = { st, recetas: pend.recetas.map(x => [x.receta, x.estado, x.componentes, x.cands.map(c => [c.fuente, c.licencia, c.autor, c.revision && c.revision.ok, c.revision && c.revision.detalle])]),
  auto: pend.auto, porRevisar: pend.porRevisar, hoy: pend.hoy };
const alb = pend.recetas.find(x => x.receta === "t:albondigas");
o.aprobar = await pide("/api/fotos/aprobar", { cookie, cuerpo: { receta: "t:albondigas", n: alb.cands[0].n } });
o.img = await pide("/api/fotos/img/" + encodeURIComponent("t:albondigas"), { cookie });
o.mapa = (await pide("/api/fotos/mapa", { cookie }))[1];
o.lote3 = await buscaLote(env);                    // 3.ª receta
o.iaManual = await pide("/api/fotos/ia", { cookie, cuerpo: { receta: "t:salmon" } });   // botón manual (oculto) sigue funcionando
o.quitar = (await pide("/api/fotos/quitar", { cookie, cuerpo: { receta: "t:albondigas" } }))[0];
o.imgQuitada = (await pide("/api/fotos/img/" + encodeURIComponent("t:albondigas"), { cookie }))[0];
sql.prepare("INSERT INTO ia_uso (dia, tipo, n, neuronas) VALUES (?, 'revision', 1, 7990) ON CONFLICT(dia, tipo) DO UPDATE SET neuronas = 7990").run(new Date().toISOString().slice(0, 10));
o.lote4 = await buscaLote(env);                    // tope diario → no gasta más
console.log(JSON.stringify(o));
