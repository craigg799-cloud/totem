// Schedule & Split engine. Default is Shift Rotation (2 weeks on / 1 week off).
// Other patterns persist under totem.schedule and travel with the Google Drive backup.

export const SCHEDULE_KEY = "totem.schedule";

export const DOW_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export const SPLITS = {
  fullbody: {
    id: "fullbody",
    name: "Full Body",
    hint: "3-day",
    defaultDays: [1, 3, 5],
    queue: ["fbA", "fbB", "fbC"],
    blurb: "Mon / Wed / Fri. Solid for beginners, busy weeks, and Simple Mode.",
  },
  upperlower: {
    id: "upperlower",
    name: "Upper / Lower",
    hint: "4-day",
    defaultDays: [1, 2, 4, 5],
    queue: ["upperA", "lowerA", "upperB", "lowerB"],
    blurb: "Mon / Tue / Thu / Fri. Balanced all-rounder.",
  },
  ppl3: {
    id: "ppl3",
    name: "Push / Pull / Legs",
    hint: "3-day",
    defaultDays: [1, 3, 5],
    queue: ["pushA", "pullA", "legsA"],
    blurb: "Classic hypertrophy rotation, three days a week.",
  },
  ppl6: {
    id: "ppl6",
    name: "Push / Pull / Legs",
    hint: "6-day",
    defaultDays: [1, 2, 3, 4, 5, 6],
    queue: ["pushA", "pullA", "legsA", "pushB", "pullB", "legsB"],
    blurb: "Push, pull, legs twice across the week.",
  },
};

export const FOUR_CYCLE = ["ferry", "home1", "ferry", "home2", "gym1", "gym2", "gym3", "gym4"];
export const ON_SESSIONS = ["ferry", "home1", "home2", "home3", "core"];
export const OFF_SESSIONS = ["gym1", "gym2", "gym3", "gym4", "gym5"];

const PATTERNS = new Set(["shift", "weekly", "flex"]);
const PRESETS = new Set(["2on1off", "2on2off", "4on4off", "custom"]);
const SPLIT_IDS = new Set(Object.keys(SPLITS));
const clampDays = (n, fallback) => {
  const v = Math.round(Number(n));
  return Number.isInteger(v) && v >= 1 && v <= 28 ? v : fallback;
};

const pad = (n) => String(n).padStart(2, "0");
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseISO = (s) => {
  const [y, m, d] = String(s || "").split("-").map(Number);
  return y && m && d ? new Date(y, m - 1, d) : null;
};
const DAY = 86400000;
const daysBetween = (a, b) => Math.round((parseISO(b) - parseISO(a)) / DAY);

export function defaultSchedule() {
  return {
    pattern: "shift",
    shiftPreset: "2on1off",
    split: "upperlower",
    days: [...SPLITS.upperlower.defaultDays],
    queue: 0,
    fourAnchor: null,
    daysOn: 2,
    daysOff: 2,
    cycleStart: null,
    workPhase: 0,
    overrides: {},
  };
}

const OVERRIDE_MODES = new Set(["normal", "off", "unavailable"]);
const OVERRIDE_OUTCOMES = new Set(["trained", "off", "unavailable"]);
const validHM = (s) => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(s || ""));
const validISO = (s) => typeof s === "string" && !!parseISO(s);

function cleanOverride(raw) {
  if (!raw || typeof raw !== "object") return null;
  const mode = OVERRIDE_MODES.has(raw.mode) ? raw.mode : "normal";
  const trainTime = validHM(raw.trainTime) ? raw.trainTime : null;
  const note = String(raw.note || "").slice(0, 80);
  const outcome = OVERRIDE_OUTCOMES.has(raw.outcome) ? raw.outcome : null;
  const completedAt = Number.isFinite(Number(raw.completedAt)) ? Number(raw.completedAt) : null;
  if (mode === "normal" && !trainTime && !note && !outcome) return null;
  return { mode, trainTime, note, outcome, completedAt };
}

function cleanOverrides(raw) {
  const out = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [k, v] of Object.entries(raw)) {
    if (!validISO(k)) continue;
    const o = cleanOverride(v);
    if (o) out[k] = o;
  }
  return out;
}

function cleanDays(days, fallback) {
  const src = Array.isArray(days) ? days : fallback;
  const out = [...new Set(src.map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n <= 6))].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
  return out.length ? out : [...fallback];
}

