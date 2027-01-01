// A stand-in for a phone's localStorage, so the stores can be tested without a browser.
export function phone(start = {}) {
  const m = new Map(Object.entries(start));
  globalThis.localStorage = {
    get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => void m.set(k, String(v)), removeItem: (k) => void m.delete(k), clear: () => m.clear(),
  };
  return m;
}
