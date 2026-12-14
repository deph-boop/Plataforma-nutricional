// Auditoría automática de la app (velocidad, tipografía, color, botones) en un iPhone simulado.
// Uso:  node scripts/auditoria_app.mjs [--salida carpeta] [--capturas]
// Escribe docs/AUDITORIA_APP.md (informe) y data/auditoria/ultima.json (cifras). Sin red: sirve app/ en local.
// Umbrales y fuentes: docs/ESTUDIO_EFICIENCIA_VISUAL.md (web.dev Core Web Vitals, WCAG 2.2, Apple HIG).
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
import { createRequire } from "node:module"; import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const APP = path.join(RAIZ, "app"), PAGINA = "Mi alimentacion v1.4.html";
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const SALIDA = arg("--salida"), CAPTURAS = process.argv.includes("--capturas");
const U = { lcp: [2500, 4000], cls: [0.1, 0.25], inp: [200, 500], contraste: 4.5, contrasteGrande: 3, tactilApple: 44, tactilWcag: 24, letraMin: 11, letraCuerpo: 16 };

const TIPOS = { ".html": "text/html; charset=utf-8", ".json": "application/json", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml", ".js": "text/javascript", ".webmanifest": "application/manifest+json" };
const servidor = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
  const f = path.join(APP, p);
  if (!f.startsWith(APP) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end("no"); }
  res.writeHead(200, { "content-type": TIPOS[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
});
await new Promise(r => servidor.listen(0, r));
const URL_APP = `http://localhost:${servidor.address().port}/${encodeURIComponent(PAGINA)}`;

/* Todo lo que se mide dentro de la página. Corre en el navegador. */
function midePantalla(U) {
  const rgba = s => { const m = String(s).match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const mezcla = (arriba, abajo) => ({ r: arriba.r * arriba.a + abajo.r * (1 - arriba.a), g: arriba.g * arriba.a + abajo.g * (1 - arriba.a), b: arriba.b * arriba.a + abajo.b * (1 - arriba.a), a: 1 });
  const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const contraste = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const hex = c => "#" + [c.r, c.g, c.b].map(v => Math.round(v).toString(16).padStart(2, "0")).join("");
  const visible = el => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none" && +s.opacity > 0.05 && !el.closest("[hidden],[aria-hidden=true]"); };
  const fondoDe = el => {           // fondo efectivo: compone los fondos de los antepasados; null si hay una imagen detrás
    const capas = [];
    for (let e = el; e; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.backgroundImage && s.backgroundImage !== "none" && !/gradient/.test(s.backgroundImage)) return null;
      if (e.tagName === "IMG" || e.tagName === "PICTURE") return null;
      const c = rgba(s.backgroundColor); if (c && c.a > 0) { capas.push(c); if (c.a >= 0.999) break; }
    }
    let base = { r: 255, g: 255, b: 255, a: 1 }; const bodyBg = rgba(getComputedStyle(document.body).backgroundColor); if (bodyBg && bodyBg.a > 0) base = bodyBg;
    for (let i = capas.length - 1; i >= 0; i--) base = mezcla(capas[i], base);
    return base;
  };
  const tieneImagenDebajo = el => { for (let e = el; e; e = e.parentElement) { const p = e.parentElement; if (p && [...p.children].some(h => h !== e && (h.tagName === "IMG" || h.querySelector?.("img")) && h.getBoundingClientRect().height > 40)) { const s = getComputedStyle(e); if (s.position === "absolute") return true; } } return false; };

  const tamanos = {}, pesos = {}, familias = {}, colores = new Set(), fallas = {}, alturas = [];
  let textos = 0, chicos16 = 0, chicos12 = 0, bajoMin = 0, malContraste = 0, sobreImagen = 0;
  for (const el of document.querySelectorAll("body *")) {
    if (!visible(el) || /^(SCRIPT|STYLE|SVG|PATH|NOSCRIPT)$/i.test(el.tagName)) continue;
    const s = getComputedStyle(el);
    [s.backgroundColor, s.borderTopColor].forEach(c => { const x = rgba(c); if (x && x.a > 0.05 && (c !== s.borderTopColor || parseFloat(s.borderTopWidth) > 0)) colores.add(hex(x)); });
    const propio = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 1);
    if (!propio) continue;
    textos++;
    const t = parseFloat(s.fontSize), w = +s.fontWeight || 400;
    tamanos[Math.round(t)] = (tamanos[Math.round(t)] || 0) + 1; pesos[w] = (pesos[w] || 0) + 1;
    const fam = s.fontFamily.split(",")[0].replace(/["']/g, "").trim(); familias[fam] = (familias[fam] || 0) + 1;
    if (t < U.letraCuerpo) chicos16++; if (t < 12) chicos12++; if (t < U.letraMin) bajoMin++;
    if (s.lineHeight !== "normal") alturas.push(parseFloat(s.lineHeight) / t);
    const tx = rgba(s.color); if (!tx) continue; colores.add(hex(tx));
    const bg = fondoDe(el);
    if (!bg || tieneImagenDebajo(el)) { sobreImagen++; continue; }
    const c = contraste(tx.a < 1 ? mezcla(tx, bg) : tx, bg), grande = t >= 24 || (t >= 18.66 && w >= 700);
    if (c < (grande ? U.contrasteGrande : U.contraste)) {
      malContraste++;
      const k = hex(tx) + " sobre " + hex(bg);
      const f = fallas[k] || (fallas[k] = { par: k, contraste: Math.round(c * 100) / 100, veces: 0, ejemplo: "" });
      f.veces++; if (!f.ejemplo) f.ejemplo = el.textContent.trim().replace(/\s+/g, " ").slice(0, 40);
    }
  }
  const tactiles = [...document.querySelectorAll("button,a[href],input:not([type=hidden]),select,textarea,[role=button],summary")].filter(visible);
  let bajo44 = 0, bajo24 = 0; const chicos = {};
  for (const el of tactiles) {
    if (el.tagName === "A" && el.closest("p,li") && !el.closest("nav")) continue;          // enlaces dentro de un texto: excepción WCAG
    let r = el.getBoundingClientRect();
    if (el.tagName === "INPUT" && /checkbox|radio/.test(el.type) && el.closest("label")) r = el.closest("label").getBoundingClientRect();
    const m = Math.min(r.width, r.height);
    if (m < U.tactilApple) { bajo44++; const k = (el.textContent.trim() || el.getAttribute("aria-label") || el.type || el.tagName).replace(/\s+/g, " ").slice(0, 28); chicos[k] = Math.round(m); }
    if (m < U.tactilWcag) bajo24++;
  }
  const entradasChicas = [...document.querySelectorAll("input:not([type=checkbox]):not([type=radio]):not([type=hidden]),select,textarea")].filter(visible).filter(e => parseFloat(getComputedStyle(e).fontSize) < 16).length;
  const imgs = [...document.images].filter(visible);
  const altMed = alturas.length ? alturas.sort((a, b) => a - b)[Math.floor(alturas.length / 2)] : null;
  return {
    nodos: document.getElementsByTagName("*").length, alto: document.documentElement.scrollHeight,
    textos, chicos16, chicos12, bajoMin, malContraste, sobreImagen, alturaLineaMediana: altMed && Math.round(altMed * 100) / 100,
    tamanos, pesos, familias, colores: colores.size,
    fallas: Object.values(fallas).sort((a, b) => b.veces - a.veces).slice(0, 8),
    tactiles: tactiles.length, bajo44, bajo24, ejemplosChicos: Object.entries(chicos).slice(0, 8),
    entradasChicas, imagenes: imgs.length, imgsLazy: imgs.filter(i => i.loading === "lazy").length,
    imgsSinMedida: imgs.filter(i => !i.getAttribute("width") && !i.style.aspectRatio && getComputedStyle(i).aspectRatio === "auto").length
  };
}

async function abre(contexto) {
  const p = await contexto.newPage(); const errores = [];
  p.on("pageerror", e => errores.push(e.message));
  await p.addInitScript(() => {
    window.__lcp = 0; window.__cls = 0;
    new PerformanceObserver(l => l.getEntries().forEach(e => window.__lcp = e.startTime)).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver(l => l.getEntries().forEach(e => { if (!e.hadRecentInput) window.__cls += e.value; })).observe({ type: "layout-shift", buffered: true });
  });
  const cdp = await contexto.newCDPSession(p);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });          // teléfono de gama media
  const t0 = Date.now();
  await p.goto(URL_APP, { waitUntil: "load" });
  const cargaMs = Date.now() - t0;
  await p.waitForTimeout(1500);
  const carga = await p.evaluate(() => {
    const n = performance.getEntriesByType("navigation")[0];
    const rec = performance.getEntriesByType("resource");
    return { dcl: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd), lcp: Math.round(window.__lcp), cls: Math.round(window.__cls * 1000) / 1000,
      htmlKB: Math.round((n.transferSize || n.encodedBodySize || n.decodedBodySize) / 1024), recursos: rec.length,
      recursosKB: Math.round(rec.reduce((s, r) => s + (r.transferSize || r.encodedBodySize || 0), 0) / 1024),
      heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null };
  });
  carga.cargaMs = cargaMs;
  await p.evaluate(() => { try { cierraBienvenida(); } catch (e) {} try { cierraModal(); } catch (e) {} });
  await p.waitForTimeout(300);
  return { p, carga, errores };
}

