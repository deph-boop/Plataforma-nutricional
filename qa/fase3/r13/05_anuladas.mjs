// R12-05 (13.ª ronda, P1): el LOTE de una compra ANULADA no vuelve a estar disponible aunque esté en las DOS copias (respaldo
// y este equipo). Antes reconciliaCompras unía las dos copias (masConsumido) ANTES de mirar si la compra estaba anulada: un
// lote de 1.000 g de una compra anulada quedaba disponible. Con evidencia contradictoria (la compra se anuló pero el lote
// tiene consumo) se conserva el historial y queda POR REVISAR (no disponible) hasta que la persona lo confirme.
// Rutas: importar (selector real), recuperación interna (la misma llamada que el respaldo previo a la sincronización),
// sincronización entre dos equipos y recarga. Datos SINTÉTICOS.
export default h => {
  const {abre, recarga, chk, paso, espera, sync, dosEquipos, cierra} = h;
  const PREP = String.raw`
  window.__a13 = () => { __adulto(); S.prefs.alergias = []; S.prefs.miembros = []; if(typeof sincronizaHogar==="function") sincronizaHogar();
    S.alimentos = S.alimentos.filter(x=>x.id!=="qa13-a-ar").concat({id:"qa13-a-ar", ref:"fdc:qa13aar", nombre:"Arroz QA13 anuladas", cat:"Cereales", kcal:360, prot:7}); guardar("perfil","prefs","alimentos"); };
  window.__C = anulado => Object.assign({id:"cm-qa13-a", alim:"qa13-a-ar", g:1000, monto:5000, fecha:hoyISO(), creado: 1767000000000, origen:"marcado", pago:null, lote:"qa13-a-L"}, anulado ? {anulado:{t: 1767000100000, motivo:"desmarcado"}} : {});
  window.__L = cant => ({id:"qa13-a-L", nombre:"Arroz QA13 anuladas", alim:"qa13-a-ar", cantidad:cant, cantidadInicial:1000, unidad:"g", vence:null, origen:"compra", fecha:hoyISO(), compra:hoyISO(), verificado:true, lugar:"despensa"});
  window.__dispo = () => { const l = (S.despensa||[]).find(d=>d.id==="qa13-a-L"); const t = tengoEnCasa("qa13-a-ar");
    return {g: t.g, hay: t.hay, lote: l ? {cant: l.cantidad, ini: l.cantidadInicial, verificado: l.verificado, revisar: l.revisarCompra || null} : null,
      comp: (listaCompromisos().find(c=>c.id==="cm-qa13-a") || {}).anulado ? "anulado" : listaCompromisos().some(c=>c.id==="cm-qa13-a") ? "abierto" : "no está",
      marcado: (S.compras.marcados||[]).includes("qa13-a-ar"), dispoLista: lotesDe("qa13-a-ar").filter(x=>F3.loteApto(x, FECHA)).reduce((a, x)=>a + (x.g||0), 0)}; };
  window.__respaldoA = (anulado, cant) => JSON.stringify({version:"0.1", fecha: hoyISO(), datos: Object.assign(Object.fromEntries(CLAVES.map(k=>[k, JSON.parse(JSON.stringify(S[k]))])),
    {compras: {marcados:["qa13-a-ar"], quitados:[], compromisos:[__C(anulado)], aDespensa:{"qa13-a-ar":"qa13-a-L"}}, despensa: [__L(cant)]})});
  `;
  const prep = p => p.evaluate(P=>(0,eval)(P), PREP);
  const importa = async (p, txt) => { await p.evaluate(()=>{ cierraModal(); SUBVISTA = null; TAB = "perfil"; render(); });
    await p.setInputFiles("#archivo-import", {name: "respaldo.json", mimeType: "application/json", buffer: Buffer.from(txt)});
    await p.waitForSelector("#cf-si", {timeout: 8000}); await p.evaluate(()=>document.querySelector("#cf-si").click()); await espera(700); await p.evaluate(()=>{ cierraModal(); }); };
  // no disponible = no suma stock en la lista ni en «tengo en casa»
  const noDispo = d => !(d.dispoLista > 0) && !(d.g > 0);
  return {
  async "ANU-R13"(nav, base){
    const cs = [], act = {};
    { const {ctx, pag, errores} = await abre(nav, base); await prep(pag);
      await paso(cs, "5.1 IMPORTAR: la compra está ANULADA aquí y el lote de 1.000 g está en el respaldo Y en este equipo: el lote no vuelve a estar disponible", async ()=>{
        await pag.evaluate(()=>{ __a13(); S.compras = {marcados:[], quitados:[], compromisos:[__C(true)]}; S.despensa = [__L(1000)]; guardar("compras","despensa"); });
        const txt = await pag.evaluate(()=>__respaldoA(false, 1000)); await importa(pag, txt); const d = await pag.evaluate(()=>__dispo());
        act.c51 = d; return {ok: noDispo(d) && d.comp==="anulado" && !d.marcado, det: d}; });
      await paso(cs, "5.2 RECARGA tras importar: sigue sin estar disponible", async ()=>{
        await recarga(pag); await prep(pag); const d = await pag.evaluate(()=>__dispo()); act.c52 = d; return {ok: noDispo(d) && d.comp==="anulado", det: d}; });
      await paso(cs, "5.3 RECUPERACIÓN INTERNA (la misma regla del respaldo previo a la sincronización): compra anulada, lote en las dos copias → no disponible", async ()=>{
        const d = await pag.evaluate(()=>{ __a13(); S.compras = {marcados:["qa13-a-ar"], quitados:[], compromisos:[__C(true)], aDespensa:{"qa13-a-ar":"qa13-a-L"}}; S.despensa = [__L(1000)];
          const antes = {compras: JSON.parse(JSON.stringify(S.compras)), despensa: [__L(1000)]}; const r = reconciliaCompras(antes, []); return Object.assign(__dispo(), {r}); });
        act.c53 = d; return {ok: noDispo(d) && !d.marcado, det: d}; });
      await paso(cs, "5.4 evidencia CONTRADICTORIA (compra anulada, pero el lote de este equipo tiene 400 g consumidos): se conserva el lote con su historial (1.000 → 600 g) POR REVISAR y no cuenta como disponible", async ()=>{
        const d = await pag.evaluate(()=>{ __a13(); S.compras = {marcados:["qa13-a-ar"], quitados:[], compromisos:[__C(true)]}; S.despensa = [__L(1000)];
          const antes = {compras: JSON.parse(JSON.stringify(S.compras)), despensa: [__L(600)]}; reconciliaCompras(antes, []); return __dispo(); });
        act.c54 = d; return {ok: !!d.lote && d.lote.cant===600 && d.lote.ini===1000 && !!d.lote.revisar && noDispo(d), det: d}; });
      await paso(cs, "5.5 control: compra ABIERTA, lote en las dos copias (600 g aquí, 1.000 g en el respaldo): queda el más consumido (600 g) y SÍ está disponible", async ()=>{
        const d = await pag.evaluate(()=>{ __a13(); S.compras = {marcados:["qa13-a-ar"], quitados:[], compromisos:[__C(false)], aDespensa:{"qa13-a-ar":"qa13-a-L"}}; S.despensa = [__L(1000)];
          const antes = {compras: JSON.parse(JSON.stringify(S.compras)), despensa: [__L(600)]}; reconciliaCompras(antes, []); return __dispo(); });
        act.c55 = d; return {ok: d.lote && d.lote.cant===600 && !d.lote.revisar && d.dispoLista===600, det: d}; });
      await paso(cs, "5.6 control: IMPORTAR con la compra abierta en los dos lados: el lote sigue disponible (1.000 g)", async ()=>{
        await pag.evaluate(()=>{ __a13(); S.compras = {marcados:["qa13-a-ar"], quitados:[], compromisos:[__C(false)], aDespensa:{"qa13-a-ar":"qa13-a-L"}}; S.despensa = [__L(1000)]; guardar("compras","despensa"); });
        const txt = await pag.evaluate(()=>__respaldoA(false, 1000)); await importa(pag, txt); const d = await pag.evaluate(()=>__dispo());
        act.c56 = d; return {ok: d.dispoLista===1000 && d.comp==="abierto", det: d}; });
      if(errores.length) cs.push(chk("5.x sin errores de página", false, errores.slice(0, 3)));
      await ctx.close(); }
    // sincronización entre dos equipos: A anula (el PUT de la despensa de A falla y el servidor queda con el lote); B tenía el lote
    await paso(cs, "5.7 SINCRONIZAR: A anula la compra (sin usar) pero su despensa no alcanza a subir (500); B, que tenía el lote, sincroniza: el lote no queda disponible en B", async ()=>{
      const E = await dosEquipos(nav, base, null);
      try{ await prep(E.A.pag); await prep(E.B.pag);
        await E.A.pag.evaluate(()=>{ __a13(); S.compras = {marcados:["qa13-a-ar"], quitados:[], compromisos:[__C(false)], aDespensa:{"qa13-a-ar":"qa13-a-L"}}; S.despensa = [__L(1000)]; guardar("compras","despensa"); });
        await espera(400); await sync(E.A.pag); await sync(E.B.pag); const b0 = await E.B.pag.evaluate(()=>__dispo());
        await E.A.pag.route(/\/api\/sync2\/despensa/, route=>route.request().method()==="PUT" ? route.fulfill({status:500, headers:{"content-type":"application/json"}, body:'{"error":"falla de prueba"}'}) : route.fallback());
        await E.A.pag.evaluate(()=>{ const c = listaCompromisos().find(c=>c.id==="cm-qa13-a"); const r = deshaceCompra("qa13-a-ar", c); if(r.quitado) c.anulado = {t: Date.now(), motivo:"desmarcado"};
          S.compras.marcados = S.compras.marcados.filter(x=>x!=="qa13-a-ar"); guardar("compras","despensa"); });
        await espera(400); const ra = await sync(E.A.pag); await sync(E.B.pag); const b1 = await E.B.pag.evaluate(()=>__dispo());
        await recarga(E.B.pag); await prep(E.B.pag); const b2 = await E.B.pag.evaluate(()=>__dispo());
        act.c57 = {b0, ra, b1, b2}; return {ok: b0.dispoLista===1000 && noDispo(b1) && b1.comp==="anulado" && noDispo(b2), det: act.c57}; }
      finally{ await cierra(E.A, E.B); } });
    return {checks: cs, actual: act};
  }};
};
