// Shop: a place kept for the app's own kit. Nothing is on sale and no email is asked for, because there's nowhere for it to go.
import { esc, icon, on } from "../ui.js";
import { readJSON, writeJSON } from "../keys.js";
import { today, shortDay } from "../dates.js";
import { SETTINGS } from "../settings.js";
export function html() {
  const note = readJSON("store")?.on;
  return `<h1>Shop</h1><section class="soon"><h2>Coming soon</h2><p>${esc(SETTINGS.name)}'s own kit, built to last.</p>${note ? `<p class="note">${icon("tick", 20)} Noted on ${shortDay(note)}. You'll see a card here when it opens.</p><button class="text-btn" data-act="store-note">Forget that</button>` : `<button class="btn wide" data-act="store-note">Leave a note for me</button><p class="quiet small">The note stays on this phone. We don't ask for your email, and we can't see who's waiting.</p>`}</section>`;
}
let refresh = () => {}; export const onRefresh = (fn) => { refresh = fn; };
on({ "store-note": () => { writeJSON("store", readJSON("store")?.on ? {} : { on: today() }); refresh(); } });
