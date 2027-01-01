// The bronze figure. It loads the first time a screen wants it, and every screen still works if it can't.
import { $ } from "./ui.js";
import { dress, smooth } from "./top.js";
let mod = null, loading = null, flipped = null, state = "no";                    // no, loading, ready, failed
export const figureState = () => state;
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function loadFigure() {
  return loading ||= (async () => {
    state = "loading";
    try {
      if (!globalThis.WebGL2RenderingContext || !globalThis.DecompressionStream || (navigator.deviceMemory && navigator.deviceMemory <= 1)) throw new Error("This phone can't draw it");
      const [shared, more, { mirrored }] = await Promise.all([import("../shared/figure3d.js"), import("./lifts.js"), import("./lifts/mirror.js")]); mod = shared; more.addLifts(mod); flipped = (id) => { const k = `${id} the other way`; mod.LIFTS[k] ||= mirrored(mod.LIFTS[id]); return k; }; await mod.Body3D.start(await mod.fetchBody("body/")); mod.Body3D.scheme = "era"; dress(mod);
      // phones drop a 3D canvas now and then while the app is in the background, so build it again when the app is back
      mod.Body3D.S.cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); state = "no"; loading = null; mod.Body3D.ok = false; const back = () => { if (document.hidden) return; document.removeEventListener("visibilitychange", back); setTimeout(() => document.dispatchEvent(new Event("figure")), 150); }; document.addEventListener("visibilitychange", back); back(); });
      state = "ready";
    } catch (e) { state = "failed"; }
    document.documentElement.dataset.figure = state; document.dispatchEvent(new Event("figure")); return state === "ready";
  })();
}

function fit(cv) { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), w = Math.max(1, Math.round(r.width * d)), h = Math.max(1, Math.round(r.height * d)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } return { w, h }; }

// The same stance with the arms further out, for wider hips.
const wide = (s, by) => { const out = (arm, side) => ({ ...arm, dir: [arm.dir[0] + side * by * 0.3, arm.dir[1], arm.dir[2]], fore: [arm.fore[0] + side * by * 0.16, arm.fore[1], arm.fore[2]] }); return { ...s, armL: out(s.armL, 1), armR: out(s.armR, -1) }; };
// One still picture of the figure. build: "" (the man), "woman" or "bigger". light: how lit each muscle is, 0 to 1. plan: muscles to outline.
// pose: "stance", "proud", or one of the poses in poses.js.
// x moves it sideways by a share of the width, and keep leaves what's already drawn, so two can stand together.
function pose(cv, { build = "", pose: how = "stance", turn = -18, tilt = 3, light = {}, plan = {}, focus = "", zoom = 1, bump = 1, arms = 0 } = {}) {
  const { Body3D, LOOKS, STANCE, PROUD } = mod, S = Body3D.S, { w, h } = fit(cv), set = typeof how === "object" ? how : null, proud = how === "proud" || set?.tall, tall = proud ? 21.4 : 19.9;
  Body3D.use({ build }); Body3D.room(w, h); S.look = { ...LOOKS.era, ...(bump === 1 ? {} : { bump }) }; S.floor = null; S.setSolids([]); S.setPose(set ? { ...(set.pose === "proud" ? PROUD : set.pose), ...set.legs } : proud ? PROUD : arms ? wide(STANCE, arms) : STANCE);
  S.setMuscles((m, g) => [focus && focus !== g ? (light[g] || 0) * .35 : light[g] || 0, .42]); S.setMarks((m, g) => [plan[g] || 0, focus && focus !== g ? 1 : 0]);
  S.cam = { turn, tilt, fov: 20, at: [0, proud ? 1.5 : .69, 0], dist: tall / zoom / (2 * Math.tan(10 * Math.PI / 180)) * Math.max(1, .62 * h / w), ox: 0, oy: 0 }; return { S, w, h };
}
export function paint(cv, o = {}) {
  if (state !== "ready" || !cv?.isConnected) return false; const { S, w, h } = pose(cv, o); S.render(0);
  const c = cv.getContext("2d"); if (!o.keep) c.clearRect(0, 0, w, h); c.drawImage(S.cv, 0, S.cv.height - h, w, h, (o.x || 0) * w, 0, w, h); return true;
}
// A body made to someone's numbers (see body.js), kept under a name of its own so it can be painted like any other build. Calling it again reshapes the same one.
export function putShape(name, { pos, bones, grip }, nor, woman = false) {
  const { Body3D } = mod, S = Body3D.S, gl = S.gl, B = (Body3D.builds[name] ||= { ...Body3D.base, pos: new Float32Array(pos.length), nor: new Float32Array(pos.length), open: null, fits: null }); B.build = woman ? "woman" : name; if (woman) smooth({ pos, bones, grip }, nor); B.pos.set(pos); B.nor.set(nor); B.bones = bones; B.grip = grip; Body3D.now = "?";
  if (S.vas.has(B)) { gl.bindVertexArray(S.vas.get(B)); [B.pos, B.nor].forEach((d, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.getVertexAttrib(i, gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING)); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d); }); gl.bindVertexArray(null); }
}
export const engine = () => mod;
// Only the edge of a figure, as a line over whatever is already drawn. It shows where someone started.
export function outline(cv, o, colour, wide = 2) {
  if (state !== "ready" || !cv?.isConnected) return; const { S, w, h } = pose(cv, o), flat = Object.assign(document.createElement("canvas"), { width: w, height: h }), ring = Object.assign(document.createElement("canvas"), { width: w, height: h }), a = flat.getContext("2d"), b = ring.getContext("2d"), r = wide * Math.min(2, devicePixelRatio || 1); S.look.shadow = false; S.render(0);
  a.drawImage(S.cv, 0, S.cv.height - h, w, h, 0, 0, w, h); a.globalCompositeOperation = "source-in"; a.fillStyle = colour; a.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) b.drawImage(flat, Math.cos(i * Math.PI / 8) * r, Math.sin(i * Math.PI / 8) * r); b.globalCompositeOperation = "destination-out"; b.drawImage(flat, 0, 0); cv.getContext("2d").drawImage(ring, 0, 0);
}
// The muscle under a tap, or "" for none.
export function muscleAt(cv, x, y, o) { if (state !== "ready") return ""; const r = cv.getBoundingClientRect(), { S } = pose(cv, o), hit = S.pick((x - r.left) / r.width, (y - r.top) / r.height); return hit && hit.group !== "none" ? hit.group : ""; }

