// 12.ª ronda (bloque K): mide el tiempo de planificaSemana (perfil adulto sintético, máximo 40.000). Uso: node qa/fase3/medicion_r12.mjs <carpeta app>
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url); const { chromium } = require("playwright");
const APP = process.argv[2];
const tipos = {".html":"text/html; charset=utf-8", ".js":"text/javascript", ".json":"application/json", ".css":"text/css"};
const srv = http.createServer((q, r)=>{ const f = path.join(APP, decodeURIComponent(q.url.split("?")[0])); if(!fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, {"content-type": tipos[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(r); }).listen(0);
const b = await chromium.launch(); const p = await b.newPage();
await p.goto(`http://127.0.0.1:${srv.address().port}/Mi%20alimentacion%20v1.4.html`); await p.waitForFunction(()=>typeof S!=="undefined" && typeof planificaSemana==="function");
const r = await p.evaluate(async ()=>{ Object.assign(S.perfil, {edad:30, sexo:"M", estatura:165, peso:62, actividad:1.375, objetivo:"mantener"}); S.prefs.presupuesto = 40000; S.prefs.sinLimite = false; S.prefs.franjas = ["Desayuno","Almuerzo","Once"]; guardar("perfil","prefs"); await new Promise(ok => preparaPlanificador(ok));
  const t = []; for(let i=0; i<6; i++){ const t0 = performance.now(); const pl = conSobras(()=>planificaSemana("equilibrado")); if(!i) t.esp = Object.keys(pl.plan).length; t.push(Math.round(performance.now()-t0)); } return {t, esp: t.esp, recetas: S.recetas.length}; });
console.log(JSON.stringify({app: APP, ms: r.t, espacios: r.esp, recetas: r.recetas, mediana: r.t.slice(1).sort((a,b)=>a-b)[2]}));
await b.close(); srv.close();
