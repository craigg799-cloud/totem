// Reshapes the bronze figure to someone's numbers. The shapes blend between light, average, heavy and muscular bodies for men and for women,
// then the waist, hips and chest are eased to match the tape. Everything here is sums on lists of points: no photos, and nothing leaves the phone.
// The extra shapes come from MakeHuman's body targets, released under CC0 1.0.
const DIR = "body/", MESH_CM = 175.2, AIR = 1.5;                                // the figure stands 175.2 cm tall, 1 unit is 10 cm, and lungs hold some air
let kit = null;
// How far each point of the skin moves for one shape, packed small in its file.
async function unpack(buf, k, n) { const raw = new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer()), a = new Float32Array(n * 3); for (let c = 0; c < 3; c++) { let p = 0; for (let i = 0; i < n; i++) { const z = (raw[2 * c * n + i] << 8) | raw[(2 * c + 1) * n + i]; p += z & 1 ? -((z + 1) >> 1) : z >> 1; a[i * 3 + c] = p * k; } } return a; }
// mod: the shared figure module, already started.
export async function loadShapes(mod) {
  if (kit) return kit; const B = mod.Body3D.base, get = async (f) => { const r = await fetch(DIR + f); if (!r.ok) throw new Error(f); return r; }, [list, own] = await Promise.all(["shapes.json", "body.json"].map(async (f) => (await get(f)).json())), one = async (file, s) => ({ a: await unpack(await (await get(file)).arrayBuffer(), s.k, B.n), b: s.b, g: s.g });
  const names = Object.keys(list), [avg, woman, ...got] = await Promise.all([one("build-start.bin", own.shapes.start), one("build-woman.bin", own.shapes.woman), ...names.map((k) => one(`shape-${k}.bin`, list[k]))]), S = Object.fromEntries(names.map((k, i) => [k, got[i]])), set = (x, avg, big) => ({ avg, big, fat: S[x + "-fat"], slim: S[x + "-slim"], soft: S[x + "-soft"].a, thick: S[x + "-thick"].a });
  return (kit = makeKit(B, { male: set("m", avg, { a: new Float32Array(B.pos.length), b: B.bones.map((x) => x.h), g: B.grip }), female: set("f", S["f-avg"], woman) }));
}

