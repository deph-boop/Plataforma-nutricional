// QA fase 3 · 3.ª ronda: regresiones de las 8 correcciones de la 2.ª auditoría independiente (commits e886dd6 y f62378e).
// Chromium + Playwright, servidor local, navegador limpio por grupo, reloj fijo (lunes 2027-01-04 10:00, America/Santiago),
// datos SINTÉTICOS. Cada comprobación compara un VALOR calculado aquí (o en la UI real) con el esperado; nada aprueba por
// la sola existencia de un texto o una función. Estados: PASS / FAIL / BLOCKED / NOT_RUN (ok === null = no ejecutable aquí).
// Uso: node qa/fase3/ronda3.mjs [--solo=r3_c1_regresion,...] [--salida=qa/fase3/resultado_ronda3.json]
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
const SALIDA = path.resolve(RAIZ, arg("salida") || "qa/fase3/resultado_ronda3.json");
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
function d1Memoria(){
  const sql = new DatabaseSync(":memory:");
  const stmt = (q, args = []) => ({ bind: (...a) => stmt(q, a), all: async () => ({ results: sql.prepare(q).all(...args) }),
    first: async () => sql.prepare(q).get(...args) ?? null, run: async () => { sql.prepare(q).run(...args); return { success: true }; }, _run(){ sql.prepare(q).run(...args); } });
  return { prepare: q => stmt(q), batch: async l => { sql.exec("BEGIN"); try { l.forEach(x => x._run()); sql.exec("COMMIT"); } catch (e) { sql.exec("ROLLBACK"); throw e; } return []; } };
}
async function conServidorSync(ctx, DB){
  await ctx.route(/\/api\/(sync|estado)/, async route=>{ const rq = route.request();
    const r = await apiWorker(new Request(rq.url(), {method: rq.method(), headers: rq.headers(), body: ["GET","HEAD"].includes(rq.method()) ? undefined : rq.postData()}), {DB});
    await route.fulfill({status: r.status, headers: {"content-type":"application/json"}, body: await r.text()}); });
}
const chk = (nombre, ok, detalle) => ({nombre, ok: ok===null ? null : !!ok, detalle: detalle===undefined ? null : detalle});
const estado = cs => cs.some(c=>c.ok===false) ? "FAIL" : cs.some(c=>c.ok===null && /^BLOCKED/.test(String(c.detalle))) ? "BLOCKED" : cs.some(c=>c.ok===null) ? "NOT_RUN" : "PASS";
const TRES = ["inicio","semana","compras","presupuesto"];

