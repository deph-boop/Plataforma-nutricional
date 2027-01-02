// AUDITORÍA 11 · BLOQUE A (R22-AUD-01 pasos de receta; R22-AUD-02/03 crédito de lo cocinado). Datos SINTÉTICOS (y la tabla pública
// de composición). Lo esperado sale de la REGLA del propietario, escrito a mano ANTES de ejecutar (no se calcula con el código probado):
//  · R22-01: un paso que AGREGA el alérgeno (agrega / añade / vierte / incorpora / mezcla con / échale …) no se aprueba aunque lleve una
//    palabra de textura («espesa») o una negación que rige OTRA acción («No remuevas …», «Cocina sin sal …»); «espesa» solo describe el
//    resultado cuando la frase dice que se FORMA o QUEDA («Tritura hasta formar una crema espesa»); «No agregar leche» no agrega leche;
//    «leche de coco» solo es segura si la receta la declara (con su composición); unos pasos ilegibles no se dan por seguros.
//    Rutas: motor, tarjeta y detalle (Recetas), plan manual, semana guardada, sugerencias para cambiar una comida (sustituto),
//    planificador (general y por tienda), Diario y su texto para compartir, y Explorar (recetario, con su filtro «compatibles»).
//  · R22-02/03: lo que cuenta como cocinado para una comida es lo ACREDITADO por la lista de compras (nunca lo que en disputa no se
//    acreditó ni más que los gramos que el evento de consumo realmente descontó). Debe dar lo mismo en cualquier orden de unión, tras
//    recargar y tras exportar/importar un respaldo, y sin reasignar lo de una comida a otra.
export default h => {
  const {abre, paso, cierra, recarga, espera} = h;
  const PREP = String.raw`
  window.__h22 = (al, ex) => { __adulto(); S.prefs.alergias = al || []; S.prefs.estilo = ""; S.prefs.disgustos = [];
    S.prefs.miembros = ex ? [{id:"qa22-m", nombre:"Integrante QA22", edad:35, sexo:"M", peso:60, alergias:[], estilo:"", excluye: ex}] : [];
    if(typeof sincronizaHogar==="function") sincronizaHogar(); guardar("prefs"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); };
  window.__est = c => ({estado: c.estado, motivos: c.motivosEstrictos.map(x=>sinTildes(x))});
  window.__zan = async () => { await new Promise(ok=>cargaCatalogo(()=>ok())); S.alimentos = S.alimentos.filter(a=>a.ref!=="fdc:170393"); return desdeCatalogo(catPorId("fdc:170393")); };
  window.__recetario = async () => { if(REC_ESTADO!=="listo"){ await new Promise(ok=>{ cargaRecetario(); const t = setInterval(()=>{ if(REC_ESTADO==="listo"||REC_ESTADO==="error"){ clearInterval(t); ok(); } }, 50); }); } return REC_ESTADO; };
  // R22-02/03: arroz QA22, receta r (100 g, 1 porción) y un lote
  window.__b22 = () => { const AR = "qa22-arroz", ZA = "qa22-zana";
    S.alimentos = S.alimentos.filter(a=>a.id!==AR && a.id!==ZA).concat([{id:AR, nombre:"Arroz QA22", cat:"Cereales", kcal:360, prot:7, carb:78, gras:1}, {id:ZA, nombre:"Zanahoria QA22", cat:"Verduras", kcal:41, prot:1, carb:10, gras:0}]);
    S.recetas = S.recetas.filter(r=>!/^qa22-r/.test(r.id)).concat([{id:"qa22-r", nombre:"Arroz QA22", porciones:1, ing:[{alim:AR, g:100}], pasos:["Cocer."]},
      {id:"qa22-r2", nombre:"Arroz QA22 con zanahoria", porciones:1, ing:[{alim:AR, g:100}, {alim:ZA, g:50}], pasos:["Cocer."]}]);
    guardar("alimentos","recetas"); return {AR, ZA}; };
  window.__F0 = "2027-01-04";
  window.__lote22 = (id, alim, g) => ({id, nombre:"Lote " + id, alim, cantidad:g, unidad:"g", fecha:"2027-01-01", compra:"2027-01-01", verificado:true, lugar:"despensa"});
  window.__cp = x => JSON.parse(JSON.stringify(x));
  window.__usa22 = (x, g, ref, coc, rec, por, gVinculo) => { const r = receta(rec || "qa22-r"), ev = registraConsumo(x, g); x.planUsos = x.planUsos || {};
    x.planUsos[ev] = {f: __F0, ref, rec: rec || "qa22-r", rv: versionReceta(r), sv: versionComida({rec: rec || "qa22-r", porciones:1}), coc, por: por || 1, g: gVinculo==null ? g : gVinculo}; return ev; };
  // corrección como el formulario de la despensa: corrigeCantidadLote y quita las marcas de revisión
  window.__corrige22 = (x, c) => { const d = Object.assign(__cp(x), {cantidad: c}); corrigeCantidadLote(x, d); delete d.revisarCantidad; delete d.versionesCantidad; delete d.revisarHistorial; if(n(d.cantidad) > 0) delete d.agotado; return d; };
  window.__k22 = (ref, rec) => { const r = receta(rec || "qa22-r"); return __F0 + "|" + ref + "|" + (rec || "qa22-r") + "|" + versionReceta(r) + "|" + versionComida({rec: rec || "qa22-r", porciones:1}); };
  // gramos en disputa ABIERTA del lote (lo que sumaba disputaLoteG, que se quitó de la app por no tener llamadas: M44v2)
  window.__disG22 = x => disputasLote(x).filter(d=>d.abierta).reduce((a, d)=>a + d.g, 0);
  window.__mira22 = (lotes, refs) => { S.despensa = lotes.map(__cp); COMPRA_MEMO = null; const pc = porcionesCocinadas(), o = {};
    (refs || ["0|Almuerzo","0|Cena","1|Almuerzo"]).forEach(rf=>{ o[rf] = pc[__k22(rf)] ?? null; });
    o.usos = S.despensa.flatMap(x=>usosPlanLote(x).map(u=>({lote: x.id, ref: u.ref, g: u.g}))); o.saldos = S.despensa.map(x=>x.cantidad); o.disputa = S.despensa.map(x=>__disG22(x)); return o; };
  `;
  const corre = (pag, fn) => pag.evaluate(async ([P, f])=>{ (0,eval)(P); return await (0,eval)("(" + f + ")")(); }, [PREP, String(fn)]);
  const sinT = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const comp = r => !!r && r.estado==="compatible" && Array.isArray(r.motivos) && r.motivos.length===0;
  const noComp = (r, x) => !!r && (r.estado==="desconocido" || r.estado==="incompatible") && Array.isArray(r.motivos) && r.motivos.length > 0 && (!x || r.motivos.some(m=>m.includes(sinT(x))));
  const cerca = (a, b) => typeof a==="number" && Math.abs(a - b) < 1e-6;
  return {
  async "AUD11A-R22"(nav, base){
    const E = await abre(nav, base); const {pag} = E; const cs = [];
    const caso = async (nombre, fn, f) => paso(cs, nombre, async ()=>{ const r = await corre(pag, fn); return {ok: !!f(r), det: r}; });
    try{
    // ───────── R22-AUD-01 · motor ─────────
    await caso("AUD11.A1a (R22-AUD-01, montaje del auditor) adulto con alergia a leche; «Crema de zanahoria» con zanahoria (Verduras) y un paso «Agrega leche espesa.», «Agrega crema espesa.», «No remuevas agrega leche.» o «Cocina sin sal agrega leche.»: NINGUNA se aprueba y el motivo dice que los pasos agregan leche",
      `async ()=>{ const z = await __zan(); __h22(["leche"]); const R = p => __est(compatibilidad({nombre:"Crema de zanahoria", ing:[{alim:z, g:100}], pasos:[p]}));
        return {espesa: R("Agrega leche espesa."), crema: R("Agrega crema espesa."), noRem: R("No remuevas agrega leche."), sinSal: R("Cocina sin sal agrega leche.")}; }`,
      r=>["espesa","crema","noRem","sinSal"].every(k=>noComp(r[k], "pasos agregan leche")));
    await caso("AUD11.A1b (R22-AUD-01, controles) «No agregar leche.», «Agrega agua.» y «Tritura hasta formar una crema espesa.» se aprueban; «Agrega leche de coco.» sin declararla NO se aprueba y con «Leche de coco QA22» declarada (coco, agua) en los ingredientes SÍ",
      `async ()=>{ const z = await __zan(); __h22(["leche"]);
        S.alimentos = S.alimentos.filter(a=>a.id!=="qa22-coco").concat({id:"qa22-coco", nombre:"Leche de coco QA22", origen:"personal", ingredientes:"coco, agua", cat:"Otros", kcal:200, prot:2, carb:3, gras:20, fib:0}); guardar("alimentos"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
        const R = (p, extra) => __est(compatibilidad({nombre:"Crema de zanahoria", ing:[{alim:z, g:100}].concat(extra || []), pasos:["Cocina la zanahoria.", p]}));
        return {noAgr: R("No agregar leche."), agua: R("Agrega agua."), tritura: R("Tritura hasta formar una crema espesa."), cocoSin: R("Agrega leche de coco."), cocoDecl: R("Agrega leche de coco.", [{alim:"qa22-coco", g:100}])}; }`,
      r=>comp(r.noAgr) && comp(r.agua) && comp(r.tritura) && noComp(r.cocoSin, "leche") && comp(r.cocoDecl));
    await caso("AUD11.A1c (R22-AUD-01, cada verbo) «Añade leche espesa.», «Vierte la crema espesa.», «Incorpora leche espesa.», «Mezcla con crema espesa.», «Échale un chorrito de leche.» y «Agrega harta leche.» no se aprueban; la negación de OTRA acción no tapa lo que se agrega: «No remuevas; añade la leche.», «Sin revolver, incorpora la crema.», «No hiervas y vierte leche.»",
      `async ()=>{ const z = await __zan(); __h22(["leche"]); const R = p => __est(compatibilidad({nombre:"Crema de zanahoria", ing:[{alim:z, g:100}], pasos:["Cocina la zanahoria.", p]}));
        const L = {anade:"Añade leche espesa.", vierte:"Vierte la crema espesa.", incorpora:"Incorpora leche espesa.", mezcla:"Mezcla con crema espesa.", echale:"Échale un chorrito de leche.", harta:"Agrega harta leche.",
          noRem:"No remuevas; añade la leche.", sinRev:"Sin revolver, incorpora la crema.", noHierv:"No hiervas y vierte leche."};
        const r = {}; for(const [k, p] of Object.entries(L)) r[k] = R(p); return r; }`,
      r=>Object.keys(r).length===9 && Object.values(r).every(x=>noComp(x, "pasos agregan leche")));
    // M101c (R22-AUD-13, mutante que sobrevivió a la primera corrida de mutación de esta auditoría): sin los verbos de AGREGA_TOK
    // («cubre con», «rellena con», «vierte», «mezcla», «espolvorea»), la regla «X de Y» tomaba «pasta de choclo» por la preparación ya
    // hecha con el choclo de la receta y la aprobaba. Las frases de A1c no lo distinguían (la app ya las marca por otra regla: el nombre
    // «Crema de zanahoria» se desambigua). Sonda: auditoria_11/reproduccion/sondas/m101c_verbos_agrega.js (18 frases; 5 cambian con el mutante).
    await caso("AUD11.A1k (R22-AUD-01/13, M101c) alergia a trigo; receta con choclo declarado: «Cubre con pasta de choclo.», «Rellena con masa de choclo.», «Vierte masa de choclo.», «Mezcla harina de choclo.» y «Espolvorea harina de choclo.» ponen un producto NUEVO (no declarado ni formado antes) y NO se aprueban; controles: «Cubre con la pasta de choclo.» (la preparación ya hecha, con artículo) y «Muele el choclo hasta formar una pasta de choclo.» se aprueban · CAMBIO DE CONTRATO (auditoría 12, R23-AUD-03, ver auditoria_12/CAMBIOS_PRUEBAS_HISTORICAS.md): «Cubre con la pasta de choclo.» tras «Cocina el choclo.» NO tiene antecedente (cocinar no forma una pasta) y pasa a ser NEGATIVA (misma entrada); el control con artículo ahora es de dos pasos: «Muele el choclo.» y luego «Cubre con la pasta de choclo.»",
      `async ()=>{ __h22(["trigo"]); S.alimentos = S.alimentos.filter(a=>a.id!=="qa22-chk").concat({id:"qa22-chk", nombre:"Choclo QA22", cat:"Verduras", kcal:86, prot:3.3, carb:19, gras:1.4, fib:2.7}); guardar("alimentos"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
        const R = p => __est(compatibilidad({nombre:"Pastel QA22", ing:[{alim:"qa22-chk", g:100}], pasos:["Cocina el choclo.", p]}));
        const L = {cubre:"Cubre con pasta de choclo.", rellena:"Rellena con masa de choclo.", vierte:"Vierte masa de choclo.", mezcla:"Mezcla harina de choclo.", espolvorea:"Espolvorea harina de choclo."};
        const r = {}; for(const [k, p] of Object.entries(L)) r[k] = R(p); r.conArticulo = R("Cubre con la pasta de choclo."); r.resultado = R("Muele el choclo hasta formar una pasta de choclo.");
        r.dosPasos = __est(compatibilidad({nombre:"Pastel QA22", ing:[{alim:"qa22-chk", g:100}], pasos:["Muele el choclo.", "Cubre con la pasta de choclo."]}));
        S.alimentos = S.alimentos.filter(a=>a.id!=="qa22-chk"); guardar("alimentos"); return r; }`,
      r=>["cubre","rellena","vierte","mezcla","espolvorea","conArticulo"].every(k=>noComp(r[k], "pasos agregan trigo")) && comp(r.dosPasos) && comp(r.resultado));
    // M33a (R22-AUD-13): la regla «choclo cremoso» de desambigua NO es redundante: sin ella, un paso que nombra el producto DECLARADO de otra
    // forma («choclo estilo crema») se leía como «agrega crema» (contradicción falsa). Diferencial 463 combinaciones en
    // auditoria_11/reproduccion/sondas/m33a_v2.js: 1 cambia de estado (esta) y 18 de motivo o de texto normalizado.
    await caso("AUD11.A1j (R22-AUD-13, M33a) alergia a leche; «Choclo cremoso QA22» DECLARADO en los ingredientes con su composición (choclo, sal): el paso «Agrega choclo estilo crema.» nombra ese mismo producto y se aprueba; controles: con solo «choclo» declarado (o nada), el mismo paso agrega algo que no está en la lista y NO se aprueba (contradicción); «Agrega crema espesa.» con el choclo cremoso declarado tampoco",
      `async ()=>{ const z = await __zan(); __h22(["leche"]);
        S.alimentos = S.alimentos.filter(a=>!/^qa22-ch/.test(a.id)).concat({id:"qa22-chc", nombre:"Choclo cremoso QA22", origen:"personal", ingredientes:"choclo cremoso (choclo, sal)", cat:"Otros", kcal:80, prot:2, carb:17, gras:1, fib:2},
          {id:"qa22-chs", nombre:"Choclo QA22", origen:"personal", ingredientes:"choclo", cat:"Otros", kcal:80, prot:2, carb:17, gras:1, fib:2}); guardar("alimentos"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
        const R = (id, p) => __est(compatibilidad({nombre:"Choclo QA22", ing:[{alim:z, g:50}].concat(id ? [{alim:id, g:100}] : []), pasos:["Cocina la zanahoria.", p]}));
        return {decl: R("qa22-chc", "Agrega choclo estilo crema."), solo: R("qa22-chs", "Agrega choclo estilo crema."), nada: R(null, "Agrega choclo estilo crema."), crema: R("qa22-chc", "Agrega crema espesa.")}; }`,
      r=>comp(r.decl) && noComp(r.solo, "pasos agregan leche") && noComp(r.nada, "pasos agregan leche") && noComp(r.crema, "pasos agregan leche"));
    await caso("AUD11.A1d (R22-AUD-01, pasos vacíos o incompletos) sin pasos y con «Agrega» (sin objeto) se juzga por los ingredientes (zanahoria: se aprueba); un paso que no es texto (null, número) o pasos que no son una lista NO se dan por seguros: quedan sin confirmar · CAMBIO DE CONTRATO (auditoría 12, R23-AUD-03 «revisar pasos vacíos o incompletos»): «Agrega» sin objeto agrega algo que no se dice y pasa a ser NEGATIVA (misma entrada, motivo «instrucción incompleta»); control nuevo: «Agrega la zanahoria.» se aprueba; sin pasos ([]) se sigue juzgando por los ingredientes",
      `async ()=>{ const z = await __zan(); __h22(["leche"]); const R = pasos => __est(compatibilidad({nombre:"Crema de zanahoria", ing:[{alim:z, g:100}], pasos}));
        return {vacio: R([]), sinObjeto: R(["Agrega"]), conObjeto: R(["Agrega la zanahoria."]), nulo: R(["Cocina la zanahoria.", null]), numero: R([3]), texto: R("Agrega leche")}; }`,
      r=>comp(r.vacio) && noComp(r.sinObjeto, "incompleta") && comp(r.conObjeto) && noComp(r.nulo, "pasos") && noComp(r.numero, "pasos") && noComp(r.texto, "pasos"));
    await caso("AUD11.A1e (R22-AUD-01, hogar) la alergia es de un INTEGRANTE (el titular no tiene): «Agrega leche espesa.» tampoco se aprueba; y con exclusión «crema» de un integrante, «Agrega crema espesa.» queda fuera",
      `async ()=>{ const z = await __zan(); const R = p => __est(compatibilidad({nombre:"Crema de zanahoria", ing:[{alim:z, g:100}], pasos:[p]}));
        __h22([], ["crema"]); S.prefs.miembros[0].alergias = ["leche"]; sincronizaHogar(); guardar("prefs"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
        const leche = R("Agrega leche espesa."), crema = R("Agrega crema espesa."), control = R("Tritura hasta formar una crema espesa."); return {leche, crema, control}; }`,
      r=>noComp(r.leche, "leche") && r.crema && r.crema.estado!=="compatible" && comp(r.control));
    // ───────── R22-AUD-01 · rutas ─────────
    /* Esperado a mano: con alergia a leche, la receta propia «Crema de zanahoria QA22» (zanahoria + preparación QA22 de arroz) con el
       paso indicado: no entra al plan, la semana guardada la bloquea, no figura entre las sugerencias para cambiar una comida, ni el
       planificador ni el de una tienda la eligen, su tarjeta y su detalle en Recetas dicen «Sin confirmar», el Diario y su texto para
       compartir la marcan «sin confirmar». Control «Tritura hasta formar una crema espesa.» y «Agrega agua.»: entra, no se bloquea,
       figura entre las sugerencias y sin marcas. */
    await caso("AUD11.A1f (R22-AUD-01, rutas) las 4 frases del auditor y «Añade leche espesa.» quedan bloqueadas en plan manual, semana guardada, sugerencias para cambiar una comida, planificador general y por tienda, tarjeta y detalle de Recetas, Diario y texto para compartir; los controles «Tritura hasta formar una crema espesa.» y «Agrega agua.» pasan en todas",
      `async ()=>{ const z = await __zan();
        __adulto(); S.prefs.franjas = ["Almuerzo"]; S.prefs.alergias = ["leche"]; S.prefs.miembros = []; S.prefs.presupuesto = null; S.prefs.sinLimite = true; S.prefs.presMeses = {}; S.prefs.colProt = false;
        S.prefs.equipos = [...new Set((S.prefs.equipos || []).concat("Licuadora"))];   // el control «Tritura…» pide licuadora (equipo, no alérgeno)
        if(typeof sincronizaHogar==="function") sincronizaHogar();
        __alim({id:"qa22-k9", nombre:"Preparación QA22 de arroz", origen:"personal", ingredientes:"arroz, agua", cat:"Otros", kcal:1000, prot:80, carb:10, gras:10, fib:1}); __precio("qa22-k9", 500, 1);
        __receta("qa22-r9", "Receta QA22 nueve", [{alim:"qa22-k9", g:100}], "Almuerzo");
        const txt = sel => { const e = document.querySelector(sel); return e ? e.textContent.replace(/\\s+/g, " ") : ""; }, R = {}, rec0 = S.recetas;
        const FR = {espesa:"Agrega leche espesa.", crema:"Agrega crema espesa.", noRem:"No remuevas agrega leche.", sinSal:"Cocina sin sal agrega leche.", anade:"Añade leche espesa.",
          ctrlTritura:"Tritura hasta formar una crema espesa.", ctrlAgua:"Agrega agua."};
        try{ for(const [k, p] of Object.entries(FR)){
          __receta("qa22-crema", "Crema de zanahoria QA22", [{alim:z, g:100}, {alim:"qa22-k9", g:50}], "Almuerzo"); const rc = receta("qa22-crema"); rc.pasos = ["Cocina la zanahoria.", p];
          S.recetas = S.recetas.filter(r=>r.id==="qa22-r9" || r.id==="qa22-crema"); guardar("perfil","prefs","alimentos","precios","recetas"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
          const entra = puedeEntrarAlPlan("qa22-crema").ok, semGuard = filtraPlanSeguro({"1|Almuerzo": {rec:"qa22-crema", porciones:1}}, "semana guardada").bloqueadas.length;
          S.plan = {"0|Almuerzo": {rec:"qa22-r9", porciones:1}}; guardar("plan"); const sust = alternativas(0, "Almuerzo", 8).some(x=>x.id==="qa22-crema");
          const usa = Object.values(planificaSemana("equilibrado").plan||{}).some(s=>s && s.rec==="qa22-crema");
          TIENDA_SOLO = "Jumbo"; let usaT; try{ usaT = Object.values(planificaSemana("equilibrado").plan||{}).some(s=>s && s.rec==="qa22-crema"); } finally { TIENDA_SOLO = null; }
          const kh = indiceHoy() + "|Almuerzo"; S.plan = {[kh]: {rec:"qa22-crema", porciones:1}}; guardar("plan");
          SUBVISTA = null; RECETA_ABIERTA = null; REC_VISTA = "mias"; ir("recetas"); render(); const tRec = txt("#vista");
          RECETA_ABIERTA = "qa22-crema"; render(); const tDet = txt("#vista"); RECETA_ABIERTA = null;
          SUBVISTA = null; ir("semana"); render(); const bd = document.querySelector("#ver-diario"); if(bd) bd.click();
          for(let i=0; i<80 && !document.querySelector("#ds-copia"); i++) await new Promise(r=>setTimeout(r, 25)); await new Promise(r=>setTimeout(r, 50));
          const tDia = txt("#modal"); let tComp = null; const ct0 = window.compartirTexto; window.compartirTexto = (t, x) => { tComp = String(x); };
          try{ const bc = document.querySelector("#ds-copia"); if(bc) bc.click(); } finally { window.compartirTexto = ct0; } cierraModal();
          const tras = (t, n) => { const i = t.indexOf("Crema de zanahoria QA22"); return i < 0 ? null : t.slice(i + "Crema de zanahoria QA22".length, i + "Crema de zanahoria QA22".length + n); };
          const lin = tComp ? (tComp.split("\\n").find(l=>l.includes("Crema de zanahoria QA22")) || null) : null;
          R[k] = {entra, semGuard, sust, planUsa: usa, tiendaUsa: usaT, tarjeta: tras(tRec, 140), detalle: /Sin confirmar para tu hogar/.test(tDet), detMotivo: /pasos agregan leche/.test(tDet),
            diario: tras(tDia, 160), compartir: lin};
        } } finally { S.recetas = rec0.filter(r=>!/^qa22-(crema|r9)$/.test(r.id)); S.plan = {}; guardar("recetas","plan"); }
        return R; }`,
      r=>{ const sc = t => /sin confirmar/i.test(String(t||""));
        const neg = ["espesa","crema","noRem","sinSal","anade"].every(k=>{ const N = r[k]; return N && N.entra===false && N.semGuard===1 && N.sust===false && N.planUsa===false && N.tiendaUsa===false
          && sc(N.tarjeta) && N.detalle===true && N.detMotivo===true && sc(N.diario) && sc(N.compartir); });
        const pos = ["ctrlTritura","ctrlAgua"].every(k=>{ const P = r[k]; return P && P.entra===true && P.semGuard===0 && P.sust===true && P.tarjeta!==null && !sc(P.tarjeta) && P.detalle===false
          && P.diario!==null && !sc(P.diario) && P.compartir!==null && !sc(P.compartir); });
        return neg && pos; });
    await caso("AUD11.A1g (R22-AUD-01, Explorar) una receta del RECETARIO (sintética, puesta en la lista y quitada al final) con «Agrega leche espesa.» y alergia a leche: no aparece con el filtro «compatibles», su tarjeta dice «Sin confirmar» y el cálculo directo coincide; control «Tritura hasta formar una crema espesa.»: aparece con el filtro y sin la marca",
      `async ()=>{ await __zan(); await __recetario(); __h22(["leche"]); S.prefs.equipos = [...new Set((S.prefs.equipos || []).concat("Licuadora"))]; guardar("prefs"); const b0 = [EXP_BUSCA, EXP_MOM, EXP_RAPIDA, EXP_COMPAT], R0 = RECETARIO;
        // R22-AUD-11: el recetario se REEMPLAZA entero (con ponRecetario si existe; en aafe390 la asignación cambia igual la identidad)
        const pon = x => typeof ponRecetario==="function" ? ponRecetario(x) : (RECETARIO = x);
        const mira = (id, p) => { const r = {id, nombre:"Crema de zanahoria QA22 " + id.slice(-1), momento:"Almuerzo", porciones:1, ing:[{ref:"fdc:170393", g:100}], pasos:["Cocina la zanahoria.", p]};
          pon(Object.assign({}, R0, {recetas: R0.recetas.concat(r)})); try{ EXP_BUSCA = "QA22"; EXP_MOM = ""; EXP_RAPIDA = false; EXP_COMPAT = true; const con = listaExplorar().lista; EXP_COMPAT = false; const sin = listaExplorar().lista;
            const f = sin.find(z=>z.r.id===id), d = document.createElement("div"); if(f) d.innerHTML = tarjetaExp(f);
            return {conFiltro: con.some(z=>z.r.id===id), sinFiltro: !!f, ok: f ? f.x.compat.ok : null, directo: infoExpDirecto(r).compat.ok, tarjeta: f ? d.textContent.replace(/\\s+/g, " ").slice(0, 240) : null}; }
          finally { pon(R0); } };
        try{ return {neg: mira("qa22-exp-n", "Agrega leche espesa."), pos: mira("qa22-exp-p", "Tritura hasta formar una crema espesa.")}; } finally { [EXP_BUSCA, EXP_MOM, EXP_RAPIDA, EXP_COMPAT] = b0; } }`,
      r=>r.neg.conFiltro===false && r.neg.sinFiltro===true && r.neg.ok===false && r.neg.directo===false && /sin confirmar/i.test(r.neg.tarjeta) && /pasos agregan leche/.test(r.neg.tarjeta)
        && r.pos.conFiltro===true && r.pos.ok===true && r.pos.directo===true && !/sin confirmar/i.test(r.pos.tarjeta));
    // ───────── R22-AUD-02 · lo cocinado en disputa ─────────
    await caso("AUD11.A2a (R22-AUD-02, montaje del auditor) lote de base 200 g; A corrige a 100 g y cocina 100 g para el almuerzo; B corrige a 150 g y cocina 100 g para la cena; unidos en los DOS órdenes: almuerzo 1 porción, cena 0 (no se le acredita nada), 100 g en disputa; tras confirmar 0 g con el formulario, igual (almuerzo 1, cena 0)",
      `()=>{ const {AR} = __b22(); const L0 = __lote22("L", AR, 200), A = __corrige22(__cp(L0), 100), B = __corrige22(__cp(L0), 150);
        __usa22(A, 100, "0|Almuerzo", "cocA"); __usa22(B, 100, "0|Cena", "cocB");
        const AB = uneVersiones("despensa", "l:L", __cp(A), __cp(B)), BA = uneVersiones("despensa", "l:L", __cp(B), __cp(A));
        return {AB: __mira22([AB]), BA: __mira22([BA]), conf: __mira22([__corrige22(__cp(AB), 0)])}; }`,
      r=>["AB","BA","conf"].every(k=>r[k]["0|Almuerzo"]===1 && (r[k]["0|Cena"]===0 || r[k]["0|Cena"]===null)) && r.AB.disputa[0]===100 && r.BA.disputa[0]===100);
    await caso("AUD11.A2b (R22-AUD-02, tres equipos) A corrige a 100 g y cocina el almuerzo (100 g); B a 150 g y la cena (100 g); C a 120 g y el almuerzo del martes (20 g). En los 6 órdenes de unión el resultado es el MISMO, ninguna comida pasa de lo que su evento descontó, y la suma acreditada no pasa de la menor base corregida (100 g)",
      `()=>{ const {AR} = __b22(); const L0 = __lote22("L", AR, 200), A = __corrige22(__cp(L0), 100), B = __corrige22(__cp(L0), 150), C = __corrige22(__cp(L0), 120);
        __usa22(A, 100, "0|Almuerzo", "cocA"); __usa22(B, 100, "0|Cena", "cocB"); __usa22(C, 20, "1|Almuerzo", "cocC");
        const V = {A, B, C}, ord = ["ABC","ACB","BAC","BCA","CAB","CBA"], u = (x, y) => uneVersiones("despensa", "l:L", __cp(x), __cp(y)), R = {};
        ord.forEach(o=>{ const m = u(u(V[o[0]], V[o[1]]), V[o[2]]); const x = __mira22([m]); R[o] = {al: x["0|Almuerzo"], ce: x["0|Cena"], ma: x["1|Almuerzo"], suma: x.usos.reduce((s, z)=>s + z.g, 0), usos: x.usos}; });
        return R; }`,
      r=>{ const v = Object.values(r), f = JSON.stringify(v[0]); return v.length===6 && v.every(x=>JSON.stringify(x)===f) && v[0].suma <= 100 + 1e-9
        && !(v[0].al > 1 + 1e-9) && !(v[0].ce > 1 + 1e-9) && !(v[0].ma > 0.2 + 1e-9); });
    await caso("AUD11.A2c (R22-AUD-02) bases 100 y 120 (confirmado después saldo 20 g) con 200 g cocinados en disputa: se acreditan como máximo 80 g en total (100 − 20), la disputa queda en 120 g y el saldo en 20 g; nada se reasigna a otra comida",
      `()=>{ const {AR} = __b22(); const L0 = __lote22("L", AR, 200), A = __corrige22(__cp(L0), 100), B = __corrige22(__cp(L0), 120);
        __usa22(A, 100, "0|Almuerzo", "cocA"); __usa22(B, 100, "0|Cena", "cocB"); const m = uneVersiones("despensa", "l:L", __cp(A), __cp(B)), c = __corrige22(__cp(m), 20);
        const x = __mira22([c]); if(typeof cierraModal==="function") cierraModal(); TAB = "despensa"; SUBVISTA = null; RECETA_ABIERTA = null; render(); const fe = document.querySelector('[data-edita-desp="L"]'), fila = (fe ? fe.innerText : "").replace(/\\s+/g, " ");
        return {suma: x.usos.reduce((s, z)=>s + z.g, 0), disputaAbierta: x.disputa[0], disputaG: cuentasLote(c).disputaG, fila120: /en disputa: 120 g/.test(fila), fila: fila.slice(0, 260), nFilas: document.querySelectorAll("[data-edita-desp]").length, tab: TAB, saldo: x.saldos[0], al: x["0|Almuerzo"], ce: x["0|Cena"], ma: x["1|Almuerzo"], usos: x.usos}; }`,
      r=>r.suma <= 80 + 1e-9 && r.disputaG===120 && r.fila120===true && r.saldo===20 && (r.ma===null || r.ma===0) && !(r.al > 1 + 1e-9) && !(r.ce > 1 + 1e-9));
    await caso("AUD11.A2d (R22-AUD-02, cocción parcial con 2 ingredientes en 2 lotes) receta 100 g de arroz + 50 g de zanahoria (1 porción); se descuentan 100 g del lote de arroz y 10 g del de zanahoria (el vínculo dice 50 g): la comida queda en 0,2 porciones (10/50), no en 1",
      `()=>{ const {AR, ZA} = __b22(); const LA = __lote22("LA", AR, 100), LZ = __lote22("LZ", ZA, 100);
        __usa22(LA, 100, "0|Almuerzo", "coc1", "qa22-r2"); __usa22(LZ, 10, "0|Almuerzo", "coc1", "qa22-r2", 1, 50);
        S.despensa = [__cp(LA), __cp(LZ)]; COMPRA_MEMO = null; const pc = porcionesCocinadas(); return {por: pc[__k22("0|Almuerzo", "qa22-r2")] ?? null, saldos: S.despensa.map(x=>x.cantidad)}; }`,
      r=>cerca(r.por, 0.2) && r.saldos[0]===0 && r.saldos[1]===90);
    await caso("AUD11.A2e (R22-AUD-02, idempotencia) la misma versión unida consigo misma, y un evento repetido (el mismo id dos veces en la unión), no cambian lo acreditado: almuerzo 1, cena 0, disputa 100",
      `()=>{ const {AR} = __b22(); const L0 = __lote22("L", AR, 200), A = __corrige22(__cp(L0), 100), B = __corrige22(__cp(L0), 150);
        __usa22(A, 100, "0|Almuerzo", "cocA"); __usa22(B, 100, "0|Cena", "cocB"); const u = (x, y) => uneVersiones("despensa", "l:L", __cp(x), __cp(y));
        const AB = u(A, B), AA = u(AB, AB), ABA = u(AB, A), ABB = u(u(AB, B), B); return {AB: __mira22([AB]), AA: __mira22([AA]), ABA: __mira22([ABA]), ABB: __mira22([ABB])}; }`,
      r=>["AB","AA","ABA","ABB"].every(k=>r[k]["0|Almuerzo"]===1 && (r[k]["0|Cena"]===0 || r[k]["0|Cena"]===null) && r[k].disputa[0]===100));
    // ───────── R22-AUD-03 · evento de 10 g ─────────
    await caso("AUD11.A3a (R22-AUD-03, montaje del auditor) lote 100 g; se descuentan 10 g (saldo 90) pero el vínculo con el almuerzo dice 100 g: se acreditan como MÁXIMO 10 g (0,1 porción), el saldo sigue en 90 y la despensa lo muestra por revisar. Controles: un evento de 10 g con vínculo de 10 g → 0,1; uno de 100 g → 1",
      `()=>{ const {AR} = __b22(); const L3 = __lote22("L3", AR, 100); __usa22(L3, 10, "0|Almuerzo", "A", null, 1, 100);
        const x = __mira22([L3]); S.despensa = [__cp(L3)]; const cu = cuentasLote(S.despensa[0]); TAB = "despensa"; SUBVISTA = null; render();
        const t = (document.querySelector("#vista")||{}).textContent || ""; const c10 = __lote22("C10", AR, 100); __usa22(c10, 10, "0|Almuerzo", "c1"); const c100 = __lote22("C100", AR, 100); __usa22(c100, 100, "0|Almuerzo", "c2");
        return {al: x["0|Almuerzo"], saldo: x.saldos[0], usos: x.usos, sobre: cu.sobreEventoG ?? null, visible: /de más|no cubre/.test(t.replace(/\\s+/g, " ")), c10: __mira22([c10])["0|Almuerzo"], c100: __mira22([c100])["0|Almuerzo"]}; }`,
      r=>!(r.al > 0.1 + 1e-9) && r.saldo===90 && r.usos.every(u=>u.g <= 10 + 1e-9) && r.sobre===90 && r.visible===true && cerca(r.c10, 0.1) && r.c100===1);
    await caso("AUD11.A3b (R22-AUD-03) un lote en UNIDADES sin gramos conocidos (3 un, sin peso por unidad) con un vínculo de 100 g: no acredita nada (0 porciones)",
      `()=>{ const {AR} = __b22(); const L = Object.assign(__lote22("LU", AR, 3), {unidad:"un"}); const ev = registraConsumo(L, 1); const r = receta("qa22-r");
        L.planUsos = {[ev]: {f: __F0, ref:"0|Almuerzo", rec:"qa22-r", rv: versionReceta(r), sv: versionComida({rec:"qa22-r", porciones:1}), coc:"U", por:1, g:100}};
        const x = __mira22([L]); return {al: x["0|Almuerzo"], usos: x.usos}; }`,
      r=>(r.al===0 || r.al===null) && r.usos.every(u=>u.g===0));
    /* propiedades con semillas fijas (se conservan): 40 escenarios de 2 o 3 equipos, cada uno corrige la base y descuenta 1 o 2
       eventos (a veces con un vínculo MAYOR que lo descontado); se unen en todos los órdenes. Esperado: (i) mismo resultado en todo
       orden; (ii) ningún uso acredita más que los gramos de su evento; (iii) la suma acreditada no pasa de la suma de eventos ni de la
       menor base corregida; (iv) unir con una versión ya incluida no cambia nada */
    await caso("AUD11.A3c (R22-AUD-02/03, propiedades, semillas 1…40) en 40 escenarios aleatorios de 2–3 equipos: mismo resultado en todo orden de unión, ningún uso acredita más que su evento, la suma acreditada no pasa de la suma de eventos ni de la menor base, y unir de nuevo no cambia nada",
      `()=>{ const {AR} = __b22(); const fallos = []; let casos = 0;
        const pr = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
        const perms = a => a.length < 2 ? [a] : a.flatMap((x, i)=>perms(a.slice(0, i).concat(a.slice(i + 1))).map(p=>[x].concat(p)));
        for(let semilla = 1; semilla <= 40; semilla++){ const rnd = pr(semilla), ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
          const base = ri(10, 30) * 10, k = ri(2, 3), L0 = __lote22("L", AR, base), V = [], evG = {}; let minBase = Infinity;
          for(let i = 0; i < k; i++){ const c = ri(5, base / 10) * 10; minBase = Math.min(minBase, c); const x = __corrige22(__cp(L0), c);
            const ne = ri(1, 2); for(let j = 0; j < ne; j++){ const g = Math.min(ri(1, 10) * 10, n(x.cantidad)); if(!(g > 0)) continue; const gv = rnd() < 0.3 ? g + ri(1, 5) * 10 : g;
              const ev = __usa22(x, g, ri(0, 1) + "|" + (rnd() < 0.5 ? "Almuerzo" : "Cena"), "coc" + semilla + "-" + i + "-" + j, null, 1, gv); evG[ev] = g; }
            V.push(x); }
          const u = (x, y) => uneVersiones("despensa", "l:L", __cp(x), __cp(y)), res = perms(V.map((_, i)=>i)).map(p=>{ let m = V[p[0]]; for(let q = 1; q < p.length; q++) m = u(m, V[p[q]]); return m; });
          const vistas = res.map(m=>{ S.despensa = [__cp(m)]; COMPRA_MEMO = null; const us = usosPlanLote(S.despensa[0]).map(z=>({ev: z.ev ?? null, ref: z.ref, g: R6D(z.g)})), pc = porcionesCocinadas();
            return JSON.stringify({us: us.map(z=>z.ref + ":" + z.g).sort(), pc: Object.keys(pc).sort().map(q=>q + "=" + R6D(pc[q]))}); });
          casos++;
          if(new Set(vistas).size!==1) fallos.push({semilla, motivo:"orden", vistas: vistas.slice(0, 3)});
          S.despensa = [__cp(res[0])]; COMPRA_MEMO = null; const us = usosPlanLote(S.despensa[0]), suma = us.reduce((s, z)=>s + n(z.g), 0), sumaEv = Object.values(evG).reduce((s, g)=>s + g, 0);
          us.forEach(z=>{ if(z.ev!=null && evG[z.ev]!=null && n(z.g) > evG[z.ev] + 1e-9) fallos.push({semilla, motivo:"sobre evento", z, g: evG[z.ev]}); });
          if(suma > sumaEv + 1e-9) fallos.push({semilla, motivo:"suma > eventos", suma, sumaEv});
          if(suma > minBase + 1e-9) fallos.push({semilla, motivo:"suma > menor base", suma, minBase});
          const otra = u(res[0], V[0]); S.despensa = [__cp(otra)]; COMPRA_MEMO = null; const v2 = JSON.stringify({us: usosPlanLote(S.despensa[0]).map(z=>z.ref + ":" + R6D(z.g)).sort(), pc: Object.keys(porcionesCocinadas()).sort().map(q=>q + "=" + R6D(porcionesCocinadas()[q]))});
          if(v2!==vistas[0]) fallos.push({semilla, motivo:"idempotencia", antes: vistas[0], despues: v2}); }
        return {casos, fallos: fallos.slice(0, 6), nFallos: fallos.length}; }`,
      r=>r.casos===40 && r.nFallos===0);
    }catch(e){ cs.push({nombre:"error del grupo AUD11A (motor)", ok:false, clase:"FAIL", detalle:String(e && e.message || e).slice(0, 500)}); }
    // ───────── R22-AUD-02/03 · recargar e importar ─────────
    await paso(cs, "AUD11.A2f (R22-AUD-02/03, recargar) el lote unido del montaje del auditor y el lote del evento de 10 g se GUARDAN y la página se RECARGA: almuerzo 1 / cena 0 / disputa 100 y 0,1 porción con saldo 90 siguen igual",
      async ()=>{ const antes = await corre(pag, `()=>{ const {AR} = __b22(); const L0 = __lote22("L", AR, 200), A = __corrige22(__cp(L0), 100), B = __corrige22(__cp(L0), 150);
          __usa22(A, 100, "0|Almuerzo", "cocA"); __usa22(B, 100, "0|Cena", "cocB"); const AB = uneVersiones("despensa", "l:L", __cp(A), __cp(B));
          const L3 = __lote22("L3", AR, 100); __usa22(L3, 10, "1|Almuerzo", "A3", null, 1, 100);
          S.despensa = [AB, L3]; guardar("despensa"); COMPRA_MEMO = null; const pc = porcionesCocinadas(); return {al: pc[__k22("0|Almuerzo")] ?? null, ce: pc[__k22("0|Cena")] ?? null, ma: pc[__k22("1|Almuerzo")] ?? null}; }`);
        await espera(700); await recarga(pag);
        const despues = await corre(pag, `()=>{ COMPRA_MEMO = null; const pc = porcionesCocinadas(), L = S.despensa.find(x=>x.id==="L"), L3 = S.despensa.find(x=>x.id==="L3");
          return {al: pc[__k22("0|Almuerzo")] ?? null, ce: pc[__k22("0|Cena")] ?? null, ma: pc[__k22("1|Almuerzo")] ?? null, disputa: L ? __disG22(L) : null, saldo3: L3 ? L3.cantidad : null}; }`);
        const r = {antes, despues};
        return {ok: [antes, despues].every(x=>x.al===1 && (x.ce===0 || x.ce===null) && cerca(x.ma, 0.1)) && despues.disputa===100 && despues.saldo3===90, det: r}; });
    await paso(cs, "AUD11.A3d (R22-AUD-03, importar) un respaldo cuyo lote dice que se descontaron 10 g pero cuyo vínculo con el almuerzo dice 100 g se IMPORTA con el botón real: tras importar se acredita como máximo 0,1 porción y el saldo es 90",
      async ()=>{ const texto = await corre(pag, `()=>{ const {AR} = __b22(); const L3 = __lote22("LI", AR, 100); __usa22(L3, 10, "0|Almuerzo", "AI", null, 1, 100);
          const datos = {}; CLAVES.forEach(k=>{ datos[k] = JSON.parse(JSON.stringify(S[k])); }); datos.despensa = [L3]; return JSON.stringify({version:"0.1", fecha: hoyISO(), datos}); }`);
        await pag.evaluate(()=>{ SUBVISTA = null; ir("perfil"); render(); });
        await pag.setInputFiles("#archivo-import", {name:"respaldo_qa22.json", mimeType:"application/json", buffer: Buffer.from(texto)});
        await pag.waitForSelector("#cf-si", {timeout: 10000}); await pag.click("#cf-si"); await espera(900);
        const r = await corre(pag, `()=>{ COMPRA_MEMO = null; const pc = porcionesCocinadas(), L = S.despensa.find(x=>x.id==="LI"); return {al: pc[__k22("0|Almuerzo")] ?? null, saldo: L ? L.cantidad : null, usos: L ? usosPlanLote(L).map(u=>u.g) : null}; }`);
        return {ok: !(r.al > 0.1 + 1e-9) && r.saldo===90 && Array.isArray(r.usos) && r.usos.every(g=>g <= 10 + 1e-9), det: r}; });
    await paso(cs, "AUD11.A3e (INV-R14 B.12, ración) la comida de 1 porción cocinada (100 g) pasa a 3 porciones de la MISMA receta: sigue acreditada 1 porción (no 0 ni 3)",
      async ()=>{ const r = await corre(pag, `()=>{ const {AR} = __b22(); const L = __lote22("LP", AR, 300); __usa22(L, 100, "0|Almuerzo", "P1");
          S.plan = {"0|Almuerzo": {rec:"qa22-r", porciones:1}}; S.despensa = [L]; guardar("plan","despensa"); COMPRA_MEMO = null; const p1 = porcionesCocinadas()[__k22("0|Almuerzo")] ?? null;
          S.plan["0|Almuerzo"].porciones = 3; guardar("plan"); COMPRA_MEMO = null; const sv3 = versionComida(S.plan["0|Almuerzo"]), p3 = porcionesCocinadas()[__k22("0|Almuerzo")] ?? null;
          S.plan = {}; guardar("plan"); return {p1, p3, mismaVersion: sv3===versionComida({rec:"qa22-r", porciones:1})}; }`);
        return {ok: r.p1===1 && r.p3===1 && r.mismaVersion===true, det: r}; });
    const errores = E.errores.slice(); await cierra(E);
    cs.push({nombre:"AUD11A sin errores de página (higiene: no cierra ningún hallazgo)", ok: !errores.length, clase: errores.length ? "FAIL" : "PASS", detalle: errores.slice(0, 3)});
    return {checks: cs};
  }};
};
