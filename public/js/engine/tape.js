// The tape over time: every part someone measures, how it's moved, and left against right. No screens in here.
import { addDays } from "../dates.js";

export const PARTS = [
  { id: "waist", name: "Waist", keys: ["waist"] }, { id: "arms", name: "Arms", keys: ["armL", "armR"], lifts: "one-arm" }, { id: "thighs", name: "Thighs", keys: ["thighL", "thighR"], lifts: "one-leg" },
  { id: "chest", name: "Chest", keys: ["chest"] }, { id: "shoulders", name: "Shoulders", keys: ["shoulders"] }, { id: "hips", name: "Hips", keys: ["hips"] }, { id: "neck", name: "Neck", keys: ["neck"] },
];
export const LEVEL = { cm: 0.5, pct: 1.5 };            // a tape is only good to about half a centimetre, so anything under this reads as level or the same

// One number for each day it was measured, oldest first. Two sides are averaged, unless one of them is missing some days: then it follows the side with the most readings, so like is compared with like.
export function history(measurements, part) {
  const days = measurements.filter((m) => part.keys.some((k) => m.tapeCm?.[k])).sort((a, b) => (a.on < b.on ? -1 : 1)), count = (k) => days.filter((m) => m.tapeCm[k]).length, full = part.keys.every((k) => count(k) === days.length), one = [...part.keys].sort((a, b) => count(b) - count(a) || (a < b ? 1 : -1))[0];
  return days.filter((m) => full || m.tapeCm[one]).map((m) => ({ on: m.on, y: full ? part.keys.reduce((n, k) => n + m.tapeCm[k], 0) / part.keys.length : m.tapeCm[one] }));
}
// The newest reading of each side, when both were done on the same day.
export function sides(measurements, part) { if (part.keys.length < 2) return null; const [l, r] = part.keys, m = [...measurements].sort((a, b) => (a.on < b.on ? 1 : -1)).find((x) => x.tapeCm?.[l] && x.tapeCm?.[r]); return m ? { on: m.on, left: m.tapeCm[l], right: m.tapeCm[r], ...gap(m.tapeCm[l], m.tapeCm[r]) } : null; }
export function gap(left, right) { const cm = Math.abs(left - right), pct = (cm / Math.max(left, right)) * 100; return { cm, pct, behind: cm < LEVEL.cm || pct < LEVEL.pct ? null : left < right ? "left" : "right" }; }
// How far it's moved since the first reading, as long as that's three weeks back or more.
export function change(list) { const a = list[0], b = list.at(-1); return !a || a.on > addDays(b.on, -21) ? null : { from: a.on, by: b.y - a.y, same: Math.abs(b.y - a.y) < LEVEL.cm }; }