// B: the base body. sets: for each sex, four shapes as moves away from it ({ a: moves, b: joints, g: grips }), and two moves of their own:
// soft takes the sculpted muscle lines off, and thick puts everything a bit further from its bone.
export function makeKit(B, sets) {
  const weld = new Map(), id = new Int32Array(B.n); for (let i = 0; i < B.n; i++) { const k = `${Math.round(B.pos[i * 3] * 500)},${Math.round(B.pos[i * 3 + 1] * 500)},${Math.round(B.pos[i * 3 + 2] * 500)}`; if (!weld.has(k)) weld.set(k, weld.size); id[i] = weld.get(k); }
  const arms = new Set(B.bones.map((b, i) => (/^(ua|fa|fb|hand|sho)/.test(b.n) ? i : -1))), torso = new Float32Array(B.n); for (let i = 0; i < B.n; i++) { let t = 1; for (let k = 0; k < 4; k++) if (arms.has(B.bi[i * 4 + k]) || /^(shin|foot|toe)/.test(B.bones[B.bi[i * 4 + k]].n)) t -= B.bw[i * 4 + k] / 255; torso[i] = Math.max(0, t); }
  const part = (re) => { const has = B.bones.map((b) => re.test(b.n)), out = new Float32Array(B.n); for (let i = 0; i < B.n * 4; i++) if (has[B.bi[i]]) out[i >> 2] += B.bw[i] / 255; return out; };
  return { B, sets, id, welds: weld.size, torso, arm: part(/^ua/), thigh: part(/^thigh/), bn: B.bn };
}
// w: { m, f, s, soft, thick } how far towards muscular, heavy, light, smooth and thick. tape: how much to ease the waist, hips, chest, neck, arms and thighs, 1 is untouched.
export function shape(K, sex, { m = 0, f = 0, s = 0, soft = 0, thick = 0, tape = {} }, out) {
  const { B, sets, torso, bn } = K, { avg, big, fat, slim, soft: a4, thick: a5 } = sets[sex], c = [1 - m - f - s, m, f, s], L = [avg, big, fat, slim], N = B.pos.length, pos = out?.pos || new Float32Array(N), [a0, a1, a2, a3] = L.map((x) => x.a), [c0, c1, c2, c3] = c;
  for (let i = 0; i < N; i++) pos[i] = B.pos[i] + c0 * a0[i] + c1 * a1[i] + c2 * a2[i] + c3 * a3[i] + soft * a4[i] + thick * a5[i];
  for (const limb of ["arm", "thigh"]) if (tape[limb] && Math.abs(tape[limb] - 1) > 1e-4) { const w = K[limb], by = (tape[limb] - 1) * 4; for (let i = 0; i < B.n; i++) if (w[i]) for (let c = i * 3; c < i * 3 + 3; c++) pos[c] += a5[c] * w[i] * by; }
  const mix = (get) => [0, 1, 2].map((k) => L.reduce((n, x, i) => n + c[i] * get(x)[k], 0)), own = (i) => L.every((x) => x.b[i]), bones = B.bones.map((b, i) => ({ ...b, h: own(i) ? mix((x) => x.b[i]) : b.h })), grip = { L: mix((x) => x.g.L), R: mix((x) => x.g.R) };
  for (let i = 0; i < bones.length; i++) if (!own(i)) { const q = bones[B.bones[i].p].h, was = B.bones[B.bones[i].p].h; bones[i].h = B.bones[i].h.map((v, k) => v - was[k] + q[k]); }          // toes follow their foot
  const at = levels(bones, bn), ease = Object.entries(tape).filter(([k, v]) => at[k] && Math.abs(v - 1) > 1e-4).map(([k, v]) => [at[k].y, at[k].wide, v - 1, at[k].z]);
  if (ease.length) for (let i = 0; i < B.n; i++) { const t = torso[i]; if (!t) continue; const y = pos[i * 3 + 1]; let g = 0, z = 0; for (const [y0, wide, by, z0] of ease) { const e = by * Math.exp(-(((y - y0) / wide) ** 2)); g += e; z += Math.abs(e) * z0; } if (!g) continue; g *= t; const zc = z / ease.reduce((n, [y0, wide, by]) => n + Math.abs(by * Math.exp(-(((y - y0) / wide) ** 2))), 1e-9); pos[i * 3] *= 1 + g; pos[i * 3 + 2] = zc + (pos[i * 3 + 2] - zc) * (1 + g); }
  return { pos, bones, grip };
}
// Where the tape goes: y is the height, wide is how far the easing spreads up and down, z is the middle of the body there.
function levels(bones, bn) { const y = (k) => bones[bn[k]].h[1], up = y("hips") + (y("spC") - y("hips")) * 0.42; return { waist: { y: up, wide: 1.5, z: 0.1 }, hips: { y: y("thighL") - 0.5, wide: 1.5, z: -0.35 }, chest: { y: y("spC") + 0.55, wide: 1.3, z: 0 }, neck: { y: y("neck") * 0.45 + y("head") * 0.55, wide: 0.45, z: 0.1 } }; }
export function litres({ idx }, pos) { let v = 0; for (let q = 0; q < idx.length; q += 3) { const a = idx[q] * 3, b = idx[q + 1] * 3, c = idx[q + 2] * 3; v += pos[a] * (pos[b + 1] * pos[c + 2] - pos[b + 2] * pos[c + 1]) - pos[a + 1] * (pos[b] * pos[c + 2] - pos[b + 2] * pos[c]) + pos[a + 2] * (pos[b] * pos[c + 1] - pos[b + 1] * pos[c]); } return v / 6; }
// A tape measure round the body, in units: through the point c, square to n, and only round the part in sel. A tape pulls straight across hollows, so it's the length round the outside.
export function ring({ B: { idx } }, pos, c, n, sel) {
  const l = Math.hypot(...n), [nx, ny, nz] = n.map((v) => v / l), u = Math.abs(ny) > 0.9 ? [1, 0, 0] : [-nz, 0, nx], ul = Math.hypot(...u), [ux, uy, uz] = [u[0] - nx * (u[0] * nx + u[1] * ny + u[2] * nz), u[1] - ny * (u[0] * nx + u[1] * ny + u[2] * nz), u[2] - nz * (u[0] * nx + u[1] * ny + u[2] * nz)].map((v) => v / ul), v = [ny * uz - nz * uy, nz * ux - nx * uz, nx * uy - ny * ux], at = (i) => (pos[i * 3] - c[0]) * nx + (pos[i * 3 + 1] - c[1]) * ny + (pos[i * 3 + 2] - c[2]) * nz, pts = [];
  for (let q = 0; q < idx.length; q += 3) { const t = [idx[q], idx[q + 1], idx[q + 2]]; if (sel[t[0]] < 0.6 || sel[t[1]] < 0.6 || sel[t[2]] < 0.6) continue; const d = t.map(at); if ((d[0] > 0) === (d[1] > 0) && (d[1] > 0) === (d[2] > 0)) continue;
    for (const [i, j] of [[0, 1], [1, 2], [2, 0]]) if (d[i] * d[j] < 0) { const k = d[i] / (d[i] - d[j]), p = [0, 1, 2].map((a) => pos[t[i] * 3 + a] + (pos[t[j] * 3 + a] - pos[t[i] * 3 + a]) * k - c[a]); pts.push([p[0] * ux + p[1] * uy + p[2] * uz, p[0] * v[0] + p[1] * v[1] + p[2] * v[2]]); } }
  if (pts.length < 8) return 0; pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = (list) => { const h = []; for (const p of list) { while (h.length > 1 && turn(h.at(-2), h.at(-1), p) <= 0) h.pop(); h.push(p); } h.pop(); return h; }, hull = [...half(pts), ...half([...pts].reverse())];
  return hull.reduce((n, p, i) => { const q = hull[(i + 1) % hull.length]; return n + Math.hypot(p[0] - q[0], p[1] - q[1]); }, 0);
}
const MEASURED = ["waist", "hips", "chest", "neck", "arm", "thigh"];
export function girth(K, X, what = MEASURED) {
  const at = levels(X.bones, K.bn), h = (k) => X.bones[K.bn[k]].h, round = (y) => ring(K, X.pos, [0, y, 0], [0, 1, 0], K.torso), limb = (from, to, k, sel) => { const a = h(from), d = h(to).map((v, i) => v - a[i]); return ring(K, X.pos, a.map((v, i) => v + d[i] * k), d, sel.map((v, i) => (X.pos[i * 3] > 0 ? v : 0))); };
  const ways = { waist: () => round(at.waist.y), hips: () => Math.max(...[0.2, 0.6, 1].map((o) => round(h("thighL")[1] - o))), chest: () => round(at.chest.y), neck: () => round(at.neck.y), arm: () => limb("uaL", "faL", 0.55, K.arm), thigh: () => limb("thighL", "shinL", 0.3, K.thigh) };
  return Object.fromEntries(what.map((k) => [k, ways[k]()]));
}

