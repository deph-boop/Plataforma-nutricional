// Auditoría 12 (R23-AUD-11): lista, POR ID, cada comprobación que no es PASS ni FAIL en una carpeta de regresión y la clase con que se
// cuenta. CORRIGE la versión de la auditoría 11 (auditoria_11/herramientas/conteo_por_id.mjs, líneas 8–10, que se conserva sin cambios
// como evidencia histórica): allí una comprobación de una prueba con estado BLOCKED se contaba BLOCKED aunque su detalle dijera
// «NOT_RUN: …» (ronda6 A11Y-R6[2]: el JSON suma 80 PASS, 1 NOT_RUN y 2 BLOCKED; la versión anterior informaba 80 PASS y 3 BLOCKED).
// Regla, POR COMPROBACIÓN y en este orden: 1) su clase explícita (c.clase); 2) un prefijo explícito al comienzo de su detalle de texto
// (NOT_RUN:, BLOCKED:, NO_APLICA:, AUSENTE:); 3) ok === true → PASS; 4) el estado de su prueba o grupo, si no es PASS ni FAIL; 5) FAIL.
// Nunca convierte NO_APLICA/AUSENTE en PASS ni reclasifica un producto para cuadrar números. Las comprobaciones de higiene (su nombre
// dice «higiene») se listan aparte: no cierran ningún hallazgo.
// Uso: node conteo_por_id.mjs <carpeta> [--json=<archivo>]   ·   node conteo_por_id.mjs --prueba  (fixture mixto, ver abajo)
import fs from "node:fs"; import path from "node:path";
const PREF = /^\s*(NOT_RUN|BLOCKED|NO_APLICA|AUSENTE)\b/;
export function claseDe(c, estadoPadre){
  if(c && typeof c.clase==="string" && c.clase) return c.clase;
  const d = c && typeof c.detalle==="string" ? c.detalle.match(PREF) : null; if(d) return d[1];
  if(c && c.ok===true) return "PASS";
  if(estadoPadre && !/^(PASS|FAIL)$/.test(estadoPadre)) return estadoPadre;
  return "FAIL";
}
export function filasDe(r, s){ const filas = [];
  const fila = (id, i, nombre, estado, c, k) => filas.push({suite: s, id, i, nombre: String(nombre||"").slice(0, 90), estadoPadre: estado || "-", literal: JSON.stringify(c ? c.ok : null) + "/" + ((c && c.clase) || "-"), clase: k, higiene: /higiene/i.test(String(nombre||""))});
  if(Array.isArray(r.casos)) r.casos.forEach(x=>{ const e = x.status || x.estado; fila(x.id, "-", "caso", e, null, e); });
  if(Array.isArray(r.grupos)) r.grupos.forEach(g=>(g.checks||[]).forEach((c, i)=>fila(g.grupo || g.id || g.nombre, i, c.nombre, g.status, c, claseDe(c, g.status))));
  if(Array.isArray(r.pruebas)) r.pruebas.forEach(p=>(p.checks||[]).forEach((c, i)=>fila(p.id, i, c.nombre || c.paso, p.status, c, claseDe(c, p.status))));
  return filas; }
function cuenta(filas){ const t = {}; filas.forEach(f=>{ t[f.clase] = (t[f.clase]||0) + 1; }); return t; }
if(process.argv[2]==="--prueba"){
  // fixture MIXTO: un archivo con «pruebas» y otro con «grupos», clases explícitas, prefijos en el detalle, estados de prueba, higiene
  const r1 = {pruebas:[{id:"P1", status:"BLOCKED", checks:[{nombre:"a", ok:true}, {nombre:"b", ok:null, detalle:"NOT_RUN: sin ventana"}, {nombre:"c", ok:false, detalle:"no hay lector"}]},
                      {id:"P2", status:"PASS", checks:[{nombre:"d", ok:false, clase:"NO_APLICA"}, {nombre:"e", ok:true}]},
                      {id:"P3", status:"FAIL", checks:[{nombre:"f", ok:false}, {nombre:"g", ok:false, detalle:"AUSENTE: no implementado"}]}]};
  const r2 = {grupos:[{grupo:"G1", status:"FAIL", checks:[{nombre:"h", ok:false, clase:"BLOCKED"}, {nombre:"i", ok:false, detalle:"BLOCKED: no hay D1"}, {nombre:"j higiene sin errores", ok:true, clase:"PASS"}, {nombre:"k", ok:false}]}]};
  const f = filasDe(r1, "uno").concat(filasDe(r2, "dos")), t = cuenta(f), id = f.map(x=>x.suite + "/" + x.id + "[" + x.i + "]=" + x.clase);
  const esperado = {PASS:3, NOT_RUN:1, BLOCKED:3, NO_APLICA:1, FAIL:2, AUSENTE:1};   // escrito a mano: a e j PASS · b NOT_RUN · c h i BLOCKED · d NO_APLICA · f k FAIL · g AUSENTE
  const ok = JSON.stringify(Object.keys(esperado).sort().map(k=>[k, esperado[k]]))===JSON.stringify(Object.keys(t).sort().map(k=>[k, t[k]])) && id.includes("uno/P1[1]=NOT_RUN") && id.includes("uno/P1[2]=BLOCKED") && f.filter(x=>x.higiene).length===1;
  console.log(JSON.stringify({ok, t, esperado, id})); process.exit(ok ? 0 : 1);
}
const dir = process.argv[2], salidaJson = (process.argv.find(a=>a.startsWith("--json="))||"").slice(7); let filas = [];
for(const f of fs.readdirSync(dir).filter(x=>/^resultado_.*\.json$/.test(x) && !/antes/.test(x)).sort()){
  const r = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")); filas = filas.concat(filasDe(r, f.replace(/^resultado_|\.json$/g, ""))); }
const no = filas.filter(f=>!/^(PASS|FAIL)$/.test(f.clase));
console.log("suite | prueba | n.º | comprobación | estado de la prueba | ok/clase literal | clase contada | higiene");
no.forEach(f=>console.log([f.suite, f.id, f.i, f.nombre, f.estadoPadre, f.literal, f.clase, f.higiene ? "sí" : ""].join(" | ")));
console.log("TOTAL (no PASS ni FAIL) " + JSON.stringify(cuenta(no)));
console.log("TOTAL (todas las comprobaciones) " + JSON.stringify(cuenta(filas)) + " · n = " + filas.length + " · higiene = " + filas.filter(f=>f.higiene).length);
if(salidaJson) fs.writeFileSync(salidaJson, JSON.stringify({regla: "clase explícita → prefijo del detalle → ok → estado de la prueba → FAIL", total: cuenta(filas), n: filas.length, filas}, null, 1));
