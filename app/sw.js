/* Mi alimentación — funcionamiento sin internet (MASTER_SPEC §66).
 * - Siempre se pide primero a internet (datos y sesión al día); lo que llega bien se guarda en el teléfono.
 * - Sin internet se usa lo guardado: la app, el catálogo, los precios, las recetas y las fotos ya vistas.
 * - Nunca se guarda: /api/* (sincronización, cuentas), lo que no es GET, otros sitios, la página de ingreso
 *   (redirecciones) ni respuestas con error.
 * - Fotos: se muestran desde lo guardado y se actualizan por detrás (cambian poco y pesan más).
 * 7.ª ronda (R6-31): la app es un CONJUNTO (HTML + datos/incrustados.js?v=HUELLA). Se guarda completo o no se guarda:
 * - instalar: si falta cualquier archivo del conjunto, la instalación falla y sigue la versión anterior;
 * - al abrir con internet: el HTML nuevo se guarda solo DESPUÉS de guardar los módulos que pide (misma huella);
 * - sin internet: los módulos se buscan por su URL exacta (con ?v=), nunca un módulo de otra versión. Si aun así
 *   faltara, el HTML lo detecta y muestra un error recuperable sin escribir datos.
 * - un módulo se guarda solo si su contenido declara la MISMA huella que pide su URL (__DATOS_HUELLA="…"): un servidor
 *   que ignora ?v= y entrega otra versión no contamina la caché;
 * 8.ª ronda (R7-22): el HTML exige integrity="sha256-…" (SRI) de los bytes del módulo. El navegador no ejecuta un módulo que
 *   no calza, y este service worker solo lo guarda si el sha256 de los bytes recibidos es igual al que pide el HTML (no basta
 *   con que el archivo DECLARE la huella). La verificación al construir la hace scripts/integridad.mjs --verificar.
 * - se conserva la versión ANTERIOR completa (una): las pestañas que siguen abiertas con ella encuentran sus módulos, y
 *   si el conjunto nuevo quedara incompleto (p. ej. el teléfono borró parte de la caché) se abre la anterior completa.
 */
const VERSION = "ma-2027-01-01-r17";   // auditoría 13 (R24-AUD-13): rotada JUNTO con VERSION_APP del HTML y app/integridad.json (r17: R24-NEW-09)
const APP = "Mi%20alimentacion%20v1.4.html";
const BASE = ["./", "manifest.webmanifest", "iconos/icono-180.png", "iconos/icono-192.png"];

function guardable(r){ return r && r.ok && r.status === 200 && r.type === "basic" && !r.redirected; }
/* módulos que el HTML exige (src="…?v=…" con data-huella) */
function modulosDe(html){ return [...html.matchAll(/<script id="[^"]+" src="([^"]+\?v=[0-9a-f]+)" data-huella=/g)].map(m => m[1]); }
/* 8.ª ronda (R7-22): integrity="sha256-…" (SRI) que el HTML exige para el módulo u (null si no tiene) */
function sriDe(html, u){ const m = [...String(html).matchAll(/<script id="[^"]+" src="([^"]+)" data-huella="[0-9a-f]+" integrity="(sha256-[A-Za-z0-9+/=]+)"/g)].find(x => x[1] === u || new URL(x[1], self.registration.scope).href === u);
  return m ? m[2] : null; }
const b64 = buf => { let s = ""; const a = new Uint8Array(buf); for(let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000)); return btoa(s); };
/* ¿los BYTES recibidos calzan con integrity? (sha256 calculado aquí, no la huella que el archivo declara) */
function bytesCalzan(r, sri){ if(!sri) return Promise.resolve(true);
  return r.clone().arrayBuffer().then(b => crypto.subtle.digest("SHA-256", b)).then(d => "sha256-" + b64(d) === sri).catch(() => false); }
/* versión de un HTML (const VERSION_APP = "…"): un service worker solo guarda en SU caché el HTML de SU versión; uno
   más nuevo lo guarda el service worker nuevo al instalarse (así la caché de la versión anterior queda completa e intacta) */
const versionHtml = t => (String(t).match(/const VERSION_APP = "([^"]+)"/) || [])[1] || null;
function htmlDeEstaVersion(c){ return c.match(APP).then(h => h ? h.clone().text().then(versionHtml) : null); }
const huellaDeUrl = u => (String(u).match(/[?&]v=([0-9a-f]+)/) || [])[1] || null;
/* ¿el contenido del módulo es de la versión que pide su URL? (sin huella en la URL no se exige) */
function moduloCalza(u, r, sri){ const h = huellaDeUrl(u); if(!h && !sri) return Promise.resolve(true);
  return (h ? r.clone().text().then(t => t.includes('__DATOS_HUELLA="' + h + '"')).catch(() => false) : Promise.resolve(true)).then(ok => ok && bytesCalzan(r, sri)); }
/* el conjunto del HTML guardado en una caché está completo (HTML + todos sus módulos en ESA caché) */
function conjuntoCompleto(c, clave){ return c.match(clave).then(h => !h ? null : h.clone().text().then(t =>
  Promise.all(modulosDe(t).map(u => c.match(new URL(u, self.registration.scope).href).then(x => x || c.match(u)))).then(ms => ms.every(Boolean) ? h : null))); }

/* baja el HTML y sus módulos; los guarda solo si TODO llegó bien (si no, rechaza y no toca la caché) */
function guardaConjunto(cache, urlHtml, respHtml){
  return respHtml.clone().text().then(t => {
    const mods = modulosDe(t);
    /* un módulo ya guardado con la misma URL (misma huella) no se vuelve a bajar: su contenido no cambia */
    return Promise.all(mods.map(u => cache.match(u).then(ya => ya ? null : fetch(u, {credentials: "same-origin"}).then(r => { if(!guardable(r)) throw new Error("módulo " + u);
      return moduloCalza(u, r, sriDe(t, u)).then(ok => { if(!ok) throw new Error("módulo de otra versión o con bytes que no calzan " + u); return [u, r]; }); }))))
      .then(ps => ps.filter(Boolean))
      .then(ps => Promise.all(ps.map(([u, r]) => cache.put(u, r))))
      .then(() => cache.put(urlHtml, respHtml));
  });
}

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c =>
    fetch(APP, {credentials: "same-origin"}).then(r => { if(!guardable(r)) throw new Error("app"); return guardaConjunto(c, APP, r); })
      .then(() => Promise.all(BASE.map(u => fetch(u, {credentials: "same-origin"}).then(r => guardable(r) ? c.put(u, r) : null).catch(() => null))))
  ).catch(err => caches.delete(VERSION).then(() => { throw err; })).then(() => self.skipWaiting()));
});

