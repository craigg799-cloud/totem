// Lazy 3D body. Falls back to the old SVG map if WebGL 2 or the body files fail.
import { MUSCLES } from "./muscles.js";

const FIG_KEY = "totem.figure";
let mod = null;
let ready = false;
let failed = false;
let loading = null;
let fig = null;
let turns = { today: -18, train: -18, live: -12 };
const drag = { id: "", x: 0, turn: 0, moved: 0 };
const movers = {};   // the moving bodies on screen, by place: "today", "set", "card" or "sheet"
let onBack = null;

const schemeOf = () => document.documentElement.dataset.scheme || "night";
const lookOf = (scheme) => (scheme === "era" ? "era" : scheme === "stone" ? "stone" : "night");

export function figureFailed() { return failed; }
export function figureReady() { return ready; }
// Is there an animation for this exercise? Until the body has loaded the answer is "probably".
export function hasLift(id) { return !failed && (!mod || !!mod.LIFTS[id]); }
export function onFigureBack(fn) { onBack = fn; }
// Phones drop the 3D canvas now and then while the app is in the background. Build it again when the app is back.
function figureLost(e) {
  e.preventDefault();
  ready = false; loading = null; mod.Body3D.ok = false;
  const back = () => {
    if (document.hidden) return;
    document.removeEventListener("visibilitychange", back);
    setTimeout(() => { if (onBack) onBack(); }, 150);
  };
  document.addEventListener("visibilitychange", back);
  back();
}

export function weekLight(sessions, musclesOf, mondayIso) {
  const sets = {};
  for (const s of sessions || []) {
    if (!s?.date || (mondayIso && s.date < mondayIso)) continue;
    for (const it of s.items || []) {
      const n = Array.isArray(it.log) ? it.log.length : 0;
      if (!n) continue;
      const m = musclesOf(it.exId) || { main: [], helpers: [] };
      for (const id of m.main || []) sets[id] = (sets[id] || 0) + n;
      for (const id of m.helpers || []) sets[id] = (sets[id] || 0) + n * 0.5;
    }
  }
  const light = {};
  for (const m of MUSCLES) light[m.id] = Math.min(1, (sets[m.id] || 0) / 10);
  return light;
}

export function planLight(session, musclesOf) {
  const plan = {};
  for (const it of session?.items || []) {
    const m = musclesOf(it.id || it.exId) || { main: [] };
    for (const id of m.main || []) plan[id] = 1;
  }
  return plan;
}

function weakDevice() {
  try {
    if (navigator.deviceMemory && navigator.deviceMemory <= 1) return true;
  } catch (e) {}
  return false;
}

export async function ensureFigure() {
  if (ready || failed) return ready;
  if (loading) return loading;
  loading = (async () => {
    try {
      if (weakDevice()) throw new Error("weak");
      if (!window.WebGL2RenderingContext) throw new Error("webgl2");
      const probe = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: false });
      if (!probe) throw new Error("webgl2");
      mod = await import("./figure3d.js");
      const body = await mod.fetchBody("body/");
      await mod.Body3D.start(body);
      mod.Body3D.S.cv.addEventListener("webglcontextlost", figureLost);
      fig = mod.makeFigure();
      ready = true;
      try { localStorage.setItem(FIG_KEY, "3d"); } catch (e) {}
    } catch (e) {
      failed = true;
      ready = false;
      try { window.__figureError = String(e && e.message || e); } catch (err) {}
      try { localStorage.setItem(FIG_KEY, "flat"); } catch (err) {}
    }
    return ready;
  })();
  return loading;
}

function sizeCanvas(cv) {
  const r = cv.getBoundingClientRect();
  const d = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.max(1, Math.round(r.width * d));
  const h = Math.max(1, Math.round(r.height * d));
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  return { w, h, d, cssW: r.width, cssH: r.height };
}

