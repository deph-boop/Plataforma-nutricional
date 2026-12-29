// Auditoría 10 · R21-AUD-18: memoria del montón de JavaScript (CDP «Performance.getMetrics» → JSHeapUsedSize, solo Chromium) en tres
// momentos: app abierta; con el recetario cargado y Explorar calculado para un hogar de 4; después de 6 guardados y de planificar
// la semana con 7 integrantes. Sonda de MEDICIÓN (siempre «ok»); se corre igual en 3c5274c y en la versión final.
export default h => ({ async "PM10"(nav, base){ const {abre, cierra} = h; const E = await abre(nav, base); const pag = E.pag;
  const cdp = await pag.context().newCDPSession(pag); await cdp.send("Performance.enable");
  const heap = async () => { try{ await cdp.send("HeapProfiler.collectGarbage"); }catch(e){} const m = (await cdp.send("Performance.getMetrics")).metrics; const g = k => (m.find(x=>x.name===k) || {}).value;
    return {usado_mb: Math.round(g("JSHeapUsedSize")/1048576*10)/10, total_mb: Math.round(g("JSHeapTotalSize")/1048576*10)/10}; };
  const m0 = await heap();
  await pag.evaluate(async ()=>{ __adulto(); S.prefs.franjas = ["Desayuno","Almuerzo","Once","Cena"]; S.prefs.bienvenida = {hecho:true};
    S.prefs.equipos = ["Cocina a gas","Sartén","Olla","Refrigerador","Hervidor","Horno","Congelador"];
    await new Promise(ok=>preparaPlanificador(ok));
    if(REC_ESTADO!=="listo"){ await new Promise(ok=>{ cargaRecetario(); const t = setInterval(()=>{ if(REC_ESTADO==="listo"||REC_ESTADO==="error"){ clearInterval(t); ok(); } }, 50); }); }
    const frases = [["Alergia al kiwi (y frutilla)","No como palta ni tampoco kiwi"],["Alergia al maní"],["No comer nada con leche"]];
    S.prefs.miembros = frases.map((f,i)=>({id:"qa10pm-"+i, nombre:"Integrante QA10PM "+i, edad:30+i, sexo:i%2?"M":"F", peso:60, alergias:f})); S.prefs.alergias = ["Alérgico/a al kiwi"];
    sincronizaHogar(); guardar("prefs"); EXP_COMPAT = false; listaExplorar(); });
  const m1 = await heap();
  await pag.evaluate(()=>{ for(let i = 0; i < 6; i++){ S.registro = S.registro.concat({id:"qa10pm-r"+i, fecha:hoyISO(), franja:"Almuerzo", nombre:"Registro QA10PM "+i, kcal:100}); guardar("registro"); listaExplorar(); }
    const fr = [["No comer arroz"],["Alergia (kiwi)"],["Evitar alimentos con huevo"]]; S.prefs.miembros = S.prefs.miembros.concat(fr.map((f,i)=>({id:"qa10pm-x"+i, nombre:"Integrante QA10PM x"+i, edad:40+i, sexo:"F", peso:60, alergias:f})));
    sincronizaHogar(); guardar("prefs"); planificaSemana("equilibrado"); });
  const m2 = await heap();
  await cierra(E); return {checks:[{nombre:"x", ok:true, detalle:{abierta: m0, explorar: m1, trasGuardadosYSemana: m2}}]}; } });
