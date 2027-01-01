// Strength lines: how strong Intermediate, Advanced and Elite are for someone's size and age. House lines, for the coach to check.
import { SAFETY } from "../safety.js";
export const LEVELS = ["Beginner", "Intermediate", "Advanced", "Elite"];
export const PATTERNS = ["squat", "hinge", "push", "overhead", "pull"];

// Multiples of a reference bodyweight, for a clean one-rep max. Intermediate, Advanced, Elite.
export const LINES = {
  source: { kind: "content", ref: "House lines, set against drug-tested meet medians (van den Hoek and others, 2025)", checkedOn: "2027-01-01", reviewer: "physio or coach", checkedBy: "" },
  male: { ref: 80, squat: [1.0, 1.5, 2.0], hinge: [1.25, 1.85, 2.4], push: [0.75, 1.1, 1.5], overhead: [0.45, 0.7, 0.95], pull: [0.65, 0.95, 1.25], pullUps: [5, 12, 18], pushUps: [15, 30, 50] },
  female: { ref: 65, squat: [0.75, 1.15, 1.6], hinge: [0.95, 1.45, 2.0], push: [0.45, 0.7, 1.0], overhead: [0.3, 0.45, 0.65], pull: [0.45, 0.65, 0.9], pullUps: [1, 5, 10], pushUps: [5, 15, 30] },
};
// Strength grows with bodyweight to the power of two-thirds, and eases by 1% a year from 40.
const ease = (age) => age == null || age <= 40 ? 1 : Math.max(0.7, 1 - 0.01 * (age - 40));
const one = (sex, pattern, p) => { const L = LINES[sex]; return L[pattern].map((m) => m * L.ref * ((p.weight || L.ref) / L.ref) ** (2 / 3) * ease(p.age)); };
// Three weights in kilos. Someone who skipped the body question gets the middle of the two.
export function lines(pattern, p) {
  if (p.sex) return one(p.sex, pattern, p);
  const a = one("male", pattern, p), b = one("female", pattern, p); return a.map((x, i) => (x + b[i]) / 2);
}
export const repLines = (kind, p) => (p.sex ? LINES[p.sex][kind] : LINES.male[kind].map((x, i) => Math.round((x + LINES.female[kind][i]) / 2)));

// Epley. Only trusted for sets of ten reps or fewer. rir = reps that were left in hand.
export const oneRepMax = (kg, reps, rir = 0) => kg * (1 + (reps + rir) / 30);
export const loadFor = (max, reps, rir = 0) => max / (1 + (reps + rir) / 30);
export const levelAt = (kg, line) => line.filter((x) => kg >= x).length;              // 0 Beginner to 3 Elite

// Where someone starts, from what they told us. Lifts they typed in have to back up "3 years or more". The log takes over from there.
export function startLevel(experience, lifts, p) {
  if (!["1to3", "3plus"].includes(experience)) return "Beginner";
  const given = Object.entries({ squat: "squat", bench: "push", deadlift: "hinge" }).filter(([k]) => lifts?.[k]?.kg && lifts[k].reps <= 10);
  const strong = given.filter(([k, pattern]) => levelAt(oneRepMax(lifts[k].kg, lifts[k].reps), lines(pattern, p)) >= 2);
  return experience === "3plus" && !(p.age < SAFETY.adultAge.value) && strong.length >= 2 ? "Advanced" : "Intermediate";
}
