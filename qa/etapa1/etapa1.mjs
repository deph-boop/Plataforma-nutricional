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

import { DatabaseSync } from "node:sqlite";
import { api as apiWorker } from "../../worker/index.js";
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
const HTML_SHA = sha(path.join(APP, "Mi alimentacion v1.4.html"));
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
// espera de avisos: __espera("^Listo") resuelve con el texto del primer aviso que calce (los planificadores son asíncronos)
const ESPERA = () => { window.__espera = patron => new Promise(ok=>{ const re = new RegExp(patron), o = window.avisa;
  window.avisa = m => { o(m); if(re.test(String(m))){ window.avisa = o; ok(String(m)); } }; }); };
async function abre(ctx, base, reloj){
  const pag = await ctx.newPage(); const errores = [], r = new Date(reloj || RELOJ);
  pag.on("pageerror", e=>errores.push(e.message));
  await pag.clock.install({time:r}); await pag.clock.pauseAt(r); await pag.clock.resume();
  await ctx.addInitScript(ESPERA);
  await pag.goto(base + HTML);
  await pag.waitForFunction(()=>typeof S!=="undefined" && S.prefs && S.prefs.planLunes && typeof panelDia==="function");
  return {pag, errores};
}
async function recarga(pag){
  await pag.waitForTimeout(600);   // guardar() escribe a los 250 ms
  await pag.reload(); await pag.waitForFunction(()=>typeof S!=="undefined" && S.prefs && S.prefs.planLunes && typeof panelDia==="function");
}
// ok: true = pasa · false = falla · null = no se pudo ejecutar aquí (el detalle dice BLOCKED o NOT_RUN y por qué)
// recetas sintéticas «del usuario» (con ingredientes reales del catálogo) para los planes heredados de las pruebas
const RECETAS_QA = [{id:"qa-rec-alm", nombre:"Almuerzo QA de siempre", momento:"almuerzo", porciones:1, ing:[]}, {id:"qa-rec-cena", nombre:"Cena QA de siempre", momento:"cena", porciones:1, ing:[]}];
// Servidor de sincronización REAL del repositorio (worker/index.js) sobre SQLite en memoria (imita a D1; no es Cloudflare)
const D1 = (()=>{ const sql = new DatabaseSync(":memory:");
  const stmt = (q, args = []) => ({ bind: (...a) => stmt(q, a), all: async () => ({ results: sql.prepare(q).all(...args) }),
    first: async () => sql.prepare(q).get(...args) ?? null, run: async () => { sql.prepare(q).run(...args); return { success: true }; }, _run(){ sql.prepare(q).run(...args); } });
  return { prepare: q => stmt(q), batch: async l => { sql.exec("BEGIN"); try { l.forEach(x => x._run()); sql.exec("COMMIT"); } catch (e) { sql.exec("ROLLBACK"); throw e; } return []; } }; })();
