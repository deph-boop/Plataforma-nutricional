// R7-14 (fecha efectiva de cada comida) · R7-15 (mayorista con dimensiones explícitas) · R7-16 (lotes entre generaciones de
// correcciones) · R7-17 (reparto planificado / preparado / asignado / consumido). Esperados calculados AQUÍ.
export default h => {
  const {abre, chk, paso, espera, sync, dosEquipos, equipoNuevo, cierra, ronda} = h;
  return {
  async "INV-R8"(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = [], act = {};
    // ── R7-14 ──
    // lunes 4 a domingo 10 de enero de 2027; 100 g por día; lote de 500 g que vence el miércoles 6 (vigencia inclusiva)
    const DIAS_OK = ["2027-01-04","2027-01-05","2027-01-06"], ESP14 = {usa: 100*DIAS_OK.length, compra: 100*7 - 100*DIAS_OK.length};
    const prep14 = (lote) => pag.evaluate(l=>{ __adulto(); __alim({id:"qa-av", nombre:"Avena QA", cat:"Cereales", kcal:380, prot:13, carb:67, gras:7, fib:10}); __precio("qa-av", 2000, 1);
      __receta("qa-r-av", "Avena QA cocida", [{alim:"qa-av", g:100}]); S.prefs.franjas = ["Almuerzo"]; S.plan = {}; for(let d=0; d<7; d++) S.plan[d+"|Almuerzo"] = {rec:"qa-r-av", porciones:1};
      S.prefs.miembros = []; S.despensa = [Object.assign({id:"qa-lote-av", alim:"qa-av", nombre:"Avena QA", cantidad:500, unidad:"g", verificado:true, vence:"2027-01-06"}, l)];
      S.compras = {marcados:[], quitados:[], compromisos:[]}; guardar("plan","despensa","prefs","alimentos","recetas","precios"); COMPRA_MEMO = null; }, lote || {});
    const mira14 = (dia) => pag.evaluate(d=>{ FECHA = d; COMPRA_MEMO = null; const mapa = ingredientesSemana(); const t = tengoEnCasaPara("qa-av", demandasDe("qa-av", mapa["qa-av"]));
      const lineas = [{c:{x:{et:[1], url:"qa-url-av"}}, g:100}]; const a = alimento("qa-av"); a.ref = "sw:qa-url-av"; const m = enCasaMenuSemana(lineas).get(lineas[0]);
      return {usa: t.usaG, compra: t.comprarG, menu: m && m.g, fechas: (t.pasos||[]).filter(p=>p.usaG>0).map(p=>p.fecha)}; }, dia);
    await paso(cs, `R7-14 · caso obligatorio: lote de 500 g que vence el miércoles 6, 100 g diarios → se usan ${ESP14.usa} g (lun, mar, mié) y se compran ${ESP14.compra} g; IDÉNTICO visto el lunes, el miércoles o el domingo (lista de compras y menú alternativo)`, async ()=>{
      await prep14(); const r = {lun: await mira14("2027-01-04"), mie: await mira14("2027-01-06"), dom: await mira14("2027-01-10")};
      act.r714 = r; const ok = Object.values(r).every(x=>x.usa===ESP14.usa && x.compra===ESP14.compra && x.menu===ESP14.usa && JSON.stringify(x.fechas)===JSON.stringify(DIAS_OK));
      return {ok, det: r}; });
    const V14 = [
      {n:"compra que llega el jueves 7 (desde): sirve del jueves al domingo", lote:{vence:"2027-01-20", desde:"2027-01-07"}, usa: 4*100},
      {n:"lote reservado (500 g, 300 reservados) → solo 200 g disponibles", lote:{vence:"2027-01-20", reservadoG:300}, usa: 200},
      {n:"lote no verificado → no cuenta", lote:{vence:"2027-01-20", verificado:false}, usa: 0},
      {n:"vencimiento desconocido (sin fecha) en un lote verificado → cuenta (sin fecha de vencimiento anotada)", lote:{vence:null}, usa: 500},
      {n:"vencimiento ILEGIBLE («pronto») → no cuenta (no es «sin vencimiento»)", lote:{vence:"pronto"}, usa: 0},
    ];
    for(const v of V14) await paso(cs, "R7-14 · " + v.n, async ()=>{ await prep14(v.lote); const r = await mira14("2027-01-06"); (act.v14 = act.v14 || {})[v.n] = r; return {ok: r.usa===v.usa && r.compra===700 - v.usa, det: r}; });
    await paso(cs, "R7-14 · semana que cruza dos meses (lun 28-dic a dom 3-ene), lote que vence el 31-dic: 4 días (28, 29, 30, 31) = 400 g; igual visto el lunes o el domingo", async ()=>{
      await prep14({vence:"2026-12-31"}); await pag.clock.setSystemTime(new Date("2026-12-28T10:00:00-03:00"));
      const r = {lun: await mira14("2026-12-28"), dom: await mira14("2027-01-03")}; await pag.clock.setSystemTime(new Date(h.RELOJ)); await pag.evaluate(()=>{ FECHA = hoyISO(); });
      act.r714m = r; return {ok: r.lun.usa===400 && r.dom.usa===400, det: r}; });
    for(const [tz, rel] of [["America/Santiago", "2027-04-04T10:00:00-03:00"], ["Asia/Tokyo", h.RELOJ], ["Pacific/Honolulu", h.RELOJ]]){
      await paso(cs, `R7-14 · zona ${tz}${tz==="America/Santiago" ? " (domingo 4-abr-2027, fin del horario de verano)" : ""}: el mismo caso da ${ESP14.usa} g usados`, async ()=>{
        const C = await abre(nav, base, {tz, reloj: rel}); const r = await C.pag.evaluate(([cambio])=>{ __adulto(); __alim({id:"qa-av", nombre:"Avena QA", cat:"Cereales", kcal:380, prot:13}); __precio("qa-av", 2000, 1);
          __receta("qa-r-av", "Avena QA cocida", [{alim:"qa-av", g:100}]); S.prefs.franjas = ["Almuerzo"]; S.plan = {}; for(let d=0; d<7; d++) S.plan[d+"|Almuerzo"] = {rec:"qa-r-av", porciones:1}; S.prefs.miembros = [];
          const lun = lunesISO(hoyISO()), vence = F3.sumaDias(lun, 2); S.despensa = [{id:"qa-lote-av", alim:"qa-av", nombre:"Avena QA", cantidad:500, unidad:"g", verificado:true, vence}]; FECHA = hoyISO(); COMPRA_MEMO = null;
          const mapa = ingredientesSemana(), t = tengoEnCasaPara("qa-av", demandasDe("qa-av", mapa["qa-av"])); return {hoy: hoyISO(), lun, usa: t.usaG}; }, [tz]);
        await C.ctx.close(); (act.tz = act.tz || {})[tz] = r; return {ok: r.usa===ESP14.usa, det: r}; }); }
    await paso(cs, "R7-14 · comparar una alternativa (menú barato) no cambia la fecha del plan original ni lo que se cotiza para él", async ()=>{
      await prep14(); const r = await pag.evaluate(()=>{ FECHA = "2027-01-06"; COMPRA_MEMO = null; const plan0 = JSON.stringify(S.plan), f0 = FECHA, c0 = compraEstimadaSemana();
        const alt = {}; for(let d=0; d<7; d++) alt[d+"|Almuerzo"] = {rec:"qa-r-av", porciones:2}; estadoAlternativa({menuBarato:false}, 1000, 0, alt); COMPRA_MEMO = null; const c1 = compraEstimadaSemana();
        return {plan: JSON.stringify(S.plan)===plan0, fecha: FECHA===f0, pend: [c0 && c0.pendiente, c1 && c1.pendiente]}; });
      act.r714alt = r; return {ok: r.plan && r.fecha && r.pend[0]===r.pend[1], det: r}; });

    // ── R7-15 ──
    // Infinity no viaja por JSON: se reemplaza dentro de la página
    const G2 = (o) => pag.evaluate(o=>{ Object.keys(o).forEach(k=>{ if(o[k]==="INF") o[k] = Infinity; }); const r = F3.evaluaGranel(Object.assign({chico:{g:1000, clp:2000}, grande:{g:5000, clp:8000}, requeridoG:1000, consumoDiarioG:100, vidaUtilDias:365, capacidadLibreG:10000, disponible:50000}, o));
      return {conviene: r.conviene, factible: r.factible, dim: r.dimensiones || null, motivo: r.motivo}; }, Object.fromEntries(Object.entries(o).map(([k,v])=>[k, v===Infinity ? "INF" : v])));
    // usable = min(5.000, 1.000 + 100×365) = 5.000 g → equivalente en chicos = 5 × 2.000 = 10.000 > 8.000 → ahorro si se usa = 2.000 (calculado aquí)
    const AH = Math.ceil(Math.min(5000, 1000 + 100*365)/1000)*2000 - 8000;
    const C15 = [
      {n:"sin límite y todos los datos completos → conviene, con ahorro potencial " + AH + " y factibilidad «sin límite»", o:{disponible:Infinity}, ok: r=>r.conviene===true && r.dim && r.dim.factibilidadFinanciera==="sin_limite" && r.dim.ahorroPotencial===AH},
      {n:"sin límite con compras desconocidas o boletas en conflicto (finanzasInciertas) → NO confirmado (ni «sin límite» lo aprueba)", o:{disponible:Infinity, finanzasInciertas:true}, ok: r=>r.conviene===null && r.dim && r.dim.factibilidadFinanciera==="no_verificable" && r.dim.pendientes.length>0},
      {n:"presupuesto cero → no factible", o:{disponible:0}, ok: r=>r.conviene===false && r.factible===false && r.dim.factibilidadFinanciera==="no_factible"},
      {n:"capacidad de almacenamiento cero → no conviene (no cabe lo que sobra)", o:{capacidadLibreG:0}, ok: r=>r.conviene===false && r.dim.capacidad==="insuficiente"},
      {n:"capacidad desconocida → no confirmado", o:{capacidadLibreG:null}, ok: r=>r.conviene===null && r.dim.capacidad==="desconocida"},
      {n:"vida útil desconocida → no confirmado", o:{vidaUtilDias:null}, ok: r=>r.conviene===null && r.dim.vidaUtil===null},
      {n:"consumo habitual desconocido → no confirmado", o:{consumoDiarioG:null}, ok: r=>r.conviene===null && r.dim.demandaFutura===null},
      {n:"más barato por kilo pero sin datos de uso futuro: ventaja de precio SÍ, recomendación NO", o:{consumoDiarioG:null, grande:{g:5000, clp:1900}}, ok: r=>r.conviene===null && r.dim.ventajaPrecio===true},
    ];
    for(const c of C15) await paso(cs, "R7-15 · " + c.n, async ()=>{ const r = await G2(c.o); (act.r715 = act.r715 || {})[c.n] = r; return {ok: !!(r.dim && c.ok(r)), det: r}; });
    // en la app (granelDe): precio vencido, precio futuro, oferta sin condiciones, tienda desactivada, producto incompatible
    const granel = (precios, extra) => pag.evaluate(([ps, ex])=>{ __adulto(); __alim({id:"qa-gr", nombre:"Lentejas QA granel", cat:"Legumbres", kcal:350, prot:24, carb:60, gras:1, fib:10});
      S.prefs.alergias = ex && ex.alergia ? [ex.alergia] : []; S.prefs.sinLimite = true; S.prefs.gastos = []; S.prefs.tiendasOff = ex && ex.off ? [ex.off] : [];
      S.precios = S.precios.filter(p=>p.alim!=="qa-gr").concat(ps.map((p,i)=>Object.assign({id:"qa-gr-"+i, alim:"qa-gr", tipo:"ref", merma:0, mermaTipo:"pct", unidad:"g", fecha: hoyISO()}, p)));
      if(ex && ex.nombreAlergeno) __alim({id:"qa-gr", nombre:"Lentejas QA con maní", cat:"Legumbres", kcal:350, prot:24, carb:60, gras:1, fib:10, alergenos:["maní"]});
      COMPRA_MEMO = null; const g = granelDe("qa-gr", 1000); return g ? {conviene: g.conviene, ofertas: g.excluidos && g.excluidos.ofertaSinCondiciones, grande: g.grande && g.grande.g} : null; }, [precios, extra || null]);
    const P2 = (f1, f2, o2) => [{tienda:"Feria Pinto", precio:2000, cant:1000, fecha:f1}, Object.assign({tienda:"Mayorista QA", precio:8000, cant:5000, fecha:f2}, o2 || {})];
    await paso(cs, "R7-15 · en la app: precio del envase grande VENCIDO (de hace 90 días) o FUTURO (mañana) no se usa para recomendar", async ()=>{
      const r = {vencido: await granel(P2("2027-01-04", "2026-10-06")), futuro: await granel(P2("2027-01-04", "2027-01-05"))}; act.r715f = r;
      return {ok: [r.vencido, r.futuro].every(x=>x==null || x.grande!==5000), det: r}; });
    await paso(cs, "R7-15 · en la app: una OFERTA sin vigencia ni condiciones verificadas se aparta (se informa cuántas)", async ()=>{
      const r = await granel(P2("2027-01-04", "2027-01-04", {oferta:true})); act.r715o = r; return {ok: r==null || (r.grande!==5000), det: r}; });
    await paso(cs, "R7-15 · en la app: producto que no cumple una restricción del hogar (alergia al maní) → no se recomienda comprar más", async ()=>{
      const r = await granel(P2("2027-01-04", "2027-01-04"), {alergia:"maní", nombreAlergeno:true}); act.r715a = r; return {ok: r==null, det: r}; });

    // ── R7-16 ──
    const L = () => {
      const base0 = () => ({id:"qa-lt", alim:"qa-lt-a", nombre:"Arroz QA lote", cantidad:1000, unidad:"g", verificado:true});
      const cp = x => JSON.parse(JSON.stringify(x));
      const consume = (x, g) => { registraConsumo(x, g); return x; };
      const corrige = (x, c) => { const d = Object.assign(cp(x), {cantidad: c}); corrigeCantidadLote(x, d); recalculaLote(d); return d; };
      const out = {};
      // caso central: A corrige 2 veces (1.000 → 900 → 850); B (sin internet) consume 200 g desde la base inicial
      { const ini = consume(base0(), 0.000001); const A = corrige(corrige(cp(ini), 900), 850), B = consume(cp(ini), 200);
        const u1 = uneLote(A, B), u2 = uneLote(B, A); out.central = {A: A.cantidad, u1: u1.cantidad, u2: u2.cantidad, conserva: Object.keys(u1.consumos||{}).length, revisar: !!u1.revisarCantidad}; }
      // consumos simultáneos que exceden lo disponible: 700 + 600 de 1.000 → exceso 300 anotado, por revisar (no se esconde con 0)
      { const ini = consume(base0(), 0.000001), A = consume(cp(ini), 700), B = consume(cp(ini), 600); const u = uneLote(A, B); out.exceso = {cant: u.cantidad, exceso: u.excesoConsumo, revisar: !!u.revisarCantidad}; }
      // correcciones simultáneas (900 y 800 desde la misma base) → las dos versiones se conservan, por revisar
      { const ini = consume(base0(), 0.000001), A = corrige(cp(ini), 900), B = corrige(cp(ini), 800); const u = uneLote(A, B); out.dosCorr = {revisar: u.revisarCantidad, versiones: (u.versionesCantidad||[]).length}; }
      // cambio de unidad (g → kg) y consumo simultáneo → por revisar (no se restan gramos de otra unidad)
      { const ini = consume(base0(), 0.000001), A = (()=>{ const d = Object.assign(cp(ini), {cantidad:1, unidad:"kg"}); corrigeCantidadLote(ini, d); recalculaLote(d); return d; })(), B = consume(cp(ini), 100);
        const u = uneLote(A, B); out.unidad = {revisar: !!u.revisarCantidad, versiones: (u.versionesCantidad||[]).length}; }
      // movimiento al congelador en A + consumo en B → consumo conservado, lugar del congelador
      { const ini = consume(base0(), 0.000001), A = Object.assign(cp(ini), {lugar:"congelador"}), B = consume(cp(ini), 150); const u = uneLote(A, B), u2 = uneLote(B, A); out.cong = {cant: u.cantidad, cant2: u2.cantidad}; }
      // lote agotado en A (consume 1.000) y B consume 50 a la vez → agotado con exceso 50 anotado
      { const ini = consume(base0(), 0.000001), A = consume(cp(ini), 1000), B = consume(cp(ini), 50); const u = uneLote(A, B); out.agotado = {agotado: !!u.agotado, exceso: u.excesoConsumo}; }
      // reutilización accidental de id (otro alimento) → no se mezcla; se conserva el otro y queda por revisar
      { const A = base0(), B = Object.assign(base0(), {alim:"qa-otro", nombre:"Fideos QA"}); const u = uneLote(consume(A, 1), consume(B, 1)); out.id = {alim: u.alim, otro: u.revisarId && u.revisarId.otro && u.revisarId.otro.alim}; }
      // importación repetida (la misma versión dos veces) → idempotente
      { const ini = consume(base0(), 0.000001), A = consume(cp(ini), 100); const u = uneLote(uneLote(A, cp(A)), cp(A)); out.repetida = u.cantidad; }
      // tres generaciones + tercer equipo sin internet que consumió 50 desde la base inicial, unido en distinto orden
      { const ini = consume(base0(), 0.000001); const A = corrige(corrige(corrige(cp(ini), 950), 900), 880), B = consume(cp(ini), 200), C = consume(cp(ini), 50);
        const x = uneLote(uneLote(A, B), C), y = uneLote(C, uneLote(B, A)); out.tres = {x: x.cantidad, y: y.cantidad}; }
      return out; };
    await h.pasoReq(cs, pag, ["corrigeCantidadLote"], "R7-16 · lotes: caso central (A corrige 2 veces 1.000→900→850; B consume 200 desde la base inicial) → el consumo de B se conserva y se resta: 650; igual en los dos órdenes; + excesos, correcciones simultáneas, cambio de unidad, congelador, agotado, id reutilizado, importación repetida y 3 generaciones con un tercer equipo", async ()=>{
      const r = await pag.evaluate(f=>(0,eval)("("+f+")")(), String(L)); act.r716 = r;
      const centro = 850 - 200, tres = 880 - 200 - 50;   // calculados aquí: las correcciones declararon no conocer esos consumos
      const ok = Math.abs(r.central.u1 - centro)<1e-3 && Math.abs(r.central.u2 - centro)<1e-3
        && r.exceso.cant===0 && Math.abs(r.exceso.exceso - 300)<1e-3 && r.exceso.revisar && Array.isArray(r.dosCorr.revisar) && r.dosCorr.versiones===2 && r.unidad.revisar
        && Math.abs(r.cong.cant - 850)<1e-3 && Math.abs(r.cong.cant2 - 850)<1e-3 && r.agotado.agotado && Math.abs(r.agotado.exceso - 50)<1e-3 && r.id.alim==="qa-lt-a" && r.id.otro==="qa-otro"
        && Math.abs(r.repetida - 900)<1e-3 && Math.abs(r.tres.x - tres)<1e-3 && Math.abs(r.tres.y - tres)<1e-3;
      return {ok, det: {esperado: {centro, tres}, ...r}}; });
    await paso(cs, "R7-16 · un lote con la cantidad POR REVISAR no se usa como stock confirmado para la compra", async ()=>{
      const r = await pag.evaluate(()=>{ __adulto(); __alim({id:"qa-av", nombre:"Avena QA", cat:"Cereales", kcal:380, prot:13}); S.despensa = [{id:"qa-lote-rv", alim:"qa-av", nombre:"Avena QA", cantidad:500, unidad:"g", verificado:true, revisarCantidad:[400,500]}];
        const t = tengoEnCasaPara("qa-av", [{fecha: hoyISO(), g: 100}]); return {usa: t.usaG, sinCantidad: t.sinCantidad}; });
      act.r716b = r; return {ok: r.usa===0, det: r}; });

    // ── R7-17 ──
    // receta sintética: 200 g de un alimento de 400 kcal y 20 g de proteína por 100 g → por porción (receta de 2 porciones):
    // 100 g = 400 kcal, 20 g de proteína (calculado aquí, sin usar partePersona ni repartoComida)
    const KC = 400*100/100, PR = 20*100/100;
    const prep17 = (miembros, slot) => pag.evaluate(([ms, s])=>{ __adulto(); __alim({id:"qa-rp", nombre:"Guiso QA", cat:"Legumbres", kcal:400, prot:20, carb:50, gras:10, fib:8});
      S.recetas = S.recetas.filter(x=>x.id!=="qa-r-rp").concat({id:"qa-r-rp", nombre:"Guiso QA reparto", porciones:2, ing:[{alim:"qa-rp", g:200}], pasos:["x"], franja:["Almuerzo"]});
      if(s.ajuste==="__NaN") s.ajuste = NaN; S.prefs.miembros = ms; if(typeof sincronizaHogar==="function") sincronizaHogar(); S.prefs.franjas = ["Almuerzo"]; S.plan = {"0|Almuerzo": Object.assign({rec:"qa-r-rp"}, s)};
      const t = totalesDia(0), v = resumenVivo(null), rp = repartoComida(S.plan["0|Almuerzo"], "Almuerzo");
      return {kcal: Math.round(t.nut.kcal*1000)/1000, prot: Math.round(t.nut.prot*1000)/1000, costoDesc: !!t.costoDesconocido, incompletos: v.datosIncompletos, alcanza: rp.alcanza, asignada: rp.asignada, preparada: rp.preparada, partes: rp.map(x=>[x.id, x.porcion])}; }, [miembros, slot]);
    const YO = {id:"m-yo", titular:true}, NINA = {id:"m-n1", nombre:"Nina QA", edad:8, etapa:"", alergias:[], estilo:"", excluye:[]}, NINO = {id:"m-n2", nombre:"Tomi QA", edad:6, etapa:"", alergias:[], estilo:"", excluye:[]}, ADU = {id:"m-a", nombre:"Ana QA", edad:40, etapa:"", alergias:[], estilo:"", excluye:[]};
    const R17 = [
      {n:"porción NEGATIVA (−2) → 0 nutrientes, costo desconocido, plan con datos incompletos", ms:[], s:{porciones:-2}, ok: r=>r.kcal===0 && r.costoDesc && r.incompletos.some(x=>/porciones/.test(x))},
      {n:"porción DESCONOCIDA («muchas») → 0 nutrientes y datos incompletos", ms:[YO, ADU], s:{porciones:"muchas"}, ok: r=>r.kcal===0 && r.alcanza===null && r.incompletos.some(x=>/porciones/.test(x))},
      {n:"ajuste NEGATIVO (−1) → 0 nutrientes (no negativos) y datos incompletos", ms:[], s:{porciones:1, ajuste:-1}, ok: r=>r.kcal===0 && r.incompletos.some(x=>/porciones/.test(x))},
      {n:"ajuste NaN → 0 nutrientes (no se inventa lo que come) y datos incompletos, igual que un ajuste negativo", ms:[], s:{porciones:1, ajuste:"__NaN"}, ok: r=>r.kcal===0 && r.incompletos.some(x=>/porciones/.test(x))},
      {n:`tres integrantes (tú + 2 niños de 8 y 6) y una preparación INSUFICIENTE (1 porción; necesitan 0,6 + 0,6) → no alcanza, la suma asignada no supera lo preparado, y el plan lo dice`, ms:[YO, NINA, NINO], s:{porciones:1}, ok: r=>r.alcanza===false && r.asignada<=1 && r.kcal===0 && r.incompletos.some(x=>/no alcanza/.test(x))},
      {n:"titular con porción CERO (los 2 protegidos usan las 1,2 porciones) → 0 para el titular, sin nutrientes ficticios", ms:[YO, NINA, NINO], s:{porciones:1.2}, ok: r=>r.kcal===0 && r.alcanza===true && Math.abs(r.asignada - 1.2)<1e-9},
      {n:`comida individual (colación del titular, 1 porción) → ${KC} kcal para el titular, 0 para los demás`, ms:[YO, ADU], s:{porciones:1, individual:true}, ok: r=>r.kcal===KC && r.partes.find(p=>p[0]==="m-a")[1]===0},
      {n:"comida individual IMPORTADA de un integrante que no está en este hogar → no se atribuye al titular; datos incompletos", ms:[YO, ADU], s:{porciones:1, individual:true, para:"m-de-otro-hogar"}, ok: r=>r.kcal===0 && r.incompletos.some(x=>/sin dueño/.test(x))},
      {n:`planificado 0,5 (ajuste) frente a 1 asignado → cuenta lo planificado: ${KC/2} kcal y ${PR/2} g de proteína`, ms:[], s:{porciones:1, ajuste:0.5}, ok: r=>r.kcal===KC/2 && r.prot===PR/2},
    ];
    for(const c of R17) await paso(cs, "R7-17 · " + c.n, async ()=>{ const r = await prep17(c.ms, c.s); (act.r717 = act.r717 || {})[c.n] = r; return {ok: !!c.ok(r), det: r}; });
    await paso(cs, "R7-17 · cambio de integrante DESPUÉS de planificar (se agrega un niño de 8): el reparto se recalcula con el hogar actual y el plan deja de alcanzar si falta comida", async ()=>{
      const a = await prep17([YO, ADU], {porciones:1}); const b = await prep17([YO, ADU, NINA], {porciones:1}); act.r717c = {a, b};
      return {ok: a.alcanza===true && b.alcanza===true && b.partes.find(p=>p[0]==="m-n1")[1]===0.6 && Math.abs(b.kcal - KC*0.2)<1e-6, det: {a, b, esperadoTitular: KC*(1-0.6)/2}}; });
    if(errores.length) cs.push(chk("sin errores de página", false, errores.slice(0,3)));
    await ctx.close(); return {checks: cs, actual: act};
  }};
};
