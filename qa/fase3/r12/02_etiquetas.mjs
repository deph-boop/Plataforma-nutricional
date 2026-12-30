// Bloque B (12.ª ronda, R11-02 / R11-06): contrato de EVIDENCIA de la revisión de etiqueta y productos envasados.
// Hogar con alergia a la LECHE. El producto de prueba es una «Galleta QA12 de arroz» (las galletas suelen llevar leche:
// sin una revisión válida del envase la receta NO es compatible). Una revisión vale solo si demuestra QUÉ se revisó
// (procedencia, producto, composición exacta y PRESENTACIÓN: cantidad y unidad del envase). Los esperados son simples:
// «no» = la receta o el producto no se usa con la alergia; «compatible» = sí. Datos SINTÉTICOS.
export default h => {
  const {abre, chk, paso, espera, ayuda7, AYUDA} = h;
  const PREP = String.raw`
  window.__ali12 = o => Object.assign({id:"qa12-g", nombre:"Galleta QA12 de arroz", cat:"Cereales", kcal:400, prot:7, carb:80, gras:6, fib:2, ref:"ean:7800000012001",
    marca:"Marca QA12", ingredientes:["harina de arroz","azúcar","aceite vegetal"], alerg:"", trazas:"", gramosPorUnidad:300, unidadMedida:"g"}, o||{});
  window.__prep12 = o => { __adulto(); S.prefs.alergias = ["leche"]; S.prefs.miembros = []; sincronizaHogar(); S.prefs.franjas = ["Desayuno","Almuerzo","Once"]; S.prefs.presupuesto = 80000; S.prefs.sinLimite = false;
    const a = __ali12(o);
    S.alimentos = S.alimentos.filter(x=>!/^qa12-/.test(x.id)).concat(a, {id:"qa12-arroz", nombre:"Arroz QA12", cat:"Cereales", kcal:360, prot:7, carb:78, gras:1, fib:1, ref:"fdc:qa12arroz"},
      {id:"qa12-alt", nombre:"Tostada QA12 alternativa", cat:"Cereales", kcal:350, prot:8, carb:75, gras:2, ref:"fdc:qa12alt"});
    S.recetas = S.recetas.filter(r=>!/^qa12-/.test(r.id)).concat({id:"qa12-rec", nombre:"Colación QA12 galleta", porciones:1, ing:[{alim:"qa12-g", g:60}], pasos:["Servir."], franja:["Desayuno"]},
      ["Desayuno","Almuerzo","Once"].flatMap(f=>[1,2].map(j=>({id:"qa12-ok-"+f+j, nombre:"Arroz QA12 "+f+" "+j, porciones:1, ing:[{alim:"qa12-arroz", g:60+10*j}], pasos:["Cocer."], franja:[f]}))));
    S.precios = (S.precios||[]).filter(p=>!/^qa12-/.test(p.alim||""));
    guardar("alimentos","recetas","prefs","precios"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); COMPRA_MEMO = null; return a; };
  // revisión por la vía real (la del botón): con la presentación que el alimento tiene en ese momento
  window.__revisa12 = () => { const a = alimento("qa12-g"); a.etiquetaOk = revisionEtiqueta(a, ["leche"]); guardar("alimentos"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); return a.etiquetaOk; };
  // una revisión de la 11.ª ronda: con procedencia y envase NUMÉRICO, pero sin la unidad ni la versión normalizada
  window.__vieja12 = a => ({alimento: a.id, ref: a.ref || "", version: versionComposicion(a), alergias:["leche"], fecha:"2026-12-20", envase: 300, equipo: equipoSync(), conflicto:"ninguno"});
  window.__rec12 = () => { if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); return compatibilidad(receta("qa12-rec")).estricta ? "no" : "compatible"; };
  window.__sw12 = o => Object.assign({tienda:"Jumbo", url:"https://qa12.invalid/p/galleta", ean:"7800000012001", nombre:"Galleta QA12 de arroz 300 g", marca:"Marca QA12", tam:300, u:"g", precio:1290, disp:1, pk:1290}, o||{});
  window.__prod12 = x => { if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); const s = seguridadDe(productoComoAlimento({nombre:"Galleta de arroz", cat:"Cereales"}, x)); return s.estado==="compatible" ? "compatible" : "no"; };
  window.__ponSW12 = items => { if(!SW) SW = {items:[], tiendas:{}}; SW.items = (SW.items||[]).filter(y=>!/qa12\.invalid/.test(y.url||"")).concat(items); SW._porAl = null; SW._porUrl = null; if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); COMPRA_MEMO = null; };
  window.__quitaSW12 = () => { if(SW && SW.items){ SW.items = SW.items.filter(y=>!/qa12\.invalid/.test(y.url||"")); SW._porAl = null; SW._porUrl = null; } if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); COMPRA_MEMO = null; };
  // las seis rutas con un producto CONCRETO del alimento (true = se usa / se ofrece)
  // (la línea genérica del menú es «Tostada de arroz»: la palabra «galleta» en la línea GENÉRICA ya la excluye por sí sola, sin mirar
  // el producto; aquí se prueba el PRODUCTO concreto)
  window.__rutas12 = x => { const it = {k:"qa12", nombre:"Tostada de arroz", cat:"Cereales"}, r = {};
    const prueba = (k, fn) => { try{ if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); COMPRA_MEMO = null; r[k] = !!fn(); }catch(e){ r[k] = "error: " + String(e && e.message || e).slice(0,100); } };
    __ponSW12([x, Object.assign({}, x, {url: x.url + "-grande", tam: x.tam*5, precio: x.precio*4, tienda:"Alvi"})]);
    S.precios = (S.precios||[]).filter(p=>p.alim!=="qa12-g").concat(
      Object.assign({id:"qa12-p1", alim:"qa12-g", tienda:x.tienda, tipo:"ref", precio:x.precio, cant:x.tam/1000, unidad:"kg", merma:0, mermaTipo:"pct", fecha: hoyISO(), oferta:false, origen:"super-web", nota:x.nombre, url:x.url}, fichaPrecio(x)),
      Object.assign({id:"qa12-p2", alim:"qa12-g", tienda:"Alvi", tipo:"ref", precio:x.precio*4, cant:x.tam*5/1000, unidad:"kg", merma:0, mermaTipo:"pct", fecha: hoyISO(), oferta:false, origen:"super-web", nota:x.nombre+" grande", url:x.url+"-grande"}, fichaPrecio(Object.assign({}, x, {tam:x.tam*5}))));
    guardar("precios");
    prueba("menuBarato", ()=>restriccionProductoMenu(it, x)===null);
    prueba("menuSupermercado", ()=>(restriccionMenu(it) || restriccionProductoMenu(it, x))===null);
    prueba("sustituciones", ()=>sustitutos("qa12-alt", 60).some(s=>s.b.id==="qa12-g"));
    prueba("listaCompras", ()=>{ S.plan = {"0|Desayuno": {rec:"qa12-rec", porciones:1}}; guardar("plan"); return "qa12-g" in ingredientesSemana(); });
    prueba("mayorista", ()=>{ const g = granelDe("qa12-g", 600); return !!(g && g.grande && g.grande.store==="Alvi"); });
    prueba("granel", ()=>opcionesCompra("qa12-g", 600).some(o=>o.precio && /qa12\.invalid/.test(o.precio.url||"")));
    prueba("recetario", ()=>!compatibilidad(receta("qa12-rec")).estricta);
    prueba("semanaGuardada", ()=>filtraPlanSeguro({"1|Desayuno": {rec:"qa12-rec", porciones:1}}, "semana guardada").bloqueadas.length===0);
    prueba("planManual", ()=>puedeEntrarAlPlan("qa12-rec").ok);
    S.plan = {}; guardar("plan"); return r; };
  `;
  return {
  async "ETQ-R12"(nav, base){
    const cs = [], act = {};
    const P = await abre(nav, base); await ayuda7(P.pag); const pg = P.pag;
    await pg.addScriptTag({content: PREP});
    const recarga = async () => { await pg.reload(); await pg.waitForFunction(()=>typeof S!=="undefined" && typeof render==="function"); await espera(600); await pg.addScriptTag({content: AYUDA}); await ayuda7(pg); await pg.addScriptTag({content: PREP}); };
    const caso = async (nombre, fn, esp) => paso(cs, nombre, async ()=>{ const r = await pg.evaluate(fn); (act.casos ||= {})[nombre.slice(0, 40)] = r; return {ok: esp(r), det: r}; });

    // ── controles positivos (primero: demuestran que el producto legítimo SÍ pasa) ──
    await caso("control positivo · revisión COMPLETA (procedencia, 300 g anotados) del producto EXACTO: receta compatible y el producto publicado de 300 g también",
      ()=>{ __prep12(); const rv = __revisa12(); return {rev: {envase: rv.envase, envaseU: rv.envaseU}, receta: __rec12(), producto: __prod12(__sw12())}; },
      r=>r.receta==="compatible" && r.producto==="compatible" && r.rev.envase===300 && r.rev.envaseU==="g");
    await caso("control positivo · cambio SOLO de formato del nombre (mayúsculas y espacios dobles) tras una revisión completa: sigue compatible",
      ()=>{ __prep12(); __revisa12(); const a = alimento("qa12-g"); a.nombre = "GALLETA  QA12 de ARROZ"; guardar("alimentos"); return {receta: __rec12()}; }, r=>r.receta==="compatible");
    await caso("control · sin la alergia en el hogar, la misma galleta sin revisar es compatible (causalidad: es la alergia la que exige la revisión)",
      ()=>{ __prep12(); S.prefs.alergias = []; guardar("prefs"); return {receta: __rec12()}; }, r=>r.receta==="compatible");

    // ── 20 negativas obligatorias ──
    await caso("1 · revisión CON procedencia pero SIN envase (el alimento no tenía tamaño): no da compatibilidad",
      ()=>{ __prep12({gramosPorUnidad:null}); const rv = __revisa12(); return {envase: rv.envase, receta: __rec12(), producto: __prod12(__sw12({tam:null, u:null}))}; },
      r=>r.envase==null && r.receta==="no" && r.producto==="no");
    await caso("2 · revisión sin envase y DESPUÉS el alimento recibe un tamaño (300 g): la revisión no se completa con el dato actual (sigue sin valer)",
      ()=>{ __prep12({gramosPorUnidad:null}); __revisa12(); const a = alimento("qa12-g"); a.gramosPorUnidad = 300; a.unidadMedida = "g"; guardar("alimentos");
        return {envaseRev: a.etiquetaOk.envase, receta: __rec12(), producto: __prod12(__sw12())}; }, r=>r.envaseRev==null && r.receta==="no" && r.producto==="no");
    await caso("3 · revisión de 300 g frente al producto de 500 g (publicado) y frente al alimento cambiado a 500 g: no vale",
      ()=>{ __prep12(); __revisa12(); const p = __prod12(__sw12({tam:500, nombre:"Galleta QA12 de arroz 500 g"})); const a = alimento("qa12-g"); a.gramosPorUnidad = 500; guardar("alimentos");
        return {producto: p, receta: __rec12()}; }, r=>r.producto==="no" && r.receta==="no");
    await caso("4 · revisión de 300 g frente a un envase de 300 ml (otra unidad) y alimento cambiado a ml: g ≠ ml",
      ()=>{ __prep12(); __revisa12(); const p = __prod12(__sw12({u:"ml"})); const a = alimento("qa12-g"); a.unidadMedida = "ml"; guardar("alimentos");
        return {producto: p, receta: __rec12()}; }, r=>r.producto==="no" && r.receta==="no");
    await caso("5 · revisión de UNA unidad frente a un paquete de 6 unidades",
      ()=>{ __prep12({gramosPorUnidad:null, envase:{cant:1, u:"un"}}); const rv = __revisa12(); const p = __prod12(__sw12({tam:6, u:"un", nombre:"Galleta QA12 de arroz pack 6 un"}));
        const ctl = __prod12(__sw12({tam:1, u:"un", nombre:"Galleta QA12 de arroz 1 un"})); return {rev: [rv.envase, rv.envaseU], pack: p, unidad: ctl, receta: __rec12()}; },
      r=>r.pack==="no" && r.unidad==="compatible" && r.receta==="compatible" && r.rev[1]==="un");
    for(const [n, campo, val] of [["6 · cambio de MARCA", "marca", "Otra Marca"], ["7 · cambio de INGREDIENTES", "ingredientes", ["harina de arroz","azúcar","suero"]],
      ["8 · cambio de TRAZAS", "trazas", "frutos secos"], ["9 · cambio de FORMULACIÓN (nombre original nuevo)", "nombreOriginal", "Galleta QA12 nueva receta"]])
      await caso(`${n} después de la revisión completa: la revisión deja de valer`, new Function(`__prep12(); __revisa12(); const a = alimento("qa12-g"); a[${JSON.stringify(campo)}] = ${JSON.stringify(val)}; guardar("alimentos"); return {receta: __rec12()};`),
        r=>r.receta==="no");
    await caso("10 · MISMO código de barras, la tienda publica una composición nueva (ingredientes con suero de leche): no vale",
      ()=>{ __prep12(); __revisa12(); return {producto: __prod12(__sw12({ingredientes:"harina de arroz, azúcar, suero de leche"}))}; }, r=>r.producto==="no");
    await caso("11 · DISTINTO código de barras con nombre parecido: no hereda la revisión",
      ()=>{ __prep12(); __revisa12(); return {producto: __prod12(__sw12({ean:"7800000012009", url:"https://qa12.invalid/p/galleta-2"}))}; }, r=>r.producto==="no");
    await caso("12 · producto concreto SIN código ni URL pero claramente procesado («Salsa QA12 de tomate» de una boleta): es envasado, no compatible sin revisar",
      ()=>{ __prep12(); return {producto: __prod12({tienda:"Feria", nombre:"Salsa QA12 de tomate", precio:990, tam:250, u:"g"}),
        manual: (()=>{ __alim({id:"qa12-salsa", nombre:"Salsa QA12 de tomate", cat:"Condimentos", kcal:80, prot:2}); __receta("qa12-rs", "Arroz QA12 con salsa", [{alim:"qa12-salsa", g:40}], "Almuerzo"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
          return compatibilidad(receta("qa12-rs")).estricta ? "no" : "compatible"; })()}; }, r=>r.producto==="no" && r.manual==="no");
    await caso("J.2 (R12-NEW-07) · un alimento SIMPLE anotado a mano cuyo nombre CONTIENE una palabra de proceso dentro de otra («Plátanos», «Pan amasado», «Durazno pelado»…) no pide etiqueta (13.ª ronda: «Pan amasado» sin ingredientes es de composición desconocida); uno de verdad procesado («Choclo en lata», «Arvejas precocidas», «Choclo enlatado», «Pollo asado») sí",
      ()=>{ __prep12(); const L = [["qa12-pl","Plátanos QA12, crudo","Frutas"],["qa12-pa","Pan amasado QA12","Cereales"],["qa12-pe","Pera QA12 de estación","Frutas"],
          ["qa12-ch","Choclo QA12 en lata","Verduras"],["qa12-ar","Arvejas QA12 precocidas","Legumbres"],["qa12-en","Choclo QA12 enlatado","Verduras"],["qa12-po","Pollo asado QA12","Carnes"]];
        const r = {}; for(const [id, nombre, cat] of L){ __alim({id, nombre, cat, kcal:100, prot:3}); __receta("qa12-r-"+id, "Plato "+nombre, [{alim:id, g:80}], "Almuerzo"); }
        if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
        for(const [id] of L) r[id] = compatibilidad(receta("qa12-r-"+id)).estricta ? "no" : "compatible"; return r; },
      /* 13.ª ronda (R12-02): «Pan amasado» anotado a mano es una PREPARACIÓN sin ingredientes declarados (puede llevar manteca o
         leche): ahora es de composición desconocida y, con la alergia a la leche, no se da por compatible. Lo que esta prueba
         protege (R12-NEW-07: «plátano» no contiene «lata»; «pera» no pide etiqueta) no cambia. */
      r=>r["qa12-pl"]==="compatible" && r["qa12-pa"]==="no" && r["qa12-pe"]==="compatible" && ["qa12-ch","qa12-ar","qa12-en","qa12-po"].every(k=>r[k]==="no"));
    await caso("13 · alimento MANUAL con composición desconocida (categoría Otros, sin ingredientes): no compatible con la alergia",
      ()=>{ __prep12(); __alim({id:"qa12-cas", nombre:"Producto QA12 casero", cat:"Otros", kcal:200, prot:5}); __receta("qa12-rc", "Plato QA12 casero", [{alim:"qa12-cas", g:50}], "Almuerzo"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
        return {receta: compatibilidad(receta("qa12-rc")).estricta ? "no" : "compatible"}; }, r=>r.receta==="no");
    await caso("14 · revisión con procedencia de OTRO alimento (copiada): no se aplica",
      ()=>{ __prep12(); const a = alimento("qa12-g"); a.etiquetaOk = Object.assign(revisionEtiqueta(a, ["leche"]), {alimento:"qa12-otro"}); guardar("alimentos"); return {receta: __rec12()}; }, r=>r.receta==="no");
    await caso("15 · revisión ANTIGUA (11.ª ronda: envase numérico sin unidad) presente después de la migración: no vale",
      ()=>{ __prep12(); const a = alimento("qa12-g"); a.etiquetaOk = __vieja12(a); guardar("alimentos"); return {receta: __rec12(), producto: __prod12(__sw12())}; }, r=>r.receta==="no" && r.producto==="no");
    await paso(cs, "16 · la revisión antigua vuelve desde un RESPALDO importado (botón real de importar): no vale, queda guardada", async ()=>{
      const resp = await pg.evaluate(()=>{ __prep12(); const d = {}; CLAVES.forEach(k=>d[k] = JSON.parse(JSON.stringify(S[k]))); const a = d.alimentos.find(x=>x.id==="qa12-g"); a.etiquetaOk = __vieja12(a);
        S.alimentos = S.alimentos.filter(x=>x.id!=="qa12-g"); guardar("alimentos"); SUBVISTA = null; ir("perfil"); render(); return JSON.stringify({datos: d}); });
      await pg.setInputFiles("#archivo-import", {name:"respaldo_qa12.json", mimeType:"application/json", buffer: Buffer.from(resp)});
      await pg.waitForSelector("#cf-si", {timeout: 10000}); await pg.click("#cf-si");
      await pg.waitForFunction(()=>{ const a = alimento("qa12-g"); return !!(a && a.etiquetaOk && a.etiquetaOk.fecha==="2026-12-20"); }, null, {timeout: 10000}).catch(()=>{});
      const r = await pg.evaluate(()=>({guardada: !!(alimento("qa12-g")||{}).etiquetaOk, receta: __rec12()})); act.respaldo = r; return {ok: r.guardada && r.receta==="no", det: r}; });
    await caso("17 · la revisión antigua llega por SINCRONIZACIÓN (sección «alimentos» aplicada): no vale",
      ()=>{ __prep12(); const l = JSON.parse(JSON.stringify(S.alimentos)), a = l.find(x=>x.id==="qa12-g"); a.etiquetaOk = __vieja12(a); aplicaSeccion("alimentos", l); return {guardada: !!alimento("qa12-g").etiquetaOk, receta: __rec12()}; },
      r=>r.receta==="no");
    await caso("18 · la revisión antigua vuelve al RESTAURAR desde «Eliminados por revisar»: no vale",
      ()=>{ __prep12(); const a = JSON.parse(JSON.stringify(alimento("qa12-g"))); a.etiquetaOk = __vieja12(a); S.alimentos = S.alimentos.filter(x=>x.id!=="qa12-g");
        S.prefs.borradosRevisar = (S.prefs.borradosRevisar||[]).concat({id:"br-qa12", k:"alimentos", c:"i:qa12-g", valor:a, motivo:"qa", fecha: new Date().toISOString()}); guardar("alimentos","prefs");
        const ok = restauraBorrado("br-qa12"); return {restaurado: ok, receta: __rec12()}; }, r=>r.restaurado && r.receta==="no");
    await paso(cs, "19 · producto evaluado DESPUÉS DE RECARGAR sin catálogo de supermercados (solo el precio guardado): el de 500 g no se ofrece; el de 300 g revisado sí (mismo resultado que en línea)", async ()=>{
      await pg.evaluate(()=>{ __prep12(); __revisa12(); const x5 = __sw12({tam:500, nombre:"Galleta QA12 de arroz 500 g", url:"https://qa12.invalid/p/g500"}), x3 = __sw12();
        S.precios = (S.precios||[]).filter(p=>p.alim!=="qa12-g").concat(
          Object.assign({id:"qa12-p5", alim:"qa12-g", tienda:"Jumbo", tipo:"ref", precio:1990, cant:0.5, unidad:"kg", merma:0, mermaTipo:"pct", fecha: hoyISO(), oferta:false, origen:"super-web", nota:x5.nombre, url:x5.url}, fichaPrecio(x5)),
          Object.assign({id:"qa12-p3", alim:"qa12-g", tienda:"Lider", tipo:"ref", precio:1290, cant:0.3, unidad:"kg", merma:0, mermaTipo:"pct", fecha: hoyISO(), oferta:false, origen:"super-web", nota:x3.nombre, url:x3.url}, fichaPrecio(x3)));
        guardar("precios"); });
      const enLinea = await pg.evaluate(()=>{ COMPRA_MEMO = null; if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); const ids = opcionesCompra("qa12-g", 600).map(o=>o.precio && o.precio.id); return {p5: ids.includes("qa12-p5"), p3: ids.includes("qa12-p3")}; });
      await espera(500); await recarga();
      const tras = await pg.evaluate(()=>{ __quitaSW12(); COMPRA_MEMO = null; if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); const ids = opcionesCompra("qa12-g", 600).map(o=>o.precio && o.precio.id); return {p5: ids.includes("qa12-p5"), p3: ids.includes("qa12-p3"), sw: typeof SW_ESTADO!=="undefined" ? SW_ESTADO : null}; });
      act.recarga = {enLinea, tras}; return {ok: !enLinea.p5 && enLinea.p3 && !tras.p5 && tras.p3, det: act.recarga}; });
    await caso("20 · dos equipos con versiones distintas de la composición (conflicto pendiente): ninguna revisión vale",
      ()=>{ __prep12(); __revisa12(); const a = alimento("qa12-g"); const v1 = composicionDe(a), v2 = composicionDe(Object.assign({}, a, {alerg:"leche"}));
        a.composicionConflicto = {estado:"pendiente", tipo:"composicion", valores:[{v:v1, de:"una de las versiones"}, {v:v2, de:"una de las versiones"}], protege:true, desde: hoyISO()}; guardar("alimentos");
        return {receta: __rec12()}; }, r=>r.receta==="no");

    // ── B.3 productos frescos: la excepción solo para lo fresco SIMPLE ──
    /* auditoría 10 (R21-AUD-02): /^tomate\b/ elegía la PRIMERA entrada «Tomate…» de Verduras, «Tomate, pasta, en conserva, sin sal
       añadida» (fdc:2685580), que no es una verdura simple. Ahora el caso se enlaza a la entrada FRESCA «Tomates, rojo, maduro, crudo»
       (lo que dice probar: así los negativos siguen probando la regla del NOMBRE sin que el enlace procesado los tape) y la pasta en
       conserva queda como negativo nuevo («conserva»): un granel enlazado a un procesado no es fresco sin etiqueta */
    await caso("B.3 · frescos: «Tomate granel kg» (verdura simple del catálogo) compatible; mezcla, marinado, condimentado, elaborado a granel y fresco con ingredientes declarados → no",
      async ()=>{ __prep12(); await new Promise(ok=>cargaCatalogo(ok)); const c = (CATALOGO||[]).find(x=>x.c==="Verduras" && /^tomates?, rojo, maduro, crudo/i.test(x.n||"")), cc = (CATALOGO||[]).find(x=>x.c==="Verduras" && /^tomate, pasta, en conserva/i.test(x.n||"")); if(!c || !cc) return {sinCatalogo:true};
        const ev = (nombre, e) => { if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); const s = seguridadDe(productoComoAlimento({nombre:"Tomate", cat:"Verduras"}, {tienda:"Feria", nombre, al:(e||c).i, precio:1000, tam:1000, u:"g"})); return s.estado==="compatible" ? "compatible" : "no"; };
        return {simple: ev("Tomate granel kg"), conserva: ev("Tomate granel kg", cc), mezcla: ev("Mezcla de tomate y pepino"), marinado: ev("Tomate marinado"), condimentado: ev("Tomate condimentado"), granelElaborado: ev("Tomate pebre granel"),
          conIngredientes: (()=>{ if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); const s = seguridadDe(productoComoAlimento({nombre:"Tomate", cat:"Verduras"}, {tienda:"Feria", nombre:"Tomate", al:c.i, ingredientes:"tomate, sal, suero", precio:1000, tam:1000, u:"g"})); return s.estado==="compatible" ? "compatible" : "no"; })()}; },
      r=>!r.sinCatalogo && r.simple==="compatible" && ["conserva","mezcla","marinado","condimentado","granelElaborado","conIngredientes"].every(k=>r[k]==="no"));

    // ── B.5 las seis rutas (+ recetario, semana guardada y plan manual) con el MISMO producto ──
    const RUTAS = ["menuBarato","menuSupermercado","sustituciones","listaCompras","mayorista","granel","recetario","semanaGuardada","planManual"];
    await caso("B.5 · revisión SIN presentación (1): el producto no se usa en NINGUNA de las seis rutas ni en recetario, semana guardada o plan manual",
      ()=>{ __prep12({gramosPorUnidad:null}); __revisa12(); return __rutas12(__sw12()); }, r=>RUTAS.every(k=>r[k]===false));
    await caso("B.5 · revisión antigua de la 11.ª ronda (15): tampoco se usa en ninguna ruta",
      ()=>{ __prep12(); const a = alimento("qa12-g"); a.etiquetaOk = __vieja12(a); guardar("alimentos"); return __rutas12(__sw12()); }, r=>RUTAS.every(k=>r[k]===false));
    await caso("B.5 (control positivo) · revisión COMPLETA del producto exacto: se usa en las rutas (el envase grande de 1,5 kg es otra presentación: mayorista no lo recomienda)",
      ()=>{ __prep12(); __revisa12(); return __rutas12(__sw12()); }, r=>RUTAS.filter(k=>k!=="mayorista").every(k=>r[k]===true) && r.mayorista===false);
    await paso(cs, "UI · el botón «Revisé el envase» de un alimento SIN tamaño pide la presentación; sin ella no guarda; con 300 g sí, y queda compatible tras recargar", async ()=>{
      await pg.evaluate(()=>{ __prep12({gramosPorUnidad:null}); ALIM_ABIERTO = "qa12-g"; SUBVISTA = null; ir("alimentos"); render(); });
      await pg.click("[data-etiqueta-ok]"); await pg.waitForSelector("#re-si", {timeout: 5000});
      await pg.click("#re-si"); const sinDato = await pg.evaluate(()=>({modal: !!document.querySelector("#re-si"), msg: (document.querySelector("#re-msg")||{}).textContent || "", rev: !!alimento("qa12-g").etiquetaOk}));
      await pg.fill("#re-cant", "300"); await pg.selectOption("#re-u", "g"); await pg.click("#re-si"); await espera(300);
      const con = await pg.evaluate(()=>({rev: alimento("qa12-g").etiquetaOk, receta: __rec12()}));
      await espera(500); await recarga(); const tras = await pg.evaluate(()=>({receta: __rec12()}));
      act.ui = {sinDato, con: {envase: con.rev && con.rev.envase, u: con.rev && con.rev.envaseU, receta: con.receta}, tras};
      return {ok: sinDato.modal && !sinDato.rev && /contenido/.test(sinDato.msg) && con.rev && con.rev.envase===300 && con.rev.envaseU==="g" && con.receta==="compatible" && tras.receta==="compatible", det: act.ui}; });
    if(P.errores.length) cs.push(chk("sin errores de página", false, P.errores.slice(0,3)));
    await P.ctx.close();
    return {checks: cs, actual: act};
  }};
};
