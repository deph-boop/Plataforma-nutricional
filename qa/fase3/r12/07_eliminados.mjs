// Bloque I.2 (R11-10): «Eliminados por revisar» mostraba solo los 20 más recientes. Se prueba con 0, 1, 20, 21 y 301 registros
// que TODOS se pueden ver y restaurar, que lo guardado no se recorta, que una restauración de un registro antiguo sobrevive a
// recargar y que todo se puede hacer con el teclado (Tab / Enter), sin ratón. Registros sintéticos (lotes de despensa «QA12»).
export default h => {
  const {paso, abre, cierra, recarga, espera} = h;
  const PREP = String.raw`
  window.__eli = nn => { S.prefs.bienvenida = {hecho:true}; S.despensa = (S.despensa||[]).filter(x=>!/^qa12e-/.test(x.id));
    S.prefs.borradosRevisar = Array.from({length: nn}, (_, i)=>({id: "br-qa12-" + i, k: "despensa", c: "l:despensa:qa12e-" + i,
      valor: {id: "qa12e-" + i, nombre: "Lote QA12 n.º " + i, alim: null, cantidad: 1, unidad: "g", verificado: true}, motivo: "prueba sintética", t: 1000 + i}));
    SYNC = {codigo: "QA12-SINTETICO-0000"}; guardaSync(); guardar("prefs","despensa"); return S.prefs.borradosRevisar.length; };
  window.__vista = () => { const filas = [...document.querySelectorAll("#sy-borrados [data-restaura]")].map(b=>b.dataset.restaura);
    return {hay: !!document.querySelector("#sy-borrados"), filas: filas.length, primera: filas[0] || null, ultima: filas[filas.length-1] || null, mas: !!document.querySelector("#sy-borr-mas"),
      todos: !!document.querySelector("#sy-borr-todos"), cuenta: (document.querySelector("#sy-borr-cuenta")||{}).textContent || null, guardados: (S.prefs.borradosRevisar||[]).length,
      enTelefono: ((ALM.get("prefs")||{}).borradosRevisar||[]).length, foco: document.activeElement ? (document.activeElement.id || document.activeElement.dataset.borrI || document.activeElement.dataset.restaura || document.activeElement.tagName) : null}; };
  `;
  const prep = async p => { await p.addScriptTag({content: PREP}); };
  const pagina = async (nav, base, nn) => { const E = await abre(nav, base); await E.ctx.route(/\/api\/(sync|estado)/, r=>r.abort("internetdisconnected"));
    await prep(E.pag); await E.pag.evaluate(nn=>__eli(nn), nn); await E.pag.evaluate(()=>{ cierraModal(); modalSync(); }); await espera(200); return E; };
  const ver = p => p.evaluate(()=>__vista());
  const clic = (p, sel) => p.evaluate(s=>{ const b = document.querySelector(s); if(!b) return false; b.click(); return true; }, sel);
  return {
  async "ELI-R12"(nav, base){
    const cs = [], act = {};
    const conN = (nombre, nn, fn) => paso(cs, nombre, async ()=>{ const E = await pagina(nav, base, nn); try{ const x = await fn(E.pag, E); act[nombre.slice(0, 8)] = x.det; return x; } finally{ await cierra(E); } });
    await conN("I.2 · 0 registros: no aparece la sección ni botones", 0, async p=>{ const v = await ver(p); return {ok: !v.hay && !v.mas && v.guardados===0, det: v}; });
    await conN("I.2 · 1 registro: se ve y no hay «ver más»", 1, async p=>{ const v = await ver(p); return {ok: v.hay && v.filas===1 && !v.mas && !v.todos, det: v}; });
    await conN("I.2 · 20 registros: se ven los 20 y no hay «ver más»", 20, async p=>{ const v = await ver(p); return {ok: v.filas===20 && !v.mas && v.guardados===20, det: v}; });
    await conN("I.2 · 21 registros: se ven 20 (el más reciente primero) con «Mostrando 20 de 21»; «Ver 1 más» muestra el más antiguo y el botón desaparece", 21, async p=>{
      const v1 = await ver(p); await clic(p, "#sy-borr-mas"); await espera(150); const v2 = await ver(p);
      return {ok: v1.filas===20 && v1.primera==="br-qa12-20" && v1.mas && /20 de 21/.test(v1.cuenta||"") && v2.filas===21 && v2.ultima==="br-qa12-0" && !v2.mas && v2.guardados===21, det: {v1, v2}}; });
    await conN("I.2 · 301 registros: se ven de a 20; «Ver todos» muestra los 301; lo guardado (memoria y teléfono) sigue siendo 301, sin recortes", 301, async p=>{
      const v1 = await ver(p); await clic(p, "#sy-borr-mas"); await espera(150); const v2 = await ver(p); await clic(p, "#sy-borr-todos"); await espera(200); const v3 = await ver(p);
      return {ok: v1.filas===20 && v1.mas && v2.filas===40 && v3.filas===301 && v3.ultima==="br-qa12-0" && !v3.mas && v3.guardados===301 && v3.enTelefono===301, det: {v1: {filas: v1.filas, cuenta: v1.cuenta}, v2: {filas: v2.filas}, v3: {filas: v3.filas, guardados: v3.guardados, enTelefono: v3.enTelefono}}}; });
    await conN("I.2 · RESTAURAR un registro antiguo (el n.º 0 de 301, fuera de los 20 más recientes) y RECARGAR: vuelve a la despensa, sale de la lista (quedan 300) y sigue así después de recargar", 301, async (p, E)=>{
      await clic(p, "#sy-borr-todos"); await espera(200); const ok1 = await clic(p, '[data-restaura="br-qa12-0"]'); await espera(250);
      const d1 = await p.evaluate(()=>({enDespensa: (S.despensa||[]).some(x=>x.id==="qa12e-0"), quedan: (S.prefs.borradosRevisar||[]).length, sigueEnLista: (S.prefs.borradosRevisar||[]).some(x=>x.id==="br-qa12-0")}));
      await recarga(p); await prep(p); const d2 = await p.evaluate(()=>({enDespensa: (S.despensa||[]).some(x=>x.id==="qa12e-0"), quedan: (S.prefs.borradosRevisar||[]).length, sigueEnLista: (S.prefs.borradosRevisar||[]).some(x=>x.id==="br-qa12-0")}));
      return {ok: ok1 && d1.enDespensa && d1.quedan===300 && !d1.sigueEnLista && d2.enDespensa && d2.quedan===300 && !d2.sigueEnLista, det: {botonEncontrado: ok1, d1, d2}}; });
    await conN("I.2 · TECLADO: con Tab se llega a «Ver 20 más», Enter muestra 20 más y el foco pasa al primero de los nuevos; Tab lleva a su «Restaurar» y Enter lo restaura", 45, async p=>{
      let llego = false; for(let i = 0; i < 120 && !llego; i++){ await p.keyboard.press("Tab"); llego = await p.evaluate(()=>document.activeElement && document.activeElement.id==="sy-borr-mas"); }
      if(!llego) return {ok: false, det: {error: "con Tab no se llegó al botón «Ver 20 más»", v: await ver(p)}};
      await p.keyboard.press("Enter"); await espera(200); const v1 = await ver(p);
      await p.keyboard.press("Tab"); const foco2 = await p.evaluate(()=>document.activeElement && document.activeElement.dataset.restaura || null);
      await p.keyboard.press("Enter"); await espera(250); const d = await p.evaluate(id=>({quedan: (S.prefs.borradosRevisar||[]).length, restaurado: !(S.prefs.borradosRevisar||[]).some(x=>x.id===id)}), foco2);
      return {ok: v1.filas===40 && v1.foco==="20" && foco2==="br-qa12-24" && d.quedan===44 && d.restaurado, det: {v1: {filas: v1.filas, foco: v1.foco}, foco2, d}}; });
    return {checks: cs, actual: act};
  }};
};