const PRUEBAS = {
  // C1 — regresión obligatoria: máximo 40.000, pagos 30.000, pendiente 20.000 → exceso 10.000 en TODAS las pantallas
  async r3_c1_regresion_40_30_20(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = []; const act = {};
    // control positivo: sin pagos, con el fixture nutricional PASS y la compra dentro → «apto» (demuestra que el camino no está bloqueado de antemano)
    act.control = await pag.evaluate(()=>{ __semana20(); S.prefs.presupuesto = 40000; __fixture("PASS"); revalidaPlan("prueba"); guardar("alimentos","precios","recetas","plan","prefs"); return __pantallas(); });
    cs.push(chk("control: sin pagos y compra $20.000 ≤ $40.000 con fixture PASS → «apto» en Inicio, Mi semana, Compras y Presupuesto",
      TRES.every(v=>act.control[v].estado==="apto") && act.control.semana.fin && act.control.semana.fin.pendiente===20000, TRES.map(v=>[v, act.control[v].estado, act.control[v].fin])));
    act.regresion = await pag.evaluate(()=>{ registraGasto({fecha:"2027-01-04", tienda:"QA", monto:30000, origen:"manual", ref:"qa-r3-pago-30"}); guardar("prefs"); COMPRA_MEMO = null; return __pantallas(); });
    const R = act.regresion, esperado = 30000 + 20000 - 40000;
    cs.push(chk("cálculo: pagado 30.000 + pendiente 20.000 − máximo 40.000 = exceso 10.000 (motor F3.finanzas)", await pag.evaluate(()=>{ const f = F3.finanzas({maximo:40000, pagado:30000, pendiente:20000}); return f.estado==="excede" && f.excesoMin===10000 && f.saldo===-10000; }), null));
    cs.push(chk("ninguna pantalla declara factible la alternativa: Inicio, Mi semana, Compras y Presupuesto = «fuera de presupuesto» (fixture nutricional PASS)",
      TRES.every(v=>R[v].estado==="fuera_presupuesto"), TRES.map(v=>[v, R[v].estado])));
    cs.push(chk("Mi semana y Compras muestran el mismo desglose: pagado 30.000, pendiente 20.000, exceso 10.000",
      ["semana","compras"].every(v=>R[v].fin && R[v].fin.estado==="excede" && R[v].fin.pagado===30000 && R[v].fin.pendiente===20000 && R[v].fin.exceso===esperado), {semana:R.semana.fin, compras:R.compras.fin}));
    cs.push(chk("Presupuesto: saldo disponible = −10.000 (mismo motor)", R.presupuesto.saldo===-esperado, R.presupuesto.saldo));
    cs.push(chk("resumen del plan: «fuera de presupuesto», exceso 10.000 y sin «Plan apto»", R.resumen.estado==="fuera_presupuesto" && R.resumen.exceso===esperado && !R.resumen.apto, R.resumen));
    // Menú de menor costo (alternativa): su compra se suma a lo ya pagado (30.000) frente al máximo
    act.menuBarato = await pag.evaluate(()=>new Promise(ok=>{ modalMenuBarato(); let t = 0; const iv = setInterval(()=>{ const e = document.querySelector("#modal [data-mb-estado]");
      if(e || ++t > 150){ clearInterval(iv); const p = e && e.querySelector("[data-estado-alt]"); const r = e ? {estado: e.dataset.mbEstado, compra: Number(e.dataset.mbCompra), exceso: p ? Number(p.dataset.altExceso) : null} : null; cierraModal(); ok(r); } }, 100); }));
    const mb = act.menuBarato;
    if(!mb) cs.push(chk("menú de menor costo: estado con el mismo motor", null, "NOT_RUN: el menú no cargó (precios de supermercado del snapshot)"));
    else {
      const exc = mb.compra + 30000 - 40000;
      cs.push(chk("menú de menor costo: con lo ya pagado no se declara factible si 30.000 + su compra > 40.000 (y el exceso coincide)",
        exc > 0 ? mb.estado==="fuera_presupuesto" && mb.exceso===exc : mb.estado!=="fuera_presupuesto", {...mb, excesoCalculado: exc}));
    }
    // Menú por tienda (alternativa): cada tienda con el mismo motor
    act.porTienda = await pag.evaluate(()=>new Promise(ok=>{ modalMenuPorTienda(); let t = 0; const iv = setInterval(()=>{ const rows = [...document.querySelectorAll("#modal [data-mt-tienda]")];
      if(rows.length || /No hay|sin precios/i.test((document.querySelector("#mt-res")||{}).textContent||"") || ++t > 300){ clearInterval(iv);
        const r = rows.map(x=>{ const p = x.querySelector("[data-estado-alt]"); return {tienda: x.dataset.mtTienda, compra: Number(x.dataset.mtCompra), estado: p && p.dataset.estadoAlt, exceso: p ? Number(p.dataset.altExceso) : null}; });
        cierraModal(); ok(r); } }, 100); }));
    const pt = act.porTienda;
    if(!pt.length) cs.push(chk("menú por tienda: estado con el mismo motor", null, "NOT_RUN: sin tiendas con precios en el snapshot"));
    else cs.push(chk("menú por tienda: ninguna tienda «apto» si su compra + lo pagado supera el máximo; el exceso coincide fila por fila",
      pt.every(x=>{ const e = x.compra + 30000 - 40000; return e > 0 ? x.estado==="fuera_presupuesto" && x.exceso===e : x.estado!=="fuera_presupuesto"; }), pt.slice(0, 6)));
    // no mezcla costo consumido con desembolso: el consumo de la semana (7 × 140 g × $20 = $19.600) no es la cifra comparada
    act.consumo = await pag.evaluate(()=>({consumo: Math.round(totalesSemana().costo), comprometido: finanzasSemana().comprometido}));
    cs.push(chk("no mezcla costo consumido (19.600) con desembolso (pagado + pendiente = 50.000)", act.consumo.consumo===19600 && act.consumo.comprometido===50000, act.consumo));
    await recarga(pag);
    act.trasRecargar = await pag.evaluate(()=>{ __fixture("PASS"); const x = __pantallas(); x.cambios = estadoPlanActual().cambios; return x; });
    cs.push(chk("tras recargar: sigue «fuera de presupuesto» con exceso 10.000", TRES.every(v=>act.trasRecargar[v].estado==="fuera_presupuesto") && act.trasRecargar.semana.fin.exceso===esperado, TRES.map(v=>[v, act.trasRecargar[v].estado])));
    // compra marcada como comprada sin pago anotado: se cuenta como compromiso (no desaparece del saldo)
    act.marcado = await pag.evaluate(()=>{ S.prefs.gastos = []; S.compras.marcados = ["qa-k"]; guardar("prefs","compras"); COMPRA_MEMO = null; const f = finanzasSemana(); return {comprometido: f.comprometido, marcadoSinPago: f.marcadoSinPago, pendiente: f.pendiente}; });
    // 14.ª ronda (R13-AUD B.10/B.11): esta marca es ANTIGUA (sin lote ni cantidad: se pone a mano en S.compras.marcados, no con el
    // botón «Comprado», que crea el lote). Una marca sin cantidad ya no da por cubierto lo que pide el plan: los 20.000 siguen
    // como POR COMPRAR (antes: 20.000 «marcado sin pago» y pendiente 0). Lo que se comprueba no cambia: el monto no desaparece
    // (comprometido 20.000) y no se cuenta dos veces (marcado sin pago + pendiente = 20.000).
    cs.push(chk("marcado como comprado sin pago anotado (marca antigua, sin cantidad): cuenta 20.000 una vez, no desaparece; sin cantidad no cubre el plan (sigue por comprar)", act.marcado.comprometido===20000 && act.marcado.marcadoSinPago + act.marcado.pendiente===20000 && act.marcado.pendiente===20000, act.marcado));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks: cs, actual: act};
  },

  // C2 — invalidación: huella ampliada, versión del plan, revalidación
  async r3_c2_invalidacion(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = []; const act = {};
    await pag.evaluate(()=>{ __semana20(); S.prefs.presupuesto = 100000; __fixture("PASS"); revalidaPlan("prueba"); guardar("alimentos","precios","recetas","plan","prefs"); });
    // cada dato que afecta la planificación vuelve «no vigente» el plan, y deshacerlo lo devuelve
    act.campos = await pag.evaluate(()=>{
      const casos = [["peso", ()=>S.perfil.peso = 80], ["estatura", ()=>S.perfil.estatura = 160], ["actividad física", ()=>S.perfil.actividad = 1.725], ["objetivo", ()=>S.perfil.objetivo = "bajar"],
        ["metas fijadas a mano", ()=>S.perfil.kcalManual = 1800], ["composición del hogar", ()=>{ S.prefs.hogar = {adultos:2, adolescentes:0, ninos:0}; S.prefs.personas = 2; }],
        ["integrantes del hogar", ()=>S.prefs.miembros = [{id:"m1", nombre:"Integrante QA", edad:40, alergias:["maní"]}]], ["alergias", ()=>S.prefs.alergias = ["huevo"]],
        ["dieta estricta", ()=>S.prefs.estilo = "vegetariana"], ["equipamiento", ()=>S.prefs.equipos = ["Microondas"]], ["comidas del día", ()=>S.prefs.franjas = ["Almuerzo","Cena"]],
        ["tiempo de cocina", ()=>{ S.prefs.tiempoEstricto = true; S.prefs.minSemana = 15; }], ["sexo", ()=>S.perfil.sexo = "M"], ["entrenamiento de fuerza", ()=>S.perfil.fuerza = "si"]];
      return casos.map(([nombre, cambia])=>{ const bp = JSON.stringify(S.perfil), bq = JSON.stringify(S.prefs); cambia();
        const e = estadoPlanActual(); const r = {nombre, estado: e.estado, cambios: e.cambios};
        S.perfil = JSON.parse(bp); S.prefs = JSON.parse(bq); __fixture("PASS"); r.alVolver = estadoPlanActual().estado; return r; });
    });
    cs.push(chk("14 datos del perfil y del hogar (peso, estatura, actividad, objetivo, metas manuales, hogar, integrantes, restricciones, equipo, comidas, tiempo, sexo, fuerza): «no vigente» con el nombre del cambio; al volver, «apto»",
      act.campos.length===14 && act.campos.every(x=>x.estado==="no_vigente" && x.cambios.includes(x.nombre) && x.alVolver==="apto"), act.campos.filter(x=>!(x.estado==="no_vigente" && x.cambios.includes(x.nombre) && x.alVolver==="apto"))));
    // cambio de peso por la interfaz real (Mi perfil) → «no vigente» en las pantallas; el plan queda solo como historial
    await pag.evaluate(()=>{ SUBVISTA = null; ir("perfil"); render(); });
    const campoPeso = await pag.$('[data-perfil="peso"]');
    if(campoPeso){ await campoPeso.fill("81"); await campoPeso.dispatchEvent("change"); }
    act.ui = await pag.evaluate(()=>({peso: S.perfil.peso, pantallas: __pantallas()}));
    cs.push(chk("interfaz real: escribir peso 81 en Mi perfil → «no vigente» en Inicio, Mi semana, Compras y Presupuesto", campoPeso && Number(act.ui.peso)===81 && TRES.every(v=>act.ui.pantallas[v].estado==="no_vigente"), {peso: act.ui.peso, estados: TRES.map(v=>act.ui.pantallas[v].estado)}));
    act.historial = await pag.evaluate(()=>__t(textoResumenPlan(S.prefs.ultimoPlan)).slice(0, 400));
    cs.push(chk("el plan anterior queda como historial, sin cifras de recomendación vigente", /historial/i.test(act.historial) && !/Tu estimación por día|Plan apto/.test(act.historial), act.historial));
    await recarga(pag);
    act.trasRecargar = await pag.evaluate(()=>{ __fixture("PASS"); return estadoPlanActual().estado; });
    cs.push(chk("tras recargar sigue «no vigente»", act.trasRecargar==="no_vigente", act.trasRecargar));
    // revalidar: la evaluación pasa a la versión y al perfil actuales
    act.revalida = await pag.evaluate(()=>{ SUBVISTA = null; ir("semana"); render(); const b = document.querySelector("#vista [data-revalida-plan]"); if(b) b.click();
      const e = estadoPlanActual(); return {boton: !!b, estado: e.estado, version: e.versionPlan, evaluada: S.prefs.ultimoPlan.versionPlan, revalidado: S.prefs.ultimoPlan.revalidado}; });
    cs.push(chk("botón «Revisar esta semana con mi perfil actual»: evaluación atada a la versión actual del plan y vuelve a «apto»", act.revalida.boton && act.revalida.estado==="apto" && act.revalida.version===act.revalida.evaluada, act.revalida));
    // editar una receta / cambiar porciones → versión distinta, se revisa de nuevo y se avisa
    act.receta = await pag.evaluate(()=>{ const v0 = versionPlan(); const r = receta("qa-rk"); r.ing[0].g = 150; guardar("recetas");
      const e = estadoPlanActual(); const v1 = versionPlan(); r.ing[0].g = 140; guardar("recetas"); return {v0, v1, cambio: e.planCambiado, aviso: (e.avisos||[]).some(x=>/Cambiaste el plan/.test(x)), estado: e.estado, versionUI: e.versionPlan}; });
    cs.push(chk("editar los gramos de una receta del plan cambia la versión y la evaluación se rehace sobre la nueva (aviso visible)", act.receta.v0!==act.receta.v1 && act.receta.cambio && act.receta.aviso && act.receta.versionUI===act.receta.v1, act.receta));
    act.porciones = await pag.evaluate(()=>{ const v0 = versionPlan(); S.plan["2|Almuerzo"].porciones = 2; const e = estadoPlanActual(); const v1 = versionPlan(); S.plan["2|Almuerzo"].porciones = 1; return {v0, v1, cambio: e.planCambiado}; });
    cs.push(chk("cambiar porciones cambia la versión", act.porciones.v0!==act.porciones.v1 && act.porciones.cambio, act.porciones));
    // receta editada que ahora choca con una alergia: no se aprueba aunque el fixture dé PASS
    act.choca = await pag.evaluate(()=>{ __alim({id:"qa-huevo", nombre:"Huevo QA", cat:"Huevos", kcal:143, prot:12.6, carb:0.7, gras:9.5}); S.prefs.alergias = ["huevo"];
      const r = receta("qa-rk"); r.ing.push({alim:"qa-huevo", g:50}); const e = estadoPlanActual(); r.ing.pop(); S.prefs.alergias = []; return {estado: e.estado, texto: e.texto.slice(0, 160)}; });
    cs.push(chk("receta editada con un alérgeno declarado → «no cumple tus restricciones» (no «apto»)", act.choca.estado==="incompatible" || act.choca.estado==="no_vigente", act.choca));
    // semana guardada: «Usar» por la interfaz evalúa la semana recuperada (no hereda la evaluación anterior)
    act.guardada = await pag.evaluate(async ()=>{ revalidaPlan("prueba"); guardaSemana(); const id = semanasG()[0].id; const evalAntes = S.prefs.ultimoPlan.versionPlan;
      S.plan = {"0|Almuerzo": {rec:"qa-rk", porciones:1}}; revalidaPlan("prueba"); SUBVISTA = null; ir("semana"); render();
      const b = document.querySelector('#vista [data-sem-usa="'+id+'"]'); if(b) b.click(); await new Promise(ok=>setTimeout(ok, 50));
      const ok = document.querySelector("#modal .btn:not(.gris), #modal [data-si], #cf-si"); if(ok) ok.click(); await new Promise(ok=>setTimeout(ok, 50));
      const e = estadoPlanActual();
      return {boton: !!b, espacios: Object.keys(S.plan).length, revalidado: S.prefs.ultimoPlan.revalidado, evaluada: S.prefs.ultimoPlan.versionPlan, actual: versionPlan(), igualALaGuardada: evalAntes===versionPlan(), estado: e.estado}; });
    cs.push(chk("semana guardada recuperada por la interfaz: 7 comidas, evaluación nueva atada a su versión", act.guardada.boton && act.guardada.espacios===7 && act.guardada.revalidado==="semana guardada" && act.guardada.evaluada===act.guardada.actual, act.guardada));
    // importar un respaldo con otro plan y la evaluación vieja: no se presenta como vigente para el plan importado
    const respaldo = await pag.evaluate(()=>{ const d = {}; CLAVES.forEach(k=>d[k] = JSON.parse(JSON.stringify(S[k]))); d.plan = {"0|Almuerzo": {rec:"qa-rk", porciones:3}}; return JSON.stringify({datos:d}); });
    await pag.evaluate(()=>{ SUBVISTA = null; ir("perfil"); render(); });
    /* 11.ª ronda (bloque F): el respaldo va EN MEMORIA (antes se escribía un archivo temporal y se borraba enseguida: el
       navegador lee el archivo recién al abrirlo, y si ya no existía la lectura fallaba y nunca aparecía la pregunta: era el
       fallo intermitente de la 10.ª ronda). Se anotan los errores del lector de archivos y el estado de la pantalla, y si la
       pregunta no aparece se guarda una captura como evidencia. */
    await pag.evaluate(()=>{ window.__lectorErr = []; const L = FileReader.prototype; if(!L.__qa){ L.__qa = true; const o = L.readAsText;
      L.readAsText = function(...a){ this.addEventListener("error", ()=>window.__lectorErr.push(String(this.error && this.error.name || this.error))); return o.apply(this, a); }; } });
    await pag.setInputFiles("#archivo-import", {name: "respaldo_qa.json", mimeType: "application/json", buffer: Buffer.from(respaldo)});
    // 4.ª ronda: se espera la pregunta y el cambio del plan (antes 300 ms fijos: fallaba con la máquina cargada)
    try{ await pag.waitForSelector("#cf-si", {timeout:10000}); }
    catch(e){ const est = await pag.evaluate(()=>({lector: window.__lectorErr, modal: (document.querySelector("#modal")||{}).textContent || null, tab: TAB})).catch(()=>null);
      const cap = path.join(RAIZ, "qa/fase3/r3_c2_invalidacion_fallo.png"); await pag.screenshot({path: cap}).catch(()=>{});
      throw new Error("no apareció la pregunta de importar: " + JSON.stringify(est) + " · captura: " + path.relative(RAIZ, cap)); }
    await pag.click("#cf-si");
    await pag.waitForFunction(()=>(S.plan["0|Almuerzo"]||{}).porciones===3, null, {timeout:10000}).catch(()=>{});
    act.importa = await pag.evaluate(()=>{ __fixture("PASS"); const e = estadoPlanActual(); return {porciones: (S.plan["0|Almuerzo"]||{}).porciones, cambio: e.planCambiado, estado: e.estado}; });
    cs.push(chk("importar un respaldo con otro plan: la evaluación se rehace sobre el plan importado (aviso de cambio) y no queda «apto» (6 días vacíos)", act.importa.porciones===3 && act.importa.cambio && act.importa.estado!=="apto", act.importa));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks: cs, actual: act};
  },

  // C3 — suficiencia: cálculo independiente frente a la semana sin presión, 7 días, tolerancias 2 pp / 1 pp
  async r3_c3_suficiencia_independiente(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = []; const act = {};
    const casos = [["presión real (máximo $25.000/semana)", 25000], ["presión mínima (máximo $10.000.000: vuelve a la semana sin presión)", 10000000]];
    for(const [nombre, max] of casos){
      const r = await pag.evaluate(async max=>{ __adulto(); S.prefs.franjas = ["Desayuno","Almuerzo","Once","Cena"]; S.prefs.presupuesto = max; S.prefs.sinLimite = false; S.prefs.presOrigen = null;
        S.plan = {}; S.despensa = []; await __arma(); const u = S.prefs.ultimoPlan, rl = u.referenciaLibre, m = __metaIndep();
        const cov = (v, meta) => Math.min(1, v/meta);
        const yo = __nutIndep(S.plan), libre = rl && rl.plan ? __nutIndep(rl.plan) : null;
        const dias = libre ? yo.map((x,d)=>({d, ck:+cov(x.k, m.kcal).toFixed(4), libreCk:+cov(libre[d].k, m.kcal).toFixed(4), cp:+cov(x.p, m.prot).toFixed(4), libreCp:+cov(libre[d].p, m.prot).toFixed(4), vacio:x.vacio, libreVacio:libre[d].vacio})) : null;
        return {dias, usada: rl && rl.usada, versionIgualLibre: rl ? versionPlan(S.plan)===rl.version : null, metaApp: [Math.round(u.metaKcal), Math.round(u.metaProt)], metaIndep: [Math.round(m.kcal), Math.round(m.prot)],
          motorPorDia: (u.porDia||[]).map(x=>[Math.round(x.k), Math.round(x.p)]), indepPorDia: yo.map(x=>[Math.round(x.k), Math.round(x.p)])};
      }, max);
      act[nombre] = r;
      cs.push(chk(`${nombre}: la meta del cálculo independiente coincide con la de la app`, r.metaApp[0]===r.metaIndep[0] && r.metaApp[1]===r.metaIndep[1], {app: r.metaApp, indep: r.metaIndep}));
      cs.push(chk(`${nombre}: el cálculo independiente por día coincide con el del planificador (±1 kcal, ±1 g)`, r.motorPorDia.length===7 && r.motorPorDia.every((x,d)=>Math.abs(x[0]-r.indepPorDia[d][0])<=1 && Math.abs(x[1]-r.indepPorDia[d][1])<=1), {motor: r.motorPorDia, indep: r.indepPorDia}));
      cs.push(chk(`${nombre}: los 7 días (también los vacíos) cubren ≥ la semana sin presión − 2 pp de calorías y − 1 pp de proteína`, r.dias && r.dias.length===7 && r.dias.every(x=>x.ck >= x.libreCk - 0.02 - 1e-9 && x.cp >= x.libreCp - 0.01 - 1e-9 && (!x.vacio || x.libreVacio)), r.dias && r.dias.filter(x=>!(x.ck >= x.libreCk - 0.02 - 1e-9 && x.cp >= x.libreCp - 0.01 - 1e-9))));
      if(r.usada) cs.push(chk(`${nombre}: cuando el motor vuelve a la semana sin presión, el plan es exactamente esa semana (misma versión)`, r.versionIgualLibre===true, r.versionIgualLibre));
    }
    cs.push(chk("se ejecutó al menos una vez el caso en que el motor vuelve a la semana sin presión (la prueba no se omite)", Object.values(act).some(x=>x.usada===true), Object.fromEntries(Object.entries(act).map(([k,v])=>[k, v.usada]))));
    act.tol = await pag.evaluate(()=>({tol: TOL_COB, fuente: /TOL_COB\.kcal\) \+ 400\*Math\.max\(0, rf\.cp - Math\.min\(1, prot\/m\.prot\) - TOL_COB\.prot\)/.test(planificaSemanaBase.toString())}));
    cs.push(chk("tolerancias unificadas: 0,02 (kcal) y 0,01 (proteína) en la búsqueda y en la aceptación", act.tol.tol.kcal===0.02 && act.tol.tol.prot===0.01 && act.tol.fuente, act.tol));
    // casos negativos con el fixture nutricional PASS (la nutrición sintética no basta para «apto»)
    act.neg = await pag.evaluate(()=>{ const r = {};
      const base = () => { __semana20(); S.prefs.presupuesto = 100000; __fixture("PASS"); revalidaPlan("prueba"); COMPRA_MEMO = null; };
      base(); r.control = estadoPlanActual().estado;
      base(); delete S.plan["6|Almuerzo"]; r.diaVacio = estadoPlanActual().estado;
      base(); const orig = window.compraEstimadaSemana; window.compraEstimadaSemana = () => null; r.compraNula = estadoPlanActual().estado; window.compraEstimadaSemana = orig;
      base(); S.precios = S.precios.filter(p=>p.alim!=="qa-k"); COMPRA_MEMO = null; r.sinPrecio = estadoPlanActual().estado;
      base(); __fixture("THROW"); { const e = estadoPlanActual(); r.errorEvaluador = e.estado; r.avisoError = (e.avisos||[]).some(x=>/falló/.test(x)); }
      base(); alimento("qa-k").prot = null; { const e = estadoPlanActual(); r.datosIncompletos = e.estado; r.avisoDatos = (e.avisos||[]).some(x=>/Faltan datos nutricionales/.test(x)); } alimento("qa-k").prot = 12;
      base(); __fixture(null); r.sinProtocolo = estadoPlanActual().estado;
      base(); __fixture("FAIL"); r.fail = estadoPlanActual().estado;
      base(); S.recetas = S.recetas.filter(x=>x.id!=="qa-rk"); r.recetaBorrada = estadoPlanActual().estado;
      return r; });
    const N = act.neg;
    cs.push(chk("control con fixture PASS y todo completo → «apto»", N.control==="apto", N.control));
    cs.push(chk("semana con un día vacío → «plan incompleto» (no apto como semana completa)", N.diaVacio==="incompleto", N.diaVacio));
    cs.push(chk("compra nula (no se pudo calcular) → no apto", N.compraNula!=="apto" && ["presupuesto_no_confirmado","no_confirmado"].includes(N.compraNula), N.compraNula));
    cs.push(chk("precio desconocido → «presupuesto no confirmado»", N.sinPrecio==="presupuesto_no_confirmado", N.sinPrecio));
    cs.push(chk("error del evaluador → «no confirmado» con aviso", N.errorEvaluador==="no_confirmado" && N.avisoError, N));
    cs.push(chk("dato nutricional desconocido (proteína null) → «no confirmado» con aviso", N.datosIncompletos==="no_confirmado" && N.avisoDatos, N));
    cs.push(chk("sin protocolo → «no confirmado»; FAIL → «insuficiente»; receta borrada → no apto", N.sinProtocolo==="no_confirmado" && N.fail==="insuficiente" && N.recetaBorrada!=="apto", N));
    // producción: el protocolo está desactivado (null al cargar) y el código no lo asigna en ningún otro lugar
    await recarga(pag);
    act.prod = await pag.evaluate(()=>{ const src = [...document.scripts].map(x=>x.textContent).filter(t=>!t.includes("window.__fixture")).join("\n");   /* sin el script de esta prueba */ return {valor: PROTOCOLO_NUTRICIONAL, asignaciones: (src.match(/PROTOCOLO_NUTRICIONAL\s*=(?!=)/g)||[]).length}; });
    cs.push(chk("producción: PROTOCOLO_NUTRICIONAL = null al cargar y una sola asignación en el código (la declaración)", act.prod.valor===null && act.prod.asignaciones===1, act.prod));
    // rutas alternativas sin protocolo: nunca «apto»
    act.rutas = await pag.evaluate(()=>new Promise(ok=>{ __semana20(); S.prefs.presupuesto = 1000000; __fixture(null); modalMenuBarato(); let t = 0;
      const iv = setInterval(()=>{ const e = document.querySelector("#modal [data-mb-estado]"); if(e || ++t > 150){ clearInterval(iv); const mb = e ? e.dataset.mbEstado : null; cierraModal();
        modalMenuPorTienda(); let u = 0; const iv2 = setInterval(()=>{ const rows = [...document.querySelectorAll("#modal [data-estado-alt]")].map(x=>x.dataset.estadoAlt);
          if(rows.length || ++u > 300){ clearInterval(iv2); cierraModal(); ok({menuBarato: mb, porTienda: rows}); } }, 100); } }, 100); }));
    cs.push(chk("sin protocolo: menú de menor costo y menú por tienda nunca «apto» (no confirmado)", act.rutas.menuBarato==="no_confirmado" && act.rutas.porTienda.length>0 && act.rutas.porTienda.every(x=>x==="no_confirmado"), act.rutas));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks: cs, actual: act};
  },

  // C4 — boletas y pagos
  async r3_c4_boletas_y_pagos(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = []; const act = {};
    await pag.evaluate(()=>{ __adulto(); __alim({id:"qa-arroz", nombre:"Arroz QA, crudo", cat:"Cereales", kcal:360, prot:7, carb:79, gras:1});
      __alim({id:"qa-fideo", nombre:"Fideos QA, crudos", cat:"Cereales", kcal:350, prot:12, carb:72, gras:1}); S.prefs.gastos = []; S.prefs.boletasRevision = []; guardar("alimentos","prefs"); });
    // carga por el formulario REAL; decide: qué botón tocar si la app pregunta (otra / misma / luego)
    const carga = (texto, decide) => pag.evaluate(async ([texto, decide])=>{
      modalBoleta(); document.querySelector("#bo-texto").value = texto; document.querySelector("#bo-leer").click(); await new Promise(ok=>setTimeout(ok, 30));
      const sels = [...document.querySelectorAll('[id^="bo-al-"]')];
      sels.forEach((sl,k)=>{ const desc = (document.querySelector("#bo-revisar").textContent||""); const id = /FIDEO/.test(sl.closest("div, tr, .item") ? sl.closest("div, tr, .item").textContent : "") ? "qa-fideo" : "qa-arroz";
        const it = window.__boItems ? null : null; if(![...sl.options].some(o=>o.value===id)){ const o = document.createElement("option"); o.value = id; o.textContent = id; sl.appendChild(o); } sl.value = id;
        const c = document.querySelector("#bo-c-"+k), u = document.querySelector("#bo-u-"+k); if(c && !(Number(c.value)>0)) c.value = 1; if(u) u.value = "kg"; });
      document.querySelector("#bo-guardar").click(); await new Promise(ok=>setTimeout(ok, 40));
      const pregunta = !!document.querySelector("#bq-otra");
      if(pregunta && decide) document.querySelector("#bq-"+decide).click();
      await new Promise(ok=>setTimeout(ok, 30)); if(document.querySelector("#modal")) cierraModal();
      const gs = gastos();
      return {pregunta, gastos: gs.length, activos: gs.filter(g=>!g.anulado).length, total: gs.filter(g=>!g.anulado).reduce((a,g)=>a+g.monto,0), precios: S.precios.filter(p=>p.origen==="boleta").length,
        revision: (S.prefs.boletasRevision||[]).length, historial: gs.map(g=>(g.historial||[]).map(h=>h.tipo+":"+(h.diferencia ?? h.monto)))};
    }, [texto, decide||null]);
    const A = "SUPERMERCADO QA\nARROZ QA 1KG 2.000\nFIDEOS QA 400G 1.000\nTOTAL 3.000\nFOLIO: 200001";
    const A_reord = "SUPERMERCADO QA\nFIDEOS QA 400G 1.000\nARROZ QA 1KG 2.000\nTOTAL 3.000\nFOLIO: 200001";
    const A_corr = "SUPERMERCADO QA\nARROZ QA 1KG 2.200\nFIDEOS QA 400G 1.000\nTOTAL 3.200\nFOLIO: 200001";
    const B = "SUPERMERCADO QA\nARROZ QA 1KG 1.500\nFIDEOS QA 400G 1.700\nTOTAL 3.200\nFOLIO: 200002";
    const SF = "SUPERMERCADO QA\nARROZ QA 1KG 2.700\nFIDEOS QA 400G 500\nTOTAL 3.200";
    const SF_reord = "SUPERMERCADO QA\nFIDEOS QA 400G 500\nARROZ QA 1KG 2.700\nTOTAL 3.200";
    act.pasos = {};
    act.pasos.A = await carga(A);
    act.pasos.A2 = await carga(A);
    cs.push(chk("misma boleta importada dos veces: 1 gasto ($3.000) y 2 precios (no se repiten)", act.pasos.A.gastos===1 && act.pasos.A2.gastos===1 && act.pasos.A2.total===3000 && act.pasos.A2.precios===2, act.pasos));
    act.pasos.Areord = await carga(A_reord);
    cs.push(chk("misma boleta con las líneas en otro orden: sigue 1 gasto y 2 precios", act.pasos.Areord.gastos===1 && act.pasos.Areord.precios===2 && !act.pasos.Areord.pregunta, act.pasos.Areord));
    act.pasos.Acorr = await carga(A_corr);
    act.correccion = await pag.evaluate(()=>{ const g = gastos()[0], p = S.precios.find(x=>x.origen==="boleta" && x.alim==="qa-arroz");
      return {monto: g.monto, historial: g.historial, precio: p.precio, anteriores: p.anteriores}; });
    cs.push(chk("misma boleta (mismo folio) con un precio corregido: sigue 1 gasto, ahora $3.200, historial «corrección +200» y el precio anterior guardado",
      act.pasos.Acorr.gastos===1 && act.correccion.monto===3200 && act.correccion.historial.some(h=>h.tipo==="corrección" && h.antes===3000 && h.despues===3200 && h.diferencia===200)
      && act.correccion.precio===2200 && (act.correccion.anteriores||[]).some(x=>x.precio===2000), act.correccion));
    act.pasos.B = await carga(B);
    cs.push(chk("otra boleta con el mismo importe ($3.200) y fecha pero otro folio: se suma (2 gastos, $6.400)", act.pasos.B.gastos===2 && act.pasos.B.total===6400 && !act.pasos.B.pregunta, act.pasos.B));
    act.pasos.SFluego = await carga(SF, "luego");
    act.revision = await pag.evaluate(()=>{ SUBVISTA = null; ir("presupuesto"); render(); const f = finanzasSemana();
      return {tarjeta: !!document.querySelector("#vista #boletas-revision [data-boleta-pend]"), pagado: f.pagado, estado: f.estado, exacto: f.exacto, nPorRevisar: f.nPorRevisar}; });
    cs.push(chk("boleta SIN folio parecida a otra del mismo día y tienda (mismo total): la app pregunta; «decidir después» no la suma, la deja por revisar y el saldo deja de ser exacto",
      act.pasos.SFluego.pregunta && act.pasos.SFluego.gastos===2 && act.pasos.SFluego.revision===1 && act.revision.tarjeta && act.revision.pagado===6400 && act.revision.exacto===false, {paso: act.pasos.SFluego, revision: act.revision}));
    act.decide = await pag.evaluate(async ()=>{ document.querySelector("#vista [data-boleta-pend]").click(); await new Promise(ok=>setTimeout(ok, 30)); document.querySelector("#bq-otra").click();
      await new Promise(ok=>setTimeout(ok, 30)); return {gastos: gastos().length, total: gastos().reduce((a,g)=>a+g.monto,0), revision: (S.prefs.boletasRevision||[]).length}; });
    cs.push(chk("al revisarla y elegir «es otra compra»: se suma una vez (3 gastos, $9.600) y sale de «por revisar»", act.decide.gastos===3 && act.decide.total===9600 && act.decide.revision===0, act.decide));
    act.pasos.SFreord = await carga(SF_reord);
    cs.push(chk("la boleta sin folio cargada otra vez con las líneas en otro orden: repetida (sigue en 3 gastos)", act.pasos.SFreord.gastos===3 && !act.pasos.SFreord.pregunta, act.pasos.SFreord));
    // recarga INMEDIATA (sin esperar los 250 ms del guardado)
    await pag.evaluate(()=>{ registraGasto({fecha:"2027-01-05", tienda:"QA", monto:1234, origen:"manual"}); guardar("prefs"); });
    await pag.reload(); await pag.waitForFunction(()=>typeof S!=="undefined" && typeof gastos==="function"); await pag.addScriptTag({content: AYUDA});
    act.recarga = await pag.evaluate(()=>({gastos: gastos().length, total: gastos().reduce((a,g)=>a+g.monto,0), precios: S.precios.filter(p=>p.origen==="boleta").length}));
    cs.push(chk("recarga inmediata tras guardar: 4 gastos ($10.834) y 6 precios de boleta, sin pérdidas ni duplicados", act.recarga.gastos===4 && act.recarga.total===10834 && act.recarga.precios===6, act.recarga));
    // conciliación de la compra pendiente con su pago real (interfaz real)
    act.concilia = await pag.evaluate(async ()=>{ __semana20(); S.prefs.presupuesto = 40000; guardar("alimentos","precios","recetas","plan","prefs"); COMPRA_MEMO = null;
      const antes = finanzasSemana(); SUBVISTA = null; ir("compras"); render();
      const b = document.querySelector("#vista #concilia-compra"); if(!b) return {boton:false};
      b.click(); document.querySelector("#cc-monto").value = "21.000"; document.querySelector("#cc-ok").click(); await new Promise(ok=>setTimeout(ok, 30)); COMPRA_MEMO = null;
      const g = gastos().find(x=>x.origen==="compra"), f = finanzasSemana();
      // 4.ª ronda (B2): la identidad de una conciliación es la de SU envío (un token por ventana abierta), no el conjunto de
      // productos: la misma compra enviada dos veces (doble toque) se rechaza; otra compra igual otro día sí se puede anotar
      const otra = conciliaCompra({monto:21000, fecha:hoyISO(), tienda:"", pendientes:[{id:"qa-k", g:980}], cotizado:20000, cotizadoExacto:true, token: g && g.ref ? g.ref.slice("compra|".length) : "sin-token"});
      return {boton:true, antes: {pagado: antes.pagado, pendiente: antes.pendiente}, gasto: g && {monto:g.monto, cotizado:g.cotizado, diferencia:g.diferencia, historial:g.historial.map(h=>h.tipo)},
        despues: {pagado: f.pagado, pendiente: f.pendiente, comprometido: f.comprometido}, repetida: otra.ok, despensa: (S.despensa||[]).filter(x=>x.alim==="qa-k").reduce((a,x)=>a+(x.cantidad||0),0)}; });
    const C = act.concilia;
    cs.push(chk("conciliación: estimado 20.000, pagado 21.000 → gasto con cotización, pago y diferencia +1.000; pendiente 0; pagado 21.000 (sin doble conteo)",
      C.boton && C.antes.pendiente===20000 && C.gasto && C.gasto.monto===21000 && C.gasto.cotizado===20000 && C.gasto.diferencia===1000 && C.gasto.historial.join()==="cotización,pago"
      && C.despues.pendiente===0 && C.despues.pagado===C.antes.pagado + 21000 && C.despues.comprometido===C.despues.pagado, C));
    cs.push(chk("conciliar la misma compra otra vez: rechazado (no se duplica)", C.repetida===false, C.repetida));
    // anular y restaurar por la interfaz: un solo registro, se cuenta 0 o 1 vez
    act.anula = await pag.evaluate(()=>{ const l = lunesISO(FECHA), pagado = () => pagosConfirmados(l, F3.sumaDias(l, 6)).pagado; const id = gastos().find(x=>x.origen==="compra").id;
      const p0 = pagado(); SUBVISTA = null; ir("presupuesto"); render();
      const boton = () => document.querySelector('#vista [data-gasto-anula="'+id+'"]');
      boton().click(); const p1 = pagado(); const repetir = anulaGasto(id, true); boton().click(); const p2 = pagado(); const g = gastos().find(x=>x.id===id);
      return {p0, p1, repetir, p2, registros: gastos().filter(x=>x.id===id).length, historial: g.historial.map(h=>h.tipo)}; });
    const N = act.anula;
    cs.push(chk("anular: deja de contar 21.000; anular de nuevo no hace nada; restaurar: vuelve a contar una sola vez; un solo registro con su historial",
      N.p1===N.p0 - 21000 && N.repetir===false && N.p2===N.p0 && N.registros===1 && N.historial.join()==="cotización,pago,anulado,restaurado", N));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close();
    // sincronización entre dos equipos con el servidor real del repositorio (D1 imitado en memoria)
    const DB = d1Memoria(); const eq = [];
    for(let k=0; k<2; k++){ const e = await abre(nav, base); await conServidorSync(e.ctx, DB); eq.push(e); }
    const [EA, EB] = eq.map(e=>e.pag);
    const sync = p => p.evaluate(async ()=>{ try{ await sincroniza(); return {ok:true}; }catch(e){ return {ok:false, error:String(e.message||e)}; } });
    // 4.ª ronda (B3): protocolo v2 (revisiones del servidor); el primer equipo crea la cuenta y el segundo se conecta a ella
    const conecta = (p, primero) => p.evaluate(async primero=>{ SYNC = primero ? {codigo:"QA-SYNC-R3-7F2K"} : {codigo:"QA-SYNC-R3-7F2K", inicial:true}; SYNC_GEN++; guardaSync(); }, primero);
    await EA.evaluate(()=>{ S.prefs.gastos = []; guardar("prefs"); }); await conecta(EA, true); act.s1 = await sync(EA);
    await conecta(EB, false); act.s2 = await sync(EB);
    await EA.evaluate(()=>{ registraGasto({fecha:"2027-01-04", tienda:"QA", monto:5000, origen:"manual", ref:"qa-sync-A", t:Date.now()}); guardar("prefs"); });
    await EB.evaluate(()=>{ registraGasto({fecha:"2027-01-04", tienda:"QA", monto:7000, origen:"manual", ref:"qa-sync-B", t:Date.now()}); guardar("prefs"); });
    act.s3 = [await sync(EA), await sync(EB), await sync(EA)];
    const lee = p => p.evaluate(()=>({refs: gastos().map(g=>g.ref).sort(), total: gastos().filter(g=>!g.anulado).reduce((a,g)=>a+g.monto,0)}));
    act.sync1 = {A: await lee(EA), B: await lee(EB)};
    cs.push(chk("sincronización (servidor real del repo, D1 en memoria): un gasto en cada equipo → los dos equipos tienen los 2, sin duplicar ($12.000)",
      act.s3.every(x=>x.ok) && ["A","B"].every(k=>act.sync1[k].refs.join()==="qa-sync-A,qa-sync-B" && act.sync1[k].total===12000), {sync: act.s3, ...act.sync1}));
    await EA.evaluate(()=>{ anulaGasto(gastos().find(g=>g.ref==="qa-sync-A").id, true); });
    await EB.evaluate(()=>{ const id = gastos().find(g=>g.ref==="qa-sync-B").id; S.prefs.gastos = gastos().filter(g=>g.id!==id); (S.prefs.gastosBorrados = S.prefs.gastosBorrados || []).push({id, t:Date.now()}); guardar("prefs"); });
    act.s4 = [await sync(EA), await sync(EB), await sync(EA)];
    act.sync2 = {A: await lee(EA), B: await lee(EB)};
    cs.push(chk("anulado en A y borrado en B: después de sincronizar, en los dos queda solo el de A anulado ($0) y el borrado no vuelve",
      act.s4.every(x=>x.ok) && ["A","B"].every(k=>act.sync2[k].refs.join()==="qa-sync-A" && act.sync2[k].total===0), {sync: act.s4, ...act.sync2}));
    for(const e of eq){ if(e.errores.length) cs.push(chk("sin errores de página (sincronización)", false, e.errores.slice(0,3))); await e.ctx.close(); }
    return {checks: cs, actual: act};
  },
  // C5 — stock, lotes y granel (P15)
  async r3_c5_stock_y_lotes(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = []; const act = {};
    // 7 almuerzos (lun 4 a dom 10 de enero de 2027) de 100 g de arroz; envase de 1 kg a $2.000 ($2 por gramo → $200 por porción)
    await pag.evaluate(()=>{ window.__arroz = (lotes, fecha) => { __adulto(); FECHA = fecha || "2027-01-04";
      __alim({id:"qa-arroz", nombre:"Arroz QA, crudo", cat:"Cereales", kcal:360, prot:7, carb:79, gras:1, fib:1}); __precio("qa-arroz", 2000, 1);
      __receta("qa-r-arroz", "Arroz QA 100 g", [{alim:"qa-arroz", g:100}]);
      S.despensa = (lotes||[]).map((l,k)=>({id:"lote-"+k, nombre:"Arroz QA", alim:"qa-arroz", cantidad:l.g, unidad:"g", vence:l.vence||null, lugar:l.lugar||"despensa", ...l.extra}));
      S.compras = {marcados:[], quitados:[]}; S.prefs.franjas = ["Almuerzo"]; S.prefs.sinLimite = false; S.prefs.presupuesto = 50000; S.prefs.gastos = [];
      S.plan = {}; for(let d=0; d<7; d++) S.plan[d+"|Almuerzo"] = {rec:"qa-r-arroz", porciones:1}; COMPRA_MEMO = null; ASIG_MEMO = null; guardar("alimentos","precios","recetas","plan","prefs","despensa");
      const mapa = ingredientesSemana(), t = tengoEnCasaPara("qa-arroz", demandasDe("qa-arroz", mapa["qa-arroz"])), as = asignacionStock();
      const porSlot = DIAS.map((_,d)=>Math.round(((as.porSlot[d+"|Almuerzo"])||{})["qa-arroz"]||0));
      SUBVISTA = null; ir("compras"); render();
      return {comprarG: Math.round(t.comprarG), porSlot, caja: Math.round(cajaSemana()), cajaPorSlot: DIAS.map((_,d)=>Math.round(cajaSlot(S.plan[d+"|Almuerzo"], d+"|Almuerzo"))),
        pideArroz: !!document.querySelector('#vista [data-marca="qa-arroz"]'), pendiente: Math.round(LISTA_ULT.pendiente||0), fechas: (t.pasos||[]).map(x=>x.fecha+":"+Math.round(x.usaG)),
        saldos: t.saldos, desconocidos: t.desconocidos||0, noVerificados: t.noVerificados||0,
        cajaVieja: Math.round(DIAS.reduce((a,_,d)=>a + cajaPorcion(receta("qa-r-arroz"), calculaReceta(receta("qa-r-arroz"),null)), 0))}; }; });
    act.estados = await pag.evaluate(()=>[F3.estadoLote({verificado:true}), F3.estadoLote({verificado:false}), F3.estadoLote({})]);
    cs.push(chk("motor: tres estados de lote (verificado / no_verificado / desconocido)", act.estados.join()==="verificado,no_verificado,desconocido", act.estados));
    act.desconocido = await pag.evaluate(()=>__arroz([{g:1000}]));
    act.despSin = await pag.evaluate(()=>{ SUBVISTA = null; ir("despensa"); render(); return {aviso: !!document.querySelector("#vista #desp-sin-confirmar"), pastilla: (document.querySelector('#vista [data-lote-estado]')||{}).dataset?.loteEstado || null,
      boton: !!document.querySelector('#vista [data-desp-confirma="lote-0"]')}; });
    act.cocina = await pag.evaluate(()=>{ const h = descuentaReceta(receta("qa-r-arroz"), 1); return {hechos: h.length, sinConfirmar: h.sinConfirmar || [], queda: S.despensa[0].cantidad}; });
    cs.push(chk("lote DESCONOCIDO (1 kg sin estado): no se descuenta solo — la lista pide 700 g, la caja cobra las 7 porciones ($1.400), Despensa lo marca «sin confirmar» con botón Confirmar, y cocinar no lo descuenta",
      act.desconocido.comprarG===700 && act.desconocido.pideArroz && act.desconocido.caja===1400 && act.desconocido.desconocidos===1 && act.despSin.aviso && act.despSin.pastilla==="desconocido" && act.despSin.boton
      && act.cocina.hechos===0 && act.cocina.sinConfirmar.length===1 && act.cocina.queda===1000, {lista: act.desconocido, despensa: act.despSin, cocina: act.cocina}));
    act.confirma = await pag.evaluate(()=>{ __arroz([{g:1000}]); SUBVISTA = null; ir("despensa"); render(); document.querySelector('#vista [data-desp-confirma="lote-0"]').click(); COMPRA_MEMO = null;
      const mapa = ingredientesSemana(), t = tengoEnCasaPara("qa-arroz", demandasDe("qa-arroz", mapa["qa-arroz"])); SUBVISTA = null; ir("compras"); render();
      return {verificado: S.despensa[0].verificado, comprarG: Math.round(t.comprarG), caja: Math.round(cajaSemana()), pideArroz: !!document.querySelector('#vista [data-marca="qa-arroz"]'), saldo: t.saldos && t.saldos["lote-0"]}; });
    cs.push(chk("al tocar «Confirmar» en Despensa: el lote cuenta — no se compra nada, caja $0 y queda un saldo de 300 g en el lote",
      act.confirma.verificado===true && act.confirma.comprarG===0 && act.confirma.caja===0 && !act.confirma.pideArroz && act.confirma.saldo===300, act.confirma));
    act.noVer = await pag.evaluate(()=>__arroz([{g:1000, extra:{verificado:false}}]));
    cs.push(chk("lote NO VERIFICADO («no sé si sirve»): igual que desconocido, se compra y se cobra", act.noVer.comprarG===700 && act.noVer.caja===1400 && act.noVer.noVerificados===1, act.noVer));
    act.vencen = await pag.evaluate(()=>__arroz([{g:300, vence:"2027-01-06", extra:{verificado:true}}, {g:200, vence:"2027-01-10", extra:{verificado:true}}]));
    cs.push(chk("varios consumos y lotes que vencen en días distintos: 300 g (vence mié) cubren lun–mié, 200 g (vence dom) cubren jue–vie; se compran 200 g (sáb y dom) y la caja cobra solo esas 2 porciones",
      act.vencen.comprarG===200 && act.vencen.porSlot.join()==="100,100,100,100,100,0,0" && act.vencen.caja===400 && act.vencen.cajaPorSlot.join()==="0,0,0,0,0,200,200", act.vencen));
    act.parcial = await pag.evaluate(()=>__arroz([{g:150, extra:{verificado:true}}]));
    act.dobleConteo = await pag.evaluate(()=>__arroz([{g:300, extra:{verificado:true}}]));
    cs.push(chk("cantidad parcial: 150 g cubren el lunes y la mitad del martes (caja del martes $100), se compran 550 g y la caja es $1.100",
      act.parcial.comprarG===550 && act.parcial.porSlot.join()==="100,50,0,0,0,0,0" && act.parcial.cajaPorSlot[1]===100 && act.parcial.caja===1100, act.parcial));
    cs.push(chk("sin doble conteo: con 300 g la caja cobra 4 porciones ($800) y la lista pide 400 g (la fórmula anterior por receta daba esos 300 g por suficientes en cada una de las 7 comidas → $0)",
      act.vencen && act.dobleConteo.caja===800 && act.dobleConteo.comprarG===400 && act.dobleConteo.cajaVieja===0, act.dobleConteo));
    act.futura = await pag.evaluate(()=>__arroz([{g:700, extra:{verificado:true, desde:"2027-01-08"}}]));
    cs.push(chk("compra futura (llega el viernes 8): cubre solo vie–dom; se compran 400 g para lun–jue", act.futura.comprarG===400 && act.futura.porSlot.join()==="0,0,0,0,100,100,100", act.futura));
    act.reserva = await pag.evaluate(()=>__arroz([{g:700, extra:{verificado:true, reservadoG:500}}]));
    cs.push(chk("reserva: de 700 g hay 500 g apartados para otra cosa → solo 200 g cuentan; se compran 500 g", act.reserva.comprarG===500 && act.reserva.porSlot.join()==="100,100,0,0,0,0,0", act.reserva));
    act.dosMeses = await pag.evaluate(()=>__arroz([{g:1000, vence:"2026-12-31", extra:{verificado:true}}], "2026-12-30"));
    cs.push(chk("consumo entre dos meses (semana lun 28 dic – dom 3 ene): el lote que vence el 31 de diciembre cubre solo lun–jue; se compran 300 g para 1–3 de enero",
      act.dosMeses.comprarG===300 && act.dosMeses.porSlot.join()==="100,100,100,100,0,0,0" && act.dosMeses.fechas.join()==="2026-12-28:100,2026-12-29:100,2026-12-30:100,2026-12-31:100,2027-01-01:0,2027-01-02:0,2027-01-03:0", act.dosMeses));
    act.misma = await pag.evaluate(()=>{ __arroz([{g:300, extra:{verificado:true}}]); const r = planificaSemana("equilibrado"); const pl = r.plan;
      return {cajaResumen: Math.round(r.resumen.caja), cajaAsignada: Math.round(cajaSemana(pl)), cajaPlanificador: r.resumen.cajaPlanificador!=null}; });
    cs.push(chk("el planificador informa la caja con la MISMA asignación de lotes que la lista (resumen = asignación sobre el plan armado)", act.misma.cajaResumen===act.misma.cajaAsignada && act.misma.cajaPlanificador, act.misma));
    // P15: congelador, lote pagado, granel sin suponer ahorro
    act.p15 = await pag.evaluate(async ()=>{ __arroz([]); __receta("qa-r-arroz2", "Arroz QA 200 g", [{alim:"qa-arroz", g:200}]);
      S.despensa = [{id:"frozen-lot-1", nombre:"Arroz QA", alim:"qa-arroz", cantidad:500, unidad:"g", vence:null, lugar:"congelador", pagado:true, verificado:true}];
      S.plan = {"0|Almuerzo": {rec:"qa-r-arroz2", porciones:1}}; delete S.prefs.capacidadCongelador; guardar("plan","despensa","prefs"); COMPRA_MEMO = null;
      SUBVISTA = null; ir("despensa"); render(); const antes = document.querySelector("#vista #desp-congelador").dataset.capG;
      const inp = document.querySelector("#vista #cap-cong"); inp.value = "20"; inp.dispatchEvent(new Event("change", {bubbles:true}));
      const d = document.querySelector("#vista #desp-congelador"); COMPRA_MEMO = null; SUBVISTA = null; ir("compras"); render();
      return {capAntes: antes, capacidad: S.prefs.capacidadCongelador, capG: d && d.dataset.capG, usoG: d && d.dataset.usoG, pideArroz: !!document.querySelector('#vista [data-marca="qa-arroz"]'), caja: Math.round(cajaSemana()),
        saldo: tengoEnCasaPara("qa-arroz", demandasDe("qa-arroz", ingredientesSemana()["qa-arroz"])).saldos["frozen-lot-1"]}; });
    cs.push(chk("P15: lote congelado pagado y verificado no se vuelve a cobrar (lista y caja) y queda su saldo (300 g)", !act.p15.pideArroz && act.p15.caja===0 && act.p15.saldo===300, act.p15));
    cs.push(chk("P15: capacidad del congelador registrada desde la interfaz (20 kg) y ocupación mostrada (500 g)", act.p15.capAntes==="" && act.p15.capacidad===20 && act.p15.capG==="20000" && act.p15.usoG==="500", act.p15));
    act.granel = await pag.evaluate(()=>{ const ch = {g:1000, clp:2000}, gr = {g:5000, clp:8000};
      const base = {chico:ch, grande:gr, requeridoG:700, consumoDiarioG:100, congela:true};
      return {sinCapacidad: F3.evaluaGranel({...base, capacidadLibreG:null, disponible:50000}),
        noCabe: F3.evaluaGranel({...base, capacidadLibreG:2000, disponible:50000}),
        sinPlata: F3.evaluaGranel({...base, capacidadLibreG:20000, disponible:5000}),
        sinConsumo: F3.evaluaGranel({...base, consumoDiarioG:null, capacidadLibreG:20000, disponible:50000}),
        vence: F3.evaluaGranel({...base, congela:false, vidaUtilDias:10, capacidadLibreG:null, disponible:50000}),
        // 6.ª ronda (R5-15): congelar no es duración ilimitada: el caso que conviene trae su plazo de congelador (90 días); sin él ya no se aprueba (ronda6 GRA-R6)
        conviene: F3.evaluaGranel({...base, capacidadLibreG:20000, disponible:50000, vidaCongeladoDias:90}),
        // 4.ª ronda (B4): más barato pero SIN presupuesto conocido ya no se aprueba antes de revisar el resto (ventaja de precio ≠ factible)
        masBarato: F3.evaluaGranel({chico:{g:1000, clp:2000}, grande:{g:2000, clp:1900}, requeridoG:700})}; });
    const G = act.granel;
    cs.push(chk("granel sin suponer ahorro: capacidad o consumo desconocidos → «no se puede confirmar»; no cabe o supera el presupuesto → no conviene; cabe, alcanza y sale más barato por lo usado → conviene",
      G.sinCapacidad.conviene===null && G.sinConsumo.conviene===null && G.noCabe.conviene===false && G.sinPlata.conviene===false && G.conviene.conviene===true && G.masBarato.conviene===null && G.masBarato.ventajaPrecio===true
      && G.conviene.desembolsoGrande===8000 && G.conviene.desembolsoChico===2000 && G.conviene.porKgGrande===1600 && G.conviene.porKgChico===2000, G));
    act.granelUI = await pag.evaluate(async ()=>{ S.precios.push({id:"qa-arroz-5", alim:"qa-arroz", tienda:"Feria (prom. Temuco)", tipo:"pag", precio:8000, cant:5, unidad:"kg", fecha:hoyISO()});
      S.despensa = []; S.plan = {}; for(let d=0; d<7; d++) S.plan[d+"|Almuerzo"] = {rec:"qa-r-arroz", porciones:1}; guardar("precios","plan","despensa"); COMPRA_MEMO = null; SUBVISTA = null; ir("compras"); render();
      modalTiendaItem("qa-arroz", 700); const e = document.querySelector("#ti-granel"); const r = e ? {estado: e.dataset.granel, texto: e.textContent.replace(/\s+/g," ").trim()} : null; cierraModal(); return r; });
    cs.push(chk("granel en la interfaz («¿Dónde comprar?»): compara costo por envase, por kilo y desembolso, da su veredicto con el motivo y advierte que más grande no siempre ahorra",
      act.granelUI && ["si","no","no_confirmado"].includes(act.granelUI.estado) && /\/kg/.test(act.granelUI.texto) && /no siempre ahorra/.test(act.granelUI.texto), act.granelUI));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks: cs, actual: act};
  },
  // C6 — presupuesto civil: diciembre 2026, enero y febrero 2027, semanas entre dos meses y tres fechas distintas
  async r3_c6_presupuesto_civil(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = []; const act = {};
    act.reparto = await pag.evaluate(()=>{ const r = (ini, fin, monto) => { const x = F3.repartePresupuesto({inicio:ini, fin, monto, reservaPct:10});
      return {reserva:x.reserva, operativo:x.operativo, dias:x.dias, suma: x.porDia.reduce((a,d)=>a+d.monto,0), enteros: x.porDia.every(d=>Number.isInteger(d.monto)), semanas: x.semanas.map(w=>w.lunes+":"+w.dias), sumaSem: x.semanas.reduce((a,w)=>a+w.monto,0)}; };
      return {dic: r("2026-12-01","2026-12-31",155000), ene: r("2027-01-01","2027-01-31",150000), feb: r("2027-02-01","2027-02-28",140000)}; });
    const R = act.reparto, okR = (x, dias, monto) => x.dias===dias && x.reserva===Math.round(monto*0.1) && x.operativo===monto - Math.round(monto*0.1) && x.suma===x.operativo && x.sumaSem===x.operativo && x.enteros;
    cs.push(chk("diciembre 2026: 31 días, reserva única 10 %, suma exacta; semanas lun 30 nov (6 días), 7, 14, 21 y 28 dic (4 días)", okR(R.dic, 31, 155000) && R.dic.semanas.join()==="2026-11-30:6,2026-12-07:7,2026-12-14:7,2026-12-21:7,2026-12-28:4", R.dic));
    cs.push(chk("enero 2027: 31 días; la semana del 28 dic aporta 3 días (1–3 ene)", okR(R.ene, 31, 150000) && R.ene.semanas.join()==="2026-12-28:3,2027-01-04:7,2027-01-11:7,2027-01-18:7,2027-01-25:7", R.ene));
    cs.push(chk("febrero 2027: 28 días, 4 semanas completas", okR(R.feb, 28, 140000) && R.feb.semanas.join()==="2027-02-01:7,2027-02-08:7,2027-02-15:7,2027-02-22:7", R.feb));
    // pagos en fechas reales: 31 dic y 1 ene caen en meses distintos; la semana que cruza los ve juntos
    act.pagos = await pag.evaluate(()=>{ __semana20(); S.prefs.presMeses = {"2026-12": {monto:155000, reserva:10}, "2027-01": {monto:150000, reserva:10}};
      S.prefs.gastos = []; registraGasto({fecha:"2026-12-31", tienda:"QA", monto:10000, origen:"manual"}); registraGasto({fecha:"2027-01-01", tienda:"QA", monto:7000, origen:"manual"}); guardar("prefs");
      FECHA = "2026-12-30"; COMPRA_MEMO = null; const lee = ym => { PM_VER = ym; SUBVISTA = null; ir("presupuesto"); render(); const t = document.querySelector("#vista #tarjeta-pres-mes");
        const v = k => { const e = t.querySelector("[data-pm-"+k+"]"); return e ? e.getAttribute("data-pm-"+k) : null; };
        return {pagado: v("pagado"), pendiente: v("pendiente"), marcado: v("marcado"), saldo: v("saldo"), consumo: v("consumo")}; };
      const dic = lee("2026-12"), ene = lee("2027-01"); PM_VER = null; const f = finanzasSemana();
      return {dic, ene, semana: {lunes: f.lunes, pagado: f.pagado, pendiente: f.pendiente}}; });
    const P = act.pagos;
    cs.push(chk("pagos por FECHA DE PAGO: el del 31 dic ($10.000) cuenta en diciembre y el del 1 ene ($7.000) en enero; la semana del 28 dic (cruza los dos meses) suma ambos ($17.000)",
      P.dic.pagado==="10000" && P.ene.pagado==="7000" && P.semana.lunes==="2026-12-28" && P.semana.pagado===17000, P));
    cs.push(chk("compra PENDIENTE por la fecha en que se compra (hoy, 30 dic): $20.000 en diciembre y nada en enero; saldo dic = 155.000 − 15.500 − 10.000 − 20.000 = 109.500",
      P.dic.pendiente==="20000" && P.ene.pendiente===null && P.dic.saldo==="109500", P));
    cs.push(chk("CONSUMO por la fecha de cada comida (no es pago): 4 almuerzos de $2.800 en diciembre ($11.200) y 3 en enero ($8.400)", P.dic.consumo==="11200" && P.ene.consumo==="8400", P));
    // marcado sin pago y luego su pago real: cuenta una sola vez
    act.marca = await pag.evaluate(async ()=>{ FECHA = "2026-12-30"; COMPRA_MEMO = null; SUBVISTA = null; ir("compras"); render(); document.querySelector('#vista [data-marca="qa-k"]').click(); await new Promise(ok=>setTimeout(ok, 30)); COMPRA_MEMO = null;
      const lee = () => { PM_VER = "2026-12"; SUBVISTA = null; ir("presupuesto"); render(); const t = document.querySelector("#vista #tarjeta-pres-mes"); const v = k => { const e = t.querySelector("[data-pm-"+k+"]"); return e ? e.getAttribute("data-pm-"+k) : null; };
        return {pagado: v("pagado"), pendiente: v("pendiente"), marcado: v("marcado"), saldo: v("saldo")}; };
      const marcado = lee();
      // la persona declara que ya está en un gasto anotado → deja de ser compromiso; luego se deshace para seguir la prueba
      PM_VER = null; SUBVISTA = null; ir("presupuesto"); render(); const antes = finanzasSemana().marcadoSinPago; const a = document.querySelector("#vista [data-marcado-pagado]");
      let declarado = null; if(a){ a.click(); await new Promise(ok=>setTimeout(ok, 20));
        // 5.ª ronda (R4-06): ya no basta «sí, ya está anotado»: se elige EL pago (hay dos en esta semana); la comprobación no cambia
        const elige = document.querySelector("#modal [data-vincula-gasto]") || document.querySelector("#cf-si"); const montoElegido = elige.dataset.vinculaGasto ? (gastos().find(g=>g.id===elige.dataset.vinculaGasto)||{}).monto : null;
        elige.click(); await new Promise(ok=>setTimeout(ok, 20)); if(document.querySelector("#av-ok")) cierraModal(); COMPRA_MEMO = null;
        // 6.ª ronda (R5-06): un pago cubre solo SU monto; lo que falta se cierra solo si la persona CONFIRMA la diferencia (botón de la interfaz)
        const parcial = finanzasSemana().marcadoSinPago, conf = document.querySelector("#modal [data-confirma-dif]"); if(conf){ conf.click(); await new Promise(ok=>setTimeout(ok, 20)); } if(document.querySelector("#vp-listo")) document.querySelector("#vp-listo").click(); COMPRA_MEMO = null;
        declarado = {antes, montoElegido, parcial, confirmoDiferencia: !!conf, despues: finanzasSemana().marcadoSinPago, sigueMarcado: (S.compras.marcados||[]).includes("qa-k")};
        const cq = compromisoAbierto("qa-k"); if(cq){ delete cq.pagos; delete cq.pago; delete cq.diferencia; } delete S.compras.pagados["qa-k"]; COMPRA_MEMO = null; }
      registraGasto({fecha:"2026-12-30", fechaCompra:"2026-12-29", tienda:"QA", monto:21000, origen:"compra", ref:"qa-compra-dic"}); S.compras.pagados = {"qa-k": "qa-compra-dic"}; guardar("prefs","compras"); COMPRA_MEMO = null;
      const pagado = lee(); SUBVISTA = null; ir("presupuesto"); render(); const fila = [...document.querySelectorAll("#vista [data-gasto]")].map(e=>e.textContent.replace(/\s+/g," ")).find(t=>/compra del/.test(t)) || null; PM_VER = null;
      return {marcado, declarado, pagado, fila}; });
    const M = act.marca;
    cs.push(chk("marcado como comprado sin pago anotado (aunque la semana ya tenga OTROS pagos, de $17.000): cuenta UNA vez en el mes ($20.000 como compromiso; saldo igual 109.500)", M.marcado.marcado==="20000" && M.marcado.pendiente==="0" && M.marcado.saldo==="109500", M.marcado));
    cs.push(chk("«ya lo anoté como gasto» (interfaz de Presupuesto): el pago elegido cubre solo su monto (queda 20.000 − pago) y con la diferencia CONFIRMADA deja de contarse, sin borrar la marca", M.declarado && M.declarado.antes===20000 && M.declarado.montoElegido>0 && M.declarado.parcial===20000 - Math.min(20000, M.declarado.montoElegido) && M.declarado.confirmoDiferencia===(M.declarado.montoElegido<20000) && M.declarado.despues===0 && M.declarado.sigueMarcado, M.declarado));
    cs.push(chk("al anotar su pago real vinculado a lo marcado ($21.000, pagado 30 dic, compra del 29 dic): deja de contarse como marcado, cuenta el pago (31.000 pagado) y el saldo baja solo por la diferencia (108.500); se ven las dos fechas",
      M.pagado.marcado===null && M.pagado.pagado==="31000" && M.pagado.saldo==="108500" && /compra del 29/.test(M.fila||""), M));
    act.reserva = await pag.evaluate(()=>{ FECHA = "2027-01-06"; S.compras = {marcados:[], quitados:[]}; COMPRA_MEMO = null; PM_VER = "2027-01"; SUBVISTA = null; ir("presupuesto"); render();
      const b = document.querySelector("#vista [data-usa-pres-mes]"); const monto = b && Number(b.dataset.usaPresMes); if(b) b.click(); COMPRA_MEMO = null; const f = finanzasSemana(); PM_VER = null;
      return {monto, presupuesto: S.prefs.presupuesto, reservaSemana: f.reserva, maximo: f.maximo}; });
    cs.push(chk("reserva única: usar la semana del mes (7 días de enero = $30.484) como máximo semanal no vuelve a descontar reserva", act.reserva.monto>0 && act.reserva.presupuesto===act.reserva.monto && act.reserva.reservaSemana===0 && act.reserva.maximo===act.reserva.monto, act.reserva));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks: cs, actual: act};
  },
  // C7 — perfiles protegidos y hogar, desde la interfaz real y tras recargar
  async r3_c7_hogar_y_protegidos(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = []; const act = {};
    await pag.evaluate(()=>{ __adulto(); S.prefs.miembros = []; S.prefs.hogar = {adultos:1, adolescentes:0, ninos:0}; S.prefs.personas = 1; guardar("perfil","prefs");
      __alim({id:"qa-mani", nombre:"Maní tostado QA", cat:"Frutos secos", kcal:600, prot:25, carb:15, gras:50}); __receta("qa-r-mani", "Ensalada QA con maní", [{alim:"qa-mani", g:30}]);
      __alim({id:"qa-pollo", nombre:"Pollo QA, pechuga", cat:"Carnes", kcal:165, prot:31, carb:0, gras:4}); __receta("qa-r-pollo", "Pollo QA", [{alim:"qa-pollo", g:150}]); guardar("alimentos","recetas");
      SUBVISTA = null; ir("perfil"); render(); });
    // agregar un integrante por la interfaz: Ana, 11 años, alergia al maní; Beto, 40 años, vegetariano
    // 4.ª ronda (B7): CLIC real sobre el botón (antes foco + Enter, que ocultaba si la barra fija lo tapaba)
    const agrega = async (nombre, edad, alergias, estilo) => { await pag.click("#vista #miembro-nuevo", {timeout:5000}); await pag.fill("#mi-nombre", nombre); await pag.fill("#mi-edad", String(edad));
      if(alergias) await pag.fill("#mi-alergias", alergias); if(estilo) await pag.selectOption("#mi-estilo", estilo); await pag.click("#mi-guarda"); await pag.waitForTimeout(50);
      // si la app muestra un aviso (p. ej. «es menor de edad…»), la persona lo cierra con su botón: no se escribe «detrás» del aviso
      if(await pag.locator("#av-ok").count()){ avisosHogar.push(await pag.evaluate(()=>(document.querySelector("#modal")||{}).textContent.replace(/\s+/g," ").trim().slice(0,200))); await pag.click("#av-ok"); await pag.waitForTimeout(50); } };
    const avisosHogar = [];
    await agrega("Ana", 11, "maní", null); await agrega("Beto", 40, null, "vegetariana");
    await recarga(pag);
    act.tras = await pag.evaluate(()=>{ SUBVISTA = null; ir("perfil"); render();
      return {miembros: (S.prefs.miembros||[]).map(m=>m.titular ? "titular" : m.nombre+":"+m.edad+":"+(m.alergias||[]).join("|")+":"+(m.estilo||"")), hogar: hogar(), personas: S.prefs.personas,
        tarjeta: document.querySelectorAll("#vista #tarjeta-hogar [data-miembro]").length, mani: compatibilidad(receta("qa-r-mani")).motivos, pollo: compatibilidad(receta("qa-r-pollo")).motivos,
        metasAdulto: metas().kcal!=null, kcalMiembros: (S.prefs.miembros||[]).some(m=>m.kcal!=null || m.prot!=null)}; });
    const T = act.tras;
    cs.push(chk("integrantes agregados desde Perfil y conservados al recargar: tú + Ana (11, maní) + Beto (40, vegetariano); hogar = 2 adultos y 1 niño",
      T.miembros.join()==="titular,Ana:11:maní:,Beto:40::vegetariana" && T.hogar.adultos===2 && T.hogar.ninos===1 && T.personas===3 && T.tarjeta===3, T));
    cs.push(chk("restricciones individuales aplicadas a las comidas compartidas y atribuidas: «contiene maní (Ana)», «no es vegetariana (Beto)»",
      T.mani.some(x=>/maní \(Ana\)/.test(x)) && T.pollo.some(x=>/vegetariana \(Beto\)/.test(x)), {mani: T.mani, pollo: T.pollo}));
    cs.push(chk("sin metas para los integrantes (solo el titular adulto tiene metas estimadas)", T.metasAdulto && !T.kcalMiembros, T));
    act.plan = await pag.evaluate(async ()=>{ const r = await __arma(); const recs = [...new Set(Object.values(S.plan).map(s=>s.rec))].map(receta).filter(Boolean);
      return {n: r.n, conMani: recs.filter(x=>compatibilidad(x).alergia).map(x=>x.nombre), conCarne: recs.filter(x=>(x.ing||[]).some(i=>["Carnes","Pescados"].includes((alimento(i.alim)||{}).cat))).map(x=>x.nombre),
        resumen: __t(textoResumenPlan(S.prefs.ultimoPlan))}; });
    cs.push(chk("plan armado del hogar: sin maní ni carne, y el resumen dice que los menores reciben porciones generales sin metas",
      act.plan.n>0 && !act.plan.conMani.length && !act.plan.conCarne.length && /Menores del hogar: porciones generales/.test(act.plan.resumen), {...act.plan, resumen: act.plan.resumen.slice(0, 300)}));
    // integrante en embarazo (editar por la interfaz)
    await pag.evaluate(()=>{ SUBVISTA = null; ir("perfil"); render(); });
    const idBeto = await pag.evaluate(()=>S.prefs.miembros.find(m=>m.nombre==="Beto").id);
    await pag.click(`#vista [data-miembro-edita="${idBeto}"]`, {timeout:5000}); await pag.fill("#mi-nombre", "Carla"); await pag.fill("#mi-edad", "31"); await pag.selectOption("#mi-etapa", "embarazo"); await pag.selectOption("#mi-estilo", ""); await pag.click("#mi-guarda");
    await recarga(pag);
    act.embarazo = await pag.evaluate(async ()=>{ await __arma(); const t = __t(textoResumenPlan(S.prefs.ultimoPlan));
      return {miembro: S.prefs.miembros.find(m=>m.id && m.nombre==="Carla"), protegidos: /integrante con embarazo, lactancia o una condición de salud/i.test(t) && /profesional/.test(t), deficit: /déficit|bajar de peso/i.test(t), huella: JSON.parse(F3.huellaPerfil(S.perfil, S.prefs)).miembros.length}; });
    cs.push(chk("integrante editado a «embarazo» por la interfaz y tras recargar: porciones generales, sin metas, orientación profesional, sin déficit; la huella del plan lo incluye",
      act.embarazo.miembro && act.embarazo.miembro.etapa==="embarazo" && act.embarazo.protegidos && !act.embarazo.deficit && act.embarazo.huella===3, act.embarazo));
    // titular adolescente (edad 15 por la interfaz) que pide bajar de peso
    await pag.evaluate(()=>{ S.prefs.miembros = []; S.prefs.hogar = {adultos:1, adolescentes:0, ninos:0}; S.prefs.personas = 1; S.perfil.objetivo = "bajar"; guardar("perfil","prefs"); SUBVISTA = null; ir("perfil"); render(); });
    await pag.fill('#vista [data-perfil="edad"]', "15"); await pag.dispatchEvent('#vista [data-perfil="edad"]', "change");
    await recarga(pag);
    act.adol = await pag.evaluate(async ()=>{ SUBVISTA = null; ir("perfil"); render(); const seguro = !!document.querySelector("#vista #perfil-seguro"), metasTxt = /Tus metas del día/.test(document.querySelector("#vista").textContent);
      const r = await __arma(); const t = __t(textoResumenPlan(S.prefs.ultimoPlan));
      return {edad: S.perfil.edad, seguro, metasTxt, kcal: metas().kcal, n: r.n, deficit: /déficit|bajar de peso|-20 ?%/i.test(t), orienta: /profesional|adulto de confianza|pediatra|nutricionista/i.test(t)}; });
    cs.push(chk("titular de 15 años que pidió bajar de peso (edad cambiada en Perfil, tras recargar): modo seguro, sin metas ni déficit, orientación profesional, y la organización neutral de comidas sigue disponible",
      String(act.adol.edad)==="15" && act.adol.seguro && !act.adol.metasTxt && act.adol.kcal==null && act.adol.n>0 && !act.adol.deficit && act.adol.orienta, act.adol));
    // titular adulta en embarazo (selector de Perfil)
    await pag.evaluate(()=>{ S.perfil.objetivo = "mantener"; guardar("perfil"); SUBVISTA = null; ir("perfil"); render(); });
    await pag.fill('#vista [data-perfil="edad"]', "30"); await pag.dispatchEvent('#vista [data-perfil="edad"]', "change");
    await pag.selectOption("#vista #perfil-etapa", "embarazo");
    await recarga(pag);
    act.emb = await pag.evaluate(async ()=>{ SUBVISTA = null; ir("perfil"); render(); const seguro = !!document.querySelector("#vista #perfil-seguro"); const r = await __arma(); const t = __t(textoResumenPlan(S.prefs.ultimoPlan));
      return {etapa: S.perfil.etapa, seguro, kcal: metas().kcal, n: r.n, orienta: /profesional|matrona|nutricionista/i.test(t), deficit: /déficit/i.test(t)}; });
    cs.push(chk("titular en embarazo (selector de Perfil, tras recargar): modo seguro, sin metas automáticas, orientación profesional, organización neutral disponible",
      act.emb.etapa==="embarazo" && act.emb.seguro && act.emb.kcal==null && act.emb.n>0 && act.emb.orienta && !act.emb.deficit, act.emb));
    // quitar integrantes por la interfaz
    await pag.evaluate(()=>{ S.perfil.etapa = ""; guardar("perfil"); S.prefs.miembros = [{id:"titular", titular:true}, {id:"qa-x", nombre:"Ana", edad:11, etapa:"", alergias:["maní"], estilo:"", excluye:[]}]; sincronizaHogar(); guardar("prefs"); SUBVISTA = null; ir("perfil"); render(); });
    await pag.click('#vista [data-miembro-quita="qa-x"]', {timeout:5000}); await pag.click("#cf-si");
    act.quita = await pag.evaluate(()=>({miembros: (S.prefs.miembros||[]).length, mani: compatibilidad(receta("qa-r-mani")).alergia}));
    cs.push(chk("quitar al último integrante por la interfaz: vuelve al hogar simple y su alergia deja de aplicarse", act.quita.miembros===0 && act.quita.mani===false, act.quita));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks: cs, actual: act};
  },
  // C8 — accesibilidad con una semana LLENA de recetas: zoom real 200 %, reflujo a 320 px, teclado completo y nombres
  // accesibles calculados por el propio navegador (árbol de accesibilidad de Chromium). Lector de pantalla real: BLOCKED.
  async r3_c8_accesibilidad(nav, base){
    const prep = await abre(nav, base); const cs = []; const act = {};
    await prep.pag.evaluate(async ()=>{ __adulto(); S.prefs.franjas = ["Desayuno","Almuerzo","Once","Cena"]; S.prefs.presupuesto = 80000; S.prefs.sinLimite = false; guardar("prefs"); await __arma(); });
    await prep.pag.waitForTimeout(600);
    const ls = await prep.pag.evaluate(()=>Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith("ma_")).map(k=>[k, localStorage.getItem(k)])));
    act.llena = await prep.pag.evaluate(()=>({espacios: 7*S.prefs.franjas.length, conReceta: Object.values(S.plan).filter(s=>s && receta(s.rec)).length}));
    await prep.ctx.close();
    cs.push(chk("semana llena de recetas para la prueba (28 espacios)", act.llena.conReceta===act.llena.espacios && act.llena.espacios===28, act.llena));
    const ctx = await nav.newContext({viewport:{width:640, height:400}, deviceScaleFactor:2, timezoneId:"America/Santiago", locale:"es-CL", serviceWorkers:"block"});
    await ctx.addInitScript(ls=>{ if(!localStorage.getItem("ma_prefs")) for(const [k,v] of Object.entries(ls)) localStorage.setItem(k, v); }, ls);
    const pag = await ctx.newPage(); const errores = []; pag.on("pageerror", e=>errores.push(e.message));
    const r = new Date(RELOJ); await pag.clock.install({time:r}); await pag.clock.pauseAt(r); await pag.clock.resume();
    await pag.goto(base + HTML); await pag.waitForFunction(()=>typeof S!=="undefined" && typeof render==="function");
    const vistas = ["hoy","semana","compras","presupuesto","perfil"];
    const mide = () => pag.evaluate(vs=>vs.map(v=>{ SUBVISTA = null; ir(v); render(); scrollTo(0,0);
      const fuera = [...document.querySelectorAll("#vista button, #vista input, #vista select, #vista a")].filter(e=>e.offsetParent!==null).filter(e=>{ const b = e.getBoundingClientRect(); return b.width>0 && (b.left < -1 || b.right > innerWidth + 1); });
      return {v, ancho: innerWidth, dpr: devicePixelRatio, hScroll: document.documentElement.scrollWidth > innerWidth + 1, fuera: fuera.length, ejemplo: fuera.slice(0,2).map(e=>e.outerHTML.slice(0,80))}; }), vistas);
    act.z200 = await mide();
    cs.push(chk("zoom real 200 % (dpr 2, 640 px CSS) con la semana llena: sin scroll horizontal ni controles cortados en Inicio, Mi semana, Compras, Presupuesto y Perfil",
      act.z200.every(x=>x.dpr===2 && !x.hScroll && !x.fuera), act.z200.filter(x=>x.hScroll || x.fuera)));
    await pag.setViewportSize({width:320, height:256}); act.z400 = await mide();
    cs.push(chk("reflujo a 320 px CSS (≈ 400 %): sin scroll horizontal ni controles cortados en las 5 pantallas", act.z400.every(x=>!x.hScroll && !x.fuera), act.z400.filter(x=>x.hScroll || x.fuera)));
    await pag.setViewportSize({width:640, height:400});
    // nombres accesibles calculados por Chromium (CDP Accessibility.getFullAXTree)
    const cdp = await ctx.newCDPSession(pag); act.nombres = {};
    for(const v of vistas){ await pag.evaluate(v=>{ SUBVISTA = null; ir(v); render(); }, v);
      const {nodes} = await cdp.send("Accessibility.getFullAXTree");
      const ctrl = nodes.filter(nd=>!nd.ignored && ["button","textbox","combobox","checkbox","link","spinbutton","searchbox","radio","switch","slider","listbox"].includes(nd.role && nd.role.value));
      const sin = ctrl.filter(nd=>!String((nd.name && nd.name.value) || "").trim());
      act.nombres[v] = {controles: ctrl.length, sinNombre: sin.length, ejemplo: sin.slice(0,3).map(nd=>nd.role.value)}; }
    cs.push(chk("nombre accesible (calculado por el navegador) en todos los controles de las 5 pantallas", Object.values(act.nombres).every(x=>x.controles>0 && x.sinNombre===0), act.nombres));
    // teclado: Tab recorre TODOS los controles visibles de Mi semana, cada uno con foco visible; Enter abre «Armar», Tab no se escapa de la ventana, Escape la cierra
    await pag.evaluate(()=>{ SUBVISTA = null; ir("semana"); render(); document.activeElement && document.activeElement.blur(); scrollTo(0,0); });
    const total = await pag.evaluate(()=>[...document.querySelectorAll("#vista button, #vista input, #vista select, #vista a[href], #vista summary")].filter(e=>!e.disabled && e.offsetParent!==null && e.tabIndex>=0).length);
    const vistos = new Set(); let sinFoco = [], fuera = 0;
    for(let t=0; t<total + 40; t++){ await pag.keyboard.press("Tab");
      const f = await pag.evaluate(()=>{ const e = document.activeElement; if(!e || e===document.body) return null; const st = getComputedStyle(e);
        if(!e.dataset.qaK) e.dataset.qaK = Math.random().toString(36).slice(2);
        return {k: e.dataset.qaK, enVista: !!e.closest("#vista"), visible: (st.outlineStyle!=="none" && parseFloat(st.outlineWidth)>0) || st.boxShadow!=="none", html: e.outerHTML.slice(0,70)}; });
      if(!f) continue; if(f.enVista){ vistos.add(f.k); if(!f.visible) sinFoco.push(f.html); } else fuera++; }
    act.teclado = {controles: total, alcanzados: vistos.size, sinFocoVisible: [...new Set(sinFoco)].slice(0,5), nSinFoco: new Set(sinFoco).size};
    cs.push(chk("teclado: con Tab se alcanzan todos los controles visibles de Mi semana (semana llena), cada uno con foco visible", vistos.size>=total && total>20 && act.teclado.nSinFoco===0, act.teclado));
    await pag.evaluate(()=>{ SUBVISTA = null; ir("semana"); render(); const b = document.querySelector("#vista #armar-semana"); b && b.focus(); });
    await pag.keyboard.press("Enter"); await pag.waitForTimeout(80);
    const modal = await pag.evaluate(()=>!!document.querySelector("#modal"));
    let escapa = false; for(let t=0; t<40; t++){ await pag.keyboard.press("Tab"); if(await pag.evaluate(()=>!document.activeElement || !document.activeElement.closest("#modal"))) { escapa = true; break; } }
    for(let t=0; t<5; t++){ await pag.keyboard.press("Shift+Tab"); if(await pag.evaluate(()=>!document.activeElement || !document.activeElement.closest("#modal"))) { escapa = true; break; } }
    await pag.keyboard.press("Escape"); await pag.waitForTimeout(50);
    const tras = await pag.evaluate(()=>({cerrado: !document.querySelector("#modal"), foco: document.activeElement && document.activeElement.id}));
    act.modal = {abre: modal, escapa, ...tras};
    cs.push(chk("teclado: Enter abre «Armar semana», Tab y Mayús+Tab no se escapan de la ventana, Escape la cierra y el foco vuelve al botón", modal && !escapa && tras.cerrado && tras.foco==="armar-semana", act.modal));
    cs.push(chk("lector de pantalla real (VoiceOver en iPhone / NVDA) y Safari", null, "BLOCKED: no hay iPhone ni Windows en este entorno; queda como prueba manual pendiente (docs/QA_FASE_3.md)"));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    await ctx.close(); return {checks: cs, actual: act};
  },
  async r3_c4_d1_real(){
    return {checks: [chk("sincronización con el D1 real de Cloudflare entre dos equipos", null, "NOT_RUN: este entorno no llega a Cloudflare; r3_c4_boletas_y_pagos usa el código real del servidor (worker/index.js) con una base SQLite en memoria")], actual: null};
  },
};

