// Prueba de las fotos diarias (worker/fotos_reales.js) con una base SQLite en memoria que imita a D1 (node:sqlite).
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import worker, { api } from "../worker/index.js";
import { _reiniciaCache } from "../worker/acceso.js";
import { buscaLote, promptDe } from "../worker/fotos_reales.js";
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
// Lista propia de 3 recetas para que la prueba no dependa del orden de app/datos/recetas_fotos.json
const R = [
  { id: "t:albondigas", nombre: "Albóndigas de pavo en salsa de tomate con puré de papas y brócoli", momento: "almuerzo" },
  { id: "t:salmon", nombre: "Salmón al horno con camote y espárragos", momento: "cena" },
  { id: "t:yogur", nombre: "Yogur griego con mango y chía", momento: "colacion" }];
const LISTA = JSON.stringify({ recetas: R });
const ASSETS = { fetch: async (rq) => new URL(rq.url).pathname === "/datos/recetas_fotos.json" ? new Response(LISTA) : new Response("APP", { status: 200 }) };
// Workers AI simulado: FLUX (base64 JPEG), SDXL (bytes PNG), visión (pide "agree" la primera vez; responde según "modo")
let modo = "bien", llamadas = { flux: 0, sdxl: 0, vision: 0, agree: 0 }, fluxAgotado = false, prompts = [];
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10, 1, 2, 3]);
const AI = { run: async (modelo, e) => {
  if (modelo.includes("flux")) { if (fluxAgotado) throw new Error("4006: you have used up your daily free allocation of 10,000 neurons"); llamadas.flux++; prompts.push(e.prompt); return { image: btoa("\xff\xd8\xffFLUX" + llamadas.flux) }; }
  if (modelo.includes("stable-diffusion")) { llamadas.sdxl++; return new ReadableStream({ start(c) { c.enqueue(PNG); c.close(); } }); }
  if (modelo.includes("vision")) {
    if (e.prompt === "agree") { llamadas.agree++; return { response: "ok" }; }
    if (!llamadas.agree) throw new Error("5016: Prior to using this model, you must submit the prompt 'agree'");
    llamadas.vision++;
    const n = (e.messages[0].content.match(/\d\) /g) || []).length;
    if (modo === "raro") return { response: "No sé." };
    const comps = Array.from({ length: n }, (_, i) => !(modo === "falta" && i === 1));
    return { response: "Aquí va: " + JSON.stringify({ components: comps, separated: true, realistic_photo: true, bright_and_appetizing: modo === "falta" ? 8 : 9, text_or_watermark: false, problem: "" }),
             usage: { prompt_tokens: 2000, completion_tokens: 60 } };
  }
  throw new Error("modelo desconocido " + modelo);
} };
let externas = 0;
const env = { AI, DB, ASSETS, CODIGO_INICIAL_SHA256: createHash("sha256").update("PRUEBA-123").digest("hex") };
_reiniciaCache();
globalThis.fetch = async (u) => { externas++; return new Response("no", { status: 404 }); };
const pide = async (ruta, { cuerpo, cookie = "" } = {}) => {
  const h = cookie ? { cookie } : {}; if (cuerpo !== undefined) h["content-type"] = "application/json";
  const r = await api(new Request("https://x" + ruta, { method: cuerpo === undefined ? "GET" : "POST", headers: h, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) }), env);
  const tipo = r.headers.get("content-type") || "";
  return [r.status, tipo.startsWith("image/") ? tipo : await r.json()];
};
const o = {};
o.plato = describePlato(R[0].nombre);
o.prompt = promptDe(R[0], 1);
o.tildes = describePlato(R[0].nombre).partes.map(p => conTildes(R[0].nombre, p.es));
o.lote1 = await buscaLote(env);                                     // cron: 1 receta, todo visible → se aprueba sola
o.llamadas1 = { ...llamadas };
modo = "falta"; o.lote2 = await buscaLote(env);                     // falta un componente → queda para el administrador
const r = await api(new Request("https://x/api/auth/primer-admin", { method: "POST", headers: { "content-type": "application/json" },
  body: JSON.stringify({ codigo: "PRUEBA-123", usuario: "dueno", clave: "una-clave-larga-1" }) }), env);
const cookie = "ma_s=" + (r.headers.get("set-cookie") || "").match(/ma_s=([a-f0-9]*)/)[1];
o.sinSesion = (await pide("/api/fotos/pendientes"))[0];
let [st, pend] = await pide("/api/fotos/pendientes", { cookie });
o.pend = { st, recetas: pend.recetas.map(x => [x.receta, x.componentes, x.cands.map(c => [c.ia, c.licencia, c.revision && c.revision.ok, c.revision && c.revision.detalle])]),
  auto: pend.auto.map(a => a.receta), aprobadasSolas: pend.aprobadasSolas, hoy: pend.hoy };
// Se acabó lo planificado para FLUX: la tercera receta usa SDXL-Lightning ($0) y el revisor responde raro
sql.prepare("UPDATE ia_uso SET neuronas = 6000 WHERE tipo = 'flux'").run();
modo = "raro"; o.lote3 = await buscaLote(env);
[st, pend] = await pide("/api/fotos/pendientes", { cookie });
const yog = pend.recetas.find(x => x.receta === "t:yogur");
o.sdxl = [llamadas.sdxl, yog.cands.map(c => [c.licencia, c.revision.detalle])];
o.candPng = await pide("/api/fotos/cand/" + encodeURIComponent("t:yogur") + "/" + yog.cands[0].n, { cookie });
o.aprobarMano = await pide("/api/fotos/aprobar", { cookie, cuerpo: { receta: "t:salmon", n: pend.recetas.find(x => x.receta === "t:salmon").cands[0].n } });
o.quitar = (await pide("/api/fotos/quitar", { cookie, cuerpo: { receta: "t:albondigas" } }))[0];
o.mapa = (await pide("/api/fotos/mapa", { cookie }))[1];
o.imgQuitada = (await pide("/api/fotos/img/" + encodeURIComponent("t:albondigas"), { cookie }))[0];
o.img = await pide("/api/fotos/img/" + encodeURIComponent("t:salmon"), { cookie });
// La quitada vuelve primero a la cola; FLUX agotado de verdad → se marca y se para hasta mañana
fluxAgotado = true; sql.prepare("UPDATE ia_uso SET neuronas = 0 WHERE tipo = 'flux'").run();
o.lote4 = await buscaLote(env);
o.lote5 = await buscaLote(env);
o.estadoAlb = sql.prepare("SELECT estado FROM foto_estado WHERE receta = 't:albondigas'").get();
o.externas = externas;
console.log(JSON.stringify(o));
