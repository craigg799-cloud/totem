// Starts the public app. Each job adds its screens here.
import { SETTINGS } from "./settings.js";
import { $, esc, plural } from "./ui.js";
import { getGoal, getProfile } from "./profile.js";
import { all, openLog } from "./log.js";
import { isDone } from "./onboarding.js";
import { afterRestore, movedCard, undoRow } from "./screens/backup.js";
import { GOALS, onFinish, showStep } from "./screens/onboarding.js";

async function show() {
  if (!isDone()) return showStep();
  document.body.className = ""; const p = getProfile(), goal = GOALS.find(([v]) => v === getGoal()?.goal)?.[1] || "Just get healthier";
  $("#main").innerHTML = `${movedCard()}<h1>That's enough to start.</h1><section class="card"><h3>${goal}</h3><p>${plural(p.training.days, "day")} a week, ${p.training.minutes} minutes.</p>${all("sessions").length ? `<p class="quiet">${plural(all("sessions").length, "session")} on this phone.</p>` : ""}</section>
    <p class="quiet">Everything stays on this phone.</p><button class="btn plain wide" data-act="backup">Save a backup</button><button class="btn plain wide" data-act="restore-pick">I have a ${esc(SETTINGS.name)} backup</button>${await undoRow()}`;
}
await openLog();                                            // finishes any write that was cut short last time
afterRestore(show); onFinish(show); await show();

if ("serviceWorker" in navigator && location.protocol === "https:") addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
