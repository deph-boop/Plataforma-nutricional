// Etapa 1 del prompt maestro complementario: calendario civil, plan por fecha, panel del día, presupuesto del día y
// caso práctico (§8). Chromium + Playwright, servidor local, reloj fijo (lunes 2027-01-04 10:00, America/Santiago),
// cuentas sintéticas en un navegador limpio y precios = snapshot local del repositorio. Nada se publica.
// Uso: node qa/etapa1/etapa1.mjs [--salida=qa/etapa1/resultado.json]
// Cada prueba es PASS solo si todas sus comprobaciones pasan.
import { createRequire } from "node:module";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const APP = path.join(RAIZ, "app");
const arg = k => (process.argv.find(a=>a.startsWith(`--${k}=`))||"").slice(k.length+3);
const SALIDA = path.resolve(RAIZ, arg("salida") || "qa/etapa1/resultado.json");
const HTML = "/Mi%20alimentacion%20v1.4.html";
const RELOJ = "2027-01-04T10:00:00-03:00";
const sha = f => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex").slice(0, 12);
const SNAP = ["datos/catalogo.json", "datos/precios_alimento.json", "datos/supermercados.json", "datos/odepa.json"].filter(f=>fs.existsSync(path.join(APP, f)));
const SNAPSHOT_ID = "snap-" + SNAP.map(f=>sha(path.join(APP, f))).join("-");
const COMMIT = (()=>{ try{ return execSync("git rev-parse --short HEAD", {cwd: RAIZ}).toString().trim(); }catch(e){ return null; } })();

// Caso práctico (§8 del prompt): valores APROXIMADOS que entregó el propietario (estimación de diciembre 2026). Se
// verifican contra el repositorio vigente; la diferencia se informa, no se oculta.
const CASO = [
  {franja:"Desayuno", nombre:"Tortilla de avena, huevo y queso", porciones:2, kcal:777, prot:48.2, costo:1316},
  {franja:"Colación", nombre:"Yogur griego con damasco y avena", repo:"Yogur griego proteico con damasco y avena", porciones:1, kcal:185, prot:19, costo:985},
  {franja:"Almuerzo", nombre:"Lentejas con arroz y huevo frito", porciones:2, kcal:1060, prot:61, costo:1453},
  {franja:"Cena", nombre:"Pollo al limón con lentejas y ensalada de pepino", repo:"Pechuga de pollo al limón y orégano con lentejas y ensalada de pepino", porciones:1.5, kcal:625, prot:70.6, costo:2090}];
// «repo»: nombre exacto en el recetario cuando el del prompt es abreviado (se informa en el resultado, no se oculta)
const CASO_TOT = {kcal:2648, prot:198.7, carb:294.2, gras:77.2, fib:42.5, costo:5843, pctP:30, pctC:44, pctG:26};

