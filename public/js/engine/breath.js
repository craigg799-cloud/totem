// Where a breathing session is at any moment. No screens in here.
import { BRACE, BREATHING } from "../data/breathing.js";
// What this person can do. holds is false for anyone who shouldn't hold their breath.
export const sessionsFor = (holds) => BREATHING.filter((b) => holds || !b.held || b.plain).map((b) => (holds || !b.held ? b : { ...b, steps: b.plain, held: false }));
export const sessionFor = (id, holds) => sessionsFor(holds).find((b) => b.id === id) || null;
export const braceFor = (holds) => ({ ...BRACE, steps: holds ? BRACE.steps : BRACE.plain });
export const cycle = (b) => b.steps.reduce((n, [, s]) => n + s, 0);
// Whole rounds, as near as they come to the minutes asked for.
export const roundsFor = (b, minutes = b.minutes?.[0]) => b.rounds || Math.max(1, Math.round((minutes * 60) / cycle(b)));
export function at(b, rounds, sec) {
  const each = cycle(b), total = each * rounds; if (sec >= total) return { done: true, left: 0, step: -1, round: rounds };
  const round = Math.floor(sec / each); let t = sec - round * each, step = 0; while (t >= b.steps[step][1]) t -= b.steps[step++][1];
  const [word, seconds, size] = b.steps[step]; return { done: false, round: round + 1, step, word, seconds, size, stepLeft: seconds - t, left: total - sec, n: round * b.steps.length + step };
}
