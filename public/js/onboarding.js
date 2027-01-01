// The questions, in order, and what saving each one does. The screens are in screens/onboarding.js.
// Every answer is saved as it's given, so closing the app halfway loses nothing.
import { readJSON, writeJSON } from "./keys.js";
import { all, changes, get, put } from "./log.js";
import { higher, standing } from "./engine/levels.js";
import { skillLevels } from "./engine/skills.js";
import { getGoal, getPlan, getProfile, saveGoal, savePlan, saveProfile } from "./profile.js";
import { addDays, ageFrom, today } from "./dates.js";
import { SAFETY } from "./safety.js";
import { personOf } from "./engine/person.js";
import { goalRecord, makeGoal } from "./engine/goal.js";
import { allowed, choosePlan } from "./engine/programmes.js";
import { hasPlus } from "./plus.js";
import { programme } from "./data/programmes.js";

export const STEPS = ["welcome", "goal", "about", "size", "tape", "training", "week", "food", "health", "result"];
export const QUESTIONS = STEPS.filter((s) => s !== "welcome" && s !== "result");

const saved = () => readJSON("start") || {};
export const isDone = () => saved().done === true;
export const stepNow = () => (STEPS.includes(saved().step) ? saved().step : "welcome");
export const setStep = (step) => writeJSON("start", { ...saved(), step });
export const after = (step) => STEPS[STEPS.indexOf(step) + 1] || null;
export const before = (step) => STEPS[STEPS.indexOf(step) - 1] || null;

// Everything the answers add up to. pick is set when someone chose their own way of eating.
export function workOut(pick) {
  const goal = getGoal()?.goal || "health", p = shownLevel(personOf(getProfile(), goal, latestBody())), answer = makeGoal(p, pick ?? undefined);
  return { person: p, answer, plan: choosePlan(p, answer.mode, hasPlus("programmes")) };
}
// The level they told us, or a higher one the log has shown since.
let seen = { key: "", level: "Beginner" };
export function shownLevel(p) {
  const key = [changes(), p.weight, p.sex, p.age].join(); if (seen.key !== key) { const list = all("measurements").filter((m) => m.weightKg); seen = { key, level: standing(all("sessions"), p, { skills: skillLevels(all("sessions"), p), weightOn: (day) => (list.findLast((m) => m.on <= day) || list[0])?.weightKg }).level }; }
  p.level = higher(p.level, seen.level); return p;
}
export const perWeek = (p) => (p.level === "Beginner" ? Math.min(4, p.days) : p.days);                 // beginners never get more than four lifting days
// Works out the goal and the plan, and saves them. What's been logged is never touched, and the same programme keeps its place in the queue.
// A programme someone picked themselves stays, unless a health tick says to go gently.
export function replan(pick) {
  const { person, answer: first, plan } = workOut(pick), on = today(), old = getPlan(), was = getGoal(), id = old?.picked && allowed(old.programmeId, person) ? old.programmeId : plan.id, same = was?.mode === first.mode && was.targets, learned = (same && was.learnedKcal) || 0;
  const answer = learned ? makeGoal(person, pick ?? undefined, learned) : first;                // what the weekly checks have learned still counts
  saveGoal({ ...goalRecord(answer, person.goal, same ? was.startedOn : on, person.weight), learnedKcal: learned, ...(same && was.pause ? { pause: was.pause } : {}) });
  savePlan({ programmeId: id, best: plan.best, startedOn: old?.programmeId === id ? old.startedOn : on, perWeek: old?.picked && id === old.programmeId ? Math.max(programme(id).days[0], Math.min(programme(id).days.at(-1), perWeek(person))) : perWeek(person), ...(old?.picked && id === old.programmeId ? { picked: true } : {}), ...(old?.focus ? { focus: old.focus, focusOn: old.focusOn } : {}), ...(old?.phase ? { phase: old.phase } : {}) });
}
// Their own choice of how to eat, if they made one, so changing an answer doesn't quietly undo it.
export const ownPick = () => { const g = getGoal(); return g && g.suggested && g.mode !== g.suggested ? g.mode : undefined; };
// Skipping every question still ends here, with a plan that works.
export function finish(pick) { replan(pick); return writeJSON("start", { ...saved(), step: "result", done: true, on: saved().on || today() }); }

const fine = { ok: true, problems: [] }, no = (message, path = "") => ({ ok: false, problems: [{ path, message }] });
const choiceOfGoal = (goal) => saveGoal({ category: "Start now, measure later", mode: "noNumbers", startedOn: today(), ...(getGoal() || {}), goal });

