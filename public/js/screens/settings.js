// Settings: change any answer, how it looks, and your data.
import { $, closeSheet, esc, icon, on, onChange, sheet } from "../ui.js";
import { read, remove, write } from "../keys.js";
import { SETTINGS } from "../settings.js";
import { NOTICE, TEST } from "../stage.js";
import { getGoal, getProfile, saveProfile } from "../profile.js";
import { latestBody, ownPick, replan } from "../onboarding.js";
import { ageFrom, DAY_NAMES } from "../dates.js";
import { daysSinceBackup } from "../backup.js";
import { kitName } from "../data/equipment.js";
import { height, weight } from "../units.js";
import { undoRow } from "./backup.js";
import { editAnswer, GOALS, JOINTS, TICKS } from "./onboarding.js";
import { join } from "./words.js";
import { deleteEverything } from "../wipe.js";
import { supportSheet } from "./support.js";
import { canSee } from "./plus.js";
import { appVersion } from "./feedback.js";
import { onTesters } from "./testers.js";
import { allowed, setShown, shown, ghost, setGhost } from "./potential.js";
import { healthSettings } from "./health.js";
import { PACK } from "../scan/pack.js";
import { now } from "../state.js";

export const look = () => read("look") || "auto";
export function applyLook() { const l = look(); if (l === "auto") delete document.documentElement.dataset.look; else document.documentElement.dataset.look = l; }
const XP = { new: "New to lifting", under1: "Under a year", "1to3": "1 to 3 years", "3plus": "3 years or more" }, KIT = { gym: "Full gym", home: "Dumbbells at home", bar: "Bar, rings or parallettes", none: "No kit yet" }, WEEK = { regular: "Regular days", shifts: "Shifts", changes: "Different all the time" };

function answers() {
  const p = getProfile(), b = latestBody(), t = b.tapeCm, u = p.units, names = (list, all) => join(all.filter(([v]) => list.includes(v)).map(([, n]) => n)), hide = p.privacy.hideNumbers;
  return [["goal", "Goal", GOALS.find(([v]) => v === getGoal()?.goal)?.[1]], ["about", "About you", [ageFrom(p.born) && `${ageFrom(p.born)}`, p.sex && `${p.sex} formula`, u === "imperial" ? "lb and feet" : "kg and cm"].filter(Boolean).join(", ")],
    ["size", "Height and weight", [p.heightCm && height(p.heightCm, u), b.weightKg && !hide && weight(Math.round(b.weightKg * 10) / 10, u)].filter(Boolean).join(", ")], ["tape", "Tape", hide ? "" : t.waist ? `Waist ${u === "imperial" ? `${Math.round(t.waist / 2.54)} in` : `${t.waist} cm`}` : ""],
    ["training", "Training", `${KIT[p.training.kit]}, ${p.training.days} days, ${p.training.minutes} min. ${XP[p.training.experience]}`], ["week", "Your week", `${WEEK[p.week.pattern]}. Check-in on ${DAY_NAMES[p.week.checkInDay]}`],
    ["food", "Food", [p.food.diets.length ? join(p.food.diets.map((d) => d.replace("_", "-"))) : "Everything", p.food.allergens.length ? `no ${join(p.food.allergens)}` : ""].filter(Boolean).join(", ")], ["health", "Health and sore spots", [names(p.health.flags, TICKS), names(p.health.sore, JOINTS)].filter(Boolean).join(". ") || "Nothing ticked"]];
}
const EXTRA = ["bench", "incline_bench", "barbell", "rack", "plates", "ez_bar", "kettlebells", "doorway_bar", "dip_bars", "rings", "parallettes", "long_band", "light_band", "mini_band", "box", "nordic_strap"];
// The privacy note, in full. Every line is something the app really does, and the tests hold it to them.
export const PRIVACY = ["Everything you log lives on this phone. There's no account, and we can't see it.", PACK ? "No pictures are ever saved or sent. The posture scan uses your camera live, on this phone, and keeps only the numbers." : "No pictures are ever saved or sent. This version doesn't use your camera at all.", "There are no ads, no trackers and no analytics.",
  "The company that hosts the app sees the usual web address records when you download or update it, like any website.", "We only receive something when you choose to send it, like feedback.", "Because we don't have a copy, we can't get your data back if you lose your phone. Save a backup now and then.", "You can delete everything at any time in Settings."];
