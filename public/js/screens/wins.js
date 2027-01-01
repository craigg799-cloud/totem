// Small daily wins: one habit to tick, and the week so far. No list of what wasn't done.
import { addIcons, closeSheet, esc, icon, on, plural, sheet } from "../ui.js";
import { all, get, put } from "../log.js";
import { mondayOf, today } from "../dates.js";
import { habit, HABITS } from "../data/habits.js";
import { cookLine, habitDays } from "../engine/checklist.js";
import { bigCook } from "../meals.js";
import { foodLine, habitsNow, streak } from "../checkin.js";
import { hasPlus } from "../plus.js";
import { buzz } from "../timer.js";
import { now } from "../state.js";
import { weekDots } from "./session.js";

let refresh = () => {}; export const onWins = (fn) => { refresh = fn; }; document.addEventListener("habit", () => { if (document.body.classList.contains("is-home")) refresh(); });
// "2 of 3 sessions", and how many weeks they've kept. The total only ever goes up.
export function weekLine(s) {
  const k = streak(s), done = k.now.done, per = s.plan.perWeek, total = k.run > 1 && k.run === k.kept ? `${plural(k.run, "week")} kept in a row.` : [k.run > 1 && `${plural(k.run, "week")} in a row.`, k.kept && `${plural(k.kept, "week")} kept in all.`].filter(Boolean).join(" ");
  return `<section class="between weekline"><div><h3>This week</h3><p class="quiet">${done >= per ? "Kept. Nice work." : `${done} of ${plural(per, "session")}${done >= k.now.need ? ". That's the week kept" : ""}`}</p>${total ? `<p class="quiet small">${total}</p>` : ""}</div>${weekDots(done, per)}</section>`;
}
export function winsCard(s) {
  const log = s.marks.find((m) => m.on === s.day)?.habits || {}, monday = mondayOf(s.day), plus = hasPlus("checklist"), list = habitsNow(s).map(habit).filter(Boolean), week = plus ? all("checklists").find((c) => c.weekOf === monday) : null, cook = (i) => { const c = bigCook(monday); return c?.on === s.day ? { ...i, ...cookLine(c, s.day) } : null; }, extra = (week?.items || []).filter((i) => ["food", "move", "stretch"].includes(i.kind)).map((i) => (i.id === "cook" ? cook(i) : i)).filter(Boolean);
  const row = (id, act, name, sub, on) => `<button class="tick-row" aria-pressed="${on}" data-act="${act}" data-id="${esc(id)}"><i>${icon("tick", 20)}</i><span><b>${esc(name)}</b><small>${esc(sub)}</small></span></button>`;
  return `<section class="wins"><div class="between"><h3>${list.length > 1 ? "Today's small wins" : "Today's small win"}</h3><button class="text-btn" data-act="habit-pick">Change</button></div>${list.map((h) => { const n = habitDays(h.id, s.marks, monday), ok = n >= h.days; return row(h.id, "habit-tick", h.name, ok ? `${plural(n, "day")} this week. That's it kept` : `${n} of ${h.days} days this week`, !!log[h.id]); }).join("")}${extra.map((i) => row(i.id, "list-tick", i.id === "food" ? foodLine(s) || i.text : i.text, i.why || "This week", i.done)).join("")}</section>`;
}
addIcons({ plus: '<path d="M12 5v14M5 12h14"/>' });
on({
  "habit-tick": (d) => { const day = today(), old = get("dayLogs", day) || { id: day, version: 1, source: { kind: "user" }, on: day }, was = !!old.habits?.[d.id]; put("dayLogs", { ...old, habits: { ...old.habits, [d.id]: !was } }); if (!was) buzz(20); refresh(); },
  "list-tick": (d) => { const c = get("checklists", mondayOf(today())); if (!c) return; put("checklists", { ...c, items: c.items.map((i) => (i.id === d.id ? { ...i, done: !i.done } : i)) }); refresh(); },
  "habit-pick": () => { const s = now(), have = habitsNow(s), one = !hasPlus("checklist"); sheet(`<h2>${one ? "Pick one small thing" : "Your small things"}</h2><p class="quiet">${one ? "One is plenty. Swap it whenever you like." : "Two or three is plenty."}</p>${HABITS.filter((h) => h.id !== "protein" || s.rules.proteinTarget).map((h) => `<button class="pick-row${have.includes(h.id) ? " on" : ""}" data-act="habit-set" data-id="${h.id}"><b>${esc(h.name)}</b><small>${esc(h.why)}</small></button>`).join("")}`, { label: "Pick a habit", kind: "tall" }); },
  "habit-set": (d) => { setHabits(hasPlus("checklist") ? [d.id, ...habitsNow().filter((x) => x !== d.id)].slice(0, 3) : [d.id]); closeSheet(); refresh(); },
});
// Keeps the choice in this week's list, and it carries on from there.
export function setHabits(ids) {
  const monday = mondayOf(today()), c = get("checklists", monday) || { id: monday, version: 1, source: { kind: "user" }, weekOf: monday, items: [] };
  put("checklists", { ...c, items: [...c.items.filter((i) => i.kind !== "habit"), ...ids.map((id) => ({ id, kind: "habit", text: habit(id).name, done: false }))] });
}
