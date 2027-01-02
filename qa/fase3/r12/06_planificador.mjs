// Bloque F (R11-07): ramas de rechazo del segundo intento del planificador (pisoEstricto), de forma DETERMINISTA.
// Cómo se fuerza: la función interna planificaSemanaBase se envuelve SOLO durante la prueba. La semana sin presión de precio
// es la REAL (catálogo completo de recetas); el primer intento con presión es esa misma semana con la cobertura semanal
// rebajada un 1 % en tres días (dentro de la tolerancia por día, fuera de la semanal), lo que obliga al segundo intento; el
// candidato del segundo intento es la semana real con UN cambio controlado por escenario. El candidato «miente» a propósito
// en su resumen (cobertura igual a la semana sin presión y caja $1): la app no debe creerle (debe recalcular desde el plan).
// Las recetas sintéticas «Guiso QA12» copian los nutrientes por porción de la receta que reemplazan (o una fracción) y su
// precio se fija a mano; así el resultado esperado se conoce de antemano y no depende de la función probada.
export default h => {
  const {paso, chk, abre, cierra} = h;
  const PREP = String.raw`
  window.__prepF = async (o = {}) => { __adulto(); S.prefs.franjas = ["Desayuno","Almuerzo","Once","Cena"];
    S.prefs.miembros = o.miembros || []; S.prefs.alergias = []; sincronizaHogar();
    S.prefs.equipos = ["Cocina a gas","Sartén","Olla","Refrigerador","Hervidor"]; S.prefs.bienvenida = {hecho:true};
    if(typeof preparaPlanificador==="function") await new Promise(ok=>preparaPlanificador(ok));
    S.prefs.gastos = []; S.prefs.gastosBorrados = []; delete S.prefs.reserva; S.compras = {marcados:[], quitados:[], compromisos:[]}; S.despensa = []; S.plan = {};
    S.recetas = S.recetas.filter(r=>!/^qa12q-/.test(r.id)); S.alimentos = S.alimentos.filter(a=>!/^qa12f-/.test(a.id)); S.precios = S.precios.filter(p=>!/^qa12f-/.test(p.alim));
    S.prefs.presupuesto = o.presupuesto || 200000; S.prefs.sinLimite = false; S.prefs.presOrigen = null;
    guardar("perfil","prefs","compras","plan","despensa","recetas","alimentos","precios"); COMPRA_MEMO = null; if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); return true; };
  /* receta sintética con los nutrientes por porción de la receta orig × fk (un solo ingrediente sintético) */
  window.__Q = (id, orig, o = {}) => { const c0 = calculaReceta(receta(orig), null).porPorcion, fk = o.fk==null ? 1 : o.fk, Ko = n(c0.kcal)*fk, Po = n(c0.prot)*fk;
    const fid = "qa12f-" + id; __alim({id: fid, nombre: (o.alergeno ? o.alergeno + " " : "") + "Guiso QA12 " + id, cat: "Legumbres", kcal: 100, prot: Ko > 0 ? 100*Po/Ko : 0, carb: 5, grasa: 1, fib: 1, origen: "personal"});
    const rec = {id: "qa12q-" + id, nombre: "Guiso QA12 " + id, porciones: 1, ing: [{alim: fid, g: Math.max(1, Ko)}], pasos: ["Cocer."], franja: [String(o.franja||"Almuerzo")], revisada: true};
    S.recetas = S.recetas.filter(r=>r.id!==rec.id).concat(rec);
    for(let i = 0; i < 3; i++){ const k = n(calculaReceta(rec, null).porPorcion.kcal); if(k > 0 && Math.abs(k - Ko) > 0.5) rec.ing[0].g = rec.ing[0].g*Ko/k; }
    if(!o.sinPrecio) S.precios.push({id: uid(), alim: fid, tienda: TIENDA_SOLO || "QA", tipo: "ref", precio: o.precio==null ? 1 : o.precio, cant: 1000, unidad: "g", merma: 0, mermaTipo: "pct", fecha: hoyISO(), oferta: false, origen: "manual"});
    COMPRA_MEMO = null; if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
    const c1 = calculaReceta(rec, null).porPorcion; return {id: rec.id, fid, Ko, Po, kcal: n(c1.kcal), prot: n(c1.prot)}; };
  /* corre planificaSemana con planificaSemanaBase envuelta; mod(cand, libre) cambia el candidato del segundo intento */
  window.__forzar = (mod, o = {}) => { const orig = planificaSemanaBase, m = metas(); let libre = null, cand = null, nEstricto = 0, info = null;
    const clon = x => JSON.parse(JSON.stringify({plan: x.plan, resumen: x.resumen}));
    planificaSemanaBase = function(modo, evita, opc = {}){
      if(!libre){ libre = orig(modo, evita, {sinPresion: true}); libre.__json = JSON.stringify(libre.plan); }
      if(opc.sinPresion) return libre;
      if(opc.pisoEstricto){ nEstricto++; cand = clon(libre); info = mod(cand, libre) || null; cand.resumen.caja = 1; cand.__json = JSON.stringify(cand.plan); return cand; }
      const a = clon(libre); if(o.primero) { info = o.primero(a, libre) || null; return a; }
      a.resumen.porDia = a.resumen.porDia.map((x, d)=> d < 3 ? Object.assign({}, x, {k: Math.min(x.k, m.kcal) - 0.01*m.kcal, p: Math.min(x.p, m.prot) - 0.005*m.prot}) : x); return a; };
    let r; try{ r = planificaSemana("equilibrado"); } finally{ planificaSemanaBase = orig; }
    const pj = JSON.stringify(r.plan), usado = cand && pj===cand.__json ? "candidato" : libre && pj===libre.__json ? "libre" : "otro";
    const f = r.resumen.factibilidad || {};
    return {usado, nEstricto, info, r2: r.resumen.segundoIntento || null, protegida: r.resumen.suficienciaProtegida, estado: f.estado || null, cabe: r.resumen.cabeEnMaximo ?? null,
      sinAlt: r.resumen.sinAlternativaEnPresupuesto ?? null, desembolso: f.desembolso ?? null}; };
  /* espacio del plan a reemplazar: una comida con receta de costo conocido (sin ingredientes sin precio) y kcal > 0 */
  window.__espacio = libre => Object.keys(libre.plan).filter(k=>libre.plan[k] && libre.plan[k].rec && !libre.plan[k].individual).find(k=>{ const r = receta(libre.plan[k].rec), c = calculaReceta(r, null);
    return c && c.sinPrecio.length===0 && n(c.costoPorcion) > 0 && n(c.porPorcion.kcal) > 0; });
  `;
  const prep = async p => { await p.addScriptTag({content: PREP}); };
  // ejecuta un escenario en una página nueva (sin estado compartido entre escenarios)
  const esc = async (nav, base, o, fn) => { const E = await abre(nav, base); try{ await prep(E.pag); await E.pag.evaluate(async o=>{ await __prepF(o); }, o); return await E.pag.evaluate(fn); } finally{ await cierra(E); } };
  const des = r => r ? (r.desembolso ?? r.caja) : undefined, desL = r => r ? (r.desembolsoSinPresion ?? r.cajaSinPresion) : undefined;   // en 4bcb714 el mismo valor se llamaba «caja»
  const rechazado = (x, campo) => x.nEstricto===1 && x.usado==="libre" && x.protegida===true && x.r2 && x.r2[campo]===false;
  return {
  async "PLA-R12"(nav, base){
    const cs = [], act = {};
    const caso = (nombre, o, fn, juzga) => paso(cs, nombre, async ()=>{ const x = await esc(nav, base, o, fn); act[nombre.slice(0, 6)] = x; return {ok: !!juzga(x), det: x}; });
    // controles positivos: el MISMO montaje acepta un candidato correcto (si no, los rechazos no probarían nada)
    await caso("F.0a · CONTROL POSITIVO: candidato igual de nutritivo, más barato, seguro y completo → se ACEPTA (el montaje sí llega al segundo intento)", {},
      ()=>__forzar((c, l)=>{ const k = __espacio(l), q = __Q("pos", l.plan[k].rec); c.plan[k] = Object.assign({}, c.plan[k], {rec: q.id}); return {k, q}; }),
      x=>{ act.F0a = x; return x.nEstricto===1 && x.usado==="candidato" && x.protegida===false && x.r2 && x.r2.seguridad && x.r2.cobertura && x.r2.costoReal && des(x.r2) < desL(x.r2); });
    cs.push(chk("F.0a (informe) · el segundo intento informa sus comprobaciones INDEPENDIENTES (comidas, porciones, protegidos, cobertura recalculada) y todas dan sí en el control", !!(act.F0a && act.F0a.r2 && act.F0a.r2.comidas===true && act.F0a.r2.porciones===true && act.F0a.r2.protegidos===true && act.F0a.r2.coberturaRecalculada===true), act.F0a && act.F0a.r2));
    await caso("F.1 · mejora el precio pero incumple la ALERGIA de un integrante (adulto, maní) → rechazado por seguridad", {miembros: [{id:"qa12-m1", nombre:"Integrante QA12", edad:40, sexo:"M", peso:60, alergias:["maní"], excluye:[]}]},
      ()=>__forzar((c, l)=>{ const k = __espacio(l), q = __Q("ale", l.plan[k].rec, {alergeno: "Maní"}); c.plan[k] = Object.assign({}, c.plan[k], {rec: q.id}); return {k, q, estricta: compatibilidad(receta(q.id)).estricta}; }),
      x=>rechazado(x, "seguridad") && x.info && x.info.estricta===true);
    await caso("F.2 · mejora el precio pero EMPEORA la cobertura (70 % de los nutrientes de la comida reemplazada; el resumen del candidato dice que no cambió) → rechazado por cobertura recalculada", {},
      ()=>__forzar((c, l)=>{ const k = __espacio(l), q = __Q("cob", l.plan[k].rec, {fk: 0.7}); c.plan[k] = Object.assign({}, c.plan[k], {rec: q.id}); return {k, q}; }),
      x=>rechazado(x, "cobertura") && x.r2.coberturaRecalculada===false);
    await caso("F.3 · conserva la cobertura pero CUESTA MÁS (desembolso real; el resumen del candidato dice $1) → rechazado por costo real", {},
      ()=>__forzar((c, l)=>{ const k = __espacio(l), q = __Q("caro", l.plan[k].rec, {precio: 5e6}); c.plan[k] = Object.assign({}, c.plan[k], {rec: q.id}); return {k, q}; }),
      x=>rechazado(x, "costoReal") && des(x.r2) > desL(x.r2));
    await caso("F.4 · conserva la cobertura y es más barato pero EXCEDE el presupuesto ($1.000): se usa la opción más barata, pero NUNCA se declara factible (estado «excede», sin alternativa en el presupuesto)", {presupuesto: 1000},
      ()=>__forzar((c, l)=>{ const k = __espacio(l), q = __Q("pres", l.plan[k].rec); c.plan[k] = Object.assign({}, c.plan[k], {rec: q.id}); return {k, q}; }),
      x=>x.nEstricto===1 && x.r2 && x.r2.presupuesto==="excede" && x.estado==="excede" && x.cabe===false && x.sinAlt===true);
    await caso("F.5 · tiene un ingrediente SIN PRECIO (no se toma como $0) → rechazado por costo real (más precios desconocidos)", {},
      ()=>__forzar((c, l)=>{ const k = __espacio(l), q = __Q("sinp", l.plan[k].rec, {sinPrecio: true}); c.plan[k] = Object.assign({}, c.plan[k], {rec: q.id}); return {k, q}; }),
      x=>rechazado(x, "costoReal") && x.r2.sinPrecio > x.r2.sinPrecioSinPresion);
    await caso("F.6 · tiene una PORCIÓN INVÁLIDA (−1) → rechazado por porciones", {},
      ()=>__forzar((c, l)=>{ const k = __espacio(l), q = __Q("porc", l.plan[k].rec); c.plan[k] = Object.assign({}, c.plan[k], {rec: q.id, porciones: -1}); return {k}; }),
      x=>rechazado(x, "porciones"));
    await caso("F.7 · OMITE una comida obligatoria → rechazado (faltan comidas)", {},
      ()=>__forzar((c, l)=>{ const k = __espacio(l); delete c.plan[k]; return {k}; }),
      x=>rechazado(x, "comidas"));
    await caso("F.7b · OMITE una comida obligatoria pero COMPENSA en otra comida del mismo día (misma cobertura, más barato): solo la comprobación de comidas lo detecta → rechazado (faltan comidas)", {},
      ()=>__forzar((c, l)=>{ const k = __espacio(l), d = k.split("|")[0], pp = id=>calculaReceta(receta(id), null).porPorcion;
        const k2 = Object.keys(l.plan).find(x=>x!==k && x.split("|")[0]===d && l.plan[x] && l.plan[x].rec && !l.plan[x].individual && n(pp(l.plan[x].rec).kcal) > 0 && n(pp(l.plan[x].rec).prot) > 0);
        if(!k2) return {error: "sin otra comida con kcal y proteína ese día"};
        const a = pp(l.plan[k].rec), b = pp(l.plan[k2].rec), fk = 1.1*Math.max(2, (n(b.kcal) + n(a.kcal))/n(b.kcal), (n(b.prot) + n(a.prot))/n(b.prot));
        const q = __Q("comp", l.plan[k2].rec, {fk}); delete c.plan[k]; c.plan[k2] = Object.assign({}, c.plan[k2], {rec: q.id}); return {k, k2, fk, q}; }),
      x=>rechazado(x, "comidas") && x.r2.coberturaRecalculada===true && x.r2.seguridad===true && x.r2.porciones===true);
    await caso("F.8 · OMITE un día completo (domingo) → rechazado (faltan comidas)", {},
      ()=>__forzar((c)=>{ const ks = Object.keys(c.plan).filter(k=>k.startsWith("6|")); ks.forEach(k=>{ delete c.plan[k]; }); return {ks}; }),
      x=>rechazado(x, "comidas") && x.info && x.info.ks.length > 0);
    await caso("F.9 · REUTILIZA stock ya RESERVADO (10 kg del ingrediente, todo reservado para otra comida): el desembolso real lo compra → rechazado por costo real", {},
      ()=>__forzar((c, l)=>{ const k = __espacio(l), q = __Q("res", l.plan[k].rec, {precio: 5e6});
        S.despensa = (S.despensa||[]).concat({id: "qa12-lote", nombre: "Guiso QA12 res", alim: q.fid, cantidad: 10000, cantidadInicial: 10000, unidad: "g", vence: null, origen: "compra", fecha: hoyISO(), compra: hoyISO(), verificado: true, lugar: "despensa", reservadoG: 10000});
        COMPRA_MEMO = null; c.plan[k] = Object.assign({}, c.plan[k], {rec: q.id}); return {k, q}; }),
      x=>rechazado(x, "costoReal"));
    await caso("F.9b · CONTROL del F.9: el mismo stock SIN reservar sí cubre el ingrediente → el candidato es más barato y se acepta (el rechazo de F.9 se debe a la reserva)", {},
      ()=>__forzar((c, l)=>{ const k = __espacio(l), q = __Q("res", l.plan[k].rec, {precio: 5e6});
        S.despensa = (S.despensa||[]).concat({id: "qa12-lote", nombre: "Guiso QA12 res", alim: q.fid, cantidad: 10000, cantidadInicial: 10000, unidad: "g", vence: null, origen: "compra", fecha: hoyISO(), compra: hoyISO(), verificado: true, lugar: "despensa", reservadoG: 0});
        COMPRA_MEMO = null; c.plan[k] = Object.assign({}, c.plan[k], {rec: q.id}); return {k, q}; }),
      x=>x.nEstricto===1 && x.usado==="candidato" && x.r2 && x.r2.costoReal===true);
    await caso("F.10 · incluye una RECETA ELIMINADA → rechazado por seguridad (la receta no existe)", {},
      ()=>__forzar((c, l)=>{ const k = __espacio(l), q = __Q("elim", l.plan[k].rec); S.recetas = S.recetas.filter(r=>r.id!==q.id); c.plan[k] = Object.assign({}, c.plan[k], {rec: q.id}); return {k}; }),
      x=>rechazado(x, "seguridad"));
    const NINO = [{id:"qa12-n", nombre:"Integrante QA12 menor", edad:9, sexo:"H", peso:30, alergias:[], excluye:[]}];
    await caso("F.0b · CONTROL POSITIVO con un integrante PROTEGIDO (9 años): candidato correcto (mismas porciones) → se acepta", {miembros: NINO},
      ()=>__forzar((c, l)=>{ const k = __espacio(l), q = __Q("posn", l.plan[k].rec); c.plan[k] = Object.assign({}, c.plan[k], {rec: q.id}); return {k, q, porciones: l.plan[k].porciones, protegidas: porcionesProtegidas()}; }),
      x=>{ act.F0b = x; return x.nEstricto===1 && x.usado==="candidato" && x.protegida===false && x.r2 && x.r2.seguridad && x.r2.costoReal && x.info && x.info.protegidas > 0; });
    cs.push(chk("F.0b (informe) · con el integrante protegido, la comprobación independiente de su porción da sí en el control", !!(act.F0b && act.F0b.r2 && act.F0b.r2.protegidos===true), act.F0b && act.F0b.r2));
    await caso("F.11 · PORCIONES INCORRECTAS de un integrante protegido (la comida trae 0,3 porciones y el menor necesita 0,6) → rechazado (porción del protegido)", {miembros: NINO},
      ()=>__forzar((c, l)=>{ const k = __espacio(l), q = __Q("prot", l.plan[k].rec, {fk: 6}); c.plan[k] = Object.assign({}, c.plan[k], {rec: q.id, porciones: 0.3}); delete c.plan[k].ajuste; return {k, protegidas: porcionesProtegidas()}; }),
      x=>rechazado(x, "protegidos"));
    // noAbarata (sin segundo intento): el primer intento con presión dice costar $1 pero su desembolso real es mayor
    await caso("F.12 · noAbarata usa el DESEMBOLSO real: un primer intento con la misma cobertura que dice costar $1 pero que en la compra real cuesta más → se usa la semana sin presión", {},
      ()=>__forzar(()=>null, {primero: (a, l)=>{ const k = __espacio(l), q = __Q("noab", l.plan[k].rec, {precio: 5e6}); a.plan[k] = Object.assign({}, a.plan[k], {rec: q.id}); a.resumen.caja = 1; return {k}; }}),
      x=>x.nEstricto===0 && x.usado==="libre");
    return {checks: cs, actual: act};
  }};
};
