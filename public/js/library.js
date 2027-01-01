// Finding exercises: what someone can do with their kit, at their level, without loading a sore joint.
import { EXERCISES, exercise } from "./data/exercises.js";
import { kitOf } from "./data/equipment.js";
import { LEVELS } from "./engine/strength.js";

export const STARS = { Beginner: 2, Intermediate: 3, Advanced: 4, Elite: 5 };        // the hardest stars each level sees in a plan
export const starLevel = (stars) => LEVELS[Math.max(0, stars - 2)];                   // 1 and 2 stars are both Beginner
// A loaded backpack stands in for one dumbbell where the exercise says so.
export const hasKit = (ex, have) => ex.equipment.every((e) => have.has(e) || (e === "dumbbells" && ex.bag && have.has("backpack")));
export const loadsJoint = (ex, joints) => ex.flags.some((f) => joints.includes(f));
export function usable(ex, p, have = kitOf(p)) { return hasKit(ex, have) && ex.stars <= (STARS[p.level] || 2) && !loadsJoint(ex, p.sore || []) && !p.wait?.has(ex.id); }        // wait: lifts that need more range first (see engine/movement.js)

// Best stand-ins for an exercise, closest first: its own swaps, then the same kind of move, then the same main muscle.
export function swapsFor(id, p, have = kitOf(p)) {
  const ex = exercise(id); if (!ex) return [];
  const own = [...ex.swaps.home, ...ex.swaps.easier, ...ex.swaps.harder].map(exercise), kind = EXERCISES.filter((e) => e.pattern === ex.pattern && e.muscles.main.some((m) => ex.muscles.main.includes(m)));
  const same = EXERCISES.filter((e) => e.pattern !== "mobility" && e.muscles.main.includes(ex.muscles.main[0]));
  return [...new Set([...own, ...kind, ...same])].filter((e) => e && e.id !== id && usable(e, p, have));
}
export const canDo = (id, p) => { const ex = exercise(id); return ex && usable(ex, p) ? ex : swapsFor(id, p)[0] || null; };

// Best for a muscle first: trains it most, then the big lifts, then the rest. Stretches and warm-ups come last.
const rank = (e, m) => (e.muscles.main[0] === m ? 0 : e.muscles.main.includes(m) ? 2 : 6) + (["heavy", "compound"].includes(e.restClass) ? 0 : 1) + (e.pattern === "mobility" ? 9 : 0);
// The library screen's filters. Anything left out means "any".
export const find = ({ muscle, kit, stars, range, text } = {}) => EXERCISES.filter((e) => (!muscle || e.muscles.main.includes(muscle) || e.muscles.helpers.includes(muscle)) && (!kit || hasKit(e, kit)) && (!stars || e.stars <= stars) && (!range || e.range === range)
  && (!text || e.name.toLowerCase().includes(text.toLowerCase()))).sort((a, b) => (muscle ? rank(a, muscle) - rank(b, muscle) : 0) || a.stars - b.stars || a.name.localeCompare(b.name));
