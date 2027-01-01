// Keeps the public app working with no signal. tools/build_public.py fills in VERSION and FILES.
// Only caches of ours, by prefix, are ever opened or deleted.
const PREFIX = "%CACHE_PREFIX%", CACHE = PREFIX + "%VERSION%";
const FILES = [/*FILES*/];
const SCAN = "%SCAN%";          // the posture scan's big files live in a store of their own, so a new version never fetches them twice. Empty when there's no scan in this build
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(new URL(f, self.registration.scope), { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIX) && k !== CACHE && k !== SCAN).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  if (SCAN && url.pathname.startsWith(new URL("scan/", self.registration.scope).pathname)) return e.respondWith(caches.open(SCAN).then((c) => c.match(req, { ignoreSearch: true })).then((hit) => hit || fetch(req)));
  const page = req.mode === "navigate" && !url.pathname.endsWith("/privacy.html");          // the privacy page is a page of its own. Every other address opens the app
  e.respondWith(caches.open(CACHE).then((c) => c.match(page ? new URL("./", self.registration.scope) : req, { ignoreSearch: true })).then((hit) => hit || fetch(req)));
});
