// Bloque H (R11-08): convivencia con un equipo que sigue con la VERSIÓN ANTERIOR. El equipo antiguo corre el código REAL del
// commit auditado 4bcb714 (sacado con git archive y servido en /__v/4bcb714); el nuevo corre el código de esta rama. Ambos
// sincronizan contra el MISMO servidor del repositorio (worker/index.js sobre SQLite en memoria). Datos sintéticos.
// Lo que estas pruebas NO pueden probar: un equipo antiguo que nunca vuelve a conectarse sigue mostrando y calculando con su
// código antiguo (nadie puede cambiarlo a distancia); ver docs/RONDA12_REGISTRO.md (bloque H).
export default h => {
  const {paso, chk, espera, abre, pestana, recarga, cierra, sync, ronda, equipoNuevo, versionApp, d1Memoria, conServidorSync, nuevoCod, fs, path, crypto, execSync, RAIZ, APP} = h;
  const VIEJO = "4bcb714";
  const PREP = String.raw`
  window.__gasto = (ref, monto) => { registraGasto({fecha: hoyISO(), tienda: "QA12", monto, origen: "manual", ref, historial: []}); guardar("prefs"); return true; };
  window.__refs = () => gastos().filter(g=>!g.anulado).map(g=>g.ref).filter(r=>/QA12V/.test(r||"")).sort();
  window.__comp = alim => { const cs = listaCompromisos().filter(c=>c.alim===alim); COMPRA_MEMO = null; const f = finanzasSemana();
    return {n: cs.length, anulados: cs.filter(c=>c.anulado).length, marcado: (S.compras.marcados||[]).includes(alim), lotes: (S.despensa||[]).filter(d=>d.alim===alim).length, msp: f ? f.marcadoSinPago : null}; };
  `;
  const prep = async p => { await p.addScriptTag({content: PREP}); };
  // equipo nuevo (A) y equipo con la versión anterior (B), conectados al mismo código
  async function mixtos(nav, base){
    const DB = d1Memoria(), codigo = nuevoCod(), baseV = base + versionApp(VIEJO);
    const A = await abre(nav, base), B = await abre(nav, baseV);
    A.red = await conServidorSync(A.ctx, DB); B.red = await conServidorSync(B.ctx, DB);
    await A.pag.evaluate(c=>{ __adulto(); S.prefs.gastos = []; S.registro = []; S.despensa = []; S.plan = {}; S.compras = {marcados:[], quitados:[], compromisos:[]};
      guardar("perfil","prefs","registro","despensa","plan","compras"); SYNC = {codigo:c}; SYNC_GEN++; guardaSync(); }, codigo);
    await espera(400); const s0 = await sync(A.pag);
    await B.pag.evaluate(c=>{ SYNC = {codigo:c, inicial:true}; SYNC_GEN++; guardaSync(); }, codigo);
    const s1 = await sync(B.pag); await espera(300); await sync(A.pag); await sync(B.pag);
    for(const q of [A.pag, B.pag]) await prep(q);
    const vB = await B.pag.evaluate(()=>typeof VERSION_APP!=="undefined" ? VERSION_APP : null), vA = await A.pag.evaluate(()=>typeof VERSION_APP!=="undefined" ? VERSION_APP : null);
    return {A, B, DB, codigo, ok: s0.ok && s1.ok, vA, vB};
  }
  return {
  async "VER-R12"(nav, base){
    const cs = [], act = {};
    await paso(cs, "H · el equipo «antiguo» corre de verdad otra versión (4bcb714) y el nuevo la de esta rama; ambos conectan al mismo código", async ()=>{
      const E = await mixtos(nav, base); try{ return {ok: E.ok && E.vA && E.vB && E.vA!==E.vB, det: {nuevo: E.vA, antiguo: E.vB}}; } finally{ await cierra(E.A, E.B); } });
    await paso(cs, "H.1 · cliente antiguo con datos válidos y cliente nuevo: los gastos de cada uno llegan al otro, una vez, sin pérdidas", async ()=>{
      const E = await mixtos(nav, base); try{
        await E.B.pag.evaluate(()=>__gasto("pago|QA12V|antiguo", 1111)); await E.A.pag.evaluate(()=>__gasto("pago|QA12V|nuevo", 2222));
        await espera(400); const vueltas = []; for(const q of [E.B.pag, E.A.pag, E.B.pag, E.A.pag]){ await espera(450); vueltas.push(await sync(q)); }
        act.h1 = {vueltas, inicial: E.ok, gastosA: await E.A.pag.evaluate(()=>gastos().map(g=>g.ref)), gastosB: await E.B.pag.evaluate(()=>gastos().map(g=>g.ref)),
          errA: E.A.errores.slice(0, 3), errB: E.B.errores.slice(0, 3)};
        const rA = await E.A.pag.evaluate(()=>__refs()), rB = await E.B.pag.evaluate(()=>__refs()), esp = ["pago|QA12V|antiguo", "pago|QA12V|nuevo"];
        return {ok: JSON.stringify(rA)===JSON.stringify(esp) && JSON.stringify(rB)===JSON.stringify(esp), det: {rA, rB}}; } finally{ await cierra(E.A, E.B); } });
    await paso(cs, "H.2 · cliente antiguo SIN CONEXIÓN crea un gasto, el nuevo crea otro; al volver la conexión los dos quedan en ambos equipos", async ()=>{
      const E = await mixtos(nav, base); try{
        E.B.red.estado = "caida"; await E.B.pag.evaluate(()=>__gasto("pago|QA12V|offline", 3333)); await sync(E.B.pag).catch(()=>null);
        await E.A.pag.evaluate(()=>__gasto("pago|QA12V|online", 4444)); await espera(400); await sync(E.A.pag);
        E.B.red.estado = "ok"; await espera(400); await ronda([E.B.pag, E.A.pag, E.B.pag, E.A.pag]);
        const rA = await E.A.pag.evaluate(()=>__refs()), rB = await E.B.pag.evaluate(()=>__refs()), esp = ["pago|QA12V|offline", "pago|QA12V|online"];
        return {ok: JSON.stringify(rA)===JSON.stringify(esp) && JSON.stringify(rB)===JSON.stringify(esp), det: {rA, rB}}; } finally{ await cierra(E.A, E.B); } });
    await paso(cs, "H.3 · cliente antiguo intenta SOBRESCRIBIR un dato ya corregido: el nuevo anuló un compromiso de $8.000; el antiguo (sin conexión, con la versión vieja abierta) lo edita y sincroniza → sigue ANULADO en los dos y no se cobra", async ()=>{
      const E = await mixtos(nav, base); try{
        await E.A.pag.evaluate(()=>{ __alim({id:"qa12v-c", nombre:"Queso QA12V", cat:"Lácteos", kcal:350, prot:25}); creaCompromiso("qa12v-c", 500, 8000, "marcado"); S.compras.marcados = ["qa12v-c"]; guardar("alimentos","compras"); });
        await espera(400); await ronda([E.A.pag, E.B.pag, E.A.pag, E.B.pag]);
        E.B.red.estado = "caida";
        await E.A.pag.evaluate(()=>{ const c = listaCompromisos().find(x=>x.alim==="qa12v-c"); c.anulado = {t: Date.now(), motivo: "desmarcado"}; S.compras.marcados = []; guardar("compras"); });
        await espera(400); await sync(E.A.pag);
        await E.B.pag.evaluate(()=>{ const c = listaCompromisos().find(x=>x.alim==="qa12v-c"); c.monto = 9000; c.nota = "editado en la versión antigua"; guardar("compras"); });
        E.B.red.estado = "ok"; await espera(400); await ronda([E.B.pag, E.A.pag, E.B.pag, E.A.pag]);
        const cA = await E.A.pag.evaluate(()=>__comp("qa12v-c")), cB = await E.B.pag.evaluate(()=>__comp("qa12v-c"));
        return {ok: cA.n===1 && cA.anulados===1 && cA.msp===0 && !cA.marcado && cB.anulados===1, det: {cA, cB}}; } finally{ await cierra(E.A, E.B); } });
    await paso(cs, "H.4 · cliente antiguo con datos financieros DESACTUALIZADOS: vuelve a marcar «comprado» una compra ya anulada (lo que hace la versión 4bcb714 al importar un respaldo antiguo) → el equipo nuevo no la cobra, la deja sin marcar y la corrección llega también al antiguo", async ()=>{
      const E = await mixtos(nav, base); try{
        await E.A.pag.evaluate(()=>{ __alim({id:"qa12v-a", nombre:"Arroz QA12V", cat:"Cereales", kcal:360, prot:7}); const c = creaCompromiso("qa12v-a", 1000, 1500, "marcado"); c.anulado = {t: Date.now(), motivo:"desmarcado"}; S.compras.marcados = []; guardar("alimentos","compras"); });
        await espera(400); await ronda([E.A.pag, E.B.pag, E.A.pag, E.B.pag]);
        await E.B.pag.evaluate(()=>{ S.compras.marcados = (S.compras.marcados||[]).concat("qa12v-a"); guardar("compras"); });
        const cB0 = await E.B.pag.evaluate(()=>__comp("qa12v-a"));
        await espera(400); await ronda([E.B.pag, E.A.pag, E.A.pag, E.B.pag, E.A.pag, E.B.pag]);
        const cA = await E.A.pag.evaluate(()=>__comp("qa12v-a")), cB = await E.B.pag.evaluate(()=>__comp("qa12v-a"));
        /* un TERCER equipo (nuevo) que entra a la cuenta recibe lo que quedó en el servidor */
        const C = await equipoNuevo(nav, base, E.DB, E.codigo); let cC = null; try{ await prep(C.pag); await ronda([C.pag, C.pag]); cC = await C.pag.evaluate(()=>__comp("qa12v-a")); } finally{ await cierra(C); }
        /* el equipo antiguo sigue con SU código: lo que muestra no se puede cambiar desde aquí (se informa, no se exige; ver H.2) */
        return {ok: cB0.marcado && cA.n===1 && cA.anulados===1 && !cA.marcado && cA.msp===0 && cC && cC.n===1 && !cC.marcado && cC.msp===0,
          det: {antiguoAntes: cB0, nuevo: cA, tercerEquipoNuevo: cC, antiguoDespues: cB, limitacion: "el equipo con la versión anterior muestra lo que calcula su propio código hasta que se actualiza"}}; } finally{ await cierra(E.A, E.B); } });
    await paso(cs, "H.5 · PESTAÑA ANTIGUA abierta (4bcb714) en el mismo navegador: vuelve a marcar «comprado» una compra que la pestaña nueva ya anuló → la pestaña antigua queda en SOLO LECTURA (vio datos de una versión más nueva) y no puede guardarlo; la pestaña nueva no la cobra, lo guardado queda sin marca y la pestaña antigua al recargar ve la corrección", async ()=>{
      const E = await abre(nav, base); let V = null; try{
        await prep(E.pag);
        await E.pag.evaluate(()=>{ __adulto(); S.compras = {marcados:[], quitados:[], compromisos:[]}; S.despensa = []; __alim({id:"qa12v-t", nombre:"Avena QA12V", cat:"Cereales", kcal:380, prot:13});
          const c = creaCompromiso("qa12v-t", 500, 2000, "marcado"); c.anulado = {t: Date.now(), motivo:"desmarcado"}; S.compras.marcados = []; guardar("perfil","alimentos","compras","despensa"); });
        await espera(700);
        V = await pestana(E.ctx, base + versionApp(VIEJO)); await prep(V);
        const vV = await V.evaluate(()=>typeof VERSION_APP!=="undefined" ? VERSION_APP : null);
        const enAntigua = await V.evaluate(()=>listaCompromisos().filter(c=>c.alim==="qa12v-t").length);
        await V.evaluate(()=>{ S.compras.marcados = (S.compras.marcados||[]).concat("qa12v-t"); guardar("compras"); });
        await espera(1500);
        const diag = {antigua: await V.evaluate(()=>({dueno: typeof DUENO!=="undefined" ? DUENO : null, pre: typeof ALM_PRE!=="undefined" ? ALM_PRE : null, solo: typeof SOLO_LECTURA!=="undefined" ? SOLO_LECTURA : null,
            claves: Object.keys(localStorage).filter(k=>/compras/.test(k)).map(k=>[k, ((JSON.parse(localStorage.getItem(k))||{}).marcados||[]).length]), err: (window.__errV||[]).slice(0,3)})),
          nueva: await E.pag.evaluate(()=>({dueno: DUENO, pre: ALM_PRE}))};
        /* ¿se estabiliza? se cuentan las escrituras de «compras» que ve la pestaña nueva en los 3 s siguientes (un ida y vuelta
           sin fin entre la pestaña antigua y la nueva sería un error) */
        await E.pag.evaluate(()=>{ window.__escr = 0; addEventListener("storage", e=>{ if(e.key && /\/compras$/.test(e.key)) window.__escr++; }); });
        await espera(3000); const escrituras = await E.pag.evaluate(()=>window.__escr);
        const cN = await E.pag.evaluate(()=>__comp("qa12v-t")), cVmem = await V.evaluate(()=>__comp("qa12v-t"));
        const guardado = await E.pag.evaluate(()=>{ const v = ALM.get("compras") || {}; return (v.marcados||[]).includes("qa12v-t"); });
        await recarga(V); await prep(V); const cVrec = await V.evaluate(()=>__comp("qa12v-t"));
        return {ok: enAntigua===1 && !!diag.antigua.solo && !cN.marcado && cN.msp===0 && !guardado && !cVrec.marcado && escrituras <= 2,
          det: {versionAntigua: vV, compromisoVistoPorLaAntigua: enAntigua, nueva: cN, guardadoConMarca: guardado, antiguaTrasRecargar: cVrec, escriturasEn3s: escrituras,
            antiguaEnMemoria: cVmem, diag, errV: V.__err ? V.__err.slice(0, 3) : null, limitacion: "mientras no se recarga, la pestaña antigua muestra lo que tiene en memoria su propio código"}};
      } finally{ if(V) await V.close().catch(()=>{}); await cierra(E); } });
    // HTML antiguo + módulo nuevo: en esta ronda el módulo de datos NO cambió (misma huella): el caso no existe entre 4bcb714 y esta rama
    { const sha = b => crypto.createHash("sha256").update(b).digest("hex");
      let viejo = null; try{ viejo = sha(execSync(`git show ${VIEJO}:app/datos/incrustados.js`, {cwd: RAIZ, maxBuffer: 1 << 26})); }catch(e){ viejo = null; }
      const actual = sha(fs.readFileSync(path.join(APP, "datos/incrustados.js")));
      cs.push(chk("H · «HTML antiguo con módulo nuevo» entre 4bcb714 y esta rama", viejo && viejo===actual ? null : false,
        viejo && viejo===actual ? "NO_APLICA: el módulo app/datos/incrustados.js es idéntico en 4bcb714 y en esta rama (SHA-256 " + actual.slice(0, 16) + "…); los casos de módulo ausente, corrupto, caché antigua y actualización parcial están en ESQ-R8 (qa/fase3/r8/13_esquemas.mjs)" : {viejo, actual})); }
    return {checks: cs, actual: act};
  }};
};
