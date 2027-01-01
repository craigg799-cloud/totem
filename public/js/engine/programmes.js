// Choosing a programme, and filling its shape with exercises someone can really do.
import { exercise } from "../data/exercises.js";
import { programme } from "../data/programmes.js";
import { kitOf } from "../data/equipment.js";
import { swapsFor, usable } from "../library.js";
import { SAFETY } from "../safety.js";
import { rulesFor } from "./goal.js";
import { barIsFine } from "./loads.js";
import { LEVELS } from "./strength.js";
import { focusSets } from "./track.js";

const BY_DAYS = {                     // one column per level: Beginner, Intermediate, Advanced, Elite
  2: ["foundations", "classic", "classic", "classic"],
  3: ["foundations", "yorkshire", "undulating", "undulating"],
  4: ["upper-lower", "top-set", "volume", "volume"],
  5: ["upper-lower", "proportion", "high-volume", "high-volume"],
  6: ["upper-lower", "push-pull-legs", "high-volume", "high-volume"],
};
// The best fit, whatever it costs. mode is the eating mode: less food means fewer sets.
export function pickProgramme(p, mode) {
  if (rulesFor(p).gentle) return "gentle";                              // until their GP or midwife says yes
  if (p.daysOff >= 28) return "return-ramp";
  if (p.minutes <= 20) return "shift-saver";
  if (p.kit === "bar" || p.kit === "none") return "bar-and-floor";
  if (p.kit === "home" && p.level === "Beginner") return "home-base";
  const days = Math.min(6, Math.max(2, p.days)), skilled = p.level !== "Beginner";
  if (p.age < SAFETY.youngOld.under || p.age >= SAFETY.youngOld.from) return days >= 4 ? "upper-lower" : skilled ? "classic" : "foundations";
  let pick = BY_DAYS[days][LEVELS.indexOf(p.level)];
  if (skilled && p.goal === "strong") pick = days <= 3 ? "yorkshire" : p.level === "Intermediate" ? "top-set" : "power";
  if (skilled && p.goal === "shape" && days >= 4) pick = "proportion";
  if (mode === "deficit" && pick === "high-volume") pick = "volume";
  return pick;
}
// Under-18s and over-65s stay on full-body and upper/lower plans at any level, and anyone told to go gently stays on Gentle.
const STEADY = ["foundations", "home-base", "upper-lower", "shift-saver", "bar-and-floor", "classic", "return-ramp", "gentle"];
export const allowed = (id, p) => (rulesFor(p).gentle ? id === "gentle" : !(p.age < SAFETY.youngOld.under || p.age >= SAFETY.youngOld.from) || STEADY.includes(id));
// Whether their kit and joints leave enough of a programme standing to be worth running.
export const runs = (id, p) => programme(id).sessions.every((s) => fill(s, p).items.length >= (id === "gentle" ? 2 : 3));
// The same person on the free plan. Every lift still moves up, with the same progression rules.
export function freeVersion(id, p) { const g = programme(id); if (g.tier === "free") return id; return p.kit === "home" ? "home-base" : p.days >= 4 ? "upper-lower" : "foundations"; }
export const choosePlan = (p, mode, plus) => { const best = pickProgramme(p, mode); return { id: plus ? best : freeVersion(best, p), best }; };

// Rest between sets, in seconds: build or shape, get strong, lean down or healthier.
const REST = { heavy: [180, 240, 180], compound: [120, 150, 120], pulls: [120, 150, 90], assist: [60, 75, 60], isolation: [75, 90, 60], pump: [45, 60, 45], skill: [150, 150, 120], warmup: [45, 60, 45] };
export function restFor(ex, hi, goal) {
  const big = ["heavy", "compound"].includes(ex.restClass), row = big ? (hi && hi <= 6 && ex.type === "load" ? "heavy" : ["pull", "single_leg"].includes(ex.pattern) ? "pulls" : "compound") : ex.restClass;
  return REST[row][goal === "strong" ? 1 : ["big", "shape"].includes(goal) ? 0 : 2];
}
export const isCompound = (ex) => ["heavy", "compound"].includes(ex.restClass);

const workSeconds = (it) => (it.type === "time" ? it.hi : it.hi * 3.5) * (it.ex.perSide ? 2 : 1);
// Whole minutes, warm-up included.
export const minutesOf = (items, warm = 5) => Math.round(warm + items.reduce((n, it) => n + it.sets * (workSeconds(it) + it.rest) + (it.back ? it.back.sets * (it.back.hi * 3.5 + it.rest) : 0), 0) / 60);

const ORDER = ["squat", "hinge", "single_leg", "push", "overhead", "pull", "core", "carry", "isolation", "mobility"];
function choose(slot, p, have, used) {
  const fits = (e) => e && !used.has(e.id) && usable(e, p, have) && (p.tried?.has(e.id) || barIsFine(e, p, slot.hi)), own = slot.moves.map(exercise);
  return own.find(fits) || swapsFor(slot.moves[0], p, have).find((e) => fits(e) && e.pattern !== "mobility") || null;     // sore joints or odd kit: the closest thing that trains the same muscle
}
// Moves without a weight get harder by changing the move. Top one out and the next one up takes its place, unless it was too much last time.
function graduate(ex, slot, p, have, used, aim) {
  for (let i = 0; i < 6 && aim && !ex.start && ex.pattern !== "mobility" && aim(dose(slot, ex, p)).topped; i++) {
    const up = ex.swaps.harder.map(exercise).find((e) => e && !used.has(e.id) && usable(e, p, have) && e.pattern !== "mobility" && e.muscles.main.some((m) => ex.muscles.main.includes(m)) && (p.tried?.has(e.id) || barIsFine(e, p, slot.hi)) && !p.tooHard?.has(e.id)); if (!up) break; ex = up;
  }
  return ex;
}

