// Bloque D (R9-10 … R9-12): cola persistente, idempotente y por propietario de lo «eliminado por revisar». Todo pasa por el
// motor REAL (sincroniza → combinaSync → anotaBorrado/aplicaSeccion/vuelcaBorrados) contra el servidor del repositorio
// (worker/index.js sobre SQLite en memoria); nada se marca «aplicado» a mano. Escenario base de cada caso: un gasto de
// $1.000 sincronizado en A y B; A lo ELIMINA y B (sin internet) le cambia el monto a $1.500. Resultado esperado (sale del
// escenario, no del motor): el gasto queda eliminado en todos los equipos y la versión de $1.500 queda UNA vez en
// «Eliminados por revisar» (en A, B y un equipo nuevo), también después de recargar. Las peticiones a la red se anotan.
export default h => {
  const {paso, sync, espera, dosEquipos, equipoNuevo, ronda, recarga, cierra, HTML, AYUDA, AYUDA7} = h;
  const gasto = id => ({id, fecha:"2027-01-04", monto:1000, tienda:"QA cola", origen:"manual", ref:"qa-ref-" + id});
  const LEE = (p, id) => p.evaluate(id=>{ let cola = 0; try{ cola = (JSON.parse(localStorage.getItem(claveLocal("borr_pend")) || "[]") || []).length; }catch(e){ cola = -1; }
    return {dueno: DUENO, vivo: (S.prefs.gastos||[]).filter(x=>x.id===id).map(x=>x.monto), rev: (S.prefs.borradosRevisar||[]).filter(x=>String(x.c).endsWith(":" + id)).map(x=>x.valor && x.valor.monto),
      cola, mem: typeof BORR_PEND!=="undefined" ? BORR_PEND.length : null}; }, id);
  const UNA = r => r.vivo.length===0 && r.rev.length===1 && r.rev[0]===1500;
  // intercepta /api/sync2/<sección> de UNA página; anota método, sección, estado y hora; «haz» decide qué hacer con cada petición
  const intercepta = async (p, red, haz) => p.route(/\/api\/sync2\//, async route=>{ const rq = route.request(), sec = new URL(rq.url()).pathname.split("/").pop();
    const e = {m: rq.method(), sec, t: Date.now()}; red.push(e); let r; try{ r = await haz(e, route); }catch(x){ r = 1; } if(r===undefined) try{ await route.fallback(); }catch(x){} });
  const DESCONECTA = () => { ALM.set("sync_pausa", Object.assign({}, SYNC, {pausa: new Date().toISOString()})); SYNC = {}; SYNC_GEN++; guardaSync(); if(DUENO!=="sin_sesion") cambiaDueno("sin_sesion"); };
  const CONECTA = codigo => { const d = duenoDeCodigo(codigo); cambiaDueno(d); const pausa = ALM.get("sync_pausa");
    if(pausa && pausa.codigo===codigo){ SYNC = Object.assign({}, pausa); delete SYNC.pausa; delete SYNC.inicial; SYNC.sucio = Object.fromEntries(CLAVES.map(k=>[k, 1])); ALM.del("sync_pausa"); }
    else { SYNC = Object.assign(ALM.get("sync") || {}, {codigo}); if(!SYNC.est) SYNC.inicial = true; } SYNC_GEN++; guardaSync(); };
  const fondo = p => p.evaluate(()=>{ window.__s = sincroniza().then(r=>({ok:true, r}), e=>({ok:false, e: String(e.message||e), cancelada: !!e.cancelada})); });
  const reabre = async (E) => { const q = await E.B.ctx.newPage(); await q.goto(E.base + HTML);
    await q.waitForFunction(()=>typeof S!=="undefined" && typeof planificaSemana==="function" && typeof render==="function"); await q.addScriptTag({content: AYUDA}); await q.addScriptTag({content: AYUDA7}); return q; };
  // prepara el conflicto (sin sincronizar B todavía)
  const prepara = async (nav, base, id) => {
    const E = await dosEquipos(nav, base, new Function(`S.prefs.gastos = [${JSON.stringify(gasto(id))}];`)); E.base = base;
    E.B.red.estado = "caida";
    await E.A.pag.evaluate(id=>{ S.prefs.gastos = S.prefs.gastos.filter(x=>x.id!==id); guardar("prefs"); }, id); await espera(400); E.sA = await sync(E.A.pag);
    // B además anota OTRO gasto propio: así su sincronización tiene que SUBIR la sección (y la subida se puede retener)
    await E.B.pag.evaluate(id=>{ const x = S.prefs.gastos.find(y=>y.id===id); x.monto = 1500; S.prefs.gastos.push({id: id + "-extra", fecha:"2027-01-05", monto:333, tienda:"QA cola", origen:"manual", ref:"qa-ref-x-" + id}); guardar("prefs"); }, id); await espera(400);
    E.B.red.estado = "ok"; return E; };
  // cierre común: red sana, varias vueltas, recarga, equipo nuevo
  const final = async (nav, E, id, det) => {
    await E.B.pag.unroute(/\/api\/sync2\//).catch(()=>{}); E.B.red.estado = "ok";
    await ronda([E.B.pag, E.A.pag, E.B.pag, E.A.pag]); det.B = await LEE(E.B.pag, id); det.A = await LEE(E.A.pag, id);
    await recarga(E.B.pag); await sync(E.B.pag); det.Brec = await LEE(E.B.pag, id);
    const C = await equipoNuevo(nav, E.base, E.DB, E.codigo); await sync(C.pag); det.C = await LEE(C.pag, id); await cierra(C);
    return UNA(det.B) && UNA(det.A) && UNA(det.Brec) && UNA(det.C) && det.Brec.cola===0; };
  const caso = (cs, nav, base, nombre, id, falla) => paso(cs, nombre, async ()=>{
    const E = await prepara(nav, base, id), det = {red: []};
    try{ det.prep = {sA: E.sA && E.sA.ok}; const extra = await falla(E, det); const ok = await final(nav, E, id, det); det.red = det.red.map(x=>x.m + " " + x.sec + (x.r ? " → " + x.r : "")).slice(0, 24);
      return {ok: ok && extra!==false, det}; }
    finally{ await cierra(E.A, E.B); } });
  return {
  async "COL-R10"(nav, base){
    const cs = [], act = {};
    // 1 · registrada y con la sincronización sin terminar (PUT retenido) → recarga
    await caso(cs, nav, base, "R9-10 #1 · B combina (la versión de $1.500 queda por revisar) pero su subida queda EN CURSO y la página se recarga: tras recargar la copia sigue (una vez) en B, A y un equipo nuevo", "qa-c1", async (E, det)=>{
      let suelta; const ret = new Promise(r=>{ suelta = r; });
      await intercepta(E.B.pag, det.red, async (e, route)=>{ if(e.m==="PUT" && e.sec==="prefs"){ e.r = "retenida"; await ret; await route.abort().catch(()=>{}); return 1; } });
      await fondo(E.B.pag); await espera(1500); det.durante = await LEE(E.B.pag, "qa-c1");
      await recarga(E.B.pag); suelta(); det.trasRecarga = await LEE(E.B.pag, "qa-c1");
      return det.red.some(x=>x.m==="PUT" && x.sec==="prefs") && (det.trasRecarga.rev.length===1 || det.trasRecarga.cola===1); });
    // 2 · aplicado y error en una sección posterior → recarga antes de reintentar
    await caso(cs, nav, base, "R9-10 #2 · la sección de gastos se aplicó y una sección POSTERIOR (registro) falla al subir; la persona recarga antes de reintentar: la copia por revisar no se pierde", "qa-c2", async (E, det)=>{
      await E.B.pag.evaluate(()=>{ S.registro = (S.registro||[]).concat({id:"qa-c2-reg", fecha:"2027-01-04", franja:"Almuerzo", nombre:"Plato QA", cantidad:"1 porción", nut:{kcal:400}, costo:900}); guardar("registro"); }); await espera(400);
      await intercepta(E.B.pag, det.red, async (e, route)=>{ if(e.m==="PUT" && e.sec==="registro"){ e.r = "500"; await route.fulfill({status:500, contentType:"application/json", body: JSON.stringify({error:"falla de prueba"})}); return 1; } });
      det.s = await sync(E.B.pag); det.trasError = await LEE(E.B.pag, "qa-c2");
      await E.B.pag.unroute(/\/api\/sync2\//); await recarga(E.B.pag); det.trasRecarga = await LEE(E.B.pag, "qa-c2");
      return det.s.ok===false && det.red.some(x=>x.sec==="prefs") && det.red.some(x=>x.sec==="registro" && x.r==="500") && det.trasRecarga.rev.length===1; });
    // 3 · error al BAJAR
    await caso(cs, nav, base, "R9-10 #3 · el GET de la sección falla (500): nada se combina ni se anota; al reintentar con la red sana la copia queda una vez", "qa-c3", async (E, det)=>{
      await intercepta(E.B.pag, det.red, async (e, route)=>{ if(e.m==="GET" && e.sec==="prefs"){ e.r = "500"; await route.fulfill({status:500, contentType:"application/json", body: JSON.stringify({error:"falla de prueba"})}); return 1; } });
      det.s = await sync(E.B.pag); det.trasError = await LEE(E.B.pag, "qa-c3");
      return det.s.ok===false && det.trasError.vivo.join()==="1500" && det.trasError.rev.length===0; });
    // 4 · error al SUBIR → recarga
    await caso(cs, nav, base, "R9-10 #4 · el PUT de la sección falla (500) después de combinar y aplicar; recarga: la copia por revisar no se pierde", "qa-c4", async (E, det)=>{
      await intercepta(E.B.pag, det.red, async (e, route)=>{ if(e.m==="PUT" && e.sec==="prefs"){ e.r = "500"; await route.fulfill({status:500, contentType:"application/json", body: JSON.stringify({error:"falla de prueba"})}); return 1; } });
      det.s = await sync(E.B.pag); det.trasError = await LEE(E.B.pag, "qa-c4");
      await E.B.pag.unroute(/\/api\/sync2\//); await recarga(E.B.pag); det.trasRecarga = await LEE(E.B.pag, "qa-c4");
      return det.s.ok===false && det.trasRecarga.rev.length===1; });
    // 5 · 409 real del servidor
    await caso(cs, nav, base, "R9-10 #5 · mientras la subida de B espera, A guarda otro cambio: el servidor responde 409 a B, B vuelve a bajar y combinar; la copia queda una vez y el cambio de A se conserva", "qa-c5", async (E, det)=>{
      let suelta; const ret = new Promise(r=>{ suelta = r; }), visto = [];
      det.estadosPut = []; E.B.pag.on("response", r=>{ if(/\/api\/sync2\/prefs/.test(r.url()) && r.request().method()==="PUT") det.estadosPut.push(r.status()); });
      await intercepta(E.B.pag, det.red, async (e, route)=>{ if(e.m==="PUT" && e.sec==="prefs" && !visto.length){ visto.push(1); e.r = "retenida"; await ret; } });
      await fondo(E.B.pag); await espera(1200);
      await E.A.pag.evaluate(()=>{ S.prefs.presupuesto = 47777; guardar("prefs"); }); await espera(400); await sync(E.A.pag);
      suelta();
      det.s = await E.B.pag.evaluate(()=>window.__s); det.presB = await E.B.pag.evaluate(()=>S.prefs.presupuesto);
      det.trasB = await LEE(E.B.pag, "qa-c5");
      return det.estadosPut[0]===409 && det.estadosPut.includes(200) && det.presB===47777 && det.trasB.rev.length===1; });
    // 6 · reintentos repetidos
    await caso(cs, nav, base, "R9-10 #6 · cinco reintentos con la subida fallando: la cola no crece (una operación, mismo id) y «por revisar» no se duplica", "qa-c6", async (E, det)=>{
      await intercepta(E.B.pag, det.red, async (e, route)=>{ if(e.m==="PUT" && e.sec==="prefs"){ e.r = "500"; await route.fulfill({status:500, contentType:"application/json", body: JSON.stringify({error:"falla de prueba"})}); return 1; } });
      det.vueltas = []; for(let i=0; i<5; i++){ await sync(E.B.pag); await espera(200); det.vueltas.push(await LEE(E.B.pag, "qa-c6")); }
      return det.red.filter(x=>x.r==="500").length>=5 && det.vueltas.every(v=>v.rev.length<=1 && v.cola<=1 && (v.mem===null || v.mem<=1)); });
    // 7 · navegador cerrado
    await caso(cs, nav, base, "R9-10 #7 · la pestaña se CIERRA con la subida en curso; se vuelve a abrir la app en el mismo navegador: la copia por revisar está", "qa-c7", async (E, det)=>{
      let suelta; const ret = new Promise(r=>{ suelta = r; });
      await intercepta(E.B.pag, det.red, async (e, route)=>{ if(e.m==="PUT" && e.sec==="prefs"){ e.r = "retenida"; await ret; await route.abort().catch(()=>{}); return 1; } });
      await fondo(E.B.pag); await espera(1500); await E.B.pag.close(); suelta();
      E.B.pag = await reabre(E); await espera(600); det.trasAbrir = await LEE(E.B.pag, "qa-c7");
      return det.trasAbrir.rev.length===1; });
    // 8 · cambio de cuenta durante la sincronización
    await caso(cs, nav, base, "R9-10 #8 · con la subida en curso, el equipo cambia a OTRA cuenta: la copia no aparece en la otra cuenta y queda en la suya al volver", "qa-c8", async (E, det)=>{
      let suelta; const ret = new Promise(r=>{ suelta = r; });
      await intercepta(E.B.pag, det.red, async (e, route)=>{ if(e.m==="PUT" && e.sec==="prefs"){ e.r = "retenida"; await ret; } });
      await fondo(E.B.pag); await espera(1500); det.d0 = await E.B.pag.evaluate(()=>DUENO);
      await E.B.pag.evaluate(()=>{ cambiaDueno("c-qa10otra"); }); suelta(); await espera(800);
      det.otra = await LEE(E.B.pag, "qa-c8"); det.s = await E.B.pag.evaluate(()=>window.__s);
      await E.B.pag.evaluate(d=>{ cambiaDueno(d); }, det.d0); await espera(300); det.vuelta = await LEE(E.B.pag, "qa-c8");
      return det.otra.dueno==="c-qa10otra" && det.otra.rev.length===0 && det.vuelta.dueno===det.d0 && (det.vuelta.rev.length===1 || det.vuelta.cola===1); });
    // 9 · cambio de código de sincronización
    await caso(cs, nav, base, "R9-10 #9 · con la subida en curso, la persona desconecta y conecta OTRO código (mismas operaciones que la pantalla Sincronizar): la copia no aparece en el espacio del otro código y vuelve con el código original", "qa-c9", async (E, det)=>{
      let suelta; const ret = new Promise(r=>{ suelta = r; });
      await intercepta(E.B.pag, det.red, async (e, route)=>{ if(e.m==="PUT" && e.sec==="prefs" && !e.otro){ e.r = "retenida"; await ret; } });
      await fondo(E.B.pag); await espera(1500); det.d0 = await E.B.pag.evaluate(()=>DUENO);
      const otro = "QA10Z-ZZZZZ-ZZZZZ-ZZZZZ-ZZZZ" + "Z";
      await E.B.pag.evaluate(([c, D, C])=>{ (0, eval)("(" + D + ")")(); (0, eval)("(" + C + ")")(c); }, [otro, String(DESCONECTA), String(CONECTA)]); suelta(); await espera(800);
      det.otra = await LEE(E.B.pag, "qa-c9");
      await E.B.pag.evaluate(([c, D, C])=>{ (0, eval)("(" + D + ")")(); (0, eval)("(" + C + ")")(c); }, [E.codigo, String(DESCONECTA), String(CONECTA)]); await espera(300); det.vuelta = await LEE(E.B.pag, "qa-c9");
      return det.otra.dueno!==det.d0 && det.otra.rev.length===0 && det.vuelta.dueno===det.d0 && (det.vuelta.rev.length===1 || det.vuelta.cola===1); });
    // 10 · cambio de generación
    await caso(cs, nav, base, "R9-10 #10 · con la subida en curso cambia la generación de la sincronización (la vuelta queda cancelada): la copia no se descarta", "qa-c10", async (E, det)=>{
      let suelta; const ret = new Promise(r=>{ suelta = r; });
      await intercepta(E.B.pag, det.red, async (e, route)=>{ if(e.m==="PUT" && e.sec==="prefs" && !det.sueltoYa){ e.r = "retenida"; await ret; } });
      await fondo(E.B.pag); await espera(1500); await E.B.pag.evaluate(()=>{ SYNC_GEN++; }); det.sueltoYa = true; suelta(); await espera(800);
      det.s = await E.B.pag.evaluate(()=>window.__s); await recarga(E.B.pag); det.trasRecarga = await LEE(E.B.pag, "qa-c10");
      return !!(det.s && det.s.cancelada) && (det.trasRecarga.rev.length===1 || det.trasRecarga.cola===1); });
    // 11 · eliminación frente a edición simultánea, orden inverso (B sube primero la edición; A sincroniza después)
    await paso(cs, "R9-11 #11 · orden inverso: B sube primero la edición ($1.500) y DESPUÉS A sincroniza su eliminación: queda eliminado y la copia por revisar una vez en A, B y un equipo nuevo", async ()=>{
      const id = "qa-c11", E = await dosEquipos(nav, base, new Function(`S.prefs.gastos = [${JSON.stringify(gasto(id))}];`)); E.base = base; const det = {};
      try{ E.A.red.estado = "caida";
        await E.A.pag.evaluate(id=>{ S.prefs.gastos = S.prefs.gastos.filter(x=>x.id!==id); guardar("prefs"); }, id);
        await E.B.pag.evaluate(id=>{ S.prefs.gastos.find(y=>y.id===id).monto = 1500; guardar("prefs"); }, id); await espera(400); await sync(E.B.pag);
        E.A.red.estado = "ok"; det.sA = await sync(E.A.pag);
        // 12 · justo después de la sincronización de A (su sección de gastos NO cambió: ya no tenía el gasto)
        det.A_inmediato = await LEE(E.A.pag, id);
        await ronda([E.B.pag, E.A.pag, E.B.pag]); det.A = await LEE(E.A.pag, id); det.B = await LEE(E.B.pag, id);
        await recarga(E.A.pag); det.Arec = await LEE(E.A.pag, id);
        const C = await equipoNuevo(nav, base, E.DB, E.codigo); await sync(C.pag); det.C = await LEE(C.pag, id); await cierra(C);
        act.c11 = det;
        return {ok: UNA(det.A) && UNA(det.B) && UNA(det.Arec) && UNA(det.C), det}; }
      finally{ await cierra(E.A, E.B); } });
    await paso(cs, "R9-11 #12 · la eliminación local se mantiene frente a una edición remota y la sección local queda IGUAL: la copia por revisar se anota en ESE equipo en esa misma sincronización (antes se descartaba)", async ()=>{
      const d = act.c11 || {}; return {ok: !!d.A_inmediato && UNA(d.A_inmediato), det: {A_inmediato: d.A_inmediato}}; });
    // 13 · 14 · 15 · base sana: restaurar, recargar, repetir
    await paso(cs, "R9-12 #13 · la persona RESTAURA la copia (clic real en Eliminados por revisar): vuelve con $1.500 en A, B y un equipo nuevo, deja de estar por revisar y no se vuelve a anotar en las vueltas siguientes", async ()=>{
      const id = "qa-c13", E = await prepara(nav, base, id), det = {};
      try{ await ronda([E.B.pag, E.A.pag, E.B.pag]); det.antes = await LEE(E.B.pag, id);
        await E.B.pag.evaluate(()=>modalSync()); await E.B.pag.waitForSelector("[data-restaura]", {timeout:5000}); await E.B.pag.click("[data-restaura]"); await espera(400);
        await E.B.pag.evaluate(()=>{ if(typeof cierraModal==="function") cierraModal(); });
        await ronda([E.B.pag, E.A.pag, E.B.pag, E.A.pag]); await recarga(E.A.pag); await sync(E.A.pag);
        const C = await equipoNuevo(nav, base, E.DB, E.codigo); await sync(C.pag);
        const ok1 = r => r.vivo.join()==="1500" && r.rev.length===0;
        det.A = await LEE(E.A.pag, id); det.B = await LEE(E.B.pag, id); det.C = await LEE(C.pag, id); await cierra(C);
        return {ok: UNA(det.antes) && ok1(det.A) && ok1(det.B) && ok1(det.C), det}; }
      finally{ await cierra(E.A, E.B); } });
    await paso(cs, "R9-12 #14 · #15 · sincronización correcta, recarga, tres vueltas más y un tercer equipo: la copia está UNA vez en cada equipo y la cola guardada queda vacía (nada pendiente sin motivo)", async ()=>{
      const id = "qa-c14", E = await prepara(nav, base, id), det = {};
      try{ det.s = await sync(E.B.pag); det.inmediato = await LEE(E.B.pag, id);
        await recarga(E.B.pag); det.rec = await LEE(E.B.pag, id);
        await ronda([E.B.pag, E.A.pag], 3); await recarga(E.B.pag); await sync(E.B.pag);
        const C = await equipoNuevo(nav, base, E.DB, E.codigo); await ronda([C.pag, E.B.pag, C.pag]);
        det.A = await LEE(E.A.pag, id); det.B = await LEE(E.B.pag, id); det.C = await LEE(C.pag, id); await cierra(C);
        return {ok: det.s.ok && UNA(det.inmediato) && UNA(det.rec) && UNA(det.A) && UNA(det.B) && UNA(det.C) && det.B.cola===0, det}; }
      finally{ await cierra(E.A, E.B); } });
    // R9-12 · sin recorte silencioso: 301 copias por revisar por el motor real (A elimina 301 gastos que B, sin internet, edita)
    await paso(cs, "R9-12 · A elimina 301 gastos mientras B (sin internet) les cambia el monto: después de sincronizar están las 301 copias por revisar en B y en A (antes se recortaba a 300 sin aviso)", async ()=>{
      const N = 301, E = await dosEquipos(nav, base, new Function(`S.prefs.gastos = Array.from({length:${N}}, (_, i)=>({id:"qa-t-"+i, fecha:"2027-01-04", monto:1000+i, tienda:"QA tope", origen:"manual", ref:"qa-tref-"+i}));`)), det = {};
      try{ E.B.red.estado = "caida";
        await E.A.pag.evaluate(()=>{ S.prefs.gastos = S.prefs.gastos.filter(x=>!String(x.id).startsWith("qa-t-")); guardar("prefs"); }); await espera(400); await sync(E.A.pag);
        await E.B.pag.evaluate(()=>{ S.prefs.gastos.forEach(x=>{ if(String(x.id).startsWith("qa-t-")) x.monto += 500; }); guardar("prefs"); }); await espera(400);
        E.B.red.estado = "ok"; await ronda([E.B.pag, E.A.pag, E.B.pag, E.A.pag]);
        const cuenta = p => p.evaluate(()=>({rev: (S.prefs.borradosRevisar||[]).filter(x=>/:qa-t-\d+$/.test(String(x.c))).length, vivos: (S.prefs.gastos||[]).filter(x=>String(x.id).startsWith("qa-t-")).length}));
        det.B = await cuenta(E.B.pag); det.A = await cuenta(E.A.pag);
        return {ok: det.B.rev===N && det.A.rev===N && det.B.vivos===0 && det.A.vivos===0, det}; }
      finally{ await cierra(E.A, E.B); } });
    // controles de causalidad
    await paso(cs, "Control · A elimina y B NO edita: nada queda «por revisar» (no hay falsos positivos); B edita y A NO elimina: el gasto queda con $1.500 y nada por revisar", async ()=>{
      const det = {};
      { const id = "qa-k1", E = await dosEquipos(nav, base, new Function(`S.prefs.gastos = [${JSON.stringify(gasto(id))}];`));
        try{ await E.A.pag.evaluate(id=>{ S.prefs.gastos = S.prefs.gastos.filter(x=>x.id!==id); guardar("prefs"); }, id); await espera(400); await ronda([E.A.pag, E.B.pag, E.A.pag]);
          det.borra = {A: await LEE(E.A.pag, id), B: await LEE(E.B.pag, id)}; } finally{ await cierra(E.A, E.B); } }
      { const id = "qa-k2", E = await dosEquipos(nav, base, new Function(`S.prefs.gastos = [${JSON.stringify(gasto(id))}];`));
        try{ await E.B.pag.evaluate(id=>{ S.prefs.gastos.find(y=>y.id===id).monto = 1500; guardar("prefs"); }, id); await espera(400); await ronda([E.B.pag, E.A.pag, E.B.pag]);
          det.edita = {A: await LEE(E.A.pag, id), B: await LEE(E.B.pag, id)}; } finally{ await cierra(E.A, E.B); } }
      const nada = r => r.rev.length===0;
      return {ok: [det.borra.A, det.borra.B].every(r=>nada(r) && !r.vivo.length) && [det.edita.A, det.edita.B].every(r=>nada(r) && r.vivo.join()==="1500"), det}; });
    return {checks: cs, actual: act};
  }};
};
