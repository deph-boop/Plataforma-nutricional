// Prueba de la prueba de fotos (worker/fotos.js) con una base SQLite en memoria que imita a D1 (node:sqlite).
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
let llamadas = 0;
const env = { AI: { run: async (m, o) => { llamadas++; return { image: btoa("JPEG" + llamadas) }; } }, DB, ASSETS, CODIGO_INICIAL_SHA256: createHash("sha256").update("PRUEBA-123").digest("hex") };
_reiniciaCache();

const pide = async (ruta, cookie = "") => {
  const h = cookie ? { cookie } : {};
  const r = await api(new Request("https://x" + ruta, { headers: h }), env);
  const tipo = r.headers.get("content-type") || "";
  return [r.status, tipo.startsWith("image/") ? new TextDecoder().decode(await r.arrayBuffer()) : (await r.json())];
};
const o = {};
o.lista = (await pide("/api/foto-prueba/lista"))[1].length;
o.primera = await pide("/api/foto-prueba?n=0");
o.guardada = await pide("/api/foto-prueba?n=0");          // no vuelve a llamar a la IA
o.nueva = await pide("/api/foto-prueba?n=0&nueva=1");
o.noExiste = (await pide("/api/foto-prueba?n=7"))[0];
const r = await api(new Request("https://x/api/auth/primer-admin", { method: "POST", headers: { "content-type": "application/json" },
  body: JSON.stringify({ codigo: "PRUEBA-123", usuario: "dueno", clave: "una-clave-larga-1" }) }), env);
const cookie = "ma_s=" + (r.headers.get("set-cookie") || "").match(/ma_s=([a-f0-9]*)/)[1];
o.sinSesion = (await pide("/api/foto-prueba?n=1"))[0];
o.admin = await pide("/api/foto-prueba?n=1", cookie);
for (let k = 0; k < 25; k++) await pide("/api/foto-prueba?n=2&nueva=1", cookie);
o.tope = (await pide("/api/foto-prueba?n=2&nueva=1", cookie))[0];
o.llamadas = llamadas;
console.log(JSON.stringify(o));
