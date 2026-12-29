// 14.ª ronda · AUDITORÍA 3 (autoauditoría de la auditoría 2, hallazgos R15-AUD-NN). Esperado por la regla del propietario
// («las alergias, exclusiones y presupuesto máximo son restricciones obligatorias»; lo que no se puede asegurar NO se ofrece; lo
// que sí se puede asegurar no se esconde), nunca por el código probado. Las palabras de los casos NO se sacaron de las listas del
// código: son nombres chilenos comunes de alimentos y de alergias, escritos como los escribe una persona. Cada caso adverso tiene
// su CONTROL positivo (lo seguro sigue disponible). Datos SINTÉTICOS; los casos del catálogo usan entradas REALES de la tabla USDA
// del repositorio (app/datos/catalogo.json), sin datos de personas.
export default h => {
  const {abre, paso, cierra, espera} = h;
  const PREP = String.raw`
  window.__h3 = (o = {}) => { __adulto(); S.prefs.alergias = o.al || []; S.prefs.estilo = ""; S.prefs.disgustos = [];
    S.prefs.miembros = (o.est || o.ex) ? [{id:"qa3-m", nombre:"Integrante QA3", edad:35, sexo:"M", peso:60, alergias:[], estilo: o.est || "", excluye: o.ex || []}] : [];
    sincronizaHogar(); guardar("prefs"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); };
  window.__v3 = (alim, hog) => { __h3(hog); const id = "qa3-a";
    S.alimentos = S.alimentos.filter(x=>x.id!==id).concat(Object.assign({id, cat:"Otros", kcal:150, prot:8, carb:10, gras:5, fib:1}, alim));
    __receta("qa3-r", "Plato QA3", [{alim:id, g:80}], "Almuerzo"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
    const c = compatibilidad(receta("qa3-r")); return c.estricta ? "no" : "compatible"; };
  // una preparación propia con UN ingrediente escrito a mano, para cada palabra: devuelve las que quedaron «compatibles»
  window.__pal3 = (al, pals) => pals.filter(p=>__v3({nombre:"Preparación casera QA3", origen:"personal", ingredientes: p}, {al:[al]})==="compatible");
  window.__cat3 = async (ref, hog) => { await new Promise(ok=>cargaCatalogo(()=>ok())); const x = catPorId(ref); if(!x) return "sin catálogo";
    __h3(hog); S.alimentos = S.alimentos.filter(a=>a.ref!==ref); const id = desdeCatalogo(x); __receta("qa3-rc", "Plato QA3 catálogo", [{alim:id, g:80}], "Almuerzo");
    if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); return compatibilidad(receta("qa3-rc")).estricta ? "no" : "compatible"; };
  `;
  const corre = (pag, fn) => pag.evaluate(async ([P, f])=>{ (0,eval)(P); return await (0,eval)("(" + f + ")")(); }, [PREP, String(fn)]);
  const vacio = r => Array.isArray(r) && r.length===0;
  const todos = v => r => Object.values(r).every(x=>x===v);
  return {
  async "AUD3-R14"(nav, base){
    const E = await abre(nav, base); const {pag} = E; const cs = [];
    const caso = async (nombre, fn, f) => paso(cs, nombre, async ()=>{ const r = await corre(pag, fn); return {ok: !!f(r), det: r}; });
    try{
    // ── R15-AUD-01 · nombres chilenos comunes que pasaban como seguros en una lista de ingredientes ──
    await caso("AUD3.1a alergia leche: ricota, queso chanco, gauda, gorgonzola, roquefort, emmental, provoleta, quesitos → ninguno compatible",
      `()=>__pal3("leche", ["ricota", "queso chanco", "chanco", "gauda", "gorgonzola", "roquefort", "emmental", "provoleta", "quesitos"])`, vacio);
    await caso("AUD3.1b alergia huevo: huevitos de codorniz, omelette, leche asada → ninguno compatible",
      `()=>__pal3("huevo", ["huevitos de codorniz", "omelette", "leche asada"])`, vacio);
    await caso("AUD3.1c alergia trigo: marraqueta, hallulla, dobladita, pancito, espaguetis, macarrones, canelones, pollo apanado, tostadas, kuchen, alfajor, churros, torta → ninguno compatible",
      `()=>__pal3("trigo", ["marraqueta", "hallulla", "dobladita", "pancitos", "espaguetis", "macarrones", "canelones", "pollo apanado", "tostadas", "kuchen", "alfajor", "churros", "torta de cumpleaños"])`, vacio);
    await caso("AUD3.1d alergia gluten: marraqueta, hallulla, espaguetis, pollo apanado → ninguno compatible",
      `()=>__pal3("gluten", ["marraqueta", "hallulla", "espaguetis", "pollo apanado"])`, vacio);
    await caso("AUD3.1e alergia pescado: panga, basa, pescada, rollizo, tollo, ceviche → ninguno compatible",
      `()=>__pal3("pescado", ["panga", "basa", "pescada", "rollizo", "tollo", "ceviche"])`, vacio);
    await caso("AUD3.1f alergia crustáceos y moluscos: paila marina, mariscal; navajuelas (moluscos) → ninguno compatible",
      `()=>__pal3("crustáceos", ["paila marina", "mariscal"]).concat(__pal3("moluscos", ["paila marina", "mariscal", "navajuelas"]))`, vacio);
    /* auditoría 9 (R20-AUD-01/05): una mezcla nombrada SIN su lista no es una composición confirmada; el control da la lista de la mezcla para seguir probando lo mismo (ver qa/fase3/regresion_r14/auditoria_9/CAMBIOS_PRUEBAS_HISTORICAS.md) */
    await caso("AUD3.1g CONTROL: lo que no lleva el alérgeno sigue compatible (lechuga con leche; arroz, papa, choclo, maíz tostado, tortilla de papas (papa, huevo, aceite, cebolla), quínoa, avena tostada con trigo; pollo, lentejas con pescado; base de tomate (tomate, cebolla, sal))",
      `()=>({leche: __pal3("leche", ["lechuga", "palta", "tomate"]).length, trigo: __pal3("trigo", ["arroz", "papa", "choclo", "maíz tostado", "tortilla de papas (papa, huevo, aceite, cebolla)", "quínoa", "avena tostada"]).length,
        pescado: __pal3("pescado", ["pollo", "lentejas", "base de tomate (tomate, cebolla, sal)", "pancito"]).length, huevo: __pal3("huevo", ["papa", "zapallo", "leche"]).length, mariscos: __pal3("mariscos", ["pollo", "arroz"]).length})`,
      r=>r.leche===3 && r.trigo===7 && r.pescado===4 && r.huevo===3 && r.mariscos===2);
    // ── R15-AUD-02 · la alergia escrita como la escribe una persona en Chile (no la palabra del listado) ──
    const L = {nombre:"Leche entera", cat:"Lácteos"}, Y = {nombre:"Yogur natural", cat:"Lácteos"}, T = {nombre:"Trigo", cat:"Cereales"}, T2 = {nombre:"Cebada", cat:"Cereales"};
    await caso("AUD3.2a «lactosa», «intolerancia a la lactosa», «APLV», «leche de vaca», «proteína de leche de vaca» → la leche y el yogur NO son compatibles",
      `()=>({lactosa: __v3(${JSON.stringify(L)}, {al:["lactosa"]}), intol: __v3(${JSON.stringify(L)}, {al:["intolerancia a la lactosa"]}), aplv: __v3(${JSON.stringify(L)}, {al:["APLV"]}),
        vaca: __v3(${JSON.stringify(L)}, {al:["leche de vaca"]}), plv: __v3(${JSON.stringify(Y)}, {al:["proteína de leche de vaca"]})})`, todos("no"));
    await caso("AUD3.2b «celíaco», «celíaca», «celiaquía», «enfermedad celíaca» → el trigo y la cebada NO son compatibles",
      `()=>({a: __v3(${JSON.stringify(T)}, {al:["celíaco"]}), b: __v3(${JSON.stringify(T2)}, {al:["celíaca"]}), c: __v3(${JSON.stringify(T)}, {al:["celiaquía"]}), d: __v3(${JSON.stringify(T2)}, {al:["enfermedad celíaca"]})})`, todos("no"));
    await caso("AUD3.2c CONTROL: con esas mismas alergias el arroz y la palta siguen compatibles",
      `()=>({a: __v3({nombre:"Arroz", cat:"Cereales"}, {al:["lactosa"]}), b: __v3({nombre:"Palta", cat:"Verduras"}, {al:["APLV"]}), c: __v3({nombre:"Arroz", cat:"Cereales"}, {al:["celíaco"]})})`, todos("compatible"));
    // ── R15-AUD-03 · plural en -íes, «carne de …» y sinónimos chilenos en alergias y exclusiones ──
    await caso("AUD3.3a alergia «maníes» → el maní NO es compatible; exclusión «ajíes» → el ají NO es compatible",
      `()=>({mani: __v3({nombre:"Maní", cat:"Frutos secos"}, {al:["maníes"]}), aji: __v3({nombre:"Ají", cat:"Verduras"}, {ex:["ajíes"]})})`, todos("no"));
    await caso("AUD3.3b exclusión «carne de cerdo» o «chancho» → el lomo de cerdo NO es compatible; «cerdo» → el costillar de chancho NO es compatible",
      `()=>({a: __v3({nombre:"Lomo de cerdo", cat:"Carnes"}, {ex:["carne de cerdo"]}), b: __v3({nombre:"Lomo de cerdo", cat:"Carnes"}, {ex:["chancho"]}), c: __v3({nombre:"Costillar de chancho", cat:"Carnes"}, {ex:["cerdo"]})})`, todos("no"));
    await caso("AUD3.3c CONTROL: «carne de cerdo» no quita la pechuga de pollo; «ajíes» no quita el ajo",
      `()=>({a: __v3({nombre:"Pechuga de pollo", cat:"Carnes"}, {ex:["carne de cerdo"]}), b: __v3({nombre:"Ajo", cat:"Verduras"}, {ex:["ajíes"]})})`, todos("compatible"));
    // ── R15-AUD-04 · la auditoría 2 marcaba como preparación (procesado) alimentos SIMPLES de la tabla por el método de cocción ──
    await caso("AUD3.4a tabla USDA, alergia maní: pechuga de pollo cocida (fdc:171140), ciruela seca guisada (fdc:167751), tomate guisado (fdc:170089), cordero para guiso (fdc:172510), mantequilla batida (fdc:173411), kiwi ZESPRI crudo (fdc:168211) → compatibles",
      `async ()=>({pollo: await __cat3("fdc:171140", {al:["maní"]}), ciruela: await __cat3("fdc:167751", {al:["maní"]}), tomate: await __cat3("fdc:170089", {al:["maní"]}),
        cordero: await __cat3("fdc:172510", {al:["maní"]}), mantequilla: await __cat3("fdc:173411", {al:["maní"]}), kiwi: await __cat3("fdc:168211", {al:["maní"]})})`, todos("compatible"));
    await caso("AUD3.4b CONTROL: siguen bloqueados con alergia maní el batido de comida rápida (fdc:175102), el de BURGER KING (fdc:170700), las tortitas de jaiba caseras (fdc:171967) y la sopa de guiso de ostras (fdc:171553); con alergia leche, la mantequilla batida (fdc:173411)",
      `async ()=>({a: await __cat3("fdc:175102", {al:["maní"]}), b: await __cat3("fdc:170700", {al:["maní"]}), c: await __cat3("fdc:171967", {al:["maní"]}), d: await __cat3("fdc:171553", {al:["maní"]}), e: await __cat3("fdc:173411", {al:["leche"]})})`, todos("no"));
    // ── R15-AUD-05 · vista Mes: la semana ACTUAL (semana 1 de la vista) mostraba una receta que ya no cumple como si sirviera ──
    const MES = conMani => `()=>{ __h3({al: ${conMani} ? ["maní"] : []}); S.prefs.franjas = ["Almuerzo"];
      S.alimentos = S.alimentos.filter(x=>x.id!=="qa3-mani").concat({id:"qa3-mani", nombre:"Maní", cat:"Frutos secos", kcal:560, prot:25, carb:16, gras:49, fib:8});
      __receta("qa3-rm", "Ensalada QA3 con maní", [{alim:"qa3-mani", g:60}], "Almuerzo"); S.plan = {"0|Almuerzo": {rec:"qa3-rm", porciones:1}}; delete S.prefs.ultimoPlan;
      S.prefs.calSemanas = {}; guardar("plan","prefs","alimentos","recetas"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
      S.prefs.vistaCal = "mes"; ir("semana"); render(); const c = document.querySelector('[data-cal-semana="0"]'); const t = c ? c.innerText : null;
      return {hay: !!c, receta: t!=null && /Ensalada QA3 con man/.test(t), aviso: t!=null && /no cumple/i.test(t)}; }`;
    await caso("AUD3.5a vista Mes: la semana actual con una receta de maní y alergia maní → el texto visible la marca («no cumple»)", MES(true), r=>r.hay && r.receta && r.aviso);
    await caso("AUD3.5b CONTROL: sin la alergia, la misma semana se muestra sin aviso", MES(false), r=>r.hay && r.receta && !r.aviso);
    } finally { await cierra(E); }
    // ── guarda de R14-AUD-07 (S-05): volver a marcar al recibir de otra pestaña NO produce subidas en cadena ──
    await paso(cs, "AUD3.6 un cambio en la pestaña 2: a lo más 2 subidas de esa sección en la cuenta (la suya y una de la pestaña que lo recibió), ninguna más en 12 s de calma, y el otro equipo lo recibe", async ()=>{
      const D = await h.dosEquipos(nav, base); try{
        const puts = []; D.A.ctx.on("request", r=>{ if(r.method()==="PUT" && /\/api\/sync2\/prefs/.test(r.url())) puts.push(Date.now()); });
        const P2 = await h.pestana(D.A.ctx, base); await espera(500);
        await P2.evaluate(()=>{ S.prefs.presupuesto = 45454; guardar("prefs"); }); await espera(6000);
        await h.sync(D.A.pag); await h.sync(P2); await espera(4000); await h.sync(D.A.pag); await h.sync(P2);
        const n1 = puts.length; await espera(12000); const n2 = puts.length;
        await h.sync(D.B.pag); const b = await D.B.pag.evaluate(()=>S.prefs.presupuesto); await P2.close();
        return {ok: n1>=1 && n1<=2 && n2===n1 && b===45454, det:{subidas: n1, despuesDeCalma: n2, otroEquipo: b}}; } finally{ await h.cierra(D.A, D.B); } });
    return {checks: cs};
  }};
};
