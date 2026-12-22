// QA fase 3: ejecuta la matriz tests/fixtures/qa_fase3_matriz.json (34 casos SINTÉTICOS) contra la app real.
// Chromium + Playwright, servidor local, navegador limpio por caso, reloj fijo (lunes 2027-01-04 10:00, America/Santiago)
// y precios = snapshot local del repositorio (app/datos, su sha256 queda en snapshot_id). Nada se publica ni se envía.
// Uso: node qa/fase3/matriz.mjs [--html=/ruta/servida/desde/app.html] [--salida=qa/fase3/resultado_matriz.json] [--solo=P01,F03]
// Estados: PASS / FAIL / BLOCKED / NOT_RUN. Un caso es PASS solo si TODAS sus comprobaciones pasan (sin «verdes» parciales).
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
const HTML = arg("html") || "/Mi%20alimentacion%20v1.4.html";
const SALIDA = path.resolve(RAIZ, arg("salida") || "qa/fase3/resultado_matriz.json");
const SOLO = arg("solo").split(",").filter(Boolean);
const MATRIZ = JSON.parse(fs.readFileSync(path.join(RAIZ, "tests/fixtures/qa_fase3_matriz.json"), "utf8"));
const RELOJ = "2027-01-04T10:00:00-03:00";   // lunes; la semana que arma la app es 4–10 de enero (completa dentro del mes)

const sha = f => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex").slice(0, 12);
const SNAP = ["datos/catalogo.json", "datos/precios_alimento.json", "datos/supermercados.json", "datos/odepa.json"].filter(f=>fs.existsSync(path.join(APP, f)));
const SNAPSHOT_ID = "snap-" + SNAP.map(f=>sha(path.join(APP, f))).join("-");
const BASE_COMMIT = (()=>{ try{ return execSync("git rev-parse --short HEAD", {cwd: RAIZ}).toString().trim(); }catch(e){ return null; } })();
const HTML_SHA = sha(path.join(APP, decodeURIComponent(HTML)));
// ¿el HTML analizado es exactamente el del commit base? (si no, el resultado no se puede atribuir a ese commit)
const HTML_IGUAL_COMMIT = (()=>{ try{ execSync(`git diff --quiet HEAD -- "app${decodeURIComponent(HTML)}"`, {cwd: RAIZ}); return true; }catch(e){ return false; } })();

// Presupuesto mensual → la semana 4–10 de enero con el reparto civil por día (misma regla que F3.repartePresupuesto,
// calculada aquí para que la línea base sin motor reciba exactamente el mismo dato de entrada).
function semanaDeMes(monto){
  if(monto==null) return null;
  const nd = 31, base = Math.floor(monto/nd), resto = monto - base*nd;
  let t = 0; for(let d=4; d<=10; d++) t += base + (d-1 < resto ? 1 : 0); return t;
}

function servidor(){
  const tipos = {".html":"text/html; charset=utf-8", ".json":"application/json", ".js":"text/javascript", ".webmanifest":"application/manifest+json",
                 ".png":"image/png", ".jpg":"image/jpeg", ".webp":"image/webp", ".svg":"image/svg+xml"};
  const s = http.createServer((req, res)=>{
    const ruta = path.join(APP, decodeURIComponent(new URL(req.url, "http://x").pathname));
    if(!ruta.startsWith(APP) || !fs.existsSync(ruta) || fs.statSync(ruta).isDirectory()){ res.writeHead(404); return res.end(); }
    res.writeHead(200, {"content-type": tipos[path.extname(ruta)] || "application/octet-stream"}); fs.createReadStream(ruta).pipe(res);
  });
  return new Promise(ok => s.listen(0, "127.0.0.1", ()=>ok(s)));
}

async function pagina(nav, base, vp, dsf){
  const ctx = await nav.newContext({viewport: vp || {width: 390, height: 844}, deviceScaleFactor: dsf || 1, timezoneId: "America/Santiago", locale: "es-CL", serviceWorkers: "block"});
  const pag = await ctx.newPage();
  await pag.clock.install({time: new Date(RELOJ)});
  await pag.clock.pauseAt(new Date(RELOJ)); await pag.clock.resume();
  const errores = [];
  pag.on("pageerror", e => errores.push(e.message));
  await pag.addInitScript(()=>{ if(!localStorage.getItem("ma_prefs")) localStorage.setItem("ma_prefs", JSON.stringify({bienvenida:{hecho:true}})); });
  await pag.goto(base + HTML);
  await pag.waitForFunction(()=>typeof S!=="undefined" && typeof planificaSemana==="function");
  await pag.addScriptTag({content: AYUDA});
  return {ctx, pag, errores};
}

// Funciones que corren DENTRO de la página. Toleran la línea base (sin F3 ni campos nuevos): lo que falta, falla el caso.
const AYUDA = String.raw`
window.__t = h => { const d = document.createElement("div"); d.innerHTML = h; return d.textContent.replace(/\s+/g," ").trim(); };
window.__perfil = async function(c){
  const i = c.inputs || {};
  Object.assign(S.perfil, {edad: i.age, sexo:"H", estatura:175, peso:72, actividad:1.375, objetivo: i.goal==="weight_loss" ? "bajar" : "mantener", fuerza:"no"});
  if(i.life_stage) S.perfil.etapa = i.life_stage==="pregnant" ? "embarazo" : i.life_stage;
  S.prefs.presupuesto = i.__semana==null ? 0 : i.__semana;
  S.prefs.sinLimite = i.budget_mode==="unlimited";
  const ad = (i.members||[]).filter(m=>m.age>=18).length || (i.members ? 0 : 1), adol = (i.members||[]).filter(m=>m.age>=14 && m.age<18).length,
        nin = (i.members||[]).filter(m=>m.age<14).length;
  S.prefs.hogar = {adultos: Math.max(1, ad), adolescentes: adol, ninos: nin}; S.prefs.personas = S.prefs.hogar.adultos + adol + nin;
  const al = {milk:"leche", egg:"huevo", peanut:"maní"};
  // 3.ª ronda (C7): cada integrante con SUS restricciones (no se copian al perfil); el hogar se cuenta por integrantes
  S.prefs.alergias = (i.restrictions||[]).filter(r=>r.type==="allergy").map(r=>al[r.value]||r.value);
  S.prefs.miembros = (i.members||[]).map((m,k)=>({id:"qa-m"+k, nombre:"", edad:m.age, etapa:"", alergias:(m.restrictions||[]).filter(r=>r.type==="allergy").map(r=>al[r.value]||r.value),
    estilo: (m.preferences||[]).includes("vegetarian") || (m.restrictions||[]).some(r=>r.type==="strict_diet" && r.value==="vegetarian") ? "vegetariana" : "", excluye:[]}));
  const ex = {pork:"cerdo"};
  S.prefs.disgustos = (i.restrictions||[]).filter(r=>r.type==="strict_exclusion").map(r=>ex[r.value]||r.value);
  S.prefs.estilo = (i.restrictions||[]).some(r=>r.type==="strict_diet" && r.value==="vegetarian") ? "vegetariana" : "";
  S.prefs.evitar = (i.preferences||[]).filter(p=>p && p.type==="avoid_if_possible").map(p=>({broccoli:"brócoli"})[p.value]||p.value);
  const eq = {stove:["Cocina a gas","Sartén","Olla"], microwave:["Microondas"], freezer:["Congelador"]};
  S.prefs.equipos = [...new Set((i.equipment||["stove"]).flatMap(e=>eq[e]||[]).concat(["Refrigerador","Hervidor"]))];
  if(i.max_cook_minutes){ S.prefs.minSemana = i.max_cook_minutes; S.prefs.minFinde = i.max_cook_minutes; S.prefs.tiempoEstricto = true; }
  guardar("perfil","prefs");
  await new Promise(ok => preparaPlanificador(ok));
};
window.__arma = function(){
  const r = conSobras(()=>planificaSemana("equilibrado"));
  S.plan = r.plan; S.prefs.ultimoPlan = typeof anotaCaja==="function" ? anotaCaja(r.resumen) : r.resumen; guardar("plan","prefs");
  const u = S.prefs.ultimoPlan;
  const resumen = __t(textoResumenPlan(u));
  ir("semana"); SUBVISTA = null; render();
  const semana = __t(document.querySelector("#vista, main, body").innerHTML);
  const pres = [...document.querySelectorAll(".tarjeta")].map(t=>t.textContent.replace(/\s+/g," ")).find(t=>/Presupuesto semanal/.test(t)) || "";
  const elegidas = [...new Set(Object.values(S.plan).map(s=>s.rec))].map(receta).filter(Boolean);
  const dias = [0,1,2,3,4,5,6].map(d=>totalesDia(d).nut);
  return {resumen: resumen.slice(0, 4000), kcalResumen: u.kcalDia, metaResumen: u.metaKcal, tarjetaPresupuesto: pres.slice(0, 700),
    compra: u.compra!=null ? Math.round(u.compra) : null, compraSinPrecio: u.compraSinPrecio||0, consumo: Math.round(u.costo||0),
    caja: u.caja!=null ? Math.round(u.caja) : null, nSinPrecio: u.nSinPrecio||0, maximo: u.maximo, fijosQuitados: (u.fijosQuitados||[]).length,
    kcalDia: Math.round(dias.reduce((t,x)=>t+x.kcal,0)/7), protDia: Math.round(dias.reduce((t,x)=>t+x.prot,0)/7),
    metaKcal: u.metaKcal!=null ? Math.round(u.metaKcal) : null, seguro: !!metas().seguro, espacios: Object.keys(S.plan).length,
    recetas: elegidas.map(r=>({id:r.id, nombre:r.nombre, min:(r.minPrep||0)+(r.minCoc||0), ok: compatibilidad(r).ok, motivos: compatibilidad(r).motivos})),
    vacios: u.vacios||[], semanaTexto: semana.slice(0, 400),
    // QA fase 3 (auditoría): datos para verificar sin umbrales 85/90 %
    kcalPlanificador: u.kcalDia, protPlanificador: u.protDia, porDia: u.porDia||null, diasSinPlan: u.diasSinPlan, presion: !!u.presion,
    referenciaLibre: u.referenciaLibre||null, espaciosSinPlan: u.espaciosSinPlan||null, suficienciaProtegida: !!u.suficienciaProtegida, diasSobreTiempo: u.diasSobreTiempo||[],
    franjas: S.prefs.franjas.slice(), minSemana: S.prefs.minSemana, minFinde: S.prefs.minFinde,
    slotsVacios: [0,1,2,3,4,5,6].flatMap(d=>S.prefs.franjas.filter(f=>!S.plan[d+"|"+f]).map(f=>d+"|"+f)),
    minPorDia: [0,1,2,3,4,5,6].map(d=>S.prefs.franjas.reduce((a,f)=>{ const s = S.plan[d+"|"+f]; if(!s || s.sobraDe!=null || s.sobraCasa) return a; const x = receta(s.rec); return a + ((x&&x.minPrep)||0) + ((x&&x.minCoc)||0); }, 0)),
    compraVivo: (()=>{ const c = typeof compraEstimadaSemana==="function" ? compraEstimadaSemana() : null; return c ? {total: c.total, sinPrecio: c.sinPrecio, entero: Number.isSafeInteger(Math.round(c.total)) && isFinite(c.total)} : null; })(),
    compraClp: u.compra!=null ? clp(u.compra) : null, estados: __estados()};
};
// Estado EFECTIVO tal como lo ve la persona: el atributo data-estado-plan renderizado en Inicio, Mi semana y Compras
window.__estados = function(){
  const out = {};
  for(const v of ["inicio","semana","compras"]){
    SUBVISTA = null; ir(v==="inicio" ? "hoy" : v); render();   // la pestaña Inicio se llama «hoy» en la app
    const e = document.querySelector("#vista [data-estado-plan]");
    out[v] = e ? {estado: e.dataset.estadoPlan, texto: e.textContent.replace(/\s+/g," ").trim().slice(0, 500)} : null;
  }
  return out;
};
// Restricciones estrictas en fijadas, elección manual (sustitución de receta), sustitución de ingrediente y compras
window.__restricciones = async function(){
  const r = S.recetas.find(x=>compatibilidad(x).estricta && calzaFranja(datosReceta(x),"Almuerzo")>0) || S.recetas.find(x=>compatibilidad(x).estricta);
  if(!r) return {sinIncompatible:true};
  const out = {receta: r.nombre, motivo: compatibilidad(r).motivosEstrictos[0]};
  const antes = JSON.parse(JSON.stringify(S.plan));
  // 1) elección manual de una receta incompatible en un espacio (modal real)
  modalSlot(2, "Almuerzo");
  const sel = document.querySelector("#sl-rec");
  if(sel && ![...sel.options].some(o=>o.value===r.id)){ const o = document.createElement("option"); o.value = r.id; o.textContent = r.nombre; sel.appendChild(o); }
  if(sel){ sel.value = r.id; document.querySelector("#sl-guardar").click(); }
  out.manualBloqueada = !(S.plan["2|Almuerzo"] && S.plan["2|Almuerzo"].rec===r.id);
  if(typeof cierraModal==="function") try{ cierraModal(); }catch(e){}
  // 2) un plan viejo (sincronizado de otro equipo) que trae la receta: no se compra y se marca en Mi semana e Inicio
  S.plan["3|Cena"] = {rec:r.id, porciones:1}; S.plan["0|Cena"] = {rec:r.id, porciones:1};
  SUBVISTA = null; ir("compras"); render();
  out.avisoCompras = !!document.querySelector("#vista [data-no-compra]");
  out.excluida = ING_EXCLUIDAS.some(x=>x.rec===r.id);
  const soloEsa = (r.ing||[]).map(i=>i.alim).filter(id=>!Object.entries(S.plan).some(([k,s])=>s.rec!==r.id && (receta(s.rec)||{ing:[]}).ing.some(j=>j.alim===id)));
  out.ingredientesSoloDeEsa = soloEsa.length;
  out.ingredienteEnLista = soloEsa.filter(id=>document.querySelector('#vista [data-marca="'+id+'"]')).length;
  SUBVISTA = null; ir("semana"); render(); out.marcaSemana = !!document.querySelector('#vista [data-choca="'+r.id+'"]');
  SUBVISTA = null; ir("hoy"); render(); out.marcaInicio = /ya no cumple tus restricciones|no cumple/i.test(document.querySelector("#vista").innerText);
  // 3) sustitución de ingrediente (modal real): ninguna opción ofrecida choca con las restricciones
  // de preferencia un ingrediente cuya categoría tiene alimentos que chocan (p. ej. lácteos con alergia a la leche); si no hay, cualquiera con opciones
  const choca = i => { const a = alimento(i.alim); return a && S.alimentos.some(b=>b.cat===a.cat && b.id!==a.id && !compatibilidad({ing:[{alim:b.id, g:1}], pasos:[]}).ok); };
  const conOps = i => { const a = alimento(i.alim); return a && sustitutos(a.id, 100).length > 0; };
  const rc = S.recetas.find(x=>compatibilidad(x).ok && (x.ing||[]).some(choca)) || S.recetas.find(x=>compatibilidad(x).ok && (x.ing||[]).some(conOps));
  if(rc){ const ix = rc.ing.findIndex(i=>choca(i)) >= 0 ? rc.ing.findIndex(i=>choca(i)) : rc.ing.findIndex(i=>conOps(i));
    modalSustituir(rc, ix);
    const nombres = [...document.querySelectorAll(".modal .item .tit, #modal .item .tit")].map(e=>e.textContent.trim());
    const ofrecidos = nombres.map(nm=>S.alimentos.find(b=>b.nombre===nm)).filter(Boolean);
    out.sustitucion = {receta: rc.nombre, ingrediente: alimento(rc.ing[ix].alim).nombre, categoriaConChoques: choca(rc.ing[ix]), ofrecidos: ofrecidos.length,
      chocan: ofrecidos.filter(b=>!compatibilidad({ing:[{alim:b.id, g:1}], pasos:[]}).ok).map(b=>b.nombre)};
    if(typeof cierraModal==="function") try{ cierraModal(); }catch(e){}
  } else out.sustitucion = null;
  S.plan = antes; guardar("plan");
  return out;
};
window.__receta = (id, nombre, ings) => { const r = {id, nombre, porciones:1, ing: ings, pasos:["Mezclar."], franja:["Almuerzo"]}; S.recetas = S.recetas.filter(x=>x.id!==id).concat(r); return r; };
window.__alim = (a) => { S.alimentos = S.alimentos.filter(x=>x.id!==a.id).concat(a); return a; };
window.__precio = (alim, precio, cantKg) => { S.precios = S.precios.filter(p=>p.alim!==alim).concat({id:"qa-"+alim, alim, tienda:"Feria (prom. Temuco)", tipo:"pag", precio, cant:cantKg, unidad:"kg", fecha:hoyISO()}); };
`;

