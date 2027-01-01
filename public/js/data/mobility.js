// Fourteen follow-along mobility sessions. Every move runs on a timer, so the phone can sit on the floor.
// A move is either in the exercise library or in MOVES here. Both have a moving figure: the ones for MOVES are in js/lifts/mobility.js. flags: joints that should leave it out. floor: lying on your back, left out in pregnancy.
export const SOURCE = { kind: "content", ref: "TOTEM mobility", checkedOn: "2027-01-01", reviewer: "physio or coach", checkedBy: "" };
const move = (name, lit, cues, o = {}) => ({ name, lit: lit.split(" "), cues, side: false, flags: [], ...o });
export const MOVES = {
  march: move("Tall march", "hip_flexors quads", ["Stand tall and march on the spot, knees to hip height.", "Swing your arms and land softly."]),
  "ankle-rock": move("Ankle rocks", "calves", ["One foot forward, a hand on the wall.", "Drive that knee over your toes and back. Your heel stays down."], { side: true, flags: ["ankle"] }),
  "calf-stretch": move("Calf stretch", "calves", ["Hands on a wall, one foot back with the heel down.", "Lean in. Halfway through, bend the back knee a little."], { side: true, flags: ["ankle"] }),
  "ankle-circles": move("Ankle circles", "calves", ["Sit or stand with one foot off the floor.", "Slow, big circles. Change direction halfway."], { side: true }),
  "single-leg-balance": move("One-leg balance", "calves glutes", ["Stand on one foot, near something you can hold.", "Soft knee, eyes on one spot."], { side: true, flags: ["ankle"] }),
  "adductor-rock": move("Rock-backs, one leg out", "adductors", ["On all fours, one leg straight out to the side, foot flat.", "Sit your hips back, then come forward. Long back."], { side: true, flags: ["hip", "knee"] }),
  "half-kneel-hip": move("Kneeling hip stretch", "hip_flexors quads", ["One knee down on something soft.", "Tuck your hips under, then ease forward. Stay tall."], { side: true, flags: ["knee"] }),
  "ninety-ninety": move("Side-to-side hips", "glutes adductors", ["Sit with your knees bent and feet wide, hands behind you.", "Drop both knees to one side, then the other."], { flags: ["hip"] }),
  "figure-four": move("Figure-four stretch", "glutes", ["On your back, one ankle across the other knee.", "Pull the lower thigh towards you. Shoulders heavy."], { side: true, flags: ["hip"], floor: true }),
  "standing-quad": move("Standing thigh stretch", "quads hip_flexors", ["Hold on to something and bring one heel up behind you.", "Knees together, hips tucked under."], { side: true, flags: ["knee"] }),
  "hamstring-sweep": move("Hamstring sweeps", "hamstrings", ["One heel out in front, toes up.", "Push your hips back and sweep your hands past that foot. Stand up and swap."]),
  "lying-hamstring": move("Hamstring stretch, lying down", "hamstrings", ["On your back, one leg up with your hands or a towel behind it.", "Straighten the knee until you feel a stretch, never a sting."], { side: true, floor: true }),
  "hinge-drill": move("Hinge practice", "glutes hamstrings", ["Hands on your hips, knees soft.", "Push your hips back as if you're shutting a car door, then stand up and squeeze."]),
  "lunge-turn": move("Lunge and turn", "hip_flexors obliques", ["A long step forward, hands inside your front foot.", "Turn your chest and reach one arm to the ceiling. Follow it with your eyes."], { side: true, flags: ["knee", "wrist", "hip"] }),
  "arm-circles": move("Arm circles", "side_delts front_delts", ["Arms out wide. Small circles, then bigger.", "Change direction halfway."]),
  "shoulder-rolls": move("Shoulder rolls", "traps", ["Arms loose. Roll your shoulders up, back and down.", "Slow and big."]),
  "scap-push-up": move("Shoulder-blade push-ups", "chest upper_back", ["Top of a push-up, or on your knees, arms straight.", "Let your chest sink between your shoulders, then push the floor away."], { flags: ["wrist", "shoulder"] }),
  "open-book": move("Open book", "chest upper_back", ["On your side, knees bent and together, arms out in front.", "Open the top arm right across and follow it with your eyes."], { side: true }),
  "thread-needle": move("Thread the needle", "upper_back rear_delts", ["On all fours, slide one arm under the other.", "Rest that shoulder down and breathe into your back."], { side: true, flags: ["wrist", "shoulder"] }),
  "childs-pose": move("Child's pose", "lats lower_back", ["Knees wide, sit back towards your heels.", "Walk your hands forward and let your chest sink."], { flags: ["knee"] }),
  "roller-back": move("Upper back over a roller", "upper_back", ["A roller or a rolled-up towel across your upper back, hands behind your head.", "Lean back over it, breathe out, move it a little and go again."], { flags: ["neck"], floor: true }),
  "chin-tuck": move("Chin tucks", "traps", ["Sit or stand tall, eyes level.", "Slide your chin straight back, hold for two seconds, let go."], { flags: ["neck"] }),
  "neck-turns": move("Slow neck turns", "traps", ["Look over one shoulder, slowly. Then the other.", "Then one ear towards each shoulder. Don't roll your head back."], { flags: ["neck"] }),
  "knee-rolls": move("Knee rolls", "lower_back obliques", ["On your back, knees bent and together, arms wide.", "Let your knees fall to one side, then the other. Shoulders stay down."], { floor: true }),
  "legs-up": move("Legs up the wall", "hamstrings calves", ["On your back, legs resting up a wall or on a bed.", "Arms out, shoulders heavy. Breathe out for longer than you breathe in."], { floor: true }),
};
// Each move is [name, seconds], per side where it has sides. "a|b" means b stands in when a doesn't suit.
const session = (id, name, minutes, when, moves, o = {}) => ({ id, name, minutes, when, moves, ...o });
export const MOBILITY = [
  session("squat", "Squat day warm-up", 6, "Before squats and leg days", [["march", 45], ["leg-swing", 25], ["ankle-rock|ankle-circles", 30], ["adductor-rock|ninety-ninety", 30], ["supported-deep-squat|hinge-drill", 40], ["bodyweight-squat|glute-bridge", 40]], { before: ["squat", "single_leg"] }),
  session("hinge", "Hinge day warm-up", 5, "Before deadlifts", [["march", 45], ["cat-cow", 40], ["leg-swing", 25], ["hamstring-sweep", 45], ["hinge-drill", 40], ["glute-bridge", 40]], { before: ["hinge"] }),
  session("press", "Press day warm-up", 5, "Before bench and overhead work", [["arm-circles", 40], ["cat-cow", 40], ["wall-angels", 45], ["scap-push-up|shoulder-rolls", 40], ["open-book", 25], ["counter-push-up|arm-circles", 40]], { before: ["push", "overhead"] }),
  session("pull", "Pull day warm-up", 5, "Before rows and pull-ups", [["arm-circles", 40], ["thread-needle|open-book", 30], ["wall-angels", 45], ["hinge-drill", 40], ["dead-hang|childs-pose", 20], ["bird-dog", 25]], { before: ["pull"] }),
  session("full", "Full-body warm-up", 7, "Before any session", [["march", 60], ["cat-cow", 40], ["leg-swing", 25], ["lunge-turn|open-book", 30], ["ankle-rock|ankle-circles", 25], ["wall-angels", 40], ["glute-bridge", 40], ["bodyweight-squat|hinge-drill", 40]]),
  session("morning", "Morning loosen", 5, "Any day, before the kettle boils", [["neck-turns|shoulder-rolls", 40], ["shoulder-rolls", 30], ["cat-cow", 40], ["childs-pose|open-book", 40], ["lunge-turn|open-book", 30], ["hinge-drill", 40]]),
  session("reset", "Five-minute reset", 5, "On a break. No floor needed", [["chin-tuck|shoulder-rolls", 40], ["shoulder-rolls", 30], ["pec-doorway-stretch", 30], ["standing-quad|calf-stretch", 25], ["calf-stretch|ankle-circles", 25], ["hinge-drill", 30]]),
  session("hips", "Hips", 10, "Stiff from sitting, or for deeper squats", [["ninety-ninety|glute-bridge", 60], ["half-kneel-hip|standing-quad", 60], ["adductor-rock|knee-rolls", 45], ["figure-four|open-book", 60], ["supported-deep-squat|glute-bridge", 60], ["glute-bridge", 45], ["childs-pose|cat-cow", 45]], { focus: true }),
  session("ankles", "Ankles", 10, "For deeper squats and steadier feet", [["ankle-rock|ankle-circles", 60], ["calf-stretch|ankle-circles", 60], ["tibialis-raise", 45], ["calf-raise|heel-walk", 45], ["single-leg-balance|ankle-circles", 45], ["supported-deep-squat|hinge-drill", 60], ["heel-walk", 40]], { focus: true }),
  session("shoulders", "Shoulders and upper back", 10, "For desks, driving and overhead work", [["cat-cow", 45], ["thread-needle|open-book", 45], ["open-book", 45], ["wall-angels", 60], ["shoulder-dislocate|arm-circles", 45], ["pec-doorway-stretch", 45], ["roller-back|childs-pose", 60], ["chin-tuck|shoulder-rolls", 40]], { focus: true }),
  session("hamstrings", "Hamstrings", 10, "For tight legs and better hinges", [["leg-swing", 30], ["hinge-drill", 45], ["hamstring-sweep", 60], ["hamstring-stretch", 60], ["lying-hamstring|hamstring-sweep", 60], ["glute-bridge", 45], ["adductor-rock|knee-rolls", 40], ["calf-stretch|ankle-circles", 40]], { focus: true }),
  session("unwind", "After-shift unwind", 8, "Coming off a shift", [["legs-up|childs-pose", 90], ["figure-four|ninety-ninety", 45], ["open-book", 40], ["childs-pose|cat-cow", 60], ["neck-turns|shoulder-rolls", 40], ["knee-rolls|cat-cow", 60]]),
  session("standing", "Standing-shift legs", 8, "After a long day on your feet", [["legs-up|ankle-circles", 120], ["calf-stretch|ankle-circles", 45], ["standing-quad|hamstring-sweep", 40], ["half-kneel-hip|glute-bridge", 40], ["ankle-circles", 20]]),
  session("long", "Long-length strength", 20, "Strength at full stretch. A workout of its own", [["march", 60], ["supported-deep-squat|glute-bridge", 55], ["split-squat|glute-bridge", 55], ["cossack-squat|ninety-ninety", 55], ["hinge-drill", 60], ["counter-push-up|scap-push-up", 60], ["glute-bridge", 55], ["dead-hang|wall-angels", 30]], { rounds: 2, finish: ["childs-pose|cat-cow", 60], focus: true }),
];
export const mobility = (id) => MOBILITY.find((m) => m.id === id) || null;
