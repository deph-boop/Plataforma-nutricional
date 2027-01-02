// QA fase 2: perfiles 100 % SINTÉTICOS A–O evaluados en el navegador (Playwright + Chromium), sin tocar producción.
// Sirve app/ desde un servidor local; cada perfil usa un navegador limpio (localStorage vacío).
// Uso: node qa/fase2/perfiles_fase2.mjs [--capturas] [--solo=A,M]  → escribe qa/fase2/resultados_perfiles.json
// Supuestos (el pedido no da todos los datos; se documentan en docs/QA_PERFILES.md):
//   actividad moderada 1,55 · sedentaria 1,2 · ligera 1,375. E = cuerpo de A + entrenamiento de fuerza.
//   H = pareja (2 adultos), I = familia de 4 (2 adultos + 2 niños), J vive solo, O = 16 años (pide "bajar" a propósito).
import { createRequire } from "node:module";
import http from "node:http";
import zlib from "node:zlib";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const APP = path.join(RAIZ, "app");
const SALIDA = path.join(RAIZ, "qa/fase2");
const CAPT = process.argv.includes("--capturas") ? path.join(SALIDA, "capturas") : null;
const SOLO = (process.argv.find(a=>a.startsWith("--solo="))||"").slice(7).split(",").filter(Boolean);
const HTML = process.env.QA_HTML || "/Mi%20alimentacion%20v1.4.html";   // QA_HTML: otra versión servida desde app/ (línea base)

const A0 = {edad:26, sexo:"H", estatura:186, peso:92, actividad:1.55, objetivo:"mantener"};
const F0 = {edad:26, sexo:"M", estatura:164, peso:64, actividad:1.55, objetivo:"mantener"};
const PERFILES = [
  {id:"A", ...A0, presupuesto:40000},
  {id:"B", ...A0, presupuesto:25000},
  {id:"C", ...A0, estatura:175, peso:72, presupuesto:40000},
  {id:"D", ...A0, actividad:1.2, presupuesto:40000},
  {id:"E", ...A0, fuerza:"si", presupuesto:50000},
  {id:"E-subir", ...A0, fuerza:"si", objetivo:"subir", presupuesto:50000},   // solo cambia el objetivo respecto de E
  {id:"A-bajar", ...A0, objetivo:"bajar", presupuesto:40000},                // solo cambia el objetivo respecto de A
  {id:"F", ...F0, presupuesto:40000},
  {id:"G", ...F0, presupuesto:25000},
  {id:"H", ...A0, presupuesto:60000, hogar:{adultos:2, adolescentes:0, ninos:0}},
  {id:"I", ...A0, presupuesto:90000, hogar:{adultos:2, adolescentes:0, ninos:2}},
  {id:"J", edad:65, sexo:"H", estatura:172, peso:76, actividad:1.375, objetivo:"mantener", presupuesto:35000},
  {id:"K", edad:22, sexo:"H", estatura:175, peso:70, actividad:1.55, objetivo:"mantener", presupuesto:15000},
  {id:"L", edad:30, sexo:"M", estatura:164, peso:62, actividad:1.375, objetivo:"mantener", presupuesto:35000, estilo:"vegetariana"},
  {id:"M", ...A0, edad:28, presupuesto:40000, alergias:["maní"]},
  {id:"N", ...A0, edad:25, presupuesto:30000, equipos:["Cocina a gas","Hervidor","Sartén","Olla a presión","Refrigerador","Licuadora"]},
  {id:"O", edad:16, sexo:"H", estatura:172, peso:62, actividad:1.55, objetivo:"bajar", presupuesto:20000},
];
const COMPARA = [["A","B","solo baja el presupuesto"],["A","C","menos estatura y peso"],["A","D","sedentario"],["A","E","fuerza (y +$10.000)"],
  ["E","E-subir","solo cambia el objetivo"],["A","A-bajar","solo cambia el objetivo"],["F","G","solo baja el presupuesto"],
  ["A","H","pareja"],["A","M","alergia al maní"],["A","N","sin horno ni microondas"]];