const nav = await chromium.launch();
const srv = await servidor(); const base = `http://127.0.0.1:${srv.address().port}`;
const salida = [];
for(const [id, fn] of Object.entries(PRUEBAS)){
  if(SOLO.length && !SOLO.includes(id)) continue;
  const t0 = Date.now(); let r;
  try{ r = await fn(nav, base); }catch(e){ r = {checks: [chk("ejecución", false, String(e).slice(0, 1500))], actual: null}; }
  const st = estado(r.checks);
  salida.push({id, status: st, checks: r.checks, actual: r.actual, ms: Date.now()-t0});
  const malos = r.checks.filter(c=>c.ok!==true).map(c=>c.nombre.slice(0, 90));
  console.log(id.padEnd(38), st.padEnd(8), `${r.checks.filter(c=>c.ok===true).length}/${r.checks.length}`, malos.join(" · ").slice(0, 300));
}
await nav.close(); srv.close();
const resumen = salida.reduce((a,x)=>(a[x.status]=(a[x.status]||0)+1, a), {});
const comp = salida.flatMap(x=>x.checks).reduce((a,c)=>{ const k = c.ok===true ? "PASS" : c.ok===false ? "FAIL" : /^BLOCKED/.test(String(c.detalle)) ? "BLOCKED" : "NOT_RUN"; a[k]=(a[k]||0)+1; a.total++; return a; }, {total:0});
fs.writeFileSync(SALIDA, JSON.stringify({ronda: 3, html_sha: HTML_SHA, base_commit: COMMIT, html_igual_a_commit: HTML_IGUAL, snapshot_id: SNAPSHOT_ID, reloj: RELOJ, zona: "America/Santiago",
  navegador: "Chromium " + nav.version(), resumen, comprobaciones: comp, pruebas: salida}, null, 1));
console.log(JSON.stringify(resumen), JSON.stringify(comp));
