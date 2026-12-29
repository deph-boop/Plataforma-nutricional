// AUDITORÍA 10 · BLOQUE D-1 (identidad del plan y nutrientes desconocidos: R21-AUD-09, R21-AUD-10). Datos SINTÉTICOS.
// Lo esperado sale de la REGLA del propietario y se escribió a mano ANTES de ejecutar (no se calcula con el código probado):
//  R21-AUD-09 · Receta sintética «qa21-r9»: 100 g de un alimento de 1.000 kcal y 80 g de proteína por 100 g → 1 porción = 1.000 kcal y
//    80 g. Plan A {porciones:1, ajuste:1} y plan B {porciones:1, ajuste:0,25} en los 7 almuerzos: la persona come 1.000/80 por día en A
//    y 250/20 en B (75 % menos). Las dos versiones son DISTINTAS, B frente a A tiene cobertura false (no null) y no pasa (ok false).
//    Cambian la versión: porciones 1 ↔ 0, comida individual de un integrante a otro, la receta cambiada con el mismo id (100 → 50 g),
//    individual sí/no, porciones protegidas, sobra de la casa, colación de proteína. NO la cambian: el orden de las claves, «1» por 1, ni
//    «fijo» (fijar una comida no cambia lo que se come).
//    Flujo real: armar con el botón (pl-si) una semana sin máximo; después la comida se cambia a ajuste 0,25 (como lo haría una
//    sustitución, una importación o una sincronización que trae otro ajuste) → el estado dice «plan cambiado» y la cobertura frente a la
//    referencia es false; usar una semana guardada que trae ese ajuste → lo mismo (copia independiente: cambiar la guardada después no
//    cambia el plan en uso).
//  R21-AUD-10 · Cobertura DESCONOCIDA (null) y ok false cuando falta un dato: todas las comidas sin kcal ni proteína; una sola comida sin
//    dato; proteína conocida y kcal no, y al revés; receta sin ingredientes; dato negativo («-100»); texto inválido («abc», «12abc»);
//    referencia completa y candidata incompleta, y al revés; perfil protegido con todo en 0 conocido (sin denominador); meta manual 0.
//    Control: dos semanas completas con los mismos totales → cobertura true, ok true, y la adecuación clínica sigue «no_validada».
//    Pantalla: con un alimento sin kcal en el plan, la tarjeta del plan dice «sin dato de algún alimento», muestra «≥» y el estado de
//    datos nutricionales es «incompletos». Cobertura conocida pero costo desconocido → presupuesto «incompleta», nunca aprobado.
export default h => {
  const {abre, paso, cierra} = h;
  const PREP = String.raw`
  window.__base10d = () => { __adulto(); S.prefs.franjas = ["Almuerzo"]; S.prefs.alergias = []; S.prefs.miembros = []; S.prefs.presupuesto = null; S.prefs.sinLimite = true; S.prefs.presMeses = {}; S.prefs.colProt = false;   // sin colación agregada: 7 almuerzos
    if(typeof sincronizaHogar==="function") sincronizaHogar();
    __alim({id:"qa21-k9", nombre:"Alimento QA21 nueve", cat:"Cereales", kcal:1000, prot:80, carb:10, gras:10, fib:1}); __precio("qa21-k9", 500, 1);
    __receta("qa21-r9", "Receta QA21 nueve", [{alim:"qa21-k9", g:100}], "Almuerzo");
    S.recetas = S.recetas.filter(r=>r.id==="qa21-r9" || r.id.startsWith("q10r-"));
    guardar("perfil","prefs","alimentos","precios","recetas"); };
  window.__sem10d = sl => { const p = {}; for(let d=0; d<7; d++) p[d+"|Almuerzo"] = Object.assign({}, sl); return p; };
  window.__al10d = (id, kcal, prot) => __alim({id, nombre: "Alimento " + id, cat:"Cereales", kcal, prot, carb:10, gras:5, fib:1});
  window.__vc10d = (a, b) => { const v = verificaCandidato({plan:a}, {plan:b}); return {cobertura: v.cobertura, tit: v.coberturaTitular, ok: v.ok, ref: v.coberturaRef, adec: v.adecuacionClinica, nut: v.nut && v.nut[0], motivos: v.motivos}; };
  window.__nul10d = () => { __base10d();
    __al10d("q10-n1", null, null); __al10d("q10-n2", null, null); __al10d("q10-k1", 600, 30); __al10d("q10-k2", 600, 30); __al10d("q10-pk", null, 30); __al10d("q10-kp", 600, null);
    __al10d("q10-neg", -100, 30); __al10d("q10-abc", "abc", 30); __al10d("q10-12abc", "12abc", 30); __al10d("q10-z1", 0, 0); __al10d("q10-z2", 0, 0);
    ["n1","n2","k1","k2","pk","kp","neg","abc","12abc","z1","z2"].forEach(x=>__receta("q10r-"+x, "Receta " + x, [{alim:"q10-"+x, g:100}], "Almuerzo"));
    S.recetas = S.recetas.filter(r=>r.id!=="q10r-vac").concat({id:"q10r-vac", nombre:"Receta vacía", porciones:1, ing:[], pasos:["Nada."], franja:["Almuerzo"]});
    guardar("alimentos","recetas"); };
  window.__s10d = (rA, rB) => { const p = {}; for(let d=0; d<7; d++) p[d+"|Almuerzo"] = {rec: d===0 && rB ? rB : rA, porciones:1}; return p; };
  window.__armar10d = async () => { SUBVISTA = null; ir("semana"); render(); document.querySelector("#armar-semana").click();
    for(let i=0; i<40 && !document.querySelector("#pl-si"); i++) await new Promise(r=>setTimeout(r, 25));
    document.querySelector("#pl-si").click();
    for(let i=0; i<200 && document.querySelector("#pl-si"); i++) await new Promise(r=>setTimeout(r, 25));
    await new Promise(r=>setTimeout(r, 50)); };
  window.__estado10d = () => { const e = estadoPlanActual(); return e ? {estado: e.estado, aprobado: !!e.aprobado, planCambiado: !!e.planCambiado, valido: e.valido, ep: e.estadosPlan} : null; };
  `;
  const prep = p => p.evaluate(P=>(0,eval)(P), PREP);
  return {
  async "AUD10D-R14"(nav, base){
    const cs = [];
    const E = await abre(nav, base); const {pag} = E; await prep(pag);
    const corre = fn => pag.evaluate(async f=>await (0,eval)("(" + f + ")")(), String(fn));
    const caso = async (nombre, fn, f) => paso(cs, nombre, async ()=>{ const r = await corre(fn); return {ok: !!f(r), det: r}; });
    try{
    await caso("AUD10.D9a (R21-AUD-09) plan A ajuste 1 frente a plan B ajuste 0,25 (la persona come la cuarta parte): versiones DISTINTAS; B frente a A: cobertura false (no null), ok false, B da 250 kcal y 20 g al día",
      `()=>{ __base10d(); const A = __sem10d({rec:"qa21-r9", porciones:1, ajuste:1}), B = __sem10d({rec:"qa21-r9", porciones:1, ajuste:0.25});
        return {vA: versionPlan(A), vB: versionPlan(B), vc: __vc10d(B, A)}; }`,
      r=>r.vA!==r.vB && r.vc.cobertura===false && r.vc.tit===false && r.vc.ok===false && r.vc.ref==="referencia_independiente" && r.vc.nut.k===250 && r.vc.nut.p===20);
    await caso("AUD10.D9b (R21-AUD-09) cambian la versión: porciones 1↔0, individual de un integrante a otro, receta cambiada con el mismo id (100→50 g), individual sí/no, porciones protegidas, sobra de la casa y colación de proteína",
      `()=>{ __base10d(); const v = sl => versionPlan(__sem10d(Object.assign({rec:"qa21-r9", porciones:1}, sl))); const o = {};
        o.p1 = v({}); o.p0 = v({porciones:0}); o.m1 = v({individual:true, para:"qa21-m1"}); o.m2 = v({individual:true, para:"qa21-m2"}); o.ind = v({individual:true});
        o.pp1 = v({porcionesProtegidas:1}); o.pp2 = v({porcionesProtegidas:2}); o.sc = v({sobraCasa:true}); o.pc = v({protCol:true});
        receta("qa21-r9").ing[0].g = 50; o.g50 = v({}); receta("qa21-r9").ing[0].g = 100; o.g100 = v({}); return o; }`,
      r=>r.p1!==r.p0 && r.m1!==r.m2 && r.ind!==r.p1 && r.pp1!==r.pp2 && r.sc!==r.p1 && r.pc!==r.p1 && r.g50!==r.g100 && r.g100===r.p1);
    await caso("AUD10.D9c (R21-AUD-09) control positivo: reordenar las claves, «1» en vez de 1 y fijar la comida NO cambian la versión; dos copias independientes iguales → «es la referencia» (no un falso «mantenida»)",
      `()=>{ __base10d(); const a = versionPlan(__sem10d({rec:"qa21-r9", porciones:1, ajuste:0.5})), b = versionPlan(__sem10d({ajuste:0.5, porciones:"1", rec:"qa21-r9"})), f = versionPlan(__sem10d({rec:"qa21-r9", porciones:1, ajuste:0.5, fijo:true}));
        const A = __sem10d({rec:"qa21-r9", porciones:1}), C = JSON.parse(JSON.stringify(A)); return {a, b, f, vc: __vc10d(A, C)}; }`,
      r=>r.a===r.b && r.a===r.f && r.vc.ref==="es_la_referencia" && r.vc.cobertura===null);
    await caso("AUD10.D9d (R21-AUD-09) flujo real: armar con el botón y luego cambiar las comidas a ajuste 0,25 (como una sustitución, importación o sincronización con otro ajuste) → plan cambiado, cobertura frente a la referencia false, no aprobado; al volver a ajuste 1 queda como antes",
      `async ()=>{ __base10d(); S.plan = {}; guardar("plan"); await __armar10d(); const antes = __estado10d(), plan0 = JSON.parse(JSON.stringify(S.plan));
        Object.values(S.plan).forEach(s=>{ if(s && s.rec) s.ajuste = 0.25; }); guardar("plan"); const despues = __estado10d();
        S.plan = plan0; guardar("plan"); const vuelta = __estado10d(); return {n: Object.keys(plan0).length, antes, despues, vuelta}; }`,
      r=>r.n===7 && r.antes && !r.antes.planCambiado && r.despues && r.despues.planCambiado && r.despues.ep.cobertura===false && !r.despues.aprobado && r.vuelta && !r.vuelta.planCambiado);
    await caso("AUD10.D9e (R21-AUD-09) semana guardada con ajuste 0,25 usada con el botón real «Usar» → se evalúa la semana recuperada (cobertura false, no aprobada); la guardada es una COPIA: cambiarla después no cambia el plan en uso",
      `async ()=>{ __base10d(); S.plan = {}; guardar("plan"); await __armar10d(); const ref = JSON.parse(JSON.stringify(S.plan));
        Object.values(S.plan).forEach(s=>{ if(s && s.rec) s.ajuste = 0.25; }); guardaSemana(); S.plan = ref; guardar("plan"); revalidaPlan("qa");
        const w = semanasG()[0]; SUBVISTA = null; ir("semana"); render(); const b = document.querySelector('[data-sem-usa="' + w.id + '"]'); if(!b) return {sinBoton: true};
        b.click(); await new Promise(r=>setTimeout(r, 30)); const ok = [...document.querySelectorAll(".modal button, #modal button")].find(x=>/Reemplazar/.test(x.textContent)); if(ok) ok.click(); await new Promise(r=>setTimeout(r, 30));
        const e = __estado10d(), aj = Object.values(S.plan).map(s=>s.ajuste); w.plan["0|Almuerzo"].ajuste = 1; const aj2 = S.plan["0|Almuerzo"].ajuste;
        return {e, aj, aj2, boton: !!ok}; }`,
      r=>r.boton && r.aj.length===7 && r.aj.every(x=>x===0.25) && r.aj2===0.25 && r.e && r.e.ep.cobertura===false && !r.e.aprobado);
    await caso("AUD10.D10a (R21-AUD-10) cobertura DESCONOCIDA (null) y ok false: todo sin kcal ni proteína; una comida sin dato; kcal sin dato; proteína sin dato; receta vacía; kcal −100; «abc»; «12abc»",
      `()=>{ __nul10d(); const k = "q10r-k1"; return {todo: __vc10d(__s10d("q10r-n2"), __s10d("q10r-n1")), una: __vc10d(__s10d("q10r-k2", "q10r-n2"), __s10d(k)),
        kcal: __vc10d(__s10d("q10r-pk"), __s10d(k)), prot: __vc10d(__s10d("q10r-kp"), __s10d(k)), vacia: __vc10d(__s10d("q10r-k2", "q10r-vac"), __s10d(k)),
        neg: __vc10d(__s10d("q10r-k2", "q10r-neg"), __s10d(k)), abc: __vc10d(__s10d("q10r-k2", "q10r-abc"), __s10d(k)), x12: __vc10d(__s10d("q10r-k2", "q10r-12abc"), __s10d(k))}; }`,
      r=>Object.values(r).every(x=>x.cobertura===null && x.tit===null && x.ok===false && x.ref==="referencia_independiente"));
    await caso("AUD10.D10b (R21-AUD-10) referencia y candidata con distinta completitud (las dos direcciones) → null; perfil protegido con todo en 0 conocido (sin denominador) → null, no 100 %; meta manual 0 → null",
      `()=>{ __nul10d(); const o = {}; o.candInc = __vc10d(__s10d("q10r-k2", "q10r-n2"), __s10d("q10r-k1")); o.refInc = __vc10d(__s10d("q10r-k2"), __s10d("q10r-k1", "q10r-n1"));
        S.perfil.etapa = "embarazo"; guardar("perfil"); o.prot = __vc10d(__s10d("q10r-z2"), __s10d("q10r-z1")); o.seg = !!metas().seguro;
        S.perfil.etapa = ""; S.perfil.kcalManual = "0"; S.perfil.protManual = "0"; guardar("perfil"); o.meta0 = __vc10d(__s10d("q10r-k2"), __s10d("q10r-k1"));
        S.perfil.kcalManual = null; S.perfil.protManual = null; guardar("perfil"); return o; }`,
      r=>r.seg && ["candInc","refInc","prot","meta0"].every(k=>r[k].cobertura===null && r[k].ok===false));
    await caso("AUD10.D10c (R21-AUD-10) control positivo: dos semanas completas con los mismos totales (recetas distintas) → cobertura true, ok true; la adecuación clínica sigue «no_validada»",
      `()=>{ __nul10d(); return __vc10d(__s10d("q10r-k2"), __s10d("q10r-k1")); }`,
      r=>r.cobertura===true && r.tit===true && r.ok===true && r.adec==="no_validada" && r.nut.k===600 && r.nut.p===30);
    // el planificador puede traer recetas del recetario: la receta sin kcal se pone a mano en todas las comidas (como un cambio de la persona)
    await caso("AUD10.D10d (R21-AUD-10) pantalla: semana armada y luego todas sus comidas cambiadas a una receta sin kcal → estado de datos nutricionales «incompletos», la tarjeta lo dice y marca «≥»; nunca aprobado. Control: con una receta completa dice «completos» y sin «≥»",
      `async ()=>{ __nul10d(); S.plan = {}; guardar("plan"); await __armar10d(); Object.values(S.plan).forEach(s=>{ if(s && s.rec){ s.rec = "q10r-pk"; delete s.ajuste; } }); guardar("plan");
        const e1 = __estado10d(); SUBVISTA = null; ir("semana"); render(); const t1 = (document.querySelector("#resumen-plan")||{}).innerText || ""; const d1 = (document.querySelector("[data-estados-plan]")||{dataset:{}}).dataset.nutrientes;
        Object.values(S.plan).forEach(s=>{ if(s && s.rec) s.rec = "q10r-k1"; }); guardar("plan");
        const e2 = __estado10d(); render(); const t2 = (document.querySelector("#resumen-plan")||{}).innerText || ""; const d2 = (document.querySelector("[data-estados-plan]")||{dataset:{}}).dataset.nutrientes;
        return {e1, d1, t1: t1.slice(0, 900), e2, d2, t2: t2.slice(0, 900)}; }`,
      r=>r.e1 && r.e1.ep.datosNutricionales==="incompletos" && r.d1==="incompletos" && /sin dato de algún alimento/.test(r.t1) && /≥ \d+ kcal/.test(r.t1) && !r.e1.aprobado
        && r.e2 && r.e2.ep.datosNutricionales==="completos" && r.d2==="completos" && !/≥ \d+ kcal/.test(r.t2));
    await caso("AUD10.D10e (R21-AUD-10) dimensiones separadas: semana completa y segura con cobertura conocida pero un precio DESCONOCIDO y máximo $100.000 → presupuesto «incompleta», no aprobada; adecuación UNKNOWN",
      `async ()=>{ __nul10d(); S.recetas = S.recetas.filter(r=>r.id==="q10r-k1"); S.precios = S.precios.filter(p=>p.alim!=="q10-k1"); guardar("recetas","precios");
        S.prefs.presupuesto = 100000; S.prefs.sinLimite = false; guardar("prefs"); S.plan = {}; guardar("plan"); await __armar10d();
        Object.values(S.plan).forEach(s=>{ if(s && s.rec){ s.rec = "q10r-k1"; delete s.ajuste; } }); S.despensa = []; guardar("plan","despensa"); COMPRA_MEMO = null; return __estado10d(); }`,
      r=>r && r.ep.economico==="incompleta" && !r.aprobado && r.ep.adecuacion==="UNKNOWN" && r.ep.datosNutricionales==="completos" && r.ep.seguridad===true);
    }catch(e){ cs.push({nombre:"error del grupo AUD10D", ok:false, clase:"FAIL", detalle:String(e && e.message || e).slice(0, 500)}); }
    const errores = E.errores.slice(); await cierra(E);
    cs.push({nombre:"AUD10D sin errores de página", ok: !errores.length, clase: errores.length ? "FAIL" : "PASS", detalle: errores.slice(0, 3)});
    return {checks: cs};
  }};
};
