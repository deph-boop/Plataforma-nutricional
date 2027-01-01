// AUDITORÍA 13 · BLOQUE D (R24-AUD-05: tienda desactivada en otra pestaña; R24-AUD-09: ingrediente eliminado; R24-AUD-10: compartir
// receta). Datos SINTÉTICOS. Lo esperado sale de la REGLA del mandato 13, escrita a mano ANTES de ejecutar:
//  · R24-05: una ventana de decisión (menú de menor costo) calculada con Jumbo activa NO se aplica si otra pestaña desactivó (o activó)
//    Jumbo o quitó una oferta, tanto ANTES como DESPUÉS de que esta pestaña procese el aviso del almacenamiento; el rechazo no cambia
//    nada. Control: sin cambios se aplica. Pestañas REALES del mismo contexto; el cambio en la otra pestaña es un clic real.
//  · R24-09: arroz 100 g (100 kcal, 10 g prot, 20 carb, 1 gras, 1 fib, 1 sod; $500) + un ingrediente que no existe («noexiste», 100 g):
//    TODAS las dimensiones incompletas con subtotal ≥ 100 kcal y ≥ 10 g; peso incompleto; costo exacto null (subtotal $500);
//    kcal y costo cada 100 g desconocidos; con alergia en el hogar, no confirmada (no entra); en el diario, los gramos del plato
//    no dan porciones (sin dato, no 0) y un alimento eliminado no vale 0 kcal. Control: solo arroz 100 g = exacto.
//    Rutas: receta guardada, importada (respaldo), plan (totales del día), diario, texto compartido.
//  · R24-10: el texto compartido (botón real «Compartir receta») dice «proteína sin dato» cuando no se sabe, «≥» cuando es un mínimo,
//    nunca «0 g de proteína» por un dato desconocido; porciones no válidas no se imprimen como «1 porción».
export default h => {
  const {abre, paso, cierra, espera, pestana, recarga} = h;
  const PREP = String.raw`
  window.__ar24 = () => { const AR = "qa24-arroz"; S.alimentos = S.alimentos.filter(a=>a.id!==AR).concat([{id:AR, nombre:"Arroz QA24", cat:"Cereales", kcal:100, prot:10, carb:20, gras:1, fib:1, sod:1}]);
    S.precios = (S.precios||[]).filter(p=>p.alim!==AR).concat([{id:"qa24-p", alim:AR, tienda:"Jumbo", precio:500, cant:100, unidad:"g", tipo:"ref", fecha: hoyISO()}]); guardar("alimentos","precios"); COMPRA_MEMO = null; return AR; };
  window.__rec24 = (id, ing, extra) => { const rec = Object.assign({id, nombre:"Receta QA24 " + id, porciones:1, ing, pasos:["Cocer."], franja:["Almuerzo"]}, extra || {});
    S.recetas = S.recetas.filter(r=>r.id!==id).concat([rec]); guardar("recetas"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); return rec; };
  window.__c24 = rec => { const c = calculaReceta(rec, null); return {kcal: c.nut.kcal, prot: c.nut.prot, falta: (c.nut.falta||[]).slice().sort(), pesoInc: c.pesoIncompleto===true,
    total: c.monto ? c.monto.total : "sin", sub: c.monto ? c.monto.conocido : null, k100: c.kcal100, c100: c.costo100, inc: c.costoIncompleto}; };
  window.__captura24 = () => { window.__capt = []; try{ Object.defineProperty(navigator, "share", {value: undefined, configurable:true}); }catch(_){}
    Object.defineProperty(navigator, "clipboard", {value: {writeText: t => { window.__capt.push(String(t)); return Promise.resolve(); }}, configurable:true}); return true; };
  window.__comparte24 = async id => { TAB = "recetas"; RECETA_ABIERTA = id; render(); await new Promise(r=>setTimeout(r, 120)); const b = document.querySelector("#rec-compartir"); if(b) b.click();
    await new Promise(r=>setTimeout(r, 200)); RECETA_ABIERTA = null; try{ cierraModal(); }catch(e){} return {boton: !!b, texto: (window.__capt || []).slice(-1)[0] || null}; };
  // R24-05: el montaje de C5e/C5f (auditoría 12) con la tienda Jumbo activa
  window.__ctx24 = (jumbo) => { const AR = "qa24-a5"; __adulto(); S.prefs.franjas = ["Almuerzo"]; S.prefs.alergias = []; S.prefs.miembros = []; if(typeof sincronizaHogar==="function") sincronizaHogar();
    S.prefs.presupuesto = 200000; S.prefs.sinLimite = false; S.prefs.reserva = null; S.prefs.presMeses = {}; delete S.prefs.presOrigen; S.prefs.gastos = [];
    S.compras = {marcados:[], quitados:[], compromisos:[]}; S.plan = {};
    S.alimentos = S.alimentos.filter(x=>!/^qa24-/.test(x.id)).concat({id:AR, nombre:"Arroz QA24 cinco", cat:"Cereales", kcal:360, prot:7, carb:78, gras:1, gramosPorUnidad:null});
    S.precios = S.precios.filter(p=>!/^qa24-/.test(p.alim)).concat({id:"qa24-p5", alim:AR, tienda:"Jumbo", tipo:"pag", precio:2000, cant:0.1, unidad:"kg", fecha:hoyISO()});
    S.recetas = S.recetas.filter(r=>!/^qa24-/.test(r.id)).concat({id:"qa24-r5", nombre:"Arroz QA24 cinco", porciones:1, ing:[{alim:AR, g:100}], pasos:["Cocer."], franja:["Almuerzo"]});
    S.despensa = []; S.tiendas = (S.tiendas && S.tiendas.length ? S.tiendas : TIENDAS_BASE).map(t=>Object.assign({}, t, t.nombre==="Jumbo" ? {ok: jumbo!==false} : {}));
    guardar("perfil","prefs","alimentos","precios","recetas","compras","despensa","plan","tiendas"); COMPRA_MEMO = null; return true; };
  window.__todo24 = () => JSON.stringify(["plan","recetas","precios","alimentos","despensa","compras"].map(k=>[k, S[k]]));
  // «antes de procesar el aviso»: esta pestaña se traga los eventos de almacenamiento (se registra antes que los de la app)
  // R24-NEW-08: el oyente que se traga los avisos se registra ANTES que los de la app (script de inicio, sordo()), porque en Chromium
  // un oyente de captura agregado después NO corre antes que los de la app en la ventana (la 5.ª corrida lo mostró: el aviso llegaba)
  window.__sordo24 = () => { window.__sordoOn24 = true; window.__oidos24 = 0; return true; };
  window.__oye24 = () => { window.__sordoOn24 = false; return true; };
  `;
  const prep = p => p.evaluate(P=>(0,eval)(P), PREP);
  const sordo = () => { window.__sordoOn24 = false; window.__oidos24 = 0; addEventListener("storage", e=>{ if(window.__sordoOn24){ window.__oidos24++; e.stopImmediatePropagation(); } }, true); };
  // A con el oyente «sordo» registrado antes que la app (se recarga A; B nace con él)
  const abreAB = async (nav, base) => { const A = await abre(nav, base); await A.ctx.addInitScript(sordo); await recarga(A.pag); const B = await pestana(A.ctx, base); await prep(A.pag); await prep(B); return {A, B}; };
  const corre = (pag, fn) => pag.evaluate(async ([P, f])=>{ (0,eval)(P); return await (0,eval)("(" + f + ")")(); }, [PREP, String(fn)]);
  const TODAS = ["carb","fib","gras","kcal","prot","sod"], igual = (a, b) => JSON.stringify(a)===JSON.stringify(b);
  return {
  async "AUD13F-R24"(nav, base){
    const cs = [];
    // ───────── R24-AUD-05 · tienda cambiada en otra pestaña con la ventana abierta (clic real en las dos) ─────────
    const tienda = async (nombre, cambio, sordo) => paso(cs, nombre, async ()=>{ const {A, B} = await abreAB(nav, base); try{
        await A.pag.evaluate(async c=>{ await new Promise(ok=>cargaCatalogo(()=>ok())); __ctx24(c!=="enciende"); return true; }, cambio); await espera(600); await B.evaluate(()=>{ ir("perfil"); render(); return true; }); await espera(300);
        await A.pag.evaluate(()=>{ ir("semana"); modalMenuBarato(); return true; }); try{ await A.pag.waitForSelector("#mb-semana", {timeout: 30000}); }
        catch(e){ return {ok: false, det: {montaje: "la ventana no mostró «Pasar este menú a mi semana»", modal: await A.pag.evaluate(()=>((document.querySelector("#modal")||{}).textContent || "sin modal").slice(0, 600) + " | seguro=" + metas().seguro + " hogar=" + JSON.stringify(restriccionesHogar()) + " menu=" + JSON.stringify(MENU_BASE.slice(0,4).map(it=>[it.nombre, restriccionMenu(it)])))}}; }
        if(sordo) await A.pag.evaluate(()=>__sordo24());
        const f0 = await A.pag.evaluate(()=>__todo24());
        if(cambio==="apaga" || cambio==="enciende"){ await B.evaluate(()=>{ render(); return true; }); await B.click('[data-tienda="Jumbo"]'); }
        else if(cambio==="oferta") await B.evaluate(()=>{ S.precios = S.precios.filter(p=>p.id!=="qa24-p5"); guardar("precios"); return true; });
        await espera(900);
        const enB = await B.evaluate(()=>(S.tiendas.find(t=>t.nombre==="Jumbo")||{}).ok), vioA = await A.pag.evaluate(()=>(S.tiendas.find(t=>t.nombre==="Jumbo")||{}).ok);
        await A.pag.click("#mb-semana"); await espera(600);
        const r = await A.pag.evaluate(f=>({msg: ((document.querySelector("#mb-sem-res")||{}).textContent || "").slice(0, 200), igual: __todo24()===f, abierta: !!document.querySelector("#mb-semana"),
          n: Object.values(S.plan).filter(s=>s && s.rec && (receta(s.rec)||{}).origen==="menu-barato").length}), f0);
        await A.pag.evaluate(()=>__oye24());
        // «no cambia nada»: con la tienda, lo de A queda IGUAL a como estaba (las tiendas no están en __todo24); con la oferta, B sí
        // cambió los precios, así que lo de A debe quedar igual a lo que B dejó (R24-NEW-07: la 3.ª corrida comparaba con lo de antes)
        // (R24-NEW-07b: la 6.ª corrida comparaba la MEMORIA de A con la de B, pero B completa «compras» en memoria con valores por
        // omisión —tienda "", aDespensa {}— sin guardarlos; se compara lo de A con lo GUARDADO, que es lo que comparten las pestañas)
        r.difAB = await A.pag.evaluate(()=>["plan","recetas","precios","alimentos","despensa","compras"].filter(k=>JSON.stringify(S[k])!==ALM.raw(k))); r.igualB = r.difAB.length===0;
        // y la tienda de A, tras tocar el botón, es la de B (la absorbió al revalidar; en el candidato quedaba la vieja)
        r.tiendaA = await A.pag.evaluate(()=>(S.tiendas.find(t=>t.nombre==="Jumbo")||{}).ok);
        const ok = cambio==="nada" ? r.n > 0 && r.abierta===false : /cambiaron tus pagos, compras, despensa/.test(r.msg) && r.n===0 && r.igualB===true && r.tiendaA===enB && (cambio==="oferta" || r.igual===true);
        return {ok, det: {cambio, sordo, enB, vioA_antes_del_clic: vioA, r}}; }
      finally{ await cierra(A); } });
    await tienda("AUD13.D5a (R24-AUD-05, ANTES del aviso) A abre «Menú de menor costo» con Jumbo activa y no procesa aún el aviso del almacenamiento; B desactiva Jumbo con un clic real en «Dónde compras»; A toca «Pasar este menú a mi semana». Esperado: no se aplica (cambiaron los datos) y no cambia nada", "apaga", true);
    await tienda("AUD13.D5b (R24-AUD-05, DESPUÉS del aviso) lo mismo, con A procesando el aviso normalmente. Esperado: no se aplica y no cambia nada", "apaga", false);
    await tienda("AUD13.D5c (R24-AUD-05, tienda ACTIVADA) Jumbo estaba apagada y B la activa con un clic real, antes del aviso en A. Esperado: no se aplica y no cambia nada", "enciende", true);
    await tienda("AUD13.D5d (R24-AUD-05, oferta retirada) B quita el precio de Jumbo del arroz, antes del aviso en A. Esperado: no se aplica y no cambia nada", "oferta", true);
    await tienda("AUD13.D5e (control) sin ningún cambio en B (A sin procesar avisos): el mismo botón aplica el menú", "nada", true);
    // solo cambia la tienda (B la guarda SIN dibujar nada, para que ningún otro dato cambie): la revalidación de A debe verla
    await paso(cs, "AUD13.D5f (R24-AUD-05, solo la tienda) A calcula el contexto con Jumbo activa y no procesa avisos; B desactiva Jumbo y la guarda (sin dibujar: no cambia otro dato); revalidaContexto en A: no válido (motivo «datos») y A queda con Jumbo desactivada. Lo mismo al activarla. Control: B guarda las tiendas SIN cambiarlas: válido",
      async ()=>{ const {A, B} = await abreAB(nav, base); try{ const o = {};
        for(const [k, antes, despues] of [["apaga", true, false], ["enciende", false, true], ["igual", true, true]]){
          await A.pag.evaluate(a=>{ __oye24(); __ctx24(a); return true; }, antes); await espera(700);
          await A.pag.evaluate(()=>{ __sordo24(); window.__c0 = contextoDecision(); return true; });
          await B.evaluate(d=>{ S.tiendas.find(t=>t.nombre==="Jumbo").ok = d; guardar("tiendas"); return true; }, despues); await espera(700);
          o[k] = await A.pag.evaluate(()=>{ const previo = (S.tiendas.find(t=>t.nombre==="Jumbo")||{}).ok, oidos = window.__oidos24 || 0; const v = revalidaContexto(window.__c0); __oye24();
            return {previoA: previo, avisosTragados: oidos, ok: v.ok, motivo: v.motivo || null, jumboA: (S.tiendas.find(t=>t.nombre==="Jumbo")||{}).ok}; }); }
        return {ok: o.apaga.previoA===true && o.enciende.previoA===false && o.apaga.ok===false && o.apaga.motivo==="datos" && o.apaga.jumboA===false && o.enciende.ok===false && o.enciende.motivo==="datos" && o.enciende.jumboA===true && o.igual.ok===true, det: o}; }
      finally{ await cierra(A); } });
    // ───────── R24-AUD-09 y R24-AUD-10 ─────────
    const E = await abre(nav, base); const {pag} = E;
    const caso = async (nombre, fn, f) => paso(cs, nombre, async ()=>{ const r = await corre(pag, fn); return {ok: !!f(r), det: r}; });
    try{
    await caso("AUD13.D9a (R24-AUD-09, montaje del auditor) arroz 100 g + «noexiste» 100 g: todas las dimensiones incompletas con subtotal ≥ 100 kcal y ≥ 10 g; peso incompleto; costo exacto null (subtotal $500); kcal y costo cada 100 g desconocidos. Control: solo arroz 100 g = exacto (100 kcal, 10 g, $500, nada falta)",
      `()=>{ __adulto(); S.prefs.alergias = []; S.prefs.miembros = []; if(typeof sincronizaHogar==="function") sincronizaHogar(); const AR = __ar24();
        const r = __rec24("qa24-d9", [{alim:AR, g:100}, {alim:"noexiste", g:100}]), k = __rec24("qa24-d9k", [{alim:AR, g:100}]);
        return {r: __c24(r), k: __c24(k), entra: puedeEntrarAlPlan("qa24-d9")}; }`,
      r=>igual(r.r.falta, TODAS) && r.r.kcal >= 100 && r.r.prot >= 10 && r.r.pesoInc===true && r.r.total===null && r.r.sub===500 && r.r.k100===null && r.r.c100===null && r.r.inc===true
        && r.k.falta.length===0 && r.k.kcal===100 && r.k.prot===10 && r.k.total===500 && r.k.pesoInc===false);
    await caso("AUD13.D9b (R24-AUD-09, con alergia) el hogar tiene alergia a la leche: la receta con el ingrediente eliminado NO queda confirmada (no entra al plan, estado desconocido); control: solo arroz entra",
      `()=>{ __adulto(); S.prefs.alergias = ["leche"]; S.prefs.miembros = []; if(typeof sincronizaHogar==="function") sincronizaHogar(); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); const AR = __ar24();
        __rec24("qa24-d9", [{alim:AR, g:100}, {alim:"noexiste", g:100}]); __rec24("qa24-d9k", [{alim:AR, g:100}]);
        const c = compatibilidad(receta("qa24-d9")); const o = {estado: c.estado, entra: puedeEntrarAlPlan("qa24-d9").ok, control: puedeEntrarAlPlan("qa24-d9k").ok};
        S.prefs.alergias = []; guardar("prefs"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); return o; }`,
      r=>r.estado==="desconocido" && r.entra===false && r.control===true);
    await caso("AUD13.D9c (R24-AUD-09, rutas) receta guardada y recargada de lo guardado; importada en un respaldo (los datos del respaldo leídos como al importar); en el plan (totales del día con falta); en el diario por gramos del plato (porciones sin dato, nutrientes sin dato, costo sin dato, no 0) y un alimento eliminado anotado (no vale 0 kcal)",
      `async ()=>{ __adulto(); S.prefs.alergias = []; S.prefs.miembros = []; if(typeof sincronizaHogar==="function") sincronizaHogar(); const AR = __ar24();
        __rec24("qa24-d9", [{alim:AR, g:100}, {alim:"noexiste", g:100}]); guardaPendienteYa && guardaPendienteYa();
        const guardada = (ALM.get("recetas")||[]).find(x=>x.id==="qa24-d9"), g = guardada ? __c24(guardada) : null;
        const resp = JSON.parse(JSON.stringify({version:"0.1", datos:{recetas: [guardada]}})), imp = resp.datos.recetas[0], gi = __c24(imp);
        S.plan = {"0|Almuerzo": {rec:"qa24-d9", porciones:1}}; guardar("plan"); const td = typeof totalesDia==="function" ? totalesDia(0) : null;
        const tdFalta = td ? ((td.nut || td).falta || []).slice().sort() : null;
        const diaG = {tipo:"rec", id:"qa24-d9", unidad:"g", cant:200}, diaAl = {tipo:"alim", id:"noexiste", unidad:"g", cant:100};
        const o = {g, gi, tdFalta, porc: porcionesItem(diaG), nutG: nutItem(diaG), costoG: costoItemInfo(diaG), nutAl: nutItem(diaAl), txtCant: textoCant(diaG)};
        S.plan = {}; guardar("plan"); return o; }`,
      r=>[r.g, r.gi].every(x=>x && igual(x.falta, TODAS) && x.total===null && x.pesoInc===true) && Array.isArray(r.tdFalta) && r.tdFalta.length > 0
        && r.porc===null && igual(r.nutG.falta.slice().sort(), TODAS) && r.costoG.costo===null && r.costoG.incompleto===true && igual(r.nutAl.falta.slice().sort(), TODAS) && /sin dato/.test(r.txtCant));
    await caso("AUD13.D10a (R24-AUD-10, botón real «Compartir receta») 1) arroz 100 g + un alimento SIN proteína conocida (kcal 50, prot null): «≥ 10 g de proteína» o «proteína sin dato», nunca «0 g»; 2) solo un alimento sin proteína: «proteína sin dato»; 3) con ingrediente eliminado: se nombra y las calorías son «≥»; 4) porciones −2: «porciones sin dato», no «1 porción» ni «-2 porción(es)»; control: arroz 100 g = «100 kcal y 10 g de proteína por porción»",
      `async ()=>{ __adulto(); S.prefs.alergias = []; S.prefs.miembros = []; if(typeof sincronizaHogar==="function") sincronizaHogar(); const AR = __ar24();
        S.alimentos = S.alimentos.filter(a=>a.id!=="qa24-sp").concat([{id:"qa24-sp", nombre:"Caldo QA24", cat:"Otros", kcal:50, prot:null, carb:null, gras:null}]); guardar("alimentos");
        __rec24("qa24-t1", [{alim:AR, g:100}, {alim:"qa24-sp", g:100}]); __rec24("qa24-t2", [{alim:"qa24-sp", g:100}]); __rec24("qa24-t3", [{alim:AR, g:100}, {alim:"noexiste", g:100}]);
        __rec24("qa24-t4", [{alim:AR, g:100}], {porciones: -2}); __rec24("qa24-tk", [{alim:AR, g:100}]); __captura24();
        const o = {}; for(const id of ["qa24-t1","qa24-t2","qa24-t3","qa24-t4","qa24-tk"]){ const x = await __comparte24(id); o[id] = {boton: x.boton, linea: x.texto ? x.texto.split("\\n").slice(0, 6).join(" ⏎ ") : null}; }
        return o; }`,
      r=>Object.values(r).every(x=>x.boton && x.linea) && Object.values(r).every(x=>!/(^|[^≥\d,] ?)0 g de proteína/.test(x.linea))
        && /(≥ 10 g de proteína|proteína sin dato)/.test(r["qa24-t1"].linea) && /proteína sin dato/.test(r["qa24-t2"].linea)
        && /ingrediente eliminado/.test(r["qa24-t3"].linea) && /≥ 100 kcal/.test(r["qa24-t3"].linea)
        && /porciones sin dato/.test(r["qa24-t4"].linea) && !/(^| )1 porción|-2 porción/.test(r["qa24-t4"].linea)
        && /100 kcal y 10 g de proteína por porción/.test(r["qa24-tk"].linea) && !/≥/.test(r["qa24-tk"].linea.split(" ⏎ ")[1]));
    } finally {
      await corre(pag, `()=>{ S.recetas = S.recetas.filter(r=>!/^qa24-/.test(r.id)); S.alimentos = S.alimentos.filter(a=>!/^qa24-/.test(a.id)); S.precios = S.precios.filter(p=>!/^qa24-/.test(p.alim)); S.plan = {}; guardar("recetas","alimentos","precios","plan"); return true; }`).catch(()=>{});
      await cierra(E); }
    return {checks: cs}; }
  };
};
