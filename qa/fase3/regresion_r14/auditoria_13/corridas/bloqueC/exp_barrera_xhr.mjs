export default h => ({
  async "EXP"(nav, base){
    const cs = [];
    await h.paso(cs, "xhr sync barrera entre pestañas", async ()=>{
      const A = await h.abre(nav, base); const B = await h.pestana(A.ctx, base);
      let suelta, hit = null; const golpe = new Promise(r=>{ hit = r; });
      await A.ctx.route(/__barrera/, async route=>{ hit(); await new Promise(r=>{ suelta = r; }); await route.fulfill({status:200, body:"ok"}); });
      const pA = A.pag.evaluate(()=>{ localStorage.setItem("x1","a"); const t0 = performance.now(); const x = new XMLHttpRequest(); x.open("GET", "/__barrera?q=1", false); x.send(); const v = localStorage.getItem("x2"); return {txt: x.responseText, ms: performance.now()-t0, v}; });
      await golpe; const vb = await B.evaluate(()=>{ localStorage.setItem("x2","b"); return {x1: localStorage.getItem("x1"), idb: typeof indexedDB}; });
      await h.espera(200); suelta(); const ra = await pA;
      await A.ctx.close(); return {ok: ra.txt==="ok" && ra.v==="b", det: {ra, vb}}; });
    return {checks: cs};
  }
});
