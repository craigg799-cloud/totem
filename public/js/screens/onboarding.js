// The question screens. One idea each, one gold button, and Skip on every one.
import { $, esc, icon, on, onChange } from "../ui.js";
import { SETTINGS } from "../settings.js";
import { getGoal, getProfile } from "../profile.js";
import { ageFrom } from "../dates.js";
import { after, before, finish, latestBody, QUESTIONS, SAVE, setStep, stepNow, STEPS } from "../onboarding.js";
import { arrive, figure, whenReady } from "../figure.js";
import { cmToIn, inToCm, kgToLb, lbToKg, num, typed } from "../units.js";

const radio = (name, value, now, html, cls = "chip") => `<label class="${cls}"><input type="radio" name="${name}" value="${value}"${String(now) === String(value) ? " checked" : ""}><span>${html}</span></label>`;
const box = (name, value, isOn, html, cls = "chip") => `<label class="${cls}"><input type="checkbox" name="${name}" value="${value}"${isOn ? " checked" : ""}><span>${html}</span></label>`;
const group = (legend, inner, hint = "") => `<fieldset class="group"><legend>${legend}</legend>${hint ? `<p class="quiet small">${hint}</p>` : ""}${inner}</fieldset>`;
const field = (name, label, value, unit, extra = "") => `<label class="field"><span class="field-name">${label}</span><span class="field-in"><input name="${name}" inputmode="decimal" autocomplete="off" value="${value ?? ""}" ${extra}><i>${unit}</i></span></label>`;
const chips = (html) => `<div class="chips">${html}</div>`;
export const parts = { radio, box, group, field, chips };

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const METHODS = [["dexa", "DEXA scan"], ["bodpod", "Bod Pod"], ["calipers", "Calipers"], ["scales", "Smart scales"], ["guess", "A guess"]];
export const GOALS = [["big", "Build big", "Size first, muscle everywhere."], ["shape", "Golden Era shape", "Wide shoulders, tight waist, good lines."], ["lean", "Lean down", "Lose fat, keep the muscle."],
  ["strong", "Get strong", "Bigger lifts, done clean."], ["health", "Just get healthier", "Move well, feel better, stay well."]];

