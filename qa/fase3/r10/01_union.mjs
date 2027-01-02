// R9-01 (P0): unión de pestañas sin pérdida de restricciones. Dos pestañas del MISMO propietario parten de la MISMA versión
// (barrera: se comprueba que las dos tienen la misma huella guardada y el mismo valor en memoria), cambian a la vez el MISMO
// registro (alimento o integrante) y se revisa: inmediatamente después de cada escritura, tras recargar las dos, tras
// sincronizar y desde un TERCER equipo. Los dos órdenes de escritura. Alimento NEUTRO (zapallo): ninguna palabra del nombre
// dispara «suele llevar»; el resultado depende SOLO del alérgeno o la traza declarados (control C1).
// Regla del propietario: en un mismo registro, quitar una restricción (alérgeno, traza, alergia de un integrante, situación
// protegida) mientras otra pestaña edita otro dato NO es una eliminación confirmada: la restricción sigue contando (conflicto
// por confirmar o aviso) y el cambio nutricional de la otra pestaña no se pierde. Cambios en registros DISTINTOS son
// independientes: una eliminación consciente se respeta (control).
export default h => {
  const {pestana, chk, paso, espera, sync, conServidorSync, d1Memoria, nuevoCod} = h;
  const BIEN = ()=>{ if(!localStorage.getItem("ma_prefs")) localStorage.setItem("ma_prefs", JSON.stringify({bienvenida:{hecho:true}})); };
  const LEE = () => { const a = alimento("qa10-gal") || {}, m = miembrosHogar().find(x=>x.id==="qa10-m") || null;
    const comp = al => { S.prefs.alergias = al; if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); const c = compatibilidad(receta("qa10-r")); return c.estricta ? "no" : "compatible"; };
    const al0 = S.prefs.alergias; const r = {kcal: a.kcal ?? null, prot: a.prot ?? null, alerg: a.alerg ?? null, trazas: a.trazas ?? null,
      conflictoComp: !!(a.composicionConflicto && a.composicionConflicto.estado==="pendiente"), soya: comp(["soya"]), mani: comp(["maní"]), leche: comp(["leche"])};
    S.prefs.alergias = al0;
    r.miembro = m ? {alergias: [...(m.alergias||[])].sort(), peso: m.peso ?? null, protegido: F3.perfilProtegido(personaSeg(m)).protegido} : null;
    r.etapa = S.perfil.etapa || ""; r.peso = S.perfil.peso ?? null; r.etapaConf = !!(S.perfil.etapaConflicto && S.perfil.etapaConflicto.estado==="pendiente");
    r.protegido = F3.perfilProtegido(personaSeg({titular:true})).protegido; r.avisos = avisosSeguridad().length; return r; };
  // 12.ª ronda (R11-06): «en cubos» es una palabra de PROCESO (corte envasado): un alimento manual así ahora exige su etiqueta
  // revisada con alergias. Esta prueba es de UNIÓN de campos (no de envasados): el alimento pasa a ser el zapallo simple.
  const PREP = `S.alimentos = S.alimentos.filter(x=>x.id!=="qa10-gal").concat({id:"qa10-gal", nombre:"Zapallo QA10", cat:"Verduras", kcal:450, prot:7, carb:70, gras:15, fib:4, ingredientes:["zapallo"], alerg:"soya", trazas:"maní"});
    S.recetas = S.recetas.filter(r=>r.id!=="qa10-r").concat({id:"qa10-r", nombre:"Colación QA10", porciones:1, ing:[{alim:"qa10-gal", g:40}], pasos:["Servir."], franja:["Colación"]});
    S.prefs.miembros = [{id:"qa10-m", nombre:"Tomi", edad:9, sexo:"H", peso:30, alergias:["huevo"], excluye:[]}]; sincronizaHogar(); S.perfil.etapa = "embarazo";`;
  const CONFLICTO = `{ const a = alimento("qa10-gal"); const v1 = composicionDe(a), v2 = composicionDe(Object.assign({}, a, {alerg:"soya, leche"}));
    a.composicionConflicto = {estado:"pendiente", tipo:"composicion", valores:[{v:v1, de:"QA sin leche"}, {v:v2, de:"QA con leche"}], protege:true, motivo:"QA", desde: hoyISO()}; }`;
  const ed = (id, cambio) => `{ const a = alimento("${id}"); Object.assign(a, ${cambio}); guardar("alimentos"); }`;
  const em = cambio => `S.prefs.miembros = miembrosHogar().map(m=>m.id==="qa10-m" ? Object.assign({}, m, ${cambio}) : m); guardar("prefs");`;
  const CASOS = [
    {id:"1", n:"alérgeno «soya» eliminado frente a cambio de calorías (mismo alimento)", a: ed("qa10-gal", `{alerg:""}`), b: ed("qa10-gal", `{kcal:460}`),
      esp: x => x.soya!=="compatible" && x.kcal===460, nota:"la soya sigue contando y las calorías nuevas quedan"},
    {id:"2", n:"traza «maní» eliminada frente a cambio de proteína (mismo alimento)", a: ed("qa10-gal", `{trazas:""}`), b: ed("qa10-gal", `{prot:9}`),
      esp: x => x.mani!=="compatible" && x.prot===9},
    {id:"3", n:"alergia al huevo del integrante quitada frente a cambio de su peso (mismo integrante)", a: em(`{alergias:[]}`), b: em(`{peso:32}`),
      esp: x => x.miembro && x.miembro.alergias.includes("huevo") && x.miembro.peso===32 && x.avisos > 0},
    {id:"4", n:"embarazo quitado frente a lactancia puesta a la vez (mismo dato)", a:`S.perfil.etapa = ""; guardar("perfil");`, b:`S.perfil.etapa = "lactancia"; guardar("perfil");`,
      esp: x => x.protegido && x.etapaConf && ["embarazo","lactancia"].includes(x.etapa)},
    {id:"5", n:"embarazo cambiado a lactancia frente a cambio de calorías de un alimento (registros distintos)", a:`S.perfil.etapa = "lactancia"; guardar("perfil");`, b: ed("qa10-gal", `{kcal:470}`),
      esp: x => x.etapa==="lactancia" && x.protegido && x.kcal===470},
    {id:"6", n:"integrante eliminado en una pestaña frente a alergia al maní agregada a ese integrante en la otra", a:`S.prefs.miembros = miembrosHogar().filter(m=>m.id!=="qa10-m"); guardar("prefs");`, b: em(`{alergias:["huevo","maní"]}`),
      esp: x => x.miembro && x.miembro.alergias.includes("maní") && x.miembro.alergias.includes("huevo") && x.avisos > 0, nota:"una restricción nunca se pierde por un borrado simultáneo: el integrante queda, por revisar"},
    {id:"7", prep: CONFLICTO, n:"resolución EXPLÍCITA del conflicto de composición («Esta es la del envase», sin leche) frente a «soya» quitada a la vez en la otra pestaña", a:`eligeComposicion("qa10-gal", 0);`, b: ed("qa10-gal", `{alerg:""}`),
      esp: x => x.soya!=="compatible" && x.avisos > 0},
    {id:"C3", control:true, prep: CONFLICTO, n:"(control) resolución EXPLÍCITA del conflicto de composición frente a cambio de calorías: la decisión queda (sin conflicto, leche ya no cuenta) y las calorías nuevas también", a:`eligeComposicion("qa10-gal", 0);`, b: ed("qa10-gal", `{kcal:465}`),
      esp: x => !x.conflictoComp && x.leche==="compatible" && x.soya!=="compatible" && x.kcal===465},
    {id:"C1", control:true, n:"(control) eliminación CONSCIENTE sin choque: se quita «soya» del alimento y la otra pestaña cambia el peso del titular (registros distintos)", a: ed("qa10-gal", `{alerg:""}`), b:`S.perfil.peso = 71; guardar("perfil");`,
      esp: x => x.alerg==="" && x.soya==="compatible" && x.peso===71},
    {id:"C2", control:true, n:"(control) los dos cambios en campos de NUTRIENTES del mismo alimento (calorías y proteína): se suman los dos, sin conflicto", a: ed("qa10-gal", `{kcal:455}`), b: ed("qa10-gal", `{prot:8}`),
      esp: x => x.kcal===455 && x.prot===8 && !x.conflictoComp && x.soya!=="compatible"},
  ];
  const ejecuta = async (nav, base, caso, orden) => {
    const DB = d1Memoria(), cod = nuevoCod(), ctx = await nav.newContext({viewport:{width:390, height:844}, serviceWorkers:"block", timezoneId:"America/Santiago", locale:"es-CL"});
    await ctx.addInitScript(BIEN); await conServidorSync(ctx, DB);
    const r = {orden};
    try{
      const P1 = await pestana(ctx, base);
      await P1.evaluate(([cd, prep])=>{ __adulto(); (0, eval)(prep); guardar("perfil","prefs","alimentos","recetas");
        adoptaLocal(duenoDeCodigo(cd)); SYNC = {codigo: cd}; SYNC_GEN++; guardaSync(); }, [cod, PREP + (caso.prep || "")]);
      await espera(500); r.s0 = await sync(P1); await espera(300);
      const P2 = await pestana(ctx, base); await espera(300);
      // barrera: las dos pestañas parten de la MISMA versión guardada de las dos secciones
      const firma = p => p.evaluate(()=>({alimentos: hashTxt(ALM.raw("alimentos")||""), prefs: hashTxt(JSON.stringify(S.prefs.miembros)), perfil: hashTxt(ALM.raw("perfil")||""),
        memAli: hashTxt(JSON.stringify(S.alimentos)), memPerfil: hashTxt(JSON.stringify(S.perfil))}));
      const f1 = await firma(P1), f2 = await firma(P2); r.barrera = JSON.stringify(f1)===JSON.stringify(f2);
      const [X, Y, fx, fy] = orden==="AB" ? [P1, P2, caso.a, caso.b] : [P2, P1, caso.b, caso.a];
      await X.evaluate(f=>{ (0, eval)(f); }, fx); r.trasX = await X.evaluate(LEE);
      await espera(80); await Y.evaluate(f=>{ (0, eval)(f); }, fy); r.trasY = await Y.evaluate(LEE);
      await espera(1500);
      r.pestanas = {P1: await P1.evaluate(LEE), P2: await P2.evaluate(LEE)};
      for(const p of [P1, P2, P1]){ await espera(400); await sync(p); }
      r.sincronizado = {P1: await P1.evaluate(LEE), P2: await P2.evaluate(LEE)};
      for(const p of [P1, P2]){ await p.reload(); await p.waitForFunction(()=>typeof S!=="undefined" && typeof render==="function"); await espera(400); }
      r.recarga = {P1: await P1.evaluate(LEE), P2: await P2.evaluate(LEE)};
      const C = await nav.newContext({serviceWorkers:"block", timezoneId:"America/Santiago"}); await C.addInitScript(BIEN); await conServidorSync(C, DB);
      const P3 = await pestana(C, base); await P3.evaluate(cd=>{ SYNC = {codigo: cd, inicial:true}; SYNC_GEN++; guardaSync(); }, cod); r.s3 = await sync(P3); await espera(300);
      r.tercero = await P3.evaluate(LEE); await C.close();
      r.errores = [...(P1.__err||[]), ...(P2.__err||[])];
    } finally { await ctx.close().catch(()=>{}); }
    return r;
  };
  /* el mismo choque entre DOS EQUIPOS (contextos separados, mismo código): los dos parten de la misma versión del servidor
     (barrera), cambian a la vez sin saber del otro, sincronizan en el orden indicado y un tercer equipo lee la cuenta */
  const ejecutaDisp = async (nav, base, caso, orden) => {
    const DB = d1Memoria(), cod = nuevoCod(), r = {orden}, ctxs = [];
    const equipo = async () => { const c = await nav.newContext({serviceWorkers:"block", timezoneId:"America/Santiago", locale:"es-CL"}); ctxs.push(c);
      await c.addInitScript(BIEN); await conServidorSync(c, DB); return pestana(c, base); };
    try{
      const X = await equipo();
      await X.evaluate(([cd, prep])=>{ __adulto(); (0, eval)(prep); guardar("perfil","prefs","alimentos","recetas");
        adoptaLocal(duenoDeCodigo(cd)); SYNC = {codigo: cd}; SYNC_GEN++; guardaSync(); }, [cod, PREP + (caso.prep || "")]);
      await espera(400); r.sx0 = await sync(X); await espera(300);
      const Y = await equipo(); await Y.evaluate(cd=>{ SYNC = {codigo: cd, inicial:true}; SYNC_GEN++; guardaSync(); }, cod); r.sy0 = await sync(Y); await espera(300);
      await sync(X); await espera(300);
      const firma = p => p.evaluate(()=>hashTxt(JSON.stringify([S.alimentos.find(x=>x.id==="qa10-gal"), miembrosHogar().find(x=>x.id==="qa10-m"), S.perfil.etapa, S.perfil.peso])));
      r.barrera = (await firma(X))===(await firma(Y));
      await X.evaluate(f=>{ (0, eval)(f); }, caso.a); await Y.evaluate(f=>{ (0, eval)(f); }, caso.b); await espera(200);
      const [P, Q] = orden==="AB" ? [X, Y] : [Y, X];
      r.s1 = await sync(P); await espera(300); r.s2 = await sync(Q); await espera(300); r.s3 = await sync(P); await espera(300);
      r.equipos = {X: await X.evaluate(LEE), Y: await Y.evaluate(LEE)};
      for(const p of [X, Y]){ await p.reload(); await p.waitForFunction(()=>typeof S!=="undefined" && typeof render==="function"); await espera(300); }
      r.recarga = {X: await X.evaluate(LEE), Y: await Y.evaluate(LEE)};
      const Z = await equipo(); await Z.evaluate(cd=>{ SYNC = {codigo: cd, inicial:true}; SYNC_GEN++; guardaSync(); }, cod); r.sz = await sync(Z); await espera(300);
      r.tercero = await Z.evaluate(LEE);
    } finally { for(const c of ctxs) await c.close().catch(()=>{}); }
    return r;
  };
  return {
  async "MEZ-R10"(nav, base){
    const cs = [], act = {};
    for(const caso of CASOS) for(const orden of ["AB","BA"]){
      await paso(cs, `R9-01 · caso ${caso.id} (${orden==="AB" ? "pestaña 1 guarda primero" : "pestaña 2 guarda primero"}): ${caso.n} → misma versión de partida, y la regla se cumple en las dos pestañas, tras sincronizar, tras recargar y en un tercer equipo`, async ()=>{
        const r = await ejecuta(nav, base, caso, orden); act[caso.id + orden] = r;
        const estados = [r.pestanas && r.pestanas.P1, r.pestanas && r.pestanas.P2, r.sincronizado && r.sincronizado.P1, r.sincronizado && r.sincronizado.P2, r.recarga && r.recarga.P1, r.recarga && r.recarga.P2, r.tercero];
        const ok = r.barrera && estados.every(x=>x && caso.esp(x)) && r.s0 && r.s0.ok && r.s3 && r.s3.ok && !(r.errores||[]).length;
        return {ok, det: r}; });
    }
    for(const caso of CASOS.filter(c=>["1","2","3","C1","C2"].includes(c.id))) for(const orden of ["AB","BA"]){
      await paso(cs, `R9-01 · dos EQUIPOS · caso ${caso.id} (${orden==="AB" ? "el equipo 1 sincroniza primero" : "el equipo 2 sincroniza primero"}): ${caso.n} → la misma regla tras sincronizar, recargar y en un tercer equipo`, async ()=>{
        const r = await ejecutaDisp(nav, base, caso, orden); act["disp" + caso.id + orden] = r;
        const estados = [r.equipos && r.equipos.X, r.equipos && r.equipos.Y, r.recarga && r.recarga.X, r.recarga && r.recarga.Y, r.tercero];
        const ok = r.barrera && estados.every(x=>x && caso.esp(x)) && [r.sx0, r.sy0, r.s1, r.s2, r.s3, r.sz].every(s=>s && s.ok);
        return {ok, det: r}; });
    }
    return {checks: cs, actual: act};
  }};
};
