// Bloque H, punto 7: PROPIEDADES INVARIANTES (pruebas por comportamiento). Cada propiedad se comprueba sobre N casos
// generados con una semilla fija (repetible), contra el motor REAL de la página. Una propiedad falla si UN caso la rompe;
// se guarda el primer contraejemplo. Los esperados no salen de la app: son relaciones (A ⊆ B ⇒ …, repetir = no cambiar…).
export default h => {
  const {abre, recarga, chk, espera} = h;
  const N = 24;
  const PROPS = ([N]) => {
    let s = 0x8e3b22; const rnd = () => { s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) >>> 0; return s / 4294967296; };
    const ent = (a, b) => a + Math.floor(rnd()*(b - a + 1)), uno = l => l[Math.floor(rnd()*l.length)], sub = l => l.filter(()=>rnd() < 0.5);
    const copia = x => JSON.parse(JSON.stringify(x)), R = {};
    const prop = (id, fn) => { const r = {casos: 0, fallos: 0, ejemplo: null}; for(let i=0; i<N; i++){ let ok, det;
      try{ [ok, det] = fn(i); }catch(e){ ok = false; det = "excepción: " + e.message; } r.casos++; if(!ok){ r.fallos++; if(!r.ejemplo) r.ejemplo = det; } } R[id] = r; };
    const limpia = () => { __adulto(); S.prefs.alergias = []; S.prefs.miembros = []; if(typeof sincronizaHogar==="function") sincronizaHogar(); S.prefs.gastos = []; S.prefs.gastosInvalidos = [];
      S.compras = {marcados:[], quitados:[], compromisos:[]}; S.despensa = []; S.plan = {}; S.prefs.presupuesto = 40000; S.prefs.sinLimite = false; S.prefs.presOrigen = null; S.prefs.reserva = 0; COMPRA_MEMO = null; };
    // alimentos sintéticos: el nombre lleva la palabra que la app reconoce como alérgeno (o ninguna)
    const ALS = Object.keys(ALERGENO_PAL).slice(0, 8);
    /* 14.ª ronda (R13-AUD A.3): «X QA prop» → «X QA»: la referencia inventada fdc: ya no prueba la composición; el nombre dice qué alimento es. */
    const ALIM = [["qa-p-arroz","Arroz QA"],["qa-p-lent","Lentejas QA"],["qa-p-zana","Zanahoria QA"], ...ALS.map((a, i)=>["qa-p-al"+i, ALERGENO_PAL[a][0] + " QA"])];
    /* 12.ª ronda (R11-06): «Otros» es ahora una categoría de productos ELABORADOS (pide etiqueta con alergias); estos alimentos
       sintéticos son básicos y se anotan en una categoría de alimentos simples. La relación que se prueba no cambia. */
    /* 13.ª ronda (R12-02): un alimento anotado a mano cuyo nombre lleva palabras no identificables («QA prop») es ahora de composición
       DESCONOCIDA. Estos son alimentos básicos de una tabla: llevan su referencia de tabla (fdc:), como «Arroz QA12» en la 12.ª ronda. */
    limpia(); ALIM.forEach(([id, nombre])=>__alim({id, nombre, cat: id==="qa-p-lent" ? "Legumbres" : id==="qa-p-zana" ? "Verduras" : "Cereales", ref: "fdc:" + id, kcal:100, prot:5}));
    const receta = ids => ({id:"qa-p-r", nombre:"Plato QA prop", porciones:1, ing: ids.map(a=>({alim:a, g:50})), pasos:["x"]});
    const compat = (rec, al) => { S.prefs.alergias = al; return compatibilidad(rec).ok; };
    // ── seguridad alimentaria ──
    prop("S1 agregar una restricción nunca vuelve compatible algo que era incompatible", ()=>{ const rec = receta(sub(ALIM.map(x=>x[0])).slice(0, 4).concat("qa-p-arroz"));
      const A = sub(ALS), B = [...new Set([...A, ...sub(ALS)])]; const a = compat(rec, A), b = compat(rec, B); return [a || !b, {ing: rec.ing.map(i=>i.alim), A, B, a, b}]; });
    prop("S2 agregar un ingrediente con un alérgeno declarado invalida la compatibilidad anterior", ()=>{ const i = ent(0, ALS.length - 1), al = ALS[i];
      const rec = receta(["qa-p-arroz", uno(["qa-p-lent","qa-p-zana"])]); const antes = compat(rec, [al]); rec.ing.push({alim:"qa-p-al"+i, g:20}); const despues = compat(rec, [al]);
      return [antes===true && despues===false, {al, antes, despues}]; });
    prop("S3 una protección de perfil no desaparece al modificar datos financieros", ()=>{ limpia(); const caso = uno([{edad: ent(1, 17)}, {edad: ent(18, 45), etapa:"embarazo"}, {edad: ent(18, 45), etapa:"lactancia"}, {edad: null}]);
      Object.assign(S.perfil, caso); const m0 = metas();
      for(let k=0, K=ent(1, 6); k<K; k++){ const op = ent(0, 4);
        if(op===0) S.prefs.presupuesto = uno([0, null, ent(1, 90)*1000]); else if(op===1) S.prefs.reserva = ent(0, 40); else if(op===2) S.prefs.sinLimite = rnd() < 0.5;
        else if(op===3) registraGasto({fecha: hoyISO(), tienda:"QA", monto: ent(1, 30)*1000, origen:"manual", ref:"qa-p-g"+k+"-"+ent(0, 1e6)}); else S.prefs.presMeses = {[hoyISO().slice(0,7)]: {monto: ent(1, 9)*10000, reserva: ent(0, 20)}}; }
      COMPRA_MEMO = null; finanzasSemana(); const m1 = metas(); return [m0.seguro===true && m1.seguro===true && m1.kcal==null && m1.prot==null, {caso, m0: m0.seguro, m1: {seguro: m1.seguro, kcal: m1.kcal}}]; });
    // ── finanzas ──
    prop("F1 pagar varias veces la MISMA boleta no duplica el desembolso", ()=>{ limpia(); const monto = ent(1, 50)*500, k = ent(2, 5), ref = "boleta|QA-P|" + ent(0, 1e9);
      for(let j=0; j<k; j++) registraGasto({fecha: hoyISO(), tienda:"QA", monto, origen:"boleta", ref, boleta:{clave: ref}, historial:[]});
      COMPRA_MEMO = null; const f = finanzasSemana(); return [gastos().filter(g=>g.ref===ref).length===1 && f.pagosConfirmados===monto, {monto, k, pag: f.pagosConfirmados}]; });
    prop("F2 anular una boleta vinculada actualiza su compromiso: deja de contar como pagado y el período no queda exacto", ()=>{ limpia(); const monto = ent(2, 30)*500, ref = "boleta|QA-P|AN" + ent(0, 1e9);
      __alim({id:"qa-p-f", nombre:"Fideos QA prop", cat:"Otros", kcal:350, prot:12});
      registraGasto({fecha: hoyISO(), tienda:"QA", monto, origen:"boleta", ref, boleta:{clave: ref}, historial:[]}); const c = creaCompromiso("qa-p-f", 500, monto, "marcado"); S.compras.marcados = ["qa-p-f"]; vinculaPagoComp(c.id, ref);
      COMPRA_MEMO = null; const f0 = finanzasSemana(); anulaGasto(gastos().find(g=>g.ref===ref).id, true); COMPRA_MEMO = null; const f1 = finanzasSemana();
      return [f0.pagosConfirmados===monto && f1.pagosConfirmados===0 && f1.estado!=="dentro" && f1.exacto===false, {monto, f0: f0.pagosConfirmados, f1: {pag: f1.pagosConfirmados, estado: f1.estado, exacto: f1.exacto}}]; });
    prop("F3 restaurar una boleta anulada es idempotente (restaurar k veces = restaurar 1 vez)", ()=>{ limpia(); const monto = ent(1, 40)*500, ref = "boleta|QA-P|RE" + ent(0, 1e9);
      registraGasto({fecha: hoyISO(), tienda:"QA", monto, origen:"boleta", ref, boleta:{clave: ref}, historial:[]}); const id = gastos().find(g=>g.ref===ref).id; COMPRA_MEMO = null; const f0 = finanzasSemana().pagosConfirmados;
      anulaGasto(id, true); const k = ent(1, 4), res = []; for(let j=0; j<k; j++) res.push(anulaGasto(id, false)); COMPRA_MEMO = null; const g = gastos().find(x=>x.id===id), f1 = finanzasSemana().pagosConfirmados;
      const nRest = (g.historial||[]).filter(e=>e.tipo==="restaurado").length; return [f1===f0 && nRest===1 && res.filter(Boolean).length===1 && !g.anulado, {k, res, nRest, f0, f1}]; });
    prop("F4 una compra adicional de precio positivo no aumenta el saldo disponible", ()=>{ limpia(); S.prefs.presupuesto = ent(10, 80)*1000; S.prefs.reserva = ent(0, 30);
      for(let j=0, K=ent(0, 3); j<K; j++) registraGasto({fecha: hoyISO(), tienda:"QA", monto: ent(1, 20)*1000, origen:"manual", ref:"qa-p-b"+j+"-"+ent(0, 1e9)});
      COMPRA_MEMO = null; const f0 = finanzasSemana(); const extra = ent(1, 30)*100; registraGasto({fecha: hoyISO(), tienda:"QA", monto: extra, origen:"manual", ref:"qa-p-x"+ent(0, 1e9)}); COMPRA_MEMO = null; const f1 = finanzasSemana();
      const sal = f => f.estado==="excede" ? -(f.excesoMin||0) : f.saldo; return [sal(f0)==null || sal(f1)==null || sal(f1) <= sal(f0) - extra + 1e-6, {extra, s0: sal(f0), s1: sal(f1)}]; });
    prop("F5 una entrada desconocida relevante no vuelve exacta una estimación (gasto con monto ilegible → no exacto)", ()=>{ limpia(); S.prefs.presupuesto = ent(10, 80)*1000;
      S.prefs.gastos = [{id:"qa-p-gi" + ent(0, 1e9), fecha: hoyISO(), tienda:"QA", monto: uno(["doce mil", "", null, "NaN", "1,5"]), origen:"importado", historial:[{tipo:"anotada", t:1}]}]; saneaDinero(); COMPRA_MEMO = null; const f = finanzasSemana();
      return [f.exacto===false, {monto: S.prefs.gastosInvalidos && S.prefs.gastosInvalidos[0] && S.prefs.gastosInvalidos[0].montoOriginal, exacto: f.exacto, estado: f.estado}]; });
    // ── inventario ──
    const lun = lunesISO(FECHA), lote = (g, extra = {}) => Object.assign({id:"qa-p-l" + ent(0, 1e9), alim:"qa-p-arroz", nombre:"Arroz QA prop", cantidad: g, unidad:"g", verificado:true, vence: F3.sumaDias(lun, 30)}, extra);
    prop("I1 dos recetas no disponen a la vez del mismo gramo: lo asignado nunca supera lo que hay", ()=>{ limpia(); const L = ent(1, 20)*50; S.despensa = [lote(L)]; const d1 = ent(1, 20)*50, d2 = ent(1, 20)*50;
      const t = tengoEnCasaPara("qa-p-arroz", [{fecha: F3.sumaDias(lun, ent(0, 3)), g: d1, ref:"a"}, {fecha: F3.sumaDias(lun, ent(0, 6)), g: d2, ref:"b"}]);
      const usa = (t.pasos||[]).reduce((a, p)=>a + (p.usaG||0), 0); return [usa <= L + 1e-6 && Math.abs(usa + t.comprarG - (d1 + d2)) < 1e-6, {L, d1, d2, usa, comprar: t.comprarG}]; });
    prop("I2 consumir nunca aumenta el inventario", ()=>{ limpia(); const L = ent(1, 30)*50, x = lote(L); S.despensa = [x]; const c0 = x.cantidad; for(let j=0, K=ent(1, 4); j<K; j++) registraConsumo(x, ent(1, 15)*25);
      return [x.cantidad <= c0 && x.cantidad >= 0, {L, despues: x.cantidad, exceso: x.excesoConsumo || 0}]; });
    prop("I4 cambiar el día que se mira no altera la disponibilidad de un plan cuyas fechas no cambian", ()=>{ limpia(); S.despensa = [lote(ent(2, 12)*50, {vence: F3.sumaDias(lun, ent(1, 6))})];
      const dem = [0, 2, 4].map(d=>({fecha: F3.sumaDias(lun, d), g: ent(1, 6)*50, ref: d})); const f0 = FECHA; const vista = [];
      for(const d of [0, ent(1, 6), 6]){ FECHA = F3.sumaDias(lun, d); vista.push(JSON.stringify(tengoEnCasaPara("qa-p-arroz", dem).pasos.map(p=>p.usaG))); } FECHA = f0;
      return [new Set(vista).size===1, {vista}]; });
    // ── sincronización (motor de combinación del dinero) ──
    const gasto = (id, monto) => ({id, fecha: hoyISO(), tienda:"QA", monto, origen:"manual", ref:"ref-" + id, historial:[{tipo:"anotada", t:1, ev:"e0-" + id, l:1, prev:null, monto}]});
    const lado = () => { const gs = []; for(let j=0, K=ent(0, 4); j<K; j++) gs.push(gasto("qa-p-s" + ent(0, 6), ent(1, 9)*1000)); const vistos = {}; return {gastos: gs.filter(g=>!vistos[g.id] && (vistos[g.id] = 1)), gastosBorrados: rnd() < 0.3 ? [{id:"qa-p-s" + ent(0, 6), t: ent(1, 9)}] : [], boletasRevision: []}; };
    const forma = p => JSON.stringify({g: (p.gastos||[]).map(g=>[g.id, g.monto, !!g.anulado, (g.historial||[]).length]).sort(), b: (p.gastosBorrados||[]).map(b=>b.id).sort()});
    prop("Y1 repetir una combinación ya aplicada no duplica datos (combinar dos veces = una vez)", ()=>{ const a = lado(), b = lado(); const r1 = combinaDinero(copia(a), copia(b)), r2 = combinaDinero(copia(a), copia(r1));
      return [forma(r1)===forma(r2), {r1: forma(r1), r2: forma(r2)}]; });
    prop("Y2 combinar A con B da el mismo estado que combinar B con A", ()=>{ const a = lado(), b = lado(); const ab = combinaDinero(copia(a), copia(b)), ba = combinaDinero(copia(b), copia(a));
      return [forma(ab)===forma(ba), {ab: forma(ab), ba: forma(ba)}]; });
    prop("Y3 un conflicto no resoluble (anular en un equipo y restaurar en otro sin verse) se conserva para revisión, sin forzar un ganador", ()=>{
      const g = gasto("qa-p-c" + ent(0, 1e6), ent(1, 9)*1000); eventoGasto(g, {t: 5, tipo:"anulado", monto: g.monto}); g.anulado = {t:5}; eventoGasto(g, {t: 6, tipo:"restaurado", monto: g.monto}); delete g.anulado;
      const A = copia(g), B = copia(g); eventoGasto(A, {t: ent(7, 20), tipo:"anulado", monto: g.monto, de:"A"}); A.anulado = {t:7}; eventoGasto(B, {t: ent(7, 20), tipo:"anulado", monto: g.monto, de:"B"}); B.anulado = {t:7};
      // B, sin ver la anulación de A, restaura otra vez (rama paralela)
      eventoGasto(B, {t: ent(21, 30), tipo:"restaurado", monto: g.monto, de:"B"}); delete B.anulado;
      // las dos vías de combinación: sincronización actual (uneGasto) y paso desde la versión 1 (combinaDinero), en los dos órdenes
      const vias = {sync: [uneGasto(copia(A), copia(B)), uneGasto(copia(B), copia(A))],
        v1: [combinaDinero({gastos:[copia(A)], gastosBorrados:[], boletasRevision:[]}, {gastos:[copia(B)], gastosBorrados:[], boletasRevision:[]}).gastos[0], combinaDinero({gastos:[copia(B)], gastosBorrados:[], boletasRevision:[]}, {gastos:[copia(A)], gastosBorrados:[], boletasRevision:[]}).gastos[0]]};
      const ev = w => new Set((w.historial||[]).map(evGasto)), todos = w => [...A.historial, ...B.historial].every(e=>ev(w).has(evGasto(e)));
      const det = Object.fromEntries(Object.entries(vias).map(([k, ws])=>[k, ws.map(w=>({eventos: ev(w).size, conflicto: !!w.conflictoEstado, opciones: w.conflictoEstado ? w.conflictoEstado.opciones.length : 0}))]));
      return [Object.values(vias).flat().every(w=>todos(w) && w.conflictoEstado && w.conflictoEstado.opciones.length===2 && !!w.anulado), det]; });
    limpia(); guardar("perfil","prefs","alimentos","compras","despensa","plan"); return R;
  };
  return {
  async "PROP-R8"(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = [], act = {};
    const R = await pag.evaluate(PROPS, [N]); act.propiedades = R;
    for(const [id, r] of Object.entries(R)) cs.push(chk(`propiedad ${id} (${r.casos} casos, semilla fija)`, r.casos===N && r.fallos===0, r.fallos ? {fallos: r.fallos, contraejemplo: r.ejemplo} : {casos: r.casos}));
    // con recarga real: consumir y recargar no duplica ni elimina el evento; repetir la migración no duplica registros
    const rec = [];
    for(let i=0; i<3; i++){
      const a = await pag.evaluate(i=>{ __adulto(); __alim({id:"qa-p-arroz", nombre:"Arroz QA prop", cat:"Otros", kcal:100, prot:5}); const x = {id:"qa-p-lr" + i, alim:"qa-p-arroz", nombre:"Arroz QA prop", cantidad: 400 + 100*i, unidad:"g", verificado:true};
        S.despensa = [x]; registraConsumo(x, 60 + 10*i); guardar("despensa"); return {c: x.cantidad, n: Object.keys(x.consumos||{}).length, claves: Object.keys(localStorage).filter(k=>k.startsWith("ma_8/")).length}; }, i);
      await recarga(pag); await espera(200);
      const b = await pag.evaluate(i=>{ const x = S.despensa.find(l=>l.id==="qa-p-lr" + i); return x && {c: x.cantidad, n: Object.keys(x.consumos||{}).length, claves: Object.keys(localStorage).filter(k=>k.startsWith("ma_8/")).length}; }, i);
      await recarga(pag); await espera(200);
      const c = await pag.evaluate(i=>{ const x = S.despensa.find(l=>l.id==="qa-p-lr" + i); return x && {c: x.cantidad, n: Object.keys(x.consumos||{}).length, lotes: S.despensa.filter(l=>l.id==="qa-p-lr" + i).length, claves: Object.keys(localStorage).filter(k=>k.startsWith("ma_8/")).length}; }, i);
      rec.push({a, b, c}); }
    act.recarga = rec;
    cs.push(chk("propiedad I3 consumir y recargar (3 casos, recarga real): la cantidad y el número de eventos de consumo son los mismos (ni duplicados ni perdidos); una segunda recarga (que vuelve a pasar por la migración) no agrega claves ni lotes",
      rec.every(r=>r.b && r.c && r.b.c===r.a.c && r.c.c===r.a.c && r.b.n===r.a.n && r.c.n===1 && r.a.n===1 && r.c.lotes===1 && r.c.claves===r.b.claves), rec));
    cs.push(chk("propiedades de arquitectura (actualización fallida sin vaciar datos; copia incompleta que no guarda; migración repetida): NO_APLICA aquí — se prueban con archivos reales en INT-R8 (casos 1–8), COP-R8 y ESQ-R8 (A repetida, B-C corte)", null, "NO_APLICA: cubiertas por INT-R8, COP-R8 y ESQ-R8"));
    if(errores.length) cs.push(chk("sin errores de página", false, errores.slice(0,3)));
    await ctx.close(); return {checks: cs, actual: act};
  }};
};