/* se queda la versión actual y la ANTERIOR más reciente (para pestañas viejas y para recuperarse); el resto se borra */
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => { const otras = ks.filter(k => k !== VERSION && /^ma-/.test(k)).sort(), anterior = otras.filter(k => k < VERSION).pop() || null;
      return Promise.all(ks.filter(k => k !== VERSION && k !== anterior).map(k => caches.delete(k))); })
    .then(() => self.clients.claim()));
});
/* sin internet: la versión ACTUAL si su conjunto está completo; si no, la anterior completa; nunca un HTML sin sus módulos */
function htmlSinRed(clave){
  return caches.keys().then(ks => { const orden = [VERSION].concat(ks.filter(k => k !== VERSION && /^ma-/.test(k)).sort().reverse());
    return orden.reduce((p, k) => p.then(r => r || (ks.includes(k) ? caches.open(k).then(c => conjuntoCompleto(c, clave).then(h => h || conjuntoCompleto(c, APP))) : null)), Promise.resolve(null)); });
}

function deRed(req){
  return fetch(req).then(r => {
    if(guardable(r)){ const copia = r.clone(); caches.open(VERSION).then(c => c.put(req, copia)).catch(() => {}); }
    return r;
  });
}

self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if(req.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/") || url.pathname === "/ingresar") return;
  const guardado = () => caches.match(req, {ignoreSearch: true});
  if(req.mode === "navigate"){
    e.respondWith(fetch(req).then(r => {
      if(guardable(r) && /\.html$|\/$/.test(url.pathname)){
        const copia = r.clone(), texto = r.clone();
        e.waitUntil(caches.open(VERSION).then(c => Promise.all([htmlDeEstaVersion(c), texto.text().then(versionHtml)]).then(([mia, llega]) =>
          mia && llega !== mia ? null : guardaConjunto(c, /\/$/.test(url.pathname) ? "./" : APP, copia))).catch(() => {}));
      }
      return r;
    }).catch(() => htmlSinRed(/\/$/.test(url.pathname) ? "./" : APP).then(r => r || guardado()).then(r => r || caches.match(APP))));
    return;
  }
  /* módulo versionado (?v=huella, contenido fijo): lo guardado con esa URL EXACTA, o la red; nunca otra versión */
  if(/\.js$/i.test(url.pathname) && url.searchParams.has("v")){
    e.respondWith(caches.match(req).then(g => g || fetch(req).then(r => {
      /* se guarda solo si calza con su huella y es un módulo que pide el HTML de ESTA versión (el de otra lo guarda la suya) */
      if(guardable(r)){ const copia = r.clone(); caches.open(VERSION).then(c => c.match(APP).then(h => h ? h.clone().text() : "")
        .then(t => !modulosDe(t).some(u => new URL(u, self.registration.scope).href === req.url) ? null
          : moduloCalza(req.url, r, sriDe(t, req.url)).then(ok => ok ? c.put(req, copia) : null))).catch(() => {}); }
      return r; })));
    return;
  }
  if(/\.(jpg|jpeg|png|webp)$/i.test(url.pathname)){
    e.respondWith(guardado().then(g => { const red = deRed(req).catch(() => g); return g || red; }));
    return;
  }
  e.respondWith(deRed(req).catch(() => guardado().then(r => r || Response.error())));
});
