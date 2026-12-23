// Tamaño del HTML principal frente al límite de 2 MiB (2.097.152 bytes; tests/test_db.py lo exige).
// Informa cuánto queda y cuánto ocupa cada parte (datos incrustados, código, comentarios), para decidir a tiempo la
// separación en módulos (docs/MODULOS.md). Sale con código 1 si se pasa del límite o si quedan menos de --minimo bytes.
// Uso: node scripts/tamano_html.mjs [--minimo=4096] [--json]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const HTML = path.join(RAIZ, "app", "Mi alimentacion v1.4.html");
const LIMITE = 2 * 1024 * 1024;
const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || "").slice(k.length + 3);
const MINIMO = Number(arg("minimo") || 4096);
const B = s => Buffer.byteLength(s);

const h = fs.readFileSync(HTML, "utf8");
const total = B(h);
const scripts = [...h.matchAll(/<script(?![^>]*src)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const datos = scripts.find(s => s.includes("window.__DATOS=")) || "";
const app = scripts.filter(s => s !== datos).reduce((a, s) => a + s, "");
const i0 = app.indexOf("/* FASE3-MOTOR-INICIO"), i1 = app.indexOf("/* FASE3-MOTOR-FIN */");
const motor = i0 >= 0 && i1 > i0 ? app.slice(i0, i1) : "";
// comentarios aproximados (para orientar, no para decidir): bloques /* */ y líneas que empiezan con //
const bloques = [...app.matchAll(/\/\*[\s\S]*?\*\//g)].reduce((a, m) => a + B(m[0]), 0);
const lineas = [...app.matchAll(/^\s*\/\/.*$/gm)].reduce((a, m) => a + B(m[0]), 0);
const r = {
  archivo: path.relative(RAIZ, HTML), bytes: total, limite: LIMITE, quedan: LIMITE - total, uso_pct: Math.round(total / LIMITE * 1000) / 10,
  partes: { datos_incrustados: B(datos), codigo_app: B(app), motor_F3: B(motor), comentarios_bloque_aprox: bloques, comentarios_linea_aprox: lineas,
    html_y_css: total - B(datos) - B(app) },
  minimo_exigido: MINIMO,
};
r.estado = r.quedan < 0 ? "EXCEDE" : r.quedan < MINIMO ? "CASI_LLENO" : "OK";
if (process.argv.includes("--json")) console.log(JSON.stringify(r, null, 1));
else {
  const f = x => x.toLocaleString("es-CL");
  console.log(`${r.archivo}: ${f(total)} de ${f(LIMITE)} bytes (${r.uso_pct} %) · quedan ${f(r.quedan)} · ${r.estado}`);
  for (const [k, v] of Object.entries(r.partes)) console.log(`  ${k.padEnd(26)} ${f(v).padStart(12)}`);
}
process.exit(r.estado === "OK" ? 0 : 1);
