// AUDITORÍA 13 · BLOQUE B (R24-AUD-04: el peso de nacimiento en conflicto volvía a acreditarse por el saldo corregido incG;
// R24-AUD-08: porciones no válidas en Mis recetas). Datos SINTÉTICOS. Lo esperado sale de la REGLA del mandato 13, a mano:
//  · R24-04: la evidencia de un consumo en unidades es su peso de nacimiento; si dos copias lo dicen distinto, es desconocido
//    (absorbente) aunque una corrección haya guardado gramos (incG). 0 acreditado, lo vinculado queda sin cantidad. g y kg no cambian.
//  · R24-08: porciones válidas = número finito > 0, hasta 1000, en cuartos (contrato D-R24-02). Lo demás no se calcula, no entra al
//    plan, no se compra ni se cobra en caja; el formulario no lo guarda; lo histórico se conserva «por revisar».
export default h => {
  const {abre, paso, cierra} = h;
  const PREP = String.raw`
  window.__F0 = "2027-01-04";
  window.__cp = x => JSON.parse(JSON.stringify(x));
  // alimento en UNIDADES (Huevo QA23, 100 g por unidad) y una receta de 100 g (1 porción)
  window.__b23 = (gpu) => { const A = "qa23-hu"; S.alimentos = S.alimentos.filter(a=>a.id!==A).concat([{id:A, nombre:"Huevo QA23", cat:"Otros", kcal:143, prot:12.6, carb:0.7, gras:9.5, gramosPorUnidad: gpu==null ? 100 : gpu}]);
    S.recetas = S.recetas.filter(r=>!/^qa23-rh/.test(r.id)).concat([{id:"qa23-rh", nombre:"Huevo QA23 cocido", porciones:1, ing:[{alim:A, g:100}], pasos:["Cocer."]}]);
    guardar("alimentos","recetas"); return A; };
  window.__gpu = v => { alimento("qa23-hu").gramosPorUnidad = v; guardar("alimentos"); COMPRA_MEMO = null; };
  window.__lote23 = (id, c, u) => ({id, nombre:"Lote " + id, alim:"qa23-hu", cantidad:c, unidad: u || "un", fecha:"2027-01-01", compra:"2027-01-01", verificado:true, lugar:"despensa"});
  // un consumo REAL (registraConsumo, como descuentaReceta) con su vínculo al plan (lo que la comida pidió, en g)
  window.__usa23 = (x, cant, ref, pide) => { const r = receta("qa23-rh"), ev = registraConsumo(x, cant); x.planUsos = x.planUsos || {};
    x.planUsos[ev] = {f: __F0, ref, rec:"qa23-rh", rv: versionReceta(r), sv: versionComida({rec:"qa23-rh", porciones:1}), coc:"c-" + ev, por:1, g: pide}; return ev; };
  window.__corrige23 = (x, c, u) => { const d = Object.assign(__cp(x), {cantidad: c}, u ? {unidad: u} : {}); corrigeCantidadLote(x, d); delete d.revisarCantidad; delete d.versionesCantidad; delete d.revisarHistorial; if(n(d.cantidad) > 0) delete d.agotado; return d; };
  window.__k23 = ref => __F0 + "|" + ref + "|qa23-rh|" + versionReceta(receta("qa23-rh")) + "|" + versionComida({rec:"qa23-rh", porciones:1});
  // lo acreditado por comida (g), lo indeterminado y lo que queda en disputa, con el peso por unidad que haya HOY
  window.__mira23 = lotes => { S.despensa = lotes.map(__cp); COMPRA_MEMO = null; const o = {};
    S.despensa.forEach(x=>usosPlanLote(x).forEach(u=>{ o[u.ref] = R6D((o[u.ref] || 0) + u.g); o["sin:" + u.ref] = R6D((o["sin:" + u.ref] || 0) + u.sinCantidad); }));
    o.disputa = S.despensa.map(x=>disputasLote(x).filter(d=>d.abierta).reduce((a, d)=>a + d.g, 0)); return o; };
  // auditoría 13 (R24-AUD-04): el lote del mandato (3 un, base B c=3, 100 g/un) con un consumo de 1 un vinculado al almuerzo (100 g)
  window.__m24 = () => { __b23(100); const L = __lote23("l", 3); L.base = {ep:"B", c:3}; L.consumos = {}; const e = __usa23(L, 1, "0|Almuerzo", 100);
    const A = __cp(L); A.factorEv = Object.assign({}, A.factorEv, {[e]: 100}); const B = __cp(L); B.factorEv = Object.assign({}, B.factorEv, {[e]: 200});
    const d = Object.assign(__cp(A), {cantidad: 2}), r = corrigeCantidadLote(A, d), C = r && typeof r==="object" ? r : d; return {e, A, B, C}; };
  window.__ve24 = (x, e) => { COMPRA_MEMO = null; const u = usosPlanLote(__cp(x)), ge = gramosEventos(__cp(x));
    return {f: (x.factorEv || {})[e] === undefined ? "ausente" : (x.factorEv || {})[e], incG: ((x.base || {}).incG || {})[e] ?? null, g: ge.has(e) ? ge.get(e) : "ausente",
      acreditado: R6D(u.reduce((s, y)=>s + y.g, 0)), sin: R6D(u.reduce((s, y)=>s + y.sinCantidad, 0))}; };
  // auditoría 13 (R24-AUD-08): Arroz QA24 100 g = 100 kcal, 10 g de proteína, $500 (precio de 100 g)
  window.__ar24 = (precio) => { const AR = "qa24-arroz"; S.alimentos = S.alimentos.filter(a=>a.id!==AR).concat([{id:AR, nombre:"Arroz QA24", cat:"Cereales", kcal:100, prot:10, carb:20, gras:1, fib:1, sod:1}]);
    S.precios = (S.precios||[]).filter(p=>p.alim!==AR).concat([Object.assign({id:"qa24-p", alim:AR, tienda:"Jumbo", precio: precio==null ? 500 : precio, cant:100, unidad:"g", tipo:"ref", fecha: hoyISO()}, precio===0 ? {gratis: true} : {})]); guardar("alimentos","precios"); COMPRA_MEMO = null; return AR; };
  window.__rp24 = (id, porciones) => { const rec = {id, nombre:"Receta QA24 " + id, porciones, ing:[{alim:"qa24-arroz", g:100}], pasos:["Cocer."], franja:["Almuerzo"]};
    S.recetas = S.recetas.filter(r=>r.id!==id).concat([rec]); guardar("recetas"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); return rec; };
  window.__cal24 = rec => { const c = calculaReceta(rec, 1); return {kcal: c.porPorcion.kcal, prot: c.porPorcion.prot, costo: c.costoPorcion, inc: c.costoIncompleto, falta: c.porPorcion.falta.slice().sort(), peso: c.pesoPorcion, entra: puedeEntrarAlPlan(rec.id).ok}; };
  `;
  const corre = (pag, fn) => pag.evaluate(async ([P, f])=>{ (0,eval)(P); return await (0,eval)("(" + f + ")")(); }, [PREP, String(fn)]);
  const igual = (a, b) => JSON.stringify(a)===JSON.stringify(b);
  const TODAS = ["carb","fib","gras","kcal","prot","sod"];
  // «sin cálculo efectivo»: nada conocido por porción (todas las dimensiones faltan, costo y peso desconocidos) y fuera del plan
  const sinCalc = x => !!x && x.costo===null && x.inc===true && igual(x.falta, TODAS) && x.peso===null && x.entra===false;
  const cerca = (a, b) => typeof a==="number" && Math.abs(a - b) < 1e-6;
  return {
  async "AUD13B-R24"(nav, base){
    const E = await abre(nav, base); const {pag} = E; const cs = [];
    const caso = async (nombre, fn, f) => paso(cs, nombre, async ()=>{ const r = await corre(pag, fn); return {ok: !!f(r), det: r}; });
    try{
    // ───────── R24-AUD-04 · peso de nacimiento en conflicto y saldo corregido (incG) ─────────
    await caso("AUD13.B1a (R24-AUD-04, montaje del auditor) lote 3 un, consumo e = 1 un vinculado al almuerzo (100 g); copia A nació a 100 g/un, B a 200 g/un; C = A corregida a 2 un (guarda incG[e] = 100): unidas C·B y B·C, el peso de e queda NULL (absorbente), se acreditan 0 g y quedan 100 g sin cantidad; controles: C sola y A·A acreditan 100",
      `()=>{ const {e, A, B, C} = __m24(); const u = (x, y) => uneLote(__cp(x), __cp(y));
        return {CB: __ve24(u(C, B), e), BC: __ve24(u(B, C), e), C: __ve24(C, e), AA: __ve24(u(A, A), e)}; }`,
      r=>["CB","BC"].every(k=>r[k].f===null && r[k].g===null && r[k].acreditado===0 && r[k].sin===100) && r.C.acreditado===100 && r.C.sin===0 && r.AA.acreditado===100 && r.AA.g===100);
    await caso("AUD13.B1b (R24-AUD-04, tres equipos y seis órdenes) A, B y C unidas en los 6 órdenes ((x·y)·z): siempre peso null, 0 acreditado y 100 g sin cantidad; unir el resultado consigo mismo no cambia nada (idempotente)",
      `()=>{ const {e, A, B, C} = __m24(); const L = {A, B, C}, u = (x, y) => uneLote(__cp(x), __cp(y)), R = {};
        for(const o of ["ABC","ACB","BAC","BCA","CAB","CBA"]){ const t = u(u(L[o[0]], L[o[1]]), L[o[2]]); R[o] = __ve24(t, e); R[o + "2"] = __ve24(u(t, t), e); }
        return R; }`,
      r=>Object.keys(r).length===12 && Object.values(r).every(x=>x.f===null && x.g===null && x.acreditado===0 && x.sin===100));
    await caso("AUD13.B1c (R24-AUD-04, controles) las copias que NO chocan siguen acreditando: C·A y A·C (las dos nacieron a 100 g/un) 100 g; un lote en GRAMOS (300 g, consumo de 100 g vinculado con 100 g) corregido a 150 g y unido con su copia: 100 g acreditados (g verificados, sin peso por unidad); igual en kg",
      `()=>{ const {e, A, C} = __m24(); const u = (x, y) => uneLote(__cp(x), __cp(y)), R = {CA: __ve24(u(C, A), e), AC: __ve24(u(A, C), e)};
        for(const [un, c, c2] of [["g", 300, 150], ["kg", 0.3, 0.15]]){ const L = __lote23("lg" + un, c, un); L.base = {ep:"BG" + un, c}; L.consumos = {}; const eg = __usa23(L, un==="g" ? 100 : 0.1, "0|Almuerzo", 100);
          const X = __cp(L), d = Object.assign(__cp(X), {cantidad: c2}), r = corrigeCantidadLote(X, d), Y = r && typeof r==="object" ? r : d; R[un] = __ve24(u(Y, L), eg); R[un + "i"] = __ve24(u(L, Y), eg); }
        return R; }`,
      r=>r.CA.acreditado===100 && r.AC.acreditado===100 && r.g.acreditado===100 && r.gi.acreditado===100 && r.kg.acreditado===100 && r.kgi.acreditado===100 && r.g.f==="ausente");
    await caso("AUD13.B1d (R24-AUD-04, refuerzo de AUD12.B1l: histórico incorporado y cambio de unidad) D = C corregida otra vez a 1 un (el saldo de e pasa por dos bases) y E = A corregida a 300 g (cambio de unidad: e queda en la versión en unidades): unidas con B en los dos órdenes, e sigue null, 0 acreditado y 100 g sin cantidad",
      `()=>{ const {e, A, B, C} = __m24(); const u = (x, y) => uneLote(__cp(x), __cp(y));
        const d1 = Object.assign(__cp(C), {cantidad: 1}), r1 = corrigeCantidadLote(C, d1), D = r1 && typeof r1==="object" ? r1 : d1;
        const d2 = Object.assign(__cp(A), {cantidad: 300, unidad: "g"}), r2 = corrigeCantidadLote(__cp(A), d2), E2 = r2 && typeof r2==="object" ? r2 : d2;
        return {DB: __ve24(u(D, B), e), BD: __ve24(u(B, D), e), EB: __ve24(u(E2, B), e), BE: __ve24(u(B, E2), e), D: __ve24(D, e), E: __ve24(E2, e)}; }`,
      r=>["DB","BD","EB","BE"].every(k=>r[k].g===null && r[k].acreditado===0 && r[k].sin===100) && r.D.acreditado===100 && r.E.acreditado===100);
    // ───────── R24-AUD-08 · porciones no válidas en Mis recetas ─────────
    await caso("AUD13.B2a (R24-AUD-08, montaje del auditor) Arroz QA24 100 g (100 kcal, 10 g de proteína, $500), receta con porciones −2: calculaReceta(receta, 1) NO da −50 kcal ni −$250: costo por porción desconocido (null, incompleto), las 6 dimensiones faltan, peso desconocido y NO entra al plan",
      `()=>{ __ar24(); return {r: __cal24(__rp24("qa24-rm", -2))}; }`, r=>sinCalc(r.r));
    await caso("AUD13.B2b (R24-AUD-08, negativas del mandato) porciones 0, null, «», «mal», NaN, ∞, −0,5, 1/3 (fracción fuera de contrato), 1e9 (desborde), «1.5.2» y «2 porciones»: ninguna se calcula ni entra al plan",
      `()=>{ __ar24(); const V = {cero:0, nulo:null, vacio:"", mal:"mal", nan:NaN, inf:Infinity, menosMedio:-0.5, tercio:1/3, desborde:1e9, puntos:"1.5.2", texto:"2 porciones"}, R = {};
        for(const [k, v] of Object.entries(V)) R[k] = __cal24(__rp24("qa24-rn-" + k, v)); return R; }`,
      r=>Object.keys(r).length===11 && Object.values(r).every(sinCalc));
    await caso("AUD13.B2c (R24-AUD-08, controles escritos a mano) 1 porción = 100 kcal, 10 g, $500; 2 = 50 kcal, $250; 0,5 = 200 kcal, $1.000; «1,5» = 66,67 kcal, $333,33; todas completas y entran al plan; con precio explícito $0 el costo por porción sigue siendo un 0 CONOCIDO",
      `()=>{ __ar24(); const R = {uno: __cal24(__rp24("qa24-rc1", 1)), dos: __cal24(__rp24("qa24-rc2", 2)), medio: __cal24(__rp24("qa24-rc3", 0.5)), coma: __cal24(__rp24("qa24-rc4", "1,5"))};
        __ar24(0); R.cero = __cal24(__rp24("qa24-rc5", 1)); __ar24(); return R; }`,
      /* primera corrida (R24-NEW-04): el precio $0 iba sin «gratis: true» y el contrato de precios (R7-10) lo trata como precio sin
         dato; el 0 EXPLÍCITO es el de un producto gratis (gratis: true, precio 0). Se corrigió el montaje, no el esperado. */
      r=>cerca(r.uno.kcal, 100) && cerca(r.uno.prot, 10) && cerca(r.uno.costo, 500) && cerca(r.dos.kcal, 50) && cerca(r.dos.costo, 250) && cerca(r.medio.kcal, 200) && cerca(r.medio.costo, 1000)
        && cerca(r.coma.kcal, 100/1.5) && cerca(r.coma.costo, 500/1.5) && ["uno","dos","medio","coma"].every(k=>r[k].inc===false && r[k].falta.length===0 && r[k].entra===true)
        && r.cero.costo===0 && r.cero.inc===false);
    await caso("AUD13.B2d (R24-AUD-08, rutas) una receta con porciones 0 («Receta QA24 qa24-rr») queda fuera de: plan manual (puedeEntrarAlPlan), semana guardada, semana importada (respaldo), semana sincronizada (sale del plan), compra de la semana (queda excluida, no se compra), caja de la comida (desconocida: ni $0 ni estimación) y el detalle dice «Porciones no válidas»; la misma receta con 1 porción entra en todas y su caja es $500",
      `async ()=>{ __ar24(); __adulto(); S.prefs.franjas = ["Almuerzo"]; S.prefs.alergias = []; S.prefs.miembros = []; if(typeof sincronizaHogar==="function") sincronizaHogar(); guardar("prefs");
        const ruta = async porc => { __rp24("qa24-rr", porc); const k = {rec:"qa24-rr", porciones:1};
          const entra = puedeEntrarAlPlan("qa24-rr").ok, guardada = filtraPlanSeguro({"1|Almuerzo": k}, "semana guardada").bloqueadas.length, importada = filtraPlanSeguro({"2|Almuerzo": k}, "respaldo").bloqueadas.length;
          S.plan = {"3|Almuerzo": Object.assign({}, k)}; const sincro = validaPlanSync().length, queda = !!S.plan["3|Almuerzo"]; if(typeof guardaCuarentena==="function") guardaCuarentena({});
          S.plan = {"0|Almuerzo": Object.assign({}, k)}; guardar("plan"); COMPRA_MEMO = null; const ing = ingredientesSemana(); const excl = (ING_EXCLUIDAS || []).some(x=>x.rec==="qa24-rr");
          const compra = Object.keys(ing || {}).includes("qa24-arroz") || (Array.isArray(ing) && ing.some(x=>x && (x.alim==="qa24-arroz" || (x.a && x.a.id==="qa24-arroz"))));
          const caja = cajaSlotM(S.plan["0|Almuerzo"], "0|Almuerzo");
          SUBVISTA = null; REC_VISTA = "mias"; RECETA_ABIERTA = "qa24-rr"; ir("recetas"); render(); const det = (document.querySelector("#vista") || {}).textContent || ""; RECETA_ABIERTA = null;
          S.plan = {}; guardar("plan"); return {entra, guardada, importada, sincro, queda, excl, compra, caja: {c: caja.conocido, f: caja.faltan}, aviso: /Porciones no válidas/.test(det)}; };
        return {mal: await ruta(0), bien: await ruta(1)}; }`,
      r=>r.mal.entra===false && r.mal.guardada===1 && r.mal.importada===1 && r.mal.sincro===1 && r.mal.queda===false && r.mal.excl===true && r.mal.compra===false && r.mal.caja.f > 0 && r.mal.aviso===true
        && r.bien.entra===true && r.bien.guardada===0 && r.bien.importada===0 && r.bien.sincro===0 && r.bien.queda===true && r.bien.excl===false && r.bien.compra===true && r.bien.caja.f===0 && r.bien.caja.c===500 && r.bien.aviso===false);
    await paso(cs, "AUD13.B2e (R24-AUD-08, formulario real con clics) en «Nueva receta» se escribe el nombre y porciones «0», «-2» y «abc»: al tocar «Guardar receta» NO se guarda (no aparece en Mis recetas); con «1.5» sí se guarda, con 1,5 porciones",
      async ()=>{ const R = {};
        /* el campo es type=number: en el navegador de prueba (en-US) «1,5» se escribe como «15»; el texto «1,5» se prueba en B2c (motor) */
        for(const v of ["0", "-2", "abc", "1.5"]){
          await corre(pag, `()=>{ cierraModal(); ir("recetas"); render(); modalReceta(null); return true; }`);
          await pag.fill("#re-nombre", "Receta QA24 formulario " + v); await pag.fill("#re-por", ""); await pag.type("#re-por", v).catch(()=>{});
          if(v!=="abc" && v!=="1,5"){} await pag.click("#re-guardar"); await pag.waitForTimeout(80);
          R[v] = await corre(pag, `()=>{ const r = S.recetas.find(x=>x.nombre==="Receta QA24 formulario ` + v + `"); return r ? {guardada: true, porciones: r.porciones} : {guardada: false}; }`); }
        await corre(pag, `()=>{ cierraModal(); S.recetas = S.recetas.filter(r=>!/^Receta QA24 formulario/.test(r.nombre)); guardar("recetas"); return true; }`);
        return {ok: R["0"].guardada===false && R["-2"].guardada===false && R["abc"].guardada===false && R["1.5"].guardada===true && R["1.5"].porciones===1.5, det: R}; });
    await caso("AUD13.B2f (R24-AUD-08, histórico) una receta ya guardada con porciones 0 se CONSERVA tal cual (porciones 0, ingredientes intactos; no se reinterpreta como 1) después de render y de releer lo guardado; sigue fuera del plan",
      `()=>{ __ar24(); __rp24("qa24-rh0", 0); ir("recetas"); render(); const r = receta("qa24-rh0"); const vuelto = JSON.parse(JSON.stringify(ALM.get("recetas") || [])).find(x=>x.id==="qa24-rh0");
        return {porciones: r.porciones, ing: r.ing.length, guardado: vuelto ? vuelto.porciones : "ausente", entra: puedeEntrarAlPlan("qa24-rh0").ok}; }`,
      r=>r.porciones===0 && r.ing===1 && (r.guardado===0 || r.guardado==="ausente") && r.entra===false);
    } finally {
      await corre(pag, `()=>{ cierraModal && cierraModal(); S.alimentos = S.alimentos.filter(a=>!/^qa2[34]-/.test(a.id)); S.recetas = S.recetas.filter(r=>!/^qa2[34]-/.test(r.id)); S.despensa = []; S.plan = {}; S.precios = (S.precios||[]).filter(p=>p.id!=="qa24-p"); guardar("alimentos","recetas","despensa","plan","precios"); return true; }`).catch(()=>{});
    }
    const errores = E.errores.slice(); await cierra(E);
    cs.push({nombre:"AUD13B sin errores de página (higiene: no cierra ningún hallazgo)", ok: !errores.length, clase: errores.length ? "FAIL" : "PASS", detalle: errores.slice(0, 3)});
    return {checks: cs};
  }};
};