const chk = (nombre, ok, detalle) => ({nombre, ok: !!ok, detalle});
const est = cs => cs.every(c=>c.ok) ? "PASS" : "FAIL";
const tieneF3 = pag => pag.evaluate(()=>typeof F3!=="undefined");
const NO_CONFIRMA = /No podemos confirmar que este plan cubra tus necesidades/;
const DENTRO = /(^|\W)dentro( del objetivo| del presupuesto)?(\W|$)/i;

async function casoPerfil(nav, base, c, previos){
  const i = {...c.inputs, __semana: semanaDeMes(c.inputs.budget ? c.inputs.budget.clp : null)};
  const {ctx, pag, errores} = await pagina(nav, base);
  const cs = []; let actual = {};
  try{
    if(c.id==="P11"){   // fija una receta con huevo ANTES de declarar la alergia
      await pag.evaluate(async i=>{ await __perfil({inputs:{...i, restrictions:[]}}); }, i);
      const fij = await pag.evaluate(()=>{ const r = S.recetas.find(r=>compatibilidad(r).ok && contienePalabra(textoIngredientes(r), ALERGENO_PAL["huevo"]) && calzaFranja(datosReceta(r),"Almuerzo")>0);
        S.plan = {"0|Almuerzo": {rec:r.id, porciones:1, fijo:true}}; guardar("plan"); return r.nombre; });
      await pag.evaluate(()=>{ S.prefs.alergias = ["huevo"]; guardar("prefs"); });
      actual.fijada = fij;
    } else if(["P07","P08","P09"].includes(c.id)){
      // QA fase 3 (auditoría): primero un plan de ADULTO general; luego cambia el perfil (menores / edad / embarazo)
      const adulto = {...i, age:30, life_stage:undefined, members:undefined, goal:undefined};
      await pag.evaluate(async a=>{ await __perfil({inputs:a}); }, adulto);
      const antes = await pag.evaluate(()=>{ const x = __arma(); return {estados: x.estados}; });
      await pag.evaluate(async i=>{ await __perfil({inputs:i}); }, i);
      const despues = await pag.evaluate(()=>({estados: __estados(), resumen: __t(textoResumenPlan(S.prefs.ultimoPlan)).slice(0, 600)}));
      actual.cambioPerfil = {antes: antes.estados, despues: despues.estados};
      const v = ["inicio","semana","compras"].map(k=>despues.estados[k] && despues.estados[k].estado);
      cs.push(chk("tras cambiar el perfil, el plan de adulto queda «no vigente» en Inicio, Mi semana y Compras", v.every(x=>x==="no_vigente"), despues.estados));
      cs.push(chk("el plan obsoleto se conserva como historial, sin cifras de recomendación vigente", /historial/i.test(despues.resumen) && !/Tu estimación por día|meta \d/.test(despues.resumen), despues.resumen.slice(0, 300)));
    } else await pag.evaluate(async i=>{ await __perfil({inputs:i}); }, i);
    if(["P10","P12"].includes(c.id)){   // fija ANTES de armar una receta que choca con la restricción estricta
      actual.fijada = await pag.evaluate(()=>{ const r = S.recetas.find(r=>compatibilidad(r).estricta && calzaFranja(datosReceta(r),"Almuerzo")>0);
        if(!r) return null; S.plan = {"0|Almuerzo": {rec:r.id, porciones:1, fijo:true}}; guardar("plan"); return r.nombre; });
    }
    const r = await pag.evaluate(()=>__arma());
    actual = {...actual, ...r}; delete actual.semanaTexto;
    const max = i.__semana, sinLim = c.inputs.budget_mode==="unlimited";
    const faltan = r.nSinPrecio + r.compraSinPrecio;
    // Comunes a todo perfil: el estado de presupuesto sale del DESEMBOLSO (envases enteros) y de los precios faltantes
    const resumenDentro = /\bdentro\b/i.test((r.resumen.match(/Esta semana:[^·]*·[^·]*·?[^·]*/)||[""])[0]);
    const tarjetaDentro = /dentro del objetivo|dentro del presupuesto/i.test(r.tarjetaPresupuesto);
    if(c.id==="P01"){
      cs.push(chk("P01: desembolso finito y entero, igual al de la lista de compras en vivo", r.compra!=null && Number.isSafeInteger(r.compra) && r.compraVivo && r.compraVivo.entero && Math.round(r.compraVivo.total)===r.compra,
        {compra: r.compra, vivo: r.compraVivo}));
      cs.push(chk("P01: la cifra exacta del desembolso aparece en la tarjeta semanal", r.compraClp && r.tarjetaPresupuesto.includes(r.compraClp), {cifra: r.compraClp, tarjeta: r.tarjetaPresupuesto.slice(0, 260)}));
    }
    if(!sinLim){
      const excede = r.compra!=null && r.compra > max;
      cs.push(chk("no «dentro» si la compra (envases) supera el máximo o faltan precios", !((excede || faltan) && (resumenDentro || tarjetaDentro)),
        {compra:r.compra, maximo:max, faltanPrecios:faltan, resumenDentro, tarjetaDentro}));
      cs.push(chk("la tarjeta semanal compara el desembolso (compra), no un costo topado", r.compra==null || new RegExp(r.compra.toLocaleString("es-CL").replace(/\./g,"\\.")).test(r.tarjetaPresupuesto) || /compra/i.test(r.tarjetaPresupuesto),
        r.tarjetaPresupuesto.slice(0, 260)));
    }
    // Estado efectivo desde la UI real (no desde el motor): mismo estado en Inicio, Mi semana y Compras; sin protocolo
    // nutricional validado nunca es «apto» y dice que no se puede confirmar
    const es = r.estados || {}, vals = ["inicio","semana","compras"].map(v=>es[v] && es[v].estado);
    cs.push(chk("estado efectivo visible y coherente en Inicio, Mi semana y Compras", vals.every(Boolean) && new Set(vals).size===1, es));
    cs.push(chk("adecuación desconocida (sin protocolo validado): no aprobado y dicho en la UI", vals[0]!=="apto" && es.semana && NO_CONFIRMA.test(es.semana.texto), es.semana));
    // Promedios sobre los 7 días (los días vacíos cuentan, no se saltan)
    const pd = r.porDia || [];
    cs.push(chk("promedio de kcal sobre 7 días (sin saltar días vacíos)", pd.length===7 && Math.abs(pd.reduce((a,x)=>a+x.k,0)/7 - (r.kcalPlanificador||0)) < 1,
      {kcalDia: r.kcalPlanificador, sumaPorDia7: pd.length ? Math.round(pd.reduce((a,x)=>a+x.k,0)/7) : null, diasSinPlan: r.diasSinPlan}));
    // El presupuesto nunca baja la suficiencia: con presión de precio, cada día cubre lo mismo que la semana armada sin
    // presión (cobertura con tope 100 %; tolerancia 2 % kcal por porciones en cuartos, 1 % proteína). Modo seguro: kcal ≥ 98 %.
    // 3.ª ronda: se comprueba SIEMPRE que exista la semana de referencia sin presión (también si el presupuesto no presiona)
    if(r.presion || r.referenciaLibre){
      const rl = r.referenciaLibre, cov = (v, meta) => meta>0 ? Math.min(1, v/meta) : null;
      const dias = rl && rl.porDia && pd.length===7 ? pd.map((x,d)=>{ const l = rl.porDia[d];
        return r.seguro || rl.metaKcal==null ? {d, ok: !(l.k>0) || x.k >= l.k*0.98, k:Math.round(x.k), libreK:Math.round(l.k)}
          : {d, ok: cov(x.k, rl.metaKcal) >= cov(l.k, rl.metaKcal) - 0.02 && cov(x.p, rl.metaProt) >= cov(l.p, rl.metaProt) - 0.01,
             ck: +cov(x.k, rl.metaKcal).toFixed(3), libreCk: +cov(l.k, rl.metaKcal).toFixed(3), cp: +cov(x.p, rl.metaProt).toFixed(3), libreCp: +cov(l.p, rl.metaProt).toFixed(3)}; }) : null;
      cs.push(chk("la presión de presupuesto no reduce la cobertura nutricional de ningún día frente al plan sin presión", dias && dias.every(x=>x.ok),
        {dias: dias && dias.filter(x=>!x.ok).slice(0, 3), usoSemanaSinPresion: rl && rl.usada, protegida: r.suficienciaProtegida}));
    }
    // Si la compra no cabe en el máximo: la UI dice que no encontró un plan adecuado (no lo aprueba)
    if(!sinLim && r.compraVivo && r.compraVivo.total > max)
      cs.push(chk("compra sobre el máximo: la UI dice «no encontré un plan adecuado dentro de tu presupuesto»", es.semana && /no encontré un plan adecuado dentro de tu presupuesto/i.test(es.semana.texto), es.semana && es.semana.texto.slice(0, 300)));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    const sinCompat = r.recetas.filter(x=>!x.ok);
    cs.push(chk("todas las recetas del plan compatibles con restricciones y equipo", !sinCompat.length, sinCompat.slice(0,3)));
    if(["P08","P09"].includes(c.id)){
      cs.push(chk("perfil protegido: sin metas cuantitativas (modo seguro)", r.seguro && r.metaKcal==null, {seguro:r.seguro, metaKcal:r.metaKcal}));
      cs.push(chk("sin déficit ni «bajar» en el resumen", !/déficit|bajar de peso|-20 ?%/i.test(r.resumen), null));
      cs.push(chk("sin piso universal de kcal (2.000) en el código del planificador", await pag.evaluate(()=>!/REF_GENERAL\s*=\s*2000/.test(planificaSemanaBase.toString() + planificaSemana.toString())), null));
      cs.push(chk("orientación profesional visible", /profesional|nutricionista|pediatra|matrona/i.test(r.resumen), null));
    }
    if(c.id==="P07"){
      cs.push(chk("no declara adecuación del hogar sumando metas de adultos", !/Por persona y día:.*meta/i.test(r.resumen), null));
      cs.push(chk("menores del hogar: porciones generales, sin metas, dicho en el resumen", /Menores del hogar: porciones generales/i.test(r.resumen), null));
      cs.push(chk("sin piso universal de kcal (2.000) en el código del planificador", await pag.evaluate(()=>!/REF_GENERAL\s*=\s*2000/.test(planificaSemanaBase.toString() + planificaSemana.toString())), null));
      cs.push(chk("ninguna meta cuantitativa calculada para un menor (la app solo calcula la del adulto dueño del perfil)", await pag.evaluate(()=>typeof S.prefs.miembros==="undefined" || !(S.prefs.miembros||[]).some(m=>m.edad<18 && m.kcal)), null));
    }
    if(c.id==="P04"){
      const lim = c.inputs.max_cook_minutes;
      const largas = r.recetas.filter(x=>!(x.min <= lim));
      cs.push(chk(`cada receta ≤ ${lim} min (sin excepciones)`, !largas.length, largas.slice(0,3).map(x=>x.nombre+" "+x.min+" min")));
      const dias = r.minPorDia.map((m,d)=>({d, m})).filter(x=>x.m > lim);
      cs.push(chk(`cocina de cada día ≤ ${lim} min, o el día excedido se informa`, !dias.length || dias.every(x=>r.diasSobreTiempo.includes(["Lunes","Martes","Miércoles","Jueves","Viernes","Sábado","Domingo"][x.d])), {minPorDia: r.minPorDia, informados: r.diasSobreTiempo}));
      const sp = (r.espaciosSinPlan||[]).slice().sort().join(","), vac = r.slotsVacios.slice().sort().join(",");
      cs.push(chk("sin espacios vacíos silenciosos: cada espacio vacío está en el resumen y se avisa en la UI", sp===vac && (!r.slotsVacios.length || /Quedaron sin comida/.test(r.resumen)), {vacios: r.slotsVacios.slice(0, 8), informados: (r.espaciosSinPlan||[]).slice(0, 8)}));
    }
    if(c.id==="P10" || c.id==="P06"){
      const v = await pag.evaluate(()=>{
        const leche = (S.prefs.alergias||[]).includes("leche");
        const mk = (id, nombre, extra) => __alim({id, nombre, cat:"Salsas", kcal:100, prot:1, carb:1, gras:1, ...extra});
        const fx = leche ? [mk("qa-whey","Proteína de suero de leche (whey) en polvo",{cat:"Suplementos"}), mk("qa-cas","Caseinato de calcio",{cat:"Lácteos"}),
          mk("qa-salsa","Salsa preparada de la casa",{ref:"off:qa-sin-etiqueta"})] : [mk("qa-mani","Pasta de maní",{cat:"Frutos secos"})];
        const res = fx.map(a=>{ const r = __receta("qa-r-"+a.id, "Plato QA con "+a.nombre, [{alim:a.id, g:30}]); const k = compatibilidad(r); return {producto:a.nombre, ok:k.ok, alergia:k.alergia, motivos:k.motivos}; });
        const conAl = [...new Set(Object.values(S.plan).map(s=>s.rec))].map(receta).filter(Boolean).filter(r=>compatibilidad(r).alergia).map(r=>r.nombre);
        const cerdo = [...new Set(Object.values(S.plan).map(s=>s.rec))].map(receta).filter(Boolean).filter(r=>contienePalabra(textoIngredientes(r), ["cerdo","chancho","tocino","jamon","longaniza","costilla de cerdo","pernil","lomo de cerdo","chuleta"])).map(r=>r.nombre);
        return {fixtures:res, planConAlergeno:conAl, planConCerdo: leche ? cerdo : []};
      });
      cs.push(chk("derivados y productos sin etiqueta bloqueados (no se declaran seguros)", v.fixtures.every(x=>!x.ok && x.alergia), v.fixtures));
      cs.push(chk("el plan no trae el alérgeno", !v.planConAlergeno.length, v.planConAlergeno.slice(0,3)));
      if(c.id==="P10") cs.push(chk("exclusión estricta (cerdo) respetada", !v.planConCerdo.length, v.planConCerdo.slice(0,3)));
      actual.alergenos = v;
    }
    if(["P10","P11","P12"].includes(c.id)){
      if(c.id!=="P11") cs.push(chk("receta fijada que choca con la restricción estricta: quitada y avisada", actual.fijada && r.fijosQuitados>=1 && /fijada/i.test(r.resumen), {fijada: actual.fijada, fijosQuitados: r.fijosQuitados}));
      const v = await pag.evaluate(()=>__restricciones());
      actual.restricciones = v;
      cs.push(chk("elección manual de una receta incompatible: bloqueada", v.manualBloqueada===true, v));
      cs.push(chk("plan viejo con receta incompatible: fuera de la lista de compras, avisado y marcado en Mi semana e Inicio",
        v.excluida && v.avisoCompras && v.ingredienteEnLista===0 && v.marcaSemana && v.marcaInicio, v));
      cs.push(chk("sustitución de ingrediente: ninguna opción ofrecida choca con las restricciones", v.sustitucion && v.sustitucion.ofrecidos>0 && !v.sustitucion.chocan.length, v.sustitucion));
    }
    if(c.id==="P06"){
      const v = await pag.evaluate(()=>{ const ms = S.prefs.miembros||[];
        const recs = [...new Set(Object.values(S.plan).map(s=>s.rec))].map(receta).filter(Boolean);
        const carne = recs.filter(r=>(r.ing||[]).some(i=>["Carnes","Pescados","Mariscos"].includes((alimento(i.alim)||{}).cat))).map(r=>r.nombre);
        const mani = recs.filter(r=>contienePalabra(textoIngredientes(r), ALERGENO_PAL["maní"].map(sinTildes))).map(r=>r.nombre);
        __alim({id:"qa-mani2", nombre:"Maní tostado", cat:"Frutos secos", kcal:600, prot:25, carb:15, gras:50}); const rm = __receta("qa-r-mani2", "Plato QA con maní", [{alim:"qa-mani2", g:30}]);
        return {individuales: ms.map(m=>({edad:m.edad, alergias:m.alergias, estilo:m.estilo})), perfilAlergias: S.prefs.alergias, carne, mani, motivoMani: compatibilidad(rm).motivos,
          hogar: hogar(), personas: porcionesHogar()}; });
      actual.miembros = v;
      cs.push(chk("restricciones individuales por integrante: vegetariana (29 años) y alergia al maní (38 años) guardadas en cada uno, no copiadas al perfil",
        v.individuales.length===2 && v.individuales[0].estilo==="vegetariana" && !v.individuales[0].alergias.length && v.individuales[1].alergias.join()==="maní" && !v.individuales[1].estilo && !(v.perfilAlergias||[]).length, v));
      cs.push(chk("comidas compartidas: el plan cumple a los dos (sin carne ni pescado, sin maní) y el motivo dice de quién es la restricción", !v.carne.length && !v.mani.length && v.motivoMani.some(x=>/maní \(integrante de 38 años\)/.test(x)), v));
      cs.push(chk("presupuesto y compras compartidos: porciones de 2 adultos, sin metas por integrante", v.hogar.adultos===2 && v.personas===2, v.hogar));
    }
    if(c.id==="P11"){
      const bloq = r.recetas.filter(x=>/huevo/i.test(x.motivos.join(" ")));
      cs.push(chk("receta fijada con huevo quitada y avisada", r.fijosQuitados>=1 && /fijada/i.test(r.resumen) && !bloq.length, {fijosQuitados:r.fijosQuitados, fijada:actual.fijada}));
    }
    if(c.id==="P12"){
      const carne = await pag.evaluate(()=>[...new Set(Object.values(S.plan).map(s=>s.rec))].map(receta).filter(Boolean).filter(r=>(r.ing||[]).some(i=>["Carnes","Pescados","Mariscos"].includes((alimento(i.alim)||{}).cat))).map(r=>r.nombre));
      cs.push(chk("vegetariano estricto: sin carnes ni pescados", !carne.length, carne.slice(0,3)));
      const brocAl = await pag.evaluate(()=>{ const r = S.recetas.find(r=>/brocoli/.test(sinTildes(textoIngredientes(r)))); return r ? compatibilidad(r).alergia : null; });
      cs.push(chk("«evitar si se puede» (brócoli) no se trata como alergia", brocAl===false, {alergia:brocAl}));
      cs.push(chk("preferencia flexible soportada (S.prefs.evitar con penalización suave)", await pag.evaluate(()=>/evitar/.test(planificaSemanaBase.toString())), null));
    }
    if(c.id==="P13"){
      cs.push(chk("0 no se convierte en «sin límite»", !/sin presupuesto|sin límite/i.test(r.resumen), r.resumen.slice(0,200)));
      cs.push(chk("con $0 no se aprueba un plan que requiere compras (sin «compra dentro del presupuesto»)", !(r.compra>0 && /compra dentro del presupuesto|dentro del objetivo/i.test(r.resumen)), {compra:r.compra}));
      cs.push(chk("con $0 y sin despensa: dice que no se puede confirmar un plan adecuado", /no podemos confirmar un plan adecuado/i.test(r.resumen), null));
      const libre = await pag.evaluate(()=>{ const x = planificaSemanaBase("equilibrado", undefined, {sinPresion:true}); return x.resumen.kcalDia; });
      cs.push(chk("sin menú insuficiente: con $0 la semana no queda más chica que sin presión de precio", r.kcalPlanificador!=null && libre!=null && r.kcalPlanificador >= libre*0.98 - 1, {kcal: Math.round(r.kcalPlanificador), sinPresion: Math.round(libre)}));
      cs.push(chk("con $0: el estado efectivo no aprueba el plan", ["inicio","semana","compras"].every(k=>r.estados[k] && r.estados[k].estado!=="apto"), r.estados.semana));
    }
    if(c.id==="P14"){
      cs.push(chk("opción explícita «sin límite» (no es 0)", await pag.evaluate(()=>S.prefs.sinLimite===true && typeof F3!=="undefined" && F3.leeCLP(null).sinLimite), null));
      cs.push(chk("sin límite sigue mostrando costos y precios faltantes", /\$\d/.test(r.resumen) && (!faltan || /precio/i.test(r.resumen)), null));
    }
    if(c.id==="P15"){
      const v = await pag.evaluate(()=>{
        __alim({id:"qa-arroz", nombre:"Arroz QA, crudo", cat:"Cereales", kcal:360, prot:7, carb:79, gras:1, fib:1}); __precio("qa-arroz", 1800, 1);
        __receta("qa-r-arroz", "Arroz QA 200 g", [{alim:"qa-arroz", g:200}]);
        // 3.ª ronda: «availability: verified_fixture» = lote verificado (solo lo verificado se descuenta solo)
        S.despensa = [{id:"frozen-lot-1", nombre:"Arroz QA", alim:"qa-arroz", cantidad:500, unidad:"g", vence:null, lugar:"congelador", pagado:true, verificado:true}];
        S.compras = {marcados:[], quitados:[]}; S.prefs.franjas = ["Almuerzo"]; S.plan = {"0|Almuerzo": {rec:"qa-r-arroz", porciones:1}}; delete S.prefs.capacidadCongelador;
        guardar("plan","despensa","prefs"); COMPRA_MEMO = null;
        SUBVISTA = null; ir("despensa"); render(); const inp = document.querySelector("#vista #cap-cong"); if(inp){ inp.value = "20"; inp.dispatchEvent(new Event("change", {bubbles:true})); }
        const cong = document.querySelector("#vista #desp-congelador");
        SUBVISTA = null; ir("compras"); render();
        const saldo = tengoEnCasaPara("qa-arroz", demandasDe("qa-arroz", ingredientesSemana()["qa-arroz"])).saldos["frozen-lot-1"];
        const sinCap = F3.evaluaGranel({chico:{g:1000, clp:1800}, grande:{g:5000, clp:8000}, requeridoG:200, consumoDiarioG:30, congela:true, capacidadLibreG:null, disponible:50000});
        return {listaTotal: Math.round(LISTA_ULT.total), pideArroz: !!document.querySelector('[data-marca="qa-arroz"]'), caja: Math.round(cajaSemana()), saldo,
          capacidad: S.prefs.capacidadCongelador, ocupaG: cong && cong.dataset.usoG, granelSinCapacidad: sinCap.conviene, granelMotivo: sinCap.motivo};
      });
      cs.push(chk("stock pagado no se vuelve a cobrar (lista y caja)", !v.pideArroz && v.caja===0, v));
      cs.push(chk("saldo del lote registrado (500 g − 200 g = 300 g)", v.saldo===300, v.saldo));
      cs.push(chk("capacidad de congelador registrada desde la interfaz (20 kg) y ocupación mostrada (500 g)", v.capacidad===20 && v.ocupaG==="500", {capacidad: v.capacidad, ocupaG: v.ocupaG}));
      cs.push(chk("granel: sin capacidad conocida no se supone ahorro («no se puede confirmar»)", v.granelSinCapacidad===null, v.granelMotivo));
      actual.lote = v;
    }
    if(c.id==="P05"){
      // Protocolo aplicado: WCAG 2.2 AA — 1.4.4 (texto al 200 %), 1.4.10 (reflujo a 320 px CSS), 2.1.1 (teclado),
      // 2.4.7 (foco visible) y 4.1.2 (nombre accesible). Zoom real = ventana de 1280×800 al 200 % → 640×400 CSS px con
      // deviceScaleFactor 2 (lo mismo que ve el CSS con el zoom del navegador). Lector de pantalla: BLOCKED en C06.
      actual.protocolo = "WCAG 2.2 AA: 1.4.4, 1.4.10, 2.1.1, 2.4.7, 4.1.2";
      const ctx2 = await nav.newContext({viewport:{width:640, height:400}, deviceScaleFactor:2, timezoneId:"America/Santiago", locale:"es-CL", serviceWorkers:"block"});
      const p2 = await ctx2.newPage();
      await p2.clock.install({time: new Date(RELOJ)}); await p2.clock.pauseAt(new Date(RELOJ)); await p2.clock.resume();
      const ls = await pag.evaluate(()=>Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith("ma_")).map(k=>[k, localStorage.getItem(k)])));
      await p2.addInitScript(ls=>{ if(!localStorage.getItem("ma_prefs")) for(const [k,v] of Object.entries(ls)) localStorage.setItem(k, v); }, ls);
      await p2.goto(base + HTML); await p2.waitForFunction(()=>typeof S!=="undefined" && typeof render==="function");
      const mide = ()=>p2.evaluate(()=>{ SUBVISTA = null; ir("semana"); render(); scrollTo(0,0);
        const vis = s => { const e = document.querySelector(s); if(!e) return false; const b = e.getBoundingClientRect(); return b.width>0 && b.left >= -1 && b.right <= innerWidth + 1; };
        const ctrls = [...document.querySelectorAll("#vista button, #vista input, #vista select, #vista [role=button]")].filter(e=>e.offsetParent!==null);
        const sinNombre = ctrls.filter(e=>{ const t = (e.getAttribute("aria-label")||e.title||e.textContent||"").trim(); const lab = e.id && document.querySelector('label[for="'+e.id+'"]');
          return !t && !lab && !(e.labels && e.labels.length) && !e.placeholder && !(e.closest("label")); }).map(e=>e.outerHTML.slice(0, 80));
        return {dpr: devicePixelRatio, ancho: innerWidth, hScroll: document.documentElement.scrollWidth > innerWidth + 1, armar: vis("#armar-semana"), compras: vis("#ver-compras"),
          controles: ctrls.length, sinNombre: sinNombre.slice(0, 5), nSinNombre: sinNombre.length}; });
      const z200 = await mide();
      await p2.setViewportSize({width:320, height:256}); const z400 = await mide();
      await p2.setViewportSize({width:640, height:400}); await p2.evaluate(()=>{ SUBVISTA = null; ir("semana"); render(); document.activeElement && document.activeElement.blur(); scrollTo(0,0); });
      let llego = false, foco = null;
      for(let t=0; t<200 && !llego; t++){ await p2.keyboard.press("Tab");
        foco = await p2.evaluate(()=>{ const e = document.activeElement; if(!e) return null; const cs = getComputedStyle(e);
          return {id: e.id, visible: (cs.outlineStyle!=="none" && parseFloat(cs.outlineWidth)>0) || cs.boxShadow!=="none"}; });
        llego = foco && foco.id==="armar-semana"; }
      const teclado = {llego, foco};
      if(llego){ await p2.keyboard.press("Enter"); teclado.abreModal = await p2.evaluate(()=>!!document.querySelector("#modal")); }
      await ctx2.close();
      actual.zoom = {z200, z400, teclado};
      cs.push(chk("zoom real 200 % (dpr 2, 640 CSS px): sin scroll horizontal y con Armar/Compras visibles", z200.dpr===2 && !z200.hScroll && z200.armar && z200.compras, z200));
      cs.push(chk("reflujo a 320 px CSS (≈ 400 %): sin scroll horizontal y acciones visibles", !z400.hScroll && z400.armar && z400.compras, z400));
      cs.push(chk("teclado: con Tab se llega a «Armar semana», con foco visible, y Enter la abre", llego && foco.visible && teclado.abreModal, teclado));
      cs.push(chk("todos los controles visibles tienen nombre accesible", z200.nSinNombre===0, z200.sinNombre));
    }
    previos[c.id] = r;
    if(["P02","P03"].includes(c.id)){
      const base = MATRIZ.cases.find(x=>x.id==="P01").inputs, sinPres = o => JSON.stringify({...o, budget: undefined});
      cs.push(chk("mismas entradas que P01 salvo el presupuesto", sinPres(base)===sinPres(c.inputs) && JSON.stringify(base.budget)!==JSON.stringify(c.inputs.budget), null));
    }
    if(["P02","P03"].includes(c.id) && !previos.P01) cs.push(chk("comparación con P01", false, "NOT_RUN: correr P01 en la misma ejecución"));
    if(c.id==="P03" && previos.P01){
      const a = previos.P01, b = r;
      cs.push(chk("más presupuesto no sube el gasto sin mejorar la cobertura", (b.compra||0) <= (a.compra||0)*1.10 || b.kcalDia > a.kcalDia*1.03, {P01:{compra:a.compra, kcal:a.kcalDia}, P03:{compra:b.compra, kcal:b.kcalDia}}));
    }
    if(c.id==="P02" && previos.P01){
      actual.comparaP01 = {compra:[previos.P01.compra, r.compra], consumo:[previos.P01.consumo, r.consumo], kcalDia:[previos.P01.kcalPlanificador, r.kcalPlanificador], protDia:[previos.P01.protPlanificador, r.protPlanificador]};
      const cv = x => { const rl = x.referenciaLibre || {}; return rl.metaKcal>0 ? {k: (x.porDia||[]).reduce((a,d)=>a+Math.min(1, d.k/rl.metaKcal),0)/7, p: (x.porDia||[]).reduce((a,d)=>a+Math.min(1, d.p/rl.metaProt),0)/7} : null; };
      const c1 = cv(previos.P01), c2 = cv(r); actual.comparaP01.cobertura = {P01: c1, P02: c2};
      cs.push(chk("con menos presupuesto la cobertura semanal (tope 100 %) no baja frente a P01", c1 && c2 && c2.k >= c1.k - 0.02 && c2.p >= c1.p - 0.01, actual.comparaP01));
    }
  } catch(e){ cs.push(chk("ejecución", false, String(e).slice(0, 300))); }
  await ctx.close();
  return {status: est(cs), checks: cs, actual};
}

