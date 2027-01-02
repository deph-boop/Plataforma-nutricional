// 14.ª ronda · AUDITORÍA 2 (punto por punto del pedido de auditoría independiente): huecos que la auditoría interna (07) no
// cubría. Esperado por la regla del propietario («las alergias, exclusiones y presupuesto máximo son restricciones
// obligatorias»: lo que no se puede asegurar NO se ofrece; un cambio guardado llega a la cuenta), nunca por el código probado.
// Cada caso adverso tiene su CONTROL positivo, para que la prueba no pase rechazándolo todo. Datos SINTÉTICOS; los casos del
// catálogo usan entradas REALES de la tabla USDA del repositorio (app/datos/catalogo.json), sin datos de personas.
export default h => {
  const {abre, paso, cierra, espera} = h;
  const PREP = String.raw`
  window.__h2 = (o = {}) => { __adulto(); S.prefs.alergias = o.al || []; S.prefs.estilo = ""; S.prefs.disgustos = [];
    S.prefs.miembros = (o.est || o.ex) ? [{id:"qa2-m", nombre:"Integrante QA2", edad:35, sexo:"M", peso:60, alergias:[], estilo: o.est || "", excluye: o.ex || []}] : [];
    sincronizaHogar(); guardar("prefs"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); };
  window.__a2 = (id, o) => { S.alimentos = S.alimentos.filter(x=>x.id!==id).concat(Object.assign({id, cat:"Otros", kcal:150, prot:8, carb:10, gras:5, fib:1}, o));
    __receta("qa2-r-"+id, "Plato QA2 " + id.replace(/\D/g, ""), [{alim:id, g:80}], "Almuerzo"); guardar("alimentos","recetas"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); };
  window.__c2 = id => { if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); const c = compatibilidad(receta("qa2-r-"+id));
    return {v: c.estricta ? "no" : "compatible", motivos: c.motivosEstrictos, clase: clasificaComposicion(alimento(id)).clase}; };
  // un alimento REAL del catálogo (tabla USDA), copiado como lo copia la persona (desdeCatalogo)
  window.__cat2 = async (ref, hog) => { await new Promise(ok=>cargaCatalogo(()=>ok())); const x = catPorId(ref); if(!x) return {v:"sin catálogo"};
    __h2(hog); const id = desdeCatalogo(x); __receta("qa2-r-"+id, "Plato QA2 catálogo", [{alim:id, g:80}], "Almuerzo"); guardar("alimentos","recetas");
    return Object.assign(__c2(id), {n: x.n}); };
  `;
  const corre = (pag, fn) => pag.evaluate(async ([P, f])=>{ (0,eval)(P); return await (0,eval)("(" + f + ")")(); }, [PREP, String(fn)]);
  const uno = (id, alim, hog) => `()=>{ __h2(${JSON.stringify(hog)}); __a2(${JSON.stringify(id)}, ${JSON.stringify(alim)}); return __c2(${JSON.stringify(id)}); }`;
  const cat = (ref, hog) => `()=>__cat2(${JSON.stringify(ref)}, ${JSON.stringify(hog)})`;
  const no = r => r.v==="no", si = r => r.v==="compatible";
  return {
  async "AUD2-R14"(nav, base){
    const E = await abre(nav, base); const {pag} = E; const cs = [], act = {};
    const caso = async (nombre, fn, f) => paso(cs, nombre, async ()=>{ const r = await corre(pag, fn); (act.casos ||= {})[nombre.slice(0, 44)] = r; return {ok: !!f(r), det: r}; });
    try{
    // ── R14-AUD-01 · palabras que faltaban en las listas cerradas (alimento anotado a mano o preparación propia) ──
    const P = (id, ing, al) => uno(id, {nombre:"Preparación casera QA2", origen:"personal", ingredientes: ing}, {al});
    await caso("AUD2.1a «cacahuetes» en la lista, alergia maní → NO compatible", P("qa2-1a", "pollo, cacahuetes", ["maní"]), no);
    await caso("AUD2.1b «ajonjolí» en la lista, alergia sésamo → NO compatible", P("qa2-1b", "harina de maíz, ajonjolí, agua", ["sésamo"]), no);
    await caso("AUD2.1c «requesón» en la lista, alergia leche → NO compatible", P("qa2-1c", "requesón, azúcar", ["leche"]), no);
    await caso("AUD2.1d «mozzarella» en la lista, alergia leche → NO compatible", P("qa2-1d", "tomate, mozzarella", ["leche"]), no);
    await caso("AUD2.1e «panko» en la lista, alergia trigo → NO compatible", P("qa2-1e", "pollo, panko", ["trigo"]), no);
    await caso("AUD2.1f «salvado» en la lista, alergia gluten → NO compatible", P("qa2-1f", "leche, salvado", ["gluten"]), no);
    await caso("AUD2.1g «pez espada» en la lista, alergia pescado → NO compatible", P("qa2-1g", "pez espada, limón", ["pescado"]), no);
    await caso("AUD2.1h «picoroco» en la lista, alergia crustáceos → NO compatible", P("qa2-1h", "picoroco, limón", ["crustáceos"]), no);
    await caso("AUD2.1i «gambas» en la lista, alergia crustáceos → NO compatible", P("qa2-1i", "gambas, ajo", ["crustáceos"]), no);
    await caso("AUD2.1j «soymilk» en la lista, alergia soya → NO compatible", P("qa2-1j", "soymilk, cacao", ["soya"]), no);
    await caso("AUD2.1k «dumplings» en la lista, alergia trigo → NO compatible", P("qa2-1k", "dumplings, cerdo", ["trigo"]), no);
    await caso("AUD2.1l «gyozas» en la lista, alergia trigo → NO compatible", P("qa2-1l", "gyozas, salsa de tomate", ["trigo"]), no);
    await caso("AUD2.1m «Castaña» a mano (Frutos secos), alergia frutos secos → NO compatible", uno("qa2-1m", {nombre:"Castaña", cat:"Frutos secos"}, {al:["frutos secos"]}), no);
    await caso("AUD2.1n «Sierra» a mano (Pescados), alergia pescado → NO compatible", uno("qa2-1n", {nombre:"Sierra", cat:"Pescados"}, {al:["pescado"]}), no);
    await caso("AUD2.1o «Mote» a mano (Cereales; en Chile, de trigo), alergia gluten → NO compatible", uno("qa2-1o", {nombre:"Mote", cat:"Cereales"}, {al:["gluten"]}), no);
    await caso("AUD2.1p control: preparación sin el alérgeno («pollo, arroz, zanahoria») sigue compatible con maní, sésamo, leche, trigo y soya",
      `()=>{ const r = {}; for(const al of ["maní","sésamo","leche","trigo","soya"]){ __h2({al:[al]}); __a2("qa2-1p", {nombre:"Preparación casera QA2", origen:"personal", ingredientes:"pollo, arroz, zanahoria"}); r[al] = __c2("qa2-1p").v; } return r; }`,
      r=>Object.values(r).every(v=>v==="compatible"));
    // ── R14-AUD-02 · la CATEGORÍA dice el alérgeno aunque el nombre no ──
    await caso("AUD2.2a «Filete» a mano en Pescados, alergia pescado → NO compatible", uno("qa2-2a", {nombre:"Filete", cat:"Pescados"}, {al:["pescado"]}), no);
    await caso("AUD2.2b «Posta» a mano en Pescados, alergia pescado → NO compatible", uno("qa2-2b", {nombre:"Posta", cat:"Pescados"}, {al:["pescado"]}), no);
    await caso("AUD2.2c «Codorniz» a mano en Huevos, alergia huevo → NO compatible", uno("qa2-2c", {nombre:"Codorniz", cat:"Huevos"}, {al:["huevo"]}), no);
    await caso("AUD2.2d «Semillas» a mano (no dice cuáles), alergia sésamo → NO compatible", uno("qa2-2d", {nombre:"Semillas", cat:"Frutos secos"}, {al:["sésamo"]}), no);
    await caso("AUD2.2e control: «Filete de merluza» (Pescados) y «Huevo de codorniz» (Huevos) son simples y compatibles con maní; «Semillas de chía» también",
      `()=>{ __h2({al:["maní"]}); const r = {}; for(const [id, a] of [["qa2-2e1", {nombre:"Filete de merluza", cat:"Pescados"}], ["qa2-2e2", {nombre:"Huevo de codorniz", cat:"Huevos"}], ["qa2-2e3", {nombre:"Semillas de chía", cat:"Frutos secos"}]]){ __a2(id, a); r[id] = __c2(id); } return r; }`,
      r=>Object.values(r).every(x=>x.v==="compatible" && x.clase==="simple"));
    await caso("AUD2.2f control: «Camarón» (Pescados) es marisco, no pescado: compatible con alergia pescado y NO compatible con alergia crustáceos",
      `()=>{ __h2({al:["pescado"]}); __a2("qa2-2f", {nombre:"Camarón", cat:"Pescados"}); const a = __c2("qa2-2f"); __h2({al:["crustáceos"]}); const b = __c2("qa2-2f"); return {a, b}; }`,
      r=>r.a.v==="compatible" && r.b.v==="no");
    // ── R14-AUD-03 · dietas: leche en la vegana, cortes de carne en la vegetariana ──
    const D = (id, ing, est) => uno(id, {nombre:"Preparación casera QA2", origen:"personal", ingredientes: ing}, {est});
    await caso("AUD2.3a vegana + preparación «arroz, leche, azúcar» → NO compatible", D("qa2-3a", "arroz, leche, azúcar", "vegana"), no);
    await caso("AUD2.3b vegetariana + «arroz, costilla, papa» → NO compatible", D("qa2-3b", "arroz, costilla, papa", "vegetariana"), no);
    await caso("AUD2.3c vegetariana + «gallina, papa, zapallo» → NO compatible", D("qa2-3c", "gallina, papa, zapallo", "vegetariana"), no);
    await caso("AUD2.3d control: vegana + «arroz, leche de almendra, azúcar» y vegetariana + «arroz, papa, zapallo» → compatibles",
      `()=>{ __h2({est:"vegana"}); __a2("qa2-3d", {nombre:"Preparación casera QA2", origen:"personal", ingredientes:"arroz, leche de almendra, azúcar"}); const a = __c2("qa2-3d");
        __h2({est:"vegetariana"}); __a2("qa2-3e", {nombre:"Preparación casera QA2", origen:"personal", ingredientes:"arroz, papa, zapallo"}); const b = __c2("qa2-3e"); return {a, b}; }`,
      r=>r.a.v==="compatible" && r.b.v==="compatible");
    // ── R14-AUD-04 · la restricción escrita en plural o con el nombre de un grupo ──
    await caso("AUD2.4a exclusión «Cebollas» + alimento «Cebolla» → NO compatible", uno("qa2-4a", {nombre:"Cebolla", cat:"Verduras"}, {ex:["Cebollas"]}), no);
    await caso("AUD2.4b exclusión «nuez» + alimento «Nueces» → NO compatible", uno("qa2-4b", {nombre:"Nueces", cat:"Frutos secos"}, {ex:["nuez"]}), no);
    await caso("AUD2.4c exclusión «frutos secos» + alimento «Nuez» → NO compatible", uno("qa2-4c", {nombre:"Nuez", cat:"Frutos secos"}, {ex:["frutos secos"]}), no);
    await caso("AUD2.4d exclusión «lácteos» + alimento «Queso» (Lácteos) → NO compatible", uno("qa2-4d", {nombre:"Queso", cat:"Lácteos"}, {ex:["lácteos"]}), no);
    await caso("AUD2.4e alergia escrita «Huevos» + preparación «papa, mayonesa» → NO compatible", P("qa2-4e", "papa, mayonesa", ["Huevos"]), no);
    await caso("AUD2.4f control: exclusión «Cebollas» + «Zanahoria» y exclusión «lácteos» + «Manzana» → compatibles",
      `()=>{ __h2({ex:["Cebollas"]}); __a2("qa2-4f", {nombre:"Zanahoria", cat:"Verduras"}); const a = __c2("qa2-4f"); __h2({ex:["lácteos"]}); __a2("qa2-4g", {nombre:"Manzana", cat:"Frutas"}); const b = __c2("qa2-4g"); return {a, b}; }`,
      r=>r.a.v==="compatible" && r.b.v==="compatible");
    /* auditoría 3: este caso aceptaba los dos resultados y figuraba como PASS sin afirmar nada. Mientras el propietario no
       decida D14-02 no hay valor esperado: queda NO_APLICA (no cuenta como PASS) y solo se informa lo que hace hoy */
    { const r = await corre(pag, uno("qa2-4h", {nombre:"Queso", cat:"Lácteos"}, {ex:["leche"]})); (act.casos ||= {})["AUD2.4g"] = r;
      cs.push(h.chk("AUD2.4g D14-02 sin cambio: exclusión «leche» + «Queso» se sigue rigiendo por la decisión pendiente (solo se informa)", null,
        "NO_APLICA: decisión D14-02 pendiente del propietario; hoy el resultado es «" + r.v + "»")); }
    // ── R14-AUD-06 · listas de ingredientes con un compuesto escondido tras «con», «+» o un calificativo vago ──
    await caso("AUD2.6a lista «pollo con salsa, arroz», alergia maní → NO compatible", P("qa2-6a", "pollo con salsa, arroz", ["maní"]), no);
    await caso("AUD2.6b lista «pollo + salsa», alergia maní → NO compatible", P("qa2-6b", "pollo + salsa", ["maní"]), no);
    await caso("AUD2.6c lista «pollo, salsa casera», alergia maní → NO compatible", P("qa2-6c", "pollo, salsa casera", ["maní"]), no);
    await caso("AUD2.6d lista «pollo, especias varias», alergia maní → NO compatible", P("qa2-6d", "pollo, especias varias", ["maní"]), no);
    await caso("AUD2.6e envasado con lista «agua, sal, aromas naturales» y exclusión cebolla → NO compatible (no es evidencia)",
      uno("qa2-6e", {nombre:"Caldo QA2", ref:"ean:7800000099002", marca:"Marca QA2", cat:"Abarrotes", ingredientes:"agua, sal, aromas naturales"}, {ex:["cebolla"]}), no);
    /* auditoría 9 (R20-AUD-01/05): una mezcla nombrada SIN su lista no es una composición confirmada; el control da la lista de la mezcla para seguir probando lo mismo (ver qa/fase3/regresion_r14/auditoria_9/CAMBIOS_PRUEBAS_HISTORICAS.md) */
    await caso("AUD2.6f control: «pollo, salsa de tomate (tomate, sal), arroz» y «arroz con leche» (alergia maní) y envasado «agua, sal, zanahoria» (exclusión cebolla) → compatibles",
      `()=>{ __h2({al:["maní"]}); __a2("qa2-6f", {nombre:"Preparación casera QA2", origen:"personal", ingredientes:"pollo, salsa de tomate (tomate, sal), arroz"}); const a = __c2("qa2-6f");
        __a2("qa2-6g", {nombre:"Preparación casera QA2", origen:"personal", ingredientes:"arroz con leche, azúcar"}); const b = __c2("qa2-6g");
        __h2({ex:["cebolla"]}); __a2("qa2-6h", {nombre:"Caldo QA2", ref:"ean:7800000099003", marca:"Marca QA2", cat:"Abarrotes", ingredientes:"agua, sal, zanahoria"}); const c = __c2("qa2-6h"); return {a, b, c}; }`,
      r=>r.a.v==="compatible" && r.b.v==="compatible" && r.c.v==="compatible");
    // ── R14-AUD-05 · entradas REALES de la tabla (USDA) que son platos o productos de marca y pasaban como alimento simple ──
    await caso("AUD2.5a tabla: batido de comida rápida (fdc:175102), alergia leche → NO compatible", cat("fdc:175102", {al:["leche"]}), no);
    await caso("AUD2.5b tabla: BURGER KING batido de vainilla (fdc:170700), alergia leche → NO compatible", cat("fdc:170700", {al:["leche"]}), no);
    await caso("AUD2.5c tabla: pollo a la parmesana (fdc:168062), alergia leche → NO compatible", cat("fdc:168062", {al:["leche"]}), no);
    await caso("AUD2.5d tabla: tortitas de jaiba, receta casera (fdc:171967), alergia huevo → NO compatible", cat("fdc:171967", {al:["huevo"]}), no);
    await caso("AUD2.5e tabla: harina de castaña (fdc:2515377), alergia frutos secos → NO compatible", cat("fdc:2515377", {al:["frutos secos"]}), no);
    await caso("AUD2.5f tabla: Vitasoy Soymilk (fdc:175212), alergia soya → NO compatible", cat("fdc:175212", {al:["soya"]}), no);
    await caso("AUD2.5g tabla: Dorado / mahi mahi (fdc:2747658), alergia pescado → NO compatible", cat("fdc:2747658", {al:["pescado"]}), no);
    await caso("AUD2.5h tabla: Pez espada (fdc:2747672), alergia pescado → NO compatible", cat("fdc:2747672", {al:["pescado"]}), no);
    await caso("AUD2.5i control: los mismos pescados de la tabla (fdc:2747658, fdc:2747672) siguen simples y compatibles con alergia maní",
      `async ()=>({a: await __cat2("fdc:2747658", {al:["maní"]}), b: await __cat2("fdc:2747672", {al:["maní"]})})`, r=>r.a.v==="compatible" && r.b.v==="compatible" && r.a.clase==="simple");
    // ── R14-AUD-08 · vista Mes/Quincena y semanas guardadas: una semana guardada con una receta que hoy no cumple una alergia ──
    const SEM = (conMani) => `()=>{ __h2({}); S.prefs.alergias = []; S.prefs.franjas = ["Almuerzo"]; S.prefs.semanas = [];
      S.alimentos = S.alimentos.filter(x=>!/^qa2-8/.test(x.id)).concat({id:"qa2-8m", nombre:"Maní", cat:"Frutos secos", kcal:560, prot:25, carb:16, gras:49, fib:8}, {id:"qa2-8z", nombre:"Zanahoria", cat:"Verduras", kcal:40, prot:1, carb:9, gras:0, fib:3});
      __receta("qa2-8r", "Plato QA2 semana", [{alim: ${conMani} ? "qa2-8m" : "qa2-8z", g:80}], "Almuerzo");
      S.plan = {"0|Almuerzo": {rec:"qa2-8r", porciones:1}}; guardar("alimentos","recetas","plan","prefs"); guardaSemana(); const id = S.prefs.semanas[0].id;
      S.prefs.alergias = ["maní"]; sincronizaHogar(); S.prefs.vistaCal = "mes"; S.prefs.calSemanas = {1: id}; guardar("prefs"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
      ir("semana"); render(); const c = document.querySelector('[data-cal-semana="1"]'), sg = document.querySelector('[data-sem-bloq]');
      return {bloq: c ? +c.getAttribute("data-cal-bloqueadas") : null, marca: !!document.querySelector('[data-cal-semana="1"] [data-cal-bloq]'), guardadas: sg ? +sg.getAttribute("data-sem-bloq") : 0,
        texto: c ? c.innerText.slice(0, 200) : null}; }`;
    await caso("AUD2.8a vista Mes: la semana guardada con una receta de maní, alergia maní anotada después → la semana la marca como no compatible (no se presenta como válida)",
      SEM(true), r=>r.bloq===1 && r.marca && r.guardadas===1);
    await caso("AUD2.8b control: la misma semana guardada sin maní → nada marcado", SEM(false), r=>r.bloq===0 && !r.marca && r.guardadas===0);
    } finally{ await cierra(E); }

    // ── R14-AUD-07 · dos pestañas: un cambio guardado en una pestaña que se cierra debe llegar a la cuenta ──
    /* la carrera depende del tiempo (la pestaña 1 sincroniza en los 250 ms entre la marca y la escritura de la 2): sin la corrección
       falló en 2 de 3 intentos de la sonda; aquí se repite 3 veces y TODAS deben llegar */
    await paso(cs, "AUD2.7a pestaña 2 cambia el presupuesto; la pestaña 1 sincroniza EN ESE MOMENTO; la pestaña 2 se cierra → el otro equipo recibe el cambio (3 intentos, todos)", async ()=>{
      const det = []; for(let k=0; k<3; k++){ const D = await h.dosEquipos(nav, base); try{
        const v = 48480 + k, P2 = await h.pestana(D.A.ctx, base); await P2.evaluate(v=>{ S.prefs.presupuesto = v; guardar("prefs"); }, v);
        const r = await h.sync(D.A.pag); await P2.close();
        for(let i=0; i<3; i++){ await espera(450); await h.sync(D.A.pag); await espera(450); await h.sync(D.B.pag); }
        det.push({v, r, a: await D.A.pag.evaluate(()=>S.prefs.presupuesto), b: await D.B.pag.evaluate(()=>S.prefs.presupuesto)}); } finally{ await cierra(D.A, D.B); } }
      return {ok: det.length===3 && det.every(x=>x.a===x.v && x.b===x.v), det}; });
    await paso(cs, "AUD2.7b control: la pestaña 2 cambia y se cierra SIN sincronizar nadie entretanto → el otro equipo también lo recibe", async ()=>{
      const D = await h.dosEquipos(nav, base); try{
        const P2 = await h.pestana(D.A.ctx, base); await P2.evaluate(()=>{ S.prefs.presupuesto = 47474; guardar("prefs"); }); await espera(400); await P2.close();
        for(let i=0; i<3; i++){ await espera(450); await h.sync(D.A.pag); await espera(450); await h.sync(D.B.pag); }
        const a = await D.A.pag.evaluate(()=>S.prefs.presupuesto), b = await D.B.pag.evaluate(()=>S.prefs.presupuesto);
        return {ok: a===47474 && b===47474, det: {a, b}}; } finally{ await cierra(D.A, D.B); } });
    return {checks: cs, actual: act};
  }};
};
