// AUDITORÍA 11 · BLOQUE B (R22-AUD-09 marcas de fallo entre pestañas; R22-AUD-10 intención de borrado y confirmaciones antiguas).
// Lo esperado está escrito a mano, ANTES de ejecutar, desde la regla del propietario (no desde el código):
//  · R22-09: lo que una pestaña marca como fallo no lo puede borrar otra que escribe al mismo tiempo (ninguna actualización perdida),
//    en ningún orden; soltar un fallo no se lleva uno NUEVO de la misma sección marcado a la vez en otra pestaña; si el registro no se
//    puede guardar queda en la memoria de la pestaña (con aviso); cada cuenta ve solo lo suyo; el formato anterior se respeta.
//  · R22-10: una confirmación (ACK) que corresponde a una copia ANTERIOR al borrado no cierra la intención de ese borrado; solo la cierra
//    la lápida de ESE acto aceptada por el servidor o una restauración expresa. Lo borrado no reaparece tras recargar, cerrar, cambiar
//    el reloj, errores 409/500, importar un respaldo o recibir una copia antigua. Control: un borrado confirmado permanece y una
//    restauración expresa devuelve el registro una vez.
// Barreras deterministas: (a) en la pestaña que debe «llegar tarde» se DIFIEREN sus escrituras al almacenamiento de las claves de la
// marca (o de la intención) y se ejecutan después, en el orden en que se pidieron; (b) la respuesta del servidor a una subida (PUT) se
// RECIBE y la página queda detenida hasta que la prueba la suelta. Además, dos pestañas REALES sin reloj artificial que escriben a la
// vez. Datos SINTÉTICOS. Servidor del repositorio sobre SQLite en memoria (no es D1 de Cloudflare).
export default h => {
  const {abre, paso, cierra, espera, pestana, sync, ronda, dosEquipos, HTML, AYUDA, AYUDA7} = h;
  const PREP = String.raw`
  // marcas de fallo guardadas de esta cuenta (lista anterior + registros), sin depender de la versión
  window.__fallos22 = () => { const p = ALM_PRE + DUENO + "/fallo_sec"; const ks = Object.keys(localStorage).filter(x=>x.indexOf(p)===0);
    const s = new Set(); ks.forEach(x=>{ if(x===p){ try{ const v = JSON.parse(localStorage.getItem(x)); (Array.isArray(v) ? v : []).filter(y=>typeof y==="string" && y.charAt(0)!=="§").forEach(y=>s.add(y)); }catch(e){} }
      else if(x.indexOf(p + "/")===0) s.add(x.slice(p.length + 1).split("/")[0]); });
    return [...s].sort(); };
  // lo que la página cree (memoria + guardado)
  window.__estados22 = ks => Object.fromEntries(ks.map(k=>[k, estadoSeccion(k)]));
  window.__limpia22 = () => { const p = ALM_PRE + DUENO + "/"; Object.keys(localStorage).filter(x=>x.indexOf(p + "fallo_sec")===0 || x.indexOf(p + "borrar_int")===0).forEach(x=>localStorage.removeItem(x)); cargaFallo(); if(typeof cargaIntenciones==="function") cargaIntenciones(); };
  // BARRERA (a): difiere en ESTA pestaña las escrituras de las claves que empiezan con el prefijo, hasta __sueltaEsc22()
  window.__difiere22 = pref => { const s0 = Storage.prototype.setItem, r0 = Storage.prototype.removeItem, q = window.__cola22 = [];
    window.__s0_22 = s0; window.__r0_22 = r0;
    Storage.prototype.setItem = function(k, v){ if(String(k).indexOf(pref)===0){ q.push(["set", k, v]); return; } return s0.call(this, k, v); };
    Storage.prototype.removeItem = function(k){ if(String(k).indexOf(pref)===0){ q.push(["rm", k]); return; } return r0.call(this, k); }; return true; };
  window.__sueltaEsc22 = () => { Storage.prototype.setItem = window.__s0_22; Storage.prototype.removeItem = window.__r0_22; const q = window.__cola22 || [];
    q.forEach(([t, k, v])=>{ if(t==="set") localStorage.setItem(k, v); else localStorage.removeItem(k); }); window.__cola22 = []; return q.length; };
  // intenciones de borrado guardadas de esta cuenta (registros y lista anterior), por registro
  window.__int22 = k => { const p = ALM_PRE + DUENO + "/borrar_int"; const s = new Set();
    Object.keys(localStorage).filter(x=>x.indexOf(p)===0).forEach(x=>{ if(x===p){ try{ const v = JSON.parse(localStorage.getItem(x)) || {}; Object.keys(v[k] || {}).forEach(c=>s.add(c)); }catch(e){} }
      else { const r = x.slice(p.length + 1).split("/"); if(r[0]===k) s.add(decodeURIComponent(r[1] || "")); } });
    return [...s].sort(); };
  window.__r22 = () => (S.recetas||[]).filter(r=>/^qa22-/.test(r.id)).map(r=>r.id).sort();
  window.__ponRecetas22 = ids => { S.recetas = (S.recetas||[]).filter(r=>!/^qa22-/.test(r.id)).concat(ids.map(id=>({id, nombre:"Receta QA22 " + id.slice(-2), franja:"Almuerzo", porciones:1, ing:[], pasos:["Servir."]}))); guardar("recetas"); return true; };
  window.__borra22 = id => { S.recetas = S.recetas.filter(r=>r.id!==id); guardar("recetas"); return true; };
  // BARRERA (b): la respuesta del servidor a la próxima SUBIDA de la sección k se recibe y la página queda detenida hasta __sueltaPut22()
  window.__barPut22 = k => { const b = window.__bp22 = {k, recibida:false, estado:null}; b.p = new Promise(r=>{ b.suelta = r; });
    if(!window.__api0_22){ window.__api0_22 = apiSync2; apiSync2 = async function(ruta, codigo, opts){ const r = await window.__api0_22.apply(this, arguments); const x = window.__bp22;
      if(x && !x.recibida && opts && opts.method==="PUT" && ruta==="/" + x.k){ x.recibida = true; x.estado = r && r.status; await x.p; } return r; }; } return true; };
  window.__sueltaPut22 = () => { if(window.__bp22) window.__bp22.suelta(); return true; };
  window.__sync22 = () => { window.__res22 = null; sincroniza().then(r=>{ window.__res22 = {ok:true, subidas: r.subidas, bajadas: r.bajadas}; }, e=>{ window.__res22 = {ok:false, error: String(e && e.message || e).slice(0, 160)}; }); return true; };
  `;
  const prep = p => p.evaluate(P=>(0,eval)(P), PREP);
  const ev = (p, f, a) => p.evaluate(f, a);
  const espPut = async p => { for(let i = 0; i < 200; i++){ if(await p.evaluate(()=>!!(window.__bp22 && window.__bp22.recibida))) return true; await espera(50); } return false; };
  const espRes = async p => { for(let i = 0; i < 200; i++){ const r = await p.evaluate(()=>window.__res22); if(r) return r; await espera(50); } return null; };
  const J = JSON.stringify;
  // pestaña REAL sin reloj artificial (otro proceso del navegador, mismo almacenamiento del contexto)
  const pagReal = async (ctx, base) => { const pag = await ctx.newPage(), errores = []; pag.on("pageerror", e=>errores.push(e.message));
    await pag.goto(base + HTML); await pag.waitForFunction(()=>typeof S!=="undefined" && typeof render==="function"); await pag.addScriptTag({content: AYUDA}); await pag.addScriptTag({content: AYUDA7});
    pag.__err = errores; await prep(pag); return pag; };
  // dos equipos (A y B) con la misma cuenta, recetas qa22-r1…r3 sincronizadas; A con una segunda pestaña A2
  const PREPARA = async (nav, base) => { const D = await dosEquipos(nav, base); await prep(D.A.pag); await prep(D.B.pag);
    await D.A.pag.evaluate(()=>{ __ponRecetas22(["qa22-r1","qa22-r2","qa22-r3"]); return true; }); await espera(500); await ronda([D.A.pag, D.B.pag], 2);
    const t = await D.A.pag.evaluate(()=>Date.now()); D.A2 = await pestana(D.A.ctx, base, {reloj: t}); await prep(D.A2); await espera(400); return D; };
  return {
  async "AUD11B-R22"(nav, base){
    const cs = [], act = {};
    // ───────── R22-AUD-09 · marcas de fallo ─────────
    const dosPestanas = async () => { const E = await abre(nav, base); await prep(E.pag); const t = await E.pag.evaluate(()=>Date.now()); const P2 = await pestana(E.ctx, base, {reloj: t}); await prep(P2);
      await E.pag.evaluate(()=>__limpia22()); await P2.evaluate(()=>__limpia22()); return {E, P2}; };
    for(const [nombre, primero] of [["AUD11.B9a", "A"], ["AUD11.B9b", "B"]]){
      await paso(cs, `${nombre} (R22-AUD-09, barrera, ${primero==="A" ? "A llega tarde" : "B llega tarde"}) dos pestañas del mismo teléfono: la pestaña ${primero==="A" ? "A marca «recetas»" : "B marca «despensa»"} y su escritura se DIFIERE; la otra marca ${primero==="A" ? "«despensa»" : "«recetas»"} normal; luego se ejecuta la escritura diferida. Esperado: las DOS marcas quedan guardadas, las dos pestañas las ven y siguen tras recargar`,
        async ()=>{ const {E, P2} = await dosPestanas(); const A = E.pag, B = P2;
          try{ const [tarde, normal, kT, kN] = primero==="A" ? [A, B, "recetas", "despensa"] : [B, A, "despensa", "recetas"];
            await tarde.evaluate(()=>__difiere22(ALM_PRE + DUENO + "/fallo_sec")); await tarde.evaluate(k=>{ marcaFallo(k); return true; }, kT);
            await normal.evaluate(k=>{ marcaFallo(k); return true; }, kN); const n = await tarde.evaluate(()=>__sueltaEsc22()); await espera(400);
            await A.evaluate(()=>{ refrescaFallo(); return true; }); await B.evaluate(()=>{ refrescaFallo(); return true; });
            const g = await A.evaluate(()=>__fallos22()), eA = await A.evaluate(()=>__estados22(["recetas","despensa"])), eB = await B.evaluate(()=>__estados22(["recetas","despensa"]));
            await h.recarga(A); await prep(A); const eR = await A.evaluate(()=>__estados22(["recetas","despensa"])), gR = await A.evaluate(()=>__fallos22());
            const r = {diferidas: n, guardadas: g, eA, eB, eR, gR}; act[nombre] = r;
            const dos = x => x.recetas==="fallo" && x.despensa==="fallo";
            return {ok: n > 0 && J(g)===J(["despensa","recetas"]) && dos(eA) && dos(eB) && dos(eR) && J(gR)===J(["despensa","recetas"]), det: r}; }
          finally{ await P2.close().catch(()=>{}); await cierra(E); } });
    }
    await paso(cs, "AUD11.B9c (R22-AUD-09, marcar contra soltar en la MISMA sección) A conoce un fallo de «recetas» y lo SUELTA con una copia recibida después (su escritura se difiere); a la vez B marca un fallo NUEVO de «recetas»; luego se ejecuta la escritura de A. Esperado: el fallo nuevo de B sigue (en A, en B y tras recargar). Control: sin el fallo nuevo, soltar deja «recetas» sin fallo",
      async ()=>{ const {E, P2} = await dosPestanas(); const A = E.pag, B = P2;
        try{ await A.evaluate(()=>{ marcaFallo("recetas"); return true; }); await espera(300); await B.evaluate(()=>{ refrescaFallo(); return true; });
          await A.evaluate(()=>{ window.__f22 = fichaRecepcion(); return true; });
          await A.evaluate(()=>__difiere22(ALM_PRE + DUENO + "/fallo_sec")); const s = await A.evaluate(()=>sueltaFallo("recetas", window.__f22));
          await B.evaluate(()=>{ marcaFallo("recetas"); return true; }); await A.evaluate(()=>__sueltaEsc22()); await espera(400);
          await A.evaluate(()=>{ refrescaFallo(); return true; }); await B.evaluate(()=>{ refrescaFallo(); return true; });
          const eA = await A.evaluate(()=>estadoSeccion("recetas")), eB = await B.evaluate(()=>estadoSeccion("recetas"));
          await h.recarga(A); await prep(A); const eR = await A.evaluate(()=>estadoSeccion("recetas"));
          // control
          await A.evaluate(()=>__limpia22()); await A.evaluate(()=>{ marcaFallo("precios"); return true; }); const c = await A.evaluate(()=>{ const f = fichaRecepcion(); return sueltaFallo("precios", f); }); await espera(300);
          await B.evaluate(()=>{ refrescaFallo(); return true; }); const cA = await A.evaluate(()=>estadoSeccion("precios")), cB = await B.evaluate(()=>estadoSeccion("precios"));
          const r = {suelta: s, eA, eB, eR, control: {c, cA, cB}}; act.B9c = r;
          return {ok: eA==="fallo" && eB==="fallo" && eR==="fallo" && c===true && cA!=="fallo" && cB!=="fallo", det: r}; }
        finally{ await P2.close().catch(()=>{}); await cierra(E); } });
    await paso(cs, "AUD11.B9d (R22-AUD-09, dos pestañas REALES sin reloj artificial) en un navegador nuevo, dos pestañas marcan a la vez 40 fallos cada una (parten juntas) (A: recetas/plan/precios…; B: despensa/compras/registro…), intercaladas por el propio navegador. Esperado: al final están guardadas las 10 secciones que se marcaron y las dos pestañas las ven",
      async ()=>{ const ctx = await nav.newContext({viewport:{width:390, height:844}, timezoneId:"America/Santiago", locale:"es-CL", serviceWorkers:"block"}); let A = null, B = null;
        try{ A = await pagReal(ctx, base); B = await pagReal(ctx, base); await A.evaluate(()=>{ __adulto(); __limpia22(); return true; }); await espera(300); await B.evaluate(()=>{ refrescaFallo(); return true; });
          // las dos pestañas parten juntas (marca de tiempo común) y marcan en ráfagas cortas, cediendo el turno entre ráfagas
          const lote = ks => `(async () => { const ks = ${JSON.stringify(ks)}, t0 = window.__t0_22; while(Date.now() < t0) await new Promise(r=>setTimeout(r, 1));
            for(let i = 0; i < 40; i++){ marcaFallo(ks[i % ks.length]); if(i % 3===2) await new Promise(r=>setTimeout(r, 0)); } return true; })()`;
          const t0 = Date.now() + 400; await A.evaluate(t=>{ window.__t0_22 = t; }, t0); await B.evaluate(t=>{ window.__t0_22 = t; }, t0);
          await Promise.all([A.evaluate(lote(["recetas","plan","precios","alimentos","perfil"])), B.evaluate(lote(["despensa","compras","registro","tiendas","prefs"]))]);
          await espera(500); await A.evaluate(()=>{ refrescaFallo(); return true; }); await B.evaluate(()=>{ refrescaFallo(); return true; });
          const g = await A.evaluate(()=>__fallos22()), vA = await A.evaluate(()=>[...FALLO_SECCION].sort()), vB = await B.evaluate(()=>[...FALLO_SECCION].sort());
          const todas = ["alimentos","compras","despensa","perfil","plan","precios","prefs","recetas","registro","tiendas"];
          const r = {guardadas: g, vA, vB, errores: [].concat(A.__err, B.__err).slice(0, 3)}; act.B9d = r;
          return {ok: J(g)===J(todas) && J(vA)===J(todas) && J(vB)===J(todas), det: r}; }
        finally{ await ctx.close().catch(()=>{}); } });
    await paso(cs, "AUD11.B9e (R22-AUD-09) almacenamiento lleno para la marca: el fallo queda en la MEMORIA de la pestaña (estado «fallo» y el navegador pregunta antes de cerrar); al liberar espacio, persisteFallo lo guarda; cambiar a otra cuenta no muestra el fallo de A y al volver sigue; una lista del formato ANTERIOR (v:3) escrita por una versión anterior se respeta (la sección queda en fallo) y se suelta con una copia nueva",
      async ()=>{ const {E, P2} = await dosPestanas(); const A = E.pag;
        try{ const r = await A.evaluate(()=>{ const s0 = Storage.prototype.setItem; Storage.prototype.setItem = function(k, v){ if(String(k).indexOf(ALM_PRE + DUENO + "/fallo_sec")===0) throw new DOMException("lleno QA22", "QuotaExceededError"); return s0.call(this, k, v); };
            let mem, guard; try{ marcaFallo("plan"); mem = estadoSeccion("plan"); guard = __fallos22(); } finally { Storage.prototype.setItem = s0; }
            const pide = typeof FALLO_SOLO_MEM!=="undefined" && Object.keys(FALLO_SOLO_MEM).length > 0; persisteFallo(); const tras = __fallos22();
            const d0 = DUENO; cambiaDueno("qa22-otra-cuenta"); const enOtra = estadoSeccion("plan"), otraG = __fallos22(); cambiaDueno(d0); const deVuelta = estadoSeccion("plan");
            __limpia22(); const sello = "qa22sello"; localStorage.setItem(claveFallo(), JSON.stringify(["registro", "§" + JSON.stringify({v:3, sello, s:{registro:{op:"qa22-op-viejo", rev:null, gen:DUENO, t:1}}})])); localStorage.setItem(claveFallo() + "_sello", sello); cargaFallo();
            const v3 = estadoSeccion("registro"), suelta = sueltaFallo("registro", fichaRecepcion()), v3tras = estadoSeccion("registro"), lista = localStorage.getItem(claveFallo());
            return {mem, guard, pide, tras, enOtra, otraG, deVuelta, v3, suelta, v3tras, lista}; });
          act.B9e = r;
          return {ok: r.mem==="fallo" && !r.guard.includes("plan") && r.pide===true && r.tras.includes("plan") && r.enOtra!=="fallo" && !r.otraG.includes("plan") && r.deVuelta==="fallo"
            && r.v3==="fallo" && r.suelta===true && r.v3tras!=="fallo", det: r}; }
        finally{ await P2.close().catch(()=>{}); await cierra(E); } });
    // ───────── R22-AUD-10 · intención de borrado ─────────
    await paso(cs, "AUD11.B10a (R22-AUD-10, montaje del auditor en la página) la receta r está sellada; se borra (intención nueva); cierraIntenciones(\"recetas\", copia ANTIGUA que aún tiene r): la intención SIGUE",
      async ()=>{ const E = await abre(nav, base); await prep(E.pag);
        try{ const r = await E.pag.evaluate(()=>{ __limpia22(); __ponRecetas22(["qa22-r10"]); const recsAntiguos = JSON.parse(JSON.stringify(descompone("recetas", S.recetas)));
            const c = Object.keys(recsAntiguos).find(k=>/qa22-r10/.test(k)); const cod0 = SYNC.codigo, est0 = J(SYNC.est || {});
            function J(x){ return JSON.stringify(x); }
            try{ SYNC.codigo = "qa22-codigo-sintetico"; SYNC.est = SYNC.est || {}; SYNC.est.recetas = {}; Object.keys(recsAntiguos).forEach(k=>{ SYNC.est.recetas[k] = [hashTxt(J(recsAntiguos[k])), 1, "qa22"]; });
              SYNC.tum = SYNC.tum || {}; SYNC.tum.recetas = {}; VISTO_LOCAL.recetas = new Set(Object.keys(recsAntiguos));
              S.recetas = S.recetas.filter(x=>x.id!=="qa22-r10"); const a = anotaIntencionBorrado("recetas"); const antes = Object.keys(intencionesBorrado("recetas"));
              cierraIntenciones("recetas", recsAntiguos); const despues = Object.keys(intencionesBorrado("recetas")); return {c, a, antes, despues}; }
            finally { SYNC.codigo = cod0; SYNC.est = JSON.parse(est0); __limpia22(); } });
          act.B10a = r; return {ok: r.antes.includes(r.c) && r.despues.includes(r.c), det: r}; }
        finally{ await cierra(E); } });
    await paso(cs, "AUD11.B10b (R22-AUD-10, dos borrados intercalados) A borra la receta r1 (su escritura de la intención se DIFIERE) mientras A2 borra r2 normal; luego se ejecuta lo de A. Esperado: quedan guardadas las DOS intenciones; tras sincronizar, r1 y r2 no están en A, A2 ni B",
      async ()=>{ const D = await PREPARA(nav, base);
        try{ await D.A.pag.evaluate(()=>__difiere22(ALM_PRE + DUENO + "/borrar_int")); await D.A.pag.evaluate(()=>{ S.recetas = S.recetas.filter(r=>r.id!=="qa22-r1"); escribeLocal("recetas"); return true; });
          await D.A2.evaluate(()=>{ S.recetas = S.recetas.filter(r=>r.id!=="qa22-r2"); escribeLocal("recetas"); return true; }); await D.A.pag.evaluate(()=>__sueltaEsc22()); await espera(400);
          const ints = await D.A2.evaluate(()=>__int22("recetas"));
          await ronda([D.A.pag, D.B.pag, D.A2, D.B.pag], 1); const rA = await D.A.pag.evaluate(()=>__r22()), rA2 = await D.A2.evaluate(()=>__r22()), rB = await D.B.pag.evaluate(()=>__r22());
          const r = {ints, rA, rA2, rB}; act.B10b = r;
          return {ok: ints.some(c=>/qa22-r1/.test(c)) && ints.some(c=>/qa22-r2/.test(c)) && [rA, rA2, rB].every(x=>J(x)===J(["qa22-r3"])), det: r}; }
        finally{ await cierra(D.A, D.B); } });
    /* el caso de fondo: la subida de A empezó ANTES del borrado (su copia tiene r1); el servidor acepta y la respuesta queda detenida;
       A2 borra r1; se corta la red y se suelta la respuesta (el reintento de A falla); se cierran A y A2 y se abre una pestaña nueva
       (sin la memoria de las anteriores) que sincroniza con el servidor que aún tiene r1. Esperado: r1 NO vuelve (ni en A ni en B). */
    const casoAck = async (nombre, extra) => { const D = await PREPARA(nav, base);
      try{ await D.A.pag.evaluate(()=>{ S.recetas = S.recetas.map(r=>r.id==="qa22-r3" ? Object.assign({}, r, {nombre: r.nombre + " (cambio)"}) : r); guardar("recetas"); return true; }); await espera(500);
        await D.A.pag.evaluate(()=>__barPut22("recetas")); await D.A.pag.evaluate(()=>__sync22()); const det = await espPut(D.A.pag);
        if(extra && extra.antesDeBorrar) await extra.antesDeBorrar(D);
        await D.A2.evaluate(()=>__borra22("qa22-r1")); await espera(700); const int0 = await D.A2.evaluate(()=>__int22("recetas"));
        D.A.red.estado = "caida"; await D.A.pag.evaluate(()=>__sueltaPut22()); const s1 = await espRes(D.A.pag); await espera(300);
        const int1 = await D.A2.evaluate(()=>__int22("recetas"));
        const t = await D.A2.evaluate(()=>Date.now()); await D.A2.close(); D.A2 = null; await D.A.pag.close();
        D.A.pag = await pestana(D.A.ctx, base, {reloj: extra && extra.reloj ? extra.reloj(t) : t}); await prep(D.A.pag); const a0 = await D.A.pag.evaluate(()=>__r22());
        if(extra && extra.antesDeReconectar) await extra.antesDeReconectar(D);
        D.A.red.estado = "ok"; await ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 1);
        const fA = await D.A.pag.evaluate(()=>__r22()), fB = await D.B.pag.evaluate(()=>__r22()), intF = await D.A.pag.evaluate(()=>__int22("recetas"));
        const r = {det, int0, s1, int1, a0, fA, fB, intF}; act[nombre] = r;
        const sin1 = x => Array.isArray(x) && !x.includes("qa22-r1") && x.includes("qa22-r2") && x.includes("qa22-r3");
        return {ok: det && int0.some(c=>/qa22-r1/.test(c)) && int1.some(c=>/qa22-r1/.test(c)) && sin1(a0) && sin1(fA) && sin1(fB), det: r}; }
      finally{ await cierra(D.A, D.B); } };
    await paso(cs, "AUD11.B10c (R22-AUD-10, ACK antiguo de verdad) la subida de A empezó antes del borrado de r1 en A2; el servidor la acepta; el reintento falla (sin red); se cierran las dos pestañas y una nueva sincroniza con el servidor que aún tiene r1. Esperado: la intención sigue tras el ACK antiguo y r1 NO vuelve en A ni en B",
      ()=>casoAck("B10c"));
    await paso(cs, "AUD11.B10d (R22-AUD-10, reloj que retrocede) lo mismo, pero la pestaña nueva abre con el reloj del teléfono 2 días ATRÁS. Esperado: r1 no vuelve",
      ()=>casoAck("B10d", {reloj: t => t - 2 * 86400000}));
    await paso(cs, "AUD11.B10e (R22-AUD-10, 500 y 409) tras borrar r1 sin conexión, el servidor responde 500 a la subida y luego otro equipo sube antes (409): la intención no se cierra con ninguna de esas respuestas y, cuando la subida por fin se acepta, r1 queda borrado en A y en B y la intención se cierra",
      async ()=>{ const D = await PREPARA(nav, base);
        try{ await D.A2.close(); D.A2 = null; D.A.red.estado = "caida"; await D.A.pag.evaluate(()=>__borra22("qa22-r1")); await espera(700); const int0 = await D.A.pag.evaluate(()=>__int22("recetas"));
          let n500 = 0; await D.A.ctx.route(/\/api\/sync/, async (route)=>{ if(route.request().method()==="PUT" && n500 < 1){ n500++; return route.fulfill({status:500, headers:{"content-type":"application/json"}, body: JSON.stringify({error:"error QA22"})}); } return route.fallback(); });
          D.A.red.estado = "ok"; const s500 = await sync(D.A.pag); const int500 = await D.A.pag.evaluate(()=>__int22("recetas"));
          await D.B.pag.evaluate(()=>{ S.recetas = S.recetas.map(r=>r.id==="qa22-r2" ? Object.assign({}, r, {nombre: r.nombre + " B"}) : r); guardar("recetas"); return true; }); await espera(500); await sync(D.B.pag);
          const s409 = await sync(D.A.pag); await espera(300); await ronda([D.B.pag, D.A.pag, D.B.pag], 1);
          const fA = await D.A.pag.evaluate(()=>__r22()), fB = await D.B.pag.evaluate(()=>__r22()), intF = await D.A.pag.evaluate(()=>__int22("recetas"));
          const r = {int0, n500, s500, int500, s409, fA, fB, intF}; act.B10e = r;
          return {ok: int0.some(c=>/qa22-r1/.test(c)) && n500===1 && s500.ok===false && int500.some(c=>/qa22-r1/.test(c)) && !fA.includes("qa22-r1") && !fB.includes("qa22-r1") && fB.includes("qa22-r2") && !intF.some(c=>/qa22-r1/.test(c)), det: r}; }
        finally{ await cierra(D.A, D.B); } });
    await paso(cs, "AUD11.B10f (R22-AUD-10, importar y copia anterior) r1 se borra sin conexión (intención guardada, aún sin subir); se IMPORTA con el botón real un respaldo que trae r1. Esperado: r1 no revive en silencio (queda «por revisar»), tras sincronizar no está en A ni en B; la persona lo RESTAURA a propósito: vuelve en A y en B una sola vez (control)",
      async ()=>{ const D = await PREPARA(nav, base);
        try{ await D.A2.close(); D.A2 = null;
          const texto = await D.A.pag.evaluate(()=>{ const datos = {}; CLAVES.forEach(k=>{ datos[k] = JSON.parse(JSON.stringify(S[k])); }); return JSON.stringify({version:"0.1", fecha: hoyISO(), datos}); });
          D.A.red.estado = "caida"; await D.A.pag.evaluate(()=>__borra22("qa22-r1")); await espera(700); const int0 = await D.A.pag.evaluate(()=>__int22("recetas"));
          await D.A.pag.evaluate(()=>{ SUBVISTA = null; ir("perfil"); render(); });
          await D.A.pag.setInputFiles("#archivo-import", {name:"respaldo_qa22.json", mimeType:"application/json", buffer: Buffer.from(texto)});
          await D.A.pag.waitForSelector("#cf-si", {timeout: 10000}); await D.A.pag.click("#cf-si"); await espera(1000);
          D.A.red.estado = "ok"; await ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 1);
          const fA = await D.A.pag.evaluate(()=>__r22()), fB = await D.B.pag.evaluate(()=>__r22());
          const id = await D.A.pag.evaluate(()=>{ const x = (S.prefs.borradosRevisar||[]).find(y=>/qa22-r1/.test(JSON.stringify(y))); return x ? x.id : null; });
          const rest = id ? await D.A.pag.evaluate(i=>restauraBorrado(i), id) : null; await espera(500); await ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 1);
          const gA = await D.A.pag.evaluate(()=>__r22()), gB = await D.B.pag.evaluate(()=>__r22()), intF = await D.A.pag.evaluate(()=>__int22("recetas"));
          const r = {int0, fA, fB, id, rest, gA, gB, intF}; act.B10f = r;
          return {ok: int0.some(c=>/qa22-r1/.test(c)) && !fA.includes("qa22-r1") && !fB.includes("qa22-r1") && !!id && rest===true
            && gA.filter(x=>x==="qa22-r1").length===1 && gB.filter(x=>x==="qa22-r1").length===1 && !intF.some(c=>/qa22-r1/.test(c)), det: r}; }
        finally{ await cierra(D.A, D.B); } });
    await paso(cs, "AUD11.B10g (R22-AUD-10, cuentas y control) una intención pendiente de la cuenta A no se ve ni actúa en la cuenta B del mismo teléfono y sigue al volver a A; control: un borrado normal con conexión se confirma (intención cerrada, r1 fuera en A y B) y PERMANECE tras recargar y sincronizar de nuevo",
      async ()=>{ const D = await PREPARA(nav, base);
        try{ await D.A2.close(); D.A2 = null; D.A.red.estado = "caida"; await D.A.pag.evaluate(()=>__borra22("qa22-r1")); await espera(700);
          const cu = await D.A.pag.evaluate(()=>{ const d0 = DUENO, a = __int22("recetas"); cambiaDueno("qa22-otra-cuenta"); const b = __int22("recetas"), bm = Object.keys(intencionesBorrado("recetas")); cambiaDueno(d0); const c = __int22("recetas"); return {a, b, bm, c}; });
          D.A.red.estado = "ok"; await ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 1); const f1 = {A: await D.A.pag.evaluate(()=>__r22()), B: await D.B.pag.evaluate(()=>__r22()), int: await D.A.pag.evaluate(()=>__int22("recetas"))};
          await h.recarga(D.A.pag); await prep(D.A.pag); await ronda([D.A.pag, D.B.pag], 1); const f2 = {A: await D.A.pag.evaluate(()=>__r22()), B: await D.B.pag.evaluate(()=>__r22())};
          const r = {cu, f1, f2}; act.B10g = r;
          return {ok: cu.a.some(c=>/qa22-r1/.test(c)) && cu.b.length===0 && cu.bm.length===0 && cu.c.some(c=>/qa22-r1/.test(c))
            && !f1.A.includes("qa22-r1") && !f1.B.includes("qa22-r1") && !f1.int.some(c=>/qa22-r1/.test(c)) && !f2.A.includes("qa22-r1") && !f2.B.includes("qa22-r1") && f2.B.includes("qa22-r2"), det: r}; }
        finally{ await cierra(D.A, D.B); } });
    // ───────── regresiones encontradas por la regresión completa de esta ronda (TAB-R9 caso 8 y CUA-R8 «reemplazada») ─────────
    await paso(cs, "AUD11.B10h (R22-AUD-10, unión que CONSERVA) la pestaña borra el integrante m1 (acto de borrado anotado) y otra le agrega una alergia nueva (maní): la unión lo conserva con «maní» y, SOLO al aplicarla, cancela ESE acto (identidad del acto); una unión calculada y no aplicada no cancela nada; un borrado posterior (acto nuevo) no lo toca una unión que no lo vio",
      async ()=>{ const E = await abre(nav, base); await prep(E.pag);
        try{ const r = await E.pag.evaluate(()=>{ __limpia22(); const J = x => JSON.stringify(x), cod0 = SYNC.codigo, est0 = J(SYNC.est || {}), tum0 = J(SYNC.tum || {}), mi0 = J(S.prefs.miembros || []);
            const m1 = {id:"qa22-m1", edad:10, alergias:["huevo"], edadConf:null, protegido:true};
            try{ S.prefs.miembros = [m1]; const base = JSON.parse(J(S.prefs)), recs = descompone("prefs", base), c = Object.keys(recs).find(k=>/qa22-m1/.test(k));
              SYNC.codigo = "qa22-codigo-sintetico"; SYNC.est = SYNC.est || {}; SYNC.est.prefs = {}; Object.keys(recs).forEach(k=>{ SYNC.est.prefs[k] = [hashTxt(J(recs[k])), 1, "qa22"]; });
              SYNC.tum = SYNC.tum || {}; SYNC.tum.prefs = {}; VISTO_LOCAL.prefs = new Set(Object.keys(recs));
              S.prefs.miembros = []; const a = anotaIntencionBorrado("prefs"), ops0 = ((intencionesBorrado("prefs")[c] || {}).ops || []).slice();
              const suyo = JSON.parse(J(base)); suyo.miembros = [Object.assign({}, m1, {alergias:["maní"]})];
              const sinAplicar = uneTresVias("prefs", base, JSON.parse(J(S.prefs)), suyo); const tras0 = ((intencionesBorrado("prefs")[c] || {}).ops || []).slice();
              const res = uneTresVias("prefs", base, JSON.parse(J(S.prefs)), suyo); aplicaDePestana("prefs", res);
              const tras1 = ((intencionesBorrado("prefs")[c] || {}).ops || []).slice(), miembro = (S.prefs.miembros || []).find(x=>x.id==="qa22-m1") || null;
              S.prefs.miembros = []; const a2 = anotaIntencionBorrado("prefs"), ops2 = ((intencionesBorrado("prefs")[c] || {}).ops || []).slice();
              aplicaDePestana("prefs", JSON.parse(J(S.prefs))); const tras2 = ((intencionesBorrado("prefs")[c] || {}).ops || []).slice();
              return {c, a, ops0, sinAplicarConserva: (sinAplicar.miembros || []).some(x=>x.id==="qa22-m1"), tras0, tras1, alergias: miembro && miembro.alergias, a2, ops2, tras2}; }
            finally { SYNC.codigo = cod0; SYNC.est = JSON.parse(est0); SYNC.tum = JSON.parse(tum0); S.prefs.miembros = JSON.parse(mi0); __limpia22(); } });
          act.B10h = r; const J = x => JSON.stringify(x);
          return {ok: !!r.c && r.ops0.length===1 && r.sinAplicarConserva && J(r.tras0)===J(r.ops0) && r.tras1.length===0 && !!r.alergias && r.alergias.includes("maní")
            && r.ops2.length===1 && r.ops2[0]!==r.ops0[0] && J(r.tras2)===J(r.ops2), det: r}; }
        finally{ await cierra(E); } });
    await paso(cs, "AUD11.B10i (R22-AUD-10, cuarentena) un lugar del plan que sale por la CUARENTENA (no cumple una restricción) no es un borrado de la persona: no deja acto de borrado (la cuarentena lleva su propio registro); control: borrar a mano otro lugar sí lo deja",
      async ()=>{ const E = await abre(nav, base); await prep(E.pag);
        try{ const r = await E.pag.evaluate(()=>{ __limpia22(); const J = x => JSON.stringify(x), cod0 = SYNC.codigo, est0 = J(SYNC.est || {}), plan0 = J(S.plan || {}), q0 = J(leeCuarentena());
            try{ S.plan = {"2|Almuerzo": {rec:"qa22-r1", porciones:1}, "3|Almuerzo": {rec:"qa22-r2", porciones:1}}; const recs = descompone("plan", S.plan);
              SYNC.codigo = "qa22-codigo-sintetico"; SYNC.est = SYNC.est || {}; SYNC.est.plan = {}; Object.keys(recs).forEach(k=>{ SYNC.est.plan[k] = [hashTxt(J(recs[k])), 1, "qa22"]; });
              VISTO_LOCAL.plan = new Set(Object.keys(recs));
              const q = leeCuarentena(); q["2|Almuerzo"] = {x: S.plan["2|Almuerzo"], nombre:"Receta QA22 r1", motivo:"QA22: no cumple", fecha: hoyISO(), codigo: SYNC.codigo, estado:"pendiente"}; guardaCuarentena(q);
              delete S.plan["2|Almuerzo"]; const a = anotaIntencionBorrado("plan"), i1 = Object.keys(intencionesBorrado("plan"));
              delete S.plan["3|Almuerzo"]; const b = anotaIntencionBorrado("plan"), i2 = Object.keys(intencionesBorrado("plan"));
              return {a, i1, b, i2}; }
            finally { SYNC.codigo = cod0; SYNC.est = JSON.parse(est0); S.plan = JSON.parse(plan0); guardaCuarentena(JSON.parse(q0)); __limpia22(); } });
          act.B10i = r;
          return {ok: !r.i1.includes("p:2|Almuerzo") && !r.i2.includes("p:2|Almuerzo") && r.i2.includes("p:3|Almuerzo"), det: r}; }
        finally{ await cierra(E); } });
    // ───────── auditoría 11, etapa 3: mutantes que sobrevivieron a la primera corrida de mutación (M109d, M110a, M110b, M110c, M110d) ─────────
    // auditoría 12 (R23-AUD-11): B9f es SERIAL (marca y suelta en la misma pestaña, una después de otra); NO prueba la carrera de
    // R23-AUD-06 (otra pestaña marca un fallo nuevo mientras esta suelta el anterior). Se deja tal cual; la carrera la prueban
    // AUD12.D6a/D6b/D6c (qa/fase3/r14/43_auditoria12d.mjs, con pestaña REAL en D6c) y el mutante M123* de la auditoría 12.
    await paso(cs, "AUD11.B9f (R22-AUD-09, M109d) marcar un fallo guarda su registro y su sello; soltarlo con una copia recibida y guardada quita LOS DOS: no queda en el teléfono ningún sello sin su registro. Se repite 5 veces y el almacenamiento de la marca vuelve a quedar vacío",
      async ()=>{ const E = await abre(nav, base); await prep(E.pag);
        try{ const r = await E.pag.evaluate(()=>{ __limpia22(); const p = claveFallo() + "/", ver = () => Object.keys(localStorage).filter(x=>x.indexOf(p)===0).sort(), vueltas = [];
            for(let i = 0; i < 5; i++){ marcaFallo("precios"); const m = ver(); const f = fichaRecepcion(); const s = sueltaFallo("precios", f); vueltas.push({marcado: m.length, sellos: m.filter(x=>/\/s$/.test(x)).length, suelta: s, despues: ver()}); }
            const est = estadoSeccion("precios"); __limpia22(); return {vueltas, est}; });
          act.B9f = r; return {ok: r.vueltas.length===5 && r.vueltas.every(v=>v.marcado >= 2 && v.sellos >= 1 && v.suelta===true && v.despues.length===0) && r.est!=="fallo", det: r}; }
        finally{ await cierra(E); } });
    const sin1 = x => Array.isArray(x) && !x.includes("qa22-r1") && x.includes("qa22-r2") && x.includes("qa22-r3");
    const una1 = x => Array.isArray(x) && x.filter(y=>y==="qa22-r1").length===1;
    const respaldo = p => p.evaluate(()=>{ const datos = {}; CLAVES.forEach(k=>{ datos[k] = JSON.parse(JSON.stringify(S[k])); }); return JSON.stringify({version:"0.1", fecha: hoyISO(), datos}); });
    const importa = async (p, texto) => { await p.evaluate(()=>{ SUBVISTA = null; ir("perfil"); render(); return true; });
      await p.setInputFiles("#archivo-import", {name:"respaldo_qa22.json", mimeType:"application/json", buffer: Buffer.from(texto)});
      await p.waitForSelector("#cf-si", {timeout: 10000}); await p.click("#cf-si"); await espera(1000); };
    // los actos de borrar r1 (una versión sin identidad de acto da su valor como texto: la prueba igual corre en la base)
    const ops22 = () => { const x = intencionesBorrado("recetas")["i:qa22-r1"]; return x && Array.isArray(x.ops) ? x.ops.slice() : (x!=null ? [String(x)] : []); };
    const idRevisar = p => p.evaluate(()=>{ const x = (S.prefs.borradosRevisar||[]).find(y=>/qa22-r1/.test(JSON.stringify(y))); return x ? x.id : null; });
    await paso(cs, "AUD11.B10j (R22-AUD-10, M110b, escritura de datos que no llega) la subida de A empezó antes del borrado (su copia tiene r1) y su respuesta queda detenida; A2 borra r1: la intención se guarda, pero la escritura de la receta NO llega al teléfono (la pestaña se corta antes). Al soltar la respuesta, A todavía tiene r1 en su copia. Esperado: esa presencia no cierra la intención; al abrir de nuevo y sincronizar, r1 no vuelve (ni en A ni en B) y la intención se cierra",
      async ()=>{ const D = await PREPARA(nav, base);
        try{ await D.A.pag.evaluate(()=>{ S.recetas = S.recetas.map(r=>r.id==="qa22-r3" ? Object.assign({}, r, {nombre: r.nombre + " (cambio)"}) : r); guardar("recetas"); return true; }); await espera(500);
          await D.A.pag.evaluate(()=>__barPut22("recetas")); await D.A.pag.evaluate(()=>__sync22()); const det = await espPut(D.A.pag);
          await D.A2.evaluate(()=>__difiere22(claveLocal("recetas"))); await D.A2.evaluate(()=>__borra22("qa22-r1")); await espera(700);
          const int0 = await D.A2.evaluate(()=>__int22("recetas")), enA = await D.A.pag.evaluate(()=>__r22()), enDisco = await D.A.pag.evaluate(()=>{ try{ return JSON.parse(ALM.raw("recetas")).some(r=>r.id==="qa22-r1"); }catch(e){ return null; } });
          D.A.red.estado = "caida"; await D.A.pag.evaluate(()=>__sueltaPut22()); const s1 = await espRes(D.A.pag); await espera(300);
          const int1 = await D.A.pag.evaluate(()=>__int22("recetas"));
          const t = await D.A.pag.evaluate(()=>Date.now()); await D.A2.close(); D.A2 = null; await D.A.pag.close();
          D.A.pag = await pestana(D.A.ctx, base, {reloj: t}); await prep(D.A.pag); const a0 = await D.A.pag.evaluate(()=>__r22());
          D.A.red.estado = "ok"; await ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 1);
          const fA = await D.A.pag.evaluate(()=>__r22()), fB = await D.B.pag.evaluate(()=>__r22()), intF = await D.A.pag.evaluate(()=>__int22("recetas"));
          const r = {det, int0, enA, enDisco, s1, int1, a0, fA, fB, intF}; act.B10j = r;
          return {ok: det && int0.some(c=>/qa22-r1/.test(c)) && enA.includes("qa22-r1") && enDisco===true && int1.some(c=>/qa22-r1/.test(c)) && sin1(fA) && sin1(fB) && !intF.some(c=>/qa22-r1/.test(c)), det: r}; }
        finally{ await cierra(D.A, D.B); } });
    await paso(cs, "AUD11.B10k (R22-AUD-10, M110a, el ACK de un acto anterior no confirma uno NUEVO del mismo registro) A borra r1 (acto 1) y su subida, con la lápida de ese acto, queda con la respuesta detenida; en A2 se importa un respaldo que trae r1, se sincroniza (r1 queda «por revisar»), la persona lo RESTAURA a propósito (vuelve a la cuenta) y lo borra OTRA VEZ (acto 2, sin subir). Se corta la red, se suelta la respuesta de A y se cierran las pestañas. Esperado: el ACK del acto 1 no cierra el acto 2; al abrir de nuevo y sincronizar, r1 no vuelve (ni en A ni en B)",
      async ()=>{ const D = await PREPARA(nav, base);
        try{ const texto = await respaldo(D.A2);
          await D.A.pag.evaluate(()=>__borra22("qa22-r1")); await espera(600); const op1 = await D.A.pag.evaluate(ops22);
          await D.A.pag.evaluate(()=>__barPut22("recetas")); await D.A.pag.evaluate(()=>__sync22()); const det = await espPut(D.A.pag);
          await importa(D.A2, texto); const sA2 = await sync(D.A2); const id = await idRevisar(D.A2);
          const rest = id ? await D.A2.evaluate(i=>restauraBorrado(i), id) : null; await espera(500); const sA2b = await sync(D.A2); const conR1 = await D.A2.evaluate(()=>__r22());
          await D.A2.evaluate(()=>__borra22("qa22-r1")); await espera(700); const op2 = await D.A2.evaluate(ops22);
          D.A.red.estado = "caida"; await D.A.pag.evaluate(()=>__sueltaPut22()); const s1 = await espRes(D.A.pag); await espera(300);
          const int1 = await D.A.pag.evaluate(()=>__int22("recetas"));
          const t = await D.A.pag.evaluate(()=>Date.now()); await D.A2.close(); D.A2 = null; await D.A.pag.close();
          D.A.pag = await pestana(D.A.ctx, base, {reloj: t}); await prep(D.A.pag);
          D.A.red.estado = "ok"; await ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 1);
          const fA = await D.A.pag.evaluate(()=>__r22()), fB = await D.B.pag.evaluate(()=>__r22()), intF = await D.A.pag.evaluate(()=>__int22("recetas"));
          const r = {op1, det, sA2, id, rest, sA2b, conR1, op2, s1, int1, fA, fB, intF}; act.B10k = r;
          return {ok: det && op1.length===1 && !!id && rest===true && sA2b.ok===true && conR1.includes("qa22-r1") && op2.length===1 && op2[0]!==op1[0] && int1.some(c=>/qa22-r1/.test(c)) && sin1(fA) && sin1(fB), det: r}; }
        finally{ await cierra(D.A, D.B); } });
    await paso(cs, "AUD11.B10l (R22-AUD-10, M110c, restauración con el borrado aún abierto) r1 se borra sin conexión; se importa un respaldo que lo trae; al sincronizar, el servidor responde 500 a la subida de las recetas (r1 queda «por revisar» y el acto de borrarlo sigue abierto); la persona RESTAURA r1. Esperado: la restauración cancela ESE acto: tras dos sincronizaciones y una recarga, r1 está una sola vez en A y en B y no queda intención de borrarlo",
      async ()=>{ const D = await PREPARA(nav, base);
        try{ await D.A2.close(); D.A2 = null; const texto = await respaldo(D.A.pag);
          D.A.red.estado = "caida"; await D.A.pag.evaluate(()=>__borra22("qa22-r1")); await espera(700); const int0 = await D.A.pag.evaluate(()=>__int22("recetas"));
          await importa(D.A.pag, texto);
          let n500 = 0; await D.A.ctx.route(/\/api\/sync/, async (route)=>{ if(route.request().method()==="PUT" && /\/recetas(?:[?#]|$)/.test(route.request().url()) && n500 < 1){ n500++; return route.fulfill({status:500, headers:{"content-type":"application/json"}, body: JSON.stringify({error:"error QA22"})}); } return route.fallback(); });
          D.A.red.estado = "ok"; const s500 = await sync(D.A.pag); const int500 = await D.A.pag.evaluate(()=>__int22("recetas")); const id = await idRevisar(D.A.pag);
          const rest = id ? await D.A.pag.evaluate(i=>restauraBorrado(i), id) : null; await espera(500); await ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 1);
          const gA = await D.A.pag.evaluate(()=>__r22()), gB = await D.B.pag.evaluate(()=>__r22());
          await h.recarga(D.A.pag); await prep(D.A.pag); await ronda([D.A.pag, D.B.pag], 1);
          const hA = await D.A.pag.evaluate(()=>__r22()), hB = await D.B.pag.evaluate(()=>__r22()), intF = await D.A.pag.evaluate(()=>__int22("recetas"));
          const r = {int0, n500, s500, int500, id, rest, gA, gB, hA, hB, intF}; act.B10l = r;
          return {ok: int0.some(c=>/qa22-r1/.test(c)) && n500===1 && s500.ok===false && int500.some(c=>/qa22-r1/.test(c)) && !!id && rest===true && [gA, gB, hA, hB].every(una1) && !intF.some(c=>/qa22-r1/.test(c)), det: r}; }
        finally{ await cierra(D.A, D.B); } });
    // auditoría 12 (R23-AUD-11): en B10m la restauración SIEMPRE se puede guardar; no prueba qué pasa si el teléfono no deja guardarla
    // (R23-AUD-10). Se deja tal cual; ese caso, con la misma preparación de B10m, es AUD12.E10a (qa/fase3/r14/44_auditoria12e.mjs).
    await paso(cs, "AUD11.B10m (R22-AUD-10, restauración con otra pestaña abierta) como B10f, pero con la segunda pestaña A2 ABIERTA: r1 se borra sin conexión, se importa un respaldo que lo trae, se sincroniza (r1 queda «por revisar») y la persona lo RESTAURA en A; la PRIMERA en sincronizar después es A2. Esperado: la restauración expresa no se confunde con revivir: r1 queda una sola vez en A, A2 y B, también tras recargar A2",
      async ()=>{ const D = await PREPARA(nav, base);
        try{ const texto = await respaldo(D.A.pag);
          D.A.red.estado = "caida"; await D.A.pag.evaluate(()=>__borra22("qa22-r1")); await espera(700); await importa(D.A.pag, texto);
          D.A.red.estado = "ok"; await ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 1);
          const fA = await D.A.pag.evaluate(()=>__r22()), fA2 = await D.A2.evaluate(()=>__r22()), fB = await D.B.pag.evaluate(()=>__r22()); const id = await idRevisar(D.A.pag);
          const rest = id ? await D.A.pag.evaluate(i=>restauraBorrado(i), id) : null; await espera(600);
          await ronda([D.A2, D.B.pag, D.A.pag, D.B.pag, D.A2], 1);
          const gA = await D.A.pag.evaluate(()=>__r22()), gA2 = await D.A2.evaluate(()=>__r22()), gB = await D.B.pag.evaluate(()=>__r22());
          await h.recarga(D.A2); await prep(D.A2); await ronda([D.A2, D.B.pag], 1);
          const hA2 = await D.A2.evaluate(()=>__r22()), hB = await D.B.pag.evaluate(()=>__r22()), revA = await D.A.pag.evaluate(()=>(S.prefs.borradosRevisar||[]).filter(y=>/qa22-r1/.test(JSON.stringify(y))).length);
          const r = {fA, fA2, fB, id, rest, gA, gA2, gB, hA2, hB, revA}; act.B10m = r;
          return {ok: !fA.includes("qa22-r1") && !fB.includes("qa22-r1") && !!id && rest===true && [gA, gA2, gB, hA2, hB].every(una1), det: r}; }
        finally{ await cierra(D.A, D.B); } });
    await paso(cs, "AUD11.B10n (R22-AUD-10, M110d, sin copia para reponer) la receta r1 está solo en la memoria de la pestaña (ninguna copia guardada, leída ni reciente la trae) y el teléfono no deja guardar la intención de borrarla: al borrarla, la app avisa que no pudo anotar el borrado, el acto queda en la memoria de la pestaña y el navegador PREGUNTA antes de cerrar (estado bloqueado: no se da el borrado por anotado). Control: con espacio, el mismo borrado se anota, no avisa y no pregunta",
      async ()=>{ const E = await abre(nav, base); await prep(E.pag);
        try{ const corre1 = falla => E.pag.evaluate(async falla=>{ __limpia22(); __ponRecetas22(["qa22-r2"]);
            const cod0 = SYNC.codigo, est0 = JSON.stringify(SYNC.est || {}), tum0 = JSON.stringify(SYNC.tum || {}), vis0 = VISTO_LOCAL.recetas, s0 = Storage.prototype.setItem, av0 = avisa, avisos = [];
            S.recetas = S.recetas.concat([{id:"qa22-r1", nombre:"Receta QA22 r1", franja:"Almuerzo", porciones:1, ing:[], pasos:["Servir."]}]);
            BASE_PESTANA.recetas = ALM.raw("recetas"); HIST_PESTANA.recetas = new Map();
            const recs = descompone("recetas", S.recetas), c = Object.keys(recs).find(k=>/qa22-r1/.test(k)), copia = [BASE_PESTANA.recetas, ALM.raw("recetas")].some(x=>x && x.indexOf("qa22-r1") >= 0);
            try{ SYNC.codigo = "qa22-codigo-sintetico"; SYNC.est = SYNC.est || {}; SYNC.est.recetas = {}; Object.keys(recs).forEach(k=>{ SYNC.est.recetas[k] = [hashTxt(JSON.stringify(recs[k])), 1, "qa22"]; });
              SYNC.tum = SYNC.tum || {}; SYNC.tum.recetas = {}; VISTO_LOCAL.recetas = new Set(Object.keys(recs));
              if(falla) Storage.prototype.setItem = function(k, v){ if(String(k).indexOf(claveIntBorra())===0) throw new DOMException("QA22 sin espacio", "QuotaExceededError"); return s0.call(this, k, v); };
              avisa = m => { avisos.push(String(m)); };
              S.recetas = S.recetas.filter(x=>x.id!=="qa22-r1"); const ok = escribeLocal("recetas"); await new Promise(r=>setTimeout(r, 80));
              const mem = JSON.parse(JSON.stringify((INT_BORRA_MEM[DUENO] || {}).recetas || {})), guardada = __int22("recetas");
              const ev = new Event("beforeunload", {cancelable: true}); dispatchEvent(ev);
              return {c, copia, ok, enS: S.recetas.some(x=>x.id==="qa22-r1"), mem: Object.keys(mem), guardada, pregunta: ev.defaultPrevented, avisos: avisos.map(x=>x.slice(0, 160)), soloMem: memoriaSinCopia(), fallos: Object.keys(FALLO_SOLO_MEM)}; }
            finally { Storage.prototype.setItem = s0; avisa = av0; SYNC.codigo = cod0; SYNC.est = JSON.parse(est0); SYNC.tum = JSON.parse(tum0); VISTO_LOCAL.recetas = vis0; if(INT_BORRA_MEM[DUENO]) delete INT_BORRA_MEM[DUENO].recetas; __limpia22(); } }, falla);
          const sinEsp = await corre1(true), conEsp = await corre1(false);
          const r = {sinEsp, conEsp}; act.B10n = r;
          return {ok: !!sinEsp.c && sinEsp.copia===false && !sinEsp.enS && sinEsp.mem.includes(sinEsp.c) && sinEsp.guardada.length===0 && sinEsp.pregunta===true && sinEsp.avisos.some(x=>/No pude anotar/.test(x)) && sinEsp.soloMem.length===0 && sinEsp.fallos.length===0
            && conEsp.guardada.some(x=>/qa22-r1/.test(x)) && conEsp.mem.length===0 && conEsp.pregunta===false && conEsp.avisos.length===0, det: r}; }
        finally{ await cierra(E); } });
    await paso(cs, "AUD11.B10o (R22-AUD-10, M110a, montaje en la página) el registro r está borrado con el acto 1, que quedó SELLADO en la lápida que se subió; aparece un acto 2 del MISMO registro; llega el ACK de esa subida. Esperado: se confirma SOLO el acto 1 y el acto 2 sigue. (Hoy ninguna ruta de la app crea un segundo acto mientras hay uno: anotaIntencionBorrado no anota un registro que ya tiene intención; B10k recorre la ruta real con un acto nuevo después de restaurar. Este montaje prueba la regla de identidad por si eso cambia)",
      async ()=>{ const E = await abre(nav, base); await prep(E.pag);
        try{ const r = await E.pag.evaluate(()=>{ __limpia22(); __ponRecetas22(["qa22-r10"]); const recs = JSON.parse(JSON.stringify(descompone("recetas", S.recetas))), c = Object.keys(recs).find(k=>/qa22-r10/.test(k));
            const cod0 = SYNC.codigo, est0 = JSON.stringify(SYNC.est || {}), tum0 = JSON.stringify(SYNC.tum || {});
            try{ SYNC.codigo = "qa22-codigo-sintetico"; SYNC.est = SYNC.est || {}; SYNC.est.recetas = {}; Object.keys(recs).forEach(k=>{ if(k!==c) SYNC.est.recetas[k] = [hashTxt(JSON.stringify(recs[k])), 1, "qa22"]; });
              SYNC.tum = SYNC.tum || {}; SYNC.tum.recetas = {[c]: [2, "qa22"]}; S.recetas = S.recetas.filter(x=>x.id!=="qa22-r10");
              guardaIntR("recetas", c, "qa22-acto1"); selloInt().recetas = {[c]: ["qa22-acto1"]}; guardaIntR("recetas", c, "qa22-acto2");
              const antes = (intencionesBorrado("recetas")[c] || {ops: []}).ops.slice().sort();
              cierraIntenciones("recetas", recs); const despues = (intencionesBorrado("recetas")[c] || {ops: []}).ops.slice().sort();
              return {c, antes, despues}; }
            finally { SYNC.codigo = cod0; SYNC.est = JSON.parse(est0); SYNC.tum = JSON.parse(tum0); delete selloInt().recetas; __limpia22(); } });
          act.B10o = r; return {ok: r.antes.length===2 && r.despues.length===1 && r.despues[0]==="qa22-acto2", det: r}; }
        finally{ await cierra(E); } });
    await paso(cs, "AUD11.B10p (R22-AUD-10, la restauración no queda vigente) r1 se restaura a propósito (como B10f) y se sincroniza; DESPUÉS la persona lo borra otra vez y se sincroniza; luego se importa el respaldo antiguo que trae r1. Esperado: la restauración anterior no sirve para revivir esta copia: r1 no vuelve en silencio (queda «por revisar») y no está en A ni en B",
      async ()=>{ const D = await PREPARA(nav, base);
        try{ await D.A2.close(); D.A2 = null; const texto = await respaldo(D.A.pag);
          const nRev = () => D.A.pag.evaluate(()=>(S.prefs.borradosRevisar||[]).filter(y=>/qa22-r1/.test(JSON.stringify(y))).length);
          D.A.red.estado = "caida"; await D.A.pag.evaluate(()=>__borra22("qa22-r1")); await espera(700); await importa(D.A.pag, texto);
          D.A.red.estado = "ok"; await ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 1); const id = await idRevisar(D.A.pag);
          const rest = id ? await D.A.pag.evaluate(i=>restauraBorrado(i), id) : null; await espera(500); await ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 1);
          const gA = await D.A.pag.evaluate(()=>__r22()), gB = await D.B.pag.evaluate(()=>__r22());
          await D.A.pag.evaluate(()=>__borra22("qa22-r1")); await espera(600); await ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 1);
          const bA = await D.A.pag.evaluate(()=>__r22()), bB = await D.B.pag.evaluate(()=>__r22()), n0 = await nRev();
          await importa(D.A.pag, texto); await ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 1);
          const fA = await D.A.pag.evaluate(()=>__r22()), fB = await D.B.pag.evaluate(()=>__r22()), n1 = await nRev();
          const r = {id, rest, gA, gB, bA, bB, n0, n1, fA, fB}; act.B10p = r;
          return {ok: !!id && rest===true && una1(gA) && una1(gB) && !bA.includes("qa22-r1") && !bB.includes("qa22-r1") && !fA.includes("qa22-r1") && !fB.includes("qa22-r1") && n1 > n0, det: r}; }
        finally{ await cierra(D.A, D.B); } });
    return {checks: cs, actual: act};
  }};
};
