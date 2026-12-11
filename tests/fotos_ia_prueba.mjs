// Prueba del piloto de fotos con IA desde la ficha visual (worker/ficha.js + worker/fotos_reales.js), sin internet:
// D1 = SQLite en memoria, Workers AI simulado (FLUX.2 por multipart y revisor de visión con puntaje sobre 100).
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import { api } from "../worker/index.js";
import { _reiniciaCache } from "../worker/acceso.js";
import { buscaLote, _reiniciaEsquema } from "../worker/fotos_reales.js";
import { fichaVisual } from "../worker/ficha.js";

const sql = new DatabaseSync(":memory:");
const stmt = (q, args = []) => ({ bind: (...a) => stmt(q, a), all: async () => ({ results: sql.prepare(q).all(...args) }),
  first: async () => sql.prepare(q).get(...args) ?? null, run: async () => { sql.prepare(q).run(...args); return {}; }, _run() { sql.prepare(q).run(...args); } });
const DB = { prepare: q => stmt(q), batch: async l => { sql.exec("BEGIN"); try { l.forEach(s => s._run()); sql.exec("COMMIT"); } catch (e) { sql.exec("ROLLBACK"); throw e; } return []; } };
const R = [
  { id: "t:alb", nombre: "Albóndigas de pollo con puré de papa", momento: "almuerzo", b: 0 },
  { id: "t:sal", nombre: "Salmón al horno con camote y espárragos", momento: "cena", b: 0 },
  { id: "t:otra", nombre: "Ensalada de pepino", momento: "ensalada", b: 0 }];
const DETALLE = {
  "t:alb": { porciones: 4, pasos: ["Mezcla el pollo con pan rallado, huevo y cebolla; forma albóndigas.", "Cuece las papas y haz un puré con leche.", "Sirve con salsa de tomate."],
    ing: [{ n: "Pollo, molido, crudo", g: 500 }, { n: "Pan, francés o vienés", g: 40 }, { n: "Huevo, entero, crudo, fresco", g: 50 }, { n: "Cebollas, crudo", g: 80 },
      { n: "Papas, pulpa y piel, crudo", g: 800 }, { n: "Leche, bajo en grasa", g: 120 }, { n: "Sal, de mesa", g: 4 }, { n: "Salsa de tomate, en conserva", g: 300 }, { n: "Aceite, maravilla", g: 10 }] },
  "t:sal": { prompt: "Genera UNA fotografía de Salmón al horno con camote y espárragos (prompt del propietario).", porciones: 2, pasos: ["Hornea el salmón y el camote 20 minutos.", "Cuece los espárragos al vapor."],
    ing: [{ n: "Pescado, salmón, rosado, crudo", g: 300 }, { n: "Camote, crudo, sin preparar", g: 400 }, { n: "Espárragos, crudo", g: 200 }, { n: "Aceite, oliva", g: 10 }, { n: "Sal, de mesa", g: 2 }] } };
