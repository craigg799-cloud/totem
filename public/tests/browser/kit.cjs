// Shared start-up for the browser checks. They need Chrome and Playwright, which the app itself doesn't:
//   python3 tools/build_public.py && NODE_PATH=$(npm root -g) CHROME=/usr/bin/google-chrome node public/tests/browser/log.cjs
const http = require("http"), fs = require("fs"), path = require("path"), { chromium } = require("playwright");
const ROOT = path.join(__dirname, "../../.."), TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/manifest+json", ".webp": "image/webp", ".png": "image/png", ".woff2": "font/woff2", ".gif": "image/gif" };
// folders: { "/": "dist", "/own/": "." } serves dist at the top and the whole repo under /own/, all on one address.
exports.serve = (folders) => new Promise((ready) => {
  const mounts = Object.entries(folders).sort((a, b) => b[0].length - a[0].length);
  const s = http.createServer((req, res) => {
    const url = decodeURIComponent(req.url.split("?")[0]), [at, dir] = mounts.find(([m]) => url.startsWith(m)) || [], file = at && path.join(ROOT, dir, url.slice(at.length) || "index.html");
    const real = file && fs.existsSync(file) && fs.statSync(file).isDirectory() ? path.join(file, "index.html") : file;
    if (!real || !fs.existsSync(real)) { res.writeHead(404).end(); return; }
    res.writeHead(200, { "content-type": TYPES[path.extname(real)] || "application/octet-stream", "cache-control": "no-store" }); fs.createReadStream(real).pipe(res);
  }).listen(0, () => ready({ url: `http://localhost:${s.address().port}`, close: () => s.close() }));
});
const ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox", "--disable-background-networking", "--disable-component-update", "--disable-sync", "--no-first-run"];
exports.PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: "en-GB", timezoneId: "Europe/London" };
exports.launch = () => chromium.launch({ executablePath: process.env.CHROME, args: ARGS });
exports.launchKept = (dir) => chromium.launchPersistentContext(dir, { executablePath: process.env.CHROME, args: ARGS, ...exports.PHONE });
let failed = 0;
exports.check = (what, good, extra = "") => { console.log(`${good ? "ok  " : "FAIL"} ${what}${extra ? "  (" + extra + ")" : ""}`); if (!good) failed++; };
exports.done = () => { console.log(failed ? `${failed} failed` : "all good"); process.exit(failed ? 1 : 0); };
