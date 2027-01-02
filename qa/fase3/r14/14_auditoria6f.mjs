// Auditoría 6 · BLOQUE F (R18-AUD-16, R18-AUD-17) — persistencia, sincronización entre pestañas y evidencia de lo subido.
//  F1  la marca «lo recibido no se pudo guardar» (FALLO_SECCION) es COMÚN a las pestañas del mismo propietario: la pestaña A
//      falla en «despensa», la B en «compras»; al recargar se conservan LAS DOS hasta que cada una se confirma (antes cada
//      pestaña escribía su copia en memoria entera y la última borraba la de la otra).
//  F2  «nada cambió» no puede apoyarse solo en una marca con hora: si la marca se perdió al combinar copias de pestañas (otra
//      pestaña selló después de la marca, pero antes de que llegaran los datos, y se cerró), el cambio guardado en el equipo
//      igual se sube (evidencia de contenido: lo que hay no es lo sellado y confirmado).
//  F2b control: sin cambios, la sincronización no sube nada.
// Fallo de almacenamiento inyectado en el navegador de prueba (Storage.prototype.setItem lanza QuotaExceededError para las claves
// que calzan con el patrón). Servidor del repositorio sobre SQLite en memoria (NO D1 real). Datos SINTÉTICOS.
export default h => {
  const {abre, paso, espera, dosEquipos, cierra, sync, recarga, pestana} = h;
  const FALLA = String.raw`(() => { if(window.__f6) return; window.__f6 = true; const o = Storage.prototype.setItem;
    Storage.prototype.setItem = function(k, v){ const pat = window.__pat6; if(pat && new RegExp(pat).test(k)) throw new DOMException("espacio lleno (prueba)", "QuotaExceededError"); return o.call(this, k, v); }; })()`;
  const pat = (p, v) => p.evaluate(v=>{ window.__pat6 = v; }, v);
  const falla = (p, k) => p.evaluate(k=>{ try{ aplicaSeccion(k, k==="despensa" ? [{id:"qa6f-l", alim:"arroz", g:100, cant:100, unidad:"g", fecha:"2027-01-04"}] : Object.assign({}, S.compras, {qa6f: 1})); return "aplicó"; }catch(e){ return estadoSeccion(k); } }, k);
  const estados = p => p.evaluate(()=>({despensa: estadoSeccion("despensa"), compras: estadoSeccion("compras")}));
  return {
  async "AUD6F-R14"(nav, base){
    const cs = [];
    await paso(cs, "AUD6F.F1 dos pestañas del mismo propietario: A falla al guardar lo recibido en «despensa» y B en «compras»; al recargar se conservan LAS DOS marcas; confirmar «despensa» suelta solo esa (tras recargar, «compras» sigue fallida)", async ()=>{
      const E = await abre(nav, base); let B = null;
      try{ await E.ctx.addInitScript(FALLA); await E.pag.evaluate(FALLA); B = await pestana(E.ctx, base); await B.evaluate(FALLA);
        await pat(E.pag, "/despensa$"); const a = await falla(E.pag, "despensa"); await pat(E.pag, null);
        await pat(B, "/compras$"); const b = await falla(B, "compras"); await pat(B, null); await espera(300);
        const vivoA = await estados(E.pag), vivoB = await estados(B);
        await recarga(E.pag); await espera(500); const tras = await estados(E.pag);
        const conf = await E.pag.evaluate(()=>{ RECIBIDO_EN = typeof fichaRecepcion==="function" ? fichaRecepcion() : null; try{ aplicaSeccion("despensa", []); } finally { RECIBIDO_EN = null; } return {despensa: estadoSeccion("despensa"), compras: estadoSeccion("compras")}; });
        await recarga(E.pag); await espera(500); const fin = await estados(E.pag);
        return {ok: a==="fallo" && b==="fallo" && tras.despensa==="fallo" && tras.compras==="fallo" && conf.despensa!=="fallo" && conf.compras==="fallo" && fin.despensa!=="fallo" && fin.compras==="fallo"
          && vivoA.compras==="fallo" && vivoB.despensa==="fallo", det: {a, b, vivoA, vivoB, tras, conf, fin}}; }
      finally{ await cierra(E); } });
    await paso(cs, "AUD6F.F1b la misma unión sin depender del aviso entre pestañas: otra pestaña ya guardó la marca de «despensa» y su aviso aún no llega; aquí falla «compras»: lo guardado queda con LAS DOS", async ()=>{
      const E = await abre(nav, base);
      try{ await E.ctx.addInitScript(FALLA); await E.pag.evaluate(FALLA);
        const r = await E.pag.evaluate(()=>{ localStorage.setItem(ALM_PRE + DUENO + "/fallo_sec", JSON.stringify(["despensa"])); return null; });
        await pat(E.pag, "/compras$"); const b = await falla(E.pag, "compras"); await pat(E.pag, null);
        // auditoría 10 (R21-AUD-13): la lista guardada lleva al final la identidad de los fallos («§{…}», que las versiones anteriores
        // ignoran); lo que se compara son las SECCIONES marcadas, como antes
        const g = await E.pag.evaluate(()=>JSON.parse(localStorage.getItem(ALM_PRE + DUENO + "/fallo_sec") || "[]").filter(x=>!(typeof x==="string" && x.charAt(0)==="§")).sort());
        return {ok: b==="fallo" && JSON.stringify(g)===JSON.stringify(["compras","despensa"]), det: {b, guardado: g}}; }
      finally{ await cierra(E); } });
    await paso(cs, "AUD6F.F2 la marca «falta subir» se pierde al combinar pestañas (A sella y sube DESPUÉS de la marca de A2 pero ANTES de que lleguen sus datos, y se cierra); A2 recarga: igual sube su cambio (evidencia de contenido) y el otro equipo lo recibe", async ()=>{
      const E = await dosEquipos(nav, base, null); let A2 = null;
      try{ if(!E.ok) return {ok: false, det: {conexion: [E.s0, E.s1]}};
        A2 = await pestana(E.A.ctx, base); await espera(300);
        await A2.evaluate(()=>{ marcaCambioSync(["prefs"]); });                       // 1) A2 marca «prefs» por subir (sus datos llegan después)
        await espera(200); const sA = await sync(E.A.pag);                              // 2) A sella lo que TIENE (sin el cambio) y sube
        await E.A.pag.close();                                                          // 3) A se cierra antes de recibir los datos
        await A2.evaluate(()=>{ S.prefs.presupuesto = 61616; ALM.set("prefs", S.prefs); });   // 4) llegan los datos de A2 al equipo
        const marca = await A2.evaluate(()=>{ const g = ALM.get("sync"); return !!(g && g.sucio && g.sucio.prefs); });
        await recarga(A2); await espera(500); const s2 = await sync(A2); await espera(300); const sB = await sync(E.B.pag);
        const enB = await E.B.pag.evaluate(()=>S.prefs.presupuesto), enA2 = await A2.evaluate(()=>S.prefs.presupuesto);
        return {ok: sA.ok && s2.ok && sB.ok && enA2===61616 && enB===61616, det: {sA, marcaGuardada: marca, s2, sB, enA2, enB}}; }
      finally{ await cierra(E.A, E.B); } });
    await paso(cs, "AUD6F.F2b control: sin ningún cambio, sincronizar dos veces no sube nada (la evidencia de contenido no fuerza subidas)", async ()=>{
      const E = await dosEquipos(nav, base, null);
      try{ if(!E.ok) return {ok: false, det: {conexion: [E.s0, E.s1]}}; await espera(400); const s1 = await sync(E.A.pag); await espera(400); const s2 = await sync(E.A.pag);
        return {ok: s1.ok && s2.ok && s2.subidas===0, det: {s1, s2}}; }
      finally{ await cierra(E.A, E.B); } });
    return {checks: cs};
  }};
};