const ARCH = { "/datos/recetas_fotos.json": { recetas: R }, "/datos/recetas_detalle/00.json": DETALLE, "/datos/fotos_piloto.json": { recetas: ["t:alb", "t:sal"] } };
const ASSETS = { fetch: async rq => { const p = new URL(rq.url).pathname; if (p.startsWith("/datos/fotos_propias/ref/")) return new Response(new Uint8Array([255, 216, 255, 1, 2, 3])); return ARCH[p] ? new Response(JSON.stringify(ARCH[p])) : new Response("no", { status: 404 }); } };
const prompts = [], llamadas = { flux2: 0, vision: 0, agree: 0 };
let turno = 0, fallo = null;
const AI = { run: async (modelo, e) => {
  if (modelo.includes("flux-1-schnell")) { llamadas.schnell = (llamadas.schnell || 0) + 1;
    if (fallo === "todo") throw new Error("5000: Internal error"); return { image: btoa("\xff\xd8\xffSCH") }; }
  if (modelo.includes("flux-2-klein") && fallo === "cuota") throw new Error("4006: you have used up your daily free allocation of 10,000 neurons");
  if (modelo.includes("flux-2-klein") && fallo === "error") throw new Error("3010: Invalid input: input_image_0 exceeds the size limit");
  if (modelo.includes("flux-2-klein") && fallo === "todo") return { foo: 1 };
  if (modelo.includes("flux-2-klein")) {
    if (!e.multipart || !/multipart\/form-data/.test(e.multipart.contentType)) throw new Error("se esperaba multipart");
    const fd = await new Response(e.multipart.body, { headers: { "content-type": e.multipart.contentType } }).formData();
    prompts.push({ prompt: fd.get("prompt"), w: fd.get("width"), h: fd.get("height"), ref: fd.get("input_image_0") ? [fd.get("input_image_0").name, fd.get("input_image_0").size] : null }); llamadas.flux2++;
    return { image: btoa("\xff\xd8\xffIMG" + llamadas.flux2) };
  }
  if (modelo.includes("vision")) {
    if (e.prompt === "agree") { llamadas.agree++; return { response: "ok" }; }
    if (!llamadas.agree) throw new Error("5016: Prior to using this model, you must submit the prompt 'agree'");
    llamadas.vision++; turno++;
    const alb = e.messages[0].content.includes("Albóndigas");
    const bien = alb && turno === 2;                                   // albóndigas: 1.º falla (sin puré y con limón), 2.º pasa
    const p = bien ? [24, 19, 14, 9, 9, 9, 5, 5] : [18, 14, 12, 7, 7, 6, 3, 3];
    const k = ["ingredient_fidelity", "proportions", "photorealism", "cooking_fidelity", "textures_colors", "composition", "visual_identity", "technical_quality"];
    return { response: "```json\n" + JSON.stringify({ expected: alb ? [true, bien] : [true, true, true], extra_foods: alb && !bien ? ["lemon wedges", "tomato sauce"] : [],
      main_ingredient_correct: true, scores: Object.fromEntries(k.map((x, i) => [x, p[i]])), critical_errors: [], corrections: bien ? "" : "Show the mash." }) + "\n```",
      usage: { prompt_tokens: 2500, completion_tokens: 120 } };
  }
  throw new Error("modelo desconocido " + modelo);
} };
const env = { AI, DB, ASSETS, CODIGO_INICIAL_SHA256: createHash("sha256").update("PRUEBA-123").digest("hex") };
_reiniciaCache();
globalThis.fetch = async () => new Response("no", { status: 404 });
const pide = async (ruta, { cuerpo, cookie = "" } = {}) => {
  const h = cookie ? { cookie } : {}; if (cuerpo !== undefined) h["content-type"] = "application/json";
  const r = await api(new Request("https://x" + ruta, { method: cuerpo === undefined ? "GET" : "POST", headers: h, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) }), env);
  const t = r.headers.get("content-type") || ""; return [r.status, t.startsWith("image/") ? t : await r.json()];
};
const o = {};
o.ficha = fichaVisual({ ...R[0], ...DETALLE["t:alb"] });
o.lote1 = await buscaLote(env);                     // piloto: albóndigas (2 intentos)
o.lote2 = await buscaLote(env);                     // piloto: salmón (3 intentos, ninguno llega a 90)
o.lote3 = await buscaLote(env);                     // piloto terminado
o.llamadas = { ...llamadas };
o.prompts = prompts.map(p => [p.w, p.h, /Corrections from the previous attempt/.test(p.prompt), /Make clearly visible: mashed potatoes/.test(p.prompt), /Remove: lemon wedges\./.test(p.prompt)]);
const r = await api(new Request("https://x/api/auth/primer-admin", { method: "POST", headers: { "content-type": "application/json" },
  body: JSON.stringify({ codigo: "PRUEBA-123", usuario: "dueno", clave: "una-clave-larga-1" }) }), env);
const cookie = "ma_s=" + (r.headers.get("set-cookie") || "").match(/ma_s=([a-f0-9]*)/)[1];
const [, pend] = await pide("/api/fotos/pendientes", { cookie });
o.ia = pend.ia;
o.recetas = pend.recetas.map(x => ({ receta: x.receta, etapa: x.trabajo.etapa, intentos: x.trabajo.intentos, estructura: x.trabajo.ficha.estructura,
  ocultos: x.trabajo.ficha.ocultos, log: x.trabajo.intentos_log.map(i => [i.intento, i.puntaje, i.aprobada, i.detalle.criticos]), cands: x.cands.map(c => [c.n, c.revision.detalle]) }));
