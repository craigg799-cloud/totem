// Keeps the public app working with no signal. tools/build_public.py fills in VERSION and FILES.
// Only caches of ours, by prefix, are ever opened or deleted.
const PREFIX = "%CACHE_PREFIX%", CACHE = PREFIX + "%VERSION%";
const FILES = [/*FILES*/];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(new URL(f, self.registration.scope), { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  const page = req.mode === "navigate";
  e.respondWith(caches.open(CACHE).then((c) => c.match(page ? new URL("./", self.registration.scope) : req, { ignoreSearch: true })).then((hit) => hit || fetch(req)));
});
