// Bloque A (R10-01 · R10-07): privacidad y aislamiento de cuentas. Servidor de cuentas REAL del proyecto (worker/acceso.js,
// por apiWorker) sobre una base en memoria; usuarios y contraseñas SINTÉTICOS. Cada escenario usa un navegador NUEVO (contexto
// nuevo = teléfono nuevo, almacenamiento vacío). Se mira la PANTALLA (también lo que llegó a mostrarse un instante, con un
// observador), el ALMACENAMIENTO (ninguna clave fuera del espacio de A contiene la marca de A) y las PETICIONES de sincronización.
import crypto from "node:crypto";
export default h => {
  const {paso, espera, apiWorker, d1Memoria, conServidorSync, nuevoCod, HTML, AYUDA, AYUDA7} = h;
  const COD = "QA11-ACCESO-SINTETICO", H_COD = crypto.createHash("sha256").update(COD).digest("hex");
  const MARCA = "Zorquiluma";   // alergia ficticia de A: si aparece fuera de A, hay fuga
  const CLAVE = "clave-sintetica-11";
  const BIEN = ()=>{ if(!localStorage.getItem("ma_prefs")) localStorage.setItem("ma_prefs", JSON.stringify({bienvenida:{hecho:true}}));
    if(localStorage.getItem("qa_offline")==="1") Object.defineProperty(Navigator.prototype, "onLine", {get: ()=>false, configurable: true});
    window.__visto = ""; const mira = () => { try{ window.__visto += " " + (document.body ? document.body.innerText : ""); if(window.__visto.length > 400000) window.__visto = window.__visto.slice(-200000); }catch(e){} };
    new MutationObserver(mira).observe(document, {subtree:true, childList:true, characterData:true}); };
  // ctl.yo: null | 500 | 503 | "invalida" | "caida" ; ctl.salir: null | "caida"
  const conAcceso = async (ctx, DB, ctl) => ctx.route(/\/api\/(auth|admin)\//, async route=>{ const rq = route.request(), hs = await rq.allHeaders(), ruta = new URL(rq.url()).pathname;
    (ctl.reg = ctl.reg || []).push(rq.method() + " " + ruta);
    if(/\/api\/auth\/yo$/.test(ruta) && ctl.yo){ if(ctl.yo==="caida") return route.abort("connectionrefused");
      if(ctl.yo==="invalida") return route.fulfill({status: 200, headers: {"content-type":"text/html"}, body: "<html>mantención</html>"});
      return route.fulfill({status: ctl.yo, headers: {"content-type":"application/json"}, body: JSON.stringify({error: "falla sintética " + ctl.yo})}); }
    if(/\/api\/auth\/salir$/.test(ruta) && ctl.salir==="caida") return route.abort("internetdisconnected");
    const r = await apiWorker(new Request(rq.url(), {method: rq.method(), headers: hs, body: ["GET","HEAD"].includes(rq.method()) ? undefined : rq.postData()}), {DB, CODIGO_INICIAL_SHA256: H_COD});
    const headers = {"content-type":"application/json"}, sc = r.headers.get("set-cookie"); if(sc) headers["set-cookie"] = sc.replace(/; Secure/i, "");
    await route.fulfill({status: r.status, headers, body: await r.text()}); });
  const api = (p, ruta, cuerpo) => p.evaluate(async ([ruta, cuerpo])=>{ const r = await fetch(ruta, {method: cuerpo ? "POST" : "GET", credentials:"same-origin", headers: cuerpo ? {"content-type":"application/json"} : {}, body: cuerpo ? JSON.stringify(cuerpo) : undefined});
    let j = {}; try{ j = await r.json(); }catch(e){} return {status: r.status, j}; }, [ruta, cuerpo]);
  const abreApp = async (p, base) => { await p.goto(base + HTML); await p.waitForFunction(()=>typeof S!=="undefined" && typeof render==="function" && typeof planificaSemana==="function");
    await p.addScriptTag({content: AYUDA}); await p.addScriptTag({content: AYUDA7});
    await p.waitForFunction(()=>!(typeof BLOQUEO_PESTANA!=="undefined" && BLOQUEO_PESTANA && BLOQUEO_PESTANA.motivo==="verificando"), null, {timeout: 15000}).catch(()=>{}); await espera(700); };
  // lo que ve la persona + dónde está la marca en el almacenamiento
  // espacios de A = el suyo y los ATADOS a su cuenta (ma_8/<d>/cuenta_acceso = huella de A); la marca en cualquier otro = fuga
  const FOTO = ([m, espA, hA0]) => { const fuera = [], hA = hA0 || (espA ? JSON.parse(localStorage.getItem("ma_8/" + espA + "/cuenta_acceso") || "null") : null);
    const deA = k => { const d = (k.match(/^ma_8\/([^/]+)\//) || [])[1]; return !!d && (d===espA || (hA && JSON.parse(localStorage.getItem("ma_8/" + d + "/cuenta_acceso") || "null")===hA)); };
    for(let i=0; i<localStorage.length; i++){ const k = localStorage.key(i), v = localStorage.getItem(k)||"";
      if(!v.includes(m)) continue; if(espA && deA(k)) continue; if(/^ma_8\/sin_dueno\//.test(k) || /^ma_[a-z_]+$/.test(k)) continue; fuera.push(k); }
    let enA = null; if(espA){ try{ enA = (localStorage.getItem("ma_8/" + espA + "/prefs")||"").includes(m); }catch(e){} }
    return {dueno: DUENO, alergias: (S.prefs.alergias||[]).slice(), pres: S.prefs.presupuesto, pantalla: (document.body.innerText||"").includes(m), visto: (window.__visto||"").includes(m),
      bloq: !!document.querySelector("[data-pestana-bloqueada]"), verificando: !!document.querySelector("[data-verificando-sesion]"), fueraDeA: fuera, enA, sync: (SYNC && SYNC.codigo) || null}; };
  const HA = {};   // huella de la cuenta de A por espacio (la anota aConDatos)
  const foto = (p, espA) => p.evaluate(FOTO, [MARCA, espA || null, (espA && HA[espA]) || null]);
  const sinFuga = f => !f.alergias.includes(MARCA) && !f.pantalla && !f.visto && !f.fueraDeA.length;
  let CUENTAS = null, DBC = null;   // UNA base para el grupo (el worker recuerda que hay cuentas una vez por proceso)
  async function cuentas(p){   // administración inicial (una vez por corrida) y dos cuentas sintéticas por escenario
    if(!CUENTAS){ let adm = await api(p, "api/auth/primer-admin", {codigo: COD, usuario: "qa11admin", clave: "clave-sintetica-adm"});
      if(adm.status!==200) adm = await api(p, "api/auth/ingresar", {usuario: "qa11admin", clave: "clave-sintetica-adm"}); CUENTAS = {adm: adm.status}; }
    else await api(p, "api/auth/ingresar", {usuario: "qa11admin", clave: "clave-sintetica-adm"});
    const s = Math.random().toString(36).slice(2, 7), a = "qa11a" + s, b = "qa11b" + s;
    const cre = await api(p, "api/admin/usuarios", {usuarios: [a, b], clave: CLAVE}); await api(p, "api/auth/salir", {});
    return {a, b, cre: cre.status}; }
  async function escenario(nav, base, fn){
    const DB = DBC = DBC || d1Memoria(), ctl = {}, ctx = await nav.newContext({serviceWorkers:"block", timezoneId:"America/Santiago", locale:"es-CL"});
    await ctx.addInitScript(BIEN); await conAcceso(ctx, DB, ctl); const red = []; await ctx.route(/\/api\/sync2?(\/|\?|$)/, async r=>{ red.push({t: Date.now(), m: r.request().method(), u: new URL(r.request().url()).pathname}); await r.fallback(); });
    await conServidorSync(ctx, DB);
    const p = await ctx.newPage(); const errs = []; p.on("pageerror", e=>errs.push(e.message));
    try{ await abreApp(p, base); const u = await cuentas(p); return await fn({ctx, p, ctl, red, u, DB, errs}); } finally { await ctx.close(); } }
  // A entra en un teléfono nuevo y anota sus datos (alergia MARCA, presupuesto 41.111) y una cuenta de sincronización
  async function aConDatos(base, {p, u}, conSync){
    await api(p, "api/auth/ingresar", {usuario: u.a, clave: CLAVE}); await abreApp(p, base);
    await p.evaluate(([m, c])=>{ __adulto(); S.prefs.alergias = [m]; S.prefs.presupuesto = 41111; guardar("perfil","prefs"); if(c){ SYNC = {codigo: c}; SYNC_GEN++; guardaSync(); } }, [MARCA, conSync ? nuevoCod() : null]);
    await espera(700); if(conSync){ await p.evaluate(()=>sincroniza().catch(()=>{})); await espera(500); }
    const r = await p.evaluate(()=>({d: DUENO, h: typeof CUENTA_H!=="undefined" ? CUENTA_H : JSON.parse(localStorage.getItem("ma_8/" + DUENO + "/cuenta_acceso") || "null")})); HA[r.d] = r.h; return r.d; }
  return {
  async "CTA-R11"(nav, base){
    const cs = [], act = {};
    await paso(cs, "R10-01 · A entra, anota datos y PIERDE su sesión (cookie vencida); B entra DIRECTO (sin una apertura sin sesión entre medio): B no ve, no recibe copia ni sube nada de A (pantalla, almacenamiento y peticiones); A conserva todo y lo recupera al volver", async ()=>escenario(nav, base, async E=>{
      const espA = await aConDatos(base, E, true), cA = await E.p.evaluate(()=>SYNC.codigo);
      await E.ctx.clearCookies(); await api(E.p, "api/auth/ingresar", {usuario: E.u.b, clave: CLAVE}); const n0 = E.red.length; await abreApp(E.p, base);
      const b = await foto(E.p, espA); await E.p.evaluate(()=>{ TAB = "perfil"; render(); }); await espera(300); const b2 = await foto(E.p, espA);
      const sincB = await E.p.evaluate(async ()=>{ try{ return await sincroniza(); }catch(e){ return String(e.message||e); } }); const redB = E.red.length - n0;
      await api(E.p, "api/auth/salir", {}); await api(E.p, "api/auth/ingresar", {usuario: E.u.a, clave: CLAVE}); await abreApp(E.p, base); const a2 = await foto(E.p, espA);
      const det = {espA, b, b2, sincB, redB, a2, codigoA: !!cA}; act.r1001 = det;
      return {ok: sinFuga(b) && sinFuga(b2) && b.dueno!==espA && b.sync!==cA && redB===0 && a2.dueno===espA && a2.alergias.includes(MARCA) && a2.pres===41111 && a2.enA===true, det}; }));
    await paso(cs, "R10-01 · dos pestañas de A en el mismo teléfono; la pestaña 2 cambia DIRECTO a la cuenta B: la pestaña 1 deja de mostrar datos (su cambio pendiente queda en A); la pestaña 2 no ve ni copia nada de A", async ()=>escenario(nav, base, async E=>{
      const espA = await aConDatos(base, E, false); const P2 = await E.ctx.newPage(); await abreApp(P2, base);
      await E.p.evaluate(()=>{ S.prefs.presupuesto = 42222; guardar("prefs"); });
      await api(P2, "api/auth/ingresar", {usuario: E.u.b, clave: CLAVE}); await abreApp(P2, base); await espera(500);
      const t1 = await foto(E.p, espA), t2 = await foto(P2, espA), presA = await E.p.evaluate(d=>JSON.parse(localStorage.getItem("ma_8/" + d + "/prefs")||"{}").presupuesto, espA);
      const det = {espA, t1: {dueno: t1.dueno, bloq: t1.bloq}, t2, presA}; await P2.close();
      return {ok: t1.bloq && sinFuga(t2) && t2.dueno!==espA && presA===42222, det}; }));
    await paso(cs, "R10-07 · cambio de cuenta en la MISMA pestaña con una escritura pendiente (A cambió algo hace 50 ms y la sesión pasa a B): lo pendiente queda en A, nada de A en B", async ()=>escenario(nav, base, async E=>{
      const espA = await aConDatos(base, E, false);
      await api(E.p, "api/auth/ingresar", {usuario: E.u.b, clave: CLAVE});
      await E.p.evaluate(async ()=>{ S.prefs.presupuesto = 43333; guardar("prefs"); await new Promise(r=>setTimeout(r, 50)); await verificaSesion(); render(); }); await espera(800);
      const b = await foto(E.p, espA), presA = await E.p.evaluate(d=>JSON.parse(localStorage.getItem("ma_8/" + d + "/prefs")||"{}").presupuesto, espA);
      const presB = await E.p.evaluate(()=>JSON.parse(localStorage.getItem(ALM_PRE + DUENO + "/prefs")||"{}").presupuesto ?? null);
      return {ok: sinFuga(b) && b.dueno!==espA && presA===43333 && presB!==43333, det: {espA, b, presA, presB}}; }));
    for(const fase of ["GET", "PUT"]) await paso(cs, `R10-07 · cambio de cuenta durante la sincronización (${fase} de A retenido en curso): la vuelta se cancela, ninguna petición empieza después del cambio, nada de A queda en B y lo de A sigue en A`, async ()=>escenario(nav, base, async E=>{
      const espA = await aConDatos(base, E, true);
      let suelta, visto = 0; const ret = new Promise(r=>{ suelta = r; });
      await E.p.route(/\/api\/sync2?(\/|\?|$)/, async route=>{ const m = route.request().method(); if(m===fase && visto++===0) await ret; await route.fallback(); });
      await E.p.evaluate(()=>{ S.prefs.presupuesto = 44444; guardar("prefs"); window.__s = null; setTimeout(()=>{ window.__s = sincroniza().then(r=>({ok:true}), e=>({ok:false, cancelada: !!e.cancelada, e: String(e.message||e)})); }, 400); });
      const t0 = Date.now(); while(!visto && Date.now() - t0 < 8000) await espera(100);
      await api(E.p, "api/auth/ingresar", {usuario: E.u.b, clave: CLAVE}); const tCambio = Date.now();
      await E.p.evaluate(async ()=>{ await verificaSesion(); render(); }); suelta(); await espera(1500);
      const fin = await E.p.evaluate(()=>window.__s), despues = E.red.filter(x=>x.t > tCambio + 50).map(x=>x.m + " " + x.u);
      const b = await foto(E.p, espA), presA = await E.p.evaluate(d=>JSON.parse(localStorage.getItem("ma_8/" + d + "/prefs")||"{}").presupuesto, espA);
      await E.p.unroute(/\/api\/sync2?(\/|\?|$)/);
      return {ok: visto > 0 && fin && fin.ok===false && fin.cancelada && !despues.length && sinFuga(b) && b.dueno!==espA && presA===44444, det: {espA, visto, fin, despues, b, presA}}; }));
    await paso(cs, "R10-07 · cambio de cuenta MIENTRAS se lee un respaldo elegido en la cuenta A (lectura del archivo en curso): no se importa nada en B ni en A", async ()=>escenario(nav, base, async E=>{
      const espA = await aConDatos(base, E, false);
      const resp = await E.p.evaluate(()=>{ const d = {}; CLAVES.forEach(k=>d[k] = JSON.parse(JSON.stringify(S[k]))); d.prefs.presupuesto = 45555; return JSON.stringify({datos: d}); });
      await E.p.evaluate(()=>{ SUBVISTA = null; TAB = "perfil"; render(); const L = FileReader.prototype, o = L.readAsText; L.readAsText = function(...a){ const self = this; setTimeout(()=>o.apply(self, a), 1500); }; });
      await E.p.setInputFiles("#archivo-import", {name: "respaldo_a.json", mimeType: "application/json", buffer: Buffer.from(resp)});
      await api(E.p, "api/auth/ingresar", {usuario: E.u.b, clave: CLAVE}); await E.p.evaluate(async ()=>{ await verificaSesion(); render(); });
      await espera(2500); const pregunta = await E.p.evaluate(()=>!!document.querySelector("#cf-si")); if(pregunta) await E.p.evaluate(()=>document.querySelector("#cf-si").click()); await espera(800);
      const b = await foto(E.p, espA), presB = await E.p.evaluate(()=>S.prefs.presupuesto), presA = await E.p.evaluate(d=>JSON.parse(localStorage.getItem("ma_8/" + d + "/prefs")||"{}").presupuesto, espA);
      return {ok: sinFuga(b) && b.dueno!==espA && presB!==45555 && presA===41111, det: {espA, pregunta, b, presB, presA}}; }));
    await paso(cs, "R10-07 · cambio de cuenta con la pregunta «¿reemplazar con el respaldo?» ABIERTA (elegido en A) y la persona confirma después: no se importa nada en B", async ()=>escenario(nav, base, async E=>{
      const espA = await aConDatos(base, E, false);
      const resp = await E.p.evaluate(()=>{ const d = {}; CLAVES.forEach(k=>d[k] = JSON.parse(JSON.stringify(S[k]))); d.prefs.presupuesto = 46666; return JSON.stringify({datos: d}); });
      await E.p.evaluate(()=>{ SUBVISTA = null; TAB = "perfil"; render(); });
      await E.p.setInputFiles("#archivo-import", {name: "respaldo_a.json", mimeType: "application/json", buffer: Buffer.from(resp)});
      await E.p.waitForSelector("#cf-si", {timeout: 10000});
      await api(E.p, "api/auth/ingresar", {usuario: E.u.b, clave: CLAVE}); await E.p.evaluate(async ()=>{ await verificaSesion(); });
      const hayBoton = await E.p.evaluate(()=>!!document.querySelector("#cf-si")); if(hayBoton) await E.p.evaluate(()=>document.querySelector("#cf-si").click()); await espera(800);
      const b = await foto(E.p, espA), presB = await E.p.evaluate(()=>S.prefs.presupuesto), alB = await E.p.evaluate(()=>(S.prefs.alergias||[]).slice());
      return {ok: sinFuga(b) && b.dueno!==espA && presB!==46666 && !alB.includes(MARCA), det: {espA, hayBoton, b, presB}}; }));
    for(const conSync of [false, true]) for(const falla of [500, 503, "invalida", "caida"]) await paso(cs, `R10-07 · al abrir, la verificación de sesión recibe ${falla==="invalida" ? "una respuesta inválida (HTML)" : falla==="caida" ? "servidor inaccesible (conexión rechazada, con internet)" : "error " + falla}: no se muestra NADA del espacio de A (ni un instante), no sincroniza y los datos de A siguen intactos (A ${conSync ? "CON" : "sin"} código de sincronización)`, async ()=>escenario(nav, base, async E=>{
      const espA = await aConDatos(base, E, conSync); E.ctl.yo = falla; const n0 = E.red.length; await abreApp(E.p, base);
      const f = await foto(E.p, espA), s = await E.p.evaluate(async ()=>{ try{ return await sincroniza(); }catch(e){ return String(e.message||e); } }), redN = E.red.length - n0;
      E.ctl.yo = null; await abreApp(E.p, base); const vuelta = await foto(E.p, espA);
      const det = {espA, f, s, redN, vuelta: {dueno: vuelta.dueno, alergias: vuelta.alergias}};
      // además: NO se trata como «no hay sistema de cuentas» (una app vacía donde lo que se escriba queda en otro espacio):
      // la pantalla dice que no se pudo confirmar la sesión (bloqueo con reintento) y el propietario activo sigue siendo A
      return {ok: f.bloq===true && f.dueno===espA && !f.pantalla && !f.visto && !f.fueraDeA.length && f.enA===true && redN===0 && vuelta.dueno===espA && vuelta.alergias.includes(MARCA), det}; }));
    await paso(cs, "R10-07 (control positivo) · sin internet (navigator.onLine = false y sin respuesta): sigue la última sesión NO cerrada de A en este teléfono, pero no sincroniza hasta confirmarla", async ()=>escenario(nav, base, async E=>{
      const espA = await aConDatos(base, E, true); E.ctl.yo = "caida"; await E.p.evaluate(()=>localStorage.setItem("qa_offline", "1")); const n0 = E.red.length; await abreApp(E.p, base);
      const f = await foto(E.p, espA), s = await E.p.evaluate(async ()=>{ try{ return await sincroniza(); }catch(e){ return "error: " + String(e.message||e); } }), redN = E.red.length - n0;
      await E.p.evaluate(()=>localStorage.removeItem("qa_offline")); E.ctl.yo = null;
      return {ok: f.dueno===espA && f.alergias.includes(MARCA) && !f.bloq && s==null && redN===0, det: {espA, f: {dueno: f.dueno, alergias: f.alergias, bloq: f.bloq}, s, redN}}; }));
    await paso(cs, "R10-07 · A cierra sesión y el aviso al servidor FALLA (la cookie sobrevive); al volver a abrir: no se reabre la cuenta de A, la sesión queda cerrada en el servidor y A recupera todo al ingresar de nuevo", async ()=>escenario(nav, base, async E=>{
      const espA = await aConDatos(base, E, false); E.ctl.salir = "caida";
      await E.p.evaluate(()=>{ TAB = "perfil"; render(); }); await espera(200); await E.p.evaluate(()=>document.querySelector("#mi-cuenta").click()); await E.p.waitForSelector("#mc-salir", {state:"attached", timeout: 3000});
      await Promise.all([E.p.waitForEvent("framenavigated", {timeout: 5000}).catch(()=>null), E.p.evaluate(()=>document.querySelector("#mc-salir").click())]); await espera(600);
      const yo0 = await api(E.p, base + "/api/auth/yo"); E.ctl.salir = null; await abreApp(E.p, base);
      const f = await foto(E.p, espA), yo1 = await api(E.p, "api/auth/yo");
      await api(E.p, "api/auth/ingresar", {usuario: E.u.a, clave: CLAVE}); await abreApp(E.p, base); const a2 = await foto(E.p, espA);
      const det = {espA, cookieSobrevivio: yo0.status===200, f: {dueno: f.dueno, alergias: f.alergias, pantalla: f.pantalla, visto: f.visto}, yo1: yo1.status, a2: {dueno: a2.dueno, alergias: a2.alergias, pres: a2.pres}};
      return {ok: yo0.status===200 && !f.alergias.includes(MARCA) && !f.pantalla && !f.visto && f.dueno!==espA && yo1.status===401 && a2.dueno===espA && a2.alergias.includes(MARCA) && a2.pres===41111, det}; }));
    await paso(cs, "R10-07 · lo que escribió una versión antigua SIN propietario demostrable (cuarentena sin candidato): la administración del sitio NO ve su contenido (solo que existe); nada se borra", async ()=>escenario(nav, base, async E=>{
      await E.p.evaluate(m=>{ const e = JSON.parse(localStorage.getItem("ma_8/esquema")||"{}"); e.dueno = "c-otraqa11"; localStorage.setItem("ma_8/esquema", JSON.stringify(e)); localStorage.removeItem("ma_sync");
        localStorage.setItem("ma_prefs", JSON.stringify({presupuesto: 39999, alergias:[m], bienvenida:{hecho:true}})); }, MARCA);
      await api(E.p, "api/auth/ingresar", {usuario: "qa11admin", clave: "clave-sintetica-adm"}); await abreApp(E.p, base);
      const r = await E.p.evaluate(m=>{ TAB = "perfil"; render(); const b = document.querySelector("#ver-version-antigua"); let copia = ""; if(b){ b.click(); const ta = document.querySelector("textarea"); copia = ta ? ta.value : ""; }
        const aj = document.querySelector("[data-version-antigua-ajena]");
        return {admin: !!(CUENTA && CUENTA.rol==="admin"), boton: !!b, contenido: copia.includes(m), ajena: aj ? aj.dataset.versionAntiguaAjena : null, guardado: (localStorage.getItem("ma_8/sin_dueno/version_antigua")||"").includes(m)}; }, MARCA);
      return {ok: r.admin && !r.boton && !r.contenido && r.guardado && Number(r.ajena) >= 1, det: r}; }));
    await paso(cs, "R10-07 · cuarentena con candidato «local» mientras la sesión NO está confirmada (sin internet, última sesión de A no cerrada): no se abre su contenido hasta confirmar; con la sesión confirmada, A sí lo ve (control positivo)", async ()=>escenario(nav, base, async E=>{
      const espA = await aConDatos(base, E, false);
      await E.p.evaluate(m=>{ localStorage.setItem("ma_prefs", JSON.stringify({presupuesto: 38888, alergias:[m + "q"], bienvenida:{hecho:true}})); }, MARCA);
      const mira = () => E.p.evaluate(m=>{ TAB = "perfil"; render(); const b = document.querySelector("#ver-version-antigua"); let copia = ""; if(b){ b.click(); const ta = document.querySelector("textarea"); copia = ta ? ta.value : ""; } cierraModal && cierraModal();
        return {dueno: DUENO, boton: !!b, contenido: copia.includes(m + "q")}; }, MARCA);
      E.ctl.yo = "caida"; await E.p.evaluate(()=>localStorage.setItem("qa_offline", "1")); await abreApp(E.p, base); const sinConf = await mira();
      await E.p.evaluate(()=>localStorage.removeItem("qa_offline")); E.ctl.yo = null; await abreApp(E.p, base); const conf = await mira();
      return {ok: sinConf.dueno===espA && !sinConf.boton && !sinConf.contenido && conf.dueno===espA && conf.boton && conf.contenido, det: {espA, sinConf, conf}}; }));
    return {checks: cs, actual: act};
  }};
};
