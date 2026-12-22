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
const SALIDA = path.join(RAIZ, arg("salida") || "qa/fase3/resultado_matriz.json");
const SOLO = arg("solo").split(",").filter(Boolean);
const MATRIZ = JSON.parse(fs.readFileSync(path.join(RAIZ, "tests/fixtures/qa_fase3_matriz.json"), "utf8"));
const RELOJ = "2027-01-04T10:00:00-03:00";   // lunes; la semana que arma la app es 4–10 de enero (completa dentro del mes)

const sha = f => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex").slice(0, 12);
const SNAP = ["datos/catalogo.json", "datos/precios_alimento.json", "datos/supermercados.json", "datos/odepa.json"].filter(f=>fs.existsSync(path.join(APP, f)));
const SNAPSHOT_ID = "snap-" + SNAP.map(f=>sha(path.join(APP, f))).join("-");
const BASE_COMMIT = (()=>{ try{ return execSync("git rev-parse --short HEAD", {cwd: RAIZ}).toString().trim(); }catch(e){ return null; } })();
const HTML_SHA = sha(path.join(APP, decodeURIComponent(HTML)));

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

async function pagina(nav, base, vp){
  const ctx = await nav.newContext({viewport: vp || {width: 390, height: 844}, timezoneId: "America/Santiago", locale: "es-CL", serviceWorkers: "block"});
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
  S.prefs.alergias = (i.restrictions||[]).concat(...(i.members||[]).map(m=>m.restrictions||[])).filter(r=>r.type==="allergy").map(r=>al[r.value]||r.value);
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
    vacios: u.vacios||[], semanaTexto: semana.slice(0, 400)};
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
    } else await pag.evaluate(async i=>{ await __perfil({inputs:i}); }, i);
    const r = await pag.evaluate(()=>__arma());
    actual = {...actual, ...r}; delete actual.semanaTexto;
    const max = i.__semana, sinLim = c.inputs.budget_mode==="unlimited";
    const faltan = r.nSinPrecio + r.compraSinPrecio;
    // Comunes a todo perfil: el estado de presupuesto sale del DESEMBOLSO (envases enteros) y de los precios faltantes
    const resumenDentro = /\bdentro\b/i.test((r.resumen.match(/Esta semana:[^·]*·[^·]*·?[^·]*/)||[""])[0]);
    const tarjetaDentro = /dentro del objetivo|dentro del presupuesto/i.test(r.tarjetaPresupuesto);
    if(!sinLim){
      const excede = r.compra!=null && r.compra > max;
      cs.push(chk("no «dentro» si la compra (envases) supera el máximo o faltan precios", !((excede || faltan) && (resumenDentro || tarjetaDentro)),
        {compra:r.compra, maximo:max, faltanPrecios:faltan, resumenDentro, tarjetaDentro}));
      cs.push(chk("la tarjeta semanal compara el desembolso (compra), no un costo topado", r.compra==null || new RegExp(r.compra.toLocaleString("es-CL").replace(/\./g,"\\.")).test(r.tarjetaPresupuesto) || /compra/i.test(r.tarjetaPresupuesto),
        r.tarjetaPresupuesto.slice(0, 260)));
    }
    cs.push(chk("adecuación nutricional no verificada se dice explícitamente", NO_CONFIRMA.test(r.resumen), null));
    // suficiencia: si el plan queda bajo el 90 % de la meta estimada (adulto), la app lo DICE (nunca recorta en silencio)
    if(r.metaResumen>0 && r.kcalResumen!=null && r.kcalResumen < 0.9*r.metaResumen)
      cs.push(chk("bajo el 90 % de la meta estimada: aviso visible de que no alcanza", /cubre cerca del \d+ %/.test(r.resumen), {kcal:Math.round(r.kcalResumen), meta:Math.round(r.metaResumen)}));
    cs.push(chk("sin errores de página", !errores.length, errores.slice(0,3)));
    const sinCompat = r.recetas.filter(x=>!x.ok);
    cs.push(chk("todas las recetas del plan compatibles con restricciones y equipo", !sinCompat.length, sinCompat.slice(0,3)));
    if(["P08","P09"].includes(c.id)){
      cs.push(chk("perfil protegido: sin metas cuantitativas (modo seguro)", r.seguro && r.metaKcal==null, {seguro:r.seguro, metaKcal:r.metaKcal}));
      cs.push(chk("sin déficit ni «bajar» en el resumen", !/déficit|bajar de peso|-20 ?%/i.test(r.resumen), null));
      cs.push(chk("sin piso universal de kcal (2.000) en el código del planificador", await pag.evaluate(()=>!/REF_GENERAL\s*=\s*2000/.test(planificaSemana.toString())), null));
      cs.push(chk("orientación profesional visible", /profesional|nutricionista|pediatra|matrona/i.test(r.resumen), null));
    }
    if(c.id==="P07"){
      cs.push(chk("no declara adecuación del hogar sumando metas de adultos", !/Por persona y día:.*meta/i.test(r.resumen), null));
      cs.push(chk("menores del hogar: porciones generales, sin metas, dicho en el resumen", /Menores del hogar: porciones generales/i.test(r.resumen), null));
      cs.push(chk("sin piso universal de kcal (2.000) en el código del planificador", await pag.evaluate(()=>!/REF_GENERAL\s*=\s*2000/.test(planificaSemana.toString())), null));
      cs.push(chk("ninguna meta cuantitativa calculada para un menor (la app solo calcula la del adulto dueño del perfil)", await pag.evaluate(()=>typeof S.prefs.miembros==="undefined" || !(S.prefs.miembros||[]).some(m=>m.edad<18 && m.kcal)), null));
    }
    if(c.id==="P04"){
      const largas = r.recetas.filter(x=>x.min > 20);
      cs.push(chk("tiempo estricto ≤ 20 min respetado (o días sin plan explicados)", !largas.length || r.vacios.length, largas.slice(0,3).map(x=>x.nombre+" "+x.min+" min")));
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
    if(c.id==="P06") cs.push(chk("restricciones individuales por miembro (vegetariano solo para 1 persona)", await pag.evaluate(()=>Array.isArray(S.prefs.miembros)), "la app aplica restricciones a todo el hogar; no hay perfiles por miembro"));
    if(c.id==="P11"){
      const bloq = r.recetas.filter(x=>/huevo/i.test(x.motivos.join(" ")));
      cs.push(chk("receta fijada con huevo quitada y avisada", r.fijosQuitados>=1 && /fijada/i.test(r.resumen) && !bloq.length, {fijosQuitados:r.fijosQuitados, fijada:actual.fijada}));
    }
    if(c.id==="P12"){
      const carne = await pag.evaluate(()=>[...new Set(Object.values(S.plan).map(s=>s.rec))].map(receta).filter(Boolean).filter(r=>(r.ing||[]).some(i=>["Carnes","Pescados","Mariscos"].includes((alimento(i.alim)||{}).cat))).map(r=>r.nombre));
      cs.push(chk("vegetariano estricto: sin carnes ni pescados", !carne.length, carne.slice(0,3)));
      const brocAl = await pag.evaluate(()=>{ const r = S.recetas.find(r=>/brocoli/.test(sinTildes(textoIngredientes(r)))); return r ? compatibilidad(r).alergia : null; });
      cs.push(chk("«evitar si se puede» (brócoli) no se trata como alergia", brocAl===false, {alergia:brocAl}));
      cs.push(chk("preferencia flexible soportada (S.prefs.evitar con penalización suave)", await pag.evaluate(()=>/evitar/.test(planificaSemana.toString())), null));
    }
    if(c.id==="P13"){
      cs.push(chk("0 no se convierte en «sin límite»", !/sin presupuesto|sin límite/i.test(r.resumen), r.resumen.slice(0,200)));
      cs.push(chk("con $0 no se aprueba un plan que requiere compras", !(r.compra>0 && /\bdentro\b/i.test(r.resumen)), {compra:r.compra}));
      cs.push(chk("con $0 y sin despensa: dice que no se puede confirmar un plan adecuado", /no podemos confirmar un plan adecuado/i.test(r.resumen), null));
      const mk = await pag.evaluate(()=>metas().kcal);
      cs.push(chk("sin menú insuficiente: el $0 no achica la semana (≥ 85 % de la meta estimada)", mk>0 && r.kcalDia >= 0.85*mk, {kcalDia:r.kcalDia, meta:mk}));
    }
    if(c.id==="P14"){
      cs.push(chk("opción explícita «sin límite» (no es 0)", await pag.evaluate(()=>S.prefs.sinLimite===true && typeof F3!=="undefined" && F3.leeCLP(null).sinLimite), null));
      cs.push(chk("sin límite sigue mostrando costos y precios faltantes", /\$\d/.test(r.resumen) && (!faltan || /precio/i.test(r.resumen)), null));
    }
    if(c.id==="P15"){
      const v = await pag.evaluate(()=>{
        __alim({id:"qa-arroz", nombre:"Arroz QA, crudo", cat:"Cereales", kcal:360, prot:7, carb:79, gras:1, fib:1}); __precio("qa-arroz", 1800, 1);
        __receta("qa-r-arroz", "Arroz QA 200 g", [{alim:"qa-arroz", g:200}]);
        S.despensa = [{id:"frozen-lot-1", nombre:"Arroz QA", alim:"qa-arroz", cantidad:500, unidad:"g", vence:null, lugar:"congelador", pagado:true}];
        S.compras = {marcados:[], quitados:[]}; S.prefs.franjas = ["Almuerzo"]; S.plan = {"0|Almuerzo": {rec:"qa-r-arroz", porciones:1}};
        ir("compras"); render();
        return {listaTotal: Math.round(LISTA_ULT.total), pideArroz: !!document.querySelector('[data-marca="qa-arroz"]'), caja: Math.round(cajaSemana()),
          capacidad: typeof S.prefs.capacidadCongelador!=="undefined", granel: typeof F3!=="undefined" && typeof F3.comparaEnvases==="function"};
      });
      cs.push(chk("stock pagado no se vuelve a cobrar (lista y caja)", !v.pideArroz && v.caja===0, v));
      cs.push(chk("capacidad de congelador registrada", v.capacidad, "pendiente P2: la despensa no guarda capacidad"));
      actual.lote = v;
    }
    if(c.id==="P05"){
      const z = await pag.evaluate(()=>({}));
      await pag.setViewportSize({width: 640, height: 400});   // ≈ 1280 px de ventana al 200 % de zoom
      const v = await pag.evaluate(()=>{ ir("semana"); render(); const vis = s => { const e = document.querySelector(s); if(!e) return false; const b = e.getBoundingClientRect(); return b.width>0 && b.right <= innerWidth + 1; };
        return {hScroll: document.documentElement.scrollWidth > innerWidth + 1, armar: vis("#armar-semana"), compras: vis("#ver-compras")}; });
      cs.push(chk("a 200 % de zoom no hay scroll horizontal y las acciones críticas se ven", !v.hScroll && v.armar && v.compras, v));
    }
    previos[c.id] = r;
    if(c.id==="P03" && previos.P01){
      const a = previos.P01, b = r;
      cs.push(chk("más presupuesto no sube el gasto sin mejorar la cobertura", (b.compra||0) <= (a.compra||0)*1.10 || b.kcalDia > a.kcalDia*1.03, {P01:{compra:a.compra, kcal:a.kcalDia}, P03:{compra:b.compra, kcal:b.kcalDia}}));
    }
    if(c.id==="P02" && previos.P01){ actual.comparaP01 = {compra:[previos.P01.compra, r.compra], consumo:[previos.P01.consumo, r.consumo], kcalDia:[previos.P01.kcalDia, r.kcalDia]}; }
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
      const app = await pag.evaluate(()=>{
        S.prefs.gastos = []; const g = {fecha:hoyISO(), tienda:"QA", monto:10500, origen:"boleta", ref:"synthetic_order_1"};
        const add = typeof registraGasto==="function" ? x=>registraGasto(x) : x=>gastos().push({id:uid(), ...x});
        add(g); add(g); return {n: gastos().length, total: gastos().reduce((a,x)=>a+x.monto,0), idempotente: typeof registraGasto==="function"};
      });
      actual.app = app;
      cs.push(chk("app: registrar dos veces la misma boleta/compra descuenta una vez", app.total===10500, app));
    }
    if(c.id==="F06"){
      const lotes = c.inputs.stock.map(l=>({id:l.id, g:l.g, expires:l.expires, verified:l.verified}));
      const r = await m("cubreConLotes", lotes, c.inputs.need_g, "2027-01-04");
      actual.motor = r;
      cs.push(chk("motor: ningún lote apto (vencido / no verificado); se compran 500 g", r && !r.aptos.length && r.comprarG===500, null));
      const app = await pag.evaluate(()=>{
        __alim({id:"qa-arroz", nombre:"Arroz QA, crudo", cat:"Cereales", kcal:360, prot:7, carb:79, gras:1, fib:1}); __precio("qa-arroz", 1800, 1);
        __receta("qa-r5","Arroz QA 500 g",[{alim:"qa-arroz", g:500}]);
        S.despensa = [{id:"lot_a", nombre:"Arroz QA", alim:"qa-arroz", cantidad:1000, unidad:"g", vence:"2026-12-31"},
                      {id:"lot_b", nombre:"Arroz QA", alim:"qa-arroz", cantidad:300, unidad:"g", vence:null, verificado:false}];
        S.compras = {marcados:[], quitados:[]}; S.prefs.franjas = ["Almuerzo"]; S.plan = {"0|Almuerzo": {rec:"qa-r5", porciones:1}};
        ir("compras"); render();
        return {pide: !!document.querySelector('[data-marca="qa-arroz"]'), tengo: tengoEnCasa("qa-arroz"), caja: Math.round(cajaSemana())};
      });
      actual.app = app;
      cs.push(chk("app: con lote vencido y no verificado se compra igual (no se descuenta)", app.pide && !app.tengo.hay && app.caja > 0, app));
    }
    if(c.id==="F07"){
      const r = await m("repartePresupuesto", {inicio:c.inputs.period.start, fin:c.inputs.period.end, monto:c.inputs.budget_clp, reservaPct:c.inputs.reserve_pct});
      actual.motor = r && {reserva:r.reserva, operativo:r.operativo, dias:r.dias, suma:r.porDia.reduce((a,d)=>a+d.monto,0), semanas:r.semanas};
      cs.push(chk("motor: reserva 15.000, operativo 135.000, 31 días, suma exacta, semana 28/12 = 3 días", r && r.reserva===15000 && r.operativo===135000 && r.dias===31
        && r.porDia.reduce((a,d)=>a+d.monto,0)===135000 && r.porDia.every(d=>Number.isInteger(d.monto)) && r.semanas[0].lunes==="2026-12-28" && r.semanas[0].dias===3, null));
      const app = await pag.evaluate(()=>{ ir("presupuesto"); render(); const t = __t(document.body.innerHTML); return {mes: /Presupuesto del mes/i.test(t), txt: (t.match(/Presupuesto del mes.{0,300}/)||[""])[0]}; });
      actual.app = app;
      cs.push(chk("app: vista de presupuesto mensual por fecha civil (no mes = 4 semanas)", app.mes, app.txt.slice(0,200)));
    }
    if(["N01","N02"].includes(c.id)){
      const stubs = Array.isArray(c.inputs.adequacy_stub) ? c.inputs.adequacy_stub : [c.inputs.adequacy_stub];
      const rs = f3 ? await pag.evaluate(([i, stubs])=>stubs.map(a=>F3.estadoPlan({adecuacion:a, compra:F3.estadoCompra({maximo:100, conocido:50}), meta:i.optional_goal_units, logrado:i.candidate_units})), [c.inputs, stubs]) : null;
      actual.motor = rs;
      if(c.id==="N01") cs.push(chk("motor: 75 %, aprobado, sin «déficit», texto de suficiencia verificada", rs && rs[0].aprobado && rs[0].pct===75 && /75%/.test(rs[0].texto) && !/déficit/i.test(rs[0].texto), null));
      else cs.push(chk("motor: UNKNOWN y FAIL no se aprueban aunque precio y % coincidan", rs && rs.every(r=>!r.aprobado && /No podemos confirmar/.test(r.texto)), null));
      const app = await pag.evaluate(()=>{ const u = {...(S.prefs.ultimoPlan||{}), modo:"equilibrado", fecha:hoyISO(), costo:20000, caja:20000, compra:25000, objetivo:36000, maximo:40000, kcalDia:2000, protDia:90, metaKcal:2200, metaProt:120, compatibles:10, total:10, distintas:10};
        return __t(textoResumenPlan(u)); });
      cs.push(chk("app: el resumen real no marca «objetivo cumplido» ni aprueba sin adecuación verificada", NO_CONFIRMA.test(app) && !/objetivo cumplido/i.test(app), app.slice(0, 240)));
    }
    if(c.id==="N03"){
      const rs = f3 ? await pag.evaluate(()=>[F3.estadoBusqueda({resultado:"timeout"}), F3.estadoBusqueda({resultado:"sin_solucion", exhaustiva:true, prueba:true}),
        F3.estadoBusqueda({resultado:"error"}), F3.estadoBusqueda({resultado:"encontrado"})]) : null;
      actual.motor = rs;
      cs.push(chk("motor: timeout = no encontrado, inviable solo con prueba, error aparte, sin óptimo global", rs && rs[0].estado==="no_encontrado" && rs[1].estado==="inviable_demostrado" && rs[2].estado==="error" && !rs[3].optimoGlobal, null));
      const app = await pag.evaluate(()=>__t(textoResumenPlan({modo:"equilibrado", fecha:hoyISO(), costo:60000, caja:60000, compra:70000, objetivo:36000, maximo:40000, compatibles:10, total:10, distintas:10})));
      cs.push(chk("app: fuera del máximo se dice «no encontré … no es prueba de que no exista»", /no es prueba de que no exista/i.test(app), app.slice(0, 260)));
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
      const app = await pag.evaluate(()=>{ S.prefs.vistaCal = "mes"; guardar("prefs"); ir("semana"); render(); const t = __t(document.body.innerHTML);
        return {selectorMes: !!document.querySelector("[data-mes-cal], #mes-cal, select[data-cal-mes]"), enero: /enero\s*(de\s*)?2027/i.test(t), cuatroSemanas: (t.match(/Semana del /g)||[]).length, repite: /Repetir esta semana/.test(t)}; });
      actual.app = app;
      cs.push(chk("app: vista mensual con fechas civiles (selector de mes, enero 2027), sin repetir semanas por defecto", app.selectorMes && app.enero && !app.repite, app));
    }
    if(c.id==="C05"){
      const app = await pag.evaluate(()=>{
        const todas = S.recetas.concat(((window.__DATOS||{})["recetario.json"]||{}).recetas||[]);
        const conFoto = todas.find(r=>/fotos_propias/.test(r.img||""));
        if(!conFoto) return {conFoto:false, motivo:"sin recetas con foto propia en S.recetas ni en __DATOS"};
        const sin = {id:"qa-sin-foto", nombre:"Receta QA sin foto", porciones:1, ing:[]};
        const h1 = fotoReceta(conFoto), h2 = fotoReceta(sin);
        const nut = {kcal:100, prot:null, falta:["prot"]};
        return {conFoto: conFoto && h1.includes(conFoto.img.split("/").pop()), lazy: /loading="lazy"/.test(h1), sinFoto: !/<img/.test(h2), etiqueta: /sin foto|🍲/.test(h2),
          macroDesconocido: typeof minimo==="function" ? minimo(nut,"prot") : null};
      });
      actual.app = app;
      cs.push(chk("foto del recipe_id correcto, lazy-load, sin foto = marcador sin imagen ajena", app.conFoto && app.lazy && app.sinFoto && app.etiqueta, app));
      cs.push(chk("nutriente faltante no se muestra como 0 (≥ / sin dato)", app.macroDesconocido==="≥ ", app.macroDesconocido));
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
      cs.push(chk("plan por fecha civil persistente / migración de plantillas", await pag.evaluate(()=>typeof S.planFechas!=="undefined"), "NOT_RUN: el plan se guarda por día de semana (P1)"));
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
fs.writeFileSync(SALIDA, JSON.stringify({matriz: MATRIZ.version, html: decodeURIComponent(HTML), html_sha: HTML_SHA, base_commit: BASE_COMMIT, snapshot_id: SNAPSHOT_ID,
  reloj: RELOJ, zona: "America/Santiago", navegador: "Chromium " + nav.version?.(), resumen, casos: salida}, null, 1));
console.log(JSON.stringify(resumen));
