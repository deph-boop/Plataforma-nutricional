// R7-20: simulaciones con un universo SINTÉTICO cerrado (recetas y alimentos de la prueba, sin el recetario real), el
// planificador REAL (planificaSemana) y una evaluación POR DÍA y POR INTEGRANTE calculada AQUÍ: comidas obligatorias,
// porciones preparadas y asignadas (regla escrita en la prueba), nutrientes conocidos, datos desconocidos, restricciones y
// costo de compra. Las tolerancias (1 kcal, 1 peso) son de cálculo, no clínicas. Son pruebas de software, no recomendaciones.
export default h => {
  const {abre, chk, paso, espera} = h;
  // universo: alimentos (kcal y prot por 100 g; precio por kg) y recetas (1 porción cada una)
  const U = {
    /* 14.ª ronda (R13-AUD A.3): «X QA sim» → «X QA»: «sim» no es un alimento; antes la referencia inventada fdc: los hacía simples. */
    alim: [["qa-s-arroz","Arroz QA",360,7,1500],["qa-s-lent","Lentejas QA",350,24,2600],["qa-s-pollo","Pollo QA",165,31,6000],["qa-s-avena","Avena QA",380,13,2200],
      ["qa-s-pan","Pan QA sim",260,9,1900],["qa-s-mani","Maní QA sim",590,26,5000],["qa-s-raro","Quinoa QA sin precio",370,14,null],["qa-s-nn","Semilla QA sin nutrientes",null,null,3000]],
    rec: [["qa-sr-1","Arroz con lentejas QA","Almuerzo",[["qa-s-arroz",80],["qa-s-lent",70]]], ["qa-sr-2","Pollo con arroz QA","Almuerzo",[["qa-s-pollo",120],["qa-s-arroz",70]]],
      ["qa-sr-3","Lentejas guisadas QA","Almuerzo",[["qa-s-lent",110]]], ["qa-sr-4","Avena cocida QA","Desayuno",[["qa-s-avena",60]]], ["qa-sr-5","Pan tostado QA","Desayuno",[["qa-s-pan",70]]],
      ["qa-sr-6","Pan con maní QA","Once",[["qa-s-pan",60],["qa-s-mani",25]]], ["qa-sr-7","Pan solo QA","Once",[["qa-s-pan",80]]], ["qa-sr-8","Quinoa QA","Almuerzo",[["qa-s-raro",90]]],
      ["qa-sr-9","Avena con semillas QA","Desayuno",[["qa-s-avena",50],["qa-s-nn",10]]]] };
  const PREP = ([U, o]) => { __adulto(); Object.assign(S.perfil, o.perfil || {}); S.alimentos = S.alimentos.filter(a=>!/^qa-s-/.test(a.id)); S.precios = S.precios.filter(p=>!/^qa-s-/.test(p.alim));
    /* 12.ª ronda (R11-06): «Otros» es ahora una categoría de productos ELABORADOS (pide su etiqueta con alergias). Estos
       alimentos sintéticos son básicos (arroz, lentejas, pollo…): se anotan en su categoría real. En 4bcb714 la categoría no
       cambiaba nada (se comprobó: SIM-R8 igual), así que la prueba no se debilita. */
    const CAT_SIM = {"qa-s-lent":"Legumbres","qa-s-mani":"Legumbres","qa-s-pollo":"Carnes"};
    /* 13.ª ronda (R12-02): un alimento anotado a mano cuyo nombre lleva palabras no identificables («QA sim») es ahora de composición
       DESCONOCIDA. Estos son alimentos básicos de una tabla: llevan su referencia de tabla (fdc:), como «Arroz QA12» en la 12.ª ronda. */
    for(const [id, nombre, kcal, prot, precio] of U.alim){ __alim({id, nombre, cat: CAT_SIM[id] || "Cereales", ref: "fdc:" + id, kcal, prot, carb:null, gras:null, fib:null, alergenos: id==="qa-s-mani" ? ["maní"] : []}); if(precio!=null && !(o.sinPrecio||[]).includes(id)) __precio(id, precio, 1); }
    S.recetas = U.rec.map(([id, nombre, fr, ing])=>({id, nombre, porciones:1, ing: ing.map(([alim, g])=>({alim, g})), pasos:["x"], franja:[fr], momento: {Desayuno:"desayuno", Almuerzo:"almuerzo", Once:"colacion"}[fr]}));
    S.prefs.franjas = ["Desayuno","Almuerzo","Once"]; S.plan = {}; S.despensa = o.despensa || []; S.compras = {marcados:[], quitados:[], compromisos:[]}; S.prefs.gastos = [];
    S.prefs.alergias = o.alergias || []; S.prefs.miembros = o.miembros || []; if(typeof sincronizaHogar==="function") sincronizaHogar();
    S.prefs.sinLimite = o.presupuesto==null; S.prefs.presupuesto = o.presupuesto ?? null; S.prefs.presOrigen = null; delete S.prefs.reserva;
    guardar("perfil","prefs","alimentos","recetas","precios","plan","despensa","compras"); COMPRA_MEMO = null; };
  // evaluación independiente (corre en la página, solo LEE S.plan, S.recetas, S.alimentos, S.precios y el hogar)
  const EVAL = ([U, o]) => { const A = Object.fromEntries(U.alim.map(([id, , kcal, prot, precio])=>[id, {kcal, prot, precio: (o.sinPrecio||[]).includes(id) ? null : precio}]));
    const R = Object.fromEntries(U.rec.map(([id, , fr, ing])=>[id, {fr, ing}]));
    const ms = (S.prefs.miembros||[]).length ? S.prefs.miembros : [{id:"m-yo", titular:true}];
    const edadDe = m => m.titular ? S.perfil.edad : m.edad, etapaDe = m => m.titular ? S.perfil.etapa : m.etapa;
    const prot = m => { const e = Number(edadDe(m)); return !(e >= 18) || ["embarazo","lactancia"].includes(etapaDe(m)||""); };
    const nec = m => { const e = Number(edadDe(m)); return isFinite(e) && e < 12 ? 0.6 : 1; };
    const alergiasHogar = [...new Set([...(S.prefs.alergias||[]), ...ms.flatMap(m=>m.alergias||[])])];
    const dias = [], comprasG = {}; let incompatibles = 0, desconocidos = 0, faltanComidas = 0, faltaProtegido = 0;
    for(let d=0; d<7; d++){ const dia = {d, comidas: {}, porMiembro: {}};
      ms.forEach(m=>dia.porMiembro[m.id || "m-yo"] = {kcal:0, prot:0, comidas:0});
      for(const f of S.prefs.franjas){ const s = S.plan[d+"|"+f]; if(!s || !s.rec || !R[s.rec]){ faltanComidas++; dia.comidas[f] = null; continue; }
        const r = R[s.rec], prep = Number(s.porciones); dia.comidas[f] = {rec: s.rec, preparadas: prep};
        if(r.ing.some(([a])=>alergiasHogar.length && a==="qa-s-mani")) incompatibles++;
        if(r.ing.some(([a])=>A[a].kcal==null)) desconocidos++;
        r.ing.forEach(([a, g])=>{ comprasG[a] = (comprasG[a]||0) + g*prep; });
        // reparto: protegidos primero (lo que necesitan), el resto se divide entre los no protegidos
        let queda = prep; const asig = {};
        ms.filter(prot).forEach(m=>{ const u = Math.min(nec(m), queda); asig[m.id||"m-yo"] = u; queda -= u; if(u < nec(m) - 1e-9) faltaProtegido++; });
        const libres = ms.filter(m=>!prot(m)); libres.forEach(m=>{ asig[m.id||"m-yo"] = queda/libres.length; });
        const kp = r.ing.reduce((x, [a, g])=>x + g*(A[a].kcal||0)/100, 0), pp = r.ing.reduce((x, [a, g])=>x + g*(A[a].prot||0)/100, 0);
        for(const [id, u] of Object.entries(asig)){ const pm = dia.porMiembro[id]; pm.kcal += kp*u; pm.prot += pp*u; if(u > 0) pm.comidas++; } }
      dias.push(dia); }
    // costo de compra independiente: envases de 1 kg, sin merma, menos lo verificado en la despensa
    let costo = 0, sinPrecio = 0; for(const [a, g] of Object.entries(comprasG)){ const enCasa = (S.despensa||[]).filter(x=>x.alim===a && x.verificado!==false).reduce((x, l)=>x + (Number(l.cantidad)||0), 0);
      const falta = Math.max(0, g - enCasa); if(falta <= 0) continue; if(A[a].precio==null){ sinPrecio++; continue; } costo += Math.ceil(falta/1000)*A[a].precio; }
    return {dias, incompatibles, desconocidos, faltanComidas, faltaProtegido, costo, sinPrecio}; };
  const APP = () => { const f = finanzasSemana(), c = compraEstimadaSemana(), v = resumenVivo(null), ep = estadoPlanActual(S.prefs.ultimoPlan);
    const titular = []; for(let d=0; d<7; d++){ const t = totalesDia(d); titular.push(Math.round(t.nut.kcal*100)/100); }
    return {estado: ep && ep.estado, finEstado: f.estado, pendiente: c && c.pendiente, incompletos: v.datosIncompletos, incompatibles: v.incompatibles, kcalTitular: titular, protocolo: PROTOCOLO_NUTRICIONAL};
  };
  return {
  async "SIM-R8"(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = [], act = {};
    const corre = async (o) => { await pag.evaluate(PREP, [U, o]); await pag.evaluate(()=>new Promise(ok=>preparaPlanificador(()=>{   // universo CERRADO: solo las recetas de la prueba
      S.recetas = S.recetas.filter(r=>/^qa-sr-/.test(r.id)); const r = conSobras(()=>planificaSemana("equilibrado")); S.plan = r.plan; S.prefs.ultimoPlan = anotaCaja(r.resumen);
      guardar("plan","prefs","recetas"); COMPRA_MEMO = null; ok(); }))); await espera(300);
      return {ind: await pag.evaluate(EVAL, [U, o]), app: await pag.evaluate(APP), plan: await pag.evaluate(()=>JSON.parse(JSON.stringify(S.plan)))}; };
    const NINO = {id:"m-n8", nombre:"Tomi QA", edad:8, etapa:"", alergias:[], estilo:"", excluye:[]}, YO = {id:"m-yo", titular:true};
    const base0 = {presupuesto:null};
    const ESC = {
      sinPresion: {presupuesto:null}, ajustado: {presupuesto:9000}, insuficiente: {presupuesto:1000},
      despensa: {presupuesto:null, despensa:[{id:"qa-s-l1", alim:"qa-s-arroz", nombre:"Arroz QA sim", cantidad:3000, unidad:"g", verificado:true}]},
      alergia: {presupuesto:null, alergias:["maní"]}, sinPrecio: {presupuesto:9000, sinPrecio:["qa-s-arroz","qa-s-pan"]}, protegidos: {presupuesto:9000, miembros:[YO, NINO]}, protegidosInsuf: {presupuesto:1000, miembros:[YO, NINO]} };
    const R = {}; for(const [k, o] of Object.entries(ESC)) R[k] = await corre(o);
    act.resumen = Object.fromEntries(Object.entries(R).map(([k, r])=>[k, {ind: {faltan: r.ind.faltanComidas, incompat: r.ind.incompatibles, desconocidos: r.ind.desconocidos, faltaProt: r.ind.faltaProtegido, costo: r.ind.costo, sinPrecio: r.ind.sinPrecio},
      app: {estado: r.app.estado, fin: r.app.finEstado, pendiente: r.app.pendiente, nIncompletos: (r.app.incompletos||[]).length}}]));
    for(const [k, r] of Object.entries(R)){
      const t = r.ind.dias.map(d=>Math.round((d.porMiembro["m-yo"]||{kcal:0}).kcal*100)/100);
      const kcalOk = t.every((x, i)=>Math.abs(x - r.app.kcalTitular[i]) <= 1);
      cs.push(chk(`R7-20 · ${k}: por día, las kcal del titular calculadas aquí (receta × porción asignada por la regla de la prueba) = las de la app (±1 kcal de cálculo)`, kcalOk, {aqui: t, app: r.app.kcalTitular}));
      cs.push(chk(`R7-20 · ${k}: las 21 comidas obligatorias están en el plan o la app informa cuáles faltan; ninguna receta incompatible`, (r.ind.faltanComidas===0 || (r.app.incompletos||[]).length>0 || r.app.estado!=="apto") && r.ind.incompatibles===0, {faltan: r.ind.faltanComidas, incompat: r.ind.incompatibles, estado: r.app.estado}));
      cs.push(chk(`R7-20 · ${k}: el costo de compra calculado aquí (envases de 1 kg menos la despensa) = el pendiente de la app (±1 peso), o la app lo marca incompleto cuando falta un precio`,
        r.ind.sinPrecio ? r.app.pendiente==null || r.app.finEstado!=="dentro" : r.app.pendiente!=null && Math.abs(r.ind.costo - r.app.pendiente) <= 1, {aqui: r.ind.costo, sinPrecio: r.ind.sinPrecio, app: r.app.pendiente}));
    }
    // datos desconocidos y cantidades preparadas, en cada escenario
    for(const [k, r] of Object.entries(R)){
      cs.push(chk(`R7-20 · ${k}: si el plan lleva un alimento sin nutrientes conocidos (contado aquí: ${r.ind.desconocidos} comidas), la app lo informa como dato incompleto y no lo da por apto`,
        r.ind.desconocidos===0 || ((r.app.incompletos||[]).length > 0 && r.app.estado!=="apto"), {desconocidos: r.ind.desconocidos, incompletos: r.app.incompletos, estado: r.app.estado}));
      cs.push(chk(`R7-20 · ${k}: en cada comida lo PREPARADO alcanza para lo que necesita cada integrante protegido (regla de la prueba), o la app lo informa`,
        r.ind.faltaProtegido===0 || (r.app.incompletos||[]).some(x=>/no alcanza/.test(x)), {falta: r.ind.faltaProtegido}));
    }
    cs.push(chk("R7-20 · alimentos SIN precio (arroz y pan): el escenario sí los usa (contado aquí) y la app no presenta un costo exacto ni «dentro del presupuesto»", R.sinPrecio.ind.sinPrecio > 0 && (R.sinPrecio.app.pendiente==null || R.sinPrecio.app.finEstado!=="dentro"),
      {sinPrecio: R.sinPrecio.ind.sinPrecio, app: {pend: R.sinPrecio.app.pendiente, fin: R.sinPrecio.app.finEstado}}));
    // condición de suficiencia: el presupuesto NO baja lo de los protegidos; sin plan que cumpla, se informa sin «apto»
    const pn = r => r.ind.dias.map(d=>(d.porMiembro["m-n8"]||{}).comidas);
    cs.push(chk("R7-20 · con presupuesto insuficiente el niño protegido conserva sus 3 comidas diarias y su porción completa (0,6) en cada una, igual que con presupuesto ajustado",
      R.protegidosInsuf.ind.faltaProtegido===0 && JSON.stringify(pn(R.protegidosInsuf))===JSON.stringify(pn(R.protegidos)) && pn(R.protegidosInsuf).every(x=>x===3), {ajustado: pn(R.protegidos), insuficiente: pn(R.protegidosInsuf), falta: R.protegidosInsuf.ind.faltaProtegido}));
    cs.push(chk("R7-20 · presupuesto insuficiente: la app NO declara el plan apto ni dentro del presupuesto (informa sin confirmar adecuación)", R.insuficiente.app.estado!=="apto" && R.insuficiente.app.finEstado!=="dentro" && R.protegidosInsuf.app.estado!=="apto", {sin: R.insuficiente.app, prot: R.protegidosInsuf.app.estado}));
    cs.push(chk("R7-20 · alergia al maní: ninguna comida del plan lleva maní (revisado ingrediente por ingrediente aquí)", R.alergia.ind.incompatibles===0 && !Object.values(R.alergia.plan).some(s=>s && s.rec==="qa-sr-6"), {incompat: R.alergia.ind.incompatibles}));
    cs.push(chk("R7-20 · PROTOCOLO_NUTRICIONAL sigue en null (sin validación profesional no se declara adecuación)", Object.values(R).every(r=>r.app.protocolo===null), null));
    // perfiles independientes: metas automáticas solo para adultos no protegidos (fórmula escrita en la prueba)
    const PERF = [["adulto con presupuesto limitado", {edad:30}, true], ["adulto con meta deportiva (fuerza)", {edad:30, fuerza:"si"}, true], ["menor (15 años)", {edad:15}, false],
      ["embarazo", {edad:30, etapa:"embarazo"}, false], ["lactancia", {edad:30, etapa:"lactancia"}, false], ["edad desconocida", {edad:null}, false], ["edad ilegible («treinta»)", {edad:"treinta"}, false]];
    for(const [n, perfil, conMetas] of PERF){
      await paso(cs, `R7-20 · perfil ${n}: ${conMetas ? "metas = fórmula calculada aquí" : "SIN metas automáticas ni déficit"}`, async ()=>{
        await pag.evaluate(PREP, [U, {presupuesto:9000, perfil}]); const r = await pag.evaluate(()=>{ const m = metas(), i = __metaIndep(); return {kcal: m.kcal, prot: m.prot, seguro: !!m.seguro, indep: i}; });
        const ok = conMetas ? !r.seguro && Math.abs(r.kcal - r.indep.kcal) <= 1 && Math.abs(r.prot - r.indep.prot) <= 1 : r.seguro && r.kcal==null && r.prot==null;
        return {ok, det: r}; });
    }
    await paso(cs, "R7-20 · familia con restricciones individuales (Tomi alérgico al maní): el plan del hogar no lleva maní aunque el titular no tenga alergias", async ()=>{
      const r = await corre({presupuesto:null, miembros:[YO, {...NINO, alergias:["maní"]}]}); return {ok: r.ind.incompatibles===0 && !Object.values(r.plan).some(s=>s && s.rec==="qa-sr-6"), det: {incompat: r.ind.incompatibles}}; });
    await paso(cs, "R7-20 · hogar con distintas porciones (titular + adulta + niño): lo preparado alcanza para lo asignado a cada uno (regla de la prueba) en las 21 comidas, o la app lo informa", async ()=>{
      const r = await corre({presupuesto:null, miembros:[YO, {id:"m-ana", nombre:"Ana QA", edad:40, etapa:"", alergias:[], estilo:"", excluye:[]}, NINO]});
      return {ok: r.ind.faltaProtegido===0 || (r.app.incompletos||[]).some(x=>/no alcanza/.test(x)), det: {faltaProt: r.ind.faltaProtegido, porciones: Object.values(r.plan).slice(0,3)}}; });
    if(errores.length) cs.push(chk("sin errores de página", false, errores.slice(0,3)));
    await ctx.close(); return {checks: cs, actual: act};
  }};
};
