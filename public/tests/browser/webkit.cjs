// Runs the browser checks in WebKit, the engine iPhones use, so most Safari trouble shows up without an iPhone. On Ubuntu or Debian:
//   sudo apt install webkit2gtk-driver xvfb
//   python3 tools/build_public.py && WEBKIT=1 node public/tests/browser/start.cjs
// It isn't Playwright. It's just enough of the same commands, sent through WebKit's own WebDriver. Each page sits behind a small proxy, which adds a probe to it: errors come back, and a check's start-up scripts run first.
// What it can't do: windows narrower than about 450 px, a real camera (it draws one), a tilt sensor, or crashing the browser on purpose. A real phone still has the last word.
const http = require("http"), fs = require("fs"), { spawn } = require("child_process"), { globSync } = fs, rest = (ms) => new Promise((r) => setTimeout(r, ms));
const MINI = process.env.MINIBROWSER || globSync?.("/usr/lib/*/webkit2gtk-4.1/MiniBrowser")[0] || "/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser", agent = new http.Agent({ keepAlive: false }), running = new Set(), end = (d) => { running.delete(d); try { process.kill(-d.pid, "SIGKILL"); } catch { /* gone already */ } };
process.on("exit", () => { for (const d of running) end(d); }); const begin = (cmd, args, env = {}) => { const d = spawn(cmd, args, { env: { ...process.env, ...env }, stdio: "ignore", detached: true }); running.add(d); d.on("error", () => { console.error(`${cmd} isn't here. Try: sudo apt install webkit2gtk-driver xvfb`); process.exit(1); }); return d; };
let port = 5000 + (process.pid % 20000), screen = process.env.DISPLAY || "";

// One WebDriver command. Every answer is { value }, and a value with an error in it is a failure.
const ask = (at, method, path, body) => new Promise((ok, no) => {
  const data = body ? JSON.stringify(body) : "", r = http.request({ host: "127.0.0.1", port: at, method, path, agent, headers: { "content-type": "application/json", "content-length": Buffer.byteLength(data) } }, (res) => { let t = ""; res.on("data", (d) => (t += d)); res.on("end", () => { let v; try { v = JSON.parse(t).value; } catch { return no(new Error(`the driver said ${t.slice(0, 200)}`)); } v?.error ? no(new Error(`${v.error}: ${v.message}`)) : ok(v); }); });
  r.on("error", no); r.end(data);
});
async function driver() {
  if (!screen) { screen = `:${90 + (process.pid % 100)}`; begin("Xvfb", [screen, "-screen", "0", "1400x1400x24", "-nolisten", "tcp"]); await rest(600); }
  const d = begin("WebKitWebDriver", [`--port=${++port}`], { DISPLAY: screen, LIBGL_ALWAYS_SOFTWARE: "1", NO_AT_BRIDGE: "1" }); d.port = port; for (let i = 0; i < 80; i++) { try { await ask(d.port, "GET", "/status"); return d; } catch { await rest(100); } } throw new Error("WebKitWebDriver didn't start");
}