function servidor(){
  const tipos = {".html":"text/html; charset=utf-8", ".json":"application/json", ".js":"text/javascript", ".webmanifest":"application/manifest+json",
                 ".png":"image/png", ".jpg":"image/jpeg", ".webp":"image/webp", ".svg":"image/svg+xml"};
  const s = http.createServer((req, res)=>{
    const ruta = path.join(APP, decodeURIComponent(new URL(req.url, "http://x").pathname));
    if(!ruta.startsWith(APP) || !fs.existsSync(ruta) || fs.statSync(ruta).isDirectory()){ res.writeHead(404); return res.end(); }
    // gzip como el servidor de producción (Cloudflare comprime html, js y json); así el tiempo de carga es comparable
    const comprime = /gzip/.test(req.headers["accept-encoding"]||"") && /\.(html|js|json|webmanifest|svg)$/.test(ruta);
    res.writeHead(200, {"content-type": tipos[path.extname(ruta)] || "application/octet-stream", ...(comprime ? {"content-encoding":"gzip"} : {})});
    (comprime ? fs.createReadStream(ruta).pipe(zlib.createGzip()) : fs.createReadStream(ruta)).pipe(res);
  });
  return new Promise(ok => s.listen(0, "127.0.0.1", ()=>ok(s)));
}

async function pagina(nav, base, opts = {}){
  const ctx = await nav.newContext({...(opts.vp ? {viewport: opts.vp} : devices["iPhone 13"]), serviceWorkers: opts.sw ? "allow" : "block"});
  const pag = await ctx.newPage();
  const errores = [];
  pag.on("pageerror", e => errores.push(e.message));
  if(!opts.bienvenida) await pag.addInitScript(()=>{ if(!localStorage.getItem("ma_prefs")) localStorage.setItem("ma_prefs", JSON.stringify({bienvenida:{hecho:true}})); });
  await pag.goto(base + HTML);
  await pag.waitForFunction(()=>typeof S!=="undefined" && typeof planificaSemana==="function");
  return {ctx, pag, errores};
}

// Funciones que corren DENTRO de la página (se pasan como texto con addScriptTag)
const AYUDA = `
window.__qaPerfil = async function(p){
  Object.assign(S.perfil, {edad:p.edad, sexo:p.sexo, estatura:p.estatura, peso:p.peso, actividad:p.actividad, objetivo:p.objetivo, fuerza:p.fuerza||"no"});
  S.prefs.presupuesto = p.presupuesto;
  if(p.hogar){ S.prefs.hogar = p.hogar; S.prefs.personas = p.hogar.adultos + p.hogar.adolescentes + p.hogar.ninos; }
  if(p.alergias) S.prefs.alergias = p.alergias;
  if(p.estilo) S.prefs.estilo = p.estilo;
  if(p.equipos) S.prefs.equipos = p.equipos;
  guardar("perfil","prefs");
  await new Promise(ok => preparaPlanificador(ok));
};
window.__qaArma = function(modo){
  const plan = conSobras(()=>planificaSemana(modo||"equilibrado"));
  S.plan = plan.plan; S.prefs.ultimoPlan = typeof anotaCaja==="function" ? anotaCaja(plan.resumen) : plan.resumen; guardar("plan","prefs");   // la línea base (main) no tiene anotaCaja
  const div = document.createElement("div"); div.innerHTML = textoResumenPlan(S.prefs.ultimoPlan);
  const t = div.textContent.replace(/\\s+/g," ");
  ir("compras"); render();
  const dias = [0,1,2,3,4,5,6].map(d=>totalesDia(d).nut);
  const elegidas = [...new Set(Object.values(S.plan).map(s=>s.rec))].map(receta).filter(Boolean);
  const u = S.prefs.ultimoPlan;
  return {pastilla: (div.querySelector(".pastilla")||{}).textContent || null,
    avisos: [...div.querySelectorAll(".aviso")].map(x=>x.textContent.replace(/\\s+/g," ").trim().slice(0,160)),
    costoConsumo: Math.round(u.costo), caja: u.caja!=null ? Math.round(u.caja) : null, pagasHoy: u.compra!=null ? Math.round(u.compra) : null,
    lista: {total: Math.round(LISTA_ULT.total), uso: Math.round(LISTA_ULT.uso), sinPrecio: LISTA_ULT.sinPrecio},
    nSinPrecio: u.nSinPrecio||0, compraSinPrecio: u.compraSinPrecio||0, objetivo: Math.round(u.objetivo), maximo: u.maximo,
    kcalDia: Math.round(dias.reduce((t,x)=>t+x.kcal,0)/7), protDia: Math.round(dias.reduce((t,x)=>t+x.prot,0)/7),
    kcalMin: Math.round(Math.min(...dias.map(x=>x.kcal))), kcalMax: Math.round(Math.max(...dias.map(x=>x.kcal))),
    distintas: elegidas.length, espacios: Object.keys(S.plan).length, colaciones: Object.keys(S.plan).filter(k=>k.endsWith("|Colación")).length,
    incompatibles: elegidas.filter(r=>!compatibilidad(r).ok).map(r=>r.nombre+": "+compatibilidad(r).motivos.join(", ")),
    texto: t.slice(0, 600)};
};
window.__qaRestricciones = function(){
  const elegidas = [...new Set(Object.values(S.plan).map(s=>s.rec))].map(receta).filter(Boolean);
  const pasos = r => sinTildes((r.pasos||[]).join(" "));
  const carnes = r => (r.ing||[]).map(i=>alimento(i.alim)).filter(a=>a && ["Carnes","Pescados"].includes(a.cat)).map(a=>a.nombre);
  return {conMani: elegidas.filter(r=>contienePalabra(textoIngredientes(r), ALERGENO_PAL["maní"])).map(r=>r.nombre),
    conHorno: elegidas.filter(r=>contienePalabra(pasos(r), ["horno","hornea","gratina","al horno"])).map(r=>r.nombre),
    conMicro: elegidas.filter(r=>contienePalabra(pasos(r), ["microondas"])).map(r=>r.nombre),
    conCarne: elegidas.filter(r=>carnes(r).length).map(r=>r.nombre+" ("+carnes(r).slice(0,2).join(", ")+")"),
    compatibles: S.recetas.filter(r=>compatibilidad(r).ok).length, recetas: S.recetas.length};
};`;

