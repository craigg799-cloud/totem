// The exercise library. Ids match the animations in the shared figure file, so an exercise moves as soon as its animation exists.
// Words are our own. checkedBy waits for the physio or coach, one name for the whole list.
export const SOURCE = { kind: "content", ref: "TOTEM exercise library", checkedOn: "2027-01-01", reviewer: "physio or coach", checkedBy: "" };
// How many reps, or seconds for a hold or a carry, suit a move that isn't loaded. Everything else takes its reps from the programme.
const DOSE = {
  "chin-up": [3, 8], "neutral-grip-pull-up": [3, 8], "pull-up": [3, 8], "wide-grip-pull-up": [3, 8], "weighted-dip": [4, 10], "pike-push-up": [4, 10], "nordic-curl": [3, 6], "push-up": [5, 15], "wide-push-up": [5, 12], "diamond-push-up": [4, 12], "decline-push-up": [5, 12], "inverted-row": [5, 12], "chair-dip": [6, 12], "sissy-squat": [5, 12], "cossack-squat": [5, 10], "atg-split-squat": [6, 12], "step-up": [8, 12], "bodyweight-squat": [10, 20], "counter-push-up": [8, 15], "glute-bridge": [10, 15], "band-row": [10, 15], "band-pull-apart": [12, 20], "banded-side-walk": [10, 15], "single-leg-calf-raise": [8, 15], "tibialis-raise": [12, 20], "dead-bug": [6, 10], "bird-dog": [6, 10], "hanging-knee-raise": [5, 12], "wall-angels": [8, 10], "shoulder-dislocate": [8, 10], "cat-cow": [8, 10], "leg-swing": [10, 15], "wall-sit": [20, 45], "farmers-carry": [30, 45], "suitcase-carry": [20, 40], "heel-walk": [20, 40], "plank": [20, 45], "side-plank": [15, 40], "hollow-hold": [10, 30], "copenhagen-plank": [10, 25], "dead-hang": [15, 40], "couch-stretch": [30, 45], "hamstring-stretch": [20, 30], "pec-doorway-stretch": [20, 30], "backwards-walk": [60, 180], "easy-walk": [600, 1200], "assisted-pull-up": [5, 12], "archer-push-up": [3, 8], "leaning-push-up": [4, 10], "ring-dip": [3, 8], "hanging-leg-raise": [4, 12], "deficit-push-up": [5, 12], "pancake-good-morning": [6, 10], "band-chest-press": [10, 20], "towel-row": [8, 15], "overhead-carry": [20, 40], "bear-crawl": [15, 40],
};
const split = (s) => (s ? s.split(" ") : []);
export const EXERCISES = [];
// stars: 1 and 2 Beginner, 3 Intermediate, 4 Advanced, 5 Elite. start: [kind of lift, how its best usually compares with the main lift of that kind, 0 if the first go is bodyweight only].
// range: builds, holds or neutral. needs: range to have first. flags: joints it loads. bag: a loaded backpack can stand in for the dumbbell.
function add(pattern, id, name, muscles, equipment, stars, type, o, cues, feel) {
  const [main, helpers] = muscles.split("; "), [line, rel, from] = o.start || [];
  EXERCISES.push({
    id, version: 1, source: SOURCE, name, pattern, muscles: { main: split(main), helpers: split(helpers) }, equipment: split(equipment), stars, type, ...(o.hand ? { perHand: true } : {}), ...(o.side ? { perSide: true } : {}), ...(o.bag ? { bag: true } : {}),
    ...(o.step ? { stepKg: o.step } : {}), ...(line ? { start: { line, rel, ...(from === 0 ? { bodyweight: true } : {}) } } : {}), restClass: o.rest || "isolation", cues, feel, range: o.range || "neutral", needsRange: split(o.needs), flags: split(o.flags),
    swaps: { home: split(o.home), easier: split(o.easier), harder: split(o.harder) }, ...(DOSE[id] ? { dose: DOSE[id] } : {}), ...(o.still ? { still: true } : {}),
  });
}

// ---- squats and single-leg work
add("squat", "goblet-squat", "Heels-raised goblet squat", "quads; glutes adductors abs", "dumbbells", 1, "load", { step: 2, start: ["squat", .55], rest: "compound", range: "builds", flags: "knee hip", bag: 1, easier: "bodyweight-squat box-squat", harder: "barbell-squat" },
  ["Heels on a plank or two small plates, weight held at your chest.", "Sit down between your knees as deep as you control.", "Pause for a second, then stand tall."], "The front of your thighs, most of all at the bottom.");
add("squat", "barbell-squat", "Barbell squat", "quads glutes; adductors hamstrings lower_back abs", "barbell rack", 2, "load", { step: 2.5, start: ["squat", 1], rest: "heavy", range: "builds", needs: "squat ankle", flags: "knee lower_back hip ankle", home: "goblet-squat", easier: "goblet-squat box-squat" },
  ["Safety bars set just below your lowest point. Big breath, brace.", "Sit down with your heels flat and knees over your toes.", "Hips go just below your knees, then drive up."], "Thighs and glutes, with your trunk braced hard.");
add("squat", "box-squat", "Box squat", "quads glutes; hamstrings abs", "box", 1, "load", { step: 2, start: ["squat", .45], rest: "compound", home: "wall-sit", harder: "goblet-squat" },
  ["Pick a box high enough that nothing hurts.", "Sit back, touch it softly, stay tight. Don't drop onto it.", "Push the floor away and stand tall."], "Thighs and glutes, with your knees quiet.");
add("squat", "bodyweight-squat", "Bodyweight squat", "quads glutes; hamstrings adductors abs", "", 1, "reps", { rest: "compound", range: "builds", flags: "knee hip", easier: "wall-sit", harder: "goblet-squat" },
  ["Feet about shoulder width, arms out in front.", "Sit down as deep as you can with your heels flat.", "Stand tall. Knees follow your toes the whole way."], "Thighs and glutes, heels heavy on the floor.");
add("squat", "leg-press", "Deep leg press", "quads glutes; adductors hamstrings", "leg_press", 1, "load", { step: 5, start: ["squat", 1.8], rest: "compound", home: "rfess split-squat", harder: "hack-squat", flags: "knee" },
  ["Feet in the middle of the plate, lower back flat on the pad.", "Lower as deep as your back stays flat.", "Press without slamming your knees straight."], "Thighs and glutes, with your lower back quiet.");
add("squat", "hack-squat", "Hack squat", "quads; glutes adductors", "hack_squat", 2, "load", { step: 5, start: ["squat", 1.1], rest: "compound", flags: "knee", home: "goblet-squat", easier: "leg-press" },
  ["Back and hips flat on the pad, feet shoulder width.", "Lower for 3 seconds, as deep as your hips stay on the pad.", "Drive through the whole foot. Stop just short of locked."], "The whole front of the thigh, most at the bottom.");
add("squat", "wall-sit", "Wall sit", "quads; glutes calves", "wall", 1, "time", { rest: "assist", easier: "bodyweight-squat", harder: "goblet-squat" },
  ["Back flat on the wall, slide down.", "Thighs as level as you can hold, knees over your ankles.", "Breathe and stay put."], "A steady burn in the thighs.");
add("squat", "sissy-squat", "Sissy squat", "quads; hip_flexors abs", "", 3, "reps", { rest: "assist", range: "builds", flags: "knee ankle", easier: "bodyweight-squat", harder: "" },
  ["Hold something steady and rise onto the balls of your feet.", "Lean back as your knees travel forward.", "Go only as deep as you control, then stand."], "The front of the thighs, close to the knee.");
add("squat", "cossack-squat", "Cossack squat", "adductors quads; glutes hamstrings", "", 2, "reps", { side: 1, rest: "assist", range: "builds", flags: "knee hip", easier: "bodyweight-squat" },
  ["Stand very wide with your toes turned out a little.", "Sit into one hip with that heel flat, other leg straight.", "Go as deep as you control, then push across."], "A deep stretch inside the straight leg.");
add("single_leg", "split-squat", "Split squat", "quads glutes; hamstrings adductors abs", "", 1, "load", { side: 1, hand: 1, step: 2, start: ["squat", .12, 0], rest: "compound", range: "builds", flags: "knee", bag: 1, easier: "step-up", harder: "rfess walking-lunge" },
  ["Long stride, front foot flat, back heel up.", "Lower straight down until your back knee nearly touches.", "Push through the front foot to stand."], "The front leg doing nearly all the work.");
add("single_leg", "rfess", "Rear-foot-raised split squat", "quads glutes; adductors hamstrings hip_flexors abs", "dumbbells bench", 2, "load", { side: 1, hand: 1, step: 2, start: ["squat", .2], rest: "compound", range: "builds", flags: "knee hip", home: "split-squat", easier: "split-squat", harder: "" },
  ["Front foot flat, back foot up on the bench.", "Lower for 2 seconds until the back knee nearly touches.", "Drive up through the front foot, chest tall."], "The front thigh and glute. The back leg is a kickstand.");
add("single_leg", "atg-split-squat", "Full-range split squat", "quads glutes; hip_flexors adductors calves shins", "", 2, "reps", { side: 1, rest: "assist", range: "builds", flags: "knee ankle", easier: "split-squat", harder: "rfess" },
  ["Long stride, front heel down the whole time.", "Let the front knee travel far over your toes.", "Lower until your hamstring covers your calf, then stand."], "A stretch at the front of the back hip.");
