// Clasifica cada mutante de la auditoría 11: DETECTADO / SOBREVIVE / ERROR_EJECUCION / NO_APLICA. Uso: node clasifica.mjs <carpeta-temporal>
// Junta TODOS los grupos del mutante (ronda14 y otros arneses). DETECTADO: falla al menos una verificación de comportamiento (las de
// «sin errores de página» son higiene y no cuentan). ERROR_EJECUCION: falta un resultado, un grupo no corrió o solo falló la higiene.
import fs from "fs"; import path from "path";
const T = process.argv[2], m = JSON.parse(fs.readFileSync(path.join(T, "m.json"), "utf8")), filas = [];
const grupos = j => j.grupos || j.pruebas || [];
for(const [k, v] of Object.entries(m)){
  if(v.error){ filas.push([k, "-", "NO_APLICA", v.error]); continue; }
  const hs = [...new Set(v.grupos.map(g=>g.includes(":") ? g.split(":")[0] : "r14"))], malos = [], todos = [], faltan = [];
  for(const h of hs){ const js = path.join(T, "m", `${k}.${h}.json`);
    if(!fs.existsSync(js)){ const lg = path.join(T, "m", `${k}.${h}.log`), log = fs.existsSync(lg) ? fs.readFileSync(lg, "utf8") : ""; faltan.push(h + ": " + ((log.match(/(TimeoutError|Error)[^\n]{0,140}/) || ["sin resultado"])[0])); continue; }
    const gs = grupos(JSON.parse(fs.readFileSync(js, "utf8"))); const esperados = v.grupos.filter(g=>(g.includes(":") ? g.split(":")[0] : "r14")===h).map(g=>g.includes(":") ? g.split(":")[1] : g);
    esperados.forEach(id=>{ const g = gs.find(x=>x.id===id); if(!g || !(g.checks||[]).length){ faltan.push(h + ":" + id + " sin resultado"); return; }
      g.checks.forEach(c=>{ todos.push(c); if(c.clase!=="PASS" && c.ok!==true && c.ok!==null) malos.push({g: id, c}); }); }); }
  const comp = malos.filter(x=>!/sin errores de p[aá]gina/.test(x.c.nombre));
  const est = comp.length ? "DETECTADO" : faltan.length || !todos.length ? "ERROR_EJECUCION" : malos.length ? "ERROR_EJECUCION" : "SOBREVIVE";
  filas.push([k, v.grupos.join(","), est, comp.length ? comp.map(x=>x.c.nombre.split(" ")[0] + (/^R\d/.test(x.c.nombre) ? "(" + x.g + ")" : "")).join(",") : (faltan.join("; ") || (malos.length ? "solo higiene" : "ninguna falla"))]); }
filas.forEach(f=>console.log(f.join(" ")));
const n = e => filas.filter(f=>f[2]===e).length;
console.log(`# Resumen: ${filas.length} mutantes; DETECTADO ${n("DETECTADO")}; SOBREVIVE ${n("SOBREVIVE")}; ERROR_EJECUCION ${n("ERROR_EJECUCION")}; NO_APLICA ${n("NO_APLICA")}`);
