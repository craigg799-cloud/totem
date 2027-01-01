// A hidden menu that turns Plus features on for one phone, so testers can try them. Five taps on the version, at the bottom of Settings, open it.
// Nothing in here takes money, and the choice never leaves the phone or goes into a backup.
import { $, esc, on, onChange, sheet } from "../ui.js";
import { SETTINGS } from "../settings.js";
import { hasPlus, setTester } from "../plus.js";
import { canSee } from "./plus.js";
import { testRow } from "./scantest.js";

// What each switch opens, in the words a tester would use. The scan history isn't here: it waits until the scanner has passed its test on real phones.
export const OPENS = { recipes: ["All 200 recipes", "And a week of meals, on Eat"], autoShop: ["The shopping list that fills itself", "From the week's meals"], programmes: ["Every programme", "On Train"], weeklyPlan: ["Your week, rewritten", "After every check-in"], checklist: ["Three small habits, not one", "And a fresh list each week"], skills: ["Every step of the skill trees", "On Train"], figure: ["Your figure past 12 weeks", "On Progress"] };
let taps = 0, last = 0, refresh = () => {}; export const onTesters = (fn) => { refresh = fn; };
const fixed = (k) => SETTINGS.plus[k] === true;                                       // already on for everyone, so there's nothing to switch
function menu() {
  const all = Object.keys(OPENS).every(hasPlus);
  sheet(`<h2>For testers</h2><p class="quiet">These turn ${esc(SETTINGS.name)} Plus features on for this phone only, so you can try them out. Nothing's on sale and nothing's charged.</p>${Object.entries(OPENS).map(([k, [name, sub]]) => `<label class="switch"><span><b>${name}</b><small>${sub}</small></span><input type="checkbox" role="switch" data-on="tester" data-v="${k}"${hasPlus(k) ? " checked" : ""}${fixed(k) ? " disabled" : ""}></label>`).join("")}<button class="btn gold wide" data-act="testers-all" data-v="${all ? "" : "1"}">${all ? "Turn them all off" : "Turn them all on"}</button>${testRow()}`, { label: "For testers", kind: "tall" });
}
on({
  "set-version": () => { if (!canSee()) return; const t = Date.now(); taps = t - last < 1500 ? taps + 1 : 1; last = t; if (taps >= 5) { taps = 0; menu(); } },
  "testers-all": (d) => { for (const k of Object.keys(OPENS)) if (!fixed(k)) setTester(k, !!d.v); refresh(); menu(); },
});
onChange({ tester: (f, kind) => { if (kind !== "change") return; setTester(f.dataset.v, f.checked); refresh(); const b = $("[data-act=testers-all]"), all = Object.keys(OPENS).every(hasPlus); if (b) { b.textContent = all ? "Turn them all off" : "Turn them all on"; b.dataset.v = all ? "" : "1"; } } });
