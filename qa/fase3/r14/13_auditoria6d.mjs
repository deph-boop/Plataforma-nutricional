// 14.ª ronda · AUDITORÍA 6 · BLOQUE D (R18-AUD-11/12/13): inventario, consumos y dinero. Lo esperado sale de la regla del
// propietario: un gramo comprado cubre UNA sola comida; un consumo que el lote no pudo dar (dos equipos sin conexión que usan
// el mismo lote) no es abastecimiento confirmado; la compra que falta no se esconde. Envase sintético: 100 g a $500 en Jumbo
// (esperados calculados a mano: envases enteros × precio). Reloj fijo: lunes 2027-01-04. Se cocina con el botón REAL.
// Cada caso adverso tiene su control positivo. Datos SINTÉTICOS.
export default h => {
  const {abre, paso, espera, cierra} = h;
  const PREP = String.raw`
  window.__d6 = (opt) => { opt = opt || {}; __adulto(); S.prefs.franjas = ["Almuerzo","Cena"]; S.prefs.miembros = []; S.prefs.alergias = []; S.prefs.disgustos = []; if(typeof sincronizaHogar==="function") sincronizaHogar();
    S.prefs.presupuesto = 80000; S.prefs.sinLimite = false; S.prefs.gastos = []; S.prefs.gastosBorrados = []; S.prefs.bienvenida = {hecho:true};
    S.compras = {marcados:[], quitados:[], compromisos:[]}; S.despensa = [];
    S.alimentos = S.alimentos.filter(x=>x.id!=="qa6d-ar").concat({id:"qa6d-ar", nombre:"Arroz QA6D inventario", cat:"Cereales", kcal:360, prot:7, carb:78, gras:1});
    S.precios = S.precios.filter(p=>p.alim!=="qa6d-ar").concat({id:"qa6d-p0", alim:"qa6d-ar", tienda:"Jumbo", tipo:"pag", precio:500, cant:0.1, unidad:"kg", fecha:hoyISO()});
    S.recetas = S.recetas.filter(r=>!/^qa6d-r/.test(r.id)).concat({id:"qa6d-r", nombre:"Arroz QA6D", porciones:1, ing:[{alim:"qa6d-ar", g:100}], pasos:["Cocer."], franja:["Almuerzo","Cena"]},
      {id:"qa6d-r3", nombre:"Arroz QA6D de la cena", porciones:1, ing:[{alim:"qa6d-ar", g:100}], pasos:["Cocer."], franja:["Almuerzo","Cena"]},
      {id:"qa6d-r2", nombre:"Arroz QA6D fuera del plan", porciones:1, ing:[{alim:"qa6d-ar", g:100}], pasos:["Cocer."], franja:["Almuerzo","Cena"]});
    S.plan = {"0|Almuerzo": {rec:"qa6d-r", porciones:1}};
    guardar("perfil","prefs","alimentos","precios","recetas","plan","compras","despensa"); COMPRA_MEMO = null; SUBVISTA = null; TAB = "compras"; RECETA_ABIERTA = null; render(); };
  window.__clic6 = sel => { SUBVISTA = null; TAB = "compras"; RECETA_ABIERTA = null; render(); const b = document.querySelector(sel); if(!b) return false; b.click(); return true; };
  window.__cocina6 = (rec, porciones) => { const av = []; const a0 = window.avisa; window.avisa = m => av.push(String(m)); try{
      TAB = "recetas"; SUBVISTA = null; RECETA_ABIERTA = rec; PORCIONES_VISTA = porciones || null; render(); const b = document.querySelector("#descuenta-desp"); if(!b) return {ok:false};
      b.click(); return {ok:true, aviso: av.join(" ")}; } finally{ window.avisa = a0; RECETA_ABIERTA = null; PORCIONES_VISTA = null; TAB = "compras"; render(); } };
  window.__lote6 = () => (S.despensa||[]).find(d=>d.alim==="qa6d-ar" && d.origen==="compra");
  window.__v6 = () => { COMPRA_MEMO = null; if(typeof ASIG_MEMO!=="undefined") ASIG_MEMO = null; SUBVISTA = null; TAB = "compras"; RECETA_ABIERTA = null; render(); const l = LISTA_ULT || {};
    const items = []; for(const [, xs] of (l.cats || [])) xs.filter(y=>y.a && y.a.id==="qa6d-ar").forEach(y=>items.push({g: Math.round(y.g||0), costo: y.costo==null ? null : Math.round(y.costo), extra: !!y.extra}));
    const cot = cotizaPlan(S.plan), f = finanzasSemana(compraEstimadaSemana());
    TAB = "despensa"; render(); const txtD = (document.querySelector("#vista") || document.body).innerText; TAB = "compras"; render();
    const lt = (S.despensa||[]).filter(d=>d.alim==="qa6d-ar");
    return {pendiente: l.pendiente==null ? null : Math.round(l.pendiente), items, cotiza: cot.desembolso, finPendiente: f && f.pendiente!=null ? Math.round(f.pendiente) : null,
      lotes: lt.map(d=>({cant:d.cantidad, exceso: d.excesoConsumo || 0, revisar: !!d.revisarCantidad, consumos: Object.keys(d.consumos||{}).length, planUsos: Object.keys(d.planUsos||{}).length})),
      stock: lotesDe("qa6d-ar").map(x=>x.g), despensaDice: /por revisar/i.test(txtD) && /Arroz QA6D/.test(txtD)}; };
  `;
  const prep = p => p.evaluate(P=>(0,eval)(P), PREP);
  const igual = (r, v) => r.pendiente===v && r.cotiza===v && r.finPendiente===v;
  return {
  async "AUD6D-R14"(nav, base){
    const cs = [], act = {}; const E = await abre(nav, base); const {pag, errores} = E; await prep(pag);
    const ev = (fn, arg) => pag.evaluate(fn, arg);
    const marca = async () => { await ev(()=>__clic6('[data-marca="qa6d-ar"]')); await espera(120); };
    try{
    // dos equipos SIN conexión: los dos ven el lote de 100 g; A cocina el almuerzo del plan, B la cena del plan (otra receta); se
    // sincroniza con la función real que une lotes (masConsumido → uneLote). orden = "AB" o "BA".
    const DOS = orden => ev(o=>{ __d6(); return o; }, orden).then(async o=>{ await marca();
      return ev(o=>{ S.plan["0|Cena"] = {rec:"qa6d-r3", porciones:1}; guardar("plan"); const copia = JSON.stringify(S.despensa);
        const a = __cocina6("qa6d-r"), A = JSON.parse(JSON.stringify(__lote6()));
        S.despensa = JSON.parse(copia); guardar("despensa"); const b = __cocina6("qa6d-r3"), B = JSON.parse(JSON.stringify(__lote6()));
        const u = o==="AB" ? masConsumido(A, B) : masConsumido(B, A); S.despensa = S.despensa.filter(d=>d.id!==u.id).concat(u); guardar("despensa");
        return {a, b, evA: Object.keys(A.consumos||{}).length, evB: Object.keys(B.consumos||{}).length, r: __v6()}; }, o); });
    await paso(cs, "AUD6D.D1 (caso del mandato) lote de 100 g a $500; dos equipos sin conexión registran 100 g cada uno para dos comidas del plan; al sincronizar: NO se acreditan 200 g (falta 1 envase: pendiente $500 en lista, cotización y finanzas), se conservan los DOS eventos, el lote queda POR REVISAR, no se usa como stock y la despensa lo muestra",
      async ()=>{ const r = await DOS("AB"); act.d1 = r; const x = r.r, l = x.lotes[0] || {};
        return {ok: r.a.ok && r.b.ok && r.evA===1 && r.evB===1 && igual(x, 500) && x.lotes.length===1 && l.consumos===2 && l.planUsos===2 && l.exceso===100 && l.revisar && !x.stock.some(g=>g > 0) && x.despensaDice, det: r}; });
    await paso(cs, "AUD6D.D1b lo mismo en el orden inverso de sincronización (B+A): mismo resultado ($500, dos eventos, por revisar)",
      async ()=>{ const r = await DOS("BA"); act.d1b = r; const x = r.r, l = x.lotes[0] || {};
        return {ok: igual(x, 500) && l.consumos===2 && l.planUsos===2 && l.exceso===100 && l.revisar && x.despensaDice, det: r}; });
    await paso(cs, "AUD6D.D2 control SIN conflicto: el mismo lote de 100 g se cocina solo para el almuerzo y el plan también pide la cena (100 g): pendiente $500 (la cena), la despensa no dice «por revisar»",
      async ()=>{ await ev(()=>__d6()); await marca(); const r = await ev(()=>{ S.plan["0|Cena"] = {rec:"qa6d-r3", porciones:1}; guardar("plan"); const c = __cocina6("qa6d-r"); return {c, r: __v6()}; }); act.d2 = r;
        return {ok: r.c.ok && igual(r.r, 500) && !r.r.despensaDice, det: r}; });
    await paso(cs, "AUD6D.D3 control (caso positivo del mandato): se compró 100 g a $500, se consumieron 100 g FUERA del plan y el plan vuelve a pedir 100 g → pendiente $500, no $0",
      async ()=>{ await ev(()=>__d6()); await marca(); const r = await ev(()=>{ const c = __cocina6("qa6d-r2"); return {c, r: __v6()}; }); act.d3 = r; return {ok: r.c.ok && igual(r.r, 500), det: r}; });
    await paso(cs, "AUD6D.D4 control: el lote intacto cubre la comida ($0) y el almuerzo cocinado PARA el plan no se vuelve a pedir ($0)",
      async ()=>{ await ev(()=>__d6()); await marca(); const r0 = await ev(()=>__v6()); const r = await ev(()=>{ const c = __cocina6("qa6d-r"); return {c, r: __v6()}; }); act.d4 = {r0, r};
        return {ok: igual(r0, 0) && r.c.ok && igual(r.r, 0), det: act.d4}; });
    await paso(cs, "AUD6D.D5 receta REEMPLAZADA después de cocinar: se cocinó el almuerzo del plan (100 g) y después ese almuerzo se cambia por OTRA receta que también usa 100 g de arroz: el arroz ya está en el plato anterior → pendiente $500 (antes $0)",
      async ()=>{ await ev(()=>__d6()); await marca(); const r = await ev(()=>{ const c = __cocina6("qa6d-r"); S.plan["0|Almuerzo"] = {rec:"qa6d-r3", porciones:1}; guardar("plan"); return {c, r: __v6()}; }); act.d5 = r;
        return {ok: r.c.ok && igual(r.r, 500), det: r}; });
    await paso(cs, "AUD6D.D5b control: cocinado para el plan y la MISMA receta sigue en ese almuerzo (solo se cambió y se volvió a poner): $0",
      async ()=>{ await ev(()=>__d6()); await marca(); const r = await ev(()=>{ const c = __cocina6("qa6d-r"); S.plan["0|Almuerzo"] = {rec:"qa6d-r3", porciones:1}; S.plan["0|Almuerzo"] = {rec:"qa6d-r", porciones:1}; guardar("plan"); return {c, r: __v6()}; }); act.d5b = r;
        return {ok: r.c.ok && igual(r.r, 0), det: r}; });
    // ── R18-AUD-13 · dinero: esperados calculados AQUÍ (no con el motor probado) ──
    const EJ = {usado: 30000 + 8000 + 5000, exceso: 30000 + 8000 + 5000 - 40000};
    await paso(cs, `AUD6D.D6 ejemplo del propietario con el motor del período y el de la alternativa: $40.000, pagado $30.000, comprometido $8.000, alternativa $5.000 → usado ${EJ.usado}, exceso ${EJ.exceso}, nunca «dentro»; presupuesto $0 con $1 de compra = excede (no es «sin límite»); sin presupuesto anotado = sin máximo (no «dentro»); precio desconocido = no exacto (nunca $0)`,
      async ()=>{ const r = await ev(()=>{ const f = F3.finanzas({maximo:40000, pagado:30000, marcadoSinPago:8000, pendiente:5000});
          const alt = F3.finanzasAlternativa(F3.finanzas({maximo:40000, pagado:30000, marcadoSinPago:8000, pendiente:0}), 5000, 0);
          const cero = F3.finanzas({maximo:0, pagado:0, pendiente:1}), sinMax = F3.finanzas({maximo:null, pagado:0, pendiente:1000}), desc = F3.finanzas({maximo:40000, pagado:0, pendiente:1000, pendienteDesconocidos:1});
          const pick = x => ({total: x.totalComprometido, exceso: x.exceso, estado: x.estado, exacto: x.exacto});
          return {f: pick(f), alt: pick(alt), cero: pick(cero), sinMax: pick(sinMax), desc: pick(desc)}; }); act.d6 = r;
        return {ok: r.f.total===EJ.usado && r.f.exceso===EJ.exceso && r.f.estado!=="dentro" && r.alt.total===EJ.usado && r.alt.exceso===EJ.exceso && r.alt.estado!=="dentro"
          && r.cero.estado!=="dentro" && r.cero.exceso===1 && r.sinMax.estado!=="dentro" && r.sinMax.exceso==null && r.desc.exacto===false && r.desc.estado!=="dentro", det: r}; });
    if(errores.length) cs.push(h.chk("AUD6D.x sin errores de página", false, errores.slice(0, 3)));
    } finally{ await cierra(E); }
    return {checks: cs, actual: act};
  }};
};
