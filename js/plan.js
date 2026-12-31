// TOTEM training plan data: exercise metadata, extra (no-loop) exercises, sessions, quotes.
// type: "load" = kg (per hand for dumbbells), "reps" = bodyweight reps, "time" = seconds.
// seed = calibration-week starting point. Height and weight live on the device in totem.me.

export const META = {
  "weighted-dip":        { group: "push",   type: "load", step: 2.5, seed: 0,  plus: true, rest: 120 },
  "pull-up":             { group: "pull",   type: "load", step: 2.5, seed: 0,  plus: true, rest: 120 },
  "chin-up":             { group: "pull",   type: "reps", seed: 6,  rest: 120 },
  "incline-db-press":    { group: "push",   type: "load", step: 2,   seed: 16, perHand: true, rest: 120 },
  "barbell-squat":       { group: "quads",  type: "load", step: 2.5, seed: 60, rest: 150 },
  "rfess":               { group: "quads",  type: "load", step: 2,   seed: 10, perHand: true, rest: 90 },
  "single-leg-rdl":      { group: "hinge",  type: "load", step: 2,   seed: 12, rest: 90 },
  "goblet-squat":        { group: "quads",  type: "load", step: 2,   seed: 18, rest: 90 },
  "walking-lunge":       { group: "quads",  type: "load", step: 2,   seed: 10, perHand: true, rest: 90 },
  "romanian-deadlift":   { group: "hinge",  type: "load", step: 2.5, seed: 60, rest: 120 },
  "dumbbell-curl":       { group: "arms",   type: "load", step: 1,   seed: 10, perHand: true, rest: 60 },
  "hammer-curl":         { group: "arms",   type: "load", step: 1,   seed: 12, perHand: true, rest: 60 },
  "overhead-press":      { group: "shoulders", type: "load", step: 2, seed: 14, perHand: true, rest: 90 },
  "lateral-raise":       { group: "shoulders", type: "load", step: 1, seed: 6,  perHand: true, rest: 60 },
  "overhead-extension":  { group: "arms",   type: "load", step: 2,   seed: 14, rest: 60 },
  "calf-raise":          { group: "calves", type: "load", step: 2,   seed: 14, rest: 60 },
  "one-arm-row":         { group: "pull",   type: "load", step: 2,   seed: 20, rest: 90 },
  "barbell-row":         { group: "pull",   type: "load", step: 2.5, seed: 45, rest: 120 },
  "lat-pulldown":        { group: "pull",   type: "load", step: 2.5, seed: 45, rest: 90 },
  "face-pull":           { group: "shoulders", type: "load", step: 2.5, seed: 15, rest: 60 },
  "hanging-knee-raise":  { group: "core",   type: "reps", seed: 10, rest: 60 },
  "dead-bug":            { group: "core",   type: "reps", seed: 8,  rest: 45 },
  "bird-dog":            { group: "core",   type: "reps", seed: 8,  rest: 45 },
  "glute-bridge":        { group: "hinge",  type: "reps", seed: 12, rest: 45 },
  "side-plank":          { group: "core",   type: "time", seed: 30, rest: 45 },
  "plank":               { group: "core",   type: "time", seed: 40, rest: 45 },
  "hollow-hold":         { group: "core",   type: "time", seed: 20, rest: 45 },
  "wall-angels":         { group: "posture", type: "reps", seed: 10, rest: 45 },
  "banded-side-walk":    { group: "hinge",  type: "reps", seed: 12, rest: 45 },
  "push-up":             { group: "push",   type: "reps", seed: 12, rest: 60 },
  "bodyweight-squat":    { group: "quads",  type: "reps", seed: 15, rest: 60 },
  "sissy-squat": { group: "quads", type: "reps", seed: 8, rest: 75 },
  "leg-swing": { group: "mobility", type: "reps", seed: 10, rest: 20 },
  "band-pull-apart": { group: "posture", type: "reps", seed: 15, rest: 30 },
  "shoulder-dislocate": { group: "posture", type: "reps", seed: 10, rest: 30 },
  "cat-cow": { group: "mobility", type: "reps", seed: 8, rest: 20 },
  "couch-stretch": { group: "mobility", type: "time", seed: 60, rest: 20 },
  "hamstring-stretch": { group: "mobility", type: "time", seed: 30, rest: 15 },
  "pec-doorway-stretch": { group: "mobility", type: "time", seed: 30, rest: 15 },
  "wide-grip-pull-up": { group: "pull", type: "reps", seed: 4, rest: 120 },
  "neutral-grip-pull-up": { group: "pull", type: "reps", seed: 5, rest: 120 },
  "wide-push-up": { group: "push", type: "reps", seed: 10, rest: 60 },
  "diamond-push-up": { group: "push", type: "reps", seed: 8, rest: 75 },
  "decline-push-up": { group: "push", type: "reps", seed: 8, rest: 75 },
  "pike-push-up": { group: "push", type: "reps", seed: 8, rest: 75 },
  // moves shown by the 3D body only (no GIF): traps first, then the muscles that had none or only one
  "barbell-shrug": { group: "pull", type: "load", step: 2.5, seed: 50, rest: 75 },
  "dumbbell-shrug": { group: "pull", type: "load", step: 2, seed: 20, perHand: true, rest: 60 },
  "farmers-carry": { group: "pull", type: "time", seed: 30, rest: 90 },
  "rack-pull": { group: "hinge", type: "load", step: 2.5, seed: 70, rest: 150 },
  "upright-row": { group: "shoulders", type: "load", step: 2.5, seed: 20, rest: 60 },
  "prone-y-raise": { group: "posture", type: "load", step: 1, seed: 3, perHand: true, rest: 45 },
  "suitcase-carry": { group: "core", type: "time", seed: 30, rest: 45 },
  "cossack-squat": { group: "quads", type: "reps", seed: 6, rest: 60 },
  "copenhagen-plank": { group: "core", type: "time", seed: 15, rest: 60 },
  "single-leg-calf-raise": { group: "calves", type: "reps", seed: 10, rest: 60 },
  "heel-walk": { group: "calves", type: "time", seed: 30, rest: 45 },
};