function privacy() { sheet(`<h2>Your data stays with you</h2><ul class="dotted">${PRIVACY.map((l) => `<li>${esc(l)}</li>`).join("")}</ul><a class="btn plain wide" href="privacy.html">Read the full page</a>`, { label: "Privacy" }); }
// Names and links the licences ask for. The links open in the browser: the app itself never connects to them.
function sources() {
  const link = (to, words) => `<a href="${to}" target="_blank" rel="noopener noreferrer">${words}</a>`;
  sheet(`<h2>Where our numbers come from</h2><ul class="dotted"><li><b>Food.</b> Most of it is from Germany's national food tables: Max Rubner-Institut (2025), ${link("https://doi.org/10.25826/Data20251217-134202-0", "Bundeslebensmittelschlüssel 4.0")}, under ${link("https://creativecommons.org/licenses/by/4.0/", "CC BY 4.0")}. We kept a few hundred foods, gave them everyday names and worked out calories the way UK labels do. The rest is from the US Department of Agriculture's FoodData Central.</li>
    <li><b>Supplements and health.</b> The NHS, the Food Standards Agency and sports nutrition reviews. Each supplement names its own.</li><li><b>The figure.</b> Body shapes from the MakeHuman project, which gave them to everyone (CC0).</li>${PACK ? `<li><b>The posture scan.</b> Google's MediaPipe Pose Landmarker finds the points on your body. It runs on your phone, from files kept in this app, under the ${link("scan/LICENSE.txt", "Apache 2.0 licence")}.</li>` : ""}</ul><p class="quiet small">Your packet is always more exact than a table. Brands differ, and recipes change.</p>`, { label: "Where our numbers come from" });
}
function wipeSheet() {
  sheet(`<h2>Delete everything?</h2><p>This wipes every session, number and setting on this phone. We can't undo it. Save a backup first?</p><button class="btn gold wide" data-act="backup">Save a backup</button><button class="btn wide" data-act="set-wipe-go">Delete everything</button><button class="btn plain wide" data-act="close-sheet">Keep it</button>`, { label: "Delete everything" });
}
const days = () => { const d = daysSinceBackup(); return d === null ? "Never saved" : d === 0 ? "Saved today" : d === 1 ? "Saved yesterday" : `Saved ${d} days ago`; };

export function html() {
  const p = getProfile(), l = look(), row = (act, title, sub, extra = "") => `<button class="line-row" data-act="${act}" ${extra}><span><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</span>${icon("next", 20)}</button>`;
  return `<h1>Settings</h1>
    <section><h2>Your answers</h2><p class="quiet">Change any of them. Your plan is worked out again, and your log stays as it is.</p>${answers().map(([step, name, sub]) => row("set-answer", name, sub || "Not answered yet", `data-step="${step}"`)).join("")}
      ${p.training.kit === "gym" ? "" : row("set-kit", "Extra kit", p.training.equipment.length ? join(p.training.equipment.map(kitName)) : "Bench, bands, rings and so on")}</section>
    <section><h2>Your health</h2><p class="quiet">It lives here and on Progress. It never changes a workout.</p>${healthSettings()}</section>
    <section><h2>How it looks</h2><div class="chips" role="group" aria-label="Look">${[["auto", "Same as my phone"], ["light", "Light"], ["dark", "Dark"]].map(([v, n]) => `<button class="mini${l === v ? " on" : ""}" aria-pressed="${l === v}" data-act="set-look" data-v="${v}">${n}</button>`).join("")}</div>
      <label class="switch"><span><b>Hide weight and calories</b><small>Show habits and strength instead</small></span><input type="checkbox" role="switch" data-on="set-hide"${p.privacy.hideNumbers ? " checked" : ""}></label>
      ${allowed(now()) ? `<label class="switch"><span><b>Your body, your potential</b><small>The bronze figure in your shape, on Progress</small></span><input type="checkbox" role="switch" data-on="set-figure"${shown() ? " checked" : ""}></label>${shown() ? `<label class="switch"><span><b>Ghost outline</b><small>A thin line round where you were before</small></span><input type="checkbox" role="switch" data-on="set-ghost"${ghost() ? " checked" : ""}></label>` : ""}` : ""}</section>
    <section><h2>Logging a set</h2><p class="quiet">After each set, tell us how it went.</p><div class="chips" role="group" aria-label="How you log a set">${[["", "Three buttons"], ["rir", "Reps left"], ["rpe", "RPE"]].map(([v, n]) => `<button class="mini${(read("effort") || "") === v ? " on" : ""}" aria-pressed="${(read("effort") || "") === v}" data-act="set-effort" data-v="${v}">${n}</button>`).join("")}</div></section>
    <section><h2>Your data</h2><p class="quiet">It's all on this phone and nowhere else. ${days()}.</p><div class="pair"><button class="btn" data-act="backup">Save a backup</button><button class="btn plain" data-act="restore-pick">Restore one</button></div><div id="undo-row"></div>${row("set-privacy", "Privacy", "What's kept, and what never is")}${row("set-wipe", "Delete everything", "Wipes this app's data from this phone")}</section>
    <section><h2>About</h2>${TEST ? `<p class="note">${NOTICE}</p>` : ""}<p>${esc(SETTINGS.name)} gives general fitness and food guidance for healthy people. It isn't medical advice and can't diagnose anything. Stop if something hurts. If you have a health condition, are pregnant, or haven't exercised in a long time, talk to your GP first.</p>${row("set-support", "Help and support", "If food, weight or exercise is getting hard")}${row("set-sources", "Where our numbers come from", "Food tables, health sources and the figure")}${row("feedback", "Send feedback", "An idea, or something that broke")}${canSee() ? row("plus-open", `See ${SETTINGS.name} Plus`, "Not open yet") : ""}<button class="version" data-act="set-version" id="app-version">Version</button></section>`;
}
export const draw = async () => { const el = $("#undo-row"), row = await undoRow(), v = await appVersion(); if (el) el.innerHTML = row; if ($("#app-version")) $("#app-version").textContent = `Version: ${v === "not installed" ? "not saved to this phone yet" : v}`; };
let refresh = () => {}; export const onRefresh = (fn) => { refresh = fn; onTesters(fn); };
on({
  "set-answer": (d) => editAnswer(d.step, refresh), "set-look": (d) => { d.v === "auto" ? remove("look") : write("look", d.v); applyLook(); refresh(); },
  "set-effort": (d) => { d.v ? write("effort", d.v) : remove("effort"); refresh(); },
  "set-kit": () => { const have = getProfile().training.equipment; sheet(`<h2>What else have you got?</h2><div class="picks slim">${EXTRA.map((id) => `<label class="pick"><input type="checkbox" name="kit" value="${id}"${have.includes(id) ? " checked" : ""}><span>${esc(kitName(id))}</span></label>`).join("")}</div><button class="btn gold wide" data-act="set-kit-save">Save</button>`, { label: "Extra kit", kind: "tall" }); },
  "set-privacy": privacy, "set-sources": sources, "set-wipe": wipeSheet, "set-support": supportSheet,
  "set-wipe-go": async (d, b) => { if (!b.dataset.sure) { b.dataset.sure = "1"; b.textContent = "Tap again to delete it for good"; return; } b.disabled = true; b.textContent = "Deleting"; await deleteEverything(); location.replace(location.pathname); },
  "set-kit-save": () => { saveProfile({ training: { equipment: [...document.querySelectorAll(".sheet [name=kit]:checked")].map((x) => x.value) } }); closeSheet(); replan(ownPick()); refresh(); },
});
onChange({ "set-hide": (f, kind) => { if (kind === "change") { saveProfile({ privacy: { hideNumbers: f.checked } }); replan(ownPick()); refresh(); } }, "set-ghost": (f, kind) => { if (kind === "change") setGhost(f.checked); }, "set-figure": (f, kind) => { if (kind === "change") { setShown(f.checked); refresh(); } } });