async function conServidorSync(ctx){
  await ctx.route(/\/api\/(sync|estado)/, async route=>{ const rq = route.request();
    try{ const r = await apiWorker(new Request(rq.url(), {method: rq.method(), headers: rq.headers(), body: ["GET","HEAD"].includes(rq.method()) ? undefined : rq.postData()}), {DB: D1});
      await route.fulfill({status: r.status, headers: {"content-type":"application/json"}, body: await r.text()}); }
    catch(e){ await route.fulfill({status: 500, headers: {"content-type":"application/json"}, body: JSON.stringify({error: String(e.message||e)})}); } });
}
const codigoQA = () => [...crypto.randomBytes(20)].map(x=>"23456789ABCDEFGHJKLMNPQRSTUVWXYZ"[x%32]).join("").match(/.{5}/g).join("-");
const syncQA = p => p.evaluate(async ()=>{ try{ const r = await sincroniza(); return {ok:true, ...r}; }catch(e){ return {ok:false, error:String(e.message||e)}; } });
const chk = (nombre, ok, detalle) => ({nombre, ok: ok===null ? null : !!ok, detalle: detalle===undefined ? null : detalle});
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
    const d = await pag.evaluate(async ()=>{ S.prefs.vistaCal = "mes"; S.prefs.mesCal = "2027-01"; S.prefs.fechaCal = "2027-01-31"; ir("semana"); render();
      cargaSemana("2027-01-25"); const antes = JSON.parse(JSON.stringify(S.plan)), espera = __espera("^(Listo|No pude|No se encontró)");
      document.querySelector('[data-cal-regen="2027-01-31"]').click(); const aviso = await espera;
      const otrosIguales = Object.keys(antes).filter(k=>!k.startsWith("6|")).every(k=>JSON.stringify(antes[k])===JSON.stringify(S.plan[k]));
      return {aviso, otrosIguales, cenaFija: !!(S.plan["6|Cena"] && S.plan["6|Cena"].fijo && S.plan["6|Cena"].rec===antes["6|Cena"].rec),
        cambio: Object.keys(antes).filter(k=>k.startsWith("6|") && !antes[k].fijo).some(k=>(S.plan[k]||{}).rec!==antes[k].rec)}; });
    cs.push(chk("regenerar el 31/01 con el botón del panel: los otros 6 días no cambian, la cena fijada se conserva y el resto del día cambia", /Listo: .*armado de nuevo/.test(d.aviso) && d.otrosIguales && d.cenaFija && d.cambio, d));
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
        pres: !!p.querySelector("#pres-dia"), presTxt: p.querySelector("#pres-dia").innerText,
        t: {costo: t.costo, costoRef: t.costoRef, faltaReal: t.faltaReal},
        num: (()=>{ const at = s => Number(p.querySelector(s).getAttribute(s.slice(1,-1)));
          const fila = tx => { const f = [...p.querySelectorAll("#pres-dia .fila")].find(x=>x.firstElementChild.textContent.includes(tx)); return Number(f.lastElementChild.textContent.replace(/[^\d]/g,"")); };
          return {real: at("[data-pres-dia-real]"), inv: at("[data-pres-dia-inv]"), nuevo: at("[data-pres-dia-nuevo]"), pagado: at("[data-pres-dia-pagado]"),
            ref: Number(p.querySelector("[data-pres-dia-ref]").textContent.replace(/[^\d]/g,"")), semana: fila("Proyección de la semana"), mes: fila("Proyección de enero")}; })(),
        esp: (()=>{ const sum = fs => Math.round(fs.reduce((a,x)=>a+totalesFecha(x).costo, 0)), dig = v => Number(clp(v).replace(/[^\d]/g,""));
          return {ref: dig(t.costoRef), pagado: pagosConfirmados("2027-01-04","2027-01-04").pagado, semana: dig(sum(fechasSemana("2027-01-04"))), mes: dig(sum(F3.diasEntre("2027-01-01","2027-01-31")))}; })()}; });
    cs.push(chk("fecha centrada «lunes 4 de enero» y 3 círculos (calorías, proteínas, macros)", /lunes 4 de enero/i.test(r.fecha) && r.circ===3, {fecha:r.fecha, circ:r.circ}));
    cs.push(chk("círculos = totales calculados (kcal y proteína por persona)", r.vs[0].replace(/[^\d]/g,"")===String(r.kcal) && r.vs[1].replace(/[^\d]/g,"")===String(r.prot), {vs:r.vs, kcal:r.kcal, prot:r.prot}));
    cs.push(chk("reparto de macros suma 100 % y coincide con 4/4/9 kcal por gramo", r.rm && r.rm.p + r.rm.c + r.rm.g===100 && r.rm.p===r.manualP, r.rm));
    cs.push(chk("una tarjeta por comida, en orden de horario", r.comidas===r.nCom && r.orden[0]==="Desayuno", r.orden));
    cs.push(chk("recuadro de presupuesto: costo real, referencia, despensa, por comprar y pagado = valores calculados (no solo textos)", r.pres && r.num.real===Math.round(r.t.costo) && r.num.ref===r.esp.ref && r.num.pagado===r.esp.pagado && Math.abs(r.num.nuevo - Math.max(0, r.num.real - r.num.inv))<=1, {num:r.num, esp:r.esp}));
    cs.push(chk("proyecciones semana y enero = suma de totalesFecha de cada día (cifras en pantalla)", r.num.semana===r.esp.semana && r.num.mes===r.esp.mes, {num:r.num, esp:r.esp}));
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
      const fila = [...document.querySelectorAll("#pres-dia .fila")].find(x=>/Ahorro|Gasto adicional/.test(x.firstElementChild.textContent));
      const comparable = !t2.faltaReal && !t2.faltaRef && t2.usaPagado;
      return {alim: a.nombre, antes, despues: {ref: t2.costoRef, real: t2.costo, kcal: t2.nut.kcal, prot: t2.nut.prot}, otras, comparable,
        ahorroTxt: fila.textContent.trim(), ahorroNum: Number(fila.lastElementChild.textContent.replace(/[^\d]/g,"")), ahorroEsp: Number(clp(Math.abs(Math.round(t2.costo - t2.costoRef))).replace(/[^\d]/g,""))}; });
    cs.push(chk("precio pagado más barato: baja el costo recalculado; el estimado y los nutrientes no cambian", p.despues.real < p.antes.real && Math.abs(p.despues.ref - p.antes.ref) < 0.01 && p.despues.kcal===p.antes.kcal && p.despues.prot===p.antes.prot, p));
    cs.push(chk("ahorro = |costo real − referencia| en pantalla (o «faltan precios» solo si de verdad faltan)", p.comparable ? (/^Ahorro/.test(p.ahorroTxt) && p.ahorroNum===p.ahorroEsp) : /faltan precios|aún no anotas/.test(p.ahorroTxt), {txt:p.ahorroTxt, num:p.ahorroNum, esp:p.ahorroEsp, comparable:p.comparable}));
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
  // ======================= Auditoría E1 (PR #5): pruebas negativas P0 / P1 / P2 =======================
  // Reglas: cada comprobación compara VALORES (montos, fechas, recetas, JSON antes/después) y, donde se puede, pasa por la
  // pantalla (botones, data-*). Que exista un texto o una función no basta para aprobar.

  async e1_p0_migracion_cualquier_dia(nav, base){
    const cs = [], res = [];
    const legado = Object.fromEntries([0,1,2,3,4,5,6].map(i=>[i+"|Almuerzo", {rec:"qa-rec-alm", porciones:1}]));
    for(let d=0; d<7; d++){
      const reloj = `2027-01-${String(4+d).padStart(2,"0")}T10:00:00-03:00`;
      const ctx = await contexto(nav, null, {ma_prefs:{bienvenida:{hecho:true}, presupuesto:40000}, ma_plan:legado, ma_recetas:RECETAS_QA});
      const {pag, errores} = await abre(ctx, base, reloj);
      const r = await pag.evaluate(({leg, d})=>{
        const hoy = hoyISO(), pf = planFechas(), vivos = Object.keys(pf).filter(k=>vivoPF(pf[k]));
        S.prefs.vistaCal = "semana"; ir("semana"); render();
        const aviso = document.querySelector("[data-migra-pasados]"), avisoN = aviso ? Number((aviso.textContent.match(/^\s*(\d+)/)||[])[1]) : 0;
        let panelPasado = null;
        if(d>0){ S.prefs.vistaCal = "mes"; S.prefs.fechaCal = "2027-01-04"; S.prefs.mesCal = "2027-01"; S.prefs.modoDia = "plan"; render();
          panelPasado = {vacio: /no tiene comidas planificadas/.test(document.querySelector("#panel-dia").innerText), tarjetas: document.querySelectorAll("#panel-dia .pd-com.tarjeta").length,
            consumido: document.querySelectorAll("#panel-dia [data-consumido]").length}; }
        return {hoy, pasados: vivos.filter(k=>k.slice(0,10) < hoy).length, futuros: vivos.filter(k=>k.slice(0,10) >= hoy).map(k=>k.slice(0,10)).sort(),
          plantilla: JSON.stringify(S.prefs.planPlantilla)===JSON.stringify(leg), quitados: (S.prefs.planMigrado||{}).diasPasadosSinFecha||0,
          registro: S.registro.length, avisoN, panelPasado, planPasado: Object.keys(S.plan).filter(k=>+k.split("|")[0] < d).length};
      }, {leg:legado, d});
      res.push({dia:d, ...r, errores: errores.slice(0,2)}); await ctx.close();
    }
    const esperados = d => Array.from({length:7-d}, (_,i)=>`2027-01-${String(4+d+i).padStart(2,"0")}`);
    cs.push(chk("migrar en cualquier día (lunes a domingo): 0 fechas pasadas planificadas (ni en el archivo ni en la semana cargada)", res.every(r=>r.pasados===0 && r.planPasado===0), res.map(r=>({dia:r.dia, hoy:r.hoy, pasados:r.pasados, planPasado:r.planPasado}))));
    cs.push(chk("se planifican exactamente hoy y los días que vienen (7 − días pasados, fechas exactas)", res.every(r=>JSON.stringify(r.futuros)===JSON.stringify(esperados(r.dia))), res.map(r=>({dia:r.dia, futuros:r.futuros}))));
    cs.push(chk("la plantilla completa queda guardada sin fecha y se cuenta lo no fechado (= días pasados)", res.every(r=>r.plantilla && r.quitados===r.dia), res.map(r=>({dia:r.dia, plantilla:r.plantilla, quitados:r.quitados}))));
    cs.push(chk("el aviso dice cuántas no se fecharon; un día pasado sale sin comidas y nada aparece consumido", res.every(r=>r.avisoN===r.dia && r.registro===0 && (r.dia===0 || (r.panelPasado.vacio && !r.panelPasado.tarjetas && !r.panelPasado.consumido))), res.map(r=>({dia:r.dia, aviso:r.avisoN, panel:r.panelPasado}))));
    cs.push(chk("sin errores de página", res.every(r=>!r.errores.length), res.filter(r=>r.errores.length)));
    return {checks:cs, actual:{res}};
  },

  async e1_p0_revertir_tras_editar(nav, base){
    const legado = {"0|Almuerzo":{rec:"qa-rec-alm", porciones:1}, "3|Almuerzo":{rec:"qa-rec-alm", porciones:1}, "5|Cena":{rec:"qa-rec-cena", porciones:1}};
    const ctx = await contexto(nav, null, {ma_prefs:{bienvenida:{hecho:true}, presupuesto:40000}, ma_plan:legado, ma_recetas:RECETAS_QA});
    const {pag, errores} = await abre(ctx, base, "2027-01-07T10:00:00-03:00"); const cs = [];   // jueves
    const a = await pag.evaluate(()=>new Promise(ok=>preparaPlanificador(()=>{ const resp = respaldoPlan();
      const cena = S.recetas.find(x=>x.momento==="cena" && compatibilidad(x).ok && x.id!=="qa-rec-cena");
      const alm = S.recetas.find(x=>x.momento==="almuerzo" && compatibilidad(x).ok && x.id!=="qa-rec-alm");
      ponPlanFecha("2027-01-20", "Cena", {rec:cena.id, porciones:1});          // otra semana
      ponPlanFecha("2027-01-07", "Almuerzo", {rec:alm.id, porciones:2});       // hoy, cambiado después de migrar
      ok({resp: !!resp && Number.isFinite(resp.t) && JSON.stringify(resp.plan)!=="{}", cena: cena.id, alm: alm.id}); })));
    await recarga(pag);
    const b = await pag.evaluate(({cena, alm, leg})=>{
      const persiste = (planDeFecha("2027-01-20","Cena")||{}).rec===cena && (planDeFecha("2027-01-07","Almuerzo")||{}).rec===alm;
      const r = revierteMigracionPlan(), g = (S.prefs.planFechasRevertido||{}).planFechas || {};
      const enGuardado = (g["2027-01-20|Cena"]||{}).rec===cena && (g["2027-01-07|Almuerzo"]||{}).rec===alm;
      const volvio = JSON.stringify(S.plan)===JSON.stringify(leg);
      S.prefs.vistaCal = "mes"; S.prefs.mesCal = "2027-01"; S.prefs.fechaCal = "2027-01-07"; ir("semana"); render();
      const aviso = document.querySelector("[data-plan-revertido]"), boton = document.querySelector("[data-plan-recupera]");
      if(boton) boton.click();
      return {persiste, r, enGuardado, volvio, aviso: !!aviso, avisoTxt: aviso ? aviso.textContent.trim().slice(0,160) : null,
        recuperado: {cena:(planDeFecha("2027-01-20","Cena")||{}).rec===cena, alm:(planDeFecha("2027-01-07","Almuerzo")||{}).rec===alm, pendiente: !!S.prefs.planFechasRevertido}};
    }, {...a, leg:legado});
    await recarga(pag);
    const c = await pag.evaluate(({cena, alm})=>({cena:(planDeFecha("2027-01-20","Cena")||{}).rec===cena, alm:(planDeFecha("2027-01-07","Almuerzo")||{}).rec===alm,
      porciones:(planDeFecha("2027-01-07","Almuerzo")||{}).porciones, pasados: Object.keys(planFechas()).filter(k=>vivoPF(planFechas()[k]) && k < "2027-01-07").length}), a);
    // aislamiento: un respaldo de otra cuenta no se aplica
    const d = await pag.evaluate(()=>{ const r = respaldoPlan(); localStorage.setItem("ma_plan_respaldo_f4", JSON.stringify(Object.assign({}, r, {dueno:"cuenta-a"})));
      localStorage.setItem("ma_dueno", "cuenta-b"); const antes = JSON.stringify(planFechas()); const x = revierteMigracionPlan();
      localStorage.removeItem("ma_dueno"); return {x, igual: JSON.stringify(planFechas())===antes}; });
    cs.push(chk("respaldo previo con hora y plan original", a.resp, a));
    cs.push(chk("ediciones posteriores (otra semana y hoy) persisten tras recargar", b.persiste, null));
    cs.push(chk("revertir: vuelve la plantilla original y cuenta las comidas editadas después (≥ 2)", b.r.ok && b.r.posteriores>=2 && b.volvio, b.r));
    cs.push(chk("revertir no pierde nada en silencio: lo editado queda guardado aparte y se avisa en pantalla", b.enGuardado && b.aviso, {aviso:b.avisoTxt}));
    cs.push(chk("«Recuperar» devuelve lo editado después y sigue ahí tras recargar (porciones incluidas)", b.recuperado.cena && b.recuperado.alm && !b.recuperado.pendiente && c.cena && c.alm && c.porciones===2, {b:b.recuperado, c}));
    cs.push(chk("nunca aparecen fechas pasadas planificadas (lunes a miércoles)", c.pasados===0, c));
    cs.push(chk("un respaldo de otra cuenta no se aplica y no cambia nada", d.x.ok===false && /otra cuenta/.test(d.x.motivo) && d.igual, d));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks:cs, actual:{a, b, c, d}};
  },

  async e1_p0_abril_conserva_mayo(nav, base){
    const ctx = await contexto(nav); const {pag, errores} = await abre(ctx, base); const cs = [];
    const a = await pag.evaluate(()=>new Promise(ok=>preparaPlanificador(()=>{
      cargaSemana("2027-05-03"); const r = planificaSemana("equilibrado"); S.plan = r.plan; guardar("plan");
      const alm = S.recetas.find(x=>x.momento==="almuerzo" && compatibilidad(x).ok), cena = S.recetas.filter(x=>x.momento==="cena" && compatibilidad(x).ok)[1];
      ponPlanFecha("2027-05-01", "Almuerzo", {rec:alm.id, porciones:1});            // mayo, en la última semana de abril
      ponPlanFecha("2027-04-14", "Cena", {rec:cena.id, porciones:1, fijo:true});    // fijada en abril
      ponPlanFecha("2027-04-05", "Almuerzo", {rec:alm.id, porciones:3});            // ya planificada en abril
      ponPlanFecha("2027-03-30", "Cena", {rec:cena.id, porciones:1});               // marzo, en la primera semana de abril
      volverSemanaActual();
      const pf = planFechas(), foto = {}; Object.keys(pf).forEach(k=>{ foto[k] = JSON.stringify(pf[k]); });
      ok({foto, n: Object.keys(foto).length, mayo: Object.keys(foto).filter(k=>k.startsWith("2027-05")).length}); })));
    const aviso = await pag.evaluate(()=>{ const p = __espera("^(Listo|Todos|No pude|No se encontró)"); planificaSemanasDelMes("2027-04"); return p; });
    const mira = foto => { const pf = planFechas(), vivo = k => pf[k] && !pf[k].borrado;
      const cambiadas = Object.keys(foto).filter(k=>JSON.stringify(pf[k])!==foto[k]), nuevas = Object.keys(pf).filter(k=>!(k in foto) && vivo(k));
      const dias = new Set(Object.keys(pf).filter(k=>k.startsWith("2027-04") && vivo(k)).map(k=>k.slice(0,10)));
      return {cambiadas, nuevasFuera: nuevas.filter(k=>!k.startsWith("2027-04")), nNuevas: nuevas.length, diasAbril: dias.size,
        may2: S.prefs.franjas.filter(f=>planDeFecha("2027-05-02", f)).length, mar31: S.prefs.franjas.filter(f=>planDeFecha("2027-03-31", f)).length,
        semana: semanaLunes(), fijada: JSON.parse(foto["2027-04-14|Cena"]).rec===(planDeFecha("2027-04-14","Cena")||{}).rec && !!(planDeFecha("2027-04-14","Cena")||{}).fijo}; };
    const b = await pag.evaluate(`(${mira.toString()})(${JSON.stringify(a.foto)})`);
    await recarga(pag);
    const c = await pag.evaluate(`(${mira.toString()})(${JSON.stringify(a.foto)})`);
    cs.push(chk("planificar abril termina con aviso «Listo» (o, si ninguna semana cabe en el presupuesto, «No se encontró…» con las comidas puestas)", /^Listo: \d+ comidas? nuevas?|^No se encontró una alternativa adecuada dentro del presupuesto.* \d+ comidas? nuevas?/.test(aviso), aviso));
    cs.push(chk(`ninguna de las ${a.n} comidas guardadas antes cambia (mayo, marzo, la fijada y la ya planificada de abril)`, b.cambiadas.length===0, b.cambiadas.slice(0,8)));
    cs.push(chk("todo lo nuevo cae en abril (0 comidas nuevas en marzo o mayo; 31/03 y 02/05 siguen vacíos)", b.nNuevas>0 && b.nuevasFuera.length===0 && b.may2===0 && b.mar31===0, {nuevas:b.nNuevas, fuera:b.nuevasFuera.slice(0,5), may2:b.may2, mar31:b.mar31}));
    cs.push(chk("los 30 días de abril quedan con al menos una comida", b.diasAbril===30, b.diasAbril));
    cs.push(chk("vuelve a la semana actual y la fijada 📌 sigue fijada", b.semana==="2027-01-04" && b.fijada, {semana:b.semana, fijada:b.fijada}));
    cs.push(chk("tras recargar: lo mismo (nada de mayo ni marzo cambió, abril sigue completo)", c.cambiadas.length===0 && c.nuevasFuera.length===0 && c.diasAbril===30 && c.nNuevas===b.nNuevas, c));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks:cs, actual:{a:{n:a.n, mayo:a.mayo}, aviso, b, c}};
  },

  async e1_p0_receta_sin_precio(nav, base){
    const ctx = await contexto(nav); const {pag, errores} = await abre(ctx, base); const cs = [];
    await pag.evaluate(()=>new Promise(ok=>preparaPlanificador(ok)));
    const r = await pag.evaluate(async ()=>{
      S.alimentos.push({id:"qa-sin-precio", nombre:"Ingrediente QA sin precio", kcal:120, prot:10, carb:12, gras:3, fib:2, sod:50});
      const base = S.recetas.find(x=>x.momento==="almuerzo" && (x.ing||[]).length>=3 && !calculaReceta(x,null).sinPrecio.length && (x.ing||[]).every(i=>capasDe(i.alim).referencia!=null));
      S.recetas.push({id:"qa:sin-precio", nombre:"Receta QA sin precio", momento:"almuerzo", porciones:1, ing:[{alim:"qa-sin-precio", g:200}]});
      S.recetas.push({id:"qa:mixta", nombre:"Receta QA mixta", momento:"cena", porciones:base.porciones, ing:[...base.ing.map(i=>({...i})), {alim:"qa-sin-precio", g:50}]});
      S.prefs.franjas = ["Almuerzo","Cena"];
      ponPlanFecha("2027-01-05", "Almuerzo", {rec:"qa:sin-precio", porciones:1});
      ponPlanFecha("2027-01-05", "Cena", {rec:"qa:mixta", porciones:1});
      S.prefs.vistaCal = "mes"; S.prefs.mesCal = "2027-01"; S.prefs.fechaCal = "2027-01-05"; S.prefs.modoDia = "plan"; ir("semana"); render();
      const q = s => (document.querySelector(s)||{}).textContent || "";
      const fila = t => { const f = [...document.querySelectorAll("#pres-dia .fila")].find(x=>x.firstElementChild && x.firstElementChild.textContent.includes(t)); return f ? f.lastElementChild.textContent.trim() : null; };
      const plan = {grande: q("#pres-dia .pd-grande").trim(), realAttr: document.querySelector("[data-pres-dia-real]").dataset.presDiaReal, ref: q("[data-pres-dia-ref]").trim(),
        semana: fila("Proyección de la semana"), mes: fila("Proyección de enero"), comA: q('[data-costo-com="2027-01-05|Almuerzo"]'), comC: q('[data-costo-com="2027-01-05|Cena"]'),
        origenA: q('[data-origen-com="2027-01-05|Almuerzo"]'), origenC: q('[data-origen-com="2027-01-05|Cena"]')};
      comiPlan("2027-01-05", "Almuerzo"); comiPlan("2027-01-05", "Cena");
      S.prefs.modoDia = "cons"; render();
      const cons = {valor: q("[data-pres-dia-cons]").trim(), reg: S.registro.filter(x=>x.fecha==="2027-01-05").map(x=>({rec:x.rec, costo:x.costo, falta:x.costoFalta}))};
      FECHA = "2027-01-05"; ir("hoy"); const hoy = q("[data-costo-registro]").trim();
      S.prefs.vistaCal = "semana"; ir("semana"); const semana = q('[data-costo-dia="1"]').trim();
      ir("estadisticas"); const est = (document.querySelector("#vista").innerText.match(/Semana completa \(todo el hogar\)\s*(.+)/)||[])[1] || null;
      const cmp = compraEstimadaSemana();
      ir("presupuesto"); const pend = q("[data-pendiente]").trim();
      ir("semana"); S.prefs.vistaCal = "mes"; render(); document.querySelector('[data-ver-receta="qa:sin-precio"]').click();
      await new Promise(ok=>setTimeout(ok, 300)); const ficha = q("#vista .ficha-costo").trim();
      return {plan, cons, hoy, semana, est, ficha, pendiente: pend, sinPrecioCompra: cmp ? cmp.pendienteSinPrecio : null};
    });
    const cero = t => /(^|[^\d.,])\$\s?0(?![\d.,])/.test(String(t||""));
    const exacto = t => /^\$\s?[\d.]+$/.test(String(t||"").trim());
    cs.push(chk("Planificado: el costo del día dice «≥» y no tiene valor exacto (data vacío)", /^≥ \$/.test(r.plan.grande) && r.plan.realAttr==="", {grande:r.plan.grande, attr:r.plan.realAttr}));
    cs.push(chk("ninguna cifra de costo del día ni proyección muestra $0 ni un total exacto", [r.plan.grande, r.plan.ref, r.plan.semana, r.plan.mes].every(t=>!cero(t) && !exacto(t)), {ref:r.plan.ref, semana:r.plan.semana, mes:r.plan.mes}));
    cs.push(chk("tarjeta de la receta sin precio: «sin precio» en referencia y en tus precios; la mixta «≥»", (r.plan.comA.match(/sin precio/g)||[]).length===2 && (r.plan.comC.match(/≥ \$/g)||[]).length>=2, {A:r.plan.comA, C:r.plan.comC}));
    cs.push(chk("origen del precio visible: «1 sin precio» en la receta sin precio", /1 sin precio/.test(r.plan.origenA) && /sin precio/.test(r.plan.origenC), {A:r.plan.origenA, C:r.plan.origenC}));
    cs.push(chk("Consumido: el registro queda marcado incompleto y se muestra «≥», no $0", r.cons.reg.length===2 && r.cons.reg.every(x=>x.falta===true) && /^≥ \$/.test(r.cons.valor), r.cons));
    cs.push(chk("pantalla Hoy (registro del día): «≥», no exacto", /^≥ \$/.test(r.hoy), r.hoy));
    cs.push(chk("vista Semana (costo del martes) y Estadísticas: «≥», no exacto", /^≥ \$/.test(r.semana) && /^≥ \$/.test(String(r.est||"").trim()), {semana:r.semana, est:r.est}));
    cs.push(chk("compra/presupuesto: lo pendiente avisa precio faltante («≥» o sin calcular)", r.sinPrecioCompra>0 && (/≥/.test(r.pendiente) || /no se pudo/.test(r.pendiente)), {pendiente:r.pendiente, sinPrecio:r.sinPrecioCompra}));
    cs.push(chk("ficha de la receta: «sin precio», no $0", /sin precio/.test(r.ficha) && !cero(r.ficha), r.ficha));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks:cs, actual:r};
  },

  async e1_p0_eliminados_y_precios_invalidos(nav, base){
    const ctx = await contexto(nav); const {pag, errores} = await abre(ctx, base); const cs = [];
    await pag.evaluate(()=>new Promise(ok=>preparaPlanificador(ok)));
    const r = await pag.evaluate(()=>{
      S.alimentos.push({id:"qa-inv", nombre:"Ingrediente QA precio inválido", kcal:100, prot:5, carb:10, gras:1, fib:1, sod:10});
      const p = (o) => Object.assign({id:uid(), alim:"qa-inv", tienda:"Feria Pinto", tipo:"pag", cant:1000, unidad:"g", fecha:"2027-01-03"}, o);
      S.precios.push(p({precio:"abc"}), p({precio:0}), p({precio:-500}), p({precio:1000, cant:0}), p({tipo:"ref", precio:NaN}), p({tipo:"ref", precio:"$"}));
      const base = S.recetas.find(x=>x.momento==="almuerzo" && (x.ing||[]).length>=3 && !calculaReceta(x,null).sinPrecio.length && (x.ing||[]).every(i=>capasDe(i.alim).referencia!=null));
      S.recetas.push({id:"qa:eliminado", nombre:"Receta QA con ingrediente eliminado", momento:"almuerzo", porciones:base.porciones, ing:[...base.ing.map(i=>({...i})), {alim:"alimento-que-ya-no-existe", g:80}]});
      S.recetas.push({id:"qa:invalido", nombre:"Receta QA precio inválido", momento:"cena", porciones:1, ing:[{alim:"qa-inv", g:150}]});
      S.prefs.franjas = ["Almuerzo","Cena"]; guardar("precios","prefs");
      ponPlanFecha("2027-01-06", "Almuerzo", {rec:"qa:eliminado", porciones:1});
      ponPlanFecha("2027-01-06", "Cena", {rec:"qa:invalido", porciones:1});
      S.prefs.vistaCal = "mes"; S.prefs.mesCal = "2027-01"; S.prefs.fechaCal = "2027-01-06"; S.prefs.modoDia = "plan"; ir("semana"); render();
      const ce = costosReceta(receta("qa:eliminado"), 1/(receta("qa:eliminado").porciones||1)), ci = costosReceta(receta("qa:invalido"), 1), cap = capasDe("qa-inv");
      const t = totalesFecha("2027-01-06"), txt = document.querySelector("#panel-dia").innerText, q = s => (document.querySelector(s)||{}).textContent || "";
      return {ce, ci, cap, falta: t.nut.falta, kcal: q("#panel-dia .pd-v").trim(), lista: [...document.querySelectorAll("#panel-dia details li")].map(x=>x.textContent).filter(x=>/eliminado/.test(x)),
        comA: q('[data-costo-com="2027-01-06|Almuerzo"]'), comC: q('[data-costo-com="2027-01-06|Cena"]'), origenA: q('[data-origen-com="2027-01-06|Almuerzo"]'),
        nan: /NaN|undefined|Infinity/.test(txt), grande: q("#pres-dia .pd-grande").trim(),
        porGramo: S.precios.filter(x=>x.alim==="qa-inv").map(x=>costoPorGramo(x))};
    });
    cs.push(chk("ingrediente eliminado: el costo queda incompleto (no se salta en silencio) y su origen dice «1 ingrediente eliminado»", r.ce.faltaReal>=1 && r.ce.faltaRef>=1 && r.ce.origen.eliminado===1 && /1 ingrediente eliminado/.test(r.origenA), {ce:r.ce, origen:r.origenA}));
    cs.push(chk("ingrediente eliminado: calorías y macros del día marcados «≥» y la lista lo muestra", r.falta.includes("kcal") && r.falta.includes("prot") && /^≥/.test(r.kcal) && r.lista.length===1, {falta:r.falta, kcal:r.kcal, lista:r.lista}));
    cs.push(chk("6 precios inválidos (texto, 0, negativo, cantidad 0, NaN, «$») = desconocidos, nunca $0", r.porGramo.length===6 && r.porGramo.every(x=>x===null) && r.cap.referencia===null && r.cap.pagado===null && r.cap.promedio===null, {porGramo:r.porGramo, cap:r.cap}));
    cs.push(chk("receta con solo precios inválidos: «sin precio» en sus dos costos", r.ci.faltaReal===1 && r.ci.faltaRef===1 && (r.comC.match(/sin precio/g)||[]).length===2, {ci:r.ci, C:r.comC}));
    cs.push(chk("el día dice «≥» y no aparece NaN, undefined ni Infinity", /^≥ \$/.test(r.grande) && !r.nan, {grande:r.grande, nan:r.nan}));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks:cs, actual:r};
  },

  async e1_p0_compras_sin_duplicar(nav, base){
    const ctx = await contexto(nav); let {pag, errores} = await abre(ctx, base); const cs = [];
    const a = await pag.evaluate(()=>{ const r = [registraGasto({fecha:"2027-01-05", monto:12000, ref:"boleta:QA-A", desc:"Compra A"}),
        registraGasto({fecha:"2027-01-05", monto:8000, ref:"boleta:QA-B", desc:"Compra B"}),
        registraGasto({fecha:"2027-01-05", monto:12000, ref:"boleta:QA-A", desc:"Compra A otra vez"}),
        registraGasto({fecha:"2027-01-05", monto:500, desc:"Pan"}), registraGasto({fecha:"2027-01-05", monto:500, desc:"Pan"})];
      S.prefs.presMeses = Object.assign({}, S.prefs.presMeses, {"2027-01": {monto:300000, reserva:10}}); guardar("prefs"); return r; });
    await recarga(pag);
    const b = await pag.evaluate(()=>{ S.prefs.vistaCal = "mes"; S.prefs.mesCal = "2027-01"; S.prefs.fechaCal = "2027-01-05"; ir("semana"); render();
      const d = s => Number(document.querySelector(s).getAttribute(s.slice(1,-1)));
      return {dia: d("[data-pres-dia-pagado]"), mes: d("[data-pres-dia-pagado-mes]"), saldo: d("[data-pres-dia-saldo]"), gastos: gastos().length,
        repetidos: (S.prefs.gastosRepetidos||[]).length, semana: pagosConfirmados("2027-01-04","2027-01-10").pagado, otroDia: pagosConfirmados("2027-01-06","2027-01-06").pagado}; });
    cs.push(chk("la misma boleta dos veces se rechaza; dos compras a mano iguales sí se anotan", JSON.stringify(a)==="[true,true,false,true,true]", a));
    cs.push(chk("pagado del día = 12.000 + 8.000 + 500 + 500 = 21.000 (tras recargar)", b.dia===21000 && b.gastos===4 && b.repetidos===1, b));
    cs.push(chk("pagado de enero = 21.000 y saldo = 270.000 − 21.000 = 249.000; otro día = 0", b.mes===21000 && b.saldo===249000 && b.otroDia===0 && b.semana===21000, b));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks:cs, actual:{a, b}};
  },

  async e1_p0_sincronizacion_y_cuentas(nav, base){
    const cs = [];
    // 1) dos equipos de la MISMA cuenta, con el servidor real del repositorio (D1 imitado en SQLite) y el reloj de B
    //    3 días ATRASADO (Etapa 2: la hora del equipo ya no decide; antes esta prueba suponía relojes iguales)
    const ctxA = await contexto(nav); await conServidorSync(ctxA); const A = await abre(ctxA, base);
    await arma(A.pag);
    const cod = codigoQA();
    await A.pag.evaluate(c=>{ SYNC = {codigo:c}; SYNC_GEN++; guardaSync(); }, cod); const s0 = await syncQA(A.pag);
    const ctxB = await contexto(nav); await conServidorSync(ctxB); const B = await abre(ctxB, base, "2027-01-01T10:00:00-03:00");
    await B.pag.evaluate(c=>{ SYNC = {codigo:c, inicial:true}; SYNC_GEN++; guardaSync(); }, cod); const s1 = await syncQA(B.pag);
    const eA = await A.pag.evaluate(()=>{ const x = S.recetas.find(r=>r.momento==="almuerzo" && compatibilidad(r).ok); ponPlanFecha("2027-01-11", "Almuerzo", {rec:x.id, porciones:1});
      registraGasto({fecha:"2027-01-04", monto:7000, ref:"boleta:EQUIPO-A"}); guardar("prefs"); return x.id; });
    await A.pag.waitForTimeout(5);
    await B.pag.evaluate(()=>new Promise(ok=>preparaPlanificador(ok)));
    const eB = await B.pag.evaluate(()=>{ const x = S.recetas.filter(r=>r.momento==="cena" && compatibilidad(r).ok)[2]; ponPlanFecha("2027-01-18", "Cena", {rec:x.id, porciones:1});
      const borra = S.prefs.franjas.find(f=>planDeFecha("2027-01-05", f)); ponPlanFecha("2027-01-05", borra, null);
      registraGasto({fecha:"2027-01-04", monto:3000, ref:"boleta:EQUIPO-B"}); guardar("prefs"); cargaSemana("2027-01-18"); return {rec:x.id, borra}; });
    const ss = [s0, s1, await syncQA(A.pag), await syncQA(B.pag), await syncQA(A.pag)];
    const lee = pag => pag.evaluate(()=>{ const pf = planFechas(), vivos = {};
      Object.keys(pf).sort().forEach(k=>{ if(vivoPF(pf[k])) vivos[k] = pf[k].rec; });
      return {vivos, lunes: S.prefs.planLunes, pagado: pagosConfirmados("2027-01-04","2027-01-04").pagado, gastos: gastos().map(g=>g.ref).sort()}; });
    const mA = await lee(A.pag), mB = await lee(B.pag);
    cs.push(chk("cinco sincronizaciones reales (crear, conectar, A, B, A) sin error; reloj de B 3 días atrás", ss.every(x=>x.ok), ss));
    cs.push(chk("tras sincronizar, los dos equipos tienen exactamente el mismo plan por fecha", JSON.stringify(mA.vivos)===JSON.stringify(mB.vivos), {nA:Object.keys(mA.vivos).length, nB:Object.keys(mB.vivos).length}));
    cs.push(chk("se conservan las dos ediciones (11/01 de A y 18/01 de B) y el borrado del 05/01 de B", mA.vivos["2027-01-11|Almuerzo"]===eA && mA.vivos["2027-01-18|Cena"]===eB.rec && !mA.vivos["2027-01-05|"+eB.borra], {eA, eB}));
    cs.push(chk("cada equipo sigue mirando su semana (A 04/01, B 18/01): la vista no se copia", mA.lunes==="2027-01-04" && mB.lunes==="2027-01-18", {A:mA.lunes, B:mB.lunes}));
    cs.push(chk("gastos de los dos equipos se suman sin duplicar ni perder (7.000 + 3.000)", mA.pagado===10000 && mB.pagado===10000 && JSON.stringify(mA.gastos)===JSON.stringify(mB.gastos), {A:mA, B:mB.gastos}));
    await ctxB.close();
    // 2) dos CUENTAS en el mismo equipo (servidor de cuentas simulado en /api/auth/yo): los datos no se mezclan
    let usuario = "ana";
    await ctxA.route("**/api/auth/yo", r=>r.fulfill({status:200, contentType:"application/json", body: JSON.stringify({usuario, rol:"usuario"})}));
    const listo = async pag => { await pag.waitForFunction(()=>typeof S!=="undefined" && S.prefs && S.prefs.planLunes && typeof panelDia==="function"); await pag.waitForTimeout(1200);
      await pag.waitForFunction(()=>typeof S!=="undefined" && S.prefs && S.prefs.planLunes && typeof panelDia==="function"); };
    await A.pag.reload(); await listo(A.pag);
    const ana = await A.pag.evaluate(()=>({dueno: localStorage.getItem("ma_dueno"), alm11: (planDeFecha("2027-01-11","Almuerzo")||{}).rec || null, gastos: gastos().length}));
    usuario = "beto"; await A.pag.reload(); await A.pag.waitForFunction(()=>localStorage.getItem("ma_dueno")==="beto", null, {timeout:15000}); await listo(A.pag);
    const beto = await A.pag.evaluate(()=>new Promise(ok=>preparaPlanificador(()=>{ const r = {dueno: localStorage.getItem("ma_dueno"), alm11: (planDeFecha("2027-01-11","Almuerzo")||{}).rec || null, gastos: gastos().length,
        anaGuardada: Object.keys(localStorage).filter(k=>k.startsWith("ma@ana|")).length, respaldoAna: !!localStorage.getItem("ma@ana|plan_respaldo_f4")};
      const x = S.recetas.filter(z=>z.momento==="cena" && compatibilidad(z).ok)[3]; ponPlanFecha("2027-01-12", "Cena", {rec:x.id, porciones:1}); guardaPendienteYa(); r.cena12 = x.id; ok(r); })));
    usuario = "ana"; await A.pag.reload(); await A.pag.waitForFunction(()=>localStorage.getItem("ma_dueno")==="ana", null, {timeout:15000}); await listo(A.pag);
    const ana2 = await A.pag.evaluate(()=>({dueno: localStorage.getItem("ma_dueno"), alm11: (planDeFecha("2027-01-11","Almuerzo")||{}).rec || null, cena12: (planDeFecha("2027-01-12","Cena")||{}).rec || null,
      gastos: gastos().length, betoGuardado: Object.keys(localStorage).filter(k=>k.startsWith("ma@beto|")).length}));
    cs.push(chk("cuenta ana: es dueña de los datos del equipo y ve su plan y sus gastos", ana.dueno==="ana" && ana.alm11===eA && ana.gastos===2, ana));
    cs.push(chk("entra beto en el mismo equipo: no ve nada de ana (plan ni gastos); lo de ana queda guardado aparte con su respaldo", beto.dueno==="beto" && beto.alm11===null && beto.gastos===0 && beto.anaGuardada>0 && beto.respaldoAna, beto));
    cs.push(chk("vuelve ana: recupera exactamente lo suyo y no ve la cena que planificó beto", ana2.dueno==="ana" && ana2.alm11===eA && ana2.cena12===null && ana2.gastos===2 && ana2.betoGuardado>0, ana2));
    cs.push(chk("sincronización con el D1 REAL de Cloudflare", null, "NOT_RUN: este entorno no llega a Cloudflare; la parte 1 usa el código real del servidor (worker/index.js) con SQLite en memoria"));
    cs.push(chk("sin errores de página", !A.errores.length && !B.errores.length, [...A.errores, ...B.errores].slice(0,3)));
    await ctxA.close(); return {checks:cs, actual:{mA:{n:Object.keys(mA.vivos).length, lunes:mA.lunes, pagado:mA.pagado}, mB:{lunes:mB.lunes, pagado:mB.pagado}, ana, beto, ana2}};
  },

  async e1_p1_completar_mes_parcial(nav, base){
    const ctx = await contexto(nav); const {pag, errores} = await abre(ctx, base); const cs = [];
    await arma(pag);
    const a = await pag.evaluate(()=>{ const c = S.recetas.filter(x=>x.momento==="cena" && compatibilidad(x).ok)[0], al = S.recetas.filter(x=>x.momento==="almuerzo" && compatibilidad(x).ok)[2];
      ponPlanFecha("2027-01-20", "Cena", {rec:c.id, porciones:1, fijo:true}); ponPlanFecha("2027-01-21", "Almuerzo", {rec:al.id, porciones:2});
      ponPlanFecha("2026-12-30", "Cena", {rec:c.id, porciones:1}); ponPlanFecha("2027-02-01", "Almuerzo", {rec:al.id, porciones:1});
      const pf = planFechas(), foto = {}; Object.keys(pf).forEach(k=>{ foto[k] = JSON.stringify(pf[k]); });
      S.prefs.vistaCal = "mes"; S.prefs.mesCal = "2027-01"; S.prefs.fechaCal = "2027-01-04"; ir("semana"); render();
      const b = document.querySelector("[data-mes-planifica]"); return {foto, boton: b ? b.textContent.trim() : null}; });
    const aviso = await pag.evaluate(()=>{ const p = __espera("^(Listo|Todos|No pude|No se encontró)"); document.querySelector("[data-mes-planifica]").click(); return p; });
    const b = await pag.evaluate(foto=>{ const pf = planFechas(), vivo = k => pf[k] && !pf[k].borrado;
      const cambiadas = Object.keys(foto).filter(k=>JSON.stringify(pf[k])!==foto[k]), nuevas = Object.keys(pf).filter(k=>!(k in foto) && vivo(k));
      const dias = new Set(Object.keys(pf).filter(k=>k>="2027-01-04" && k<"2027-02" && vivo(k)).map(k=>k.slice(0,10)));
      render(); const boton = document.querySelector("[data-mes-planifica]");
      return {cambiadas, nuevas: nuevas.length, fuera: nuevas.filter(k=>!(k>="2027-01-04" && k<"2027-02")), dias: dias.size, ene1a3: ["2027-01-01","2027-01-02","2027-01-03"].reduce((a,x)=>a+S.prefs.franjas.filter(f=>planDeFecha(x,f)).length, 0),
        fija: !!(planDeFecha("2027-01-20","Cena")||{}).fijo, boton: boton ? boton.textContent.trim() : null}; }, a.foto);
    cs.push(chk("el botón dice cuántas comidas faltan y solo del mes", /Completar \d+ comidas? sin plan de enero/.test(a.boton||""), a.boton));
    cs.push(chk("completar: nada de lo ya planificado cambia (la fijada 📌, la de 2 porciones, la semana armada, diciembre y febrero)", b.cambiadas.length===0 && b.fija, b.cambiadas.slice(0,6)));
    cs.push(chk("solo se agregan comidas del 4 al 31 de enero; del 1 al 3 (ya pasaron), diciembre y febrero quedan igual", b.nuevas>0 && b.fuera.length===0 && b.ene1a3===0, {nuevas:b.nuevas, fuera:b.fuera.slice(0,5), ene1a3:b.ene1a3}));
    cs.push(chk("los 28 días que vienen de enero quedan con plan", b.dias===28, b.dias));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks:cs, actual:{aviso, boton:a.boton, b}};
  },

  async e1_p1_regenera_un_dia_con_vacios(nav, base){
    const ctx = await contexto(nav); const {pag, errores} = await abre(ctx, base); const cs = [];
    await arma(pag);
    const a = await pag.evaluate(()=>{ ["2027-01-08","2027-01-09","2027-01-10"].forEach(fe=>S.prefs.franjas.forEach(f=>ponPlanFecha(fe, f, null)));   // vie–dom vacíos
      const c = planDeFecha("2027-01-05","Cena"); if(c) ponPlanFecha("2027-01-05", "Cena", Object.assign({}, c, {fijo:true}));
      const antes = JSON.parse(JSON.stringify(S.plan));
      S.prefs.vistaCal = "dia"; S.prefs.diaCal = 1; S.prefs.modoDia = "plan"; ir("semana"); render();
      return {antes, boton: !!document.querySelector('[data-cal-regen="2027-01-05"]')}; });
    const aviso = await pag.evaluate(()=>{ const p = __espera("^(Listo|No pude|No se encontró)"); document.querySelector('[data-cal-regen="2027-01-05"]').click(); return p; });
    const b = await pag.evaluate(antes=>{ const ahora = S.plan, dia = k => +k.split("|")[0];
      const otros = Object.keys(antes).filter(k=>dia(k)!==1).every(k=>JSON.stringify(antes[k])===JSON.stringify(ahora[k])) && Object.keys(ahora).filter(k=>dia(k)!==1).length===Object.keys(antes).filter(k=>dia(k)!==1).length;
      const vacios = Object.keys(ahora).filter(k=>dia(k)>=4).length;
      const cambiados = Object.keys(antes).filter(k=>dia(k)===1 && !antes[k].fijo).filter(k=>(ahora[k]||{}).rec!==antes[k].rec).length;
      return {otros, vacios, fija: antes["1|Cena"] ? (ahora["1|Cena"]||{}).rec===antes["1|Cena"].rec && ahora["1|Cena"].fijo : null, cambiados, noFijos: Object.keys(antes).filter(k=>dia(k)===1 && !antes[k].fijo).length}; }, a.antes);
    cs.push(chk("el botón del panel «Volver a armar este día» funciona (aviso «Listo»)", a.boton && /Listo: .*armado de nuevo/.test(aviso), aviso));
    cs.push(chk("los otros días planificados no cambian", b.otros, b));
    cs.push(chk("viernes a domingo (vacíos) siguen vacíos: regenerar un día no llena otros", b.vacios===0, b.vacios));
    cs.push(chk("la cena fijada 📌 del martes se conserva y el resto del martes cambia", b.fija===true && b.cambiados>0, b));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks:cs, actual:{aviso, b}};
  },

  async e1_p1_mover_entre_meses_y_anios(nav, base){
    const ctx = await contexto(nav); const {pag, errores} = await abre(ctx, base); const cs = [];
    await arma(pag);
    const mueve = (de, a, f) => pag.evaluate(async ([de, a, f])=>{ S.prefs.vistaCal = "mes"; S.prefs.mesCal = de.slice(0,7); S.prefs.fechaCal = de; S.prefs.modoDia = "plan"; ir("semana"); render();
      const rec = (planDeFecha(de, f)||{}).rec; document.querySelector(`[data-cal-mueve="${de}|${f}"]`).click();
      document.querySelector("#mv-fecha").value = a; document.querySelector("#mv-franja").value = f; document.querySelector("#mv-si").click();
      return rec; }, [de, a, f]);
    const r1 = await mueve("2027-01-06", "2028-02-29", "Almuerzo");   // a otro año, día bisiesto
    const r2 = await mueve("2027-01-07", "2027-12-31", "Cena");       // a otro mes del mismo año
    await recarga(pag);
    const b = await pag.evaluate(()=>{ const g = (fe, f) => (planDeFecha(fe, f)||{}).rec || null;
      S.prefs.vistaCal = "mes"; S.prefs.mesCal = "2028-02"; S.prefs.fechaCal = "2028-02-29"; ir("semana"); render();
      const cel = document.querySelector('[data-fecha-cal="2028-02-29"]');
      return {feb29: g("2028-02-29","Almuerzo"), ene6: g("2027-01-06","Almuerzo"), dic31: g("2027-12-31","Cena"), ene7: g("2027-01-07","Cena"),
        punto: cel ? (cel.querySelector(".mc-p").textContent.match(/●/g)||[]).length : null, tarjeta: document.querySelectorAll("#panel-dia .pd-com.tarjeta").length,
        sobra: !!(planDeFecha("2028-02-29","Almuerzo")||{}).sobraDe}; });
    cs.push(chk("mover a otro año (29/02/2028) y recargar: está en el destino y ya no en el origen", b.feb29===r1 && b.ene6===null, {r1, b}));
    cs.push(chk("mover a otro mes (31/12/2027) y recargar: está en el destino y ya no en el origen", b.dic31===r2 && b.ene7===null, {r2, b}));
    cs.push(chk("el mes de febrero 2028 muestra el punto y el panel la tarjeta del 29", b.punto>=1 && b.tarjeta>=1 && !b.sobra, b));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks:cs, actual:{r1, r2, b}};
  },

  async e1_p1_cambiar_receta_consumida(nav, base){
    const ctx = await contexto(nav); const {pag, errores} = await abre(ctx, base); const cs = [];
    await arma(pag);
    const r = await pag.evaluate(()=>{ S.prefs.vistaCal = "mes"; S.prefs.mesCal = "2027-01"; S.prefs.fechaCal = "2027-01-04"; S.prefs.modoDia = "plan"; ir("semana"); render();
      const t = totalesFecha("2027-01-04"), it = t.items.find(x=>x.rec && x.f!=="Ensalada"), k = "2027-01-04|"+it.f;
      document.querySelector(`[data-cal-comi="${k}"]`).click();                       // ✓ Lo comí (pantalla)
      const reg = JSON.stringify(S.registro.find(x=>x.planRef===k)), consAntes = totalesRegistro("2027-01-04").nut.kcal;
      const otra = S.recetas.find(x=>x.momento===it.rec.momento && compatibilidad(x).ok && x.id!==it.rec.id);
      ponPlanFecha("2027-01-04", it.f, {rec:otra.id, porciones:1}); render();
      const card = document.querySelector(`[data-cal-comi="${k}"]`).closest(".pd-com");
      const tras = {consumido: !!card.querySelector("[data-consumido]"), otro: !!card.querySelector("[data-registro-otro]"), boton: document.querySelector(`[data-cal-comi="${k}"]`).textContent.trim(),
        reg: JSON.stringify(S.registro.find(x=>x.planRef===k && x.rec===it.rec.id))===reg, cons: totalesRegistro("2027-01-04").nut.kcal===consAntes, regPlan: regPlan("2027-01-04", it.f)};
      document.querySelector(`[data-cal-comi="${k}"]`).click();                       // ahora sí se come la nueva
      const dos = S.registro.filter(x=>x.planRef===k).map(x=>x.rec);
      document.querySelector(`[data-cal-comi="${k}"]`).click();                       // deshacer: solo quita la nueva
      const fin = S.registro.filter(x=>x.planRef===k).map(x=>x.rec);
      return {vieja: it.rec.id, nueva: otra.id, tras, dos, fin};
    });
    cs.push(chk("la receta nueva en el mismo espacio NO aparece consumida (botón «✓ Lo comí»)", !r.tras.consumido && r.tras.regPlan===null && /Lo comí/.test(r.tras.boton) && !/Deshacer/.test(r.tras.boton), r.tras));
    cs.push(chk("el registro histórico de la receta anterior queda intacto y se avisa en la tarjeta", r.tras.reg && r.tras.cons && r.tras.otro, r.tras));
    cs.push(chk("comer la nueva suma un segundo registro; «Deshacer» quita solo el de la nueva", JSON.stringify(r.dos)===JSON.stringify([r.vieja, r.nueva]) && JSON.stringify(r.fin)===JSON.stringify([r.vieja]), {dos:r.dos, fin:r.fin}));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks:cs, actual:r};
  },

  async e1_p1_presupuesto_enero_febrero(nav, base){
    const ctx = await contexto(nav); const {pag, errores} = await abre(ctx, base); const cs = [];
    const a = await pag.evaluate(()=>{ ir("presupuesto");
      const pon = (v) => { const i = document.querySelector('[data-pres-mes="monto"]'); i.value = v; i.dispatchEvent(new Event("change", {bubbles:true})); };
      const mesVisto = () => (document.querySelector("#vista").innerText.match(/(enero|febrero|marzo) 2027/)||[])[0];
      pon("300000"); const m1 = mesVisto();
      const sig = [...document.querySelectorAll("[data-pm-mes]")].find(b=>b.dataset.pmMes==="2027-02"); sig.click(); pon("200000"); const m2 = mesVisto();
      return {m1, m2, pm: JSON.parse(JSON.stringify(S.prefs.presMeses))}; });
    await recarga(pag);
    const b = await pag.evaluate(()=>{ const lee = fe => { S.prefs.vistaCal = "mes"; S.prefs.mesCal = fe.slice(0,7); S.prefs.fechaCal = fe; ir("semana"); render();
        const m = document.querySelector("[data-pres-dia-monto]"); return {monto: m ? Number(m.dataset.presDiaMonto) : null, sinMes: !!document.querySelector("[data-pres-dia-sin-mes]")}; };
      return {ene: lee("2027-01-10"), feb: lee("2027-02-10"), mar: lee("2027-03-10"), ene28: lee("2028-01-10"), pm: S.prefs.presMeses}; });
    cs.push(chk("se ingresan en pantalla dos presupuestos distintos (enero 300.000 y febrero 200.000)", a.pm["2027-01"].monto===300000 && a.pm["2027-02"].monto===200000, a));
    cs.push(chk("10/01/2027: 270.000 ÷ 31 días = 8.709 (+1 por el resto) → 8.710", b.ene.monto===8710, b.ene));
    cs.push(chk("10/02/2027: 180.000 ÷ 28 días = 6.428 (+1 por el resto) → 6.429", b.feb.monto===6429, b.feb));
    cs.push(chk("marzo 2027 y enero 2028 no heredan presupuesto (se usa el semanal y se avisa)", b.mar.monto===null && b.mar.sinMes && b.ene28.monto===null && b.ene28.sinMes, {mar:b.mar, ene28:b.ene28}));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks:cs, actual:{a, b}};
  },

  async e1_p1_costo_historico(nav, base){
    const ctx = await contexto(nav); const {pag, errores} = await abre(ctx, base); const cs = [];
    await arma(pag);
    const r = await pag.evaluate(()=>{ S.prefs.vistaCal = "mes"; S.prefs.mesCal = "2027-01"; S.prefs.fechaCal = "2027-01-04"; S.prefs.modoDia = "plan"; ir("semana"); render();
      const t = totalesFecha("2027-01-04"), it = t.items.find(x=>x.rec && !x.cs.faltaReal && (x.rec.ing||[]).some(i=>capasDe(i.alim).referencia!=null));
      comiPlan("2027-01-04", it.f); const reg = S.registro.find(x=>x.planRef==="2027-01-04|"+it.f), antes = {costo:reg.costo, ref:reg.costoRef, plan:t.costo, nPrecios:S.precios.length};
      const ing = it.rec.ing.find(i=>capasDe(i.alim).referencia!=null && n(i.g)>0), ref = capasDe(ing.alim).referencia;
      S.precios.push({id:uid(), alim:ing.alim, tienda:"Feria Pinto", tipo:"pag", precio: Math.round(ref*1000*0.4), cant:1000, unidad:"g", fecha:"2027-01-04"}); guardar("precios");
      const t2 = totalesFecha("2027-01-04"); S.prefs.modoDia = "cons"; render();
      const cons = document.querySelector("[data-pres-dia-cons]").textContent.trim(); S.prefs.modoDia = "plan"; render();
      const origen = document.querySelector(`[data-origen-com="2027-01-04|${it.f}"]`).textContent;
      return {antes, despues:{costo:reg.costo, ref:reg.costoRef, plan:t2.costo, nPrecios:S.precios.length}, cons, esperadoCons: clp(reg.costo), origen}; });
    cs.push(chk("un precio nuevo baja el costo planificado de ese día", r.despues.plan < r.antes.plan, r));
    cs.push(chk("el costo ya anotado como comido NO cambia (histórico) y la pantalla muestra ese mismo valor", r.despues.costo===r.antes.costo && r.despues.ref===r.antes.ref && r.cons===r.esperadoCons, r));
    cs.push(chk("el precio anterior se conserva (se agrega uno, no se reemplaza) y el origen dice «pagado por ti»", r.despues.nPrecios===r.antes.nPrecios+1 && /pagado/.test(r.origen), {origen:r.origen}));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks:cs, actual:r};
  },

  async e1_p1_costos_separados(nav, base){
    const ctx = await contexto(nav, null, {ma_prefs:{bienvenida:{hecho:true}, presupuesto:40000, personas:2, hogar:{adultos:2, adolescentes:0, ninos:0}}}); const {pag, errores} = await abre(ctx, base); const cs = [];
    await arma(pag);
    const r = await pag.evaluate(()=>{
      const fe = ["2027-01-05","2027-01-06","2027-01-07","2027-01-08"].find(x=>{ const t = totalesFecha(x); return t.nCom && !t.faltaReal; }); const t = totalesFecha(fe);
      // lote en la despensa de un ingrediente de ese día (verificado, con cantidad) y una compra pagada ese día
      const it = t.items.find(x=>x.rec && !x.s.sobraCasa), ing = it.rec.ing.find(i=>alimento(i.alim) && costoElegido(i.alim)!=null && n(i.g)>0);
      S.despensa.push({id:"qa-lote", alim:ing.alim, nombre:alimento(ing.alim).nombre, cantidad:5000, unidad:"g", verificado:true}); guardar("despensa");
      registraGasto({fecha:fe, monto:15000, ref:"boleta:QA-SEP"}); guardar("prefs");
      S.prefs.vistaCal = "mes"; S.prefs.mesCal = fe.slice(0,7); S.prefs.fechaCal = fe; S.prefs.modoDia = "plan"; ir("semana"); render();
      const at = s => document.querySelector(s).getAttribute(s.slice(1,-1)), t2 = totalesFecha(fe);
      const perTxt = document.querySelector("#pres-dia .pd-grande + .chico").textContent;
      return {fe, real: Number(at("[data-pres-dia-real]")), costo: Math.round(t2.costo), ref: t2.costoRef, inv: Number(at("[data-pres-dia-inv]")), nuevo: Number(at("[data-pres-dia-nuevo]")),
        pagado: Number(at("[data-pres-dia-pagado]")), ph: porcionesHogar(), perTxt, porPersona: clp(t2.costo/porcionesHogar()), refTxt: document.querySelector("[data-pres-dia-ref]").textContent.trim(), refEsperado: clp(t2.costoRef)}; });
    cs.push(chk("1 · costo de referencia = suma con precios de la plataforma (mismo valor en pantalla)", r.refTxt===r.refEsperado, {ref:r.refTxt, esperado:r.refEsperado}));
    cs.push(chk("2 · costo proporcional real del hogar = totales del día; por persona = ÷ 2", r.real===r.costo && r.ph===2 && r.perTxt.includes(r.porPersona+" por persona"), {real:r.real, costo:r.costo, per:r.perTxt}));
    cs.push(chk("3 · lo que sale de la despensa ya pagada es > 0 y menor o igual al costo real", r.inv>0 && r.inv<=r.real, {inv:r.inv, real:r.real}));
    cs.push(chk("4 · por comprar = costo real − despensa (±1 por redondeo)", Math.abs(r.nuevo - Math.max(0, r.real - r.inv))<=1, {nuevo:r.nuevo, real:r.real, inv:r.inv}));
    cs.push(chk("el desembolso (15.000 pagados ese día) va aparte y no cambia los costos", r.pagado===15000 && r.real===r.costo, {pagado:r.pagado}));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks:cs, actual:r};
  },

  async e1_p1_horario_verano_y_quincena(nav, base){
    const cs = [], res = {};
    // fin del horario de verano: 04/04/2027 00:00 vuelve a 03/04 23:00. 03:30 UTC del 04/04 = 23:30 del 03/04 en Santiago
    for(const [id, reloj, hoy] of [["fin_verano", "2027-04-04T03:30:00Z", "2027-04-03"], ["inicio_verano", "2027-09-05T04:30:00Z", "2027-09-05"], ["inicio_verano_antes", "2027-09-05T03:30:00Z", "2027-09-04"]]){
      const ctx = await contexto(nav); const {pag, errores} = await abre(ctx, base, reloj);
      res[id] = await pag.evaluate(esp=>{ const mes = (y, m) => { S.prefs.vistaCal = "mes"; S.prefs.mesCal = `${y}-${String(m).padStart(2,"0")}`; ir("semana"); render();
          const g = document.querySelector("#mes-civil .mc-grid"), celdas = [...g.children].filter(x=>x.classList.contains("mc-dia")), dias = [...g.querySelectorAll("button.mc-dia")];
          return {n: dias.length, unicos: new Set(dias.map(d=>d.dataset.fechaCal)).size}; };
        const abr = mes(2027, 4), sep = mes(2027, 9);
        const col = f => { S.prefs.mesCal = f.slice(0,7); render(); const g = document.querySelector("#mes-civil .mc-grid"), celdas = [...g.children].filter(x=>x.classList.contains("mc-dia")); return celdas.indexOf(g.querySelector(`[data-fecha-cal="${f}"]`)) % 7; };
        return {hoy: hoyISO(), esp, lunes: lunesHoy(), abr, sep, col4abr: col("2027-04-04"), col5sep: col("2027-09-05"),
          suma: [F3.sumaDias("2027-04-03", 1), F3.sumaDias("2027-04-04", 1), F3.sumaDias("2027-09-04", 1), F3.sumaDias("2027-09-05", 1)]}; }, hoy);
      res[id].errores = errores.slice(0,2); await ctx.close();
    }
    const v = Object.values(res);
    cs.push(chk("«hoy» es el día civil de Santiago en el cambio de hora (23:30 del 03/04 tras volver la hora; 05/09 tras adelantarla)", v.every(r=>r.hoy===r.esp), v.map(r=>({hoy:r.hoy, esperado:r.esp}))));
    cs.push(chk("abril 2027 = 30 días y septiembre 2027 = 30 días, sin fechas repetidas ni saltadas; domingos 4/04 y 5/09 en la columna 7", v.every(r=>r.abr.n===30 && r.abr.unicos===30 && r.sep.n===30 && r.sep.unicos===30 && r.col4abr===6 && r.col5sep===6), v.map(r=>({abr:r.abr, sep:r.sep}))));
    cs.push(chk("sumar un día cruzando el cambio de hora da la fecha siguiente exacta", v.every(r=>JSON.stringify(r.suma)===JSON.stringify(["2027-04-04","2027-04-05","2027-09-05","2027-09-06"])), v[0].suma));
    // Quincena con fechas reales
    const ctx = await contexto(nav); const {pag, errores} = await abre(ctx, base); await arma(pag);
    const q = await pag.evaluate(()=>{ cargaSemana("2027-03-29"); S.prefs.vistaCal = "quincena"; ir("semana"); render();
      const lee = () => { const f = [...document.querySelectorAll("[data-quin-fecha]")].map(x=>x.dataset.quinFecha); return {f, lunes: semanaLunes(), tit: document.querySelector("#quincena .mc-tit").textContent.trim(),
        total: (document.querySelector("#quincena").innerText.match(/tus precios: (.+?)\. Fechas/)||[])[1]}; };
      const a = lee(); document.querySelector('[data-quin-nav="14"]').click(); const b = lee(); document.querySelector('[data-quin-nav="-14"]').click(); const c = lee();
      cargaSemana("2027-01-04"); render(); const d = lee(); let suma = 0, falta = 0; d.f.forEach(x=>{ const t = totalesFecha(x); suma += t.costo; falta += t.faltaReal; });
      return {a, b, c, d, esperado: (falta ? "≥ " : "") + clp(suma), repite: /Repetir esta semana/.test(document.querySelector("#vista").innerText)}; });
    const consecutivas = (f, ini) => f.length===14 && f.every((x,i)=>{ const d = new Date(ini+"T12:00:00Z"); d.setUTCDate(d.getUTCDate()+i); return x===d.toISOString().slice(0,10); });
    cs.push(chk("Quincena: 14 fechas reales seguidas desde el lunes 29/03 (cruza el cambio de hora del 04/04)", consecutivas(q.a.f, "2027-03-29"), q.a.f));
    cs.push(chk("Quincena ›: avanza 14 días (12/04); ‹ vuelve al 29/03", q.b.lunes==="2027-04-12" && consecutivas(q.b.f, "2027-04-12") && q.c.lunes==="2027-03-29", {b:q.b.lunes, c:q.c.lunes}));
    cs.push(chk("Quincena del 04/01: total = suma de los 14 días con tus precios; sin «Repetir esta semana»", q.d.total===q.esperado && !q.repite, {total:q.d.total, esperado:q.esperado}));
    cs.push(chk("sin errores de página", v.every(r=>!r.errores.length) && !errores.length, [...v.flatMap(r=>r.errores), ...errores].slice(0,3)));
    await ctx.close(); return {checks:cs, actual:{res, q}};
  },

  async e1_p1_cambiar_porciones(nav, base){
    const ctx = await contexto(nav); const {pag, errores} = await abre(ctx, base); const cs = [];
    await arma(pag);
    const r = await pag.evaluate(()=>{ const t = totalesFecha("2027-01-04"), it = t.items.find(x=>x.rec && !x.s.sobraCasa); const k = it.f, s = planDeFecha("2027-01-04", k);
      const lee = () => { const x = totalesFecha("2027-01-04").items.find(y=>y.f===k); return {nut: x.pp, ref: x.cs.ref, real: x.cs.real, faltaRef: x.cs.faltaRef, faltaReal: x.cs.faltaReal}; };
      ponPlanFecha("2027-01-04", k, Object.assign({}, s, {porciones:1})); const uno = lee(), dia1 = totalesFecha("2027-01-04").nut.kcal;
      S.prefs.vistaCal = "mes"; S.prefs.mesCal = "2027-01"; S.prefs.fechaCal = "2027-01-04"; S.prefs.modoDia = "plan"; ir("semana"); render();
      const g1 = [...document.querySelector(`[data-cal-comi="2027-01-04|${k}"]`).closest(".pd-com").querySelectorAll("details li")].map(x=>Number(x.textContent.match(/(\d+) g$/)[1]));
      ponPlanFecha("2027-01-04", k, Object.assign({}, s, {porciones:2})); const dos = lee(), dia2 = totalesFecha("2027-01-04").nut.kcal; render();
      const g2 = [...document.querySelector(`[data-cal-comi="2027-01-04|${k}"]`).closest(".pd-com").querySelectorAll("details li")].map(x=>Number(x.textContent.match(/(\d+) g$/)[1]));
      const vk = document.querySelector("#panel-dia .pd-v").textContent.replace(/[^\d]/g,"");
      comiPlan("2027-01-04", k); const reg = S.registro.find(x=>x.planRef==="2027-01-04|"+k);
      return {uno, dos, dia1, dia2, g1, g2, vk, kcalDia2: Math.round(dia2), regKcal: reg.nut.kcal, regCosto: reg.costo, ph: porcionesHogar()}; });
    const razon = (a, b) => b ? a/b : null, cerca = (x, v=2) => x!=null && Math.abs(x - v) < 0.002;
    const nk = ["kcal","prot","carb","gras","fib","sod"];
    cs.push(chk("1 → 2 porciones: kcal, proteína, carbohidratos, grasas, fibra y sodio se duplican", nk.every(k=>!(r.uno.nut[k]>0) || cerca(razon(r.dos.nut[k], r.uno.nut[k]))), Object.fromEntries(nk.map(k=>[k, [r.uno.nut[k], r.dos.nut[k]]]))));
    cs.push(chk("1 → 2 porciones: costo de referencia y costo real se duplican (o siguen «sin precio»)", (r.uno.faltaRef || cerca(razon(r.dos.ref, r.uno.ref))) && (r.uno.faltaReal || cerca(razon(r.dos.real, r.uno.real))), {uno:r.uno, dos:r.dos}));
    cs.push(chk("gramos de cada ingrediente en la tarjeta ×2 (±1 g) y círculo de calorías = total del día", r.g1.length && r.g1.every((g,i)=>Math.abs(r.g2[i] - 2*g)<=1) && r.vk===String(r.kcalDia2), {g1:r.g1, g2:r.g2, vk:r.vk, total:r.kcalDia2}));
    cs.push(chk("«Lo comí» con 2 porciones registra 2 ÷ personas del hogar", Math.abs(r.regKcal - r.dos.nut.kcal) < 0.5 && Math.abs(r.regCosto - r.dos.real/r.ph) < 0.5, {reg:r.regKcal, plan:r.dos.nut.kcal}));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks:cs, actual:r};
  },

  async e1_p2_fotos_por_id(nav, base){
    const ctx = await contexto(nav); const {pag, errores} = await abre(ctx, base); const cs = [];
    await arma(pag);
    const r = await pag.evaluate(async ()=>{ const out = [];
      for(const fe of ["2027-01-04","2027-01-05","2027-01-06"]){ S.prefs.vistaCal = "mes"; S.prefs.mesCal = "2027-01"; S.prefs.fechaCal = fe; S.prefs.modoDia = "plan"; ir("semana"); render();
        for(const c of document.querySelectorAll("#panel-dia .pd-com.tarjeta")){ c.scrollIntoView(); await new Promise(ok=>setTimeout(ok, 400)); }   // las fotos cargan al verse (lazy)
        await new Promise(ok=>setTimeout(ok, 1200));
        document.querySelectorAll("#panel-dia .pd-com.tarjeta").forEach(c=>{ const id = c.querySelector("[data-ver-receta]").dataset.verReceta, img = c.querySelector("img");
          const rr = receta(id); out.push({fe, id, ref: rr && rr.ref || null, src: img ? img.getAttribute("src") : null, cargada: !!(img && img.complete && img.naturalWidth>0), respaldo: !img && /🍲/.test(c.textContent), propia: !!img && /fotos_propias/.test(img.getAttribute("src")||"")}); }); }
      return out; });
    const slug = id => String(id||"").split(":").pop().toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+$/, "");
    const propias = r.filter(x=>x.propia), bien = propias.filter(x=>x.src.split("/").pop().replace(/\.jpg$/,"")===slug(x.ref || x.id) && x.cargada);
    const porSrc = {}; r.filter(x=>x.src).forEach(x=>{ (porSrc[x.src] = porSrc[x.src] || new Set()).add(x.id); });
    cs.push(chk("cada foto propia del panel corresponde al id real de su receta (id del recetario) y carga", propias.length>0 && bien.length===propias.length, {propias:propias.length, bien:bien.length, mal:propias.filter(x=>!bien.includes(x)).slice(0,3)}));
    cs.push(chk("ninguna foto se repite entre recetas distintas; sin foto → 🍲", Object.values(porSrc).every(s=>s.size===1) && r.filter(x=>!x.src).every(x=>x.respaldo), {total:r.length, sinFoto:r.filter(x=>!x.src).length}));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks:cs, actual:{r}};
  },

  async e1_p2_zoom_teclado(nav, base){
    const cs = [];
    // zoom 200 % en un teléfono de 390 px = 195 px CSS de ancho
    const ctx = await contexto(nav, {width:195, height:422}); const {pag, errores} = await abre(ctx, base); await arma(pag);
    const z = await pag.evaluate(()=>{ const out = [];
      for(const v of ["dia","mes"]){ S.prefs.vistaCal = v; S.prefs.diaCal = 0; S.prefs.fechaCal = "2027-01-04"; S.prefs.mesCal = "2027-01"; ir("semana"); render();
        const raiz = document.querySelector("#panel-dia"), sale = [...document.querySelectorAll("#panel-dia *, #mes-civil *")].filter(e=>{ const b = e.getBoundingClientRect(); return b.width && (b.right > innerWidth + 1 || b.left < -1); });
        const cortados = [...document.querySelectorAll(".pd-dia, .mc-tit, #panel-dia .tit, #pres-dia h3")].filter(e=>e.scrollWidth > e.clientWidth + 1);
        const chicos = [...document.querySelectorAll("#panel-dia button, #mes-civil button")].filter(b=>{ const r = b.getBoundingClientRect(); return r.width && (r.height < 24 || r.width < 24); });
        out.push({v, hScroll: document.documentElement.scrollWidth > innerWidth + 1, sale: sale.slice(0,4).map(e=>e.className||e.tagName), cortados: cortados.map(e=>e.className), chicos: chicos.length, panel: !!raiz}); }
      return out; });
    cs.push(chk("zoom 200 % (195 px): sin scroll horizontal ni elementos fuera de la pantalla en día y mes", z.every(x=>!x.hScroll && !x.sale.length), z));
    cs.push(chk("zoom 200 %: títulos sin cortar (fecha, mes, recetas, presupuesto)", z.every(x=>!x.cortados.length), z.map(x=>x.cortados)));
    cs.push(chk("zoom 200 %: botones de al menos 24 × 24 px", z.every(x=>x.chicos===0), z.map(x=>x.chicos)));
    await ctx.close();
    // teclado (Chromium): moverse por el panel solo con Tab / Enter / Espacio
    const ctx2 = await contexto(nav); const P = await abre(ctx2, base); await arma(P.pag);
    await P.pag.evaluate(()=>{ S.prefs.vistaCal = "mes"; S.prefs.mesCal = "2027-01"; S.prefs.fechaCal = "2027-01-04"; S.prefs.modoDia = "plan"; ir("semana"); render(); });
    await P.pag.focus('[data-dia-nav="1"]'); await P.pag.keyboard.press("Enter");
    const k1 = await P.pag.evaluate(()=>fechaCalSel());
    await P.pag.focus('[data-modo-dia="cons"]'); await P.pag.keyboard.press("Space");
    const k2 = await P.pag.evaluate(()=>S.prefs.modoDia);
    await P.pag.evaluate(()=>{ S.prefs.modoDia = "plan"; render(); });
    const k3 = await P.pag.evaluate(()=>{ const cards = [...document.querySelectorAll("#panel-dia .pd-com.tarjeta")];
      return {cards: cards.length, conBoton: cards.filter(c=>c.querySelector("button[data-ver-receta]") && c.querySelector("button[data-cal-comi]")).length,
        circulos: [...document.querySelectorAll("#panel-dia .pd-circ")].map(x=>x.getAttribute("role")==="img" && /\d/.test(x.getAttribute("aria-label")||"")),
        diasMes: [...document.querySelectorAll("#mes-civil button.mc-dia")].every(b=>/de enero/.test(b.getAttribute("aria-label")||""))}; });
    let foco = 0; for(let i=0; i<250 && !foco; i++){ await P.pag.keyboard.press("Tab"); if(await P.pag.evaluate(()=>!!document.activeElement.closest("#panel-dia"))) foco = i+1; }
    cs.push(chk("teclado: Enter en «Día siguiente» pasa al 05/01; Espacio en «Consumido» cambia el modo", k1==="2027-01-05" && k2==="cons", {k1, k2}));
    cs.push(chk("cada tarjeta tiene botones reales (Preparación, Lo comí) y Tab llega al panel", k3.cards>0 && k3.conBoton===k3.cards && foco>0, {k3, foco}));
    cs.push(chk("lector de pantalla: círculos con rol imagen y cifra; cada día del mes con fecha larga", k3.circulos.length===3 && k3.circulos.every(Boolean) && k3.diasMes, k3));
    cs.push(chk("Safari (WebKit) y VoiceOver reales", null, "BLOCKED: este entorno solo tiene Chromium (sin WebKit) y no tiene macOS/iOS con VoiceOver; requiere prueba humana en iPhone"));
    cs.push(chk("sin errores de página", !errores.length && !P.errores.length, [...errores, ...P.errores].slice(0,3)));
    await ctx2.close(); return {checks:cs, actual:{z, k1, k2, k3, foco}};
  },

  async e1_p2_capturas(nav, base){
    const cs = [], hecho = [], tapa = [], carpeta = path.join(RAIZ, "qa/etapa1/capturas"); fs.mkdirSync(carpeta, {recursive:true});
    fs.readdirSync(carpeta).filter(f=>f.endsWith(".png")).forEach(f=>fs.unlinkSync(path.join(carpeta, f)));   // solo las de esta corrida
    for(const [w, h] of [[390, 844], [1280, 900]]){
      const ctx = await nav.newContext({viewport:{width:w, height:h}, deviceScaleFactor:2, timezoneId:"America/Santiago", locale:"es-CL", serviceWorkers:"block"});
      await ctx.addInitScript(ini=>{ if(!sessionStorage.getItem("qa_ini")){ sessionStorage.setItem("qa_ini","1"); Object.entries(ini).forEach(([k,v])=>localStorage.setItem(k, JSON.stringify(v))); } }, {ma_prefs:{bienvenida:{hecho:true}, presupuesto:40000}});
      const {pag} = await abre(ctx, base); await arma(pag);
      for(const v of ["dia", "mes", "quincena"]){
        await pag.evaluate(v=>{ S.prefs.vistaCal = v; S.prefs.diaCal = 0; S.prefs.fechaCal = "2027-01-04"; S.prefs.mesCal = "2027-01"; S.prefs.modoDia = "plan"; ir("semana"); render(); window.scrollTo(0,0); }, v);
        await pag.waitForTimeout(1200);
        /* Etapa 2 (auditoría E1 · bloque 5): la captura NO oculta ni cambia nada de la interfaz (antes se dejaba la barra de
           pestañas «static» solo para la foto). Se fotografía la pantalla tal como la ve la persona, con la barra fija encima,
           y se mide aparte si la barra tapa contenido al llegar al final de la página. */
        const sel = v==="dia" ? "#panel-dia" : v==="mes" ? "#mes-civil" : "#quincena", nombre = `${HTML_SHA}_${v}_${w}.png`;
        await pag.evaluate(sel=>{ const e = document.querySelector(sel); window.scrollTo(0, Math.max(0, e.getBoundingClientRect().top + scrollY - 70)); }, sel);
        await pag.screenshot({path: path.join(carpeta, nombre)}); hecho.push(nombre);
        tapa.push(await pag.evaluate(([v, w])=>{ window.scrollTo(0, document.documentElement.scrollHeight); const t = document.querySelector("#tabs"), hijos = [...document.querySelectorAll("#vista > *")].filter(x=>x.getBoundingClientRect().height>0);
          const ult = hijos[hijos.length-1], tb = t ? t.getBoundingClientRect() : null, ub = ult ? ult.getBoundingClientRect() : null;
          return {v, w, fija: t ? getComputedStyle(t).position : null, finContenido: ub ? Math.round(ub.bottom) : null, inicioBarra: tb ? Math.round(tb.top) : null,
            tapa: !!(tb && ub && getComputedStyle(t).position==="fixed" && ub.bottom > tb.top + 1)}; }, [v, w]));
      }
      await ctx.close();
    }
    cs.push(chk("capturas regeneradas con el hash del HTML probado en el nombre, sin ocultar ni mover la barra de pestañas", hecho.length===6 && hecho.every(f=>f.startsWith(HTML_SHA)), hecho));
    cs.push(chk("al final de la página la barra fija de pestañas no tapa el último contenido (móvil y escritorio)", tapa.length===6 && tapa.every(x=>!x.tapa), tapa));
    return {checks:cs, actual:{capturas: hecho.map(f=>"qa/etapa1/capturas/"+f), tapa}};
  },
};

