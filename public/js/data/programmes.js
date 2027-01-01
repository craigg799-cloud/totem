// The sixteen programmes, as shapes. A slot says what kind of lift, how many sets and how hard. Which exercise fills it depends on the person:
// the first one in the list they have the kit, level and joints for. So one programme works in a gym, a spare room or a park.
export const SOURCE = { kind: "content", ref: "TOTEM programmes", checkedOn: "2027-01-01", reviewer: "physio or coach", checkedBy: "" };
const list = (s) => s.split(" ");
export const MOVES = {
  squat: list("barbell-squat goblet-squat leg-press bodyweight-squat box-squat wall-sit"), squatEasy: list("goblet-squat leg-press bodyweight-squat box-squat wall-sit"), squat2: list("hack-squat leg-press atg-split-squat goblet-squat bodyweight-squat box-squat"),
  hinge: list("deadlift romanian-deadlift db-rdl single-leg-rdl glute-bridge"), rdl: list("romanian-deadlift db-rdl single-leg-rdl glute-bridge"), hingeEasy: list("db-rdl glute-bridge"), glutes: list("hip-thrust glute-bridge"),
  single: list("rfess split-squat step-up"), singleEasy: list("split-squat step-up"), lunge: list("walking-lunge split-squat step-up"),
  press: list("flat-barbell-bench db-bench push-up db-floor-press counter-push-up"), pressEasy: list("counter-push-up db-floor-press"), pressHome: list("db-floor-press push-up counter-push-up"), incline: list("incline-db-press decline-push-up db-bench push-up db-floor-press counter-push-up"),
  dip: list("weighted-dip diamond-push-up chair-dip counter-push-up"), overhead: list("barbell-press overhead-press pike-push-up decline-push-up counter-push-up db-floor-press"), overheadEasy: list("overhead-press decline-push-up counter-push-up db-floor-press"),
  pulldown: list("pull-up chin-up lat-pulldown inverted-row band-row one-arm-row"), pulldownEasy: list("lat-pulldown inverted-row band-row db-row one-arm-row"), row: list("barbell-row cable-row chest-supported-row db-row one-arm-row band-row"), row2: list("t-bar-row cable-row chest-supported-row one-arm-row inverted-row db-row"), rowEasy: list("one-arm-row db-row band-row"),
  rearDelts: list("face-pull rear-delt-flye band-pull-apart prone-y-raise wall-angels"), rearDelts2: list("rear-delt-flye prone-y-raise band-pull-apart wall-angels"), sideDelts: list("lateral-raise upright-row"), fly: list("cable-flye wide-push-up"), traps: list("barbell-shrug dumbbell-shrug"),
  curl: list("dumbbell-curl hammer-curl"), curl2: list("preacher-curl hammer-curl dumbbell-curl"), triceps: list("rope-pushdown overhead-extension diamond-push-up chair-dip"), triceps2: list("skull-crusher overhead-extension diamond-push-up chair-dip"),
  quads: list("leg-extension sissy-squat wall-sit"), hams: list("leg-curl nordic-curl single-leg-rdl glute-bridge"), calves: list("calf-raise single-leg-calf-raise"), calves2: list("seated-calf-raise single-leg-calf-raise calf-raise"),
  carry: list("farmers-carry suitcase-carry"), trunk: list("dead-bug plank"), trunk2: list("hanging-knee-raise hollow-hold plank dead-bug"), side: list("side-plank suitcase-carry dead-bug"), balance: list("step-up single-leg-rdl heel-walk"),
  bodyPush: list("push-up counter-push-up"), bodyPull: list("chin-up inverted-row band-row one-arm-row"), bodyPull2: list("inverted-row band-row db-row one-arm-row"), bodyLegs: list("atg-split-squat bodyweight-squat split-squat step-up box-squat"), bodyLegs2: list("cossack-squat step-up bodyweight-squat wall-sit"), hang: list("dead-hang shoulder-dislocate"), bodyOver: list("pike-push-up counter-push-up decline-push-up"), bodyHinge: list("single-leg-rdl glute-bridge"),
  walk: list("easy-walk"), spine: list("cat-cow"), hips: list("leg-swing"), shoulders: list("wall-angels shoulder-dislocate"), hamstretch: list("hamstring-stretch"), birdDog: list("bird-dog cat-cow"),
};

