// What someone can take, when in the day it goes, and what to leave out. No screens in here.
import { SUPPLEMENTS, supplement } from "../data/supplements.js";
const mins = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
export const TRAIN = { morning: ["Morning", "07:00"], midday: ["Around midday", "12:30"], afternoon: ["Late afternoon", "17:00"], evening: ["Evening", "19:30"] };
export const SLOTS = [["breakfast", "With breakfast"], ["train", "Before training"], ["evening", "With your evening meal"], ["bed", "Before bed"]];      // never more than four
const CUT = 540;                                       // nine hours between caffeine and lights out

// Why they can't have it, or "" when nothing stands in the way. ask: it only needs a word with someone first, and a tick clears it.
export function stopFor(x, { person: p, food = {}, ok = [] }) {
  const has = (f) => p.flags.includes(f), pregnant = has("pregnant") || has("breastfeeding");
  if (x.tier === "C" || x.tier === "D") return { why: "", ask: false };
  if (p.age < 18 && !x.young) return { why: "Food first until you're 18.", ask: false };
  if (pregnant && !x.pregnancy) return { why: "Ask your midwife or pharmacist first.", ask: false };
  if (x.allergens.some((a) => (food.allergens || []).includes(a))) return { why: "You've told us you're allergic to something in it.", ask: false };
  const hit = x.no.find(has); if (hit) return { why: { kidney: "Not with a kidney problem, unless your care team says so.", heart: "Not with a heart condition.", bloodPressure: "Not with high blood pressure.", medicines: "It can clash with your medicine. Ask your pharmacist.", foodHistory: "Real meals come first for you." }[hit], ask: false };
  const diets = food.diets || [], plant = diets.includes("vegan") || (x.diet === "vegetarian" && diets.includes("vegetarian")); if (x.diet && plant) return { why: x.diet === "vegan" ? "It's made from milk." : "It isn't vegetarian.", ask: false };
  if ((x.ask.some(has) || has("medicines")) && !ok.includes(x.id)) return { why: x.ask.some(has) ? "Have a word with your GP or care team first." : "You take regular medicine, so check with your pharmacist first.", ask: true };
  return { why: "", ask: false };
}
// The list someone sees. Folic acid isn't offered to men, and slimming products never appear for anyone who's had a hard time with food.
export const listFor = ({ person: p }) => SUPPLEMENTS.filter((x) => !(x.sex && p.sex && p.sex !== x.sex) && !(x.slim && p.flags.includes("foodHistory")) && !(x.stimulant && p.age < 18));
// The start of how to take it, for a tick on Today: up to the first comma or full stop, but never in the middle of a number like 3.5.
export const firstBit = (x) => x.take.split(/[.,](?=\s|$)/)[0];
// "About 150 mg for you"
export function doseFor(x, kg) { if (!x.perKg || !kg) return ""; const n = Math.min(x.most, Math.max(x.round, Math.round((x.perKg * kg) / x.round) * x.round)); return `${+n.toFixed(1)} ${x.unit}`; }

// Today's list, grouped by time of day. lights: when they'll sleep, or null if we don't know. Nothing with caffeine in it lands within nine hours of that, or on a night shift.
export function scheduleFor({ take = [], when = "", person, food, ok, lights = null, training = true, night = false }) {
  const list = take.map(supplement).filter((x) => x && x.slot && !stopFor(x, { person, food, ok }).why), out = SLOTS.map(([id, name]) => ({ id, name, items: [], not: [] })), at = (id) => out.find((s) => s.id === id), bed = lights ? mins(lights) + (mins(lights) < 720 ? 1440 : 0) : 1365;
  for (const x of list) {
    if (x.slot === "train") { if (!training) continue; const late = x.stimulant && (night || !TRAIN[when] || mins(TRAIN[when][1]) - 45 > bed - CUT); at("train")[late ? "not" : "items"].push(x); continue; }
    at(x.slot).items.push(x);
  }
  return out.filter((s) => s.items.length || s.not.length);
}
