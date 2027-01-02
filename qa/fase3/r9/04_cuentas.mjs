// R8-04 (P0): aislamiento entre cuentas (al cerrar sesión, durante GET/PUT, con dos pestañas, versión antigua, respaldo,
// cierre del navegador). R8-05 (P0): la cola de borrados por revisar queda atada a su propietario y nunca se vuelca en otra
// cuenta. Se revisa el almacenamiento del teléfono, lo que se ve en pantalla y lo que guarda el servidor del repositorio.
export default h => {
  const {abre, recarga, chk, paso, sync, espera, clic, cierra, d1Memoria, conServidorSync, nuevoCod, ayuda7, pestana} = h;
  const MARCA_A = "QA tienda A9", MARCA_B = "QA tienda B9";
  const cuenta = async (nav, base, DB, pres, alergia, marca) => { const E = await abre(nav, base); await conServidorSync(E.ctx, DB); const codigo = nuevoCod();
    await E.pag.evaluate(([c, p, a, m])=>{ __adulto(); S.prefs.presupuesto = p; S.prefs.alergias = [a]; S.prefs.gastos = [{id:"g-"+a, fecha:"2027-01-04", monto:p/10, tienda:m, origen:"manual", ref:"qa-"+a}];
      guardar("perfil","prefs"); adoptaLocal(duenoDeCodigo(c)); SYNC = {codigo:c}; SYNC_GEN++; guardaSync(); }, [codigo, pres, alergia, marca]);
    await espera(400); await sync(E.pag); await espera(300); await sync(E.pag); return {E, codigo}; };
  // foto: memoria, pantalla (perfil y compras) y almacenamiento del teléfono por propietario
  const FOTO = String.raw`window.__foto9 = (marcas) => { const out = {pres: S.prefs.presupuesto, alergias: (S.prefs.alergias||[]).slice().sort(), gastos: (S.prefs.gastos||[]).map(g=>g.tienda).sort(),
      dueno: DUENO, codigo: SYNC.codigo || null, borrados: (S.prefs.borradosRevisar||[]).map(x=>x.motivo + "|" + JSON.stringify(x.valor)).join(" ")};
    let vis = ""; try{ SUBVISTA = null; ir("perfil"); render(); vis += document.body.innerText; ir("compras"); render(); vis += document.body.innerText; }catch(e){}
    out.pantalla = Object.fromEntries(marcas.map(m=>[m, vis.includes(m)]));
    const porDueno = {}; Object.keys(localStorage).filter(k=>k.startsWith(ALM_PRE)).forEach(k=>{ const d = k.slice(ALM_PRE.length).split("/")[0]; const v = localStorage.getItem(k)||"";
      marcas.forEach(m=>{ if(v.includes(m)) (porDueno[d] = porDueno[d] || []).includes(m) || porDueno[d].push(m); }); });
    out.almacen = porDueno; return out; };`;
  const usaCodigo = async (p, codigo) => {
    await p.evaluate(()=>modalSync()); await espera(150);
    if(await p.locator("#sy-sale").count()){ await clic(p, "#sy-sale"); await clic(p, "#cf-si"); await espera(200); await p.evaluate(()=>{ if(typeof cierraModal==="function") cierraModal(); modalSync(); }); await espera(150); }
    await p.fill("#sy-cod", codigo); await clic(p, "#sy-usa");
    await p.waitForFunction(()=>{ const m = document.querySelector("#modal"); return m && /Equipo conectado|⚠|De quién/.test(m.textContent); }, null, {timeout:15000}).catch(()=>{});
    if(await p.locator("#sy-aparte").count()){ await clic(p, "#sy-aparte"); await p.waitForFunction(()=>{ const m = document.querySelector("#modal"); return m && /Equipo conectado|⚠/.test(m.textContent); }, null, {timeout:15000}).catch(()=>{}); }
    const txt = await p.evaluate(()=>{ const m = document.querySelector("#modal"); const t = m ? m.textContent : ""; if(typeof cierraModal==="function") cierraModal(); return t; }); await espera(300); return txt; };
  const desconecta = async p => { await p.evaluate(()=>modalSync()); await espera(150); await clic(p, "#sy-sale"); await clic(p, "#cf-si"); await espera(300); await p.evaluate(()=>{ if(typeof cierraModal==="function") cierraModal(); }); };
  const servidor = async (nav, base, DB, codigo) => { const L = await abre(nav, base); await conServidorSync(L.ctx, DB); await L.pag.addScriptTag({content: FOTO});
    await L.pag.evaluate(c=>{ SYNC = {codigo:c, inicial:true}; SYNC_GEN++; guardaSync(); }, codigo); await sync(L.pag); const f = await L.pag.evaluate(m=>__foto9(m), [MARCA_A, MARCA_B]); await L.ctx.close(); return f; };
  // retraso de las respuestas del servidor (para cambiar de cuenta con una petición en curso)
  const retrasa = async (ctx, ms, metodo) => { const st = {on:false}; await ctx.route("**/api/sync**", async r=>{ if(st.on && (!metodo || r.request().method()===metodo)){ await new Promise(ok=>setTimeout(ok, ms)); } return r.fallback(); }); return st; };
  return {
  async "CTA-R9"(nav, base){
    const cs = [], act = {}, DB = d1Memoria();
    const {E: EA, codigo: cA} = await cuenta(nav, base, DB, 41111, "maní", MARCA_A);
    const {E: EB, codigo: cB} = await cuenta(nav, base, DB, 52222, "soya", MARCA_B); await cierra(EB);
    const P = EA.pag; await ayuda7(P); await P.addScriptTag({content: FOTO});
    const foto = () => P.evaluate(m=>__foto9(m), [MARCA_A, MARCA_B]);
    const dA = await P.evaluate(c=>duenoDeCodigo(c), cA), dB = await P.evaluate(c=>duenoDeCodigo(c), cB);
    const limpioB = (f, s) => f.pres===52222 && f.alergias.join()==="soya" && !f.gastos.includes(MARCA_A) && !f.pantalla[MARCA_A] && !(f.almacen[dB]||[]).includes(MARCA_A) && (!s || (s.pres===52222 && !s.gastos.includes(MARCA_A) && s.alergias.join()==="soya"));
    // 1 · A anota gastos y alergias, cierra sesión, entra B
    await paso(cs, "R8-04 caso 1 · A anota un gasto y una alergia, cierra sesión (Desconectar): sus datos dejan de verse; entra B: ve solo lo de B (memoria, pantalla, almacenamiento de B y servidor de B); al volver, A tiene lo suyo", async ()=>{
      await P.evaluate(()=>{ S.prefs.alergias = ["maní","kiwi"]; S.prefs.gastos.push({id:"g-a2", fecha:"2027-01-05", monto:3000, tienda:"QA tienda A9 bis", origen:"manual", ref:"qa-a2"}); guardar("prefs"); });
      await desconecta(P); const fuera = await foto();
      await usaCodigo(P, cB); await sync(P); const enB = await foto(), sB = await servidor(nav, base, DB, cB);
      await usaCodigo(P, cA); await sync(P); const enA = await foto();
      act.c1 = {fuera, enB, sB, enA};
      return {ok: !fuera.pantalla[MARCA_A] && fuera.pres!==41111 && !fuera.gastos.length && fuera.dueno!==dA && !(fuera.almacen[fuera.dueno]||[]).includes(MARCA_A) && limpioB(enB, sB) && enA.alergias.includes("kiwi") && enA.gastos.includes("QA tienda A9 bis"), det: act.c1}; });
    // 2 · cambio de presupuesto sin internet, luego B
    await paso(cs, "R8-04 caso 2 · A cambia el presupuesto SIN internet (43.333) y luego entra B: B no lo recibe; al volver a A (con internet) el cambio está y sube a la cuenta A", async ()=>{
      await EA.ctx.setOffline(true); await P.evaluate(()=>{ S.prefs.presupuesto = 43333; guardar("prefs"); }); await espera(400); await sync(P).catch(()=>{}); await EA.ctx.setOffline(false);
      await usaCodigo(P, cB); await sync(P); const enB = await foto(), sB = await servidor(nav, base, DB, cB);
      await usaCodigo(P, cA); await sync(P); await sync(P); const enA = await foto(), sA = await servidor(nav, base, DB, cA);
      act.c2 = {enB, sB, enA, sA}; return {ok: limpioB(enB, sB) && enA.pres===43333 && sA.pres===43333, det: act.c2}; });
    // 3 · datos pendientes de sincronizar al cambiar (sin esperar el guardado)
    await paso(cs, "R8-04 caso 3 · A agrega «sésamo» y cambia de cuenta de inmediato: el cambio queda en el espacio de A (no en B, ni en pantalla de B), y sube a A al volver", async ()=>{
      await P.evaluate(()=>{ S.prefs.alergias = [...new Set([...(S.prefs.alergias||[]), "sésamo"])]; guardar("prefs"); });
      await usaCodigo(P, cB); const enB = await foto(); const almA = await P.evaluate(d=>localStorage.getItem(ALM_PRE + d + "/prefs")||"", dA);
      await sync(P); const sB = await servidor(nav, base, DB, cB);
      await usaCodigo(P, cA); await sync(P); const sA = await servidor(nav, base, DB, cA);
      act.c3 = {enB, sB, aEnAlmacenA: almA.includes("sésamo"), sA};
      return {ok: limpioB(enB, sB) && !enB.alergias.includes("sésamo") && almA.includes("sésamo") && sA.alergias.includes("sésamo") && !sB.alergias.includes("sésamo"), det: act.c3}; });
    // 4 / 5 · cambio de cuenta DURANTE un GET y durante un PUT de A
    for(const [n, metodo] of [[4, "GET"], [5, "PUT"]]){
      await paso(cs, `R8-04 caso ${n} · cambio a B mientras una petición ${metodo} de A está en curso (respuesta retrasada 2,5 s): la respuesta tardía no modifica B (memoria, almacenamiento, servidor) y A no pierde su cambio`, async ()=>{
        const st = await retrasa(EA.ctx, 2500, metodo);
        await P.evaluate(v=>{ S.prefs.presupuesto = v; guardar("prefs"); }, 44000 + n); await espera(350);
        st.on = true; P.evaluate(()=>sincroniza().catch(()=>{})); await espera(300); st.on = false;
        await usaCodigo(P, cB); await espera(3000); await sync(P); const enB = await foto(), sB = await servidor(nav, base, DB, cB);
        await usaCodigo(P, cA); await sync(P); await sync(P); const enA = await foto(), sA = await servidor(nav, base, DB, cA);
        await EA.ctx.unroute("**/api/sync**").catch(()=>{});
        act["c"+n] = {enB, sB, enA, sA}; return {ok: limpioB(enB, sB) && enA.pres===44000+n && sA.pres===44000+n, det: act["c"+n]}; });
    }
    // 6 · cambio de código (desconectar) con una respuesta pendiente
    await paso(cs, "R8-04 caso 6 · A se desconecta mientras un GET de A está en curso: la respuesta tardía no vuelve a mostrar ni a escribir datos de A en el espacio sin cuenta", async ()=>{
      const st = await retrasa(EA.ctx, 2500, "GET"); st.on = true; P.evaluate(()=>sincroniza().catch(()=>{})); await espera(300); st.on = false;
      await desconecta(P); await espera(3200); const fuera = await foto();
      await EA.ctx.unroute("**/api/sync**").catch(()=>{});
      act.c6 = fuera; const ok = fuera.dueno!==dA && fuera.dueno!==dB && fuera.pres!==44005 && !fuera.gastos.length && !fuera.pantalla[MARCA_A] && !(fuera.almacen[fuera.dueno]||[]).includes(MARCA_A) && !fuera.codigo;
      await usaCodigo(P, cA); await sync(P); return {ok, det: fuera}; });
    // 7 · dos pestañas con propietarios distintos
    await paso(cs, "R8-04 caso 7 · pestaña 1 con A (cambio sin guardar) y pestaña 2 pasa a B: el cambio de la pestaña 1 queda en A; B no recibe nada de A; la pestaña 1 avisa que se cambió de cuenta", async ()=>{
      const P2 = await pestana(EA.ctx, base); await P2.addScriptTag({content: FOTO});
      await P.evaluate(()=>{ S.prefs.presupuesto = 47777; guardar("prefs"); });
      await usaCodigo(P2, cB); await espera(500); await sync(P2);
      await P.evaluate(()=>{ S.prefs.alergias = [...new Set([...(S.prefs.alergias||[]), "mostaza"])]; guardar("prefs"); }); await espera(600);
      const almA = await P.evaluate(d=>localStorage.getItem(ALM_PRE + d + "/prefs")||"", dA), almB = await P.evaluate(d=>localStorage.getItem(ALM_PRE + d + "/prefs")||"", dB);
      const aviso = await P.evaluate(()=>!!document.querySelector("[data-otro-dueno]")), enB = await P2.evaluate(m=>__foto9(m), [MARCA_A, MARCA_B]), sB = await servidor(nav, base, DB, cB);
      act.c7 = {aEnA: almA.includes("47777") && almA.includes("mostaza"), bTieneA: almB.includes("47777") || almB.includes("mostaza") || almB.includes(MARCA_A), aviso, enB, sB};
      await P2.close(); await recarga(P); await ayuda7(P); await P.addScriptTag({content: FOTO}); await usaCodigo(P, cA); await sync(P);
      return {ok: act.c7.aEnA && !act.c7.bTieneA && aviso && limpioB(enB, sB) && !sB.alergias.includes("mostaza"), det: act.c7}; });
    // 8 · recuperación desde una versión antigua mientras hay otra cuenta abierta
    await paso(cs, "R8-04 caso 8 · con B abierta, una versión antigua escribe ma_prefs (99.999, kiwi): no se asigna a B (ni en memoria ni en el espacio de B) y queda guardado APARTE, sin propietario, recuperable", async ()=>{
      await usaCodigo(P, cB); await sync(P);
      await P.evaluate(()=>{ localStorage.setItem("ma_prefs", JSON.stringify({presupuesto:99999, alergias:["kiwi"], gastos:[{id:"g-v", fecha:"2026-12-01", monto:999, tienda:"QA version antigua"}]})); });
      await recarga(P); await ayuda7(P); await P.addScriptTag({content: FOTO});
      const enB = await foto(), est = await P.evaluate(d=>({neutro: localStorage.getItem(ALM_PRE + "sin_dueno/version_antigua")||"", enB: localStorage.getItem(ALM_PRE + d + "/version_antigua")||""}), dB);
      act.c8 = {enB, neutro: est.neutro.includes("99999"), enEspacioB: est.enB.includes("99999")};
      return {ok: enB.pres===52222 && !enB.alergias.includes("kiwi") && act.c8.neutro && !act.c8.enEspacioB, det: act.c8}; });
    // 9 · importaciones de distinta procedencia
    await paso(cs, "R8-04 caso 9 · con B abierta se importa (clic real) un respaldo exportado desde A: solo cambia B (decisión explícita); el espacio de A y el servidor de A no cambian", async ()=>{
      const sA0 = await servidor(nav, base, DB, cA);
      const json = JSON.stringify({version:"0.1", fecha:"2027-01-06", datos:{prefs:{presupuesto: 41111, alergias:["maní"], gastos:[{id:"g-imp", fecha:"2027-01-04", monto:4111, tienda:"QA importado A", origen:"manual", ref:"qa-imp"}]}}});
      await P.evaluate(()=>{ SUBVISTA = null; ir("perfil"); render(); });
      await P.evaluate(()=>{ SUBVISTA = "datos"; render(); }).catch(()=>{});
      const hay = await P.$("#archivo-import"); if(hay){ await P.setInputFiles("#archivo-import", {name:"de-A.json", mimeType:"application/json", buffer: Buffer.from(json)}); await P.waitForSelector("#cf-si", {timeout:5000}); await clic(P, "#cf-si"); await espera(400); }
      await sync(P); const sA = await servidor(nav, base, DB, cA), almA = await P.evaluate(d=>localStorage.getItem(ALM_PRE + d + "/prefs")||"", dA);
      act.c9 = {importado: !!hay, sA0, sA, aTieneImportado: almA.includes("QA importado A") || sA.gastos.includes("QA importado A")};
      return {ok: !!hay && !act.c9.aTieneImportado && JSON.stringify(sA.gastos)===JSON.stringify(sA0.gastos) && sA.pres===sA0.pres, det: act.c9}; });
    // 10 · cierre y reapertura del navegador
    await paso(cs, "R8-04 caso 10 · se cierra el navegador con B abierta y se vuelve a abrir: sigue B (sus datos), nada de A en pantalla; el espacio de A sigue intacto", async ()=>{
      const estado = await EA.ctx.storageState();
      const N = await nav.newContext({storageState: estado, serviceWorkers:"block", timezoneId:"America/Santiago", locale:"es-CL"}); await conServidorSync(N, DB);
      const Q = await pestana(N, base); await Q.addScriptTag({content: FOTO}); const f = await Q.evaluate(m=>__foto9(m), [MARCA_A, MARCA_B]);
      const almA = await Q.evaluate(d=>localStorage.getItem(ALM_PRE + d + "/prefs")||"", dA); await N.close();
      act.c10 = {f, aIntacto: almA.includes(MARCA_A)}; return {ok: f.dueno===dB && !f.pantalla[MARCA_A] && !f.gastos.includes(MARCA_A) && act.c10.aIntacto, det: act.c10}; });
    // R8-05 · cola de borrados por revisar con una sincronización cortada por el cambio de cuenta
    await paso(cs, "R8-05 · con la cola de borrados de A en curso (una pendiente y una ya aplicada) se cambia a B y B sincroniza: NADA de la cola de A aparece en B (memoria, almacenamiento, servidor); lo aplicado queda en A", async ()=>{
      await usaCodigo(P, cA); await sync(P);
      await P.evaluate(()=>{ anotaBorrado("prefs", "l:gastos:qa-bp1", {id:"qa-bp1", tienda:"QA cola A pendiente"}, "prueba R8-05 pendiente");
        anotaBorrado("compras", "l:compromisos:qa-bp2", {id:"qa-bp2", nombre:"QA cola A aplicada"}, "prueba R8-05 aplicada"); if(BORR_PEND.length && "estado" in BORR_PEND[BORR_PEND.length-1]) BORR_PEND[BORR_PEND.length-1].estado = "aplicado"; });
      await usaCodigo(P, cB); await sync(P); await sync(P);
      const enB = await foto(), sB = await servidor(nav, base, DB, cB), almB = await P.evaluate(d=>localStorage.getItem(ALM_PRE + d + "/prefs")||"", dB);
      await usaCodigo(P, cA); await sync(P); const enA = await foto();
      act.r805 = {enB: enB.borrados, sB: sB.borrados, almB: almB.includes("QA cola A"), enA: enA.borrados};
      return {ok: !/QA cola A/.test(enB.borrados) && !/QA cola A/.test(sB.borrados) && !act.r805.almB && /QA cola A aplicada/.test(enA.borrados), det: act.r805}; });
    await cierra(EA);
    return {checks: cs, actual: act};
  }};
};