// s("squat", 3, 8, 12): three sets of 8 to 12. rir: reps to leave in hand. more: only when there's time. then: what it becomes after the first month.
// tree: the skill tree this slot follows. back: lighter sets after one top set, as a share of its weight. secs: a hold or a walk, in seconds.
const s = (move, sets, lo, hi = lo, o = {}) => ({ moves: MOVES[move], sets, lo, hi, minRir: o.rir ?? 2, ...(o.more ? { more: true } : {}), ...(o.back ? { back: o.back } : {}), ...(o.secs ? { secs: o.secs } : {}), ...(o.then ? { then: { moves: MOVES[o.then[0]], sets: o.then[1], lo: o.then[2], hi: o.then[3] } } : {}), ...(o.focus ? { focus: o.focus } : {}), ...(o.tree ? { tree: o.tree } : {}) });
const day = (key, name, ...slots) => ({ key, name, slots });
const top = (move, sets = 2, o = {}) => s(move, 1, 4, 6, { rir: 1, back: { sets, lo: 6, hi: 10, share: 0.88 }, ...o });
const more = { more: true };

const P = (id, name, style, stars, days, tier, weeks, goals, about, sessions, o = {}) => ({ id, version: 1, source: SOURCE, name, style, stars, days, tier, weeks, goals, about, sessions, ...o });
const ANY = ["big", "shape", "lean", "strong", "health"];
export const PROGRAMMES = [
  P("foundations", "Foundations", "linear", 1, [2, 3], "free", 12, ANY, "Your whole body, two or three times a week. A few good lifts, learned properly, with a bit more weight each time.", [
    day("a", "Foundations A", s("squatEasy", 3, 8, 8, { then: ["squat", 3, 5, 5] }), s("pressEasy", 3, 8, 12, { then: ["press", 3, 5, 8] }), s("rowEasy", 3, 8, 8, { then: ["row", 3, 6, 8] }), s("hingeEasy", 3, 8), s("carry", 3, 0, 0, { secs: [30, 45] }), s("trunk", 2, 8, 12, more), s("curl", 2, 10, 15, more)),
    day("b", "Foundations B", s("singleEasy", 3, 8), s("overheadEasy", 3, 8, 10, { then: ["overhead", 3, 5, 8] }), s("pulldownEasy", 3, 8, 10), s("glutes", 3, 10, 12, { then: ["rdl", 3, 5, 8] }), s("trunk", 3, 8, 12), s("sideDelts", 2, 12, 15, more), s("triceps", 2, 10, 15, more))], { stageAfter: 12 }),
  P("home-base", "Home Base", "double", 1, [2, 3, 4], "free", 12, ANY, "Dumbbells and floor space. Add reps first, then weight.", [
    day("a", "Home Base A", s("squatEasy", 3, 8, 12), s("pressHome", 3, 8, 12), s("rowEasy", 3, 8, 12), s("glutes", 3, 10, 15), s("curl", 2, 10, 15), s("trunk", 2, 8, 12, more)),
    day("b", "Home Base B", s("hingeEasy", 3, 8, 12), s("overheadEasy", 3, 8, 12), s("singleEasy", 3, 8, 12), s("pulldownEasy", 3, 8, 12), s("sideDelts", 2, 12, 15), s("side", 2, 8, 12, more))]),
  P("upper-lower", "Upper/Lower Starter", "double", 2, [4, 5, 6], "free", 12, ANY, "Four days: top half, bottom half, twice. Each muscle gets worked twice a week with time to recover.", [
    day("upper-a", "Upper A", s("press", 3, 6, 10), s("row", 3, 8, 12), s("overheadEasy", 3, 8, 12), s("pulldownEasy", 3, 8, 12), s("sideDelts", 2, 12, 15), s("curl", 2, 10, 15, more), s("triceps", 2, 10, 15, more)),
    day("lower-a", "Lower A", s("squat", 3, 6, 10), s("rdl", 3, 8, 12), s("single", 2, 8, 12), s("hams", 2, 10, 15), s("calves", 3, 10, 15), s("trunk", 2, 8, 12, more)),
    day("upper-b", "Upper B", s("incline", 3, 8, 12), s("pulldown", 3, 6, 10), s("row2", 3, 8, 12), s("press", 2, 8, 12), s("rearDelts", 2, 12, 15), s("triceps", 2, 10, 15, more), s("curl", 2, 10, 15, more)),
    day("lower-b", "Lower B", s("rdl", 3, 6, 10), s("squat2", 3, 8, 12), s("glutes", 3, 8, 12), s("quads", 2, 12, 15), s("calves2", 3, 10, 15), s("side", 2, 8, 12, more))]),
  P("shift-saver", "Shift Saver", "express", 1, [1, 2, 3, 4, 5, 6], "free", 12, ANY, "Twenty minutes, three moves, any kit. It counts exactly the same as a long one.", [
    day("a", "Shift Saver A", s("squatEasy", 3, 8, 12), s("pressHome", 3, 8, 12), s("rowEasy", 3, 8, 12)),
    day("b", "Shift Saver B", s("hingeEasy", 3, 8, 12), s("overheadEasy", 3, 8, 12), s("pulldownEasy", 3, 8, 12)),
    day("c", "Shift Saver C", s("singleEasy", 3, 8, 12), s("pressEasy", 3, 8, 15), s("trunk", 3, 8, 12))]),
  P("return-ramp", "Return Ramp", "double", 1, [2, 3, 4], "free", 2, ANY, "Two weeks of building back after time off. Light, easy and quick to come good.", [
    day("a", "Return Ramp A", s("squatEasy", 2, 8, 10, { rir: 4 }), s("pressHome", 2, 8, 10, { rir: 4 }), s("rowEasy", 2, 8, 10, { rir: 4 }), s("glutes", 2, 10, 12, { rir: 4 }), s("trunk", 2, 8, 10, { rir: 4 })),
    day("b", "Return Ramp B", s("hingeEasy", 2, 8, 10, { rir: 4 }), s("overheadEasy", 2, 8, 10, { rir: 4 }), s("pulldownEasy", 2, 8, 10, { rir: 4 }), s("singleEasy", 2, 8, 10, { rir: 4 }), s("side", 2, 8, 10, { rir: 4 }))]),
  P("gentle", "Gentle", "gentle", 1, [1, 2, 3, 4, 5, 6], "free", 12, ANY, "Walking and easy movement while you wait for a yes from your GP, midwife or care team.", [
    day("a", "Walk and loosen", s("walk", 1, 0, 0, { secs: [600, 1200], rir: 4 }), s("spine", 2, 8, 10, { rir: 4 }), s("shoulders", 2, 8, 10, { rir: 4 }), s("hips", 2, 8, 10, { rir: 4 })),
    day("b", "Walk and reach", s("walk", 1, 0, 0, { secs: [600, 1200], rir: 4 }), s("birdDog", 2, 6, 8, { rir: 4 }), s("shoulders", 2, 8, 10, { rir: 4 }), s("hamstretch", 2, 0, 0, { secs: [20, 30], rir: 4 }))]),
  P("bar-and-floor", "Bar and Floor", "skills", 1, [2, 3, 4, 5, 6], "free", 12, ANY, "Your own bodyweight, a bar if you have one, and a floor. Each move has a harder one waiting behind it.", [
    day("a", "Bar and Floor A", s("bodyPush", 3, 8, 15, { tree: "push" }), s("bodyPull", 3, 5, 10, { tree: "pull" }), s("bodyLegs", 3, 8, 15, { tree: "legs" }), s("trunk2", 3, 8, 12, { tree: "core" }), s("bodyHinge", 3, 8, 12)),
    day("b", "Bar and Floor B", s("hang", 3, 0, 0, { secs: [20, 40], tree: "mobility" }), s("bodyLegs2", 3, 8, 12), s("bodyOver", 3, 6, 12), s("bodyPull2", 3, 8, 12), s("side", 3, 8, 12))]),
  P("yorkshire", "Yorkshire Base", "linear", 3, [3], "plus", 12, ["strong", "big"], "A few big lifts, three days a week, five clean reps at a time. The base everything else stands on.", [
    day("a", "Base A", s("squat", 3, 5, 5, { rir: 1 }), s("press", 3, 5, 5, { rir: 1 }), s("row", 3, 5, 5, { rir: 1 }), s("calves", 2, 10, 15), s("trunk2", 2, 8, 12, more)),
    day("b", "Base B", s("squat", 3, 5, 5, { rir: 2 }), s("overhead", 3, 5, 5, { rir: 1 }), s("hinge", 2, 5, 5, { rir: 2 }), s("pulldown", 3, 5, 8), s("curl", 2, 8, 12, more))]),
  P("classic", "Classic Full Body", "double", 3, [2, 3], "plus", 12, ["shape", "big", "health"], "The whole body each time, strict form, and a day's rest after.", [
    day("a", "Classic A", s("squat", 3, 8, 12), s("press", 3, 8, 12), s("row", 3, 8, 12), s("overhead", 2, 8, 12), s("hams", 2, 8, 12), s("curl", 2, 8, 12), s("calves", 2, 12, 15, more), s("trunk2", 2, 8, 12, more)),
    day("b", "Classic B", s("hinge", 2, 6, 8), s("incline", 3, 8, 12), s("pulldown", 3, 8, 12), s("lunge", 3, 8, 12), s("sideDelts", 2, 12, 15), s("triceps", 2, 8, 12), s("rearDelts", 2, 12, 15, more), s("side", 2, 8, 12, more))]),
  P("push-pull-legs", "Push/Pull/Legs", "double", 3, [3, 6], "plus", 12, ["big", "shape", "strong"], "Pressing, pulling, legs. Run it once a week or twice.", [
    day("push", "Push", s("press", 4, 6, 10), s("incline", 3, 8, 12), s("overhead", 3, 8, 12), s("sideDelts", 3, 12, 15, { rir: 1 }), s("triceps", 3, 10, 15, { rir: 1 })),
    day("pull", "Pull", s("pulldown", 4, 6, 10), s("row", 4, 8, 12), s("rearDelts", 3, 12, 15, { rir: 1 }), s("curl", 3, 8, 12, { rir: 1 }), s("traps", 2, 10, 15, more)),
    day("legs", "Legs", s("squat", 4, 6, 10), s("rdl", 3, 8, 12), s("squat2", 3, 10, 15), s("hams", 3, 10, 15, { rir: 1 }), s("calves", 4, 10, 15, { rir: 1 }), s("trunk2", 2, 8, 12, more))]),
  P("top-set", "Top Set Builder", "top_set", 3, [4], "plus", 12, ["strong", "big"], "One hard, clean top set, then lighter sets that do the growing.", [
    day("upper-a", "Upper A", top("press"), top("row"), s("incline", 2, 8, 12), s("sideDelts", 3, 12, 15, { rir: 1 }), s("triceps", 2, 10, 15, { rir: 1 })),
    day("lower-a", "Lower A", top("squat"), s("rdl", 3, 8, 12), s("single", 2, 8, 12), s("calves", 3, 10, 15, { rir: 1 }), s("trunk2", 2, 8, 12, more)),
    day("upper-b", "Upper B", top("overhead"), top("pulldown"), s("press", 2, 8, 12), s("rearDelts", 3, 12, 15, { rir: 1 }), s("curl", 3, 8, 12, { rir: 1 })),
    day("lower-b", "Lower B", top("hinge", 1, { rir: 2 }), s("squat2", 3, 8, 12), s("glutes", 2, 8, 12), s("hams", 2, 10, 15, { rir: 1 }), s("calves2", 3, 10, 15, { rir: 1 }))]),
  P("undulating", "Undulating Strength", "undulating", 4, [3, 4], "plus", 12, ["strong", "big", "shape"], "A heavy day, a medium day and a light day. Each keeps its own weights.", [
    day("heavy", "Heavy day", s("squat", 4, 4, 6, { rir: 2 }), s("press", 4, 4, 6, { rir: 2 }), s("row", 4, 4, 6, { rir: 2 }), s("trunk2", 2, 8, 12, more)),
    day("medium", "Medium day", s("hinge", 3, 5, 8), s("overhead", 3, 8, 10), s("pulldown", 3, 8, 10), s("lunge", 3, 8, 10), s("rearDelts", 2, 12, 15)),
    day("light", "Light day", s("squat2", 3, 12, 15), s("incline", 3, 12, 15), s("row2", 3, 12, 15), s("sideDelts", 3, 12, 15, { rir: 1 }), s("curl", 2, 12, 15, { rir: 1 }), s("triceps", 2, 12, 15, { rir: 1 }), s("calves", 3, 12, 15, more))]),
  P("volume", "Volume Block", "volume", 4, [4, 5], "plus", 5, ["big", "shape"], "Starts modest and adds a set a week, then an easy week lets it land.", [
    day("upper-a", "Upper A", s("press", 3, 6, 10, { rir: 3 }), s("row", 3, 8, 12, { rir: 3 }), s("incline", 3, 8, 12, { rir: 3 }), s("pulldown", 3, 8, 12, { rir: 3 }), s("sideDelts", 3, 12, 15), s("curl", 2, 10, 15), s("triceps", 2, 10, 15)),
    day("lower-a", "Lower A", s("squat", 3, 6, 10, { rir: 3 }), s("rdl", 3, 8, 12, { rir: 3 }), s("quads", 3, 12, 15), s("hams", 3, 10, 15), s("calves", 4, 10, 15)),
    day("upper-b", "Upper B", s("overhead", 3, 6, 10, { rir: 3 }), s("pulldown", 3, 6, 10, { rir: 3 }), s("dip", 3, 8, 12, { rir: 3 }), s("row2", 3, 8, 12, { rir: 3 }), s("rearDelts", 3, 12, 15), s("curl2", 3, 10, 15), s("triceps2", 3, 10, 15)),
    day("lower-b", "Lower B", s("hinge", 3, 5, 8, { rir: 3 }), s("squat2", 4, 8, 12, { rir: 3 }), s("glutes", 3, 8, 12), s("hams", 3, 10, 15), s("calves2", 4, 12, 15), s("trunk2", 3, 8, 12))], { climb: true }),
  P("power", "Power Block", "top_set", 4, [4], "plus", 6, ["strong"], "Triples and fives, stopped a rep or two short. Back-off sets carry the size.", [
    day("squat", "Squat day", s("squat", 3, 3, 3, { rir: 2, back: { sets: 2, lo: 6, hi: 8, share: 0.85 } }), s("single", 3, 6, 10), s("hams", 3, 8, 12), s("trunk2", 3, 8, 12)),
    day("bench", "Bench day", s("press", 3, 3, 3, { rir: 2, back: { sets: 2, lo: 6, hi: 8, share: 0.85 } }), s("row", 4, 6, 10), s("incline", 3, 8, 12), s("triceps2", 3, 8, 12, { rir: 1 })),
    day("deadlift", "Deadlift day", s("hinge", 3, 3, 3, { rir: 2, back: { sets: 1, lo: 6, hi: 8, share: 0.8 } }), s("squat2", 3, 6, 10), s("glutes", 3, 8, 12), s("calves", 3, 10, 15, { rir: 1 })),
    day("press", "Press day", s("overhead", 3, 5, 5, { rir: 2, back: { sets: 2, lo: 8, hi: 10, share: 0.85 } }), s("pulldown", 4, 5, 8), s("dip", 3, 6, 10), s("rearDelts", 3, 12, 15, { rir: 1 }), s("curl", 3, 8, 12, { rir: 1 }))]),
  P("proportion", "Proportion Block", "volume", 3, [4, 5, 6], "plus", 6, ["shape"], "Build what makes a waist look small: side delts, upper back and lats. Every rep controlled.", [
    day("width", "Width", s("pulldown", 4, 6, 10), s("sideDelts", 4, 12, 15, { rir: 1 }), s("row2", 3, 8, 12), s("incline", 3, 8, 12), s("rearDelts", 3, 12, 15, { rir: 1 })),
    day("legs", "Legs", s("squat", 4, 6, 10), s("rdl", 3, 8, 12), s("quads", 3, 12, 15, { rir: 1 }), s("hams", 3, 10, 15, { rir: 1 }), s("calves", 4, 10, 15, { rir: 1 })),
    day("shoulders", "Shoulders and arms", s("overhead", 3, 6, 10), s("sideDelts", 4, 12, 15, { rir: 1 }), s("rearDelts2", 3, 12, 15, { rir: 1 }), s("curl", 3, 8, 12, { rir: 1 }), s("triceps", 3, 10, 15, { rir: 1 })),
    day("back", "Chest and back", s("press", 3, 6, 10), s("row", 4, 8, 12), s("fly", 3, 12, 15, { rir: 1 }), s("pulldownEasy", 3, 10, 15), s("trunk2", 3, 8, 12)),
    day("legs-b", "Glutes and hams", s("glutes", 3, 8, 12), s("lunge", 3, 8, 12), s("hams", 3, 10, 15, { rir: 1 }), s("calves2", 4, 12, 15, { rir: 1 }), s("side", 3, 8, 12))]),
  P("high-volume", "High-Volume Split", "volume", 4, [5, 6], "plus", 5, ["big", "shape"], "Each muscle twice a week with plenty of sets, pairing opposites like chest and back. One full rest day, and an easy week every fifth.", [
    day("chest-back", "Chest and back", s("press", 4, 6, 10), s("pulldown", 4, 6, 10), s("incline", 3, 8, 12), s("row", 3, 8, 12), s("fly", 2, 12, 15, { rir: 1 }), s("row2", 2, 10, 15, more)),
    day("shoulders-arms", "Shoulders and arms", s("overhead", 4, 6, 10), s("sideDelts", 4, 12, 15, { rir: 1 }), s("curl", 3, 8, 12, { rir: 1 }), s("triceps2", 3, 8, 12, { rir: 1 }), s("rearDelts", 3, 12, 15, { rir: 1 }), s("curl2", 2, 10, 15, more)),
    day("legs", "Legs", s("squat", 4, 6, 10), s("rdl", 3, 8, 12), s("squat2", 3, 10, 15), s("hams", 3, 10, 15, { rir: 1 }), s("calves", 4, 10, 15, { rir: 1 }), s("trunk2", 3, 8, 12, more)),
    day("chest-back-b", "Chest and back, lighter", s("incline", 4, 8, 12), s("row2", 4, 8, 12), s("dip", 3, 8, 12), s("pulldownEasy", 3, 10, 15), s("rearDelts2", 2, 12, 15, { rir: 1 })),
    day("arms-shoulders-b", "Arms and shoulders, lighter", s("sideDelts", 4, 12, 15, { rir: 1 }), s("overheadEasy", 3, 8, 12), s("curl2", 3, 10, 15, { rir: 1 }), s("triceps", 3, 10, 15, { rir: 1 }), s("traps", 2, 10, 15, more)),
    day("legs-b", "Legs, lighter", s("hinge", 2, 5, 8), s("squat2", 3, 10, 15), s("single", 3, 8, 12), s("quads", 2, 12, 15, { rir: 1 }), s("calves2", 4, 12, 15, { rir: 1 }), s("side", 2, 8, 12, more))]),
];
const byId = new Map(PROGRAMMES.map((p) => [p.id, p]));
export const programme = (id) => byId.get(id) || null;