export function normaliseSchedule(raw) {
  const d = defaultSchedule();
  if (!raw || typeof raw !== "object") return d;
  const pattern = PATTERNS.has(raw.pattern) ? raw.pattern : d.pattern;
  const shiftPreset = PRESETS.has(raw.shiftPreset) ? raw.shiftPreset : d.shiftPreset;
  const split = SPLIT_IDS.has(raw.split) ? raw.split : d.split;
  const days = cleanDays(raw.days, SPLITS[split].defaultDays);
  const qLen = SPLITS[split].queue.length;
  let queue = Number(raw.queue);
  if (!Number.isInteger(queue)) queue = 0;
  queue = ((queue % qLen) + qLen) % qLen;
  const fourAnchor = typeof raw.fourAnchor === "string" && parseISO(raw.fourAnchor) ? raw.fourAnchor : null;
  const cycleStart = typeof raw.cycleStart === "string" && parseISO(raw.cycleStart) ? raw.cycleStart : fourAnchor;
  const daysOn = clampDays(raw.daysOn, shiftPreset === "4on4off" ? 4 : 2);
  const daysOff = clampDays(raw.daysOff, shiftPreset === "4on4off" ? 4 : shiftPreset === "2on1off" ? 1 : 2);
  const workPhase = Number(raw.workPhase) === 1 ? 1 : 0;
  const overrides = cleanOverrides(raw.overrides);
  return { pattern, shiftPreset, split, days, queue, fourAnchor: cycleStart, daysOn, daysOff, cycleStart, workPhase, overrides };
}

export function loadSchedule() {
  try {
    const raw = JSON.parse(localStorage.getItem(SCHEDULE_KEY));
    return normaliseSchedule(raw);
  } catch (e) {
    return defaultSchedule();
  }
}

export function saveSchedule(next) {
  const s = normaliseSchedule(next);
  try { localStorage.setItem(SCHEDULE_KEY, JSON.stringify(s)); } catch (e) {}
  return s;
}

export function isDefaultShift(s = loadSchedule()) {
  return s.pattern === "shift" && s.shiftPreset === "2on1off";
}

export function splitOf(s = loadSchedule()) {
  return SPLITS[s.split] || SPLITS.upperlower;
}

export function queueKeys(s = loadSchedule()) {
  return splitOf(s).queue.slice();
}

export function queueIndex(s = loadSchedule()) {
  const q = queueKeys(s);
  return ((s.queue % q.length) + q.length) % q.length;
}

export function queueSessionKey(s = loadSchedule(), sessions = {}) {
  const q = queueKeys(s);
  const start = queueIndex(s);
  for (let i = 0; i < q.length; i++) {
    const key = q[(start + i) % q.length];
    if (sessions[key]) return key;
  }
  return q[start] || null;
}

export function isDayRota(s = loadSchedule()) {
  return s.pattern === "shift" && s.shiftPreset !== "2on1off";
}

export function cycleLens(s = loadSchedule()) {
  if (s.shiftPreset === "2on2off") return { on: 2, off: 2 };
  if (s.shiftPreset === "4on4off") return { on: 4, off: 4 };
  if (s.shiftPreset === "custom") return { on: clampDays(s.daysOn, 2), off: clampDays(s.daysOff, 2) };
  return null;
}

export function scheduleLabel(s = loadSchedule()) {
  if (s.pattern === "flex") return `Flexible · ${splitOf(s).name}`;
  if (s.pattern === "weekly") return `Weekly · ${splitOf(s).name}`;
  if (s.shiftPreset === "2on2off") return "Shift (2 on / 2 off)";
  if (s.shiftPreset === "4on4off") return "Shift (4 on / 4 off)";
  if (s.shiftPreset === "custom") {
    const c = cycleLens(s);
    return `Shift (${c.on} on / ${c.off} off)`;
  }
  return "Shift (2 on / 1 off)";
}

export function scheduleSubtitle(s = loadSchedule()) {
  if (s.pattern === "flex") return `Flexible · ${splitOf(s).name}`;
  if (s.pattern === "weekly") return `Weekly · ${splitOf(s).name}`;
  if (s.shiftPreset === "2on2off") return "Shift · 2 on / 2 off";
  if (s.shiftPreset === "4on4off") return "Shift · 4 on / 4 off";
  if (s.shiftPreset === "custom") {
    const c = cycleLens(s);
    return `Shift · ${c.on} on / ${c.off} off`;
  }
  return "Shift · 2 on / 1 off";
}

export function cloneSchedule(s = loadSchedule()) {
  return normaliseSchedule({
    ...s,
    days: [...(s.days || [])],
    overrides: { ...(s.overrides || {}) },
  });
}

