// Looks for red flags after anything that could raise one, and puts food back up when it should. The rules are in engine/flags.js.
import { all } from "./log.js";
import { readJSON, writeJSON } from "./keys.js";
import { saveGoal } from "./profile.js";
import { replan } from "./onboarding.js";
import { FLAGS, fresh, redFlags } from "./engine/flags.js";
import { afterCheck } from "./engine/weight.js";
import { now } from "./state.js";

// off: what was ticked in a check-in. check: the weekly weight decision, if this is one. Gives back the flags to show.
export function checkCare({ off = [], check } = {}) {
  const s = now(), list = redFlags({ person: s.person, goal: s.goal, day: s.day, off, check, measurements: all("measurements"), checkIns: all("checkIns"), dayLogs: s.marks, readiness: all("readiness") }), shown = readJSON("flags") || [], show = fresh(list, shown, off);
  writeJSON("flags", list);
  for (const f of show) {
    if (FLAGS[f].food === "maintenance" && s.goal?.mode === "deficit") { replan("hold"); break; }
    if (FLAGS[f].food === "up200" && s.goal?.targets && !check?.red) saveGoal(afterCheck(s.goal, s.person, 200).goal);      // a weekly check that spotted it adds its own
  }
  return { list, show };
}