add("single_leg", "walking-lunge", "Walking lunge", "quads glutes; hamstrings adductors calves", "dumbbells", 2, "load", { side: 1, hand: 1, step: 2, start: ["squat", .2], rest: "compound", range: "builds", flags: "knee hip", bag: 1, easier: "split-squat", harder: "rfess" },
  ["Long stride, front foot flat, chest tall.", "Lower until the back knee kisses the floor.", "Drive through the front leg and step through."], "The front thigh and glute.");
add("single_leg", "step-up", "Step-up", "quads glutes; hamstrings calves", "step", 1, "reps", { side: 1, rest: "assist", flags: "knee", easier: "", harder: "split-squat" },
  ["Whole foot on the step.", "Push through the top leg until you stand tall.", "Lower slowly. Don't spring off the bottom foot."], "The top leg, front and back.");
add("isolation", "leg-extension", "Leg extension", "quads; ", "leg_extension", 1, "load", { step: 2.5, start: ["squat", .7], flags: "knee", home: "sissy-squat wall-sit" },
  ["Line your knee up with the machine's hinge.", "Straighten fully and hold for a second.", "Lower slowly to a full bend."], "The front of the thighs, burning at the top.");
// ---- hinges, glutes and hamstrings
add("hinge", "db-rdl", "Dumbbell Romanian deadlift", "hamstrings glutes; lower_back upper_back traps forearms", "dumbbells", 1, "load", { hand: 1, step: 2, start: ["hinge", .32], rest: "compound", range: "builds", flags: "lower_back", bag: 1, easier: "glute-bridge", harder: "romanian-deadlift" },
  ["Soft knees, weights close to your thighs.", "Push your hips back until your hamstrings stretch. Back flat.", "Drive your hips through and stand tall."], "A long stretch down the back of your thighs.");
add("hinge", "romanian-deadlift", "Romanian deadlift", "hamstrings glutes; lower_back upper_back traps forearms", "barbell", 2, "load", { step: 2.5, start: ["hinge", .8], rest: "heavy", range: "builds", needs: "hip_hinge", flags: "lower_back", home: "db-rdl", easier: "db-rdl", harder: "deadlift" },
  ["Bar against your thighs, soft knees, brace.", "Push your hips back, bar brushing your legs, back flat.", "Stand tall and squeeze your glutes."], "Hamstrings stretching, back held solid.");
add("hinge", "deadlift", "Deadlift", "glutes hamstrings lower_back; quads upper_back traps forearms", "barbell plates", 3, "load", { step: 2.5, start: ["hinge", 1], rest: "heavy", needs: "hip_hinge", flags: "lower_back", home: "db-rdl single-leg-rdl", easier: "romanian-deadlift db-rdl", harder: "" },
  ["Bar over the middle of your feet, back flat, brace hard.", "Push the floor away. Hips and shoulders rise together.", "Stand tall, lower with control. Stop if your back rounds."], "Glutes and hamstrings lifting, back held still.");
add("hinge", "rack-pull", "Rack pull", "traps lower_back glutes; upper_back lats hamstrings forearms", "barbell rack", 3, "load", { step: 2.5, start: ["hinge", 1.2], rest: "heavy", flags: "lower_back", home: "db-rdl", easier: "romanian-deadlift" },
  ["Bar just above your knees, hips back, back flat.", "Push the floor away until you stand tall.", "Don't lean back at the top. Lower it to the pins."], "The muscles along your spine holding you straight.");
add("hinge", "hip-thrust", "Hip thrust", "glutes; hamstrings quads abs", "barbell bench", 2, "load", { step: 2.5, start: ["hinge", 1.05], rest: "compound", home: "glute-bridge", easier: "glute-bridge" },
  ["Shoulder blades on the bench, a pad between bar and hips.", "Drive up until your body is level from knees to shoulders.", "Chin tucked, squeeze for a second, lower slowly."], "Glutes, hard at the top. Not your lower back.");
add("hinge", "single-leg-rdl", "Single-leg Romanian deadlift", "hamstrings glutes; lower_back adductors abs", "dumbbells", 2, "load", { side: 1, step: 2, start: ["hinge", .25], rest: "assist", range: "builds", flags: "lower_back", bag: 1, easier: "db-rdl glute-bridge" },
  ["Stand on one leg with the knee soft.", "Reach your hips back and keep them level.", "Stand tall and squeeze. Touch a wall if you wobble."], "The standing leg, from hip to knee.");
add("hinge", "glute-bridge", "Glute bridge", "glutes; hamstrings lower_back abs", "", 1, "reps", { rest: "assist", easier: "", harder: "hip-thrust single-leg-rdl" },
  ["Lie down, feet flat and close, arms by your sides.", "Push through your heels until knees, hips and shoulders line up.", "Squeeze for a second. Ribs stay down."], "Glutes, not your lower back.");
add("isolation", "leg-curl", "Leg curl", "hamstrings; calves", "leg_curl", 1, "load", { step: 2.5, start: ["hinge", .55], home: "glute-bridge nordic-curl" },
  ["Pad just above your heels, hips pinned down.", "Curl all the way and squeeze for a beat.", "Lower for about 3 seconds."], "Hamstrings, most on the slow way down.");
add("isolation", "nordic-curl", "Nordic lowering", "hamstrings; glutes calves", "nordic_strap", 4, "reps", { rest: "assist", range: "builds", flags: "knee", home: "glute-bridge", easier: "leg-curl glute-bridge" },
  ["Kneel on something soft with your heels held down.", "Lower as slowly as you can with your hips straight.", "Catch yourself with your hands and push back up."], "Hamstrings working hard as they lengthen.");
add("isolation", "jefferson-curl", "Jefferson curl", "lower_back hamstrings; upper_back glutes", "dumbbells", 3, "load", { step: 1, start: ["hinge", .15], range: "builds", flags: "lower_back", bag: 1, easier: "hamstring-stretch cat-cow" },
  ["Stand on a step with a very light weight.", "Roll down slowly, chin first, one bone at a time.", "Roll back up just as slowly. This stays light for good."], "A long stretch from your hamstrings up your spine.");
add("isolation", "banded-side-walk", "Banded side walk", "glutes; quads adductors", "mini_band", 1, "reps", { side: 1, home: "side-plank", rest: "pump" },
  ["Band above your knees, sit into a quarter squat.", "Step sideways and keep the band tight.", "Don't let your knees fall in."], "The outside of your hips.");
// ---- pressing
add("push", "counter-push-up", "Push-up, hands raised", "chest triceps; front_delts abs", "counter", 1, "reps", { rest: "compound", easier: "", harder: "push-up" },
  ["Hands on a counter, bench or bar. One straight line.", "Lower until your chest nearly touches the edge.", "Press to straight arms. A lower surface makes it harder."], "Chest and triceps, middle held tight.");
add("push", "push-up", "Push-up", "chest triceps; front_delts abs", "", 2, "reps", { rest: "compound", flags: "wrist", easier: "counter-push-up", harder: "diamond-push-up decline-push-up" },
  ["Hands under your shoulders, body in one straight line.", "Lower until your chest is a fist off the floor.", "Press to straight arms. Don't let your hips sag."], "Chest, shoulders and triceps moving as one.");
add("push", "wide-push-up", "Wide push-up", "chest; front_delts triceps abs", "", 2, "reps", { rest: "compound", flags: "wrist shoulder", easier: "push-up counter-push-up", harder: "decline-push-up" },
  ["Hands wider than your shoulders, body straight.", "Lower for 2 to 3 seconds and feel your chest open.", "Squeeze your hands towards each other as you press."], "Mostly chest.");
add("push", "diamond-push-up", "Diamond push-up", "triceps chest; front_delts abs", "", 2, "reps", { rest: "compound", flags: "wrist elbow", easier: "push-up counter-push-up", harder: "weighted-dip" },
  ["Thumbs and first fingers touching, under your chest.", "Elbows brush your ribs on the way down.", "Press up and lock out."], "Triceps first, then chest.");
add("push", "decline-push-up", "Push-up, feet raised", "chest front_delts; triceps abs", "chair", 2, "reps", { rest: "compound", flags: "wrist shoulder", easier: "push-up", harder: "pike-push-up" },
  ["Feet on a bench or sturdy chair, body straight.", "Lower for 2 to 3 seconds, elbows at about 45 degrees.", "Press the floor away. Keep your hips from sagging."], "Upper chest and the front of your shoulders.");
add("push", "db-bench", "Dumbbell bench press", "chest triceps; front_delts", "dumbbells bench", 1, "load", { hand: 1, step: 2, start: ["push", .42], rest: "compound", range: "builds", home: "db-floor-press push-up", easier: "counter-push-up", harder: "flat-barbell-bench" },
  ["Shoulder blades back and down, feet flat.", "Lower to the sides of your chest, elbows at 45 degrees.", "Press up until your arms are straight."], "Across your chest, with a stretch at the bottom.");
add("push", "db-floor-press", "Dumbbell floor press", "chest triceps; front_delts", "dumbbells", 1, "load", { hand: 1, step: 2, start: ["push", .4], rest: "compound", bag: 0, easier: "counter-push-up", harder: "db-bench" },
  ["Lie on the floor, knees bent, weights over your chest.", "Lower until your upper arms touch the floor. Pause.", "Press up until your arms are straight."], "Chest and triceps, kind to sore shoulders.");
add("push", "incline-db-press", "Incline dumbbell press", "chest front_delts; triceps", "dumbbells incline_bench", 2, "load", { hand: 1, step: 2, start: ["push", .37], rest: "compound", range: "builds", flags: "shoulder", home: "decline-push-up db-floor-press", easier: "db-bench", harder: "incline-barbell-bench" },
  ["Bench at about 30 degrees, shoulder blades set.", "Lower to the sides of your upper chest.", "Press up with your wrists over your elbows."], "High on the chest.");
