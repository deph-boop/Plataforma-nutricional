// AUDITORÍA 10 · BLOQUE F (R21-AUD-15 y 16): memorias que dependen de la FECHA y formularios abiertos durante la medianoche.
// Lo esperado está escrito a mano, ANTES de ejecutar, desde el texto del auditor y la regla del propietario (no desde el código):
//   · R21-AUD-15: la compra pendiente de la semana depende del día civil (America/Santiago), de la semana que se mira y de lo que
//     vence: un lote que vence el 10 de enero no sirve para la comida del 11. Con el envase de 100 g a $500 y una comida de 100 g:
//     si el lote sirve, la compra es $0 (cero legítimo); si no sirve, $500. Una pestaña dormida que despierta otro día, el cambio
//     de semana, de mes y el de hora de Chile dan la cifra del día NUEVO, igual que un cálculo nuevo (recargar). Con el mismo estado
//     y el mismo día se usa la memoria. Un lote congelado sin fecha de vencimiento no recibe una fecha inventada.
//   · R21-AUD-16: una fecha ELEGIDA por la persona se respeta; un «hoy» implícito (el formulario se abrió en «hoy» y nadie cambió
//     la fecha) no se guarda en silencio con el día anterior si pasó la medianoche mientras estaba abierto: se pregunta o se muestra
//     antes de guardar. Se guarda UNA vez. Un pago del 31 de enero a las 22:30 (01:30 del 1 de febrero en UTC) es de enero; un
//     consumo del 1 de febrero no cambia el mes de ese pago. El cambio de hora de Chile (el sábado 3 de abril de 2027 dura 25 horas)
//     no inventa una medianoche.
export default h => {
  const {abre, paso, cierra, espera} = h;
  const PREP = String.raw`
  window.__p10g = (plan, lote) => { __adulto(); S.prefs.franjas = ["Almuerzo"]; S.prefs.alergias = []; S.prefs.miembros = []; if(typeof sincronizaHogar==="function") sincronizaHogar();
    S.prefs.presupuesto = 80000; S.prefs.sinLimite = false; S.prefs.gastos = []; S.prefs.bienvenida = {hecho:true};
    S.compras = {marcados:[], quitados:[], compromisos:[]}; S.registro = [];
    __alim({id:"qa10g-ar", nombre:"Arroz QA10G", cat:"Cereales", kcal:360, prot:7, carb:78, gras:1}); __precio("qa10g-ar", 500, 0.1);
    __receta("qa10g-r", "Arroz QA10G solo", [{alim:"qa10g-ar", g:100}], "Almuerzo");
    S.despensa = lote ? [Object.assign({id:"qa10g-L", nombre:"Arroz QA10G", alim:"qa10g-ar", cantidad:100, unidad:"g", compra:"2027-01-04", verificado:true, lugar:"despensa"}, lote)] : [];
    S.plan = {}; (plan||[]).forEach(k=>{ S.plan[k] = {rec:"qa10g-r", porciones:1}; });
    guardar("perfil","prefs","alimentos","precios","recetas","despensa","compras","plan","registro"); TAB = "hoy"; SUBVISTA = null; RECETA_ABIERTA = null; render(); };
  // la pestaña «despierta»: el navegador avisa que vuelve a estar visible (lo mismo que hace al abrir la tapa del portátil)
  window.__despierta10g = () => { document.dispatchEvent(new Event("visibilitychange")); };
  window.__compra10g = () => { const c = compraEstimadaSemana(); return c ? {total: c.total, pendiente: c.pendiente, sinPrecio: c.sinPrecio} : null; };
  // lo que se ve: Inicio (tarjeta de la semana) y la lista de compras dibujada de verdad
  window.__vistas10g = () => { const tx = el => el ? el.innerText.replace(/\s+/g, " ").trim() : "";
    TAB = "compras"; SUBVISTA = null; render(); const lista = LISTA_ULT ? Math.round(LISTA_ULT.total) : null, tLista = tx(document.querySelector("#vista"));
    TAB = "hoy"; render(); const f = finanzasSemana(compraEstimadaSemana());
    return {lista, tLista: tLista.slice(0, 200), compra: (compraEstimadaSemana()||{}).total, finCompra: f ? (f.compra!=null ? f.compra : f.pendiente) : null, hoy: hoyISO(), FECHA}; };
  window.__abreComida10g = () => { TAB = "hoy"; SUBVISTA = null; RECETA_ABIERTA = null; render(); const b = document.querySelector("#add-comida"); if(!b) return {ok:false, motivo:"sin botón"};
    b.click(); const s = document.querySelector("#mc-alim"), c = document.querySelector("#mc-cant"); if(!s || !c) return {ok:false, motivo:"sin campos"};
    s.value = "qa10g-ar"; s.dispatchEvent(new Event("change", {bubbles:true})); c.value = "100"; c.dispatchEvent(new Event("input", {bubbles:true})); return {ok:true, FECHA}; };
  window.__registros10g = () => (S.registro||[]).filter(r=>/Arroz QA10G/.test(r.nombre||"")).map(r=>r.fecha);
  window.__modal10g = () => { const m = document.querySelector("#modal"); return m ? m.innerText.replace(/\s+/g, " ").trim().slice(0, 400) : null; };
  // elige en la pregunta de la medianoche (si la app la muestra): «hoy» o el día en que se abrió
  window.__elige10g = cual => { const bs = [...document.querySelectorAll("#modal [data-elige-dia]")]; const b = bs.find(x=>x.dataset.eligeDia===cual); if(!b) return false; b.click(); return true; };
  `;
  const prep = p => p.evaluate(P=>(0,eval)(P), PREP);
  const ev = (p, f, a) => p.evaluate(f, a);
  // ─── R21-AUD-15: pestaña dormida que despierta en otra fecha ───
  const dormida = async (nav, base, {desde, hasta, plan, lote, nombre}) => { const E = await abre(nav, base, {reloj: desde});
    try{ await prep(E.pag); await ev(E.pag, ([p, l])=>__p10g(p, l), [plan, lote]);
      const c0 = await ev(E.pag, ()=>__compra10g()), d0 = await ev(E.pag, ()=>hoyISO());
      await E.pag.clock.setSystemTime(new Date(hasta)); await ev(E.pag, ()=>__despierta10g()); await espera(200);
      const d1 = await ev(E.pag, ()=>hoyISO()), c1 = await ev(E.pag, ()=>__compra10g()), v1 = await ev(E.pag, ()=>__vistas10g());
      await h.recarga(E.pag); await prep(E.pag); await ev(E.pag, ()=>{ TAB = "hoy"; render(); }); const oraculo = await ev(E.pag, ()=>__compra10g());
      const vence = await ev(E.pag, ()=>((S.despensa||[]).find(x=>x.id==="qa10g-L")||{}).vence);
      return {nombre, d0, c0, d1, c1, v1, oraculo, vence, errores: E.errores.slice(0, 3)}; }
    finally{ await cierra(E); } };
  // ─── R21-AUD-16: formulario abierto antes de medianoche, guardado después ───
  const medianoche = async (nav, base, {abreEn, guardaEn, navega, elige}) => { const E = await abre(nav, base, {reloj: abreEn});
    try{ await prep(E.pag); await ev(E.pag, ()=>__p10g([], null));
      if(navega) await ev(E.pag, n=>{ TAB = "hoy"; render(); for(let i = 0; i < n; i++){ const b = document.querySelector("#dia-ant"); if(b) b.click(); } return FECHA; }, navega);
      const a = await ev(E.pag, ()=>__abreComida10g()); await E.pag.clock.setSystemTime(new Date(guardaEn));
      await ev(E.pag, ()=>{ const b = document.querySelector("#mc-guardar"); if(b) b.click(); }); await espera(150);
      const r1 = await ev(E.pag, ()=>__registros10g()), m1 = await ev(E.pag, ()=>__modal10g());
      let eligio = null; if(elige) eligio = await ev(E.pag, c=>__elige10g(c), elige); await espera(150);
      const r2 = await ev(E.pag, ()=>__registros10g()), m2 = await ev(E.pag, ()=>__modal10g());
      await h.recarga(E.pag); await prep(E.pag); const r3 = await ev(E.pag, ()=>__registros10g());
      return {a, r1, m1, eligio, r2, m2, r3, hoy: await ev(E.pag, ()=>hoyISO()), errores: E.errores.slice(0, 3)}; }
    finally{ await cierra(E); } };
  // ¿se avisó o preguntó por el cambio de día ANTES de guardar? (texto del modal tras el primer toque)
  const pregunto = r => r.r1.length===0 && /medianoche|cambi[óo] (el|de) d[ií]a|qu[ée] d[ií]a/i.test(r.m1 || "");
  return {
  async "AUD10G-R14"(nav, base){
    const cs = [], act = {};
    await paso(cs, "AUD10G.15a (R21-AUD-15, caso del auditor) lunes 4 de enero de 2027: comida de 100 g de arroz el lunes, lote de 100 g que vence el domingo 10, envase de reposición $500: compra $0. La pestaña queda dormida hasta el lunes 11 (otra semana: la comida del lunes es el 11 y el lote venció). Esperado: $500 en la compra estimada, en la lista dibujada y en el cálculo nuevo tras recargar",
      async ()=>{ const r = await dormida(nav, base, {nombre:"15a", desde:"2027-01-04T13:00:00Z", hasta:"2027-01-11T13:00:00Z", plan:["0|Almuerzo"], lote:{vence:"2027-01-10"}}); act["15a"] = r;
        return {ok: r.d0==="2027-01-04" && r.c0 && r.c0.total===0 && r.d1==="2027-01-11" && r.c1 && r.c1.total===500 && r.v1.lista===500 && r.v1.compra===500 && r.oraculo && r.oraculo.total===500, det: r}; });
    await paso(cs, "AUD10G.15h (R21-AUD-15, sin aviso de «despertar») lo mismo que 15a, pero la primera consulta del lunes 11 llega SIN que la pantalla se vuelva a dibujar (la pestaña siguió a la vista y nada avisó del cambio de día: un temporizador o un botón de otra ventana pide la compra). Esperado: $500, igual que el cálculo nuevo tras recargar",
      async ()=>{ const E = await abre(nav, base, {reloj: "2027-01-04T13:00:00Z"});
        try{ await prep(E.pag); await ev(E.pag, ()=>__p10g(["0|Almuerzo"], {vence:"2027-01-10"})); const c0 = await ev(E.pag, ()=>__compra10g());
          await E.pag.clock.setSystemTime(new Date("2027-01-11T13:00:00Z")); const c1 = await ev(E.pag, ()=>__compra10g()), d1 = await ev(E.pag, ()=>hoyISO());
          await h.recarga(E.pag); await prep(E.pag); await ev(E.pag, ()=>{ TAB = "hoy"; render(); }); const oraculo = await ev(E.pag, ()=>__compra10g());
          act["15h"] = {c0, d1, c1, oraculo}; return {ok: c0 && c0.total===0 && d1==="2027-01-11" && c1 && c1.total===500 && oraculo && oraculo.total===500, det: act["15h"]}; }
        finally{ await cierra(E); } });
    await paso(cs, "AUD10G.15b (R21-AUD-15, cambio de mes) domingo 31 de enero: comida del domingo, lote que vence el 31: $0. Despierta el lunes 1 de febrero (semana nueva: la comida del domingo es el 7 de febrero). Esperado: $500 (memoria y cálculo nuevo)",
      async ()=>{ const r = await dormida(nav, base, {nombre:"15b", desde:"2027-01-31T13:00:00Z", hasta:"2027-02-01T13:00:00Z", plan:["6|Almuerzo"], lote:{vence:"2027-01-31", compra:"2027-01-25"}}); act["15b"] = r;
        return {ok: r.c0 && r.c0.total===0 && r.d1==="2027-02-01" && r.c1 && r.c1.total===500 && r.v1.lista===500 && r.oraculo && r.oraculo.total===500, det: r}; });
    await paso(cs, "AUD10G.15c (R21-AUD-15, cambio de hora de Chile) domingo 4 de abril de 2027 a las 23:30 (el día tuvo 25 horas): comida del domingo, lote que vence el 4: $0 (sigue siendo domingo aunque pasaron más de 24 horas desde la medianoche). A las 00:30 del lunes 5 (semana nueva): $500",
      async ()=>{ const r = await dormida(nav, base, {nombre:"15c", desde:"2027-04-05T03:30:00Z", hasta:"2027-04-05T04:30:00Z", plan:["6|Almuerzo"], lote:{vence:"2027-04-04", compra:"2027-03-29"}}); act["15c"] = r;
        return {ok: r.d0==="2027-04-04" && r.c0 && r.c0.total===0 && r.d1==="2027-04-05" && r.c1 && r.c1.total===500 && r.oraculo && r.oraculo.total===500, det: r}; });
    await paso(cs, "AUD10G.15d (R21-AUD-15, el diario mira otro día) lunes 4 de enero, lote que vence el 10, comida del lunes: con el diario en «hoy» $0; la persona va al lunes 11 con «Siguiente ›» (la semana que mira es la del 11): $500; vuelve a hoy: $0. ",
      async ()=>{ const E = await abre(nav, base, {reloj: "2027-01-04T13:00:00Z"});
        try{ await prep(E.pag); await ev(E.pag, ()=>__p10g(["0|Almuerzo"], {vence:"2027-01-10"}));
          const r = await ev(E.pag, ()=>{ const c0 = __compra10g().total; TAB = "hoy"; render(); for(let i = 0; i < 7; i++){ document.querySelector("#dia-sig").click(); }
            const fecha1 = FECHA, c1 = __compra10g().total; for(let i = 0; i < 7; i++){ document.querySelector("#dia-ant").click(); }
            const fecha2 = FECHA, c2 = __compra10g().total; return {c0, fecha1, c1, fecha2, c2}; });
          act["15d"] = r; return {ok: r.c0===0 && r.fecha1==="2027-01-11" && r.c1===500 && r.fecha2==="2027-01-04" && r.c2===0, det: r}; }
        finally{ await cierra(E); } });
    await paso(cs, "AUD10G.15e (R21-AUD-15, cambio remoto) dos pestañas el lunes 4; el lote sirve ($0); la otra pestaña marca el lote como agotado (cantidad 0). Esperado: la primera muestra $500 sin recargar",
      async ()=>{ const E = await abre(nav, base, {reloj: "2027-01-04T13:00:00Z"}); let P2 = null;
        try{ await prep(E.pag); await ev(E.pag, ()=>__p10g(["0|Almuerzo"], {vence:"2027-01-10"})); await espera(400); const c0 = await ev(E.pag, ()=>__compra10g());
          P2 = await h.pestana(E.ctx, base, {reloj: "2027-01-04T13:00:05Z"}); await prep(P2); await ev(P2, ()=>{ S.despensa = S.despensa.map(x=>x.id==="qa10g-L" ? Object.assign({}, x, {cantidad: 0}) : x); guardar("despensa"); }); await espera(800);
          const c1 = await ev(E.pag, ()=>__compra10g()), cant = await ev(E.pag, ()=>((S.despensa||[]).find(x=>x.id==="qa10g-L")||{}).cantidad);
          act["15e"] = {c0, c1, cant}; return {ok: c0 && c0.total===0 && cant===0 && c1 && c1.total===500, det: act["15e"]}; }
        finally{ if(P2) await P2.close().catch(()=>{}); await cierra(E); } });
    await paso(cs, "AUD10G.15f (R21-AUD-15, control) lote CONGELADO sin fecha de vencimiento: $0 el lunes 4 y $0 al despertar el lunes 11 (no se le inventa una fecha de vencimiento; sigue sin fecha)",
      async ()=>{ const r = await dormida(nav, base, {nombre:"15f", desde:"2027-01-04T13:00:00Z", hasta:"2027-01-11T13:00:00Z", plan:["0|Almuerzo"], lote:{vence:null, lugar:"congelador"}}); act["15f"] = r;
        return {ok: r.c0 && r.c0.total===0 && r.c1 && r.c1.total===0 && r.oraculo && r.oraculo.total===0 && (r.vence==null), det: r}; });
    await paso(cs, "AUD10G.15g (R21-AUD-15, control) mismo estado y mismo día: la segunda consulta usa la memoria (el mismo resultado, sin recalcular); el martes 5 a mediodía (misma semana, lote vigente) sigue en $0",
      async ()=>{ const E = await abre(nav, base, {reloj: "2027-01-04T13:00:00Z"});
        try{ await prep(E.pag); await ev(E.pag, ()=>__p10g(["0|Almuerzo"], {vence:"2027-01-10"}));
          const a = await ev(E.pag, ()=>{ const x = compraEstimadaSemana(), y = compraEstimadaSemana(); return {mismo: x===y, total: x && x.total}; });
          await E.pag.clock.setSystemTime(new Date("2027-01-05T15:00:00Z")); await ev(E.pag, ()=>__despierta10g());
          const b = await ev(E.pag, ()=>__compra10g()); act["15g"] = {a, b};
          return {ok: a.mismo===true && a.total===0 && b && b.total===0, det: act["15g"]}; }
        finally{ await cierra(E); } });
    // ─── R21-AUD-16 ───
    await paso(cs, "AUD10G.16a (R21-AUD-16) el formulario «Agregar lo que comí» se abre el lunes 4 de enero a las 23:58 con el diario en «hoy»; se guarda a las 00:05 del martes 5 sin elegir fecha. Esperado: no se guarda en silencio con el día 4: se pregunta (o muestra) antes; al elegir «hoy» queda UN registro del martes 5, también tras recargar",
      async ()=>{ const r = await medianoche(nav, base, {abreEn:"2027-01-05T02:58:00Z", guardaEn:"2027-01-05T03:05:00Z", elige:"hoy"}); act["16a"] = r;
        const ok = r.a.ok && !r.r1.includes("2027-01-04") && (pregunto(r) ? (r.r2.length===1 && r.r2[0]==="2027-01-05") : (r.r1.length===1 && r.r1[0]==="2027-01-05" && /medianoche|cambi/i.test(r.m1 || "")))
          && r.r3.length===1 && r.r3[0]==="2027-01-05";
        return {ok, det: r}; });
    await paso(cs, "AUD10G.16b (R21-AUD-16, fin de año) se abre el jueves 31 de diciembre de 2026 a las 23:58 en «hoy» y se guarda el 1 de enero de 2027 a las 00:05; la persona elige el día en que lo abrió. Esperado: UN registro del 31 de diciembre (lo eligió ella), sin duplicar",
      async ()=>{ const r = await medianoche(nav, base, {abreEn:"2027-01-01T02:58:00Z", guardaEn:"2027-01-01T03:05:00Z", elige:"antes"}); act["16b"] = r;
        return {ok: r.a.ok && pregunto(r) && r.r2.length===1 && r.r2[0]==="2026-12-31" && r.r3.length===1 && r.r3[0]==="2026-12-31", det: r}; });
    await paso(cs, "AUD10G.16c (R21-AUD-16, control: fecha ELEGIDA) la persona fue al sábado 2 de enero con «‹ Anterior» (dos veces) y abre el formulario el lunes 4 a las 23:58; guarda a las 00:05 del 5. Esperado: UN registro del sábado 2, sin preguntar",
      async ()=>{ const r = await medianoche(nav, base, {abreEn:"2027-01-05T02:58:00Z", guardaEn:"2027-01-05T03:05:00Z", navega:2}); act["16c"] = r;
        return {ok: r.a.ok && r.a.FECHA==="2027-01-02" && r.r1.length===1 && r.r1[0]==="2027-01-02" && r.r3.length===1, det: r}; });
    await paso(cs, "AUD10G.16d (R21-AUD-16, cambio de hora de Chile) se abre el sábado 3 de abril de 2027 a las 23:58 (UTC-3) y se guarda 7 minutos después: el reloj volvió a las 23:05 (UTC-4) y SIGUE siendo sábado 3. Esperado: UN registro del sábado 3, sin preguntar",
      async ()=>{ const r = await medianoche(nav, base, {abreEn:"2027-04-04T02:58:00Z", guardaEn:"2027-04-04T03:05:00Z"}); act["16d"] = r;
        return {ok: r.a.ok && r.hoy==="2027-04-03" && r.r1.length===1 && r.r1[0]==="2027-04-03" && r.r3.length===1, det: r}; });
    await paso(cs, "AUD10G.16e (R21-AUD-16, gasto con la fecha a la vista) «Anotar gasto» se abre el domingo 31 de enero a las 23:58 en «hoy» (fecha 31-01 en el campo) y se guarda a las 00:05 del 1 de febrero sin tocar la fecha. Esperado: no se guarda en silencio: se pregunta; al elegir el 31, UN pago del 31 de enero que cuenta en enero y no en febrero",
      async ()=>{ const E = await abre(nav, base, {reloj: "2027-02-01T02:58:00Z"});
        try{ await prep(E.pag); await ev(E.pag, ()=>__p10g([], null));
          const a = await ev(E.pag, ()=>{ TAB = "hoy"; render(); modalGasto(); const m = document.querySelector("#ga-monto"), f = document.querySelector("#ga-fecha"); if(!m || !f) return {ok:false};
            m.value = "4500"; m.dispatchEvent(new Event("input", {bubbles:true})); return {ok:true, campo: f.value}; });
          await E.pag.clock.setSystemTime(new Date("2027-02-01T03:05:00Z"));
          const g = () => ev(E.pag, ()=>(S.prefs.gastos||[]).filter(x=>x.monto===4500).map(x=>x.fecha));
          await ev(E.pag, ()=>document.querySelector("#ga-ok").click()); await espera(150); const g1 = await g(), m1 = await ev(E.pag, ()=>__modal10g());
          const eligio = await ev(E.pag, ()=>__elige10g("antes")); await espera(150); const g2 = await g();
          const meses = await ev(E.pag, ()=>({ene: pagosConfirmados("2027-01-01", "2027-01-31").pagado, feb: pagosConfirmados("2027-02-01", "2027-02-28").pagado}));
          act["16e"] = {a, g1, m1, eligio, g2, meses};
          return {ok: a.ok && a.campo==="2027-01-31" && g1.length===0 && /medianoche|qu[ée] d[ií]a/i.test(m1 || "") && g2.length===1 && g2[0]==="2027-01-31" && meses.ene===4500 && meses.feb===0, det: act["16e"]}; }
        finally{ await cierra(E); } });
    await paso(cs, "AUD10G.16f (R21-AUD-16, pago vs consumo, sin medianoche) domingo 31 de enero a las 22:30 (01:30 del 1 de febrero en UTC) se anota un pago de $3.000 con la fecha que propone el formulario; el lunes 1 de febrero se anota un consumo. Esperado: el pago es del 31 de enero y cuenta en enero ($3.000), no en febrero ($0); el consumo es del 1 de febrero y no cambia el mes del pago",
      async ()=>{ const E = await abre(nav, base, {reloj: "2027-02-01T01:30:00Z"});
        try{ await prep(E.pag); await ev(E.pag, ()=>__p10g([], null));
          const a = await ev(E.pag, ()=>{ TAB = "hoy"; render(); modalGasto(); const f = document.querySelector("#ga-fecha").value; document.querySelector("#ga-monto").value = "3000"; document.querySelector("#ga-ok").click();
            return {campo: f, pagos: (S.prefs.gastos||[]).filter(x=>x.monto===3000).map(x=>x.fecha)}; });
          await E.pag.clock.setSystemTime(new Date("2027-02-01T13:00:00Z")); await ev(E.pag, ()=>__despierta10g());
          const c = await ev(E.pag, ()=>__abreComida10g()); await ev(E.pag, ()=>document.querySelector("#mc-guardar").click()); await espera(150);
          const r = await ev(E.pag, ()=>({reg: __registros10g(), pagos: (S.prefs.gastos||[]).filter(x=>x.monto===3000).map(x=>x.fecha),
            ene: pagosConfirmados("2027-01-01", "2027-01-31").pagado, feb: pagosConfirmados("2027-02-01", "2027-02-28").pagado}));
          act["16f"] = {a, c, r};
          return {ok: a.campo==="2027-01-31" && a.pagos.length===1 && a.pagos[0]==="2027-01-31" && r.reg.length===1 && r.reg[0]==="2027-02-01" && r.pagos.length===1 && r.pagos[0]==="2027-01-31" && r.ene===3000 && r.feb===0, det: act["16f"]}; }
        finally{ await cierra(E); } });
    await paso(cs, "AUD10G.16g (R21-AUD-16, pantalla del diario que quedó en «Hoy») el diario se dibuja el lunes 4 a las 23:58 («Hoy»); a las 00:05 del martes 5, sin recargar ni volver a la pestaña, se toca «Agregar lo que comí». Esperado: lo que se anote no queda en silencio en el lunes 4 (la pantalla pasa a hoy o se pregunta); al guardar queda UN registro del martes 5",
      async ()=>{ const E = await abre(nav, base, {reloj: "2027-01-05T02:58:00Z"});
        try{ await prep(E.pag); await ev(E.pag, ()=>__p10g([], null)); await ev(E.pag, ()=>{ TAB = "hoy"; render(); });
          await E.pag.clock.setSystemTime(new Date("2027-01-05T03:05:00Z"));
          const a = await ev(E.pag, ()=>{ const b = document.querySelector("#add-comida"); if(b) b.click(); let abierto = !!document.querySelector("#mc-guardar");
            if(!abierto){ const b2 = document.querySelector("#add-comida"); if(b2) b2.click(); abierto = !!document.querySelector("#mc-guardar"); }
            const s = document.querySelector("#mc-alim"), c = document.querySelector("#mc-cant"); if(s && c){ s.value = "qa10g-ar"; s.dispatchEvent(new Event("change", {bubbles:true})); c.value = "100"; }
            return {abierto, FECHA}; });
          await ev(E.pag, ()=>{ const b = document.querySelector("#mc-guardar"); if(b) b.click(); }); await espera(150);
          const r1 = await ev(E.pag, ()=>__registros10g()); if(!r1.length){ await ev(E.pag, ()=>__elige10g("hoy")); await espera(150); }
          const r2 = await ev(E.pag, ()=>__registros10g()); act["16g"] = {a, r1, r2};
          return {ok: a.abierto && !r2.includes("2027-01-04") && r2.length===1 && r2[0]==="2027-01-05", det: act["16g"]}; }
        finally{ await cierra(E); } });
    return {checks: cs, actual: act};
  } };
};