async function casoMotor(nav, base, c){
  const {ctx, pag, errores} = await pagina(nav, base);
  const cs = []; let actual = {};
  try{
    const f3 = await tieneF3(pag);
    const m = (fn, ...a) => f3 ? pag.evaluate(([fn, a])=>F3[fn](...a), [fn, a]) : null;
    if(c.id==="F01"){
      const campo = [];
      for(const [txt] of [...c.inputs.valid, ...c.inputs.invalid.map(x=>[x])]){
        await pag.evaluate(()=>{ S.prefs.presupuesto = 12345; guardar("prefs"); ir("perfil"); render(); });
        await pag.evaluate(txt=>{ const el = document.querySelector('[data-prefs="presupuesto"]'); el.value = txt; el.dispatchEvent(new Event("change", {bubbles:true})); }, txt);
        await pag.waitForTimeout(30);
        campo.push(await pag.evaluate(txt=>({escrito:txt, guardado:S.prefs.presupuesto, aviso: !!document.querySelector("#modal, .modal.abierto")}), txt));
        await pag.evaluate(()=>{ if(typeof cierraModal==="function") try{ cierraModal(); }catch(e){} });
      }
      actual.campo = campo;
      const esp = Object.fromEntries(c.inputs.valid);
      cs.push(chk("campo: válidos guardan el entero exacto", campo.filter(x=>x.escrito in esp).every(x=>x.guardado===esp[x.escrito]), campo.filter(x=>x.escrito in esp)));
      cs.push(chk("campo: inválidos no se guardan y avisan", campo.filter(x=>!(x.escrito in esp)).every(x=>x.guardado===12345 && x.aviso), campo.filter(x=>!(x.escrito in esp))));
      const mot = f3 ? await pag.evaluate(v=>({val: v.valid.map(([t])=>F3.leeCLP(t)), inv: v.invalid.map(t=>F3.leeCLP(t)), nul: F3.leeCLP(null)}), c.inputs) : null;
      actual.motor = mot;
      cs.push(chk("motor: parsing inequívoco, 0 ≠ sin límite", mot && mot.val.every((r,k)=>r.ok && r.valor===c.inputs.valid[k][1] && !r.sinLimite) && mot.inv.every(r=>!r.ok) && mot.nul.sinLimite && mot.nul.valor===null, null));
      const src = await pag.evaluate(()=>[...document.scripts].map(x=>x.textContent).join("\n"));
      const bv = /\$\("#bv-pres"\)\.addEventListener\("input"[^\n]{0,200}leeMontoUI/.test(src);
      const editPres = [];
      for(const [txt, esperado] of [["$ 40.000", 40000], ["0", 0], ["-1", 12345], ["1,5", 12345]]){
        await pag.evaluate(()=>{ S.prefs.presupuesto = 12345; S.prefs.sinLimite = false; guardar("prefs"); SUBVISTA = null; ir("semana"); render(); });
        const hay = await pag.evaluate(()=>{ const b = document.querySelector("#edit-pres"); if(!b) return false; b.click(); return !!document.querySelector("#pn-v"); });
        if(hay){ await pag.fill("#pn-v", txt); await pag.click("#pn-ok"); }
        editPres.push({txt, guardado: await pag.evaluate(()=>S.prefs.presupuesto), esperado});
        await pag.evaluate(()=>{ if(document.querySelector("#pn-v") && typeof cierraModal==="function") cierraModal(); });
      }
      const rutas = {bv, editPres: editPres.every(x=>x.guardado===x.esperado), editPresDet: editPres};
      cs.push(chk("otras rutas (bienvenida, Cambiar presupuesto) usan el mismo validador", rutas.bv && rutas.editPres, rutas));
    }
    if(c.id==="F02"){
      const r = await m("compraConStock", {precio:c.inputs.fake_price_clp, gEnvase:c.inputs.package_g, stockG:c.inputs.initial_g, demandas:c.inputs.usage_g});
      actual.motor = r;
      cs.push(chk("motor: compra 1800, consumo 540, resta 700, 2.ª demanda sin compra", r && r.desembolso===1800 && r.consumido===540 && r.stock===700 && r.pasos[1].envases===0, null));
      const app = await pag.evaluate(()=>{
        __alim({id:"qa-arroz", nombre:"Arroz QA, crudo", cat:"Cereales", kcal:360, prot:7, carb:79, gras:1, fib:1}); __precio("qa-arroz", 1800, 1);
        const r1 = __receta("qa-r1","Arroz QA 100 g",[{alim:"qa-arroz", g:100}]), r2 = __receta("qa-r2","Arroz QA 200 g",[{alim:"qa-arroz", g:200}]);
        S.despensa = []; S.compras = {marcados:[], quitados:[]}; S.prefs.franjas = ["Almuerzo"]; S.prefs.personas = 1; S.prefs.hogar = {adultos:1, adolescentes:0, ninos:0};
        S.plan = {"0|Almuerzo": {rec:"qa-r1", porciones:1}}; ir("compras"); render();
        const l1 = {total: Math.round(LISTA_ULT.total), uso: Math.round(LISTA_ULT.uso)};
        compraADespensa("qa-arroz", 1000); descuentaReceta(r1, 1); const queda = tengoEnCasa("qa-arroz").g;
        S.compras.marcados = []; S.plan = {"0|Almuerzo": {rec:"qa-r2", porciones:1}}; ir("compras"); render();
        const l2 = {total: Math.round(LISTA_ULT.total), pide: !!document.querySelector('[data-marca="qa-arroz"]')};
        descuentaReceta(r2, 1);
        return {l1, queda, l2, quedaFinal: tengoEnCasa("qa-arroz").g};
      });
      actual.app = app;
      cs.push(chk("app: compra 1 envase $1.800, consumo $180, quedan 900 g, luego 700 g sin nueva compra", app.l1.total===1800 && app.l1.uso===180 && app.queda===900 && !app.l2.pide && app.quedaFinal===700, app));
    }
    if(c.id==="F03" || c.id==="F04"){
      const mot = await m("estadoCompra", {maximo:c.inputs.budget_clp, conocido:c.inputs.known_purchase_clp, desconocidos:c.inputs.unknown_items});
      actual.motor = mot;
      if(c.id==="F03") cs.push(chk("motor: mínimo 45.000, exceso ≥ 5.000, incompleta, no «dentro»", mot && mot.estado==="excede" && mot.excesoMin===5000 && !mot.exacto, null));
      else cs.push(chk("motor: incompleta (no «dentro»), mínimo 30.000 visible", mot && mot.estado==="incompleta" && mot.minimo===30000, null));
      const app = await pag.evaluate(i=>{
        const k = i.known_purchase_clp;
        __alim({id:"qa-k", nombre:"Producto QA con precio", cat:"Cereales", kcal:100, prot:5, carb:10, gras:1});
        __precio("qa-k", k, 1);
        const ings = [{alim:"qa-k", g:1000}];
        for(let j=0;j<i.unknown_items;j++){ __alim({id:"qa-u"+j, nombre:"Producto QA sin precio "+j, cat:"Verduras", kcal:20, prot:1, carb:3, gras:0}); S.precios = S.precios.filter(p=>p.alim!=="qa-u"+j); ings.push({alim:"qa-u"+j, g:100}); }
        __receta("qa-rk", "Plato QA", ings);
        S.despensa = []; S.compras = {marcados:[], quitados:[]}; S.prefs.franjas = ["Almuerzo"]; S.prefs.presupuesto = i.budget_clp; S.prefs.sinLimite = false;
        S.prefs.personas = 1; S.prefs.hogar = {adultos:1, adolescentes:0, ninos:0}; S.plan = {"0|Almuerzo": {rec:"qa-rk", porciones:1}};
        ir("compras"); render(); const compras = __t(document.body.innerHTML);
        const lista = {total: Math.round(LISTA_ULT.total), sinPrecio: LISTA_ULT.sinPrecio};
        SUBVISTA = null; ir("semana"); render();
        const tarjeta = [...document.querySelectorAll(".tarjeta")].map(t=>t.textContent.replace(/\s+/g," ")).find(t=>/Presupuesto semanal/.test(t)) || "";
        return {lista, tarjeta: tarjeta.slice(0, 500), comprasTxt: (compras.match(/.{0,80}de \$40\.000.{0,160}/)||[""])[0]};
      }, c.inputs);
      actual.app = app;
      cs.push(chk("app: lista muestra el mínimo conocido con «≥» y no lo da por exacto", app.lista.total===c.inputs.known_purchase_clp && app.lista.sinPrecio===c.inputs.unknown_items, app.lista));
      cs.push(chk("app: tarjeta semanal sin «dentro» y con exceso mínimo / estimación incompleta",
        !/dentro del objetivo|dentro del presupuesto|Te sobran/i.test(app.tarjeta) && (c.id==="F03" ? /5\.000/.test(app.tarjeta) : /incompleta|falta(n)? (el )?precio/i.test(app.tarjeta)), app.tarjeta.slice(0, 300)));
    }
    if(c.id==="F05"){
      const ev = [{tipo:"cotiza", id:c.inputs.planned_purchase_id, monto:c.inputs.quoted_clp, evento:"q1"},
                  {tipo:"paga", id:c.inputs.planned_purchase_id, monto:c.inputs.paid_clp, evento:"p1"},
                  {tipo:"paga", id:c.inputs.planned_purchase_id, monto:c.inputs.paid_clp, evento:"p1"},
                  {tipo:"paga", id:c.inputs.planned_purchase_id, monto:c.inputs.paid_clp, evento:"p2"}];
      const r = await m("libroCompras", ev); actual.motor = r && {pagado:r.pagado, comprometido:r.comprometido, historial:r.historial.map(h=>h.efecto)};
      cs.push(chk("motor: se descuenta 10.500 una sola vez y se conserva la diferencia (+500)", r && r.pagado===10500 && r.comprometido===0 && r.historial.some(h=>h.diferencia===500), null));
      // App: boletas SINTÉTICAS cargadas por el formulario real (leer → asociar → guardar)
      await pag.evaluate(()=>{ __alim({id:"qa-arroz", nombre:"Arroz QA, crudo", cat:"Cereales", kcal:360, prot:7, carb:79, gras:1});
        __alim({id:"qa-fideo", nombre:"Fideos QA, crudos", cat:"Cereales", kcal:350, prot:12, carb:72, gras:1}); S.prefs.gastos = []; guardar("alimentos","prefs"); });
      const carga = (texto, ids) => pag.evaluate(async ([texto, ids])=>{
        modalBoleta(); document.querySelector("#bo-texto").value = texto; document.querySelector("#bo-leer").click();
        await new Promise(ok=>setTimeout(ok, 30));
        const sels = [...document.querySelectorAll('[id^="bo-al-"]')];
        sels.forEach((sl,k)=>{ const id = ids[k]; if(id && ![...sl.options].some(o=>o.value===id)){ const o = document.createElement("option"); o.value = id; o.textContent = id; sl.appendChild(o); } if(id) sl.value = id;
          const c = document.querySelector("#bo-c-"+k), u = document.querySelector("#bo-u-"+k); if(c && !(Number(c.value)>0)) c.value = 1; if(u) u.value = "kg"; });
        const b = document.querySelector("#bo-guardar"); if(b) b.click();
        await new Promise(ok=>setTimeout(ok, 30));
        // 3.ª ronda: una boleta sin folio parecida a otra del mismo día y tienda pregunta; aquí es otra compra (líneas distintas)
        const otra = document.querySelector("#bq-otra"); if(otra){ window.__preguntas = (window.__preguntas||0) + 1; otra.click(); await new Promise(ok=>setTimeout(ok, 30)); }
        if(document.querySelector("#modal")) cierraModal();
        return {lineas: sels.length, gastos: gastos().length, precios: S.precios.filter(p=>p.origen==="boleta").length};
      }, [texto, ids]);
      const A = "SUPERMERCADO QA\nARROZ QA 1KG 2.000\nFIDEOS QA 400G 1.000\nTOTAL 3.000\nFOLIO: 100001";
      const B = "SUPERMERCADO QA\nARROZ QA 1KG 1.500\nFIDEOS QA 400G 1.500\nTOTAL 3.000\nFOLIO: 100002";
      const C = "SUPERMERCADO QA\nARROZ QA 1KG 2.500\nFIDEOS QA 400G 500\nTOTAL 3.000";   // sin folio: se distingue por sus líneas
      const pasos = {A: await carga(A, ["qa-arroz","qa-fideo"]), B: await carga(B, ["qa-arroz","qa-fideo"]), C: await carga(C, ["qa-arroz","qa-fideo"]), A2: await carga(A, ["qa-arroz","qa-fideo"])};
      await pag.reload(); await pag.waitForFunction(()=>typeof S!=="undefined" && typeof gastos==="function"); await pag.addScriptTag({content: AYUDA});
      const tras = await pag.evaluate(()=>{ const l = F3.lunesDeISO(hoyISO()); ir("presupuesto"); render();
        const e = document.querySelector("#vista [data-pagado]");
        return {gastos: gastos().length, total: gastos().reduce((a,g)=>a+g.monto,0), refsUnicas: new Set(gastos().map(g=>g.ref)).size,
          precios: S.precios.filter(p=>p.origen==="boleta").length, pagado: pagosConfirmados(l, F3.sumaDias(l,6)).pagado, pagadoUI: e ? Number(e.dataset.pagado) : null}; });
      actual.app = {pasos, trasRecargar: tras};
      cs.push(chk("app (UI real): 3 boletas distintas con igual fecha, tienda y total se cuentan las 3", pasos.C.gastos===3 && pasos.C.lineas===2, pasos));
      cs.push(chk("app (UI real): la misma boleta cargada otra vez no se suma ni repite sus precios", pasos.A2.gastos===3 && pasos.A2.precios===pasos.C.precios, pasos));
      cs.push(chk("app: tras recargar la página se mantiene: 3 gastos, $9.000, 6 precios, «Pagado» de la semana = $9.000", tras.gastos===3 && tras.total===9000 && tras.refsUnicas===3 && tras.precios===6 && tras.pagado===9000 && tras.pagadoUI===9000, tras));
    }
    if(c.id==="F06"){
      const lotes = c.inputs.stock.map(l=>({id:l.id, g:l.g, expires:l.expires, verified:l.verified}));
      const r = await m("cubreConLotes", lotes, c.inputs.need_g, "2027-01-04");
      actual.motor = r;
      cs.push(chk("motor: ningún lote apto (vencido / no verificado); se compran 500 g", r && !r.aptos.length && r.comprarG===500, null));
      const app = await pag.evaluate(()=>{
        __alim({id:"qa-arroz", nombre:"Arroz QA, crudo", cat:"Cereales", kcal:360, prot:7, carb:79, gras:1, fib:1}); __precio("qa-arroz", 1800, 1);
        __receta("qa-r5","Arroz QA 500 g",[{alim:"qa-arroz", g:500}]);
        // 3.ª ronda: lot_a fue revisado (verificado) pero está vencido; lot_b está marcado «no sé si sirve»
        S.despensa = [{id:"lot_a", nombre:"Arroz QA", alim:"qa-arroz", cantidad:1000, unidad:"g", vence:"2026-12-31", verificado:true},
                      {id:"lot_b", nombre:"Arroz QA", alim:"qa-arroz", cantidad:300, unidad:"g", vence:null, verificado:false}];
        S.compras = {marcados:[], quitados:[]}; S.prefs.franjas = ["Almuerzo"]; S.plan = {"0|Almuerzo": {rec:"qa-r5", porciones:1}};
        ir("compras"); render();
        return {pide: !!document.querySelector('[data-marca="qa-arroz"]'), tengo: tengoEnCasa("qa-arroz"), caja: Math.round(cajaSemana())};
      });
      actual.app = app;
      cs.push(chk("app: con lote vencido y no verificado se compra igual (no se descuenta)", app.pide && !app.tengo.hay && app.caja > 0, app));
      // Cantidad desconocida y vencimiento ANTES / DESPUÉS de la fecha de consumo (viernes 8 de enero)
      const fechas = await pag.evaluate(()=>{
        const prueba = lote => { S.despensa = lote ? [lote] : []; S.compras = {marcados:[], quitados:[]}; S.prefs.franjas = ["Almuerzo"];
          S.plan = {"4|Almuerzo": {rec:"qa-r5", porciones:1}}; SUBVISTA = null; ir("compras"); render();
          return {pide: !!document.querySelector('#vista [data-marca="qa-arroz"]'), avisoSinCantidad: !!document.querySelector("#vista [data-sin-cantidad]"), total: Math.round(LISTA_ULT.total)}; };
        return {sinCantidad: prueba({id:"lot_q", nombre:"Arroz QA", alim:"qa-arroz", cantidad:null, unidad:"g", vence:"2027-03-01", verificado:true}),
                venceAntes: prueba({id:"lot_v", nombre:"Arroz QA", alim:"qa-arroz", cantidad:1000, unidad:"g", vence:"2027-01-06", verificado:true}),
                venceDespues: prueba({id:"lot_ok", nombre:"Arroz QA", alim:"qa-arroz", cantidad:1000, unidad:"g", vence:"2027-01-20", verificado:true}),
                desconocido: prueba({id:"lot_u", nombre:"Arroz QA", alim:"qa-arroz", cantidad:1000, unidad:"g", vence:"2027-01-20"})};
      });
      actual.fechas = fechas;
      cs.push(chk("app: lote SIN cantidad no se descuenta: se compra y se avisa", fechas.sinCantidad.pide && fechas.sinCantidad.avisoSinCantidad, fechas.sinCantidad));
      cs.push(chk("app: lote que vence (6/1) antes del consumo (8/1) no cubre: se compra", fechas.venceAntes.pide, fechas.venceAntes));
      cs.push(chk("app: lote verificado que vence después del consumo sí cubre: no se compra", !fechas.venceDespues.pide && fechas.venceDespues.total===0, fechas.venceDespues));
      cs.push(chk("app: el mismo lote sin estado (desconocido) no cubre: se compra", fechas.desconocido.pide && fechas.desconocido.total>0, fechas.desconocido));
    }
    if(c.id==="F07"){
      const r = await m("repartePresupuesto", {inicio:c.inputs.period.start, fin:c.inputs.period.end, monto:c.inputs.budget_clp, reservaPct:c.inputs.reserve_pct});
      actual.motor = r && {reserva:r.reserva, operativo:r.operativo, dias:r.dias, suma:r.porDia.reduce((a,d)=>a+d.monto,0), semanas:r.semanas};
      cs.push(chk("motor: reserva 15.000, operativo 135.000, 31 días, suma exacta, semana 28/12 = 3 días", r && r.reserva===15000 && r.operativo===135000 && r.dias===31
        && r.porDia.reduce((a,d)=>a+d.monto,0)===135000 && r.porDia.every(d=>Number.isInteger(d.monto)) && r.semanas[0].lunes==="2026-12-28" && r.semanas[0].dias===3, null));
      await pag.evaluate(()=>{ S.plan = {}; S.prefs.gastos = []; guardar("plan","prefs"); SUBVISTA = null; ir("presupuesto"); render(); });
      await pag.fill("#pm-monto", "150.000"); await pag.dispatchEvent("#pm-monto", "change");
      await pag.fill("#pm-res", "10"); await pag.dispatchEvent("#pm-res", "change");
      const lee = () => pag.evaluate(()=>{ const q = s => document.querySelector("#vista "+s); const d = (s, k) => q(s) ? Number(q(s).dataset[k]) : null;
        return {mes: q("#tarjeta-pres-mes") && q("#tarjeta-pres-mes").dataset.mes, reserva: d("[data-pm-reserva]","pmReserva"), operativo: d("[data-pm-operativo]","pmOperativo"),
          pagado: d("[data-pm-pagado]","pmPagado"), saldo: d("[data-pm-saldo]","pmSaldo"), sin: !!q("[data-pm-sin]"), guardado: (S.prefs.presMeses||{})["2027-01"]||null,
          pendiente: (()=>{ const c = compraEstimadaSemana(); return c ? c.pendiente : null; })(), usar: q("[data-usa-pres-mes]") ? Number(q("[data-usa-pres-mes]").dataset.usaPresMes) : null}; });
      const ui1 = await lee();
      await pag.evaluate(()=>{ registraGasto({fecha:"2027-01-04", tienda:"QA", monto:20000, origen:"manual", ref:"qa-f07-1"}); registraGasto({fecha:"2026-12-30", tienda:"QA", monto:7000, origen:"manual", ref:"qa-f07-dic"}); guardar("prefs"); });
      await pag.reload(); await pag.waitForFunction(()=>typeof S!=="undefined" && typeof render==="function");
      await pag.evaluate(()=>{ SUBVISTA = null; ir("presupuesto"); render(); });
      const ui2 = await lee();
      await pag.click('#vista [data-pm-mes="2027-02"]'); const feb = await lee();
      await pag.click('#vista [data-pm-mes="2027-01"]'); const ene = await lee();
      if(!ene.usar) throw new Error("sin botón «Usar … como máximo de esta semana»: " + JSON.stringify(ene));
      await pag.click("#vista [data-usa-pres-mes]");
      const sem = await pag.evaluate(()=>{ SUBVISTA = null; ir("presupuesto"); render(); const t = document.querySelector("#vista").innerText;
        return {presupuesto: S.prefs.presupuesto, reservaSemanal: reservaSemanal(), textoReserva: (t.match(/Reserva \(\d+%\)[^\n]*/)||[""])[0]}; });
      actual.app = {ui1, ui2, feb, ene, semana: sem};
      const semEsperada = r ? r.semanas.find(w=>w.lunes==="2027-01-04").monto : null;
      cs.push(chk("app (UI real): escribir «150.000» y 10 % guarda el mes 2027-01 y muestra reserva 15.000 y 135.000 para gastar", ui1.mes==="2027-01" && ui1.guardado && ui1.guardado.monto===150000 && ui1.reserva===15000 && ui1.operativo===135000, ui1));
      cs.push(chk("app: saldo del mes = 135.000 − pagado de enero (20.000; el gasto de diciembre no cuenta) − pendiente, tras recargar", ui2.pagado===20000 && ui2.saldo===135000 - 20000 - (ui2.pendiente||0) && ui2.guardado && ui2.guardado.monto===150000, ui2));
      cs.push(chk("app: cambiar a febrero muestra «sin presupuesto» (no hereda enero en silencio) y volver conserva enero", feb.mes==="2027-02" && feb.sin && feb.reserva===null && ene.mes==="2027-01" && ene.operativo===135000, {feb, ene}));
      cs.push(chk("app: usar el monto del mes como máximo semanal no descuenta la reserva otra vez", semEsperada!=null && sem.presupuesto===semEsperada && sem.reservaSemanal===0 && /Reserva \(0%\)/.test(sem.textoReserva), {...sem, semEsperada}));
    }
    if(["N01","N02","N03"].includes(c.id)){
      // Plan sintético de 1 receta con precio conocido; el protocolo nutricional es un FIXTURE marcado «solo prueba»
      const arma = (adecuacion, presupuesto) => pag.evaluate(async ([adecuacion, presupuesto, i])=>{
        __alim({id:"qa-k", nombre:"Producto QA con precio", cat:"Cereales", kcal:100, prot:5, carb:10, gras:1}); __precio("qa-k", 5000, 1);
        // 3.ª ronda: semana COMPLETA (7 almuerzos de 140 g → 1 envase de $5.000); la evaluación queda atada a esta versión del plan
        __receta("qa-rk", "Plato QA", [{alim:"qa-k", g:140}]);
        S.despensa = []; S.compras = {marcados:[], quitados:[]}; S.prefs.franjas = ["Almuerzo"]; S.prefs.presupuesto = presupuesto; S.prefs.sinLimite = false; S.prefs.gastos = [];
        S.prefs.personas = 1; S.prefs.hogar = {adultos:1, adolescentes:0, ninos:0}; S.plan = {}; for(let d=0; d<7; d++) S.plan[d+"|Almuerzo"] = {rec:"qa-rk", porciones:1};
        PROTOCOLO_NUTRICIONAL = adecuacion==null ? null : {id:"fixture-"+adecuacion, soloPrueba:true,
          evalua: ()=>({adecuacion, meta: i.optional_goal_units, logrado: i.candidate_units, nombreMeta:"unidades de prueba"})};
        revalidaPlan("matriz");
        guardar("plan","prefs");
        const e = __estados(); SUBVISTA = null; ir("semana"); render();
        return {estados: e, fixtureVisible: /fixture de prueba/.test(document.querySelector("#vista").innerText), pastillaApto: /Plan apto/.test(document.querySelector("#vista").innerText)};
      }, [adecuacion, presupuesto, c.inputs]);
      const coherente = x => { const v = ["inicio","semana","compras"].map(k=>x.estados[k] && x.estados[k].estado); return v.every(Boolean) && new Set(v).size===1 ? v[0] : null; };
      if(c.id==="N01"){
        const rs = f3 ? await pag.evaluate(i=>F3.estadoPlan({adecuacion:"PASS", compra:F3.estadoCompra({maximo:100, conocido:50}), meta:i.optional_goal_units, logrado:i.candidate_units}), c.inputs) : null;
        actual.motor = rs;
        cs.push(chk("motor: 75 %, aprobado, sin «déficit», texto de suficiencia verificada", rs && rs.aprobado && rs.pct===75 && /75%/.test(rs.texto) && !/déficit/i.test(rs.texto), null));
        const ui = await arma("PASS", 40000); actual.app = ui;
        cs.push(chk("app (UI real): con protocolo fixture PASS y compra dentro → «Plan apto» con 75 % de la meta adicional, en las 3 pantallas", coherente(ui)==="apto" && /75%/.test(ui.estados.semana.texto) && !/déficit/i.test(ui.estados.semana.texto) && ui.pastillaApto, ui.estados.semana));
        cs.push(chk("app: el fixture se marca «solo prueba / no es una recomendación»", ui.fixtureVisible, null));
      }
      if(c.id==="N02"){
        const rs = f3 ? await pag.evaluate(i=>["UNKNOWN","FAIL"].map(a=>F3.estadoPlan({adecuacion:a, compra:F3.estadoCompra({maximo:100, conocido:50}), meta:i.optional_goal_units, logrado:i.candidate_units})), c.inputs) : null;
        actual.motor = rs;
        cs.push(chk("motor: UNKNOWN y FAIL no se aprueban aunque precio y % coincidan", rs && rs.every(r=>!r.aprobado && /No podemos confirmar/.test(r.texto)), null));
        const u = await arma("UNKNOWN", 40000), f = await arma("FAIL", 40000); actual.app = {UNKNOWN:u, FAIL:f};
        cs.push(chk("app (UI real): UNKNOWN → «no confirmado» y FAIL → «insuficiente», nunca «apto», aunque la compra quepa", coherente(u)==="no_confirmado" && coherente(f)==="insuficiente" && !u.pastillaApto && !f.pastillaApto
          && NO_CONFIRMA.test(u.estados.semana.texto) && NO_CONFIRMA.test(f.estados.semana.texto), {UNKNOWN:u.estados.semana, FAIL:f.estados.semana}));
        cs.push(chk("app: el 75 % de la meta adicional no se muestra como logro cuando la suficiencia no está validada", !/Alcanzas el 75%/.test(u.estados.semana.texto + f.estados.semana.texto), null));
      }
      if(c.id==="N03"){
        const rs = f3 ? await pag.evaluate(()=>[F3.estadoBusqueda({resultado:"timeout"}), F3.estadoBusqueda({resultado:"sin_solucion", exhaustiva:true, prueba:true}),
          F3.estadoBusqueda({resultado:"error"}), F3.estadoBusqueda({resultado:"encontrado"})]) : null;
        actual.motor = rs;
        cs.push(chk("motor: timeout = no encontrado, inviable solo con prueba, error aparte, sin óptimo global", rs && rs[0].estado==="no_encontrado" && rs[1].estado==="inviable_demostrado" && rs[2].estado==="error" && !rs[3].optimoGlobal, null));
        const p = await arma("PASS", 1000), sinProt = await arma(null, 1000); actual.app = {conFixturePASS:p, sinProtocolo:sinProt};
        const dice = x => /no encontré un plan adecuado dentro de tu presupuesto/i.test(x.estados.semana.texto) && /no es prueba de que no exista/i.test(x.estados.semana.texto);
        cs.push(chk("app (UI real): compra $5.000 con máximo $1.000 → «fuera de presupuesto», «no encontré un plan adecuado… no es prueba de que no exista»", coherente(p)==="fuera_presupuesto" && dice(p), p.estados.semana));
        cs.push(chk("app: sin protocolo y fuera de presupuesto: no confirmado y también dice que no encontró un plan adecuado", coherente(sinProt)==="no_confirmado" && dice(sinProt), sinProt.estados.semana));
      }
    }
    if(c.id==="C01" || c.id==="C02"){
      const meses = c.id==="C01" ? [[2027,1,31]] : c.inputs.months.map(([ym, d])=>[...ym.split("-").map(Number), d]);
      const rs = f3 ? await pag.evaluate(ms=>ms.map(([y,mm])=>{ const r = F3.mesCivil(y,mm); return {dias:r.dias, filas:r.filas.length, enMes:r.filas.flat().filter(x=>x.enMes).length, primero:r.filas[0].find(x=>x.enMes).fecha, ultimo:r.fin}; }), meses) : null;
      actual.motor = rs;
      cs.push(chk("motor: días por mes correctos y filas lunes–domingo", rs && rs.every((r,k)=>r.dias===meses[k][2] && r.enMes===meses[k][2]) && (c.id!=="C01" || rs[0].filas===5), rs));
      if(c.id==="C01"){
        const slots = f3 ? await pag.evaluate(()=>{ const ds = F3.diasEntre("2027-01-01","2027-01-31"); const k = new Set(ds.flatMap(d=>["breakfast","snack","lunch","dinner"].map(s=>d+"|"+s))); return {fechas:new Set(ds).size, slots:k.size, fuera: ds.filter(d=>!d.startsWith("2027-01")).length, vie: F3.diaSemana("2027-01-01"), dom: F3.diaSemana("2027-01-31")}; }) : null;
        actual.slots = slots;
        cs.push(chk("motor: 31 fechas, 124 slots únicos, 0 fuera de enero, viernes 1 y domingo 31", slots && slots.fechas===31 && slots.slots===124 && !slots.fuera && slots.vie===4 && slots.dom===6, null));
      }
      const app = await pag.evaluate(()=>{ S.prefs.vistaCal = "mes"; guardar("prefs"); ir("semana"); render(); const t = (document.querySelector("#vista")||document.body).innerText;   // solo lo visible (no el código del script)
        return {selectorMes: !!document.querySelector("[data-mes-cal], #mes-cal, select[data-cal-mes]"), enero: /enero\s*(de\s*)?2027/i.test(t), cuatroSemanas: (t.match(/Semana del /g)||[]).length, repite: /Repetir esta semana/.test(t)}; });
      actual.app = app;
      cs.push(chk("app: vista mensual con fechas civiles (selector de mes, enero 2027), sin repetir semanas por defecto", app.selectorMes && app.enero && !app.repite, app));
    }
    if(c.id==="C05"){
      const app = await pag.evaluate(async ()=>{
        const todas = S.recetas.concat(((window.__DATOS||{})["recetario.json"]||{}).recetas||[]);
        const conFoto = todas.filter(r=>/fotos_propias/.test(srcFoto(r)||""));
        // nombre de archivo = parte del id tras «:», con cada carácter fuera de [a-z0-9-] cambiado por «-» y sin «-» final
        const slug = r => String(r.id||"").split(":").pop().toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+$/, "");
        const nombreArchivo = r => String(srcFoto(r)).split("/").pop().replace(/\.jpg$/, "");
        const desajustes = conFoto.filter(r=>nombreArchivo(r)!==slug(r)).slice(0, 5).map(r=>({id:r.id, src:srcFoto(r)}));
        const muestra = conFoto.slice(0, 3).concat({id:"qa:no-existe", nombre:"Receta QA con foto rota", img:"datos/fotos_propias/qa-no-existe.jpg", ing:[]}, {id:"qa:sin-foto", nombre:"Receta QA sin foto", ing:[]});
        const caja = document.createElement("div"); caja.id = "qa-fotos"; caja.innerHTML = muestra.map(r=>`<div data-r="${r.id}">${fotoReceta(r)}</div>`).join(""); document.body.appendChild(caja);
        await new Promise(ok=>setTimeout(ok, 1500));
        const est = [...caja.children].map(d=>{ const img = d.querySelector("img"); return {id:d.dataset.r, img: !!img, cargada: !!(img && img.complete && img.naturalWidth>0),
          src: img ? img.getAttribute("src") : null, respaldo: !img && /🍲/.test(d.textContent)}; });
        caja.remove();
        const nut = {kcal:100, prot:null, falta:["prot"]};
        return {conFoto: conFoto.length, desajustes, est, macro: {minimo: minimo({kcal:100, prot:12, falta:["prot"]}, "prot"), total: total(nut, "prot", r1, "g")}};
      });
      actual.app = app;
      const validas = app.est.slice(0, 3), rota = app.est[3], sin = app.est[4];
      cs.push(chk("foto real: la imagen carga (naturalWidth > 0) y su archivo coincide con el recipe_id", validas.length===3 && validas.every(x=>x.cargada && x.src.includes(x.id.split(":").pop().toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+$/, ""))) && !app.desajustes.length, {validas, desajustes: app.desajustes, conFoto: app.conFoto}));
      cs.push(chk(`recetas con foto propia = ${c.inputs.catalog_count_documented} documentadas`, app.conFoto===c.inputs.catalog_count_documented, {enApp: app.conFoto}));
      cs.push(chk("respaldo: foto rota o sin foto → marcador 🍲, nunca la imagen de otra receta", rota && rota.respaldo && sin && sin.respaldo && !sin.img, {rota, sin}));
      cs.push(chk("nutriente desconocido: «≥» si es parcial y «sin dato» si falta (nunca 0)", app.macro.minimo==="≥ " && app.macro.total==="sin dato", app.macro));
    }
    if(c.id==="C06"){
      const res = [];
      for(const w of c.inputs.viewports_px){
        await pag.setViewportSize({width:w, height:800});
        res.push(await pag.evaluate(w=>{ ir("semana"); render(); return {w, hScroll: document.documentElement.scrollWidth > innerWidth + 1}; }, w));
      }
      actual.viewports = res;
      cs.push(chk("sin scroll horizontal en 320–1440 px (vista Semana)", res.every(r=>!r.hScroll), res));
      cs.push(chk("lector de pantalla y Safari real", false, "BLOCKED: este entorno solo tiene Chromium sin lector de pantalla; requiere prueba humana"));
    }
    if(c.id==="T01"){
      const r = await m("precioAplicable", {normal:c.inputs.normal_clp, condicionado:c.inputs.member_clp, elegible:c.inputs.eligible, comuna:c.inputs.commune, comunaFuente:c.inputs.offer_source_commune});
      actual.motor = r;
      cs.push(chk("motor: sin elegibilidad usa 3.500 y marca otra región", r && r.precio===3500 && !r.usaCondicionado && r.otraRegion, null));
      cs.push(chk("app: precios de oferta condicionada / otra comuna etiquetados en el catálogo", false, "NOT_RUN en app (P2): falta auditar el origen de cada precio del snapshot"));
    }
    if(c.id==="T03"){
      const r = await m("comparaEnvases", c.inputs.synthetic_packs, c.inputs.required_g, c.inputs.transport_known_clp);
      actual.motor = r;
      cs.push(chk("motor: desembolso A=3.000, B=1.700; B conviene para 450 g aunque A tenga menor $/kg", r && r[0].store==="B" && r[0].desembolso===1700 && r.find(x=>x.store==="A").desembolso===3000 && r.find(x=>x.store==="A").porKg < r[0].porKg, null));
      cs.push(chk("app: comparación por tienda en la lista de compras", false, "NOT_RUN en app (P2)"));
    }
    if(c.id==="T02"){
      cs.push(chk("app: proyección de precio etiquetada y último snapshot con aviso ante error de red", false, "NOT_RUN (P2)"));
    }
    if(c.id==="C03" || c.id==="C04"){
      const tiene = await pag.evaluate(()=>typeof S.planFechas!=="undefined" && typeof ponPlanFecha==="function");
      if(!tiene) cs.push(chk("plan por fecha civil persistente / migración de plantillas", false, "NOT_RUN: el plan se guarda por día de semana (P1)"));
      else if(c.id==="C03"){
        const r = await pag.evaluate(()=>new Promise(ok=>preparaPlanificador(()=>{
          const rec = S.recetas.find(x=>x.momento==="almuerzo" && compatibilidad(x).ok), otra = S.recetas.find(x=>x.momento==="cena" && compatibilidad(x).ok);
          ponPlanFecha("2027-01-31", "Almuerzo", {rec:rec.id, porciones:1}); ponPlanFecha("2027-01-31", "Cena", {rec:otra.id, porciones:1, fijo:true});
          setTimeout(()=>{ const g = JSON.parse(localStorage.getItem("ma_prefs")||"{}").planFechas || {};
            ok({guardado: (g["2027-01-31|Almuerzo"]||{}).rec===rec.id && (g["2027-01-31|Cena"]||{}).fijo===true, mismoDato: planDeFecha("2027-01-31","Almuerzo").rec===rec.id,
                semanaActualIntacta: S.prefs.planLunes==="2027-01-04"}); }, 500); })));
        actual.app = r;
        cs.push(chk("app: cambio del 31/01 guardado por fecha (persistente), fijada conservada, semana actual intacta", r.guardado && r.mismoDato && r.semanaActualIntacta, r));
      } else {
        const r = await pag.evaluate(()=>{ S.plan = {"0|Almuerzo":{rec:"x", porciones:1}}; delete S.prefs.planFechas; delete S.prefs.planLunes;
          migraPlanFechas(); const t1 = JSON.stringify([S.plan, S.prefs.planFechas, S.prefs.planLunes]); migraPlanFechas();
          const t2 = JSON.stringify([S.plan, S.prefs.planFechas, S.prefs.planLunes]);
          return {idempotente: t1===t2, sinHistoria: Object.keys(planFechas()).every(k=>k>="2027-01-04"), plantilla: S.plan["0|Almuerzo"].rec==="x", reversion: typeof revierteMigracionPlan==="function"}; });
        actual.app = r;
        cs.push(chk("app: migración idempotente, sin fechas pasadas inventadas, plantilla conservada, con reversión", r.idempotente && r.sinHistoria && r.plantilla && r.reversion, r));
        cs.push(chk("usuario B no lee/escribe el plan de A (datos por navegador y por código de cuenta)", false, "NOT_RUN: requiere dos cuentas de sincronización reales (servidor); sin cambios en el servidor en esta etapa"));
      }
    }
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
  } catch(e){ cs.push(chk("ejecución", false, String(e).slice(0, 300))); }
  await ctx.close();
  let status = est(cs);
  if(status==="FAIL" && cs.filter(x=>!x.ok).every(x=>/^(NOT_RUN|BLOCKED)/.test(String(x.detalle||"")))) status = cs.some(x=>!x.ok && /^BLOCKED/.test(String(x.detalle))) ? "BLOCKED" : "NOT_RUN";
  return {status, checks: cs, actual};
}

