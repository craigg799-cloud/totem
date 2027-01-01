// The scanner's sums: points on a body in, a few honest numbers out. No camera and no screens in here, and it never sees a picture.
// A frame is { points: [{ x, y, seen }], roll }. x and y are in the picture's own pixels, y downwards, seen runs from 0 to 1, and roll is how far the phone leans, in degrees.
// The point numbers are the ones BlazePose uses. House lines, for the physio or coach to check. Nothing here names anything wrong with anyone.
import { SETTINGS } from "../settings.js";
export const SOURCE = { kind: "content", ref: "TOTEM house lines, from section 3.5 of the blueprint", checkedOn: "2027-01-01", reviewer: "physio or coach", checkedBy: "" };
const P = { nose: 0, earL: 7, earR: 8, shoulderL: 11, shoulderR: 12, hipL: 23, hipR: 24, kneeL: 25, kneeR: 26, ankleL: 27, ankleR: 28 };
export const LIMITS = { seen: 0.6, frames: 40, still: 0.02, spread: 3, spreadPct: 4, spreadGap: 0.08, change: 3, reps: 3, takes: 3 };
// What each view needs to see, and what it measures. unit decides the words. lines: [in line, worth work] and anything between is slight.
export const VIEWS = { front: ["shoulderL", "shoulderR", "hipL", "hipR", "ankleL", "ankleR"], side: [], squat: ["hipL", "hipR", "kneeL", "kneeR", "ankleL", "ankleR"] };
export const MEASURES = {
  shoulderTiltDeg: { view: "front", name: "Shoulder level", unit: "deg", lines: [4, 8], trust: "fair" }, hipTiltDeg: { view: "front", name: "Hip level", unit: "deg", lines: [4, 8], trust: "fair" },
  headForwardDeg: { view: "side", name: "Head position", unit: "deg", lines: [10, 20], trust: "fair" }, shouldersForwardPct: { view: "side", name: "Shoulder position", unit: "pct", lines: [5, 10], trust: "fair" },
  kneeGapRatio: { view: "squat", name: "Knees in a squat", unit: "gap", lines: [1, 0.85], trust: "fair" },
};
for (const id of SETTINGS.beta.hideLines) delete MEASURES[id];                         // a line that didn't hold steady in the scanner's test isn't measured, shown or kept

const deg = (r) => (r * 180) / Math.PI, mid = (l) => { const s = [...l].sort((a, b) => a - b), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; }, at = (f, k) => f.points[P[k]], dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), ok = (f, keys) => keys.every((k) => at(f, k)?.seen >= LIMITS.seen);
// The side nearer the camera, and which way they're facing: 1 is towards bigger x.
const near = (f) => { const s = (k) => at(f, `shoulder${k}`).seen + at(f, `hip${k}`).seen + at(f, `ear${k}`).seen; return s("L") >= s("R") ? "L" : "R"; };
// Takes the phone's own lean out, by turning every point back round the middle of the hips.
export function upright(f) { if (!f.roll) return f; const r = (-f.roll * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r), o = { x: (at(f, "hipL").x + at(f, "hipR").x) / 2, y: (at(f, "hipL").y + at(f, "hipR").y) / 2 }; return { roll: 0, points: f.points.map((p) => ({ ...p, x: o.x + (p.x - o.x) * c - (p.y - o.y) * s, y: o.y + (p.x - o.x) * s + (p.y - o.y) * c })) }; }