// Each screen gives its words, and reads its own fields back when the button is tapped.
export const SCREENS = {
  goal: {
    title: "What are you here for?",
    body: () => `<fieldset class="group"><legend class="sr">Your goal</legend><div class="picks">${GOALS.map(([v, name, sub]) => radio("goal", v, getGoal()?.goal, `<b>${name}</b><small>${sub}</small>`, "pick")).join("")}</div></fieldset><p class="quiet">You can change this any time.</p>`,
    read: (f) => ({ goal: f.get("goal") }),
  },
  about: {
    title: "A few numbers",
    body() {
      const p = getProfile(), [y, m] = (p.born || "-").split("-"), now = new Date().getFullYear();
      return `<p>These are for the sums. They never leave your phone.</p>
        ${group("Month and year you were born", `<div class="pair"><select name="month" aria-label="Month" data-on="born"><option value="">Month</option>${MONTHS.map((n, i) => `<option value="${String(i + 1).padStart(2, "0")}"${+m === i + 1 ? " selected" : ""}>${n}</option>`).join("")}</select>
          <select name="year" aria-label="Year" data-on="born"><option value="">Year</option>${Array.from({ length: 90 }, (_, i) => now - 10 - i).map((n) => `<option${+y === n ? " selected" : ""}>${n}</option>`).join("")}</select></div><div id="age-note" aria-live="polite"></div>`)}
        ${group("Which body formula fits you best?", chips(radio("sex", "female", p.sex, "Female") + radio("sex", "male", p.sex, "Male")), "The formulas were measured on female and male bodies. Pick the closest, or skip it and train without calorie targets.")}
        ${group("Units", chips(radio("units", "metric", p.units, "kg and cm") + radio("units", "imperial", p.units, "lb and feet")))}`;
    },
    read: (f) => ({ born: f.get("year") && f.get("month") ? `${f.get("year")}-${f.get("month")}` : null, sex: f.get("sex"), units: f.get("units") }),
    after: () => ageNote(),
  },
  size: {
    title: "Height and weight",
    body() {
      const p = getProfile(), b = latestBody(), lb = p.units === "imperial", inches = p.heightCm ? Math.round(cmToIn(p.heightCm)) : null;
      return `<div class="pair">${lb ? `<div class="pair tight">${field("ft", "Height", inches && Math.floor(inches / 12), "ft")}${field("inch", "&nbsp;", inches && inches % 12, "in", 'aria-label="Inches"')}</div>` : field("height", "Height", p.heightCm && num(p.heightCm), "cm")}
        ${field("weight", "Weight", b.weightKg && num(lb ? kgToLb(b.weightKg) : b.weightKg), lb ? "lb" : "kg")}</div>
        ${box("hide", "1", p.privacy.hideNumbers, `<b>Hide weight and calories</b><small>Show me habits and strength instead.</small>`, "pick")}`;
    },
    read(f) {
      const lb = getProfile().units === "imperial", w = typed(f.get("weight")), ft = typed(f.get("ft")), inch = typed(f.get("inch"));
      return { heightCm: lb ? (ft == null && inch == null ? null : inToCm((ft || 0) * 12 + (inch || 0))) : typed(f.get("height")), weightKg: w == null ? null : lb ? lbToKg(w) : w, hideNumbers: !!f.get("hide") };
    },
  },
  tape: {
    title: "Get the tape out",
    body() {
      const p = getProfile(), t = latestBody().tapeCm, inch = p.units === "imperial", u = inch ? "in" : "cm", show = (v) => v && num(inch ? cmToIn(v) : v);
      return `<p>One minute with a tape tells ${esc(SETTINGS.name)} more than the scales can. No tape? Skip it and do it later.</p>
        <div class="tape">${field("waist", "Waist", show(t.waist), u)}<p class="quiet small">Halfway between your lowest rib and the top of your hip bone. Breathe out, don't pull in.</p></div>
        <div class="tape">${field("neck", "Neck", show(t.neck), u)}<p class="quiet small">Just below the Adam's apple, tape sloping slightly down at the front.</p></div>
        ${p.sex === "male" ? "" : `<div class="tape">${field("hips", "Hips", show(t.hips), u)}<p class="quiet small">The widest point.</p></div>`}
        <details class="more"${p.bodyFat ? " open" : ""}><summary>I know my body-fat</summary><div class="pair">${field("pct", "Body-fat", p.bodyFat?.pct, "%")}<label class="field"><span class="field-name">Measured by</span><select name="method">${METHODS.map(([v, n]) => `<option value="${v}"${p.bodyFat?.method === v ? " selected" : ""}>${n}</option>`).join("")}</select></label></div></details>`;
    },
    read(f) { const k = getProfile().units === "imperial" ? inToCm : (x) => x, cm = (n) => { const v = typed(f.get(n)); return v == null ? null : k(v); }, pct = typed(f.get("pct")); return { waist: cm("waist"), neck: cm("neck"), hips: cm("hips"), bodyFat: pct == null ? null : { pct, method: f.get("method") } }; },
  },
  training: {
    title: "How do you train?",
    body() {
      const t = getProfile().training, lb = getProfile().units === "imperial", show = (l, k) => l && num(k === "kg" && lb ? kgToLb(l.kg) : l[k]);
      return `${group("Lifting for", chips([["new", "New to it"], ["under1", "Under a year"], ["1to3", "1 to 3 years"], ["3plus", "3 years or more"]].map(([v, n]) => radio("experience", v, t.experience, n)).join("")))}
        ${group("Days a week", chips([2, 3, 4, 5, 6].map((n) => radio("days", n, t.days, n)).join("")))}
        ${group("Time each day", chips([20, 40, 60, 90].map((n) => radio("minutes", n, t.minutes, `${n} min`)).join("")))}
        ${group("Where", chips([["gym", "Full gym"], ["home", "Dumbbells at home"], ["bar", "Bar, rings or parallettes"], ["none", "Nothing yet"]].map(([v, n]) => radio("kit", v, t.kit, n)).join("")))}
        <div class="card" id="known"${["1to3", "3plus"].includes(t.experience) ? "" : " hidden"}><h3>Know your lifts?</h3><p class="quiet small">Weight and reps. A rough number is fine. We'll check it in your first two weeks.</p>
          ${["squat", "bench", "deadlift"].map((l) => `<div class="lift-row"><b>${l[0].toUpperCase() + l.slice(1)}</b>${field(l + "-kg", "", show(t.lifts?.[l], "kg"), lb ? "lb" : "kg", `aria-label="${l} weight"`)}${field(l + "-reps", "", show(t.lifts?.[l], "reps"), "reps", `aria-label="${l} reps"`)}</div>`).join("")}</div>`;
    },
    read(f) {
      const lb = getProfile().units === "imperial", lifts = {}, known = ["1to3", "3plus"].includes(f.get("experience"));
      for (const l of ["squat", "bench", "deadlift"]) { const w = typed(f.get(l + "-kg")); lifts[l] = known ? { kg: w == null ? null : lb ? +lbToKg(w).toFixed(2) : w, reps: typed(f.get(l + "-reps")) } : { kg: null, reps: null }; }
      return { experience: f.get("experience"), days: +f.get("days") || null, minutes: +f.get("minutes") || null, kit: f.get("kit"), lifts };
    },
  },
};

