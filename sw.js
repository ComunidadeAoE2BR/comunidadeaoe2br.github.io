// App offline mínimo: guarda a "casca" do site; dados sempre da rede.
const CACHE = "aoe2br-v3";
const CASCA = ["./", "index.html", "style.css", "reel.css", "app.js", "reel.js", "config.js", "builds.js", "img/selo.png", "img/icon-192.png", "fonts/Cinzel-ExtraBold.ttf", "fonts/Cinzel-SemiBold.ttf"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CASCA))); self.skipWaiting(); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.includes("/dados/")) return;
  // rede primeiro (site sempre novo); sem internet, usa a cópia
  e.respondWith(fetch(e.request).then((r) => { const c = r.clone(); caches.open(CACHE).then((k) => k.put(e.request, c)); return r; })
    .catch(() => caches.match(e.request)));
});
