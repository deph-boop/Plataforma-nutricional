// Auditoría 10: resume una carpeta de regresión (resultado_*.json de matriz, ronda3 … ronda14) contando cada clase por separado:
// PASS / FAIL / NOT_RUN / BLOCKED / NO_APLICA / AUSENTE (archivo que falta o que no se puede leer). Lista además cada caso que no
// es PASS con su nombre. Uso: node resume_regresion.mjs <carpeta> [suite …]
// Formatos que entiende: matriz {casos:[{id,status}]}; ronda3–7 {pruebas:[{id,status,checks:[{nombre,ok}]}], comprobaciones};
// ronda8–14 {grupos:[{id, checks:[{nombre, clase}]}], pruebas:[archivos]} (se lee grupos primero).
import fs from "node:fs"; import path from "node:path";
const [dir, ...pedidas] = process.argv.slice(2);
const SUITES = pedidas.length ? pedidas : ["matriz", "ronda3", "ronda4", "ronda5", "ronda6", "ronda7", "ronda8", "ronda9", "ronda10", "ronda11", "ronda12", "ronda13", "ronda14", "ronda14_antes"];
const CLASES = ["PASS", "FAIL", "NOT_RUN", "BLOCKED", "NO_APLICA"];
const tot = Object.fromEntries([...CLASES, "AUSENTE"].map(k => [k, 0])); const filas = [];
for(const s of SUITES){
  const f = path.join(dir, `resultado_${s}.json`); let r;
  try{ r = JSON.parse(fs.readFileSync(f, "utf8")); }catch(e){ tot.AUSENTE++; filas.push({s, c: {AUSENTE: 1}, malos: ["(sin resultado: " + e.message.slice(0, 80) + ")"]}); continue; }
  const c = {}, malos = [], suma = (k, nombre) => { c[k] = (c[k] || 0) + 1; if(k !== "PASS") malos.push(k + " " + nombre); };
  if(Array.isArray(r.casos)) r.casos.forEach(x => suma(x.status || x.estado, x.id + " " + String(x.titulo || x.nombre || "").slice(0, 90)));
  else if(Array.isArray(r.grupos)) r.grupos.forEach(g => (g.checks || []).forEach(x => suma(x.clase || (x.ok ? "PASS" : "FAIL"), String(g.nombre || g.id || "") + " · " + String(x.nombre).slice(0, 110))));
  else if(Array.isArray(r.pruebas)) r.pruebas.forEach(p => (p.checks || []).forEach(x => {
    const k = x.ok === true ? "PASS" : (p.status && p.status !== "PASS" && p.status !== "FAIL" ? p.status : "FAIL"); suma(k, p.id + " · " + String(x.nombre).slice(0, 110)); }));
  for(const k of Object.keys(c)) tot[k] = (tot[k] || 0) + c[k];
  filas.push({s, c, malos, sha: String(r.html_sha256 || r.html_sha || r.sha || "").slice(0, 12), nav: r.navegador || ""});
}
for(const f of filas){ console.log(f.s.padEnd(14), CLASES.map(k => k + " " + (f.c[k] || 0)).join(" · ") + (f.c.AUSENTE ? " · AUSENTE 1" : ""), f.sha ? "· html " + f.sha : "");
  f.malos.forEach(m => console.log("    " + m)); }
console.log("TOTAL".padEnd(14), [...CLASES, "AUSENTE"].map(k => k + " " + tot[k]).join(" · "));
