// R7-04 (P0): datos, avisos, respaldos, cuarentena y sincronización de cada PROPIETARIO aislados en el mismo teléfono.
export default h => {
  const {abre, recarga, chk, paso, pasoReq, sync, espera, clic, cierra, d1Memoria, conServidorSync, nuevoCod, ayuda7} = h;
  // equipo que crea una cuenta con datos propios (presupuesto y alergia distintos), por la interfaz interna de sincronización
  const cuenta = async (nav, base, DB, pres, alergia) => { const E = await abre(nav, base); await conServidorSync(E.ctx, DB); const codigo = nuevoCod();
    await E.pag.evaluate(([c, p, a])=>{ __adulto(); S.prefs.presupuesto = p; S.prefs.alergias = [a]; S.prefs.gastos = [{id:"g-"+a, fecha:"2027-01-04", monto:p/10, tienda:"QA "+a, origen:"manual", ref:"qa-"+a}];
      guardar("perfil","prefs"); if(typeof adoptaLocal==="function") adoptaLocal(duenoDeCodigo(c)); SYNC = {codigo:c}; SYNC_GEN++; guardaSync(); }, [codigo, pres, alergia]);
    await espera(400); await sync(E.pag); await espera(300); await sync(E.pag); return {E, codigo}; };
  const foto = p => p.evaluate(()=>({pres: S.prefs.presupuesto, alergias: (S.prefs.alergias||[]).slice().sort(), gastos: (typeof gastos==="function" ? gastos() : (S.prefs.gastos||[])).filter(g=>!g.anulado).map(g=>g.tienda).sort(),
    dueno: typeof DUENO!=="undefined" ? DUENO : null, codigo: SYNC.codigo || null, avisos: typeof avisosTodos==="function" ? avisosTodos().avisos.length : null,
    cuarentena: Object.keys(typeof leeCuarentena==="function" ? leeCuarentena() : {}).length, respaldo: !!(typeof respaldoSync==="function" && respaldoSync())}));
  // cambio de cuenta POR LA INTERFAZ: Desconectar (si hay) → escribir el código → «Usar código»
  const usaCodigo = async (p, codigo, eleccion) => {
    await p.evaluate(()=>modalSync()); await espera(150);
    if(await p.locator("#sy-sale").count()){ await clic(p, "#sy-sale"); await clic(p, "#cf-si"); await espera(150); await p.evaluate(()=>modalSync()); await espera(150); }
    await p.fill("#sy-cod", codigo); await clic(p, "#sy-usa");
    if(eleccion){ await p.waitForSelector(eleccion==="sumar" ? "#sy-suma" : "#sy-aparte", {timeout:8000}); await clic(p, eleccion==="sumar" ? "#sy-suma" : "#sy-aparte"); }
    await p.waitForFunction(()=>{ const m = document.querySelector("#modal"); return m && /Equipo conectado|⚠/.test(m.textContent); }, null, {timeout:15000}).catch(()=>{});
    const txt = await p.evaluate(()=>{ const m = document.querySelector("#modal"); const t = m ? m.textContent : ""; if(typeof cierraModal==="function") cierraModal(); return t; }); await espera(300); return txt; };
  // servidor: lo que la cuenta tiene guardado (leído por un equipo NUEVO, sin datos propios)
  const servidor = async (nav, base, DB, codigo) => { const L = await abre(nav, base); await conServidorSync(L.ctx, DB);
    await L.pag.evaluate(c=>{ SYNC = {codigo:c, inicial:true}; SYNC_GEN++; guardaSync(); }, codigo); await sync(L.pag); const f = await foto(L.pag); await L.ctx.close(); return f; };
  return {
  async "CTA-R8"(nav, base){
    const cs = [], act = {}, DB = d1Memoria();
    const {E: EA, codigo: cA} = await cuenta(nav, base, DB, 41111, "maní");
    const {E: EB, codigo: cB} = await cuenta(nav, base, DB, 52222, "soya"); await cierra(EB);
    act.servA0 = await servidor(nav, base, DB, cA); act.servB0 = await servidor(nav, base, DB, cB);
    cs.push(chk("preparación: cuenta A (41.111, maní) y cuenta B (52.222, soya) en el servidor del repositorio", act.servA0.pres===41111 && act.servB0.pres===52222 && act.servB0.alergias.join()==="soya", {A: act.servA0, B: act.servB0}));
    const P = EA.pag; await ayuda7(P);
    // A · A → B → A por la interfaz, con un cambio de A sin sincronizar antes de cambiar
    await P.evaluate(()=>{ S.prefs.presupuesto = 41500; guardar("prefs"); });
    await paso(cs, "R7-04 A · teléfono con la cuenta A pasa a la cuenta B (Desconectar → código B): ve SOLO lo de B (52.222, soya, sus gastos); nada de A en pantalla ni en el servidor de B", async ()=>{
      act.msgB = await usaCodigo(P, cB); await sync(P); act.enB = await foto(P); act.servB1 = await servidor(nav, base, DB, cB);
      return {ok: act.enB.pres===52222 && act.enB.alergias.join()==="soya" && !act.enB.gastos.includes("QA maní") && act.servB1.pres===52222 && act.servB1.alergias.join()==="soya" && !act.servB1.gastos.includes("QA maní"),
        det: {mensaje: act.msgB.slice(0,200), enB: act.enB, servidorB: act.servB1}}; });
    await paso(cs, "R7-04 A · vuelve a la cuenta A: aparece lo de A, INCLUIDO el cambio que no alcanzó a sincronizar (41.500), y la alergia a maní", async ()=>{
      await usaCodigo(P, cA); await sync(P); act.enA = await foto(P); act.servA1 = await servidor(nav, base, DB, cA);
      return {ok: act.enA.pres===41500 && act.enA.alergias.join()==="maní" && act.servA1.pres===41500 && act.servA1.alergias.join()==="maní", det: {enA: act.enA, servidorA: act.servA1}}; });
    // E · G · avisos y cuarentena de A no se ven en B
    await paso(cs, "R7-04 E/G · avisos de seguridad y comidas en cuarentena de la cuenta A NO aparecen en la cuenta B y vuelven al regresar a A", async ()=>{
      await P.evaluate(()=>{ anotaAvisosSeguridad([{k:"prefs", c:"p:alergias", motivos:["prueba QA de A"], fecha: hoyISO()}]); guardaCuarentena({"1|Almuerzo": {x:{rec:"qa"}, nombre:"Plato QA de A", motivo:"prueba", fecha: hoyISO(), codigo: SYNC.codigo}}); });
      const a0 = await foto(P), dA = await P.evaluate(()=>typeof DUENO!=="undefined" ? DUENO : null); await usaCodigo(P, cB); const b = await foto(P);
      const guardadoA = await P.evaluate(d=>{ const g = nm => typeof ALM!=="undefined" ? ALM.get(nm, d) : JSON.parse(localStorage.getItem("ma_"+nm)||"null"); return {cuar: Object.keys(g("plan_cuarentena")||{}).length, avisos: ((g("seg_revisar")||{}).avisos||[]).length}; }, dA);
      await usaCodigo(P, cA); const a1 = await foto(P), bloq = await P.evaluate(()=>(S.prefs.planBloqueadas||[]).some(x=>x.nombre==="Plato QA de A")); act.avisos = {a0, b, guardadoA, a1, bloqueadaEnA: bloq};
      // la cuarentena de A se resuelve al sincronizar A (vuelve al plan o queda anotada como bloqueada): no se pierde
      return {ok: a0.avisos>=1 && a0.cuarentena===1 && b.avisos===0 && b.cuarentena===0 && guardadoA.cuar===1 && guardadoA.avisos>=1 && a1.avisos>=1 && (a1.cuarentena===1 || bloq), det: act.avisos}; });
    // B · C · cambio de cuenta MIENTRAS corre una sincronización (respuesta de bajada o de subida demorada)
    for(const [id, metodo] of [["B", "GET"], ["C", "PUT"]]){
      await paso(cs, `R7-04 ${id} · se cambia a la cuenta B mientras una sincronización de A espera la respuesta (${metodo} demorado 2 s): lo que llega de A no entra en B; B y el servidor de B quedan intactos`, async ()=>{
        await P.evaluate(m=>{ const f0 = window.__fetch0 || (window.__fetch0 = window.fetch); window.fetch = async (u, o) => { const r = await f0(u, o); if(String(u).includes("api/sync2/") && ((o&&o.method)||"GET")===m) await new Promise(ok=>setTimeout(ok, 2000)); return r; }; }, metodo);
        await P.evaluate(()=>{ S.prefs.presupuesto = 41700; S.prefs.alergias = ["maní","sésamo"]; guardar("prefs"); window.__corre = sincroniza().catch(e=>String(e.message||e)); });
        await espera(900); await usaCodigo(P, cB); await P.evaluate(()=>window.__corre); await espera(2500);
        await P.evaluate(()=>{ window.fetch = window.__fetch0; }); await sync(P);
        const b = await foto(P), sb = await servidor(nav, base, DB, cB); act["vuelo"+id] = {b, servidorB: sb};
        const r = {ok: b.pres===52222 && b.alergias.join()==="soya" && sb.pres===52222 && sb.alergias.join()==="soya", det: act["vuelo"+id]};
        await usaCodigo(P, cA); await sync(P); return r; });
    }
    await paso(cs, "R7-04 B/C · y la cuenta A conserva su cambio (41.700, maní + sésamo) después de esas interrupciones", async ()=>{
      const a = await foto(P), sa = await servidor(nav, base, DB, cA); act.aFinal = {a, sa};
      return {ok: a.pres===41700 && a.alergias.join()==="maní,sésamo" && sa.pres===41700 && sa.alergias.join()==="maní,sésamo", det: act.aFinal}; });
    // H · sin internet: cambio en A, paso a B sin internet, vuelve internet → nada de A sube a B
    await pasoReq(cs, P, ["cambiaDueno"], "R7-04 H · sin internet: un cambio en A (41.800) y el paso a la cuenta B; al volver internet, B no recibe nada de A", async ()=>{
      await EA.ctx.setOffline(true); await P.evaluate(()=>{ S.prefs.presupuesto = 41800; guardar("prefs"); });
      await P.evaluate(c=>{ cambiaDueno(duenoDeCodigo(c)); SYNC = Object.assign(ALM.get("sync")||{}, {codigo:c}); SYNC_GEN++; guardaSync(); }, cB); await espera(300);
      await EA.ctx.setOffline(false); await sync(P); const b = await foto(P), sb = await servidor(nav, base, DB, cB); act.offline = {b, sb};
      return {ok: b.pres===52222 && sb.pres===52222 && sb.alergias.join()==="soya", det: act.offline}; });
    // I · dos pestañas del mismo teléfono: la otra pestaña sigue en A y avisa
    await pasoReq(cs, P, ["cambiaDueno"], "R7-04 I · dos pestañas: con la pestaña 1 en A, la pestaña 2 cambia a B → la pestaña 1 avisa y sus cambios siguen yendo SOLO a A", async ()=>{
      await usaCodigo(P, cA); const P2 = await EA.ctx.newPage(); await P2.goto(base + h.HTML); await P2.waitForFunction(()=>typeof S!=="undefined" && typeof render==="function"); await espera(800);
      await P2.evaluate(c=>{ cambiaDueno(duenoDeCodigo(c)); SYNC = Object.assign(ALM.get("sync")||{}, {codigo:c}); SYNC_GEN++; guardaSync(); }, cB); await espera(500);
      const aviso = await P.evaluate(()=>!!document.querySelector("[data-otro-dueno]"));
      await P.evaluate(()=>{ S.prefs.presupuesto = 41900; guardar("prefs"); }); await espera(600);
      const enB = await P2.evaluate(()=>ALM.get("prefs").presupuesto), enA = await P.evaluate(()=>ALM.get("prefs").presupuesto); await P2.close();
      act.pestanas = {aviso, enB, enA}; return {ok: aviso && enB===52222 && enA===41900, det: act.pestanas}; });
    if(EA.errores.length) cs.push(chk("sin errores de página (cambios de cuenta)", false, EA.errores.slice(0,3)));
    await cierra(EA);
    // L · datos SIN cuenta en un teléfono: conectar a una cuenta existente pregunta; «dejar aparte» no mezcla, «sumar» sí
    for(const eleccion of ["aparte", "sumar"]){
      const L = await abre(nav, base); await conServidorSync(L.ctx, DB);
      await L.pag.evaluate(()=>{ __adulto(); S.prefs.presupuesto = 63333; S.prefs.alergias = ["huevo"]; guardar("perfil","prefs"); }); await espera(500);
      await paso(cs, `R7-04 L · teléfono con datos SIN cuenta (63.333, huevo) se conecta a la cuenta B: pregunta, y «${eleccion==="sumar" ? "Son míos: sumarlos" : "Dejarlos aparte"}» ${eleccion==="sumar" ? "suma la alergia a huevo a la cuenta (decisión explícita)" : "no mezcla nada: B queda igual y lo local sigue en el teléfono"}`, async ()=>{
        const txt = await usaCodigo(L.pag, cB, eleccion); await sync(L.pag); const f = await foto(L.pag), sb = await servidor(nav, base, DB, cB);
        const local = await L.pag.evaluate(()=>typeof ALM!=="undefined" ? ALM.get("prefs", "local") : null); act["local_"+eleccion] = {txt: txt.slice(0,160), f, sb, local: local && {pres: local.presupuesto, alergias: local.alergias}};
        const ok = eleccion==="aparte" ? f.pres===52222 && f.alergias.join()==="soya" && sb.alergias.join()==="soya" && local && local.presupuesto===63333
          : sb.alergias.includes("huevo") && sb.alergias.includes("soya") && local && local.presupuesto===63333;
        return {ok, det: act["local_"+eleccion]}; });
      await cierra(L);
    }
    // J · migración desde las claves antiguas, cortada a la mitad y repetida
    { const M = await abre(nav, base);
      await pasoReq(cs, M.pag, ["claveLocal"], "R7-04 J · migración desde ma_*: cortada a la mitad (una sección ya copiada, sin marca) y repetida al recargar → termina, no pisa lo ya copiado, deja las claves antiguas intactas y repetirla no cambia nada", async ()=>{
        const vieja = {presupuesto: 70707, alergias:["leche"], bienvenida:{hecho:true}};
        await M.pag.goto(new URL("datos/odepa.json", M.pag.url()).href);   // misma dirección, sin la app: nada de la app escribe mientras se prepara
        await M.pag.evaluate(v=>{ Object.keys(localStorage).filter(k=>k.startsWith("ma_")).forEach(k=>localStorage.removeItem(k));
          localStorage.setItem("ma_prefs", JSON.stringify(v)); localStorage.setItem("ma_perfil", JSON.stringify({edad:44, sexo:"M", estatura:160, peso:60, actividad:1.375, objetivo:"mantener"}));
          localStorage.setItem("ma_8/local/perfil", JSON.stringify({edad:45, sexo:"M", estatura:160, peso:60, actividad:1.375, objetivo:"mantener"}));   // copiada antes del corte (y editada después)
        }, vieja);
        await M.pag.goto(new URL(h.HTML, M.pag.url()).href); await M.pag.waitForFunction(()=>typeof S!=="undefined" && typeof render==="function"); await espera(500);
        const r1 = await M.pag.evaluate(()=>({pres: S.prefs.presupuesto, edad: S.perfil.edad, esq: JSON.parse(localStorage.getItem("ma_8/esquema")||"null"), viejaIntacta: JSON.parse(localStorage.getItem("ma_prefs")).presupuesto, dueno: DUENO}));
        const foto1 = await M.pag.evaluate(()=>JSON.stringify(Object.keys(localStorage).filter(k=>k.startsWith("ma_8/local/")).sort().map(k=>[k, localStorage.getItem(k)])));
        await M.pag.reload(); await M.pag.waitForFunction(()=>typeof S!=="undefined" && typeof render==="function"); await espera(500);
        const foto2 = await M.pag.evaluate(()=>JSON.stringify(Object.keys(localStorage).filter(k=>k.startsWith("ma_8/local/")).sort().map(k=>[k, localStorage.getItem(k)])));
        act.migra = {r1, igualAlRepetir: foto1===foto2};
        return {ok: r1.pres===70707 && r1.edad===45 && r1.esq && r1.esq.version===8 && r1.viejaIntacta===70707 && r1.dueno==="local" && foto1===foto2, det: act.migra}; });
      await cierra(M); }
    return {checks: cs, actual: act};
  }};
};
