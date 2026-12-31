/* TOTEM figure: one realistic body, any angle, any pose, lit muscle by muscle. WebGL 2, no libraries, works offline.
   Base shape: MakeHuman base mesh and targets (makehumancommunity.org), released under CC0 1.0. Muscles, clothes and hair sculpted for TOTEM.

     import { fetchBody, Body3D, makeFigure, drawFigure, touchFigure, Mover } from "./figure3d.js";
     await Body3D.start(await fetchBody("body/"));
     const hits = drawFigure(ctx, makeFigure(), { x: 180, y: 8, h: 480, turn: -20, light: { chest: 1, quads: .5 }, plan: { lats: 1 } });
     const muscle = touchFigure(hits, tapX, tapY);              // "chest", "quads" ... or ""
     new Mover(canvas, "goblet-squat", { light: { quads: 1 } });  // the body does the lift
     Body3D.scheme = "stone";                                   // "night", "stone" or "era"                                  */
/* TOTEM body engine. One realistic figure, any pose, lit muscle by muscle. WebGL2, no libraries, works offline.
   Units: 1 = 10 cm. x is the figure's left, y is up, z is forwards. */
const M3 = {
  I: [1, 0, 0, 0, 1, 0, 0, 0, 1],
  mul(a, b) { const o = new Array(9); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]; return o; },
  v(m, v) { return [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]]; },
  t(m) { return [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]]; },
  axis(ax, deg) { const [x, y, z] = V.n(ax), a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), k = 1 - c; return [c + x * x * k, x * y * k - z * s, x * z * k + y * s, y * x * k + z * s, c + y * y * k, y * z * k - x * s, z * x * k - y * s, z * y * k + x * s, c + z * z * k]; },
  euler(p, y, r) { return M3.mul(M3.axis([0, 1, 0], y), M3.mul(M3.axis([1, 0, 0], p), M3.axis([0, 0, 1], r))); },   // pitch (nod), yaw (turn), roll (lean)
  between(a, b) { a = V.n(a); b = V.n(b); const v = V.x(a, b), c = V.d(a, b); if (c < -.9999) return M3.axis(V.x(a, [1, .1, 0]), 180); const k = 1 / (1 + c); return [1 - k * (v[1] * v[1] + v[2] * v[2]), k * v[0] * v[1] - v[2], k * v[0] * v[2] + v[1], k * v[0] * v[1] + v[2], 1 - k * (v[0] * v[0] + v[2] * v[2]), k * v[1] * v[2] - v[0], k * v[0] * v[2] - v[1], k * v[1] * v[2] + v[0], 1 - k * (v[0] * v[0] + v[1] * v[1])]; },
  part(m, t) { const c = Math.max(-1, Math.min(1, (m[0] + m[4] + m[8] - 1) / 2)), a = Math.acos(c) * 180 / Math.PI; return a < .05 ? M3.I : M3.axis([m[7] - m[5], m[2] - m[6], m[3] - m[1]], a * t); },
  frame(a, h) { const x = V.n(a), y = V.n(V.s(h, V.k(x, V.d(h, x)))), z = V.x(x, y); return [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]]; },
};
const V = { a: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], s: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], k: (a, k) => [a[0] * k, a[1] * k, a[2] * k], d: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], x: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l: (a) => Math.hypot(a[0], a[1], a[2]), n: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, m: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t] };
const M4 = {
  mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
  persp(f, asp, n, r, ox = 0, oy = 0) { const t = 1 / Math.tan(f * Math.PI / 360); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, ox, oy, (r + n) / (n - r), -1, 0, 0, 2 * r * n / (n - r), 0]); },
  ortho(w, h, n, f) { return new Float32Array([1 / w, 0, 0, 0, 0, 1 / h, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]); },
  look(e, c, u) { const z = V.n(V.s(e, c)), x = V.n(V.x(u, z)), y = V.x(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.d(x, e), -V.d(y, e), -V.d(z, e), 1]); },
};

/* ---------- the figure ---------- */
const unb64 = (s) => typeof s === "string" ? Uint8Array.from(atob(s), (c) => c.charCodeAt(0)) : new Uint8Array(s);
async function pixels(src) { const im = new Image(), u = typeof src === "string" ? "data:image/webp;base64," + src : URL.createObjectURL(new Blob([src], { type: "image/webp" })); im.src = u; await im.decode(); const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0); if (typeof src !== "string") URL.revokeObjectURL(u); return x.getImageData(0, 0, c.width, c.height).data; }
/* toes that bend: two more joints worked out from the feet, so the body's own files stay as they are */
function addToes(n, pos, bi, bw, bones, bn) {
  for (const s of ["L", "R"]) { const f = bn["foot" + s], t = bones.length, sg = s === "L" ? 1 : -1; bones.push({ n: "toe" + s, p: f, h: [1.96 * sg, -7.9, 1.58] }); bn["toe" + s] = t;
    for (let i = 0; i < n; i++) { const x = pos[i * 3] * sg, z = pos[i * 3 + 2]; if (x < 1 || z < 1.3 || pos[i * 3 + 1] > -7.4) continue; const q = Math.max(0, Math.min(1, (z + .17 * (x - 1.96) - 1.4) / .36)), w = q * q * (3 - 2 * q); let a = -1, e = -1; for (let k = 0; k < 4; k++) { const j = i * 4 + k; if (bi[j] === f && bw[j] && a < 0) a = j; else if (e < 0 || bw[j] < bw[e]) e = j; } if (a < 0 || !w) continue; const all = bw[a] + bw[e]; bi[e] = t; bw[e] = Math.round(all * w); bw[a] = all - bw[e]; } }
}
async function loadBody(D) {
  const raw = new Uint8Array(await new Response(new Blob([unb64(D.mesh)]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer()), m = D.meta, n = m.n, nt = m.ni / 3; let o = 0;
  const wide = (N, sum) => { const a = new Uint16Array(N); let p = 0; for (let i = 0; i < N; i++) { const z = raw[o + i] << 8 | raw[o + N + i], d = z & 1 ? -((z + 1) >> 1) : z >> 1; a[i] = p = sum ? (p + d) & 65535 : d & 65535; } o += 2 * N; return a; };
  const thin = (N) => { const a = new Uint8Array(N); let p = 0; for (let i = 0; i < N; i++) { const z = raw[o + i]; a[i] = p = (p + (z & 1 ? -((z + 1) >> 1) : z >> 1)) & 255; } o += N; return a; };
  const P = [0, 1, 2].map(() => wide(n, 1)), T = [0, 1].map(() => wide(n, 1)), Q = [0, 1, 2].map(() => thin(n)), B = [0, 1, 2, 3].map(() => thin(n)), W = [0, 1, 2].map(() => thin(n)), I0 = wide(nt, 1), I1 = wide(nt * 2, 0);
  const pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), nor = new Float32Array(n * 3), bi = new Uint8Array(n * 4), bw = new Uint8Array(n * 4), idx = new Uint16Array(nt * 3);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { pos[i * 3 + k] = m.lo[k] + (m.hi[k] - m.lo[k]) * P[k][i] / 65535; nor[i * 3 + k] = (Q[k][i] << 24 >> 24) / 127; } uv[i * 2] = T[0][i] / 65535; uv[i * 2 + 1] = T[1][i] / 65535; for (let k = 0; k < 4; k++) bi[i * 4 + k] = B[k][i]; bw[i * 4] = W[0][i]; bw[i * 4 + 1] = W[1][i]; bw[i * 4 + 2] = W[2][i]; bw[i * 4 + 3] = 255 - W[0][i] - W[1][i] - W[2][i]; }
  for (let i = 0; i < nt; i++) { idx[i * 3] = I0[i]; idx[i * 3 + 1] = I0[i] + I1[i * 2]; idx[i * 3 + 2] = I0[i] + I1[i * 2 + 1]; }
  const [s, d] = await Promise.all([pixels(D.surf), pixels(D.ids)]), S = 1024, surf = new Uint8Array(S * S * 4), ids = new Uint8Array(S * S);
  for (let i = 0; i < S * S; i++) { surf[i * 4] = s[i * 4]; surf[i * 4 + 1] = s[(i + S * S) * 4]; surf[i * 4 + 2] = s[(i + 2 * S * S) * 4]; surf[i * 4 + 3] = s[(i + 3 * S * S) * 4]; ids[i] = d[i * 4]; }
  const mus = new Uint8Array(n); for (let i = 0; i < n; i++) mus[i] = ids[Math.min(S - 1, uv[i * 2 + 1] * S | 0) * S + Math.min(S - 1, uv[i * 2] * S | 0)] & 63;
  const bones = m.bones.slice(), bn = {}; bones.forEach((b, i) => { bn[b.n] = i; }); addToes(n, pos, bi, bw, bones, bn);
  return { n, idx, pos, uv, nor, bi, bw, surf, ids, mus, bones, bn, grip: m.grip, fist: m.fist, names: D.muscles, palms: readPalms(D.palms) };   // names[k] = [muscle, group] for label k+1
}

/* normals for a changed shape, shared across the seams of the skin map */
function freshNormals(B, pos) {
  const key = new Map(), id = new Int32Array(B.n), acc = []; for (let i = 0; i < B.n; i++) { const k = `${Math.round(B.pos[i * 3] * 500)},${Math.round(B.pos[i * 3 + 1] * 500)},${Math.round(B.pos[i * 3 + 2] * 500)}`; let j = key.get(k); if (j === undefined) { j = key.size; key.set(k, j); acc.push(0, 0, 0); } id[i] = j; } for (let q = 0; q < B.idx.length; q += 3) { const [a, b, c] = [B.idx[q] * 3, B.idx[q + 1] * 3, B.idx[q + 2] * 3], n = V.x([pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2]], [pos[c] - pos[a], pos[c + 1] - pos[a + 1], pos[c + 2] - pos[a + 2]]); for (const v of [a, b, c]) for (let k = 0; k < 3; k++) acc[id[v / 3] * 3 + k] += n[k]; } const nor = new Float32Array(B.n * 3); for (let i = 0; i < B.n; i++) { const n = V.n([acc[id[i] * 3], acc[id[i] * 3 + 1], acc[id[i] * 3 + 2]]); nor.set(n, i * 3); }
  return nor;
}
/* The hands are fists, made for bars. This is the same body with a flat palm: which = "L", "R" or "LR". */
function openHands(B, which) {
  if (!which || !B.palms) return B; B.open ||= {}; if (B.open[which]) return B.open[which];
  const { n, k, idx, d } = B.palms, pos = B.pos.slice(), wide = (s) => V.l(V.s(B.grip[s], B.bones[B.bn["hand" + s]].h)) / 1.0790;
  for (let i = 0; i < n; i++) { const v = idx[i] * 3, s = B.pos[v] > 0 ? "L" : "R"; if (!which.includes(s)) continue; for (let a = 0; a < 3; a++) pos[v + a] += d[a * n + i] * k * wide(s); }
  return B.open[which] = { ...B, pos, nor: freshNormals(B, pos), open: null, fits: null };
}
function readPalms(b) { if (!b) return null; const v = new DataView(b), n = v.getUint16(0, true); return { n, k: v.getFloat32(2, true), idx: Uint16Array.from({ length: n }, (_, i) => v.getUint16(6 + i * 2, true)), d: new Int8Array(b, 6 + n * 2, n * 3) }; }

/* another build on the same mesh: a woman's, a bigger one, or where you started. Everything else (muscle map, moves) carries over. */
async function buildOf(B, D, name, t = 1) {
  const s = D.shapes[name]; if (!s) return B; if (!s.a) { const raw = new Uint8Array(await new Response(new Blob([unb64(s.d)]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer()), n = B.n, a = s.a = new Float32Array(n * 3); for (let k = 0; k < 3; k++) { let p = 0; for (let i = 0; i < n; i++) { const z = raw[(2 * k) * n + i] << 8 | raw[(2 * k + 1) * n + i]; p += z & 1 ? -((z + 1) >> 1) : z >> 1; a[i * 3 + k] = p * s.k; } } }
  const pos = new Float32Array(B.n * 3); for (let i = 0; i < pos.length; i++) pos[i] = B.pos[i] + s.a[i] * t; const mixv = (a, b) => a.map((v, i) => v + (b[i] - v) * t);
  const nor = freshNormals(B, pos);
  return { ...B, pos, nor, bones: B.bones.map((b, i) => ({ ...b, h: s.b[i] ? mixv(b.h, s.b[i]) : V.a(mixv(B.bones[b.p].h, s.b[b.p]), V.s(b.h, B.bones[b.p].h)) })), grip: { L: mixv(B.grip.L, s.g.L), R: mixv(B.grip.R, s.g.R) }, build: name, open: null, fits: null };
}

/* ---------- posing: say where the hips, hands and feet are, the joints follow ---------- */
/* the open hand at rest: the way the fingers run, the back of the hand, and the wrist's place above the middle of the palm */
const PALM = { f: [.4365, -.5828, .6855], n: [.7852, .6187, .026], along: .6, off: .38 };
const REST_FOOT = { L: [1.9636, -7.4577, .1892], R: [-1.9636, -7.4577, .1892] };
function solvePose(B, p) {
  const want = {};
  const n = B.bones.length, R = new Array(n), H = new Array(n), b = B.bn, h = (k) => B.bones[b[k]].h;
  const put = (k, r) => { const i = b[k], q = B.bones[i].p; R[i] = r; H[i] = q < 0 ? V.a(B.bones[i].h, p.hips || [0, 0, 0]) : V.a(H[q], M3.v(R[q], V.s(B.bones[i].h, B.bones[q].h))); return H[i]; };
  const E = (a) => a ? M3.euler(a[0], a[1], a[2]) : M3.I, hip = E(p.pelvis), sp = p.spine || [0, 0, 0], sA = E([sp[0] * .3, sp[1] * .3, sp[2] * .3]), sB = E([sp[0] * .4, sp[1] * .4, sp[2] * .4]), sC = E([sp[0] * .3, sp[1] * .3, sp[2] * .3]);
  put("hips", hip); let r = M3.mul(hip, sA); put("spA", r); r = M3.mul(r, sB); put("spB", r); r = M3.mul(r, sC); put("spC", r); const chest = r, hd = p.head || [0, 0, 0]; let q = M3.mul(chest, E([hd[0] * .45, hd[1] * .4, hd[2] * .45])); put("neck", q); put("head", M3.mul(q, E([hd[0] * .55, hd[1] * .6, hd[2] * .55])));
  for (const s of ["L", "R"]) {
    const sg = s === "L" ? 1 : -1, A = p["arm" + s] || p.arm || {}, mir = (v) => v && !p["arm" + s] ? [v[0] * sg, v[1], v[2]] : v;
    const S0 = h("ua" + s), E0 = h("fa" + s), W0 = h("hand" + s), u0 = V.s(E0, S0), f0 = V.s(W0, E0), l1 = V.l(u0), l2 = V.l(f0), h0 = V.n(V.x(u0, f0)), F0 = M3.frame(u0, h0), G0 = M3.frame(f0, h0), g0 = V.s(B.grip[s], W0);
    let u, f, pole = V.n(mir(A.elbow) || [sg * .4, -.3, -1]), hx, HR = chest, S, C = M3.I, D = M3.I, Ru, Rf;
    const girdle = (dir) => { const T = M3.between(M3.v(chest, u0), dir), c = M3.part(T, A.clav ?? .14), d = M3.part(T, A.sho ?? .30), lift = M3.axis([0, 0, 1], sg * (A.shrug || 0)), back = M3.axis([0, 1, 0], sg * (A.reach || 0)); C = M3.mul(M3.mul(c, M3.mul(lift, back)), chest); D = M3.mul(d, C); put("clav" + s, C); put("sho" + s, D); put("ua" + s, D); return H[b["ua" + s]]; };
    if (A.dir || !A.at) {   // free arm: directions of upper arm and forearm, in the chest's own axes
      u = V.n(M3.v(chest, mir(A.dir || [.4, -1, -.04]))); S = girdle(u); f = V.n(M3.v(chest, mir(A.fore || A.dir || [.13, -1, .26])));
      hx = V.x(u, f); if (V.l(hx) < .08) hx = M3.v(M3.between(u0, u), h0); Ru = M3.mul(M3.frame(u, hx), M3.t(F0)); Rf = M3.mul(M3.frame(f, hx), M3.t(G0)); HR = Rf;
      if (A.bar) { const pr = (v) => V.n(V.s(v, V.k(f, V.d(v, f)))), a1 = pr(M3.v(Rf, B.fist[s])), a2 = pr(M3.v(chest, mir(A.bar))), tw = Math.atan2(V.d(V.x(a1, a2), f), V.d(a1, a2)) * 180 / Math.PI; HR = M3.mul(M3.axis(f, tw), Rf); put("ua" + s, Ru); put("fa" + s, Rf); put("fb" + s, M3.mul(M3.axis(f, tw * .5), Rf)); } else
      if (A.twist) { const t = M3.axis(f, sg * A.twist), th = M3.axis(f, sg * A.twist * .5); HR = M3.mul(t, Rf); put("ua" + s, Ru); put("fa" + s, Rf); put("fb" + s, M3.mul(th, Rf)); } else { put("ua" + s, Ru); put("fa" + s, Rf); put("fb" + s, Rf); }
      if (A.wrist) HR = M3.mul(HR, M3.euler(A.wrist[0], A.wrist[1] * sg, A.wrist[2] * sg)); put("hand" + s, HR);
    } else {   // hand on something: the fist closes round `at`, with the bar running along `bar`
      const ch = b.spC, cw = (q) => A.on === "chest" ? V.a(H[ch], M3.v(chest, V.s(q, B.bones[ch].h))) : q, at = cw(mir(A.at)), br = V.n(mir(A.bar) || [sg, 0, 0]), bar = A.on === "chest" ? M3.v(chest, br) : br; u = V.n(V.s(at, h("ua" + s))); HR = null; let wr = at, flat = null;
      if (A.palm) { const m = (v) => [v[0] * sg, v[1], v[2]], f1 = m(PALM.f), n1 = m(PALM.n), big = V.l(g0) / 1.079; flat = M3.mul(M3.frame(V.k(mir(A.palm), -1), mir(A.fingers || [0, 0, 1])), M3.t(M3.frame(n1, f1))); wr = V.s(at, M3.v(flat, V.a(V.k(f1, PALM.along * big), V.k(n1, -PALM.off * big)))); }
      for (let k = 0; k < 7; k++) {
        S = girdle(u); let to = V.s(wr, S), L = V.l(to); const mx = (l1 + l2) * .997; if (A.soft && L > mx * .9) { const q = mx * (.9 + .1 * Math.tanh((L / mx - .9) / .1)); to = V.k(to, q / L); L = q; } if (L > mx) { to = V.k(to, mx / L); L = mx; } const d = V.k(to, 1 / L), ca = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), pl = V.n(V.s(pole, V.k(d, V.d(pole, d)))); u = V.n(V.a(V.k(d, ca), V.k(pl, Math.sqrt(Math.max(0, 1 - ca * ca))))); const el = V.a(S, V.k(u, l1)); f = V.n(V.s(V.a(S, to), el));
        hx = V.x(u, f); if (V.l(hx) < .05) hx = V.x(pl, d); Ru = M3.mul(M3.frame(u, hx), M3.t(F0)); Rf = M3.mul(M3.frame(f, hx), M3.t(G0));
        let ax = M3.v(Rf, B.fist[s]); const pr = (v) => V.n(V.s(v, V.k(f, V.d(v, f)))), a1 = pr(ax); let a2 = pr(bar); let tw = Math.atan2(V.d(V.x(a1, a2), f), V.d(a1, a2)) * 180 / Math.PI; if (A.flip && Math.abs(tw) > 95) { a2 = V.k(a2, -1); tw = Math.atan2(V.d(V.x(a1, a2), f), V.d(a1, a2)) * 180 / Math.PI; }
        if (flat) { a2 = pr(M3.v(flat, B.fist[s])); tw = Math.atan2(V.d(V.x(a1, a2), f), V.d(a1, a2)) * 180 / Math.PI; A._h = M3.axis(f, tw * .5); HR = flat; want[s] = wr; continue; }
        const t = M3.axis(f, tw), half = M3.axis(f, tw * .5); HR = M3.mul(t, Rf); ax = M3.v(HR, B.fist[s]); HR = M3.mul(M3.part(M3.between(ax, V.d(ax, bar) < 0 ? V.k(bar, -1) : bar), .8), HR); wr = V.s(at, M3.v(HR, g0)); A._h = half;
      }
      S = girdle(u); put("ua" + s, Ru); put("fa" + s, Rf); put("fb" + s, M3.mul(A._h, Rf)); put("hand" + s, HR);
    }
    // leg
    const Lg = p["leg" + s] || p.leg || {}, ml = (v) => v && !p["leg" + s] ? [v[0] * sg, v[1], v[2]] : v, T0 = h("thigh" + s), K0 = h("shin" + s), N0 = h("foot" + s), t0 = V.s(K0, T0), c0 = V.s(N0, K0), a1 = V.l(t0), a2 = V.l(c0), kx = [1, 0, 0]; put("thigh" + s, hip); const J = H[b["thigh" + s]];
    const an0 = ml(Lg.at) || N0, an = Lg.on === "hips" ? V.a(H[b.hips], M3.v(hip, V.s(an0, B.bones[b.hips].h))) : an0, kp = V.n(ml(Lg.knee) || [sg * .22, 0, 1]); let to = V.s(an, J), L = V.l(to), mx = (a1 + a2) * .999; if (L > mx) { to = V.k(to, mx / L); L = mx; } const d = V.k(to, 1 / L), ca = Math.min(1, (a1 * a1 + L * L - a2 * a2) / (2 * a1 * L)), pl = V.n(V.s(kp, V.k(d, V.d(kp, d)))), tt = V.n(V.a(V.k(d, ca), V.k(pl, Math.sqrt(Math.max(0, 1 - ca * ca))))), kn = V.a(J, V.k(tt, a1)), cc = V.n(V.s(V.a(J, to), kn)), hz = V.x(pl, V.k(d, 1)), hinge = V.k(V.n(hz), V.d(hz, [1, 0, 0]) < 0 && !Lg.any ? -1 : 1);
    const RT = M3.mul(M3.frame(tt, hinge), M3.t(M3.frame(t0, kx))), RC = M3.mul(M3.frame(cc, hinge), M3.t(M3.frame(c0, kx))); put("thigh" + s, RT); put("shin" + s, RC); const ft = Lg.foot || [0, 0, 0]; const fr = M3.euler(ft[0], ft[1] * sg, ft[2] * sg); put("foot" + s, Lg.on === "hips" ? M3.mul(hip, fr) : fr); put("toe" + s, M3.mul(R[b["foot" + s]], M3.axis([1, 0, 0], -(Lg.toe || 0))));
  }
  const out = new Float32Array(n * 12); for (let i = 0; i < n; i++) { const m = R[i], t = V.s(H[i], M3.v(m, B.bones[i].h)); out.set([m[0], m[1], m[2], t[0], m[3], m[4], m[5], t[1], m[6], m[7], m[8], t[2]], i * 12); }
  return { m: out, R, H, want };
}
/* fit one position to a body. hold: the hips follow the hands when the arms are too short to reach. rest: the back, seat or thighs lie on the floor. */
function settle(B, p) {
  if (!p.hold && !p.rest) return p; const q = { ...p, hips: [...(p.hips || [0, 0, 0])] };
  for (let i = 0; i < 6; i++) { const sk = solvePose(B, q); let y = 0, z = 0;
    if (p.hold) { let n = 0; for (const s of ["L", "R"]) { const A = q["arm" + s] || q.arm; if (!A?.at || A.on) continue; const h = sk.H[B.bn["hand" + s]], got = A.palm ? h : gripAt(B, sk, s), to = A.palm ? sk.want[s] : A.at; y += to[1] - got[1]; z += to[2] - got[2]; n++; } if (n) { y /= n; z /= n; } }
    else { const own = ["hips", "spA", "spB", "spC", "thighL", "thighR"].map((n) => B.bn[n]); let lo = 99; for (let v = 0; v < B.n; v++) { if (!own.includes(B.bi[v * 4])) continue; let h = 0; for (let k = 0; k < 4; k++) { const w = B.bw[v * 4 + k] / 255, j = B.bi[v * 4 + k] * 12 + 4; if (w) h += w * (sk.m[j] * B.pos[v * 3] + sk.m[j + 1] * B.pos[v * 3 + 1] + sk.m[j + 2] * B.pos[v * 3 + 2] + sk.m[j + 3]); } if (h < lo) lo = h; } y = GY - .06 - lo; }
    q.hips[1] += y; q.hips[2] += z; if (Math.hypot(y, z) < .01) break; }
  return q;
}
const mixPose = (a, b, t) => { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const x = a[k], y = b[k]; o[k] = x === undefined ? y : y === undefined ? x : typeof x === "number" ? x + (y - x) * t : Array.isArray(x) ? x.map((v, i) => typeof v === "number" ? v + (y[i] - v) * t : v) : typeof x === "object" ? mixPose(x, y, t) : x; } return o; };
function skin(B, m) { const o = new Float32Array(B.n * 3), P = B.pos; for (let i = 0; i < B.n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; let a = 0, b = 0, c = 0; for (let k = 0; k < 4; k++) { const w = B.bw[i * 4 + k] / 255; if (!w) continue; const j = B.bi[i * 4 + k] * 12; a += w * (m[j] * x + m[j + 1] * y + m[j + 2] * z + m[j + 3]); b += w * (m[j + 4] * x + m[j + 5] * y + m[j + 6] * z + m[j + 7]); c += w * (m[j + 8] * x + m[j + 9] * y + m[j + 10] * z + m[j + 11]); } o[i * 3] = a; o[i * 3 + 1] = b; o[i * 3 + 2] = c; } return o; }

