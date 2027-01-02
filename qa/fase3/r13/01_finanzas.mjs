// R12-01 (13.ª ronda, P0): INCERTIDUMBRES FINANCIERAS. Un gasto de monto desconocido (o sin fecha), una boleta ambigua,
// un pago anulado, un compromiso sin monto o una reserva ilegible no se pueden sumar como $0: ninguna alternativa (menú
// barato, menú por tienda, planificador) ni pantalla (Semana, Compras, Presupuesto, Inicio) puede decir «dentro» ni dar
// un monto exacto mientras existan. Los esperados se calculan AQUÍ con aritmética de las entradas del caso:
//   total = pagado + compromisos + compra; exceso = total − (máximo − reserva). Datos SINTÉTICOS.
export default h => {
  const {abre, chk, paso} = h;
  const PREP = String.raw`(o => {
    __adulto(); S.prefs.franjas = ["Almuerzo"]; S.prefs.sinLimite = !!o.sinLimite; S.prefs.presOrigen = null; S.prefs.presMeses = {};
    S.prefs.gastos = []; S.prefs.gastosInvalidos = []; S.prefs.boletasRevision = []; S.prefs.gastosRepetidos = [];
    if(o.reserva==null) delete S.prefs.reserva; else S.prefs.reserva = o.reserva;
    S.prefs.presupuesto = o.presupuesto; S.despensa = []; S.compras = {marcados:[], quitados:[], compromisos:[]}; S.plan = {};
    if(o.pagado) registraGasto({fecha:hoyISO(), tienda:"QA", monto:o.pagado, origen:"manual", ref:"pago|QA13|P", historial:[]});
    // gasto con monto DESCONOCIDO (llegó sin monto, p. ej. de otro equipo): queda «por revisar»
    if(o.desconocido) S.prefs.gastosInvalidos.push(dudaGasto({id:"qa13-gd", fecha: o.desconocido==="sinFecha" ? "??" : hoyISO(), tienda:"QA", monto:"ilegible", origen:"sync"}, "monto ilegible"));
    // boleta AMBIGUA de esta semana (no se sabe si es un pago): monto desconocido
    if(o.boleta) S.prefs.boletasRevision.push({id:"qa13-bol", fecha:hoyISO(), tienda:"QA", monto:null, motivo:"ambigua"});
    // compromiso cuyo PAGO se anuló (2.000): vuelve a contar y queda por revisar
    if(o.anulado){ __alim({id:"qa13-c1", nombre:"Queso QA 13", cat:"Lácteos", kcal:350, prot:25});
      registraGasto({fecha:hoyISO(), tienda:"QA", monto:2000, origen:"manual", ref:"pago|QA13|A", historial:[]});
      const g = gastos().find(x=>x.ref==="pago|QA13|A"); g.anulado = true; creaCompromiso("qa13-c1", 500, 2000, "marcado", "pago|QA13|A"); S.compras.marcados.push("qa13-c1"); }
    // compromiso de monto DESCONOCIDO (marcado como comprado sin precio)
    if(o.compDesc){ __alim({id:"qa13-c2", nombre:"Yogur QA 13", cat:"Lácteos", kcal:60, prot:4}); creaCompromiso("qa13-c2", 500, null, "marcado"); S.compras.marcados.push("qa13-c2"); }
    COMPRA_MEMO = null; guardar("plan","prefs","compras","alimentos","despensa");
    const fs = finanzasSemana(), fa = F3.finanzasAlternativa(fs, o.compra, 0);
    return {semana: {estado: fs.estado, exacto: fs.exacto}, alt: {estado: fa.estado, exacto: fa.exacto, exceso: fa.excesoMin, total: fa.totalComprometido, saldo: fa.saldo}};
  })`;
  const corre = (pag, o) => pag.evaluate(([P, o])=>(0,eval)(P)(o), [PREP, o]);
  const NODENTRO = r => r.alt.estado!=="dentro" && r.alt.estado!=="sin_limite" && r.alt.exacto===false;
  return {
  async "FIN-R13"(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = [], act = {};
    const caso = async (nombre, o, f) => paso(cs, nombre, async ()=>{ const r = await corre(pag, o); (act.casos ||= {})[nombre.slice(0, 50)] = r; return {ok: f(r), det: r}; });
    const P = 40000, PAG = 30000, C = 5000, ACL = 7000;
    // ── reproducción del propietario ──
    await caso(`1.1 máximo ${P}, pagado ${PAG}, OTRO gasto de monto desconocido, compra nueva ${C}: la alternativa NO es «dentro» ni exacta`,
      {presupuesto:P, pagado:PAG, desconocido:true, compra:C}, NODENTRO);
    await paso(cs, `1.2 al ACLARAR el gasto desconocido en ${ACL}: excede por ${PAG + ACL + C - P} (exacto)`, async ()=>{
      const r = await pag.evaluate(([P0, o, acl])=>{ (0,eval)(P0)(o); const k = corrigeGastoInvalido("qa13-gd", acl); COMPRA_MEMO = null;
        const fa = F3.finanzasAlternativa(finanzasSemana(), o.compra, 0); return {corrige: k, estado: fa.estado, exacto: fa.exacto, exceso: fa.excesoMin}; },
        [PREP, {presupuesto:P, pagado:PAG, desconocido:true, compra:C}, ACL]);
      act.aclara = r; return {ok: r.corrige && r.corrige.ok && r.estado==="excede" && r.exceso===PAG + ACL + C - P && r.exacto===true, det: r}; });
    await caso("1.3 gasto desconocido SIN FECHA (afecta a todos los períodos): no «dentro»", {presupuesto:P, pagado:PAG, desconocido:"sinFecha", compra:C}, NODENTRO);
    await caso("1.4 boleta AMBIGUA de esta semana (monto desconocido): no «dentro»", {presupuesto:P, pagado:PAG, boleta:true, compra:C}, NODENTRO);
    await caso(`1.5 compra ${C*3} que ya excede + gasto desconocido: «excede» por AL MENOS ${PAG + C*3 - P}, nunca exacto`,
      {presupuesto:P, pagado:PAG, desconocido:true, compra:C*3}, r=>r.alt.estado==="excede" && r.alt.exceso===PAG + C*3 - P && r.alt.exacto===false);
    await caso("1.6 compromiso de $2.000 cuyo PAGO se anuló: cuenta otra vez y queda por revisar → no «dentro»", {presupuesto:P, pagado:PAG, anulado:true, compra:C},
      r=>NODENTRO(r) && r.alt.total===PAG + 2000 + C);
    await caso("1.7 compromiso de monto DESCONOCIDO: no «dentro»", {presupuesto:P, pagado:PAG, compDesc:true, compra:C}, NODENTRO);
    await caso(`1.8 control positivo: reserva 10 % (operativo ${P*0.9}), pagado ${PAG}, compra ${C}, sin dudas → «dentro», exacto, saldo ${P*0.9 - PAG - C}`,
      {presupuesto:P, reserva:10, pagado:PAG, compra:C}, r=>r.alt.estado==="dentro" && r.alt.exacto===true && r.alt.saldo===P*0.9 - PAG - C);
    await caso("1.9 la misma reserva 10 % + gasto desconocido: no «dentro»", {presupuesto:P, reserva:10, pagado:PAG, desconocido:true, compra:C}, NODENTRO);
    await caso("1.10 reserva ILEGIBLE («abc»): no verificable", {presupuesto:P, reserva:"abc", pagado:PAG, compra:C}, r=>r.alt.estado==="no_verificable");
    await caso("1.11 SIN LÍMITE + gasto desconocido: «sin límite · incompleta», no «sin límite» a secas", {presupuesto:P, sinLimite:true, pagado:PAG, desconocido:true, compra:C},
      r=>r.alt.estado==="sin_limite_incompleta");
    await caso(`1.12 control positivo: sin dudas → «dentro», exacto, saldo ${P - PAG - C}`, {presupuesto:P, pagado:PAG, compra:C},
      r=>r.alt.estado==="dentro" && r.alt.exacto===true && r.alt.saldo===P - PAG - C);
    // ── las pantallas: Semana (planificador), Compras, Presupuesto, Inicio, Hoy, menú barato y menú por tienda ──
    await paso(cs, "2.1 planificador (Semana): la factibilidad del plan con un gasto desconocido no es «dentro» y «cabe en el máximo» no es sí", async ()=>{
      const r = await pag.evaluate(([P0])=>{ (0,eval)(P0)({presupuesto:40000, pagado:30000, desconocido:true, compra:0});
        __alim({id:"qa13-ar", nombre:"Arroz QA 13", cat:"Cereales", kcal:360, prot:7}); S.precios = S.precios.filter(p=>p.alim!=="qa13-ar");
        S.precios.push({id:"qa13-p-ar", alim:"qa13-ar", tienda:"Feria (prom. Temuco)", tipo:"pag", precio:1000, cant:1, unidad:"kg", fecha:hoyISO()});
        __receta("qa13-r", "Arroz QA 13 cocido", [{alim:"qa13-ar", g:100}]); S.plan = {"0|Almuerzo": {rec:"qa13-r", porciones:1}}; COMPRA_MEMO = null; guardar("plan","precios","recetas","alimentos");
        const x = finalizaPlan({plan: JSON.parse(JSON.stringify(S.plan)), resumen: {}}), f = x.resumen.factibilidad || {};
        return {estado: f.estado ?? null, cabe: x.resumen.cabeEnMaximo ?? null}; }, [PREP]);
      act.planificador = r; return {ok: r.estado!=null && r.estado!=="dentro" && r.cabe!==true, det: r}; });
    await paso(cs, "2.2 pantallas Semana, Compras, Presupuesto, Inicio y Hoy con un gasto desconocido: ningún estado financiero «dentro» ni el texto «dentro de tu máximo»", async ()=>{
      const r = await pag.evaluate(([P0])=>{ (0,eval)(P0)({presupuesto:40000, pagado:30000, desconocido:true, compra:0}); const out = {};
        __alim({id:"qa13-ar", nombre:"Arroz QA 13", cat:"Cereales", kcal:360, prot:7}); S.precios = S.precios.filter(p=>p.alim!=="qa13-ar");
        S.precios.push({id:"qa13-p-ar", alim:"qa13-ar", tienda:"Feria (prom. Temuco)", tipo:"pag", precio:1000, cant:1, unidad:"kg", fecha:hoyISO()});
        __receta("qa13-r", "Arroz QA 13 cocido", [{alim:"qa13-ar", g:100}]); S.plan = {"0|Almuerzo": {rec:"qa13-r", porciones:1}}; COMPRA_MEMO = null; guardar("plan","precios","recetas","alimentos");
        for(const v of ["semana","compras","presupuesto","inicio","hoy"]){ try{ ir(v); render(); const est = [...document.querySelectorAll("[data-fin-estado]")].map(e=>e.dataset.finEstado);
          out[v] = {estados: est, dentroTxt: /dentro de tu m[aá]ximo/i.test(document.querySelector("main, #app, body").innerText), aviso: /monto desconocido|por revisar|no confirmad/i.test(document.body.innerText)}; }catch(e){ out[v] = {error: String(e)}; } }
        return out; }, [PREP]);
      // Semana, Compras y Presupuesto MUESTRAN un estado financiero (debe existir y no ser «dentro»); Inicio y Hoy no muestran
      // el estado de la semana (solo el costo del día): se exige que no digan «dentro de tu máximo».
      act.pantallas = r; const ok = Object.values(r).every(x=>!x.error && !x.estados.includes("dentro") && !x.dentroTxt) && ["semana","compras","presupuesto"].every(v=>r[v].estados.length && r[v].aviso);
      return {ok, det: r}; });
    await paso(cs, "2.3 menú barato (ventana real) con máximo amplio (200.000), pagado 30.000 y un gasto desconocido: dice que el presupuesto no se puede confirmar", async ()=>{
      const r = await pag.evaluate(([P0])=>new Promise(ok=>{ (0,eval)(P0)({presupuesto:200000, pagado:30000, desconocido:true, compra:0});
        modalMenuBarato(); let t = 0; const iv = setInterval(()=>{ const e = document.querySelector("#modal [data-mb-estado]");
          if(e || ++t > 200){ clearInterval(iv); const pf = e && e.querySelector("[data-alt-fin]"); const x = e ? {estado: e.dataset.mbEstado, fin: pf ? pf.dataset.altFin : null, texto: e.innerText} : null; cierraModal(); ok(x); } }, 100); }), [PREP]);
      act.menuBarato = r; return {ok: !!r && r.fin!=null && r.fin!=="dentro" && /presupuesto sin confirmar/i.test(r.texto), det: r}; });
    await paso(cs, "2.4 control: menú barato SIN dudas (máximo 200.000, pagado 30.000): no dice que el presupuesto no se puede confirmar", async ()=>{
      const r = await pag.evaluate(([P0])=>new Promise(ok=>{ (0,eval)(P0)({presupuesto:200000, pagado:30000, compra:0});
        modalMenuBarato(); let t = 0; const iv = setInterval(()=>{ const e = document.querySelector("#modal [data-mb-estado]");
          if(e || ++t > 200){ clearInterval(iv); const pf = e && e.querySelector("[data-alt-fin]"); const x = e ? {estado: e.dataset.mbEstado, fin: pf ? pf.dataset.altFin : null, texto: e.innerText} : null; cierraModal(); ok(x); } }, 100); }), [PREP]);
      act.menuBaratoControl = r; return {ok: !!r && r.fin==="dentro" && !/presupuesto sin confirmar/i.test(r.texto), det: r}; });
    await paso(cs, "2.5 menú por tienda (ventana real) con máximo amplio, pagado 30.000 y un gasto desconocido: ninguna tienda queda con el presupuesto confirmado", async ()=>{
      const r = await pag.evaluate(([P0])=>new Promise(ok=>{ (0,eval)(P0)({presupuesto:200000, pagado:30000, desconocido:true, compra:0});
        modalMenuPorTienda(); let t = 0; const iv = setInterval(()=>{ const filas = [...document.querySelectorAll("#modal [data-mt-tienda]")];
          if(filas.length || ++t > 600){ clearInterval(iv); const x = filas.map(f=>({tienda: f.dataset.mtTienda, fin: (f.querySelector("[data-alt-fin]")||{}).dataset?.altFin || null,
            texto: f.innerText})); cierraModal(); ok(x); } }, 100); }), [PREP]);
      act.menuTienda = r; if(!r.length){ act.menuTiendaNA = true; return {ok: false, det: "sin tiendas"}; }
      return {ok: r.every(x=>x.fin!=null && x.fin!=="dentro" && /presupuesto sin confirmar \(1 monto desconocido o por revisar\)/i.test(x.texto)), det: r}; });
    // control: sin el gasto desconocido el aviso de «montos del período por revisar» desaparece (lo que quede es por precios faltantes de la tienda)
    await paso(cs, "2.6 control: menú por tienda SIN el gasto desconocido: ninguna tienda dice «monto desconocido o por revisar»", async ()=>{
      const r = await pag.evaluate(([P0])=>new Promise(ok=>{ (0,eval)(P0)({presupuesto:200000, pagado:30000, compra:0});
        modalMenuPorTienda(); let t = 0; const iv = setInterval(()=>{ const filas = [...document.querySelectorAll("#modal [data-mt-tienda]")];
          if(filas.length || ++t > 600){ clearInterval(iv); const x = filas.map(f=>({tienda: f.dataset.mtTienda, fin: (f.querySelector("[data-alt-fin]")||{}).dataset?.altFin || null, texto: f.innerText})); cierraModal(); ok(x); } }, 100); }), [PREP]);
      act.menuTiendaControl = r; if(!r.length){ act.menuTiendaNA2 = true; return {ok: false, det: "sin tiendas"}; }
      return {ok: r.every(x=>x.fin!=null && !/monto desconocido o por revisar/i.test(x.texto)), det: r}; });
    if(act.menuTiendaNA2){ const i = cs.length - 1; cs[i] = chk(cs[i].nombre, null, "NO_APLICA: no hay tiendas con precios en línea en este entorno"); }
    // sin tiendas con precios en línea no se puede probar: NO_APLICA (no PASS)
    if(act.menuTiendaNA){ const i = cs.length - 1; cs[i] = chk(cs[i].nombre, null, "NO_APLICA: no hay tiendas con precios en línea en este entorno"); }
    if(errores.length) cs.push(chk("sin errores de página", false, errores.slice(0, 3)));
    await ctx.close();
    return {checks: cs, actual: act};
  }};
};
