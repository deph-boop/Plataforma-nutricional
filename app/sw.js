/* Mi alimentación — funcionamiento sin internet (MASTER_SPEC §66).
 * - Siempre se pide primero a internet (datos y sesión al día); lo que llega bien se guarda en el teléfono.
 * - Sin internet se usa lo guardado: la app, el catálogo, los precios, las recetas y las fotos ya vistas.
 * - Nunca se guarda: /api/* (sincronización, cuentas), lo que no es GET, otros sitios, la página de ingreso
 *   (redirecciones) ni respuestas con error.
 * - Fotos: se muestran desde lo guardado y se actualizan por detrás (cambian poco y pesan más).
 */
const VERSION = "ma-2026-12-14";
const APP = "Mi%20alimentacion%20v1.4.html";
const BASE = ["./", APP, "manifest.webmanifest", "iconos/icono-180.png", "iconos/icono-192.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(BASE.map(u =>
    fetch(u, {credentials: "same-origin"}).then(r => guardable(r) ? c.put(u, r) : null).catch(() => null)))));
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

function guardable(r){ return r && r.ok && r.status === 200 && r.type === "basic" && !r.redirected; }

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
    e.respondWith(deRed(req).catch(() => guardado().then(r => r || caches.match(APP))));
    return;
  }
  if(/\.(jpg|jpeg|png|webp)$/i.test(url.pathname)){
    e.respondWith(guardado().then(g => { const red = deRed(req).catch(() => g); return g || red; }));
    return;
  }
  e.respondWith(deRed(req).catch(() => guardado().then(r => r || Response.error())));
});
