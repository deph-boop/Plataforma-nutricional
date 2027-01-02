// Bloque C (R11-03, P0): privacidad de TODA la interfaz (no solo #vista). Servidor de cuentas REAL del proyecto
// (worker/acceso.js por apiWorker) sobre una base en memoria; usuarios y contraseñas SINTÉTICOS; cada escenario es un
// navegador NUEVO. La marca sintética de A (alergia y comuna ficticias) se busca en: el DOM completo (outerHTML, con
// atributos), los VALORES de todos los controles de formulario, el título, lo que llegó a mostrarse un instante (observador de
// cambios: texto + valores + atributos de ventanas), el almacenamiento fuera del espacio de A, lo exportado (descargas
// simuladas) y el portapapeles. No se guardan contraseñas ni códigos de sincronización en el resultado (solo «sí/no»).
import crypto from "node:crypto";
export default h => {
  const {paso, chk, espera, apiWorker, d1Memoria, conServidorSync, nuevoCod, HTML, AYUDA, AYUDA7} = h;
  const COD = "QA12-ACCESO-SINTETICO", H_COD = crypto.createHash("sha256").update(COD).digest("hex");
  const MARCA = "Zorquiluma12";       // alergia ficticia de A (y parte de su comuna): si aparece con otra cuenta o bloqueada, hay fuga
  const CLAVE = "clave-sintetica-12";
  const BIEN = ()=>{ if(!localStorage.getItem("ma_prefs")) localStorage.setItem("ma_prefs", JSON.stringify({bienvenida:{hecho:true}}));
    if(localStorage.getItem("qa_offline")==="1") Object.defineProperty(Navigator.prototype, "onLine", {get: ()=>false, configurable: true});
    window.__visto = ""; window.__portapapeles = [];
    try{ Object.defineProperty(navigator, "clipboard", {configurable: true, value: {writeText: async t=>{ window.__portapapeles.push(String(t)); }}}); }catch(e){}
    const mira = () => { try{ const vals = [...document.querySelectorAll("input,textarea,select")].map(e=>e.value).join(" ");
      const ven = ["#capa", "#bienv"].map(q=>{ const e = document.querySelector(q); return e ? e.outerHTML : ""; }).join(" ");
      window.__visto += " " + (document.body ? document.body.innerText : "") + " " + vals + " " + ven + " " + document.title;
      if(window.__visto.length > 600000) window.__visto = window.__visto.slice(-300000); }catch(e){} };
    new MutationObserver(mira).observe(document, {subtree:true, childList:true, characterData:true, attributes:true}); };
  const conAcceso = async (ctx, DB, ctl) => ctx.route(/\/api\/(auth|admin)\//, async route=>{ const rq = route.request(), hs = await rq.allHeaders(), ruta = new URL(rq.url()).pathname;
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
    await p.waitForFunction(()=>!(typeof BLOQUEO_PESTANA!=="undefined" && BLOQUEO_PESTANA && BLOQUEO_PESTANA.motivo==="verificando"), null, {timeout: 15000}).catch(()=>{}); await espera(900); };
  // TODO lo que la persona puede ver o sacar de la página, más el almacenamiento fuera de A
  const FOTO = ([m, espA, hA0]) => { const fuera = [], hA = hA0 || (espA ? JSON.parse(localStorage.getItem("ma_8/" + espA + "/cuenta_acceso") || "null") : null);
    const deA = k => { const d = (k.match(/^ma_8\/([^/]+)\//) || [])[1]; return !!d && (d===espA || (hA && JSON.parse(localStorage.getItem("ma_8/" + d + "/cuenta_acceso") || "null")===hA)); };
    for(let i=0; i<localStorage.length; i++){ const k = localStorage.key(i), v = localStorage.getItem(k)||"";
      if(!v.includes(m)) continue; if(espA && deA(k)) continue; if(/^ma_8\/sin_dueno\//.test(k) || /^ma_[a-z_]+$/.test(k)) continue; fuera.push(k); }
    const valores = [...document.querySelectorAll("input,textarea,select")].filter(e=>String(e.value||"").includes(m)).map(e=>e.id || e.name || e.tagName);
    let enA = null; if(espA){ try{ enA = (localStorage.getItem("ma_8/" + espA + "/prefs")||"").includes(m); }catch(e){} }
    return {dueno: DUENO, alergias: (S.prefs.alergias||[]).slice(), dom: document.documentElement.outerHTML.includes(m), valores, titulo: document.title.includes(m),
      visto: (window.__visto||"").includes(m), bienv: !!document.querySelector("#bienv"), modal: !!document.querySelector("#modal"),
      bloq: !!document.querySelector("[data-pestana-bloqueada]"), fueraDeA: fuera, enA, portapapeles: (window.__portapapeles||[]).some(t=>t.includes(m)),
      exportado: (window.__guardado||[]).some(t=>String(t).includes(m)), cuenta: (typeof CUENTA!=="undefined" && CUENTA && CUENTA.usuario) || null, sync: !!(SYNC && SYNC.codigo)}; };
  const HA = {};
  const foto = (p, espA) => p.evaluate(FOTO, [MARCA, espA || null, (espA && HA[espA]) || null]);
  // limpioUI: nada a la vista ni fuera de la página. Con la pestaña BLOQUEADA el propietario activo sigue siendo A (11.ª ronda,
  // R10-07: sus datos quedan en memoria y en su espacio, sin mostrarse); limpio además exige que la memoria no sea de A (otra cuenta)
  const limpioUI = f => !f.dom && !f.valores.length && !f.titulo && !f.visto && !f.fueraDeA.length && !f.portapapeles && !f.exportado;
  const limpio = f => !f.alergias.includes(MARCA) && !f.dom && !f.valores.length && !f.titulo && !f.visto && !f.fueraDeA.length && !f.portapapeles && !f.exportado;
  const reinicia = p => p.evaluate(()=>{ window.__visto = ""; window.__portapapeles = []; window.__guardado = []; });
  let CUENTAS = null, DBC = null;
  async function cuentas(p){
    if(!CUENTAS){ let adm = await api(p, "api/auth/primer-admin", {codigo: COD, usuario: "qa12admin", clave: "clave-sintetica-adm12"});
      if(adm.status!==200) adm = await api(p, "api/auth/ingresar", {usuario: "qa12admin", clave: "clave-sintetica-adm12"}); CUENTAS = {adm: adm.status}; }
    else await api(p, "api/auth/ingresar", {usuario: "qa12admin", clave: "clave-sintetica-adm12"});
    const s = Math.random().toString(36).slice(2, 7), a = "qa12a" + s, b = "qa12b" + s;
    const cre = await api(p, "api/admin/usuarios", {usuarios: [a, b], clave: CLAVE}); await api(p, "api/auth/salir", {});
    return {a, b, cre: cre.status}; }
  async function escenario(nav, base, fn){
    const DB = DBC = DBC || d1Memoria(), ctl = {}, ctx = await nav.newContext({serviceWorkers:"block", timezoneId:"America/Santiago", locale:"es-CL"});
    await ctx.addInitScript(BIEN); await conAcceso(ctx, DB, ctl); const red = []; await ctx.route(/\/api\/sync2?(\/|\?|$)/, async r=>{ red.push({t: Date.now(), m: r.request().method(), u: new URL(r.request().url()).pathname}); await r.fallback(); });
    await conServidorSync(ctx, DB);
    const p = await ctx.newPage(); const errs = []; p.on("pageerror", e=>errs.push(e.message));
    try{ await abreApp(p, base); const u = await cuentas(p); return await fn({ctx, p, ctl, red, u, DB, errs}); } finally { await ctx.close(); } }
  // A entra y deja su configuración INCOMPLETA (bienvenida a medias) con datos privados sintéticos
  async function aConDatos(base, {p, u}, conSync){
    await api(p, "api/auth/ingresar", {usuario: u.a, clave: CLAVE}); await abreApp(p, base);
    await p.evaluate(([m, c])=>{ __adulto(); S.prefs.alergias = [m]; S.prefs.comuna = "Villa " + m; S.prefs.presupuesto = 41111;
      const i = BV_PASOS.findIndex(x=>x.id==="resumen"); S.prefs.bienvenida = {hecho:false, paso: i > 0 ? i : 1, modo:"completa"};
      guardar("perfil","prefs"); if(c){ SYNC = {codigo: c}; SYNC_GEN++; guardaSync(); } const b = document.querySelector("#bienv"); if(b) b.remove(); }, [MARCA, conSync ? nuevoCod() : null]);
    await espera(700); if(conSync){ await p.evaluate(()=>sincroniza().catch(()=>{})); await espera(500); }
    const r = await p.evaluate(()=>({d: DUENO, h: typeof CUENTA_H!=="undefined" ? CUENTA_H : null})); HA[r.d] = r.h; return r.d; }
  const aB = async (E) => { await api(E.p, "api/auth/ingresar", {usuario: E.u.b, clave: CLAVE}); await E.p.evaluate(async ()=>{ await verificaSesion(); try{ render(); }catch(e){} }); await espera(700); };
  const presA = (p, espA) => p.evaluate(d=>JSON.parse(localStorage.getItem("ma_8/" + d + "/prefs")||"{}").presupuesto, espA);
  return {
  async "PRI-R12"(nav, base){
    const cs = [], act = {};
    // control positivo (sensibilidad de la prueba): con la sesión de A CONFIRMADA, la bienvenida incompleta se abre y muestra sus datos
    await paso(cs, "control positivo · sesión de A confirmada y bienvenida incompleta: la bienvenida se abre y muestra los datos de A (la marca SÍ se detecta)", async ()=>escenario(nav, base, async E=>{
      const espA = await aConDatos(base, E, false); await abreApp(E.p, base); const f = await foto(E.p, espA);
      return {ok: f.dueno===espA && f.bienv && (f.dom || f.valores.length > 0), det: {espA, bienv: f.bienv, dom: f.dom, valores: f.valores}}; }));
    for(const falla of [500, 503, "invalida", "caida"]) await paso(cs, `C.3 · A con bienvenida INCOMPLETA y verificación de sesión con ${falla==="invalida" ? "respuesta HTML inválida" : falla==="caida" ? "servidor inaccesible" : "error " + falla}: no se abre la bienvenida ni ninguna ventana; ni el DOM, ni los campos, ni lo mostrado un instante tienen datos de A; los datos de A siguen en A`, async ()=>escenario(nav, base, async E=>{
      const espA = await aConDatos(base, E, false); E.ctl.yo = falla; await abreApp(E.p, base); await espera(1200); const f = await foto(E.p, espA);
      E.ctl.yo = null; return {ok: f.bloq && !f.bienv && !f.modal && limpioUI(f) && f.dueno===espA && f.enA===true, det: {espA, f}}; }));
    await paso(cs, "C.3 · sesión VENCIDA (la cookie ya no vale) con bienvenida incompleta: no se muestra nada de A; A lo recupera al volver a ingresar", async ()=>escenario(nav, base, async E=>{
      const espA = await aConDatos(base, E, false); await E.ctx.clearCookies(); await abreApp(E.p, base); await espera(800); const f = await foto(E.p, espA);
      await api(E.p, "api/auth/ingresar", {usuario: E.u.a, clave: CLAVE}); await abreApp(E.p, base); const a2 = await foto(E.p, espA);
      // (una bienvenida VACÍA del espacio neutro «sin sesión» puede abrirse: no tiene nada de A; lo que se exige es «limpio»)
      return {ok: limpio(f) && f.dueno!==espA && a2.dueno===espA && a2.alergias.includes(MARCA), det: {espA, f, a2: {dueno: a2.dueno, bienv: a2.bienv}}}; }));
    await paso(cs, "C.3 · cambio DIRECTO de A a B al abrir (A con bienvenida incompleta): B no ve la bienvenida de A ni nada de A", async ()=>escenario(nav, base, async E=>{
      const espA = await aConDatos(base, E, false); await E.ctx.clearCookies(); await api(E.p, "api/auth/ingresar", {usuario: E.u.b, clave: CLAVE}); await abreApp(E.p, base);
      const f = await foto(E.p, espA); return {ok: limpio(f) && f.dueno!==espA && f.cuenta===E.u.b, det: {espA, f: Object.assign({}, f, {cuenta: f.cuenta===E.u.b ? "B" : f.cuenta===E.u.a ? "A" : f.cuenta})}}; }));
    await paso(cs, "C.3 · cambio de cuenta con la BIENVENIDA de A ABIERTA (mostrando su resumen): se cierra; nada de A queda en el DOM ni en los campos; el nombre de cuenta es el de B", async ()=>escenario(nav, base, async E=>{
      const espA = await aConDatos(base, E, false); await abreApp(E.p, base); const antes = await foto(E.p, espA); await reinicia(E.p);
      await aB(E); const f = await foto(E.p, espA);
      return {ok: antes.bienv && (antes.dom || antes.valores.length > 0) && !f.bienv && limpio(f) && f.dueno!==espA && f.cuenta===E.u.b,
        det: {espA, antes: {bienv: antes.bienv, dom: antes.dom}, f: Object.assign({}, f, {cuenta: f.cuenta===E.u.b ? "B" : f.cuenta===E.u.a ? "A" : f.cuenta})}}; }));
    await paso(cs, "C.3 · cambio de cuenta con una VENTANA abierta que muestra datos de A (texto para copiar del perfil): se cierra; su botón «copiar» ya no existe y nada llega al portapapeles", async ()=>escenario(nav, base, async E=>{
      const espA = await aConDatos(base, E, false); await abreApp(E.p, base);
      // sin portapapeles disponible, compartirTexto MUESTRA el texto en una ventana (así la ventana sí tiene datos de A)
      await E.p.evaluate(()=>{ const b = document.querySelector("#bienv"); if(b) b.remove(); const cp = navigator.clipboard.writeText; navigator.clipboard.writeText = async ()=>{ throw new Error("sin permiso"); };
        compartirTexto("Mis datos", JSON.stringify({alergias: S.prefs.alergias, comuna: S.prefs.comuna})); setTimeout(()=>{ navigator.clipboard.writeText = cp; }, 200); }); await espera(400);
      const antes = await foto(E.p, espA); await reinicia(E.p); await aB(E);
      await E.p.evaluate(()=>{ const b = [...document.querySelectorAll("#modal button")].find(x=>/copiar/i.test(x.textContent)); if(b) b.click(); }); await espera(300);
      const f = await foto(E.p, espA); return {ok: antes.modal && antes.dom && !f.modal && limpio(f), det: {espA, antes: {modal: antes.modal, dom: antes.dom}, f}}; }));
    await paso(cs, "C.3 · cambio de cuenta MIENTRAS se lee un respaldo elegido en A: no se importa nada en B ni en A", async ()=>escenario(nav, base, async E=>{
      const espA = await aConDatos(base, E, false); await abreApp(E.p, base);
      const resp = await E.p.evaluate(()=>{ const b = document.querySelector("#bienv"); if(b) b.remove(); const d = {}; CLAVES.forEach(k=>d[k] = JSON.parse(JSON.stringify(S[k]))); d.prefs.presupuesto = 45555; return JSON.stringify({datos: d}); });
      await E.p.evaluate(()=>{ SUBVISTA = null; TAB = "perfil"; render(); const L = FileReader.prototype, o = L.readAsText; L.readAsText = function(...a){ const self = this; setTimeout(()=>o.apply(self, a), 1500); }; });
      await E.p.setInputFiles("#archivo-import", {name: "respaldo_a.json", mimeType: "application/json", buffer: Buffer.from(resp)});
      await reinicia(E.p); await aB(E); await espera(2200); const pregunta = await E.p.evaluate(()=>!!document.querySelector("#cf-si")); if(pregunta) await E.p.evaluate(()=>document.querySelector("#cf-si").click()); await espera(800);
      const f = await foto(E.p, espA), presB = await E.p.evaluate(()=>S.prefs.presupuesto), pA = await presA(E.p, espA);
      return {ok: limpio(f) && f.dueno!==espA && presB!==45555 && pA===41111, det: {espA, pregunta, f, presB, pA}}; }));
    await paso(cs, "C.3 · cambio de cuenta DURANTE una exportación de A (descarga en curso): no se entrega ningún archivo con datos de A después del cambio", async ()=>escenario(nav, base, async E=>{
      const espA = await aConDatos(base, E, false); await abreApp(E.p, base);
      await E.p.evaluate(()=>{ const b = document.querySelector("#bienv"); if(b) b.remove(); window.__guardado = [];
        window.claude = {use: async ()=>{ await new Promise(r=>setTimeout(r, 1500)); return {save: async ({data})=>{ window.__guardado.push(String(data)); }}; }};
        SUBVISTA = null; TAB = "perfil"; render(); document.querySelector("#exportar").click(); });
      await espera(200); await reinicia(E.p); await aB(E); await espera(2000); const f = await foto(E.p, espA);
      return {ok: limpio(f) && !f.exportado, det: {espA, f, exportados: await E.p.evaluate(()=>window.__guardado.length)}}; }));
    await paso(cs, "C.3 · control positivo · exportación SIN cambio de cuenta: el archivo de A sí se entrega con sus datos", async ()=>escenario(nav, base, async E=>{
      const espA = await aConDatos(base, E, false); await abreApp(E.p, base);
      await E.p.evaluate(()=>{ const b = document.querySelector("#bienv"); if(b) b.remove(); window.__guardado = [];
        window.claude = {use: async ()=>{ await new Promise(r=>setTimeout(r, 300)); return {save: async ({data})=>{ window.__guardado.push(String(data)); }}; }};
        SUBVISTA = null; TAB = "perfil"; render(); document.querySelector("#exportar").click(); });
      await espera(1200); const r = await E.p.evaluate(m=>window.__guardado.some(t=>t.includes(m)), MARCA); return {ok: r, det: {espA, exportadoConA: r}}; }));
    await paso(cs, "C.3 · cambio de cuenta DURANTE la creación de un código de sincronización iniciada por A: no se crea código en B, B no sube nada y A no queda con un código a medias", async ()=>escenario(nav, base, async E=>{
      const espA = await aConDatos(base, E, false); await abreApp(E.p, base);
      let suelta; const ret = new Promise(r=>{ suelta = r; }); await E.p.route(/\/api\/estado/, async route=>{ await ret; await route.fallback(); });
      await E.p.evaluate(()=>{ const b = document.querySelector("#bienv"); if(b) b.remove(); modalSync(); document.querySelector("#sy-crea").click(); });
      await espera(300); const n0 = E.red.length; await reinicia(E.p); await aB(E); suelta(); await espera(2500);
      const f = await foto(E.p, espA), syncA = await E.p.evaluate(d=>!!(JSON.parse(localStorage.getItem("ma_8/" + d + "/sync")||"{}").codigo), espA), redN = E.red.length - n0;
      await E.p.unroute(/\/api\/estado/);
      return {ok: limpio(f) && f.dueno!==espA && !f.sync && redN===0 && !syncA, det: {espA, f, redN, syncA}}; }));
    await paso(cs, "C.3 · cambio de cuenta DURANTE la conexión con un código (A escribió un código con datos): la pestaña, ahora de B, no se conecta a ese código ni recibe sus datos", async ()=>escenario(nav, base, async E=>{
      const espA = await aConDatos(base, E, true);
      const cod = await E.p.evaluate(()=>{ const c = SYNC.codigo; SYNC = {}; SYNC_GEN++; guardaSync(); window.__codQA = c; return !!c; });
      let suelta; const ret = new Promise(r=>{ suelta = r; }); await E.p.route(/\/api\/estado/, async route=>{ await ret; await route.fallback(); });
      await E.p.evaluate(()=>{ modalSync(); document.querySelector("#sy-cod").value = window.__codQA; delete window.__codQA; document.querySelector("#sy-usa").click(); });
      await espera(300); await reinicia(E.p); await aB(E); suelta(); await espera(3000);
      const f = await foto(E.p, espA); await E.p.unroute(/\/api\/estado/);
      return {ok: cod && limpio(f) && !f.sync && f.cuenta===E.u.b, det: {espA, cod, f: Object.assign({}, f, {cuenta: f.cuenta===E.u.b ? "B" : f.cuenta})}}; }));
    for(const fase of ["GET", "PUT"]) await paso(cs, `C.3 · cambio de cuenta durante una petición ${fase} de sincronización de A (retenida): se cancela, nada empieza después del cambio y el DOM de B no tiene nada de A`, async ()=>escenario(nav, base, async E=>{
      const espA = await aConDatos(base, E, true); await abreApp(E.p, base); await E.p.evaluate(()=>{ const b = document.querySelector("#bienv"); if(b) b.remove(); });
      let suelta, visto = 0; const ret = new Promise(r=>{ suelta = r; });
      await E.p.route(/\/api\/sync2?(\/|\?|$)/, async route=>{ const m = route.request().method(); if(m===fase && visto++===0) await ret; await route.fallback(); });
      await E.p.evaluate(()=>{ S.prefs.presupuesto = 44444; guardar("prefs"); window.__s = null; setTimeout(()=>{ window.__s = sincroniza().then(r=>({ok:true}), e=>({ok:false, cancelada: !!e.cancelada})); }, 300); });
      const t0 = Date.now(); while(!visto && Date.now() - t0 < 8000) await espera(100);
      await api(E.p, "api/auth/ingresar", {usuario: E.u.b, clave: CLAVE}); const tCambio = Date.now(); await reinicia(E.p);
      await E.p.evaluate(async ()=>{ await verificaSesion(); render(); }); suelta(); await espera(1500);
      const fin = await E.p.evaluate(()=>window.__s), despues = E.red.filter(x=>x.t > tCambio + 50).length, f = await foto(E.p, espA), pA = await presA(E.p, espA);
      await E.p.unroute(/\/api\/sync2?(\/|\?|$)/);
      return {ok: visto > 0 && fin && fin.ok===false && !despues && limpio(f) && f.dueno!==espA && pA===44444, det: {espA, visto, fin, despues, f, pA}}; }));
    await paso(cs, "C.3 · DOS pestañas: la 1 (A) tiene la bienvenida y una ventana con datos abiertas; la 2 entra como B: la 1 cierra todo y queda bloqueada; la 2 no tiene nada de A", async ()=>escenario(nav, base, async E=>{
      const espA = await aConDatos(base, E, false); await abreApp(E.p, base); await E.p.evaluate(()=>{ navigator.clipboard.writeText = async ()=>{ throw new Error("sin permiso"); }; compartirTexto("Mis datos", String(S.prefs.alergias)); }); await espera(300);
      const P2 = await E.ctx.newPage(); await abreApp(P2, base); await reinicia(E.p);
      await api(P2, "api/auth/ingresar", {usuario: E.u.b, clave: CLAVE}); await abreApp(P2, base); await espera(800);
      const t1 = await foto(E.p, espA), t2 = await foto(P2, espA); await P2.close();
      return {ok: t1.bloq && !t1.bienv && !t1.modal && !t1.dom && !t1.valores.length && limpio(t2) && t2.dueno!==espA, det: {espA, t1, t2}}; }));
    await paso(cs, "C.3 · respuesta ANTIGUA de autenticación (A, lenta) que llega DESPUÉS de una más nueva (B): manda la más nueva; nada de A", async ()=>escenario(nav, base, async E=>{
      const espA = await aConDatos(base, E, false); await abreApp(E.p, base); await E.p.evaluate(()=>{ const b = document.querySelector("#bienv"); if(b) b.remove(); });
      let n = 0, suelta; const ret = new Promise(r=>{ suelta = r; });
      await E.p.route(/\/api\/auth\/yo$/, async route=>{ if(n++===0){ const r = await route.fetch(); await ret; return route.fulfill({response: r}); } await route.fallback(); });
      await E.p.evaluate(()=>{ window.__v1 = verificaSesion(); }); await espera(300);
      await api(E.p, "api/auth/ingresar", {usuario: E.u.b, clave: CLAVE}); await reinicia(E.p);
      await E.p.evaluate(async ()=>{ await verificaSesion(); render(); }); suelta(); await E.p.evaluate(async ()=>{ await window.__v1; render(); }); await espera(600);
      const f = await foto(E.p, espA); await E.p.unroute(/\/api\/auth\/yo$/);
      return {ok: limpio(f) && f.dueno!==espA && f.cuenta===E.u.b, det: {espA, f: Object.assign({}, f, {cuenta: f.cuenta===E.u.b ? "B" : f.cuenta===E.u.a ? "A" : f.cuenta})}}; }));
    await paso(cs, "C.3 · CIERRE de sesión con FALLO DE RED (el aviso al servidor no llega): al abrir otra vez no se muestra nada de A; A recupera todo al ingresar", async ()=>escenario(nav, base, async E=>{
      const espA = await aConDatos(base, E, false); E.ctl.salir = "caida"; await abreApp(E.p, base);
      await E.p.evaluate(()=>{ const b = document.querySelector("#bienv"); if(b) b.remove(); TAB = "perfil"; render(); }); await espera(200); await E.p.evaluate(()=>document.querySelector("#mi-cuenta").click()); await E.p.waitForSelector("#mc-salir", {state:"attached", timeout: 3000});
      await Promise.all([E.p.waitForEvent("framenavigated", {timeout: 5000}).catch(()=>null), E.p.evaluate(()=>document.querySelector("#mc-salir").click())]); await espera(600);
      E.ctl.salir = null; await abreApp(E.p, base); const f = await foto(E.p, espA);
      await api(E.p, "api/auth/ingresar", {usuario: E.u.a, clave: CLAVE}); await abreApp(E.p, base); const a2 = await foto(E.p, espA);
      return {ok: limpio(f) && f.dueno!==espA && a2.dueno===espA && a2.alergias.includes(MARCA), det: {espA, f, a2: {dueno: a2.dueno}}}; }));
    await paso(cs, "C.3 · CIERRE de sesión con FALLO DE ALMACENAMIENTO (el navegador no deja escribir): la pestaña no muestra nada de A, el servidor cierra la sesión y al abrir otra vez no se ve nada de A", async ()=>escenario(nav, base, async E=>{
      const espA = await aConDatos(base, E, false); await abreApp(E.p, base);
      await E.p.evaluate(()=>{ const b = document.querySelector("#bienv"); if(b) b.remove(); TAB = "perfil"; render(); }); await espera(200); await E.p.evaluate(()=>document.querySelector("#mi-cuenta").click()); await E.p.waitForSelector("#mc-salir", {state:"attached", timeout: 3000});
      await E.p.route(/\/ingresar$/, r=>r.fulfill({status: 200, headers: {"content-type":"text/html"}, body: "<html><body>ingresar</body></html>"}));
      await E.p.evaluate(()=>{ Storage.prototype.setItem = function(){ const e = new Error("lleno"); e.name = "QuotaExceededError"; throw e; }; });
      await Promise.all([E.p.waitForEvent("framenavigated", {timeout: 5000}).catch(()=>null), E.p.evaluate(()=>document.querySelector("#mc-salir").click())]); await espera(600);
      const yo = await api(E.p, base + "/api/auth/yo"); await E.p.unroute(/\/ingresar$/); await abreApp(E.p, base); const f = await foto(E.p, espA);
      return {ok: yo.status===401 && limpio(f) && f.dueno!==espA, det: {espA, yo: yo.status, f}}; }));
    await paso(cs, "C.3 · recuperación LEGÍTIMA: tras un bloqueo por error 500, A vuelve con la sesión confirmada y ve sus datos y su bienvenida incompleta (control positivo)", async ()=>escenario(nav, base, async E=>{
      const espA = await aConDatos(base, E, false); E.ctl.yo = 500; await abreApp(E.p, base); const b = await foto(E.p, espA);
      E.ctl.yo = null; await E.p.evaluate(async ()=>{ await verificaSesion(); render(); if(typeof bienvenidaSiFalta==="function") bienvenidaSiFalta(); }); await espera(600); const f = await foto(E.p, espA);
      return {ok: b.bloq && !f.bloq && f.dueno===espA && f.alergias.includes(MARCA) && f.bienv && (f.dom || f.valores.length > 0), det: {espA, b: {bloq: b.bloq}, f: {bloq: f.bloq, dueno: f.dueno, bienv: f.bienv, dom: f.dom}}}; }));
    await paso(cs, "C.2 · un aviso o una ventana pedidos MIENTRAS la pestaña está bloqueada (p. ej. un aviso diferido) no se muestran", async ()=>escenario(nav, base, async E=>{
      const espA = await aConDatos(base, E, false); E.ctl.yo = 503; await abreApp(E.p, base);
      const r = await E.p.evaluate(m=>{ const ex = []; for(const f of [()=>avisa("dato " + m), ()=>confirma("¿" + m + "?", ()=>{}), ()=>compartirTexto("t", m), ()=>abreBienvenida(1, "completa"), ()=>modalSync()]){ try{ f(); }catch(e){ ex.push(String(e.message||e)); } }
        return {modal: !!document.querySelector("#modal"), bienv: !!document.querySelector("#bienv"), ex}; }, MARCA);
      const f = await foto(E.p, espA); E.ctl.yo = null;
      return {ok: f.bloq && !r.modal && !r.bienv && limpioUI(f), det: {espA, r, f}}; }));
    return {checks: cs, actual: act};
  }};
};
