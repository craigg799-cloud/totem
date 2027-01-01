// The five skill trees, 44 steps. Each step is a real exercise in the library, with a standard to meet.
// A step is passed when the standard is met clean on two separate days. Up to two stars is free, and the rest is Plus.
export const SOURCE = { kind: "content", ref: "TOTEM skill trees", checkedOn: "2027-01-01", reviewer: "physio or coach", checkedBy: "" };
// r(sets, reps, reps for women), t(sets, seconds). Push and pull use lower reps for women, in line with the strength lines. Everything else is the same for everyone.
const r = (sets, reps, repsFemale) => ({ sets, reps, ...(repsFemale ? { repsFemale } : {}) }), t = (sets, seconds) => ({ sets, seconds });
const P = {
  push: ["Push", "From hands on a worktop to a handstand push-up", [["counter-push-up", 1, r(3, 12, 8)], ["push-up", 1, r(3, 12, 8)], ["diamond-push-up", 2, r(3, 12, 8)], ["pike-push-up", 3, r(3, 8, 5)], ["raised-pike-push-up", 3, r(3, 8, 5)], ["wall-handstand", 3, t(3, 45)], ["wall-hspu-lowering", 4, r(3, 5, 3)], ["wall-hspu", 4, r(3, 5, 3)], ["deficit-hspu", 5, r(3, 3, 2)]]],
  pull: ["Pull", "From your first hang to a front lever", [["dead-hang", 1, t(3, 30)], ["inverted-row", 1, r(3, 12, 8)], ["pull-up-lowering", 2, r(3, 5, 3)], ["pull-up", 3, r(3, 5, 3)], ["pull-up", 3, r(3, 10, 5)], ["chest-to-bar", 4, r(3, 5, 3)], ["muscle-up", 4, r(3, 1)], ["tuck-front-lever", 4, t(3, 15)], ["one-leg-front-lever", 5, t(3, 10)], ["front-lever", 5, t(3, 5)]]],
  legs: ["Legs", "One leg at a time, then hamstrings of steel", [["bodyweight-squat", 1, r(3, 20)], ["split-squat", 1, r(3, 12)], ["box-pistol", 2, r(3, 8)], ["low-box-pistol", 3, r(3, 6)], ["pistol-squat", 4, r(3, 5)], ["shrimp-squat", 4, r(3, 5)], ["nordic-curl", 4, r(3, 5)], ["band-nordic", 4, r(3, 6)], ["full-nordic", 5, r(3, 5)]]],
  core: ["Core", "A trunk that stays put, whatever your legs do", [["hollow-tuck", 1, t(3, 20)], ["hollow-hold", 2, t(3, 30)], ["hanging-knee-raise", 2, r(3, 10)], ["tuck-l-sit", 3, t(3, 20)], ["one-leg-l-sit", 3, t(3, 15)], ["l-sit", 4, t(3, 20)], ["tuck-dragon-flag", 4, r(3, 5)], ["one-leg-dragon-flag", 5, r(3, 5)], ["dragon-flag", 5, r(3, 5)]]],
  mobility: ["Mobility", "Sit deep, reach high, open up", [["supported-deep-squat", 1, t(2, 30)], ["glute-bridge", 1, r(3, 15)], ["deep-squat", 2, t(1, 120)], ["deep-squat-overhead", 3, t(3, 30)], ["raised-bridge", 3, t(3, 20)], ["full-bridge", 4, t(3, 20)], ["long-bridge", 5, t(3, 30)]]],
};
// Which strength pattern a step speaks for. A three-star step counts as Intermediate there, four as Advanced, five as Elite.
const SAYS = { push: "overhead", pull: "pull", legs: "squat" }, HINGE = ["nordic-curl", "band-nordic", "full-nordic"];
export const TREES = Object.entries(P).map(([id, [name, about, steps]]) => ({ id, name, about, steps: steps.map(([exerciseId, stars, standard], i) => ({ id: `${id}-${i + 1}`, version: 1, source: SOURCE, tree: id, step: i + 1, exerciseId, stars, tier: stars <= 2 ? "free" : "plus", standard, ...(stars >= 3 && SAYS[id] ? { pattern: HINGE.includes(exerciseId) ? "hinge" : SAYS[id] } : {}) })) }));
export const tree = (id) => TREES.find((x) => x.id === id) || null;
