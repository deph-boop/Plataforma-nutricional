// R12-02 (13.ª ronda, P0): SEGURIDAD DE COMPOSICIÓN DESCONOCIDA. Clasificación explícita de cada alimento:
//   simple (identificado: fruta, verdura, corte de carne… sin nada más en el nombre, o de una tabla de composición)
//   preparación propia con ingredientes declarados · producto procesado · composición desconocida · composición contradictoria.
// Con restricciones en el hogar (alergias, dieta o exclusiones de CUALQUIER integrante), lo procesado, lo desconocido y lo
// contradictorio NO se dan por compatibles sin evidencia (revisión válida que cubra TODAS esas restricciones).
// Esperado simple: «no» = la receta no se usa con esas restricciones; «compatible» = sí. Datos SINTÉTICOS.
export default h => {
  const {abre, chk, paso, espera} = h;
  const PREP = String.raw`
  // hogar H1: titular con alergia a maní + integrante que excluye cebolla. H2: integrante vegano, sin alergias. H0: sin restricciones.
  window.__hogar13 = k => { __adulto(); S.prefs.alergias = k==="H1" ? ["maní"] : []; S.prefs.estilo = ""; S.prefs.disgustos = [];
    S.prefs.miembros = k==="H0" ? [] : [{id:"qa13-m", nombre:"Integrante QA13", edad:35, sexo:"M", peso:60, alergias:[], estilo: k==="H2" ? "vegana" : "", excluye: k==="H1" ? ["cebolla"] : []}];
    sincronizaHogar(); guardar("prefs"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); };
  window.__ali13 = (id, o) => { S.alimentos = S.alimentos.filter(x=>x.id!==id).concat(Object.assign({id, cat:"Otros", kcal:150, prot:8, carb:10, gras:5, fib:1}, o));
    __receta("qa13-r-"+id, "Plato QA13 " + id, [{alim:id, g:80}], "Almuerzo"); guardar("alimentos","recetas"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); return alimento(id); };
  window.__comp13 = id => { if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); const c = compatibilidad(receta("qa13-r-"+id)); return {v: c.estricta ? "no" : "compatible", motivos: c.motivosEstrictos}; };
  window.__clase13 = id => typeof clasificaComposicion==="function" ? clasificaComposicion(alimento(id)).clase : null;
  `;
  const corre = (pag, fn) => pag.evaluate(([P, f])=>{ (0,eval)(P); return (0,eval)("(" + f + ")")(); }, [PREP, String(fn)]);
  return {
  async "CMP-R13"(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = [], act = {};
    const caso = async (nombre, fn, f) => paso(cs, nombre, async ()=>{ const r = await corre(pag, fn); (act.casos ||= {})[nombre.slice(0, 50)] = r; return {ok: f(r), det: r}; });
    const DESC = /composici[oó]n desconocida/;
    // ── reproducciones del propietario (hogar H1: alergia a maní + integrante que excluye cebolla) ──
    for(const [id, nombre, cat] of [["pr","Pollo rebozado","Carnes"],["pi","Pollo inyectado","Carnes"],["pe","Pechuga reconstituida","Carnes"],["bc","Bocaditos crocantes","Cereales"]])
      await caso(`1.${id} «${nombre}» anotado a mano (${cat}), sin ingredientes: composición desconocida → no compatible en H1`,
        `()=>{ __hogar13("H1"); __ali13("qa13-${id}", {nombre:${JSON.stringify(nombre)}, cat:${JSON.stringify(cat)}}); return Object.assign(__comp13("qa13-${id}"), {clase: __clase13("qa13-${id}")}); }`,
        r=>r.v==="no" && r.motivos.some(m=>DESC.test(m)));
    await caso("1.prep preparación PROPIA (origen personal) sin lista de ingredientes: composición desconocida → no compatible en H1",
      `()=>{ __hogar13("H1"); __ali13("qa13-gu", {nombre:"Guiso de la casa", cat:"Verduras", origen:"personal"}); return Object.assign(__comp13("qa13-gu"), {clase: __clase13("qa13-gu")}); }`,
      r=>r.v==="no" && r.motivos.some(m=>DESC.test(m)));
    await caso("1.veg producto COMERCIAL (código de barras) sin composición, hogar VEGANO sin alergias: no compatible",
      `()=>{ __hogar13("H2"); __ali13("qa13-ga", {nombre:"Galletas de agua", cat:"Cereales", ref:"ean:7800000013001", gramosPorUnidad:200, unidadMedida:"g"}); return __comp13("qa13-ga"); }`,
      r=>r.v==="no");
    await caso("1.veg-tienda el mismo producto VISTO EN LA TIENDA (ruta de menú barato/tienda), hogar vegano: no compatible",
      `()=>{ __hogar13("H2"); const s = seguridadDe(productoComoAlimento({nombre:"Galletas de agua", cat:"Cereales"}, {tienda:"Jumbo", url:"https://qa13.invalid/p/galletas", ean:"7800000013001", nombre:"Galletas de agua 200 g", tam:200, u:"g", precio:990})); return {v: s.estado==="compatible" ? "compatible" : "no", s}; }`,
      r=>r.v==="no");
    await caso("1.contra composición CONTRADICTORIA (dos versiones sin confirmar), hogar vegano sin alergias: no compatible",
      `()=>{ __hogar13("H2"); __ali13("qa13-cf", {nombre:"Fideos", cat:"Cereales", ref:"fdc:qa13fideos", composicionConflicto:{estado:"pendiente", campos:["ingredientes"], valores:[{v:{ingredientes:"sémola de trigo"}},{v:{ingredientes:"sémola de trigo, sal"}}]}}); return Object.assign(__comp13("qa13-cf"), {clase: __clase13("qa13-cf")}); }`,
      r=>r.v==="no");
    await caso("1.miembro la restricción es SOLO del integrante (titular sin nada; integrante alérgico al maní): «Pollo rebozado» no compatible",
      `()=>{ __hogar13("H0"); S.prefs.miembros = [{id:"qa13-m2", nombre:"Integrante QA13 b", edad:40, sexo:"H", peso:80, alergias:["maní"], excluye:[]}]; sincronizaHogar(); guardar("prefs");
        __ali13("qa13-pr", {nombre:"Pollo rebozado", cat:"Carnes"}); return __comp13("qa13-pr"); }`,
      r=>r.v==="no");
    await caso("1.rev revisión que cubre solo la ALERGIA (maní) y un integrante VEGANO: la dieta sigue sin evidencia → el envasado no es compatible",
      `()=>{ __hogar13("H1"); S.prefs.miembros[0].estilo = "vegana"; sincronizaHogar(); guardar("prefs"); const a = __ali13("qa13-ga", {nombre:"Galletas de agua", cat:"Cereales", ref:"ean:7800000013001", gramosPorUnidad:200, unidadMedida:"g"});
        a.etiquetaOk = revisionEtiqueta(a, ["maní"]); guardar("alimentos"); return __comp13("qa13-ga"); }`,
      r=>r.v==="no");
    await caso("1.rev-desc revisión que cubre solo la alergia (maní) de «Pollo rebozado» (composición desconocida) en H1: la exclusión del integrante (cebolla) sigue sin evidencia → no compatible",
      `()=>{ __hogar13("H1"); const a = __ali13("qa13-pr", {nombre:"Pollo rebozado", cat:"Carnes"}); a.etiquetaOk = revisionEtiqueta(a, ["maní"]); guardar("alimentos"); return __comp13("qa13-pr"); }`,
      r=>r.v==="no" && r.motivos.some(m=>DESC.test(m)));
    /* 14.ª ronda (R13-AUD A.2, D13-01 resuelta con la regla ESTRICTA): antes este control esperaba «compatible» con una revisión
       que cubría SOLO la alergia (el excluido se miraba por nombre). Ahora un excluido «nunca» exige que la revisión lo cubra:
       el mismo caso pasa a ser negativo y se agrega su control positivo (revisión que cubre alergia y excluido). */
    await caso("2.excl (D13-01 estricta, 14.ª ronda): envasado IDENTIFICADO revisado SOLO para la alergia, en H1 con un excluido (cebolla): NO compatible (nombre y marca no prueban que no tenga cebolla)",
      `()=>{ __hogar13("H1"); const a = __ali13("qa13-ga", {nombre:"Galletas de agua", cat:"Cereales", ref:"ean:7800000013001", gramosPorUnidad:200, unidadMedida:"g"});
        a.etiquetaOk = revisionEtiqueta(a, ["maní"]); guardar("alimentos"); return __comp13("qa13-ga"); }`,
      r=>r.v==="no");
    await caso("2.excl-ok control (14.ª ronda): el mismo envasado revisado para la alergia Y el excluido (cebolla): compatible en H1",
      `()=>{ __hogar13("H1"); const a = __ali13("qa13-ga3", {nombre:"Galletas de agua", cat:"Cereales", ref:"ean:7800000013003", gramosPorUnidad:200, unidadMedida:"g"});
        a.etiquetaOk = revisionEtiqueta(a, ["maní"], otrasRestriccionesHogar()); guardar("alimentos"); return __comp13("qa13-ga3"); }`,
      r=>r.v==="compatible");
    await caso("2.excl-no control: el mismo envasado con «cebolla» en sus ingredientes publicados: no compatible en H1",
      `()=>{ __hogar13("H1"); const a = __ali13("qa13-ga2", {nombre:"Galletas de agua", cat:"Cereales", ref:"ean:7800000013002", ingredientes:["harina de trigo","cebolla en polvo"], gramosPorUnidad:200, unidadMedida:"g"});
        a.etiquetaOk = revisionEtiqueta(a, ["maní"]); guardar("alimentos"); return __comp13("qa13-ga2"); }`,
      r=>r.v==="no");
    // ── controles positivos ──
    for(const [id, nombre, cat] of [["pl","Plátanos","Frutas"],["pe2","Pera","Frutas"],["to","Tomate","Verduras"],["le","Lechuga escarola","Verduras"],["pp","Pechuga de pollo","Carnes"],["hu","Huevos","Huevos"]])
      await caso(`2.${id} control: «${nombre}» simple anotado a mano: compatible en H1 (clase simple)`,
        `()=>{ __hogar13("H1"); __ali13("qa13-${id}", {nombre:${JSON.stringify(nombre)}, cat:${JSON.stringify(cat)}}); return Object.assign(__comp13("qa13-${id}"), {clase: __clase13("qa13-${id}")}); }`,
        r=>r.v==="compatible" && r.clase==="simple");
    await caso("2.prep control: preparación propia CON ingredientes declarados (lechuga, tomate, limón): compatible en H1 y en H2",
      `()=>{ const r = {}; for(const k of ["H1","H2"]){ __hogar13(k); __ali13("qa13-en", {nombre:"Ensalada de la casa", cat:"Verduras", origen:"personal", ingredientes:["lechuga","tomate","limón"]}); r[k] = __comp13("qa13-en").v; } r.clase = __clase13("qa13-en"); return r; }`,
      r=>r.H1==="compatible" && r.H2==="compatible" && r.clase==="preparacion");
    await caso("2.prep-no la misma preparación declarada con CEBOLLA: no compatible en H1 (exclusión del integrante)",
      `()=>{ __hogar13("H1"); __ali13("qa13-en2", {nombre:"Ensalada de la casa", cat:"Verduras", origen:"personal", ingredientes:["lechuga","cebolla"]}); return __comp13("qa13-en2"); }`,
      r=>r.v==="no");
    await caso("2.tabla control: alimento de tabla de composición (fdc:) «Arroz blanco»: compatible en H1",
      `()=>{ __hogar13("H1"); __ali13("qa13-ar", {nombre:"Arroz blanco", cat:"Cereales", ref:"fdc:qa13arroz"}); return Object.assign(__comp13("qa13-ar"), {clase: __clase13("qa13-ar")}); }`,
      r=>r.v==="compatible");
    await caso("2.h0 control: SIN restricciones en el hogar, «Pollo rebozado» se puede usar (no hay nada que proteger; sigue clasificado como desconocido)",
      `()=>{ __hogar13("H0"); __ali13("qa13-pr", {nombre:"Pollo rebozado", cat:"Carnes"}); return Object.assign(__comp13("qa13-pr"), {clase: __clase13("qa13-pr")}); }`,
      r=>r.v==="compatible" && r.clase==="desconocida");
    // revisión por la VÍA REAL (botón del alimento → ventana → «Sí, lo revisé»), que cubre TODAS las restricciones del hogar
    for(const [k, id, o] of [["H1","qa13-ga",{nombre:"Galletas de agua", cat:"Cereales", ref:"ean:7800000013001", gramosPorUnidad:200, unidadMedida:"g"}],
                             ["H2","qa13-ga",{nombre:"Galletas de agua", cat:"Cereales", ref:"ean:7800000013001", gramosPorUnidad:200, unidadMedida:"g"}],
                             ["H1","qa13-pr",{nombre:"Pollo rebozado", cat:"Carnes"}]])
      await paso(cs, `2.rev-${k}-${id} control: revisión por la ventana real de «${o.nombre}» en ${k}: después es compatible; antes no`, async ()=>{
        const antes = await corre(pag, `()=>{ __hogar13(${JSON.stringify(k)}); __ali13(${JSON.stringify(id)}, ${JSON.stringify(o)}); ALIM_ABIERTO = ${JSON.stringify(id)}; ir("alimentos"); render(); return __comp13(${JSON.stringify(id)}).v; }`);
        const boton = await pag.$(`[data-etiqueta-ok="${id}"]`); if(!boton) return {ok:false, det:{antes, error:"no aparece el botón de revisión en la ficha del alimento"}};
        await boton.click(); await espera(pag, "#re-si"); await pag.click("#re-si"); await pag.waitForTimeout(150);
        const despues = await pag.evaluate(([id])=>{ if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); const c = compatibilidad(receta("qa13-r-"+id)); const a = alimento(id);
          return {v: c.estricta ? "no" : "compatible", motivos: c.motivosEstrictos, rev: a.etiquetaOk ? {alergias: a.etiquetaOk.alergias, restricciones: a.etiquetaOk.restricciones || null} : null}; }, [id]);
        return {ok: antes==="no" && despues.v==="compatible", det:{antes, despues}}; });
    // la ruta del planificador: con H1 la receta de «Pollo rebozado» no entra al plan
    await caso("3.plan el planificador con H1 no usa la receta de «Pollo rebozado» (única de almuerzo junto a una simple)",
      `()=>{ __hogar13("H1"); S.prefs.franjas = ["Almuerzo"]; __ali13("qa13-pr", {nombre:"Pollo rebozado", cat:"Carnes"}); __ali13("qa13-pp", {nombre:"Pechuga de pollo", cat:"Carnes"});
        S.recetas = S.recetas.filter(r=>/^qa13-r-qa13-p[rp]$/.test(r.id) || !(r.franja||[]).includes("Almuerzo")); S.plan = {}; guardar("recetas","plan");
        const x = planificaSemana("equilibrado"); const usadas = Object.values(x.plan||{}).map(s=>s && s.rec).filter(Boolean); return {usadas: [...new Set(usadas)]}; }`,
      r=>!r.usadas.includes("qa13-r-qa13-pr"));
    if(errores.length) cs.push(chk("sin errores de página", false, errores.slice(0, 3)));
    await ctx.close();
    return {checks: cs, actual: act};
  }};
};
