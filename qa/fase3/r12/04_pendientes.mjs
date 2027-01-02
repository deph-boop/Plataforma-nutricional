// Bloque D (R11-04, P0): cambios pendientes cuando el ALMACENAMIENTO FALLA. El fallo se inyecta en el navegador de prueba:
// Storage.prototype.setItem lanza QuotaExceededError para las claves de localStorage que calzan con un patrón (la orden vive
// en sessionStorage, que sobrevive a la recarga). Propietarios SINTÉTICOS (c-qa12pa, c-qa12pb) por cambiaDueno; sin cuentas
// reales. En cada caso se mira: lo guardado en el espacio de CADA propietario, la memoria, que no haya duplicados, que no se
// muestre un mensaje de éxito y que lo recuperado sea solo de su propietario.
export default h => {
  const {paso, espera, abre, recarga, cierra, sync, dosEquipos} = h;
  const A = "c-qa12pa", B = "c-qa12pb";
  const FALLA = () => { if(Storage.prototype.__qa12) return; Storage.prototype.__qa12 = true; const o = Storage.prototype.setItem;
    Storage.prototype.setItem = function(k, v){ if(this===window.localStorage){ const pat = sessionStorage.getItem("qa12_falla");
        if(pat && new RegExp(pat).test(k)){ (window.__fallas = window.__fallas || []).push(k); throw new DOMException("espacio lleno (prueba)", "QuotaExceededError"); } }
      return o.call(this, k, v); }; };
  const falla = (p, pat) => p.evaluate(pat=>{ if(pat==null) sessionStorage.removeItem("qa12_falla"); else sessionStorage.setItem("qa12_falla", pat); }, pat);
  const LEE = ([A, B]) => { const g = (d, k) => { try{ return JSON.parse(localStorage.getItem(claveLocal(k, d)) || "null"); }catch(e){ return "ilegible"; } };
    const de = (pr, de, co) => ({pres: pr ? pr.presupuesto ?? null : null, gastos: ((pr && pr.gastos) || []).map(x=>x.id), alergias: ((pr && pr.alergias) || []).slice(),
      lotes: (de || []).map(x=>x.id), comp: ((co && co.compromisos) || []).map(x=>x.id)});
    const m = document.querySelector("#modal"), e = document.querySelector("#estado");
    return {dueno: DUENO, mem: de(S.prefs, S.despensa, S.compras), A: de(g(A, "prefs"), g(A, "despensa"), g(A, "compras")), B: de(g(B, "prefs"), g(B, "despensa"), g(B, "compras")),
      sinSesion: de(g("sin_sesion", "prefs"), g("sin_sesion", "despensa"), g("sin_sesion", "compras")),
      aviso: m ? m.innerText.slice(0, 300) : "", estado: e ? e.textContent : "", fallas: (window.__fallas || []).length}; };
  const lee = p => p.evaluate(LEE, [A, B]);
  const una = (l, id) => l.filter(x=>x===id).length===1;
  const ninguna = (l, id) => !l.includes(id);
  const exito = t => /^(✓\s*)?(Listo|Guard[eé]|Guardado|Anot[eé]|Anotado|Restaurado)/.test(String(t||"").trim());
  async function equipo(nav, base){ const E = await abre(nav, base); await E.ctx.addInitScript(FALLA); await E.pag.evaluate(FALLA);
    await E.pag.evaluate(([A])=>{ cambiaDueno(A); __adulto(); S.prefs.presupuesto = 40000; S.prefs.gastos = []; S.prefs.alergias = []; S.prefs.bienvenida = {hecho:true}; S.despensa = [];
      S.compras = Object.assign({marcados:[], quitados:[]}, S.compras, {compromisos: []}); guardar("perfil", "prefs", "despensa", "compras"); guardaPendienteYa(); }, [A]);
    await espera(400); return E; }
  const reabre = async p => { await recarga(p); await p.evaluate(FALLA); };
  const caso = (cs, nav, base, nombre, fn) => paso(cs, nombre, async ()=>{ const E = await equipo(nav, base); try{ return await fn(E.pag, E); } finally{ await cierra(E); } });
  const LOTE = id => `S.despensa.push({id:"${id}", alim:"arroz", g:1000, fecha:"2027-01-04", origen:"compra"});`;
  return {
  async "PEN-R12"(nav, base){
    const cs = [], act = {};
    await caso(cs, nav, base, "D.3 · CUOTA AGOTADA (todo el almacenamiento rechaza): el cambio no se presenta como guardado (estado «sin guardar», un «Listo…» se reemplaza por el aviso de que no quedó guardado) y sigue en memoria", async p=>{
      await falla(p, "^ma_8/"); await p.evaluate(()=>{ S.prefs.presupuesto = 41234; guardar("prefs"); }); await espera(600);
      await p.evaluate(()=>{ cierraModal(); avisa("Listo: el máximo de esta semana es $41.234."); }); const l = await lee(p);
      act.cuota = l; return {ok: l.mem.pres===41234 && l.A.pres===40000 && /sin guardar/i.test(l.estado) && !exito(l.aviso), det: l}; });
    await caso(cs, nav, base, "D.3 · RECUPERACIÓN cuando vuelve a haber espacio: lo pendiente se escribe solo (sin acción de la persona), una vez, y el estado deja de decir «sin guardar»", async p=>{
      await falla(p, "^ma_8/"); await p.evaluate(()=>{ S.prefs.presupuesto = 41234; S.prefs.gastos.push({id:"qa12-r1", fecha:"2027-01-04", monto:1200, tienda:"QA12", origen:"manual"}); guardar("prefs"); }); await espera(700);
      await falla(p, null); await espera(6000); const l = await lee(p);
      return {ok: l.A.pres===41234 && una(l.A.gastos, "qa12-r1") && una(l.mem.gastos, "qa12-r1") && !/sin guardar/i.test(l.estado), det: l}; });
    await caso(cs, nav, base, "D.3 · fallo de UNA sola sección (prefs): las otras se guardan; la que falló queda pendiente y se escribe al recuperarse", async p=>{
      await falla(p, "/prefs$"); await p.evaluate(new Function(`S.prefs.presupuesto = 41234; ${LOTE("qa12-l1")} guardar("prefs", "despensa");`)); await espera(700); const l1 = await lee(p);
      await falla(p, null); await espera(6000); const l2 = await lee(p);
      return {ok: una(l1.A.lotes, "qa12-l1") && l1.A.pres===40000 && /sin guardar/i.test(l1.estado) && l2.A.pres===41234 && una(l2.A.lotes, "qa12-l1"), det: {l1, l2}}; });
    await caso(cs, nav, base, "D.3 · fallo de VARIAS secciones (prefs y despensa): ninguna se da por guardada; ambas se escriben al recuperarse, sin duplicar", async p=>{
      await falla(p, "/(prefs|despensa)$"); await p.evaluate(new Function(`S.prefs.presupuesto = 41234; ${LOTE("qa12-l2")} guardar("prefs", "despensa");`)); await espera(700); const l1 = await lee(p);
      await falla(p, null); await espera(6000); const l2 = await lee(p);
      return {ok: ninguna(l1.A.lotes, "qa12-l2") && l1.A.pres===40000 && /sin guardar/i.test(l1.estado) && l2.A.pres===41234 && una(l2.A.lotes, "qa12-l2") && una(l2.mem.lotes, "qa12-l2"), det: {l1, l2}}; });
    await caso(cs, nav, base, "D.3 · error al guardar PREFERENCIAS (una alergia nueva) y cambio de cuenta: la alergia queda en A (no en B), una vez", async p=>{
      await falla(p, "/prefs$"); await p.evaluate(()=>{ S.prefs.alergias.push("maní"); guardar("prefs"); }); await espera(500);
      await p.evaluate(B=>cambiaDueno(B), B); const lb = await lee(p); await falla(p, null); await espera(6000);
      await p.evaluate(A=>cambiaDueno(A), A); await espera(500); const la = await lee(p);
      return {ok: !lb.mem.alergias.includes("maní") && !lb.B.alergias.includes("maní") && la.A.alergias.filter(x=>x==="maní").length===1 && la.mem.alergias.filter(x=>x==="maní").length===1, det: {lb, la}}; });
    await caso(cs, nav, base, "D.3 · error al guardar COMPROMISOS y cambio de cuenta con el fallo activo: el compromiso no se pierde, queda solo en A y una vez", async p=>{
      await falla(p, "/compras$"); await p.evaluate(()=>{ S.compras.compromisos.push({id:"qa12-c1", monto:5000, fecha:"2027-01-04", motivo:"QA12", estado:"activo"}); guardar("compras"); }); await espera(500);
      await p.evaluate(B=>cambiaDueno(B), B); const lb = await lee(p); await falla(p, null); await espera(6000); const lmid = await lee(p);
      await p.evaluate(A=>cambiaDueno(A), A); await espera(500); const la = await lee(p);
      return {ok: ninguna(lb.mem.comp, "qa12-c1") && ninguna(lmid.B.comp, "qa12-c1") && una(lmid.A.comp, "qa12-c1") && una(la.mem.comp, "qa12-c1"), det: {lb, lmid, la}}; });
    await caso(cs, nav, base, "D.3 · error al guardar INVENTARIO (lote de despensa), cambio de cuenta y vuelta: el lote vuelve solo a A, una vez", async p=>{
      await falla(p, "/despensa$"); await p.evaluate(new Function(`${LOTE("qa12-l3")} guardar("despensa");`)); await espera(500);
      await p.evaluate(B=>cambiaDueno(B), B); await p.evaluate(A=>cambiaDueno(A), A); const l1 = await lee(p);   // vuelve ANTES de que haya espacio: está en memoria
      await falla(p, null); await espera(6000); const l2 = await lee(p);
      return {ok: una(l1.mem.lotes, "qa12-l3") && una(l2.A.lotes, "qa12-l3") && ninguna(l2.B.lotes, "qa12-l3"), det: {l1, l2}}; });
    await caso(cs, nav, base, "D.3 · error al guardar una BOLETA y RECARGA ABRUPTA con el fallo activo: tras recargar, la boleta sigue (una vez) y se guarda al haber espacio", async p=>{
      await falla(p, "/prefs$"); await p.evaluate(()=>{ S.prefs.gastos.push({id:"qa12-b1", fecha:"2027-01-04", monto:8990, tienda:"QA12 boleta", origen:"boleta"}); guardar("prefs"); }); await espera(500);
      await reabre(p); const l1 = await lee(p); await falla(p, null); await espera(6000); const l2 = await lee(p);
      return {ok: l1.dueno===A && una(l1.mem.gastos, "qa12-b1") && una(l2.A.gastos, "qa12-b1") && una(l2.mem.gastos, "qa12-b1"), det: {l1, l2}}; });
    await caso(cs, nav, base, "D.3 · cambio de cuenta DURANTE un guardado pendiente (almacenamiento sano, cambio a los 50 ms): lo pendiente queda en A, nada en B (control)", async p=>{
      await p.evaluate(async B=>{ S.prefs.presupuesto = 41234; guardar("prefs"); await new Promise(r=>setTimeout(r, 50)); cambiaDueno(B); }, B); await espera(600); const l = await lee(p);
      return {ok: l.A.pres===41234 && l.B.pres!==41234 && l.mem.pres!==41234, det: l}; });
    await caso(cs, nav, base, "D.3 · CIERRE DE SESIÓN durante un guardado pendiente con el almacenamiento fallando: la pantalla deja de mostrar el cambio, no queda en el espacio neutro y se escribe en A al recuperarse", async p=>{
      await falla(p, "^ma_8/"); await p.evaluate(()=>{ S.prefs.presupuesto = 41234; guardar("prefs"); }); await espera(100);
      await p.evaluate(()=>cambiaDueno("sin_sesion")); const l1 = await lee(p); await falla(p, null); await espera(6000); const l2 = await lee(p);
      return {ok: l1.mem.pres!==41234 && l2.sinSesion.pres!==41234 && l2.A.pres===41234, det: {l1, l2}}; });
    await caso(cs, nav, base, "D.3 · CAMBIO DE CUENTA con el almacenamiento LLENO: B no recibe el cambio de A; A lo conserva y lo recupera al volver", async p=>{
      await falla(p, "^ma_8/"); await p.evaluate(()=>{ S.prefs.presupuesto = 41234; guardar("prefs"); }); await espera(500);
      await p.evaluate(B=>cambiaDueno(B), B); const lb = await lee(p); await falla(p, null); await espera(6000);
      await p.evaluate(A=>cambiaDueno(A), A); const la = await lee(p);
      return {ok: lb.mem.pres!==41234 && lb.B.pres!==41234 && la.A.pres===41234 && la.mem.pres===41234, det: {lb, la}}; });
    await paso(cs, "D.3 · DOS PESTAÑAS guardando a la vez (la 1 con su almacenamiento fallando): al recuperarse, quedan los dos gastos, una vez cada uno", async ()=>{
      const E = await equipo(nav, base); try{ const P2 = await E.ctx.newPage(); await P2.goto(E.pag.url()); await P2.waitForFunction(()=>typeof S!=="undefined" && typeof render==="function");
        await falla(E.pag, "/prefs$"); await E.pag.evaluate(()=>{ S.prefs.gastos.push({id:"qa12-t1", fecha:"2027-01-04", monto:1000, tienda:"QA12", origen:"manual"}); guardar("prefs"); });
        await P2.evaluate(()=>{ S.prefs.gastos.push({id:"qa12-t2", fecha:"2027-01-04", monto:2000, tienda:"QA12", origen:"manual"}); guardar("prefs"); }); await espera(700);
        await falla(E.pag, null); await espera(6500); const l = await lee(E.pag), l2 = await lee(P2);
        return {ok: una(l.A.gastos, "qa12-t1") && una(l.A.gastos, "qa12-t2") && una(l.mem.gastos, "qa12-t1"), det: {l, l2}}; } finally{ await cierra(E); } });
    await caso(cs, nav, base, "D.3 · RECARGA ABRUPTA con todo el almacenamiento fallando (el cambio no alcanzó a escribirse): tras recargar sigue en pantalla y se guarda al haber espacio", async p=>{
      await falla(p, "^ma_8/"); await p.evaluate(()=>{ S.prefs.presupuesto = 41234; guardar("prefs"); }); await espera(500);
      await reabre(p); const l1 = await lee(p); await falla(p, null); await espera(6000); const l2 = await lee(p);
      return {ok: l1.mem.pres===41234 && l2.A.pres===41234, det: {l1, l2}}; });
    await caso(cs, nav, base, "D.3 · CIERRE tras persistir solo PARTE de una operación (compra: lote guardado, gasto no) y recarga: al recuperarse están las dos partes, una vez", async p=>{
      await falla(p, "/prefs$"); await p.evaluate(new Function(`${LOTE("qa12-l4")} S.prefs.gastos.push({id:"qa12-g4", fecha:"2027-01-04", monto:3000, tienda:"QA12", origen:"manual"}); guardar("despensa", "prefs");`)); await espera(500);
      await reabre(p); await falla(p, null); await espera(6000); const l = await lee(p);
      return {ok: una(l.A.lotes, "qa12-l4") && una(l.A.gastos, "qa12-g4") && una(l.mem.gastos, "qa12-g4") && una(l.mem.lotes, "qa12-l4"), det: l}; });
    await caso(cs, nav, base, "D.3 · fallo al guardar los METADATOS de propietario (ma_8/dueno): no hay mezcla; lo de B queda en B y lo de A en A, también tras recargar", async p=>{
      await falla(p, "^ma_8/dueno$"); await p.evaluate(B=>{ cambiaDueno(B); __adulto(); S.prefs.presupuesto = 42000; guardar("perfil", "prefs"); }, B); await espera(600);
      await falla(p, null); await reabre(p); const l = await lee(p);
      const memPropia = l.dueno===A ? l.mem.pres===l.A.pres : l.dueno===B ? l.mem.pres===l.B.pres : false;
      return {ok: l.A.pres===40000 && l.B.pres===42000 && memPropia, det: l}; });
    await caso(cs, nav, base, "D.3 · fallo al guardar el ESTADO DE SESIÓN al cerrar sesión: la pantalla deja de mostrar los datos de A y lo último de A queda guardado en A", async p=>{
      await p.evaluate(()=>{ S.prefs.presupuesto = 41234; guardar("prefs"); }); await falla(p, "/sesion$"); await p.evaluate(()=>cierraSesionAcceso()); await espera(500); await falla(p, null); const l = await lee(p);
      return {ok: l.dueno!==A && l.mem.pres!==41234 && l.A.pres===41234, det: l}; });
    await caso(cs, nav, base, "D.3 · fallo al guardar una COLA (eliminados por revisar) al cambiar de cuenta: la entrada de A sigue en memoria atada a A y no aparece en B", async p=>{
      await falla(p, "/borr_pend$"); const r = await p.evaluate(([A, B])=>{ BORR_PEND.push({id:"qa12q", k:"prefs", c:"prefs:gastos:qa12q", valor:{id:"qa12q", monto:777}, version:"qa12", motivo:"prueba", dueno:A, codigo:null, gen:0, estado:"pendiente", aplicado:null});
        cambiaDueno(B); return {deA: BORR_PEND.filter(x=>x.dueno===A && x.id==="qa12q").length, enB: (S.prefs.borradosRevisar||[]).filter(x=>String(x.c).endsWith("qa12q")).length}; }, [A, B]);
      await falla(p, null); return {ok: r.deA===1 && r.enB===0, det: r}; });
    // sincronización: dos equipos de la misma cuenta (servidor de prueba del repositorio)
    const dos = (nombre, fn) => paso(cs, nombre, async ()=>{ const E = await dosEquipos(nav, base, null); try{ await E.B.ctx.addInitScript(FALLA); await E.B.pag.evaluate(FALLA); return await fn(E); } finally{ await cierra(E.A, E.B); } });
    await dos("D.3 · fallo ANTES de aplicar una sección sincronizada (B no puede escribir prefs): no se informa éxito; al recuperarse B tiene lo de A, una vez", async E=>{
      await E.A.pag.evaluate(()=>{ S.prefs.gastos.push({id:"qa12-s1", fecha:"2027-01-04", monto:4321, tienda:"QA12", origen:"manual"}); guardar("prefs"); }); await espera(400); await sync(E.A.pag);
      const est = p => p.evaluate(()=>({rev: SYNC.rev && SYNC.rev.prefs, est: Object.keys((SYNC.est||{}).prefs||{}).filter(c=>c.includes("qa12-s1")), sucio: Object.keys(SYNC.sucio||{}), mem: (S.prefs.gastos||[]).map(x=>x.id)}));
      await falla(E.B.pag, "/prefs$"); const r1 = await sync(E.B.pag), e1 = await est(E.B.pag); await espera(300); await falla(E.B.pag, null); await espera(5500); const r2 = await sync(E.B.pag); await espera(400); const e2 = await est(E.B.pag);
      await sync(E.A.pag); const gA = await E.A.pag.evaluate(()=>(S.prefs.gastos||[]).filter(x=>x.id==="qa12-s1").length);
      const g = await E.B.pag.evaluate(()=>({mem: (S.prefs.gastos||[]).filter(x=>x.id==="qa12-s1").length, alm: (JSON.parse(localStorage.getItem(claveLocal("prefs"))||"{}").gastos||[]).filter(x=>x.id==="qa12-s1").length}));
      return {ok: r1.ok===false && g.mem===1 && g.alm===1 && gA===1, det: {r1, e1, r2, e2, g, gA}}; });
    await dos("D.3 · fallo DESPUÉS de aplicar una sección sincronizada (no se puede guardar el estado de la sincronización): al reintentar no se duplica nada", async E=>{
      await E.A.pag.evaluate(()=>{ S.prefs.gastos.push({id:"qa12-s2", fecha:"2027-01-04", monto:4322, tienda:"QA12", origen:"manual"}); guardar("prefs"); }); await espera(400); await sync(E.A.pag);
      await falla(E.B.pag, "/sync$"); const r1 = await sync(E.B.pag); await falla(E.B.pag, null); await sync(E.B.pag); await sync(E.A.pag); await sync(E.B.pag);
      const g = await E.B.pag.evaluate(()=>(S.prefs.gastos||[]).filter(x=>x.id==="qa12-s2").length), gA = await E.A.pag.evaluate(()=>(S.prefs.gastos||[]).filter(x=>x.id==="qa12-s2").length);
      return {ok: g===1 && gA===1, det: {r1, g, gA}}; });
    for(const st of [409, 500]) await dos(`D.3 · el servidor responde ${st} al subir: no se informa éxito, el cambio sigue pendiente y llega una vez después`, async E=>{
      let n = 0; await E.B.pag.route(/\/api\/sync2\//, async route=>{ if(route.request().method()==="PUT" && n++===0) return route.fulfill({status: st, headers:{"content-type":"application/json"}, body: JSON.stringify({error:"prueba " + st})}); await route.fallback(); });
      await E.B.pag.evaluate(()=>{ (S.prefs.gastos = S.prefs.gastos || []).push({id:"qa12-h" , fecha:"2027-01-04", monto:5555, tienda:"QA12", origen:"manual"}); guardar("prefs"); }); await espera(400);
      const r1 = await sync(E.B.pag), pend = await E.B.pag.evaluate(()=>!!(SYNC.sucio && SYNC.sucio.prefs)); await sync(E.B.pag); await sync(E.A.pag);
      const gA = await E.A.pag.evaluate(()=>(S.prefs.gastos||[]).filter(x=>x.id==="qa12-h").length), gB = await E.B.pag.evaluate(()=>(S.prefs.gastos||[]).filter(x=>x.id==="qa12-h").length);
      await E.B.pag.unroute(/\/api\/sync2\//);
      // 14.ª ronda (R13-NEW-02 corregido): con 409 la misma sincronización baja, combina y vuelve a subir. Si esa sincronización
      // terminó bien (r1.ok), el cambio YA subió y la marca de pendiente se limpia (antes quedaba puesta para siempre por el
      // defecto R13-NEW-02, y esta prueba lo tomaba como «sigue pendiente»). Si falló, debe seguir pendiente, como antes.
      return {ok: n >= 1 && (r1.ok===false || st===409) && (r1.ok===false ? pend : !pend) && gA===1 && gB===1, det: {n, r1, pend, gA, gB}}; });
    return {checks: cs, actual: act};
  }};
};
