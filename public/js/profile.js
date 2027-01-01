// The one place personal details are kept, and the goal that comes out of them. Nothing here is ever written into code.
import { read, readJSON, write, writeJSON } from "./keys.js";
import { problems } from "./schema.js";

// What the app assumes until someone answers. Skipping every question still gives a working plan from these.
export const blankProfile = () => ({
  id: "profile", version: 1, source: { kind: "user" },
  born: null, sex: null, heightCm: null, units: "metric", bodyFat: null,
  training: { experience: "new", days: 3, minutes: 40, kit: "gym", equipment: [], lifts: {} },
  week: { pattern: "regular", job: "sitting", nights: false, checkInDay: 0, rota: null },
  food: { diets: [], allergens: [], otherAllergy: "", never: [], favourites: [], cuisines: [], cookMinutes: 30, budget: "middle", shop: "", cupboard: [] },
  health: { flags: [], sore: [], cleared: false, gpNote: false },
  privacy: { hideNumbers: false, cycle: false },
});

const isGroup = (v) => v && typeof v === "object" && !Array.isArray(v);
export function merge(base, change) {
  const out = { ...base };
  for (const [k, v] of Object.entries(change || {})) if (v !== undefined) out[k] = isGroup(v) && isGroup(base?.[k]) ? merge(base[k], v) : v;
  return out;
}
const at = (o, path) => path.reduce((x, k) => x?.[k], o);

// A damaged answer goes back to its starting value. The rest of the profile is kept.
function mend(p) {
  const clean = blankProfile();
  for (let i = 0; i < 40; i++) {
    const bad = problems("totem:profile", p); if (!bad.length) return p;
    let path = bad[0].path.split(".");
    while (path.length > 1 && at(clean, path) === undefined) path = path.slice(0, -1);          // the nearest part that has a starting value
    const home = at(p, path.slice(0, -1)), key = path[path.length - 1], start = at(clean, path);
    if (!home) return clean;
    if (start === undefined) delete home[key]; else home[key] = structuredClone(start);
  }
  return clean;
}

// Always a whole, usable profile. Never throws, whatever is on the phone.
export function getProfile() {
  const text = read("profile"); if (text === null) return blankProfile();
  const saved = readJSON("profile"), full = merge(blankProfile(), isGroup(saved) ? saved : {});
  if (isGroup(saved) && !problems("totem:profile", full).length) return full;
  write("profile.damaged", text);                                                               // kept in case it can be rescued by hand
  return mend(full);
}

// Pass only what changed. Nothing is saved unless the whole profile is right afterwards.
export function saveProfile(change) {
  const next = merge(getProfile(), change), bad = problems("totem:profile", next);
  if (bad.length) return { ok: false, problems: bad, profile: getProfile() };
  if (!writeJSON("profile", next)) return { ...NO_ROOM, profile: next };
  return { ok: true, problems: [], profile: next };
}

// The goal and the plan are worked out by the engine, and saved whole or not at all.
const NO_ROOM = { ok: false, problems: [{ path: "", message: "This phone wouldn't save that. Its storage may be full or switched off." }] };
const load = (key) => { const g = readJSON(key); return g && !problems("totem:" + key, g).length ? g : null; };
function save(key, value) { const next = { id: key, version: 1, source: { kind: "engine" }, ...value }, bad = problems("totem:" + key, next); return bad.length ? { ok: false, problems: bad } : writeJSON(key, next) ? { ok: true, problems: [], [key]: next } : NO_ROOM; }
export const getGoal = () => load("goal");
export const saveGoal = (goal) => save("goal", goal);
export const getPlan = () => load("plan");
export const savePlan = (plan) => save("plan", plan);