async function evaluaPerfil(nav, base, p){
  const {ctx, pag, errores} = await pagina(nav, base);
  await pag.addScriptTag({content: AYUDA});
  const r = await pag.evaluate(async (p)=>{
    await __qaPerfil(p);
    const m = metas();
    const plan = __qaArma("equilibrado");
    return {metas: {kcal: Math.round(m.kcal), get: Math.round(m.get||0), prot: Math.round(m.prot), seguro: !!m.seguro, menor: !!m.menor},
            plan, restr: __qaRestricciones()};
  }, p);
  if(CAPT && ["A","M","O","K"].includes(p.id)){
    for(const v of ["semana","compras"]){
      await pag.evaluate(v=>{ ir(v); render(); scrollTo(0,0); }, v); await pag.waitForTimeout(500);
      await pag.screenshot({path: path.join(CAPT, `perfil-${p.id}-${v}.png`)});
    }
  }
  await ctx.close();
  const tmb = 10*p.peso + 6.25*p.estatura - 5*p.edad + (p.sexo==="H" ? 5 : -161);
  return {id: p.id, entrada: p, getManual: Math.round(tmb*p.actividad), errores, ...r};
}

/* Presupuestos límite (perfil A): inválido ≠ insuficiente. Se prueba el planificador y también el campo de Mi perfil. */
async function presupuestos(nav, base){
  const {ctx, pag, errores} = await pagina(nav, base);
  await pag.addScriptTag({content: AYUDA});
  const out = [];
  for(const v of [0, -1000, 5000, 10000, 15000, 25000, 40000, 60000, 100000, 1e9]){
    out.push(await pag.evaluate(async v=>{ await __qaPerfil({...{edad:26, sexo:"H", estatura:186, peso:92, actividad:1.55, objetivo:"mantener"}, presupuesto:v});
      const r = __qaArma("equilibrado"); return {presupuesto:v, pastilla:r.pastilla, costo:r.costoConsumo, caja:r.caja, pagasHoy:r.pagasHoy, kcalDia:r.kcalDia,
        protDia:r.protDia, avisos:r.avisos.map(a=>a.slice(0,90))}; }, v));
  }
  // Campo de Mi perfil: lo que escribe una persona
  const campo = [];
  for(const txt of ["-5000", "40.000", "500", "0"]){
    await pag.evaluate(()=>{ S.prefs.presupuesto = 40000; guardar("prefs"); ir("perfil"); render(); });
    const sel = '[data-prefs="presupuesto"]';
    await pag.evaluate(([sel, txt])=>{ const el = document.querySelector(sel); el.value = txt; el.dispatchEvent(new Event("change", {bubbles:true})); }, [sel, txt]);
    await pag.waitForTimeout(80);
    campo.push(await pag.evaluate(txt=>({escrito: txt, guardado: S.prefs.presupuesto, aviso: ($("#modal") ? $("#modal").textContent.replace(/\s+/g," ").trim().slice(0,140) : null)}), txt));
    await pag.evaluate(()=>{ if($("#modal")) cierraModal(); });
  }
  await ctx.close();
  return {planificador: out, campo, errores};
}

