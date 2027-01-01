// Rest between sets. The plan has a time for every kind of lift, and a change made in the gym is remembered for that exercise.
import { readJSON, writeJSON } from "./keys.js";
const LEAST = 15, MOST = 600, HEAVY = 150;
export const restOf = (it, short = false) => { const own = (readJSON("rest") || {})[it.id]; return !own ? it.rest : short ? Math.min(own, it.rest) : own; };
// by: seconds more or less. Gives back the new rest.
export function keepRest(it, by) { const to = Math.max(LEAST, Math.min(MOST, it.rest + by)); writeJSON("rest", { ...readJSON("rest"), [it.id]: to }); return to; }
// run: how many heavy rests in a row were cut short. Said at two, and not again until a full rest has been taken.
export function skipped(run, { total, left }) { const cut = total >= HEAVY && left > total * 0.4; return { run: cut ? run + 1 : total >= HEAVY ? 0 : run, say: cut && run + 1 === 2 }; }