// How far a line between left and right is off level. Plus means their right side sits lower. Someone facing the camera has their right on the picture's left.
const tilt = (l, r) => deg(Math.atan2(r.y - l.y, Math.abs(l.x - r.x)));
const READ = {
  shoulderTiltDeg: (f) => tilt(at(f, "shoulderL"), at(f, "shoulderR")), hipTiltDeg: (f) => tilt(at(f, "hipL"), at(f, "hipR")),
  // The line from shoulder to ear, against straight up. Plus is forward.
  headForwardDeg: (f) => { const k = near(f), e = at(f, `ear${k}`), s = at(f, `shoulder${k}`), way = Math.sign(at(f, "nose").x - e.x) || 1; return deg(Math.atan2((e.x - s.x) * way, s.y - e.y)); },
  // How far the shoulder sits in front of the line from hip to ear, as a share of the torso.
  shouldersForwardPct: (f) => { const k = near(f), e = at(f, `ear${k}`), s = at(f, `shoulder${k}`), h = at(f, `hip${k}`), way = Math.sign(at(f, "nose").x - e.x) || 1, x = h.x + ((e.x - h.x) * (h.y - s.y)) / (h.y - e.y || 1); return ((s.x - x) * way * 100) / dist(s, h); },
  kneeGapRatio: (f) => Math.abs(at(f, "kneeL").x - at(f, "kneeR").x) / Math.max(1, Math.abs(at(f, "ankleL").x - at(f, "ankleR").x)),
};
export const sideSeen = (f) => { const k = near(f); return ok(f, [`ear${k}`, `shoulder${k}`, `hip${k}`, "nose"]); };
// Front-on: shoulders wide for the height of the torso. Side-on: nearly on top of each other. Keeps someone who's half turned from being measured as level.
export const width = (f) => Math.abs(at(f, "shoulderL").x - at(f, "shoulderR").x) / Math.max(1, Math.abs((at(f, "hipL").y + at(f, "hipR").y) / 2 - (at(f, "shoulderL").y + at(f, "shoulderR").y) / 2));
// "" when a frame is good enough to use, or the one thing to ask for.
export function problem(f, view, before = null) {
  if (!f?.points?.length) return "nobody"; if (view === "side" ? !sideSeen(f) : !ok(f, VIEWS[view])) return "hidden"; const w = width(f); if (view === "front" && w < 0.55) return "turn"; if (view === "side" && w > 0.35) return "turn";
  if (view !== "squat" && before?.points?.length) { const size = dist(at(f, `shoulder${near(f)}`), at(f, `hip${near(f)}`)) || 1; if (["hipL", "hipR", "shoulderL", "shoulderR"].some((k) => at(before, k) && dist(at(f, k), at(before, k)) / size > LIMITS.still)) return "still"; } return "";
}

// One take: the middle value of each measure over its good frames. null when there weren't enough of them.
export function take(frames, view) {
  const good = frames.filter((f) => !problem(f, view)).map(upright); if (view === "squat") return squats(good); if (good.length < LIMITS.frames) return null;
  return Object.fromEntries(Object.entries(MEASURES).filter(([, m]) => m.view === view).map(([id]) => [id, mid(good.map(READ[id]))]));
}
// A squat is read at its lowest point: the frames in the bottom tenth of each trip down, and the middle of all the trips.
export function squats(frames) {
  if (frames.length < LIMITS.frames / 2) return null; const y = frames.map((f) => (at(f, "hipL").y + at(f, "hipR").y) / 2), top = Math.min(...y), low = Math.max(...y), leg = mid(frames.map((f) => (at(f, "ankleL").y + at(f, "ankleR").y) / 2)) - top; if (low - top < 0.25 * leg) return null;
  const reps = []; let run = []; y.forEach((v, i) => { if (v > top + 0.5 * (low - top)) run.push(i); else if (run.length) { reps.push(run); run = []; } }); if (run.length) reps.push(run);
  const each = reps.filter((r) => r.length >= 2).map((r) => { const deep = Math.max(...r.map((i) => y[i])), at_ = r.filter((i) => y[i] >= deep - 0.1 * (deep - top)); return mid(at_.map((i) => READ.kneeGapRatio(frames[i]))); }); return each.length >= LIMITS.reps ? { kneeGapRatio: mid(each), reps: each.length, spread: Math.max(...each) - Math.min(...each) } : null;
}
// Three takes become one reading, or nothing if they don't agree. Better no number than a wrong one.
export function settle(takes, id) {
  const m = MEASURES[id], got = takes.map((t) => t?.[id]).filter((v) => v != null); if (m.view === "squat") { const t = takes.find((x) => x?.[id] != null); return t && t.spread <= 2 * LIMITS.spreadGap ? { value: round(t[id], id), spread: round(t.spread, id), trust: m.trust } : null; }
  if (got.length < LIMITS.takes) return null; const spread = Math.max(...got) - Math.min(...got); return spread > (m.unit === "pct" ? LIMITS.spreadPct : LIMITS.spread) ? null : { value: round(mid(got), id), spread: round(spread, id), trust: m.trust };
}
const round = (v, id) => { const k = MEASURES[id].unit === "gap" ? 100 : 10; return Math.round(v * k) / k + 0; };
// The record that gets saved: numbers only. null when nothing was steady enough.
export function record(takes, { on, engine }) { const measures = Object.fromEntries(Object.keys(MEASURES).map((id) => [id, settle(takes[MEASURES[id].view] || [], id)]).filter(([, r]) => r)); return Object.keys(measures).length ? { id: on, version: 1, source: { kind: "scan" }, on, engine, takes: LIMITS.takes, measures } : null; }

