// R12-06 (13.ª ronda, P1): el mismo NÚMERO de precios desconocidos no hace equivalentes dos semanas. 10.000 conocidos + 1 sin
// precio frente a 5.000 conocidos + OTRO sin precio: no se sabe cuál es más barata (lo desconocido puede costar cualquier
// cosa). Se fuerza de forma determinista: la semana sin presión es la REAL; la semana con presión es la misma con UNA comida
// cambiada por una copia idéntica en nutrientes (así la cobertura no decide) y cotizaPlan se reemplaza SOLO durante la
// prueba por montos fijados a mano (el esperado no depende de la función probada). Datos SINTÉTICOS.
export default h => {
  const {paso, chk, abre, cierra} = h;
  const PREP = String.raw`
  window.__prep6 = async () => { __adulto(); S.prefs.franjas = ["Desayuno","Almuerzo","Once","Cena"]; S.prefs.miembros = []; S.prefs.alergias = []; sincronizaHogar();
    S.prefs.equipos = ["Cocina a gas","Sartén","Olla","Refrigerador","Hervidor"]; S.prefs.bienvenida = {hecho:true};
    if(typeof preparaPlanificador==="function") await new Promise(ok=>preparaPlanificador(ok));
    S.prefs.gastos = []; S.compras = {marcados:[], quitados:[], compromisos:[]}; S.despensa = []; S.plan = {}; S.prefs.presupuesto = 200000; S.prefs.sinLimite = false;
    guardar("perfil","prefs","compras","plan","despensa"); COMPRA_MEMO = null; return true; };
  /* A = semana con presión de precio (una comida cambiada por una copia idéntica), B = semana sin presión (la real) */
  window.__corre6 = (A, B) => { const orig = planificaSemanaBase, cot0 = cotizaPlan; let libre = null, aj = null;
    const clon = x => JSON.parse(JSON.stringify({plan: x.plan, resumen: x.resumen}));
    planificaSemanaBase = function(modo, evita, opc = {}){
      if(!libre){ libre = orig(modo, evita, {sinPresion: true}); libre.__json = JSON.stringify(libre.plan); }
      if(opc.sinPresion) return libre;
      if(opc.pisoEstricto) return clon(libre);
      aj = clon(libre); const k = Object.keys(aj.plan).find(k=>aj.plan[k] && aj.plan[k].rec && !aj.plan[k].individual); const r0 = receta(aj.plan[k].rec);
      const copia = Object.assign(JSON.parse(JSON.stringify(r0)), {id: "qa13q-copia", nombre: r0.nombre + " (copia QA13)"}); S.recetas = S.recetas.filter(r=>r.id!==copia.id).concat(copia);
      aj.plan[k] = Object.assign({}, aj.plan[k], {rec: copia.id}); aj.__json = JSON.stringify(aj.plan); return aj; };
    const fija = x => Object.assign({consumo: x.d, caja: x.d, desembolso: x.d, desembolsoSinPrecio: x.d==null ? null : x.s, compraTotal: x.d, cmp: null, motivo: x.d==null ? "prueba" : null, contrato: "cotizaPlan"});
    cotizaPlan = plan => JSON.stringify(plan)===(libre && libre.__json) ? fija(B) : fija(A);
    let r; try{ r = planificaSemana("equilibrado"); } finally{ planificaSemanaBase = orig; cotizaPlan = cot0; }
    const pj = JSON.stringify(r.plan), usado = pj===(libre && libre.__json) ? "sin_presion" : aj && pj===aj.__json ? "con_presion" : "otro";
    /* auditoría 9 (R20-AUD-17/23, ruta real): la app solo muestra el resumen de la semana PUESTA (textoResumenPlan(S.prefs.ultimoPlan)
       con ese plan en S.plan). Antes la prueba lo dibujaba con S.plan vacío, una semana que no es la del resumen: desde el bloque C
       la comparación de costo de una semana que no es la puesta no se presenta como vigente, y 6.3/6.4 («sin nota») pasaban sin probar nada */
    S.plan = r.plan;
    const d = document.createElement("div"); d.innerHTML = textoResumenPlan(Object.assign({}, r.resumen)); const nota = d.querySelector("[data-comparacion-costo]");
    return {usado, comparacion: r.resumen.comparacionCosto ?? null, nota: nota ? nota.textContent.replace(/\s+/g, " ").trim() : null}; };
  `;
  const prep = async p => { await p.addScriptTag({content: PREP}); };
  const esc = async (nav, base, A, B) => { const E = await abre(nav, base); try{ await prep(E.pag); await E.pag.evaluate(async ()=>{ await __prep6(); });
    return await E.pag.evaluate(([A, B])=>__corre6(A, B), [A, B]); } finally{ await cierra(E); } };
  return {
  async "CMP-COSTO-R13"(nav, base){
    const cs = [], act = {};
    /* cada caso da DOS comprobaciones: la DECISIÓN (qué semana se usa: detecta el error real) y el INFORME (comparación y
       nota a la vista: en b6b7aa2 falla también porque el campo no existía; ver auditoría en RONDA13_REGISTRO.md) */
    const caso = async (nombre, A, B, juzga) => { let x = null;
      await paso(cs, nombre + " — decisión", async ()=>{ x = await esc(nav, base, A, B); act[nombre.slice(0, 3)] = x; return {ok: x.usado===juzga.usado, det: x}; });
      cs.push(chk(nombre + " — informe", !!x && !!juzga.informe(x), x)); };
    await caso("6.1 con presión $5.000 + 1 sin precio, sin presión $10.000 + OTRO sin precio: NO se declara más barata (inconclusa); se deja la semana sin presión y se muestra la duda con los mínimos conocidos",
      {d:5000, s:1}, {d:10000, s:1},
      {usado:"sin_presion", informe: x=>x.comparacion && x.comparacion.estado==="inconclusa" && x.comparacion.minimoA===5000 && x.comparacion.minimoB===10000 && !!x.nota && /5\.000/.test(x.nota) && /10\.000/.test(x.nota) && /no se puede saber/.test(x.nota)});
    await caso("6.2 con presión $5.000 + 1 sin precio, sin presión $10.000 sin faltantes: inconclusa (lo desconocido podría pasar de $5.000)",
      {d:5000, s:1}, {d:10000, s:0}, {usado:"sin_presion", informe: x=>x.comparacion && x.comparacion.estado==="inconclusa" && !!x.nota});
    await caso("6.3 control: con presión $5.000 SIN faltantes, sin presión $10.000 + 1 sin precio: SÍ es más barata con certeza → se usa la semana con presión",
      {d:5000, s:0}, {d:10000, s:1}, {usado:"con_presion", informe: x=>x.comparacion && x.comparacion.estado==="cierta" && !x.nota});
    await caso("6.4 control: con presión $12.000, sin presión $10.000 (ambas completas): no es más barata → sin presión, sin nota de duda",
      {d:12000, s:0}, {d:10000, s:0}, {usado:"sin_presion", informe: x=>x.comparacion && x.comparacion.estado==="no" && !x.nota});
    await caso("6.5 la semana con presión no se pudo cotizar (desembolso desconocido): no verificable → sin presión",
      {d:null, s:null}, {d:10000, s:0}, {usado:"sin_presion", informe: x=>x.comparacion && x.comparacion.estado==="no_verificable"});
    // 6.6 la regla misma, en los dos sentidos: con faltantes en los dos lados ninguna es «cierta»
    await paso(cs, "6.6 comparaDesembolso: 10.000 + 1 frente a 5.000 + 1 (en los dos sentidos) nunca da «cierta»; 5.000 + 0 frente a 10.000 + 1 sí", async ()=>{
      const E = await abre(nav, base); try{ const r = await E.pag.evaluate(()=>typeof comparaDesembolso!=="function" ? null : [
          comparaDesembolso({desembolso:5000, desembolsoSinPrecio:1}, {desembolso:10000, desembolsoSinPrecio:1}).estado,
          comparaDesembolso({desembolso:10000, desembolsoSinPrecio:1}, {desembolso:5000, desembolsoSinPrecio:1}).estado,
          comparaDesembolso({desembolso:5000, desembolsoSinPrecio:0}, {desembolso:10000, desembolsoSinPrecio:1}).estado]);
        act.c66 = r; return {ok: !!r && r[0]==="inconclusa" && r[1]==="no" && r[2]==="cierta", det: r}; } finally{ await cierra(E); } });
    return {checks: cs, actual: act};
  }};
};
