// R7-18 (sincronización real de dos equipos + un tercero, ambos órdenes, recarga) · R7-19 (UN escenario financiero en
// las 6 rutas reales: Semana, Compras, Presupuesto, Resumen del plan, Menú barato y Menú por tienda). Esperados calculados AQUÍ.
export default h => {
  const {abre, recarga, chk, paso, espera, sync, dosEquipos, equipoNuevo, cierra, ronda, ayuda7} = h;
  return {
  async "SIN-R8"(nav, base){
    const cs = [], act = {};
    for(const orden of ["A→B", "B→A"]){
      await paso(cs, `R7-18 · orden ${orden}: desde la MISMA revisión, A cambia el presupuesto a $55.000 y B agrega un registro; un tercer equipo lee el servidor; A y B se recargan → presupuesto $55.000 y el registro EXACTAMENTE una vez en los tres`, async ()=>{
        const E = await dosEquipos(nav, base, ()=>{ S.prefs.presupuesto = 40000; S.prefs.sinLimite = false; S.registro = []; }), {A, B, DB, codigo} = E;
        await A.pag.evaluate(()=>{ S.prefs.presupuesto = 55000; S.prefs.presOrigen = null; guardar("prefs"); });
        await B.pag.evaluate(()=>{ S.registro.push({id:"qa-reg-18", fecha: hoyISO(), franja:"Almuerzo", nombre:"Registro QA 18", cantidad:"1 plato", nut:{kcal:500, prot:20}, costo:0}); guardar("registro"); });
        await espera(400);
        if(orden==="A→B") await ronda([A.pag, B.pag, A.pag]); else await ronda([B.pag, A.pag, B.pag]);
        const C = await equipoNuevo(nav, base, DB, codigo); await sync(C.pag);
        await recarga(A.pag); await ayuda7(A.pag); await recarga(B.pag); await ayuda7(B.pag);
        const mira = p => p.evaluate(()=>({pres: S.prefs.presupuesto, n: (S.registro||[]).filter(x=>x.id==="qa-reg-18").length}));
        const r = {A: await mira(A.pag), B: await mira(B.pag), C: await mira(C.pag)}; await cierra(A, B, C);
        (act.r718 = act.r718 || {})[orden] = r; return {ok: ["A","B","C"].every(k=>r[k].pres===55000 && r[k].n===1), det: r}; });
    }
    return {checks: cs, actual: act};
  },

  async "COH-R8"(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = [], act = {};
    // plan sintético cuya compra pendiente es EXACTAMENTE la alternativa: 7 almuerzos × 140 g = 980 g → 1 envase de 1 kg
    const prep = o => pag.evaluate(o=>{ __semana20(); __precio("qa-k", o.envase, 1); S.compras = {marcados:[], quitados:[], compromisos:[]}; S.prefs.presupuesto = o.presupuesto; S.prefs.sinLimite = o.presupuesto==null && !o.meses;
      S.prefs.presOrigen = null; S.prefs.gastos = []; S.prefs.gastosInvalidos = []; S.prefs.boletasRevision = []; S.prefs.reserva = o.reserva ?? 0;   // el escenario del mandato no tiene reserva: 0 % explícito (sin elegir sería 10 %)
      __alim({id:"qa-c8", nombre:"Queso QA 8", cat:"Lácteos", kcal:350, prot:25});
      if(o.pagado) registraGasto({fecha:hoyISO(), tienda:"QA", monto:o.pagado, origen:"manual", ref:"pago|QA8|COH", historial:[]});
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
    // escenario obligatorio: 40.000 / pagado 30.000 / compromisos 8.000 / compra 5.000 → total 43.000, exceso 3.000
    const E = {presupuesto:40000, pagado:30000, comp:8000, envase:5000}; E.total = E.pagado + E.comp + E.envase; E.exceso = E.total - E.presupuesto;
    const las6 = (r, f) => ["semana","compras","presupuesto"].every(k=>r[k] && f(r[k])) && ["menuBarato","menuTienda"].every(k=>r[k] && f(r[k]));
    await caso(`R7-19 · escenario único: presupuesto ${E.presupuesto}, pagado ${E.pagado}, compromisos ${E.comp}, compra del plan = alternativa = ${E.envase} → total ${E.total} y exceso ${E.exceso} en Semana, Compras, Presupuesto, Resumen del plan, Menú barato y Menú por tienda (ningún importe NULL)`, E,
      r=>las6(r, x=>x.exceso===E.exceso) && ["semana","compras","presupuesto","menuBarato","menuTienda"].every(k=>r[k].total===E.total) && r.resumen.exceso===E.exceso);
    await caso("R7-19 · presupuesto CERO: la compra de 5.000 excede en 5.000 en las 6 rutas", {presupuesto:0, envase:5000}, r=>las6(r, x=>x.exceso===5000) && r.resumen.exceso===5000);
    await caso("R7-19 · SIN LÍMITE: ninguna ruta muestra exceso; ninguna dice «dentro» (no hay máximo)", {presupuesto:null, envase:5000}, r=>["semana","compras","presupuesto"].every(k=>r[k] && (r[k].sinTarjeta ? !r[k].excesos.length && !r[k].dentro && r[k].sinLimiteVisible : r[k].exceso===0 && r[k].estado!=="dentro"))
        && ["menuBarato","menuTienda"].every(k=>r[k].finEstado==="sin_limite" && r[k].exceso===0 && r[k].total===5000) && r.resumen.exceso===0);
    await caso("R7-19 · reserva MANUAL 10 % de 40.000 (operativo 36.000) con pagado 30.000 y compra 7.000 → exceso 1.000 en las 6 rutas", {presupuesto:40000, reserva:10, pagado:30000, envase:7000},
      r=>las6(r, x=>x.exceso===30000 + 7000 - 36000) && r.resumen.exceso===1000);
    await caso("R7-19 · reserva MENSUAL (enero 31.000 con 10 %: 900 por día, semana 6.300 ya neta) con compra 7.000 → exceso 700 (la reserva no se resta dos veces)", {meses: {"2027-01": {monto:31000, reserva:10}}, reserva:10, envase:7000},
      r=>las6(r, x=>x.exceso===7000 - 7*Math.floor((31000 - 3100)/31)));
    await caso("R7-19 · compromiso DESCONOCIDO (monto null): ninguna ruta dice «dentro» ni exacto", {presupuesto:40000, comp:null, envase:5000},
      r=>["semana","compras","presupuesto"].every(k=>r[k] && r[k].estado!=="dentro") && ["menuBarato","menuTienda"].every(k=>r[k].finEstado!=="dentro"));
    await caso("R7-19 · boleta ANULADA de 30.000: no cuenta como pagado → compra 5.000 dentro de 40.000 en las 6 rutas (exceso 0)", {presupuesto:40000, anulada:30000, envase:5000}, r=>las6(r, x=>x.exceso===0) && r.resumen.exceso===0);
    await caso("R7-19 · PRECIO desconocido del plan: Semana, Compras y Presupuesto no dicen «dentro»", {presupuesto:40000, envase:5000, sinPrecio:true}, r=>["semana","compras","presupuesto"].every(k=>r[k] && r[k].estado!=="dentro"));
    await caso("R7-19 · compra EXACTAMENTE igual al saldo (pagado 35.000 + 5.000 = 40.000) → «dentro», exceso 0, en las 6 rutas", {presupuesto:40000, pagado:35000, envase:5000},
      r=>las6(r, x=>x.exceso===0) && ["semana","compras","presupuesto"].every(k=>r[k].estado==="dentro") && r.resumen.exceso===0);
    await caso("R7-19 · compra que supera el saldo en UN peso (pagado 35.001 + 5.000) → exceso 1 en las 6 rutas", {presupuesto:40000, pagado:35001, envase:5000}, r=>las6(r, x=>x.exceso===1) && r.resumen.exceso===1);
    if(errores.length) cs.push(chk("sin errores de página", false, errores.slice(0,3)));
    await ctx.close(); return {checks: cs, actual: act};
  }};
};
