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
 */
const VERSION = "ma-2026-12-24-r7";
const APP = "Mi%20alimentacion%20v1.4.html";
const BASE = ["./", "manifest.webmanifest", "iconos/icono-180.png", "iconos/icono-192.png"];

function guardable(r){ return r && r.ok && r.status === 200 && r.type === "basic" && !r.redirected; }
/* módulos que el HTML exige (src="…?v=…" con data-huella) */
function modulosDe(html){ return [...html.matchAll(/<script id="[^"]+" src="([^"]+\?v=[0-9a-f]+)" data-huella=/g)].map(m => m[1]); }

/* baja el HTML y sus módulos; los guarda solo si TODO llegó bien (si no, rechaza y no toca la caché) */
function guardaConjunto(cache, urlHtml, respHtml){
  return respHtml.clone().text().then(t => {
    const mods = modulosDe(t);
    /* un módulo ya guardado con la misma URL (misma huella) no se vuelve a bajar: su contenido no cambia */
    return Promise.all(mods.map(u => cache.match(u).then(ya => ya ? null : fetch(u, {credentials: "same-origin"}).then(r => { if(!guardable(r)) throw new Error("módulo " + u); return [u, r]; }))))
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

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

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
        const copia = r.clone();
        e.waitUntil(caches.open(VERSION).then(c => guardaConjunto(c, /\/$/.test(url.pathname) ? "./" : APP, copia)).catch(() => {}));
      }
      return r;
    }).catch(() => guardado().then(r => r || caches.match(APP))));
    return;
  }
  /* módulo versionado (?v=huella, contenido fijo): lo guardado con esa URL EXACTA, o la red; nunca otra versión */
  if(/\.js$/i.test(url.pathname) && url.searchParams.has("v")){
    e.respondWith(caches.match(req).then(g => g || fetch(req).then(r => {
      if(guardable(r)){ const copia = r.clone(); caches.open(VERSION).then(c => c.put(req, copia)).catch(() => {}); }
      return r; })));
    return;
  }
  if(/\.(jpg|jpeg|png|webp)$/i.test(url.pathname)){
    e.respondWith(guardado().then(g => { const red = deRed(req).catch(() => g); return g || red; }));
    return;
  }
  e.respondWith(deRed(req).catch(() => guardado().then(r => r || Response.error())));
});
