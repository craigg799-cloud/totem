// Life getting in the way: shifts, short days, days away, and how to come back after a gap. House lines, for the coach to check.
import { addDays, daysBetween } from "../dates.js";

// Whether a rota has them working that day. null when they don't work a fixed rota.
export function onShift(week, day) { const r = week?.pattern === "shifts" && week.rota; if (!r) return null; const n = r.on + r.off, i = ((daysBetween(r.start, day) % n) + n) % n; return i < r.on; }
// What we know about one day: their rota, and anything they've said about it.
export function factsFor(profile, marks = [], day) {
  const w = profile?.week, mark = (d) => marks.find((m) => m.on === d), nightOn = (d) => mark(d)?.night ?? !!(w?.nights && onShift(w, d)), m = mark(day);
  return { working: onShift(w, day), night: nightOn(day), afterNight: nightOn(addDays(day, -1)), away: m?.away || null, free: m?.away ? 0 : m?.free ?? null };
}

// The last gap of a week or more, and how many sessions they've done since coming back from it. A gap that's still open counts up to today.
export function gapBefore(sessions, day) {
  const days = [...new Set(sessions.filter((s) => s.on <= day).map((s) => s.on))].sort(); if (!days.length) return null; if (days.at(-1) !== day) days.push(day);
  for (let i = days.length - 1; i > 0 && days.length - i <= 8; i--) { const gap = daysBetween(days[i - 1], days[i]); if (gap >= 7) return { gap, from: days[i], since: sessions.filter((s) => s.on >= days[i] && s.on <= day).length }; }
  return null;
}
// How to come back. Up to six days off changes nothing. Four weeks or more gets two easy weeks on the Return Ramp, then the old plan carries on.
export function comeBack(gap) { return gap <= 6 ? null : gap <= 13 ? { load: 0.95, drop: 1, sessions: 1 } : gap <= 27 ? { load: 0.9, drop: 1, sessions: 2 } : { ramp: true }; }
export function backFrom(sessions, day, plan) {
  const g = gapBefore(sessions, day), how = g && comeBack(g.gap); if (!how || plan.programmeId === "gentle") return null;
  if (!how.ramp) return g.since < how.sessions ? { ...g, load: how.load, drop: how.drop, minRir: 3, why: "You've had time off, so this is a touch lighter." } : null;
  const perWeek = Math.min(4, plan.perWeek), all = Math.max(4, Math.min(6, perWeek * 2)); if (g.since >= all) return null;
  return { ...g, ramp: true, left: all - g.since, load: g.since < all / 2 ? 0.85 : 0.95, drop: 0, minRir: 4, why: "Building back. It should feel easy.", plan: { ...plan, programmeId: "return-ramp", startedOn: g.from, perWeek, was: plan.programmeId } };
}
