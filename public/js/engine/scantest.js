// The posture scan's test on real people and real phones: does the same person read the same, three times running? Until it passes, the scan stays a beta with no trends and no build rating.
// Letters for people, never names, and numbers only. House lines, from job 38 in the blueprint.
import { LIMITS, MEASURES } from "./scan.js";

export const NEED = { people: 10, phones: 5, scans: 3, within: 0.9, read: 0.7 }, WHO = [..."ABCDEFGHIJ"];
export const limitOf = (id) => ({ deg: LIMITS.spread, pct: LIMITS.spreadPct, gap: LIMITS.spreadGap })[MEASURES[id].unit];
const mid = (l) => { const s = [...l].sort((a, b) => a - b), n = s.length; return n ? (s[(n - 1) >> 1] + s[n >> 1]) / 2 : 0; }, round = (v) => Math.round(v * 100) / 100;
// rows: one for each scan, { phone, model, who, n, on, fps, values: { shoulderTiltDeg: 3.2 } }. A measure that gave no steady reading is simply missing from values.
export function verdict(rows) {
  const sets = new Map(); for (const r of rows) { const k = `${r.phone} ${r.who}`; sets.set(k, [...(sets.get(k) || []), r]); } const full = [...sets.values()].filter((l) => l.length >= NEED.scans), phones = new Set(full.map((l) => l[0].phone)).size, enough = full.length >= NEED.people && phones >= NEED.phones;
  const lines = Object.keys(MEASURES).map((id) => { const got = full.map((l) => l.map((r) => r.values[id]).filter((v) => v != null)).filter((v) => v.length >= NEED.scans).map((v) => Math.max(...v) - Math.min(...v)), within = got.filter((d) => d <= limitOf(id)).length, ok = got.length && within / got.length >= NEED.within && got.length / full.length >= NEED.read; return { id, people: got.length, within, typical: round(mid(got)), worst: round(Math.max(0, ...got)), state: !enough ? "waiting" : ok ? "steady" : "unsteady" }; });
  return { people: full.length, phones, enough, more: { people: Math.max(0, NEED.people - full.length), phones: Math.max(0, NEED.phones - phones) }, lines };
}
// The same person with the phone level, then leaning. If the lean is being taken out, the two read the same.
export function leanCheck(level, leaning) { const ids = ["shoulderTiltDeg", "hipTiltDeg"].filter((id) => level?.values[id] != null && leaning?.values[id] != null); if (!ids.length) return null; if (Math.abs(leaning.lean - level.lean) < 3) return "more"; return ids.every((id) => Math.abs(level.values[id] - leaning.values[id]) <= 2) ? "good" : "bad"; }

// One phone's numbers as text, to carry to another phone by message or email, and back again. Anything that doesn't look right is refused.
const HEAD = "TOTEM scanner test. Numbers only, no pictures and no names.";
export const pack = (rows) => `${HEAD}\n${JSON.stringify({ v: 1, rows })}`;
export function unpack(text) {
  try { const j = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)); if (j.v !== 1 || !Array.isArray(j.rows)) return null; const good = (r) => /^[a-z0-9]{4}$/.test(r.phone) && WHO.includes(r.who) && Number.isInteger(r.n) && r.n > 0 && r.n < 30 && /^\d{4}-\d\d-\d\d$/.test(r.on) && Object.entries(r.values).every(([k, v]) => MEASURES[k] && Number.isFinite(v));
    return j.rows.every(good) ? j.rows.map((r) => ({ phone: r.phone, model: String(r.model || "").slice(0, 40), who: r.who, n: r.n, on: r.on, fps: Number(r.fps) || 0, values: r.values })) : null; } catch (e) { return null; }
}
export const merge = (a, b) => [...new Map([...a, ...b].map((r) => [`${r.phone} ${r.who} ${r.n}`, r])).values()];
