// 14.ª ronda · BLOQUE C (P1) — planificador. Auditoría de la ronda 13 (R13-AUD) sobre 1ca00aa:
//  C.13 una semana (también la base «sin presión» o la única) que NO pasa su propia revisión (verificaCandidato: recetas,
//       seguridad, porciones, porción de cada protegido) no se presenta como plan válido;
//  C.14 generado / válido / factibilidad económica / adecuación nutricional son CUATRO estados separados;
//  C.15 si no hay alternativa segura dentro del presupuesto (o ningún producto seguro en el menú barato), se dice claramente;
//  C.16 protocolo nutricional apagado: nada queda «apto» y los perfiles protegidos no tienen metas numéricas;
//  C.17 matriz perfiles × presupuesto ($0 · sin configurar · ajustado · sin límite);
//  C.18 no se recortan nutrientes ni porciones para cuadrar el costo.
// Esperados: reglas del mandato, no valores copiados de la app. Datos SINTÉTICOS (perfiles ficticios).
export default h => {
  const {abre, paso, cierra} = h;
  const PREP = String.raw`
  window.__c14 = async o => { o = o || {}; __adulto(); Object.assign(S.perfil, {objetivo:"mantener", kcalManual:"", protManual:"", fuerza:"no", etapa:""}, o.perfil || {});
    S.prefs.franjas = ["Desayuno","Almuerzo","Once","Cena"]; S.prefs.miembros = o.miembros || []; S.prefs.alergias = []; S.prefs.estilo = ""; S.prefs.disgustos = o.disgustos || [];
    sincronizaHogar(); S.prefs.equipos = ["Cocina a gas","Sartén","Olla","Refrigerador","Hervidor","Horno","Congelador"]; S.prefs.bienvenida = {hecho:true};
    if(!window.__c14listo){ await new Promise(ok=>preparaPlanificador(ok)); window.__c14listo = true; }
    S.prefs.gastos = []; delete S.prefs.reserva; S.compras = {marcados:[], quitados:[], compromisos:[]}; S.despensa = []; S.plan = o.plan || {};
    S.prefs.presOrigen = null; S.prefs.sinLimite = o.pres==="sin_limite"; S.prefs.presupuesto = o.pres==="sin_dato" ? null : o.pres==="sin_limite" ? 120000 : o.pres;
    guardar("perfil","prefs","compras","plan","despensa"); COMPRA_MEMO = null; if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); };
  window.__armaC = () => { const r = planificaSemana("equilibrado"); S.plan = r.plan; S.prefs.ultimoPlan = anotaCaja(r.resumen); guardar("plan","prefs"); COMPRA_MEMO = null;
    const e = estadoPlanActual(); const d = document.createElement("div"); d.innerHTML = textoResumenPlan(S.prefs.ultimoPlan) || "";
    const ver = verificaCandidato(r, r), q = s => d.querySelector(s), cf = r.resumen.contratoFinal || {};
    const lib = r.resumen.referenciaLibre && r.resumen.referenciaLibre.plan, cob = r.resumen.coberturaSemana;
    return {n: Object.values(r.plan||{}).filter(s=>s && s.rec).length, ver: {ok: ver.ok, motivos: ver.motivos}, estado: e && e.estado, aprobado: e ? e.aprobado ?? null : null,
      valido: e ? (e.valido ?? null) : null, estados: e && e.estadosPlan ? e.estadosPlan : null, usada: cf.usada || null, cob,
      porciones: Object.values(r.plan||{}).filter(s=>s && s.rec).map(s=>s.porciones), porcHogar: porcionesHogar(), libre: lib ? Object.values(lib).map(s=>s.porciones) : null,
      metas: (m=>({kcal:m.kcal, prot:m.prot, seguro:!!m.seguro}))(metas()), fact: r.resumen.factibilidad ? r.resumen.factibilidad.estado : null, sinAlt: r.resumen.sinAlternativaEnPresupuesto ?? null,
      marcaNoValido: !!q("[data-plan-no-valido]"), marcaEstados: q("[data-estados-plan]") ? q("[data-estados-plan]").dataset : null,
      pastilla: (q(".pastilla")||{}).textContent || null, exceso: !!q("[data-resumen-exceso]"), texto: d.textContent.replace(/\s+/g, " ")}; };
  window.__menuC = () => new Promise(ok=>{ cierraModal(); modalMenuBarato(); let t = 0; const iv = setInterval(()=>{ const e = document.querySelector("#modal [data-mb-estado]"), m = document.querySelector("#modal");
    if(e || ++t > 300){ clearInterval(iv); const r = {estado: e ? e.dataset.mbEstado : null, quitados: !!document.querySelector("#modal [data-mb-prod-quitados]"), texto: m ? m.innerText.replace(/\s+/g, " ") : ""}; cierraModal(); ok(r); } }, 100); });
  `;
  const corre = (pag, f, a) => pag.evaluate(async ([P, f, a])=>{ (0,eval)(P); return await (0,eval)("(" + f + ")")(a); }, [PREP, f, a]);
  const PERFILES = [["adulto", {}, false], ["menor 12", {edad:12, peso:40, estatura:150}, true], ["embarazo", {sexo:"M", etapa:"embarazo"}, true]];
  const PRES = [["$0", 0], ["sin configurar", "sin_dato"], ["ajustado $15.000", 15000], ["sin límite", "sin_limite"]];
  return {
  async "PLA-R14"(nav, base){
    const E = await abre(nav, base); const {pag} = E; const cs = [], act = {};
    const caso = (nombre, fn, ok) => paso(cs, nombre, async ()=>{ const r = await fn(); act[nombre.slice(0, 6)] = r; return {ok: ok(r), det: r}; });
    try{
    // C.13 — semana que no pasa su propia revisión: una comida FIJADA (📌, se respeta al armar) con porciones inválidas (0)
    await caso("C.13.1 · semana con una comida fijada de porciones inválidas (0): la app dice que NO es un plan válido (no la presenta como tal)",
      async ()=>{ await corre(pag, `async ()=>{ await __c14({pres: 120000}); }`); return corre(pag, `async ()=>{ const r0 = S.recetas.find(r=>calzaFranja(datosReceta(r), "Almuerzo")>0 && compatibilidad(r).ok);
        S.plan = {"0|Almuerzo": {rec: r0.id, porciones: 0, fijo: true}}; guardar("plan"); return __armaC(); }`); },
      r=>r.ver.ok===false && r.valido===false && r.marcaNoValido && r.aprobado!==true && /no (?:es|la presento como) (?:un )?plan válido|no pasó su propia revisión/i.test(r.texto));
    await caso("C.13.2 · control: la misma semana sin la comida inválida pasa su revisión y NO lleva el aviso de no válida",
      async ()=>{ await corre(pag, `async ()=>{ await __c14({pres: 120000}); }`); return corre(pag, `async ()=>__armaC()`); },
      r=>r.ver.ok===true && r.valido===true && !r.marcaNoValido && r.n > 0);
    // C.14 — cuatro estados separados
    await caso("C.14 · generado / válido / factibilidad económica / adecuación nutricional son cuatro estados separados (y la adecuación sin protocolo es «sin confirmar», nunca «apta»)",
      ()=>corre(pag, `async ()=>{ await __c14({pres: 120000}); return __armaC(); }`),
      r=>!!r.estados && r.estados.generado===true && r.estados.valido===true && ["dentro","excede","incompleta","no_verificable","sin_limite","sin_limite_incompleta"].includes(r.estados.economico)
        && r.estados.adecuacion==="UNKNOWN" && !!r.marcaEstados && r.marcaEstados.adecuacion==="UNKNOWN");
    // C.15 — sin alternativa segura dentro del presupuesto
    await caso("C.15.1 · máximo $0 (sin dinero nuevo) y despensa vacía: la factibilidad es «excede» y se dice claramente que no hay una semana dentro del presupuesto (sin recortar comidas)",
      ()=>corre(pag, `async ()=>{ await __c14({pres: 0}); return __armaC(); }`),
      r=>r.fact==="excede" && r.sinAlt===true && r.exceso && /No encontré una semana que cumpla todo/.test(r.texto) && /No recorté comidas/.test(r.texto) && r.n > 0);
    await caso("C.15.2 · menú barato: si las restricciones dejan fuera productos y no hay menú, se dice que NO HAY un menú seguro y por qué (no solo «baja la proteína»)",
      ()=>corre(pag, `async ()=>{ await __c14({pres: 100000, disgustos: ["colun"]}); return __menuC(); }`),
      r=>r.estado==="sin_menu_seguro" && r.quitados && /No hay un menú seguro/.test(r.texto) && /etiqueta revisada/.test(r.texto));
    await caso("C.15.3 · control: sin restricciones el menú barato sí se arma (no se declara «sin menú seguro» por defecto)",
      ()=>corre(pag, `async ()=>{ await __c14({pres: 100000}); return __menuC(); }`),
      r=>r.estado!=null && r.estado!=="sin_menu_seguro");
    // C.16–C.18 — matriz perfiles × presupuesto
    for(const [np, perfil, prot] of PERFILES) for(const [nb, pres] of PRES){
      await caso(`C.17 · ${np} × ${nb}: arma, nada queda «apto» (protocolo apagado)${prot ? ", metas nulas" : ""}, presupuesto mostrado según su estado y sin recortar porciones ni cobertura`,
        ()=>corre(pag, `async a=>{ await __c14({perfil: a.perfil, pres: a.pres}); return __armaC(); }`, {perfil, pres}),
        r=>{ // (sin exigir el campo nuevo «estadosPlan»: eso lo mide C.14; aquí, solo el comportamiento, para no confundir un campo
          //  nuevo con un defecto real en la versión base)
          const base = r.n > 0 && r.estado!=="apto" && r.aprobado!==true && (!r.estados || r.estados.adecuacion==="UNKNOWN");
          const metas = prot ? (r.metas.seguro && r.metas.kcal==null && r.metas.prot==null) : (r.metas.kcal > 0 && !r.metas.seguro);
          const pas = pres==="sin_limite" ? /sin límite/.test(r.pastilla||"") : pres==="sin_dato" ? /Presupuesto sin configurar/.test(r.pastilla||"") : pres===0 ? r.fact!=="dentro" || r.estados && r.estados.desembolso===0 : true;
          // C.18: porciones del plan = las del hogar (nunca menos) y, si se usó la semana con presión de precio, su cobertura no es menor que la sin presión
          const porc = r.porciones.every(p=>p >= r.porcHogar - 1e-9);
          const cob = r.usada!=="con_presion" || !r.cob || !r.cob.conPresion || (r.cob.conPresion.k >= r.cob.sinPresion.k - 1e-4 && r.cob.conPresion.p >= r.cob.sinPresion.p - 1e-4);
          return base && metas && pas && porc && cob; });
    }
    } finally{ await cierra(E); }
    return {checks: cs, actual: act};
  }
  };
};