// ---------- what goes into every page, before its own code ----------
const FIND = String.raw`globalThis.__find = (q) => { const [s, n] = q.replace(/ >> nth=/, " @@").split(" @@"), m = s.match(/^(.*?)(?::has-text\(["']([^"']*)["']\)|text=(.*))$/), has = (e, t) => e.textContent.trim().toLowerCase().includes(t.toLowerCase()); const l = !m ? [...document.querySelectorAll(s)] : m[3] !== undefined ? [...document.querySelectorAll("*")].filter((e) => has(e, m[3]) && ![...e.children].some((c) => has(c, m[3]))) : [...document.querySelectorAll(m[1] || "*")].filter((e) => has(e, m[2])); return n ? l.slice(+n) : l; };`;
const PROBE = `${FIND}
globalThis.__rest = ((set) => (ms) => new Promise((r) => set(r, ms)))(setTimeout.bind(globalThis));
{ const tell = (kind, text) => navigator.sendBeacon("/__said", JSON.stringify({ kind, text: String(text).slice(0, 400) })); addEventListener("error", (e) => (e.message ? tell("pageerror", e.message) : tell("console", "Failed to load " + (e.target?.src || e.target?.href))), true); addEventListener("unhandledrejection", (e) => tell("pageerror", e.reason?.message || e.reason)); addEventListener("securitypolicyviolation", (e) => tell("console", "blocked by the page's rules: " + e.violatedDirective + " " + e.blockedURI)); const out = console.error; console.error = (...a) => { tell("console", a.join(" ")); out(...a); }; }
if (globalThis.MediaDevices) MediaDevices.prototype.getUserMedia = async () => { const cv = Object.assign(document.createElement("canvas"), { width: 640, height: 480 }), g = cv.getContext("2d"); let n = 0; const draw = setInterval(() => { g.fillStyle = "#7a9"; g.fillRect(0, 0, 640, 480); g.fillStyle = "#fff"; g.fillRect((n += 7) % 600, 200, 40, 40); }, 40), s = cv.captureStream(25); for (const t of s.getTracks()) { const stop = t.stop.bind(t); t.stop = () => { clearInterval(draw); stop(); }; } return s; };
if (navigator.clipboard) { const write = navigator.clipboard.writeText.bind(navigator.clipboard); let last = ""; navigator.clipboard.writeText = (t) => write(t).then(() => { last = t; }); navigator.clipboard.readText = async () => last; }
globalThis.DeviceMotionEvent ||= class DeviceMotionEvent extends Event { constructor(t, o) { super(t, o); for (const k in o || {}) Object.defineProperty(this, k, { value: o[k] }); } };
`;
// A clock the checks can wind on. It ticks by itself, and run() jumps ahead and does everything that was due on the way, a minute at a time, because the driver's own time limit runs on the page's clock. Frames are ten a second, or five minutes would take five minutes.
const CLOCK = (from) => {
  const every = setInterval.bind(globalThis), real = performance.now.bind(performance), RealDate = Date, due = new Map(), C = (globalThis.__clock = { now: from, fixed: null }); let id = 1, busy = false;
  const time = () => C.fixed ?? Math.floor(C.now), add = (fn, ms, again, args) => { due.set(id, { fn, at: C.now + Math.max(again ? 1 : 0, +ms || 0), again, args }); return id++; }; globalThis.Date = class extends RealDate { constructor(...a) { if (a.length) super(...a); else super(time()); } static now() { return time(); } }; performance.now = () => C.now - from;
  globalThis.setTimeout = (fn, ms, ...a) => add(fn, ms, 0, a); globalThis.setInterval = (fn, ms, ...a) => add(fn, ms, Math.max(1, +ms || 1), a); globalThis.clearTimeout = globalThis.clearInterval = globalThis.cancelAnimationFrame = (n) => void due.delete(n); globalThis.requestAnimationFrame = (fn) => add(() => fn(performance.now()), 100 - (Math.floor(C.now - from) % 100), 0, []);
  const ch = new MessageChannel(), waiting = [], turn = () => new Promise((r) => { waiting.push(r); ch.port2.postMessage(0); }); ch.port1.onmessage = () => waiting.shift()();
  C.run = async (ms) => { while (busy) await turn(); busy = true; const stop = C.now + ms; for (let i = 1; ; i++) { let n = 0, x = null; for (const [k, v] of due) if (v.at <= stop && (!x || v.at < x.at)) { n = k; x = v; } if (!x) break; C.now = Math.max(C.now, x.at); if (x.again) x.at += x.again; else due.delete(n); try { x.fn(...x.args); } catch (e) { reportError(e); } await (i % 20 ? null : turn()); } await turn(); C.now = Math.max(C.now, stop); busy = false; };
  let last = real(); every(() => { const n = real(), gone = n - last; last = n; if (!busy) C.run(gone); }, 20);
};

