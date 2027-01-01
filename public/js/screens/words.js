// Small phrases more than one screen needs: weights, sets and reps, the way a person would say them.
import { weight } from "../units.js";
import { clock } from "../timer.js";

const range = (lo, hi) => (lo === hi ? `${hi}` : `${lo} to ${hi}`);
export const secs = (n) => (n >= 120 ? `${Math.round(n / 60)} min` : `${n} s`);
// "10 kg", "10 kg each hand", "bodyweight"
export function load(ex, kg, units) { if (kg == null || !ex.start) return ""; if (!kg) return ex.start.bodyweight ? "bodyweight" : ""; return `${ex.start.bodyweight ? "+" : ""}${weight(kg, units)}${ex.perHand ? " each hand" : ""}`; }
// "3 × 8", "3 × 8 to 12 each side", "3 × 30 to 45 s"
export function dose(it) { const t = it.type === "time", r = t ? (it.hi >= 120 ? `${Math.round(it.lo / 60)} to ${Math.round(it.hi / 60)} min` : `${range(it.lo, it.hi)} s`) : range(it.lo, it.hi); return `${it.sets > 1 || !t ? `${it.sets} × ` : ""}${r}${it.ex.perSide ? " each side" : ""}${it.back ? `, then ${it.back.sets} × ${range(it.back.lo, it.back.hi)} lighter` : ""}`; }
export function setLine(s, ex, units) { const n = s.seconds != null ? (s.seconds >= 120 ? clock(s.seconds) : `${s.seconds} s`) : `${s.reps} reps`; const w = s.kg ? `${weight(s.kg, units)} × ` : ""; return `${w}${w && s.seconds == null ? s.reps : n}`; }
export const FEEL = { load: { light: "Too light", spot: "Spot on", heavy: "Too heavy" }, other: { light: "Too easy", spot: "Spot on", heavy: "Too hard" } };
export const feelWord = (ex, f) => (ex.type === "load" ? FEEL.load : FEEL.other)[f];
export const join = (list) => (list.length < 2 ? list.join("") : `${list.slice(0, -1).join(", ")} and ${list.at(-1)}`);