/* ---------- drawing ---------- */
const NOISE = `
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb3(vec3 p){return n3(p)*.5+n3(p*2.03+7.1)*.3+n3(p*4.1+3.7)*.2;}`;
const LIGHT = `
uniform vec3 uKey,uKeyC,uFillC,uSkyC,uGndC,uRimC,uCam,uAcc,uBase;uniform mat4 uSh;uniform highp sampler2DShadow uShT;uniform float uShOn,uExp,uFog;uniform vec3 uFogC;
float shade(vec3 w,vec3 n){if(uShOn<.5)return 1.;vec4 s=uSh*vec4(w+n*.09,1.);vec3 c=s.xyz*.5+.5;if(c.x<.01||c.y<.01||c.x>.99||c.y>.99)return 1.;c.z-=.0022;float t=1./1024.,a=0.;for(int i=0;i<4;i++){vec2 o=vec2(i&1,i>>1)*2.-1.;a+=texture(uShT,vec3(c.xy+o*t*.9,c.z));}return a*.25;}
vec3 tone(vec3 c){c*=uExp;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}`;
const SKIN_VS = `#version 300 es
precision highp float;layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec2 aT;layout(location=3)in uvec4 aI;layout(location=4)in vec4 aW;
uniform vec4 uB[78];uniform mat4 uVP;uniform mat3 uM;uniform vec3 uO;out vec3 vW,vN,vR;out vec2 vT;
void main(){vec3 p=vec3(0),n=vec3(0);for(int k=0;k<4;k++){int j=int(aI[k])*3;float w=aW[k];vec4 h=vec4(aP,1.);p+=w*vec3(dot(uB[j],h),dot(uB[j+1],h),dot(uB[j+2],h));n+=w*vec3(dot(uB[j].xyz,aN),dot(uB[j+1].xyz,aN),dot(uB[j+2].xyz,aN));}
vW=uM*(p+uO);vN=uM*n;vR=aP;vT=aT;gl_Position=uVP*vec4(vW,1.);}`;
const BODY_FS = `#version 300 es
precision highp float;in vec3 vW,vN,vR;in vec2 vT;out vec4 o;uniform sampler2D uSurf,uIds;uniform vec4 uMus[48];uniform vec2 uMark[48];uniform vec3 uInk;uniform float uBump,uSpeck,uMetal,uGlowK,uDust,uTime,uAlpha,uFlat;uniform vec3 uCloth,uHair,uSpC;uniform float uTop,uGhost,uHaze,uChalkK;uniform vec3 uHazeC,uChalk;uniform vec4 uGem[6];uniform vec3 uGemC[6];
${NOISE}${LIGHT}
void main(){vec3 N=normalize(vN),E=normalize(uCam-vW);vec4 s=texture(uSurf,vT);float edge=smoothstep(.06,.42,s.w);vec2 nx=(s.xy*2.-1.)*1.3*uBump;nx.y=-nx.y;float ao=s.z;
vec3 q0=dFdx(vW),q1=dFdy(vW);vec2 s0=dFdx(vT),s1=dFdy(vT);vec3 a=cross(q1,N),b=cross(N,q0),T=a*s0.x+b*s1.x,Bt=a*s0.y+b*s1.y;float d=max(dot(T,T),dot(Bt,Bt));N=normalize(N+(T*nx.x+Bt*nx.y)*(d>0.?inversesqrt(d):0.));
vec2 p=vT*1024.-.5;ivec2 i=ivec2(floor(p));vec2 f=p-vec2(i);vec4 m=vec4(0);vec2 mk=vec2(0);float cl=0.,hr=0.;for(int k=0;k<4;k++){ivec2 q=ivec2(k&1,k>>1);int id=int(texelFetch(uIds,clamp(i+q,ivec2(0),ivec2(1023)),0).r*255.+.5);float w=(k&1)==1?f.x:1.-f.x;w*=k>1?f.y:1.-f.y;m+=uMus[id&63]*w;mk+=uMark[id&63]*w;int t=id>>6;cl+=t==1?w:0.;hr+=t==2?w:0.;}
if(uTop>.5&&abs(vR.x)<2.3){float ax=abs(vR.x),hi=vR.z>.1?5.15+1.2*smoothstep(.75,1.35,ax):4.9+1.4*smoothstep(1.3,.75,ax)*step(.35,ax);cl=max(cl,smoothstep(-.02,.02,hi-vR.y)*smoothstep(-.02,.02,vR.y-(vR.z>.1?3.9:4.15)));}float glow=m.x*edge,pol=m.y,side=vR.x>0.?m.z:m.w;float grn=1.-cl*step(0.,vR.z)*(1.-smoothstep(.85,1.1,abs(vR.x)));glow*=side*grn;mk.x*=grn;
float g1=fb3(vR*7.),g2=n3(vR*26.),g3=n3(vR*61.);float fl=smoothstep(.62,.78,g2)*.55-smoothstep(.64,.8,1.-g3)*.4;
vec3 al=uBase*(1.+uSpeck*(fl+(g1-.5)*.5));al=mix(al,uCloth,cl);al=mix(al,uHair*(.75+.5*g2),hr);
float du=uChalkK*(1.-smoothstep(0.,1.,pol))*(1.-cl)*(1.-hr);if(du>0.){float ch=n3(vec3(vR.x*3.2+vR.y*1.4,vR.y*17.+vR.x*5.,vR.z*3.2)),pt=fb3(vR*2.3);du*=.55+.6*smoothstep(.3,.65,pt);al=mix(al,uChalk*(.72+.5*ch),clamp(du,0.,.92));N=normalize(N+(vec3(ch,n3(vR*21.),n3(vR*23.+4.))-.5)*.26*du);}float rough=mix(.62,.26,pol)*(1.-.0*cl)+cl*.3+hr*.2+uDust*.3;N=normalize(N+(vec3(n3(vR*34.),n3(vR*34.+9.),n3(vR*34.+19.))-.5)*(uDust*.35+uSpeck*.05));
float nl=dot(N,uKey),sh=shade(vW,normalize(vN)),df=max(0.,(nl+.12)/1.12)*sh,nv=max(0.,dot(N,E));vec3 H=normalize(uKey+E);float sp=pow(max(0.,dot(N,H)),mix(70.,9.,rough))*mix(1.5,.18,rough)*sh*step(0.,nl);
vec3 amb=mix(uGndC,uSkyC,N.y*.5+.5)*ao;vec3 fd=normalize(vec3(-uKey.x,.1,.55));float fi=max(0.,dot(N,fd));float fr=pow(1.-nv,3.2);vec3 rd=normalize(vec3(.85*sign(N.x+.0001),.25,-.55));float ri=fr*(.35+max(0.,dot(N,rd)));
float aod=mix(1.,ao,.75);vec3 c=al*(uKeyC*df*aod+uFillC*fi*ao+amb);
vec3 rf=reflect(-E,N);float env=smoothstep(-.35,.9,rf.y)*.65+.5*pow(max(0.,dot(rf,uKey)),6.)+.25*smoothstep(.55,.95,abs(rf.x));vec3 me=al*(env*2.1+.1)*ao*(.45+.55*sh);c=mix(c,c*.35+me,uMetal*(1.-cl)*(1.-hr*.6));
c+=(uSpC*sp*(1.-hr*.7)*(1.-cl*.8)*ao)*(1.-uMetal*.3)+uRimC*ri*aod*(1.-.82*cl);
float lum=(df*.95+fi*.22+.13+.32*fr)*mix(.2,1.,pow(ao,1.8))*mix(.62,1.08,smoothstep(.2,1.,s.w));vec3 gc=uAcc*(.05+1.05*lum)*(.82+.36*fl+.18*g1)+uSpC*sp*.45+uAcc*uAcc*smoothstep(.55,1.05,lum)*.55;c=mix(c,gc,clamp(glow,0.,1.)*uGlowK);c*=1.-.62*mk.y;float ln=mk.x*smoothstep(.10,.20,s.w)*(1.-smoothstep(.26,.42,s.w));c=mix(c,uInk*(.35+.75*clamp(df+fi*.4+.35,0.,1.)),ln*.92);
for(int g=0;g<6;g++){if(uGem[g].w<=0.)continue;vec3 gd=vR-uGem[g].xyz;gd.y*=.62;float gr=length(gd)+(n3(vR*5.)-.5)*.20,rw=uGem[g].w;if(gr<rw*1.18){vec3 q=vR*3.7+4.;q.xy=mat2(.8,-.6,.6,.8)*q.xy;q.yz=mat2(.7,-.714,.714,.7)*q.yz;q.xz=mat2(.9,.436,-.436,.9)*q.xz;vec3 fq=fract(q)-.5,d3=abs(fq);vec3 nf=d3.x>d3.y&&d3.x>d3.z?vec3(sign(fq.x),.2,.1):d3.y>d3.z?vec3(.15,sign(fq.y),.2):vec3(.1,.25,sign(fq.z));float cel=h13(floor(q)+nf*3.);float sh2=.30+.55*max(0.,dot(normalize(nf),normalize(uKey+E*.6)))+.45*cel;float eg=max(d3.x,max(d3.y,d3.z));float ln2=smoothstep(.47,.5,eg);vec3 gc2=uGemC[g]*(sh2*(.35+.75*df+.45*fi)+.22*fr)+uGemC[g]*uGemC[g]*.9*cel;gc2=mix(gc2,vec3(1.,.93,.82)*.55,ln2*.35);float spk=step(.93,h13(floor(vR*17.)+7.))*smoothstep(.32,.0,length(fract(vR*17.)-.5))*pow(.5+.5*sin(uTime*1.7+cel*40.),6.);gc2+=vec3(1.,.97,.9)*spk*1.6;c=mix(c,vec3(.015),smoothstep(rw*1.18,rw*1.04,gr)*.75);c=mix(c,gc2,smoothstep(rw*1.02,rw*.93,gr));}}
if(uFog>0.)c=mix(c,uFogC,clamp((-vW.y-6.2)*.22,0.,1.)*uFog);c=mix(c,uHazeC,uHaze);
if(uGhost>0.){float ga=pow(1.-nv,1.7)*.95+.05;o=vec4(tone(uAcc*(.5+.8*ga)+uInk*.25*ga)*ga,ga)*uGhost;o.a*=.25;return;}
o=vec4(tone(c),1.)*uAlpha;}`;
const DEPTH_FS = `#version 300 es
precision mediump float;void main(){}`;
const PICK_FS = `#version 300 es
precision highp float;in vec2 vT;in vec3 vR;out vec4 o;uniform sampler2D uIds;void main(){float r=texelFetch(uIds,ivec2(vT*1024.),0).r;o=vec4(r,vR.x>0.?1.:0.,1.,1.);}`;
const SOLID_VS = `#version 300 es
precision highp float;layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec4 aC;uniform mat4 uVP;uniform mat3 uM;uniform vec3 uO;out vec3 vW,vN,vR;out vec4 vC;void main(){vR=aP;vW=uM*(aP+uO);vN=uM*aN;vC=aC;gl_Position=uVP*vec4(vW,1.);}`;
const SOLID_FS = `#version 300 es
precision highp float;in vec3 vW,vN,vR;in vec4 vC;out vec4 o;${NOISE}${LIGHT}
void main(){vec3 N=normalize(vN),E=normalize(uCam-vW);if(dot(N,E)<0.)N=-N;float sh=shade(vW,N),df=max(0.,dot(N,uKey))*sh;vec3 H=normalize(uKey+E);float mt=step(.5,vC.a)*step(vC.a,.9),sp=pow(max(0.,dot(N,H)),mix(14.,48.,mt))*sh*mix(.12,.8,mt),fr=pow(1.-max(0.,dot(N,E)),3.);
vec3 rf=reflect(-E,N);vec3 c=vC.rgb*(uKeyC*df+uFillC*max(0.,dot(N,normalize(vec3(-uKey.x,.1,.55))))+mix(uGndC,uSkyC,N.y*.5+.5));c=mix(c,vC.rgb*(.25+1.3*smoothstep(-.3,.9,rf.y)+.4*smoothstep(.6,.95,abs(rf.x))),mt*.7);c+=uKeyC*sp+uRimC*fr*.35;if(vC.a>.95)c=mix(c,uAcc*1.1,.0);if(vC.a<.05){o=vec4(vC.rgb,1.);return;}if(vC.a>.95){float r=length(vR.xz)/9.;float fd=smoothstep(1.,.15,r);float k=(1.-sh)*.62*fd;vec3 lt=uKeyC*uBase*.10*fd*sh;o=vec4(lt,k+max(lt.r,max(lt.g,lt.b))*.5);return;}o=vec4(tone(c),1.);}`;
const ROCK_VS = `#version 300 es
precision highp float;layout(location=0)in vec3 aP;layout(location=1)in vec4 aX;uniform mat4 uVP;uniform mat3 uM;uniform vec3 uO;out vec3 vW,vR;out vec4 vX;void main(){vR=aP;vX=aX;vW=uM*(aP+uO);gl_Position=uVP*vec4(vW,1.);}`;
const ROCK_FS = `#version 300 es
precision highp float;in vec3 vW,vR;in vec4 vX;out vec4 o;uniform float uSpeck,uTime,uMetal,uCrack,uHaze;uniform vec3 uRock,uMoss,uHazeC;${NOISE}${LIGHT}
void main(){if(vX.w>.04)discard;vec3 fn=normalize(cross(dFdx(vW),dFdy(vW))),E=normalize(uCam-vW);if(dot(fn,E)<0.)fn=-fn;
float a=fb3(vR*1.7),b=n3(vR*9.),c1=n3(vR*30.),c2=n3(vR*70.);vec3 bump=vec3(n3(vR*5.),n3(vR*5.+11.),n3(vR*5.+23.))-.5+(vec3(n3(vR*14.),n3(vR*14.+5.),n3(vR*14.+17.))-.5)*.7+(vec3(c1,n3(vR*30.+3.),n3(vR*30.+7.))-.5)*.45;vec3 N=normalize(fn+bump*.5);
float fl=smoothstep(.6,.78,c1)*.5-smoothstep(.62,.8,1.-c2)*.35;vec3 al=uRock*(1.+uSpeck*fl+(a-.5)*.55+(b-.5)*.22);
float fresh=vX.z;al=mix(al,al*1.35+.015,fresh);float up=smoothstep(.35,.9,fn.y)*(1.-fresh);al=mix(al,uMoss,up*smoothstep(.42,.62,a)*.8);
float sh=shade(vW,fn),df=max(0.,dot(N,uKey))*sh,cav=mix(1.,.38,fresh*.55)*(.72+.45*b);vec3 H=normalize(uKey+E);float sp=pow(max(0.,dot(N,H)),18.)*.045*sh;
vec3 c=al*(uKeyC*df+uFillC*max(0.,dot(N,normalize(vec3(-uKey.x,.1,.55))))+mix(uGndC,uSkyC,N.y*.5+.5)*cav)+uKeyC*sp+uRimC*pow(1.-max(0.,dot(N,E)),3.)*.45;
float e=vX.x+(n3(vR*6.5)-.5)*.30+(c1-.5)*.10;float line=smoothstep(.70,.88,e);c*=1.-.55*smoothstep(.4,.8,e)*(1.-fresh);
float puls=.72+.28*sin(uTime*1.7+vR.y*.7);float cr=line*vX.y*uCrack;c=mix(c,uAcc*(1.25*puls),clamp(cr,0.,1.));c+=uAcc*smoothstep(.15,.85,e)*vX.y*uCrack*.16*puls;
if(uFog>0.)c=mix(c,uFogC,clamp((-vW.y-6.2)*.22,0.,1.)*uFog);c=mix(c,uHazeC,uHaze);o=vec4(tone(c),1.);}`;
const CHIP_VS = `#version 300 es
precision highp float;layout(location=0)in vec4 aP;layout(location=1)in vec4 aC;uniform mat4 uVP;uniform float uPx;out vec4 vC;void main(){vC=aC;gl_Position=uVP*vec4(aP.xyz,1.);gl_PointSize=max(1.,uPx*aP.w/gl_Position.w);}`;
const CHIP_FS = `#version 300 es
precision mediump float;in vec4 vC;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;if(vC.a>=1.){float a=fract(vC.a)*6.2832;p=mat2(cos(a),-sin(a),sin(a),cos(a))*p;float d=max(abs(p.x)*1.2+abs(p.y)*.5,abs(p.y)*1.1-p.x*.35);if(d>.8)discard;float l=.65+.7*step(0.,p.y+p.x*.6);o=vec4(vC.rgb*l,1.);}else{float d=1.-length(p);if(d<0.)discard;float a=d*d*vC.a;o=vec4(vC.rgb*a,a);}}`;
const QUAD_VS = `#version 300 es
precision highp float;const vec2 Q[3]=vec2[3](vec2(-1,-1),vec2(3,-1),vec2(-1,3));out vec2 vQ;void main(){vQ=Q[gl_VertexID];gl_Position=vec4(vQ,.99999,1.);}`;

