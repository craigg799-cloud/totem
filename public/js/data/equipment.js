// Every piece of kit the app knows, and which pieces each answer to "Where do you train?" switches on.
const SOURCE = { kind: "content", ref: "TOTEM equipment list", checkedOn: "2027-01-01" };
const GROUPS = {
  free_weights: ["barbell:Barbell, 20 kg", "barbell_15:Barbell, 15 kg", "technique_bar:Technique bar", "ez_bar:EZ bar", "trap_bar:Trap bar", "plates:Weight plates", "small_plates:Small plates (0.5 to 1.25 kg)", "collars:Collars", "dumbbells:Dumbbells", "adjustable_dumbbells:Adjustable dumbbells", "kettlebells:Kettlebells"],
  benches: ["rack:Squat rack with safety bars", "bench:Flat bench", "incline_bench:Adjustable bench", "preacher_bench:Preacher bench", "back_extension:Back-extension bench", "dip_belt:Dip belt", "lifting_belt:Lifting belt", "straps:Lifting straps", "chalk:Chalk", "box:Plyo box"],
  bodyweight: ["pull_up_bar:Pull-up bar", "doorway_bar:Doorway bar", "dip_bars:Dip bars", "parallettes:Parallettes", "rings:Gymnastic rings", "push_up_handles:Push-up handles", "ab_wheel:Ab wheel"],
  machines: ["cable:Cable station", "lat_pulldown:Lat pulldown", "seated_row:Seated row", "leg_press:Leg press", "hack_squat:Hack squat", "belt_squat:Belt squat", "leg_curl:Leg curl", "leg_extension:Leg extension", "smith:Smith machine", "chest_press:Chest press machine", "shoulder_press:Shoulder press machine", "pec_deck:Pec deck", "calf_machine:Calf raise machine", "hip_machine:Hip abduction and adduction", "assisted_pull_up:Assisted pull-up", "landmine:Landmine", "hip_thrust_machine:Hip thrust machine"],
  bands_mobility: ["long_band:Long loop bands", "mini_band:Mini bands", "light_band:Light pull-apart band", "roller:Foam roller", "massage_ball:Massage ball", "mat:Yoga mat", "block:Yoga block", "slant_board:Slant board", "nordic_strap:Nordic strap", "ankle_strap:Ankle strap"],
  household: ["chair:Sturdy chair", "step:Step or stair", "counter:Kitchen counter", "wall:Wall", "doorway:Doorway", "backpack:Backpack and books", "bottles:Water bottles", "towel:Towel", "broom:Broom handle"],
  cardio: ["treadmill:Treadmill", "bike:Exercise bike", "rower:Rower", "sled:Sled", "rope_skip:Skipping rope", "stair_climber:Stair climber"],
  measuring: ["tape:Tape measure", "scales:Scales", "phone_stand:Phone stand"],
};
// The smallest jump each kind of weight allows, in kilos. Dumbbells go up by 1 under 10 kg, then by 2.
const LOADS = { barbell: { minKg: 20, stepKg: 2.5 }, barbell_15: { minKg: 15, stepKg: 2.5 }, technique_bar: { minKg: 10, stepKg: 2.5 }, ez_bar: { minKg: 10, stepKg: 2.5 }, trap_bar: { minKg: 20, stepKg: 2.5 }, dumbbells: { minKg: 1, stepKg: 2 }, adjustable_dumbbells: { minKg: 2, stepKg: 2 }, kettlebells: { minKg: 4, stepKg: 4 } };

export const EQUIPMENT = Object.entries(GROUPS).flatMap(([group, items]) => items.map((t) => { const [id, name] = t.split(":"); return { id, version: 1, source: SOURCE, name, group, loads: LOADS[id] || null }; }));
export const kitName = (id) => EQUIPMENT.find((e) => e.id === id)?.name || id;

const HOUSE = ["chair", "step", "counter", "wall", "doorway", "backpack", "bottles", "towel", "broom", "mat"];
export const KITS = {
  gym: EQUIPMENT.map((e) => e.id),
  home: [...HOUSE, "dumbbells"],
  bar: [...HOUSE, "pull_up_bar"],
  none: HOUSE,
};
// What they can train with: the set for their answer, plus anything they've ticked since. Rings and a doorway bar both do a pull-up bar's job.
export function kitOf(p) {
  const have = new Set([...(KITS[p.kit] || KITS.gym), ...(p.equipment || [])]);
  if (have.has("rings") || have.has("doorway_bar")) have.add("pull_up_bar");
  if (have.has("rings") || have.has("parallettes")) have.add("dip_bars");
  if (have.has("adjustable_dumbbells")) have.add("dumbbells"); if (have.has("incline_bench")) have.add("bench");
  return have;
}