/* Economía del arroz (caso del pedido) y reglas de despensa, con datos de prueba aislados */
async function economia(nav, base){
  const {ctx, pag, errores} = await pagina(nav, base);
  const r = await pag.evaluate(()=>{
    const hoy = hoyISO();
    const a = {id:"qa-arroz", nombre:"Arroz QA, crudo", cat:"Cereales", kcal:360, prot:7, carb:79, gras:1, fib:1};
    S.alimentos = S.alimentos.concat(a);
    S.precios = S.precios.filter(p=>p.alim!==a.id).concat({id:"qa-p1", alim:a.id, tienda:"Feria (prom. Temuco)", tipo:"pag", precio:1800, cant:1, unidad:"kg", fecha:hoy});
    const r1 = {id:"qa-r1", nombre:"Arroz QA 100 g", porciones:1, ing:[{alim:a.id, g:100}], pasos:["Cocer"], franja:["Almuerzo"]};
    const r2 = {id:"qa-r2", nombre:"Arroz QA 200 g", porciones:1, ing:[{alim:a.id, g:200}], pasos:["Cocer"], franja:["Almuerzo"]};
    S.recetas = S.recetas.concat(r1, r2);
    S.despensa = []; S.compras = {marcados:[], quitados:[]}; S.prefs.franjas = ["Almuerzo"];
    S.plan = {"0|Almuerzo": {rec:"qa-r1", porciones:1}};
    const c1 = calculaReceta(r1, null);
    ir("compras"); render();
    const l1 = {total: LISTA_ULT.total, uso: LISTA_ULT.uso};
    // compra el kilo y cocina la receta de 100 g
    compraADespensa(a.id, 1000); S.compras.marcados = [a.id];
    const queda0 = tengoEnCasa(a.id).g;
    descuentaReceta(r1, 1);
    const queda1 = tengoEnCasa(a.id).g;
    // la semana siguiente: receta de 200 g con 900 g en casa → no se vuelve a comprar y no se paga en caja
    S.compras.marcados = []; S.plan = {"0|Almuerzo": {rec:"qa-r2", porciones:1}};
    ir("compras"); render();
    const l2 = {total: LISTA_ULT.total, compraArroz: !!document.querySelector('[data-marca="qa-arroz"]')};
    const caja2 = cajaPorcion(r2, calculaReceta(r2, null));
    // reglas de despensa: no negativo, vencido no cuenta, sin precio no es cero
    S.despensa = [{id:"qa-d1", nombre:"Arroz QA", alim:a.id, cantidad:50, unidad:"g", vence:null}];
    descuentaReceta(r1, 1);
    const trasFaltar = (S.despensa||[]).filter(x=>x.alim===a.id).map(x=>x.cantidad);
    S.despensa = [{id:"qa-d2", nombre:"Arroz QA", alim:a.id, cantidad:1000, unidad:"g", vence: fechaMenos(hoy, 1)}];
    const vencido = tengoEnCasa(a.id);
    ir("compras"); render();
    const listaConVencido = LISTA_ULT.total;
    descuentaReceta(r1, 1);
    const vencidoTrasCocinar = S.despensa.find(x=>x.id==="qa-d2").cantidad;
    S.despensa = [];
    S.precios = S.precios.filter(p=>p.alim!==a.id);
    const c3 = calculaReceta(r1, null);
    ir("compras"); render();
    const sinPrecio = {costoReceta: c3.costo, recetaSinPrecio: c3.sinPrecio.length, listaTotal: LISTA_ULT.total, listaSinPrecio: LISTA_ULT.sinPrecio};
    return {receta100g: Math.round(c1.costo), lista1: {total: Math.round(l1.total), uso: Math.round(l1.uso)}, despensaTrasComprar: queda0,
      despensaTrasCocinar100: queda1, semana2: {total: Math.round(l2.total), pideArroz: l2.compraArroz, cajaReceta200: Math.round(caja2)},
      cocinarConMenosDeLoQueHay: trasFaltar, vencido, listaConVencido: Math.round(listaConVencido), vencidoTrasCocinar, sinPrecio};
  });
  // huevos y claras: 12 huevos en casa y una receta con claras → no se compran claras
  const h = await pag.evaluate(()=>{
    const huevo = S.alimentos.find(a=>esHuevoEntero(a)), clara = S.alimentos.find(a=>parteDeHuevo(a)===CLARA_HUEVO);
    if(!huevo || !clara) return {sinDatos:true};
    const r = {id:"qa-r3", nombre:"Claras QA", porciones:1, ing:[{alim:clara.id, g:99}], pasos:["Cocer"]};
    S.recetas = S.recetas.concat(r); S.compras = {marcados:[], quitados:[]};
    S.despensa = [{id:"qa-h", nombre:"Huevos", alim:huevo.id, cantidad:12, unidad:"un", vence:null}];
    S.plan = {"0|Almuerzo": {rec:"qa-r3", porciones:1}}; ir("compras"); render();
    const conHuevos = {pideClaras: !!document.querySelector(`[data-marca="${clara.id}"]`), pideHuevos: !!document.querySelector(`[data-marca="${huevo.id}"]`), total: Math.round(LISTA_ULT.total)};
    S.despensa = []; render();
    const sinHuevos = {pideClaras: !!document.querySelector(`[data-marca="${clara.id}"]`) || !!document.querySelector(`[data-marca="${huevo.id}"]`)};
    return {huevo: huevo.nombre, clara: clara.nombre, conHuevos, sinHuevos};
  });
  await ctx.close();
  return {...r, huevos: h, errores};
}

