// Resume un resultado de ronda14 (--salida=…json): «PASS/total» y los nombres cortos de las verificaciones que fallan.
// Uso: node cuenta.mjs <resultado.json> [etiqueta] [nota-si-falla]
import fs from "node:fs"; import path from "node:path";
const [f, et = path.basename(f || "", ".json"), nota = ""] = process.argv.slice(2);
const r = JSON.parse(fs.readFileSync(f, "utf8")); const cs = (r.grupos || []).flatMap(g => g.checks || []);
const ok = c => c.ok === true || c.estado === "PASS"; const fa = cs.filter(c => !ok(c)).map(c => String(c.nombre || "").split(" ")[0]);
console.log(et.padEnd(36), (cs.filter(ok).length + "/" + cs.length).padEnd(7), fa.length ? "FALLAN: " + fa.join(", ") + (nota ? "  " + nota : "") : "todas PASS");
