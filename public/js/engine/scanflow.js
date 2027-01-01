// The posture scan, step by step: what to ask for, when someone's in the right place, when a take is good and when it's over. No camera and no screens in here.
// It's fed one frame at a time, as in scan.js, with the time in milliseconds and the picture's size. House lines, for the physio or coach to check along with scan.js.
import { LIMITS, problem, take, width } from "./scan.js";

export const STEPS = ["front", "side", "squat"], SQUATS = 5;
export const PLACE = { tallest: 0.88, smallest: 0.42, middle: [0.3, 0.7], lean: 5, tip: 12 };       // how much of the picture's height someone fills, where their hips should be across it, and how far the phone may lean sideways and back, in degrees
const WAIT = { settle: 700, hold: 3000, lost: 900, away: 500, change: 300, again: 6000, trouble: 25000, squats: 75000 }, DOWN = 0.3, UP = 0.12;
// Everything it can ask for. Short enough to read from across a room, and to say out loud.
export const ASK = {
  nobody: "Step into the picture.", back: "Back a bit, so your head and feet show.", closer: "Come a bit closer.", middle: "Move to the middle.", hidden: "Hard to see you. More light helps.", still: "Hold still.",
  front: "Turn to face the phone.", side: "Turn side-on, either way.", hold: "Arms relaxed. Hold still.", away: "Got it. Step out of the picture, then come back.", squat: "Arms out in front. Five slow squats.", up: "Keep going, nice and slow.", done: "All done. Come and see.",
};
export const COUNT = ["", "One", "Two", "Three", "Four", "Five"];

// Is this person somewhere they can be measured? "" when they are, or the one thing to ask for.
export function place(f, view, { w, h }) {
  if (!f?.points?.length) return "nobody"; const at = (i) => f.points[i], seen = (i) => at(i).seen >= LIMITS.seen && at(i).x > 0 && at(i).x < w && at(i).y > 0 && at(i).y < h;
  if (![0, 7, 8].some(seen) || ![27, 28].some(seen)) return "back"; const tall = (Math.max(at(27).y, at(28).y) - Math.min(at(0).y, at(7).y, at(8).y)) / h; if (tall > PLACE.tallest) return "back"; if (tall < PLACE.smallest) return "closer";
  if (view !== "side" && width(f) < 0.4) return "front"; const x = (at(23).x + at(24).x) / 2 / w; if (x < PLACE.middle[0] || x > PLACE.middle[1]) return "middle"; const p = problem(f, view) || (view === "squat" && problem(f, "front") === "turn" ? "turn" : ""); return p === "turn" ? (view === "side" ? "side" : "front") : p;
}

// steps: which views to do, in order.
export const begin = (steps = STEPS) => ({ steps, i: 0, phase: "find", ask: "", say: "", share: 0, reps: 0, trouble: false, takes: { front: [], side: [], squat: [] }, frames: [], started: null, okSince: null, badSince: null, saidAt: -1e9, next: null, before: null, spot: null });
export const view = (s) => s.steps[s.i], takeNo = (s) => (view(s) === "squat" ? 1 : Math.min(LIMITS.takes, s.takes[view(s)].length + 1));
const hips = (f) => ({ x: (f.points[23].x + f.points[24].x) / 2, y: (f.points[23].y + f.points[24].y) / 2 }), feet = (f) => (f.points[27].y + f.points[28].y) / 2;

// Changes what's asked for, and says it out loud, but not for a flicker, and not over and over.
function ask(s, what, t, now = false) {
  if (what === s.ask) { s.next = null; if (t - s.saidAt > WAIT.again && what !== "hold" && what !== "up") { s.say = ASK[what]; s.saidAt = t; } return; }
  if (!now) { if (s.next?.what !== what) { s.next = { what, t }; return; } if (t - s.next.t < WAIT.change) return; } s.next = null; s.ask = what; s.say = ASK[what]; s.saidAt = t;
}
const look = (s) => { s.phase = "find"; s.frames = []; s.share = 0; s.okSince = s.badSince = null; };
function onward(s, t) { s.i++; s.started = t; s.trouble = false; s.spot = null; s.reps = 0; s.down = false; look(s); if (s.i >= s.steps.length) { s.i = s.steps.length - 1; s.phase = "done"; s.share = 1; ask(s, "done", t, true); } else ask(s, view(s) === "side" ? "side" : "front", t, true); }
export function skip(s, t) { if (s.phase !== "done") { s.say = ""; onward(s, t); } return s; }

// One frame in. f is null when nobody's there. Afterwards s.ask is what to show, s.say is what to say now, and s.share is how far through the take they are.
export function feed(s, f, t, size) {
  s.say = ""; if (s.phase === "done") return s; s.started ??= t; const v = view(s), p = place(f, v, size), before = s.before; s.before = f; if (t - s.started > WAIT.trouble) s.trouble = true;
  if (s.phase === "away") {                                                     // each take is a fresh stand, or three takes would only be one long one
    const h = f?.points?.length ? hips(f) : null, off = !h || p === "back" || Math.hypot(h.x - s.spot.x, h.y - s.spot.y) > 0.5 * s.spot.size; if (off) { s.okSince ??= t; if (t - s.okSince >= WAIT.away) look(s); } else s.okSince = null; if (s.phase === "away") ask(s, "away", t); return s;
  }
  if (s.phase === "find") {
    if (p) { s.okSince = null; ask(s, p, t); return s; } s.okSince ??= t; ask(s, v === "squat" ? "squat" : "hold", t); if (t - s.okSince < WAIT.settle) return s;
    s.phase = v === "squat" ? "squat" : "hold"; s.held = t; s.frames = []; s.badSince = null; s.top = hips(f).y; return s;
  }
  if (s.phase === "hold") {
    const q = p || problem(f, v, before); if (q) { s.badSince ??= t; if (t - s.badSince > WAIT.lost) { look(s); ask(s, q, t, true); } return s; }
    s.badSince = null; s.frames.push(f); s.share = Math.min(1, s.frames.length / LIMITS.frames, (t - s.held) / WAIT.hold); if (s.share < 1) return s;
    s.takes[v].push(take(s.frames, v)); s.started = t; s.trouble = false; const h = hips(f), sh = f.points[11]; s.spot = { ...h, size: Math.hypot(sh.x - h.x, sh.y - h.y) || 100 }; look(s); if (s.takes[v].length >= LIMITS.takes) { onward(s, t); s.say = `${s.say.startsWith("Got") ? "" : s.phase === "done" ? "" : "Got it. "}${s.say}`; } else { s.phase = "away"; ask(s, "away", t, true); } return s;
  }
  // squats: every frame that can be read is kept, and each trip down and up is counted as it happens
  if (problem(f, v)) { s.badSince ??= t; if (t - s.badSince > 3 * WAIT.lost) { look(s); s.reps = 0; s.down = false; ask(s, p || "hidden", t, true); } return s; } s.badSince = null; s.frames.push(f);
  const y = hips(f).y; s.top = Math.min(s.top, y); const deep = (y - s.top) / Math.max(1, feet(f) - s.top); if (!s.down && deep > DOWN) s.down = true; else if (s.down && deep < UP) { s.down = false; s.reps++; s.say = COUNT[s.reps] || ""; s.saidAt = t; if (s.ask !== "up") { s.ask = "up"; s.next = null; } }
  s.share = Math.min(1, s.reps / SQUATS); if (s.reps >= SQUATS || (t - s.held > WAIT.squats && s.reps >= LIMITS.reps)) { s.takes.squat.push(take(s.frames, "squat")); onward(s, t); } return s;
}
