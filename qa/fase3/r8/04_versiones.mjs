// R7-05 (P0): versiones ANTIGUAS reales (6ea7441 y b8e3b22, extraídas con git) abiertas en el MISMO origen que la nueva.
import http from "node:http";
import os from "node:os";
export default h => {
  const {fs, path, RAIZ, APP, HTML, RELOJ, chk, paso, espera, apiWorker, d1Memoria, nuevoCod, execSync, crypto} = h;
  const VIEJAS = {"6ea": "6ea7441", "b8e": "b8e3b22"};
  const extrae = () => { const raiz = fs.mkdtempSync(path.join(os.tmpdir(), "ma-ver-")), dirs = {}, sha = {};
    for(const [k, c] of Object.entries(VIEJAS)){ const d = path.join(raiz, k); fs.mkdirSync(d);
      execSync(`git -C "${RAIZ}" archive ${c} app | tar -x -C "${d}"`); dirs[k] = path.join(d, "app");
      sha[k] = {commit: execSync(`git -C "${RAIZ}" rev-parse ${c}`).toString().trim(), html_sha256: crypto.createHash("sha256").update(fs.readFileSync(path.join(dirs[k], "Mi alimentacion v1.4.html"))).digest("hex")}; }
    return {raiz, dirs, sha}; };
  // un servidor: «/» = la versión que se prueba (APP), «/v-6ea/» y «/v-b8e/» = las antiguas. Mismo origen → mismo localStorage.
  const sirve = dirs => new Promise(ok=>{ const s = http.createServer((req, res)=>{ let u = decodeURIComponent(new URL(req.url, "http://x").pathname), base = APP;
      const m = u.match(/^\/v-([a-z0-9]+)(\/.*)$/); if(m && dirs[m[1]]){ base = dirs[m[1]]; u = m[2]; }
      const f = path.join(base, u); if(!f.startsWith(base) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ res.writeHead(404); return res.end(); }
      res.writeHead(200, {"content-type": /\.html$/.test(f) ? "text/html; charset=utf-8" : /\.js$/.test(f) ? "text/javascript" : /\.json$/.test(f) ? "application/json" : "application/octet-stream"}); fs.createReadStream(f).pipe(res); });
    s.listen(0, "127.0.0.1", ()=>ok(s)); });
  const ruta = async (ctx, DB, red) => { await ctx.route(/\/api\/(sync|estado)/, async route=>{ const rq = route.request(), u = new URL(rq.url());
    const vieja = /^\/v-[a-z0-9]+\//.test(u.pathname); u.pathname = u.pathname.replace(/^\/v-[a-z0-9]+/, "");
    if(red.caida) return route.abort("internetdisconnected");
    if(vieja && red.demoraVieja && rq.method()==="PUT") await new Promise(ok=>setTimeout(ok, red.demoraVieja));
    try{ const r = await apiWorker(new Request(u.href, {method: rq.method(), headers: rq.headers(), body: ["GET","HEAD"].includes(rq.method()) ? undefined : rq.postData()}), {DB});
      (red.log = red.log || []).push({vieja, metodo: rq.method(), estado: r.status}); await route.fulfill({status: r.status, headers: {"content-type":"application/json"}, body: await r.text()}); }
    catch(e){ try{ await route.fulfill({status: 500, body: JSON.stringify({error: String(e.message||e)})}); }catch(_){} } }); };
  const abreEn = async (ctx, url) => { const p = await ctx.newPage(), err = []; p.on("pageerror", e=>err.push(e.message));
    await p.clock.install({time: new Date(RELOJ)}); await p.clock.resume();
    await p.goto(url); await p.waitForFunction(()=>typeof S!=="undefined" && typeof render==="function" && typeof sincroniza==="function", null, {timeout: 30000}); await espera(500); p.__err = err; return p; };
  const sincr = p => p.evaluate(async ()=>{ try{ const r = await sincroniza(); return {ok:true, r}; }catch(e){ return {ok:false, error: String(e.message||e)}; } }).catch(e=>({ok:false, error:"pestaña: "+String(e.message||e)}));
  const pres = p => p.evaluate(()=>S.prefs.presupuesto).catch(()=>null);
  const lector = async (nav, base, DB, codigo) => { const c = await nav.newContext({serviceWorkers:"block"}); await ruta(c, DB, {});
    await c.addInitScript(()=>{ if(!localStorage.getItem("ma_prefs")) localStorage.setItem("ma_prefs", JSON.stringify({bienvenida:{hecho:true}})); });
    const p = await abreEn(c, base + HTML.slice(1)); await p.evaluate(cd=>{ SYNC = {codigo: cd, inicial: true}; if(typeof SYNC_GEN!=="undefined") SYNC_GEN++; guardaSync(); }, codigo);
    const r = await sincr(p); const v = await pres(p); await c.close(); return {pres: v, sync: r}; };
  return {
  async "VER-R8"(nav){
    const cs = [], act = {}, {raiz, dirs, sha} = extrae(); act.versiones = sha;
    const srv = await sirve(dirs), base = `http://127.0.0.1:${srv.address().port}/`;
    try{
    for(const k of Object.keys(VIEJAS)){
      const DB = d1Memoria(), red = {}, ctx = await nav.newContext({viewport:{width:390, height:844}, serviceWorkers:"block", timezoneId:"America/Santiago", locale:"es-CL"});
      await ctx.addInitScript(()=>{ if(!localStorage.getItem("ma_prefs")) localStorage.setItem("ma_prefs", JSON.stringify({bienvenida:{hecho:true}})); });
      await ruta(ctx, DB, red); const codigo = nuevoCod(), a = act[k] = {};
      await paso(cs, `R7-05 ${VIEJAS[k]} · escenario del mandato: pestaña ANTIGUA (${VIEJAS[k]}) con cambios locales → pestaña nueva guarda 45.678 → la antigua guarda 1 y sincroniza (también tras 10 min suspendida) → se recarga la nueva: el servidor, la pestaña nueva y un tercer equipo quedan en 45.678`, async ()=>{
        const O = await abreEn(ctx, base + "v-" + k + HTML);
        await O.evaluate(cd=>{ S.prefs.presupuesto = 30000; guardar("prefs"); SYNC = {codigo: cd}; if(typeof SYNC_GEN!=="undefined") SYNC_GEN++; guardaSync(); }, codigo); await espera(400);
        a.sync0 = await sincr(O); red.caida = true;
        await O.evaluate(()=>{ S.prefs.presupuesto = 33333; guardar("prefs"); }); await espera(600);   // cambio local SIN subir (sin internet)
        const N = await abreEn(ctx, base + HTML.slice(1)); a.nuevaVe = await pres(N);   // la nueva migra lo de la antigua (no se pierde el 33.333)
        red.caida = false; a.syncN0 = await sincr(N);
        await N.evaluate(()=>{ S.prefs.presupuesto = 45678; guardar("prefs"); }); await espera(500); a.syncN1 = await sincr(N); await espera(6000);   // latido de pestañas
        await O.clock.fastForward("10:00");   // pestaña antigua «suspendida» 10 minutos
        await O.evaluate(()=>{ S.prefs.presupuesto = 1; guardar("prefs"); }).catch(()=>{}); await espera(500); a.syncO = await sincr(O); await espera(500);
        a.servidor1 = await lector(nav, base, DB, codigo);
        await N.reload(); await N.waitForFunction(()=>typeof S!=="undefined" && typeof sincroniza==="function"); await espera(500); a.syncN2 = await sincr(N);
        a.nuevaTras = await pres(N); a.servidor2 = await lector(nav, base, DB, codigo);
        a.guardadoNueva = await N.evaluate(()=>typeof ALM!=="undefined" ? (ALM.get("prefs")||{}).presupuesto : JSON.parse(localStorage.getItem("ma_prefs")||"{}").presupuesto);
        a.antiguoLocal = await N.evaluate(()=>JSON.parse(localStorage.getItem("ma_prefs")||"{}").presupuesto);
        a.putsViejos = (red.log||[]).filter(x=>x.vieja && x.metodo==="PUT").map(x=>x.estado);
        a.errores = {vieja: O.__err.slice(0,3), nueva: N.__err.slice(0,3)}; await O.close(); await N.close();
        return {ok: a.nuevaVe===33333 && a.nuevaTras===45678 && a.guardadoNueva===45678 && a.servidor1.pres===45678 && a.servidor2.pres===45678, det: a}; });
      // un PUT de la versión antigua que salió ANTES de que la nueva escribiera y llega DESPUÉS
      const DB2 = d1Memoria(), red2 = {}, ctx2 = await nav.newContext({serviceWorkers:"block", timezoneId:"America/Santiago"}), cod2 = nuevoCod(), b = act[k + "_vuelo"] = {};
      await ctx2.addInitScript(()=>{ if(!localStorage.getItem("ma_prefs")) localStorage.setItem("ma_prefs", JSON.stringify({bienvenida:{hecho:true}})); });
      await ruta(ctx2, DB2, red2);
      await paso(cs, `R7-05 ${VIEJAS[k]} · una subida de la versión antigua que salió ANTES de la actualización y llega DESPUÉS de que la nueva guardó 45.678 no la pisa`, async ()=>{
        const O = await abreEn(ctx2, base + "v-" + k + HTML);
        await O.evaluate(cd=>{ S.prefs.presupuesto = 30000; guardar("prefs"); SYNC = {codigo: cd}; if(typeof SYNC_GEN!=="undefined") SYNC_GEN++; guardaSync(); }, cod2); await espera(400); await sincr(O);
        const N = await abreEn(ctx2, base + HTML.slice(1)); await sincr(N);
        await O.evaluate(()=>{ S.prefs.presupuesto = 2; guardar("prefs"); }).catch(()=>{}); await espera(400);
        red2.demoraVieja = 3000; const vuelo = O.evaluate(()=>sincroniza().then(()=>"ok", e=>String(e.message||e))).catch(e=>String(e.message||e)); await espera(800);
        await N.evaluate(()=>{ S.prefs.presupuesto = 45678; guardar("prefs"); }); await espera(400); b.syncN = await sincr(N);
        b.vuelo = await vuelo; red2.demoraVieja = 0; await espera(500);
        b.servidor = await lector(nav, base, DB2, cod2); b.puts = (red2.log||[]).map(x=>(x.vieja ? "vieja " : "nueva ") + x.metodo + " " + x.estado);
        await O.close(); await N.close(); return {ok: b.servidor.pres===45678, det: b}; });
      // OTRO teléfono que sigue con la versión antigua (allí no hay pestaña nueva que lo ponga «solo para mirar»)
      await paso(cs, `R7-05 ${VIEJAS[k]} · OTRO teléfono con la versión antigua, conectado a la misma cuenta, guarda 3 después de que la nueva guardó 45.678: el servidor lo rechaza y la cuenta sigue en 45.678`, async ()=>{
        const c3 = await nav.newContext({serviceWorkers:"block", timezoneId:"America/Santiago"}), red3 = {}; await ruta(c3, DB2, red3);
        await c3.addInitScript(()=>{ if(!localStorage.getItem("ma_prefs")) localStorage.setItem("ma_prefs", JSON.stringify({bienvenida:{hecho:true}})); });
        const O = await abreEn(c3, base + "v-" + k + HTML);
        await O.evaluate(cd=>{ SYNC = {codigo: cd, inicial: true}; if(typeof SYNC_GEN!=="undefined") SYNC_GEN++; guardaSync(); }, cod2); const s0 = await sincr(O);
        await O.evaluate(()=>{ S.prefs.presupuesto = 3; guardar("prefs"); }); await espera(400); const s1 = await sincr(O);
        const sv = await lector(nav, base, DB2, cod2), puts = (red3.log||[]).filter(x=>x.metodo==="PUT").map(x=>x.estado); await c3.close();
        b.otroTelefono = {s0, s1, servidor: sv, puts}; return {ok: sv.pres===45678 && puts.length>0, det: b.otroTelefono}; });
      await ctx.close(); await ctx2.close();
    }
    // dos pestañas de la MISMA versión (la nueva): cada una cambia una cosa distinta; ninguna pisa a la otra
    { const DB = d1Memoria(), red = {}, ctx = await nav.newContext({serviceWorkers:"block", timezoneId:"America/Santiago"}), cod = nuevoCod(), c = act.mismaVersion = {};
      await ctx.addInitScript(()=>{ if(!localStorage.getItem("ma_prefs")) localStorage.setItem("ma_prefs", JSON.stringify({bienvenida:{hecho:true}})); });
      await ruta(ctx, DB, red);
      await paso(cs, "R7-05 · dos pestañas de la MISMA versión: la 1 cambia el presupuesto (45.678) y la 2 (abierta antes, con copia vieja en memoria) agrega la alergia a kiwi → ambas cosas quedan en el teléfono, en las dos pestañas y en el servidor", async ()=>{
        const P1 = await abreEn(ctx, base + HTML.slice(1));
        await P1.evaluate(cd=>{ S.prefs.presupuesto = 30000; guardar("prefs"); if(typeof adoptaLocal==="function") adoptaLocal(duenoDeCodigo(cd)); SYNC = {codigo: cd}; SYNC_GEN++; guardaSync(); }, cod); await espera(400); await sincr(P1);
        const P2 = await abreEn(ctx, base + HTML.slice(1));
        await P1.evaluate(()=>{ S.prefs.presupuesto = 45678; guardar("prefs"); }); await espera(600);
        await P2.evaluate(()=>{ S.prefs.alergias = (S.prefs.alergias||[]).concat("kiwi"); guardar("prefs"); }); await espera(600);
        c.s2 = await sincr(P2); c.s1 = await sincr(P1); await espera(300);
        c.p1 = await P1.evaluate(()=>({pres: S.prefs.presupuesto, alergias: S.prefs.alergias})); c.p2 = await P2.evaluate(()=>({pres: S.prefs.presupuesto, alergias: S.prefs.alergias}));
        c.guardado = await P1.evaluate(()=>{ const x = typeof ALM!=="undefined" ? ALM.get("prefs") : JSON.parse(localStorage.getItem("ma_prefs")); return {pres: x.presupuesto, alergias: x.alergias}; });
        const L = await lector(nav, base, DB, cod); c.servidor = L;
        const s = await (async ()=>{ const c2 = await nav.newContext({serviceWorkers:"block"}); await ruta(c2, DB, {}); const p = await abreEn(c2, base + HTML.slice(1));
          await p.evaluate(cd=>{ SYNC = {codigo: cd, inicial: true}; SYNC_GEN++; guardaSync(); }, cod); await sincr(p); const r = await p.evaluate(()=>S.prefs.alergias); await c2.close(); return r; })();
        c.servidorAlergias = s; await P1.close(); await P2.close();
        const ok = x => x.pres===45678 && (x.alergias||[]).includes("kiwi");
        return {ok: ok(c.p1) && ok(c.p2) && ok(c.guardado) && L.pres===45678 && (s||[]).includes("kiwi"), det: c}; });
      // recuperación tras un cierre inesperado: lo guardado en el teléfono sube en la siguiente apertura
      await paso(cs, "R7-05 · cierre inesperado de la pestaña después de guardar y ANTES de sincronizar: al abrir de nuevo, el cambio (47.000) sigue en el teléfono y sube al servidor", async ()=>{
        const P = await abreEn(ctx, base + HTML.slice(1)); red.caida = true;
        await P.evaluate(()=>{ S.prefs.presupuesto = 47000; guardar("prefs"); }); await espera(600); await P.close({runBeforeUnload:false}); red.caida = false;
        const Q = await abreEn(ctx, base + HTML.slice(1)); c.trasCierre = await pres(Q); await sincr(Q); c.servidorCierre = await lector(nav, base, DB, cod); await Q.close();
        return {ok: c.trasCierre===47000 && c.servidorCierre.pres===47000, det: {local: c.trasCierre, servidor: c.servidorCierre}}; });
      await ctx.close(); }
    } finally { srv.close(); try{ fs.rmSync(raiz, {recursive:true, force:true}); }catch(e){} }
    return {checks: cs, actual: act};
  }};
};
