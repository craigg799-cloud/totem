// The one Plus screen. It opens in two ways only: tapping something that's part of Plus, or from Settings. Nothing is on sale.
import { closeSheet, esc, on, sheet } from "../ui.js";
import { SETTINGS } from "../settings.js";
import { isYoung } from "../engine/numbers.js";
import { now } from "../state.js";

const LINES = ["Your week rewritten after every check-in", "200 recipes and a shopping list that fills itself", "Every programme, from Yorkshire Base to the High-Volume Split", "Every step of all five skill trees", "Your scans and build rating over time", "Your figure at six months, a year and beyond"];
export const canSee = () => !isYoung(now().person);                            // never shown to anyone under 18
export const tag = '<span class="tag">Plus</span>';
export function plusSheet() {
  if (!canSee()) return; sheet(`<h2>${esc(SETTINGS.name)} Plus</h2><p class="lead">The free app will get you strong. Plus does the thinking for you.</p><ul class="dotted">${LINES.map((l) => `<li>${l}</li>`).join("")}</ul><p><b>Not open yet.</b> Nothing to pay and nothing to sign.</p><button class="btn gold wide" data-act="close-sheet">Back to my plan</button>`, { label: `${SETTINGS.name} Plus` });
}
on({ "plus-open": () => { closeSheet(); plusSheet(); } });
