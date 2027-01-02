// QA fase 3 · 4.ª ronda: pruebas NEGATIVAS reproducibles de la tercera auditoría independiente del PR #4 (bloques B1–B7).
// Grupos FIN-R4 (finanzas), NUT-R4 (suficiencia), HOG-R4 (hogar), SYNC-R4 (sincronización), INV-R4 (inventario y granel),
// CAL-R4 (presupuesto y fechas) y A11Y-R4 (accesibilidad). Chromium + Playwright, servidor local, navegador limpio por
// grupo, reloj fijo (lunes 2027-01-04 10:00, America/Santiago), datos SINTÉTICOS. Cada valor esperado se calcula AQUÍ a
// mano (no con la función que se prueba). Estados: PASS / FAIL / BLOCKED / NOT_RUN (ok === null = no ejecutable aquí).
// Uso: node qa/fase3/ronda4.mjs [--solo=FIN-R4,...] [--app=carpeta] [--salida=qa/fase3/resultado_ronda4.json]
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
// --app=carpeta: sirve OTRA copia de app/ (la versión 90fedc5, para la evidencia «antes»); por defecto, la del repositorio
const APP = (a=>a ? path.resolve(a) : path.join(RAIZ, "app"))((process.argv.find(x=>x.startsWith("--app="))||"").slice(6));
const arg = k => (process.argv.find(a=>a.startsWith(`--${k}=`))||"").slice(k.length+3);
const SALIDA = path.resolve(RAIZ, arg("salida") || "qa/fase3/resultado_ronda4.json");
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
  /* 14.ª ronda (R13-AUD A.3): «qa-k» se llamaba «Producto QA con precio» y era «simple» solo por su referencia inventada fdc:qa-k; el prefijo ya no prueba la composición. Ahora su nombre dice qué es (un alimento básico). */
  __alim({id:"qa-k", ref:"fdc:qa-k", nombre:"Arroz blanco QA", cat:"Cereales", kcal:360, prot:12, carb:70, gras:2, fib:3}); __precio("qa-k", 20000, 1);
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
let DB_UNICA = null;   // una base para toda la corrida (el worker crea sus tablas una vez por proceso); cada prueba usa su propio código
function d1Memoria(){ return DB_UNICA || (DB_UNICA = d1Nueva()); }
function d1Nueva(){
  const sql = new DatabaseSync(":memory:");
  const stmt = (q, args = []) => ({ bind: (...a) => stmt(q, a), all: async () => ({ results: sql.prepare(q).all(...args) }),
    first: async () => sql.prepare(q).get(...args) ?? null, run: async () => { sql.prepare(q).run(...args); return { success: true }; }, _run(){ sql.prepare(q).run(...args); } });
  return { prepare: q => stmt(q), batch: async l => { sql.exec("BEGIN"); try { l.forEach(x => x._run()); sql.exec("COMMIT"); } catch (e) { sql.exec("ROLLBACK"); throw e; } return []; } };
}
// red: "ok" = servidor de prueba; "caida" = sin conexión (la petición falla como en un corte real)
async function conServidorSync(ctx, DB, red = {estado:"ok"}){
  await ctx.route(/\/api\/(sync|estado)/, async route=>{ const rq = route.request();
    if(red.estado==="caida" || (red.estado==="sinEscritura" && rq.method()!=="GET")) return route.abort("internetdisconnected");
    try{ const r = await apiWorker(new Request(rq.url(), {method: rq.method(), headers: rq.headers(), body: ["GET","HEAD"].includes(rq.method()) ? undefined : rq.postData()}), {DB});
      await route.fulfill({status: r.status, headers: {"content-type":"application/json"}, body: await r.text()}); }
    catch(e){ try{ await route.fulfill({status: 500, headers: {"content-type":"application/json"}, body: JSON.stringify({error: "servidor de prueba: "+String(e.message||e)})}); }catch(_){} } });
  return red;
}
const chk = (nombre, ok, detalle) => ({nombre, ok: ok===null ? null : !!ok, detalle: detalle===undefined ? null : detalle});
const estado = cs => cs.some(c=>c.ok===false) ? "FAIL" : cs.some(c=>c.ok===null && /^BLOCKED/.test(String(c.detalle))) ? "BLOCKED" : cs.some(c=>c.ok===null) ? "NOT_RUN" : "PASS";
const TRES = ["inicio","semana","compras","presupuesto"];


const nuevoCod = () => [...crypto.randomBytes(20)].map(x=>"23456789ABCDEFGHJKLMNPQRSTUVWXYZ"[x%32]).join("").match(/.{5}/g).join("-");
const sync = p => p.evaluate(async ()=>{ try{ const r = await sincroniza(); return {ok:true, bajadas:r.bajadas, subidas:r.subidas}; }catch(e){ return {ok:false, error:String(e.message||e)}; } });
const espera = ms => new Promise(ok=>setTimeout(ok, ms));
// la persona cierra un aviso con su botón «Entendido» (si hay uno); devuelve su texto
const cierraAviso = async pag => { if(!(await pag.locator("#av-ok").count())) return null; const t = await pag.evaluate(()=>document.querySelector("#modal").textContent.replace(/\s+/g," ").trim().slice(0,200)); await clic(pag, "#av-ok"); await pag.waitForTimeout(40); return t; };
// clic REAL (Playwright: visible, estable, no tapado); si falla, el error dice qué había en ese lugar
const clic = async (pag, sel) => { try{ await pag.click(sel, {timeout:5000}); }catch(e){
  const d = await pag.evaluate(s=>{ const b = document.querySelector(s); if(!b) return {existe:false}; const r = b.getBoundingClientRect(), x = r.left + r.width/2, y = r.top + r.height/2, t = document.elementFromPoint(x, y);
    return {existe:true, rect:[Math.round(r.top), Math.round(r.left), Math.round(r.width), Math.round(r.height)], encima: t ? (t.id || t.className || t.tagName) : null, alto: innerHeight,
      encimaHtml: t ? t.outerHTML.slice(0,160) : null, modal: (document.querySelector("#modal")||{}).textContent ? document.querySelector("#modal").textContent.replace(/\s+/g," ").trim().slice(0,160) : null}; }, sel).catch(()=>null);
  throw new Error(`clic en ${sel} falló: ${JSON.stringify(d)} · ${String(e.message).split("\n")[0]}`); } };
// estado del modal de alternativas (menú de menor costo) como lo ve la persona
const menuBarato = pag => pag.evaluate(()=>new Promise(ok=>{ modalMenuBarato(); let t = 0; const iv = setInterval(()=>{ const e = document.querySelector("#modal [data-mb-estado]");
  if(e || ++t > 150){ clearInterval(iv); const p = e && e.querySelector("[data-estado-alt]"); const r = e ? {estado: e.dataset.mbEstado, compra: Number(e.dataset.mbCompra), exceso: p ? Number(p.dataset.altExceso) : null} : null; cierraModal(); ok(r); } }, 100); }));

