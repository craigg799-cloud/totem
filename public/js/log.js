// The log: everything that grows. One database store for each kind of record, with a copy in memory so screens never wait.
//
// Saving is two steps. The record goes into a small queue in localStorage straight away, then into the database.
// It leaves the queue only once the database says it's written. If the app dies in between, the next start finishes the job.
import { DB_NAME, PREFIX, readJSON, writeJSON, write, remove } from "./keys.js";
import { problems } from "./schema.js";

export const STORES = {
  sessions: "totem:session", measurements: "totem:measurement", readiness: "totem:readiness", dayLogs: "totem:dayLog", scans: "totem:scan",
  postureTests: "totem:postureTest", checkIns: "totem:checkIn", checklists: "totem:checklist", mealPlans: "totem:mealPlan", shoppingLists: "totem:shoppingList",
  healthDays: "totem:healthDay",
};
const NAMES = Object.keys(STORES), KEEP = "keep", DB_VERSION = 2;     // "keep" holds the copy made just before a restore
const memory = Object.fromEntries(NAMES.map((n) => [n, new Map()]));
let db = null, queue = [], flushing = null, listeners = [];
const known = (store) => { if (!STORES[store]) throw new Error("No store called " + store); };
const when = (r) => r.on || r.weekOf || "";

const wait = (req) => new Promise((yes, no) => { req.onsuccess = () => yes(req.result); req.onerror = () => no(req.error); });
const PATIENCE = 6000, AGAIN = [2000, 10000, 60000];        // how long the app waits before it starts without the database, and when it has another go after an error
function openDatabase() {
  return new Promise((yes, no) => {
    if (!globalThis.indexedDB) return no(new Error("no database"));
    let gone = false; const req = indexedDB.open(DB_NAME, DB_VERSION), late = setTimeout(() => { gone = true; no(new Error("the database is slow to open")); }, PATIENCE);
    req.onupgradeneeded = () => { for (const n of [...NAMES, KEEP]) if (!req.result.objectStoreNames.contains(n)) req.result.createObjectStore(n, { keyPath: "id" }); };
    req.onsuccess = () => { clearTimeout(late); req.result.onversionchange = () => { req.result.close(); db = null; }; gone ? arrived(req.result) : yes(req.result); };
    req.onerror = () => { clearTimeout(late); no(req.error || new Error("the database didn't open")); if (!gone) retry(); };
  });
}

// A busy phone can take a while, or fail once. The app starts anyway, with whatever's in the queue, and the whole log turns up as soon as the database does.
async function arrived(found) { if (db) return found.close(); db = found; await loadAll().catch(() => {}); await flush(); tries = 0; write("stamp", String(Date.now())); listeners.forEach((fn) => fn()); }
let tries = 0; const retry = () => { const wait = AGAIN[tries++]; if (wait) setTimeout(() => { if (!db) openDatabase().then(arrived, () => {}); }, wait); };
// true while the log on screen might not be all of it
export const catchingUp = () => !db && !!globalThis.indexedDB;

async function loadAll() {
  const fresh = {};
  if (db) { const tx = db.transaction(NAMES, "readonly"), lists = await Promise.all(NAMES.map((n) => wait(tx.objectStore(n).getAll()))); NAMES.forEach((n, i) => { fresh[n] = lists[i]; }); }
  for (const n of NAMES) { memory[n].clear(); for (const r of fresh[n] || []) memory[n].set(r.id, r); }
  edits++; for (const q of queue) q.record ? memory[q.store].set(q.id, q.record) : memory[q.store].delete(q.id);
}

// Opens the database, finishes anything left over from last time and reads it all into memory.
// where: "phone" is normal. "queue" means the database wouldn't open and the log is living in localStorage for now.
export async function openLog() {
  const left = readJSON("queue"); queue = (Array.isArray(left) ? left : []).filter((q) => q && STORES[q.store] && q.id);
  try { db = await openDatabase(); } catch (e) { db = null; }
  await loadAll(); await flush();
  return { where: db ? "phone" : "queue" };
}

