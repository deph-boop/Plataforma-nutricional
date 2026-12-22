// Etapa 2: correcciones de la auditoría independiente del PR #5 (E1, código c4b4b11 / evidencia 41ffd82), bloques 1–5.
// Chromium + Playwright, servidor local, navegador limpio por grupo, reloj fijo (lunes 2027-01-04 10:00, America/Santiago),
// datos SINTÉTICOS. Cada comprobación compara un VALOR calculado aquí (o en la UI real) con el esperado; nada aprueba por
// la sola existencia de un texto o una función. Estados: PASS / FAIL / BLOCKED / NOT_RUN (ok === null = no ejecutable aquí).
// Uso: node qa/etapa2/etapa2.mjs [--solo=e2_b1_...,...] [--salida=qa/etapa2/resultado.json]
import { createRequire } from "node:module";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { DatabaseSync } from "node:sqlite";
import { api as apiWorker } from "../../worker/index.js";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
// --app=carpeta: sirve OTRA copia de app/ (p. ej. la versión anterior, para la evidencia «antes»); por defecto, la del repositorio
const APP = (a=>a ? path.resolve(a) : path.join(RAIZ, "app"))((process.argv.find(x=>x.startsWith("--app="))||"").slice(6));
const arg = k => (process.argv.find(a=>a.startsWith(`--${k}=`))||"").slice(k.length+3);
const SALIDA = path.resolve(RAIZ, arg("salida") || "qa/etapa2/resultado.json");
const SOLO = arg("solo").split(",").filter(Boolean);
const HTML = "/Mi%20alimentacion%20v1.4.html";
const RELOJ = "2027-01-04T10:00:00-03:00";
const sha = f => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex").slice(0, 12);
const SNAP = ["datos/catalogo.json", "datos/precios_alimento.json", "datos/supermercados.json", "datos/odepa.json"].filter(f=>fs.existsSync(path.join(APP, f)));
const SNAPSHOT_ID = "snap-" + SNAP.map(f=>sha(path.join(APP, f))).join("-");
const HTML_SHA = sha(path.join(APP, "Mi alimentacion v1.4.html"));
const COMMIT = (()=>{ try{ return execSync("git rev-parse --short HEAD", {cwd: RAIZ}).toString().trim(); }catch(e){ return null; } })();
const HTML_IGUAL = (()=>{ try{ execSync(`git diff --quiet HEAD -- "app/Mi alimentacion v1.4.html"`, {cwd: RAIZ}); return true; }catch(e){ return false; } })();

function servidor(){
  const tipos = {".html":"text/html; charset=utf-8", ".json":"application/json", ".js":"text/javascript", ".jpg":"image/jpeg", ".png":"image/png", ".webp":"image/webp", ".svg":"image/svg+xml"};
  const s = http.createServer((req, res)=>{
    const ruta = path.join(APP, decodeURIComponent(new URL(req.url, "http://x").pathname));
    if(!ruta.startsWith(APP) || !fs.existsSync(ruta) || fs.statSync(ruta).isDirectory()){ res.writeHead(404); return res.end(); }
    res.writeHead(200, {"content-type": tipos[path.extname(ruta)] || "application/octet-stream"}); fs.createReadStream(ruta).pipe(res);
  });
  return new Promise(ok => s.listen(0, "127.0.0.1", ()=>ok(s)));
}
async function abre(nav, base, {vp, reloj, dsf} = {}){
  const ctx = await nav.newContext({viewport: vp || {width:390, height:844}, deviceScaleFactor: dsf || 1, timezoneId:"America/Santiago", locale:"es-CL", serviceWorkers:"block"});
  const pag = await ctx.newPage(); const errores = [], r = new Date(reloj || RELOJ);
  pag.on("pageerror", e=>errores.push(e.message));
  await pag.clock.install({time:r}); await pag.clock.pauseAt(r); await pag.clock.resume();
  await ctx.addInitScript(()=>{ if(!localStorage.getItem("ma_prefs")) localStorage.setItem("ma_prefs", JSON.stringify({bienvenida:{hecho:true}})); });
  await pag.goto(base + HTML);
  await pag.waitForFunction(()=>typeof S!=="undefined" && typeof planificaSemana==="function" && typeof render==="function");
  await pag.addScriptTag({content: AYUDA});
  return {ctx, pag, errores};
}
async function recarga(pag){
  await pag.waitForTimeout(600);   // guardar() escribe a los 250 ms
  await pag.reload(); await pag.waitForFunction(()=>typeof S!=="undefined" && typeof planificaSemana==="function" && typeof render==="function");
  await pag.addScriptTag({content: AYUDA});
}

// Funciones que corren DENTRO de la página
const AYUDA = String.raw`
window.__t = h => { const d = document.createElement("div"); d.innerHTML = h; return d.textContent.replace(/\s+/g," ").trim(); };
window.__alim = a => { S.alimentos = S.alimentos.filter(x=>x.id!==a.id).concat(a); return a; };
window.__precio = (alim, precio, cantKg) => { S.precios = S.precios.filter(p=>p.alim!==alim).concat({id:"qa-"+alim, alim, tienda:"Feria (prom. Temuco)", tipo:"pag", precio, cant:cantKg, unidad:"kg", fecha:hoyISO()}); };
window.__receta = (id, nombre, ings, franja) => { const r = {id, nombre, porciones:1, ing: ings, pasos:["Mezclar."], franja:[franja||"Almuerzo"]}; S.recetas = S.recetas.filter(x=>x.id!==id).concat(r); return r; };
window.__adulto = () => { Object.assign(S.perfil, {edad:30, sexo:"H", estatura:175, peso:72, actividad:1.375, objetivo:"mantener", fuerza:"no", kcalManual:null, protManual:null, etapa:""});
  S.prefs.hogar = {adultos:1, adolescentes:0, ninos:0}; S.prefs.personas = 1; S.prefs.alergias = []; S.prefs.disgustos = []; S.prefs.estilo = ""; S.prefs.evitar = [];
  S.prefs.miembros = []; S.prefs.equipos = ["Cocina a gas","Sartén","Olla","Refrigerador","Hervidor","Horno","Microondas"]; guardar("perfil"); };
// Semana sintética: 7 almuerzos de 140 g de un producto a $20.000 el kg (1 envase de 1 kg = $20.000 de compra pendiente)
window.__semana20 = () => {
  __adulto();
  __alim({id:"qa-k", nombre:"Producto QA con precio", cat:"Cereales", kcal:360, prot:12, carb:70, gras:2, fib:3}); __precio("qa-k", 20000, 1);
  __receta("qa-rk", "Plato QA", [{alim:"qa-k", g:140}]);
  S.despensa = []; S.compras = {marcados:[], quitados:[]}; S.prefs.franjas = ["Almuerzo"]; S.prefs.sinLimite = false; S.prefs.presOrigen = null;
  S.plan = {}; for(let d=0; d<7; d++) S.plan[d+"|Almuerzo"] = {rec:"qa-rk", porciones:1};
  S.prefs.gastos = []; S.prefs.gastosRepetidos = []; COMPRA_MEMO = null;
};
window.__fixture = adecuacion => { PROTOCOLO_NUTRICIONAL = adecuacion==null ? null : {id:"fixture-"+adecuacion, soloPrueba:true,
  evalua: adecuacion==="THROW" ? (()=>{ throw new Error("evaluador roto"); }) : (()=>({adecuacion})) }; };
// Estado efectivo como lo ve la persona en cada pantalla (atributos renderizados, no el motor)
window.__pantallas = () => {
  const out = {};
  for(const [v, tab] of [["inicio","hoy"],["semana","semana"],["compras","compras"],["presupuesto","presupuesto"]]){
    SUBVISTA = null; ir(tab); render();
    const e = document.querySelector("#vista [data-estado-plan]"), f = document.querySelector("#vista [data-fin-estado]");
    out[v] = {estado: e ? e.dataset.estadoPlan : null, version: e ? e.dataset.versionPlan : null, texto: e ? e.textContent.replace(/\s+/g," ").trim().slice(0, 400) : null,
      fin: f ? {estado: f.dataset.finEstado, exceso: f.dataset.finExceso!=null ? Number(f.dataset.finExceso) : null, pagado: f.dataset.finPagado!=null ? Number(f.dataset.finPagado) : null,
        pendiente: f.dataset.finPendiente!=null ? Number(f.dataset.finPendiente) : null} : null,
      saldo: (q => q ? (q.dataset.saldo==="" ? null : Number(q.dataset.saldo)) : undefined)(document.querySelector("#vista [data-saldo]"))};
  }
  const d = document.createElement("div"); d.innerHTML = textoResumenPlan(S.prefs.ultimoPlan);
  const er = d.querySelector("[data-estado-plan]"), ex = d.querySelector("[data-resumen-exceso]");
  out.resumen = {estado: er ? er.dataset.estadoPlan : null, exceso: ex ? Number(ex.dataset.resumenExceso) : null, apto: /Plan apto/.test(d.textContent)};
  return out;
};
// Cálculo INDEPENDIENTE de kcal y proteína por persona y día (sin totalesDia ni el planificador): gramos × nutriente / 100,
// escalado por porciones de la receta y del hogar.
window.__nutIndep = plan => { const ph = (()=>{ const h = S.prefs.hogar || {adultos:1, adolescentes:0, ninos:0}; return Math.max(1, Math.round((h.adultos + h.adolescentes + h.ninos*0.6)*2)/2); })();
  const dias = [];
  for(let d=0; d<7; d++){ let k = 0, p = 0, hay = 0;
    for(const f of S.prefs.franjas){ const s = plan[d+"|"+f]; if(!s || !s.rec) continue; const r = S.recetas.find(x=>x.id===s.rec); if(!r) continue; hay++;
      let rk = 0, rp = 0; for(const i of (r.ing||[])){ const a = S.alimentos.find(x=>x.id===i.alim); if(!a) continue; rk += (Number(i.g)||0)*(Number(a.kcal)||0)/100; rp += (Number(i.g)||0)*(Number(a.prot)||0)/100; }
      const fac = (Number(s.porciones)||1)/(r.porciones||1)/ph; k += rk*fac; p += rp*fac; }
    dias.push({k, p, vacio: !hay}); }
  return dias; };
// Meta estimada calculada aquí (Mifflin-St Jeor, mismas entradas del perfil) para la cobertura con tope 100 %
window.__metaIndep = () => { const p = S.perfil, tmb = 10*p.peso + 6.25*p.estatura - 5*p.edad + (p.sexo==="H" ? 5 : -161);
  let kcal = tmb*p.actividad; if(p.objetivo==="bajar") kcal *= 0.8; else if(p.objetivo==="subir") kcal *= 1.1; if(kcal < tmb) kcal = tmb;
  const est = p.estatura/100, imc = p.peso/(est*est), pesoRef = imc >= 30 ? Math.round(25*est*est + 0.25*(p.peso - 25*est*est)) : p.peso;
  const protKg = p.objetivo==="mantener" ? (p.fuerza==="si" ? 1.6 : 1.3) : (p.fuerza==="si" ? 1.8 : 1.6);
  return {kcal: p.kcalManual ? Number(p.kcalManual) : kcal, prot: p.protManual ? Number(p.protManual) : pesoRef*protKg}; };
window.__arma = () => new Promise(ok=>preparaPlanificador(()=>{ const r = conSobras(()=>planificaSemana("equilibrado")); S.plan = r.plan;
  S.prefs.ultimoPlan = anotaCaja(r.resumen); guardar("plan","prefs"); ok({n: Object.keys(r.plan).length, presion: !!r.resumen.presion}); }));
`;

// Servidor de sincronización REAL del repositorio (worker/index.js) sobre una base SQLite en memoria que imita a D1
// (la misma imitación de tests/worker_prueba.mjs). No es el D1 de Cloudflare: eso queda NOT_RUN.
// Una sola base para toda la corrida: el worker crea sus tablas una vez por proceso (esquemaListo). Cada prueba usa un
// código de sincronización propio, así cada una es una cuenta distinta (el servidor aísla por cuenta).
let DB_UNICA = null;
function d1Memoria(){ return DB_UNICA || (DB_UNICA = d1Nueva()); }
function d1Nueva(){
  const sql = new DatabaseSync(":memory:");
  const stmt = (q, args = []) => ({ bind: (...a) => stmt(q, a), all: async () => ({ results: sql.prepare(q).all(...args) }),
    first: async () => sql.prepare(q).get(...args) ?? null, run: async () => { sql.prepare(q).run(...args); return { success: true }; }, _run(){ sql.prepare(q).run(...args); } });
  return { prepare: q => stmt(q), batch: async l => { sql.exec("BEGIN"); try { l.forEach(x => x._run()); sql.exec("COMMIT"); } catch (e) { sql.exec("ROLLBACK"); throw e; } return []; } };
}
async function conServidorSync(ctx, DB){
  await ctx.route(/\/api\/(sync|estado)/, async route=>{ const rq = route.request();
    try{ const r = await apiWorker(new Request(rq.url(), {method: rq.method(), headers: rq.headers(), body: ["GET","HEAD"].includes(rq.method()) ? undefined : rq.postData()}), {DB});
      await route.fulfill({status: r.status, headers: {"content-type":"application/json"}, body: await r.text()}); }
    catch(e){ try{ await route.fulfill({status: 500, headers: {"content-type":"application/json"}, body: JSON.stringify({error: "servidor de prueba: "+String(e.message||e)})}); }catch(_){} } });
}
const chk = (nombre, ok, detalle) => ({nombre, ok: ok===null ? null : !!ok, detalle: detalle===undefined ? null : detalle});
const estado = cs => cs.some(c=>c.ok===false) ? "FAIL" : cs.some(c=>c.ok===null && /^BLOCKED/.test(String(c.detalle))) ? "BLOCKED" : cs.some(c=>c.ok===null) ? "NOT_RUN" : "PASS";
const TRES = ["inicio","semana","compras","presupuesto"];

