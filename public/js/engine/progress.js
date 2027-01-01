// What to lift next time, worked out from what was lifted before. Nothing about progress is saved on its own:
// the log is replayed every time, so deleting or undoing a session simply puts things back.
import { firstLoad, roundDown, stepDown, stepUp } from "./loads.js";
import { isCompound } from "./programmes.js";
import { loadFor, oneRepMax } from "./strength.js";
import { daysBetween } from "../dates.js";

// The sets that decide what happens next. Warm-ups and lighter back-off sets don't.
export const workSets = (session, id) => session.sets.filter((s) => s.exerciseId === id && !["warmup", "backoff"].includes(s.kind));
export const past = (id, sessions) => sessions.map((s) => ({ on: s.on, session: s, sets: workSets(s, id) })).filter((x) => x.sets.length);      // oldest first
export const eased = (s) => !!(s.deload || s.roughDay);                      // lighter on purpose, so it says nothing about strength
const SORE = { knee: "knee", lower_back: "back", shoulder: "shoulder", elbow: "elbow", wrist: "wrist", hip: "hip", ankle: "ankle", neck: "neck" };
export const CALIBRATION = 2;                                                 // goes at a lift before its weight counts as found

// What the three buttons mean, in reps left in hand. Anyone told to keep three or more in hand gets buttons that say so.
export function feels(minRir = 2) {
  const m = Math.min(4, minRir); if (m <= 2) return { light: { rir: 4, words: "4 or more left" }, spot: { rir: 2, words: "1 to 3 left" }, heavy: { rir: 0, words: "nothing left" } };
  return { light: { rir: 5, words: `${m + 3} or more left` }, spot: { rir: m + 1, words: `${m} to ${m + 2} left` }, heavy: { rir: m - 2, words: `under ${m} left` } };
}

// The same thing when they'd rather give the number of reps left.
export function feelFrom(left, minRir = 2) { const m = Math.min(4, minRir); return m <= 2 ? (left >= 4 ? "light" : left >= 1 ? "spot" : "heavy") : left >= m + 3 ? "light" : left >= m ? "spot" : "heavy"; }
// The lighter sets after a top set.
export const backOff = (item, topKg, units) => ({ kg: roundDown(item.ex, topKg * item.back.share, units), reps: Math.round((item.back.lo + item.back.hi) / 2) });

// Finding someone's weight takes two steps at a time, but after the first go never more than a quarter at once.
const leap = (ex, kg, units, goes) => { const two = stepUp(ex, kg, units, 2); return kg && (goes < 1 || (two - kg) / kg <= 0.25) ? two : stepUp(ex, kg, units); };

// How many reps every set needs before the weight goes up. Normally that's the top of the range.
// When the next weight is a big jump, like 10 kg to 12, a few more reps come first.
const BIG_JUMP = 0.1, MOST_EXTRA = 3;
export function topFor(item, kg, units) {
  if (item.type === "time" || !kg || item.ex.start?.bodyweight) return item.hi;
  const next = stepUp(item.ex, kg, units), rir = Math.max(2, item.minRir || 0); if ((next - kg) / kg <= BIG_JUMP + 1e-6) return item.hi;
  return Math.min(item.hi + MOST_EXTRA, Math.max(item.hi, Math.ceil((next / kg) * (30 + item.lo + rir) - 30 - rir)));
}

// The next set in the same session, after a tap on one of the three buttons. easy: this session is light on purpose, so nothing goes up.
export function afterSet(item, { kg, reps }, feel, goes, units, easy) {
  const ex = item.ex, same = { kg, reps, note: "" }, time = item.type === "time"; if (feel === "spot") return same;
  if (feel === "heavy") { if (!ex.start || (!kg && ex.start.bodyweight)) return same; const to = stepDown(ex, kg, units, goes < CALIBRATION ? 2 : 1); return to < kg ? { kg: to, reps, note: "That was heavy, so the next one is lighter." } : same; }
  if (easy) return { ...same, note: "Light is the idea today. Same again." };
  const most = ex.start ? topFor(item, kg, units) : item.hi, extra = Math.min(Math.max(reps, most), reps + (time ? 10 : 2));
  if (ex.start && goes < CALIBRATION) return { kg: leap(ex, kg, units, goes), reps, note: "That was light, so the next one is heavier." };
  if (!ex.start || (most > item.hi && reps < most)) return extra > reps ? { kg, reps: extra, note: `That was light, so ${time ? "a bit longer" : "a couple more reps"} on the next one.` } : same;
  return { kg: stepUp(ex, kg, units), reps, note: "That was light, so the next one is heavier." };
}

