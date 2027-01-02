// Auditoría 10: compara DOS carpetas de regresión comprobación por comprobación (no solo los totales).
// Uso: node compara_pasadas.mjs <carpeta-A> <carpeta-B> [suite …]
// Clave de cada comprobación: suite + grupo/prueba + nombre (+ n.º de repetición si el mismo nombre aparece dos veces en el grupo).
// Lista: (1) comprobaciones con clase distinta en A y en B; (2) las que están solo en A o solo en B (un nombre con cifras variables
// aparece aquí como «solo en A» + «solo en B»; se muestran para revisarlas a mano, no se ocultan).
import fs from "node:fs"; import path from "node:path";
const [dA, dB, ...pedidas] = process.argv.slice(2);
if(!dA || !dB){ console.error("uso: node compara_pasadas.mjs <carpeta-A> <carpeta-B> [suite …]"); process.exit(2); }
const SUITES = pedidas.length ? pedidas : ["matriz", "ronda3", "ronda4", "ronda5", "ronda6", "ronda7", "ronda8", "ronda9", "ronda10", "ronda11", "ronda12", "ronda13", "ronda14"];
const lee = (dir, s) => { const m = new Map(); let r; try{ r = JSON.parse(fs.readFileSync(path.join(dir, `resultado_${s}.json`), "utf8")); }catch(e){ return null; }
  const pon = (g, nombre, k) => { let key = g + " · " + nombre, i = 2; while(m.has(key)) key = g + " · " + nombre + " #" + (i++); m.set(key, k); };
  if(Array.isArray(r.casos)) r.casos.forEach(x => pon("matriz", x.id, x.status || x.estado));
  else if(Array.isArray(r.grupos)) r.grupos.forEach(g => (g.checks || []).forEach(x => pon(String(g.nombre || g.id || ""), String(x.nombre), x.clase || (x.ok ? "PASS" : "FAIL"))));
  else if(Array.isArray(r.pruebas)) r.pruebas.forEach(p => (p.checks || []).forEach(x => pon(p.id, String(x.nombre),
    x.ok === true ? "PASS" : (p.status && p.status !== "PASS" && p.status !== "FAIL" ? p.status : "FAIL"))));
  return m; };
let tot = {iguales: 0, distintas: 0, soloA: 0, soloB: 0, ausentes: 0};
for(const s of SUITES){
  const A = lee(dA, s), B = lee(dB, s);
  if(!A || !B){ tot.ausentes++; console.log(`${s}: falta el resultado en ${!A ? "A" : ""}${!A && !B ? " y " : ""}${!B ? "B" : ""}`); continue; }
  const dist = [], sA = [], sB = []; let ig = 0;
  for(const [k, v] of A){ if(!B.has(k)) sA.push(k + " = " + v); else if(B.get(k) !== v) dist.push(`${k}: A ${v} → B ${B.get(k)}`); else ig++; }
  for(const [k, v] of B) if(!A.has(k)) sB.push(k + " = " + v);
  tot.iguales += ig; tot.distintas += dist.length; tot.soloA += sA.length; tot.soloB += sB.length;
  console.log(`${s.padEnd(8)} A ${A.size} · B ${B.size} · iguales ${ig} · clase distinta ${dist.length} · solo en A ${sA.length} · solo en B ${sB.length}`);
  for(const x of dist) console.log("   DISTINTA  " + x.slice(0, 260));
  for(const x of sA) console.log("   SOLO A    " + x.slice(0, 260));
  for(const x of sB) console.log("   SOLO B    " + x.slice(0, 260));
}
console.log("TOTAL", JSON.stringify(tot));
