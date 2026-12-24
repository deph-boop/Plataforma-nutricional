// 14.ª ronda · BLOQUE E (P2) — textos y resúmenes. Auditoría de la ronda 13 (R13-AUD) sobre 1ca00aa:
//  E.25 comparaciones de costo inconclusas o imposibles y precios desconocidos se dicen con texto (no se callan);
//  E.26 un resumen guardado por una versión anterior (sin maxEstado) no inventa el máximo ($0) de ese momento;
//  E.28 hogar con un integrante PROTEGIDO (menor): sin metas personales para él, porciones del hogar enteras, nada «apto».
// Resúmenes sintéticos (los mismos campos que guarda anotaCaja). Datos SINTÉTICOS.
export default h => {
  const {abre, paso, cierra} = h;
  const tarjeta = (p, u) => p.evaluate(u=>{ __adulto(); S.prefs.presupuesto = 40000; S.prefs.sinLimite = false; S.plan = {}; guardar("prefs","plan");
    const base = {modo:"equilibrado", fecha: hoyISO(), costo: 30000, caja: 30000, objetivo: 36000, maximo: 40000, sinLimite: false, maxEstado: "monto", porc: 1, distintas: 5, compatibles: 10, total: 10,
      huella: F3.huellaPerfil(S.perfil, S.prefs), versionPlan: versionPlan(S.plan), kcalDia: 2000, protDia: 80, metaKcal: 2200, metaProt: 90, porDia: [], diasSinPlan: 7};
    const x = Object.assign(base, u); if(u.__sinMaxEstado) delete x.maxEstado; delete x.__sinMaxEstado;
    const d = document.createElement("div"); d.innerHTML = textoResumenPlan(x) || ""; return {texto: d.textContent.replace(/\s+/g, " "), noReg: !!d.querySelector("[data-maximo-no-registrado]"),
      nv: !!d.querySelector('[data-comparacion-costo="no_verificable"]'), inc: !!d.querySelector('[data-comparacion-costo="inconclusa"]')}; }, u);
  return {
  async "TXT-R14"(nav, base){
    const E = await abre(nav, base); const {pag} = E; const cs = [], act = {};
    const caso = (nombre, fn, ok) => paso(cs, nombre, async ()=>{ const r = await fn(); act[nombre.slice(0, 6)] = r; return {ok: ok(r), det: r}; });
    try{
    await caso("E.25.1 · comparación de costo IMPOSIBLE (no_verificable: falta la cotización de una semana): el resumen lo dice y no da ninguna por más barata",
      ()=>tarjeta(pag, {comparacionCosto: {estado: "no_verificable", minimoA: null, sinPrecioA: null, minimoB: 30000, sinPrecioB: 0, usada: "sin_presion"}}), r=>r.nv && /no di ninguna por más barata/.test(r.texto));
    await caso("E.25.2 · control: comparación INCONCLUSA (precios faltantes) sigue con su texto", ()=>tarjeta(pag, {comparacionCosto: {estado: "inconclusa", minimoA: 25000, sinPrecioA: 2, minimoB: 30000, sinPrecioB: 0, usada: "sin_presion"}}),
      r=>r.inc && /no se puede saber cuál cuesta menos/.test(r.texto));
    await caso("E.25.3 · precios desconocidos: el costo de la semana va como «≥» y se dice cuántos faltan (no se toman como $0)", ()=>tarjeta(pag, {nSinPrecio: 2, sinPrecio: ["Ingrediente QA14 a", "Ingrediente QA14 b"]}),
      r=>/≥ \$30\.000/.test(r.texto) && /Falta el precio de 2 ingredientes/.test(r.texto));
    await caso("E.26.1 · resumen de una versión ANTERIOR (sin maxEstado) con máximo 0 guardado: no muestra «máximo $0» (no se sabe si era $0 o sin configurar)",
      ()=>tarjeta(pag, {maximo: 0, objetivo: 0, __sinMaxEstado: true}), r=>r.noReg && !/máximo \$0/.test(r.texto));
    await caso("E.26.2 · control: un resumen actual con máximo $0 anotado (maxEstado «cero») sí lo muestra", ()=>tarjeta(pag, {maximo: 0, objetivo: 0, maxEstado: "cero"}),
      r=>!r.noReg && /máximo \$0/.test(r.texto));
    await caso("E.28 · hogar con un integrante MENOR (10 años): el planificador arma sin porciones bajo las del hogar y el reparto alcanza para el menor, el menor no tiene metas personales y nada queda «apto»",
      ()=>pag.evaluate(async ()=>{ __adulto(); S.prefs.franjas = ["Desayuno","Almuerzo","Once","Cena"]; S.prefs.alergias = []; S.prefs.estilo = ""; S.prefs.disgustos = [];
        S.prefs.miembros = [{id:"qa14-m1", nombre:"Integrante QA14 menor", edad:10, sexo:"M", peso:32, alergias:[], excluye:[]}]; sincronizaHogar();
        S.prefs.equipos = ["Cocina a gas","Sartén","Olla","Refrigerador","Hervidor","Horno","Congelador"]; S.prefs.bienvenida = {hecho:true}; await new Promise(ok=>preparaPlanificador(ok));
        S.prefs.presupuesto = 120000; S.prefs.sinLimite = false; S.despensa = []; S.plan = {}; guardar("perfil","prefs","plan","despensa");
        const r = planificaSemana("equilibrado"); S.plan = r.plan; S.prefs.ultimoPlan = anotaCaja(r.resumen); const e = estadoPlanActual(); const d = document.createElement("div"); d.innerHTML = textoResumenPlan(S.prefs.ultimoPlan) || "";
        const ph = porcionesHogar(), ps = Object.values(r.plan||{}).filter(s=>s && s.rec).map(s=>s.porciones);
        return {n: ps.length, ph, minPorc: Math.min(...ps), estado: e.estado, aprobado: e.aprobado, menores: /Menores del hogar: porciones generales/.test(d.textContent), titularSeguro: !!metas().seguro, valido: e.valido ?? null,
          noAlcanza: (resumenVivo(null).datosIncompletos||[]).filter(x=>/no alcanza/.test(x)).length}; }),
      // (las porciones del hogar salen de la cantidad de personas anotada; aquí no se supone un número: se exige que ninguna comida
      //  quede bajo esa cifra, que el reparto alcance para el menor y que la semana pase su propia revisión)
      r=>r.n > 0 && r.noAlcanza===0 && r.valido!==false && r.minPorc >= r.ph - 1e-9 && r.estado!=="apto" && r.aprobado!==true && r.menores && r.titularSeguro===false);
    } finally{ await cierra(E); }
    return {checks: cs, actual: act};
  }};
};
