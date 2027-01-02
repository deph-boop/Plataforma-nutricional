// AUDITORÍA 7 · BLOQUES B y C (R19-AUD-08, R19-AUD-09, R19-AUD-10). Datos SINTÉTICOS (y la tabla pública de composición).
// Lo esperado sale de la REGLA del propietario, escrito a mano:
//  · B: un producto FORMULADO, con otro ingrediente o un plato no es un alimento simple: con alergias en el hogar no se da por
//    seguro sin revisar su composición. La MUESTRA independiente (120 entradas de la tabla, elegidas con una semilla fija y
//    clasificadas A MANO leyendo su nombre original: S = simple, E = elaborado, D = dudoso) no se calculó con el algoritmo.
//    Exigencia: ningún E ni D queda como simple (la dirección peligrosa); los S marcados como elaborados se informan (exceso de
//    protección) sin cambiar la regla para «aprobar».
//  · C: una revisión de etiqueta vale solo para la composición, el producto, la VARIEDAD y la PRESENTACIÓN revisados. Una
//    presentación de hoy desconocida, ilegible o borrada, o una variedad publicada nueva, no la demuestran.
export default h => {
  const {abre, paso, cierra} = h;
  const PREP = String.raw`
  window.__h7b = (o = {}) => { __adulto(); S.prefs.alergias = o.al || []; S.prefs.estilo = ""; S.prefs.disgustos = o.dis || []; S.prefs.miembros = [];
    sincronizaHogar(); guardar("prefs"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); };
  window.__cat7 = async (ref, hog) => { await new Promise(ok=>cargaCatalogo(()=>ok())); const x = catPorId(ref); if(!x) return {estado:"sin catálogo", motivos:[]};
    __h7b(hog); S.alimentos = S.alimentos.filter(a=>a.ref!==ref); const id = desdeCatalogo(x); __receta("qa7b-rc", "Plato QA7B catálogo", [{alim:id, g:80}], "Almuerzo");
    if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); const c = compatibilidad(receta("qa7b-rc")); return {estado: c.estado, motivos: c.motivosEstrictos.slice()}; };
  window.__rutas7b = (a, x) => { if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); const it = {nombre: a.nombre, cat: a.cat};
    const c = compatibilidad({ing:[{alim:a.id, g:80}], pasos:[]});
    return {directo: !c.estricta, tarjeta: restriccionProductoMenu(it, x)===null, filtro: productoSeguro(a, x),
      compra: precioProductoSeguro(Object.assign({tienda:"Jumbo", alim:a.id, ean: x.ean || null, url: x.url || "", nombreProducto: x.nombre, marca: x.marca || "", tipo:"ref", unidad:"un", cant:1, precio:1990}, fichaPrecio(x)), a),
      ficha: !!productoComoAlimento(it, x).etiquetaOk, sustituto: sustitutos("qa7b-base", 100).some(o=>o.b.id===a.id)}; };
  window.__prod7b = (id, o) => { S.alimentos = S.alimentos.filter(z=>z.id!==id && z.id!=="qa7b-base").concat([{id:"qa7b-base", nombre:"Avena QA7B", cat:"Abarrotes", kcal:380, prot:13, carb:60, gras:7, fib:10},
      Object.assign({id, nombre:"Galletas QA7B de avena", marca:"Marca QA7B", cat:"Abarrotes", envase:{cant:500, u:"g"}, ingredientes:"avena, azúcar, harina de trigo", kcal:450, prot:7, carb:70, gras:15, fib:3}, o)]);
    guardar("alimentos"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); return alimento(id); };
  `;
  const corre = (pag, fn) => pag.evaluate(async ([P, f])=>{ (0,eval)(P); return await (0,eval)("(" + f + ")")(); }, [PREP, String(fn)]);
  const J = JSON.stringify, RUTAS = ["directo","tarjeta","filtro","compra","ficha","sustituto"];
  const enTodas = (r, v) => !!r && typeof r==="object" && Object.keys(r).length===RUTAS.length && RUTAS.every(k=>r[k]===v);
  const noCompatible = r => !!r && typeof r.estado==="string" && r.estado!=="compatible" && Array.isArray(r.motivos) && r.motivos.length > 0;
  const compatible = r => !!r && r.estado==="compatible" && Array.isArray(r.motivos) && r.motivos.length===0;
  // muestra independiente: semilla 20261228 (generador lineal congruente), 120 entradas fdc:/inta:; etiqueta A MANO por su nombre original
  const MUESTRA = "fdc:2710815=S fdc:2515378=S fdc:173421=S fdc:2758984=E inta:pan-marraqueta-pan-batido-o-frances=E fdc:173138=E fdc:174786=E fdc:169063=E fdc:168795=E fdc:169666=E fdc:168818=E fdc:167564=E fdc:167576=E fdc:168830=E fdc:168857=E fdc:171558=E fdc:174569=E fdc:168109=E fdc:173574=E fdc:173586=E fdc:172519=S fdc:167919=E fdc:169156=E fdc:168277=E fdc:168379=S fdc:168225=S fdc:169179=D fdc:167857=S fdc:172544=S fdc:174391=S fdc:172629=S fdc:172639=S fdc:172834=S fdc:174591=E fdc:171525=D fdc:173631=S fdc:173618=S fdc:171125=E fdc:175286=S fdc:173388=S fdc:171238=S fdc:171230=S fdc:172147=S fdc:168724=S fdc:171774=S fdc:169539=S fdc:174039=S fdc:174032=S fdc:174747=S fdc:171758=S fdc:169472=S fdc:169535=S fdc:169533=S fdc:168708=S fdc:169494=S fdc:171680=E fdc:173903=E fdc:171676=E fdc:174979=E fdc:172748=E fdc:174953=E fdc:174973=E fdc:175079=E fdc:175022=E fdc:167938=E fdc:172693=E fdc:174089=E fdc:168126=E fdc:172827=E fdc:175021=E fdc:167535=E fdc:169923=S fdc:173038=S fdc:171689=S fdc:167777=S fdc:170164=S fdc:169427=E fdc:170558=S fdc:172431=S fdc:172452=S fdc:169886=E fdc:173729=E fdc:175238=S fdc:174291=S fdc:171289=E fdc:170863=E fdc:168098=S fdc:171290=E fdc:173453=E fdc:169574=E fdc:173190=S fdc:173235=E fdc:171902=E fdc:173197=E fdc:171900=E fdc:173666=E fdc:173668=E fdc:174240=S fdc:167603=S fdc:170407=S fdc:169242=S fdc:170032=S fdc:170111=S fdc:169953=S fdc:168502=S fdc:170138=S fdc:169085=S fdc:170535=S fdc:168433=S fdc:170303=E fdc:170374=E fdc:170740=E fdc:170770=E fdc:170774=E fdc:171350=E fdc:171388=E fdc:172323=E fdc:173509=E fdc:173518=E fdc:327046=S";
  return {
  async "AUD7BC-R19"(nav, base){
    const E = await abre(nav, base); const {pag} = E; const cs = [];
    const caso = async (nombre, fn, f) => paso(cs, nombre, async ()=>{ const r = await corre(pag, fn); return {ok: !!f(r), det: r}; });
    try{
    // ── R19-AUD-08 · las cuatro entradas nombradas por la auditoría ──
    await caso("AUD7.B1 alergia maní: frutos secos FORMULADOS a base de trigo (fdc:169411, fdc:170180), maíz «estilo crema» (fdc:169215) y succotash con choclo cremoso (fdc:168478) NO se dan por seguros (composición por revisar). Controles: pechuga de pollo cocida (fdc:171140) y kiwi crudo (fdc:327046) compatibles",
      `async ()=>({f1: await __cat7("fdc:169411", {al:["maní"]}), f2: await __cat7("fdc:170180", {al:["maní"]}), mc: await __cat7("fdc:169215", {al:["maní"]}), su: await __cat7("fdc:168478", {al:["maní"]}),
        cp: await __cat7("fdc:171140", {al:["maní"]}), ck: await __cat7("fdc:327046", {al:["maní"]})})`,
      r=>!!r && Object.keys(r).length===6 && ["f1","f2","mc","su"].every(k=>noCompatible(r[k])) && compatible(r.cp) && compatible(r.ck));
    await caso("AUD7.B2 alergia leche: el «Eggnog» (fdc:171258, el nombre en castellano no dice leche) y el queso americano (fdc:170863) no se dan por seguros; el maíz estilo crema NO se marca «contiene leche» (no la declara: queda por revisar). Control: sin restricciones, el eggnog es compatible",
      `async ()=>({eg: await __cat7("fdc:171258", {al:["leche"]}), qa: await __cat7("fdc:170863", {al:["leche"]}), mc: await __cat7("fdc:169215", {al:["leche"]}), libre: await __cat7("fdc:171258", {})})`,
      r=>!!r && noCompatible(r.eg) && noCompatible(r.qa) && noCompatible(r.mc) && !r.mc.motivos.some(m=>/^contiene leche/.test(m)) && compatible(r.libre));
    await caso("AUD7.B3 MUESTRA independiente de 120 entradas de la tabla clasificadas a mano: ninguna elaborada (E) ni dudosa (D) queda como simple; se informa el exceso de protección (S marcadas como elaboradas)",
      `async ()=>{ await new Promise(ok=>cargaCatalogo(()=>ok())); const m = ${J(MUESTRA)}.split(" ").map(z=>z.split("="));
        const r = {total: m.length, faltan: [], peligro: [], exceso: [], ok: 0};
        m.forEach(([ref, lab])=>{ const x = catPorId(ref); if(!x){ r.faltan.push(ref); return; }
          const a = {nombre: x.n, nombreOriginal: x.o, variedad: [x.b, x.q].filter(Boolean).join(" · "), subcategoria: x.sc, cat: x.c, ref};
          const app = compuestoTabla(a) ? "E" : "S"; if(lab!=="S" && app==="S") r.peligro.push(ref); else if(lab==="S" && app==="E") r.exceso.push(ref); else r.ok++; });
        return r; }`,
      r=>!!r && r.total===120 && r.faltan.length===0 && r.peligro.length===0 && r.ok + r.exceso.length===120);
    // ── R19-AUD-09 · variedad publicada con el mismo código ──
    await caso("AUD7.C1 producto revisado (500 g, código X); la tienda publica HOY la variedad «con maní» (o el sabor «maní tostado») con el MISMO código: la revisión anterior no vale y no se ofrece en las 6 rutas (también las del registro: recetas y sustituciones). Controles: sin variedad publicada, o con la variedad «de avena» (ya revisada), se ofrece en las 6",
      `()=>{ __h7b({al:["maní"]}); const ean = "7800000007901"; const a = __prod7b("qa7b-c1", {ref:"ean:"+ean}); a.etiquetaOk = revisionEtiqueta(a, ["maní"], []); guardar("alimentos");
        const x = {nombre: a.nombre, ean, marca: "Marca QA7B", tam: 500, u: "g"};
        /* lo que la tienda publica HOY queda también en los datos de la tienda (SW): así lo ven las rutas que usan el registro
           (recetas y sustituciones), no solo las de la tienda */
        const conTienda = pub => { const prev = SW; SW = {items: [Object.assign({tienda:"Jumbo", url:"https://qa7b.invalid/p"}, pub)]}; try{ return __rutas7b(a, pub); } finally { SW = prev; if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); } };
        return {sinVar: conTienda(x), conMani: conTienda(Object.assign({variedad:"con maní"}, x)), avena: conTienda(Object.assign({variedad:"de avena"}, x)),
          sabor: conTienda(Object.assign({sabor:"maní tostado"}, x))}; }`,
      r=>!!r && enTodas(r.sinVar, true) && enTodas(r.conMani, false) && enTodas(r.avena, true) && enTodas(r.sabor, false));
    await caso("AUD7.C1b la variedad publicada queda en el registro del precio (fichaPrecio) y se evalúa SIN conexión: un precio guardado «con maní» no se ofrece; control: el mismo precio sin variedad sí",
      `()=>{ __h7b({al:["maní"]}); const ean = "7800000007902"; const a = __prod7b("qa7b-c1b", {ref:"ean:"+ean}); a.etiquetaOk = revisionEtiqueta(a, ["maní"], []); guardar("alimentos");
        const p = o => Object.assign({tienda:"Jumbo", alim:a.id, ean, tipo:"ref", unidad:"un", cant:1, precio:1990}, fichaPrecio(Object.assign({nombre: a.nombre, ean, marca:"Marca QA7B", tam:500, u:"g"}, o)));
        const pm = p({variedad:"con maní"}); return {guarda: pm.variedad || null, conMani: precioProductoSeguro(pm, a), sinVar: precioProductoSeguro(p({}), a)}; }`,
      r=>!!r && r.guarda==="con maní" && r.conMani===false && r.sinVar===true);
    // ── R19-AUD-10 · presentación de hoy inválida, desconocida, modificada o ilegible ──
    await caso("AUD7.C2 revisión de 500 g: si la presentación de HOY es ilegible («abc»), de unidad desconocida («lb»), cero, borrada o distinta (1.000 g), la revisión NO vale (con motivo). Control: sigue en 500 g → vale",
      `()=>{ __h7b({al:["maní"]}); const a = __prod7b("qa7b-c2", {ref:"ean:7800000007903"}); a.etiquetaOk = revisionEtiqueta(a, ["maní"], []); guardar("alimentos");
        const prueba = env => { const b = JSON.parse(JSON.stringify(a)); if(env===undefined) delete b.envase; else b.envase = env; return evidenciaRevision(b); };
        return {igual: prueba({cant:500, u:"g"}), ilegible: prueba({cant:"abc", u:"g"}), unidad: prueba({cant:500, u:"lb"}), borrada: prueba(undefined), otra: prueba({cant:1000, u:"g"}), cero: prueba({cant:0, u:"g"})}; }`,
      r=>!!r && r.igual.valida===true && ["ilegible","unidad","borrada","otra","cero"].every(k=>r[k] && r[k].valida===false && typeof r[k].motivo==="string" && r[k].motivo.length > 0));
    await caso("AUD7.C2b la tienda publica un envase ILEGIBLE («abc», 0 o negativo) del producto revisado de 500 g: no demuestra que sea el revisado: no se ofrece en las 4 rutas de la TIENDA (tarjeta, filtro, opción de compra, ficha). Las 2 rutas del REGISTRO (recetas y sustituciones) siguen con la revisión, porque el registro sigue en 500 g y un dato ilegible no es evidencia de cambio. Control: publica 500 g → se ofrece en las 6",
      `()=>{ __h7b({al:["maní"]}); const ean = "7800000007904"; const a = __prod7b("qa7b-c2b", {ref:"ean:"+ean}); a.etiquetaOk = revisionEtiqueta(a, ["maní"], []); guardar("alimentos");
        const x = o => Object.assign({nombre: a.nombre, ean, marca: "Marca QA7B"}, o);
        return {ok500: __rutas7b(a, x({tam:500, u:"g"})), abc: __rutas7b(a, x({tam:"abc", u:"g"})), cero: __rutas7b(a, x({tam:0, u:"g"})), neg: __rutas7b(a, x({tam:-500, u:"g"}))}; }`,
      r=>{ const tienda = x => !!x && Object.keys(x).length===6 && ["tarjeta","filtro","compra","ficha"].every(k=>x[k]===false) && x.directo===true && x.sustituto===true;
        return !!r && enTodas(r.ok500, true) && tienda(r.abc) && tienda(r.cero) && tienda(r.neg); });
    await caso("AUD7.C2c cambios por otras vías (edición, respaldo importado o restaurado, y sincronización en LOS DOS órdenes) de cantidad, unidad, variedad, marca, ingredientes, alérgenos, trazas y código: la revisión antigua no vale en ninguno. Control: el registro sin cambios la conserva",
      `()=>{ __h7b({al:["maní"]}); const a = __prod7b("qa7b-c2c", {ref:"ean:7800000007905"}); a.etiquetaOk = revisionEtiqueta(a, ["maní"], []); guardar("alimentos");
        const base = JSON.parse(JSON.stringify(a)); const cambios = {cant:{envase:{cant:450, u:"g"}}, unidad:{envase:{cant:500, u:"ml"}}, variedad:{variedad:"con maní"}, marca:{marca:"Otra marca QA7B"},
          ingredientes:{ingredientes:"avena, azúcar, maní"}, alergenos:{alergenos:"maní"}, trazas:{trazas:"maní"}, codigo:{ref:"ean:7800000007999"}};
        const out = {}, cp = o => JSON.parse(JSON.stringify(o));
        Object.entries(cambios).forEach(([k, c])=>{ const b = Object.assign(cp(base), c);
          const edit = evidenciaRevision(b).valida;   // edición, o respaldo importado / restaurado (el registro llega con la revisión antigua)
          const ab = uneAlimentoSeg(cp(base), cp(b)), ba = uneAlimentoSeg(cp(b), cp(base));
          out[k] = {edit, ab: evidenciaRevision(Object.assign({id: base.id}, ab)).valida, ba: evidenciaRevision(Object.assign({id: base.id}, ba)).valida}; });
        const c0 = uneAlimentoSeg(cp(base), cp(base));
        return {cambios: out, control: {edit: evidenciaRevision(base).valida, ab: evidenciaRevision(Object.assign({id: base.id}, c0)).valida}}; }`,
      r=>!!r && Object.keys(r.cambios).length===8 && Object.values(r.cambios).every(v=>v.edit===false && v.ab===false && v.ba===false) && r.control.edit===true && r.control.ab===true);
    } finally { await cierra(E); }
    return {checks: cs};
  }};
};
