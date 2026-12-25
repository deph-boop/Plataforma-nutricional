// 14.ª ronda · BLOQUE A (P0) — seguridad alimentaria. Auditoría de la ronda 13 (R13-AUD) sobre 1ca00aa:
//   A.1 uneAlimentoSeg: lo revisado al unir dos versiones es la INTERSECCIÓN de alergias Y restricciones, sin depender del
//       orden de llegada; una revisión que cubre solo restricciones (sin alergias) se conserva.
//   A.2 D13-01 con la regla ESTRICTA del propietario: un procesado con un alimento EXCLUIDO en el hogar necesita una revisión
//       que cubra esa exclusión; nombre, marca o código de barras no prueban que no lo tenga.
//   A.3 clasificación: un prefijo fdc:/inta: no basta (procedencia real), la tabla también tiene compuestos, un texto
//       cualquiera no es una lista de ingredientes, las palabras con números no se ignoran, el nombre original cuenta.
//   A.5 hogares con restricciones distintas y revisiones hechas en dos equipos.
// Esperado: «no» = la receta NO se ofrece con esas restricciones; «compatible» = sí. Cada grupo tiene controles positivos
// (un alimento simple, una revisión que sí cubre todo) para que la prueba no pase rechazándolo todo. Datos SINTÉTICOS.
export default h => {
  const {abre, paso, cierra} = h;
  const PREP = String.raw`
  // hogar: titular + un integrante. al = alergias del titular; ex = lo que el integrante NO come (nunca); est = su dieta
  window.__h14 = (o = {}) => { __adulto(); S.prefs.alergias = o.al || []; S.prefs.estilo = ""; S.prefs.disgustos = o.disg || [];
    S.prefs.miembros = o.solo ? [] : [{id:"qa14-m", nombre:"Integrante QA14", edad:35, sexo:"M", peso:60, alergias: o.alM || [], estilo: o.est || "", excluye: o.ex || []}];
    sincronizaHogar(); guardar("prefs"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); };
  window.__a14 = (id, o) => { S.alimentos = S.alimentos.filter(x=>x.id!==id).concat(Object.assign({id, cat:"Otros", kcal:150, prot:8, carb:10, gras:5, fib:1}, o));
    __receta("qa14-r-"+id, "Plato QA14 " + id, [{alim:id, g:80}], "Almuerzo"); guardar("alimentos","recetas"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); return alimento(id); };
  window.__c14 = id => { if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); const c = compatibilidad(receta("qa14-r-"+id)); return {v: c.estricta ? "no" : "compatible", motivos: c.motivosEstrictos}; };
  window.__cl14 = id => typeof clasificaComposicion==="function" ? clasificaComposicion(alimento(id)).clase : null;
  // producto envasado identificado (código de barras, marca y tamaño): lo que una persona encuentra en el supermercado
  window.__env14 = (id, nombre, o = {}) => __a14(id, Object.assign({nombre, ref: "ean:78000" + id.replace(/\D/g, "").padStart(5, "0"), marca: "Marca QA14", cat: "Abarrotes", envase: {cant: 250, u: "g"}}, o));
  window.__rev14 = (a, al, otras) => { a.etiquetaOk = revisionEtiqueta(a, al, otras); guardar("alimentos"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); return a.etiquetaOk; };
  window.__cat14 = () => new Promise(ok=>cargaCatalogo(()=>ok(!!CATALOGO)));
  `;
  const corre = (pag, fn) => pag.evaluate(([P, f])=>{ (0,eval)(P); return (0,eval)("(" + f + ")")(); }, [PREP, String(fn)]);
  return {
  async "SEG-R14"(nav, base){
    const E = await abre(nav, base); const {pag} = E; const cs = [], act = {};
    const caso = async (nombre, fn, f) => paso(cs, nombre, async ()=>{ const r = await corre(pag, fn); (act.casos ||= {})[nombre.slice(0, 40)] = r; return {ok: !!f(r), det: r}; });
    try{
    // ───────── A.1 unión de dos versiones (dos equipos revisaron la MISMA composición) ─────────
    const UNE = `async ()=>{ __h14({al:["maní"], ex:["cebolla"]});
      const a = __env14("qa14-u1", "Galletas QA14 de avena"); const A = JSON.parse(JSON.stringify(a)), B = JSON.parse(JSON.stringify(a));
      A.etiquetaOk = revisionEtiqueta(A, ["maní"], ["excluye:cebolla"]);       // equipo 1: revisó maní Y cebolla
      B.etiquetaOk = revisionEtiqueta(B, ["maní"], []); B.etiquetaOk.equipo = "equipo-qa14-b";   // equipo 2: solo maní
      const nada = ()=>{};
      const ab = uneAlimentoSeg(A, B, nada), ba = uneAlimentoSeg(B, A, nada);
      const comp = x => { S.alimentos = S.alimentos.filter(y=>y.id!==x.id).concat(x); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); return __c14(x.id); };
      return {ab: ab.etiquetaOk ? {al: ab.etiquetaOk.alergias, r: ab.etiquetaOk.restricciones} : null, ba: ba.etiquetaOk ? {al: ba.etiquetaOk.alergias, r: ba.etiquetaOk.restricciones} : null,
        cAB: comp(ab), cBA: comp(ba), igual: JSON.stringify(ab.etiquetaOk||null)===JSON.stringify(ba.etiquetaOk||null)}; }`;
    await caso("A.1.1 uno revisó maní+cebolla y el otro solo maní: en los DOS órdenes lo revisado es solo maní y, con un integrante que no come cebolla, NO es compatible", UNE,
      r=>r.ab && r.ba && r.ab.r.length===0 && r.ba.r.length===0 && r.cAB.v==="no" && r.cBA.v==="no");
    await caso("A.1.2 la unión es la MISMA sin importar el orden de llegada (revisión idéntica)", UNE, r=>r.igual===true);
    await caso("A.1.3 revisión que cubre SOLO una restricción (sin alergias) en los dos equipos: se conserva y el producto es compatible con un hogar que solo excluye cebolla (control: no se rechaza todo)",
      `async ()=>{ __h14({ex:["cebolla"]}); const a = __env14("qa14-u3", "Galletas QA14 de avena"); const A = JSON.parse(JSON.stringify(a)), B = JSON.parse(JSON.stringify(a));
        A.etiquetaOk = revisionEtiqueta(A, [], ["excluye:cebolla"]); B.etiquetaOk = revisionEtiqueta(B, [], ["excluye:cebolla"]); B.etiquetaOk.equipo = "equipo-qa14-b";
        const v = uneAlimentoSeg(A, B, ()=>{}), w = uneAlimentoSeg(B, A, ()=>{}); S.alimentos = S.alimentos.filter(y=>y.id!==v.id).concat(v);
        return {rev: v.etiquetaOk ? v.etiquetaOk.restricciones : null, revBA: w.etiquetaOk ? w.etiquetaOk.restricciones : null, c: __c14(v.id)}; }`,
      r=>Array.isArray(r.rev) && r.rev.includes("excluye:cebolla") && Array.isArray(r.revBA) && r.revBA.includes("excluye:cebolla") && r.c.v==="compatible");
    await caso("A.1.4 control: composición DISTINTA entre versiones → ninguna revisión vale (en los dos órdenes) y queda «por confirmar»",
      `async ()=>{ __h14({al:["maní"]}); const a = __env14("qa14-u4", "Galletas QA14 de avena", {ingredientes:"avena, azúcar"}); const A = JSON.parse(JSON.stringify(a)), B = JSON.parse(JSON.stringify(a));
        B.ingredientes = "avena, azúcar, maní"; A.etiquetaOk = revisionEtiqueta(A, ["maní"], []); B.etiquetaOk = revisionEtiqueta(B, ["maní"], []);
        const v = uneAlimentoSeg(A, B, ()=>{}), w = uneAlimentoSeg(B, A, ()=>{}); return {rv: !!v.etiquetaOk, rw: !!w.etiquetaOk, cf: !!(v.composicionConflicto && w.composicionConflicto)}; }`,
      r=>!r.rv && !r.rw && r.cf);
    await caso("A.1.5 control: misma composición pero OTRA presentación revisada (250 g y 1 kg) → no queda revisión",
      `async ()=>{ __h14({al:["maní"]}); const a = __env14("qa14-u5", "Galletas QA14 de avena"); const A = JSON.parse(JSON.stringify(a)), B = JSON.parse(JSON.stringify(a));
        A.etiquetaOk = revisionEtiqueta(A, ["maní"], []); B.etiquetaOk = Object.assign(revisionEtiqueta(B, ["maní"], []), {envase: 1, envaseU: "kg"});
        const v = uneAlimentoSeg(A, B, ()=>{}), w = uneAlimentoSeg(B, A, ()=>{}); return {rv: !!v.etiquetaOk, rw: !!w.etiquetaOk}; }`,
      r=>!r.rv && !r.rw);

    // ───────── A.2 D13-01 regla estricta (excluidos) ─────────
    await caso("A.2.1 procesado identificado (código, marca, tamaño) SIN revisión y un integrante que no come cebolla (sin alergias): NO compatible",
      `()=>{ __h14({ex:["cebolla"]}); __env14("qa14-d1", "Galletas QA14 de avena"); return __c14("qa14-d1"); }`, r=>r.v==="no");
    await caso("A.2.2 el nombre dice «libres de alérgenos», con marca y código de barras: eso no es evidencia de que no tenga cebolla → NO compatible sin revisión (y el motivo es la falta de revisión, no una palabra del nombre)",
      `()=>{ __h14({ex:["cebolla"]}); __env14("qa14-d2", "Galletas QA14 libres de alérgenos"); return __c14("qa14-d2"); }`, r=>r.v==="no" && r.motivos.some(m=>/sin revisar/.test(m)) && !r.motivos.some(m=>/tiene cebolla/.test(m)));
    await caso("A.2.3 revisión que cubre maní pero NO la cebolla del integrante: NO compatible",
      `()=>{ __h14({al:["maní"], ex:["cebolla"]}); const a = __env14("qa14-d3", "Galletas QA14 de avena"); __rev14(a, ["maní"], []); return __c14("qa14-d3"); }`, r=>r.v==="no");
    await caso("A.2.4 control: revisión que cubre maní Y la cebolla → compatible",
      `()=>{ __h14({al:["maní"], ex:["cebolla"]}); const a = __env14("qa14-d4", "Galletas QA14 de avena"); __rev14(a, ["maní"], ["excluye:cebolla"]); return __c14("qa14-d4"); }`, r=>r.v==="compatible");
    await caso("A.2.5 «No me gusta» del titular (también es «nunca» en la app) cuenta igual: procesado sin revisión → NO compatible",
      `()=>{ __h14({solo:true, disg:["cebolla"]}); __env14("qa14-d5", "Galletas QA14 de avena"); return __c14("qa14-d5"); }`, r=>r.v==="no");
    await caso("A.2.6 control: un alimento SIMPLE anotado a mano («Pera») con la misma exclusión → compatible (la regla no rechaza todo)",
      `()=>{ __h14({ex:["cebolla"]}); __a14("qa14-d6", {nombre:"Pera", cat:"Frutas"}); return Object.assign(__c14("qa14-d6"), {clase: __cl14("qa14-d6")}); }`, r=>r.v==="compatible" && r.clase==="simple");
    await caso("A.2.7 control: sin ninguna restricción en el hogar el mismo procesado sin revisión SÍ se ofrece",
      `()=>{ __h14({solo:true}); __env14("qa14-d7", "Galletas QA14 de avena"); return __c14("qa14-d7"); }`, r=>r.v==="compatible");

    await caso("A.2.8 control: procesado con su lista de ingredientes PUBLICADA y completa («avena, harina de trigo, azúcar»), sin revisión, con un integrante que no come cebolla: compatible (la lista es evidencia del excluido; el nombre o el código no)",
      `()=>{ __h14({ex:["cebolla"]}); __env14("qa14-d8", "Galletas QA14 de avena", {ingredientes:"avena, harina de trigo, azúcar"}); return __c14("qa14-d8"); }`, r=>r.v==="compatible");
    await caso("A.2.9 la lista publicada DICE «cebolla en polvo»: NO compatible (tiene cebolla)",
      `()=>{ __h14({ex:["cebolla"]}); __env14("qa14-d9", "Galletas QA14 de avena", {ingredientes:"avena, harina de trigo, cebolla en polvo"}); return __c14("qa14-d9"); }`, r=>r.v==="no" && r.motivos.some(m=>/tiene cebolla/.test(m)));
    await caso("A.2.10 la lista publicada tiene un COMODÍN («avena, aromas»): no prueba que no tenga cebolla → NO compatible sin revisión",
      `()=>{ __h14({ex:["cebolla"]}); __env14("qa14-d10", "Galletas QA14 de avena", {ingredientes:"avena, aromas"}); return __c14("qa14-d10"); }`, r=>r.v==="no");
    await caso("A.2.11 la lista publicada NO basta para una ALERGIA (trazas): mismo procesado con alergia a maní del titular y sin revisión → NO compatible",
      `()=>{ __h14({al:["maní"], solo:true}); __env14("qa14-d11", "Galletas QA14 de avena", {ingredientes:"avena, harina de trigo, azúcar"}); return __c14("qa14-d11"); }`, r=>r.v==="no");
    await caso("A.2.12 la lista publicada NO basta para una DIETA (integrante vegano): NO compatible sin revisión",
      `()=>{ __h14({est:"vegana"}); __env14("qa14-d12", "Galletas QA14 de avena", {ingredientes:"avena, harina de trigo, azúcar"}); return __c14("qa14-d12"); }`, r=>r.v==="no");

    // ───────── A.3 composición ─────────
    await caso("A.3.1 referencia «fdc:» INVENTADA en un alimento anotado a mano («Salchichas QA14», Carnes): el prefijo no basta → NO compatible con maní",
      `()=>{ __h14({al:["maní"], solo:true}); __a14("qa14-c1", {nombre:"Salchichas QA14", cat:"Carnes", ref:"fdc:999999001"}); return Object.assign(__c14("qa14-c1"), {clase: __cl14("qa14-c1")}); }`,
      r=>r.v==="no" && r.clase!=="simple");
    await caso("A.3.2 producto COMPUESTO de la tabla real (fdc:173862 «Vienesa, vacuno», copiado del catálogo): no es simple → NO compatible con maní sin revisión",
      `async ()=>{ await __cat14(); __h14({al:["maní"], solo:true}); const x = catPorId("fdc:173862"); const id = desdeCatalogo(x); __receta("qa14-r-"+id, "Plato QA14 vienesa", [{alim:id, g:80}], "Almuerzo");
        S.alimentos.forEach(a=>{ if(a.id===id){ S.alimentos = S.alimentos.filter(y=>y.id!=="qa14-c2").concat(Object.assign({}, a, {id:"qa14-c2"})); } }); __receta("qa14-r-qa14-c2", "Plato QA14 vienesa", [{alim:"qa14-c2", g:80}], "Almuerzo");
        return Object.assign(__c14("qa14-c2"), {clase: __cl14("qa14-c2"), nombre: x && x.n}); }`,
      r=>r.v==="no" && r.clase==="procesado");
    await caso("A.3.3 control: alimento SIMPLE real de la tabla (fdc:169118 «Peras, crudo», copiado del catálogo) → simple y compatible con maní",
      `async ()=>{ await __cat14(); __h14({al:["maní"], ex:["cebolla"]}); const id = desdeCatalogo(catPorId("fdc:169118"));
        S.alimentos = S.alimentos.filter(y=>y.id!=="qa14-c3").concat(Object.assign({}, alimento(id), {id:"qa14-c3"})); __receta("qa14-r-qa14-c3", "Plato QA14 pera", [{alim:"qa14-c3", g:80}], "Almuerzo");
        return Object.assign(__c14("qa14-c3"), {clase: __cl14("qa14-c3")}); }`,
      r=>r.v==="compatible" && r.clase==="simple");
    await caso("A.3.4 control: la misma pera de la tabla con el catálogo SIN cargar se reconoce por la fuente anotada al copiarla (USDA · FDC 169118)",
      `async ()=>{ await __cat14(); const id = desdeCatalogo(catPorId("fdc:169118")); const a = Object.assign({}, alimento(id), {id:"qa14-c4"}); const cat = CATALOGO;
        CATALOGO = null; if(typeof CAT_ID!=="undefined") CAT_ID = null; let r; try{ __h14({al:["maní"], solo:true}); S.alimentos = S.alimentos.filter(y=>y.id!=="qa14-c4").concat(a); __receta("qa14-r-qa14-c4", "Plato QA14 pera", [{alim:"qa14-c4", g:80}], "Almuerzo");
        r = Object.assign(__c14("qa14-c4"), {clase: __cl14("qa14-c4"), fuente: a.fuente}); } finally{ CATALOGO = cat; if(typeof CAT_ID!=="undefined") CAT_ID = null; } return r; }`,
      r=>r.v==="compatible" && r.clase==="simple");
    await caso("A.3.5 alimento de la tabla RENOMBRADO a mano («Peras rellenas QA14»): ya no es la entrada del catálogo → no se da por simple",
      `async ()=>{ await __cat14(); const id = desdeCatalogo(catPorId("fdc:169118")); __h14({al:["maní"], solo:true});
        S.alimentos = S.alimentos.filter(y=>y.id!=="qa14-c5").concat(Object.assign({}, alimento(id), {id:"qa14-c5", nombre:"Peras rellenas QA14"})); __receta("qa14-r-qa14-c5", "Plato QA14", [{alim:"qa14-c5", g:80}], "Almuerzo");
        return Object.assign(__c14("qa14-c5"), {clase: __cl14("qa14-c5")}); }`,
      r=>r.v==="no" && r.clase!=="simple");
    for(const [k, txt] of [["6", "no sé"], ["7", "varios"], ["8", "pollo, arroz y otros"], ["9", "x"], ["10", "pollo, condimentos"]])
      await caso(`A.3.${k} preparación propia con ingredientes «${txt}»: no es una lista identificable → composición desconocida, NO compatible con maní`,
        `()=>{ __h14({al:["maní"], solo:true}); __a14("qa14-c${k}", {nombre:"Guiso QA14", cat:"Otros", origen:"personal", ingredientes:${JSON.stringify(txt)}}); return Object.assign(__c14("qa14-c${k}"), {clase: __cl14("qa14-c${k}")}); }`,
        r=>r.v==="no" && r.clase==="desconocida");
    await caso("A.3.11 control: preparación propia con ingredientes identificables («pollo, arroz, zanahoria») → preparación y compatible con maní",
      `()=>{ __h14({al:["maní"], solo:true}); __a14("qa14-c11", {nombre:"Guiso QA14", cat:"Otros", origen:"personal", ingredientes:"pollo, arroz, zanahoria"}); return Object.assign(__c14("qa14-c11"), {clase: __cl14("qa14-c11")}); }`,
      r=>r.v==="compatible" && r.clase==="preparacion");
    await caso("A.3.12 control: preparación propia que DECLARA maní → no compatible por el ingrediente (no por desconocida)",
      `()=>{ __h14({al:["maní"], solo:true}); __a14("qa14-c12", {nombre:"Guiso QA14", cat:"Otros", origen:"personal", ingredientes:"pollo, maní, arroz"}); return __c14("qa14-c12"); }`,
      r=>r.v==="no" && r.motivos.some(m=>/contiene man/.test(m)));
    await caso("A.3.13 palabra con números que NO es una medida («Pollo omega3», a mano): no se ignora → no es simple, NO compatible con maní",
      `()=>{ __h14({al:["maní"], solo:true}); __a14("qa14-c13", {nombre:"Pollo omega3", cat:"Carnes"}); return Object.assign(__c14("qa14-c13"), {clase: __cl14("qa14-c13")}); }`,
      r=>r.v==="no" && r.clase!=="simple");
    await caso("A.3.13b palabra con números cuya parte en letras SÍ nombra algo («Arroz mani2»): no se ignora → no es simple, NO compatible con maní",
      `()=>{ __h14({al:["maní"], solo:true}); __a14("qa14-c13b", {nombre:"Arroz mani2", cat:"Cereales"}); return Object.assign(__c14("qa14-c13b"), {clase: __cl14("qa14-c13b")}); }`,
      r=>r.v==="no" && r.clase!=="simple");
    await caso("A.3.14 control: números que SÍ son medidas o códigos cortos («Arroz grado 2», «Pollo entero 1kg», «Arroz G1»): siguen siendo simples y compatibles",
      `()=>{ __h14({al:["maní"], solo:true}); __a14("qa14-c14a", {nombre:"Arroz grado 2", cat:"Cereales"}); __a14("qa14-c14b", {nombre:"Pollo entero 1kg", cat:"Carnes"}); __a14("qa14-c14c", {nombre:"Arroz G1", cat:"Cereales"});
        return {a: Object.assign(__c14("qa14-c14a"), {clase: __cl14("qa14-c14a")}), b: Object.assign(__c14("qa14-c14b"), {clase: __cl14("qa14-c14b")}), c: Object.assign(__c14("qa14-c14c"), {clase: __cl14("qa14-c14c")})}; }`,
      r=>r.a.v==="compatible" && r.a.clase==="simple" && r.b.v==="compatible" && r.b.clase==="simple" && r.c.v==="compatible" && r.c.clase==="simple");
    await caso("A.3.15 nombre ORIGINAL que dice otra cosa («Pollo» · original «Chicken teriyaki», una salsa con ingredientes ocultos): no es simple → NO compatible con maní",
      `()=>{ __h14({al:["maní"], solo:true}); __a14("qa14-c15", {nombre:"Pollo", nombreOriginal:"Chicken teriyaki", cat:"Carnes"}); return Object.assign(__c14("qa14-c15"), {clase: __cl14("qa14-c15")}); }`,
      r=>r.v==="no" && r.clase!=="simple");

    // ───────── A.5 hogares con restricciones distintas ─────────
    await caso("A.5.1 titular alérgico a maní + integrante VEGANO: revisión que cubre maní pero no la dieta → NO compatible",
      `()=>{ __h14({al:["maní"], est:"vegana"}); const a = __env14("qa14-h1", "Galletas QA14 de avena"); __rev14(a, ["maní"], []); return __c14("qa14-h1"); }`, r=>r.v==="no");
    await caso("A.5.2 control: la revisión cubre maní, la dieta vegana y la cebolla del integrante → compatible",
      `()=>{ __h14({al:["maní"], est:"vegana", ex:["cebolla"]}); const a = __env14("qa14-h2", "Galletas QA14 de avena"); __rev14(a, ["maní"], ["estilo:vegana", "excluye:cebolla"]); return __c14("qa14-h2"); }`, r=>r.v==="compatible");
    await caso("A.5.3 la alergia es del INTEGRANTE (no del titular) y la revisión no la cubre → NO compatible",
      `()=>{ __h14({alM:["sésamo"]}); const a = __env14("qa14-h3", "Galletas QA14 de avena"); __rev14(a, ["maní"], []); return __c14("qa14-h3"); }`, r=>r.v==="no");
    } finally{ await cierra(E); }

    // ───────── A.5 revisiones hechas en DOS equipos, sincronizadas (servidor local) ─────────
    await paso(cs, "A.5.4 dos equipos de la misma cuenta revisan A LA VEZ el mismo producto (uno maní+cebolla, otro solo maní) y sincronizan: en los DOS equipos lo revisado es la intersección y el producto NO es compatible con el hogar que excluye cebolla", async ()=>{
      const D = await h.dosEquipos(nav, base); try{
        const ev = (p, f, x) => p.evaluate(([P, f, x])=>{ (0,eval)(P); return (0,eval)("(" + f + ")")(x); }, [PREP, String(f), x]);
        await ev(D.A.pag, ()=>{ __h14({al:["maní"], ex:["cebolla"]}); const a = __env14("qa14-s1", "Galletas QA14 de avena"); __rev14(a, ["maní"], ["excluye:cebolla"]); return true; });
        await h.espera(400); await h.sync(D.A.pag); await h.espera(400); await h.sync(D.B.pag); await h.espera(400);
        const enB = await ev(D.B.pag, ()=>!!alimento("qa14-s1"));
        // cambio SIMULTÁNEO: los dos vuelven a revisar antes de sincronizar
        await ev(D.A.pag, ()=>{ const a = alimento("qa14-s1"); __rev14(a, ["maní"], ["excluye:cebolla"]); a.etiquetaOk.fecha = "2027-01-04"; guardar("alimentos"); return true; });
        await ev(D.B.pag, ()=>{ const a = alimento("qa14-s1"); if(a) __rev14(a, ["maní"], []); return !!a; });
        for(let i=0; i<3; i++){ await h.espera(450); await h.sync(D.A.pag); await h.espera(450); await h.sync(D.B.pag); }
        const lee = p => ev(p, ()=>{ const a = alimento("qa14-s1"); return {c: a ? __c14("qa14-s1").v : null, r: a && a.etiquetaOk ? a.etiquetaOk.restricciones : null, hogar: (S.prefs.miembros||[]).map(m=>m.excluye)}; });
        const ra = await lee(D.A.pag), rb = await lee(D.B.pag); act.dos = {enB, ra, rb};
        return {ok: enB && ra.c==="no" && rb.c==="no", det: {enB, ra, rb}}; } finally{ await h.cierra(D.A, D.B); } });
    return {checks: cs, actual: act};
  }};
};
