// Bloque C (R9-07 … R9-09): cuenta de acceso, pestañas antiguas y datos sin propietario. El servidor de cuentas es el REAL
// del proyecto (worker/acceso.js, por apiWorker) sobre una base en memoria; usuarios y contraseñas SINTÉTICOS. Mismo
// navegador (mismo contexto = mismo almacenamiento, como un teléfono compartido). Un observador anota todo texto que la
// pantalla llegó a mostrar: la marca de A no puede aparecer NUNCA mientras está B (ni siquiera un instante al abrir).
import crypto from "node:crypto";
export default h => {
  const {pestana, paso, espera, apiWorker, d1Memoria, conServidorSync, nuevoCod, HTML, AYUDA, AYUDA7} = h;
  const COD = "QA10-ACCESO-SINTETICO", H_COD = crypto.createHash("sha256").update(COD).digest("hex");
  const MARCA_A = "Kiwiqaxa";   // alergia ficticia de A: si aparece en la pantalla de B, hay fuga
  const BIEN = ()=>{ if(!localStorage.getItem("ma_prefs")) localStorage.setItem("ma_prefs", JSON.stringify({bienvenida:{hecho:true}}));
    window.__visto = ""; const mira = () => { try{ window.__visto += " " + (document.body ? document.body.innerText : ""); if(window.__visto.length > 400000) window.__visto = window.__visto.slice(-200000); }catch(e){} };
    new MutationObserver(mira).observe(document, {subtree:true, childList:true, characterData:true}); };
  const conAcceso = async (ctx, DB, reg) => ctx.route(/\/api\/(auth|admin)\//, async route=>{ const rq = route.request(), hs = await rq.allHeaders();
    const r = await apiWorker(new Request(rq.url(), {method: rq.method(), headers: hs, body: ["GET","HEAD"].includes(rq.method()) ? undefined : rq.postData()}), {DB, CODIGO_INICIAL_SHA256: H_COD});
    const headers = {"content-type":"application/json"}, sc = r.headers.get("set-cookie"); if(sc) headers["set-cookie"] = sc.replace(/; Secure/i, "");
    if(reg) reg.push(new URL(rq.url()).pathname + " " + r.status);
    await route.fulfill({status: r.status, headers, body: await r.text()}); });
  const api = (p, ruta, cuerpo) => p.evaluate(async ([ruta, cuerpo])=>{ const r = await fetch(ruta, {method: cuerpo ? "POST" : "GET", credentials:"same-origin", headers: cuerpo ? {"content-type":"application/json"} : {}, body: cuerpo ? JSON.stringify(cuerpo) : undefined});
    let j = {}; try{ j = await r.json(); }catch(e){} return {status: r.status, j}; }, [ruta, cuerpo]);
  const abreApp = async (p, base) => { await p.goto(base + HTML); await p.waitForFunction(()=>typeof S!=="undefined" && typeof render==="function" && typeof planificaSemana==="function"); await p.addScriptTag({content: AYUDA}); await p.addScriptTag({content: AYUDA7}); await espera(900); };
  const FOTO = m => ({dueno: DUENO, alergias: (S.prefs.alergias||[]).slice(), pres: S.prefs.presupuesto, pantalla: (document.body.innerText||"").includes(m), visto: (window.__visto||"").includes(m), bloq: !!document.querySelector("[data-pestana-bloqueada]")});
  const salirUI = async p => { await p.evaluate(()=>{ TAB = "perfil"; render(); }); await espera(200);
    const hay = await p.evaluate(()=>!!document.querySelector("#mi-cuenta")); if(!hay) return false;
    await p.evaluate(()=>document.querySelector("#mi-cuenta").click()); await p.waitForSelector("#mc-salir", {timeout: 3000, state:"attached"});
    await Promise.all([p.waitForEvent("framenavigated", {timeout: 5000}).catch(()=>null), p.evaluate(()=>document.querySelector("#mc-salir").click())]); await espera(500); return true; };
  return {
  async "SES-R10"(nav, base){
    const cs = [], act = {}, DB = d1Memoria(), reg = [];
    const ctx = await nav.newContext({serviceWorkers:"block", timezoneId:"America/Santiago", locale:"es-CL"}); await ctx.addInitScript(BIEN);
    await conAcceso(ctx, DB, reg); await conServidorSync(ctx, DB);
    const p = await ctx.newPage(); p.on("pageerror", e=>(act.err = act.err || []).push(e.message));
    try{
      await abreApp(p, base);
      // cuentas sintéticas (servidor real): administración inicial, después A y B
      const u = "qa10a" + Math.random().toString(36).slice(2, 6), v = "qa10b" + Math.random().toString(36).slice(2, 6);
      let adm = await api(p, "api/auth/primer-admin", {codigo: COD, usuario: "qa10admin", clave: "clave-sintetica-adm"});
      if(adm.status===409) adm = await api(p, "api/auth/ingresar", {usuario: "qa10admin", clave: "clave-sintetica-adm"});
      const cre = await api(p, "api/admin/usuarios", {usuarios: [u, v], clave: "clave-sintetica-10"});
      await api(p, "api/auth/salir", {});
      act.cuentas = {adm: adm.status, cre: cre.status};
      // A entra y anota sus datos
      act.inA = await api(p, "api/auth/ingresar", {usuario: u, clave: "clave-sintetica-10"});
      await abreApp(p, base);
      await p.evaluate(m=>{ __adulto(); S.prefs.alergias = [m]; S.prefs.presupuesto = 41111; guardar("perfil","prefs"); }, MARCA_A); await espera(700);
      act.a1 = await p.evaluate(FOTO, MARCA_A);
      await paso(cs, "R9-07 · A cierra sesión desde «Mi cuenta › Cerrar sesión» (con un cambio hecho recién, sin esperar el guardado) y B entra en el MISMO navegador: B no ve nada de A (ni un instante al abrir); A conserva sus datos y los recupera al volver a entrar", async ()=>{
        await p.evaluate(()=>{ S.prefs.presupuesto = 42222; guardar("prefs"); });   // pendiente (se guarda a los 250 ms)
        const ui = await salirUI(p);
        const inB = await api(p, "api/auth/ingresar", {usuario: v, clave: "clave-sintetica-10"});
        await abreApp(p, base); const b = await p.evaluate(FOTO, MARCA_A);
        await p.evaluate(()=>{ TAB = "perfil"; render(); }); await espera(300); const b2 = await p.evaluate(FOTO, MARCA_A);
        await api(p, "api/auth/salir", {}); const inA2 = await api(p, "api/auth/ingresar", {usuario: u, clave: "clave-sintetica-10"});
        await abreApp(p, base); const a2 = await p.evaluate(FOTO, MARCA_A);
        act.r907 = {ui, inB: inB.status, b, b2, inA2: inA2.status, a2};
        const ok = ui && inB.status===200 && !b.alergias.includes(MARCA_A) && b.pres!==41111 && b.pres!==42222 && !b.visto && !b2.visto && b.dueno!==act.a1.dueno
          && a2.alergias.includes(MARCA_A) && a2.pres===42222 && a2.dueno===act.a1.dueno;
        return {ok, det: act.r907}; });
      await paso(cs, "R9-07 · la sesión de A VENCE sin cerrar (cookie borrada) y B entra: B no hereda el espacio de A; sin sesión, la app no muestra los datos de A", async ()=>{
        await ctx.clearCookies(); await abreApp(p, base); const sin = await p.evaluate(FOTO, MARCA_A);
        await api(p, "api/auth/ingresar", {usuario: v, clave: "clave-sintetica-10"}); await abreApp(p, base); const b = await p.evaluate(FOTO, MARCA_A);
        act.r907b = {sin, b}; return {ok: !sin.alergias.includes(MARCA_A) && !sin.visto && !b.alergias.includes(MARCA_A) && !b.visto && b.dueno!==act.a1.dueno, det: act.r907b}; });
      // R9-08: dos pestañas de A; una cierra sesión mientras la otra tiene un cambio pendiente y una sincronización en curso (GET retenido)
      await ctx.clearCookies(); await api(p, "api/auth/ingresar", {usuario: u, clave: "clave-sintetica-10"}); await abreApp(p, base);
      const cA = nuevoCod();
      await p.evaluate(c=>{ SYNC = {codigo: c}; SYNC_GEN++; guardaSync(); }, cA); await espera(300); await p.evaluate(()=>sincroniza().catch(()=>{})); await espera(600);
      await paso(cs, "R9-08 · pestaña 1 de A con un cambio pendiente y una sincronización EN CURSO (su primera petición retenida); la pestaña 2 cierra sesión: la pestaña 1 deja de mostrar datos de A, su cambio queda en A, la sincronización se cancela (ningún PUT después) y no vuelve a sincronizar", async ()=>{
        const P2 = await ctx.newPage(); await abreApp(P2, base);
        const red = []; let suelta; const retiene = new Promise(r=>{ suelta = r; });
        await p.route(/\/api\/sync2?\//, async route=>{ const rq = route.request(); red.push(rq.method() + " " + Date.now()); if(red.length===1) await retiene; await route.fallback(); });   // la PRIMERA petición queda en curso
        await p.evaluate(()=>{ S.prefs.presupuesto = 43333; guardar("prefs"); SYNC.sucio = Object.assign(SYNC.sucio||{}, {prefs:1}); window.__s = sincroniza().then(r=>({ok:true, r}), e=>({ok:false, e: String(e.message||e), cancelada: !!e.cancelada})); });
        await espera(300); const dTab = await p.evaluate(()=>DUENO); const t0 = Date.now(); const ui = await salirUI(P2); await espera(400);
        const p1 = await p.evaluate(FOTO, MARCA_A); suelta(); await espera(1500);
        const fin = await p.evaluate(()=>window.__s), otra = await p.evaluate(async ()=>{ try{ return await sincroniza(); }catch(e){ return String(e.message||e); } });
        const putDespues = red.filter(x=>Number(x.split(" ")[1]) > t0).length;   // peticiones INICIADAS después del cierre de sesión
        const guardadoA = await p.evaluate(d=>JSON.parse(localStorage.getItem(ALM_PRE + d + "/prefs")||"{}").presupuesto, dTab);
        await p.unroute(/\/api\/sync2?\//); await P2.close();
        act.r908 = {ui, p1, fin, otra, putDespues, guardadoA, red: red.slice(0, 8)};
        const ok = ui && red.length >= 1 && Number(red[0].split(" ")[1]) < t0 && p1.bloq && !p1.pantalla && guardadoA===43333 && putDespues===0 && fin && fin.ok===false && fin.cancelada && otra==null;
        return {ok, det: act.r908}; });
    } finally { await ctx.close(); }
    act.reg = reg.slice(0, 30);

    /* R9-09: cuarentena de lo que escribió una versión antigua conectada a la cuenta A: solo A la ve; B sabe que existe */
    await paso(cs, "R9-09 · una versión antigua conectada a la cuenta A escribe datos personales (ma_prefs con la alergia de A); abriendo la cuenta B: B no ve su contenido ni puede copiarlo (solo que existe); abriendo A: A puede verlo y copiarlo; nada se borra", async ()=>{
      const c = await nav.newContext({serviceWorkers:"block", timezoneId:"America/Santiago", locale:"es-CL"}); await c.addInitScript(BIEN); await conServidorSync(c, DB);
      const r = {};
      try{
        const q = await c.newPage(); await abreApp(q, base);
        const cA2 = nuevoCod(), cB2 = nuevoCod();
        r.duenos = await q.evaluate(([a, b])=>({dA: duenoDeCodigo(a), dB: duenoDeCodigo(b)}), [cA2, cB2]);
        await q.evaluate(([a, m])=>{ localStorage.setItem("ma_sync", JSON.stringify({codigo: a})); localStorage.setItem("ma_prefs", JSON.stringify({presupuesto: 39999, alergias:[m], bienvenida:{hecho:true}})); }, [cA2, MARCA_A]);
        await q.evaluate(d=>{ cambiaDueno(d); }, r.duenos.dB); await abreApp(q, base);
        const mira = () => q.evaluate(m=>{ TAB = "perfil"; render(); const v = document.querySelector("[data-version-antigua]"), aj = document.querySelector("[data-version-antigua-ajena]");
          const b = document.querySelector("#ver-version-antigua"); let copia = ""; if(b){ b.click(); const ta = document.querySelector("textarea"); copia = ta ? ta.value : ""; }
          return {dueno: DUENO, aviso: !!v, ajena: aj ? aj.dataset.versionAntiguaAjena : null, boton: !!b, contenido: copia.includes(m) || (document.body.innerText||"").includes(m), guardado: (localStorage.getItem(ALM_PRE + "sin_dueno/version_antigua")||"").includes(m)}; }, MARCA_A);
        r.enB = await mira();
        await q.evaluate(d=>{ cambiaDueno(d); }, r.duenos.dA); r.enA = await mira();
      } finally { await c.close(); }
      act.r909 = r;
      const ok = r.enB.dueno===r.duenos.dB && !r.enB.boton && !r.enB.contenido && r.enB.guardado && Number(r.enB.ajena) >= 1
        && r.enA.dueno===r.duenos.dA && r.enA.boton && r.enA.contenido && r.enA.guardado;
      return {ok, det: r}; });
    return {checks: cs, actual: act};
  }};
};
