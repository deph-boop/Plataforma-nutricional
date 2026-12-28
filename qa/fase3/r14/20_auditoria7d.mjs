// AUDITORÍA 7 · BLOQUE D (R19-AUD-14): UNA sola fuente para lo que la despensa cubre. Datos SINTÉTICOS. Reloj fijo: lunes 2027-01-04.
// Lo esperado sale de la regla del propietario, calculado a mano: un envase de 100 g a $500 cubre UNA comida de 100 g.
//  · Se compra (marca) el envase, se COCINA el almuerzo del plan con el botón real: ya no falta nada para el almuerzo.
//    Lista de compras (asignaInventario), cotización (cotizaPlan) y caja de la semana / de la comida (cajaSemana, cajaSlot, que
//    usan asignacionStock) deben decir lo mismo: $0. Antes la caja no acreditaba lo ya cocinado y volvía a cobrar el almuerzo.
//  · Control 1: antes de cocinar, las cuatro rutas dicen $0 (el envase comprado cubre el almuerzo).
//  · Control 2: después de cocinar el almuerzo, el plan también pide la cena (100 g): las cuatro rutas dicen $500.
//  · Control 3: el caso de dinero del propietario (40.000 / 30.000 / 8.000 / 5.000 → 43.000, exceso 3.000) está en AUD6D.D6.
export default h => {
  const {abre, paso, espera, cierra} = h;
  const PREP = String.raw`
  window.__d7 = () => { __adulto(); S.prefs.franjas = ["Almuerzo","Cena"]; S.prefs.miembros = []; S.prefs.alergias = []; S.prefs.disgustos = []; if(typeof sincronizaHogar==="function") sincronizaHogar();
    S.prefs.presupuesto = 80000; S.prefs.sinLimite = false; S.prefs.gastos = []; S.prefs.gastosBorrados = []; S.prefs.bienvenida = {hecho:true};
    S.compras = {marcados:[], quitados:[], compromisos:[]}; S.despensa = [];
    S.alimentos = S.alimentos.filter(x=>x.id!=="qa7d-ar").concat({id:"qa7d-ar", nombre:"Arroz QA7D inventario", cat:"Cereales", kcal:360, prot:7, carb:78, gras:1});
    S.precios = S.precios.filter(p=>p.alim!=="qa7d-ar").concat({id:"qa7d-p0", alim:"qa7d-ar", tienda:"Jumbo", tipo:"pag", precio:500, cant:0.1, unidad:"kg", fecha:hoyISO()});
    S.recetas = S.recetas.filter(r=>!/^qa7d-r/.test(r.id)).concat({id:"qa7d-r", nombre:"Arroz QA7D", porciones:1, ing:[{alim:"qa7d-ar", g:100}], pasos:["Cocer."], franja:["Almuerzo","Cena"]},
      {id:"qa7d-r3", nombre:"Arroz QA7D de la cena", porciones:1, ing:[{alim:"qa7d-ar", g:100}], pasos:["Cocer."], franja:["Almuerzo","Cena"]});
    S.plan = {"0|Almuerzo": {rec:"qa7d-r", porciones:1}};
    guardar("perfil","prefs","alimentos","precios","recetas","plan","compras","despensa"); COMPRA_MEMO = null; SUBVISTA = null; TAB = "compras"; RECETA_ABIERTA = null; render(); };
  window.__clic7d = sel => { SUBVISTA = null; TAB = "compras"; RECETA_ABIERTA = null; render(); const b = document.querySelector(sel); if(!b) return false; b.click(); return true; };
  window.__cocina7d = rec => { const a0 = window.avisa; window.avisa = () => {}; try{
      TAB = "recetas"; SUBVISTA = null; RECETA_ABIERTA = rec; PORCIONES_VISTA = null; render(); const b = document.querySelector("#descuenta-desp"); if(!b) return false;
      b.click(); return true; } finally{ window.avisa = a0; RECETA_ABIERTA = null; TAB = "compras"; render(); } };
  window.__rutas7d = () => { COMPRA_MEMO = null; if(typeof ASIG_MEMO!=="undefined") ASIG_MEMO = null; SUBVISTA = null; TAB = "compras"; RECETA_ABIERTA = null; render(); const l = LISTA_ULT || {};
    const cot = cotizaPlan(S.plan); if(typeof ASIG_MEMO!=="undefined") ASIG_MEMO = null;
    const caja = Math.round(cajaSemana()), slot = Math.round(cajaSlot(S.plan["0|Almuerzo"], "0|Almuerzo"));
    return {lista: l.pendiente==null ? null : Math.round(l.pendiente), cotiza: cot.desembolso, caja, cajaAlmuerzo: slot,
      cajaCena: S.plan["0|Cena"] ? Math.round(cajaSlot(S.plan["0|Cena"], "0|Cena")) : null, lote: (S.despensa||[]).filter(d=>d.alim==="qa7d-ar").map(d=>({cant: d.cantidad, planUsos: Object.keys(d.planUsos||{}).length}))}; };
  `;
  return {
  async "AUD7D-R19"(nav, base){
    const cs = []; const E = await abre(nav, base); const {pag} = E;
    const ev = (fn, arg) => pag.evaluate(fn, arg);
    try{ await pag.evaluate(P=>(0,eval)(P), PREP);
      const marca = async () => { await ev(()=>__clic7d('[data-marca="qa7d-ar"]')); await espera(120); };
      await paso(cs, "AUD7D.H14a control: envase de 100 g a $500 comprado, almuerzo de 100 g en el plan, SIN cocinar: lista, cotización, caja de la semana y caja del almuerzo = $0",
        async ()=>{ await ev(()=>__d7()); await marca(); const r = await ev(()=>__rutas7d());
          return {ok: r.lista===0 && r.cotiza===0 && r.caja===0 && r.cajaAlmuerzo===0, det: r}; });
      await paso(cs, "AUD7D.H14b (caso adverso) se COCINA el almuerzo con el envase comprado (botón real): lista, cotización, caja de la semana y caja del almuerzo siguen en $0 (lo cocinado ya está pagado y no se vuelve a cobrar)",
        async ()=>{ await ev(()=>__d7()); await marca(); const c = await ev(()=>__cocina7d("qa7d-r")); const r = await ev(()=>__rutas7d());
          return {ok: c===true && r.lote.some(x=>x.planUsos===1) && r.lista===0 && r.cotiza===0 && r.caja===0 && r.cajaAlmuerzo===0, det: Object.assign({cocinado: c}, r)}; });
      await paso(cs, "AUD7D.H14c control: cocinado el almuerzo, el plan también pide la cena (100 g): lista, cotización y caja de la semana = $500; la cena cuesta $500 y el almuerzo $0",
        async ()=>{ await ev(()=>__d7()); await marca(); const c = await ev(()=>{ S.plan["0|Cena"] = {rec:"qa7d-r3", porciones:1}; guardar("plan"); return __cocina7d("qa7d-r"); });
          const r = await ev(()=>__rutas7d());
          return {ok: c===true && r.lista===500 && r.cotiza===500 && r.caja===500 && r.cajaAlmuerzo===0 && r.cajaCena===500, det: Object.assign({cocinado: c}, r)}; });
    } finally { await cierra(E); }
    return {checks: cs}; } };
};
