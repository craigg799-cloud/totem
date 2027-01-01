// A brand new person: skips every question, trains, closes the app halfway, comes back with no signal and finishes.
const { serve, launch, PHONE, check, done } = require("./kit.cjs");
(async () => {
  const site = await serve({ "/": "dist" }), b = await launch(), c = await b.newContext(PHONE), p = await c.newPage(), bad = [];
  p.on("pageerror", (e) => bad.push(e.message)); p.on("request", (r) => { if (!/^(http:\/\/localhost|blob:|data:)/.test(r.url())) bad.push("outside: " + r.url()); });
  await p.goto(site.url); await p.click("[data-act=ask-skip-all]"); await p.waitForSelector("[data-act=today-start]");
  check("skipping everything still gives a session", (await p.$$(".lifts li")).length >= 4, (await p.textContent("h1")).trim());
  check("it's honest about the empty log", /log is empty/i.test(await p.textContent("#main")));
  await p.evaluate(async () => { await navigator.serviceWorker.register("sw.js"); await navigator.serviceWorker.ready; });
  await p.click("[data-act=today-minutes][data-m='10']"); check("ten minutes is always on offer", (await p.$$(".lifts li")).length === 2); await p.click("[data-act=today-start]");
  await p.click(".feel .light"); const kg = await p.evaluate(() => JSON.parse(localStorage.getItem("tp.active")).items[0]); check("too light moves the next set up straight away", kg.kg > kg.log[0].kg, `${kg.log[0].kg} to ${kg.kg} kg`);
  await c.setOffline(true); await p.reload(); await p.waitForSelector("#live-card"); check("closing the app loses nothing, and it opens with no signal", (await p.$$(".logged li")).length === 1);
  for (let i = 0; i < 40 && !(await p.$(".is-summary")); i++) { for (const q of ["[data-act=rest-skip]", "[data-act=live-clean][data-v='1']", ".feel .spot", "[data-act=hold-start]", "[data-act=hold-stop]"]) { const e = await p.$(q); if (e) { await e.click(); break; } } await p.waitForTimeout(40); }
  check("it finishes with a word about next time", (await p.$$(".next li")).length === 2, (await p.textContent("h1")).trim()); await p.click("[data-act=live-close]");
  const log = await p.evaluate(async () => (await import("/js/log.js")).all("sessions")); check("the session is in the log, and a short one counts", log.length === 1 && log[0].express === true && /1 of 3/.test(await p.textContent("#main")));
  check("no errors, and nothing left the phone", !bad.length, bad.join(" | ")); await b.close(); site.close(); done();
})().catch((e) => { console.error(String(e).slice(0, 600)); process.exit(1); });