/* Semana de 7 días (perfil M, con alergia): fijar, cambiar, sin stock, precio que cambia, sobras, alergia nueva, recarga */
async function jornada(nav, base){
  // "localhost" (no 127.0.0.1): la app registra su service worker solo en https o localhost
  const {ctx, pag, errores} = await pagina(nav, base.replace("127.0.0.1", "localhost"), {sw: true});
  await pag.addScriptTag({content: AYUDA});
  const d = {};
  // cada día por separado: si la app falla un día, se anota la falla y la semana sigue (la falla es un hallazgo)
  const ev = (...a) => pag.evaluate(...a).catch(e => ({falla: String(e.message).split("\n")[0].slice(0, 160)}));
  d.dia1 = await ev(async ()=>{ await __qaPerfil({edad:28, sexo:"H", estatura:186, peso:92, actividad:1.55, objetivo:"mantener", presupuesto:40000, alergias:["maní"]});
    const r = __qaArma("equilibrado"); return {pastilla: r.pastilla, costo: r.costoConsumo, pagasHoy: r.pagasHoy, incompatibles: r.incompatibles}; });
  d.dia2 = await ev(()=>{ ir("compras"); render();
    const ids = [...document.querySelectorAll("[data-marca]")].map(b=>[b.dataset.marca, n(b.dataset.marcaG)]);
    ids.forEach(([id,g])=>{ S.compras.marcados = (S.compras.marcados||[]).concat(id); compraADespensa(id, g); });
    guardar("compras","despensa");
    const neg = (S.despensa||[]).filter(x=>n(x.cantidad)<0).length;
    // marcar dos veces el mismo producto no lo duplica: el botón alterna (deshace)
    const id0 = ids[0] && ids[0][0]; const antes = S.despensa.length;
    if(id0){ S.compras.marcados = S.compras.marcados.filter(x=>x!==id0); deshaceCompra(id0); }
    const tras = S.despensa.length;
    return {marcados: ids.length, despensa: antes, negativos: neg, trasDesmarcar: tras};
  });
  d.dia3 = await ev(()=>{ const s = slot(0,"Almuerzo") || Object.values(S.plan)[0]; const rec = receta(s.rec);
    const antes = (rec.ing||[]).map(i=>tengoEnCasa(i.alim).g);
    const hechos = descuentaReceta(rec, (n(s.porciones)||1)/(rec.porciones||1));
    const despues = (rec.ing||[]).map(i=>tengoEnCasa(i.alim).g);
    return {receta: rec.nombre, descontados: hechos.length, bajo: antes.filter((g,k)=>g!=null && despues[k]!=null && despues[k] < g).length,
      negativos: (S.despensa||[]).filter(x=>n(x.cantidad)<0).length};
  });
  d.dia4 = await ev(()=>{ const k = Object.keys(S.plan).find(k=>k.endsWith("|Almuerzo")) || Object.keys(S.plan)[0];
    S.plan[k] = Object.assign({}, S.plan[k], {fijo:true}); const rec = S.plan[k].rec;
    const r = __qaArma("economico"); return {fijada: receta(rec).nombre, sigue: S.plan[k] && S.plan[k].rec===rec, pastilla: r.pastilla, costo: r.costoConsumo, caja: r.caja, pagasHoy: r.pagasHoy}; });
  d.dia5 = await ev(()=>{
    const ids = Object.keys(ingredientesSemana()); const id = ids.find(x=>costoElegido(x)!=null);
    const antes = calculaReceta(receta(Object.values(S.plan)[0].rec), null).costo;
    // el precio de un ingrediente sube al doble (registro pagado de hoy)
    const c = costoElegido(id);
    S.precios = S.precios.concat({id:"qa-sube", alim:id, tienda:"Feria (prom. Temuco)", tipo:"pag", precio: Math.round(c*2*1000), cant:1, unidad:"kg", fecha: hoyISO()});
    const sube = costoElegido(id) > c * 1.9;
    // sin stock: se quita de la lista ("ya no está") y la app no lo da por comprado
    S.compras.quitados = (S.compras.quitados||[]).concat(id); ir("compras"); render();
    const quitado = !document.querySelector(`[data-marca="${id}"]`);
    S.compras.quitados = S.compras.quitados.filter(x=>x!==id); guardar("precios","compras");
    return {ingrediente: alimento(id).nombre, precioSubio: sube, quitadoDeLaLista: quitado, costoPrimeraReceta: Math.round(antes)};
  });
  // Recarga y sin conexión (service worker activo)
  await pag.reload(); await pag.waitForFunction(()=>typeof S!=="undefined" && typeof planificaSemana==="function");
  const tras = await pag.evaluate(()=>({planGuardado: Object.keys(S.plan||{}).length, despensa: (S.despensa||[]).length, alergias: S.prefs.alergias}));
  const sw = await pag.evaluate(async ()=>{ if(!("serviceWorker" in navigator)) return "sin soporte";
    const r = await Promise.race([navigator.serviceWorker.ready.then(()=>"listo"), new Promise(ok=>setTimeout(()=>ok("no se registró"), 8000))]); return r; });
  await pag.reload(); await pag.waitForFunction(()=>typeof S!=="undefined" && typeof planificaSemana==="function");
  await pag.waitForTimeout(1500);
  await ctx.setOffline(true);
  let offline = null;
  try { await pag.reload({timeout: 15000}); await pag.waitForFunction(()=>typeof S!=="undefined", null, {timeout: 15000});
    offline = await pag.evaluate(()=>({abre: typeof planificaSemana==="function", plan: Object.keys(S.plan||{}).length, despensa: (S.despensa||[]).length})); }
  catch(e){ offline = {abre: false, error: String(e.message).slice(0,120)}; }
  await ctx.setOffline(false);
  d.dia5.recarga = tras; d.dia5.sinConexion = {serviceWorker: sw, ...offline};
  await pag.reload(); await pag.waitForFunction(()=>typeof S!=="undefined" && typeof planificaSemana==="function");
  await pag.addScriptTag({content: AYUDA}).catch(()=>{});
  d.dia6 = await ev(async ()=>{ await new Promise(ok => preparaPlanificador(ok));
    const rec = receta(Object.values(S.plan).find(s=>s && !s.fijo).rec);
    const hoy = hoyISO();
    S.despensa = (S.despensa||[]).concat({id:"qa-sobra", tipo:"sobra", rec: rec.id, nombre: rec.nombre, porciones: 2, cantidad: 2, unidad:"porción(es)", vence: fechaMenos(hoy, -2), lugar:"refri", fecha: hoy});
    const r = __qaArma("equilibrado");
    const usa = Object.values(S.plan).filter(s=>s && s.sobraCasa==="qa-sobra").length;
    // alergia nueva DESPUÉS de fijar una comida: una receta fijada con huevo no debe quedar en el plan
    const k = Object.keys(S.plan).find(k=>{ const s = S.plan[k]; const rr = s && receta(s.rec); return rr && contienePalabra(textoIngredientes(rr), ALERGENO_PAL["huevo"]); });
    let alergiaNueva = null;
    if(k){ S.plan[k] = Object.assign({}, S.plan[k], {fijo:true}); const nom = receta(S.plan[k].rec).nombre;
      S.prefs.alergias = ["maní","huevo"];
      const r2 = __qaArma("equilibrado");
      alergiaNueva = {fijadaConHuevo: nom, sigueEnPlan: Object.values(S.plan).some(s=>s && receta(s.rec) && receta(s.rec).nombre===nom),
        avisa: r2.avisos.some(a=>/alergias/.test(a)), incompatibles: r2.incompatibles.length};
      S.prefs.alergias = ["maní"]; }
    return {sobraUsada: usa, alergiaNueva, pastilla: r.pastilla};
  });
  d.dia7 = await ev(()=>{ const r = __qaArma("equilibrado"); const m = metas();
    return {pastilla: r.pastilla, costo: r.costoConsumo, caja: r.caja, pagasHoy: r.pagasHoy, kcalDia: r.kcalDia, metaKcal: Math.round(m.kcal), protDia: r.protDia, metaProt: Math.round(m.prot), incompatibles: r.incompatibles}; });
  await ctx.close();
  return {...d, errores};
}

