// The skill trees: which steps are passed, which one is next, and a short session to practise. Worked out from the log every time.
import { exercise } from "../data/exercises.js";
import { kitOf } from "../data/equipment.js";
import { TREES, tree } from "../data/skills.js";
import { hasKit, loadsJoint, STARS } from "../library.js";
import { restFor } from "./programmes.js";

export const DAYS = 2;                                                         // clean days at the standard before a step is passed
// What a step asks of this person. Someone who skipped the body question gets the middle of the two.
export const target = ({ standard: s }, p) => s.seconds ?? (s.repsFemale ? (p.sex === "female" ? s.repsFemale : p.sex === "male" ? s.reps : Math.round((s.reps + s.repsFemale) / 2)) : s.reps);
export function daysMet(step, sessions, p) {
  const n = target(step, p), good = (x) => x.exerciseId === step.exerciseId && x.kind !== "warmup" && x.clean === true && x.fullRange !== false && (step.standard.seconds ? x.seconds : x.reps) >= n;
  return [...new Set(sessions.filter((s) => s.sets.filter(good).length >= step.standard.sets).map((s) => s.on))].sort();
}
// Passing a step passes everything below it, so nobody has to go back and prove the easy ones.
export function treeState(t, sessions, p, plus = false) {
  const met = t.steps.map((s) => daysMet(s, sessions, p)), top = met.findLastIndex((d) => d.length >= DAYS), at = t.steps.findIndex((s, i) => i > top && (plus || s.tier === "free")), have = kitOf(p);
  const steps = t.steps.map((s, i) => { const ex = exercise(s.exerciseId), kit = hasKit(ex, have); return { ...s, ex, met: met[i], need: target(s, p), passed: i <= top, on: met[i][DAYS - 1] || null, kit, sore: loadsJoint(ex, p.sore || []), locked: !plus && s.tier === "plus", now: i === at, can: kit && (i <= top + 2 || s.stars <= STARS[p.level]) }; });
  return { ...t, steps, passed: top + 1, now: steps[at] || null };
}
export const allTrees = (sessions, p, plus) => TREES.map((t) => treeState(t, sessions, p, plus));
// The strength levels their skills speak for: 1 Intermediate, 2 Advanced, 3 Elite.
export function skillLevels(sessions, p) { const out = {}; for (const t of TREES) for (const s of treeState(t, sessions, p, true).steps) if (s.passed && s.pattern) out[s.pattern] = Math.max(out[s.pattern] || 0, s.stars - 2); return out; }

// One step as something to train: start at about half the standard and build up to it.
export function practise(step, p) {
  const ex = exercise(step.exerciseId), n = target(step, p), time = !!step.standard.seconds;
  return { id: ex.id, ex, type: ex.type, skill: true, sets: step.standard.sets, lo: time ? Math.max(5, Math.round(n / 10) * 5) : Math.max(1, Math.ceil(n / 2)), hi: n, minRir: 1, rest: restFor(ex, n, p.goal) };
}
// The step to train in a tree right now, if their kit and joints allow it. Otherwise the nearest one below that they can do.
export function stepFor(id, sessions, p, plus) { const t = treeState(tree(id), sessions, p, plus), from = t.now ? t.now.step - 1 : -1; for (let i = from; i >= 0; i--) { const s = t.steps[i]; if (s.kit && !s.sore) return s; } return null; }
// A short practice: the tree they picked, done fresh, then two that leave it alone.
const WITH = { push: ["legs", "core"], pull: ["legs", "core"], legs: ["push", "core"], core: ["pull", "mobility"], mobility: ["core", "legs"] };
export function skillDay(id, sessions, p, plus, aim, first) {
  const used = new Set(), items = []; for (const t of [id, ...WITH[id]]) { const s = t === id && first ? first : stepFor(t, sessions, p, plus); if (s && !used.has(s.exerciseId)) { used.add(s.exerciseId); const it = practise(s, p); items.push({ ...it, target: aim(it) }); } }
  return { key: id, name: `${tree(id).name} practice`, programmeId: "skills", items, minutes: Math.max(10, Math.round(items.reduce((n, it) => n + it.sets * (it.rest + 30), 180) / 60)) };
}
