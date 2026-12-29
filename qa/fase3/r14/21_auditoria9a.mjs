// AUDITORÍA 9 · BLOQUE A (seguridad alimentaria, R20-AUD-01 … 09). Datos SINTÉTICOS (y la tabla pública de composición).
// Lo esperado sale de la REGLA del propietario, escrito a mano en esta prueba (no se calcula con el código probado):
//  · lo que no se puede confirmar no se da por seguro: un texto desconocido, un compuesto sin su lista completa, una declaración
//    ambigua o un paréntesis roto no son una composición confirmada (estado «desconocido»);
//  · lo que sí se sabe no se esconde: un alimento real del nombre («choclo» en «choclo cremoso») sigue protegiendo; un código de
//    aditivo escrito de cualquier forma (E223, E-223, E 223, INS 223) es ese aditivo;
//  · lo HABITUAL de un plato («una tortilla suele llevar huevo») no es lo DECLARADO: sin composición declarada queda «sin
//    confirmar», no «contiene»; con su composición declarada se mira esa composición;
//  · una señal comercial escrita de otra forma (mayúsculas, espacios, otro nombre de campo) sigue siendo comercial;
//  · un envase publicado ilegible nunca recupera una revisión antigua; los números del envase tienen contrato estricto.
// Cada caso negativo tiene su control positivo (otra composición, otro texto). Estados: compatible · incompatible · desconocido.
export default h => {
  const {abre, paso, cierra} = h;
  const PREP = String.raw`
  window.__h9 = (o = {}) => { __adulto(); S.prefs.alergias = o.al || []; S.prefs.estilo = ""; S.prefs.disgustos = o.dis || [];
    S.prefs.miembros = o.ex ? [{id:"qa9-m", nombre:"Integrante QA9", edad:35, sexo:"M", peso:60, alergias:[], estilo:"", excluye: o.ex}] : [];
    sincronizaHogar(); guardar("prefs"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); };
  // estado de una receta con UN alimento (los campos del alimento los pone la prueba)
  window.__e9 = (alim, hog) => { __h9(hog); const id = "qa9-a";
    S.alimentos = S.alimentos.filter(x=>x.id!==id).concat(Object.assign({id, cat:"Otros", kcal:150, prot:8, carb:10, gras:5, fib:1}, alim)); guardar("alimentos");
    __receta("qa9-r", "Plato QA9", [{alim:id, g:80}], "Almuerzo"); guardar("recetas"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
    const c = compatibilidad(receta("qa9-r")); return {estado: c.estado || null, motivos: (c.motivosEstrictos||[]).map(x=>sinTildes(x))}; };
  window.__pp9 = (nombre, ing, hog, extra) => __e9(Object.assign({nombre, origen:"personal", ingredientes: ing}, extra || {}), hog);
  window.__cat9 = async (ref, hog) => { await new Promise(ok=>cargaCatalogo(()=>ok())); const x = catPorId(ref); if(!x) return {estado:"sin catálogo", motivos:[]};
    __h9(hog); S.alimentos = S.alimentos.filter(a=>a.ref!==ref); const id = desdeCatalogo(x); __receta("qa9-rc", "Plato QA9 catálogo", [{alim:id, g:80}], "Almuerzo");
    if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); const c = compatibilidad(receta("qa9-rc")); return {estado: c.estado, motivos: c.motivosEstrictos.map(x=>sinTildes(x))}; };
  window.__prod9 = (id, o) => { S.alimentos = S.alimentos.filter(z=>z.id!==id && z.id!=="qa9-base").concat([{id:"qa9-base", nombre:"Avena QA9", cat:"Abarrotes", kcal:380, prot:13, carb:60, gras:7, fib:10},
      Object.assign({id, nombre:"Galletas QA9 de avena", marca:"Marca QA9", cat:"Abarrotes", envase:{cant:500, u:"g"}, ingredientes:"avena, azúcar, harina de trigo", kcal:450, prot:7, carb:70, gras:15, fib:3}, o)]);
    guardar("alimentos"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); return alimento(id); };
  // el MISMO producto visto desde 6 rutas (true = esa ruta lo ofrece como seguro para el hogar)
  window.__rutas9 = (a, x) => { if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); const it = {nombre: a.nombre, cat: a.cat};
    const c = compatibilidad({ing:[{alim:a.id, g:80}], pasos:[]});
    return {directo: !c.estricta, tarjeta: restriccionProductoMenu(it, x)===null, filtro: productoSeguro(a, x),
      compra: precioProductoSeguro(Object.assign({tienda:"Jumbo", alim:a.id, ean: x.ean || null, url: x.url || "", nombreProducto: x.nombre, marca: x.marca || "", tipo:"ref", unidad:"un", cant:1, precio:1990}, fichaPrecio(x)), a),
      ficha: !!productoComoAlimento(it, x).etiquetaOk && evidenciaRevision(productoComoAlimento(it, x)).valida, sustituto: sustitutos("qa9-base", 100).some(o=>o.b.id===a.id)}; };
  `;
  const corre = (pag, fn) => pag.evaluate(async ([P, f])=>{ (0,eval)(P); return await (0,eval)("(" + f + ")")(); }, [PREP, String(fn)]);
  const J = JSON.stringify, sinT = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const RUTAS = ["directo","tarjeta","filtro","compra","ficha","sustituto"];
  const enTodas = (r, v) => !!r && typeof r==="object" && Object.keys(r).length===RUTAS.length && RUTAS.every(k=>r[k]===v);
  const comp = r => !!r && r.estado==="compatible" && Array.isArray(r.motivos) && r.motivos.length===0;
  // desconocido: hay motivo y NINGUNO afirma que lo contiene; si se da x, algún motivo lo nombra
  const desc = (r, x) => !!r && r.estado==="desconocido" && Array.isArray(r.motivos) && r.motivos.length > 0 && !r.motivos.some(m=>/^(?:contiene|tiene|no es) /.test(m)) && (!x || r.motivos.some(m=>m.includes(sinT(x))));
  const inc = (r, x) => !!r && r.estado==="incompatible" && Array.isArray(r.motivos) && r.motivos.some(m=>/^(?:contiene|tiene) /.test(m) && m.includes(sinT(x)));
  const noComp = r => !!r && typeof r.estado==="string" && r.estado!=="compatible" && Array.isArray(r.motivos) && r.motivos.length > 0;
  const n = (k, f) => r => !!r && typeof r==="object" && Object.keys(r).length===k && f(r);
  return {
  async "AUD9A-R20"(nav, base){
    const E = await abre(nav, base); const {pag} = E; const cs = [];
    const caso = async (nombre, fn, f) => paso(cs, nombre, async ()=>{ const r = await corre(pag, fn); return {ok: !!f(r), det: r}; });
    try{
    const MANI = {al:["maní"]}, HUEVO = {al:["huevo"]}, LECHE = {al:["leche"]}, SULF = {al:["sulfitos"]};
    // ── R20-AUD-01 · contrato de clasificación ──
    await caso("AUD9.A1a lista con una palabra DESCONOCIDA («Arroz, xyzqua») con alergia al maní: no es composición confirmada (desconocido). Control: «Arroz, zanahoria» compatible",
      `()=>({x: __pp9("Plato QA9 x", "Arroz, xyzqua", ${J(MANI)}), ok: __pp9("Plato QA9 ok", "Arroz, zanahoria", ${J(MANI)})})`,
      n(2, r=>desc(r.x) && comp(r.ok)));
    await caso("AUD9.A1b compuesto sin su lista: «salsa tártara» (huevo) y «salsa de tomate» (huevo) quedan sin confirmar; «mayonesa» sin lista (maní) también. Controles con su lista completa: «salsa de tomate (tomate, sal)» y «mayonesa (huevo, aceite, limón, sal)» (maní) compatibles",
      `()=>({tartara: __pp9("Plato QA9 t", "Arroz, salsa tártara", ${J(HUEVO)}), tomate: __pp9("Plato QA9 st", "Arroz, salsa de tomate", ${J(HUEVO)}), mayo: __pp9("Plato QA9 m", "Arroz, mayonesa", ${J(MANI)}),
        tomateL: __pp9("Plato QA9 stl", "Arroz, salsa de tomate (tomate, sal)", ${J(HUEVO)}), mayoL: __pp9("Plato QA9 ml", "Arroz, mayonesa (huevo, aceite de maravilla, limón, sal)", ${J(MANI)})})`,
      n(5, r=>noComp(r.tartara) && !inc(r.tartara, "mani") && desc(r.tomate) && desc(r.mayo) && comp(r.tomateL) && comp(r.mayoL)));
    await caso("AUD9.A1c declaración ambigua o vaga dentro de la lista («Arroz, ingrediente secreto», «Arroz, otros», «Arroz, ingredientes varios») con alergia al maní: desconocido. Control: «Arroz, sal, agua» compatible",
      `()=>({sec: __pp9("Plato QA9 s1", "Arroz, ingrediente secreto", ${J(MANI)}), otros: __pp9("Plato QA9 s2", "Arroz, otros", ${J(MANI)}), varios: __pp9("Plato QA9 s3", "Arroz, ingredientes varios", ${J(MANI)}),
        ok: __pp9("Plato QA9 s4", "Arroz, sal, agua", ${J(MANI)})})`,
      n(4, r=>desc(r.sec) && desc(r.otros) && desc(r.varios) && comp(r.ok)));
    // ── R20-AUD-02 · varios paréntesis y componentes anidados ──
    await caso("AUD9.A2a dos paréntesis seguidos: «salsa (tomate) (?)» y «relleno (crema (leche, ?))» con alergia al maní quedan sin confirmar (el «?» no se pierde). Control: «salsa (tomate (perita), sal) (agua)» compatible",
      `()=>({dos: __pp9("Plato QA9 p1", "Arroz, salsa (tomate) (?)", ${J(MANI)}), anid: __pp9("Plato QA9 p2", "Arroz, relleno (crema (leche, ?))", ${J(MANI)}),
        ok: __pp9("Plato QA9 p3", "Arroz, salsa (tomate (perita), sal) (agua)", ${J(MANI)})})`,
      n(3, r=>desc(r.dos) && desc(r.anid) && comp(r.ok)));
    await caso("AUD9.A2b paréntesis ROTOS («pasta (harina de trigo, agua», «salsa tomate), sal») no se leen como lista confirmada (maní: desconocido). Control: «pasta (harina de trigo, agua)» compatible",
      `()=>({abre: __pp9("Plato QA9 r1", "Arroz, pasta (harina de trigo, agua", ${J(MANI)}), cierra: __pp9("Plato QA9 r2", "Arroz, salsa tomate), sal", ${J(MANI)}),
        ok: __pp9("Plato QA9 r3", "Arroz, pasta (harina de trigo, agua)", ${J(MANI)})})`,
      n(3, r=>desc(r.abre) && desc(r.cierra) && comp(r.ok)));
    await caso("AUD9.A2c lo declarado en el SEGUNDO paréntesis cuenta: «salsa (tomate) (leche)» con alergia a la leche CONTIENE leche. Control: «salsa (tomate) (sal)» compatible",
      `()=>({leche: __pp9("Plato QA9 q1", "Arroz, salsa (tomate) (leche)", ${J(LECHE)}), ok: __pp9("Plato QA9 q2", "Arroz, salsa (tomate) (sal)", ${J(LECHE)})})`,
      n(2, r=>inc(r.leche, "leche") && comp(r.ok)));
    // ── R20-AUD-03 · desambigua conserva los alimentos reales ──
    await caso("AUD9.A3a «Choclo cremoso» (preparación propia con su lista «crema vegetal, sal») sigue protegiendo a quien excluye el choclo (tiene choclo). Control: «Arvejas» con la misma lista, compatible",
      `()=>({choclo: __pp9("Choclo cremoso", "crema vegetal, sal", {ex:["choclo"]}), ok: __pp9("Arvejas QA9", "arvejas, sal", {ex:["choclo"]})})`,
      n(2, r=>inc(r.choclo, "choclo") && comp(r.ok)));
    await caso("AUD9.A3b ninguna regla de nombres ambiguos borra un alimento real: cada texto conserva el alimento indicado A MANO",
      `()=>{ const c = [["choclo cremoso","choclo"],["leche de coco","coco"],["mantequilla de mani","mani"],["manteca de cacao","cacao"],["leche de tigre","pescado"],["queso de cabeza","cerdo"],
          ["corn, sweet, canned, cream style","corn"],["succotash with cream style corn","corn"],["peanut butter","peanut"],["pan-fried chicken","chicken"],["yogur de soya","soya"],["crema de almendras","almendras"]];
        return Object.fromEntries(c.map(([t, w])=>[t, new RegExp("(^|[^a-z])" + w + "([^a-z]|$)").test(desambigua(t))])); }`,
      n(12, r=>Object.values(r).every(v=>v===true)));
    // ── R20-AUD-04 · códigos E e INS ──
    await caso("AUD9.A4a sulfitos escritos como código: «INS 223», «E-223», «E 223», «e223», «INS-224» y «E220» CONTIENEN sulfitos. Control: «acidulante (INS 330)» compatible",
      `()=>{ const v = ["conservante (INS 223)","conservante (E-223)","conservante (E 223)","conservante (e223)","conservante (INS-224)","antioxidante E220"];
        const r = Object.fromEntries(v.map((t, i)=>[t, __pp9("Bebida QA9 " + i, "agua, azúcar, " + t, ${J(SULF)})])); r.ok = __pp9("Bebida QA9 ok", "agua, azúcar, acidulante (INS 330)", ${J(SULF)}); return r; }`,
      n(7, r=>Object.entries(r).every(([k, v])=>k==="ok" ? comp(v) : inc(v, "sulfitos"))));
    await caso("AUD9.A4b frutas deshidratadas «sulfitadas» de la tabla (damascos fdc:173941, manzanas fdc:171691, duraznos fdc:169934) CONTIENEN sulfitos para una alergia a los sulfitos. Control: kiwi crudo (fdc:327046) compatible",
      `async ()=>({dam: await __cat9("fdc:173941", ${J(SULF)}), man: await __cat9("fdc:171691", ${J(SULF)}), dur: await __cat9("fdc:169934", ${J(SULF)}), ok: await __cat9("fdc:327046", ${J(SULF)})})`,
      n(4, r=>inc(r.dam, "sulfitos") && inc(r.man, "sulfitos") && inc(r.dur, "sulfitos") && comp(r.ok)));
    // ── R20-AUD-05 · composición habitual vs declarada ──
    await caso("AUD9.A5a «Tortilla» sin composición declarada (huevo) y «Crema de zapallo» sin composición (leche): sin confirmar, sin afirmar que lo contienen. Controles: con su composición declarada sin el alérgeno, compatibles; con el alérgeno declarado, contienen",
      `()=>({tor: __e9({nombre:"Tortilla QA9", origen:"personal"}, ${J(HUEVO)}), cre: __e9({nombre:"Crema de zapallo QA9", origen:"personal"}, ${J(LECHE)}),
        torD: __pp9("Tortilla QA9", "harina de trigo, agua, sal, aceite", ${J(HUEVO)}), creD: __pp9("Crema de zapallo QA9", "zapallo, cebolla, agua, sal", ${J(LECHE)}),
        torH: __pp9("Tortilla QA9", "huevo, papa, cebolla", ${J(HUEVO)}), creL: __pp9("Crema de zapallo QA9", "zapallo, leche, sal", ${J(LECHE)})})`,
      n(6, r=>desc(r.tor) && desc(r.cre) && comp(r.torD) && comp(r.creD) && inc(r.torH, "huevo") && inc(r.creL, "leche")));
    await caso("AUD9.A5b un producto envasado «Lasaña congelada QA9» sin revisar con alergia a la leche: sin confirmar (no «contiene»); con su etiqueta revisada para la leche y sin leche declarada, compatible",
      `()=>{ const sin = __e9({nombre:"Lasaña congelada QA9", marca:"Marca QA9", cat:"Otros"}, ${J(LECHE)});
        __h9(${J(LECHE)}); const a = __prod9("qa9-las", {nombre:"Lasaña congelada QA9", ingredientes:"pasta de trigo, tomate, carne de vacuno, cebolla"}); a.etiquetaOk = revisionEtiqueta(a, ["leche"], []); guardar("alimentos");
        __receta("qa9-rl", "Plato QA9 lasaña", [{alim:"qa9-las", g:80}], "Almuerzo"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); const c = compatibilidad(receta("qa9-rl"));
        return {sin, rev: {estado: c.estado, motivos: c.motivosEstrictos.map(x=>sinTildes(x))}}; }`,
      n(2, r=>desc(r.sin, "leche") && comp(r.rev)));
    // ── R20-AUD-06 · identificadores comerciales ──
    await caso("AUD9.A6a «origen personal» con una señal comercial escrita de otra forma (ref «EAN:…», URL con espacio inicial o sin «https», campo «codigoBarras» o «gtin») pide revisión (maní: desconocido). Control: sin señal comercial, compatible",
      `()=>{ const b = {nombre:"Arroz graneado QA9", origen:"personal", ingredientes:"arroz, aceite de maravilla, sal"};   // auditoría 10 (R21-AUD-04): el aceite con su tipo
        return {ref: __e9(Object.assign({ref:"EAN:7800000009001"}, b), ${J(MANI)}), url: __e9(Object.assign({url:"  https://tienda.invalid/p/9002"}, b), ${J(MANI)}),
          www: __e9(Object.assign({url:"www.tienda.invalid/p/9003"}, b), ${J(MANI)}), cod: __e9(Object.assign({codigoBarras:"7800000009004"}, b), ${J(MANI)}),
          gtin: __e9(Object.assign({gtin:"07800000009005"}, b), ${J(MANI)}), ok: __e9(b, ${J(MANI)})}; }`,
      n(6, r=>["ref","url","www","cod","gtin"].every(k=>desc(r[k])) && comp(r.ok)));
    await paso(cs, "AUD9.A6b por la ruta REAL de importación (archivo de respaldo): un registro «origen personal» con «EAN:…» importado sigue pidiendo revisión con alergia al maní; el mismo sin código, compatible", async ()=>{
      const resp = await pag.evaluate(()=>{ __h9({al:["maní"]}); const d = {}; CLAVES.forEach(k=>d[k] = JSON.parse(JSON.stringify(S[k])));
        d.alimentos = d.alimentos.filter(a=>!/^qa9-i/.test(a.id)).concat([{id:"qa9-i1", nombre:"Arroz graneado QA9 importado", origen:"personal", ref:"EAN:7800000009011", ingredientes:"arroz, aceite de maravilla, sal", cat:"Otros", kcal:400, prot:6, carb:70, gras:10, fib:2},
          {id:"qa9-i2", nombre:"Arroz graneado QA9 propio", origen:"personal", ingredientes:"arroz, aceite de maravilla, sal", cat:"Otros", kcal:400, prot:6, carb:70, gras:10, fib:2}]);
        SUBVISTA = null; ir("perfil"); render(); return JSON.stringify({datos: d}); });
      await pag.setInputFiles("#archivo-import", {name:"respaldo-qa9.json", mimeType:"application/json", buffer: Buffer.from(resp)});
      await pag.waitForSelector("#cf-si", {timeout:10000}); await pag.click("#cf-si");
      await pag.waitForFunction(()=>S.alimentos.some(a=>a.id==="qa9-i1"), null, {timeout:10000});
      const r = await corre(pag, `()=>{ const f = id => { __receta("qa9-ri" + id, "Plato QA9 imp " + id, [{alim:id, g:80}], "Almuerzo"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); const c = compatibilidad(receta("qa9-ri" + id)); return {estado: c.estado, motivos: c.motivosEstrictos.map(x=>sinTildes(x))}; };
        return {cod: f("qa9-i1"), ok: f("qa9-i2")}; }`);
      return {ok: !!r && desc(r.cod) && comp(r.ok), det: r}; });
    // ── R20-AUD-07 · fresco sin etiqueta ──
    await caso("AUD9.A7 un producto fresco de la tienda enlazado a «Palta» deja de ser «fresco sin etiqueta» si publica variedad «con camarón», tabla nutricional (envase con etiqueta), código de barras, o si su nombre dice elaboración («Palta molida») o envasado («Palta en bolsa sellada»). Control: «Palta» a granel sin nada más, sí",
      `async ()=>{ await new Promise(ok=>cargaCatalogo(()=>ok())); const c = CATALOGO.find(x=>x.c==="Verduras" && /^Palta/.test(x.n)) || CATALOGO.find(x=>x.c==="Frutas" && /^Palta/.test(x.n));
        if(!c) return {sinCatalogo: true}; const b = {tienda:"Lider", nombre:"Palta", cat:"Verduras", al: c.i, precio:1990, tam:1000, u:"g"};
        const f = o => frescoSinEtiqueta(Object.assign({}, b, o));
        return {variedad: f({variedad:"con camarón"}), etiqueta: f({et:[160, 2, 9, 15, 2, 7, 0, 0, 0, 0]}), ean: f({ean:"7800000009020"}), molida: f({nombre:"Palta molida"}), bolsa: f({nombre:"Palta en bolsa sellada"}), ok: f({})}; }`,
      n(6, r=>r.ok===true && ["variedad","etiqueta","ean","molida","bolsa"].every(k=>r[k]===false)));
    await caso("AUD9.A7b el código que la TIENDA asigna a lo fresco suelto (balanza GS1 «2…», «02…», «04…» de 13 dígitos; «2…» de 12; PLU o código interno corto) NO es un envase: «Palta» sigue fresca. Un código de FÁBRICA (EAN-13 «780…», EAN-8 «780…»), uno con letras o de largo raro, SÍ es envase; y un código de balanza no salva un nombre con elaboración ni una marca",
      `async ()=>{ await new Promise(ok=>cargaCatalogo(()=>ok())); const c = CATALOGO.find(x=>x.c==="Verduras" && /^Palta/.test(x.n)) || CATALOGO.find(x=>x.c==="Frutas" && /^Palta/.test(x.n));
        if(!c) return {sinCatalogo: true}; const b = {tienda:"Lider", nombre:"Palta", cat:"Verduras", al: c.i, precio:1990, tam:1000, u:"g"};
        const f = o => frescoSinEtiqueta(Object.assign({}, b, o));
        return {bal13: f({ean:"2000000000028"}), bal13esp: f({ean:"20 0000 000002 8"}), rc02: f({ean:"0200000000028"}), bal12: f({ean:"200000000002"}), plu: f({ean:"4046"}), interno: f({ean:"117"}),
          fab13: f({ean:"7800000009020"}), fab8: f({ean:"78000001"}), letras: f({ean:"ABC123"}), raro: f({ean:"7800000009"}),
          balMolida: f({ean:"2000000000028", nombre:"Palta molida"}), balMarca: f({ean:"2000000000028", marca:"Marca QA9"})}; }`,
      n(12, r=>["bal13","bal13esp","rc02","bal12","plu","interno"].every(k=>r[k]===true) && ["fab13","fab8","letras","raro","balMolida","balMarca"].every(k=>r[k]===false)));
    // ── R20-AUD-08 · tabla con aditivos posibles ──
    await caso("AUD9.A8 entradas de la tabla que dicen «puede tener aditivos» (camarón fdc:174210, abadejo fdc:175130, bacalao fdc:171990) NO son simples: con alergia al maní quedan sin confirmar. Control: kiwi crudo (fdc:327046) compatible",
      `async ()=>({cam: await __cat9("fdc:174210", ${J(MANI)}), aba: await __cat9("fdc:175130", ${J(MANI)}), bac: await __cat9("fdc:171990", ${J(MANI)}), ok: await __cat9("fdc:327046", ${J(MANI)})})`,
      n(4, r=>desc(r.cam) && desc(r.aba) && desc(r.bac) && comp(r.ok)));
    // ── R20-AUD-09 · carga real de la tienda, normalización y contrato numérico ──
    await caso("AUD9.A9a la CARGA REAL de los datos de la tienda (cargaSuperWeb con un archivo sintético) conserva ingredientes, alérgenos, trazas, variedad y el envase ilegible de cada producto",
      `async ()=>{ const d = {version:1, tiendas:{Jumbo:{base:"https://qa9.invalid"}}, cats:["Galletas"], campos:["tienda","ruta","nombre","marca","cat","precio","tamano","unidad","disponible","ean","ingredientes","alergenos","trazas","variedad"],
          p:[["Jumbo","/g1","Galletas QA9 carga","Marca QA9",0,1990,500,"g",1,"7800000009030","harina de trigo, maní","maní","sésamo","con maní"],["Jumbo","/g2","Galletas QA9 rota","Marca QA9",0,1990,"abc","g",1,"7800000009031",null,null,null,null]]};
        const f0 = window.fetch; window.fetch = (u, o) => /supermercados\.json/.test(String(u)) ? Promise.resolve(new Response(JSON.stringify(d), {status:200, headers:{"content-type":"application/json"}})) : f0(u, o);
        const prev = [SW, SW_ESTADO]; SW_ESTADO = "sin cargar"; cargaSuperWeb();
        for(let i = 0; i < 100 && SW_ESTADO!=="listo"; i++) await new Promise(ok=>setTimeout(ok, 20)); window.fetch = f0;
        const a = (SW && SW.items || [])[0] || {}, b = (SW && SW.items || [])[1] || {}; const r = {estado: SW_ESTADO, ing: a.ingredientes || null, al: a.alergenos || null, tr: a.trazas || null, va: a.variedad || null, rota: !!b.envaseInvalido, pub: fichaPublicada(b).envaseInvalido===true};
        SW = prev[0]; SW_ESTADO = prev[1]; return r; }`,
      r=>!!r && r.estado==="listo" && r.ing==="harina de trigo, maní" && r.al==="maní" && r.tr==="sésamo" && r.va==="con maní" && r.rota===true && r.pub===true);
    await caso("AUD9.A9b la tienda publica HOY, con el MISMO código, un envase ilegible («abc», 0, −5 o unidad «lb») normalizado por normalizaProductoSW: la revisión antigua (500 g) NO se recupera en ninguna de las 6 rutas. Control: 500 g legibles, se ofrece en las 6",
      `()=>{ __h9({al:["maní"]}); const ean = "7800000009040"; const a = __prod9("qa9-c9", {ref:"ean:"+ean}); a.etiquetaOk = revisionEtiqueta(a, ["maní"], []); guardar("alimentos");
        const pr = (tam, u) => { const x = normalizaProductoSW({tienda:"Jumbo", url:"https://qa9.invalid/p", nombre: a.nombre, marca:"Marca QA9", ean, precio:1990, tam, u, disp:1}); const prev = SW; SW = {items:[x]};
          try{ return __rutas9(a, x); } finally { SW = prev; if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); } };
        return {abc: pr("abc", "g"), cero: pr(0, "g"), neg: pr(-5, "g"), lb: pr(500, "lb"), ok: pr(500, "g")}; }`,
      n(5, r=>["abc","cero","neg","lb"].every(k=>enTodas(r[k], false)) && enTodas(r.ok, true)));
    await caso("AUD9.A9c contrato numérico ESTRICTO de la presentación: «500abc», «5e2», «500 g», true y [500] no son 500 g (la revisión de 500 g no vale). Controles: 500 y «500» (texto solo con dígitos) sí",
      `()=>{ __h9({al:["maní"]}); const a = __prod9("qa9-c10", {ref:"ean:7800000009041"}); a.etiquetaOk = revisionEtiqueta(a, ["maní"], []); guardar("alimentos");
        const v = c => { const b = JSON.parse(JSON.stringify(a)); b.envase = {cant: c, u:"g"}; return evidenciaRevision(b).valida; };
        return {abc: v("500abc"), exp: v("5e2"), txt: v("500 g"), bool: v(true), arr: v([500]), num: v(500), str: v("500")}; }`,
      n(7, r=>["abc","exp","txt","bool","arr"].every(k=>r[k]===false) && r.num===true && r.str===true));
    // ── R20-AUD-09 sin sobre-bloqueo (regresión de la primera versión, encontrada en la regresión completa: ETQ-R12 B.5 y UI) ──
    await caso("AUD9.A9d la tienda publica HOY, con el MISMO código, 500 g y 1 kg: la revisión de 500 g sigue valiendo para el envase de 500 g en las 6 rutas; el de 1 kg es otro producto: las rutas de ese producto (tarjeta, filtro, compra, ficha) no lo ofrecen y las del alimento (directo, sustituto) sí. Si con ese código publica SOLO 1 kg, la revisión de 500 g no vale en ninguna ruta",
      `()=>{ __h9({al:["maní"]}); const ean = "7800000009043"; const a = __prod9("qa9-c12", {ref:"ean:"+ean}); a.etiquetaOk = revisionEtiqueta(a, ["maní"], []); guardar("alimentos");
        const nx = tam => normalizaProductoSW({tienda:"Jumbo", url:"https://qa9.invalid/p" + tam, nombre: a.nombre, marca:"Marca QA9", ean, precio: 1990*tam/500, tam, u:"g", disp:1});
        const corre = (items, x) => { const prev = SW; SW = {items}; try{ return __rutas9(a, x); } finally { SW = prev; if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); } };
        const x5 = nx(500), x10 = nx(1000);
        return {ambos: corre([x5, x10], x5), ambos1kg: corre([x5, x10], x10), solo1kg: corre([x10], x10)}; }`,
      n(3, r=>enTodas(r.ambos, true) && enTodas(r.solo1kg, false) && r.ambos1kg && r.ambos1kg.directo===true && r.ambos1kg.sustituto===true
        && ["tarjeta","filtro","compra","ficha"].every(k=>r.ambos1kg[k]===false)));
    // ── AUD9-N1 (hallazgo propio, misma causa que R20-AUD-05): la lista declarada solo responde por lo que DECLARA ──
    await caso("AUD9.A11 alergia a sulfitos: «avena, pasas», «frutas secas, avena», «huesillos, agua, azúcar» y «lechuga, vinagre de vino, aceite» NO son compatibles (cada uno nombra un ingrediente que suele llevar sulfitos y no dice su composición) y el motivo nombra los sulfitos. Controles: «avena, pasas (uva)» (lo declarado manda), «avena, manzana» en un plato llamado «Postre de pasas» y «frutas secas, avena» con una exclusión «carne seca» → compatibles",
      `()=>({pasas: __pp9("Preparación QA9", "avena, pasas", SULF), fsec: __pp9("Preparación QA9", "frutas secas, avena", SULF), hues: __pp9("Preparación QA9", "huesillos, agua, azúcar", SULF),
        vin: __pp9("Preparación QA9", "lechuga, vinagre de vino, aceite", SULF), cPasas: __pp9("Preparación QA9", "avena, pasas (uva)", SULF), cNom: __pp9("Postre de pasas QA9", "avena, manzana", SULF),
        cCarne: __pp9("Preparación QA9", "frutas secas, avena", {ex:["carne seca"]})})`.replace(/SULF/g, J(SULF)),
      n(7, r=>["pasas","fsec","hues","vin"].every(k=>desc(r[k], "sulfitos")) && comp(r.cPasas) && comp(r.cNom) && comp(r.cCarne)));
    // ── R20-AUD-01 · la palabra que la app no conoce no se da por segura (en 9bacad6 los diminutivos de pan pasaban con alergia al trigo) ──
    await caso("AUD9.A13 alergia al trigo: «palta, hallullita», «palta, marraquetita», «palta, empanadita» y «palta, galletitas» NO son compatibles (la app no conoce la palabra: no la da por segura). Controles: «palta, queso» compatible y «palta, pancito» contiene trigo",
      `()=>({hal: __pp9("Preparación QA9", "palta, hallullita", {al:["trigo"]}), mar: __pp9("Preparación QA9", "palta, marraquetita", {al:["trigo"]}), emp: __pp9("Preparación QA9", "palta, empanadita", {al:["trigo"]}),
        gal: __pp9("Preparación QA9", "palta, galletitas", {al:["trigo"]}), queso: __pp9("Preparación QA9", "palta, queso", {al:["trigo"]}), pan: __pp9("Preparación QA9", "palta, pancito", {al:["trigo"]})})`,
      n(6, r=>["hal","mar","emp","gal"].every(k=>noComp(r[k])) && comp(r.queso) && inc(r.pan, "trigo")));
    // ── control del vocabulario estricto (R20-AUD-01): las listas caseras reales NO quedan «no se sabe qué es» ──
    await caso("AUD9.A12 CONTROL del vocabulario estricto: 8 listas caseras reales (cazuela, porotos granados, charquicán, ensalada, salteado, queque de avena, pescado al horno, leche con frutas) con una exclusión «cilantro» → todas compatibles; con «xyzqua» agregado, la misma lista queda sin confirmar",
      `()=>{ const L = ["pollo, papas, zapallo, choclo, zanahoria, cebolla, ajo, comino, sal, aceite", "porotos granados, choclo, zapallo, albahaca, cebolla, pimentón, aceite, sal",
          "carne molida, papas, zapallo, cebolla, ajo, ají de color, sal", "lechuga, tomate, pepino, palta, limón, aceite de oliva, sal", "pollo salteado, pimiento, brócoli, champiñones, ajo, sal",
          "avena, huevos, azúcar, aceite, polvo de hornear (bicarbonato, ácido cítrico, almidón de maíz), canela", "merluza horneada, papas cocidas, limón, perejil, sal", "leche, plátano, frutillas, frutas secas, avena"];
        const r = {}; L.forEach((l, i)=>{ r["l" + i] = __pp9("Preparación QA9", l, {ex:["cilantro"]}); }); r.neg = __pp9("Preparación QA9", L[0] + ", xyzqua", {ex:["cilantro"]}); return r; }`,
      n(9, r=>Object.keys(r).filter(k=>k!=="neg").every(k=>comp(r[k])) && desc(r.neg)));
    // ── D16-01 (mantener y verificar con interacciones REALES en los formularios) ──
    await paso(cs, "AUD9.A10 D16-01 por el FORMULARIO real: al escribir en las alergias del titular «kiwi, xyzqua» se muestra «Protegido … kiwi» y «No reconocí «xyzqua»»; en el formulario de un integrante, «maní, frutlla» muestra la lectura «frutilla» y «choclo» en «No come» queda excluido; al guardar, esas restricciones protegen de verdad (receta con frutilla: contiene frutilla; con choclo: tiene choclo) y con lo no reconocido el «Arroz QA9» queda sin confirmar. Control: corregidas por los mismos formularios, el arroz pasa a compatible y la frutilla sigue protegida", async ()=>{
      await pag.evaluate(()=>{ __h9({}); SUBVISTA = null; ir("perfil"); render(); });
      const sel = '[data-prefs-texto="alergias"]'; await pag.waitForSelector(sel, {timeout:10000});
      await pag.fill(sel, "kiwi, xyzqua"); await pag.press(sel, "Tab"); await pag.waitForTimeout(80);
      const tit = await pag.evaluate(()=>{ const d = document.querySelector('[data-lectura-de="alergias"]'); const t = q => { const e = d && d.querySelector(q); return e ? e.textContent.replace(/\s+/g, " ").trim() : null; };
        return {prot: t("[data-lectura-protegido]"), no: t("[data-lectura-no]")}; });
      await pag.evaluate(()=>modalMiembro()); await pag.waitForSelector("#mi-alergias", {timeout:10000});
      await pag.fill("#mi-nombre", "Integrante QA9 formulario"); await pag.fill("#mi-edad", "30");
      await pag.fill("#mi-alergias", "maní, frutlla"); await pag.fill("#mi-excluye", "choclo"); await pag.waitForTimeout(80);
      const mi = await pag.evaluate(()=>{ const t = (k, q) => { const d = document.querySelector('[data-lectura-de="' + k + '"]'), e = d && d.querySelector(q); return e ? e.textContent.replace(/\s+/g, " ").trim() : null; };
        return {leido: t("mi-alergias", "[data-lectura-leido]"), excl: t("mi-excluye", "[data-lectura-protegido]")}; });
      await pag.click("#mi-guarda"); await pag.waitForSelector("#av-ok", {timeout:5000}); await pag.click("#av-ok"); await pag.waitForTimeout(120);
      const prot = await corre(pag, `()=>{ const f = (id, nombre, cat) => { S.alimentos = S.alimentos.filter(x=>x.id!==id).concat({id, nombre, cat, kcal:50, prot:1, carb:10, gras:0, fib:2}); __receta("qa9-rf" + id, "Plato QA9 form " + id, [{alim:id, g:80}], "Almuerzo");
          if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); const c = compatibilidad(receta("qa9-rf" + id)); return {estado: c.estado, motivos: c.motivosEstrictos.map(x=>sinTildes(x))}; };
        return {alergiasTitular: S.prefs.alergias.slice(), fru: f("qa9-ffru", "Frutilla", "Frutas"), cho: f("qa9-fcho", "Choclo", "Verduras"), arroz: f("qa9-farr", "Arroz QA9", "Cereales")}; }`);
      const ok = !!tit.prot && /kiwi/i.test(tit.prot) && !!tit.no && tit.no.includes("xyzqua") && !!mi.leido && /frutilla/i.test(mi.leido) && !!mi.excl && /choclo/i.test(mi.excl)
        && prot.alergiasTitular.some(x=>/kiwi/i.test(x)) && prot.fru.estado==="incompatible" && prot.fru.motivos.some(m=>/^contiene frutilla/.test(m)) && prot.cho.estado==="incompatible" && prot.cho.motivos.some(m=>/^tiene choclo/.test(m));
      // con «xyzqua» (no reconocida) y «frutlla» (leída de otra forma) NADA queda confirmado: el arroz sale «sin confirmar». El control
      // corrige las dos por los MISMOS formularios (titular: «kiwi»; integrante: «maní, frutilla»): el arroz pasa a compatible y la frutilla sigue protegida
      await pag.evaluate(()=>{ SUBVISTA = null; ir("perfil"); render(); }); await pag.waitForSelector(sel, {timeout:10000});
      await pag.fill(sel, "kiwi"); await pag.press(sel, "Tab"); await pag.waitForTimeout(80);
      const idM = await pag.evaluate(()=>(miembrosHogar().find(m=>m.nombre==="Integrante QA9 formulario")||{}).id);
      await pag.evaluate(id=>modalMiembro(id), idM); await pag.waitForSelector("#mi-alergias", {timeout:10000});
      await pag.fill("#mi-alergias", "maní, frutilla"); await pag.click("#mi-guarda"); await pag.waitForSelector("#av-ok", {timeout:5000}); await pag.click("#av-ok"); await pag.waitForTimeout(120);
      const ctl = await corre(pag, `()=>{ if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); const v = r => { const c = compatibilidad(receta(r)); return {estado: c.estado, motivos: c.motivosEstrictos.map(x=>sinTildes(x))}; };
        return {arroz: v("qa9-rfqa9-farr"), fru: v("qa9-rfqa9-ffru"), alergias: S.prefs.alergias.slice(), miembro: (miembrosHogar().find(m=>m.nombre==="Integrante QA9 formulario")||{}).alergias}; }`);
      const okCtl = prot.arroz.estado!=="compatible" && ctl.arroz.estado==="compatible" && ctl.fru.estado==="incompatible" && ctl.fru.motivos.some(m=>/^contiene frutilla/.test(m)) && ctl.alergias.join()==="kiwi";
      return {ok: ok && okCtl, det: {tit, mi, prot, ctl}}; });
    }catch(e){ cs.push({nombre:"error del grupo AUD9A", ok:false, clase:"FAIL", detalle:String(e && e.message || e).slice(0, 500)}); }
    const errores = E.errores.slice(); await cierra(E);
    cs.push({nombre:"AUD9A sin errores de página", ok: !errores.length, clase: errores.length ? "FAIL" : "PASS", detalle: errores.slice(0, 3)});
    return {checks: cs};
  }};
};
