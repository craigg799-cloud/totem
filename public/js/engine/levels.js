// Levels and the Totem: how strong someone has shown they are, from clean sets only. Nothing here is saved. It's worked out from the log every time.
// House lines, for the coach to check. The strength lines themselves are in strength.js.
import { exercise } from "../data/exercises.js";
import { isCompound } from "./programmes.js";
import { LEVELS, lines, oneRepMax, PATTERNS, repLines } from "./strength.js";

export const TWICE = 2, THREE = 3, NAMES = { squat: "Squat", hinge: "Deadlift", push: "Press", overhead: "Overhead", pull: "Pull" };      // two sessions for a pattern, three patterns for a level
const CHINS = ["pull-up", "chin-up", "neutral-grip-pull-up", "wide-grip-pull-up"], PUSHES = ["push-up", "wide-push-up", "diamond-push-up", "decline-push-up"], FROM = 0.35;      // the climb to the first line starts at about a third of it
// 0 to 100 on the way to Intermediate, 100 to 200 on the way to Advanced, 200 to 300 on the way to Elite.
export function rate(v, [a, b, c]) { const x = v < a ? (100 * (v / a - FROM)) / (1 - FROM) : v < b ? 100 + (100 * (v - a)) / (b - a) : 200 + (100 * (v - b)) / (c - b); return Math.max(0, Math.min(300, x)); }

// What one session shows, pattern by pattern. Only clean, full reps, and weights only at ten reps or fewer.
function shown(session, p) {
  const out = {}, best = (k, v) => { out[k] = Math.max(out[k] ?? 0, v); };
  for (const s of session.sets) {
    const ex = exercise(s.exerciseId); if (!ex || s.kind === "warmup" || s.clean !== true || s.fullRange === false || !(s.reps > 0)) continue;
    if (CHINS.includes(ex.id)) { const kg = s.kg || 0, reps = kg && p.weight ? 30 * (((p.weight + kg) / p.weight) * (1 + s.reps / 30) - 1) : s.reps; best("pull", rate(reps, repLines("pullUps", p))); }
    else if (PUSHES.includes(ex.id)) best("push", rate(s.reps, repLines("pushUps", p)));
    else if (ex.type === "load" && ex.start && !ex.start.bodyweight && ex.start.rel >= 0.15 && isCompound(ex) && s.kg > 0 && s.reps <= 10) best(ex.start.line, rate((oneRepMax(s.kg, s.reps) / ex.start.rel) * (ex.start.rel === 1 ? 1 : 0.9), lines(ex.start.line, p)));       // a close cousin of the main lift counts for a little less
  }
  return out;
}

// weightOn gives their weight on a day, so a line someone has crossed stays crossed if their weight changes later. skills: levels shown by skill steps, 0 to 3.
export function standing(sessions, p, { weightOn = () => p.weight, skills = {} } = {}) {
  const all = Object.fromEntries(PATTERNS.map((k) => [k, {}])); for (const s of sessions) for (const [k, v] of Object.entries(shown(s, { ...p, weight: weightOn(s.on) || p.weight }))) all[k][s.on] = Math.max(all[k][s.on] ?? 0, v);
  const patterns = PATTERNS.map((id) => { const days = Object.values(all[id]).sort((a, b) => b - a), score = Math.max(days[TWICE - 1] ?? 0, (skills[id] || 0) * 100), L = Math.min(3, Math.floor(score / 100 + 1e-9)); return { id, name: NAMES[id], score, level: L, once: days[0] ?? 0, line: L < 3 ? lines(id, p)[L] : null }; });
  const third = [...patterns].sort((a, b) => b.score - a.score)[THREE - 1].score, level = Math.min(3, Math.floor(third / 100 + 1e-9)), all3 = patterns.filter((x) => x.level === 3).length;
  return { patterns, score: level < 3 ? third : 300 + 34 * (all3 - THREE),                   // past Elite, the last two blocks are the fourth and fifth patterns
    level: LEVELS[level], index: level, at: patterns.filter((x) => x.level > level).length };
}
// The plan goes by what they told us at the start until the log shows more.
export const higher = (a, b) => (LEVELS.indexOf(a) >= LEVELS.indexOf(b) ? a : b);

// ---- the Totem: twelve blocks. Strength says how high it can go, and weeks kept carve it. Nothing ever comes off.
export const BLOCKS = ["Oak", "Stone", "Bronze", "Gold"].flatMap((kind, k) => [1, 2, 3].map((n) => ({ kind, n, name: `${kind} ${n}`, score: k * 100 + [0, 33, 67][n - 1], weeks: [0, 2, 4, 6, 10, 14, 20, 26, 32, 40, 48, 56][k * 3 + n - 1] })));
export function totem(score, kept, any) {
  let n = any ? 1 : 0; while (n < BLOCKS.length && n > 0 && score >= BLOCKS[n].score && kept >= BLOCKS[n].weeks) n++;
  const next = BLOCKS[n] || null, from = BLOCKS[n - 1]; return { n, now: from || null, next, needs: next ? { strength: score >= next.score, weeks: Math.max(0, next.weeks - kept) } : null, share: !next ? 1 : !from ? 0 : Math.min((score - from.score) / (next.score - from.score), next.weeks === from.weeks ? 1 : (kept - from.weeks) / (next.weeks - from.weeks), 1) };
}

// ---- firsts worth remembering, each with the day it happened
export function milestones(sessions, p, { weightOn = () => p.weight, weeks = [], body = true, step = null } = {}) {
  const out = [], once = (id, name, on) => { if (on) out.push({ id, name, on }); }, first = (f) => sessions.find((s) => s.sets.some((x) => x.clean === true && f(x, s)))?.on;
  once("one", "First session", sessions[0]?.on); for (const n of [10, 25, 50, 100, 250, 500]) once(`n${n}`, `${n} sessions`, sessions[n - 1]?.on);
  once("pushup", "First full push-up", first((x) => x.exerciseId === "push-up" && x.reps >= 1)); once("pullup", "First pull-up", first((x) => CHINS.includes(x.exerciseId) && x.reps >= 1)); if (step) once("step", "First skill step", step); once("easy", "First easy week", sessions.find((s) => s.deload)?.on);
  if (body) { once("squat1", "Squat your bodyweight", first((x, s) => x.exerciseId === "barbell-squat" && weightOn(s.on) && x.kg >= weightOn(s.on))); once("dead15", "Deadlift one and a half times your bodyweight", first((x, s) => x.exerciseId === "deadlift" && weightOn(s.on) && x.kg >= 1.5 * weightOn(s.on))); }
  let run = 0; for (const w of weeks) { if (w.state === "kept") run++; else if (w.state === "thin") run = 0; if (w.state === "kept" && [4, 12, 26, 52].includes(run)) once(`run${run}`, `${run} weeks kept in a row`, w.monday); }
  const seen = new Set(); return out.filter((m) => !seen.has(m.id) && seen.add(m.id)).sort((a, b) => (a.on < b.on ? -1 : a.on > b.on ? 1 : 0));
}
