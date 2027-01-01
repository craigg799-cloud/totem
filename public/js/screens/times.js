// Today's times, on Eat: the day laid out round when they're up, when they train and when they sleep.
import { $, closeSheet, esc, on, sheet } from "../ui.js";
import { readJSON, writeJSON } from "../keys.js";
import { bedtimes, isTime, keepUp, mins, nightsFor, tomorrowOf, upFor } from "../engine/sleep.js";
import { TRAIN } from "../engine/supplements.js";
import { dayTimes } from "../engine/times.js";
import { dayKind } from "../engine/week.js";
import { recipe } from "../engine/recipes.js";
import { mealsOn } from "../meals.js";
import { now } from "../state.js";

let refresh = () => {}; export const onTimes = (fn) => { refresh = fn; };
// A day somebody could really have: eight to twenty hours from getting up to lights out.
const awake = (up, lights) => { const n = (mins(lights) - mins(up) + 1440) % 1440; return n >= 480 && n <= 1200; };
const upOn = (s, day) => upFor(readJSON("sleep") || {}, s.profile, s.marks, day), when = () => readJSON("supps")?.when || "";
export function timesSection(s) {
  const nights = nightsFor(s.profile, s.marks, s.day); if (nights === "first" || nights === "again") return "";                 // Today has a card of its own for nights
  const up = upOn(s, s.day), head = "<h2>Today's times</h2>"; if (!up) return `<section>${head}<p class="quiet">Meals, training, your last coffee and bed, fitted round your day. Handy on shifts.</p><button class="btn wide" data-act="times-set">Lay out my day</button></section>`;
  const d = dayKind(s), trains = d.kind === "train" || d.kind === "done", slot = trains && TRAIN[when()], lay = (next) => { const b = bedtimes(next, { age: s.person.age, coffee: s.rules.stimulants }); return awake(up, b.lights) ? dayTimes({ up, lights: b.lights, down: b.down, coffee: b.coffee, train: slot ? slot[1] : null, minutes: d.minutes || 45 }) : null; }, plan = mealsOn(s.day);
  const list = lay(upOn(s, tomorrowOf(s.day)) || up) || lay(up); if (!list) return "";                                  // up late today and very early tomorrow: bed goes by today instead
  const t = new Date(), at = t.getHours() * 60 + t.getMinutes(), clock = at < mins(up) - 180 ? at + 1440 : at, next = list.find((x) => x.n > clock), sub = (x) => (x.id === "train" ? d.name || "Done for today" : x.id === "before" ? "Easy to digest, like a banana" : recipe(plan.find((m) => m.slot === x.id)?.recipeId)?.name || "");
  return `<section><div class="between">${head}<button class="text-btn" data-act="times-set">Change</button></div><ol class="times">${list.map((x) => `<li${x === next ? ' class="on"' : ""}><b>${x.at}</b><span>${x === next ? '<span class="sr">Next: </span>' : ""}${esc(x.title)}${sub(x) ? `<small>${esc(sub(x))}</small>` : ""}</span></li>`).join("")}</ol><p class="quiet small">${trains && !slot ? "Tell us when you train and we'll fit it in. " : ""}A rough guide. Half an hour either way makes no odds.</p></section>`;
}
on({
  "times-set": () => { const s = now(), next = tomorrowOf(s.day), field = (id, name, v) => `<label class="field"><span class="field-name">${name}</span><input class="date" type="time" step="300" id="${id}" value="${v}"></label>`, up = upOn(s, s.day);
    sheet(`<h2>Lay out your day</h2>${field("up-today", "Up today at", up || "07:00")}${field("up-next", "Up tomorrow at", upOn(s, next) || up || "07:00")}<fieldset class="group"><legend>I mostly train</legend><div class="chips">${Object.entries(TRAIN).map(([v, [n]]) => `<label class="chip"><input type="radio" name="when" value="${v}"${when() === v ? " checked" : ""}><span>${n}</span></label>`).join("")}</div></fieldset><button class="btn gold wide" data-act="times-save">Save</button>`, { label: "Lay out your day" }); },
  "times-save": () => { const s = now(), a = $("#up-today").value.slice(0, 5), b = $("#up-next").value.slice(0, 5), w = document.querySelector(".sheet [name=when]:checked")?.value; let k = readJSON("sleep") || {}; if (isTime(a)) k = keepUp(k, a, s.profile, s.marks, s.day); if (isTime(b)) k = keepUp(k, b, s.profile, s.marks, tomorrowOf(s.day)); writeJSON("sleep", k); if (w) writeJSON("supps", { ...readJSON("supps"), when: w }); closeSheet(); refresh(); },
});
