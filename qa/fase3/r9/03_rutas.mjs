// R8-03 (P0): UN contrato de seguridad alimentaria en las 14 rutas. Productos con el alérgeno en un campo SECUNDARIO
// (bebida de nombre genérico con leche en los ingredientes; alimento personalizado; producto concreto de tienda cuyo
// listado declara leche) y controles compatibles. En mayorista/granel se comprueba que la recomendación CONCRETA (el envase
// grande de ese producto) no se ofrezca, no solo que el ingrediente salga del plan.
export default h => {
  const {abre, chk, paso, cierra, ayuda7} = h;
  const RUTAS = String.raw`
  window.__prep9 = (variante, alergias) => {
    S.prefs.alergias = alergias; S.prefs.miembros = []; S.prefs.franjas = ["Desayuno","Almuerzo","Once"]; S.prefs.presupuesto = 80000; S.prefs.sinLimite = false;
    const sec = {
      bebida: {id:"qa9-x", nombre:"Bebida QA9 Clásica", cat:"Bebidas", kcal:60, prot:3, carb:5, gras:3, ref:"ean:7800000009991", ingredientes:["agua","leche en polvo"], alerg:"", trazas:""},
      bebidaOk: {id:"qa9-x", nombre:"Bebida QA9 Clásica", cat:"Bebidas", kcal:60, prot:1, carb:9, gras:1, ref:"ean:7800000009991", ingredientes:["agua","arroz"], alerg:"", trazas:""},
      personal: {id:"qa9-x", nombre:"Batido QA9 de la casa", cat:"Bebidas", kcal:80, prot:4, carb:10, gras:2, ingredientes:["plátano","leche"], origen:"personal"},
      personalOk: {id:"qa9-x", nombre:"Batido QA9 de la casa", cat:"Bebidas", kcal:80, prot:2, carb:14, gras:1, ingredientes:["plátano","agua","avena"], origen:"personal"}}[variante];
    S.alimentos = S.alimentos.filter(x=>!/^qa9-/.test(x.id)).concat(sec, {id:"qa9-alt", nombre:"Jugo QA9 Alternativo", cat:"Bebidas", kcal:50, prot:1, carb:9, gras:1, ref:"qa:alt9"},
      {id:"qa9-arroz", nombre:"Arroz QA9", cat:"Cereales", kcal:360, prot:7, carb:78, gras:1, fib:1});
    // 11.ª ronda: revisión por la vía real (con procedencia y con el envase revisado, 1 L) si la versión probada la tiene
    const a = alimento("qa9-x"); if(a.ref){ a.gramosPorUnidad = 1000; a.unidadMedida = "ml";   /* 12.ª ronda (R11-02): la bebida es de 1 L (ml), como la publica la tienda; antes g y ml se igualaban */
      a.etiquetaOk = typeof revisionEtiqueta==="function" ? revisionEtiqueta(a, alergias) : {alergias, fecha: hoyISO(), version: versionComposicion(a), ref: a.ref}; }
    S.recetas = S.recetas.filter(r=>!/^qa9-/.test(r.id)).concat(["Desayuno","Almuerzo","Once"].flatMap(f=>[1,2,3].map(j=>({id:"qa9-ok-"+f+j, nombre:"Arroz QA9 "+f+" "+j, porciones:1, ing:[{alim:"qa9-arroz", g:60+10*j}], pasos:["Cocer."], franja:[f]}))),
      {id:"qa9-r", nombre:"Desayuno QA9", porciones:1, ing:[{alim:"qa9-x", g:200}], pasos:["Servir en vaso."], franja:["Desayuno"], origen:"importada"});
    S.despensa = (S.despensa||[]).filter(x=>x.alim!=="qa9-x").concat({id:"qa9-lote", alim:"qa9-x", nombre:a.nombre, g:1000, fecha: hoyISO(), ubic:"despensa"});
    guardar("alimentos","recetas","prefs","despensa"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); COMPRA_MEMO = null; };
  window.__rutas9 = (variante, alergias) => {
    __prep9(variante, alergias);
    const a = alimento("qa9-x"), x = {tienda:"Jumbo", url:"https://qa.invalid/9991", nombre: a.nombre, marca:"QA", precio:1500, tam:1000, u:"ml", disp:1, ean: (a.ref||"").startsWith("ean:") ? a.ref.slice(4) : undefined, pk:1500};
    const it = {k:"qa9", nombre:a.nombre, cat:a.cat};
    const r = {}, prueba = (k, fn) => { try{ r[k] = fn(); }catch(e){ r[k] = "error: " + String(e && e.message || e).slice(0,120); } };
    // true = EXCLUIDO en esa ruta
    prueba("recetario", ()=>compatibilidad(receta("qa9-r")).estricta);
    prueba("planificador", ()=>{ S.plan = {}; guardar("plan"); const u = planificaSemana("equilibrado"); return !Object.values(u.plan||{}).some(s=>s && s.rec==="qa9-r"); });
    prueba("menuEconomico", ()=>restriccionProductoMenu(it, x)!==null);
    prueba("menuSupermercado", ()=>(restriccionMenu(it) || restriccionProductoMenu(it, x))!==null);
    prueba("sustituciones", ()=>!sustitutos("qa9-alt", 200).some(s=>s.b.id==="qa9-x"));
    S.plan = {"0|Desayuno": {rec:"qa9-r", porciones:1}}; guardar("plan"); COMPRA_MEMO = null;
    prueba("listaCompras", ()=>!("qa9-x" in ingredientesSemana()));
    prueba("semanaGuardada", ()=>filtraPlanSeguro({"1|Desayuno": {rec:"qa9-r", porciones:1}}, "semana guardada").bloqueadas.length===1);
    prueba("fijada", ()=>{ S.plan = {"3|Desayuno": {rec:"qa9-r", porciones:1, fijo:true}}; guardar("plan"); const u = planificaSemana("equilibrado"); return !Object.values(u.plan||{}).some(s=>s && s.rec==="qa9-r"); });
    prueba("importada", ()=>!puedeEntrarAlPlan("qa9-r").ok);
    prueba("planSincronizado", ()=>{ S.plan = {"2|Desayuno": {rec:"qa9-r", porciones:1}}; const bl = validaPlanSync(); return bl.length===1 && !S.plan["2|Desayuno"]; });
    if(typeof restauraCuarentena==="function") try{ restauraCuarentena(); }catch(e){}
    prueba("despensa", ()=>!quePuedoCocinar(50).some(q=>q.r && q.r.id==="qa9-r"));
    prueba("alimentoPersonalizado", ()=>variante.startsWith("personal") ? compatibilidad(receta("qa9-r")).estricta && !puedeEntrarAlPlan("qa9-r").ok : seguridadDe(a).estado!=="compatible");
    // mayorista y granel: dos envases del MISMO alimento (chico en Jumbo, grande en Alvi); la recomendación concreta
    S.precios = S.precios.filter(p=>p.alim!=="qa9-x").concat(
      {id:"qa9-p1", alim:"qa9-x", tienda:"Jumbo", tipo:"ref", precio:1500, cant:1000, unidad:"g", merma:0, mermaTipo:"pct", fecha: hoyISO(), oferta:false, origen:"super-web", nota: a.nombre+" 1 L", url:"https://qa.invalid/9991"},
      {id:"qa9-p2", alim:"qa9-x", tienda:"Alvi", tipo:"ref", precio:5000, cant:5000, unidad:"g", merma:0, mermaTipo:"pct", fecha: hoyISO(), oferta:false, origen:"super-web", nota: a.nombre+" 5 L", url:"https://qa.invalid/9991-5l"});
    guardar("precios"); COMPRA_MEMO = null;
    prueba("mayorista", ()=>{ const g = granelDe("qa9-x", 1000); return !g || !g.grande || g.grande.store!=="Alvi"; });
    prueba("granel", ()=>!opcionesCompra("qa9-x", 4000).some(o=>o.precio && /qa\.invalid\/9991/.test(o.precio.url||"")));
    return r; };
  // producto CONCRETO de tienda cuyo listado declara leche (campo secundario), para un alimento genérico compatible
  window.__concreto9 = (alergias, declara) => {
    __prep9("bebidaOk", alergias);
    S.alimentos = S.alimentos.filter(x=>x.id!=="qa9-x2").concat({id:"qa9-x2", nombre:"Bebida QA9 Clásica", cat:"Bebidas", kcal:60, prot:1, carb:9, gras:1, ref:"ean:7800000009992", ingredientes:["agua","arroz"], alerg:"", trazas:""});
    const b = alimento("qa9-x2"); b.gramosPorUnidad = 1000; b.unidadMedida = "ml"; /* 12.ª ronda (R11-02): 1 L en ml */ b.etiquetaOk = typeof revisionEtiqueta==="function" ? revisionEtiqueta(b, alergias) : {alergias, fecha: hoyISO(), version: versionComposicion(b), ref: b.ref};   // 11.ª ronda: vía real
    if(!SW) SW = {items:[], tiendas:{}}; SW.items = (SW.items||[]).filter(y=>!/qa\.invalid/.test(y.url||"")).concat(
      {tienda:"Alvi", url:"https://qa.invalid/9992-5l", ean:"7800000009993", nombre:"Bebida QA9 Clásica 5 L", alerg: declara, trazas:"", precio:5000, tam:5000, u:"ml", disp:1, pk:1000},
      {tienda:"Jumbo", url:"https://qa.invalid/9992", ean:"7800000009992", nombre:"Bebida QA9 Clásica 1 L", alerg:"", trazas:"", precio:1500, tam:1000, u:"ml", disp:1, pk:1500});
    SW._porAl = null; SW._porUrl = null;
    S.precios = S.precios.filter(p=>p.alim!=="qa9-x").concat(
      {id:"qa9-q1", alim:"qa9-x", tienda:"Jumbo", tipo:"ref", precio:1500, cant:1000, unidad:"g", merma:0, mermaTipo:"pct", fecha: hoyISO(), oferta:false, origen:"super-web", nota:"Bebida QA9 Clásica 1 L", url:"https://qa.invalid/9992"},
      {id:"qa9-q2", alim:"qa9-x", tienda:"Alvi", tipo:"ref", precio:5000, cant:5000, unidad:"g", merma:0, mermaTipo:"pct", fecha: hoyISO(), oferta:false, origen:"super-web", nota:"Bebida QA9 Clásica 5 L", url:"https://qa.invalid/9992-5l"});
    guardar("alimentos","precios"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); COMPRA_MEMO = null;
    const g = granelDe("qa9-x", 1000), ops = opcionesCompra("qa9-x", 4000);
    return {granelGrande: g && g.grande ? g.grande.store : null, recomiendaGrande: !!(g && g.grande && g.grande.store==="Alvi" && g.conviene!==false && g.recomendado!==false),
      opciones: ops.map(o=>({tienda:o.tienda, url: o.precio && o.precio.url, costo:o.costo})), ofrece5L: ops.some(o=>o.precio && o.precio.url==="https://qa.invalid/9992-5l"),
      ofrece1L: ops.some(o=>o.precio && o.precio.url==="https://qa.invalid/9992")}; };`;
  const RUTAS14 = ["recetario","planificador","menuEconomico","menuSupermercado","sustituciones","listaCompras","mayorista","granel","semanaGuardada","fijada","importada","planSincronizado","despensa","alimentoPersonalizado"];
  return {
  async "RUT-R9"(nav, base){
    const cs = [], act = {};
    const P = await abre(nav, base); await ayuda7(P.pag);
    await P.pag.evaluate(()=>{ __adulto(); S.tiendas = (S.tiendas||[]).filter(t=>!["Jumbo","Alvi"].includes(t.nombre)).concat({nombre:"Jumbo", tipo:"Supermercado", ok:true}, {nombre:"Alvi", tipo:"Mayorista", ok:true}); guardar("tiendas"); });
    await P.pag.addScriptTag({content: RUTAS});
    for(const [variante, nom, excluye] of [["bebida","bebida de nombre genérico con «leche en polvo» en los ingredientes (envasado, etiqueta «revisada»)", true],
        ["personal","alimento personalizado «Batido QA9 de la casa» con leche en los ingredientes", true],
        ["bebidaOk","(control) la misma bebida con agua y arroz, etiqueta revisada para leche", false],
        ["personalOk","(control) batido personalizado con agua y avena", false]]){
      const r = await P.pag.evaluate(([v])=>__rutas9(v, ["leche"]), [variante]); act[variante] = r;
      // en los controles, las rutas de producto de tienda (menú económico / por supermercado) solo aplican a la bebida envasada
      // enlazada por su código; un alimento personalizado no tiene producto de tienda
      const noAplica = ["mayorista","granel","despensa","alimentoPersonalizado","sustituciones","planificador"].concat(variante==="personalOk" ? ["menuEconomico","menuSupermercado"] : []);
      const malas = RUTAS14.filter(k=>excluye ? r[k]!==true : !noAplica.includes(k) && r[k]!==false);
      cs.push(chk(`R8-03 · ${nom}, alergia a la leche: ${excluye ? "EXCLUIDO" : "permitido"} igual en las 14 rutas (${RUTAS14.join(", ")})`,
        RUTAS14.every(k=>k in r) && malas.length===0, {resultado: r, distintas: malas}));
    }
    // producto concreto: el listado del envase de 5 L declara leche
    act.concretoLeche = await P.pag.evaluate(()=>__concreto9(["leche"], "leche"));
    cs.push(chk("R8-03 · mayorista: el envase de 5 L cuyo listado declara LECHE no se recomienda como compra grande (granelDe) ni se ofrece en las opciones de compra, con alergia a la leche",
      !act.concretoLeche.recomiendaGrande && act.concretoLeche.granelGrande!=="Alvi" && !act.concretoLeche.ofrece5L, act.concretoLeche));
    cs.push(chk("R8-03 · control: el envase de 1 L revisado (sin leche) del mismo alimento SÍ se ofrece", act.concretoLeche.ofrece1L, act.concretoLeche));
    act.concretoSin = await P.pag.evaluate(()=>{ S.prefs.alergias = []; return __concreto9([], ""); });
    cs.push(chk("R8-03 · control sin restricciones en el hogar: el envase grande de 5 L sí se ofrece como opción de compra", act.concretoSin.ofrece5L, act.concretoSin));
    await cierra(P);
    return {checks: cs, actual: act};
  }};
};
