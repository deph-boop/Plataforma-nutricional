// R7-12 (precios de supermercados normalizados en la entrada) · R7-13 (estado de una boleta reconstruido desde eventos causales)
export default h => {
  const {abre, recarga, chk, paso, espera, sync, dosEquipos, equipoNuevo, cierra, ronda, clic} = h;
  // catálogo sintético con el MISMO formato que datos/supermercados.json (campos + filas)
  const CAMPOS = ["tienda","ruta","nombre","marca","cat","precio","precio_normal","precio_tarjeta","tamano","unidad","disponible","alimento"];
  const fila = (t, k, precio, tam, u, extra = {}) => [t, "/qa-"+k, "Arroz QA "+k, "QA", 0, precio, extra.normal ?? null, extra.tarjeta ?? null, tam, u, 1, "QA-REF-ARROZ"];
  // Jumbo: 3 válidos de 1 kg (1.990, 2.490, 2.990 → mediana 2.490 el kilo). Santa Isabel: 1 válido («1.990» como texto) + 11 inválidos.
  const FILAS = [fila("Jumbo","j1",1990,1000,"g"), fila("Jumbo","j2",2490,1000,"g"), fila("Jumbo","j3",2990,1000,"g", {tarjeta:990}),
    fila("Santa Isabel","s1","1.990",1000,"g"), fila("Santa Isabel","s2","1,99",1000,"g"), fila("Santa Isabel","s3",true,1000,"g"), fila("Santa Isabel","s4",false,1000,"g"),
    fila("Santa Isabel","s5",null,1000,"g"), fila("Santa Isabel","s6","NaN",1000,"g"), fila("Santa Isabel","s7","Infinity",1000,"g"), fila("Santa Isabel","s8",-500,1000,"g"),
    fila("Santa Isabel","s9",500,0,"g"), fila("Santa Isabel","s10",500,null,"g"), fila("Santa Isabel","s11",500,1000,"paquete"), fila("Santa Isabel","s12","$ 1.490 c/u",1000,"g")];
  const VALIDOS = {"Jumbo": [1990, 2490, 2990], "Santa Isabel": [1990]};
  const mediana = l => { const v = l.slice().sort((a,b)=>a-b); return v[Math.floor((v.length-1)/2)]; };
  const ESP = {jumboKg: mediana(VALIDOS.Jumbo), siKg: Math.max(...VALIDOS["Santa Isabel"])};   // < 3 datos: el más alto (no se presenta como mediana)
  ESP.envase500 = {"Jumbo": 1990, "Santa Isabel": 1990};   // 500 g → 1 envase de 1 kg del producto válido más barato
  const json = JSON.stringify({campos: CAMPOS, p: FILAS, tiendas: {"Jumbo": {base:"https://www.jumbo.cl", fecha:"2027-01-03"}, "Santa Isabel": {base:"https://www.santaisabel.cl", fecha:"2027-01-03"}}, cats: ["Abarrotes"]});
  return {
  async "PRE-R8"(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = [], act = {};
    await pag.route(/datos\/supermercados\.json/, r=>r.fulfill({status:200, contentType:"application/json", body: json}));
    const carga = await pag.evaluate(async ()=>{ SW = null; SW_ESTADO = "sin cargar"; cargaSuperWeb(); for(let i=0; i<100 && SW_ESTADO!=="listo" && SW_ESTADO!=="error"; i++) await new Promise(ok=>setTimeout(ok, 50)); return SW_ESTADO; });
    act.carga = carga;
    const r = await pag.evaluate(()=>{ __alim({id:"qa-arroz", nombre:"Arroz QA", cat:"Cereales", kcal:360, prot:7, carb:79, gras:1, fib:1, ref:"QA-REF-ARROZ"});
      S.precios = S.precios.filter(p=>p.alim!=="qa-arroz"); TIENDA_SOLO = null; if(S.compras) delete S.compras.soloTienda;
      const items = SW.items.map(x=>({k: x.url.split("/qa-")[1], precio: x.precio, tam: x.tam, u: x.u, pk: x.pk, tarjeta: x.tarjeta, invalido: x.invalido || null}));
      aplicaSuperWeb(alimento("qa-arroz"));
      const regs = S.precios.filter(p=>p.alim==="qa-arroz" && p.origen==="superweb").map(p=>({tienda: p.tienda, precio: p.precio, cpg: costoPorGramo(p), referencia: p.referencia, n: p.nRef, nota: p.nota}));
      const ops = opcionesCompra("qa-arroz", 500).map(o=>({tienda: o.tienda, costo: o.costo, producto: o.producto || null}));
      __receta("qa-r-arroz", "Arroz QA graneado", [{alim:"qa-arroz", g:70}]); S.prefs.franjas = ["Almuerzo"]; S.plan = {}; for(let d=0; d<7; d++) S.plan[d+"|Almuerzo"] = {rec:"qa-r-arroz", porciones:1};
      S.despensa = []; S.compras = {marcados:[], quitados:[], compromisos:[]}; S.prefs.presupuesto = 40000; S.prefs.sinLimite = false; S.prefs.presOrigen = null; S.prefs.reserva = 0; S.prefs.gastos = []; COMPRA_MEMO = null;
      const cmp = compraEstimadaSemana(), f = finanzasSemana(cmp);
      return {items, regs, ops, elegido: costoElegido("qa-arroz"), lista: cmp && {pendiente: cmp.pendiente, sinPrecio: cmp.pendienteSinPrecio}, fin: {futura: f.compraFutura, estado: f.estado}}; });
    act.r = r;
    const it = Object.fromEntries(r.items.map(x=>[x.k, x]));
    const malos = ["s2","s3","s4","s5","s6","s7","s8","s9","s10","s11","s12"];
    cs.push(chk("R7-12 · 1 normalización en la entrada: 1990 (número) y «1.990» (texto CLP) = 1.990; «1,99», true, false, null, «NaN», «Infinity», −500, «$ 1.490 c/u» = precio desconocido (null); envase 0 o vacío y unidad «paquete» = inválidos (marcados)",
      carga==="listo" && it.j1.precio===1990 && it.s1.precio===1990 && ["s2","s3","s4","s5","s6","s7","s8","s12"].every(k=>it[k].precio===null && it[k].pk==null || it[k].precio===null)
        && ["s9","s10"].every(k=>it[k].tam===null && it[k].invalido) && it.s11.u===null && it.s11.invalido && malos.every(k=>!(it[k].pk > 0)), {carga, items: r.items}));
    cs.push(chk("R7-12 · 2 precio por kilo: el precio CONDICIONADO a tarjeta ($990) se guarda aparte y no rebaja el precio del envase ni el precio por kilo (2.990)", it.j3.tarjeta===990 && it.j3.precio===2990 && it.j3.pk===2990, it.j3));
    const rj = r.regs.find(x=>x.tienda==="Jumbo"), rs = r.regs.find(x=>x.tienda==="Santa Isabel");
    cs.push(chk(`R7-12 · 3 precio de referencia por tienda: Jumbo = mediana de 3 válidos (${ESP.jumboKg}/kg); Santa Isabel con 1 solo válido NO se presenta como mediana: se usa el más alto (${ESP.siKg}/kg) y se dice cuántos datos había`,
      rj && rj.precio===ESP.jumboKg && rj.referencia==="mediana" && rj.n===3 && rs && rs.precio===ESP.siKg && rs.referencia==="maximo" && rs.n===1 && /pocos datos/.test(rs.nota), r.regs));
    cs.push(chk(`R7-12 · 4 precio por gramo: ${ESP.jumboKg/1000} $/g (Jumbo) y ${ESP.siKg/1000} $/g (Santa Isabel), sin NaN ni ∞`, rj && Math.abs(rj.cpg - ESP.jumboKg/1000)<1e-9 && rs && Math.abs(rs.cpg - ESP.siKg/1000)<1e-9, r.regs));
    const oj = r.ops.find(o=>o.tienda==="Jumbo"), os = r.ops.find(o=>o.tienda==="Santa Isabel");
    cs.push(chk("R7-12 · 5 costo por envase y 6 comparación entre supermercados: para 500 g cada tienda ofrece el envase válido más barato ($1.990); ningún producto inválido aparece (ni a $1 por un «true», ni a ∞)",
      oj && oj.costo===ESP.envase500.Jumbo && os && os.costo===ESP.envase500["Santa Isabel"] && r.ops.every(o=>Number.isFinite(o.costo) && o.costo>=1990) && r.ops.every(o=>!/ s([2-9]|1[0-2])$/.test(o.producto||"")), r.ops));
    const minG = Math.min(ESP.jumboKg, ESP.siKg)/1000;   // costoElegido devuelve $ por gramo
    cs.push(chk(`R7-12 · 7 alternativa económica: el costo elegido es el mínimo válido (${minG} $/g), no el de un dato malo`, typeof r.elegido==="number" && Math.abs(r.elegido - minG)<1e-9, r.elegido));
    cs.push(chk("R7-12 · 8 lista de compras y presupuesto: 7 × 70 g = 490 g → 1 envase de $1.990 pendiente; el presupuesto de la semana usa ese mismo monto", r.lista && r.lista.pendiente===1990 && r.fin.futura===1990, {lista: r.lista, fin: r.fin}));
    if(errores.length) cs.push(chk("sin errores de página", false, errores.slice(0,3)));
    await ctx.close(); return {checks: cs, actual: act};
  },

  async "BOL-R8"(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = [], act = {};
    // en el motor: dos «equipos» = dos copias del mismo gasto, cada una con sus eventos (eventoGasto: prev + puntas)
    const MOTOR = () => {
      const base0 = (id, ref, monto) => ({id, fecha: hoyISO(), tienda:"QA", monto, origen:"boleta", ref, boleta:{clave: ref}, historial:[{tipo:"anotada", t:1, ev:"e0-"+id, l:1, prev:null, monto}]});
      const copia = x => JSON.parse(JSON.stringify(x));
      const anula = (g, si) => { eventoGasto(g, {t: Date.now(), tipo: si ? "anulado" : "restaurado", monto: g.monto}); if(si) g.anulado = {t:1}; else delete g.anulado; return g; };
      const corrige = (g, m) => { eventoGasto(g, {t: Date.now(), tipo:"corrección", antes: g.monto, despues: m}); g.monto = m; return g; };
      const ver = g => ({monto: g.monto, anulado: !!g.anulado, conflicto: !!g.conflictoEstado, revisar: !!g.revisarSync, evs: (g.historial||[]).length});
      const norm = l => { const p = {gastos: copia(l)}; normalizaDinero(p); return p.gastos; };
      const out = {};
      // 1 · misma boleta con ids distintos
      { const a = base0("qa-b1a", "boleta|QA|1", 9000), b = base0("qa-b1b", "boleta|QA|1", 9000); const g = norm([a, b]); out.t1 = {n: g.length, alias: g[0].alias, ...ver(g[0])}; }
      // 2 · una copia anulada y la otra corregida (ids distintos, misma boleta)
      { const a = anula(base0("qa-b2a", "boleta|QA|2", 9000), true), b = corrige(base0("qa-b2b", "boleta|QA|2", 9000), 9500); const g = norm([a, b]); out.t2 = {n: g.length, ...ver(g[0])}; }
      // 3 · anulación causalmente POSTERIOR a una corrección (B la anula después de ver la corrección de A)
      { const A = base0("qa-b3", "boleta|QA|3", 9000); corrige(A, 9500); const B = anula(copia(A), true); out.t3 = ver(uneGasto(A, B)); out.t3i = ver(uneGasto(B, A)); }
      // 4 · restauración causalmente POSTERIOR a la anulación
      { const A = anula(base0("qa-b4", "boleta|QA|4", 9000), true); const B = anula(copia(A), false); out.t4 = ver(uneGasto(A, B)); out.t4i = ver(uneGasto(B, A)); }
      // 5 · sin orden causal: A anula; B (sin saber) anula y restaura → conflicto (ni anulada ni vigente sin preguntar). Y dos correcciones simultáneas distintas → por revisar
      { const g0 = base0("qa-b5", "boleta|QA|5", 9000), A = anula(copia(g0), true), B = anula(anula(copia(g0), true), false); out.t5 = ver(uneGasto(A, B)); out.t5i = ver(uneGasto(B, A));
        const C = corrige(copia(g0), 9100), D = corrige(copia(g0), 9200); out.t5c = ver(uneGasto(C, D)); }
      // 6 · un alias ANTIGUO (copia sin eventos de estado, vigente) no reactiva la boleta anulada
      { const a = anula(base0("qa-b6z", "boleta|QA|6", 9000), true), viejo = base0("qa-b6a", "boleta|QA|6", 9000); const g = norm([viejo, a]); out.t6 = {n: g.length, canonico: g[0].id, alias: g[0].alias, ...ver(g[0])}; }
      // 7 · normalización repetida = mismo resultado
      { const a = anula(base0("qa-b7a", "boleta|QA|7", 9000), true), b = corrige(base0("qa-b7b", "boleta|QA|7", 9000), 9500); const g1 = norm([a, b]), g2 = norm(g1), g3 = norm(g2); out.t7 = JSON.stringify(g1)===JSON.stringify(g2) && JSON.stringify(g2)===JSON.stringify(g3); }
      // 8 · A∪B = B∪A (en el estado y en la lista normalizada)
      { const g0 = base0("qa-b8", "boleta|QA|8", 9000), A = anula(copia(g0), true), B = anula(anula(copia(g0), true), false);
        const k = g => JSON.stringify([g.monto, !!g.anulado, !!g.conflictoEstado, (g.historial||[]).map(evGasto).sort()]);
        const x = base0("qa-b8x", "boleta|QA|8b", 7000), y = anula(base0("qa-b8y", "boleta|QA|8b", 7000), true);
        out.t8 = k(uneGasto(A, B))===k(uneGasto(B, A)) && JSON.stringify(norm([x, y]).map(g=>[g.id, !!g.anulado, g.alias]))===JSON.stringify(norm([y, x]).map(g=>[g.id, !!g.anulado, g.alias])); }
      return out; };
    const m = await pag.evaluate(M=>(0,eval)("("+M+")")(), String(MOTOR)); act.motor = m;
    cs.push(chk("R7-13 · 1 la misma boleta con dos ids queda UNA (la otra como alias), con $9.000 una sola vez", m.t1.n===1 && (m.t1.alias||[]).length===1 && m.t1.monto===9000 && !m.t1.anulado, m.t1));
    cs.push(chk("R7-13 · 2 una copia anulada y otra corregida: queda una sola, anulada (la corrección no la reactiva) y con el monto corregido en su historia", m.t2.n===1 && m.t2.anulado && !m.t2.conflicto && m.t2.monto===9500, m.t2));
    cs.push(chk("R7-13 · 3 anulación causalmente posterior a la corrección → anulada (en los dos órdenes de unión)", m.t3.anulado && m.t3i.anulado && !m.t3.conflicto && m.t3.monto===9500, [m.t3, m.t3i]));
    cs.push(chk("R7-13 · 4 restauración causalmente posterior a la anulación → vigente (en los dos órdenes)", !m.t4.anulado && !m.t4i.anulado && !m.t4.conflicto, [m.t4, m.t4i]));
    cs.push(chk("R7-13 · 5 anular y restaurar SIN orden causal → CONFLICTO explícito (no gana la hora ni el último en llegar); dos correcciones simultáneas distintas → por revisar", m.t5.conflicto && m.t5i.conflicto && m.t5.anulado && m.t5c.revisar, [m.t5, m.t5i, m.t5c]));
    cs.push(chk("R7-13 · 6 un alias ANTIGUO (copia vigente sin eventos) no reactiva la boleta anulada", m.t6.n===1 && m.t6.anulado && !m.t6.conflicto, m.t6));
    cs.push(chk("R7-13 · 7 normalizar 3 veces da exactamente lo mismo", m.t7===true, m.t7));
    cs.push(chk("R7-13 · 8 A∪B = B∪A", m.t8===true, m.t8));
    // 6b · compromiso vinculado al alias de una boleta anulada: sigue pendiente (no conciliado)
    await paso(cs, "R7-13 · 6b un compromiso pagado con el ALIAS de una boleta que quedó anulada no queda «pagado»: vuelve a estar pendiente", async ()=>{
      const r = await pag.evaluate(()=>{ __adulto(); S.prefs.gastos = []; S.compras = {marcados:[], quitados:[], compromisos:[]}; __alim({id:"qa-b-al", nombre:"Queso QA alias", cat:"Lácteos", kcal:350, prot:25});
        registraGasto({fecha:hoyISO(), tienda:"QA", monto:6000, origen:"boleta", ref:"boleta|QA|6b", boleta:{clave:"boleta|QA|6b"}, historial:[]}); const g = gastos()[0];
        const c = creaCompromiso("qa-b-al", 500, 6000, "marcado"); (typeof vinculaPagoComp==="function" ? vinculaPagoComp(c.id, "boleta|QA|6b") : vinculaPago("qa-b-al", "boleta|QA|6b"));
        const e0 = estadoPagoCompromiso(c);
        const otra = JSON.parse(JSON.stringify(g)); otra.id = "qa-otra-6b"; otra.historial = []; eventoGasto(otra, {t: Date.now(), tipo:"anulado", monto: otra.monto}); otra.anulado = {t:1};
        S.prefs.gastos.push(otra); normalizaDinero(S.prefs); guardar("prefs","compras"); COMPRA_MEMO = null;
        return {e0, n: gastos().length, anulado: !!gastos()[0].anulado, e1: estadoPagoCompromiso(listaCompromisos()[0])}; });
      act.t6b = r; return {ok: r.e0==="pagado" && r.n===1 && r.anulado && r.e1!=="pagado", det: r}; });
    // 9 · recarga: el conflicto sigue y el período no es exacto; elegir (clic real) lo resuelve y queda en la historia
    await paso(cs, "R7-13 · 9 recarga: la boleta en conflicto sigue en conflicto (no suma, el período no es exacto); el botón «Está vigente (la pagué)» lo resuelve con un evento que sigue a las dos ramas", async ()=>{
      await pag.evaluate(M=>{ const fns = (0,eval)("("+M+")"); __semana20(); S.prefs.presupuesto = 40000; S.prefs.reserva = 0;
        const g0 = {id:"qa-b9", fecha: hoyISO(), tienda:"QA", monto:9000, origen:"boleta", ref:"boleta|QA|9", boleta:{clave:"boleta|QA|9"}, historial:[{tipo:"anotada", t:1, ev:"e0-qa-b9", l:1, prev:null, monto:9000}]};
        const A = JSON.parse(JSON.stringify(g0)); eventoGasto(A, {t:1, tipo:"anulado", monto:9000}); A.anulado = {t:1};
        const B = JSON.parse(JSON.stringify(g0)); eventoGasto(B, {t:2, tipo:"anulado", monto:9000}); eventoGasto(B, {t:3, tipo:"restaurado", monto:9000});
        S.prefs.gastos = [uneGasto(A, B)]; guardar("prefs","plan","recetas","precios","alimentos"); COMPRA_MEMO = null; }, "()=>0");
      await h.recarga(pag);
      const a = await pag.evaluate(()=>{ const g = gastos().find(x=>x.id==="qa-b9"), f = finanzasSemana(); SUBVISTA = null; ir("presupuesto"); render();
        return {conflicto: !!(g && g.conflictoEstado), pag: f.pagosConfirmados, exacto: f.exacto, estado: f.estado, boton: !!document.querySelector("[data-ce-vigente='qa-b9']")}; });
      if(a.boton) await clic(pag, "[data-ce-vigente='qa-b9']");
      const b = await pag.evaluate(()=>{ const g = gastos().find(x=>x.id==="qa-b9"), f = finanzasSemana(); const ult = g.historial.slice().sort(ordenEv).at(-1);
        return {conflicto: !!g.conflictoEstado, anulado: !!g.anulado, pag: f.pagosConfirmados, ult: {tipo: ult.tipo, prevs: (ult.prevs||[]).length}}; });
      act.t9 = {a, b}; return {ok: a.conflicto && a.pag===0 && a.exacto===false && a.estado!=="dentro" && a.boton && !b.conflicto && !b.anulado && b.pag===9000 && b.ult.tipo==="restaurado" && b.ult.prevs>=2, det: act.t9}; });
    if(errores.length) cs.push(chk("sin errores de página", false, errores.slice(0,3)));
    await ctx.close();
    // 10 · dos equipos reales + un tercero: A anula; B (sin internet, sin saberlo) anula y restaura → los tres ven el conflicto; A resuelve; los tres quedan iguales
    await paso(cs, "R7-13 · 10 dos teléfonos reales + un tercero: A anula; B sin internet anula y restaura; al sincronizar A, B y C (nuevo) ven el MISMO conflicto, con todos los eventos; A elige «vigente» y los tres quedan vigentes con $9.000", async ()=>{
      const E = await dosEquipos(nav, base, ()=>{ S.prefs.gastos = [{id:"qa-b10", fecha:"2027-01-04", tienda:"QA", monto:9000, origen:"boleta", ref:"boleta|QA|10", boleta:{clave:"boleta|QA|10"}, historial:[{tipo:"anotada", t:1, ev:"e0-qa-b10", l:1, prev:null, monto:9000}]}]; });
      const {A, B, DB, codigo} = E;
      const mira = p => p.evaluate(()=>{ const g = gastos().find(x=>x.id==="qa-b10"); return g ? {anulado: !!g.anulado, conflicto: !!g.conflictoEstado, evs: (g.historial||[]).map(evGasto).sort().join(","), pag: finanzasSemana().pagosConfirmados} : null; });
      B.red.estado = "caida"; await B.pag.evaluate(()=>{ anulaGasto("qa-b10", true); anulaGasto("qa-b10", false); });
      await A.pag.evaluate(()=>{ anulaGasto("qa-b10", true); }); await espera(400); await sync(A.pag);
      B.red.estado = "ok"; await espera(400); await ronda([B.pag, A.pag, B.pag]); const C = await equipoNuevo(nav, base, DB, codigo); await sync(C.pag);
      const x = {A: await mira(A.pag), B: await mira(B.pag), C: await mira(C.pag)};
      await A.pag.evaluate(()=>{ anulaGasto("qa-b10", false); }); await espera(400); await ronda([A.pag, B.pag, C.pag, A.pag]);
      const y = {A: await mira(A.pag), B: await mira(B.pag), C: await mira(C.pag)}; await cierra(A, B, C); act.t10 = {x, y};
      const iguales = o => o.A && o.B && o.C && o.A.evs===o.B.evs && o.B.evs===o.C.evs;
      return {ok: ["A","B","C"].every(k=>x[k] && x[k].conflicto && x[k].pag===0) && iguales(x) && ["A","B","C"].every(k=>y[k] && !y[k].conflicto && !y[k].anulado && y[k].pag===9000) && iguales(y), det: act.t10}; });
    return {checks: cs, actual: act};
  }};
};
