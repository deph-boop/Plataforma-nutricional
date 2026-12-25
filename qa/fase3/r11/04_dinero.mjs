// Bloque D/E (R10-05 · R10-08 · R10-09): dinero al importar un respaldo y al recuperar el respaldo previo a la
// sincronización, y factibilidad del planificador. Los esperados se calculan AQUÍ con aritmética simple. Preparación y
// lectura de las 6 rutas: las de DIN-R10 (qa/fase3/r10/05_dinero.mjs), copiadas sin cambios.
export default h => {
  const {abre, recarga, chk, paso, espera, sync, dosEquipos, equipoNuevo, cierra, ronda, ayuda7, AYUDA} = h;
  const PREP = o=>{ __semana20(); __precio("qa-k", o.envase, 1); S.compras = {marcados:[], quitados:[], compromisos:[]}; S.prefs.presupuesto = o.presupuesto; S.prefs.sinLimite = o.presupuesto==null;
    S.prefs.presOrigen = null; S.prefs.gastos = []; S.prefs.gastosBorrados = []; S.prefs.gastosInvalidos = []; S.prefs.boletasRevision = []; delete S.prefs.reserva;
    __alim({id:"qa-c8", nombre:"Queso QA 8", cat:"Lácteos", kcal:350, prot:25}); __alim({id:"qa-c9", nombre:"Yogur QA 9", cat:"Lácteos", kcal:60, prot:4});
    if(o.pagado) registraGasto({fecha:hoyISO(), tienda:"QA", monto:o.pagado, origen:"manual", ref:"pago|QA11|P", historial:[]});
    if(o.comp!==undefined){ creaCompromiso("qa-c8", 500, o.comp, "marcado"); S.compras.marcados = ["qa-c8"]; }
    if(typeof SYNC!=="undefined" && SYNC.tum) delete SYNC.tum.compras;
    guardar("plan","prefs","compras","alimentos","recetas","precios"); COMPRA_MEMO = null; revalidaPlan("qa"); };
  const LEE = alt => { const out = {};
    for(const [v, tab] of [["semana","semana"],["compras","compras"],["presupuesto","presupuesto"]]){ SUBVISTA = null; ir(tab); render();
      const e = document.querySelector("#vista [data-fin-estado]"), tot = document.querySelector("#vista [data-fin-total]");
      out[v] = e ? {estado: e.dataset.finEstado, exceso: Number(e.dataset.finExceso), total: tot && tot.dataset.finTotal!=="" ? Number(tot.dataset.finTotal) : null} : {sinTarjeta: true}; }
    const d = document.createElement("div"); d.innerHTML = textoResumenPlan(S.prefs.ultimoPlan); const ex = d.querySelector("[data-resumen-exceso]");
    out.resumen = {exceso: ex ? Number(ex.dataset.resumenExceso) : 0};
    for(const [k, o] of [["menuBarato", {menuBarato:true}], ["menuTienda", {}]]){ const e = estadoAlternativa(o, alt, 0); const p = document.createElement("div"); p.innerHTML = pastillaAlternativa(e);
      const s = p.querySelector("[data-estado-alt]"); out[k] = {estado: s && s.dataset.estadoAlt, exceso: s ? Number(s.dataset.altExceso) : null, total: e.finanzas.totalComprometido}; }
    out.compActivos = (S.compras.compromisos||[]).filter(c=>!c.anulado).reduce((a,c)=>a+(c.monto||0), 0);
    out.pagado = gastos().filter(g=>!g.anulado).reduce((a,g)=>a+g.monto, 0);
    return out; };
  const RUTAS = ["semana","compras","presupuesto","menuBarato","menuTienda"];
  const cuadra = (r, tot, exc) => RUTAS.every(k=>r[k] && r[k].total===tot && (r[k].exceso||0)===exc) && (r.resumen.exceso||0)===exc;
  const ANULA = () => { const c = (S.compras.compromisos||[]).find(x=>x.alim==="qa-c8" && !x.anulado); S.compras.marcados = (S.compras.marcados||[]).filter(x=>x!=="qa-c8");
    c.anulado = {t: Date.now(), motivo:"desmarcado"}; guardar("compras"); COMPRA_MEMO = null; return c.id; };   // lo mismo que hace desmarcar en Compras
  return {
  async "DIN-R11"(nav, base){
    const cs = [], act = {}; const P = await abre(nav, base); const pag = P.pag;
    const lee = () => pag.evaluate(([L])=>(0,eval)("("+L+")")(5000), [String(LEE)]);
    const exporta = async () => { await pag.evaluate(()=>{ SUBVISTA = null; ir("perfil"); render(); }); await pag.evaluate(()=>document.querySelector("#exportar").click());
      await pag.waitForFunction(()=>[...document.querySelectorAll("textarea")].some(t=>/"datos"/.test(t.value)), null, {timeout: 5000}); return pag.evaluate(()=>[...document.querySelectorAll("textarea")].find(t=>/"datos"/.test(t.value)).value); };
    const importa = async texto => { await pag.evaluate(()=>{ SUBVISTA = null; ir("perfil"); render(); });
      await pag.setInputFiles("#archivo-import", {name:"respaldo_qa11.json", mimeType:"application/json", buffer: Buffer.from(texto)});
      await pag.waitForSelector("#cf-si", {timeout: 10000}); await pag.click("#cf-si"); await espera(900); await pag.evaluate(()=>{ COMPRA_MEMO = null; }); };
    const E = {presupuesto:40000, pagado:30000, comp:8000, envase:5000};
    await paso(cs, "R10-05 · compromiso de $8.000 → exportar → desmarcar (anulado) → importar ese respaldo: el compromiso NO vuelve; presupuesto antes 43.000/exceso 3.000, tras anular 35.000/0, tras importar 35.000/0 en las 6 rutas", async ()=>{
      await pag.evaluate(PREP, E); const r0 = await lee(); const txt = await exporta(); await pag.evaluate(ANULA); const r1 = await lee(); await importa(txt); const r2 = await lee();
      await recarga(pag); const r3 = await lee(); act.d1 = {r0, r1, r2, r3};
      return {ok: cuadra(r0, 43000, 3000) && cuadra(r1, 35000, 0) && cuadra(r2, 35000, 0) && r2.compActivos===0 && cuadra(r3, 35000, 0), det: act.d1}; });
    await paso(cs, "R10-05 · lo mismo SIN CONEXIÓN (el teléfono sin internet al importar): el compromiso anulado no vuelve", async ()=>{
      await pag.evaluate(PREP, E); const txt = await exporta(); await pag.evaluate(ANULA); await P.ctx.setOffline(true); await importa(txt); const r = await lee(); await P.ctx.setOffline(false);
      act.d1sinRed = r; return {ok: r.compActivos===0 && cuadra(r, 35000, 0), det: r}; });
    await paso(cs, "R10-05 · con la LISTA LOCAL VACÍA (el compromiso se eliminó y la sincronización dejó su lápida): importar el respaldo antiguo no lo revive", async ()=>{
      await pag.evaluate(PREP, E); const txt = await exporta();
      await pag.evaluate(()=>{ const c = S.compras.compromisos.find(x=>x.alim==="qa-c8"); SYNC.tum = SYNC.tum || {}; SYNC.tum.compras = Object.assign({}, SYNC.tum.compras, {["l:compromisos:" + idReg(c)]: Date.now()});
        S.compras.compromisos = []; S.compras.marcados = []; guardar("compras"); guardaSync(); COMPRA_MEMO = null; });
      const r1 = await lee(); await importa(txt); const r2 = await lee(); act.d2 = {r1, r2};
      await pag.evaluate(()=>{ if(SYNC.tum) delete SYNC.tum.compras; guardaSync(); });
      return {ok: r1.compActivos===0 && r2.compActivos===0 && cuadra(r2, 35000, 0), det: act.d2}; });
    await paso(cs, "R10-05 (control) · lista local vacía SIN lápida (nada dice que se eliminó): importar sí trae el compromiso de $8.000 del respaldo (43.000 / exceso 3.000)", async ()=>{
      await pag.evaluate(PREP, E); const txt = await exporta(); await pag.evaluate(()=>{ S.compras.compromisos = []; S.compras.marcados = []; guardar("compras"); COMPRA_MEMO = null; });
      await importa(txt); const r = await lee(); act.d2control = r; return {ok: r.compActivos===8000 && cuadra(r, 43000, 3000), det: r}; });
    await paso(cs, "R10-05 · con OTROS compromisos: después del respaldo se anula el de $8.000 y se crea uno nuevo de $2.000; importar: el de 8.000 sigue anulado y el de 2.000 se conserva (37.000 / 0)", async ()=>{
      await pag.evaluate(PREP, E); const txt = await exporta();
      await pag.evaluate(ANULA); await pag.evaluate(()=>{ creaCompromiso("qa-c9", 200, 2000, "marcado"); S.compras.marcados = ["qa-c9"]; guardar("compras"); COMPRA_MEMO = null; });
      await importa(txt); const r = await lee(); act.d3 = r; return {ok: r.compActivos===2000 && cuadra(r, 37000, 0), det: r}; });
    await paso(cs, "R10-05 · pagos ANULADOS y RESTAURADOS: el respaldo tiene el pago de $30.000 anulado y aquí se restauró después → cuenta una vez (43.000); al revés (respaldo con el pago vigente, aquí anulado después) → sigue anulado (13.000)", async ()=>{
      await pag.evaluate(PREP, E); await pag.evaluate(()=>{ const g = gastos().find(x=>x.ref==="pago|QA11|P"); anulaGasto(g.id, true); guardar("prefs"); }); const txtA = await exporta();
      await pag.evaluate(()=>{ const g = gastos().find(x=>x.ref==="pago|QA11|P"); anulaGasto(g.id, false); guardar("prefs"); COMPRA_MEMO = null; }); await importa(txtA); const ra = await lee();
      await pag.evaluate(PREP, E); const txtB = await exporta(); await pag.evaluate(()=>{ const g = gastos().find(x=>x.ref==="pago|QA11|P"); anulaGasto(g.id, true); guardar("prefs"); COMPRA_MEMO = null; });
      await importa(txtB); const rb = await lee(); act.d4 = {ra, rb};
      return {ok: ra.pagado===30000 && cuadra(ra, 43000, 3000) && rb.pagado===0 && cuadra(rb, 13000, 0), det: act.d4}; });
    await paso(cs, "R10-05 · movimientos legítimamente NUEVOS del respaldo (un pago de $1.234 que este equipo no tiene ni eliminó) se importan; un pago que aquí se ELIMINÓ (lista de eliminados) no revive", async ()=>{
      await pag.evaluate(PREP, E); await pag.evaluate(()=>{ registraGasto({fecha:hoyISO(), tienda:"QA", monto:1234, origen:"manual", ref:"pago|QA11|N", historial:[]}); registraGasto({fecha:hoyISO(), tienda:"QA", monto:777, origen:"manual", ref:"pago|QA11|B", historial:[]}); guardar("prefs"); });
      const txt = await exporta();
      await pag.evaluate(()=>{ const n = gastos().find(x=>x.ref==="pago|QA11|N"), b = gastos().find(x=>x.ref==="pago|QA11|B");
        S.prefs.gastos = S.prefs.gastos.filter(x=>x.id!==n.id && x.id!==b.id); (S.prefs.gastosBorrados = S.prefs.gastosBorrados || []).push({id: b.id, t: Date.now()}); guardar("prefs"); COMPRA_MEMO = null; });
      await importa(txt); const r = await lee(); const refs = await pag.evaluate(()=>gastos().filter(g=>!g.anulado).map(g=>g.ref).sort());
      act.d5 = {r, refs}; return {ok: refs.includes("pago|QA11|N") && !refs.includes("pago|QA11|B") && r.pagado===31234 && cuadra(r, 44234, 4234), det: act.d5}; });
    await paso(cs, "R10-08 · RECUPERAR el respaldo interno previo a la sincronización: un pago eliminado aquí (lista de eliminados) y el compromiso de $8.000 anulado aquí NO reviven; un pago que solo está en el respaldo (legítimo) sí vuelve; el presupuesto se recalcula", async ()=>{
      await pag.evaluate(PREP, E);
      const r = await pag.evaluate(([L])=>{ const g8 = gastos().find(x=>x.ref==="pago|QA11|P"), c8 = S.compras.compromisos.find(x=>x.alim==="qa-c8");
        const borrado = {id:"qa11-gb", fecha: hoyISO(), tienda:"QA", monto:900, origen:"manual", ref:"pago|QA11|GB", historial:[]}, solo = {id:"qa11-gs", fecha: hoyISO(), tienda:"QA", monto:600, origen:"manual", ref:"pago|QA11|GS", historial:[]};
        ALM.set("respaldo_antes_sync", {fecha: new Date().toISOString(), datos: {prefs: {gastos: [JSON.parse(JSON.stringify(g8)), borrado, solo]}, compras: {compromisos: [JSON.parse(JSON.stringify(c8))]}}});
        (S.prefs.gastosBorrados = S.prefs.gastosBorrados || []).push({id:"qa11-gb", t: Date.now()}); guardar("prefs");
        const c = S.compras.compromisos.find(x=>x.alim==="qa-c8"); S.compras.marcados = []; c.anulado = {t: Date.now(), motivo:"desmarcado"}; guardar("compras"); COMPRA_MEMO = null;
        const antes = (0,eval)("("+L+")")(5000); const cuenta = recuperaRespaldoSync(); const despues = (0,eval)("("+L+")")(5000);
        return {antes, despues, cuenta, refs: gastos().filter(g=>!g.anulado).map(g=>g.ref).sort()}; }, [String(LEE)]);
      act.d7 = r; return {ok: !r.refs.includes("pago|QA11|GB") && r.refs.includes("pago|QA11|GS") && r.despues.compActivos===0 && r.despues.pagado===30600 && cuadra(r.despues, 35600, 0) && cuadra(r.antes, 35000, 0), det: r}; });
    // ── planificador (R10-09): factibilidad del motor central, después de finalizaPlan ──
    const PLAN = String.raw`window.__plan11 = (o) => { __adulto(); S.prefs.franjas = ["Almuerzo"]; S.prefs.miembros = []; S.prefs.alergias = o.alergias || []; sincronizaHogar();
      S.prefs.presupuesto = o.presupuesto; S.prefs.sinLimite = o.presupuesto==null; S.prefs.presOrigen = null; S.prefs.gastos = []; S.prefs.gastosBorrados = []; delete S.prefs.reserva;
      S.compras = {marcados:[], quitados:[], compromisos:[]}; S.despensa = o.despensa || []; S.plan = {};
      if(o.pagado) registraGasto({fecha:hoyISO(), tienda:"QA", monto:o.pagado, origen:"manual", ref:"pago|QA11|PL", historial:[]});
      if(o.comp){ __alim({id:"qa-c8", nombre:"Queso QA 8", cat:"Lácteos", kcal:350, prot:25}); creaCompromiso("qa-c8", 500, o.comp, "marcado"); }
      if(o.sinPrecios){ window.__preciosQA11 = S.precios; S.precios = []; }
      guardar("prefs","compras","plan","despensa"); COMPRA_MEMO = null; if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
      const r = planificaSemana("economico"), f = r.resumen.factibilidad || null, recs = Object.values(r.plan||{}).filter(s=>s && s.rec).map(s=>s.rec);
      S.plan = r.plan; guardar("plan"); revalidaPlan("qa11"); const d = document.createElement("div"); d.innerHTML = textoResumenPlan(S.prefs.ultimoPlan);
      /* 12.ª ronda (R11-01): la compra REAL del plan entregado = pendiente de la lista de Compras (envases completos), leída aquí
         de la lista que ve la persona; antes el esperado usaba la caja PROPORCIONAL del planificador (el error R11-01) */
      COMPRA_MEMO = null; const lc = compraEstimadaSemana(), compra = lc && isFinite(lc.pendiente) ? Math.round(lc.pendiente) : null;
      const out = {caja: r.resumen.caja, compra, cabe: r.resumen.cabeEnMaximo ?? null, estado: f && f.estado, total: f && f.totalComprometido, exceso: f && f.exceso, desconocidos: f && f.desconocidos, motor: f && f.motor,
        segundo: r.resumen.segundoIntento || null, n: recs.length, seguras: recs.every(id=>receta(id) && !compatibilidad(receta(id)).estricta), avisoSinPlan: /no encontré un plan adecuado dentro de tu presupuesto/.test(d.textContent || "")};
      if(o.sinPrecios) S.precios = window.__preciosQA11; return out; };`;
    await pag.addScriptTag({content: PLAN});
    const plan = o => pag.evaluate(o=>__plan11(o), o);
    const coherente = r => r.cabe===(r.estado==="dentro" ? true : r.estado==="excede" ? false : null);
    await paso(cs, "R10-09 · caso del propietario en el PLANIFICADOR: máximo 40.000, pagado 30.000, compromisos 8.000: la semana planificada (compra real > 2.000) EXCEDE (nunca «cabe»), total = 38.000 + compra real en envases (lista de Compras), con el aviso de que no hay plan adecuado dentro del presupuesto", async ()=>{
      const r = await plan({presupuesto:40000, pagado:30000, comp:8000}); act.p1 = r;
      return {ok: r.compra > 2000 && r.estado==="excede" && r.cabe===false && r.total===38000 + r.compra && r.exceso===38000 + r.compra - 40000   /* 12.ª ronda: compra real (lista), no la caja proporcional */ && r.motor==="F3.finanzasAlternativa" && r.avisoSinPlan, det: r}; });
    await paso(cs, "R10-09 (control) · presupuesto NORMAL (200.000, sin pagos ni compromisos): la semana cabe (motor central «dentro», cabe = true) y no aparece el aviso", async ()=>{
      const r = await plan({presupuesto:200000}); act.p2 = r; return {ok: r.estado==="dentro" && r.cabe===true && !r.avisoSinPlan && coherente(r), det: r}; });
    await paso(cs, "R10-09 · presupuesto REDUCIDO (1.000): excede, cabe = false, aviso; la suficiencia no se rebaja (mismo número de comidas que con presupuesto normal) y todas las recetas son seguras", async ()=>{
      const r = await plan({presupuesto:1000}); act.p3 = r; return {ok: r.estado==="excede" && r.cabe===false && r.avisoSinPlan && r.n===act.p2.n && r.seguras, det: r}; });
    await paso(cs, "R10-09 · presupuesto CERO (sin dinero nuevo): nunca «cabe» si la semana cuesta algo", async ()=>{
      const r = await plan({presupuesto:0}); act.p4 = r; return {ok: (r.compra > 0 ? r.cabe===false && r.estado==="excede" : true) && coherente(r), det: r}; });
    await paso(cs, "R10-09 · presupuesto DESCONOCIDO / sin límite: cabe = null (no se puede afirmar que cabe ni que excede)", async ()=>{
      const r = await plan({presupuesto:null}); act.p5 = r; return {ok: r.cabe===null && /^sin_limite/.test(String(r.estado)) && coherente(r), det: r}; });
    await paso(cs, "R10-09 · ingredientes SIN PRECIO: el costo desconocido no se cuenta como $0: nunca «cabe» (cabe = null o false) aunque el máximo sea amplio", async ()=>{
      const r = await plan({presupuesto:200000, sinPrecios:true}); act.p6 = r; return {ok: r.cabe!==true && r.estado!=="dentro" && coherente(r), det: r}; });
    await paso(cs, "R10-09 · compromisos PENDIENTES solos (máximo 40.000, sin pagos, comprometido 39.000): la semana planificada excede", async ()=>{
      const r = await plan({presupuesto:40000, comp:39000}); act.p7 = r; return {ok: (r.compra > 1000 ? r.estado==="excede" && r.cabe===false : coherente(r)), det: r}; });
    await paso(cs, "R10-09 · hogar con alergia a la leche: toda receta del plan es compatible (seguridad revisada en el plan final) y la factibilidad sigue saliendo del motor central", async ()=>{
      const r = await plan({presupuesto:200000, alergias:["leche"]}); act.p8 = r; return {ok: r.seguras && r.n>0 && r.motor==="F3.finanzasAlternativa" && coherente(r), det: r}; });
    /* el segundo intento no se fuerza a mano: se BUSCA un presupuesto con el que el planificador real lo use (adulto de
       prueba, cuatro comidas al día, como la matriz P01/P02). Si ninguno de la lista lo activa, la prueba FALLA (no es PASS). */
    await paso(cs, "R10-09 · el segundo intento (pisoEstricto) SE EJECUTA de verdad: se buscan presupuestos hasta que el planificador lo usa (catálogo completo de recetas, adulto de prueba, cuatro comidas al día, como la matriz P01/P02); quedan anotadas las TRES comprobaciones (seguridad, cobertura, costo real) y el resultado las respeta: si las tres son verdaderas se acepta (suficiencia no protegida), si alguna falla se queda la semana sin presión; el plan final es seguro y su costo real anotado es coherente", async ()=>{
      const r = await pag.evaluate(async ()=>{ const probados = []; let hallado = null;
        __adulto(); S.prefs.franjas = ["Desayuno","Almuerzo","Once","Cena"]; S.prefs.miembros = []; S.prefs.alergias = []; sincronizaHogar();
        S.prefs.equipos = ["Cocina a gas","Sartén","Olla","Refrigerador","Hervidor"]; guardar("perfil","prefs");
        if(typeof preparaPlanificador==="function") await new Promise(ok=>preparaPlanificador(ok));   // el catálogo completo de recetas, como la matriz
        S.prefs.gastos = []; S.prefs.gastosBorrados = []; delete S.prefs.reserva; S.compras = {marcados:[], quitados:[], compromisos:[]}; S.despensa = []; S.plan = {};
        for(const modo of ["equilibrado", "economico"]) for(const p of [28229, 25000, 30000, 22000, 33000, 20000, 36000, 18000, 40000, 15000]){ if(hallado) break;
          S.prefs.presupuesto = p; S.prefs.sinLimite = false; S.prefs.presOrigen = null; guardar("prefs","compras","plan","despensa"); COMPRA_MEMO = null; if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
          const x = planificaSemana(modo), s = x.resumen.segundoIntento || null; probados.push({modo, p, segundo: !!s, motivo: (x.resumen.coberturaSemana||{}).motivo || null, caja: Math.round(x.resumen.caja||0), cajaLibre: (x.resumen.referenciaLibre||{}).caja ?? null, recetas: S.recetas.length});
          if(s){ const recs = Object.values(x.plan||{}).filter(v=>v && v.rec).map(v=>v.rec);
            hallado = {modo, presupuesto: p, s, protegida: x.resumen.suficienciaProtegida, seguras: recs.length>0 && recs.every(id=>receta(id) && !compatibilidad(receta(id)).estricta), n: recs.length}; } }
        return {probados, hallado}; });
      act.p9 = r.hallado ? {segundo: r.hallado.s} : null; act.p9busqueda = r.probados;
      if(!r.hallado) return {ok: false, det: Object.assign({motivo: "ningún presupuesto de la lista activó el segundo intento"}, r)};
      const s = r.hallado.s, tres = ["seguridad","cobertura","costoReal"].every(k=>typeof s[k]==="boolean"), todas = s.seguridad && s.cobertura && s.costoReal;
      const costoCoherente = s.costoReal ? (s.caja!=null && s.cajaSinPresion!=null && s.caja < s.cajaSinPresion) : true;
      return {ok: tres && costoCoherente && r.hallado.seguras && (todas ? r.hallado.protegida===false : r.hallado.protegida===true), det: r}; });
    { const nom = "R10-09 · segundo intento del planificador (pisoEstricto): si se ejecutó, se anotan las TRES comprobaciones independientes (seguridad, cobertura, costo real) y solo se aceptó con las tres";
      const todos = [act.p1, act.p2, act.p3, act.p4, act.p5, act.p6, act.p7, act.p8, act.p9].filter(Boolean), con = todos.filter(r=>r.segundo);
      if(!con.length) cs.push(chk(nom, null, "NO_APLICA: en estos escenarios el planificador no necesitó el segundo intento (no se fuerza a mano)"));
      else cs.push(chk(nom, con.every(r=>["seguridad","cobertura","costoReal"].every(k=>typeof r.segundo[k]==="boolean")), {ejecutado: con.length, detalle: con.map(r=>r.segundo)})); }
    if(P.errores && P.errores.length) cs.push(chk("sin errores de página", false, P.errores.slice(0,3)));
    await P.ctx.close();
    // importar y después sincronizar: otro equipo no recibe el compromiso revivido
    await paso(cs, "R10-05 · importar y DESPUÉS sincronizar: A tenía el compromiso de $8.000 sincronizado, exporta, lo anula, sincroniza, importa el respaldo y sincroniza; B y un equipo nuevo ven 0 comprometido", async ()=>{
      const {A, B, DB, codigo} = await dosEquipos(nav, base, ()=>{ S.prefs.presupuesto = 40000; S.prefs.sinLimite = false; });
      try{
        await A.pag.evaluate(()=>{ __alim({id:"qa-c8", nombre:"Queso QA 8", cat:"Lácteos", kcal:350, prot:25}); S.compras.compromisos = S.compras.compromisos || []; creaCompromiso("qa-c8", 500, 8000, "marcado"); S.compras.marcados = ["qa-c8"]; guardar("compras","alimentos"); });
        await espera(400); await ronda([A.pag, B.pag, A.pag, B.pag], 2);
        const txt = await A.pag.evaluate(()=>{ const datos = {}; CLAVES.forEach(k=>datos[k]=S[k]); return JSON.stringify({version:"0.1", fecha:hoyISO(), datos}); });
        await A.pag.evaluate(ANULA); await espera(400); await sync(A.pag);
        await A.pag.evaluate(()=>{ SUBVISTA = null; ir("perfil"); render(); }); await A.pag.setInputFiles("#archivo-import", {name:"r.json", mimeType:"application/json", buffer: Buffer.from(txt)});
        await A.pag.waitForSelector("#cf-si", {timeout: 10000}); await A.pag.click("#cf-si"); await espera(900);
        await ronda([A.pag, B.pag, A.pag, B.pag], 2);
        const comp = p => p.evaluate(()=>(S.compras.compromisos||[]).filter(c=>c.alim==="qa-c8" && !c.anulado).reduce((a,c)=>a+(c.monto||0),0));
        const C = await equipoNuevo(nav, base, DB, codigo); await sync(C.pag); const r = {A: await comp(A.pag), B: await comp(B.pag), C: await comp(C.pag)}; await cierra(C);
        act.d8 = r; return {ok: r.A===0 && r.B===0 && r.C===0, det: r}; }
      finally{ await cierra(A, B); } });
    return {checks: cs, actual: act};
  }};
};
