// Scores the movement tests, and turns the lowest ones into two or three drills for the warm-up. No screens in here.
import { exercise } from "../data/exercises.js";
import { addDays } from "../dates.js";
import { testById, TESTS } from "../data/tests.js";
export const EVERY = 28, OLD = 60;                      // days between tests, and the age from which the balance lines are halved
// value: 0 to 3 for a picked answer, otherwise centimetres or seconds.
export function scoreOf(test, value, age) { if (test.ask === "pick") return value; const k = test.id === "balance" && age >= OLD ? 0.5 : 1; return test.lines.filter((l) => value >= l * k).length; }
// One record for the log. got: { value } or { left, right }.
export function record(id, got, { on, age }) {
  const t = testById(id), unit = { pick: "none", cm: "cm", s: "s" }[t.ask], base = { id: `${on}-${id}`, version: 1, source: { kind: "user" }, on, test: id, unit };
  return t.sides ? { ...base, left: got.left, right: got.right, score: Math.min(scoreOf(t, got.left, age), scoreOf(t, got.right, age)) } : { ...base, value: got.value, score: scoreOf(t, got.value, age) };
}
// The newest result for each test, with the one before it.
export function latest(list) { const out = {}; for (const r of [...list].sort((a, b) => (a.on < b.on ? -1 : 1))) out[r.test] = { ...r, was: out[r.test] && out[r.test].on !== r.on ? out[r.test].score : out[r.test]?.was ?? null }; return out; }
// The side that needs more, when the gap is a whole score, or over 2 cm at the ankle.
export function weaker(r, age) { const t = testById(r.test); if (!t.sides || r.left === r.right) return null; const gap = Math.abs(scoreOf(t, r.left, age) - scoreOf(t, r.right, age)) >= 1 || (t.ask === "cm" && Math.abs(r.left - r.right) > 2); return gap ? (r.left < r.right ? "left" : "right") : null; }
export const canTest = (t, p) => !t.flags.some((f) => (p.sore || []).includes(f));
export const dueOn = (now) => { const days = Object.values(now).map((r) => r.on).sort(); return days.length ? addDays(days.at(-1), EVERY) : null; };

// Up to three drills, for the lowest scores first. A weaker side gets an extra go.
export function drillsFor(now, p) {
  const need = TESTS.map((t) => now[t.id]).filter((r) => r && (r.score <= 1 || weaker(r, p.age))).sort((a, b) => a.score - b.score), out = [], seen = new Set();
  const add = (r, n) => { const id = testById(r.test).drills[n], side = weaker(r, p.age); if (id && !seen.has(id.split("|")[0]) && out.length < 3) { seen.add(id.split("|")[0]); out.push({ move: id, for: r.test, seconds: 40, ...(side ? { extra: side } : {}) }); } };
  for (const r of need) add(r, 0); for (const r of need) if (r.score <= 1) add(r, 1); return out;
}
// Lifts that need the range first. Anyone who already does one keeps it.
const WAIT = [["overhead_squat", 1, ["barbell-squat"], "Barbell squats wait until you're a bit deeper with your heels down. Goblet and box squats get you there."], ["wall_angel", 0, ["barbell-press", "pike-push-up", "raised-pike-push-up"], "The standing barbell press waits until your arms go up the wall freely. Dumbbells in the meantime."]];
export const waiting = (now, tried = new Set()) => WAIT.filter(([test, most, ids]) => now[test] && now[test].score <= most && !ids.some((id) => tried.has(id))).map(([test, , ids, why]) => ({ test, ids: ids.filter((id) => exercise(id)), why }));
// Their drills as a session the player can run. null when there's nothing to work on.
export const drillSession = (now, p) => { const d = drillsFor(now, p); return d.length ? { id: "drills", name: "Your drills", moves: d.map((x) => [x.move, x.seconds, x.extra]) } : null; };
