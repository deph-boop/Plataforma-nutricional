// R7-07 (P1): la cuarentena del plan no repone una comida que otro equipo eliminó ni pisa una que la reemplazó.
export default h => {
  const {chk, paso, sync, espera, cierra, dosEquipos, equipoNuevo, ronda} = h;
  const prep = ()=>{ __alim({id:"qa-mani", nombre:"Maní QA tostado", cat:"Frutos secos", kcal:580, prot:25, carb:16, gras:49, fib:8});
    __alim({id:"qa-sem", nombre:"Semillas de zapallo QA", cat:"Frutos secos", kcal:560, prot:30, carb:10, gras:45, fib:6});
    __receta("qa-r-ens", "Ensalada QA crocante", [{alim:"qa-mani", g:30}]); __receta("qa-r-sem", "Ensalada QA de semillas", [{alim:"qa-sem", g:30}]);
    S.prefs.franjas = ["Almuerzo"]; S.prefs.alergias = []; S.plan = {"2|Almuerzo": {rec:"qa-r-ens", porciones:1}}; };
  const lugar = p => p.evaluate(()=>({d2: (S.plan["2|Almuerzo"]||{}).rec || null, cuarentena: Object.keys(leeCuarentena()),
    hist: (S.prefs.planBloqueadas||[]).filter(b=>b.k==="2|Almuerzo").map(b=>({rec:b.rec, estado: b.estado || (b.provisional ? "provisional" : "bloqueada")}))}));
  // B aparta la comida (cuarentena) por una alergia que agregó SIN internet
  const aparta = async B => { B.red.estado = "caida"; return B.pag.evaluate(()=>{ S.prefs.alergias = ["maní"]; guardar("prefs"); const bl = validaPlanSync(); return bl.map(b=>b.k); }); };
  const caso = async (nav, base, titulo, enA, alFinal, esperado) => { const E = await dosEquipos(nav, base, prep), {A, B, DB, codigo} = E, act = {};
    act.apartada = await aparta(B); await espera(400);
    if(enA) await A.pag.evaluate(enA); await espera(400); await sync(A.pag);
    await B.pag.evaluate(alFinal); await espera(400); B.red.estado = "ok"; await ronda([B.pag, A.pag, B.pag, A.pag]);
    const C = await equipoNuevo(nav, base, DB, codigo); await sync(C.pag);
    act.A = await lugar(A.pag); act.B = await lugar(B.pag); act.C = await lugar(C.pag); await cierra(A, B, C);
    return {ok: act.apartada.includes("2|Almuerzo") && esperado(act), det: act}; };
  return {
  async "CUA-R8"(nav, base){
    const cs = [], act = {};
    await paso(cs, "R7-07 · eliminada: B aparta la comida (alergia nueva sin internet); A la ELIMINA; B quita la alergia y sincroniza → la comida NO vuelve en A, B ni un equipo nuevo, y B la anota como «eliminada»", async ()=>
      caso(nav, base, "eliminada", ()=>{ delete S.plan["2|Almuerzo"]; guardar("plan"); }, ()=>{ S.prefs.alergias = []; guardar("prefs"); },
        a=>!a.A.d2 && !a.B.d2 && !a.C.d2 && !a.B.cuarentena.length && a.B.hist.some(x=>x.estado==="eliminada")));
    await paso(cs, "R7-07 · reemplazada: mientras B la tiene apartada, A pone OTRA comida en ese lugar → queda la de A en los tres equipos, sin pisarla, y B la anota como «reemplazada»", async ()=>
      caso(nav, base, "reemplazada", ()=>{ S.plan["2|Almuerzo"] = {rec:"qa-r-sem", porciones:1}; guardar("plan"); }, ()=>{ S.prefs.alergias = []; guardar("prefs"); },
        a=>a.A.d2==="qa-r-sem" && a.B.d2==="qa-r-sem" && a.C.d2==="qa-r-sem" && !a.B.cuarentena.length && a.B.hist.some(x=>x.estado==="reemplazada")));
    await paso(cs, "R7-07 · caso inverso (control): nadie la eliminó y B quita la alergia → la comida VUELVE a su lugar en los tres equipos", async ()=>
      caso(nav, base, "vuelve", null, ()=>{ S.prefs.alergias = []; guardar("prefs"); },
        a=>a.A.d2==="qa-r-ens" && a.B.d2==="qa-r-ens" && a.C.d2==="qa-r-ens" && !a.B.cuarentena.length));
    await paso(cs, "R7-07 · bloqueada (control): B mantiene la alergia → la comida queda fuera del plan en los tres equipos, anotada como «bloqueada» (definitiva)", async ()=>
      caso(nav, base, "bloqueada", null, ()=>{}, a=>!a.A.d2 && !a.B.d2 && !a.C.d2 && !a.B.cuarentena.length && a.B.hist.some(x=>x.estado==="bloqueada") && [a.A, a.C].every(z=>!z.hist.some(x=>x.estado==="eliminada"))));
    await paso(cs, "R7-07 · eliminada en A y además la alergia sigue en B: no vuelve, y cada equipo deja una sola anotación definitiva para esa comida", async ()=>
      caso(nav, base, "eliminada+bloq", ()=>{ delete S.plan["2|Almuerzo"]; guardar("plan"); }, ()=>{},
        a=>!a.A.d2 && !a.B.d2 && !a.C.d2 && !a.B.cuarentena.length && a.B.hist.filter(x=>x.rec==="qa-r-ens" && x.estado!=="provisional").length>=1 && !a.B.hist.some(x=>x.estado==="provisional")));
    return {checks: cs, actual: act};
  }};
};