function servidor(){
  const tipos = {".html":"text/html; charset=utf-8", ".json":"application/json", ".js":"text/javascript", ".jpg":"image/jpeg", ".png":"image/png", ".webp":"image/webp", ".svg":"image/svg+xml"};
  const s = http.createServer((req, res)=>{
    const ruta = path.join(APP, decodeURIComponent(new URL(req.url, "http://x").pathname));
    if(!ruta.startsWith(APP) || !fs.existsSync(ruta) || fs.statSync(ruta).isDirectory()){ res.writeHead(404); return res.end(); }
    res.writeHead(200, {"content-type": tipos[path.extname(ruta)] || "application/octet-stream"}); fs.createReadStream(ruta).pipe(res);
  });
  return new Promise(ok => s.listen(0, "127.0.0.1", ()=>ok(s)));
}
async function contexto(nav, vp, inicial){
  const ctx = await nav.newContext({viewport: vp || {width:390, height:844}, timezoneId:"America/Santiago", locale:"es-CL", serviceWorkers:"block"});
  await ctx.addInitScript(ini=>{ if(!sessionStorage.getItem("qa_ini")){ sessionStorage.setItem("qa_ini","1");
    Object.entries(ini).forEach(([k,v])=>localStorage.setItem(k, JSON.stringify(v))); } }, inicial || {ma_prefs:{bienvenida:{hecho:true}, presupuesto:40000}});
  return ctx;
}
async function abre(ctx, base){
  const pag = await ctx.newPage(); const errores = [];
  pag.on("pageerror", e=>errores.push(e.message));
  await pag.clock.install({time:new Date(RELOJ)}); await pag.clock.pauseAt(new Date(RELOJ)); await pag.clock.resume();
  await pag.goto(base + HTML);
  await pag.waitForFunction(()=>typeof S!=="undefined" && S.prefs && S.prefs.planLunes && typeof panelDia==="function");
  return {pag, errores};
}
const chk = (nombre, ok, detalle) => ({nombre, ok: !!ok, detalle: detalle===undefined ? null : detalle});
const arma = pag => pag.evaluate(()=>new Promise(ok=>preparaPlanificador(()=>{ const r = planificaSemana("equilibrado"); S.plan = r.plan; guardar("plan"); ok(Object.keys(r.plan).length); })));

