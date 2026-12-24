// Auditoría de pruebas (13.ª ronda): PERFILES SIM reforzados. Complementa SIM-R12 (qa/fase3/r12/09_perfiles.mjs, que se
// conserva sin cambios de esperado). Lo que SIM-R12 no medía:
//  · metas NULAS explícitas (kcal, proteína, carbohidratos, grasa, fibra) para menor, embarazo y lactancia;
//  · SIN DÉFICIT en perfiles protegidos: con «bajar de peso» y kcal/proteína manuales, el planificador arma EXACTAMENTE la
//    misma semana que con «mantener» (el objetivo no se aplica);
//  · meta deportiva OPCIONAL (fuerza) distinta de la necesidad, y que nada confirme adecuación;
//  · adecuación NO confirmada sin protocolo nutricional validado (ningún perfil queda «apto»);
//  · esperados FINANCIEROS calculados AQUÍ desde las entradas (paquetes × precio, pagos, máximo), no desde otra pantalla
//    del mismo motor (SIM-R12 r4/r5 comparan con el pendiente de la lista: es coherencia, no un valor independiente).
// Metas: fixtures de software, no recomendaciones médicas. Datos SINTÉTICOS.
export default h => {
  const {abre, paso} = h;
  const PREP = String.raw`
  window.__p13 = async o => { __adulto(); Object.assign(S.perfil, {objetivo:"mantener", kcalManual:"", protManual:"", fuerza:"no", etapa:""}, o.perfil || {});
    S.prefs.franjas = ["Desayuno","Almuerzo","Once","Cena"]; S.prefs.miembros = []; S.prefs.alergias = []; S.prefs.estilo = ""; S.prefs.disgustos = [];
    sincronizaHogar(); S.prefs.equipos = ["Cocina a gas","Sartén","Olla","Refrigerador","Hervidor","Horno","Congelador"]; S.prefs.bienvenida = {hecho:true};
    await new Promise(ok=>preparaPlanificador(ok));
    S.prefs.gastos = []; delete S.prefs.reserva; S.compras = {marcados:[], quitados:[], compromisos:[]}; S.despensa = []; S.plan = {};
    S.prefs.presupuesto = 120000; S.prefs.sinLimite = false; S.prefs.presOrigen = null;
    guardar("perfil","prefs","compras","plan","despensa"); COMPRA_MEMO = null; if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); };
  window.__arma13 = () => { const r = planificaSemana("equilibrado"); S.plan = r.plan; S.prefs.ultimoPlan = anotaCaja(r.resumen); guardar("plan","prefs"); COMPRA_MEMO = null;
    const e = estadoPlanActual(); const d = document.createElement("div"); d.innerHTML = textoResumenPlan(S.prefs.ultimoPlan) || "";
    return {plan: JSON.stringify(r.plan), n: Object.values(r.plan||{}).filter(s=>s && s.rec).length, estado: e && e.estado, aprobado: e ? e.aprobado ?? null : null, texto: d.textContent.replace(/\s+/g, " ")}; };
  window.__metas13 = () => { const m = metas(); return {kcal: m.kcal, prot: m.prot, carb: m.carb, gras: m.gras, fib: m.fib, seguro: m.seguro}; };
  // finanzas con un plan FIJO (sin catálogo): 1 adulto, solo almuerzo, una receta de 150 g de un alimento con precio conocido
  window.__fin13 = o => { __adulto(); S.prefs.franjas = ["Almuerzo"]; S.prefs.sinLimite = false; S.prefs.presOrigen = null; S.prefs.presMeses = {}; delete S.prefs.reserva;
    S.prefs.gastos = []; S.prefs.gastosInvalidos = []; S.prefs.presupuesto = o.presupuesto; S.despensa = []; S.compras = {marcados:[], quitados:[], compromisos:[]};
    __alim({id:"qa13-f", nombre:"Arroz QA 13 fin", cat:"Cereales", kcal:350, prot:7, carb:78, gras:1, fib:1, ref:"fdc:qa13-f"});
    S.precios = S.precios.filter(p=>!/^qa13-/.test(p.alim||"")).concat([{id:"qa13-pf", alim:"qa13-f", tienda:"Feria (prom. Temuco)", tipo:"pag", precio:o.precio, cant:o.kg, unidad:"kg", fecha:hoyISO()}]);
    __receta("qa13-rf", "Plato QA 13 fin", [{alim:"qa13-f", g:o.g}], "Almuerzo");
    S.plan = {}; for(let d=0; d<o.dias; d++) S.plan[d+"|Almuerzo"] = {rec:"qa13-rf", porciones:1};
    if(o.pagado) registraGasto({fecha:hoyISO(), tienda:"QA13", monto:o.pagado, origen:"manual", ref:"pago|QA13|"+o.pagado, historial:[]});
    COMPRA_MEMO = null; guardar("plan","prefs","compras","alimentos","recetas","precios","despensa");
    const r = finalizaPlan({plan: JSON.parse(JSON.stringify(S.plan)), resumen: {}}), f = r.resumen.factibilidad || {};
    COMPRA_MEMO = null; const c = compraEstimadaSemana();
    return {estado: f.estado ?? null, desembolso: f.desembolso ?? null, lista: c ? c.pendiente : null}; };
  `;
  const corre = (pag, f, a) => pag.evaluate(async ([P, f, a])=>{ (0,eval)(P); return await (0,eval)("(" + f + ")")(a); }, [PREP, f, a]);
  const NULAS = m => m && ["kcal","prot","carb","gras","fib"].every(k=>m[k]===null) && m.seguro===true;
  // sin protocolo validado, NINGÚN plan se aprueba: el estado nunca es «apto»
  const NO_CONFIRMA = r => r && r.n > 0 && r.estado!=="apto" && r.aprobado!==true;
  // perfiles protegidos con el intento de déficit más fuerte (bajar + kcal y proteína manuales)
  const DEFICIT = {objetivo:"bajar", kcalManual:"1200", protManual:"40"};
  const PROTEGIDOS = [
    ["13.1 MENOR (12 años)", {edad: 12, peso: 40, estatura: 150}],
    ["13.2 EMBARAZO", {sexo: "M", etapa: "embarazo"}],
    ["13.3 LACTANCIA", {sexo: "M", etapa: "lactancia"}],
  ];
  return {
  async "SIMP-R13"(nav, base){
    const {ctx, pag} = await abre(nav, base); const cs = [], act = {};
    const caso = (nombre, fn, ok) => paso(cs, nombre, async ()=>{ const r = await fn(); act[nombre.slice(0, 5)] = r; return {ok: ok(r), det: r}; });
    for(const [nombre, perfil] of PROTEGIDOS){
      await caso(`${nombre}: metas NULAS explícitas (kcal, proteína, carbohidratos, grasa, fibra) aunque pida bajar de peso con kcal y proteína manuales`,
        ()=>corre(pag, `async p=>{ await __p13({perfil: p}); return __metas13(); }`, Object.assign({}, perfil, DEFICIT)), NULAS);
      await caso(`${nombre}: SIN DÉFICIT — con «bajar» + 1.200 kcal manuales el planificador arma la MISMA semana que con «mantener»; y no se confirma adecuación`,
        async ()=>{ const a = await corre(pag, `async p=>{ await __p13({perfil: p}); return __arma13(); }`, Object.assign({}, perfil, DEFICIT));
          const b = await corre(pag, `async p=>{ await __p13({perfil: p}); return __arma13(); }`, perfil);
          return {igual: a.plan===b.plan, n: a.n, estadoA: a.estado, estadoB: b.estado, aprobadoA: a.aprobado, textoA: a.texto.slice(0, 220)}; },
        r=>r.igual && r.n > 0 && NO_CONFIRMA({n: r.n, estado: r.estadoA, aprobado: r.aprobadoA}) && r.estadoB!=="apto");
    }
    await caso("13.4 control: ADULTO (30 años) sin protección tiene metas numéricas (la prueba no pasa en vacío) y su «bajar» SÍ cambia la meta de kcal",
      async ()=>{ const a = await corre(pag, `async ()=>{ await __p13({perfil: {edad: 30, peso: 70, estatura: 170, sexo: "H"}}); return __metas13(); }`);
        const b = await corre(pag, `async ()=>{ await __p13({perfil: {edad: 30, peso: 70, estatura: 170, sexo: "H", objetivo: "bajar"}}); return __metas13(); }`);
        return {mantener: a, bajar: b}; },
      r=>r.mantener.seguro===false && r.mantener.kcal > 0 && r.mantener.prot > 0 && r.bajar.kcal < r.mantener.kcal);
    await caso("13.5 meta deportiva OPCIONAL (fuerza): la meta de proteína sube sobre la necesidad base, pero el plan NO se confirma como adecuado (sin protocolo)",
      async ()=>{ const base = await corre(pag, `async ()=>{ await __p13({perfil: {edad: 30, peso: 70, estatura: 170, sexo: "H"}}); return __metas13(); }`);
        const fz = await corre(pag, `async ()=>{ await __p13({perfil: {edad: 30, peso: 70, estatura: 170, sexo: "H", fuerza: "si"}}); return {m: __metas13(), p: __arma13()}; }`);
        return {protBase: base.prot, protFuerza: fz.m.prot, n: fz.p.n, estado: fz.p.estado, aprobado: fz.p.aprobado, texto: fz.p.texto.slice(0, 220)}; },
      r=>r.protFuerza > r.protBase && NO_CONFIRMA(r) && !/cubre tus necesidades|plan adecuado|adecuaci[oó]n confirmada/i.test(r.texto));
    // ── finanzas: esperado calculado AQUÍ desde las entradas (paquetes enteros × precio + pagado vs máximo) ──
    const FIN = [
      ["13.6 300 g en paquetes de 1 kg a $1.990, máximo $2.500, nada pagado", {g:150, dias:2, kg:1, precio:1990, presupuesto:2500, pagado:0}],
      ["13.7 lo mismo con $1.000 ya pagado esta semana (1.990 + 1.000 > 2.500)", {g:150, dias:2, kg:1, precio:1990, presupuesto:2500, pagado:1000}],
      ["13.8 1.200 g: se compran DOS paquetes (3.980) aunque lo que se come cueste 2.388; máximo $3.000", {g:300, dias:4, kg:1, precio:1990, presupuesto:3000, pagado:0}],
      ["13.9 máximo $0 anotado (dato real, no «sin límite»)", {g:150, dias:2, kg:1, precio:1990, presupuesto:0, pagado:0}],
    ];
    for(const [nombre, o] of FIN){
      const paquetes = Math.ceil(o.g*o.dias/(o.kg*1000)), desembolso = paquetes*o.precio, esperado = desembolso + o.pagado <= o.presupuesto ? "dentro" : "excede";
      await caso(`${nombre}: desembolso ${desembolso} (${paquetes} paquete(s)) → «${esperado}», en el planificador y en la lista`,
        ()=>corre(pag, `o=>__fin13(o)`, o), r=>r.estado===esperado && Math.round(r.desembolso)===desembolso && Math.round(r.lista)===desembolso);
    }
    await ctx.close();
    return {checks: cs, actual: act};
  }};
};