add("push", "flat-barbell-bench", "Barbell bench press", "chest triceps; front_delts", "barbell bench rack", 2, "load", { step: 2.5, start: ["push", 1], rest: "heavy", flags: "shoulder wrist", home: "push-up db-floor-press", easier: "db-bench push-up" },
  ["Set the safety arms or have a spotter. Shoulder blades back, feet flat.", "Lower for 2 to 3 seconds to your lower chest.", "Press up until your arms are straight. Hips stay down."], "Across the whole chest, triceps finishing it.");
add("push", "incline-barbell-bench", "Incline barbell bench press", "chest front_delts; triceps", "barbell incline_bench rack", 3, "load", { step: 2.5, start: ["push", .82], rest: "heavy", flags: "shoulder wrist", home: "decline-push-up", easier: "incline-db-press" },
  ["Bench at 30 degrees. Set the safety arms or have a spotter.", "Lower for 2 to 3 seconds to your upper chest.", "Press straight up over your shoulders."], "Just under your collarbones.");
add("push", "weighted-dip", "Dip", "chest triceps; front_delts", "dip_bars", 3, "load", { step: 2.5, start: ["push", .2, 0], rest: "compound", range: "builds", needs: "shoulder", flags: "shoulder elbow", home: "chair-dip diamond-push-up", easier: "chair-dip push-up" },
  ["Arms straight, shoulders pressed down away from your ears.", "Lower until your shoulders are level with your elbows.", "Press up to straight arms. Add weight only when it's easy."], "Chest and triceps, with a stretch at the bottom.");
add("push", "chair-dip", "Chair dip", "triceps; chest front_delts", "chair", 2, "reps", { rest: "assist", flags: "shoulder wrist", easier: "counter-push-up", harder: "weighted-dip" },
  ["Hands on the front edge of a chair that can't slide.", "Lower until your upper arms are about level.", "Press up. Keep your shoulders down."], "Triceps, shoulders relaxed.");
add("isolation", "cable-flye", "Cable fly", "chest; front_delts", "cable", 1, "load", { hand: 1, step: 2.5, start: ["push", .24], range: "builds", flags: "shoulder", home: "wide-push-up" },
  ["One foot forward, a small fixed bend in your elbows.", "Open until your chest stretches, hands just in front of you.", "Hug the handles together and squeeze."], "The chest, stretched then squeezed.");
// ---- overhead and shoulders
add("overhead", "overhead-press", "Dumbbell shoulder press", "front_delts side_delts; triceps traps abs", "dumbbells", 2, "load", { hand: 1, step: 2, start: ["overhead", .5], rest: "compound", needs: "shoulder", flags: "shoulder neck", bag: 0, easier: "pike-push-up lateral-raise", harder: "barbell-press" },
  ["Seated or standing. Ribs down, glutes tight.", "Start at your shoulders and press to straight arms.", "Lower with control. Don't lean back."], "Shoulders, with your middle braced.");
add("overhead", "barbell-press", "Standing barbell press", "front_delts side_delts; triceps traps upper_back abs", "barbell rack", 3, "load", { step: 2.5, start: ["overhead", 1], rest: "heavy", needs: "shoulder", flags: "shoulder neck wrist lower_back", home: "overhead-press pike-push-up", easier: "overhead-press" },
  ["Bar on your upper chest, hands just outside your shoulders.", "Brace, press up and move your head through at the top.", "Lower to your collarbones. No knee dip."], "Shoulders, and your whole trunk holding you still.");
add("overhead", "pike-push-up", "Pike push-up", "front_delts; triceps side_delts chest upper_back", "", 3, "reps", { rest: "compound", flags: "shoulder wrist neck", easier: "decline-push-up push-up", harder: "raised-pike-push-up" },
  ["Hands shoulder width, hips high, legs as straight as you can.", "Lower the top of your head to just in front of your hands.", "Press the floor away and straighten your arms."], "The front of your shoulders.");
add("isolation", "lateral-raise", "Lateral raise", "side_delts; traps", "dumbbells", 1, "load", { hand: 1, step: 1, start: ["overhead", .28], flags: "shoulder", bag: 0, rest: "isolation" },
  ["Slight bend in your elbows, and lead with them.", "Raise to shoulder height, no higher.", "Lower slowly. No swinging."], "The outside of your shoulders.");
add("isolation", "rear-delt-flye", "Rear-delt fly", "rear_delts; upper_back traps", "dumbbells incline_bench", 1, "load", { hand: 1, step: 1, start: ["overhead", .22], home: "band-pull-apart wall-angels" },
  ["Chest on the bench, arms hanging, elbows soft.", "Sweep your arms out until level with your shoulders.", "Lower slowly. Go lighter if you have to swing."], "The back of your shoulders, not your neck.");
add("isolation", "face-pull", "Face pull", "rear_delts upper_back traps; ", "cable", 1, "load", { step: 2.5, start: ["pull", .45], range: "holds", home: "band-pull-apart wall-angels" },
  ["Rope at head height, arms long.", "Pull towards your face with your elbows high and wide.", "Keep it light and don't lean back."], "The back of your shoulders and between your shoulder blades.");
add("isolation", "upright-row", "Upright row", "traps side_delts; front_delts biceps forearms", "ez_bar", 3, "load", { step: 2.5, start: ["overhead", 1], flags: "shoulder", home: "lateral-raise", easier: "lateral-raise" },
  ["Hands wider than your shoulders, bar close to you.", "Lead with your elbows and stop at shoulder height.", "If the front of your shoulder pinches, stop lower."], "Upper traps and the outside of your shoulders.");
add("isolation", "prone-y-raise", "Prone Y raise", "traps; rear_delts upper_back side_delts", "dumbbells incline_bench", 1, "load", { hand: 1, step: 1, start: ["overhead", .14], range: "holds", home: "wall-angels band-pull-apart" },
  ["Chest on the bench, thumbs pointing forward.", "Raise your arms into a Y until they line up with you.", "Hold for a second. Keep it very light."], "Between and just below your shoulder blades.");
// ---- pulling
add("pull", "one-arm-row", "One-arm row", "lats upper_back; biceps rear_delts forearms obliques", "dumbbells", 1, "load", { side: 1, step: 2, start: ["pull", .6], rest: "compound", bag: 1, easier: "", harder: "db-row barbell-row chin-up" },
  ["One hand on a bench or chair, back flat.", "Let your arm hang long at the bottom.", "Pull your elbow to your hip and squeeze."], "The side of your back, under your arm.");
add("pull", "db-row", "Two-arm dumbbell row", "upper_back lats; rear_delts biceps lower_back forearms", "dumbbells", 1, "load", { hand: 1, step: 2, start: ["pull", .42], rest: "compound", flags: "lower_back", bag: 1, easier: "one-arm-row", harder: "barbell-row" },
  ["Hips back, back flat, weights hanging under your shoulders.", "Pull your elbows back past your ribs.", "Squeeze for a second and lower slowly."], "The middle of your back.");
add("pull", "barbell-row", "Barbell row", "lats upper_back; rear_delts biceps lower_back hamstrings forearms", "barbell", 2, "load", { step: 2.5, start: ["pull", 1], rest: "heavy", needs: "hip_hinge", flags: "lower_back", home: "one-arm-row", easier: "one-arm-row chest-supported-row", harder: "t-bar-row" },
  ["Hinge until your back is nearly level, back flat.", "Pull the bar to your lower ribs.", "Squeeze, then lower to straight arms. Don't jerk it."], "The middle of your back, then your lats.");
add("pull", "chest-supported-row", "Chest-supported row", "upper_back lats; rear_delts biceps", "dumbbells incline_bench", 1, "load", { hand: 1, step: 2, start: ["pull", .42], rest: "compound", home: "one-arm-row band-row", harder: "barbell-row" },
  ["Chest on an incline bench, arms hanging long.", "Pull your elbows back past your ribs.", "Squeeze for a second and lower slowly."], "Between your shoulder blades, with your lower back resting.");
add("pull", "cable-row", "Seated cable row", "upper_back lats; rear_delts biceps", "cable", 1, "load", { step: 2.5, start: ["pull", 1.25], rest: "compound", home: "band-row one-arm-row", harder: "barbell-row" },
  ["Sit tall, knees soft, arms long.", "Pull the handle to your lower ribs.", "Squeeze your shoulder blades. Don't rock back."], "The thick middle of your back.");
add("pull", "t-bar-row", "T-bar row", "upper_back lats; rear_delts biceps traps lower_back", "landmine", 2, "load", { step: 2.5, start: ["pull", .9], rest: "compound", needs: "hip_hinge", flags: "lower_back", home: "one-arm-row", easier: "cable-row chest-supported-row" },
  ["Stand over the bar, hips back, back flat.", "Let your arms hang long, then pull to your lower ribs.", "Squeeze for a second. Your body stays still."], "The thick middle of your back.");
add("pull", "lat-pulldown", "Lat pulldown", "lats; biceps upper_back rear_delts", "lat_pulldown", 1, "load", { step: 2.5, start: ["pull", 1.25], rest: "compound", range: "builds", home: "one-arm-row band-row", harder: "chin-up neutral-grip-pull-up" },
  ["Arms long overhead, chest up.", "Pull the bar to your upper chest, elbows down.", "Let it back up slowly to a full stretch."], "The sides of your back. Elbows to your back pockets.");