// The newest weigh-in or tape reading, with older ones filling the gaps, so a weigh-in without the tape doesn't lose the waist.
export function latestBody() {
  const out = { tapeCm: {} };
  const list = all("measurements"); for (const m of list) { if (m.weightKg) { out.weightKg = m.weightKg; out.weighedOn = m.on; } if (m.tapeCm) { Object.assign(out.tapeCm, m.tapeCm); out.tapedOn = m.on; } }
  const week = out.weighedOn ? list.filter((m) => m.weightKg && m.on > addDays(out.weighedOn, -7)) : []; if (week.length) out.averageKg = week.reduce((n, m) => n + m.weightKg, 0) / week.length;      // the sums run on this, because one morning on the scales means very little
  return out;
}
export function measure(change, on = today()) {
  const old = get("measurements", on) || { id: on, version: 1, source: { kind: "user" }, on };
  return put("measurements", { ...old, ...change, tapeCm: { ...old.tapeCm, ...change.tapeCm } });
}

// Each takes only what was filled in. A blank is a skip, and a skip is always fine.
export const SAVE = {
  welcome: () => fine,
  goal: ({ goal }) => (goal ? choiceOfGoal(goal) : fine),
  about({ born, sex, units }) {
    if (born && ageFrom(born) !== null && ageFrom(born) < SAFETY.minAge.value) return { ok: false, tooYoung: true, problems: [] };     // and nothing about them is kept
    return saveProfile({ ...(born ? { born } : {}), ...(sex ? { sex } : {}), ...(units ? { units } : {}) });
  },
  size({ heightCm, weightKg, hideNumbers }) {
    const bad = []; if (Number.isNaN(heightCm)) bad.push({ path: "heightCm", message: "Height should be a number." }); if (Number.isNaN(weightKg)) bad.push({ path: "weightKg", message: "Weight should be a number." });
    if (bad.length) return { ok: false, problems: bad };
    const a = saveProfile({ ...(heightCm != null ? { heightCm } : {}), privacy: { hideNumbers: !!hideNumbers } }); if (!a.ok) return a;
    return weightKg != null ? measure({ weightKg }) : fine;
  },
  tape({ waist, neck, hips, bodyFat }) {
    const tapeCm = Object.fromEntries(Object.entries({ waist, neck, hips }).filter(([, v]) => v != null)), sex = getProfile().sex;
    for (const [k, v] of Object.entries(tapeCm)) if (Number.isNaN(v)) return no(`${k[0].toUpperCase() + k.slice(1)} should be a number.`, k);
    if (waist && neck && neck >= waist) return no("Your neck can't be bigger than your waist. Check the two numbers.", "neck");
    if (sex === "female" && waist && hips && neck && waist + hips <= neck) return no("Those numbers don't fit together. Check them once more.", "hips");
    if (bodyFat && Number.isNaN(bodyFat.pct)) return no("Body-fat should be a number.", "pct");
    if (bodyFat) { const r = saveProfile({ bodyFat }); if (!r.ok) return r; }
    return Object.keys(tapeCm).length ? measure({ tapeCm }) : fine;
  },
  training({ experience, days, minutes, kit, lifts }) {
    for (const [name, l] of Object.entries(lifts || {})) { if (Number.isNaN(l.kg) || Number.isNaN(l.reps) || (l.kg == null) !== (l.reps == null)) return no(`Give both the weight and the reps for your ${name}, or leave both empty.`, name); }
    const known = Object.fromEntries(Object.entries(lifts || {}).filter(([, l]) => l.kg != null && l.reps != null));
    return saveProfile({ training: { ...(experience ? { experience } : {}), ...(days ? { days } : {}), ...(minutes ? { minutes } : {}), ...(kit ? { kit } : {}), ...(lifts ? { lifts: known } : {}) } });
  },
  week({ pattern, job, nights, checkInDay, rota }) {
    if (pattern === "shifts" && rota && (!Number.isInteger(rota.on) || !Number.isInteger(rota.off))) return no("Days on and days off should be whole numbers.", "rota");
    return saveProfile({ week: { ...(pattern ? { pattern } : {}), ...(job ? { job } : {}), nights: !!nights && pattern === "shifts", ...(checkInDay != null ? { checkInDay } : {}), rota: pattern === "shifts" ? rota || null : null } });
  },
  food: ({ diets, allergens, otherAllergy, never, cuisines, cookMinutes, budget, shop }) => saveProfile({ food: { ...(diets ? { diets } : {}), ...(allergens ? { allergens } : {}), otherAllergy: (otherAllergy || "").trim().slice(0, 80), never: [...new Set((never || "").split(",").map((x) => x.trim().toLowerCase().slice(0, 40)).filter(Boolean))], ...(cuisines ? { cuisines } : {}), ...(cookMinutes ? { cookMinutes } : {}), ...(budget ? { budget } : {}), shop: shop || "" } }),
  health: ({ flags, sore, cleared }) => saveProfile({ health: { ...(flags ? { flags } : {}), ...(sore ? { sore } : {}), cleared: !!cleared } }),
  result: () => fine,
};
