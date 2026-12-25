export default h => ({ async "SONDA"(nav, base){ const E = await h.abre(nav, base); const cs = [];
  await h.paso(cs, "motivos", async ()=>{ const r = await E.pag.evaluate(()=>{
    const V = (alim, o) => { __adulto(); S.prefs.alergias = o.al||[]; S.prefs.estilo = ""; S.prefs.disgustos = []; S.prefs.miembros = o.ex ? [{id:"m", nombre:"QA", edad:35, sexo:"M", peso:60, alergias:[], estilo:"", excluye:o.ex}] : []; sincronizaHogar();
      S.alimentos = S.alimentos.filter(x=>x.id!=="qa-a").concat(Object.assign({id:"qa-a", cat:"Otros", kcal:150, prot:8, carb:10, gras:5, fib:1}, alim)); __receta("qa-r", "Plato", [{alim:"qa-a", g:80}], "Almuerzo");
      if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); const c = compatibilidad(receta("qa-r")); return c.estricta ? (c.motivosEstrictos||[]).join(" | ").slice(0,70) : "compatible"; };
    const P = p => ({nombre:"Preparación casera QA3", origen:"personal", ingredientes: p}); const out = {};
    for(const [al, ws] of [["leche",["ricota","chanco","gauda","quesitos","queso chanco"]],["huevo",["huevitos de codorniz","omelette","leche asada"]],["trigo",["marraqueta","pancitos","tostadas","kuchen","alfajor","torta de cumpleaños","churros"]],["pescado",["panga","basa","ceviche"]],["moluscos",["navajuelas","paila marina"]]])
      ws.forEach(w=>out[al+":"+w] = V(P(w), {al:[al]}));
    out["2a lactosa"] = V({nombre:"Leche entera", cat:"Lácteos"}, {al:["lactosa"]}); out["2a plv yogur"] = V({nombre:"Yogur natural", cat:"Lácteos"}, {al:["proteína de leche de vaca"]});
    out["2b celiaco trigo"] = V({nombre:"Trigo", cat:"Cereales"}, {al:["celíaco"]}); out["3a manies"] = V({nombre:"Maní", cat:"Frutos secos"}, {al:["maníes"]});
    out["3b carne de cerdo"] = V({nombre:"Lomo de cerdo", cat:"Carnes"}, {ex:["carne de cerdo"]}); out["3b cerdo/chancho"] = V({nombre:"Costillar de chancho", cat:"Carnes"}, {ex:["cerdo"]});
    return out; }); return {ok:true, det:r}; });
  await h.cierra(E); return {checks: cs}; }});