const s = await servidor(), base = `http://127.0.0.1:${s.address().port}`, nav = await chromium.launch();
const ESTADO_GIT = (()=>{ try{ return execSync('git status --porcelain -- "app/Mi alimentacion v1.4.html"', {cwd: RAIZ}).toString().trim()==="" ? "igual al commit" : "con cambios sin commit"; }catch(e){ return null; } })();
const salida = {fecha:"2026-12-22", commit:COMMIT, html_igual_a_commit: ESTADO_GIT, html_sha:HTML_SHA, snapshot_id:SNAPSHOT_ID, reloj:RELOJ, zona:"America/Santiago",
  navegador:"Chromium "+nav.version(), pruebas:[]};
const SOLO = arg("solo") ? arg("solo").split(",") : null;   // --solo=id1,id2 (desarrollo; la evidencia final corre todo)
for(const [id, fn] of Object.entries(PRUEBAS)){
  if(SOLO && !SOLO.includes(id)) continue;
  const t0 = Date.now(); let r;
  // Etapa 2: tope por prueba (4 min); una prueba colgada es FAIL y no detiene la corrida
  let reloj; const tope = new Promise((_, no)=>{ reloj = setTimeout(()=>no(new Error("tiempo agotado (240 s): la prueba no terminó")), 240000); });
  try{ r = await Promise.race([fn(nav, base), tope]); } catch(e){ r = {checks:[chk("ejecución", false, String(e && e.stack || e).replace(/\u001b\[\d+m/g,"").slice(0,900))], actual:null}; for(const c of nav.contexts()) await c.close().catch(()=>{}); }
  finally{ clearTimeout(reloj); }
  const status = r.checks.some(c=>c.ok===false) ? "FAIL" : r.checks.some(c=>c.ok===null) ? (r.checks.some(c=>c.ok===null && /^BLOCKED/.test(c.detalle||"")) ? "BLOCKED" : "NOT_RUN") : "PASS";
  salida.pruebas.push({id, status, ms: Date.now()-t0, checks:r.checks, actual:r.actual});
  console.log(id.padEnd(38), status, `${r.checks.filter(c=>c.ok).length}/${r.checks.length}`, r.checks.filter(c=>c.ok===false).map(c=>c.nombre).join(" | "));
}
salida.resumen = salida.pruebas.reduce((a,p)=>{ a[p.status] = (a[p.status]||0)+1; return a; }, {});
salida.comprobaciones = salida.pruebas.flatMap(p=>p.checks).reduce((a,c)=>{ const k = c.ok===true ? "PASS" : c.ok===false ? "FAIL" : (/^BLOCKED/.test(c.detalle||"") ? "BLOCKED" : "NOT_RUN"); a[k] = (a[k]||0)+1; a.total++; return a; }, {total:0});
fs.mkdirSync(path.dirname(SALIDA), {recursive:true}); fs.writeFileSync(SALIDA, JSON.stringify(salida, null, 1));
console.log(JSON.stringify(salida.resumen), JSON.stringify(salida.comprobaciones));
await nav.close(); s.close();
