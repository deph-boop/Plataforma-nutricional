// Auditoría 12: igual a auditoria_10/rendimiento/resume.mjs, más el percentil 90 (p90) que pide el mandato (§6, bloque E).
// Junta las corridas de corre.sh: mediana (p50), p90 y p95 (por rango más cercano) de cada medida, por versión.
import fs from "fs"; import path from "path";
const [OUT, R] = [process.argv[2], +process.argv[3] || 5];
const q = (xs, p) => { const s = xs.filter(x=>x!=null && isFinite(x)).sort((a, b)=>a - b); if(!s.length) return null; return s[Math.min(s.length - 1, Math.max(0, Math.ceil(p * s.length) - 1))]; };
const res = {};
for(const v of ["base", "final"]){ const ds = [];
  for(let i = 1; i <= R; i++){ const f = path.join(OUT, `${v}_${i}.json`); if(!fs.existsSync(f)) continue; const j = JSON.parse(fs.readFileSync(f, "utf8")); const d = j.grupos && j.grupos[0] && j.grupos[0].checks[0] && j.grupos[0].checks[0].detalle; if(d) ds.push(d); }
  const col = f => ds.flatMap(d=>{ try{ const x = f(d); return Array.isArray(x) ? x : [x]; }catch(e){ return []; } });
  const m = {corridas: ds.length, abrir_ms: col(d=>d.abrir_ms), dcl_ms: col(d=>d.arranque.domContentLoaded_ms), load_ms: col(d=>d.arranque.load_ms),
    explorar_fria_ms: col(d=>d.explorar.fria), explorar_tibia_ms: col(d=>d.explorar.tibia), explorar_tras_guardar_irrelevante_ms: col(d=>d.explorar.trasGuardarIrrelevante),
    explorar_tras_guardar_relevante_ms: col(d=>d.explorar.trasGuardarRelevante), vista_explorar_ms: col(d=>d.vistaExplorar_ms),
    semana_1_ms: col(d=>d.semana_ms[1]), semana_4_ms: col(d=>d.semana_ms[4]), semana_7_ms: col(d=>d.semana_ms[7]),
    memoria_fin_mb: col(d=>d.memoria_mb.fin), tareas_largas_n: col(d=>d.tareasLargas.n), tarea_larga_max_ms: col(d=>d.tareasLargas.max), recetario: col(d=>d.recetario)};
  res[v] = Object.fromEntries(Object.entries(m).map(([k, x])=>[k, Array.isArray(x) ? {n: x.length, p50: q(x, .5), p90: q(x, .9), p95: q(x, .95), valores: x} : x])); }
fs.writeFileSync(path.join(OUT, "resumen.json"), JSON.stringify(res, null, 1));
const f = (v, k, p) => String(res[v] && res[v][k] ? res[v][k][p] : null).padStart(7);
for(const k of Object.keys(res.base || {})) if(k!=="corridas") console.log(k.padEnd(38), "base p50", f("base", k, "p50"), "p90", f("base", k, "p90"), "p95", f("base", k, "p95"), "| final p50", f("final", k, "p50"), "p90", f("final", k, "p90"), "p95", f("final", k, "p95"));
