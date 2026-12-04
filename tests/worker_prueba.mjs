// Prueba del Worker de sincronización con una base SQLite en memoria que imita a D1 (node:sqlite).
import { DatabaseSync } from "node:sqlite";
import { api } from "../worker/index.js";

const sql = new DatabaseSync(":memory:");
const stmt = (q, args = []) => ({
  bind: (...a) => stmt(q, a),
  all: async () => ({ results: sql.prepare(q).all(...args) }),
  first: async () => sql.prepare(q).get(...args) ?? null,
  run: async () => { sql.prepare(q).run(...args); return { success: true }; },
  _run() { sql.prepare(q).run(...args); },
});
const DB = { prepare: q => stmt(q), batch: async l => { sql.exec("BEGIN"); try { l.forEach(s => s._run()); sql.exec("COMMIT"); } catch (e) { sql.exec("ROLLBACK"); throw e; } return []; } };

const tok = "a".repeat(64), otro = "b".repeat(64);
const pide = async (ruta, { metodo = "GET", token = tok, cuerpo, env = { DB } } = {}) => {
  const r = await api(new Request("https://x" + ruta, { method: metodo, headers: token ? { authorization: "Bearer " + token } : {},
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) }), env);
  return [r.status, await r.json()];
};
const out = {};
out.sinDB = await pide("/api/estado", { env: {} });
out.estado = await pide("/api/estado");
out.sinToken = (await pide("/api/sync", { token: "" }))[0];
out.vacio = await pide("/api/sync");
out.sube = (await pide("/api/sync/perfil", { metodo: "PUT", cuerpo: { t: 10, partes: ["1g.abc", "def="] } }))[0];
out.vieja = (await pide("/api/sync/perfil", { metodo: "PUT", cuerpo: { t: 9, partes: ["zzz"] } }))[0];
out.baja = await pide("/api/sync/perfil");
out.nueva = (await pide("/api/sync/perfil", { metodo: "PUT", cuerpo: { t: 11, partes: ["xyz"] } }))[0];
out.baja2 = (await pide("/api/sync/perfil"))[1];
out.lista = (await pide("/api/sync"))[1];
out.otraCuenta = (await pide("/api/sync", { token: otro }))[1];
out.malaClave = (await pide("/api/sync/secretos", { metodo: "PUT", cuerpo: { t: 1, partes: ["a"] } }))[0];
out.malosDatos = (await pide("/api/sync/plan", { metodo: "PUT", cuerpo: { t: 1, partes: ["<script>"] } }))[0];
out.guardaToken = sql.prepare("SELECT COUNT(*) n FROM sync_seccion WHERE cuenta = ?").get(tok).n;
console.log(JSON.stringify(out));