function scheduleCore(s) {
  const n = normaliseSchedule(s);
  return {
    pattern: n.pattern,
    shiftPreset: n.shiftPreset,
    split: n.split,
    days: n.days,
    queue: n.queue,
    daysOn: n.daysOn,
    daysOff: n.daysOff,
    cycleStart: n.cycleStart,
    workPhase: n.workPhase,
  };
}

export function scheduleChanged(from, to) {
  return JSON.stringify(scheduleCore(from)) !== JSON.stringify(scheduleCore(to));
}

export function isMajorScheduleChange(from, to) {
  const a = normaliseSchedule(from), b = normaliseSchedule(to);
  return a.pattern !== b.pattern
    || a.split !== b.split
    || a.shiftPreset !== b.shiftPreset
    || a.daysOn !== b.daysOn
    || a.daysOff !== b.daysOff
    || a.cycleStart !== b.cycleStart
    || JSON.stringify(a.days) !== JSON.stringify(b.days);
}

export function cycleStartOf(s, date = new Date()) {
  return s.cycleStart || s.fourAnchor || iso(date);
}

export function cycleDayIndex(s, date = new Date()) {
  const lens = cycleLens(s);
  if (!lens) return 0;
  const len = lens.on + lens.off;
  const n = daysBetween(cycleStartOf(s, date), iso(date));
  return ((n % len) + len) % len;
}

export function fourDayIndex(s, date = new Date()) {
  return cycleDayIndex({ ...s, shiftPreset: "4on4off" }, date);
}

export function isShiftWorkDay(s, date = new Date()) {
  const lens = cycleLens(s);
  if (!lens) return null;
  return cycleDayIndex(s, date) < lens.on;
}

export function rotaDayLabel(s, date = new Date()) {
  const lens = cycleLens(s);
  if (!lens) return "";
  const idx = cycleDayIndex(s, date);
  return idx < lens.on ? `On ${idx + 1}` : `Off ${idx - lens.on + 1}`;
}

export function rotaMealPhase(s, date = new Date()) {
  if (!isDayRota(s)) return null;
  return isShiftWorkDay(s, date) ? (s.workPhase === 1 ? 1 : 0) : 2;
}

export function rotaCue(s, date = new Date()) {
  if (!isDayRota(s)) return "";
  const work = isShiftWorkDay(s, date);
  const meal = work ? (s.workPhase === 1 ? "Lates" : "Earlies") : "Off";
  return `${work ? "Work day" : "Off day"} · ${rotaDayLabel(s, date)} · ${meal}`;
}

export function cycleSessionKeys(s = loadSchedule()) {
  if (s.shiftPreset === "4on4off") return [...new Set(FOUR_CYCLE)];
  const lens = cycleLens(s);
  if (!lens) return [];
  const on = ON_SESSIONS.slice(0, Math.max(1, Math.min(lens.on, ON_SESSIONS.length)));
  const off = OFF_SESSIONS.slice(0, Math.max(1, Math.min(lens.off, OFF_SESSIONS.length)));
  return [...new Set([...on, ...off])];
}

export function weeklySessionKey(s, date, sessions = {}) {
  const days = cleanDays(s.days, splitOf(s).defaultDays);
  const dow = date.getDay();
  const idx = days.indexOf(dow);
  if (idx < 0) return null;
  const q = queueKeys(s);
  const key = q[idx % q.length];
  return key && sessions[key] ? key : key || null;
}

export function fourSessionKey(s, date, sessions = {}) {
  const key = FOUR_CYCLE[fourDayIndex(s, date)];
  return key && sessions[key] ? key : key || null;
}

export function rotaSessionKey(s, date, sessions = {}) {
  if (s.shiftPreset === "4on4off") return fourSessionKey(s, date, sessions);
  const lens = cycleLens(s);
  if (!lens) return null;
  const idx = cycleDayIndex(s, date);
  const key = idx < lens.on ? ON_SESSIONS[idx % ON_SESSIONS.length] : OFF_SESSIONS[(idx - lens.on) % OFF_SESSIONS.length];
  return key && sessions[key] ? key : key || null;
}

export function shiftWeekSession(date, weekPlan, phase) {
  const row = phase === 2 ? weekPlan.off : weekPlan.shift;
  return (row && row[date.getDay()]) || null;
}