const PRUEBAS = {
  // ───────────── B2 · FIN-R4: motor financiero de las alternativas, compromisos con id y pagos anulados ─────────────
  async "FIN-R4"(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = [], act = {};
    // semana sintética: 7 almuerzos × 140 g de un producto a $8.000 el kg → 1 envase = $8.000 por comprar
    act.base = await pag.evaluate(()=>{ __semana20(); __precio("qa-k", 8000, 1); S.prefs.presupuesto = 40000; __fixture("PASS");
      registraGasto({fecha:"2027-01-04", tienda:"QA", monto:30000, origen:"manual", ref:"qa-r4-pago-30"}); guardar("alimentos","precios","recetas","plan","prefs","compras");
      COMPRA_MEMO = null; SUBVISTA = null; ir("compras"); render(); const f = finanzasSemana(); return {pendiente: f.pendiente, pagado: f.pagado}; });
    cs.push(chk("preparación: pagado 30.000 y compra pendiente 8.000 (1 kg × $8.000)", act.base.pagado===30000 && act.base.pendiente===8000, act.base));
    // la persona marca el producto como comprado en la lista (clic real) sin anotar el pago → compromiso sin pago de 8.000
    await clic(pag, '#vista [data-marca="qa-k"]'); await pag.waitForTimeout(100);
    act.marcado = await pag.evaluate(()=>{ COMPRA_MEMO = null; const f = finanzasSemana();
      return {pagado:f.pagado, pendiente:f.pendiente, marcadoSinPago:f.marcadoSinPago, comprometido:f.comprometido, compromisos: JSON.parse(JSON.stringify((S.compras||{}).compromisos||[]))}; });
    const M = act.marcado, c0 = (M.compromisos||[])[0];
    cs.push(chk("marcar crea UN compromiso con id permanente, monto 8.000 y la fecha real de la compra (2027-01-04)",
      M.compromisos.length===1 && /^cm-/.test(c0.id) && c0.monto===8000 && c0.fecha==="2027-01-04" && !c0.pago, M.compromisos));
    cs.push(chk("tras marcar: pagado 30.000 + compromiso 8.000 = 38.000; pendiente 0 (sin doble conteo)", M.pagado===30000 && M.pendiente===0 && M.marcadoSinPago===8000 && M.comprometido===38000, M));
    // PRUEBA OBLIGATORIA: máximo 40.000, pagado 30.000, compromiso sin pago 8.000, alternativa 5.000 → exceso 3.000
    const esperado = 30000 + 8000 + 5000 - 40000;
    act.oblig = await pag.evaluate(()=>{ const f = F3.finanzasAlternativa(finanzasSemana(), 5000, 0), e = estadoAlternativa({menuBarato:true, kcalDia:2400, protDia:120}, 5000, 0);
      return {fin: {estado: f.estado, excesoMin: f.excesoMin, saldo: f.saldo}, estado: e.estado, aprobado: e.aprobado, exceso: e.finanzas && e.finanzas.excesoMin}; });
    cs.push(chk(`OBLIGATORIA: 40.000 / pagado 30.000 / compromiso 8.000 / alternativa 5.000 → exceso ${esperado} (calculado aquí)`,
      act.oblig.fin.estado==="excede" && act.oblig.fin.excesoMin===esperado && act.oblig.fin.saldo===-esperado, act.oblig.fin));
    cs.push(chk("OBLIGATORIA: la alternativa NUNCA es factible (estado «fuera de presupuesto», no aprobada)", act.oblig.estado==="fuera_presupuesto" && act.oblig.aprobado===false && act.oblig.exceso===esperado, act.oblig));
    act.mb = await menuBarato(pag);
    if(!act.mb) cs.push(chk("menú de menor costo (pantalla): suma pagos + compromisos + su compra", null, "NOT_RUN: el menú no cargó con el snapshot local"));
    else { const e = act.mb.compra + 30000 + 8000 - 40000;
      cs.push(chk("menú de menor costo (pantalla): pagado 30.000 + compromiso 8.000 + su compra frente a 40.000; exceso fila a fila", e > 0 ? act.mb.estado==="fuera_presupuesto" && act.mb.exceso===e : act.mb.estado!=="apto" || e<=0, {...act.mb, excesoCalculado:e})); }
    // las pantallas muestran las mismas cifras (un solo motor)
    act.pant = await pag.evaluate(()=>{ const x = __pantallas(); return {semana: x.semana.fin, compras: x.compras.fin}; });
    cs.push(chk("Mi semana y Compras: mismas cifras (pagado 30.000; compromisos dentro de lo comprometido)", ["semana","compras"].every(v=>act.pant[v] && act.pant[v].pagado===30000) && JSON.stringify(act.pant.semana)===JSON.stringify(act.pant.compras), act.pant));
    // precio desconocido de lo marcado: nunca 0
    act.sinPrecio = await pag.evaluate(()=>{ __alim({id:"qa-np", nombre:"Producto QA sin precio", cat:"Verduras", kcal:20, prot:1, carb:4, gras:0});
      __receta("qa-rnp", "Plato QA sin precio", [{alim:"qa-np", g:100}]); S.plan["0|Once"] = {rec:"qa-rnp", porciones:1}; S.prefs.franjas = ["Almuerzo","Once"];
      guardar("alimentos","recetas","plan","prefs"); COMPRA_MEMO = null; SUBVISTA = null; ir("compras"); render(); return !!document.querySelector('#vista [data-marca="qa-np"]'); });
    if(act.sinPrecio){ await clic(pag, '#vista [data-marca="qa-np"]'); await pag.waitForTimeout(100); }
    act.sinPrecio2 = await pag.evaluate(()=>{ COMPRA_MEMO = null; const f = finanzasSemana(), c = ((S.compras||{}).compromisos||[]).find(x=>x.alim==="qa-np");
      return {boton: true, monto: c ? c.monto : "sin compromiso", desconocidos: f.compromisosDesconocidos, estado: f.estado, exacto: f.exacto}; });
    cs.push(chk("marcar un producto SIN precio: compromiso con monto null (no $0), cuenta como desconocido y el estado no es «dentro»",
      act.sinPrecio && act.sinPrecio2.monto===null && act.sinPrecio2.desconocidos>=1 && act.sinPrecio2.estado!=="dentro" && act.sinPrecio2.exacto===false, act.sinPrecio2));
    // pago anulado: el compromiso vuelve a contar y queda «por revisar»
    await cierraAviso(pag);
    await pag.evaluate(()=>{ S.plan = {}; for(let d=0; d<7; d++) S.plan[d+"|Almuerzo"] = {rec:"qa-rk", porciones:1}; S.prefs.franjas = ["Almuerzo"];
      S.compras = {marcados:[], quitados:[]}; S.despensa = []; S.prefs.gastos = []; S.prefs.presupuesto = 100000; guardar("plan","prefs","compras","despensa"); COMPRA_MEMO = null; SUBVISTA = null; ir("compras"); render(); });
    // conciliar con clics reales: «Anotar lo que pagué» → monto → Guardar
    await clic(pag, "#vista #concilia-compra"); await pag.fill("#cc-monto", "8.000"); await clic(pag, "#cc-ok"); await pag.waitForTimeout(80); act.avisoConcilia = await cierraAviso(pag);
    act.anula = await pag.evaluate(async ()=>{ COMPRA_MEMO = null;
      const g = gastos().find(x=>x.origen==="compra"), f1 = finanzasSemana(), c = ((S.compras||{}).compromisos||[]).find(x=>x.alim==="qa-k");
      const antes = {pagado: f1.pagado, marcadoSinPago: f1.marcadoSinPago, pago: c && c.pago, ref: g && g.ref};
      anulaGasto(g.id, true); COMPRA_MEMO = null; const f2 = finanzasSemana();
      const despues = {pagado: f2.pagado, marcadoSinPago: f2.marcadoSinPago, revision: f2.compromisosRevision, estado: f2.estado};
      anulaGasto(g.id, false); COMPRA_MEMO = null; const f3 = finanzasSemana();
      return {boton:true, antes, despues, restaurado: {pagado: f3.pagado, marcadoSinPago: f3.marcadoSinPago, revision: f3.compromisosRevision}}; });
    const A = act.anula;
    cs.push(chk("conciliar 8.000: el compromiso queda vinculado a SU pago (compra|token); pagado 8.000 y sin compromiso abierto", A.boton && A.antes.pagado===8000 && A.antes.marcadoSinPago===0 && A.antes.pago===A.antes.ref && /^compra\|cc-/.test(A.antes.ref||""), A.antes));
    cs.push(chk("anular ese pago: pagado 0, el compromiso vuelve a contar 8.000 y queda «por revisar» (estado no «dentro»)", A.boton && A.despues.pagado===0 && A.despues.marcadoSinPago===8000 && A.despues.revision===1 && A.despues.estado!=="dentro", A.despues));
    cs.push(chk("restaurar el pago: vuelve a pagado 8.000 y el compromiso se cierra", A.boton && A.restaurado.pagado===8000 && A.restaurado.marcadoSinPago===0 && A.restaurado.revision===0, A.restaurado));
    // compras repetidas legítimas: dos ventanas distintas = dos compras; la misma ventana enviada dos veces = una
    act.repite = await pag.evaluate(()=>{ const n0 = gastos().length;
      const a = conciliaCompra({monto:3000, fecha:"2027-01-05", tienda:"", pendientes:[{id:"qa-k", g:500}], cotizado:3000, cotizadoExacto:true, token:"cc-qa-1"});
      const b = conciliaCompra({monto:3000, fecha:"2027-01-05", tienda:"", pendientes:[{id:"qa-k", g:500}], cotizado:3000, cotizadoExacto:true, token:"cc-qa-2"});
      const c = conciliaCompra({monto:3000, fecha:"2027-01-05", tienda:"", pendientes:[{id:"qa-k", g:500}], cotizado:3000, cotizadoExacto:true, token:"cc-qa-2"});
      return {a: a.ok, b: b.ok, c: c.ok, nuevos: gastos().length - n0}; });
    cs.push(chk("la misma compra comprada otra vez (otra ventana) se anota; el doble envío de la MISMA ventana se rechaza", act.repite.a===true && act.repite.b===true && act.repite.c===false && act.repite.nuevos===2, act.repite));
    // desmarcar anula el compromiso abierto (no queda contando)
    act.desmarca = await pag.evaluate(()=>{ S.compras = {marcados:[], quitados:[]}; S.despensa = []; S.prefs.gastos = []; guardar("compras","prefs","despensa"); COMPRA_MEMO = null; SUBVISTA = null; ir("compras"); render(); return true; });
    await clic(pag, '#vista [data-marca="qa-k"]'); await pag.waitForTimeout(80); await clic(pag, '#vista [data-marca="qa-k"]'); await pag.waitForTimeout(80);
    act.desmarca = await pag.evaluate(()=>{ COMPRA_MEMO = null; const f = finanzasSemana(); return {marcadoSinPago: f.marcadoSinPago, abiertos: ((S.compras||{}).compromisos||[]).filter(c=>!c.anulado).length, pendiente: f.pendiente}; });
    cs.push(chk("marcar y desmarcar: el compromiso se anula (0 abiertos), vuelve a pendiente 8.000", act.desmarca.abiertos===0 && act.desmarca.marcadoSinPago===0 && act.desmarca.pendiente===8000, act.desmarca));
    await recarga(pag);
    act.recarga = await pag.evaluate(()=>({compromisos: ((S.compras||{}).compromisos||[]).map(c=>c.id+"|"+(c.anulado?"anulado":"abierto"))}));
    cs.push(chk("tras recargar: los compromisos conservan id y estado", act.recarga.compromisos.length>=1 && act.recarga.compromisos.every(x=>/^cm-/.test(x)), act.recarga));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks: cs, actual: act};
  },

  // ───────────── B5 · NUT-R4: comidas obligatorias desde el plan ACTUAL y alternativas con las mismas revisiones ─────────────
  async "NUT-R4"(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = [], act = {};
    act.protocolo = await pag.evaluate(()=>PROTOCOLO_NUTRICIONAL===null);
    cs.push(chk("PROTOCOLO_NUTRICIONAL sigue en null (sin protocolo clínico, nada se declara «adecuado»)", act.protocolo===true, act.protocolo));
    act.sinProt = await pag.evaluate(()=>{ __semana20(); S.prefs.presupuesto = 100000; guardar("alimentos","precios","recetas","plan","prefs"); revalidaPlan("prueba"); const x = __pantallas(); return ["inicio","semana","compras","presupuesto"].map(v=>x[v].estado); });
    cs.push(chk("sin protocolo: ninguna pantalla dice «apto»", act.sinProt.every(e=>e!=="apto"), act.sinProt));
    // control: semana completa (almuerzo + once los 7 días) con el fixture PASS → apto
    act.control = await pag.evaluate(()=>{ __receta("qa-ro", "Once QA", [{alim:"qa-k", g:80}], "Once"); S.prefs.franjas = ["Almuerzo","Once"];
      for(let d=0; d<7; d++) S.plan[d+"|Once"] = {rec:"qa-ro", porciones:1}; __fixture("PASS"); guardar("recetas","plan","prefs"); revalidaPlan("prueba"); COMPRA_MEMO = null;
      const x = __pantallas(); return ["inicio","semana","compras","presupuesto"].map(v=>x[v].estado); });
    cs.push(chk("control: semana completa con fixture PASS y dentro del presupuesto → «apto»", act.control.every(e=>e==="apto"), act.control));
    // la persona QUITA una comida (miércoles · Once) desde la interfaz, el almuerzo del mismo día se mantiene
    await pag.evaluate(()=>{ SUBVISTA = null; ir("semana"); render(); modalSlot(2, "Once"); });
    await clic(pag, "#sl-quitar"); await pag.waitForTimeout(80);
    act.quita = await pag.evaluate(()=>{ const x = __pantallas(), r = resumenVivo(S.prefs.ultimoPlan);
      return {estados: ["inicio","semana","compras","presupuesto"].map(v=>x[v].estado), almuerzo: !!S.plan["2|Almuerzo"], once: !!S.plan["2|Once"], espacios: r.espaciosSinPlan, texto: x.semana.texto}; });
    cs.push(chk("quitar 1 comida: cuenta 1 comida obligatoria sin plan (desde el plan actual, no la lista de cuando se armó)", act.quita.espacios===1 && act.quita.almuerzo && !act.quita.once, act.quita));
    cs.push(chk("quitar 1 comida: ninguna pantalla dice «apto»; todas «incompleto»", act.quita.estados.every(e=>e==="incompleto"), act.quita.estados));
    await recarga(pag);
    act.recarga = await pag.evaluate(()=>{ __fixture("PASS"); const x = __pantallas(); return ["inicio","semana","compras","presupuesto"].map(v=>x[v].estado); });
    cs.push(chk("tras recargar: sigue «incompleto»", act.recarga.every(e=>e==="incompleto"), act.recarga));
    // sin protocolo y con una comida faltante: tampoco «no confirmado» a secas, se dice que está incompleto
    act.sinProtFalta = await pag.evaluate(()=>{ __fixture(null); const x = __pantallas(); return ["inicio","semana","compras","presupuesto"].map(v=>x[v].estado); });
    cs.push(chk("sin protocolo y con una comida faltante: «incompleto» (no se aprueba ni se esconde)", act.sinProtFalta.every(e=>e==="incompleto"), act.sinProtFalta));
    // Entrada y postre «a veces»: solo lunes, miércoles y viernes son obligatorios
    act.aveces = await pag.evaluate(()=>{ __fixture("PASS"); __receta("qa-re", "Sopa QA", [{alim:"qa-k", g:40}], "Entrada"); S.plan["2|Once"] = {rec:"qa-ro", porciones:1};
      S.prefs.franjas = ["Entrada","Almuerzo","Once"]; S.prefs.sopaFrec = "aveces"; [0,2,4].forEach(d=>S.plan[d+"|Entrada"] = {rec:"qa-re", porciones:1}); guardar("recetas","plan","prefs");
      const a = resumenVivo(S.prefs.ultimoPlan).espaciosSinPlan; delete S.plan["2|Entrada"]; const b = resumenVivo(S.prefs.ultimoPlan).espaciosSinPlan; return {completa: a, sinMiercoles: b}; });
    cs.push(chk("Entrada «a veces»: con lun/mié/vie no falta nada (0); sin la del miércoles falta 1", act.aveces.completa===0 && act.aveces.sinMiercoles===1, act.aveces));
    // alternativas: compra nula, no numérica o infinita → no verificable, nunca apta
    act.nula = await pag.evaluate(()=>[null, undefined, NaN, Infinity].map(c=>{ const e = estadoAlternativa({menuBarato:true, kcalDia:2400, protDia:120}, c, 0); return {c: String(c), estado: e.estado, aprobado: e.aprobado}; }));
    cs.push(chk("alternativa con compra desconocida (null, undefined, NaN, ∞): nunca «apto»", act.nula.every(x=>x.estado!=="apto" && x.aprobado===false), act.nula));
    // alternativa cuyo plan trae una comida incompatible o le falta una comida obligatoria: mismas revisiones que el plan
    act.altPlan = await pag.evaluate(()=>{ S.prefs.franjas = ["Almuerzo","Once"]; delete S.prefs.sopaFrec; S.plan = {}; for(let d=0; d<7; d++){ S.plan[d+"|Almuerzo"] = {rec:"qa-rk", porciones:1}; S.plan[d+"|Once"] = {rec:"qa-ro", porciones:1}; }
      __alim({id:"qa-mani", nombre:"Maní QA tostado", cat:"Frutos secos", kcal:600, prot:25, carb:15, gras:50}); __receta("qa-r-mani", "Ensalada QA con maní", [{alim:"qa-mani", g:30}]);
      S.prefs.alergias = ["maní"]; guardar("alimentos","recetas","plan","prefs");
      const u = {menuBarato:false, kcalDia:2400, protDia:120}, completo = JSON.parse(JSON.stringify(S.plan));
      const conMani = {...completo, "3|Almuerzo": {rec:"qa-r-mani", porciones:1}}, falta = {...completo}; delete falta["5|Once"];
      const e1 = estadoAlternativa(u, 5000, 0, completo), e2 = estadoAlternativa(u, 5000, 0, conMani), e3 = estadoAlternativa(u, 5000, 0, falta);
      return {completo: e1.estado, conMani: e2.estado, falta: e3.estado, planIntacto: JSON.stringify(S.plan)===JSON.stringify(completo)}; });
    cs.push(chk("alternativa completa y compatible con fixture PASS → «apto» (control)", act.altPlan.completo==="apto", act.altPlan));
    cs.push(chk("alternativa con una comida que choca con la alergia (maní) → «incompatible», no «apto»", act.altPlan.conMani==="incompatible", act.altPlan));
    cs.push(chk("alternativa a la que le falta una comida obligatoria → «incompleto»; evaluarla no cambia tu plan", act.altPlan.falta==="incompleto" && act.altPlan.planIntacto, act.altPlan));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks: cs, actual: act};
  },

  // ───────────── B1 · HOG-R4: integrantes desde la interfaz (menor, embarazo, lactancia), tras recargar, en cada entrada al plan ─────────────
  async "HOG-R4"(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = [], act = {}, avisos = [];
    await pag.evaluate(()=>{ __semana20(); S.prefs.presupuesto = 100000; __fixture("PASS");
      __alim({id:"qa-mani", nombre:"Maní QA tostado", cat:"Frutos secos", kcal:600, prot:25, carb:15, gras:50}); __receta("qa-r-mani", "Arroz QA con maní", [{alim:"qa-mani", g:30}, {alim:"qa-k", g:100}]);
      __alim({id:"qa-pollo", ref:"fdc:qa-pollo", nombre:"Pollo QA, pechuga", cat:"Carnes", kcal:165, prot:31, carb:0, gras:4}); __receta("qa-r-pollo", "Pollo QA", [{alim:"qa-pollo", g:150}]);
      guardar("alimentos","precios","recetas","plan","prefs"); SUBVISTA = null; ir("perfil"); render(); });
    const agrega = async (nombre, edad, etapa, alergias) => { await clic(pag, "#vista #miembro-nuevo"); await pag.fill("#mi-nombre", nombre); await pag.fill("#mi-edad", String(edad));
      if(etapa) await pag.selectOption("#mi-etapa", etapa); if(alergias) await pag.fill("#mi-alergias", alergias); await clic(pag, "#mi-guarda"); await pag.waitForTimeout(60);
      if(await pag.locator("#av-ok").count()){ avisos.push(await pag.evaluate(()=>(document.querySelector("#modal")||{}).textContent.replace(/\s+/g," ").trim().slice(0,160))); await clic(pag, "#av-ok"); await pag.waitForTimeout(40); } };
    await agrega("Ana", 8, null, "maní"); await agrega("Carla", 30, "embarazo", null); await agrega("Dani", 28, "lactancia", null);
    await recarga(pag);
    act.hogar = await pag.evaluate(()=>({protegidos: protegidosHogar().map(m=>nombreMiembro(m)).sort(), maniBloqueada: compatibilidad(receta("qa-r-mani")).estricta, motivo: compatibilidad(receta("qa-r-mani")).motivosEstrictos[0]||null}));
    cs.push(chk("integrantes agregados por la interfaz (clic real) y tras recargar: Ana (8), Carla (embarazo) y Dani (lactancia) protegidas", act.hogar.protegidos.join()==="Ana,Carla,Dani", {...act.hogar, avisos}));
    cs.push(chk("la alergia de Ana (maní) bloquea la receta para TODO el hogar y dice de quién es", act.hogar.maniBloqueada===true && /Ana/.test(act.hogar.motivo||""), act.hogar));
    // sustitución desde la interfaz (elegir receta en el espacio y Guardar): la receta con maní NO entra
    // sustitución desde la interfaz: tocar «Cambiar» en el almuerzo del lunes → «Elegir cualquier receta a mano» → receta con maní → Guardar
    await pag.evaluate(()=>{ SUBVISTA = null; ir("semana"); render(); });
    await clic(pag, '#vista [data-slot="0|Almuerzo"]'); await clic(pag, "#modal details summary"); await pag.selectOption("#sl-rec", "qa-r-mani"); await clic(pag, "#sl-guardar"); await pag.waitForTimeout(80);
    act.sustituye = await pag.evaluate(()=>({rec: (S.plan["0|Almuerzo"]||{}).rec, aviso: ((document.querySelector("#modal .aviso-modal")||document.querySelector("#modal")||{}).textContent||"").replace(/\s+/g," ").trim().slice(0,140)}));
    if(await pag.locator("#sl-cancelar").count()) await clic(pag, "#sl-cancelar"); await cierraAviso(pag);
    cs.push(chk("sustituir por la receta con maní desde la interfaz: se rechaza antes de tocar el plan (queda la anterior) y dice por qué", act.sustituye.rec==="qa-rk" && /maní/.test(act.sustituye.aviso) && /Ana/.test(act.sustituye.aviso), act.sustituye));
    // semana guardada con la receta con maní: al usarla no entra esa comida
    await pag.evaluate(()=>{ const plan = {}; for(let d=0; d<7; d++) plan[d+"|Almuerzo"] = {rec: d===3 ? "qa-r-mani" : "qa-r-pollo", porciones:1};
      S.prefs.semanas = [{id:"qa-sem", nombre:"Semana QA guardada", fecha:FECHA, plan, comidas:7, costo:0}]; guardar("prefs"); SUBVISTA = null; ir("semana"); render(); });
    await clic(pag, '#vista [data-sem-usa="qa-sem"]'); await clic(pag, "#cf-si"); await pag.waitForTimeout(80); act.avisoSemana = await cierraAviso(pag);
    act.semana = await pag.evaluate(()=>({d3: (S.plan["3|Almuerzo"]||{}).rec || null, otros: [0,1,2,4,5,6].every(d=>(S.plan[d+"|Almuerzo"]||{}).rec==="qa-r-pollo")}));
    cs.push(chk("usar una semana guardada: la comida con maní no entra; las compatibles sí", act.semana.d3!=="qa-r-mani" && act.semana.otros, act.semana));
    // importar un respaldo con la receta con maní en el plan: se filtra
    await pag.evaluate(()=>{ SUBVISTA = null; ir("perfil"); render(); });
    await pag.setInputFiles("#archivo-import", {name:"respaldo-qa.json", mimeType:"application/json", buffer: Buffer.from(JSON.stringify({datos:{plan:{"0|Almuerzo":{rec:"qa-r-mani", porciones:1}, "1|Almuerzo":{rec:"qa-r-pollo", porciones:1}}}}))});
    await clic(pag, "#cf-si"); await pag.waitForTimeout(150); act.avisoImporta = await cierraAviso(pag);
    act.importa = await pag.evaluate(()=>({d0: (S.plan["0|Almuerzo"]||{}).rec || null, d1: (S.plan["1|Almuerzo"]||{}).rec || null}));
    cs.push(chk("importar respaldo: la comida con maní se quita del plan; la compatible queda", act.importa.d0!=="qa-r-mani" && act.importa.d1==="qa-r-pollo", act.importa));
    // menú de metas de adulto con integrantes protegidos: no se aplica al hogar
    // menú de menor costo (metas de adulto) con integrantes protegidos: «Pasar este menú a mi semana» por la interfaz
    const plan0 = await pag.evaluate(()=>{ cierraModal(); return JSON.stringify(S.plan); });
    await pag.evaluate(()=>modalMenuBarato()); const hayBoton = await pag.waitForSelector("#mb-semana", {timeout:20000}).then(()=>true).catch(()=>false);
    if(!hayBoton) cs.push(chk("menú de menor costo con integrantes protegidos: no se pasa a la semana", null, "NOT_RUN: el menú no cargó con el snapshot local"));
    else { await clic(pag, "#mb-semana"); await pag.waitForTimeout(100); if(await pag.locator("#cf-si").count()){ await clic(pag, "#cf-si"); await pag.waitForTimeout(100); }
      act.menu = await pag.evaluate(p0=>({msg: ((document.querySelector("#mb-sem-res")||document.querySelector("#modal")||{}).textContent||"").replace(/\s+/g," ").trim().slice(0,220), intacto: JSON.stringify(S.plan)===p0}), plan0);
      await pag.evaluate(()=>cierraModal());
      cs.push(chk("menú de menor costo con integrantes protegidos (clic en «Pasar este menú a mi semana»): no se aplica, dice por qué y el plan no cambia", act.menu.intacto && /No cambié tu semana/.test(act.menu.msg), act.menu)); }
    act.menuMani = await pag.evaluate(()=>{ const r = restriccionMenu({id:"qa-mani", nombre:"Maní QA tostado", cat:"Frutos secos"}); return r; });
    cs.push(chk("restricción del menú revisa a TODOS: el maní choca por Ana", typeof act.menuMani==="string" && /Ana/.test(act.menuMani), act.menuMani));
    // porciones: el ajuste a TUS metas no cambia las porciones de los integrantes protegidos
    act.porc = await pag.evaluate(()=>{ const p = porcionesHogar(), q = porcionesProtegidas(); return {p, q, f15: porcionesConAjuste(1.5), f075: porcionesConAjuste(0.75), f1: porcionesConAjuste(1)}; });
    const hog = 1 + 0.6 + 1 + 1, prot = 0.6 + 1 + 1;   // tú + Ana (niña, 0,6) + Carla + Dani; protegidas = 2,6
    /* 5.ª ronda (R4-10): la regla anterior redondeaba TODO a cuartos (y el hogar a medias: 3,6 → 3,5), lo que podía dejar corta
       una porción protegida. Ahora lo protegido va exacto y solo tu parte se redondea hacia arriba (a cuartos). Esta prueba
       es más estricta que la de la 4.ª ronda: además exige el hogar exacto (3,6). */
    const esp = fd => Math.round((prot + Math.ceil((hog-prot)*fd*4 - 1e-9)/4)*100)/100;
    cs.push(chk(`porciones: hogar ${hog} exacto (protegidas ${prot}); con tu ajuste ×1,5 → ${esp(1.5)}, ×0,75 → ${esp(0.75)} (solo tu parte se ajusta y se redondea hacia arriba)`,
      Math.abs(act.porc.p-hog)<1e-9 && Math.abs(act.porc.q-prot)<1e-9 && act.porc.f15===esp(1.5) && act.porc.f075===esp(0.75) && act.porc.f1===esp(1) && act.porc.f075 >= prot + (hog-prot)*0.75 - 1e-9, {...act.porc, esperadoHogar: hog}));
    act.arma = await pag.evaluate(()=>new Promise(ok=>preparaPlanificador(()=>{ const r = conSobras(()=>planificaSemana("equilibrado")); const p = porcionesHogar(), q = porcionesProtegidas();
      const malos = Object.entries(r.plan).filter(([k,s])=>s && s.ajuste && s.ajuste!==1 && !k.endsWith("|Colación") && Math.abs(s.porciones - Math.round((q + Math.ceil((p-q)*s.ajuste*4 - 1e-9)/4)*100)/100) > 1e-9).map(([k,s])=>[k, s.porciones, s.ajuste]);
      const comidas = Object.values(r.plan).filter(Boolean), conAjuste = comidas.filter(s=>s.ajuste && s.ajuste!==1).length;
      const incompat = comidas.filter(s=>receta(s.rec) && compatibilidad(receta(s.rec)).estricta).length; ok({n: comidas.length, conAjuste, malos, incompat}); })));
    cs.push(chk("planificador con integrantes: ninguna comida incompatible y las porciones ajustadas dejan fija la parte protegida", act.arma.n>0 && act.arma.incompat===0 && act.arma.malos.length===0, act.arma));
    // informe exportado: dice lo mismo que la pantalla (una comida que no cumple se marca y no se compra)
    act.informe = await pag.evaluate(()=>{ S.plan["4|Almuerzo"] = {rec:"qa-r-mani", porciones:1};   // dato antiguo (p. ej. de otro equipo)
      const sem = DIAS.map((_,d)=>diaDS(d)), t = textoDiarioSemanal(sem[4], sem, metas(), null);   // lo que copia el botón «Copiar» del Diario/Semanal
      // auditoría 7 (R19-AUD-20, requisito nuevo del propietario): el texto que se comparte NO lleva el nombre del integrante ni su
      // alergia. Antes esta verificación exigía «Ana» en el texto; ahora exige lo contrario (la marca «NO CUMPLE» se mantiene).
      return {noCumple: /NO CUMPLE/.test(t), sinNombre: !/\bAna\b/.test(t) && !/contiene man[ií]/i.test(t), aviso: /no es una evaluación nutricional profesional/.test(t), texto: t.slice(0, 600)}; });
    cs.push(chk("informe exportado: marca «NO CUMPLE» SIN el nombre del integrante ni su alergia (auditoría 7, R19-AUD-20; antes exigía «Ana») y aclara que no es una evaluación profesional", act.informe.noCumple && act.informe.sinNombre && act.informe.aviso, act.informe));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks: cs, actual: act};
  },

  // ───────────── B3 · SYNC-R4: combinación determinista, correcciones de una boleta, relojes distintos, sin conexión ─────────────
  async "SYNC-R4"(nav, base){
    const cs = [], act = {};
    // (1) combinaDinero puro: el resultado NO depende de cuál equipo es local o remoto
    { const {ctx, pag, errores} = await abre(nav, base);
      act.puro = await pag.evaluate(()=>{ const g = (id, ref, monto, corr) => ({id, ref, monto, fecha:"2027-01-04", historial: [{tipo:"pago", t:1}].concat(Array.from({length:corr}, (_,i)=>({tipo:"corrección", t:2+i})))});
        const A = {gastos:[g("g-a1","boleta|X",10000,0), g("g-a2","boleta|Y",5000,0)], gastosBorrados:[{id:"g-z", t:5}]};
        const B = {gastos:[g("g-b1","boleta|X",12000,1), g("g-b2","manual|Z",3000,0), {...g("g-a2","boleta|Y",5000,0), historial:[{tipo:"pago",t:1},{tipo:"nota",t:9}]}], gastosBorrados:[]};
        const norm = p => JSON.stringify({g: (p.gastos||[]).map(x=>[x.id, x.monto, (x.historial||[]).length]), b: (p.gastosBorrados||[]).map(x=>x.id||x)});
        const ab = combinaDinero(JSON.parse(JSON.stringify(A)), JSON.parse(JSON.stringify(B))), ba = combinaDinero(JSON.parse(JSON.stringify(B)), JSON.parse(JSON.stringify(A)));
        // empate: misma boleta, mismas correcciones, distinto monto → se marca «por revisar» (no se elige en silencio)
        const C = {gastos:[g("g-c1","boleta|W",7000,0)]}, D = {gastos:[g("g-d1","boleta|W",7500,0)]}, cd = combinaDinero(C, D), dc = combinaDinero(D, C);
        return {ab: norm(ab), ba: norm(ba), x: ab.gastos.filter(x=>x.ref==="boleta|X").map(x=>x.id+":"+x.monto), y: ab.gastos.filter(x=>x.ref==="boleta|Y").map(x=>(x.historial||[]).length),
          empate: {cd: norm(cd), dc: norm(dc), revisar: !!(cd.gastos[0]||{}).revisarSync}}; });
      cs.push(chk("combinaDinero(A,B) = combinaDinero(B,A): mismo resultado sin importar el orden de los equipos", act.puro.ab===act.puro.ba, act.puro));
      cs.push(chk("misma boleta con ids distintos: queda UNA, la corregida (g-b1 $12.000); mismo id: gana la versión con más historial", act.puro.x.join()==="g-b1:12000" && act.puro.y.join()==="2", act.puro));
      cs.push(chk("misma boleta, mismas correcciones y distinto monto: resultado igual en ambos órdenes y queda «por revisar»", act.puro.empate.cd===act.puro.empate.dc && act.puro.empate.revisar, act.puro.empate));
      await ctx.close(); if(errores.length) cs.push(chk("sin errores de página (puro)", false, errores.slice(0,3)));
    }
    // (2) dos equipos con el servidor REAL del repositorio (worker/index.js sobre SQLite en memoria; no es el D1 de Cloudflare)
    const escenario = async (nombre, relojA, relojB, primero) => {
      const DB = d1Memoria(), codigo = nuevoCod();
      const A = await abre(nav, base, {reloj: relojA}), B = await abre(nav, base, {reloj: relojB});
      const redA = await conServidorSync(A.ctx, DB), redB = await conServidorSync(B.ctx, DB);
      await A.pag.evaluate(c=>{ S.prefs.gastos = []; S.registro = []; S.despensa = []; S.plan = {}; guardar("prefs","registro","despensa","plan"); SYNC = {codigo:c}; SYNC_GEN++; guardaSync(); }, codigo);
      const s0 = await sync(A.pag);
      await B.pag.evaluate(c=>{ SYNC = {codigo:c, inicial:true}; SYNC_GEN++; guardaSync(); }, codigo);
      const s1 = await sync(B.pag);
      // cambios SIMULTÁNEOS en ambos equipos, en secciones y registros distintos, más la misma boleta anotada en los dos
      await A.pag.evaluate(()=>{ S.prefs.alergias = ["maní"]; S.perfil.peso = 81; (S.despensa = S.despensa||[]).push({id:"lot-A", alim:"qa-a", nombre:"Lote A", cantidad:500, unidad:"g", verificado:true});
        S.plan["0|Almuerzo"] = {rec:"rec-A", porciones:1}; (S.prefs.gastos = S.prefs.gastos||[]).push({id:"g-A", ref:"boleta|QA|1", monto:10000, fecha:"2027-01-04", historial:[{tipo:"pago", t:Date.now()}]});
        guardar("prefs","perfil","despensa","plan"); });
      await B.pag.evaluate(()=>{ S.prefs.presMeses = {...(S.prefs.presMeses||{}), "2027-01": {monto:150000, reserva:10}}; S.perfil.estatura = 168; (S.despensa = S.despensa||[]).push({id:"lot-B", alim:"qa-b", nombre:"Lote B", cantidad:300, unidad:"g", verificado:true});
        S.plan["1|Almuerzo"] = {rec:"rec-B", porciones:1}; (S.prefs.gastos = S.prefs.gastos||[]).push({id:"g-B", ref:"boleta|QA|1", monto:12000, fecha:"2027-01-04", historial:[{tipo:"pago", t:Date.now()}, {tipo:"corrección", t:Date.now()+1}]});
        S.prefs.gastos.push({id:"g-B2", ref:"manual|QA|2", monto:3000, fecha:"2027-01-05", historial:[{tipo:"pago", t:Date.now()}]}); guardar("prefs","perfil","despensa","plan"); });
      await espera(400);
      const orden = primero==="A" ? [A, B, A, B] : [B, A, B, A], ss = [];
      for(const e of orden) ss.push(await sync(e.pag));
      const foto = p => p.evaluate(()=>({alergias: S.prefs.alergias, peso: S.perfil.peso, estatura: S.perfil.estatura, pres: (S.prefs.presMeses||{})["2027-01"] ? S.prefs.presMeses["2027-01"].monto : null,
        lotes: (S.despensa||[]).map(x=>x.id).sort(), plan: Object.keys(S.plan).sort().map(k=>k+"="+S.plan[k].rec), gastos: gastos().filter(g=>!g.anulado).map(g=>g.id+":"+g.monto).sort()}));
      const fa = await foto(A.pag), fb = await foto(B.pag);
      // sin conexión: B cambia algo, la sincronización falla (no se pierde nada), vuelve la red y el evento «online» lo envía
      redB.estado = "caida";
      await B.pag.evaluate(()=>{ S.prefs.disgustos = ["cilantro"]; (S.despensa = S.despensa||[]).push({id:"lot-B2", alim:"qa-b", nombre:"Lote B2", cantidad:100, unidad:"g", verificado:true}); guardar("prefs","despensa"); });
      await espera(400); const sc = await sync(B.pag);
      const pendiente = await B.pag.evaluate(()=>Object.keys(SYNC.sucio||{}).sort());
      redB.estado = "ok"; await B.pag.evaluate(()=>window.dispatchEvent(new Event("online"))); await espera(2500);
      // corte a mitad: A lee pero no puede escribir; luego se recupera
      redA.estado = "sinEscritura"; await A.pag.evaluate(()=>{ S.perfil.edad = 33; guardar("perfil"); }); await espera(400); const sm = await sync(A.pag);
      redA.estado = "ok"; const sr = await sync(A.pag); await sync(B.pag); await sync(A.pag);
      const fa2 = await foto(A.pag), fb2 = await foto(B.pag), extra = await A.pag.evaluate(()=>({disgustos: S.prefs.disgustos, edad: S.perfil.edad}));
      const extraB = await B.pag.evaluate(()=>({disgustos: S.prefs.disgustos, edad: S.perfil.edad}));
      const err = A.errores.concat(B.errores); await A.ctx.close(); await B.ctx.close();
      return {nombre, inicio:[s0.ok, s1.ok], ss: ss.map(x=>x.ok), fa, fb, sinRed: {ok: sc.ok, pendiente}, corte: {ok: sm.ok, luego: sr.ok}, fa2, fb2, extra, extraB, err};
    };
    const esperado = {alergias:["maní"], peso:81, estatura:168, pres:150000, lotes:["lot-A","lot-B"], plan:["0|Almuerzo=rec-A","1|Almuerzo=rec-B"], gastos:["g-B2:3000","g-B:12000"]};
    for(const [nom, ra, rb, pr] of [["relojes iguales, A primero", RELOJ, RELOJ, "A"], ["relojes iguales, B primero", RELOJ, RELOJ, "B"],
        ["A adelantado 3 días", "2027-01-07T10:00:00-03:00", RELOJ, "A"], ["A atrasado 3 días", "2027-01-01T10:00:00-03:00", RELOJ, "B"]]){
      let r; try{ r = await escenario(nom, ra, rb, pr); }catch(e){ cs.push(chk(`${nom}: ejecución`, false, String(e).slice(0, 600))); for(const c of nav.contexts()) await c.close().catch(()=>{}); continue; }
      act[nom] = r;
      const igual = x => JSON.stringify(x)===JSON.stringify(esperado);
      cs.push(chk(`${nom}: ambos equipos conservan alergias, perfil (peso de A y estatura de B), presupuesto, los 2 lotes, las 2 comidas y los gastos; la boleta duplicada queda una (la corregida)`,
        r.inicio.every(Boolean) && r.ss.every(Boolean) && igual(r.fa) && igual(r.fb), {A: r.fa, B: r.fb, ss: r.ss, err: r.err.slice(0,2)}));
      cs.push(chk(`${nom}: sin conexión la sincronización falla sin perder nada (queda pendiente); al volver la red se envía sola y llega al otro equipo`,
        r.sinRed.ok===false && r.sinRed.pendiente.length>0 && r.fa2.lotes.includes("lot-B2") && JSON.stringify(r.extra.disgustos)==='["cilantro"]', {sinRed: r.sinRed, lotesA: r.fa2.lotes, disgustosA: r.extra.disgustos}));
      cs.push(chk(`${nom}: corte a mitad (lee pero no escribe) y reconexión: los dos equipos terminan iguales`, r.corte.ok===false && r.corte.luego===true && JSON.stringify(r.fa2)===JSON.stringify(r.fb2) && r.extra.edad===33 && r.extraB.edad===33, {corte: r.corte, A: r.fa2, B: r.fb2}));
      if(r.err.length) cs.push(chk(`${nom}: sin errores de página`, false, r.err.slice(0,3)));
    }
    cs.push(chk("sincronización con el D1 REAL de Cloudflare entre dos equipos", null, "NOT_RUN: este entorno no llega a Cloudflare; se usó el código del worker del repositorio con SQLite en memoria"));
    return {checks: cs, actual: act};
  },

  // ───────────── B4 · INV-R4: reservas, disponibilidad y granel sin aprobación anticipada ─────────────
  async "INV-R4"(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = [], act = {};
    // PRUEBA OBLIGATORIA: envase grande más barato, disponible 0, capacidad 0 → nunca factible
    act.oblig = await pag.evaluate(()=>{ const ch = {g:1000, clp:2000};
      const porKilo = F3.evaluaGranel({chico:ch, grande:{g:5000, clp:8000}, requeridoG:700, consumoDiarioG:100, congela:true, capacidadLibreG:0, disponible:0});
      const enTotal = F3.evaluaGranel({chico:ch, grande:{g:2000, clp:1900}, requeridoG:700, consumoDiarioG:100, congela:true, capacidadLibreG:0, disponible:0});
      const soloPrecio = F3.evaluaGranel({chico:ch, grande:{g:2000, clp:1900}, requeridoG:700});
      return {porKilo, enTotal, soloPrecio}; });
    cs.push(chk("OBLIGATORIA: grande más barato por kilo, disponible 0 y capacidad 0 → no es factible (conviene ≠ true, factible = false)", act.oblig.porKilo.conviene!==true && act.oblig.porKilo.factible===false, act.oblig.porKilo));
    cs.push(chk("OBLIGATORIA: grande más barato incluso en total, disponible 0 y capacidad 0 → no es factible", act.oblig.enTotal.conviene!==true && act.oblig.enTotal.factible===false, act.oblig.enTotal));
    cs.push(chk("ventaja de precio separada de la factibilidad: sin presupuesto ni capacidad conocidos «más barato» no basta (conviene null, ventaja de precio sí)", act.oblig.soloPrecio.conviene===null && act.oblig.soloPrecio.ventajaPrecio===true, act.oblig.soloPrecio));
    // en la interfaz: consumo futuro NO se supone (el plan de esta semana no dice cuánto comerás después)
    act.ui = await pag.evaluate(()=>{ __adulto(); __alim({id:"qa-carne", nombre:"Carne QA molida", cat:"Carnes", kcal:250, prot:20, carb:0, gras:18});
      S.precios = S.precios.filter(p=>p.alim!=="qa-carne").concat({id:"qa-c1", alim:"qa-carne", tienda:"Feria (prom. Temuco)", tipo:"pag", precio:2000, cant:1, unidad:"kg", fecha:hoyISO()},
        {id:"qa-c5", alim:"qa-carne", tienda:"Feria (prom. Temuco)", tipo:"pag", precio:8000, cant:5, unidad:"kg", fecha:hoyISO()});
      __receta("qa-r-carne", "Carne QA", [{alim:"qa-carne", g:100}]); S.prefs.franjas = ["Almuerzo"]; S.plan = {}; for(let d=0; d<7; d++) S.plan[d+"|Almuerzo"] = {rec:"qa-r-carne", porciones:1};
      S.despensa = []; S.compras = {marcados:[], quitados:[]}; S.prefs.gastos = []; S.prefs.presupuesto = 100000; S.prefs.capacidadCongelador = 20; delete S.prefs.consumoHabitual;
      guardar("alimentos","precios","recetas","plan","despensa","compras","prefs"); COMPRA_MEMO = null;
      const lee = () => { modalTiendaItem("qa-carne", 700); const e = document.querySelector("#ti-granel"); const r = e ? e.dataset.granel : null; cierraModal(); return r; };
      const sinConsumo = lee();
      S.prefs.capacidadCongelador = 0; S.prefs.presupuesto = 2000; guardar("prefs"); COMPRA_MEMO = null; const sinNada = lee();
      S.prefs.capacidadCongelador = 20; S.prefs.presupuesto = 100000; S.prefs.consumoHabitual = {"qa-carne": 100}; guardar("prefs"); COMPRA_MEMO = null; const conConsumo = lee();
      return {sinConsumo, sinNada, conConsumo}; });
    cs.push(chk("«¿Dónde comprar?»: sin consumo habitual anotado no se recomienda el grande (no se supone consumo futuro)", act.ui.sinConsumo!=="si", act.ui));
    cs.push(chk("«¿Dónde comprar?»: sin presupuesto ni espacio libre el grande no se recomienda", act.ui.sinNada!=="si", act.ui));
    cs.push(chk("control: con consumo anotado, espacio y presupuesto el grande sí se recomienda", act.ui.conConsumo==="si", act.ui));
    // reservas: cocinar respeta lo reservado y dice lo que faltó
    /* 14.ª ronda (R13-AUD A.3): «qa-k» se llamaba «Producto QA con precio» y era «simple» solo por su referencia inventada fdc:qa-k; el prefijo ya no prueba la composición. Ahora su nombre dice qué es (un alimento básico). */
    act.cocina = await pag.evaluate(()=>{ __alim({id:"qa-k", ref:"fdc:qa-k", nombre:"Arroz blanco QA", cat:"Cereales", kcal:360, prot:12, carb:70, gras:2, fib:3}); __receta("qa-r300", "Plato QA 300", [{alim:"qa-k", g:300}]);
      S.despensa = [{id:"lot-r", alim:"qa-k", nombre:"Producto QA", cantidad:1000, unidad:"g", reservadoG:800, verificado:true, vence:null}]; guardar("alimentos","recetas","despensa");
      const h = descuentaReceta(receta("qa-r300"), 1), l = S.despensa.find(x=>x.id==="lot-r");
      return {queda: l ? gramosDespensa(l) : null, reservado: l ? l.reservadoG : null, faltan: (h && h.faltan) || null}; });
    cs.push(chk("cocinar 300 g con 1.000 g de los que 800 están reservados: usa solo 200 (quedan 800 reservados) y avisa que faltaron 100 g",
      act.cocina.queda===800 && act.cocina.reservado===800 && Array.isArray(act.cocina.faltan) && /100 g/.test(act.cocina.faltan.join()), act.cocina));
    // la misma regla en el planificador, la lista y la caja: reservado, vencido o sin verificar no cuenta
    act.reglas = await pag.evaluate(()=>{ __receta("qa-rk", "Plato QA", [{alim:"qa-k", g:140}]); S.prefs.franjas = ["Almuerzo"]; S.plan = {}; for(let d=0; d<7; d++) S.plan[d+"|Almuerzo"] = {rec:"qa-rk", porciones:1};
      const casos = {reservado: {id:"l1", alim:"qa-k", nombre:"QA", cantidad:1000, unidad:"g", reservadoG:1000, verificado:true},
        vencido: {id:"l2", alim:"qa-k", nombre:"QA", cantidad:1000, unidad:"g", vence:"2027-01-01", verificado:true},
        sinVerificar: {id:"l3", alim:"qa-k", nombre:"QA", cantidad:1000, unidad:"g", verificado:false},
        disponible: {id:"l4", alim:"qa-k", nombre:"QA", cantidad:1000, unidad:"g", verificado:true}};
      const out = {};
      for(const [k, lote] of Object.entries(casos)){ S.despensa = [lote]; S.compras = {marcados:[], quitados:[]}; guardar("plan","despensa","compras"); COMPRA_MEMO = null; SUBVISTA = null; ir("compras"); render();
        out[k] = {planificador: tengoEnCasa("qa-k").g, lista: !!document.querySelector('#vista [data-marca="qa-k"]'), caja: Math.round(cajaSemana())}; }
      return out; });
    const R = act.reglas;
    cs.push(chk("lote reservado, vencido o sin verificar: el planificador cuenta 0 g y la lista pide comprarlo", ["reservado","vencido","sinVerificar"].every(k=>(R[k].planificador||0)===0 && R[k].lista), R));
    cs.push(chk("control: lote disponible (1.000 g verificados): el planificador cuenta 1.000 g y la lista no pide comprar", R.disponible.planificador===1000 && !R.disponible.lista, R.disponible));
    cs.push(chk("asignación acumulada entre semanas (lo de una semana no se vuelve a usar en la siguiente)", null, "NOT_RUN: el PR #4 maneja una sola semana (S.plan); el reparto acumulado por fechas está en el PR #5 (demandasPrevias), que no se integra en esta ronda"));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks: cs, actual: act};
  },

  // ───────────── B6 · CAL-R4: fecha contable persistente y máximo semanal de dos meses (dic 2026 → ene/feb 2027) ─────────────
  async "CAL-R4"(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = [], act = {};
    // reparto calculado AQUÍ: dic 2026 = $310.000 con 10 % de reserva → 279.000 / 31 días = 9.000 por día;
    // ene 2027 = $155.000 sin reserva → 5.000 por día; feb 2027 = $140.000 sin reserva → 5.000 por día (28 días)
    const dic = 279000/31, ene = 155000/31, feb = 140000/28;
    const semCruce = 4*dic + 3*ene, semEne = 7*ene, semFeb = 7*feb;   // 28–31 dic + 1–3 ene = 51.000; 25–31 ene = 35.000; 1–7 feb = 35.000
    await pag.evaluate(()=>{ __semana20(); __precio("qa-k", 8000, 1); S.prefs.presMeses = {"2026-12":{monto:310000, reserva:10}, "2027-01":{monto:155000, reserva:0}, "2027-02":{monto:140000, reserva:0}};
      S.prefs.presupuesto = 100000; guardar("alimentos","precios","recetas","plan","prefs","compras"); });
    const maxDe = fecha => pag.evaluate(f=>{ FECHA = f; PM_VER = null; SUBVISTA = null; ir("presupuesto"); render(); const b = document.querySelector("#vista [data-usa-pres-mes]"), fa = document.querySelector("#vista [data-pm-falta]");
      return {boton: b ? Number(b.dataset.usaPresMes) : null, falta: fa ? fa.dataset.pmFalta : null}; }, fecha);
    act.cruce = await maxDe("2026-12-30"); act.ene = await maxDe("2027-01-27"); act.feb = await maxDe("2027-02-03");
    cs.push(chk(`semana 28 dic–3 ene: máximo = 4 días de diciembre + 3 de enero = ${semCruce} (no solo la parte de diciembre, ${4*dic})`, act.cruce.boton===semCruce, act.cruce));
    cs.push(chk(`semana 25–31 ene = ${semEne}; semana 1–7 feb = ${semFeb}`, act.ene.boton===semEne && act.feb.boton===semFeb, {ene: act.ene, feb: act.feb}));
    act.sinEnero = await pag.evaluate(()=>{ const pm = S.prefs.presMeses["2027-01"]; delete S.prefs.presMeses["2027-01"]; FECHA = "2026-12-30"; PM_VER = null; ir("presupuesto"); render();
      const b = document.querySelector("#vista [data-usa-pres-mes]"), fa = document.querySelector("#vista [data-pm-falta]"); const r = {boton: !!b, falta: fa ? fa.dataset.pmFalta : null}; S.prefs.presMeses["2027-01"] = pm; render(); return r; });
    cs.push(chk("si enero no tiene presupuesto, la semana del cruce NO toma un máximo parcial: avisa que falta enero", !act.sinEnero.boton && act.sinEnero.falta==="2027-01", act.sinEnero));
    // tomar el máximo del cruce y navegar a otra semana: se avisa que ese máximo era de otra semana
    await pag.evaluate(()=>{ FECHA = "2026-12-30"; PM_VER = null; ir("presupuesto"); render(); });
    await clic(pag, "#vista [data-usa-pres-mes]"); await pag.waitForTimeout(60); act.avisoMax = await cierraAviso(pag);
    act.origen = await pag.evaluate(()=>{ const a = {max: S.prefs.presupuesto, origen: JSON.parse(JSON.stringify(S.prefs.presOrigen||null))}; FECHA = "2027-01-04"; ir("presupuesto"); render();
      const o = document.querySelector("#vista [data-origen-otra]"); return {...a, avisoOtraSemana: o ? o.dataset.origenOtra : null}; });
    cs.push(chk(`usar el máximo del cruce: queda ${semCruce} con su origen (semana 2026-12-28); en la semana siguiente se avisa que era de otra semana`,
      act.origen.max===semCruce && act.origen.origen && act.origen.origen.lunes==="2026-12-28" && act.origen.avisoOtraSemana==="2026-12-28", act.origen));
    // compromiso del 30 de diciembre: su fecha no cambia al mirar enero, y cuenta en diciembre (no en enero)
    await pag.evaluate(()=>{ S.prefs.gastos = []; S.compras = {marcados:[], quitados:[]}; delete S.compras.fechaPlan; guardar("prefs","compras"); FECHA = "2026-12-30"; COMPRA_MEMO = null; SUBVISTA = null; ir("compras"); render(); });
    await clic(pag, '#vista [data-marca="qa-k"]'); await pag.waitForTimeout(80);
    act.fechas = await pag.evaluate(()=>{ const c = ((S.compras||{}).compromisos||[])[0], mes = ym => { PM_VER = ym; SUBVISTA = null; ir("presupuesto"); render(); const e = document.querySelector("#vista [data-pm-marcado]"); return e ? Number(e.dataset.pmMarcado) : 0; };
      const dic1 = mes("2026-12"); FECHA = "2027-01-04"; COMPRA_MEMO = null; const dic2 = mes("2026-12"), ene2 = mes("2027-01"); const semEne = finanzasSemana().marcadoSinPago;
      FECHA = "2027-02-10"; COMPRA_MEMO = null; const dic3 = mes("2026-12"), feb3 = mes("2027-02"); PM_VER = null;
      return {fecha: c && c.fecha, dic1, dic2, ene2, semEne, dic3, feb3, fechaDespues: ((S.compras||{}).compromisos||[])[0].fecha}; });
    const F = act.fechas;
    cs.push(chk("marcar el 30 de diciembre: el compromiso queda con fecha 2026-12-30 y NO cambia al mirar enero o febrero", F.fecha==="2026-12-30" && F.fechaDespues==="2026-12-30", F));
    cs.push(chk("ese compromiso (8.000) cuenta en diciembre mire la fecha que mire, y no en enero, febrero ni en la semana del 4 de enero", F.dic1===8000 && F.dic2===8000 && F.dic3===8000 && F.ene2===0 && F.feb3===0 && F.semEne===0, F));
    // compra planificada (lista pendiente): su fecha se fija una vez y no se mueve con FECHA
    act.plan = await pag.evaluate(()=>{ S.compras = {marcados:[], quitados:[]}; S.prefs.gastos = []; guardar("compras","prefs"); FECHA = "2026-12-30"; COMPRA_MEMO = null; SUBVISTA = null; ir("compras"); render();
      const f1 = fechaCompraPlan(); FECHA = "2027-01-04"; COMPRA_MEMO = null; ir("compras"); render(); const f2 = fechaCompraPlan();
      const pend = ym => { PM_VER = ym; ir("presupuesto"); render(); return !!document.querySelector("#vista [data-pm-pendiente]"); }; const r = {f1, f2, enDic: pend("2026-12"), enEne: pend("2027-01")}; PM_VER = null; return r; });
    cs.push(chk("compra planificada: fecha fija (2026-12-30) aunque se navegue a enero; se muestra como pendiente de diciembre, no de enero",
      act.plan.f1==="2026-12-30" && act.plan.f2==="2026-12-30" && act.plan.enDic && !act.plan.enEne, act.plan));
    await recarga(pag);
    act.recarga = await pag.evaluate(()=>({fechaPlan: S.compras.fechaPlan || null, origen: (S.prefs.presOrigen||{}).lunes || null}));
    cs.push(chk("tras recargar: la fecha de la compra planificada y el origen del máximo se conservan", act.recarga.fechaPlan==="2026-12-30" && act.recarga.origen==="2026-12-28", act.recarga));
    cs.push(chk("calendario completo (mes/año por fecha civil)", null, "NOT_RUN: por instrucción, el calendario completo no se integra en el PR #4 (está en el PR #5)"));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks: cs, actual: act};
  },

  // ───────────── B7 · A11Y-R4: barra fija, teclado, zoom real, letra grande y nombres de las ventanas ─────────────
  async "A11Y-R4"(nav, base){
    const cs = [], act = {};
    // zoom del navegador al 200 % sobre 1280×800 = ventana de 640×400 px CSS con densidad 2 (así lo aplica Chromium);
    // letra grande = tamaño de letra raíz 200 % (ajuste «texto muy grande» del sistema)
    const confs = [["390 px", {width:390, height:844}, 1, false], ["320 px", {width:320, height:568}, 1, false], ["zoom 200 %", {width:640, height:400}, 2, false], ["letra 200 %", {width:390, height:844}, 1, true]];
    for(const [nom, vp, dsf, letra] of confs){
      const {ctx, pag, errores} = await abre(nav, base, {vp, dsf}); act[nom] = {};
      for(const tab of ["hoy","semana","compras","presupuesto","despensa","perfil"]){
        await pag.evaluate(([t, l])=>{ if(l) document.documentElement.style.fontSize = "200%"; SUBVISTA = null; ir(t); render(); window.scrollTo(0,0); if(document.activeElement) document.activeElement.blur(); }, [tab, letra]);
        await pag.waitForTimeout(50);
        const tapados = [], vistos = new Set(); let n = 0;
        for(let i=0; i<400; i++){ await pag.keyboard.press("Tab");
          const r = await pag.evaluate(()=>{ const e = document.activeElement; if(!e || e===document.body) return null; if(!e.closest("#vista")) return {fuera:true};
            const b = e.getBoundingClientRect(), x = b.left + b.width/2, y = b.top + Math.min(b.height/2, 10), t = document.elementFromPoint(Math.max(0, Math.min(innerWidth-1, x)), Math.max(0, Math.min(innerHeight-1, y)));
            const ok = !!t && (t===e || e.contains(t) || t.contains(e)); return {id: (e.id || (e.textContent||"").trim().slice(0,24) || e.tagName) + "@" + Math.round(b.top + scrollY), ok, por: ok ? null : t ? (t.closest("nav,header,#capa") || t).tagName : "fuera"}; });
          if(!r) continue; if(r.fuera){ if(n>0) break; else continue; } n++; if(vistos.has(r.id)) break; vistos.add(r.id); if(!r.ok) tapados.push(r.id+"→"+r.por); }
        const {desborde, culpables} = await pag.evaluate(()=>{ const W = innerWidth, c = [];
          document.querySelectorAll("body *").forEach(e=>{ const b = e.getBoundingClientRect(); if(b.right > W+1 && b.width>0 && !(e.parentElement && e.parentElement.getBoundingClientRect().right > W+1)) c.push((e.tagName+"."+(e.className||"")+"#"+e.id).slice(0,40)+" "+(e.textContent||"").trim().slice(0,25)); });
          if(!c.length){ const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let t; while((t = tw.nextNode()) && c.length<4){ const r = document.createRange(); r.selectNodeContents(t);
            const b = r.getBoundingClientRect(); if(b.right > W+1 && b.width>0) c.push("texto «"+t.textContent.trim().slice(0,30)+"» en "+(t.parentElement.tagName+"."+t.parentElement.className).slice(0,40)); } }
          return {desborde: document.scrollingElement.scrollWidth - W, culpables: c.slice(0,4)}; });
        act[nom][tab] = {conFoco: n, tapados, desborde, culpables};
      }
      act[nom].errores = errores.slice(0,3); await ctx.close();
    }
    for(const [nom] of confs){ const X = act[nom], tabs = Object.keys(X).filter(k=>k!=="errores");
      cs.push(chk(`${nom}: con Tab se recorre cada pantalla (6) y ningún control con foco queda tapado por la barra inferior fija o el encabezado`, tabs.every(t=>X[t].conFoco>0 && X[t].tapados.length===0),
        tabs.map(t=>[t, X[t].conFoco, X[t].tapados.slice(0,3)])));
      cs.push(chk(`${nom}: sin desplazamiento lateral en ninguna pantalla`, tabs.every(t=>X[t].desborde<=1), tabs.map(t=>[t, X[t].desborde, X[t].culpables])));
      if(X.errores.length) cs.push(chk(`${nom}: sin errores de página`, false, X.errores)); }
    // ventanas (diálogos): rol, nombre accesible y foco dentro; se abren con CLIC real sobre su botón
    const {ctx, pag, errores} = await abre(nav, base);
    await pag.evaluate(()=>{ __semana20(); guardar("alimentos","precios","recetas","plan","prefs"); });
    const dialogo = () => pag.evaluate(()=>{ const h = document.querySelector("#modal [role=dialog]"); if(!h) return null; const lb = h.getAttribute("aria-labelledby"), el = lb && document.getElementById(lb);
      return {modal: h.getAttribute("aria-modal"), nombre: (el ? el.textContent : h.getAttribute("aria-label") || "").trim().slice(0,60), focoDentro: h.contains(document.activeElement)}; });
    const abreCon = async (tab, sel) => { await pag.evaluate(t=>{ cierraModal(); SUBVISTA = null; ir(t); render(); window.scrollTo(0,0); }, tab); await clic(pag, sel); await pag.waitForTimeout(80); const d = await dialogo(); await pag.evaluate(()=>cierraModal()); return d; };
    act.dialogos = {integrante: await abreCon("perfil", "#vista #miembro-nuevo"), conciliar: await abreCon("compras", "#vista #concilia-compra"), armar: await abreCon("semana", "#vista #armar-semana")};
    act.dialogos.aviso = await pag.evaluate(()=>{ avisa("Aviso QA"); const h = document.querySelector("#modal [role=dialog]"), lb = h && h.getAttribute("aria-labelledby"), el = lb && document.getElementById(lb);
      const r = h ? {modal: h.getAttribute("aria-modal"), nombre: (el ? el.textContent : h.getAttribute("aria-label") || "").trim().slice(0,60), focoDentro: h.contains(document.activeElement)} : null; cierraModal(); return r; });
    cs.push(chk("ventanas (agregar integrante, conciliar compra, armar semana, aviso): rol de diálogo modal, nombre accesible y el foco entra en ella",
      Object.values(act.dialogos).every(d=>d && d.modal==="true" && d.nombre.length>0 && d.focoDentro), act.dialogos));
    cs.push(chk("lector de pantalla real (VoiceOver / TalkBack / NVDA) y Safari de iPhone", null, "BLOCKED: no hay lector de pantalla ni Safari en este entorno"));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks: cs, actual: act};
  },
};

