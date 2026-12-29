// 14.ª ronda · AUDITORÍA 4 (revisión de la auditoría 3, hallazgos R16-AUD-NN). Esperado por la regla del propietario («las
// alergias, exclusiones y presupuesto máximo son restricciones obligatorias»: lo que no se puede asegurar NO se ofrece; lo que sí
// se puede asegurar no se esconde), nunca por el código probado. A diferencia de AUD3, cada bloqueo comprueba además el MOTIVO:
// un «no compatible» por «composición desconocida» o «producto envasado» no prueba que la alergia se haya reconocido. Las frases
// están escritas como las escribe una persona. Cada caso adverso tiene su CONTROL positivo. Datos SINTÉTICOS; los casos del
// catálogo usan entradas REALES de la tabla USDA del repositorio (app/datos/catalogo.json), sin datos de personas.
export default h => {
  const {abre, paso, cierra} = h;
  const PREP = String.raw`
  window.__h4 = (o = {}) => { __adulto(); S.prefs.alergias = o.al || []; S.prefs.estilo = ""; S.prefs.disgustos = o.dis || [];
    S.prefs.miembros = (o.ex || o.mal) ? [{id:"qa4-m", nombre:"Integrante QA4", edad:35, sexo:"M", peso:60, alergias: o.mal || [], estilo:"", excluye: o.ex || []}] : [];
    sincronizaHogar(); guardar("prefs"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); };
  // devuelve "compatible", o "por restricción" si el motivo nombra la restricción (contiene / tiene / no te gusta), o el motivo
  window.__v4 = (alim, hog) => { __h4(hog); const id = "qa4-a";
    S.alimentos = S.alimentos.filter(x=>x.id!==id).concat(Object.assign({id, cat:"Otros", kcal:150, prot:8, carb:10, gras:5, fib:1}, alim));
    __receta("qa4-r", "Plato QA4", [{alim:id, g:80}], "Almuerzo"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
    const c = compatibilidad(receta("qa4-r")); if(!c.estricta) return "compatible";
    /* auditoría 9 (R20-AUD-05): lo HABITUAL de un plato sin composición declarada sale «puede contener X («plato» suele llevarlo…)», no «contiene» (eso es solo lo declarado); sigue siendo la regla de ESA alergia y la receta sigue sin ser compatible. Ver qa/fase3/regresion_r14/auditoria_9/CAMBIOS_PRUEBAS_HISTORICAS.md */
    const m = c.motivosEstrictos || []; return m.some(x=>/^(contiene|tiene|no es)\b|no te gusta|no lo come|^puede contener [^(]+ \(«[^»]+» suele llevarlo/.test(x)) ? "por restricción" : String(m[0]||"sin motivo").slice(0, 60); };
  window.__p4 = ing => ({nombre:"Preparación casera QA4", origen:"personal", ingredientes: ing});
  window.__cat4 = async (ref, hog) => { await new Promise(ok=>cargaCatalogo(()=>ok())); const x = catPorId(ref); if(!x) return "sin catálogo";
    __h4(hog); S.alimentos = S.alimentos.filter(a=>a.ref!==ref); const id = desdeCatalogo(x); __receta("qa4-rc", "Plato QA4 catálogo", [{alim:id, g:80}], "Almuerzo");
    if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); return compatibilidad(receta("qa4-rc")).estricta ? "no" : "compatible"; };
  `;
  const corre = (pag, fn) => pag.evaluate(async ([P, f])=>{ (0,eval)(P); return await (0,eval)("(" + f + ")")(); }, [PREP, String(fn)]);
  const todos = v => r => Object.values(r).length > 0 && Object.values(r).every(x=>x===v);   // auditoría 5 (R17-AUD-08): vacío ≠ PASS
  const M = {nombre:"Maní", cat:"Frutos secos"}, L = {nombre:"Leche entera", cat:"Lácteos"}, T = {nombre:"Trigo", cat:"Cereales"}, ARZ = {nombre:"Arroz", cat:"Cereales"};
  const J = JSON.stringify;
  return {
  async "AUD4-R14"(nav, base){
    const E = await abre(nav, base); const {pag} = E; const cs = [];
    const caso = async (nombre, fn, f) => paso(cs, nombre, async ()=>{ const r = await corre(pag, fn); return {ok: !!f(r), det: r}; });
    try{
    // ── R16-AUD-01 · la alergia o exclusión escrita como FRASE, LISTA o con puntuación no protegía nada ──
    await caso("AUD4.1a alergia escrita «alergia al maní», «alérgico al maní», «no puede comer maní», «sin maní», «maní.», «maní (grave)» → el maní NO es compatible, por la alergia",
      `()=>({a: __v4(${J(M)}, {al:["alergia al maní"]}), b: __v4(${J(M)}, {al:["alérgico al maní"]}), c: __v4(${J(M)}, {al:["no puede comer maní"]}), d: __v4(${J(M)}, {al:["sin maní"]}),
        e: __v4(${J(M)}, {al:["maní."]}), f: __v4(${J(M)}, {al:["maní (grave)"]}), g: __v4(${J(M)}, {mal:["Alergia al maní"]})})`, todos("por restricción"));
    await caso("AUD4.1b varias alergias en un mismo campo: «maní y nueces», «maní, nueces», «gluten/trigo», «pescado y mariscos» → cada una protege",
      `()=>({a: __v4(${J(M)}, {al:["maní y nueces"]}), b: __v4({nombre:"Nueces", cat:"Frutos secos"}, {al:["maní, nueces"]}), c: __v4(${J(T)}, {al:["gluten/trigo"]}),
        d: __v4({nombre:"Choritos", cat:"Pescados"}, {al:["pescado y mariscos"]})})`, todos("por restricción"));
    await caso("AUD4.1c «alergia a la leche», «leche y derivados», «alérgico a los mariscos», «sin TACC» → protegen (leche entera, camarón, trigo)",
      `()=>({a: __v4(${J(L)}, {al:["alergia a la leche"]}), b: __v4(${J(L)}, {al:["leche y derivados"]}), c: __v4({nombre:"Camarón", cat:"Pescados"}, {al:["alérgico a los mariscos"]}), d: __v4(${J(T)}, {al:["sin TACC"]})})`, todos("por restricción"));
    await caso("AUD4.1d exclusión escrita «no come cerdo», «sin cebolla», «cerdo y vacuno»; disgusto «no me gusta la cebolla» → no se ofrece",
      `()=>({a: __v4({nombre:"Lomo de cerdo", cat:"Carnes"}, {ex:["no come cerdo"]}), b: __v4({nombre:"Cebolla", cat:"Verduras"}, {ex:["sin cebolla"]}),
        c: __v4({nombre:"Lomo de cerdo", cat:"Carnes"}, {ex:["cerdo y vacuno"]}), d: __v4({nombre:"Cebolla", cat:"Verduras"}, {dis:["no me gusta la cebolla"]})})`, todos("por restricción"));
    await caso("AUD4.1f frases con el alimento en medio: «soy celíaca», «no tolera bien el gluten», «me cae mal la leche», «todo tipo de mariscos», «huevo crudo»; exclusión «ni cerdo ni vacuno» → protegen",
      `()=>({a: __v4(${J(T)}, {al:["soy celíaca"]}), b: __v4(${J(T)}, {al:["no tolera bien el gluten"]}), c: __v4(${J(L)}, {al:["me cae mal la leche"]}),
        d: __v4({nombre:"Camarón", cat:"Pescados"}, {al:["todo tipo de mariscos"]}), e: __v4({nombre:"Huevo", cat:"Huevos"}, {al:["huevo crudo"]}), f: __v4({nombre:"Lomo de cerdo", cat:"Carnes"}, {ex:["ni cerdo ni vacuno"]})})`, todos("por restricción"));
    await caso("AUD4.1e CONTROL: con esas frases lo que no lleva la restricción sigue compatible (arroz con «alergia al maní», «maní y nueces», «sin TACC»; pollo con «no come cerdo»; tomate con «no me gusta la cebolla»)",
      `()=>({a: __v4(${J(ARZ)}, {al:["alergia al maní"]}), b: __v4(${J(ARZ)}, {al:["maní y nueces"]}), c: __v4({nombre:"Papa", cat:"Verduras"}, {al:["sin TACC"]}),
        d: __v4({nombre:"Pechuga de pollo", cat:"Carnes"}, {ex:["no come cerdo"]}), e: __v4({nombre:"Tomate", cat:"Verduras"}, {dis:["no me gusta la cebolla"]})})`, todos("compatible"));
    // ── R16-AUD-02 · nombres que faltaban (preparación propia) ──
    const W = (al, ws) => `()=>Object.fromEntries(${J(ws)}.map(w=>[w, __v4(__p4(w), {al:[${J(al)}]})]))`;
    await caso("AUD4.2a alergia pescado: cojinoba → no compatible por la alergia", W("pescado", ["cojinoba, limón"]), todos("por restricción"));
    await caso("AUD4.2b alergia trigo: crepes, wafles, magdalenas, donas, calzones rotos, brazo de reina, cuchuflí, tortilla de rescoldo → no compatibles por la alergia",
      W("trigo", ["crepes, manjar", "wafles, miel", "magdalenas", "donas", "calzones rotos", "brazo de reina", "cuchuflí", "tortilla de rescoldo"]), todos("por restricción"));
    await caso("AUD4.2c alergia huevo: leche nevada, suspiro limeño → no compatibles por la alergia", W("huevo", ["leche nevada", "suspiro limeño"]), todos("por restricción"));
    await caso("AUD4.2d alergia maní: garrapiñada; alergia mariscos: curanto → no compatibles por la alergia",
      `()=>({a: __v4(__p4("garrapiñada"), {al:["maní"]}), b: __v4(__p4("curanto"), {al:["mariscos"]})})`, todos("por restricción"));
    /* auditoría 9 (R20-AUD-01/05): una mezcla nombrada SIN su lista («tortilla de papas», «almuerzo completo») no es una composición confirmada; el control da su lista para seguir probando que la regla de la alergia no la confunde. Ver qa/fase3/regresion_r14/auditoria_9/CAMBIOS_PRUEBAS_HISTORICAS.md */
    await caso("AUD4.2e CONTROL: tortilla de papas (papa, huevo, aceite, cebolla) con trigo, leche descremada con huevo y almendras con maní siguen compatibles",
      `()=>({a: __v4(__p4("tortilla de papas (papa, huevo, aceite, cebolla)"), {al:["trigo"]}), b: __v4(__p4("leche descremada"), {al:["huevo"]}), c: __v4(__p4("almendras"), {al:["maní"]})})`, todos("compatible"));
    // ── R16-AUD-03 · la regla «carne de X» tomaba también un ADJETIVO («carne asada» quitaba todo lo «asado») ──
    await caso("AUD4.3a exclusión «carne asada», «carne seca», «carne vegetal» → papas asadas, frutas secas y aceite vegetal siguen compatibles",
      `()=>({a: __v4(__p4("papas asadas, lechuga"), {ex:["carne asada"]}), b: __v4(__p4("frutas secas, avena"), {ex:["carne seca"]}), c: __v4(__p4("aceite vegetal, arroz"), {ex:["carne vegetal"]})})`, todos("compatible"));
    await caso("AUD4.3b CONTROL: «carne de cerdo» y «carnes de vacuno» siguen quitando el lomo de cerdo y el vacuno molido, por la exclusión",
      `()=>({a: __v4({nombre:"Lomo de cerdo", cat:"Carnes"}, {ex:["carne de cerdo"]}), b: __v4(__p4("vacuno molido, cebolla"), {ex:["carnes de vacuno"]})})`, todos("por restricción"));
    // ── R16-AUD-06 · subcasos de AUD3 que pasaban por «composición desconocida» y no por la regla ──
    await caso("AUD4.6a «proteína de leche de vaca» con leche entera y exclusión «cerdo» con «Lomo de chancho» → no compatibles POR la restricción (no por composición desconocida)",
      `()=>({a: __v4(${J(L)}, {al:["proteína de leche de vaca"]}), b: __v4({nombre:"Lomo de chancho", cat:"Carnes"}, {ex:["cerdo"]})})`, todos("por restricción"));
    // ── R16-AUD-05 · alimentos simples de la tabla marcados como preparación por una palabra de otro sentido ──
    await caso("AUD4.5a tabla USDA, alergia maní: pavo molido a la plancha (fdc:172851, «pan-broiled»), avestruz a la plancha (fdc:174482) y zapallo para pie crudo (fdc:2727578) → compatibles",
      `async ()=>({pavo: await __cat4("fdc:172851", {al:["maní"]}), avestruz: await __cat4("fdc:174482", {al:["maní"]}), zapallo: await __cat4("fdc:2727578", {al:["maní"]})})`, todos("compatible"));
    await caso("AUD4.5b CONTROL: la masa de pie (fdc:167930) y la hamburguesa de vacuno a la plancha (fdc:168650) siguen bloqueadas con alergia maní",
      `async ()=>({masa: await __cat4("fdc:167930", {al:["maní"]}), hamburguesa: await __cat4("fdc:168650", {al:["maní"]})})`, todos("no"));
    // ── R16-AUD-04 · «📋 Diario y semanal» mostraba una receta que ya no cumple sin aviso ──
    const DS = conMani => `()=>{ __h4({al: ${conMani} ? ["maní"] : []}); S.prefs.franjas = ["Almuerzo"];
      S.alimentos = S.alimentos.filter(x=>x.id!=="qa4-mani").concat({id:"qa4-mani", nombre:"Maní", cat:"Frutos secos", kcal:560, prot:25, carb:16, gras:49, fib:8});
      __receta("qa4-rm", "Ensalada QA4 con maní", [{alim:"qa4-mani", g:60}], "Almuerzo"); const d = (new Date(FECHA+"T12:00:00").getDay()+6)%7;
      S.plan = {[d+"|Almuerzo"]: {rec:"qa4-rm", porciones:1}}; delete S.prefs.ultimoPlan; guardar("plan","prefs","alimentos","recetas"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
      DS_DIA = null; ir("semana"); render(); modalDiarioSemanal(); const m = document.querySelector("#modal"); const t = m ? m.innerText.replace(/\\s+/g, " ") : "";
      const tramo = (t.match(/Ensalada QA4 con man.{0,140}/) || [""])[0]; cierraModal(); return {receta: !!tramo, aviso: /no cumple/i.test(tramo)}; }`;
    await caso("AUD4.4a «Diario y semanal» con una receta de maní y alergia maní → el texto visible junto a la receta dice que no cumple", DS(true), r=>r.receta && r.aviso);
    await caso("AUD4.4b CONTROL: sin la alergia, la misma receta se muestra sin aviso", DS(false), r=>r.receta && !r.aviso);
    } finally { await cierra(E); }
    return {checks: cs};
  }};
};
