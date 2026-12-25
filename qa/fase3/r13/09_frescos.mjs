// R12-08 (13.ª ronda, P2): CLASIFICACIÓN UNIFORME de un alimento ANOTADO A MANO y del MISMO alimento visto como producto
// FRESCO de la tienda. Antes había dos reglas: lo manual buscaba palabras de proceso al COMIENZO de cada palabra y lo de la
// tienda las buscaba DENTRO de cualquier palabra («plátano» contiene «lata» → envasado; «nectarín» contiene «néctar»), y la
// marca declarada contaba como etiqueta solo en lo manual. Esperado: para el mismo nombre, las dos rutas dicen lo mismo
// (simple o no simple) y, con alergia a maní en el hogar, el mismo veredicto de compatibilidad. Datos SINTÉTICOS.
export default h => {
  const {abre, chk, paso} = h;
  const PREP = String.raw`
  window.__h08 = () => { __adulto(); S.prefs.alergias = ["maní"]; S.prefs.estilo = ""; S.prefs.miembros = []; sincronizaHogar(); guardar("prefs"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); };
  // alimentos del catálogo de la tienda, por id fijo (nombres del catálogo: «Peras, crudo», «Plátanos, maduro o casi maduro, crudo»)
  const ID08 = {"Plátano":"fdc:1105314", "Pera":"fdc:169118", "Pollo":"fdc:2727569"};
  window.__cat08 = n => ID08[n] ? catPorId(ID08[n]) : null;
  // ruta MANUAL: alimento anotado a mano con ese nombre y categoría
  window.__man08 = (id, nombre, cat, extra) => { S.alimentos = S.alimentos.filter(x=>x.id!==id).concat(Object.assign({id, nombre, cat, kcal:60, prot:1, carb:14, gras:0, fib:2}, extra||{}));
    guardar("alimentos"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); const a = alimento(id);
    return {clase: typeof clasificaComposicion==="function" ? clasificaComposicion(a).clase : null, compatible: seguridadDe(a).estado==="compatible"}; };
  // ruta TIENDA: producto fresco (granel, sin código ni URL) enlazado al alimento del catálogo
  window.__sup08 = (catN, nombre, extra) => { const c = __cat08(catN); if(!c) return {sinCatalogo: catN};
    const x = Object.assign({tienda:"Feria", al:c.i, nombre, tam:1000, u:"g", precio:1290}, extra||{}); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
    const p = productoComoAlimento({nombre:c.n, cat:c.c}, x);
    return {clase: typeof clasificaComposicion==="function" ? clasificaComposicion(p).clase : null, envasado: p.envasado, compatible: seguridadDe(p).estado==="compatible"}; };
  `;
  // el catálogo de la tienda se carga a pedido (como en la app): se espera antes de cada caso
  const corre = (pag, f) => pag.evaluate(async ([P, f])=>{ (0,eval)(P); await new Promise(ok=>cargaCatalogo(ok)); return (0,eval)("(" + f + ")")(); }, [PREP, f]);
  // versiones sin clasificación explícita (b6b7aa2: antes de R12-02): se mide la CONDUCTA (veredicto con alergia a maní)
  const simple = r => !!r && !r.sinCatalogo && (r.clase==null ? r.compatible===true : r.clase==="simple");
  // «no simple» exige un resultado real: sin catálogo o sin dato NO cuenta como PASS
  const noSimple = r => !!r && !r.sinCatalogo && (r.clase==null ? r.compatible===false : r.clase!=="simple");
  return {
  async "FRE-R13"(nav, base){
    const {ctx, pag} = await abre(nav, base); const cs = [], act = {};
    const caso = (nombre, f, ok) => paso(cs, nombre, async ()=>{ const r = await corre(pag, f); (act.casos ||= {})[nombre.slice(0, 40)] = r; return {ok: ok(r), det: r}; });
    // ── negativas: el mismo alimento fresco, distinta clasificación según la ruta ──
    await caso("9.1 «Plátano» a mano y «Plátano granel kg» de la tienda: los dos SIMPLES y compatibles con alergia a maní (antes la tienda veía «lata» dentro de «plátano»)",
      `()=>{ __h08(); return {man: __man08("qa13-pl", "Plátano", "Frutas"), sup: __sup08("Plátano", "Plátano granel kg")}; }`,
      r=>simple(r.man) && simple(r.sup) && r.sup.envasado===false && r.man.compatible && r.sup.compatible);
    await caso("9.2 «Nectarín» anotado a mano (Frutas): SIMPLE («néctar» al comienzo de la palabra no es un proceso cuando la palabra misma es una fruta). La ruta tienda no aplica: el catálogo tiene «Nectarines, crudo» en Bebidas",
      `()=>{ __h08(); return {man: __man08("qa13-ne", "Nectarín", "Frutas"), man2: __man08("qa13-ne2", "Nectarina", "Frutas")}; }`,
      r=>simple(r.man) && simple(r.man2) && r.man.compatible);
    await caso("9.3 fresco de la tienda con MARCA declarada («Plátano», marca QA13): ya no es «solo el alimento» (igual que a mano con marca): no simple en ninguna ruta",
      `()=>{ __h08(); return {man: __man08("qa13-plm", "Plátano", "Frutas", {marca:"Marca QA13"}), sup: __sup08("Plátano", "Plátano", {marca:"Marca QA13"})}; }`,
      r=>noSimple(r.man) && noSimple(r.sup) && r.sup.envasado===true && !r.man.compatible && !r.sup.compatible);
    // ── controles: lo que ya estaba bien sigue bien ──
    await caso("9.4 control: «Pera» a mano y «Pera granel kg» de la tienda: simples y compatibles",
      `()=>{ __h08(); return {man: __man08("qa13-pe", "Pera", "Frutas"), sup: __sup08("Pera", "Pera granel kg")}; }`,
      r=>simple(r.man) && simple(r.sup) && r.man.compatible && r.sup.compatible);
    await caso("9.5 control: «Pan amasado» a mano (Cereales) no es simple (no se sabe qué lleva) → no compatible con alergia a maní",
      `()=>{ __h08(); return {man: __man08("qa13-pa", "Pan amasado", "Cereales")}; }`,
      r=>noSimple(r.man) && !r.man.compatible);
    await caso("9.6 control: palabras de proceso como PALABRA siguen contando en las dos rutas: «Plátano deshidratado», «Pera en conserva»",
      `()=>{ __h08(); return {man1: __man08("qa13-pd", "Plátano deshidratado", "Frutas"), sup1: __sup08("Plátano", "Plátano deshidratado"), man2: __man08("qa13-pc", "Pera en conserva", "Frutas"), sup2: __sup08("Pera", "Pera en conserva")}; }`,
      r=>[r.man1, r.sup1, r.man2, r.sup2].every(x=>noSimple(x) && x.compatible===false));
    await caso("9.7 control: proceso con PREFIJO DESCONOCIDO («Plátano extracongelado», «Pera hiperprocesada») no se da por simple en ninguna ruta",
      `()=>{ __h08(); return {man1: __man08("qa13-px", "Plátano extracongelado", "Frutas"), sup1: __sup08("Plátano", "Plátano extracongelado"), man2: __man08("qa13-ph", "Pera hiperprocesada", "Frutas"), sup2: __sup08("Pera", "Pera hiperprocesada")}; }`,
      r=>[r.man1, r.sup1, r.man2, r.sup2].every(x=>noSimple(x) && x.compatible===false));
    await caso("9.8 control: prefijo CONOCIDO pegado («Plátano precocido», «Pera semicongelada»): no simple en ninguna ruta",
      `()=>{ __h08(); return {man1: __man08("qa13-pp", "Plátano precocido", "Frutas"), sup1: __sup08("Plátano", "Plátano precocido"), man2: __man08("qa13-ps", "Pera semicongelada", "Frutas"), sup2: __sup08("Pera", "Pera semicongelada")}; }`,
      r=>[r.man1, r.sup1, r.man2, r.sup2].every(x=>noSimple(x) && x.compatible===false));
    await caso("9.9 control: carnes frescas de la tienda siguen necesitando etiqueta (R6-03: inyectados, con solución): «Pechuga de pollo granel kg» de la tienda no es simple",
      `()=>{ __h08(); const c = __cat08("Pollo"); if(!c) return {sinCatalogo:true}; return {c: c.n, sup: __sup08("Pollo", "Pechuga de pollo granel kg")}; }`,
      r=>!r.sinCatalogo && noSimple(r.sup) && r.sup.envasado===true);
    await ctx.close();
    return {checks: cs, actual: act};
  }};
};
