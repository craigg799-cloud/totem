import { readFile } from "node:fs/promises";
// A stand-in for a phone's localStorage, so the stores can be tested without a browser.
export function phone(start = {}) {
  const m = new Map(Object.entries(start));
  globalThis.localStorage = {
    get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => void m.set(k, String(v)), removeItem: (k) => void m.delete(k), clear: () => m.clear(),
  };
  return m;
}
// A professional's name and the day they signed, or a blank while the words still wait for one. tools/sign_off.py writes both.
export const nameOrBlank = (s) => s.checkedBy === "" || (s.checkedBy.trim().split(/\s+/).length > 1 && /^\d{4}-\d\d-\d\d$/.test(s.checkedOn));
// The real figure off the disk, with its pictures left out, for measuring bodies without a browser.
export async function realFigure() {
  globalThis.Image ||= class { decode() {} width = 1024; height = 4096; }; globalThis.document ||= { createElement: () => ({ getContext: () => ({ drawImage() {}, getImageData: () => ({ data: new Uint8Array(1024 * 4096 * 4) }) }) }) };
  globalThis.fetch = async (f) => { const name = f.replace("body/", ""), dir = name.startsWith("shape") ? "../body/" : "../../body/", b = await readFile(new URL(dir + name, import.meta.url)); return { ok: true, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; };
  const mod = await import("../../js/figure3d.js"), files = await mod.fetchBody("body/"), base = (mod.Body3D.base = await mod.loadBody(files)); mod.Body3D.builds.woman = await mod.buildOf(base, files, "woman"); return mod;
}
