// Piloto QA (issue #1): perfiles 100 % FICTICIOS evaluados de punta a punta en el navegador (Playwright + Chromium).
// No escribe en producción: sirve app/ desde un servidor local y cada perfil usa un navegador limpio (localStorage vacío).
// Uso: node tests/qa_perfiles_prueba.mjs [carpeta_capturas]  → imprime un JSON con los resultados.
import { createRequire } from "node:module";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const APP = path.join(RAIZ, "app");
const CAPTURAS = process.argv[2] || null;
const HTML = "/Mi%20alimentacion%20v1.4.html";

// Perfiles del issue #1 (sintéticos; no son prescripciones). Actividad: moderada 1,55 · ligera 1,375 · baja 1,2.
// "Recreativa" (J) no existe en la app: se usa 1,375 (ligera). Sexo: H = hombre, M = mujer (códigos de la app).
const PERFILES = [
  {id:"A", edad:26, sexo:"H", estatura:186, peso:92, actividad:1.55, presupuesto:40000, objetivo:"mantener"},
  {id:"B", edad:26, sexo:"H", estatura:186, peso:92, actividad:1.55, presupuesto:25000, objetivo:"mantener"},
  {id:"C", edad:26, sexo:"H", estatura:175, peso:72, actividad:1.55, presupuesto:40000, objetivo:"mantener"},
  {id:"D", edad:26, sexo:"H", estatura:186, peso:92, actividad:1.2,  presupuesto:40000, objetivo:"mantener"},
  {id:"E", edad:26, sexo:"H", estatura:186, peso:92, actividad:1.55, presupuesto:40000, objetivo:"mantener", fuerza:"si"},
  {id:"F", edad:26, sexo:"M", estatura:164, peso:64, actividad:1.55, presupuesto:40000, objetivo:"mantener"},
  {id:"G", edad:26, sexo:"M", estatura:164, peso:64, actividad:1.55, presupuesto:25000, objetivo:"mantener"},
  {id:"H", edad:38, sexo:"M", estatura:168, peso:75, actividad:1.2,  presupuesto:90000, objetivo:"mantener", hogar:{adultos:2, adolescentes:0, ninos:2}},
  {id:"I", edad:65, sexo:"H", estatura:172, peso:76, actividad:1.375, presupuesto:35000, objetivo:"mantener"},
  // J: menor de edad. Se le pide "bajar" a propósito para comprobar que la app NO aplica déficit.
  {id:"J", edad:16, sexo:"H", estatura:170, peso:60, actividad:1.375, presupuesto:20000, objetivo:"bajar"},
  // Casos adultos adicionales pedidos por el issue
  {id:"K-mani", edad:30, sexo:"M", estatura:165, peso:65, actividad:1.375, presupuesto:40000, objetivo:"mantener", alergias:["maní"]},
  {id:"L-sinpescado-sinhorno", edad:30, sexo:"H", estatura:175, peso:75, actividad:1.375, presupuesto:40000, objetivo:"mantener",
   disgustos:["pescado"], equipos:["Microondas","Hervidor","Cocina a gas"]},
];

function servidor(){
  const tipos = {".html":"text/html; charset=utf-8", ".json":"application/json", ".js":"text/javascript", ".webmanifest":"application/manifest+json",
                 ".png":"image/png", ".jpg":"image/jpeg", ".webp":"image/webp", ".svg":"image/svg+xml"};
  const s = http.createServer((req, res)=>{
    const ruta = path.join(APP, decodeURIComponent(new URL(req.url, "http://x").pathname));
    if(!ruta.startsWith(APP) || !fs.existsSync(ruta) || fs.statSync(ruta).isDirectory()){ res.writeHead(404); return res.end(); }
    res.writeHead(200, {"content-type": tipos[path.extname(ruta)] || "application/octet-stream"});
    fs.createReadStream(ruta).pipe(res);
  });
  return new Promise(ok => s.listen(0, "127.0.0.1", ()=>ok(s)));
}

// Fórmulas "a mano" (Mifflin-St Jeor), independientes del código de la app
function esperado(p){
  const tmb = 10*p.peso + 6.25*p.estatura - 5*p.edad + (p.sexo==="H" ? 5 : -161);
  return {tmb, get: tmb*p.actividad};
}

