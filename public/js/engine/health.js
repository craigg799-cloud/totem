// Health wins: waist, resting heart rate, sleep and blood pressure over time. It only ever reports and says who to show. No screens in here, and nothing in the training or food plans reads it.
import { addDays, daysBetween } from "../dates.js";
import { SAFETY } from "../safety.js";

const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length, oldFirst = (l) => [...l].sort((a, b) => (a.on < b.on ? -1 : 1));
// One point a day for each thing, oldest first. Blood pressure is that day's average, top and bottom.
export const series = (days, id) => oldFirst(days).map((d) => (id === "bp" ? (d.bp?.length ? { on: d.on, y: mean(d.bp.map((x) => x.sys)), dia: mean(d.bp.map((x) => x.dia)), n: d.bp.length } : null) : d[id] != null ? { on: d.on, y: d[id] } : null)).filter(Boolean);
// The first few readings against the last few, with three weeks or more between them. One reading on its own means very little.
export function shift(list, few = 3) {
  if (list.length < 2 * few || daysBetween(list[0].on, list.at(-1).on) < 21) return null; const a = list.slice(0, few), b = list.slice(-few), pick = (l, k) => mean(l.map((x) => x[k])); return { from: a[0].on, was: pick(a, "y"), now: pick(b, "y"), by: pick(b, "y") - pick(a, "y"), ...(a[0].dia != null ? { wasDia: pick(a, "dia"), nowDia: pick(b, "dia") } : {}) };
}
export const recent = (list, n = 3) => (list.length ? mean(list.slice(-n).map((x) => x.y)) : null);
// Blood pressure now: every reading in the last seven days there were any, averaged. That's how a GP would look at it.
export function pressure(days, { first = false } = {}) {
  const with_ = oldFirst(days.filter((d) => d.bp?.length)); if (!with_.length) return null; const from = first ? with_[0].on : addDays(with_.at(-1).on, -6), week = with_.filter((d) => d.on >= from && d.on <= addDays(from, 6)), all = week.flatMap((d) => d.bp);
  return { sys: Math.round(mean(all.map((x) => x.sys))), dia: Math.round(mean(all.map((x) => x.dia))), n: all.length, from: week[0].on, to: week.at(-1).on };
}

// What a blood pressure needs said about it, if anything. average: many readings, so the calmer lines count too. Under 18 the usual lines don't apply, so only the very high one does.
export function pressureFlag({ sys, dia }, p, average = false) {
  const B = SAFETY.bloodPressure, over = ([s, d]) => sys >= s || dia >= d; if (over(B.veryHigh)) return "veryHigh"; if (p.flags?.includes("pregnant") && over(B.pregnant)) return "pregnant"; if (!average || p.age < SAFETY.adultAge.value) return null;
  return over(p.age >= 80 ? B.over80 : B.high) ? "high" : sys < B.low[0] || dia < B.low[1] ? "low" : null;
}
export function pulseFlag(list) { const H = SAFETY.restingHeart, last = list.at(-1)?.y; if (last == null) return null; if (list.length >= 3) { const a = recent(list); if (a > H.usual[1]) return "fast"; if (a < H.low) return "slow"; } return last >= H.oneOff || last < H.low ? "pulse" : null; }

// Good news, and only when it's real. Waist isn't news for someone who's building, pregnant or keeping numbers hidden. Blood pressure is only ever news when it was high to begin with.
export function wins({ days, waist = null, person: p, mode, hide = false }) {
  const out = [], B = SAFETY.bloodPressure, pulse = shift(series(days, "bpm")), sleep = shift(series(days, "sleepHours"), 5), a = pressure(days, { first: true }), b = pressure(days);
  if (waist && !hide && mode !== "surplus" && !p.flags?.includes("pregnant") && waist.was - waist.now >= 1) out.push({ id: "waist", by: waist.was - waist.now, from: waist.from });
  if (pulse && pulse.by <= -3 && pulse.now >= SAFETY.restingHeart.low) out.push({ id: "bpm", by: -pulse.by, from: pulse.from }); if (sleep && sleep.by >= 0.5 && sleep.was < 8) out.push({ id: "sleep", by: sleep.by, from: sleep.from });
  if (a && b && a.n >= 3 && b.n >= 3 && daysBetween(a.from, b.from) >= 14 && (a.sys >= B.high[0] || a.dia >= B.high[1]) && a.sys - b.sys >= 5 && !pressureFlag(b, p, true)) out.push({ id: "bp", was: a, now: b, from: a.from }); return out;
}

