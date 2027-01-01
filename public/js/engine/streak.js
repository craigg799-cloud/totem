// Weeks kept, not days. A week is kept at two-thirds of its sessions, and a short one counts the same as a long one.
// Ill, on holiday or off-grid pauses the run. One thin week in five is let go. The total never goes down.
import { addDays, daysBetween, mondayOf } from "../dates.js";
export const SHARE = 2 / 3, AWAY_DAYS = 3, GRACE = 4;                          // kept at two-thirds, paused after three days away, one week let go after four kept

export function needed(planned, days = 7) { return Math.max(1, Math.ceil(planned * SHARE * Math.min(1, days / 7) - 1e-9)); }
export function weeksKept({ sessions, marks = [], checkIns = [], plan, day }) {
  const out = { kept: 0, run: 0, best: 0, weeks: [] }; if (!sessions.length) return { ...out, now: { done: 0, planned: plan.perWeek, need: needed(plan.perWeek), state: "open" } };
  const first = sessions[0].on, thisMonday = mondayOf(day); let since = GRACE;
  for (let monday = mondayOf(first); monday <= thisMonday; monday = addDays(monday, 7)) {
    const end = addDays(monday, 6), inside = (x) => x.on >= monday && x.on <= end, done = sessions.filter(inside).length, planned = checkIns.find((c) => mondayOf(c.weekOf) === monday)?.sessions?.planned || plan.perWeek, days = monday < first ? daysBetween(first, end) + 1 : 7, need = needed(planned, days);
    const away = marks.filter((m) => inside(m) && m.away).length, open = monday === thisMonday, state = done >= need ? "kept" : open ? "open" : away >= AWAY_DAYS ? "paused" : since >= GRACE && out.run ? "forgiven" : "thin";
    if (state === "kept") { out.kept++; out.run++; since++; out.best = Math.max(out.best, out.run); } else if (state === "forgiven") since = 0; else if (state === "thin") { out.run = 0; since = GRACE; }
    out.weeks.push({ monday, done, planned, need, state });
  }
  return { ...out, now: out.weeks.at(-1) };
}
