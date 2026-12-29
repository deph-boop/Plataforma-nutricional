// AUDITORÍA 9 · BLOQUE C (R20-AUD-15/16/17): nutrición y hogares mixtos. Lo esperado sale de la regla del propietario y de
// cuentas hechas a mano, no del código:
//   · la suficiencia de NADIE se reduce por precio: tampoco la de los integrantes protegidos (embarazo, menores), que no tienen
//     metas y cuya referencia es la semana armada SIN presión de precio (por día, calorías y proteína, tolerancias de siempre:
//     2 % y 1 %);
//   · a un integrante protegido no se le aplican metas ni déficits automáticos (ni los del titular): su porción es la general
//     de cada receta (1; 0,6 si tiene menos de 12 años), y tampoco se le estima el costo con las metas de otro;
//   · una semana comparada consigo misma NO tiene «cobertura mantenida» (no hay referencia independiente: queda sin dato), y una
//     comparación cuyo insumo cambió (receta, precio, plan) deja de presentarse como vigente.
// Datos SINTÉTICOS. Alimentos: Pechuga QA9C 100 kcal y 8 g de proteína por 100 g ($10.000 el kg); Fideos QA9C 100 kcal y 4 g
// ($1.000 el kg); Pechuga QA9C cara, igual a la primera ($20.000 el kg). Recetas de 1 porción con 1.000 g: «alta» 1.000 kcal y
// 80 g de proteína por porción; «baja» 1.000 kcal y 40 g; «alta2» igual que «alta». Hogar: titular adulto (metas fijadas a mano:
// 1.000 kcal y 40 g, una sola comida al día) + integrante con embarazo (porción 1) + niño de 8 años (porción 0,6) = 2,6 porciones.
// Reloj fijo: lunes 2027-01-04.
export default h => {
  const {abre, paso, cierra} = h;
  const PREP = String.raw`
  window.__hc9 = async (o) => { o = o || {}; __adulto();
    Object.assign(S.perfil, {objetivo: o.obj || "mantener", kcalManual: o.kcal===undefined ? "1000" : o.kcal, protManual: o.prot===undefined ? "40" : o.prot, fuerza:"no", etapa:""}, o.perfil || {});
    S.prefs.franjas = ["Almuerzo"]; S.prefs.alergias = []; S.prefs.estilo = ""; S.prefs.disgustos = []; S.prefs.evitar = []; S.prefs.bienvenida = {hecho:true};
    S.prefs.equipos = ["Cocina a gas","Sartén","Olla","Refrigerador","Hervidor","Horno","Congelador"];
    const emb = {id:"qa9c-emb", nombre:"Integrante QA9C A", edad:30, sexo:"M", peso:65, etapa:"embarazo", alergias:[], excluye:[]},
          nin = {id:"qa9c-nin", nombre:"Integrante QA9C B", edad:8, sexo:"H", peso:28, alergias:[], excluye:[]};
    S.prefs.miembros = o.solo ? [] : [{id:"titular", titular:true}, emb, nin].concat(o.extra || []);
    if(typeof sincronizaHogar==="function") sincronizaHogar(); if(o.solo){ S.prefs.hogar = {adultos:1, adolescentes:0, ninos:0}; S.prefs.personas = 1; }
    if(!window.__hc9listo){ await new Promise(ok=>preparaPlanificador(ok)); window.__hc9listo = true; }
    S.alimentos = S.alimentos.filter(a=>!/^qa9c-/.test(a.id)).concat({id:"qa9c-p", nombre:"Pechuga QA9C", cat:"Carnes", kcal:100, prot:8, carb:0, gras:2, fib:0},
      {id:"qa9c-f", nombre:"Fideos QA9C", cat:"Cereales", kcal:100, prot:4, carb:20, gras:0, fib:0}, {id:"qa9c-q", nombre:"Pechuga QA9C cara", cat:"Carnes", kcal:100, prot:8, carb:0, gras:2, fib:0});
    const R = {alta: {id:"qa9c-alta", nombre:"Plato QA9C proteico", porciones:1, ing:[{alim:"qa9c-p", g:1000}], pasos:["Cocer."], franja:["Almuerzo"], momento:"almuerzo"},
      baja: {id:"qa9c-baja", nombre:"Plato QA9C económico", porciones:1, ing:[{alim:"qa9c-f", g:1000}], pasos:["Cocer."], franja:["Almuerzo"], momento:"almuerzo"},
      alta2: {id:"qa9c-alta2", nombre:"Plato QA9C proteico caro", porciones:1, ing:[{alim:"qa9c-q", g:1000}], pasos:["Cocer."], franja:["Almuerzo"], momento:"almuerzo"}};
    S.recetas = (o.recetas || ["alta","baja"]).map(k=>R[k]);
    S.precios = S.precios.filter(p=>!/^qa9c-/.test(p.alim)).concat({id:"qa9c-pp", alim:"qa9c-p", tienda:"Jumbo", tipo:"pag", precio:10000, cant:1, unidad:"kg", fecha:hoyISO()},
      {id:"qa9c-pf", alim:"qa9c-f", tienda:"Jumbo", tipo:"pag", precio:1000, cant:1, unidad:"kg", fecha:hoyISO()}, {id:"qa9c-pq", alim:"qa9c-q", tienda:"Jumbo", tipo:"pag", precio:20000, cant:1, unidad:"kg", fecha:hoyISO()});
    S.prefs.gastos = []; S.compras = {marcados:[], quitados:[], compromisos:[]}; S.despensa = []; S.plan = {}; S.prefs.presOrigen = null; delete S.prefs.ultimoPlan;
    S.prefs.sinLimite = o.pres==="sin_limite"; S.prefs.presupuesto = o.pres==="sin_limite" ? null : o.pres===undefined ? 50000 : o.pres;
    guardar("perfil","prefs","alimentos","recetas","precios","compras","plan","despensa"); COMPRA_MEMO = null; if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); };
  window.__arma9c = () => { const r = planificaSemana("equilibrado"); S.plan = r.plan; S.prefs.ultimoPlan = anotaCaja(r.resumen); guardar("plan","prefs"); COMPRA_MEMO = null; return r; };
  window.__sem9c = (rec, por) => Object.fromEntries([0,1,2,3,4,5,6].map(d=>[d + "|Almuerzo", {rec: typeof rec==="function" ? rec(d) : rec, porciones: por}]));
  // lo que ve la persona en la tarjeta del resumen y en sus atributos
  window.__res9c = () => { const d = document.createElement("div"); d.innerHTML = textoResumenPlan(S.prefs.ultimoPlan) || ""; const e = estadoPlanActual() || {}, q = d.querySelector("[data-estados-plan]");
    return {txt: d.textContent.replace(/\s+/g, " "), ep: e.estadosPlan || null, valido: e.valido ?? null, dataset: q ? Object.assign({}, q.dataset) : null}; };
  // cambio de una comida por la ruta REAL (Semana → la comida → elegir receta → Guardar)
  window.__cambia9c = async (dia, rec) => { cierraModal(); modalCambiar(dia, "Almuerzo"); await new Promise(r=>setTimeout(r, 40)); const s = document.querySelector("#sl-rec");
    if(!s || ![...s.options].some(x=>x.value===rec)) { cierraModal(); return {ok:false, motivo:"sin opción"}; } s.value = rec; document.querySelector("#sl-guardar").click(); await new Promise(r=>setTimeout(r, 40)); return {ok:true, plan: S.plan[dia+"|Almuerzo"]}; };
  window.__menu9c = () => new Promise(ok=>{ cierraModal(); modalMenuBarato(); let t = 0; const iv = setInterval(()=>{ const e = document.querySelector("#modal [data-mb-estado]"), m = document.querySelector("#modal");
    if(e || ++t > 300){ clearInterval(iv); const r = {estado: e ? e.dataset.mbEstado : null, compra: e ? e.dataset.mbCompra : null, texto: e ? e.textContent.replace(/\s+/g, " ") : (m ? m.innerText.replace(/\s+/g, " ").slice(0, 300) : "")}; cierraModal(); ok(r); } }, 100); });
  `;
  const prep = p => p.evaluate(P=>(0,eval)(P), PREP);
  // ── valores esperados calculados A MANO (no con funciones de la app) ──
  // nutrientes por porción de cada receta: 1.000 g × (kcal, proteína) por 100 g
  const NUT = {"qa9c-alta": [1000, 80], "qa9c-baja": [1000, 40], "qa9c-alta2": [1000, 80]};
  // parte de cada protegido en una comida de P porciones preparadas: primero el integrante con embarazo (1), después el niño (0,6)
  const parte = P => { const e = Math.min(1, P), c = Math.min(0.6, Math.max(0, P - 1)); return {emb: e, nin: c}; };
  const prot9 = plan => [0,1,2,3,4,5,6].map(d=>{ const s = plan[d + "|Almuerzo"]; if(!s || !NUT[s.rec]) return {emb:[0,0], nin:[0,0]};
    const [k, p] = NUT[s.rec], q = parte(Number(s.porciones)); return {emb: [k*q.emb, p*q.emb], nin: [k*q.nin, p*q.nin]}; });
  // la regla del propietario, por día y por integrante protegido: no menos que la semana sin presión de precio (2 % kcal, 1 % proteína)
  const noBaja = (cand, ref) => { const a = prot9(cand), b = prot9(ref), malos = [];
    a.forEach((x, d)=>["emb","nin"].forEach(m=>{ if(x[m][0] < b[d][m][0]*0.98 - 1e-9) malos.push(d + ":" + m + ":kcal"); if(x[m][1] < b[d][m][1]*0.99 - 1e-9) malos.push(d + ":" + m + ":prot"); }));
    return malos; };
  return {
  async "AUD9C-R20"(nav, base){
    const cs = [], act = {};
    const E = await abre(nav, base); const {pag, errores} = E; await prep(pag);
    const ev = (fn, arg) => pag.evaluate(fn, arg);
    try{
    // ── R20-AUD-15: suficiencia de los integrantes protegidos ──
    await paso(cs, "AUD9C.15a (R20-AUD-15) hogar mixto (titular + embarazo + niño, 2,6 porciones): una semana «baja» (misma energía, MITAD de proteína) frente a la semana «alta» NO pasa la revisión: al integrante con embarazo le bajan de 80 a 40 g de proteína al día y al niño de 48 a 24 g, aunque al titular (meta 40 g) le alcance; el motivo no nombra a nadie",
      async ()=>{ const r = await ev(async ()=>{ await __hc9(); const v = verificaCandidato({plan: __sem9c("qa9c-baja", 2.6)}, {plan: __sem9c("qa9c-alta", 2.6)});
          return {ok: v.ok, cobertura: v.cobertura, motivos: v.motivos}; }); act.a15 = r;
        return {ok: r.ok===false && (r.motivos||[]).some(m=>/integrante/.test(m)) && !(r.motivos||[]).some(m=>/QA9C|embarazo|niño/i.test(m)), det: r}; });
    await paso(cs, "AUD9C.15b control: la semana «alta» frente a una que alterna «baja» y «alta» (a nadie le baja nada) SÍ pasa, y con el titular SOLO (sin integrantes) la semana «baja» también pasa (su meta de 40 g se cumple): la regla nueva es la de los integrantes, no un rechazo general",
      async ()=>{ const r = await ev(async ()=>{ await __hc9(); const alterna = __sem9c(d=>d%2 ? "qa9c-alta" : "qa9c-baja", 2.6);
          const v = verificaCandidato({plan: __sem9c("qa9c-alta", 2.6)}, {plan: alterna});
          await __hc9({solo:true}); const w = verificaCandidato({plan: __sem9c("qa9c-baja", 1)}, {plan: __sem9c("qa9c-alta", 1)});
          return {mixto: {ok: v.ok, cobertura: v.cobertura, motivos: v.motivos}, solo: {ok: w.ok, cobertura: w.cobertura, motivos: w.motivos}}; }); act.b15 = r;
        return {ok: r.mixto.ok===true && r.mixto.cobertura===true && r.solo.ok===true && r.solo.cobertura===true, det: r}; });
    await paso(cs, "AUD9C.15c (R20-AUD-15, planificador real) máximo $50.000: la semana que se usa no le baja a ningún integrante protegido, ningún día, las calorías ni la proteína de la semana armada sin presión de precio (cuentas a mano con las porciones del plan) y ninguna comida tiene menos de 2,6 porciones",
      async ()=>{ const r = await ev(async ()=>{ await __hc9(); const x = __arma9c(); const ref = x.resumen.referenciaLibre && x.resumen.referenciaLibre.plan;
          return {plan: x.plan, ref, usada: x.resumen.contratoFinal && x.resumen.contratoFinal.usada}; }); act.c15 = {usada: r.usada, plan: r.plan, ref: r.ref};
        const malos = r.ref ? noBaja(r.plan, r.ref) : ["sin semana de referencia"], por = Object.values(r.plan).filter(s=>s && s.rec).map(s=>Number(s.porciones));
        return {ok: !malos.length && por.length===7 && por.every(p=>p >= 2.6 - 1e-9), det: {malos, por, usada: r.usada}}; });
    await paso(cs, "AUD9C.15d (R20-AUD-15) máximo $5.000 (no alcanza): la semana NO se recorta para cuadrar: 7 comidas de 2,6 porciones o más, a ningún protegido le baja nada frente a la semana sin presión y el resumen dice que se pasa del máximo",
      async ()=>{ const r = await ev(async ()=>{ await __hc9({pres:5000}); const x = __arma9c(); const t = __res9c();
          return {plan: x.plan, ref: x.resumen.referenciaLibre && x.resumen.referenciaLibre.plan, txt: t.txt.slice(0, 600)}; }); act.d15 = r;
        const malos = r.ref ? noBaja(r.plan, r.ref) : [], por = Object.values(r.plan).filter(s=>s && s.rec).map(s=>Number(s.porciones));
        return {ok: !malos.length && por.length===7 && por.every(p=>p >= 2.6 - 1e-9) && /sobre el máximo|supera/.test(r.txt), det: {malos, por, txt: r.txt}}; });
    // ── R20-AUD-16: sin metas ni déficits automáticos para los protegidos ──
    // regla documentada del planificador (factorDia): el factor del titular es su meta ÷ las kcal del día, en cuartos y entre 0,75 y 1,5
    // → 500 ÷ 1.000 = 0,5 → 0,75. Esperado a mano: 1 + 0,6 (protegidos, EXACTOS) + 1 × 0,75 (titular) = 2,35 porciones por comida.
    await paso(cs, "AUD9C.16a (R20-AUD-16) el titular fija 500 kcal (su propio déficit: factor 0,75, el mínimo del planificador): cada comida lleva 2,35 porciones (1 + 0,6 de los protegidos EXACTAS + 0,75 del titular) y el reparto da 1 al integrante con embarazo y 0,6 al niño: el déficit del titular no llega a ellos",
      async ()=>{ const r = await ev(async ()=>{ await __hc9({kcal:"500", prot:"20", pres:"sin_limite"}); const x = __arma9c();
          const s0 = Object.values(x.plan).filter(s=>s && s.rec); return {por: s0.map(s=>s.porciones), rep: repartoComida(s0[0], "Almuerzo").map(y=>[y.id, y.porcion])}; }); act.a16 = r;
        const rep = Object.fromEntries(r.rep);
        return {ok: r.por.length===7 && r.por.every(p=>Math.abs(p - 2.35) < 1e-9) && rep["qa9c-emb"]===1 && rep["qa9c-nin"]===0.6 && rep["titular"]===0.75, det: r}; });
    await paso(cs, "AUD9C.16b (R20-AUD-16) la TITULAR tiene embarazo, con objetivo «bajar» y 800 kcal escritas, y en el hogar hay otro adulto: no se calculan metas ni déficit para nadie (porciones generales: 1 + 1 + 0,6 + 1 = 3,6 en cada comida) y el resumen no muestra «meta 800»",
      async ()=>{ const r = await ev(async ()=>{ await __hc9({obj:"bajar", kcal:"800", prot:"30", perfil:{sexo:"M", etapa:"embarazo"}, pres:"sin_limite",
            extra:[{id:"qa9c-adu", nombre:"Integrante QA9C C", edad:40, sexo:"H", peso:80, alergias:[], excluye:[]}]});
          const x = __arma9c(); const t = __res9c(); return {seguro: !!metas().seguro, por: Object.values(x.plan).filter(s=>s && s.rec).map(s=>s.porciones), txt: t.txt.slice(0, 900)}; }); act.b16 = r;
        return {ok: r.seguro && r.por.length===7 && r.por.every(p=>Math.abs(p - 3.6) < 1e-9) && !/meta 800|800 kcal/.test(r.txt) && /No calculamos metas/.test(r.txt), det: r}; });
    await paso(cs, "AUD9C.16c (R20-AUD-16) el titular tiene 15 años, objetivo «bajar» y 800 kcal escritas: sin metas ni déficit (porciones generales 2,6 en cada comida) y sin «meta 800» en el resumen",
      async ()=>{ const r = await ev(async ()=>{ await __hc9({obj:"bajar", kcal:"800", prot:"30", perfil:{edad:15, peso:55, estatura:165}, pres:"sin_limite"});
          const x = __arma9c(); const t = __res9c(); return {seguro: !!metas().seguro, por: Object.values(x.plan).filter(s=>s && s.rec).map(s=>s.porciones), txt: t.txt.slice(0, 900)}; }); act.c16 = r;
        return {ok: r.seguro && r.por.length===7 && r.por.every(p=>Math.abs(p - 2.6) < 1e-9) && !/meta 800|800 kcal/.test(r.txt), det: r}; });
    await paso(cs, "AUD9C.16d (R20-AUD-16) menú simple de menor costo con integrantes protegidos: la compra del hogar NO se estima dándoles el menú de las metas del titular; lo conocido es la parte del titular (la misma cifra que con el titular solo) y el resto queda «sin estimar»: «al menos», nunca «apto»",
      async ()=>{ const r = await ev(async ()=>{ await __hc9({kcal:"1800", prot:"80"}); const m = await __menu9c(); await __hc9({kcal:"1800", prot:"80", solo:true}); const s = await __menu9c(); return {mixto: m, solo: s}; }); act.d16 = r;
        const ok = r.solo.estado!=null && r.solo.compra!=="" && r.mixto.estado!=null && r.mixto.estado!=="apto" && r.mixto.compra===r.solo.compra && /al menos/.test(r.mixto.texto) && /sin estimar/.test(r.mixto.texto);
        return {ok, det: r}; });
    // ── R20-AUD-17: comparación consigo misma y comparaciones obsoletas ──
    await paso(cs, "AUD9C.17a (R20-AUD-17) «sin límite» (no hay presión de precio): la semana armada ES su propia referencia, así que su «cobertura mantenida» queda SIN DATO (null), no «sí»; la revisión del plan se pasa igual",
      async ()=>{ const r = await ev(async ()=>{ await __hc9({solo:true, pres:"sin_limite"}); const x = __arma9c(); const t = __res9c(); const v = x.resumen.contratoFinal && x.resumen.contratoFinal.verificacion;
          return {usada: x.resumen.contratoFinal && x.resumen.contratoFinal.usada, vCob: v ? v.cobertura : "sin verificación", vOk: v ? v.ok : null, ep: t.ep, valido: t.valido}; }); act.a17 = r;
        return {ok: r.vCob===null && r.vOk===true && r.ep && r.ep.cobertura===null && r.ep.coberturaRef==="es_la_referencia" && r.valido===true, det: r}; });
    await paso(cs, "AUD9C.17b (R20-AUD-17) una semana hecha a mano (sin planificador, revalidada): no hay referencia independiente → cobertura SIN DATO («sin_referencia»), y el resumen no dice «No reduje las porciones» ni muestra una «Referencia sin presión de precio»",
      async ()=>{ const r = await ev(async ()=>{ await __hc9({solo:true}); S.plan = __sem9c("qa9c-alta", 1); guardar("plan"); revalidaPlan("qa9c"); const t = __res9c(); return {ep: t.ep, valido: t.valido, txt: t.txt}; }); act.b17 = {ep: r.ep, valido: r.valido};
        return {ok: r.ep && r.ep.cobertura===null && r.ep.coberturaRef==="sin_referencia" && r.valido===true && !/No reduje las porciones/.test(r.txt) && !/Referencia sin presión de precio/.test(r.txt), det: {ep: r.ep, txt: r.txt.slice(0, 500)}}; });
    await paso(cs, "AUD9C.17c control (referencia independiente): «sin límite», titular solo, recetas «alta», «alta2» (los mismos nutrientes) y «baja»; después la persona cambia el lunes por otra receta «alta» por la ruta real (Semana → comida → Guardar): ahora SÍ hay una semana distinta de su referencia y no pierde nada frente a ella → cobertura «sí» («referencia_independiente»)",
      async ()=>{ const r = await ev(async ()=>{ await __hc9({solo:true, pres:"sin_limite", recetas:["alta","alta2","baja"]}); __arma9c(); const p0 = JSON.parse(JSON.stringify(S.plan));
          const nuevo = p0["0|Almuerzo"] && p0["0|Almuerzo"].rec==="qa9c-alta2" ? "qa9c-alta" : "qa9c-alta2";
          const c1 = await __cambia9c(0, nuevo); const t1 = __res9c(); return {c1: c1.ok, ep1: t1.ep, rec0: p0["0|Almuerzo"] && p0["0|Almuerzo"].rec, nuevo}; }); act.c17 = r;
        // el lunes pasa a una receta «alta» (80 g): igual o más que cualquier receta del lunes de la referencia → no pierde nada
        return {ok: r.c1 && r.ep1 && r.ep1.cobertura===true && r.ep1.coberturaRef==="referencia_independiente", det: r}; });
    await paso(cs, "AUD9C.17d (R20-AUD-17, insumo cambiado) tras armar con presión de precio ($50.000) en el hogar mixto, se CAMBIAN los nutrientes de un ingrediente de la referencia (pechuga: 8 → 6 g de proteína): la comparación con la referencia deja de estar vigente (cobertura sin dato, «referencia_no_vigente») y el resumen ya no dice «No reduje las porciones»",
      async ()=>{ const r = await ev(async ()=>{ await __hc9(); const x = __arma9c(); const antes = __res9c();
          const a = S.alimentos.find(y=>y.id==="qa9c-p"); a.prot = 6; guardar("alimentos"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); COMPRA_MEMO = null;
          const t = __res9c(); return {usada: x.resumen.contratoFinal && x.resumen.contratoFinal.usada, refUsaAlta: Object.values((x.resumen.referenciaLibre||{}).plan||{}).some(s=>s.rec==="qa9c-alta"),
            epAntes: antes.ep, ep: t.ep, noRedujeAntes: /No reduje las porciones/.test(antes.txt), txt: t.txt.slice(0, 900)}; }); act.d17 = r;
        return {ok: r.refUsaAlta && r.ep && r.ep.cobertura===null && r.ep.coberturaRef==="referencia_no_vigente" && !/No reduje las porciones/.test(r.txt), det: r}; });
    // costo a mano: pechuga $10.000 el kg (10 $/g), fideos $1.000 → $3.000 el kg; «Pagas hoy» con envases de 1 kg enteros
    const fmt = v => "$" + String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    const mano = (plan, pf) => { let gP = 0, gF = 0; Object.values(plan).forEach(s=>{ if(!s || !s.rec) return; const g = 1000*Number(s.porciones); if(s.rec==="qa9c-alta") gP += g; else if(s.rec==="qa9c-baja") gF += g; });
      return {caja: Math.round(gP*10 + gF*pf/1000), compra: Math.ceil(gP/1000 - 1e-9)*10000 + Math.ceil(gF/1000 - 1e-9)*pf}; };
    await paso(cs, "AUD9C.17e (R20-AUD-17, precio cambiado) tras armar la semana del hogar mixto ($50.000), el kilo de fideos sube de $1.000 a $3.000: el resumen muestra el costo de AHORA («Esta semana» y «Pagas hoy», calculados a mano con las porciones del plan), no el del momento de armar; la comparación nutricional no depende del precio y no cambia",
      async ()=>{ const r = await ev(async ()=>{ await __hc9(); __arma9c(); const antes = __res9c(); S.precios.find(p=>p.id==="qa9c-pf").precio = 3000; guardar("precios"); COMPRA_MEMO = null;
          const t = __res9c(); return {plan: JSON.parse(JSON.stringify(S.plan)), epAntes: antes.ep, ep: t.ep, antes: antes.txt.slice(0, 700), txt: t.txt.slice(0, 700)}; });
        const m1 = mano(r.plan, 1000), m2 = mano(r.plan, 3000); act.e17 = {m1, m2, epAntes: r.epAntes, ep: r.ep};
        const muestra = (t, m) => t.includes("Esta semana: " + fmt(m.caja)) && t.includes("Pagas hoy (envases completos): " + fmt(m.compra));
        return {ok: muestra(r.antes, m1) && muestra(r.txt, m2) && !!r.ep && !!r.epAntes && r.ep.cobertura===r.epAntes.cobertura && r.ep.coberturaRef===r.epAntes.coberturaRef, det: {m1, m2, antes: r.antes, txt: r.txt}}; });
    await paso(cs, "AUD9C.17f (R20-AUD-17, plan editado) titular solo (metas 1.000 kcal y 80 g), semana de 7 almuerzos «alta»; la persona cambia el lunes por «baja» por la ruta real: la estimación del resumen es la de la semana ACTUAL (6 × 80 g + 40 g = 520 g → 74 g de proteína al día; 1.000 kcal todos los días), no la de cuando se armó (80 g)",
      async ()=>{ const r = await ev(async ()=>{ await __hc9({solo:true, kcal:"1000", prot:"80", pres:"sin_limite", recetas:["alta"]}); __arma9c(); const recs = Object.values(S.plan).map(s=>s.rec + "×" + s.porciones);
          S.recetas = S.recetas.concat({id:"qa9c-baja", nombre:"Plato QA9C económico", porciones:1, ing:[{alim:"qa9c-f", g:1000}], pasos:["Cocer."], franja:["Almuerzo"], momento:"almuerzo"}); guardar("recetas");
          const antes = __res9c(); const c = await __cambia9c(0, "qa9c-baja"); const t = __res9c(); return {recs, c: c.ok, antes: antes.txt.slice(0, 900), txt: t.txt.slice(0, 900)}; }); act.f17 = r;
        const todasAlta = r.recs.length===7 && r.recs.every(x=>x==="qa9c-alta×1");
        return {ok: todasAlta && r.c && /80 g proteína \(meta 80\)/.test(r.antes) && /1000 kcal \(meta 1000/.test(r.txt) && /74 g proteína \(meta 80\)/.test(r.txt), det: r}; });
    await paso(cs, "AUD9C.17g (R20-AUD-17, comparación de costo) titular solo, máximo $20.000, los fideos SIN precio: el resumen dice que la comparación de costo es INCONCLUSA (la semana usada: 3 almuerzos «alta» = 3 kg × $10.000 = al menos $30.000 + 1 ingrediente sin precio); un guardado que no toca costos NO la invalida (control); al anotar el precio de los fideos ($1.000 el kg) la comparación deja de mostrarse (sus cifras ya no son las de ahora) y «Esta semana» pasa a 3 × $10.000 + 4 × $1.000 = $34.000",
      async ()=>{ const r = await ev(async ()=>{ await __hc9({solo:true, pres:20000}); S.precios = S.precios.filter(p=>p.id!=="qa9c-pf"); guardar("precios"); COMPRA_MEMO = null; const x = __arma9c();
          const cc = () => { const m = /data-comparacion-costo="(\w+)"/.exec(textoResumenPlan(S.prefs.ultimoPlan) || ""); return m ? m[1] : null; };
          const nota = () => { const d = document.createElement("div"); d.innerHTML = textoResumenPlan(S.prefs.ultimoPlan) || ""; const el = d.querySelector("[data-comparacion-costo]"); return el ? el.textContent.replace(/\s+/g, " ") : null; };
          const t1 = nota(), c1 = cc(); guardar("prefs"); const c2 = cc();
          S.precios = S.precios.concat({id:"qa9c-pf", alim:"qa9c-f", tienda:"Jumbo", tipo:"pag", precio:1000, cant:1, unidad:"kg", fecha:hoyISO()}); guardar("precios"); COMPRA_MEMO = null;
          const c3 = cc(), t3 = __res9c().txt; return {recs: Object.values(x.plan).filter(s=>s && s.rec).map(s=>s.rec + "×" + s.porciones), c1, c2, c3, t1, t3: t3.slice(0, 500)}; }); act.g17 = r;
        const nA = r.recs.filter(z=>z==="qa9c-alta×1").length, nB = r.recs.filter(z=>z==="qa9c-baja×1").length;
        return {ok: r.recs.length===7 && nA===3 && nB===4 && r.c1==="inconclusa" && /\(al menos \$30\.000 \+ 1 sin precio\)/.test(r.t1 || "") && r.c2==="inconclusa" && r.c3===null && r.t3.includes("Esta semana: " + fmt(34000)), det: r}; });
    await paso(cs, "AUD9C sin errores de JavaScript en la página", async ()=>({ok: errores.length===0, det: errores.slice(0, 5)}));
    } finally{ await cierra(E); }
    return {checks: cs, actual: act};
  }};
};