class Stage {
  constructor(canvas, B, opt = {}) {
    const gl = this.gl = canvas.getContext("webgl2", { alpha: true, antialias: opt.aa !== false, premultipliedAlpha: true, preserveDrawingBuffer: !!opt.keep, powerPreference: "high-performance" }); if (!gl) throw new Error("no webgl2");
    this.cv = canvas; this.B = B; this.prog = {}; this.mus = new Float32Array(48 * 4); this.marks = new Float32Array(96); this.noGem = new Float32Array(24); this.noGemC = new Float32Array(18); for (let i = 0; i < 48; i++) { this.mus[i * 4 + 1] = .5; this.mus[i * 4 + 2] = this.mus[i * 4 + 3] = 1; }
    this.cam = { turn: 0, tilt: 4, fov: 24, at: [0, .6, 0], dist: 46, ox: 0, oy: 0 }; this.look = {}; this.off = [0, 0, 0];
    const mk = (n, v, f) => { this.prog[n] = this.link(v, f); }; mk("body", SKIN_VS, BODY_FS); mk("bodyD", SKIN_VS, DEPTH_FS); mk("pick", SKIN_VS, PICK_FS); mk("solid", SOLID_VS, SOLID_FS); mk("solidD", SOLID_VS, DEPTH_FS); mk("rock", ROCK_VS, ROCK_FS); mk("rockD", ROCK_VS, DEPTH_FS); mk("chip", CHIP_VS, CHIP_FS);
    // figure
    this.shared = { uv: this.buf(B.uv), bi: this.buf(B.bi), bw: this.buf(B.bw), ix: this.buf(B.idx, gl.ELEMENT_ARRAY_BUFFER) }; this.vas = new Map(); this.vaFor(B);
    this.tSurf = this.tex(1024, 1024, gl.RGBA8, gl.RGBA, B.surf, true); this.tIds = this.tex(1024, 1024, gl.R8, gl.RED, B.ids, false);
    // shadow
    this.sT = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.sT); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 1024, 1024); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.sF = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.sF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.sT, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.dyn = {}; this.setPose({});
  }
  link(v, f) { const gl = this.gl, p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), k = a.name.replace("[0]", ""); u[k] = gl.getUniformLocation(p, a.name); } return { p, u }; }
  buf(d, t) { const gl = this.gl, b = gl.createBuffer(); t ||= gl.ARRAY_BUFFER; if (t !== gl.ARRAY_BUFFER) gl.bindVertexArray(null); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; }
  vaFor(B) { let v = this.vas.get(B); if (v) return v; const gl = this.gl, q = this.shared; v = gl.createVertexArray(); gl.bindVertexArray(v); this.attr(0, B.pos, 3, gl.FLOAT); this.attr(1, B.nor, 3, gl.FLOAT); gl.bindBuffer(gl.ARRAY_BUFFER, q.uv); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, q.bi); gl.enableVertexAttribArray(3); gl.vertexAttribIPointer(3, 4, gl.UNSIGNED_BYTE, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, q.bw); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.UNSIGNED_BYTE, true, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, q.ix); gl.bindVertexArray(null); this.vas.set(B, v); return v; }
  attr(i, d, n, t, norm = false) { const gl = this.gl, b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, norm, 0, 0); return b; }
  tex(w, h, fi, f, d, mip) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, fi, w, h, 0, f, gl.UNSIGNED_BYTE, d); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mip ? gl.LINEAR : gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (mip) { gl.generateMipmap(gl.TEXTURE_2D); const e = gl.getExtension("EXT_texture_filter_anisotropic"); if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 4); } return t; }
  setBody(B) { this.B = B; this.vaFor(B); this.setPose(this.pose || {}); }
  setPose(p) { this.pose = p; this.sk = solvePose(this.B, p); }
  /* light: {chest:1, quads:.4} or {"chest":[left,right]}; detail: {pec_up:1} for single heads */
  setMuscles(f) { this.B.names.forEach(([m, g], k) => { const v = f(m, g, k) || 0, a = Array.isArray(v) ? v : [v]; const i = (k + 1) * 4; this.mus[i] = a[0]; if (a[1] !== undefined) this.mus[i + 1] = a[1]; this.mus[i + 2] = a[2] ?? 1; this.mus[i + 3] = a[3] ?? 1; }); }
  setMarks(f) { this.B.names.forEach(([m, g], k) => { const [a, b] = f(m, g); this.marks[k * 2 + 2] = a; this.marks[k * 2 + 3] = b; }); }
  /* solid shapes: benches, bars, plates */
  setSolids(tris, key = "props") { const gl = this.gl; let d = this.dyn[key]; if (!d) { d = this.dyn[key] = { va: gl.createVertexArray(), b: gl.createBuffer(), n: 0 }; gl.bindVertexArray(d.va); gl.bindBuffer(gl.ARRAY_BUFFER, d.b); for (const [i, n, o] of [[0, 3, 0], [1, 3, 12], [2, 4, 24]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, o); } gl.bindVertexArray(null); } d.n = tris.length / 10; gl.bindBuffer(gl.ARRAY_BUFFER, d.b); gl.bufferData(gl.ARRAY_BUFFER, tris instanceof Float32Array ? tris : new Float32Array(tris), gl.DYNAMIC_DRAW); }
  setFloor(y) { const o = []; if (y === null) { this.floor = null; return; } for (let i = 0; i < 32; i++) { const a = i / 32 * 6.2832, b = (i + 1) / 32 * 6.2832; Kit.tri(o, [0, y, 0], [Math.sin(a) * 9, y, Math.cos(a) * 9], [Math.sin(b) * 9, y, Math.cos(b) * 9], [0, 1, 0], [0, 0, 0, 1]); } this.setSolids(o, "_f"); this.floor = this.dyn._f; delete this.dyn._f; }
  setRock(pos, ext, idx) { const gl = this.gl; let r = this.rock; if (!r) { r = this.rock = { va: gl.createVertexArray(), p: gl.createBuffer(), x: gl.createBuffer(), i: gl.createBuffer(), n: 0 }; gl.bindVertexArray(r.va); gl.bindBuffer(gl.ARRAY_BUFFER, r.p); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, r.x); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, r.i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); gl.bindVertexArray(null); r.n = idx.length; } gl.bindBuffer(gl.ARRAY_BUFFER, r.p); gl.bufferData(gl.ARRAY_BUFFER, pos, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, r.x); gl.bufferData(gl.ARRAY_BUFFER, ext, gl.DYNAMIC_DRAW); }
  setChips(a, n) { const gl = this.gl; let c = this.chips; if (!c) { c = this.chips = { va: gl.createVertexArray(), b: gl.createBuffer(), n: 0 }; gl.bindVertexArray(c.va); gl.bindBuffer(gl.ARRAY_BUFFER, c.b); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16); gl.bindVertexArray(null); } c.n = n; if (n) { gl.bindBuffer(gl.ARRAY_BUFFER, c.b); gl.bufferData(gl.ARRAY_BUFFER, a.subarray(0, n * 8), gl.DYNAMIC_DRAW); } }
  view() { const c = this.cam, W = this.vw || this.cv.width, H = this.vh || this.cv.height, t = c.tilt * Math.PI / 180, e = [c.at[0], c.at[1] + Math.sin(t) * c.dist, c.at[2] + Math.cos(t) * c.dist]; this.eye = e; this.vp = M4.mul(M4.persp(c.fov, W / H, 4, 160, c.ox, c.oy), M4.look(e, c.at, [0, 1, 0])); const a = c.turn * Math.PI / 180, co = Math.cos(a), si = Math.sin(a); this.rm = [co, 0, si, 0, 1, 0, -si, 0, co]; this.rmc = new Float32Array([co, 0, -si, 0, 1, 0, si, 0, co]); }
  project(p) { const q = M3.v(this.rm, V.a(p, this.off)), m = this.vp, w = m[3] * q[0] + m[7] * q[1] + m[11] * q[2] + m[15]; return [(m[0] * q[0] + m[4] * q[1] + m[8] * q[2] + m[12]) / w * .5 + .5, .5 - (m[1] * q[0] + m[5] * q[1] + m[9] * q[2] + m[13]) / w * .5, w]; }
  uni(P, l, vp) { const gl = this.gl, u = P.u, k = l.key || [-.5, .62, .6]; gl.useProgram(P.p); gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniformMatrix3fv(u.uM, false, this.rmc); gl.uniform3fv(u.uO, this.off); if (u.uB) gl.uniform4fv(u.uB, this.sk.m); if (!u.uKey) return u; gl.uniform3fv(u.uKey, V.n(k)); for (const [n, d] of [["KeyC", [1.9, 1.85, 1.8]], ["FillC", [.18, .2, .24]], ["SkyC", [.2, .23, .28]], ["GndC", [.05, .05, .06]], ["RimC", [.5, .6, .7]], ["Acc", [.2, .85, .82]], ["Base", [.3, .31, .33]], ["FogC", [0, 0, 0]], ["Cloth", [.03, .03, .035]], ["Hair", [.05, .05, .055]], ["SpC", [1, 1, 1]], ["Ink", [1, 1, 1]], ["HazeC", [.2, .2, .2]], ["Chalk", [.42, .41, .39]], ["Rock", [.2, .2, .2]], ["Moss", [.1, .12, .06]]]) if (u["u" + n]) gl.uniform3fv(u["u" + n], l[n[0].toLowerCase() + n.slice(1)] || d); for (const [n, d] of [["Exp", 1], ["Fog", 0], ["Bump", 1], ["Speck", .2], ["Metal", 0], ["GlowK", 1], ["Dust", 0], ["Alpha", 1], ["Crack", 1], ["Ghost", 0], ["Haze", 0], ["ChalkK", 0], ["Top", this.B.build === "woman" ? 1 : 0]]) if (u["u" + n]) gl.uniform1f(u["u" + n], l[n[0].toLowerCase() + n.slice(1)] ?? d); if (u.uGem) { gl.uniform4fv(u.uGem, l.gems || this.noGem); gl.uniform3fv(u.uGemC, l.gemC || this.noGemC); } if (u.uTime) gl.uniform1f(u.uTime, this.time || 0); gl.uniform3fv(u.uCam, this.eye); gl.uniform1f(u.uShOn, l.shadow === false ? 0 : 1); gl.uniformMatrix4fv(u.uSh, false, this.svp); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.sT); gl.uniform1i(u.uShT, 2); return u; }
  drawBody(P, l, vp) { const gl = this.gl, u = this.uni(P, l, vp); if (u.uSurf) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tSurf); gl.uniform1i(u.uSurf, 0); } if (u.uIds) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tIds); gl.uniform1i(u.uIds, 1); } if (u.uMus) gl.uniform4fv(u.uMus, this.mus); if (u.uMark) gl.uniform2fv(u.uMark, this.marks); gl.bindVertexArray(this.vaFor(this.B)); gl.drawElements(gl.TRIANGLES, this.B.idx.length, gl.UNSIGNED_SHORT, 0); }
  drawSolids(P, l, vp) { const gl = this.gl; for (const k in this.dyn) { const d = this.dyn[k]; if (!d.n || d.hide) continue; this.uni(P, l, vp); gl.bindVertexArray(d.va); gl.drawArrays(gl.TRIANGLES, 0, d.n); } }
  drawRock(P, l, vp) { const gl = this.gl, r = this.rock; if (!r || r.hide) return; this.uni(P, l, vp); gl.bindVertexArray(r.va); gl.drawElements(gl.TRIANGLES, r.n, gl.UNSIGNED_INT, 0); }
  render(time = 0, back) {
    const gl = this.gl, l = this.look, W = this.vw || this.cv.width, H = this.vh || this.cv.height; this.time = time; this.view(); const k = V.n(l.key || [-.5, .62, .6]), c = l.shAt || [0, .4, 0], r = l.shR || 11.5; this.svp = M4.mul(M4.ortho(r, r, 1, 60), M4.look(V.a(c, V.k(k, 30)), c, [0, 1, .001]));
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
    if (l.shadow !== false) { gl.bindFramebuffer(gl.FRAMEBUFFER, this.sF); gl.viewport(0, 0, 1024, 1024); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 3); this.drawBody(this.prog.bodyD, l, this.svp); gl.disable(gl.CULL_FACE); this.drawRock(this.prog.rockD, l, this.svp); this.drawSolids(this.prog.solidD, l, this.svp); gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
    gl.viewport(0, 0, W, H); const bg = l.bg || [0, 0, 0, 0]; gl.clearColor(bg[0] * bg[3], bg[1] * bg[3], bg[2] * bg[3], bg[3]); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); if (back) { gl.disable(gl.CULL_FACE); gl.depthMask(false); back(gl); gl.depthMask(true); }
    gl.disable(gl.CULL_FACE); if (this.floor) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); this.uni(this.prog.solid, l, this.vp); gl.bindVertexArray(this.floor.va); gl.drawArrays(gl.TRIANGLES, 0, this.floor.n); gl.disable(gl.BLEND); } this.drawSolids(this.prog.solid, l, this.vp); this.drawRock(this.prog.rock, l, this.vp); gl.enable(gl.CULL_FACE); if (!this.noBody) this.drawBody(this.prog.body, l, this.vp);
    const ch = this.chips; if (ch && ch.n) { const P = this.prog.chip; gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.uVP, false, this.vp); gl.uniform1f(P.u.uPx, H / Math.tan(this.cam.fov * Math.PI / 360)); gl.bindVertexArray(ch.va); gl.drawArrays(gl.POINTS, 0, ch.n); gl.depthMask(true); gl.disable(gl.BLEND); } gl.bindVertexArray(null);
  }
  /* which muscle is under a finger: x, y from 0 to 1 */
  pick(x, y) { const gl = this.gl, W = 200, H = Math.round(200 * (this.vh || this.cv.height) / (this.vw || this.cv.width)); if (!this.pF || this.pH !== H) { this.pH = H; this.pF = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.pF); for (const [a, f] of [[gl.COLOR_ATTACHMENT0, gl.RGBA8], [gl.DEPTH_ATTACHMENT, gl.DEPTH_COMPONENT16]]) { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, f, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, a, gl.RENDERBUFFER, r); } } gl.bindFramebuffer(gl.FRAMEBUFFER, this.pF); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.enable(gl.DEPTH_TEST); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.CULL_FACE); this.view(); this.drawBody(this.prog.pick, this.look, this.vp); const R = 3, q = new Uint8Array((2 * R + 1) ** 2 * 4), cx = Math.round(x * W), cy = Math.round((1 - y) * H); gl.readPixels(cx - R, cy - R, 2 * R + 1, 2 * R + 1, gl.RGBA, gl.UNSIGNED_BYTE, q); gl.bindFramebuffer(gl.FRAMEBUFFER, null); let best = null, bd = 99; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const o = ((j + R) * (2 * R + 1) + i + R) * 4, id = q[o] & 63; if (q[o + 2] && id && i * i + j * j < bd) { bd = i * i + j * j; best = { name: this.B.names[id - 1][0], group: this.B.names[id - 1][1], left: q[o + 1] > 127 }; } } return best; }
}
/* shapes for kit: every entry pushes triangles of [x,y,z, nx,ny,nz, r,g,b, kind]; kind .7 = metal, .3 = matt, 0 = glows */
const Kit = {
  tri(o, a, b, c, n, col) { for (const p of [a, b, c]) o.push(p[0], p[1], p[2], n[0], n[1], n[2], col[0], col[1], col[2], col[3] ?? .3); },
  box(o, c, s, col, R = M3.I) { const f = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]; for (const n of f) { const u = n[0] ? [0, 1, 0] : [1, 0, 0], w = V.x(n, u), q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const l = V.a(V.a(n, V.k(u, i)), V.k(w, j)); return V.a(c, M3.v(R, [l[0] * s[0], l[1] * s[1], l[2] * s[2]])); }), nn = M3.v(R, n); this.tri(o, q[0], q[1], q[2], nn, col); this.tri(o, q[0], q[2], q[3], nn, col); } },
  rod(o, a, b, r, col, seg = 14, r2 = r, caps = true) { const d = V.n(V.s(b, a)), u = V.n(V.x(d, Math.abs(d[1]) < .9 ? [0, 1, 0] : [1, 0, 0])), w = V.x(d, u); for (let i = 0; i < seg; i++) { const p = (k) => { const t = k / seg * Math.PI * 2; return V.a(V.k(u, Math.cos(t)), V.k(w, Math.sin(t))); }, n0 = p(i), n1 = p(i + 1), A0 = V.a(a, V.k(n0, r)), A1 = V.a(a, V.k(n1, r)), B0 = V.a(b, V.k(n0, r2)), B1 = V.a(b, V.k(n1, r2)); const c4 = [col[0], col[1], col[2], col[3] ?? .3]; for (const [P, n] of [[A0, n0], [A1, n1], [B1, n1], [A0, n0], [B1, n1], [B0, n0]]) o.push(P[0], P[1], P[2], n[0], n[1], n[2], ...c4); if (caps) { this.tri(o, a, A1, A0, V.k(d, -1), col); this.tri(o, b, B0, B1, d, col); } } },
};

