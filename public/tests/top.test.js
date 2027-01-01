// The woman's sports top: it still fits the shared figure's drawing code, and it changes nothing but the part of her it covers.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { realFigure } from "./helpers.js";
import { dressed, measure, smooth } from "../js/top.js";

test("every line the top swaps is still in the shared figure", async () => {
  const code = await readFile(new URL("../../js/figure3d.js", import.meta.url), "utf8"), part = (name) => code.match(new RegExp(`const ${name} = \`([^]*?)\`;`))[1], vert = part("SKIN_VS"), frag = part("BODY_FS"), made = dressed(vert, frag);
  assert.ok(made, "js/figure3d.js has changed, so public/js/top.js needs its lines matched up again. Until then the app shows the simple top."); assert.match(made[0], /in vec4 aQ/); assert.match(made[1], /topCut\(vQ,vM\)/); assert.ok(!/uTop>\.5&&abs/.test(made[1]), "the old top has gone");
  assert.equal(made[1].match(/void main/g).length, 1); assert.equal(dressed(vert, frag.replace("mk.x*=grn;", "")), null, "a line that's missing leaves the old top in place");
});

test("easing the cloth only touches what's under it", async () => {
  const mod = await realFigure(), W = mod.Body3D.builds.woman, man = mod.Body3D.base.pos.slice(), was = W.pos.slice(), { place, way } = measure(mod, W); let moved = 0, most = 0;
  for (let i = 0; i < W.n; i++) {
    const d = Math.hypot(...[0, 1, 2].map((c) => W.pos[i * 3 + c] - was[i * 3 + c])), [x, y, z] = was.subarray(i * 3, i * 3 + 3); most = Math.max(most, d); if (d > 1e-6) { moved++; assert.ok(Math.abs(x) < 1.9 && y > 3.4 && y < 7 && z > -0.7, `moved ${[x, y, z]}`); }
    assert.ok(Math.abs(Math.hypot(...way.subarray(i * 3, i * 3 + 3)) - 1) < 1e-3); assert.ok(Number.isFinite(place[i * 4]) && place[i * 4 + 3] === W.pos[i * 3]);
  }
  assert.ok(moved > 50 && moved < 900, `${moved} points`); assert.ok(most > 0.02 && most < 0.5, `furthest ${most}`); assert.deepEqual(mod.Body3D.base.pos, man);
  // points that meet on the skin still meet, so no gaps open up
  const spots = new Map(); for (let i = 0; i < W.n; i++) { const k = [0, 1, 2].map((c) => Math.round(was[i * 3 + c] * 500)).join(), now = [...W.pos.subarray(i * 3, i * 3 + 3)]; if (spots.has(k)) spots.get(k).forEach((v, c) => assert.ok(Math.abs(v - now[c]) < 0.005)); else spots.set(k, now); }
  const pos = was.slice(), nor = W.nor.slice(); smooth({ ...W, pos }, nor); assert.ok([...pos].every(Number.isFinite) && [...nor].every(Number.isFinite));
});
