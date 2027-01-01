// The bronze figure. It loads the first time a screen wants it, and every screen still works if it can't.
import { $ } from "./ui.js";
import { addLifts } from "./lifts.js";
let mod = null, loading = null, state = "no";                    // no, loading, ready, failed
export const figureState = () => state;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function loadFigure() {
  return loading ||= (async () => {
    state = "loading";
    try {
      if (!globalThis.WebGL2RenderingContext || !globalThis.DecompressionStream || (navigator.deviceMemory && navigator.deviceMemory <= 1)) throw new Error("This phone can't draw it");
      mod = await import("../shared/figure3d.js"); addLifts(mod); await mod.Body3D.start(await mod.fetchBody("body/")); mod.Body3D.scheme = "era";
      // phones drop a 3D canvas now and then while the app is in the background, so build it again when the app is back
      mod.Body3D.S.cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); state = "no"; loading = null; mod.Body3D.ok = false; const back = () => { if (document.hidden) return; document.removeEventListener("visibilitychange", back); setTimeout(() => document.dispatchEvent(new Event("figure")), 150); }; document.addEventListener("visibilitychange", back); back(); });
      state = "ready";
    } catch (e) { state = "failed"; }
    document.documentElement.dataset.figure = state; document.dispatchEvent(new Event("figure")); return state === "ready";
  })();
}

function fit(cv) { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), w = Math.max(1, Math.round(r.width * d)), h = Math.max(1, Math.round(r.height * d)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } return { w, h }; }

// One still picture of the figure. build: "" (the man), "woman" or "bigger". light: how lit each muscle is, 0 to 1. plan: muscles to outline.
// pose: "stance", "proud", or one of the poses in poses.js.
// x moves it sideways by a share of the width, and keep leaves what's already drawn, so two can stand together.
function pose(cv, { build = "", pose: how = "stance", turn = -18, tilt = 3, light = {}, plan = {}, focus = "", zoom = 1 } = {}) {
  const { Body3D, LOOKS, STANCE, PROUD } = mod, S = Body3D.S, { w, h } = fit(cv), set = typeof how === "object" ? how : null, proud = how === "proud" || set?.tall, tall = proud ? 21.4 : 19.9;
  Body3D.use({ build }); Body3D.room(w, h); S.look = { ...LOOKS.era }; S.floor = null; S.setSolids([]); S.setPose(set ? { ...(set.pose === "proud" ? PROUD : set.pose), ...set.legs } : proud ? PROUD : STANCE);
  S.setMuscles((m, g) => [focus && focus !== g ? (light[g] || 0) * .35 : light[g] || 0, .42]); S.setMarks((m, g) => [plan[g] || 0, focus && focus !== g ? 1 : 0]);
  S.cam = { turn, tilt, fov: 20, at: [0, proud ? 1.5 : .69, 0], dist: tall / zoom / (2 * Math.tan(10 * Math.PI / 180)) * Math.max(1, .62 * h / w), ox: 0, oy: 0 }; return { S, w, h };
}
export function paint(cv, o = {}) {
  if (state !== "ready" || !cv?.isConnected) return false; const { S, w, h } = pose(cv, o); S.render(0);
  const c = cv.getContext("2d"); if (!o.keep) c.clearRect(0, 0, w, h); c.drawImage(S.cv, 0, S.cv.height - h, w, h, (o.x || 0) * w, 0, w, h); return true;
}
// The muscle under a tap, or "" for none.
export function muscleAt(cv, x, y, o) { if (state !== "ready") return ""; const r = cv.getBoundingClientRect(), { S } = pose(cv, o), hit = S.pick((x - r.left) / r.width, (y - r.top) / r.height); return hit && hit.group !== "none" ? hit.group : ""; }

// Drag to turn the figure. o is what's drawn, and tap gets the muscle that was touched.
export function spin(cv, o, tap) {
  let from = null, moved = 0; cv.onpointerdown = (e) => { from = [e.clientX, o.turn]; moved = 0; try { cv.setPointerCapture(e.pointerId); } catch (x) {} };
  cv.onpointermove = (e) => { if (!from) return; moved = Math.max(moved, Math.abs(e.clientX - from[0])); o.turn = from[1] + (e.clientX - from[0]) * 0.6; paint(cv, o); };
  cv.onpointerup = (e) => { if (from && moved < 6 && tap) { const m = muscleAt(cv, e.clientX, e.clientY, o); if (m) tap(m); } from = null; }; cv.onpointercancel = () => { from = null; };
}

// The figure doing an exercise at the pace to do it. Drag to turn it. It stops while it's off screen, and holds still for anyone who prefers that.
export const hasMove = (id) => state !== "failed" && (!mod || !!mod.LIFTS[id]);
export function move(cv, id, { build = "", light = {}, on = () => true } = {}) {
  if (state !== "ready" || !mod.LIFTS[id]) return null;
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