/* The moves, as two or three positions each. t runs 0 (start) to 1 (far end of the rep). */
const GY = -8.18, ball = (x, z, pitch, y = GY) => { const a = pitch * Math.PI / 180, dy = .72, dz = -1.55; return [x, y + dy * Math.cos(a) - dz * Math.sin(a), z + 1.55 + dy * Math.sin(a) + dz * Math.cos(a)]; };
const IRON = [.028, .03, .033, .3], STEEL = [.30, .32, .34, .7], WOOD = [.11, .065, .035, .3], PAD = [.05, .052, .058, .3];
const bell = (o, c, ax, k = 1) => { ax = V.n(ax); Kit.rod(o, V.a(c, V.k(ax, -.85)), V.a(c, V.k(ax, .85)), .17, STEEL, 10); for (const s of [-1, 1]) { const a = V.a(c, V.k(ax, s * .72)), b = V.a(c, V.k(ax, s * (.72 + .72 * k))); Kit.rod(o, a, b, .66 * k, IRON, 8); } };
/* the same loaded bar in both hands: r = plate size, w = how far out the plates sit */
const barbell = (o, sk, B, { r = 1.75, w = 5.6, two = true } = {}) => { const a = gripAt(B, sk, "L"), b = gripAt(B, sk, "R"), c = V.m(a, b, .5), x = V.n(V.s(a, b)), at = (k) => V.a(c, V.k(x, k)); Kit.rod(o, at(-w - 1.5), at(w + 1.5), .14, STEEL, 12); for (const s of [-1, 1]) { Kit.rod(o, at(s * (w - .22)), at(s * w), .3, STEEL, 12); Kit.rod(o, at(s * w), at(s * (w + .34)), r, IRON, 26); if (two) Kit.rod(o, at(s * (w + .38)), at(s * (w + .66)), r * .74, IRON, 22); Kit.rod(o, at(s * (w + .3)), at(s * (w + .42)), r * .36, STEEL, 14); } };
const bells = (o, sk, B, k = 1) => { for (const s of ["L", "R"]) bell(o, gripAt(B, sk, s), M3.v(sk.R[B.bn["hand" + s]], B.fist[s]), k); };
/* a cable column: post, pulley and a stack of plates that rises as the cable is pulled. at = where the cable leaves, p = where it goes to, rest = its length at the start */
const tower = (o, at, p, rest, z = 1.1) => { const [x, y, q] = at, len = V.l(V.s(p, at)), up = Math.max(0, len - rest), top = y + .9; for (const s of [-.95, .95]) Kit.rod(o, [x + s, GY, q + z], [x + s, top, q + z], .13, STEEL, 8); Kit.box(o, [x, top, q + z], [1.25, .16, .35], IRON); Kit.box(o, [x, GY + .14, q + z], [1.35, .14, 1.0], IRON); for (let i = 0; i < 7; i++) Kit.box(o, [x, GY + .5 + i * .42 + (i > 2 ? up : 0), q + z], [.8, .18, .42], IRON); Kit.rod(o, [x, GY + .5 + 2.7 + up, q + z], [x, top, q + z], .045, STEEL, 6); Kit.box(o, [x, y, q + z * .5], [.2, .2, z * .5], IRON); Kit.rod(o, [x - .13, y, q], [x + .13, y, q], .34, STEEL, 14); Kit.rod(o, at, p, .045, STEEL, 6); };
/* ---- shared by the lifts below ---- */
const stand = (x = .95, out = 8, z = 0, knee = .18) => ({ at: [x, -7.4577, z], knee: [knee, 0, 1], foot: [0, out, 0] });
/* where the ankle is for a foot planted at z: pitch above 0 lifts the heel (toes stay down), below 0 lifts the toes; up = off the floor */
const tread = (x, z, pitch = 0, up = 0) => { const a = pitch * Math.PI / 180, [h, y, q] = pitch > 0 ? [.28, .4423, -1.39] : [0, .7223, .32]; return [x, GY + h + up + y * Math.cos(a) - q * Math.sin(a), z - q + y * Math.sin(a) + q * Math.cos(a)]; };
const step = (x, z, pitch = 0, up = 0, out = 6, knee = .12) => { const s = x < 0 ? -1 : 1, [, y, w] = tread(0, 0, pitch, up), a = s * out * Math.PI / 180; return { at: [x + w * Math.sin(a), y, z + w * Math.cos(a)], knee: [s * knee, 0, 1], foot: [pitch, out, 0], toe: Math.max(0, pitch) }; };
/* one full stride in eight positions, for the walks (loop: true): len = half the stride, lift = how high the foot swings */
const GAIT = [[1, 0, -13], [.55, 0, 0], [0, 0, 0], [-.55, 0, 7], [-1, 0, 30], [-.62, .6, 38], [.12, 1, 12], [.78, .55, -9]];
const stride = ({ len = 2, lift = .8, sway = .15, lean = 2, x = .82, heels = false, balls = false, drop = 0, arms }) => Array.from({ length: 9 }, (_, i) => { const a = i / 4 * Math.PI, leg = (s, p) => { const [z, h, q] = GAIT[p % 8]; return step(s * x, z * len, heels ? -20 : balls ? 14 + Math.max(0, q) : q, h * lift); }; return { hips: [sway * Math.sin(a + .4), -.12 - drop - .07 * Math.cos(2 * a), 0], pelvis: [lean, -5 * Math.cos(a), 0], spine: [0, 7 * Math.cos(a), 0], head: [-1, -2 * Math.cos(a), 0], legL: leg(1, i), legR: leg(-1, i + 4), ...arms(a) }; });
/* hands clasped in front of the chest */
const FRONT = { on: "chest", at: [.32, 4.6, 3.3], bar: [.3, -1, .1], elbow: [1, -.9, 0] };
/* a hanging arm with something heavy in it: the target is out of reach, so the arm stays straight */
const hang = (x, y, z, bar = [0, 0, -1], more = {}) => ({ at: [x, y, z], soft: 1, bar, elbow: [.6, 0, -1], sho: .2, clav: .1, ...more });
/* a flat bench along z: top = height of the pad above the floor */
const flatBench = (o, z0, z1, top = 4.3, w = 1.3, x = 0) => { Kit.box(o, [x, GY + top - .28, (z0 + z1) / 2], [w, .28, (z1 - z0) / 2], PAD); for (const z of [z0 + .7, z1 - .7]) { Kit.rod(o, [x, GY + top - .5, z], [x, GY + .15, z], .16, STEEL, 8); Kit.rod(o, [x - w * .95, GY + .15, z], [x + w * .95, GY + .15, z], .15, STEEL, 8); } };
/* pull-up bar on two uprights */
const highBar = (o, y = 13.2, z = .55, w = 4.8) => { Kit.rod(o, [-w, y, z], [w, y, z], .19, STEEL, 12); for (const x of [-w, w]) { Kit.rod(o, [x, y, z], [x, y + 1, z - 1.75], .16, IRON, 10); } };
/* a body in one straight line from the ankles to the shoulders, face down: high = shoulder height above the floor, on = height of what the feet are on */
const board = (high, { on = 0, foot = 75, x = .7, z = -9.6, sag = .3 } = {}) => { const leg = { ...step(x, z, foot, on, 3), knee: [.08, -1, 0] }, [, ay, az] = leg.at, c = (high + GY - ay) / 13.29, P = Math.acos(c), si = Math.sin(P); return { hips: [0, ay + 8.74 * c + .72 * si - 1.28 - sag, az + 8.74 * si - .72 * c + .53], pelvis: [P * 180 / Math.PI - sag * 12, 0, 0], leg }; };
/* a palm flat on the floor */
const palm = (x, z, fingers = [.08, 0, 1], elbow = [.7, .3, -1], more = {}) => ({ at: [x, GY, z], palm: [0, -1, 0], fingers, elbow, sho: .22, clav: .1, ...more });
/* a palm resting on a knee or a thigh */
const ON = (x, y, z) => ({ at: [x, y, z], palm: [0, -1, 0], fingers: [0, -.1, 1], elbow: [x > -1 ? .9 : -.9, .1, -1], sho: .2, clav: .1 });
/* the spot under the middle of an open palm */
const palmAt = (B, sk, s) => { const i = B.bn["hand" + s], g = s === "L" ? 1 : -1, big = V.l(V.s(B.grip[s], B.bones[i].h)) / 1.079, m = (v, k) => [v[0] * g * k * big, v[1] * k * big, v[2] * k * big]; return V.a(sk.H[i], M3.v(sk.R[i], V.a(m(PALM.f, PALM.along), m(PALM.n, -PALM.off)))); };
const mat = (o, z0 = -9.4, z1 = 9.2, w = 3.2) => Kit.box(o, [0, GY + .03, (z0 + z1) / 2], [w, .05, (z1 - z0) / 2], PAD);
/* on hands and knees: the hands under the shoulders, the knees under the hips */
const FOURS = { arm: palm(2.2, 2.55, [.05, 0, 1], [.5, -.2, -1], { sho: .14, clav: .06 }), leg: { at: [1.0, GY + .62, -6.6], knee: [.02, -1, .3], foot: [166, 2, 0], toe: -8 } };
const wall = (o, z, { x = 0, w = 4.4, top = 9.9, side = 1 } = {}) => Kit.box(o, [x, (GY + top) / 2, z + side * .16], [w, (top - GY) / 2, .16], WOOD);
/* a stretchy band through a list of points */
const BAND = [.05, .15, .40, .3], band = (o, pts, r = .1) => { for (let i = 1; i < pts.length; i++) Kit.rod(o, pts[i - 1], pts[i], r, BAND, 7); };
/* a shin turning about the knee, for the leg machines: q degrees from hip = [y, z] of the hip joint. lying: face down, else seated */
const shin = (hip, q, lying) => { const a = q * Math.PI / 180, k = lying ? [hip[0] - .12, hip[1] - 4.33] : [hip[0] + .2, hip[1] + 4.33], f = lying ? [Math.sin(a), -Math.cos(a)] : [-Math.cos(a), Math.sin(a)], n = lying ? [Math.cos(a), Math.sin(a)] : [Math.sin(a), Math.cos(a)]; return { at: [1.05, k[0] + 4.44 * f[0], k[1] + 4.44 * f[1]], knee: lying ? [.03, -Math.cos(a / 2), -Math.sin(a / 2) * .6] : [.03, 1, .4], foot: [lying ? 90 + q : 6 - q, 4, 0], pad: [k[0] + 3.95 * f[0] + .95 * n[0], k[1] + 3.95 * f[1] + .95 * n[1]] }; };
/* kneeling and leaning forward in one line from the knees */
const lean = (q, y = GY + .68) => { const a = q * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return { hips: [0, y + 4.34 * c - .01 * c + .5 * s - 1.28, 4.34 * s - .01 * s - .5 * c + .53], pelvis: [q, 0, 0] }; };
/* lying on a flat bench, back on the pad, feet on the floor */
const SUPINE = { hips: [0, -4.72, 1.0], pelvis: [-90, 0, 0], spine: [-3, 0, 0], head: [4, 0, 0], leg: { at: [2.3, -7.4577, 4.4], knee: [.35, 1, .5], foot: [0, 14, 0] } };
/* two uprights with hooks for a barbell, behind the head */
const rack = (o, z, y) => { for (const s of [-1, 1]) { Kit.rod(o, [s * 4.3, GY + .15, z], [s * 4.3, y + .9, z], .19, IRON, 8); Kit.rod(o, [s * 4.3, y, z], [s * 4.3, y, z + .7], .13, STEEL, 8); Kit.rod(o, [s * 4.3, GY + .15, z - 1.2], [s * 4.3, GY + .15, z + 2], .17, IRON, 8); } Kit.rod(o, [-4.3, GY + .15, z], [4.3, GY + .15, z], .16, IRON, 8); };
/* ---- */
const STANCE = { hips: [.10, -.05, 0], pelvis: [0, -4, 2.2], spine: [2, 7, -4.5], head: [7, 12, 1], armL: { dir: [.30, -1, -.02], fore: [.02, -1, .36] }, armR: { dir: [-.36, -1, .02], fore: [-.06, -1, .30] }, legL: { at: [1.25, -7.4577, .05], knee: [.15, 0, 1], foot: [0, 8, 0] }, legR: { at: [-1.45, -7.4577, .75], knee: [-.35, 0, 1], foot: [0, 20, 0] } };
const PROUD = { hips: [.12, -.12, 0], pelvis: [-2, -10, 1.5], spine: [-6, 12, -4], head: [-1, -24, 4], armL: { dir: [1, -.02, .06], fore: [-.52, 1, .12], twist: -108, wrist: [26, 0, -20], clav: .02, sho: .06 }, armR: { dir: [-1, -.12, .04], fore: [.60, 1, .14], twist: -108, wrist: [26, 0, -20], clav: .02, sho: .06 }, legL: { at: [1.55, -7.4577, 1.0], knee: [.45, 0, 1], foot: [0, 34, 0] }, legR: { at: [-1.25, -7.4577, -.35], knee: [-.25, 0, 1], foot: [0, 14, 0] } };
const LIFTS = {
  "goblet-squat": { cam: { turn: -38, dist: 50, at: [0, .55, .3] }, tempo: [2.6, .4, 1.3, .5], keys: [
    { hips: [0, .28, -.1], pelvis: [2, 0, 0], spine: [-2, 0, 0], head: [2, 0, 0], arm: { on: "chest", at: [.27, 4.15, 2.45], bar: [0, -1, .12], elbow: [.45, -1, -.1] }, leg: { at: [1.35, -7.12, .1], knee: [.38, 0, 1], foot: [12, 20, 0] } },
    { hips: [0, -5.0, -1.15], pelvis: [20, 0, 0], spine: [2, 0, 0], head: [-16, 0, 0], arm: { on: "chest", at: [.27, 4.15, 2.45], bar: [0, -1, .12], elbow: [.45, -1, -.1] }, leg: { at: [1.35, -7.12, .1], knee: [.62, 0, 1], foot: [12, 20, 0] } }],
    kit(o, sk, B) { const a = gripAt(B, sk, "L"), b = gripAt(B, sk, "R"), c = V.m(a, b, .5), up = M3.v(sk.R[B.bn.spC], [0, 1, -.12]); bell(o, c, up, 1.05); Kit.box(o, [0, GY + .17, -.62], [2.6, .17, .55], WOOD, M3.axis([1, 0, 0], 10)); } },
  "walking-lunge": { cam: { turn: -52, dist: 50, at: [0, .4, 1.1] }, tempo: [1.7, .3, 1.4, .3], keys: [
    { hips: [0, 0, 0], head: [2, 0, 0], arm: { dir: [.20, -1, 0], fore: [.03, -1, .12], twist: 12 }, legL: { at: [.8, -7.4577, 0], knee: [.1, 0, 1], foot: [0, 5, 0] }, legR: { at: [-.8, -7.4577, 0], knee: [-.1, 0, 1], foot: [0, 5, 0] } },
    { hips: [0, -.4, .9], pelvis: [3, 0, 0], head: [3, 0, 0], arm: { dir: [.20, -1, 0], fore: [.03, -1, .12], twist: 12 }, legL: { at: [.8, -6.2, 2.5], knee: [.1, .2, 1], foot: [-8, 5, 0] }, legR: { at: ball(-.8, 0, 24), knee: [-.1, 0, 1], foot: [24, 3, 0] } },
    { hips: [0, -3.55, 2.1], pelvis: [4, 0, 0], head: [4, 0, 0], arm: { dir: [.18, -1, 0], fore: [.02, -1, .10], twist: 12 }, legL: { at: [.85, -7.4577, 4.0], knee: [.1, 0, 1], foot: [0, 5, 0] }, legR: { at: ball(-.8, 0, 58), knee: [-.05, -1, .5], foot: [58, 2, 0] } }],
    kit(o, sk, B) { for (const s of ["L", "R"]) bell(o, gripAt(B, sk, s), M3.v(sk.R[B.bn["hand" + s]], B.fist[s]), .92); } },
  "sissy-squat": { cam: { turn: -62, dist: 52, at: [0, .8, .3] }, tempo: [3, .3, 1.6, .5], keys: [
    { hips: [0, .75, 0], pelvis: [-1, 0, 0], head: [2, 0, 0], armR: { at: [-2.55, 2.0, 1.9], bar: [0, -1, 0], elbow: [-1, -.6, -.4] }, armL: { on: "chest", at: [-.75, 4.5, 1.95], bar: [-.35, 1, 0], elbow: [1, -.6, .2] }, leg: { at: ball(.72, -.6, 30), knee: [.12, 0, 1], foot: [30, 5, 0] } },
    { hips: [0, -3.55, -.55], pelvis: [-41, 0, 0], spine: [5, 0, 0], head: [18, 0, 0], armR: { at: [-2.55, 2.0, 1.9], bar: [0, -1, 0], elbow: [-1, -.6, -.4] }, armL: { on: "chest", at: [-.75, 4.5, 1.95], bar: [-.35, 1, 0], elbow: [1, -.6, .2] }, leg: { at: ball(.72, -.6, 52), knee: [.12, 0, 1], foot: [52, 5, 0] } }],
    kit(o) { Kit.rod(o, [-2.55, GY, 1.9], [-2.55, 9.5, 1.9], .2, STEEL, 12); Kit.box(o, [-2.55, GY + .1, 1.9], [.9, .1, .9], IRON); } },
  "chin-up": { cam: { turn: 150, dist: 65, at: [0, 4.2, 0] }, tempo: [1.4, .3, 2.6, .5], up: true, keys: [
    { hold: 1, hips: [0, -.72, .35], pelvis: [1, 0, 0], spine: [-2, 0, 0], head: [-4, 0, 0], arm: { at: [1.75, 13.2, .55], bar: [-1, 0, 0], elbow: [.35, -.2, 1], sho: .42, clav: .2, shrug: 10 }, leg: { on: "hips", at: [.5, -5.3, -3.6], knee: [.1, 0, 1], foot: [44, 0, 0] } },
    { hold: 1, hips: [0, 6.4, -.35], pelvis: [-6, 0, 0], spine: [-13, 0, 0], head: [-9, 0, 0], arm: { at: [1.75, 13.2, .55], bar: [-1, 0, 0], elbow: [.55, -1, .35], sho: .2, clav: .06, shrug: -4 }, leg: { on: "hips", at: [.5, -5.3, -3.6], knee: [.1, 0, 1], foot: [44, 0, 0] } }],
    kit(o) { highBar(o); } },
  "one-arm-row": { cam: { turn: 122, dist: 44, at: [0, -2.0, 1.3] }, tempo: [1.1, .4, 2.2, .4], up: true, keys: [
    { hips: [0, -.95, -1.7], pelvis: [60, 0, 0], spine: [6, -6, 0], head: [-22, 0, 0], armL: { at: [1.55, -2.7, 4.3], bar: [.25, 0, -1], elbow: [1, 0, -.6] }, armR: { at: [-2.0, -2.9, 3.5], bar: [0, .05, -1], elbow: [-.5, 1, -1], sho: .4, clav: .2 }, legL: { at: [1.25, -7.4577, .7], knee: [.25, 0, 1], foot: [0, 10, 0] }, legR: { at: [-1.5, -7.4577, -1.9], knee: [-.25, 0, 1], foot: [0, 16, 0] } },
    { hips: [0, -.95, -1.7], pelvis: [59, 0, 0], spine: [2, 5, 0], head: [-22, 0, 0], armL: { at: [1.55, -2.7, 4.3], bar: [.25, 0, -1], elbow: [1, 0, -.6] }, armR: { at: [-2.15, .75, .75], bar: [0, .25, -1], elbow: [-.35, .35, -1], sho: .24, clav: .1 }, legL: { at: [1.25, -7.4577, .7], knee: [.25, 0, 1], foot: [0, 10, 0] }, legR: { at: [-1.5, -7.4577, -1.9], knee: [-.25, 0, 1], foot: [0, 16, 0] } }],
    kit(o, sk, B) { bell(o, gripAt(B, sk, "R"), M3.v(sk.R[B.bn.handR], B.fist.R), 1.12); Kit.box(o, [1.7, -3.45, 5.2], [1.3, .3, 2.3], PAD); for (const z of [3.5, 6.9]) { Kit.rod(o, [.8, -3.7, z], [.8, GY, z], .14, STEEL, 8); Kit.rod(o, [2.6, -3.7, z], [2.6, GY, z], .14, STEEL, 8); } } },
  "calf-raise": { cam: { turn: 142, dist: 53, at: [0, 1.3, 0] }, tempo: [1.2, .8, 2.2, .5], up: true, keys: [
    { hips: [0, -.15, 0], head: [2, 0, 0], armL: { dir: [.30, -1, -.02], fore: [.05, -1, .22] }, armR: { at: [-2.6, 3.0, 1.9], bar: [0, -1, 0], elbow: [-.7, -1, -.7] }, leg: { at: ball(.8, -.6, -20, GY + .95), knee: [.1, 0, 1], foot: [-20, 5, 0] } },
    { hips: [0, 2.02, .1], head: [2, 0, 0], armL: { dir: [.30, -1, -.02], fore: [.05, -1, .22] }, armR: { at: [-2.6, 3.0, 1.9], bar: [0, -1, 0], elbow: [-.7, -1, -.7] }, leg: { at: ball(.8, -.6, 42, GY + .95), knee: [.1, 0, 1], foot: [42, 5, 0] } }],
    kit(o, sk, B) { Kit.box(o, [0, GY + .47, 1.75], [2.1, .47, 1.0], WOOD); Kit.rod(o, [-2.6, GY, 1.9], [-2.6, 9.5, 1.9], .2, STEEL, 12); bell(o, gripAt(B, sk, "L"), M3.v(sk.R[B.bn.handL], B.fist.L), 1); } },
  /* ---------- traps ---------- */
  "barbell-shrug": { cam: { turn: 150, dist: 50, at: [0, .8, 0] }, tempo: [1.1, 1, 2.4, .5], up: true, keys: [
    { hips: [0, -.05, -.15], pelvis: [5, 0, 0], spine: [0, 0, 0], head: [-3, 0, 0], arm: { at: [2.35, -2, 1.5], bar: [1, 0, 0], elbow: [.6, 0, -1], sho: .2, clav: .1, shrug: -5 }, leg: stand(.95) },
    { hips: [0, -.05, -.15], pelvis: [4, 0, 0], spine: [-2, 0, 0], head: [-2, 0, 0], arm: { at: [2.35, -1, 1.5], bar: [1, 0, 0], elbow: [.6, 0, -1], sho: .2, clav: .1, shrug: 23 }, leg: stand(.95) }],
    kit(o, sk, B) { barbell(o, sk, B); } },
  "dumbbell-shrug": { cam: { turn: 160, dist: 50, at: [0, .8, 0] }, tempo: [1.1, 1, 2.4, .5], up: true, keys: [
    { hips: [0, 0, 0], pelvis: [2, 0, 0], head: [-1, 0, 0], arm: { at: [2.95, -2, .1], bar: [0, 0, -1], elbow: [.6, 0, -1], sho: .2, clav: .1, shrug: -5 }, leg: stand(.95) },
    { hips: [0, 0, 0], pelvis: [2, 0, 0], spine: [-2, 0, 0], head: [0, 0, 0], arm: { at: [2.95, -1, .1], bar: [0, 0, -1], elbow: [.6, 0, -1], sho: .2, clav: .1, shrug: 23 }, leg: stand(.95) }],
    kit(o, sk, B) { bells(o, sk, B, 1.2); } },
  "farmers-carry": { cam: { turn: -34, dist: 51, at: [0, .4, 0] }, tempo: [1.15, 0, 0, 0], loop: true, keys: stride({ len: 2.0, lift: .75, arms: () => ({ arm: { at: [3.0, -2, .15], bar: [0, 0, -1], elbow: [.6, 0, -1], sho: .2, clav: .1, shrug: -4 } }) }),
    kit(o, sk, B) { bells(o, sk, B, 1.25); } },
  "rack-pull": { cam: { turn: 128, dist: 53, at: [0, .2, 0] }, tempo: [1.3, .8, 2.3, .6], up: true, keys: [
    { hips: [0, -.62, -1.75], pelvis: [41, 0, 0], spine: [2, 0, 0], head: [-26, 0, 0], arm: { at: [2.25, -4.2, 1.35], bar: [1, 0, 0], elbow: [1, 0, -.5], sho: .2, clav: .1 }, leg: stand(1.05, 10) },
    { hips: [0, .04, .12], pelvis: [-1, 0, 0], spine: [-3, 0, 0], head: [1, 0, 0], arm: { at: [2.25, -1.9, 1.75], bar: [1, 0, 0], elbow: [1, 0, -.5], sho: .24, clav: .12 }, leg: stand(1.05, 10) }],
    kit(o, sk, B) { barbell(o, sk, B, { r: 2.0 }); for (const s of [-1, 1]) { Kit.rod(o, [s * 4.6, GY, 3.5], [s * 4.6, 5.2, 3.5], .22, IRON, 8); Kit.rod(o, [s * 4.6, GY + .1, 3.5], [s * 4.6, GY + .1, -1.2], .16, IRON, 8); Kit.box(o, [s * 4.6, -3.28, 1.7], [.16, .14, 1.9], STEEL); } Kit.rod(o, [-4.6, 5.2, 3.5], [4.6, 5.2, 3.5], .18, IRON, 8); } },
  "upright-row": { cam: { turn: -28, dist: 50, at: [0, .8, 0] }, tempo: [1.2, .5, 2.3, .4], up: true, keys: [
    { hips: [0, 0, 0], pelvis: [2, 0, 0], head: [0, 0, 0], arm: { at: [2.15, -.4, 1.55], bar: [1, 0, 0], elbow: [1, .3, -.3], sho: .22, clav: .1 }, leg: stand(.95) },
    { hips: [0, 0, 0], pelvis: [1, 0, 0], spine: [-2, 0, 0], head: [0, 0, 0], arm: { at: [2.15, 3.55, 2.4], bar: [1, 0, 0], elbow: [1, 1.0, .1], sho: .34, clav: .22, shrug: 6 }, leg: stand(.95) }],
    kit(o, sk, B) { barbell(o, sk, B, { r: 1.35, two: false }); } },
  "prone-y-raise": { cam: { turn: 132, dist: 50, at: [0, -1.2, 1.2] }, tempo: [1.3, 1, 2.2, .4], up: true, keys: [
    { hips: [0, -2.0, -1.0], pelvis: [47, 0, 0], spine: [2, 0, 0], head: [-14, 0, 0], arm: { dir: [.10, -.66, .75], fore: [.10, -.66, .75], bar: [-.1, -1, -.9], sho: .3, clav: .15 }, leg: { at: tread(1.1, -5.6, 36), knee: [.15, -.2, 1], foot: [36, 6, 0], toe: 36 } },
    { hips: [0, -2.0, -1.0], pelvis: [47, 0, 0], spine: [-2, 0, 0], head: [-14, 0, 0], arm: { dir: [.60, .82, .03], fore: [.60, .82, .03], bar: [0, -.6, .8], sho: .34, clav: .2, shrug: -4 }, leg: { at: tread(1.1, -5.6, 36), knee: [.15, -.2, 1], foot: [36, 6, 0], toe: 36 } }],
    kit(o, sk, B) { bells(o, sk, B, .62); this.seat(o, sk); },
    seat(o, sk) { const R = M3.axis([1, 0, 0], 47), c = [0, -1.55, 2.25]; Kit.box(o, V.a(c, M3.v(R, [0, .25, .3])), [1.25, 2.9, .3], PAD, R); Kit.rod(o, V.a(c, M3.v(R, [0, 1.6, .6])), [0, GY, 5.4], .18, STEEL, 8); Kit.rod(o, V.a(c, M3.v(R, [0, -2.4, .6])), [0, GY, .6], .18, STEEL, 8); Kit.rod(o, [0, GY + .15, -.4], [0, GY + .15, 6.4], .16, STEEL, 8); for (const z of [-.4, 6.4]) Kit.rod(o, [-1.3, GY + .15, z], [1.3, GY + .15, z], .16, STEEL, 8); } },
  "face-pull": { cam: { turn: 146, dist: 54, at: [0, 1.0, 2.2] }, tempo: [1.1, 1, 2.2, .4], up: true, keys: [
    { hips: [0, -.35, -.6], pelvis: [-3, 0, 0], spine: [3, 0, 0], head: [0, 0, 0], arm: { at: [.55, 6.5, 6.0], bar: [.35, -1, .1], elbow: [1, .1, 0], sho: .34, clav: .2 }, legL: { at: [1.15, -7.4577, 1.1], knee: [.2, 0, 1], foot: [0, 8, 0] }, legR: { at: [-1.15, -7.4577, -1.3], knee: [-.2, 0, 1], foot: [0, 14, 0] } },
    { hips: [0, -.35, -.6], pelvis: [-3, 0, 0], spine: [-4, 0, 0], head: [0, 0, 0], arm: { at: [2.05, 7.7, 1.75], bar: [.5, -.6, .55], elbow: [1, .15, -.45], sho: .3, clav: .16, shrug: 2 }, legL: { at: [1.15, -7.4577, 1.1], knee: [.2, 0, 1], foot: [0, 8, 0] }, legR: { at: [-1.15, -7.4577, -1.3], knee: [-.2, 0, 1], foot: [0, 14, 0] } }],
    kit(o, sk, B) { const a = gripAt(B, sk, "L"), b = gripAt(B, sk, "R"), m = V.m(a, b, .5), at = [0, 8.6, 9.4], k = V.a(m, V.k(V.n(V.s(at, m)), .9)); tower(o, at, k, 2.4); Kit.rod(o, V.a(k, [-.12, 0, 0]), V.a(k, [.12, 0, 0]), .16, STEEL, 8); for (const s of ["L", "R"]) { const g = gripAt(B, sk, s), ax = M3.v(sk.R[B.bn["hand" + s]], B.fist[s]), hi = V.a(g, V.k(ax, -.42)), lo = V.a(g, V.k(ax, .5)); Kit.rod(o, k, hi, .11, WOOD, 7); Kit.rod(o, hi, lo, .12, WOOD, 7); Kit.rod(o, lo, V.a(lo, V.k(ax, .22)), .2, IRON, 8); } } },
  /* ---------- the muscles that had no moves, or only one ---------- */
  "suitcase-carry": { cam: { turn: 28, dist: 51, at: [0, .4, 0] }, tempo: [1.15, 0, 0, 0], loop: true, keys: stride({ len: 2.0, lift: .75, sway: .1, arms: (a) => ({ armR: { at: [-3.05, -2, .15], bar: [0, 0, -1], elbow: [-.6, 0, -1], sho: .2, clav: .1, shrug: -4 }, armL: { dir: [.36, -1, -.16 * Math.cos(a)], fore: [.05, -1, .34 - .26 * Math.cos(a)] } }) }),
    kit(o, sk, B) { bell(o, gripAt(B, sk, "R"), M3.v(sk.R[B.bn.handR], B.fist.R), 1.35); } },
  "cossack-squat": { cam: { turn: 0, tilt: 5, dist: 52, at: [0, -1.4, 0] }, tempo: [2.6, .6, 2.6, .6], keys: [
    { hips: [3.7, -5.0, -1.5], pelvis: [30, 6, 0], spine: [6, 0, 0], head: [-18, -6, 0], arm: FRONT, legL: step(4.9, -.3, 0, 0, 34, .8), legR: step(-4.9, -.3, -56, 0, 42, .5) },
    { hips: [0, -2.2, -.8], pelvis: [20, 0, 0], spine: [4, 0, 0], head: [-12, 0, 0], arm: FRONT, legL: step(4.9, -.3, 0, 0, 34, .5), legR: step(-4.9, -.3, 0, 0, 34, .5) },
    { hips: [-3.7, -5.0, -1.5], pelvis: [30, -6, 0], spine: [6, 0, 0], head: [-18, 6, 0], arm: FRONT, legL: step(4.9, -.3, -56, 0, 42, .5), legR: step(-4.9, -.3, 0, 0, 34, .8) }],
    kit() {} },
  "copenhagen-plank": { cam: { turn: 16, tilt: 8, dist: 49, at: [0, -4.3, 0] }, tempo: [1.6, 4, 1.8, .8], up: true, keys: [
    { hips: [-.36, -6.43, .3], pelvis: [0, 0, 84], spine: [0, 0, -28], head: [0, 0, 8], armR: { at: [-5.9, GY + .5, 4.05], bar: [0, 1, 0], elbow: [0, -1, -.1], sho: .2, clav: .1 }, armL: { dir: [.34, -1, -.06], fore: [-.06, -1, .16] }, legL: { at: [8.25, GY + 3.9, .4], knee: [0, 0, 1], foot: [0, 0, 76], any: true }, legR: { at: [8.0, GY + .5, .3], knee: [0, 0, 1], foot: [0, 0, -88], any: true } },
    { hips: [-.65, -5.36, .3], pelvis: [0, 0, 76], spine: [0, 0, 0], head: [0, 0, 0], armR: { at: [-5.9, GY + .5, 4.05], bar: [0, 1, 0], elbow: [0, -1, -.1], sho: .2, clav: .1 }, armL: { dir: [.34, -1, -.06], fore: [-.06, -1, .16] }, legL: { at: [8.25, GY + 3.9, .4], knee: [0, 0, 1], foot: [0, 0, 76], any: true }, legR: { at: [7.95, GY + 2.1, .3], knee: [0, 0, 1], foot: [0, 0, -80], any: true } }],
    kit(o) { Kit.box(o, [8.4, GY + 3.16, .4], [1.2, .28, 1.6], PAD); for (const x of [7.5, 9.3]) for (const z of [-.8, 1.8]) Kit.rod(o, [x, GY + 2.9, z], [x, GY, z], .14, STEEL, 8); } },
  "single-leg-calf-raise": { cam: { turn: 142, dist: 56, at: [0, 1.7, 0] }, tempo: [1.2, 1, 2.2, 1.5], up: true, keys: [[-20, .2, 0], [6, .98, .04], [42, 1.9, .1]].map(([q, h, z]) => ({ hips: [-.62, h, z], pelvis: [0, 0, -1], head: [2, 0, 0], armL: { dir: [.34, -1, -.02], fore: [.05, -1, .22] }, armR: { at: [-3.1, 3.0, 1.9], bar: [0, -1, 0], elbow: [-.7, -1, -.7] }, legR: q < 0 ? { at: ball(-.75, -.6, q, GY + .95), knee: [-.1, 0, 1], foot: [q, 5, 0], toe: 0 } : step(-.75, -.6, q, .95, 5), legL: { at: [.05, -5.5 + h, -1.75], knee: [.25, -.3, 1], foot: [48, 4, 0] } })),
    kit(o, sk, B) { Kit.box(o, [0, GY + .47, 1.75], [2.1, .47, 1.0], WOOD); Kit.rod(o, [-3.1, GY, 1.9], [-3.1, 9.9, 1.9], .2, STEEL, 12); bell(o, gripAt(B, sk, "L"), M3.v(sk.R[B.bn.handL], B.fist.L), 1); } },
  "heel-walk": { cam: { turn: -48, dist: 51, at: [0, .4, 0] }, tempo: [1.0, 0, 0, 0], loop: true, keys: stride({ len: 1.25, lift: .3, sway: .1, lean: 1, heels: true, arms: (a) => ({ armL: { dir: [.36, -1, -.13 * Math.cos(a)], fore: [.05, -1, .36 - .22 * Math.cos(a)] }, armR: { dir: [-.36, -1, .13 * Math.cos(a)], fore: [-.05, -1, .36 + .22 * Math.cos(a)] } }) }), kit() {} },
  /* ---------- main lifts ---------- */
  "barbell-squat": { cam: { turn: -40, dist: 54, at: [0, .7, 0] }, tempo: [2.4, 1, 1.3, .6], keys: [
    { hips: [0, .05, -.05], pelvis: [4, 0, 0], spine: [0, 0, 0], head: [0, 0, 0], arm: { on: "chest", at: [4.0, 6.0, -1.25], bar: [1, 0, 0], elbow: [.3, -1, -.35], sho: .3, clav: .12 }, leg: { at: [1.75, -7.4577, 0], knee: [.45, 0, 1], foot: [0, 24, 0] } },
    { hips: [0, -4.95, -1.75], pelvis: [31, 0, 0], spine: [5, 0, 0], head: [-22, 0, 0], arm: { on: "chest", at: [4.0, 6.0, -1.25], bar: [1, 0, 0], elbow: [.3, -1, -.35], sho: .3, clav: .12 }, leg: { at: [1.75, -7.4577, 0], knee: [.68, 0, 1], foot: [0, 24, 0] } }],
    kit(o, sk, B) { barbell(o, sk, B, { r: 2.1, w: 5.9 }); } },
  "romanian-deadlift": { cam: { turn: 122, dist: 53, at: [0, .2, 0] }, tempo: [3, .4, 1.4, .5], keys: [
    { hips: [0, .02, 0], pelvis: [1, 0, 0], head: [0, 0, 0], arm: hang(2.2, -2, 1.75, [1, 0, 0]), leg: stand(1.0) },
    { hips: [0, -.62, -2.75], pelvis: [68, 0, 0], spine: [3, 0, 0], head: [-34, 0, 0], arm: hang(2.2, -6.5, 1.15, [1, 0, 0]), leg: stand(1.0) }],
    kit(o, sk, B) { barbell(o, sk, B, { r: 2.1 }); } },
  "single-leg-rdl": { cam: { turn: 116, dist: 56, at: [-1.6, -.4, 0] }, tempo: [2.8, .4, 1.5, .5], keys: [
    { hips: [-.55, 0, 0], pelvis: [1, 0, 0], head: [0, 0, 0], armR: hang(-2.75, -2, .3), armL: { dir: [.42, -1, .04], fore: [.18, -1, .28] }, legL: { at: [.35, -7.4577, 0], knee: [.1, 0, 1], foot: [0, 5, 0] }, legR: { at: [-.95, -6.55, -1.5], knee: [-.1, 0, 1], foot: [34, 4, 0], toe: 10 } },
    { hips: [-.55, -.5, -1.9], pelvis: [76, 0, 0], spine: [3, 0, 0], head: [-30, 0, 0], armR: hang(-1.7, -6.5, 1.5, [-.35, 0, -1]), armL: { dir: [.95, -.05, .42], fore: [1, .05, .55] }, legL: { at: [.35, -7.4577, 0], knee: [.1, 0, 1], foot: [0, 5, 0] }, legR: { on: "hips", at: [-1.15, -7.45, .2], knee: [0, -1, .2], foot: [18, 0, 0] } }],
    kit(o, sk, B) { bell(o, gripAt(B, sk, "R"), M3.v(sk.R[B.bn.handR], B.fist.R), 1.1); } },
  "rfess": { cam: { turn: -58, dist: 54, at: [.6, -.4, 0] }, tempo: [2.2, .5, 1.3, .4], keys: [
    { hips: [0, -.45, -.2], pelvis: [8, 0, 0], head: [-5, 0, 0], arm: hang(2.9, -6, .5), legL: { at: [.95, -7.4577, 2.3], knee: [.12, 0, 1], foot: [0, 6, 0] }, legR: { at: [-.95, GY + 4.85, -4.9], knee: [-.1, -.6, 1], foot: [156, 0, 0], toe: -14 } },
    { hips: [0, -4.55, -.75], pelvis: [16, 0, 0], head: [-11, 0, 0], arm: hang(2.9, -9, .5), legL: { at: [.95, -7.4577, 2.3], knee: [.12, 0, 1], foot: [0, 6, 0] }, legR: { at: [-.95, GY + 4.85, -4.9], knee: [-.1, -1, .5], foot: [164, 0, 0], toe: -10 } }],
    kit(o, sk, B) { bells(o, sk, B, .95); Kit.box(o, [0, GY + 3.95, -6.1], [2.4, .28, 1.2], PAD); for (const x of [-1.9, 1.9]) for (const z of [-7.0, -5.2]) Kit.rod(o, [x, GY + 3.7, z], [x, GY, z], .15, STEEL, 8); } },
  "overhead-press": { cam: { turn: -24, dist: 66, at: [0, 2.8, 0] }, tempo: [1.3, .4, 2.4, .3], up: true, keys: [
    { hips: [0, 0, 0], pelvis: [0, 0, 0], head: [0, 0, 0], arm: { at: [3.3, 6.45, .85], bar: [1, 0, -.25], elbow: [.5, -1, .3], sho: .3, clav: .12 }, leg: stand(1.15, 10) },
    { hips: [0, 0, 0], pelvis: [0, 0, 0], head: [-2, 0, 0], arm: { at: [1.95, 15, .1], bar: [1, 0, 0], elbow: [1, -.1, .2], sho: .42, clav: .2, shrug: 7 }, leg: stand(1.15, 10) }],
    kit(o, sk, B) { bells(o, sk, B, .95); } },
  "incline-db-press": { cam: { turn: -44, dist: 56, at: [.4, -.9, 0] }, tempo: [2.4, .4, 1.3, .4], keys: [
    { hips: [0, -4.15, 1.5], pelvis: [-57, 0, 0], spine: [-3, 0, 0], head: [12, 0, 0], arm: { at: [1.75, 9, -1.9], soft: 1, bar: [1, 0, 0], elbow: [1, -.2, .5], sho: .3, clav: .12 }, leg: { at: [2.0, -7.4577, 5.7], knee: [.3, 1, .6], foot: [0, 14, 0] } },
    { hips: [0, -4.15, 1.5], pelvis: [-57, 0, 0], spine: [-6, 0, 0], head: [12, 0, 0], arm: { at: [4.0, 1.75, -1.75], bar: [1, .1, .3], elbow: [.6, -1, .2], sho: .16, clav: .05, reach: 8 }, leg: { at: [2.0, -7.4577, 5.7], knee: [.3, 1, .6], foot: [0, 14, 0] } }],
    kit(o, sk, B) { bells(o, sk, B, 1.05); this.seat(o, sk); },
    seat(o, sk) { const R = M3.axis([1, 0, 0], -57), c = V.a(sk.H[0], M3.v(R, [0, 3.2, -1.5])); Kit.box(o, c, [1.25, 3.7, .28], PAD, R); Kit.box(o, [0, GY + 3.7, 2.2], [1.25, .28, 1.5], PAD, M3.axis([1, 0, 0], -8)); Kit.rod(o, V.a(c, M3.v(R, [0, 2.2, -.3])), [0, GY + .15, -3.6], .17, STEEL, 8); Kit.rod(o, [0, GY + 3.4, 2.4], [0, GY + .15, 2.4], .17, STEEL, 8); Kit.rod(o, [0, GY + .15, -3.9], [0, GY + .15, 2.6], .15, STEEL, 8); for (const z of [-3.9, 2.6]) Kit.rod(o, [-1.5, GY + .15, z], [1.5, GY + .15, z], .15, STEEL, 8); } },
  "weighted-dip": { cam: { turn: -36, dist: 58, at: [0, 1.4, 0] }, tempo: [2.4, .4, 1.2, .5], keys: [
    { hold: 1, hips: [0, 1.85, -.2], pelvis: [9, 0, 0], head: [-3, 0, 0], arm: { at: [2.85, 1.0, .5], bar: [0, 0, -1], elbow: [.4, 0, -1], sho: .16, clav: .06, shrug: -4 }, leg: { on: "hips", at: [.62, -5.7, -2.7], knee: [.1, 0, 1], foot: [42, 0, 0] } },
    { hold: 1, hips: [0, -1.5, -1.0], pelvis: [25, 0, 0], spine: [2, 0, 0], head: [-16, 0, 0], arm: { at: [2.85, 1.0, .5], bar: [0, 0, -1], elbow: [.4, .3, -1], sho: .2, clav: .08, shrug: 2 }, leg: { on: "hips", at: [.62, -5.7, -2.7], knee: [.1, 0, 1], foot: [42, 0, 0] } }],
    kit(o, sk) { for (const x of [-2.85, 2.85]) { Kit.rod(o, [x, 1.0, -2.2], [x, 1.0, 2.6], .2, STEEL, 12); for (const z of [-2.2, 2.6]) Kit.rod(o, [x, 1.0, z], [x, GY + .12, z], .18, IRON, 8); Kit.rod(o, [x, GY + .12, -3.0], [x, GY + .12, 3.4], .16, IRON, 8); } const h = sk.H[0], w = V.a(h, M3.v(sk.R[0], [0, .35, 1.55])), p = [0, h[1] - 3.6, w[2] + .35]; for (const s of [-1, 1]) Kit.rod(o, V.a(h, M3.v(sk.R[0], [s * 1.3, .5, .75])), V.a(p, [0, 1.55, 0]), .07, STEEL, 6); Kit.rod(o, V.a(p, [0, 0, -.17]), V.a(p, [0, 0, .17]), 1.55, IRON, 26); Kit.rod(o, V.a(p, [0, 0, -.2]), V.a(p, [0, 0, .2]), .45, STEEL, 14); } },
  "pull-up": { cam: { turn: 152, dist: 65, at: [0, 4.2, 0] }, tempo: [1.3, .5, 2.6, .6], up: true, keys: [
    { hold: 1, hips: [0, -.72, .35], pelvis: [1, 0, 0], spine: [-2, 0, 0], head: [-4, 0, 0], arm: { at: [2.75, 13.2, .55], bar: [1, 0, 0], elbow: [1, -.1, .3], sho: .42, clav: .2, shrug: 10 }, leg: { on: "hips", at: [.5, -5.3, -3.6], knee: [.1, 0, 1], foot: [44, 0, 0] } },
    { hold: 1, hips: [0, 6.3, -.5], pelvis: [-8, 0, 0], spine: [-12, 0, 0], head: [-6, 0, 0], arm: { at: [2.75, 13.2, .55], bar: [1, 0, 0], elbow: [1, -1, -.15], sho: .2, clav: .06, shrug: -6 }, leg: { on: "hips", at: [.5, -5.3, -3.6], knee: [.1, 0, 1], foot: [44, 0, 0] } }],
    kit(o) { highBar(o); } },
  "wide-grip-pull-up": { cam: { turn: 160, dist: 65, at: [0, 4.2, 0] }, tempo: [1.5, 1, 3, .6], up: true, keys: [
    { hold: 1, hips: [0, -.18, .35], pelvis: [1, 0, 0], spine: [-2, 0, 0], head: [-4, 0, 0], arm: { at: [4.15, 13.2, .55], bar: [1, 0, 0], elbow: [1, -.2, .2], sho: .40, clav: .2, shrug: 9 }, leg: { on: "hips", at: [.5, -5.3, -3.6], knee: [.1, 0, 1], foot: [44, 0, 0] } },
    { hold: 1, hips: [0, 6.2, -.55], pelvis: [-9, 0, 0], spine: [-13, 0, 0], head: [-5, 0, 0], arm: { at: [4.15, 13.2, .55], bar: [1, 0, 0], elbow: [.6, -1, -.2], sho: .2, clav: .06, shrug: -7 }, leg: { on: "hips", at: [.5, -5.3, -3.6], knee: [.1, 0, 1], foot: [44, 0, 0] } }],
    kit(o) { highBar(o, 13.2, .55, 5.6); } },
  "neutral-grip-pull-up": { cam: { turn: 146, dist: 65, at: [0, 4.2, 0] }, tempo: [1.4, 1, 3, .6], up: true, keys: [
    { hold: 1, hips: [0, -.72, .35], pelvis: [1, 0, 0], spine: [-2, 0, 0], head: [-4, 0, 0], arm: { at: [1.95, 13.2, .55], bar: [0, 0, 1], elbow: [.7, -.1, 1], sho: .42, clav: .2, shrug: 10 }, leg: { on: "hips", at: [.5, -5.3, -3.6], knee: [.1, 0, 1], foot: [44, 0, 0] } },
    { hold: 1, hips: [0, 6.4, -.4], pelvis: [-6, 0, 0], spine: [-12, 0, 0], head: [-9, 0, 0], arm: { at: [1.95, 13.2, .55], bar: [0, 0, 1], elbow: [.75, -1, .3], sho: .2, clav: .06, shrug: -5 }, leg: { on: "hips", at: [.5, -5.3, -3.6], knee: [.1, 0, 1], foot: [44, 0, 0] } }],
    kit(o) { Kit.rod(o, [-4.4, 13.6, -1.0], [4.4, 13.6, -1.0], .19, STEEL, 12); for (const x of [-4.4, 4.4]) Kit.rod(o, [x, 13.6, -1.0], [x, 14.4, -2.6], .16, IRON, 10); for (const x of [-1.95, 1.95]) { Kit.rod(o, [x, 13.2, -.75], [x, 13.2, 1.75], .18, STEEL, 12); Kit.rod(o, [x, 13.2, -.75], [x, 13.6, -1.0], .16, STEEL, 10); } } },
  "barbell-row": { cam: { turn: 124, dist: 50, at: [0, -.9, .6] }, tempo: [1.2, .6, 2.3, .4], up: true, keys: [
    { hips: [0, -1.0, -2.45], pelvis: [64, 0, 0], spine: [5, 0, 0], head: [-34, 0, 0], arm: hang(2.45, -7, 1.7, [1, 0, 0], { sho: .3, clav: .16, reach: -6 }), leg: stand(1.1, 10) },
    { hips: [0, -1.0, -2.45], pelvis: [63, 0, 0], spine: [0, 0, 0], head: [-32, 0, 0], arm: { at: [2.45, -1.0, -.1], bar: [1, 0, 0], elbow: [.55, .7, -1], sho: .2, clav: .06, reach: 12 }, leg: stand(1.1, 10) }],
    kit(o, sk, B) { barbell(o, sk, B, { r: 1.9 }); } },
  "lat-pulldown": { cam: { turn: 150, dist: 63, at: [0, 1.9, 1.5] }, tempo: [1.3, .7, 2.6, .5], up: true, keys: [
    { hips: [0, -3.75, 0], pelvis: [-4, 0, 0], spine: [-2, 0, 0], head: [-4, 0, 0], arm: { at: [4.0, 9.5, .95], bar: [1, -.12, 0], elbow: [1, -.2, .3], sho: .4, clav: .2, shrug: 9 }, leg: { at: [1.5, -7.4577, 3.9], knee: [.15, 1, 1], foot: [0, 8, 0] } },
    { hips: [0, -3.75, 0], pelvis: [-12, 0, 0], spine: [-10, 0, 0], head: [-2, 0, 0], arm: { at: [4.0, 2.2, 1.4], bar: [1, -.12, 0], elbow: [.45, -1, -.45], sho: .2, clav: .06, shrug: -7, reach: 8 }, leg: { at: [1.5, -7.4577, 3.9], knee: [.15, 1, 1], foot: [0, 8, 0] } }],
    kit(o, sk, B) { const a = gripAt(B, sk, "L"), b = gripAt(B, sk, "R"), c = V.m(a, b, .5), x = V.n(V.s(a, b)), at = (k, y = 0) => V.a(V.a(c, V.k(x, k)), [0, y, 0]); Kit.rod(o, at(-3.1, .12), at(3.1, .12), .13, STEEL, 10); for (const s of [-1, 1]) Kit.rod(o, at(s * 3.1, .12), at(s * 5.1, -.3), .13, STEEL, 10); tower(o, [0, 11.2, 1.3], V.a(c, [0, .3, 0]), 1.4, 4.7); Kit.box(o, [0, GY + 4.25, -.2], [1.5, .26, 1.6], PAD); Kit.rod(o, [0, GY + 4.0, -.2], [0, GY + .15, -.2], .2, STEEL, 8); Kit.rod(o, [0, GY + .15, -1.6], [0, GY + .15, 6.4], .17, STEEL, 8); Kit.rod(o, [-2.4, -1.35, 2.7], [2.4, -1.35, 2.7], .42, PAD, 12); Kit.rod(o, [0, -1.35, 2.7], [0, -1.35, 5.8], .14, STEEL, 8); } },
  "dumbbell-curl": { cam: { turn: -26, dist: 50, at: [0, .8, 0] }, tempo: [1.3, .5, 2.4, .4], up: true, keys: [
    { hips: [0, 0, 0], pelvis: [1, 0, 0], head: [0, 0, 0], arm: { dir: [.26, -1, -.02], fore: [.20, -1, .10], bar: [-.25, 0, -1] }, leg: stand(.95) },
    { hips: [0, 0, 0], pelvis: [1, 0, 0], head: [0, 0, 0], arm: { dir: [.25, -1, .04], fore: [.22, -.08, 1], bar: [-1, -.05, 0] }, leg: stand(.95) },
    { hips: [0, 0, 0], pelvis: [0, 0, 0], head: [0, 0, 0], arm: { dir: [.24, -1, .16], fore: [.10, 1, .42], bar: [-1, 0, .1] }, leg: stand(.95) }],
    kit(o, sk, B) { bells(o, sk, B, .9); } },
  "hammer-curl": { cam: { turn: -38, dist: 50, at: [0, .8, 0] }, tempo: [1.3, .5, 2.4, .4], up: true, keys: [
    { hips: [0, 0, 0], pelvis: [1, 0, 0], head: [0, 0, 0], arm: { dir: [.26, -1, -.02], fore: [.20, -1, .10], bar: [0, 0, -1] }, leg: stand(.95) },
    { hips: [0, 0, 0], pelvis: [1, 0, 0], head: [0, 0, 0], arm: { dir: [.25, -1, .04], fore: [.18, -.08, 1], bar: [0, -1, 0] }, leg: stand(.95) },
    { hips: [0, 0, 0], pelvis: [0, 0, 0], head: [0, 0, 0], arm: { dir: [.24, -1, .16], fore: [.08, 1, .42], bar: [0, -.35, 1] }, leg: stand(.95) }],
    kit(o, sk, B) { bells(o, sk, B, .95); } },
  "lateral-raise": { cam: { turn: -20, dist: 50, at: [0, .8, 0] }, tempo: [1.2, .4, 2.6, .3], up: true, keys: [
    { hips: [0, 0, 0], pelvis: [3, 0, 0], head: [-1, 0, 0], arm: { dir: [.28, -1, .05], fore: [.14, -1, .26], bar: [0, -.1, -1] }, leg: stand(.95) },
    { hips: [0, 0, 0], pelvis: [3, 0, 0], head: [-1, 0, 0], arm: { dir: [1, .03, .20], fore: [1, -.02, .42], bar: [.3, .12, -1], sho: .3, clav: .14 }, leg: stand(.95) }],
    kit(o, sk, B) { bells(o, sk, B, .75); } },
  "overhead-extension": { hands: "LR", cam: { turn: 118, dist: 60, at: [0, 1.3, 0] }, tempo: [2.4, .5, 1.3, .4], keys: [
    { hips: [0, -3.85, 0], pelvis: [0, 0, 0], spine: [-2, 0, 0], head: [2, 0, 0], arm: { at: [.5, 9.4, -.3], soft: 1, palm: [0, 1, 0], fingers: [-.45, 0, -1], elbow: [.6, .2, 1], sho: .42, clav: .2, shrug: 6 }, leg: { at: [1.5, -7.4577, 3.9], knee: [.15, 1, 1], foot: [0, 10, 0] } },
    { hips: [0, -3.85, 0], pelvis: [0, 0, 0], spine: [-4, 0, 0], head: [6, 0, 0], arm: { at: [.5, 4.6, -2.5], soft: 1, palm: [0, 1, 0], fingers: [-.45, -.1, -1], elbow: [.35, 1, .55], sho: .42, clav: .2, shrug: 4 }, leg: { at: [1.5, -7.4577, 3.9], knee: [.15, 1, 1], foot: [0, 10, 0] } }],
    kit(o, sk, B) { const c = V.m(palmAt(B, sk, "L"), palmAt(B, sk, "R"), .5), y = (k) => V.a(c, [0, k, 0]); for (const k of [0, -2.35]) Kit.rod(o, y(k), y(k + .62), .72, IRON, 10); Kit.rod(o, y(.1), y(-1.9), .17, STEEL, 10); flatBench(o, -3.6, 1.9, 4.35, 1.5); } },
  /* ---------- bodyweight ---------- */
  "push-up": { hands: "LR", cam: { turn: 58, tilt: 9, dist: 50, at: [0, -3.6, 0] }, tempo: [2, .3, 1, .5], keys: [
    { hold: 1, ...board(6.0), head: [-16, 0, 0], arm: palm(2.5, 4.55) },
    { hold: 1, ...board(1.88), head: [-20, 0, 0], arm: palm(2.5, 4.55, [.08, 0, 1], [.75, .35, -1], { reach: 8 }) }],
    kit(o) { mat(o); } },
  "wide-push-up": { hands: "LR", cam: { turn: 40, tilt: 10, dist: 50, at: [0, -3.8, 0] }, tempo: [2.6, .3, 1.2, .8], keys: [
    { hold: 1, ...board(5.75), head: [-16, 0, 0], arm: palm(4.0, 4.5, [.25, 0, 1], [1, .2, -.5]) },
    { hold: 1, ...board(1.88), head: [-20, 0, 0], arm: palm(4.0, 4.5, [.25, 0, 1], [1, .35, -.55], { reach: 10 }) }],
    kit(o) { mat(o, -9.4, 9.2, 4.9); } },
  "diamond-push-up": { hands: "LR", cam: { turn: 32, tilt: 13, dist: 50, at: [0, -3.8, 0] }, tempo: [2.6, .3, 1.2, .6], keys: [
    { hold: 1, ...board(5.95), head: [-16, 0, 0], arm: palm(.62, 4.0, [-.62, 0, 1], [1, .2, -.7]) },
    { hold: 1, ...board(1.95), head: [-22, 0, 0], arm: palm(.62, 4.0, [-.62, 0, 1], [.75, .4, -1], { reach: 6 }) }],
    kit(o) { mat(o); } },
  "decline-push-up": { hands: "LR", cam: { turn: 58, tilt: 9, dist: 50, at: [0, -3.0, 0] }, tempo: [2.5, .3, 1.2, .5], keys: [
    { hold: 1, ...board(6.0, { on: 4, z: -9.0 }), head: [-14, 0, 0], arm: palm(2.6, 5.0) },
    { hold: 1, ...board(2.15, { on: 4, z: -9.0 }), head: [-32, 0, 0], arm: palm(2.6, 5.0, [.08, 0, 1], [.75, .35, -1], { reach: 8 }) }],
    kit(o) { mat(o, -1, 9.6); Kit.box(o, [0, GY + 3.72, -8.1], [2.4, .28, 1.5], PAD); for (const x of [-1.9, 1.9]) for (const z of [-9.2, -7.0]) Kit.rod(o, [x, GY + 3.5, z], [x, GY, z], .15, STEEL, 8); } },
  "pike-push-up": { hands: "LR", cam: { turn: 62, tilt: 7, dist: 47, at: [0, -2.9, 0] }, tempo: [2.6, .3, 1.3, .5], keys: [
    { hold: 1, hips: [0, -.25, .24], pelvis: [146, 0, 0], head: [4, 0, 0], arm: palm(2.4, 6.65, [.08, 0, 1], [.9, .1, -.6], { sho: .4, clav: .2, shrug: 6 }), leg: { ...step(.85, -6.63, 58, 0, 3), knee: [.08, -.2, 1] } },
    { hold: 1, hips: [0, -2.02, 2.76], pelvis: [140, 0, 0], head: [2, 0, 0], arm: palm(2.4, 6.65, [.08, 0, 1], [1, .5, -.7], { sho: .3, clav: .14 }), leg: { ...step(.85, -6.63, 74, 0, 3), knee: [.08, -.6, 1] } }],
    kit(o) { mat(o, -7.4, 9.4); } },
  "bodyweight-squat": { hands: "LR", cam: { turn: -46, dist: 52, at: [0, .4, .6] }, tempo: [1.8, .3, 1.1, .4], keys: [
    { hips: [0, .05, 0], pelvis: [2, 0, 0], head: [0, 0, 0], arm: { dir: [.18, -.12, 1], fore: [.02, 0, 1], bar: [.5, -1, 0] }, leg: { at: [1.45, -7.4577, 0], knee: [.35, 0, 1], foot: [0, 16, 0] } },
    { hips: [0, -4.7, -1.95], pelvis: [33, 0, 0], spine: [5, 0, 0], head: [-24, 0, 0], arm: { dir: [.18, .52, 1], fore: [.02, .62, 1], bar: [.5, -1, .5] }, leg: { at: [1.45, -7.4577, 0], knee: [.55, 0, 1], foot: [0, 16, 0] } }],
    kit() {} },
  "glute-bridge": { hands: "LR", cam: { turn: 62, tilt: 9, dist: 42, at: [0, -5.2, 0] }, tempo: [1.1, 1, 2, .4], up: true, keys: [
    { rest: 1, hips: [0, -9.02, .1], pelvis: [-90, 0, 0], spine: [-3, 0, 0], head: [6, 0, 0], arm: { at: [3.0, GY, .3], palm: [0, -1, 0], fingers: [.05, 0, 1], elbow: [1, .3, -.3], sho: .1, clav: .04 }, leg: { at: [1.35, -7.4577, 5.0], knee: [.1, 1, .5], foot: [0, 6, 0] } },
    { hips: [0, -6.85, .5], pelvis: [-119, 0, 0], spine: [1, 0, 0], head: [46, 0, 0], arm: { at: [3.0, GY, .3], palm: [0, -1, 0], fingers: [.05, 0, 1], elbow: [1, .3, -.3], sho: .1, clav: .04 }, leg: { at: [1.35, -7.4577, 5.0], knee: [.1, 1, .5], foot: [0, 6, 0] } }],
    kit(o) { mat(o, -8.4, 7.2); } },
  "hanging-knee-raise": { cam: { turn: -58, dist: 69, at: [0, 4.2, 0] }, tempo: [1.3, .5, 2.4, .6], up: true, keys: [
    { hold: 1, hips: [0, .95, .3], pelvis: [2, 0, 0], spine: [-2, 0, 0], head: [2, 0, 0], arm: { at: [2.7, 14.8, .55], bar: [1, 0, 0], elbow: [1, -.1, .3], sho: .42, clav: .2, shrug: 9 }, leg: { on: "hips", at: [.75, -7.4, .1], knee: [.05, 0, 1], foot: [30, 0, 0] } },
    { hold: 1, hips: [0, 1.35, -.2], pelvis: [-24, 0, 0], spine: [22, 0, 0], head: [10, 0, 0], arm: { at: [2.7, 14.8, .55], bar: [1, 0, 0], elbow: [1, -.1, .3], sho: .4, clav: .18, shrug: 5 }, leg: { on: "hips", at: [.75, -1.6, 3.6], knee: [.05, 1, .6], foot: [18, 0, 0] } }],
    kit(o) { highBar(o, 14.8); } },
  /* ---------- core, mobility and stretches ---------- */
  "plank": { hands: "LR", cam: { turn: 60, tilt: 9, dist: 49, at: [.5, -4.4, 0] }, tempo: [1.2, 5, 1.2, .8], up: true, keys: [
    { hips: [0, -7.02, 1.38], pelvis: [68, 0, 0], head: [-10, 0, 0], arm: palm(1.75, 8.3, [.02, 0, 1], [.12, -1, -.1]), leg: { ...step(.7, -8.86, 75, 0, 3), knee: [.08, -1, 0] } },
    { ...board(3.55, { sag: .6 }), head: [-14, 0, 0], arm: palm(1.75, 8.3, [.02, 0, 1], [.12, -1, -.1]) }],
    kit(o) { mat(o, -9.4, 9.6); } },
  "side-plank": { hands: "LR", cam: { turn: 14, tilt: 8, dist: 54, at: [.2, -1.9, 0] }, tempo: [1.4, 5, 1.5, .8], up: true, keys: [
    { hips: [-.08, -7.47, .17], pelvis: [0, 0, 90], spine: [0, 0, -52], head: [0, 0, 10], armR: { at: [-5.6, GY, 3.7], palm: [0, -1, 0], fingers: [0, 0, 1], elbow: [0, -1, -.1], sho: .2, clav: .1 }, armL: { dir: [.36, -1, .1], fore: [-.05, -1, .4] }, legL: { at: [7.9, GY + 1.5, .1], knee: [0, 0, 1], foot: [0, 0, 88], any: true }, legR: { at: [7.9, GY + .5, .3], knee: [0, 0, 1], foot: [0, 0, -88], any: true } },
    { hips: [-.31, -5.76, .17], pelvis: [0, 0, 71.6], spine: [0, 0, 0], head: [0, 0, 0], armR: { at: [-5.6, GY, 3.7], palm: [0, -1, 0], fingers: [0, 0, 1], elbow: [0, -1, -.1], sho: .2, clav: .1 }, armL: { dir: [1, .33, .02], fore: [1, .33, .06], bar: [0, 0, -1] }, legL: { at: [7.9, GY + 1.5, .1], knee: [0, 0, 1], foot: [0, 0, 76], any: true }, legR: { at: [7.9, GY + .5, .3], knee: [0, 0, 1], foot: [0, 0, -76], any: true } }],
    kit(o) { Kit.box(o, [0, GY + .03, 1.1], [9.3, .05, 3.2], PAD); } },
  "hollow-hold": { hands: "LR", cam: { turn: 64, tilt: 8, dist: 48, at: [0, -5.4, .8] }, tempo: [1.4, 5, 1.6, 1], up: true, keys: [
    { rest: 1, hips: [0, -9.02, .1], pelvis: [-90, 0, 0], spine: [-3, 0, 0], head: [6, 0, 0], arm: { dir: [.30, -1, .06], fore: [.10, -1, .16], bar: [1, 0, 0] }, leg: { at: [.6, GY + .8, 8.3], knee: [.05, 1, 0], foot: [-58, 5, 0] } },
    { rest: 1, hips: [0, -9.0, .1], pelvis: [-97, 0, 0], spine: [33, 0, 0], head: [16, 0, 0], arm: { dir: [.26, -1, .52], fore: [.06, -1, .66], bar: [1, 0, 0] }, leg: { at: [.45, GY + 3.0, 8.12], knee: [.05, 1, 0], foot: [-28, 4, 0] } }],
    kit(o) { mat(o, -8.6, 9.6); } },
  "dead-bug": { hands: "LR", cam: { turn: 54, tilt: 9, dist: 53, at: [-1.5, -4.0, 0] }, tempo: [3.2, .6, 3.2, .6], keys: [-1, 0, 1].map((k) => { const up = [.06, -.05, 1], long = [.2, 1, .16], A = (s) => { const d = k === s ? long : up; return { dir: [d[0] * s, d[1], d[2]], fore: [d[0] * s * .6, d[1], d[2]], bar: k === s ? [s * .15, 0, 1] : [0, -1, 0], sho: k === s ? .4 : .3, clav: .16 }; }, leg = (s) => k === -s ? { at: [s * .8, GY + 1.15, 8.3], knee: [0, 1, 0], foot: [-60, 4, 0] } : { at: [s * 1.0, -2.75, 4.1], knee: [0, 1, 0], foot: [-18, 4, 0] }; return { rest: 1, hips: [0, -9.02, .1], pelvis: [-92, 0, 0], spine: [2, 0, 0], head: [6, 0, 0], armL: A(1), armR: A(-1), legL: leg(1), legR: leg(-1) }; }),
    kit(o) { mat(o, -9.6, 9.6); } },
  "bird-dog": { hands: "LR", cam: { turn: 54, tilt: 8, dist: 57, at: [-.2, -3.6, 0] }, tempo: [2.6, 1.2, 2.6, 1.2], keys: [-1, 0, 1].map((k) => { const arm = (s) => k === s ? { at: [s * 1.7, -2.2, 9.6], soft: 1, palm: [-s, -.15, 0], fingers: [0, .05, 1], elbow: [s, -.4, 0], sho: .38, clav: .18 } : { ...FOURS.arm, at: [s * 2.2, GY, 2.55], fingers: [s * .05, 0, 1], elbow: [s * .5, -.2, -1] }, leg = (s) => k === -s ? { at: [s * .95, -3.45, -10.85], knee: [0, -1, 0], foot: [112, 2, 0] } : { ...FOURS.leg, at: [s, FOURS.leg.at[1], FOURS.leg.at[2]] }; return { hips: [0, -4.12, -1.78], pelvis: [77, 0, 0], head: [-10, 0, 0], armL: arm(1), armR: arm(-1), legL: leg(1), legR: leg(-1) }; }),
    kit(o) { mat(o, -8.0, 5.2); } },
  "wall-angels": { hands: "LR", cam: { turn: -24, dist: 66, at: [0, 2.9, 0] }, tempo: [2.4, .5, 2.4, .5], up: true, keys: [
    { hips: [0, -.05, 0], pelvis: [-1, 0, 0], head: [-2, 0, 0], arm: { dir: [1, -.42, -.20], fore: [.18, 1, -.20], bar: [1, -.1, 0], reach: 10, shrug: -3 }, leg: stand(1.1, 8, .75) },
    { hips: [0, -.05, 0], pelvis: [-1, 0, 0], head: [-2, 0, 0], arm: { dir: [.55, 1, -.18], fore: [.24, 1, -.18], bar: [1, -.1, 0], sho: .4, clav: .2, reach: 4, shrug: 4 }, leg: stand(1.1, 8, .75) }],
    kit(o) { wall(o, -1.66, { side: -1, w: 5.4, top: 13.4 }); } },
  "banded-side-walk": { cam: { turn: 156, tilt: 6, dist: 51, at: [0, -.4, 0] }, tempo: [1.8, .3, 1.8, .3], keys: [[-.95, .2, -2.1, 0, 0], [-.55, 1.3, -2.1, .55, 0], [0, 2.1, -2.1, 0, 0], [.55, 2.1, -1.3, 0, .5], [.95, 2.1, -.2, 0, 0]].map(([h, l, r, ul, ur]) => ({ hips: [h, -1.5, -1.0], pelvis: [17, 0, 0], spine: [3, 0, 0], head: [-14, 0, 0], arm: FRONT, legL: step(l, 0, 0, ul, 7, .3), legR: step(r, 0, 0, ur, 7, .3) })),
    kit(o, sk, B) { const at = (s) => { const T = sk.H[B.bn["thigh" + s]], K = sk.H[B.bn["shin" + s]]; return V.m(T, K, .8); }, l = at("L"), r = at("R"), P = [[l, .15, .95], [l, .75, .62], [l, 1.0, 0], [l, .75, -.62], [l, .15, -.95], [r, -.15, -.95], [r, -.75, -.62], [r, -1.0, 0], [r, -.75, .62], [r, -.15, .95], [l, .15, .95]]; for (const y of [-.2, 0, .2]) band(o, P.map(([c, x, z]) => [c[0] + x, c[1] + y, c[2] + z]), .12); } },
  "band-pull-apart": { cam: { turn: 150, tilt: 24, dist: 54, at: [0, .6, 0] }, tempo: [1.1, .8, 2, .4], up: true, keys: [
    { hips: [0, 0, 0], pelvis: [1, 0, 0], head: [0, 0, 0], arm: { dir: [-.06, -.02, 1], fore: [-.14, 0, 1], bar: [1, 0, 0], reach: -8 }, leg: stand(1.0) },
    { hips: [0, 0, 0], pelvis: [0, 0, 0], spine: [-3, 0, 0], head: [0, 0, 0], arm: { dir: [1, .0, -.02], fore: [1, .02, .10], bar: [.1, 0, -1], reach: 14, shrug: -3 }, leg: stand(1.0) }],
    kit(o, sk, B) { const a = gripAt(B, sk, "L"), b = gripAt(B, sk, "R"), c = V.a(sk.H[B.bn.spC], M3.v(sk.R[B.bn.spC], [0, .75, 2.3])), z = Math.max((a[2] + b[2]) / 2, c[2]), s = V.l(V.s(a, b)); band(o, [a, [Math.min(1.5, a[0] * .6), V.m(a, b, .3)[1], z], [Math.max(-1.5, b[0] * .6), V.m(a, b, .7)[1], z], b], Math.max(.08, .17 - s * .006)); } },
  "shoulder-dislocate": { cam: { turn: -36, dist: 66, at: [0, 2.8, 0] }, tempo: [3, .4, 3, .4], keys: [[.56, -1, .22], [.62, -.1, 1], [.62, 1, .12], [.72, .35, -1], [.66, -.85, -.72]].map((d, i) => ({ hips: [0, 0, 0], pelvis: [1, 0, 0], head: [0, 0, 0], arm: { dir: d, fore: d, bar: [1, 0, 0], sho: .36, clav: .18, shrug: i === 2 || i === 3 ? 6 : 0 }, leg: stand(1.0) })),
    kit(o, sk, B) { const a = gripAt(B, sk, "L"), b = gripAt(B, sk, "R"), x = V.n(V.s(a, b)); Kit.rod(o, V.a(a, V.k(x, .9)), V.a(b, V.k(x, -.9)), .15, WOOD, 10); } },
  "cat-cow": { hands: "LR", cam: { turn: 72, tilt: 7, dist: 41, at: [-.4, -4.0, 0] }, tempo: [2.6, .7, 2.6, .7], keys: [
    { hold: 1, hips: [0, -4.12, -1.6], pelvis: [99, 0, 0], spine: [-36, 0, 0], head: [-26, 0, 0], ...FOURS },
    { hold: 1, hips: [0, -4.41, -2.06], pelvis: [32, 0, 0], spine: [71, 0, 0], head: [44, 0, 0], ...FOURS, arm: { ...FOURS.arm, reach: -14 } }],
    kit(o) { mat(o, -8.0, 5.2); } },
  "leg-swing": { cam: { turn: -60, dist: 55, at: [0, .4, 0] }, tempo: [.95, .05, .95, .05], keys: [-32, -10, 14, 40, 66].map((q) => { const a = q * Math.PI / 180; return { hips: [-.35, -.02, 0], pelvis: [q < 0 ? 7 : -q * .10, 0, -1], spine: [q < 0 ? -3 : 0, 0, 0], head: [0, 0, 0], armR: { at: [-3.0, 3.2, 1.9], bar: [0, -1, 0], elbow: [-.7, -1, -.7] }, armL: { dir: [.55, -1, -.004 * q], fore: [.35, -1, .3 - .004 * q] }, legR: { at: [-.8, -7.4577, 0], knee: [-.1, 0, 1], foot: [0, 6, 0] }, legL: { at: [1.0, 1.42 - 8.62 * Math.cos(a), 8.62 * Math.sin(a)], knee: [.05, Math.sin(a), Math.cos(a)], foot: [-q * .92 + 6, 5, 0] } }; }),
    kit(o) { Kit.rod(o, [-3.0, GY, 1.9], [-3.0, 9.5, 1.9], .2, STEEL, 12); Kit.box(o, [-3.0, GY + .1, 1.9], [.9, .1, .9], IRON); } },
  "couch-stretch": { hands: "LR", cam: { turn: -62, dist: 51, at: [0, -1.2, -.6] }, tempo: [1.8, 5, 1.6, .8], keys: [
    { hips: [0, -5.3, -.9], pelvis: [36, 0, 0], spine: [8, 0, 0], head: [-24, 0, 0], armL: ON(-.55, -2.75, 2.75), armR: ON(-1.75, -2.75, 2.75), legL: { at: [1.0, GY + 5.0, -4.35], knee: [.05, -1, -.3], foot: [96, 0, 0] }, legR: { at: [-1.1, -7.4577, 3.1], knee: [-.1, 0, 1], foot: [0, 4, 0] } },
    { hips: [0, -5.35, -.55], pelvis: [-7, 0, 0], spine: [2, 0, 0], head: [2, 0, 0], armL: ON(-.55, -2.8, 1.5), armR: ON(-1.75, -2.8, 1.5), legL: { at: [1.0, GY + 5.0, -4.35], knee: [.05, -1, -.3], foot: [96, 0, 0] }, legR: { at: [-1.1, -7.4577, 3.1], knee: [-.1, 0, 1], foot: [0, 4, 0] } }],
    kit(o) { wall(o, -5.0, { side: -1, w: 4.2, top: 6.6 }); Kit.box(o, [1.0, GY + .12, -3.4], [1.1, .12, 1.2], PAD); } },
  "hamstring-stretch": { hands: "LR", cam: { turn: -64, tilt: 7, dist: 42, at: [0, -3.9, 0] }, tempo: [2.4, 4.5, 1.8, .8], keys: [
    { rest: 1, hips: [0, -8.78, -3.6], pelvis: [-3, 0, 0], head: [0, 0, 0], arm: { at: [1.35, GY + 1.75, -.6], palm: [0, -1, 0], fingers: [0, 0, 1], elbow: [.8, .1, -1] }, leg: { at: [.75, GY + .66, 5.0], knee: [.05, 1, .1], foot: [-84, 5, 0] } },
    { rest: 1, hips: [0, -8.78, -3.6], pelvis: [40, 0, 0], spine: [16, 0, 0], head: [-22, 0, 0], arm: { at: [1.0, GY + 1.6, 4.3], palm: [0, -1, 0], fingers: [0, 0, 1], elbow: [.9, .2, -1] }, leg: { at: [.75, GY + .66, 5.0], knee: [.05, 1, .1], foot: [-88, 5, 0] } }],
    kit(o) { mat(o, -6.0, 6.6); } },
  "pec-doorway-stretch": { hands: "L", cam: { turn: -18, dist: 56, at: [2.2, .8, 0] }, tempo: [2, 4.5, 1.7, .8], keys: [
    { hips: [0, 0, -1.2], pelvis: [0, 0, 0], head: [0, 0, 0], armL: { at: [7.3, 5.7, -.25], palm: [0, 0, 1], fingers: [.25, 1, 0], elbow: [0, -1, -.2], sho: .3, clav: .14 }, armR: { dir: [-.34, -1, .02], fore: [-.05, -1, .3] }, legL: step(.9, -1.3, 0), legR: step(-.9, -1.1, 0) },
    { hips: [1.1, -.35, 1.5], pelvis: [2, -24, 0], spine: [-2, -26, 0], head: [0, -8, 0], armL: { at: [7.3, 5.7, -.25], palm: [0, 0, 1], fingers: [.25, 1, 0], elbow: [0, -1, -.2], sho: .3, clav: .14, reach: 10 }, armR: { dir: [-.40, -1, -.1], fore: [-.1, -1, .25] }, legL: step(.9, -1.3, 26, 0, 4), legR: step(-.6, 3.5, 0, 0, 4) }],
    kit(o) { Kit.box(o, [7.65, .9, .22], [.55, 9.08, .34], WOOD); Kit.box(o, [9.85, .9, .22], [1.65, 9.08, .16], WOOD); } },
  /* ---------- the cue cards that had no loop ---------- */
  "leg-press": { cam: { turn: -78, tilt: 7, dist: 54, at: [-1.6, -2.4, 0] }, tempo: [2.4, .4, 1.3, .4], keys: [[-.2, 4.7], [-3.25, 1.65]].map(([y, z]) => ({ hips: [0, -6.9, -1.6], pelvis: [-50, 0, 0], spine: [6, 0, 0], head: [22, 0, 0], arm: { at: [2.55, -6.1, -.6], bar: [0, -.3, -1], elbow: [1, .2, -.8] }, leg: { at: [1.45, y, z], knee: [.3, .7, -.4], foot: [-135, 10, 0] } })),
    kit(o, sk, B) { const d = [0, .7071, .7071], m = V.m(sk.H[B.bn.footL], sk.H[B.bn.footR], .5), c = V.a(m, V.k(d, .92)), R = M3.axis([1, 0, 0], -135), P = M3.axis([1, 0, 0], -50), h = [0, -5.62, -2.13]; Kit.box(o, V.a(c, M3.v(R, [0, 0, .5])), [3.0, .18, 2.3], IRON, R); for (const s of [-1, 1]) { Kit.rod(o, [s * 3.3, -6.6, -.6], [s * 3.3, 3.2, 9.2], .2, STEEL, 8); Kit.rod(o, V.a(c, [s * 2.6, .25, .25]), V.a(c, [s * 4.3, .25, .25]), .16, STEEL, 8); Kit.rod(o, V.a(c, [s * 3.6, .25, .25]), V.a(c, [s * 4.1, .25, .25]), 1.8, IRON, 22); Kit.rod(o, [s * 3.3, 3.2, 9.2], [s * 3.3, GY + .12, 9.2], .2, STEEL, 8); Kit.rod(o, [s * 3.3, GY + .12, 9.2], [s * 3.3, GY + .12, -4.8], .18, STEEL, 8); Kit.rod(o, [s * 2.55, -6.6, -1.6], [s * 2.55, -5.8, .1], .13, STEEL, 8); } Kit.box(o, V.a(h, M3.v(P, [0, 3.4, -1.3])), [1.5, 3.3, .28], PAD, P); Kit.box(o, V.a(h, M3.v(P, [0, -1.55, -.1])), [1.5, .28, 1.5], PAD, P); Kit.rod(o, V.a(h, M3.v(P, [0, 3.2, -1.6])), [0, GY + .15, -4.6], .2, STEEL, 8); Kit.rod(o, [-3.3, GY + .12, -4.8], [3.3, GY + .12, -4.8], .18, STEEL, 8); } },
  "leg-curl": { cam: { turn: 122, tilt: 8, dist: 52, at: [-.2, -3.6, 0] }, tempo: [1.2, .8, 3, .3], up: true, keys: [4, 32, 60, 88, 116].map((q) => { const { pad, ...leg } = shin([-2.55, -.02], q, true); return { hips: [0, -3.33, .5], pelvis: [90, 0, 0], head: [-14, 0, 0], arm: { at: [1.9, -5.4, 5.6], bar: [0, 1, .2], elbow: [1, .2, -.2] }, leg, pad }; }),
    kit(o, sk, B) { const K = V.m(sk.H[B.bn.shinL], sk.H[B.bn.shinR], .5), A = V.m(sk.H[B.bn.footL], sk.H[B.bn.footR], .5), f = V.n(V.s(A, K)), n = [0, -f[2], f[1]], p = V.a(V.a(K, V.k(f, 3.85)), V.k(n, .98)); Kit.rod(o, [-1.9, p[1], p[2]], [1.9, p[1], p[2]], .42, PAD, 14); for (const s of [-1, 1]) Kit.rod(o, [s * 2.05, p[1], p[2]], [s * 2.05, K[1] - .1, K[2]], .16, STEEL, 8); Kit.rod(o, [-2.05, K[1] - .1, K[2]], [2.05, K[1] - .1, K[2]], .13, STEEL, 8); Kit.box(o, [0, GY + 3.95, .9], [1.5, .3, 4.7], PAD); for (const z of [-3.0, 4.6]) { Kit.rod(o, [0, GY + 3.7, z], [0, GY + .15, z], .2, STEEL, 8); Kit.rod(o, [-1.8, GY + .15, z], [1.8, GY + .15, z], .17, STEEL, 8); } Kit.rod(o, [0, GY + .15, -3], [0, GY + .15, 4.6], .15, STEEL, 8); for (const s of [-1, 1]) Kit.rod(o, [s * 1.9, -5.0, 5.5], [s * 1.9, -6.2, 5.5], .15, STEEL, 8); Kit.rod(o, [-1.9, -5.0, 5.5], [1.9, -5.0, 5.5], .13, STEEL, 8); } },
  "leg-extension": { cam: { turn: -52, dist: 50, at: [.3, -1.6, 0] }, tempo: [1.2, 1, 2.4, .4], up: true, keys: [-14, 11, 36, 60, 84].map((q) => { const { pad, ...leg } = shin([-2.1, -.9], q); return { hips: [0, -3.4, -.9], pelvis: [-9, 0, 0], head: [7, 0, 0], arm: { at: [2.35, -2.9, -1.0], bar: [0, 0, -1], elbow: [.8, .2, -1] }, leg, pad }; }),
    kit(o, sk, B) { const K = V.m(sk.H[B.bn.shinL], sk.H[B.bn.shinR], .5), A = V.m(sk.H[B.bn.footL], sk.H[B.bn.footR], .5), f = V.n(V.s(A, K)), n = [0, f[2], -f[1]], p = V.a(V.a(K, V.k(f, 3.8)), V.k(n, .95)); Kit.rod(o, [-1.9, p[1], p[2]], [1.9, p[1], p[2]], .42, PAD, 14); for (const s of [-1, 1]) Kit.rod(o, [s * 2.05, p[1], p[2]], [s * 2.05, K[1] - .1, K[2]], .16, STEEL, 8); Kit.box(o, [0, -3.62, .6], [1.6, .3, 2.5], PAD); const R = M3.axis([1, 0, 0], -9); Kit.box(o, [0, .2, -3.35], [1.45, 3.2, .3], PAD, R); for (const s of [-1, 1]) { Kit.rod(o, [s * 2.05, K[1] - .1, K[2]], [s * 2.05, GY + .15, 1.6], .18, STEEL, 8); Kit.rod(o, [s * 2.05, GY + .15, 2.4], [s * 2.05, GY + .15, -4.2], .18, STEEL, 8); Kit.rod(o, [s * 2.05, GY + .15, -3.6], [s * 2.05, -1.4, -3.75], .18, STEEL, 8); Kit.rod(o, [s * 2.35, -3.7, -1.9], [s * 2.35, -2.9, -1.9], .13, STEEL, 8); Kit.rod(o, [s * 2.35, -2.9, -1.9], [s * 2.35, -2.9, -.1], .13, STEEL, 8); } } },
  "atg-split-squat": { cam: { turn: -62, dist: 52, at: [0, -.2, 0] }, tempo: [2.6, .5, 1.5, .4], keys: [
    { hips: [0, -.72, -.5], pelvis: [2, 0, 0], head: [0, 0, 0], arm: { dir: [.30, -1, -.02], fore: [.04, -1, .22] }, legL: { at: [.9, -7.4577, 2.5], knee: [.12, 0, 1], foot: [0, 5, 0] }, legR: step(-.9, -6.2, 48) },
    { hips: [0, -5.2, 1.2], pelvis: [6, 0, 0], spine: [-4, 0, 0], head: [-2, 0, 0], arm: { dir: [.30, -1, -.02], fore: [.04, -1, .22] }, legL: { at: [.9, -7.4577, 2.5], knee: [.12, 0, 1], foot: [0, 5, 0] }, legR: { ...step(-.9, -6.2, 66), knee: [-.05, -1, .4] } }],
    kit() {} },
  "tibialis-raise": { cam: { turn: -50, dist: 54, at: [0, .8, 0] }, tempo: [1, 1, 2, .4], up: true, keys: [-6, -30].map((q) => ({ hips: [0, -.42, -.9], pelvis: [-4, 0, 0], spine: [2, 0, 0], head: [3, 0, 0], arm: { dir: [.34, -1, -.04], fore: [.10, -1, .16] }, leg: step(.85, 2.1, q) })),
    kit(o) { wall(o, -2.42, { side: -1, w: 4.6, top: 10.4 }); } },
  "backwards-walk": { cam: { turn: -44, dist: 51, at: [0, .2, 0] }, tempo: [1.2, 0, 0, 0], loop: true, keys: stride({ len: 1.5, lift: .5, lean: 9, balls: true, drop: .62, arms: (a) => ({ armL: { dir: [.34, -1, -.2 * Math.cos(a) - .12], fore: [.05, -.12, 1] }, armR: { dir: [-.34, -1, .2 * Math.cos(a) - .12], fore: [-.05, -.12, 1] } }) }).reverse(), kit() {} },
  "nordic-curl": { hands: "LR", cam: { turn: -64, tilt: 7, dist: 53, at: [-2.2, -2.9, 0] }, tempo: [3.6, .4, 1.7, .6], keys: [
    { ...lean(4), head: [0, 0, 0], arm: { at: [1.9, 1.1, 3.7], palm: [0, -.2, 1], fingers: [0, 1, .2], elbow: [.8, -1, -.3] }, leg: { at: [.95, GY + .62, -4.42], knee: [.02, -1, .3], foot: [166, 2, 0], toe: -8 } },
    { ...lean(38), head: [-8, 0, 0], arm: { at: [1.9, -2.4, 8.1], palm: [0, -.8, .8], fingers: [0, .8, .8], elbow: [.9, -.6, -.6] }, leg: { at: [.95, GY + .62, -4.42], knee: [.02, -1, .3], foot: [166, 2, 0], toe: -8 } },
    { ...lean(68), head: [-22, 0, 0], arm: { at: [2.1, GY, 9.0], palm: [0, -1, 0], fingers: [0, 0, 1], elbow: [1, .2, -.6] }, leg: { at: [.95, GY + .62, -4.42], knee: [.02, -1, .3], foot: [166, 2, 0], toe: -8 } }],
    kit(o) { mat(o, -6.2, 11); Kit.rod(o, [-2.2, GY + 1.52, -4.05], [2.2, GY + 1.52, -4.05], .42, PAD, 14); for (const s of [-1, 1]) { Kit.rod(o, [s * 2.3, GY + 1.52, -4.05], [s * 2.3, GY + .15, -4.05], .16, STEEL, 8); Kit.rod(o, [s * 2.3, GY + .15, -2.8], [s * 2.3, GY + .15, -5.8], .16, STEEL, 8); } } },
  "jefferson-curl": { cam: { turn: -68, dist: 64, at: [0, 2.1, 0] }, tempo: [4, .8, 4, .6], keys: [[0, 3, 0, 0, 2, 1.2], [-.55, 3.02, 12, 66, 34, .9], [-1.75, 3.28, 70, 60, 30, .2]].map(([z, y, p, s, h, g]) => ({ hips: [0, y, z], pelvis: [p, 0, 0], spine: [s, 0, 0], head: [h, 0, 0], arm: hang(1.1, -14, g + 1.0, [1, 0, 0]), leg: { at: [.95, -4.4577, 0], knee: [.18, 0, 1], foot: [0, 8, 0] } })),
    kit(o, sk, B) { bells(o, sk, B, .55); Kit.box(o, [0, GY + 1.5, .7], [2.3, 1.5, 1.45], WOOD); } },
  "counter-push-up": { hands: "LR", cam: { turn: 60, dist: 58, at: [0, -.9, 0] }, tempo: [2, .3, 1.1, .5], keys: [
    { hold: 1, ...board(12.0, { foot: 44, z: -7.0, sag: .15 }), head: [-6, 0, 0], arm: { at: [2.45, GY + 9, 7.4], palm: [0, -1, 0], fingers: [.05, 0, 1], elbow: [.8, -.6, -.4], sho: .22, clav: .1 } },
    { hold: 1, ...board(9.7, { foot: 54, z: -7.0, sag: .15 }), head: [-12, 0, 0], arm: { at: [2.45, GY + 9, 7.4], palm: [0, -1, 0], fingers: [.05, 0, 1], elbow: [.9, -.2, -1], sho: .22, clav: .1, reach: 8 } }],
    kit(o) { Kit.box(o, [0, GY + 8.8, 8.2], [4.2, .2, 1.7], WOOD); Kit.box(o, [0, GY + 4.4, 8.5], [3.9, 4.4, 1.3], IRON); } },
  "chair-dip": { hands: "LR", cam: { turn: -56, dist: 50, at: [.2, -2.2, 0] }, tempo: [2.1, .3, 1.1, .5], keys: [
    { hold: 1, hips: [0, -2.95, 1.6], pelvis: [2, 0, 0], head: [0, 0, 0], arm: { at: [2.0, GY + 4.4, -.5], palm: [0, -1, 0], fingers: [0, 0, 1], elbow: [.3, .1, -1], sho: .16, clav: .06, shrug: -3 }, leg: step(1.0, 6.4, 0) },
    { hold: 1, hips: [0, -6.95, 1.9], pelvis: [4, 0, 0], spine: [-4, 0, 0], head: [-2, 0, 0], arm: { at: [2.0, GY + 4.4, -.5], palm: [0, -1, 0], fingers: [0, 0, 1], elbow: [.3, .5, -1], sho: .18, clav: .06, shrug: 3 }, leg: step(1.0, 6.4, 0) }],
    kit(o) { Kit.box(o, [0, GY + 4.18, -1.9], [2.6, .2, 2.0], WOOD); for (const x of [-2.3, 2.3]) { Kit.rod(o, [x, GY + 4, -.2], [x, GY, -.2], .17, WOOD, 8); Kit.rod(o, [x, GY + 9.2, -4.1], [x, GY, -3.7], .17, WOOD, 8); } Kit.box(o, [0, GY + 7.9, -4.05], [2.3, 1.0, .14], WOOD); } },
  "step-up": { cam: { turn: -50, dist: 62, at: [0, 2.0, 0] }, tempo: [1.3, .5, 2.4, .5], up: true, keys: [
    { hips: [0, -.45, -.6], pelvis: [14, 0, 0], head: [-8, 0, 0], arm: { dir: [.30, -1, .02], fore: [.05, -1, .30] }, legL: { at: [.8, GY + 4.72, 2.3], knee: [.1, 0, 1], foot: [0, 5, 0] }, legR: step(-.8, -1.3, 0) },
    { hips: [.15, 1.35, .9], pelvis: [17, 0, 0], head: [-10, 0, 0], arm: { dir: [.30, -1, .0], fore: [.05, -1, .40] }, legL: { at: [.8, GY + 4.72, 2.3], knee: [.1, 0, 1], foot: [0, 5, 0] }, legR: step(-.8, -1.2, 40, .7) },
    { hips: [.1, 4.0, 2.2], pelvis: [1, 0, 0], head: [0, 0, 0], arm: { dir: [.30, -1, -.02], fore: [.05, -1, .24] }, legL: { at: [.8, GY + 4.72, 2.3], knee: [.1, 0, 1], foot: [0, 5, 0] }, legR: { at: [-.8, GY + 7.0, 1.6], knee: [-.1, .1, 1], foot: [22, 5, 0] } }],
    kit(o) { Kit.box(o, [0, GY + 2, 3.1], [2.5, 2, 1.9], WOOD); } },
  "wall-sit": { hands: "LR", cam: { turn: -52, dist: 56, at: [0, .3, -.6] }, tempo: [1.7, 5, 1.4, .7], keys: [
    { hips: [0, -1.5, -2.2], pelvis: [-2, 0, 0], head: [2, 0, 0], arm: { dir: [.36, -1, .0], fore: [.12, -1, .12], bar: [.2, 0, -1] }, leg: step(1.25, 2.1, 0) },
    { hips: [0, -4.25, -2.2], pelvis: [-1, 0, 0], head: [1, 0, 0], arm: { dir: [.36, -1, .0], fore: [.12, -1, .12], bar: [.2, 0, -1] }, leg: step(1.25, 2.1, 0) }],
    kit(o) { wall(o, -3.76, { side: -1, w: 4.6, top: 9.4 }); } },
  /* ---------- the gym lifts ---------- */
  "hack-squat": { cam: { turn: -66, tilt: 7, dist: 61, at: [0, -.4, .3] }, tempo: [3, .6, 1.4, .5], keys: [[-1.05, -.79], [-5.55, 2.01]].map(([y, z]) => ({ hips: [0, y, z], pelvis: [-32, 0, 0], head: [10, 0, 0], arm: { on: "chest", at: [2.35, 5.7, 2.1], bar: [0, -.3, -1], elbow: [.8, -1, .1], sho: .2, clav: .1 }, leg: { at: [1.35, -6.75, 3.4], knee: [.35, .3, 1], foot: [-15, 14, 0] } })),
    kit(o, sk, B) { const P = M3.axis([1, 0, 0], -32), h = sk.H[0], on = (x, y, z) => V.a(h, M3.v(P, [x, y, z])); Kit.box(o, on(0, 3.0, -1.75), [1.5, 3.9, .28], PAD, P); for (const s of [-1, 1]) { const g = gripAt(B, sk, s > 0 ? "L" : "R"), ax = V.n(M3.v(sk.R[B.bn[s > 0 ? "handL" : "handR"]], B.fist[s > 0 ? "L" : "R"])); Kit.rod(o, V.a(g, V.k(ax, -.6)), V.a(g, V.k(ax, .6)), .15, STEEL, 8); Kit.rod(o, V.a(g, V.k(ax, .6)), on(s * 1.9, 5.75, .9), .12, STEEL, 8); Kit.box(o, on(s * 1.55, 5.75, -.2), [.55, .28, 1.3], PAD, P); Kit.rod(o, on(s * 1.9, 6.3, -2.2), on(s * 1.9, -1.2, -2.2), .17, STEEL, 8); Kit.rod(o, on(s * 1.9, 0, -2.2), on(s * 3.9, 0, -2.2), .16, STEEL, 8); Kit.rod(o, on(s * 3.2, 0, -2.2), on(s * 3.7, 0, -2.2), 1.75, IRON, 24); Kit.rod(o, [s * 2.45, GY + .15, 1.9], [s * 2.45, 7.0, -7.55], .2, STEEL, 8); Kit.rod(o, [s * 2.45, 7.0, -7.55], [s * 2.45, GY + .15, -7.55], .2, STEEL, 8); Kit.rod(o, [s * 2.45, GY + .15, -7.55], [s * 2.45, GY + .15, 5.6], .18, STEEL, 8); } Kit.rod(o, [-2.45, 7.0, -7.55], [2.45, 7.0, -7.55], .18, STEEL, 8); Kit.box(o, [0, -7.62, 3.75], [2.6, .16, 1.9], IRON, M3.axis([1, 0, 0], -15)); } },
  "seated-calf-raise": { cam: { turn: -58, tilt: 7, dist: 50, at: [0, -2.5, 1.2] }, tempo: [1.2, 1.2, 2.6, 1], up: true, keys: [[-20, 0], [8, .75], [36, 1.6]].map(([q, up]) => ({ hips: [0, -3.85, -.4], pelvis: [6, 0, 0], head: [0, 0, 0], arm: { at: [.95, .2 + up, 4.2], bar: [1, 0, 0], elbow: [1, -.6, -.2], sho: .24, clav: .1 }, leg: { at: ball(1.0, 2.55, q, GY + .95), knee: [.08, 1, .8], foot: [q, 4, 0], toe: Math.max(0, q) } })),
    kit(o, sk, B) { const K = V.m(sk.H[B.bn.shinL], sk.H[B.bn.shinR], .5), g = V.m(gripAt(B, sk, "L"), gripAt(B, sk, "R"), .5), t = [0, K[1] + 1.05, K[2] - .55], f = [0, K[1] + .5, K[2] + 2.6]; Kit.box(o, t, [2.1, .4, .75], PAD); Kit.rod(o, V.a(t, [0, .3, .1]), f, .17, STEEL, 8); Kit.rod(o, f, [0, GY + 2.6, 7.6], .17, STEEL, 8); Kit.rod(o, V.a(f, [-1.5, 0, 0]), V.a(f, [1.5, 0, 0]), .16, STEEL, 8); for (const s of [-1, 1]) Kit.rod(o, V.a(f, [s * .5, 0, 0]), V.a(f, [s * .9, 0, 0]), 1.3, IRON, 22); Kit.rod(o, V.a(g, [-1.7, 0, 0]), V.a(g, [1.7, 0, 0]), .13, STEEL, 8); for (const s of [-1, 1]) Kit.rod(o, V.a(g, [s * 1.6, 0, 0]), V.a(t, [s * 1.6, .3, 0]), .12, STEEL, 8); Kit.box(o, [0, GY + .47, 4.55], [2.1, .47, .8], IRON); Kit.box(o, [0, GY + 4.12, -.1], [1.6, .28, 1.6], PAD); Kit.rod(o, [0, GY + 3.9, -.1], [0, GY + .15, -.1], .2, STEEL, 8); Kit.rod(o, [0, GY + .15, -1.8], [0, GY + .15, 7.6], .18, STEEL, 8); Kit.rod(o, [0, GY + .15, 7.6], [0, GY + 2.6, 7.6], .18, STEEL, 8); for (const z of [-1.8, 7.6]) Kit.rod(o, [-1.8, GY + .15, z], [1.8, GY + .15, z], .17, STEEL, 8); } },
  "flat-barbell-bench": { cam: { turn: -48, tilt: 8, dist: 60, at: [0, -1.2, -.6] }, tempo: [2.6, .5, 1.3, .5], keys: [
    { ...SUPINE, arm: { at: [3.3, 4.3, -3.2], soft: 1, bar: [1, 0, 0], elbow: [1, -.2, .5], sho: .2, clav: .08 } },
    { ...SUPINE, spine: [-6, 0, 0], arm: { at: [3.3, -.75, -2.35], bar: [1, 0, 0], elbow: [.7, -1, .35], sho: .16, clav: .05, reach: 8 } }],
    kit(o, sk, B) { barbell(o, sk, B, { r: 2.1 }); flatBench(o, -6.6, 1.6, 4.3, 1.35); rack(o, -5.2, 1.4); } },
  "incline-barbell-bench": { cam: { turn: -46, dist: 60, at: [0, -.1, -.3] }, tempo: [2.6, .5, 1.3, .5], keys: [
    { hips: [0, -4.15, 1.5], pelvis: [-57, 0, 0], spine: [-3, 0, 0], head: [12, 0, 0], arm: { at: [3.2, 7.5, -1.8], soft: 1, bar: [1, 0, 0], elbow: [1, -.2, .5], sho: .3, clav: .12 }, leg: { at: [2.0, -7.4577, 5.7], knee: [.3, 1, .6], foot: [0, 14, 0] } },
    { hips: [0, -4.15, 1.5], pelvis: [-57, 0, 0], spine: [-7, 0, 0], head: [12, 0, 0], arm: { at: [3.2, 2.1, -.85], bar: [1, 0, 0], elbow: [.6, -1, .15], sho: .18, clav: .06, reach: 8 }, leg: { at: [2.0, -7.4577, 5.7], knee: [.3, 1, .6], foot: [0, 14, 0] } }],
    kit(o, sk, B) { barbell(o, sk, B, { r: 1.9 }); LIFTS["incline-db-press"].seat(o, sk); rack(o, -4.4, 4.6); } },
  "cable-flye": { cam: { turn: -14, tilt: 7, dist: 77, at: [0, .6, 0] }, tempo: [1.6, 1, 2.6, .5], up: true, keys: [[[1, -.05, -.32], [1, .1, .25]], [[.85, -.2, .62], [.42, 0, 1]], [[.22, -.36, 1], [-.52, -.12, 1]]].map(([dir, fore]) => ({ hips: [0, -.3, .2], pelvis: [9, 0, 0], spine: [-2, 0, 0], head: [-5, 0, 0], arm: { dir, fore, bar: [0, -1, .1], sho: .25, clav: .12 }, legL: { at: [1.0, -7.4577, 1.8], knee: [.15, 0, 1], foot: [0, 6, 0] }, legR: step(-1.0, -1.7, 18, 0, 12) })),
    kit(o, sk, B) { for (const s of ["L", "R"]) { const x = s === "L" ? 1 : -1, g = gripAt(B, sk, s), ax = V.n(M3.v(sk.R[B.bn["hand" + s]], B.fist[s])), at = [x * 9.9, 7.0, -1.6], k = V.a(g, V.k(V.n(V.s(at, g)), 1.15)), a = V.a(g, V.k(ax, -.55)), b = V.a(g, V.k(ax, .55)); Kit.rod(o, a, b, .17, STEEL, 10); Kit.rod(o, a, k, .06, IRON, 6); Kit.rod(o, b, k, .06, IRON, 6); tower(o, at, k, 3.0, -1.1); } } },
  "deadlift": { cam: { turn: 122, dist: 59, at: [0, -.2, 0] }, tempo: [1.8, .6, 2.4, .8], up: true, keys: [
    { hips: [0, -2.35, -2.35], pelvis: [50, 0, 0], spine: [2, 0, 0], head: [-26, 0, 0], arm: { at: [2.35, GY + 2.25, 1.5], bar: [1, 0, 0], elbow: [1, 0, -.5], sho: .2, clav: .1 }, leg: stand(1.05, 10) },
    { hips: [0, -.72, -1.85], pelvis: [43, 0, 0], spine: [2, 0, 0], head: [-24, 0, 0], arm: { at: [2.35, -4.2, 1.45], bar: [1, 0, 0], elbow: [1, 0, -.5], sho: .2, clav: .1 }, leg: stand(1.05, 10) },
    { hips: [0, .04, .12], pelvis: [-1, 0, 0], spine: [-3, 0, 0], head: [1, 0, 0], arm: { at: [2.35, -1.9, 1.75], bar: [1, 0, 0], elbow: [1, 0, -.5], sho: .24, clav: .12 }, leg: stand(1.05, 10) }],
    kit(o, sk, B) { barbell(o, sk, B, { r: 2.25 }); } },
  "t-bar-row": { cam: { turn: 118, dist: 56, at: [0, -1.6, -.6] }, tempo: [1.2, .8, 2.4, .4], up: true, keys: [
    { hips: [0, -1.35, -2.4], pelvis: [54, 0, 0], spine: [4, 0, 0], head: [-28, 0, 0], arm: { at: [.55, -4.9, 2.1], soft: 1, bar: [0, .35, -1], elbow: [1, 0, -.6], sho: .3, clav: .16, reach: -6 }, leg: stand(1.6, 14) },
    { hips: [0, -1.35, -2.4], pelvis: [52, 0, 0], spine: [-2, 0, 0], head: [-25, 0, 0], arm: { at: [.55, -.9, 1.5], bar: [0, .5, -1], elbow: [.6, .4, -1], sho: .2, clav: .06, reach: 12 }, leg: stand(1.6, 14) }],
    kit(o, sk, B) { const a = gripAt(B, sk, "L"), b = gripAt(B, sk, "R"), g = V.a(V.m(a, b, .5), [0, -.62, 0]), p = [0, GY + .35, -9.4], d = V.n(V.s(g, p)), at = (k) => V.a(g, V.k(d, k)); Kit.rod(o, p, at(4.2), .15, STEEL, 10); for (const [q, s] of [[a, "L"], [b, "R"]]) { const ax = V.n(M3.v(sk.R[B.bn["hand" + s]], B.fist[s])), u = V.a(q, V.k(ax, -.6)), w = V.a(q, V.k(ax, .6)); Kit.rod(o, u, w, .15, STEEL, 8); Kit.rod(o, u, at(.65), .1, STEEL, 6); Kit.rod(o, w, at(-.5), .1, STEEL, 6); } Kit.rod(o, at(2.3), at(2.45), .4, STEEL, 12); for (const k of [2.45, 2.9]) Kit.rod(o, at(k), at(k + .36), 1.65, IRON, 24); Kit.box(o, [0, GY + .2, -9.4], [.8, .2, .8], IRON); } },
  "rear-delt-flye": { cam: { turn: 148, dist: 56, at: [0, -1.2, .8] }, tempo: [1.3, .8, 2.4, .4], up: true, keys: [[[.12, -.68, .73], [.02, -.60, .80]], [[.80, -.36, .42], [.72, -.36, .58]], [[1, .04, -.10], [1, .02, .14]]].map(([dir, fore], i) => ({ hips: [0, -2.0, -1.0], pelvis: [47, 0, 0], spine: [i ? 0 : 2, 0, 0], head: [-14, 0, 0], arm: { dir, fore, bar: [0, -1, 0], sho: .28, clav: .14 }, leg: { at: tread(1.1, -5.6, 36), knee: [.15, -.2, 1], foot: [36, 6, 0], toe: 36 } })),
    kit(o, sk, B) { bells(o, sk, B, .75); LIFTS["prone-y-raise"].seat(o); } },
  "preacher-curl": { cam: { turn: -58, dist: 51, at: [0, -1.2, 1.0] }, tempo: [1.3, .6, 2.8, .4], up: true, keys: [[.03, -.30, .95], [-.02, .1, 1], [-.04, 1, .12]].map((fore) => ({ hips: [0, -3.75, -.6], pelvis: [12, 0, 0], spine: [6, 0, 0], head: [-4, 0, 0], arm: { dir: [.02, -.48, .88], fore, bar: [-1, 0, 0], sho: .3, clav: .16 }, leg: { at: [2.1, -7.4577, 2.7], knee: [.35, 1, 1], foot: [0, 16, 0] } })),
    kit(o, sk, B) { barbell(o, sk, B, { r: 1.05, w: 2.9, two: false }); const E = V.m(sk.H[B.bn.faL], sk.H[B.bn.faR], .5), S = V.m(sk.H[B.bn.uaL], sk.H[B.bn.uaR], .5), d = V.n(V.s(E, S)), n = [0, d[2], -d[1]], c = V.a(V.m(S, E, .95), V.k(n, n[1] > 0 ? -.92 : .92)), R = M3.axis([1, 0, 0], Math.atan2(-d[1], d[2]) * 180 / Math.PI); Kit.box(o, c, [2.3, .3, 1.75], PAD, R); Kit.rod(o, V.a(c, [0, -.3, 0]), [0, GY + .15, c[2]], .2, STEEL, 8); Kit.box(o, [0, GY + 4.15, -.8], [1.4, .28, 1.4], PAD); Kit.rod(o, [0, GY + 3.9, -.8], [0, GY + .15, -.8], .2, STEEL, 8); Kit.rod(o, [0, GY + .15, -1.8], [0, GY + .15, 3.6], .18, STEEL, 8); for (const z of [-1.8, 3.6]) Kit.rod(o, [-1.6, GY + .15, z], [1.6, GY + .15, z], .17, STEEL, 8); } },
  "skull-crusher": { cam: { turn: -62, tilt: 8, dist: 59, at: [0, -1.4, -2.4] }, tempo: [2.6, .4, 1.3, .4], keys: [[0, .28, .96], [0, .94, .35], [0, .94, -.34]].map((fore) => ({ ...SUPINE, arm: { dir: [-.12, .30, .95], fore, bar: [1, 0, 0], sho: .3, clav: .14 } })),
    kit(o, sk, B) { barbell(o, sk, B, { r: 1.15, w: 3.1, two: false }); flatBench(o, -6.6, 1.6, 4.3, 1.35); } },
  "rope-pushdown": { cam: { turn: -112, dist: 62, at: [0, 1.6, 1.6] }, tempo: [1.2, .8, 2.4, .4], up: true, keys: [[[-.12, .38, 1], [.1, -1, .4]], [[-.02, -.55, 1], [.2, -.9, -.45]], [[.10, -1, .32], [.3, -.35, -1]]].map(([fore, bar]) => ({ hips: [0, -.15, -.5], pelvis: [9, 0, 0], head: [-4, 0, 0], arm: { dir: [.16, -1, .10], fore, bar, sho: .18, clav: .08 }, leg: stand(1.0) })),
    kit(o, sk, B) { const a = gripAt(B, sk, "L"), b = gripAt(B, sk, "R"), m = V.m(a, b, .5), at = [0, 10.4, 4.6], k = V.a(m, V.k(V.n(V.s(at, m)), 1.5)); tower(o, at, k, 5.4); Kit.rod(o, V.a(k, [-.12, 0, 0]), V.a(k, [.12, 0, 0]), .16, STEEL, 8); for (const s of ["L", "R"]) { const g = gripAt(B, sk, s), ax = V.n(M3.v(sk.R[B.bn["hand" + s]], B.fist[s])), hi = V.a(g, V.k(ax, -.42)), lo = V.a(g, V.k(ax, .5)); Kit.rod(o, k, hi, .11, WOOD, 7); Kit.rod(o, hi, lo, .12, WOOD, 7); Kit.rod(o, lo, V.a(lo, V.k(ax, .22)), .2, IRON, 8); } } },
};
const gripAt = (B, sk, s) => { const i = B.bn["hand" + s]; return V.a(sk.H[i], M3.v(sk.R[i], V.s(B.grip[s], B.bones[i].h))); };
const liftPose = (L, t, B) => { let K = L.keys; if (B) { B.fits ||= new Map(); K = B.fits.get(L); if (!K) B.fits.set(L, K = L.keys.map((k) => settle(B, k))); } const n = K.length - 1, f = Math.min(.9999, Math.max(0, t)) * n, i = Math.floor(f); return mixPose(K[i], K[i + 1], f - i); };
/* where a rep is after s seconds: [position 0..1, phase]. A lift with loop: true is a walk: the keys go round and round. */
const repAt = (L, s) => { const [a, b, c, d] = L.tempo, T = a + b + c + d, e = (x) => x < .5 ? 2 * x * x : 1 - 2 * (1 - x) * (1 - x); s %= T; if (L.loop) return [s / T, 0]; return s < a ? [e(s / a), 0] : s < a + b ? [1, 1] : s < a + b + c ? [1 - e((s - a - b) / c), 2] : [0, 3]; };

