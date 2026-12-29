// AUDITORÍA 10 · BLOQUE C (finanzas y datos desconocidos: R21-AUD-08). Datos SINTÉTICOS.
// Lo esperado sale de la REGLA del propietario y se escribió a mano antes de ejecutar (no se calcula con el código probado):
//  · una receta con arroz 100 g ($500, envase sintético) y quínoa 100 g SIN precio tiene importe conocido $500, 1 precio pendiente y
//    total NULL; ninguna ruta presenta $500 (ni $71 al día, ni $2.150 al mes) como cifra exacta: es «≥ $500» (subtotal conocido) con
//    una nota de que falta un precio. Rutas: texto compartido y modal «Diario y semanal», Semana, Estadísticas, Presupuesto
//    (equivalencias por persona y consumo del mes civil), lista de compras (pantalla y texto), cotización interna.
//  · control: la quínoa GRATIS ($0 explícito) deja el total COMPLETO en $500, sin «≥» ni nota.
//  · dinero: máximo $40.000, pagado $30.000, compromiso $8.000, compra $5.000 → total $43.000, exceso $3.000; con reserva 10 % el límite
//    operativo es $36.000 una sola vez → exceso $7.000 (no 40.000 × 0,9 × 0,9); máximo $0 con compra $500 → exceso $500; máximo no
//    configurado → nunca «dentro»; un precio desconocido con máximo $1.000.000 → «incompleta»; marcar comprado no es un pago.
export default h => {
  const {abre, paso, cierra} = h;
  const PREP = String.raw`
  window.__tx10 = el => el ? el.innerText.replace(/\s+/g, " ").trim() : "";
  window.__vista10 = tab => { SUBVISTA = null; RECETA_ABIERTA = null; ir(tab); render(); return __tx10(document.querySelector("#vista")); };
  // cifras «$N» SIN la marca «≥» delante (en una ruta donde TODO es parcial, cada una es un total falso)
  window.__sinMarca10 = t => (String(t).match(/(?:≥\s*)?\$[\d.]+/g) || []).filter(m=>!/^≥/.test(m));
  window.__c10 = gratis => { __adulto(); S.prefs.franjas = ["Almuerzo"]; S.prefs.alergias = []; S.prefs.miembros = []; if(typeof sincronizaHogar==="function") sincronizaHogar();
    S.prefs.presupuesto = 80000; S.prefs.sinLimite = false; S.prefs.presOrigen = null; delete S.prefs.reserva; S.prefs.gastos = []; S.prefs.gastosBorrados = []; S.prefs.vistaCal = "dia";
    S.compras = {marcados:[], quitados:[], compromisos:[]}; S.despensa = []; S.registro = [];
    __alim({id:"qa21-ar8", nombre:"Arroz QA21 ocho", cat:"Cereales", kcal:360, prot:7, carb:78, gras:1}); __precio("qa21-ar8", 500, 0.1);
    __alim({id:"qa21-qu8", nombre:"Quínoa QA21 ocho", cat:"Cereales", kcal:370, prot:14, carb:64, gras:6}); S.precios = S.precios.filter(p=>p.alim!=="qa21-qu8");
    if(gratis){ __precio("qa21-qu8", 0, 0.1); const p = S.precios.find(x=>x.alim==="qa21-qu8"); p.gratis = true; }
    __receta("qa21-r8", "Arroz con quínoa QA21", [{alim:"qa21-ar8", g:100}, {alim:"qa21-qu8", g:100}], "Almuerzo");
    S.plan = {"0|Almuerzo": {rec:"qa21-r8", porciones:1}}; guardar("perfil","prefs","alimentos","precios","recetas","plan","compras","despensa","registro"); COMPRA_MEMO = null; FECHA = hoyISO(); render(); };
  // el botón REAL «Copiar o compartir» del modal: se captura el texto que se compartiría
  window.__comparte10 = () => { const c0 = window.compartirTexto; let t = null; window.compartirTexto = (tit, x) => { t = x; }; try{ SUBVISTA = null; ir("semana"); render(); modalDiarioSemanal();
      const m = __tx10(document.querySelector(".modal") || document.querySelector("#modal")); document.querySelector("#ds-copia").click(); if(typeof cierraModal==="function") cierraModal(); return {modal: m, texto: t}; } finally{ window.compartirTexto = c0; } };
  window.__lee10 = () => { const r = {}; const c = calculaReceta(receta("qa21-r8"), null); r.receta = c.monto || null;
    const d = __comparte10(); r.modal = d.modal; r.texto = d.texto || ""; r.sinMarcaTexto = __sinMarca10(r.texto); r.sinMarcaModal = __sinMarca10(r.modal.replace(/Lo que ya tienes en la Despensa cuenta \$0\./, ""));
    __vista10("semana"); const t = [...document.querySelectorAll("#vista .tarjeta.ajustada")].find(x=>/^\s*Lunes\b/.test(x.innerText)); r.semanaLunes = t ? __tx10(t).slice(0, 160) : "";
    r.semanaCome = (__vista10("semana").match(/Lo que se come esta semana vale[^(]*/)||[""])[0];
    r.estad = (__vista10("estadisticas").match(/Semana completa \(todo el hogar\)[^A-Za-zÁ-ú]{0,30}/)||[""])[0];
    const pm0 = S.prefs.presMeses; S.prefs.presMeses = Object.assign({}, pm0 || {}, {[hoyISO().slice(0,7)]: {monto: 300000, reserva: 0}});   // un presupuesto del mes civil, para ver su tarjeta
    const p = __vista10("presupuesto"); r.presCosto = (p.match(/Costo del plan[^A-Za-zÁ-ú]{0,30}/)||[""])[0]; r.porComida = (p.match(/Por persona por comida[^A-Za-zÁ-ú]{0,30}/)||[""])[0]; r.porDia = (p.match(/Por persona al día[^A-Za-zÁ-ú]{0,30}/)||[""])[0];
    const pm = document.querySelector("#vista [data-pm-consumo]"); r.consumoMes = pm ? __tx10(pm).slice(0, 140) : null; S.prefs.presMeses = pm0;
    __vista10("compras"); r.lista = (textoLista().match(/Total estimado[^\n]*/)||[""])[0];
    const cot = cotizaPlan(S.plan); r.cotiza = {desembolso: cot.desembolso, sinPrecio: cot.desembolsoSinPrecio, consumoIncompleto: !!cot.consumoIncompleto, cajaIncompleta: !!cot.cajaIncompleta};
    return r; };
  window.__f10 = o => { __semana20(); __precio("qa-k", o.envase, 1); if(o.sinPrecio) S.precios = S.precios.filter(x=>x.alim!=="qa-k");
    S.compras = {marcados:[], quitados:[], compromisos:[]}; S.prefs.presupuesto = o.presupuesto; S.prefs.sinLimite = false; S.prefs.presOrigen = null;
    S.prefs.gastos = []; S.prefs.gastosBorrados = []; S.prefs.gastosInvalidos = []; S.prefs.boletasRevision = []; if(o.reserva!=null) S.prefs.reserva = o.reserva; else delete S.prefs.reserva;
    S.registro = []; S.despensa = []; __alim({id:"qa-c8", nombre:"Queso QA 8", cat:"Lácteos", kcal:350, prot:25});
    if(o.pagado) registraGasto({fecha:hoyISO(), tienda:"QA", monto:o.pagado, origen:"manual", ref:"pago|QA21|P", historial:[]});
    if(o.comp!==undefined){ creaCompromiso("qa-c8", 500, o.comp, "marcado"); S.compras.marcados = ["qa-c8"]; }
    if(o.marca) S.compras.marcados = (S.compras.marcados||[]).concat("qa-k");
    guardar("plan","prefs","compras","alimentos","recetas","precios","despensa","registro"); COMPRA_MEMO = null; revalidaPlan("qa"); };
  window.__lf10 = () => { const r = {}; for(const tab of ["semana","compras","presupuesto"]){ __vista10(tab); const e = document.querySelector("#vista [data-fin-estado]"), t = document.querySelector("#vista [data-fin-total]");
      r[tab] = e ? {estado: e.dataset.finEstado, exceso: Number(e.dataset.finExceso), total: t && t.dataset.finTotal!=="" ? Number(t.dataset.finTotal) : null} : null; }
    const f = finanzasSemana(compraEstimadaSemana()); r.motor = {estado: f.estado, operativo: f.operativo, total: f.totalComprometido, exceso: f.exceso, pagado: f.pagado};
    const e = estadoAlternativa({menuBarato:true}, 5000, 0); r.alt = {estado: e.estado, total: e.finanzas.totalComprometido, exceso: e.finanzas.exceso, operativo: e.finanzas.operativo}; return r; };
  `;
  const prep = p => p.evaluate(P=>(0,eval)(P), PREP);
  return {
  async "AUD10C-R14"(nav, base){
    const cs = [];
    const E = await abre(nav, base); const {pag} = E; await prep(pag);
    const corre = fn => pag.evaluate(async f=>await (0,eval)("(" + f + ")")(), String(fn));
    const caso = async (nombre, fn, f) => paso(cs, nombre, async ()=>{ const r = await corre(fn); return {ok: !!f(r), det: r}; });
    const ge = (t, v) => new RegExp("≥\\s*\\$" + v.replace(".", "\\.") + "\\b").test(t || "");
    try{
    await caso("AUD10.C8a (R21-AUD-08) arroz $500 + quínoa SIN precio: el resultado central es importe conocido $500, 1 pendiente, total NULL; el texto que se comparte con el botón real «Copiar o compartir» no tiene NINGUNA cifra sin «≥» (comida, día, lunes, semana, día promedio, mes, supermercado) y dice que falta un precio",
      `()=>{ __c10(false); return __lee10(); }`,
      r=>!!r.receta && r.receta.conocido===500 && r.receta.faltan===1 && r.receta.total===null && r.texto.length > 0 && r.sinMarcaTexto.length===0
        && ge(r.texto, "500") && ge(r.texto, "2.150") && /falta al menos un precio/.test(r.texto) && /Supermercado \(envases completos\): ≥ \$500/.test(r.texto));
    await caso("AUD10.C8b (R21-AUD-08) el MODAL «Diario y semanal» con la misma receta: ninguna cifra sin «≥» y la nota de precio pendiente; Semana, Estadísticas y Presupuesto (costo del plan, por persona por comida y por día, consumo del mes civil) dicen «≥ $500»; la lista dice «≥ $500 · 1 sin precio»; la cotización interna marca el consumo y la caja como incompletos",
      `()=>{ __c10(false); return __lee10(); }`,
      r=>r.sinMarcaModal.length===0 && /falta al menos un precio/.test(r.modal) && ge(r.semanaLunes, "500") && (ge(r.semanaCome, "500")) && ge(r.estad, "500") && ge(r.presCosto, "500")
        && ge(r.porComida, "500") && ge(r.porDia, "500") && !!r.consumoMes && ge(r.consumoMes, "500") && /≥ \$500 · 1 sin precio/.test(r.lista)
        && r.cotiza.consumoIncompleto && r.cotiza.cajaIncompleta && r.cotiza.sinPrecio===1);
    await caso("AUD10.C8c CONTROL: la quínoa GRATIS ($0 explícito): total COMPLETO $500 en el resultado central, el texto compartido, el modal y las demás rutas, sin «≥» ni nota de precio pendiente",
      `()=>{ __c10(true); return __lee10(); }`,
      r=>!!r.receta && r.receta.conocido===500 && r.receta.faltan===0 && r.receta.total===500 && !/≥/.test(r.texto) && !/falta al menos un precio/.test(r.texto) && /Semana: \$500 \(≈ \$71 al día\) · Mes ≈ \$2\.150/.test(r.texto)
        && !/≥/.test(r.modal.replace(/💪 ≥/, "")) && /\$500/.test(r.semanaLunes) && !/≥/.test(r.semanaLunes) && /\$500/.test(r.estad) && !/≥/.test(r.estad) && !/≥/.test(r.porComida) && !!r.consumoMes && !/≥/.test(r.consumoMes)
        && /Total estimado: \$500$/.test(r.lista) && !r.cotiza.consumoIncompleto && !r.cotiza.cajaIncompleta);
    await caso("AUD10.C8d (R21-AUD-08) caso obligatorio con RESERVA del 10 %: máximo $40.000, pagado $30.000, compromiso $8.000, compra $5.000 → total $43.000, límite operativo $36.000 (una vez), exceso $7.000 en Semana, Compras, Presupuesto, el motor y la alternativa; sin reserva, exceso $3.000",
      `()=>{ __f10({presupuesto:40000, reserva:10, pagado:30000, comp:8000, envase:5000}); const r10 = __lf10(); __f10({presupuesto:40000, pagado:30000, comp:8000, envase:5000}); return {r10, r0: __lf10()}; }`,
      r=>["semana","compras","presupuesto"].every(k=>r.r10[k] && r.r10[k].estado==="excede" && r.r10[k].total===43000 && r.r10[k].exceso===7000) && r.r10.motor.operativo===36000 && r.r10.alt.total===43000 && r.r10.alt.exceso===7000 && r.r10.alt.estado!=="apto"
        && ["semana","compras","presupuesto"].every(k=>r.r0[k] && r.r0[k].estado==="excede" && r.r0[k].total===43000 && r.r0[k].exceso===3000) && r.r0.motor.operativo===40000);
    await caso("AUD10.C8e (R21-AUD-08) máximo $0 con compra $500 → excede en $500; máximo NO configurado (null o vacío) → nunca «dentro» (no verificable); precio desconocido con máximo $1.000.000 → «incompleta»; marcar comprado sin pago → pagado $0",
      `()=>{ const out = {}; __f10({presupuesto:0, envase:500}); out.cero = __lf10(); __f10({presupuesto:null, envase:500}); out.nulo = __lf10(); __f10({presupuesto:"", envase:500}); out.vacio = __lf10();
        __f10({presupuesto:1000000, envase:500, sinPrecio:true}); out.desc = __lf10(); __f10({presupuesto:40000, envase:500, marca:true}); out.marca = __lf10(); return out; }`,
      r=>["semana","compras","presupuesto"].every(k=>r.cero[k] && r.cero[k].estado==="excede" && r.cero[k].exceso===500) && [r.nulo, r.vacio].every(x=>x.motor.estado!=="dentro" && ["semana","compras"].every(k=>x[k] && x[k].estado!=="dentro") && x.alt.estado!=="apto")
        && ["semana","compras","presupuesto"].every(k=>r.desc[k] && r.desc[k].estado==="incompleta") && r.desc.alt.estado!=="apto" && r.marca.motor.pagado===0);
    }catch(e){ cs.push({nombre:"error del grupo AUD10C", ok:false, clase:"FAIL", detalle:String(e && e.message || e).slice(0, 500)}); }
    const errores = E.errores.slice(); await cierra(E);
    cs.push({nombre:"AUD10C sin errores de página", ok: !errores.length, clase: errores.length ? "FAIL" : "PASS", detalle: errores.slice(0, 3)});
    return {checks: cs};
  }};
};