add("pull", "band-row", "Band row", "upper_back lats; rear_delts biceps", "long_band", 1, "reps", { rest: "compound", home: "one-arm-row", harder: "inverted-row cable-row" },
  ["Band round something solid, step back until it's tight.", "Pull your elbows back past your ribs.", "Squeeze for a second and let it back slowly."], "Between your shoulder blades.");
add("pull", "inverted-row", "Inverted row", "upper_back lats; biceps rear_delts abs", "pull_up_bar", 2, "reps", { rest: "compound", home: "one-arm-row", easier: "band-row one-arm-row", harder: "chin-up pull-up" },
  ["Lie under a bar at hip height. Body straight, heels down.", "Pull your chest to the bar.", "Lower to straight arms. A higher bar makes it easier."], "Your upper back, with your whole body stiff.");
add("pull", "chin-up", "Chin-up", "lats biceps; upper_back forearms", "pull_up_bar", 3, "reps", { rest: "compound", flags: "elbow", home: "one-arm-row", easier: "inverted-row lat-pulldown", harder: "pull-up" },
  ["Hang with straight arms, palms facing you.", "Pull until your chin is clearly over the bar.", "Lower all the way. No kicking."], "Back and biceps together.");
add("pull", "neutral-grip-pull-up", "Neutral-grip pull-up", "lats biceps; upper_back forearms rear_delts abs", "pull_up_bar", 3, "reps", { rest: "compound", home: "one-arm-row", easier: "inverted-row lat-pulldown", harder: "pull-up" },
  ["Palms facing each other, hang with straight arms.", "Shoulder blades down first, then pull.", "Chin over the handles, lower all the way."], "Lats and biceps. The kindest grip for shoulders.");
add("pull", "pull-up", "Pull-up", "lats upper_back; biceps forearms rear_delts abs", "pull_up_bar", 3, "load", { step: 2.5, start: ["pull", .2, 0], rest: "compound", home: "one-arm-row", easier: "inverted-row chin-up lat-pulldown", harder: "wide-grip-pull-up" },
  ["Start from a true dead hang, arms straight.", "Pull until your chin clears the bar. No swing.", "Drive your elbows down to your ribs."], "Lats. Think elbows to hips.");
add("pull", "wide-grip-pull-up", "Wide-grip pull-up", "lats upper_back; biceps forearms rear_delts abs", "pull_up_bar", 4, "reps", { rest: "compound", flags: "shoulder", home: "one-arm-row", easier: "pull-up lat-pulldown" },
  ["Hands about one and a half times shoulder width.", "Shoulder blades down, then elbows out and down.", "Chin over the bar, squeeze, lower all the way."], "The widest part of your back.");
add("isolation", "band-pull-apart", "Band pull-apart", "rear_delts upper_back; traps side_delts", "light_band", 1, "reps", { rest: "pump", range: "holds", home: "wall-angels" },
  ["Arms straight out at shoulder height.", "Pull the band apart until your arms make a T.", "Ribs down. Come back slowly."], "Between your shoulder blades.");
// ---- traps and carries
add("isolation", "barbell-shrug", "Barbell shrug", "traps; forearms upper_back", "barbell", 2, "load", { step: 2.5, start: ["hinge", .8], flags: "neck", home: "dumbbell-shrug", easier: "dumbbell-shrug" },
  ["Stand tall, arms long and loose.", "Lift your shoulders straight up and hold for a second.", "Lower for 2 to 3 seconds. Don't roll them."], "From your neck out to your shoulders.");
add("isolation", "dumbbell-shrug", "Dumbbell shrug", "traps; forearms upper_back", "dumbbells", 1, "load", { hand: 1, step: 2, start: ["hinge", .3], flags: "neck", harder: "barbell-shrug farmers-carry" },
  ["Weights by your sides, chest tall.", "Shrug straight up, hold for a second, elbows straight.", "Lower slowly to a full stretch."], "Either side of your neck.");
add("carry", "farmers-carry", "Farmer's carry", "traps forearms; upper_back abs obliques glutes calves", "dumbbells", 1, "time", { hand: 1, step: 2, start: ["hinge", .42], rest: "assist", flags: "neck", bag: 1, harder: "suitcase-carry" },
  ["Stand tall with a heavy weight in each hand.", "Short, quick steps. Keep the weights still.", "Put them down before your grip gives way."], "Grip, traps and your whole trunk.");
add("carry", "suitcase-carry", "Suitcase carry", "obliques; forearms traps abs glutes", "dumbbells", 2, "time", { side: 1, step: 2, start: ["hinge", .42], rest: "assist", flags: "neck", bag: 1, easier: "farmers-carry side-plank" },
  ["One heavy weight by your side, like a suitcase.", "Walk tall and don't let it pull you over.", "Swap sides and go for the same time."], "The side of your waist away from the weight.");
// ---- arms
add("isolation", "dumbbell-curl", "Dumbbell curl", "biceps; forearms front_delts", "dumbbells", 1, "load", { hand: 1, step: 1, start: ["pull", .3], range: "builds", bag: 0, harder: "preacher-curl" },
  ["Arms straight at the bottom, elbows by your sides.", "Curl without swinging.", "Squeeze, then lower slowly all the way."], "The front of your upper arms.");
add("isolation", "hammer-curl", "Hammer curl", "biceps forearms; ", "dumbbells", 1, "load", { hand: 1, step: 1, start: ["pull", .32], harder: "chin-up" },
  ["Thumbs up the whole way.", "Curl to your shoulder without swinging.", "Lower under control."], "Upper arms and the top of your forearms.");
add("isolation", "preacher-curl", "Preacher curl", "biceps; forearms", "ez_bar preacher_bench", 2, "load", { step: 2.5, start: ["pull", .6], range: "builds", flags: "elbow", home: "dumbbell-curl", easier: "dumbbell-curl" },
  ["Armpits snug to the top of the pad.", "Lower for 3 seconds until nearly straight. Don't drop.", "Curl up with your arms flat on the pad."], "Low in the biceps, near the elbow.");
add("isolation", "overhead-extension", "Overhead triceps extension", "triceps; ", "dumbbells", 1, "load", { step: 2, start: ["overhead", .55], range: "builds", flags: "elbow shoulder", bag: 1, harder: "skull-crusher" },
  ["One dumbbell in both hands, lowered behind your head.", "Keep your elbows pointing up, not out.", "Press until your arms are straight."], "The back of your arms, stretched then squeezed.");
add("isolation", "skull-crusher", "Lying triceps extension", "triceps; ", "ez_bar bench", 3, "load", { step: 2.5, start: ["push", .5], range: "builds", flags: "elbow", home: "overhead-extension diamond-push-up", easier: "rope-pushdown" },
  ["Thumbs round the bar, upper arms tipped slightly back.", "Bend only your elbows. Lower the bar behind your head.", "Straighten your arms. Stop if your elbows hurt."], "The long back of your triceps.");
add("isolation", "rope-pushdown", "Rope pushdown", "triceps; ", "cable", 1, "load", { step: 2.5, start: ["push", .5], home: "diamond-push-up overhead-extension", harder: "skull-crusher" },
  ["Elbows pinned to your sides, lean forward slightly.", "Push down until your arms are straight and spread the rope.", "Squeeze, then let it up slowly past level."], "The outside of your triceps.");
// ---- calves and shins
add("isolation", "calf-raise", "Calf raise off a step", "calves; ", "step", 1, "load", { step: 2, start: ["squat", .3, 0], range: "builds", flags: "ankle", bag: 1, harder: "single-leg-calf-raise" },
  ["Balls of your feet on the edge of a step.", "Drop your heels and stretch for 2 seconds.", "Rise as high as you can and squeeze."], "Your calves, all the way up and down.");
add("isolation", "single-leg-calf-raise", "Single-leg calf raise", "calves; shins", "step", 2, "reps", { side: 1, range: "builds", flags: "ankle", easier: "calf-raise" },
  ["One foot on the step, a hand on something steady.", "Drop your heel and stretch for a second or two.", "Rise over your big toe, hold, lower slowly."], "The working calf.");
add("isolation", "seated-calf-raise", "Seated calf raise", "calves; ", "calf_machine", 1, "load", { step: 2.5, start: ["squat", .75], range: "builds", home: "single-leg-calf-raise" },
  ["Balls of your feet on the block, pad above your knees.", "Drop your heels into a full stretch. Wait a second.", "Rise high, squeeze, lower slowly. No bouncing."], "Deep and low in the calf.");
add("isolation", "tibialis-raise", "Tibialis raise", "shins; ", "wall", 1, "reps", { rest: "pump", easier: "heel-walk" },
  ["Back against a wall, heels about a foot out.", "Pull your toes up as high as they go.", "Lower slowly without letting them touch."], "The front of your shins.");
add("isolation", "heel-walk", "Heel walk", "shins; hip_flexors", "", 1, "time", { rest: "pump", harder: "tibialis-raise" },
  ["Stand tall and lift the front of both feet.", "Walk on your heels with short steps.", "Stop when your toes start to drop."], "The front of your shins.");
// ---- trunk
add("core", "plank", "Plank", "abs; obliques front_delts glutes quads", "", 1, "time", { rest: "assist", easier: "dead-bug", harder: "hollow-hold" },
  ["Forearms down, body in one long line.", "Ribs down, glutes tight.", "Breathe. Stop when your hips sag."], "Your whole middle, working quietly.");
