// Bloque A (12.ª ronda, R11-01): la factibilidad económica de un plan se decide con el DESEMBOLSO real (envases completos
// de lo que falta comprar, la misma lista de compras), más lo pagado y lo comprometido del período. Antes el planificador
// entregaba al motor la caja PROPORCIONAL (precio × gramos usados): $35.974 en la matriz P01 contra $70.158 de compra.
// Los esperados se calculan AQUÍ con aritmética simple a partir de las entradas del caso (envases = techo(gramos que faltan /
// gramos del envase); desembolso = envases × precio; total = pagado + comprometido + desembolso; exceso = total − (máximo −
// reserva)); nunca con el motor de la app. Datos SINTÉTICOS.
export default h => {
  const {abre, recarga, chk, paso, AYUDA} = h;
  // Preparación DENTRO de la página: 1 adulto, solo Almuerzo, recetas y precios sintéticos, sin otros datos.
  const PREP = String.raw`(o => {
    __adulto(); S.prefs.franjas = ["Almuerzo"]; S.prefs.sinLimite = !!o.sinLimite; S.prefs.presOrigen = null; S.prefs.presMeses = {};
    S.prefs.gastos = []; S.prefs.gastosInvalidos = []; S.prefs.boletasRevision = []; S.prefs.gastosRepetidos = [];
    if(o.reserva==null) delete S.prefs.reserva; else S.prefs.reserva = o.reserva;
    S.prefs.presupuesto = o.presupuesto; S.despensa = []; S.compras = {marcados:[], quitados:[], compromisos:[]};
    (o.alims||[]).forEach(a=>__alim(Object.assign({cat:"Cereales", kcal:350, prot:12, carb:70, gras:2, fib:3}, a)));
    S.precios = S.precios.filter(p=>!/^qa-/.test(p.alim||""));
    (o.precios||[]).forEach(([a, pr, kg])=>{ S.precios.push({id:"qa-p-"+a, alim:a, tienda:"Feria (prom. Temuco)", tipo:"pag", precio:pr, cant:kg, unidad:"kg", fecha:hoyISO()}); });
    __receta("qa-r12", "Plato QA 12", o.ings);
    S.plan = {}; for(let d=0; d<(o.dias||1); d++) S.plan[d+"|Almuerzo"] = {rec:"qa-r12", porciones:1};
    (o.lotes||[]).forEach((l, i)=>S.despensa.push({id:"qa-lote-"+i, alim:l.alim, cantidad:l.g, unidad:"g", verificado:true, vence:l.vence||"2027-03-01", lugar:"despensa"}));
    if(o.pagado) registraGasto({fecha:hoyISO(), tienda:"QA", monto:o.pagado, origen:"manual", ref:"pago|QA12|P", historial:[]});
    if(o.comp){ __alim({id:"qa-c12", nombre:"Queso QA 12", cat:"Lácteos", kcal:350, prot:25}); creaCompromiso("qa-c12", 500, o.comp, "marcado"); S.compras.marcados = ["qa-c12"]; }
    if(o.meses){ S.prefs.presMeses = o.meses; const m = maxSemanaDesdeMeses(lunesISO(FECHA)); S.prefs.presupuesto = m.monto; S.prefs.presOrigen = {tipo:"meses", lunes: lunesISO(FECHA), partes: m.partes, monto: m.monto}; }
    COMPRA_MEMO = null; guardar("plan","prefs","compras","alimentos","recetas","precios","despensa");
    // la factibilidad que entrega el planificador para ESTE plan (finalizaPlan, la misma función del armado)
    const r = finalizaPlan({plan: JSON.parse(JSON.stringify(S.plan)), resumen: {}}), f = r.resumen.factibilidad || {};
    return {estado: f.estado ?? null, exceso: f.exceso ?? null, total: f.totalComprometido ?? null, cabe: r.resumen.cabeEnMaximo ?? null, caja: r.resumen.caja ?? null,
      desembolso: f.desembolso ?? null, consumo: r.resumen.consumoProporcional ?? null, sinAlternativa: r.resumen.sinAlternativaEnPresupuesto ?? null,
      lista: (()=>{ COMPRA_MEMO = null; const c = compraEstimadaSemana(); return c ? {total: c.total, pendiente: c.pendiente} : null; })(),
      planIntacto: JSON.stringify(S.plan)===JSON.stringify(r.plan)};
  })`;
  const corre = (pag, o) => pag.evaluate(([P, o])=>(0,eval)(P)(o), [PREP, o]);
  const envases = (g, gEnv) => g <= 0 ? 0 : Math.ceil(g/gEnv);
  return {
  async "FIN-R12"(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = [], act = {};
    const caso = async (nombre, o, esperado, f) => paso(cs, nombre, async ()=>{ const r = await corre(pag, o); (act.casos ||= {})[nombre.slice(0, 60)] = {r, esperado};
      return {ok: f(r, esperado), det: {obtenido: r, esperado}}; });
    // A3: $5.000 el envase de 1 kg, la receta usa 100 g → proporcional 500, desembolso 5.000; con máximo 1.000 NO cabe
    { const g = 100, pr = 5000, max = 1000, des = envases(g, 1000)*pr, prop = Math.round(pr*g/1000);
      await caso(`A3 envase completo: 1 kg a $${pr}, la receta usa ${g} g (proporcional ${prop}, desembolso ${des}); máximo ${max} → excede por ${des - max}, nunca «dentro»`,
        {alims:[{id:"qa-a3", nombre:"Arroz QA 12"}], precios:[["qa-a3", pr, 1]], ings:[{alim:"qa-a3", g}], dias:1, presupuesto:max},
        {estado:"excede", exceso: des - max, total: des}, (r, e)=>r.estado===e.estado && r.exceso===e.exceso && r.total===e.total && r.cabe===false && r.planIntacto); }
    // A4: con stock suficiente (2 kg verificados) el desembolso es 0 → cabe en 1.000
    await caso("A4 stock suficiente: 2.000 g verificados en la despensa, la receta usa 100 g → desembolso 0, total 0, «dentro» con máximo 1.000",
      {alims:[{id:"qa-a3", nombre:"Arroz QA 12"}], precios:[["qa-a3", 5000, 1]], ings:[{alim:"qa-a3", g:100}], dias:1, presupuesto:1000, lotes:[{alim:"qa-a3", g:2000}]},
      {estado:"dentro", exceso:0, total:0}, (r, e)=>r.estado===e.estado && r.total===e.total && r.cabe===true);
    // A5: stock parcial: 7 almuerzos × 100 g = 700 g; hay 300 g → faltan 400 g → 1 envase de 500 g a $3.000
    { const nec = 700, hay = 300, gEnv = 500, pr = 3000, max = 4000, conStock = envases(nec - hay, gEnv)*pr, sinStock = envases(nec, gEnv)*pr;
      await caso(`A5 stock parcial: necesita ${nec} g, hay ${hay} g, envase ${gEnv} g a $${pr} → desembolso ${conStock}; máximo ${max} → «dentro»`,
        {alims:[{id:"qa-a5", nombre:"Fideos QA 12"}], precios:[["qa-a5", pr, gEnv/1000]], ings:[{alim:"qa-a5", g:100}], dias:7, presupuesto:max, lotes:[{alim:"qa-a5", g:hay}]},
        {estado:"dentro", exceso:0, total:conStock}, (r, e)=>r.estado===e.estado && r.total===e.total);
      await caso(`A5 sin el stock: ${nec} g → ${envases(nec, gEnv)} envases = ${sinStock}; máximo ${max} → excede por ${sinStock - max} (la caja proporcional ${Math.round(pr*nec/gEnv)} excedía solo por ${Math.round(pr*nec/gEnv) - max})`,
        {alims:[{id:"qa-a5", nombre:"Fideos QA 12"}], precios:[["qa-a5", pr, gEnv/1000]], ings:[{alim:"qa-a5", g:100}], dias:7, presupuesto:max},
        {estado:"excede", exceso: sinStock - max, total: sinStock}, (r, e)=>r.estado===e.estado && r.exceso===e.exceso && r.total===e.total);
      await caso(`A5 lote VENCIDO antes de la comida (300 g que vencen el 2027-01-03): no cuenta → ${sinStock}, excede por ${sinStock - max}`,
        {alims:[{id:"qa-a5", nombre:"Fideos QA 12"}], precios:[["qa-a5", pr, gEnv/1000]], ings:[{alim:"qa-a5", g:100}], dias:7, presupuesto:max, lotes:[{alim:"qa-a5", g:hay, vence:"2027-01-03"}]},
        {estado:"excede", exceso: sinStock - max, total: sinStock}, (r, e)=>r.estado===e.estado && r.exceso===e.exceso); }
    // A6: precio desconocido → nunca factible (ni con un máximo enorme)
    await caso("A6 un ingrediente SIN precio (y otro con precio): máximo 1.000.000 → no «dentro» (no verificable/incompleta), cabe = null",
      {alims:[{id:"qa-a3", nombre:"Arroz QA 12"}, {id:"qa-a6", nombre:"Lenteja QA 12 sin precio"}], precios:[["qa-a3", 5000, 1]], ings:[{alim:"qa-a3", g:100}, {alim:"qa-a6", g:80}], dias:1, presupuesto:1000000},
      {noDentro:true}, r=>r.estado!=="dentro" && r.estado!=null && r.cabe===null);
    await caso("A6 TODOS sin precio, máximo 1.000.000 → no «dentro», cabe = null (desconocido ≠ $0)",
      {alims:[{id:"qa-a6", nombre:"Lenteja QA 12 sin precio"}], precios:[], ings:[{alim:"qa-a6", g:80}], dias:1, presupuesto:1000000},
      {noDentro:true}, r=>r.estado!=="dentro" && r.estado!=null && r.cabe===null);
    // A7: máximo 0 ≠ sin límite
    await caso("A7 máximo $0 con una compra de $5.000 → excede por 5.000 (0 no es «sin límite»)",
      {alims:[{id:"qa-a3", nombre:"Arroz QA 12"}], precios:[["qa-a3", 5000, 1]], ings:[{alim:"qa-a3", g:100}], dias:1, presupuesto:0},
      {estado:"excede", exceso:5000}, (r, e)=>r.estado===e.estado && r.exceso===e.exceso && r.cabe===false);
    await caso("A7 máximo $0 y todo en la despensa → desembolso 0: «dentro» (no «sin límite»)",
      {alims:[{id:"qa-a3", nombre:"Arroz QA 12"}], precios:[["qa-a3", 5000, 1]], ings:[{alim:"qa-a3", g:100}], dias:1, presupuesto:0, lotes:[{alim:"qa-a3", g:2000}]},
      {estado:"dentro", total:0}, (r, e)=>r.estado===e.estado && r.total===e.total);
    await caso("A7 control: «Sin límite» elegido → sin_limite (lo distingue del máximo 0)",
      {alims:[{id:"qa-a3", nombre:"Arroz QA 12"}], precios:[["qa-a3", 5000, 1]], ings:[{alim:"qa-a3", g:100}], dias:1, presupuesto:null, sinLimite:true},
      {estado:"sin_limite"}, (r, e)=>r.estado===e.estado);
    // A2: el caso del propietario con la caja proporcional ≠ compra: 40.000 / pagado 30.000 / comprometido 8.000 / compra 5.000
    { const max = 40000, pag = 30000, comp = 8000, des = 5000, tot = pag + comp + des;
      await caso(`A2 propietario: máximo ${max}, pagado ${pag}, comprometido ${comp}, compra ${des} (envase de 1 kg; la receta usa 100 g = ${des/10} proporcional) → total ${tot}, exceso ${tot - max}`,
        {alims:[{id:"qa-a3", nombre:"Arroz QA 12"}], precios:[["qa-a3", des, 1]], ings:[{alim:"qa-a3", g:100}], dias:1, presupuesto:max, pagado:pag, comp},
        {estado:"excede", exceso: tot - max, total: tot}, (r, e)=>r.estado===e.estado && r.exceso===e.exceso && r.total===e.total && r.sinAlternativa===true);
      const res = 10, oper = max - max*res/100;
      await caso(`A2 con reserva ${res} %: operativo ${oper}, total ${tot} → exceso ${tot - oper} (la reserva se aparta UNA vez)`,
        {alims:[{id:"qa-a3", nombre:"Arroz QA 12"}], precios:[["qa-a3", des, 1]], ings:[{alim:"qa-a3", g:100}], dias:1, presupuesto:max, pagado:pag, comp, reserva:res},
        {estado:"excede", exceso: tot - oper, total: tot}, (r, e)=>r.estado===e.estado && r.exceso===e.exceso && r.total===e.total); }
    // A8: presupuesto por meses. La semana de prueba (lunes 2027-01-04) es toda de enero.
    { const ene = 31000, porDia = ene/31, sem = Math.round(porDia*7);   // 7.000
      await caso(`A8 semana de enero con presupuesto mensual ${ene} (reserva 0): máximo de la semana ${sem}; compra 5.000 → «dentro»; 8.000 → excede por ${8000 - sem}`,
        {alims:[{id:"qa-a3", nombre:"Arroz QA 12"}], precios:[["qa-a3", 8000, 1]], ings:[{alim:"qa-a3", g:100}], dias:1, presupuesto:null, meses:{"2027-01":{monto:ene, reserva:0}}},
        {estado:"excede", exceso: 8000 - sem}, (r, e)=>r.estado===e.estado && r.exceso===e.exceso);
      await caso("A8 mes SIN presupuesto (solo febrero definido; la semana es de enero) → no «dentro» ni «sin límite»",
        {alims:[{id:"qa-a3", nombre:"Arroz QA 12"}], precios:[["qa-a3", 5000, 1]], ings:[{alim:"qa-a3", g:100}], dias:1, presupuesto:null, meses:{"2027-02":{monto:28000, reserva:0}}},
        {noDentro:true}, r=>r.estado!=="dentro" && r.estado!=="sin_limite" && r.cabe!==true); }
    // A8: semanas que cruzan meses (calculadas con el reparto mensual, sin plan): diciembre 2026/enero 2027 y enero/febrero
    await paso(cs, "A8 cruce de meses (reparto del presupuesto mensual por día, reserva 0): semana 2026-12-28 = 4 días de diciembre + 3 de enero; semana 2027-01-25 y 2027-02-01 sin cruce; mes faltante → null", async ()=>{
      const r = await pag.evaluate(()=>{ S.prefs.presMeses = {"2026-12":{monto:31000, reserva:0}, "2027-01":{monto:62000, reserva:0}, "2027-02":{monto:28000, reserva:0}};
        const a = maxSemanaDesdeMeses("2026-12-28"), b = maxSemanaDesdeMeses("2027-01-25"), c = maxSemanaDesdeMeses("2027-02-01");
        S.prefs.presMeses = {"2026-12":{monto:31000, reserva:0}}; const d = maxSemanaDesdeMeses("2026-12-28"); return {a: a.monto, b: b.monto, c: c.monto, d: d.monto, dFalta: d.falta}; });
      const e = {a: 4*31000/31 + 3*62000/31, b: 7*62000/31, c: 7*28000/28, d: null};   // 4.000 + 6.000; 14.000; 7.000
      return {ok: r.a===e.a && r.b===e.b && r.c===e.c && r.d===null && (r.dFalta||[]).includes("2027-01"), det: {obtenido: r, esperado: e}}; });
    // A9: mayorista / envase grande: el desembolso inicial es el del envase que se compra (no el precio por kilo)
    await caso("A9 solo hay envase de 5 kg a $15.000 (mayorista): la receta usa 100 g → desembolso 15.000; máximo 10.000 → excede por 5.000",
      {alims:[{id:"qa-a9", nombre:"Harina QA 12"}], precios:[["qa-a9", 15000, 5]], ings:[{alim:"qa-a9", g:100}], dias:1, presupuesto:10000},
      {estado:"excede", exceso:5000, total:15000}, (r, e)=>r.estado===e.estado && r.exceso===e.exceso && r.total===e.total);
    // A10: la factibilidad del planificador y la de las pantallas salen de la MISMA cotización (el desembolso de la lista)
    await paso(cs, "A10 misma cotización: con el plan guardado, el total de la factibilidad del planificador = pagado + comprometido + pendiente de la lista de Compras; y el estado coincide con la tarjeta de Semana, Compras, Presupuesto y el resumen", async ()=>{
      await corre(pag, {alims:[{id:"qa-a3", nombre:"Arroz QA 12"}], precios:[["qa-a3", 5000, 1]], ings:[{alim:"qa-a3", g:100}], dias:1, presupuesto:40000, pagado:30000, comp:8000});
      const r = await pag.evaluate(()=>{ const rr = finalizaPlan({plan: JSON.parse(JSON.stringify(S.plan)), resumen: {fecha: hoyISO(), modo:"equilibrado", maximo: 40000, objetivo: 36000, costo: 500, distintas: 1, porc: 1}});
        S.prefs.ultimoPlan = anotaCaja(Object.assign(rr.resumen, {versionPlan: versionPlan(S.plan)})); guardar("prefs"); COMPRA_MEMO = null;
        const c = compraEstimadaSemana(), fin = finanzasSemana(); const p = __pantallas();
        return {plan: rr.resumen.factibilidad, lista: c ? {total: c.total, pendiente: c.pendiente} : null, fin: {estado: fin.estado, total: fin.totalComprometido, exceso: fin.exceso},
          pant: Object.fromEntries(Object.entries(p).map(([k, v])=>[k, v.fin ? v.fin.estado : v.estado])), resumen: p.resumen, compraResumen: S.prefs.ultimoPlan.compra}; });
      act.a10 = r;
      const ok = r.plan && r.lista && r.plan.totalComprometido === 30000 + 8000 + r.lista.pendiente && r.plan.estado === r.fin.estado && r.plan.totalComprometido === r.fin.total
        && r.plan.exceso === r.fin.exceso && r.compraResumen === r.lista.pendiente && ["semana","compras","presupuesto"].every(k=>r.pant[k]==="excede") && r.resumen.exceso === 3000;
      return {ok, det: r}; });
    // control: el cálculo NO modifica lo guardado (plan, lista, marcados, despensa)
    await paso(cs, "control: cotizar un plan CANDIDATO distinto del guardado no cambia el plan, la lista de compras, los marcados ni la despensa", async ()=>{
      await corre(pag, {alims:[{id:"qa-a3", nombre:"Arroz QA 12"}], precios:[["qa-a3", 5000, 1]], ings:[{alim:"qa-a3", g:100}], dias:3, presupuesto:40000, comp:8000, lotes:[{alim:"qa-a3", g:150}]});
      const r = await pag.evaluate(()=>{ COMPRA_MEMO = null; const antes = JSON.stringify([S.plan, S.compras, S.despensa, compraEstimadaSemana()]);
        const cand = {}; for(let d=0; d<7; d++) cand[d+"|Almuerzo"] = {rec:"qa-r12", porciones:3};
        const rr = finalizaPlan({plan: cand, resumen: {}}); COMPRA_MEMO = null; const despues = JSON.stringify([S.plan, S.compras, S.despensa, compraEstimadaSemana()]);
        return {igual: antes===despues, fact: rr.resumen.factibilidad && rr.resumen.factibilidad.totalComprometido}; });
      // candidato: 7 × 3 porciones × 100 g = 2.100 g; hay 150 g → faltan 1.950 g → 2 envases de 1 kg = 10.000; + 8.000 comprometido
      return {ok: r.igual && r.fact === 8000 + envases(2100 - 150, 1000)*5000, det: r}; });
    // planificador real (no solo finalizaPlan): la semana armada con la única receta sintética
    await paso(cs, "planificador real: planificaSemana con una sola receta (100 g de un envase de 1 kg a $5.000): la factibilidad = la compra en envases del plan que entregó (calculada aquí desde sus porciones)", async ()=>{
      await corre(pag, {alims:[{id:"qa-a3", nombre:"Arroz QA 12"}], precios:[["qa-a3", 5000, 1]], ings:[{alim:"qa-a3", g:100}], dias:1, presupuesto:6000});
      const r = await pag.evaluate(()=>{ const rr = planificaSemana("equilibrado"); const g = Object.values(rr.plan).filter(s=>s && s.rec==="qa-r12").reduce((a,s)=>a + 100*(Number(s.porciones)||1), 0);
        return {g, f: rr.resumen.factibilidad, n: Object.keys(rr.plan).length}; });
      const des = envases(r.g, 1000)*5000, est = des > 6000 ? "excede" : "dentro";
      act.planificador = {r, esperado: {desembolso: des, estado: est}};
      return {ok: r.f && r.f.totalComprometido === des && r.f.estado === est, det: {r, esperado: {desembolso: des, estado: est}}}; });
    // A1: catálogo REAL (como la matriz P01: adulto 30 años, 1 persona, máximo semanal 40.649 = 180.000 al mes): la factibilidad
    // del plan armado = compra en envases de la lista de Compras de ESE plan; el plan es determinista (dos armados iguales)
    await paso(cs, "A1 catálogo real (perfil de la matriz P01, máximo semanal 40.649): la factibilidad del planificador usa el pendiente de la lista de Compras del plan entregado; estado = comparación independiente total vs máximo; dos armados → mismo plan", async ()=>{
      const r = await pag.evaluate(()=>new Promise(ok=>preparaPlanificador(()=>{ __adulto(); S.prefs.franjas = ["Desayuno","Almuerzo","Once"]; S.prefs.sinLimite = false; S.prefs.presOrigen = null; delete S.prefs.reserva;
        S.prefs.presupuesto = 40649; S.prefs.gastos = []; S.despensa = []; S.compras = {marcados:[], quitados:[], compromisos:[]}; S.plan = {}; COMPRA_MEMO = null; guardar("plan","prefs","compras","despensa");
        const a = planificaSemana("equilibrado"), b = planificaSemana("equilibrado");
        S.plan = a.plan; COMPRA_MEMO = null; const c = compraEstimadaSemana();
        ok({va: versionPlan(a.plan), vb: versionPlan(b.plan), f: a.resumen.factibilidad, caja: a.resumen.caja, lista: c ? {total: Math.round(c.total), pendiente: Math.round(c.pendiente), sinPrecio: c.pendienteSinPrecio} : null}); })));
      act.a1 = r;
      const est = r.lista && r.lista.sinPrecio ? "no_dentro" : r.lista && r.lista.pendiente > 40649 ? "excede" : "dentro";
      const ok = r.va===r.vb && r.f && r.lista && r.f.totalComprometido===r.lista.pendiente && (est==="no_dentro" ? r.f.estado!=="dentro" : r.f.estado===est) && (est!=="excede" || r.f.exceso===r.lista.pendiente - 40649);
      return {ok, det: {...r, esperadoEstado: est}}; });
    await paso(cs, "después de RECARGAR: el resumen del plan guardado sigue con exceso 3.000 (misma cotización)", async ()=>{
      await corre(pag, {alims:[{id:"qa-a3", nombre:"Arroz QA 12"}], precios:[["qa-a3", 5000, 1]], ings:[{alim:"qa-a3", g:100}], dias:1, presupuesto:40000, pagado:30000, comp:8000});
      await pag.evaluate(()=>{ const rr = finalizaPlan({plan: JSON.parse(JSON.stringify(S.plan)), resumen: {fecha: hoyISO(), modo:"equilibrado", maximo: 40000, objetivo: 36000, costo: 500, distintas: 1, porc: 1}});
        S.prefs.ultimoPlan = anotaCaja(Object.assign(rr.resumen, {versionPlan: versionPlan(S.plan)})); guardar("prefs"); });
      await recarga(pag); await pag.addScriptTag({content: AYUDA}).catch(()=>{});
      const r = await pag.evaluate(()=>{ const p = __pantallas(); return {resumen: p.resumen, semana: p.semana.fin, compras: p.compras.fin}; });
      return {ok: r.resumen.exceso===3000 && r.semana && r.semana.exceso===3000 && r.compras && r.compras.exceso===3000, det: r}; });
    if(errores.length) cs.push(chk("sin errores de página", false, errores.slice(0,3)));
    await ctx.close();
    return {checks: cs, actual: act};
  }};
};