// Exercises without their own loop yet. "ref" points at the closest existing loop.
export const EXTRAS = [
  { id: "leg-press", name: "Deep leg press", equipment: "Leg press machine", section: "compound", area: "legs", muscles: { main: ["quads", "glutes"], helpers: ["adductors", "hamstrings"] }, ref: "barbell-squat",
    group: "quads", type: "load", step: 5, seed: 80, rest: 120,
    cues: ["Feet mid-platform, lower back flat on the pad.", "Lower as deep as the lower back stays down.", "Press without locking the knees hard. No bouncing."],
    feel: "Quads and glutes, with the lower back staying quiet." },
  { id: "leg-curl", name: "Leg curl", equipment: "Leg curl machine", section: "isolation", area: "legs", muscles: { main: ["hamstrings"], helpers: ["calves"] }, ref: null,
    group: "hinge", type: "load", step: 2.5, seed: 30, rest: 75,
    cues: ["Pad just above the heels, hips pinned down.", "Curl all the way, squeeze for a beat.", "Lower slowly, about 3 seconds."],
    feel: "Hamstrings, especially on the slow way down." },
  { id: "leg-extension", name: "Leg extension", equipment: "Leg extension machine", section: "isolation", area: "legs", muscles: { main: ["quads"], helpers: [] }, ref: null,
    group: "quads", type: "load", step: 2.5, seed: 35, rest: 75,
    cues: ["Knee lined up with the machine pivot.", "Extend fully, hold 1 second at the top.", "Lower under control to a full bend."],
    feel: "All of the quads, burning at the top." },
  { id: "atg-split-squat", name: "ATG split squat", equipment: "None, add dumbbells later", section: "compound", area: "legs", muscles: { main: ["quads", "glutes"], helpers: ["hip_flexors", "adductors", "calves", "shins"] }, ref: "rfess",
    group: "quads", type: "reps", seed: 8, rest: 75,
    cues: ["Long stride, front foot flat the whole time.", "Drive the front knee far over the toes, back knee to the floor.", "Stand tall, keep the front heel down."],
    feel: "Deep stretch at the front of the back hip and a hard working front quad." },
  { id: "tibialis-raise", name: "Tibialis raise", equipment: "Wall", section: "isolation", area: "calves", muscles: { main: ["shins"], helpers: [] }, ref: null,
    group: "calves", type: "reps", seed: 15, rest: 45,
    cues: ["Back against a wall, heels about a foot out.", "Pull the toes up as high as they go.", "Lower slowly without the toes touching down."],
    feel: "Front of the shins burning. That's the knee armour." },
  { id: "backwards-walk", name: "Backwards walking", equipment: "Any floor or a sled", section: "warmup", area: "legs", muscles: { main: ["quads"], helpers: ["calves"] }, ref: null,
    group: "quads", type: "time", seed: 120, rest: 45,
    cues: ["Stay on the balls of the feet, small steps.", "Keep the knees slightly bent and driving.", "Look where you're going. Steady pace."],
    feel: "Warm, pumped quads and happy knees." },
  { id: "nordic-curl", name: "Nordic curl (lowering)", equipment: "Something to hook the heels under", section: "isolation", area: "legs", muscles: { main: ["hamstrings"], helpers: ["glutes", "calves"] }, ref: null,
    group: "hinge", type: "reps", seed: 3, rest: 90,
    cues: ["Kneel, heels anchored, hips straight.", "Lower forward as slowly as you can.", "Catch with the hands and push back up."],
    feel: "Hamstrings working hard as they lengthen." },
  { id: "jefferson-curl", name: "Jefferson curl", equipment: "Very light dumbbell or none", section: "stretch", area: "back", muscles: { main: ["lower_back", "hamstrings"], helpers: ["upper_back", "glutes"] }, ref: "romanian-deadlift",
    group: "hinge", type: "load", step: 1, seed: 6, rest: 60,
    cues: ["Stand on a step, weight held in front.", "Roll down one vertebra at a time, chin first.", "Roll back up just as slowly. Keep it light."],
    feel: "A long stretch down the hamstrings and spine." },
  { id: "counter-push-up", name: "Counter push-up", equipment: "Galley counter or mess table", section: "compound", area: "chest", muscles: { main: ["chest", "triceps"], helpers: ["front_delts", "abs"] }, ref: "push-up",
    group: "push", type: "reps", seed: 15, rest: 60,
    kit: "Harder: feet on a step, or a backpack on.",
    cues: ["Hands on the counter edge, body in one straight line.", "Lower until the chest nearly touches the edge.", "Press to full lockout. Lower surface makes it harder."],
    feel: "Chest and triceps, with the core holding you straight." },
  { id: "chair-dip", name: "Chair dip", equipment: "Sturdy chair or bench", section: "compound", area: "arms", muscles: { main: ["triceps"], helpers: ["chest", "front_delts"] }, ref: "weighted-dip",
    group: "push", type: "reps", seed: 10, rest: 60,
    kit: "Harder: feet raised, or a dumbbell on the lap.",
    cues: ["Hands on the seat edge, hips close to it.", "Lower until the upper arms are about level.", "Press up to straight arms, shoulders down."],
    feel: "Triceps doing the work, shoulders kept relaxed." },
  { id: "step-up", name: "Step-up", equipment: "Step or sturdy box", section: "compound", area: "legs", muscles: { main: ["quads", "glutes"], helpers: ["hamstrings", "calves"] }, ref: null,
    group: "quads", type: "reps", seed: 10, rest: 60,
    kit: "Harder: hold a kettlebell or dumbbells.",
    cues: ["Whole foot on the step.", "Drive through the top leg to stand tall.", "Lower slowly, don't push off the bottom foot."],
    feel: "Quads and glutes of the top leg." },
  { id: "wall-sit", name: "Wall sit", equipment: "Wall", section: "isolation", area: "legs", muscles: { main: ["quads"], helpers: ["glutes", "calves"] }, ref: "bodyweight-squat",
    group: "quads", type: "time", seed: 40, rest: 45,
    kit: "Harder: kettlebell on the thighs.",
    cues: ["Back flat on the wall, slide down.", "Thighs level with the floor, knees over ankles.", "Breathe and hold."],
    feel: "Quads burning, steady breathing." },
];

