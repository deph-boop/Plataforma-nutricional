// AUDITORÍA 13 · BLOQUE C (R24-AUD-06: W1/W2, una tercera pestaña no veía el fallo rev 2; R24-AUD-07: una marca rota quedaba bloqueada
// para siempre). Datos SINTÉTICOS, pestañas REALES del mismo contexto del navegador (mismo localStorage e IndexedDB, sessionStorage de
// cada una). Lo esperado sale de la REGLA del mandato, escrita a mano ANTES de ejecutar:
//  · R24-06: «C jamás confirma rev2 con ACK rev1. Cero marcas huérfanas». A tiene un fallo de «recetas» rev 1 y la copia (ficha) que lo
//    cubre; B (misma cuenta, sin espacio para escribir el registro) marca un fallo rev 2 MIENTRAS A limpia. Tras eso, una pestaña NUEVA C
//    ve «recetas» en fallo; una copia rev 1 de C no la suelta; una copia rev ≥ 2 pedida después sí, y no queda ninguna marca (ni registro,
//    ni sello, ni entrada del diario).
//  · W1: A se DETIENE después de borrar su registro (antes de volver a mirar el sello) y B marca en ese momento.
//    W2: B leyó los registros ANTES y se DETIENE justo antes de quitar el sello; A limpia entero; luego B sigue.
//    Las detenciones son reales: la pestaña queda bloqueada en una petición síncrona que la prueba responde cuando quiere.
//  · R24-07: un registro ROTO (sin sello) se concilia con una copia pedida DESPUÉS de verlo (recibida, aplicada y guardada) si no hay un
//    fallo posterior; con un fallo posterior (rev 8 anotado por otra pestaña) queda pendiente hasta una copia que lo cubra; una copia
//    pedida ANTES de verlo nunca lo suelta; sin diario disponible no se suelta (no se puede verificar). Nunca se crea un sello.
//  · Cierre abrupto: el fallo rev 2 de B sigue visible para C aunque B se cierre sin aviso; y tras recargar C.
//  · Cuota total (ni registro, ni diario, ni copia de la sesión): B queda BLOQUEADA y lo dice; C no puede saberlo (límite documentado,
//    se registra lo observado, no se promete).
// El candidato d3c7f79 no tiene diario: W1/W2 deben fallar allí (C ve la sección buena).
export default h => {
  const {abre, paso, cierra, espera, pestana} = h;
  const PREP = String.raw`
  window.__p24 = k => ALM_PRE + DUENO + "/fallo_sec/" + k + "/";
  window.__regs24 = k => Object.keys(localStorage).filter(x=>x.indexOf(__p24(k))===0).sort().map(x=>x.slice(__p24(k).length));
  window.__diarioCrudo24 = () => new Promise(res=>{ if(typeof indexedDB==="undefined") return res(null); const rq = indexedDB.open("ma_diario");
    rq.onupgradeneeded = () => { try{ rq.transaction.abort(); }catch(e){} }; rq.onerror = () => res(null);
    rq.onsuccess = () => { const db = rq.result; if(!db.objectStoreNames.contains("fallos")){ db.close(); return res([]); }
      const g = db.transaction("fallos", "readonly").objectStore("fallos").getAll(); g.onsuccess = () => { db.close(); res(g.result.map(e=>e.k + "|" + e.op + "|rev" + e.rev)); }; g.onerror = () => { db.close(); res(null); }; }; });
  window.__vaciaDiario24 = () => new Promise(res=>{ if(typeof indexedDB==="undefined") return res(true); const rq = indexedDB.open("ma_diario");
    rq.onupgradeneeded = () => { try{ rq.transaction.abort(); }catch(e){} }; rq.onerror = () => res(true);
    rq.onsuccess = () => { const db = rq.result; if(!db.objectStoreNames.contains("fallos")){ db.close(); return res(true); }
      const t = db.transaction("fallos", "readwrite"); t.objectStore("fallos").clear(); t.oncomplete = () => { db.close(); res(true); }; t.onerror = () => { db.close(); res(true); }; }; });
  window.__cola24 = () => typeof DIARIO!=="undefined" ? DIARIO.cola.then(()=>DIARIO.cola) : Promise.resolve(null);
  window.__lee24 = async () => { if(typeof diarioLee==="function") await diarioLee(); await __cola24(); if(typeof refrescaFallo==="function") refrescaFallo(); return true; };
  window.__limpia24 = async () => { Object.keys(localStorage).filter(x=>x.indexOf(ALM_PRE + DUENO + "/fallo_sec")===0).forEach(x=>localStorage.removeItem(x));
    try{ Object.keys(sessionStorage).filter(x=>/fallo/.test(x)).forEach(x=>sessionStorage.removeItem(x)); }catch(e){}
    await __vaciaDiario24(); delete FALLO_MEM_POR[DUENO]; cargaFallo(); await __lee24(); return true; };
  // sin espacio para el registro de la marca (solo en ESTA pestaña; la copia de la sesión sí, salvo total)
  window.__sinEspacio24 = total => { const s0 = window.__s0_24 = window.__s0_24 || Storage.prototype.setItem;
    Storage.prototype.setItem = function(k, v){ if(String(k).indexOf(ALM_PRE + DUENO + "/fallo_sec")===0 || (total && this===sessionStorage)) throw new DOMException("lleno QA24", "QuotaExceededError"); return s0.call(this, k, v); }; return true; };
  window.__conEspacio24 = () => { if(window.__s0_24) Storage.prototype.setItem = window.__s0_24; return true; };
  // IndexedDB sin espacio (put falla con QuotaExceededError)
  window.__idbLleno24 = () => { const p0 = window.__p0_24 = window.__p0_24 || IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function(){ throw new DOMException("lleno QA24", "QuotaExceededError"); }; return true; };
  window.__idbLibre24 = () => { if(window.__p0_24) IDBObjectStore.prototype.put = window.__p0_24; return true; };
  // detención REAL: petición síncrona que la prueba responde cuando quiere
  window.__alto24 = q => { const x = new XMLHttpRequest(); x.open("GET", "/__alto24?q=" + q, false); try{ x.send(); }catch(e){} };
  // W1 (en A): después de borrar el primer registro de fallo de k, se detiene
  window.__altoTrasBorrar24 = k => { const r0 = window.__r0_24 = window.__r0_24 || Storage.prototype.removeItem; let hecho = false;
    Storage.prototype.removeItem = function(c){ const r = r0.call(this, c); if(!hecho && this===localStorage && String(c).indexOf(__p24(k))===0 && !/\/s$/.test(c)){ hecho = true; __alto24("w1"); } return r; }; return true; };
  // W2 (en B): antes de quitar el primer sello de k, se detiene
  window.__altoAntesSello24 = k => { const r0 = window.__r0_24 = window.__r0_24 || Storage.prototype.removeItem; let hecho = false;
    Storage.prototype.removeItem = function(c){ if(!hecho && this===localStorage && String(c).indexOf(__p24(k))===0 && /\/s$/.test(c)){ hecho = true; __alto24("w2"); } return r0.call(this, c); }; return true; };
  window.__sinAlto24 = () => { if(window.__r0_24) Storage.prototype.removeItem = window.__r0_24; return true; };
  window.__ficha24 = rev => { const f = fichaRecepcion(rev); f.rev = rev; return f; };
  window.__huerfanos24 = () => { const hu = []; leeRegistrosFallo(hu); return hu; };
  window.__vista24 = async k => { await __lee24(); return {estado: estadoSeccion(k), regs: __regs24(k), diario: await __diarioCrudo24(), huerfanos: __huerfanos24(), mem: (FALLO_SOLO_MEM[k] || []).length}; };
  `;
  const prep = p => p.evaluate(P=>(0,eval)(P), PREP);
  // una «puerta» por contexto: cada detención espera hasta que la prueba la abra
  const puerta = async ctx => { const g = {llego: null, abre: null};
    await ctx.route(/__alto24/, async route=>{ const a = new Promise(r=>{ g.abre = r; }); if(g.llego) g.llego(route.request().url()); await a; await route.fulfill({status: 200, body: "ok"}).catch(()=>{}); });
    g.espera = ms => new Promise(r=>{ g.llego = r; setTimeout(()=>r(null), ms || 8000); }); return g; };
  const tres = async (nav, base) => { const A = await abre(nav, base); const B = await pestana(A.ctx, base), C0 = null; await prep(A.pag); await prep(B);
    await A.pag.evaluate(()=>__limpia24()); await B.evaluate(()=>__lee24()); const g = await puerta(A.ctx); return {A, B, C: C0, g}; };
  const nuevaC = async (T) => { const C = await pestana(T.A.ctx, base0); await prep(C); await espera(300); return C; };
  let base0 = null;
  const sinMarcas = v => v && v.regs.length===0 && (v.diario===null || v.diario.length===0) && v.huerfanos.length===0 && v.mem===0;
  // lo que C debe cumplir tras W1/W2: fallo; rev 1 no suelta; rev 2 (pedida después) suelta sin dejar marcas
  const exigeC = async C => {
    const v0 = await C.evaluate(()=>__vista24("recetas"));
    const s1 = await C.evaluate(async ()=>{ const r = sueltaFallo("recetas", __ficha24(1)); await __cola24(); return r; }); const v1 = await C.evaluate(()=>__vista24("recetas"));
    const s2 = await C.evaluate(async ()=>{ const r = sueltaFallo("recetas", __ficha24(2)); await __cola24(); return r; }); const v2 = await C.evaluate(()=>__vista24("recetas"));
    return {v0, s1, v1, s2, v2, ok: v0.estado==="fallo" && v1.estado==="fallo" && v2.estado!=="fallo" && sinMarcas(v2)}; };
  return {
  async "AUD13C-R24"(nav, base){
    base0 = base; const cs = [];
    await paso(cs, "AUD13.C6a (R24-AUD-06 W1, tres pestañas reales) A: fallo «recetas» rev 1 y su copia rev 1; A se detiene tras borrar su registro; en ese momento B (sin espacio para el registro) marca un fallo rev 2; A sigue. Esperado: una pestaña NUEVA C ve «recetas» en fallo; una copia rev 1 de C no la suelta; una rev 2 sí y no queda ninguna marca",
      async ()=>{ const T = await tres(nav, base);
        try{ await T.A.pag.evaluate(()=>{ marcaFallo("recetas", {ficha:true, seq:1, gen:DUENO, rev:1}); window.__fA = __ficha24(1); return __altoTrasBorrar24("recetas"); });
          await T.B.evaluate(()=>__lee24());
          const llega = T.g.espera(); const pA = T.A.pag.evaluate(()=>{ const r = sueltaFallo("recetas", window.__fA); __sinAlto24(); return r; });
          const detenida = await llega;
          const b = await T.B.evaluate(async ()=>{ __sinEspacio24(false); try{ marcaFallo("recetas", {ficha:true, seq:1, gen:DUENO, rev:2}); await __cola24(); } finally { __conEspacio24(); } return {estado: estadoSeccion("recetas"), mem: (FALLO_SOLO_MEM.recetas||[]).length}; });
          T.g.abre(); const sA = await pA; await espera(300);
          const C = await nuevaC(T); const c = await exigeC(C);
          return {ok: !!detenida && c.ok, det: {detenida: !!detenida, sA, b, c}}; }
        finally{ await cierra(T.A); } });
    await paso(cs, "AUD13.C6b (R24-AUD-06 W2, tres pestañas reales) B (sin espacio) marca un fallo rev 2: lee los registros y se detiene justo ANTES de quitar el sello del registro rev 1 de A; A limpia entero con su copia rev 1; B sigue. Esperado: C nueva ve «recetas» en fallo; rev 1 no la suelta; rev 2 sí, sin marcas",
      async ()=>{ const T = await tres(nav, base);
        try{ await T.A.pag.evaluate(()=>{ marcaFallo("recetas", {ficha:true, seq:1, gen:DUENO, rev:1}); window.__fA = __ficha24(1); return true; });
          await T.B.evaluate(()=>__lee24());
          const llega = T.g.espera(); const pB = T.B.evaluate(async ()=>{ __sinEspacio24(false); __altoAntesSello24("recetas"); try{ marcaFallo("recetas", {ficha:true, seq:1, gen:DUENO, rev:2}); } finally { __sinAlto24(); __conEspacio24(); } await __cola24(); return {estado: estadoSeccion("recetas"), mem: (FALLO_SOLO_MEM.recetas||[]).length}; });
          const detenida = await llega;
          const sA = await T.A.pag.evaluate(()=>sueltaFallo("recetas", window.__fA));
          T.g.abre(); const b = await pB; await espera(300);
          const C = await nuevaC(T); const c = await exigeC(C);
          return {ok: !!detenida && c.ok, det: {detenida: !!detenida, sA, b, c}}; }
        finally{ await cierra(T.A); } });
    await paso(cs, "AUD13.C6c (control) B CON espacio marca rev 2 mientras A limpia (misma detención que W1): su registro queda; C ve fallo; rev 1 no suelta; rev 2 sí, sin marcas",
      async ()=>{ const T = await tres(nav, base);
        try{ await T.A.pag.evaluate(()=>{ marcaFallo("recetas", {ficha:true, seq:1, gen:DUENO, rev:1}); window.__fA = __ficha24(1); return __altoTrasBorrar24("recetas"); });
          const llega = T.g.espera(); const pA = T.A.pag.evaluate(()=>{ const r = sueltaFallo("recetas", window.__fA); __sinAlto24(); return r; });
          const detenida = await llega; await T.B.evaluate(async ()=>{ marcaFallo("recetas", {ficha:true, seq:1, gen:DUENO, rev:2}); await __cola24(); return true; });
          T.g.abre(); const sA = await pA; await espera(300);
          const C = await nuevaC(T); const c = await exigeC(C);
          return {ok: !!detenida && c.ok, det: {detenida: !!detenida, sA, c}}; }
        finally{ await cierra(T.A); } });
    await paso(cs, "AUD13.C6d (R24-AUD-06, cierre abrupto y recarga; mandato D6h) B sin espacio marca rev 2 y se CIERRA sin aviso (sin beforeunload). Esperado: C nueva ve fallo; tras recargar C, sigue en fallo; la otra cuenta no lo ve",
      async ()=>{ const T = await tres(nav, base);
        try{ await T.B.evaluate(async ()=>{ __sinEspacio24(false); try{ marcaFallo("recetas", {ficha:true, seq:1, gen:DUENO, rev:2}); await __cola24(); } finally { __conEspacio24(); } return true; });
          await T.B.close({runBeforeUnload: false});
          const C = await nuevaC(T); const v0 = await C.evaluate(()=>__vista24("recetas"));
          await h.recarga(C); await prep(C); const v1 = await C.evaluate(()=>__vista24("recetas"));
          // otra cuenta: la entrada del diario es de ESTA cuenta (clave cuenta|sección|operación): para otra cuenta no hay nada
          const otra = await C.evaluate(()=>typeof DIARIO!=="undefined" ? Object.keys(DIARIO.cache).filter(d=>d!==DUENO && Object.keys(DIARIO.cache[d]).length).length : null);
          return {ok: v0.estado==="fallo" && v1.estado==="fallo" && otra===0, det: {v0, v1, otra}}; }
        finally{ await cierra(T.A); } });
    await paso(cs, "AUD13.C6e (R24-AUD-06, cuota total: ni registro, ni diario, ni copia de la sesión) B marca rev 2. Esperado (no se promete marca universal): B sigue en fallo y BLOQUEADA (aviso de no cerrar). Lo que ve C se registra (límite documentado)",
      async ()=>{ const T = await tres(nav, base);
        try{ const b = await T.B.evaluate(async ()=>{ __sinEspacio24(true); __idbLleno24(); try{ marcaFallo("recetas", {ficha:true, seq:1, gen:DUENO, rev:2}); await __cola24(); } finally { __conEspacio24(); __idbLibre24(); }
            return {estado: estadoSeccion("recetas"), bloq: FALLO_BLOQUEADO.has("recetas"), mem: (FALLO_SOLO_MEM.recetas||[]).length}; });
          await espera(300); const C = await nuevaC(T); const c = await C.evaluate(()=>__vista24("recetas"));
          return {ok: b.estado==="fallo" && b.bloq===true && b.mem===1, det: {b, c_informativo: c}}; }
        finally{ await cierra(T.A); } });
    await paso(cs, "AUD13.C7a (R24-AUD-07; reemplaza el contrato de D6i) registro rev 1 ROTO (sin sello, otra pestaña sin espacio lo avisó). Una copia pedida ANTES de verlo no lo suelta; copias POSTERIORES rev 5, 6 y 7 (recibidas y guardadas): la primera concilia (no queda ni registro ni sello; no se crea ningún sello) y las siguientes no encuentran nada",
      async ()=>{ const T = await tres(nav, base);
        try{ const r = await T.A.pag.evaluate(async ()=>{ const antes = __ficha24(1); marcaFallo("recetas", {ficha:true, seq:1, gen:DUENO, rev:1}); rompeSellosFallo("recetas"); refrescaFallo();
            const s0 = sueltaFallo("recetas", antes); await __cola24(); const v0 = await __vista24("recetas");
            const post = []; for(const rv of [5, 6, 7]){ const f = __ficha24(rv); const s = sueltaFallo("recetas", f); await __cola24(); const v = await __vista24("recetas"); post.push({rv, s, estado: v.estado, regs: v.regs, diario: v.diario, huerfanos: v.huerfanos}); }
            return {s0, v0, post}; });
          const ok = r.s0===false && r.v0.estado==="fallo" && r.v0.regs.length===1 && r.post[0].estado!=="fallo" && r.post.every(x=>x.regs.length===0 && x.huerfanos.length===0 && (x.diario===null || x.diario.length===0));
          return {ok, det: r}; }
        finally{ await cierra(T.A); } });
    await paso(cs, "AUD13.C7b (R24-AUD-07, fallo posterior simultáneo) registro rev 1 roto y, antes de conciliar, otra pestaña (B, sin espacio) anota un fallo rev 8. Una copia rev 5 pedida después NO concilia (pendiente); una rev 8 pedida después sí, sin marcas",
      async ()=>{ const T = await tres(nav, base);
        try{ await T.A.pag.evaluate(()=>{ marcaFallo("recetas", {ficha:true, seq:1, gen:DUENO, rev:1}); rompeSellosFallo("recetas"); refrescaFallo(); return true; });
          await T.B.evaluate(async ()=>{ await __lee24(); __sinEspacio24(false); try{ marcaFallo("recetas", {ficha:true, seq:1, gen:DUENO, rev:8}); await __cola24(); } finally { __conEspacio24(); } return true; });
          const r = await T.A.pag.evaluate(async ()=>{ await __lee24(); const f5 = __ficha24(5); const s5 = sueltaFallo("recetas", f5); await __cola24(); const v5 = await __vista24("recetas");
            const f8 = __ficha24(8); const s8 = sueltaFallo("recetas", f8); await __cola24(); const v8 = await __vista24("recetas"); return {s5, v5, s8, v8}; });
          return {ok: r.v5.estado==="fallo" && r.v5.regs.length===1 && r.v8.estado!=="fallo" && sinMarcas(r.v8), det: r}; }
        finally{ await cierra(T.A); } });
    await paso(cs, "AUD13.C7c (R24-AUD-07, sin diario) la pestaña no puede abrir IndexedDB: un registro roto con una copia posterior NO se suelta (no se puede verificar) y sigue en el almacenamiento",
      async ()=>{ const A = await abre(nav, base);
        try{ await A.ctx.addInitScript(()=>{ try{ Object.defineProperty(window, "indexedDB", {value: undefined, configurable: true}); }catch(e){} });
          const P = await pestana(A.ctx, base); await prep(P);
          const r = await P.evaluate(async ()=>{ Object.keys(localStorage).filter(x=>x.indexOf(ALM_PRE + DUENO + "/fallo_sec")===0).forEach(x=>localStorage.removeItem(x)); delete FALLO_MEM_POR[DUENO]; cargaFallo();
            marcaFallo("recetas", {ficha:true, seq:1, gen:DUENO, rev:1}); rompeSellosFallo("recetas"); refrescaFallo();
            const f = __ficha24(9); const s = sueltaFallo("recetas", f); await __cola24(); refrescaFallo();
            return {idb: typeof indexedDB, diario: typeof DIARIO!=="undefined" ? DIARIO.estado : null, s, estado: estadoSeccion("recetas"), regs: __regs24("recetas")}; });
          return {ok: r.idb==="undefined" && r.s===false && r.estado==="fallo" && r.regs.length===1 && !r.regs.some(x=>/\/s$/.test(x)), det: r}; }
        finally{ await cierra(A); } });
    await paso(cs, "AUD13.C7d (control) un fallo normal (con sello) se suelta con su copia rev 1 como antes, al instante, sin tocar el diario; otra cuenta no ve los fallos de esta",
      async ()=>{ const T = await tres(nav, base);
        try{ const r = await T.A.pag.evaluate(async ()=>{ marcaFallo("recetas", {ficha:true, seq:1, gen:DUENO, rev:1}); const f = __ficha24(1); const s = sueltaFallo("recetas", f); const v = await __vista24("recetas"); return {s, v}; });
          return {ok: r.s===true && r.v.estado!=="fallo" && sinMarcas(r.v), det: r}; }
        finally{ await cierra(T.A); } });
    return {checks: cs}; }
  };
};
