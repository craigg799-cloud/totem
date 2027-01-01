// Runs the owner's app and the public app at the SAME address, the worst case, and checks neither changes a byte of the other's data.
// The owner's data here is made up by using the app, not copied from anyone.
const { serve, launch, PHONE, check, done } = require("./kit.cjs");

// Everything a page can keep on a phone: saved settings, offline files, databases.
const snapshot = (p) => p.evaluate(async () => {
  const keep = { keys: {}, caches: {}, databases: {} };
  for (let i = 0; i < localStorage.length; i++) keep.keys[localStorage.key(i)] = localStorage.getItem(localStorage.key(i));
  for (const name of await caches.keys()) keep.caches[name] = (await (await caches.open(name)).keys()).map((r) => r.url).sort();
  for (const d of await indexedDB.databases()) keep.databases[d.name] = d.version;
  return keep;
});
const part = (snap, mine) => JSON.stringify(Object.fromEntries(Object.entries(snap).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).filter(([n]) => mine(n)).sort())])));
const isOwn = (n) => n.startsWith("totem"), isPublic = (n) => n === "tp" || n.startsWith("tp.") || n.startsWith("tp-");

const tap = async (p, q) => { const e = await p.$(q); if (e) await e.click(); return !!e; };
// Uses the public app the way a person would: answers questions, trains, adds to the list, changes the look.
async function usePublicApp(p, site) {
  await p.goto(site.url + "/"); await p.evaluate(async () => { await navigator.serviceWorker.register("/sw.js"); await navigator.serviceWorker.ready; });
  await p.click("[data-act=ask-next]"); await p.check("[name=goal][value=lean]"); for (let i = 0; i < 12 && !(await p.$("[data-act=ask-finish]")); i++) { await tap(p, "#go"); await p.waitForTimeout(40); } await p.click("[data-act=ask-finish]");
  await p.click("[data-act=today-start]"); for (let i = 0; i < 80 && !(await p.$(".is-summary")); i++) { for (const q of ["[data-act=warm-done]", "[data-act=rest-skip]", "[data-act=live-clean][data-v='1']", ".feel .spot", "[data-act=hold-stop]", "[data-act=hold-start]"]) if (await tap(p, q)) break; await p.waitForTimeout(30); } await p.click("[data-act=live-close]");
  await p.click(".tabs [data-tab=list]"); await p.fill("#new-item", "rice, eggs"); await p.click(".adder .btn"); await p.click("[data-tab=settings]"); await p.click("[data-act=set-look][data-v=dark]"); await p.waitForTimeout(200);
}
async function wipePublicApp(p) { await p.click("[data-act=set-wipe]"); await p.click("[data-act=set-wipe-go]"); await Promise.all([p.waitForNavigation(), p.click("[data-act=set-wipe-go]")]); await p.waitForSelector(".welcome"); }

(async () => {
  const site = await serve({ "/": "dist", "/own/": "." }), b = await launch(), c = await b.newContext(PHONE);
  // the owner's app, used for real: a session with sets, the look, the shopping ticks, an offline copy
  const own = await c.newPage(); await own.goto(site.url + "/own/"); await own.waitForTimeout(1500);
  await own.evaluate(() => navigator.serviceWorker.ready);
  await own.evaluate(async () => { const tap = (q) => document.querySelector(q)?.click(), nap = (n) => new Promise((r) => setTimeout(r, n)); tap("[data-act=start]"); await nap(500); for (let i = 0; i < 2; i++) { tap(".fb .spot"); await nap(300); } for (const v of ["eat", "shop", "progress", "today"]) { tap(`.tab[data-v=${v}]`); await nap(200); } });
  await own.waitForTimeout(800); await own.goto("about:blank");
  const spy = await c.newPage(); await spy.goto(site.url + "/own/icons/icon-192.png");
  const before = await snapshot(spy), had = Object.keys(before.keys).filter(isOwn);
  check("the owner's app has real data to protect", had.length >= 4 && Object.keys(before.caches).some(isOwn), had.join(" "));

  const pub = await c.newPage(); await usePublicApp(pub, site); await pub.waitForTimeout(500);
  const after = await snapshot(spy);
  check("the public app saved its own data", Object.keys(after.keys).some(isPublic) && Object.keys(after.caches).some(isPublic) && "tp" in after.databases, Object.keys(after.keys).filter(isPublic).join(" "));
  check("every key, offline file and database of the owner's is exactly as it was", part(before, isOwn) === part(after, isOwn));
  check("nothing was saved under any other name", part(after, (n) => !isOwn(n) && !isPublic(n)) === part(before, (n) => !isOwn(n) && !isPublic(n)));

  // "Delete everything" takes all of the public app's data and none of the owner's
  await wipePublicApp(pub); const gone = await snapshot(spy), mine = (x) => Object.keys(x).filter(isPublic);
  check("after Delete everything no key, offline file or log of the public app is left", !mine(gone.caches).length && mine(gone.keys).every((k) => k === "tp.start"), [...mine(gone.keys), ...mine(gone.caches)].join(" ") || "nothing");
  check("and the owner's data is still exactly as it was", part(before, isOwn) === part(gone, isOwn)); await usePublicApp(pub, site);

  // and the other way round: the owner carries on using their app
  await pub.goto("about:blank"); const mid = await snapshot(spy);
  await own.goto(site.url + "/own/"); await own.waitForTimeout(1500); await own.evaluate(() => document.querySelector(".fb .spot")?.click()); await own.waitForTimeout(600);
  check("the owner's app leaves the public app's data alone", part(mid, isPublic) === part(await snapshot(spy), isPublic));
  await b.close(); site.close(); done();
})().catch((e) => { console.error(e); process.exit(1); });
