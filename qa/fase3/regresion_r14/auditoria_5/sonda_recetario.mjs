export default h => ({ async "SONDA"(nav, base){ const E = await h.abre(nav, base); const cs = [];
  await h.paso(cs, "recetario", async ()=>{ const r = await E.pag.evaluate(async ()=>{
    await new Promise(ok=>cargaCatalogo(()=>ok())); if(typeof preparaPlanificador==="function") await new Promise(ok=>preparaPlanificador(ok));
    const RC = (window.__DATOS && __DATOS["recetario.json"] && (__DATOS["recetario.json"].recetas || __DATOS["recetario.json"])) || []; const rs = Array.isArray(RC) ? RC : Object.values(RC); const out = {n: rs.length};
    const perf = {mani:{al:["maní"]}, leche:{al:["leche"]}, trigo:{al:["trigo"]}, gluten:{al:["gluten"]}, huevo:{al:["huevo"]}, pescado:{al:["pescado"]}, mariscos:{al:["mariscos"]},
      lactosa:{al:["lactosa"]}, celiaco:{al:["celíaco"]}, cebolla:{ex:["cebolla"]}, cerdo:{ex:["carne de cerdo"]}, vegana:{est:"vegana"}, vegetariana:{est:"vegetariana"},
      frase_mani:{al:["alergia al maní"]}, frase_lista:{al:["maní y nueces"]}, frase_tacc:{al:["sin TACC"]}, frase_cerdo:{ex:["no come cerdo"]}, frase_cebolla:{ex:["no me gusta la cebolla"]}, carne_asada:{ex:["carne asada"]},
      par_mani:{al:["frutos secos (maní)"]}, kiwi_sev:{al:["alergia severa al kiwi"]}, carga_palta:{ex:["me carga la palta"]}, arroz_leche:{ex:["arroz con leche"]}, salsa_soya:{ex:["salsa de soya"]}, palta_no:{ex:["palta: no"]}};
    for(const [k, o] of Object.entries(perf)){ __adulto(); S.prefs.alergias = o.al||[]; S.prefs.estilo = ""; S.prefs.disgustos = [];
      S.prefs.miembros = (o.est||o.ex) ? [{id:"qa-m", nombre:"QA", edad:35, sexo:"M", peso:60, alergias:[], estilo:o.est||"", excluye:o.ex||[]}] : []; sincronizaHogar(); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
      out[k] = rs.filter(r=>compatRecetario(r).estricta).map(r=>r.nombre + " ⟨" + ((compatRecetario(r).motivosEstrictos||[])[0]||"").slice(0,60) + "⟩"); }
    return out; }); return {ok:true, det:r}; });
  await h.cierra(E); return {checks: cs}; }});
