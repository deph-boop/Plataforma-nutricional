// Clasifica cada mutante: DETECTADO / SOBREVIVE / ERROR_EJECUCION (ver corre.sh). Uso: node clasifica.mjs <carpeta-temporal>
import fs from "fs"; import path from "path";
const T = process.argv[2], m = JSON.parse(fs.readFileSync(path.join(T, "m.json"), "utf8")), filas = [];
for(const [k, v] of Object.entries(m)){
  if(v.error){ filas.push([k, "-", "NO_APLICA", v.error]); continue; }
  const js = path.join(T, "m", k + ".json"), log = fs.existsSync(path.join(T, "m", k + ".log")) ? fs.readFileSync(path.join(T, "m", k + ".log"), "utf8") : "";
  if(!fs.existsSync(js)){ filas.push([k, v.grupo, "ERROR_EJECUCION", "sin resultado: " + (log.match(/(TimeoutError|Error)[^\n]{0,140}/) || ["?"])[0]]); continue; }
  const g = (JSON.parse(fs.readFileSync(js, "utf8")).grupos || [])[0]; if(!g){ filas.push([k, v.grupo, "ERROR_EJECUCION", "grupo sin resultado"]); continue; }
  const malos = g.checks.filter(c=>c.clase!=="PASS"), comp = malos.filter(c=>!/sin errores de p[aá]gina/.test(c.nombre));
  const est = !g.checks.length ? "ERROR_EJECUCION" : comp.length ? "DETECTADO" : malos.length ? "ERROR_EJECUCION" : "SOBREVIVE";
  filas.push([k, v.grupo, est, (comp.length ? comp : malos).map(c=>c.nombre.split(" ")[0]).join(",") || "ninguna falla"]); }
filas.forEach(f=>console.log(f.join(" ")));
const n = e => filas.filter(f=>f[2]===e).length;
console.log(`# Resumen: ${filas.length} mutantes; DETECTADO ${n("DETECTADO")}; SOBREVIVE ${n("SOBREVIVE")}; ERROR_EJECUCION ${n("ERROR_EJECUCION")}; NO_APLICA ${n("NO_APLICA")}`);
