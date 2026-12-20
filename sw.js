// App offline mínimo: guarda a "casca" do site; dados sempre da rede.
const CACHE = "aoe2br-v39";
const CASCA = ["./", "index.html", "aldeoes.html", "pro.css", "app.js", "reel.js", "busca.js", "busca-indice.json", "config.js", "builds.js", "calc/dados.js", "calc/calc.js", "batalha.html", "batalha/dados.js", "batalha/motor.js", "batalha/batalha.js", "jogador.html", "jogador.js", "civ.html", "unidade.html", "civs.html", "unidades.html", "wiki.js", "fandom/disponivel.json", "fandom/alias.json", "calc/img/r/food.webp", "calc/img/r/wood.webp", "calc/img/r/gold.webp", "calc/img/r/stone.webp", "img/jogo/icone-aoe2.png", "img/logo-aoe2.webp", "img/icon-192.png"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CASCA))); self.skipWaiting(); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.includes("/dados/")) return;
  // rede primeiro (site sempre novo); sem internet, usa a cópia
  e.respondWith(fetch(e.request).then((r) => { const c = r.clone(); caches.open(CACHE).then((k) => k.put(e.request, c)); return r; })
    .catch(() => caches.match(e.request)));
});
