// Weight on Progress, and the two forms for adding a weight and the tape. Always optional: nothing here ever asks anyone to step on the scales.
import { $, closeSheet, esc, on, sheet, toast } from "../ui.js";
import { all, drop } from "../log.js";
import { addDays, shortDay, today } from "../dates.js";
import { averages, WEIGH_INS } from "../engine/weight.js";
import { chartBox, drawChart } from "../chart.js";
import { getGoal } from "../profile.js";
import { measure, replan } from "../onboarding.js";
import { checkCare } from "../care.js";
import { now } from "../state.js";
import { showFlags } from "./support.js";
import { cmToIn, inToCm, kgToLb, lbToKg, length, num, typed } from "../units.js";

const say = (kg, u) => (u === "imperial" ? `${num(kgToLb(kg))} lb` : `${num(kg)} kg`), unit = (u) => (u === "imperial" ? "lb" : "kg"), box = (u) => (u === "imperial" ? "in" : "cm");
// The average for every day there's a weigh-in, so the line moves smoothly.
const smooth = (list) => list.map((m) => { const week = list.filter((x) => x.on > addDays(m.on, -7) && x.on <= m.on); return { on: m.on, y: week.reduce((n, x) => n + x.weightKg, 0) / week.length }; });
function trend(avg, u) { const [a, , b] = avg; if (a.n < WEIGH_INS || !b || b.n < WEIGH_INS) return ""; const d = a.kg - b.kg; return Math.abs(d) < 0.15 ? "Steady over two weeks." : `${d < 0 ? "Down" : "Up"} ${say(Math.abs(d), u)} in two weeks.`; }

const recent = (s) => all("measurements").filter((m) => m.weightKg && m.on > addDays(s.day, -182));
export function weightSection(s) {
  if (s.rules.hideNumbers) return ""; const u = s.profile.units, list = recent(s), avg = averages(list, s.day, 4);
  const big = avg[0].n ? `<p class="big">${say(avg[0].kg, u)} <small>${avg[0].n > 1 ? "average this week" : "this week"}</small></p>` : list.length ? `<p class="big">${say(list.at(-1).weightKg, u)} <small>${shortDay(list.at(-1).on)}</small></p>` : "";
  return `<section><h2>Weight</h2>${big}<p class="quiet">${trend(avg, u) || "Three mornings a week is plenty. One number on its own doesn't mean much, so we only go by the average."}</p>${list.length > 3 ? `${chartBox("weight-chart", `Your average weight, ${say(smooth(list)[0].y, u)} on ${shortDay(list[0].on)} and ${say(smooth(list).at(-1).y, u)} on ${shortDay(list.at(-1).on)}`)}<p class="quiet small">The line is your seven-day average. The dots are single days.</p>` : ""}
    <button class="btn wide" data-act="weigh">Add a weight</button>
    ${all("measurements").length ? '<button class="text-btn left" data-act="weigh-list">See or delete the numbers</button>' : ""}</section>`;
}
export function drawWeight(s) { const list = recent(s), u = s.profile.units; if (list.length > 3) drawChart("weight-chart", { line: smooth(list), dots: list.map((m) => ({ on: m.on, y: m.weightKg })), show: (kg) => say(kg, u) }); }

