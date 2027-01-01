// Turns a mobility session into a timeline that runs by itself, leaving out whatever a sore joint or a pregnancy rules out.
import { exercise } from "../data/exercises.js";
import { MOBILITY, mobility, MOVES } from "../data/mobility.js";
import { usable } from "../library.js";
export const GAP = 6, SWAP = 4, LEAD = 5;             // seconds to get into the next move, to change sides, and to get down to the floor at the start
// One move as the player needs it, or null when it doesn't suit them.
function moveFor(id, p) {
  const m = MOVES[id]; if (m) return m.flags.some((f) => (p.sore || []).includes(f)) || (m.floor && p.flags?.includes("pregnant")) ? null : { id, name: m.name, cues: m.cues, side: m.side, lit: m.lit };
  const ex = exercise(id); return ex && usable(ex, p) ? { id, name: ex.name, cues: ex.cues, side: ex.perSide, lit: ex.muscles.main, figure: true } : null;
}
const pick = (names, p) => names.split("|").map((id) => moveFor(id, p)).find(Boolean) || null;
const nameOf = (names) => { const id = names.split("|")[0]; return MOVES[id]?.name || exercise(id)?.name; };
// id: one of the fourteen, or a session made on the spot, like their own drills.
export function build(id, p) {
  const s = typeof id === "string" ? mobility(id) : id; if (!s) return null; const all = [...Array.from({ length: s.rounds || 1 }, (_, r) => (r ? s.moves.slice(1) : s.moves)).flat(), ...(s.finish ? [s.finish] : [])], moves = [], left = new Set();
  for (const [names, seconds, extra] of all) { const m = pick(names, p), last = moves.at(-1); if (!m) left.add(nameOf(names)); else if (last?.id === m.id) last.seconds += Math.round(seconds / 2); else moves.push({ ...m, seconds, ...(m.side && extra ? { extra: extra === "left" ? 1 : 2 } : {}) }); }        // two of the same in a row become one longer one
  const line = []; let t = LEAD; moves.forEach((m, i) => { if (i) t += GAP; (m.side ? [1, 2, ...(m.extra ? [m.extra] : [])] : [0]).forEach((side, n, all) => { if (n && all[n - 1] !== side) t += SWAP; line.push({ i, side, n, start: t, end: (t += m.seconds) }); }); });
  return { id: s.id, name: s.name, when: s.when, label: s.minutes, moves, line, left: [...left], total: t, minutes: Math.max(1, Math.round(t / 60)) };
}
// What's happening at a moment: a move, or the few seconds before one.
export function at(b, sec) {
  if (sec >= b.total) return { done: true }; const k = b.line.findIndex((x) => sec < x.end), x = b.line[k], ready = sec < x.start;
  return { done: false, k, i: x.i, move: b.moves[x.i], side: x.side, ready, left: (ready ? x.start : x.end) - sec, share: ready ? 1 : (x.end - sec) / (x.end - x.start), swap: ready && x.n > 0 };
}
// Skipping goes to the start of the next move, and back goes to the start of this one, or the one before if it's only just begun.
export const skipTo = (b, sec, by) => { const now = at(b, sec); if (now.done) return sec; const first = (i) => b.line.find((x) => x.i === i), here = first(now.i); if (by > 0) { const n = first(now.i + 1); return n ? n.start - 3 : b.total; } return sec - here.start > 4 || !now.i ? Math.max(0, here.start - 3) : first(now.i - 1).start - 3; };
// The warm-up that goes with a session's first big lift, and the one to offer on a rest day.
export const warmupFor = (ex) => MOBILITY.find((m) => m.before?.includes(ex?.pattern))?.id || "full";
const REST = MOBILITY.filter((m) => m.focus && m.id !== "long").map((m) => m.id);
export const restDayPick = (day) => REST[+day.slice(8) % REST.length];
