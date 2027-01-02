// R7-08 (reserva una sola vez) · R7-09 (gastos desconocidos) · R7-10 (gratis) · R7-11 (contratos numéricos)
// Todas las cifras esperadas se calculan AQUÍ (en la prueba), no se copian de la app.
export default h => {
  const {abre, recarga, chk, paso, pasoReq, espera, sync, dosEquipos, equipoNuevo, cierra, ronda} = h;
  // estado financiero como lo ven el motor y CADA pantalla (Semana, Compras, Presupuesto) + menú barato y menú por tienda (motor de alternativas)
  const MIRA = () => { const out = {motor: null, pantallas: {}};
    const f = finanzasSemana(); out.motor = {estado: f.estado, bruto: f.bruto, reserva: f.reserva, operativo: f.operativo, pagos: f.pagosConfirmados, compromisos: f.compromisos,
      futura: f.compraFutura, total: f.totalComprometido, saldo: f.saldoOperativo, exceso: f.exceso, excesoMin: f.excesoMin, exacto: f.exacto, reservaInvalida: f.reservaInvalida, gastosDesc: f.gastosDesconocidos};
    for(const [v, tab] of [["semana","semana"],["compras","compras"],["presupuesto","presupuesto"]]){ SUBVISTA = null; ir(tab); render();
      const q = s => document.querySelector("#vista " + s);
      const e = q("[data-fin-estado]"), op = q("[data-fin-operativo]"), res = q("[data-fin-reserva]"), tot = q("[data-fin-total]");
      out.pantallas[v] = e ? {estado: e.dataset.finEstado, exceso: Number(e.dataset.finExceso), operativo: op ? (op.dataset.finOperativo==="" ? null : Number(op.dataset.finOperativo)) : undefined,
        reserva: res ? (res.dataset.finReserva==="" ? null : Number(res.dataset.finReserva)) : undefined, total: tot ? (tot.dataset.finTotal==="" ? null : Number(tot.dataset.finTotal)) : undefined,
        invalida: !!q("[data-reserva-invalida]")} : null; }
    return out; };
  const alt = (monto, desc) => { const a = F3.finanzasAlternativa(finanzasSemana(), monto, desc || 0); const e = estadoAlternativa({menuBarato:false}, monto, desc || 0);
    return {estado: a.estado, total: a.totalComprometido, exceso: a.exceso, excesoMin: a.excesoMin, operativo: a.operativo, reserva: a.reserva, dentro: a.estado==="dentro", estadoAlt: e.estado}; };
  const PREP = ([reserva, presupuesto]) => { __semana20(); S.compras = {marcados:[], quitados:[], compromisos:[]}; S.prefs.presupuesto = presupuesto; S.prefs.sinLimite = presupuesto==null; S.prefs.presOrigen = null;
    S.prefs.gastos = []; S.prefs.gastosInvalidos = []; S.prefs.boletasRevision = []; if(reserva===undefined) delete S.prefs.reserva; else S.prefs.reserva = reserva;
    __alim({id:"qa-f8", nombre:"Queso QA 8", cat:"Lácteos", kcal:350, prot:25}); guardar("plan","prefs","compras","alimentos","recetas","precios"); COMPRA_MEMO = null; };
  // estado del precio por COMPORTAMIENTO (si la versión probada no tiene contratoPrecio, se deduce de precioRegistro)
  const CP = `window.__cp = p => typeof contratoPrecio==="function" ? contratoPrecio(p) : (v => ({estado: v===0 ? "gratis" : v==null ? "desconocido" : "conocido", valor: v}))(precioRegistro(p));`;
  return {
  async "FIN-R8"(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = [], act = {};
    const cp = p => p.addScriptTag({content: CP}); await cp(pag);
    const PEND = 20000;   // __semana20: 7 almuerzos de 140 g de un producto de $20.000 el kilo → 1 envase de 1 kg (calculado: ceil(980/1000) = 1)
    // ── Caso obligatorio 1 (reserva 0 %) ──
    const C1 = {bruto: 40000, pag: 30000, comp: 8000, alt: 5000}; C1.total = C1.pag + C1.comp + C1.alt; C1.exceso = C1.total - C1.bruto; C1.pant = C1.pag + C1.comp + PEND - C1.bruto;
    await paso(cs, `R7-08 · caso 1: bruto ${C1.bruto}, reserva 0 %, pagado ${C1.pag}, compromisos ${C1.comp}, alternativa ${C1.alt} → total ${C1.total}, exceso ${C1.exceso}, fuera del límite y alternativa no factible; las 3 pantallas (con el plan vigente, $${PEND} pendientes) muestran exceso ${C1.pant}`, async ()=>{
      await pag.evaluate(PREP, [0, C1.bruto]);
      const r = await pag.evaluate(([c, M, A])=>{ registraGasto({fecha:hoyISO(), tienda:"QA", monto:c.pag, origen:"manual", ref:"pago|QA8|C1", historial:[]}); creaCompromiso("qa-f8", 500, c.comp, "marcado"); S.compras.marcados = ["qa-f8"];
        guardar("prefs","compras"); COMPRA_MEMO = null; return {alt: (0,eval)("("+A+")")(c.alt), vista: (0,eval)("("+M+")")()}; }, [C1, String(MIRA), String(alt)]);
      act.c1 = r; const ps = Object.values(r.vista.pantallas).filter(Boolean);
      return {ok: r.alt.total===C1.total && r.alt.exceso===C1.exceso && r.alt.estado==="excede" && r.alt.estadoAlt!=="apto" && ps.length===3 && ps.every(p=>p.estado==="excede" && p.exceso===C1.pant), det: r}; });
    // ── Caso obligatorio 2 (reserva 10 %) ──
    const C2 = {bruto: 40000, pct: 10, pag: 30000, alt: 7000}; C2.reserva = C2.bruto*C2.pct/100; C2.oper = C2.bruto - C2.reserva; C2.total = C2.pag + C2.alt; C2.exceso = C2.total - C2.oper; C2.pant = C2.pag + PEND - C2.oper;
    await paso(cs, `R7-08 · caso 2: bruto ${C2.bruto}, reserva ${C2.pct} % = ${C2.reserva}, operativo ${C2.oper}, pagos ${C2.pag}, alternativa ${C2.alt} → total ${C2.total}, exceso ${C2.exceso} sobre el operativo (no «dentro»); la reserva y el operativo se ven en Semana, Compras y Presupuesto`, async ()=>{
      await pag.evaluate(PREP, [C2.pct, C2.bruto]);
      const r = await pag.evaluate(([c, M, A])=>{ registraGasto({fecha:hoyISO(), tienda:"QA", monto:c.pag, origen:"manual", ref:"pago|QA8|C2", historial:[]}); guardar("prefs"); COMPRA_MEMO = null;
        return {alt: (0,eval)("("+A+")")(c.alt), vista: (0,eval)("("+M+")")()}; }, [C2, String(MIRA), String(alt)]);
      act.c2 = r; const ps = Object.values(r.vista.pantallas).filter(Boolean);
      return {ok: r.alt.total===C2.total && r.alt.exceso===C2.exceso && r.alt.operativo===C2.oper && r.alt.reserva===C2.reserva && !r.alt.dentro && r.alt.estadoAlt!=="apto"
        && r.vista.motor.reserva===C2.reserva && r.vista.motor.operativo===C2.oper && ps.length===3 && ps.every(p=>p.estado==="excede" && p.exceso===C2.pant && p.operativo===C2.oper && p.reserva===C2.reserva), det: r}; });
    // ── variantes ──
    const V = [
      {n:"reserva 0 %", pct:0, bruto:40000, pag:30000, alt:5000, esperado: x=>x.alt.estado==="dentro" && x.alt.total===35000 && x.alt.operativo===40000},
      {n:"reserva 100 %", pct:100, bruto:40000, pag:0, alt:1, esperado: x=>x.alt.estado==="excede" && x.alt.operativo===0 && x.alt.exceso===1},
      {n:"reserva desconocida (texto ilegible)", pct:"abc", bruto:40000, pag:0, alt:1000, esperado: x=>x.alt.estado==="no_verificable" && x.vista.motor.reservaInvalida===true && Object.values(x.vista.pantallas).filter(Boolean).every(p=>p.estado==="no_verificable")},
      {n:"reserva inválida (150 %)", pct:150, bruto:40000, pag:0, alt:1000, esperado: x=>x.alt.estado==="no_verificable" && x.vista.motor.reservaInvalida===true},
      {n:"reserva inválida (−5 %)", pct:-5, bruto:40000, pag:0, alt:1000, esperado: x=>x.alt.estado==="no_verificable"},
      {n:"presupuesto cero (reserva 10 %)", pct:10, bruto:0, pag:0, alt:1000, esperado: x=>x.alt.estado==="excede" && x.alt.exceso===1000 && x.alt.operativo===0},
      {n:"sin límite (reserva 10 % no aplica)", pct:10, bruto:null, pag:30000, alt:5000, esperado: x=>x.alt.estado==="sin_limite" && x.vista.motor.estado==="sin_limite"},
      {n:"reserva sin elegir = 0 % (no se inventa una reserva que la persona no eligió)", pct:undefined, bruto:40000, pag:30000, alt:7000, esperado: x=>x.alt.operativo===40000 && x.alt.estado==="dentro" && x.alt.reserva===0},
    ];
    for(const v of V){ await paso(cs, `R7-08 · ${v.n}: bruto ${v.bruto}, pagado ${v.pag}, alternativa ${v.alt}`, async ()=>{
      await pag.evaluate(PREP, [v.pct, v.bruto]);
      const r = await pag.evaluate(([c, M, A])=>{ if(c.pag) registraGasto({fecha:hoyISO(), tienda:"QA", monto:c.pag, origen:"manual", ref:"pago|QA8|V"+c.n, historial:[]}); guardar("prefs"); COMPRA_MEMO = null;
        return {alt: (0,eval)("("+A+")")(c.alt), vista: (0,eval)("("+M+")")()}; }, [{pag:v.pag, alt:v.alt, n:v.n}, String(MIRA), String(alt)]);
      (act.var = act.var || {})[v.n] = r; return {ok: !!v.esperado(r), det: r}; }); }
    // reserva (dinero apartado, la elige la persona) ≠ meta del planificador (apunta bajo el máximo; sin elegir 90 %)
    for(const c of [{n:"sin elegir", pct:undefined, metaPct:10, resPct:0}, {n:"elegida 15 %", pct:15, metaPct:15, resPct:15}, {n:"elegida 0 %", pct:0, metaPct:0, resPct:0}]){
      await paso(cs, `R7-08 · reserva ${c.n} con máximo 40.000: el motor aparta ${c.resPct} % (operativo ${40000 - 40000*c.resPct/100}) y el planificador apunta a ${40000*(1-c.metaPct/100)} (una sola regla por concepto, en todas las pantallas)`, async ()=>{
        await pag.evaluate(PREP, [c.pct, 40000]);
        const r = await pag.evaluate(M=>{ const plan = planificaSemana("equilibrado"); return {objetivo: plan && plan.resumen ? plan.resumen.objetivo : undefined, bebida: n(S.prefs.bebCosto) || 0, vista: (0,eval)("("+M+")")()}; }, String(MIRA));
        const operEsp = 40000 - Math.round(40000*c.resPct/100), metaEsp = 40000*(1-c.metaPct/100) - r.bebida;
        const ps = Object.values(r.vista.pantallas).filter(Boolean);
        return {ok: r.vista.motor.operativo===operEsp && r.vista.motor.reserva===Math.round(40000*c.resPct/100) && ps.length===3 && ps.every(p=>p.operativo===operEsp || (c.resPct===0 && p.operativo===undefined && p.reserva===undefined))   // sin reserva, Semana y Compras no desglosan (operativo = bruto)
          && ps.some(p=>p.operativo===operEsp) && typeof r.objetivo==="number" && Math.abs(r.objetivo - Math.max(0, metaEsp)) < 1, det: {operEsp, metaEsp, r}}; }); }
    // semana derivada de presupuestos mensuales (reserva ya apartada en el mes) y semana que cruza dos meses con reservas distintas
    await paso(cs, "R7-08 · semana tomada del presupuesto MENSUAL (reserva del mes ya apartada): la reserva semanal NO se resta otra vez; semana lun 28-dic-2026 a dom 3-ene-2027 con dic 31.000 (0 %) y ene 31.000 (10 %) → 4×1.000 + 3×900 = 6.700", async ()=>{
      // diciembre: 31.000 sin reserva → 1.000 por día; enero: 31.000 − 10 % = 27.900 / 31 días = 900 por día (calculado aquí)
      const esperado = 4*Math.floor(31000/31) + 3*Math.floor((31000 - 3100)/31);
      await pag.clock.setSystemTime(new Date("2026-12-30T10:00:00-03:00"));
      const r = await pag.evaluate(([M, A])=>{ FECHA = hoyISO(); __semana20(); S.prefs.reserva = 10; S.prefs.presMeses = {"2026-12": {monto:31000, reserva:0}, "2027-01": {monto:31000, reserva:10}};
        const m = maxSemanaDesdeMeses(lunesISO(FECHA)); S.prefs.presupuesto = m.monto; S.prefs.presOrigen = {tipo:"meses", lunes: lunesISO(FECHA), partes: m.partes, monto: m.monto}; guardar("prefs"); COMPRA_MEMO = null;
        return {max: m.monto, rs: reservaSemanal(), alt: (0,eval)("("+A+")")(0), vista: (0,eval)("("+M+")")()}; }, [String(MIRA), String(alt)]);
      await pag.clock.setSystemTime(new Date(h.RELOJ)); await pag.evaluate(()=>{ FECHA = hoyISO(); });
      act.meses = r; return {ok: r.max===esperado && r.rs===0 && r.alt.operativo===esperado && r.vista.motor.reserva===0, det: {esperado, ...r}}; });
    await paso(cs, "R7-08 · cambio de reserva con el plan ya guardado (0 % → 20 %): Semana, Compras y Presupuesto y el menú barato usan el nuevo operativo (32.000) sin rearmar el plan", async ()=>{
      await pag.evaluate(PREP, [0, 40000]);
      const r = await pag.evaluate(([M, A])=>{ const a0 = (0,eval)("("+A+")")(0); S.prefs.reserva = 20; guardar("prefs"); const a1 = (0,eval)("("+A+")")(0); return {a0, a1, vista: (0,eval)("("+M+")")()}; }, [String(MIRA), String(alt)]);
      act.cambio = r; const ps = Object.values(r.vista.pantallas).filter(Boolean);
      return {ok: r.a0.operativo===40000 && r.a1.operativo===32000 && ps.length===3 && ps.every(p=>p.operativo===32000), det: r}; });
    await paso(cs, "R7-08 · compromiso vinculado a una boleta ANULADA: no cuenta como pagado; vuelve a ser compromiso por revisar y el estado no es «dentro»", async ()=>{
      await pag.evaluate(PREP, [10, 40000]);
      const r = await pag.evaluate(()=>{ registraGasto({fecha:hoyISO(), tienda:"QA", monto:6000, origen:"boleta", ref:"boleta|QA8|AN", boleta:{clave:"boleta|QA8|AN"}, historial:[]});
        const c = creaCompromiso("qa-f8", 500, 6000, "marcado"); S.compras.marcados = ["qa-f8"]; (typeof vinculaPagoComp==="function" ? vinculaPagoComp(c.id, "boleta|QA8|AN") : vinculaPago("qa-f8", "boleta|QA8|AN"));
        const f0 = finanzasSemana(); anulaGasto(gastos().find(x=>x.ref==="boleta|QA8|AN").id, true); guardar("prefs","compras"); COMPRA_MEMO = null; const f1 = finanzasSemana();
        return {antes: {pag: f0.pagosConfirmados, comp: f0.compromisos}, despues: {pag: f1.pagosConfirmados, estado: f1.estado, revision: f1.compromisosRevision, exacto: f1.exacto}}; });
      act.anulada = r; return {ok: r.antes.pag===6000 && r.despues.pag===0 && r.despues.estado!=="dentro" && r.despues.exacto===false, det: r}; });

    // ── R7-09: gastos con monto desconocido ──
    await paso(cs, "R7-09 · gasto IMPORTADO con monto ilegible («doce mil»): conserva id, fecha y procedencia, monto NULL (no 0), queda por revisar; no suma como pagado pero el período deja de ser exacto en motor y pantallas; sobrevive a la recarga", async ()=>{
      await pag.evaluate(PREP, [0, 40000]);
      await pag.evaluate(()=>{ S.prefs.gastos = [{id:"qa-gi1", fecha:hoyISO(), tienda:"QA", monto:"doce mil", origen:"importado", historial:[{tipo:"anotada", t:1}]}]; saneaDinero(); guardar("prefs"); });
      await recarga(pag); await cp(pag);
      const r = await pag.evaluate(M=>{ const g = (S.prefs.gastosInvalidos||[]).find(x=>x.id==="qa-gi1"); return {g: g && {monto: g.monto, fecha: g.fecha, origen: g.origen, porRevisar: g.porRevisar, original: g.montoOriginal, hist: (g.historial||[]).length},
        enGastos: gastos().some(x=>x.id==="qa-gi1"), vista: (0,eval)("("+M+")")()}; }, String(MIRA));
      act.gi1 = r; const ps = Object.values(r.vista.pantallas).filter(Boolean);
      return {ok: r.g && r.g.monto===null && r.g.fecha && r.g.origen==="importado" && r.g.porRevisar===true && r.g.original==="doce mil" && r.g.hist===1 && !r.enGastos
        && r.vista.motor.pagos===0 && r.vista.motor.exacto===false && r.vista.motor.estado!=="dentro" && ps.length===3 && ps.every(p=>p.estado!=="dentro"), det: r}; });
    await pasoReq(cs, pag, ["corrigeGastoInvalido","fechaGastoInvalido","marcaGastoInvalido"], "R7-09 · el mismo gasto con FECHA ilegible: no se inventa un mes (fecha null, original guardada); ningún período queda exacto; asignar fecha + corregir monto (12.000) lo vuelve un pago confirmado con su historial; anular y restaurar quedan anotados", async ()=>{
      await pag.evaluate(PREP, [0, 40000]); await pag.evaluate(()=>{ S.plan = {}; guardar("plan"); COMPRA_MEMO = null; });
      const r = await pag.evaluate(()=>{ S.prefs.gastos = [{id:"qa-gi2", fecha:"ayer", tienda:"QA", monto:NaN, origen:"boleta"}]; saneaDinero(); guardar("prefs");
        const g0 = JSON.parse(JSON.stringify(S.prefs.gastosInvalidos.find(x=>x.id==="qa-gi2"))); const f0 = finanzasSemana();
        const sinFecha = corrigeGastoInvalido("qa-gi2", "12.000"); fechaGastoInvalido("qa-gi2", hoyISO());
        const an = marcaGastoInvalido("qa-gi2", true), fAn = finanzasSemana(); marcaGastoInvalido("qa-gi2", false);
        const cor = corrigeGastoInvalido("qa-gi2", "12.000"); COMPRA_MEMO = null; const f1 = finanzasSemana(), g1 = gastos().find(x=>x.id==="qa-gi2");
        return {g0: {fecha: g0.fecha, fechaOriginal: g0.fechaOriginal, monto: g0.monto}, f0: {exacto: f0.exacto, estado: f0.estado, sinFecha: f0.gastosSinFecha}, sinFecha, anulado: {an, desc: fAn.gastosDesconocidos},
          cor, f1: {pag: f1.pagosConfirmados, exacto: f1.exacto, estado: f1.estado}, hist: g1 && g1.historial.map(x=>x.tipo)}; });
      await recarga(pag); await cp(pag); const r2 = await pag.evaluate(()=>{ const g = gastos().find(x=>x.id==="qa-gi2"); return g && {monto: g.monto, hist: g.historial.map(x=>x.tipo)}; });
      act.gi2 = {...r, recarga: r2};
      return {ok: r.g0.fecha===null && r.g0.fechaOriginal==="ayer" && r.g0.monto===null && r.f0.exacto===false && r.f0.sinFecha===1 && r.sinFecha.ok===false && r.anulado.an===true && r.anulado.desc===0
        && r.cor.ok===true && r.f1.pag===12000 && r.f1.exacto===true && r.hist.includes("anulación") && r.hist.includes("restauración") && r.hist.includes("corrección") && r2 && r2.monto===12000, det: act.gi2}; });
    await paso(cs, "R7-09 · un gasto que llega por SINCRONIZACIÓN con monto null no es un pago de $0: el período queda incompleto (no exacto)", async ()=>{
      await pag.evaluate(PREP, [0, 40000]); await pag.evaluate(()=>{ S.plan = {}; guardar("plan"); COMPRA_MEMO = null; });
      const r = await pag.evaluate(()=>{ S.prefs.gastos = [{id:"qa-gi3", fecha:hoyISO(), tienda:"QA", monto:null, origen:"sync", historial:[]}]; aplicaSeccion("prefs", S.prefs); const f = finanzasSemana();
        return {estado: f.estado, exacto: f.exacto, pag: f.pagosConfirmados, desc: f.gastosDesconocidos}; });
      act.gi3 = r; return {ok: r.exacto===false && r.estado!=="dentro" && r.pag===0 && r.desc>=1, det: r}; });
    await paso(cs, "R7-09 · un pago CONFIRMADO cuyo monto se corrige a un valor inválido (−500): no se acepta; el pago sigue con su monto anterior", async ()=>{
      await pag.evaluate(PREP, [0, 40000]);
      const r = await pag.evaluate(()=>{ registraGasto({fecha:hoyISO(), tienda:"QA", monto:9000, origen:"boleta", ref:"boleta|QA8|CO", boleta:{clave:"boleta|QA8|CO"}, historial:[]}); const g = gastos().find(x=>x.ref==="boleta|QA8|CO");
        let err = null; try{ aplicaBoleta({idB:{clave:"boleta|QA8|CO"}, fecha:hoyISO(), tienda:"QA", monto:-500, lineas:[]}, "correccion", {id:g.id}); }catch(e){ err = String(e.message); }
        return {monto: gastos().find(x=>x.ref==="boleta|QA8|CO").monto, pag: finanzasSemana().pagosConfirmados, err}; });
      act.gi4 = r; return {ok: r.monto===9000 && r.pag===9000, det: r}; });

    // ── R7-10: gratis ──
    const GR = {A:{precio:0, gratis:true}, B:{precio:0}, C:{precio:null}, D:{precio:1500, gratis:true}};
    await paso(cs, "R7-10 · A (0 + gratis) = costo conocido $0 · B (0 sin gratis) = desconocido · C (null) = desconocido · D (gratis + $1.500) = contradictorio → desconocido por revisar; la limpieza (saneaDinero) conserva A y D", async ()=>{
      const r = await pag.evaluate(G=>{ __alim({id:"qa-g10", nombre:"Perejil QA regalado", cat:"Verduras", kcal:30, prot:3});
        const una = (k, x) => { S.precios = S.precios.filter(p=>p.alim!=="qa-g10").concat(Object.assign({id:"qa-g10-"+k, alim:"qa-g10", tienda:"Feria Pinto", tipo:"pag", cant:1, unidad:"kg", fecha:hoyISO(), merma:0, mermaTipo:"pct"}, x));
          S.prefs.preciosInvalidos = []; saneaDinero(); const p = S.precios.find(y=>y.id==="qa-g10-"+k);
          return {conservado: !!p, contrato: p ? __cp(p).estado : null, cpg: p ? costoPorGramo(p) : null, opciones: opcionesCompra("qa-g10", 100).map(o=>o.costo), conflicto: p ? !!p.precioConflicto : null}; };
        return Object.fromEntries(Object.entries(G).map(([k, x])=>[k, una(k, x)])); }, GR);
      act.gratis = r;
      return {ok: r.A.conservado && r.A.contrato==="gratis" && r.A.cpg===0 && r.A.opciones[0]===0 && r.B.cpg===null && r.C.cpg===null && r.D.conservado && r.D.contrato==="contradictorio" && r.D.cpg===null && r.D.conflicto===true, det: r}; });
    await paso(cs, "R7-10 · E (guardar y recargar) y F (exportar el respaldo e importarlo en un equipo limpio): el gratis sigue siendo gratis ($0 conocido) y el contradictorio sigue por revisar", async ()=>{
      await pag.evaluate(()=>{ __alim({id:"qa-g10", nombre:"Perejil QA regalado", cat:"Verduras", kcal:30, prot:3}); S.precios = S.precios.filter(p=>p.alim!=="qa-g10" && p.alim!=="qa-g10d").concat(
        {id:"qa-g10-A", alim:"qa-g10", tienda:"Feria Pinto", tipo:"pag", precio:0, gratis:true, cant:1, unidad:"kg", fecha:hoyISO(), merma:0, mermaTipo:"pct"},
        {id:"qa-g10-D", alim:"qa-g10d", tienda:"Feria Pinto", tipo:"pag", precio:1500, gratis:true, cant:1, unidad:"kg", fecha:hoyISO(), merma:0, mermaTipo:"pct"}); guardar("precios","alimentos"); });
      await recarga(pag); await cp(pag);
      const e = await pag.evaluate(()=>{ saneaDinero(); const a = S.precios.find(p=>p.id==="qa-g10-A"), d = S.precios.find(p=>p.id==="qa-g10-D"); return {A: a && __cp(a).estado, D: d && __cp(d).estado}; });
      // el mismo formato que arma el botón «Exportar respaldo» (todas las CLAVES de S)
      const resp = await pag.evaluate(()=>{ const datos = {}; CLAVES.forEach(k=>datos[k]=S[k]); return JSON.stringify({version:"0.1", fecha:hoyISO(), datos}); }).catch(()=>null);
      const N = await abre(nav, base); await cp(N.pag); let f = null;
      if(resp){ await N.pag.evaluate(()=>{ SUBVISTA = null; ir("perfil"); render(); });
        await N.pag.setInputFiles("#archivo-import", {name:"respaldo.json", mimeType:"application/json", buffer: Buffer.from(resp)}); await N.pag.waitForSelector("#cf-si", {timeout:5000}); await h.clic(N.pag, "#cf-si"); await espera(600);
        f = await N.pag.evaluate(()=>{ saneaDinero(); const a = S.precios.find(p=>p.id==="qa-g10-A"), d = S.precios.find(p=>p.id==="qa-g10-D"); return {A: a && __cp(a).estado, D: d && __cp(d).estado}; }); }
      await N.ctx.close(); act.gratisEF = {e, f, respaldo: !!resp};
      return {ok: e.A==="gratis" && e.D==="contradictorio" && f && f.A==="gratis" && f.D==="contradictorio", det: act.gratisEF}; });
    await paso(cs, "R7-10 · G (sincronizar entre 2 equipos) y H (un equipo cambia a la vez gratis y precio: gratis:false + $800): el otro equipo y uno nuevo ven exactamente lo mismo", async ()=>{
      const prep = ()=>{ __alim({id:"qa-g10", nombre:"Perejil QA regalado", cat:"Verduras", kcal:30, prot:3}); S.precios = S.precios.filter(p=>p.alim!=="qa-g10").concat({id:"qa-g10-S", alim:"qa-g10", tienda:"Feria Pinto", tipo:"pag", precio:0, gratis:true, cant:1, unidad:"kg", fecha:hoyISO(), merma:0, mermaTipo:"pct"}); };
      const E = await dosEquipos(nav, base, prep), {A, B, DB, codigo} = E; await cp(A.pag); await cp(B.pag);
      const mira = p => p.evaluate(()=>{ const x = S.precios.find(q=>q.id==="qa-g10-S"); return x ? {estado: __cp(x).estado, valor: precioRegistro(x)} : null; });
      const g = {A: await mira(A.pag), B: await mira(B.pag)};
      await A.pag.evaluate(()=>{ const x = S.precios.find(q=>q.id==="qa-g10-S"); x.gratis = false; x.precio = 800; guardar("precios"); }); await espera(400);
      await ronda([A.pag, B.pag, A.pag]); const C = await equipoNuevo(nav, base, DB, codigo); await sync(C.pag); await cp(C.pag);
      const hh = {A: await mira(A.pag), B: await mira(B.pag), C: await mira(C.pag)}; await cierra(A, B, C); act.gratisGH = {g, h: hh};
      return {ok: g.A && g.A.estado==="gratis" && g.B && g.B.estado==="gratis" && g.B.valor===0 && ["A","B","C"].every(k=>hh[k] && hh[k].estado==="conocido" && hh[k].valor===800), det: act.gratisGH}; });

    // ── R7-11: contratos numéricos ──
    await paso(cs, "R7-11 · compra con stock: demanda −500 g, NaN, ∞, null o booleana → cálculo INVÁLIDO (sin envases ni desembolso; no crea inventario); stock negativo inválido; stock desconocido = se compra todo y el stock final queda desconocido; envase 0 o negativo inválido; 250,5 g es válido", async ()=>{
      const r = await pag.evaluate(()=>{ const c = o => { const x = F3.compraConStock(Object.assign({precio:1000, gEnvase:1000, stockG:0}, o)); return {inv: !!x.invalido, env: x.envases, des: x.desembolso, stock: x.stock}; };
        return {neg: c({demandas:[-500]}), nan: c({demandas:[NaN]}), inf: c({demandas:[Infinity]}), nul: c({demandas:[null]}), bool: c({demandas:[true]}), stockNeg: c({demandas:[100], stockG:-50}),
          stockDesc: c({demandas:[300], stockG:null}), env0: c({demandas:[100], gEnvase:0}), envNeg: c({demandas:[100], gEnvase:-1000}), frac: c({demandas:[250.5]})}; });
      act.r711a = r; const inval = ["neg","nan","inf","nul","bool","stockNeg","env0","envNeg"];
      return {ok: inval.every(k=>r[k].inv && r[k].env===null && r[k].des===null) && !r.stockDesc.inv && r.stockDesc.env===1 && r.stockDesc.des===1000 && r.stockDesc.stock===null && !r.frac.inv && r.frac.env===1 && r.frac.stock===749.5, det: r}; });
    await paso(cs, "R7-11 · motor de dinero: pagado −500, compromiso −1, conteo de desconocidos −2 o NaN, presupuesto bajo lo comprometido, booleanos y objetos incompletos nunca dan «dentro» ni restan dinero", async ()=>{
      const r = await pag.evaluate(()=>{ const f = o => { const x = F3.finanzas(Object.assign({maximo:40000, pagado:0, pendiente:0}, o)); return {estado: x.estado, saldo: x.saldoOperativo, desc: x.desconocidos}; };
        return {pagNeg: f({pagado:-500}), compNeg: f({marcadoSinPago:-1}), descNeg: f({pendienteDesconocidos:-2}), descNaN: f({pendienteDesconocidos:NaN}), bajo: f({maximo:1000, pagado:5000}),
          bool: f({pagado:true}), obj: f({pendiente:{}}), vacio: (()=>{ const x = F3.finanzas({}); return {estado: x.estado}; })(),
          compra: F3.estadoCompra({maximo:1000, conocido:-200, desconocidos:0}).estado, compraConteo: F3.estadoCompra({maximo:1000, conocido:200, desconocidos:"dos"}).estado,
          saldoNeg: F3.saldoPeriodo({presupuesto:-1, pagado:0, pendiente:0}).estado, saldoRes: F3.saldoPeriodo({presupuesto:1000, reservaPct:150, pagado:0}).estado, reparto: F3.repartePresupuesto({inicio:"2027-01-01", fin:"2027-01-31", monto:"31000", reservaPct:10})}; });
      act.r711b = r;
      return {ok: r.pagNeg.estado!=="dentro" && r.compNeg.estado!=="dentro" && r.descNeg.estado!=="dentro" && r.descNaN.estado!=="dentro" && r.bajo.estado==="excede" && r.bool.estado!=="dentro" && r.obj.estado!=="dentro"
        && r.compra!=="dentro" && r.compraConteo!=="dentro" && r.saldoNeg==="no_verificable" && r.saldoRes==="no_verificable" && r.reparto===null, det: r}; });
    await paso(cs, "R7-11 · reserva del mes en la pantalla Presupuesto: «abc», «», «60» se rechazan (no quedan como 0 %); «15» se acepta", async ()=>{
      const r = await pag.evaluate(async ()=>{ S.prefs.presMeses = {[hoyISO().slice(0,7)]: {monto:100000, reserva:10}}; SUBVISTA = null; ir("presupuesto"); render(); const out = [];
        for(const v of ["abc", "", "60", "15"]){ const i = document.querySelector("#vista [data-pres-mes='reserva']"); if(!i){ out.push("sin campo"); continue; } i.value = v; i.dispatchEvent(new Event("change", {bubbles:true})); await new Promise(ok=>setTimeout(ok, 50));
          out.push(S.prefs.presMeses[hoyISO().slice(0,7)].reserva); if(document.querySelector("#av-ok")) document.querySelector("#av-ok").click(); }
        return out; });
      act.r711c = r; return {ok: JSON.stringify(r)===JSON.stringify([10, 10, 10, 15]), det: r}; });
    await paso(cs, "R7-11 · aislamiento: la adecuación nutricional sintética (__fixture) es solo de prueba; PROTOCOLO_NUTRICIONAL vuelve a null y no queda en el almacenamiento", async ()=>{
      const r = await pag.evaluate(()=>{ __fixture("suficiente"); const con = !!PROTOCOLO_NUTRICIONAL; __fixture(null); guardar("prefs");
        return {con, despues: PROTOCOLO_NUTRICIONAL, guardado: Object.keys(localStorage).some(k=>/fixture/.test(localStorage.getItem(k)||""))}; });
      act.r711d = r; return {ok: r.con && r.despues===null && !r.guardado, det: r}; });
    if(errores.length) cs.push(chk("sin errores de página", false, errores.slice(0,3)));
    await ctx.close(); return {checks: cs, actual: act};
  }};
};
