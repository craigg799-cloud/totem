// Schedule & Split engine. Default is Craig's Shift Rotation (2 weeks on / 1 week off).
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
export const FOUR_LABELS = ["On 1", "On 2", "On 3", "On 4", "Off 1", "Off 2", "Off 3", "Off 4"];

const PATTERNS = new Set(["shift", "weekly", "flex"]);
const PRESETS = new Set(["2on1off", "4on4off"]);
const SPLIT_IDS = new Set(Object.keys(SPLITS));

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
  };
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
  return { pattern, shiftPreset, split, days, queue, fourAnchor };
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

export function scheduleLabel(s = loadSchedule()) {
  if (s.pattern === "flex") return `Flexible · ${splitOf(s).name}`;
  if (s.pattern === "weekly") return `Weekly · ${splitOf(s).name}`;
  if (s.shiftPreset === "4on4off") return "Shift (4 on / 4 off)";
  return "Shift (2 on / 1 off)";
}

export function fourDayIndex(s, date = new Date()) {
  const anchor = s.fourAnchor || iso(date);
  const n = daysBetween(anchor, iso(date));
  return ((n % 8) + 8) % 8;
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

export function shiftWeekSession(date, weekPlan, phase) {
  const row = phase === 2 ? weekPlan.off : weekPlan.shift;
  return (row && row[date.getDay()]) || null;
}

// Returns the planned session key, or null for rest. Does not apply deload or day overrides.
export function plannedKey(s, date, { weekPlan, phase, sessions }) {
  if (s.pattern === "flex") return queueSessionKey(s, sessions);
  if (s.pattern === "weekly") return weeklySessionKey(s, date, sessions);
  if (s.pattern === "shift" && s.shiftPreset === "4on4off") return fourSessionKey(s, date, sessions);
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
  const id = SPLIT_IDS.has(split) ? split : s.split;
  return saveSchedule({ ...s, split: id, days: [...SPLITS[id].defaultDays], queue: 0 });
}

export function setPattern(pattern, s = loadSchedule()) {
  const next = { ...s, pattern: PATTERNS.has(pattern) ? pattern : s.pattern };
  if (next.pattern === "shift" && next.shiftPreset === "4on4off" && !next.fourAnchor) next.fourAnchor = iso(new Date());
  return saveSchedule(next);
}

export function setShiftPreset(preset, s = loadSchedule()) {
  const next = { ...s, pattern: "shift", shiftPreset: PRESETS.has(preset) ? preset : "2on1off" };
  if (next.shiftPreset === "4on4off" && !next.fourAnchor) next.fourAnchor = iso(new Date());
  return saveSchedule(next);
}

export function toggleTrainDay(dow, s = loadSchedule()) {
  const n = Number(dow);
  if (!Number.isInteger(n) || n < 0 || n > 6) return s;
  const days = new Set(cleanDays(s.days, splitOf(s).defaultDays));
  if (days.has(n)) days.delete(n); else days.add(n);
  return saveSchedule({ ...s, days: [...days] });
}

export function setFourToday(index, s = loadSchedule()) {
  const i = ((Number(index) % 8) + 8) % 8;
  const d = new Date();
  d.setDate(d.getDate() - i);
  return saveSchedule({ ...s, pattern: "shift", shiftPreset: "4on4off", fourAnchor: iso(d) });
}

export function schedulePillHTML(esc, s = loadSchedule()) {
  return `<button type="button" class="chip sched-pill" data-act="schedopen" aria-haspopup="dialog">Schedule: ${esc(scheduleLabel(s))} ▾</button>`;
}

function patternBtn(id, title, sub, on) {
  return `<button type="button" class="sched-opt ${on ? "on" : ""}" data-act="schedpat" data-v="${id}">
    <strong>${title}</strong><span>${sub}</span></button>`;
}

export function scheduleSheetHTML({ esc, sessions, schedule }) {
  const s = schedule || loadSchedule();
  const split = splitOf(s);
  const q = queueKeys(s);
  const next = queueSessionKey(s, sessions);
  let body = "";

  body += `<div class="sched-pats">
    ${patternBtn("shift", "Shift Rotation", "Default is 2 weeks on / 1 week off. Optional 4-on / 4-off.", s.pattern === "shift")}
    ${patternBtn("weekly", "Standard Weekly", "Pick a split and the days you train: 3, 4, or 5.", s.pattern === "weekly")}
    ${patternBtn("flex", "Flexible · Next Session Up", "No fixed weekday. Train when you can, then advance the queue.", s.pattern === "flex")}
  </div>`;

  if (s.pattern === "shift") {
    body += `<div class="card"><h3>Shift preset</h3>
      <div class="chips">
        <button class="chip ${s.shiftPreset === "2on1off" ? "on" : ""}" data-act="schedshift" data-v="2on1off">2 on / 1 off</button>
        <button class="chip ${s.shiftPreset === "4on4off" ? "on" : ""}" data-act="schedshift" data-v="4on4off">4 on / 4 off</button>
      </div>
      <p class="muted small">${s.shiftPreset === "4on4off"
        ? "On days stay short (ferry or home). Off days use the gym sessions. Set which day of the cycle today is."
        : "Craig’s current cycle: Earlies, Lates, then a week off. Today, Train, and Tomorrow stay on this split unless you change it."}</p>`;
    if (s.shiftPreset === "4on4off") {
      const cur = fourDayIndex(s);
      body += `<p class="muted small">Today is ${FOUR_LABELS[cur]}.</p><div class="chips">${FOUR_LABELS.map((lab, i) =>
        `<button class="chip ${i === cur ? "on" : ""}" data-act="schedfour" data-v="${i}">${lab}</button>`).join("")}</div>`;
    }
    body += `</div>`;
  }

  if (s.pattern === "weekly" || s.pattern === "flex") {
    body += `<div class="card"><h3>Split</h3><div class="chips">${Object.values(SPLITS).map((sp) =>
      `<button class="chip ${s.split === sp.id ? "on" : ""}" data-act="schedsplit" data-v="${sp.id}">${esc(sp.name)} · ${esc(sp.hint)}</button>`).join("")}</div>
      <p class="muted small">${esc(split.blurb)}</p></div>`;
  }

  if (s.pattern === "weekly") {
    const days = new Set(cleanDays(s.days, split.defaultDays));
    body += `<div class="card"><h3>Training days</h3>
      <p class="muted small">Tap to add or remove a day. Sessions follow Monday-first order through the split.</p>
      <div class="chips">${[1, 2, 3, 4, 5, 6, 0].map((d) =>
        `<button class="chip ${days.has(d) ? "on" : ""}" data-act="schedday" data-v="${d}">${DOW_SHORT[d]}</button>`).join("")}</div>
      <p class="muted small">${days.size} training ${days.size === 1 ? "day" : "days"} this week.</p></div>`;
  }

  if (s.pattern === "flex") {
    body += `<div class="card"><div class="row between"><h3>Next Session Up</h3><span class="pill solid">${esc(sessions[next]?.name || "—")}</span></div>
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
    <div class="head"><div><span class="eyebrow">Schedule &amp; Split</span><h2>${esc(scheduleLabel(s))}</h2>
      <p class="muted small">Today, Train, and Tomorrow follow this choice. Shift Rotation (2 on / 1 off) is the default.</p></div>
      <button class="xbtn" data-act="close" aria-label="Close">✕</button></div>
    ${body}
    <button class="btn ghost block" data-act="close">Done</button>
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
