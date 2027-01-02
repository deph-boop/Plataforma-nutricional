// R12-09 (13.ª ronda, P2): PRESUPUESTO DESCONOCIDO. maxSemana() devuelve 0 cuando no hay máximo anotado (es para el
// planificador: sin holgura). En PANTALLA eso no puede verse como «$0»: debe decir «Presupuesto sin configurar». Cero
// (anotado $0), desconocido y sin límite son tres estados distintos en todas las pantallas: Inicio, Mi semana, Compras,
// Presupuesto (máximo, reserva, operativo, panel, equivalencias) y el resumen del plan armado. Datos SINTÉTICOS.
export default h => {
  const {abre, chk, paso} = h;
  // texto visible de cada pantalla con un máximo dado: "cero" ($0 anotado), "sin_dato" (vacío) o "sin_limite"
  const PANTALLAS = String.raw`async k => {
    __adulto(); S.prefs.franjas = ["Almuerzo"]; S.prefs.presOrigen = null; S.prefs.presMeses = {};
    S.prefs.sinLimite = k==="sin_limite"; S.prefs.presupuesto = k==="cero" ? 0 : k==="sin_dato" ? null : 50000; delete S.prefs.reserva;
    S.prefs.bienvenida = Object.assign({}, S.prefs.bienvenida, {hecho:true}); S.despensa = []; S.compras = {marcados:[], quitados:[], compromisos:[]};
    // una semana real: receta con un alimento con precio (Feria), en el plan de lunes y martes → hay lista de compras y resumen
    __alim({id:"qa13-a10", nombre:"Arroz QA 13", cat:"Cereales", kcal:350, prot:7, carb:78, gras:1, fib:1, ref:"fdc:qa13-a10"});
    S.precios = S.precios.filter(p=>p.alim!=="qa13-a10").concat([{id:"qa13-p10", alim:"qa13-a10", tienda:"Feria (prom. Temuco)", tipo:"pag", precio:1990, cant:1, unidad:"kg", fecha:hoyISO()}]);
    __receta("qa13-r10", "Plato QA 13", [{alim:"qa13-a10", g:150}], "Almuerzo");
    S.plan = {"0|Almuerzo": {rec:"qa13-r10", porciones:1}, "1|Almuerzo": {rec:"qa13-r10", porciones:1}}; COMPRA_MEMO = null;
    guardar("prefs","plan","alimentos","recetas","precios","despensa","compras");
    const txt = sel => { const e = document.querySelector(sel); return e ? e.innerText.replace(/\s+/g, " ") : ""; };
    const v = tab => { SUBVISTA = null; ir(tab); render(); return txt("#vista"); };
    const out = {inicio: v("hoy"), semana: v("semana"), compras: v("compras"), presupuesto: v("presupuesto")};
    // resumen del plan: el que la app guarda al revisar el plan tal como está (misma función que la tarjeta)
    try{ const u = revalidaPlan("qa13"); const d = document.createElement("div"); d.innerHTML = textoResumenPlan(u) || ""; document.body.appendChild(d);
      out.resumen = d.innerText.replace(/\s+/g, " "); d.remove(); }catch(e){ out.resumen = "error: " + e.message; }
    return out; }`;
  const corre = (pag, k) => pag.evaluate(([f, k])=>(0,eval)("(" + f + ")")(k), [PANTALLAS, k]);
  const CERO_MAX = /de \$\s?0(?![\d.])|máximo \$\s?0(?![\d.])|Máximo semanal \$\s?0(?![\d.])|\$\s?0 máximo/;
  return {
  async "PRE-R13"(nav, base){
    const {ctx, pag} = await abre(nav, base); const cs = [], act = {};
    const caso = (nombre, k, f) => paso(cs, nombre, async ()=>{ const r = await corre(pag, k); act[k] = Object.fromEntries(Object.entries(r).map(([a, b])=>[a, String(b||"").slice(0, 600)]));       // detalle: por pantalla, dónde aparece un máximo $0, «sin configurar» o «sin límite» (con 40 caracteres de contexto)
      const ctxDe = (s, re) => [...String(s||"").matchAll(new RegExp(".{0,40}(?:" + re.source + ").{0,20}", "g"))].map(m=>m[0]).slice(0, 3);
      return {ok: f(r), det: Object.fromEntries(Object.entries(r).map(([a, b])=>[a, {cero: ctxDe(b, CERO_MAX), sinConf: ctxDe(b, /sin configurar/), sinLim: ctxDe(b, /sin límite/), tePasas: ctxDe(b, /Te pasas del máximo/), vacio: !b}]))}; });
    await caso("10.1 máximo SIN ANOTAR: ninguna pantalla muestra el máximo como $0 (Inicio, Mi semana, Compras, Presupuesto, resumen del plan)", "sin_dato",
      r=>["inicio","semana","compras","presupuesto","resumen"].every(k=>typeof r[k]==="string" && !CERO_MAX.test(r[k])));
    await caso("10.2 máximo SIN ANOTAR: Inicio, Mi semana, Compras y Presupuesto dicen «Presupuesto sin configurar»", "sin_dato",
      r=>["inicio","semana","compras","presupuesto"].every(k=>/Presupuesto sin configurar/.test(r[k]||"")));
    await caso("10.3 máximo SIN ANOTAR: el resumen del plan dice «Presupuesto sin configurar» (no «máximo $0» ni «sobre el máximo»)", "sin_dato",
      r=>/Presupuesto sin configurar/.test(r.resumen||"") && !/sobre el máximo/.test(r.resumen||""));
    await caso("10.4 máximo SIN ANOTAR: Presupuesto no muestra «Te pasas del máximo» ni equivalencias de $0", "sin_dato",
      r=>!/Te pasas del máximo/.test(r.presupuesto||"") && /Al día sin configurar máximo/.test(r.presupuesto||""));
    await caso("10.5 control: máximo ANOTADO en $0 sigue siendo $0 (cero es un dato real): «de $0» en Inicio y Mi semana, «Máximo semanal $0»", "cero",
      r=>/de \$\s?0(?![\d.])/.test(r.inicio||"") && /de \$\s?0(?![\d.])/.test(r.semana||"") && /Máximo semanal \$\s?0(?![\d.])/.test(r.presupuesto||"") && !/sin configurar/.test(r.presupuesto||""));
    await caso("10.6 SIN LÍMITE se ve como «sin límite» (ni $0 ni «sin configurar») en Inicio, Mi semana, Compras y Presupuesto; el panel no dice «Te pasas del máximo» ni las equivalencias «$0 máximo»", "sin_limite",
      r=>["inicio","semana","compras","presupuesto"].every(k=>/sin límite/.test(r[k]||"") && !/Presupuesto sin configurar/.test(r[k]||"")) && !/Te pasas del máximo/.test(r.presupuesto||"") && !CERO_MAX.test(r.presupuesto||""));
    await ctx.close();
    return {checks: cs, actual: act};
  }};
};