// Average and muscular bodies in the kit stand for these amounts of muscle for height.
const MUSCLE = { male: { avg: 19.8, big: 26.6 }, female: { avg: 16.1, big: 18.4 } }, MOST = { f: 1.25, s: 1.5, thick: 2.4, thin: 0.9 }, SOFT = { male: [9, 19], female: [17, 27] }, USUAL = { male: 4.4, female: 6.6 };
// Bigger bodies carry more muscle just to move themselves, so some of theirs says "bigger", not "more muscular".
const muscle = (sex, { ffmi, fatPct }) => { const M = MUSCLE[sex], extra = Math.max(0, (ffmi * fatPct) / (100 - fatPct) - USUAL[sex]), m = (ffmi - 0.2 * extra - M.avg) / (M.big - M.avg); return Math.max(extra > 2 ? -0.15 : -0.4, Math.min(sex === "male" ? 1.1 : 1.6, m)); };
const litresFor = (kg, fatPct) => kg * (fatPct / 100 / 0.9 + (1 - fatPct / 100) / 1.1) + AIR;
// Finds the blend whose weight matches, then eases it to the tape numbers there are. body: { kg, fatPct, ffmi } from engine/physique.js.
export function fit(K, sex, heightCm, body, tapeCm = {}, keep = {}) {
  const k = heightCm / MESH_CM, want = litresFor(body.kg, body.fatPct) / k ** 3, m = muscle(sex, body), [a, b] = SOFT[sex], soft = Math.max(0, Math.min(1, (body.fatPct - a) / (b - a))) * (sex === "male" ? 1 + 1.3 * Math.max(0, m) : 1), tape = { ...keep }; let w, X = {};
  // one dial from light to heavy: past the heavy body in the kit, everything just gets thicker
  const size = (x) => { w = { m, f: Math.max(0, Math.min(MOST.f, x)), s: Math.max(0, -x), soft, thick: x > MOST.f ? x - MOST.f : Math.min(0, x + MOST.s), tape }; w.s = Math.min(MOST.s, w.s); X = shape(K, sex, w, X); return litres(K.B, X.pos); };
  for (let round = 0; round < 9; round++) {
    let lo = -MOST.s - MOST.thin, hi = MOST.f + MOST.thick, a = size(lo) - want, b = size(hi) - want, x = a > 0 ? lo : b < 0 ? hi : 0;       // too light or too heavy for the kit: the nearest it can do
    if (a <= 0 && b >= 0) for (let i = 0; i < 12; i++) { x = lo + ((hi - lo) * -a) / (b - a); const v = size(x) - want; if (Math.abs(v) < 0.05) break; v < 0 ? ((lo = x), (a = v)) : ((hi = x), (b = v)); } size(x); const g = girth(K, X, MEASURED.filter((t) => tapeCm[t])); let off = 0;
    for (const t in g) if (g[t]) { const r = tapeCm[t] / (g[t] * 10 * k); tape[t] = Math.max(0.72, Math.min(1.35, (tape[t] ?? 1) * r)); off = Math.max(off, Math.abs(r - 1)); } if (off < 0.004) break;
  }
  const g = girth(K, X); return { ...w, tape: { ...tape }, kg: body.kg, cm: Object.fromEntries(MEASURED.map((t) => [t, g[t] * 10 * k])), litres: litres(K.B, X.pos) * k ** 3, wanted: want * k ** 3 };
}
// How sharply the muscles show: clear when lean, soft when not.
export const definition = (sex, fatPct, m) => { const x = fatPct - (sex === "male" ? 0 : 8), d = x <= 9 ? 1.05 : x <= 19 ? 1.05 - 0.08 * (x - 9) : Math.max(0.1, 0.25 - 0.015 * (x - 19)); return d * (0.75 + 0.25 * Math.max(0, Math.min(1, m))); };

