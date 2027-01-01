// The Bodybuilder track, for Elite lifters who are 18 or over: two weak points at a time, a year in phases, and posing. House lines, for the coach to check.
import { exercise } from "../data/exercises.js";
import { daysBetween } from "../dates.js";
import { isYoung } from "./numbers.js";
import { rulesFor } from "./goal.js";

export const canJoin = (p, level) => level === "Elite" && !isYoung(p) && !rulesFor(p).gentle && rulesFor(p).bodyRatings;
// ---- weak points
export const BLOCK_WEEKS = 6, LESS = 1, MOST = 5;                                // sets go up on every slot that trains a weak point, and down by one on the rest
const BEHIND = { squat: ["quads", "glutes"], hinge: ["hamstrings", "glutes"], push: ["chest", "triceps"], overhead: ["side_delts", "front_delts"], pull: ["lats", "upper_back"] };
export const CHOICES = ["chest", "side_delts", "rear_delts", "biceps", "triceps", "lats", "upper_back", "quads", "hamstrings", "glutes", "calves"];
// The two furthest behind their own strength lines.
export function weakest(patterns) { const out = []; for (const x of [...patterns].sort((a, b) => a.score - b.score)) for (const m of BEHIND[x.id]) if (CHOICES.includes(m) && !out.includes(m)) { out.push(m); break; } return out.slice(0, 2); }
// How many extra sets each slot gets: one if the programme already hits that muscle five times a week, two if not. The week lands between 16 and 22 for most.
export const extraFor = (g, focus) => (focus?.length ? Object.fromEntries(focus.map((m) => [m, g.sessions.flatMap((s) => s.slots).filter((x) => exercise(x.moves[0]).muscles.main[0] === m).length >= 5 ? 1 : 2])) : null);
export const focusSets = (sets, ex, extra) => (!extra ? sets : extra[ex.muscles.main[0]] ? Math.min(MOST, sets + extra[ex.muscles.main[0]]) : Math.max(2, sets - LESS));
export const blockOn = (plan, day) => (plan?.focus?.length && plan.focusOn && daysBetween(plan.focusOn, day) < BLOCK_WEEKS * 7 ? { focus: plan.focus, week: Math.floor(Math.max(0, daysBetween(plan.focusOn, day)) / 7) + 1 } : null);

// ---- the year: build, steady, lean, steady, and round again
export const PHASES = [{ mode: "surplus", name: "Build", least: 12, most: 16, say: "A little extra food and plenty of hard sets." }, { mode: "hold", name: "Steady", least: 2, most: 2, say: "Same weight for two weeks. Let it settle." }, { mode: "deficit", name: "Lean", least: 6, most: 10, say: "A small gap. Keep the weights up." }, { mode: "hold", name: "Steady", least: 2, most: 2, say: "Same weight for two weeks. Food comes back up." }];
export function phaseNow(plan, day) { const f = plan?.phase; if (!f) return null; const now = PHASES[f.n], week = Math.floor(Math.max(0, daysBetween(f.on, day)) / 7) + 1; return { ...now, n: f.n, week, done: week > now.least, next: PHASES[(f.n + 1) % PHASES.length], nextN: (f.n + 1) % PHASES.length }; }
// Muscle for height near the top of what natural lifters reach. Past here it's patience.
export const NEAR_TOP = { male: 24, female: 21 };
export const nearTop = (p, ffmi) => ffmi != null && ffmi >= (NEAR_TOP[p.sex] || 24);