// "line", "slight" or "work". Small leans read as level, because this kind of camera reading can't tell them from nothing.
export function band(id, value) { const [good, work] = MEASURES[id].lines; if (MEASURES[id].unit === "gap") return value >= good ? "line" : value >= work ? "slight" : "work"; const v = ["headForwardDeg", "shouldersForwardPct"].includes(id) ? value : Math.abs(value); return v < good ? "line" : v <= work ? "slight" : "work"; }
export const POINTS = { line: 100, slight: 70, work: 40 };
export function scanScore(scan) { const l = Object.entries(scan?.measures || {}).filter(([id]) => MEASURES[id]).map(([id, r]) => POINTS[band(id, r.value)]); return l.length >= 3 ? Math.round(l.reduce((a, b) => a + b, 0) / l.length) : null; }
// Half what the camera saw, half the movement tests. Whichever there is, when there's only one.
export function postureScore(scan, tests) { const a = scanScore(scan), b = tests.length >= 4 ? (100 * tests.reduce((x, y) => x + y, 0)) / (3 * tests.length) : null; return a == null ? (b == null ? null : Math.round(b)) : b == null ? a : Math.round((a + b) / 2); }
// A change is only a change when it's bigger than twice the wobble between their own takes, and three degrees or more.
export function moved(id, was, now) { if (!was || !now) return null; const least = MEASURES[id].unit === "gap" ? 0.1 : LIMITS.change, by = now.value - was.value, size = (v) => (MEASURES[id].unit === "gap" ? Math.min(v, 1) : Math.abs(v)); if (Math.abs(by) < Math.max(least, 2 * Math.max(was.spread, now.spread))) return "same"; const better = MEASURES[id].unit === "gap" ? size(now.value) > size(was.value) : size(now.value) < size(was.value); return better ? "closer" : "further"; }
// When the next one's due, and moves that may help with whatever's furthest off. Never more than three, and only ones they can do with their kit and their joints.
export const EVERY = 28;
const HELP = { shoulderTiltDeg: ["suitcase-carry", "one-arm-row"], hipTiltDeg: ["side-plank", "split-squat", "single-leg-rdl"], headForwardDeg: ["chest-supported-row", "prone-y-raise", "wall-angels"], shouldersForwardPct: ["face-pull", "band-pull-apart", "wall-angels", "prone-y-raise"], kneeGapRatio: ["goblet-squat", "banded-side-walk", "step-up", "copenhagen-plank"] };
export function mayHelp(scan, canUse) {
  const off = Object.entries(scan?.measures || {}).filter(([id, r]) => MEASURES[id] && band(id, r.value) !== "line").sort(([a, x], [b, y]) => POINTS[band(a, x.value)] - POINTS[band(b, y.value)]), out = []; const add = (id, n) => { const ex = HELP[id].filter((e) => canUse(e) && !out.some((o) => o.id === e))[n]; if (ex && out.length < 3) out.push({ id: ex, for: id }); };
  for (const [id] of off) add(id, 0); for (const [id] of off) add(id, 0); return out;
}
