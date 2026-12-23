// 7.ª ronda (R6-31): mide ANTES (otra carpeta app/, p. ej. 6ea7441) y DESPUÉS (app/ del repositorio) con el mismo método:
// bytes del HTML y del conjunto, tiempo hasta que la app está lista (mediana de N cargas, sin caché), memoria JS usada
// (CDP Performance.getMetrics → JSHeapUsedSize) y arranque sin internet con el service worker real.
// Chromium sin interfaz en este contenedor: las cifras sirven para COMPARAR antes/después aquí, no como tiempos de un teléfono.
// Uso: node qa/fase3/medicion_r7.mjs --antes=carpeta [--n=5] [--salida=qa/fase3/medicion_r7.json]
import { createRequire } from "node:module"; import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url); const { chromium } = require("playwright");
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || "").slice(k.length + 3);
const N = Number(arg("n") || 5), SALIDA = arg("salida") || path.join(RAIZ, "qa/fase3/medicion_r7.json");
const HTMLF = "Mi alimentacion v1.4.html";
const tipos = {".html":"text/html; charset=utf-8", ".js":"text/javascript", ".json":"application/json", ".png":"image/png", ".webmanifest":"application/manifest+json"};
const sirve = dir => new Promise(ok => { const s = http.createServer((q, r) => { const p = decodeURIComponent(new URL(q.url, "http://x").pathname), f = path.join(dir, p === "/" ? HTMLF : p);
  if(!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); }
  r.writeHead(200, {"content-type": tipos[path.extname(f)] || "application/octet-stream", "cache-control": "no-store"}); fs.createReadStream(f).pipe(r); }).listen(0, "127.0.0.1", () => ok(s)); });
const med = a => { const b = a.slice().sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; };
async function mide(nombre, dir){
  const html = fs.readFileSync(path.join(dir, HTMLF), "utf8");
  const mods = [...html.matchAll(/<script id="[^"]+" src="([^"?]+)\?v=/g)].map(m => m[1]);
  const bytes = {html: Buffer.byteLength(html), modulos: Object.fromEntries(mods.map(m => [m, fs.statSync(path.join(dir, m)).size])), sw: fs.statSync(path.join(dir, "sw.js")).size};
  bytes.conjunto = bytes.html + Object.values(bytes.modulos).reduce((a, b) => a + b, 0);
  const srv = await sirve(dir), url = `http://localhost:${srv.address().port}/` + encodeURIComponent(HTMLF);
  const nav = await chromium.launch(); const tiempos = [], heap = []; let errores = [];
  for(let i = 0; i < N; i++){
    const ctx = await nav.newContext({serviceWorkers: "block", viewport: {width: 390, height: 844}});
    await ctx.addInitScript(() => { localStorage.setItem("ma_prefs", JSON.stringify({bienvenida: {hecho: true}})); });
    const p = await ctx.newPage(); p.on("pageerror", e => errores.push(e.message)); const cdp = await ctx.newCDPSession(p); await cdp.send("Performance.enable");
    const t0 = Date.now(); await p.goto(url); await p.waitForFunction(() => { try{ return typeof S !== "undefined" && typeof render === "function" && !!document.querySelector("#vista *"); }catch(e){ return false; } }, null, {timeout: 60000});
    tiempos.push(Date.now() - t0); await p.waitForTimeout(500);
    const m = (await cdp.send("Performance.getMetrics")).metrics.find(x => x.name === "JSHeapUsedSize"); heap.push(m ? m.value : null);
    await ctx.close();
  }
  // sin internet con el service worker real
  const ctx = await nav.newContext({serviceWorkers: "allow"}); await ctx.addInitScript(() => { if(!localStorage.getItem("ma_prefs")) localStorage.setItem("ma_prefs", JSON.stringify({bienvenida: {hecho: true}})); });
  let p = await ctx.newPage(); await p.goto(url); const t1 = Date.now(); let sw = false;
  while(Date.now() - t1 < 20000){ sw = await p.evaluate(() => !!navigator.serviceWorker.controller && caches.keys().then(k => k.length > 0)).catch(() => false); if(sw) break; await p.waitForTimeout(250); }
  await p.close(); await ctx.setOffline(true); p = await ctx.newPage(); const t2 = Date.now(); let offline = false, tOff = null;
  try{ await p.goto(url); await p.waitForFunction(() => { try{ return typeof S !== "undefined" && !!S.prefs && !window.__ARRANQUE_BLOQUEADO; }catch(e){ return false; } }, null, {timeout: 30000}); offline = true; tOff = Date.now() - t2; }catch(e){ offline = false; }
  await ctx.close(); await nav.close(); srv.close();
  return {nombre, carpeta: path.relative(RAIZ, dir) || dir, html_sha256: crypto.createHash("sha256").update(html).digest("hex"), bytes,
    listo_ms: {mediana: med(tiempos), todos: tiempos}, heap_js_bytes: {mediana: med(heap.filter(x => x != null)), todos: heap},
    sin_internet: {service_worker_instalado: !!sw, arranca: offline, ms: tOff}, errores: [...new Set(errores)].slice(0, 5)};
}
const antes = arg("antes") ? await mide("antes", path.resolve(arg("antes"))) : null;
const despues = await mide("despues", path.join(RAIZ, "app"));
const r = {fecha: new Date().toISOString(), cargas: N, entorno: `Chromium ${require("playwright/package.json").version ? "Playwright " + require("playwright/package.json").version : ""}, sin interfaz, contenedor Linux`, antes, despues};
if(antes) r.cambio = {html_pct: Math.round((despues.bytes.html / antes.bytes.html - 1) * 1000) / 10, conjunto_pct: Math.round((despues.bytes.conjunto / antes.bytes.conjunto - 1) * 1000) / 10,
  listo_pct: Math.round((despues.listo_ms.mediana / antes.listo_ms.mediana - 1) * 1000) / 10, heap_pct: Math.round((despues.heap_js_bytes.mediana / antes.heap_js_bytes.mediana - 1) * 1000) / 10};
fs.writeFileSync(SALIDA, JSON.stringify(r, null, 1));
console.log(JSON.stringify({antes: antes && {bytes: antes.bytes, listo: antes.listo_ms.mediana, heap: antes.heap_js_bytes.mediana, offline: antes.sin_internet}, despues: {bytes: despues.bytes, listo: despues.listo_ms.mediana, heap: despues.heap_js_bytes.mediana, offline: despues.sin_internet}, cambio: r.cambio}));
