export default h => ({ async "SONDA"(nav, base){ const E = await h.abre(nav, base); const cs = [];
  await h.paso(cs, "nombres", async ()=>{ const r = await E.pag.evaluate(()=>{
    const V = (txt, al) => { __adulto(); S.prefs.alergias = [al]; S.prefs.estilo = ""; S.prefs.disgustos = []; S.prefs.miembros = []; sincronizaHogar();
      S.alimentos = S.alimentos.filter(x=>x.id!=="qa-a").concat({id:"qa-a", cat:"Otros", kcal:150, prot:8, carb:10, gras:5, fib:1, nombre:"Preparación casera QA5", origen:"personal", ingredientes: txt}); __receta("qa-r", "Plato", [{alim:"qa-a", g:80}], "Almuerzo");
      if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); return compatibilidad(receta("qa-r")).estricta ? "no" : "SI"; };
    const L = {trigo:["barros luco","chacarero","completo italiano","empanada de pino","pantrucas","pancutras","chapalele","queque","sémola con leche","panqueques","ñoquis","ravioles","lasaña","pizza","hot dog","sándwich de pollo","galletas","mote con huesillo","chupe de locos","sopaipillas pasadas","tortilla de rescoldo","cuchuflí","alfajores","berlines","torta de mil hojas","cuscús","bulgur","seitán","sémola","pan de pascua","calugas"],
      leche:["manjar","dulce de leche","leche condensada","sémola con leche","arroz con leche","panqueques con manjar","queso crema","quesillo","kéfir","leche en polvo","suero de leche","caseína","crema chantilly","salsa blanca","bechamel","pastel de jaiba","chupe de locos","calugas","helado de vainilla","yogurt"],
      huevo:["mayonesa","salsa golf","queque","panqueques","merengue","huevo duro","huevos a la copa","tortilla de acelga","flan","leche asada","pie de limón","berlines","chorrillana","pastel de papas","budín"],
      pescado:["congrio","reineta","merluza","jurel","corvina","salmón","atún","sierra","bacalao","sardinas","anchoas","caldillo de congrio","surimi","kanikama","palometa","pez espada","tilapia"],
      mariscos:["machas","locos","ostiones","almejas","choritos","cholgas","jaiba","centolla","camarones","langostinos","picorocos","pulpo","calamares","jibia","erizos","piure","pastel de jaiba","chupe de locos","paila marina","mariscal"],
      soya:["tofu","tempeh","edamame","miso","salsa de soya","porotos de soya","leche de soya","proteína de soya","carne de soya"],
      "sésamo":["tahini","tahina","hummus","gomasio","ajonjolí","pan con sésamo"],
      "frutos secos":["nueces","almendras","avellanas","castañas de cajú","pistachos","pesto","turrón","nutella","praliné","mazapán","piñones","castañas"],
      "maní":["mantequilla de maní","maní confitado","garrapiñada","salsa satay","maní salado"]};
    const o = {}; for(const [al, ws] of Object.entries(L)){ o[al] = ws.filter(w=>V(w, al)==="SI"); }
    const ok = {trigo:["tortilla de papas","arroz","papas fritas","avena","quinoa","polenta","maicena","chuchoca","humitas"], leche:["leche de coco","leche de almendras","mantequilla de maní","crema de zapallo","manjar blanco de coco"], huevo:["huevo de pascua de chocolate"], pescado:["salsa de tomate","sierra de agua"], mariscos:["palmitos","champiñones"], soya:["porotos negros","salsa de tomate"], "sésamo":["semillas de chía"], "frutos secos":["nuez moscada","coco rallado","maní"], "maní":["almendras"]};
    const fp = {}; for(const [al, ws] of Object.entries(ok)){ fp[al] = ws.filter(w=>V(w, al)!=="SI"); }
    return {faltan:o, bloqueaDeMas:fp}; }); return {ok:true, det:r}; });
  await h.cierra(E); return {checks: cs}; }});
