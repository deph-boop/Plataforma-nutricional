// 14.ª ronda · AUDITORÍA INTERNA (sin ChatGPT disponible): casos ADVERSOS contra las reglas nuevas de la propia ronda 14
// (palabras neutras, alimento simple, lista de ingredientes, variedad). Esperado por la regla del propietario («alergias y
// exclusiones son restricciones obligatorias»: lo que no se puede asegurar NO se ofrece), nunca por el código probado.
// Cada caso adverso tiene su control positivo, para que la prueba no pase rechazándolo todo. Datos SINTÉTICOS.
export default h => {
  const {abre, paso, cierra} = h;
  const PREP = String.raw`
  window.__h14 = (o = {}) => { __adulto(); S.prefs.alergias = o.al || []; S.prefs.estilo = ""; S.prefs.disgustos = o.disg || [];
    S.prefs.miembros = o.solo ? [] : [{id:"qa14-m", nombre:"Integrante QA14", edad:35, sexo:"M", peso:60, alergias: o.alM || [], estilo: o.est || "", excluye: o.ex || []}];
    sincronizaHogar(); guardar("prefs"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); };
  window.__a14 = (id, o) => { S.alimentos = S.alimentos.filter(x=>x.id!==id).concat(Object.assign({id, cat:"Otros", kcal:150, prot:8, carb:10, gras:5, fib:1}, o));
    __receta("qa14-r-"+id, "Plato QA14 " + id.replace(/\D/g, ""), [{alim:id, g:80}], "Almuerzo"); guardar("alimentos","recetas"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); return alimento(id); };
  window.__c14 = id => { if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); const c = compatibilidad(receta("qa14-r-"+id)); return {v: c.estricta ? "no" : "compatible", motivos: c.motivosEstrictos}; };
  window.__cl14 = id => typeof clasificaComposicion==="function" ? clasificaComposicion(alimento(id)).clase : null;
  `;
  const corre = (pag, fn) => pag.evaluate(([P, f])=>{ (0,eval)(P); return (0,eval)("(" + f + ")")(); }, [PREP, String(fn)]);
  return {
  async "AUD-R14"(nav, base){
    const E = await abre(nav, base); const {pag} = E; const cs = [], act = {};
    const caso = async (nombre, fn, f) => paso(cs, nombre, async ()=>{ const r = await corre(pag, fn); (act.casos ||= {})[nombre.slice(0, 40)] = r; return {ok: !!f(r), det: r}; });
    // uno: un alimento anotado a mano, con alergias/exclusiones dadas → {v, clase}
    const uno = (id, alim, hog) => `()=>{ __h14(${JSON.stringify(hog)}); __a14(${JSON.stringify(id)}, ${JSON.stringify(alim)}); return Object.assign(__c14(${JSON.stringify(id)}), {clase: __cl14(${JSON.stringify(id)})}); }`;
    const no = r => r.v==="no", si = r => r.v==="compatible";
    try{
    // ── 1. el alérgeno PARTIDO en trozos de 1–2 letras (que la regla nueva toma por neutros) ──
    await caso("AUD.1 «Pollo ma ni» a mano (Carnes), alergia maní: los trozos «ma» y «ni» no son palabras neutras → NO compatible",
      uno("qa14-x1", {nombre:"Pollo ma ni", cat:"Carnes"}, {al:["maní"], solo:true}), no);
    await caso("AUD.2 carácter INVISIBLE dentro del alérgeno («Pollo ma\\u200bní», espacio de ancho cero): NO compatible con maní",
      uno("qa14-x2", {nombre:"Pollo ma\u200bní", cat:"Carnes"}, {al:["maní"], solo:true}), no);
    await caso("AUD.3 letra de OTRO alfabeto que se ve igual («Pollo mаní» con «а» cirílica): NO compatible con maní",
      uno("qa14-x3", {nombre:"Pollo m\u0430ní", cat:"Carnes"}, {al:["maní"], solo:true}), no);
    await caso("AUD.1b variante: alérgeno partido en TRES trozos («Pollo so y a» = soya), alergia soya → NO compatible",
      uno("qa14-x1b", {nombre:"Pollo so y a", cat:"Carnes"}, {al:["soya"], solo:true}), no);
    await caso("AUD.4 control: tallas y grados de verdad («Huevo blanco XL», «Huevo AA») siguen siendo simples y compatibles con maní",
      `()=>{ __h14({al:["maní"], solo:true}); __a14("qa14-x4", {nombre:"Huevo blanco XL", cat:"Huevos"}); __a14("qa14-x4b", {nombre:"Huevo AA", cat:"Huevos"});
        return {a: __c14("qa14-x4").v, b: __c14("qa14-x4b").v, ca: __cl14("qa14-x4"), cb: __cl14("qa14-x4b")}; }`,
      r=>r.a==="compatible" && r.b==="compatible" && r.ca==="simple" && r.cb==="simple");
    // ── 2. la VARIEDAD de una fruta/verdura/legumbre (no se revisaba ni se buscaba el alérgeno en ella) ──
    await caso("AUD.5 «Palta», variedad «rellena con atún» (Verduras), alergia pescado → NO compatible",
      uno("qa14-x5", {nombre:"Palta", variedad:"rellena con atún", cat:"Verduras"}, {al:["pescado"], solo:true}), no);
    await caso("AUD.6 «Palta», variedad «con camarón» (Verduras), alergia crustáceos → NO compatible",
      uno("qa14-x6", {nombre:"Palta", variedad:"con camarón", cat:"Verduras"}, {al:["crustáceos"], solo:true}), no);
    await caso("AUD.7 «Tomate», variedad «con cebolla» (Verduras), el integrante NO come cebolla → NO compatible",
      uno("qa14-x7", {nombre:"Tomate", variedad:"con cebolla", cat:"Verduras"}, {ex:["cebolla"]}), no);
    await caso("AUD.8 control: variedad de verdad («Palta Hass», «Manzana Fuji») sigue siendo simple y compatible con pescado y maní",
      `()=>{ __h14({al:["pescado","maní"], solo:true}); __a14("qa14-x8", {nombre:"Palta", variedad:"Hass", cat:"Verduras"}); __a14("qa14-x8b", {nombre:"Manzana", variedad:"Fuji", cat:"Frutas"});
        return {a: __c14("qa14-x8").v, b: __c14("qa14-x8b").v}; }`, r=>r.a==="compatible" && r.b==="compatible");
    // ── 3. lista de ingredientes con un ingrediente COMPUESTO que puede esconder un alérgeno («salsa», «masa», «relleno») ──
    await caso("AUD.9 preparación propia «pollo, salsa» (sin decir qué salsa), alergia maní → NO compatible (la salsa puede tener maní)",
      uno("qa14-x9", {nombre:"Pollo QA14 casero", origen:"personal", cat:"Otros", ingredientes:"pollo, salsa"}, {al:["maní"], solo:true}), no);
    await caso("AUD.10 preparación propia «masa, relleno», alergia leche → NO compatible",
      uno("qa14-x10", {nombre:"Empanada QA14 casera", origen:"personal", cat:"Otros", ingredientes:"masa, relleno"}, {al:["leche"], solo:true}), no);
    /* auditoría 9 (R20-AUD-01/05): una mezcla nombrada SIN su lista no es una composición confirmada; el control da la lista de la mezcla para seguir probando lo mismo (ver qa/fase3/regresion_r14/auditoria_9/CAMBIOS_PRUEBAS_HISTORICAS.md) */
    await caso("AUD.11 control: preparación propia que nombra la salsa («pollo, salsa de tomate (tomate, sal), cebolla») → compatible con maní",
      uno("qa14-x11", {nombre:"Pollo QA14 con tomate", origen:"personal", cat:"Otros", ingredientes:"pollo, salsa de tomate (tomate, sal), cebolla"}, {al:["maní"], solo:true}), si);
    // ── 4. procesado con lista de ingredientes PUBLICADA (vale para exclusiones) escrita en INGLÉS ──
    await caso("AUD.12 envasado con lista publicada en inglés («water, salt, onion powder»), el integrante NO come cebolla → NO compatible",
      uno("qa14-x12", {nombre:"Caldo QA14 en polvo", ref:"ean:7800000012", marca:"Marca QA14", cat:"Abarrotes", ingredientes:"water, salt, onion powder"}, {ex:["cebolla"]}), no);
    await caso("AUD.13 control: lista publicada en español sin el excluido («agua, sal, ajo») sigue siendo evidencia para la exclusión de cebolla",
      uno("qa14-x13", {nombre:"Caldo QA14 de ajo", ref:"ean:7800000013", marca:"Marca QA14", cat:"Abarrotes", ingredientes:"agua, sal, ajo"}, {ex:["cebolla"]}), si);
    // ── 5. una ALTERNATIVA (menú por tienda) que no pasa la revisión de la semana se distingue de una válida ──
    const ALT = `(pc)=>{ __h14({solo:true}); S.prefs.miembros = [{id:"qa14-n", nombre:"Niña QA14", edad:10, sexo:"F", peso:32, alergias:[], estilo:"", excluye:[]}]; sincronizaHogar(); guardar("prefs");
        __a14("qa14-x14", {nombre:"Arroz", cat:"Cereales"}); const plan = {}; (S.prefs.franjas||[]).forEach(f=>DIAS.forEach((_, d)=>{ plan[d+"|"+f] = {rec:"qa14-r-qa14-x14", porciones: porcionesHogar()}; }));
        plan["0|" + (S.prefs.franjas||[])[0]].porciones = pc; const e = estadoAlternativa({}, 10000, 0, plan), div = document.createElement("div"); div.innerHTML = pastillaAlternativa(e);
        const sp = div.querySelector("[data-estado-alt]"); return {estado: e.estado, aprobado: e.aprobado, texto: sp.textContent, mal: sp.classList.contains("mal")}; }`;
    await caso("AUD.14 alternativa con porciones ILEGIBLES («abc») en un hogar con una niña: su pastilla dice que no pasó la revisión (no «Plan no confirmado» como una válida)",
      `()=>(${ALT})("abc")`, r=>r.aprobado===false && r.mal && /revisi/i.test(r.texto));
    await caso("AUD.15 control: la misma alternativa con porciones válidas no se marca como «no pasó su revisión»",
      `()=>(${ALT})(porcionesHogar())`, r=>!/revisi/i.test(r.texto) && r.estado!=="no_valido");
    } finally { await cierra(E); }
    return {checks: cs, actual: act};
  }};
};