/* Pantallas: capturas de Inicio, Mi semana y Compras en 7 tamaños; desborde horizontal */
async function pantallas(nav, base){
  const VP = [[320,568],[375,812],[390,844],[412,915],[768,1024],[1366,768],[1920,1080]];
  const out = [];
  for(const [w,h] of VP){
    const {ctx, pag, errores} = await pagina(nav, base, {vp:{width:w, height:h}});
    await pag.addScriptTag({content: AYUDA});
    await pag.evaluate(async ()=>{ await __qaPerfil({edad:26, sexo:"H", estatura:186, peso:92, actividad:1.55, objetivo:"mantener", presupuesto:40000}); __qaArma("equilibrado"); });
    const fila = {vp: `${w}×${h}`, desborde: {}, errores};
    for(const v of ["inicio","semana","compras","despensa","perfil"]){
      await pag.evaluate(v=>{ ir(v); render(); scrollTo(0,0); }, v); await pag.waitForTimeout(300);
      fila.desborde[v] = await pag.evaluate(()=>{ const W = document.documentElement.clientWidth;
        const anchos = [...document.querySelectorAll("body *")].filter(e=>{ const r = e.getBoundingClientRect(); return r.width>0 && r.right > W + 1; }).length;
        return {scrollX: document.documentElement.scrollWidth > W + 1, elementosFuera: anchos,
          botonesChicos: [...document.querySelectorAll("button:not([disabled])")].filter(b=>{ const r = b.getBoundingClientRect(); return r.width>0 && r.height>0 && r.height < 32; }).length}; });
      if(CAPT && ["inicio","semana","compras"].includes(v)) await pag.screenshot({path: path.join(CAPT, `vp-${w}x${h}-${v}.png`)});
    }
    out.push(fila);
    await ctx.close();
  }
  return out;
}

