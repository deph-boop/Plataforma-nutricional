// Bloque G: simulación de 20 consumidores SINTÉTICOS (no es una función nueva de la app: son datos de QA) + un perfil combinado.
// Las metas son fixtures de software (adulto de prueba), no recomendaciones médicas. Para cada perfil se arma la semana con el
// planificador REAL (catálogo completo), se aplica como lo hace el botón «Armar semana» y se revisa, recalculando aparte:
//  r1 restricciones (la app y un barrido INDEPENDIENTE de nombres de ingredientes), r2 recetas elegibles, r3 lista ↔ plan,
//  r4 presupuesto coherente (estado recalculado con máximo, pagos y compromisos), r5 costo estimado ≠ desembolso y desembolso =
//  lista de Compras, r6 alimentos disponibles descontados (cuando el perfil tiene despensa), r7 aviso cuando no es factible,
//  r8 se conserva al recargar, r9 cambiar el perfil deja el plan anterior como no vigente.
export default h => {
  const {paso, abre, cierra, recarga} = h;
  const PREP = String.raw`
  window.__perfilG = async o => { __adulto(); Object.assign(S.perfil, o.perfil || {});
    S.prefs.franjas = o.franjas || ["Desayuno","Almuerzo","Once","Cena"]; S.prefs.miembros = o.miembros || []; S.prefs.alergias = o.alergias || []; S.prefs.estilo = o.estilo || ""; S.prefs.disgustos = o.disgustos || [];
    sincronizaHogar(); S.prefs.equipos = ["Cocina a gas","Sartén","Olla","Refrigerador","Hervidor","Horno","Congelador"]; S.prefs.bienvenida = {hecho:true};
    if(typeof preparaPlanificador==="function") await new Promise(ok=>preparaPlanificador(ok));
    S.prefs.gastos = []; S.prefs.gastosBorrados = []; delete S.prefs.reserva; S.compras = {marcados:[], quitados:[], compromisos:[]}; S.despensa = []; S.plan = {};
    if(o.presupuesto===undefined){ S.prefs.presupuesto = null; S.prefs.sinLimite = true; } else { S.prefs.presupuesto = o.presupuesto; S.prefs.sinLimite = false; }
    S.prefs.presOrigen = null;
    if(o.pagado) registraGasto({fecha: hoyISO(), tienda: o.mayorista ? "Mayorista QA12" : "QA12", monto: o.pagado, origen: "manual", ref: "pago|QA12G|" + o.pagado, historial: []});
    guardar("perfil","prefs","compras","plan","despensa"); COMPRA_MEMO = null; if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); return true; };
  /* arma la semana como el botón (planificaSemana → S.plan + ultimoPlan) */
  window.__armaG = modo => { const r = planificaSemana(modo || "equilibrado"); S.plan = r.plan; S.prefs.ultimoPlan = anotaCaja(r.resumen); guardar("plan","prefs"); COMPRA_MEMO = null; return r; };
  window.__listaG = () => { COMPRA_MEMO = null; SUBVISTA = null; TAB = "compras"; render(); const lc = compraEstimadaSemana(); const ids = Object.keys(conHuevosEnCasa(ingredientesSemana()).mapa).filter(id=>!(S.compras.quitados||[]).includes(id));
    const lineas = {}; for(const [, xs] of ((LISTA_ULT && LISTA_ULT.cats) || [])) xs.forEach(x=>{ if(x.a) lineas[x.a.id] = {g: Math.round(n(x.g)), costo: x.costo==null ? null : Math.round(x.costo), tengo: x.tengo ?? null}; });
    return {pendiente: lc && lc.pendiente!=null ? Math.round(lc.pendiente) : null, total: lc && lc.total!=null ? Math.round(lc.total) : null, ids: ids.sort(), lineas,
      anchoOk: document.documentElement.scrollWidth <= window.innerWidth + 1}; };
  /* ingredientes del plan, sacados de las recetas del plan (lo que debe pedir la lista) */
  window.__idsPlanG = () => { const s = new Set(); Object.entries(S.plan||{}).forEach(([k, v])=>{ if(!v || !v.rec || v.sobraCasa) return; const r = receta(v.rec); if(!r || compatibilidad(r).estricta) return; (r.ing||[]).forEach(i=>i.alim && s.add(i.alim)); });
    const h = conHuevosEnCasa(Object.fromEntries([...s].map(id=>[id, 1]))); return Object.keys(h.mapa).sort(); };
  `;
  const prep = async p => { await p.addScriptTag({content: PREP}); };
  // palabras de un barrido INDEPENDIENTE (no usa ALERGENO_PAL de la app): si aparecen en un ingrediente del plan, es un error
  const PAL = {"leche": ["leche","queso","quesillo","yogur","yoghurt","mantequilla","crema","manjar"], "maní": ["mani","cacahuate"], "huevo": ["huevo","clara","yema","mayonesa"],
    "mariscos": ["camaron","marisco","chorito","almeja","jaiba","langostino","ostion","calamar","pulpo"], "pescado": ["pescado","atun","salmon","merluza","jurel","reineta","sardina"],
    "cebolla": ["cebolla"], "cilantro": ["cilantro"]};
  const MENOR = {id:"qa12g-m", nombre:"Integrante QA12 menor", edad:8, sexo:"M", peso:26, alergias:[], excluye:[]};
  const ADULTO2 = {id:"qa12g-a2", nombre:"Integrante QA12 adulto", edad:45, sexo:"M", peso:65, alergias:[], excluye:[]};
  const PERFILES = [
    ["G01 adulto con presupuesto amplio", {presupuesto: 300000}],
    ["G02 adulto con presupuesto ajustado", {presupuesto: 18000}],
    ["G03 adulto con presupuesto CERO (no es «sin límite»)", {presupuesto: 0}],
    ["G04 persona que eligió «sin límite» de presupuesto", {}],
    ["G22 presupuesto SIN INFORMAR (vacío: no es $0 ni «sin límite»)", {presupuesto: null}],
    ["G05 adulto con meta opcional de proteína (entrenamiento de fuerza)", {presupuesto: 120000, perfil: {fuerza: "si"}}],
    ["G06 alergia a la leche", {presupuesto: 120000, alergias: ["leche"], prohibidas: ["leche"]}],
    ["G07 alergias múltiples (leche, huevo, maní, mariscos)", {presupuesto: 150000, alergias: ["leche","huevo","maní","mariscos"], prohibidas: ["leche","huevo","maní","mariscos"]}],
    ["G08 vegetariana", {presupuesto: 120000, estilo: "vegetariana", vegetariana: true, prohibidas: ["pescado","mariscos"]}],
    ["G09 exclusiones (cebolla, cilantro)", {presupuesto: 120000, disgustos: ["cebolla","cilantro"], prohibidas: ["cebolla","cilantro"]}],
    ["G10 hogar con dos adultos", {presupuesto: 200000, miembros: [ADULTO2]}],
    ["G11 hogar con adulto y menor", {presupuesto: 200000, miembros: [MENOR]}],
    ["G12 hogar con embarazo (titular)", {presupuesto: 200000, perfil: {sexo: "M", etapa: "embarazo"}, protegido: true}],
    ["G13 hogar con restricciones DISTINTAS por integrante (adulto sin leche, menor sin huevo)", {presupuesto: 200000, miembros: [Object.assign({}, ADULTO2, {alergias: ["leche"]}), Object.assign({}, MENOR, {alergias: ["huevo"]})], prohibidas: ["leche","huevo"]}],
    ["G14 inventario abundante", {presupuesto: 120000, stock: "abundante"}],
    ["G15 sin inventario", {presupuesto: 120000}],
    ["G16 compra a granel (stock en kilos)", {presupuesto: 120000, stock: "granel"}],
    ["G17 congelador con varios lotes del mismo ingrediente", {presupuesto: 120000, stock: "congelador"}],
    ["G18 compra mayorista ya pagada ($60.000)", {presupuesto: 120000, pagado: 60000, mayorista: true}],
    ["G19 precio manual (más bajo que la referencia) de un ingrediente del plan", {presupuesto: 120000, precioManual: true}],
    ["G20 solo teléfono (pantalla 390 × 844)", {presupuesto: 120000, telefono: true}],
    ["G21 COMBINADO: hogar con alergias, presupuesto ajustado, inventario parcial y una compra ya pagada", {presupuesto: 30000, pagado: 9000, miembros: [Object.assign({}, MENOR, {alergias: ["maní"]})], alergias: ["leche"], prohibidas: ["leche","maní"], stock: "parcial"}],
  ];
  async function evalua(nav, base, nombre, o){
    const E = await abre(nav, base); const p = E.pag; const r = {};
    try{
      await prep(p); await p.evaluate(async o=>{ await __perfilG(o); }, o);
      const plan = await p.evaluate(()=>{ const r = __armaG("equilibrado"), f = r.resumen.factibilidad || {}, recs = Object.values(r.plan||{}).filter(s=>s && s.rec).map(s=>s.rec);
        const ingNom = [...new Set(recs.flatMap(id=>((receta(id)||{}).ing||[]).map(i=>sinTildes(((alimento(i.alim)||{}).nombre)||""))))];
        const cats = [...new Set(recs.flatMap(id=>((receta(id)||{}).ing||[]).map(i=>(alimento(i.alim)||{}).cat||"")))];
        return {n: recs.length, existen: recs.every(id=>!!receta(id)), compatibles: recs.every(id=>receta(id) && !compatibilidad(receta(id)).estricta), ingNom, cats,
          estado: f.estado || null, desembolso: f.desembolso ?? null, sinPrecio: f.desembolsoSinPrecio ?? null, caja: f.cajaProporcional ?? null, consumo: r.resumen.consumoProporcional ?? null,
          cabe: r.resumen.cabeEnMaximo ?? null, texto: (()=>{ const d = document.createElement("div"); d.innerHTML = textoResumenPlan(S.prefs.ultimoPlan); return d.textContent; })(),
          version: versionPlan(S.plan), plan: JSON.stringify(S.plan)}; });
      r.plan = {n: plan.n, estado: plan.estado, desembolso: plan.desembolso, sinPrecio: plan.sinPrecio, caja: plan.caja, cabe: plan.cabe};
      // r1/r2 restricciones y recetas elegibles
      const prohib = (o.prohibidas || []).flatMap(k=>PAL[k] || []), choca = plan.ingNom.filter(nm=>prohib.some(w=>new RegExp("\\b" + w + "(?:es|s)?\\b").test(nm)));   // 13.ª ronda: también plurales en -es («camarones», «jureles»)
      const carne = o.vegetariana ? plan.cats.filter(c=>c==="Carnes" || c==="Pescados") : [];
      r.r1 = plan.n > 0 && plan.compatibles && choca.length===0 && carne.length===0; r.r1det = {choca, carne};
      r.r2 = plan.n > 0 && plan.existen && plan.compatibles;
      // r3 lista ↔ plan
      let L = await p.evaluate(()=>__listaG()); const idsPlan = await p.evaluate(()=>__idsPlanG());
      r.r3 = JSON.stringify(L.ids)===JSON.stringify(idsPlan); if(!r.r3) r.r3det = {soloLista: L.ids.filter(x=>!idsPlan.includes(x)).length, soloPlan: idsPlan.filter(x=>!L.ids.includes(x)).length};
      /* r4 presupuesto coherente: el estado se recalcula AQUÍ con máximo, pagos y compromisos, y como desembolso lo que la
         persona ve pendiente en SU lista (valor independiente del campo de la app; también existe en 4bcb714) */
      const desL = L.pendiente, sinPrecioL = Object.values(L.lineas).filter(l=>l.costo==null).length;
      const fin = await p.evaluate(()=>{ const f = finanzasSemana(); return {maximo: f.maximo ?? null, pagado: f.pagado||0, compromisos: f.marcadoSinPago||0, sinLimite: !!S.prefs.sinLimite}; });
      let esperado;
      if(fin.sinLimite || o.presupuesto===undefined) esperado = ["sin_limite","sin_limite_incompleta","no_verificable","incompleta"];
      /* máximo desconocido (null): no se puede decir ni «dentro» ni «excede» (desconocido = NULL, nunca 0 ni ilimitado) */
      else if(o.presupuesto===null || fin.maximo==null) esperado = ["no_verificable","sin_maximo","sin_presupuesto","incompleta"];
      else if(desL==null || sinPrecioL > 0) esperado = ["no_verificable","incompleta","excede"];
      else esperado = [desL + fin.pagado + fin.compromisos <= fin.maximo ? "dentro" : "excede"];
      r.r4 = esperado.includes(plan.estado) && !(o.presupuesto===0 && plan.estado==="dentro" && desL > 0) && !(o.presupuesto===undefined && plan.estado==="dentro");
      r.r4det = {esperado, estado: plan.estado, fin, desembolsoLista: desL, sinPrecioLista: sinPrecioL};
      /* máximo sin anotar: la pantalla de presupuesto lo DICE (no muestra un máximo de $0 ni «sin límite») */
      if(o.presupuesto===null){ const v = await p.evaluate(()=>{ const d = document.createElement("div"); d.innerHTML = vistaPresupuesto(); return {aviso: !!d.querySelector("[data-max-sin-dato]")}; }).catch(e=>({error: String(e)}));
        r.r4 = r.r4 && v.aviso===true; r.r4det.vista = v; }
      /* r5 estimado ≠ desembolso, y desembolso = pendiente de la lista que ve la persona. En 4bcb714 el resumen del plan no
         informa desembolso (campo AUSENTE: es el hallazgo R11-01), así que allí r5 falla por ausencia, no por un valor distinto */
      r.r5 = plan.desembolso!=null && plan.consumo!=null && L.pendiente===Math.round(plan.desembolso); r.r5det = {desembolso: plan.desembolso, consumo: plan.consumo, pendienteLista: L.pendiente};
      // r6 disponibles: se guarda en la despensa la cantidad de un ingrediente de la lista y su línea deja de costar (pendiente baja)
      if(o.stock){ const x = await p.evaluate(o=>{ const L0 = __listaG(); const ids = Object.keys(L0.lineas).filter(id=>L0.lineas[id].costo > 0 && L0.lineas[id].g > 0).sort((a,b)=>L0.lineas[b].costo - L0.lineas[a].costo);
          const elegidos = ids.slice(0, o.stock==="abundante" ? 3 : 1); if(!elegidos.length) return {sin: true};
          elegidos.forEach((id, j)=>{ const g = L0.lineas[id].g, a = alimento(id);
            const lote = (extra) => Object.assign({id: "qa12g-l" + j + (extra||""), nombre: a.nombre, alim: id, unidad: "g", vence: null, origen: "compra", fecha: hoyISO(), compra: hoyISO(), verificado: true, lugar: "despensa"}, extra ? {} : {});
            if(o.stock==="granel") S.despensa.push(Object.assign(lote(), {cantidad: Math.ceil(g/1000*10)/10 + 1, unidad: "kg", cantidadInicial: Math.ceil(g/1000*10)/10 + 1}));
            else if(o.stock==="congelador"){ const m = Math.ceil(g/2) + 1; S.despensa.push(Object.assign(lote("a"), {id: "qa12g-l" + j + "a", cantidad: m, cantidadInicial: m, lugar: "congelador"}), Object.assign(lote("b"), {id: "qa12g-l" + j + "b", cantidad: m, cantidadInicial: m, lugar: "congelador"})); }
            else if(o.stock==="parcial"){ const m = Math.round(g/2); S.despensa.push(Object.assign(lote(), {cantidad: m, cantidadInicial: m})); }
            else S.despensa.push(Object.assign(lote(), {cantidad: g*3, cantidadInicial: g*3})); });
          guardar("despensa"); COMPRA_MEMO = null; const L1 = __listaG();
          return {elegidos, antes: L0.pendiente, despues: L1.pendiente, lineas: elegidos.map(id=>({id, antes: L0.lineas[id], despues: L1.lineas[id] || null}))}; }, o);
        r.r6det = x;
        r.r6 = !x.sin && x.despues < x.antes && x.lineas.every(l=>!l.despues || (l.despues.costo||0) < (l.antes.costo||0) || (o.stock==="parcial" && (l.despues.costo||0) <= (l.antes.costo||0))); }
      else r.r6 = true;
      // r7 aviso cuando no hay plan factible
      r.r7 = plan.estado!=="excede" || /excede|supera|no alcanza|no cabe|sobre (tu|el) (máximo|presupuesto)|por encima/i.test(plan.texto); if(!r.r7) r.r7det = plan.texto.slice(0, 300);
      // precio manual (G19): un precio manual alto de un ingrediente del plan sube su línea de la lista
      if(o.precioManual){ const x = await p.evaluate(()=>{ const L0 = __listaG(); const id = Object.keys(L0.lineas).find(k=>L0.lineas[k].g > 0 && L0.lineas[k].costo > 0); if(!id) return {sin: true};
          const tienda = TIENDA_SOLO || ((S.tiendas||[]).find(t=>t && t.ok && tiendaOk(t.nombre)) || {}).nombre;   // como el formulario: una de TUS tiendas
          if(!tienda) return {sin: true, error: "sin tienda activa"};
          S.precios.push({id: uid(), alim: id, tienda, tipo: "pag", precio: 10, cant: 1000, unidad: "g", merma: 0, mermaTipo: "pct", fecha: hoyISO(), oferta: false, origen: "manual"}); guardar("precios"); COMPRA_MEMO = null;
          const L1 = __listaG(); return {id, tienda, antes: L0.lineas[id], despues: L1.lineas[id], esperadoMax: Math.ceil(L0.lineas[id].g/1000)*10 + 1}; });
        r.manual = x; /* un precio pagado MÁS BAJO que la referencia (anotado a mano, $10 el kg en una de tus tiendas) se usa en la lista: la línea
         baja a lo que cuesta con ese precio (envases de 1 kg). Uno más alto no se elige, porque la lista toma la tienda más barata. */
        r.r6 = r.r6 && !x.sin && x.despues && x.despues.costo < x.antes.costo && x.despues.costo <= x.esperadoMax; }
      if(o.telefono) r.r6 = r.r6 && L.anchoOk;
      // r8 recarga
      await recarga(p); await prep(p); const tras = await p.evaluate(()=>({plan: JSON.stringify(S.plan), version: S.prefs.ultimoPlan && S.prefs.ultimoPlan.versionPlan}));
      r.r8 = o.stock || o.precioManual ? tras.version===plan.version : tras.plan===plan.plan && tras.version===plan.version;
      // r9 cambiar el perfil invalida el plan anterior
      const inv = await p.evaluate(()=>{ const a = estadoPlanActual(); S.prefs.alergias = (S.prefs.alergias||[]).concat("soya"); sincronizaHogar(); guardar("prefs"); const b = estadoPlanActual(); return {antes: a && a.estado, despues: b && b.estado, vigenteDespues: b ? b.vigente : null}; });
      r.r9 = inv.despues==="no_vigente" && inv.antes!=="no_vigente"; r.r9det = inv;
      return r;
    } finally{ await cierra(E); }
  }
  return {
  async "SIM-R12"(nav, base){
    const cs = [], act = {};
    for(const [nombre, o] of PERFILES){
      await paso(cs, nombre, async ()=>{ const r = await evalua(nav, base, nombre, o); act[nombre.slice(0, 3)] = r;
        const fallan = ["r1","r2","r3","r4","r5","r6","r7","r8","r9"].filter(k=>r[k]!==true);
        return {ok: fallan.length===0, det: Object.assign({fallan}, r)}; });
    }
    return {checks: cs, actual: act};
  }};
};
