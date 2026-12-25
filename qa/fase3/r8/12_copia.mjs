// R7-23: copia independiente (un solo HTML) en los 13 pasos del mandato, abierta con file:// y SIN internet.
// Se registran TODAS las peticiones: cualquier archivo que la copia intente leer de fuera es una dependencia faltante.
import os from "node:os";
import {execFileSync} from "node:child_process";
export default h => {
  const {fs, path, RAIZ, APP, chk, espera} = h;
  return {
  async "COP-R8"(nav){
    const cs = [], act = {}, HTMLF = "Mi alimentacion v1.4.html";
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "cop-r8-")), gen = path.join(tmp, "generada"), vacia = path.join(tmp, "carpeta-vacia");
    fs.mkdirSync(gen); fs.mkdirSync(vacia);
    // 1) generar con el script del repositorio (sobre la carpeta de la app que se prueba; si junto a esa carpeta hay un
    //    scripts/ —p. ej. la copia de un commit anterior— se usa ESE script, el de la misma versión)
    const SCRIPTS = fs.existsSync(path.join(APP, "..", "scripts", "datos_app.py")) ? path.join(APP, "..", "scripts") : path.join(RAIZ, "scripts");
    let salida = path.join(gen, "copia.html"), gener = null;
    try{ gener = execFileSync("python3", ["-c", "import sys; sys.path.insert(0, sys.argv[1]); import datos_app as d; print(d.arma_copia(sys.argv[2], sys.argv[3]))",
      SCRIPTS, path.join(APP, HTMLF), salida], {encoding:"utf8"}).trim(); }catch(e){ gener = "error: " + String(e.stderr || e.message).slice(0, 300); }
    const okGen = fs.existsSync(salida);
    cs.push(chk("1 · la copia independiente se genera con scripts/datos_app.py (arma_copia)", okGen, {gener}));
    if(!okGen){ fs.rmSync(tmp, {recursive:true, force:true}); return {checks: cs, actual: act}; }
    // 2) mover SOLO el HTML a una carpeta vacía
    const html = path.join(vacia, "Mi alimentacion.html"); fs.renameSync(salida, html);
    const txt = fs.readFileSync(html, "utf8");
    act.archivo = {bytes: txt.length, etiquetaModulo: /<script[^>]+src="datos\//.test(txt), contenidoCarpeta: fs.readdirSync(vacia)};
    cs.push(chk("2 · en la carpeta queda solo el HTML y este no pide datos/incrustados.js (los datos van dentro)", act.archivo.contenidoCarpeta.length===1 && !act.archivo.etiquetaModulo, act.archivo));
    // 3) y 4) abrir con file:// y sin internet (se registran todas las peticiones)
    const ctx = await nav.newContext({viewport:{width:390, height:844}, serviceWorkers:"block"}); await ctx.setOffline(true);
    const pedidos = [], errores = [];
    ctx.on("request", r=>{ const u = r.url(); if(!u.startsWith("data:") && !u.startsWith("blob:")) pedidos.push(u); });
    let pag = await ctx.newPage(); pag.on("pageerror", e=>errores.push(e.message));
    await pag.goto("file://" + html); await espera(1200);
    await pag.evaluate(()=>{ if(S.prefs.bienvenida == null || !S.prefs.bienvenida.hecho){ S.prefs.bienvenida = {hecho:true}; guardar("prefs"); } }).catch(()=>{});
    const est = await pag.evaluate(()=>({app: typeof S!=="undefined" && !!S.prefs, bloqueado: window.__ARRANQUE_BLOQUEADO || null, datos: Object.keys(window.__DATOS||{}).length, protocolo: location.protocol})).catch(e=>({error: String(e)}));
    act.abre = est; cs.push(chk("3-4 · abre con file:// SIN internet y arranca completa (no bloqueada)", est.app && !est.bloqueado && est.protocolo==="file:" && est.datos > 0, est));
    // 5) recetas incluidas
    const rec = await pag.evaluate(()=>new Promise(ok=>cargaRecetario(()=>ok({estado: REC_ESTADO, n: RECETARIO ? (Array.isArray(RECETARIO) ? RECETARIO.length : (RECETARIO.recetas||[]).length) : 0})))).catch(e=>({error:String(e)}));
    act.recetas = rec; cs.push(chk("5 · las recetas incluidas se consultan sin internet", rec.estado==="listo" && rec.n > 0, rec));
    // 6) plan actual · 7) modificar una comida
    const r67 = await pag.evaluate(()=>{ SUBVISTA = null; ir("semana"); render(); const vis = !!document.querySelector("#vista");
      S.recetas = S.recetas.filter(x=>x.id!=="qa-cop-r").concat({id:"qa-cop-r", nombre:"Arroz QA copia", porciones:1, ing:[], pasos:["x"], franja:["Almuerzo"]});
      const d = (new Date(FECHA + "T12:00:00").getDay() + 6) % 7; window.__dCop = d;   // la comida de HOY (la pantalla Inicio la muestra)
      S.plan = Object.assign({}, S.plan, {[d + "|Almuerzo"]: {rec:"qa-cop-r", porciones:1}}); guardar("plan","recetas");
      const ve = t => { SUBVISTA = null; ir(t); render(); return document.querySelector("#vista").textContent.includes("Arroz QA copia"); };
      return {vis, dia: d, comida: S.plan[d + "|Almuerzo"].rec, enPantalla: ve("hoy") || ve("semana")}; }).catch(e=>({error:String(e)}));
    act.plan = r67; cs.push(chk("6-7 · el plan se abre y una comida modificada queda en el plan y en pantalla", r67.vis && r67.comida==="qa-cop-r" && r67.enPantalla, r67));
    // 8) registrar una compra · 9) consultar el presupuesto
    const r89 = await pag.evaluate(()=>{ S.prefs.presupuesto = 40000; S.prefs.sinLimite = false; S.prefs.presOrigen = null; guardar("prefs");
      registraGasto({fecha: hoyISO(), tienda:"Feria QA copia", monto: 12345, origen:"manual", ref:"pago|QA|COPIA", historial:[]}); guardar("prefs");
      SUBVISTA = null; ir("presupuesto"); render(); const e = document.querySelector("#vista [data-fin-estado]"); const f = finanzasSemana();
      return {pagado: f.pagosConfirmados ?? f.pagado, estado: e && e.dataset.finEstado, texto: document.querySelector("#vista").textContent.includes("12.345")}; }).catch(e=>({error:String(e)}));
    act.dinero = r89; cs.push(chk("8-9 · una compra registrada ($12.345) se ve en el presupuesto", r89.pagado===12345 && !!r89.estado && r89.texto, r89));
    // 10) modificar el inventario
    const r10 = await pag.evaluate(()=>{ S.despensa = (S.despensa||[]).filter(x=>x.id!=="qa-cop-l").concat({id:"qa-cop-l", alim:"qa-cop-a", nombre:"Lentejas QA copia", cantidad:750, unidad:"g", verificado:true}); guardar("despensa");
      return S.despensa.find(x=>x.id==="qa-cop-l").cantidad; }).catch(()=>null);
    cs.push(chk("10 · el inventario se modifica (lote de 750 g)", r10===750, {r10}));
    // 11) exportar respaldo (botón real «Exportar respaldo» de Mi perfil › Tus datos)
    const r11 = await pag.evaluate(async ()=>{ SUBVISTA = null; ir("perfil"); render(); const b = document.querySelector("#exportar"); if(!b) return {boton:false};
      b.click(); await new Promise(r=>setTimeout(r, 400)); const ta = [...document.querySelectorAll("textarea")].pop(); if(!ta) return {boton:true, texto:false};
      const j = JSON.parse(ta.value); return {boton:true, gasto: (j.datos.prefs.gastos||[]).some(g=>g.ref==="pago|QA|COPIA"), lote: (j.datos.despensa||[]).some(x=>x.id==="qa-cop-l"), comida: (j.datos.plan[window.__dCop + "|Almuerzo"] || {}).rec}; }).catch(e=>({error:String(e)}));
    act.respaldo = r11; cs.push(chk("11 · «Exportar respaldo» entrega el respaldo con la compra, el lote y la comida", r11.gasto && r11.lote && r11.comida==="qa-cop-r", r11));
    // 12) cerrar y volver a abrir · 13) persistencia
    await espera(600); await pag.close(); pag = await ctx.newPage(); pag.on("pageerror", e=>errores.push(e.message)); await pag.goto("file://" + html); await espera(1200);
    const dC = act.plan && act.plan.dia; const r13 = await pag.evaluate(d=>({comida: (S.plan[d + "|Almuerzo"] || {}).rec, pagado: (f => f.pagosConfirmados ?? f.pagado)(finanzasSemana()), lote: (S.despensa.find(x=>x.id==="qa-cop-l")||{}).cantidad, pres: S.prefs.presupuesto}), dC).catch(e=>({error:String(e)}));
    act.persiste = r13; cs.push(chk("12-13 · al cerrar y volver a abrir sigue todo: comida, compra, lote y presupuesto", r13.comida==="qa-cop-r" && r13.pagado===12345 && r13.lote===750 && r13.pres===40000, r13));
    // funciones que necesitan internet POR DISEÑO: lo dicen; no inventan datos
    const red = await pag.evaluate(()=>({sync: typeof SYNC==="undefined" ? null : !!(SYNC && SYNC.codigo), super: typeof SW_ESTADO==="undefined" ? null : SW_ESTADO})).catch(()=>({}));
    const externos = pedidos.filter(u=>!u.startsWith("file://"));
    const locales = pedidos.filter(u=>u.startsWith("file://") && !u.endsWith("/Mi%20alimentacion.html") && !u.endsWith("/Mi alimentacion.html"));
    act.red = {...red, externos: [...new Set(externos)].slice(0, 10), localesExtra: [...new Set(locales)].slice(0, 10), errores: errores.slice(0, 3)};
    cs.push(chk("la copia no pide ningún otro archivo local (nada que debiera venir incluido) y no tuvo errores de página", !locales.length && !errores.length, act.red));
    cs.push(chk("sin internet no se finge sincronización (no hay cuenta conectada) ni precios de supermercado en línea (si se pidieron, quedaron sin cargar)", red.sync===false && red.super!=="listo", act.red));
    await ctx.close(); fs.rmSync(tmp, {recursive:true, force:true});
    return {checks: cs, actual: act};
  }};
};