/* The real body behind drawFigure(): same call as before, so every screen that showed the old figure shows this one. */
const LOOKS = {
  night: { base: [.085, .100, .108], speck: .16, acc: [0, .80, .56], rimC: [.34, .44, .47], keyC: [2.15, 2.15, 2.15], fillC: [.16, .20, .23], skyC: [.17, .20, .22], gndC: [.035, .045, .05], spC: [.7, .78, .8], cloth: [.012, .014, .016], hair: [.02, .023, .026], ink: [.92, .98, .96] },
  stone: { base: [.27, .26, .235], speck: .95, acc: [.72, .47, .035], rimC: [.30, .30, .30], keyC: [1.75, 1.68, 1.55], fillC: [.16, .17, .19], skyC: [.17, .18, .19], gndC: [.05, .045, .04], spC: [.5, .48, .44], cloth: [.035, .038, .04], hair: [.05, .048, .045], ink: [1, .96, .86] },
  era: { base: [.34, .155, .06], metal: 1, speck: .08, acc: [.42, .022, .014], rimC: [.38, .24, .12], keyC: [2.0, 1.8, 1.5], fillC: [.24, .2, .16], skyC: [.26, .22, .17], gndC: [.13, .085, .05], spC: [1, .9, .7], cloth: [.055, .012, .01], hair: [.05, .022, .012], ink: [.10, .02, .015] },
};
const Body3D = { S: null, base: null, builds: {}, now: "", scheme: "night", ok: false,
  async start(D) { const B = this.base = await loadBody(D); this.builds[""] = B; for (const n of ["woman", "bigger"]) this.builds[n] = await buildOf(B, D, n); this.S = new Stage(document.createElement("canvas"), B); this.S.cv.width = 64; this.S.cv.height = 64; this.ok = true; },
  use(fig, hands = "") { const n = fig?.build || "", k = n + hands; if (this.now !== k) { this.now = k; this.S.setBody(openHands(this.builds[n], hands)); } },
  room(w, h) { const c = this.S.cv; if (c.width < w || c.height < h) { c.width = Math.max(c.width, w); c.height = Math.max(c.height, h); } this.S.vw = w; this.S.vh = h; } };
