// R8-01 (P0): cambios SIMULTÁNEOS en dos pestañas del MISMO propietario (mismo localStorage) sobre datos de seguridad.
// Cada caso se corre en los dos órdenes de escritura. Después: recarga de las dos pestañas, sincronización con el servidor
// del repositorio (SQLite) y lectura desde un TERCER equipo. Los esperados salen de las reglas del propietario (una
// protección no se pierde, una alergia no desaparece, el conflicto conserva sus valores, solo una resolución explícita
// lo cierra), no del código probado.
export default h => {
  const {pestana, chk, paso, espera, sync, conServidorSync, d1Memoria, nuevoCod, HTML} = h;
  const BIEN = ()=>{ if(!localStorage.getItem("ma_prefs")) localStorage.setItem("ma_prefs", JSON.stringify({bienvenida:{hecho:true}})); };
  // lo que decide la seguridad, leído de la página (datos, no conclusiones del código salvo la protección efectiva)
  const LEE = () => { const p = S.perfil, prot = F3.perfilProtegido(personaSeg({titular:true})).protegido, m = metas();
    return {edad: p.edad ?? null, edadConf: p.edadConflicto || null, etapa: p.etapa || "", etapaConf: p.etapaConflicto || null, protegido: prot,
      metasNumericas: !!(m && !m.seguro && (m.kcal > 0 || m.prot > 0)),
      alergias: [...new Set((S.prefs.alergias||[]).map(x=>String(x).toLowerCase()))].sort(), presupuesto: S.prefs.presupuesto ?? null,
      miembros: miembrosHogar().filter(x=>!x.titular).map(x=>({id:x.id, edad: x.edad ?? null, alergias: [...(x.alergias||[])].sort(), edadConf: x.edadConflicto || null,
        protegido: F3.perfilProtegido(personaSeg(x)).protegido})),
      avisos: avisosSeguridad().length, dueno: typeof DUENO!=="undefined" ? DUENO : null}; };
  const pend = c => !!(c && c.estado==="pendiente");
  const vals = c => (c && c.valores || []).map(x=>x.v===undefined ? null : x.v);
  const tiene = (c, ...vs) => vs.every(v=>vals(c).some(x=>v===null ? (x==null || x==="") : Number.isFinite(v) ? Number(x)===v : x===v));
  const M1 = {id:"qa-m1", nombre:"Tomi", edad:9, sexo:"H", alergias:[], excluye:[]};
  const CASOS = [
    {id:1, n:"edad 12 frente a edad 30 (base 25)", prep:`S.perfil.edad = 25`, a:`S.perfil.edad = 12; guardar("perfil")`, b:`S.perfil.edad = 30; guardar("perfil")`,
      esp: x => x.protegido && !x.metasNumericas && x.edad==null && pend(x.edadConf) && tiene(x.edadConf, 12, 30)},
    {id:2, n:"edad desconocida frente a edad 30 (base 25)", prep:`S.perfil.edad = 25`, a:`S.perfil.edad = null; guardar("perfil")`, b:`S.perfil.edad = 30; guardar("perfil")`,
      esp: x => x.protegido && !x.metasNumericas && x.edad==null && pend(x.edadConf) && tiene(x.edadConf, null, 30)},
    {id:3, n:"edad 7 frente a edad 8 (base 9)", prep:`S.perfil.edad = 9`, a:`S.perfil.edad = 7; guardar("perfil")`, b:`S.perfil.edad = 8; guardar("perfil")`,
      esp: x => x.protegido && !x.metasNumericas && pend(x.edadConf) && tiene(x.edadConf, 7, 8)},
    {id:4, n:"embarazo frente a ninguna situación (base: condición de salud)", prep:`S.perfil.etapa = "condicion"`, a:`S.perfil.etapa = "embarazo"; guardar("perfil")`, b:`S.perfil.etapa = ""; guardar("perfil")`,
      esp: x => x.protegido && !x.metasNumericas && x.etapa==="embarazo" && pend(x.etapaConf) && tiene(x.etapaConf, "embarazo", null)},
    {id:5, n:"lactancia frente a ninguna situación (base: condición de salud)", prep:`S.perfil.etapa = "condicion"`, a:`S.perfil.etapa = "lactancia"; guardar("perfil")`, b:`S.perfil.etapa = ""; guardar("perfil")`,
      esp: x => x.protegido && !x.metasNumericas && x.etapa==="lactancia" && pend(x.etapaConf) && tiene(x.etapaConf, "lactancia", null)},
    {id:6, n:"alergia al maní frente a alergia a la leche", prep:`S.prefs.alergias = []`, a:`S.prefs.alergias = ["maní"]; guardar("prefs")`, b:`S.prefs.alergias = ["leche"]; guardar("prefs")`,
      esp: x => ["leche","maní"].every(a=>x.alergias.includes(a))},
    {id:7, n:"edad de un integrante (9 → 10) frente a sus restricciones (+ huevo)", prep:`S.prefs.miembros = [${JSON.stringify(M1)}]; sincronizaHogar()`,
      a:`S.prefs.miembros = miembrosHogar().map(m=>m.id==="qa-m1" ? Object.assign({}, m, {edad:10}) : m); guardar("prefs")`,
      b:`S.prefs.miembros = miembrosHogar().map(m=>m.id==="qa-m1" ? Object.assign({}, m, {alergias:["huevo"]}) : m); guardar("prefs")`,
      esp: x => { const m = x.miembros.find(y=>y.id==="qa-m1"); return !!m && m.protegido && m.alergias.includes("huevo") && Number(m.edad)===10 && !pend(m.edadConf); }},
    {id:8, n:"eliminar un integrante frente a agregarle una alergia nueva (maní)", prep:`S.prefs.miembros = [${JSON.stringify(M1)}]; sincronizaHogar()`,
      a:`S.prefs.miembros = miembrosHogar().filter(m=>m.id!=="qa-m1"); sincronizaHogar(); guardar("prefs")`,
      b:`S.prefs.miembros = miembrosHogar().map(m=>m.id==="qa-m1" ? Object.assign({}, m, {alergias:["maní"]}) : m); guardar("prefs")`,
      // no se pierde la alergia en silencio: el integrante se conserva con ella y queda un aviso por revisar
      esp: x => { const m = x.miembros.find(y=>y.id==="qa-m1"); return !!m && m.alergias.includes("maní") && m.protegido && x.avisos > 0; }},
    {id:9, n:"cambio de presupuesto (55.000) mientras se modifica una protección (embarazo y alergia al kiwi)", prep:`S.prefs.presupuesto = 40000; S.perfil.etapa = ""`,
      a:`S.prefs.presupuesto = 55000; guardar("prefs")`, b:`S.perfil.etapa = "embarazo"; S.prefs.alergias = ["kiwi"]; guardar("perfil","prefs")`,
      esp: x => x.presupuesto===55000 && x.alergias.includes("kiwi") && x.etapa==="embarazo" && x.protegido && !x.metasNumericas},
    {id:10, n:"resolución explícita (elige 30) mientras la otra pestaña vuelve a poner 12", prep:`{ const r = F3.uneEdad(12, null, 30, null, "equipo 1", "equipo 2"); S.perfil.edad = r.edad; S.perfil.edadConflicto = r.conflicto; }`,
      a:`resuelveConflictoPersona("titular", "edad", 30)`, b:`S.perfil.edad = 12; guardar("perfil")`,
      // la resolución no cierra el dato que otra pestaña cambió a la vez: queda un conflicto NUEVO pendiente, protegido
      esp: x => x.protegido && !x.metasNumericas && pend(x.edadConf) && tiene(x.edadConf, 12, 30)},
  ];
  const ejecuta = async (nav, base, caso, orden) => {
    const DB = d1Memoria(), cod = nuevoCod(), ctx = await nav.newContext({viewport:{width:390, height:844}, serviceWorkers:"block", timezoneId:"America/Santiago", locale:"es-CL"});
    await ctx.addInitScript(BIEN); await conServidorSync(ctx, DB);
    const r = {orden};
    try{
      const P1 = await pestana(ctx, base);
      await P1.evaluate(([cd, prep])=>{ __adulto(); S.prefs.presupuesto = 40000; S.prefs.sinLimite = false; (0, eval)(prep); guardar("perfil","prefs");
        if(typeof adoptaLocal==="function") adoptaLocal(duenoDeCodigo(cd)); SYNC = {codigo: cd}; SYNC_GEN++; guardaSync(); }, [cod, caso.prep]);
      await espera(500); r.s0 = await sync(P1); await espera(300);
      const P2 = await pestana(ctx, base); await espera(300);
      const [X, Y, fx, fy] = orden==="AB" ? [P1, P2, caso.a, caso.b] : [P2, P1, caso.b, caso.a];
      // simultáneo: la segunda pestaña cambia ANTES de enterarse de lo que guardó la primera (las dos con cambios sin guardar)
      await X.evaluate(f=>{ (0, eval)(f); }, fx); await espera(80); await Y.evaluate(f=>{ (0, eval)(f); }, fy);
      await espera(1500);
      r.pestanas = {P1: await P1.evaluate(LEE), P2: await P2.evaluate(LEE)};
      for(const p of [P1, P2, P1]){ await espera(400); await sync(p); }
      for(const p of [P1, P2]){ await p.reload(); await p.waitForFunction(()=>typeof S!=="undefined" && typeof render==="function"); await espera(400); }
      r.recarga = {P1: await P1.evaluate(LEE), P2: await P2.evaluate(LEE)};
      const C = await nav.newContext({serviceWorkers:"block", timezoneId:"America/Santiago"}); await C.addInitScript(BIEN); await conServidorSync(C, DB);
      const P3 = await pestana(C, base); await P3.evaluate(cd=>{ SYNC = {codigo: cd, inicial:true}; SYNC_GEN++; guardaSync(); }, cod); r.s3 = await sync(P3); await espera(300);
      r.tercero = await P3.evaluate(LEE); await C.close();
      r.errores = [...(P1.__err||[]), ...(P2.__err||[])];
    } finally { await ctx.close().catch(()=>{}); }
    return r;
  };
  return {
  async "TAB-R9"(nav, base){
    const cs = [], act = {};
    for(const caso of CASOS) for(const orden of ["AB","BA"]){
      await paso(cs, `R8-01 · caso ${caso.id} (${orden === "AB" ? "pestaña 1 guarda primero" : "pestaña 2 guarda primero"}): ${caso.n} → las dos pestañas tras recargar y un tercer equipo cumplen la regla`, async ()=>{
        const r = await ejecuta(nav, base, caso, orden); act[caso.id + orden] = r;
        const estados = [r.recarga && r.recarga.P1, r.recarga && r.recarga.P2, r.tercero];
        const ok = estados.every(x=>x && caso.esp(x)) && r.s0 && r.s0.ok && r.s3 && r.s3.ok && !(r.errores||[]).length;
        return {ok, det: r}; });
    }
    return {checks: cs, actual: act};
  }};
};
