// AUDITORÍA 13 · BLOQUE A (R24-AUD-01, 02 y 03: lo que los PASOS de una receta dicen que se agrega). Datos SINTÉTICOS (y la tabla
// pública de composición). Lo esperado sale de la REGLA del mandato 13, escrito a mano ANTES de ejecutar sobre el candidato:
//  · R24-01: una negación firme deja de probar la ausencia si un paso POSTERIOR retoma lo negado con un pronombre y una acción de
//    poner («Incorpórala», «Añádela», «Usarla», «La incorporas»). Un referente compatible entre medio («Pela la zanahoria.») corta.
//  · R24-02: un proceso negado o condicional («No muelas», «sin moler», «si quieres», «evita licuar») no forma nada; moler no forma
//    harina. La formación explícita («hasta formar una harina de …») sí.
//  · R24-03: lo que la frase dice comprado («que compraste», «del tarro», «comprada», «que trajiste») no hereda la preparación de casa;
//    los productos comerciales o regionales no declarados («chuchoca», «harina tostada», «preparado de …», «salsa») quedan sin confirmar.
//  Rutas: motor, plan, semana guardada, importada (respaldo) y sincronizada, sustituciones, planificador general y por tienda,
//  tarjeta y detalle de Recetas, Diario y su texto para compartir, y Explorar con su filtro «compatibles».
export default h => {
  const {abre, paso, cierra} = h;
  const PREP = String.raw`
  window.__h24 = (al, ex) => { __adulto(); S.prefs.alergias = al || []; S.prefs.estilo = ""; S.prefs.disgustos = [];
    S.prefs.miembros = ex ? [{id:"qa23-m", nombre:"Integrante QA23", edad:35, sexo:"M", peso:60, alergias:[], estilo:"", excluye: ex}] : [];
    if(typeof sincronizaHogar==="function") sincronizaHogar(); guardar("prefs"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); };
  window.__est = c => ({estado: c.estado, motivos: c.motivosEstrictos.map(x=>sinTildes(x))});
  window.__zan = async () => { await new Promise(ok=>cargaCatalogo(()=>ok())); S.alimentos = S.alimentos.filter(a=>a.ref!=="fdc:170393"); return desdeCatalogo(catPorId("fdc:170393")); };
  window.__recetario = async () => { if(REC_ESTADO!=="listo"){ await new Promise(ok=>{ cargaRecetario(); const t = setInterval(()=>{ if(REC_ESTADO==="listo"||REC_ESTADO==="error"){ clearInterval(t); ok(); } }, 50); }); } return REC_ESTADO; };
  window.__pon24 = (...as) => { const ids = as.map(a=>a.id); S.alimentos = S.alimentos.filter(a=>!ids.includes(a.id)).concat(as); guardar("alimentos"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); };
  window.__ch24 = () => { __pon24({id:"qa23-ch", nombre:"Choclo QA22", cat:"Verduras", kcal:86, prot:3.3, carb:19, gras:1.4, fib:2.7}); return "qa23-ch"; };
  window.__ar24 = () => { __pon24({id:"qa23-ar", nombre:"Arroz", cat:"Cereales", kcal:360, prot:7, carb:78, gras:1}); return "qa23-ar"; };
  window.__R24 = (nombre, ing, pasos) => __est(compatibilidad({nombre, ing, pasos}));
  // rutas de una receta PROPIA (como AUD11.A1f): la receta lleva además una preparación QA23 con precio para que el planificador la pueda elegir
  window.__rutas24 = async (nombre, ingBase, pasos, al) => {
    __adulto(); S.prefs.franjas = ["Almuerzo"]; S.prefs.alergias = al.slice(); S.prefs.miembros = []; S.prefs.presupuesto = null; S.prefs.sinLimite = true; S.prefs.presMeses = {}; S.prefs.colProt = false;
    S.prefs.equipos = [...new Set((S.prefs.equipos || []).concat("Licuadora"))]; if(typeof sincronizaHogar==="function") sincronizaHogar();
    __alim({id:"qa23-k9", nombre:"Preparación QA23 de arroz", origen:"personal", ingredientes:"arroz, agua", cat:"Otros", kcal:1000, prot:80, carb:10, gras:10, fib:1}); __precio("qa23-k9", 500, 1);
    __receta("qa23-r9", "Receta QA23 nueve", [{alim:"qa23-k9", g:100}], "Almuerzo");
    const txt = sel => { const e = document.querySelector(sel); return e ? e.textContent.replace(/\s+/g, " ") : ""; }, rec0 = S.recetas;
    try{
      __receta("qa23-rx", nombre, ingBase.concat([{alim:"qa23-k9", g:50}]), "Almuerzo"); receta("qa23-rx").pasos = pasos.slice();
      S.recetas = S.recetas.filter(r=>r.id==="qa23-r9" || r.id==="qa23-rx"); guardar("perfil","prefs","alimentos","precios","recetas"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
      const motor = __est(compatibilidad(receta("qa23-rx")));
      const entra = puedeEntrarAlPlan("qa23-rx").ok, semGuard = filtraPlanSeguro({"1|Almuerzo": {rec:"qa23-rx", porciones:1}}, "semana guardada").bloqueadas.length;
      const importada = filtraPlanSeguro({"2|Almuerzo": {rec:"qa23-rx", porciones:1}}, "respaldo").bloqueadas.length;   // auditoría 13: semana importada (respaldo)
      S.plan = {"3|Almuerzo": {rec:"qa23-rx", porciones:1}}; const sincro = validaPlanSync().length, quedaSync = !!S.plan["3|Almuerzo"]; if(typeof guardaCuarentena==="function") guardaCuarentena({});   // semana sincronizada
      S.plan = {"0|Almuerzo": {rec:"qa23-r9", porciones:1}}; guardar("plan"); const sust = alternativas(0, "Almuerzo", 8).some(x=>x.id==="qa23-rx");
      const usa = Object.values(planificaSemana("equilibrado").plan||{}).some(s=>s && s.rec==="qa23-rx");
      TIENDA_SOLO = "Jumbo"; let usaT; try{ usaT = Object.values(planificaSemana("equilibrado").plan||{}).some(s=>s && s.rec==="qa23-rx"); } finally { TIENDA_SOLO = null; }
      const kh = indiceHoy() + "|Almuerzo"; S.plan = {[kh]: {rec:"qa23-rx", porciones:1}}; guardar("plan");
      SUBVISTA = null; RECETA_ABIERTA = null; REC_VISTA = "mias"; ir("recetas"); render(); const tRec = txt("#vista");
      RECETA_ABIERTA = "qa23-rx"; render(); const tDet = txt("#vista"); RECETA_ABIERTA = null;
      SUBVISTA = null; ir("semana"); render(); const bd = document.querySelector("#ver-diario"); if(bd) bd.click();
      for(let i=0; i<80 && !document.querySelector("#ds-copia"); i++) await new Promise(r=>setTimeout(r, 25)); await new Promise(r=>setTimeout(r, 50));
      const tDia = txt("#modal"); let tComp = null; const ct0 = window.compartirTexto; window.compartirTexto = (t, x) => { tComp = String(x); };
      try{ const bc = document.querySelector("#ds-copia"); if(bc) bc.click(); } finally { window.compartirTexto = ct0; } cierraModal();
      const tras = (t, k) => { const i = t.indexOf(nombre); return i < 0 ? null : t.slice(i + nombre.length, i + nombre.length + k); };
      const lin = tComp ? (tComp.split("\n").find(l=>l.includes(nombre)) || null) : null;
      return {motor, entra, semGuard, importada, sincro, quedaSync, sust, planUsa: usa, tiendaUsa: usaT, tarjeta: tras(tRec, 140), detalle: /Sin confirmar para tu hogar/.test(tDet), diario: tras(tDia, 160), compartir: lin};
    } finally { S.recetas = rec0.filter(r=>!/^qa23-(rx|r9)$/.test(r.id)); S.plan = {}; guardar("recetas","plan"); } };
  // Explorar (recetario): la receta se agrega a una copia del recetario (reemplazo entero) y se quita al final
  window.__exp24 = async (id, nombre, ing, pasos) => { await __recetario(); const b0 = [EXP_BUSCA, EXP_MOM, EXP_RAPIDA, EXP_COMPAT], R0 = RECETARIO;
    const pon = x => typeof ponRecetario==="function" ? ponRecetario(x) : (RECETARIO = x);
    const r = {id, nombre, momento:"Almuerzo", porciones:1, ing, pasos};
    pon(Object.assign({}, R0, {recetas: R0.recetas.concat(r)}));
    try{ EXP_BUSCA = "QA24";   /* primera corrida: buscaba «QA23» y ninguna receta QA24 salía (error de la prueba, R24-NEW-03) */ EXP_MOM = ""; EXP_RAPIDA = false; EXP_COMPAT = true; const con = listaExplorar().lista; EXP_COMPAT = false; const sin = listaExplorar().lista;
      const f = sin.find(z=>z.r.id===id), d = document.createElement("div"); if(f) d.innerHTML = tarjetaExp(f);
      return {conFiltro: con.some(z=>z.r.id===id), sinFiltro: !!f, ok: f ? f.x.compat.ok : null, directo: infoExpDirecto(r).compat.ok, tarjeta: f ? d.textContent.replace(/\s+/g, " ").slice(0, 240) : null}; }
    finally { pon(R0); [EXP_BUSCA, EXP_MOM, EXP_RAPIDA, EXP_COMPAT] = b0; } };
  `;
  const corre = (pag, fn) => pag.evaluate(async ([P, f])=>{ (0,eval)(P); return await (0,eval)("(" + f + ")")(); }, [PREP, String(fn)]);
  const sinT = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const comp = r => !!r && r.estado==="compatible" && Array.isArray(r.motivos) && r.motivos.length===0;
  // sin confirmar con un motivo que nombra lo esperado (no vale un bloqueo por otra razón)
  const desc = (r, x) => !!r && r.estado==="desconocido" && Array.isArray(r.motivos) && r.motivos.length > 0 && (!x || r.motivos.some(m=>m.includes(sinT(x))));
  const sinPasos = r => !!r && Array.isArray(r.motivos) && !r.motivos.some(m=>/pasos/.test(m));
  const sc = t => /sin confirmar/i.test(String(t||""));
  const rutaNeg = (N, x) => !!N && desc(N.motor, x) && N.entra===false && N.semGuard===1 && N.importada===1 && N.sincro===1 && N.quedaSync===false && N.sust===false && N.planUsa===false && N.tiendaUsa===false
    && sc(N.tarjeta) && N.detalle===true && sc(N.diario) && sc(N.compartir);
  const rutaPos = P => !!P && comp(P.motor) && P.entra===true && P.semGuard===0 && P.importada===0 && P.sincro===0 && P.quedaSync===true && P.sust===true && P.tarjeta!==null && !sc(P.tarjeta) && P.detalle===false
    && P.diario!==null && !sc(P.diario) && P.compartir!==null && !sc(P.compartir);
  const todos = (r, f) => Object.keys(r).length > 0 && Object.values(r).every(f);
  return {
  async "AUD13A-R24"(nav, base){
    const E = await abre(nav, base); const {pag} = E; const cs = [];
    const caso = async (nombre, fn, f) => paso(cs, nombre, async ()=>{ const r = await corre(pag, fn); return {ok: !!f(r), det: r}; });
    try{
    // ───────── R24-AUD-01 · el pronombre de un paso posterior retoma lo negado ─────────
    await caso("AUD13.A1a (R24-AUD-01, montaje del auditor) alergia a leche; «Crema de zanahoria» con zanahoria 100 g y los pasos [«No agregues leche.», «Incorpórala al final.»], [«No agregar leche.», «Añádela al final.»] y [«No agregar leche.», «Usarla al servir.»]: SIN CONFIRMAR con el motivo «los pasos agregan leche» (esperado del mandato)",
      `async ()=>{ const z = await __zan(); __h24(["leche"]); const R = (...p) => __R24("Crema de zanahoria", [{alim:z, g:100}], p);
        return {incorporala: R("No agregues leche.", "Incorpórala al final."), anadela: R("No agregar leche.", "Añádela al final."), usarla: R("No agregar leche.", "Usarla al servir.")}; }`,
      r=>todos(r, x=>desc(x, "pasos agregan leche")));
    await caso("AUD13.A1b (R24-AUD-01, negativas del mandato) tampoco se aprueban: proclítico «La incorporas al final.», «Incorporarla al final.», «Agrégala», sin tildes «incorporala», signos «¡No agregues leche! / ¿Incorpórala?», en el TERCER paso («Cocina 10 minutos.» entre medio), dos objetos «No agregues leche ni crema.» + «Incorpóralas.», plural (huevo) «No agregues huevos.» + «Agrégalos.», masculino (queso) «No agregues queso.» + «Agrégalo.», «lo» proclítico «Lo pones al final.»",
      `async ()=>{ const z = await __zan(); const Z = [{alim:z, g:100}]; const R = (...p) => __R24("Crema de zanahoria", Z, p);
        __h24(["leche"]); const r = {proclitico: R("No agregues leche.", "La incorporas al final."), infinitivo: R("No agregues leche.", "Incorporarla al final."), agregala: R("No agregues leche.", "Agrégala."),
          sinTildes: R("no agregues leche", "incorporala al final"), signos: R("¡No agregues leche!", "¿Incorpórala?"), tercer: R("No agregues leche.", "Cocina 10 minutos.", "Incorpórala."),
          dosObjetos: R("No agregues leche ni crema.", "Incorpóralas al final.")};
        __h24(["huevo"]); r.plural = R("No agregues huevos.", "Agrégalos al final.");
        __h24(["leche"]); r.masc = R("No agregues queso.", "Agrégalo al final."); r.loPones = R("No agregues queso.", "Lo pones al final."); return r; }`,
      r=>Object.keys(r).length===10 && desc(r.proclitico, "leche") && desc(r.infinitivo, "leche") && desc(r.agregala, "leche") && desc(r.sinTildes, "leche") && desc(r.signos, "leche") && desc(r.tercer, "leche")
        && desc(r.dosObjetos, "leche") && desc(r.plural, "huevo") && desc(r.masc, "queso") && desc(r.loPones, "queso"));
    await caso("AUD13.A1c (R24-AUD-01, controles escritos a mano) se aprueban: «No agregar leche.» solo; «No agregar leche.» + «Sirve la crema de zanahoria.»; «No agregues leche.» + «Agrega agua.»; un referente compatible ENTRE MEDIO («No agregues leche.» + «Pela la zanahoria.» + «Incorpórala a la olla.»); pronombre del ingrediente seguro declarado («No agregues leche.» + «Agrega la zanahoria.» + «Incorpórala al final.»); negación de otra acción («No cortes la zanahoria.» + «Agrégala entera.»); pronombre de otro género («No agregues leche.» + «Calienta el agua.» + «Agrégalo a la olla.»)",
      `async ()=>{ const z = await __zan(); __h24(["leche"]); const R = (...p) => __R24("Crema de zanahoria", [{alim:z, g:100}], p);
        return {solo: R("No agregar leche."), sirve: R("No agregar leche.", "Sirve la crema de zanahoria."), agua: R("No agregues leche.", "Agrega agua."), entreMedio: R("No agregues leche.", "Pela la zanahoria.", "Incorpórala a la olla."),
          declarado: R("No agregues leche.", "Agrega la zanahoria.", "Incorpórala al final."), otraAccion: R("No cortes la zanahoria.", "Agrégala entera."), genero: R("No agregues leche.", "Calienta el agua.", "Agrégalo a la olla.")}; }`,
      r=>Object.keys(r).length===7 && todos(r, comp));
    await caso("AUD13.A1d (R24-AUD-01, hogar) la alergia a leche es de un INTEGRANTE (el titular no tiene restricciones): [«No agregues leche.», «Incorpórala al final.»] no se aprueba; [«No agregar leche.»] sí",
      `async ()=>{ const z = await __zan(); __h24([], ["cilantro"]); S.prefs.miembros[0].alergias = ["leche"]; sincronizaHogar(); guardar("prefs"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
        const R = (...p) => __R24("Crema de zanahoria", [{alim:z, g:100}], p); return {neg: R("No agregues leche.", "Incorpórala al final."), pos: R("No agregar leche.")}; }`,
      r=>desc(r.neg, "leche") && comp(r.pos));
    // ───────── R24-AUD-02 · un proceso negado o condicional no forma nada; cada proceso forma su clase ─────────
    await caso("AUD13.A2a (R24-AUD-02, montaje del auditor) alergias a trigo y leche, único ingrediente «Choclo QA22» 100 g: [«No muelas el choclo.», «Añade la harina de choclo.»] y [«No muelas el choclo.», «Agrega la pasta de choclo.»] SIN CONFIRMAR con el motivo de trigo",
      `async ()=>{ const c = __ch24(); __h24(["trigo","leche"]); const R = (...p) => __R24("Choclo QA22", [{alim:c, g:100}], p);
        return {harina: R("No muelas el choclo.", "Añade la harina de choclo."), pasta: R("No muelas el choclo.", "Agrega la pasta de choclo.")}; }`,
      r=>desc(r.harina, "trigo") && desc(r.pasta, "trigo"));
    await caso("AUD13.A2b (R24-AUD-02, negativas del mandato) tampoco se aprueban: «No tritures el choclo.», «Cocina sin moler el choclo.», «Si quieres, muele el choclo.», «Evita licuar el choclo.», «Puedes moler el choclo.», «Opcional: muele el choclo.», otro alimento («Muele el arroz.» + «Agrega la pasta de choclo.»), y «Muele el choclo.» + «Añade la harina de choclo.» (moler no prueba una HARINA)",
      `async ()=>{ const c = __ch24(), a = __ar24(); __h24(["trigo","leche"]); const R = (ing, ...p) => __R24("Choclo QA22", ing, p), C = [{alim:c, g:100}];
        return {noTritures: R(C, "No tritures el choclo.", "Agrega la pasta de choclo."), sinMoler: R(C, "Cocina sin moler el choclo.", "Agrega la pasta de choclo."), siQuieres: R(C, "Si quieres, muele el choclo.", "Agrega la pasta de choclo."),
          evita: R(C, "Evita licuar el choclo.", "Agrega la pasta de choclo."), puedes: R(C, "Puedes moler el choclo.", "Agrega la pasta de choclo."), opcional: R(C, "Opcional: muele el choclo.", "Agrega la pasta de choclo."),
          otro: R(C.concat([{alim:a, g:50}]), "Muele el arroz.", "Agrega la pasta de choclo."), mueleHarina: R(C, "Muele el choclo.", "Añade la harina de choclo.")}; }`,
      r=>Object.keys(r).length===8 && todos(r, x=>desc(x, "trigo")));
    await caso("AUD13.A2c (R24-AUD-02, controles) se aprueban: «Muele el choclo hasta formar una pasta de choclo.» + «Cubre con la pasta de choclo.»; «Muele el choclo.» + «Cubre con la pasta de choclo.» (moler forma pasta); «Licúa el choclo.» + «Cubre con la pasta de choclo.»; «Tritura el choclo.» + «Sirve el puré de choclo.»; «Muele el choclo hasta formar una harina de choclo.» + «Espolvorea la harina de choclo.» (formación explícita)",
      `async ()=>{ const c = __ch24(); __h24(["trigo","leche"]); const R = (...p) => __R24("Choclo QA22", [{alim:c, g:100}], p);
        return {formada: R("Muele el choclo hasta formar una pasta de choclo.", "Cubre con la pasta de choclo."), molido: R("Muele el choclo.", "Cubre con la pasta de choclo."), licua: R("Licúa el choclo.", "Cubre con la pasta de choclo."),
          tritura: R("Tritura el choclo.", "Sirve el puré de choclo."), harinaFormada: R("Muele el choclo hasta formar una harina de choclo.", "Espolvorea la harina de choclo.")}; }`,
      r=>Object.keys(r).length===5 && todos(r, comp));
    /* primera corrida (R24-NEW-03): el control usaba «Licúa el choclo.» + «Agrega la crema de choclo.» y lo esperaba aprobado. Eso
       contradice una regla anterior del propietario (R20-AUD-05): «crema de …» es una SOPA CREMOSA que suele llevar leche y no la
       declara. La regla anterior manda: el control se cambió arriba y el caso original queda aquí como NEGATIVA. */
    await caso("AUD13.A2d (R24-AUD-02 con R20-AUD-05) alergias a trigo y leche: «Licúa el choclo.» + «Agrega la crema de choclo.» queda SIN CONFIRMAR por la leche (una «crema de …» suele llevar leche); licuar no la vuelve segura",
      `async ()=>{ const c = __ch24(); __h24(["trigo","leche"]); return {r: __R24("Choclo QA22", [{alim:c, g:100}], ["Licúa el choclo.", "Agrega la crema de choclo."])}; }`,
      r=>desc(r.r, "leche"));
    // ───────── R24-AUD-03 · lo comprado no hereda la preparación de casa; productos elaborados o regionales no declarados ─────────
    await caso("AUD13.A3a (R24-AUD-03, montaje del auditor) alergias a trigo y leche, «Choclo QA22» 100 g: [«Muele el choclo hasta formar una pasta de choclo.», «Agrega la pasta de choclo que compraste.»] SIN CONFIRMAR",
      `async ()=>{ const c = __ch24(); __h24(["trigo","leche"]); return {r: __R24("Choclo QA22", [{alim:c, g:100}], ["Muele el choclo hasta formar una pasta de choclo.", "Agrega la pasta de choclo que compraste."])}; }`,
      r=>desc(r.r, "pasta de choclo"));
    await caso("AUD13.A3b (R24-AUD-03, variantes del mandato) tras formar la pasta en casa tampoco se aprueban «… del tarro», «… de la tienda», «… de la bolsa», «… comprada», «… que trajiste», «Agrega esta pasta de choclo comprada.»; y sin declarar: «Agrega chuchoca.», «Agrega harina tostada.», «Agrega preparado de choclo.», «Sirve con salsa.», «Agrega mezcla para panqueques.»",
      `async ()=>{ const c = __ch24(); __h24(["trigo","leche"]); const R = (...p) => __R24("Choclo QA22", [{alim:c, g:100}], p), F = "Muele el choclo hasta formar una pasta de choclo.";
        return {tarro: R(F, "Agrega la pasta de choclo del tarro."), tienda: R(F, "Agrega la pasta de choclo de la tienda."), bolsa: R(F, "Agrega la pasta de choclo de la bolsa."), comprada: R(F, "Agrega la pasta de choclo comprada."),
          trajiste: R(F, "Agrega la pasta de choclo que trajiste."), esta: R(F, "Agrega esta pasta de choclo comprada."), chuchoca: R("Cocina el choclo.", "Agrega chuchoca."), tostada: R("Cocina el choclo.", "Agrega harina tostada."),
          preparado: R("Agrega preparado de choclo."), salsa: R("Cocina el choclo.", "Sirve con salsa."), mezcla: R("Agrega mezcla para panqueques.")}; }`,
      r=>Object.keys(r).length===11 && todos(r, x=>desc(x, "pasos")));
    await caso("AUD13.A3c (R24-AUD-03, controles) se aprueban: «Agrega sal.», «Vierte la mezcla en el molde.» (la mezcla de la receta), «Agrega agua.», la pasta formada en casa («Cubre con la pasta de choclo.»); y con «Harina de choclo QA24» DECLARADA y su etiqueta revisada, «Añade la harina de choclo que compraste.» no queda sin confirmar por los pasos",
      `async ()=>{ const c = __ch24(); __h24(["trigo","leche"]); const R = (ing, ...p) => __R24("Choclo QA22", ing, p), C = [{alim:c, g:100}];
        __pon24({id:"qa23-hc", nombre:"Harina de choclo QA24", marca:"Marca QA", ean:"7800000240012", envase:{cant:500, u:"g"}, cat:"Cereales", origen:"personal", ingredientes:"maíz", kcal:360, prot:8, carb:76, gras:3});
        const hc = alimento("qa23-hc"); hc.etiquetaOk = revisionEtiqueta(hc, ["trigo","leche"], []); guardar("alimentos"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
        return {sal: R(C, "Cocina el choclo.", "Agrega sal."), mezcla: R(C, "Muele el choclo.", "Vierte la mezcla en el molde."), agua: R(C, "Cocina el choclo.", "Agrega agua."), formada: R(C, "Muele el choclo hasta formar una pasta de choclo.", "Cubre con la pasta de choclo."),
          declarada: R(C.concat([{alim:"qa23-hc", g:50}]), "Añade la harina de choclo que compraste.")}; }`,
      r=>comp(r.sal) && comp(r.mezcla) && comp(r.agua) && comp(r.formada) && sinPasos(r.declarada));
    // ───────── R24-AUD-12 · refuerzo de AUD12.A2d/A2e: causa exacta y rutas ─────────
    /* el mandato 13 observa que AUD12.A2d («Arroz con crema») podía quedar bloqueada por OTRA razón (el nombre «con crema»). Aquí el
       plato no se rechaza por el nombre («Arroz especial QA24») y la ÚNICA causa debe ser el paso: un solo motivo, de los pasos, que
       nombra «Sirve la crema.». Control: el mismo plato con «Sirve el arroz.» se aprueba (sin ningún motivo). */
    await caso("AUD13.A5a (R24-AUD-12, causa única de AUD12.A2d) alergia a leche, único ingrediente Arroz 100 g, nombre «Arroz especial QA24» (el nombre no rechaza): «Sirve la crema.» queda SIN CONFIRMAR con UN SOLO motivo, de los pasos, que cita «sirve la crema»; «Sirve el arroz.» se aprueba",
      `async ()=>{ const a = __ar24(); __h24(["leche"]); const R = p => __R24("Arroz especial QA24", [{alim:a, g:100}], ["Cocina el arroz.", p]);
        return {crema: R("Sirve la crema."), control: R("Sirve el arroz.")}; }`,
      r=>desc(r.crema, "sirve la crema") && r.crema.motivos.length===1 && /pasos/.test(r.crema.motivos[0]) && comp(r.control));
    await caso("AUD13.A5b (R24-AUD-12, rutas de AUD12.A2e) «Sopa con crema de zanahoria QA24» (zanahoria, alergia a leche) con «Sirve la crema.» queda bloqueada en TODAS las rutas, también semana importada y sincronizada; «Crema de zanahoria QA24» con el mismo paso pasa en todas",
      `async ()=>{ const z = await __zan(); const Z = [{alim:z, g:100}];
        return {neg: await __rutas24("Sopa con crema de zanahoria QA24", Z, ["Cocina la zanahoria.", "Sirve la crema."], ["leche"]), pos: await __rutas24("Crema de zanahoria QA24", Z, ["Cocina la zanahoria.", "Sirve la crema."], ["leche"])}; }`,
      r=>rutaNeg(r.neg, "crema") && rutaPos(r.pos));
    // ───────── rutas ─────────
    await caso("AUD13.A4a (R24-AUD-01/02/03, rutas) los tres montajes del auditor (pronombre, molienda negada, pasta comprada) quedan bloqueados en: motor, entrada al plan, semana guardada, semana IMPORTADA (respaldo), semana SINCRONIZADA (sale del plan), sustituciones, planificador general y por tienda, tarjeta y detalle de Recetas, Diario y su texto para compartir; los controles [«No agregar leche.»] y la pasta formada en casa pasan en todas",
      `async ()=>{ const z = await __zan(), c = __ch24(); const R = {};
        R.negPron = await __rutas24("Crema de zanahoria QA24", [{alim:z, g:100}], ["No agregues leche.", "Incorpórala al final."], ["leche"]);
        R.negMuele = await __rutas24("Choclo QA24 al horno", [{alim:c, g:100}], ["No muelas el choclo.", "Añade la harina de choclo."], ["trigo","leche"]);
        R.negCompra = await __rutas24("Choclo QA24 gratinado", [{alim:c, g:100}], ["Muele el choclo hasta formar una pasta de choclo.", "Agrega la pasta de choclo que compraste."], ["trigo","leche"]);
        R.posLeche = await __rutas24("Crema de zanahoria QA24", [{alim:z, g:100}], ["Cocina la zanahoria.", "No agregar leche."], ["leche"]);
        R.posPasta = await __rutas24("Choclo QA24 al horno", [{alim:c, g:100}], ["Muele el choclo hasta formar una pasta de choclo.", "Cubre con la pasta de choclo."], ["trigo","leche"]);
        return R; }`,
      r=>rutaNeg(r.negPron, "leche") && rutaNeg(r.negMuele, "trigo") && rutaNeg(r.negCompra, "pasta de choclo") && rutaPos(r.posLeche) && rutaPos(r.posPasta));
    await caso("AUD13.A4b (R24-AUD-01/02/03, Explorar) recetas del RECETARIO sintéticas (puestas y quitadas): pronombre (zanahoria, alergia a leche), molienda negada y pasta comprada (maíz, trigo y leche) NO salen con el filtro «compatibles» y su tarjeta dice «Sin confirmar»; el control «No agregar leche.» sí sale",
      `async ()=>{ await __zan(); __h24(["leche"]);
        const negPron = await __exp24("qa24-e1", "Crema de zanahoria QA24 1", [{ref:"fdc:170393", g:100}], ["No agregues leche.", "Incorpórala al final."]);
        const pos = await __exp24("qa24-e4", "Crema de zanahoria QA24 4", [{ref:"fdc:170393", g:100}], ["Cocina la zanahoria.", "No agregar leche."]);
        __h24(["trigo","leche"]);
        const negMuele = await __exp24("qa24-e2", "Maíz QA24 al horno", [{ref:"fdc:2710826", g:100}], ["No muelas el maíz.", "Añade la harina de maíz."]);
        const negCompra = await __exp24("qa24-e3", "Maíz QA24 gratinado", [{ref:"fdc:2710826", g:100}], ["Muele el maíz hasta formar una pasta de maíz.", "Agrega la pasta de maíz que compraste."]);
        return {negPron, negMuele, negCompra, pos}; }`,
      r=>["negPron","negMuele","negCompra"].every(k=>{ const N = r[k]; return N && N.conFiltro===false && N.sinFiltro===true && N.ok===false && N.directo===false && sc(N.tarjeta); })
        && r.pos.conFiltro===true && r.pos.ok===true && r.pos.directo===true && !sc(r.pos.tarjeta));
    } finally {
      await corre(pag, `()=>{ S.alimentos = S.alimentos.filter(a=>!/^qa2[34]-/.test(a.id)); S.recetas = S.recetas.filter(r=>!/^qa2[34]-/.test(r.id)); S.plan = {}; guardar("alimentos","recetas","plan"); if(typeof guardaCuarentena==="function") guardaCuarentena({}); return true; }`).catch(()=>{});
    }
    const errores = E.errores.slice(); await cierra(E);
    cs.push({nombre:"AUD13A sin errores de página (higiene: no cierra ningún hallazgo)", ok: !errores.length, clase: errores.length ? "FAIL" : "PASS", detalle: errores.slice(0, 3)});
    return {checks: cs};
  }};
};
