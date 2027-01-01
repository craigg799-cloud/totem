// "How are you today?": four taps change the day, something sore changes the lifts, and chest pain stops it.
const { serve, launch, PHONE, check, done } = require("./kit.cjs");
(async () => {
  const site = await serve({ "/": "dist" }), b = await launch(), bad = [], c = await b.newContext({ ...PHONE, viewport: { width: 360, height: 740 } }), p = await c.newPage(); p.setDefaultTimeout(6000); p.on("pageerror", (e) => bad.push(e.message));
  await p.goto(site.url); await p.click("[data-act=ask-skip-all]"); await p.waitForSelector(".tabs button"); const text = (q) => p.textContent(q).then((t) => t.trim()), sets = () => p.$$eval(".lifts li span", (x) => x.map((y) => +y.textContent[0])), lifts = () => p.$$eval(".lifts li b", (x) => x.map((y) => y.textContent));
  const taps = async (...v) => { for (const n of v) await p.click(`.five button:nth-child(${n})`); }, was = await sets(), names = await lifts();
  check("the buttons are big enough to hit without looking", await p.$$eval(".five button", (x) => x.every((y) => y.offsetWidth >= 48 && y.offsetHeight >= 48)));
  await taps(2, 2, 3, 3); check("a rough day is lighter: same lifts, one set fewer", (await text(".ready h3")) === "Lighter today" && (await sets()).every((n, i) => n === Math.max(1, was[i] - 1)) && (await lifts()).join() === names.join(), (await sets()).join());
  await p.click("[data-act=ready-full]"); check("the full one is one tap away", (await sets()).join() === was.join()); await p.click("[data-act=ready-full]");
  await p.reload(); await p.waitForSelector(".ready"); check("it's remembered for the day", (await text(".ready h3")) === "Lighter today");
  await p.click("[data-act=ready-again]"); await taps(1, 1, 1, 2); check("a very rough day starts from twenty minutes", (await text(".ready h3")) === "An easy one today" && (await p.getAttribute("[data-act=today-minutes][data-m='20']", "aria-pressed")) === "true");
  await p.click("[data-act=today-minutes][data-m='20']"); check("and the twenty minutes can be turned off", (await lifts()).length === names.length);
  await p.click("[data-act=ready-again]"); await taps(5, 4, 4, 4); check("a good day says so", (await text(".ready h3")) === "Good to go");
  await p.click("[data-act=ready-pain]"); await p.check("[name=pain][value=knee]"); await p.click("[data-act=ready-pain-save]"); const now = await lifts(); check("a sore knee swaps the lifts that load it", now[0] !== names[0] && /knees/.test(await text(".ready p")), now.join(", "));
  await p.click("[data-act=today-start]"); await p.click("[data-act=warm-done]"); await p.click("[data-act=live-log][data-v=spot]"); await p.click("[data-act=live-end]"); await p.click("[data-act=live-finish]"); await p.click("[data-act=live-close]");
  const rec = await p.evaluate(async () => { const { all } = await import("/js/log.js"); return all("sessions")[0]; }); check("the session keeps the score", rec.readiness >= 70 && !rec.roughDay, String(rec.readiness));
  const q = await c.newPage(); q.setDefaultTimeout(6000); q.on("pageerror", (e) => bad.push(e.message)); await p.evaluate(async () => { const L = await import("/js/log.js"); for (const s of L.all("sessions")) L.drop("sessions", s.id); await L.flush(); }); await p.close(); await q.goto(site.url); await q.waitForSelector(".ready");
  await q.click("[data-act=ready-pain]"); await q.click("[data-act=ready-chest]"); await q.waitForTimeout(100); const say = await q.textContent("#main"); check("chest pain stops the day and gives the numbers to call", /call 999/.test(say) && /call 111 today/.test(say) && !(await q.$("[data-act=today-start]")));
  await q.click("[data-act=ready-unstop]"); check("and it can be taken back", !!(await q.$("[data-act=today-start]")));
  check("no errors", !bad.length, bad.slice(0, 3).join(" | ")); await b.close(); site.close(); done();
})().catch((e) => { console.error(String(e).slice(0, 700)); process.exit(1); });
