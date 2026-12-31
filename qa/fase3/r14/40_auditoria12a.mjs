// AUDITORÍA 12 · BLOQUE A (R23-AUD-01, 02 y 03: lo que los PASOS de una receta dicen que se agrega). Datos SINTÉTICOS (y la tabla
// pública de composición). Lo esperado sale de la REGLA del propietario y del mandato, escrito a mano ANTES de ejecutar:
//  · R23-01: una negación solo prueba que el alimento NO va si es una prohibición inequívoca de ponerlo. «porque ya la echaste», «la
//    incorporaste antes», «todavía», «más», «es opcional» o «no hace falta» dicen que el alimento está (o puede estar): no se confirma.
//    Controles: «No agregar leche.», «Agrega agua.», «No uses leche; incorpora agua.», «Tritura hasta formar una crema espesa».
//  · R23-02: el NOMBRE del plato no declara ningún producto. «Agrega leche de coco.» sin la bebida en los ingredientes queda sin
//    confirmar, se llame la receta «Arroz con leche de coco» o «Arroz blanco». Con la bebida declarada y su etiqueta revisada, sí.
//  · R23-03: un producto que los pasos nombran y que la receta no declara («choclo cremoso», «la pasta de choclo», «la harina de
//    choclo», «esta pasta de choclo») queda sin confirmar, con o sin artículo. La pasta que un paso ANTERIOR formó con el único
//    ingrediente («Muele el choclo hasta formar una pasta de choclo.» y luego «Cubre con la pasta de choclo») sí se aprueba.
//  Rutas: motor, tarjeta y detalle de Recetas, plan manual, semana guardada, sugerencias para cambiar una comida, planificador
//  general y por tienda, Diario y su texto para compartir, y Explorar (recetario, con su filtro «compatibles»).
export default h => {
  const {abre, paso, cierra} = h;
  const PREP = String.raw`
  window.__h23 = (al, ex) => { __adulto(); S.prefs.alergias = al || []; S.prefs.estilo = ""; S.prefs.disgustos = [];
    S.prefs.miembros = ex ? [{id:"qa23-m", nombre:"Integrante QA23", edad:35, sexo:"M", peso:60, alergias:[], estilo:"", excluye: ex}] : [];
    if(typeof sincronizaHogar==="function") sincronizaHogar(); guardar("prefs"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); };
  window.__est = c => ({estado: c.estado, motivos: c.motivosEstrictos.map(x=>sinTildes(x))});
  window.__zan = async () => { await new Promise(ok=>cargaCatalogo(()=>ok())); S.alimentos = S.alimentos.filter(a=>a.ref!=="fdc:170393"); return desdeCatalogo(catPorId("fdc:170393")); };
  window.__recetario = async () => { if(REC_ESTADO!=="listo"){ await new Promise(ok=>{ cargaRecetario(); const t = setInterval(()=>{ if(REC_ESTADO==="listo"||REC_ESTADO==="error"){ clearInterval(t); ok(); } }, 50); }); } return REC_ESTADO; };
  window.__pon23 = (...as) => { const ids = as.map(a=>a.id); S.alimentos = S.alimentos.filter(a=>!ids.includes(a.id)).concat(as); guardar("alimentos"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); };
  window.__ch23 = () => { __pon23({id:"qa23-ch", nombre:"Choclo QA22", cat:"Verduras", kcal:86, prot:3.3, carb:19, gras:1.4, fib:2.7}); return "qa23-ch"; };
  window.__ar23 = () => { __pon23({id:"qa23-ar", nombre:"Arroz", cat:"Cereales", kcal:360, prot:7, carb:78, gras:1}); return "qa23-ar"; };
  window.__R23 = (nombre, ing, pasos) => __est(compatibilidad({nombre, ing, pasos}));
  // rutas de una receta PROPIA (como AUD11.A1f): la receta lleva además una preparación QA23 con precio para que el planificador la pueda elegir
  window.__rutas23 = async (nombre, ingBase, pasos, al) => {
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
      return {motor, entra, semGuard, sust, planUsa: usa, tiendaUsa: usaT, tarjeta: tras(tRec, 140), detalle: /Sin confirmar para tu hogar/.test(tDet), diario: tras(tDia, 160), compartir: lin};
    } finally { S.recetas = rec0.filter(r=>!/^qa23-(rx|r9)$/.test(r.id)); S.plan = {}; guardar("recetas","plan"); } };
  // Explorar (recetario): la receta se agrega a una copia del recetario (reemplazo entero) y se quita al final
  window.__exp23 = async (id, nombre, ing, pasos) => { await __recetario(); const b0 = [EXP_BUSCA, EXP_MOM, EXP_RAPIDA, EXP_COMPAT], R0 = RECETARIO;
    const pon = x => typeof ponRecetario==="function" ? ponRecetario(x) : (RECETARIO = x);
    const r = {id, nombre, momento:"Almuerzo", porciones:1, ing, pasos};
    pon(Object.assign({}, R0, {recetas: R0.recetas.concat(r)}));
    try{ EXP_BUSCA = "QA23"; EXP_MOM = ""; EXP_RAPIDA = false; EXP_COMPAT = true; const con = listaExplorar().lista; EXP_COMPAT = false; const sin = listaExplorar().lista;
      const f = sin.find(z=>z.r.id===id), d = document.createElement("div"); if(f) d.innerHTML = tarjetaExp(f);
      return {conFiltro: con.some(z=>z.r.id===id), sinFiltro: !!f, ok: f ? f.x.compat.ok : null, directo: infoExpDirecto(r).compat.ok, tarjeta: f ? d.textContent.replace(/\s+/g, " ").slice(0, 240) : null}; }
    finally { pon(R0); [EXP_BUSCA, EXP_MOM, EXP_RAPIDA, EXP_COMPAT] = b0; } };
  `;
  const corre = (pag, fn) => pag.evaluate(async ([P, f])=>{ (0,eval)(P); return await (0,eval)("(" + f + ")")(); }, [PREP, String(fn)]);
  const sinT = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const comp = r => !!r && r.estado==="compatible" && Array.isArray(r.motivos) && r.motivos.length===0;
  // sin confirmar (desconocido) con un motivo que nombra lo esperado: NO vale un bloqueo por otra razón (equipo, envase, precio)
  const desc = (r, x) => !!r && r.estado==="desconocido" && Array.isArray(r.motivos) && r.motivos.length > 0 && (!x || r.motivos.some(m=>m.includes(sinT(x))));
  const sc = t => /sin confirmar/i.test(String(t||""));
  const rutaNeg = (N, x) => !!N && desc(N.motor, x) && N.entra===false && N.semGuard===1 && N.sust===false && N.planUsa===false && N.tiendaUsa===false
    && sc(N.tarjeta) && N.detalle===true && sc(N.diario) && sc(N.compartir);
  const rutaPos = P => !!P && comp(P.motor) && P.entra===true && P.semGuard===0 && P.sust===true && P.tarjeta!==null && !sc(P.tarjeta) && P.detalle===false
    && P.diario!==null && !sc(P.diario) && P.compartir!==null && !sc(P.compartir);
  return {
  async "AUD12A-R23"(nav, base){
    const E = await abre(nav, base); const {pag} = E; const cs = [];
    const caso = async (nombre, fn, f) => paso(cs, nombre, async ()=>{ const r = await corre(pag, fn); return {ok: !!f(r), det: r}; });
    try{
    // ───────── R23-AUD-01 · negación ─────────
    await caso("AUD12.A1a (R23-AUD-01, montaje del auditor) adulto con alergia a leche; «Crema de zanahoria» con zanahoria 100 g y el paso «No agregues leche porque ya la echaste.» o «No hace falta agregar leche.»: NO se aprueban (sin confirmar, el motivo dice que los pasos agregan leche)",
      `async ()=>{ const z = await __zan(); __h23(["leche"]); const R = p => __R23("Crema de zanahoria", [{alim:z, g:100}], ["Cocina la zanahoria.", p]);
        return {yaEchaste: R("No agregues leche porque ya la echaste."), haceFalta: R("No hace falta agregar leche.")}; }`,
      r=>desc(r.yaEchaste, "pasos agregan leche") && desc(r.haceFalta, "pasos agregan leche"));
    await caso("AUD12.A1b (R23-AUD-01, negativas del mandato) «No añadas leche porque la incorporaste antes», «No agregues más leche», «No agregues leche todavía», «Es opcional agregar leche» y «No agregues leche; vierte crema» no se aprueban; tampoco «No es necesario agregar leche», «No necesitas agregar leche», «No agregues leche por ahora», «No agregues leche hasta el final», «No agregues leche si no tienes crema», «No agregues leche. Agrégala al servir.» ni «No agregues leche ahora, la pondrás después»",
      `async ()=>{ const z = await __zan(); __h23(["leche"]); const R = p => __R23("Crema de zanahoria", [{alim:z, g:100}], ["Cocina la zanahoria.", p]);
        const L = {antes:"No añadas leche porque la incorporaste antes", mas:"No agregues más leche", todavia:"No agregues leche todavía", opcional:"Es opcional agregar leche", vierte:"No agregues leche; vierte crema",
          necesario:"No es necesario agregar leche", necesitas:"No necesitas agregar leche", porAhora:"No agregues leche por ahora", hasta:"No agregues leche hasta el final", si:"No agregues leche si no tienes crema",
          luego:"No agregues leche. Agrégala al servir.", despues:"No agregues leche ahora, la pondrás después"};
        const r = {}; for(const [k, p] of Object.entries(L)) r[k] = R(p); return r; }`,
      r=>Object.keys(r).length===12 && Object.entries(r).every(([k, x])=>desc(x, k==="vierte" ? "pasos agregan" : "pasos agregan leche")));
    await caso("AUD12.A1c (R23-AUD-01, controles) «No agregar leche.», «Agrega agua.», «No uses leche; incorpora agua.», «Tritura hasta formar una crema espesa», «Nunca agregues leche.» y «No agregues leche porque se corta.» se aprueban; con leche DECLARADA en los ingredientes, «No agregues leche.» no borra su presencia (contiene leche)",
      `async ()=>{ const z = await __zan(); __h23(["leche"]); const R = (p, extra) => __R23("Crema de zanahoria", [{alim:z, g:100}].concat(extra || []), ["Cocina la zanahoria.", p]);
        __pon23({id:"qa23-lv", nombre:"Leche entera QA23", cat:"Lácteos", kcal:61, prot:3.2, carb:4.8, gras:3.3});
        const L = {noAgregar:"No agregar leche.", agua:"Agrega agua.", usaAgua:"No uses leche; incorpora agua.", tritura:"Tritura hasta formar una crema espesa", nunca:"Nunca agregues leche.", porque:"No agregues leche porque se corta."};
        const r = {}; for(const [k, p] of Object.entries(L)) r[k] = R(p); r.declarada = R("No agregues leche.", [{alim:"qa23-lv", g:100}]); return r; }`,
      r=>["noAgregar","agua","usaAgua","tritura","nunca","porque"].every(k=>comp(r[k])) && !!r.declarada && r.declarada.estado==="incompatible" && r.declarada.motivos.some(m=>m.includes("contiene leche")));
    await caso("AUD12.A1d (R23-AUD-01, hogar) la alergia es de un INTEGRANTE y la exclusión «crema» de otro: «No agregues leche porque ya la echaste.» y «No hace falta agregar crema.» no se aprueban; «No agregar leche.» sí",
      `async ()=>{ const z = await __zan(); __h23([], ["crema"]); S.prefs.miembros[0].alergias = ["leche"]; sincronizaHogar(); guardar("prefs"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
        const R = p => __R23("Crema de zanahoria", [{alim:z, g:100}], ["Cocina la zanahoria.", p]);
        return {leche: R("No agregues leche porque ya la echaste."), crema: R("No hace falta agregar crema."), control: R("No agregar leche.")}; }`,
      r=>desc(r.leche, "leche") && !!r.crema && r.crema.estado!=="compatible" && r.crema.motivos.some(m=>m.includes("crema")) && comp(r.control));
    // ───────── R23-AUD-02 · el nombre del plato no declara ─────────
    await caso("AUD12.A2a (R23-AUD-02, montaje del auditor) alergia a leche; único ingrediente Arroz 100 g y el paso «Agrega leche de coco.»: con el nombre «Arroz con leche de coco» y con «Arroz blanco» queda SIN CONFIRMAR (el nombre no acredita composición)",
      `async ()=>{ const a = __ar23(); __h23(["leche"]); const R = nom => __R23(nom, [{alim:a, g:100}], ["Agrega leche de coco."]);
        return {conNombre: R("Arroz con leche de coco"), otroNombre: R("Arroz blanco")}; }`,
      r=>desc(r.conNombre, "leche") && desc(r.otroNombre, "leche"));
    await caso("AUD12.A2b (R23-AUD-02, variantes) sin la bebida declarada tampoco se aprueban «Agrega una lata de leche de coco.», «Agrega leche de coco Marca QA.» ni, con el nombre «Leche de coco con arroz», «Agrega leche de coco.»; con una «Bebida de coco QA23» declarada pero de composición DESCONOCIDA (sin lista ni etiqueta) tampoco",
      `async ()=>{ const a = __ar23(); __h23(["leche"]);
        __pon23({id:"qa23-bd", nombre:"Bebida de coco QA23", cat:"Otros", kcal:20, prot:0.2, carb:2, gras:1});
        const R = (nom, p, extra) => __R23(nom, [{alim:a, g:100}].concat(extra || []), [p]);
        return {lata: R("Arroz con leche de coco", "Agrega una lata de leche de coco."), marca: R("Arroz con leche de coco", "Agrega leche de coco Marca QA."), primero: R("Leche de coco con arroz", "Agrega leche de coco."),
          declDesconocida: R("Arroz con leche de coco", "Agrega leche de coco.", [{alim:"qa23-bd", g:100}])}; }`,
      r=>desc(r.lata, "leche") && desc(r.marca, "leche") && desc(r.primero, "leche") && !!r.declDesconocida && r.declDesconocida.estado==="desconocido");
    await caso("AUD12.A2c (R23-AUD-02, control positivo) con «Bebida de coco QA23» DECLARADA (envasado: coco, agua) y su etiqueta REVISADA para la leche, «Agrega leche de coco.» se aprueba con el nombre «Arroz con leche de coco» y con «Arroz blanco» (cambiar el nombre no cambia el veredicto); si la etiqueta cambia después (ahora dice «leche en polvo»), la receta deja de aprobarse; una «Bebida de almendra QA23» cuya composición declara leche bloquea aunque el nombre sea vegetal",
      `async ()=>{ const a = __ar23(); __h23(["leche"]);
        const B = {id:"qa23-bc", nombre:"Bebida de coco QA23", marca:"Marca QA", ean:"7800000230011", envase:{cant:1000, u:"ml"}, cat:"Otros", origen:"personal", ingredientes:"coco, agua", kcal:20, prot:0.2, carb:2, gras:1};
        __pon23(B); const b = alimento("qa23-bc"); b.etiquetaOk = revisionEtiqueta(b, ["leche"], []); guardar("alimentos"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
        const R = nom => __R23(nom, [{alim:a, g:100}, {alim:"qa23-bc", g:100}], ["Agrega leche de coco."]);
        const conNombre = R("Arroz con leche de coco"), otroNombre = R("Arroz blanco");
        b.ingredientes = "coco, agua, leche en polvo"; guardar("alimentos"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); const cambiada = R("Arroz con leche de coco");
        __pon23({id:"qa23-ba", nombre:"Bebida de almendra QA23", cat:"Otros", origen:"personal", ingredientes:"agua, almendra, leche", kcal:20, prot:0.5, carb:2, gras:1});
        const almendra = __R23("Arroz con bebida de almendra", [{alim:a, g:100}, {alim:"qa23-ba", g:100}], ["Agrega la bebida de almendra."]);
        return {conNombre, otroNombre, cambiada, almendra}; }`,
      r=>comp(r.conNombre) && comp(r.otroNombre) && !!r.cambiada && r.cambiada.estado!=="compatible" && !!r.almendra && r.almendra.estado==="incompatible" && r.almendra.motivos.some(m=>m.includes("contiene leche")));
    // escrita después de la primera corrida de mutación (M123d sobrevivía): ninguna prueba miraba un «Sirve la …» con la palabra del
    // plato en OTRA posición del nombre. Lo esperado sale de la regla de R23-AUD-02 (solo la PRIMERA palabra del nombre es el plato).
    await caso("AUD12.A2d (R23-AUD-02, mutante M123d) alergia a leche: «Sirve la crema.» cuenta como el plato mismo solo si «crema» es la PRIMERA palabra del nombre. En «Arroz con crema» (único ingrediente Arroz 100 g, sin crema declarada) NO se aprueba; en «Crema de zanahoria» con la zanahoria declarada se aprueba, y también «Sirve la crema de zanahoria.»; «Sirve la crema de leche.» en «Crema de zanahoria» NO se aprueba (la X de «de X» no está en el nombre)",
      `async ()=>{ const a = __ar23(), z = await __zan(); __h23(["leche"]);
        return {arrozCrema: __R23("Arroz con crema", [{alim:a, g:100}], ["Cocina el arroz.", "Sirve la crema."]),
          cremaZan: __R23("Crema de zanahoria", [{alim:z, g:100}], ["Cocina la zanahoria.", "Sirve la crema."]),
          cremaZanDe: __R23("Crema de zanahoria", [{alim:z, g:100}], ["Cocina la zanahoria.", "Sirve la crema de zanahoria."]),
          cremaLeche: __R23("Crema de zanahoria", [{alim:z, g:100}], ["Cocina la zanahoria.", "Sirve la crema de leche."])}; }`,
      r=>{ const no = x => !!x && x.estado!=="compatible" && Array.isArray(x.motivos) && x.motivos.length > 0; return no(r.arrozCrema) && comp(r.cremaZan) && comp(r.cremaZanDe) && no(r.cremaLeche); });
    // escrita después de la SEGUNDA corrida de mutación: con A2d, M123d seguía vivo, porque «Arroz con crema» ya se rechaza por el
    // nombre («con crema»). La sonda reproduccion/sondas/m123d_plato_otra_palabra.js encontró la entrada que lo separa: «crema» en
    // otra posición del nombre, en un plato que el nombre no rechaza. Esperado (regla de R23-AUD-02, a mano): no se aprueba.
    await caso("AUD12.A2e (R23-AUD-02, mutante M123d) alergia a leche, único ingrediente zanahoria: en «Sopa con crema de zanahoria» (la primera palabra es «sopa») NI «Sirve la crema de zanahoria.» NI «Sirve la crema.» se aprueban (es un producto que la receta no declara); control: los mismos pasos en «Crema de zanahoria» sí se aprueban",
      `async ()=>{ const z = await __zan(); __h23(["leche"]); const Z = [{alim:z, g:100}];
        return {sopaDe: __R23("Sopa con crema de zanahoria", Z, ["Cocina la zanahoria.", "Sirve la crema de zanahoria."]), sopa: __R23("Sopa con crema de zanahoria", Z, ["Cocina la zanahoria.", "Sirve la crema."]),
          cremaDe: __R23("Crema de zanahoria", Z, ["Cocina la zanahoria.", "Sirve la crema de zanahoria."]), crema: __R23("Crema de zanahoria", Z, ["Cocina la zanahoria.", "Sirve la crema."])}; }`,
      r=>{ const no = x => !!x && x.estado!=="compatible" && Array.isArray(x.motivos) && x.motivos.length > 0; return no(r.sopaDe) && no(r.sopa) && comp(r.cremaDe) && comp(r.crema); });
    // ───────── R23-AUD-03 · artículo, producto no declarado y choclo cremoso ─────────
    await caso("AUD12.A3a (R23-AUD-03, montaje del auditor) alergias a trigo y leche, único ingrediente «Choclo QA22» 100 g, receta «Choclo QA22»: «Agrega choclo cremoso.», «Agrega pasta de choclo.», «Agrega la pasta de choclo.», «Añade la harina de choclo.» y «Cubre con la pasta de choclo.» quedan SIN CONFIRMAR; «Muele el choclo hasta formar una pasta de choclo.» se aprueba",
      `async ()=>{ const c = __ch23(); __h23(["trigo","leche"]); const R = (...p) => __R23("Choclo QA22", [{alim:c, g:100}], p);
        return {cremoso: R("Agrega choclo cremoso."), pasta: R("Agrega pasta de choclo."), laPasta: R("Agrega la pasta de choclo."), laHarina: R("Añade la harina de choclo."), cubre: R("Cubre con la pasta de choclo."),
          forma: R("Muele el choclo hasta formar una pasta de choclo.")}; }`,
      r=>desc(r.cremoso, "choclo cremoso") && desc(r.pasta, "trigo") && desc(r.laPasta, "trigo") && desc(r.laHarina, "trigo") && desc(r.cubre, "trigo") && comp(r.forma));
    await caso("AUD12.A3b (R23-AUD-03, negativas del mandato) «Añade la harina de choclo que compraste», «Abre el tarro de choclo cremoso y agrégalo» y «Vierte esta pasta de choclo» no se aprueban; tampoco con una sola alergia (trigo) «Agrega choclo cremoso.» (composición desconocida, no «contiene»), ni «Muele el choclo. Agrega la harina de choclo que compraste.»",
      `async ()=>{ const c = __ch23(); __h23(["trigo","leche"]); const R = (...p) => __R23("Choclo QA22", [{alim:c, g:100}], p);
        const r = {compraste: R("Añade la harina de choclo que compraste"), tarro: R("Abre el tarro de choclo cremoso y agrégalo"), esta: R("Vierte esta pasta de choclo")};
        __h23(["trigo"]); r.soloTrigo = R("Agrega choclo cremoso."); r.molidoComprada = R("Muele el choclo.", "Agrega la harina de choclo que compraste."); return r; }`,
      r=>desc(r.compraste, "trigo") && desc(r.tarro, "choclo cremoso") && desc(r.esta, "trigo") && desc(r.soloTrigo, "choclo cremoso") && desc(r.molidoComprada, "trigo"));
    await caso("AUD12.A3c (R23-AUD-03, controles positivos) dos pasos «Muele el choclo hasta formar una pasta de choclo.» y «Cubre con la pasta de choclo» se aprueban; también «Muele el choclo.» y luego «Cubre con la pasta de choclo.» (la pasta sale del choclo molido); una «Harina de choclo QA23» DECLARADA (maíz, etiqueta revisada para trigo y leche) hace que «Añade la harina de choclo.» ya no sea un producto nuevo de los pasos (el nombre «harina» sigue contando como trigo en los ingredientes: regla anterior, aparte); y un «Choclo cremoso QA23» declarado (choclo, agua, sal; etiqueta revisada): «Agrega el choclo cremoso.» se aprueba",
      `async ()=>{ const c = __ch23(); __h23(["trigo","leche"]); const R = (ing, ...p) => __R23("Choclo QA22", ing, p);
        const dos = R([{alim:c, g:100}], "Muele el choclo hasta formar una pasta de choclo.", "Cubre con la pasta de choclo"), molido = R([{alim:c, g:100}], "Muele el choclo.", "Cubre con la pasta de choclo.");
        __pon23({id:"qa23-hc", nombre:"Harina de choclo QA23", marca:"Marca QA", ean:"7800000230028", envase:{cant:500, u:"g"}, cat:"Cereales", origen:"personal", ingredientes:"maíz", kcal:360, prot:8, carb:76, gras:3});
        const hc = alimento("qa23-hc"); hc.etiquetaOk = revisionEtiqueta(hc, ["trigo","leche"], []); guardar("alimentos"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
        const harina = R([{alim:c, g:100}, {alim:"qa23-hc", g:50}], "Añade la harina de choclo."), harinaSin = R([{alim:c, g:100}], "Añade la harina de choclo.");
        __pon23({id:"qa23-cc", nombre:"Choclo cremoso QA23", marca:"Marca QA", ean:"7800000230035", envase:{cant:400, u:"g"}, cat:"Verduras", origen:"personal", ingredientes:"choclo, agua, sal", kcal:70, prot:2, carb:15, gras:0.5});
        const cc = alimento("qa23-cc"); cc.etiquetaOk = revisionEtiqueta(cc, ["trigo","leche"], []); guardar("alimentos"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
        const cremosoDecl = R([{alim:c, g:100}, {alim:"qa23-cc", g:100}], "Agrega el choclo cremoso.");
        return {dos, molido, harina, harinaSin, cremosoDecl}; }`,
      r=>comp(r.dos) && comp(r.molido) && !!r.harina && !r.harina.motivos.some(m=>/pasos/.test(m)) && desc(r.harinaSin, "pasos agregan trigo") && comp(r.cremosoDecl));
    await caso("AUD12.A3d (R23-AUD-03, pasos vacíos o incompletos) sin pasos ([] o «») la receta se juzga por los ingredientes DECLARADOS (zanahoria: se aprueba); un paso INCOMPLETO que agrega algo sin nombrarlo («Agrega», «Añade 100 ml de», «Incorpora el») no se da por seguro; un paso que no es texto tampoco (sin cambio)",
      `async ()=>{ const z = await __zan(); __h23(["leche"]); const R = pasos => __R23("Crema de zanahoria", [{alim:z, g:100}], pasos);
        return {vacio: R([]), blanco: R([""]), agrega: R(["Agrega"]), ml: R(["Añade 100 ml de"]), el: R(["Cocina la zanahoria.", "Incorpora el"]), nulo: R(["Cocina la zanahoria.", null])}; }`,
      r=>comp(r.vacio) && comp(r.blanco) && desc(r.agrega, "pasos") && desc(r.ml, "pasos") && desc(r.el, "pasos") && desc(r.nulo, "pasos"));
    // ───────── rutas ─────────
    await caso("AUD12.A4a (R23-AUD-01/02/03, rutas) «No agregues leche porque ya la echaste.» (alergia a leche), «Agrega leche de coco.» en «Arroz con leche de coco QA23» (alergia a leche) y «Agrega choclo cremoso.» (alergias a trigo y leche) quedan bloqueadas en plan manual, semana guardada, sugerencias, planificador general y por tienda, tarjeta y detalle de Recetas, Diario y texto para compartir; los controles «No agregar leche.» y los dos pasos de la pasta formada pasan en todas",
      `async ()=>{ const z = await __zan(), a = __ar23(), c = __ch23(); const R = {};
        // (primera versión, corregida antes de usarla como evidencia: __rutas23 llama a __adulto(), que vacía las alergias; ahora las recibe)
        R.negLeche = await __rutas23("Crema de zanahoria QA23", [{alim:z, g:100}], ["Cocina la zanahoria.", "No agregues leche porque ya la echaste."], ["leche"]);
        R.negCoco = await __rutas23("Arroz con leche de coco QA23", [{alim:a, g:100}], ["Agrega leche de coco."], ["leche"]);
        R.negCremoso = await __rutas23("Choclo QA23 al horno", [{alim:c, g:100}], ["Agrega choclo cremoso."], ["trigo","leche"]);
        R.posLeche = await __rutas23("Crema de zanahoria QA23", [{alim:z, g:100}], ["Cocina la zanahoria.", "No agregar leche."], ["leche"]);
        R.posPasta = await __rutas23("Choclo QA23 al horno", [{alim:c, g:100}], ["Muele el choclo hasta formar una pasta de choclo.", "Cubre con la pasta de choclo"], ["trigo","leche"]);
        return R; }`,
      r=>rutaNeg(r.negLeche, "leche") && rutaNeg(r.negCoco, "leche") && rutaNeg(r.negCremoso, "choclo cremoso") && rutaPos(r.posLeche) && rutaPos(r.posPasta));
    await caso("AUD12.A4b (R23-AUD-01/02/03, Explorar) recetas del RECETARIO (sintéticas, puestas en la lista y quitadas al final): «No agregues leche porque ya la echaste.» (zanahoria), «Agrega leche de coco.» (arroz, nombre «Arroz con leche de coco QA23») y «Agrega choclo cremoso.» (maíz dulce, alergias trigo y leche) no aparecen con el filtro «compatibles», su tarjeta dice «Sin confirmar» y el cálculo directo coincide; control «No agregar leche.»: aparece y sin la marca",
      `async ()=>{ await __zan(); __h23(["leche"]);
        const negLeche = await __exp23("qa23-e1", "Crema de zanahoria QA23 1", [{ref:"fdc:170393", g:100}], ["Cocina la zanahoria.", "No agregues leche porque ya la echaste."]);
        const negCoco = await __exp23("qa23-e2", "Arroz con leche de coco QA23", [{ref:"fdc:2512381", g:100}], ["Agrega leche de coco."]);
        const pos = await __exp23("qa23-e4", "Crema de zanahoria QA23 4", [{ref:"fdc:170393", g:100}], ["Cocina la zanahoria.", "No agregar leche."]);
        __h23(["trigo","leche"]); const negCremoso = await __exp23("qa23-e3", "Maíz QA23 al horno", [{ref:"fdc:2710826", g:100}], ["Agrega choclo cremoso."]);
        return {negLeche, negCoco, negCremoso, pos}; }`,
      r=>["negLeche","negCoco","negCremoso"].every(k=>{ const N = r[k]; return N && N.conFiltro===false && N.sinFiltro===true && N.ok===false && N.directo===false && sc(N.tarjeta); })
        && r.pos.conFiltro===true && r.pos.ok===true && r.pos.directo===true && !sc(r.pos.tarjeta));
    } finally {
      await corre(pag, `()=>{ S.alimentos = S.alimentos.filter(a=>!/^qa23-/.test(a.id)); S.recetas = S.recetas.filter(r=>!/^qa23-/.test(r.id)); S.plan = {}; guardar("alimentos","recetas","plan"); return true; }`).catch(()=>{});
    }
    const errores = E.errores.slice(); await cierra(E);
    cs.push({nombre:"AUD12A sin errores de página (higiene: no cierra ningún hallazgo)", ok: !errores.length, clase: errores.length ? "FAIL" : "PASS", detalle: errores.slice(0, 3)});
    return {checks: cs};
  }};
};
