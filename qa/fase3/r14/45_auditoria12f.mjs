// AUDITORÍA 12 · BLOQUE D (R23-AUD-07, 08 y 09, P1). Datos SINTÉTICOS (catálogo, tabla de precios y recetario de prueba montados en memoria
// sobre los reales; se restauran al terminar cada caso). Lo esperado sale de la REGLA del mandato, escrita a mano ANTES de ejecutar (no se
// calcula con el código probado):
//  · R23-07: en Explorar una cantidad de ingrediente o unas porciones que no son un número MAYOR que 0 (null, «mal», 0, −10, NaN) no son
//    0 ni 1: la receta queda MAL FORMADA (costo null, nutrientes null), no se ordena como barata ni con más proteína, la tarjeta y la
//    ficha no muestran un monto («$0», «$-50») ni nutrientes inventados, y no se agrega a «Mis recetas». Controles: 100 g a $5/g = $500;
//    2 g = $10; 2 porciones = $250 y 50 kcal por porción; un precio GRATIS explícito (0) da $0 exacto.
//  · R23-08: un ingrediente SIN precio no se omite por su nombre (sal, agua, pimienta, especias…) ni por ser de menos de 3 g: el total
//    exacto es null y se muestra «≥» con lo conocido (arroz $500 + sal sin precio → «≥ $500 /porción»), aunque haya sal en la despensa
//    (tener stock no da un costo unitario). Con precio conocido sí suma (2 g a $5/g = $10; sal a $1/g, 1 g = $1) y gratis = $0.
//    No es una política nueva: es «desconocido = NULL» (D-R22-01 queda al propietario para elegir cómo PRESENTARLO).
//  · R23-09: un macronutriente que el catálogo no informa no es 0: estado POR DIMENSIÓN (kcal, proteína, hidratos, grasas). Si nada de la
//    receta lo informa → null («—»/«sin dato», sin porcentaje); si una parte sí → «≥» subtotal (porcentaje también con «≥»). Un 0 real del
//    catálogo se conserva como 0 exacto. Igual en Explorar (tarjeta, ficha, orden), Mis recetas (ficha), Diario, Inicio (círculos), informe
//    (reparto de calorías) y menú de menor costo. Un perfil protegido no muestra metas ni porcentajes.
export default h => {
  const {abre, paso, cierra, recarga} = h;
  const PREP = String.raw`
  window.__txt23 = h => { const d = document.createElement("div"); d.innerHTML = h; return d.textContent.replace(/\s+/g, " ").trim(); };
  window.__carga23 = async () => { await new Promise(ok=>cargaCatalogo(()=>ok())); if(REC_ESTADO!=="listo"){ await new Promise(ok=>{ cargaRecetario(); const t = setInterval(()=>{ if(REC_ESTADO==="listo"||REC_ESTADO==="error"){ clearInterval(t); ok(); } }, 50); }); } return CAT_ESTADO==="listo" && !!RECETARIO; };
  // catálogo del auditor + variantes (R23-09) y una receta del recetario sintética por caso
  window.__CAT23 = [
    {i:"qa-a", n:"Arroz QA", c:"Cereales", k:100, p:10},                                  // R23-07 (montaje del auditor: sin h ni g)
    {i:"qa-s", n:"Sal", c:"Especias", k:0, p:0},                                           // R23-08 (montaje del auditor)
    {i:"qa-agua", n:"Agua QA", c:"Otros", k:0, p:0, h:0, g:0},
    {i:"qa-pim", n:"Pimienta negra QA", c:"Especias", k:250, p:10, h:60, g:3},
    {i:"qa-esp", n:"Especias surtidas QA", c:"Especias", k:250, p:10, h:60, g:3},
    {i:"qa-z", n:"Zanahoria QA", c:"Verduras", k:41, p:1, h:10, g:0.2},                     // sin precio, a 2 g
    {i:"qa-zp", n:"Zapallo QA", c:"Verduras", k:26, p:1, h:6, g:0.1},                       // con precio ($5/g), a 2 g
    {i:"qa-f", n:"Hojas gratis QA", c:"Verduras", k:20, p:2, h:3, g:0.3},                   // precio GRATIS explícito (0)
    {i:"qa", n:"Arroz", c:"Cereales", k:100, p:10, h:null, g:null},                         // R23-09 (montaje del auditor)
    {i:"qa-kp", n:"Kcal sí prot no QA", c:"Otros", k:100, p:null, h:20, g:1},
    {i:"qa-pk", n:"Prot sí kcal no QA", c:"Otros", k:null, p:10, h:20, g:1},
    {i:"qa-nn", n:"Nada conocido QA", c:"Otros", k:null, p:null, h:null, g:null},
    {i:"qa-h20", n:"Completo QA", c:"Cereales", k:100, p:10, h:20, g:1},
    {i:"qa-txt", n:"Texto QA", c:"Otros", k:100, p:10, h:"abc", g:-5},
    {i:"qa-cero", n:"Cero real QA", c:"Otros", k:100, p:10, h:0, g:0}];
  window.__PA23 = {"qa-a":[5], "qa-zp":[5], "qa-f":[0], "qa":[5], "qa-kp":[5], "qa-pk":[5], "qa-h20":[5], "qa-txt":[5], "qa-cero":[5]};
  window.__rec23 = (id, ing, por) => ({id, nombre:"QA23F " + id, momento:"almuerzo", porciones: por===undefined ? 1 : por, ing, pasos:["Servir."]});
  // monta catálogo + precios + recetario sintéticos sobre los reales, corre fn y SIEMPRE restaura (también si fn falla)
  window.__exp23 = async (recs, fn, pa) => { await __carga23(); const C0 = CATALOGO, R0 = RECETARIO, PA0 = PA, PAE0 = PA_ESTADO, SWE0 = SW_ESTADO, SW0 = SW,
      b0 = [EXP_BUSCA, EXP_MOM, EXP_RAPIDA, EXP_COMPAT, EXP_ORDEN, EXP_N, FICHA_REC, FICHA_POR, TAB, REC_VISTA];
    try{ ponCatalogo(C0.concat(__CAT23)); PA = {p: Object.assign({}, __PA23, pa || {})}; PA_ESTADO = "listo"; SW_ESTADO = "listo"; SW = null;   // SW sin datos: se usa la tabla PA
      ponRecetario(Object.assign({}, R0, {recetas: R0.recetas.concat(recs)})); EXP_BUSCA = "QA23F"; EXP_MOM = ""; EXP_RAPIDA = false; EXP_COMPAT = false; EXP_ORDEN = "destacadas"; EXP_N = 200;
      return await fn(); }
    finally { ponCatalogo(C0); ponRecetario(R0); PA = PA0; PA_ESTADO = PAE0; SW_ESTADO = SWE0; SW = SW0; [EXP_BUSCA, EXP_MOM, EXP_RAPIDA, EXP_COMPAT, EXP_ORDEN, EXP_N, FICHA_REC, FICHA_POR, TAB, REC_VISTA] = b0; } };
  window.__x23 = r => { const x = infoExpDirecto(r); return {costo: x.costo, costoMin: x.costoMin, texto: textoCostoExp(x), sinPrecio: x.sinPrecio, kcal: x.kcal, prot: x.prot, carb: x.carb, gras: x.gras}; };
  // tarjeta y ficha REALES: Recetas → Explorar → clic en la tarjeta (abre la ficha) → texto; «＋ Agregar a mis recetas» si se pide
  window.__ui23 = (id, agrega) => { FICHA_REC = null; RECETA_ABIERTA = null; TAB = "recetas"; REC_VISTA = "explorar"; render();
    const c = document.querySelector('#exp-grid [data-exp="' + id + '"]'); if(!c) return {enGrilla:false};
    const tarjeta = c.textContent.replace(/\s+/g, " ").trim(); c.click();
    const v = document.querySelector("#vista") || document.body, ficha = v.textContent.replace(/\s+/g, " ").trim();
    const fm = k => { const e = v.querySelector(".fm-" + k); return e ? {v: (e.querySelector(".fm-v")||{}).textContent || "", p: (e.querySelector(".fm-p")||{}).textContent || ""} : null; };
    const o = {enGrilla:true, tarjeta, ficha: ficha.slice(0, 1200), fm: {kcal: fm("kcal"), prot: fm("prot"), carb: fm("carb"), gras: fm("gras")}};
    if(agrega){ const n0 = S.recetas.length, b = v.querySelector('[data-vr="agregar"]'); if(b){ b.click(); } o.agregada = S.recetas.length - n0; o.msg = ((document.querySelector("#vr-msg")||{}).textContent||"").trim(); o.hayBoton = !!b; }
    FICHA_REC = null; return o; };
  window.__limpia23 = () => { S.recetas = S.recetas.filter(r=>!/^QA23F /.test(r.nombre||"") && !/^qa23f-/.test(r.id||"")); S.alimentos = S.alimentos.filter(a=>!/QA23F|^qa23f-/.test((a.nombre||"") + " " + (a.id||"")));
    S.registro = (S.registro||[]).filter(x=>!/QA23F/.test(x.nombre||"")); S.plan = {}; guardar("recetas","alimentos","registro","plan"); return true; };
  // R23-09 fuera de Explorar: alimento propio con hidratos y grasas DESCONOCIDOS (kcal y proteína sí) y una receta de 100 g
  window.__nut23 = (o) => { __adulto(); S.prefs.franjas = ["Almuerzo"]; S.prefs.bienvenida = {hecho:true}; S.prefs.miembros = []; if(typeof sincronizaHogar==="function") sincronizaHogar();
    S.alimentos = S.alimentos.filter(a=>!/^qa23f-/.test(a.id)).concat({id:"qa23f-al", nombre:"Arroz QA23F", cat:"Cereales", kcal:100, prot:10, carb: o && o.carb!==undefined ? o.carb : null, gras: o && o.gras!==undefined ? o.gras : null});
    S.recetas = S.recetas.filter(r=>!/^qa23f-/.test(r.id)).concat({id:"qa23f-r", nombre:"Receta QA23F", porciones:1, ing:[{alim:"qa23f-al", g:100}], pasos:["Cocer."], franja:["Almuerzo"]});
    S.plan = {[diaSemanaHoy() + "|Almuerzo"]: {rec:"qa23f-r", porciones:1}};
    S.registro = (S.registro||[]).filter(x=>!/QA23F/.test(x.nombre||"")).concat({id:"qa23f-reg", fecha: hoyISO(), franja:"Almuerzo", nombre:"Arroz QA23F", cantidad:"100 g", nut: nutrientesPorGramos(alimento("qa23f-al"), 100), costo:null});
    guardar("perfil","prefs","alimentos","recetas","plan","registro"); COMPRA_MEMO = null; return true; };
  `;
  const corre = (pag, fn) => pag.evaluate(async ([P, f])=>{ (0,eval)(P); return await (0,eval)("(" + f + ")")(); }, [PREP, String(fn)]);
  const hayMonto = t => /\$\s?-?[\d.]+/.test(t || "");
  return {
  async "AUD12F-R23"(nav, base){
    const E = await abre(nav, base); const {pag} = E; const cs = [];
    const caso = async (nombre, fn, f) => paso(cs, nombre, async ()=>{ const r = await corre(pag, fn); return {ok: !!f(r), det: r}; });
    try{
    // ───────── R23-AUD-07 · cantidad y porciones ─────────
    await caso("AUD12.F7a (R23-AUD-07, montaje del auditor) catálogo [{qa-a Arroz QA, k 100, p 10}], tabla PA {qa-a: $5/g}, SW sin datos, receta de 1 porción con qa-a a g = valor. g = 100 → $500 exacto, 100 kcal, 10 g prot; g = 2 → $10 exacto. g = null, «mal», 0, −10 o NaN → costo null, ni mínimo ni total, sin monto en el texto («$0», «$-50»), kcal y proteína null (no 0 ni negativos)",
      `async ()=>{ const vs = {v100:100, v2:2, nulo:null, mal:"mal", cero:0, neg:-10, nan:NaN};
        const rs = Object.entries(vs).map(([k, g])=>__rec23("qa23f-g" + k, [{ref:"qa-a", g}]));
        return __exp23(rs, ()=>{ const o = {}; rs.forEach(r=>{ o[r.id.slice(7)] = __x23(r); }); return o; }); }`,
      r=>{ const malo = x => x.costo===null && x.costoMin===null && !hayMonto(x.texto) && x.kcal===null && x.prot===null;
        return r.v100.costo===500 && r.v100.texto==="$500 /porción" && r.v100.kcal===100 && r.v100.prot===10
          && r.v2.costo===10 && r.v2.texto==="$10 /porción"
          && ["nulo","mal","cero","neg","nan"].every(k=>malo(r[k])); });
    await caso("AUD12.F7b (R23-AUD-07, porciones) qa-a 100 g con porciones = 2 → $250 y 50 kcal por porción (control); porciones null, 0, −2, «mal» o ausentes → NO se asume 1: costo null, kcal y proteína null, sin monto en el texto",
      `async ()=>{ const ps = {dos:2, nulo:null, cero:0, neg:-2, mal:"mal"}; const rs = Object.entries(ps).map(([k, p])=>__rec23("qa23f-p" + k, [{ref:"qa-a", g:100}], p));
        const sin = __rec23("qa23f-psin", [{ref:"qa-a", g:100}]); delete sin.porciones; rs.push(sin);
        return __exp23(rs, ()=>{ const o = {}; rs.forEach(r=>{ o[r.id.slice(6)] = __x23(r); }); return o; }); }`,
      r=>{ const malo = x => x.costo===null && x.costoMin===null && !hayMonto(x.texto) && x.kcal===null && x.prot===null;
        return r.pdos.costo===250 && r.pdos.texto==="$250 /porción" && r.pdos.kcal===50 && ["pnulo","pcero","pneg","pmal","psin"].every(k=>malo(r[k])); });
    await caso("AUD12.F7c (R23-AUD-07, control gratis) un ingrediente con precio GRATIS explícito (0 en la tabla) cuesta $0 exacto: «Hojas gratis QA» 100 g → «$0 /porción»; con arroz 100 g → «$500 /porción» (un 0 conocido no es desconocido)",
      `async ()=>{ const rs = [__rec23("qa23f-gr", [{ref:"qa-f", g:100}]), __rec23("qa23f-gra", [{ref:"qa-a", g:100}, {ref:"qa-f", g:100}])];
        return __exp23(rs, ()=>({gr: __x23(rs[0]), gra: __x23(rs[1])})); }`,
      r=>r.gr.costo===0 && r.gr.texto==="$0 /porción" && r.gra.costo===500 && r.gra.texto==="$500 /porción");
    await caso("AUD12.F7d (R23-AUD-07, orden y filtros) Explorar ordenado por «más baratas» y por «más proteína»: las recetas válidas (2 g = $10, 100 g = $500) van primero y en ese orden; las mal formadas (g null, −10, 0 y porciones 0) nunca antes que una válida; ninguna mal formada cuenta como la más barata ni con más proteína; el filtro «rápidas» no las cambia de estado",
      `async ()=>{ const rs = [__rec23("qa23f-ov2", [{ref:"qa-a", g:2}]), __rec23("qa23f-ov100", [{ref:"qa-a", g:100}]), __rec23("qa23f-onulo", [{ref:"qa-a", g:null}]), __rec23("qa23f-oneg", [{ref:"qa-a", g:-10}]), __rec23("qa23f-ocero", [{ref:"qa-a", g:0}]), __rec23("qa23f-opor", [{ref:"qa-a", g:100}], 0)];
        return __exp23(rs, ()=>{ EXP_ORDEN = "barata"; const barata = listaExplorar().lista.map(z=>z.r.id); EXP_ORDEN = "proteina"; const proteina = listaExplorar().lista.map(z=>z.r.id); return {barata, proteina}; }); }`,
      r=>{ const malas = ["qa23f-onulo","qa23f-oneg","qa23f-ocero","qa23f-opor"], ok = l => l.length===6 && Math.max(l.indexOf("qa23f-ov2"), l.indexOf("qa23f-ov100")) < Math.min(...malas.map(m=>l.indexOf(m)));
        return ok(r.barata) && r.barata[0]==="qa23f-ov2" && r.barata[1]==="qa23f-ov100" && ok(r.proteina) && r.proteina[0]==="qa23f-ov100"; });
    await caso("AUD12.F7e (R23-AUD-07, interfaz real + recarga) Recetas → Explorar → clic en la tarjeta: la receta con g = −10 no dice «$-50» ni «$0» ni «-1 kcal» en la tarjeta ni en la ficha, y «＋ Agregar a mis recetas» NO la agrega (lo dice); la de 100 g sí se agrega y, después de RECARGAR la página, Mis recetas tiene solo esa, con 100 kcal por porción",
      `async ()=>{ __limpia23(); const rs = [__rec23("qa23f-uneg", [{ref:"qa-a", g:-10}]), __rec23("qa23f-uok", [{ref:"qa-a", g:100}])];
        return __exp23(rs, ()=>({neg: __ui23("qa23f-uneg", true), ok: __ui23("qa23f-uok", true)})); }`,
      r=>{ const t = r.neg.tarjeta + " " + r.neg.ficha; return r.neg.enGrilla && !/\$\s?-\s?\d|\$\s?0\b|-\d+ kcal|-\d+ g prot/.test(t) && r.neg.agregada===0 && r.neg.msg.length > 0
        && r.ok.enGrilla && r.ok.agregada===1 && /\$500 \/porción/.test(r.ok.tarjeta); });
    await recarga(pag);
    await caso("AUD12.F7e2 (R23-AUD-07, después de recargar) Mis recetas: solo la receta válida (ref qa23f-uok), 1 porción, 100 kcal y 10 g de proteína por porción; la mal formada no existe",
      `()=>{ const mias = S.recetas.filter(r=>/^qa23f-u/.test(r.ref||"")).map(r=>({ref: r.ref, por: r.porciones, c: calculaReceta(r, null).porPorcion})); const o = mias.map(m=>({ref: m.ref, por: m.por, kcal: Math.round(m.c.kcal), prot: Math.round(m.c.prot)})); __limpia23(); return o; }`,
      r=>r.length===1 && r[0].ref==="qa23f-uok" && r[0].por===1 && r[0].kcal===100 && r[0].prot===10);
    // ───────── R23-AUD-08 · sin precio por nombre o por umbral ─────────
    await caso("AUD12.F8a (R23-AUD-08, montaje del auditor) arroz 100 g ($500 conocido) + Sal 1 g SIN precio en la tabla → total exacto null, «≥ $500 /porción» y «Sal» en la lista sin precio; Sal sola → «precio desconocido» (no $0). Igual con agua 200 g, pimienta 1 g y especias 0,5 g sin precio, y con 2 g de zanahoria sin precio (umbral de 3 g)",
      `async ()=>{ const rs = [["sal", "qa-s", 1], ["agua", "qa-agua", 200], ["pim", "qa-pim", 1], ["esp", "qa-esp", 0.5], ["z2", "qa-z", 2]].map(([k, ref, g])=>__rec23("qa23f-n" + k, [{ref:"qa-a", g:100}, {ref, g}]));
        const sola = __rec23("qa23f-nsola", [{ref:"qa-s", g:1}]); rs.push(sola);
        return __exp23(rs, ()=>{ const o = {}; rs.forEach(r=>{ o[r.id.slice(6)] = __x23(r); }); return o; }); }`,
      r=>["nsal","nagua","npim","nesp","nz2"].every(k=>r[k].costo===null && r[k].costoMin===500 && r[k].texto==="≥ $500 /porción" && r[k].sinPrecio.length===1)
        && r.nsal.sinPrecio[0]==="Sal" && r.nsola.costo===null && !hayMonto(r.nsola.texto) && r.nsola.texto==="precio desconocido");
    await caso("AUD12.F8b (R23-AUD-08, controles) con precio conocido sí suma: arroz 100 g + zapallo 2 g a $5/g → «$510 /porción» exacto; sal con precio $1/g, 1 g → «$501 /porción»; sal GRATIS explícita (0) → «$500 /porción»",
      `async ()=>{ const a = __rec23("qa23f-c2", [{ref:"qa-a", g:100}, {ref:"qa-zp", g:2}]), b = __rec23("qa23f-csal", [{ref:"qa-a", g:100}, {ref:"qa-s", g:1}]);
        const o = await __exp23([a], ()=>({c2: __x23(a)})); o.sal1 = await __exp23([b], ()=>__x23(b), {"qa-s":[1]}); o.sal0 = await __exp23([b], ()=>__x23(b), {"qa-s":[0]}); return o; }`,
      r=>r.c2.costo===510 && r.c2.texto==="$510 /porción" && r.sal1.costo===501 && r.sal1.texto==="$501 /porción" && r.sal0.costo===500 && r.sal0.texto==="$500 /porción");
    await caso("AUD12.F8c (R23-AUD-08, stock) con sal en la despensa (lote verificado de 1 kg) la receta arroz + sal sin precio SIGUE con total null y «≥ $500 /porción»: tener stock no da el costo unitario",
      `async ()=>{ const D0 = S.despensa; S.despensa = (S.despensa||[]).concat({id:"qa23f-ls", nombre:"Sal QA23F", alim:"qa23f-sal", cantidad:1, unidad:"kg", fecha: hoyISO(), compra: hoyISO(), verificado:true, lugar:"despensa"});
        const r = __rec23("qa23f-st", [{ref:"qa-a", g:100}, {ref:"qa-s", g:1}]); try{ return await __exp23([r], ()=>__x23(r)); } finally { S.despensa = D0; } }`,
      r=>r.costo===null && r.costoMin===500 && r.texto==="≥ $500 /porción");
    await caso("AUD12.F8d (R23-AUD-08, interfaz real) Explorar → tarjeta y ficha de arroz + sal sin precio: la tarjeta dice «≥ $500 /porción» (no «$500 /porción» exacto) y la ficha nombra «Sal» como sin precio; ordenado por «más baratas», la de $510 exacto va antes",
      `async ()=>{ const a = __rec23("qa23f-us", [{ref:"qa-a", g:100}, {ref:"qa-s", g:1}]), b = __rec23("qa23f-uz", [{ref:"qa-a", g:100}, {ref:"qa-zp", g:2}]);
        return __exp23([a, b], ()=>{ const u = __ui23("qa23f-us"); EXP_ORDEN = "barata"; u.orden = listaExplorar().lista.map(z=>z.r.id); return u; }); }`,
      r=>r.enGrilla && /≥ \$500 \/porción/.test(r.tarjeta) && /sin precio: Sal/.test(r.ficha) && r.orden[0]==="qa23f-uz");
    await caso("AUD12.F8e (R23-AUD-08, recetario REAL de 1.560 recetas, con la tabla de precios real) ninguna receta con un ingrediente sin precio muestra un total exacto (costo null y «≥» o «precio desconocido»), y ninguna muestra «$0 /porción» sin que todo su costo se conozca",
      `async ()=>{ await __carga23(); if(!hayPrecios()) await new Promise(ok=>{ cargaPreciosAlimento(()=>ok()); setTimeout(ok, 8000); });
        let exactaConFalta = 0, ejemplo = null, n = 0; for(const r of RECETARIO.recetas){ n++; const falta = (r.ing||[]).some(i=>{ const c = catPorId(i.ref); return !c || precioGramoRef(c.i)==null; });
          const x = infoExpDirecto(r); if(falta && (x.costo!=null || !x.sinPrecio.length)){ exactaConFalta++; if(!ejemplo) ejemplo = r.nombre + " · " + textoCostoExp(x); } }
        return {n, exactaConFalta, ejemplo, precios: hayPrecios()}; }`,
      r=>r.n===1560 && r.precios && r.exactaConFalta===0);
    // ───────── R23-AUD-09 · macros por dimensión ─────────
    await caso("AUD12.F9a (R23-AUD-09, montaje del auditor) catálogo {qa Arroz, k 100, p 10, h null, g null}, receta 100 g y 1 porción: kcal 100 y proteína 10 conocidas; hidratos y grasas null (no 0)",
      `async ()=>{ const r = __rec23("qa23f-m", [{ref:"qa", g:100}]); return __exp23([r], ()=>__x23(r)); }`,
      r=>r.kcal===100 && r.prot===10 && r.carb===null && r.gras===null);
    await caso("AUD12.F9b (R23-AUD-09, negativas por dimensión) kcal sí / proteína no → prot null; proteína sí / kcal no → kcal null; nada conocido → las cuatro null; parcial (50 g completo + 50 g sin hidratos ni grasas) → hidratos = 10 y grasas = 0,5 conocidos como MÍNIMO; valor no numérico («abc») o negativo (−5) → null; cantidad desconocida → las cuatro null. Positivos: un 0 real (h 0, g 0) es 0 exacto; 50 g del completo → 50 kcal, 5 g prot, 10 g hidratos, 0,5 g grasas",
      `async ()=>{ const rs = {kp:[{ref:"qa-kp", g:100}], pk:[{ref:"qa-pk", g:100}], nn:[{ref:"qa-nn", g:100}], par:[{ref:"qa-h20", g:50}, {ref:"qa", g:50}], txt:[{ref:"qa-txt", g:100}], sinG:[{ref:"qa-h20", g:null}], cero:[{ref:"qa-cero", g:100}], c50:[{ref:"qa-h20", g:50}]};
        const recs = Object.entries(rs).map(([k, ing])=>__rec23("qa23f-d" + k, ing));
        return __exp23(recs, ()=>{ const o = {}; recs.forEach(r=>{ const x = infoExpDirecto(r); o[r.id.slice(6)] = {kcal: x.kcal, prot: x.prot, carb: x.carb, gras: x.gras, falta: (x.falta||null)}; }); return o; }); }`,
      r=>{ const R = v => v==null ? v : Math.round(v*100)/100;
        return r.dkp.kcal===100 && r.dkp.prot===null && r.dpk.kcal===null && r.dpk.prot===10 && ["kcal","prot","carb","gras"].every(k=>r.dnn[k]===null && r.dsinG[k]===null)
          && R(r.dpar.carb)===10 && R(r.dpar.gras)===0.5 && Array.isArray(r.dpar.falta) && r.dpar.falta.includes("carb") && r.dpar.falta.includes("gras") && !r.dpar.falta.includes("kcal")
          && r.dtxt.carb===null && r.dtxt.gras===null && r.dtxt.kcal===100
          && r.dcero.carb===0 && r.dcero.gras===0 && Array.isArray(r.dcero.falta) && !r.dcero.falta.length
          && R(r.dc50.kcal)===50 && R(r.dc50.prot)===5 && R(r.dc50.carb)===10 && R(r.dc50.gras)===0.5; });
    await caso("AUD12.F9c (R23-AUD-09, interfaz real: Explorar) la tarjeta de «kcal sí / proteína no» no dice «0 g prot» (dice sin dato); la ficha del montaje del auditor muestra 100 kcal y 10 g de proteína, y en Hidratos y Grasas «—» sin cifra ni porcentaje; la del parcial muestra «≥ 10» en Hidratos (y su porcentaje, si hay, con «≥»); ordenado por «más proteína», la de proteína desconocida no va primera",
      `async ()=>{ const a = __rec23("qa23f-fm", [{ref:"qa", g:100}]), b = __rec23("qa23f-fkp", [{ref:"qa-kp", g:100}]), c = __rec23("qa23f-fpar", [{ref:"qa-h20", g:50}, {ref:"qa", g:50}]);
        return __exp23([a, b, c], ()=>{ __adulto(); const o = {m: __ui23("qa23f-fm"), kp: __ui23("qa23f-fkp"), par: __ui23("qa23f-fpar")}; EXP_ORDEN = "proteina"; o.orden = listaExplorar().lista.map(z=>z.r.id); return o; }); }`,
      r=>{ const sinCifra = f => !!f && !/\d/.test(f.v) && !/\d/.test(f.p);
        return r.kp.enGrilla && !/\b0 g prot/.test(r.kp.tarjeta) && /sin dato/.test(r.kp.tarjeta)
          && /^100/.test(r.m.fm.kcal.v) && /^10(?!\d)/.test(r.m.fm.prot.v) && sinCifra(r.m.fm.carb) && sinCifra(r.m.fm.gras)
          && /^≥ ?10(?!\d)/.test(r.par.fm.carb.v) && (!/\d/.test(r.par.fm.carb.p) || /^≥/.test(r.par.fm.carb.p))
          && r.orden[0]!=="qa23f-fkp"; });
    await caso("AUD12.F9d (R23-AUD-09, Mis recetas) receta propia de 100 g de un alimento con kcal 100 y proteína 10 pero hidratos y grasas DESCONOCIDOS: en su ficha Hidratos y Grasas dicen «—» (sin «≥ 0» ni porcentaje); Calorías 100 y Proteína 10",
      `()=>{ __nut23(); TAB = "recetas"; REC_VISTA = "mias"; FICHA_REC = null; RECETA_ABIERTA = "qa23f-r"; render(); const v = document.querySelector("#vista") || document.body;
        const fm = k => { const e = v.querySelector(".fm-" + k); return e ? {v: (e.querySelector(".fm-v")||{}).textContent || "", p: (e.querySelector(".fm-p")||{}).textContent || ""} : null; };
        const o = {kcal: fm("kcal"), prot: fm("prot"), carb: fm("carb"), gras: fm("gras")}; RECETA_ABIERTA = null; return o; }`,
      r=>{ const sinCifra = f => !!f && !/\d/.test(f.v) && !/\d/.test(f.p); return !!r.kcal && /100/.test(r.kcal.v) && /^10(?!\d)/.test(r.prot.v) && sinCifra(r.carb) && sinCifra(r.gras); });
    await caso("AUD12.F9e (R23-AUD-09, Diario — control, ya lo hacía) el diario del día con 100 g de ese alimento: Carbohidratos y Grasas «sin dato»; Calorías 100 y Proteínas 10",
      `()=>{ __nut23(); TAB = "hoy"; render(); const t = __txt23(vistaHoy()); return {carb: (t.match(/Carbohidratos ([^A-Z]{0,30})/)||[])[1] || "", gras: (t.match(/Grasas ([^A-Z]{0,30})/)||[])[1] || "", kcal: (t.match(/Calorías ([^A-Z]{0,30})/)||[])[1] || ""}; }`,
      r=>/^sin dato/.test(r.carb) && /^sin dato/.test(r.gras) && /^100(?!\d)/.test(r.kcal));
    await caso("AUD12.F9f (R23-AUD-09, Inicio) el círculo de Carbohidratos con lo comido hoy (hidratos desconocidos) no muestra «≥ 0» ni «te quedan … g» como si se supiera: muestra «sin dato»; el de Calorías sí muestra 100",
      `()=>{ __nut23(); TAB = "hoy"; S.prefs.anillo = "carb"; render(); const g = document.querySelector(".anillo-grande"), t = g ? g.textContent.replace(/\\s+/g, " ").trim() : "";
        const ch = [...document.querySelectorAll(".anillo-chico")].map(b=>b.textContent.replace(/\\s+/g, " ").trim()); S.prefs.anillo = "kcal"; render(); return {grande: t, chicos: ch}; }`,
      r=>/sin dato/.test(r.grande) && !/≥ ?0\b/.test(r.grande) && !/te quedan/.test(r.grande) && r.chicos.some(c=>/^.{0,4}100\b.*Calorías/.test(c)));
    await caso("AUD12.F9g (R23-AUD-09, informe) el informe semanal con esa receta planificada NO muestra el reparto de calorías («Proteína 100 %, carbohidratos 0 %, grasa 0 %»): dice que falta el dato",
      `()=>{ __nut23(); TAB = "estadisticas"; render(); const t = __txt23(vistaEstadisticas()); return {reparto: (t.match(/De dónde vienen las calorías.{0,160}/)||[""])[0], pct: /Proteína \\d+%/.test(t) || /Carbohidratos \\d+%/.test(t) || /Grasa \\d+%/.test(t)}; }`,
      r=>!r.pct && /falta/i.test(r.reparto));
    await caso("AUD12.F9h (R23-AUD-09, menú de menor costo, motor) armaMenuBarato con un producto de arroz SIN dato de grasas ni hidratos (y leche y lentejas completas): el menú dice qué dimensión es un mínimo (falta incluye gras y carb) y el texto de la tarjeta no da «X g de grasa» ni «X g de carbohidratos» como exactos",
      `()=>{ const fila = (k, grupo, nut, pg, max) => ({it:{k, nombre:k, grupo, max: max||600, re:/./}, c:{pg, nut, x:{nombre:k}}});
        const filas = [fila("arroz", "cer", {k:360, p:7, h:null, g:null, fi:1}, 0.002, 300), fila("lentejas", "leg", {k:340, p:24, h:50, g:1, fi:10}, 0.004, 150), fila("aceite", "gra", {k:884, p:0, h:0, g:100, fi:0}, 0.003, 50), fila("leche", "lac", {k:60, p:3, h:5, g:3, fi:0}, 0.001, 800)];
        const r = armaMenuBarato({kcal:1200, prot:45, fib:10, min:{}}, filas); if(!r) return {r:null};
        const t = typeof textoMacrosMenu==="function" ? __txt23(textoMacrosMenu(r)) : (r0(r.kcal) + " kcal · " + r0(r.prot) + " g de proteína · " + r0(r.gras) + " g de grasa · " + r0(r.carb) + " g de carbohidratos");
        return {falta: r.falta || null, gras: r.gras, carb: r.carb, texto: t, usaArroz: r.lineas.some(l=>l.it.k==="arroz")}; }`,
      r=>!!r.falta && r.usaArroz && r.falta.includes("gras") && r.falta.includes("carb") && !/(?:^|· )\d+ g de grasa/.test(r.texto) && !/(?:^|· )\d+ g de carbohidratos/.test(r.texto));
    await caso("AUD12.F9j (R23-AUD-09, menú de menor costo, interfaz real) se abre el diálogo REAL «Menú simple de menor costo» con los precios de supermercado de prueba con TODOS los productos sin dato de hidratos y las verduras (zanahoria, cebolla, tomate: el menú siempre usa 300 g) sin dato de grasas: el texto «Al día» no da «X g de grasa» ni «X g de carbohidratos» como exactos",
      `async ()=>{ __adulto(); S.prefs.alergias = []; S.prefs.estilo = ""; S.prefs.miembros = []; if(typeof sincronizaHogar==="function") sincronizaHogar(); guardar("perfil","prefs");
        const ns0 = nutSuper; nutSuper = x => { const r = ns0(x); return r ? Object.assign({}, r, {h:null}, /zanahoria|cebolla|tomate/i.test(x.nombre||"") ? {g:null} : {}) : r; };
        try{ cierraModal(); modalMenuBarato(); for(let i=0;i<300;i++){ const m = document.querySelector("#modal"); if(m && !/Cargando precios/.test(m.textContent)) break; await new Promise(r=>setTimeout(r,100)); }
          const m = document.querySelector("#modal"), t = m ? m.textContent.replace(/\\s+/g, " ") : ""; cierraModal(); const al = (t.match(/Al día.{0,260}/)||[""])[0];
          return {hayMenu: /Al día/.test(t), usaVerd: /zanahoria|cebolla|tomate/i.test(t.slice(t.indexOf("Al día"))), al: al.slice(0, 260)}; }
        finally { nutSuper = ns0; } }`,
      r=>r.hayMenu && !/(?:^|· )\d+ g de grasa/.test(r.al) && !/(?:^|· )\d+ g de carbohidratos/.test(r.al));
    await caso("AUD12.F9i (R23-AUD-09, perfil protegido) con un perfil protegido (14 años) la ficha de Explorar del montaje del auditor no muestra metas ni porcentajes («% del día») en ninguna dimensión",
      `async ()=>{ const r = __rec23("qa23f-pp", [{ref:"qa", g:100}]); const P0 = JSON.stringify(S.perfil); Object.assign(S.perfil, {edad:14}); guardar("perfil");
        try{ return await __exp23([r], ()=>{ const u = __ui23("qa23f-pp"); return {seguro: metas().seguro, pct: /% del día/.test(u.ficha), fm: u.fm}; }); } finally { S.perfil = JSON.parse(P0); guardar("perfil"); } }`,
      r=>r.seguro===true && !r.pct);
    } finally {
      await corre(pag, `()=>{ __limpia23(); return true; }`).catch(()=>{});
    }
    const errores = E.errores.slice(); await cierra(E);
    cs.push({nombre:"AUD12F sin errores de página (higiene: no cierra ningún hallazgo)", ok: !errores.length, clase: errores.length ? "FAIL" : "PASS", detalle: errores.slice(0, 3)});
    return {checks: cs};
  }};
};
