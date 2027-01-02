// Sonda R25-AUD-09/10/11 (auditoría 14, bloque A) sobre la base 636d0c9. Chromium real, IndexedDB real; las detenciones son
// INYECCIONES controladas (se marca cada una). Lo esperado está escrito a mano (oráculo del mandato), no sale del motor.
const K = "recetas", lim = async () => { Object.keys(localStorage).filter(x=>x.indexOf(ALM_PRE + DUENO + "/fallo_sec")===0).forEach(x=>localStorage.removeItem(x));
  try{ Object.keys(sessionStorage).filter(x=>/fallo/.test(x)).forEach(x=>sessionStorage.removeItem(x)); }catch(e){}
  await new Promise(r=>{ const t = DIARIO.db.transaction("fallos","readwrite"); t.objectStore("fallos").clear(); t.oncomplete = r; t.onerror = r; });
  delete FALLO_MEM_POR[DUENO]; cargaFallo(); await diarioLee(); await DIARIO.cola; refrescaFallo(); };
const crudo = () => new Promise(res=>{ const g = DIARIO.db.transaction("fallos","readonly").objectStore("fallos").getAll(); g.onsuccess = () => res(g.result.map(e=>e.k + "|rev" + e.rev)); g.onerror = () => res(null); });
const s0 = Storage.prototype.setItem, p0 = IDBObjectStore.prototype.put;
const sinLS = () => { Storage.prototype.setItem = function(k, v){ if(this===localStorage && String(k).indexOf(ALM_PRE + DUENO + "/fallo_sec")===0) throw new DOMException("lleno QA25", "QuotaExceededError"); return s0.call(this, k, v); }; };
const conLS = () => { Storage.prototype.setItem = s0; };
const sinIDB = () => { IDBObjectStore.prototype.put = function(){ throw new DOMException("lleno QA25", "QuotaExceededError"); }; };
const conIDB = () => { IDBObjectStore.prototype.put = p0; };
const out = {};
await diarioListo(); guardar(K); guardar("precios"); await lim();   // con datos propios: «pendiente» por SIN_DATOS_PROPIOS no se confunde con el diario
out.premisa = {recetasSinDatosPropios: SIN_DATOS_PROPIOS.has(K), estado0: estadoSeccion(K), diario: DIARIO.estado, leido: DIARIO.leido};
// ── R25-09 (INYECCIÓN: la marca rev 2 llega justo después del cuerpo de la transacción de limpieza y antes de su confirmación)
{ // rev 1 solo en el diario (otra pestaña sin espacio la anotó)
  await new Promise(r=>{ const t = DIARIO.db.transaction("fallos","readwrite"); t.objectStore("fallos").put({id: DUENO + "|" + K + "|old", dueno: DUENO, k: K, op: "old", rev: 1, gen: DUENO, t: Date.now(), app: VERSION_APP}); t.oncomplete = r; });
  await diarioLee(); await DIARIO.cola; refrescaFallo();
  const ficha = fichaRecepcion(1); ficha.rev = 1;
  const tx0 = diarioTx; let pre = null;
  diarioTx = (modo, cuerpo) => tx0(modo, (st, l, tx) => { const r = cuerpo(st, l, tx);
    if(r===true && !pre){ sinLS(); sinIDB(); try{ marcaFallo(K, (()=>{ const f = fichaRecepcion(2); f.rev = 2; return f; })()); } finally { conLS(); }
      pre = {mem: JSON.parse(JSON.stringify(FALLO_SOLO_MEM[K] || [])), ses: JSON.parse(JSON.stringify(leeFalloSesion()[K] || [])), estado: estadoSeccion(K)}; }
    return r; });
  let s; try{ s = sueltaFallo(K, ficha); await DIARIO.cola; await DIARIO.cola; } finally { diarioTx = tx0; conIDB(); }
  await new Promise(r=>setTimeout(r, 100)); refrescaFallo();
  const post = {mem: FALLO_SOLO_MEM[K] || [], ses: leeFalloSesion()[K] || [], cache: (DIARIO.cache[DUENO] || {})[K] || [], crudo: await crudo(), estado: estadoSeccion(K)};
  out.r25_09 = {inyeccion: true, s, pre, post,
    esperado: "pre: memoria y sesión con la op rev 2, estado fallo; post: la op rev 2 sigue en memoria o sesión (o bloqueo) y estado fallo; solo la rev 1 se limpia",
    reproduce: !!pre && pre.mem.some(x=>x.rev===2) && post.estado!=="fallo" };
  await lim(); }
// ── R25-10 (INYECCIÓN: el diario no se pudo abrir en esta pestaña; las marcas pueden estar ahí)
{ const e0 = {cache: DIARIO.cache, leido: DIARIO.leido, estado: DIARIO.estado};
  DIARIO.cache = {}; DIARIO.leido = false; DIARIO.estado = "no"; refrescaFallo();
  out.r25_10 = {inyeccion: true, estado: estadoSeccion(K), fiable: seccionFiable(K), esperado: "pendiente/bloqueado (no fiable) mientras no se lee el diario", reproduce: seccionFiable(K)===true};
  Object.assign(DIARIO, e0); refrescaFallo(); }
// ── R25-11 (motor: la ventana de decisión no mira si una sección quedó en fallo)
{ __adulto(); guardar("perfil"); const c0 = contextoDecision(); const f = fichaRecepcion(2); f.rev = 2;
  marcaFallo("precios", f); const v = revalidaContexto(c0);
  out.r25_11 = {estado: estadoSeccion("precios"), revalida: v, esperado: "estado fallo y revalidaContexto(c0).ok=false", reproduce: estadoSeccion("precios")==="fallo" && v.ok===true};
  await lim(); Object.keys(localStorage).filter(x=>x.indexOf(ALM_PRE + DUENO + "/fallo_sec/precios")===0).forEach(x=>localStorage.removeItem(x)); refrescaFallo(); }
return out;
