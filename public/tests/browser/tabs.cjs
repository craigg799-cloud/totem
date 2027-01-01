// Every tab at three phone widths and at twice the text size: nothing falls off the side, old link names still work, and Back goes home.
const { serve, launch, PHONE, check, done } = require("./kit.cjs");
(async () => {
  const site = await serve({ "/": "dist" }), b = await launch(), wide = [], bad = [];
  for (const w of [360, 390, 412]) for (const big of [false, true]) for (const colorScheme of ["light", "dark"]) {
    const c = await b.newContext({ ...PHONE, viewport: { width: w, height: 780 }, colorScheme }), p = await c.newPage(); p.on("pageerror", (e) => bad.push(e.message));
    await p.goto(site.url); await p.click("[data-act=ask-skip-all]"); await p.waitForSelector(".tabs button"); if (big) await p.addStyleTag({ content: "html{font-size:32px}" });
    for (const t of ["today", "train", "eat", "list", "progress", "store", "settings"]) { await p.evaluate((x) => document.querySelector(`[data-act=go][data-tab=${x}]`).click(), t); await p.waitForTimeout(60); const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (over > 0) wide.push(`${t} at ${w}${big ? " with big text" : ""}: ${over}px`); }
    await c.close();
  }
  check("nothing falls off the side at 360, 390 and 412, or at 200% text", !wide.length, wide.slice(0, 4).join("; "));
  const c = await b.newContext(PHONE), p = await c.newPage(); p.on("pageerror", (e) => bad.push(e.message)); await p.goto(site.url); await p.click("[data-act=ask-skip-all]"); await p.waitForSelector(".tabs button"); const h1 = async () => (await p.textContent("#main h1")).trim();
  for (const [link, title] of [["?tab=shop", "Shop list"], ["?tab=tomorrow", "Foundations A"], ["?tab=train", "Train"], ["?tab=nonsense", "Train"]]) { await p.goto(site.url + "/" + link); await p.waitForSelector("#main h1"); check(`${link} opens ${title}`, (await h1()) === title, await h1()); }
  await p.goto(site.url + "/?tab=today"); await p.waitForSelector(".tabs button"); await p.click(".tabs [data-tab=progress]"); await p.reload(); await p.waitForSelector("#main h1"); check("it opens on the tab you left", (await h1()) === "Progress");
  await p.goto(site.url + "/?tab=today"); await p.waitForSelector(".tabs button"); await p.click(".tabs [data-tab=eat]"); await p.click(".tabs [data-tab=list]"); await p.goBack(); await p.waitForTimeout(150); check("Back goes home from any tab", (await h1()) === "Foundations A", await h1());
  const order = await p.$$eval(".tabs button", (x) => x.map((y) => y.textContent.trim())); check("six tabs, in order", order.join() === "Today,Train,Eat,Shop list,Progress,Shop", order.join()); check("every tab is at least 48 px tall and wide enough to hit", await p.$$eval(".tabs button", (x) => x.every((y) => y.offsetHeight >= 48 && y.offsetWidth >= 48)));
  check("no errors", !bad.length, bad.slice(0, 3).join(" | ")); await b.close(); site.close(); done();
})().catch((e) => { console.error(String(e).slice(0, 600)); process.exit(1); });
