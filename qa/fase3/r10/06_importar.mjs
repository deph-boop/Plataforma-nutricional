// R9-02 (10.ª ronda): importar un respaldo puede REEMPLAZAR datos, pero no puede perder movimientos de dinero sin aviso,
// revivir lo eliminado ni quitar protecciones. Importación con clic real (Perfil › Importar respaldo › Confirmar).
export default h => {
  const {abre, paso, espera, clic, sync, dosEquipos, cierra, ronda} = h;
  const importa = async (p, json) => { await p.evaluate(()=>{ SUBVISTA = null; ir("perfil"); render(); });
    await p.setInputFiles("#archivo-import", {name:"respaldo.json", mimeType:"application/json", buffer: Buffer.from(json)}); await p.waitForSelector("#cf-si", {timeout:5000}); await clic(p, "#cf-si"); await espera(700);
    return p.evaluate(()=>{ const m = document.querySelector("#modal,.toast,[role=status]"); return m ? m.textContent.replace(/\s+/g," ").trim().slice(0,300) : ""; }); };
  return {
  async "IMP-R10"(nav, base){
    const cs = [], act = {};
    await paso(cs, "R9-02 · respaldo ANTIGUO (sin el pago de 12.000 ni el compromiso de 8.000 hechos después) importado con clic real: el pago y el compromiso se conservan, la persona recibe un aviso, y la alergia del respaldo no se pierde", async ()=>{
      const {ctx, pag} = await abre(nav, base);
      try{
        const resp = await pag.evaluate(()=>{ __adulto(); S.prefs.presupuesto = 40000; S.prefs.alergias = ["maní"]; S.prefs.gastos = []; S.compras = {marcados:[], quitados:[], compromisos:[]};
          registraGasto({fecha:hoyISO(), tienda:"QA", monto:18000, origen:"manual", ref:"pago|QA10|I1", historial:[]}); guardar("prefs","compras","perfil");
          return JSON.stringify({datos:{prefs: JSON.parse(JSON.stringify(S.prefs)), compras: JSON.parse(JSON.stringify(S.compras))}}); });
        await espera(300);
        await pag.evaluate(()=>{ registraGasto({fecha:hoyISO(), tienda:"QA", monto:12000, origen:"manual", ref:"pago|QA10|I2", historial:[]});
          __alim({id:"qa-i10", nombre:"Queso QA I10", cat:"Lácteos", kcal:350, prot:25}); creaCompromiso("qa-i10", 500, 8000, "marcado"); S.prefs.alergias = ["maní","soya"]; guardar("prefs","compras","alimentos"); });
        await espera(400);
        const aviso = await importa(pag, resp);
        const r = await pag.evaluate(()=>({pagos: gastos().filter(g=>/^pago\|QA10\|I/.test(g.ref||"") && !g.anulado).map(g=>g.monto).sort((a,b)=>a-b), comp: (S.compras.compromisos||[]).filter(c=>c.alim==="qa-i10" && !c.anulado).map(c=>c.monto), alergias: __alergias ? __alergias() : S.prefs.alergias}));
        act.antiguo = {aviso, ...r};
        return {ok: r.pagos.join()==="12000,18000" && r.comp.join()==="8000" && r.alergias.includes("maní") && /movimiento|pago|dinero|gasto/i.test(aviso), det: act.antiguo}; }
      finally{ await ctx.close(); } });
    await paso(cs, "R9-02 · respaldo que trae un pago ya ELIMINADO (con la cuenta sincronizada): importarlo no lo revive", async ()=>{
      const {A, B} = await dosEquipos(nav, base, ()=>{ S.prefs.gastos = [{id:"qa-i-del", fecha:"2027-01-04", monto:7000, tienda:"QA", origen:"manual", ref:"pago|QA10|DEL"}]; });
      try{
        const resp = await A.pag.evaluate(()=>JSON.stringify({datos:{prefs: JSON.parse(JSON.stringify(S.prefs))}}));
        await A.pag.evaluate(()=>{ S.prefs.gastos = S.prefs.gastos.filter(x=>x.id!=="qa-i-del"); guardar("prefs"); }); await espera(400); await ronda([A.pag, B.pag, A.pag]);
        await importa(A.pag, resp); await ronda([A.pag, B.pag, A.pag]);
        const vivo = p => p.evaluate(()=>(S.prefs.gastos||[]).some(x=>x.id==="qa-i-del"));
        act.revive = {A: await vivo(A.pag), B: await vivo(B.pag)};
        return {ok: !act.revive.A && !act.revive.B, det: act.revive}; }
      finally{ await cierra(A, B); } });
    await paso(cs, "Control · respaldo con un pago que la app NO tiene (ni eliminado): se agrega una vez (importar sí puede traer datos)", async ()=>{
      const {ctx, pag} = await abre(nav, base);
      try{
        await pag.evaluate(()=>{ __adulto(); S.prefs.gastos = []; guardar("prefs"); });
        const resp = JSON.stringify({datos:{prefs: {presupuesto: 40000, gastos: [{id:"qa-i-nuevo", fecha:"2027-01-04", monto:4500, tienda:"QA", origen:"manual", ref:"pago|QA10|NEW"}]}}});
        await importa(pag, resp); const r = await pag.evaluate(()=>(S.prefs.gastos||[]).filter(x=>x.id==="qa-i-nuevo").length); act.control = r;
        return {ok: r===1, det: r}; }
      finally{ await ctx.close(); } });
    return {checks: cs, actual: act};
  }};
};
