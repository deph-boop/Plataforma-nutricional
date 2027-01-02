// AUDITORÍA 9 · BLOQUE B (R20-AUD-10/11/12): inventario. Lo esperado sale de la regla del propietario, no del código: un gramo
// cubre UNA sola comida; lo que el lote pudo no haber tenido no es abastecimiento confirmado (queda EN DISPUTA y la compra que falta
// no se esconde); un consumo nunca se pierde ni un lote consumido vuelve como disponible; dos cocciones parciales de una receta
// completan la MISMA comida del plan. Envase sintético: 100 g a $500 en Jumbo (esperados a mano: envases enteros × $500).
// Reloj fijo: lunes 2027-01-04. Rutas reales: formulario de la despensa (#de-cant/#de-guarda), botón «Descontar de la despensa»
// (#descuenta-desp), sincronización de dos equipos con el servidor del repositorio, importación de respaldo y pestañas.
// Cada caso adverso tiene su control positivo. Datos SINTÉTICOS.
export default h => {
  const {abre, paso, espera, cierra} = h;
  const PREP = String.raw`
  window.__b9 = (o) => { o = o || {}; __adulto(); S.prefs.franjas = ["Almuerzo","Cena"]; S.prefs.miembros = []; S.prefs.alergias = []; S.prefs.disgustos = []; if(typeof sincronizaHogar==="function") sincronizaHogar();
    S.prefs.presupuesto = 80000; S.prefs.sinLimite = false; S.prefs.gastos = []; S.prefs.gastosBorrados = []; S.prefs.bienvenida = {hecho:true};
    S.compras = {marcados:[], quitados:[], compromisos:[]};
    S.alimentos = S.alimentos.filter(x=>x.id!=="qa9b-ar").concat({id:"qa9b-ar", nombre:"Arroz QA9B inventario", cat:"Cereales", kcal:360, prot:7, carb:78, gras:1});
    S.precios = S.precios.filter(p=>p.alim!=="qa9b-ar").concat({id:"qa9b-p0", alim:"qa9b-ar", tienda:"Jumbo", tipo:"pag", precio:500, cant:0.1, unidad:"kg", fecha:hoyISO()});
    const rc = (id, nom) => ({id, nombre:nom, porciones:1, ing:[{alim:"qa9b-ar", g:100}], pasos:["Cocer."], franja:["Almuerzo","Cena"]});
    S.recetas = S.recetas.filter(r=>!/^qa9b-r/.test(r.id)).concat(rc("qa9b-r", "Arroz QA9B del almuerzo"), rc("qa9b-r3", "Arroz QA9B de la cena"), rc("qa9b-r2", "Arroz QA9B fuera del plan"));
    S.plan = o.plan || {"0|Almuerzo": {rec:"qa9b-r", porciones:1}, "0|Cena": {rec:"qa9b-r3", porciones:1}};
    S.despensa = [{id:"qa9b-L", nombre:"Arroz QA9B inventario", alim:"qa9b-ar", cantidad: o.g==null ? 500 : o.g, unidad:"g", fecha: hoyISO(), compra: hoyISO(), verificado:true, lugar:"despensa"}];
    guardar("perfil","prefs","alimentos","precios","recetas","plan","compras","despensa"); COMPRA_MEMO = null; SUBVISTA = null; TAB = "despensa"; RECETA_ABIERTA = null; render(); };
  // corrige la cantidad (o el lugar) con el formulario REAL de la despensa
  window.__forma9 = async (o) => { const av = []; const a0 = window.avisa; window.avisa = m => av.push(String(m)); try{
      TAB = "despensa"; SUBVISTA = null; render(); const it = document.querySelector('[data-edita-desp="qa9b-L"]'); if(!it) return {ok:false, motivo:"sin fila"};
      it.click(); await new Promise(r=>setTimeout(r, 60)); const c = document.querySelector("#de-cant"); if(!c) return {ok:false, motivo:"sin formulario"};
      if(o.cant!=null) c.value = String(o.cant);
      if(o.lugar){ const b = document.querySelector('#de-lugar [data-l="' + o.lugar + '"]'); if(!b) return {ok:false, motivo:"sin lugar"}; b.click(); }
      if(o.vence){ document.querySelector("#de-vence").value = o.vence; }
      if(o.confirma){ const k = document.querySelector("#de-confirma-cant"); if(!k) return {ok:false, motivo:"sin casilla para confirmar"}; k.checked = true; }
      document.querySelector("#de-guarda").click(); await new Promise(r=>setTimeout(r, 60)); return {ok:true, aviso: av.join(" ")}; } finally{ window.avisa = a0; } };
  window.__cocina9 = (rec, porciones) => { const av = []; const a0 = window.avisa; window.avisa = m => av.push(String(m)); try{
      TAB = "recetas"; SUBVISTA = null; RECETA_ABIERTA = rec; PORCIONES_VISTA = porciones || null; render(); const b = document.querySelector("#descuenta-desp"); if(!b) return {ok:false};
      b.click(); return {ok:true, aviso: av.join(" ")}; } finally{ window.avisa = a0; RECETA_ABIERTA = null; PORCIONES_VISTA = null; TAB = "despensa"; render(); } };
  window.__lote9 = () => (S.despensa||[]).find(d=>d.id==="qa9b-L");
  // eventos de consumo del lote: los de la versión vigente y los de cada versión conservada (sin repetir)
  window.__ev9 = d => [...new Set([...Object.keys(d.consumos||{}), ...(d.versionesCantidad||[]).flatMap(v=>Object.keys(v.consumos||{}))])];
  window.__v9 = () => { COMPRA_MEMO = null; if(typeof ASIG_MEMO!=="undefined") ASIG_MEMO = null; SUBVISTA = null; TAB = "compras"; RECETA_ABIERTA = null; render(); const l = LISTA_ULT || {};
    const cot = cotizaPlan(S.plan), f = finanzasSemana(compraEstimadaSemana());
    TAB = "despensa"; render(); const fila = document.querySelector('[data-edita-desp="qa9b-L"]'), txtD = fila ? fila.innerText : "";
    const d = __lote9() || {};
    return {pendiente: l.pendiente==null ? null : Math.round(l.pendiente), cotiza: cot.desembolso, finPendiente: f && f.pendiente!=null ? Math.round(f.pendiente) : null,
      lote: {cant: d.cantidad==null ? null : d.cantidad, agotado: !!d.agotado, revisar: !!d.revisarCantidad, versiones: (d.versionesCantidad||[]).length, eventos: __ev9(d).length,
        planUsos: Object.values(d.planUsos||{}).map(u=>({f: u.f, ref: u.ref, rec: u.rec || null, g: u.g, por: u.por==null ? null : u.por, coc: u.coc ? 1 : 0})).sort((a,b)=>a.ref < b.ref ? -1 : 1), lugar: d.lugar || null, vence: d.vence || null},
      stock: lotesDe("qa9b-ar").map(x=>x.g), fila: txtD.replace(/\s+/g, " ").slice(0, 400)}; };
  // R20-AUD-13: tres alimentos sintéticos: con precio ($500 los 100 g), SIN precio y GRATIS (marcado gratis: costo conocido $0)
  window.__c9 = (o) => { o = o || {}; __adulto(); S.prefs.franjas = ["Almuerzo","Cena"]; S.prefs.miembros = []; S.prefs.alergias = []; S.prefs.disgustos = []; if(typeof sincronizaHogar==="function") sincronizaHogar();
    S.prefs.presupuesto = 70000; S.prefs.sinLimite = false; S.prefs.gastos = []; S.prefs.bienvenida = {hecho:true}; S.prefs.vistaCal = o.vista || "dia";
    S.registro = []; S.compras = {marcados:[], quitados:[], compromisos:[]}; S.despensa = [];
    const al = (id, nom) => ({id, nombre:nom, cat:"Otros", kcal:100, prot:5, carb:10, gras:2, fib:1});
    S.alimentos = S.alimentos.filter(x=>!/^qa9c-/.test(x.id)).concat(al("qa9c-p", "Lentejas QA9C con precio"), al("qa9c-s", "Quinoa QA9C sin precio"), al("qa9c-g", "Zapallo QA9C regalado"));
    S.precios = S.precios.filter(p=>!/^qa9c-/.test(p.alim)).concat({id:"qa9c-pp", alim:"qa9c-p", tienda:"Jumbo", tipo:"pag", precio:500, cant:0.1, unidad:"kg", fecha:hoyISO()},
      {id:"qa9c-pg", alim:"qa9c-g", tienda:"Jumbo", tipo:"pag", precio:0, gratis:true, cant:0.1, unidad:"kg", fecha:hoyISO()});
    const rc = (id, nom, ing) => ({id, nombre:nom, porciones:1, ing, pasos:["Cocer."], franja:["Almuerzo","Cena"]});
    S.recetas = S.recetas.filter(r=>!/^qa9c-/.test(r.id)).concat(rc("qa9c-mix", "Guiso QA9C con quinoa", [{alim:"qa9c-p", g:100}, {alim:"qa9c-s", g:50}]),
      rc("qa9c-ok", "Lentejas QA9C", [{alim:"qa9c-p", g:100}]), rc("qa9c-free", "Zapallo QA9C", [{alim:"qa9c-g", g:100}]));
    S.plan = o.plan || {"0|Almuerzo": {rec:"qa9c-mix", porciones:1}, "0|Cena": {rec:"qa9c-ok", porciones:1}};
    guardar("perfil","prefs","alimentos","precios","recetas","plan","compras","despensa","registro"); COMPRA_MEMO = null; SUBVISTA = null; RECETA_ABIERTA = null; FECHA = hoyISO(); TAB = "hoy"; render(); };
  window.__txt9 = tab => { SUBVISTA = null; RECETA_ABIERTA = null; TAB = tab; COMPRA_MEMO = null; render(); return (document.querySelector("#vista") || document.body).innerText.replace(/\s+/g, " "); };
  window.__dia9 = () => { __txt9("semana"); const t = [...document.querySelectorAll("#vista .tarjeta.ajustada")].find(x=>/^\s*Lunes\b/.test(x.innerText)); return t ? t.innerText.replace(/\s+/g, " ").slice(0, 200) : null; };
  // anota lo que comí con el modal REAL: cada alimento con «+ Sumar», después «Guardar comida»; devuelve el texto del modal antes de guardar
  window.__come9 = async (items) => { FECHA = hoyISO(); TAB = "hoy"; render(); modalAgregarComida({tipo:"alim", id: items[0][0], cant: items[0][1], unidad:"g"});
    for(let i = 0; i < items.length; i++){ if(i){ const s = document.querySelector("#mc-alim"); s.value = items[i][0]; s.dispatchEvent(new Event("change")); document.querySelector("#mc-cant").value = String(items[i][1]); }
      document.querySelector("#mc-sumar").click(); await new Promise(r=>setTimeout(r, 30)); }
    const modal = (document.querySelector(".modal") || document.body).innerText.replace(/\s+/g, " "); document.querySelector("#mc-guardar").click(); await new Promise(r=>setTimeout(r, 30));
    const hoy = __txt9("hoy"); return {modal, hoy}; };
  // R20-AUD-14: el caso obligatorio (máximo $40.000, pagado $30.000, compromiso $8.000, compra pendiente o alternativa $5.000)
  window.__f9 = o => { __semana20(); __precio("qa-k", o.envase, 1);
    if(o.gratis){ const p = S.precios.find(x=>x.alim==="qa-k"); p.precio = 0; p.gratis = true; } if(o.sinPrecio) S.precios = S.precios.filter(x=>x.alim!=="qa-k");
    S.compras = {marcados:[], quitados:[], compromisos:[]}; S.prefs.presupuesto = o.presupuesto; S.prefs.sinLimite = !!o.sinLimite;
    S.prefs.presOrigen = null; S.prefs.gastos = []; S.prefs.gastosBorrados = []; S.prefs.gastosInvalidos = []; S.prefs.boletasRevision = []; delete S.prefs.reserva;
    S.registro = []; S.despensa = []; __alim({id:"qa-c8", nombre:"Queso QA 8", cat:"Lácteos", kcal:350, prot:25});
    if(o.pagado) registraGasto({fecha:hoyISO(), tienda:"QA", monto:o.pagado, origen:"manual", ref:"pago|QA9F|P", historial:[]});
    if(o.comp!==undefined){ creaCompromiso("qa-c8", 500, o.comp, "marcado"); S.compras.marcados = ["qa-c8"]; }
    guardar("plan","prefs","compras","alimentos","recetas","precios","despensa","registro"); COMPRA_MEMO = null; revalidaPlan("qa"); };
  // lo que dice CADA ruta (lista, cotización, caja, diario, finanzas, inicio, alternativas) leído de la pantalla
  window.__lee9f = alt => { const out = {}, tx = el => el ? el.innerText.replace(/\s+/g, " ").trim() : null;
    for(const tab of ["semana","compras","presupuesto"]){ SUBVISTA = null; RECETA_ABIERTA = null; ir(tab); render(); COMPRA_MEMO = null;
      const e = document.querySelector("#vista [data-fin-estado]"), tot = document.querySelector("#vista [data-fin-total]");
      out[tab] = e ? {estado: e.dataset.finEstado, exceso: Number(e.dataset.finExceso), total: tot && tot.dataset.finTotal!=="" ? Number(tot.dataset.finTotal) : null} : {sinTarjeta: true};
      out[tab].sub = tx(document.querySelector("#subtitulo")); out[tab].txt = tx(document.querySelector("#vista")).slice(0, 1200); }
    SUBVISTA = null; ir("estadisticas"); render(); out.estad = (tx(document.querySelector("#vista")).match(/Presupuesto semanal:[^.]*/)||[""])[0];
    SUBVISTA = null; ir("hoy"); render();
    out.inicio = tx([...document.querySelectorAll("#vista .tarjeta.ajustada")].find(t=>/Compra de la semana/.test(t.innerText)));
    out.diario = tx(document.querySelector("#vista .gasto-hoy"));   // la tarjeta entera (la pastilla de lo que queda va debajo del gráfico)
    const d = document.createElement("div"); d.innerHTML = textoResumenPlan(S.prefs.ultimoPlan); const ex = d.querySelector("[data-resumen-exceso]");
    out.resumen = {exceso: ex ? Number(ex.dataset.resumenExceso) : 0, semana: (tx(d).match(/Esta semana:[^·]*/)||[""])[0]};
    for(const [k, o] of [["menuBarato", {menuBarato:true}], ["menuTienda", {}]]){ const e = estadoAlternativa(o, alt, 0); const p = document.createElement("div"); p.innerHTML = pastillaAlternativa(e);
      const sp = p.querySelector("[data-estado-alt]"); out[k] = {estado: sp && sp.dataset.estadoAlt, exceso: sp ? Number(sp.dataset.altExceso) : null, total: e.finanzas.totalComprometido}; }
    return out; };
  `;
  const prep = p => p.evaluate(P=>(0,eval)(P), PREP);
  const igual = (r, v) => r.pendiente===v && r.cotiza===v && r.finPendiente===v;
  const conVers = x => x.lote.revisar && x.lote.versiones===2 && x.lote.eventos===2 && x.lote.planUsos.length===2 && !x.stock.some(g=>g > 0);
  return {
  async "AUD9B-R20"(nav, base){
    const cs = [], act = {};
    // dos equipos con el servidor: los dos ven el lote de 500 g; sin conexión, A corrige la cantidad a gA y cocina el almuerzo del
    // plan; B corrige a gB (otra corrección, sin conocer la de A) y cocina la cena del plan; vuelve la conexión y se sincroniza.
    const DOS = async (gA, gB, despues) => { const D = await h.dosEquipos(nav, base); try{ await prep(D.A.pag); await prep(D.B.pag);
        await D.A.pag.evaluate(()=>__b9()); await h.ronda([D.A.pag, D.B.pag], 2);
        D.A.red.estado = "caida"; D.B.red.estado = "caida";
        const a1 = await D.A.pag.evaluate(g=>__forma9({cant:g}), gA), a2 = await D.A.pag.evaluate(()=>__cocina9("qa9b-r"));
        const b1 = await D.B.pag.evaluate(g=>__forma9({cant:g}), gB), b2 = await D.B.pag.evaluate(()=>__cocina9("qa9b-r3"));
        const bViejo = await D.B.pag.evaluate(()=>JSON.parse(JSON.stringify(__lote9())));   // la versión de B antes de sincronizar
        D.A.red.estado = "ok"; D.B.red.estado = "ok"; await h.ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 2);
        const r = {pasos: [a1.ok, a2.ok, b1.ok, b2.ok], aA: a2.aviso, aB: b2.aviso, A: await D.A.pag.evaluate(()=>__v9()), B: await D.B.pag.evaluate(()=>__v9())};
        if(despues) r.despues = await despues(D, bViejo); return r; } finally{ await cierra(D.A, D.B); } };
    const okPasos = r => r.pasos.every(Boolean) && /de tu plan/.test(r.aA) && /de tu plan/.test(r.aB);
    const E = await abre(nav, base); const {pag, errores} = E; await prep(pag);
    const ev = (fn, arg) => pag.evaluate(fn, arg);
    // respaldo por la ruta REAL: Perfil → Exportar (texto del respaldo) e Importar (archivo + confirmar)
    const exporta = async () => { await ev(()=>{ SUBVISTA = null; ir("perfil"); render(); }); await ev(()=>document.querySelector("#exportar").click());
      await pag.waitForFunction(()=>[...document.querySelectorAll("textarea")].some(t=>/"datos"/.test(t.value)), null, {timeout: 5000});
      const t = await ev(()=>[...document.querySelectorAll("textarea")].find(t=>/"datos"/.test(t.value)).value); await ev(()=>{ if(typeof cierraModal==="function") cierraModal(); }); return t; };
    const importa = async texto => { await ev(()=>{ SUBVISTA = null; ir("perfil"); render(); });
      await pag.setInputFiles("#archivo-import", {name:"respaldo_qa9b.json", mimeType:"application/json", buffer: Buffer.from(texto)});
      await pag.waitForSelector("#cf-si", {timeout: 10000}); await pag.click("#cf-si"); await espera(900); await ev(()=>{ COMPRA_MEMO = null; }); };
    try{
    // ── R20-AUD-10 ──
    await paso(cs, "AUD9B.10a (R20-AUD-10) dos correcciones DIVERGENTES del mismo lote (A: 100 g, B: 120 g, sin conexión) y cada equipo cocina 100 g para una comida distinta del plan: al sincronizar NO se acreditan los 200 g (con la corrección menor el lote solo pudo dar 100 g: 100 g quedan EN DISPUTA y vuelve a pedirse 1 envase, $500 en lista, cotización y finanzas, en los DOS equipos), se conservan las dos versiones y los dos eventos, el lote queda por revisar, no se usa como stock y su fila dice «en disputa»",
      async ()=>{ const r = await DOS(100, 120); act.a10 = r;
        return {ok: okPasos(r) && [r.A, r.B].every(x=>igual(x, 500) && conVers(x) && /en disputa/i.test(x.fila)), det: r}; });
    await paso(cs, "AUD9B.10b control (correcciones divergentes que SÍ alcanzan): A corrige a 300 g, B a 250 g, cada uno cocina 100 g: los 200 g caben en la corrección menor → las dos comidas quedan cubiertas ($0), el lote sigue por revisar (no se usa como stock) y nada queda en disputa",
      async ()=>{ const r = await DOS(300, 250); act.b10 = r;
        return {ok: okPasos(r) && [r.A, r.B].every(x=>igual(x, 0) && conVers(x) && !/en disputa/i.test(x.fila)), det: r}; });
    /* auditoría 10 (R21-AUD-06, regla del mandato): confirmar el saldo de HOY fija el stock pero NO confirma los consumos de antes. Antes
       este caso esperaba $0 (los 200 g acreditados). Esperado nuevo, a mano: con bases 100 y 120 y 20 g confirmados, lo cocinado puede
       acreditar como máximo min(100, 120) − 20 = 80 g; 120 g quedan en disputa; el plan pide 200 g: 200 − 80 − 20 (stock) = 100 g →
       1 envase ($500). Cambio documentado en auditoria_10/CAMBIOS_PRUEBAS_HISTORICAS.md (más estricto). */
    await paso(cs, "AUD9B.10c control (resolución de la persona): tras 10a, la persona revisa en el formulario y CONFIRMA que quedan 20 g → el saldo queda confirmado en los dos equipos (no por revisar la cantidad, stock 20 g) pero lo cocinado solo acredita 80 g (120 g en disputa): falta 1 envase ($500); una copia ANTIGUA de la versión de B que llega después no reabre la cantidad",
      async ()=>{ const r = await DOS(100, 120, async (D, bViejo)=>{ const f = await D.A.pag.evaluate(()=>__forma9({cant:20, confirma:true})); await h.ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 2);
          const A = await D.A.pag.evaluate(()=>__v9()), B = await D.B.pag.evaluate(()=>__v9());
          // llega tarde la copia ANTIGUA de B (la de antes de la primera sincronización): se une con la regla real
          const vieja = await D.A.pag.evaluate(bv=>{ const u = uneVersiones("despensa", "l:qa9b-L", __lote9(), bv); S.despensa = [u]; guardar("despensa"); return __v9(); }, bViejo);
          return {f, A, B, vieja}; });
        act.c10 = r; const d = r.despues || {};
        return {ok: okPasos(r) && d.f && d.f.ok && [d.A, d.B, d.vieja].every(x=>x && igual(x, 500) && !x.lote.revisar && x.stock.length===1 && x.stock[0]===20 && x.lote.planUsos.length===2 && /en disputa: 120 g/.test(x.fila) && !/no se usa como disponible/.test(x.fila)), det: r}; });
    /* 10f: la cantidad vigente del lote en disputa depende de qué copia ganó (sello de Lamport + desempate por equipo), así que en 10c
       la persona a veces CAMBIA el número (0 → 20) y la casilla no hace falta. Aquí se confirma SIN cambiar la cifra que muestra el
       formulario: solo la casilla puede resolver la disputa (detecta un mutante que apaga la casilla). Esperado: lo confirmado. */
    // auditoría 10 (R21-AUD-06): como 10c, el saldo confirmado (q) no acredita lo de antes: crédito min(100,120) − q; con q = 20 → 80 g y
    // falta 200 − 80 − 20 = 100 g; con q = 0 → 100 g y falta 100 g. En los dos casos 1 envase ($500). Antes esperaba $0.
    await paso(cs, "AUD9B.10f (AUD9-N2) tras 10a, la persona abre el formulario y confirma con la casilla la cifra que YA muestra (sin escribir otra): la cantidad queda confirmada en los dos equipos (no por revisar, sin versiones, stock = lo confirmado) y lo cocinado no se acredita entero: $500 pendiente",
      async ()=>{ const r = await DOS(100, 120, async D => { const vis = await D.A.pag.evaluate(async ()=>{ TAB = "despensa"; SUBVISTA = null; render();
            document.querySelector('[data-edita-desp="qa9b-L"]').click(); await new Promise(r=>setTimeout(r, 60)); const v = document.querySelector("#de-cant").value; cierraModal(); return v; });
          const f = await D.A.pag.evaluate(()=>__forma9({confirma:true})); await h.ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 2);
          return {vis, f, A: await D.A.pag.evaluate(()=>__v9()), B: await D.B.pag.evaluate(()=>__v9())}; });
        act.f10 = r; const d = r.despues || {}, q = Number(d.vis);
        return {ok: okPasos(r) && d.f && d.f.ok && /^\d+$/.test(d.vis||"") && [d.A, d.B].every(x=>x && igual(x, 500) && !x.lote.revisar && !x.lote.versiones && (q > 0 ? x.stock.length===1 && x.stock[0]===q : x.stock.length===0)), det: r}; });
    await paso(cs, "AUD9B.10e control: tras 10a, guardar el formulario solo para cambiar el LUGAR (sin confirmar la cantidad) NO resuelve la disputa: sigue por revisar y con $500 pendiente en los dos equipos",
      async ()=>{ const r = await DOS(100, 120, async D=>{ const f = await D.A.pag.evaluate(()=>__forma9({lugar:"refri"})); await h.ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 2);
          return {f, A: await D.A.pag.evaluate(()=>__v9()), B: await D.B.pag.evaluate(()=>__v9())}; });
        act.e10 = r; const d = r.despues || {};
        return {ok: okPasos(r) && d.f && d.f.ok && [d.A, d.B].every(x=>x && igual(x, 500) && conVers(x) && x.lote.lugar==="refri"), det: r}; });
    await paso(cs, "AUD9B.10d (R20-AUD-10, unión directa en los dos órdenes) la MISMA regla de uneVersiones con las dos versiones de 10a: en cualquier orden, dos eventos, por revisar, 100 g en disputa ($500 pendiente)",
      async ()=>{ const r = await ev(()=>{ __b9(); const L0 = JSON.parse(JSON.stringify(__lote9()));
          const ver = (g, rec) => { S.despensa = [JSON.parse(JSON.stringify(L0))]; const d = __lote9(), it = JSON.parse(JSON.stringify(d)); const x = Object.assign({}, it, {cantidad: g});
            corrigeCantidadLote(it, x); S.despensa = [x]; guardar("despensa"); __cocina9(rec); return JSON.parse(JSON.stringify(__lote9())); };
          const A = ver(100, "qa9b-r"), B = ver(120, "qa9b-r3"), out = {};
          for(const [k, u] of [["AB", uneVersiones("despensa", "l:qa9b-L", A, B)], ["BA", uneVersiones("despensa", "l:qa9b-L", B, A)]]){ S.despensa = [u]; guardar("despensa"); out[k] = __v9(); }
          return out; }); act.d10 = r;
        return {ok: ["AB","BA"].every(k=>r[k] && igual(r[k], 500) && conVers(r[k])), det: r}; });
    // ── R20-AUD-11 ──
    // A cocina el almuerzo con TODO el lote (100 g: queda agotado, con su evento); B, sin conexión y con la copia antigua SIN base
    // (100 g), solo cambia el lugar con el formulario; vuelve la conexión.
    const n11a = "AUD9B.11a (R20-AUD-11) lote antiguo SIN base (copia de B, 100 g, solo se cambió el lugar) unido por la sincronización con la versión CONSUMIDA de A (agotado, 1 evento para el almuerzo): en los dos equipos el evento se conserva, el lote NO vuelve como disponible (stock 0, agotado), el almuerzo sigue cubierto y la cena vuelve a pedir 1 envase ($500); el cambio de lugar de B se conserva";
    // auditoría 11 (R22-AUD-13): el mismo cuerpo se corre tres veces: con los id de equipo que sortea la app (la prueba original, sin
    // cambios) y con ids FIJOS en los dos órdenes (A antes que B y B antes que A), para que el desempate no decida si se detecta M43.
    for(const [suf, devs, k] of [["", null, "a11"], [" · ids fijos A<B", ["e0000000000000a01", "e0000000000000b02"], "a11ab"], [" · ids fijos B<A", ["e0000000000000b02", "e0000000000000a01"], "a11ba"]])
    await paso(cs, n11a + suf,
      async ()=>{ const D = await h.dosEquipos(nav, base, undefined, devs); try{ await prep(D.A.pag); await prep(D.B.pag);
          await D.A.pag.evaluate(()=>__b9({g:100})); await h.ronda([D.A.pag, D.B.pag], 2);
          D.B.red.estado = "caida"; const a = await D.A.pag.evaluate(()=>__cocina9("qa9b-r")); await h.ronda([D.A.pag], 2);
          const b = await D.B.pag.evaluate(()=>__forma9({lugar:"refri"})); D.B.red.estado = "ok"; await h.ronda([D.B.pag, D.A.pag, D.B.pag, D.A.pag], 2);
          const r = {a, b, A: await D.A.pag.evaluate(()=>__v9()), B: await D.B.pag.evaluate(()=>__v9()), devs}; act[k] = r;
          return {ok: a.ok && b.ok && /de tu plan/.test(a.aviso) && [r.A, r.B].every(x=>igual(x, 500) && x.lote.eventos===1 && x.lote.planUsos.length===1 && x.lote.agotado && !x.stock.some(g=>g > 0) && x.lote.lugar==="refri"), det: r}; }
        finally{ await cierra(D.A, D.B); } });
    /* 11e (AUD9-N3, determinista): en 11a gana una copia u otra según el sello de Lamport y el desempate por equipo, así que la
       pérdida del lugar solo se veía a veces. Aquí CADA equipo cambia un dato descriptivo distinto del mismo lote (A el lugar, B el
       vencimiento) sin conexión: gane quien gane, sin la unión a tres vías uno de los dos cambios se pierde. */
    await paso(cs, "AUD9B.11e (AUD9-N3) sin conexión, A cambia el LUGAR del lote (refri) y B su VENCIMIENTO (2027-02-01) con el formulario: al sincronizar los DOS cambios quedan en los dos equipos (ninguno se pierde en silencio) y el inventario no cambia (500 g, sin eventos)",
      async ()=>{ const D = await h.dosEquipos(nav, base); try{ await prep(D.A.pag); await prep(D.B.pag);
          await D.A.pag.evaluate(()=>__b9()); await h.ronda([D.A.pag, D.B.pag], 2);
          D.A.red.estado = "caida"; D.B.red.estado = "caida";
          const a = await D.A.pag.evaluate(()=>__forma9({lugar:"refri"})), b = await D.B.pag.evaluate(()=>__forma9({vence:"2027-02-01"}));
          D.A.red.estado = "ok"; D.B.red.estado = "ok"; await h.ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 2);
          const r = {a, b, A: await D.A.pag.evaluate(()=>__v9()), B: await D.B.pag.evaluate(()=>__v9())}; act.e11 = r;
          return {ok: a.ok && b.ok && [r.A, r.B].every(x=>x.lote.lugar==="refri" && x.lote.vence==="2027-02-01" && x.lote.cant===500 && x.lote.eventos===0 && !x.lote.revisar), det: r}; }
        finally{ await cierra(D.A, D.B); } });
    await paso(cs, "AUD9B.11b (R20-AUD-11, unión directa en los dos órdenes) uneVersiones con la copia SIN base y la consumida, en cualquier orden: el evento y el vínculo con el plan se conservan, el lote sigue agotado (no vuelve) y ninguna de las dos copias de entrada se modifica",
      async ()=>{ const r = await ev(()=>{ __b9({g:100}); const viejo = Object.assign(JSON.parse(JSON.stringify(__lote9())), {lugar:"refri"}); __cocina9("qa9b-r"); const usado = JSON.parse(JSON.stringify(__lote9()));
          const v0 = JSON.stringify(viejo), u0 = JSON.stringify(usado), out = {};
          for(const [k, u] of [["viejo+usado", uneVersiones("despensa", "l:qa9b-L", viejo, usado)], ["usado+viejo", uneVersiones("despensa", "l:qa9b-L", usado, viejo)]]){
            const d = u || {}; out[k] = {ok: !!u, eventos: __ev9(d).length, planUsos: Object.keys(d.planUsos||{}).length, agotado: !!d.agotado, cant: d.cantidad}; }
          return {out, intactos: JSON.stringify(viejo)===v0 && JSON.stringify(usado)===u0}; }); act.b11 = r;
        return {ok: r.intactos && Object.values(r.out).every(x=>x.ok && x.eventos===1 && x.planUsos===1 && x.agotado && !(x.cant > 0)), det: r}; });
    await paso(cs, "AUD9B.11c control (importar un respaldo con la copia antigua SIN base): el lote consumido de este equipo conserva su evento y sigue agotado (ruta real de importación)",
      async ()=>{ await ev(()=>__b9({g:100})); const txt = await exporta(); const c = await ev(()=>__cocina9("qa9b-r")); await importa(txt);
        const r = Object.assign({cocina: c.aviso}, await ev(()=>{ const d = __lote9() || {}; return {eventos: __ev9(d).length, agotado: !!d.agotado, cant: d.cantidad, stock: lotesDe("qa9b-ar").map(x=>x.g), v: __v9()}; })); act.c11 = r;
        return {ok: c.ok && r.eventos===1 && r.agotado && !r.stock.some(g=>g > 0) && igual(r.v, 500), det: r}; });
    await paso(cs, "AUD9B.11d control (dos pestañas: una con la copia antigua cambia el lugar, otra cocina): la unión de tres vías conserva el evento, el agotado y el lugar",
      async ()=>{ const r = await ev(()=>{ __b9({g:100}); const base = JSON.parse(JSON.stringify(S.despensa)); const mio = JSON.parse(JSON.stringify(base)); mio[0].lugar = "refri";
          __cocina9("qa9b-r"); const suyo = JSON.parse(JSON.stringify(S.despensa)); const u = uneTresVias("despensa", base, mio, suyo); const d = (u||[]).find(x=>x.id==="qa9b-L") || {};
          return {eventos: __ev9(d).length, agotado: !!d.agotado, lugar: d.lugar}; }); act.d11 = r;
        return {ok: r.eventos===1 && r.agotado && r.lugar==="refri", det: r}; });
    // ── R20-AUD-12 ──
    await paso(cs, "AUD9B.12a (R20-AUD-12) el almuerzo del plan pide 2 porciones (200 g) y la cena 1 (100 g); se cocina el almuerzo en DOS veces de 1 porción y después la cena: las dos cocciones parciales quedan en el almuerzo (avisos «almuerzo del lunes», cada una con su cocción y 1 porción), la tercera en la cena; nada queda pendiente ($0)",
      async ()=>{ const r = await ev(()=>{ __b9({g:300, plan: {"0|Almuerzo": {rec:"qa9b-r", porciones:2}, "0|Cena": {rec:"qa9b-r", porciones:1}}});
          const c1 = __cocina9("qa9b-r", 1), c2 = __cocina9("qa9b-r", 1), c3 = __cocina9("qa9b-r", 1); return {c1: c1.aviso, c2: c2.aviso, c3: c3.aviso, v: __v9()}; }); act.a12 = r;
        const u = r.v.lote.planUsos, al = u.filter(x=>x.ref==="0|Almuerzo"), ce = u.filter(x=>x.ref==="0|Cena");
        return {ok: /almuerzo del lunes/.test(r.c1) && /almuerzo del lunes/.test(r.c2) && /cena del lunes/.test(r.c3) && al.length===2 && ce.length===1
          && al.every(x=>x.por===1 && x.coc===1 && x.rec==="qa9b-r" && x.g===100) && igual(r.v, 0), det: r}; });
    await paso(cs, "AUD9B.12b control: una comida COMPLETA no recibe más: con el almuerzo de 1 porción ya cocinado entero, una segunda cocción va a la cena (no al almuerzo) y una tercera queda fuera del plan; pendiente $0",
      async ()=>{ const r = await ev(()=>{ __b9({g:300, plan: {"0|Almuerzo": {rec:"qa9b-r", porciones:1}, "0|Cena": {rec:"qa9b-r", porciones:1}}});
          const c1 = __cocina9("qa9b-r", 1), c2 = __cocina9("qa9b-r", 1), c3 = __cocina9("qa9b-r", 1); return {c1: c1.aviso, c2: c2.aviso, c3: c3.aviso, v: __v9()}; }); act.b12 = r;
        return {ok: /almuerzo del lunes/.test(r.c1) && /cena del lunes/.test(r.c2) && /fuera de tu plan/.test(r.c3) && igual(r.v, 0), det: r}; });
    await paso(cs, "AUD9B.12c (R20-AUD-12, dos equipos) cada equipo, sin conexión, cocina 1 de las 2 porciones del almuerzo: al sincronizar el almuerzo queda completo con las DOS cocciones (dos vínculos, 1 porción cada uno), pendiente $0 en los dos equipos",
      async ()=>{ const D = await h.dosEquipos(nav, base); try{ await prep(D.A.pag); await prep(D.B.pag);
          await D.A.pag.evaluate(()=>__b9({g:300, plan: {"0|Almuerzo": {rec:"qa9b-r", porciones:2}}})); await h.ronda([D.A.pag, D.B.pag], 2);
          D.A.red.estado = "caida"; D.B.red.estado = "caida";
          const a = await D.A.pag.evaluate(()=>__cocina9("qa9b-r", 1)), b = await D.B.pag.evaluate(()=>__cocina9("qa9b-r", 1));
          D.A.red.estado = "ok"; D.B.red.estado = "ok"; await h.ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 2);
          const r = {a: a.aviso, b: b.aviso, A: await D.A.pag.evaluate(()=>__v9()), B: await D.B.pag.evaluate(()=>__v9())}; act.c12 = r;
          return {ok: /almuerzo del lunes/.test(r.a) && /almuerzo del lunes/.test(r.b) && [r.A, r.B].every(x=>igual(x, 0) && x.lote.planUsos.filter(u=>u.ref==="0|Almuerzo" && u.por===1).length===2), det: r}; }
        finally{ await cierra(D.A, D.B); } });
    // ── R20-AUD-13 ── (esperados a mano: 100 g con precio = $500; lo sin precio no es $0; lo gratis marcado SÍ es $0)
    const sinCero = t => !/·\s*\$0\b/.test(t);
    await paso(cs, "AUD9B.13a (R20-AUD-13) vista Semana: el lunes tiene una comida con un ingrediente SIN precio ($500 conocidos + quínoa sin precio) y otra de $500: la tarjeta del día dice «≥ $1.000», no «$1.000» como si fuera exacto",
      async ()=>{ const r = await ev(()=>{ __c9(); return {dia: __dia9()}; }); act.a13 = r;
        return {ok: !!r.dia && /≥\s*\$1\.000/.test(r.dia), det: r}; });
    await paso(cs, "AUD9B.13b (R20-AUD-13) vista Quincena: cada semana y la quincena dicen «≥» (el subtotal no se presenta como total)",
      async ()=>{ const r = await ev(()=>{ __c9({vista:"quincena"}); const t = __txt9("semana"); return {t: (t.match(/Quincena:[^·]{0,40}/)||[""])[0], sem: (t.match(/Semana del [^$≥]*[≥$][^ ]* ?\$?[0-9.]*/g)||[]).slice(0, 2)}; }); act.b13 = r;
        return {ok: /Quincena:\s*≥\s*\$2\.000/.test(r.t) && r.sem.length===2 && r.sem.every(x=>/≥/.test(x)), det: r}; });
    await paso(cs, "AUD9B.13c (R20-AUD-13) diario: anoto 100 g de un alimento SIN precio con el modal real: ni el modal, ni la comida, ni «Costo del día», ni «Gastado hoy» dicen $0; no se muestra «te quedan $10.000» (no se sabe cuánto se gastó)",
      async ()=>{ const r = await ev(async ()=>{ __c9({plan:{}}); return __come9([["qa9c-s", 100]]); }); act.c13 = r;
        return {ok: /precio desconocido/i.test(r.modal) && sinCero(r.modal) && /Costo del día:\s*precio desconocido/i.test(r.hoy) && /Gastado hoy en comida\s*precio desconocido/i.test(r.hoy) && !/te quedan \$/i.test(r.hoy) && !/Gastado hoy en comida\s*\$0/.test(r.hoy), det: r}; });
    await paso(cs, "AUD9B.13d (R20-AUD-13) diario: 100 g con precio ($500) + 100 g SIN precio: «Costo del día: ≥ $500» y «Gastado hoy ≥ $500»; no «te quedan $9.500»",
      async ()=>{ const r = await ev(async ()=>{ __c9({plan:{}}); return __come9([["qa9c-p", 100], ["qa9c-s", 100]]); }); act.d13 = r;
        return {ok: /Costo del día:\s*≥\s*\$500\b/.test(r.hoy) && /Gastado hoy en comida\s*≥\s*\$500\b/.test(r.hoy) && !/te quedan \$9\.500/.test(r.hoy) && /≥\s*\$500/.test(r.modal), det: r}; });
    await paso(cs, "AUD9B.13e control: 100 g con precio ($500) + 100 g GRATIS (marcado): el gratis es $0 conocido → «Costo del día: $500» exacto, «Gastado hoy $500» y «te quedan $9.500»",
      async ()=>{ const r = await ev(async ()=>{ __c9({plan:{}}); return __come9([["qa9c-p", 100], ["qa9c-g", 100]]); }); act.e13 = r;
        return {ok: /Costo del día:\s*\$500\b/.test(r.hoy) && /Gastado hoy en comida\s*\$500\b/.test(r.hoy) && /te quedan \$9\.500/.test(r.hoy) && !/precio desconocido/i.test(r.hoy), det: r}; });
    await paso(cs, "AUD9B.13f (R20-AUD-13) Estadísticas y Presupuesto con el plan de 13a: «Semana completa» y «Costo del plan» dicen «≥ $1.000», no «$1.000»",
      async ()=>{ const r = await ev(()=>{ __c9(); const e = __txt9("estadisticas"), p = __txt9("presupuesto");
          return {est: (e.match(/Semana completa \(todo el hogar\)[^A-Za-zÁ-ú]{0,20}/)||[""])[0], pres: (p.match(/Costo del plan[^A-Za-zÁ-ú]{0,20}/)||[""])[0]}; }); act.f13 = r;
        return {ok: /≥\s*\$1\.000/.test(r.est) && /≥\s*\$1\.000/.test(r.pres), det: r}; });
    await paso(cs, "AUD9B.13g control: un plan con TODOS los precios conocidos (lentejas $500 + zapallo gratis) se muestra exacto en el día, Estadísticas y Presupuesto ($500, sin «≥»)",
      async ()=>{ const r = await ev(()=>{ __c9({plan: {"0|Almuerzo": {rec:"qa9c-ok", porciones:1}, "0|Cena": {rec:"qa9c-free", porciones:1}}}); const d = __dia9(), e = __txt9("estadisticas"), p = __txt9("presupuesto");
          return {dia: d, est: (e.match(/Semana completa \(todo el hogar\)[^A-Za-zÁ-ú]{0,20}/)||[""])[0], pres: (p.match(/Costo del plan[^A-Za-zÁ-ú]{0,20}/)||[""])[0]}; }); act.g13 = r;
        return {ok: !!r.dia && /\$500\b/.test(r.dia) && !/≥/.test(r.dia) && /\$500\b/.test(r.est) && !/≥/.test(r.est) && /\$500\b/.test(r.pres) && !/≥/.test(r.pres), det: r}; });
    // ── R20-AUD-14 ── (esperados escritos a mano: 30.000 + 8.000 + 5.000 = 43.000; 43.000 − 40.000 = 3.000; con máximo $0 el exceso es 43.000;
    //    con el producto gratis la compra es $0: 30.000 + 8.000 = 38.000 y quedan 2.000)
    const F = async o => ev(o=>{ __f9(o); return __lee9f(5000); }, o);
    const fin3 = (r, est, tot, exc) => ["semana","compras","presupuesto"].every(k=>r[k].estado===est && r[k].total===tot && (r[k].exceso||0)===exc);
    const alts = (r, tot, exc) => ["menuBarato","menuTienda"].every(k=>r[k].total===tot && (r[k].exceso||0)===exc && r[k].estado!=="apto");
    const sinQuedan = r => !!r.diario && !/te quedan \$/.test(r.diario);
    await paso(cs, "AUD9B.14a (R20-AUD-14) caso obligatorio: máximo $40.000, pagado $30.000, compromiso $8.000 y $5.000 por comprar (o una alternativa de $5.000) → $43.000 y exceso $3.000 en Semana, Compras, Presupuesto, resumen y alternativas; Inicio NO dice «$5.000 de $40.000» como si sobrara (dice $43.000 y que supera) y el diario no dice «te quedan $»",
      async ()=>{ const r = await F({presupuesto:40000, pagado:30000, comp:8000, envase:5000}); act.a14 = r;
        return {ok: fin3(r, "excede", 43000, 3000) && r.resumen.exceso===3000 && alts(r, 43000, 3000) && /\$43\.000/.test(r.inicio||"") && /supera/.test(r.inicio||"") && sinQuedan(r), det: r}; });
    await paso(cs, "AUD9B.14b (R20-AUD-14) presupuesto $0 (un máximo real): todo excede en $43.000 en todas las rutas; Inicio dice $43.000 y que supera; el diario no dice «te quedan $»",
      async ()=>{ const r = await F({presupuesto:0, pagado:30000, comp:8000, envase:5000}); act.b14 = r;
        return {ok: fin3(r, "excede", 43000, 43000) && r.resumen.exceso===43000 && alts(r, 43000, 43000) && /\$43\.000/.test(r.inicio||"") && /supera/.test(r.inicio||"") && sinQuedan(r), det: r}; });
    await paso(cs, "AUD9B.14c (R20-AUD-14) «sin límite» con un presupuesto antiguo de $40.000 guardado: ninguna ruta usa ese $40.000 como máximo (subtítulo de Mi semana, Estadísticas, tope diario del diario) y Presupuesto no muestra un «presupuesto operativo $0»; las alternativas suman $43.000 sin exceso",
      async ()=>{ const r = await F({presupuesto:40000, sinLimite:true, pagado:30000, comp:8000, envase:5000}); act.c14 = r;
        const sin40 = t => !/\$40\.000/.test(t || "");
        return {ok: sin40(r.semana.sub) && sin40(r.estad) && !!r.diario && !/al día/.test(r.diario) && !/te quedan \$/.test(r.diario) && !/operativo \(sin la reserva\) \$0/.test(r.presupuesto.txt) && alts(r, 43000, 0) && /sin límite/i.test(r.inicio||""), det: r}; });
    await paso(cs, "AUD9B.14d (R20-AUD-14) el producto del plan SIN precio: Semana, Compras y Presupuesto quedan «incompleta» (nunca «dentro»); Inicio y el resumen no dicen «≥ $0» ni «$0» como si la compra fuera gratis; el diario no dice «te quedan $5.714» (la semana tiene como mucho $2.000)",
      async ()=>{ const r = await F({presupuesto:40000, pagado:30000, comp:8000, envase:5000, sinPrecio:true}); act.d14 = r;
        return {ok: ["semana","compras","presupuesto"].every(k=>r[k].estado==="incompleta") && !/≥ \$0\b/.test(r.inicio||"") && /precio desconocido/.test(r.inicio||"") && !/\$0\b/.test(r.resumen.semana) && /precio desconocido/.test(r.resumen.semana) && !!r.diario && !/te quedan \$5\.714/.test(r.diario), det: r}; });
    await paso(cs, "AUD9B.14e control: el producto del plan marcado GRATIS ($0 conocido): $38.000 dentro del máximo en todas las rutas, Inicio dice «$0» (no «precio desconocido») y $38.000 de $40.000; el diario dice lo que de verdad queda en la semana ($2.000), no $5.714",
      async ()=>{ const r = await F({presupuesto:40000, pagado:30000, comp:8000, envase:5000, gratis:true}); act.e14 = r;
        return {ok: fin3(r, "dentro", 38000, 0) && /Compra de la semana \$0\b/.test(r.inicio||"") && /\$38\.000/.test(r.inicio||"") && !/precio desconocido/.test(r.inicio||"") && /te quedan \$2\.000/.test(r.diario||""), det: r}; });
    // con cantidades EN DISPUTA (10a): 30.000 pagado + 9.800 comprometido + 500 que vuelve a pedirse = 40.300 → exceso 300 (acreditar lo disputado daría 39.800 «dentro»)
    const LEE_D = async D => D.A.pag.evaluate(()=>{ S.prefs.presupuesto = 40000; S.prefs.sinLimite = false; S.prefs.presOrigen = null; delete S.prefs.reserva;
        registraGasto({fecha:hoyISO(), tienda:"QA", monto:30000, origen:"manual", ref:"pago|QA9F|D", historial:[]});
        __alim({id:"qa9f-q", nombre:"Queso QA9F", cat:"Lácteos", kcal:350, prot:25}); creaCompromiso("qa9f-q", 500, 9800, "marcado"); S.compras.marcados = (S.compras.marcados||[]).concat("qa9f-q");
        guardar("prefs","compras","alimentos"); COMPRA_MEMO = null; revalidaPlan("qa"); return __lee9f(500); });
    await paso(cs, "AUD9B.14f (R20-AUD-14) cantidades EN DISPUTA (dos correcciones divergentes, como 10a) con máximo $40.000, pagado $30.000 y compromiso $9.800: lo disputado no cubre el plan → $40.300 y exceso $300 en todas las rutas (nunca «dentro»); Inicio dice que supera; el diario no dice «te quedan $»",
      async ()=>{ const r = await DOS(100, 120, D=>LEE_D(D)); act.f14 = r.despues;
        const x = r.despues || {}; return {ok: okPasos(r) && !!x.semana && fin3(x, "excede", 40300, 300) && /supera/.test(x.inicio||"") && sinQuedan(x), det: x}; });
    await paso(cs, "AUD9B.14g control (correcciones divergentes que SÍ alcanzan, como 10b): nada queda en disputa → $39.800 dentro del máximo en todas las rutas",
      async ()=>{ const r = await DOS(300, 250, D=>LEE_D(D)); act.g14 = r.despues;
        const x = r.despues || {}; return {ok: okPasos(r) && !!x.semana && fin3(x, "dentro", 39800, 0), det: x}; });
    await paso(cs, "AUD9B sin errores de JavaScript en la página", async ()=>({ok: errores.length===0, det: errores.slice(0, 5)}));
    } finally{ await cierra(E); }
    return {checks: cs, actual: act};
  }};
};
