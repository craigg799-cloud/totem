// Starts the public app and moves between screens. Each job adds its screens here.
import { $, addIcons, closeSheet, icon, on, part, plural, toast } from "./ui.js";
import { shortDay } from "./dates.js";
import { read, write } from "./keys.js";
import { catchingUp, openLog, onOtherCopy } from "./log.js";
import { SETTINGS } from "./settings.js";
import { isDone } from "./onboarding.js";
import { afterRestore } from "./screens/backup.js";
import { onFinish, showStep } from "./screens/onboarding.js";
import { active, onLeave, open, reloadActive, tidyUp } from "./screens/session.js";
import { onDone } from "./screens/checkin.js";
import * as today from "./screens/today.js";
import * as train from "./screens/train.js";
import * as eat from "./screens/eat.js";
import * as list from "./screens/list.js";
import * as progress from "./screens/progress.js";
import * as store from "./screens/store.js";
import * as settings from "./screens/settings.js";
import { onHealth } from "./screens/health.js";

addIcons({
  today: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', train: '<path d="M6 8v8M3 10v4M18 8v8M21 10v4M6 12h12"/>', eat: '<path d="M7 3v7a2 2 0 0 0 4 0V3M9 12v9M17 3c-2 1-3 4-3 7h3zm0 7v11"/>', list: '<path d="M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>',
  progress: '<path d="M4 18l5-6 4 3 7-9M15 6h5v5"/>', store: '<path d="M4 9l1.500-5h13L20 9M4 9v11h16V9M4 9c0 3 4 3 4 0 0 3 4 3 4 0 0 3 4 3 4 0 0 3 4 3 4 0M10 20v-5h4v5"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
});
const TABS = [["today", "Today", today], ["train", "Train", train], ["eat", "Eat", eat], ["list", "Shop list", list], ["progress", "Progress", progress], ["store", "Shop", store]];
const SCREENS = { ...Object.fromEntries(TABS.map(([id, , screen]) => [id, screen])), settings }, OLD = { shop: "list", tomorrow: "today" };      // names a saved link might still use
const known = (t) => (SCREENS[t] ? t : OLD[t]);
let tab = known(new URLSearchParams(location.search).get("tab")) || known(read("tab")) || "today";

// If a page ever breaks, the tabs, the log and the backup still work.
const broke = () => `<h1>This page broke</h1><p class="lead">Your log is safe, and the other tabs still work.</p><p class="quiet">Closing the app and opening it again often sorts it out. If it keeps happening, tell us.</p><button class="btn gold wide" data-act="backup">Save a backup</button><button class="btn wide" data-act="feedback">Tell us what happened</button>`;
const kept = (x, why) => x && setTimeout(() => toast(`${why} ${x.name}, ${shortDay(x.on)}, ${plural(x.sets, "set")}.`), 500);
function show() {
  if (!isDone()) return showStep();
  kept(part(tidyUp), "Saved for you:");
  const s = SCREENS[tab], dock = ["today", "train"].includes(tab) || active(); document.body.className = `is-home on-${tab}`;
  const top = $("#top"); top.hidden = false; $("#base").hidden = false;
  top.innerHTML = tab === "settings" ? `<button class="icon-btn" data-act="go-back" aria-label="Back">${icon("back")}</button><span class="wordmark grow">${SETTINGS.name}</span>` : `<span class="wordmark grow">${SETTINGS.name}</span><span class="offline" id="offline"${navigator.onLine ? " hidden" : ""}>Offline</span><button class="icon-btn" data-act="go" data-tab="settings" aria-label="Settings">${icon("gear")}</button>`;
  const row = dock ? part(today.dock) : ""; document.body.classList.toggle("no-dock", !row); $("#main").innerHTML = part(s.html) || broke(); $("#dock").hidden = !row; $("#dock").innerHTML = row;
  $("#tabs").innerHTML = TABS.map(([id, name]) => `<button data-act="go" data-tab="${id}"${id === tab ? ' aria-current="page"' : ""}>${icon(id, 22)}<span>${name}</span></button>`).join(""); if (s.draw) part(s.draw);
}
const fresh = () => { show(); scrollTo(0, 0); };
// Today is home. The phone's back button goes there from any other tab, and out of the app from Today.
function go(to, { back = false } = {}) { const was = tab; tab = known(to) || "today"; if (tab !== "settings") write("tab", tab); if (!back) tab === "today" || was !== "today" ? history.replaceState({ tab }, "") : history.pushState({ tab }, ""); closeSheet(); fresh(); }
on({ go: (d) => go(d.tab), "go-back": () => go(known(read("tab")) || "today") });
addEventListener("popstate", (e) => { if (isDone() && !document.querySelector(".ask, .welcome, .result, .check")) go(e.state?.tab || "today", { back: true }); });

settings.applyLook();
const { where } = await openLog();                          // finishes any write that was cut short last time
if (where === "queue") setTimeout(() => toast(catchingUp() ? "Still opening your log. Give it a moment." : "This browser is short on storage. Save a backup after you train."), 800);
for (const s of Object.values(SCREENS)) s.onRefresh?.(show); onHealth(show);
afterRestore(() => { reloadActive(); settings.applyLook(); fresh(); }); onFinish(() => go("today")); onLeave(() => go("today")); onDone(() => go("today")); onOtherCopy(() => document.body.classList.contains("is-home") && show());
if (location.search) { history.replaceState({ tab }, "", location.pathname); if (tab !== "settings" && isDone()) write("tab", tab); }
function start() {
  if (isDone() && active()) try { return open(); } catch (e) { setTimeout(() => { throw e; }); closeSheet(); kept(part(tidyUp, true), "That session wouldn't open again, so it's saved as it was:"); }
  show();
}
start();

// a new day, or back from another app: show what's true now
document.addEventListener("visibilitychange", () => { if (!document.hidden && document.body.classList.contains("is-home")) show(); });
for (const e of ["online", "offline"]) addEventListener(e, () => { const o = $("#offline"); if (o) o.hidden = navigator.onLine; });
if ("serviceWorker" in navigator && location.protocol === "https:") addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