const dateField = `<label class="field"><span class="field-name">Day</span><input class="date" type="date" id="when" ></label>`, when = () => { const v = $("#when")?.value; return v && v <= today() ? v : today(); };
function weigh() {
  const s = now(), u = s.profile.units, last = all("measurements").filter((m) => m.weightKg).at(-1)?.weightKg;
  sheet(`<h2>Add a weight</h2><div class="stepper"><div class="step-in"><button data-act="weigh-by" data-by="-1" aria-label="Less">−</button><input id="kg" inputmode="decimal" autocomplete="off" aria-label="Weight in ${unit(u)}" value="${last ? num(u === "imperial" ? kgToLb(last) : last) : ""}"><button data-act="weigh-by" data-by="1" aria-label="More">+</button></div><small class="quiet">${unit(u)}</small></div>${dateField}<p class="note bad" id="bad" role="alert" hidden></p><button class="btn gold wide" data-act="weigh-save">Save</button><p class="quiet small">First thing, after the loo, before breakfast gives the fairest number.</p>`, { label: "Add a weight" }); $("#when").value = today(); $("#when").max = today();
}
function tape() {
  const s = now(), u = s.profile.units, t = s.body?.tapeCm || {}, f = (k, name) => `<label class="field"><span class="field-name">${name}</span><span class="field-in"><input name="${k}" inputmode="decimal" autocomplete="off" placeholder="${t[k] ? num(u === "imperial" ? cmToIn(t[k]) : t[k]) : ""}"><i>${box(u)}</i></span></label>`;
  sheet(`<h2>Add the tape</h2><p class="quiet">Waist halfway between your lowest rib and your hip bone. Breathe out, don't pull in. Fill in what you've got.</p><div class="pair">${f("waist", "Waist")}${f("neck", "Neck")}</div><div class="pair">${f("hips", "Hips")}${f("chest", "Chest")}</div><details class="more"${["armL", "armR", "thighL", "thighR", "shoulders"].some((k) => t[k]) ? " open" : ""}><summary>Arms, thighs and shoulders</summary><p class="quiet small">Arms hanging loose, thighs at their widest, shoulders round the widest point. Both sides, if you can.</p><div class="pair">${f("armL", "Left arm")}${f("armR", "Right arm")}</div><div class="pair">${f("thighL", "Left thigh")}${f("thighR", "Right thigh")}</div>${f("shoulders", "Shoulders")}</details>${dateField}<p class="note bad" id="bad" role="alert" hidden></p><button class="btn gold wide" data-act="tape-save">Save</button>`, { label: "Add the tape" }); $("#when").value = today(); $("#when").max = today();
}
const no = (text) => { const b = $("#bad"); b.textContent = text; b.hidden = false; }, changed = () => { document.dispatchEvent(new Event("measured")); };
// Someone who skipped the body question gets their food worked out as soon as there's enough to go on.
function saved(r) { if (!r.ok) return no(r.problems[0].message); closeSheet(); if (getGoal()?.mode === "noNumbers") replan(); const c = checkCare(); changed(); if (c.show.length) showFlags(c.show, changed); else toast("Saved."); }
on({
  weigh, tape, "weigh-by": (d) => { const i = $("#kg"), v = typed(i.value); i.value = num((v || 70) + +d.by * 0.1); },
  "weigh-save": () => { const u = now().profile.units, v = typed($("#kg").value), kg = v && (u === "imperial" ? lbToKg(v) : v); if (!v || Number.isNaN(v)) return no("Type a number first."); if (kg < 30 || kg > 300) return no("That doesn't look right. Check the number."); saved(measure({ weightKg: +kg.toFixed(2) }, when())); },
  "tape-save": () => { const u = now().profile.units, out = {}; for (const i of document.querySelectorAll(".sheet [name]")) { const v = typed(i.value); if (v == null) continue; if (Number.isNaN(v)) return no("Numbers only, please."); out[i.name] = +(u === "imperial" ? inToCm(v) : v).toFixed(1); } if (!Object.keys(out).length) return no("Fill in at least one."); if (out.waist && out.neck && out.neck >= out.waist) return no("Your neck can't be bigger than your waist. Check the two numbers."); saved(measure({ tapeCm: out }, when())); },
  "weigh-list": () => { const s = now(), u = s.profile.units; sheet(`<h2>Your numbers</h2>${all("measurements").slice(-60).reverse().map((m) => `<div class="between past-row"><span>${shortDay(m.on)}</span><b>${[m.weightKg && say(m.weightKg, u), m.tapeCm?.waist && `waist ${length(m.tapeCm.waist, u)}`].filter(Boolean).join(", ") || "Tape"}</b><button class="text-btn" data-act="weigh-drop" data-id="${esc(m.id)}">Delete</button></div>`).join("")}`, { label: "Your numbers", kind: "tall" }); },
  "weigh-drop": (d, b) => { drop("measurements", d.id); b.closest(".past-row").remove(); changed(); },
});
