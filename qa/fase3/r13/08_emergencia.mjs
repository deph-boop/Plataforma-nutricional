// R12-10 (13.ª ronda, P1): PERSISTENCIA DE EMERGENCIA. Fallan a la vez localStorage, sessionStorage y la conexión. La app
// debe distinguir una copia que sobrevive (copia temporal de la pestaña) de una que existe solo en memoria, avisar ANTES de
// perder la última copia (recargar/cerrar), ofrecer un respaldo de emergencia SOLO de la cuenta activa y nunca prometer
// recuperación sin una copia. El fallo se inyecta en el navegador de prueba (Storage.prototype.setItem lanza
// QuotaExceededError para las claves que calzan con el patrón); la conexión se corta con route.abort. Datos SINTÉTICOS.
export default h => {
  const {abre, chk, paso, espera, dosEquipos, cierra} = h;
  // el patrón vive en una variable de la ventana (no en el almacenamiento, que es justamente lo que falla)
  const FALLA = String.raw`(() => { if(window.__f13) return; window.__f13 = true; const o = Storage.prototype.setItem;
    Storage.prototype.setItem = function(k, v){ const pat = window.__pat13; if(pat && new RegExp(pat).test(k)) throw new DOMException("espacio lleno (prueba)", "QuotaExceededError"); return o.call(this, k, v); }; })()`;
  const TODO = ".", SOLO_LOCAL = "^(?!ma_8_retenidos$)";
  const estado = p => p.evaluate(()=>{ const e = document.getElementById("estado"); return {texto: e ? e.textContent : null, persistencia: e ? e.dataset.persistencia || null : null,
    espejo: typeof RET_ESPEJO_OK!=="undefined" ? RET_ESPEJO_OK : null, pendientes: typeof retenidosDe==="function" ? retenidosDe(DUENO) : null, pres: S.prefs.presupuesto}; });
  const cambia = (p, v) => p.evaluate(v=>{ S.prefs.presupuesto = v; guardar("prefs"); }, v);
  // ¿recargar dispara el aviso del navegador? (se registra el diálogo y se acepta para seguir)
  const pideAntesDeSalir = async p => { let tipo = null; const h = d => { tipo = d.type(); d.accept().catch(()=>{}); }; p.on("dialog", h);
    // Chromium solo muestra el aviso si la persona ya interactuó con la página: un clic real en el título
    try{ await p.mouse.click(5, 5); await p.evaluate(()=>{ setTimeout(()=>location.reload(), 0); }); await p.waitForTimeout(1500); } finally{ p.off("dialog", h); } return tipo; };
  return {
  async "EME-R13"(nav, base){
    const cs = [], act = {};
    const dos = (nombre, fn) => paso(cs, nombre, async ()=>{ const E = await dosEquipos(nav, base, null);
      try{ await E.A.ctx.addInitScript(FALLA); await E.A.pag.evaluate(FALLA); await E.A.pag.route(/\/api\//, r=>r.abort()); return await fn(E.A.pag, E); } finally{ await cierra(E.A, E.B); } });
    await dos("8.1 fallan localStorage, sessionStorage y la conexión: el estado dice que el cambio está SOLO en esta pantalla (no «sin guardar» a secas) y la app sabe que no hay copia", async p=>{
      await p.evaluate(p=>{ window.__pat13 = p; }, TODO); await cambia(p, 33333); await espera(800); const e = await estado(p); act.c81 = e;
      return {ok: e.pendientes && e.pendientes.includes("prefs") && e.espejo===false && e.persistencia==="memoria" && /SOLO en esta pantalla/.test(e.texto||""), det: e}; });
    await dos("8.2 control: falla solo localStorage (sessionStorage funciona): el estado dice «copia temporal» (sobrevive a recargar, no a cerrar)", async p=>{
      await p.evaluate(p=>{ window.__pat13 = p; }, SOLO_LOCAL); await cambia(p, 33334); await espera(800); const e = await estado(p);
      const txt = await p.evaluate(()=>{ modalEmergencia && modalEmergencia(); const m = document.querySelector("[data-persistencia-texto]"); const t = m ? m.textContent : null; cierraModal(); return t; });
      act.c82 = {e, txt}; return {ok: e.espejo===true && e.persistencia==="pestana" && /copia temporal/.test(e.texto||"") && /NO a cerrar/.test(txt||""), det: act.c82}; });
    await dos("8.3 sin ninguna copia, RECARGAR pide confirmación antes (aviso del navegador); con una copia temporal, no", async p=>{
      await p.evaluate(p=>{ window.__pat13 = p; }, TODO); await cambia(p, 33335); await espera(800); const t1 = await pideAntesDeSalir(p);
      act.c83 = {sinCopia: t1}; return {ok: t1==="beforeunload", det: act.c83}; });
    await dos("8.3b control: con la copia temporal de la pestaña, recargar NO pide confirmación y el cambio vuelve tras recargar", async p=>{
      await p.evaluate(p=>{ window.__pat13 = p; }, SOLO_LOCAL); await cambia(p, 33336); await espera(800); const t2 = await pideAntesDeSalir(p);
      await p.waitForLoadState("load").catch(()=>{}); await espera(800); await p.evaluate(FALLA).catch(()=>{}); const e = await estado(p).catch(()=>null);
      act.c83b = {t2, e}; return {ok: t2===null && !!e && e.pres===33336, det: act.c83b}; });
    await dos("8.4 RESPALDO DE EMERGENCIA desde el aviso: incluye el cambio no guardado (33.337) de la cuenta activa y NADA de lo retenido de otra cuenta", async p=>{
      await p.evaluate(p=>{ window.__pat13 = p; }, TODO); await cambia(p, 33337); await espera(800);
      const r = await p.evaluate(async ()=>{ RETENIDOS["otra-cuenta-qa13"] = {prefs: {v: JSON.stringify({presupuesto: 99999, nota: "SECRETO-OTRA-CUENTA"}), base: null, t: Date.now()}};
        window.__guardado13 = []; window.claude = {use: async ()=>({save: async ({data, filename})=>{ window.__guardado13.push({data: String(data), filename}); }})};
        const e = document.getElementById("estado"); if(!e || !e.onclick) return {sinBoton: true}; e.onclick(); const b = document.querySelector("#exporta-emergencia"); if(!b) return {sinExportar: true};
        b.click(); await new Promise(r=>setTimeout(r, 400)); delete window.claude; cierraModal(); const g = window.__guardado13[0];
        return {n: window.__guardado13.length, archivo: g && g.filename, tiene: !!g && JSON.parse(g.data).datos.prefs.presupuesto===33337, ajena: !!g && /SECRETO-OTRA-CUENTA|99999/.test(g.data)}; });
      act.c84 = r; return {ok: r.n===1 && r.tiene===true && r.ajena===false, det: r}; });
    await dos("8.5 la pantalla de privacidad (sesión cerrada) ya no promete «quedó guardado» si no hay copia: dice que se pierde al recargar o cerrar", async p=>{
      await p.evaluate(p=>{ window.__pat13 = p; }, TODO); await cambia(p, 33338); await espera(800);
      const t = await p.evaluate(()=>{ BLOQUEO_PESTANA = {motivo: "Se cerró la sesión (prueba QA13)."}; render(); const x = document.querySelector("[data-pestana-bloqueada]"); return x ? x.textContent.replace(/\s+/g, " ") : null; });
      act.c85 = t; return {ok: !!t && !/quedó guardado/.test(t) && /se pierden/.test(t), det: t}; });
    await dos("8.6 control: al volver el espacio, lo retenido se escribe solo (reintento) y el aviso desaparece; recargar ya no pide confirmación", async p=>{
      await p.evaluate(p=>{ window.__pat13 = p; }, TODO); await cambia(p, 33339); await espera(800); const e0 = await estado(p);
      await p.evaluate(()=>{ window.__pat13 = null; }); await espera(6500); const e1 = await estado(p); const t = await pideAntesDeSalir(p);
      act.c86 = {e0, e1, t}; return {ok: e0.pendientes && e0.pendientes.includes("prefs") && e1.pendientes && e1.pendientes.length===0 && !e1.persistencia && t===null, det: act.c86}; });
    return {checks: cs, actual: act};
  }};
};
