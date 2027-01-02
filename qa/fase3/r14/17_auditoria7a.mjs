// AUDITORÍA 7 · BLOQUE A (R19-AUD-01..07; re-registro de R18-AUD-06, 18 y 19). Lo esperado sale de la REGLA del propietario
// (alergias y exclusiones obligatorias; lo que no se puede confirmar no se da por seguro; lo que sí se sabe no se esconde),
// escrito a mano en esta prueba: no se calcula con el código probado.
// Reglas de estas pruebas:
//  · cada caso cuenta sus escenarios (`todos(n, …)` exige el número EXACTO; vacío o incompleto = FAIL);
//  · cada bloqueo debe NOMBRAR la restricción esperada; cada estado se compara con un valor definido (nunca «no es null»);
//  · cada caso negativo tiene su control positivo independiente (otro alimento, otra frase, otra composición).
// Estados de seguridad: compatible · incompatible · desconocido (no se puede confirmar).
// Datos SINTÉTICOS.
export default h => {
  const {abre, paso, cierra} = h;
  const PREP = String.raw`
  window.__h7 = (o = {}) => { __adulto(); S.prefs.alergias = o.al || []; S.prefs.estilo = ""; S.prefs.disgustos = o.dis || [];
    S.prefs.miembros = (o.ex || o.mal) ? [{id:"qa7-m", nombre:"Integrante QA7", edad:35, sexo:"M", peso:60, alergias: o.mal || [], estilo:"", excluye: o.ex || []}] : [];
    sincronizaHogar(); guardar("prefs"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); };
  // estado de seguridad y motivos (sin tildes) de una receta con UN alimento. Si la versión probada no tiene «estado», se deduce
  // de los motivos con la misma regla escrita aquí (no la del código): «contiene/tiene/no es/trazas declaradas» = incompatible
  window.__est7 = c => c.estado || (!c.estricta ? "compatible" : (c.motivosEstrictos||[]).some(x=>/^(?:contiene |tiene |no es )/.test(x) || /^puede contener .*\(trazas declaradas/.test(x)) ? "incompatible" : "desconocido");
  window.__m7 = (alim, hog) => { __h7(hog); const id = "qa7-a";
    S.alimentos = S.alimentos.filter(x=>x.id!==id).concat(Object.assign({id, cat:"Otros", kcal:150, prot:8, carb:10, gras:5, fib:1}, alim)); guardar("alimentos");
    __receta("qa7-r", "Plato QA7", [{alim:id, g:80}], "Almuerzo"); guardar("recetas"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
    const c = compatibilidad(receta("qa7-r")); return {estado: __est7(c), motivos: (c.motivosEstrictos||[]).map(x=>sinTildes(x)), ok: c.ok}; };
  // receta con VARIOS alimentos (cada uno {nombre, cat, ingredientes…}) y un nombre de receta
  window.__mr7 = (nombreRec, alims, hog) => { __h7(hog); const ids = alims.map((a, i)=>"qa7-v" + i);
    S.alimentos = S.alimentos.filter(x=>!ids.includes(x.id)).concat(alims.map((a, i)=>Object.assign({id: ids[i], cat:"Otros", kcal:100, prot:3, carb:10, gras:2, fib:1}, a))); guardar("alimentos");
    __receta("qa7-rv", nombreRec, ids.map(id=>({alim:id, g:60})), "Almuerzo"); guardar("recetas"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
    const c = compatibilidad(receta("qa7-rv")); return {estado: __est7(c), motivos: (c.motivosEstrictos||[]).map(x=>sinTildes(x))}; };
  window.__p7 = (nombre, ing) => ({nombre, origen:"personal", ingredientes: ing});
  window.__lee7 = (x, tipo) => { const r = interpretaRestriccion(x, tipo); return {partes: r.partes.slice(), noRec: r.noReconocidas.slice(), leidas: r.leidas.map(l=>l.escrito + ">" + l.leido),
    dudas: (r.dudas||[]).slice(), entendida: r.entendida===undefined ? null : r.entendida}; };
  // EL MISMO alimento visto desde cada ruta (true = esa ruta lo ofrece como seguro para el hogar)
  window.__rutas7 = (a, x) => { if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); const it = {nombre: a.nombre, cat: a.cat};
    const c = compatibilidad({ing:[{alim:a.id, g:80}], pasos:[]});
    __receta("qa7-rr", "Plato rutas QA7", [{alim:a.id, g:80}], "Almuerzo"); guardar("recetas");
    return {recetario: !c.estricta, plan: puedeEntrarAlPlan("qa7-rr").ok, tarjeta: restriccionProductoMenu(it, x)===null, filtro: productoSeguro(a, x),
      compra: precioProductoSeguro({tienda:"Jumbo", alim:a.id, ean: x.ean || null, url: x.url || "", nombreProducto: x.nombre, marca: x.marca || "", tipo:"ref", unidad:"un", cant:1, precio:1990, envase: x.tam || null, envaseU: x.u || null}, a),
      sustituto: sustitutos("qa7-base", 100).some(o=>o.b.id===a.id)}; };
  window.__base7 = (a) => { S.alimentos = S.alimentos.filter(z=>z.id!==a.id && z.id!=="qa7-base").concat([{id:"qa7-base", nombre:"Avena QA7", cat: a.cat, kcal:380, prot:13, carb:60, gras:7, fib:10}, a]);
    guardar("alimentos"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); return alimento(a.id); };
  `;
  const corre = (pag, fn) => pag.evaluate(async ([P, f])=>{ (0,eval)(P); return await (0,eval)("(" + f + ")")(); }, [PREP, String(fn)]);
  const J = JSON.stringify, sinT = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const todos = (n, f) => r => !!r && typeof r==="object" && Object.keys(r).length===n && Object.values(r).every(f);
  // [resultado, estado esperado, palabra que el motivo debe nombrar (o null)]
  const cumple = ([r, est, x]) => !!r && typeof r.estado==="string" && r.estado===est
    && (est==="compatible" ? Array.isArray(r.motivos) && r.motivos.length===0
      : est==="incompatible" ? Array.isArray(r.motivos) && r.motivos.some(m=>new RegExp("^(?:contiene|tiene|puede contener) " + sinT(x)).test(m) || (x && m.includes(sinT(x))))
      : Array.isArray(r.motivos) && r.motivos.length > 0 && !r.motivos.some(m=>/^(?:contiene|tiene|no es) /.test(m)) && (!x || r.motivos.some(m=>m.includes(sinT(x)))));
  const caso7 = n => todos(n, cumple);
  const M = (alim, hog, est, x) => `[__m7(${J(alim)}, ${J(hog)}), ${J(est)}, ${J(x)}]`;
  const K = {nombre:"Kiwi", cat:"Frutas"}, FR = {nombre:"Frutilla", cat:"Frutas"}, MN = {nombre:"Maní", cat:"Frutos secos"}, MZ = {nombre:"Manzana", cat:"Frutas"},
    PA = {nombre:"Palta", cat:"Verduras"}, AR = {nombre:"Arroz", cat:"Cereales"}, PP = {nombre:"Papa", cat:"Verduras"}, HU = {nombre:"Huevo, entero", cat:"Huevos"},
    LE = {nombre:"Leche entera", cat:"Lácteos"}, ZA = {nombre:"Zanahoria", cat:"Verduras"}, CE = {nombre:"Cebolla", cat:"Verduras"};
  const SC = "restriccion sin confirmar";
  return {
  async "AUD7A-R19"(nav, base){
    const E = await abre(nav, base); const {pag} = E; const cs = [];
    const caso = async (nombre, fn, f) => paso(cs, nombre, async ()=>{ const r = await corre(pag, fn); return {ok: !!f(r), det: r}; });
    try{
    // ── R19-AUD-01 · las siete frases del mandato, cada una con su control positivo ──
    await caso("AUD7.A1a «Alergia kiwi más frutilla»: kiwi y frutilla incompatibles (nombrados); manzana y palta compatibles (4 escenarios)",
      `()=>({k: ${M(K, {al:["Alergia kiwi más frutilla"]}, "incompatible", "kiwi")}, f: ${M(FR, {al:["Alergia kiwi más frutilla"]}, "incompatible", "frutilla")},
        m: ${M(MZ, {al:["Alergia kiwi más frutilla"]}, "compatible", null)}, p: ${M(PA, {al:["Alergia kiwi más frutilla"]}, "compatible", null)}})`, caso7(4));
    await caso("AUD7.A1b «Alergia a la frutilla por contacto» y «Alergia muy severa al kiwi sin excepción»: protegen frutilla y kiwi; el otro fruto y la manzana compatibles (4 escenarios)",
      `()=>({f: ${M(FR, {al:["Alergia a la frutilla por contacto"]}, "incompatible", "frutilla")}, fk: ${M(K, {al:["Alergia a la frutilla por contacto"]}, "compatible", null)},
        k: ${M(K, {al:["Alergia muy severa al kiwi sin excepción"]}, "incompatible", "kiwi")}, kf: ${M(FR, {al:["Alergia muy severa al kiwi sin excepción"]}, "compatible", null)}})`, caso7(4));
    await caso("AUD7.A1c exclusiones «No puedo comer kiwi crudo» (kiwi y kiwi cocido excluidos), «No puedo consumir kiwi ni frutillas cocidas» (kiwi y frutilla), «No como arroz más papa» (arroz y papa); manzana compatible con cada una (10 escenarios)",
      `()=>({k1: ${M(K, {dis:["No puedo comer kiwi crudo"]}, "incompatible", "kiwi")}, k2: ${M({nombre:"Kiwi cocido", cat:"Frutas"}, {dis:["No puedo comer kiwi crudo"]}, "incompatible", "kiwi")},
        m1: ${M(MZ, {dis:["No puedo comer kiwi crudo"]}, "compatible", null)},
        k3: ${M(K, {ex:["No puedo consumir kiwi ni frutillas cocidas"]}, "incompatible", "kiwi")}, f3: ${M(FR, {ex:["No puedo consumir kiwi ni frutillas cocidas"]}, "incompatible", "frutilla")},
        m3: ${M(MZ, {ex:["No puedo consumir kiwi ni frutillas cocidas"]}, "compatible", null)},
        a4: ${M(AR, {dis:["No como arroz más papa"]}, "incompatible", "arroz")}, p4: ${M(PP, {dis:["No como arroz más papa"]}, "incompatible", "papa")},
        m4: ${M(MZ, {dis:["No como arroz más papa"]}, "compatible", null)}, pa4: ${M(PA, {dis:["No como arroz más papa"]}, "compatible", null)}})`, caso7(10));
    await caso("AUD7.A1d «Alergia a maní más frutllla»: maní incompatible; frutilla incompatible (leída con error de tipeo); manzana SIN CONFIRMAR (la lectura no está confirmada); control: «Alergia a maní» deja la manzana compatible (4 escenarios)",
      `()=>({m: ${M(MN, {al:["Alergia a maní más frutllla"]}, "incompatible", "mani")}, f: ${M(FR, {al:["Alergia a maní más frutllla"]}, "incompatible", "frutilla")},
        z: ${M(MZ, {al:["Alergia a maní más frutllla"]}, "desconocido", SC)}, c: ${M(MZ, {al:["Alergia a maní"]}, "compatible", null)}})`, caso7(4));
    await caso("AUD7.A1e una frase NO se da por entendida por tener una palabra conocida: «Alergia al kiwi xqzw» protege el kiwi y deja la manzana sin confirmar; «kiwi y otros» igual; «No tomo té» excluye el té y deja la manzana compatible (5 escenarios)",
      `()=>({k: ${M(K, {al:["Alergia al kiwi xqzw"]}, "incompatible", "kiwi")}, z: ${M(MZ, {al:["Alergia al kiwi xqzw"]}, "desconocido", SC)},
        o: ${M(MZ, {al:["kiwi y otros"]}, "desconocido", SC)}, t: ${M({nombre:"Té negro", cat:"Bebidas"}, {dis:["No tomo té"]}, "incompatible", "te")},
        tm: ${M(MZ, {dis:["No tomo té"]}, "compatible", null)}})`, caso7(5));
    await caso("AUD7.A1f la LECTURA de cada frase: entidades, palabras desconocidas y dudas separadas (7 frases del mandato + 3 controles)",
      `()=>{ const L = (x, t)=>__lee7(x, t); return {a: L("Alergia kiwi más frutilla","alergia"), b: L("Alergia a la frutilla por contacto","alergia"), c: L("Alergia muy severa al kiwi sin excepción","alergia"),
        d: L("No puedo comer kiwi crudo","exclusion"), e: L("No puedo consumir kiwi ni frutillas cocidas","exclusion"), f: L("Alergia a maní más frutllla","alergia"), g: L("No como arroz más papa","exclusion"),
        x: L("Alergia al kiwi xqzw","alergia"), y: L("arroz con leche","exclusion"), z: L("ninguna","alergia")}; }`,
      r => r && r.a.entendida===true && r.b.entendida===true && r.c.entendida===true && r.d.entendida===true && r.e.entendida===true && r.g.entendida===true
        && r.f.entendida===false && J(r.f.leidas)===J(["frutllla>frutilla"]) && r.f.noRec.length===0
        && r.x.entendida===false && J(r.x.noRec)===J(["xqzw"]) && r.y.entendida===true && r.y.partes.includes("arroz con leche") && !r.y.partes.includes("leche")
        && r.z.entendida===true && r.z.partes.length===0);
    // ── R19-AUD-02 · el catálogo editable no cambia en silencio las protecciones ──
    await caso("AUD7.A2 «lehce» protege la leche ANTES y DESPUÉS de agregar un alimento «Lehce QA7» (y al quitarlo): la receta con leche entera es incompatible las tres veces; el alimento «Lehce QA7» también; la manzana queda sin confirmar (la lectura por tipeo no se confirma) (7 escenarios)",
      `()=>{ const lm = () => __m7(${J(LE)}, {al:["lehce"]}); const r0 = lm(); const z0 = __m7(${J(MZ)}, {al:["lehce"]});
        S.alimentos = S.alimentos.filter(a=>a.id!=="qa7-lehce").concat({id:"qa7-lehce", nombre:"Lehce QA7", cat:"Otros", kcal:10, prot:0}); guardar("alimentos");
        const r1 = lm(); const z1 = __m7(${J(MZ)}, {al:["lehce"]}); const yo = (()=>{ const c = compatibilidad({nombre:"x", ing:[{alim:"qa7-lehce", g:50}], pasos:[]}); return {estado: __est7(c), motivos: c.motivosEstrictos.map(sinTildes)}; })();
        S.alimentos = S.alimentos.filter(a=>a.id!=="qa7-lehce"); guardar("alimentos"); const r2 = lm(); const z2 = __m7(${J(MZ)}, {al:["lehce"]});
        return {r0: [r0, "incompatible", "leche"], r1: [r1, "incompatible", "leche"], r2: [r2, "incompatible", "leche"], yo: [yo, "incompatible", "lehce"],
          z0: [z0, "desconocido", "${SC}"], z1: [z1, "desconocido", "${SC}"], z2: [z2, "desconocido", "${SC}"]}; }`, caso7(7));
    // ── R19-AUD-03 · desconocido ≠ compatible, en cada ruta ──
    await caso("AUD7.A3a restricción desconocida (🫕, «?», «alergia», «no sé», «lehce», «kiwi xqzw», «No como más de 2 huevos») → la manzana queda SIN CONFIRMAR, nunca compatible; controles: «ninguna» y «maní» la dejan compatible (9 escenarios)",
      `()=>({e: ${M(MZ, {al:["🫕"]}, "desconocido", SC)}, q: ${M(MZ, {al:["?"]}, "desconocido", SC)}, a: ${M(MZ, {al:["alergia"]}, "desconocido", SC)},
        n: ${M(MZ, {al:["no sé"]}, "desconocido", SC)}, t: ${M(MZ, {al:["lehce"]}, "desconocido", SC)}, p: ${M(MZ, {mal:["kiwi xqzw"]}, "desconocido", SC)},
        c: ${M(MZ, {ex:["No como más de 2 huevos"]}, "desconocido", SC)}, ok1: ${M(MZ, {al:["ninguna"]}, "compatible", null)}, ok2: ${M(MZ, {al:["maní"]}, "compatible", null)}})`, caso7(9));
    await caso("AUD7.A3b la misma regla en todas las rutas: con «🫕» en el hogar, la manzana no se ofrece como segura en recetario, plan, tarjeta de tienda/menú barato, filtro de productos, precio de compra ni sustituciones; sin restricciones sí en las seis; con «maní», la manzana (alimento simple) sí en recetario, plan y sustituciones (15 escenarios)",
      `()=>{ const a = __base7({id:"qa7-mz", nombre:"Manzana", cat:"Frutas", kcal:52, prot:0.3, carb:14, gras:0.2, fib:2.4});
        const x = {nombre:"Manzana QA7", tienda:"Jumbo", precio:990, url:"qa7://manzana"};
        __h7({al:["🫕"]}); const r1 = __rutas7(a, x); __h7({}); const r2 = __rutas7(a, x); __h7({al:["maní"]}); const r3 = __rutas7(a, x);
        return {r1, r2, r3}; }`,
      r => r && ["recetario","plan","tarjeta","filtro","compra","sustituto"].every(k=>r.r1[k]===false) && ["recetario","plan","tarjeta","filtro","compra","sustituto"].every(k=>r.r2[k]===true)
        && ["recetario","plan","sustituto"].every(k=>r.r3[k]===true));
    await caso("AUD7.A3c planificador con una restricción sin confirmar: no propone ninguna receta como segura y el estado no es «apto»; control: sin restricciones arma comidas (3 escenarios)",
      `async ()=>{ __adulto(); S.prefs.franjas = ["Desayuno","Almuerzo","Once","Cena"]; S.prefs.equipos = ["Cocina a gas","Sartén","Olla","Refrigerador","Hervidor","Horno","Congelador"]; S.prefs.bienvenida = {hecho:true};
        if(!window.__p7listo){ await new Promise(ok=>preparaPlanificador(ok)); window.__p7listo = true; }
        const arma = al => { __h7({al}); S.prefs.gastos = []; S.compras = {marcados:[], quitados:[], compromisos:[]}; S.despensa = []; S.plan = {}; S.prefs.presupuesto = 80000; S.prefs.sinLimite = false;
          guardar("prefs","compras","plan","despensa"); COMPRA_MEMO = null; const r = planificaSemana("equilibrado"); S.plan = r.plan; S.prefs.ultimoPlan = anotaCaja(r.resumen); guardar("plan","prefs"); COMPRA_MEMO = null;
          const e = estadoPlanActual(); return {n: Object.values(S.plan||{}).filter(s=>s && s.rec).length, estado: e && e.estado, avisos: (e && e.avisos || []).join(" | ")}; };
        return {des: arma(["🫕"]), ok: arma([])}; }`,
      r => r && r.des.n===0 && typeof r.des.estado==="string" && r.des.estado!=="apto" && r.ok.n > 0);
    await caso("AUD7.A3d D16-01: bajo el campo de alergias se muestra lo que la app entendió (protegido, no reconocido, leído como); el integrante también (4 escenarios)",
      `()=>{ __h7({al:["Alergia a maní más frutllla", "🫕"]}); ir("perfil"); render(); const d = document.querySelector('[data-lectura-de="alergias"]'); const t = d ? d.textContent : null;
        const inp = document.querySelector('[data-prefs-texto="alergias"]'); let t2 = null; if(inp){ inp.value = "kiwi, xqzw"; inp.dispatchEvent(new Event("input", {bubbles:true})); t2 = d ? d.textContent : null; }
        __h7({}); return {t, t2, prot: !!(d && d.querySelector("[data-lectura-protegido]")), no: !!(d && d.querySelector("[data-lectura-no]"))}; }`,
      r => r && typeof r.t==="string" && /Protegido/.test(r.t) && /man[ií]/.test(r.t) && /frutilla/.test(r.t) && /Leí «frutllla» como «frutilla»/.test(r.t) && /No reconocí «🫕»/.test(r.t)
        && typeof r.t2==="string" && /kiwi/.test(r.t2) && /No reconocí «xqzw»/.test(r.t2));
    // ── R19-AUD-04 · contrato de composición de la lista de ingredientes ──
    await caso("AUD7.A4 lista de ingredientes: «Arroz, sin información», «Arroz, condimentos de la abuela», «Arroz, mezcla de especias», «Arroz, sabor natural» NO son una lista completa (preparación sin confirmar con una exclusión); controles «Arroz, sal, aceite», «Arroz, especias (pimienta, comino)», «Arroz, mezcla de arroz y quínoa» sí (7 escenarios)",
      `()=>({a: ${M({nombre:"Preparación QA7", origen:"personal", ingredientes:"Arroz, sin información"}, {dis:["cilantro"]}, "desconocido", "composicion")},
        b: ${M({nombre:"Preparación QA7", origen:"personal", ingredientes:"Arroz, condimentos de la abuela"}, {dis:["cilantro"]}, "desconocido", "composicion")},
        c: ${M({nombre:"Preparación QA7", origen:"personal", ingredientes:"Arroz, mezcla de especias"}, {dis:["cilantro"]}, "desconocido", "composicion")},
        d: ${M({nombre:"Preparación QA7", origen:"personal", ingredientes:"Arroz, sabor natural"}, {dis:["cilantro"]}, "desconocido", "composicion")},
        e: ${M({nombre:"Preparación QA7", origen:"personal", ingredientes:"Arroz, sal, aceite"}, {dis:["cilantro"]}, "compatible", null)},
        f: ${M({nombre:"Preparación QA7", origen:"personal", ingredientes:"Arroz, especias (pimienta, comino)"}, {dis:["cilantro"]}, "compatible", null)},
        g: ${M({nombre:"Preparación QA7", origen:"personal", ingredientes:"Arroz, mezcla de arroz y quínoa"}, {dis:["cilantro"]}, "compatible", null)}})`, caso7(7));
    // ── R19-AUD-05 · origen personal no salta la revisión de etiqueta de un producto ──
    await caso("AUD7.A5 producto envasado guardado con origen «personal» (de una importación antigua, editado a mano o restaurado de un respaldo) necesita su etiqueta: con marca, con código de barras, con enlace de tienda, «envasado», tras editar y tras restaurar → sin confirmar; control: preparación casera con su lista completa → compatible (7 escenarios)",
      `()=>{ const g = {origen:"personal", nombre:"Avena tostada", ingredientes:"avena, azúcar, aceite de maravilla"}   /* auditoría 10 (R21-AUD-04): «aceite» a secas ya no es una lista completa para el maní */, al = {al:["maní"]}, R = (o)=>__m7(Object.assign({}, g, o), al);
        const ed = (()=>{ __m7(g, al); const a = alimento("qa7-a"); a.marca = "Marca QA7"; guardar("alimentos"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); const c = compatibilidad(receta("qa7-r")); return {estado: __est7(c), motivos: c.motivosEstrictos.map(sinTildes)}; })();
        const re = (()=>{ __m7(Object.assign({}, g, {marca:"Marca QA7"}), al); S.alimentos = JSON.parse(JSON.stringify(S.alimentos)); guardar("alimentos"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); const c = compatibilidad(receta("qa7-r")); return {estado: __est7(c), motivos: c.motivosEstrictos.map(sinTildes)}; })();
        return {marca: [R({marca:"Marca QA7"}), "desconocido", "envasado"], ean: [R({ref:"ean:7800000000017"}), "desconocido", "envasado"], url: [R({url:"https://www.jumbo.cl/galletas-qa7"}), "desconocido", "envasado"],
          env: [R({envasado:true}), "desconocido", "envasado"], editado: [ed, "desconocido", "envasado"], restaurado: [re, "desconocido", "envasado"], casera: [R({}), "compatible", null]}; }`, caso7(7));
    // ── R19-AUD-06 · nombres chilenos, preparaciones cuya receta varía, sulfitos ──
    /* auditoría 9 (R20-AUD-05): lo HABITUAL de un plato sin composición declarada sale «puede contener X («plato» suele llevarlo…)», no «contiene» (eso es solo lo declarado); sigue siendo la regla de ESA alergia y la receta sigue sin ser compatible. Ver qa/fase3/regresion_r14/auditoria_9/CAMBIOS_PRUEBAS_HISTORICAS.md */
    await caso("AUD7.A6a «Alergia a la clara»: el huevo entero es incompatible; «yema» igual; la manzana compatible. «Tortilla de papa» (plato sin composición declarada) queda sin confirmar porque suele llevar huevo (no «contiene»); la manzana con alergia al huevo compatible (5 escenarios)",
      `()=>({c: ${M(HU, {al:["Alergia a la clara"]}, "incompatible", "clara")}, y: ${M(HU, {al:["yema"]}, "incompatible", "yema")}, m: ${M(MZ, {al:["Alergia a la clara"]}, "compatible", null)},
        t: ${M({nombre:"Tortilla de papa", cat:"Otros"}, {al:["huevo"]}, "desconocido", "huevo")}, mh: ${M(MZ, {al:["huevo"]}, "compatible", null)}})`, caso7(5));
    await caso("AUD7.A6b sin suponer la receta: «Tortilla de zanahoria» SIN composición → sin confirmar (no «contiene»); hecha con zanahoria y huevo → incompatible; con zanahoria y cebolla → compatible. Humitas: sin lista → sin confirmar; con lista sin lácteos → compatible; con mantequilla → incompatible (6 escenarios)",
      `()=>({t0: ${M({nombre:"Tortilla de zanahoria", cat:"Otros"}, {al:["huevo"]}, "desconocido", null)},
        t1: [__mr7("Tortilla de zanahoria", [${J(ZA)}, ${J(HU)}], {al:["huevo"]}), "incompatible", "huevo"], t2: [__mr7("Tortilla de zanahoria", [${J(ZA)}, ${J(CE)}], {al:["huevo"]}), "compatible", null],
        h0: ${M({nombre:"Humitas", cat:"Otros"}, {al:["leche"]}, "desconocido", null)}, h1: ${M({nombre:"Humitas", origen:"personal", ingredientes:"choclo, cebolla, albahaca, sal"}, {al:["leche"]}, "compatible", null)},
        h2: ${M({nombre:"Humitas", origen:"personal", ingredientes:"choclo, cebolla, mantequilla, sal"}, {al:["leche"]}, "incompatible", "leche")}})`, caso7(6));
    await caso("AUD7.A6c mariscos chilenos: con alergia a los «mariscos», piure, erizo y picaroco son incompatibles; con alergia a los «crustáceos» el picaroco sí y el piure no (es un tunicado); «No como piure» excluye el piure y no el choclo (7 escenarios)",
      `()=>({p: ${M({nombre:"Piure", origen:"personal", ingredientes:"piure"}, {al:["mariscos"]}, "incompatible", "mariscos")}, e: ${M({nombre:"Erizos", origen:"personal", ingredientes:"erizo, limón"}, {al:["mariscos"]}, "incompatible", "mariscos")},
        k: ${M({nombre:"Picaroco al vapor", origen:"personal", ingredientes:"picaroco, sal"}, {al:["mariscos"]}, "incompatible", "mariscos")},
        kc: ${M({nombre:"Picaroco al vapor", origen:"personal", ingredientes:"picaroco, sal"}, {al:["crustáceos"]}, "incompatible", "crustaceos")},
        pc: ${M({nombre:"Piure", origen:"personal", ingredientes:"piure"}, {al:["crustáceos"]}, "compatible", null)},
        xp: ${M({nombre:"Piure", origen:"personal", ingredientes:"piure"}, {dis:["No como piure"]}, "incompatible", "piure")}, xc: ${M({nombre:"Choclo", cat:"Verduras"}, {dis:["No como piure"]}, "compatible", null)}})`, caso7(7));
    await caso("AUD7.A6d sulfitos: «sulfitos» y «metabisulfito de sodio» protegen un alimento con metabisulfito; la sal (cloruro de sodio) NO se bloquea por la palabra «sodio»; pasas sin lista → sin confirmar (4 escenarios)",
      `()=>({s: ${M({nombre:"Uvas en conserva QA7", origen:"personal", ingredientes:"uva, agua, metabisulfito de sodio"}, {al:["sulfitos"]}, "incompatible", "sulfitos")},
        m: ${M({nombre:"Uvas en conserva QA7", origen:"personal", ingredientes:"uva, agua, metabisulfito de sodio"}, {al:["metabisulfito de sodio"]}, "incompatible", "metabisulfito")},
        sal: ${M({nombre:"Sal de mar", origen:"personal", ingredientes:"cloruro de sodio"}, {al:["metabisulfito de sodio"]}, "compatible", null)},
        pas: ${M({nombre:"Pasas", cat:"Frutas"}, {al:["sulfitos"]}, "desconocido", null)}})`, caso7(4));
    // ── R19-AUD-07 · nombres ambiguos, en las dos direcciones ──
    await caso("AUD7.A7a leche de coco: con alergia a la leche, la leche de coco casera (coco y agua) es compatible; una receta con leche de coco Y leche entera es incompatible; la leche de coco ENVASADA sin revisar queda sin confirmar; con «No como coco» y «No como leche de coco» se excluye; «No como leche de coco» no excluye la leche entera (6 escenarios)",
      `()=>({c: ${M({nombre:"Leche de coco", origen:"personal", ingredientes:"coco, agua"}, {al:["leche"]}, "compatible", null)},
        cl: [__mr7("Postre QA7", [{nombre:"Leche de coco", origen:"personal", ingredientes:"coco, agua"}, ${J(LE)}], {al:["leche"]}), "incompatible", "leche"],
        env: ${M({nombre:"Leche de coco", marca:"Marca QA7", ingredientes:"extracto de coco, agua"}, {al:["leche"]}, "desconocido", null)},
        xc: ${M({nombre:"Leche de coco", origen:"personal", ingredientes:"coco, agua"}, {dis:["No como coco"]}, "incompatible", "coco")},
        xlc: ${M({nombre:"Leche de coco", origen:"personal", ingredientes:"coco, agua"}, {dis:["No como leche de coco"]}, "incompatible", "leche de coco")},
        xle: ${M(LE, {dis:["No como leche de coco"]}, "compatible", null)}})`, caso7(6));
    await caso("AUD7.A7b nuez moscada, pan-fried, mantequilla de maní, leche de tigre y queso de cabeza: sin falsos positivos y sin perder lo que sí tienen (10 escenarios)",
      `()=>({nm: ${M({nombre:"Nuez moscada", origen:"personal", ingredientes:"nuez moscada"}, {al:["frutos secos"]}, "compatible", null)},
        nu: ${M({nombre:"Nueces", origen:"personal", ingredientes:"nueces"}, {al:["frutos secos"]}, "incompatible", "frutos secos")},
        xnm: ${M({nombre:"Nuez moscada", origen:"personal", ingredientes:"nuez moscada"}, {dis:["No como nuez moscada"]}, "incompatible", "nuez moscada")},
        pf: ${M({nombre:"Chuleta de cerdo", nombreOriginal:"Pork, chop, pan-fried", origen:"personal", ingredientes:"cerdo, sal"}, {al:["trigo"]}, "compatible", null)},
        pb: ${M({nombre:"Pan frito", origen:"personal", ingredientes:"pan, aceite"}, {al:["trigo"]}, "incompatible", "trigo")},
        mm: ${M({nombre:"Mantequilla de maní", origen:"personal", ingredientes:"maní, sal"}, {al:["leche"]}, "compatible", null)},
        mmm: ${M({nombre:"Mantequilla de maní", origen:"personal", ingredientes:"maní, sal"}, {al:["maní"]}, "incompatible", "mani")},
        lt: ${M({nombre:"Leche de tigre", origen:"personal", ingredientes:"pescado, limón, cebolla"}, {al:["leche"]}, "compatible", null)},
        ltp: ${M({nombre:"Leche de tigre", origen:"personal", ingredientes:"pescado, limón, cebolla"}, {al:["pescado"]}, "incompatible", "pescado")},
        qc: ${M({nombre:"Queso de cabeza", origen:"personal", ingredientes:"cerdo, sal, especias (pimienta)"}, {al:["leche"]}, "compatible", null)}})`, caso7(10));
    } finally { await cierra(E); }
    return {checks: cs};
  }};
};
