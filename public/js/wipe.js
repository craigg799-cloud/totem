// "Delete everything". It takes away every saved setting, the whole log and the offline files that belong to this app, and nothing else on the phone.
import { CACHE_PREFIX, DB_NAME, keys, remove } from "./keys.js";
import { closeLog } from "./log.js";

export async function deleteEverything() {
  await closeLog();
  for (const k of keys()) remove(k);
  try { await new Promise((done) => { const r = indexedDB.deleteDatabase(DB_NAME); r.onsuccess = r.onerror = r.onblocked = done; setTimeout(done, 3000); }); } catch (e) {}
  try { for (const k of await caches.keys()) if (k.startsWith(CACHE_PREFIX)) await caches.delete(k); } catch (e) {}
  try { const r = await navigator.serviceWorker?.getRegistration(); if (r && new URL(r.scope).pathname === new URL("./", location.href).pathname) await r.unregister(); } catch (e) {}
  for (const k of keys()) remove(k);                       // anything a last save put back while the database closed
  return keys().length === 0;
}