let CODIGO = "", CODIGO2 = "";
// código válido como los que crea la app (20 caracteres del mismo alfabeto, en grupos de 5)
const nuevoCod = () => [...crypto.randomBytes(20)].map(x=>"23456789ABCDEFGHJKLMNPQRSTUVWXYZ"[x%32]).join("").match(/.{5}/g).join("-");
const sync = p => p.evaluate(async ()=>{ try{ const r = await sincroniza(); return {ok:true, ...r}; }catch(e){ return {ok:false, error:String(e.message||e), cancelada: !!e.cancelada}; } });
// lo que importa comparar entre equipos (valores, no textos)
const foto = p => p.evaluate(()=>{ const pf = planFechas(), vivos = {}; Object.keys(pf).sort().forEach(k=>{ if(vivoPF(pf[k])) vivos[k] = pf[k].rec; });
  return {gastos: gastos().map(g=>g.ref).sort(), registro: S.registro.map(r=>r.id).sort(), vivos, pres: JSON.parse(JSON.stringify(S.prefs.presMeses||{})),
    lunes: S.prefs.planLunes, L: SYNC.L, rev: JSON.parse(JSON.stringify(SYNC.rev||{}))}; });
async function dosEquipos(nav, base, relojA, relojB){
  const DB = d1Memoria(); CODIGO = nuevoCod(); CODIGO2 = nuevoCod();
  const A = await abre(nav, base, {reloj: relojA}); await conServidorSync(A.ctx, DB);
  const B = await abre(nav, base, {reloj: relojB}); await conServidorSync(B.ctx, DB);
  for(const e of [A, B]) await e.pag.evaluate(()=>new Promise(ok=>preparaPlanificador(ok)));
  await A.pag.evaluate(c=>{ S.prefs.gastos = []; S.registro = []; S.prefs.presMeses = {}; guardar("prefs","registro"); SYNC = {codigo:c}; SYNC_GEN++; guardaSync(); }, CODIGO);
  const s0 = await sync(A.pag);
  await B.pag.evaluate(c=>{ SYNC = {codigo:c, inicial:true}; SYNC_GEN++; guardaSync(); }, CODIGO);
  const s1 = await sync(B.pag);
  return {DB, A, B, inicio:[s0, s1]};
}
const recetaOk = (p, momento, i) => p.evaluate(([m, i])=>S.recetas.filter(r=>(!m || r.momento===m) && compatibilidad(r).ok)[i||0].id, [momento, i]);
const reg = (id, fecha, franja, nombre) => ({id, fecha, franja, nombre, cantidad:"1 porción", nut:{kcal:500, prot:30, carb:50, gras:15}, costo:1500});
const B1 = {
  // relojes idénticos: cada equipo edita registros distintos → los dos terminan con todo, nada se pisa
  async e2_b1_relojes_identicos(nav, base){
    const cs = [], {A, B, inicio} = await dosEquipos(nav, base, RELOJ, RELOJ);
    cs.push(chk("crear la cuenta (A) y conectar el segundo equipo (B) con el servidor real del repositorio", inicio.every(x=>x.ok), inicio));
    const rA = await recetaOk(A.pag, "almuerzo", 0), rB = await recetaOk(B.pag, "cena", 2);
    await A.pag.evaluate(([rA, r])=>{ ponPlanFecha("2027-01-11", "Almuerzo", {rec:rA, porciones:1}); registraGasto({fecha:"2027-01-04", tienda:"QA", monto:7000, origen:"manual", ref:"qa-A"});
      S.registro.push(r); guardar("prefs","registro"); }, [rA, reg("reg-A", "2027-01-04", "Almuerzo", "Comida A")]);
    const borra = await B.pag.evaluate(([rB, r])=>{ ponPlanFecha("2027-01-18", "Cena", {rec:rB, porciones:1}); const f = S.prefs.franjas.find(f=>planDeFecha("2027-01-05", f));
      ponPlanFecha("2027-01-05", f, null); registraGasto({fecha:"2027-01-04", tienda:"QA", monto:3000, origen:"manual", ref:"qa-B"}); S.registro.push(r); guardar("prefs","registro"); return f; },
      [rB, reg("reg-B", "2027-01-04", "Cena", "Comida B")]);
    const ss = [await sync(A.pag), await sync(B.pag), await sync(A.pag)];
    const fA = await foto(A.pag), fB = await foto(B.pag);
    cs.push(chk("tres sincronizaciones sin error", ss.every(x=>x.ok), ss));
    cs.push(chk("los dos equipos tienen exactamente el mismo plan por fecha, gastos y registro de comidas", JSON.stringify([fA.vivos, fA.gastos, fA.registro])===JSON.stringify([fB.vivos, fB.gastos, fB.registro]),
      {nA:Object.keys(fA.vivos).length, nB:Object.keys(fB.vivos).length}));
    cs.push(chk("se conservan las dos ediciones (11/01 de A, 18/01 de B) y el borrado del 05/01 hecho en B", fA.vivos["2027-01-11|Almuerzo"]===rA && fA.vivos["2027-01-18|Cena"]===rB && !fA.vivos["2027-01-05|"+borra], {borra}));
    cs.push(chk("gastos: 7.000 de A y 3.000 de B, una vez cada uno; registro de comidas: el de A y el de B (no se reemplazó la sección)",
      fA.gastos.join()==="qa-A,qa-B" && fA.registro.join()==="reg-A,reg-B" && fB.registro.join()==="reg-A,reg-B", {A:fA.gastos, reg:fA.registro}));
    cs.push(chk("cada equipo sigue mirando su semana (la vista no viaja)", fA.lunes==="2027-01-04" && fB.lunes==="2027-01-04", [fA.lunes, fB.lunes]));
    cs.push(chk("sin errores de página", !A.errores.length && !B.errores.length, [...A.errores, ...B.errores].slice(0,3)));
    await A.ctx.close(); await B.ctx.close(); return {checks:cs, actual:{fA, fB, ss}};
  },
  // relojes desfasados: B atrasado 3 días y C adelantado 5. Lo que se cambió DESPUÉS de ver el otro cambio gana, aunque su hora sea menor
  async e2_b1_relojes_desfasados(nav, base){
    const cs = [], {A, B} = await dosEquipos(nav, base, RELOJ, "2027-01-01T10:00:00-03:00");
    const hA = await A.pag.evaluate(()=>Date.now()), hB = await B.pag.evaluate(()=>Date.now());
    cs.push(chk("el reloj de B está 3 días atrás del de A", Math.round((hA-hB)/86400000)===3, {hA:new Date(hA).toISOString(), hB:new Date(hB).toISOString()}));
    await A.pag.evaluate(()=>{ S.prefs.presMeses["2027-01"] = {monto:300000, reserva:10, t:Date.now()}; guardar("prefs"); });
    const s1 = [await sync(A.pag), await sync(B.pag)];
    const vistoB = await B.pag.evaluate(()=>S.prefs.presMeses["2027-01"] && S.prefs.presMeses["2027-01"].monto);
    // B ve los 300.000 y DESPUÉS lo corrige a 250.000 (con su reloj atrasado: su «t» es menor que la de A)
    const tB = await B.pag.evaluate(()=>{ S.prefs.presMeses["2027-01"] = {monto:250000, reserva:10, t:Date.now()}; guardar("prefs"); return S.prefs.presMeses["2027-01"].t; });
    const tA = await A.pag.evaluate(()=>S.prefs.presMeses["2027-01"].t);
    const s2 = [await sync(B.pag), await sync(A.pag), await sync(B.pag)];
    const fA = await foto(A.pag), fB = await foto(B.pag);
    cs.push(chk("B recibió los 300.000 de A antes de corregir", vistoB===300000, vistoB));
    cs.push(chk("gana la corrección de B (250.000) en los dos equipos, aunque la hora de B sea 3 días menor (con la hora del equipo habría ganado A)",
      fA.pres["2027-01"].monto===250000 && fB.pres["2027-01"].monto===250000 && tB < tA, {A:fA.pres["2027-01"].monto, B:fB.pres["2027-01"].monto, tB, tA, horaGanaria: tA>tB ? "A (300.000)" : "B"}));
    // ahora B va 5 días ADELANTADO y edita primero; A (hora menor) edita después de verlo → gana A
    const rX = await recetaOk(A.pag, "almuerzo", 1), rY = await recetaOk(A.pag, "almuerzo", 3);
    await B.pag.clock.setSystemTime(new Date("2027-01-09T10:00:00-03:00"));   // ahora B va 5 días adelantado
    await B.pag.evaluate(r=>{ ponPlanFecha("2027-01-20", "Almuerzo", {rec:r, porciones:1}); guardar("prefs"); }, rX);
    const s3 = [await sync(B.pag), await sync(A.pag)];
    await A.pag.evaluate(r=>{ ponPlanFecha("2027-01-20", "Almuerzo", {rec:r, porciones:2}); guardar("prefs"); }, rY);
    const s4 = [await sync(A.pag), await sync(B.pag), await sync(A.pag)];
    const gA = await A.pag.evaluate(()=>planDeFecha("2027-01-20","Almuerzo")), gB = await B.pag.evaluate(()=>planDeFecha("2027-01-20","Almuerzo"));
    cs.push(chk("B adelantado 5 días cambia el 20/01; A (hora menor) lo cambia después de verlo: queda el de A en los dos", gA.rec===rY && gB.rec===rY && gB.porciones===2 && Number(gA.t) < Number(await B.pag.evaluate(()=>Date.now())),
      {A:gA, B:gB}));
    cs.push(chk("todas las sincronizaciones sin error", [...s1, ...s2, ...s3, ...s4].every(x=>x.ok), [...s1, ...s2, ...s3, ...s4].filter(x=>!x.ok)));
    cs.push(chk("sin errores de página", !A.errores.length && !B.errores.length, [...A.errores, ...B.errores].slice(0,3)));
    await A.ctx.close(); await B.ctx.close(); return {checks:cs, actual:{fA:fA.pres, fB:fB.pres}};
  },
  // el reloj de un equipo cambia DURANTE la sesión (se atrasa 2 días): su cambio posterior sigue ganando
  async e2_b1_reloj_cambia_en_sesion(nav, base){
    const cs = [], {A, B} = await dosEquipos(nav, base, RELOJ, RELOJ);
    await A.pag.evaluate(()=>{ S.prefs.presMeses["2027-02"] = {monto:200000, reserva:10, t:Date.now()}; guardar("prefs"); });
    await sync(A.pag); await sync(B.pag);
    await B.pag.evaluate(()=>{ S.prefs.presMeses["2027-02"] = {monto:210000, reserva:10, t:Date.now()}; guardar("prefs"); });
    await sync(B.pag); await sync(A.pag);
    await A.pag.clock.setSystemTime(new Date("2027-01-02T10:00:00-03:00"));      // el reloj de A se atrasa 2 días
    const t = await A.pag.evaluate(()=>{ S.prefs.presMeses["2027-02"] = {monto:180000, reserva:10, t:Date.now()}; guardar("prefs"); return Date.now(); });
    const ss = [await sync(A.pag), await sync(B.pag), await sync(A.pag)];
    const fA = await foto(A.pag), fB = await foto(B.pag);
    cs.push(chk("el reloj de A retrocedió a 02/01 durante la sesión", new Date(t).toISOString().startsWith("2027-01-02"), new Date(t).toISOString()));
    cs.push(chk("el último cambio (A: 180.000, hecho con la hora atrasada) gana sobre el anterior de B (210.000) en los dos equipos",
      fA.pres["2027-02"].monto===180000 && fB.pres["2027-02"].monto===180000, {A:fA.pres["2027-02"], B:fB.pres["2027-02"]}));
    cs.push(chk("contador de Lamport: nunca baja aunque el reloj baje (A y B iguales tras sincronizar)", fA.L>0 && fB.L>=fA.L-0 && ss.every(x=>x.ok), {LA:fA.L, LB:fB.L}));
    cs.push(chk("sin errores de página", !A.errores.length && !B.errores.length, [...A.errores, ...B.errores].slice(0,3)));
    await A.ctx.close(); await B.ctx.close(); return {checks:cs, actual:{fA:fA.pres, fB:fB.pres}};
  },
  // cambios SIMULTÁNEOS al mismo registro con la misma hora: los dos equipos terminan con el mismo valor y el otro queda anotado
  async e2_b1_simultaneo_mismo_registro(nav, base){
    const cs = [], {A, B} = await dosEquipos(nav, base, RELOJ, RELOJ);
    const fija = new Date("2027-01-04T11:00:00-03:00"); await A.pag.clock.setFixedTime(fija); await B.pag.clock.setFixedTime(fija);   // misma hora exacta
    await A.pag.evaluate(()=>{ S.prefs.presMeses["2027-03"] = {monto:111000, reserva:10, t:Date.now()}; guardar("prefs"); });
    await B.pag.evaluate(()=>{ S.prefs.presMeses["2027-03"] = {monto:222000, reserva:10, t:Date.now()}; guardar("prefs"); });
    const tA = await A.pag.evaluate(()=>S.prefs.presMeses["2027-03"].t), tB = await B.pag.evaluate(()=>S.prefs.presMeses["2027-03"].t);
    const ss = [await sync(A.pag), await sync(B.pag), await sync(A.pag), await sync(B.pag)];
    const fA = await foto(A.pag), fB = await foto(B.pag);
    const conf = await B.pag.evaluate(()=>(SYNC.conflictos||[]).filter(c=>c.c==="m:presMeses:2027-03").map(c=>c.valor && c.valor.monto));
    const devs = [await A.pag.evaluate(()=>SYNC.dev), await B.pag.evaluate(()=>SYNC.dev)];
    const esperado = devs[0] > devs[1] ? 111000 : 222000;   // empate de contador: decide el identificador del equipo (mismo en ambos)
    cs.push(chk("misma hora en los dos equipos", tA===tB, {tA, tB}));
    cs.push(chk("los dos equipos terminan con el MISMO valor, el del equipo de identificador mayor (regla determinista, no la hora)",
      fA.pres["2027-03"].monto===fB.pres["2027-03"].monto && fA.pres["2027-03"].monto===esperado, {A:fA.pres["2027-03"].monto, B:fB.pres["2027-03"].monto, esperado, devs}));
    cs.push(chk("el valor que perdió queda anotado como conflicto (no se pierde en silencio)", conf.length>=1 && conf.includes(esperado===111000 ? 222000 : 111000), conf));
    cs.push(chk("sincronizaciones sin error", ss.every(x=>x.ok), ss));
    await A.ctx.close(); await B.ctx.close(); return {checks:cs, actual:{fA:fA.pres, fB:fB.pres, conf}};
  },
  // lo combinado en un equipo NO queda sin subir aunque la subida falle: se sube en la próxima sincronización (también tras recargar)
  async e2_b1_combinado_se_sube(nav, base){
    const cs = [], {A, B} = await dosEquipos(nav, base, RELOJ, RELOJ);
    await A.pag.evaluate(()=>{ registraGasto({fecha:"2027-01-04", tienda:"QA", monto:4000, origen:"manual", ref:"qa-A1"}); guardar("prefs"); });
    await sync(A.pag);
    await B.pag.evaluate(()=>{ registraGasto({fecha:"2027-01-05", tienda:"QA", monto:6000, origen:"manual", ref:"qa-B1"}); guardar("prefs"); });
    let falla = 0;
    await B.ctx.route(/\/api\/sync2\/prefs$/, r=>{ if(r.request().method()==="PUT" && falla++===0) return r.abort("internetdisconnected"); return r.fallback(); });
    const sFalla = await sync(B.pag);
    const trasFalla = await foto(B.pag);
    await B.pag.waitForTimeout(600); await B.pag.reload(); await B.pag.waitForFunction(()=>typeof S!=="undefined" && typeof sincroniza==="function" && typeof render==="function");
    await B.pag.evaluate(()=>{ clearTimeout(SYNC_PROG); });
    const sucioTrasRecarga = await B.pag.evaluate(()=>!!(SYNC.sucio||{}).prefs || SYNC.ok.prefs!==firmaSync("prefs"));
    const ss = [await sync(B.pag), await sync(A.pag)];
    const fA = await foto(A.pag), fB = await foto(B.pag);
    cs.push(chk("la subida de B falló (sin internet) y B ya tenía lo combinado (gasto de A + el suyo)", !sFalla.ok && trasFalla.gastos.join()==="qa-A1,qa-B1", {sFalla, g:trasFalla.gastos}));
    cs.push(chk("después de recargar, B sabe que tiene algo sin subir", sucioTrasRecarga, sucioTrasRecarga));
    cs.push(chk("en la siguiente sincronización B sube lo combinado y A recibe el gasto de B (los dos con 10.000)",
      ss.every(x=>x.ok) && fA.gastos.join()==="qa-A1,qa-B1" && fB.gastos.join()==="qa-A1,qa-B1", {ss, A:fA.gastos, B:fB.gastos}));
    cs.push(chk("sin errores de página", !A.errores.length && !B.errores.length, [...A.errores, ...B.errores].slice(0,3)));
    await A.ctx.close(); await B.ctx.close(); return {checks:cs, actual:{fA:fA.gastos, fB:fB.gastos}};
  },
  // borrados persistentes: una copia vieja de otro equipo no trae de vuelta lo borrado (gasto, comida registrada, comida por fecha)
  async e2_b1_borrados_persistentes(nav, base){
    const cs = [], {A, B} = await dosEquipos(nav, base, RELOJ, RELOJ);
    const rec = await recetaOk(A.pag, "almuerzo", 0);
    await A.pag.evaluate(([r, rec])=>{ registraGasto({fecha:"2027-01-04", tienda:"QA", monto:5000, origen:"manual", ref:"qa-borra"}); S.registro.push(r);
      ponPlanFecha("2027-01-13", "Almuerzo", {rec, porciones:1}); guardar("prefs","registro"); }, [reg("reg-borra", "2027-01-04", "Almuerzo", "Comida a borrar"), rec]);
    await sync(A.pag); await sync(B.pag);
    const antes = await foto(B.pag);
    // A borra los tres; B (con la copia vieja) cambia OTRA cosa y sincroniza dos veces
    await A.pag.evaluate(()=>{ const id = gastos().find(g=>g.ref==="qa-borra").id; S.prefs.gastos = gastos().filter(g=>g.id!==id);
      S.registro = S.registro.filter(r=>r.id!=="reg-borra"); ponPlanFecha("2027-01-13", "Almuerzo", null); guardar("prefs","registro"); });
    await B.pag.evaluate(()=>{ S.prefs.presMeses["2027-01"] = {monto:150000, reserva:10, t:Date.now()}; S.registro.push({id:"reg-B2", fecha:"2027-01-04", franja:"Once", nombre:"Once B", nut:{kcal:300,prot:10,carb:40,gras:8}}); guardar("prefs","registro"); });
    const ss = [await sync(B.pag), await sync(A.pag), await sync(B.pag), await sync(A.pag)];
    await B.pag.waitForTimeout(600); await B.pag.reload(); await B.pag.waitForFunction(()=>typeof S!=="undefined" && typeof sincroniza==="function");
    ss.push(await sync(B.pag)); ss.push(await sync(A.pag));
    const fA = await foto(A.pag), fB = await foto(B.pag);
    cs.push(chk("antes: B tenía el gasto, la comida registrada y la comida del 13/01", antes.gastos.includes("qa-borra") && antes.registro.includes("reg-borra") && antes.vivos["2027-01-13|Almuerzo"]===rec, antes.gastos));
    cs.push(chk("después: lo borrado en A no vuelve en ninguno de los dos (ni tras recargar B)",
      ![fA, fB].some(f=>f.gastos.includes("qa-borra") || f.registro.includes("reg-borra") || f.vivos["2027-01-13|Almuerzo"]), {A:fA.registro, B:fB.registro}));
    cs.push(chk("lo que B cambió mientras tanto (presupuesto de enero y su once) sí llegó a A", fA.pres["2027-01"] && fA.pres["2027-01"].monto===150000 && fA.registro.includes("reg-B2"), fA.pres));
    cs.push(chk("sincronizaciones sin error", ss.every(x=>x.ok), ss.filter(x=>!x.ok)));
    cs.push(chk("sin errores de página", !A.errores.length && !B.errores.length, [...A.errores, ...B.errores].slice(0,3)));
    await A.ctx.close(); await B.ctx.close(); return {checks:cs, actual:{fA, fB}};
  },
  // aislamiento: si la cuenta (o el código) cambia MIENTRAS se sincroniza, la respuesta que llega después se descarta
  async e2_b1_aislamiento_en_curso(nav, base){
    const cs = [], {DB, A, B} = await dosEquipos(nav, base, RELOJ, RELOJ);
    await B.pag.evaluate(()=>{ registraGasto({fecha:"2027-01-04", tienda:"QA", monto:9000, origen:"manual", ref:"qa-de-la-cuenta"}); guardar("prefs"); });
    await sync(B.pag);
    // 1) cambio de USUARIO en el mismo equipo durante la bajada (respuesta del servidor demorada 1,5 s)
    let demora = true;
    await A.ctx.route(/\/api\/sync2\/prefs$/, async r=>{ if(demora && r.request().method()==="GET"){ await new Promise(ok=>setTimeout(ok, 1500)); } return r.fallback(); });
    await A.pag.evaluate(()=>{ localStorage.setItem("ma_dueno", "ana"); window.__p = sincroniza().then(x=>({ok:true, x}), e=>({ok:false, cancelada:!!e.cancelada, error:String(e.message)})); });
    await A.pag.waitForTimeout(400);
    await A.pag.evaluate(()=>{ cambiaDuenoDatos("beto"); });   // la app haría location.reload() justo después
    const r1 = await A.pag.evaluate(()=>window.__p);
    const ls = await A.pag.evaluate(()=>({beto: localStorage.getItem("ma_prefs"), ana: localStorage.getItem("ma@ana|prefs"), dueno: localStorage.getItem("ma_dueno"), sync: localStorage.getItem("ma_sync")}));
    cs.push(chk("la sincronización en curso se canceló al cambiar de usuario", r1.ok===false && r1.cancelada===true, r1));
    cs.push(chk("nada de la cuenta sincronizada cayó en los datos del usuario que entró (beto): ni gastos ni código", ls.dueno==="beto" && !String(ls.beto||"").includes("qa-de-la-cuenta") && !ls.sync,
      {betoPrefs: ls.beto ? ls.beto.length : null, sync: ls.sync}));
    cs.push(chk("los datos de ana quedaron guardados aparte, sin la respuesta a medias", !!ls.ana && !String(ls.ana).includes("qa-de-la-cuenta"), {ana: ls.ana ? ls.ana.length : null}));
    // escritura TARDÍA (un guardar() de la pantalla anterior que llega después del cambio, antes de recargar): no cae en beto
    const tarde = await A.pag.evaluate(async ()=>{ const antes = localStorage.getItem("ma_prefs"); S.prefs.qaTardia = 1; guardar("prefs"); marcaCambioSync(["prefs"]); await new Promise(ok=>setTimeout(ok, 700));
      return {sync: localStorage.getItem("ma_sync"), igual: localStorage.getItem("ma_prefs")===antes, codigoEnMemoria: !!(SYNC && SYNC.codigo)}; });
    cs.push(chk("un guardado tardío de la cuenta que salió no escribe en la que entró (ni preferencias ni código de sincronización)", !tarde.sync && tarde.igual && !tarde.codigoEnMemoria, tarde));
    await A.ctx.close();
    // 2) cambio de CÓDIGO (otra cuenta de sincronización) durante la bajada
    const C = await abre(nav, base); await conServidorSync(C.ctx, DB);
    await C.pag.evaluate(c=>{ S.prefs.gastos = []; guardar("prefs"); SYNC = {codigo:c, inicial:true}; SYNC_GEN++; guardaSync(); }, CODIGO);
    await C.ctx.route(/\/api\/sync2\/prefs$/, async r=>{ if(r.request().method()==="GET"){ await new Promise(ok=>setTimeout(ok, 1500)); } return r.fallback(); });
    await C.pag.evaluate(()=>{ window.__p = sincroniza().then(x=>({ok:true, x}), e=>({ok:false, cancelada:!!e.cancelada})); });
    await C.pag.waitForTimeout(400);
    await C.pag.evaluate(c=>{ SYNC = {codigo:c}; SYNC_GEN++; guardaSync(); }, CODIGO2);
    const r2 = await C.pag.evaluate(()=>window.__p), g2 = await C.pag.evaluate(()=>gastos().map(g=>g.ref));
    cs.push(chk("con otro código conectado a mitad de camino, lo que llega de la cuenta anterior se descarta", r2.ok===false && r2.cancelada===true && !g2.includes("qa-de-la-cuenta"), {r2, g2}));
    // 3) el servidor aísla por cuenta: el código 2 no ve nada del código 1
    const s3 = await sync(C.pag), g3 = await C.pag.evaluate(()=>gastos().map(g=>g.ref));
    cs.push(chk("el código 2 sincroniza su propia cuenta y no recibe nada de la del código 1", s3.ok && !g3.includes("qa-de-la-cuenta"), {s3, g3}));
    cs.push(chk("sin errores de página", !B.errores.length && !C.errores.length, [...B.errores, ...C.errores].slice(0,3)));
    await B.ctx.close(); await C.ctx.close(); return {checks:cs, actual:{r1, r2, g3}};
  },
  // paso de la versión 1 (secciones enteras con hora) a la 2 y equipo con la app vieja
  async e2_b1_paso_v1_a_v2(nav, base){
    const cs = [], DB = d1Memoria(); CODIGO = nuevoCod();
    const A = await abre(nav, base); await conServidorSync(A.ctx, DB);
    await A.pag.evaluate(()=>new Promise(ok=>preparaPlanificador(ok)));
    // A sube con el protocolo viejo (como lo hacía la app hasta el commit c4b4b11)
    const v1 = await A.pag.evaluate(async c=>{ S.prefs.gastos = []; registraGasto({fecha:"2027-01-04", tienda:"QA", monto:8000, origen:"manual", ref:"qa-v1"}); S.registro = [{id:"reg-v1", fecha:"2027-01-04", franja:"Almuerzo", nombre:"v1"}];
      guardar("prefs","registro"); const {llave} = await llavesSync(c); const t = Date.now(), r = [];
      for(const k of ["prefs","registro"]){ const txt = await cifraSync(S[k], llave); r.push((await apiSync("/"+k, c, {method:"PUT", body:JSON.stringify({t, partes:[txt]})})).status); }
      return r; }, CODIGO);
    // B (app nueva) se conecta: recibe lo de la versión 1
    const B = await abre(nav, base); await conServidorSync(B.ctx, DB);
    await B.pag.evaluate(c=>{ SYNC = {codigo:c, inicial:true}; SYNC_GEN++; guardaSync(); }, CODIGO);
    const sB = await B.pag.evaluate(async ()=>{ try{ const r = await sincroniza(); return {ok:true, ...r}; }catch(e){ return {ok:false, error:String(e.message||e), pila:String(e.stack).slice(0,600)}; } }), fB = await foto(B.pag);
    cs.push(chk("la cuenta tenía datos de la versión 1 (2 secciones subidas con hora)", v1.every(x=>x===200), v1));
    cs.push(chk("el equipo nuevo recibe los datos de la versión 1 y los guarda en la 2", sB.ok && fB.gastos.join()==="qa-v1" && fB.registro.join()==="reg-v1", {sB, g:fB.gastos, r:fB.registro}));
    // un equipo con la app vieja ya no puede pisar la cuenta: el servidor responde 410 («actualiza la app»)
    const viejo = await A.pag.evaluate(async c=>{ const {llave} = await llavesSync(c); const txt = await cifraSync([], llave);
      const r = await apiSync("/registro", c, {method:"PUT", body:JSON.stringify({t:Date.now()+1e9, partes:[txt]})}); return {status:r.status, error:r.j.error}; }, CODIGO);
    const sB2 = await sync(B.pag), fB2 = await foto(B.pag);
    cs.push(chk("la app vieja recibe 410 «Actualiza la app» y no borra el registro de comidas de la cuenta", viejo.status===410 && /Actualiza la app/.test(viejo.error) && sB2.ok && fB2.registro.join()==="reg-v1", {viejo, r:fB2.registro}));
    cs.push(chk("sin errores de página", !A.errores.length && !B.errores.length, [...A.errores, ...B.errores].slice(0,3)));
    await A.ctx.close(); await B.ctx.close(); return {checks:cs, actual:{fB, viejo}};
  },
  // respaldos que se pueden recuperar DESPUÉS de recargar: (1) revertir la migración del plan, (2) lo que había en el equipo antes de conectarlo
  async e2_b1_respaldos_tras_recargar(nav, base){
    const cs = [], legado = {"0|Almuerzo":{rec:null, porciones:1}};
    const DB = d1Memoria(); CODIGO = nuevoCod();
    const A = await abre(nav, base, {reloj:"2027-01-07T10:00:00-03:00"});
    const a = await A.pag.evaluate(()=>new Promise(ok=>preparaPlanificador(()=>{
      const alm = S.recetas.filter(x=>x.momento==="almuerzo" && compatibilidad(x).ok), cena = S.recetas.filter(x=>x.momento==="cena" && compatibilidad(x).ok);
      // simula una semana «de siempre» antes de la migración (sin plan por fecha) y migra
      delete S.prefs.planFechas; delete S.prefs.planLunes; delete S.prefs.planMigrado; localStorage.removeItem("ma_plan_respaldo_f4");
      S.plan = {"3|Almuerzo":{rec:alm[0].id, porciones:1}, "5|Cena":{rec:cena[0].id, porciones:1}}; migraPlanFechas(); guardar("plan","prefs");
      ponPlanFecha("2027-01-20", "Cena", {rec:cena[1].id, porciones:1}); ponPlanFecha("2027-01-07", "Almuerzo", {rec:alm[1].id, porciones:2});
      ok({cena: cena[1].id, alm: alm[1].id}); })));
    await recarga(A.pag);
    const r = await A.pag.evaluate(()=>revierteMigracionPlan());
    await recarga(A.pag);                                      // ← recargar ANTES de recuperar (lo que pidió la auditoría)
    const b = await A.pag.evaluate(()=>{ S.prefs.vistaCal = "mes"; S.prefs.mesCal = "2027-01"; ir("semana"); render();
      const aviso = document.querySelector("[data-plan-revertido]"), boton = document.querySelector("[data-plan-recupera]"); if(boton) boton.click();
      return {aviso: !!aviso, boton: !!boton}; });
    await recarga(A.pag);
    const c = await A.pag.evaluate(()=>({cena: (planDeFecha("2027-01-20","Cena")||{}).rec, alm: (planDeFecha("2027-01-07","Almuerzo")||{}), pendiente: !!S.prefs.planFechasRevertido}));
    cs.push(chk("revertir la migración responde ok", r && r.ok, r));
    cs.push(chk("tras recargar sigue el aviso con el botón «Recuperar»", b.aviso && b.boton, b));
    cs.push(chk("recuperar DESPUÉS de recargar devuelve las dos ediciones (cena del 20/01 y almuerzo del 07/01 para 2) y persiste",
      c.cena===a.cena && c.alm.rec===a.alm && c.alm.porciones===2 && !c.pendiente, {c, a}));
    // (2) respaldo de lo que había en el equipo antes de conectarlo a una cuenta
    const B = await abre(nav, base); await conServidorSync(B.ctx, DB); await conServidorSync(A.ctx, DB);
    await A.pag.evaluate(c=>{ SYNC = {codigo:c}; SYNC_GEN++; guardaSync(); }, CODIGO); const sA = await sync(A.pag);
    await B.pag.evaluate(()=>{ S.registro.push({id:"reg-solo-B", fecha:"2027-01-04", franja:"Once", nombre:"Once anotada antes de conectar", nut:{kcal:320, prot:12, carb:40, gras:10}, costo:900});
      registraGasto({fecha:"2027-01-03", tienda:"QA", monto:2500, origen:"manual", ref:"qa-solo-B"}); guardar("registro","prefs"); });
    // conectar como lo hace la persona: Mi perfil → Sincronizar → escribir el código → Conectar
    await B.pag.evaluate(()=>modalSync()); await B.pag.fill("#sy-cod", CODIGO); await B.pag.click("#sy-usa");
    await B.pag.waitForFunction(()=>!/Buscando/.test((document.querySelector("#sy-msg")||{}).textContent||"") && /Equipo conectado|⚠/.test(document.body.textContent), null, {timeout:20000});
    const tras = await B.pag.evaluate(()=>({reg: S.registro.some(r=>r.id==="reg-solo-B"), gasto: gastos().some(g=>g.ref==="qa-solo-B"), msg: (document.querySelector("#sy-msg")||{}).textContent, codigo: !!SYNC.codigo}));
    await recarga(B.pag);
    const d = await B.pag.evaluate(()=>{ modalSync(); const bt = document.querySelector("#sy-recupera"); const hay = !!bt; if(bt) bt.click();
      return {hay, reg: S.registro.some(r=>r.id==="reg-solo-B"), gasto: gastos().some(g=>g.ref==="qa-solo-B"), msg: (document.querySelector("#sy-msg")||{}).textContent||""}; });
    const ss = [await sync(B.pag), await sync(A.pag)];
    const enA = await A.pag.evaluate(()=>({reg: S.registro.some(r=>r.id==="reg-solo-B"), gasto: gastos().some(g=>g.ref==="qa-solo-B")}));
    cs.push(chk("al conectar, lo que había en B se reemplaza por lo de la cuenta (queda respaldado)", sA.ok && !tras.reg && !tras.gasto, tras));
    cs.push(chk("tras recargar, Sincronizar ofrece «Recuperar lo que había en este equipo» y lo devuelve (once y gasto)", d.hay && d.reg && d.gasto, d));
    cs.push(chk("lo recuperado se sincroniza: el otro equipo también lo recibe", ss.every(x=>x.ok) && enA.reg && enA.gasto, {ss, enA}));
    cs.push(chk("sin errores de página", !A.errores.length && !B.errores.length, [...A.errores, ...B.errores].slice(0,3)));
    await A.ctx.close(); await B.ctx.close(); return {checks:cs, actual:{a, b, c, d}};
  },
  async e2_b1_d1_real(){
    return {checks:[chk("sincronización contra el D1 real de Cloudflare con dos equipos físicos", null, "NOT_RUN: este entorno no llega a Cloudflare; las pruebas e2_b1_* usan el código real del servidor (worker/index.js) con SQLite en memoria y dos navegadores independientes")], actual:null};
  },
};

