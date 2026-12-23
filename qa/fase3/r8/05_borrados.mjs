// R7-06 (P1): eliminaciones que no dependen de que la lápida caduque por la hora local del teléfono.
export default h => {
  const {chk, paso, sync, espera, clic, cierra, dosEquipos, equipoNuevo, ronda, recarga, RELOJ} = h;
  const DIA = 864e5, T0 = Date.parse(RELOJ);
  const g = (id, monto) => ({id, fecha:"2027-01-04", monto, tienda:"QA borrado", origen:"manual", ref:"qa-ref-" + id});
  const vivos = (p, pre) => p.evaluate(pr=>(S.prefs.gastos||[]).filter(x=>String(x.id).startsWith(pr)).map(x=>x.id + ":" + x.monto).sort(), pre);
  const revisar = p => p.evaluate(()=>(S.prefs.borradosRevisar||[]).map(x=>({c: x.c, motivo: x.motivo, monto: x.valor && x.valor.monto})));
  const reloj = (p, dias) => p.clock.setSystemTime(new Date(T0 + dias*DIA));
  return {
  async "BOR-R8"(nav, base){
    const cs = [], act = {};
    // 1 · 5.100 eliminaciones y un equipo que vuelve 401 días después (el que borró también siguió usando la app 401 días)
    { const E = await dosEquipos(nav, base, ()=>{ S.prefs.gastos = Array.from({length:5100}, (_, i)=>({id:"qa-m-"+i, fecha:"2027-01-04", monto: 100 + i, tienda:"QA masivo", origen:"manual", ref:"qa-mref-"+i})); });
      const {A, B, DB, codigo} = E;
      await paso(cs, "R7-06 · 5.100 gastos eliminados en A; B estuvo desconectado y vuelve 401 días después (A también siguió 401 días y sincronizó): ninguno revive en A, B ni en un equipo nuevo", async ()=>{
        act.masivo = {preparado: (await vivos(B.pag, "qa-m-")).length};
        B.red.estado = "caida";
        const t0 = Date.now(); await A.pag.evaluate(()=>{ S.prefs.gastos = S.prefs.gastos.filter(x=>!String(x.id).startsWith("qa-m-")); guardar("prefs"); }); await espera(400); act.masivo.syncBorra = await sync(A.pag); act.masivo.msBorra = Date.now() - t0;
        await reloj(A.pag, 401); await A.pag.evaluate(()=>{ S.prefs.presupuesto = 44444; guardar("prefs"); }); await espera(400); act.masivo.syncA401 = await sync(A.pag);
        act.masivo.lapidasA = await A.pag.evaluate(()=>Object.keys((SYNC.tum||{}).prefs||{}).filter(c=>/^l:gastos:.*qa-m-/.test(c)).length);
        act.masivo.bytesSync = await A.pag.evaluate(()=>JSON.stringify(SYNC).length);
        await reloj(B.pag, 401); B.red.estado = "ok"; await ronda([B.pag, A.pag, B.pag]);
        const C = await equipoNuevo(nav, base, DB, codigo); await sync(C.pag);
        act.masivo.vivos = {A: (await vivos(A.pag, "qa-m-")).length, B: (await vivos(B.pag, "qa-m-")).length, C: (await vivos(C.pag, "qa-m-")).length};
        act.masivo.presB = await B.pag.evaluate(()=>S.prefs.presupuesto); await cierra(C);
        return {ok: act.masivo.preparado===5100 && act.masivo.vivos.A===0 && act.masivo.vivos.B===0 && act.masivo.vivos.C===0 && act.masivo.presB===44444, det: act.masivo}; });
      await cierra(A, B); }
    // 2 · reloj adelantado 2 años en el equipo que borró
    { const {A, B, DB, codigo} = await dosEquipos(nav, base, ()=>{ S.prefs.gastos = [{id:"qa-r-1", fecha:"2027-01-04", monto:1000, tienda:"QA", origen:"manual", ref:"qa-rr-1"}]; });
      await paso(cs, "R7-06 · A borra un gasto y luego su hora queda adelantada 2 años (sigue usando la app); B, con una copia anterior, sincroniza: el gasto no revive", async ()=>{
        B.red.estado = "caida"; await A.pag.evaluate(()=>{ S.prefs.gastos = S.prefs.gastos.filter(x=>x.id!=="qa-r-1"); guardar("prefs"); }); await espera(400); await sync(A.pag);
        await reloj(A.pag, 730); await A.pag.evaluate(()=>{ S.prefs.presupuesto = 41000; guardar("prefs"); }); await espera(400); await sync(A.pag);
        B.red.estado = "ok"; await ronda([B.pag, A.pag, B.pag]); const C = await equipoNuevo(nav, base, DB, codigo); await sync(C.pag);
        act.reloj = {A: await vivos(A.pag, "qa-r-"), B: await vivos(B.pag, "qa-r-"), C: await vivos(C.pag, "qa-r-")}; await cierra(C);
        return {ok: !act.reloj.A.length && !act.reloj.B.length && !act.reloj.C.length, det: act.reloj}; });
      await cierra(A, B); }
    // 3 · edición que no sabía de la eliminación; luego restauración explícita
    { const {A, B, DB, codigo} = await dosEquipos(nav, base, ()=>{ S.prefs.gastos = [{id:"qa-e-1", fecha:"2027-01-04", monto:1000, tienda:"QA", origen:"manual", ref:"qa-er-1"}]; });
      await paso(cs, "R7-06 · A elimina un gasto mientras B (sin internet) le cambia el monto a 1.500: en los dos órdenes de sincronización el gasto sigue eliminado en A, B y un equipo nuevo, y la versión de 1.500 queda «por revisar» en la cuenta", async ()=>{
        B.red.estado = "caida"; await A.pag.evaluate(()=>{ S.prefs.gastos = S.prefs.gastos.filter(x=>x.id!=="qa-e-1"); guardar("prefs"); }); await espera(400); await sync(A.pag);
        await B.pag.evaluate(()=>{ const x = S.prefs.gastos.find(y=>y.id==="qa-e-1"); x.monto = 1500; guardar("prefs"); }); await espera(400);
        B.red.estado = "ok"; await ronda([B.pag, A.pag, B.pag, A.pag]);
        const C = await equipoNuevo(nav, base, DB, codigo); await sync(C.pag);
        act.edicion = {A: await vivos(A.pag, "qa-e-"), B: await vivos(B.pag, "qa-e-"), C: await vivos(C.pag, "qa-e-"), revisarA: await revisar(A.pag), revisarB: await revisar(B.pag), revisarC: await revisar(C.pag)}; await cierra(C);
        const tiene = l => l.some(x=>/^l:gastos:.*qa-e-1$/.test(x.c) && x.monto===1500);
        return {ok: !act.edicion.A.length && !act.edicion.B.length && !act.edicion.C.length && tiene(act.edicion.revisarA) && tiene(act.edicion.revisarB) && tiene(act.edicion.revisarC), det: act.edicion}; });
      await paso(cs, "R7-06 · la persona elige «Restaurar» (clic real en Sincronizar → Eliminados por revisar): vuelve con 1.500 en A, B y un equipo nuevo, y deja de estar por revisar", async ()=>{
        await A.pag.evaluate(()=>modalSync()); await A.pag.waitForSelector("[data-restaura]", {timeout:5000}); await clic(A.pag, "[data-restaura]"); await espera(400);
        await A.pag.evaluate(()=>{ if(typeof cierraModal==="function") cierraModal(); }); await ronda([A.pag, B.pag, A.pag]); await recarga(B.pag); await sync(B.pag);
        const C = await equipoNuevo(nav, base, DB, codigo); await sync(C.pag);
        act.restaura = {A: await vivos(A.pag, "qa-e-"), B: await vivos(B.pag, "qa-e-"), C: await vivos(C.pag, "qa-e-"), revisarB: await revisar(B.pag)}; await cierra(C);
        return {ok: [act.restaura.A, act.restaura.B, act.restaura.C].every(l=>l.join()==="qa-e-1:1500") && !act.restaura.revisarB.some(x=>/qa-e-1$/.test(x.c)), det: act.restaura}; });
      await cierra(A, B); }
    // 4 · reinstalación con un respaldo antiguo (archivo) que trae lo eliminado
    { const {A, B, DB, codigo} = await dosEquipos(nav, base, ()=>{ S.prefs.gastos = [{id:"qa-i-1", fecha:"2027-01-04", monto:2000, tienda:"QA", origen:"manual", ref:"qa-ir-1"}]; });
      await paso(cs, "R7-06 · reinstalación: un equipo nuevo se conecta a la cuenta e importa (clic real) un respaldo antiguo que trae un gasto ya eliminado → no revive en ninguna parte y queda por revisar", async ()=>{
        const resp = await B.pag.evaluate(()=>JSON.stringify({datos:{prefs: S.prefs}}));
        await A.pag.evaluate(()=>{ S.prefs.gastos = S.prefs.gastos.filter(x=>x.id!=="qa-i-1"); guardar("prefs"); }); await espera(400); await ronda([A.pag, B.pag]);
        const C = await equipoNuevo(nav, base, DB, codigo); await sync(C.pag);
        await C.pag.evaluate(()=>{ SUBVISTA = null; ir("perfil"); render(); });
        await C.pag.setInputFiles("#archivo-import", {name:"viejo.json", mimeType:"application/json", buffer: Buffer.from(resp)}); await C.pag.waitForSelector("#cf-si", {timeout:5000}); await clic(C.pag, "#cf-si"); await espera(500);
        act.reinstalaDbg = await C.pag.evaluate(()=>({tum: Object.keys((SYNC.tum||{}).prefs||{}).filter(c=>/qa-i-1/.test(c)), est: Object.keys((SYNC.est||{}).prefs||{}).filter(c=>/qa-i-1/.test(c)), vivo: (S.prefs.gastos||[]).some(x=>x.id==="qa-i-1"), inicial: !!SYNC.inicial, sucio: SYNC.sucio}));
        await ronda([C.pag, A.pag, B.pag, C.pag]);
        act.reinstala = {dbg: act.reinstalaDbg, A: await vivos(A.pag, "qa-i-"), B: await vivos(B.pag, "qa-i-"), C: await vivos(C.pag, "qa-i-"), revisarC: await revisar(C.pag)}; await cierra(C);
        return {ok: !act.reinstala.A.length && !act.reinstala.B.length && !act.reinstala.C.length && act.reinstala.revisarC.some(x=>/qa-i-1$/.test(x.c)), det: act.reinstala}; });
      // 5 · la misma eliminación hecha en los dos equipos
      await paso(cs, "R7-06 · el mismo gasto eliminado en A y en B (sin internet): una sola eliminación, sin conflicto ni «por revisar»", async ()=>{
        await A.pag.evaluate(()=>{ S.prefs.gastos.push({id:"qa-d-1", fecha:"2027-01-04", monto:700, tienda:"QA", origen:"manual", ref:"qa-dr-1"}); guardar("prefs"); }); await espera(400); await ronda([A.pag, B.pag]);
        B.red.estado = "caida"; for(const p of [A.pag, B.pag]){ await p.evaluate(()=>{ S.prefs.gastos = S.prefs.gastos.filter(x=>x.id!=="qa-d-1"); guardar("prefs"); }); } await espera(400);
        await sync(A.pag); B.red.estado = "ok"; await ronda([B.pag, A.pag]);
        act.doble = {A: await vivos(A.pag, "qa-d-"), B: await vivos(B.pag, "qa-d-"), revisarB: (await revisar(B.pag)).filter(x=>/qa-d-1$/.test(x.c))};
        return {ok: !act.doble.A.length && !act.doble.B.length && !act.doble.revisarB.length, det: act.doble}; });
      await cierra(A, B); }
    // 6 · eliminar un integrante con restricciones y un consumo sincronizado
    { const {A, B, DB, codigo} = await dosEquipos(nav, base, ()=>{ S.prefs.miembros = [{id:"m-yo", titular:true}, {id:"m-ana", nombre:"Ana QA", edad:35, etapa:"", alergias:["maní"], estilo:"", excluye:[]}];
        S.registro = [{id:"qa-reg-b", fecha:"2027-01-04", franja:"Almuerzo", nombre:"Plato QA", cantidad:"1 porción", nut:{kcal:500}, costo:1000}]; });
      await paso(cs, "R7-06 · A elimina a un integrante con alergia (Ana, maní) y una comida registrada; B no los tocó y vuelve 401 días después: no reviven en A, B ni en un equipo nuevo", async ()=>{
        B.red.estado = "caida";
        await A.pag.evaluate(()=>{ S.prefs.miembros = S.prefs.miembros.filter(m=>m.id!=="m-ana"); S.registro = S.registro.filter(r=>r.id!=="qa-reg-b"); guardar("prefs","registro"); }); await espera(400); await sync(A.pag);
        await reloj(A.pag, 401); await A.pag.evaluate(()=>{ S.prefs.presupuesto = 42000; guardar("prefs"); }); await espera(400); await sync(A.pag);
        await reloj(B.pag, 401); B.red.estado = "ok"; await ronda([B.pag, A.pag, B.pag]); const C = await equipoNuevo(nav, base, DB, codigo); await sync(C.pag);
        const lee = p => p.evaluate(()=>({ana: (S.prefs.miembros||[]).some(m=>m.id==="m-ana"), reg: (S.registro||[]).some(r=>r.id==="qa-reg-b")}));
        act.miembro = {A: await lee(A.pag), B: await lee(B.pag), C: await lee(C.pag)}; await cierra(C);
        return {ok: Object.values(act.miembro).every(x=>!x.ana && !x.reg), det: act.miembro}; });
      await paso(cs, "R7-06 · contraprueba de seguridad: A elimina a Ana mientras B le agrega la alergia a soya → Ana se CONSERVA (con maní y soya) y queda un aviso (las restricciones no se pierden por un borrado concurrente)", async ()=>{
        await A.pag.evaluate(()=>{ S.prefs.miembros.push({id:"m-bea", nombre:"Bea QA", edad:40, etapa:"", alergias:["maní"], estilo:"", excluye:[]}); guardar("prefs"); }); await espera(400); await ronda([A.pag, B.pag, A.pag]);
        B.red.estado = "caida"; await A.pag.evaluate(()=>{ S.prefs.miembros = S.prefs.miembros.filter(m=>m.id!=="m-bea"); guardar("prefs"); }); await espera(400); await sync(A.pag);
        await B.pag.evaluate(()=>{ const m = S.prefs.miembros.find(x=>x.id==="m-bea"); m.alergias = ["maní","soya"]; guardar("prefs"); }); await espera(400);
        B.red.estado = "ok"; await ronda([B.pag, A.pag, B.pag]);
        const lee = p => p.evaluate(()=>{ const m = (S.prefs.miembros||[]).find(x=>x.id==="m-bea"); return m ? (m.alergias||[]).slice().sort().join() : null; });
        act.miembroSeg = {A: await lee(A.pag), B: await lee(B.pag)};
        return {ok: act.miembroSeg.A==="maní,soya" && act.miembroSeg.B==="maní,soya", det: act.miembroSeg}; });
      await cierra(A, B); }
    return {checks: cs, actual: act};
  }};
};