// Plain facts for a GP, each with its dates: [{ id, name, text }]. Nothing in it judges, guesses or suggests a change.
export const fullDay = (d) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${d}T12:00Z`));
const one = (n) => String(Math.round(n * 10) / 10);
export function summary({ days, measurements, sessions, person: p, goal, hide = false, supplements = [], day }) {
  const out = [], put = (id, name, text) => text && out.push({ id, name, text }), tapes = oldFirst(measurements.filter((m) => m.tapeCm?.waist)), kg = oldFirst(measurements.filter((m) => m.weightKg)), pulse = series(days, "bpm"), sleep = series(days, "sleepHours"), now = pressure(days), then = pressure(days, { first: true });
  const pair = (list, get, unit) => (list.length ? (list.length > 1 && daysBetween(list[0].on, list.at(-1).on) >= 14 ? `${one(get(list[0]))} ${unit} on ${fullDay(list[0].on)}, ${one(get(list.at(-1)))} ${unit} on ${fullDay(list.at(-1).on)}.` : `${one(get(list.at(-1)))} ${unit} on ${fullDay(list.at(-1).on)}.`) : "");
  if (now) { const top = days.flatMap((d) => d.bp || []).reduce((a, x) => (!a || x.sys > a.sys ? x : a), null); put("bp", "Blood pressure at home", `${now.sys}/${now.dia} on average, ${now.n} reading${now.n > 1 ? "s" : ""} ${now.from === now.to ? `on ${fullDay(now.to)}` : `from ${fullDay(now.from)} to ${fullDay(now.to)}`}.${then && daysBetween(then.from, now.from) >= 14 ? ` It was ${then.sys}/${then.dia} in the week from ${fullDay(then.from)}.` : ""} Highest ${top.sys}/${top.dia}.`); }
  if (pulse.length) { const s = shift(pulse); put("bpm", "Resting heart rate", `${Math.round(recent(pulse, pulse.length > 2 ? 3 : 1))} beats a minute${pulse.length > 2 ? " (average of the last three)" : ` on ${fullDay(pulse.at(-1).on)}`}.${s ? ` It was ${Math.round(s.was)} around ${fullDay(s.from)}.` : ""}`); }
  if (!hide) { put("waist", "Waist", pair(tapes, (m) => m.tapeCm.waist, "cm") + (tapes.length && p.height ? ` Height ${Math.round(p.height)} cm.` : "")); put("weight", "Weight", pair(kg, (m) => m.weightKg, "kg")); }
  if (sleep.length) { const s = shift(sleep, 5); put("sleep", "Sleep", `About ${one(recent(sleep, 7))} hours a night.${s ? ` It was ${one(s.was)} around ${fullDay(s.from)}.` : ""}`); }
  const eight = sessions.filter((s) => s.on > addDays(day, -56)), first = sessions[0]?.on; if (eight.length) { const weeks = Math.max(1, Math.min(8, Math.ceil((daysBetween(first, day) + 1) / 7))); put("training", "Training", `${one(eight.length / weeks)} session${eight.length / weeks === 1 ? "" : "s"} a week over the last ${weeks === 1 ? "week" : `${weeks} weeks`}, mostly lifting weights.`); }
  if (!hide && goal?.targets && goal.mode === "deficit") put("food", "Eating", `Losing weight on purpose, slowly, on about ${goal.targets.kcal.toLocaleString("en-GB")} kcal a day.`); if (supplements.length) put("supps", "Supplements I take", `${supplements.join(", ")}.`); return out;
}
