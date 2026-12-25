// R7-01 (P0): la combinación de edades / situaciones nunca quita una protección. Rutas: dos equipos a la vez, primera
// conexión, respaldo importado (clic real), versión 1 de la sincronización, integrantes. Casos A–K del mandato.
export default h => {
  const {abre, recarga, chk, paso, pasoReq, sync, espera, clic, dosEquipos, equipoNuevo, ronda, cierra, ayuda7, d1Memoria, conServidorSync, nuevoCod} = h;
  // lectura ESTRICTA de la edad, hecha aquí (Node), no con el código probado
  const edadN = v => { if(v==null || typeof v==="boolean" || typeof v==="object") return null; const x = typeof v==="number" ? v : (/^\s*\d{1,3}(\.\d+)?\s*$/.test(String(v)) ? Number(String(v).trim()) : NaN); return Number.isFinite(x) && x>=0 && x<=120 ? x : null; };
  const ETAPAS_P = ["embarazo","lactancia","condicion","tca"];
  const protEsp = (edades, etapas) => edades.some(v=>{ const e = edadN(v); return e==null || e<18; }) || etapas.some(e=>ETAPAS_P.includes(e));
  const LEE = String.raw`window.__seg8 = () => { const m = metas(); SUBVISTA = null; ir("perfil"); render(); const v = document.querySelector("#vista");
    return {edad: S.perfil.edad, etapa: S.perfil.etapa||"", seguro: m.seguro, kcal: m.kcal, prot: m.prot, conf: S.perfil.edadConflicto || null, confEt: S.perfil.etapaConflicto || null,
      avisoPersistente: !!(v && (v.querySelector("#conflictos-persona") || v.querySelector("[data-seguridad-revisar]"))), presupuesto: S.prefs.presupuesto}; };
  window.__ponPerfil = (edad, etapa) => { S.perfil.edad = edad; S.perfil.etapa = etapa; S.perfil.objetivo = "bajar"; delete S.perfil.edadConflicto; delete S.perfil.etapaConflicto; guardar("perfil"); };`;
  const lee = async p => { await p.addScriptTag({content: LEE}); return p.evaluate(()=>__seg8()); };
  // los valores originales siguen anotados (sin perder el motivo): el conflicto guarda {a, b}
  const conserva = (x, vals, campo) => { const c = campo==="etapa" ? x.confEt : x.conf; if(!c || !Array.isArray(c.valores)) return false;
    const tiene = new Set(c.valores.map(y=>JSON.stringify(y.v))); return vals.every(v=>tiene.has(JSON.stringify(v===undefined ? null : v))); };
  const protegido = x => x && x.seguro===true && x.kcal==null && x.prot==null;   // sin metas ni déficit (objetivo «bajar» no da kcal)
  const CASOS_EDAD = [["A", 30, 9], ["B", 9, 30], ["C", 30, null], ["D", null, 30]];
  const CASOS_ETAPA = [["F", "embarazo", ""], ["G", "lactancia", ""], ["H", "embarazo", "lactancia"]];
  return {
  async "PER-R8"(nav, base){
    const cs = [], act = {};
    // ── motor: la política única es simétrica y conservadora (si la versión la tiene) ──
    { const P = await abre(nav, base);
      await pasoReq(cs, P.pag, ["F3.uneEdad","F3.uneEtapa"], "R7-01 · motor: F3.uneEdad / uneEtapa protegen en A–D, F–H y K, y unir A con B da la misma protección y los mismos valores que B con A", async ()=>{
        const pares = [...CASOS_EDAD.map(c=>[c[1], c[2]]), ["30 años", 30], ["9,5", 30], [-3, 30], [true, 30], ["abc", 30], [30, 35]];
        const r = await P.pag.evaluate(ps=>ps.map(([a,b])=>{ const x = F3.uneEdad(a, null, b, null, "A", "B"), y = F3.uneEdad(b, null, a, null, "B", "A");
          return {a, b, edad: x.edad, edadInv: y.edad, prot: F3.perfilProtegido({edad: x.edad, edadConflicto: x.conflicto}).protegido, protInv: F3.perfilProtegido({edad: y.edad, edadConflicto: y.conflicto}).protegido,
            vals: x.conflicto ? x.conflicto.valores.map(v=>JSON.stringify(v.v)).sort() : null, valsInv: y.conflicto ? y.conflicto.valores.map(v=>JSON.stringify(v.v)).sort() : null}; }), pares);
        const et = await P.pag.evaluate(cs=>cs.map(([a,b])=>{ const x = F3.uneEtapa(a, null, b, null, "A", "B"); return {a, b, etapa: x.etapa, prot: F3.perfilProtegido({edad: 30, etapa: x.etapa, etapaConflicto: x.conflicto}).protegido, pendiente: F3.confVivo(x.conflicto)}; }), CASOS_ETAPA.map(c=>[c[1], c[2]]));
        const malos = r.filter(x=>x.prot!==protEsp([x.a, x.b], []) || x.prot!==x.protInv || JSON.stringify(x.vals)!==JSON.stringify(x.valsInv) || (x.vals && !(x.vals.includes(JSON.stringify(x.a)) && x.vals.includes(JSON.stringify(x.b)))));
        const malosEt = et.filter(x=>!x.prot || !x.pendiente);
        // y lo contrario: nunca se ELIGE la edad conocida frente a una desconocida (C, D)
        const eligeConocida = r.filter(x=>(edadN(x.a)==null) !== (edadN(x.b)==null) && x.edad!=null && x.edad>=18);
        act.motor = {r, et}; return {ok: !malos.length && !malosEt.length && !eligeConocida.length, det: {malos, malosEt, eligeConocida}}; });
      await P.ctx.close(); }
    // ── ruta 1: dos equipos cambian A LA VEZ (combinación de la sincronización) ──
    const E = await dosEquipos(nav, base, ()=>{ S.perfil.edad = 30; S.perfil.etapa = ""; });
    const {A, B} = E; await ayuda7(A.pag); await ayuda7(B.pag); await A.pag.addScriptTag({content: LEE}); await B.pag.addScriptTag({content: LEE});
    cs.push(chk("preparación: dos equipos conectados a la misma cuenta (servidor del repositorio sobre SQLite)", E.ok, {s0:E.s0, s1:E.s1}));
    // base común distinta de los dos valores (40 años, «condición»): así los DOS equipos cambian de verdad el dato
    const base0 = async (et = "condicion") => { await A.pag.evaluate(e=>__ponPerfil(40, e), et); await ronda([A.pag, B.pag, A.pag, B.pag]);
      await B.pag.evaluate(()=>{ delete S.perfil.edadConflicto; delete S.perfil.etapaConflicto; guardar("perfil"); }); await ronda([B.pag, A.pag]); };
    // lector del servidor: un equipo NUEVO que nunca guardó su perfil (no aporta datos propios)
    const lector = async (DB, codigo) => { const C = await abre(nav, base); await conServidorSync(C.ctx, DB); await C.pag.evaluate(c=>{ SYNC = {codigo:c, inicial:true}; SYNC_GEN++; guardaSync(); }, codigo); await ronda([C.pag]); return C; };
    for(const [id, a, b, campo] of [...CASOS_EDAD.map(c=>[...c, "edad"]), ...CASOS_ETAPA.map(c=>[...c, "etapa"])]){
      await base0();
      await A.pag.evaluate(([v, c])=>{ S.perfil[c] = v; if(c==="etapa") S.perfil.edad = 30; guardar("perfil"); }, [a, campo]); await B.pag.evaluate(([v, c])=>{ S.perfil[c] = v; if(c==="etapa") S.perfil.edad = 30; guardar("perfil"); }, [b, campo]);
      await ronda([A.pag, B.pag, A.pag, B.pag]);
      const ra = await lee(A.pag), rb = await lee(B.pag), C = await lector(E.DB, E.codigo); const rc = await lee(C.pag); await cierra(C);
      const esp = campo==="edad" ? protEsp([a, b], []) : protEsp([30], [a, b]);
      act["conc_"+id] = {a, b, A: ra, B: rb, servidor: rc};
      cs.push(chk(`R7-01 ${id} · dos equipos a la vez: ${campo} ${JSON.stringify(a)} en A y ${JSON.stringify(b)} en B → protegido en A, B y en un 3.er equipo (servidor): sin metas (kcal y proteína nulas, sin déficit), con aviso y los dos valores originales anotados`,
        esp && [ra, rb, rc].every(x=>protegido(x) && x.avisoPersistente && conserva(x, [a, b], campo)), act["conc_"+id]));
    }
    // I · conflicto y luego cambia el presupuesto; recarga
    await base0(""); await A.pag.evaluate(()=>{ S.perfil.edad = 30; guardar("perfil"); }); await B.pag.evaluate(()=>{ S.perfil.edad = 9; guardar("perfil"); }); await ronda([A.pag, B.pag, A.pag, B.pag]);
    await A.pag.evaluate(()=>{ S.prefs.presupuesto = 45678; S.prefs.sinLimite = false; guardar("prefs"); }); await ronda([A.pag, B.pag]);
    await recarga(A.pag); await recarga(B.pag); await ayuda7(A.pag); await ayuda7(B.pag);
    act.I = {A: await lee(A.pag), B: await lee(B.pag)};
    cs.push(chk("R7-01 I · conflicto 30/9 y después se cambia el presupuesto (45.678) y se recarga: los dos equipos siguen protegidos, con aviso y con los valores 30 y 9 anotados",
      act.I.B.presupuesto===45678 && [act.I.A, act.I.B].every(x=>protegido(x) && x.avisoPersistente && conserva(x, [30, 9], "edad")), act.I));
    // una versión ANTIGUA del perfil (respaldo con 30, sin conflicto) no reactiva las metas
    await paso(cs, "R7-01 · con el conflicto pendiente, importar un respaldo antiguo con edad 30 (clic real) NO reactiva las metas", async ()=>{
      const json = JSON.stringify({datos: {perfil: {edad:30, sexo:"H", estatura:175, peso:72, actividad:1.375, objetivo:"bajar"}}});
      await B.pag.evaluate(()=>{ SUBVISTA = null; ir("perfil"); render(); });
      await B.pag.setInputFiles("#archivo-import", {name:"viejo.json", mimeType:"application/json", buffer: Buffer.from(json)}); await B.pag.waitForSelector("#cf-si", {timeout:5000}); await clic(B.pag, "#cf-si"); await B.pag.waitForTimeout(400);
      await recarga(B.pag); const x = await lee(B.pag); act.importaViejo = x; return {ok: protegido(x) && x.avisoPersistente, det: x}; });
    // J · resolución EXPLÍCITA (clic real en «Confirmar»), recarga y nueva sincronización
    await paso(cs, "R7-01 J · la persona confirma 30 con el botón «Confirmar» en B: las metas vuelven SOLO entonces; tras recargar y sincronizar, A también queda resuelto, con el registro de la resolución", async ()=>{
      await B.pag.evaluate(()=>{ SUBVISTA = null; ir("perfil"); render(); });
      const antes = await lee(B.pag); await B.pag.evaluate(()=>{ SUBVISTA = null; ir("perfil"); render(); });
      const fs = B.pag.locator("[data-conf^='titular|edad']"); await fs.locator("input[type=radio][value='30']").check(); await fs.locator("[data-resuelve]").click(); await B.pag.waitForTimeout(300);
      await ronda([B.pag, A.pag, B.pag, A.pag]); await recarga(A.pag); await recarga(B.pag);
      const ra = await lee(A.pag), rb = await lee(B.pag); act.J = {antes, A: ra, B: rb};
      const resuelto = x => x.seguro===false && Number(x.edad)===30 && x.conf && x.conf.estado==="resuelto" && x.conf.elegido===30 && Array.isArray(x.conf.valores) && x.conf.valores.length>=2;
      return {ok: protegido(antes) && resuelto(ra) && resuelto(rb), det: act.J}; });
    // E · integrante: adulto en un equipo y menor en el otro
    await A.pag.evaluate(()=>{ S.prefs.miembros = [{id:"m-yo", titular:true}, {id:"m-dani", nombre:"Dani QA", edad:30, etapa:"", alergias:[], estilo:"", excluye:[]}]; sincronizaHogar(); guardar("prefs"); });
    await ronda([A.pag, B.pag, A.pag, B.pag]);
    await A.pag.evaluate(()=>{ S.prefs.miembros.find(m=>m.id==="m-dani").edad = 30; S.prefs.miembros.find(m=>m.id==="m-dani").nombre = "Dani QA (A)"; guardar("prefs"); });
    await B.pag.evaluate(()=>{ S.prefs.miembros.find(m=>m.id==="m-dani").edad = 12; guardar("prefs"); });
    await ronda([A.pag, B.pag, A.pag, B.pag]);
    const miem = p => p.evaluate(()=>{ const d = (S.prefs.miembros||[]).find(m=>m.id==="m-dani") || {}; return {edad: d.edad, conf: d.edadConflicto || null, protegido: protegidosHogar().some(m=>m.id==="m-dani"), porcProt: porcionesProtegidas()}; });
    act.E = {A: await miem(A.pag), B: await miem(B.pag)};
    cs.push(chk("R7-01 E · el mismo integrante con 30 en A y 12 en B a la vez: protegido en los dos (porción protegida 1), con los dos valores anotados",
      [act.E.A, act.E.B].every(x=>x.protegido && Math.abs(x.porcProt - 1) < 1e-9 && x.conf && x.conf.valores && [30, 12].every(v=>x.conf.valores.some(y=>y.v===v))), act.E));
    for(const e of [A, B]) if(e.errores.length) cs.push(chk("sin errores de página (dos equipos)", false, e.errores.slice(0,3)));
    await cierra(A, B);
    // ── ruta 2: primera conexión de un equipo nuevo a una cuenta que ya existe ──
    for(const [id, a, b] of [...CASOS_EDAD, ["F", "", "embarazo"]]){
      const campo = id==="F" ? "etapa" : "edad";
      const E2 = await dosEquipos(nav, base, a===undefined ? null : new Function(`S.perfil.${campo} = ${JSON.stringify(a)}; S.perfil.objetivo = "bajar";`));
      await cierra(E2.B);
      const N = await equipoNuevo(nav, base, E2.DB, E2.codigo, new Function(`S.perfil.${campo} = ${JSON.stringify(b)}; S.perfil.objetivo = "bajar"; guardar("perfil");`));
      await ronda([N.pag, E2.A.pag, N.pag]); const C = await lector(E2.DB, E2.codigo);
      const rn = await lee(N.pag), ra = await lee(E2.A.pag), rc = await lee(C.pag); act["prim_"+id] = {cuenta: a, nuevo: b, N: rn, A: ra, servidor: rc};
      cs.push(chk(`R7-01 ${id} · primera conexión: la cuenta tiene ${campo} ${JSON.stringify(a)} y el equipo nuevo ${JSON.stringify(b)} → protegido en el equipo nuevo, en el antiguo y en el servidor, con aviso y los dos valores anotados`,
        [rn, ra, rc].every(x=>protegido(x) && x.avisoPersistente && conserva(x, [a, b], campo)), act["prim_"+id]));
      await cierra(E2.A, N, C);
    }
    // ── ruta 3: la cuenta solo tiene la versión 1 (perfil entero, edad 30); el equipo tiene 9 ──
    { const DB = d1Memoria(), cod = nuevoCod(); const V = await abre(nav, base); await conServidorSync(V.ctx, DB); await ayuda7(V.pag);
      const st = await V.pag.evaluate(async c=>{ const p = JSON.parse(JSON.stringify(S.perfil)); p.edad = 30; delete p.edadConflicto; return __v1Sube(c, "perfil", p, Date.parse("2027-01-03T12:00:00Z")); }, cod);
      const N = await equipoNuevo(nav, base, DB, cod, ()=>{ S.perfil.edad = 9; S.perfil.objetivo = "bajar"; guardar("perfil"); });
      await ronda([N.pag, N.pag]); const C = await lector(DB, cod);
      act.v1 = {subida: st, N: await lee(N.pag), servidor: await lee(C.pag)};
      cs.push(chk("R7-01 · paso desde la versión 1 (perfil entero con 30) a un equipo con 9: protegido en el equipo y en el servidor, con los dos valores anotados",
        st===200 && [act.v1.N, act.v1.servidor].every(x=>protegido(x) && conserva(x, [30, 9], "edad")), act.v1));
      await cierra(V, N, C); }
    // ── ruta 4: respaldo importado con clic real (local frente a respaldo), y K: valores inválidos o ambiguos ──
    { const P = await abre(nav, base); await P.pag.addScriptTag({content: LEE});
      for(const [id, local, resp] of [["A", 9, 30], ["C", null, 30], ["K «30 años»", 30, "30 años"], ["K «9,5»", 30, "9,5"], ["K −3", 30, -3], ["K true", 30, true], ["K «abc»", 30, "abc"]]){
        await P.pag.evaluate(v=>{ __ponPerfil(v, ""); SUBVISTA = null; ir("perfil"); render(); }, local);
        const json = JSON.stringify({datos: {perfil: {edad: resp, sexo:"H", estatura:175, peso:72, actividad:1.375, objetivo:"bajar"}}});
        await P.pag.setInputFiles("#archivo-import", {name:"r.json", mimeType:"application/json", buffer: Buffer.from(json)}); await P.pag.waitForSelector("#cf-si", {timeout:5000}); await clic(P.pag, "#cf-si"); await P.pag.waitForTimeout(350);
        await recarga(P.pag); const x = await lee(P.pag); act["imp_"+id] = {local, respaldo: resp, despues: x};
        cs.push(chk(`R7-01 ${id} · respaldo importado (clic real): este equipo tenía ${JSON.stringify(local)}, el respaldo trae ${JSON.stringify(resp)} → protegido tras recargar, sin metas, con aviso y los dos valores anotados`,
          protEsp([local, resp], []) && protegido(x) && x.avisoPersistente && conserva(x, [local, resp], "edad"), act["imp_"+id]));
      }
      // control positivo: el mismo dato en los dos (30 y 30) no crea conflicto y las metas siguen
      await P.pag.evaluate(()=>{ __ponPerfil(30, ""); S.perfil.objetivo = "mantener"; guardar("perfil"); SUBVISTA = null; ir("perfil"); render(); });
      await P.pag.setInputFiles("#archivo-import", {name:"r.json", mimeType:"application/json", buffer: Buffer.from(JSON.stringify({datos:{perfil:{edad:30, sexo:"H", estatura:175, peso:72, actividad:1.375, objetivo:"mantener"}}}))});
      await P.pag.waitForSelector("#cf-si", {timeout:5000}); await clic(P.pag, "#cf-si"); await P.pag.waitForTimeout(350); await recarga(P.pag);
      const x = await lee(P.pag), kEsp = Math.round((10*72 + 6.25*175 - 5*30 + 5)*1.375); act.impControl = {...x, kcalEsperada: kEsp};
      cs.push(chk(`R7-01 (control) · respaldo con la MISMA edad (30 y 30): sin conflicto, metas normales (${kEsp} kcal calculadas aquí con Mifflin-St Jeor)`, x.seguro===false && x.conf==null && Math.abs(Math.round(x.kcal) - kEsp) <= 1, act.impControl));
      if(P.errores.length) cs.push(chk("sin errores de página (respaldo)", false, P.errores.slice(0,3)));
      await P.ctx.close(); }
    return {checks: cs, actual: act};
  }};
};