// Returns the planned session key, or null for rest. Does not apply deload or day overrides.
export function plannedKey(s, date, { weekPlan, phase, sessions }) {
  if (s.pattern === "flex") return queueSessionKey(s, sessions);
  if (s.pattern === "weekly") return weeklySessionKey(s, date, sessions);
  if (isDayRota(s)) return rotaSessionKey(s, date, sessions);
  return shiftWeekSession(date, weekPlan, phase);
}

export function tomorrowKey(s, date, ctx) {
  if (s.pattern === "flex") return queueSessionKey(s, ctx.sessions);
  return plannedKey(s, date, ctx);
}

export function advanceQueue(s = loadSchedule()) {
  const q = queueKeys(s);
  return saveSchedule({ ...s, queue: (queueIndex(s) + 1) % q.length });
}

export function setQueueToKey(key, s = loadSchedule()) {
  const q = queueKeys(s);
  const i = q.indexOf(key);
  if (i < 0) return s;
  return saveSchedule({ ...s, queue: i });
}

export function noteFinishedSession(tpl, s = loadSchedule()) {
  if (s.pattern !== "flex" || !tpl) return s;
  const q = queueKeys(s);
  const i = q.indexOf(tpl);
  if (i < 0) return s;
  return saveSchedule({ ...s, queue: (i + 1) % q.length });
}

export function applySplit(split, s = loadSchedule()) {
  return saveSchedule(draftSplit(split, s));
}

function withCycleStart(next) {
  if (next.pattern === "shift" && next.shiftPreset !== "2on1off" && !next.cycleStart) {
    next.cycleStart = iso(new Date());
    next.fourAnchor = next.cycleStart;
  }
  if (next.shiftPreset === "2on2off") { next.daysOn = 2; next.daysOff = 2; }
  if (next.shiftPreset === "4on4off") { next.daysOn = 4; next.daysOff = 4; }
  return next;
}

export function draftSplit(split, s = loadSchedule()) {
  const id = SPLIT_IDS.has(split) ? split : s.split;
  return normaliseSchedule({ ...cloneSchedule(s), split: id, days: [...SPLITS[id].defaultDays], queue: 0 });
}

export function draftPattern(pattern, s = loadSchedule()) {
  const next = cloneSchedule(s);
  next.pattern = PATTERNS.has(pattern) ? pattern : next.pattern;
  return normaliseSchedule(withCycleStart(next));
}

export function draftShiftPreset(preset, s = loadSchedule()) {
  const next = cloneSchedule(s);
  next.pattern = "shift";
  next.shiftPreset = PRESETS.has(preset) ? preset : "2on1off";
  if (next.shiftPreset === "custom") {
    next.daysOn = clampDays(next.daysOn, 2);
    next.daysOff = clampDays(next.daysOff, 2);
  }
  return normaliseSchedule(withCycleStart(next));
}

export function draftDaysOn(n, s = loadSchedule()) {
  return normaliseSchedule(withCycleStart({ ...cloneSchedule(s), pattern: "shift", shiftPreset: "custom", daysOn: clampDays(n, s.daysOn || 2) }));
}

export function draftDaysOff(n, s = loadSchedule()) {
  return normaliseSchedule(withCycleStart({ ...cloneSchedule(s), pattern: "shift", shiftPreset: "custom", daysOff: clampDays(n, s.daysOff || 2) }));
}

export function draftCycleStart(date, s = loadSchedule()) {
  const start = typeof date === "string" && parseISO(date) ? date : iso(new Date());
  return normaliseSchedule({ ...cloneSchedule(s), pattern: "shift", cycleStart: start, fourAnchor: start });
}

export function draftWorkPhase(phase, s = loadSchedule()) {
  return normaliseSchedule({ ...cloneSchedule(s), workPhase: Number(phase) === 1 ? 1 : 0 });
}

export function draftTrainDay(dow, s = loadSchedule()) {
  const n = Number(dow);
  if (!Number.isInteger(n) || n < 0 || n > 6) return cloneSchedule(s);
  const days = new Set(cleanDays(s.days, splitOf(s).defaultDays));
  if (days.has(n)) days.delete(n); else days.add(n);
  return normaliseSchedule({ ...cloneSchedule(s), days: [...days] });
}

export function draftRotaToday(index, s = loadSchedule()) {
  const lens = cycleLens(s) || { on: 4, off: 4 };
  const len = lens.on + lens.off;
  const i = ((Number(index) % len) + len) % len;
  const d = new Date();
  d.setDate(d.getDate() - i);
  const start = iso(d);
  return normaliseSchedule({ ...cloneSchedule(s), pattern: "shift", cycleStart: start, fourAnchor: start });
}

