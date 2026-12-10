// Prueba de las fotos diarias (worker/fotos_reales.js) con una base SQLite en memoria que imita a D1 (node:sqlite).
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import worker, { api } from "../worker/index.js";
import { _reiniciaCache } from "../worker/acceso.js";
import { buscaLote, consultas } from "../worker/fotos_reales.js";
import { readFileSync } from "node:fs";

const sql = new DatabaseSync(":memory:");
const stmt = (q, args = []) => ({
  bind: (...a) => stmt(q, a),
  all: async () => ({ results: sql.prepare(q).all(...args) }),
  first: async () => sql.prepare(q).get(...args) ?? null,
  run: async () => { sql.prepare(q).run(...args); return { success: true }; },
  _run() { sql.prepare(q).run(...args); },
});
const DB = { prepare: q => stmt(q), batch: async l => { sql.exec("BEGIN"); try { l.forEach(s => s._run()); sql.exec("COMMIT"); } catch (e) { sql.exec("ROLLBACK"); throw e; } return []; } };
const LISTA = readFileSync(new URL("../app/datos/recetas_fotos.json", import.meta.url), "utf8");
const ASSETS = { fetch: async (rq) => new URL(rq.url).pathname === "/datos/recetas_fotos.json" ? new Response(LISTA) : new Response("APP", { status: 200 }) };
let ia = 0, externas = 0;
const env = { AI: { run: async () => { ia++; return { image: btoa("IA" + ia) }; } }, DB, ASSETS, CODIGO_INICIAL_SHA256: createHash("sha256").update("PRUEBA-123").digest("hex") };
_reiniciaCache();

// Wikimedia Commons simulado: 2 fotos válidas, 1 con licencia no libre y 1 mapa (se descartan)
globalThis.fetch = async (u) => {
  externas++; u = String(u);
  if (u.includes("/w/api.php")) {
    const p = (i, t, lic, w = 1200) => ({ index: i, title: "File:" + t, imageinfo: [{ thumburl: "https://up/" + t, descriptionurl: "https://c/" + t + encodeURIComponent(u.slice(-30)),
      width: w, height: 900, mime: "image/jpeg", extmetadata: { LicenseShortName: { value: lic }, Artist: { value: "<a href='x'>Ana Pérez</a>" } } }] });
    return new Response(JSON.stringify({ query: { pages: { 1: p(1, "Plato rico.jpg", "CC BY-SA 4.0"), 2: p(2, "Otro.jpg", "All rights reserved"),
      3: p(3, "Mapa de Chile.jpg", "CC0"), 4: p(4, "Sopa.jpg", "CC0") } } }));
  }
  if (u.startsWith("https://up/")) return new Response(new Uint8Array([255, 216, 255, 1, 2, 3]), { headers: { "content-type": "image/jpeg" } });
  return new Response("no", { status: 404 });
};
const pide = async (ruta, { cuerpo, cookie = "" } = {}) => {
  const h = cookie ? { cookie } : {}; if (cuerpo !== undefined) h["content-type"] = "application/json";
  const r = await api(new Request("https://x" + ruta, { method: cuerpo === undefined ? "GET" : "POST", headers: h, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) }), env);
  const tipo = r.headers.get("content-type") || "";
  return [r.status, tipo.startsWith("image/") ? [...new Uint8Array(await r.arrayBuffer())].length : await r.json()];
};
const o = {};
o.consultas = consultas("Albóndigas de pavo en salsa de tomate con papas cocidas y brócoli");
o.lote = await buscaLote(env, 3);                                   // lo que hace el cron diario
o.iaTrasLote = ia;
const r = await api(new Request("https://x/api/auth/primer-admin", { method: "POST", headers: { "content-type": "application/json" },
  body: JSON.stringify({ codigo: "PRUEBA-123", usuario: "dueno", clave: "una-clave-larga-1" }) }), env);
const cookie = "ma_s=" + (r.headers.get("set-cookie") || "").match(/ma_s=([a-f0-9]*)/)[1];
o.sinSesion = (await pide("/api/fotos/pendientes"))[0];
const [st, pend] = await pide("/api/fotos/pendientes", { cookie });
o.pend = [st, pend.recetas.length, pend.porRevisar, pend.total > 1500, pend.recetas[0].cands.map(c => [c.ia, c.licencia])];
const [a, b, c] = pend.recetas.map(x => x.receta);
o.aprobarReal = await pide("/api/fotos/aprobar", { cookie, cuerpo: { receta: a, n: 0 } });
o.aprobarIA = await pide("/api/fotos/aprobar", { cookie, cuerpo: { receta: b, n: 90 } });
o.otraIA = (await pide("/api/fotos/ia", { cookie, cuerpo: { receta: c } }))[1];
o.descartar = (await pide("/api/fotos/descartar", { cookie, cuerpo: { receta: c } }))[0];
o.mapa = (await pide("/api/fotos/mapa", { cookie }))[1];
o.img = await pide("/api/fotos/img/" + encodeURIComponent(a), { cookie });
o.imgNo = (await pide("/api/fotos/img/nada", { cookie }))[0];
o.despues = (await pide("/api/fotos/pendientes", { cookie }))[1].porRevisar;
o.ids = [a, b];
console.log(JSON.stringify(o));