// One session's evidence, and what it means for the next one. st: how many times running this weight has been missed.
function judge(item, x, st, goes, units) {
  const { ex, lo, hi, minRir = 0 } = item, time = item.type === "time", loaded = !!ex.start, end = x.sets.at(-1), kg = loaded ? end.kg ?? 0 : null;
  const same = loaded ? x.sets.filter((s) => Math.abs((s.kg ?? 0) - kg) < 0.1) : x.sets, done = same.map((s) => (time ? s.seconds : s.reps) || 0), worst = Math.min(...done), easy = !loaded && end.feel === "light", more = (time ? 5 : 1) * (easy ? 3 : 1), word = time ? "a bit longer" : easy ? "a few more reps" : "one more rep";
  const say = (to, reps, why, o = {}) => ({ kg: to, reps, why, misses: 0, ...o }), down = () => roundDown(ex, kg * 0.9, units);
  if (loaded && goes <= CALIBRATION && end.feel === "light") return say(leap(ex, kg, units, goes - 1), lo, "That was too light, so the weight goes up.");
  if (loaded && goes <= CALIBRATION && end.feel === "heavy" && kg) return say(stepDown(ex, kg, units, 2), lo, "That was too heavy, so the weight comes down.");
  const big = isCompound(ex) || !!item.skill, ticked = same.every((s) => s.clean === true && s.fullRange !== false), no = same.some((s) => s.clean === false || s.fullRange === false);
  if (no) return say(kg, lo, loaded ? "Same weight. Clean, full reps first." : "Same again. Clean, full reps first.", { misses: st?.misses || 0 });
  const held = same.every((s) => s.rir == null || s.rir >= minRir), top = topFor(item, kg, units), enough = same.length * 2 >= x.sets.length;
  if (worst >= hi) {
    if (!loaded) return say(null, hi, big && !ticked ? "You've got the reps. Tick it clean and a harder one opens up." : "You've got this one. Make it harder: three seconds down, a pause, then up.", { topped: !big || ticked });
    if (!held) return say(kg, hi, "You got the reps with too little left in hand. Same weight until it's steadier.");
    if (big && !ticked) return say(kg, hi, "Same weight. Tick it clean and the weight goes up.");
    if (!enough) return say(kg, lo, "That's your weight. Every set there next time.");
    if (x.sets.some((s) => s.kg > kg + 0.1 && s.feel === "heavy") && worst < hi + MOST_EXTRA) return say(kg, worst + 1, "The next weight up was a bit much. One more rep here first.");
    if (worst < top) return say(kg, Math.min(top, worst + 1), "The next weight is a big jump, so a rep or two more first.");
    return say(stepUp(ex, kg, units), lo, kg ? "Top of the range, clean. Weight goes up." : "You've outgrown your bodyweight here. Add a little: a dumbbell, a belt or a loaded backpack.");
  }
  if (worst >= lo) return say(kg, Math.min(hi, worst + more), loaded ? `Same weight, ${word}.` : `Same again, ${word}.`);
  const misses = (st && (!loaded || kg <= (st.at ?? kg) + 0.1) ? st.misses : 0) + 1;
  if (loaded && kg && misses >= 2) return say(down(), lo, "Short of the reps twice running. Down 10%, then build back.");
  return say(kg, loaded ? lo : Math.max(1, Math.min(lo, worst + more)), loaded ? "Short of the reps once. Same again next time." : `Build up to ${time ? `${lo} seconds` : `${lo} reps`}. A little more each time.`, { misses: loaded ? misses : 0, at: kg });
}

