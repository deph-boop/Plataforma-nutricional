export default h => ({ async "PI"(nav, base){ const {abre, cierra} = h; const E = await abre(nav, base);
  const r = await E.pag.evaluate(async ()=>{ __adulto(); S.prefs.franjas = ["Desayuno","Almuerzo","Once","Cena"]; S.prefs.bienvenida = {hecho:true};
    S.prefs.equipos = ["Cocina a gas","Sartén","Olla","Refrigerador","Hervidor","Horno","Congelador"];
    await new Promise(ok=>preparaPlanificador(ok));
    if(typeof cargaRecetario==="function" && REC_ESTADO!=="listo"){ try{ await new Promise(ok=>{ cargaRecetario(); const t = setInterval(()=>{ if(REC_ESTADO==="listo"||REC_ESTADO==="error"){ clearInterval(t); ok(); } }, 100); }); }catch(e){} }
    const rs0 = (RECETARIO && RECETARIO.recetas) || [], rs = S.recetas.slice(); const motivos = {};
    const frases = [["Alergia al kiwi (y frutilla)","No como palta ni tampoco kiwi"],["Alergia al maní"],["No comer nada con leche"],["Evitar alimentos con huevo","Sin productos de cerdo"],["Alergia (kiwi)"],["No comer arroz"]];
    S.prefs.miembros = frases.map((f,i)=>({id:"qa6i-"+i, nombre:"Integrante QA6I "+i, edad:30+i, sexo:i%2?"M":"F", peso:60, alergias:f}));
    S.prefs.alergias = ["Alérgico/a al kiwi"]; sincronizaHogar(); guardar("prefs");
    const reloj = () => performance.now();
    // 1) motor de restricciones sobre las recetas del recetario (copias como recetas del hogar no hacen falta: compatibilidad acepta la receta)
    const tiempos = []; let incompat = 0;
    for(let v=0; v<3; v++){ if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); COMPRA_MEMO = null; const t0 = reloj(); incompat = 0; rs.forEach(rc=>{ try{ const c = compatibilidad(rc); if(c.estricta){ incompat++; if(v===0){ const m = String(c.motivosEstrictos[0]||"").replace(/[0-9]+/g,"#").slice(0,40); motivos[m] = (motivos[m]||0)+1; } } }catch(e){} }); tiempos.push(Math.round(reloj()-t0)); }
    // 2) semana completa con el hogar de 7 personas
    const tp = []; for(let v=0; v<2; v++){ const t0 = reloj(); const p = planificaSemana("equilibrado"); tp.push(Math.round(reloj()-t0)); }
    return {recetario: rs0.length, recetas: rs.length, incompat, motivos: Object.entries(motivos).sort((a,b)=>b[1]-a[1]).slice(0,8), compat_ms: tiempos, semana_ms: tp, integrantes: S.prefs.miembros.length + 1}; });
  await cierra(E); return {checks:[{nombre:"x", ok:true, detalle:r}]}; } });