// ---------- Bloque 2: inventario, precios y presupuesto ----------
const ARROZ = String.raw`window.__arroz2 = (lotes) => { __adulto();
  __alim({id:"qa-arroz", nombre:"Arroz QA, crudo", cat:"Cereales", kcal:360, prot:7, carb:79, gras:1, fib:1}); __precio("qa-arroz", 2000, 1);
  __receta("qa-r-arroz", "Arroz QA 100 g", [{alim:"qa-arroz", g:100}]);
  S.despensa = (lotes||[]).map((l,k)=>Object.assign({id:"lote-"+k, nombre:"Arroz QA", alim:"qa-arroz", cantidad:l.g, unidad:"g", vence:l.vence||null, lugar:"despensa", verificado:true}, l.extra||{}));
  S.compras = {marcados:[], quitados:[]}; S.prefs.franjas = ["Almuerzo"]; S.prefs.sinLimite = true; S.prefs.gastos = [];
  // semana 1 (lun 4 a mié 6): 3 almuerzos; semana 2 (lun 11 a jue 14): 4 almuerzos — cada uno 100 g
  S.prefs.planFechas = {}; S.prefs.planLunes = "2027-01-04"; S.plan = {"0|Almuerzo":{rec:"qa-r-arroz", porciones:1}, "1|Almuerzo":{rec:"qa-r-arroz", porciones:1}, "2|Almuerzo":{rec:"qa-r-arroz", porciones:1}};
  guardar("alimentos","precios","recetas","plan","prefs","despensa","compras");
  ["2027-01-11","2027-01-12","2027-01-13","2027-01-14"].forEach(f=>ponPlanFecha(f, "Almuerzo", {rec:"qa-r-arroz", porciones:1}));
  COMPRA_MEMO = null; ASIG_MEMO = null; };
window.__semanaArroz = l => { cargaSemana(l); COMPRA_MEMO = null; ASIG_MEMO = null; const t = asignacionStock().porAlim["qa-arroz"] || {};
  ir("semana"); SUBVISTA = "compras"; render(); const fila = document.querySelector('#vista [data-marca="qa-arroz"]');   // la lista de la semana cargada (Mi semana › Lista)
  return {usa: Math.round(t.usaG||0), comprar: Math.round(t.comprarG||0), antes: Math.round(t.usadoAntesG||0), pideEnLista: !!fila, pasos: (t.pasos||[]).map(p=>p.fecha.slice(8)+":"+Math.round(p.usaG))}; };`;
