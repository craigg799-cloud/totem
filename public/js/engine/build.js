// The build rating: how someone's build sits against their own goal, from the tape, the movement tests and the log. It waits behind a switch in settings.js until the scanner has been tested.
// House lines, from section 3.5 of the blueprint, for the coach to check. It's only ever compared with the same person's last one.
import { numbers } from "./numbers.js";
import { rulesFor } from "./goal.js";
import { gap } from "./tape.js";
import { postureScore } from "./scan.js";
export const SOURCE = { kind: "content", ref: "TOTEM house lines", checkedOn: "2027-01-01", reviewer: "physio or coach", checkedBy: "" };

const MARKS = [50, 70, 85], clamp = (n) => Math.max(0, Math.min(100, n));
export const LINES = { symmetry: [5, 3, 1.5], proportion: [1.35, 1.45, 1.55], size: { male: [19.5, 21.5, 23.5], female: [16, 17.5, 19] }, waist: [0.55, 0.5, 0.46], strength: [100, 200, 300] };
// Straight lines between the marks, and on past both ends.
export function along(value, lines) { const down = lines[2] < lines[0], x = lines.map((l) => (down ? -l : l)), v = down ? -value : value, i = v < x[1] ? 0 : 1; return clamp(MARKS[i] + ((v - x[i]) * (MARKS[i + 1] - MARKS[i])) / (x[i + 1] - x[i])); }
export const WEIGHTS = {
  big: { size: 0.3, proportion: 0.3, symmetry: 0.2, posture: 0.2 }, golden: { size: 0.1, proportion: 0.4, symmetry: 0.3, posture: 0.2 }, lean: { proportion: 0.15, symmetry: 0.15, posture: 0.2, waist: 0.5 },
  strong: { symmetry: 0.2, posture: 0.4, strength: 0.4 }, health: { symmetry: 0.1, posture: 0.5, waist: 0.4 },
};
export const nameFor = (score) => (score >= 85 ? "Elite" : score >= 70 ? "Advanced" : score >= 50 ? "Intermediate" : "Beginner");
const NEEDS = { size: "your body-fat, from the tape", proportion: "your shoulders and waist", symmetry: "both arms and both thighs", posture: "the movement checks", waist: "your waist and height", strength: "a few sessions" };

// Each part out of 100, or null when something hasn't been measured. moves: the newest score for each movement test. scan: the newest scan, if there is one. strength: 0 to 300, from levels.js.
export function parts({ person: p, tape: t = {}, moves = {}, scan = null, strength = null }) {
  const n = p.weight && p.height ? numbers(p) : {}, tests = Object.values(moves).map((m) => m.score), two = [["armL", "armR"], ["thighL", "thighR"]].map(([l, r]) => (t[l] && t[r] ? gap(t[l], t[r]).pct : null));
  return {
    size: n.ffmi && p.sex ? along(n.ffmi, LINES.size[p.sex]) : null, proportion: t.shoulders && t.waist ? along(t.shoulders / t.waist, LINES.proportion) : null, symmetry: two.every((x) => x != null) ? along((two[0] + two[1]) / 2, LINES.symmetry) : null,
    posture: postureScore(scan, tests), waist: t.waist && p.height ? along(t.waist / p.height, LINES.waist) : null, strength: strength == null ? null : along(strength, LINES.strength),
  };
}
export const mixed = (scores, goal) => Math.round(Object.entries(WEIGHTS[goal] || WEIGHTS.health).reduce((n, [k, w]) => n + w * scores[k], 0));
// The whole thing, or null for anyone who shouldn't see one. missing: what to measure first. win: the part that would lift it most.
export function rating(o) {
  const r = rulesFor(o.person); if (!r.bodyRatings || r.hideNumbers) return null; const w = WEIGHTS[o.person.goal] || WEIGHTS.health, got = parts(o), missing = Object.keys(w).filter((k) => got[k] == null).map((k) => NEEDS[k]); if (missing.length) return { missing };
  const score = mixed(got, o.person.goal), list = Object.entries(w).map(([id, share]) => ({ id, share, score: Math.round(got[id]) })); return { score, name: nameFor(score), parts: list, win: [...list].sort((a, b) => b.share * (100 - b.score) - a.share * (100 - a.score))[0].id, missing };
}