function ageNote() {
  const f = new FormData($("#ask")), born = f.get("year") && f.get("month") ? `${f.get("year")}-${f.get("month")}` : null, age = ageFrom(born), note = $("#age-note"); if (!note) return;
  note.innerHTML = age === null ? "" : age < 16 ? `<p class="note">${esc(SETTINGS.name)} is built for 16 and over. Until then, a PE teacher or a club coach is the best place to start.</p>`
    : age < 18 ? `<p class="note">Good age to learn to lift. ${esc(SETTINGS.name)} doesn't set fat-loss diets or push supplements before 18. You'll get strength, skill and plenty of food.</p>` : "";
  $("#go").disabled = age !== null && age < 16;
}

let finished = () => {};
export const onFinish = (fn) => { finished = fn; };
function welcome() {
  return `<section class="welcome"><p class="wordmark">${esc(SETTINGS.name)}</p>${figure("hero", "Two bronze statues, a man and a woman, flexing")}
    <div class="welcome-in"><h1>Earn it.</h1><p>${esc(SETTINGS.name)} builds your training, food and recovery around you. Real muscle, lifted clean. No drugs, no ego. It takes about two minutes, and everything stays on this phone.</p>
    <button class="btn gold wide" data-act="ask-next">Build my plan</button><div class="pair"><button class="btn plain" data-act="ask-skip-all">Skip, let me look around</button><button class="btn plain" data-act="restore-pick">I have a ${esc(SETTINGS.name)} backup</button></div></div></section>`;
}

export function showStep(step = stepNow(), { push = false } = {}) {
  setStep(step); if (push) history.pushState({ step }, ""); document.body.className = step === "welcome" ? "is-welcome" : "is-asking"; const main = $("#main");
  if (step === "welcome") { main.innerHTML = welcome(); whenReady("hero", (cv) => arrive(cv, [{ pose: "proud", turn: -20, tilt: 2, x: -.2, zoom: .9 }, { build: "woman", pose: "proud", turn: 4, tilt: 2, x: .2, zoom: .84 }])); }
  else {
    const s = SCREENS[step], n = QUESTIONS.indexOf(step);
    main.innerHTML = `<header class="ask-top"><button class="icon-btn" data-act="ask-back" aria-label="Back">${icon("back")}</button><div class="dots" role="img" aria-label="Question ${n + 1} of ${QUESTIONS.length}">${QUESTIONS.map((q, i) => `<i class="${i <= n ? "on" : ""}"></i>`).join("")}</div><button class="text-btn" data-act="ask-skip">Skip</button></header>
      <form id="ask" class="ask" novalidate><h1 tabindex="-1">${s.title}</h1>${s.body()}<div id="ask-problem" role="alert"></div></form><div class="ask-foot"><button class="btn gold wide" id="go" data-act="ask-next">Next</button></div>`;
    $("#ask").onsubmit = (e) => { e.preventDefault(); go(); }; s.after?.(); $("#ask h1").focus({ preventScroll: true });
  }
  scrollTo(0, 0);
}

const move = (step) => { const next = after(step); if (next) showStep(next, { push: true }); else { finish(); finished(); } };
function go() {
  const step = stepNow(); if (step === "welcome") return move(step);
  const r = SAVE[step](SCREENS[step].read(new FormData($("#ask"))));
  if (r.tooYoung) return ageNote();
  if (!r.ok) {
    let words = r.problems[0].message; const range = words.match(/^(.+) should be [\d.]+ or (?:more|less)\.$/);       // the limits are in kilos and centimetres
    if (range && getProfile().units === "imperial") words = `${range[1]} doesn't look right. Check the number.`;
    $("#ask-problem").innerHTML = `<p class="note bad">${esc(words)}</p>`; $("#ask-problem").scrollIntoView({ block: "center" }); return; }
  move(step);
}
on({ "ask-next": go, "ask-skip": () => move(stepNow()), "ask-back": () => showStep(before(stepNow())), "ask-skip-all": () => { finish(); finished(); } });
onChange({ born: ageNote });
document.addEventListener("change", (e) => { if (e.target.name === "experience" && $("#known")) $("#known").hidden = !["1to3", "3plus"].includes(e.target.value); });
// the phone's own back button goes back one question
addEventListener("popstate", (e) => { if ($(".ask, .welcome")) showStep(STEPS.includes(e.state?.step) ? e.state.step : "welcome"); });