const nav = await chromium.launch();
const srv = await servidor(); const base = `http://127.0.0.1:${srv.address().port}`;
const salida = [];
for(const [id, fn] of Object.entries(PRUEBAS)){
  if(SOLO.length && !SOLO.includes(id)) continue;
  const t0 = Date.now(); let r, reloj;
  // tope por prueba (6 min): una prueba que se cuelga (p. ej. una función que no existe en la versión anterior) es FAIL y no detiene la corrida
  const tope = new Promise((_, no)=>{ reloj = setTimeout(()=>no(new Error("tiempo agotado (360 s): la prueba no terminó")), 360000); });
  try{ r = await Promise.race([fn(nav, base), tope]); }catch(e){ r = {checks: [chk("ejecución", false, String(e).slice(0, 1500))], actual: null}; for(const c of nav.contexts()) await c.close().catch(()=>{}); }
  finally{ clearTimeout(reloj); }
  const st = estado(r.checks);
  salida.push({id, status: st, checks: r.checks, actual: r.actual, ms: Date.now()-t0});
  console.log(id.padEnd(10), st.padEnd(8), `${r.checks.filter(c=>c.ok===true).length}/${r.checks.length}`, r.checks.filter(c=>c.ok!==true).map(c=>c.nombre.slice(0, 80)).join(" · ").slice(0, 400));
}
await nav.close(); srv.close();
const resumen = salida.reduce((a,x)=>(a[x.status]=(a[x.status]||0)+1, a), {});
const comp = salida.flatMap(x=>x.checks).reduce((a,c)=>{ const k = c.ok===true ? "PASS" : c.ok===false ? "FAIL" : /^BLOCKED/.test(String(c.detalle)) ? "BLOCKED" : "NOT_RUN"; a[k]=(a[k]||0)+1; a.total++; return a; }, {total:0});
fs.writeFileSync(SALIDA, JSON.stringify({ronda: 4, auditoria: "3.ª auditoría independiente del PR #4 (90fedc5)", app: path.relative(RAIZ, APP) || APP, html_sha: HTML_SHA, base_commit: COMMIT, html_igual_a_commit: HTML_IGUAL,
  snapshot_id: SNAPSHOT_ID, reloj: RELOJ, zona: "America/Santiago", navegador: "Chromium " + nav.version(), resumen, comprobaciones: comp, pruebas: salida}, null, 1));
console.log(JSON.stringify(resumen), JSON.stringify(comp));