export function draftQueueToKey(key, s = loadSchedule()) {
  const q = queueKeys(s);
  const i = q.indexOf(key);
  if (i < 0) return cloneSchedule(s);
  return normaliseSchedule({ ...cloneSchedule(s), queue: i });
}

export function draftAdvanceQueue(s = loadSchedule()) {
  const q = queueKeys(s);
  return normaliseSchedule({ ...cloneSchedule(s), queue: (queueIndex(s) + 1) % q.length });
}

export function setPattern(pattern, s = loadSchedule()) {
  return saveSchedule(draftPattern(pattern, s));
}

export function setShiftPreset(preset, s = loadSchedule()) {
  return saveSchedule(draftShiftPreset(preset, s));
}

export function setDaysOn(n, s = loadSchedule()) {
  return saveSchedule(draftDaysOn(n, s));
}

export function setDaysOff(n, s = loadSchedule()) {
  return saveSchedule(draftDaysOff(n, s));
}

export function setCycleStart(date, s = loadSchedule()) {
  return saveSchedule(draftCycleStart(date, s));
}

export function setWorkPhase(phase, s = loadSchedule()) {
  return saveSchedule(draftWorkPhase(phase, s));
}

export function toggleTrainDay(dow, s = loadSchedule()) {
  return saveSchedule(draftTrainDay(dow, s));
}

export function setRotaToday(index, s = loadSchedule()) {
  return saveSchedule(draftRotaToday(index, s));
}

export function setFourToday(index, s = loadSchedule()) {
  return setRotaToday(index, { ...s, pattern: "shift", shiftPreset: "4on4off", daysOn: 4, daysOff: 4 });
}

export function schedulePillHTML(esc, s = loadSchedule()) {
  return `<button type="button" class="chip sched-pill" data-act="schedopen" aria-haspopup="dialog">Schedule: ${esc(scheduleLabel(s))} ▾</button>`;
}

function patternBtn(id, title, sub, on) {
  return `<button type="button" class="sched-opt ${on ? "on" : ""}" data-act="schedpat" data-v="${id}">
    <strong>${title}</strong><span>${sub}</span></button>`;
}