// The target for one lift: weight, reps or seconds, and the reason in plain words. where: the programme and the day, because each day keeps its own weights.
export function nextFor(item, p, sessions, where) {
  const ex = item.ex, loaded = !!ex.start, every = past(item.id, sessions), real = every.filter((x) => !eased(x.session)), before = real.length ? real : every, goes = every.length, last = before.at(-1);
  const out = (t) => ({ kg: t.kg, reps: t.reps, goes, why: t.why, ...(t.topped ? { topped: true } : {}) });
  if (!last) return out({ kg: loaded ? firstLoad(ex, p, item.hi || 8) : null, reps: item.lo, why: loaded && !ex.start.bodyweight ? "First time, so this is a light guess." : "First time. See how it feels." });
  const mine = where ? before.filter((x) => x.session.programmeId === where.programmeId && x.session.sessionKey === where.key) : before;
  if (loaded && !mine.length && goes >= CALIBRATION) {                       // known from another day, with other reps: work the weight out from that
    const best = estimate(last, ex); if (best) return out({ kg: roundDown(ex, loadFor(best, Math.round((item.lo + item.hi) / 2), Math.max(2, item.minRir || 0)), p.units), reps: item.lo, why: "Worked out from what you've lifted on other days." });
  }
  const track = mine.length ? mine : before, first = goes - track.length; let st = null;
  for (const [i, x] of track.entries()) st = judge(item, x, st, first + i + 1, p.units);
  const since = where?.day ? daysBetween(last.on, where.day) : 0, lighter = (share) => roundDown(ex, st.kg * share, p.units);
  if (loaded && since >= 84) return { ...out({ kg: lighter(0.8), reps: item.lo, why: "It's been a while, so this is a lighter guess." }), goes: 0 };
  if (loaded && since >= 28) return out({ kg: lighter(0.9), reps: item.lo, why: "You haven't done this one for a month, so it starts a little lighter." });
  if (loaded && !ex.start.bodyweight && ex.flags.some((f) => p.healed?.[f] >= last.on)) return out({ kg: lighter(0.9), reps: item.lo, why: `First one back since your ${SORE[ex.flags.find((f) => p.healed?.[f] >= last.on)]} was sore, so a touch lighter.` });
  return out(loaded ? { ...st, kg: roundDown(ex, st.kg, p.units) } : st);
}

// ---- how strong a lift is
// The best estimated one-rep max in a session. Sets of ten or fewer, with a weight, done clean.
export function estimate(x, ex, { cleanOnly = false } = {}) {
  const good = x.sets.filter((s) => s.kg > 0 && s.reps > 0 && s.reps <= 10 && s.clean !== false && (!cleanOnly || !isCompound(ex) || s.clean === true));
  return good.length ? Math.max(...good.map((s) => oneRepMax(s.kg, s.reps, s.rir || 0))) : null;
}

// ---- easy weeks
// Same lifts, fewer sets, lighter, and plenty left in hand. House lines.
export const DELOAD = { sets: 0.6, load: 0.9, minRir: 4 }, EVERY = { Beginner: 8, Intermediate: 6, Advanced: 5, Elite: 4 };       // every Nth week is easy
export function easeOff(it, p, { sets = DELOAD.sets, drop, load = DELOAD.load, minRir = DELOAD.minRir, why = "Easy week. Lighter on purpose, so the hard weeks can land." } = {}) {
  const t = it.target, less = (n) => Math.max(1, drop != null ? n - drop : Math.round(n * sets)), n = less(it.sets), time = it.type === "time";
  return { ...it, sets: n, minRir: Math.max(it.minRir || 0, minRir), ...(it.back ? { back: { ...it.back, sets: less(it.back.sets) } } : {}),
    target: { ...t, kg: t.kg ? roundDown(it.ex, t.kg * load, p.units) : t.kg, reps: t.kg ? Math.min(t.reps, it.lo || t.reps) : Math.max(1, Math.round(t.reps * (time ? 0.8 : 0.7))), why } };
}