const S = (id, sets, lo, hi, note) => ({ id, sets, lo, hi, note });

export const SESSIONS = {
  home1: { name: "Home 1", sub: "Legs + pull", mins: "35–40 min", items: [
    S("rfess", 4, 8, 12, "each leg"), S("sissy-squat", 3, 10, 15), S("single-leg-rdl", 3, 10, 10, "each leg"),
    S("calf-raise", 4, 12, 20), S("pull-up", 4, 5, 8), S("dumbbell-curl", 3, 8, 12) ] },
  home2: { name: "Home 2", sub: "Push + arms", mins: "30–35 min", items: [
    S("weighted-dip", 4, 6, 10), S("overhead-press", 3, 8, 12), S("lateral-raise", 3, 12, 20),
    S("overhead-extension", 3, 10, 12), S("hammer-curl", 3, 10, 12) ] },
  home3: { name: "Home 3", sub: "Legs + back", mins: "35–40 min", items: [
    S("goblet-squat", 4, 8, 12), S("walking-lunge", 3, 10, 10, "each leg"), S("sissy-squat", 3, 10, 15),
    S("chin-up", 3, 5, 12), S("one-arm-row", 3, 10, 12), S("calf-raise", 4, 12, 20) ] },
  gym1: { name: "Gym 1", sub: "Legs A (heavy)", mins: "70 min", items: [
    S("barbell-squat", 4, 5, 8), S("leg-press", 3, 10, 12), S("romanian-deadlift", 3, 8, 10),
    S("leg-curl", 3, 10, 12), S("calf-raise", 4, 10, 15) ] },
  gym2: { name: "Gym 2", sub: "Push", mins: "60 min", items: [
    S("incline-db-press", 4, 6, 10), S("weighted-dip", 3, 6, 10), S("overhead-press", 3, 8, 10),
    S("lateral-raise", 4, 12, 20), S("overhead-extension", 3, 10, 12) ] },
  gym3: { name: "Gym 3", sub: "Pull", mins: "60 min", items: [
    S("pull-up", 4, 5, 8), S("barbell-row", 4, 8, 10), S("lat-pulldown", 3, 10, 12),
    S("face-pull", 3, 15, 15), S("dumbbell-curl", 3, 10, 12) ] },
  gym4: { name: "Gym 4", sub: "Legs B (quads + tendons)", mins: "70 min", items: [
    S("goblet-squat", 4, 8, 10), S("atg-split-squat", 3, 8, 10, "each leg"), S("sissy-squat", 3, 10, 15),
    S("leg-extension", 3, 12, 15), S("calf-raise", 4, 12, 20) ] },
  gym5: { name: "Gym 5", sub: "Arms + shoulders", mins: "60 min", items: [
    S("weighted-dip", 4, 8, 10), S("dumbbell-curl", 4, 8, 12), S("overhead-extension", 3, 10, 12),
    S("hammer-curl", 3, 12, 15), S("lateral-raise", 4, 12, 20) ] },
  ferry: { name: "Ferry", sub: "Between runs · no kit", mins: "15–20 min", items: [
    S("counter-push-up", 3, 10, 20), S("chair-dip", 3, 8, 15), S("step-up", 3, 10, 12, "each leg"),
    S("wall-sit", 3, 30, 60), S("bodyweight-squat", 3, 15, 25), S("plank", 3, 30, 60) ] },
  deload: { name: "Deload", sub: "Knees over toes (ATG)", mins: "25–30 min", items: [
    S("backwards-walk", 2, 120, 180), S("tibialis-raise", 3, 15, 25), S("atg-split-squat", 2, 8, 10, "each leg · light"),
    S("nordic-curl", 3, 3, 5), S("jefferson-curl", 2, 8, 10, "light"), S("couch-stretch", 2, 60, 90, "each side") ] },
  core: { name: "Core + posture", sub: "Core, glutes and posture", mins: "10–15 min", items: [
    S("dead-bug", 2, 8, 12, "each side"), S("bird-dog", 2, 8, 12, "each side"), S("side-plank", 2, 30, 45, "each side"),
    S("hollow-hold", 2, 20, 40), S("banded-side-walk", 2, 12, 20, "each way"), S("wall-angels", 2, 10, 15) ] },
  fbA: { name: "Full Body A", sub: "Squat, press, row", mins: "40–45 min", items: [
    S("goblet-squat", 3, 8, 12), S("incline-db-press", 3, 8, 12), S("one-arm-row", 3, 8, 12, "each arm"),
    S("romanian-deadlift", 3, 8, 10), S("plank", 3, 30, 45) ] },
  fbB: { name: "Full Body B", sub: "Hinge, dip, pull", mins: "40–45 min", items: [
    S("romanian-deadlift", 3, 8, 10), S("weighted-dip", 3, 6, 10), S("pull-up", 3, 5, 8),
    S("walking-lunge", 3, 8, 10, "each leg"), S("dead-bug", 2, 8, 12, "each side") ] },
  fbC: { name: "Full Body C", sub: "Lunge, overhead, chin", mins: "40–45 min", items: [
    S("rfess", 3, 8, 10, "each leg"), S("overhead-press", 3, 8, 12), S("chin-up", 3, 5, 10),
    S("calf-raise", 3, 12, 20), S("side-plank", 2, 30, 45, "each side") ] },
  upperA: { name: "Upper A", sub: "Press and row", mins: "45–55 min", items: [
    S("incline-db-press", 4, 6, 10), S("barbell-row", 4, 8, 10), S("overhead-press", 3, 8, 10),
    S("lat-pulldown", 3, 10, 12), S("lateral-raise", 3, 12, 20), S("dumbbell-curl", 3, 8, 12) ] },
  lowerA: { name: "Lower A", sub: "Squat and hinge", mins: "45–55 min", items: [
    S("barbell-squat", 4, 5, 8), S("romanian-deadlift", 3, 8, 10), S("walking-lunge", 3, 8, 10, "each leg"),
    S("leg-curl", 3, 10, 12), S("calf-raise", 4, 10, 15) ] },
  upperB: { name: "Upper B", sub: "Dip, pull-up, shoulders", mins: "45–55 min", items: [
    S("weighted-dip", 4, 6, 10), S("pull-up", 4, 5, 8), S("one-arm-row", 3, 8, 12, "each arm"),
    S("face-pull", 3, 12, 15), S("overhead-extension", 3, 10, 12), S("hammer-curl", 3, 10, 12) ] },
  lowerB: { name: "Lower B", sub: "Quads, tendons, calves", mins: "45–55 min", items: [
    S("goblet-squat", 4, 8, 10), S("rfess", 3, 8, 10, "each leg"), S("sissy-squat", 3, 10, 15),
    S("single-leg-rdl", 3, 8, 10, "each leg"), S("calf-raise", 4, 12, 20) ] },
  pushA: { name: "Push A", sub: "Chest, shoulders, triceps", mins: "45–55 min", items: [
    S("incline-db-press", 4, 6, 10), S("weighted-dip", 3, 6, 10), S("overhead-press", 3, 8, 10),
    S("lateral-raise", 3, 12, 20), S("overhead-extension", 3, 10, 12) ] },
  pullA: { name: "Pull A", sub: "Back and biceps", mins: "45–55 min", items: [
    S("pull-up", 4, 5, 8), S("barbell-row", 4, 8, 10), S("lat-pulldown", 3, 10, 12),
    S("face-pull", 3, 12, 15), S("dumbbell-curl", 3, 8, 12) ] },
  legsA: { name: "Legs A", sub: "Squat focus", mins: "50–60 min", items: [
    S("barbell-squat", 4, 5, 8), S("romanian-deadlift", 3, 8, 10), S("leg-press", 3, 10, 12),
    S("leg-curl", 3, 10, 12), S("calf-raise", 4, 10, 15) ] },
  pushB: { name: "Push B", sub: "Press variation", mins: "45–55 min", items: [
    S("overhead-press", 4, 6, 10), S("incline-db-press", 3, 8, 12), S("pike-push-up", 3, 6, 10),
    S("lateral-raise", 3, 12, 20), S("diamond-push-up", 3, 8, 12) ] },
  pullB: { name: "Pull B", sub: "Chin and row", mins: "45–55 min", items: [
    S("chin-up", 4, 5, 10), S("one-arm-row", 3, 8, 12, "each arm"), S("wide-grip-pull-up", 3, 4, 8),
    S("face-pull", 3, 12, 15), S("hammer-curl", 3, 10, 12) ] },
  legsB: { name: "Legs B", sub: "Hinge and single leg", mins: "50–60 min", items: [
    S("goblet-squat", 4, 8, 10), S("walking-lunge", 3, 8, 10, "each leg"), S("single-leg-rdl", 3, 8, 10, "each leg"),
    S("sissy-squat", 3, 10, 15), S("calf-raise", 4, 12, 20) ] },
};

