// 14.ª ronda · BLOQUE D (P1) — persistencia, sincronización y privacidad. Auditoría de la ronda 13 (R13-AUD) sobre 1ca00aa:
//  D.19 FALLO_SECCION es de cada propietario y de cada sección, y no se borra antes de una escritura correcta;
//  D.20 tras un fallo de almacenamiento: recargar, cambiar de cuenta y volver, y reconectar no pierden la marca (y al reconectar
//       con espacio, lo recibido se vuelve a bajar y se aplica);
//  D.21 lo que OTRA cuenta dejó solo en memoria también pide confirmación al cerrar, sin mostrar sus datos;
//  D.22 el respaldo de emergencia trae solo la cuenta activa;
//  D.23 reconciliaCompras / masConsumido con el historial de consumos en UNA sola copia del lote;
//  D.24 R13-NEW-02: «prefs» ya no queda marcada como pendiente tras sincronizar (y la marca borrada no vuelve desde la copia guardada).
// El fallo se inyecta en el navegador de prueba (Storage.prototype.setItem lanza QuotaExceededError para las claves que calzan con
// el patrón; como en EME-R13). Servidor de sincronización del repositorio sobre SQLite en memoria (NO D1 real). Datos SINTÉTICOS.
export default h => {
  const {abre, paso, espera, dosEquipos, cierra, sync, recarga} = h;
  const FALLA = String.raw`(() => { if(window.__f14) return; window.__f14 = true; const o = Storage.prototype.setItem;
    Storage.prototype.setItem = function(k, v){ const pat = window.__pat14; if(pat && new RegExp(pat).test(k)) throw new DOMException("espacio lleno (prueba)", "QuotaExceededError"); return o.call(this, k, v); }; })()`;
  const SOLO_PREFS = "/prefs$", TODO = ".";
  const pat = (p, v) => p.evaluate(v=>{ window.__pat14 = v; }, v);
  const pideAntesDeSalir = async p => { let tipo = null; const hd = d => { tipo = d.type(); d.accept().catch(()=>{}); }; p.on("dialog", hd);
    try{ await p.mouse.click(5, 5); await p.evaluate(()=>{ setTimeout(()=>location.reload(), 0); }); await p.waitForTimeout(1500); } finally{ p.off("dialog", hd); } return tipo; };
  // lo recibido de «prefs» no se puede guardar: aplicaSeccion lanza y la sección queda «fallo»
  const falloRecibido = p => p.evaluate(()=>{ try{ aplicaSeccion("prefs", Object.assign({}, S.prefs, {presupuesto: 77777})); return "aplicó"; }catch(e){ return estadoSeccion("prefs"); } });
  return {
  async "PER-R14"(nav, base){
    const cs = [], act = {};
    const uno = (nombre, fn) => paso(cs, nombre, async ()=>{ const E = await abre(nav, base); try{ await E.ctx.addInitScript(FALLA); await E.pag.evaluate(FALLA); const r = await fn(E.pag, E); act[nombre.slice(0, 6)] = r.det; return r; } finally{ await cierra(E); } });
    const dos = (nombre, fn) => paso(cs, nombre, async ()=>{ const E = await dosEquipos(nav, base, null); try{ await E.A.ctx.addInitScript(FALLA); await E.A.pag.evaluate(FALLA); const r = await fn(E.A.pag, E); act[nombre.slice(0, 6)] = r.det; return r; } finally{ await cierra(E.A, E.B); } });
    // ── D.19 ──
    await uno("D.19.1 · lo recibido no se pudo guardar (sección «fallo»); la persona guarda un cambio y el almacenamiento SIGUE lleno: la marca de fallo NO se borra", async p=>{
      await pat(p, SOLO_PREFS); const e0 = await falloRecibido(p); await p.evaluate(()=>{ S.prefs.presupuesto = 12121; guardar("prefs"); }); await espera(900);
      const e1 = await p.evaluate(()=>estadoSeccion("prefs")); return {ok: e0==="fallo" && e1==="fallo", det: {e0, e1}}; });
    await uno("D.19.2 · control: con espacio de nuevo, un guardado local escribe pero NO suelta la marca (lo de aquí no es lo recibido); aplicar lo recibido sí la suelta", async p=>{
      await pat(p, SOLO_PREFS); const e0 = await falloRecibido(p); await pat(p, null); await p.evaluate(()=>{ S.prefs.presupuesto = 12122; guardar("prefs"); }); await espera(900);
      const e1 = await p.evaluate(()=>estadoSeccion("prefs")); const e2 = await p.evaluate(()=>{ RECIBIDO_EN = typeof fichaRecepcion==="function" ? fichaRecepcion() : null; try{ aplicaSeccion("prefs", Object.assign({}, S.prefs, {presupuesto: 77778})); } finally { RECIBIDO_EN = null; } return {e: estadoSeccion("prefs"), pres: S.prefs.presupuesto}; });   // auditoría 10 (R21-AUD-12): lo recibido lleva su ficha
      return {ok: e0==="fallo" && e1==="fallo" && e2.e!=="fallo" && e2.pres===77778, det: {e0, e1, e2}}; });
    await uno("D.19.3 · la marca es de CADA cuenta: en otra cuenta la sección no figura fallida, y al volver a la primera sigue «fallo»", async p=>{
      await pat(p, SOLO_PREFS); const e0 = await falloRecibido(p);
      const r = await p.evaluate(()=>{ const d0 = DUENO; cambiaDueno("qa14-otra-cuenta"); const enOtra = estadoSeccion("prefs"); cambiaDueno(d0); return {enOtra, deVuelta: estadoSeccion("prefs")}; });
      return {ok: e0==="fallo" && r.enOtra!=="fallo" && r.deVuelta==="fallo", det: Object.assign({e0}, r)}; });
    // ── D.20 ──
    await uno("D.20.1 · RECARGAR no borra la marca: tras recargar, la sección sigue «fallo» (no se toma lo que quedó en el equipo como evidencia)", async p=>{
      await pat(p, SOLO_PREFS); const e0 = await falloRecibido(p); await recarga(p); await espera(600); const e1 = await p.evaluate(()=>estadoSeccion("prefs"));
      return {ok: e0==="fallo" && e1==="fallo", det: {e0, e1}}; });
    await dos("D.20.2 · RECONECTAR: el otro equipo cambió «prefs»; aquí no se pudo guardar al recibir (fallo); con espacio de nuevo, la próxima sincronización la vuelve a bajar y la aplica", async (p, E)=>{
      await E.B.pag.evaluate(()=>{ S.prefs.presupuesto = 52525; guardar("prefs"); }); await espera(500); await sync(E.B.pag);
      await pat(p, SOLO_PREFS); const s1 = await sync(p); const e1 = await p.evaluate(()=>({estado: estadoSeccion("prefs"), pres: S.prefs.presupuesto}));
      await pat(p, null); await espera(300); const s2 = await sync(p); await espera(300); const e2 = await p.evaluate(()=>({estado: estadoSeccion("prefs"), pres: S.prefs.presupuesto}));
      return {ok: s1.ok===false && e1.estado==="fallo" && e1.pres!==52525 && s2.ok && e2.pres===52525 && e2.estado!=="fallo", det: {s1, e1, s2, e2}}; });
    // ── D.21 / D.22 ──
    await uno("D.21.1 · cambio SOLO en memoria (falla todo el almacenamiento) y luego se cambia de cuenta: cerrar o recargar PIDE confirmación (antes solo se miraba la cuenta activa)", async p=>{
      await pat(p, TODO); await p.evaluate(()=>{ S.prefs.presupuesto = 33333; guardar("prefs"); }); await espera(800);
      const r = await p.evaluate(()=>{ cambiaDueno("qa14-otra-cuenta"); return {activos: retenidosDe(DUENO).length, otras: Object.keys(RETENIDOS).length}; });
      const t = await pideAntesDeSalir(p); return {ok: r.otras > 0 && t==="beforeunload", det: Object.assign(r, {dialogo: t})}; });
    await uno("D.21.2 · en la otra cuenta el estado avisa que OTRA cuenta tiene cambios sin copia, sin mostrar quién ni qué (ni el monto ni el identificador)", async p=>{
      await pat(p, TODO); const d0 = await p.evaluate(()=>{ S.prefs.presupuesto = 33334; guardar("prefs"); return DUENO; }); await espera(800);
      const r = await p.evaluate(()=>{ cambiaDueno("qa14-otra-cuenta"); pintaEstadoGuardado(); const e = document.getElementById("estado"); return {texto: e ? e.textContent : "", title: e ? e.title || "" : "", sinGuardar: e ? e.dataset.sinGuardar || null : null}; });
      const fuga = (r.texto + " " + r.title).includes("33334") || (d0 && d0!=="local" && (r.texto + r.title).includes(d0));
      return {ok: /Otra cuenta/.test(r.texto) && !fuga, det: Object.assign(r, {fuga})}; });
    await uno("D.21.3 · control: sin cambios retenidos en ninguna cuenta, recargar NO pide confirmación", async p=>{
      const t = await pideAntesDeSalir(p); return {ok: t===null, det: {dialogo: t}}; });
    await uno("D.22 · respaldo de EMERGENCIA desde la otra cuenta: trae solo sus datos; nada de lo retenido en memoria de la primera cuenta", async p=>{
      await pat(p, TODO); await p.evaluate(()=>{ S.prefs.presupuesto = 33335; S.prefs.nota14 = "SECRETO-CUENTA-1-QA14"; guardar("prefs"); }); await espera(800);
      const r = await p.evaluate(async ()=>{ cambiaDueno("qa14-otra-cuenta"); S.prefs.presupuesto = 44446; window.__g14 = []; window.claude = {use: async ()=>({save: async ({data})=>{ window.__g14.push(String(data)); }})};
        const x = await exportaEmergencia(); delete window.claude; const g = window.__g14[0] || ""; return {x, n: window.__g14.length, propio: /44446/.test(g), ajeno: /SECRETO-CUENTA-1-QA14|33335/.test(g)}; });
      return {ok: r.n===1 && r.propio && !r.ajeno, det: r}; });
    // ── D.23 ──
    const LOTES = String.raw`window.__l14 = () => ({h: {id:"qa14-L1", alim:"qa14-d", tipo:"compra", origen:"compra", cantidad:60, unidad:"g", base:{ep:"qa14-e1", c:100}, consumos:{"qa14-ev1":40}, planUsos:{"qa14-ev1":{f:"2027-01-04", ref:"0|Almuerzo", g:40}}},
      s: c => ({id:"qa14-L1", alim:"qa14-d", tipo:"compra", origen:"compra", cantidad:c, unidad:"g"})});`;
    await uno("D.23.1 · historial en UNA copia y la otra (sin historial) dice que queda MENOS: se conserva el historial y el vínculo con el plan, y la cantidad queda POR REVISAR (no cuenta como stock)", async p=>{
      const r = await p.evaluate(L=>{ (0,eval)(L); const {h: hc, s} = __l14(); const m = masConsumido(hc, s(40)); __alim({id:"qa14-d", nombre:"Arroz QA14 lote", cat:"Cereales", kcal:350, prot:7});
        S.despensa = [m]; const g = lotesDe("qa14-d").map(x=>x.g); return {consumos: Object.keys(m.consumos||{}).length, plan: Object.keys(m.planUsos||{}).length, revisar: m.revisarCantidad || null, g}; }, LOTES);
      return {ok: r.consumos===1 && r.plan===1 && Array.isArray(r.revisar) && r.revisar.join(",")==="40,60" && r.g.every(x=>x==null), det: r}; });
    await uno("D.23.2 · control: la copia sin historial dice que queda MÁS (100): gana la que tiene historial (60), sin «por revisar»", async p=>{
      const r = await p.evaluate(L=>{ (0,eval)(L); const {h: hc, s} = __l14(); const m = masConsumido(s(100), hc); return {cantidad: m.cantidad, consumos: Object.keys(m.consumos||{}).length, revisar: m.revisarCantidad || null}; }, LOTES);
      return {ok: r.cantidad===60 && r.consumos===1 && !r.revisar, det: r}; });
    await uno("D.23.3 · por reconciliaCompras (respaldo con el historial; este equipo con la copia antigua de 40): el lote conserva consumos y plan, y queda por revisar", async p=>{
      const r = await p.evaluate(L=>{ (0,eval)(L); const {h: hc, s} = __l14(); S.compras = {marcados:[], quitados:[], compromisos:[]}; S.despensa = [s(40)];
        reconciliaCompras({despensa: [hc], compras: {marcados:[], compromisos:[]}}); const m = S.despensa.find(x=>x.id==="qa14-L1") || {};
        return {n: S.despensa.length, consumos: Object.keys(m.consumos||{}).length, plan: Object.keys(m.planUsos||{}).length, revisar: m.revisarCantidad || null}; }, LOTES);
      return {ok: r.n===1 && r.consumos===1 && r.plan===1 && Array.isArray(r.revisar), det: r}; });
    // ── D.24 (R13-NEW-02) ──
    await dos("D.24.1 · R13-NEW-02: cambio sin conexión, sincronización fallida y recarga: al sincronizar se sube y la marca «falta subir» de «prefs» queda LIMPIA (en memoria y en la copia guardada); el otro equipo recibe el cambio", async (p, E)=>{
      await p.evaluate(()=>{ S.prefs.presupuesto = 41414; guardar("prefs"); window.__f0 = window.fetch; window.fetch = () => Promise.reject(new TypeError("sin red (prueba)")); });
      await espera(400); const s1 = await sync(p); await recarga(p); await espera(900); await sync(p); await espera(300); await sync(p);
      const r = await p.evaluate(()=>({mem: Object.keys(SYNC.sucio||{}), guardada: Object.keys((ALM.get("sync")||{}).sucio||{})})); await sync(E.B.pag); const enB = await E.B.pag.evaluate(()=>S.prefs.presupuesto);
      return {ok: s1.ok===false && !r.mem.includes("prefs") && !r.guardada.includes("prefs") && enB===41414, det: Object.assign(r, {s1: s1.ok, enB})}; });
    await dos("D.24.2 · control: un cambio hecho DESPUÉS de sincronizar sí queda pendiente (en memoria y guardado) hasta la próxima sincronización", async p=>{
      await sync(p); await p.evaluate(()=>{ S.prefs.presupuesto = 41415; guardar("prefs"); guardaSync(); }); await espera(400);
      const r = await p.evaluate(()=>({mem: Object.keys(SYNC.sucio||{}), guardada: Object.keys((ALM.get("sync")||{}).sucio||{})}));
      const s = await sync(p); const r2 = await p.evaluate(()=>Object.keys(SYNC.sucio||{}));
      return {ok: r.mem.includes("prefs") && r.guardada.includes("prefs") && s.ok && !r2.includes("prefs"), det: Object.assign(r, {despues: r2})}; });
    await uno("D.24.3 · dos pestañas (combinación de la copia guardada): una marca ANTERIOR a lo confirmado no revive; una POSTERIOR se conserva", async p=>{
      const r = await p.evaluate(()=>{ if(typeof limpiaSucio!=="function") return {sinFuncion: true};
        const d = {codigo:"QA14", sucio:{}, limpio:{prefs: 5000}}, viejo = mezclaSync(JSON.parse(JSON.stringify(d)), {codigo:"QA14", sucio:{prefs: 4000}});
        const nuevo = mezclaSync(JSON.parse(JSON.stringify(d)), {codigo:"QA14", sucio:{prefs: 6000}}), legado = mezclaSync(JSON.parse(JSON.stringify(d)), {codigo:"QA14", sucio:{prefs: 1}});
        return {viejo: !!viejo.sucio.prefs, nuevo: !!nuevo.sucio.prefs, legado: !!legado.sucio.prefs}; });
      return {ok: r.viejo===false && r.nuevo===true && r.legado===false, det: r}; });
    return {checks: cs, actual: act};
  }};
};
