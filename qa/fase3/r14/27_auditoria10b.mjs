// AUDITORÍA 10 · BLOQUE B (inventario, trazabilidad y consumo: R21-AUD-06 y 07). Datos SINTÉTICOS.
// Lo esperado sale de la REGLA del propietario y se escribió a mano antes de ejecutar (no se calcula con el código probado):
//  · un gramo se acredita al plan solo si la evidencia lo justifica: con bases candidatas distintas (A dice que el lote tenía 100 g,
//    B que 150 g) lo cocinado puede acreditar como máximo la MENOR base (o la elegida por la persona) menos lo que se confirmó que
//    queda; confirmar el stock de HOY fija el saldo pero no confirma los consumos de antes;
//  · la unión de versiones es un conjunto: las 3 versiones y los 3 eventos de tres equipos se conservan en cualquier orden o
//    agrupación; reenviar lo mismo no cambia nada;
//  · lo cocinado cubre una comida del plan solo con su MISMA identidad (fecha, comida, receta, versión de la receta y de la comida);
//    una cocción parcial no deja la comida cocinada; un vínculo sin su evento o un uso sin versión (dato antiguo) no cubre.
// Envases sintéticos en Jumbo: arroz 100 g = $500, pollo 100 g = $1.000 (los montos esperados son envases enteros × precio).
// Reloj fijo del arnés: lunes 2027-01-04. Rutas reales: formulario de la despensa (#de-cant, #de-confirma-cant, selector de base,
// #de-guarda), botón «Descontar de la despensa» (#descuenta-desp), sincronización de dos y tres equipos con el servidor del
// repositorio, recarga y respaldo (exportar/importar). Cada caso adverso tiene su control positivo.
export default h => {
  const {abre, paso, espera, cierra} = h;
  const PREP = String.raw`
  window.__L = "qa21-L"; window.__AR = "qa21-ar"; window.__PO = "qa21-po";
  window.__b10 = (o) => { o = o || {}; __adulto(); S.prefs.franjas = o.franjas || ["Almuerzo","Cena"]; S.prefs.alergias = []; S.prefs.disgustos = []; S.prefs.miembros = o.miembros || [];
    if(typeof sincronizaHogar==="function") sincronizaHogar();
    S.prefs.presupuesto = 80000; S.prefs.sinLimite = false; S.prefs.gastos = []; S.prefs.gastosBorrados = []; S.prefs.bienvenida = {hecho:true}; S.compras = {marcados:[], quitados:[], compromisos:[]};
    S.alimentos = S.alimentos.filter(x=>x.id!==__AR && x.id!==__PO).concat({id:__AR, nombre:"Arroz QA21", cat:"Cereales", kcal:360, prot:7, carb:78, gras:1}, {id:__PO, nombre:"Pollo QA21", cat:"Carnes", kcal:120, prot:22, carb:0, gras:3});
    S.precios = S.precios.filter(p=>p.alim!==__AR && p.alim!==__PO).concat({id:"qa21-p0", alim:__AR, tienda:"Jumbo", tipo:"pag", precio:500, cant:0.1, unidad:"kg", fecha:hoyISO()},
      {id:"qa21-p1", alim:__PO, tienda:"Jumbo", tipo:"pag", precio:1000, cant:0.1, unidad:"kg", fecha:hoyISO()});
    const fr = S.prefs.franjas, rc = (id, nom, ing) => ({id, nombre:nom, porciones:1, ing, pasos:["Cocer."], franja: fr});
    S.recetas = S.recetas.filter(r=>!/^qa21-r/.test(r.id)).concat(rc("qa21-rA","Arroz QA21 A",[{alim:__AR, g:100}]), rc("qa21-rB","Arroz QA21 B",[{alim:__AR, g:100}]), rc("qa21-rC","Arroz QA21 C",[{alim:__AR, g:100}]),
      rc("qa21-rX","Arroz QA21 fuera del plan",[{alim:__AR, g:100}]), rc("qa21-r1","Arroz QA21 R1",[{alim:__AR, g:100}]), rc("qa21-r2","Arroz con pollo QA21",[{alim:__AR, g:100}, {alim:__PO, g:100}]));
    S.plan = o.plan || {"0|Almuerzo": {rec:"qa21-rA", porciones:1}, "0|Cena": {rec:"qa21-rB", porciones:1}};
    S.despensa = (o.lotes || [[__L, __AR, o.g==null ? 500 : o.g]]).map(([id, al, g])=>({id, nombre:"Lote " + id, alim: al, cantidad: g, unidad:"g", fecha:hoyISO(), compra:hoyISO(), verificado:true, lugar:"despensa"}));
    guardar("perfil","prefs","alimentos","precios","recetas","plan","compras","despensa"); COMPRA_MEMO = null; SUBVISTA = null; TAB = "despensa"; RECETA_ABIERTA = null; render(); };
  window.__lote10 = (id) => (S.despensa||[]).find(d=>d.id===(id || __L));
  window.__cocina10 = rec => { const a0 = window.avisa, av = []; window.avisa = m=>av.push(String(m)); try{ TAB = "recetas"; SUBVISTA = null; RECETA_ABIERTA = rec; PORCIONES_VISTA = null; render();
      const b = document.querySelector("#descuenta-desp"); if(!b) return {ok:false, aviso:"sin botón"}; b.click(); return {ok:true, aviso: av.join(" ")}; } finally{ window.avisa = a0; RECETA_ABIERTA = null; TAB = "despensa"; render(); } };
  // el formulario REAL de la despensa: cantidad, casilla «confirmo», selector «¿con cuánto empezó?», reserva
  window.__forma10 = async (o) => { const av = []; const a0 = window.avisa; window.avisa = m => av.push(String(m)); try{
      TAB = "despensa"; SUBVISTA = null; render(); const it = document.querySelector('[data-edita-desp="' + (o.id || __L) + '"]'); if(!it) return {ok:false, motivo:"sin fila"};
      it.click(); await new Promise(r=>setTimeout(r, 60)); const c = document.querySelector("#de-cant"); if(!c) return {ok:false, motivo:"sin formulario"};
      if(o.cant!=null) c.value = String(o.cant);
      if(o.confirma){ const k = document.querySelector("#de-confirma-cant"); if(!k) return {ok:false, motivo:"sin casilla para confirmar"}; k.checked = true; }
      if(o.base!=null){ const s = document.querySelector("[data-disputa]"); if(!s) return {ok:false, motivo:"sin selector de base"}; if(![...s.options].some(x=>x.value===String(o.base))) return {ok:false, motivo:"sin la opción " + o.base, opciones: [...s.options].map(x=>x.value)}; s.value = String(o.base); }
      if(o.reserva!=null){ const r = document.querySelector("#de-reserva"); if(!r) return {ok:false, motivo:"sin reserva"}; r.value = String(o.reserva); }
      document.querySelector("#de-guarda").click(); await new Promise(r=>setTimeout(r, 60)); return {ok:true, aviso: av.join(" ")}; } finally{ window.avisa = a0; } };
  window.__corrige10 = g => { const d = __lote10(), it = JSON.parse(JSON.stringify(d)), x = Object.assign({}, it, {cantidad: g}); corrigeCantidadLote(it, x); S.despensa = S.despensa.filter(z=>z.id!==__L).concat(x); guardar("despensa"); };
  window.__fija10 = L => { S.despensa = S.despensa.filter(z=>z.id!==__L).concat(JSON.parse(JSON.stringify(L))); guardar("despensa"); };
  window.__une10 = (a, b) => uneVersiones("despensa", "l:" + __L, JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)));
  // una versión: desde la copia L0, corrige (si g) y cocina la receta rec
  window.__version10 = (L0, g, rec) => { __fija10(L0); if(g!=null) __corrige10(g); const c = __cocina10(rec); return {L: JSON.parse(JSON.stringify(__lote10())), aviso: c.aviso, ok: c.ok}; };
  window.__ev10 = d => [...new Set([...Object.keys(d.consumos||{}), ...(d.versionesCantidad||[]).flatMap(v=>Object.keys(v.consumos||{}))])].sort();
  // lo que ven la lista, la cotización y las finanzas, y el lote (separado: saldo, versiones, eventos, crédito, disputa)
  window.__v10 = () => { COMPRA_MEMO = null; if(typeof ASIG_MEMO!=="undefined") ASIG_MEMO = null; SUBVISTA = null; TAB = "compras"; RECETA_ABIERTA = null; render(); const l = LISTA_ULT || {};
    const cot = cotizaPlan(S.plan), f = finanzasSemana(compraEstimadaSemana()), d = __lote10() || {};
    const usos = (S.despensa||[]).filter(x=>x.alim===__AR).flatMap(x=>usosPlanLote(x)), credito = Math.round(usos.reduce((a, u)=>a + u.g, 0)), disputa = Math.round(usos.reduce((a, u)=>a + u.disputa, 0));
    TAB = "despensa"; render(); const fila = document.querySelector('[data-edita-desp="' + __L + '"]');
    return {pendiente: l.pendiente==null ? null : Math.round(l.pendiente), cotiza: cot.desembolso, finPendiente: f && f.pendiente!=null ? Math.round(f.pendiente) : null, credito, disputa,
      versiones: (d.versionesCantidad||[]).filter(v=>v && v.ep).length, eps: (d.versionesCantidad||[]).filter(v=>v && v.ep).map(v=>v.ep).sort().join(","), eventos: __ev10(d).length, evs: __ev10(d).join(","),
      revisar: !!d.revisarCantidad, cant: d.cantidad==null ? null : d.cantidad, registros: ((d.base && d.base.hist) || []).length,
      stock: lotesDe(__AR).map(x=>x.g), apartado: Math.round(n(d.reservadoG) || 0), fila: fila ? fila.innerText.replace(/\s+/g, " ").slice(0, 500) : null}; };
  window.__monto10 = () => { COMPRA_MEMO = null; if(typeof ASIG_MEMO!=="undefined") ASIG_MEMO = null; SUBVISTA = null; TAB = "compras"; RECETA_ABIERTA = null; render(); const l = LISTA_ULT || {};
    return {pendiente: l.pendiente==null ? null : Math.round(l.pendiente), cotiza: cotizaPlan(S.plan).desembolso, eventos: (S.despensa||[]).reduce((a, x)=>a + Object.keys(x.consumos||{}).length, 0)}; };
  `;
  const prep = p => p.evaluate(P=>(0,eval)(P), PREP);
  // los tres montos (lista, cotización y finanzas) iguales al esperado
  const igual = (r, v) => !!r && r.pendiente===v && r.cotiza===v && r.finPendiente===v;
  const monto = (r, v) => !!r && r.pendiente===v && r.cotiza===v;
  return {
  async "AUD10B-R14"(nav, base){
    const cs = [];
    const E = await abre(nav, base); const {pag} = E; await prep(pag);
    const ev = (fn, arg) => pag.evaluate(fn, arg);
    const corre = fn => pag.evaluate(async f=>await (0,eval)("(" + f + ")")(), String(fn));
    const caso = async (nombre, fn, f) => paso(cs, nombre, async ()=>{ const r = await corre(fn); return {ok: !!f(r), det: r}; });
    const exporta = async () => { await ev(()=>{ SUBVISTA = null; ir("perfil"); render(); }); await ev(()=>document.querySelector("#exportar").click());
      await pag.waitForFunction(()=>[...document.querySelectorAll("textarea")].some(t=>/"datos"/.test(t.value)), null, {timeout: 5000});
      const t = await ev(()=>[...document.querySelectorAll("textarea")].find(t=>/"datos"/.test(t.value)).value); await ev(()=>{ if(typeof cierraModal==="function") cierraModal(); }); return t; };
    const importa = async texto => { await ev(()=>{ SUBVISTA = null; ir("perfil"); render(); });
      await pag.setInputFiles("#archivo-import", {name:"respaldo_qa21.json", mimeType:"application/json", buffer: Buffer.from(texto)});
      await pag.waitForSelector("#cf-si", {timeout: 10000}); await pag.click("#cf-si"); await espera(900); await ev(()=>{ COMPRA_MEMO = null; }); };
    try{
    // ── R21-AUD-06 ──
    // A100 + B150 (cada uno cocina 100 g para otra comida). Esperado: crédito 100, disputa 100, falta 1 envase ($500). Tras confirmar
    // con el formulario que quedan 0 g: saldo 0, pero el crédito sigue en 100 (min(100,150) − 0) y sigue faltando $500.
    await caso("AUD10.B6a (R21-AUD-06) A corrige a 100 g y cocina el almuerzo; B corrige a 150 g y cocina la cena; unidos: 100 g acreditados, 100 g en disputa, $500 pendientes. CONFIRMAR con el formulario que quedan 0 g fija el saldo en 0 pero NO acredita los 200 g: sigue 100/100 y $500, y la despensa sigue mostrando la disputa",
      `async ()=>{ __b10(); const L0 = JSON.parse(JSON.stringify(__lote10())); const A = __version10(L0, 100, "qa21-rA"), B = __version10(L0, 150, "qa21-rB");
        __fija10(__une10(A.L, B.L)); const antes = __v10(); const f = await __forma10({cant:0, confirma:true}); const despues = __v10();
        return {avisos: [A.aviso, B.aviso], antes, f, despues}; }`,
      r=>r.avisos.every(a=>/de tu plan/.test(a)) && igual(r.antes, 500) && r.antes.credito===100 && r.antes.disputa===100 && r.antes.versiones===2 && r.antes.eventos===2 && r.antes.revisar
        && r.f.ok && igual(r.despues, 500) && r.despues.credito===100 && r.despues.disputa===100 && r.despues.cant===0 && !r.despues.revisar && r.despues.registros===1
        && /en disputa: 100 g/.test(r.despues.fila || "") && /con cuánto empezó/.test(r.despues.fila || ""));
    // tres equipos A100 / B150 / C150' (C llegó a 150 por otro camino: 500 → 140 → 150, otra huella). Esperado en las 6 permutaciones y
    // las 2 agrupaciones: 3 versiones, 3 eventos, crédito 100 (la menor base), 2 comidas sin cubrir = 2 envases = $1.000, el MISMO lote.
    await caso("AUD10.B6b (R21-AUD-06) tres equipos A100/B150/C150' que cocinan tres comidas distintas: en las 6 permutaciones y en (A+B)+C y A+(B+C) quedan las 3 versiones y los 3 eventos, se acreditan 100 g, faltan $1.000 y el inventario es idéntico",
      `()=>{ const P3 = {"0|Desayuno": {rec:"qa21-rC", porciones:1}, "0|Almuerzo": {rec:"qa21-rA", porciones:1}, "0|Cena": {rec:"qa21-rB", porciones:1}};
        __b10({franjas:["Desayuno","Almuerzo","Cena"], plan:P3}); const L0 = JSON.parse(JSON.stringify(__lote10()));
        const A = __version10(L0, 100, "qa21-rA"), B = __version10(L0, 150, "qa21-rB"); __fija10(L0); __corrige10(140); const C = __version10(JSON.parse(JSON.stringify(__lote10())), 150, "qa21-rC");
        const V = {A: A.L, B: B.L, C: C.L}, out = {};
        for(const p of ["ABC","ACB","BAC","BCA","CAB","CBA"]){ __fija10(__une10(__une10(V[p[0]], V[p[1]]), V[p[2]])); out[p] = __v10(); }
        __fija10(__une10(V.A, __une10(V.B, V.C))); out["A+(B+C)"] = __v10(); __fija10(__une10(__une10(V.A, V.B), V.C)); out["(A+B)+C"] = __v10();
        return out; }`,
      r=>Object.keys(r).length===8 && Object.values(r).every(x=>igual(x, 1000) && x.versiones===3 && x.eventos===3 && x.credito===100 && x.disputa===200 && x.revisar)
        && new Set(Object.values(r).map(x=>x.eps + "|" + x.evs + "|" + x.credito + "|" + x.disputa)).size===1);
    await caso("AUD10.B6c (R21-AUD-06) idempotencia: reenviar la misma versión o la unión ya hecha (A+B)+B, (A+B)+A, (A+B)+(A+B) no cambia nada (2 versiones, 2 eventos, 100 g acreditados, $500)",
      `()=>{ __b10(); const L0 = JSON.parse(JSON.stringify(__lote10())); const A = __version10(L0, 100, "qa21-rA"), B = __version10(L0, 150, "qa21-rB"); const AB = __une10(A.L, B.L), out = {};
        __fija10(AB); out.AB = __v10(); __fija10(__une10(AB, B.L)); out.ABB = __v10(); __fija10(__une10(AB, A.L)); out.ABA = __v10(); __fija10(__une10(AB, AB)); out.ABAB = __v10(); __fija10(__une10(B.L, AB)); out.BAB = __v10();
        return out; }`,
      r=>Object.values(r).every(x=>igual(x, 500) && x.versiones===2 && x.eventos===2 && x.credito===100 && x.disputa===100) && new Set(Object.values(r).map(x=>x.eps + "|" + x.evs)).size===1);
    // la base elegida resuelve la BASE: con 150 g (y 0 g confirmados) lo cocinado puede acreditar 150 g (100 almuerzo + 50 cena); sigue 50 g
    // en disputa (200 registrados > 150). Control: elegir 100 g deja 100/100.
    await caso("AUD10.B6d (R21-AUD-06) tras confirmar 0 g, elegir en el formulario que el lote empezó con 150 g acredita 150 g (50 g siguen en disputa: se registraron 200); control: elegir 100 g deja 100 acreditados y 100 en disputa",
      `async ()=>{ const una = async b => { __b10(); const L0 = JSON.parse(JSON.stringify(__lote10())); const A = __version10(L0, 100, "qa21-rA"), B = __version10(L0, 150, "qa21-rB");
          __fija10(__une10(A.L, B.L)); const f1 = await __forma10({cant:0, confirma:true}); const f2 = await __forma10({base:b}); return {f1: f1.ok, f2, v: __v10()}; };
        return {b150: await una(150), b100: await una(100)}; }`,
      r=>r.b150.f1 && r.b150.f2.ok && r.b150.v.credito===150 && r.b150.v.disputa===50 && igual(r.b150.v, 500) && r.b100.f2.ok && r.b100.v.credito===100 && r.b100.v.disputa===100);
    await caso("AUD10.B6e (R21-AUD-06) dos equipos eligen bases distintas (150 y 100) para la misma disputa: al unirse, en los dos órdenes, vale la menor (100 acreditados, 100 en disputa)",
      `async ()=>{ __b10(); const L0 = JSON.parse(JSON.stringify(__lote10())); const A = __version10(L0, 100, "qa21-rA"), B = __version10(L0, 150, "qa21-rB");
        __fija10(__une10(A.L, B.L)); await __forma10({cant:0, confirma:true}); const C = JSON.parse(JSON.stringify(__lote10()));
        __fija10(C); await __forma10({base:150}); const X = JSON.parse(JSON.stringify(__lote10())); __fija10(C); await __forma10({base:100}); const Y = JSON.parse(JSON.stringify(__lote10()));
        __fija10(__une10(X, Y)); const xy = __v10(); __fija10(__une10(Y, X)); const yx = __v10(); return {xy, yx}; }`,
      r=>[r.xy, r.yx].every(x=>x.credito===100 && x.disputa===100 && igual(x, 500)));
    // confirmar que quedan 100 g (con 50 g apartados): ninguna base candidata deja consumo justificado (100−100 = 0; 150−100 = 50; vale la
    // menor: 0) → crédito 0; el stock usable es 100 − 50 = 50 → de 200 g del plan faltan 150 g = 2 envases = $1.000.
    await caso("AUD10.B6f (R21-AUD-06) confirmar que quedan 100 g (y apartar 50 g) con A100/B150: lo cocinado no tiene consumo justificado (crédito 0, 200 en disputa); el stock usable es 50 g y faltan $1.000",
      `async ()=>{ __b10(); const L0 = JSON.parse(JSON.stringify(__lote10())); const A = __version10(L0, 100, "qa21-rA"), B = __version10(L0, 150, "qa21-rB");
        __fija10(__une10(A.L, B.L)); const f = await __forma10({cant:100, confirma:true, reserva:50}); return {f, v: __v10()}; }`,
      r=>r.f.ok && r.v.credito===0 && r.v.disputa===200 && r.v.apartado===50 && r.v.stock.length===1 && r.v.stock[0]===50 && igual(r.v, 1000));
    await caso("AUD10.B6g (R21-AUD-06) CONTROL: lote de 300 g con base común y tres cocciones de 100 g (tres equipos, tres comidas): unidos en 3 órdenes, saldo 0, crédito 300, 3 eventos sin duplicar, $0 pendiente",
      `()=>{ const P3 = {"0|Desayuno": {rec:"qa21-rC", porciones:1}, "0|Almuerzo": {rec:"qa21-rA", porciones:1}, "0|Cena": {rec:"qa21-rB", porciones:1}};
        __b10({franjas:["Desayuno","Almuerzo","Cena"], plan:P3, g:300}); const L0 = JSON.parse(JSON.stringify(__lote10()));
        const a = __version10(L0, null, "qa21-rA"), b = __version10(L0, null, "qa21-rB"), c = __version10(L0, null, "qa21-rC"), W = {A: a.L, B: b.L, C: c.L}, out = {};
        for(const p of ["ABC","CBA","BAC"]){ __fija10(__une10(__une10(W[p[0]], W[p[1]]), W[p[2]])); out[p] = __v10(); } return out; }`,
      r=>Object.values(r).every(x=>igual(x, 0) && x.credito===300 && x.disputa===0 && x.eventos===3 && x.cant===0 && !x.revisar && x.versiones===0));
    await caso("AUD10.B6h (R21-AUD-06) 100 g comprados a $500 y consumidos FUERA del plan: la comida del plan sigue pidiendo $500; una compra REAL nueva (otro lote, otro id) de 100 g la cubre ($0), y con el lote en disputa de B6a la compra nueva cubre lo que falta sin resolver la disputa",
      `async ()=>{ __b10({plan: {"0|Almuerzo": {rec:"qa21-rA", porciones:1}}, g:100}); const c = __cocina10("qa21-rX"); const fuera = __monto10();
        S.despensa = S.despensa.concat({id:"qa21-L2", nombre:"Lote qa21-L2", alim:__AR, cantidad:100, unidad:"g", fecha:hoyISO(), compra:hoyISO(), verificado:true, lugar:"despensa"}); guardar("despensa"); const nueva = __monto10();
        __b10(); const L0 = JSON.parse(JSON.stringify(__lote10())); const A = __version10(L0, 100, "qa21-rA"), B = __version10(L0, 150, "qa21-rB"); __fija10(__une10(A.L, B.L)); await __forma10({cant:0, confirma:true});
        S.despensa = S.despensa.concat({id:"qa21-L3", nombre:"Lote qa21-L3", alim:__AR, cantidad:100, unidad:"g", fecha:hoyISO(), compra:hoyISO(), verificado:true, lugar:"despensa"}); guardar("despensa");
        return {aviso: c.aviso, fuera, nueva, disputa: __v10()}; }`,
      r=>/fuera de tu plan/.test(r.aviso) && monto(r.fuera, 500) && monto(r.nueva, 0) && igual(r.disputa, 0) && r.disputa.credito===100 && r.disputa.disputa===100);
    // ── R21-AUD-06 por las rutas reales: dos equipos sin conexión, reconexión, cierre en A, recarga y respaldo en B ──
    // auditoría 11 (R22-AUD-13): tres corridas del mismo cuerpo: ids que sortea la app (la original) e ids FIJOS en los dos órdenes (M83)
    for(const [suf, devs] of [["", null], [" · ids fijos A<B", ["e0000000000000a01", "e0000000000000b02"]], [" · ids fijos B<A", ["e0000000000000b02", "e0000000000000a01"]]])
    await paso(cs, "AUD10.B6i (R21-AUD-06) DOS equipos reales: sin conexión A corrige a 100 g y cocina el almuerzo, B corrige a 150 g y cocina la cena; vuelve la conexión; A confirma con el formulario que quedan 0 g; tras sincronizar, en LOS DOS: 100 acreditados, 100 en disputa, $500; después de RECARGAR B y de exportar e importar su respaldo, lo mismo" + suf,
      async ()=>{ const D = await h.dosEquipos(nav, base, undefined, devs); try{ await prep(D.A.pag); await prep(D.B.pag);
          await D.A.pag.evaluate(()=>__b10()); await h.ronda([D.A.pag, D.B.pag], 2);
          D.A.red.estado = "caida"; D.B.red.estado = "caida";
          const a1 = await D.A.pag.evaluate(()=>__forma10({cant:100})), a2 = await D.A.pag.evaluate(()=>__cocina10("qa21-rA"));
          const b1 = await D.B.pag.evaluate(()=>__forma10({cant:150})), b2 = await D.B.pag.evaluate(()=>__cocina10("qa21-rB"));
          D.A.red.estado = "ok"; D.B.red.estado = "ok"; await h.ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 2);
          const unidoA = await D.A.pag.evaluate(()=>__v10());
          const fc = await D.A.pag.evaluate(()=>__forma10({cant:0, confirma:true})); await h.ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 2);
          const A = await D.A.pag.evaluate(()=>__v10()), B = await D.B.pag.evaluate(()=>__v10());
          await h.recarga(D.B.pag); await prep(D.B.pag); const Br = await D.B.pag.evaluate(()=>__v10());
          const r = {pasos: [a1.ok, a2.ok, b1.ok, b2.ok, fc.ok], unidoA, A, B, Br, devs};
          return {ok: r.pasos.every(Boolean) && igual(unidoA, 500) && unidoA.credito===100 && unidoA.versiones===2 && [A, B, Br].every(x=>igual(x, 500) && x.credito===100 && x.disputa===100 && x.cant===0 && x.registros===1), det: r};
        } finally{ await cierra(D.A, D.B); } });
    await paso(cs, "AUD10.B6j (R21-AUD-06) respaldo por la ruta REAL (Perfil → Exportar e Importar): el lote cerrado con su disputa vuelve igual (100 acreditados, 100 en disputa, $500, el registro se conserva)",
      async ()=>{ await ev(async ()=>{ __b10(); const L0 = JSON.parse(JSON.stringify(__lote10())); const A = __version10(L0, 100, "qa21-rA"), B = __version10(L0, 150, "qa21-rB"); __fija10(__une10(A.L, B.L)); await __forma10({cant:0, confirma:true}); });
        const antes = await ev(()=>__v10()); const t = await exporta();
        await ev(()=>{ S.despensa = []; guardar("despensa"); }); const vacio = await ev(()=>__v10()); await importa(t); const despues = await ev(()=>__v10());
        return {ok: igual(antes, 500) && antes.credito===100 && vacio.credito===0 && igual(despues, 500) && despues.credito===100 && despues.disputa===100 && despues.registros===1, det: {antes, vacio, despues}}; });
    await paso(cs, "AUD10.B6k (R21-AUD-06) TRES equipos reales sin conexión (A100 / B150 / C150' con otra huella) cocinan tres comidas distintas; vuelve la conexión: en los tres equipos quedan las 3 versiones y los 3 eventos, 100 g acreditados y $1.000 pendientes",
      async ()=>{ const D = await h.dosEquipos(nav, base); let C = null; try{ await prep(D.A.pag); await prep(D.B.pag);
          const P3 = {"0|Desayuno": {rec:"qa21-rC", porciones:1}, "0|Almuerzo": {rec:"qa21-rA", porciones:1}, "0|Cena": {rec:"qa21-rB", porciones:1}};
          await D.A.pag.evaluate(p=>__b10({franjas:["Desayuno","Almuerzo","Cena"], plan:p}), P3); await h.ronda([D.A.pag, D.B.pag], 2);
          C = await h.equipoNuevo(nav, base, D.DB, D.codigo); await prep(C.pag); await h.ronda([C.pag, C.pag], 1);
          D.A.red.estado = "caida"; D.B.red.estado = "caida"; C.red.estado = "caida";
          const p = [await D.A.pag.evaluate(()=>__forma10({cant:100})), await D.A.pag.evaluate(()=>__cocina10("qa21-rA")),
            await D.B.pag.evaluate(()=>__forma10({cant:150})), await D.B.pag.evaluate(()=>__cocina10("qa21-rB")),
            await C.pag.evaluate(()=>__forma10({cant:140})), await C.pag.evaluate(()=>__forma10({cant:150})), await C.pag.evaluate(()=>__cocina10("qa21-rC"))];
          D.A.red.estado = "ok"; D.B.red.estado = "ok"; C.red.estado = "ok"; await h.ronda([D.A.pag, D.B.pag, C.pag, D.A.pag, D.B.pag, C.pag], 2);
          const r = {pasos: p.map(x=>x.ok), A: await D.A.pag.evaluate(()=>__v10()), B: await D.B.pag.evaluate(()=>__v10()), C: await C.pag.evaluate(()=>__v10())};
          return {ok: r.pasos.every(Boolean) && [r.A, r.B, r.C].every(x=>igual(x, 1000) && x.versiones===3 && x.eventos===3 && x.credito===100) && new Set([r.A, r.B, r.C].map(x=>x.eps + "|" + x.evs)).size===1, det: r};
        } finally{ await cierra(D.A, D.B); if(C) await cierra(C); } });
    // ── R21-AUD-07 ──
    await caso("AUD10.B7a (R21-AUD-07) lo cocinado con la VERSIÓN A de R1 (100 g de arroz) no cubre la versión B: editar R1 a 150 g → faltan 150 g = $1.000; agregarle 100 g de pollo → arroz $500 + pollo $1.000 = $1.500. Control: sin editar, $0. El evento de consumo se conserva",
      `()=>{ const P1 = {"0|Almuerzo": {rec:"qa21-r1", porciones:1}}, out = {};
        __b10({plan: JSON.parse(JSON.stringify(P1)), g:100}); out.aviso = __cocina10("qa21-r1").aviso; out.antes = __monto10(); receta("qa21-r1").ing[0].g = 150; guardar("recetas"); out.cantidad = __monto10(); out.lote = __lote10().cantidad;
        __b10({plan: JSON.parse(JSON.stringify(P1)), g:100}); __cocina10("qa21-r1"); receta("qa21-r1").ing.push({alim:__PO, g:100}); guardar("recetas"); out.ingrediente = __monto10(); return out; }`,
      r=>/almuerzo del lunes de tu plan/.test(r.aviso) && monto(r.antes, 0) && monto(r.cantidad, 1000) && r.cantidad.eventos===1 && r.lote===0 && monto(r.ingrediente, 1500));
    // Revisado ANTES de dar por cerrado el caso (no por el resultado del código): la primera versión de esta prueba esperaba $1.000 al
    // pasar de 1 a 2 porciones (identidad estricta); eso contradice la regla vigente de la 14.ª ronda (INV-R14 B.11: lo cocinado cuenta
    // como ración). Se mantiene la ración: lo cocinado para 1 porción cubre 1 de 2 → faltan 100 g = $500 (decisión del propietario en §H).
    await caso("AUD10.B7b (R21-AUD-07) la COMIDA cambia después de cocinar: de 1 a 2 porciones → lo cocinado cuenta como 1 porción y faltan 100 g ($500, no $0); comida individual que pasa de un integrante a otro → no la cubre ($500). Control: sin cambios, $0",
      `()=>{ const out = {}, M = [{id:"qa21-m1", nombre:"Integrante QA21 uno", edad:35, sexo:"M", peso:70, alergias:[], estilo:"", excluye:[]}, {id:"qa21-m2", nombre:"Integrante QA21 dos", edad:36, sexo:"F", peso:60, alergias:[], estilo:"", excluye:[]}];
        __b10({plan: {"0|Almuerzo": {rec:"qa21-r1", porciones:1}}, g:100}); __cocina10("qa21-r1"); S.plan["0|Almuerzo"].porciones = 2; guardar("plan"); out.porciones = __monto10();
        __b10({plan: {"0|Almuerzo": {rec:"qa21-r1", porciones:1, individual:true, para:"qa21-m1"}}, g:100, miembros:M}); out.avisoInd = __cocina10("qa21-r1").aviso; out.mismo = __monto10(); S.plan["0|Almuerzo"].para = "qa21-m2"; guardar("plan"); out.otro = __monto10();
        return out; }`,
      r=>monto(r.porciones, 500) && /de tu plan/.test(r.avisoInd) && monto(r.mismo, 0) && monto(r.otro, 500));
    await caso("AUD10.B7c (R21-AUD-07) receta borrada y creada de nuevo (otro id, mismo contenido) en el almuerzo → $500; lo cocinado el lunes no cubre el almuerzo del martes → $500",
      `()=>{ const P1 = {"0|Almuerzo": {rec:"qa21-r1", porciones:1}}, out = {};
        __b10({plan: JSON.parse(JSON.stringify(P1)), g:100}); __cocina10("qa21-r1"); const r = JSON.parse(JSON.stringify(receta("qa21-r1"))); S.recetas = S.recetas.filter(x=>x.id!=="qa21-r1").concat(Object.assign(r, {id:"qa21-r1b"})); S.plan["0|Almuerzo"].rec = "qa21-r1b"; guardar("recetas","plan"); out.recreada = __monto10();
        __b10({plan: JSON.parse(JSON.stringify(P1)), g:100}); __cocina10("qa21-r1"); S.plan = {"1|Almuerzo": {rec:"qa21-r1", porciones:1}}; guardar("plan"); out.otroDia = __monto10(); return out; }`,
      r=>monto(r.recreada, 500) && monto(r.otroDia, 500));
    // R2 = arroz 100 + pollo 100; en la despensa SOLO arroz: la cocción es parcial (la comida no queda cocinada; el pollo sigue
    // pendiente = $1.000). Con pollo comprado y otra cocción para la MISMA comida, se completa: $0 y la comida ya no se ofrece.
    await caso("AUD10.B7d (R21-AUD-07) arroz con pollo cocinado con SOLO arroz en la despensa: el aviso dice que la cocción es incompleta, la comida sigue sin cocinar (la próxima cocción va al mismo almuerzo) y el pollo sigue pendiente ($1.000); control: con el pollo, la segunda cocción la completa ($0)",
      `()=>{ __b10({plan: {"0|Almuerzo": {rec:"qa21-r2", porciones:1}}, g:100}); const c1 = __cocina10("qa21-r2"); const m1 = __monto10(), sig = comidaPlanCocinada("qa21-r2");
        S.despensa = S.despensa.concat({id:"qa21-Lp", nombre:"Lote qa21-Lp", alim:__PO, cantidad:100, unidad:"g", fecha:hoyISO(), compra:hoyISO(), verificado:true, lugar:"despensa"}); guardar("despensa");
        const c2 = __cocina10("qa21-r2"); return {a1: c1.aviso, m1, sig: sig && {ref: sig.ref, hay: sig.hay}, a2: c2.aviso, m2: __monto10(), sig2: comidaPlanCocinada("qa21-r2")}; }`,
      r=>/cocción incompleta/.test(r.a1) && monto(r.m1, 1000) && r.sig && r.sig.ref==="0|Almuerzo" && r.sig.hay===0 && /almuerzo del lunes de tu plan/.test(r.a2) && monto(r.m2, 0) && r.sig2===null);
    await caso("AUD10.B7e (R21-AUD-07) dos equipos sin conexión cocinan el MISMO almuerzo (lote de 200 g): unidos, el almuerzo se cubre una vez, la cena sigue pendiente ($500), los 2 consumos se conservan y el lote queda en 0",
      `()=>{ __b10({plan: {"0|Almuerzo": {rec:"qa21-r1", porciones:1}, "0|Cena": {rec:"qa21-r1", porciones:1}}, g:200}); const L0 = JSON.parse(JSON.stringify(__lote10()));
        const A = __version10(L0, null, "qa21-r1"), B = __version10(L0, null, "qa21-r1"); __fija10(__une10(A.L, B.L)); const ab = __monto10(), cantAB = __lote10().cantidad; __fija10(__une10(B.L, A.L)); const ba = __monto10();
        return {avisos: [A.aviso, B.aviso], ab, ba, cantAB}; }`,
      r=>r.avisos.every(a=>/almuerzo del lunes/.test(a)) && monto(r.ab, 500) && monto(r.ba, 500) && r.ab.eventos===2 && r.cantAB===0);
    await caso("AUD10.B7f (R21-AUD-07) un vínculo con la cena cuyo evento de consumo NO existe no la cubre ($500) y la despensa lo muestra; un uso antiguo SIN versión queda indeterminado ($500, «sin versión anotada»). Control: almuerzo y cena con la misma versión, cocinados una vez cada uno → $0",
      `()=>{ const P2 = {"0|Almuerzo": {rec:"qa21-r1", porciones:1}, "0|Cena": {rec:"qa21-r1", porciones:1}}, out = {}, fila = () => { TAB = "despensa"; render(); const f = document.querySelector('[data-edita-desp="' + __L + '"]'); return f ? f.innerText.replace(/\\s+/g, " ") : ""; };
        __b10({plan: JSON.parse(JSON.stringify(P2)), g:100}); __cocina10("qa21-r1"); { const x = __lote10(), u0 = Object.values(x.planUsos)[0]; x.planUsos["qa21-evX"] = Object.assign({}, u0, {ref:"0|Cena", coc:"qa21-cX"}); guardar("despensa"); }
        out.sinEvento = __monto10(); out.filaSinEvento = fila();
        __b10({plan: {"0|Almuerzo": {rec:"qa21-r1", porciones:1}}, g:100}); __cocina10("qa21-r1"); Object.values(__lote10().planUsos).forEach(u=>{ delete u.rv; delete u.sv; delete u.coc; delete u.por; delete u.pe; }); guardar("despensa");
        out.sinVersion = __monto10(); out.filaSinVersion = fila();
        __b10({plan: JSON.parse(JSON.stringify(P2)), g:200}); out.avisos = [__cocina10("qa21-r1").aviso, __cocina10("qa21-r1").aviso]; out.control = __monto10(); out.cuentas = cuentasLote(__lote10()).planG;
        return out; }`,
      r=>monto(r.sinEvento, 500) && /sin su consumo: 100 g/.test(r.filaSinEvento) && monto(r.sinVersion, 500) && /sin versión anotada/.test(r.filaSinVersion)
        && /almuerzo del lunes/.test(r.avisos[0]) && /cena del lunes/.test(r.avisos[1]) && monto(r.control, 0) && r.cuentas===200);
    }catch(e){ cs.push({nombre:"error del grupo AUD10B", ok:false, clase:"FAIL", detalle:String(e && e.message || e).slice(0, 500)}); }
    const errores = E.errores.slice(); await cierra(E);
    cs.push({nombre:"AUD10B sin errores de página", ok: !errores.length, clase: errores.length ? "FAIL" : "PASS", detalle: errores.slice(0, 3)});
    return {checks: cs};
  }};
};