// How far out the arms hang so the hands clear the hips.
export const reach = (K, { pos, bones }) => { const y = bones[K.bn.thighL].h[1]; let w = 0; for (let i = 0; i < K.B.n; i++) if (K.torso[i] > 0.8 && Math.abs(pos[i * 3 + 1] - y + 0.6) < 0.9) w = Math.max(w, Math.abs(pos[i * 3])); return Math.max(0, w - 1.9); };
// Normals for the new skin, shared across its seams.
export function normals(K, pos, out) {
  const { idx, n } = K.B, { id, welds } = K, acc = new Float32Array(welds * 3), nor = out || new Float32Array(n * 3);
  for (let q = 0; q < idx.length; q += 3) { const a = idx[q] * 3, b = idx[q + 1] * 3, c = idx[q + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const v of [id[idx[q]], id[idx[q + 1]], id[idx[q + 2]]]) { acc[v * 3] += x; acc[v * 3 + 1] += y; acc[v * 3 + 2] += z; } }
  for (let i = 0; i < n; i++) { const v = id[i] * 3, l = Math.hypot(acc[v], acc[v + 1], acc[v + 2]) || 1; nor[i * 3] = acc[v] / l; nor[i * 3 + 1] = acc[v + 1] / l; nor[i * 3 + 2] = acc[v + 2] / l; } return nor;
}
// In between two blends, for the slider.
export const between = (a, b, t) => { const mix = (x, y) => x + (y - x) * t, keys = new Set([...Object.keys(a.tape || {}), ...Object.keys(b.tape || {})]); return { m: mix(a.m, b.m), f: mix(a.f, b.f), s: mix(a.s, b.s), soft: mix(a.soft, b.soft), thick: mix(a.thick, b.thick), bump: mix(a.bump ?? 1, b.bump ?? 1), tape: Object.fromEntries([...keys].map((k) => [k, mix(a.tape?.[k] ?? 1, b.tape?.[k] ?? 1)])) }; };