o.aprobar = await pide("/api/fotos/aprobar", { cookie, cuerpo: { receta: "t:alb", n: 91 } });
o.etapaAlb = sql.prepare("SELECT etapa FROM foto_trabajo WHERE receta = 't:alb'").get().etapa;
o.auditoria = sql.prepare("SELECT COUNT(*) AS c FROM foto_intento WHERE receta = 't:alb'").get().c;     // el historial queda tras aprobar
o.configMala = (await pide("/api/fotos/config", { cookie, cuerpo: { modo: "todo" } }))[0];
o.config = (await pide("/api/fotos/config", { cookie, cuerpo: { umbral: 85 } }))[1].config;
turno = 0;
o.regenerar = (await pide("/api/fotos/regenerar", { cookie, cuerpo: { receta: "t:sal", nota: "Que el camote vaya en cubos" } }))[1];
o.notaEnPrompt = /Nota del propietario: Que el camote vaya en cubos/.test(prompts[prompts.length - 1].prompt);
o.promptPropio = [prompts[2].prompt.startsWith("Genera UNA fotografía de Salmón"), /Correcciones del intento anterior/.test(prompts[3].prompt)];
const foto = "/9j/" + "A".repeat(400);
o.subir = await pide("/api/fotos/subir", { cookie, cuerpo: { receta: "t:otra", img: "data:image/jpeg;base64," + foto } });
o.subirMalo = (await pide("/api/fotos/subir", { cookie, cuerpo: { receta: "t:otra", img: "hola" } }))[0];
o.subirNoExiste = (await pide("/api/fotos/subir", { cookie, cuerpo: { receta: "t:nada", img: foto } }))[0];
o.fotoSubida = await pide("/api/fotos/img/t%3Aotra", { cookie });
o.neuronas = (await pide("/api/fotos/pendientes", { cookie }))[1].hoy;
// limpieza única (pedido del propietario): solo quedan las fotos que subió él; fotos reales y aprobadas solas se borran
sql.exec("DELETE FROM foto_config WHERE clave = 'limpieza_fotos'; INSERT OR REPLACE INTO foto_config VALUES ('modo', 'reales')");
sql.exec("INSERT OR REPLACE INTO foto_ok VALUES ('t:alb', 'AAAA', 'image/jpeg', 'Foto: Ana · Unsplash License · Unsplash', NULL, 'x')");
sql.exec("INSERT INTO foto_auto VALUES ('t:alb', 'x', 90)");
sql.exec("INSERT OR REPLACE INTO foto_candidata (receta, n, thumb, fuente) VALUES ('t:sal', 1, 'https://x/a.jpg', 'Openverse')");
_reiniciaEsquema();
await pide("/api/fotos/mapa", { cookie });
o.limpieza = { ok: sql.prepare("SELECT receta, credito FROM foto_ok ORDER BY receta").all().map(x => [x.receta, x.credito]),
  auto: sql.prepare("SELECT COUNT(*) AS c FROM foto_auto").get().c, reales: sql.prepare("SELECT COUNT(*) AS c FROM foto_candidata WHERE n < 90").get().c,
  ia: sql.prepare("SELECT COUNT(*) AS c FROM foto_candidata WHERE n >= 90").get().c > 0,
  modo: sql.prepare("SELECT valor FROM foto_config WHERE clave = 'modo'").get().valor, etapaAlb: sql.prepare("SELECT etapa FROM foto_trabajo WHERE receta = 't:alb'").get().etapa };
