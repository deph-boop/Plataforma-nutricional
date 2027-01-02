// Auditoría 9 · bloque E (R20-AUD-24): costo de las memorias de «Explorar recetas» y del envase más barato después de las
// correcciones (la clave ahora incluye VER_DATOS y las restricciones de todo el hogar). Sonda de medición: no es una prueba
// (siempre «ok»); su detalle se compara entre versiones con corridas alternadas.
export default h => ({ async "PX"(nav, base){ const {abre, cierra} = h; const E = await abre(nav, base);
  const r = await E.pag.evaluate(async ()=>{ __adulto(); S.prefs.bienvenida = {hecho:true};
    S.prefs.equipos = ["Cocina a gas","Sartén","Olla","Refrigerador","Hervidor","Horno","Congelador"];
    await new Promise(ok=>preparaPlanificador(ok));
    if(typeof cargaRecetario==="function" && REC_ESTADO!=="listo"){ try{ await new Promise(ok=>{ cargaRecetario(); const t = setInterval(()=>{ if(REC_ESTADO==="listo"||REC_ESTADO==="error"){ clearInterval(t); ok(); } }, 50); }); }catch(e){} }
    S.prefs.miembros = [{id:"qa9px-1", nombre:"Integrante QA9PX", edad:30, sexo:"F", peso:60, alergias:["huevo"]}]; sincronizaHogar(); guardar("prefs");
    const rs = (RECETARIO && RECETARIO.recetas) || [], t = () => performance.now(), ms = x => Math.round(x*10)/10;
    const pasada = () => { const t0 = t(); rs.forEach(rc=>{ try{ infoExp(rc); }catch(e){} }); return ms(t()-t0); };
    const fria = pasada(), tibia = pasada();
    guardar("diario");   // una anotación cualquiera: con la clave nueva la memoria se rehace
    const trasGuardar = pasada();
    TAB = "explorar"; const t1 = t(); render(); const vista = ms(t()-t1);
    const envs = []; const al = S.alimentos.slice(0, 200); for(let v=0; v<2; v++){ const t0 = t(); al.forEach(a=>{ try{ envaseMinDe(a.id); }catch(e){} }); envs.push(ms(t()-t0)); }
    return {recetario: rs.length, infoExp_fria_ms: fria, infoExp_tibia_ms: tibia, infoExp_tras_guardar_ms: trasGuardar, vista_explorar_ms: vista, envaseMin_200_ms: envs}; });
  await cierra(E); return {checks:[{nombre:"x", ok:true, detalle:r}]}; } });