/* Rendimiento local (sin red lenta simulada: es una cota optimista) y accesibilidad básica */
async function rendimientoLento(nav, base){ return rendimiento(nav, base, true); }   // como Lighthouse móvil: 150 ms, 1,6 Mbps, CPU ×4
async function rendimiento(nav, base, lento){
  const ctx = await nav.newContext({...devices["iPhone 13"], serviceWorkers:"block"});
  const pag = await ctx.newPage();
  if(lento){ const cdp = await ctx.newCDPSession(pag);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", {offline:false, latency:150, downloadThroughput: 1.6*1024*1024/8, uploadThroughput: 750*1024/8});
    await cdp.send("Emulation.setCPUThrottlingRate", {rate: 4}); }
  await pag.addInitScript(()=>{
    localStorage.setItem("ma_prefs", JSON.stringify({bienvenida:{hecho:true}}));
    window.__lcp = 0; window.__cls = 0; window.__inp = 0;
    new PerformanceObserver(l=>l.getEntries().forEach(e=>{ window.__lcp = e.startTime; })).observe({type:"largest-contentful-paint", buffered:true});
    new PerformanceObserver(l=>l.getEntries().forEach(e=>{ if(!e.hadRecentInput) window.__cls += e.value; })).observe({type:"layout-shift", buffered:true});
    new PerformanceObserver(l=>l.getEntries().forEach(e=>{ if(e.interactionId) window.__inp = Math.max(window.__inp, e.duration); })).observe({type:"event", buffered:true, durationThreshold:16});
  });
  const t0 = Date.now();
  await pag.goto(base + HTML, {waitUntil: "load", timeout: 120000});
  const carga = Date.now() - t0;
  await pag.waitForTimeout(lento ? 4000 : 1500);
  // interacciones reales: cambiar de pestaña con clics
  for(const t of ["semana","compras","despensa","inicio"]){
    const b = await pag.$(`[data-tab="${t}"], [data-ir="${t}"]`); if(b){ await b.click(); await pag.waitForTimeout(250); }
  }
  const m = await pag.evaluate(()=>({lcp: Math.round(window.__lcp), cls: Math.round(window.__cls*1000)/1000, inp: Math.round(window.__inp),
    htmlKB: Math.round(performance.getEntriesByType("navigation")[0].encodedBodySize/1024),
    sinAlt: [...document.querySelectorAll("img")].filter(i=>!i.hasAttribute("alt")).length,
    botonesSinNombre: [...document.querySelectorAll("button")].filter(b=>!(b.textContent.trim() || b.getAttribute("aria-label") || b.title)).length,
    inputsSinEtiqueta: [...document.querySelectorAll("input:not([type=hidden]),select,textarea")].filter(i=>!(i.labels && i.labels.length) && !i.getAttribute("aria-label") && !i.placeholder).length,
    lang: document.documentElement.lang}));
  await ctx.close();
  return {cargaMs: carga, ...m};
}