const pestanas = async p => p.evaluate(() => [...document.querySelectorAll("#tabs button")].map(b => b.textContent.trim().replace(/^[^\p{L}]+/u, "")));
async function vaA(p, nombre) {
  return p.evaluate(async n => {
    const b = [...document.querySelectorAll("#tabs button")].find(x => x.textContent.trim().endsWith(n));
    const t = performance.now(); b.click();
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    return Math.round(performance.now() - t);
  }, nombre);
}

const navegador = await chromium.launch();
const resultado = { fecha: new Date().toISOString().slice(0, 10), umbrales: U, claro: {}, oscuro: {} };
for (const tema of ["claro", "oscuro"]) {
  const ctx = await navegador.newContext({ ...devices["iPhone 13"], colorScheme: tema === "claro" ? "light" : "dark", deviceScaleFactor: 1 });
  const { p, carga, errores } = await abre(ctx);
  if (tema === "claro") resultado.carga = carga;
  const tabs = await pestanas(p);
  for (const t of tabs) {
    const ms = await vaA(p, t); await p.waitForTimeout(t === "Recetas" ? 2500 : 900);
    const m = await p.evaluate(midePantalla, U); m.cambioMs = ms;
    resultado[tema][t] = m;
    if (CAPTURAS && SALIDA) { fs.mkdirSync(SALIDA, { recursive: true }); await p.screenshot({ path: path.join(SALIDA, `${tema}_${t.replace(/\W+/g, "_")}.png`) }); }
  }
  // ficha de una receta del recetario con foto (foto grande, macros, ingredientes, preparación)
  const tf = await p.evaluate(async () => {
    const r = RECETARIO && RECETARIO.recetas.find(x => x.img); if (!r) return null;
    const t = performance.now(); abreFichaRecetario(r.id);
    await new Promise(res => requestAnimationFrame(() => requestAnimationFrame(res)));
    return Math.round(performance.now() - t);
  });
  if (tf != null) {
    await p.waitForTimeout(900);
    const m = await p.evaluate(midePantalla, U); m.cambioMs = tf; resultado[tema]["Ficha de receta"] = m;
    if (CAPTURAS && SALIDA) await p.screenshot({ path: path.join(SALIDA, `${tema}_ficha.png`) });
  }
  resultado[tema].errores = errores;
  await ctx.close();
}
await navegador.close(); servidor.close();

