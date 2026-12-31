// AUDITORÍA 11 · BLOQUE C (R22-AUD-12): versión de la app y service worker con el commit anterior REAL contra el candidato.
// Lo esperado está escrito a mano, ANTES de ejecutar, desde la regla del propietario y el texto del auditor (no desde el código):
//  · la versión anterior es el código REAL de aafe390 (sacado con git archive), no una copia sintética; la nueva es esta carpeta.
//  · con la versión anterior abierta se publica la nueva: una pestaña nueva arranca la nueva; la anterior pasa a «solo para mirar»
//    y no escribe; los datos de la cuenta (presupuesto, registros, marcas de fallo del formato anterior) siguen en la nueva.
//  · sin internet abre la nueva completa con los datos; un módulo de datos que falta o viene alterado no arranca a medias, muestra
//    el aviso recuperable y no escribe nada; al volver el módulo, arranca bien.
//  · volver atrás (se publica otra vez aafe390): la anterior lee lo que dejó la nueva por el lado seguro (la marca de fallo sigue) y
//    al volver a la nueva no se pierde nada.
//  · REPRODUCCIÓN (se espera el defecto): código nuevo con la MISMA marca de versión que la base no se distingue (la pestaña antigua
//    sigue escribiendo); por eso la marca se rota.
// Servidor PROPIO aislado (http en 127.0.0.1, puerto al azar), sin /api (sin sincronización), service workers permitidos solo en
// estos contextos. NO es el sitio publicado ni Cloudflare. Datos SINTÉTICOS.
import http from "node:http";
import os from "node:os";
// auditoría 12 (R23-AUD-12): la misma prueba se repite con OTRA versión anterior real (6b12c20, en 46_auditoria12g.mjs). Para no
// copiarla, el cuerpo queda en una fábrica con la versión anterior, el nombre del grupo, el hallazgo y una función que existe
// SOLO en el código nuevo (para la reproducción SWR.6). Con los valores de abajo es EXACTAMENTE la prueba de la auditoría 11.
export const fabricaSWR = ({ANT, GRUPO, HALLAZGO, SOLO_NUEVA}) => h => {
  const {chk, espera, fs, path, execSync, RAIZ, APP} = h;
  const HTMLF = "Mi alimentacion v1.4.html";
  return {
  async [GRUPO](nav){
    const cs = [], act = {};
    // auditoría 12 (R23-NEW-12): una corrida de SWR-R23 se quedó colgada hasta el tope de 600 s sin decir dónde (las otras 5 pasaron).
    // Solo se ANOTA en la salida de errores cada verificación y cada espera del service worker, con la hora, para que un cuelgue
    // futuro diga en qué paso fue. No cambia ninguna condición ni lo esperado.
    const _push = cs.push.bind(cs); cs.push = x => { try{ console.error("[" + GRUPO + "]", new Date().toISOString().slice(11, 19), String(x.nombre).split(" ")[0], x.ok ? "ok" : "FALLA"); }catch(e){} return _push(x); };
    const traza = t => { try{ console.error("[" + GRUPO + "]", new Date().toISOString().slice(11, 19), t); }catch(e){} };
    // ── las dos versiones, leídas UNA vez a memoria (un cambio en disco durante la prueba no la contamina) ──
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "swr22-"));
    execSync(`git archive ${ANT} app | tar -x -C "${tmp}"`, {cwd: RAIZ});
    const carga = dir => { const f = {}; const anda = (d, rel) => { for(const e of fs.readdirSync(d, {withFileTypes: true})){ const r = rel + "/" + e.name;
        if(e.isDirectory()) anda(path.join(d, e.name), r); else f[r] = fs.readFileSync(path.join(d, e.name)); } }; anda(dir, ""); f["/"] = f["/" + HTMLF]; return f; };
    const V = {1: carga(path.join(tmp, "app")), 2: carga(APP)};
    const marca = f => ({app: (f["/" + HTMLF].toString("utf8").match(/const VERSION_APP = "([^"]+)"/) || [])[1] || null, sw: (f["/sw.js"].toString("utf8").match(/const VERSION = "([^"]+)"/) || [])[1] || null});
    // versión 3 (solo para la reproducción): el código del candidato con la marca de la BASE
    V[3] = Object.assign({}, V[2]); const m1 = marca(V[1]);
    V[3]["/" + HTMLF] = Buffer.from(V[2]["/" + HTMLF].toString("utf8").replace(/const VERSION_APP = "[^"]+"/, `const VERSION_APP = "${m1.app}"`)); V[3]["/"] = V[3]["/" + HTMLF];
    V[3]["/sw.js"] = Buffer.from(V[2]["/sw.js"].toString("utf8").replace(/const VERSION = "[^"]+"/, `const VERSION = "${m1.sw}"`));
    const M = {1: m1, 2: marca(V[2]), 3: marca(V[3])};
    const MOD = (V[2]["/" + HTMLF].toString("utf8").match(/<script id="datos-app" src="([^"?]+)\?v=/) || [])[1] || null;
    const S0 = {v: 1, falta: new Set(), altera: new Set(), pedidos: []};
    const tipos = {".html":"text/html; charset=utf-8", ".js":"text/javascript", ".json":"application/json", ".png":"image/png", ".jpg":"image/jpeg", ".webp":"image/webp", ".webmanifest":"application/manifest+json"};
    const srv = await new Promise(ok=>{ const s = http.createServer((req, res)=>{ const p = decodeURIComponent(new URL(req.url, "http://x").pathname); S0.pedidos.push(p);
        if(p.startsWith("/api/")){ res.writeHead(404); return res.end(); }
        let b = V[S0.v][p]; if(!b || S0.falta.has(p)){ res.writeHead(404); return res.end(); }
        if(S0.altera.has(p)) b = Buffer.concat([b, Buffer.from("\n/* alterado QA22 */\n")]);
        res.writeHead(200, {"content-type": tipos[path.extname(p)] || (p==="/" ? "text/html; charset=utf-8" : "application/octet-stream"), "cache-control":"no-store"}); res.end(b); });
      s.listen(0, "127.0.0.1", ()=>ok(s)); });
    const URLA = `http://localhost:${srv.address().port}/` + encodeURIComponent(HTMLF);
    // SOLO_LECTURA vale null o la marca de la versión más nueva que se vio (texto), no true/false
    const estado = p => p.evaluate(()=>{ const lee = f => { try{ return f(); }catch(e){ return undefined; } };
      return {bloqueado: window.__ARRANQUE_BLOQUEADO || null, app: !!lee(()=>typeof S!=="undefined" && typeof render==="function" && S.prefs), version: lee(()=>VERSION_APP) ?? null,
        soloLectura: lee(()=>SOLO_LECTURA) ?? null, aviso: !!document.querySelector("[data-arranque-bloqueado]"), controla: !!(navigator.serviceWorker && navigator.serviceWorker.controller),
        pres: lee(()=>S.prefs.presupuesto) ?? null, reg: lee(()=>(S.registro||[]).filter(r=>r.id==="qa22-sw-reg").length) ?? null,
        fallo: lee(()=>estadoSeccion("recetas")) ?? null}; }).catch(e=>({error: String(e).slice(0,160)}));
    const cachesDe = p => p.evaluate(()=>caches.keys()).catch(()=>null);
    const esperaSW = async (p, nombre, ms = 20000) => { traza("espera service worker " + nombre); const t0 = Date.now(); while(Date.now() - t0 < ms){ const k = await cachesDe(p) || []; const c = await p.evaluate(()=>!!navigator.serviceWorker.controller).catch(()=>false);
        if(k.includes(nombre) && c) return true; await espera(250); } return false; };
    const abreP = async ctx => { const p = await ctx.newPage(); const err = []; p.on("pageerror", e=>err.push(e.message)); await p.goto(URLA, {waitUntil: "domcontentloaded", timeout: 30000}).catch(e=>err.push("goto: " + e.message)); await espera(800); p.__err = err; return p; };
    // recarga sin esperar «load» (imágenes externas que el entorno no deja bajar pueden demorarlo); un error queda anotado, no corta la prueba
    act.recargas = []; const recargaP = async (p, nombre) => { await p.reload({waitUntil: "domcontentloaded", timeout: 30000}).catch(e=>act.recargas.push(nombre + ": " + String(e.message).slice(0, 80))); await espera(800); };
    const lsMa = p => p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith("ma_") && k!=="ma_pestanas").sort().map(k=>[k, localStorage.getItem(k)])).catch(()=>null);
    const nuevoCtx = async () => { const c = await nav.newContext({viewport:{width:390, height:844}, serviceWorkers:"allow", timezoneId:"America/Santiago", locale:"es-CL"});
      await c.addInitScript(()=>{ try{ if(!localStorage.getItem("ma_prefs")) localStorage.setItem("ma_prefs", JSON.stringify({bienvenida:{hecho:true}})); }catch(e){} }); return c; };
    const datosCuenta = ls => (ls||[]).filter(([k])=>/(^|\/)(prefs|registro)$/.test(k)).map(([k, v])=>{ try{ const x = JSON.parse(v); return [k, k.endsWith("prefs") ? x.presupuesto : (x||[]).filter(r=>r.id==="qa22-sw-reg").length]; }catch(e){ return [k, null]; } });
    try{
      cs.push(chk("SWR.0 (" + HALLAZGO + ") las marcas de versión del candidato son DISTINTAS y mayores que las de " + ANT + " (app y service worker), y el HTML cambió",
        !!(M[1].app && M[2].app && M[2].app > M[1].app && M[2].sw > M[1].sw && M[1].sw!==M[2].sw && !V[1]["/" + HTMLF].equals(V[2]["/" + HTMLF])), {M, mod: MOD}));
      // ── 1) se instala la versión anterior REAL y se usan datos ──
      const ctx = await nuevoCtx(); let A = await abreP(ctx); const okA = await esperaSW(A, M[1].sw); await recargaP(A, "A1");
      await A.evaluate(()=>{ S.prefs.presupuesto = 45678; S.registro = (S.registro||[]).concat({id:"qa22-sw-reg", fecha:hoyISO(), franja:"Almuerzo", nombre:"Registro QA22 SW", nut:{kcal:111}}); guardar("prefs","registro"); marcaFallo("recetas"); return true; });
      await espera(700); act.a1 = {sw: okA, estado: await estado(A), caches: await cachesDe(A)}; const ls1 = await lsMa(A);
      cs.push(chk("SWR.1 se instala " + ANT + " (service worker " + M[1].sw + ") y arranca completa; datos sintéticos: presupuesto 45.678, un registro y un fallo de «recetas» en el formato anterior",
        okA && act.a1.estado.app && act.a1.estado.version===M[1].app && act.a1.estado.pres===45678 && act.a1.estado.fallo==="fallo", act.a1));
      // ── 2) se publica el candidato con la anterior ABIERTA ──
      traza("2) paso");
      S0.v = 2; const B = await abreP(ctx); const okB = await esperaSW(B, M[2].sw, 25000); await recargaP(B, "B2"); await espera(6000);   // latido de pestañas: 5 s
      act.b2 = {sw: okB, A: await estado(A), B: await estado(B), caches: await cachesDe(B)};
      const antesA = await A.evaluate(()=>localStorage.getItem(claveLocal("prefs"))).catch(()=>null);
      await A.evaluate(()=>{ S.prefs.presupuesto = 1; guardar("prefs"); }).catch(()=>{}); await espera(700);
      act.b2.escribeA = (await A.evaluate(()=>localStorage.getItem(claveLocal("prefs"))).catch(()=>null))!==antesA;
      act.b2.registros = await B.evaluate(()=>{ const p = claveFallo() + "/"; return Object.keys(localStorage).filter(k=>k.indexOf(p)===0).length; }).catch(()=>null);
      cs.push(chk("SWR.2 con " + ANT + " abierta se publica el candidato: la pestaña nueva arranca " + M[2].app + " completa con los datos (45.678, el registro y el fallo de «recetas» pasado a su registro); la anterior queda «solo para mirar» y NO escribe",
        okB && act.b2.B.app && !act.b2.B.bloqueado && act.b2.B.version===M[2].app && act.b2.B.pres===45678 && act.b2.B.reg===1 && act.b2.B.fallo==="fallo" && act.b2.registros >= 1
          && !!act.b2.A.soloLectura && act.b2.A.soloLectura===M[2].app && !act.b2.B.soloLectura && act.b2.escribeA===false && (act.b2.caches||[]).includes(M[1].sw), act.b2));
      await A.close(); A = null;
      // ── 3) recarga y sin internet ──
      traza("3) paso");
      await recargaP(B, "B3"); act.r3 = await estado(B);
      await ctx.setOffline(true); const O = await abreP(ctx); await espera(900); act.o3 = {estado: await estado(O), err: O.__err.slice(0, 2)}; await O.close(); await ctx.setOffline(false);
      cs.push(chk("SWR.3 recargar y abrir SIN internet: arranca " + M[2].app + " completa con los mismos datos y el fallo de «recetas» sigue",
        [act.r3, act.o3.estado].every(e=>e.app && !e.bloqueado && e.version===M[2].app && e.pres===45678 && e.reg===1 && e.fallo==="fallo"), act));
      // ── 4) módulo de datos que falta o viene alterado (se quita de la caché para que lo pida a la red) ──
      traza("4) paso");
      const lsAntes = await lsMa(B); await B.close();
      const borraMod = async p => p.evaluate(()=>caches.keys().then(ks=>Promise.all(ks.map(k=>caches.open(k).then(c=>c.keys().then(rs=>Promise.all(rs.filter(r=>/incrustados\.js/.test(r.url)).map(r=>c.delete(r))))))))).catch(()=>{});
      const res4 = {};
      for(const [modo, set] of [["alterado", S0.altera], ["falta", S0.falta]]){
        const P = await abreP(ctx); await borraMod(P); await P.close(); set.add("/" + MOD);
        const Q = await abreP(ctx); await espera(1200); res4[modo] = {estado: await estado(Q), err: Q.__err.slice(0, 2)}; await Q.close(); set.clear(); }
      const R = await abreP(ctx); await espera(1200); res4.vuelve = await estado(R); const lsDesp = await lsMa(R);
      res4.lsIgual = JSON.stringify(datosCuenta(lsAntes))===JSON.stringify(datosCuenta(lsDesp)); act.m4 = res4;
      cs.push(chk("SWR.4 el módulo de datos llega ALTERADO (no calza integrity) o FALTA (404): la app no arranca a medias (aviso recuperable) y no cambia los datos; con el módulo de vuelta arranca " + M[2].app + " con los datos",
        !!MOD && ["alterado", "falta"].every(k=>res4[k].estado.aviso && !res4[k].estado.app) && res4.vuelve.app && res4.vuelve.version===M[2].app && res4.vuelve.pres===45678 && res4.lsIgual, res4));
      await R.close();
      // ── 5) volver atrás y otra vez adelante ──
      traza("5) paso");
      S0.v = 1; const W = await abreP(ctx); const okW = await esperaSW(W, M[1].sw, 25000); await recargaP(W, "W5"); await espera(400); act.v5 = {sw: okW, atras: await estado(W)}; await W.close();
      S0.v = 2; const F = await abreP(ctx); await esperaSW(F, M[2].sw, 25000); await recargaP(F, "F5"); await espera(400); act.v5.adelante = await estado(F); await F.close();
      cs.push(chk("SWR.5 volver atrás (se publica otra vez " + ANT + "): arranca " + M[1].app + " con los datos y el fallo de «recetas» SIGUE (lee el espejo por el lado seguro); otra vez el candidato: arranca " + M[2].app + " y no se perdió nada",
        act.v5.atras.app && act.v5.atras.version===M[1].app && act.v5.atras.pres===45678 && act.v5.atras.fallo==="fallo"
          && act.v5.adelante.app && act.v5.adelante.version===M[2].app && act.v5.adelante.pres===45678 && act.v5.adelante.reg===1 && act.v5.adelante.fallo==="fallo", act.v5));
      await ctx.close();
      // ── 6) REPRODUCCIÓN: código nuevo con la marca de la base ──
      traza("6) paso");
      S0.v = 1; const c6 = await nuevoCtx(); const A6 = await abreP(c6); await esperaSW(A6, M[1].sw); await recargaP(A6, "A6");
      await A6.evaluate(()=>{ S.prefs.presupuesto = 45678; guardar("prefs"); }); S0.v = 3; const B6 = await abreP(c6); await recargaP(B6, "B6"); await espera(6000);
      const a6 = await estado(A6), b6 = await estado(B6), nuevoB = await B6.evaluate(f=>typeof window[f]==="function", SOLO_NUEVA).catch(()=>null), viejoA = await A6.evaluate(f=>typeof window[f]==="function", SOLO_NUEVA).catch(()=>null);
      act.rep6 = {A: a6, B: b6, nuevoB, viejoA}; await c6.close();
      cs.push(chk("SWR.6 (REPRODUCCIÓN del defecto sin rotar, se espera que aparezca) código del candidato servido con la MISMA marca que " + ANT + ": la pestaña nueva corre código nuevo y la antigua NO pasa a «solo para mirar» (ninguna de las dos puede saber que la otra es distinta)",
        nuevoB===true && viejoA===false && !a6.soloLectura && !b6.soloLectura, act.rep6));
    } finally { srv.close(); try{ fs.rmSync(tmp, {recursive: true, force: true}); }catch(e){} }
    return {checks: cs, actual: act};
  }};
};
export default fabricaSWR({ANT: "aafe390", GRUPO: "SWR-R22", HALLAZGO: "R22-AUD-12", SOLO_NUEVA: "leeRegistrosFallo"});