export function drawBody(cv, { light = {}, plan = {}, focus = "", turnKey = "train", turn } = {}) {
  if (!ready || !cv || !mod) return false;
  const ctx = cv.getContext("2d");
  if (!ctx) return false;
  const { w, h, d } = sizeCanvas(cv);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.setTransform(d, 0, 0, d, 0, 0);
  mod.Body3D.scheme = lookOf(schemeOf());
  const cssH = h / d;
  const figH = Math.max(80, cssH - 8);
  try {
    cv._hits = mod.drawFigure(ctx, fig, {
      x: (w / d) / 2, y: 4, h: figH, turn: turn ?? turns[turnKey] ?? -18, light, plan, focus,
    });
  } catch (e) {
    failed = true;
    ready = false;
    return false;
  }
  return true;
}

export function bindFigure(cv, turnKey, onTap) {
  if (!cv || cv.dataset.bound) return;
  cv.dataset.bound = "1";
  cv.style.touchAction = "pan-y";
  cv.addEventListener("pointerdown", (e) => {
    drag.id = turnKey; drag.x = e.clientX; drag.turn = turns[turnKey] ?? -18; drag.moved = 0;
    try { cv.setPointerCapture(e.pointerId); } catch (err) {}
  });
  cv.addEventListener("pointermove", (e) => {
    if (drag.id !== turnKey) return;
    drag.moved = Math.max(drag.moved, Math.abs(e.clientX - drag.x));
    turns[turnKey] = drag.turn + (e.clientX - drag.x) * 0.6;
    cv.dispatchEvent(new CustomEvent("figredraw"));
  });
  const end = (e) => {
    if (drag.id !== turnKey) return;
    if (drag.moved < 6 && onTap && cv._hits && mod) {
      const r = cv.getBoundingClientRect();
      const muscle = mod.touchFigure(cv._hits, e.clientX - r.left, e.clientY - r.top);
      if (muscle) onTap(muscle);
    }
    drag.id = "";
  };
  cv.addEventListener("pointerup", end);
  cv.addEventListener("pointercancel", () => { drag.id = ""; });
}

// Turn a body to show its front or back, the short way round.
let gliding = 0;
export function turnFigure(turnKey, view, cv) {
  cancelAnimationFrame(gliding);
  const from = turns[turnKey] ?? -18, to = view === "back" ? 162 : -18;
  const by = (((to - from) % 360) + 540) % 360 - 180, t0 = performance.now();
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !cv()) { turns[turnKey] = from + by; cv()?.dispatchEvent(new CustomEvent("figredraw")); return; }
  const step = (now) => {
    if (drag.id === turnKey) return;
    const k = Math.min(1, (now - t0) / 420), e = 1 - Math.pow(1 - k, 3);
    turns[turnKey] = from + by * e;
    cv()?.dispatchEvent(new CustomEvent("figredraw"));
    if (k < 1) gliding = requestAnimationFrame(step);
  };
  gliding = requestAnimationFrame(step);
}

// The body doing an exercise, at the pace to do it. place names the spot on screen, so a redraw of the page
// carries on from the same point of the rep and the same angle. on() can pause it, for example under a sheet.
export function moveBody(cv, id, place, light, on = () => true) {
  if (!ready || !mod.LIFTS[id]) return;
  const was = movers[place], same = was && was.id === id;
  if (same && was.cv === cv) { was.light = light; return; }
  mod.Body3D.scheme = lookOf(schemeOf());
  const seen = () => { const r = cv.getBoundingClientRect(); return !document.hidden && r.bottom > 0 && r.top < innerHeight; };
  const m = movers[place] = new mod.Mover(cv, id, { drag: true, light, fig: () => fig, on: () => ready && on() && seen() });
  if (same) { m.t0 = was.t0; m.turn = was.turn; }
  m.draw(performance.now());
}

export function figureCanvasHTML(id, label) {
  return `<canvas class="body3d" id="${id}" role="img" aria-label="${label}"></canvas>`;
}
