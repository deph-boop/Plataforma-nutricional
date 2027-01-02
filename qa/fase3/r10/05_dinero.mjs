// Bloque E (10.ª ronda): el escenario de dinero del propietario en las 6 rutas reales (Semana, Compras, Presupuesto, Resumen
// del plan, Menú barato, Menú por tienda), con variantes que la 8.ª ronda no tenía: pagos PARCIALES, anulación y
// restauración repetidas, lectura repetida (sin doble conteo), recarga y otro equipo por sincronización. Los esperados
// se calculan AQUÍ con aritmética simple (no con el motor de la app). La preparación y la lectura de pantallas son las
// mismas de COH-R8 (qa/fase3/r8/10_integracion.mjs), copiadas sin cambios salvo las variantes nuevas.
export default h => {
  const {abre, recarga, chk, paso, espera, sync, dosEquipos, equipoNuevo, cierra, ronda, ayuda7, AYUDA, AYUDA7} = h;
  return {
  async "DIN-R10"(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = [], act = {};
    const prep = o => pag.evaluate(o=>{ __semana20(); __precio("qa-k", o.envase, 1); S.compras = {marcados:[], quitados:[], compromisos:[]}; S.prefs.presupuesto = o.presupuesto; S.prefs.sinLimite = o.presupuesto==null && !o.meses;
      S.prefs.presOrigen = null; S.prefs.gastos = []; S.prefs.gastosInvalidos = []; S.prefs.boletasRevision = []; if(o.reserva==null) delete S.prefs.reserva; else S.prefs.reserva = o.reserva;
      __alim({id:"qa-c8", nombre:"Queso QA 8", cat:"Lácteos", kcal:350, prot:25});
      if(o.pagado) registraGasto({fecha:hoyISO(), tienda:"QA", monto:o.pagado, origen:"manual", ref:"pago|QA8|COH", historial:[]});
      (o.parciales||[]).forEach((m, i)=>registraGasto({fecha:hoyISO(), tienda:"QA", monto:m, origen:"manual", ref:"pago|QA10|P" + i, historial:[]}));
      if(o.anulaYRestaura){ registraGasto({fecha:hoyISO(), tienda:"QA", monto:o.anulaYRestaura, origen:"manual", ref:"pago|QA10|AR", historial:[]}); const g = gastos().find(x=>x.ref==="pago|QA10|AR"); anulaGasto(g.id, true); anulaGasto(g.id, true); anulaGasto(g.id, false); anulaGasto(g.id, false); }
      if(o.comp!==undefined){ creaCompromiso("qa-c8", 500, o.comp, "marcado"); S.compras.marcados = ["qa-c8"]; }
      if(o.anulada){ registraGasto({fecha:hoyISO(), tienda:"QA", monto:o.anulada, origen:"boleta", ref:"boleta|QA8|AN", boleta:{clave:"boleta|QA8|AN"}, historial:[]}); anulaGasto(gastos().find(x=>x.ref==="boleta|QA8|AN").id, true); }
      if(o.meses){ S.prefs.presMeses = o.meses; const m = maxSemanaDesdeMeses(lunesISO(FECHA)); S.prefs.presupuesto = m.monto; S.prefs.presOrigen = {tipo:"meses", lunes: lunesISO(FECHA), partes: m.partes, monto: m.monto}; }
      if(o.sinPrecio){ S.precios = S.precios.filter(p=>p.alim!=="qa-k"); }
      guardar("plan","prefs","compras","alimentos","recetas","precios"); COMPRA_MEMO = null; revalidaPlan("qa"); }, o);
    // las 6 rutas reales: tarjetas de Semana / Compras / Presupuesto (desglose), resumen del plan (textoResumenPlan) y la
    // pastilla que pintan el menú barato y el menú por tienda (pastillaAlternativa(estadoAlternativa(...))) con la MISMA compra
    const LEE = alt => { const out = {};
      for(const [v, tab] of [["semana","semana"],["compras","compras"],["presupuesto","presupuesto"]]){ SUBVISTA = null; ir(tab); render();
        const e = document.querySelector("#vista [data-fin-estado]"), tot = document.querySelector("#vista [data-fin-total]");
        // sin tarjeta de estado: se anota el ALCANCE de la pantalla (qué muestra) y si muestra algún exceso o un «dentro»
        out[v] = e ? {estado: e.dataset.finEstado, exceso: Number(e.dataset.finExceso), total: tot && tot.dataset.finTotal!=="" ? Number(tot.dataset.finTotal) : null}
          : {sinTarjeta: true, excesos: [...document.querySelectorAll("#vista [data-fin-exceso],#vista [data-resumen-exceso]")].map(x=>Number(x.dataset.finExceso ?? x.dataset.resumenExceso)).filter(x=>x>0),
             dentro: [...document.querySelectorAll("#vista [data-fin-estado]")].some(x=>x.dataset.finEstado==="dentro"), sinLimiteVisible: /sin l[ií]mite/i.test(document.querySelector("#vista").textContent)}; }
      const d = document.createElement("div"); d.innerHTML = textoResumenPlan(S.prefs.ultimoPlan); const ex = d.querySelector("[data-resumen-exceso]"), er = d.querySelector("[data-estado-plan]");
      out.resumen = {estado: er ? er.dataset.estadoPlan : null, exceso: ex ? Number(ex.dataset.resumenExceso) : 0};
      for(const [k, o] of [["menuBarato", {menuBarato:true}], ["menuTienda", {}]]){ const e = estadoAlternativa(o, alt, 0); const p = document.createElement("div"); p.innerHTML = pastillaAlternativa(e);
        const s = p.querySelector("[data-estado-alt]"); out[k] = {estado: s && s.dataset.estadoAlt, exceso: s ? Number(s.dataset.altExceso) : null, total: e.finanzas.totalComprometido, finEstado: e.finanzas.estado}; }
      return out; };
    const caso = async (nombre, o, esperado) => paso(cs, nombre, async ()=>{ await prep(o); const r = await pag.evaluate(([L, a])=>(0,eval)("("+L+")")(a), [String(LEE), o.envase]);
      (act.casos = act.casos || {})[nombre] = r; return {ok: !!esperado(r), det: r}; });
    const las6 = (r, f) => ["semana","compras","presupuesto"].every(k=>r[k] && f(r[k])) && ["menuBarato","menuTienda"].every(k=>r[k] && f(r[k]));
    const E = {presupuesto:40000, pagado:30000, comp:8000, envase:5000}, TOT = 30000 + 8000 + 5000, EXC = TOT - 40000;   // 43.000 y 3.000
    const igual = r => las6(r, x=>x.exceso===EXC) && ["semana","compras","presupuesto","menuBarato","menuTienda"].every(k=>r[k].total===TOT) && r.resumen.exceso===EXC;
    await caso(`escenario del propietario: 40.000 / pagado 30.000 / comprometido 8.000 / alternativa 5.000 → total ${TOT}, exceso ${EXC} en las 6 rutas`, E, igual);
    await caso("pagos PARCIALES: 30.000 en tres pagos (10.000 + 12.000 + 8.000) → el mismo total 43.000 y exceso 3.000 (ni más ni menos)", {presupuesto:40000, parciales:[10000, 12000, 8000], comp:8000, envase:5000}, igual);
    await caso("anulación y restauración REPETIDAS de un pago de 30.000 (anular ×2, restaurar ×2) → cuenta una vez: total 43.000, exceso 3.000", {presupuesto:40000, anulaYRestaura:30000, comp:8000, envase:5000}, igual);
    await paso(cs, "lectura REPETIDA de las 6 rutas (tres veces, con render entre medio): las cifras no cambian (sin doble conteo)", async ()=>{
      await prep(E); const l = []; for(let i=0; i<3; i++) l.push(await pag.evaluate(([L, a])=>(0,eval)("("+L+")")(a), [String(LEE), E.envase]));
      const f = r => JSON.stringify(["semana","compras","presupuesto","menuBarato","menuTienda"].map(k=>[r[k].exceso, r[k].total]).concat([r.resumen.exceso]));
      return {ok: igual(l[0]) && f(l[0])===f(l[1]) && f(l[1])===f(l[2]), det: l.map(f)}; });
    await paso(cs, "después de RECARGAR la página: total 43.000 y exceso 3.000 en las 6 rutas", async ()=>{
      await prep(E); await recarga(pag); await pag.addScriptTag({content: AYUDA}).catch(()=>{}); const r = await pag.evaluate(([L, a])=>(0,eval)("("+L+")")(a), [String(LEE), E.envase]); act.recarga = r; return {ok: igual(r), det: r}; });
    if(errores.length) cs.push(chk("sin errores de página", false, errores.slice(0,3)));
    await ctx.close();
    // otro equipo: el dinero sincronizado no se duplica ni desaparece
    await paso(cs, "dos equipos: A registra los pagos (30.000 en dos partes) y el compromiso de 8.000, sincroniza 3 vueltas; B ve EXACTAMENTE 30.000 pagado y 8.000 comprometido (ni duplicado ni perdido); un tercer equipo igual", async ()=>{
      const {A, B, DB, codigo} = await dosEquipos(nav, base, ()=>{ S.prefs.presupuesto = 40000; S.prefs.sinLimite = false; });
      try{
        await A.pag.evaluate(()=>{ registraGasto({fecha:hoyISO(), tienda:"QA", monto:18000, origen:"manual", ref:"pago|QA10|S1", historial:[]}); registraGasto({fecha:hoyISO(), tienda:"QA", monto:12000, origen:"manual", ref:"pago|QA10|S2", historial:[]});
          __alim({id:"qa-c10", nombre:"Queso QA 10", cat:"Lácteos", kcal:350, prot:25}); S.compras.compromisos = S.compras.compromisos || []; creaCompromiso("qa-c10", 500, 8000, "marcado"); guardar("prefs","compras","alimentos"); });
        await espera(400); await ronda([A.pag, B.pag, A.pag, B.pag], 3);
        const lee = p => p.evaluate(()=>({pagado: gastos().filter(g=>!g.anulado && /^pago\|QA10\|S/.test(g.ref||"")).reduce((a,g)=>a+g.monto,0), nPagos: gastos().filter(g=>/^pago\|QA10\|S/.test(g.ref||"")).length,
          comp: (S.compras.compromisos||[]).filter(c=>c.alim==="qa-c10" && !c.anulado).reduce((a,c)=>a+(c.monto||0),0), nComp: (S.compras.compromisos||[]).filter(c=>c.alim==="qa-c10").length}));
        const C = await equipoNuevo(nav, base, DB, codigo); await sync(C.pag);
        const r = {A: await lee(A.pag), B: await lee(B.pag), C: await lee(C.pag)}; await cierra(C); act.sync = r;
        const ok = Object.values(r).every(x=>x.pagado===30000 && x.nPagos===2 && x.comp===8000 && x.nComp===1);
        return {ok, det: r}; }
      finally{ await cierra(A, B); } });
    return {checks: cs, actual: act};
  }};
};
