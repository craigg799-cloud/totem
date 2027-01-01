// The log store in a real browser: speed with a year of training in it, and what's left after a crash.
const { serve, launch, launchKept, PHONE, check, done } = require("./kit.cjs"), fs = require("fs"), os = require("os"), path = require("path");
const MAKE = `window.make = (n, k = 1, sets = 20) => ({ id: "s" + String(n).padStart(4, "0"), version: k, source: { kind: "user" }, on: new Date(Date.UTC(2026, 0, 1 + n)).toISOString().slice(0, 10), programmeId: "p", sessionKey: "a",
  sets: Array.from({ length: sets }, (_, i) => ({ exerciseId: "goblet-squat", kind: "work", kg: 20, reps: 8, rir: 2, feel: "spot", clean: true, fullRange: true, at: i })) })`;
(async () => {
  const site = await serve({ "/": "dist" });
  const b = await launch(), c = await b.newContext(PHONE); await c.addInitScript(MAKE); const p = await c.newPage(); await p.goto(site.url);
  await p.evaluate(async () => { const L = await import("/js/log.js"), m = window.make; await L.openLog(); for (let i = 0; i < 250; i++) { L.put("sessions", m(i)); if (i % 25 === 0) await L.flush(); } await L.flush(); });
  const cdp = await c.newCDPSession(p); await cdp.send("Emulation.setCPUThrottlingRate", { rate: 6 }); await p.reload();
  const r = await p.evaluate(async () => { const t = performance.now(), L = await import("/js/log.js"); const o = await L.openLog(); return { where: o.where, ms: Math.round(performance.now() - t), sets: L.all("sessions").reduce((n, s) => n + s.sets.length, 0) }; });
  check("5,000 sets open in under a second with the processor slowed 6 times", r.where === "phone" && r.sets === 5000 && r.ms < 1000, `${r.sets} sets in ${r.ms} ms`);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });

  // the app dies straight after saving, before the database has had a chance. Saves come a few at a time, the way people make them: a browser passes them on in the background,
  // and hundreds in the same instant on an overloaded machine would test its queue instead of ours
  await p.evaluate(async () => { const L = await import("/js/log.js"), m = window.make; for (let i = 250; i < 300; i++) { L.put("sessions", m(i, 2, 3)); if (i % 5 === 4) await new Promise((r) => setTimeout(r, 30)); } });
  const gone = new Promise((ok) => p.once("crash", ok)); cdp.send("Page.crash").catch(() => {}); await gone;
  const p2 = await c.newPage(); await p2.goto(site.url);
  check("nothing is lost when the app crashes straight after 50 saves", await p2.evaluate(async () => { const L = await import("/js/log.js"); await L.openLog(); return L.all("sessions").length === 300 && L.waiting() === 0; }));
  await b.close();

  // the whole browser is killed, as in a flat battery. Everything the database had confirmed must still be there
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tp-")), k = await launchKept(dir); await k.addInitScript(MAKE); const q = k.pages()[0] || await k.newPage(); let sure = 0; await k.exposeFunction("sure", (n) => { sure = n; }); await q.goto(site.url);
  q.evaluate(async () => { const L = await import("/js/log.js"), m = window.make; await L.openLog(); for (let i = 0; i < 4000; i++) { L.put("sessions", m(i, 1, 3)); await L.flush(); window.sure(i + 1); } }).catch(() => {});
  for (let i = 0; i < 120 && sure <= 30; i++) await new Promise((r2) => setTimeout(r2, 250)); const pid = fs.readlinkSync(path.join(dir, "SingletonLock")).split("-").pop(); process.kill(+pid, "SIGKILL"); const had = sure; await new Promise((r2) => setTimeout(r2, 800));
  for (const f of ["SingletonLock", "SingletonCookie", "SingletonSocket"]) fs.rmSync(path.join(dir, f), { force: true });
  const again = await launchKept(dir), q2 = again.pages()[0] || await again.newPage(); await q2.goto(site.url);
  const left = await q2.evaluate(async () => { const L = await import("/js/log.js"); await L.openLog(); return L.all("sessions").length; });
  check("nothing confirmed is lost when the browser is killed", had > 20 && left >= had, `${had} confirmed, ${left} found`);
  await again.close(); fs.rmSync(dir, { recursive: true, force: true }); site.close(); done();
})().catch((e) => { console.error(e); process.exit(1); });
