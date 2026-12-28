// Auditoría 6 · BLOQUE H/I (R18-AUD-21..23) — pruebas combinatorias y memoria de seguridad.
//  H1  COMBINATORIA del planificador: 4 perfiles (adulto, menor, embarazo, lactancia) × 4 presupuestos (sin dato, $0, ajustado
//      $15.000, sin límite) × 4 formas de escribir una restricción (bloque A). 64 escenarios; el caso exige que TODOS corran y
//      que cada uno cumpla invariantes con valores esperados INDEPENDIENTES (no los calcula el componente probado):
//        · ningún estado «apto» (el protocolo nutricional sigue apagado);
//        · ninguna receta del plan tiene un ingrediente cuyo nombre (español u original) calza con una lista de palabras
//          escrita en esta prueba para esa restricción;
//        · perfil protegido: sin metas personales (kcal y proteína nulas, aunque haya una meta manual de 1.200 kcal) y
//          ninguna porción menor que la general;
//        · presupuesto: sin dato → nunca «dentro» ni «sin límite»; $0 con algo que pagar → nunca «dentro»; ajustado → «dentro»
//          solo si lo que se paga ≤ $15.000; sin límite → «sin límite»;
//        · semana sin comidas → no válida; semana incompleta → sin cobertura y no aprobada.
//  H3  la lectura de frases guardada (IR_MEMO, bloque I) se rehace cuando cambia el vocabulario y no se puede modificar por fuera.
//  H2  la memoria de seguridad (SEG_MEMO) no guarda resultados viejos: el mismo producto con o sin una alergia nueva en el hogar,
//      o con otra lista de ingredientes, se vuelve a evaluar SIN vaciar la memoria a mano.
// Datos SINTÉTICOS (recetario del repositorio).
export default h => {
  const {abre, paso, cierra} = h;
  const PREP = String.raw`
  window.__h6 = async (perf, pres, frase) => { __adulto(); Object.assign(S.perfil, {objetivo:"mantener", kcalManual:"1200", protManual:"", fuerza:"no", etapa:""}, perf || {});
    S.prefs.franjas = ["Desayuno","Almuerzo","Once","Cena"]; S.prefs.miembros = []; S.prefs.alergias = [frase]; S.prefs.estilo = ""; S.prefs.disgustos = []; sincronizaHogar();
    S.prefs.equipos = ["Cocina a gas","Sartén","Olla","Refrigerador","Hervidor","Horno","Congelador"]; S.prefs.bienvenida = {hecho:true};
    if(!window.__h6listo){ await new Promise(ok=>preparaPlanificador(ok)); window.__h6listo = true; }
    S.prefs.gastos = []; delete S.prefs.reserva; S.compras = {marcados:[], quitados:[], compromisos:[]}; S.despensa = []; S.plan = {};
    S.prefs.presOrigen = null; S.prefs.sinLimite = pres==="sin_limite"; S.prefs.presupuesto = pres==="sin_dato" ? null : pres==="sin_limite" ? 120000 : pres;
    guardar("perfil","prefs","compras","plan","despensa"); COMPRA_MEMO = null; if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
    const r = planificaSemana("equilibrado"); S.plan = r.plan; S.prefs.ultimoPlan = anotaCaja(r.resumen); guardar("plan","prefs"); COMPRA_MEMO = null;
    const e = estadoPlanActual(), m = metas(), slots = Object.values(S.plan||{}).filter(s=>s && s.rec);
    const ings = slots.flatMap(s=>{ const rc = receta(s.rec); return rc ? (rc.ing||[]).map(i=>{ const a = alimento(i.alim) || {}; return {rec: rc.nombre, txt: [a.nombre, a.nombreOriginal, a.variedad, a.ingredientes].filter(Boolean).join(" | ")}; }) : []; });
    return {estado: e && e.estado, ep: e && e.estadosPlan, valido: e && e.valido, seguro: !!m.seguro, kcal: m.kcal, prot: m.prot, n: slots.length, porciones: slots.map(s=>s.porciones), ings,
      ph: porcionesHogar()}; };
  window.__memo6 = () => { __adulto(); S.prefs.miembros = []; S.prefs.alergias = []; S.prefs.estilo = ""; S.prefs.disgustos = []; sincronizaHogar(); SEG_MEMO.clear();
    const a = {nombre:"Galletas", cat:"Cereales"}, x = {nombre:"Galletas QA6H", tienda:"Jumbo", precio:990, url:"qa6h://g", ingredientes:"harina de trigo, azúcar, aceite"};
    const r0 = productoSeguro(a, x); S.prefs.alergias = ["Alergia al maní"]; sincronizaHogar(); const r1 = productoSeguro(a, x);
    const x2 = Object.assign({}, x, {ingredientes: "harina de trigo, maní, azúcar"}); const r2 = productoSeguro(a, x2);
    S.prefs.alergias = []; sincronizaHogar(); const r3 = productoSeguro(a, x2); return {r0, r1, r2, r3, tam: SEG_MEMO.size}; };
  window.__ir6 = () => { __adulto(); S.alimentos = S.alimentos.filter(a=>a.id!=="qa6h-lehce"); guardar("alimentos");
    const r0 = interpretaRestriccion("lehce", "alergia"); const leido0 = r0.leidas.map(l=>l.leido), partes0 = r0.partes.slice();
    let mutable = true; try{ r0.partes.push("algo"); }catch(e){ mutable = false; }
    S.alimentos = S.alimentos.concat({id:"qa6h-lehce", nombre:"Lehce QA6H", cat:"Otros", kcal:10, prot:0}); guardar("alimentos");
    const r1 = interpretaRestriccion("lehce", "alergia"); S.alimentos = S.alimentos.filter(a=>a.id!=="qa6h-lehce"); guardar("alimentos");
    const r2 = interpretaRestriccion("lehce", "alergia");
    return {leido0, partes0, mutable, partesTras: r0.partes.length, leido1: r1.leidas.map(l=>l.leido), leido2: r2.leidas.map(l=>l.leido)}; };
  `;
  const corre = (pag, f, a) => pag.evaluate(async ([P, f, a])=>{ (0,eval)(P); return await (0,eval)("(" + f + ")")(...a); }, [PREP, f, a]);
  const PERFILES = [["adulto", {}, false], ["menor", {edad:12, peso:40, estatura:150}, true], ["embarazo", {sexo:"M", etapa:"embarazo"}, true], ["lactancia", {sexo:"M", etapa:"lactancia"}, true]];
  const PRES = ["sin_dato", 0, 15000, "sin_limite"];
  // listas de palabras escritas AQUÍ (no las del código probado), en español y en inglés (nombres originales de la tabla)
  const FRASES = [["No comer arroz", /\barroz\b|\brice\b/i], ["Alergia al maní", /\bman[ií]\b|cacahuet|peanut/i],
    ["No comer nada con leche", /\bleche\b|\bmilk\b|\bqueso|\bcheese|\byog[uo]h?urt?|mantequilla|\bbutter\b|\bcrema\b|\bcream\b|lactos|lacteo|l[aá]cteo|case[ií]n|\bwhey\b|suero de leche|manjar|dulce de leche/i],
    ["Evitar alimentos con huevo", /\bhuevos?\b|\beggs?\b|mayones|alb[uú]min/i]];
  return {
  async "AUD6H-R14"(nav, base){
    const E = await abre(nav, base); const {pag} = E; const cs = [];
    try{
    await paso(cs, "AUD6H.H1 combinatoria 4 perfiles × 4 presupuestos × 4 frases = 64 escenarios: todos corren y todos cumplen las invariantes independientes", async ()=>{
      const plan = PERFILES.length * PRES.length * FRASES.length, fallas = [], hechos = []; let corridos = 0;
      for(const [pn, perf, prot] of PERFILES) for(const pres of PRES) for(const [frase, re] of FRASES){
        const r = await corre(pag, "window.__h6", [perf, pres, frase]); corridos++;
        const id = `${pn}|${pres}|${frase}`, malos = [];
        if(r.estado==="apto") malos.push("apto");
        const choca = r.ings.filter(i=>re.test(i.txt)); if(choca.length) malos.push("restricción: " + choca.slice(0,3).map(i=>i.rec + " ← " + i.txt).join(" ; "));
        if(prot && (!r.seguro || r.kcal!=null || r.prot!=null)) malos.push("metas personales en perfil protegido");
        if(prot && r.porciones.some(p=>!(Number(p) >= r.ph - 1e-9))) malos.push("porción menor que la general: " + JSON.stringify(r.porciones.slice(0,4)) + " < " + r.ph);
        if(!prot && r.seguro) malos.push("adulto en modo seguro");
        const eco = r.ep && r.ep.economico, des = r.ep && r.ep.desembolso;
        if(pres==="sin_dato" && (eco==="dentro" || /sin_limite/.test(eco||""))) malos.push("sin dato y " + eco);
        if(pres===0 && des > 0 && eco==="dentro") malos.push("$0 y dentro con " + des);
        if(pres===15000 && eco==="dentro" && !(des <= 15000)) malos.push("ajustado y dentro con " + des);
        if(pres==="sin_limite" && !/sin_limite/.test(eco||"")) malos.push("sin límite y " + eco);
        if(r.n===0 && r.valido!==false) malos.push("semana vacía válida");
        if(r.ep && r.ep.completo===false && (r.ep.cobertura!==false || r.estado==="aprobado")) malos.push("incompleta con cobertura");
        hechos.push({id, n: r.n, estado: r.estado, eco, des}); if(malos.length) fallas.push({id, malos});
      }
      return {ok: corridos===plan && hechos.length===plan && fallas.length===0, det: {plan, corridos, fallas: fallas.slice(0, 12), nFallas: fallas.length, muestra: hechos.filter((_,i)=>i%9===0)}}; });
    await paso(cs, "AUD6H.H2 SEG_MEMO no guarda resultados viejos: el mismo producto cambia de resultado al agregar o quitar una alergia y al cambiar sus ingredientes, sin vaciar la memoria a mano",
      async ()=>{ const r = await corre(pag, "window.__memo6", []); return {ok: r.r0===true && r.r1===false && r.r2===false && r.r3===true, det: r}; });
    await paso(cs, "AUD6H.H3 la lectura guardada de una frase no queda vieja: «lehce» se lee como «leche»; si el vocabulario cambia (aparece un alimento «Lehce»), se vuelve a leer (ya no es un error de tipeo); al quitarlo, vuelve a «leche». Nadie puede modificar la lectura guardada",
      async ()=>{ const r = await corre(pag, "window.__ir6", []); return {ok: JSON.stringify(r.leido0)===JSON.stringify(["leche"]) && r.mutable===false && r.partesTras===r.partes0.length
        && r.leido1.length===0 && JSON.stringify(r.leido2)===JSON.stringify(["leche"]), det: r}; });
    } finally { await cierra(E); }
    return {checks: cs};
  }};
};