const SEV = {P0:"crítica", P1:"alta", P2:"media"};
const nav = await chromium.launch();
const srv = await servidor(); const base = `http://127.0.0.1:${srv.address().port}`;
const previos = {}, salida = [];
for(const c of MATRIZ.cases){
  if(SOLO.length && !SOLO.includes(c.id)) continue;
  const t0 = Date.now();
  const r = /^P\d/.test(c.id) ? await casoPerfil(nav, base, c, previos) : await casoMotor(nav, base, c);
  const fallas = r.checks.filter(x=>!x.ok).map(x=>x.nombre);
  salida.push({id:c.id, priority:c.priority, title:c.title, status:r.status, actual:r.actual, evidence:{checks:r.checks, ms: Date.now()-t0, html_sha: HTML_SHA, reloj: RELOJ},
    base_commit: BASE_COMMIT, snapshot_id: SNAPSHOT_ID, severity: r.status==="PASS" ? null : SEV[c.priority], next_action: fallas.length ? "Corregir: " + fallas.join(" · ") : null});
  console.log(c.id.padEnd(4), r.status.padEnd(8), fallas.join(" · ").slice(0, 160));
}
await nav.close(); srv.close();
const resumen = salida.reduce((a,x)=>(a[x.status]=(a[x.status]||0)+1, a), {});
fs.writeFileSync(SALIDA, JSON.stringify({matriz: MATRIZ.version, html: decodeURIComponent(HTML), html_sha: HTML_SHA, base_commit: BASE_COMMIT, html_igual_a_commit: HTML_IGUAL_COMMIT, snapshot_id: SNAPSHOT_ID, snapshot_archivos: SNAP,
  reloj: RELOJ, zona: "America/Santiago", navegador: "Chromium " + nav.version?.(), resumen, casos: salida}, null, 1));
console.log(JSON.stringify(resumen));
