// Reproducción R24-AUD-11: se cierra la pestaña (page.close sin beforeunload) justo DESPUÉS de la escritura durable N de restauraBorrado.
export default h => {
  const {paso, cierra, espera, pestana, ronda, dosEquipos} = h;
  const PREP = String.raw`
  window.__r = () => (S.recetas||[]).filter(r=>/^qa24-/.test(r.id)).map(r=>r.id).sort();
  window.__pon = ids => { S.recetas = (S.recetas||[]).filter(r=>!/^qa24-/.test(r.id)).concat(ids.map(id=>({id, nombre:"Receta QA24 " + id.slice(-2), franja:"Almuerzo", porciones:1, ing:[], pasos:["Servir."]}))); guardar("recetas"); return true; };
  window.__borra = id => { S.recetas = S.recetas.filter(r=>r.id!==id); guardar("recetas"); return true; };
  window.__nRev = id => (S.prefs.borradosRevisar||[]).filter(y=>JSON.stringify(y).indexOf('"' + id + '"')>=0).length;
  window.__idRev = id => { const x = (S.prefs.borradosRevisar||[]).find(y=>JSON.stringify(y).indexOf('"' + id + '"')>=0); return x ? x.id : null; };
  window.__int = () => Object.keys(intencionesBorrado("recetas"));
  window.__escr = [];
  window.__espia = (corte) => { const s0 = Storage.prototype.setItem, r0 = Storage.prototype.removeItem; let n = 0;
    const tras = (op, k) => { if(this!==undefined){} n++; window.__escr.push(op + " " + String(k).replace(ALM_PRE, "")); if(n===corte){ const x = new XMLHttpRequest(); x.open("GET", "/__corte?n=" + n, false); try{ x.send(); }catch(e){} } };
    Storage.prototype.setItem = function(k, v){ const r = s0.call(this, k, v); if(this===localStorage) tras("set", k); return r; };
    Storage.prototype.removeItem = function(k){ const had = this.getItem(k)!=null; const r = r0.call(this, k); if(this===localStorage && had) tras("del", k); return r; }; return true; };
  `;
  const prep = p => p.evaluate(P=>(0,eval)(P), PREP);
  const respaldo = p => p.evaluate(()=>{ const datos = {}; CLAVES.forEach(k=>{ datos[k] = JSON.parse(JSON.stringify(S[k])); }); return JSON.stringify({version:"0.1", fecha: hoyISO(), datos}); });
  const importa = async (p, texto) => { await p.evaluate(()=>{ SUBVISTA = null; ir("perfil"); render(); return true; });
    await p.setInputFiles("#archivo-import", {name:"respaldo_qa24.json", mimeType:"application/json", buffer: Buffer.from(texto)});
    await p.waitForSelector("#cf-si", {timeout: 10000}); await p.click("#cf-si"); await espera(1000); };
  const PREPARA = async (nav, base) => { const D = await dosEquipos(nav, base); await prep(D.A.pag); await prep(D.B.pag);
    await D.A.pag.evaluate(()=>__pon(["qa24-r1","qa24-r2"])); await espera(500); await ronda([D.A.pag, D.B.pag], 2);
    const texto = await respaldo(D.A.pag); D.A.red.estado = "caida"; await D.A.pag.evaluate(()=>__borra("qa24-r1")); await espera(700); await importa(D.A.pag, texto);
    D.A.red.estado = "ok"; await ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 1); await espera(700); return D; };
  const vuelta = async (nav, base, corte) => { const D = await PREPARA(nav, base);
    try{ const id = await D.A.pag.evaluate(()=>__idRev("qa24-r1"));
      let llego = null; const golpe = new Promise(r=>{ llego = r; });
      await D.A.ctx.route(/__corte/, async route=>{ llego(true); });   // nunca responde: la pestaña queda detenida y se cierra
      await D.A.pag.evaluate(c=>__espia(c), corte);
      const pr = D.A.pag.evaluate(i=>{ const r = restauraBorrado(i); return {r, escr: window.__escr}; }, id).catch(e=>({error: String(e).slice(0, 80)}));
      const quien = await Promise.race([golpe, pr.then(x=>({fin: x})), espera(4000).then(()=>"tiempo")]);
      let fin = null; if(quien===true){ await D.A.pag.close({runBeforeUnload: false}).catch(()=>{}); } else fin = quien;
      const C = await pestana(D.A.ctx, base); await prep(C); await espera(300);
      const c0 = await C.evaluate(()=>({r: __r(), nRev: __nRev("qa24-r1"), int: __int()}));
      await ronda([C, D.B.pag, C, D.B.pag], 1); await espera(500);
      const c1 = await C.evaluate(()=>({r: __r(), nRev: __nRev("qa24-r1"), int: __int()})), b1 = await D.B.pag.evaluate(()=>({r: __r(), nRev: __nRev("qa24-r1")}));
      await h.recarga(C); await prep(C); await ronda([C, D.B.pag], 1);
      const c2 = await C.evaluate(()=>({r: __r(), nRev: __nRev("qa24-r1"), int: __int()})), b2 = await D.B.pag.evaluate(()=>({r: __r(), nRev: __nRev("qa24-r1")}));
      const vivo = x => x.r.filter(y=>y==="qa24-r1").length, bien = [c1, b1, c2, b2].every(x=>(vivo(x)===1 && x.nRev===0) || (vivo(x)===0 && x.nRev===1)) && vivo(c2)===vivo(b2) && (vivo(c2)===0 || !c2.int.includes("i:qa24-r1"));
      return {ok: bien, det: {corte, id, cortada: quien===true, fin, c0, c1, b1, c2, b2}}; }
    finally{ await cierra(D.A, D.B); } };
  return {
  async "R11"(nav, base){ const cs = [];
    for(let n = 1; n <= 9; n++) await paso(cs, "R24-11 corte tras la escritura " + n, ()=>vuelta(nav, base, n));
    return {checks: cs}; }
  };
};