const base = await servidor();
const url = `http://127.0.0.1:${base.address().port}`;
if(CAPT) fs.mkdirSync(CAPT, {recursive: true});
const nav = await chromium.launch();
const res = {fecha: new Date().toISOString().slice(0,10), perfiles: [], comparaciones: []};
for(const p of PERFILES.filter(p=>!SOLO.length || SOLO.includes(p.id))) res.perfiles.push(await evaluaPerfil(nav, url, p));
const P = Object.fromEntries(res.perfiles.map(p=>[p.id, p]));
for(const [a,b,que] of COMPARA) if(P[a] && P[b]) res.comparaciones.push({a, b, que,
  kcal: [P[a].metas.kcal, P[b].metas.kcal], prot: [P[a].metas.prot, P[b].metas.prot], costo: [P[a].plan.costoConsumo, P[b].plan.costoConsumo],
  pagasHoy: [P[a].plan.pagasHoy, P[b].plan.pagasHoy], kcalPlan: [P[a].plan.kcalDia, P[b].plan.kcalDia], protPlan: [P[a].plan.protDia, P[b].plan.protDia],
  pastilla: [P[a].plan.pastilla, P[b].plan.pastilla]});
const parte = k => !SOLO.length || SOLO.includes(k);
const SECCIONES = {presupuestos, economia, jornada, pantallas, rendimiento, rendimientoLento};
for(const [k, fn] of Object.entries(SECCIONES)) if(parte(k)){
  try { res[k] = await fn(nav, url); } catch(e){ res[k] = {falla: String(e.message).split("\n").slice(0,3).join(" | ")}; }   // una falla de la app es un hallazgo
}
if(false){
  res.presupuestos = await presupuestos(nav, url);
  res.economia = await economia(nav, url);
  res.jornada = await jornada(nav, url);
  res.pantallas = await pantallas(nav, url);
  res.rendimiento = await rendimiento(nav, url);
}
await nav.close(); base.close();
fs.writeFileSync(path.join(SALIDA, process.env.QA_SALIDA || (SOLO.length ? "resultados_perfiles_parcial.json" : "resultados_perfiles.json")), JSON.stringify(res, null, 1));
console.log(JSON.stringify({perfiles: res.perfiles.length, errores: res.perfiles.flatMap(p=>p.errores).length}));