export function scheduleSheetHTML({ esc, sessions, schedule, confirmPending = false }) {
  const s = schedule || loadSchedule();
  const split = splitOf(s);
  const q = queueKeys(s);
  const next = queueSessionKey(s, sessions);
  let body = "";

  body += `<div class="sched-pats">
    ${patternBtn("shift", "Shift Rotation", "Default is 2 weeks on / 1 week off. Also 2/2, 4/4, or a custom cycle.", s.pattern === "shift")}
    ${patternBtn("weekly", "Standard Weekly", "Pick a split and the days you train: 3, 4, or 5.", s.pattern === "weekly")}
    ${patternBtn("flex", "Flexible · Next Session Up", "No fixed weekday. Train when you can, then advance the queue.", s.pattern === "flex")}
  </div>`;

  if (s.pattern === "shift") {
    const lens = cycleLens(s);
    body += `<div class="sheet-sec"><h3>Shift preset</h3>
      <div class="chips">
        <button class="chip ${s.shiftPreset === "2on1off" ? "on" : ""}" data-act="schedshift" data-v="2on1off">2 on / 1 off</button>
        <button class="chip ${s.shiftPreset === "2on2off" ? "on" : ""}" data-act="schedshift" data-v="2on2off">2 on / 2 off</button>
        <button class="chip ${s.shiftPreset === "4on4off" ? "on" : ""}" data-act="schedshift" data-v="4on4off">4 on / 4 off</button>
        <button class="chip ${s.shiftPreset === "custom" ? "on" : ""}" data-act="schedshift" data-v="custom">Custom</button>
      </div>`;
    if (s.shiftPreset === "2on1off") {
      body += `<p class="muted small">Default cycle: Earlies, Lates, then a week off. Today, Train, and Tomorrow stay on this split unless you change it. Shift times live in Settings → My details.</p>`;
    } else {
      body += `<p class="muted small">On days stay short (ferry or home). Off days use the gym sessions. Meal and pack cues follow work days and off days.</p>`;
      if (s.shiftPreset === "custom") {
        body += `<div class="sched-custom">
          <label>Days on<input type="number" inputmode="numeric" min="1" max="28" value="${lens.on}" data-act="schedon"></label>
          <label>Days off<input type="number" inputmode="numeric" min="1" max="28" value="${lens.off}" data-act="schedoff"></label>
        </div>`;
      }
      body += `<label class="sched-date">Cycle start date<input type="date" value="${esc(cycleStartOf(s))}" data-act="schedstart"></label>
        <p class="muted small">Today is ${esc(rotaDayLabel(s))} · ${isShiftWorkDay(s) ? "work day" : "off day"}.</p>`;
      const len = lens.on + lens.off;
      if (len <= 8) {
        const cur = cycleDayIndex(s);
        body += `<div class="chips">${Array.from({ length: len }, (_, i) => {
          const lab = i < lens.on ? `On ${i + 1}` : `Off ${i - lens.on + 1}`;
          return `<button class="chip ${i === cur ? "on" : ""}" data-act="schedfour" data-v="${i}">${lab}</button>`;
        }).join("")}</div>`;
      }
      body += `<p class="muted small">Work-day meals</p><div class="chips">
        <button class="chip ${s.workPhase !== 1 ? "on" : ""}" data-act="schedwork" data-v="0">Earlies</button>
        <button class="chip ${s.workPhase === 1 ? "on" : ""}" data-act="schedwork" data-v="1">Lates</button>
      </div>`;
    }
    body += `</div>`;
  }

  if (s.pattern === "weekly" || s.pattern === "flex") {
    body += `<div class="sheet-sec"><h3>Split</h3><div class="chips">${Object.values(SPLITS).map((sp) =>
      `<button class="chip ${s.split === sp.id ? "on" : ""}" data-act="schedsplit" data-v="${sp.id}">${esc(sp.name)} · ${esc(sp.hint)}</button>`).join("")}</div>
      <p class="muted small">${esc(split.blurb)}</p></div>`;
  }

  if (s.pattern === "weekly") {
    const days = new Set(cleanDays(s.days, split.defaultDays));
    body += `<div class="sheet-sec"><h3>Training days</h3>
      <p class="muted small">Tap to add or remove a day. Sessions follow Monday-first order through the split.</p>
      <div class="chips">${[1, 2, 3, 4, 5, 6, 0].map((d) =>
        `<button class="chip ${days.has(d) ? "on" : ""}" data-act="schedday" data-v="${d}">${DOW_SHORT[d]}</button>`).join("")}</div>
      <p class="muted small">${days.size} training ${days.size === 1 ? "day" : "days"} this week.</p></div>`;
  }

  if (s.pattern === "flex") {
    body += `<div class="sheet-sec"><div class="row between"><h3>Next Session Up</h3><span class="pill solid">${esc(sessions[next]?.name || "—")}</span></div>
      <p class="muted small">Whenever you show up, this is the session. Mark it done to move the queue on, or tap another session to skip ahead.</p>
      <div class="list small">${q.map((k, i) => {
        const t = sessions[k];
        const on = k === next;
        return `<div class="li"><span>${on ? "<strong>Next · </strong>" : ""}${esc(t?.name || k)}${t ? ` <span class="muted">· ${esc(t.sub)}</span>` : ""}</span>
          <button class="chip ${on ? "on" : ""}" data-act="schedpick" data-v="${k}">${on ? "Next up" : "Skip to"}</button></div>`;
      }).join("")}</div>
      <button class="btn primary block" data-act="schedadvance">Mark session done → Advance queue</button></div>`;
  }

  return `<div class="backdrop" data-act="close"></div><div class="sheet schedsheet" role="dialog" aria-label="Schedule and Split"><div class="grab"></div><div class="sc">
    <div class="head"><div><h2>Schedule &amp; Split</h2>
      <p class="muted small">${esc(scheduleLabel(s))} · taps stay as a draft until you save.</p></div>
      <button class="xbtn" data-act="close" aria-label="Close">✕</button></div>
    ${body.replaceAll('<div class="card">', '<div class="sheet-sec">').replaceAll('<div class="card"><div class="row between">', '<div class="sheet-sec"><div class="row between">')}
    ${confirmPending ? `<p class="flag warn">This changes your whole schedule. Tap Confirm to apply.</p>` : `<p class="muted small">Closing without saving leaves your live schedule untouched.</p>`}
    <div class="sheet-actions">
      <button class="btn ghost" data-act="close">Cancel</button>
      <button class="btn primary" data-act="schedsave">${confirmPending ? "Confirm schedule change" : "Save schedule"}</button>
    </div>
  </div></div>`;
}

