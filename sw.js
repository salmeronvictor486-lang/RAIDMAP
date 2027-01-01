/* Guarda la web, los datos que se hayan visto y los planos SVG para poder abrirlos sin conexión.
   Siempre pide primero la versión nueva; la copia solo se usa si no hay red. */
const CACHE = "raidmap-11";
const BASE = ["./", "index.html", "assets/leaflet.js", "assets/leaflet.css", "assets/icon.svg", "assets/onest-latin.woff2", "assets/onest-cirilico.woff2", "assets/onest-rublo.woff2", "assets/sofia-latin.woff2", "assets/sofia-cirilico.woff2", "assets/planos/planos.json", "idiomas/en.json", "idiomas/ru.json"];
self.addEventListener("install", (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASE))); });
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  const nuestro = u.origin === location.origin || (u.hostname === "assets.tarkov.dev" && u.pathname.endsWith(".svg"));
  if (e.request.method !== "GET" || !nuestro) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    if (u.pathname.includes("/assets/fotos/") && u.pathname.endsWith(".webp")) { const r = await c.match(e.request); if (r) return r; } // no cambian
    try { const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; }
    catch (error) { const r = await c.match(e.request, { ignoreSearch: true }); if (r) return r;
      if (e.request.mode === "navigate") { const i = await c.match("./"); if (i) return i; } // sin conexión, la app abre ella misma la ruta
      throw error; }
  })());
});
