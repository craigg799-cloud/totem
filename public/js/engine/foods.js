// What a food is, what's in it, who can eat it and how to write an amount of it. The rows come from data/foods.js.
import { TABLE } from "../data/foods.js";

const ALLERGEN = { ce: "celery", gl: "gluten", cr: "crustaceans", eg: "eggs", fi: "fish", lu: "lupin", mi: "milk", mo: "molluscs", mu: "mustard", pe: "peanuts", se: "sesame", so: "soya", su: "sulphites", nu: "nuts" };
const KIND_WORDS = { c: "poultry meat", b: "beef red meat", l: "lamb red meat", g: "game red meat", k: "pork meat", f: "fish", s: "shellfish seafood", d: "dairy", r: "dairy", e: "egg", a: "alcohol" };
const codes = (s) => (s.includes("?") ? null : s ? s.split(",").map((c) => ALLERGEN[c]) : []);           // null: nobody has checked, so it counts as a yes
const weight = (g) => (g >= 1000 ? `${+(g / 1000).toFixed(2)} kg` : `${g} g`);
function unit(s) {
  if (!s) return null;
  const [n, ...rest] = s.split(" "), what = rest.join(" "); if (["tsp", "tbsp", "ml"].includes(n)) return { spoon: n, g: +what };
  const [one, many] = what.split("/"); return { g: +n, one, many };
}
// Words the way people type them: small letters, no accents, singular.
export const wordsOf = (s) => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/['’]s?\b/g, "").split(/[^a-z0-9%]+/).filter(Boolean).map((w) => (w.length > 3 && w !== "hummus" && w !== "swiss" ? w.replace(/(ch|sh|ss|x|o)es$/, "$1").replace(/ies$/, "y").replace(/([^s])s$/, "$1") : w).replace(/^yogurt$/, "yoghurt"));

export const FOODS = [], GROUPS = [], AISLES = [];
const BY = new Map();
for (const line of TABLE.split("\n")) {
  const head = line.match(/^\[(.+) > (.+)\]$/); if (head) { FOODS.aisle = head[1]; FOODS.group = head[2]; if (!AISLES.includes(head[1])) AISLES.push(head[1]); if (!GROUPS.includes(head[2])) GROUPS.push(head[2]); continue; }
  const f = line.split("|"); if (f.length < 16) continue;
  const [id, name, kind, contains, may, cost, one, packs, also] = f, [kcal, protein, carbs, fat, fibre, salt] = f.slice(9, 15).map(Number);
  const food = { id, name, kind, aisle: FOODS.aisle, group: FOODS.group, contains: codes(contains), may: codes(may), cost: +cost, unit: unit(one), packs: packs ? packs.split(",").map((p) => { const [, g, pounds, label] = p.match(/^(\d+)(?:@([\d.]+))?(?:=(.+))?$/); return { g: +g, label: label || weight(+g), ...(pounds ? { pounds: +pounds } : {}) }; }) : [], per100: { kcal, protein, carbs, fat, fibre, salt }, code: f[15] };
  food.words = new Set([...wordsOf(name), ...wordsOf(also), ...[...kind].flatMap((k) => wordsOf(KIND_WORDS[k] || ""))]);
  FOODS.push(food); BY.set(id, food);
}
delete FOODS.aisle; delete FOODS.group;
export const food = (id) => BY.get(id);

export const MACROS = ["kcal", "protein", "carbs", "fat", "fibre", "salt"];
export const none = () => ({ kcal: 0, protein: 0, carbs: 0, fat: 0, fibre: 0, salt: 0 });
export const plus = (a, b, n = 1) => ({ kcal: a.kcal + (b.kcal || 0) * n, protein: a.protein + (b.protein || 0) * n, carbs: a.carbs + (b.carbs || 0) * n, fat: a.fat + (b.fat || 0) * n, fibre: a.fibre + (b.fibre || 0) * n, salt: a.salt + (b.salt || 0) * n });          // written out, because the meal planner runs it a hundred thousand times
export const macrosOf = (f, grams) => plus(none(), f.per100, grams / 100);

// Allergies. "May contain" counts as a yes, and so does a food nobody has checked.
export const allergensIn = (f) => (f.contains && f.may ? [...new Set([...f.contains, ...f.may])] : Object.values(ALLERGEN));
export const allergyHit = (f, allergens) => allergens.some((a) => allergensIn(f).includes(a));

// Diets, by what the food is made from. Halal and kosher go by ingredient only: the app can't see a certificate.
const has = (f, kinds) => [...kinds].some((k) => f.kind.includes(k)), MEAT = "cblgk";
const DIET = {
  vegetarian: (f) => !has(f, MEAT + "fsrz"),
  vegan: (f) => f.kind === "p" && !(f.contains || []).some((a) => ["milk", "eggs", "fish", "crustaceans", "molluscs"].includes(a)),
  pescatarian: (f) => !has(f, MEAT + "z"),
  halal: (f) => !has(f, "kazr"),
  kosher: (f) => !has(f, "ksxzar"),
  gluten_free: (f) => !allergensIn(f).includes("gluten"),
  dairy_free: (f) => !(f.contains || ["milk"]).includes("milk"),
};
export const dietOk = (f, diets) => diets.every((d) => DIET[d](f));
// Kosher also keeps meat and dairy apart, so a whole dish has to be looked at together.
export const mixOk = (foods, diets) => !diets.includes("kosher") || !(foods.some((f) => has(f, "cblg")) && foods.some((f) => has(f, "d")));

// "Never serve me" and "another allergy" are typed by hand. Every word of a term has to be in the food: "goat cheese" isn't every cheese.
export const terms = (text) => (Array.isArray(text) ? text : String(text || "").split(/,|\band\b|;|\n/)).map((t) => t.trim()).filter(Boolean);
const named = (f, term) => { const w = wordsOf(term); return w.length > 0 && w.every((x) => f.words.has(x)); };
const OILS = "Oils and spreads";
export const neverHit = (f, never) => terms(never).some((t) => named(f, t) && (f.group !== OILS || wordsOf(t).some((w) => ["oil", "butter", "ghee", "margarine", "mayonnaise", "spread"].includes(w))));   // no olives still leaves olive oil
export const otherHit = (f, other) => terms(other).some((t) => named(f, t));
export const unknownTerms = (text) => terms(text).filter((t) => !FOODS.some((f) => named(f, t)));

// Foods to leave alone, from the health ticks. Pregnancy follows the NHS list, grapefruit changes how some medicines work, and powders are out for kidney problems and under 18.
const POWDERS = ["whey", "soya-protein"], DRINK = ["red-wine", "white-wine", "beer"];
const CARE = { pregnant: ["chicken-liver", "lamb-liver", "blue-cheese", "brie", "goats-cheese", "smoked-salmon", "smoked-trout", "parma-ham", "venison", "tuna-steak", ...DRINK], breastfeeding: DRINK, medicines: ["grapefruit"], kidney: POWDERS, young: [...POWDERS, ...DRINK] };
export const careHit = (f, flags) => flags.some((x) => CARE[x]?.includes(f.id));

// Can this person have this food? a: their answers from onboarding, with their health ticks as flags.
export const allowed = (f, a) => !careHit(f, a.flags || []) && !allergyHit(f, a.allergens || []) && !otherHit(f, a.otherAllergy) && dietOk(f, a.diets || []) && !neverHit(f, a.never || []);

// "2 eggs", "1½ tbsp", "250 ml", "140 g".
const PARTS = [[0, ""], [0.25, "¼"], [0.5, "½"], [0.75, "¾"]];
export function count(n) { const q = Math.max(0.25, Math.round(n * 4) / 4), whole = Math.floor(q); return `${whole || ""}${PARTS.find(([v]) => v === q - whole)[1]}`; }
const grams = (g) => weight(g >= 50 ? Math.round(g / 5) * 5 : Math.max(1, Math.round(g)));
export function amount(f, g) {
  const u = f.unit; if (!u) return grams(g);
  if (u.spoon === "ml") { const ml = g / u.g; return `${ml >= 50 ? Math.round(ml / 10) * 10 : Math.max(5, Math.round(ml / 5) * 5)} ml`; }
  if (u.spoon) { const tsp = (g / u.g) * (u.spoon === "tbsp" ? 3 : 1); return tsp > 18 ? grams(g) : tsp < 0.2 ? "a pinch" : tsp < 2.6 ? `${count(tsp < 1 ? tsp : Math.round(tsp * 2) / 2)} tsp` : `${count(Math.round((tsp / 3) * 2) / 2)} tbsp`; }
  const n = g / u.g, half = Math.max(0.5, Math.round(n * 2) / 2); if (n < 0.3 || (u.g >= 5 && Math.abs(half - n) / n > 0.17)) return grams(g);
  if (u.one === "tin") { const size = f.packs.find((p) => p.g === u.g)?.label || "tin"; return half === 1 ? `1 × ${size}` : half < 1 ? `½ × ${size}` : `${count(half)} × ${size}s`; }
  const many = u.g < 5 ? Math.max(1, Math.round(n)) : half; return `${u.g < 5 ? many : count(many)} ${many > 1 ? u.many : u.one}`;
}
// "2 eggs", not "Eggs, 2 eggs".
export const called = (f, words) => (f.unit?.one && words.match(/[a-z]/i) && wordsOf(f.name).every((w) => wordsOf(words).includes(w)) ? words : `${f.name}, ${words}`);
// The weight to show beside a count, where being roughly right isn't enough: "2 breasts" wants "(320 g)".
export const beside = (f, g) => (f.unit?.one && !["tin", "slice", "egg", "rasher"].includes(f.unit.one) && f.unit.g >= 40 && !/ g$|kg$/.test(amount(f, g)) ? grams(g) : "");