add("core", "side-plank", "Side plank", "obliques; abs side_delts glutes", "", 1, "time", { side: 1, rest: "assist", flags: "shoulder", easier: "dead-bug", harder: "copenhagen-plank suitcase-carry" },
  ["Elbow under your shoulder, legs stacked.", "Lift your hips into one straight line.", "Breathe and keep them high."], "The side of your waist nearest the floor.");
add("core", "dead-bug", "Dead bug", "abs; hip_flexors obliques", "", 1, "reps", { side: 1, rest: "assist", harder: "hollow-hold plank" },
  ["On your back, arms up, knees over your hips.", "Reach the opposite arm and leg away, slowly.", "Lower back stays pressed down the whole time."], "Low in your stomach.");
add("core", "bird-dog", "Bird dog", "lower_back glutes; abs rear_delts hamstrings", "", 1, "reps", { side: 1, rest: "assist", flags: "wrist", easier: "cat-cow", harder: "single-leg-rdl" },
  ["On all fours, back flat.", "Reach the opposite arm and leg into one long line.", "Keep your hips level. Don't rush."], "Your back and one glute working together.");
add("core", "hollow-hold", "Hollow hold", "abs; hip_flexors quads", "", 2, "time", { rest: "assist", easier: "dead-bug", harder: "hanging-knee-raise" },
  ["On your back, press your lower back down.", "Lift your shoulders and legs into a shallow dish.", "If your back lifts, bend your knees."], "Your whole front, with your back heavy on the floor.");
add("core", "hanging-knee-raise", "Hanging knee raise", "abs hip_flexors; forearms obliques", "pull_up_bar", 2, "reps", { rest: "assist", flags: "", home: "hollow-hold", easier: "hollow-hold dead-bug" },
  ["Hang still with straight arms.", "Raise your knees and curl your hips up with them.", "Lower slowly. No swinging."], "Low in your stomach.");
add("core", "copenhagen-plank", "Copenhagen plank", "adductors obliques; abs glutes", "bench", 3, "time", { side: 1, rest: "assist", flags: "knee shoulder", home: "side-plank", easier: "side-plank" },
  ["On your side, top foot on a bench. Knee on it is easier.", "Lift your hips into one straight line.", "Hold without sagging, then swap sides."], "The inner thigh of your top leg.");
// ---- mobility and warm-up
add("mobility", "easy-walk", "Easy walk", "calves glutes; quads hamstrings", "", 1, "time", { rest: "pump", range: "holds", harder: "farmers-carry" },
  ["Outside if you can. Comfortable shoes.", "Go at a pace where you can still chat.", "Stop if your chest hurts or you feel faint."], "Warm, a little out of breath, and better for it.");
add("mobility", "backwards-walk", "Backwards walking", "quads; calves", "", 1, "time", { rest: "pump", range: "holds" },
  ["Clear space behind you. Small steps.", "Stay on the balls of your feet, knees soft.", "Look over your shoulder now and then."], "Warm thighs and happy knees.");
add("mobility", "dead-hang", "Dead hang", "lats forearms; traps abs", "pull_up_bar", 1, "time", { rest: "assist", range: "builds", flags: "shoulder", home: "shoulder-dislocate", harder: "inverted-row" },
  ["Hang with straight arms, thumbs round the bar.", "Let your shoulders stretch, then pull them down a touch.", "Breathe. Step down before your grip slips."], "Grip, and a long stretch down your sides.");
add("mobility", "wall-angels", "Wall angels", "upper_back rear_delts; traps side_delts", "wall", 1, "reps", { rest: "pump", range: "builds" },
  ["Back, head and arms against the wall, elbows bent.", "Slide your arms up, keeping them on the wall.", "Ribs stay down. Go only as high as contact lasts."], "Between your shoulder blades.");
add("mobility", "shoulder-dislocate", "Stick pass-over", "front_delts chest; rear_delts traps", "broom", 1, "reps", { rest: "pump", range: "builds", flags: "shoulder" },
  ["Wide grip on a broom handle, arms straight.", "Lift it over your head and behind you.", "Go wider if it catches. Slow both ways."], "The front of your shoulders and chest opening.");
add("mobility", "cat-cow", "Cat-cow", "lower_back abs; upper_back glutes", "", 1, "reps", { rest: "pump", range: "builds" },
  ["On all fours, hands under your shoulders.", "Let your belly drop and your chest lift.", "Then push the floor away and round your back."], "Your spine moving bit by bit.");
add("mobility", "leg-swing", "Leg swing", "hip_flexors hamstrings; glutes abs", "", 1, "reps", { side: 1, rest: "pump", range: "builds" },
  ["Stand tall on one leg, a hand on the wall.", "Swing the other leg forward and back.", "Start small and let it grow."], "Hips and hamstrings loosening.");
add("mobility", "couch-stretch", "Couch stretch", "hip_flexors quads; glutes", "wall", 1, "time", { side: 1, rest: "pump", range: "builds", flags: "knee" },
  ["Back knee by a wall on something soft, shin up the wall.", "Squeeze the back glute and tuck your hips under.", "Stay tall and breathe."], "The front of your back hip and thigh.");
add("mobility", "hamstring-stretch", "Seated hamstring stretch", "hamstrings; calves lower_back", "", 1, "time", { rest: "pump", range: "builds" },
  ["Sit tall with your legs straight, toes up.", "Lean forward from your hips with a long back.", "Stop at a stretch, never a sting."], "The backs of your thighs.");
add("mobility", "pec-doorway-stretch", "Doorway chest stretch", "chest; front_delts biceps", "doorway", 1, "time", { side: 1, rest: "pump", range: "builds" },
  ["Arm out to the side, hand on the door frame.", "Step through and turn your chest away.", "Ribs down. Hold, then swap."], "Across your chest and the front of your shoulder.");

// ---- steps on the skill trees
const skill = (pattern, id, name, muscles, kit, stars, type, o, cues, feel) => add(pattern, id, name, muscles, kit, stars, type, { rest: "skill", ...o }, cues, feel);
skill("overhead", "raised-pike-push-up", "Pike push-up, feet raised", "front_delts triceps; side_delts traps upper_back", "chair", 3, "reps", { flags: "shoulder wrist neck", easier: "pike-push-up", harder: "wall-hspu-lowering" },
  ["Feet on a chair or a step, hips high over your hands.", "Lower the top of your head towards the floor, elbows angled back.", "Push the floor away until your arms are straight."], "The fronts of your shoulders and your triceps.");
skill("overhead", "wall-handstand", "Wall handstand hold", "front_delts traps; triceps side_delts abs", "wall", 3, "time", { flags: "shoulder wrist neck", easier: "raised-pike-push-up", harder: "wall-hspu-lowering" },
  ["Hands a hand's width from the wall. Kick up, or walk your feet up it.", "Push tall through your shoulders, ribs down, glutes tight.", "Come down before your shape goes. Keep the space around you clear."], "Shoulders working to hold you tall, belly tight.");
skill("overhead", "wall-hspu-lowering", "Wall handstand push-up, lowering only", "front_delts triceps; side_delts traps abs", "wall towel", 4, "reps", { flags: "shoulder wrist neck", easier: "raised-pike-push-up", harder: "wall-hspu" },
  ["Handstand against the wall, a folded towel under your head.", "Take five seconds to lower until your head just touches it.", "Bend your knees, come down and reset. Never drop onto your head."], "Shoulders and triceps, all the way down.");
skill("overhead", "wall-hspu", "Wall handstand push-up", "front_delts triceps; side_delts traps abs", "wall towel", 4, "reps", { flags: "shoulder wrist neck", easier: "wall-hspu-lowering", harder: "deficit-hspu" },
  ["Towel down, belly tight, heels light on the wall.", "Lower under control until your head touches softly.", "Press to straight arms. Stop as soon as a rep slows right down."], "Shoulders and triceps, with your trunk braced.");
skill("overhead", "deficit-hspu", "Handstand push-up, hands raised", "front_delts triceps; side_delts traps abs", "wall towel parallettes", 5, "reps", { flags: "shoulder wrist neck", home: "pike-push-up", easier: "wall-hspu" },
  ["Hands on two low, solid bars, wall behind you, towel under your head.", "Lower until your head goes below your hands, as deep as you control.", "Press up without arching your back."], "Shoulders working through a long, deep range.");
skill("pull", "pull-up-lowering", "Pull-up, slow lowering", "lats upper_back; biceps forearms abs", "pull_up_bar", 2, "reps", { flags: "elbow shoulder", home: "one-arm-row", easier: "inverted-row", harder: "chin-up pull-up" },
  ["Step or jump up so your chin is over the bar.", "Take five seconds to lower, all the way to straight arms.", "Step back up for the next one. No kicking."], "Your lats and arms holding you back from dropping.");
skill("pull", "chest-to-bar", "Chest-to-bar pull-up", "lats upper_back; biceps rear_delts forearms", "pull_up_bar", 4, "reps", { flags: "elbow shoulder", home: "one-arm-row", easier: "pull-up" },
  ["Start from a still hang and pull your shoulders down first.", "Pull hard and lean back a little, elbows to your back pockets.", "Touch the bar with your chest, then lower under control."], "High up in your back, between the shoulder blades.");
skill("pull", "muscle-up", "Muscle-up", "lats chest; triceps upper_back biceps abs", "pull_up_bar", 4, "reps", { flags: "elbow shoulder wrist", home: "one-arm-row", easier: "chest-to-bar" },
  ["Firm grip, still hang, shoulders pulled down.", "Pull high and fast to your lower chest, then roll your chest over.", "Press to straight arms. One clean rep at a time, no kicking."], "Your whole back, then chest and triceps at the top.");