/* Hoja de estilos: lo que se revisa leyendo el CSS. */
const html = fs.readFileSync(path.join(APP, PAGINA), "utf8");
const css = (html.match(/<style[^>]*>([\s\S]*?)<\/style>/g) || []).join("\n");
resultado.css = {
  variablesColor: (css.match(/:root\{[^}]*\}/) || [""])[0].match(/--[\w-]+:/g)?.length || 0,
  modoOscuro: /prefers-color-scheme:\s*dark/.test(css), menosMovimiento: /prefers-reduced-motion:\s*reduce/.test(css),
  masContraste: /prefers-contrast/.test(css), numerosTabulares: (css.match(/tabular-nums/g) || []).length,
  coloresFijos: new Set((css.replace(/:root[^{]*\{[^}]*\}/g, "").match(/#[0-9a-f]{3,8}\b/gi) || []).map(c => c.toLowerCase())).size,
  tamanosLetraCss: new Set((css.match(/font-size:\s*[^;}]+/g) || []).map(x => x.replace(/\s+/g, ""))).size,
  manifest: /<link[^>]+rel=["']manifest/.test(html), htmlMB: Math.round(fs.statSync(path.join(APP, PAGINA)).size / 1048576 * 10) / 10
};

/* Informe */
const sem = (v, [b, m], menor = true) => v == null ? "⚪" : (menor ? (v <= b ? "🟢" : v <= m ? "🟡" : "🔴") : (v >= b ? "🟢" : v >= m ? "🟡" : "🔴"));
const c = resultado.carga, cl = resultado.claro, os = resultado.oscuro, tabs = Object.keys(cl).filter(k => k !== "errores");
const fila = (t, m, mo) => `| ${t} | ${m.cambioMs} ms ${sem(m.cambioMs, [U.inp[0], U.inp[1]])} | ${m.nodos} | ${m.textos} | ${m.chicos16} (${m.bajoMin} < 11 px) | ${m.malContraste} ${m.malContraste ? "🔴" : "🟢"} | ${mo.malContraste} ${mo.malContraste ? "🔴" : "🟢"} | ${m.bajo44} / ${m.tactiles} (${m.bajo24} < 24) | ${m.entradasChicas} | ${m.colores} |`;
const todasFallas = {}; for (const [tema, r] of [["claro", cl], ["oscuro", os]]) for (const t of tabs) for (const f of r[t].fallas) { const k = tema + " · " + f.par; const x = todasFallas[k] || (todasFallas[k] = { ...f, tema, veces: 0, donde: new Set() }); x.veces += f.veces; x.donde.add(t); }
const tam = {}; tabs.forEach(t => Object.entries(cl[t].tamanos).forEach(([k, v]) => tam[k] = (tam[k] || 0) + v));
const chicosTodos = {}; tabs.forEach(t => cl[t].ejemplosChicos.forEach(([k, v]) => chicosTodos[k] = v));
const md = `# Auditoría automática de la app (${resultado.fecha})

Generado por \`node scripts/auditoria_app.mjs\` (iPhone 13 simulado, CPU 4× más lenta, sin datos del usuario).
No editar a mano: se reescribe en cada corrida. Umbrales y fuentes: docs/ESTUDIO_EFICIENCIA_VISUAL.md.

## 1. Velocidad de carga
| Medida | Valor | Meta | |
|---|---|---|---|
| Tamaño de la página (HTML con datos) | ${resultado.css.htmlMB} MB | lo menor posible | ${resultado.css.htmlMB <= 1 ? "🟢" : resultado.css.htmlMB <= 3 ? "🟡" : "🔴"} |
| Lista para usar (DOMContentLoaded) | ${c.dcl} ms | — | |
| Pintura principal (LCP) | ${c.lcp} ms | ≤ 2.500 ms | ${sem(c.lcp, U.lcp)} |
| Saltos de diseño (CLS) | ${c.cls} | ≤ 0,1 | ${sem(c.cls, U.cls)} |
| Memoria JavaScript | ${c.heapMB ?? "—"} MB | — | |
| Archivos extra cargados | ${c.recursos} (${c.recursosKB} KB) | — | |

## 2. Por pantalla (tema claro; contraste también en oscuro)
| Pantalla | Cambio de pestaña | Elementos | Textos | Letra < 16 px | Contraste malo (claro) | Contraste malo (oscuro) | Botones < 44 px | Campos < 16 px (zoom iPhone) | Colores distintos |
|---|---|---|---|---|---|---|---|---|---|
${tabs.map(t => fila(t, cl[t], os[t])).join("\n")}

## 3. Tipografía
- Familias: ${Object.entries(tabs.reduce((a, t) => { Object.entries(cl[t].familias).forEach(([k, v]) => a[k] = (a[k] || 0) + v); return a; }, {})).map(([k, v]) => `${k} (${v})`).join(", ")}.
- Tamaños en pantalla (px → cantidad de textos): ${Object.entries(tam).sort((a, b) => a[0] - b[0]).map(([k, v]) => `${k}: ${v}`).join(" · ")}.
- Tamaños distintos escritos en el CSS: ${resultado.css.tamanosLetraCss} (escala ordenada: 6–8).
- Altura de línea mediana: ${tabs.map(t => `${t} ${cl[t].alturaLineaMediana ?? "—"}`).join(" · ")} (cuerpo de texto: 1,4–1,5).
- Números tabulares (precios alineados): ${resultado.css.numerosTabulares} regla(s) en el CSS.

## 4. Color
- Variables de color en :root: ${resultado.css.variablesColor} · colores escritos fijos fuera de :root: ${resultado.css.coloresFijos}.
- Modo oscuro: ${resultado.css.modoOscuro ? "sí" : "no"} · menos movimiento: ${resultado.css.menosMovimiento ? "sí" : "no"} · más contraste (prefers-contrast): ${resultado.css.masContraste ? "sí" : "no"}.
- Pares de color con contraste insuficiente (texto sobre fondo; meta 4,5:1, o 3:1 en letra grande):

| Tema | Texto sobre fondo | Contraste | Veces | Dónde | Ejemplo |
|---|---|---|---|---|---|
${Object.values(todasFallas).sort((a, b) => b.veces - a.veces).slice(0, 15).map(f => `| ${f.tema} | ${f.par} | ${String(f.contraste).replace(".", ",")}:1 | ${f.veces} | ${[...f.donde].join(", ")} | ${f.ejemplo.replace(/\|/g, "/")} |`).join("\n") || "| — | ninguno | | | | |"}

## 5. Botones y zonas táctiles (meta Apple 44 × 44)
Ejemplos bajo 44 px (lado menor): ${Object.entries(chicosTodos).slice(0, 12).map(([k, v]) => `"${k}" ${v} px`).join(" · ") || "ninguno"}.

## 6. Instalable y errores
- Manifest (instalar en el inicio del teléfono): ${resultado.css.manifest ? "sí" : "no"}.
- Errores de JavaScript: ${[...cl.errores, ...os.errores].length ? [...new Set([...cl.errores, ...os.errores])].join(" · ") : "ninguno"}.
`;
fs.mkdirSync(path.join(RAIZ, "data/auditoria"), { recursive: true });
fs.writeFileSync(path.join(RAIZ, "data/auditoria/ultima.json"), JSON.stringify(resultado, null, 1));
fs.writeFileSync(path.join(RAIZ, "docs/AUDITORIA_APP.md"), md);
console.log(JSON.stringify({ lcp: c.lcp, cls: c.cls, htmlMB: resultado.css.htmlMB,
  contrasteMalo: tabs.reduce((s, t) => s + cl[t].malContraste + os[t].malContraste, 0),
  botones44: tabs.reduce((s, t) => s + cl[t].bajo44, 0), letraBajo11: tabs.reduce((s, t) => s + cl[t].bajoMin, 0),
  errores: cl.errores.length + os.errores.length }));