// The proxy in front of a context's pages. off: the phone has no signal.
function proxy(pages) {
  const p = { first: [], routes: [], off: false, to: null }, open = new Set(), same = { "cache-control": "no-store" };
  const fetch = (url, headers = {}) => new Promise((ok, no) => http.get({ host: p.to.hostname, port: p.to.port, path: url, agent, headers: { ...headers, host: p.to.host } }, (u) => { const l = []; u.on("data", (d) => l.push(d)); u.on("end", () => { const body = Buffer.concat(l), h = { ...u.headers, ...same }; delete h["content-length"]; delete h["transfer-encoding"]; ok({ code: u.statusCode, h, body, status: () => u.statusCode, headers: () => h, text: async () => body.toString("utf8") }); }); }).on("error", no));
  const s = http.createServer(async (req, res) => {
    if (p.off) return req.socket.destroy(); const path = req.url.split("?")[0], send = (code, h, body) => { res.writeHead(code, h); res.end(body); };
    if (path.endsWith("/__probe.js")) return send(200, { "content-type": "text/javascript", ...same }, PROBE + p.first.join("\n"));
    if (path === "/__said") { let t = ""; req.on("data", (d) => (t += d)); req.on("end", () => { send(204, {}); const { kind, text } = JSON.parse(t); for (const q of pages()) for (const f of q.heard[kind] || []) f(kind === "console" ? { type: () => "error", text: () => text } : new Error(text)); }); return; }
    try {
      const full = `http://localhost:${p.port}${req.url}`, rule = p.routes.findLast(([re]) => re.test(full)), give = async (o = {}) => { const r = o.response || (o.body === undefined ? await fetch(req.url, req.headers) : null); send(o.status || r?.code || 200, { ...(r?.h || {}), ...(o.headers || {}), ...(o.contentType ? { "content-type": o.contentType } : {}), ...same }, o.body ?? r.body); };
      if (rule) return rule[1]({ request: () => ({ url: () => full }), fetch: () => fetch(req.url, req.headers), fulfill: give, continue: give, abort: () => req.socket.destroy() });
      const r = await fetch(req.url, req.headers); send(r.code, r.h, /text\/html/.test(r.h["content-type"] || "") ? r.body.toString("utf8").replace(/<meta charset="utf-8">/i, '$&<script src="/__probe.js"></script>') : r.body);
    } catch { req.socket.destroy(); }
  });
  s.on("connection", (k) => { open.add(k); k.on("close", () => open.delete(k)); }); p.cut = () => { for (const k of open) k.destroy(); }; p.close = () => { p.cut(); s.close(); }; return new Promise((ok) => s.listen(0, () => { p.port = s.address().port; ok(p); }));
}