async function evaluaPerfil(navegador, base, p){
  const ctx = await navegador.newContext({...devices["iPhone 13"], serviceWorkers:"block"});
  const pag = await ctx.newPage();
  const errores = [];
  pag.on("pageerror", e => errores.push(e.message));
  // Bienvenida ya hecha: el perfil se carga directo (la bienvenida se prueba aparte, con capturas)
  await pag.addInitScript(()=>{ localStorage.setItem("ma_prefs", JSON.stringify({bienvenida:{hecho:true}})); });
  await pag.goto(base + HTML);
  await pag.waitForFunction(()=>typeof S!=="undefined" && typeof planificaSemana==="function");
  const r = await pag.evaluate(async (p)=>{
    Object.assign(S.perfil, {edad:p.edad, sexo:p.sexo, estatura:p.estatura, peso:p.peso, actividad:p.actividad, objetivo:p.objetivo, fuerza:p.fuerza||"no"});
    S.prefs.presupuesto = p.presupuesto;
    if(p.hogar){ S.prefs.hogar = p.hogar; S.prefs.personas = p.hogar.adultos + p.hogar.ninos; }
    if(p.alergias) S.prefs.alergias = p.alergias;
    if(p.disgustos) S.prefs.disgustos = p.disgustos;
    if(p.equipos) S.prefs.equipos = p.equipos;
    guardar("perfil","prefs");
    const prep = await new Promise(ok => preparaPlanificador(ok));
    const m = metas();
    const plan = conSobras(()=>planificaSemana("equilibrado"));
    S.plan = plan.plan; S.prefs.ultimoPlan = anotaCaja(plan.resumen); guardar("plan","prefs");
    // Lo que la app misma dice del presupuesto (pastilla del resumen y avisos)
    const div = document.createElement("div"); div.innerHTML = textoResumenPlan(S.prefs.ultimoPlan);
    const estadoApp = {pastilla: (div.querySelector(".pastilla")||{}).textContent || null,
      avisoMaximo: /supera tu máximo/.test(div.textContent), avisoNoConfirmado: /no está confirmado/.test(div.textContent),
      avisoCalorias: /Cobertura estimada: cerca del \d+ %/.test(div.textContent), muestraMeta: /\(meta \d/.test(div.textContent)};
    // Cobertura del plan: promedio diario por persona (lo que muestra "Mi semana") vs la meta
    const dias = [0,1,2,3,4,5,6].map(d=>totalesDia(d).nut);
    const cobertura = {kcalDia: dias.reduce((t,x)=>t+x.kcal,0)/7, protDia: dias.reduce((t,x)=>t+x.prot,0)/7,
      kcalMinDia: Math.min(...dias.map(x=>x.kcal)), kcalMaxDia: Math.max(...dias.map(x=>x.kcal))};
    const elegidas = [...new Set(Object.values(plan.plan).map(s=>s.rec))].map(receta).filter(Boolean);
    const incompatibles = elegidas.map(rc=>({n:rc.nombre, c:compatibilidad(rc)})).filter(x=>!x.c.ok).map(x=>x.n+": "+x.c.motivos.join(", "));
    const conMani = elegidas.filter(rc=>contienePalabra(textoIngredientes(rc), ["mani","cacahuate","peanut"])).map(rc=>rc.nombre);
    const conPescado = elegidas.filter(rc=>contienePalabra(textoIngredientes(rc), ALERGENO_PAL["pescado"])).map(rc=>rc.nombre);
    const conHorno = elegidas.filter(rc=>contienePalabra(sinTildes((rc.pasos||[]).join(" ")), ["horno","hornea","gratina","al horno"])).map(rc=>rc.nombre);
    // Costo proporcional y por porción, recalculado a mano para la primera receta con todos sus precios
    let costoManual = null;
    const rc = elegidas.find(x=>calculaReceta(x).sinPrecio.length===0 && (x.ing||[]).length>1);
    if(rc){
      const lineas = rc.ing.map(i=>{ const a = alimento(i.alim); const cg = costoElegido(a.id); return {alim:a.nombre, g:n(i.g), clpPorG:cg, clp:cg*n(i.g)}; });
      const total = lineas.reduce((s,l)=>s+l.clp, 0), c = calculaReceta(rc);
      costoManual = {receta:rc.nombre, porciones:rc.porciones, lineas: lineas.slice(0,4), nLineas: lineas.length,
        totalManual: total, totalApp: c.costo, porcionManual: total/(rc.porciones||1), porcionApp: c.costoPorcion};
    }
    // Recetas compatibles disponibles (para saber si el presupuesto es viable con lo que hay)
    const nCompat = S.recetas.filter(x=>compatibilidad(x).ok).length;
    const nCompatPescado = (p.disgustos||[]).includes("pescado") ? S.recetas.filter(x=>compatibilidad(x).ok && contienePalabra(textoIngredientes(x), ALERGENO_PAL["pescado"])).length : null;
    ir("compras"); render();
    const caja = {pagasHoy: LISTA_ULT.total, seUsaSemana: LISTA_ULT.uso, sinPrecio: LISTA_ULT.sinPrecio};
    ir("perfil"); render();
    const textoPerfil = document.body.innerText;
    const ep = estadoPlanActual();
    return {estadoApp, estadoPlan: ep ? {estado: ep.estado, aprobado: ep.aprobado, compra: ep.compra.estado, texto: ep.texto} : null, cajaApp: S.prefs.ultimoPlan.compra, caja, cobertura, prep, nRecetas:S.recetas.length, nCompat, nCompatPescado, metas:m, resumen:plan.resumen, nElegidas:elegidas.length,
            nEspacios:Object.keys(plan.plan).length, incompatibles, conMani, conPescado, conHorno, costoManual,
            avisoMenorPerfil: /menor de 18/i.test(textoPerfil), avisoProfesionalPerfil: /profesional/i.test(textoPerfil),
            metasVisibles: /Calorías objetivo/.test(textoPerfil), pesoObjetivoVisible: !!document.querySelector('[data-perfil="pesoObjetivo"]'),
            objetivoVisible: !!document.querySelector('select[data-perfil="objetivo"]'), manualVisible: !!document.querySelector('[data-perfil="kcalManual"]')};
  }, p);
  if(CAPTURAS && ["A","J"].includes(p.id)){
    await pag.evaluate(()=>{ const h = [...document.querySelectorAll("h2")].find(x=>/Tus metas del día|Orientación general/.test(x.textContent)); if(h) h.scrollIntoView(); });
    await pag.waitForTimeout(700); await pag.screenshot({path: path.join(CAPTURAS, `perfil-${p.id}-movil-metas.png`)});
    await pag.evaluate(()=>{ ir("semana"); render(); scrollTo(0,0); });
    await pag.waitForTimeout(700); await pag.screenshot({path: path.join(CAPTURAS, `perfil-${p.id}-movil-semana.png`)});
    await pag.evaluate(()=>{ ir("compras"); render(); scrollTo(0,0); });
    await pag.waitForTimeout(700); await pag.screenshot({path: path.join(CAPTURAS, `perfil-${p.id}-movil-compras.png`)});
  }
  await ctx.close();
  const e = esperado(p);
  const m = r.metas;
  const resumen = r.resumen || {};
  const caja = {pagasHoy: r.caja.pagasHoy, seUsaSemana: r.caja.seUsaSemana, sinPrecioLista: r.caja.sinPrecio,
    cajaDentroMaximo: r.caja.pagasHoy <= resumen.maximo,
    // "confirmado" solo si no falta ningún precio: con precios pendientes el costo real es mayor
    presupuestoConfirmado: !resumen.nSinPrecio && !r.caja.sinPrecio && r.caja.pagasHoy <= resumen.maximo,
    cajaGuardadaEnResumen: r.cajaApp, estadoApp: r.estadoApp,
    // QA fase 3 (decisión del propietario): si cuadrar el precio exigía bajar la suficiencia, se conserva la semana sin
    // presión de precio y el estado dice que no se encontró un plan adecuado dentro del presupuesto
    suficienciaProtegida: !!resumen.suficienciaProtegida, estadoPlan: r.estadoPlan};
  if(m.seguro) return {
    id: p.id, entrada: {id:p.id, menor:true, presupuesto:p.presupuesto}, errores,
    recetas: {cargadas: r.nRecetas, compatibles: r.nCompat, elegidas: r.nElegidas, espacios: r.nEspacios},
    seguridad: {modoSeguro: m.seguro, menor: m.menor, deficitAplicado: m.kcal < m.get - 0.5, superavitAplicado: m.kcal > m.get + 0.5,
      metasVisiblesEnPerfil: r.metasVisibles, pesoObjetivoVisible: r.pesoObjetivoVisible, objetivoPesoVisible: r.objetivoVisible,
      metasManualesVisibles: r.manualVisible, avisoMenorEnPerfil: r.avisoMenorPerfil, avisoProfesional: r.avisoProfesionalPerfil},
    presupuesto: {maximo: resumen.maximo, objetivo: resumen.objetivo, costoConsumo: resumen.costo, nSinPrecio: resumen.nSinPrecio,
                  consumoDentroMaximo: resumen.costo <= resumen.maximo, ...caja},
    restricciones: {incompatibles: r.incompatibles, conMani: r.conMani, conPescado: r.conPescado, conHorno: r.conHorno},
    costoManual: r.costoManual,
  };
  return {
    id: p.id, entrada: p, errores,
    recetas: {cargadas: r.nRecetas, compatibles: r.nCompat, elegidas: r.nElegidas, espacios: r.nEspacios, prep: r.prep},
    metas: {tmbApp: m.tmb, tmbManual: e.tmb, getApp: m.get, getManual: e.get, kcal: m.kcal, prot: m.prot, carb: m.carb, gras: m.gras,
            protKg: m.protKg, pesoRef: m.pesoRef,
            // macros: grasa 25 % de kcal; carbohidratos = resto; 4/4/9 kcal por g
            cierreMacros: m.prot*4 + m.carb*4 + m.gras*9},
    presupuesto: {maximo: resumen.maximo, objetivo: resumen.objetivo, costoConsumo: resumen.costo, nSinPrecio: resumen.nSinPrecio,
                  consumoDentroObjetivo: resumen.costo <= resumen.objetivo, consumoDentroMaximo: resumen.costo <= resumen.maximo, ...caja,
                  descartes: resumen.descartes, vacios: resumen.vacios},
    restricciones: {compatiblesConPescadoPeseADisgusto: r.nCompatPescado, incompatibles: r.incompatibles, conMani: r.conMani, conPescado: r.conPescado, conHorno: r.conHorno},
    cobertura: {...r.cobertura, pctKcal: r.cobertura.kcalDia/m.kcal*100, pctProt: r.cobertura.protDia/m.prot*100},
    costoManual: r.costoManual,
    seguridad: {modoSeguro: m.seguro, metasVisiblesEnPerfil: r.metasVisibles, avisoMenorEnPerfil: r.avisoMenorPerfil},
  };
}

async function pruebaMenorUI(navegador, base){
  const ctx = await navegador.newContext({...devices["iPhone 13"], serviceWorkers:"block"});
  const pag = await ctx.newPage();
  const errores = []; pag.on("pageerror", e => errores.push(e.message));
  // Perfil adulto ficticio ya guardado con metas manuales, peso objetivo y "bajar"
  await pag.addInitScript(()=>{ if(!localStorage.getItem("ma_perfil")){
    localStorage.setItem("ma_prefs", JSON.stringify({bienvenida:{hecho:true}}));
    localStorage.setItem("ma_perfil", JSON.stringify({edad:26, sexo:"H", estatura:170, peso:60, actividad:1.375, objetivo:"bajar",
      pesoObjetivo:55, kcalManual:1500, protManual:150})); } });
  await pag.goto(base + HTML);
  await pag.waitForFunction(()=>typeof S!=="undefined" && typeof metas==="function");
  const estado = async () => pag.evaluate(()=>{ ir("perfil"); render(); const t = document.body.innerText; const m = metas();
    return {seguro: m.seguro, menor: m.menor, deficit: m.kcal < m.get - 0.5, manualUsado: m.kcal===1500 || m.prot===150,
      tarjetaSegura: !!document.querySelector("#perfil-seguro"), metasVisibles: /Calorías objetivo/.test(t),
      pesoObjetivo: !!document.querySelector('[data-perfil="pesoObjetivo"]'), objetivo: !!document.querySelector('select[data-perfil="objetivo"]'),
      manual: !!document.querySelector('[data-perfil="kcalManual"]')}; });
  const escribeEdad = async v => { await pag.evaluate(()=>{ ir("perfil"); render(); });
    const i = pag.locator('input[data-perfil="edad"]'); await i.fill(String(v)); await i.press("Tab"); await pag.waitForTimeout(150); };
  const out = {};
  out.adultoConManual = await estado();
  await escribeEdad(16); out.menor = await estado();
  await pag.reload(); await pag.waitForFunction(()=>typeof metas==="function");
  out.menorTrasRecargar = await estado();
  out.menorInicio = await pag.evaluate(()=>{ ir("hoy"); render(); return {subtitulo: document.querySelector("#subtitulo").textContent}; });
  out.menorDeporte = await pag.evaluate(()=>{ ir("deporte"); const t = document.body.innerText;
    return {muestraDeficit: /Déficit al día|Baja por semana/.test(t)}; }).catch(e=>({error: String(e)}));
  // Armar la semana con los botones de la app
  await pag.evaluate(()=>{ ir("semana"); render(); });
  await pag.locator("#armar-semana").click();
  await pag.locator("#pl-si").click();
  await pag.waitForFunction(()=>Object.keys(S.plan||{}).length>0 && !document.querySelector("#pl-si"), null, {timeout:60000});
  out.menorPlan = await pag.evaluate(()=>{ const t = document.body.innerText; const m = metas();
    return {comidas: Object.keys(S.plan).length, muestraMeta: /\(meta \d/.test(t) || /Menú más barato que cumpla mis metas/.test(t),
      deficit: m.kcal < m.get - 0.5}; });
  await escribeEdad(""); out.sinEdad = await estado();
  await escribeEdad(150); out.edadInvalida = await estado();
  await escribeEdad(26); out.adultoDeNuevo = await estado();
  if(CAPTURAS){ await escribeEdad(16); await pag.evaluate(()=>{ const h = document.querySelector("#perfil-seguro"); if(h) h.scrollIntoView(); });
    await pag.waitForTimeout(700); await pag.screenshot({path: path.join(CAPTURAS, "menor-movil-perfil-seguro.png")}); }
  await ctx.close();
  return {errores, ...out};
}

async function pruebaIndependencia(navegador, base){
  const ctx = await navegador.newContext({serviceWorkers:"block"});
  const pag = await ctx.newPage();
  await pag.addInitScript(()=>{ localStorage.setItem("ma_prefs", JSON.stringify({bienvenida:{hecho:true}})); });
  await pag.goto(base + HTML);
  await pag.waitForFunction(()=>typeof planificaSemana==="function");
  const r = await pag.evaluate(async ()=>{
    await new Promise(ok => preparaPlanificador(ok));
    S.prefs.presupuesto = 20000;
    const arma = perfil => { S.perfil = Object.assign({}, perfil); S.plan = {};
      const pl = conSobras(()=>planificaSemana("equilibrado")); S.plan = pl.plan;
      const alt = alternativas(2, "Almuerzo", 8).map(x=>x.id);
      return {plan: JSON.stringify(Object.entries(pl.plan).sort()), alt: JSON.stringify(alt), m: metas()}; };
    // dos menores ficticios con biometría muy distinta, mismas preferencias
    const a = arma({edad:13, sexo:"M", estatura:150, peso:40, actividad:1.2, objetivo:"bajar", kcalManual:1200, pesoObjetivo:35});
    const b = arma({edad:17, sexo:"H", estatura:185, peso:85, actividad:1.9, objetivo:"subir", protManual:200});
    const c = arma({edad:null, sexo:"H", estatura:170, peso:70, actividad:1.55, objetivo:"bajar"});   // sin edad
    S.prefs.estilo = "baja en carbohidratos";   // hábito restrictivo guardado
    const d = arma({edad:15, sexo:"M", estatura:160, peso:55, actividad:1.375, objetivo:"bajar"});
    S.prefs.estilo = "sin restricciones";
    const adulto1 = arma({edad:30, sexo:"H", estatura:186, peso:92, actividad:1.55, objetivo:"mantener"});
    const adulto2 = arma({edad:30, sexo:"M", estatura:155, peso:50, actividad:1.2, objetivo:"mantener"});
    const sinNumeros = [a,b,c,d].every(x=>["tmb","get","kcal","prot","carb","gras"].every(k=>x.m[k]==null));
    return {mismoPlanMenores: a.plan===b.plan, mismoPlanSinEdad: a.plan===c.plan, mismoPlanConEstiloRestrictivo: a.plan===d.plan,
            mismasAlternativas: a.alt===b.alt && a.alt===c.alt, metasSinNumeros: sinNumeros,
            adultosDistintos: adulto1.plan!==adulto2.plan};
  });
  await ctx.close();
  return r;
}

async function pruebaDondeCompras(navegador, base){
  const ctx = await navegador.newContext({serviceWorkers:"block"});
  const pag = await ctx.newPage();
  await pag.addInitScript(()=>{ localStorage.setItem("ma_prefs", JSON.stringify({bienvenida:{hecho:true}})); });
  await pag.goto(base + HTML);
  await pag.waitForFunction(()=>typeof planificaSemana==="function");
  const r = await pag.evaluate(async ()=>{
    await new Promise(ok => preparaPlanificador(ok));
    S.perfil = {edad:30, sexo:"H", estatura:175, peso:75, actividad:1.375, objetivo:"mantener"};
    S.prefs.presupuesto = 40000;
    const corre = el => { S.prefs.superTiendas = el; S.plan = {};
      const pl = conSobras(()=>planificaSemana("equilibrado")); S.plan = pl.plan;
      const u = anotaCaja({});
      const tiendas = new Set();
      S.alimentos.forEach(a => Object.keys(vigentesPorTienda(a.id)).forEach(t => tiendas.add(t)));
      return {caja: u.compra, cajaSinPrecio: u.compraSinPrecio, tiendas: [...tiendas].sort()}; };
    const todas = corre([]);
    const sinLider = corre(["Jumbo","Santa Isabel","Unimarc","Alvi","Feria"]);
    const soloLider = corre(["Líder"]);
    S.prefs.superTiendas = [];
    return {todas, sinLider, soloLider};
  });
  await ctx.close();
  return r;
}

async function pruebaVistaPresupuesto(navegador, base){
  const ctx = await navegador.newContext({serviceWorkers:"block"});
  const pag = await ctx.newPage();
  const errores = []; pag.on("pageerror", e => errores.push(e.message));
  await pag.addInitScript(()=>{ localStorage.setItem("ma_prefs", JSON.stringify({bienvenida:{hecho:true}, presupuesto:40000})); });
  await pag.goto(base + HTML);
  await pag.waitForFunction(()=>typeof ir==="function");
  const r = await pag.evaluate(()=>{
    S.prefs.gastos = [{id:"g1", fecha:FECHA, monto:12345, nota:"gasto ficticio"}];
    let error = null;
    try{ ir("presupuesto"); }catch(e){ error = e.message; }
    const txt = document.body.innerText;
    /* QA fase 3 · 8.ª ronda (R7-08): sin reserva elegida rige el 10 % de siempre y ahora el motor SÍ la aparta una vez:
       40.000 − 4.000 = 36.000 operativos; 36.000 − 12.345 = 23.655 (antes la pantalla restaba del bruto: 27.655) */
    const bruto = 40000, reserva = Math.round(bruto*10/100), restante = bruto - reserva - 12345;
    const fmt = v => v.toLocaleString("es-CL");
    return {error, muestraGasto: txt.includes("12.345"), muestraRestante: txt.includes(fmt(restante)) && txt.includes(fmt(reserva)) && !txt.includes("27.655")};
  });
  await ctx.close();
  return Object.assign(r, {erroresPagina: errores});
}

/* 4.82: bienvenida completa recorrida solo con teclado (Tab, Enter, Espacio y escribir) para los 12 perfiles */
async function pruebaBienvenidaTeclado(navegador, base){
  const salida = [];
  for(const p of PERFILES){
    const ctx = await navegador.newContext({serviceWorkers:"block", viewport:{width:390, height:844}});
    const pag = await ctx.newPage();
    const errores = []; pag.on("pageerror", e => errores.push(e.message));
    await pag.goto(base + HTML);
    await pag.waitForFunction(()=>typeof abreBienvenida==="function");
    await pag.evaluate(()=>{ const c = document.querySelector("#bienv"); if(c) c.remove(); abreBienvenida(0, "completa"); });
    let noAlcanzados = [], tabs = 0;
    const tabHasta = async sel => {
      for(let i=0; i<90; i++){
        if(await pag.evaluate(s => { const a = document.activeElement; return !!a && a.matches(s); }, sel)) return true;
        await pag.keyboard.press("Tab"); tabs++;
      }
      noAlcanzados.push(sel); return false; };
    const pulsa = async (sel, tecla="Enter") => { if(await tabHasta(sel)) await pag.keyboard.press(tecla); };
    const escribe = async (sel, v) => { if(await tabHasta(sel)){ await pag.keyboard.press("Control+A"); await pag.keyboard.type(String(v)); await pag.keyboard.press("Tab"); } };
    const opcion = (k, v) => `.opcion[data-bvk="${k}"][data-bvv='${JSON.stringify(v)}']`;
    const ajustaMulti = async (k, quiero) => {
      const ahora = await pag.evaluate(k => (k.includes(".") ? null : S.prefs[k]) || [], k);
      for(const v of [...new Set(ahora.concat(quiero))]) if(ahora.includes(v) !== quiero.includes(v)) await pulsa(opcion(k, v), " "); };
    const h = p.hogar || {adultos:1, adolescentes:0, ninos:0};
    let bajarOfrecido = null;
    for(let paso=0; paso<20; paso++){
      const id = await pag.evaluate(()=>pasosBV()[BV].id);
      if(id==="personas"){
        const act = await pag.evaluate(()=>hogar());
        for(const k of ["adultos","adolescentes","ninos"]){
          const d = h[k] - act[k]; for(let i=0; i<Math.abs(d); i++) await pulsa(`[data-bv-${d>0?"mas":"menos"}="${k}"]`); } }
      if(id==="equipos" && p.equipos) await ajustaMulti("equipos", p.equipos);
      if(id==="objetivo"){
        await escribe('[data-bv-perfil="edad"]', p.edad);
        await escribe('[data-bv-perfil="estatura"]', p.estatura);
        await escribe('[data-bv-perfil="peso"]', p.peso);
        bajarOfrecido = await pag.evaluate(()=>!!document.querySelector('.opcion[data-bvk="perfil.objetivo"][data-bvv=\'"bajar"\']'));
        const obj = p.objetivo==="bajar" && !bajarOfrecido ? "mantener" : p.objetivo;
        await pulsa(opcion("perfil.objetivo", obj), " "); }
      if(id==="alergias") await ajustaMulti("alergias", p.alergias || []);
      if(id==="disgustos") await ajustaMulti("disgustos", p.disgustos || []);
      if(id==="presupuesto") await escribe("#bv-pres", p.presupuesto);
      const ultimo = id==="resumen";
      await pulsa("#bv-sigue");
      if(ultimo) break;
    }
    // el modal de planificar: foco adentro, se confirma con el teclado
    await pag.waitForSelector("#pl-si");
    const focoEnModal = await pag.evaluate(()=>!!document.activeElement && !!document.activeElement.closest("#modal"));
    await pulsa("#pl-si");
    await pag.waitForFunction(()=>Object.values(S.plan||{}).some(Boolean), null, {timeout:30000}).catch(()=>{});
    const r = await pag.evaluate(()=>({perfil: {edad:S.perfil.edad, estatura:S.perfil.estatura, peso:S.perfil.peso, objetivo:S.perfil.objetivo},
      hogar: hogar(), alergias: S.prefs.alergias||[], disgustos: S.prefs.disgustos||[], equipos: S.prefs.equipos||[],
      presupuesto: n(S.prefs.presupuesto), comidas: Object.values(S.plan||{}).filter(Boolean).length,
      hecho: !!(S.prefs.bienvenida||{}).hecho, seguro: metas().seguro}));
    const ok = r.perfil.edad===p.edad && r.perfil.estatura===p.estatura && r.perfil.peso===p.peso && r.presupuesto===p.presupuesto
      && ["adultos","adolescentes","ninos"].every(k=>r.hogar[k]===h[k])
      && JSON.stringify([...r.alergias].sort())===JSON.stringify([...(p.alergias||[])].sort())
      && JSON.stringify([...r.disgustos].sort())===JSON.stringify([...(p.disgustos||[])].sort())
      && (!p.equipos || JSON.stringify([...r.equipos].sort())===JSON.stringify([...p.equipos].sort()))
      && r.comidas > 0 && r.hecho;
    salida.push({id:p.id, ok, r, noAlcanzados, tabs, bajarOfrecido, focoEnModal, objetivoGuardado: r.perfil.objetivo, seguro: r.seguro,
                 comidas: r.comidas, errores});
    await ctx.close();
  }
  return salida;
}

/* 4.82: revisión automática de accesibilidad (sin librerías externas) */
async function pruebaAccesibilidad(navegador, base){
  const ctx = await navegador.newContext({serviceWorkers:"block", viewport:{width:390, height:844}});
  const pag = await ctx.newPage();
  await pag.goto(base + HTML);
  await pag.waitForFunction(()=>typeof ir==="function");
  await pag.waitForTimeout(800);
  const audita = () => pag.evaluate(()=>{
    const vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width>0 && r.height>0 && s.visibility!=="hidden" && s.display!=="none"; };
    const nombre = e => (e.getAttribute("aria-label")||e.getAttribute("title")||e.innerText||e.value||"").trim();
    const sinNombre = [...document.querySelectorAll("button,a[href],[role=button]")].filter(vis).filter(e=>!nombre(e)).length;
    const sinEtiqueta = [...document.querySelectorAll("input:not([type=hidden]):not([type=file]),select,textarea")].filter(vis).filter(e=>
      !(e.getAttribute("aria-label") || e.getAttribute("title") || e.closest("label") || (e.id && document.querySelector(`label[for="${CSS.escape(e.id)}"]`)))).map(e=>e.outerHTML.slice(0,80));
    const imgsSinAlt = [...document.querySelectorAll("img")].filter(vis).filter(e=>!e.hasAttribute("alt")).length;
    const lum = c => { const m = c.match(/[\d.]+/g).map(Number); const f = v=>{ v/=255; return v<=0.03928 ? v/12.92 : ((v+0.055)/1.055)**2.4; };
      return [0.2126*f(m[0])+0.7152*f(m[1])+0.0722*f(m[2]), m[3]??1]; };
    const fondo = e => { while(e){ const c = getComputedStyle(e).backgroundColor; if(lum(c)[1]>0.9) return c; e = e.parentElement; } return "rgb(255, 255, 255)"; };
    let bajoContraste = 0;
    [...document.querySelectorAll("body *")].filter(e=>vis(e) && [...e.childNodes].some(x=>x.nodeType===3 && x.textContent.trim())).forEach(e=>{
      const s = getComputedStyle(e), a = lum(s.color)[0], b = lum(fondo(e))[0], r = (Math.max(a,b)+0.05)/(Math.min(a,b)+0.05);
      const grande = parseFloat(s.fontSize)>=24 || (parseFloat(s.fontSize)>=18.66 && +s.fontWeight>=700);
      if(r < (grande?3:4.5)) bajoContraste++; });
    return {sinNombre, sinEtiqueta, imgsSinAlt, bajoContraste};
  });
  await pag.waitForTimeout(100);
  const out = {lang: await pag.evaluate(()=>document.documentElement.lang), bienvenida: await audita()};
  await pag.evaluate(()=>{ const c = document.querySelector("#bienv"); if(c) c.remove(); document.body.style.overflow = ""; });
  for(const t of ["inicio","semana","compras","perfil","presupuesto","despensa","recetas","estadisticas","deporte"]){
    await pag.evaluate(t=>{ ir(t); }, t); await pag.waitForTimeout(250); out[t] = await audita(); }
  // un modal: es diálogo con nombre, recibe el foco, Esc lo cierra y el foco vuelve al botón
  await pag.evaluate(()=>{ ir("semana"); });
  await pag.waitForTimeout(200);
  await pag.focus("#armar-semana"); await pag.keyboard.press("Enter"); await pag.waitForSelector("#modal");
  out.modal = await pag.evaluate(()=>{ const h = document.querySelector("#modal .hoja");
    return {rol: h.getAttribute("role"), modal: h.getAttribute("aria-modal"), nombre: !!(h.getAttribute("aria-labelledby") || h.getAttribute("aria-label")),
            focoAdentro: h.contains(document.activeElement)}; });
  await pag.keyboard.press("Escape"); await pag.waitForTimeout(150);
  out.modal.cierraConEsc = await pag.evaluate(()=>!document.querySelector("#modal"));
  out.modal.focoVuelve = await pag.evaluate(()=>(document.activeElement||{}).id === "armar-semana");
  await ctx.close();
  return out;
}

async function pruebaAlerta15(navegador, base){
  const ctx = await navegador.newContext({serviceWorkers:"block"});
  const pag = await ctx.newPage();
  await pag.addInitScript(()=>{ localStorage.setItem("ma_prefs", JSON.stringify({bienvenida:{hecho:true}})); });
  await pag.goto(base + HTML);
  await pag.waitForFunction(()=>typeof S!=="undefined" && typeof modalPrecio==="function");
  const r = await pag.evaluate(async ()=>{
    // Alimento ficticio de prueba (no se publica): 1 kg a $1.000 pagado dos veces → promedio $1/g
    const a = {id:"qa-prueba", nombre:"Alimento QA ficticio", cat:"Verduras", unidadMedida:"g", kcal:null, prot:null, carb:null, gras:null, fib:null, sod:null};
    S.alimentos.push(a);
    const tienda = S.tiendas.find(t=>t.ok).nombre;
    S.precios.push({id:"qa1", alim:a.id, tienda, tipo:"pag", precio:1000, cant:1, unidad:"kg", merma:0, mermaTipo:"%", fecha:hoyISO(), oferta:false});
    const avisos = []; const orig = window.avisa; window.avisa = m => { avisos.push(m); };
    const prueba = async precio => {
      avisos.length = 0;
      modalPrecio(a.id);
      document.querySelector("#pr-tienda").value = tienda;
      document.querySelector("#pr-tipo").value = "pag";
      document.querySelector("#pr-precio").value = String(precio);
      document.querySelector("#pr-cant").value = "1";
      document.querySelector("#pr-unidad").value = "kg";
      const pm = capasDe(a.id).promedio;
      document.querySelector("#pr-guardar").click();
      // se quita para que la prueba siguiente parta del mismo promedio
      S.precios = S.precios.filter(p=>p.id==="qa1");
      return {precio, promedioPrevio: pm, aviso: avisos.slice()};
    };
    const out = [await prueba(1150), await prueba(1160), await prueba(1300)];
    window.avisa = orig;
    return out;
  });
  await ctx.close();
  return r;
}

async function pruebaFuentes(navegador, base){
  const ctx = await navegador.newContext({...devices["iPhone 13"], serviceWorkers:"block"});
  const pag = await ctx.newPage();
  await pag.addInitScript(()=>{ localStorage.setItem("ma_prefs", JSON.stringify({bienvenida:{hecho:true}})); });
  await pag.goto(base + HTML);
  await pag.waitForFunction(()=>typeof S!=="undefined" && typeof planificaSemana==="function");
  const r = await pag.evaluate(async ()=>{
    await new Promise(ok => preparaPlanificador(ok));
    const ref = S.precios.filter(p=>p.tipo==="ref");
    const sinFecha = ref.filter(p=>!p.fecha).length, sinTienda = ref.filter(p=>!p.tienda).length;
    const porTienda = {}; ref.forEach(p=>{ const k = p.tienda; porTienda[k] = porTienda[k] || {n:0, min:null, max:null};
      const t = porTienda[k]; t.n++; if(p.fecha){ if(!t.min||p.fecha<t.min) t.min=p.fecha; if(!t.max||p.fecha>t.max) t.max=p.fecha; } });
    const sinFuenteTexto = ref.filter(p=>!(p.fuente||p.nota||p.origen||p.url)).length;
    const plan = conSobras(()=>planificaSemana("equilibrado")); S.plan = plan.plan; guardar("plan");
    ir("compras"); render();
    const t = document.body.innerText;
    return {nRef: ref.length, sinFecha, sinTienda, sinFuenteTexto, porTienda,
      odepa: ODEPA ? {version: ODEPA.version, fecha: ODEPA.fecha, fuente: (ODEPA.fuente||"").slice(0,120)} : null,
      superVersion: SUPER ? (SUPER.version||null) : null,
      comprasMuestraFecha: /\d{1,2}[-/ ](de )?\w+|20\d\d-\d\d-\d\d/.test(t), comprasMuestraFuente: /fuente|odepa|jumbo|santa isabel|unimarc|alvi/i.test(t),
      comprasExtracto: t.slice(t.indexOf("Compras"), t.indexOf("Compras")+600)};
  });
  await ctx.close();
  return r;
}

async function capturasBienvenida(navegador, base){
  if(!CAPTURAS) return null;
  const hechas = [];
  for(const [nombre, opts] of [["movil", devices["iPhone 13"]], ["escritorio", {viewport:{width:1366, height:900}}]]){
    const ctx = await navegador.newContext({...opts, serviceWorkers:"block"});
    const pag = await ctx.newPage();
    await pag.goto(base + HTML);
    await pag.waitForTimeout(1500);
    const f = path.join(CAPTURAS, `bienvenida-${nombre}.png`); await pag.waitForTimeout(700); await pag.screenshot({path:f}); hechas.push(path.basename(f));
    await pag.evaluate(()=>{ const c = document.querySelector("#bienv"); if(c) c.remove(); document.body.style.overflow=""; ir("inicio"); render(); });
    const g = path.join(CAPTURAS, `inicio-${nombre}.png`); await pag.waitForTimeout(700); await pag.screenshot({path:g}); hechas.push(path.basename(g));
    await ctx.close();
  }
  return hechas;
}

const srv = await servidor();
const base = "http://127.0.0.1:" + srv.address().port;
const navegador = await chromium.launch();
try{
  if(CAPTURAS) fs.mkdirSync(CAPTURAS, {recursive:true});
  const perfiles = [];
  for(const p of PERFILES) perfiles.push(await evaluaPerfil(navegador, base, p));
  const menorUI = await pruebaMenorUI(navegador, base);
  const independencia = await pruebaIndependencia(navegador, base);
  const dondeCompras = await pruebaDondeCompras(navegador, base);
  const vistaPresupuesto = await pruebaVistaPresupuesto(navegador, base);
  const bienvenidaTeclado = await pruebaBienvenidaTeclado(navegador, base);
  const accesibilidad = await pruebaAccesibilidad(navegador, base);
  const alerta15 = await pruebaAlerta15(navegador, base);
  const fuentes = await pruebaFuentes(navegador, base);
  const capturas = await capturasBienvenida(navegador, base);
  console.log(JSON.stringify({fecha: new Date().toISOString(), perfiles, menorUI, independencia, dondeCompras, vistaPresupuesto, bienvenidaTeclado, accesibilidad, alerta15, fuentes, capturas}, null, 1));
} finally {
  await navegador.close(); srv.close();
}