// One slot and one exercise, with the sets, reps, rest and safety limits worked out.
export function dose(slot, ex, p, rules = rulesFor(p)) {
  const big = isCompound(ex), own = ex.type !== "load" || ex.start?.bodyweight; let [lo, hi] = slot.secs && ex.type === "time" ? slot.secs : own && ex.dose ? ex.dose : [slot.lo, slot.hi];
  if (ex.type === "load" && !own) { lo = Math.max(lo, rules.minReps); hi = Math.max(hi, lo); }
  const f = SAFETY.failure, minRir = Math.max(slot.minRir, big ? f.compoundMinRir : 0, big && hi <= 3 ? f.tripleMinRir : 0, big ? rules.minRir : 0, p.level === "Beginner" ? 2 : 0);
  return { id: ex.id, ex, type: ex.type, sets: slot.sets, lo, hi, minRir, rest: restFor(ex, hi, p.goal), ...(slot.back && ex.type === "load" && !own ? { back: { ...slot.back, lo: Math.max(slot.back.lo, rules.minReps) } } : {}), ...(slot.focus ? { focus: slot.focus } : {}) };
}

// Makes a session fit: the small stuff at the end goes first, then a set here and there. Three moves always stay.
function trim(items, minutes, focus) {
  for (let i = 0; i < 40 && minutesOf(items) > minutes + 4; i++) {
    const last = items.length > 3 && minutesOf(items.slice(0, -1)) >= minutes - 8 ? items.pop() : null; if (last) continue;
    const big = items.filter((x) => (x.sets > 2 || x.back?.sets > 1) && !focus?.[x.ex.muscles.main[0]]).sort((a, b) => (b.sets + (b.back?.sets || 0)) - (a.sets + (a.back?.sets || 0)))[0];
    if (big) { if (big.back?.sets > 1) big.back = { ...big.back, sets: big.back.sets - 1 }; else big.sets--; } else if (items.length > 3) items.pop(); else for (const x of items) x.rest = Math.max(60, x.rest - 15);
  }
}

// A whole session for this person: the slots in order, as many as their time allows. stage 1 is after the first month of a linear programme.
export function fill(session, p, { stage = 0, week = 1, climb = false, minutes = p.minutes, mode, aim, step, focus } = {}) {
  const rules = rulesFor(p), have = kitOf(p), used = new Set(), items = [];
  const slots = session.slots.map((s) => (stage && s.then ? { ...s, ...s.then } : s));
  for (const [i, raw] of slots.entries()) {
    let sets = raw.sets + (climb && i < Math.min(week, 4) - 1 ? 1 : 0); if (mode === "deficit") sets = Math.min(sets, 3);
    const skill = raw.tree && step?.(raw.tree); if (skill && !used.has(skill.id)) { used.add(skill.id); items.push({ ...skill, slot: i }); continue; }      // on Bar and Floor, the next step on each skill tree
    const pick = choose(raw, p, have, used); if (!pick) continue; const ex = graduate(pick, raw, p, have, used, aim);
    const it = { ...dose({ ...raw, sets: focusSets(sets, ex, focus) }, ex, p, rules), slot: i };
    if (raw.more && minutesOf([...items, it]) > minutes + 2) continue;
    used.add(ex.id); items.push(it);
  }
  if (minutes > 20) trim(items, minutes, focus);
  if (rules.balance && !items.some((x) => x.ex.pattern === "single_leg")) { const ex = ["step-up", "single-leg-rdl", "heel-walk"].map(exercise).find((e) => usable(e, p, have) && !used.has(e.id)); if (ex) items.push({ ...dose({ sets: 2, lo: 8, hi: 10, minRir: 3 }, ex, p, rules), slot: 90 }); }
  const full = { key: session.key, name: session.name, items, minutes: minutesOf(items) };
  return minutes <= 20 && !items.some((x) => x.id === "easy-walk") ? short(full, minutes) : full;
}

// Ten, fifteen or twenty minutes for a rough or busy day. The biggest moves first, one for each half of the body, and it counts the same.
export function short(session, minutes) {
  const n = minutes <= 10 ? 2 : minutes <= 15 ? 3 : 4, sets = minutes >= 20 ? 3 : 2, got = [], kinds = new Set(), group = (it) => (["squat", "hinge", "single_leg"].includes(it.ex.pattern) ? "legs" : ["push", "overhead"].includes(it.ex.pattern) ? "push" : it.ex.pattern);
  const list = [...session.items].sort((a, b) => isCompound(b.ex) - isCompound(a.ex));
  for (const it of list) if (got.length < n && !kinds.has(group(it))) { kinds.add(group(it)); got.push(it); }
  for (const it of list) if (got.length < n && !got.includes(it)) got.push(it);
  const items = got.map((it) => { const { back, ...rest } = it; return { ...rest, sets: Math.min(sets, it.sets), rest: Math.min(it.rest, 60), ...(it.type === "time" ? { hi: Math.min(it.hi, minutes * 30), lo: Math.min(it.lo, minutes * 20) } : {}) }; });
  while (items.length > 2 && minutesOf(items, 2) > minutes) { const big = items.findLast((x) => x.sets > 2); if (big) big.sets--; else items.pop(); }
  if (minutesOf(items, 2) > minutes) for (const it of items) it.rest = Math.min(it.rest, 30);
  return { ...session, items: items.sort((a, b) => ORDER.indexOf(a.ex.pattern) - ORDER.indexOf(b.ex.pattern)), minutes: Math.min(minutes, minutesOf(items, 2)), express: true };
}
