// The posture scan's own files: Google's body-tracking engine and its model. They're about 16 MB, so they wait until someone opens the scan, then stay on the phone and work with no signal.
// They live in a store of their own, named after what's in them, so a new version of the app never fetches them twice. sw.js looks after that.
import { CACHE_PREFIX } from "../keys.js";
import { PACK } from "./pack.js";

export const fileAt = (name) => new URL(`scan/${name}`, document.baseURI).href;
const store = (pack) => caches.open(`${CACHE_PREFIX}scan-${pack.v}`), TYPES = { js: "text/javascript", wasm: "application/wasm" }, hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
export const megabytes = (pack = PACK) => Math.round(pack.files.reduce((n, [, size]) => n + size, 0) / 1e6);
// What still has to be downloaded. Everything, if this browser can't keep files.
export async function missing(pack = PACK) { try { const box = await store(pack), out = []; for (const f of pack.files) if (!(await box.match(fileAt(f[0])))) out.push(f); return out; } catch (e) { return pack.files; } }
// Fetches what's missing and keeps it, as long as each file is exactly the one it should be. share runs from 0 to 1.
export async function fetchPack(onShare = () => {}, { signal, pack = PACK } = {}) {
  const todo = await missing(pack), all = todo.reduce((n, [, size]) => n + size, 0); let got = 0;
  for (const [name, size, sum] of todo) {
    const r = await fetch(fileAt(name), { signal }); if (!r.ok) throw new Error(`${name}: ${r.status}`); const parts = [], from = r.body.getReader(); let n = 0;
    for (;;) { const { done, value } = await from.read(); if (done) break; parts.push(value); n += value.length; got += value.length; onShare(Math.min(1, got / all)); }
    const file = new Blob(parts, { type: TYPES[name.split(".").pop()] || "application/octet-stream" }); if (n !== size || hex(await crypto.subtle.digest("SHA-256", await file.arrayBuffer())) !== sum) throw new Error(`${name} didn't arrive in one piece`);
    try { await (await store(pack)).put(fileAt(name), new Response(file)); } catch (e) { /* no room, or a private window: the scan still works today, it just downloads again next time */ }
  }
}
