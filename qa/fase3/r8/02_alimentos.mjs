// R7-02 (P0): la revisión de una etiqueta queda atada a una versión de la composición; dos composiciones distintas no se
// concatenan. R7-03 (P0): un mismo producto da el MISMO resultado de seguridad en todas las rutas.
export default h => {
  const {abre, recarga, chk, paso, pasoReq, ronda, cierra, dosEquipos, ayuda7, clic} = h;
  const AL = String.raw`
  window.__aliBase = (campos) => { S.alimentos = S.alimentos.filter(x=>x.id!=="qa-gal8").concat(Object.assign({id:"qa-gal8", nombre:"Galletas QA", cat:"Cereales", kcal:450, prot:7, carb:70, gras:15, fib:4,
      ref:"ean:7800000000888", ingredientes:["harina de avena","azúcar"], alerg:"", trazas:"",
      gramosPorUnidad:200, unidadMedida:"g"}, campos||{}));   // 12.ª ronda (R11-02): el envase revisado (200 g) queda anotado: una revisión sin presentación no vale
    S.recetas = S.recetas.filter(r=>r.id!=="qa-r-gal8").concat({id:"qa-r-gal8", nombre:"Colación QA galletas", porciones:1, ing:[{alim:"qa-gal8", g:40}], pasos:["Servir."], franja:["Colación"]});
    guardar("alimentos","recetas"); };
  window.__revisa = (al) => { const a = alimento("qa-gal8"); a.etiquetaOk = {alergias: al, fecha: hoyISO(), version: typeof versionComposicion==="function" ? versionComposicion(a) : undefined}; if(a.etiquetaOk.version===undefined) delete a.etiquetaOk.version;
    if(typeof equipoSync==="function") Object.assign(a.etiquetaOk, {alimento: a.id, ref: a.ref || "", equipo: equipoSync()});
    /* 12.ª ronda (R11-02): la revisión se crea como el botón «Revisé el envase» (revisionEtiqueta, con la presentación revisada); una revisión hecha a mano sin presentación ya no vale para un envasado */
    if(typeof revisionEtiqueta==="function" && typeof presentacionDe==="function" && presentacionDe(a)){ const f = a.etiquetaOk.fecha; a.etiquetaOk = Object.assign(revisionEtiqueta(a, al), {fecha: f}); }
    guardar("alimentos"); };   // 11.ª ronda (R10-02): con su procedencia, como el botón
  window.__estAli = (alergias) => { S.prefs.alergias = alergias; S.prefs.miembros = []; if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); const a = alimento("qa-gal8") || {}; const c = compatibilidad(receta("qa-r-gal8"));
    return {ok: c.ok, estricta: c.estricta, motivos: c.motivosEstrictos, entra: puedeEntrarAlPlan("qa-r-gal8").ok, ingredientes: a.ingredientes, alerg: a.alerg, trazas: a.trazas, nombre: a.nombre, marca: a.marca,
      etiqueta: a.etiquetaOk || null, vigente: typeof etiquetaVigente==="function" ? etiquetaVigente(a) : null, conflicto: a.composicionConflicto || null}; };`;
  const prep = async p => { await p.addScriptTag({content: AL}); };
  const vals = (x, campo) => x && x.conflicto && Array.isArray(x.conflicto.valores) ? x.conflicto.valores.map(v=>JSON.stringify((v.v||{})[campo])) : [];
  return {
  async "ALI-R8"(nav, base){
    const cs = [], act = {};
    const E = await dosEquipos(nav, base, null); const {A, B} = E; await ayuda7(A.pag); await ayuda7(B.pag); await prep(A.pag); await prep(B.pag);
    cs.push(chk("preparación: dos equipos conectados a la misma cuenta", E.ok, {s0:E.s0, s1:E.s1}));
    // base común: galleta revisada para leche y maní (con la versión de su composición), sincronizada en los dos
    const base0 = async (campos) => { await A.pag.evaluate(c=>{ __aliBase(c); __revisa(["leche","maní"]); }, campos||{}); await ronda([A.pag, B.pag, A.pag, B.pag]); };
    const ambos = async (fa, fb, orden) => { await A.pag.evaluate(fa); await B.pag.evaluate(fb); await ronda(orden==="BA" ? [B.pag, A.pag, B.pag, A.pag] : [A.pag, B.pag, A.pag, B.pag]); };
    const lee = async (al) => ({A: await A.pag.evaluate(a=>__estAli(a), al), B: await B.pag.evaluate(a=>__estAli(a), al)});
    // 1 · cambio simultáneo de ingredientes (A quita, B agrega suero de leche) — en los dos órdenes
    for(const orden of ["AB","BA"]){
      await base0();
      await ambos(()=>{ alimento("qa-gal8").ingredientes = ["harina de avena"]; guardar("alimentos"); }, ()=>{ alimento("qa-gal8").ingredientes = ["harina de avena","suero de leche"]; guardar("alimentos"); }, orden);
      const r = await lee(["leche"]); act["ing_"+orden] = r;
      cs.push(chk(`R7-02 · ingredientes cambiados a la vez (avena / avena + suero de leche), sincronizado ${orden==="AB"?"A→B":"B→A"}: en los dos equipos la galleta es INCOMPATIBLE con leche, la revisión anterior ya no vale y quedan las dos composiciones anotadas`,
        [r.A, r.B].every(x=>x.estricta===true && x.entra===false && !x.vigente && x.conflicto && x.conflicto.estado==="pendiente" && vals(x,"ingredientes").length===2), r));
    }
    cs.push(chk("R7-02 · A∪B = B∪A: el conflicto anotado (valores) es el mismo en los dos órdenes",
      JSON.stringify((act.ing_AB.A.conflicto||{}).valores)===JSON.stringify((act.ing_BA.A.conflicto||{}).valores) && act.ing_AB.A.estricta===act.ing_BA.A.estricta, {AB: act.ing_AB.A.conflicto, BA: act.ing_BA.A.conflicto}));
    // 2 · alérgenos y trazas cambiados a la vez
    await base0();
    await ambos(()=>{ alimento("qa-gal8").trazas = "maní"; guardar("alimentos"); }, ()=>{ alimento("qa-gal8").alerg = "soya"; guardar("alimentos"); });
    act.altr = {mani: await lee(["maní"]), soya: await lee(["soya"])};
    cs.push(chk("R7-02 · A anota trazas de maní y B alérgeno soya a la vez: incompatible para maní (traza de A) Y para soya (alérgeno de B) en los dos equipos; no queda revisada",
      [act.altr.mani.A, act.altr.mani.B, act.altr.soya.A, act.altr.soya.B].every(x=>x.estricta && !x.vigente), act.altr));
    // 3 · advertencia eliminada en un equipo mientras el otro edita otra cosa
    await base0({trazas:"maní"}); await A.pag.evaluate(()=>{ __revisa(["leche"]); }); await ronda([A.pag, B.pag]);
    await ambos(()=>{ alimento("qa-gal8").trazas = ""; guardar("alimentos"); }, ()=>{ alimento("qa-gal8").kcal = 455; guardar("alimentos"); });
    act.quita = await lee(["maní"]);
    cs.push(chk("R7-02 · A borra «trazas: maní» mientras B cambia las calorías: la traza de maní SIGUE contando (incompatible para maní) hasta que alguien confirme la composición",
      [act.quita.A, act.quita.B].every(x=>x.estricta), act.quita));
    // 4 · cambio de marca / nombre comercial con la misma ref (sin concurrencia): la revisión anterior no vale
    await base0(); await A.pag.evaluate(()=>{ const a = alimento("qa-gal8"); a.marca = "Otra marca QA"; a.nombre = "Galletas QA Otra marca"; guardar("alimentos"); }); await ronda([A.pag, B.pag, A.pag, B.pag]);
    act.marca = await lee(["leche"]);
    cs.push(chk("R7-02 · cambio de marca y nombre con la MISMA ref: la revisión de la etiqueta anterior deja de valer (desconocida: se pide revisar), en los dos equipos",
      [act.marca.A, act.marca.B].every(x=>x.estricta && !x.vigente && x.motivos.some(m=>/sin revisar|revisa/i.test(m))), act.marca));
    // 5 · composición cambiada con la misma ref en UN equipo (ingrediente nuevo sin leche): tampoco vale la revisión
    await base0(); await A.pag.evaluate(()=>{ alimento("qa-gal8").ingredientes = ["harina de avena","azúcar","lecitina"]; guardar("alimentos"); }); await ronda([A.pag, B.pag, A.pag, B.pag]);
    act.comp = await lee(["leche"]);
    cs.push(chk("R7-02 · ingredientes nuevos (lecitina) con la misma ref, sin concurrencia: la revisión anterior no vale; no es «compatible» hasta revisar de nuevo",
      [act.comp.A, act.comp.B].every(x=>x.estricta && !x.vigente), act.comp));
    // 6 · revisado en un equipo, «deshacer revisión» en el otro, a la vez
    await base0();
    await ambos(()=>{ alimento("qa-gal8").kcal = 451; guardar("alimentos"); }, ()=>{ delete alimento("qa-gal8").etiquetaOk; guardar("alimentos"); });
    act.deshace = await lee(["leche"]);
    cs.push(chk("R7-02 · revisado en A y «deshacer» en B a la vez: no queda revisada en ninguno", [act.deshace.A, act.deshace.B].every(x=>x.estricta && !x.vigente), act.deshace));
    // 7 · dos revisiones de composiciones distintas
    await base0();
    await ambos(()=>{ const a = alimento("qa-gal8"); a.ingredientes = ["harina de avena","miel"]; __revisa(["leche"]); }, ()=>{ const a = alimento("qa-gal8"); a.ingredientes = ["harina de avena","cacao"]; __revisa(["leche"]); });
    act.dosRev = await lee(["leche"]);
    cs.push(chk("R7-02 · dos equipos revisan la etiqueta de DOS composiciones distintas a la vez: conflicto pendiente y ninguna revisión vale", [act.dosRev.A, act.dosRev.B].every(x=>x.estricta && !x.vigente && x.conflicto && x.conflicto.estado==="pendiente"), act.dosRev));
    // control positivo: misma composición revisada en los dos (cambio de calorías en ambos)
    await base0();
    await ambos(()=>{ alimento("qa-gal8").kcal = 452; guardar("alimentos"); }, ()=>{ alimento("qa-gal8").kcal = 453; guardar("alimentos"); });
    act.ctl = await lee(["leche"]);
    cs.push(chk("R7-02 (control) · cambio a la vez de algo que NO es composición (calorías): la revisión de la misma composición sigue valiendo y la galleta es compatible",
      [act.ctl.A, act.ctl.B].every(x=>x.ok===true && x.vigente===true && !(x.conflicto && x.conflicto.estado==="pendiente")), act.ctl));
    // recarga: el conflicto (del caso 7) persiste
    await base0();
    await ambos(()=>{ alimento("qa-gal8").ingredientes = ["harina de avena"]; guardar("alimentos"); }, ()=>{ alimento("qa-gal8").ingredientes = ["harina de avena","suero de leche"]; guardar("alimentos"); });
    await recarga(A.pag); await recarga(B.pag); await ayuda7(A.pag); await ayuda7(B.pag); await prep(A.pag); await prep(B.pag);
    act.recarga = await lee(["leche"]);
    cs.push(chk("R7-02 · tras recargar los dos equipos: el conflicto sigue pendiente y la galleta sigue incompatible", [act.recarga.A, act.recarga.B].every(x=>x.estricta && x.conflicto && x.conflicto.estado==="pendiente"), act.recarga));
    // resolución explícita con clic real: elegir la versión SIN leche → sigue sin revisar (desconocida); revisar con clic → compatible
    await pasoReq(cs, B.pag, ["eligeComposicion","tarjetaComposicion"], "R7-02 · la persona elige la composición del envase (clic real) y después revisa la etiqueta (clic real): recién entonces es compatible; el registro de la resolución queda y se sincroniza", async ()=>{
      await B.pag.evaluate(()=>{ ALIM_ABIERTO = "qa-gal8"; SUBVISTA = null; ir("alimentos"); if(typeof abreAlimento==="function") abreAlimento("qa-gal8"); render(); });
      const sinSuero = await B.pag.evaluate(()=>{ const c = alimento("qa-gal8").composicionConflicto; return (c.valores||[]).findIndex(v=>!(v.v.ingredientes||[]).includes("suero de leche")); });
      const hay = await B.pag.evaluate(()=>!!document.querySelector("#comp-conflicto"));
      if(!hay) return {ok:false, det:"la tarjeta del conflicto no aparece en la ficha del alimento"};
      await clic(B.pag, `[data-comp-elige="qa-gal8|${sinSuero}"]`); await B.pag.waitForTimeout(150);
      const tras = await B.pag.evaluate(()=>__estAli(["leche"]));
      await clic(B.pag, '[data-etiqueta-ok="qa-gal8"]');
      /* 12.ª ronda (R11-02): revisar el envase abre un formulario que ANOTA la presentación revisada (#re-si); antes era una confirmación (#cf-si) */
      await B.pag.waitForSelector("#cf-si, #re-si", {timeout:4000});
      if(await B.pag.$("#re-si")){ if(await B.pag.$eval("#re-cant", e=>!e.readOnly)){ await B.pag.fill("#re-cant", "200"); await B.pag.selectOption("#re-u", "g"); } await clic(B.pag, "#re-si"); }
      else await clic(B.pag, "#cf-si"); await B.pag.waitForTimeout(150);
      const rev = await B.pag.evaluate(()=>__estAli(["leche"]));
      await ronda([B.pag, A.pag, B.pag, A.pag]); const enA = await A.pag.evaluate(()=>__estAli(["leche"]));
      act.resuelve = {tras, rev, enA};
      return {ok: tras.estricta && !tras.vigente && tras.conflicto && tras.conflicto.estado==="resuelto" && rev.ok===true && rev.vigente===true && enA.ok===true && enA.conflicto && enA.conflicto.estado==="resuelto", det: act.resuelve}; });
    for(const e of [A, B]) if(e.errores.length) cs.push(chk("sin errores de página (dos equipos)", false, e.errores.slice(0,3)));
    await cierra(A, B);

    // ───────── R7-03: el mismo producto, el mismo resultado en las 12 rutas ─────────
    const P = await abre(nav, base); await ayuda7(P.pag);
    const RUTAS = String.raw`window.__rutas = (campos, alergias) => {
      S.prefs.alergias = alergias; S.prefs.miembros = []; S.prefs.franjas = ["Desayuno","Almuerzo","Once"];
      const ean = "7800000000999", ref = "ean:"+ean;
      S.alimentos = S.alimentos.filter(x=>!/^qa-beb/.test(x.id)).concat(Object.assign({id:"qa-beb", nombre:"Bebida QA Clásica", cat:"Bebidas", kcal:60, prot:3, carb:5, gras:3, ref, ingredientes:"", alerg:"", trazas:"", nombreOriginal:""}, campos),
        {id:"qa-beb2", nombre:"Bebida QA Alternativa", cat:"Bebidas", kcal:50, prot:1, carb:9, gras:1, ref:"qa:beb2"});
      const a = alimento("qa-beb"); a.etiquetaOk = {alergias: alergias, fecha: hoyISO()}; if(typeof versionComposicion==="function") a.etiquetaOk.version = versionComposicion(a);
      if(typeof equipoSync==="function") Object.assign(a.etiquetaOk, {alimento: a.id, ref: a.ref || "", equipo: equipoSync(), envase: 1000});
      /* 12.ª ronda (R11-02): la bebida es de 1 L en ml (como la publica la tienda) y la revisión se crea como el botón, con esa presentación; antes g y ml se igualaban y la presentación no se exigía */
      if(typeof revisionEtiqueta==="function" && typeof presentacionDe==="function"){ a.gramosPorUnidad = 1000; a.unidadMedida = "ml"; const f = a.etiquetaOk.fecha; a.etiquetaOk = Object.assign(revisionEtiqueta(a, alergias), {fecha: f}); }   // 11.ª ronda (R10-02/R10-03): con su procedencia y el envase revisado (1 L, el que publica la tienda)
      ["Desayuno","Almuerzo","Once"].forEach((f,i)=>{ S.alimentos = S.alimentos.filter(x=>x.id!=="qa-arroz8").concat({id:"qa-arroz8", nombre:"Arroz QA", cat:"Cereales", kcal:360, prot:7, carb:78, gras:1, fib:1}); });
      S.recetas = S.recetas.filter(r=>!/^qa-r-(beb|ok8)/.test(r.id)).concat(["Desayuno","Almuerzo","Once"].flatMap(f=>[1,2,3].map(j=>({id:"qa-r-ok8-"+f+j, nombre:"Arroz QA "+f+" "+j, porciones:1, ing:[{alim:"qa-arroz8", g:60+10*j}], pasos:["Cocer."], franja:[f]}))));
      S.recetas = S.recetas.concat({id:"qa-r-beb", nombre:"Desayuno QA bebida", porciones:1, ing:[{alim:"qa-beb", g:200}], pasos:["Servir en vaso."], franja:["Desayuno"], origen:"importada"});
      guardar("alimentos","recetas","prefs"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); COMPRA_MEMO = null;
      const x = {tienda:"Jumbo", url:"https://www.jumbo.cl/"+ean+"/p", nombre:"Bebida QA Clásica 1 L", marca:"QA", precio:1500, tam:1000, u:"ml", disp:1, al:"qa-cat-beb", ean, pk:1500};
      const it = {k:"qa", nombre:"Bebida QA Clásica", cat:"Bebidas"};
      const r = {}, prueba = (k, fn) => { try{ r[k] = fn(); }catch(e){ r[k] = "error: " + String(e && e.message || e).slice(0,120); } };
      prueba("recetas", ()=>compatibilidad(receta("qa-r-beb")).estricta);
      prueba("menuBarato", ()=>restriccionProductoMenu(it, x)!==null);
      prueba("menuTienda", ()=>(restriccionMenu(it) || restriccionProductoMenu(it, x))!==null);   // la misma regla que la línea del menú por tienda
      prueba("sustituciones", ()=>!sustitutos("qa-beb2", 200).some(s=>s.b.id==="qa-beb"));
      S.plan = {"0|Desayuno": {rec:"qa-r-beb", porciones:1}}; guardar("plan"); COMPRA_MEMO = null;
      prueba("listaCompras", ()=>!("qa-beb" in ingredientesSemana()));
      prueba("productoConcreto", ()=>!productoSeguro(a, x));
      prueba("semanaGuardada", ()=>filtraPlanSeguro({"1|Desayuno": {rec:"qa-r-beb", porciones:1}}, "semana guardada").bloqueadas.length===1);
      prueba("importada", ()=>!puedeEntrarAlPlan("qa-r-beb").ok);
      S.plan = {"2|Desayuno": {rec:"qa-r-beb", porciones:1}}; prueba("planSincronizado", ()=>{ const bl = validaPlanSync(); return bl.length===1 && !S.plan["2|Desayuno"]; });
      if(typeof restauraCuarentena==="function") try{ restauraCuarentena(); }catch(e){}
      S.plan = {"3|Desayuno": {rec:"qa-r-beb", porciones:1, fijo:true}}; guardar("plan"); prueba("fijada", ()=>{ const u = planificaSemana("equilibrado"); return !Object.values(u.plan||{}).some(s=>s && s.rec==="qa-r-beb"); });   // el planificador devuelve la semana propuesta
      S.plan = {"0|Desayuno": {rec:"qa-r-beb", porciones:7}}; guardar("plan"); COMPRA_MEMO = null; 
      prueba("mayorista", ()=>{ SUBVISTA = null; ir("compras"); render(); return true; } ) && 0; if(r.mayorista===true) prueba("mayorista", ()=>!(document.querySelector("#vista")||{innerHTML:""}).innerHTML.includes("Bebida QA Clásica") || !("qa-beb" in ingredientesSemana()));
      return r; };
    window.__fresco = nombres => nombres.map(nm=>{ const c = (CATALOGO||[]).find(z=>z.c==="Verduras" && /^Lechuga/i.test(z.n)) || (CATALOGO||[]).find(z=>z.c==="Verduras"); return [nm, frescoSinEtiqueta({nombre:nm, al: c && c.i, url:"https://www.lider.cl/qa/"+nm.length, ean:"1"+nm.length})]; });`;
    await P.pag.evaluate(async ()=>{ __adulto(); if(!CATALOGO) await new Promise(ok=>cargaCatalogo(ok)); });
    await P.pag.addScriptTag({content: RUTAS});
    const CENTRAL = [
      ["nombre original «Leche entera UHT»", {nombreOriginal:"Leche entera UHT"}, ["leche"], true],
      ["alérgenos declarados «leche» (nombre original vacío)", {alergenos:"leche"}, ["leche"], true],
      ["alérgeno declarado «maní»", {alerg:"maní"}, ["maní"], true],
      ["ingredientes con «lecitina de soya»", {ingredientes:["agua","lecitina de soya"]}, ["soya"], true],
      ["traza declarada «puede contener maní»", {trazas:"maní"}, ["maní"], true],
      ["(control) nombre original «Bebida de arroz», etiqueta revisada para leche", {nombreOriginal:"Bebida de arroz"}, ["leche"], false],
      ["(control) alérgeno «soya» con alergia a la leche, etiqueta revisada para leche", {alerg:"soya"}, ["leche"], false]];
    for(const [nom, campos, al, excluye] of CENTRAL){
      const r = await P.pag.evaluate(([c, a])=>__rutas(c, a), [campos, al]); act["rutas_"+nom] = r;
      const malas = Object.entries(r).filter(([k,v])=>excluye ? v!==true : (k==="recetas"||k==="menuBarato"||k==="menuTienda"||k==="productoConcreto"||k==="importada"||k==="semanaGuardada"||k==="planSincronizado") && v!==false);
      cs.push(chk(`R7-03 · producto genérico «Bebida QA Clásica» con ${nom}, alergia ${al.join(", ")}: ${excluye ? "EXCLUIDO" : "permitido"} igual en las rutas (recetas, menú barato, menú por tienda, sustituciones, lista, producto concreto, semana guardada, importada, plan sincronizado, fijada, mayorista)`,
        malas.length===0, {resultado: r, distintas: malas.map(m=>m[0])}));
    }
    await paso(cs, "R7-03 · frescos: «Lechuga bolsa 250 g», «Lechuga en bandeja», «Mezcla de lechugas preparada» y «Lechuga lavada lista» se tratan como ENVASADOS; «Lechuga granel kg» y «Lechuga malla» siguen como frescos", async ()=>{
      const r = await P.pag.evaluate(()=>__fresco(["Lechuga bolsa 250 g","Lechuga en bandeja","Mezcla de lechugas preparada","Lechuga lavada lista","Lechuga granel kg","Lechuga malla 1 un"])); act.frescos = r;
      const m = Object.fromEntries(r); return {ok: !m["Lechuga bolsa 250 g"] && !m["Lechuga en bandeja"] && !m["Mezcla de lechugas preparada"] && !m["Lechuga lavada lista"] && m["Lechuga granel kg"]===true && m["Lechuga malla 1 un"]===true, det: r}; });
    // la memoria de seguridad no devuelve un resultado viejo: el mismo producto, primero sin leche y después con el nombre original con leche
    await paso(cs, "R7-03 · memoria (SEG_MEMO): cambiar SOLO el nombre original del alimento enlazado cambia el resultado del producto concreto sin limpiar la memoria", async ()=>{
      /* auditoría 10 (R21-AUD-03): la oferta publica SU envase (1 L en ml, el revisado, como la oferta de las rutas de arriba). Antes no
         publicaba tamaño y heredaba el de la revisión (el defecto que corrige R21-AUD-03): con la corrección «antes» daba false por el
         tamaño y la prueba ya no probaba la memoria. «Sin tamaño» queda como negativo aparte */
      const r = await P.pag.evaluate(()=>{ __rutas({nombreOriginal:"Bebida de arroz"}, ["leche"]); const a = alimento("qa-beb"), x = {tienda:"Jumbo", url:"https://www.jumbo.cl/7800000000999/p", nombre:"Bebida QA Clásica 1 L", ean:"7800000000999", al:"qa-cat-beb", tam:1000, u:"ml"};
        const antes = productoSeguro(a, x); a.nombreOriginal = "Leche entera"; const despues = productoSeguro(a, x); return {antes, despues}; });
      act.memo = r; return {ok: r.antes===true && r.despues===false, det: r}; });
    await paso(cs, "auditoría 10 (R21-AUD-03) · la misma bebida revisada (1 L) con una oferta que NO publica tamaño: el producto concreto no vale (no hereda el envase revisado)", async ()=>{
      const r = await P.pag.evaluate(()=>{ __rutas({nombreOriginal:"Bebida de arroz"}, ["leche"]); const a = alimento("qa-beb"), x = {tienda:"Jumbo", url:"https://www.jumbo.cl/7800000000999/p", nombre:"Bebida QA Clásica 1 L", ean:"7800000000999", al:"qa-cat-beb"};
        return {sinTam: productoSeguro(a, x), conTam: productoSeguro(a, Object.assign({}, x, {tam:1000, u:"ml"}))}; });
      act.memoSinTam = r; return {ok: r.sinTam===false && r.conTam===true, det: r}; });
    if(P.errores.length) cs.push(chk("sin errores de página (rutas)", false, P.errores.slice(0,3)));
    await P.ctx.close();
    return {checks: cs, actual: act};
  }};
};