const saveQueue = () => queue.length ? writeJSON("queue", queue) : (remove("queue"), true);
// One write at a time, everything waiting in one go. A failed write stays in the queue and is tried again next time.
export function flush() {
  if (!db || !queue.length) return flushing || Promise.resolve();
  flushing ||= (async () => {
    while (db && queue.length) {
      const batch = queue.slice();
      try {
        await new Promise((yes, no) => {
          const tx = db.transaction([...new Set(batch.map((q) => q.store))], "readwrite", { durability: "strict" });
          for (const q of batch) q.record ? tx.objectStore(q.store).put(q.record) : tx.objectStore(q.store).delete(q.id);
          tx.oncomplete = yes; tx.onabort = tx.onerror = () => no(tx.error);
        });
      } catch (e) { break; }
      queue = queue.slice(batch.length); saveQueue(); write("stamp", String(Date.now()));
    }
  })().finally(() => { flushing = null; });
  return flushing;
}

let edits = 0; export const changes = () => edits;                             // goes up whenever anything in the log changes, so slow sums can be kept
function change(store, id, record) { edits++; queue.push({ store, id, record }); const kept = saveQueue(); flush(); return kept || !!db; }

export function put(store, record) {
  known(store); const bad = problems(STORES[store], record); if (bad.length) return { ok: false, problems: bad };
  const copy = structuredClone(record); memory[store].set(copy.id, copy);
  return change(store, copy.id, copy) ? { ok: true, problems: [] } : { ok: false, problems: [{ path: "", message: "This phone wouldn't save that. Its storage may be full or switched off." }] };
}
export function drop(store, id) { known(store); memory[store].delete(id); return change(store, id, null); }
export const get = (store, id) => { known(store); return memory[store].get(id) || null; };
export const all = (store) => { known(store); return [...memory[store].values()].sort((a, b) => when(a) < when(b) ? -1 : when(a) > when(b) ? 1 : a.id < b.id ? -1 : 1); };   // oldest first
export const waiting = () => queue.length;

// Ask the phone not to clear our data when space runs low. Browsers say yes more often once the app is on the home screen.
export async function keepForGood() { try { return (await navigator.storage.persisted()) || (await navigator.storage.persist()); } catch (e) { return false; } }

// If the app is open twice, the other copy reads the log again after this one saves.
export const onOtherCopy = (fn) => listeners.push(fn);
globalThis.addEventListener?.("storage", async (e) => { if (e.key === PREFIX + "stamp" && db && !queue.length) { await loadAll().catch(() => {}); listeners.forEach((fn) => fn()); } });

// Swaps the whole log for another one, all or nothing. If the write fails, what was there stays there.
// Only "Delete everything" and restoring a backup use this.
export async function replaceLog(lists = {}) {
  await flush(); const next = Object.fromEntries(NAMES.map((n) => [n, (lists[n] || []).filter((r) => !problems(STORES[n], r).length)]));
  if (db) await new Promise((yes, no) => {
    const tx = db.transaction(NAMES, "readwrite", { durability: "strict" });
    for (const n of NAMES) { const box = tx.objectStore(n); box.clear(); for (const r of next[n]) box.put(r); }
    tx.oncomplete = yes; tx.onabort = tx.onerror = () => no(tx.error);
  });
  queue = db ? [] : NAMES.flatMap((n) => next[n].map((r) => ({ store: n, id: r.id, record: r })));
  if (!saveQueue()) throw new Error("no room");
  edits++; for (const n of NAMES) memory[n] = new Map(next[n].map((r) => [r.id, r]));
  write("stamp", String(Date.now()));
}
export const wipeLog = () => replaceLog({});

// Lets go of the database so it can be deleted. Nothing can be saved after this until the app starts again.
export async function closeLog() { queue = []; remove("queue"); try { await flushing; } catch (e) {} queue = []; for (const n of NAMES) memory[n].clear(); db?.close(); db = null; remove("queue"); }

// One spare box, used for the copy made just before a restore.
export async function keepCopy(text) {
  if (!db) return write("undo", text);
  try { const tx = db.transaction(KEEP, "readwrite"), box = tx.objectStore(KEEP); text === null ? box.delete("undo") : box.put({ id: "undo", text }); await new Promise((yes, no) => { tx.oncomplete = yes; tx.onabort = tx.onerror = () => no(tx.error); }); return true; } catch (e) { return false; }
}
export async function keptCopy() {
  if (!db) return readJSON("undo") ? JSON.stringify(readJSON("undo")) : null;
  try { return (await wait(db.transaction(KEEP, "readonly").objectStore(KEEP).get("undo")))?.text || null; } catch (e) { return null; }
}
