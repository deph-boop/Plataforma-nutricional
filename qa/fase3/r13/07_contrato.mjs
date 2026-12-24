// R12-07 (13.ª ronda, P1): UN contrato final (verificaCandidato) para TODOS los candidatos del planificador. Antes solo el
// segundo intento se recalculaba desde el plan; el PRIMER candidato con presión de precio se juzgaba por su propio resumen
// (porDia). Se fuerza de forma determinista: la semana sin presión es la REAL; el candidato es esa semana con UN cambio y
// conserva el resumen de la semana real (es decir, «miente»: dice tener la misma cobertura). cotizaPlan se fija a mano
// durante la prueba (candidato $5.000, sin presión $10.000, sin faltantes): el costo nunca es lo que decide aquí.
// Tolerancias SIN cambios: 2 pp en calorías y 1 pp en proteína (TOL_COB). Datos SINTÉTICOS.
export default h => {
  const {paso, chk, abre, cierra} = h;
  const PREP = String.raw`
  window.__prep7 = async (o = {}) => { __adulto(); S.prefs.franjas = ["Desayuno","Almuerzo","Once","Cena"]; S.prefs.miembros = o.miembros || []; S.prefs.alergias = []; sincronizaHogar();
    S.prefs.equipos = ["Cocina a gas","Sartén","Olla","Refrigerador","Hervidor"]; S.prefs.bienvenida = {hecho:true};
    if(typeof preparaPlanificador==="function") await new Promise(ok=>preparaPlanificador(ok));
    S.prefs.gastos = []; S.compras = {marcados:[], quitados:[], compromisos:[]}; S.despensa = []; S.plan = {}; S.prefs.presupuesto = 200000; S.prefs.sinLimite = false;
    __alim({id:"qa13-mani", ref:"fdc:qa13mani", nombre:"Maní tostado", cat:"Frutos secos", kcal:600, prot:25, carb:15, gras:50});
    guardar("perfil","prefs","compras","plan","despensa","alimentos"); COMPRA_MEMO = null; if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); return true; };
  /* copia de la receta de un espacio (mismos ingredientes × fk; con maní si se pide) */
  window.__copia7 = (rec, id, o = {}) => { const r0 = receta(rec); const c = JSON.parse(JSON.stringify(r0)); c.id = id; c.nombre = r0.nombre + " (QA13 " + id + ")";
    c.ing = c.ing.map(i=>Object.assign({}, i, {g: n(i.g)*(o.fk==null ? 1 : o.fk)})); if(o.mani) c.ing.push({alim:"qa13-mani", g:20});
    S.recetas = S.recetas.filter(r=>r.id!==id).concat(c); COMPRA_MEMO = null; if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); return id; };
  /* mod1 cambia el PRIMER candidato (con presión); mod2 el del segundo intento (por defecto, la semana sin presión tal cual) */
  window.__corre7 = (mod1, mod2) => { const orig = planificaSemanaBase, cot0 = cotizaPlan; let libre = null, c1 = null, c2 = null, n2 = 0;
    const clon = x => JSON.parse(JSON.stringify({plan: x.plan, resumen: x.resumen}));
    const espacio = p => Object.keys(p).filter(k=>p[k] && p[k].rec && !p[k].individual && String(k).split("|")[1]!=="Colación").find(k=>{ const c = calculaReceta(receta(p[k].rec), null); return c && n(c.porPorcion.kcal) > 50; });
    planificaSemanaBase = function(modo, evita, opc = {}){
      if(!libre){ libre = orig(modo, evita, {sinPresion: true}); libre.__json = JSON.stringify(libre.plan); }
      if(opc.sinPresion) return libre;
      if(opc.pisoEstricto){ n2++; c2 = clon(libre); if(mod2) mod2(c2, espacio(c2.plan)); c2.__json = JSON.stringify(c2.plan); return c2; }
      c1 = clon(libre); mod1(c1, espacio(c1.plan)); c1.__json = JSON.stringify(c1.plan); return c1; };
    const fija = d => ({consumo: d, caja: d, desembolso: d, desembolsoSinPrecio: 0, compraTotal: d, cmp: null, motivo: null, contrato: "cotizaPlan"});
    cotizaPlan = plan => fija(JSON.stringify(plan)===(libre && libre.__json) ? 10000 : 5000);
    let r; try{ r = planificaSemana("equilibrado"); } finally{ planificaSemanaBase = orig; cotizaPlan = cot0; }
    const pj = JSON.stringify(r.plan), usado = pj===(libre && libre.__json) ? "sin_presion" : c1 && pj===c1.__json ? "primero" : c2 && pj===c2.__json ? "segundo" : "otro";
    const cf = r.resumen.contratoFinal || null;
    return {usado, n2, contrato: cf ? {usada: cf.usada, ok: cf.verificacion ? cf.verificacion.ok : null, motivos: cf.verificacion ? cf.verificacion.motivos : null, primero: cf.primero || null, finanzas: cf.finanzas || null} : null,
      tol: typeof TOL_COB!=="undefined" ? TOL_COB : null}; };
  `;
  const prep = async p => { await p.addScriptTag({content: PREP}); };
  const esc = async (nav, base, o, fn) => { const E = await abre(nav, base); try{ await prep(E.pag); await E.pag.evaluate(async o=>{ await __prep7(o); }, o); return await E.pag.evaluate(fn); } finally{ await cierra(E); } };
  const M1 = [{id:"qa13-m1", nombre:"Integrante QA13", edad:40, sexo:"M", peso:60, alergias:["maní"], excluye:[]}];
  return {
  async "CON-R13"(nav, base){
    const cs = [], act = {};
    const caso = (nombre, o, fn, juzga) => paso(cs, nombre, async ()=>{ const x = await esc(nav, base, o, fn); act[nombre.slice(0, 3)] = x; return {ok: !!juzga(x), det: x}; });
    await caso("7.0 CONTROL POSITIVO: el primer candidato cambia una comida por una copia idéntica (misma cobertura, segura, completa) y cuesta menos → se USA (el montaje sí llega a la decisión)", {},
      ()=>__corre7((c, k)=>{ c.plan[k] = Object.assign({}, c.plan[k], {rec: __copia7(c.plan[k].rec, "qa13c-igual")}); }),
      x=>x.usado==="primero");   // solo la decisión (el informe del contrato se mide en 7.7)
    await caso("7.1 el PRIMER candidato baja la cobertura (70 % de los ingredientes de una comida) y su resumen dice que no cambió → rechazado por la cobertura recalculada desde el plan", {},
      ()=>__corre7((c, k)=>{ c.plan[k] = Object.assign({}, c.plan[k], {rec: __copia7(c.plan[k].rec, "qa13c-70", {fk: 0.7})}); }),
      x=>x.usado==="sin_presion" && x.contrato && x.contrato.primero && x.contrato.primero.ok===false && x.contrato.primero.motivos.includes("cobertura"));
    await caso("7.2 el PRIMER candidato trae maní para un integrante alérgico (su resumen no lo dice) → rechazado por seguridad", {miembros: M1},
      ()=>__corre7((c, k)=>{ c.plan[k] = Object.assign({}, c.plan[k], {rec: __copia7(c.plan[k].rec, "qa13c-mani", {mani: true})}); }),
      x=>x.usado!=="primero" && x.contrato && x.contrato.primero && x.contrato.primero.ok===false && x.contrato.primero.motivos.includes("seguridad"));
    await caso("7.3 el PRIMER candidato tiene porciones ilegibles en una comida → rechazado", {},
      ()=>__corre7((c, k)=>{ c.plan[k] = Object.assign({}, c.plan[k], {porciones: "abc"}); }),
      x=>x.usado!=="primero" && x.contrato && x.contrato.primero && x.contrato.primero.motivos.includes("porciones inválidas"));
    await caso("7.4 al PRIMER candidato le falta una comida obligatoria (el resumen la sigue contando) → rechazado", {},
      ()=>__corre7((c, k)=>{ delete c.plan[k]; }),
      x=>x.usado!=="primero" && x.contrato && x.contrato.primero && x.contrato.primero.motivos.some(m=>/faltan comidas/.test(m)));
    await caso("7.5 el PRIMER candidato usa una receta que ya no existe → rechazado", {},
      ()=>__corre7((c, k)=>{ c.plan[k] = Object.assign({}, c.plan[k], {rec: "qa13-no-existe"}); }),
      x=>x.usado!=="primero" && x.contrato && x.contrato.primero && x.contrato.primero.motivos.includes("receta eliminada"));
    await caso("7.6 el SEGUNDO candidato baja la cobertura con el resumen intacto → rechazado (misma regla para los dos)", {},
      ()=>__corre7((c, k)=>{ delete c.plan[k]; }, (c, k)=>{ c.plan[k] = Object.assign({}, c.plan[k], {rec: __copia7(c.plan[k].rec, "qa13c2-70", {fk: 0.7})}); }),
      // 14.ª ronda (R13-AUD E.27, más estricta): además, la semana que queda (sin presión) pasa su PROPIA revisión
      x=>x.n2===1 && x.usado==="sin_presion" && x.contrato && x.contrato.usada==="sin_presion" && x.contrato.ok===true);
    await caso("7.7 el plan final informa su contrato: verificación desde el plan, costo comparado y estado financiero del motor central", {},
      ()=>__corre7((c, k)=>{ c.plan[k] = Object.assign({}, c.plan[k], {rec: __copia7(c.plan[k].rec, "qa13c-igual")}); }),
      x=>x.contrato && x.contrato.ok===true && x.contrato.finanzas && typeof x.contrato.finanzas.estado==="string");
    await paso(cs, "7.8 las tolerancias NO cambiaron: 2 pp en calorías y 1 pp en proteína", async ()=>{
      const E = await abre(nav, base); try{ const t = await E.pag.evaluate(()=>typeof TOL_COB!=="undefined" ? TOL_COB : null); act.tol = t; return {ok: !!t && t.kcal===0.02 && t.prot===0.01, det: t}; } finally{ await cierra(E); } });
    /* R13-NEW-03 (regresión de esta ronda, encontrada por tests/test_qa_perfiles.py): en un perfil PROTEGIDO (menor,
       embarazo, lactancia: metas().seguro) no hay cobertura semanal numérica; si el primer candidato no cumplía el contrato,
       R12-07 abría el segundo intento, que la usaba → «Cannot read properties of null (reading 'k')» y no había semana. */
    const menorJS = `Object.assign(S.perfil, {edad:16, sexo:"H", estatura:170, peso:60, actividad:1.375, objetivo:"bajar", kcalManual:"", protManual:"", etapa:""}); guardar("perfil"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); COMPRA_MEMO = null;`;
    await caso("7.9 R13-NEW-03 · PERFIL PROTEGIDO (16 años) y el PRIMER candidato no cumple el contrato (70 % de una comida) → el planificador NO se cae y usa la semana sin presión", {},
      `(()=>{ ${menorJS} let e = null, x = null;
        try{ x = __corre7((c, k)=>{ c.plan[k] = Object.assign({}, c.plan[k], {rec: __copia7(c.plan[k].rec, "qa13c-m70", {fk: 0.7})}); }); }catch(err){ e = String(err && err.message || err); }
        return {error: e, seguro: !!metas().seguro, usado: x && x.usado, contrato: x && x.contrato ? {usada: x.contrato.usada, primero: x.contrato.primero} : null}; })()`,
      x=>x.seguro && x.error===null && x.usado==="sin_presion");
    await caso("7.10 R13-NEW-03 · el mismo perfil protegido, SIN montajes, con máximo $20.000: hay semana, metas nulas y nada «apto»", {},
      `(()=>{ ${menorJS} S.prefs.presupuesto = 20000; guardar("prefs"); let e = null, r = null;
        try{ r = conSobras(()=>planificaSemana("equilibrado")); }catch(err){ e = String(err && err.message || err); }
        let est = null; if(r){ S.plan = r.plan; S.prefs.ultimoPlan = anotaCaja(r.resumen); guardar("plan","prefs"); const ef = estadoPlanActual(); est = ef ? {estado: ef.estado, aprobado: ef.aprobado ?? null} : null; }
        return {error: e, seguro: !!metas().seguro, comidas: r ? Object.values(r.plan||{}).filter(s=>s && s.rec).length : 0, est, metaKcal: metas().kcal}; })()`,
      x=>x.seguro && x.error===null && x.comidas > 0 && x.est && x.est.estado!=="apto" && x.est.aprobado!==true && x.metaKcal===null);
    return {checks: cs, actual: act};
  }};
};
