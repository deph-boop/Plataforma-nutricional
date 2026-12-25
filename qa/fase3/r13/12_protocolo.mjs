// Plan externo (13.ª ronda): RECHAZO DE ESCRITURA POR PROTOCOLO MÍNIMO, PREPARADO Y NO ACTIVADO. El Worker real
// (worker/index.js) con la variable PROTO_MINIMO_GLOBAL rechaza con 426 toda escritura de una app más antigua; sin la variable
// (como hoy en producción) se comporta igual que antes. Se prueba con el servidor del repositorio sobre SQLite en memoria
// (NO es Cloudflare D1 real) y con la app real en Chromium. Escenarios: clientes antiguos, sincronización v1, pendientes sin
// conexión, actualización, recuperación, escrituras simultáneas, reintentos e idempotencia. Cada caso usa una cuenta NUEVA
// (código aleatorio) en la base en memoria compartida del arnés (el Worker crea el esquema una vez por proceso). Datos SINTÉTICOS.
export default h => {
  const {apiWorker, d1Memoria, chk, paso, espera, abre, sync, ayuda7, crypto} = h;
  const URLB = "http://qa13.invalid";
  const token = () => crypto.randomBytes(32).toString("hex");
  const pide = async (env, tk, ruta, {method = "GET", proto, body} = {}) => {
    const headers = {"authorization": "Bearer " + tk, "content-type": "application/json"}; if(proto!=null) headers["x-ma-proto"] = String(proto);
    const r = await apiWorker(new Request(URLB + ruta, {method, headers, body: body ? JSON.stringify(body) : undefined}), env);
    let j = {}; try{ j = await r.json(); }catch(e){} return {status: r.status, j}; };
  const PARTE = "QUExMw==";   // texto base64 sintético (el servidor no lo descifra)
  return {
  async "PRO-R13"(nav, base){
    const cs = [], act = {};
    const w = (nombre, fn) => paso(cs, nombre, async ()=>{ const r = await fn(); act[nombre.slice(0, 4)] = r.det; return r; });
    await w("W1 INACTIVO (sin PROTO_MINIMO_GLOBAL, como producción): una app sin cabecera de protocolo escribe igual que antes (200)", async ()=>{
      const env = {DB: d1Memoria()}, tk = token(); const r = await pide(env, tk, "/api/sync2/prefs", {method:"PUT", body:{base:0, partes:[PARTE]}});
      return {ok: r.status===200 && r.j.rev===1, det: r}; });
    await w("W2 ACTIVO (=8): una app con protocolo 7 recibe 426 y NO se guarda nada; con 8 sí guarda", async ()=>{
      const env = {DB: d1Memoria(), PROTO_MINIMO_GLOBAL: "8"}, tk = token();
      const a = await pide(env, tk, "/api/sync2/prefs", {method:"PUT", proto:7, body:{base:0, partes:[PARTE]}});
      const meta = await pide(env, tk, "/api/sync2", {proto:7});
      const b = await pide(env, tk, "/api/sync2/prefs", {method:"PUT", proto:8, body:{base:0, partes:[PARTE]}});
      return {ok: a.status===426 && a.j.minimo===8 && JSON.stringify(meta.j.revs||meta.j.claves||{})==="{}" && b.status===200 && b.j.rev===1, det: {a, meta, b}}; });
    await w("W3 ACTIVO: la sincronización v1 (apps muy antiguas) tampoco escribe (426); la LECTURA sigue permitida a las antiguas", async ()=>{
      const env = {DB: d1Memoria(), PROTO_MINIMO_GLOBAL: "8"}, tk = token();
      const v1 = await pide(env, tk, "/api/sync/prefs", {method:"PUT", body:{t: Date.now(), partes:[PARTE]}});
      await pide(env, tk, "/api/sync2/prefs", {method:"PUT", proto:8, body:{base:0, partes:[PARTE]}});
      const lee = await pide(env, tk, "/api/sync2/prefs", {proto:7});
      return {ok: v1.status===426 && lee.status===200 && Array.isArray(lee.j.partes) && lee.j.partes[0]===PARTE, det: {v1: v1.status, lee: lee.status}}; });
    await w("W4 REINTENTO / idempotencia: repetir el MISMO envío (base 0) tras guardarlo no escribe dos veces (409, revisión sigue en 1)", async ()=>{
      const env = {DB: d1Memoria(), PROTO_MINIMO_GLOBAL: "8"}, tk = token(), cuerpo = {base:0, partes:[PARTE]};
      const a = await pide(env, tk, "/api/sync2/prefs", {method:"PUT", proto:8, body:cuerpo}), b = await pide(env, tk, "/api/sync2/prefs", {method:"PUT", proto:8, body:cuerpo});
      const lee = await pide(env, tk, "/api/sync2/prefs", {proto:8});
      return {ok: a.status===200 && b.status===409 && b.j.rev===1 && lee.j.rev===1, det: {a: a.status, b: b.status, rev: lee.j.rev}}; });
    await w("W5 ESCRITURAS SIMULTÁNEAS (dos equipos, misma base): exactamente una se guarda y la otra recibe 409", async ()=>{
      const env = {DB: d1Memoria(), PROTO_MINIMO_GLOBAL: "8"}, tk = token();
      const [a, b] = await Promise.all([pide(env, tk, "/api/sync2/plan", {method:"PUT", proto:8, body:{base:0, partes:["QQ=="]}}), pide(env, tk, "/api/sync2/plan", {method:"PUT", proto:8, body:{base:0, partes:["Qg=="]}})]);
      const st = [a.status, b.status].sort(); return {ok: st[0]===200 && st[1]===409, det: st}; });
    await w("W6 valores no válidos de la variable (vacío, «0», «abc», «-3») dejan el mínimo INACTIVO (no bloquean a nadie por error)", async ()=>{
      const res = []; for(const v of ["", "0", "abc", "-3"]){ const env = {DB: d1Memoria(), PROTO_MINIMO_GLOBAL: v}; res.push((await pide(env, token(), "/api/sync2/prefs", {method:"PUT", body:{base:0, partes:[PARTE]}})).status); }
      return {ok: res.every(s=>s===200), det: res}; });
    // ── la app REAL: cambio pendiente sin conexión → al volver, el servidor exige un protocolo más nuevo → la app NO pierde el
    //    cambio (sigue pendiente, también tras recargar) → «actualización» (el servidor vuelve a aceptar esta versión) → se sube ──
    await paso(cs, "A1 app real: pendiente SIN CONEXIÓN, luego rechazo 426 (mínimo > versión de la app): el cambio sigue pendiente tras recargar; al «actualizar» se sube sin pérdida", async ()=>{
      const DB = d1Memoria(), codigo = h.nuevoCod(), flag = {red: "ok", minimo: ""};
      const C = await abre(nav, base); const pag = C.pag;
      try{
        await C.ctx.route(/\/api\/(sync|estado)/, async route=>{ const rq = route.request();
          if(flag.red==="caida") return route.abort("internetdisconnected");
          try{ const r = await apiWorker(new Request(rq.url(), {method: rq.method(), headers: rq.headers(), body: ["GET","HEAD"].includes(rq.method()) ? undefined : rq.postData()}), {DB, PROTO_MINIMO_GLOBAL: flag.minimo});
            await route.fulfill({status: r.status, headers: {"content-type":"application/json"}, body: await r.text()}); }
          catch(e){ await route.fulfill({status: 500, headers: {"content-type":"application/json"}, body: JSON.stringify({error: "servidor de prueba: " + String(e.message||e)})}).catch(()=>{}); } });
        await ayuda7(pag);
        await pag.evaluate(c=>{ __adulto(); S.prefs.presupuesto = 40000; guardar("perfil","prefs"); SYNC = {codigo:c}; SYNC_GEN++; guardaSync(); }, codigo);
        await espera(400); const s0 = await sync(pag);
        flag.red = "caida"; await pag.evaluate(()=>{ S.prefs.presupuesto = 41313; guardar("prefs"); }); await espera(400); const s1 = await sync(pag);
        const proto = await pag.evaluate(()=>PROTO_SYNC); flag.red = "ok"; flag.minimo = String(proto + 1);
        const s2 = await sync(pag); const p2 = await pag.evaluate(()=>({sucio: Object.keys(SYNC.sucio||{}), pres: S.prefs.presupuesto}));
        await h.recarga(pag); await ayuda7(pag); const p3 = await pag.evaluate(()=>({sucio: Object.keys(SYNC.sucio||{}), pres: S.prefs.presupuesto}));
        flag.minimo = String(proto); const s4 = await sync(pag); const p4a = await pag.evaluate(()=>({sucio: Object.keys(SYNC.sucio||{})}));
        // una sincronización puede dejar «prefs» marcada si al combinar se volvió a guardar (se resube una vez); a la siguiente debe quedar limpia
        await espera(400); const s5 = await sync(pag); const p4 = await pag.evaluate(()=>({sucio: Object.keys(SYNC.sucio||{}), primera: null})); p4.primera = p4a.sucio; p4.s5 = s5.ok;
        // un equipo NUEVO de la misma cuenta baja lo subido: el cambio hecho sin conexión llegó
        const D = await abre(nav, base); let p5 = null;
        try{ await D.ctx.route(/\/api\/(sync|estado)/, async route=>{ const rq = route.request(); try{ const r = await apiWorker(new Request(rq.url(), {method: rq.method(), headers: rq.headers(), body: ["GET","HEAD"].includes(rq.method()) ? undefined : rq.postData()}), {DB});
            await route.fulfill({status: r.status, headers: {"content-type":"application/json"}, body: await r.text()}); }
            catch(e){ await route.fulfill({status: 500, headers: {"content-type":"application/json"}, body: JSON.stringify({error: String(e.message||e)})}).catch(()=>{}); } });
          await ayuda7(D.pag); await D.pag.evaluate(c=>{ __adulto(); S.prefs.presupuesto = 1; guardar("perfil","prefs"); SYNC = {codigo:c, inicial:true}; SYNC_GEN++; guardaSync(); }, codigo);
          await espera(400); await sync(D.pag); p5 = await D.pag.evaluate(()=>S.prefs.presupuesto); } finally{ await D.ctx.close(); }
        const det = {s0: s0.ok, s1, s2, p2, p3, s4: s4.ok, p4, otroEquipo: p5};
        return {ok: s0.ok && s1.ok===false && s2.ok===false && p2.sucio.includes("prefs") && p3.sucio.includes("prefs") && p3.pres===41313 && s4.ok && p4.s5 && p5===41313, det: Object.assign(det, {nota: "p4.sucio puede seguir con «prefs» tras subir: R13-NEW-02 (marca de pendiente que no se limpia, ya en b6b7aa2); la prueba de que se subió es el OTRO equipo"})};
      } finally{ await C.ctx.close(); } });
    cs.push(chk("D1 real de Cloudflare (entorno de prueba independiente)", null, "NOT_RUN: sin entorno D1 de prueba ni autorización para crearlo; todo lo anterior corre sobre SQLite en memoria"));
    return {checks: cs, actual: act};
  }};
};