// ---------- the commands the checks use ----------
const leaveOut = (why) => { console.log(`left out: ${why}`); process.exit(0); };
const code = (fn) => (typeof fn === "function" ? String(fn) : /^\{/.test(fn) ? `() => ${fn}` : `() => (${fn})`).replace(/import\((["'`])\.\//g, "import(document.baseURI.replace(/[^/]*([?#].*)?$/, '') + $1"), first = (fn, arg) => (typeof fn === "string" ? fn : fn.path ? fs.readFileSync(fn.path, "utf8") : `(${fn})(${JSON.stringify(arg) ?? ""});`);
const length = (x) => (typeof x === "number" ? x : x.split(":").reduce((n, v) => n * 60 + +v, 0) * 1000), KEYS = { Escape: "\uE00C", Enter: "\uE007", Tab: "\uE004", ArrowLeft: "\uE012", ArrowUp: "\uE013", ArrowRight: "\uE014", ArrowDown: "\uE015", Home: "\uE011", End: "\uE010" };
const seen = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== "hidden"; };
class Page {
  constructor(context, d, session) {
    Object.assign(this, { on_: context, d, session, heard: {}, patience: 30000 }); this.keyboard = { press: (k) => this.act([{ type: "key", id: "k", actions: ["keyDown", "keyUp"].map((type) => ({ type, value: KEYS[k] || k })) }]) };
    this.touchscreen = { tap: (x, y) => this.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y), o = { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerType: "touch", isPrimary: true }; for (const t of ["pointerdown", "pointerup", "pointerleave"]) e?.dispatchEvent(new PointerEvent(t, { ...o, bubbles: t !== "pointerleave" })); e?.click?.(); }, [x, y]) };
    const now = async (s) => { this.front.first.push(s); if (this.at) await this.evaluate(`{ ${s} }`); };
    this.clock = { install: (o = {}) => now(`globalThis.__clock || (${CLOCK})(${o.time === undefined ? Date.now() : +new Date(o.time)});`), runFor: async (x) => { for (let left = length(x); left > 0; left -= 60000) await this.evaluate((ms) => globalThis.__clock.run(ms), Math.min(left, 60000)); }, resume: async () => {}, setFixedTime: (x) => now(`if (globalThis.__clock) globalThis.__clock.fixed = ${+new Date(x)}; else { const R = Date, n = ${+new Date(x)}; globalThis.Date = class extends R { constructor(...a) { if (a.length) super(...a); else super(n); } static now() { return n; } }; }`) };
  }
  get front() { return this.on_.front; } context() { return this.on_; } url() { return this.at; } on(what, fn) { (this.heard[what] ||= []).push(fn); } once(what, fn) { this.on(what, fn); } setDefaultTimeout(ms) { this.patience = ms; } waitForTimeout(ms) { return rest(ms); }
  send(method, path, body) { return ask(this.d.port, method, `/session/${this.session}${path}`, body); } act(actions) { return this.send("POST", "/actions", { actions }); }
  async run(body, ...args) { const r = await this.send("POST", "/execute/async", { script: `if (!globalThis.__find) { ${FIND} } const done = arguments[arguments.length - 1], args = [...arguments].slice(0, -1); Promise.resolve().then(() => (${body})(...args)).then((v) => done({ v: v === undefined ? null : v }), (e) => done({ bad: String(e?.message || e) }));`, args }); if (r?.bad !== undefined) throw new Error(`page.evaluate: ${r.bad}`); return r ? r.v : null; }
  evaluate(fn, arg = null) { return this.run(code(fn), arg); } $eval(sel, fn, arg = null) { return this.run(`(s, arg) => { const e = globalThis.__find(s)[0]; if (!e) throw new Error("nothing matches " + s); return (${code(fn)})(e, arg); }`, sel, arg); } $$eval(sel, fn, arg = null) { return this.run(`(s, arg) => (${code(fn)})(globalThis.__find(s), arg)`, sel, arg); }
  async goto(url) { const u = new URL(url); this.front.to = u; await this.send("POST", "/url", { url: `http://localhost:${this.front.port}${u.pathname}${u.search}${u.hash}` }); this.at = url; } async reload() { await this.send("POST", "/refresh", {}); } async goBack() { await this.send("POST", "/back", {}); }
  async addInitScript(fn, arg) { this.front.first.push(first(fn, arg)); } async route(glob, fn) { this.front.routes.push([glob instanceof RegExp ? glob : new RegExp(`^${glob.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*+/g, (m) => (m.length > 1 ? ".*" : "[^/]*"))}$`), fn]); } async addStyleTag({ content }) { await this.evaluate((c) => { document.head.append(Object.assign(document.createElement("style"), { textContent: c })); }, content); }
  async until(what, fn, ms = this.patience) { const stop = Date.now() + ms; let last = ""; for (;;) { try { const v = await fn(); if (v) return v; } catch (e) { last = ` (${e.message})`; } if (Date.now() > stop) throw new Error(`Timeout ${ms}ms: ${what}${last}`); await rest(40); } }
  async waitForFunction(fn, arg = null, o = {}) { const v = await this.until(String(fn).slice(0, 90), () => this.evaluate(fn, arg), o.timeout); return { jsonValue: async () => v }; }
  async waitForSelector(sel, { state = "visible", timeout } = {}) { await this.until(`waiting for ${sel}`, () => this.run(`([s, state]) => { const e = globalThis.__find(s)[0]; return state === "attached" ? !!e : state === "detached" ? !e : (${seen})(e || document.createElement("i")) === (state === "visible"); }`, [sel, state]), timeout); return new Match(this, sel); }
  async $$(sel) { const n = await this.$$eval(sel, (l) => l.length); return Array.from({ length: n }, (_, i) => new Match(this, sel, i)); } async $(sel) { return (await this.$$(sel))[0] || null; }
  async read(sel, fn, arg) { return (await this.until(`reading ${sel}`, async () => ({ v: await this.$eval(sel, fn, arg) }))).v; } textContent(sel) { return this.read(sel, (e) => e.textContent); } getAttribute(sel, name) { return this.read(sel, (e, n) => e.getAttribute(n), name); } isChecked(sel) { return this.read(sel, (e) => e.checked); } isVisible(sel) { return this.run(`(s) => { const e = globalThis.__find(s)[0]; return !!e && (${seen})(e); }`, sel); }
  // A real press, and a fussy one: the thing has to be there, switched on, still, and not underneath something else.
  async click(sel, { timeout } = {}) {
    let why = ""; await this.until(`pressing ${sel}`, async () => {
      const r = await this.evaluate(async (s) => { const e = globalThis.__find(s).find((x) => x.getClientRects().length); if (!e || e.disabled) return "it isn't there"; e.scrollIntoView({ block: "center", inline: "center", behavior: "instant" }); const a = e.getBoundingClientRect(); await (globalThis.__rest?.(90) ?? new Promise((r) => setTimeout(r, 90))); const b = e.getBoundingClientRect(); if (!e.isConnected || Math.abs(a.top - b.top) + Math.abs(a.left - b.left) > 0.5) return "it's moving"; const x = b.left + b.width / 2, y = b.top + b.height / 2, top = document.elementFromPoint(x, y); return !top ? "it's off the screen" : e.contains(top) || top.contains(e) || top.closest("label")?.contains(e) || [...(e.labels || [])].some((l) => l.contains(top)) ? [x, y] : `${top.tagName}.${top.className} is on top of it`; }, sel);
      if (!Array.isArray(r)) { why = `: ${r}`; return false; } await this.act([{ type: "pointer", id: "m", parameters: { pointerType: "mouse" }, actions: [{ type: "pointerMove", duration: 0, origin: "viewport", x: Math.round(r[0]), y: Math.round(r[1]) }, { type: "pointerDown", button: 0 }, { type: "pointerUp", button: 0 }] }]); return true;
    }, timeout).catch((e) => { throw new Error(e.message + why); }); await rest(30);
  }
  async check(sel) { if (!(await this.isChecked(sel))) await this.click(sel); } async focus(sel) { await this.$eval(sel, (e) => e.focus()); } async type(sel, text) { await this.fill(sel, (await this.$eval(sel, (e) => e.value)) + text); } async selectOption(sel, v) { await this.fill(sel, v); }
  async fill(sel, text) { await this.read(sel, (e, t) => { e.focus(); Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), "value").set.call(e, t); for (const k of ["input", "change"]) e.dispatchEvent(new Event(k, { bubbles: true })); return true; }, String(text)); }
  async screenshot({ path } = {}) { const b = Buffer.from(await this.send("GET", "/screenshot"), "base64"); if (path) fs.writeFileSync(path, b); return b; }
  async setViewportSize({ width, height }) { let w = width, h = height + 50; for (let i = 0; i < 4; i++) { await this.send("POST", "/window/rect", { width: w, height: h }); await rest(120); const [x, y] = await this.send("POST", "/execute/sync", { script: "return [innerWidth, innerHeight]", args: [] }); if (x === width && y === height) return; w = Math.max(300, w + width - x); h = Math.max(300, h + height - y); } }
  async close() { this.heard = {}; this.on_.free = this; this.on_.open = this.on_.open.filter((p) => p !== this); }                    // the window stays for the next page, so what was saved is still there
}
class Match {
  constructor(page, sel, n = 0) { this.page = page; this.sel = n ? `${sel} @@${n}` : sel; } click(o) { return this.page.click(this.sel, o); } fill(t) { return this.page.fill(this.sel, t); } textContent() { return this.page.textContent(this.sel); } getAttribute(n) { return this.page.getAttribute(this.sel, n); } isVisible() { return this.page.isVisible(this.sel); } scrollIntoViewIfNeeded() { return this.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" })); } evaluate(fn, a) { return this.page.$eval(this.sel, fn, a); }
  boundingBox() { return this.evaluate((e) => { let r = e.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) { e.scrollIntoView({ block: "center", behavior: "instant" }); r = e.getBoundingClientRect(); } return { x: r.left, y: r.top, width: r.width, height: r.height }; }); }
}
class Context {
  constructor(o) { this.o = o; this.open = []; this.first = []; } pages() { return this.open; } setDefaultTimeout(ms) { this.patience = ms; } async addInitScript(fn, arg) { this.first.push(first(fn, arg)); this.front?.first.push(first(fn, arg)); } async setOffline(off) { this.front.off = off; if (off) this.front.cut(); } async grantPermissions() {} newCDPSession() { leaveOut("it needs Chrome's own tools"); }
  async newPage() {
    if (this.open.length) leaveOut("it needs two pages open at once, and this runs one"); this.front ||= await proxy(() => this.open); this.front.first = [...this.first]; this.front.routes = []; const { width, height } = this.o.viewport || { width: 390, height: 844 }; let p;
    if (this.free) p = new Page(this, this.free.d, this.free.session); else { const d = (this.d = await driver()), s = await ask(d.port, "POST", "/session", { capabilities: { alwaysMatch: { "webkitgtk:browserOptions": { binary: MINI, args: ["--automation", `--geometry=${width}x${height + 60}`, ...(this.o.colorScheme === "dark" ? ["--dark-mode"] : [])] } } } }); await ask(d.port, "POST", `/session/${s.sessionId}/timeouts`, { script: 250000, pageLoad: 60000 }); p = new Page(this, d, s.sessionId); await p.setViewportSize({ width, height }); }
    if (this.patience) p.setDefaultTimeout(this.patience); this.open.push(p); return p;
  }
  async close() { if (this.d) end(this.d); this.front?.close(); this.open = []; }
}
exports.launch = async () => { const all = []; return { newContext: async (o = {}) => { const c = new Context(o); all.push(c); return c; }, close: async () => { for (const c of all) await c.close(); } }; };
