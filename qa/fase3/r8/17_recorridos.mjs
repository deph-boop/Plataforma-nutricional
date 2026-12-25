// Bloque H, punto 9: RECORRIDOS COMPLETOS de usuario con funciones existentes (sin pantallas nuevas). Cada recorrido es
// una sucesión de pasos sobre el MISMO estado, con recargas y sincronizaciones reales; se comprueba persistencia, cálculos,
// restricciones y estado final. El recorrido falla si falla UN paso (queda anotado cuál). Esperados calculados AQUÍ.
export default h => {
  const {abre, recarga, chk, paso, espera, sync, dosEquipos, equipoNuevo, cierra, ronda, clic} = h;
  // un paso que necesita una función que la versión probada NO tiene queda AUSENTE (no FAIL); el recorrido es FAIL si un
  // paso falla, AUSENTE si ninguno falla pero alguno no existe, PASS si todos pasan
  const falta = e => (String(e && e.message).match(/ReferenceError: (\w+) is not defined/) || [])[1] || null;
  const corre = async (pasos, nombre, fn) => { const t = {nombre, ok: true}; try{ const v = await fn(); t.ok = !!v.ok; t.det = v.det; }
    catch(e){ const f = falta(e); t.ok = f ? null : false; t.det = f ? "AUSENTE: no existe " + f : "excepción: " + String(e.message).slice(0, 300); } pasos.push(t); return t.ok; };
  const resumen = ps => { const fallan = ps.filter(p=>p.ok===false), aus = ps.filter(p=>p.ok===null);
    if(!fallan.length && aus.length) return {ok: null, det: "AUSENTE: " + aus.map(p=>p.nombre + " (" + p.det + ")").join(" · ")};
    return {ok: ps.length > 0 && !fallan.length, det: {fallan: fallan.map(p=>p.nombre), ausentes: aus.map(p=>p.nombre), pasos: ps}}; };
  const recorrido = async (cs, nombre, fn) => { try{ const r = await fn(); cs.push(chk(nombre, r.ok, r.det)); }
    catch(e){ const f = falta(e); cs.push(chk(nombre, f ? null : false, f ? "AUSENTE: la versión probada no tiene " + f : "error: " + String(e.message).split("\n")[0].slice(0, 400))); } };
  const FIN = () => { COMPRA_MEMO = null; const f = finanzasSemana(); return {estado: f.estado, exacto: f.exacto, pag: f.pagosConfirmados, pend: f.pendiente, saldo: f.saldo, exceso: f.excesoMin || 0, max: maxSemana()}; };
  return {
  async "REC-R8"(nav, base){
    const cs = [], act = {};
    // ── 1 · adulto con presupuesto mensual ──
    cs.push(chk("recorrido 1 · paso «registra ingresos disponibles»: la app no tiene registro de ingresos; no se agrega (prohibido añadir funcionalidades en esta ronda)", null, "AUSENTE: no existe la función de ingresos"));
    await recorrido(cs, "recorrido 1 · adulto con presupuesto MENSUAL: define presupuesto y reserva del mes → planifica → consulta precios → registra una compra → modifica una receta → comprueba el saldo (con recarga) → cambia de mes", async ()=>{
      const {ctx, pag} = await abre(nav, base); const ps = [];
      // enero 2027: 3.100 × 31 = 96.100 con reserva 10 % → 2.790 por día → 19.530 la semana (lun 4 – dom 10); febrero: 2.800 × 28 = 78.400 sin reserva → 19.600
      const ENE = {monto: 3100*31, reserva: 10, semana: 7*Math.round(3100*0.9)}, FEB = {monto: 2800*28, reserva: 0, semana: 7*2800};
      await corre(ps, "define presupuesto y reserva del mes", ()=>pag.evaluate(([E, F])=>{ __semana20(); __precio("qa-k", 5000, 1); S.prefs.presMeses = {"2027-01": {monto: E.monto, reserva: E.reserva}, "2027-02": {monto: F.monto, reserva: F.reserva}};
        const m = maxSemanaDesdeMeses(lunesISO(FECHA)); S.prefs.presupuesto = m.monto; S.prefs.presOrigen = {tipo:"meses", lunes: lunesISO(FECHA), partes: m.partes, monto: m.monto}; guardar("prefs","plan","alimentos","recetas","precios","compras"); revalidaPlan("qa");
        const f = (COMPRA_MEMO = null, finanzasSemana()); return {ok: m.monto===E.semana && reservaSemanal()===0 && maxSemana()===E.semana, det: {max: m.monto, esperado: E.semana, rs: reservaSemanal()}}; }, [ENE, FEB]));
      await corre(ps, "planifica: 7 almuerzos × 140 g = 980 g → 1 envase de 1 kg a $5.000 pendiente", ()=>pag.evaluate(()=>{ const c = (COMPRA_MEMO = null, compraEstimadaSemana()); return {ok: c && c.pendiente===5000, det: {pend: c && c.pendiente}}; }));
      await corre(ps, "consulta precios: la opción de compra para 980 g cuesta $5.000", ()=>pag.evaluate(()=>{ const o = opcionesCompra("qa-k", 980); return {ok: o.some(x=>x.costo===5000), det: o.map(x=>({t: x.tienda, c: x.costo}))}; }));
      await corre(ps, "registra una compra (boleta $4.800): pagado 4.800 + pendiente 5.000 = 9.800 → saldo 19.530 − 9.800 = 9.730, exacto", ()=>pag.evaluate(E=>{ registraGasto({fecha: hoyISO(), tienda:"QA", monto:4800, origen:"boleta", ref:"boleta|REC1|1", boleta:{clave:"boleta|REC1|1"}, historial:[]}); guardar("prefs");
        COMPRA_MEMO = null; const f = finanzasSemana(); return {ok: f.pagosConfirmados===4800 && f.pendiente===5000 && f.saldo===E.semana - 9800 && f.estado==="dentro" && f.exacto===true, det: {pag: f.pagosConfirmados, pend: f.pendiente, saldo: f.saldo, estado: f.estado}}; }, ENE));
      await corre(ps, "modifica la receta (140 → 300 g): 2.100 g → 3 envases = $15.000 pendiente → 19.800 > 19.530: excede en 270", ()=>pag.evaluate(E=>{ const r = receta("qa-rk"); r.ing[0].g = 300; guardar("recetas"); revalidaPlan("qa"); COMPRA_MEMO = null;
        const f = finanzasSemana(); return {ok: f.pendiente===15000 && f.estado==="excede" && f.excesoMin===4800 + 15000 - E.semana, det: {pend: f.pendiente, estado: f.estado, exceso: f.excesoMin}}; }, ENE));
      await recarga(pag);
      await corre(ps, "comprueba el saldo después de recargar: mismos valores (pagado 4.800, pendiente 15.000, excede 270)", ()=>pag.evaluate(()=>{ COMPRA_MEMO = null; const f = finanzasSemana(); return {ok: f.pagosConfirmados===4800 && f.pendiente===15000 && f.excesoMin===270, det: {pag: f.pagosConfirmados, pend: f.pendiente, exceso: f.excesoMin}}; }));
      await pag.clock.setSystemTime(new Date("2027-02-01T10:00:00-03:00"));
      await corre(ps, "cambia de mes (lunes 1-feb): el máximo es el de febrero (19.600, sin reserva), la boleta de enero NO cuenta en esta semana pero sigue en el historial", ()=>pag.evaluate(F=>{ FECHA = hoyISO(); COMPRA_MEMO = null; const f = finanzasSemana();
        return {ok: maxSemana()===F.semana && f.pagosConfirmados===0 && gastos().some(g=>g.ref==="boleta|REC1|1" && g.fecha==="2027-01-04"), det: {max: maxSemana(), pag: f.pagosConfirmados}}; }, FEB));
      await ctx.close(); act.r1 = ps; return resumen(ps); });

    // ── 2 · hogar con alergias (dos equipos) ──
    await recorrido(cs, "recorrido 2 · hogar con ALERGIAS: restricciones individuales → selecciona recetas → revisa etiquetas (trazas) → compara supermercados → intenta sustituir → sincroniza a otro equipo → corrige una composición en conflicto", async ()=>{
      const ps = [];
      const prep = () => { S.prefs.alergias = ["leche"]; S.prefs.miembros = [{id:"m-yo", titular:true}, {id:"m-ana", nombre:"Ana QA", edad:34, etapa:"", alergias:["maní"], estilo:"", excluye:[]}]; if(typeof sincronizaHogar==="function") sincronizaHogar();
        /* 13.ª ronda (R12-02): alimentos básicos con referencia de tabla (fdc:): sin ella, «Arroz QA j2» es de composición desconocida */
        __alim({id:"qa-j2-arroz", ref:"fdc:qa-j2-arroz", nombre:"Arroz QA j2", cat:"Cereales", kcal:360, prot:7}); __alim({id:"qa-j2-avena", ref:"fdc:qa-j2-avena", nombre:"Avena QA j2", cat:"Cereales", kcal:380, prot:13});
        __alim({id:"qa-j2-mani", ref:"fdc:qa-j2-mani", nombre:"Maní QA j2", cat:"Cereales", kcal:590, prot:26}); __alim({id:"qa-j2-leche", ref:"fdc:qa-j2-leche", nombre:"Leche QA j2", cat:"Lácteos", kcal:60, prot:3});
        __alim({id:"qa-j2-gal", nombre:"Galletas QA j2", cat:"Cereales", kcal:450, prot:6, ingredientes:["harina de avena","azúcar"], alerg:"", trazas:"maní"});
        __precio("qa-j2-arroz", 1500, 1); S.precios.push({id:"qa-j2-p2", alim:"qa-j2-arroz", tienda:"Jumbo", tipo:"pag", precio:1990, cant:1, unidad:"kg", fecha: hoyISO()});
        __receta("qa-j2-r1", "Arroz QA j2", [{alim:"qa-j2-arroz", g:80}]); __receta("qa-j2-r2", "Arroz con leche QA j2", [{alim:"qa-j2-arroz", g:60}, {alim:"qa-j2-leche", g:200}]);
        __receta("qa-j2-r3", "Arroz con maní QA j2", [{alim:"qa-j2-arroz", g:60}, {alim:"qa-j2-mani", g:20}]); __receta("qa-j2-r4", "Galletas QA j2", [{alim:"qa-j2-gal", g:40}]); };
      const E = await dosEquipos(nav, base, prep), {A, B} = E;
      const sel = p => p.evaluate(()=>Object.fromEntries(["qa-j2-r1","qa-j2-r2","qa-j2-r3","qa-j2-r4"].map(id=>[id, compatibilidad(receta(id)).ok])));
      await corre(ps, "restricciones individuales + selección de recetas: solo «Arroz» es apta (leche del titular, maní de Ana, trazas de maní en las galletas)", async ()=>{ const r = await sel(A.pag);
        return {ok: r["qa-j2-r1"]===true && r["qa-j2-r2"]===false && r["qa-j2-r3"]===false && r["qa-j2-r4"]===false, det: r}; });
      await corre(ps, "compara supermercados: para 1 kg de arroz aparecen Feria $1.500 y Jumbo $1.990, ordenadas de la más barata a la más cara", ()=>A.pag.evaluate(()=>{ const o = opcionesCompra("qa-j2-arroz", 1000).map(x=>({t: x.tienda, c: x.costo}));
        return {ok: o.length===2 && o[0].c===1500 && o[1].c===1990, det: o}; }));
      await corre(ps, "intenta sustituir el arroz: ninguna alternativa propuesta tiene maní ni trazas de maní", ()=>A.pag.evaluate(()=>{ const s = sustitutos("qa-j2-arroz", 80).map(x=>x.b.id); return {ok: !s.includes("qa-j2-mani") && !s.includes("qa-j2-gal"), det: s}; }));
      await corre(ps, "sincroniza al otro equipo: B tiene las restricciones de los dos integrantes y la misma selección", async ()=>{ const r = await sel(B.pag), al = await B.pag.evaluate(()=>restriccionesHogar().flatMap(q=>q.alergias).sort());
        return {ok: r["qa-j2-r1"]===true && r["qa-j2-r3"]===false && r["qa-j2-r4"]===false && al.includes("maní") && al.includes("leche"), det: {r, al}}; });
      await A.pag.evaluate(()=>{ alimento("qa-j2-avena").trazas = "maní"; guardar("alimentos"); }); await B.pag.evaluate(()=>{ alimento("qa-j2-avena").kcal = 390; guardar("alimentos"); });
      await ronda([A.pag, B.pag, A.pag, B.pag]);
      await corre(ps, "composición en conflicto (A anota trazas de maní a la avena, B cambia sus calorías a la vez): en los dos equipos la avena queda incompatible para maní (seguridad, no el último que escribió)", async ()=>{
        const f = p => p.evaluate(()=>compatibilidad({ing:[{alim:"qa-j2-avena", g:1}], pasos:[]}).ok); const a = await f(A.pag), b = await f(B.pag); return {ok: a===false && b===false, det: {A: a, B: b}}; });
      await cierra(A, B); act.r2 = ps; return resumen(ps); });

    // ── 3 · hogar con integrantes protegidos ──
    await recorrido(cs, "recorrido 3 · hogar con PROTEGIDOS (niño de 8, adulta embarazada): comidas compartidas → porciones individuales → cambios de perfil → plan guardado → importación → recarga → sincronización; sin metas indebidas ni restricciones perdidas", async ()=>{
      const ps = [];
      const prep = () => { __semana20(); S.prefs.miembros = [{id:"m-yo", titular:true}, {id:"m-tomi", nombre:"Tomi QA", edad:8, etapa:"", alergias:["huevo"], estilo:"", excluye:[]}, {id:"m-sofi", nombre:"Sofía QA", edad:31, etapa:"embarazo", alergias:[], estilo:"", excluye:[]}];
        if(typeof sincronizaHogar==="function") sincronizaHogar(); for(let d=0; d<7; d++) S.plan[d+"|Almuerzo"].porciones = 2.6; };
      const E = await dosEquipos(nav, base, prep), {A, B} = E;
      const mira = p => p.evaluate(()=>({prot: protegidosHogar().map(m=>m.id).sort(), al: restriccionesHogar().flatMap(q=>q.alergias).sort(), metas: metas().kcal, seguro: metas().seguro,
        rep: repartoComida(S.plan["0|Almuerzo"], "Almuerzo").map(x=>({id: x.id, porcion: Math.round(x.porcion*100)/100, falta: x.falta ?? null}))}));
      await corre(ps, "comidas compartidas y porciones individuales: 2,6 porciones → Tomi 0,6 y Sofía 1 completas (protegidos primero), el titular 1", async ()=>{ const r = await mira(A.pag);
        const p = Object.fromEntries(r.rep.map(x=>[x.id, x.porcion])); return {ok: r.prot.join()==="m-sofi,m-tomi" && p["m-tomi"]===0.6 && p["m-sofi"]===1 && p["m-yo"]===1, det: r}; });
      await corre(ps, "cambios de perfil: Tomi cumple 9 y el titular cambia el presupuesto → siguen protegidos; el titular adulto conserva metas; nadie protegido recibe metas automáticas", ()=>A.pag.evaluate(()=>{ S.prefs.miembros.find(m=>m.id==="m-tomi").edad = 9; S.prefs.presupuesto = 31000; guardar("prefs");
        const pr = protegidosHogar().map(m=>m.id).sort(); return {ok: pr.join()==="m-sofi,m-tomi" && metas().kcal > 0, det: {pr, kcal: metas().kcal}}; }));
      await corre(ps, "plan guardado: se guarda la semana; luego Tomi agrega alergia a «trigo»; usar la semana guardada con una receta de pan NO la pone en el plan", ()=>A.pag.evaluate(()=>{
        __alim({id:"qa-j3-pan", nombre:"Pan QA j3", cat:"Cereales", kcal:260, prot:9}); __receta("qa-j3-rp", "Pan QA j3", [{alim:"qa-j3-pan", g:80}]); S.plan["1|Almuerzo"] = {rec:"qa-j3-rp", porciones:2.6}; guardaSemana();
        S.prefs.miembros.find(m=>m.id==="m-tomi").alergias.push("trigo"); guardar("prefs"); const w = semanasG()[0]; const b = document.querySelector(`[data-sem-usa="${w.id}"]`);
        S.plan = {}; ir("semana"); render(); const btn = document.querySelector(`[data-sem-usa="${w.id}"]`); if(btn){ btn.click(); const si = document.querySelector("#cf-si"); if(si) si.click(); }
        const pan = Object.values(S.plan).some(s=>s && s.rec==="qa-j3-rp"); return {ok: !!btn && !pan, det: {boton: !!btn, panEnPlan: pan, comidas: Object.keys(S.plan).length}}; }));
      // importación de un respaldo ANTIGUO (sin las protecciones de hoy): no se pierden
      const viejo = JSON.stringify({datos: {perfil: {edad:30, sexo:"H", estatura:175, peso:72, actividad:1.375, objetivo:"mantener"}, prefs: {miembros:[{id:"m-yo", titular:true}, {id:"m-tomi", nombre:"Tomi QA", edad:9, etapa:"", alergias:[], estilo:"", excluye:[]}], alergias:[]}}});
      await A.pag.evaluate(()=>{ ir("perfil"); render(); }); await espera(200);
      await A.pag.setInputFiles("#archivo-import", {name:"viejo.json", mimeType:"application/json", buffer: Buffer.from(viejo)}); await A.pag.waitForSelector("#cf-si", {timeout:5000}); await clic(A.pag, "#cf-si"); await espera(500);
      await corre(ps, "importación de un respaldo antiguo sin alergias: Tomi conserva huevo y trigo; Sofía (embarazo) no desaparece como protegida", async ()=>{ const r = await mira(A.pag);
        return {ok: r.al.includes("huevo") && r.al.includes("trigo") && r.prot.includes("m-tomi") && r.prot.includes("m-sofi"), det: r}; });
      await recarga(A.pag);
      await corre(ps, "recarga: lo mismo", async ()=>{ const r = await mira(A.pag); return {ok: r.al.includes("huevo") && r.al.includes("trigo") && r.prot.includes("m-sofi"), det: r}; });
      await ronda([A.pag, B.pag, A.pag, B.pag]);
      await corre(ps, "sincronización: el otro equipo tiene los dos protegidos y las alergias huevo + trigo", async ()=>{ const r = await mira(B.pag); return {ok: r.al.includes("huevo") && r.al.includes("trigo") && r.prot.join()==="m-sofi,m-tomi", det: r}; });
      await cierra(A, B); act.r3 = ps; return resumen(ps); });

    // ── 4 · congelador e inventario (dos equipos) ──
    await recorrido(cs, "recorrido 4 · CONGELADOR e inventario: compra anticipada → lotes con fechas distintas → reservas → consumo parcial → corrección de cantidad → consumo en otro equipo → agotamiento → revisión de un conflicto", async ()=>{
      const ps = [];
      const prep = () => { __adulto(); __alim({id:"qa-j4", nombre:"Pollo QA j4", cat:"Carnes", kcal:165, prot:31});
        const lun = lunesISO(FECHA); S.despensa = [{id:"qa-j4-a", alim:"qa-j4", nombre:"Pollo QA j4", cantidad:500, unidad:"g", verificado:true, vence: F3.sumaDias(lun, 2), lugar:"congelador"},
          {id:"qa-j4-b", alim:"qa-j4", nombre:"Pollo QA j4", cantidad:400, unidad:"g", verificado:true, vence: F3.sumaDias(lun, 20), desde: F3.sumaDias(lun, 3), lugar:"congelador"}]; };
      const E = await dosEquipos(nav, base, prep), {A, B} = E;
      await corre(ps, "compra anticipada y lotes con fechas distintas: el lunes solo sirve el lote A (500 g); el sábado (A vencido) solo el lote B, que ya llegó (400 g)", ()=>A.pag.evaluate(()=>{ const lun = lunesISO(FECHA);
        const t = tengoEnCasaPara("qa-j4", [{fecha: lun, g: 900, ref:"lu"}, {fecha: F3.sumaDias(lun, 5), g: 900, ref:"sa"}]); const u = r => t.pasos.filter(p=>p.ref===r).reduce((a, p)=>a + p.usaG, 0);
        return {ok: u("lu")===500 && u("sa")===400, det: {lu: u("lu"), sa: u("sa")}}; }));
      await corre(ps, "reservas: con 300 g del lote A reservados, cocinar 400 g usa solo 200 g de A (lo reservado no se toca)", ()=>A.pag.evaluate(()=>{ const a = S.despensa.find(x=>x.id==="qa-j4-a"); a.reservadoG = 300;
        const r = descuentaReceta({ing:[{alim:"qa-j4", g:400}]}, 1, lunesISO(FECHA)); const c = a.cantidad; a.reservadoG = 0; guardar("despensa"); return {ok: Math.abs(c - 300) < 1e-6, det: {quedaA: c, r}}; }));
      await ronda([A.pag, B.pag]);
      await corre(ps, "consumo parcial en A (100 g) y en B (50 g) del mismo lote, sin verse: al sincronizar quedan 150 g menos en los dos (300 → 150), cada consumo una vez", async ()=>{
        await A.pag.evaluate(()=>{ registraConsumo(S.despensa.find(x=>x.id==="qa-j4-a"), 100); guardar("despensa"); }); await B.pag.evaluate(()=>{ registraConsumo(S.despensa.find(x=>x.id==="qa-j4-a"), 50); guardar("despensa"); });
        await ronda([A.pag, B.pag, A.pag, B.pag]); const f = p => p.evaluate(()=>{ const x = S.despensa.find(l=>l.id==="qa-j4-a"); return x && {c: x.cantidad, n: Object.keys(x.consumos||{}).length}; });
        const a = await f(A.pag), b = await f(B.pag); return {ok: a && b && a.c===150 && b.c===150 && a.n===b.n, det: {A: a, B: b}}; });
      await corre(ps, "corrección de cantidad en A (lote B: 400 → 350) y consumo de 30 g en B a la vez: gana la corrección MÁS el consumo de B → 320 en los dos", async ()=>{
        await A.pag.evaluate(()=>{ const x = S.despensa.find(l=>l.id==="qa-j4-b"), d = Object.assign({}, x, {cantidad:350}); const i = S.despensa.indexOf(x); S.despensa[i] = corrigeCantidadLote(x, d); guardar("despensa"); });
        await B.pag.evaluate(()=>{ registraConsumo(S.despensa.find(l=>l.id==="qa-j4-b"), 30); guardar("despensa"); }); await ronda([A.pag, B.pag, A.pag, B.pag]);
        const f = p => p.evaluate(()=>{ const x = S.despensa.find(l=>l.id==="qa-j4-b"); return x && x.cantidad; }); const a = await f(A.pag), b = await f(B.pag); return {ok: a===320 && b===320, det: {A: a, B: b}}; });
      await corre(ps, "agotamiento: consumir los 150 g restantes del lote A deja 0 y «agotado», en los dos equipos", async ()=>{
        await B.pag.evaluate(()=>{ registraConsumo(S.despensa.find(l=>l.id==="qa-j4-a"), 150); guardar("despensa"); }); await ronda([B.pag, A.pag]);
        const f = p => p.evaluate(()=>{ const x = S.despensa.find(l=>l.id==="qa-j4-a"); return x && {c: x.cantidad, ag: !!x.agotado}; }); const a = await f(A.pag), b = await f(B.pag); return {ok: a.c===0 && a.ag && b.c===0 && b.ag, det: {A: a, B: b}}; });
      await corre(ps, "conflicto: A y B corrigen el lote B a la vez con cantidades distintas (300 / 280): no se elige solo; queda «por revisar» con las dos cantidades y no cuenta como stock confirmado", async ()=>{
        const cor = c => p => p.evaluate(c=>{ const x = S.despensa.find(l=>l.id==="qa-j4-b"), i = S.despensa.indexOf(x); S.despensa[i] = corrigeCantidadLote(x, Object.assign({}, x, {cantidad:c})); guardar("despensa"); }, c);
        await cor(300)(A.pag); await cor(280)(B.pag); await ronda([A.pag, B.pag, A.pag, B.pag]);
        const f = p => p.evaluate(()=>{ const x = S.despensa.find(l=>l.id==="qa-j4-b"); const t = tengoEnCasaPara("qa-j4", [{fecha: F3.sumaDias(lunesISO(FECHA), 5), g: 100, ref:"x"}]); return {rev: x.revisarCantidad || null, usa: t.usaG}; });
        const a = await f(A.pag), b = await f(B.pag); return {ok: [a, b].every(x=>x.rev && x.rev.includes(280) && x.rev.includes(300) && x.usa===0), det: {A: a, B: b}}; });
      await cierra(A, B); act.r4 = ps; return resumen(ps); });

    // ── 5 · boletas y precios reales ──
    await recorrido(cs, "recorrido 5 · BOLETAS: compra estimada → precio pagado distinto → pago parcial → compromiso pendiente → boleta duplicada → corrección → anulación → restauración → cambio de mes", async ()=>{
      const {ctx, pag} = await abre(nav, base); const ps = [];
      await pag.evaluate(()=>{ __semana20(); __precio("qa-k", 5000, 1); S.prefs.presupuesto = 30000; S.prefs.reserva = 0; S.compras = {marcados:[], quitados:[], compromisos:[]}; guardar("plan","prefs","compras","alimentos","recetas","precios"); revalidaPlan("qa"); });
      await corre(ps, "compra estimada: 1 envase de $5.000 pendiente; saldo 25.000", ()=>pag.evaluate(F=>{ const f = (0,eval)("("+F+")")(); return {ok: f.pend===5000 && f.saldo===25000 && f.exacto, det: f}; }, String(FIN)));
      await corre(ps, "precio pagado distinto: lo marco comprado (compromiso $5.000) y la boleta dice $5.600 → pagado 5.600, pendiente 0, saldo 24.400; queda anotada la diferencia +600", ()=>pag.evaluate(F=>{
        /* 14.ª ronda (R13-AUD B.8): marcar «comprado» en la app crea también el LOTE en la despensa (compraADespensa); sin lote la compra no cuenta como stock */ const c = creaCompromiso("qa-k", 1000, 5000, "marcado"); { const d = compraADespensa("qa-k", 1000); if(d) c.lote = d.id; guardar("despensa"); } S.compras.marcados = ["qa-k"]; aplicaBoleta({idB:{clave:"boleta|REC5|1"}, fecha: hoyISO(), tienda:"QA", monto:5600, lineas:[]}, "nueva", null); vinculaPagoComp(c.id, "boleta|REC5|1"); guardar("prefs","compras");
        const f = (0,eval)("("+F+")")(), e = estadoPagoCompromiso(c); window.__c5 = c.id; return {ok: f.pag===5600 && f.saldo===24400 && e==="pagado", det: {f, e}}; }, String(FIN)));
      await corre(ps, "pago parcial + compromiso pendiente: otro producto marcado ($8.000) con un pago de $3.000 → el compromiso queda «parcial» y sigue contando lo que falta (5.000): saldo 30.000 − 5.600 − 3.000 − 5.000 = 16.400", ()=>pag.evaluate(F=>{
        __alim({id:"qa-j5", nombre:"Aceite QA j5", cat:"Aceites", kcal:900, prot:0}); const c = creaCompromiso("qa-j5", 1000, 8000, "marcado"); S.compras.marcados.push("qa-j5");
        registraGasto({fecha: hoyISO(), tienda:"QA", monto:3000, origen:"manual", ref:"pago|REC5|P", historial:[]}); vinculaPagoComp(c.id, "pago|REC5|P"); guardar("prefs","compras"); const f = (0,eval)("("+F+")")();
        return {ok: estadoPagoCompromiso(c)==="parcial" && f.saldo===16400, det: {e: estadoPagoCompromiso(c), f}}; }, String(FIN)));
      await corre(ps, "boleta duplicada (la misma boleta otra vez): no se suma; queda anotada como repetida", ()=>pag.evaluate(F=>{ const ok = registraGasto({fecha: hoyISO(), tienda:"QA", monto:5600, origen:"boleta", ref:"boleta|REC5|1", boleta:{clave:"boleta|REC5|1"}, historial:[]}); guardar("prefs");
        const f = (0,eval)("("+F+")")(); return {ok: ok===false && f.saldo===16400 && (S.prefs.gastosRepetidos||[]).some(x=>x.ref==="boleta|REC5|1"), det: {ok, f}}; }, String(FIN)));
      await corre(ps, "corrección: la boleta era $5.400 → pagado baja 200, saldo 16.600; el historial guarda la corrección", ()=>pag.evaluate(F=>{ const g = gastos().find(x=>x.ref==="boleta|REC5|1");
        aplicaBoleta({idB:{clave:"boleta|REC5|1"}, fecha: hoyISO(), tienda:"QA", monto:5400, lineas:[]}, "correccion", {id: g.id}); guardar("prefs"); const f = (0,eval)("("+F+")")();
        return {ok: f.saldo===16600 && g.monto===5400 && (g.historial||[]).some(e=>e.tipo==="corrección"), det: {f, monto: g.monto}}; }, String(FIN)));
      await corre(ps, "anulación: la boleta deja de contar; su compromiso de $5.000 vuelve a contar como por revisar → no «dentro» exacto", ()=>pag.evaluate(F=>{ anulaGasto(gastos().find(x=>x.ref==="boleta|REC5|1").id, true); guardar("prefs");
        const f = (0,eval)("("+F+")")(); return {ok: f.pag===3000 && f.exacto===false, det: f}; }, String(FIN)));
      await recarga(pag);
      await corre(ps, "restauración (después de recargar), dos veces: vuelve a contar UNA vez → saldo 16.600 de nuevo", ()=>pag.evaluate(F=>{ const id = gastos().find(x=>x.ref==="boleta|REC5|1").id; const a = anulaGasto(id, false), b = anulaGasto(id, false); guardar("prefs");
        const f = (0,eval)("("+F+")")(); return {ok: a===true && b===false && f.saldo===16600 && f.pag===8400, det: {a, b, f}}; }, String(FIN)));
      await pag.clock.setSystemTime(new Date("2027-02-01T10:00:00-03:00"));
      await corre(ps, "cambio de mes: en la semana del 1-feb no hay pagos de enero; las boletas siguen en el historial con su fecha", ()=>pag.evaluate(()=>{ FECHA = hoyISO(); COMPRA_MEMO = null; const f = finanzasSemana();
        return {ok: f.pagosConfirmados===0 && gastos().filter(g=>g.fecha==="2027-01-04").length===2, det: {pag: f.pagosConfirmados}}; }));
      await ctx.close(); act.r5 = ps; return resumen(ps); });

    // ── 6 · dos usuarios en el mismo teléfono ──
    await recorrido(cs, "recorrido 6 · DOS USUARIOS en el mismo teléfono: A entra y anota → deja cambios sin sincronizar → sale → B entra y modifica → A vuelve y recupera lo suyo; nada de A visible ni modificable desde B", async ()=>{
      const ps = [], DB = h.d1Memoria(); const P = await abre(nav, base); await h.conServidorSync(P.ctx, DB); await h.ayuda7(P.pag);
      const cA = h.nuevoCod(), cB = h.nuevoCod();
      // los cambios de cuenta van POR
      // LA INTERFAZ (Sincronizar → Desconectar → escribir el código → «Usar código»), lo mismo que haría la persona
      const entra = async c => { const p = P.pag; await p.evaluate(()=>modalSync()); await espera(150);
        if(await p.locator("#sy-sale").count()){ await clic(p, "#sy-sale"); await clic(p, "#cf-si"); await espera(150); await p.evaluate(()=>modalSync()); await espera(150); }
        await p.fill("#sy-cod", c); await clic(p, "#sy-usa");
        await p.waitForFunction(()=>{ const m = document.querySelector("#modal"); return m && /Equipo conectado|⚠/.test(m.textContent); }, null, {timeout:15000}).catch(()=>{});
        await p.evaluate(()=>{ if(typeof cierraModal==="function") cierraModal(); }); await espera(300); };
      const foto = () => P.pag.evaluate(()=>({pres: S.prefs.presupuesto, al: (S.prefs.alergias||[]).slice().sort(), gastos: gastos().map(g=>g.tienda).sort(), dueno: typeof DUENO!=="undefined" ? DUENO : null}));
      // la cuenta de B ya existe (B la creó en su propio teléfono): el teléfono compartido solo la usa con su código
      { const L = await abre(nav, base); await h.conServidorSync(L.ctx, DB);
        await L.pag.evaluate(c=>{ __adulto(); S.prefs.presupuesto = 52000; S.prefs.alergias = ["soya"]; registraGasto({fecha: hoyISO(), tienda:"Tienda de B", monto:2000, origen:"manual", ref:"qa-j6-b", historial:[]}); guardar("perfil","prefs");
          if(typeof adoptaLocal==="function") adoptaLocal(duenoDeCodigo(c)); SYNC = {codigo:c}; SYNC_GEN++; guardaSync(); }, cB); await espera(300); await sync(L.pag); await espera(300); await sync(L.pag); await L.ctx.close(); }
      const servB = async () => { const L = await abre(nav, base); await h.conServidorSync(L.ctx, DB);
        await L.pag.evaluate(c=>{ SYNC = {codigo:c, inicial:true}; SYNC_GEN++; guardaSync(); }, cB); await sync(L.pag); const f = await L.pag.evaluate(()=>({pres: S.prefs.presupuesto, al: S.prefs.alergias, gastos: gastos().map(g=>g.tienda)})); await L.ctx.close(); return f; };
      await P.pag.evaluate(c=>{ __adulto(); S.prefs.presupuesto = 41000; S.prefs.alergias = ["maní"]; S.prefs.gastos = []; registraGasto({fecha: hoyISO(), tienda:"Tienda de A", monto:4000, origen:"manual", ref:"qa-j6-a", historial:[]}); guardar("perfil","prefs");
        if(typeof adoptaLocal==="function") adoptaLocal(duenoDeCodigo(c)); SYNC = {codigo:c}; SYNC_GEN++; guardaSync(); }, cA);
      await espera(300); await sync(P.pag); await espera(300); await sync(P.pag);
      await P.pag.evaluate(()=>{ S.prefs.presupuesto = 41500; guardar("prefs"); });   // cambio pendiente (sin sincronizar)
      await entra(cB); await sync(P.pag);
      await corre(ps, "B entra (por la interfaz): ve lo suyo (52.000, soya, su gasto) y nada de A (presupuesto, alergia ni gasto)", async ()=>{ const f = await foto();
        return {ok: f.pres===52000 && f.al.join()==="soya" && f.gastos.includes("Tienda de B") && !f.al.includes("maní") && !f.gastos.includes("Tienda de A"), det: f}; });
      await P.pag.evaluate(()=>{ S.prefs.presupuesto = 52500; registraGasto({fecha: hoyISO(), tienda:"Tienda de B 2", monto:1500, origen:"manual", ref:"qa-j6-b2", historial:[]}); guardar("prefs"); });
      await espera(300); await sync(P.pag);
      await corre(ps, "B modifica y sincroniza: el servidor de B tiene el cambio de B y nada de A", async ()=>{ const f = await servB();
        return {ok: f.pres===52500 && f.gastos.includes("Tienda de B 2") && !f.al.includes("maní") && !f.gastos.includes("Tienda de A"), det: f}; });
      await entra(cA); await sync(P.pag);
      await corre(ps, "A vuelve (por la interfaz): recupera lo suyo, incluido el cambio que no alcanzó a sincronizar (41.500); nada de B", async ()=>{ const f = await foto();
        return {ok: f.pres===41500 && f.al.join()==="maní" && f.gastos.includes("Tienda de A") && !f.gastos.some(x=>/Tienda de B/.test(x)), det: f}; });
      await recarga(P.pag);
      await corre(ps, "después de recargar sigue en A con lo de A", async ()=>{ const f = await foto(); return {ok: f.pres===41500 && f.al.join()==="maní" && !f.gastos.some(x=>/Tienda de B/.test(x)), det: f}; });
      await P.ctx.close(); act.r6 = ps; return resumen(ps); });

    // ── 7 · actualización de la aplicación ──
    cs.push(chk("recorrido 7 · actualización de la aplicación (versión antigua REAL abierta → actualización → pestaña antigua y nueva → cambio de datos → sin conexión → recuperación → recarga → sincronización): se corre con los commits reales 6ea7441 y b8e3b22 en ESQ-R8 (pasos A, D, H, E, F, B-C, I); no se repite aquí", null, "NO_APLICA: es ESQ-R8 (mismos pasos, versiones reales)"));
    return {checks: cs, actual: act};
  }};
};