o.configReales = (await pide("/api/fotos/config", { cookie, cuerpo: { modo: "reales" } }))[0];
o.refs = prompts.slice(0, 3).map(p => p.ref);
// fallas del modelo (2026-12-11): FLUX.2 falla → se reintenta sin referencia → FLUX.1 schnell; el error queda a la vista
// y un error que dice "limit" ya no marca el día como agotado
fallo = "error"; turno = 0;
o.respaldo = (await pide("/api/fotos/regenerar", { cookie, cuerpo: { receta: "t:sal" } }))[1];
o.respaldoLic = sql.prepare("SELECT licencia FROM foto_candidata WHERE receta = 't:sal' AND n = 90").get().licencia;
o.errorVisible = (await pide("/api/fotos/pendientes", { cookie }))[1].ia.ultimoError;
o.agotadoTrasError = (await pide("/api/fotos/pendientes", { cookie }))[1].hoy.agotado;
fallo = "todo";
o.todoFalla = await pide("/api/fotos/regenerar", { cookie, cuerpo: { receta: "t:sal" } });
o.salEnCola = sql.prepare("SELECT COUNT(*) AS c FROM foto_trabajo WHERE receta = 't:sal'").get().c;
o.loteError = await buscaLote(env);                 // vuelve a tomar t:sal (en cola) y explica por qué no salió
// recetas "en revisión" sin ninguna imagen (de la limpieza anterior) vuelven a la cola y no frenan el piloto
sql.exec("INSERT INTO foto_trabajo (receta, nombre, modo, etapa, intentos, actualizado) VALUES ('t:vacia', 'Vacía', 'piloto', 'revision_manual', 1, 'x')");
sql.exec("DELETE FROM foto_config WHERE clave = 'limpieza_fotos2'");
_reiniciaEsquema();
o.enRevision = (await pide("/api/fotos/pendientes", { cookie }))[1].ia.enRevision;
o.vacia = sql.prepare("SELECT COUNT(*) AS c FROM foto_trabajo WHERE receta = 't:vacia'").get().c;
fallo = "cuota";
o.cuota = await buscaLote(env);
o.agotadoCuota = (await pide("/api/fotos/pendientes", { cookie }))[1].hoy.agotado;
// modo OpenAI (2026-12-11): de pago y apagado; necesita la clave, el modo y un tope en US$ > 0
const oa = []; let oaFalla = false;
globalThis.fetch = async (url, op = {}) => {
  if (!String(url).startsWith("https://api.openai.com/")) return new Response("no", { status: 404 });
  const fd = op.body instanceof FormData ? op.body : null, j = fd ? null : JSON.parse(op.body);
  const g = k => fd ? fd.get(k) : j[k];
  oa.push({ url: String(url), auth: op.headers.authorization, model: g("model"), quality: g("quality"), size: g("size"), fmt: g("output_format"),
    ref: fd && fd.get("image") ? fd.get("image").name : null, prompt: String(g("prompt")).slice(0, 40) });
  if (oaFalla) return new Response(JSON.stringify({ error: { message: "Incorrect API key provided" } }), { status: 401 });
  return new Response(JSON.stringify({ data: [{ b64_json: btoa("\xff\xd8\xffOAI" + oa.length) }] }));
};
o.oaSinClave = await pide("/api/fotos/config", { cookie, cuerpo: { modo: "openai" } });
env.OPENAI_API_KEY = "sk-prueba";
o.oaModo = (await pide("/api/fotos/config", { cookie, cuerpo: { modo: "openai" } }))[0];
o.oaApagado = await buscaLote(env);                 // tope US$ 0 por defecto: no gasta
o.oaMalo = (await pide("/api/fotos/config", { cookie, cuerpo: { calidad: "high" } }))[0];
o.oaTopes = (await pide("/api/fotos/config", { cookie, cuerpo: { topeUsd: 0.05, topeDia: 5 } }))[1].config;
o.oaLote = await buscaLote(env);
o.oaCand = sql.prepare("SELECT receta, n, licencia, fuente FROM foto_candidata WHERE n >= 90 AND fuente = 'OpenAI'").all().map(x => [x.receta, x.n, x.licencia]);
o.oaPanel = (await pide("/api/fotos/pendientes", { cookie }))[1].ia.openai;
await pide("/api/fotos/config", { cookie, cuerpo: { topeUsd: 0.03 } });
o.oaTope = await pide("/api/fotos/regenerar", { cookie, cuerpo: { receta: "t:alb" } });
await pide("/api/fotos/config", { cookie, cuerpo: { topeUsd: 1 } });
oaFalla = true;
o.oaError = await pide("/api/fotos/regenerar", { cookie, cuerpo: { receta: "t:alb" } });
oaFalla = false;
o.oaRequeue = sql.prepare("SELECT COUNT(*) AS c FROM foto_trabajo WHERE receta = 't:alb'").get().c;
o.oaOtra = await buscaLote(env);                    // la receta volvió a la cola y se genera de nuevo
o.oaAprobar = (await pide("/api/fotos/aprobar", { cookie, cuerpo: { receta: "t:alb", n: 90 } }))[1];
o.oaGasto = sql.prepare("SELECT SUM(n) AS n, ROUND(SUM(usd), 3) AS usd FROM openai_uso").get();
o.oaLlamadas = oa;
console.log(JSON.stringify(o));
