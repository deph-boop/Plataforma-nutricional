// R8-02 (P0): la revisión de una etiqueta cubre SOLO la composición revisada. No se le asigna una huella automática a una
// revisión antigua ni a un objeto temporal (producto de tienda armado al vuelo). La revisión guarda producto, versión exacta
// de la composición, alérgenos verificados, fecha, procedencia y estado de conflicto; sin esa evidencia queda pendiente.
// Esperados: «compatible» solo si la composición revisada es la que se evalúa; si no, desconocida o incompatible.
export default h => {
  const {abre, recarga, chk, paso, ronda, cierra, dosEquipos, equipoNuevo, ayuda7, clic, sync, espera} = h;
  const EAN = "7800000000889", REF = "ean:" + EAN;
  const AL = String.raw`
  window.__aliBase = (campos) => { S.alimentos = S.alimentos.filter(x=>x.id!=="qa-gal9").concat(Object.assign({id:"qa-gal9", nombre:"Galletas QA9", cat:"Cereales", kcal:450, prot:7, carb:70, gras:15, fib:4,
      ref:"${REF}", ingredientes:["harina de avena","azúcar"], alerg:"", trazas:"",
      gramosPorUnidad:200, unidadMedida:"g"}, campos||{}));   // 12.ª ronda (R11-02): el envase revisado (200 g) queda anotado: una revisión sin presentación no vale
    S.recetas = S.recetas.filter(r=>r.id!=="qa-r-gal9").concat({id:"qa-r-gal9", nombre:"Colación QA9", porciones:1, ing:[{alim:"qa-gal9", g:40}], pasos:["Servir."], franja:["Colación"]});
    guardar("alimentos","recetas"); };
  // 11.ª ronda (R10-02): la revisión de la persona se crea por la vía REAL (revisionEtiqueta: con su procedencia) cuando la
  // versión probada la tiene; un objeto armado a mano sin procedencia es justo lo que la 11.ª ronda ya no acepta
  window.__revisa = (al) => { const a = alimento("qa-gal9"); a.etiquetaOk = typeof revisionEtiqueta==="function" ? revisionEtiqueta(a, al) : {alergias: al, fecha: hoyISO(), version: versionComposicion(a)}; guardar("alimentos"); };
  // producto de tienda con el MISMO código de barras (lo que la tienda publica)
  /* auditoría 10 (R21-AUD-03): la oferta publica SU envase (200 g, el revisado). Antes no publicaba tamaño y heredaba el envase de la
     revisión: es justo el defecto que corrige R21-AUD-03 (una oferta con tamaño desconocido no se presenta como la revisada). Con el
     tamaño, los casos negativos siguen fallando por la COMPOSICIÓN y no solo porque falta el tamaño; «sin tamaño» queda como negativo aparte */
  window.__x9 = (c) => Object.assign({tienda:"Jumbo", url:"https://qa.invalid/galletas-qa9", ean:"${EAN}", nombre:"Galletas QA9", alerg:"", trazas:"", precio:1290, pk:1, tam:200, u:"g"}, c||{});
  window.__est = (alergias, x) => { S.prefs.alergias = alergias; S.prefs.miembros = []; if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
    const a = alimento("qa-gal9") || {}, c = compatibilidad(receta("qa-r-gal9")), sp = seguridadProducto({nombre: a.nombre, cat: a.cat}, __x9(x));
    return {receta: c.estricta ? "no" : "compatible", motivos: c.motivosEstrictos, entra: puedeEntrarAlPlan("qa-r-gal9").ok, tienda: sp.estado, motivosTienda: sp.motivos,
      vigente: etiquetaVigente(a), etiqueta: a.etiquetaOk || null, conflicto: a.composicionConflicto || null, ingredientes: a.ingredientes, trazas: a.trazas, alerg: a.alerg}; };`;
  const prep = async p => { await p.addScriptTag({content: AL}); };
  const nComp = x => x && x.conflicto && x.conflicto.estado==="pendiente" ? (x.conflicto.valores||[]).length : 0;
  const noCompat = x => x.receta!=="compatible" && !x.entra && x.tienda!=="compatible";
  return {
  async "ETQ-R9"(nav, base){
    const cs = [], act = {};
    const E = await dosEquipos(nav, base, null); const {A, B} = E; for(const p of [A.pag, B.pag]){ await ayuda7(p); await prep(p); }
    cs.push(chk("preparación: dos equipos conectados a la misma cuenta", E.ok, {s0:E.s0, s1:E.s1}));
    const base0 = async (campos) => { await A.pag.evaluate(c=>{ __aliBase(c); __revisa(["leche","maní"]); }, campos||{}); await ronda([A.pag, B.pag, A.pag, B.pag]); };
    const lee = async (al, x) => ({A: await A.pag.evaluate(([a, y])=>__est(a, y), [al, x||null]), B: await B.pag.evaluate(([a, y])=>__est(a, y), [al, x||null])});
    // control: revisada para maní, composición sin cambios → compatible en receta y en tienda (los dos equipos)
    await base0(); act.control = await lee(["maní"]);
    /* auditoría 10 (R21-AUD-03), negativo nuevo: la MISMA oferta sin tamaño publicado (tam y u nulos) no hereda los 200 g revisados:
       la receta (el alimento revisado) sigue compatible, el producto de la tienda no (A y B) */
    act.sinTam = await lee(["maní"], {tam:null, u:null});
    cs.push(chk("auditoría 10 · la misma oferta SIN tamaño publicado no hereda el envase revisado: receta compatible, producto de la tienda NO compatible (A y B)",
      [act.sinTam.A, act.sinTam.B].every(x=>x.receta==="compatible" && x.tienda!=="compatible"), act.sinTam));
    cs.push(chk("control · galleta revisada para leche y maní, composición igual a la revisada: compatible en la receta, el plan y la tienda (A y B)",
      [act.control.A, act.control.B].every(x=>x.receta==="compatible" && x.entra && x.tienda==="compatible" && x.vigente), act.control));
    // 1 · mismo código de barras con ingredientes nuevos
    await A.pag.evaluate(()=>{ alimento("qa-gal9").ingredientes = ["harina de avena","azúcar","jarabe de glucosa"]; guardar("alimentos"); }); await ronda([A.pag, B.pag, A.pag, B.pag]);
    act.c1 = await lee(["maní"]);
    cs.push(chk("caso 1 · mismo código de barras, ingredientes nuevos: la revisión anterior no vale; ni la receta ni el producto de la tienda son «compatibles» (A y B)",
      [act.c1.A, act.c1.B].every(x=>!x.vigente && noCompat(x)), act.c1));
    // 2 · cambio de marca o nombre original (en el alimento) y cambio de nombre en lo que publica la tienda
    await base0(); await A.pag.evaluate(()=>{ const a = alimento("qa-gal9"); a.marca = "Otra QA"; a.nombreOriginal = "Oat cookies"; guardar("alimentos"); }); await ronda([A.pag, B.pag, A.pag, B.pag]);
    act.c2a = await lee(["maní"]);
    cs.push(chk("caso 2a · cambio de marca y nombre original con la misma ref: la revisión deja de valer; no compatible en receta ni tienda (A y B)",
      [act.c2a.A, act.c2a.B].every(x=>!x.vigente && noCompat(x)), act.c2a));
    await base0(); act.c2b = await lee(["maní"], {nombre:"Galletas QA9 bañadas en chocolate"});
    cs.push(chk("caso 2b · la tienda publica OTRO nombre («bañadas en chocolate») para el mismo código: la revisión del alimento (otra composición) no se aplica al producto armado al vuelo → el producto de la tienda NO es compatible con maní",
      [act.c2b.A, act.c2b.B].every(x=>x.tienda!=="compatible"), act.c2b));
    // 3 · trazas de maní añadidas (en el alimento, y solo en lo que publica la tienda)
    await base0(); await A.pag.evaluate(()=>{ alimento("qa-gal9").trazas = "puede contener maní"; guardar("alimentos"); }); await ronda([A.pag, B.pag, A.pag, B.pag]);
    act.c3a = await lee(["maní"]);
    cs.push(chk("caso 3a · trazas de maní añadidas al alimento: incompatible con maní en receta y tienda (A y B)",
      [act.c3a.A, act.c3a.B].every(x=>noCompat(x) && x.tienda==="incompatible"), act.c3a));
    await base0(); act.c3b = await lee(["maní"], {trazas:"maní"});
    cs.push(chk("caso 3b · solo la tienda publica «trazas: maní» (el alimento revisado no): el producto de la tienda es INCOMPATIBLE con maní",
      [act.c3b.A, act.c3b.B].every(x=>x.tienda==="incompatible"), act.c3b));
    // 4 · alérgeno eliminado en un equipo mientras el otro edita nutrientes (a la vez), en los dos órdenes
    for(const orden of ["AB","BA"]){
      await base0({alerg:"soya"}); await A.pag.evaluate(()=>{ __revisa(["leche","maní"]); }); await ronda([A.pag, B.pag]);
      await A.pag.evaluate(()=>{ alimento("qa-gal9").alerg = ""; guardar("alimentos"); }); await B.pag.evaluate(()=>{ alimento("qa-gal9").kcal = 455; guardar("alimentos"); });
      await ronda(orden==="AB" ? [A.pag, B.pag, A.pag, B.pag] : [B.pag, A.pag, B.pag, A.pag]);
      const r = await lee(["soya"]); act["c4_"+orden] = r;
      cs.push(chk(`caso 4 (${orden}) · A quita el alérgeno soya mientras B cambia las calorías: la soya sigue contando (no compatible) en A y B`,
        [r.A, r.B].every(x=>noCompat(x)), r));
    }
    // 5 · revisión antigua SIN huella (de una versión anterior), al actualizar
    await base0(); await A.pag.evaluate(()=>{ const a = alimento("qa-gal9"); a.etiquetaOk = {alergias:["leche","maní"], fecha:"2026-10-01"}; ALM.set("alimentos", S.alimentos); localStorage.removeItem(ALM_PRE + DUENO + "/etq_v8"); });
    await recarga(A.pag); await ayuda7(A.pag); await prep(A.pag);
    act.c5 = await A.pag.evaluate(()=>__est(["maní"], null));
    cs.push(chk("caso 5 · revisión antigua sin huella, al abrir la versión nueva: NO se le asigna la composición actual (no vale), queda guardada y pendiente; receta y tienda no compatibles",
      !act.c5.vigente && act.c5.etiqueta && !act.c5.etiqueta.version && noCompat(act.c5), act.c5));
    // 6 · huella incorrecta
    await base0(); await A.pag.evaluate(()=>{ alimento("qa-gal9").etiquetaOk.version = "0000000000"; ALM.set("alimentos", S.alimentos); localStorage.removeItem(ALM_PRE + DUENO + "/etq_v8"); });
    await recarga(A.pag); await ayuda7(A.pag); await prep(A.pag);
    act.c6 = await A.pag.evaluate(()=>__est(["maní"], null));
    cs.push(chk("caso 6 · revisión con huella incorrecta (tras recargar): no vale; receta y tienda no compatibles", !act.c6.vigente && noCompat(act.c6), act.c6));
    // 7 · revisión importada desde un respaldo de una versión antigua (sin huella), con clic real, en un equipo que nunca selló
    await base0(); await B.pag.evaluate(()=>{ delete alimento("qa-gal9").etiquetaOk; guardar("alimentos"); localStorage.removeItem(ALM_PRE + DUENO + "/etq_v8"); SUBVISTA = null; ir("perfil"); render(); });
    { const a0 = await B.pag.evaluate(()=>JSON.parse(JSON.stringify(alimento("qa-gal9")))); const viejo = Object.assign({}, a0, {etiquetaOk:{alergias:["leche","maní"], fecha:"2026-09-01"}});
      const json = JSON.stringify({version:"1.3", datos:{alimentos: [viejo]}});
      await B.pag.evaluate(()=>{ SUBVISTA = "datos"; render(); }).catch(()=>{});
      const hay = await B.pag.$("#archivo-import");
      if(hay){ await B.pag.setInputFiles("#archivo-import", {name:"viejo.json", mimeType:"application/json", buffer: Buffer.from(json)}); await B.pag.waitForSelector("#cf-si", {timeout:5000}); await clic(B.pag, "#cf-si"); await B.pag.waitForTimeout(400); }
      await recarga(B.pag); await ayuda7(B.pag); await prep(B.pag);
      act.c7 = Object.assign({importado: !!hay}, await B.pag.evaluate(()=>__est(["maní"], null)));
      cs.push(chk("caso 7 · respaldo de una versión antigua con una revisión sin huella, importado con clic real y recargado: la revisión no vale; receta y tienda no compatibles",
        act.c7.importado && !act.c7.vigente && noCompat(act.c7), act.c7)); }
    // 8 · dos composiciones distintas revisadas en equipos distintos (a la vez)
    await base0();
    await A.pag.evaluate(()=>{ alimento("qa-gal9").ingredientes = ["harina de avena","azúcar","coco"]; __revisa(["leche","maní"]); });
    await B.pag.evaluate(()=>{ alimento("qa-gal9").ingredientes = ["harina de avena","azúcar","pasas"]; __revisa(["leche","maní"]); });
    await ronda([A.pag, B.pag, A.pag, B.pag]); act.c8 = await lee(["maní"]);
    cs.push(chk("caso 8 · cada equipo revisó una composición distinta: conflicto pendiente con las 2 composiciones, ninguna revisión vale; no compatible (A y B)",
      [act.c8.A, act.c8.B].every(x=>nComp(x)>=2 && !x.vigente && noCompat(x)), act.c8));
    // 10 · resolución explícita y posterior revisión (con clic real), y luego un cambio nuevo
    { const sel = await A.pag.evaluate(()=>{ ALIM_ABIERTO = "qa-gal9"; ir("alimentos"); render(); return !!document.querySelector('[data-comp-elige="qa-gal9|0"]'); });
      if(sel) await clic(A.pag, '[data-comp-elige="qa-gal9|0"]'); await espera(300);
      const tras = await A.pag.evaluate(()=>__est(["maní"], null));
      await A.pag.evaluate(()=>{ ALIM_ABIERTO = "qa-gal9"; ir("alimentos"); render(); });
      const btn = await A.pag.$("[data-etiqueta-ok]"); if(btn){ await clic(A.pag, "[data-etiqueta-ok]");
        /* 12.ª ronda (R11-02): desde 4bcb714+1 revisar el envase abre un formulario que ANOTA la presentación revisada (#re-si); si el
           alimento no la tiene registrada, se indica aquí (envase de 500 g del ejemplo). Antes era una confirmación (#cf-si). */
        await A.pag.waitForSelector("#cf-si, #re-si", {timeout:5000});
        if(await A.pag.$("#re-si")){ if(await A.pag.$eval("#re-cant", e=>!e.readOnly)){ await A.pag.fill("#re-cant", "500"); await A.pag.selectOption("#re-u", "g"); } await clic(A.pag, "#re-si"); }
        else await clic(A.pag, "#cf-si"); await espera(300); }
      await ronda([A.pag, B.pag, A.pag, B.pag]); const fin = await lee(["maní"]);
      const et = fin.A.etiqueta || {};
      act.c10 = {boton: sel, botonRevisar: !!btn, trasResolver: tras, fin};
      cs.push(chk("caso 10a · resolver la composición (clic) NO equivale a revisar: sin revisión vigente, aún no compatible", sel && !tras.vigente && noCompat(tras) && !(tras.conflicto && tras.conflicto.estado==="pendiente"), act.c10));
      cs.push(chk("caso 10b · revisar después (clic real): compatible en A y B; la revisión guarda producto (ref), versión exacta, alérgenos verificados, fecha, procedencia (equipo) y estado del conflicto",
        !!btn && [fin.A, fin.B].every(x=>x.vigente && x.receta==="compatible" && x.tienda==="compatible") && et.ref===REF && !!et.version && Array.isArray(et.alergias) && et.alergias.includes("maní") && !!et.fecha && !!et.equipo && et.conflicto!==undefined, act.c10));
      await B.pag.evaluate(()=>{ alimento("qa-gal9").trazas = "puede contener maní"; guardar("alimentos"); }); await ronda([B.pag, A.pag, B.pag, A.pag]);
      act.c10c = await lee(["maní"]);
      cs.push(chk("caso 10c · después de revisar, otro equipo cambia la composición (trazas de maní): la revisión deja de valer; incompatible (A y B)",
        [act.c10c.A, act.c10c.B].every(x=>!x.vigente && noCompat(x)), act.c10c)); }
    // 9 · tres composiciones contradictorias (tres equipos a la vez)
    { await base0();
      const C = await equipoNuevo(nav, base, E.DB, E.codigo, null); await prep(C.pag); await ronda([C.pag, C.pag]);
      await A.pag.evaluate(()=>{ alimento("qa-gal9").trazas = "puede contener maní"; guardar("alimentos"); });
      await B.pag.evaluate(()=>{ alimento("qa-gal9").alerg = "soya"; guardar("alimentos"); });
      await C.pag.evaluate(()=>{ alimento("qa-gal9").ingredientes = ["harina de trigo","azúcar"]; guardar("alimentos"); });
      await ronda([A.pag, B.pag, C.pag, A.pag, B.pag, C.pag]);
      const r = {}; for(const [n, p] of [["A", A.pag], ["B", B.pag], ["C", C.pag]]) r[n] = {mani: await p.evaluate(()=>__est(["maní"], null)), soya: await p.evaluate(()=>__est(["soya"], null)), trigo: await p.evaluate(()=>__est(["trigo"], null))};
      act.c9 = r;
      cs.push(chk("caso 9 · tres equipos cambian la composición a la vez (trazas de maní / soya / trigo): en los tres equipos el conflicto conserva las 3 composiciones y el producto es no compatible para maní, soya Y trigo",
        Object.values(r).every(e=>nComp(e.mani)>=3 && ["mani","soya","trigo"].every(k=>noCompat(e[k]))), r));
      await cierra(C); }
    await cierra(A, B);
    return {checks: cs, actual: act};
  }};
};