skill("pull", "tuck-front-lever", "Front lever, tucked", "lats abs; upper_back rear_delts forearms", "pull_up_bar", 4, "time", { flags: "elbow shoulder", home: "one-arm-row", easier: "chest-to-bar", harder: "one-leg-front-lever" },
  ["Hang, pull your shoulders down and back, arms straight.", "Knees to your chest, then lift your hips until your back is level.", "Hold it still and keep breathing."], "Your lats, pulling down on a bar that won't move.");
skill("pull", "one-leg-front-lever", "Front lever, one leg out", "lats abs; upper_back rear_delts glutes", "pull_up_bar", 5, "time", { flags: "elbow shoulder", home: "one-arm-row", easier: "tuck-front-lever", harder: "front-lever" },
  ["Start from your tucked hold with your back level.", "Stretch one leg out long and keep the other tucked.", "Hips stay in line. Swap legs on the next set."], "Lats and belly, much harder with every inch of leg.");
skill("pull", "front-lever", "Front lever", "lats abs; upper_back rear_delts glutes", "pull_up_bar", 5, "time", { flags: "elbow shoulder", home: "one-arm-row", easier: "one-leg-front-lever" },
  ["Arms straight, shoulders pulled down hard.", "One flat line from shoulders to toes, glutes tight.", "Hold only while it's level. One good second beats five sagging ones."], "Everything from your hands to your toes.");
skill("single_leg", "box-pistol", "One-leg squat to a chair", "quads glutes; hamstrings adductors abs", "chair", 2, "reps", { side: 1, flags: "knee", easier: "split-squat step-up", harder: "low-box-pistol" },
  ["Stand on one leg in front of a chair, the other leg held out.", "Sit back slowly until you touch the seat, knee over your toes.", "Stand up without the other foot helping."], "The thigh and glute of the leg you're on.");
skill("single_leg", "low-box-pistol", "One-leg squat to a low step", "quads glutes; hamstrings adductors abs", "step", 3, "reps", { side: 1, flags: "knee ankle hip", easier: "box-pistol", harder: "pistol-squat" },
  ["Same as the chair version, with a step below knee height.", "Lower under control the whole way, heel flat.", "Touch it softly, then drive up on the one leg."], "Thigh and glute, hardest just off the step.");
skill("single_leg", "pistol-squat", "Pistol squat", "quads glutes; hamstrings adductors abs hip_flexors", "", 4, "reps", { side: 1, range: "builds", needs: "ankle squat", flags: "knee ankle hip", easier: "low-box-pistol" },
  ["Stand on one leg, the other out in front, arms forward.", "Sit all the way down, heel flat, knee over your toes.", "Stand tall without the other foot touching. Hold something if you need to."], "One thigh doing the work of two.");
skill("single_leg", "shrimp-squat", "Shrimp squat", "quads glutes; adductors abs", "", 4, "reps", { side: 1, range: "builds", flags: "knee ankle", easier: "low-box-pistol" },
  ["Stand on one leg and hold the other foot behind you.", "Lower until your back knee touches the floor softly.", "Drive up through your whole foot, chest tall."], "The front of your thigh, all the way down.");
skill("hinge", "band-nordic", "Nordic curl, band helping", "hamstrings; glutes calves", "nordic_strap long_band", 4, "reps", { flags: "knee", home: "glute-bridge", easier: "nordic-curl", harder: "full-nordic" },
  ["Kneel with your heels held down, a long band from behind you round your chest.", "Lower in one straight line, letting the band take some weight.", "Pull back up with your hamstrings, hips straight."], "The backs of your thighs, hard, near the knee.");
skill("hinge", "full-nordic", "Nordic curl", "hamstrings; glutes calves lower_back", "nordic_strap", 5, "reps", { flags: "knee", home: "glute-bridge", easier: "band-nordic nordic-curl" },
  ["Heels held down, body in one line from knees to head.", "Lower as slowly as you can until your hands are near the floor.", "Pull yourself back up without bending at the hips."], "Your hamstrings doing all of it.");
skill("core", "hollow-tuck", "Hollow hold, knees tucked", "abs; hip_flexors", "", 1, "time", { easier: "dead-bug", harder: "hollow-hold" },
  ["Lie down and press your lower back flat to the floor.", "Lift your shoulders and bring your knees over your hips.", "Hold, breathe, and keep your back glued down."], "The front of your belly, not your neck.");
skill("core", "tuck-l-sit", "L-sit, knees tucked", "abs hip_flexors; triceps front_delts", "", 3, "time", { flags: "wrist elbow", easier: "hollow-hold", harder: "one-leg-l-sit" },
  ["Hands by your hips, on the floor or two sturdy chairs.", "Push down until your hips lift, knees tucked to your chest.", "Shoulders down, arms straight, hold."], "Belly and triceps, with your shoulders pushing down.");
skill("core", "one-leg-l-sit", "L-sit, one leg out", "abs hip_flexors; triceps quads", "", 3, "time", { side: 1, flags: "wrist elbow", easier: "tuck-l-sit", harder: "l-sit" },
  ["Start from your tucked hold.", "Stretch one leg out straight and keep the other tucked.", "Hips stay off the floor the whole time."], "Belly and the front of the straight leg.");
skill("core", "l-sit", "L-sit", "abs hip_flexors; triceps quads", "", 4, "time", { flags: "wrist elbow", easier: "one-leg-l-sit", harder: "tuck-dragon-flag" },
  ["Push down hard, shoulders away from your ears.", "Both legs straight out in front, toes pointed.", "Hold while your hips stay up and your legs stay level."], "Everything in front, from ribs to knees.");
skill("core", "tuck-dragon-flag", "Dragon flag, knees tucked, lowering only", "abs; lats hip_flexors obliques", "bench", 4, "reps", { flags: "lower_back neck", home: "hollow-hold", easier: "hollow-hold", harder: "one-leg-dragon-flag" },
  ["Lie on a bench and hold it firmly behind your head.", "Roll up onto your upper back with your knees tucked.", "Take five seconds to lower. Your lower back doesn't arch."], "Your whole belly, holding you straight.");
skill("core", "one-leg-dragon-flag", "Dragon flag, one leg out", "abs; lats hip_flexors glutes", "bench", 5, "reps", { flags: "lower_back neck", home: "hollow-hold", easier: "tuck-dragon-flag", harder: "dragon-flag" },
  ["Up on your upper back, one leg long, the other tucked.", "Lower as one piece until you're just above the bench.", "Lift back up the same way. Swap legs on the next set."], "Your belly, with your glutes keeping the line.");
skill("core", "dragon-flag", "Dragon flag", "abs; lats hip_flexors glutes", "bench", 5, "reps", { flags: "lower_back neck", home: "hollow-hold", easier: "one-leg-dragon-flag" },
  ["Hold the bench behind your head, body straight, up on your shoulders.", "Lower as one stiff line until you're just above the bench.", "Lift back up without bending at the hips."], "Every bit of your trunk at once.");
skill("mobility", "supported-deep-squat", "Deep squat, holding on", "adductors quads; glutes calves", "", 1, "time", { rest: "pump", range: "builds", flags: "knee hip", harder: "deep-squat" },
  ["Hold a door frame or something that won't move.", "Sit all the way down, heels flat, knees over your toes.", "Stay there, breathe slowly and let your hips sink."], "Hips and ankles opening up.");
skill("mobility", "deep-squat", "Deep squat hold", "adductors quads; glutes calves lower_back", "", 2, "time", { rest: "pump", range: "builds", flags: "knee hip ankle", easier: "supported-deep-squat", harder: "deep-squat-overhead" },
  ["Feet a bit wider than your hips, toes turned out slightly.", "Sit right down with your heels flat and your chest up.", "Stay and breathe. Shift side to side if it helps."], "Hips and ankles, with your back long.");
skill("mobility", "deep-squat-overhead", "Deep squat, arms overhead", "upper_back adductors; quads front_delts calves", "", 3, "time", { rest: "pump", range: "builds", flags: "knee hip ankle shoulder", easier: "deep-squat", harder: "raised-bridge" },
  ["Sit into your deep squat, heels flat.", "Reach both arms overhead, next to your ears.", "Keep your chest tall and breathe."], "Your upper back working to keep you tall.");
skill("mobility", "raised-bridge", "Bridge, hands on a step", "glutes upper_back; quads triceps front_delts", "step", 3, "time", { rest: "assist", range: "builds", flags: "wrist shoulder lower_back", easier: "deep-squat-overhead", harder: "full-bridge" },
  ["Lie back with your hands on a low step behind your shoulders.", "Push through hands and feet and lift your hips high.", "Open your shoulders first, not your lower back. Come down slowly."], "Shoulders and upper back opening, glutes working.");
skill("mobility", "full-bridge", "Full bridge", "glutes upper_back; quads triceps front_delts", "", 4, "time", { rest: "assist", range: "builds", flags: "wrist shoulder lower_back neck", easier: "raised-bridge", harder: "long-bridge" },
  ["Lie down, feet flat, hands by your ears, fingers towards your feet.", "Push up, then press your chest towards the wall behind you.", "Breathe, then lower slowly with your chin tucked."], "A long stretch across your chest and shoulders.");
skill("mobility", "long-bridge", "Full bridge, straight arms", "upper_back glutes; quads triceps front_delts", "", 5, "time", { rest: "assist", range: "builds", flags: "wrist shoulder lower_back neck", easier: "full-bridge" },
  ["Push up into your full bridge.", "Straighten your arms and walk your feet out a little.", "Feel it across your chest and shoulders, never as a pinch in your back."], "Chest and shoulders wide open.");

