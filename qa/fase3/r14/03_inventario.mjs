// 14.ª ronda · BLOQUE B (P0) — inventario y finanzas. Auditoría de la ronda 13 (R13-AUD) sobre 1ca00aa:
//   lineaMarcada usaba la cantidad COMPRADA como si siguiera en la despensa. Comprado / consumido para el plan / consumido fuera
//   del plan / reservado / disponible son cosas distintas: un lote agotado, reservado, vencido, por revisar, no verificado,
//   borrado o de cantidad desconocida NO cubre lo que el plan pide. Caso del mandato: se compró 100 g a $500, el lote se
//   consumió fuera del plan (o está reservado) y el plan necesita 100 g → pendiente $500, no $0.
// Envase sintético: 100 g a $500 en Jumbo (esperados calculados a mano: envases enteros × precio). Reloj fijo: lunes 2027-01-04;
// la comida del plan es el ALMUERZO del lunes (hoy). Se marca y se cocina con los botones REALES. Datos SINTÉTICOS.
export default h => {
  const {abre, paso, espera, cierra} = h;
  const PREP = String.raw`
  window.__b14 = (opt) => { opt = opt || {}; __adulto(); S.prefs.franjas = ["Almuerzo"]; S.prefs.miembros = []; S.prefs.alergias = []; S.prefs.disgustos = []; if(typeof sincronizaHogar==="function") sincronizaHogar();
    S.prefs.presupuesto = 80000; S.prefs.sinLimite = false; S.prefs.gastos = []; S.prefs.gastosBorrados = []; S.prefs.bienvenida = {hecho:true};
    S.compras = {marcados:[], quitados:[], compromisos:[]}; S.despensa = [];
    S.alimentos = S.alimentos.filter(x=>x.id!=="qa14-b-ar").concat({id:"qa14-b-ar", nombre:"Arroz QA14 inventario", cat:"Cereales", kcal:360, prot:7, carb:78, gras:1});
    S.precios = S.precios.filter(p=>p.alim!=="qa14-b-ar").concat({id:"qa14-b-p0", alim:"qa14-b-ar", tienda:"Jumbo", tipo:"pag", precio:500, cant:0.1, unidad:"kg", fecha:hoyISO()});
    S.recetas = S.recetas.filter(r=>!/^qa14-b-r/.test(r.id)).concat({id:"qa14-b-r", nombre:"Arroz QA14", porciones:1, ing:[{alim:"qa14-b-ar", g:100}], pasos:["Cocer."], franja:["Almuerzo"]},
      {id:"qa14-b-r2", nombre:"Arroz QA14 fuera del plan", porciones:1, ing:[{alim:"qa14-b-ar", g:100}], pasos:["Cocer."], franja:["Almuerzo"]});
    S.plan = {}; (opt.dias || [0]).forEach(d=>{ S.plan[d + "|Almuerzo"] = {rec:"qa14-b-r", porciones: opt.porciones || 1}; });
    guardar("perfil","prefs","alimentos","precios","recetas","plan","compras","despensa"); COMPRA_MEMO = null; SUBVISTA = null; TAB = "compras"; RECETA_ABIERTA = null; render(); };
  window.__clic14 = sel => { SUBVISTA = null; TAB = "compras"; RECETA_ABIERTA = null; render(); const b = document.querySelector(sel); if(!b) return false; b.click(); return true; };
  // cocinar con el botón real de la receta («Descontar de la despensa»); devuelve el aviso que ve la persona
  window.__cocina14 = (rec, porciones) => { const av = []; const a0 = window.avisa; window.avisa = m => av.push(String(m)); try{
      TAB = "recetas"; SUBVISTA = null; RECETA_ABIERTA = rec; PORCIONES_VISTA = porciones || null; render(); const b = document.querySelector("#descuenta-desp"); if(!b) return {ok:false};
      b.click(); return {ok:true, aviso: av.join(" ")}; } finally{ window.avisa = a0; RECETA_ABIERTA = null; PORCIONES_VISTA = null; TAB = "compras"; render(); } };
  window.__lote14 = () => (S.despensa||[]).find(d=>d.alim==="qa14-b-ar" && d.origen==="compra");
  window.__v14 = () => { COMPRA_MEMO = null; SUBVISTA = null; TAB = "compras"; RECETA_ABIERTA = null; render(); const l = LISTA_ULT || {};
    const items = []; for(const [, xs] of (l.cats || [])) xs.filter(y=>y.a && y.a.id==="qa14-b-ar").forEach(y=>items.push({g: Math.round(y.g||0), costo: y.costo==null ? null : Math.round(y.costo), extra: !!y.extra, sinCant: !!y.sinCant}));
    const cot = cotizaPlan(S.plan), rc = resumenCompra(), f = finanzasSemana(compraEstimadaSemana());
    const txt = (document.querySelector("#vista") || document.body).innerText;
    return {pendiente: l.pendiente==null ? null : Math.round(l.pendiente), items, cotiza: cot.desembolso, resumen: {total: Math.round(rc.total), confirmada: Math.round(rc.confirmada)},
      finPendiente: f && f.pendiente!=null ? Math.round(f.pendiente) : null, marcado: (S.compras.marcados||[]).includes("qa14-b-ar"),
      lotes: (S.despensa||[]).filter(d=>d.alim==="qa14-b-ar").map(d=>({cant:d.cantidad, res:d.reservadoG||0, agotado:!!d.agotado, planUsos: Object.keys(d.planUsos||{}).length})),
      textoSinCant: /sin cantidad anotada/.test(txt)}; };
  `;
  const prep = p => p.evaluate(P=>(0,eval)(P), PREP);
  // los TRES caminos del dinero (lista, cotización del plan, finanzas) deben dar la misma cifra: un solo motor
  const igual = (r, v) => r.pendiente===v && r.cotiza===v && r.finPendiente===v;
  return {
  async "INV-R14"(nav, base){
    const cs = [], act = {}; const E = await abre(nav, base); const {pag, errores} = E; await prep(pag);
    const ev = (fn, arg) => pag.evaluate(fn, arg);
    const marca = async () => { await ev(()=>__clic14('[data-marca="qa14-b-ar"]')); await espera(120); };
    try{
    // ── caso del mandato y sus variantes: el lote de la compra ya no está disponible ──
    const variantes = [
      ["B.1 (caso del mandato) se compró 100 g a $500 y ese arroz se cocinó en OTRA receta (fuera del plan): el plan sigue pidiendo 100 g → pendiente $500 en lista, cotización y finanzas (antes $0)",
        async ()=>{ await marca(); return ev(()=>__cocina14("qa14-b-r2")); }],
      ["B.2 se compró 100 g a $500 y esos 100 g quedaron RESERVADOS (para otra cosa): pendiente $500 (antes $0)",
        async ()=>{ await marca(); return ev(()=>{ const l = __lote14(); l.reservadoG = 100; guardar("despensa"); return {ok:true}; }); }],
      ["B.3 se compró 100 g y el lote quedó AGOTADO (cantidad 0): pendiente $500",
        async ()=>{ await marca(); return ev(()=>{ const l = __lote14(); l.cantidad = 0; l.agotado = true; guardar("despensa"); return {ok:true}; }); }],
      ["B.4 se compró 100 g y el lote ya NO ESTÁ en la despensa (se botó): pendiente $500",
        async ()=>{ await marca(); return ev(()=>{ S.despensa = S.despensa.filter(d=>d.alim!=="qa14-b-ar"); guardar("despensa"); return {ok:true}; }); }],
      ["B.5 se compró 100 g y la cantidad del lote quedó POR REVISAR (dos correcciones distintas): no se sabe cuánto hay → pendiente $500",
        async ()=>{ await marca(); return ev(()=>{ const l = __lote14(); l.revisarCantidad = [40, 100]; guardar("despensa"); return {ok:true}; }); }],
      ["B.6 se compró 100 g y el lote quedó NO VERIFICADO: no cuenta como disponible → pendiente $500",
        async ()=>{ await marca(); return ev(()=>{ const l = __lote14(); l.verificado = false; guardar("despensa"); return {ok:true}; }); }],
      ["B.7 se compró 100 g y el lote está VENCIDO (venció ayer): pendiente $500",
        async ()=>{ await marca(); return ev(()=>{ const l = __lote14(); l.vence = F3.sumaDias(hoyISO(), -1); guardar("despensa"); return {ok:true}; }); }],
      ["B.8 se compró 100 g y se usaron 60 g fuera del plan: quedan 40 g, faltan 60 g → 1 envase más ($500)",
        async ()=>{ await marca(); return ev(()=>__cocina14("qa14-b-r2", 0.6)); }],
    ];
    for(const [nombre, haz] of variantes) await paso(cs, nombre, async ()=>{
      await ev(()=>__b14()); const r0 = await ev(()=>__v14()); const hz = await haz(); const r = await ev(()=>__v14()); act[nombre.slice(0, 4)] = {r0, hz, r};
      return {ok: r0.pendiente===500 && hz && hz.ok!==false && r.marcado && igual(r, 500) && r.items.some(x=>x.extra && x.g===(nombre.startsWith("B.8") ? 60 : 100) && x.costo===500), det: {r0, hz, r}}; });

    // ── controles positivos (para que la regla no pase pidiendo todo de nuevo) ──
    await paso(cs, "B.9 control: lote comprado INTACTO (100 g, verificado): pendiente $0 en los tres caminos", async ()=>{
      await ev(()=>__b14()); await marca(); const r = await ev(()=>__v14()); act.b9 = r; return {ok: r.marcado && igual(r, 0) && !r.items.some(x=>x.extra), det: r}; });
    await paso(cs, "B.10 control: el arroz comprado se cocinó PARA la comida del plan (receta del plan, botón real): no se vuelve a pedir ($0) y el aviso dice que fue para el plan", async ()=>{
      await ev(()=>__b14()); await marca(); const c = await ev(()=>__cocina14("qa14-b-r")); const r = await ev(()=>__v14()); act.b10 = {c, r};
      return {ok: c.ok && /de tu plan/.test(c.aviso) && r.lotes.some(l=>l.planUsos > 0) && igual(r, 0), det: {c, r}}; });
    await paso(cs, "B.11 cocinado PARA el plan y después el plan sube a 3 porciones (300 g): faltan 200 g ($1.000), no 300 g ni 100 g", async ()=>{
      await ev(()=>__b14()); await marca(); await ev(()=>__cocina14("qa14-b-r"));
      await ev(()=>{ S.plan["0|Almuerzo"].porciones = 3; guardar("plan"); }); const r = await ev(()=>__v14()); act.b11 = r;
      return {ok: igual(r, 1000) && r.items.some(x=>x.extra && x.g===200), det: r}; });
    // auditoría 10 (R21-AUD-07, regla del mandato): lo cocinado con la versión A de la receta NO satisface en silencio la versión B; antes
    // este caso esperaba que faltaran solo 50 g ($500). Ahora la versión B se pide entera (150 g = 2 envases, $1.000) y lo cocinado queda
    // en la despensa como «cocinado con otra versión». Cambio documentado en auditoria_10/CAMBIOS_PRUEBAS_HISTORICAS.md (más estricto).
    await paso(cs, "B.12 receta MODIFICADA después de cocinar para el plan (100 g → 150 g): lo cocinado con la versión anterior no cubre la nueva → faltan 150 g → 2 envases ($1.000)", async ()=>{
      await ev(()=>__b14()); await marca(); await ev(()=>__cocina14("qa14-b-r"));
      await ev(()=>{ S.recetas.find(r=>r.id==="qa14-b-r").ing[0].g = 150; guardar("recetas"); }); const r = await ev(()=>__v14()); act.b12 = r;
      return {ok: igual(r, 1000) && r.items.some(x=>x.extra && x.g===150), det: r}; });
    await paso(cs, "B.13 el MISMO gramo no cubre dos comidas: 100 g comprados, el plan pide 100 g el lunes y 100 g el martes → falta 100 g ($500)", async ()=>{
      await ev(()=>__b14()); await marca(); await ev(()=>{ S.plan["1|Almuerzo"] = {rec:"qa14-b-r", porciones:1}; guardar("plan"); }); const r = await ev(()=>__v14()); act.b13 = r;   // se compró para el lunes; después se agrega el martes
      return {ok: r.marcado && r.items.some(x=>x.extra && x.g===100) && igual(r, 500), det: r}; });
    await paso(cs, "B.14 control: stock comprado OTRA SEMANA (lote de hace 10 días, 100 g, sin marca) cubre la comida ($0); el de hace dos meses CONGELADO también", async ()=>{
      await ev(()=>__b14()); const r1 = await ev(()=>{ S.despensa = [{id:"qa14-b-l1", nombre:"Arroz QA14 inventario", alim:"qa14-b-ar", cantidad:100, unidad:"g", origen:"compra", fecha: F3.sumaDias(hoyISO(), -10), compra: F3.sumaDias(hoyISO(), -10), verificado:true, lugar:"despensa"}]; guardar("despensa"); return __v14(); });
      const r2 = await ev(()=>{ S.despensa = [{id:"qa14-b-l2", nombre:"Arroz QA14 inventario", alim:"qa14-b-ar", cantidad:100, unidad:"g", origen:"compra", fecha: F3.sumaDias(hoyISO(), -60), compra: F3.sumaDias(hoyISO(), -60), verificado:true, lugar:"congelador", vence: F3.sumaDias(hoyISO(), 90)}]; guardar("despensa"); return __v14(); });
      act.b14 = {r1, r2}; return {ok: igual(r1, 0) && igual(r2, 0), det: act.b14}; });
    await paso(cs, "B.15 envase ENTERO: se compró 1 envase de 250 g ($1.000) para 100 g; se cocinó para el plan (100 g) → quedan 150 g; el plan del martes (100 g) se cubre ($0)", async ()=>{
      await ev(()=>{ __b14({dias:[0]}); S.precios = S.precios.filter(p=>p.alim!=="qa14-b-ar").concat({id:"qa14-b-p1", alim:"qa14-b-ar", tienda:"Jumbo", tipo:"pag", precio:1000, cant:0.25, unidad:"kg", fecha:hoyISO()}); guardar("precios"); });
      await marca(); const l0 = await ev(()=>{ const l = __lote14(); return l ? l.cantidad : null; }); await ev(()=>__cocina14("qa14-b-r"));
      await ev(()=>{ S.plan["1|Almuerzo"] = {rec:"qa14-b-r", porciones:1}; guardar("plan"); }); const r = await ev(()=>__v14()); act.b15 = {l0, r};
      return {ok: l0===250 && igual(r, 0), det: act.b15}; });

    // ── marcas antiguas sin cantidad ──
    await paso(cs, "B.16 marca ANTIGUA «comprado» sin compra ni cantidad (de una versión anterior): ya no cubre la línea entera → pendiente $500 y la lista lo dice", async ()=>{
      await ev(()=>__b14()); const r = await ev(()=>{ S.compras.marcados = ["qa14-b-ar"]; guardar("compras"); return __v14(); }); act.b16 = r;
      return {ok: r.marcado && igual(r, 500) && r.items.some(x=>x.sinCant) && r.textoSinCant, det: r}; });
    await paso(cs, "B.17 compra marcada con cantidad DESCONOCIDA (compromiso sin gramos, lote sin cantidad): pendiente $500, sin monto inventado como «ya comprado»", async ()=>{
      await ev(()=>__b14()); const r = await ev(()=>{ S.compras.marcados = ["qa14-b-ar"]; S.despensa = [{id:"qa14-b-l3", nombre:"Arroz QA14 inventario", alim:"qa14-b-ar", cantidad:null, unidad:"g", origen:"compra", fecha:hoyISO(), verificado:true}];
        creaCompromiso("qa14-b-ar", null, null, "marcado").lote = "qa14-b-l3"; guardar("compras","despensa"); return __v14(); }); act.b17 = r;
      return {ok: igual(r, 500) && r.resumen.confirmada===0 && r.items.some(x=>x.sinCant), det: r}; });
    if(errores.length) cs.push(h.chk("B.x sin errores de página", false, errores.slice(0, 3)));
    } finally{ await cierra(E); }

    // ── dos equipos: lo cocinado para el plan en uno no se vuelve a pedir en el otro ──
    await paso(cs, "B.18 dos equipos: A compra 100 g y lo cocina PARA el plan; tras sincronizar, B tampoco lo pide de nuevo ($0); si B consumiera el lote fuera del plan sí lo pediría", async ()=>{
      const D = await h.dosEquipos(nav, base); try{ await prep(D.A.pag); await prep(D.B.pag);
        await D.A.pag.evaluate(()=>{ __b14(); }); await D.A.pag.evaluate(()=>__clic14('[data-marca="qa14-b-ar"]')); await espera(150); await D.A.pag.evaluate(()=>__cocina14("qa14-b-r"));
        for(let i=0; i<2; i++){ await espera(450); await h.sync(D.A.pag); await espera(450); await h.sync(D.B.pag); }
        const a = await D.A.pag.evaluate(()=>__v14()), b = await D.B.pag.evaluate(()=>__v14()); act.b18 = {a, b};
        return {ok: a.pendiente===0 && b.pendiente===0 && b.lotes.some(l=>l.planUsos > 0), det: act.b18}; } finally{ await cierra(D.A, D.B); } });
    return {checks: cs, actual: act};
  }};
};
