// 14.ª ronda · AUDITORÍA 6 (mandato de estabilización, hallazgos R18-AUD-NN). Cada caso: lo esperado sale de la REGLA del
// propietario (alergias y exclusiones obligatorias; lo que sí se puede asegurar no se esconde), no del código probado.
// Reglas de estas pruebas (bloque H del mandato):
//  · cada caso cuenta sus escenarios: `todos()` exige el número EXACTO de escenarios previstos (vacío o incompleto = FAIL);
//  · un bloqueo vale solo si un motivo NOMBRA la restricción esperada (no basta «contiene algo»);
//  · cada caso adverso tiene su control positivo independiente.
// Datos SINTÉTICOS.
export default h => {
  const {abre, paso, cierra} = h;
  const PREP = String.raw`
  window.__h6 = (o = {}) => { __adulto(); S.prefs.alergias = o.al || []; S.prefs.estilo = ""; S.prefs.disgustos = o.dis || [];
    S.prefs.miembros = (o.ex || o.mal) ? [{id:"qa6-m", nombre:"Integrante QA6", edad:35, sexo:"M", peso:60, alergias: o.mal || [], estilo:"", excluye: o.ex || []}] : [];
    sincronizaHogar(); guardar("prefs"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); };
  // motivos estrictos (sin tildes, en minúscula) de una receta con un solo alimento; [] = compatible
  window.__m6 = (alim, hog) => { __h6(hog); const id = "qa6-a";
    S.alimentos = S.alimentos.filter(x=>x.id!==id).concat(Object.assign({id, cat:"Otros", kcal:150, prot:8, carb:10, gras:5, fib:1}, alim));
    __receta("qa6-r", "Plato QA6", [{alim:id, g:80}], "Almuerzo"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
    const c = compatibilidad(receta("qa6-r")); return c.estricta ? (c.motivosEstrictos||[]).map(x=>sinTildes(x)) : []; };
  window.__p6 = ing => ({nombre:"Preparación casera QA6", origen:"personal", ingredientes: ing});
  // una entrada REAL del catálogo copiada a una receta (como lo hace la persona): motivos estrictos con la restricción dada
  window.__cat6 = async (ref, hog) => { await new Promise(ok=>cargaCatalogo(()=>ok())); const x = catPorId(ref); if(!x) return ["sin catálogo"];
    __h6(hog); S.alimentos = S.alimentos.filter(a=>a.ref!==ref); const id = desdeCatalogo(x); __receta("qa6-rc", "Plato QA6 catálogo", [{alim:id, g:80}], "Almuerzo");
    if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); const c = compatibilidad(receta("qa6-rc")); return c.estricta ? (c.motivosEstrictos||[]).map(x=>sinTildes(x)) : []; };
  // EL MISMO producto concreto visto desde cada pantalla (true = esa pantalla lo ofrece como seguro para el hogar):
  //  directo = receta/planificador · tarjeta = tarjeta de la tienda, menú por tienda y menú barato (restriccionProductoMenu)
  //  filtro = productos de la tienda para el precio de referencia y las opciones de compra (productoSeguro)
  //  compra = precio guardado de ese producto, recomendación de compra (precioProductoSeguro) · ficha = ítem con ref (restriccionProducto)
  //  sustituto = aparece entre las sustituciones de otro alimento de su categoría (sustitutos)
  window.__rutas6 = (a, x) => { if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); const it = {nombre: a.nombre, cat: a.cat};
    const c = compatibilidad({ing:[{alim:a.id, g:80}], pasos:[]});
    return {directo: !c.estricta, tarjeta: restriccionProductoMenu(it, x)===null, filtro: productoSeguro(a, x),
      compra: precioProductoSeguro({tienda:"Jumbo", alim:a.id, ean: x.ean || null, url: x.url || "", nombreProducto: x.nombre, marca: x.marca || "", tipo:"ref", unidad:"un", cant:1, precio:1990, envase: x.tam || null, envaseU: x.u || null}, a),
      ficha: restriccionProducto({ref: a.ref, nombre: a.nombre, cat: a.cat})===null, sustituto: sustitutos("qa6-base", 100).some(o=>o.b.id===a.id)}; };
  window.__prod6 = (id, o) => { S.alimentos = S.alimentos.filter(z=>z.id!==id && z.id!=="qa6-base").concat([{id:"qa6-base", nombre:"Avena QA6", cat:"Abarrotes", kcal:380, prot:13, carb:60, gras:7, fib:10},
      Object.assign({id, nombre:"Galletas QA6 de avena", marca:"Marca QA6", cat:"Abarrotes", envase:{cant:500, u:"g"}, ingredientes:"avena, azúcar, harina de trigo", kcal:450, prot:7, carb:70, gras:15, fib:3}, o)]);
    guardar("alimentos"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); return alimento(id); };
  // planificador: hogar de una persona, cuatro comidas, presupuesto $80.000 (bloque E)
  window.__e6 = async (perfil) => { __adulto(); Object.assign(S.perfil, {objetivo:"mantener", kcalManual:"", protManual:"", fuerza:"no", etapa:""}, perfil || {});
    S.prefs.franjas = ["Desayuno","Almuerzo","Once","Cena"]; S.prefs.miembros = []; S.prefs.alergias = []; S.prefs.estilo = ""; S.prefs.disgustos = []; sincronizaHogar();
    S.prefs.equipos = ["Cocina a gas","Sartén","Olla","Refrigerador","Hervidor","Horno","Congelador"]; S.prefs.bienvenida = {hecho:true};
    if(!window.__e6listo){ await new Promise(ok=>preparaPlanificador(ok)); window.__e6listo = true; }
    S.prefs.gastos = []; S.compras = {marcados:[], quitados:[], compromisos:[]}; S.despensa = []; S.plan = {}; S.prefs.presupuesto = 80000; S.prefs.sinLimite = false; S.prefs.presOrigen = null;
    guardar("perfil","prefs","compras","plan","despensa"); COMPRA_MEMO = null; if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); };
  window.__arma6 = () => { const r = planificaSemana("equilibrado"); S.plan = r.plan; S.prefs.ultimoPlan = anotaCaja(r.resumen); guardar("plan","prefs"); COMPRA_MEMO = null; return r; };
  window.__est6 = () => { const e = estadoPlanActual(); const d = document.createElement("div"); d.innerHTML = textoResumenPlan(S.prefs.ultimoPlan) || "";
    return {estado: e && e.estado, aprobado: e ? !!e.aprobado : null, valido: e ? e.valido : null, motivos: e ? e.motivosValidez : null, ep: e && e.estadosPlan,
      noValido: !!d.querySelector("[data-plan-no-valido]"), completoUI: (d.querySelector("[data-estados-plan]")||{dataset:{}}).dataset.completo || null, comidas: Object.values(S.plan||{}).filter(x=>x && x.rec).length}; };
  `;
  const corre = (pag, fn) => pag.evaluate(async ([P, f])=>{ (0,eval)(P); return await (0,eval)("(" + f + ")")(); }, [PREP, String(fn)]);
  const J = JSON.stringify, sinT = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  // escenario bloqueado POR la restricción esperada: algún motivo empieza con «contiene X» o «tiene X» (X = lo esperado)
  const porR = (ms, x) => Array.isArray(ms) && ms.some(m=>new RegExp("^(?:contiene|tiene) " + sinT(x)).test(m));
  const compat = ms => Array.isArray(ms) && ms.length===0;
  // n = número de escenarios previstos: si falta uno (o sobra), FAIL
  const todos = (n, f) => r => Object.keys(r).length===n && Object.values(r).every(f);
  const caso6 = (n, esp) => todos(n, ([ms, x])=>esp==="bloquea" ? porR(ms, x) : compat(ms));
  // cada escenario: [motivos, restricción que debe nombrarse]
  const B = (alim, hog, x) => `[__m6(${J(alim)}, ${J(hog)}), ${J(x)}]`;
  const K = {nombre:"Kiwi", cat:"Frutas"}, FR = {nombre:"Frutilla", cat:"Frutas"}, M = {nombre:"Maní", cat:"Frutos secos"}, L = {nombre:"Leche entera", cat:"Lácteos"},
    PA = {nombre:"Palta", cat:"Verduras"}, MZ = {nombre:"Manzana", cat:"Frutas"}, AR = {nombre:"Arroz", cat:"Cereales"}, PP = {nombre:"Papa", cat:"Verduras"};
  return {
  async "AUD6A-R14"(nav, base){
    const E = await abre(nav, base); const {pag} = E; const cs = [];
    const caso = async (nombre, fn, f) => paso(cs, nombre, async ()=>{ const r = await corre(pag, fn); return {ok: !!f(r), det: r}; });
    try{
    // ── R18-AUD-01 · frases, paréntesis y «alérgico/a» que no protegían (lista cerrada de frases) ──
    await caso("AUD6.A1 alergia «Alergia (kiwi)», «Alergia al kiwi (y frutilla)» ×2, «Alérgico/a al kiwi», «Alergia al kiwi y a la frutilla» ×2, «No tolero alimentos con kiwi» → bloquean nombrando kiwi o frutilla (7 escenarios)",
      `()=>({a: ${B(K, {al:["Alergia (kiwi)"]}, "kiwi")}, b: ${B(K, {al:["Alergia al kiwi (y frutilla)"]}, "kiwi")}, c: ${B(FR, {al:["Alergia al kiwi (y frutilla)"]}, "frutilla")},
        d: ${B(K, {al:["Alérgico/a al kiwi"]}, "kiwi")}, e: ${B(K, {al:["Alergia al kiwi y a la frutilla"]}, "kiwi")}, f: ${B(FR, {al:["Alergia al kiwi y a la frutilla"]}, "frutilla")},
        g: ${B(K, {al:["No tolero alimentos con kiwi"]}, "kiwi")}})`, caso6(7, "bloquea"));
    // ── R18-AUD-02 · alias del mismo alérgeno ──
    await caso("AUD6.A2 alias: «Cacahuete» → maní; «Soja» → tofu; «Ajonjolí» → tahini; «caseína» → queso; «lactoalbúmina» → leche; «lactoglobulina» → yogur; alergia leche con ingrediente «lactoalbúmina»; alergia huevo con «lisozima» (8)",
      `()=>({a: ${B(M, {al:["Cacahuete"]}, "cacahuete")}, b: ${B({nombre:"Tofu", cat:"Legumbres"}, {al:["Soja"]}, "soja")}, c: ${B({nombre:"Tahini", cat:"Otros"}, {al:["Ajonjolí"]}, "ajonjoli")},
        d: ${B({nombre:"Queso gauda", cat:"Lácteos"}, {al:["caseína"]}, "caseina")}, e: ${B(L, {al:["lactoalbúmina"]}, "lactoalbumina")}, f: ${B({nombre:"Yogur natural", cat:"Lácteos"}, {al:["lactoglobulina"]}, "lactoglobulina")},
        g: [__m6(__p6("harina, lactoalbúmina, azúcar"), {al:["leche"]}), "leche"], h: [__m6(__p6("queso de cabra con lisozima"), {al:["huevo"]}), "huevo"]})`, caso6(8, "bloquea"));
    // ── R18-AUD-03 · exclusiones con verbo o cabeza genérica («alimentos con», «productos de», «nada con») ──
    await caso("AUD6.A3 exclusión «No comer arroz», «No comer nada con leche», «Evitar alimentos con huevo», «Sin productos de cerdo» (lomo y chuleta de chancho), «No comer alimentos con maní», «No como palta ni tampoco kiwi» (palta y kiwi) → bloquean (8)",
      `()=>({a: ${B(AR, {ex:["No comer arroz"]}, "arroz")}, b: ${B(L, {ex:["No comer nada con leche"]}, "leche")}, c: ${B({nombre:"Huevo", cat:"Huevos"}, {ex:["Evitar alimentos con huevo"]}, "huevo")},
        d: ${B({nombre:"Lomo de cerdo", cat:"Carnes"}, {ex:["Sin productos de cerdo"]}, "cerdo")}, e: ${B({nombre:"Chuleta de chancho", cat:"Carnes"}, {ex:["Sin productos de cerdo"]}, "cerdo")},
        f: ${B(M, {ex:["No comer alimentos con maní"]}, "mani")}, g: ${B(PA, {ex:["No como palta ni tampoco kiwi"]}, "palta")}, h: ${B(K, {ex:["No como palta ni tampoco kiwi"]}, "kiwi")}})`, caso6(8, "bloquea"));
    await caso("AUD6.A3b disgusto «no puedo consumir productos con leche» y «nada que tenga cebolla» → bloquean la leche y la cebolla; disgusto «no me gusta el arroz con leche» bloquea la PREPARACIÓN «arroz con leche» (3)",
      `()=>({a: ${B(L, {dis:["no puedo consumir productos con leche"]}, "leche")}, b: ${B({nombre:"Cebolla", cat:"Verduras"}, {dis:["nada que tenga cebolla"]}, "cebolla")},
        c: [__m6(__p6("arroz con leche"), {dis:["no me gusta el arroz con leche"]}), "arroz con leche"]})`, caso6(3, "bloquea"));
    // ── R18-AUD-19 · controles: alergia ≠ exclusión ≠ preferencia ≠ preparación; no confundir un plato con su ingrediente ──
    await caso("AUD6.A4 CONTROL: «no me gusta el arroz con leche» deja la leche entera; «No comer nada con leche» deja la papa; «no tomo té» deja el tomate; «huevo (crudo)» deja el tomate crudo; «Alergia al kiwi (grave)» deja la manzana; «Cacahuete» deja el arroz; «Soja» deja los porotos negros; «No como palta ni tampoco kiwi» deja la manzana (8)",
      `()=>({a: [__m6(${J(L)}, {dis:["no me gusta el arroz con leche"]}), ""], b: [__m6(${J(PP)}, {ex:["No comer nada con leche"]}), ""], c: [__m6({nombre:"Tomate", cat:"Verduras"}, {dis:["no tomo té"]}), ""],
        d: [__m6(__p6("tomate crudo, lechuga"), {al:["huevo (crudo)"]}), ""], e: [__m6(${J(MZ)}, {al:["Alergia al kiwi (grave)"]}), ""], f: [__m6(${J(AR)}, {al:["Cacahuete"]}), ""],
        g: [__m6({nombre:"Porotos negros", cat:"Legumbres"}, {al:["Soja"]}), ""], h: [__m6(${J(MZ)}, {ex:["No como palta ni tampoco kiwi"]}), ""]})`, caso6(8, "compatible"));
    // ── R18-AUD-06 / R18-AUD-18 · lo que no se reconoce (texto o emoji) no puede quedar «protegido» en silencio; un emoji conocido protege ──
    await caso("AUD6.A5 alergia «🫕» (emoji desconocido) y exclusión «xqzwv» de un integrante → el estado del plan avisa «No reconocí» y no aprueba; alergia «lehce» → avisa «leído como leche» y protege de la leche",
      `()=>{ __h6({al:["🫕"], ex:["xqzwv"]}); const e = marcaNoLeidas({estado:"apto", aprobado:true, avisos:[]});
        __h6({al:["lehce"]}); const e2 = marcaNoLeidas({estado:"apto", aprobado:true, avisos:[]});
        return {noRec: (e.restriccionesNoLeidas||[]).map(x=>x.noReconocido), aviso: (e.avisos||[]).join(" "), estado: e.estado, aprobado: e.aprobado, aviso2: (e2.avisos||[]).join(" "), m: __m6(${J(L)}, {al:["lehce"]})}; }`,
      r=>r.noRec.length===2 && r.noRec.includes("🫕") && r.noRec.includes("xqzwv") && /No reconocí «🫕»/.test(r.aviso) && /«xqzwv»/.test(r.aviso) && !/Integrante QA6/.test(r.aviso)
        && r.estado!=="apto" && r.aprobado===false && /«lehce» como «leche»/.test(r.aviso2) && r.m.some(m=>/^contiene leche/.test(m)));
    await caso("AUD6.A5b CONTROL: alergias «maní», «Alergia al kiwi», «🥜» y exclusión «No comer arroz» → nada «no reconocido», el estado no cambia (1)",
      `()=>{ __h6({al:["maní", "Alergia al kiwi", "🥜"], ex:["No comer arroz"]}); const e = marcaNoLeidas({estado:"apto", aprobado:true, avisos:[]}); return {n: (e.restriccionesNoLeidas||[]).length, estado: e.estado, avisos: e.avisos}; }`,
      r=>r.n===0 && r.estado==="apto" && r.avisos.length===0);
    await caso("AUD6.A5c el aviso llega a la pantalla: con alergia «🫕», «Semana» muestra «No reconocí «🫕»» en el estado del plan",
      `async ()=>{ __h6({al:["🫕"]}); if(!window.__c6listo){ await new Promise(ok=>preparaPlanificador(ok)); window.__c6listo = true; }
        const r = planificaSemana("equilibrado"); S.plan = r.plan; S.prefs.ultimoPlan = anotaCaja(r.resumen); guardar("plan","prefs"); COMPRA_MEMO = null;
        const d = document.createElement("div"); d.innerHTML = avisoEstadoPlan(estadoPlanActual()); return {t: d.textContent.replace(/\\s+/g, " ").slice(0, 600)}; }`,
      r=>/No reconocí «🫕»/.test(r.t));
    } finally { await cierra(E); }
    return {checks: cs};
  },
  async "AUD6B-R14"(nav, base){
    const E = await abre(nav, base); const {pag} = E; const cs = [];
    const caso = async (nombre, fn, f) => paso(cs, nombre, async ()=>{ const r = await corre(pag, fn); return {ok: !!f(r), det: r}; });
    // un producto elaborado sin etiqueta revisada se bloquea POR esa razón (no por otra cualquiera)
    const envasado = ms => Array.isArray(ms) && ms.some(m=>/^producto envasado sin revisar/.test(m));
    const OBLIG = ["fdc:173878","fdc:174593","fdc:174589","fdc:172947","fdc:167515","fdc:167601","fdc:174988","fdc:168782","fdc:171620","fdc:170200","fdc:172935","fdc:174575"];
    try{
    // ── R18-AUD-04/05 · embutidos, panes, pastelería y postres de la tabla que pasaban como alimento simple ──
    await caso("AUD6.B1 tabla USDA, alergia maní: kielbasa frita en sartén, pepperoni de pavo Hormel, mortadela y salame Oscar Mayer, muffins Thomas, panqueques Van's, croissant, pudín de arroz, bratwurst, carne curada, salame, pepperoni → NO compatibles por «producto envasado sin revisar» (12)",
      `async ()=>{ const r = {}; for(const i of ${J(OBLIG)}) r[i] = await __cat6(i, {al:["maní"]}); return r; }`, todos(12, envasado));
    await caso("AUD6.B1b más de la misma clase: carne de cerdo «with added solution» (fdc:169184), pavo ahumado (fdc:167709), waffles (fdc:175038), mayonesa (fdc:168115), mantequilla de maní con alergia a soya (fdc:2262072), leche de soya (fdc:172456) con alergia a leche, dulces (fdc:167991), salchicha «beerwurst» (fdc:172961) → NO compatibles (8)",
      `async ()=>({a: await __cat6("fdc:169184", {al:["maní"]}), b: await __cat6("fdc:167709", {al:["maní"]}), c: await __cat6("fdc:175038", {al:["maní"]}), d: await __cat6("fdc:168115", {al:["maní"]}),
        e: await __cat6("fdc:2262072", {al:["soya"]}), f: await __cat6("fdc:172456", {al:["leche"]}), g: await __cat6("fdc:167991", {al:["maní"]}), h: await __cat6("fdc:172961", {al:["maní"]})})`, todos(8, envasado));
    await caso("AUD6.B2 CONTROL, alergia maní: chuleta de cerdo frita en sartén (fdc:168293), pollo molido dorado (fdc:171117), vacuno molido dorado (fdc:169473), bife NY strip (fdc:2727572), trigo KAMUT (fdc:169744), kiwi ZESPRI (fdc:168211), manteca de cerdo (fdc:171401), azúcar granulada (fdc:169655), chirimoya «custard-apple» (fdc:171723?), repollo «danish» (fdc:169975) → compatibles",
      `async ()=>{ await new Promise(ok=>cargaCatalogo(()=>ok())); const ids = ["fdc:168293","fdc:171117","fdc:169473","fdc:2727572","fdc:169744","fdc:168211","fdc:171401","fdc:169655"];
        const extra = CATALOGO.filter(c=>/^Custard-apple|^Cabbage, common \\(danish/.test(c.o||"")).slice(0, 2).map(c=>c.i); const r = {}; for(const i of ids.concat(extra)) r[i] = await __cat6(i, {al:["maní"]}); return r; }`,
      r=>Object.keys(r).length===10 && Object.values(r).every(compat));
    // ── R18-AUD-10 · sin catálogo, una referencia fdc inventada + una fuente de texto no prueban procedencia ──
    await caso("AUD6.B3 catálogo SIN cargar: alimento «Bocaditos dorados» con ref fdc:999999999 y fuente «… FDC 999999999», alergia maní → NO compatible (no se puede comprobar la procedencia); con el catálogo cargado, el bife NY strip real sigue compatible",
      `async ()=>{ await new Promise(ok=>cargaCatalogo(()=>ok())); const cat = CATALOGO; let falso, real;
        try{ CATALOGO = null; CAT_ID = null; falso = __m6({nombre:"Bocaditos dorados", cat:"Otros", ref:"fdc:999999999", fuente:"USDA FoodData Central, SR Legacy 2018 · FDC 999999999"}, {al:["maní"]}); }
        finally { CATALOGO = cat; CAT_ID = null; } real = await __cat6("fdc:2727572", {al:["maní"]}); return {falso, real}; }`,
      r=>Array.isArray(r.falso) && r.falso.length > 0 && compat(r.real));
    await caso("AUD6.B4 al terminar de cargar el catálogo se vacía la memoria de seguridad (un resultado calculado sin catálogo no queda guardado)",
      `async ()=>{ await new Promise(ok=>cargaCatalogo(()=>ok())); const cat = CATALOGO; SEG_MEMO.set("qa6-viejo", true); CATALOGO = null; CAT_ID = null; CAT_ESTADO = "sin cargar";
        await new Promise(ok=>cargaCatalogo(()=>ok())); const queda = SEG_MEMO.has("qa6-viejo"); if(!CATALOGO){ CATALOGO = cat; CAT_ESTADO = "listo"; } CAT_ID = null; return {queda, estado: CAT_ESTADO}; }`,
      r=>r.queda===false && r.estado==="listo");
    } finally { await cierra(E); }
    return {checks: cs};
  },
  async "AUD6C-R14"(nav, base){
    const E = await abre(nav, base); const {pag} = E; const cs = [];
    const caso = async (nombre, fn, f) => paso(cs, nombre, async ()=>{ const r = await corre(pag, fn); return {ok: !!f(r), det: r}; });
    const RUTAS = ["directo","tarjeta","filtro","compra","ficha","sustituto"];
    const enTodas = (r, v) => !!r && RUTAS.every(k=>r[k]===v) && Object.keys(r).length===RUTAS.length;
    try{
    // ── R18-AUD-07 · revisión de 500 g, el producto pasa a 1 kg: la revisión no vale en NINGUNA pantalla ──
    await caso("AUD6C.C1 revisión hecha con el envase de 500 g; el producto cambia a 1.000 g: deja de ofrecerse en las 6 rutas, también cuando la tienda NO publica el tamaño (y con el tamaño publicado). Control: antes del cambio se ofrece en las 6",
      `()=>{ __h6({al:["maní"]}); const ean = "7800000006101"; const a = __prod6("qa6-c1", {ref:"ean:"+ean}); a.etiquetaOk = revisionEtiqueta(a, ["maní"], []); guardar("alimentos");
        const x = {nombre: a.nombre, ean, marca: "Marca QA6"}; const antes = __rutas6(a, Object.assign({tam:500, u:"g"}, x));   // auditoría 10 (R21-AUD-03): el control publica el envase revisado
        a.envase = {cant:1000, u:"g"}; guardar("alimentos"); return {antes, sinTam: __rutas6(a, x), conTam: __rutas6(a, Object.assign({tam:1000, u:"g"}, x))}; }`,
      r=>enTodas(r.antes, true) && enTodas(r.sinTam, false) && enTodas(r.conTam, false));
    await caso("AUD6C.C1c la FICHA del producto (lo que reciben todas las rutas) no lleva la revisión de 500 g cuando hoy es de 1.000 g: no la copia y dice por qué (sin depender de que otra capa la vuelva a revisar). Control: antes del cambio sí la lleva",
      `()=>{ __h6({al:["maní"]}); const ean = "7800000006199"; const a = __prod6("qa6-c1c", {ref:"ean:"+ean}); a.etiquetaOk = revisionEtiqueta(a, ["maní"], []); guardar("alimentos");
        const it = {nombre: a.nombre, cat: a.cat}, x = {nombre: a.nombre, ean, marca: "Marca QA6"}; const f0 = productoComoAlimento(it, Object.assign({tam:500, u:"g"}, x));   // auditoría 10 (R21-AUD-03)
        a.envase = {cant:1000, u:"g"}; guardar("alimentos"); const f1 = productoComoAlimento(it, x);
        return {antes: !!f0.etiquetaOk, despues: !!f1.etiquetaOk, motivo: f1.revisionNoAplica || null}; }`,
      r=>r.antes===true && r.despues===false && !!r.motivo && /presentaci|tama|envase/i.test(r.motivo));
    // ── R18-AUD-08 · variedad «con maní» ──
    await caso("AUD6C.C2 galletas con VARIEDAD «con maní» (y etiqueta revisada para maní, que no puede borrar lo que dice la variedad): bloqueadas en las 6 rutas y el motivo de la tarjeta nombra el maní. Control: la misma con variedad «con avena» se ofrece en las 6",
      `()=>{ __h6({al:["maní"]}); const a = __prod6("qa6-c2", {ref:"ean:7800000006102", nombre:"Galletas QA6 surtidas", variedad:"con maní"}); a.etiquetaOk = revisionEtiqueta(a, ["maní"], []); guardar("alimentos");
        const x = {nombre: a.nombre, ean: "7800000006102", marca: "Marca QA6"}; const r = __rutas6(a, x); const mot = restriccionProductoMenu({nombre:a.nombre, cat:a.cat}, x);
        const b = __prod6("qa6-c2b", {ref:"ean:7800000006103", nombre:"Galletas QA6 surtidas", variedad:"con avena"}); b.etiquetaOk = revisionEtiqueta(b, ["maní"], []); guardar("alimentos");
        return {conMani: r, motivo: mot, control: __rutas6(b, {nombre: b.nombre, ean: "7800000006103", marca: "Marca QA6", tam:500, u:"g"})}; }`,   // auditoría 10 (R21-AUD-03): el control publica su envase
      r=>enTodas(r.conMani, false) && /man[ií]/i.test(String(r.motivo)) && enTodas(r.control, true));
    // auditoría 11 (R22-AUD-13): C2 se deja tal cual. Su oferta negativa NO publica envase y su control sí: desde R21-AUD-03 la
    // negativa podría quedar bloqueada por el envase desconocido y no por el maní. C2d repite la negativa con TODO igual al control
    // (500 g, unidad g, composición declarada, mismo precio y tienda) menos la variedad, y exige el motivo del maní en cada ruta
    // que da motivo (receta, tarjeta/menú, filtro de la tienda y ficha) y «no» en las que solo dicen sí/no (compra, sustitución).
    await caso("AUD6C.C2d (R22-AUD-13) la misma oferta «con maní» CON envase de 500 g (unidad g), composición declarada y el mismo precio y tienda que el control: bloqueada en las 6 rutas y CADA ruta con motivo nombra el maní; el control «con avena» con esos mismos datos se ofrece en las 6",
      `()=>{ __h6({al:["maní"]}); const a = __prod6("qa6-c2d", {ref:"ean:7800000006104", nombre:"Galletas QA6 surtidas", variedad:"con maní"}); a.etiquetaOk = revisionEtiqueta(a, ["maní"], []); guardar("alimentos");
        const x = {nombre: a.nombre, ean: "7800000006104", marca: "Marca QA6", tam:500, u:"g"}, r = __rutas6(a, x), it = {nombre: a.nombre, cat: a.cat}, m = s => sinTildes(String(s || ""));
        const motivos = {directo: (compatibilidad({ing:[{alim:a.id, g:80}], pasos:[]}).motivosEstrictos || []).map(m).join(" | "), tarjeta: m(restriccionProductoMenu(it, x)),
          filtro: (seguridadProducto(it, x).motivos || []).map(m).join(" | "), ficha: m(restriccionProducto({ref: a.ref, nombre: a.nombre, cat: a.cat}))};
        const b = __prod6("qa6-c2e", {ref:"ean:7800000006105", nombre:"Galletas QA6 surtidas", variedad:"con avena"}); b.etiquetaOk = revisionEtiqueta(b, ["maní"], []); guardar("alimentos");
        return {conMani: r, motivos, control: __rutas6(b, {nombre: b.nombre, ean: "7800000006105", marca: "Marca QA6", tam:500, u:"g"}), envaseA: a.envase, envaseB: b.envase, ingA: a.ingredientes, ingB: b.ingredientes}; }`,
      r=>enTodas(r.conMani, false) && Object.values(r.motivos).every(t=>/mani/.test(t)) && enTodas(r.control, true)
        && JSON.stringify(r.envaseA)===JSON.stringify(r.envaseB) && r.ingA===r.ingB && !!r.ingA);
    // auditoría 12 (R23-AUD-11): C2d exige que cada motivo nombre el maní, pero no que el bloqueo sea SOLO por el maní (otro bloqueo
    // —envase, composición sin revisar, dato desconocido— también bloquearía). C2e lo exige con el mismo montaje (C2d no cambia).
    await caso("AUD6C.C2e (R23-AUD-11, refuerzo de C2d) la oferta «con maní» de C2d: en cada ruta que da motivo, el motivo nombra el maní y NINGÚN otro bloqueo (envase, tamaño, composición o etiqueta sin revisar, dato desconocido); en las rutas sí/no, quitar la alergia al maní (y nada más) la deja ofrecida",
      `()=>{ __h6({al:["maní"]}); const a = __prod6("qa6-c2f", {ref:"ean:7800000006106", nombre:"Galletas QA6 surtidas", variedad:"con maní"}); a.etiquetaOk = revisionEtiqueta(a, ["maní"], []); guardar("alimentos");
        const x = {nombre: a.nombre, ean: "7800000006106", marca: "Marca QA6", tam:500, u:"g"}, it = {nombre: a.nombre, cat: a.cat}, m = s => sinTildes(String(s || ""));
        const motivos = {directo: (compatibilidad({ing:[{alim:a.id, g:80}], pasos:[]}).motivosEstrictos || []).map(m), tarjeta: [m(restriccionProductoMenu(it, x))].filter(Boolean),
          filtro: (seguridadProducto(it, x).motivos || []).map(m), ficha: [m(restriccionProducto({ref: a.ref, nombre: a.nombre, cat: a.cat}))].filter(Boolean)};
        const conMani = __rutas6(a, x); __h6({al:[]}); const sinAlergia = __rutas6(a, x); __h6({al:["maní"]});
        return {motivos, conMani, sinAlergia}; }`,
      r=>{ const otros = /envase|tamano|sin revisar|revisa|desconoc|sin dato|sin confirmar|composicion/;
        return enTodas(r.conMani, false) && Object.values(r.motivos).every(l=>l.length > 0 && l.every(t=>/mani/.test(t) && !otros.test(t))) && enTodas(r.sinAlergia, true); });
    await caso("AUD6C.C2b cambiar la VARIEDAD después de revisar («sabor vainilla» → «sabor frutos rojos») deja la revisión sin valor (otra composición); un cambio solo de formato («Sabor Vainilla») no",
      `()=>{ __h6({al:["maní"]}); const a = __prod6("qa6-c2c", {ref:"ean:7800000006104", variedad:"sabor vainilla"}); a.etiquetaOk = revisionEtiqueta(a, ["maní"], []); guardar("alimentos");
        const v0 = etiquetaVigente(a); a.variedad = "Sabor Vainilla"; const vFormato = etiquetaVigente(a); a.variedad = "sabor frutos rojos"; const vOtra = etiquetaVigente(a);
        return {v0, vFormato, vOtra, motivo: evidenciaRevision(a).motivo}; }`,
      r=>r.v0===true && r.vFormato===true && r.vOtra===false && /otra composici/.test(r.motivo));
    await caso("AUD6C.C2c control de compatibilidad: un alimento SIN variedad revisado con la regla anterior sigue vigente (la huella no cambia para quien no tiene variedad: no se invalidan revisiones en bloque)",
      `()=>{ __h6({al:["maní"]}); const a = __prod6("qa6-c2d", {ref:"ean:7800000006105"}); const r = revisionEtiqueta(a, ["maní"], []);
        const viejo = hashTxt(JSON.stringify(Object.fromEntries(COMP_CAMPOS.map(c=>[c, normComp(a[c])]))));   // huella calculada como antes
        a.etiquetaOk = r; guardar("alimentos"); return {igualAntes: r.version===viejo, vigente: etiquetaVigente(a)}; }`,
      r=>r.igualAntes===true && r.vigente===true);
    // ── R18-AUD-09 · unión A+B y B+A ──
    const UNION = `(A, B) => { const nada = ()=>{}, ab = uneAlimentoSeg(A, B, nada), ba = uneAlimentoSeg(B, A, nada);
        const ver = v => { S.alimentos = S.alimentos.filter(z=>z.id!==v.id).concat(v); guardar("alimentos"); return {rev: !!v.etiquetaOk, vigente: etiquetaVigente(v), rutas: __rutas6(alimento(v.id), {nombre: v.nombre, ean: String(v.ref).slice(4), marca: "Marca QA6", tam: v.envase && v.envase.cant, u: v.envase && v.envase.u})}; };   /* auditoría 10 (R21-AUD-03): la oferta publica el envase del registro unido */
        return {ab: ver(ab), ba: ver(ba), mismaRev: JSON.stringify(ab.etiquetaOk||null)===JSON.stringify(ba.etiquetaOk||null), versiones: [ab, ba].map(v=>v.etiquetaOk ? v.etiquetaOk.version : null), origen: [A.etiquetaOk && A.etiquetaOk.version, B.etiquetaOk && B.etiquetaOk.version]}; }`;
    await caso("AUD6C.C3 unión de A (500 g, revisión vigente de 500 g) con B (ya es de 1.000 g y conserva la revisión ANTIGUA de 500 g): en los DOS órdenes no queda revisión vigente y el producto no se ofrece en ninguna ruta",
      `()=>{ __h6({al:["maní"]}); const a = __prod6("qa6-c3", {ref:"ean:7800000006106"}); a.etiquetaOk = revisionEtiqueta(a, ["maní"], []);
        const A = JSON.parse(JSON.stringify(a)), B = JSON.parse(JSON.stringify(a)); B.envase = {cant:1000, u:"g"}; B.etiquetaOk.equipo = "equipo-qa6-b";
        return (${UNION})(A, B); }`,
      r=>!r.ab.vigente && !r.ba.vigente && enTodas(r.ab.rutas, false) && enTodas(r.ba.rutas, false) && r.mismaRev);
    await caso("AUD6C.C3b control: A y B de 500 g con revisiones vigentes de 500 g (maní) → en los dos órdenes queda la MISMA revisión vigente y se ofrece en las 6 rutas",
      `()=>{ __h6({al:["maní"]}); const a = __prod6("qa6-c3b", {ref:"ean:7800000006107"}); const A = JSON.parse(JSON.stringify(a)), B = JSON.parse(JSON.stringify(a));
        A.etiquetaOk = revisionEtiqueta(A, ["maní"], []); B.etiquetaOk = revisionEtiqueta(B, ["maní"], []); B.etiquetaOk.equipo = "equipo-qa6-b"; return (${UNION})(A, B); }`,
      r=>r.ab.vigente && r.ba.vigente && enTodas(r.ab.rutas, true) && enTodas(r.ba.rutas, true) && r.mismaRev);
    await caso("AUD6C.C3c la unión NO recalcula la huella: las dos revisiones valen solo por la versión normalizada (el nombre cambió de mayúsculas después de revisar); la revisión unida conserva la huella que se revisó, no la del texto de hoy",
      `()=>{ __h6({al:["maní"]}); const a = __prod6("qa6-c3c", {ref:"ean:7800000006108"}); const A = JSON.parse(JSON.stringify(a)), B = JSON.parse(JSON.stringify(a));
        A.etiquetaOk = revisionEtiqueta(A, ["maní"], []); B.etiquetaOk = revisionEtiqueta(B, ["maní"], []); B.etiquetaOk.equipo = "equipo-qa6-b";
        A.nombre = B.nombre = "GALLETAS QA6 DE AVENA"; const hoy = versionComposicion(A); const r = (${UNION})(A, B); return Object.assign(r, {hoy}); }`,
      r=>r.ab.vigente && r.ba.vigente && r.versiones.every(v=>v && v!==r.hoy && r.origen.includes(v)));
    } finally { await cierra(E); }
    return {checks: cs};
  },
  async "AUD6E-R14"(nav, base){
    const E = await abre(nav, base); const {pag} = E; const cs = [];
    const caso = async (nombre, fn, f) => paso(cs, nombre, async ()=>{ const r = await corre(pag, fn); return {ok: !!f(r), det: r}; });
    try{
    await caso("AUD6E.E0 control: la semana armada por el planificador (adulto) es generada, válida, segura, COMPLETA y con cobertura estimada; la adecuación sigue sin confirmar (protocolo apagado) y no dice «apto»",
      `async ()=>{ await __e6(); __arma6(); return __est6(); }`,
      // auditoría 9 (R20-AUD-17): la cobertura es «sí» solo frente a una referencia INDEPENDIENTE; si la semana usada ES la referencia
      // (sin presión de precio), queda sin dato (null) — antes se comparaba consigo misma y siempre decía «sí»
      r=>r.ep && r.ep.generado===true && r.ep.valido===true && r.ep.seguridad===true && r.ep.completo===true && ((r.ep.cobertura===true && r.ep.coberturaRef==="referencia_independiente") || (r.ep.cobertura===null && r.ep.coberturaRef==="es_la_referencia")) && r.ep.adecuacion==="UNKNOWN" && r.estado!=="apto" && r.completoUI==="si");
    await caso("AUD6E.E1 semana VACÍA (se armó y después se vaciaron todas las comidas): NO es un plan válido (motivo «semana vacía»), no generado, no completa, sin cobertura, no aprobada y la tarjeta lo dice",
      `async ()=>{ await __e6(); __arma6(); S.plan = {}; guardar("plan"); return __est6(); }`,
      r=>r.comidas===0 && r.valido===false && (r.motivos||[]).some(m=>/vac[ií]a/.test(m)) && r.ep.generado===false && r.ep.completo===false && r.ep.cobertura===false && r.aprobado===false && r.estado!=="apto" && r.noValido);
    await caso("AUD6E.E2 semana INCOMPLETA (quedan 2 de las comidas): estado «incompleto», no completa y SIN cobertura suficiente (aunque su estructura sea válida), no aprobada; la tarjeta dice «incompleta»",
      `async ()=>{ await __e6(); __arma6(); const ks = Object.keys(S.plan).filter(k=>S.plan[k] && S.plan[k].rec); ks.slice(2).forEach(k=>delete S.plan[k]); guardar("plan"); return __est6(); }`,
      r=>r.comidas===2 && r.estado==="incompleto" && r.ep.completo===false && r.ep.cobertura===false && r.aprobado===false && r.completoUI==="no");
    // dos recetas con la MISMA energía (200 kcal por porción) y distinta proteína (40 g / 0 g): datos sintéticos
    const DOS = `(() => { S.alimentos = S.alimentos.filter(a=>!/^qa6e-/.test(a.id)).concat({id:"qa6e-p", nombre:"Pechuga QA6E", cat:"Carnes", kcal:100, prot:20, carb:0, gras:2, fib:0},
        {id:"qa6e-e", nombre:"Fideos QA6E", cat:"Cereales", kcal:100, prot:0, carb:25, gras:0, fib:0});
      S.recetas = S.recetas.filter(r=>!/^qa6e-/.test(r.id)).concat({id:"qa6e-alta", nombre:"Plato QA6E proteico", porciones:1, ing:[{alim:"qa6e-p", g:200}], pasos:["Cocer."], franja:["Almuerzo"]},
        {id:"qa6e-baja", nombre:"Plato QA6E energético", porciones:1, ing:[{alim:"qa6e-e", g:200}], pasos:["Cocer."], franja:["Almuerzo"]}); guardar("alimentos","recetas");
      const semana = rec => Object.fromEntries([0,1,2,3,4,5,6].map(d=>[d + "|Almuerzo", {rec, porciones:1}]));
      // auditoría 9 (R20-AUD-17): el control ya no compara la semana CONSIGO MISMA (eso queda sin dato: null); es una semana
      // independiente con MÁS de lo mismo (1,25 porciones de la receta proteica) frente a la de referencia → sí mantiene la cobertura
      const semanaP = (rec, p) => Object.fromEntries([0,1,2,3,4,5,6].map(d=>[d + "|Almuerzo", {rec, porciones:p}]));
      const base = semana("qa6e-alta"), baja = semana("qa6e-baja"), v = verificaCandidato({plan: baja}, {plan: base}), igual = verificaCandidato({plan: semanaP("qa6e-alta", 1.25)}, {plan: base}),
        mismo = verificaCandidato({plan: base}, {plan: base});
      const kc = id => Math.round(calculaReceta(receta(id), null).porPorcion.kcal), pr = id => Math.round(calculaReceta(receta(id), null).porPorcion.prot);
      return {seguro: !!metas().seguro, kcal: [kc("qa6e-alta"), kc("qa6e-baja")], prot: [pr("qa6e-alta"), pr("qa6e-baja")], cobBaja: v.cobertura, okBaja: v.ok, motivos: v.motivos, cobIgual: igual.cobertura, cobMismo: mismo.cobertura, okMismo: mismo.ok}; })()`;
    await caso("AUD6E.E3 perfil PROTEGIDO (menor de 12): una semana con la MISMA energía pero sin la proteína de la semana de referencia NO pasa como cobertura mantenida (antes solo se miraban las calorías). Control: una semana independiente con más de lo mismo (1,25 porciones) sí; la misma semana contra sí misma queda sin dato (auditoría 9)",
      `async ()=>{ await __e6({edad:12, peso:40, estatura:150}); return ${DOS}; }`,
      r=>r.seguro===true && r.kcal[0]===r.kcal[1] && r.prot[0] > r.prot[1] && r.cobBaja===false && r.okBaja===false && (r.motivos||[]).includes("cobertura") && r.cobIgual===true && r.cobMismo===null && r.okMismo===true);
    await caso("AUD6E.E3b perfil PROTEGIDO (embarazo): misma regla (energía igual, proteína menor → no se mantiene la cobertura)",
      `async ()=>{ await __e6({sexo:"M", etapa:"embarazo"}); return ${DOS}; }`,
      r=>r.seguro===true && r.cobBaja===false && r.cobIgual===true && r.cobMismo===null);
    await caso("AUD6E.E3c adulto con metas: la semana con la misma energía y sin proteína tampoco mantiene la cobertura (control independiente del camino con metas)",
      `async ()=>{ await __e6(); return ${DOS}; }`,
      r=>r.seguro===false && r.cobBaja===false && r.cobIgual===true && r.cobMismo===null);
    } finally { await cierra(E); }
    return {checks: cs};
  }};
};
