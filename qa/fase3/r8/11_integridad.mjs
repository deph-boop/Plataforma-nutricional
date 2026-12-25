// R7-22: integridad del conjunto HTML + módulo de datos + service worker, por COMPORTAMIENTO (no por la cadena declarada).
// Servidor propio que entrega versiones armadas aquí; se mide si la app arranca, si escribe datos y qué guarda el
// service worker. Al construir: scripts/integridad.mjs --verificar sobre la carpeta real y sobre copias alteradas.
import http from "node:http";
import os from "node:os";
import {execFileSync} from "node:child_process";
export default h => {
  const {fs, path, crypto, RAIZ, APP, chk, espera} = h;
  return {
  async "INT-R8"(nav){
    const cs = [], act = {};
    const HTMLF = "Mi alimentacion v1.4.html", leeA = f => fs.readFileSync(path.join(APP, f));
    const html0 = leeA(HTMLF).toString("utf8"), sw0 = leeA("sw.js").toString("utf8");
    const mod = html0.match(/<script id="datos-app" src="([^"?]+)\?v=([0-9a-f]+)" data-huella="([0-9a-f]+)"[^>]*><\/script>/);
    if(!mod){ cs.push(chk("la versión probada no tiene módulo de datos separado", null, "NO_APLICA")); return {checks: cs, actual: act}; }
    const MODR = mod[1], h0 = mod[2], mod0 = leeA(MODR).toString("utf8"), tieneSri = / integrity="sha256-/.test(mod[0]);
    const sri = b => "sha256-" + crypto.createHash("sha256").update(b).digest("base64");
    // una versión COHERENTE k (HTML, sw y módulo con su huella y, si el HTML la usa, su integrity calculada aquí)
    const arma = k => { const hv = k===1 ? h0 : ("c".repeat(h0.length - 1) + k);
      const m = Buffer.from(mod0.split(`__DATOS_HUELLA="${h0}"`).join(`__DATOS_HUELLA="${hv}"`) + `;window.__MARCA_DATOS="v${k}";`);
      const etq = `<script id="datos-app" src="${MODR}?v=${hv}" data-huella="${hv}"${tieneSri ? ` integrity="${sri(m)}"` : ""}></script>`;
      const ht = html0.replace(mod[0], etq).replace(/const VERSION_APP = "[^"]+"/, `const VERSION_APP = "2099-0${k}-01"`);
      const f = {["/" + HTMLF]: Buffer.from(ht), "/": Buffer.from(ht), ["/" + MODR]: m, "/sw.js": Buffer.from(sw0.replace(/const VERSION = "[^"]+"/, `const VERSION = "ma-prueba-${k}"`))};
      ["manifest.webmanifest", "iconos/icono-180.png", "iconos/icono-192.png"].forEach(x=>{ try{ f["/" + x] = leeA(x); }catch(e){} }); return f; };
    const V = {1: arma(1), 2: arma(2)}, E = {v: 1, sobre: {}, corta: new Set(), falta: new Set()};
    const tipos = {".html":"text/html; charset=utf-8", ".js":"text/javascript", ".png":"image/png", ".webmanifest":"application/manifest+json"};
    const srv = await new Promise(ok=>{ const s = http.createServer((req, res)=>{ const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
        if(E.falta.has(p)){ res.writeHead(404); return res.end(); }
        const b = E.sobre[p] || V[E.v][p]; if(!b){ res.writeHead(404); return res.end(); }
        res.writeHead(200, {"content-type": tipos[path.extname(p)] || "text/html; charset=utf-8", "cache-control":"no-store", "content-length": b.length});
        if(E.corta.has(p)){ res.write(b.subarray(0, Math.floor(b.length/3))); setTimeout(()=>req.socket.destroy(), 50); return; }
        res.end(b); }); s.listen(0, "127.0.0.1", ()=>ok(s)); });
    const URLA = `http://localhost:${srv.address().port}/` + encodeURIComponent(HTMLF), MOD = "/" + MODR;
    const estado = p => p.evaluate(()=>{ const lee = f => { try{ return f(); }catch(e){ return undefined; } };
      return {bloqueado: window.__ARRANQUE_BLOQUEADO || null, app: !!lee(()=>typeof S!=="undefined" && typeof render==="function" && S.prefs), marca: window.__MARCA_DATOS || null,
        aviso: !!document.querySelector("[data-arranque-bloqueado]"), recetas: lee(()=>Object.keys(window.__DATOS || {}).length) ?? null}; }).catch(e=>({error: String(e).slice(0,160)}));
    const lsMa = p => p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith("ma_") && k!=="ma_pestanas").sort().map(k=>[k, localStorage.getItem(k)])).catch(()=>null);
    const INIT = () => { if(!Object.keys(localStorage).some(k=>/prefs$/.test(k))) localStorage.setItem("ma_prefs", JSON.stringify({bienvenida:{hecho:true}})); };

    // ── en el navegador, sin service worker: ¿arranca una combinación incoherente? ──
    const ctx = await nav.newContext({viewport:{width:390, height:844}, serviceWorkers:"block"}); await ctx.addInitScript(INIT);
    const p0 = await ctx.newPage(); await p0.goto(URLA); await espera(600);
    await p0.evaluate(()=>{ S.prefs.presupuesto = 43210; guardar("prefs"); }); await espera(500); const ls0 = await lsMa(p0); act.base = await estado(p0);
    cs.push(chk("control · la versión coherente arranca completa (con sus datos incluidos)", act.base.app && !act.base.bloqueado && act.base.recetas > 0, act.base));
    const m1 = V[1][MOD].toString("utf8");
    const MAL = [
      ["módulo de OTRA versión (huella distinta)", Buffer.from(m1.split(`__DATOS_HUELLA="${h0}"`).join(`__DATOS_HUELLA="${"d".repeat(h0.length)}"`))],
      ["módulo MODIFICADO que CONSERVA la huella declarada (una receta alterada)", Buffer.from(m1.replace(/"nombre":"([^"]+)"/, (_, n)=>`"nombre":"${n} ALTERADA"`))],
      ["archivo INCOMPLETO (corte a la mitad del texto, respuesta completa)", Buffer.from(m1.slice(0, Math.floor(m1.length/2)))],
      ["archivo FALTANTE (404)", null],
      ["HTML actualizado con el módulo ANTIGUO (HTML v2 + módulo v1)", "v2+m1"],
      ["módulo actualizado con el HTML ANTIGUO (HTML v1 + módulo v2)", "v1+m2"],
    ];
    for(const [n, b] of MAL){
      // cada caso parte de los MISMOS datos (si un caso anterior escribió, no contamina al siguiente)
      await p0.evaluate(ls=>{ Object.keys(localStorage).filter(k=>k.startsWith("ma_") && k!=="ma_pestanas").forEach(k=>localStorage.removeItem(k)); ls.forEach(([k, v])=>localStorage.setItem(k, v)); }, ls0);
      E.sobre = {}; E.falta.clear(); E.v = 1;
      if(b===null) E.falta.add(MOD); else if(b==="v2+m1"){ E.v = 2; E.sobre[MOD] = V[1][MOD]; } else if(b==="v1+m2"){ E.sobre[MOD] = V[2][MOD]; } else E.sobre[MOD] = b;
      const p = await ctx.newPage(); const err = []; p.on("pageerror", e=>err.push(e.message)); await p.goto(URLA).catch(()=>{}); await espera(700);
      const e = await estado(p); await p.evaluate(()=>{ try{ S.prefs.presupuesto = 1; guardar("prefs"); }catch(e){} }).catch(()=>{}); await espera(300);
      const ls = await lsMa(p); await p.close(); (act.mal = act.mal || {})[n] = {estado: e, lsIgual: JSON.stringify(ls)===JSON.stringify(ls0)};
      cs.push(chk(`R7-22 · ${n}: la app NO arranca (aviso recuperable) y no escribe datos`, !e.app && e.aviso && JSON.stringify(ls)===JSON.stringify(ls0), act.mal[n]));
    }
    E.sobre = {}; E.falta.clear(); E.v = 1; await ctx.close();

    // ── con service worker: escritura en caché cortada y actualización descargada a medias ──
    const ctx2 = await nav.newContext({viewport:{width:390, height:844}, serviceWorkers:"allow"}); await ctx2.addInitScript(INIT);
    const P = await ctx2.newPage(); await P.goto(URLA); const esperaCache = async (n, ms = 15000) => { const t0 = Date.now(); while(Date.now() - t0 < ms){ const k = await P.evaluate(()=>caches.keys()).catch(()=>[]); const c = await P.evaluate(()=>!!navigator.serviceWorker.controller).catch(()=>false); if(k.includes(n) && c) return true; await espera(250); } return false; };
    const okV1 = await esperaCache("ma-prueba-1"); await P.reload(); await espera(700); await P.evaluate(()=>{ S.prefs.presupuesto = 43210; guardar("prefs"); }); await espera(500);
    const lsV1 = await lsMa(P);
    // 7) la respuesta del módulo nuevo se CORTA mientras el service worker lo baja para guardarlo
    E.v = 2; E.corta.add(MOD); await P.evaluate(()=>navigator.serviceWorker.getRegistration().then(r=>r && r.update()).catch(()=>{})).catch(()=>{}); await espera(3000);
    const k7 = await P.evaluate(()=>caches.keys()).catch(()=>null); E.corta.clear();
    await ctx2.setOffline(true); await P.reload().catch(()=>{}); await espera(1000); const e7 = await estado(P); const ls7 = await lsMa(P); await ctx2.setOffline(false);
    act.c7 = {okV1, caches: k7, estado: e7, lsIgual: JSON.stringify(ls7)===JSON.stringify(lsV1)};
    cs.push(chk("R7-22 · la descarga del módulo nuevo se CORTA durante la escritura en caché: no queda guardada una v2 incompleta, y sin internet abre la v1 completa con tus datos", okV1 && !(k7||[]).includes("ma-prueba-2") && e7.app && e7.marca==="v1" && act.c7.lsIgual, act.c7));
    // 8) actualización descargada «completa» pero con bytes que no calzan (el módulo cambió y declara la huella correcta)
    E.v = 2; E.sobre[MOD] = Buffer.from(V[2][MOD].toString("utf8").replace(/"nombre":"([^"]+)"/, (_, n)=>`"nombre":"${n} X"`));
    await P.evaluate(()=>navigator.serviceWorker.getRegistration().then(r=>r && r.update()).catch(()=>{})).catch(()=>{}); await espera(3000);
    const k8 = await P.evaluate(()=>caches.keys()).catch(()=>null); const m8 = await P.evaluate(async u=>{ for(const k of await caches.keys()){ const c = await caches.open(k); if(await c.match(u)) return k; } return null; }, `${MOD}?v=${"c".repeat(h0.length - 1)}2`).catch(()=>null);
    E.sobre = {}; await ctx2.setOffline(true); await P.reload().catch(()=>{}); await espera(1000); const e8 = await estado(P); const ls8 = await lsMa(P); await ctx2.setOffline(false);
    act.c8 = {caches: k8, moduloGuardadoEn: m8, estado: e8, lsIgual: JSON.stringify(ls8)===JSON.stringify(lsV1)};
    cs.push(chk("R7-22 · actualización con un módulo de bytes alterados que DECLARA la huella correcta: el service worker no lo guarda (sha256 de los bytes ≠ integrity) y sin internet abre la v1 completa", !m8 && e8.app && e8.marca==="v1" && act.c8.lsIgual, act.c8));
    await ctx2.close(); srv.close();

    // ── al construir ──
    const ver = dir => { try{ execFileSync(process.execPath, [path.join(RAIZ, "scripts/integridad.mjs"), "--verificar", "--html=" + path.join(dir, HTMLF)], {stdio:"pipe"}); return true; }catch(e){ return false; } };
    if(fs.existsSync(path.join(RAIZ, "scripts/integridad.mjs"))){
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "int-r8-")); fs.mkdirSync(path.join(tmp, "datos"));
      for(const f of [HTMLF, "sw.js", MODR, "integridad.json"]) if(fs.existsSync(path.join(APP, f))) fs.copyFileSync(path.join(APP, f), path.join(tmp, f));
      const okReal = ver(APP), okCopia = ver(tmp);
      fs.writeFileSync(path.join(tmp, MODR), mod0.replace(/"nombre":"([^"]+)"/, (_, n)=>`"nombre":"${n} ALTERADA"`)); const okMal = ver(tmp);
      fs.writeFileSync(path.join(tmp, MODR), mod0.slice(0, mod0.length - 2000)); const okCorto = ver(tmp);
      fs.rmSync(tmp, {recursive:true, force:true}); act.build = {okReal, okCopia, okMal, okCorto};
      cs.push(chk("R7-22 · al construir: scripts/integridad.mjs --verificar aprueba los archivos reales y RECHAZA un módulo alterado con la misma huella y uno cortado", okReal && okCopia && !okMal && !okCorto, act.build));
    } else cs.push(chk("R7-22 · al construir: verificador de integridad", null, "AUSENTE: scripts/integridad.mjs no existe en esta versión"));
    return {checks: cs, actual: act};
  }};
};
