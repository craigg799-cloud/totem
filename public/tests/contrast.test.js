// Every colour that carries words has to be easy to read on everything it sits on, in both looks. 4.5 to 1 is the line for text, 3 to 1 for edges and icons.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const css = readFileSync(new URL("../app.css", import.meta.url), "utf8"), vars = (block) => Object.fromEntries([...block.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
const light = vars(css.match(/^:root \{[^}]+\}/m)[0]), dark = { ...light, ...vars(css.match(/^:root\[data-look=dark\] \{[^}]+\}/m)[0]) }, auto = { ...light, ...vars(css.match(/prefers-color-scheme: dark\) \{ :root:not\(\[data-look=light\]\) \{([^}]+)\}/)[1]) };
const lum = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }, ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const TEXT = [["ink", ["page", "card", "card-2"]], ["ink-2", ["page", "card", "card-2"]], ["accent", ["page", "card"]], ["warn", ["page", "card"]], ["on-accent", ["accent"]], ["on-pick", ["pick"]], ["on-gold", ["gold"]], ["dock-ink", ["dock", "dock-2"]], ["dock-ink-2", ["dock"]]], EDGES = [["strong", ["page", "card"]], ["accent", ["page", "card"]]];
test("words are easy to read, light and dark", () => { for (const [look, v] of Object.entries({ light, dark })) for (const [list, least] of [[TEXT, 4.5], [EDGES, 3]]) for (const [a, on] of list) for (const b of on) assert.ok(ratio(v[a], v[b]) >= least, `${look}: ${a} on ${b} is ${ratio(v[a], v[b]).toFixed(2)}`); });
test("following the phone's dark setting looks the same as choosing dark", () => assert.deepEqual(auto, dark));