// Drag to turn the figure. o is what's drawn, tap gets the muscle that was touched, and draw is for screens that paint more than the figure.
export function spin(cv, o, tap, draw = paint) {
  let from = null, moved = 0; cv.onpointerdown = (e) => { from = [e.clientX, o.turn]; moved = 0; try { cv.setPointerCapture(e.pointerId); } catch (x) {} };
  cv.onpointermove = (e) => { if (!from) return; moved = Math.max(moved, Math.abs(e.clientX - from[0])); o.turn = from[1] + (e.clientX - from[0]) * 0.6; draw(cv, o); };
  cv.onpointerup = (e) => { if (from && moved < 6 && tap) { const m = muscleAt(cv, e.clientX, e.clientY, o); if (m) tap(m); } from = null; }; cv.onpointercancel = () => { from = null; };
}

// The figure doing an exercise at the pace to do it. Drag to turn it. It stops while it's off screen, and holds still for anyone who prefers that.
export const hasMove = (id) => state !== "failed" && (!mod || !!mod.LIFTS[id]);
// side: "L" or "R", for moves done one side at a time.
export function move(cv, id, { build = "", light = {}, side = "", on = () => true } = {}) {
  if (state !== "ready" || !mod.LIFTS[id]) return null; if (side && side !== (mod.LIFTS[id].side || "L")) id = flipped(id);
  const seen = () => { const r = cv.getBoundingClientRect(); return !document.hidden && r.bottom > 0 && r.top < innerHeight; };
  const m = new mod.Mover(cv, id, { drag: true, light, fig: () => ({ build }), on: () => state === "ready" && on() && seen() }); m.draw(performance.now()); return m;
}

// Turns a still figure to its resting angle once, so it arrives with a little life. Stands still for anyone who prefers that.
export function arrive(cv, figures, swing = -46) {
  const t0 = performance.now(), draw = (k) => [].concat(figures).forEach((f, i) => paint(cv, { ...f, turn: (f.turn ?? -18) + swing * (1 - k) ** 3, keep: i > 0 }));
  const step = (now) => { if (!cv.isConnected) return; const k = Math.min(1, (now - t0) / 1100); draw(k); if (k < 1) requestAnimationFrame(step); };
  if (calm()) draw(1); else requestAnimationFrame(step);
}
export const figure = (id, label, cls = "") => `<canvas class="figure ${cls}" id="${id}" role="img" aria-label="${label}"></canvas>`;
// Draws a canvas now if the figure is ready, or as soon as it is.
export function whenReady(id, draw) { const go = () => { const cv = $("#" + id); if (cv && state === "ready") draw(cv); }; if (state === "ready") return go(); document.addEventListener("figure", go, { once: true }); loadFigure(); }
