// Starts the public app. Each job adds its screens here.
import { SETTINGS } from "./settings.js";
import { $, esc } from "./ui.js";
import { getProfile, getGoal } from "./profile.js";
import { all, openLog } from "./log.js";
import { afterRestore, movedCard, undoRow } from "./screens/backup.js";

async function show() {
  getProfile(); getGoal();                                  // both are safe with nothing saved, or with something damaged
  $("#main").innerHTML = `${movedCard()}<h1>Earn it.</h1><p>${esc(SETTINGS.name)} builds your training, food and recovery around you. Real muscle, lifted clean. No drugs, no ego.</p>
    <p class="quiet">${all("sessions").length ? `${all("sessions").length} sessions on this phone.` : "Everything stays on this phone."}</p>
    <button class="btn wide" data-act="restore-pick">I have a ${esc(SETTINGS.name)} backup</button><button class="btn plain wide" data-act="backup">Save a backup</button>${await undoRow()}`;
}
await openLog();                                            // finishes any write that was cut short last time
afterRestore(show); await show();

if ("serviceWorker" in navigator && location.protocol === "https:") addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