// Weekday plan (0 = Sunday). On-shift weeks are earlies or lates; the third week is off.
export const WEEK_PLAN = {
  shift: [null, "home1", "ferry", "home2", "core", "home3", "ferry"],
  off:   [null, "gym1", "gym2", "gym3", "core", "gym4", "gym5"],
};

export const PHASES = ["Earlies", "Lates", "Week off"];

export const ACCENTS = [
  ["Teal", "#00E8C4"], ["Blue", "#3B82F6"], ["Purple", "#8B5CF6"], ["Red", "#EF4444"],
  ["Orange", "#F97316"], ["Green", "#22C55E"], ["Gold", "#EAB308"],
];

export const QUOTES = [
  "Full range. Every rep.",
  "The last two reps are the ones that count.",
  "Never miss twice.",
  "Slow down. Own the stretch.",
  "Rough shift? Do the minimum. It still counts.",
  "You don't need motivation. You need the next set.",
  "Heavy is a feeling. Log it honestly.",
  "Build the base. The totem climbs itself.",
  "Breathe. Brace. Go.",
  "Strong knees, strong legs, strong man.",
  "Earn the rest. Then take all of it.",
  "Today's spot on is next week's too light.",
  "Small jumps, every week, for a year.",
  "Leave one in the tank. Not five.",
  "Discipline is just doing it on the boring days.",
];