const makeFigure = (build) => ({ build: build || "" });
/* light: 0 to 1 by muscle. plan: outlined, for today. focus: this one, the rest stand back. */
function paintMuscles(S, light, plan, focus) { S.setMuscles((m, g) => [focus && focus !== g ? (light[g] || 0) * .35 : light[g] || 0, .42]); S.setMarks((m, g) => [plan[g] || 0, focus && focus !== g ? 1 : 0]); }
function placeFigure(S, H, turn, tilt = 3) { S.cam = { turn, tilt, fov: 20, at: [0, .69, 0], dist: 17.73 * H / (2 * Math.tan(10 * Math.PI / 180)), ox: 0, oy: 0 }; }
function drawFigure(ctx, fig, { x, y, h, turn = 0, light = {}, plan = {}, focus = "", col }) {
  if (!Body3D.ok || h < 8) return []; const S = Body3D.S, k0 = ctx.getTransform().a || 1, k = Math.min(k0, 1500 / (h * 1.12)), W = Math.ceil(h * .70 * k), H = Math.ceil(h * 1.12 * k); Body3D.use(fig); Body3D.room(W, H);
  S.look = { ...LOOKS[Body3D.scheme], ...(col?.low ? { exp: .62 } : {}), ...(col?.plain ? { acc: [.80, .84, .83] } : {}) }; S.floor = null; S.setSolids([]); S.setPose(STANCE); paintMuscles(S, light, plan, focus); placeFigure(S, 1.12, turn); S.render(0);
  ctx.drawImage(S.cv, 0, S.cv.height - H, W, H, x - h * .35, y - h * .06, h * .70, h * 1.12); return [{ x: x - h * .35, y: y - h * .06, w: h * .70, h: h * 1.12, turn, fig }]; }