export function flexQueueCardHTML({ esc, sessions, schedule, key }) {
  const s = schedule || loadSchedule();
  if (s.pattern !== "flex") return "";
  const q = queueKeys(s);
  const next = key || queueSessionKey(s, sessions);
  const t = next && sessions[next];
  return `<div class="card sched-flex"><div class="row between"><h3>Next Session Up</h3><span class="pill solid">${esc(t?.name || "Queue")}</span></div>
    <p class="muted small">Flexible week · no fixed weekday. Train this session when you can, then advance the queue.</p>
    <div class="chips">${q.map((k) => `<button class="chip ${k === next ? "on" : ""}" data-act="schedpick" data-v="${k}">${esc(sessions[k]?.name || k)}</button>`).join("")}</div>
    <button class="btn ghost block" data-act="schedadvance">Mark session done → Advance queue</button></div>`;
}

export function getOverride(dateIso, s = loadSchedule()) {
  return cleanOverride(s.overrides?.[dateIso]) || null;
}

export function isUnavailableDay(dateIso, s = loadSchedule()) {
  const o = getOverride(dateIso, s);
  return o?.mode === "unavailable" || o?.outcome === "unavailable";
}

export function dayTrainTime(dateIso, s = loadSchedule()) {
  return getOverride(dateIso, s)?.trainTime || null;
}

export function setDayOverride(dateIso, patch, s = loadSchedule()) {
  if (!validISO(dateIso)) return s;
  const overrides = { ...(s.overrides || {}) };
  const next = cleanOverride({ ...(overrides[dateIso] || { mode: "normal" }), ...patch });
  if (next) overrides[dateIso] = next; else delete overrides[dateIso];
  return saveSchedule({ ...s, overrides });
}

export function replaceDayOverride(dateIso, raw, s = loadSchedule()) {
  if (!validISO(dateIso)) return s;
  const overrides = { ...(s.overrides || {}) };
  const next = cleanOverride(raw);
  if (next) overrides[dateIso] = next; else delete overrides[dateIso];
  return saveSchedule({ ...s, overrides });
}

export function dayDraftFrom(dateIso, s = loadSchedule()) {
  const o = getOverride(dateIso, s) || { mode: "normal", trainTime: null, note: "", outcome: null };
  return { dateIso, mode: o.mode || "normal", trainTime: o.trainTime || null, note: o.note || "", outcome: o.outcome || null };
}