const PRUEBAS = {
  async calendario_enero_2027(nav, base){
    const ctx = await contexto(nav); const {pag, errores} = await abre(ctx, base); const cs = [];
    const r = await pag.evaluate(()=>{ S.prefs.vistaCal = "mes"; S.prefs.mesCal = "2027-01"; S.prefs.fechaCal = "2027-01-04"; ir("semana"); render();
      const g = document.querySelector("#mes-civil .mc-grid"), dias = [...g.querySelectorAll("button.mc-dia")], fuera = g.querySelectorAll(".mc-dia.fuera").length;
      const celdas = [...g.children].filter(x=>x.classList.contains("mc-dia"));
      return {tit: document.querySelector(".mc-tit").textContent.trim(), dias: dias.length, fuera, celdas: celdas.length,
        primero: dias[0].dataset.fechaCal, colPrimero: celdas.indexOf(dias[0]) % 7, ultimo: dias.at(-1).dataset.fechaCal, colUltimo: celdas.indexOf(dias.at(-1)) % 7,
        selector: !!document.querySelector("#mes-cal") && !!document.querySelector("#anio-cal"), repite: /Repetir esta semana/.test(document.body.innerText),
        semanas: document.querySelectorAll("#mes-civil [data-sem-ir], #mes-civil [data-sem-planifica]").length}; });
    cs.push(chk("título «enero 2027»", /^enero 2027$/i.test(r.tit), r.tit));
    cs.push(chk("31 días del mes, 5 filas (35 celdas), 4 días ajenos sin contar", r.dias===31 && r.celdas===35 && r.fuera===4, r));
    cs.push(chk("viernes 1 en la columna 5 y domingo 31 en la columna 7", r.primero==="2027-01-01" && r.colPrimero===4 && r.ultimo==="2027-01-31" && r.colUltimo===6, r));
    cs.push(chk("selector de mes y año; 5 semanas listadas; sin «Repetir esta semana»", r.selector && r.semanas===5 && !r.repite, r));
    const meses = await pag.evaluate(()=>{ const out = []; for(const [y,m] of [[2027,2],[2028,2],[2027,4],[2027,12],[2028,1]]){
      S.prefs.mesCal = `${y}-${String(m).padStart(2,"0")}`; render(); out.push({ym:S.prefs.mesCal, dias: document.querySelectorAll("#mes-civil button.mc-dia").length}); } return out; });
    cs.push(chk("febrero 2027 = 28, febrero 2028 = 29, abril = 30, diciembre y enero = 31", JSON.stringify(meses.map(x=>x.dias))==="[28,29,30,31,31]", meses));
    const nav2 = await pag.evaluate(()=>{ S.prefs.mesCal = "2027-12"; render(); document.querySelector('[data-mes-nav="1"]').click(); const a = mesCalActual();
      document.querySelector('[data-mes-nav="-1"]').click(); const b = mesCalActual(); const sel = document.querySelector("#mes-cal"); sel.value = "3"; sel.dispatchEvent(new Event("change"));
      return {a, b, c: mesCalActual(), tit: document.querySelector(".mc-tit").textContent.trim()}; });
    cs.push(chk("navegar: diciembre 2027 › enero 2028 ‹ diciembre 2027; selector → marzo", nav2.a==="2028-01" && nav2.b==="2027-12" && nav2.c==="2027-03" && /marzo 2027/.test(nav2.tit), nav2));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks:cs, actual:{enero:r, meses, nav:nav2}};
  },

  async plan_por_fecha_persistencia(nav, base){
    const ctx = await contexto(nav); let {pag, errores} = await abre(ctx, base); const cs = [];
    await arma(pag);
    const a = await pag.evaluate(()=>({lunes:S.prefs.planLunes, n:Object.keys(planFechas()).filter(k=>k>="2027-01-04" && k<"2027-01-11").length, plan:Object.keys(S.plan).length,
      fuera:Object.keys(planFechas()).filter(k=>k<"2027-01-04").length}));
    cs.push(chk("la semana armada queda guardada por fecha (4–10 de enero), sin fechas pasadas inventadas", a.lunes==="2027-01-04" && a.n===a.plan && a.n>0 && a.fuera===0, a));
    // semana del 25 al 31 de enero: se arma, se cambia el almuerzo del 31 y se fija otra comida
    const b = await pag.evaluate(()=>new Promise(ok=>{ cargaSemana("2027-01-25"); preparaPlanificador(()=>{
      const r = planificaSemana("equilibrado"); S.plan = r.plan; guardar("plan");
      const otra = S.recetas.find(x=>x.momento==="almuerzo" && compatibilidad(x).ok && x.id!==(planDeFecha("2027-01-31","Almuerzo")||{}).rec);
      ponPlanFecha("2027-01-31", "Almuerzo", {rec: otra.id, porciones: 1});
      const cena = planDeFecha("2027-01-31","Cena"); ponPlanFecha("2027-01-31", "Cena", Object.assign({}, cena, {fijo:true}));
      ok({alm: otra.id, cena: cena && cena.rec, semana: JSON.stringify(S.plan)}); }); }));
    await pag.waitForTimeout(600);   // guardar() escribe a los 250 ms
    await pag.reload(); await pag.waitForFunction(()=>typeof S!=="undefined" && S.prefs && S.prefs.planLunes && typeof panelDia==="function");
    const c = await pag.evaluate(()=>({lunes:S.prefs.planLunes, alm:(planDeFecha("2027-01-31","Almuerzo")||{}).rec, cena:planDeFecha("2027-01-31","Cena"),
      nEne4:Object.keys(S.plan).length}));
    cs.push(chk("tras recargar: el almuerzo cambiado del 31/01 y la cena fijada (📌) siguen ahí", c.alm===b.alm && c.cena && c.cena.rec===b.cena && c.cena.fijo, {antes:b.alm, despues:c}));
    cs.push(chk("tras recargar vuelve a la semana actual (4/01) con su plan intacto", c.lunes==="2027-01-04" && c.nEne4===a.plan, c));
    // regenerar solo el 31/01: lo fijado se conserva; el resto de la semana no cambia
    const d = await pag.evaluate(()=>new Promise(ok=>{ cargaSemana("2027-01-25"); const antes = JSON.parse(JSON.stringify(S.plan));
      preparaPlanificador(()=>{ const tmp = {}, evita = {};
        Object.entries(S.plan).forEach(([k,s])=>{ if(k.startsWith("6|")){ if(s.fijo) tmp[k] = s; else evita[k] = s.rec; } else tmp[k] = Object.assign({}, s, {fijo:true, _tmp:!s.fijo}); });
        const bak = S.plan; S.plan = tmp; const r = planificaSemana("equilibrado", evita);
        Object.values(r.plan).forEach(s=>{ if(s && s._tmp){ delete s.fijo; delete s._tmp; } }); S.plan = r.plan; guardar("plan");
        const otrosIguales = Object.keys(antes).filter(k=>!k.startsWith("6|")).every(k=>JSON.stringify(antes[k])===JSON.stringify(S.plan[k]));
        ok({otrosIguales, cenaFija: S.plan["6|Cena"] && S.plan["6|Cena"].fijo && S.plan["6|Cena"].rec===antes["6|Cena"].rec,
            cambio: Object.keys(antes).filter(k=>k.startsWith("6|") && !antes[k].fijo).some(k=>(S.plan[k]||{}).rec!==antes[k].rec)}); }); }));
    cs.push(chk("regenerar el 31/01: los otros 6 días no cambian y la cena fijada se conserva", d.otrosIguales && d.cenaFija, d));
    // el mes y el día leen el mismo dato
    const e = await pag.evaluate(()=>{ S.prefs.vistaCal = "mes"; S.prefs.mesCal = "2027-01"; S.prefs.fechaCal = "2027-01-31"; ir("semana"); render();
      const b = document.querySelector('[data-fecha-cal="2027-01-31"]'); const n = (b.querySelector(".mc-p").textContent.match(/●/g)||[]).length;
      return {puntos:n, panel: document.querySelectorAll("#panel-dia .pd-com.tarjeta").length, plan: S.prefs.franjas.filter(f=>planDeFecha("2027-01-31", f)).length}; });
    cs.push(chk("mes, día y semana comparten el mismo plan", e.panel===e.plan && e.puntos===Math.min(4, e.plan), e));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks:cs, actual:{a, b:{alm:b.alm}, c, d, e}};
  },

  async migracion_plantilla(nav, base){
    // usuario con plantilla semanal antigua, sin fechas
    const legado = {"0|Almuerzo":{rec:"casa:lentejas-con-arroz-y-huevo", porciones:1}, "3|Cena":{rec:"casa:tortilla-avena-queso", porciones:1, fijo:true}};
    const ctx = await contexto(nav, null, {ma_prefs:{bienvenida:{hecho:true}, presupuesto:40000}, ma_plan:legado}); const {pag, errores} = await abre(ctx, base); const cs = [];
    const r = await pag.evaluate(leg=>{
      const t1 = JSON.stringify({plan:S.plan, pf:planFechas(), l:S.prefs.planLunes});
      migraPlanFechas(); const t2 = JSON.stringify({plan:S.plan, pf:planFechas(), l:S.prefs.planLunes});
      const fechas = Object.keys(planFechas()).map(k=>k.slice(0,10));
      const plantilla = JSON.stringify(S.plan)===JSON.stringify(leg);
      const resp = JSON.parse(localStorage.getItem("ma_plan_respaldo_f4")||"null");
      const rev = revierteMigracionPlan(), tras = {plan: JSON.stringify(S.plan)===JSON.stringify(leg), pf: S.prefs.planFechas===undefined, l: S.prefs.planLunes===undefined};
      migraPlanFechas();   // se vuelve a aplicar sin problemas
      return {idempotente: t1===t2, fechas, plantilla, respaldo: !!resp && JSON.stringify(resp.plan)===JSON.stringify(leg), rev, tras, l: S.prefs.planLunes};
    }, legado);
    cs.push(chk("plantilla conservada y asignada solo a la semana actual (sin fechas pasadas inventadas)", r.plantilla && r.fechas.length===2 && r.fechas.every(f=>f>="2027-01-04" && f<="2027-01-10"), r));
    cs.push(chk("migración idempotente (aplicarla dos veces da lo mismo)", r.idempotente, null));
    cs.push(chk("respaldo previo y reversión probada (vuelve a la plantilla sin fechas)", r.respaldo && r.rev && r.tras.plan && r.tras.pf && r.tras.l, r.tras));
    // cambio de semana: lo que se vio la semana pasada queda con sus fechas; la semana nueva sin plan sigue la plantilla y se avisa
    const s = await pag.evaluate(()=>{ const pf = planFechas(); Object.keys(pf).forEach(k=>{ if(k>="2027-01-04") delete pf[k]; });   // en un cambio real de semana, la nueva no tiene fechas aún
      S.prefs.planLunes = "2026-12-28"; migraPlanFechas();
      return {pasada: Object.keys(planFechas()).filter(k=>k<"2027-01-04").map(k=>k.slice(0,10)).sort(), copia: S.prefs.planCopiaDe, l: S.prefs.planLunes, n: Object.keys(S.plan).length}; });
    cs.push(chk("cambio de semana: la semana anterior queda guardada con sus fechas y la nueva avisa que sigue la plantilla", s.pasada.length===2 && s.copia==="2026-12-28" && s.l==="2027-01-04" && s.n===2, s));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks:cs, actual:{r, s}};
  },

  async panel_dia_y_presupuesto(nav, base){
    const ctx = await contexto(nav); const {pag, errores} = await abre(ctx, base); const cs = [];
    await arma(pag);
    const r = await pag.evaluate(()=>{ S.prefs.vistaCal = "dia"; S.prefs.diaCal = 0; S.prefs.modoDia = "plan"; ir("semana"); render();
      const p = document.querySelector("#panel-dia"), t = totalesFecha("2027-01-04"), rm = repartoMacros(t.nut);
      const vs = [...p.querySelectorAll(".pd-v")].map(x=>x.textContent.trim());
      const manual = {p: t.nut.prot*4, c: t.nut.carb*4, g: t.nut.gras*9};
      return {circ: p.querySelectorAll(".pd-circ").length, fecha: p.querySelector(".pd-dia").textContent.trim(), vs, kcal: Math.round(t.nut.kcal), prot: Math.round(t.nut.prot),
        rm, manualP: Math.round(manual.p/(manual.p+manual.c+manual.g)*100), comidas: p.querySelectorAll(".pd-com.tarjeta").length, nCom: t.nCom,
        orden: [...p.querySelectorAll(".pd-com .chico:first-child")].map(x=>x.textContent.split("·")[0].trim()),
        pres: !!p.querySelector("#pres-dia"), presTxt: p.querySelector("#pres-dia").innerText}; });
    cs.push(chk("fecha centrada «lunes 4 de enero» y 3 círculos (calorías, proteínas, macros)", /lunes 4 de enero/i.test(r.fecha) && r.circ===3, {fecha:r.fecha, circ:r.circ}));
    cs.push(chk("círculos = totales calculados (kcal y proteína por persona)", r.vs[0].replace(/[^\d]/g,"")===String(r.kcal) && r.vs[1].replace(/[^\d]/g,"")===String(r.prot), {vs:r.vs, kcal:r.kcal, prot:r.prot}));
    cs.push(chk("reparto de macros suma 100 % y coincide con 4/4/9 kcal por gramo", r.rm && r.rm.p + r.rm.c + r.rm.g===100 && r.rm.p===r.manualP, r.rm));
    cs.push(chk("una tarjeta por comida, en orden de horario", r.comidas===r.nCom && r.orden[0]==="Desayuno", r.orden));
    cs.push(chk("recuadro de presupuesto con estimado, pagado, desembolso y proyecciones semana/mes", r.pres && ["Estimado por la plataforma","Recalculado con tus precios pagados","Desembolso efectivo","Proyección de la semana","Proyección de enero"].every(x=>r.presTxt.includes(x)), r.presTxt.slice(0, 400)));
    // Planificado / Consumido
    const c = await pag.evaluate(()=>{ const t = totalesFecha("2027-01-04"), it = t.items.find(x=>x.rec);
      comiPlan("2027-01-04", it.f); const t2 = totalesRegistro("2027-01-04");
      S.prefs.modoDia = "cons"; render(); const v = document.querySelector("#panel-dia .pd-v").textContent.trim();
      const plan2 = totalesFecha("2027-01-04").nut.kcal;
      comiPlan("2027-01-04", it.f); const t3 = totalesRegistro("2027-01-04");
      return {comidaKcal: Math.round(it.pp.kcal), consKcal: Math.round(t2.nut.kcal), v, planIgual: Math.round(plan2)===Math.round(t.nut.kcal), deshacer: t3.nut.kcal===0,
        idemp: S.registro.filter(x=>x.planRef).length}; });
    cs.push(chk("«Lo comí» suma esa comida a Consumido; el círculo cambia; lo planificado no se toca", c.consKcal===c.comidaKcal && c.v.replace(/[^\d]/g,"")===String(c.consKcal) && c.planIgual, c));
    cs.push(chk("«Deshacer» la quita (sin duplicados)", c.deshacer && c.idemp===0, c));
    // compra manual: un precio pagado cambia el costo recalculado, no el estimado ni los nutrientes
    const p = await pag.evaluate(()=>{ const t = totalesFecha("2027-01-04"), it = t.items.find(x=>x.rec && (x.rec.ing||[]).length);
      const ing = it.rec.ing.find(i=>{ const c = capasDe(i.alim); return c.referencia!=null && n(i.g)>0; }); const a = alimento(ing.alim), ref = capasDe(a.id).referencia;
      const antes = {ref: t.costoRef, real: t.costo, kcal: t.nut.kcal, prot: t.nut.prot};
      S.precios.push({id:uid(), alim:a.id, tienda:"Feria Pinto", tipo:"pag", precio: Math.round(ref*1000*0.5), cant:1000, unidad:"g", fecha:"2027-01-04"});
      guardar("precios"); const t2 = totalesFecha("2027-01-04");
      const otras = S.recetas.filter(r=>(r.ing||[]).some(i=>i.alim===a.id)).length;
      S.prefs.modoDia = "plan"; render(); const txt = document.querySelector("#pres-dia").innerText;
      return {alim: a.nombre, antes, despues: {ref: t2.costoRef, real: t2.costo, kcal: t2.nut.kcal, prot: t2.nut.prot}, otras, ahorro: /Ahorro frente a la estimación/.test(txt) || /faltan precios/.test(txt)}; });
    cs.push(chk("precio pagado más barato: baja el costo recalculado; el estimado y los nutrientes no cambian", p.despues.real < p.antes.real && Math.abs(p.despues.ref - p.antes.ref) < 0.01 && p.despues.kcal===p.antes.kcal && p.despues.prot===p.antes.prot, p));
    cs.push(chk("el recuadro muestra el ahorro (o dice que faltan precios para comparar)", p.ahorro, null));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks:cs, actual:{r:{...r, presTxt:r.presTxt.slice(0,600)}, c, p}};
  },

  async caso_practico_seccion_8(nav, base){
    const ctx = await contexto(nav); const {pag, errores} = await abre(ctx, base); const cs = [];
    await pag.evaluate(()=>new Promise(ok=>preparaPlanificador(ok)));
    const r = await pag.evaluate(caso=>{
      const norm = t => sinTildes(String(t||"")).trim();
      const todas = S.recetas;
      const filas = caso.map(c=>{ const exacta = todas.find(r=>norm(r.nombre)===norm(c.nombre)), rec = exacta || (c.repo && todas.find(r=>norm(r.nombre)===norm(c.repo)));
        if(!rec) return {...c, encontrada:false};
        const cr = calculaReceta(rec, null), por = c.porciones, cs = costosReceta(rec, por/(rec.porciones||1)), nu = escalaNut(cr.porPorcion, por);
        return {...c, encontrada:true, nombreExacto: !!exacta, nombreRecetario: rec.nombre, id:rec.id, porcionesReceta: rec.porciones, kcalApp: nu.kcal, protApp: nu.prot, carbApp: nu.carb, grasApp: nu.gras, fibApp: nu.fib,
          costoRef: cs.ref, costoReal: cs.real, faltaPrecio: cs.faltaReal, faltaNut: nu.falta}; });
      // se planifica el 2027-01-05 con 1 persona y se lee el panel
      S.prefs.personas = 1; S.prefs.hogar = {adultos:1, adolescentes:0, ninos:0}; S.prefs.franjas = ["Desayuno","Colación","Almuerzo","Cena"];
      filas.filter(f=>f.encontrada).forEach(f=>ponPlanFecha("2027-01-05", f.franja, {rec:f.id, porciones:f.porciones}));
      const t = totalesFecha("2027-01-05"), rm = repartoMacros(t.nut);
      return {filas, tot:{kcal:t.nut.kcal, prot:t.nut.prot, carb:t.nut.carb, gras:t.nut.gras, fib:t.nut.fib, costo:t.costo, costoRef:t.costoRef, faltaReal:t.faltaReal, falta:t.nut.falta}, rm,
        sumaFilas: filas.reduce((a,f)=>a + (f.kcalApp||0), 0)};
    }, CASO);
    const enc = r.filas.filter(f=>f.encontrada).length;
    cs.push(chk("las 4 recetas existen en el recetario (2 con nombre abreviado en el prompt)", enc===4, r.filas.map(f=>({nombre:f.nombre, recetario:f.nombreRecetario, exacto:f.nombreExacto}))));
    const porFila = r.filas.filter(f=>f.encontrada).map(f=>({franja:f.franja, kcal:[Math.round(f.kcalApp), f.kcal], prot:[Math.round(f.protApp*10)/10, f.prot], costo:[Math.round(f.costoReal), f.costo]}));
    cs.push(chk("cada comida coincide con el prompt (kcal ±1, proteína ±0,1 g)", porFila.length===4 && porFila.every(x=>Math.abs(x.kcal[0]-x.kcal[1])<=1 && Math.abs(x.prot[0]-x.prot[1])<=0.11), porFila));
    cs.push(chk("total del panel = suma de las 4 comidas (consistencia)", Math.abs(r.tot.kcal - r.sumaFilas) < 0.5, {panel:r.tot.kcal, suma:r.sumaFilas}));
    cs.push(chk("reparto de energía suma 100 %", r.rm && r.rm.p + r.rm.c + r.rm.g===100, r.rm));
    const dif = (a, b) => b ? Math.round((a-b)/b*1000)/10 : null;
    const comp = {kcal:[Math.round(r.tot.kcal), CASO_TOT.kcal, dif(r.tot.kcal, CASO_TOT.kcal)], prot:[Math.round(r.tot.prot*10)/10, CASO_TOT.prot, dif(r.tot.prot, CASO_TOT.prot)],
      carb:[Math.round(r.tot.carb*10)/10, CASO_TOT.carb, dif(r.tot.carb, CASO_TOT.carb)], gras:[Math.round(r.tot.gras*10)/10, CASO_TOT.gras, dif(r.tot.gras, CASO_TOT.gras)],
      fib:[Math.round(r.tot.fib*10)/10, CASO_TOT.fib, dif(r.tot.fib, CASO_TOT.fib)], costo:[Math.round(r.tot.costo), CASO_TOT.costo, dif(r.tot.costo, CASO_TOT.costo)],
      reparto:[r.rm, {p:CASO_TOT.pctP, c:CASO_TOT.pctC, g:CASO_TOT.pctG}]};
    // informativo: se compara con la estimación del propietario; no se exige igualdad (los datos del repositorio mandan)
    cs.push(chk("calorías y proteínas del repositorio dentro de ±10 % de la estimación del propietario", Math.abs(comp.kcal[2]) <= 10 && Math.abs(comp.prot[2]) <= 10, comp));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks:cs, actual:{filas:r.filas, tot:r.tot, comparacion:comp}};
  },

  async movil_centrado(nav, base){
    const cs = [], res = [];
    for(const w of [320, 390, 768, 1280]){
      const ctx = await contexto(nav, {width:w, height:900}); const {pag, errores} = await abre(ctx, base);
      await arma(pag);
      for(const vista of ["dia", "mes"]){
        res.push(await pag.evaluate(([w, vista])=>{ S.prefs.vistaCal = vista; S.prefs.diaCal = 0; S.prefs.fechaCal = "2027-01-04"; S.prefs.mesCal = "2027-01"; ir("semana"); render();
          const p = document.querySelector("#panel-dia"), f = p.querySelector(".pd-fecha").getBoundingClientRect(), pr = p.getBoundingClientRect();
          const cir = [...p.querySelectorAll(".pd-circ")].map(x=>x.getBoundingClientRect()), box = p.querySelector("#pres-dia").getBoundingClientRect();
          const alineados = cir.every(c=>Math.abs(c.top - cir[0].top) < 2);
          return {w, vista, hScroll: document.documentElement.scrollWidth > innerWidth + 1, centroFecha: Math.round((f.left+f.right)/2 - (pr.left+pr.right)/2),
            centroBox: Math.round((box.left+box.right)/2 - (pr.left+pr.right)/2), alineados, dentro: cir.every(c=>c.left >= pr.left-1 && c.right <= pr.right+1)}; }, [w, vista]));
      }
      if(errores.length) res.push({w, errores: errores.slice(0,2)});
      await ctx.close();
    }
    cs.push(chk("sin scroll horizontal en 320–1280 px (día y mes)", res.every(r=>!r.hScroll && !r.errores), res));
    cs.push(chk("fecha y recuadro de presupuesto centrados (±6 px)", res.every(r=>r.errores || (Math.abs(r.centroFecha)<=6 && Math.abs(r.centroBox)<=6)), res));
    cs.push(chk("3 círculos alineados en una fila y dentro de la tarjeta", res.every(r=>r.errores || (r.alineados && r.dentro)), res));
    return {checks:cs, actual:{res}};
  },
};

