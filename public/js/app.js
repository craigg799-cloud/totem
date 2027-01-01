// Starts the public app and moves between screens. Each job adds its screens here.
import { $, toast } from "./ui.js";
import { openLog } from "./log.js";
import { isDone } from "./onboarding.js";
import { afterRestore } from "./screens/backup.js";
import { onFinish, showStep } from "./screens/onboarding.js";
import { active, onLeave, open, reloadActive } from "./screens/session.js";
import * as today from "./screens/today.js";

function show() {
  if (!isDone()) { $("#top").hidden = true; $("#base").hidden = true; return showStep(); }
  document.body.className = "is-home"; $("#top").hidden = true; $("#base").hidden = false;
  $("#main").innerHTML = today.html(); $("#dock").innerHTML = today.dock(); today.draw();
}
const top = () => { show(); scrollTo(0, 0); };

const { where } = await openLog();                          // finishes any write that was cut short last time
if (where === "queue") setTimeout(() => toast("This browser is short on storage. Save a backup after you train."), 800);
afterRestore(() => { reloadActive(); top(); }); onFinish(top); onLeave(top); today.onRefresh(show);
if (isDone() && active()) open(); else show();

// a new day, or back from another app: show what's true now
document.addEventListener("visibilitychange", () => { if (!document.hidden && document.body.classList.contains("is-home")) show(); });
if ("serviceWorker" in navigator && location.protocol === "https:") addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
