// Shared start-up for the browser checks. They need Chrome and Playwright, which the app itself doesn't:
//   python3 tools/build_public.py && NODE_PATH=$(npm root -g) CHROME=/usr/bin/google-chrome node public/tests/browser/log.cjs
// Put WEBKIT=1 in front to run one in the engine iPhones use instead. webkit.cjs says what that needs.
const http = require("http"), fs = require("fs"), os = require("os"), path = require("path"), crypto = require("crypto"), WEBKIT = (exports.WEBKIT = !!process.env.WEBKIT), chromium = WEBKIT ? null : require("playwright").chromium;
const ROOT = path.join(__dirname, "../../.."), TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/manifest+json", ".webp": "image/webp", ".png": "image/png", ".woff2": "font/woff2", ".gif": "image/gif" };
// folders: { "/": "dist", "/own/": "." } serves dist at the top and the whole repo under /own/, all on one address.
// asked: a list that gets every address the page asks for.
exports.serve = (folders, asked = []) => new Promise((ready) => {
  const mounts = Object.entries(folders).sort((a, b) => b[0].length - a[0].length);
  const s = http.createServer((req, res) => {
    asked.push(req.url);
    const url = decodeURIComponent(req.url.split("?")[0]), [at, dir] = mounts.find(([m]) => url.startsWith(m)) || [], file = at && path.join(ROOT, dir, url.slice(at.length) || "index.html");
    const real = file && fs.existsSync(file) && fs.statSync(file).isDirectory() ? path.join(file, "index.html") : file;
    if (!real || !fs.existsSync(real)) { res.writeHead(404).end(); return; }
    res.writeHead(200, { "content-type": TYPES[path.extname(real)] || "application/octet-stream", "cache-control": "no-store" }); fs.createReadStream(real).pipe(res);
  }).listen(0, () => ready({ url: `http://localhost:${s.address().port}`, close: () => s.close() }));
});
const ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox", "--disable-background-networking", "--disable-component-update", "--disable-sync", "--no-first-run"];
exports.PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: "en-GB", timezoneId: "Europe/London" };
exports.launch = (more = []) => (WEBKIT ? require("./webkit.cjs").launch() : chromium.launch({ executablePath: process.env.CHROME, args: [...ARGS, ...more] }));
exports.launchKept = (dir) => { if (WEBKIT) { console.log("left out: only Chrome can be crashed on purpose"); process.exit(0); } return chromium.launchPersistentContext(dir, { executablePath: process.env.CHROME, args: ARGS, ...exports.PHONE }); };
// A copy of the built app with the posture scan in it. The scanner's files are small stand-ins, so the checks don't need Google's model: give each a size, or the real thing. Gives the folder, as serve() wants it.
exports.withScan = (files = { "engine.js": 30000, "engine.wasm": 90000, "pose.task": 60000 }) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "totem-scan-")), at = (f) => path.join(dir, f), edit = (f, from, to) => fs.writeFileSync(at(f), fs.readFileSync(at(f), "utf8").replace(from, to)); fs.cpSync(path.join(ROOT, "dist"), dir, { recursive: true }); fs.rmSync(at("scan"), { recursive: true, force: true }); fs.mkdirSync(at("scan"));
  const list = Object.entries(files).map(([name, what]) => { const data = typeof what === "number" ? crypto.randomBytes(what) : what; fs.writeFileSync(at(`scan/${name}`), data); return [name, data.length, crypto.createHash("sha256").update(data).digest("hex")]; }), pack = { v: list[0][2].slice(0, 10), engine: "made-up", model: list.at(-1)[0], files: list };
  edit("js/scan/pack.js", /PACK = [^]*;/, `PACK = ${JSON.stringify(pack)};`); edit("sw.js", /const SCAN = ".*?"/, `const SCAN = "tp-scan-${pack.v}"`); return { dir: path.relative(ROOT, dir), pack, edit, gone: () => fs.rmSync(dir, { recursive: true, force: true }) };
};
// Chrome's pretend camera, and a pretend phone that leans by so many degrees (null for no tilt sensor). Every camera stream is kept in streams, so a check can see whether it's off.
exports.CAMERA = ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"];
exports.LEAN = (lean) => { const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); globalThis.streams = []; navigator.mediaDevices.getUserMedia = async (x) => { globalThis.wanted = x; if (globalThis.refuse) throw Object.assign(new Error("no"), { name: "NotAllowedError" }); const s = await real(x); globalThis.streams.push(s); return s; }; if (lean !== null) setInterval(() => dispatchEvent(new DeviceMotionEvent("devicemotion", { accelerationIncludingGravity: { x: -9.8 * Math.sin(lean * Math.PI / 180), y: 9.8 * Math.cos(lean * Math.PI / 180), z: 0.5 } })), 40); };
// The stand-in engine, and someone who does as they're asked. how: how they stand.
const ENGINE = `export const canRun = () => true; export async function startEngine() { await new Promise((r) => setTimeout(r, 50)); return { read: (v) => globalThis.person?.(v) ?? null, stop() { globalThis.engineStopped = true; } }; }`;
exports.PERSON = (how) => { let doing = "out", at = 0; globalThis.person = (v) => {
  const ask = document.querySelector("#scan-ask")?.textContent || "", where = document.querySelector("#scan-where")?.textContent || "", t = performance.now(), B = globalThis.bodies, k = Math.min(v.videoWidth / 600, v.videoHeight / 800), left = (v.videoWidth - 600 * k) / 2;
  const want = /^Step into|^Walk back/.test(ask) ? (/^Side/.test(where) ? "side" : "front") : /face the phone/.test(ask) ? "front" : /side-on/.test(ask) ? "side" : /Step out/.test(ask) ? "out" : /squats/.test(ask) ? "squat" : ""; if (want && want !== doing) { doing = want; at = t; }
  if (doing === "out") return null; const down = Math.max(0, Math.sin(((t - at) / 1400) * 2 * Math.PI - Math.PI / 2)), f = doing === "side" ? B.leaning(B.side({ jitter: 1, head: how.head || 0 }), how.roll || 0) : doing === "squat" ? B.front({ jitter: 1, squat: down, knee: 1 - (1 - (how.knee ?? 1.05)) * down }) : B.front({ jitter: 1, shoulder: how.shoulder || 0, roll: how.roll || 0 });
  return f.points.map((p) => ({ x: left + p.x * k, y: p.y * k, seen: p.seen })); }; };
exports.withPerson = () => { const build = exports.withScan(), put = (f, text) => fs.writeFileSync(path.join(ROOT, build.dir, f), text); put("js/scan/engine.js", ENGINE); put("js/bodies.js", fs.readFileSync(path.join(ROOT, "public/tests/bodies.js"), "utf8").replace("../js/engine", "./engine")); return build; };
let failed = 0;
exports.check = (what, good, extra = "") => { console.log(`${good ? "ok  " : "FAIL"} ${what}${extra ? "  (" + extra + ")" : ""}`); if (!good) failed++; };
exports.done = () => { console.log(failed ? `${failed} failed` : "all good"); process.exit(failed ? 1 : 0); };
