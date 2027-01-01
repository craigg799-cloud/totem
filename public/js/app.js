// Starts the public app. Each job adds its screens here.
import { SETTINGS } from "./settings.js";
import { getProfile, getGoal } from "./profile.js";
import { openLog } from "./log.js";

const main = document.getElementById("main");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

async function start() {
  getProfile(); getGoal();                                  // both are safe with nothing saved, or with something damaged
  await openLog();                                          // finishes any write that was cut short last time
  main.innerHTML = `<h1>Earn it.</h1><p>${esc(SETTINGS.name)} builds your training, food and recovery around you. Real muscle, lifted clean. No drugs, no ego.</p>
    <p class="quiet">Everything stays on this phone.</p>`;
}
start();

if ("serviceWorker" in navigator && location.protocol === "https:") addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
