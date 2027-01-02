// R12-03 (13.ª ronda, P0): SECCIONES INCOMPLETAS. La regla de compras (reconciliaComprasLocal) no debe correr sobre una
// sección que este equipo aún no tiene (pendiente) o cuya aplicación falló: con las COMPRAS recibidas (un compromiso y el
// vínculo compra → lote) y la DESPENSA pendiente, antes se reconciliaba contra la despensa de fábrica (vacía): se borraba el
// vínculo y se guardaba una despensa vacía. Estados de una sección: pendiente / recibida vacía / recibida con datos / fallida.
// Esperados simples: el vínculo sigue, la despensa no se guarda vacía, y al llegar la despensa queda el lote. Datos SINTÉTICOS.
export default h => {
  const {abre, recarga, chk, paso, espera, sync, dosEquipos, equipoNuevo, cierra} = h;
  const PREP = String.raw`
  window.__ali13s = () => { S.alimentos = S.alimentos.filter(x=>x.id!=="qa13-s-ar").concat({id:"qa13-s-ar", ref:"fdc:qa13sar", nombre:"Arroz QA13 secciones", cat:"Cereales", kcal:360, prot:7}); };
  // la MISMA secuencia del botón «comprado» de la lista (marca + lote + compromiso con su lote)
  window.__compra13 = (g) => { __ali13s(); S.compras.marcados = (S.compras.marcados||[]).concat("qa13-s-ar"); const d = compraADespensa("qa13-s-ar", g);
    const c = creaCompromiso("qa13-s-ar", g, 1500, "marcado"); if(d) c.lote = d.id; guardar("alimentos","compras","despensa"); return {lote: d.id, comp: c.id}; };
  window.__est13 = () => ({vinculo: (S.compras.aDespensa||{})["qa13-s-ar"] || null, marcado: (S.compras.marcados||[]).includes("qa13-s-ar"),
    lotes: (S.despensa||[]).filter(x=>x && x.alim==="qa13-s-ar").map(x=>x.id), despensaGuardada: localStorage.getItem(claveLocal("despensa")),
    comprasGuardada: !!localStorage.getItem(claveLocal("compras")), estado: typeof estadoSeccion==="function" ? {compras: estadoSeccion("compras"), despensa: estadoSeccion("despensa")} : null,
    pendientes: [...(SIN_DATOS_PROPIOS||[])]});
  // simula que ESTE equipo nunca recibió la sección k (como al abrir por primera vez): valor de fábrica, sin guardar
  window.__pendiente13 = k => { S[k] = JSON.parse(JSON.stringify(S_FABRICA[k])); localStorage.removeItem(claveLocal(k)); SIN_DATOS_PROPIOS.add(k); };
  `;
  // fallo de cuota para las claves que calzan con el patrón (Storage.prototype.setItem lanza QuotaExceededError)
  const FALLA = String.raw`(() => { if(window.__fallaInst) return; window.__fallaInst = true; const set0 = Storage.prototype.setItem;
    Storage.prototype.setItem = function(k, v){ const pat = window.__fallaPat; if(pat && new RegExp(pat).test(k)) throw new DOMException("espacio lleno (prueba)", "QuotaExceededError"); return set0.call(this, k, v); }; })()`;
  const prep = p => p.evaluate(P=>(0,eval)(P), PREP);
  return {
  async "SEC-R13"(nav, base){
    const cs = [], act = {};
    // ── un equipo: llegada en cualquier orden ──
    { const {ctx, pag, errores} = await abre(nav, base); await prep(pag);
      await paso(cs, "3.1 COMPRAS recibidas (compromiso + vínculo al lote) y DESPENSA pendiente: la regla de compras no borra el vínculo ni guarda una despensa vacía", async ()=>{
        const r = await pag.evaluate(()=>{ __adulto(); S.compras = {marcados:[], quitados:[], compromisos:[]}; S.despensa = []; const x = __compra13(500);
          __pendiente13("despensa"); const antes = __est13(); const cambio = reconciliaComprasLocal(); return {x, antes, cambio, despues: __est13()}; });
        act.c31 = r; return {ok: r.despues.vinculo===r.x.lote && r.despues.marcado && r.despues.despensaGuardada===null && r.despues.pendientes.includes("despensa"), det: r}; });
      await paso(cs, "3.2 luego LLEGA la despensa con el lote: el vínculo sigue y el lote está", async ()=>{
        const r = await pag.evaluate(()=>{ const lote = (S.compras.aDespensa||{})["qa13-s-ar"]; aplicaSeccion("despensa", [{id: lote, alim:"qa13-s-ar", nombre:"Arroz QA13 secciones", cantidad:500, cantidadInicial:500, unidad:"g", verificado:true, origen:"compra", fecha: hoyISO()}]);
          reconciliaComprasLocal(); return Object.assign(__est13(), {lote}); });
        act.c32 = r; return {ok: r.vinculo===r.lote && r.lotes.includes(r.lote) && r.marcado, det: r}; });
      await paso(cs, "3.3 orden INVERSO: DESPENSA recibida (con el lote) y COMPRAS pendientes: la regla no toca la despensa ni la guarda", async ()=>{
        const r = await pag.evaluate(()=>{ __adulto(); S.compras = {marcados:[], quitados:[], compromisos:[]}; S.despensa = []; const x = __compra13(400);
          const raw0 = localStorage.getItem(claveLocal("despensa")); __pendiente13("compras"); const cambio = reconciliaComprasLocal(); const e = __est13();
          return {x, cambio, e, igual: localStorage.getItem(claveLocal("despensa"))===raw0}; });
        act.c33 = r; return {ok: r.cambio===false && r.e.lotes.includes(r.x.lote) && r.igual, det: r}; });
      await paso(cs, "3.4 control: las DOS secciones recibidas y la despensa recibida VACÍA (el lote se consumió en otro equipo): la regla sí corre y limpia el vínculo a un lote que no existe", async ()=>{
        const r = await pag.evaluate(()=>{ __adulto(); S.compras = {marcados:[], quitados:[], compromisos:[]}; S.despensa = []; const x = __compra13(300);
          aplicaSeccion("despensa", []); const cambio = reconciliaComprasLocal(); return {x, cambio, e: __est13()}; });
        act.c34 = r; return {ok: r.cambio===true && r.e.vinculo===null && (r.e.estado==null || r.e.estado.despensa==="vacia"), det: r}; });
      await paso(cs, "3.5 los cuatro ESTADOS se distinguen: pendiente, recibida vacía, recibida con datos y aplicación fallida (cuota)", async ()=>{
        await pag.evaluate(FALLA);
        const r = await pag.evaluate(()=>{ if(typeof estadoSeccion!=="function") return {sinFuncion:true}; const o = {};
          __pendiente13("despensa"); o.pendiente = estadoSeccion("despensa");
          aplicaSeccion("despensa", []); o.vacia = estadoSeccion("despensa");
          aplicaSeccion("despensa", [{id:"qa13-l9", alim:"qa13-s-ar", cantidad:100, unidad:"g", verificado:true}]); o.datos = estadoSeccion("despensa");
          window.__fallaPat = "despensa$"; try{ aplicaSeccion("despensa", [{id:"qa13-l10", alim:"qa13-s-ar", cantidad:200, unidad:"g", verificado:true}]); o.lanzo = false; }catch(e){ o.lanzo = true; }
          window.__fallaPat = null; o.fallo = estadoSeccion("despensa"); o.memoria = (S.despensa||[]).map(x=>x.id);
          o.reconcilia = reconciliaComprasLocal();
          // 14.ª ronda (R13-AUD E.27, más estricta): un guardado LOCAL posterior no convierte la sección fallida en «datos»
          guardar("despensa"); o.trasGuardar = estadoSeccion("despensa"); return o; });
        act.c35 = r; return {ok: r.pendiente==="pendiente" && r.vacia==="vacia" && r.datos==="datos" && r.lanzo && r.fallo==="fallo" && r.memoria.includes("qa13-l9") && r.reconcilia===false && r.trasGuardar==="fallo", det: r}; });
      await paso(cs, "3.6 RECARGA con la despensa nunca guardada en este equipo: al abrir, la regla de compras no borra el vínculo ni guarda la despensa vacía", async ()=>{
        const x = await pag.evaluate(()=>{ __adulto(); S.compras = {marcados:[], quitados:[], compromisos:[]}; S.despensa = []; return __compra13(250); });
        await espera(600); await pag.evaluate(()=>__pendiente13("despensa"));   // tras el guardado diferido: este equipo «nunca recibió» la despensa
        await recarga(pag); await prep(pag); await espera(300);
        const r = await pag.evaluate(()=>__est13());
        act.c36 = {x, r}; return {ok: r.vinculo===x.lote && r.despensaGuardada===null, det: {x, r}}; });
      await paso(cs, "3.11 COMPRAS recibidas con la compra ANULADA (y aún marcada, de una versión anterior) y DESPENSA pendiente: la marca no revive; la despensa no se toca ni se guarda", async ()=>{
        await espera(300);
        const r = await pag.evaluate(()=>{ __adulto(); S.compras = {marcados:[], quitados:[], compromisos:[]}; S.despensa = []; const x = __compra13(200);
          const c = S.compras.compromisos.find(c=>c.id===x.comp); c.anulado = {t: Date.now(), motivo: "prueba"}; return x; });
        await espera(600);
        const s = await pag.evaluate(()=>{ __pendiente13("despensa"); const mem0 = JSON.stringify(S.despensa); const cambio = reconciliaComprasLocal(); const e = __est13();
          return {cambio, e, memIgual: JSON.stringify(S.despensa)===mem0}; });
        await espera(600); const g = await pag.evaluate(()=>localStorage.getItem(claveLocal("despensa")));
        act.c311 = {r, s, g}; return {ok: s.cambio===true && !s.e.marcado && s.memIgual && g===null, det: act.c311}; });
      if(errores.length) cs.push(chk("3.x sin errores de página (un equipo)", false, errores.slice(0, 3)));
      await ctx.close(); }
    // ── dos equipos de la misma cuenta (servidor de prueba): 500, 409, cuota y reconexión ──
    const dos = (nombre, fn) => paso(cs, nombre, async ()=>{ const E = await dosEquipos(nav, base, null); const C = await equipoNuevo(nav, base, E.DB, E.codigo, null);
      try{ await C.pag.evaluate(FALLA); await C.ctx.addInitScript(FALLA); await prep(C.pag); await prep(E.A.pag);
        // C es un equipo NUEVO: sin compras ni despensa propias (equipoNuevo guardó la despensa vacía; se deja sin datos propios)
        await espera(600); await C.pag.evaluate(()=>{ __pendiente13("despensa"); __pendiente13("compras"); }); await espera(600);
        const c0 = await C.pag.evaluate(()=>({despensa: localStorage.getItem(claveLocal("despensa")), compras: localStorage.getItem(claveLocal("compras"))}));
        if(c0.despensa!==null || c0.compras!==null) throw new Error("preparación: C aún guarda compras/despensa " + JSON.stringify(c0));
        const x = await E.A.pag.evaluate(()=>__compra13(600)); await espera(400); await sync(E.A.pag);
        return await fn(E, C, x); } finally{ await cierra(E.A, E.B, C); } });
    await dos("3.7 la DESPENSA responde 500 al bajar (las compras sí llegan): el vínculo sigue, la despensa no se guarda vacía; al reconectar llega el lote", async (E, C, x)=>{
      await C.pag.route(/\/api\/sync2\/despensa/, route=>route.request().method()==="GET" ? route.fulfill({status:500, headers:{"content-type":"application/json"}, body: JSON.stringify({error:"falla de prueba"})}) : route.fallback());
      const r1 = await sync(C.pag); const e1 = await C.pag.evaluate(()=>__est13());
      await recarga(C.pag); await prep(C.pag); const e2 = await C.pag.evaluate(()=>__est13());
      await C.pag.unroute(/\/api\/sync2\/despensa/); await espera(300); const r3 = await sync(C.pag); const e3 = await C.pag.evaluate(()=>__est13());
      act.c37 = {x, r1, e1, e2, r3, e3};
      return {ok: r1.ok===false && e1.marcado && e1.vinculo===x.lote && e1.despensaGuardada===null && e2.vinculo===x.lote && e2.despensaGuardada===null && e3.vinculo===x.lote && e3.lotes.includes(x.lote), det: act.c37}; });
    await dos("3.8 las COMPRAS responden 500 al bajar: la despensa no se trae a medias ni se guarda; al reconectar llegan las dos y el vínculo apunta al lote", async (E, C, x)=>{
      await C.pag.route(/\/api\/sync2\/compras/, route=>route.request().method()==="GET" ? route.fulfill({status:500, headers:{"content-type":"application/json"}, body: JSON.stringify({error:"falla de prueba"})}) : route.fallback());
      const r1 = await sync(C.pag); const e1 = await C.pag.evaluate(()=>__est13());
      await C.pag.unroute(/\/api\/sync2\/compras/); await espera(300); const r2 = await sync(C.pag); const e2 = await C.pag.evaluate(()=>__est13());
      act.c38 = {x, r1, e1, r2, e2};
      return {ok: r1.ok===false && e1.vinculo===null && e2.vinculo===x.lote && e2.lotes.includes(x.lote), det: act.c38}; });
    await dos("3.9 FALLA DE CUOTA al guardar la despensa recibida: la sección queda «fallida», la regla no corre, el vínculo sigue; al liberar espacio llega todo", async (E, C, x)=>{
      await C.pag.evaluate(()=>{ window.__fallaPat = "despensa$"; });
      const r1 = await sync(C.pag); const e1 = await C.pag.evaluate(()=>__est13());
      await C.pag.evaluate(()=>{ window.__fallaPat = null; }); await espera(300); const r2 = await sync(C.pag); const e2 = await C.pag.evaluate(()=>__est13());
      act.c39 = {x, r1, e1, r2, e2};
      // 14.ª ronda (R13-AUD E.27, más estricta): la segunda sincronización RESULTA y, si la versión distingue estados, la despensa
      // ya no queda «fallo» (lo recibido se aplicó y se guardó)
      return {ok: r1.ok===false && e1.vinculo===x.lote && e1.despensaGuardada===null && (e1.estado==null || e1.estado.despensa==="fallo" || e1.estado.despensa==="pendiente") && e2.vinculo===x.lote && e2.lotes.includes(x.lote)
        && r2.ok===true && (e2.estado==null || e2.estado.despensa!=="fallo") && e2.despensaGuardada!==null, det: act.c39}; });
    await dos("3.10 el servidor responde 409 al SUBIR desde C (otro equipo guardó antes): tras combinar, A y C tienen el mismo vínculo y el lote, una vez", async (E, C, x)=>{
      let n = 0; await C.pag.route(/\/api\/sync2\//, route=>route.request().method()==="PUT" && n++===0 ? route.fulfill({status:409, headers:{"content-type":"application/json"}, body: JSON.stringify({error:"conflicto de prueba", rev: 0})}) : route.fallback());
      const r1 = await sync(C.pag); await C.pag.evaluate(()=>{ S.prefs.presupuesto = 41313; guardar("prefs"); }); await espera(400); const r2 = await sync(C.pag); await C.pag.unroute(/\/api\/sync2\//);
      await sync(E.A.pag); await sync(C.pag);
      const eA = await E.A.pag.evaluate(()=>Object.assign(__est13(), {pres: S.prefs.presupuesto})), eC = await C.pag.evaluate(()=>__est13());
      act.c310 = {x, n, r1, r2, eA, eC};
      // 14.ª ronda (R13-AUD E.27, más estricta): el 409 ocurrió de verdad (n ≥ 1) y el cambio hecho en C después del conflicto llegó a A
      return {ok: eA.vinculo===x.lote && eC.vinculo===x.lote && eC.lotes.filter(l=>l===x.lote).length===1 && eA.lotes.filter(l=>l===x.lote).length===1 && n >= 1 && eA.pres===41313, det: act.c310}; });
    return {checks: cs, actual: act};
  }};
};