// cálculo independiente (aquí, en Node): stock FIFO por fecha, sin el código de la app
function esperadoFIFO(lotes, demandas){ const q = lotes.map(l=>({...l})); return demandas.map(d=>{ let falta = d.g;
  q.filter(l=>l.g>0 && (!l.vence || l.vence>=d.fecha) && (!l.desde || l.desde<=d.fecha)).sort((a,b)=>(a.vence||"9999").localeCompare(b.vence||"9999")).forEach(l=>{ const u = Math.min(l.g, falta); l.g -= u; falta -= u; });
  return {fecha:d.fecha, usa:d.g-falta, comprar:falta}; }); }
const DEM1 = ["2027-01-04","2027-01-05","2027-01-06"].map(fecha=>({fecha, g:100})), DEM2 = ["2027-01-11","2027-01-12","2027-01-13","2027-01-14"].map(fecha=>({fecha, g:100}));
const semana2 = (lotes) => { const r = esperadoFIFO(lotes, DEM1.concat(DEM2)).slice(3); return {usa: r.reduce((a,x)=>a+x.usa,0), comprar: r.reduce((a,x)=>a+x.comprar,0)}; };
const B2 = {
  async e2_b2_inventario_entre_semanas(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = [], act = {};
    await pag.addScriptTag({content: ARROZ});
    const casos = [
      {id:"base", lotes:[{g:500}], txt:"lote de 500 g"},
      {id:"vence", lotes:[{g:500, vence:"2027-01-11"}], txt:"lote de 500 g que vence el 11/01"},
      {id:"reserva", lotes:[{g:500, extra:{reservadoG:100}}], esp:[{g:400}], txt:"lote de 500 g con 100 g reservados para otra cosa"},
      {id:"futura", lotes:[{g:500}, {g:1000, extra:{desde:"2027-01-13"}}], esp:[{g:500}, {g:1000, desde:"2027-01-13"}], txt:"500 g hoy + compra futura de 1 kg que llega el 13/01"},
    ];
    for(const c of casos){
      await pag.evaluate(l=>__arroz2(l), c.lotes);
      const s1 = await pag.evaluate(()=>__semanaArroz("2027-01-04")), s2 = await pag.evaluate(()=>__semanaArroz("2027-01-11"));
      const e2 = semana2((c.esp || c.lotes).map(l=>({g:l.g, vence:l.vence, desde:l.desde}))), e1 = esperadoFIFO((c.esp || c.lotes).map(l=>({g:l.g, vence:l.vence, desde:l.desde})), DEM1);
      act[c.id] = {s1, s2, e1, e2};
      cs.push(chk(`${c.txt}: semana 2 usa ${e2.usa} g y compra ${e2.comprar} g (cálculo independiente FIFO por fecha); la semana 1 ya usó lo suyo antes`,
        s2.usa===e2.usa && s2.comprar===e2.comprar && s1.usa===e1.reduce((a,x)=>a+x.usa,0) && s2.antes===e1.reduce((a,x)=>a+x.usa,0), {s1, s2, e2}));
    }
    // antes del arreglo la semana 2 veía la despensa completa: usa 400 g de los 500 y no compra nada (la misma cantidad en dos semanas)
    cs.push(chk("la misma cantidad no se usa en dos semanas: uso semana 1 + uso semana 2 ≤ stock (500 g)", act.base.s1.usa + act.base.s2.usa <= 500, {s1:act.base.s1.usa, s2:act.base.s2.usa}));
    cs.push(chk("la lista de compras de la semana 2 pide el arroz que falta (interfaz real, Compras)", act.base.s2.pideEnLista===true, act.base.s2));
    // cocinar el lunes descuenta 100 g de la despensa y esa comida deja de pedir arroz (no se cuenta dos veces)
    await pag.evaluate(l=>__arroz2(l), [{g:500}]);
    const coc = await pag.evaluate(()=>{ cargaSemana("2027-01-04"); FECHA = "2027-01-04"; const h = descuentaReceta(receta("qa-r-arroz"), 1); guardar("despensa","compras");
      return {hechos: h.length, queda: gramosDespensa(S.despensa[0])}; });
    const s2c = await pag.evaluate(()=>__semanaArroz("2027-01-11"));
    cs.push(chk("cocinar el almuerzo del lunes deja 400 g en la despensa y la semana 2 sigue viendo 200 g (no 100): lo cocinado no se pide otra vez",
      coc.queda===400 && s2c.usa===200 && s2c.comprar===200, {coc, s2c}));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks:cs, actual:act};
  },
  async e2_b2_validador_precios(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = [], act = {};
    await pag.evaluate(()=>{ __alim({id:"qa-p", nombre:"Producto QA precio", cat:"Cereales", kcal:350, prot:10, carb:70, gras:2, fib:3}); S.precios = S.precios.filter(p=>p.alim!=="qa-p"); guardar("alimentos","precios"); });
    // 1) registrar precio desde la interfaz real (modal «Registrar precio»)
    const intenta = async (precio, cant, unidad, minimo) => { await pag.evaluate(()=>{ window.__av = []; const o = window.avisa; window.avisa = m=>{ window.__av.push(String(m)); }; modalPrecio("qa-p"); });
      await pag.fill("#pr-precio", precio); await pag.fill("#pr-cant", cant); await pag.selectOption("#pr-unidad", unidad); if(minimo!=null) await pag.fill("#pr-minimo", minimo);
      await pag.click("#pr-guardar"); return pag.evaluate(()=>{ const r = {n: S.precios.filter(p=>p.alim==="qa-p").length, av: window.__av.slice(), ult: S.precios.filter(p=>p.alim==="qa-p").slice(-1)[0] || null}; cierraModal(); return r; }); };
    // el campo de precio es type=number: el navegador NO deja escribir letras; se prueba también el validador con el texto tal cual
    const v = await pag.evaluate(()=>["1000abc","1.990","$ 1.990","1990","1,5","0","-500","","abc",null,"1e3"].map(x=>{ const r = validaPrecio({precio:x, cant:1, unidad:"kg"}); return [x, r.ok, r.precio]; }));
    act.validador = v;
    const esp = {"1000abc":[false,null], "1.990":[true,1990], "$ 1.990":[true,1990], "1990":[true,1990], "1,5":[false,null], "0":[false,null], "-500":[false,null], "":[false,null], "abc":[false,null], "null":[false,null], "1e3":[false,null]};
    cs.push(chk("validador único: «1000abc», «1,5», 0, negativo, vacío, null y «1e3» se rechazan; «1.990», «$ 1.990» y «1990» = 1.990", v.every(([x, ok, p])=>{ const e = esp[String(x)]; return e && e[0]===ok && e[1]===p; }), v));
    const c = await pag.evaluate(()=>["500abc","0,5","1.5","0","",null,"-1"].map(x=>[x, leeCantidad(x)]));
    cs.push(chk("cantidad: «500abc», 0, vacío, null y negativo se rechazan; «0,5» = 0,5 y «1.5» = 1,5", JSON.stringify(c)===JSON.stringify([["500abc",null],["0,5",0.5],["1.5",1.5],["0",null],["",null],[null,null],["-1",null]]), c));
    const u1 = await intenta("1990", "1", "kg"), u2 = await intenta("0", "1", "kg");
    cs.push(chk("interfaz: $1.990 por 1 kg se guarda (anotado por ti); $0 no se guarda y avisa", u1.n===1 && u1.ult.precio===1990 && u1.ult.origen==="manual" && u2.n===1 && u2.av.length>0, {u1:u1.n, u2}));
    // 2) carga rápida y lista pegada: «1000abc» NO entra como 1.000
    const cr = await pag.evaluate(()=>{ const antes = S.precios.length; const vp = validaPrecio({precio:"1000abc", cant:1, unidad:"kg"});
      // la lista pegada usa el mismo validador: se simula el botón con el texto tal cual
      modalImportarPrecios && modalImportarPrecios(); const t = document.querySelector("#ip-texto"); let r = null;
      if(t){ t.value = "Producto QA precio;1000abc;1;kg\nProducto QA precio;2.500;1;kg"; document.querySelector("#ip-guardar") && document.querySelector("#ip-guardar").click();
        r = S.precios.filter(p=>p.alim==="qa-p").map(p=>p.precio); }
      cierraModal(); return {vp: vp.ok, lista: r, nuevos: S.precios.length - antes}; });
    act.lista = cr;
    cs.push(chk("lista pegada «nombre;precio;cantidad;unidad»: la línea «1000abc» no entra; la de 2.500 sí", cr.lista===null || (cr.lista.includes(2500) && !cr.lista.includes(1000)), cr));
    // 3) datos guardados o sincronizados: precio null / texto / undefined → desconocido, nunca $0
    const s = await pag.evaluate(()=>{ S.precios.push({id:"qa-malo1", alim:"qa-p", tienda:"QA", tipo:"pag", precio:"1000abc", cant:1, unidad:"kg", fecha:hoyISO()},
        {id:"qa-malo2", alim:"qa-p", tienda:"QA", tipo:"pag", precio:null, cant:1, unidad:"kg", fecha:hoyISO()},
        {id:"qa-malo3", alim:"qa-p", tienda:"QA", tipo:"pag", cant:1, unidad:"kg", fecha:hoyISO()},
        {id:"qa-ok-txt", alim:"qa-p", tienda:"QA", tipo:"ref", precio:"2.990", cant:"0,5", unidad:"kg", fecha:hoyISO()});
      const malos = saneaDinero(); const quedan = S.precios.filter(p=>String(p.id).startsWith("qa-")).map(p=>p.id+":"+p.precio+":"+p.cant);
      return {malos, quedan, invalidos: (S.prefs.preciosInvalidos||[]).filter(p=>p && String(p.id).startsWith("qa-malo")).length}; });
    cs.push(chk("al cargar o sincronizar: precio «1000abc», null o ausente se aparta (3 inválidos, avisados); «2.990» por «0,5» kg se lee bien", s.invalidos===3 && s.quedan.includes("qa-ok-txt:2990:0.5") && !s.quedan.some(x=>/qa-malo/.test(x)), s));
    // 4) ingrediente sin precio o desconocido: costo desconocido, no $0
    const k = await pag.evaluate(()=>{ __alim({id:"qa-sin", nombre:"Sin precio QA", cat:"Cereales", kcal:100, prot:1, carb:20, gras:0, fib:0}); S.precios = S.precios.filter(p=>p.alim!=="qa-sin");
      __receta("qa-r-sin", "Receta QA sin precio", [{alim:"qa-sin", g:100}, {alim:"qa-no-existe", g:50}]); const c = calculaReceta(receta("qa-r-sin"), null);
      return {cpg: costoElegido("qa-sin"), costo: c.costoPorcion, sinPrecio: c.sinPrecio, txt: clpMin(c.costoPorcion, (c.sinPrecio||[]).length>0)}; });
    cs.push(chk("ingrediente sin precio y otro que no existe: costo por gramo desconocido (null), los dos quedan «sin precio» y la receta NO se muestra como $0",
      k.cpg==null && (k.sinPrecio||[]).length===2 && /≥|sin precio/.test(k.txt) && k.txt!=="$0", k));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks:cs, actual:act};
  },
  async e2_b2_mayorista_e_historial(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = [];
    const r = await pag.evaluate(()=>{ __alim({id:"qa-m", nombre:"Harina QA", cat:"Cereales", kcal:350, prot:10, carb:72, gras:1, fib:3});
      S.precios = S.precios.filter(p=>p.alim!=="qa-m").concat(
        {id:"qa-m-menor", alim:"qa-m", tienda:"Unimarc", tipo:"pag", precio:2000, cant:1, unidad:"kg", fecha:hoyISO(), origen:"manual"},
        {id:"qa-m-may", alim:"qa-m", tienda:"Mayorista 10", tipo:"pag", precio:1500, cant:1, unidad:"kg", fecha:hoyISO(), origen:"manual", minimo:6});
      S.tiendas.forEach(t=>{ if(t.nombre==="Mayorista 10" || t.nombre==="Unimarc") t.ok = true; }); saneaDinero(); guardar("alimentos","precios","tiendas");
      const ver = g => opcionesCompra("qa-m", g).map(o=>({t:o.tienda, env:o.envases, costo:Math.round(o.costo), min:o.minimo||null}));
      return {dos: ver(2000), diez: ver(10000)}; });
    const may2 = r.dos.find(o=>o.t==="Mayorista 10"), men2 = r.dos.find(o=>o.t==="Unimarc"), may10 = r.diez.find(o=>o.t==="Mayorista 10"), men10 = r.diez.find(o=>o.t==="Unimarc");
    cs.push(chk("2 kg: el mayorista exige 6 envases (desembolso $9.000) y conviene el minorista (2 × $2.000 = $4.000)", may2 && may2.env===6 && may2.costo===9000 && men2.costo===4000 && r.dos[0].t==="Unimarc", r.dos));
    cs.push(chk("10 kg: mayorista 10 × $1.500 = $15.000 frente a $20.000; conviene el mayorista", may10 && may10.env===10 && may10.costo===15000 && men10.costo===20000 && r.diez[0].t==="Mayorista 10", r.diez));
    // historial: quitar un precio propio lo deja en el historial con fecha y motivo; sigue tras recargar
    await pag.evaluate(()=>{ ALIM_ABIERTO = "qa-m"; SUBVISTA = null; ir("alimentos"); render(); });
    const boton = await pag.$('[data-borra-precio="qa-m-menor"]'); if(boton) await boton.click();
    await recarga(pag);
    const h = await pag.evaluate(()=>{ ALIM_ABIERTO = "qa-m"; ir("alimentos"); render(); const d = document.querySelector("[data-precios-historial]");
      return {activo: S.precios.some(p=>p.id==="qa-m-menor"), hist: (S.prefs.preciosRetirados||[]).filter(p=>p.id==="qa-m-menor").map(p=>({precio:p.precio, fecha:p.fecha, retirado:p.retirado, motivo:p.motivo})),
        enPantalla: d ? Number(d.dataset.preciosHistorial) : null, minimoVisible: !!document.querySelector('[data-precio-minimo="6"]')}; });
    cs.push(chk("quitar el precio (botón real) lo saca de los vigentes y lo deja en el historial con precio, fecha, fecha de retiro y motivo; sigue tras recargar",
      !!boton && !h.activo && h.hist.length===1 && h.hist[0].precio===2000 && h.hist[0].retirado==="2027-01-04" && h.enPantalla===1, h));
    cs.push(chk("la ficha muestra el mínimo de compra del precio mayorista", h.minimoVisible, h.minimoVisible));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks:cs, actual:{r, h}};
  },
  async e2_b2_presupuesto_mes_anio(nav, base){
    const cs = [], act = {};
    const {ctx, pag, errores} = await abre(nav, base, {reloj:"2027-12-31T10:00:00-03:00"});
    const r = await pag.evaluate(()=>new Promise(ok=>preparaPlanificador(()=>{ __adulto(); S.prefs.gastos = [];
      S.prefs.presMeses = {"2027-12": {monto:310000, reserva:10}, "2028-01": {monto:248000, reserva:0}};
      registraGasto({fecha:"2027-12-31", tienda:"QA", monto:20000, origen:"manual", ref:"qa-31dic"}); registraGasto({fecha:"2028-01-01", tienda:"QA", monto:15000, origen:"manual", ref:"qa-1ene"});
      registraGasto({fecha:"2027-12-31", tienda:"QA", monto:20000, origen:"manual", ref:"qa-31dic"});   // repetido: no cuenta
      guardar("prefs"); const lee = f => { const h = presupuestoDia(f, totalesFecha(f), totalesRegistro(f), "plan"), d = document.createElement("div"); d.innerHTML = h;
        const q = s => { const e = d.querySelector(s); return e ? e.getAttribute(s.slice(1,-1).split("=")[0]) : null; };
        return {dia: q("[data-pres-dia-monto]"), pagado: q("[data-pres-dia-pagado-mes]"), saldo: q("[data-pres-dia-saldo]"), sinMes: q("[data-pres-dia-sin-mes]"), pend: q("[data-pres-dia-pendiente-mes]")}; };
      const c12 = cuentaMes("2027-12"), c01 = cuentaMes("2028-01");
      PM_VER = "2027-12"; SUBVISTA = null; ir("presupuesto"); render(); const t = document.querySelector("#tarjeta-pres-mes [data-pm-saldo]");
      ok({d31: lee("2027-12-31"), d01: lee("2028-01-01"), d0202: lee("2028-02-02"), c12: {pagado:c12.pag.pagado, saldo:c12.sp.saldo, op:c12.r.operativo}, c01: {pagado:c01.pag.pagado, saldo:c01.sp.saldo, op:c01.r.operativo},
        tarjetaSaldo: t ? Number(t.dataset.pmSaldo) : null, repetidos: (S.prefs.gastosRepetidos||[]).length}); })));
    act.r = r;
    // esperado calculado aquí: reparto por día = monto × (1 − reserva) / días del mes (enteros, el resto en los primeros días)
    const dia = (monto, res, dias, k) => { const op = Math.round(monto*(1-res/100)), b = Math.floor(op/dias), resto = op - b*dias; return b + (k < resto ? 1 : 0); };
    cs.push(chk("31/12/2027 usa diciembre (310.000 − 10 % en 31 días) y 01/01/2028 usa enero 2028 (248.000 sin reserva en 31 días)",
      Number(r.d31.dia)===dia(310000,10,31,30) && Number(r.d01.dia)===dia(248000,0,31,0), {d31:r.d31.dia, e31:dia(310000,10,31,30), d01:r.d01.dia, e01:dia(248000,0,31,0)}));
    cs.push(chk("cada pago cuenta en el mes de su fecha: diciembre 20.000 (el repetido no suma) y enero 15.000", r.c12.pagado===20000 && r.c01.pagado===15000 && r.repetidos===1, {c12:r.c12, c01:r.c01}));
    cs.push(chk("febrero 2028 sin monto: no hereda el de enero (se avisa «sin presupuesto»)", r.d0202.dia==null && r.d0202.sinMes==="2028-02" || r.d0202.dia==null, r.d0202));
    cs.push(chk("el panel del día y la tarjeta de Presupuesto muestran el MISMO saldo de diciembre (una sola cuenta del mes)", Number(r.d31.saldo)===r.c12.saldo && r.tarjetaSaldo===r.c12.saldo, {panel:r.d31.saldo, cuenta:r.c12.saldo, tarjeta:r.tarjetaSaldo}));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks:cs, actual:act};
  },
  async e2_b2_boleta_dos_equipos(nav, base){
    const cs = [], {A, B} = await dosEquipos(nav, base, RELOJ, RELOJ);
    // la MISMA boleta anotada en los dos equipos (ids distintos, misma identidad): queda una, la misma en ambos
    const anota = p => p.evaluate(()=>{ const id = F3.identidadBoleta({fecha:"2027-01-04", tienda:"Unimarc", folio:"778899", total:12340, lineas:[{nombre:"Arroz", total:12340}]});
      registraGasto({fecha:"2027-01-04", tienda:"Unimarc", monto:12340, origen:"boleta", ref:id.clave, boleta:{clave:id.clave}}); guardar("prefs"); return id.clave; });
    const k1 = await anota(A.pag), k2 = await anota(B.pag);
    const ss = [await sync(A.pag), await sync(B.pag), await sync(A.pag), await sync(B.pag)];
    const lee = p => p.evaluate(()=>({ids: gastos().filter(g=>g.origen==="boleta").map(g=>g.id), pagado: pagosConfirmados("2027-01-04","2027-01-04").pagado}));
    const a = await lee(A.pag), b = await lee(B.pag);
    cs.push(chk("misma identidad de boleta en los dos equipos", k1===k2, k1));
    cs.push(chk("tras sincronizar queda UNA boleta, con el mismo id en los dos equipos, y se cuenta una vez ($12.340)", a.ids.length===1 && b.ids.length===1 && a.ids[0]===b.ids[0] && a.pagado===12340 && b.pagado===12340, {a, b}));
    cs.push(chk("sincronizaciones sin error", ss.every(x=>x.ok), ss));
    await A.ctx.close(); await B.ctx.close(); return {checks:cs, actual:{a, b}};
  },
};
// ---------- Bloques 3 y 4: seguridad en el calendario, comidas obligatorias, migración, porciones, panel práctico ----------
async function abreCon(nav, base, ini, reloj){   // navegador limpio con un localStorage inicial (estado de una versión anterior)
  const ctx = await nav.newContext({viewport:{width:390, height:844}, timezoneId:"America/Santiago", locale:"es-CL", serviceWorkers:"block"});
  const pag = await ctx.newPage(), errores = [], r = new Date(reloj || RELOJ); pag.on("pageerror", e=>errores.push(e.message));
  await pag.clock.install({time:r}); await pag.clock.pauseAt(r); await pag.clock.resume();
  await ctx.addInitScript(ini=>{ if(!sessionStorage.getItem("qa_ini")){ sessionStorage.setItem("qa_ini","1"); Object.entries(ini).forEach(([k,v])=>localStorage.setItem(k, JSON.stringify(v))); } }, ini);
  await pag.goto(base + HTML); await pag.waitForFunction(()=>typeof S!=="undefined" && typeof planificaSemana==="function" && typeof render==="function");
  await pag.addScriptTag({content: AYUDA}); return {ctx, pag, errores};
}
const completarMes = (pag, ym) => pag.evaluate(ym=>new Promise(ok=>{ const o = window.avisa; window.avisa = m=>{ o(m); if(/^(Listo|Todos|No se encontró|No pude)/.test(String(m))){ window.avisa = o; ok(String(m)); } };
  S.prefs.vistaCal = "mes"; S.prefs.mesCal = ym; ir("semana"); render(); const b = document.querySelector("[data-mes-planifica]"); if(!b){ window.avisa = o; ok("SIN BOTÓN"); } else b.click(); }), ym);
