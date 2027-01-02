// Auditoría 11 (R22-AUD-13): lista, POR ID, cada comprobación que no es PASS ni FAIL en una carpeta de regresión, con los campos
// literales del JSON (estado de la prueba, ok y clase de la comprobación) y la clase con que la cuenta resume_regresion.mjs.
// Uso: node qa/fase3/regresion_r14/auditoria_11/herramientas/conteo_por_id.mjs <carpeta>
import fs from "node:fs"; import path from "node:path";
const dir = process.argv[2]; const filas = [];
for(const f of fs.readdirSync(dir).filter(x=>/^resultado_.*\.json$/.test(x) && !/antes/.test(x)).sort()){
  const r = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")), s = f.replace(/^resultado_|\.json$/g, "");
  if(Array.isArray(r.casos)) r.casos.forEach(x=>{ const e = x.status || x.estado; if(!/^(PASS|FAIL)$/.test(e)) filas.push([s, x.id, "-", "caso", e, "-", e]); });
  else if(Array.isArray(r.grupos)) r.grupos.forEach(g=>(g.checks||[]).forEach((c, i)=>{ const k = c.clase || (c.ok ? "PASS" : "FAIL"); if(!/^(PASS|FAIL)$/.test(k)) filas.push([s, g.grupo || g.id || g.nombre, i, (c.nombre||"").slice(0, 70), g.status || "-", JSON.stringify(c.ok) + "/" + (c.clase||"-"), k]); }));
  else (r.pruebas||[]).forEach(p=>(p.checks||[]).forEach((c, i)=>{ const k = c.ok===true ? "PASS" : (p.status && p.status!=="PASS" && p.status!=="FAIL" ? p.status : "FAIL"); if(!/^(PASS|FAIL)$/.test(k)) filas.push([s, p.id, i, (c.nombre||c.paso||"").slice(0, 70), p.status, JSON.stringify(c.ok) + "/" + (c.clase||"-"), k]); }));
}
const t = {}; filas.forEach(f=>{ t[f[6]] = (t[f[6]]||0) + 1; });
console.log("suite | prueba | n.º | comprobación | estado de la prueba | ok/clase literal | clase contada");
filas.forEach(f=>console.log(f.join(" | ")));
console.log("TOTAL " + JSON.stringify(t));
const lit = {}; filas.forEach(f=>{ const k = f[5]!=="-" && f[5].split("/")[1]!=="-" ? f[5].split("/")[1] : f[4]; lit[k] = (lit[k]||0) + 1; });
console.log("Si cada comprobación se cuenta con SU clase literal (o, sin ella, con el estado de su prueba): " + JSON.stringify(lit));
const pr = {}; const vistos = new Set(); filas.forEach(f=>{ const id = f[0] + "/" + f[1]; if(vistos.has(id)) return; vistos.add(id); pr[f[4]==="-" || f[3]==="caso" ? f[6] : f[4]] = (pr[f[4]==="-" || f[3]==="caso" ? f[6] : f[4]]||0) + 1; });
console.log("Si se cuenta una vez por PRUEBA (no por comprobación): " + JSON.stringify(pr));
