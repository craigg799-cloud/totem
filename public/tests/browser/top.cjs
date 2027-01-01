// The woman's sports top, checked on the drawn picture: cloth where a top should be, skin where it shouldn't, on light and heavy bodies, and never on the man.
const { serve, launch, PHONE, check, done } = require("./kit.cjs");
(async () => {
  const site = await serve({ "/": "dist" }), b = await launch(), bad = [], c = await b.newContext({ ...PHONE, reducedMotion: "reduce" }), p = await c.newPage(); p.setDefaultTimeout(20000); p.on("pageerror", (e) => bad.push(String(e))); p.on("console", (m) => m.type() === "error" && bad.push(m.text())); await p.goto(site.url);
  const r = await p.evaluate(async () => {
    const F = await import("/js/figure.js"), Y = await import("/js/body.js"); if (!(await F.loadFigure())) return null; const mod = F.engine(), { Body3D, STANCE, LOOKS } = mod, S = Body3D.S, rest = Body3D.builds.woman.pos.slice(), W = 700, H = 700, out = { ours: S.gl.getAttribLocation(S.prog.body.p, "aQ") === 5 };
    const kit = await Y.loadShapes(mod); for (const [name, w] of [["light", { s: 1 }], ["heavy", { f: 1.2, soft: 1, thick: 1 }]]) { const X = Y.shape(kit, "female", w); F.putShape(name, X, Y.normals(kit, X.pos), true); }
    // spots on her at rest, 1 is 10 cm: [out, up, front or back]. Each is followed to where it's drawn.
    const SPOTS = { front: { chest: [0.9, 4.6], "the middle of the chest": [0, 4.9], strap: [1.02, 6.1], band: [0.6, 3.85], "above the neckline": [0, 5.75], shoulder: [2.15, 5.85], "upper arm": [2.85, 5.0], tummy: [0.3, 3.2], shorts: [0.6, 0.6], thigh: [1.3, -1.6] }, back: { "between the shoulder blades": [0, 5.2], "the back strap": [0.75, 6.25], "the back band": [0.5, 3.85], "shoulder blade": [1.35, 5.5], "back of the neck": [0, 6.6], "lower back": [0.3, 3.3] } };
    for (const build of ["", "woman", "light", "heavy"]) for (const side of ["front", "back"]) {
      Body3D.use({ build }); Body3D.room(W, H); S.look = { ...LOOKS.era, shadow: false }; S.floor = null; S.setSolids([]); S.setPose(STANCE); S.setMuscles(() => [0, 0.42]); S.setMarks(() => [0, 0]); S.cam = { turn: side === "front" ? 0 : 180, tilt: 3, fov: 20, at: [0, 4.8, 0], dist: 20, ox: 0, oy: 0 }; if (side === "front") Object.assign(S.cam, { at: [0, 2.4, 0], dist: 34 }); S.render(0);
      const cv = Object.assign(document.createElement("canvas"), { width: W, height: H }), x = cv.getContext("2d"); x.drawImage(S.cv, 0, S.cv.height - H, W, H, 0, 0, W, H);
      for (const [what, [u, v]] of Object.entries(SPOTS[side])) {
        let best = -1, near = 9; for (let i = 0; i < S.B.n; i++) { const z = rest[i * 3 + 2], d = Math.hypot(rest[i * 3] - u, rest[i * 3 + 1] - v); if (side === "front" ? z > 0.15 : z < 0.1) if (d < near) { near = d; best = i; } }
        const at = [0, 1, 2].map((c) => { let n = 0; for (let k = 0; k < 4; k++) { const j = S.B.bi[best * 4 + k] * 12 + c * 4, w = S.B.bw[best * 4 + k] / 255; n += w * (S.sk.m[j] * S.B.pos[best * 3] + S.sk.m[j + 1] * S.B.pos[best * 3 + 1] + S.sk.m[j + 2] * S.B.pos[best * 3 + 2] + S.sk.m[j + 3]); } return n; }), [px, py] = S.project(at), [r, g, l] = x.getImageData(Math.round(px * W), Math.round(py * H), 1, 1).data;
        (out[build || "man"] ||= {})[what] = r && g / r < 0.66 && l / g > 0.7 ? "cloth" : "skin";
      }
    } return out;
  });
  check("the figure draws", !!r); check("the new top is in use", r.ours);
  const CLOTH = ["chest", "the middle of the chest", "strap", "band", "between the shoulder blades", "the back strap", "the back band", "shorts"];
  for (const who of ["woman", "light", "heavy"]) { const wrong = Object.entries(r[who]).filter(([k, v]) => (v === "cloth") !== CLOTH.includes(k)); check(`${who}: cloth where a top goes, skin everywhere else`, !wrong.length, wrong.map((x) => x.join(" is ")).join(", ")); }
  check("the man has no top", Object.entries(r.man).every(([k, v]) => v === (k === "shorts" ? "cloth" : "skin")), JSON.stringify(r.man)); check("no errors", !bad.length, bad.slice(0, 3).join(" | ")); await b.close(); site.close(); done();
})().catch((e) => { console.error(String(e).slice(0, 900)); process.exit(1); });
