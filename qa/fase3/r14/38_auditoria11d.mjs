// AUDITORÍA 11 · BLOQUE D (R22-AUD-04 a 08, P1). Datos SINTÉTICOS. Lo esperado sale de la REGLA del propietario, escrito a mano ANTES
// de ejecutar (no se calcula con el código probado):
//  · R22-04: en Explorar un precio que no se conoce NO es $0: un ingrediente que no está en el catálogo cuenta como «sin precio»; con
//    todo conocido «$500 /porción»; con uno que falta «≥ $500 /porción» y el total no se usa como total (ordenar por precio no lo pone
//    primero); con nada conocido «precio desconocido». Igual en la tarjeta, la ficha y el orden «más baratas».
//  · R22-05: «sin límite» SOLO si la persona lo eligió. Presupuesto sin configurar (o un mes que falta) es «sin configurar», nunca «sin
//    límite» ni $0, aunque el resumen guardado diga otra cosa (copia anterior o de antes de cambiar el presupuesto). 0 es un máximo real.
//  · R22-06: si el recálculo de la tarjeta falla, se dice «no se pudieron recalcular», no se muestra ningún monto actual y lo guardado
//    solo como historial con su fecha (con «≥» si entonces faltaban precios).
//  · R22-07: un total de nutrientes parcial lleva «≥» (o «sin dato») POR DIMENSIÓN, en pantalla y en el texto exportado; un 0 real no
//    es «sin dato»; un perfil protegido no tiene metas ni porcentajes.
//  · R22-11: la memoria de Explorar nunca muestra lo calculado con un recetario que cambió (cambiar una receta en el lugar no se puede o
//    no queda viejo; reemplazar el recetario la invalida en el acto) y guardar otras cosas no obliga a recalcular las 1.560 recetas.
//  · R22-08: una ventana abierta (menú más barato / por tienda) que se calculó con un dinero, stock, precio o día que ya cambió NO se
//    aplica como factible y el rechazo no cambia nada (ni plan, ni recetas, ni precios, ni alimentos).
export default h => {
  const {abre, paso, cierra, espera, pestana} = h;
  const PREP = String.raw`
  window.__txt22 = h => { const d = document.createElement("div"); d.innerHTML = h; return d.textContent.replace(/\s+/g, " ").trim(); };
  window.__cat22 = async () => { await new Promise(ok=>cargaCatalogo(()=>ok())); if(REC_ESTADO!=="listo"){ await new Promise(ok=>{ cargaRecetario(); const t = setInterval(()=>{ if(REC_ESTADO==="listo"||REC_ESTADO==="error"){ clearInterval(t); ok(); } }, 50); }); }
    return (CATALOGO||[]).find(c=>/^arroz/i.test(sinTildes(c.n))); };
  // R22-05/06: un plan de una comida con arroz ($500) y, si se pide, zanahoria SIN precio
  window.__plan22 = o => { const AR = "qa22-ar5", ZA = "qa22-za5"; __adulto(); S.prefs.franjas = ["Almuerzo"]; S.prefs.alergias = []; S.prefs.miembros = []; if(typeof sincronizaHogar==="function") sincronizaHogar(); S.prefs.bienvenida = {hecho:true};
    S.prefs.presupuesto = o.pres; S.prefs.sinLimite = !!o.sinLimite; S.prefs.presMeses = o.presMeses || {}; if(o.presOrigen) S.prefs.presOrigen = o.presOrigen; else delete S.prefs.presOrigen; S.prefs.reserva = o.reserva==null ? null : o.reserva;
    S.prefs.gastos = []; S.compras = {marcados:[], quitados:[], compromisos:[]};
    S.alimentos = S.alimentos.filter(x=>x.id!==AR && x.id!==ZA).concat({id:AR, nombre:"Arroz QA22", cat:"Cereales", kcal:360, prot:7, carb:78, gras:1}, {id:ZA, nombre:"Zanahoria QA22", cat:"Verduras", kcal:41, prot:1, carb:10, gras:0.2});
    S.precios = S.precios.filter(p=>p.alim!==AR && p.alim!==ZA).concat({id:"qa22-p5", alim:AR, tienda:"Jumbo", tipo:"pag", precio:500, cant:0.1, unidad:"kg", fecha:hoyISO()});
    S.recetas = S.recetas.filter(r=>r.id!=="qa22-r5").concat({id:"qa22-r5", nombre:"Arroz QA22 cinco", porciones:1, ing:[{alim:AR, g:100}].concat(o.zana ? [{alim:ZA, g:50}] : []), pasos:["Cocer."], franja:["Almuerzo"]});
    S.plan = {"0|Almuerzo": {rec:"qa22-r5", porciones:1, auto:true}}; S.despensa = [];
    guardar("perfil","prefs","alimentos","precios","recetas","plan","compras","despensa"); COMPRA_MEMO = null; revalidaPlan("qa22"); return S.prefs.ultimoPlan; };
  window.__sinLim22 = t => /sin l[ií]mite/i.test(String(t).replace(/ni como «sin l[ií]mite»/ig, ""));
  // R22-07: arroz 100 g (1.000 kcal / 80 g prot / $500) y zanahoria 100 g con lo que se pida
  window.__nut22 = (za, etapa) => { const A = "qa22-ar7", Z = "qa22-za7"; __adulto(); if(etapa) S.perfil.etapa = etapa; S.prefs.franjas = ["Almuerzo"]; S.prefs.alergias = []; S.prefs.miembros = []; if(typeof sincronizaHogar==="function") sincronizaHogar(); S.prefs.presupuesto = 40000; S.prefs.sinLimite = false;
    S.alimentos = S.alimentos.filter(x=>x.id!==A && x.id!==Z).concat({id:A, nombre:"Arroz QA22", cat:"Cereales", kcal:1000, prot:80, carb:10, gras:1}, Object.assign({id:Z, nombre:"Zanahoria QA22", cat:"Verduras", carb:10, gras:0.2}, za));
    S.precios = S.precios.filter(p=>p.alim!==A).concat({id:"qa22-p7", alim:A, tienda:"Jumbo", tipo:"pag", precio:500, cant:0.1, unidad:"kg", fecha:hoyISO()});
    S.recetas = S.recetas.filter(r=>r.id!=="qa22-r7").concat({id:"qa22-r7", nombre:"Arroz con zanahoria QA22", porciones:1, ing:[{alim:A, g:100}, {alim:Z, g:100}], pasos:["Cocer."], franja:["Almuerzo"]});
    S.plan = {"0|Almuerzo": {rec:"qa22-r7", porciones:1}}; S.despensa = []; guardar("perfil","prefs","alimentos","precios","recetas","plan","despensa"); COMPRA_MEMO = null;
    const sem = DIAS.map((_,d)=>diaDS(d)), t = textoDiarioSemanal(sem[0], sem, metas(), null).split("\n");
    DS_DIA = 0; modalDiarioSemanal(); const md = (document.querySelector("#modal")||{}).textContent || ""; cierraModal();
    return {comida: t.find(l=>/proteína · /.test(l) && /^\s/.test(l)) || null, total: t.find(l=>/^Total del día/.test(l)) || null, lunes: t.find(l=>/^Lunes:/.test(l)) || null,
      nota: t.some(l=>/^≥ = falta el dato/.test(l)), modal: md.replace(/\s+/g, " "), seguro: !!metas().seguro}; };
  // R22-08: el montaje del auditor (límite 40.000, una compra de 5.000, una ventana abierta)
  window.__ctx22 = () => { const AR = "qa22-ar8"; __adulto(); S.prefs.franjas = ["Almuerzo"]; S.prefs.presupuesto = 40000; S.prefs.sinLimite = false; S.prefs.reserva = null; S.prefs.gastos = []; S.prefs.presMeses = {}; delete S.prefs.presOrigen;
    S.compras = {marcados:[], quitados:[], compromisos:[]}; S.alimentos = S.alimentos.filter(x=>x.id!==AR).concat({id:AR, nombre:"Arroz QA22", cat:"Cereales", kcal:360, prot:7, carb:78, gras:1});
    S.precios = S.precios.filter(p=>p.alim!==AR).concat({id:"qa22-p8", alim:AR, tienda:"Jumbo", tipo:"pag", precio:5000, cant:1, unidad:"kg", fecha:hoyISO()});
    S.despensa = [{id:"qa22-L8", nombre:"Arroz QA22 lote", alim:AR, cantidad:500, unidad:"g", fecha:hoyISO(), compra:hoyISO(), verificado:true, lugar:"despensa", vence: hoyISO()}];
    guardar("perfil","prefs","alimentos","precios","compras","despensa"); COMPRA_MEMO = null; return true; };
  // la puerta real del menú barato: primero revalida; con «lineas: []» una versión que no revalida llega a escribir (o falla después)
  window.__aplica22 = c => { const v = revalidaContexto(c); let pm; try{ const x = pasaMenuASemana({contexto: c, lineas: []}); pm = {ok: x.ok, motivo: x.motivo || null}; }catch(e){ pm = {error: e.name}; } return {v: {ok: v.ok, motivo: v.motivo || null}, pm}; };
  window.__foto22 = () => JSON.stringify([S.plan, S.recetas.map(r=>r.id), S.precios.length, S.alimentos.length, S.prefs.ultimoPlan ? S.prefs.ultimoPlan.fecha : null]);
  `;
  const corre = (pag, fn) => pag.evaluate(async ([P, f])=>{ (0,eval)(P); return await (0,eval)("(" + f + ")")(); }, [PREP, String(fn)]);
  return {
  async "AUD11D-R22"(nav, base){
    const E = await abre(nav, base); const {pag} = E; const cs = [];
    const caso = async (nombre, fn, f) => paso(cs, nombre, async ()=>{ const r = await corre(pag, fn); return {ok: !!f(r), det: r}; });
    try{
    // ───────── R22-AUD-04 · Explorar ─────────
    await caso("AUD11.D4a (R22-AUD-04) Explorar con una tabla de precios donde el arroz cuesta $5/g: receta con un ingrediente que NO está en el catálogo → no «$0» («precio desconocido», costo null); arroz 100 g → «$500 /porción»; arroz + desconocido → «≥ $500 /porción» con total null; dos desconocidos → «precio desconocido»; igual en la tarjeta y en la ficha",
      `async ()=>{ const ar = await __cat22(); const PA0 = PA, PAE0 = PA_ESTADO, SWE0 = SW_ESTADO, SW0 = SW, R0 = RECETARIO, b0 = [EXP_BUSCA, EXP_MOM, EXP_RAPIDA, EXP_COMPAT, EXP_ORDEN];
        const pon = x => typeof ponRecetario==="function" ? ponRecetario(x) : (RECETARIO = x);   // reemplazo entero (R22-AUD-11)
        const rs = [["qa22-e1", [{ref:"fdc:9999999999", g:100}]], ["qa22-e2", [{ref: ar.i, g:100}]], ["qa22-e3", [{ref: ar.i, g:100}, {ref:"fdc:9999999999", g:100}]], ["qa22-e4", [{ref:"fdc:9999999999", g:100}, {ref:"fdc:9999999998", g:50}]]]
          .map(([id, ing])=>({id, nombre:"QA22EXP " + id.slice(-1), momento:"Almuerzo", porciones:1, ing, pasos:["Servir."]}));
        try{ PA = {p: {[ar.i]: [5, null]}}; PA_ESTADO = "listo"; SW_ESTADO = "listo"; SW = null; pon(Object.assign({}, R0, {recetas: R0.recetas.concat(rs)}));
          EXP_BUSCA = "QA22EXP"; EXP_MOM = ""; EXP_RAPIDA = false; EXP_COMPAT = false; EXP_ORDEN = "barata"; const lista = listaExplorar().lista;
          const o = {orden: lista.map(z=>z.r.id)};
          rs.forEach(r=>{ const f = lista.find(z=>z.r.id===r.id), d = document.createElement("div"); d.innerHTML = tarjetaExp(f);
            FICHA_REC = r.id; FICHA_POR = null; const fi = __txt22(vistaFichaRecetario()); FICHA_REC = null;
            o[r.id.slice(-2)] = {costo: f.x.costo, texto: textoCostoExp(f.x), tarjeta: d.textContent.replace(/\\s+/g, " ").slice(0, 160), ficha$0: /\\$\\s?0\\b/.test(fi), fichaTxt: (fi.match(/(≥ )?\\$[\\d.]+ \\/porción|precio desconocido/) || [null])[0]}; });
          return o; }
        finally { pon(R0); PA = PA0; PA_ESTADO = PAE0; SW_ESTADO = SWE0; SW = SW0; [EXP_BUSCA, EXP_MOM, EXP_RAPIDA, EXP_COMPAT, EXP_ORDEN] = b0; } }`,
      r=>{ const sin0 = x => !/\$\s?0\b/.test(x.texto) && !/\$\s?0 \/porción/.test(x.tarjeta) && !x.ficha$0;
        return r.e1.costo===null && r.e1.texto==="precio desconocido" && sin0(r.e1) && r.e1.fichaTxt==="precio desconocido"
          && r.e2.costo===500 && r.e2.texto==="$500 /porción" && r.e2.fichaTxt==="$500 /porción"
          && r.e3.costo===null && r.e3.texto==="≥ $500 /porción" && r.e3.fichaTxt==="≥ $500 /porción"
          && r.e4.costo===null && r.e4.texto==="precio desconocido" && sin0(r.e4)
          && r.orden[0]==="qa22-e2" && r.orden.length===4; });
    // auditoría 12 (R23-AUD-11): D4a no probaba una cantidad ilegible ni un ingrediente de la lista «no se cobra» (sal) sin precio. Se
    // refuerza SIN cambiar D4a: D4a2 usa el MISMO montaje (arroz real a $5/g, SW sin datos) y lo esperado se escribe a mano.
    await caso("AUD11.D4a2 (R23-AUD-11, refuerzo de D4a) con el montaje de D4a: arroz con cantidad «mal» → «precio desconocido» y costo null (no «$0»); arroz 100 g + Sal REAL del catálogo 1 g sin precio → «≥ $500 /porción» y total null; control: arroz 100 g + arroz 2 g → «$510 /porción» exacto (2 g con precio sí suman)",
      `async ()=>{ const ar = await __cat22(); const sal = (CATALOGO||[]).find(c=>/^sal\\b/.test(sinTildes(c.n))); const PA0 = PA, PAE0 = PA_ESTADO, SWE0 = SW_ESTADO, SW0 = SW, R0 = RECETARIO, b0 = [EXP_BUSCA, EXP_MOM, EXP_RAPIDA, EXP_COMPAT, EXP_ORDEN];
        const pon = x => typeof ponRecetario==="function" ? ponRecetario(x) : (RECETARIO = x);
        const rs = [["qa22-e5", [{ref: ar.i, g:"mal"}]], ["qa22-e6", [{ref: ar.i, g:100}, {ref: sal ? sal.i : "fdc:sin-sal", g:1}]], ["qa22-e7", [{ref: ar.i, g:100}, {ref: ar.i, g:2}]]]
          .map(([id, ing])=>({id, nombre:"QA22EXP2 " + id.slice(-1), momento:"Almuerzo", porciones:1, ing, pasos:["Servir."]}));
        try{ PA = {p: {[ar.i]: [5, null]}}; PA_ESTADO = "listo"; SW_ESTADO = "listo"; SW = null; pon(Object.assign({}, R0, {recetas: R0.recetas.concat(rs)}));
          const o = {sal: sal ? sal.n : null}; rs.forEach(r=>{ const x = infoExpDirecto(r); o[r.id.slice(-2)] = {costo: x.costo, texto: textoCostoExp(x)}; }); return o; }
        finally { pon(R0); PA = PA0; PA_ESTADO = PAE0; SW_ESTADO = SWE0; SW = SW0; [EXP_BUSCA, EXP_MOM, EXP_RAPIDA, EXP_COMPAT, EXP_ORDEN] = b0; } }`,
      r=>!!r.sal && r.e5.costo===null && r.e5.texto==="precio desconocido" && r.e6.costo===null && r.e6.texto==="≥ $500 /porción" && r.e7.costo===510 && r.e7.texto==="$510 /porción");
    // ───────── R22-AUD-05 · máximo sin configurar ─────────
    await caso("AUD11.D5a (R22-AUD-05) presupuesto SIN configurar (vacío, sin «Sin límite»): la tarjeta de la semana no dice «sin límite» con el resumen guardado de ahora, con uno de una versión anterior (sin «maximo») ni con uno guardado cuando se había elegido «Sin límite»; dice «sin configurar». Semana, Inicio, Presupuesto e informe tampoco dicen «sin límite» (salvo la frase «no lo tomo… ni como «sin límite»»); la alternativa no queda aprobada",
      `()=>{ const u = __plan22({pres: null}); const t = x => __txt22(textoResumenPlan(x)), o = {ui: maxSemanaUI().estado};
        const ahora = t(u), viejo = (()=>{ const v = Object.assign({}, u); delete v.maximo; delete v.sinLimite; delete v.maxEstado; return t(v); })(), sl = t(Object.assign({}, u, {maximo: null, sinLimite: true, maxEstado: "sin_limite"}));
        o.tarjetas = [ahora, viejo, sl].map(x=>({sinLimite: __sinLim22(x), sinConfigurar: /sin configurar/i.test(x)}));
        o.vistas = {}; for(const [nm, f] of [["semana", ()=>vistaSemana()], ["inicio", ()=>vistaInicio()], ["presupuesto", ()=>vistaPresupuesto()], ["informe", ()=>vistaEstadisticas()]]){
          try{ const x = __txt22(f()); o.vistas[nm] = {sinLimite: __sinLim22(x), sinConfigurar: /sin configurar/i.test(x)}; }catch(e){ o.vistas[nm] = {error: String(e.message).slice(0, 80)}; } }
        try{ const e = estadoAlternativa(S.prefs.ultimoPlan, 500, 0, S.plan); o.alt = {estado: e.estado, texto: __txt22(pastillaAlternativa(e))}; }catch(e){ o.alt = {error: String(e.message)}; }
        return o; }`,
      r=>r.ui==="sin_dato" && r.tarjetas.every(x=>!x.sinLimite && x.sinConfigurar) && Object.values(r.vistas).every(v=>!v.error && !v.sinLimite && v.sinConfigurar)
        && r.alt && !r.alt.error && r.alt.estado!=="dentro" && !/sin l[ií]mite/i.test(r.alt.texto));
    await caso("AUD11.D5b (R22-AUD-05, controles) «Sin límite» ELEGIDO → la tarjeta dice «sin límite»; máximo $0 → no «sin límite» ni «sin configurar» (es $0); máximo real $40.000 → «máximo $40.000»; el resumen se armó con $40.000 y ahora el máximo es $30.000 → «máximo actual $30.000» (no el guardado); un mes que falta en el presupuesto mensual → «sin configurar»",
      `()=>{ const t = x => __txt22(textoResumenPlan(x)), o = {};
        { const u = __plan22({pres: null, sinLimite: true}); const x = t(u); o.sl = {ui: maxSemanaUI().estado, sinLimite: __sinLim22(x)}; }
        { const u = __plan22({pres: 0}); const x = t(u); o.cero = {ui: maxSemanaUI().estado, sinLimite: __sinLim22(x), sinConfigurar: /sin configurar/i.test(x), cero: /\\$0\\b/.test(x)}; }
        { const u = __plan22({pres: 40000}); const x = t(u); o.real = {ui: maxSemanaUI().estado, max: /máximo \\$40\\.000/.test(x), sinLimite: __sinLim22(x)};
          S.prefs.presupuesto = 30000; guardar("prefs"); const y = t(S.prefs.ultimoPlan); o.cambio = {max30: /máximo actual \\$30\\.000/.test(y), max40: /máximo \\$40\\.000/.test(y)}; }
        { const l = lunesISO(FECHA); const u = __plan22({pres: 40000, presMeses: {}, presOrigen: {tipo:"meses", monto:40000, lunes: l}}); const x = t(u); o.mes = {ui: maxSemanaUI().estado, sinLimite: __sinLim22(x), sinConfigurar: /sin configurar/i.test(x)}; }
        return o; }`,
      r=>r.sl.ui==="sin_limite" && r.sl.sinLimite && r.cero.ui==="cero" && !r.cero.sinLimite && !r.cero.sinConfigurar && r.cero.cero && r.real.ui==="monto" && r.real.max && !r.real.sinLimite
        && r.cambio.max30 && !r.cambio.max40 && r.mes.ui==="sin_dato" && !r.mes.sinLimite && r.mes.sinConfigurar);
    // ───────── R22-AUD-06 · recálculo que falla ─────────
    await caso("AUD11.D6a (R22-AUD-06) si recalcular las cifras de la tarjeta lanza un error: «no se pudieron recalcular», ningún «Esta semana: $…» ni «Pagas hoy», y lo guardado solo como «Historial» con su fecha; si al guardarlo faltaba un precio (zanahoria sin precio, revalidado), el historial dice «≥» (mata M54); sin error, la tarjeta normal",
      `()=>{ const o = {}; const t = x => __txt22(textoResumenPlan(x));
        for(const [nm, zana] of [["completo", false], ["faltaPrecio", true]]){ const u = __plan22({pres: 40000, zana}); const f0 = sinPrecioPlan; let x;
          try{ sinPrecioPlan = () => { throw new Error("fallo inyectado QA22"); }; x = t(u); } finally { sinPrecioPlan = f0; }
          o[nm] = {noRecalc: /no se pudieron recalcular/i.test(x), estaSemana: /Esta semana: \\$/.test(x), pagasHoy: /Pagas hoy[^:]*: \\$/.test(x), historial: /Historial \\(lo último guardado, del [^)]+\\)/.test(x), geq: /la semana ≥ \\$/.test(x), guardadoSin: u.nSinPrecio, normal: (y=>({noRecalc: /no se pudieron recalcular/i.test(y), estaSemana: /Esta semana: (≥ )?\\$/.test(y)}))(t(u))}; }
        return o; }`,
      r=>["completo","faltaPrecio"].every(k=>r[k].noRecalc && !r[k].estaSemana && !r[k].pagasHoy && r[k].historial && !r[k].normal.noRecalc && r[k].normal.estaSemana)
        && r.faltaPrecio.guardadoSin > 0 && r.faltaPrecio.geq===true && r.completo.geq===false);
    // ───────── R22-AUD-07 · nutrientes parciales ─────────
    await caso("AUD11.D7a (R22-AUD-07) arroz (1.000 kcal, 80 g) + zanahoria sin kcal ni proteína: el texto exportado dice «≥ 80 g proteína · ≥ 1.000 kcal» en la comida, el total del día y el lunes, con la nota «≥ = falta el dato…»; la pantalla del Diario muestra «≥» en las kcal de la comida y el porcentaje como «≥ …%». Controles: datos completos sin «≥»; solo kcal o solo proteína desconocida, «≥» solo en esa; 0 real exacto",
      `()=>{ const o = {}; o.nulos = __nut22({kcal:null, prot:null}); o.completo = __nut22({kcal:41, prot:1}); o.kcalSi = __nut22({kcal:41, prot:null}); o.protSi = __nut22({kcal:null, prot:1}); o.cero = __nut22({kcal:0, prot:0}); return o; }`,
      r=>{ const g = (l, d) => new RegExp("≥ [\\d.]+ " + (d==="p" ? "g proteína" : "kcal")).test(l || "");
        const exP = l => /(^|[^≥] )[\d.]+ g proteína/.test(l || "") && !g(l, "p"), exK = l => !g(l, "k") && /[\d.]+ kcal/.test(l || "");
        return ["comida","total","lunes"].every(k=>g(r.nulos[k], "p") && g(r.nulos[k], "k")) && r.nulos.nota && /≥ [\d.]+ kcal/.test(r.nulos.modal) && /≥ \d+ % de la estimación/.test(r.nulos.modal)
          && ["comida","total","lunes"].every(k=>exP(r.completo[k]) && exK(r.completo[k])) && !r.completo.nota
          && ["comida","total","lunes"].every(k=>g(r.kcalSi[k], "p") && exK(r.kcalSi[k])) && ["comida","total","lunes"].every(k=>exP(r.protSi[k]) && g(r.protSi[k], "k"))
          && /80 g proteína · 1\.000 kcal/.test(r.cero.comida) && !r.cero.nota; });
    await caso("AUD11.D7b (R22-AUD-07) perfil PROTEGIDO (embarazo): ni el texto exportado ni la pantalla muestran metas («meta …», «de 94») ni porcentajes; los parciales siguen con «≥»",
      `()=>{ const x = __nut22({kcal:null, prot:null}, "embarazo"); __adulto(); guardar("perfil"); return x; }`,
      r=>r.seguro===true && !/meta \d/.test(r.total || "") && /sin meta automática/.test(r.total || "") && !/%/.test(r.modal) && !/ de \d+ /.test(r.modal.replace(/\d+ de \d+ recetas/g, "")) && /≥ 80 g proteína/.test(r.total || ""));
    // auditoría 12 (R23-AUD-11): D7a y D7b no miraban hidratos ni grasas en Explorar. D7c lo hace (sin cambiar D7a/D7b), a mano.
    await caso("AUD11.D7c (R23-AUD-11, refuerzo de D7a/D7b) Explorar: receta del recetario con arroz real 80 g + «Zanahoria QA22» del catálogo con kcal y proteína pero SIN hidratos ni grasas → en la ficha Hidratos y Grasas llevan «≥» (y su porcentaje también), Calorías y Proteína no; solo la zanahoria → Hidratos y Grasas «—» sin porcentaje; con perfil PROTEGIDO (embarazo) ningún «% del día»",
      `async ()=>{ const ar = await __cat22(); const C0 = CATALOGO, R0 = RECETARIO, b0 = [EXP_BUSCA, EXP_MOM, EXP_RAPIDA, EXP_COMPAT, EXP_ORDEN, FICHA_REC, FICHA_POR];
        const pon = x => typeof ponRecetario==="function" ? ponRecetario(x) : (RECETARIO = x), ponC = x => typeof ponCatalogo==="function" ? ponCatalogo(x) : (CATALOGO = x, CAT_ID = null);
        const zn = {i:"qa22-zn", n:"Zanahoria QA22", c:"Verduras", k:41, p:1, h:null, g:null};
        const rs = [{id:"qa22-d7c", nombre:"QA22D7C mezcla", momento:"Almuerzo", porciones:1, ing:[{ref: ar.i, g:80}, {ref:"qa22-zn", g:100}], pasos:["Servir."]}, {id:"qa22-d7z", nombre:"QA22D7C zanahoria", momento:"Almuerzo", porciones:1, ing:[{ref:"qa22-zn", g:100}], pasos:["Servir."]}];
        const fm = (id) => { FICHA_REC = id; FICHA_POR = null; const d = document.createElement("div"); d.innerHTML = vistaFichaRecetario(); FICHA_REC = null;
          const g = k => { const e = d.querySelector(".fm-" + k); return e ? {v: (e.querySelector(".fm-v")||{}).textContent || "", p: (e.querySelector(".fm-p")||{}).textContent || ""} : null; };
          return {kcal: g("kcal"), prot: g("prot"), carb: g("carb"), gras: g("gras"), pct: /% del día/.test(d.textContent)}; };
        try{ ponC(C0.concat(zn)); pon(Object.assign({}, R0, {recetas: R0.recetas.concat(rs)})); __adulto(); guardar("perfil");
          const o = {adulto: fm("qa22-d7c"), solo: fm("qa22-d7z")}; __adulto(); S.perfil.etapa = "embarazo"; guardar("perfil"); o.protegido = fm("qa22-d7c"); o.seguro = metas().seguro; return o; }
        finally { __adulto(); guardar("perfil"); ponC(C0); pon(R0); [EXP_BUSCA, EXP_MOM, EXP_RAPIDA, EXP_COMPAT, EXP_ORDEN, FICHA_REC, FICHA_POR] = b0; } }`,
      r=>{ const min = f => !!f && /^≥/.test(f.v) && (!/\d/.test(f.p) || /^≥/.test(f.p)), exacto = f => !!f && /^\d/.test(f.v), sin = f => !!f && !/\d/.test(f.v) && !/\d/.test(f.p);
        return min(r.adulto.carb) && min(r.adulto.gras) && exacto(r.adulto.kcal) && exacto(r.adulto.prot) && sin(r.solo.carb) && sin(r.solo.gras) && r.seguro===true && !r.protegido.pct; });
    // ───────── R22-AUD-08 · ventana abierta ─────────
    await caso("AUD11.D8a (R22-AUD-08, montaje del auditor en una pestaña) con la ventana abierta (contexto tomado) se agregan pagos 30.000 y compromisos 8.000 (límite 40.000): no se aplica (motivo «datos») y el rechazo no cambia nada; también si un precio pasa a desconocido o la despensa cambia; sin cambios, sí; los MISMOS precios rehechos con ids nuevos y en otro orden (precios online) no rechazan, y con un valor distinto sí",
      `()=>{ const o = {};
        __ctx22(); { const c0 = contextoDecision(); o.control = revalidaContexto(c0).ok; }
        __ctx22(); { const c0 = contextoDecision(); S.prefs.gastos = [{id:"qa22-g8", fecha: hoyISO(), monto: 30000, tienda:"Tienda QA22", nota:"pago QA22"}]; S.compras.compromisos = [{id:"qa22-c8", alim:"qa22-ar8", creado: Date.now(), g: 1000, monto: 8000}]; guardar("prefs","compras");
          const f0 = __foto22(), a = __aplica22(c0); o.pagos = {ok: a.v.ok, motivo: a.v.motivo, pm: a.pm, igual: __foto22()===f0}; }
        __ctx22(); { const c0 = contextoDecision(); S.precios = S.precios.filter(p=>p.alim!=="qa22-ar8"); guardar("precios"); const v = revalidaContexto(c0); o.precio = {ok: v.ok, motivo: v.motivo}; }
        __ctx22(); { const c0 = contextoDecision(); S.despensa[0].cantidad = 100; guardar("despensa"); const v = revalidaContexto(c0); o.stock = {ok: v.ok, motivo: v.motivo}; }
        // control (regresión MENU-R5 de esta ronda): los precios de referencia online se rehacen con ids NUEVOS y en otro orden (aplicaSuperWeb) con
        // los MISMOS valores → no es un cambio; el mismo rehecho con un valor distinto sí lo es
        __ctx22(); { const c0 = contextoDecision(); S.precios = S.precios.map(p=>Object.assign({}, p, {id: uid()})).reverse(); guardar("precios"); const v = revalidaContexto(c0); o.rehechos = {ok: v.ok, motivo: v.motivo || null}; }
        __ctx22(); { const c0 = contextoDecision(); S.precios = S.precios.map(p=>Object.assign({}, p, {id: uid()}, p.alim==="qa22-ar8" ? {precio: n(p.precio) + 1} : {})).reverse(); guardar("precios"); const v = revalidaContexto(c0); o.rehechoOtroValor = {ok: v.ok, motivo: v.motivo || null}; }
        return o; }`,
      r=>r.control===true && r.pagos.ok===false && r.pagos.motivo==="datos" && r.pagos.pm.ok===false && r.pagos.pm.motivo==="datos" && r.pagos.igual===true && r.precio.ok===false && r.stock.ok===false
        && r.rehechos.ok===true && r.rehechoOtroValor.ok===false && r.rehechoOtroValor.motivo==="datos");
    // auditoría 12 (R23-AUD-11): D8a cambiaba la cantidad del lote, no su VERIFICACIÓN ni la RESERVA de dinero. D8a2 lo hace (D8a igual).
    await caso("AUD11.D8a2 (R23-AUD-11, refuerzo de D8a) con la ventana abierta: el lote pasa a NO verificado → rechazo «datos»; se aparta una reserva de $5.000 del presupuesto → rechazo «presupuesto»; un compromiso nuevo de 500 g de ese arroz (aparta stock) → rechazo; el rechazo no cambia nada. Control: sin cambios, sí",
      `()=>{ const o = {};
        __ctx22(); { const c0 = contextoDecision(); o.control = revalidaContexto(c0).ok; }
        __ctx22(); { const c0 = contextoDecision(); S.despensa[0].verificado = false; guardar("despensa"); const f0 = __foto22(), a = __aplica22(c0); o.verif = {ok: a.v.ok, motivo: a.v.motivo, pm: a.pm.ok, igual: __foto22()===f0}; }
        __ctx22(); { const c0 = contextoDecision(); S.prefs.reserva = 5000; guardar("prefs"); const f0 = __foto22(), a = __aplica22(c0); o.reserva = {ok: a.v.ok, motivo: a.v.motivo, pm: a.pm.ok, igual: __foto22()===f0}; }
        __ctx22(); { const c0 = contextoDecision(); S.compras.compromisos = [{id:"qa22-c8r", alim:"qa22-ar8", creado: Date.now(), g: 500, monto: 0}]; guardar("compras"); const v = revalidaContexto(c0); o.reservaLote = {ok: v.ok, motivo: v.motivo || null}; }
        __ctx22(); return o; }`,
      r=>r.control===true && r.verif.ok===false && r.verif.motivo==="datos" && r.verif.pm===false && r.verif.igual===true
        && r.reserva.ok===false && r.reserva.motivo==="presupuesto" && r.reserva.pm===false && r.reserva.igual===true && r.reservaLote.ok===false);
    await paso(cs, "AUD11.D8b (R22-AUD-08, dos pestañas REALES) la pestaña A toma el contexto (ventana abierta); la pestaña B del mismo navegador agrega pagos 30.000 y compromisos 8.000; A intenta aplicar: rechazo y nada cambia en A",
      async ()=>{ await corre(pag, `()=>__ctx22()`); await espera(400); const t = await pag.evaluate(()=>Date.now()); const B = await pestana(E.ctx, base, {reloj: t});
        try{ await pag.evaluate(()=>{ window.__c0_22 = contextoDecision(); return true; });
          await B.evaluate(()=>{ S.prefs.gastos = (S.prefs.gastos||[]).concat({id:"qa22-g8b", fecha: hoyISO(), monto: 30000, tienda:"Tienda QA22", nota:"pago QA22"}); S.compras.compromisos = (S.compras.compromisos||[]).concat({id:"qa22-c8b", alim:"qa22-ar8", creado: Date.now(), g: 1000, monto: 8000}); guardar("prefs","compras"); return true; });
          await espera(600); const r = await corre(pag, `()=>{ const f0 = __foto22(), a = __aplica22(window.__c0_22); return {ok: a.v.ok, motivo: a.v.motivo, pm: a.pm, igual: __foto22()===f0, gastos: (S.prefs.gastos||[]).filter(g=>g.id==="qa22-g8b").length}; }`);
          return {ok: r.ok===false && r.motivo==="datos" && r.pm.ok===false && r.igual===true && r.gastos===1, det: r}; }
        finally{ await B.close().catch(()=>{}); } });
    await paso(cs, "AUD11.D8c (R22-AUD-08, cambio de día) la ventana se abre a las 23:59 y se aplica después de medianoche (el lote vence ese día): rechazo (motivo «día») sin cambios; control: dentro del mismo día, sí",
      async ()=>{ await corre(pag, `()=>__ctx22()`); const t0 = await pag.evaluate(()=>Date.now());
        const hoy = await pag.evaluate(()=>hoyISO()); const medianoche = new Date(hoy + "T23:59:30-03:00").getTime();
        await pag.clock.setSystemTime(medianoche); await corre(pag, `()=>{ window.__c1_22 = contextoDecision(); return true; }`);
        const mismo = await corre(pag, `()=>revalidaContexto(window.__c1_22).ok`);
        await pag.clock.setSystemTime(medianoche + 60000); const r = await corre(pag, `()=>{ const f0 = __foto22(), a = __aplica22(window.__c1_22); return {ok: a.v.ok, motivo: a.v.motivo, pm: a.pm, igual: __foto22()===f0, hoy: hoyISO()}; }`);
        await pag.clock.setSystemTime(t0);
        return {ok: mismo===true && r.ok===false && r.motivo==="dia" && r.pm.ok===false && r.igual===true && r.hoy!==hoy, det: {hoy, mismo, r}}; });
    // ───────── R22-AUD-11 · memoria de Explorar ─────────
    await caso("AUD11.D11a (R22-AUD-11) una receta REAL del recetario aprobada con alergia a leche («Cazuela de vacuno»; sin equipos especiales: la de lentejas que se usó antes pide licuadora y no salía «compatible» por eso, no por la leche): si se intenta cambiar EN EL LUGAR (agregarle «Agrega leche.» a sus pasos) o meter una receta en la lista, o no se puede (error) o Explorar coincide con el cálculo directo (nunca una memoria vieja); al REEMPLAZAR el recetario por uno con esa receta cambiada, Explorar la deja fuera de «compatibles» en el acto, sin guardar nada",
      `async ()=>{ await __cat22(); const R0 = RECETARIO, b0 = [EXP_BUSCA, EXP_MOM, EXP_RAPIDA, EXP_COMPAT, EXP_ORDEN], al0 = S.prefs.alergias, mi0 = S.prefs.miembros; const o = {};
        const pon = x => typeof ponRecetario==="function" ? ponRecetario(x) : (RECETARIO = x);
        const ID = "casa:cazuela-vacuno"; __adulto(); S.prefs.alergias = ["leche"]; S.prefs.miembros = []; if(typeof sincronizaHogar==="function") sincronizaHogar(); guardar("prefs");
        const busca = () => { EXP_BUSCA = "cazuela de vacuno"; EXP_MOM = ""; EXP_RAPIDA = false; EXP_COMPAT = true; EXP_ORDEN = ""; return listaExplorar().lista.some(z=>z.r.id===ID); };
        try{ const r = R0.recetas.find(x=>x.id===ID); o.hay = !!r; o.antes = busca(); const p0 = r.pasos;
          try{ r.pasos = p0.concat("Agrega leche."); o.cambia = r.pasos!==p0; }catch(e){ o.error = String(e.name); }
          o.memoria = busca(); o.directo = infoExpDirecto(R0.recetas.find(x=>x.id===ID)).compat.ok; try{ r.pasos = p0; }catch(e){}
          try{ R0.recetas.push({id:"qa22-x11", nombre:"QA22 x11", ing:[], pasos:[]}); o.push = "aceptado"; R0.recetas.pop(); }catch(e){ o.push = String(e.name); }
          const r2 = Object.assign({}, r, {pasos: r.pasos.concat("Agrega leche.")}); pon(Object.assign({}, R0, {recetas: R0.recetas.map(x=>x.id===ID ? r2 : x)}));
          o.reemplazo = busca(); o.directo2 = infoExpDirecto(r2).compat.ok; }
        finally { pon(R0); [EXP_BUSCA, EXP_MOM, EXP_RAPIDA, EXP_COMPAT, EXP_ORDEN] = b0; S.prefs.alergias = al0; S.prefs.miembros = mi0; if(typeof sincronizaHogar==="function") sincronizaHogar(); guardar("prefs"); }
        o.despues = (()=>{ EXP_BUSCA = "cazuela de vacuno"; EXP_COMPAT = false; const x = listaExplorar().lista.some(z=>z.r.id===ID); [EXP_BUSCA, EXP_MOM, EXP_RAPIDA, EXP_COMPAT, EXP_ORDEN] = b0; return x; })();
        return o; }`,
      r=>r.hay && r.antes===true && (r.error==="TypeError" || r.memoria===r.directo) && r.push!=="aceptado" && r.reemplazo===false && r.directo2===false && r.despues===true);
    // auditoría 12 (R23-AUD-11): D11a comparaba Explorar con el cálculo directo (los dos podían estar mal a la vez). D11a2 exige un
    // veredicto ESPERADO escrito a mano, en Explorar (memoria) y en el cálculo directo por separado (D11a no cambia).
    await caso("AUD11.D11a2 (R23-AUD-11, refuerzo de D11a) con alergia a leche: «Cazuela de vacuno» real es COMPATIBLE (esperado a mano: sus ingredientes y pasos no llevan leche) en Explorar y en el cálculo directo; reemplazado el recetario por uno donde sus pasos dicen «Agrega leche.» (y sus ingredientes no la declaran) es «DESCONOCIDO: receta que se contradice» (contrato R22-AUD-01: bloquea igual que incompatible) con un motivo que nombra la leche, en Explorar (no sale entre compatibles) y en el cálculo directo",
      `async ()=>{ await __cat22(); const R0 = RECETARIO, b0 = [EXP_BUSCA, EXP_MOM, EXP_RAPIDA, EXP_COMPAT, EXP_ORDEN], al0 = S.prefs.alergias, mi0 = S.prefs.miembros; const o = {};
        const pon = x => typeof ponRecetario==="function" ? ponRecetario(x) : (RECETARIO = x), ID = "casa:cazuela-vacuno";
        __adulto(); S.prefs.alergias = ["leche"]; S.prefs.miembros = []; if(typeof sincronizaHogar==="function") sincronizaHogar(); guardar("prefs");
        const enCompat = () => { EXP_BUSCA = "cazuela de vacuno"; EXP_MOM = ""; EXP_RAPIDA = false; EXP_COMPAT = true; EXP_ORDEN = ""; return listaExplorar().lista.some(z=>z.r.id===ID); };
        try{ const r = R0.recetas.find(x=>x.id===ID); const c1 = infoExpDirecto(r).compat; o.antes = {explorar: enCompat(), estado: c1.estado};
          const r2 = Object.assign({}, r, {pasos: r.pasos.concat("Agrega leche.")}); pon(Object.assign({}, R0, {recetas: R0.recetas.map(x=>x.id===ID ? r2 : x)}));
          const c2 = infoExpDirecto(RECETARIO.recetas.find(x=>x.id===ID)).compat; o.despues = {explorar: enCompat(), estado: c2.estado, motivos: (c2.motivos||[]).join(" | ")}; }
        finally { pon(R0); [EXP_BUSCA, EXP_MOM, EXP_RAPIDA, EXP_COMPAT, EXP_ORDEN] = b0; S.prefs.alergias = al0; S.prefs.miembros = mi0; if(typeof sincronizaHogar==="function") sincronizaHogar(); guardar("prefs"); }
        return o; }`,
      r=>r.antes.explorar===true && r.antes.estado==="compatible" && r.despues.explorar===false && r.despues.estado==="desconocido" && /se contradice/.test(r.despues.motivos) && /leche/i.test(r.despues.motivos));
    await caso("AUD11.D11b (R22-AUD-11, costo) con la memoria llena, 40 guardados que no tocan el recetario (presupuesto) NO vuelven a calcular nutrición ni costo de ninguna receta, y la clave no recorre las recetas (medición en este Chromium; en un teléfono físico queda pendiente)",
      `async ()=>{ await __cat22(); const b0 = [EXP_BUSCA, EXP_MOM, EXP_RAPIDA, EXP_COMPAT, EXP_ORDEN]; EXP_BUSCA = ""; EXP_MOM = ""; EXP_RAPIDA = false; EXP_COMPAT = false; EXP_ORDEN = "";
        try{ listaExplorar(); const n0 = Object.assign({}, EXP_MEM_N), ts = [];
          for(let i = 0; i < 40; i++){ S.prefs.presupuesto = 40000 + i; guardar("prefs"); const t = performance.now(); listaExplorar(); ts.push(performance.now() - t); }
          ts.sort((a, b)=>a - b); return {total: RECETARIO.recetas.length, base: EXP_MEM_N.base - n0.base, costo: EXP_MEM_N.costo - n0.costo, mediana: +ts[20].toFixed(1), p90: +ts[36].toFixed(1)}; }
        finally { [EXP_BUSCA, EXP_MOM, EXP_RAPIDA, EXP_COMPAT, EXP_ORDEN] = b0; } }`,
      r=>r.total >= 1500 && r.base===0 && r.costo===0);
    await caso("AUD11.D11c (R22-AUD-11, actualizaciones y otra cuenta) receta sintética del recetario con 100 g de arroz: (1) el catálogo se ACTUALIZA (se reemplaza por uno donde el arroz tiene 100 kcal más por 100 g) → Explorar da 100 kcal más en el acto, igual que el cálculo directo; cambiar el arroz EN EL LUGAR (sus kcal) no se puede o no queda viejo: Explorar coincide con el cálculo directo; (2) el precio del MISMO alimento cambia (tabla de precios reemplazada: $0,05/g → $0,08/g) → «$5» pasa a «$8» en el acto; (3) otra cuenta: con la cuenta A sin alergias, una receta cuyos pasos agregan leche es compatible; en la cuenta B con alergia a leche no lo es (la memoria de A no se reutiliza); de vuelta en A, compatible otra vez",
      `async ()=>{ const ar = await __cat22(); const R0 = RECETARIO, C0 = CATALOGO, PA0 = PA, PE0 = PA_ESTADO, SE0 = SW_ESTADO, al0 = S.prefs.alergias, mi0 = S.prefs.miembros, du0 = DUENO; const o = {hay: !!ar};
        const pon = x => typeof ponRecetario==="function" ? ponRecetario(x) : (RECETARIO = x), ponC = x => typeof ponCatalogo==="function" ? ponCatalogo(x) : (CATALOGO = x, CAT_ID = null);
        try{ __adulto(); S.prefs.alergias = []; S.prefs.miembros = []; if(typeof sincronizaHogar==="function") sincronizaHogar();
          pon(Object.assign({}, R0, {recetas: R0.recetas.concat({id:"qa22-x11c", nombre:"QA22 arroz x11c", porciones:1, ing:[{ref: ar.i, g:100}], pasos:["Cocer."]},
            {id:"qa22-x11l", nombre:"QA22 arroz con leche x11c", porciones:1, ing:[{ref: ar.i, g:100}], pasos:["Cocer.", "Agrega leche."]})}));
          const r = () => RECETARIO.recetas.find(x=>x.id==="qa22-x11c"), rl = () => RECETARIO.recetas.find(x=>x.id==="qa22-x11l");
          SW_ESTADO = "sin cargar"; PA = {p: {[ar.i]: [0.05, null]}}; PA_ESTADO = "listo";
          o.k0 = infoExp(r()).kcal; o.c0 = infoExp(r()).costo;
          ponC(C0.map(c=>c.i===ar.i ? Object.assign({}, c, {k: (c.k||0) + 100}) : c));
          o.k1 = infoExp(r()).kcal; o.k1d = infoExpDirecto(r()).kcal;
          try{ const c = CATALOGO.find(c=>c.i===ar.i); c.k = 1; o.enLugar = c.k===1 ? "cambió" : "sin efecto"; }catch(e){ o.enLugar = String(e.name); }
          o.k2 = infoExp(r()).kcal; o.k2d = infoExpDirecto(r()).kcal;
          PA = {p: {[ar.i]: [0.08, null]}}; o.c1 = infoExp(r()).costo; o.c1d = infoExpDirecto(r()).costo;
          DUENO = "qa22-cuentaA"; o.a = infoExp(rl()).compat.ok;
          DUENO = "qa22-cuentaB"; S.prefs.alergias = ["leche"]; o.b = infoExp(rl()).compat.ok; o.bd = infoExpDirecto(rl()).compat.ok;
          DUENO = "qa22-cuentaA"; S.prefs.alergias = []; o.a2 = infoExp(rl()).compat.ok; }
        finally { DUENO = du0; PA = PA0; PA_ESTADO = PE0; SW_ESTADO = SE0; ponC(C0); pon(R0); S.prefs.alergias = al0; S.prefs.miembros = mi0; if(typeof sincronizaHogar==="function") sincronizaHogar(); }
        const n = v => v==null ? null : Math.round(v*100)/100; ["k0","k1","k1d","k2","k2d","c0","c1","c1d"].forEach(k=>{ o[k] = n(o[k]); }); return o; }`,
      r=>r.hay && r.k1===r.k0 + 100 && r.k1===r.k1d && r.k2===r.k2d && r.c0===5 && r.c1===8 && r.c1d===8 && r.a===true && r.b===false && r.bd===false && r.a2===true);
    } finally { }
    const errores = E.errores.slice(); await cierra(E);
    cs.push({nombre:"AUD11D sin errores de página (higiene: no cierra ningún hallazgo)", ok: !errores.length, clase: errores.length ? "FAIL" : "PASS", detalle: errores.slice(0, 3)});
    return {checks: cs};
  }};
};