// ---- the big barbell lifts
add("squat", "front-squat", "Front squat", "quads; glutes upper_back abs adductors", "barbell rack", 3, "load", { step: 2.5, start: ["squat", .8], rest: "heavy", range: "builds", needs: "squat ankle", flags: "knee ankle wrist", home: "goblet-squat", easier: "goblet-squat" },
  ["Bar on the front of your shoulders, arms folded over it, elbows up.", "Sit straight down between your knees, chest tall.", "Drive up and keep your elbows pointing forward."], "The front of your thighs, and your upper back holding you tall.");
add("squat", "pause-squat", "Pause squat", "quads glutes; adductors hamstrings lower_back abs", "barbell rack", 3, "load", { step: 2.5, start: ["squat", .85], rest: "heavy", range: "builds", needs: "squat ankle", flags: "knee lower_back hip ankle", home: "goblet-squat", easier: "barbell-squat goblet-squat" },
  ["Set up and lower just like your barbell squat.", "Wait at the bottom for a slow count of two. Stay tight.", "Drive straight up, with no bounce."], "Thighs and glutes, pushing from a standstill.");
add("hinge", "sumo-deadlift", "Sumo deadlift", "glutes quads adductors; hamstrings lower_back upper_back forearms", "barbell plates", 3, "load", { step: 2.5, start: ["hinge", 1], rest: "heavy", flags: "lower_back hip", home: "db-rdl single-leg-rdl", easier: "trap-bar-deadlift romanian-deadlift" },
  ["Feet wide, toes out, hands inside your knees.", "Chest up, knees out over your toes, brace.", "Push the floor apart and stand tall. Lower with control."], "Inner thighs and glutes, with your back more upright.");
add("hinge", "trap-bar-deadlift", "Trap-bar deadlift", "glutes quads; hamstrings lower_back traps forearms", "trap_bar plates", 2, "load", { step: 2.5, start: ["hinge", 1.05], rest: "heavy", flags: "lower_back", home: "db-rdl split-squat", easier: "db-rdl", harder: "deadlift" },
  ["Stand in the middle of the bar, hands level with your ankles.", "Hips down, chest up, arms long, brace.", "Push the floor away and stand tall."], "Legs and glutes sharing the work, back held flat.");
add("push", "close-grip-bench", "Close-grip bench press", "triceps chest; front_delts", "barbell bench rack", 2, "load", { step: 2.5, start: ["push", .85], rest: "compound", flags: "shoulder wrist elbow", home: "diamond-push-up db-floor-press", easier: "db-bench rope-pushdown" },
  ["Hands just inside shoulder width, wrists straight.", "Lower to the bottom of your chest, elbows close to you.", "Press up until your arms are straight."], "The back of your arms, with your chest helping.");
add("overhead", "push-press", "Push press", "front_delts side_delts; triceps traps quads glutes", "barbell rack", 3, "load", { step: 2.5, start: ["overhead", 1.2], rest: "heavy", needs: "shoulder", flags: "shoulder neck wrist knee", home: "overhead-press pike-push-up", easier: "barbell-press overhead-press" },
  ["Bar on your upper chest, heels down, brace.", "Dip your knees a few inches, then drive up hard.", "Finish the press overhead. Bring it back down softly."], "Legs starting it, shoulders finishing it.");
add("pull", "dead-stop-row", "Dead-stop barbell row", "upper_back lats; rear_delts biceps lower_back hamstrings forearms", "barbell plates", 3, "load", { step: 2.5, start: ["pull", .9], rest: "heavy", needs: "hip_hinge", flags: "lower_back", home: "one-arm-row db-row", easier: "barbell-row chest-supported-row" },
  ["Back level and flat, bar on the floor under your chest.", "Pull it fast to your lower chest. Your back stays still.", "Put it right back on the floor. Every rep starts from rest."], "The middle of your back, pulling from nothing.");

// ---- dumbbells, cables and machines
add("overhead", "rotating-press", "Rotating dumbbell press", "front_delts side_delts; triceps traps", "dumbbells", 2, "load", { hand: 1, step: 2, start: ["overhead", .42], rest: "compound", needs: "shoulder", flags: "shoulder", home: "pike-push-up", easier: "overhead-press lateral-raise" },
  ["Start with your palms facing you, in front of your shoulders.", "Turn your palms forward as you press up.", "Reverse it slowly on the way down."], "The whole front and side of your shoulders.");
add("push", "machine-chest-press", "Machine chest press", "chest triceps; front_delts", "chest_press", 1, "load", { step: 2.5, start: ["push", .9], rest: "compound", home: "push-up counter-push-up", harder: "db-bench" },
  ["Set the seat so the handles line up with mid-chest.", "Shoulder blades back. Press until your arms are straight.", "Let it back slowly until your chest stretches."], "Across your chest, with nothing to balance.");
add("overhead", "machine-shoulder-press", "Machine shoulder press", "front_delts side_delts; triceps", "shoulder_press", 1, "load", { step: 2.5, start: ["overhead", .95], rest: "compound", flags: "shoulder", home: "overhead-press pike-push-up", harder: "overhead-press" },
  ["Set the seat so the handles start level with your ears.", "Back against the pad. Press up without shrugging.", "Lower slowly until your hands are by your ears."], "Your shoulders, with your back supported.");
add("overhead", "landmine-press", "Landmine press", "front_delts chest; triceps abs obliques", "landmine", 2, "load", { side: 1, step: 2.5, start: ["overhead", .55], rest: "compound", home: "overhead-press decline-push-up", harder: "overhead-press" },
  ["Hold the end of the bar at your shoulder, one foot back.", "Press up and away. Let your shoulder blade move.", "Lower slowly to your shoulder. Don't twist."], "The front of your shoulder, with your middle keeping you square.");
add("pull", "assisted-pull-up", "Assisted pull-up", "lats biceps; upper_back rear_delts forearms", "assisted_pull_up", 1, "reps", { rest: "compound", home: "one-arm-row band-row", easier: "lat-pulldown", harder: "pull-up-lowering neutral-grip-pull-up" },
  ["Set enough help for 5 to 12 good reps. Less help is harder.", "Kneel on the pad and hang until your arms are straight.", "Pull your chest up to the bar, then lower slowly."], "The sides of your back, elbows driving down.");
add("isolation", "straight-arm-pulldown", "Straight-arm pulldown", "lats; triceps upper_back abs", "cable", 1, "load", { step: 2.5, start: ["pull", .45], range: "builds", home: "one-arm-row", harder: "lat-pulldown" },
  ["Step back, lean forward a little, arms long in front.", "Sweep the bar down to your thighs with straight arms.", "Let it rise slowly until you feel a stretch."], "Down the sides of your back, not your arms.");
add("hinge", "good-morning", "Good morning", "hamstrings lower_back; glutes upper_back", "barbell rack", 3, "load", { step: 2.5, start: ["hinge", .45], rest: "compound", range: "builds", needs: "hip_hinge", flags: "lower_back", home: "db-rdl", easier: "romanian-deadlift back-extension" },
  ["Bar on your upper back, soft knees. Start very light.", "Push your hips back until your back is nearly level.", "Squeeze your glutes and stand. Your back stays flat."], "Hamstrings stretching, lower back holding firm.");
add("hinge", "back-extension", "Back extension", "lower_back glutes; hamstrings", "back_extension", 1, "load", { step: 2.5, start: ["hinge", .1, 0], rest: "assist", flags: "lower_back", home: "glute-bridge bird-dog", easier: "glute-bridge bird-dog", harder: "good-morning" },
  ["Pad just below your hip bones, so you can bend freely.", "Lower slowly with a flat back.", "Come up until you're one straight line. No further."], "Lower back and glutes, working together.");
add("hinge", "kettlebell-swing", "Kettlebell swing", "glutes hamstrings; lower_back abs upper_back forearms", "kettlebells", 2, "load", { step: 4, start: ["hinge", .2], rest: "compound", needs: "hip_hinge", flags: "lower_back", home: "db-rdl glute-bridge", easier: "db-rdl" },
  ["Hinge, and swing the bell back between your legs.", "Snap your hips forward. Your arms just go along.", "Let it float to chest height, then hinge as it falls."], "Glutes and hamstrings, in short sharp bursts.");
add("single_leg", "reverse-lunge", "Reverse lunge", "quads glutes; hamstrings adductors calves", "dumbbells", 1, "load", { side: 1, hand: 1, step: 2, start: ["squat", .18], rest: "compound", range: "builds", flags: "knee", bag: 1, easier: "split-squat", harder: "walking-lunge rfess" },
  ["Stand tall, then step one foot straight back.", "Drop your back knee towards the floor, front heel down.", "Push through the front heel to stand back up."], "The front leg doing the work, glute included.");
add("squat", "belt-squat", "Belt squat", "quads glutes; adductors", "belt_squat", 2, "load", { step: 5, start: ["squat", 1], rest: "compound", range: "builds", flags: "knee hip", home: "goblet-squat", easier: "goblet-squat leg-press" },
  ["Belt low on your hips, feet shoulder width.", "Sit down deep and stay upright. Hold the handles lightly.", "Drive up through your whole foot."], "Thighs and glutes, with nothing pressing on your back.");

// ---- arms, shoulders, calves and core
add("isolation", "pec-deck", "Pec deck", "chest; front_delts", "pec_deck", 1, "load", { step: 2.5, start: ["push", .65], range: "builds", flags: "shoulder", home: "wide-push-up" },
  ["Set the seat so your hands are level with your chest.", "Keep a small bend in your elbows and squeeze together.", "Open slowly until you feel a stretch, no further."], "The chest, stretched then squeezed.");
