// 14.ª ronda · AUDITORÍA 5 (revisión de la auditoría 4, hallazgos R17-AUD-NN). Mismo método que AUD4: lo esperado sale de la
// regla del propietario (alergias y exclusiones obligatorias; lo que sí se puede asegurar no se esconde), cada bloqueo exige
// que el motivo nombre la restricción y cada caso adverso tiene su control. Las frases se escriben como las escribe una
// persona en Chile. Un resultado vacío ya no puede dar PASS (todos() exige al menos un caso). Datos SINTÉTICOS.
export default h => {
  const {abre, paso, cierra} = h;
  const PREP = String.raw`
  window.__h5 = (o = {}) => { __adulto(); S.prefs.alergias = o.al || []; S.prefs.estilo = ""; S.prefs.disgustos = o.dis || [];
    S.prefs.miembros = (o.ex || o.mal) ? [{id:"qa5-m", nombre:"Integrante QA5", edad:35, sexo:"M", peso:60, alergias: o.mal || [], estilo:"", excluye: o.ex || []}] : [];
    sincronizaHogar(); guardar("prefs"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); };
  // devuelve "compatible", o "por restricción" si el motivo nombra la restricción (contiene / tiene / no te gusta), o el motivo
  window.__v5 = (alim, hog) => { __h5(hog); const id = "qa5-a";
    S.alimentos = S.alimentos.filter(x=>x.id!==id).concat(Object.assign({id, cat:"Otros", kcal:150, prot:8, carb:10, gras:5, fib:1}, alim));
    __receta("qa5-r", "Plato QA5", [{alim:id, g:80}], "Almuerzo"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
    const c = compatibilidad(receta("qa5-r")); if(!c.estricta) return "compatible";
    /* auditoría 9 (R20-AUD-05): lo HABITUAL de un plato sin composición declarada sale «puede contener X («plato» suele llevarlo…)», no «contiene» (eso es solo lo declarado); sigue siendo la regla de ESA alergia y la receta sigue sin ser compatible. Ver qa/fase3/regresion_r14/auditoria_9/CAMBIOS_PRUEBAS_HISTORICAS.md */
    const m = c.motivosEstrictos || []; return m.some(x=>/^(contiene|tiene|no es)\b|no te gusta|no lo come|^puede contener [^(]+ \(«[^»]+» suele llevarlo/.test(x)) ? "por restricción" : String(m[0]||"sin motivo").slice(0, 60); };
  window.__p5 = ing => ({nombre:"Preparación casera QA5", origen:"personal", ingredientes: ing});
  window.__cat5 = async (ref, hog) => { await new Promise(ok=>cargaCatalogo(()=>ok())); const x = catPorId(ref); if(!x) return "sin catálogo";
    __h5(hog); S.alimentos = S.alimentos.filter(a=>a.ref!==ref); const id = desdeCatalogo(x); __receta("qa5-rc", "Plato QA5 catálogo", [{alim:id, g:80}], "Almuerzo");
    if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); return compatibilidad(receta("qa5-rc")).estricta ? "no" : "compatible"; };
  `;
  const corre = (pag, fn) => pag.evaluate(async ([P, f])=>{ (0,eval)(P); return await (0,eval)("(" + f + ")")(); }, [PREP, String(fn)]);
  const todos = v => r => Object.values(r).length > 0 && Object.values(r).every(x=>x===v);   // vacío ≠ PASS
  const M = {nombre:"Maní", cat:"Frutos secos"}, L = {nombre:"Leche entera", cat:"Lácteos"}, T = {nombre:"Trigo", cat:"Cereales"}, ARZ = {nombre:"Arroz", cat:"Cereales"};
  const J = JSON.stringify;
  return {
  async "AUD5-R14"(nav, base){
    const E = await abre(nav, base); const {pag} = E; const cs = [];
    const caso = async (nombre, fn, f) => paso(cs, nombre, async ()=>{ const r = await corre(pag, fn); return {ok: !!f(r), det: r}; });
    const K = {nombre:"Kiwi", cat:"Frutas"}, PA = {nombre:"Palta", cat:"Verduras"}, NU = {nombre:"Nueces", cat:"Frutos secos"};
    const W = (al, ws) => `()=>Object.fromEntries(${J(ws)}.map(w=>[w, __v5(__p5(w), {al:[${J(al)}]})]))`;
    try{
    // ── R17-AUD-01 · lo escrito entre paréntesis o separado por «-», «|», «·» se perdía ──
    await caso("AUD5.1a alergia «frutos secos (maní)», «alergia (maní)», «nueces (y maní)», integrante «frutos secos (maní)» → el maní NO es compatible, por la alergia",
      `()=>({a: __v5(${J(M)}, {al:["frutos secos (maní)"]}), b: __v5(${J(M)}, {al:["alergia (maní)"]}), c: __v5(${J(M)}, {al:["nueces (y maní)"]}), d: __v5(${J(M)}, {mal:["frutos secos (maní)"]})})`, todos("por restricción"));
    await caso("AUD5.1b alergia «maní-nueces», «maní | nueces», «maní · leche», «maní, y nueces» → protegen cada una",
      `()=>({a: __v5(${J(M)}, {al:["maní-nueces"]}), b: __v5(${J(NU)}, {al:["maní | nueces"]}), c: __v5(${J(L)}, {al:["maní · leche"]}), d: __v5(${J(NU)}, {al:["maní, y nueces"]})})`, todos("por restricción"));
    // ── R17-AUD-02 · un calificativo o «intolerancia» antes de un alimento que no es un alérgeno conocido; emojis ──
    await caso("AUD5.1c «alergia severa al kiwi», «intolerancia al kiwi», «alergia grave a las frutillas», «alergia alimentaria al kiwi»; emojis «🥜», «🦐», «🥛» → protegen",
      `()=>({a: __v5(${J(K)}, {al:["alergia severa al kiwi"]}), b: __v5(${J(K)}, {al:["intolerancia al kiwi"]}), c: __v5({nombre:"Frutilla", cat:"Frutas"}, {al:["alergia grave a las frutillas"]}),
        d: __v5(${J(K)}, {al:["alergia alimentaria al kiwi"]}), e: __v5(${J(M)}, {al:["🥜"]}), f: __v5({nombre:"Camarón", cat:"Pescados"}, {al:["🦐"]}), g: __v5(${J(L)}, {al:["🥛"]})})`, todos("por restricción"));
    await caso("AUD5.1d CONTROL: «huevo (crudo)» no quita lo «crudo» (tomate crudo), «kiwi (grave)» no quita la manzana, «alergia severa al kiwi» no quita el plátano, «🥜» no quita el arroz, «maní 🥜 y 🥛» no quita «arroz y porotos» (la «y» suelta no es un alimento)",
      `()=>({a: __v5(__p5("tomate crudo, lechuga"), {al:["huevo (crudo)"]}), b: __v5({nombre:"Manzana", cat:"Frutas"}, {al:["kiwi (grave)"]}), c: __v5({nombre:"Plátano", cat:"Frutas"}, {al:["alergia severa al kiwi"]}), d: __v5(${J(ARZ)}, {al:["🥜"]}), e: __v5(__p5("arroz y porotos"), {al:["maní 🥜 y 🥛"]})})`, todos("compatible"));
    // ── R17-AUD-03 · exclusiones dichas a la chilena ──
    await caso("AUD5.2a exclusión «me carga la palta», «palta: no», «palta no», «detesto la palta», «nunca come palta», «no soporta la palta»; disgusto «me cargan los pepinos» → no se ofrece",
      `()=>({a: __v5(${J(PA)}, {ex:["me carga la palta"]}), b: __v5(${J(PA)}, {ex:["palta: no"]}), c: __v5(${J(PA)}, {ex:["palta no"]}), d: __v5(${J(PA)}, {ex:["detesto la palta"]}),
        e: __v5(${J(PA)}, {ex:["nunca come palta"]}), f: __v5(${J(PA)}, {ex:["no soporta la palta"]}), g: __v5({nombre:"Pepino", cat:"Verduras"}, {dis:["me cargan los pepinos"]})})`, todos("por restricción"));
    await caso("AUD5.2b CONTROL: con esas frases el tomate y la papa siguen compatibles",
      `()=>({a: __v5({nombre:"Tomate", cat:"Verduras"}, {ex:["me carga la palta"]}), b: __v5({nombre:"Papa", cat:"Verduras"}, {ex:["palta: no"]}), c: __v5({nombre:"Tomate", cat:"Verduras"}, {dis:["me cargan los pepinos"]})})`, todos("compatible"));
    // ── R17-AUD-04 · no comer un PLATO no es no comer su ingrediente (solo en exclusiones; una alergia sí quita el ingrediente) ──
    await caso("AUD5.3a exclusión «arroz con leche» deja la leche entera; «salsa de soya» deja los porotos de soya; disgusto «pan con huevo» deja el huevo; exclusión «leche de coco» deja la leche entera",
      `()=>({a: __v5(${J(L)}, {ex:["arroz con leche"]}), b: __v5({nombre:"Porotos de soya", cat:"Legumbres"}, {ex:["salsa de soya"]}), c: __v5({nombre:"Huevo", cat:"Huevos"}, {dis:["pan con huevo"]}), d: __v5(${J(L)}, {ex:["leche de coco"]})})`, todos("compatible"));
    await caso("AUD5.3b CONTROL: la exclusión «arroz con leche» sigue quitando el arroz con leche; la ALERGIA «mantequilla de maní» sigue quitando el maní; exclusión «nunca come cerdo» quita el lomo de cerdo",
      `()=>({a: __v5(__p5("arroz con leche"), {ex:["arroz con leche"]}), b: __v5(${J(M)}, {al:["mantequilla de maní"]}), c: __v5({nombre:"Lomo de cerdo", cat:"Carnes"}, {ex:["nunca come cerdo"]})})`, todos("por restricción"));
    // ── R17-AUD-05 · nombres chilenos que faltaban ──
    await caso("AUD5.4a alergia trigo: barros luco, chacarero, completo italiano, pantrucas, pancutras, chapalele, hot dog, sándwich de pollo, chupe de locos → no compatibles por la alergia",
      W("trigo", ["barros luco", "chacarero", "completo italiano", "pantrucas", "pancutras", "chapalele", "hot dog", "sándwich de pollo", "chupe de locos"]), todos("por restricción"));
    await caso("AUD5.4b alergia huevo: salsa golf, berlines, chorrillana, tortilla de acelga, tortilla de papas, tortilla española → no compatibles; alergia leche: chupe de locos → no compatible",
      `()=>Object.assign(Object.fromEntries(["salsa golf", "berlines", "chorrillana", "tortilla de acelga", "tortilla de papas", "tortilla española"].map(w=>[w, __v5(__p5(w), {al:["huevo"]})])), {chupe: __v5(__p5("chupe de locos"), {al:["leche"]})})`, todos("por restricción"));
    /* auditoría 9 (R20-AUD-01/05): una mezcla nombrada SIN su lista («tortilla de papas», «almuerzo completo») no es una composición confirmada; el control da su lista para seguir probando que la regla de la alergia no la confunde. Ver qa/fase3/regresion_r14/auditoria_9/CAMBIOS_PRUEBAS_HISTORICAS.md */
    await caso("AUD5.4c CONTROL: con huevo, «tortillas de maíz (maíz, agua, sal)» y «tortilla de harina (harina de trigo, agua, sal, aceite)» siguen compatibles; con trigo, «tortilla de papas (papa, huevo, aceite, cebolla)» y «completo de verduras (lechuga, tomate, zanahoria)» no se confunden",
      `()=>({a: __v5(__p5("tortillas de maíz (maíz, agua, sal)"), {al:["huevo"]}), b: __v5(__p5("tortilla de harina (harina de trigo, agua, sal, aceite)"), {al:["huevo"]}), c: __v5(__p5("tortilla de papas (papa, huevo, aceite, cebolla)"), {al:["trigo"]}), d: __v5(__p5("almuerzo completo de verduras (lechuga, tomate, zanahoria)"), {al:["trigo"]})})`, todos("compatible"));
    // ── R17-AUD-06 · R16-AUD-05 quedó incompleto: «pan-fried» y «pan-browned» también son un método de cocción ──
    await caso("AUD5.5a tabla USDA, alergia maní: lomo de cerdo frito en sartén (fdc:168293), pollo molido dorado (fdc:171117), vacuno molido dorado (fdc:169473) → compatibles",
      `async ()=>({lomo: await __cat5("fdc:168293", {al:["maní"]}), pollo: await __cat5("fdc:171117", {al:["maní"]}), vacuno: await __cat5("fdc:169473", {al:["maní"]})})`, todos("compatible"));
    await caso("AUD5.5b CONTROL: el tocino curado frito (fdc:168322) sigue bloqueado con alergia maní; el bife «NY strip» crudo (fdc:2727572), el trigo KAMUT (fdc:169744) y el kiwi ZESPRI (fdc:168211) siguen compatibles",
      `async ()=>({tocino: await __cat5("fdc:168322", {al:["maní"]}), bife: await __cat5("fdc:2727572", {al:["maní"]}), kamut: await __cat5("fdc:169744", {al:["maní"]}), kiwi: await __cat5("fdc:168211", {al:["maní"]})})`,
      r=>r.tocino==="no" && r.bife==="compatible" && r.kamut==="compatible" && r.kiwi==="compatible");
    // ── R17-AUD-07 · comida rápida de la tabla que pasaba como alimento simple ──
    await caso("AUD5.6a tabla USDA: McDONALD'S Hot Fudge Sundae (fdc:173302), papas fritas (fdc:170721) y Egg McMUFFIN (fdc:173307) con alergia maní; «Bacon, meatless» (fdc:172439) con alergia soya → NO compatibles (producto sin revisar)",
      `async ()=>({sundae: await __cat5("fdc:173302", {al:["maní"]}), papas: await __cat5("fdc:170721", {al:["maní"]}), mcmuffin: await __cat5("fdc:173307", {al:["maní"]}), tocinoVegetal: await __cat5("fdc:172439", {al:["soya"]})})`, todos("no"));
    await caso("AUD5.6b CONTROL: sin restricciones, el Hot Fudge Sundae (fdc:173302) se puede usar (no se esconde lo que no tiene restricción)",
      `async ()=>({sundae: await __cat5("fdc:173302", {})})`, todos("compatible"));
    } finally { await cierra(E); }
    return {checks: cs};
  }};
};
