// petal offline cache. Pages: network first, falling back to the cache. Files: cache first, refreshed in the background.
// Sampled Rhodes/grand live in the page's own "petal-samples" cache; this worker only reads them.
const SHELL = "petal-shell-v3", ASSETS = "petal-assets";
const CORE = ["./", "index.html", "app/", "guide.html", "manifest.webmanifest", "favicon.svg", "favicon-32.png", "icon-192.png",
  "fonts/spacemono-400.woff2", "fonts/spacemono-700.woff2", "fonts/shrikhand-400.woff2", "fonts/inter-var.woff2"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(SHELL).then(c => Promise.all(CORE.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("petal-shell-") && k !== SHELL).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const timeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(no, ms))]);

self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const url = new URL(r.url), same = url.origin === location.origin;
  if (r.mode === "navigate" || (same && url.pathname.endsWith(".html"))) {
    // pages: the newest when online, the cached copy when not (or when the network is slow)
    e.respondWith(timeout(fetch(r), 4000).then(res => {
      if (res.ok) { const c = res.clone(); caches.open(SHELL).then(s => s.put(r, c)); }
      return res;
    }).catch(async () => (await caches.match(r, {ignoreSearch:true})) || (new URL(r.url).pathname.includes("/app") && await caches.match("app/")) || (await caches.match("index.html")) || Response.error()));
    return;
  }
  if (same) {
    // files (drums, fonts, samples, icons): instant from cache, quietly refreshed
    e.respondWith(caches.match(r, {ignoreSearch:true}).then(hit => {
      const net = fetch(r).then(res => { if (res.ok) { const c = res.clone(); caches.open(ASSETS).then(s => s.put(r, c)); } return res; });
      if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
      return net;
    }));
    return;
  }
  // other hosts (sampled Rhodes/grand): whatever the page cached, else the network
  e.respondWith(caches.match(r).then(hit => hit || fetch(r)));
});