const s = await servidor(), base = `http://127.0.0.1:${s.address().port}`, nav = await chromium.launch();
const salida = {fecha:"2026-12-22", commit:COMMIT, html_sha:sha(path.join(APP, decodeURIComponent(HTML))), snapshot_id:SNAPSHOT_ID, reloj:RELOJ, zona:"America/Santiago",
  navegador:"Chromium "+nav.version(), pruebas:[]};
for(const [id, fn] of Object.entries(PRUEBAS)){
  const t0 = Date.now(); let r;
  try{ r = await fn(nav, base); } catch(e){ r = {checks:[chk("ejecución", false, String(e).slice(0,400))], actual:null}; }
  const status = r.checks.every(c=>c.ok) ? "PASS" : "FAIL";
  salida.pruebas.push({id, status, ms: Date.now()-t0, checks:r.checks, actual:r.actual});
  console.log(id.padEnd(30), status, r.checks.filter(c=>!c.ok).map(c=>c.nombre).join(" | "));
}
salida.resumen = salida.pruebas.reduce((a,p)=>{ a[p.status] = (a[p.status]||0)+1; return a; }, {});
fs.mkdirSync(path.dirname(SALIDA), {recursive:true}); fs.writeFileSync(SALIDA, JSON.stringify(salida, null, 1));
console.log(JSON.stringify(salida.resumen));
await nav.close(); s.close();
