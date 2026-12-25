// R12-04 (13.ª ronda, P0): COMPRA MARCADA vs CANTIDAD PENDIENTE. Una marca «comprado» es por alimento; si después el plan
// necesita MÁS, la parte adicional debe seguir en la lista y en el desembolso (antes la marca cubría cualquier cantidad).
// Repro del mandato: necesidad 100 g → compra de 100 g → el plan pasa a 500 g; envase 100 g a $500 → compra adicional 400 g,
// desembolso adicional $2.000. Lotes, compromisos y pagos quedan separados (uno por compra). Se marca con los botones REALES de
// la lista. Esperados calculados a mano desde los datos de entrada (envases enteros × precio). Datos SINTÉTICOS.
export default h => {
  const {abre, chk, paso, espera} = h;
  const PREP = String.raw`
  window.__l13 = (opt) => { opt = opt || {}; __adulto(); S.prefs.franjas = ["Almuerzo"]; S.prefs.miembros = []; S.prefs.alergias = []; S.prefs.disgustos = []; if(typeof sincronizaHogar==="function") sincronizaHogar();
    S.prefs.presupuesto = 80000; S.prefs.sinLimite = false; S.prefs.gastos = []; S.prefs.gastosBorrados = []; S.prefs.bienvenida = {hecho:true};
    S.compras = {marcados:[], quitados:[], compromisos:[]}; S.despensa = [];
    S.alimentos = S.alimentos.filter(x=>x.id!=="qa13-c-ar").concat({id:"qa13-c-ar", ref:"fdc:qa13car", nombre:"Arroz QA13 compras", cat:"Cereales", kcal:360, prot:7, carb:78, gras:1});
    const pr = opt.precios || [{tienda:"Jumbo", precio:500, cant:0.1}];
    S.precios = S.precios.filter(p=>p.alim!=="qa13-c-ar").concat(pr.map((p, i)=>({id:"qa13-c-p"+i, alim:"qa13-c-ar", tienda:p.tienda, tipo:p.tipo||"pag", precio:p.precio, cant:p.cant, unidad:"kg", fecha:hoyISO(), origen:p.origen})));
    S.recetas = S.recetas.filter(r=>r.id!=="qa13-c-r").concat({id:"qa13-c-r", nombre:"Arroz QA13", porciones:1, ing:[{alim:"qa13-c-ar", g:100}], pasos:["Cocer."], franja:["Almuerzo"]});
    S.plan = {}; S.plan[(opt.dia||0) + "|Almuerzo"] = {rec:"qa13-c-r", porciones: opt.porciones || 1};
    guardar("perfil","prefs","alimentos","precios","recetas","plan","compras","despensa"); COMPRA_MEMO = null; SUBVISTA = null; TAB = "compras"; render(); };
  window.__porciones = (p, dia) => { S.plan = {}; S.plan[(dia||0) + "|Almuerzo"] = {rec:"qa13-c-r", porciones:p}; guardar("plan"); COMPRA_MEMO = null; SUBVISTA = null; TAB = "compras"; render(); };
  window.__clic = sel => { SUBVISTA = null; TAB = "compras"; render(); const b = document.querySelector(sel); if(!b) return false; b.click(); return true; };
  window.__lin = () => { COMPRA_MEMO = null; SUBVISTA = null; TAB = "compras"; render(); const l = LISTA_ULT || {};
    const items = []; for(const [, xs] of (l.cats || [])) xs.filter(y=>y.a && y.a.id==="qa13-c-ar").forEach(y=>items.push({g: Math.round(y.g||0), costo: y.costo==null ? null : Math.round(y.costo), extra: !!y.extra}));
    const bx = document.querySelector('[data-marca-extra="qa13-c-ar"]'), bm = document.querySelector('[data-marca="qa13-c-ar"]');
    const cs = listaCompromisos().filter(c=>c.alim==="qa13-c-ar"), cot = cotizaPlan(S.plan), rc = resumenCompra(), f = finanzasSemana(compraEstimadaSemana());
    return {pendiente: l.pendiente==null ? null : Math.round(l.pendiente), pendienteSinPrecio: l.pendienteSinPrecio || 0, total: l.total==null ? null : Math.round(l.total), items,
      botonExtra: bx ? {g: n(bx.dataset.marcaG)} : null, botonMarca: bm ? bm.textContent.trim() : null, marcado: (S.compras.marcados||[]).includes("qa13-c-ar"),
      comps: cs.map(c=>({id:c.id, g:c.g, monto:c.monto, anulado:!!c.anulado, lote:c.lote||null})), lotes: (S.despensa||[]).filter(d=>d.alim==="qa13-c-ar").map(d=>({id:d.id, cant:d.cantidad, ini:d.cantidadInicial, vence:d.vence||null})),
      cotiza: cot.desembolso, resumen: {total: Math.round(rc.total), confirmada: Math.round(rc.confirmada)}, finPendiente: f && f.pendiente!=null ? Math.round(f.pendiente) : null,
      finMarcado: f && f.marcadoSinPago!=null ? Math.round(f.marcadoSinPago) : null, nCompromisos: (f && f.compromisos || []).length}; };
  `;
  const prep = p => p.evaluate(P=>(0,eval)(P), PREP);
  const abiertos = r => r.comps.filter(c=>!c.anulado);
  return {
  async "LIN-R13"(nav, base){
    const cs = [], act = {};
    const {ctx, pag, errores} = await abre(nav, base); await prep(pag);
    const ev = (fn, arg) => pag.evaluate(fn, arg);
    // 4.1 repro exacto del mandato
    await paso(cs, "4.1 se compró 100 g (1 envase de 100 g a $500) y el plan pasa a necesitar 500 g: faltan 400 g → desembolso adicional $2.000 (lista, cotización del plan y finanzas)", async ()=>{
      await ev(()=>__l13()); const r0 = await ev(()=>__lin()); const ok0 = await ev(()=>__clic('[data-marca="qa13-c-ar"]')); await espera(150); const r1 = await ev(()=>__lin());
      await ev(()=>__porciones(5)); const r = await ev(()=>__lin()); act.c41 = {r0, ok0, r1, r};
      return {ok: r0.pendiente===500 && ok0 && r1.pendiente===0 && abiertos(r1).length===1 && r.pendiente===2000 && r.cotiza===2000 && r.finPendiente===2000 && !!r.botonExtra && r.botonExtra.g===400
        && r.items.some(x=>x.extra && x.g===400 && x.costo===2000) && r.marcado, det: act.c41}; });
    // 4.2 comprar lo adicional con su botón: otra compra (otro compromiso, otro lote), sin repetir la primera
    await paso(cs, "4.2 comprar lo adicional (botón real): un SEGUNDO compromiso de $2.000 con su propio lote de 400 g; el primero ($500, 100 g) no cambia; pendiente $0; lo comprometido suma $2.500 (no se duplica)", async ()=>{
      const ok = await ev(()=>__clic('[data-marca-extra="qa13-c-ar"]')); await espera(150); const r = await ev(()=>__lin()); act.c42 = {ok, r};
      const a = abiertos(r).sort((x, y)=>x.monto - y.monto);
      return {ok: ok && r.pendiente===0 && a.length===2 && a[0].monto===500 && a[0].g===100 && a[1].monto===2000 && a[1].g===400 && a[0].lote && a[1].lote && a[0].lote!==a[1].lote
        && r.lotes.length===2 && r.finMarcado===2500 && !r.botonExtra, det: r}; });
    // 4.3 compras repetidas: el plan sube otra vez
    await paso(cs, "4.3 el plan sube a 900 g: faltan 400 g más ($2.000); al comprarlos quedan TRES compras separadas ($500 + $2.000 + $2.000)", async ()=>{
      await ev(()=>__porciones(9)); const r1 = await ev(()=>__lin()); const ok = await ev(()=>__clic('[data-marca-extra="qa13-c-ar"]')); await espera(150); const r2 = await ev(()=>__lin());
      act.c43 = {r1, ok, r2}; const a = abiertos(r2);
      return {ok: r1.pendiente===2000 && r1.botonExtra && r1.botonExtra.g===400 && ok && r2.pendiente===0 && a.length===3 && new Set(a.map(c=>c.id)).size===3 && new Set(a.map(c=>c.lote)).size===3 && r2.finMarcado===4500, det: act.c43}; });
    // 4.4 deshacer: solo la última compra (si no se usó); la marca sigue por las otras
    await paso(cs, "4.4 «Deshacer» con varias compras: anula SOLO la última (sin usar), la marca sigue por las otras dos y vuelve a faltar 400 g ($2.000)", async ()=>{
      const ok = await ev(()=>__clic('[data-marca="qa13-c-ar"]')); await espera(150); const r = await ev(()=>__lin()); act.c44 = {ok, r};
      return {ok: ok && r.marcado && abiertos(r).length===2 && r.comps.filter(c=>c.anulado).length===1 && r.lotes.length===2 && r.pendiente===2000, det: r}; });
    // 4.5 menos porciones: lo comprado sobra, nada adicional
    await paso(cs, "4.5 control: MENOS porciones (necesita 50 g tras comprar 100 g): no falta nada, la marca y su compra siguen", async ()=>{
      await ev(()=>__l13()); await ev(()=>__clic('[data-marca="qa13-c-ar"]')); await espera(150); await ev(()=>{ S.recetas.find(r=>r.id==="qa13-c-r").ing[0].g = 50; guardar("recetas"); });
      const r = await ev(()=>__lin()); act.c45 = r; return {ok: r.pendiente===0 && !r.botonExtra && r.marcado && abiertos(r).length===1, det: r}; });
    // 4.6 lote consumido en parte (comida del plan ya cocinada): no se vuelve a pedir lo que ya se comió
    await paso(cs, "4.6 el lote comprado (100 g) se consumió en parte (60 g, para la comida del plan): no se pide de nuevo; si el plan sube a 300 g faltan 200 g ($1.000), no 260 g", async ()=>{
      await ev(()=>__l13()); await ev(()=>__clic('[data-marca="qa13-c-ar"]')); await espera(150);
      /* 14.ª ronda (R13-AUD B.7): antes se bajaba la cantidad del lote a mano (l.cantidad = 40), lo que en la app no se distingue
         de un consumo FUERA del plan o de una corrección; ahora se cocina la comida del plan con el botón real («Descontar de
         la despensa», 0,6 porciones = 60 g), que deja anotado que ese consumo fue para esa comida. El esperado no cambia. */
      await ev(()=>{ const a0 = window.avisa; window.avisa = ()=>{}; try{ TAB = "recetas"; SUBVISTA = null; RECETA_ABIERTA = "qa13-c-r"; PORCIONES_VISTA = 0.6; render(); document.querySelector("#descuenta-desp").click(); }
        finally{ window.avisa = a0; RECETA_ABIERTA = null; PORCIONES_VISTA = null; TAB = "compras"; render(); } });
      const r1 = await ev(()=>__lin()); await ev(()=>__porciones(3)); const r2 = await ev(()=>__lin()); act.c46 = {r1, r2};
      return {ok: r1.pendiente===0 && !r1.botonExtra && r2.pendiente===1000 && r2.botonExtra && r2.botonExtra.g===200, det: act.c46}; });
    // 4.7 vencimiento: lo comprado vence antes de la comida → esa comida necesita otra compra
    await paso(cs, "4.7 lo comprado VENCE antes de la comida (jueves): esa comida vuelve a necesitar 100 g ($500)", async ()=>{
      await ev(()=>__l13({dia:3})); await ev(()=>__clic('[data-marca="qa13-c-ar"]')); await espera(150);
      await ev(()=>{ const l = S.despensa.find(d=>d.alim==="qa13-c-ar"); l.vence = F3.sumaDias(lunesISO(FECHA), 1); guardar("despensa"); });
      const r = await ev(()=>__lin()); act.c47 = r; return {ok: r.pendiente===500 && r.botonExtra && r.botonExtra.g===100, det: r}; });
    // 4.8 envases distintos: 250 g a $1.000; se compró 1 envase (250 g) para 100 g; el plan pasa a 500 g → faltan 250 g → 1 envase
    await paso(cs, "4.8 envase de 250 g a $1.000: la compra de 100 g trajo 250 g; con 500 g faltan 250 g → 1 envase más ($1.000), no 2", async ()=>{
      await ev(()=>__l13({precios:[{tienda:"Jumbo", precio:1000, cant:0.25}]})); await ev(()=>__clic('[data-marca="qa13-c-ar"]')); await espera(150); const r0 = await ev(()=>__lin());
      await ev(()=>__porciones(5)); const r = await ev(()=>__lin()); act.c48 = {r0, r};
      return {ok: r0.comps.length===1 && r0.comps[0].g===250 && r.pendiente===1000 && r.botonExtra && r.botonExtra.g===250, det: act.c48}; });
    // 4.9 granel (precio por kilo en feria): 400 g adicionales a $3.000/kg = $1.200
    await paso(cs, "4.9 a granel ($3.000/kg): comprados 100 g, el plan pasa a 500 g → faltan 400 g = $1.200", async ()=>{
      await ev(()=>__l13({precios:[{tienda:"Feria (prom. Temuco)", tipo:"ref", origen:"odepa", precio:3000, cant:1}]})); await ev(()=>__clic('[data-marca="qa13-c-ar"]')); await espera(150); const r0 = await ev(()=>__lin());
      await ev(()=>__porciones(5)); const r = await ev(()=>__lin()); act.c49 = {r0, r};
      return {ok: r0.pendiente===0 && r.pendiente===1200 && r.botonExtra && r.botonExtra.g===400, det: act.c49}; });
    // 4.10 cambio de supermercado para lo adicional
    await paso(cs, "4.10 se compró en Jumbo ($500 / 100 g); para lo adicional se elige Unimarc ($400 / 100 g): faltan 400 g = $1.600 en Unimarc; la compra de Jumbo sigue siendo de $500", async ()=>{
      await ev(()=>__l13({precios:[{tienda:"Jumbo", precio:500, cant:0.1}, {tienda:"Unimarc", precio:400, cant:0.1}]}));
      await ev(()=>{ S.compras.tiendaItem = {"qa13-c-ar":"Jumbo"}; guardar("compras"); }); await ev(()=>__clic('[data-marca="qa13-c-ar"]')); await espera(150); const r0 = await ev(()=>__lin());
      await ev(()=>{ S.compras.tiendaItem = {"qa13-c-ar":"Unimarc"}; guardar("compras"); __porciones(5); }); const r = await ev(()=>__lin()); act.c410 = {r0, r};
      return {ok: r0.comps.length===1 && r0.comps[0].monto===500 && r.pendiente===1600 && r.comps.filter(c=>!c.anulado).length===1 && r.comps[0].monto===500, det: act.c410}; });
    // 4.11 control: sin cambios en el plan, marcar no deja nada pendiente ni duplica
    await paso(cs, "4.11 control: marcar sin cambiar el plan deja $0 pendiente y UNA compra; recargar la lista no crea otra", async ()=>{
      await ev(()=>__l13()); await ev(()=>__clic('[data-marca="qa13-c-ar"]')); await espera(150); const r1 = await ev(()=>__lin()); const r2 = await ev(()=>__lin()); act.c411 = {r1, r2};
      return {ok: r1.pendiente===0 && r2.pendiente===0 && abiertos(r2).length===1 && r2.lotes.length===1 && !r2.botonExtra, det: act.c411}; });
    // 4.12 «Anotar lo que pagaste» (conciliación real) con una línea «falta comprar»: el pago cubre SOLO lo adicional
    await paso(cs, "4.12 conciliación real («Anotar lo que pagaste», $2.000) con 400 g que faltan: crea UNA compra de 400 g con ese pago; la primera ($500) no recibe el pago ni se repite", async ()=>{
      await ev(()=>__l13()); await ev(()=>__clic('[data-marca="qa13-c-ar"]')); await espera(150); await ev(()=>__porciones(5)); const r0 = await ev(()=>__lin());
      const ok = await ev(()=>{ SUBVISTA = null; TAB = "compras"; render(); modalConcilia(); const m = document.querySelector("#cc-monto"); if(!m) return false; m.value = "2.000"; document.querySelector("#cc-ok").click(); return true; });
      await espera(300); await ev(()=>cierraModal()); const r = await ev(()=>__lin());
      const pagos = await ev(()=>listaCompromisos().filter(c=>c.alim==="qa13-c-ar" && !c.anulado).map(c=>({g:c.g, monto:c.monto, pagos: pagosDe(c).map(p=>p.monto)})));
      act.c412 = {r0, ok, r, pagos}; const a = pagos.slice().sort((x, y)=>x.g - y.g);
      return {ok: r0.pendiente===2000 && ok && r.pendiente===0 && a.length===2 && a[0].g===100 && a[0].pagos.length===0 && a[1].g===400 && a[1].monto===2000 && a[1].pagos.length===1 && a[1].pagos[0]===2000 && r.lotes.length===2, det: act.c412}; });
    if(errores.length) cs.push(chk("4.x sin errores de página", false, errores.slice(0, 3)));
    await ctx.close();
    return {checks: cs, actual: act};
  }};
};
