// The food log for a day. It lives in that day's record, next to the ticks.
import { all, get, put } from "./log.js";
import { addDays, today } from "./dates.js";
import { tidy, total } from "./engine/diary.js";

const blank = (day) => ({ id: day, version: 1, source: { kind: "user" }, on: day });
export const foodOn = (day = today()) => get("dayLogs", day)?.food || [];
export const eatenOn = (day = today()) => total(foodOn(day));
function keep(day, food, more = {}) { const old = get("dayLogs", day) || blank(day); return put("dayLogs", { ...old, food, eaten: tidy(total(food)), ...more }); }
export const addFood = (entry, day = today()) => keep(day, [...foodOn(day), { ...entry, name: entry.name.slice(0, 90), ...tidy(entry) }]);
export const dropFood = (n, day = today()) => keep(day, foodOn(day).filter((_, i) => i !== n), { complete: false });
export const finished = (day = today()) => !!get("dayLogs", day)?.complete;
export const setFinished = (yes, day = today()) => keep(day, foodOn(day), { complete: yes });
// What someone has logged lately, most often first, so breakfast is two taps.
export function usual(day = today(), n = 6) {
  const seen = new Map(); for (const d of all("dayLogs")) if (d.on >= addDays(day, -21) && d.on <= day) for (const x of d.food || []) { const old = seen.get(x.name); seen.set(x.name, { x, times: (old?.times || 0) + 1, last: d.on }); }
  return [...seen.values()].sort((a, b) => b.times - a.times || (a.last < b.last ? 1 : -1)).slice(0, n).map((e) => e.x);
}
export const logsFood = (day = today()) => all("dayLogs").some((d) => d.on > addDays(day, -4) && d.food?.length);
