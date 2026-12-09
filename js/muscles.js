// TOTEM muscle catalogue. Data only, no drawing code: library entries and EXTRAS refer to these ids
// ("muscles": {"main": [...], "helpers": [...]}), so the flat SVG figure (js/bodymap.js) or a future 3D model can both use them.
// area matches the library area chips; view is the best figure view to show the muscle (front or back).
export const MUSCLES = [
 {
  "id": "chest",
  "label": "Chest",
  "desc": "Pecs across the front of the ribs",
  "area": "chest",
  "view": "front"
 },
 {
  "id": "front_delts",
  "label": "Front delts",
  "desc": "Front of the shoulder",
  "area": "shoulders",
  "view": "front"
 },
 {
  "id": "side_delts",
  "label": "Side delts",
  "desc": "Outer cap of the shoulder",
  "area": "shoulders",
  "view": "front"
 },
 {
  "id": "rear_delts",
  "label": "Rear delts",
  "desc": "Back of the shoulder",
  "area": "shoulders",
  "view": "back"
 },
 {
  "id": "biceps",
  "label": "Biceps",
  "desc": "Front of the upper arm",
  "area": "arms",
  "view": "front"
 },
 {
  "id": "triceps",
  "label": "Triceps",
  "desc": "Back of the upper arm",
  "area": "arms",
  "view": "back"
 },
 {
  "id": "forearms",
  "label": "Forearms",
  "desc": "Grip and wrist muscles",
  "area": "arms",
  "view": "front"
 },
 {
  "id": "abs",
  "label": "Abs",
  "desc": "Front of the trunk",
  "area": "core",
  "view": "front"
 },
 {
  "id": "obliques",
  "label": "Obliques",
  "desc": "Sides of the trunk",
  "area": "core",
  "view": "front"
 },
 {
  "id": "traps",
  "label": "Traps",
  "desc": "Neck to mid-back",
  "area": "back",
  "view": "back"
 },
 {
  "id": "upper_back",
  "label": "Mid back",
  "desc": "Between the shoulder blades",
  "area": "back",
  "view": "back"
 },
 {
  "id": "lats",
  "label": "Lats",
  "desc": "Wings of the back",
  "area": "back",
  "view": "back"
 },
 {
  "id": "lower_back",
  "label": "Lower back",
  "desc": "Spinal erectors",
  "area": "back",
  "view": "back"
 },
 {
  "id": "glutes",
  "label": "Glutes",
  "desc": "Seat and hip extensors",
  "area": "legs",
  "view": "back"
 },
 {
  "id": "quads",
  "label": "Quads",
  "desc": "Front of the thigh",
  "area": "legs",
  "view": "front"
 },
 {
  "id": "hamstrings",
  "label": "Hamstrings",
  "desc": "Back of the thigh",
  "area": "legs",
  "view": "back"
 },
 {
  "id": "adductors",
  "label": "Inner thigh",
  "desc": "Adductors",
  "area": "legs",
  "view": "front"
 },
 {
  "id": "hip_flexors",
  "label": "Hip flexors",
  "desc": "Front of the hip crease",
  "area": "legs",
  "view": "front"
 },
 {
  "id": "calves",
  "label": "Calves",
  "desc": "Back of the lower leg",
  "area": "calves",
  "view": "back"
 },
 {
  "id": "shins",
  "label": "Shins",
  "desc": "Tibialis, front of the lower leg",
  "area": "calves",
  "view": "front"
 }
];
