// Bloque E (R11-05): reconciliación de compras, pagos e inventario con respaldos antiguos. El arroz es un ingrediente REAL de
// una receta REAL del recetario, planificada y presente en la lista de Compras (se exige antes de seguir). Marcar y
// desmarcar se hace con el botón real de la lista; exportar con el botón real (descarga simulada) e importar con el selector
// de archivo real y su confirmación. Esperados: reglas del propietario (lo anulado no revive, lo consumido no vuelve, nada se
// cobra dos veces, repetir la misma operación no crea dinero ni stock).
export default h => {
  const {paso, espera, abre, cierra, recarga, sync, dosEquipos, equipoNuevo, ronda} = h;
  const PREP = String.raw`
  /* las fuentes de precio se cargan en segundo plano y cambian la compra pendiente: se espera a que terminen antes de medir */
  window.__preciosListos = async () => { await new Promise(ok=>cargaPreciosAlimento(ok)); cargaSuperWeb();
    for(let i = 0; i < 100 && SW_ESTADO!=="listo" && SW_ESTADO!=="error"; i++) await new Promise(r=>setTimeout(r, 100)); COMPRA_MEMO = null; return SW_ESTADO; };
  window.__planArroz = async () => { await new Promise(ok=>cargaRecetario(ok)); await new Promise(ok=>cargaCatalogo(ok)); await __preciosListos(); __adulto(); S.prefs.franjas = ["Almuerzo"]; S.prefs.miembros = []; S.prefs.alergias = []; sincronizaHogar();
    S.prefs.presupuesto = 80000; S.prefs.sinLimite = false; S.prefs.gastos = []; S.prefs.gastosBorrados = []; S.prefs.bienvenida = {hecho:true};
    S.compras = {marcados:[], quitados:[], compromisos:[]}; S.despensa = [];
    /* receta REAL del recetario que lleva arroz, copiada a «Mis recetas» con la función de la app (traeRecetas) */
    const esArrozN = s => /^arroz\b/i.test(String(s||"")) && !/integral|harina|bebida|leche|inflado|galleta/i.test(String(s||""));
    const esArroz = a => a && esArrozN(a.nombre);
    const src = ((RECETARIO && RECETARIO.recetas) || []).find(r=>(r.ing||[]).some(i=>{ const c = catPorId(i.ref); return c && esArrozN(c.n); }) && (r.ing||[]).length >= 2 && (r.ing||[]).every(i=>catPorId(i.ref)));
    if(!src) return {error:"no hay receta con arroz en el recetario"};
    S.recetas = (S.recetas||[]).filter(r=>r.ref!==src.id); const tr = traeRecetas([src]); if(!tr || tr.ok===false) return {error:"traeRecetas falló", tr};
    const rec = S.recetas.find(r=>r.ref===src.id); if(!rec) return {error:"la receta no quedó en Mis recetas"};
    /* traeRecetas pide después los precios de referencia (precioOnlineLuego, en segundo plano): se espera a que terminen (la
       cantidad de precios deja de cambiar), para que el respaldo exportado y lo medido después usen los mismos precios */
    await Promise.all([SUPER || cargaSuper(), ODEPA || cargaOdepa()]); let np = -1;
    for(let i = 0; i < 60 && np !== (S.precios||[]).length; i++){ np = (S.precios||[]).length; await new Promise(r=>setTimeout(r, 250)); }
    const arroz = rec.ing.map(i=>alimento(i.alim)).find(esArroz).id;
    S.plan = {}; [0, 1, 2].forEach(d=>{ S.plan[d + "|Almuerzo"] = {rec: rec.id, porciones: 1}; });   // clave = índice del día (slot)
    guardar("perfil","prefs","compras","plan","despensa"); COMPRA_MEMO = null; if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
    SUBVISTA = null; TAB = "compras"; render();
    const b = document.querySelector('[data-marca="' + CSS.escape(arroz) + '"]');
    const diag = b ? null : {marcas: [...document.querySelectorAll("[data-marca]")].map(x=>(alimento(x.dataset.marca)||{}).nombre).slice(0, 12), plan: Object.keys(S.plan),
      pf: typeof planFechas==="function" ? Object.keys(planFechas()).slice(0, 6) : null, fecha: FECHA, texto: (document.querySelector("#vista")||{}).innerText ? document.querySelector("#vista").innerText.slice(0, 300) : null,
      compat: compatibilidad(rec).ok, motivos: compatibilidad(rec).motivos};
    return {rec: rec.id, receta: rec.nombre, arroz, nombre: alimento(arroz).nombre, enLista: !!b, diag}; };
  window.__boton = id => { SUBVISTA = null; TAB = "compras"; render(); const b = document.querySelector('[data-marca="' + CSS.escape(id) + '"]'); if(!b) return false; b.click(); return true; };
  window.__respaldo = () => JSON.stringify({version:"0.1", fecha: hoyISO(), datos: Object.fromEntries(CLAVES.map(k=>[k, JSON.parse(JSON.stringify(S[k]))]))});
  window.__estado = id => { COMPRA_MEMO = null; const cs = listaCompromisos().filter(c=>c.alim===id), lotes = (S.despensa||[]).filter(d=>d.alim===id);
    const lc = compraEstimadaSemana(), f = finanzasSemana(lc);
    let enLista = null; for(const [, xs] of ((LISTA_ULT && LISTA_ULT.cats) || [])){ const x = xs.find(y=>y.a && y.a.id===id); if(x) enLista = {g: Math.round(x.g||0), comprado: (S.compras.marcados||[]).includes(id)}; }
    return {marcado: (S.compras.marcados||[]).includes(id), comps: cs.map(c=>({id: c.id, anulado: !!c.anulado, monto: c.monto, pagos: pagosDe(c).map(p=>p.monto), lote: c.lote || null})),
      abiertos: cs.filter(c=>!c.anulado).length, lotes: lotes.map(l=>({id: l.id, cant: l.cantidad, agotado: !!l.agotado})), stock: tengoEnCasa(id).g,
      aDespensa: (S.compras.aDespensa||{})[id] || null, pendiente: lc && lc.pendiente!=null ? Math.round(lc.pendiente) : null, total: lc && lc.total!=null ? Math.round(lc.total) : null,
      enLista, gastos: (S.prefs.gastos||[]).filter(g=>!g.anulado && g.estado!=="anulado").map(g=>({id: g.id, monto: g.monto})),
      precios: (S.precios||[]).length, preciosH: hashTxt(JSON.stringify(S.precios||[])),
      fin: Object.fromEntries(Object.entries(f||{}).filter(([k, v])=>typeof v==="number" || v===null))}; };
  window.__consume = (id, g) => { const l = (S.despensa||[]).filter(d=>d.alim===id && !d.agotado).sort((a,b)=>String(a.fecha).localeCompare(String(b.fecha)))[0]; if(!l) return false;
    const r = F3.restaLote ? null : null; l.cantidad = Math.max(0, n(l.cantidad) - g); if(!(l.cantidad > 0)){ l.cantidad = 0; l.agotado = true; } guardar("despensa"); return l.cantidad; };
  `;
  const prep = async p => { await p.addScriptTag({content: PREP}); };
  const importa = async (p, txt) => { await p.evaluate(()=>{ cierraModal(); SUBVISTA = null; TAB = "perfil"; render(); });
    await p.setInputFiles("#archivo-import", {name: "respaldo.json", mimeType: "application/json", buffer: Buffer.from(txt)});
    await p.waitForSelector("#cf-si", {timeout: 8000}); await p.evaluate(()=>document.querySelector("#cf-si").click()); await espera(600); await p.evaluate(()=>{ cierraModal(); }); };
  const exporta = p => p.evaluate(async ()=>{ cierraModal(); window.__guardado = []; window.claude = {use: async ()=>({save: async ({data})=>{ window.__guardado.push(String(data)); }})};
    SUBVISTA = null; TAB = "perfil"; render(); document.querySelector("#exportar").click(); await new Promise(r=>setTimeout(r, 300)); delete window.claude; return window.__guardado[0] || null; });
  const est = (p, id) => p.evaluate(id=>__estado(id), id);
  // el estado del arroz es COHERENTE cuando: marcado ⇔ hay un compromiso abierto; cada compromiso abierto tiene su lote; ningún lote
  // de una compra anulada; nada que no se compró cuenta como gasto ni como compromiso
  const coherente = e => e.marcado === (e.abiertos > 0) && e.abiertos <= 1 && e.comps.filter(c=>c.anulado && c.lote).every(c=>!e.lotes.some(l=>l.id===c.lote));
  return {
  async "COM-R12"(nav, base){
    const cs = [], act = {};
    const local = (nombre, fn) => paso(cs, nombre, async ()=>{ const E = await abre(nav, base); try{ await prep(E.pag); const pl = await E.pag.evaluate(async ()=>await __planArroz());
      if(!pl.enLista) return {ok: false, det: {error: "el arroz no aparece en la lista de Compras del plan", pl}}; return await fn(E.pag, pl, E); } finally{ await cierra(E); } });
    await local("E.1 · caso principal: receta real con arroz → marcar comprado → compromiso → exportar → desmarcar → anular → importar el respaldo antiguo: el arroz NO vuelve a estar comprado, el compromiso sigue anulado (una vez), no hay lote revivido y el arroz vuelve a la compra pendiente", async (p, pl)=>{
      const e0 = await est(p, pl.arroz); await p.evaluate(id=>__boton(id), pl.arroz); const e1 = await est(p, pl.arroz); const resp = await exporta(p);
      await p.evaluate(id=>__boton(id), pl.arroz); const e2 = await est(p, pl.arroz);
      await importa(p, resp); const e3 = await est(p, pl.arroz);
      await importa(p, resp); const e4 = await est(p, pl.arroz);   // idempotente: la misma importación otra vez
      await recarga(p); await prep(p); await p.evaluate(async ()=>{ await __preciosListos(); }); const e5 = await est(p, pl.arroz);
      act.principal = {pl, e0, e1, e2, e3, e4, e5};
      const ok = e1.marcado && e1.abiertos===1 && e1.lotes.length===1 && !e2.marcado && e2.abiertos===0 && e2.lotes.length===0
        && !e3.marcado && e3.abiertos===0 && e3.comps.length===1 && e3.comps[0].anulado && e3.lotes.length===0 && e3.pendiente===e2.pendiente && e3.fin.marcadoSinPago===e2.fin.marcadoSinPago
        && JSON.stringify(e4)===JSON.stringify(e3) && JSON.stringify(e5)===JSON.stringify(e3) && coherente(e3);
      return {ok, det: {pl: {receta: pl.receta, arroz: pl.nombre}, e1, e2, e3, igualTrasRepetir: JSON.stringify(e4)===JSON.stringify(e3), igualTrasRecargar: JSON.stringify(e5)===JSON.stringify(e3)}}; });
    await local("E.2 · compra parcialmente CONSUMIDA después del respaldo: importar el respaldo antiguo no devuelve lo consumido al inventario", async (p, pl)=>{
      await p.evaluate(id=>__boton(id), pl.arroz); const resp = await exporta(p); const e1 = await est(p, pl.arroz);
      await p.evaluate(id=>__consume(id, 150), pl.arroz); const e2 = await est(p, pl.arroz); await importa(p, resp); const e3 = await est(p, pl.arroz);
      return {ok: e2.lotes.length===1 && e3.lotes.length===1 && e3.lotes[0].cant===e2.lotes[0].cant && e3.marcado && e3.abiertos===1 && coherente(e3), det: {e1, e2, e3}}; });
    await local("E.2 · lote AGOTADO después del respaldo: importar el respaldo antiguo no lo vuelve a llenar", async (p, pl)=>{
      await p.evaluate(id=>__boton(id), pl.arroz); const resp = await exporta(p); await p.evaluate(id=>__consume(id, 1e9), pl.arroz); const e2 = await est(p, pl.arroz);
      await importa(p, resp); const e3 = await est(p, pl.arroz);
      return {ok: e2.lotes.every(l=>l.agotado) && e3.lotes.length===e2.lotes.length && e3.lotes.every(l=>l.agotado && !(l.cant > 0)), det: {e2, e3}}; });
    await local("E.2 · compra REPETIDA del mismo ingrediente (dos lotes, dos compromisos): un respaldo de antes de la segunda no la borra ni duplica la primera", async (p, pl)=>{
      await p.evaluate(id=>__boton(id), pl.arroz); await p.evaluate(id=>__consume(id, 1e9), pl.arroz); const resp = await exporta(p);
      await p.evaluate(id=>{ __boton(id); __boton(id); }, pl.arroz);   // desmarcar (ya usado: queda) → aviso; marcar otra vez = otra compra
      const e2 = await est(p, pl.arroz); await importa(p, resp); const e3 = await est(p, pl.arroz); await importa(p, resp); const e4 = await est(p, pl.arroz);
      const ids = l => l.map(x=>x.id).sort().join(",");
      return {ok: e3.comps.length===e2.comps.length && ids(e3.lotes)===ids(e2.lotes) && e3.abiertos===e2.abiertos && JSON.stringify(e4)===JSON.stringify(e3), det: {e2, e3}}; });
    await local("E.2 · PAGO PARCIAL vinculado: el respaldo antiguo (sin el pago) no borra el pago ni vuelve a cobrar lo pagado", async (p, pl)=>{
      await p.evaluate(id=>__boton(id), pl.arroz); const resp = await exporta(p);
      const e1 = await p.evaluate(id=>{ const c = compromisoAbierto(id), m = Math.max(1, Math.round(n(c.monto)/2)); registraGasto({fecha: hoyISO(), tienda:"QA12", monto: m, origen:"manual", ref:"pago|QA12|parcial", historial:[]});
        c.pagos = [{ref: "pago|QA12|parcial", monto: m}]; guardar("prefs","compras"); return __estado(id); }, pl.arroz);
      await importa(p, resp); const e3 = await est(p, pl.arroz);
      return {ok: e3.comps.length===1 && e3.comps[0].pagos.length===1 && e3.gastos.length===e1.gastos.length && e3.fin.marcadoSinPago===e1.fin.marcadoSinPago && e3.marcado, det: {e1, e3}}; });
    await local("E.2 · PAGO COMPLETO, boleta ANULADA después del respaldo, importar el respaldo (boleta activa), restaurar la boleta: la anulación no se pierde, lo pagado se cuenta UNA vez y el compromiso vuelve a cubrirse al restaurar", async (p, pl)=>{
      await p.evaluate(id=>__boton(id), pl.arroz);
      const e1 = await p.evaluate(id=>{ const c = compromisoAbierto(id); registraGasto({fecha: hoyISO(), tienda:"QA12", monto: n(c.monto), origen:"manual", ref:"pago|QA12|completo", historial:[]});
        c.pagos = [{ref: "pago|QA12|completo", monto: n(c.monto)}]; guardar("prefs","compras"); return __estado(id); }, pl.arroz);
      const resp = await exporta(p);
      const e2 = await p.evaluate(id=>{ const g = gastos().find(x=>x.ref==="pago|QA12|completo"); anulaGasto(g.id, true); return __estado(id); }, pl.arroz);
      await importa(p, resp); const e3 = await est(p, pl.arroz);
      const e4 = await p.evaluate(id=>{ const g = gastos().find(x=>x.ref==="pago|QA12|completo"); anulaGasto(g.id, false); return __estado(id); }, pl.arroz);
      await importa(p, resp); const e5 = await est(p, pl.arroz);
      const m = e1.comps[0] && e1.comps[0].monto, F = e => [e.fin.pagado, e.fin.marcadoSinPago, e.fin.totalComprometido];
      /* esperados independientes: pagado = monto con la boleta activa y 0 anulada; el compromiso sin cubrir suma su monto solo con la boleta anulada */
      const ok = m > 0 && e1.fin.pagado===m && e1.fin.marcadoSinPago===0 && e2.fin.pagado===0 && e2.fin.marcadoSinPago===m
        && JSON.stringify(F(e3))===JSON.stringify(F(e2)) && e3.gastos.length===0 && e4.fin.pagado===m && e4.fin.marcadoSinPago===0
        && JSON.stringify(F(e5))===JSON.stringify(F(e4)) && e5.comps.length===1 && e5.lotes.length===1 && e5.marcado;
      return {ok, det: {monto: m, e1: F(e1), e2: F(e2), e3: F(e3), e4: F(e4), e5: F(e5), gastosActivosTrasImportar: e3.gastos.length}}; });
    await local("E.2 · compromiso ELIMINADO aquí (lápida de la sincronización) de una compra de la lista: el respaldo antiguo no lo revive ni vuelve a marcar el arroz", async (p, pl)=>{
      await p.evaluate(id=>__boton(id), pl.arroz); const resp = await exporta(p);
      const e2 = await p.evaluate(id=>{ const c = compromisoAbierto(id); SYNC.tum = SYNC.tum || {}; SYNC.tum.compras = Object.assign({}, SYNC.tum.compras, {["l:compromisos:" + idReg(c)]: Date.now()});
        S.compras.compromisos = S.compras.compromisos.filter(x=>x.id!==c.id); deshaceCompra(id, c); S.compras.marcados = S.compras.marcados.filter(x=>x!==id); guardar("compras","despensa"); guardaSync(); return __estado(id); }, pl.arroz);
      await importa(p, resp); const e3 = await est(p, pl.arroz);
      return {ok: e2.comps.length===0 && e3.comps.length===0 && !e3.marcado && e3.lotes.length===0 && e3.fin.marcadoSinPago===0 && e3.pendiente===e2.pendiente, det: {e2, e3}}; });
    await local("E.2 · respaldo interno («Recuperar lo que había en este equipo antes de conectarlo»): no revive una compra anulada después", async (p, pl)=>{
      await p.evaluate(id=>__boton(id), pl.arroz);
      await p.evaluate(()=>{ ALM.set("respaldo_antes_sync", {fecha: new Date().toISOString(), de: DUENO, datos: Object.fromEntries(CLAVES.map(k=>[k, JSON.parse(JSON.stringify(S[k]))]))}); });
      await p.evaluate(id=>__boton(id), pl.arroz); const e2 = await est(p, pl.arroz);
      const r = await p.evaluate(()=>{ try{ return recuperaRespaldoSync(); }catch(e){ return "error: " + e.message; } }); const e3 = await est(p, pl.arroz);
      return {ok: !e3.marcado && e3.abiertos===0 && e3.lotes.length===0 && e3.pendiente===e2.pendiente && coherente(e3), det: {r, e2, e3}}; });
    // con sincronización: importar sin conexión, sincronizar después, y un tercer equipo nuevo
    await paso(cs, "E.2 · importación SIN CONEXIÓN y sincronización posterior; dos equipos importan versiones distintas; un TERCER equipo nuevo recibe un resultado consolidado y coherente", async ()=>{
      const E = await dosEquipos(nav, base, null); try{
        for(const q of [E.A.pag, E.B.pag]) await prep(q);
        const pl = await E.A.pag.evaluate(async ()=>await __planArroz()); if(!pl.enLista) return {ok:false, det:{error:"el arroz no aparece en la lista", pl}};
        await espera(400); await ronda([E.A.pag, E.B.pag]);
        await E.A.pag.evaluate(id=>__boton(id), pl.arroz); await espera(400); await ronda([E.A.pag, E.B.pag]);
        const respA = await exporta(E.A.pag), respB = await exporta(E.B.pag);
        await E.A.pag.evaluate(id=>__boton(id), pl.arroz); await espera(400); await ronda([E.A.pag, E.B.pag, E.A.pag]);
        E.A.red.estado = "caida"; await importa(E.A.pag, respA); await importa(E.B.pag, respB); E.A.red.estado = "ok";
        await ronda([E.A.pag, E.B.pag, E.A.pag, E.B.pag]);
        const eA = await est(E.A.pag, pl.arroz), eB = await est(E.B.pag, pl.arroz);
        const C = await equipoNuevo(nav, base, E.DB, E.codigo); await prep(C.pag); await C.pag.evaluate(async ()=>{ await __preciosListos(); }); await sync(C.pag); await espera(300); await sync(C.pag); const eC = await est(C.pag, pl.arroz); await cierra(C);
        const det = {eA, eB, eC};
        return {ok: [eA, eB, eC].every(e=>!e.marcado && e.abiertos===0 && e.lotes.length===0 && coherente(e)) && eA.comps.length===1 && eC.comps.length===1, det}; } finally{ await cierra(E.A, E.B); } });
    /* H (versiones antiguas): un equipo con la versión anterior no reconcilia; aquí B hace lo que haría ese código: vuelve a
       poner el arroz en «marcados» (por ejemplo, al restaurar su propio respaldo) y lo sincroniza. El compromiso sigue anulado. */
    await paso(cs, "E.2 · marca «comprado» REVIVIDA por un equipo con versión anterior y recibida por sincronización: no se cobra otra vez (marcado sin pago = 0), el arroz vuelve a la compra pendiente y no queda lote de una compra anulada", async ()=>{
      const E = await dosEquipos(nav, base, null); try{
        for(const q of [E.A.pag, E.B.pag]) await prep(q);
        const pl = await E.A.pag.evaluate(async ()=>await __planArroz()); if(!pl.enLista) return {ok:false, det:{error:"el arroz no aparece en la lista", pl}};
        await espera(400); await ronda([E.A.pag, E.B.pag]); await E.B.pag.evaluate(async ()=>{ await __preciosListos(); });
        const e0 = await est(E.A.pag, pl.arroz);
        await E.A.pag.evaluate(id=>__boton(id), pl.arroz); await espera(400); await ronda([E.A.pag, E.B.pag]);
        await E.A.pag.evaluate(id=>__boton(id), pl.arroz); await espera(400); await ronda([E.A.pag, E.B.pag, E.A.pag]);
        await E.B.pag.evaluate(id=>{ S.compras.marcados = (S.compras.marcados||[]).concat(id); guardar("compras"); }, pl.arroz);
        /* B sube la marca; A la recibe, la reconcilia y sube la corrección; B la recibe (la última vuelta de B es necesaria: la
           corrección de A sube en la vuelta siguiente a la que la recibió) */
        await espera(400); await ronda([E.B.pag, E.A.pag, E.B.pag, E.A.pag, E.B.pag]);
        const eA = await est(E.A.pag, pl.arroz), eB = await est(E.B.pag, pl.arroz);
        const ok = [eA, eB].every(e=>!e.marcado && e.fin.marcadoSinPago===0 && e.pendiente===e0.pendiente && e.abiertos===0 && e.lotes.length===0);
        return {ok, det: {pendienteSinComprar: e0.pendiente, eA: {marcado: eA.marcado, msp: eA.fin.marcadoSinPago, pendiente: eA.pendiente, lotes: eA.lotes.length}, eB: {marcado: eB.marcado, msp: eB.fin.marcadoSinPago, pendiente: eB.pendiente, lotes: eB.lotes.length}}}; } finally{ await cierra(E.A, E.B); } });
    await local("E.2 · una versión ANTERIOR de la app, en este mismo navegador, dejó GUARDADA la marca «comprado» de una compra ya anulada: al abrir con esta versión no se cobra (marcado sin pago = 0), el arroz vuelve a la compra pendiente y no queda lote", async (p, pl)=>{
      const e0 = await est(p, pl.arroz);
      await p.evaluate(id=>__boton(id), pl.arroz); await p.evaluate(id=>__boton(id), pl.arroz); const e1 = await est(p, pl.arroz);   // comprado y desmarcado (compromiso anulado)
      await p.evaluate(id=>{ S.compras.marcados = (S.compras.marcados||[]).concat(id); guardar("compras"); }, pl.arroz);   // lo que deja una versión anterior (sin reconciliar)
      await recarga(p); await prep(p); await p.evaluate(async ()=>{ await __preciosListos(); }); const e2 = await est(p, pl.arroz);
      await recarga(p); await prep(p); await p.evaluate(async ()=>{ await __preciosListos(); }); const e3 = await est(p, pl.arroz);   // y se guardó así
      const ok = [e2, e3].every(e=>!e.marcado && e.fin.marcadoSinPago===0 && e.pendiente===e0.pendiente && e.abiertos===0 && e.lotes.length===0) && e1.abiertos===0;
      return {ok, det: {pendienteSinComprar: e0.pendiente, e1: {marcado: e1.marcado, abiertos: e1.abiertos}, e2: {marcado: e2.marcado, msp: e2.fin.marcadoSinPago, pendiente: e2.pendiente, lotes: e2.lotes.length},
        e3: {marcado: e3.marcado, msp: e3.fin.marcadoSinPago, pendiente: e3.pendiente}}}; });
    await local("E.2 (control) · una compra marcada HOY con esta versión (compromiso abierto) se conserva al recargar: la regla no quita marcas válidas", async (p, pl)=>{
      await p.evaluate(id=>__boton(id), pl.arroz); const e1 = await est(p, pl.arroz);
      await recarga(p); await prep(p); await p.evaluate(async ()=>{ await __preciosListos(); }); const e2 = await est(p, pl.arroz);
      return {ok: e1.marcado && e2.marcado && e2.abiertos===1 && e2.lotes.length===e1.lotes.length && e2.pendiente===e1.pendiente && e2.fin.marcadoSinPago===e1.fin.marcadoSinPago, det: {e1, e2}}; });
    /* J (auditoría interna): la regla también debe respetar una compra REAL posterior a una anulada que no vino de la marca
       «comprado» sino de la BOLETA (conciliación: compromiso «conciliado»). Antes del arreglo la regla miraba solo los
       compromisos de marca: el último era el anulado y se quitaba la marca y el vínculo con el pago. */
    await local("E.2 (control 2) · marcado, desmarcado (anulado) y después comprado con la BOLETA (conciliación): al recargar dos veces sigue comprado, con su lote y su pago, y no vuelve a la compra pendiente", async (p, pl)=>{
      const e0 = await est(p, pl.arroz);
      await p.evaluate(id=>__boton(id), pl.arroz); await p.evaluate(id=>__boton(id), pl.arroz); const e1 = await est(p, pl.arroz);   // marcado y desmarcado: compromiso anulado
      const c = await p.evaluate(id=>{ const g = Math.max(1, Math.round((((LISTA_ULT && LISTA_ULT.cats) || []).flatMap(([, xs])=>xs).find(y=>y.a && y.a.id===id) || {}).g || 1000));
        const r = conciliaCompra({monto: 4321, fecha: hoyContable(), tienda: "Líder", pendientes: [{id, g}], cotizado: null, cotizadoExacto: false, token: "qa-r12-conc"});
        return {ok: !!r.ok, pagado: (S.compras.pagados||{})[id] || null}; }, pl.arroz);
      const e2 = await est(p, pl.arroz);
      await recarga(p); await prep(p); await p.evaluate(async ()=>{ await __preciosListos(); }); const e3 = await est(p, pl.arroz);
      await recarga(p); await prep(p); await p.evaluate(async ()=>{ await __preciosListos(); }); const e4 = await est(p, pl.arroz);
      const pag = await p.evaluate(id=>(S.compras.pagados||{})[id] || null, pl.arroz);
      const ok = c.ok && !!c.pagado && e1.abiertos===0 && e2.marcado && [e3, e4].every(e=>e.marcado && e.lotes.length===e2.lotes.length && e.pendiente===e2.pendiente && e.fin.marcadoSinPago===e2.fin.marcadoSinPago) && pag===c.pagado && e2.pendiente!==e0.pendiente;
      return {ok, det: {conc: c, pagadoTrasRecargar: pag, e0: {pendiente: e0.pendiente}, e2: {marcado: e2.marcado, lotes: e2.lotes.length, pendiente: e2.pendiente, msp: e2.fin.marcadoSinPago},
        e3: {marcado: e3.marcado, lotes: e3.lotes.length, pendiente: e3.pendiente, msp: e3.fin.marcadoSinPago}, e4: {marcado: e4.marcado, lotes: e4.lotes.length, pendiente: e4.pendiente}}}; });
    return {checks: cs, actual: act};
  }};
};
