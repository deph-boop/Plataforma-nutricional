// Prueba del dictado libre (worker/dictado.js) sin internet: D1 = SQLite en memoria, Workers AI simulado.
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import { api } from "../worker/index.js";
import { _reiniciaCache } from "../worker/acceso.js";
import { limpiaDictado, lineasComida, MODELO_TEXTO } from "../worker/dictado.js";

const sql = new DatabaseSync(":memory:");
const stmt = (q, args = []) => ({ bind: (...a) => stmt(q, a), all: async () => ({ results: sql.prepare(q).all(...args) }),
  first: async () => sql.prepare(q).get(...args) ?? null, run: async () => { sql.prepare(q).run(...args); return {}; }, _run() { sql.prepare(q).run(...args); } });
const DB = { prepare: q => stmt(q), batch: async l => { sql.exec("BEGIN"); try { l.forEach(s => s._run()); sql.exec("COMMIT"); } catch (e) { sql.exec("ROLLBACK"); throw e; } return []; } };

// Lo que devolvería el modelo para el relato del propietario (2026-12-10), con algunos errores de tipo a propósito
const RESPUESTA = {
  comidas: [
    { comida: "Desayuno", hora: null, alimentos: [
      { nombre: "pan integral", cantidad: "2 tostadas", gramos: null, kcal_dichas: null },
      { nombre: "huevo", cantidad: "2", gramos: 130, kcal_dichas: null },
      { nombre: "lechuga", cantidad: "2 hojitas", gramos: null, kcal_dichas: null },
      { nombre: "café descafeinado", cantidad: "1 cucharadita", gramos: null, kcal_dichas: null },
      { nombre: "leche", cantidad: null, gramos: "70", kcal_dichas: null }] },
    { comida: "Colación", hora: null, alimentos: [{ nombre: "nectarín", cantidad: "4 chicos", gramos: 200, kcal_dichas: null }] },
    { comida: "Almuerzo", hora: null, alimentos: [
      { nombre: "tallarines", cantidad: "1 tacita", gramos: null, kcal_dichas: null },
      { nombre: "garbanzos en conserva", cantidad: null, gramos: 230, kcal_dichas: null },
      { nombre: "lechuga", cantidad: null, gramos: 50, kcal_dichas: null },
      { nombre: "cebollín", cantidad: null, gramos: null, kcal_dichas: null }] },
    { comida: "Comida rara", hora: "15:30", alimentos: [
      { nombre: "pan integral", cantidad: null, gramos: 100, kcal_dichas: null },
      { nombre: "chilenito, con manjar", cantidad: "1", gramos: null, kcal_dichas: 450 }] }],
  compras: [{ producto: "huevos", cantidad: 180, unidad: "un", precio_total: "28.000", peso_unidad_g: 62.5 },
            { producto: "papas", cantidad: 25, unidad: "kg", precio_total: 14000, peso_unidad_g: null },
            { producto: "", cantidad: 1, unidad: "xx", precio_total: 1, peso_unidad_g: null }],
  planes: ["comer pan con huevo más tarde", "hacer deporte en un rato"] };

const llamadas = [];
let modo = "objeto";
const AI = { run: async (m, o) => {
  llamadas.push({ m, sistema: o.messages[0].content.length, usuario: o.messages[1].content, esquema: !!(o.response_format && o.response_format.json_schema) });
  if (modo === "falla") throw new Error("3040: capacity");
  const usage = { prompt_tokens: 1800, completion_tokens: 500 };
  if (modo === "texto") return { response: "Aquí va: " + JSON.stringify(RESPUESTA) + " listo", usage };
  if (modo === "basura") return { response: "no sé", usage };
  return { response: RESPUESTA, usage };
} };
const env = { DB, AI, CODIGO_INICIAL_SHA256: createHash("sha256").update("PRUEBA-123").digest("hex") };
_reiniciaCache();

const pide = async (ruta, { cuerpo, cookie = "" } = {}) => {
  const h = cookie ? { cookie } : {}; if (cuerpo !== undefined) h["content-type"] = "application/json";
  const r = await api(new Request("https://x" + ruta, { method: "POST", headers: h, body: JSON.stringify(cuerpo) }), env);
  return [r.status, await r.json()];
};
const TEXTO = "Estoy comiendo 2 tostadas de pan integral, 2 huevos como 130 gramos, 2 lechuguitas y un café descafeinado con 70 ml de leche…";
const o = {};
o.limpia = limpiaDictado(RESPUESTA);
o.lineas = lineasComida(o.limpia);
const [st, r1] = await pide("/api/dictado/comida", { cuerpo: { texto: TEXTO } });     // sin cuentas: abierto
o.r1 = [st, r1.lineas, r1.compras.length, r1.planes];
o.llamada = llamadas[0] && [llamadas[0].m === MODELO_TEXTO, llamadas[0].esquema, llamadas[0].usuario === TEXTO, llamadas[0].sistema > 500];
modo = "texto"; o.texto = (await pide("/api/dictado/comida", { cuerpo: { texto: TEXTO } }))[0];
modo = "basura"; o.basura = (await pide("/api/dictado/comida", { cuerpo: { texto: TEXTO } }))[0];
modo = "falla"; o.falla = (await pide("/api/dictado/comida", { cuerpo: { texto: TEXTO } }))[0];
modo = "objeto";
o.corto = (await pide("/api/dictado/comida", { cuerpo: { texto: "hola" } }))[0];
o.largo = (await pide("/api/dictado/comida", { cuerpo: { texto: "x".repeat(4001) } }))[0];
o.uso = sql.prepare("SELECT tipo, n, ROUND(neuronas) AS neu FROM ia_uso").all().map(x => [x.tipo, x.n, x.neu]);
// tope del día (fotos + dictado): sin llamar al modelo
sql.exec("INSERT INTO ia_uso VALUES (date('now'), 'flux2', 60, 9400)");
const antes = llamadas.length;
o.tope = [(await pide("/api/dictado/comida", { cuerpo: { texto: TEXTO } }))[0], llamadas.length === antes];
sql.exec("DELETE FROM ia_uso WHERE tipo = 'flux2'");
// con cuentas: hace falta sesión
await pide("/api/auth/primer-admin", { cuerpo: { codigo: "PRUEBA-123", usuario: "dueno", clave: "una-clave-larga-1" } });
o.sinSesion = (await pide("/api/dictado/comida", { cuerpo: { texto: TEXTO } }))[0];
console.log(JSON.stringify(o));
