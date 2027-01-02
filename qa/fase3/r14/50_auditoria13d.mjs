// AUDITORÍA 13 · BLOQUE C (R24-AUD-11: interrupción entre las escrituras de una restauración). Datos SINTÉTICOS. Equipos A y B de la
// misma cuenta (servidor del repositorio sobre SQLite en memoria; no es D1), pestañas REALES. Lo esperado sale de la REGLA del mandato,
// escrita a mano ANTES de ejecutar: se CIERRA la pestaña A (sin beforeunload) justo DESPUÉS de cada escritura durable de
// restauraBorrado (incluida la cancelación de la intención), se abre una pestaña NUEVA C en el mismo equipo, que sincroniza PRIMERO,
// y luego B. Esperado en TODOS los cortes:
//  · antes del punto de confirmación: el registro sigue restaurable (por revisar UNA vez, no vivo) en C y en B;
//  · después: el registro vivo UNA vez en C y en B, con sello mayor que la lápida, sin intención de borrado activa, sin entrada
//    por revisar;
//  · nunca: C y B distintos, duplicado, desaparición o reaparición silenciosa; lo mismo tras recargar C.
// El número de escrituras se mide antes (una restauración completa sin corte, en la misma preparación).
// Variantes: dos restauraciones (r2 completa, r1 cortada), errores 500/409 del servidor al reconectar tras el corte, y una segunda
// caída durante la recuperación (C se cierra en su primera subida). Se conservan D10a/b y E10a–f (pruebas 43 y 44).
export default h => {
  const {paso, cierra, espera, pestana, ronda, dosEquipos} = h;
  const PREP = String.raw`
  window.__r = () => (S.recetas||[]).filter(r=>/^qa24-/.test(r.id)).map(r=>r.id).sort();
  window.__pon = ids => { S.recetas = (S.recetas||[]).filter(r=>!/^qa24-/.test(r.id)).concat(ids.map(id=>({id, nombre:"Receta QA24 " + id.slice(-2), franja:"Almuerzo", porciones:1, ing:[], pasos:["Servir."]}))); guardar("recetas"); return true; };
  window.__borra = id => { S.recetas = S.recetas.filter(r=>r.id!==id); guardar("recetas"); return true; };
  window.__nRev = id => (S.prefs.borradosRevisar||[]).filter(y=>JSON.stringify(y).indexOf('"' + id + '"')>=0).length;
  window.__idRev = id => { const x = (S.prefs.borradosRevisar||[]).find(y=>JSON.stringify(y).indexOf('"' + id + '"')>=0); return x ? x.id : null; };
  window.__vista = id => { const c = "i:" + id, e = ((SYNC.est||{}).recetas||{})[c], t = ((SYNC.tum||{}).recetas||{})[c];
    return {r: __r(), nRev: __nRev(id), int: Object.keys(intencionesBorrado("recetas")).includes(c), sello: e ? e[1] : null, lapida: t ? t[0] : null}; };
  window.__escr = [];
  // cuenta (y, con corte, detiene para siempre tras) cada escritura durable de localStorage hecha por ESTA pestaña
  window.__espia = corte => { const s0 = Storage.prototype.setItem, r0 = Storage.prototype.removeItem; let n = 0;
    const tras = (op, k) => { n++; window.__escr.push(op + " " + String(k).replace(ALM_PRE, "").replace(/^[^/]*\//, "<cuenta>/")); if(n===corte){ const x = new XMLHttpRequest(); x.open("GET", "/__corte24?n=" + n, false); try{ x.send(); }catch(e){} } };
    Storage.prototype.setItem = function(k, v){ const r = s0.call(this, k, v); if(this===localStorage) tras("set", k); return r; };
    Storage.prototype.removeItem = function(k){ const habia = this===localStorage && this.getItem(k)!=null; const r = r0.call(this, k); if(habia) tras("del", k); return r; }; return true; };
  `;
  const prep = p => p.evaluate(P=>(0,eval)(P), PREP);
  const respaldo = p => p.evaluate(()=>{ const datos = {}; CLAVES.forEach(k=>{ datos[k] = JSON.parse(JSON.stringify(S[k])); }); return JSON.stringify({version:"0.1", fecha: hoyISO(), datos}); });
  const importa = async (p, texto) => { await p.evaluate(()=>{ SUBVISTA = null; ir("perfil"); render(); return true; });
    await p.setInputFiles("#archivo-import", {name:"respaldo_qa24.json", mimeType:"application/json", buffer: Buffer.from(texto)});
    await p.waitForSelector("#cf-si", {timeout: 10000}); await p.click("#cf-si"); await espera(1000); };
  // r1 (y r2) quedan «por revisar» en A y B: borrados sin conexión en A y un respaldo que los trae
  const PREPARA = async (nav, base, ids) => { const D = await dosEquipos(nav, base); await prep(D.A.pag); await prep(D.B.pag);
    await D.A.pag.evaluate(()=>__pon(["qa24-r1","qa24-r2","qa24-r3"])); await espera(500); await ronda([D.A.pag, D.B.pag], 2);
    const texto = await respaldo(D.A.pag); D.A.red.estado = "caida"; for(const id of ids) await D.A.pag.evaluate(i=>__borra(i), id); await espera(700); await importa(D.A.pag, texto);
    D.A.red.estado = "ok"; await ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 1); await espera(700); return D; };
  const vivo = x => x.r.filter(y=>y==="qa24-r1").length;
  const bienUno = x => (vivo(x)===1 && x.nRev===0) || (vivo(x)===0 && x.nRev===1);
  const bienC = x => bienUno(x) && (vivo(x)===0 || (!x.int && x.sello!=null && (x.lapida==null || x.sello > x.lapida)));
  // restaura r1 en A cortando tras la escritura «corte» (0 = sin corte); luego C nueva sincroniza primero, después B; y C recargada
  const vuelta = async (nav, base, corte, opc = {}) => { const D = await PREPARA(nav, base, opc.dos ? ["qa24-r1","qa24-r2"] : ["qa24-r1"]);
    try{ if(opc.dos){ const i2 = await D.A.pag.evaluate(()=>__idRev("qa24-r2")); await D.A.pag.evaluate(i=>restauraBorrado(i), i2); await espera(600); }
      const id = await D.A.pag.evaluate(()=>__idRev("qa24-r1"));
      let llego = null; const golpe = new Promise(r=>{ llego = r; });
      await D.A.ctx.route(/__corte24/, async ()=>{ llego(true); });   // nunca responde: la pestaña queda detenida y se cierra
      await D.A.pag.evaluate(c=>__espia(c), corte);
      const pr = D.A.pag.evaluate(i=>({r: restauraBorrado(i), escr: window.__escr}), id).catch(e=>({error: String(e).slice(0, 80)}));
      const quien = await Promise.race([golpe, pr.then(x=>({fin: x})), espera(5000).then(()=>"tiempo")]);
      let fin = null; if(quien===true) await D.A.pag.close({runBeforeUnload: false}).catch(()=>{}); else fin = quien.fin || quien;
      if(corte===0){ await espera(600); await ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 1); const a = await D.A.pag.evaluate(()=>__vista("qa24-r1")), b = await D.B.pag.evaluate(()=>__vista("qa24-r1"));
        return {escr: fin && fin.escr, det: {fin, a, b}, ok: fin && fin.r===true && vivo(a)===1 && vivo(b)===1 && bienC(a)}; }
      /* los errores se instalan ANTES de abrir C: al abrir, la pestaña ya sincroniza sola (primera versión de esta prueba los instalaba
         después y no llegaba ninguno: R24-NEW-05, corrida conservada en corridas/bloqueC/t50d_intento1.json) */
      let n = 0; if(opc.errores) await D.A.ctx.route(/\/api\/sync/, async route=>{ const rq = route.request(); if(rq.method()==="PUT" && n < 2){ n++; return route.fulfill({status: n===1 ? 500 : 409, headers:{"content-type":"application/json"}, body: JSON.stringify({error: "QA24 " + (n===1 ? 500 : 409)})}); } return route.fallback(); });
      const C = await pestana(D.A.ctx, base); await prep(C); await espera(300);
      const c0 = await C.evaluate(()=>__vista("qa24-r1"));
      let C2 = C;
      if(opc.segundaCaida){ // C se cae en su PRIMERA subida (nueva caída durante la recuperación); otra pestaña nueva retoma
        let cay = false; await D.A.ctx.route(/\/api\/sync/, async route=>{ if(!cay && route.request().method()==="PUT"){ cay = true; await C.close({runBeforeUnload: false}).catch(()=>{}); return route.abort().catch(()=>{}); } return route.fallback(); });
        await C.evaluate(()=>sincroniza().catch(()=>null)).catch(()=>null); await espera(500);
        C2 = await pestana(D.A.ctx, base); await prep(C2); await espera(300); }
      await ronda([C2, D.B.pag, C2, D.B.pag, C2, D.B.pag], 1); await espera(500);
      const c1 = await C2.evaluate(()=>__vista("qa24-r1")), b1 = await D.B.pag.evaluate(()=>__vista("qa24-r1"));
      await h.recarga(C2); await prep(C2); await ronda([C2, D.B.pag], 1);
      const c2 = await C2.evaluate(()=>__vista("qa24-r1")), b2 = await D.B.pag.evaluate(()=>__vista("qa24-r1"));
      const r2 = opc.dos ? {c: await C2.evaluate(()=>__r().filter(x=>x==="qa24-r2").length), b: await D.B.pag.evaluate(()=>__r().filter(x=>x==="qa24-r2").length)} : null;
      const ok = [c1, c2].every(bienC) && [b1, b2].every(bienUno) && vivo(c1)===vivo(b1) && vivo(c2)===vivo(b2) && (!opc.errores || n===2) && (!r2 || (r2.c===1 && r2.b===1));
      return {ok, det: {corte, cortada: quien===true, fin, c0, c1, b1, c2, b2, errores: n, r2}}; }
    finally{ await cierra(D.A, D.B); } };
  return {
  async "AUD13D-R24"(nav, base){ const cs = [];
    const med = await paso(cs, "AUD13.C11a (R24-AUD-11, medición) restauración completa sin corte: se cuentan sus escrituras durables; r1 vivo UNA vez en A y B, sello mayor que la lápida, sin intención ni entrada por revisar",
      async ()=>{ const r = await vuelta(nav, base, 0); r.det.escrituras = r.escr; return r; });
    const N = med && med.escr ? med.escr.length : 8;
    const iS = med && med.escr ? med.escr.findIndex(x=>/^set <cuenta>\/sync$/.test(x)) + 1 : 0, S1 = iS > 0 ? iS : Math.max(1, N - 1);   // la escritura del sello
    for(let k = 1; k <= N; k++) await paso(cs, "AUD13.C11b." + k + " (R24-AUD-11) se cierra A justo después de la escritura durable " + k + " de " + N + " («" + (med && med.escr ? med.escr[k - 1] : "?") + "»); C nueva sincroniza primero, luego B; C recargada. Esperado: restaurable (por revisar una vez) o restaurado (vivo una vez, sello > lápida, sin intención), igual en C y B",
      ()=>vuelta(nav, base, k));
    await paso(cs, "AUD13.C11c (R24-AUD-11, dos restauraciones) r2 restaurada completa y r1 cortada tras la escritura del sello; esperado: r2 vivo una vez en C y B; r1 restaurable o restaurado igual en C y B",
      ()=>vuelta(nav, base, S1, {dos: true}));
    await paso(cs, "AUD13.C11d (R24-AUD-11, 500/409 al reconectar) corte tras la escritura del sello; la primera subida de C responde 500 y la segunda 409. Esperado: igual en C y B, sin duplicar",
      ()=>vuelta(nav, base, S1, {errores: true}));
    await paso(cs, "AUD13.C11e (R24-AUD-11, nueva caída durante la recuperación) corte tras la escritura del sello; C se cierra en su primera subida; otra pestaña nueva retoma. Esperado: igual en esa pestaña y B, sin duplicar ni perder",
      ()=>vuelta(nav, base, S1, {segundaCaida: true}));
    return {checks: cs}; }
  };
};