add("isolation", "reverse-pec-deck", "Reverse pec deck", "rear_delts; upper_back traps", "pec_deck", 1, "load", { step: 2.5, start: ["overhead", .55], home: "band-pull-apart wall-angels" },
  ["Face the pad with your arms straight out in front.", "Sweep your arms out to the sides, elbows soft.", "Pause, then let them come forward slowly."], "The back of your shoulders.");
add("isolation", "cable-lateral-raise", "Cable lateral raise", "side_delts; traps", "cable", 1, "load", { side: 1, step: 2.5, start: ["overhead", .2], flags: "shoulder", home: "lateral-raise" },
  ["Stand side-on, with the cable running across your body.", "Raise your arm out to shoulder height, elbow soft.", "Lower slowly and don't let the weight rest."], "The side of your shoulder, the whole way down.");
add("isolation", "barbell-curl", "Barbell curl", "biceps; forearms", "barbell", 1, "load", { step: 2.5, start: ["pull", .5], flags: "elbow wrist", home: "dumbbell-curl" },
  ["Hands shoulder width, elbows by your sides.", "Curl up without swinging your hips.", "Lower for about 3 seconds."], "The front of your upper arms.");
add("isolation", "incline-curl", "Incline dumbbell curl", "biceps; forearms", "dumbbells incline_bench", 2, "load", { hand: 1, step: 1, start: ["pull", .24], range: "builds", flags: "elbow shoulder", home: "dumbbell-curl", easier: "dumbbell-curl" },
  ["Lie back on a high incline, arms hanging straight down.", "Curl up with your elbows staying behind you.", "Lower until your arms are straight and feel the stretch."], "A long stretch, high in your biceps.");
add("isolation", "cable-curl", "Cable curl", "biceps; forearms", "cable", 1, "load", { step: 2.5, start: ["pull", .5], flags: "elbow", home: "dumbbell-curl" },
  ["Stand a step back from the low pulley.", "Curl the bar up with your elbows still.", "Lower slowly. The cable keeps pulling the whole way."], "Your biceps, with no easy part.");
add("isolation", "wrist-curl", "Wrist curl", "forearms; ", "dumbbells", 1, "load", { hand: 1, step: 1, start: ["pull", .18], flags: "wrist", home: "farmers-carry" },
  ["Rest your forearms on your thighs, palms up.", "Let the weights roll down towards your fingers.", "Curl your wrists up and pause."], "The inside of your forearms.");
add("isolation", "standing-calf-machine", "Standing machine calf raise", "calves; ", "calf_machine", 1, "load", { step: 5, start: ["squat", 1], range: "builds", flags: "ankle", home: "single-leg-calf-raise", easier: "calf-raise" },
  ["Shoulders under the pads, balls of your feet on the block.", "Drop your heels and stretch for 2 seconds.", "Rise as high as you can and squeeze."], "High up in your calves.");
add("isolation", "hip-abduction", "Hip abduction machine", "glutes; ", "hip_machine", 1, "load", { step: 5, start: ["squat", .6], flags: "hip", home: "banded-side-walk glute-bridge" },
  ["Sit tall with the pads on the outside of your knees.", "Push your knees apart as far as they go.", "Pause, then let them back slowly."], "The sides of your hips.");
add("isolation", "hip-adduction", "Hip adduction machine", "adductors; ", "hip_machine", 1, "load", { step: 5, start: ["squat", .6], range: "builds", flags: "hip", home: "goblet-squat cossack-squat", harder: "copenhagen-plank" },
  ["Start as wide as is comfortable, pads inside your knees.", "Squeeze your knees together and pause.", "Open slowly for about 3 seconds."], "Your inner thighs.");
add("core", "cable-crunch", "Cable crunch", "abs; obliques hip_flexors", "cable", 2, "load", { step: 2.5, start: ["pull", .6], rest: "assist", home: "hollow-hold dead-bug", easier: "dead-bug", harder: "hanging-knee-raise" },
  ["Kneel under the cable with the rope by your ears.", "Curl your ribs down towards your hips. Hips stay still.", "Uncurl slowly until you're tall again."], "Your belly shortening, not your arms pulling.");
add("core", "anti-rotation-press", "Anti-rotation cable press", "abs obliques; glutes front_delts", "cable", 1, "load", { side: 1, step: 2.5, start: ["pull", .25], rest: "assist", home: "side-plank dead-bug", easier: "dead-bug", harder: "suitcase-carry" },
  ["Stand side-on to the cable, hands at your chest.", "Press straight out. Don't let it turn you.", "Hold for two seconds, then bring it back in."], "The sides of your middle, refusing to twist.");

// ---- bodyweight strength
add("push", "archer-push-up", "Archer push-up", "chest triceps; front_delts abs", "", 4, "reps", { side: 1, rest: "compound", flags: "wrist shoulder", easier: "diamond-push-up decline-push-up" },
  ["Hands wide, fingers turned out a little.", "Lower towards one hand. The other arm stays straight.", "Push back to the middle. Do all of one side first."], "One side of your chest doing nearly all of it.");
add("push", "leaning-push-up", "Leaning push-up", "front_delts chest; triceps abs", "", 4, "reps", { rest: "compound", flags: "wrist shoulder", easier: "decline-push-up pike-push-up" },
  ["Hands by your waist, fingers turned out.", "Lean forward until your shoulders are past your hands.", "Lower and push, keeping the lean the whole time."], "The front of your shoulders.");
add("push", "ring-dip", "Ring dip", "chest triceps; front_delts abs", "rings", 4, "reps", { rest: "compound", range: "builds", needs: "shoulder", flags: "shoulder elbow wrist", home: "chair-dip diamond-push-up", easier: "weighted-dip chair-dip" },
  ["Arms straight, rings close to you. Be still first.", "Lower until your shoulders are level with your elbows.", "Push up and turn the rings out at the top."], "Chest and triceps, and everything else keeping you still.");
add("core", "hanging-leg-raise", "Hanging leg raise", "abs hip_flexors; forearms lats", "pull_up_bar", 3, "reps", { rest: "assist", home: "hollow-hold", easier: "hanging-knee-raise hollow-hold", harder: "tuck-l-sit" },
  ["Hang with your shoulders pulled down a little.", "Lift straight legs to hip height or higher. No swinging.", "Lower for 3 seconds."], "Low in your belly and the front of your hips.");

// ---- range
add("push", "deficit-push-up", "Deep push-up", "chest triceps; front_delts abs", "", 3, "reps", { rest: "compound", range: "builds", needs: "shoulder", flags: "wrist shoulder", easier: "push-up", harder: "archer-push-up" },
  ["Hands on two thick books or a pair of handles.", "Lower your chest past your hands, as far as feels good.", "Push up in one straight line."], "Your chest, stretched further than usual.");
add("mobility", "pancake-good-morning", "Pancake good morning", "adductors hamstrings; lower_back", "", 3, "reps", { rest: "pump", range: "builds", flags: "hip lower_back", easier: "hamstring-stretch" },
  ["Sit with your legs wide and your toes up.", "Tip forward from your hips with a long back.", "Come back up using your legs, not your arms."], "Inner thighs and hamstrings, stretching and working.");

// ---- home, bands and carries
add("push", "band-chest-press", "Band chest press", "chest triceps; front_delts", "long_band", 1, "reps", { rest: "compound", home: "counter-push-up push-up", harder: "push-up db-floor-press" },
  ["Band round your back, under your arms, an end in each hand.", "Press forward until your arms are straight.", "Come back slowly. Don't let it snap."], "Your chest, hardest at the end.");
add("squat", "backpack-squat", "Backpack squat", "quads glutes; hamstrings adductors abs", "backpack", 1, "load", { step: 1, start: ["squat", .25], rest: "compound", range: "builds", flags: "knee hip", easier: "bodyweight-squat", harder: "goblet-squat split-squat" },
  ["Fill a backpack with books and wear it on your front.", "Sit down as deep as you can with your heels flat.", "Stand tall. Add another book when it gets easy."], "Thighs and glutes, with your back tall.");
add("pull", "towel-row", "Towel row", "upper_back lats; rear_delts biceps forearms", "towel", 1, "reps", { rest: "compound", harder: "one-arm-row inverted-row" },
  ["Loop a strong towel round a post or rail that can't move.", "Lean back with straight arms and a straight body.", "Pull your chest to your hands, squeeze, lower slowly."], "Between your shoulder blades, and your grip.");
add("carry", "overhead-carry", "Overhead carry", "front_delts traps; triceps abs upper_back glutes", "dumbbells", 3, "time", { hand: 1, step: 2, start: ["overhead", .35], rest: "assist", needs: "shoulder", flags: "shoulder neck", home: "farmers-carry", easier: "farmers-carry" },
  ["Press the weights up and lock your arms by your ears.", "Ribs down, glutes tight, take short steps.", "Put them down before your back starts to arch."], "Shoulders and middle, keeping it all stacked up.");
add("carry", "bear-crawl", "Bear crawl", "abs front_delts; quads obliques triceps", "", 2, "time", { rest: "assist", flags: "wrist knee", easier: "bird-dog plank" },
  ["Hands and toes down, knees just off the floor.", "Move opposite hand and foot, small steps.", "Keep your back level, as if carrying a cup of tea."], "Your middle, with shoulders and thighs helping.");

const byId = new Map(EXERCISES.map((e) => [e.id, e]));
export const exercise = (id) => byId.get(id) || null;