export function hmNow(d = new Date()) {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function hmMinsLocal(s) {
  const [h, m] = String(s || "0:0").split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function trainTimeAllowed(dateIso, hm, now = new Date()) {
  if (!validHM(hm) || !validISO(dateIso)) return false;
  if (dateIso !== iso(now)) return true;
  return hmMinsLocal(hm) >= now.getHours() * 60 + now.getMinutes();
}

export function nextHourHM(now = new Date()) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours() + 1, 0, 0, 0);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function timePills(dateIso, now = new Date()) {
  const pills = [
    [nextHourHM(now), "Next hour"],
    ["12:30", "Lunch"],
    ["15:30", "Afternoon"],
    ["17:30", "Evening"],
  ];
  return pills.filter(([t]) => trainTimeAllowed(dateIso, t, now));
}

export function adjustDayControlsHTML(dateIso, label = "Adjust day") {
  const o = getOverride(dateIso);
  const bits = [];
  if (o?.mode === "off") bits.push("Day off");
  if (o?.mode === "unavailable") bits.push("Unavailable");
  if (o?.trainTime) bits.push(o.trainTime);
  return `<button type="button" class="chip" data-act="adjustopen" data-v="${escAttr(dateIso)}">${label}${bits.length ? " · " + bits.join(" · ") : ""}</button>`;
}

function escAttr(s) {
  return String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

export function adjustSheetHTML({ esc, dateIso, past = false, error = "", now = new Date(), draft = null }) {
  if (past) return pastDaySheetHTML({ esc, dateIso, error, draft });
  const o = draft || getOverride(dateIso) || { mode: "normal", trainTime: null, note: "", outcome: null };
  const liveToday = dateIso === iso(now);
  const min = liveToday ? hmNow(now) : "";
  const pills = timePills(dateIso, now);
  return `<div class="backdrop" data-act="close"></div><div class="sheet adjustsheet" role="dialog" aria-label="Adjust day"><div class="grab"></div><div class="sc">
    <div class="head"><div><h2>Adjust day</h2>
      <p class="muted small">${esc(dateIso)}${liveToday ? " · live day, times from now onward." : " · any time of day is fine."}</p></div>
      <button class="xbtn" data-act="close" aria-label="Close">✕</button></div>
    <div class="sheet-sec"><h3>Day type</h3>
      <div class="seg3">
        <button class="${o.mode === "normal" ? "on" : ""}" data-act="daymode" data-v="normal">Normal</button>
        <button class="${o.mode === "off" ? "on" : ""}" data-act="daymode" data-v="off">Day Off</button>
        <button class="${o.mode === "unavailable" ? "on" : ""}" data-act="daymode" data-v="unavailable">Unavailable</button>
      </div>
      <p class="muted small">${o.mode === "off"
        ? "This day upgrades to a full off-day gym session and off-day meal / prep cues."
        : o.mode === "unavailable"
          ? "Marked unavailable. It does not count as a miss. Flexible queue holds the next workout until you are back."
          : "Follows the active Schedule & Split."}</p>
    </div>
    <div class="sheet-sec"><h3>What time are you training?</h3>
      <label class="sched-date">Training time<input type="time" data-act="daytime" value="${esc(o.trainTime || "")}" ${min ? `min="${min}"` : ""}></label>
      <div class="time-grid">${pills.map(([t, n]) => `<button class="chip ${o.trainTime === t ? "on" : ""}" data-act="daypill" data-v="${t}">${n}</button>`).join("")}</div>
      ${error ? `<p class="flag warn">${esc(error)}</p>` : `<p class="muted small">${liveToday ? "Pick a time from now onward. Nothing applies until you tap Apply to day." : "Smart Timing rebuilds around this time after you apply."}</p>`}
      ${o.trainTime ? `<button class="chip" data-act="daytimeclear">Clear training time</button>` : ""}
    </div>
    <div class="sheet-actions">
      <button class="btn ghost" data-act="close">Cancel</button>
      <button class="btn primary" data-act="dayapply">Apply to day</button>
    </div>
  </div></div>`;
}

export function pastDaySheetHTML({ esc, dateIso, error = "", draft = null }) {
  const o = draft || getOverride(dateIso) || { mode: "normal", trainTime: null, note: "", outcome: null };
  const outcome = o.outcome || (o.mode === "off" ? "off" : o.mode === "unavailable" ? "unavailable" : "");
  return `<div class="backdrop" data-act="close"></div><div class="sheet adjustsheet" role="dialog" aria-label="Log / Alter Completed Day"><div class="grab"></div><div class="sc">
    <div class="head"><div><h2>Log / Alter Completed Day</h2>
      <p class="muted small">${esc(dateIso)} · any actual training time is fine.</p></div>
      <button class="xbtn" data-act="close" aria-label="Close">✕</button></div>
    <div class="sheet-sec">
      <label class="sched-date">Completed day<input type="date" data-act="pastdate" value="${esc(dateIso)}" max="${esc(iso(new Date()))}"></label>
    </div>
    <div class="sheet-sec"><h3>What actually happened</h3>
      <div class="seg3">
        <button class="${outcome === "trained" ? "on" : ""}" data-act="dayout" data-v="trained">Trained</button>
        <button class="${outcome === "off" ? "on" : ""}" data-act="dayout" data-v="off">Day Off</button>
        <button class="${outcome === "unavailable" ? "on" : ""}" data-act="dayout" data-v="unavailable">Unavailable</button>
      </div>
    </div>
    <div class="sheet-sec"><h3>Actual training time</h3>
      <label class="sched-date">Training time<input type="time" data-act="daytime" value="${esc(o.trainTime || "")}"></label>
      ${error ? `<p class="flag warn">${esc(error)}</p>` : `<p class="muted small">Nothing is written until you tap Save.</p>`}
    </div>
    <div class="sheet-sec">
      <label class="sched-date">Factual note<input type="text" maxlength="80" data-act="daynote" value="${esc(o.note || "")}" placeholder="Optional one-line note"></label>
    </div>
    <div class="sheet-actions">
      <button class="btn ghost" data-act="close">Cancel</button>
      <button class="btn primary" data-act="pastsave">Save</button>
    </div>
  </div></div>`;
}

export function adaptedBadgeHTML(info) {
  if (!info) return "";
  const time = info.time ? ` plan built around ${info.time},` : "";
  return `<div class="card adapt-badge"><div class="row between"><h3>Adapted &amp; locked in</h3><span class="pill solid">Done</span></div>
    <p class="muted small">Adapted &amp; locked in —${time} completed.</p></div>`;
}