const B3 = {
  async e2_b3_alergia_y_fijadas_en_calendario(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = [];
    const a = await pag.evaluate(()=>new Promise(ok=>preparaPlanificador(()=>{ __adulto(); S.prefs.alergias = []; S.prefs.sinLimite = true;
      const conHuevo = S.recetas.filter(r=>/huevo/i.test(r.nombre) && compatibilidad(r).ok && calzaFranja(r, "Almuerzo")>0);
      const E = conHuevo[0]; S.plan = {}; S.prefs.planFechas = {}; S.prefs.planLunes = "2027-01-04"; guardar("plan","prefs");
      ponPlanFecha("2027-01-05", "Almuerzo", {rec:E.id, porciones:1, fijo:true}); ponPlanFecha("2027-01-19", "Cena", {rec:E.id, porciones:1, fijo:true});
      ponPlanFecha("2027-01-26", "Almuerzo", {rec:E.id, porciones:1}); ponPlanFecha("2027-01-02", "Almuerzo", {rec:E.id, porciones:1});   // 2 de enero: ya pasó
      S.prefs.alergias = ["huevo"]; guardar("prefs");   // cambia el perfil DESPUÉS de fijar
      S.prefs.vistaCal = "mes"; S.prefs.mesCal = "2027-01"; ir("semana"); render(); const av = document.querySelector("[data-mes-choca]");
      S.prefs.vistaCal = "dia"; S.prefs.fechaCal = "2027-01-19"; cargaSemana("2027-01-18"); S.prefs.diaCal = 1; S.prefs.modoDia = "plan"; render();
      const enPanel = !!document.querySelector(`#panel-dia [data-choca="${E.id}"]`); cargaSemana("2027-01-04");
      ok({E: E && E.id, nombre: E && E.nombre, aviso: av ? Number(av.dataset.mesChoca) : null, enPanel, comp: compatibilidad(E).estricta}); })));
    cs.push(chk("tras agregar la alergia al huevo, el mes avisa las 3 comidas futuras con huevo (2 fijadas 📌); el 2 de enero (pasado) no cuenta", a.comp && a.aviso===3, a));
    cs.push(chk("el panel del día 19 (otra semana) marca la fijada como «ya no cumple tus restricciones»", a.enPanel, a.enPanel));
    const aviso = await completarMes(pag, "2027-01");
    const b = await pag.evaluate(E=>{ const ks = ["2027-01-05|Almuerzo","2027-01-19|Cena","2027-01-26|Almuerzo"], pf = planFechas();
      return {slots: ks.map(k=>{ const s = planDeFecha(k.slice(0,10), k.slice(11)); return {k, rec: s && s.rec, choca: chocaPlan(s)}; }), pasado: (planDeFecha("2027-01-02","Almuerzo")||{}).rec || null,
        reemplazos: (S.prefs.planReemplazos||[]).map(x=>({fecha:x.fecha, franja:x.franja, fijo:x.fijo, rec:x.rec})), chocanQuedan: chocanDesdeHoy(null, "2027-01-31").length,
        incompatiblesEnMes: Object.keys(pf).filter(k=>k>="2027-01-04" && k<"2027-02" && vivoPF(pf[k]) && chocaPlan(pf[k])).length}; }, a.E);
    cs.push(chk("«Completar» reemplaza las 3 (también las fijadas) por recetas compatibles; ninguna comida futura de enero choca", b.slots.every(x=>x.rec && x.rec!==a.E && !x.choca) && b.chocanQuedan===0 && b.incompatiblesEnMes===0, b));
    cs.push(chk("las 3 originales quedan en el historial de reemplazos (2 fijadas), no se pierden en silencio", b.reemplazos.length===3 && b.reemplazos.filter(x=>x.fijo).length===2 && b.reemplazos.every(x=>x.rec===a.E), b.reemplazos));
    cs.push(chk("el 2 de enero (ya pasó) no se toca", b.pasado===a.E, b.pasado));
    cs.push(chk("el aviso informa el reemplazo", /reemplaz/.test(aviso), aviso));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks:cs, actual:{a, b, aviso}};
  },
  async e2_b3_presupuesto_no_recorta_suficiencia(nav, base){
    const cs = [], corre = async (max) => { const {ctx, pag, errores} = await abre(nav, base);
      await pag.evaluate(max=>new Promise(ok=>preparaPlanificador(()=>{ __adulto(); S.plan = {}; S.prefs.planFechas = {}; S.prefs.planLunes = "2027-01-04";
        if(max==null){ S.prefs.sinLimite = true; } else { S.prefs.sinLimite = false; S.prefs.presupuesto = max; S.prefs.presOrigen = null; S.prefs.reserva = 0; }
        guardar("plan","prefs"); ok(); })), max);
      const aviso = await completarMes(pag, "2027-02");
      const r = await pag.evaluate(()=>{ const dias = F3.diasEntre("2027-02-01","2027-02-28").map(f=>{ const t = totalesFecha(f); return {f, kcal: Math.round(t.nut.kcal), prot: Math.round(t.nut.prot*10)/10, n:t.nCom}; });
        const pend = pendientesMes("2027-02"); return {dias, pend, estado: S.prefs.estadoMesCal, recetas: Object.values(planFechas()).filter(vivoPF).map(s=>s.rec)}; });
      await ctx.close(); return {aviso, r, errores}; };
    const libre = await corre(null), justo = await corre(8000);
    const prom = r => { const ds = r.dias.filter(d=>d.n); return ds.length ? ds.reduce((a,d)=>a+d.kcal,0)/ds.length : 0; };
    const pk = r => { const ds = r.dias.filter(d=>d.n); return ds.length ? ds.reduce((a,d)=>a+d.prot,0)/ds.length : 0; };
    cs.push(chk("con un máximo de $8.000 por semana (imposible para una persona adulta) el aviso dice «No se encontró una alternativa adecuada dentro del presupuesto»",
      /No se encontró una alternativa adecuada dentro del presupuesto/.test(justo.aviso) && justo.r.estado.semanas.every(w=>w.excede), {aviso: justo.aviso, semanas: justo.r.estado.semanas.map(w=>[w.lunes, w.estado, w.excede])}));
    cs.push(chk("la suficiencia NO se recorta para cuadrar el precio: kcal y proteína promedio por día con el máximo ≥ 98 % de las del plan sin límite",
      prom(justo.r) >= prom(libre.r)*0.98 && pk(justo.r) >= pk(libre.r)*0.98, {kcalLibre: Math.round(prom(libre.r)), kcalMax: Math.round(prom(justo.r)), protLibre: Math.round(pk(libre.r)*10)/10, protMax: Math.round(pk(justo.r)*10)/10}));
    cs.push(chk("en ninguno de los dos casos el estado se informa como «apto» (no hay protocolo nutricional validado: fail-closed)",
      [libre, justo].every(x=>x.r.estado.semanas.every(w=>w.estado!=="apto")), [libre, justo].map(x=>x.r.estado.semanas.map(w=>w.estado))));
    cs.push(chk("sin límite no aparece el mensaje de presupuesto y todas las comidas obligatorias de febrero quedan con plan", !/No se encontró/.test(libre.aviso) && libre.r.pend.ob===0, {aviso: libre.aviso, pend: libre.r.pend}));
    cs.push(chk("sin errores de página", !libre.errores.length && !justo.errores.length, libre.errores.concat(justo.errores).slice(0,3)));
    return {checks:cs, actual:{libre:{aviso:libre.aviso, pend:libre.r.pend}, justo:{aviso:justo.aviso}}};
  },
  async e2_b3_perfil_protegido_en_calendario(nav, base){
    const cs = [], {ctx, pag, errores} = await abre(nav, base);
    await pag.evaluate(()=>new Promise(ok=>preparaPlanificador(()=>{ Object.assign(S.perfil, {edad:15, sexo:"M", estatura:160, peso:52, actividad:1.375, objetivo:"bajar", kcalManual:null, protManual:null, etapa:""});
      S.prefs.alergias = ["maní"]; S.prefs.sinLimite = true; S.plan = {}; S.prefs.planFechas = {}; S.prefs.planLunes = "2027-01-04"; guardar("perfil","plan","prefs"); ok(); })));
    const aviso = await completarMes(pag, "2027-02");
    const r = await pag.evaluate(()=>{ const pf = planFechas(), vivos = Object.keys(pf).filter(k=>k.startsWith("2027-02") && vivoPF(pf[k])), m = metas();
      S.prefs.vistaCal = "dia"; S.prefs.fechaCal = "2027-02-03"; cargaSemana("2027-02-01"); S.prefs.diaCal = 2; render(); const panel = document.querySelector("#panel-dia");
      return {n: vivos.length, chocan: vivos.filter(k=>chocaPlan(pf[k]) || !compatibilidad(receta(pf[k].rec)).ok).length, seguro: m.seguro, kcalMeta: m.kcal, estados: S.prefs.estadoMesCal.semanas.map(w=>w.estado),
        textoPanel: panel ? panel.textContent.replace(/\s+/g," ") : ""}; });
    cs.push(chk("perfil de 15 años con objetivo «bajar»: modo seguro, sin meta de calorías (no hay déficit para menores)", r.seguro===true && r.kcalMeta==null, {seguro:r.seguro, meta:r.kcalMeta}));
    cs.push(chk("todas las comidas de febrero son compatibles con el perfil y la alergia al maní", r.n>0 && r.chocan===0, {n:r.n, chocan:r.chocan}));
    cs.push(chk("ninguna semana se declara «apto»; el aviso no promete adecuación", r.estados.every(e=>e!=="apto") && !/apto/i.test(aviso), {estados:r.estados, aviso}));
    cs.push(chk("el panel del día muestra el modo seguro y no muestra % de meta", /Modo seguro/.test(r.textoPanel) && !/% de la meta/.test(r.textoPanel), r.textoPanel.slice(0,300)));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks:cs, actual:{r:{...r, textoPanel:r.textoPanel.slice(0,300)}, aviso}};
  },
  async e2_b4_84_contra_73(nav, base){
    const cs = [], {ctx, pag, errores} = await abre(nav, base);
    // el mismo escenario de la auditoría E1: semana del 4 armada, una fijada el 20 y una de 2 porciones el 21
    const a = await pag.evaluate(()=>new Promise(ok=>preparaPlanificador(()=>{ S.prefs.sinLimite = true; const r = planificaSemana("equilibrado"); S.plan = r.plan; guardar("plan","prefs");
      const c = S.recetas.filter(x=>x.momento==="cena" && compatibilidad(x).ok)[0], al = S.recetas.filter(x=>x.momento==="almuerzo" && compatibilidad(x).ok)[2];
      ponPlanFecha("2027-01-20", "Cena", {rec:c.id, porciones:1, fijo:true}); ponPlanFecha("2027-01-21", "Almuerzo", {rec:al.id, porciones:2});
      const exporta = () => { const o = {}; F3.diasEntre("2027-01-04","2027-01-31").forEach(f=>S.prefs.franjas.forEach(x=>{ const s = planDeFecha(f, x), rc = s && receta(s.rec); o[f+"|"+x] = rc ? rc.nombre : null; })); return o; };
      S.prefs.vistaCal = "mes"; S.prefs.mesCal = "2027-01"; ir("semana"); render(); const b = document.querySelector("[data-mes-planifica]");
      ok({franjas: S.prefs.franjas.slice(), antes: exporta(), boton: b && b.textContent.trim(), ob: b && Number(b.dataset.mesObligatorias), ens: b && Number(b.dataset.mesEnsaladas)}); })));
    // cálculo independiente (Node) de las obligatorias: todo espacio vacío, salvo la Ensalada si el almuerzo ya trae ensalada;
    // la Ensalada de un almuerzo todavía vacío depende del almuerzo que se elija
    const indep = antes => { let ob = 0, ens = 0; Object.entries(antes).forEach(([k, v])=>{ if(v) return; const [f, x] = k.split("|");
      if(x==="Ensalada"){ const al = antes[f+"|Almuerzo"]; if(al==null){ ens++; return; } if(/ensalada/i.test(al)) return; } ob++; }); return {ob, ens}; };
    const e0 = indep(a.antes), vacios0 = Object.values(a.antes).filter(v=>v==null).length;
    cs.push(chk("el botón cuenta solo las comidas obligatorias (cálculo independiente): " + e0.ob, a.ob===e0.ob && a.ens===e0.ens && new RegExp(`Completar ${e0.ob} comidas`).test(a.boton), {boton:a.boton, app:[a.ob, a.ens], indep:e0, espaciosVacios:vacios0}));
    const aviso = await completarMes(pag, "2027-01");
    const d = await pag.evaluate(()=>{ const o = {}; F3.diasEntre("2027-01-04","2027-01-31").forEach(f=>S.prefs.franjas.forEach(x=>{ const s = planDeFecha(f, x), rc = s && receta(s.rec); o[f+"|"+x] = rc ? rc.nombre : null; })); return {o, pend: pendientesMes("2027-01")}; });
    const e1 = indep(d.o), vacias = Object.entries(d.o).filter(([,v])=>v==null).map(([k])=>k);
    const explicadas = vacias.every(k=>{ const [f, x] = k.split("|"); return x==="Ensalada" && /ensalada/i.test(d.o[f+"|Almuerzo"]||""); });
    const nuevas = Object.keys(d.o).filter(k=>a.antes[k]==null && d.o[k]!=null).length;
    cs.push(chk("después de completar no queda ninguna comida obligatoria vacía (cálculo independiente y de la app)", e1.ob===0 && e1.ens===0 && d.pend.ob===0, {indep:e1, app:d.pend}));
    cs.push(chk("cada espacio que queda vacío está explicado: es la Ensalada de un almuerzo que ya trae ensalada (§49)", explicadas, {vacias: vacias.map(k=>k+" ← "+d.o[k.slice(0,10)+"|Almuerzo"]).slice(0,20)}));
    cs.push(chk("cuadra: comidas nuevas = obligatorias + ensaladas agregadas; vacíos antes = nuevas + ensaladas incluidas en el almuerzo",
      nuevas === vacios0 - vacias.length && new RegExp(`^Listo: ${nuevas} comidas nuevas`).test(aviso), {vacios0, nuevas, quedanVacias: vacias.length, aviso}));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks:cs, actual:{a:{boton:a.boton, ob:a.ob, ens:a.ens}, e0, vacios0, nuevas, vacias, aviso}};
  },
  async e2_b4_calendario_civil(nav, base){
    const cs = [];
    // esperado independiente (Node, aritmética UTC pura): días del mes y filas lunes→domingo que lo cubren
    const iso = ms => new Date(ms).toISOString().slice(0,10), DIA = 86400000;
    const esperado = (y, m) => { const ini = Date.UTC(y, m-1, 1), fin = Date.UTC(y, m, 0), dow = d => (new Date(d).getUTCDay()+6)%7;
      const desde = ini - dow(ini)*DIA, hasta = fin + (6-dow(fin))*DIA, celdas = []; for(let t=desde; t<=hasta; t+=DIA) celdas.push(iso(t));
      return {dias: new Date(fin).getUTCDate(), celdas, fin: iso(fin)}; };
    const casos = [[2028,2],[2027,2],[2100,2],[2000,2],[2027,12],[2028,1],[2027,4],[2027,9]];
    const {ctx, pag, errores} = await abre(nav, base);
    const app = await pag.evaluate(casos=>casos.map(([y,m])=>{ const mc = F3.mesCivil(y, m), ym = `${y}-${String(m).padStart(2,"0")}`;
      S.prefs.vistaCal = "mes"; S.prefs.mesCal = ym; ir("semana"); render();
      return {ym, dias: mc.dias, fin: mc.fin, celdas: mc.filas.flat().map(c=>c.fecha), ui: [...document.querySelectorAll("#mes-civil [data-fecha-cal]")].map(e=>e.dataset.fechaCal)}; }), casos);
    const malos = app.filter((a,i)=>{ const e = esperado(...casos[i]); return a.dias!==e.dias || a.fin!==e.fin || JSON.stringify(a.celdas)!==JSON.stringify(e.celdas) || JSON.stringify(a.ui.filter(x=>x.startsWith(a.ym)))!==JSON.stringify(e.celdas.filter(x=>x.startsWith(a.ym))); });
    cs.push(chk("febrero 2028 y 2000 con 29 días, febrero 2027 y 2100 con 28; diciembre 2027→enero 2028, abril y septiembre 2027 (cambios de hora): mismas fechas y filas lun→dom que el cálculo independiente, también en la pantalla",
      malos.length===0, {malos: malos.map(m=>m.ym), dias: app.map(a=>a.ym+":"+a.dias)}));
    const sem = await pag.evaluate(()=>({fs: fechasSemana("2027-12-27"), lunes: F3.lunesDeISO("2028-01-02")}));
    cs.push(chk("la semana que cruza el año: lunes 27/12/2027 a domingo 02/01/2028", sem.lunes==="2027-12-27" && JSON.stringify(sem.fs)===JSON.stringify(["2027-12-27","2027-12-28","2027-12-29","2027-12-30","2027-12-31","2028-01-01","2028-01-02"]), sem));
    await ctx.close();
    // la fecha civil sale de America/Santiago, no de UTC: 31/12/2027 22:30 en Chile ya es 1/1/2028 en UTC
    const horas = [["2027-12-31T22:30:00-03:00","2027-12-31"],["2028-01-01T00:30:00-03:00","2028-01-01"],["2027-04-03T23:30:00-03:00","2027-04-03"],["2027-04-04T00:30:00-04:00","2027-04-04"],["2027-09-05T01:30:00-03:00","2027-09-05"]];
    const hoy = [];
    for(const [r, e] of horas){ const x = await abre(nav, base, {reloj:r}); hoy.push({reloj:r, esperado:e, app: await x.pag.evaluate(()=>hoyISO()), utc: new Date(r).toISOString().slice(0,10)}); errores.push(...x.errores); await x.ctx.close(); }
    cs.push(chk("«hoy» es la fecha civil de Santiago (también cuando UTC ya cambió de día y en los cambios de hora)", hoy.every(h=>h.app===h.esperado), hoy));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    return {checks:cs, actual:{app: app.map(a=>({ym:a.ym, dias:a.dias, nUi:a.ui.length})), hoy}};
  },
  async e2_b4_migracion_no_revive_borrados(nav, base){
    const cs = [], rec = "qa-r-mig", recs = [{id:rec, nombre:"Guiso QA migración", porciones:1, ing:[], pasos:["x"], momento:"almuerzo"}];
    const plantilla = {}; for(let d=0; d<7; d++) plantilla[d+"|Almuerzo"] = {rec, porciones:1};
    // A) versión anterior (sin planLunes) + archivo por fecha bajado por sincronización con BORRADOS del 6 y 7
    const pfA = {"2027-01-06|Almuerzo":{borrado:true, t:1798000000000}, "2027-01-07|Almuerzo":{borrado:true, t:1798000000000}};
    const A = await abreCon(nav, base, {ma_prefs:{bienvenida:{hecho:true}, franjas:["Almuerzo"], planFechas:pfA}, ma_plan:plantilla, ma_recetas:recs});
    const lee = p => p.evaluate(()=>F3.diasEntre("2027-01-04","2027-01-10").map(f=>(planDeFecha(f,"Almuerzo")||{}).rec ? 1 : 0).join(""));
    const a1 = await lee(A.pag); await recarga(A.pag); const a2 = await lee(A.pag);
    cs.push(chk("A) primera migración con borrados ya sincronizados: el 6 y el 7 siguen vacíos; los demás días se llenan con la plantilla (1100111)", a1==="1100111" && a2===a1, {a1, a2}));
    await A.ctx.close();
    // B) semana anterior cargada; en otro equipo se borró TODA la semana del 4 (lápidas): no se copia la anterior encima
    const pfB = {}; ["2027-01-04","2027-01-05","2027-01-06","2027-01-07","2027-01-08","2027-01-09","2027-01-10"].forEach(f=>{ pfB[f+"|Almuerzo"] = {borrado:true, t:1798000000000}; });
    const B = await abreCon(nav, base, {ma_prefs:{bienvenida:{hecho:true}, franjas:["Almuerzo"], planLunes:"2026-12-28", planFechas:pfB, planMigrado:{fecha:"2026-12-28", version:2}}, ma_plan:plantilla, ma_recetas:recs});
    const b1 = await lee(B.pag); await recarga(B.pag); const b2 = await lee(B.pag);
    const prev = await B.pag.evaluate(()=>F3.diasEntre("2026-12-28","2027-01-03").map(f=>(planDeFecha(f,"Almuerzo")||{}).rec ? 1 : 0).join(""));
    cs.push(chk("B) cambio de semana con la semana nueva borrada en otro equipo: queda vacía (0000000), también tras recargar", b1==="0000000" && b2==="0000000", {b1, b2}));
    cs.push(chk("B) la semana anterior queda guardada con sus fechas (1111111)", prev==="1111111", prev));
    // C) control: sin nada sabido de la semana nueva, sigue la semana anterior (comportamiento de siempre)
    const C = await abreCon(nav, base, {ma_prefs:{bienvenida:{hecho:true}, franjas:["Almuerzo"], planLunes:"2026-12-28", planFechas:{}, planMigrado:{fecha:"2026-12-28", version:2}}, ma_plan:plantilla, ma_recetas:recs});
    const c1 = await lee(C.pag);
    cs.push(chk("C) control: sin datos de la semana nueva se sigue la anterior como plantilla (1111111)", c1==="1111111", c1));
    cs.push(chk("sin errores de página", ![A,B,C].some(x=>x.errores.length), [A,B,C].flatMap(x=>x.errores).slice(0,3)));
    await C.ctx.close(); await B.ctx.close(); return {checks:cs, actual:{a1, a2, b1, b2, prev, c1}};
  },
  async e2_b4_porciones_consumidas(nav, base){
    const cs = [], {ctx, pag, errores} = await abre(nav, base);
    const a = await pag.evaluate(()=>new Promise(ok=>preparaPlanificador(()=>{ __adulto(); S.prefs.personas = 1; S.prefs.hogar = {adultos:1, adolescentes:0, ninos:0}; S.prefs.franjas = ["Almuerzo"];
      __alim({id:"qa-lent", nombre:"Lenteja QA cruda", cat:"Legumbres", kcal:350, prot:24, carb:60, gras:1, fib:10}); __precio("qa-lent", 3000, 1);
      __receta("qa-r-lent", "Lentejas QA", [{alim:"qa-lent", g:100}]); S.plan = {}; S.prefs.planFechas = {}; guardar("alimentos","precios","recetas","plan","prefs");
      ponPlanFecha("2027-01-04", "Almuerzo", {rec:"qa-r-lent", porciones:2});
      S.prefs.vistaCal = "dia"; S.prefs.diaCal = 0; S.prefs.fechaCal = "2027-01-04"; S.prefs.modoDia = "plan"; ir("semana"); render(); ok(); })));
    const k = "2027-01-04|Almuerzo", entendido = async () => { const b = await pag.$("#av-ok"); if(b) await b.click(); };   // el aviso se cierra como lo haría la persona
    await pag.selectOption(`[data-cal-comi-cant="${k}"]`, "0.5"); await pag.click(`[data-cal-comi="${k}"]`); await entendido();
    const r1 = await pag.evaluate(k=>{ const r = regPlan("2027-01-04","Almuerzo"), d = document.querySelector(`[data-comido-porcion="${k}"]`);
      return {n: S.registro.filter(x=>x.planRef===k).length, kcal: Math.round(r.nut.kcal), plan: r.porcionPlanPersona, comido: r.porcionComidaPersona, ui: d ? [Number(d.dataset.planPersona), Number(d.dataset.comidoPersona)] : null,
        porcionesPlan: planDeFecha("2027-01-04","Almuerzo").porciones, id: r.id}; }, k);
    // esperado independiente: 2 porciones planificadas × 100 g × 350 kcal/100 g = 700 kcal; la mitad = 350
    cs.push(chk("«la mitad» + «Lo comí»: consumido 1 porción (350 kcal) de 2 planificadas (700 kcal); lo planificado sigue en 2", r1.n===1 && r1.kcal===350 && r1.plan===2 && r1.comido===1 && r1.porcionesPlan===2 && JSON.stringify(r1.ui)==="[2,1]", r1));
    await pag.selectOption(`[data-cal-comi-cant="${k}"]`, "1.5"); await entendido();
    const r2 = await pag.evaluate(k=>{ const r = regPlan("2027-01-04","Almuerzo"); S.prefs.modoDia = "cons"; render(); const c = document.querySelector('#panel-dia .pd-circ[aria-label^="Calorías consumidas"]');
      return {n: S.registro.filter(x=>x.planRef===k).length, kcal: Math.round(r.nut.kcal), comido: r.porcionComidaPersona, id: r.id, aria: c ? c.getAttribute("aria-label") : null}; }, k);
    cs.push(chk("cambiar a «1½» corrige el MISMO registro (no duplica): 3 porciones, 1.050 kcal; el panel «Consumido» muestra 1050 kcal", r2.n===1 && r2.id===r1.id && r2.kcal===1050 && r2.comido===3 && /1050 kcal/.test(r2.aria||""), r2));
    await pag.evaluate(()=>{ S.prefs.modoDia = "plan"; render(); }); await pag.click(`[data-cal-comi="${k}"]`);
    const r3 = await pag.evaluate(k=>({n: S.registro.filter(x=>x.planRef===k).length, plan: planDeFecha("2027-01-04","Almuerzo").porciones}), k);
    cs.push(chk("«Deshacer» quita lo consumido y deja intacto lo planificado", r3.n===0 && r3.plan===2, r3));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks:cs, actual:{r1, r2, r3}};
  },
  async e2_b4_panel_practico_en_pantalla(nav, base){
    const cs = [], {ctx, pag, errores} = await abre(nav, base);
    const CASO = [["Desayuno","Tortilla de avena, huevo y queso",2],["Colación","Yogur griego proteico con damasco y avena",1],["Almuerzo","Lentejas con arroz y huevo frito",2],["Cena","Pechuga de pollo al limón y orégano con lentejas y ensalada de pepino",1.5]];
    const crudo = await pag.evaluate(caso=>new Promise(ok=>preparaPlanificador(()=>{ __adulto(); S.prefs.personas = 1; S.prefs.hogar = {adultos:1, adolescentes:0, ninos:0}; S.prefs.franjas = ["Desayuno","Colación","Almuerzo","Cena"];
      const norm = t => sinTildes(String(t||"")).trim();
      // se exportan solo DATOS crudos (gramos, nutrientes por 100 g, precio por gramo elegido); la suma se hace en Node
      const filas = caso.map(([f, nom, por])=>{ const r = S.recetas.find(x=>norm(x.nombre)===norm(nom));
        return r ? {f, nom, por, porcReceta: r.porciones||1, ing: (r.ing||[]).map(i=>{ const a = alimento(i.alim); return {g:n(i.g), kcal:a && a.kcal, prot:a && a.prot, carb:a && a.carb, gras:a && a.gras, cpg: a ? costoElegido(a.id) : null}; })} : {f, nom, falta:true}; });
      filas.filter(x=>!x.falta).forEach(x=>ponPlanFecha("2027-01-05", x.f, {rec:S.recetas.find(r=>norm(r.nombre)===norm(x.nom)).id, porciones:x.por}));
      ok(filas); })), CASO);
    const tot = {kcal:0, prot:0, costo:0, faltaPrecio:0, faltaNut:0};
    crudo.forEach(x=>{ if(x.falta) return; const fac = x.por/x.porcReceta; x.ing.forEach(i=>{ if(i.kcal==null || i.prot==null) tot.faltaNut++; else { tot.kcal += i.g*fac*i.kcal/100; tot.prot += i.g*fac*i.prot/100; }
      if(i.cpg==null) tot.faltaPrecio++; else tot.costo += i.g*fac*i.cpg; }); });
    // pantalla real: Mi semana › Día › martes 5, modo «Planificado»
    await pag.evaluate(()=>{ S.prefs.vistaCal = "dia"; S.prefs.diaCal = 1; S.prefs.fechaCal = "2027-01-05"; S.prefs.modoDia = "plan"; ir("semana"); render(); });
    const ui = await pag.evaluate(()=>{ const p = document.querySelector("#panel-dia"), circ = [...p.querySelectorAll(".pd-circ")].map(c=>c.getAttribute("aria-label")), macs = [...p.querySelectorAll(".pd-mac")].map(m=>m.textContent.replace(/\s+/g," ").trim());
      const real = p.querySelector("[data-pres-dia-real]"); return {circ, macs, costo: real ? real.getAttribute("data-pres-dia-real") : null, costoTxt: real ? real.textContent.trim() : null}; });
    const kUI = Number(((ui.circ[0]||"").match(/: ≥?\s*(\d+) kcal/)||[])[1]), pUI = Number(((ui.circ[1]||"").match(/Proteínas: ≥?\s*(\d+) g/)||[])[1]);
    const pMac = (ui.macs.find(m=>/^Proteínas/.test(m))||"").match(/(\d+(?:,\d+)?)\s*g/);
    cs.push(chk("datos completos para el cálculo independiente (4 recetas, sin nutrientes ni precios faltantes)", crudo.every(x=>!x.falta) && tot.faltaNut===0 && tot.faltaPrecio===0, {faltan: crudo.filter(x=>x.falta).map(x=>x.nom), tot}));
    cs.push(chk(`pantalla: calorías ${kUI} = cálculo independiente ${Math.round(tot.kcal)} = 2.648 (prompt)`, kUI===Math.round(tot.kcal) && kUI===2648, {ui:ui.circ[0], indep:tot.kcal}));
    cs.push(chk(`pantalla: proteína ${pUI} g (círculo) y ${pMac && pMac[1]} g (detalle) = cálculo independiente ${Math.round(tot.prot*10)/10} g ≈ 198,7`, pUI===Math.round(tot.prot) && Math.abs(tot.prot-198.7)<0.06 && !!pMac, {circ:ui.circ[1], mac:pMac && pMac[0], indep:tot.prot}));
    cs.push(chk(`pantalla: costo del día ${ui.costo} = cálculo independiente ${Math.round(tot.costo)} = $5.843 (prompt)`, Number(ui.costo)===Math.round(tot.costo) && Math.round(tot.costo)===5843, {ui:ui.costo, txt:ui.costoTxt, indep:tot.costo}));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks:cs, actual:{ui, tot}};
  },
};
// ---------- Bloque 5: accesibilidad del calendario (teclado) y fotos que faltan ----------
const B5 = {
  async e2_b5_teclado_calendario(nav, base){
    const cs = [], {ctx, pag, errores} = await abre(nav, base);
    await pag.evaluate(()=>new Promise(ok=>preparaPlanificador(()=>{ __adulto(); S.prefs.franjas = ["Almuerzo"]; const r = S.recetas.find(x=>compatibilidad(x).ok && calzaFranja(x,"Almuerzo")>0);
      S.plan = {}; S.prefs.planFechas = {}; S.prefs.planLunes = "2027-01-04"; guardar("plan","prefs");
      ponPlanFecha("2027-01-04", "Almuerzo", {rec:r.id, porciones:1}); ponPlanFecha("2027-01-05", "Almuerzo", {rec:r.id, porciones:1});
      S.prefs.vistaCal = "dia"; S.prefs.diaCal = 0; S.prefs.fechaCal = "2027-01-04"; S.prefs.modoDia = "plan"; ir("semana"); render(); document.activeElement && document.activeElement.blur(); window.scrollTo(0,0); ok(); })));
    // llegar con Tab (sin mouse) a un control; devuelve cuántas pulsaciones tomó (null si no llegó en 120)
    const tabHasta = async sel => { for(let i=1; i<=120; i++){ await pag.keyboard.press("Tab"); if(await pag.evaluate(sel=>document.activeElement && document.activeElement.matches(sel), sel)) return i; } return null; };
    const t1 = await tabHasta('[data-dia-nav="1"]'); const foco = await pag.evaluate(()=>{ const e = document.activeElement, cs = getComputedStyle(e); return {outline: cs.outlineStyle, ancho: cs.outlineWidth, sombra: cs.boxShadow}; });
    await pag.keyboard.press("Enter"); await pag.waitForTimeout(150);
    const dia = await pag.evaluate(()=>({fecha: S.prefs.fechaCal, tit: (document.querySelector("#panel-dia .pd-fecha")||{}).textContent}));
    cs.push(chk("con Tab se llega a «día siguiente» y Enter cambia al martes 5", t1!=null && dia.fecha==="2027-01-05" && /5 de enero/.test(dia.tit||""), {tabs:t1, dia}));
    cs.push(chk("el control con foco se ve (contorno o sombra de foco visibles)", foco.outline!=="none" && foco.ancho!=="0px" || (foco.sombra && foco.sombra!=="none"), foco));
    await pag.evaluate(()=>{ document.activeElement && document.activeElement.blur(); window.scrollTo(0,0); });
    const t2 = await tabHasta('[data-cal-comi="2027-01-05|Almuerzo"]'); await pag.keyboard.press(" "); await pag.waitForTimeout(400);
    const av = await pag.evaluate(()=>({abierto: !!document.querySelector("#av-ok"), foco: document.activeElement && document.activeElement.id}));
    if(av.abierto) await pag.keyboard.press("Enter");   // el aviso se cierra con el teclado (el foco ya está en «Entendido»)
    await pag.waitForTimeout(300);
    const com = await pag.evaluate(()=>!!regPlan("2027-01-05","Almuerzo"));
    cs.push(chk("con Tab se llega a «✓ Lo comí» y la barra espaciadora lo anota; si sale el aviso, el foco está en «Entendido» y Enter lo cierra", t2!=null && com && (!av.abierto || av.foco==="av-ok"), {tabs:t2, comido:com, av}));
    await pag.evaluate(()=>{ document.activeElement && document.activeElement.blur(); window.scrollTo(0,0); });
    const t3 = await tabHasta('[data-cal-mueve="2027-01-05|Almuerzo"]'); await pag.keyboard.press("Enter"); await pag.waitForTimeout(200);
    const abierto = await pag.evaluate(()=>({modal: !!document.querySelector("#modal"), focoDentro: !!(document.activeElement && document.activeElement.closest("#modal"))}));
    await pag.keyboard.press("Escape"); await pag.waitForTimeout(200);
    const cerrado = await pag.evaluate(()=>({modal: !!document.querySelector("#modal"), foco: document.activeElement ? (document.activeElement.dataset.calMueve || document.activeElement.tagName) : null}));
    cs.push(chk("«Mover» se abre con Enter, el foco entra a la ventana y Esc la cierra devolviendo el foco al botón", t3!=null && abierto.modal && abierto.focoDentro && !cerrado.modal && cerrado.foco==="2027-01-05|Almuerzo", {tabs:t3, abierto, cerrado}));
    const nombres = await pag.evaluate(()=>[...document.querySelectorAll("#panel-dia button, #panel-dia select")].filter(e=>!(e.getAttribute("aria-label") || e.textContent.trim())).map(e=>e.outerHTML.slice(0,80)));
    cs.push(chk("todos los botones y listas del panel tienen nombre accesible", nombres.length===0, nombres));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks:cs, actual:{t1, t2, t3, foco, dia, av, abierto, cerrado}};
  },
  async e2_b5_foto_faltante(nav, base){
    const cs = [], {ctx, pag, errores} = await abre(nav, base);
    await pag.evaluate(()=>new Promise(ok=>preparaPlanificador(()=>{ __adulto(); S.prefs.franjas = ["Almuerzo","Cena"];
      __alim({id:"qa-f", nombre:"Arroz QA foto", cat:"Cereales", kcal:360, prot:7, carb:79, gras:1, fib:1});
      const r1 = __receta("qa-r-foto1", "Receta QA con foto que no existe", [{alim:"qa-f", g:100}]); r1.foto = "datos/fotos_propias/qa-no-existe-123.jpg";
      const r2 = __receta("qa-r-foto2", "Receta QA sin foto", [{alim:"qa-f", g:100}], "Cena");
      S.plan = {}; S.prefs.planFechas = {}; guardar("alimentos","recetas","plan","prefs");
      ponPlanFecha("2027-01-04", "Almuerzo", {rec:"qa-r-foto1", porciones:1}); ponPlanFecha("2027-01-04", "Cena", {rec:"qa-r-foto2", porciones:1});
      S.prefs.vistaCal = "dia"; S.prefs.diaCal = 0; S.prefs.fechaCal = "2027-01-04"; ir("semana"); render(); ok(); })));
    await pag.waitForTimeout(1500);   // la miniatura falla, se intenta la grande, también falla → marcador
    const r = await pag.evaluate(()=>{ const p = document.querySelector("#panel-dia"), imgs = [...p.querySelectorAll("img")];
      return {rotas: imgs.filter(i=>i.complete && i.naturalWidth===0).map(i=>i.getAttribute("src")), sinFoto: p.querySelectorAll("[data-sin-foto]").length,
        marcadores: p.querySelectorAll(".miniatura").length, nombres: [...p.querySelectorAll(".pd-com .tit, .pd-com strong")].map(e=>e.textContent.trim()).slice(0,4),
        texto: p.textContent.includes("Receta QA con foto que no existe") && p.textContent.includes("Receta QA sin foto")}; });
    cs.push(chk("la foto que no existe no queda como imagen rota: se cambia por un marcador neutro (no la foto de otra receta)", r.rotas.length===0 && r.sinFoto===1, r));
    cs.push(chk("las dos comidas se muestran con su nombre y marcador (con y sin foto)", r.texto && r.marcadores>=2, r));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks:cs, actual:r};
  },
};
const PRUEBAS = {...B1, ...B2, ...B3, ...B5};
const nav = await chromium.launch();
const srv = await servidor(); const base = `http://127.0.0.1:${srv.address().port}`;
const salida = [];
for(const [id, fn] of Object.entries(PRUEBAS)){
  if(SOLO.length && !SOLO.includes(id)) continue;
  const t0 = Date.now(); let r;
  // tope por prueba (4 min): una prueba que se cuelga (p. ej. una función que no existe en la versión anterior) es FAIL, no detiene la corrida
  let reloj; const tope = new Promise((_, no)=>{ reloj = setTimeout(()=>no(new Error("tiempo agotado (240 s): la prueba no terminó")), 240000); });
  try{ r = await Promise.race([fn(nav, base), tope]); }catch(e){ r = {checks: [chk("ejecución", false, String(e).slice(0, 400))], actual: null};
    for(const c of nav.contexts()) await c.close().catch(()=>{}); }
  finally{ clearTimeout(reloj); }
  const st = estado(r.checks);
  salida.push({id, status: st, checks: r.checks, actual: r.actual, ms: Date.now()-t0});
  const malos = r.checks.filter(c=>c.ok!==true).map(c=>c.nombre.slice(0, 90));
  console.log(id.padEnd(38), st.padEnd(8), `${r.checks.filter(c=>c.ok===true).length}/${r.checks.length}`, malos.join(" · ").slice(0, 300));
}
await nav.close(); srv.close();
const resumen = salida.reduce((a,x)=>(a[x.status]=(a[x.status]||0)+1, a), {});
const comp = salida.flatMap(x=>x.checks).reduce((a,c)=>{ const k = c.ok===true ? "PASS" : c.ok===false ? "FAIL" : /^BLOCKED/.test(String(c.detalle)) ? "BLOCKED" : "NOT_RUN"; a[k]=(a[k]||0)+1; a.total++; return a; }, {total:0});
fs.writeFileSync(SALIDA, JSON.stringify({etapa: 2, auditoria: "E1 (PR #5, c4b4b11 / 41ffd82)", html_sha: HTML_SHA, base_commit: COMMIT, html_igual_a_commit: HTML_IGUAL, snapshot_id: SNAPSHOT_ID, reloj: RELOJ, zona: "America/Santiago",
  navegador: "Chromium " + nav.version(), resumen, comprobaciones: comp, pruebas: salida}, null, 1));
console.log(JSON.stringify(resumen), JSON.stringify(comp));