/* which muscle is under a tap */
function touchFigure(hits, x, y) { for (const q of hits) { if (x < q.x || x > q.x + q.w || y < q.y || y > q.y + q.h) continue; const S = Body3D.S; Body3D.use(q.fig); Body3D.room(Math.ceil(q.w), Math.ceil(q.h)); S.setPose(STANCE); placeFigure(S, 1.12, q.turn); const r = S.pick((x - q.x) / q.w, (y - q.y) / q.h); return r && r.group !== "none" ? r.group : ""; } return ""; }
/* the body doing the lift, at the pace you should do it */
class Mover {
  constructor(cv, id, o = {}) { Object.assign(this, { cv, id, L: LIFTS[id], turn: 0, on: () => true, light: {} }, o); this.ctx = cv.getContext("2d"); this.t0 = performance.now(); this.last = 0; if (o.drag) { let s = null; cv.style.touchAction = "pan-y"; cv.addEventListener("pointerdown", (e) => { s = [e.clientX, this.turn]; try { cv.setPointerCapture(e.pointerId); } catch (_) {} }); cv.addEventListener("pointermove", (e) => { if (s) { this.turn = s[1] + (e.clientX - s[0]) * .6; if (matchMedia("(prefers-reduced-motion: reduce)").matches) this.draw(performance.now()); } }); for (const n of ["pointerup", "pointercancel"]) cv.addEventListener(n, () => { s = null; }); }
    const loop = (t) => { if (!cv.isConnected) return; if (this.on() && t - this.last > 30) { this.last = t; this.draw(t); } if (!matchMedia("(prefers-reduced-motion: reduce)").matches) requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
  draw(t) { if (!Body3D.ok) return; const { cv, L } = this, r = cv.getBoundingClientRect(); if (!r.width) return; const d = Math.min(2.5, devicePixelRatio || 1), W = Math.round(r.width * d), H = Math.round(r.height * d); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const S = Body3D.S; Body3D.use(this.fig?.(), L.hands); Body3D.room(W, H); S.look = { ...LOOKS[Body3D.scheme], ...(this.plain ? { acc: [.80, .84, .83] } : {}), shAt: [0, -1, 0] }; const still = matchMedia("(prefers-reduced-motion: reduce)").matches, [p] = still ? [1] : repAt(L, (t - this.t0) / 1000); S.setPose(liftPose(L, p, S.B)); const o = []; L.kit(o, S.sk, S.B); S.setSolids(o); S.setFloor(GY); paintMuscles(S, this.light, {}, ""); S.cam = { tilt: 6, fov: 20, ox: 0, oy: 0, ...L.cam, turn: L.cam.turn + this.turn, dist: L.cam.dist * 1.07 }; S.render(t / 1000); S.floor = null;
    this.ctx.clearRect(0, 0, W, H); this.ctx.drawImage(S.cv, 0, S.cv.height - H, W, H, 0, 0, W, H); }
}

/* the body's own files */
async function fetchBody(dir) { const g = async (f) => { const r = await fetch(dir + f); if (!r.ok) throw new Error(f + " " + r.status); return r; }, b = async (f) => (await g(f)).arrayBuffer(), j = await (await g("body.json")).json(), [mesh, surf, ids, ...d] = await Promise.all([b("mesh.bin"), b("surface.webp"), b("muscles.webp"), ...Object.keys(j.shapes).map((n) => b(`build-${n}.bin`))]); Object.values(j.shapes).forEach((s, i) => { s.d = d[i]; }); return { ...j, mesh, surf, ids, palms: await b("hands.bin").catch(() => null) }; }
export { fetchBody, loadBody, buildOf, solvePose, liftPose, repAt, Stage, Kit, LIFTS, LOOKS, STANCE, PROUD, Body3D, makeFigure, drawFigure, touchFigure, Mover };
