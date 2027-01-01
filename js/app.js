import { LIBRARY } from "./library.js";
import { META, EXTRAS, SESSIONS, WEEK_PLAN, PHASES, ACCENTS, QUOTES } from "./plan.js";
import {
  getMe, setMe, exportMe, meFromImport, applyMeToPlan, greetLine, shiftStartOn, shiftLineOn, calibrationGuessCopy,
  bedOn, trainSlotOn, setBed,
} from "./me.js";
import {
  ensureFigure, figureFailed, weekLight, planLight, drawBody, bindFigure, figureCanvasHTML, hasLift, moveBody, turnFigure, onFigureBack,
} from "./figure.js";
import { MUSCLES } from "./muscles.js";
import { figure, miniFigure, paint, turntable, setAngle, TURN } from "./bodymap.js";
import {
  breathLaunchCard, breathOverlayHTML, paintBreathUI, protocolById, recoverCyclesForRest,
  startBreathSession, pauseBreathSession, resetBreathSession, stopBreathSession, tickBreath,
  breathRunning, breathActive, breathEnded, breathPrefs, saveBreathPrefs,
  recommendedFocusId, focusOptionById, FOCUS_LOG_ID,
} from "./breath.js";
import { cleanFoodSimpleHTML, cleanFoodProHTML } from "./cleanfood.js";
import {
  postureSimpleHTML, postureProHTML, postureCueHTML, loadPosture,
  toggleArea, setStature, toggleTick,
} from "./posture.js";
import {
  intensityStripHTML, intensityBadgesHTML, restPauseTimerHTML, loadIntensity,
  setFormOk, setUnlocked, toggleTick as toggleIntensityTick, methodsFor,
} from "./intensity.js";
import {
  SCHEDULE_KEY, loadSchedule, saveSchedule, cloneSchedule, isDefaultShift, isDayRota, isShiftWorkDay,
  scheduleLabel, scheduleSubtitle, rotaMealPhase, rotaCue, cycleSessionKeys,
  plannedKey, queueKeys, advanceQueue, setQueueToKey, noteFinishedSession,
  draftPattern, draftShiftPreset, draftSplit, draftTrainDay, draftDaysOn, draftDaysOff,
  draftCycleStart, draftWorkPhase, draftRotaToday, draftQueueToKey, draftAdvanceQueue,
  scheduleChanged, isMajorScheduleChange,
  scheduleSheetHTML, flexQueueCardHTML,
  getOverride, isUnavailableDay, dayTrainTime, setDayOverride, replaceDayOverride, dayDraftFrom, trainTimeAllowed,
  adjustSheetHTML, pastDaySheetHTML, adaptedBadgeHTML,
} from "./schedule.js";
import {
  isTimedExercise, isLoadedExercise, isPerSideHold, canOptionalLoad, effortLabels,
  holdPrefs, toggleHoldAuto, toggleHoldMute, bindHold, holdCardHTML, paintHoldUI,
  startHold, pauseHold, resumeHold, resetHold, stopHold, stopHoldEarly, skipPrep,
  startPrep, startReadyForSet, holdRunning, holdActive, holdNeedsWake, holdState,
  syncHoldTarget, clearHoldInterval, restartHoldInterval,
} from "./hold.js";

// ---------- exercise catalogue ----------
const EX = {};
for (const e of LIBRARY) EX[e.id] = { ...e, ...META[e.id] };
for (const e of EXTRAS) EX[e.id] = { ...e, gif: null };
const BUNDLED_SESSION_KEYS = new Set(Object.keys(SESSIONS));

// ---------- synced plan (data/plan.json) ----------
// Editable content (meals, shop items, tips, sessions, week plan, quotes) lives in data/plan.json.
// It is fetched network-first on every open, and the last good copy is kept in localStorage for instant, offline start.
const PLAN_KEY = "totem.plan";
const DOW = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
let PLAN = null;
function applyPlan(p) {
  if (!p || typeof p !== "object" || !p.meals || !p.phases || !p.items) return false;
  PLAN = p;
  applyMeToPlan(PLAN);
  if (p.sessions && typeof p.sessions === "object") {
    const ok = {};
    for (const [k, t] of Object.entries(p.sessions)) if (t && t.name && Array.isArray(t.items) && t.items.length && t.items.every((i) => EX[i.id])) ok[k] = t;
    if (Object.keys(ok).length) { for (const k of Object.keys(SESSIONS)) if (!ok[k] && k !== "deload" && !BUNDLED_SESSION_KEYS.has(k)) delete SESSIONS[k]; Object.assign(SESSIONS, ok); }
  }
  if (p.weekPlan) for (const w of ["shift", "off"]) { const o = p.weekPlan[w]; if (o && typeof o === "object") WEEK_PLAN[w] = DOW.map((d) => o[d] ?? null); }
  if (Array.isArray(p.quotes) && p.quotes.length) QUOTES.splice(0, QUOTES.length, ...p.quotes);
  return true;
}
try { applyPlan(JSON.parse(localStorage.getItem(PLAN_KEY))); } catch (e) {}
async function syncPlan() {
  try {
    const r = await fetch("data/plan.json", { cache: "no-store" });
    if (!r.ok) return;
    const txt = JSON.stringify(await r.json());
    if (txt === localStorage.getItem(PLAN_KEY) && PLAN) return;
    if (applyPlan(JSON.parse(txt))) { localStorage.setItem(PLAN_KEY, txt); if (!(S.active && tab === "train")) render(); }
  } catch (e) {}
}

// ---------- dates ----------
const pad = (n) => String(n).padStart(2, "0");
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseISO = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const mondayOf = (d) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
const DAY = 86400000;
const daysBetween = (a, b) => Math.round((parseISO(b) - parseISO(a)) / DAY);
const fmtDate = (s) => parseISO(s).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
const addDays = (d, n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; };
const tomorrowDate = () => addDays(new Date(), 1);

// ---------- state ----------
const KEY = "totem.v1";
function fresh() {
  return {
    version: 1,
    startDate: iso(new Date()),
    settings: { accent: "#00E8C4", light: false, deload: false, anchor: { week: iso(mondayOf(new Date())), phase: 0 } },
    ex: {}, sessions: [], active: null, lastSummary: null, sessionOverride: {}, callus: { reps: [] },
  };
}
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.version === 1) return s; } catch (e) {}
  return null;
}
let S = load() || fresh();
S.settings.weekOverride ||= {}; S.dayType ||= {}; S.shopTicks ||= {}; S.sessionOverride ||= {};
S.callus ||= { reps: [] }; if (!Array.isArray(S.callus.reps)) S.callus.reps = [];
const save = () => localStorage.setItem(KEY, JSON.stringify(S));
save();

const TAB_IDS = ["today", "tomorrow", "train", "eat", "shop", "progress"];
const NAV_KEY = "totem.nav";
const NAV_SESSION = "totem.nav.session";
const validTab = (v) => (TAB_IDS.includes(v) ? v : "");
function loadNav() {
  try {
    const n = JSON.parse(localStorage.getItem(NAV_KEY));
    if (n && typeof n === "object") return n;
  } catch (e) {}
  return {};
}
function loadNavSession() {
  try {
    const n = JSON.parse(sessionStorage.getItem(NAV_SESSION));
    if (n && typeof n === "object") return n;
  } catch (e) {}
  return null;
}
function navType() {
  try { return performance.getEntriesByType("navigation")[0]?.type || "navigate"; } catch (e) { return "navigate"; }
}
const NAV = loadNav();
const NAV_SESS = loadNavSession();
const NAV_BOOT = NAV_SESS && typeof NAV_SESS === "object" ? { ...NAV, ...NAV_SESS } : NAV;
// Capture the launch query before replaceState rewrites it. Installed PWAs often reload start_url
// or the original shortcut URL (?tab=train) on pull-to-refresh, which must not beat the in-session tab.
const BOOT_URL_TAB = validTab(new URLSearchParams(location.search).get("tab"));
function bootTab() {
  const saved = validTab(NAV.tab);
  const sessTab = validTab(NAV_SESS?.tab);
  const type = navType();
  if (sessTab) {
    if (type === "reload" || type === "back_forward") return sessTab;
    const launch = validTab(NAV_SESS.launch) || "";
    // Same PWA session, fresh navigation back to the original launch/shortcut URL.
    if (BOOT_URL_TAB && launch && BOOT_URL_TAB === launch && sessTab !== BOOT_URL_TAB) return sessTab;
    if (BOOT_URL_TAB) return BOOT_URL_TAB;
    return sessTab;
  }
  if (type === "reload" && saved) return saved;
  return BOOT_URL_TAB || saved || "today";
}
let tab = bootTab();
let overlay = null; // "settings" | "rest" | "library:<id>"
try { history.scrollRestoration = "manual"; } catch (e) {}
let navScrollPending = true;
function syncTabUrl() {
  try {
    const u = new URL(location.href);
    u.searchParams.set("tab", tab);
    const next = u.pathname + u.search + u.hash;
    if (next !== location.pathname + location.search + location.hash) history.replaceState(history.state, "", next);
  } catch (e) {}
}
function saveNav() {
  const eat = eatDay == null ? null : eatDay;
  const snap = {
    tab,
    y: navScrollPending ? Math.max(0, Math.round(Number(NAV_BOOT.y) || 0)) : Math.max(0, Math.round(window.scrollY || 0)),
    viewWeek: viewWeek === 1 ? 1 : 0,
    eatDay: Number.isInteger(eat) && eat >= 0 && eat <= 6 ? eat : null,
    eatView: eatView === "clean" ? "clean" : "plan",
    progressView: progressView === "posture" ? "posture" : "progress",
    tmrMore: !!tmrMore,
  };
  try { localStorage.setItem(NAV_KEY, JSON.stringify(snap)); } catch (e) {}
  try {
    const prev = loadNavSession();
    const launch = prev && "launch" in prev ? (validTab(prev.launch) || "") : BOOT_URL_TAB;
    sessionStorage.setItem(NAV_SESSION, JSON.stringify({ ...snap, launch }));
  } catch (e) {}
}
function setTab(next, { scroll = true } = {}) {
  const prev = tab;
  tab = validTab(next) || "today";
  overlay = null;
  navScrollPending = false;
  if (prev === "train" && tab !== "train" && holdRunning()) pauseHold();
  if (tab !== "train") clearHoldInterval();
  else restartHoldInterval();
  syncTabUrl();
  render();
  if (scroll) scrollTo(0, 0);
  saveNav();
}
function restoreNavScroll() {
  if (!navScrollPending) return;
  const y = Number(NAV_BOOT.y);
  if (!(y > 0) || restScrollPending) { navScrollPending = false; return; }
  const go = () => scrollTo(0, y);
  requestAnimationFrame(() => {
    go();
    requestAnimationFrame(() => { go(); navScrollPending = false; saveNav(); });
  });
}

// ---------- simple / pro mode ----------
const MODE_KEY = "totem.mode";
function loadMode() {
  try { return localStorage.getItem(MODE_KEY) === "simple" ? "simple" : "pro"; } catch (e) { return "pro"; }
}
let MODE = loadMode();
const isSimple = () => MODE === "simple";
const simpleOpen = { today: false, train: false, eat: false, tomorrow: false, cues: false, timing: false };
let intensityOpen = "";  // "partials" | "restpause" on the open Workout exercise; in-memory only
let intensityEx = "";    // exercise id for the open finisher cue
let finishersOpen = false;  // collapsed Finishers row at the bottom of Train
let rpTimer = null;  // { end, ended } 15 s rest-pause mini-rest; in-memory only
let rpTick = null;
function setMode(m) {
  MODE = m === "simple" ? "simple" : "pro";
  try { localStorage.setItem(MODE_KEY, MODE); } catch (e) {}
  simpleOpen.today = simpleOpen.train = simpleOpen.eat = simpleOpen.tomorrow = simpleOpen.cues = simpleOpen.timing = false;
  render();
}
function renderModeToggle() {
  const seg = document.getElementById("modeSeg");
  if (!seg) return;
  seg.querySelectorAll("button").forEach((b) => {
    const on = b.dataset.v === MODE;
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", on ? "true" : "false");
  });
  document.documentElement.classList.toggle("simple", isSimple());
  document.documentElement.classList.toggle("pro", !isSimple());
  seg.hidden = tab === "train";
}

// ---------- schedule ----------
function phaseIndex(date = new Date()) {
  const ov = getOverride(iso(date));
  if (ov?.mode === "off" || ov?.mode === "unavailable") return 2;
  const meal = rotaMealPhase(loadSchedule(), date);
  if (meal != null) return meal;
  const o = S.settings.weekOverride?.[iso(mondayOf(date))];
  return o == null ? phaseAuto(date) : o;
}
function phaseAuto(date = new Date()) {
  const a = S.settings.anchor;
  const weeks = Math.floor(daysBetween(a.week, iso(mondayOf(date))) / 7);
  return (((a.phase + weeks) % 3) + 3) % 3;
}
function offDaySessionKey(date, sched) {
  if (isDefaultShift(sched)) {
    const key = WEEK_PLAN.off[date.getDay()];
    return key && key !== "core" ? key : "gym1";
  }
  if (isDayRota(sched)) return date.getDay() % 2 ? "gym2" : "gym1";
  return "gym1";
}
function plannedSession(date = new Date()) {
  const ov = S.sessionOverride?.[iso(date)];
  if (ov === "rest") return null;
  if (ov && SESSIONS[ov]) return ov;
  const dayOv = getOverride(iso(date));
  if (dayOv?.mode === "unavailable") return null;
  const sched = loadSchedule();
  let key;
  if (dayOv?.mode === "off") {
    key = offDaySessionKey(date, sched);
  } else if (isDefaultShift(sched)) {
    const p = phaseIndex(date);
    key = (p === 2 ? WEEK_PLAN.off : WEEK_PLAN.shift)[date.getDay()];
  } else {
    key = plannedKey(sched, date, { weekPlan: WEEK_PLAN, phase: phaseIndex(date), sessions: SESSIONS });
  }
  if (!key || !SESSIONS[key]) return null;
  if (S.settings.deload && key !== "core") return "deload";
  return key;
}
function sessionDayType(key) {
  if (!key) return "rest";
  const tr = PLAN?.training || {}, legs = tr.legDays || [], train = tr.trainDays || [];
  if (legs.includes(key)) return "legs";
  if (train.includes(key)) return "train";
  if (SESSIONS[key] && key !== "core" && key !== "ferry" && key !== "deload") return "train";
  return "rest";
}
function todayDayState(date = new Date()) {
  const key = iso(date);
  const o = getOverride(key);
  if (o?.mode === "unavailable" || o?.outcome === "unavailable") return "Unavailable";
  if (o?.mode === "off" || o?.outcome === "off") return "Day Off";
  if (o?.trainTime) return `Adapted · ${o.trainTime}`;
  if (isDefaultShift()) return PHASES[phaseIndex(date)];
  if (isDayRota()) {
    const s = loadSchedule();
    if (!isShiftWorkDay(s, date)) return "Day Off";
    return s.workPhase === 1 ? "Lates" : "Earlies";
  }
  const sess = plannedSession(date);
  return sess ? SESSIONS[sess].name : "Rest day";
}
const SCHEME_KEY = "totem.scheme";
const SCHEMES = [["era", "Golden Era"], ["night", "Night Watch"], ["stone", "Standing Stone"]];
function loadScheme() {
  try { const v = localStorage.getItem(SCHEME_KEY); if (SCHEMES.some(([k]) => k === v)) return v; } catch (e) {}
  return "era";
}
function applyScheme() {
  const scheme = loadScheme();
  document.documentElement.dataset.scheme = scheme;
  const era = scheme === "era";
  document.documentElement.classList.toggle("light", era || !!S.settings.light);
  const theme = scheme === "era" ? "#5C1414" : scheme === "stone" ? "#1d2122" : (S.settings.light ? "#F4F6F8" : "#0B0F12");
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = theme;
}
function todayTopHTML(today) {
  return `<div class="row between today-head"><h1 class="today-greet">${esc(greetLine())}</h1><span class="pill">${esc(todayDayState())}</span></div>`;
}
function musclesOfId(id) { return EX[id]?.muscles || { main: [], helpers: [] }; }
function mondayISO(d = new Date()) { return iso(mondayOf(d)); }
function figureBlock(id, label) {
  if (figureFailed()) return `<div class="fig-fallback">${figure("front", id === "todayFig" ? "map" : "map")}</div>`;
  return figureCanvasHTML(id, label);
}
function todayHeroHTML() {
  const key = plannedSession(), t = key && SESSIONS[key];
  const date = new Date();
  if (S.active) {
    const it = cur(), e = EX[it.exId], n = it.log.length;
    return `<section class="era-hero era-live">
      <div><div class="era-date">${esc(S.active.name)}, exercise ${S.active.idx + 1} of ${S.active.items.length}</div>
        <h2 class="era-session">${esc(e.name)}</h2>
        <p class="era-meta">${n >= it.sets ? "All sets done" : `Set ${n + 1} of ${it.sets}`}</p></div>
      ${moveBlock(e, "today")}
    </section>`;
  }
  const phase = PH_KEYS[phaseIndex(date)];
  const shift = isDefaultShift() ? shiftLineOn(date, phase) : "";
  const when = date.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  const trainAt = workoutHM(date);
  const moves = t ? t.items.length : 0;
  return `<section class="era-hero">
    <div>
      <div class="era-date">${esc(when)}</div>
      <div class="era-rota">${esc(phaseLabel(phaseIndex(date)))}${shift ? `, ${esc(shift)}` : ""}</div>
      <h2 class="era-session">${esc(t ? t.name : "Rest")}</h2>
      <p class="era-meta">${t ? `${esc(t.sub)} · ${esc(trainAt)} · ${esc(t.mins)} · ${moves} moves` : esc(restDayCopy())}</p>
    </div>
    ${figureBlock("todayFig", "Body this week")}
  </section>`;
}
function nextThreeHTML() {
  try {
    const now = new Date(), nowM = slotMins(`${now.getHours()}:${now.getMinutes()}`);
    const slots = (dayPlan(now).slots || []).filter((s) => s.time && slotMins(s.time) >= nowM).slice(0, 3);
    if (!slots.length) return "";
    return `<div class="card soon">${slots.map((s) => `<div class="rowline"><span class="tm">${esc(s.time)}</span><span>${esc(s.label || s.m?.name || "")}</span></div>`).join("")}</div>`;
  } catch (e) { return ""; }
}
function scheduleDaySettingsHTML() {
  const today = iso(new Date());
  return `<div class="card sched-settings">
    <div class="sched-day-head"><h3>Schedule &amp; Day</h3><p class="muted small">${esc(scheduleSubtitle())}</p></div>
    <div class="sched-day-actions">
      <button type="button" class="chip" data-act="schedopen">Change schedule</button>
      <button type="button" class="chip" data-act="adjustopen" data-v="${today}">Adjust today</button>
      <button type="button" class="chip" data-act="pastopen">Edit past day</button>
    </div>
  </div>`;
}
let schedFromSettings = false;
function closeScheduleOverlay() {
  discardScheduleDrafts();
  adjustError = "";
  overlay = schedFromSettings ? "settings" : null;
  schedFromSettings = false;
}
function swapSessionHTML(key) {
  let h = `<button type="button" class="chip swap-toggle" data-act="swaptoggle">Swap session ${swapOpen ? "▴" : "▾"}</button>`;
  if (swapOpen) h += `<div class="swap-grid">${sessionPickEntries().map(([k, t]) =>
    `<button class="chip ${k === key ? "on" : ""}" data-act="start" data-v="${k}">${esc(t.name)}</button>`).join("")}</div>`;
  return h;
}
const restDayCopy = (date = new Date()) => {
  if (getOverride(iso(date))?.mode === "unavailable") return "Unavailable / off grid today. Recovery only. It does not count as a miss.";
  const pet = String(getMe().petName || "").trim();
  const walk = pet ? `Walk ${pet}` : "Walk the dog";
  return isDefaultShift()
    ? `${walk}, stretch, drink water. Or pick a short session below.`
    : "Walk, stretch, drink water. Or pick a short session below.";
};
const SPLIT_SESSION_KEYS = new Set(["fbA", "fbB", "fbC", "upperA", "lowerA", "upperB", "lowerB", "pushA", "pullA", "legsA", "pushB", "pullB", "legsB"]);
function sessionPickEntries() {
  const sched = loadSchedule();
  if (isDefaultShift(sched)) return Object.entries(SESSIONS).filter(([k]) => !SPLIT_SESSION_KEYS.has(k));
  const keys = isDayRota(sched) ? cycleSessionKeys(sched) : queueKeys(sched);
  const extra = ["core", "deload", "ferry"].filter((k) => SESSIONS[k] && !keys.includes(k));
  return [...keys, ...extra].filter((k) => SESSIONS[k]).map((k) => [k, SESSIONS[k]]);
}
function afterScheduleChange() {
  S.sessionOverride ||= {};
  delete S.sessionOverride[iso(new Date())];
  delete S.sessionOverride[iso(tomorrowDate())];
  save();
  render();
}
function discardScheduleDrafts() {
  schedDraft = null;
  schedConfirm = false;
  dayDraft = null;
}
function ensureDayDraft() {
  if (!dayDraft || dayDraft.dateIso !== adjustDate) dayDraft = dayDraftFrom(adjustDate);
}
function applyDayDraft() {
  ensureDayDraft();
  if (dayDraft.trainTime && !trainTimeAllowed(adjustDate, dayDraft.trainTime)) {
    adjustError = "Pick a time from now onward";
    render();
    return;
  }
  replaceDayOverride(adjustDate, {
    mode: dayDraft.mode || "normal",
    trainTime: dayDraft.trainTime || null,
    note: dayDraft.note || "",
    outcome: dayDraft.outcome || null,
  });
  discardScheduleDrafts();
  overlay = schedFromSettings ? "settings" : null;
  schedFromSettings = false;
  adjustError = "";
  render();
}
function applyPastDraft() {
  ensureDayDraft();
  replaceDayOverride(adjustDate, {
    mode: dayDraft.mode || "normal",
    trainTime: dayDraft.trainTime || null,
    note: dayDraft.note || "",
    outcome: dayDraft.outcome || null,
  });
  discardScheduleDrafts();
  overlay = schedFromSettings ? "settings" : null;
  schedFromSettings = false;
  adjustError = "";
  render();
}
function saveScheduleDraft() {
  const live = loadSchedule();
  const next = schedDraft || live;
  if (!scheduleChanged(live, next)) {
    discardScheduleDrafts();
    overlay = schedFromSettings ? "settings" : null;
    schedFromSettings = false;
    render();
    return;
  }
  if (isMajorScheduleChange(live, next) && !schedConfirm) {
    schedConfirm = true;
    render();
    return;
  }
  saveSchedule(next);
  const liveSched = loadSchedule();
  setMe({ rota: { ...getMe().rota, pattern: liveSched.pattern, shiftPreset: liveSched.shiftPreset } });
  discardScheduleDrafts();
  overlay = schedFromSettings ? "settings" : null;
  schedFromSettings = false;
  afterScheduleChange();
}
const calibrationDay = () => daysBetween(S.startDate, iso(new Date())) + 1;
const inCalibration = () => calibrationDay() <= 7;

// ---------- per-exercise state & suggestions ----------
function exState(id) {
  if (!S.ex[id]) {
    const e = EX[id];
    S.ex[id] = { w: e.type === "load" ? e.seed : 0, reps: e.type === "load" ? null : e.seed, calibrated: false, n: 0, history: [] };
  }
  return S.ex[id];
}
const roundTo = (v, step) => Math.max(0, Math.round(v / step) * step);
function suggest(item) {
  const e = EX[item.exId], st = exState(item.exId);
  if (e.type === "load") {
    const reps = st.reps == null ? item.lo : Math.min(item.hi, Math.max(item.lo, st.reps));
    return { w: st.w, reps };
  }
  return { w: 0, reps: Math.max(item.lo, st.reps ?? e.seed) };
}
function fmtLoad(e, w) {
  if (e.type !== "load") return w > 0 ? `+${w} kg` : "";
  if (e.plus) return w > 0 ? `+${w} kg` : "Bodyweight";
  return `${w} kg${e.perHand ? " each" : ""}`;
}
const loadOn = {}; // optional added-weight toggle for bodyweight moves that can take a load
function showingLoad(e, nx) {
  if (isLoadedExercise(e)) return true;
  return !!(canOptionalLoad(e) && (loadOn[e.id] || (nx && nx.w > 0)));
}
const unit = (e) => (e.type === "time" ? "sec" : "reps");
// What you did on set n (0 = first) of the last session with this exercise: [weight, reps, feel], or null.
// More sets than last time? The extra ones show the last set's numbers.
function lastTime(id, n) {
  const sets = S.ex[id]?.history?.at(-1)?.sets;
  return Array.isArray(sets) && sets.length ? sets[Math.min(n, sets.length - 1)] : null;
}
function lastTimeLine(it) {
  const e = EX[it.exId], l = lastTime(it.exId, it.log.length);
  if (!l) return `First time on this one. Aim for <strong>${it.lo === it.hi ? it.lo : `${it.lo}–${it.hi}`} ${unit(e)}</strong>`;
  const [w, reps] = l, load = fmtLoad(e, w);
  return `Last time <strong>${load && load !== "Bodyweight" ? `${load} × ${reps}` : `${reps} ${unit(e)}`}</strong>`;
}

// ---------- session flow ----------
const EXPRESS_FALLBACK = [
  { id: "bodyweight-squat", sets: 2, lo: 12, hi: 20 },
  { id: "push-up", sets: 2, lo: 8, hi: 15 },
  { id: "plank", sets: 2, lo: 20, hi: 40 },
  { id: "bird-dog", sets: 2, lo: 8, hi: 12, note: "each side" },
];
function expressItemsFor(key) {
  const src = (key && SESSIONS[key] ? SESSIONS[key].items : EXPRESS_FALLBACK).filter((it) => EX[it.id]);
  const compounds = src.filter((it) => EX[it.id].section === "compound");
  const pick = (compounds.length >= 3 ? compounds : src).slice(0, 4);
  return pick.map((it) => ({ id: it.id, sets: Math.min(2, Math.max(1, it.sets || 2)), lo: it.lo, hi: it.hi, note: it.note || "" }));
}
function expressMeta(key) {
  const t = key && SESSIONS[key];
  return {
    key: key || "core",
    name: `${t ? t.name : "Core"} Express`,
    sub: `15–20 min · ${t ? t.sub : "blood pump"}`,
    items: expressItemsFor(key),
  };
}
function startSession(key, express = false) {
  intensityOpen = ""; intensityEx = ""; stopRestPauseTimer(); stopHoldFlow();
  const t = key && SESSIONS[key];
  const meta = express ? expressMeta(key) : null;
  if (express ? !meta.items.length : !t) return;
  const items = express ? meta.items : t.items;
  S.active = {
    id: Date.now().toString(36), tpl: express ? meta.key : key, name: express ? meta.name : t.name, sub: express ? meta.sub : t.sub,
    date: iso(new Date()), started: Date.now(), idx: 0, calibration: inCalibration(), express: !!express, callus: false, callusNote: "",
    items: items.map((it) => ({ planned: it.id, exId: it.id, sets: it.sets, lo: it.lo, hi: it.hi, note: it.note || "", log: [], next: null })),
  };
  S.active.items.forEach((it) => (it.next = suggest(it)));
  if (loadSchedule().pattern === "flex" && S.active.tpl) setQueueToKey(S.active.tpl);
  save(); setTab("train");
}
const cur = () => S.active && S.active.items[S.active.idx];

function logSet(fb, opts = {}) {
  const it = cur(), e = EX[it.exId];
  if (holdActive() && !opts.fromHold) {
    const early = stopHoldEarly();
    if (isTimedExercise(e) && early.held > 0 && opts.reps == null) opts.reps = early.held;
  }
  const wEl = document.getElementById("inW");
  const w = showingLoad(e, it.next) ? Number(wEl?.value) || 0 : 0;
  const rEl = document.getElementById("inR");
  const reps = Math.max(0, Math.round(opts.reps != null ? opts.reps : Number(rEl?.value) || 0));
  it.log.push({ w, reps, fb, t: Date.now() });
  // In-session auto-adjust for the next set.
  const mult = exState(it.exId).calibrated ? 1 : 2;
  const next = { w, reps };
  if (e.type === "load") {
    if (fb === "light") next.w = roundTo(w + e.step * mult, e.step);
    if (fb === "heavy") next.w = roundTo(w - e.step * mult, e.step);
  } else {
    const d = e.type === "time" ? 10 : 2;
    if (fb === "light") next.reps = reps + d;
    if (fb === "heavy") next.reps = Math.max(1, reps - d);
  }
  it.next = next;
  save();
  const doneAll = it.log.length >= it.sets;
  const lastEx = S.active.idx === S.active.items.length - 1;
  if (!(doneAll && lastEx)) startRest(it.exId, doneAll ? nextLabel(S.active.idx + 1) : `Set ${it.log.length + 1} · ${describe(it, next)}`); else stopRest();
  render();
  if (opts.auto && holdPrefs().auto) {
    autoChain = true;
    if (!RT) continueAfterRest();
  }
}
function describe(it, s) { const e = EX[it.exId]; const l = fmtLoad(e, s.w); return `${s.reps} ${unit(e)}${l ? " @ " + l : ""}`; }
function nextLabel(i) { const it = S.active.items[i]; return it ? `Next: ${EX[it.exId].name}` : "Last set done"; }

function undoSet() { const it = cur(); it.log.pop(); stopRest(); autoChain = false; stopHoldFlow(); const l = it.log[it.log.length - 1]; it.next = l ? { w: l.w, reps: l.reps } : suggest(it); save(); render(); }

function swapTo(newId) {
  const A = S.active, it = cur();
  if (!newId || newId === it.exId) return;
  if (it.log.length) {
    const doneCopy = { ...it, log: it.log, sets: it.log.length };
    const rest = { ...it, exId: newId, sets: Math.max(1, it.sets - it.log.length), log: [], next: null };
    A.items.splice(A.idx, 1, doneCopy, rest); A.idx += 1;
  } else {
    it.exId = newId;
  }
  cur().next = suggest(cur());
  intensityOpen = ""; intensityEx = ""; stopRestPauseTimer(); stopHoldFlow();
  save(); render(); toast(`Swapped to ${EX[newId].name}`);
}

// ---------- progression ----------
function progress(it) {
  const e = EX[it.exId], st = exState(it.exId), log = it.log;
  if (!log.length) return null;
  const last = log[log.length - 1];
  const nLight = log.filter((s) => s.fb === "light").length, nHeavy = log.filter((s) => s.fb === "heavy").length;
  const half = Math.ceil(log.length / 2);
  let verdict = "spot";
  if (nHeavy >= half || last.fb === "heavy") verdict = "heavy";
  else if (nLight >= half || last.fb === "light") verdict = "light";
  const mult = st.calibrated ? 1 : 2;
  const before = e.type === "load" ? fmtLoad(e, st.w) + ` × ${st.reps ?? it.lo}` : `${st.reps} ${unit(e)}`;
  if (e.type === "load") {
    let w = last.w, reps = st.reps ?? it.lo;
    const allTop = log.every((s) => s.reps >= it.hi);
    if (verdict === "light") { w = roundTo(w + e.step * mult, e.step); reps = it.lo; }
    else if (verdict === "heavy") {
      if (w <= 0) reps = Math.max(1, it.lo - 2); else { w = roundTo(w - e.step * mult, e.step); reps = it.lo; }
    } else if (allTop) { w = roundTo(w + e.step, e.step); reps = it.lo; }
    else reps = Math.min(it.hi, Math.max(...log.map((s) => s.reps)) + 1);
    st.w = w; st.reps = reps;
  } else {
    const d = e.type === "time" ? 10 : 2;
    const best = Math.max(...log.map((s) => s.reps));
    st.reps = verdict === "light" ? best + d : verdict === "heavy" ? Math.max(1, best - d) : best + (e.type === "time" ? 5 : 1);
  }
  if (verdict === "spot") st.calibrated = true;
  st.n += 1; if (st.n >= 3) st.calibrated = true;
  st.history.push({ date: S.active.date, sets: log.map((s) => [s.w, s.reps, s.fb]) });
  const after = e.type === "load" ? fmtLoad(e, st.w) + ` × ${st.reps}` : `${st.reps} ${unit(e)}`;
  return { id: it.exId, name: e.name, verdict, before, after };
}
function finishSession() {
  const A = S.active;
  const changes = A.items.map(progress).filter(Boolean);
  S.sessions.unshift({ id: A.id, tpl: A.tpl, name: A.name, sub: A.sub, date: A.date, mins: Math.round((Date.now() - A.started) / 60000),
    calibration: A.calibration, express: !!A.express, callus: !!A.callus, callusNote: A.callusNote || "",
    items: A.items.filter((i) => i.log.length).map((i) => ({ exId: i.exId, planned: i.planned, log: i.log })) });
  if (A.callus) upsertCallusRep(S.sessions[0]);
  S.lastSummary = { name: `${A.name} · ${A.sub}`, date: A.date, changes };
  if (getOverride(A.date)?.mode !== "unavailable") noteFinishedSession(A.tpl);
  const ov = getOverride(A.date);
  if (ov && (ov.trainTime || ov.mode === "off")) {
    setDayOverride(A.date, { outcome: "trained", completedAt: Date.now() });
    S.lastSummary.adapted = { time: ov.trainTime || null, mode: ov.mode };
  }
  S.active = null; save(); closeRest(); stopHoldFlow(); render();
}
function abandonSession() { if (confirm("Discard this session? Nothing will be logged.")) { if (S.active) removeCallusRep(S.active.id); S.active = null; save(); stopRest(); stopHoldFlow(); render(); } }

// ---------- mental callus ----------
function callusReps() { S.callus ||= { reps: [] }; if (!Array.isArray(S.callus.reps)) S.callus.reps = []; return S.callus.reps; }
function callusTotal() { return callusReps().length; }
function callusDates() { return [...new Set(callusReps().map((r) => r.date).filter(Boolean))].sort().reverse(); }
// Sessions kept in this three-week rota. Rest days cost nothing, and a make-up session fills a gap.
function rotaKept(today = new Date()) {
  const start = addDays(mondayOf(today), -7 * phaseAuto(today)), t = iso(today);
  const trained = new Set(S.sessions.map((s) => s.date));
  let kept = 0, due = 0, total = 0;
  for (let i = 0; i < 21; i++) {
    const d = addDays(start, i), k = iso(d), did = trained.has(k);
    if (did) kept++;
    if (!plannedSession(d) || isUnavailableDay(k)) continue;
    total++;
    if (k < t || did) due++;
  }
  return { kept: Math.min(kept, due), due, total };
}
function todayCallusTarget() {
  if (S.active) return S.active;
  const today = iso(new Date());
  return S.sessions.find((s) => s.date === today) || null;
}
function upsertCallusRep(session) {
  if (!session?.id) return;
  const reps = callusReps();
  const rec = { id: session.id, sessionId: session.id, date: session.date, name: session.name, express: !!session.express, note: session.callusNote || "", at: Date.now() };
  const i = reps.findIndex((r) => r.sessionId === session.id);
  if (i >= 0) reps[i] = { ...reps[i], ...rec };
  else reps.unshift(rec);
}
function removeCallusRep(sessionId) {
  S.callus.reps = callusReps().filter((r) => r.sessionId !== sessionId);
}
function toggleCallus() {
  const t = todayCallusTarget();
  if (!t) { toast("Log a session first. Express still counts."); return; }
  t.callus = !t.callus;
  if (!t.callus) t.callusNote = "";
  if (t.callus) upsertCallusRep(t); else removeCallusRep(t.id);
  save(); render();
  toast(t.callus ? "Rough day logged. You showed up anyway." : "Rough day removed");
}
function setCallusNote(note) {
  const t = todayCallusTarget();
  if (!t || !t.callus) return;
  t.callusNote = String(note || "").slice(0, 80);
  upsertCallusRep(t); save();
}
function callusMeterCard({ compact = false } = {}) {
  const total = callusTotal(), rota = rotaKept();
  return `<div class="card callus-meter"><div class="row between"><h3>Showing up</h3><span class="pill ${total ? "solid" : ""}">${total} logged</span></div>
    <div class="simple-targets">
      <div class="st"><span class="muted small">Rough days you showed up</span><strong>${total}</strong></div>
      <div class="st"><span class="muted small">Sessions kept this rota</span><strong>${rota.due ? `${rota.kept} of ${rota.due}` : "Starts today"}</strong></div>
    </div>
    <p class="muted small">${rota.total} sessions in these three weeks. Rest days never count against you.</p>
    ${compact ? "" : `<p class="muted small">Discipline over motivation. Log a rough day when you show up anyway. Express counts, and so does pushing safely past the quit point.</p>`}</div>`;
}
function callusLogCard({ simple = false } = {}) {
  const t = todayCallusTarget();
  const on = !!t?.callus;
  const label = simple ? (on ? "Showed up today ✓" : "Showed up today") : (on ? "Rough day logged" : "That was a rough day");
  let h = `<div class="card callus-log ${on ? "on" : ""}"><div class="row between"><h3>Rough day?</h3>${on ? `<span class="pill solid">Logged</span>` : ""}</div>`;
  if (!simple) h += `<p class="muted small">Tap if you were tired, flat or short on sleep and trained anyway, or pushed safely past the quit point.</p>`;
  h += `<button class="btn ${on ? "primary" : "ghost"} block" data-act="callus">${label}</button>`;
  if (!simple && on) h += `<input class="callus-note" id="callusNote" maxlength="80" placeholder="Optional one-line note" value="${esc(t.callusNote || "")}">`;
  if (!t) h += `<p class="muted small">Available after you log today’s session. Express still counts.</p>`;
  return h + `</div>`;
}
function callusHistoryCard() {
  const reps = callusReps();
  if (!reps.length) return `<div class="card"><h3>Rough days</h3><p class="muted small">None logged yet. Mark one on Today or Train when you show up anyway.</p></div>`;
  return `<div class="card"><h3>Rough days</h3><div class="list small">${reps.slice(0, 30).map((r) =>
    `<div class="li"><span>${esc(r.name || "Session")}${r.express ? ' <span class="muted">· Express</span>' : ""}${r.note ? `<div class="muted">${esc(r.note)}</div>` : ""}</span><span class="muted">${fmtDate(r.date)}</span></div>`).join("")}</div></div>`;
}

// ---------- guided breathing ----------
let breathT = null, breathPick = "focus", breathFromRest = false, breathSig = "";
let focusPick = "focus";
function currentFocusContext() {
  const A = S.active;
  const key = A?.tpl || plannedSession() || "";
  const t = key && SESSIONS[key];
  return {
    simple: isSimple(),
    tpl: key,
    sub: A?.sub || t?.sub || "",
    name: A?.name || t?.name || "",
    restActive: !!(RT && !RT.ended),
  };
}
function recommendedFocusNow() {
  return recommendedFocusId(currentFocusContext());
}
function setFocusPick(id) {
  const simple = isSimple();
  const opt = focusOptionById(id, { simple });
  focusPick = opt.id;
  if (opt.kind === "breath") {
    if (opt.id === "gritSlow") { saveBreathPrefs({ gritCadence: "slow" }); breathPick = "grit"; }
    else if (opt.id === "grit") { saveBreathPrefs({ gritCadence: "box" }); breathPick = "grit"; }
    else breathPick = opt.id;
  }
  return opt;
}
function openBreath(id, { fromRest = false, auto = false } = {}) {
  const simple = isSimple();
  const picked = protocolById(id, { simple });
  breathPick = picked.id === "gritSlow" ? "grit" : picked.id;
  if (simple && breathPick === "grit") breathPick = "focus";
  focusPick = simple && (picked.id === "grit" || picked.id === "gritSlow") ? "focus" : picked.id;
  breathFromRest = !!fromRest;
  overlay = "breath";
  if (auto) beginBreath(picked.id === "gritSlow" ? "gritSlow" : breathPick);
  else { stopBreathTimer(); renderOverlay(); }
}
function openFocusSheet() {
  if (breathActive() && !breathEnded()) { overlay = "breath"; renderOverlay(); return; }
  stopBreathTimer();
  stopBreathSession();
  const rec = recommendedFocusNow();
  setFocusPick(rec);
  breathFromRest = !!(RT && !RT.ended);
  overlay = "breath";
  renderOverlay();
}
function beginBreath(id) {
  const simple = isSimple();
  const proto = protocolById(id, { simple });
  let cycles = proto.cycles;
  if ((id === "recover" || proto.id === "recover") && breathFromRest && RT) cycles = recoverCyclesForRest(restLeft());
  startBreathSession(id, { cycles, fromRest: breathFromRest, simple });
  breathPick = proto.id === "gritSlow" ? "grit" : proto.id;
  focusPick = proto.id;
  startBreathTimer();
  syncWake();
  breathSig = "";
  renderOverlay();
  paintBreathUI({ simple, protocolId: breathPick });
}
function startBreathTimer() {
  clearInterval(breathT);
  breathT = setInterval(() => {
    const r = tickBreath(Date.now(), { simple: isSimple() });
    if (r.changedPhase) breathCue(r.snap.phase.id);
    if (r.endedNow) { breathCue("done"); syncWake(); breathSig = ""; renderOverlay(); }
    paintBreathUI({ simple: isSimple(), protocolId: breathPick });
  }, 100);
}
function stopBreathTimer() { clearInterval(breathT); breathT = null; }
function closeBreath() {
  stopBreathTimer(); stopBreathSession(); breathFromRest = false; overlay = null; breathSig = "";
  syncWake(); render();
}
function scrollFocusWheelTo(id) {
  const wheel = document.getElementById("focusWheel");
  const item = wheel?.querySelector(`.focus-wheel-item[data-v="${CSS.escape(id)}"]`);
  if (!wheel || !item) return;
  const top = item.offsetTop - (wheel.clientHeight - item.offsetHeight) / 2;
  wheel.scrollTop = Math.max(0, top);
}
function centeredFocusId(wheel) {
  const mid = wheel.getBoundingClientRect().top + wheel.clientHeight / 2;
  let best = "", bestD = Infinity;
  wheel.querySelectorAll(".focus-wheel-item").forEach((el) => {
    const r = el.getBoundingClientRect();
    const d = Math.abs((r.top + r.height / 2) - mid);
    if (d < bestD) { bestD = d; best = el.dataset.v || ""; }
  });
  return best;
}
function paintFocusPicker() {
  const simple = isSimple();
  const opt = focusOptionById(focusPick, { simple });
  const rec = recommendedFocusNow();
  document.querySelectorAll(".focus-wheel-item").forEach((el) => {
    const on = el.dataset.v === opt.id;
    el.classList.toggle("on", on);
    el.setAttribute("aria-selected", on ? "true" : "false");
  });
  const preview = document.getElementById("focusPreview");
  if (preview) preview.textContent = opt.kind === "log" ? opt.blurb : `${opt.cadence} · ${opt.blurb}`;
  const start = document.getElementById("focusStart");
  if (!start) return;
  const target = todayCallusTarget();
  if (opt.kind === "log") {
    start.dataset.act = "callus";
    start.disabled = !target;
    start.textContent = target?.callus ? (simple ? "Showed up today ✓" : "Rough day logged") : (simple ? "Showed up today" : "Log a rough day");
  } else {
    start.dataset.act = "breathstart";
    start.disabled = false;
    start.textContent = "Start";
  }
}
let focusWheelScrollT = 0;
function bindFocusWheel() {
  const wheel = document.getElementById("focusWheel");
  if (!wheel) return;
  scrollFocusWheelTo(focusPick);
  paintFocusPicker();
  wheel.addEventListener("scroll", () => {
    clearTimeout(focusWheelScrollT);
    focusWheelScrollT = setTimeout(() => {
      const id = centeredFocusId(wheel);
      if (id && id !== focusPick) setFocusPick(id);
      paintFocusPicker();
    }, 70);
  }, { passive: true });
}
function breathCue(kind) {
  if (breathPrefs().mute) return;
  try { navigator.vibrate?.(kind === "done" ? [40, 40, 80] : 28); } catch (e) {}
  try {
    unlockAudio(); if (!actx) return;
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = "sine";
    o.frequency.value = kind === "exhale" ? 392 : kind === "done" ? 660 : kind === "hold" ? 494 : 523;
    o.connect(g); g.connect(actx.destination);
    const t = actx.currentTime;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.08, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    o.start(t); o.stop(t + 0.18);
  } catch (e) {}
}

// ---------- rest timer ----------
// Countdown by timestamp (end = epoch ms), so a reload, a hidden tab or a locked screen never loses time.
// Prefs live under their own key: { mute, asked, byEx: { exerciseId: seconds } }. The running timer is persisted under totem.rest.run.
const REST_KEY = "totem.rest", REST_RUN_KEY = "totem.rest.run";
const REST_BY_SECTION = { compound: 120, isolation: 75, warmup: 30, stretch: 30 };
// Heavy low-rep compounds rest longer than the 2:00 compound default.
const REST_HEAVY = { "weighted-dip": 150, "barbell-squat": 180, "romanian-deadlift": 150, "barbell-row": 150, "pull-up": 150, "wide-grip-pull-up": 150 };
let RP = { mute: false, asked: false, byEx: {} };
try { const r = JSON.parse(localStorage.getItem(REST_KEY)); if (r && typeof r === "object") RP = { mute: !!r.mute, asked: !!r.asked, byEx: r.byEx && typeof r.byEx === "object" ? r.byEx : {} }; } catch (e) {}
let restAsk = false;   // the one-time notification question (in memory only)
const saveRestPrefs = () => localStorage.setItem(REST_KEY, JSON.stringify({ mute: RP.mute, asked: RP.asked, byEx: RP.byEx }));
function restDefault(id) { const e = EX[id] || {}; return REST_HEAVY[id] ?? REST_BY_SECTION[e.section] ?? 90; }
function restFor(id) { const u = RP.byEx[id]; return typeof u === "number" && u >= 0 ? u : restDefault(id); }
const restUserSet = (id) => typeof RP.byEx[id] === "number";
const mmss = (sec) => `${Math.floor(sec / 60)}:${pad(sec % 60)}`;

let restT = null, wakeLock = null, actx = null, restSig = "";
let RT = null; // { exId, total, end, paused, left, label, ended }
try { const r = JSON.parse(localStorage.getItem(REST_RUN_KEY)); if (r && typeof r.end === "number" && r.exId) RT = r; } catch (e) {}
const saveRun = () => { if (RT) localStorage.setItem(REST_RUN_KEY, JSON.stringify(RT)); else localStorage.removeItem(REST_RUN_KEY); };
const restLeft = () => !RT ? 0 : RT.paused ? Math.max(0, RT.left) : Math.max(0, Math.ceil((RT.end - Date.now()) / 1000));

// audio: one context, unlocked by the first tap (mobile needs a gesture)
function unlockAudio() { try { actx ||= new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === "suspended") actx.resume(); } catch (e) {} }
document.addEventListener("pointerdown", unlockAudio, { passive: true });
function beep() {
  if (RP.mute) return;
  try {
    unlockAudio(); if (!actx) return;
    [0, 0.32, 0.64].forEach((t, i) => { const o = actx.createOscillator(), g = actx.createGain(); o.type = "sine"; o.frequency.value = i === 2 ? 1320 : 880; o.connect(g); g.connect(actx.destination);
      g.gain.setValueAtTime(0.0001, actx.currentTime + t); g.gain.exponentialRampToValueAtTime(0.35, actx.currentTime + t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + t + 0.26); o.start(actx.currentTime + t); o.stop(actx.currentTime + t + 0.28); });
  } catch (e) {}
}
async function holdWake(on) {
  try {
    if (on && !wakeLock && navigator.wakeLock && document.visibilityState === "visible") { wakeLock = await navigator.wakeLock.request("screen"); wakeLock.addEventListener?.("release", () => (wakeLock = null)); }
    else if (!on && wakeLock) { const w = wakeLock; wakeLock = null; await w.release(); }
  } catch (e) {}
}
function syncWake() {
  const restNeed = !!(RT && !RT.ended && !RT.paused);
  holdWake(restNeed || breathRunning() || holdNeedsWake());
}
function swMsg(msg) { try { navigator.serviceWorker?.controller?.postMessage(msg); } catch (e) {} }
function scheduleNotify() {
  if (!RT || RT.paused || !("Notification" in window) || Notification.permission !== "granted") return;
  swMsg({ type: "rest-schedule", end: RT.end, title: "GO · rest over", body: RT.label });
}

function startRest(id, label) {
  const sec = restFor(id);
  if (!sec) { stopRest(); return; }             // 0 = no timer for this exercise
  RT = { exId: id, total: sec, end: Date.now() + sec * 1000, paused: false, left: sec, label, ended: false };
  saveRun(); restSig = "";
  clearInterval(restT); restT = setInterval(tickRest, 250);
  syncWake(); scheduleNotify(); maybeAskNotify(); restScrollPending = true; renderRestUI();
}
function stopRest() {
  RT = null; saveRun(); restSig = ""; clearInterval(restT); restT = null;
  syncWake(); swMsg({ type: "rest-cancel" }); renderRestUI();
}
function closeRest() { stopRest(); }
function restEnded() {
  RT.ended = true; saveRun();
  const late = Date.now() - RT.end;
  if (late < 90000) { try { navigator.vibrate?.([400, 150, 400, 150, 600]); } catch (e) {} beep(); }
  syncWake(); renderRestUI();
  if (autoChain && holdPrefs().auto) continueAfterRest();
}
function tickRest() {
  if (!RT) return;
  if (!RT.ended && !RT.paused && Date.now() >= RT.end) restEnded();
  renderRestUI();
}
function adjustRest(d) {
  if (!RT || RT.ended) return;
  const now = Date.now();
  if (RT.paused) { RT.left = Math.max(0, RT.left + d); RT.total = Math.max(1, RT.total + d); }
  else { RT.end = Math.max(now, RT.end + d * 1000); RT.total = Math.max(1, RT.total + d); }
  RT.left = restLeft();
  // remember the new length for this exercise
  RP.byEx[RT.exId] = Math.max(0, Math.round(RT.total)); saveRestPrefs();
  saveRun(); scheduleNotify(); renderRestUI();
}
function togglePause() {
  if (!RT || RT.ended) return;
  if (RT.paused) { RT.end = Date.now() + RT.left * 1000; RT.paused = false; syncWake(); scheduleNotify(); }
  else { RT.left = restLeft(); RT.paused = true; syncWake(); swMsg({ type: "rest-cancel" }); }
  saveRun(); renderRestUI();
}
function maybeAskNotify() {
  if (RP.asked || !("Notification" in window) || Notification.permission !== "default") { if (!RP.asked && "Notification" in window && Notification.permission !== "default") { RP.asked = true; saveRestPrefs(); } return; }
  restAsk = true;
}
function answerAsk(yes) {
  restAsk = false; RP.asked = true; saveRestPrefs();
  if (yes) { try { Notification.requestPermission().then(() => scheduleNotify()).catch(() => {}); } catch (e) {} }
  renderRestUI();
}

const RING_C = 2 * Math.PI * 104;   // ring radius 104 in a 240 viewBox
let restScrollPending = false;
function restNextLine() {
  const l = RT.label || "";
  return l.startsWith("Next:") ? l : "Next: " + l;
}
function renderRestUI() {
  const slot = document.getElementById("restslot");
  const pill = document.getElementById("restpill");
  if (!RT) {
    if (slot && slot.innerHTML) slot.innerHTML = "";
    if (pill) pill.hidden = true;
    restSig = ""; tickDock(); return;
  }
  tickDock();
  const left = restLeft(), go = !!RT.ended || (!RT.paused && left === 0);
  const sig = [go ? "go" : RT.paused ? "p" : "r", !!restAsk, RT.exId].join();
  if (slot && (sig !== restSig || !slot.firstChild)) {
    const ask = restAsk ? `<div class="rc-ask"><p>Get a notification when rest is over, even if the screen is off?</p><div class="rc-ask-btns"><button class="rb-btn" data-act="rask" data-v="no">No thanks</button><button class="rb-btn pri" data-act="rask" data-v="yes">Allow</button></div></div>` : "";
    slot.innerHTML = `<section class="card restcard ${go ? "go" : ""} ${RT.paused ? "paused" : ""}" id="restcard" aria-label="Rest timer">
      <div class="ring-wrap"><svg class="ring2" viewBox="0 0 240 240" aria-hidden="true">
          <circle class="trk" cx="120" cy="120" r="104"/>
          <circle class="prg" id="rcProg" cx="120" cy="120" r="104" stroke-dasharray="${RING_C.toFixed(2)}" transform="rotate(-90 120 120)"/></svg>
        <div class="ring-mid"><div class="rc-eye" id="rcEye"></div><div class="rc-time" id="rcTime"></div></div></div>
      <div class="rc-next"><div class="rc-target" id="rcTarget"></div><div class="rc-ex">${esc(EX[RT.exId]?.name ?? "")}</div></div>
      ${go ? `<button class="rb-btn pri rc-wide" data-act="rdone">Done</button>`
        : `<div class="rc-ctl"><button class="rb-btn" data-act="radj" data-v="-15" aria-label="15 seconds less">−15s</button><button class="rb-btn" data-act="rpause" aria-label="${RT.paused ? "Resume" : "Pause"}">${RT.paused ? "▶" : "❚❚"}</button><button class="rb-btn" data-act="radj" data-v="15" aria-label="15 seconds more">+15s</button></div>
           <button class="rb-btn rc-wide" data-act="breath" data-v="recover" data-from="rest">Breathe through rest</button>
           <button class="rb-btn rc-wide" data-act="rskip">Skip rest</button>`}
      ${ask}</section>`;
  }
  restSig = slot ? sig : "";
  const frac = go ? 0 : Math.max(0, Math.min(1, left / RT.total));
  const eye = go ? "" : RT.paused ? "PAUSED" : "REST";
  const big = go ? "GO" : mmss(left);
  const prog = document.getElementById("rcProg");
  if (prog) prog.style.strokeDashoffset = (RING_C * (go ? 0 : 1 - frac)).toFixed(2);
  const e1 = document.getElementById("rcEye"); if (e1) e1.textContent = eye;
  const t1 = document.getElementById("rcTime"); if (t1) t1.textContent = big;
  const tg = document.getElementById("rcTarget"); if (tg) tg.textContent = restNextLine();
  // floating pill, for a rest that outlives its session. During one the dock shows the time.
  if (pill) {
    const card = document.getElementById("restcard");
    let visible = false;
    if (card && tab === "train" && S.active) { const r = card.getBoundingClientRect(); visible = r.bottom > 70 && r.top < innerHeight - 80; }
    pill.hidden = visible || !!S.active;
    const ps = (go ? "go" : RT.paused ? "p" : "r");
    if (pill.dataset.s !== ps) { pill.dataset.s = ps; pill.className = "restpill " + (go ? "go" : RT.paused ? "paused" : ""); }
    pill.innerHTML = `<span class="rp-ico" aria-hidden="true">⏱</span><span class="rp-t">${go ? "GO" : mmss(left)}</span>`;
    pill.setAttribute("aria-label", go ? "Rest over, jump to the rest card" : "Rest timer, jump to the rest card");
  }
}
function jumpToRest() {
  if (!RT) return;
  if (tab !== "train") setTab("train", { scroll: false });
  const card = document.getElementById("restcard");
  if (card) card.scrollIntoView({ behavior: "smooth", block: "center" });
}

// ---------- hold / timed-set timer ----------
let autoChain = false;
function holdTone(kind) {
  if (holdPrefs().mute || RP.mute) return;
  try {
    unlockAudio(); if (!actx) return;
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = "sine";
    o.frequency.value = kind === "done" ? 660 : kind === "switch" ? 494 : kind === "tick" ? 740 : kind === "ready" ? 392 : 523;
    o.connect(g); g.connect(actx.destination);
    const t = actx.currentTime;
    const peak = kind === "tick" ? 0.04 : 0.07;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.015); g.gain.exponentialRampToValueAtTime(0.001, t + (kind === "tick" ? 0.08 : 0.16));
    o.start(t); o.stop(t + 0.18);
  } catch (e) {}
}
function stopHoldFlow() {
  autoChain = false;
  stopHold();
  clearHoldInterval();
}
function holdTargetSeconds() {
  const n = Number(document.getElementById("inR")?.value);
  if (n > 0) return n;
  const it = cur();
  return it?.next?.reps || EX[it?.exId]?.seed || 30;
}
function fillHoldSeconds(sec) {
  const el = document.getElementById("inR");
  if (el && sec > 0) el.value = String(Math.round(sec));
}
function onHoldComplete({ held, auto, early }) {
  fillHoldSeconds(held);
  if (auto && !early && holdPrefs().auto) logSet("spot", { reps: held, fromHold: true, auto: true });
  else { syncWake(); render(); }
}
function continueAfterRest() {
  if (!S.active || !autoChain || !holdPrefs().auto) { autoChain = false; return; }
  stopRest();
  const it = cur();
  if (!it) { autoChain = false; return; }
  if (it.log.length < it.sets) {
    const e = EX[it.exId];
    startReadyForSet({ exId: it.exId, target: holdTargetSeconds(), perSide: isPerSideHold(it, e), setNo: it.log.length + 1 });
    render();
    return;
  }
  if (S.active.idx < S.active.items.length - 1) {
    S.active.idx++; intensityOpen = ""; intensityEx = ""; stopRestPauseTimer(); save();
    const next = cur(), ne = EX[next.exId];
    startPrep({ exId: next.exId, name: ne.name, setNo: 1 });
    render(); scrollTo(0, 0);
    return;
  }
  autoChain = false;
}
function onPrepDone() {
  if (!S.active) return;
  const it = cur(), e = EX[it.exId];
  if (holdPrefs().auto && isTimedExercise(e)) {
    startReadyForSet({ exId: it.exId, target: it.next?.reps || e.seed || 30, perSide: isPerSideHold(it, e), setNo: it.log.length + 1 });
  } else autoChain = false;
  render();
}
bindHold({
  tone: holdTone,
  wake: syncWake,
  paint: paintHoldUI,
  targetSeconds: holdTargetSeconds,
  onHoldComplete,
  onPrepDone,
});
let navSaveT = 0;
addEventListener("scroll", () => {
  if (RT) renderRestUI();
  clearTimeout(navSaveT);
  navSaveT = setTimeout(saveNav, 120);
}, { passive: true });
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") { saveNav(); clearHoldInterval(); }
  if (document.visibilityState === "visible") { syncWake(); tickRest(); paintHoldUI(); if (tab === "train") restartHoldInterval(); if (breathActive()) paintBreathUI({ simple: isSimple(), protocolId: breathPick }); }
});
addEventListener("pagehide", saveNav);
addEventListener("pageshow", () => { tickRest(); if (breathActive()) paintBreathUI({ simple: isSimple(), protocolId: breathPick }); });
// ---------- views ----------
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const ICONS = {
  today: '<path d="M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  tomorrow: '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4M16 3v4M4 11h16M9 16l2 2 4-4"/>',
  train: '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
  eat: '<path d="M7 3v8M4.5 3v5a2.5 2.5 0 0 0 5 0V3M7 11v10M17 21V3c-2 1.5-3 4-3 7v3h3"/>',
  shop: '<path d="M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2"/>',
  progress: '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',
};
const TABS = [["today", "Today"], ["tomorrow", "Tomorrow"], ["train", "Train"], ["eat", "Eat"], ["shop", "Shop"], ["progress", "Progress"]];
function renderTabs() {
  document.getElementById("tabs").innerHTML = `<div class="inner">${TABS.map(([k, l]) =>
    `<button class="tab ${tab === k ? "on" : ""}" data-act="tab" data-v="${k}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${ICONS[k]}</svg>${l}</button>`).join("")}</div>`;
}
function greeting() { const h = new Date().getHours(); return h < 12 ? "Morning" : h < 18 ? "Afternoon" : "Evening"; }

function expressList(items) {
  return `<div class="list small">${items.map((i) => `<div class="li"><span>${esc(EX[i.id].name)}</span><span class="muted">${i.sets} × ${i.lo === i.hi ? i.lo : i.lo + "–" + i.hi}${EX[i.id].type === "time" ? "s" : ""}</span></div>`).join("")}</div>`;
}
function coreSupplements() {
  return (prepPlan().supplements || []).filter((s) => s.when === "always");
}
function simpleFuelCard() {
  if (!PLAN) return "";
  try {
    const dp = dayPlan(new Date()), T = PLAN.targets || {};
    const supps = coreSupplements();
    return `<div class="card"><div class="row between"><h3>Today’s targets</h3><span class="pill">${dp.protein}g planned</span></div>
      <div class="simple-targets">
        <div class="st"><span class="muted small">Protein</span><strong>${T.proteinMin || 180}–${T.proteinMax || 200}g</strong></div>
        <div class="st"><span class="muted small">Core supplements</span><strong>${supps.length} daily</strong></div>
      </div>
      <div class="supp-pills">${supps.map((s) => `<span>${esc(s.name)}</span>`).join("")}</div>
      <button class="chip" data-act="tab" data-v="eat">Eat</button></div>`;
  } catch (e) { return ""; }
}
function viewTodaySimple() {
  const p = phaseIndex(), key = plannedSession(), today = iso(new Date());
  const doneToday = S.sessions.filter((s) => s.date === today);
  const xp = expressMeta(key);
  let h = todayTopHTML(today);
  h += todayHeroHTML();
  h += nextThreeHTML();
  if (isDayRota()) h += `<p class="muted small">${esc(rotaCue(loadSchedule()))}</p>`;
  h += `<p class="muted small">Simple Mode · showing up counts.</p>`;
  h += flexQueueCardHTML({ esc, sessions: SESSIONS, key });
  if (S.active) {
    const A = S.active, done = A.items.filter((i) => i.log.length >= i.sets).length;
    h += `<div class="card express"><div class="row between"><h2>${esc(A.name)}</h2><span class="pill">${A.express ? "Express" : "In progress"}</span></div>
      <p class="muted">${esc(A.sub)} · ${done} of ${A.items.length} exercises done</p>
      <button class="btn primary block" data-act="tab" data-v="train">Resume session</button></div>`;
  } else if (doneToday.length) {
    const s = doneToday[0];
    h += `<div class="card"><div class="row between"><h2>${esc(s.name)}</h2><span class="pill solid">${s.express ? "Express done" : "Done"}</span></div>
      <p class="muted">${esc(s.sub)} · ${s.items.length} exercises · ${s.mins} min. That one counts.</p></div>`;
    if (S.lastSummary?.adapted) h += adaptedBadgeHTML(S.lastSummary.adapted);
  } else {
    h += `<div class="card express"><div class="row between"><h2>${esc(xp.name)}</h2><span class="pill solid">15–20 min</span></div>
      <p class="muted">${key ? `Short version of today’s ${esc(SESSIONS[key].name)}.` : `${esc(restDayCopy())}`} Fewer sets, clear pacing.</p>
      <div class="pace"><span>3–4 moves</span><span>2 sets each</span><span>Log it and it counts</span></div>
      ${expressList(xp.items)}
      <button class="btn primary block" data-act="startexpress" data-v="${key || ""}">Start Express session</button>
      ${swapSessionHTML(key)}</div>`;
  }
  h += simpleFuelCard();
  h += breathLaunchCard({ simple: true, compact: true, safeOpen: breathSafeOpen });
  h += scienceTipCard();
  h += callusMeterCard({ compact: true });
  h += callusLogCard({ simple: true });
  h += timingNextCard(new Date(), { expand: true, eatLink: true });
  if (simpleOpen.timing) h += timingFullCard(new Date(), { tickable: true, anchors: true });
  h += tomorrowPrepCard(true);
  if (simpleOpen.today) {
    if (S.settings.deload) h += `<div class="card"><div class="row"><span class="pill warn">Deload week</span></div><p class="muted">Knees-over-toes work, lighter loads. Let the joints catch up.</p></div>`;
    if (inCalibration()) h += `<div class="card"><div class="row between"><h3>Calibration week</h3><span class="pill">Day ${calibrationDay()} of 7</span></div>
      <p class="muted small">Starting weights are cautious guesses. Tap Too light, Spot on or Too heavy honestly and TOTEM sets your real working weights.</p></div>`;
    if (key && !S.active && !doneToday.length) {
      const t = SESSIONS[key];
      h += `<div class="card"><div class="row between"><h3>Full session</h3><span class="muted small">${t.mins}</span></div><p class="muted">${t.sub}</p>
        ${expressList(t.items.map((i) => ({ ...i, id: i.id })))}
        <button class="btn ghost block" data-act="start" data-v="${key}">Start full session</button></div>`;
    }
    h += backupNudge();
    h += `<button class="btn ghost block" data-act="simplemore" data-k="today">Hide extra detail</button>`;
  } else {
    h += `<button class="btn ghost block" data-act="simplemore" data-k="today">Show full plan</button>`;
  }
  return h;
}
function viewToday() {
  if (isSimple()) return viewTodaySimple();
  const p = phaseIndex(), key = plannedSession(), today = iso(new Date());
  const doneToday = S.sessions.filter((s) => s.date === today);
  let h = todayTopHTML(today);
  h += todayHeroHTML();
  h += nextThreeHTML();
  if (isDayRota()) h += `<p class="muted small">${esc(rotaCue(loadSchedule()))}</p>`;
  h += flexQueueCardHTML({ esc, sessions: SESSIONS, key });
  if (S.active) {
    const A = S.active, done = A.items.filter((i) => i.log.length >= i.sets).length;
    h += `<div class="card"><div class="row between"><h2>${esc(A.name)}</h2><span class="pill">${A.express ? "Express" : "In progress"}</span></div><p class="muted">${esc(A.sub)} · ${done} of ${A.items.length} exercises done</p>
      <button class="btn primary block" data-act="tab" data-v="train">Resume session</button></div>`;
  } else if (doneToday.length) {
    const s = doneToday[0];
    h += `<div class="card"><div class="row between"><h2>${esc(s.name)}</h2><span class="pill solid">${s.express ? "Express done" : "Done"}</span></div><p class="muted">${esc(s.sub)} · ${s.items.length} exercises · ${s.mins} min</p></div>`;
    if (S.lastSummary?.adapted) h += adaptedBadgeHTML(S.lastSummary.adapted);
  } else if (key) {
    const t = SESSIONS[key];
    h += `<div class="card"><div class="row between"><h2>${t.name}</h2><span class="muted small">${t.mins}</span></div><p class="muted">${t.sub}</p>
      <div class="list small">${t.items.map((i) => `<div class="li"><span>${esc(EX[i.id].name)}</span><span class="muted">${i.sets} × ${i.lo === i.hi ? i.lo : i.lo + "–" + i.hi}${EX[i.id].type === "time" ? "s" : ""}</span></div>`).join("")}</div>
      <button class="btn primary block" data-act="start" data-v="${key}">Start session</button>
      ${swapSessionHTML(key)}</div>`;
  } else {
    h += `<div class="card"><h2>Rest day</h2><p class="muted">${esc(restDayCopy())}</p>${swapSessionHTML(key)}</div>`;
  }
  h += nextMealCard();
  h += timingNextCard(new Date(), { eatLink: true });
  h += breathLaunchCard({ compact: true, safeOpen: breathSafeOpen });
  h += scienceTipCard();
  h += callusMeterCard();
  h += tomorrowPrepCard();
  if (S.settings.deload) h += `<div class="card"><div class="row"><span class="pill warn">Deload week</span></div><p class="muted">Knees-over-toes work, lighter loads. Let the joints catch up.</p></div>`;
  if (inCalibration()) h += `<div class="card"><div class="row between"><h3>Calibration week</h3><span class="pill">Day ${calibrationDay()} of 7</span></div>
      <p class="muted small">${esc(calibrationGuessCopy())}</p></div>`;
  if (isDefaultShift() && p === 0 && new Date().getDay() !== 6) {
    const start = shiftStartOn(tomorrowDate(), "earlies");
    h += `<div class="card"><div class="row between"><h3>Earlies tomorrow</h3>${start ? `<span class="pill">${esc(start)}</span>` : ""}</div><p class="muted small">Pack kit and lunch tonight so the morning is just shoes and go.</p></div>`;
  }
  if (S.lastSummary && !S.active) h += summaryCard(S.lastSummary);
  if (!S.active) h += callusLogCard();
  h += backupNudge();
  h += `<p class="muted small" style="text-align:center">${esc(QUOTES[new Date().getDate() % QUOTES.length])}</p>`;
  return h;
}
function summaryCard(sm) {
  return `<div class="card changes"><div class="row between"><h3>Next time</h3><span class="muted small">${esc(sm.name)}</span></div>
    <div class="list small">${sm.changes.map((c) => { const word = effortLabels(EX[c.id] || {}); return `<div class="li"><span>${esc(c.name)} <span class="fb-${c.verdict}">· ${word[c.verdict]}</span></span><span>${esc(c.after)}</span></div>`; }).join("")}</div></div>`;
}

function loopBlock(e) {
  if (e.gif) return `<img class="loop" src="${e.gif}" alt="${esc(e.name)} loop">`;
  const r = e.ref && EX[e.ref];
  if (r) return `<img class="loop" src="${r.gif}" alt="${esc(r.name)} loop"><div class="ref">No loop yet. Closest movement shown: ${esc(r.name)}.</div>`;
  return `<div class="noloop">No loop for this one yet.<br>Follow the three cues below.</div>`;
}
// The body doing the exercise. Without an animation (or without 3D) it is the GIF, with the working muscles beside it.
function moveBlock(e, place) {
  if (hasLift(e.id)) return `<canvas class="body3d lift" data-lift="${e.id}" data-place="${place}" role="img" aria-label="${esc(e.name)}, done by the body. Drag to turn it."></canvas>`;
  const ctx = place === "card" ? "ex" : place === "sheet" ? "sheet" : "live";
  return `<div class="howrow"><div>${loopBlock(e)}</div>
    <div class="minis" role="img" aria-label="Works ${esc(mOf(e).main.map(mLab).join(", "))}">${figureFailed()
      ? ["front", "back"].map((v) => `<div class="stage"><div class="v">${figure(v, ctx)}</div></div>`).join("")
      : `<canvas class="body3d still" data-still="${e.id}"></canvas>`}</div></div>`;
}
// Gym lifts carry a Simple and a Pro way to do them, and a home swap. During a set the session's own sets and reps stand, and the swap happens there and then.
function versionHTML(e, live) {
  const how = isSimple() ? e.simple : e.pro, home = EX[e.home];
  return `${how ? `<p class="feel small"><strong>${isSimple() ? "Simple" : "Pro"}:</strong> ${live ? "" : `${esc(how.sets)}. `}${esc(how.how)}</p>` : ""}${home ? `<div class="homeswap"><span class="muted small">Not at the gym?</span><button type="button" class="chip" data-act="${live ? "homeswap" : "lib"}" data-v="${home.id}">${live ? "Swap to " : ""}${esc(home.name)}</button></div>` : ""}`;
}
const litFor = (e) => Object.fromEntries([...mOf(e).helpers.map((m) => [m, 0.4]), ...mOf(e).main.map((m) => [m, 1])]);
// ---------- exercise library (sections + filters; filter choice is not saved) ----------
const LIB_SECTIONS = [["warmup", "Warm-up"], ["compound", "Compound"], ["isolation", "Isolation"], ["stretch", "Stretch / mobility"]];
const LIB_AREAS = ["legs", "chest", "back", "shoulders", "arms", "core", "calves"];
const libFilter = { section: "", area: "" };
function libraryCard() {
  const all = Object.values(EX);
  const shown = all.filter((e) => (!libFilter.section || e.section === libFilter.section) && (!libFilter.area || e.area === libFilter.area));
  const chip = (kind, v, label) => `<button class="chip ${libFilter[kind] === v ? "on" : ""}" data-act="libfilter" data-k="${kind}" data-v="${v}">${esc(label)}</button>`;
  const label = (a) => a[0].toUpperCase() + a.slice(1);
  const moving = all.filter((e) => e.gif || hasLift(e.id)).length;
  let h = `<div class="card"><div class="row between"><h3>Exercise library</h3><button class="chip" data-act="totop">Map ↑</button></div>
    <p class="muted small">${shown.length} of ${all.length} exercises. ${moving === all.length ? "Every one shows the move." : `${moving} show the move, the rest are cue cards.`}</p>
    <div class="filter"><span class="flabel">Section</span><div class="frow">${chip("section", "", "All")}${LIB_SECTIONS.map(([k, n]) => chip("section", k, n)).join("")}</div></div>
    <div class="filter"><span class="flabel">Area</span><div class="frow">${chip("area", "", "All")}${LIB_AREAS.map((a) => chip("area", a, label(a))).join("")}</div></div>`;
  for (const [k, n] of LIB_SECTIONS) {
    const rows = shown.filter((e) => e.section === k).sort((a, b) => LIB_AREAS.indexOf(a.area) - LIB_AREAS.indexOf(b.area) || a.name.localeCompare(b.name));
    if (!rows.length) continue;
    h += `<h4 class="libsec">${n} <span class="muted small">· ${rows.length}</span></h4><div class="chips">${rows.map((e) =>
      `<button class="chip" data-act="lib" data-v="${e.id}">${esc(e.name)}<span class="tag">${esc(e.area)}</span></button>`).join("")}</div>`;
  }
  if (!shown.length) h += `<p class="muted">Nothing matches that mix. Set one filter back to All.</p>`;
  return h + `</div>`;
}

// ---------- explore: body map (state is in memory only, never saved) ----------
const MUS = Object.fromEntries(MUSCLES.map((m) => [m.id, m]));
const X = { muscle: "", area: "", ex: "", angle: 0, secf: "", help: false };
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const mOf = (e) => e.muscles || { main: [], helpers: [] };
const mLab = (id) => MUS[id]?.label ?? id;
const litIds = () => (X.muscle ? [X.muscle] : X.area ? MUSCLES.filter((m) => m.area === X.area).map((m) => m.id) : []);
const selName = () => (X.muscle ? mLab(X.muscle) : cap(X.area));
const areaCount = (a) => Object.values(EX).filter((e) => mOf(e).main.some((m) => MUS[m]?.area === a)).length; // the same number its list shows
function hits() {
  const lit = new Set(litIds()), all = Object.values(EX);
  const isMain = (e) => mOf(e).main.some((m) => lit.has(m));
  return { main: all.filter(isMain), help: all.filter((e) => !isMain(e) && mOf(e).helpers.some((m) => lit.has(m))) };
}
const chipsRow = (e) => `${mOf(e).main.map((m) => `<span class="mchip a">${esc(mLab(m))}</span>`).join("")}${mOf(e).helpers.map((m) => `<span class="mchip b">${esc(mLab(m))}</span>`).join("")}`;
const playIcon = (s) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="currentColor"><path d="M8 5l11 7-11 7z"/></svg>`;
function exploreMap() {
  const nArea = (a) => Object.values(EX).filter((e) => e.area === a).length;
  return `<div class="card mapcard"><div class="maprow">
      <div class="vrail">${TURN.map(([v, a, n]) => `<button class="vbtn" data-act="xspin" data-turn="${a}" aria-label="${n} view">${miniFigure(v, a === 270)}${n}</button>`).join("")}</div>
      ${turntable(372, "map", "xmuscle")}
      <div class="arail">${LIB_AREAS.map((a) => `<button class="chip" data-act="xarea" data-v="${a}">${cap(a)}<i>${areaCount(a)}</i></button>`).join("")}</div></div>
    <div class="turn"><button data-act="xstep" data-d="-90" aria-label="Turn left">‹</button>
      <div class="track">${TURN.map(([, a]) => `<span class="stop" style="left:${6 + a / 270 * 88}%"></span>`).join("")}<span class="knob"></span></div>
      <button data-act="xstep" data-d="90" aria-label="Turn right">›</button></div>
    <p class="hint">Drag the figure to turn it · tap a muscle · or pick an area</p></div>`;
}
// The 3D body, always in the same place: drag to turn it, tap a muscle to pick it. The list beside it does the same job for small muscles.
function pickerCard() {
  const count = (id) => Object.values(EX).filter((e) => mOf(e).main.includes(id)).length;
  const row = (act, v, label, n) => `<button class="chip" data-act="${act}" data-v="${v}">${esc(label)}<i>${n}</i></button>`;
  const sel = X.muscle || X.area, { main, help } = sel ? hits() : { main: [], help: [] };
  const side = X.muscle
    ? `<h2>${esc(selName())}</h2><p class="muted small">${esc(MUS[X.muscle].desc)}</p>
       <p class="pick-n"><b>${main.length}</b> ${main.length === 1 ? "exercise" : "exercises"}</p>${help.length ? `<p class="pick-n"><b>${help.length}</b> also work it</p>` : ""}`
    : X.area ? `<h2>${esc(selName())}</h2><div class="arail">${MUSCLES.filter((m) => m.area === X.area).map((m) => row("xmuscle", m.id, m.label, count(m.id))).join("")}</div>`
    : `<div class="arail">${LIB_AREAS.map((a) => row("xarea", a, cap(a), areaCount(a))).join("")}</div>`;
  return `<div class="card mapcard pick">
    ${figureCanvasHTML("trainFig", sel ? `${esc(selName())} lit on the body. Drag to turn it, tap a muscle to pick it.` : "Your body, with this week's muscles lit. Drag to turn it, tap a muscle to pick it.")}
    <div class="pick-side">${side}${sel ? `<button class="chip pick-clear" data-act="xclear">Clear</button>` : ""}</div>
    <p class="hint">${sel ? "Tap another muscle, or drag to turn." : "Lit muscles were trained this week. Tap one to see its exercises."}</p></div>`;
}
function exploreCompact() {
  const n = hits().main.length;
  const sub = X.muscle ? MUS[X.muscle].desc : litIds().map(mLab).join(" · ");
  return `<div class="card mapcard"><div class="compact"><div>${turntable(252, "map", "xmuscle")}</div>
    <div class="info"><span class="eyebrow">${X.muscle ? "Muscle" : "Area"}</span><h2>${esc(selName())}</h2><p class="muted small">${esc(sub)}</p>
      <div class="row"><span class="pill solid">${n} exercises</span></div>
      <div class="seg">${TURN.map(([, a, nm]) => `<button data-act="xspin" data-turn="${a}" data-turn-b="1">${nm}</button>`).join("")}</div>
      <button class="btn ghost" data-act="xclear" style="padding:10px 12px;font-size:14px">Clear selection</button></div></div></div>`;
}
function exploreExercise() {
  const e = EX[X.ex], sec = LIB_SECTIONS.find((s) => s[0] === e.section)?.[1] ?? "";
  const m = mOf(e);
  return `<div class="card mapcard">
    <div class="row between" style="flex-wrap:nowrap"><div style="min-width:0"><span class="eyebrow">${esc(sec)} · ${esc(cap(e.area))}</span><h2>${esc(e.name)}</h2></div>
      <button class="xbtn" data-act="xclearex" aria-label="Close">✕</button></div>
    ${moveBlock(e, "card")}
    <div class="mrows"><div class="row" style="gap:6px"><span class="eyebrow">Main</span>${m.main.map((id) => `<span class="mchip a">${esc(mLab(id))}</span>`).join("")}</div>
      ${m.helpers.length ? `<div class="row" style="gap:6px"><span class="eyebrow">Helpers</span>${m.helpers.map((id) => `<span class="mchip b">${esc(mLab(id))}</span>`).join("")}</div>` : ""}</div>
    <button class="btn primary block" data-act="xsheet" style="display:flex;gap:8px;justify-content:center;align-items:center">${playIcon(16)} How to do it</button></div>`;
}
function exRow(e) {
  const lit = new Set(litIds()), m = mOf(e);
  const mm = m.main.map((id) => (lit.has(id) ? `<b>${esc(mLab(id))}</b>` : esc(mLab(id)))).join(", ");
  return `<button class="exrow ${X.ex === e.id ? "on" : ""}" data-act="xex" data-v="${e.id}"><span><span class="nm">${esc(e.name)}</span><span class="sub">${mm}${m.helpers.length ? ` · +${m.helpers.length} helpers` : ""}</span></span>
    <span class="dots">${m.main.map(() => "<i></i>").join("")}${m.helpers.slice(0, 3).map(() => '<i class="h"></i>').join("")}</span></button>`;
}
function exploreResults() {
  const { main, help } = hits();
  const shown = main.filter((e) => !X.secf || e.section === X.secf);
  const chip = (v, l, n) => `<button class="chip ${X.secf === v ? "on" : ""}" data-act="xsecf" data-v="${v}">${l} <span class="tag">${n}</span></button>`;
  let h = `<div class="card"><h3>${esc(selName())} <span class="muted small">· ${main.length} ${main.length === 1 ? "exercise" : "exercises"}</span></h3>
    <div class="frow">${chip("", "All", main.length)}${LIB_SECTIONS.map(([k, n]) => [k, n, main.filter((e) => e.section === k).length]).filter((x) => x[2]).map((x) => chip(...x)).join("")}</div>`;
  for (const [k, n] of LIB_SECTIONS) {
    const rows = shown.filter((e) => e.section === k); if (!rows.length) continue;
    h += `<h4 class="libsec">${n} <span class="muted small">· ${rows.length}</span></h4><div>${rows.map(exRow).join("")}</div>`;
  }
  const open = X.help || !main.length;
  if (help.length) h += `<button class="also" data-act="xhelp" aria-expanded="${open ? "true" : "false"}"><span>Also works ${esc(selName().toLowerCase())} <span class="muted small">· ${help.length}</span></span><span aria-hidden="true">${open ? "−" : "+"}</span></button>${open ? `<div>${help.map(exRow).join("")}</div>` : ""}`;
  return h + `</div>`;
}
function exploreCards() {
  const sel = X.muscle || X.area;
  return (X.ex ? exploreExercise() : !figureFailed() ? pickerCard() : sel ? exploreCompact() : exploreMap()) + (sel ? exploreResults() : "");
}
function paintAll() {
  document.querySelectorAll(".mq").forEach((svg) => {
    const c = svg.dataset.ctx;
    if (c === "map") paint(svg, { main: litIds() });
    else if (c === "live") { const e = EX[cur()?.exId]; if (e) paint(svg, { main: mOf(e).main, helpers: mOf(e).helpers }); }
    else if (c === "ex" || c === "sheet") { const e = EX[c === "ex" ? X.ex : (overlay || "").slice(4)]; if (e) paint(svg, { main: mOf(e).main, helpers: mOf(e).helpers }); }
  });
}
let spinRaf = 0;
function spinTo(t) {
  cancelAnimationFrame(spinRaf);
  const from = X.angle, d = ((t - from + 540) % 360) - 180, t0 = performance.now();
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { X.angle = ((t % 360) + 360) % 360; setAngle(X.angle); return; }
  const step = (now) => {
    const k = Math.min(1, (now - t0) / 200);
    X.angle = (((from + d * (1 - Math.pow(1 - k, 3))) % 360) + 360) % 360; setAngle(X.angle);
    if (k < 1) spinRaf = requestAnimationFrame(step); else { X.angle = ((t % 360) + 360) % 360; setAngle(X.angle); }
  };
  spinRaf = requestAnimationFrame(step);
}
let drag = null, dragged = false;
document.addEventListener("pointerdown", (ev) => { if (ev.target.closest?.(".tt")) { cancelAnimationFrame(spinRaf); drag = { x: ev.clientX, a: X.angle }; dragged = false; } });
document.addEventListener("pointermove", (ev) => {
  if (!drag) return; const dx = ev.clientX - drag.x;
  if (Math.abs(dx) > 6) dragged = true;
  if (dragged) { X.angle = (((drag.a - dx * 0.9) % 360) + 360) % 360; setAngle(X.angle); }
});
const endDrag = () => { if (drag && dragged) spinTo(Math.round(X.angle / 90) * 90); drag = null; };
document.addEventListener("keydown", (ev) => {
  if (ev.key !== "Escape" || !overlay) return;
  if (overlay.startsWith("lib:") || overlay === "schedule" || overlay === "adjust" || overlay === "past") { closeScheduleOverlay(); render(); }
  else if (overlay === "breath") closeBreath();
});
document.addEventListener("pointerup", endDrag); document.addEventListener("pointercancel", endDrag);
const progressViewPills = () => `<div class="train-seg" role="group" aria-label="Progress or Posture">
    <button type="button" class="${progressView === "progress" ? "on" : ""}" data-act="progressview" data-v="progress" aria-pressed="${progressView === "progress" ? "true" : "false"}">Progress</button>
    <button type="button" class="${progressView === "posture" ? "on" : ""}" data-act="progressview" data-v="posture" aria-pressed="${progressView === "posture" ? "true" : "false"}">Posture</button>
  </div>`;
function viewPosture() {
  const opts = { pills: progressViewPills(), openId: postureOpen, esc };
  return isSimple() ? postureSimpleHTML(opts) : postureProHTML(opts);
}
function openPosture() {
  progressView = "posture";
  postureOpen = "";
  if (tab !== "progress") setTab("progress");
  else { saveNav(); render(); scrollTo(0, 0); }
}
const workoutElapsedSec = () => (S.active?.started ? Math.max(0, Math.floor((Date.now() - S.active.started) / 1000)) : 0);
function fmtWorkoutElapsed(sec = workoutElapsedSec()) {
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}
let workoutClockT = null;
function paintWorkoutClock() {
  const el = document.getElementById("wkElapsed");
  if (el) el.textContent = fmtWorkoutElapsed();
}
function syncWorkoutClock() {
  const need = !!(tab === "train" && S.active);
  if (need) {
    paintWorkoutClock();
    if (!workoutClockT) workoutClockT = setInterval(paintWorkoutClock, 1000);
  } else if (workoutClockT) {
    clearInterval(workoutClockT);
    workoutClockT = null;
  }
}
function trainFocusButton() {
  return `<button type="button" class="focus-btn" data-act="focusopen" aria-label="Breathing, or log a rough day">
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.2"/></svg>
    <span class="focus-lab">Breathe</span>
    <span class="focus-sub">Set-up or rest</span>
  </button>`;
}
function trainSessionBar(A, e) {
  return `<div class="train-bar">
    <div class="train-bar-main">
      <p class="train-kicker">${esc(A.name)}${A.express ? " · Express" : ""}</p>
      <h1 class="train-ex">${esc(e.name)}</h1>
      <p class="train-meta"><span id="wkElapsed">${fmtWorkoutElapsed()}</span> into workout · Exercise ${A.idx + 1} of ${A.items.length}</p>
    </div>
    ${trainFocusButton()}
  </div>`;
}
function rpLeft() {
  if (!rpTimer) return 0;
  if (rpTimer.ended) return 0;
  return Math.max(0, Math.ceil((rpTimer.end - Date.now()) / 1000));
}
function stopRestPauseTimer() {
  rpTimer = null;
  clearInterval(rpTick); rpTick = null;
}
function paintRestPauseTimer() {
  const btn = document.getElementById("inttimerbtn"), hint = document.getElementById("inttimerhint");
  if (!btn) return;
  const running = !!(rpTimer && !rpTimer.ended);
  const ended = !!(rpTimer && rpTimer.ended);
  const left = rpLeft();
  btn.textContent = ended ? "GO · extra reps" : running ? `${left} s` : "15 s Rest-Pause";
  btn.classList.toggle("primary", ended);
  btn.classList.toggle("ghost", !ended);
  if (hint) hint.textContent = ended ? "Mini-rest done. Take 3–5 more controlled reps." : running ? "Breathe slowly. Stay on this exercise." : "Times the 15 s mini-rest without leaving the cue.";
}
function tickRestPause() {
  if (!rpTimer || rpTimer.ended) return;
  if (Date.now() >= rpTimer.end) {
    rpTimer.ended = true;
    clearInterval(rpTick); rpTick = null;
    try { navigator.vibrate?.([200, 80, 200]); } catch (e) {}
  }
  paintRestPauseTimer();
}
function startRestPauseTimer() {
  if (rpTimer && !rpTimer.ended) { stopRestPauseTimer(); paintRestPauseTimer(); return; }
  rpTimer = { end: Date.now() + 15000, ended: false };
  clearInterval(rpTick); rpTick = setInterval(tickRestPause, 200);
  paintRestPauseTimer();
}
function intensityTimerHTML() {
  if (intensityOpen !== "restpause") return "";
  return restPauseTimerHTML(rpLeft(), !!(rpTimer && !rpTimer.ended), !!(rpTimer && rpTimer.ended));
}
function intensityWorkoutHTML(exId) {
  const open = intensityEx === exId ? intensityOpen : "";
  return intensityBadgesHTML({ simple: false, exId, open, esc, timerHTML: open === "restpause" ? intensityTimerHTML() : "" });
}
function intensityIdleHTML() {
  const p = loadIntensity();
  if (!p.unlocked) return "";
  const key = plannedSession(), t = key && SESSIONS[key];
  if (!t) return "";
  const rows = t.items.filter((it) => methodsFor(it.id).length);
  if (!rows.length) return "";
  return `<div class="card int-idle"><div class="row between"><h3>Today’s finishers</h3><span class="muted small">${esc(t.name)}</span></div>
    <p class="muted small">Tap a badge on an eligible stretched-position or finisher move.</p>
    <div class="list">${rows.map((it) => {
      const e = EX[it.id];
      return `<div class="li int-idle-row"><span><strong>${esc(e?.name || it.id)}</strong></span></div>${intensityWorkoutHTML(it.id)}`;
    }).join("")}</div></div>`;
}

function todayTrainStartHTML() {
  const key = plannedSession(), t = key && SESSIONS[key];
  if (getOverride(iso(new Date()))?.mode === "unavailable") {
    return `<div class="card"><h2>Unavailable today</h2><p class="muted">${esc(restDayCopy())}</p></div>`;
  }
  if (t) {
    return `<div class="card"><div class="row between"><h2>${esc(t.name)}</h2><span class="muted small">${esc(t.mins)}</span></div>
      <p class="muted">${esc(t.sub)}</p>
      <div class="list small">${t.items.map((i) => `<div class="li"><span>${esc(EX[i.id].name)}</span><span class="muted">${i.sets} × ${i.lo === i.hi ? i.lo : i.lo + "–" + i.hi}${EX[i.id].type === "time" ? "s" : ""}</span></div>`).join("")}</div>
      <button class="btn primary block" data-act="start" data-v="${key}">Start session</button></div>`;
  }
  return `<div class="card"><h2>Rest day</h2><p class="muted">${esc(restDayCopy())}</p></div>`;
}
function viewTrain() {
  const cue = postureCueHTML(loadPosture());
  const finishers = intensityStripHTML({ esc, open: finishersOpen });
  if (!S.active) {
    let h = `${exploreCards()}${todayTrainStartHTML()}`;
    h += `<div class="card"><h3>Start a session</h3><div class="list">${sessionPickEntries().map(([k, t]) =>
      `<div class="li"><span><strong>${t.name}</strong> <span class="muted small">· ${t.sub}</span></span><button class="chip" data-act="start" data-v="${k}">Start</button></div>`).join("")}</div></div>`;
    if (!isDefaultShift()) h += flexQueueCardHTML({ esc, sessions: SESSIONS, key: plannedSession() });
    if (dayTrainTime(iso(new Date()))) h += `<p class="muted small">Today’s Smart Timing is built around ${esc(dayTrainTime(iso(new Date())))}.</p>`;
    h += cue;
    h += intensityIdleHTML();
    if (S.lastSummary) h += summaryCard(S.lastSummary);
    h += breathLaunchCard();
    h += libraryCard();
    h += callusLogCard();
    h += finishers;
    return h;
  }
  const A = S.active, it = cur(), e = EX[it.exId], st = exState(it.exId), nx = it.next || suggest(it);
  const done = it.log.length >= it.sets, lastEx = A.idx === A.items.length - 1;
  const word = effortLabels(e);
  const range = it.lo === it.hi ? `${it.lo}` : `${it.lo}–${it.hi}`;
  const timed = isTimedExercise(e);
  const perSide = isPerSideHold(it, e);
  const loaded = showingLoad(e, nx);
  const optionalLoad = canOptionalLoad(e);
  let h = `${trainSessionBar(A, e)}
    <div class="progress-dots">${A.items.map((x, i) => `<span class="${x.log.length >= x.sets ? "done" : i === A.idx ? "cur" : ""}"></span>`).join("")}</div>
    ${cue}${A.express ? `<span class="pill solid train-flag">Express</span>` : A.calibration || !st.calibrated ? `<span class="pill train-flag">Calibrating</span>` : ""}
    <div class="card train-excard">${moveBlock(e, "set")}
      <div><p class="muted small">${esc(e.equipment)}${it.exId !== it.planned ? ` · swapped from ${esc(EX[it.planned].name)}` : ""}</p></div>
      <p class="target"><strong>${it.sets} sets · ${range} ${unit(e)}</strong>${loaded && fmtLoad(e, nx.w) ? ` · ${fmtLoad(e, nx.w)}` : ""}${it.note ? ` <span class="muted">· ${esc(it.note)}</span>` : ""}</p>
      ${!simpleOpen.cues
        ? `<button class="chip" data-act="simplecues">Form tips</button>`
        : `<ol class="cues">${e.cues.map((c) => `<li>${esc(c)}</li>`).join("")}</ol>
      <p class="feel small"><strong>Feel it:</strong> ${esc(e.feel)}</p>
      ${e.kit ? `<p class="muted small">Kit later: ${esc(e.kit)}</p>` : ""}`}
      ${versionHTML(e, true)}
      ${intensityWorkoutHTML(it.exId)}
    </div>`;
  if (it.log.length) h += `<div class="sets">${it.log.map((s, i) => `<div class="set${i === it.log.length - 1 ? " just" : ""}"><span class="muted">Set ${i + 1}</span><span>${s.reps} ${unit(e)}</span><span>${loaded || s.w ? fmtLoad(e, s.w) : ""}</span><span class="fb-${s.fb} small">${word[s.fb]}</span></div>`).join("")}</div>`;
  h += `<div id="restslot"></div>`;   // the Rest card is drawn here by renderRestCard()
  const hs = holdState();
  const prepHold = !!(hs && hs.phase === "prep");
  h += `<div class="card" id="setcard" data-i="${A.idx}" data-ex="${esc(it.exId)}" data-n="${it.log.length}"><div class="row between"><h3>${done ? "Extra set?" : `Set ${it.log.length + 1} of ${it.sets}`}</h3>${it.log.length ? `<button class="chip" data-act="undo">Undo last</button>` : ""}</div>
    <p class="last-time">${lastTimeLine(it)}</p>
    <div class="steppers ${loaded ? "" : "one"}">
      ${loaded ? `<div class="stepper"><label>${e.plus || optionalLoad ? "Added kg" : e.perHand ? "kg each hand" : "kg"}</label><div class="ctl"><button data-act="step" data-f="inW" data-d="-${e.step || 1}">−</button><input id="inW" type="number" inputmode="decimal" step="${e.step || 1}" value="${nx.w || 0}"><button data-act="step" data-f="inW" data-d="${e.step || 1}">+</button></div></div>` : ""}
      <div class="stepper"><label>${timed ? "Seconds" : "Reps"}</label><div class="ctl"><button data-act="step" data-f="inR" data-d="-${timed ? 5 : 1}">−</button><input id="inR" type="number" inputmode="numeric" value="${nx.reps}"><button data-act="step" data-f="inR" data-d="${timed ? 5 : 1}">+</button></div></div>
    </div>
    ${optionalLoad ? `<button type="button" class="chip hold-load ${loaded ? "on" : ""}" data-act="hload">${loaded ? "Hide added weight" : "+ Add weight"}</button>` : ""}
    ${timed || prepHold ? holdCardHTML({ timed: timed || prepHold, perSide, target: nx.reps, setNo: it.log.length + 1 }) : ""}
    <p class="muted small">${isLoadedExercise(e) ? "Change the numbers to what you actually did, then tap how it felt. That logs the set." : timed ? "Start the hold, or set the seconds you actually held, then tap how it felt." : "Change the reps to what you actually did, then tap how it felt. That logs the set."}</p>
    <div class="fb"><button class="light" data-act="fb" data-v="light">${word.light}</button><button class="spot" data-act="fb" data-v="spot">${word.spot}</button><button class="heavy" data-act="fb" data-v="heavy">${word.heavy}</button></div>
  </div>`;
  h += `<div class="restinfo"><span class="muted small">Rest after each set</span><span class="ri-val">${restFor(it.exId) ? mmss(restFor(it.exId)) : "No timer"}</span><span class="muted small">${restUserSet(it.exId) ? `· your setting (default ${restDefault(it.exId) ? mmss(restDefault(it.exId)) : "none"})` : `· ${esc(LIB_SECTIONS.find((x) => x[0] === e.section)?.[1] ?? "")} default`}</span>${restUserSet(it.exId) ? `<button class="chip" data-act="rreset" data-v="${it.exId}">Reset</button>` : ""}</div>`;
  const alts = Object.values(EX).filter((x) => x.id !== it.exId).sort((a, b) => (b.group === e.group) - (a.group === e.group) || a.name.localeCompare(b.name));
  h += `<div class="card"><h3>Swap exercise</h3><select class="sel" id="swapSel" data-act="swap"><option value="">Choose a replacement…</option>
    ${alts.map((x) => `<option value="${x.id}">${esc(x.name)}${x.group === e.group ? "" : " (other)"}</option>`).join("")}</select></div>`;
  h += callusLogCard({ simple: false });
  h += `<div class="row" style="gap:8px">
    <button class="btn ghost" style="flex:1" data-act="prev" ${A.idx === 0 ? "disabled" : ""}>Back</button>
    ${lastEx ? `<button class="btn primary" style="flex:2" data-act="finish">Finish session</button>` : `<button class="btn ${done ? "primary" : "ghost"}" style="flex:2" data-act="next">Next exercise</button>`}
  </div>
  ${lastEx ? "" : `<button class="btn ghost block" data-act="finish">Finish early and save</button>`}
  <button class="btn ghost block" style="color:var(--danger)" data-act="abandon">Discard session</button>`;
  h += finishers;
  return h;
}
function viewPlaceholder(title, phase, lines) {
  return `<h1>${title}</h1><div class="card"><span class="pill">${phase}</span><ul class="cues">${lines.map((l) => `<li>${l}</li>`).join("")}</ul></div>`;
}
function viewProgress() {
  if (progressView === "posture") return viewPosture();
  let h = `${progressViewPills()}${viewPlaceholder("Progress", "Coming in phase 3", ["Fresh PB totem to climb", "Weekly check-in and smoothed weight trend", "Weekly muscle-mannequin summary"])}`;
  h += callusMeterCard();
  h += `<button type="button" class="chip" data-act="pastopen">Edit past day / Keep log factual</button>`;
  if (!isSimple()) h += callusHistoryCard();
  if (S.sessions.length) h += `<div class="card"><h3>Logged sessions</h3><div class="list small">${S.sessions.slice(0, 20).map((s) =>
    `<div class="li"><span>${esc(s.name)} · ${esc(s.sub)}${s.express ? ' <span class="muted">· Express</span>' : ""}${s.callus ? ' <span class="muted">· rough day</span>' : ""}${s.calibration ? ' <span class="muted">· calibration</span>' : ""}</span><span class="muted">${fmtDate(s.date)}</span></div>`).join("")}</div></div>`;
  const known = Object.entries(S.ex).filter(([, v]) => v.n > 0);
  if (known.length) h += `<div class="card"><h3>Working weights</h3><div class="list small">${known.map(([id, v]) => { const e = EX[id];
    return `<div class="li"><span>${esc(e.name)}${v.calibrated ? "" : ' <span class="muted">· calibrating</span>'}</span><span>${e.type === "load" ? fmtLoad(e, v.w) + " × " + v.reps : v.reps + " " + unit(e)}</span></div>`; }).join("")}</div></div>`;
  return h;
}
let liveSet = null;
function captureLiveSet() {
  const card = document.getElementById("setcard");
  const r = document.getElementById("inR");
  if (!card || !r) { liveSet = null; return; }
  liveSet = { key: `${card.dataset.i}:${card.dataset.ex}:${card.dataset.n}`, r: r.value, w: document.getElementById("inW")?.value };
}
function restoreLiveSet() {
  if (!liveSet || !S.active || tab !== "train") return;
  const key = `${S.active.idx}:${cur().exId}:${cur().log.length}`;
  if (key !== liveSet.key) return;
  const r = document.getElementById("inR"); if (r && liveSet.r != null) r.value = liveSet.r;
  const w = document.getElementById("inW"); if (w && liveSet.w != null) w.value = liveSet.w;
  if (r) syncHoldTarget(Number(r.value));
}
function dockState() {
  const now = new Date();
  if (S.active && RT) {
    const left = restLeft(), go = !!RT.ended || (!RT.paused && left === 0), sub = go ? "Rest over" : RT.paused ? "Rest paused" : "Rest";
    if (tab !== "train") return { kind: "rest", title: go ? "GO" : mmss(left), sub, act: "tab", v: "train", label: "Back to it" };
    return { kind: "rest", title: go ? "GO" : mmss(left), sub, act: go ? "rdone" : "rskip", label: go ? "Done" : "Skip rest" };
  }
  if (S.active && tab === "train") {
    const it = cur();
    if (it.log.length >= it.sets) {
      const last = S.active.idx === S.active.items.length - 1;
      return { kind: "set", title: "All sets done", sub: EX[it.exId]?.name || "", act: last ? "finish" : "next", label: last ? "Finish" : "Next exercise" };
    }
    return { kind: "set", title: `Set ${it.log.length + 1} of ${it.sets}`, sub: EX[it.exId]?.name || "", act: "docklog", label: "Log set" };
  }
  if (S.active) return { kind: "live", title: "Session running", sub: S.active.name, act: "tab", v: "train", label: "Back to it" };
  const key = plannedSession();
  const bed = bedtimeHM(now), bedM = hmMins(bed), nowM = now.getHours() * 60 + now.getMinutes();
  const untilBed = (bedM - nowM + 1440) % 1440;
  if (untilBed > 0 && untilBed <= 90) {
    return { kind: "pack", title: "Pack for tomorrow", sub: `Lights out by ${bed}`, act: "tab", v: "tomorrow", label: "Open Tomorrow" };
  }
  if (key && !S.sessions.some((s) => s.date === iso(now))) {
    const t = SESSIONS[key];
    return { kind: "start", title: t ? t.name : "Train", sub: `${workoutHM(now)} · ${isSimple() ? "short version" : t?.mins || ""}`, act: isSimple() ? "startexpress" : "start", v: key, label: "Start" };
  }
  try {
    const next = (dayPlan(now).slots || []).find((s) => hmMins(s.time) >= nowM) || (dayPlan(now).slots || [])[0];
    if (next) return { kind: "next", title: next.label || next.m?.name || "Next", sub: next.time, act: "tab", v: "eat", label: "Open Eat" };
  } catch (e) {}
  return { kind: "idle", title: "Nothing due", sub: coffeeLine(now), act: "", label: "" };
}
let dockSig = "";
const dockSigOf = (d) => [d.kind, d.sub, d.act, d.v, d.label, d.kind === "rest" ? "" : d.title].join("|");
function renderDock() {
  const el = document.getElementById("dock");
  if (!el) return;
  const d = dockState();
  dockSig = dockSigOf(d);
  const rough = d.kind === "start" && !isSimple() && (tab === "today" || tab === "train");
  el.innerHTML = `<div class="dock-in is-${d.kind}">
    <div class="dock-txt"><div class="dock-title">${esc(d.title)}</div><div class="dock-sub">${esc(d.sub || "")}</div></div>
    ${rough ? `<button type="button" class="dock-alt" data-act="startexpress" data-v="${esc(d.v || "")}">Rough day</button>` : ""}
    ${d.label ? `<button type="button" class="dock-go" data-act="${d.act}" ${d.v ? `data-v="${esc(d.v)}"` : ""}>${esc(d.label)}</button>` : ""}
  </div>`;
}
// Keep the dock's rest time in step with the rest card without redrawing the buttons under a thumb.
function tickDock() {
  const d = dockState(), t = document.querySelector("#dock .dock-title");
  if (!t || dockSigOf(d) !== dockSig) renderDock();
  else if (t.textContent !== d.title) t.textContent = d.title;
}
async function paintFigures() {
  if (!document.querySelector("canvas.body3d")) return;
  if (!(await ensureFigure())) { if (figureFailed()) render(); return; }
  const lifts = [...document.querySelectorAll("canvas.lift")];
  if (lifts.some((cv) => !hasLift(cv.dataset.lift))) { render(); return; }   // no animation after all: the GIF takes over
  const week = weekLight(S.sessions, musclesOfId, mondayISO());
  const key = plannedSession();
  const plan = key ? planLight(SESSIONS[key], musclesOfId) : {};
  const body = (id, turnKey, look, onTap) => {
    const cv = document.getElementById(id);
    if (!cv) return;
    const draw = () => drawBody(cv, { ...look, turnKey });
    if (!cv.dataset.bound) cv.addEventListener("figredraw", draw);
    bindFigure(cv, turnKey, onTap);
    draw();
  };
  body("todayFig", "today", { light: week, plan });
  const lit = litIds();
  body("trainFig", "train", lit.length ? { light: Object.fromEntries(lit.map((m) => [m, 1])), focus: X.muscle } : { light: week, plan },
    (muscle) => { Object.assign(X, { muscle, area: "", ex: "", secf: "", help: false, angle: MUS[muscle].view === "back" ? 180 : 0 }); render(); });
  for (const cv of document.querySelectorAll("canvas.still")) {
    const e = EX[cv.dataset.still];
    drawBody(cv, { light: litFor(e), turn: MUS[mOf(e).main[0]]?.view === "back" ? 162 : -18 });
  }
  for (const cv of lifts) moveBody(cv, cv.dataset.lift, cv.dataset.place, litFor(EX[cv.dataset.lift]), () => cv.dataset.place === "sheet" || !overlay);
}
onFigureBack(() => paintFigures());
function render() {
  captureLiveSet();
  applyScheme();
  if (loadScheme() === "night") document.documentElement.style.setProperty("--accent", S.settings.accent);
  renderModeToggle();
  renderTabs();
  const m = document.getElementById("main");
  m.classList.toggle("train-live", tab === "train" && !!S.active);
  m.innerHTML = tab === "today" ? viewToday() : tab === "tomorrow" ? viewTomorrow() : tab === "train" ? viewTrain()
    : tab === "eat" ? viewEat()
    : tab === "shop" ? viewShop()
    : viewProgress();
  if (tab === "train") setAngle(X.angle);
  paintAll();
  renderDock();
  paintFigures();
  renderOverlay();
  if (overlay === "breath") paintBreathUI({ simple: isSimple(), protocolId: breathPick });
  restoreLiveSet();
  renderRestUI();
  paintRestPauseTimer();
  paintHoldUI();
  syncWorkoutClock();
  if (restScrollPending) { restScrollPending = false; const c = document.getElementById("restcard"); if (c) requestAnimationFrame(() => c.scrollIntoView({ behavior: "smooth", block: "center" })); }
  restoreNavScroll();
}

// ---------- eat & shop (driven by data/plan.json) ----------
let viewWeek = NAV_BOOT.viewWeek === 1 ? 1 : 0;   // 0 = this week, 1 = next week (shared by Eat and Shop)
let eatDay = Number.isInteger(NAV_BOOT.eatDay) && NAV_BOOT.eatDay >= 0 && NAV_BOOT.eatDay <= 6 ? NAV_BOOT.eatDay : null;  // 0 = Monday … 6 = Sunday; null = today
let eatView = NAV_BOOT.eatView === "clean" ? "clean" : "plan";  // Eat sub-view: meal plan, or Clean Food guide
let cleanOpen = "";  // tap-to-expand card on the Clean Food guide; in-memory only
let progressView = NAV_BOOT.progressView === "posture" || NAV_BOOT.trainView === "posture" ? "posture" : "progress";  // Progress sub-view: stats, or Posture check-in
if (NAV_BOOT.trainView === "posture" && NAV_BOOT.progressView !== "progress" && tab === "train") tab = "progress";
let adjustDate = iso(new Date());
let adjustPast = false;
let adjustError = "";
let schedDraft = null;
let schedConfirm = false;
let dayDraft = null;
let swapOpen = false;
let breathSafeOpen = false;
let postureOpen = "";  // tap-to-expand Why + Form cue on a posture drill; in-memory only
const PH_KEYS = ["earlies", "lates", "off"];
const weekStart = () => addDays(mondayOf(new Date()), viewWeek * 7);
const selectedDay = () => addDays(weekStart(), eatDay == null ? (new Date().getDay() + 6) % 7 : eatDay);
const weekNo = (mk) => Math.floor(daysBetween("2026-01-05", mk) / 7);
const rot = (list, mk) => (Array.isArray(list) && list.length ? list[((weekNo(mk) % list.length) + list.length) % list.length] : null);
const fill = (s, mk) => String(s ?? "").replace(/\{rub\}/g, rot(PLAN.rotation?.rub, mk) || "your rub");
const slotMins = (t) => { const [h, m] = String(t).split(":").map(Number); return (h < 4 ? h + 24 : h) * 60 + (m || 0); };
const phaseLabel = (i) => PLAN?.phases?.[PH_KEYS[i]]?.label || PHASES[i];
const dayOfYear = (d = new Date()) => Math.floor((d - new Date(d.getFullYear(), 0, 1)) / DAY);
const fmtQty = (n, unit) => unit === "g" ? (n >= 1000 ? `${+(n / 1000).toFixed(2)}kg` : `${Math.round(n)}g`) : unit === "ml" ? (n >= 1000 ? `${+(n / 1000).toFixed(1)}L` : `${Math.round(n)}ml`) : `${+n.toFixed(1)}`;

function dayType(date) {
  const d = iso(date), o = S.dayType[d];
  if (o) return o;
  const done = S.sessions.find((s) => s.date === d && sessionDayType(s.tpl) !== "rest");
  const key = done ? done.tpl : plannedSession(date);
  return sessionDayType(key);
}
function dayPlan(date) {
  const mk = iso(mondayOf(date)), dow = DOW[date.getDay()], pi = phaseIndex(date), pk = PH_KEYS[pi], ph = PLAN.phases[pk] || {};
  const type = dayType(date), session = plannedSession(date);
  const mains = (PLAN.mains?.[dow] || []).map((m) => (String(m).startsWith("@") ? rot(PLAN.rotation?.[m.slice(1)], mk) : m));
  const chickenDay = mains.some((m) => /chicken/.test(m || ""));
  const patch = ph.byDay?.[dow] || {};
  const slots = [];
  for (const s0 of ph.slots || []) {
    const s = { ...s0 }, p = patch[s.id];
    if (p === null) continue;
    if (typeof p === "string") s.time = p; else if (p && typeof p === "object") Object.assign(s, p);
    if (s.when === "train" && type === "rest") continue;
    if (s.when === "legs" && type !== "legs") continue;
    let id = s.meal;
    if (id === "$lunch") id = mains[0]; else if (id === "$dinner") id = mains[1];
    else if (id === "$evening") id = chickenDay ? PLAN.evening?.chickenDay : PLAN.evening?.otherDay;
    else if (String(id).startsWith("@")) id = rot(PLAN.rotation?.[id.slice(1)], mk);
    const m = PLAN.meals[id];
    if (!m) continue;
    let label = s.label || "";
    if (s.id === "train" && session && SESSIONS[session]) label += ` · ${SESSIONS[session].name}, ${SESSIONS[session].sub.toLowerCase()}`;
    slots.push({ ...s, label, mealId: id, m, name: fill(m.name, mk), desc: fill(m.desc, mk) });
  }
  slots.sort((a, b) => slotMins(a.time) - slotMins(b.time));
  const kcal = slots.reduce((t, s) => t + (s.m.kcal || 0), 0), protein = slots.reduce((t, s) => t + (s.m.protein || 0), 0);
  return { date, mk, dow, pi, pk, ph, type, session, slots, kcal, protein, shift: ph.shifts?.[dow] || null, batch: PLAN.batch?.[dow] || null };
}
function weekShop(monday) {
  const mk = iso(monday), need = {}, meals = {};
  for (let i = 0; i < 7; i++) for (const s of dayPlan(addDays(monday, i)).slots) {
    for (const [it, q] of Object.entries(s.m.uses || {})) { need[it] = (need[it] || 0) + q; (meals[it] ||= new Set()).add(s.name); }
  }
  for (const [it, q] of Object.entries(PLAN.staples || {})) if (!it.startsWith("_")) need[it] = (need[it] || 0) + q;
  const rows = [];
  for (const [id, q] of Object.entries(need)) {
    const it = PLAN.items[id]; if (!it || q <= 0) continue;
    const packs = Math.ceil(q / (it.pack || 1) - 1e-9);
    const qty = (it.pack || 1) === 1 ? `${packs}${it.packLabel ? " " + it.packLabel + (packs > 1 ? "s" : "") : ""}` : `${packs} × ${it.packLabel || it.pack + it.unit}`;
    rows.push({ id, name: fill(it.name, mk), aisle: it.topup ? "Check the cupboard first" : it.aisle || "Other", qty, need: q, buy: packs * (it.pack || 1), unit: it.unit, note: it.note || "", protein: (it.protein || 0) * q, topup: !!it.topup });
  }
  return rows;
}
function pruneTicks() { const keep = iso(addDays(mondayOf(new Date()), -42)); for (const k of Object.keys(S.shopTicks)) if (k < keep) delete S.shopTicks[k]; }

function foodHeader(title) {
  const ws = weekStart(), we = addDays(ws, 6), pi = phaseIndex(ws), swapped = S.settings.weekOverride[iso(ws)] != null;
  const range = `${ws.getDate()} ${ws.toLocaleDateString("en-GB", { month: "short" })} – ${we.getDate()} ${we.toLocaleDateString("en-GB", { month: "short" })}`;
  return `<div class="row between"><h1>${title}</h1><span class="pill">${esc(phaseLabel(pi))}${swapped ? " · swapped" : ""}</span></div>
    <div class="row between"><div class="chips"><button class="chip ${viewWeek === 0 ? "on" : ""}" data-act="week" data-v="0">This week</button><button class="chip ${viewWeek === 1 ? "on" : ""}" data-act="week" data-v="1">Next week</button></div><span class="muted small">${range}</span></div>`;
}
const planFoot = () => `<p class="muted small" style="text-align:center">${PLAN?.updated ? `Plan updated ${fmtDate(PLAN.updated)}` : ""}</p>`;
const tipCard = (kind) => { const t = PLAN.tips?.[kind] || []; return t.length ? `<div class="card tip"><span class="muted small">Tip of the day</span><p>${esc(t[dayOfYear() % t.length])}</p></div>` : ""; };
const SCIENCE_TIPS = [
  { tip: "Load the stretch: controlled depth on squats and RDLs beats short, bouncy reps.", why: "Stretch-mediated hypertrophy is the extra growth signal from loading a muscle in a lengthened position. Own the bottom of the rep, then drive up. General training guidance, not medical advice." },
  { tip: "Pace protein: 4–5 feeds of 25–40g beats one huge plate at night.", why: "Daily protein total still matters most, but spacing feeds every 3–4 hours keeps muscle protein synthesis ticking. Shakes count. Aim toward 180–200g." },
  { tip: "Keep the last coffee about 9 hours before bed so sleep can repair.", why: "Caffeine has a long tail. A late coffee can steal sleep even if you still drop off, and a strong pre-workout scoop needs about 13 hours. Move training earlier, or skip the caffeine." },
  { tip: "Between sets, a nasal inhale and slow nasal exhale settle the heart rate.", why: "Nasal recovery breathing is a simple way to downshift after a hard set without extra fatigue. Save mouth gasping for the last reps, then return to the nose. Stop if you feel dizzy." },
  { tip: "Cook with olive oil, rapeseed or ghee. Save delicate seed oils for dressings.", why: "High heat is hard on fragile oils. A stable cooking fat keeps flavour cleaner and avoids a smoking pan. This is kitchen guidance, not dietetic advice." },
  { tip: "Consistency beats a perfect week. Hit the session, even the Express version.", why: "Muscle, tendons and habits respond to repeated weeks, not heroic one-offs. Showing up on a low-energy day still counts in full." },
  { tip: "Lengthened partials are a finisher, only after full-range form is solid.", why: "Partial reps in the stretched position can add stimulus on safe machines and supported moves. Keep joint control first, and skip them on unspotted heavy free-weight lifts." },
  { tip: "Protect bedtime like a training slot. Repair happens while you sleep.", why: "Sleep is when hormones, glycogen and tissue repair catch up. A regular wind-down beats chasing a late session and a short night." },
  { tip: "Pair protein with fibre: veg, oats or beans keep shift-day digestion steadier.", why: "Fibre slows the meal, supports gut comfort and helps you stay fuller between feeds. It sits alongside the protein target, not instead of it." },
  { tip: "Give compounds a proper rest. Rushing the next heavy set costs reps.", why: "Hard multi-joint sets often need around two minutes, sometimes more. Isolation work can be shorter. Quality of the next set matters more than looking busy." },
  { tip: "Warm up through the full range before working weight, especially on knee days.", why: "Easy reps in the stretched position prepare tendons and joints. Jumping straight to the top set is how form leaks. Stop if you feel sharp pain." },
  { tip: "Caffeine 45–60 min pre-training can help, if it still fits the sleep cut-off.", why: "The useful window is close to the session, not all afternoon. If the workout sits too near bedtime, keep the carbs and skip the coffee." },
  { tip: "Add a rep or a little load only when the top of the range feels honest.", why: "Progressive overload works when the last reps stay controlled. A tidy extra rep beats a sloppy heavier set that you cannot repeat next week." },
  { tip: "On sweaty shifts, water plus a measured pinch of salt can help. Weigh bicarb.", why: "Sodium losses rise with sweat. Keep electrolyte habits simple, and treat sodium bicarbonate as a weighed, occasional training aid with gut-tolerance checks. Not medical advice." },
];
let scienceOpen = false;
function scienceTipCard() {
  const tip = SCIENCE_TIPS[dayOfYear() % SCIENCE_TIPS.length];
  return `<div class="card science-tip"><div class="row between"><span class="eyebrow">Daily Science Tip</span><button class="chip" data-act="sciwhy">${scienceOpen ? "Hide why" : "Why?"}</button></div>
    <p class="science-line">${esc(tip.tip)}</p>
    ${scienceOpen ? `<div class="why"><p>${esc(tip.why)}</p></div>` : ""}</div>`;
}
// The day's own calorie range (targets.byType in data/plan.json), with 50 kcal of slack either side.
function kcalRange(type) {
  const r = PLAN?.targets?.byType?.[type];
  return Array.isArray(r) && r.length === 2 && r.every((n) => Number.isFinite(n)) ? r : null;
}
function kcalVerdict(kcal, type) {
  const r = kcalRange(type); if (!r) return "";
  if (kcal < r[0] - 50) return `${(r[0] - kcal).toLocaleString("en-GB")} under`;
  if (kcal > r[1] + 50) return `${(kcal - r[1]).toLocaleString("en-GB")} over`;
  return "On target";
}
function kcalBar(kcal, type) {
  const r = kcalRange(type), n = (x) => x.toLocaleString("en-GB"), single = PLAN?.targets?.kcal || 3000;
  return r ? barRow("Calories", kcal, r[1], `<strong>${kcalVerdict(kcal, type)}</strong> · ${n(kcal)} of ${n(r[0])}–${n(r[1])} kcal`)
    : barRow("Calories", kcal, single, `${n(kcal)} / ${n(single)} kcal`);
}
const barRow = (label, val, target, txt) => `<div class="meter"><div class="row between small"><span>${label}</span><span>${txt}</span></div><div class="bar"><span style="width:${Math.min(100, Math.round((val / target) * 100))}%"></span></div></div>`;

// ---------- smart timing (one clock: training time and bedtime both follow the rota) ----------
// Training time: a time set for that day, then the plan's "train" slot, then the saved fallback.
// Bedtime: the plan's bedByDay, then the bedtime saved for that week, then the plan's bed, then the fallback.
const TIMING_KEY = "totem.timing";
const TIMING_TICK_PREFIX = "totem.timing.ticks.";
const TIMING_DEFAULTS = { workout: "17:30", bedtime: "22:30" };
const WORKOUT_PRESETS = [["10:30", "Early"], ["15:30", "Afternoon"], ["17:30", "Evening"]];
// Hours to leave between the last caffeine and bed: about 9 for a cup of coffee, about 13 for a strong pre-workout
// scoop (Gardiner and colleagues, 2023, https://pubmed.ncbi.nlm.nih.gov/36870101/).
const CAFFEINE_H = { coffee: 9, scoop: 13 };
const validHM = (s) => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(s || ""));
const loadBeds = (b) => Object.fromEntries(Object.entries(b && typeof b === "object" ? b : {}).filter(([k, v]) => PH_KEYS.includes(k) && validHM(v)));
function loadTiming() {
  try {
    const t = JSON.parse(localStorage.getItem(TIMING_KEY));
    if (t && typeof t === "object") return {
      workout: validHM(t.workout) ? t.workout : TIMING_DEFAULTS.workout,
      bedtime: validHM(t.bedtime) ? t.bedtime : TIMING_DEFAULTS.bedtime,
      bed: loadBeds(t.bed),
    };
  } catch (e) {}
  return { ...TIMING_DEFAULTS, bed: {} };
}
let TIMING = loadTiming();
const saveTiming = () => { try { localStorage.setItem(TIMING_KEY, JSON.stringify(TIMING)); } catch (e) {} };
function setTiming(patch) {
  TIMING = { ...TIMING, ...patch };
  if (!validHM(TIMING.workout)) TIMING.workout = TIMING_DEFAULTS.workout;
  if (!validHM(TIMING.bedtime)) TIMING.bedtime = TIMING_DEFAULTS.bedtime;
  saveTiming(); render();
}
const hmMins = (s) => { const [h, m] = String(s || "0:0").split(":").map(Number); return (h || 0) * 60 + (m || 0); };
const fmtHM = (mins) => { const n = ((Math.round(mins) % 1440) + 1440) % 1440; return `${pad(Math.floor(n / 60))}:${pad(n % 60)}`; };
const winLabel = (a, b) => (b == null || Math.round(a) === Math.round(b) ? fmtHM(a) : `${fmtHM(a)}–${fmtHM(b)}`);
function sessionMinsMax(key) {
  const nums = String((key && SESSIONS[key]?.mins) || "").match(/\d+/g);
  return nums ? Math.max(...nums.map(Number)) : 0;
}
function breakfastMins(date) {
  try {
    const slots = dayPlan(date).slots || [];
    const b = slots.find((s) => s.id === "breakfast") || slots.find((s) => !s.m?.note);
    if (b?.time && validHM(b.time)) return hmMins(b.time);
  } catch (e) {}
  return 8 * 60;
}
function proteinMealBits(date) {
  try {
    return (dayPlan(date).slots || []).filter((s) => !s.m?.note && (s.m.protein || 0) >= 20).map((s) => `${s.time} · ${s.m.protein}g`);
  } catch (e) { return []; }
}
function planTrainHM(date) {
  if (!isDefaultShift()) return null;
  const fromMe = trainSlotOn(date, PH_KEYS[phaseIndex(date)]);
  if (fromMe) return fromMe;
  try { return dayPlan(date).slots.find((s) => s.id === "train")?.time || null; } catch (e) { return null; }
}
function workoutHM(date = new Date()) {
  return dayTrainTime(iso(date)) || planTrainHM(date) || TIMING.workout;
}
function bedtimeHM(date = new Date()) {
  if (!isDefaultShift()) return TIMING.bedtime;
  const key = PH_KEYS[phaseIndex(date)];
  return bedOn(date, key) || TIMING.bed?.[key] || TIMING.bedtime;
}
function caffeineCutoffMins(date = new Date(), kind = "coffee") {
  const bed = hmMins(bedtimeHM(date)), work = hmMins(workoutHM(date));
  return (bed <= work ? bed + 1440 : bed) - CAFFEINE_H[kind] * 60;
}
// What still fits an hour before training: "scoop", "coffee" or "none".
function caffeineFits(date = new Date()) {
  const at = hmMins(workoutHM(date)) - 60;
  return at <= caffeineCutoffMins(date, "scoop") ? "scoop" : at <= caffeineCutoffMins(date) ? "coffee" : "none";
}
const coffeeLine = (date) => `Last coffee by ${fmtHM(caffeineCutoffMins(date))} for a ${bedtimeHM(date)} bed.`;
function timingTicks(date) {
  try { const t = JSON.parse(localStorage.getItem(TIMING_TICK_PREFIX + iso(date))); return t && typeof t === "object" ? t : {}; } catch (e) { return {}; }
}
function saveTimingTicks(date, ticks) { localStorage.setItem(TIMING_TICK_PREFIX + iso(date), JSON.stringify(ticks)); }
function pruneTimingTicks() {
  const keep = iso(addDays(new Date(), -14));
  for (let i = localStorage.length - 1; i >= 0; i--) {
    const k = localStorage.key(i);
    if (k && k.startsWith(TIMING_TICK_PREFIX) && k.slice(TIMING_TICK_PREFIX.length) < keep) localStorage.removeItem(k);
  }
}
let timingWhy = "";
function timingTickDate() {
  if (tab === "eat") return selectedDay();
  if (tab === "tomorrow") return tomorrowDate();
  return new Date();
}
function timingSchedule(date) {
  const type = PLAN ? dayType(date) : "rest";
  const key = plannedSession(date);
  const customTime = dayTrainTime(iso(date));
  const work = hmMins(workoutHM(date)), bed = hmMins(bedtimeHM(date));
  const bedAbs = bed <= work ? bed + 1440 : bed;
  const train = type === "train" || type === "legs" || !!customTime, legs = type === "legs";
  const used = PLAN ? bicarbDaysThisWeek(date) : 0;
  const bicarbOk = legs && used < 3;
  const intra = legs || (train && sessionMinsMax(key) >= 60);
  const brk = breakfastMins(date), feeds = proteinMealBits(date);
  const cut = caffeineCutoffMins(date), fits = train ? caffeineFits(date) : "none", lateCaf = train && fits === "none";
  const items = [];
  items.push({
    id: "fish", start: brk, end: brk + 45, clock: true, time: fmtHM(brk),
    title: "Fish oil + vitamin D3 with a fat-containing meal",
    why: "Omega-3 and vitamin D3 absorb far better with a meal that contains fat. Milk, eggs, yoghurt, cheese or oily fish all count. Taking them fasted is the weak option.",
    safety: "Food-first timing, not a prescription. Check with a GP if you take blood thinners or other medication.",
  });
  if (bicarbOk) items.push({
    id: "bicarb", start: customTime ? work - 60 : work - 180, end: customTime ? work - 45 : work - 60, clock: true, highlight: true,
    time: customTime ? winLabel(work - 60, work - 45) : winLabel(work - 180, work - 60),
    title: customTime
      ? "Bicarb 9g starter + water · 45–60 min before training"
      : "Bicarb 9g starter · with food and water",
    why: "On legs or other hard sessions, sodium bicarbonate 60–180 min before training may help buffer hard efforts. Part of the effect may be placebo. Start at 9g to judge your gut, and keep it to 2–3 times a week.",
    safety: "9g holds about 2.5g of sodium, roughly a full day’s limit. Skip it if you have high blood pressure, kidney or heart disease, or take medicine for them. Weigh the dose, never guess, and stop if your stomach complains.",
  });
  if (train) {
    items.push({
      id: "pre", start: customTime ? work - 120 : work - 90, end: customTime ? work - 90 : work - 60, clock: true, warn: lateCaf,
      time: customTime ? winLabel(work - 120, work - 90) : winLabel(work - 90, work - 60),
      title: fits === "scoop" ? "Pre-workout carbs 30–60g + caffeine" : fits === "coffee" ? "Pre-workout carbs 30–60g + a coffee, not a scoop" : "Pre-workout carbs 30–60g · no caffeine this time",
      why: "A 30–60g carb hit about an hour before training tops up fuel. Caffeine an hour before can help output, but sleep matters more. A coffee needs about 9 hours before bed and a strong pre-workout scoop about 13.",
      safety: lateCaf ? `${coffeeLine(date)} An hour before this session is too late for it.` : "If caffeine makes you jittery or keeps you awake, drop the dose or skip it.",
    });
    items.push({
      id: "collagen", start: work - 60, end: work - 30, clock: true, highlight: legs,
      time: winLabel(work - 60, work - 30),
      title: legs ? "Tendon prep · 15g collagen + vitamin C" : "Optional tendon prep · 15g collagen + vitamin C",
      why: "Collagen or gelatin plus vitamin C 30–60 min before loading is practical tendon and knee prep, especially on slant-board and knees-over-toes days. Optional on other sessions.",
      safety: "Optional habit, not injury treatment. Get pain checked rather than training through it.",
    });
  }
  if (customTime && train) items.push({
    id: "session", start: work, end: work + Math.max(45, sessionMinsMax(key) || 60), clock: true, highlight: true,
    time: fmtHM(work),
    title: `Training session · ${fmtHM(work)}`,
    why: "This day’s Smart Timing is rebuilt around the training time you chose.",
  });
  if (intra) items.push({
    id: "intra", start: work, end: work + Math.max(45, sessionMinsMax(key) || 60), clock: true,
    time: winLabel(work, work + Math.max(45, sessionMinsMax(key) || 60)),
    title: "Intra-workout dextrose + clear whey",
    why: "During hard, long (over 60 min) or leg sessions, sipping dextrose plus clear whey keeps carbs coming when the work runs long. Short easy sessions can skip it.",
  });
  if (customTime && train) items.push({
    id: "post", start: work + 60, end: work + 90, clock: true,
    time: winLabel(work + 60, work + 90),
    title: "Post-workout protein / meal · within 60–90 min",
    why: "A protein-rich meal or shake in the 60–90 min after training supports recovery. Daily protein total still matters most.",
  });
  const paceStart = feeds.length ? hmMins(String(feeds[0]).slice(0, 5)) : 7 * 60;
  const preBedStart = bedAbs - 60, preBedEnd = bedAbs - 30;
  items.push({
    id: "protein", start: paceStart, end: Math.min(preBedStart, 24 * 60 - 1), clock: true,
    time: "All day", span: true,
    title: "Protein pacing · 4–5 feeds of 25–40g every 3–4h",
    why: `Daily total beats a fake 30-minute anabolic window. Space 4–5 feeds of 25–40g every 3–4 hours toward 180–200g.${feeds.length ? " Today’s protein meals: " + feeds.join(" · ") + "." : ""} One feed can sit 1–2 hours either side of training.`,
  });
  items.push({
    id: "prebed", start: preBedStart, end: preBedEnd, clock: true,
    time: winLabel(preBedStart, preBedEnd),
    title: "Pre-bed slow protein 30–40g · casein, Greek yoghurt or cottage cheese",
    why: "A 30–40g slow protein feed 30–60 min before bed helps overnight muscle repair. Casein, Greek yoghurt or cottage cheese all work.",
  });
  items.sort((a, b) => a.start - b.start);
  const anytime = [
    { id: "creatine", time: "Any time", title: "Creatine 3–5g · any time today", why: "Creatine works by daily consistency, not clock time. 3–5g whenever you remember is enough. With a meal is a slight bonus." },
    { id: "mag", time: "Any time", title: "Magnesium · daily, evening helps wind-down", why: "Magnesium is a daily habit. Evening or pre-bed is a convenient slot and can help you wind down. Missing a perfect hour does not matter." },
  ];
  return { type, key, train, legs, bicarbOk, used, lateCaf, cut, items, anytime, work, bed, customTime };
}
function nextTimingItem(date, now = new Date()) {
  const sch = timingSchedule(date), ticks = timingTicks(date);
  const discrete = sch.items.filter((x) => !x.span);
  const pool = [...discrete, ...sch.anytime.map((a) => ({ ...a, clock: false, start: 24 * 60, end: 24 * 60 }))];
  if (iso(date) !== iso(now)) return pool.find((x) => !ticks[x.id]) || pool[0];
  const mins = now.getHours() * 60 + now.getMinutes();
  return pool.find((x) => x.clock && !ticks[x.id] && mins >= x.start - 5 && mins <= x.end + 10)
    || pool.find((x) => x.clock && !ticks[x.id] && x.start >= mins - 5)
    || pool.find((x) => !ticks[x.id])
    || pool[pool.length - 1];
}
function timingWhyBlock(item) {
  if (!item || timingWhy !== item.id) return "";
  return `<div class="why"><p>${esc(item.why)}</p>${item.safety ? `<p class="muted small">${esc(item.safety)}</p>` : ""}<p class="muted small">General training guidance, not medical advice.</p></div>`;
}
function timingRow(item, ticks, tickable) {
  const on = !!ticks[item.id], open = timingWhy === item.id;
  return `<div class="twin ${on ? "on" : ""} ${item.warn ? "warn" : ""} ${item.highlight ? "hot" : ""} ${open ? "open" : ""}">
    <div class="twin-main">
      ${tickable ? `<button class="tix" data-act="ttick" data-v="${esc(item.id)}" aria-label="${on ? "Undo" : "Mark done"}"><span class="box">${on ? "✓" : ""}</span></button>` : ""}
      <button class="twin-body" data-act="twhy" data-v="${esc(item.id)}">
        <span class="tt">${esc(item.time || "Any time")}</span>
        <span class="tb"><strong>${esc(item.title)}</strong><span class="muted small">${open ? "Hide why" : "Why?"}</span></span>
      </button>
    </div>${timingWhyBlock(item)}</div>`;
}
function timingAnchors() {
  if (isDefaultShift()) {   // one row per rota week: training time from the plan, bedtime yours to change
    return `<div class="tweeks">${PH_KEYS.map((k, i) => {
      const w = PLAN?.phases?.[k] || {}, train = (w.slots || []).find((s) => s.id === "train")?.time;
      return `<label class="tweek ${phaseIndex(timingTickDate()) === i ? "on" : ""}"><span><strong>${esc(phaseLabel(i))}</strong><span class="muted small">${train ? `Train ${esc(train)}` : ""}</span></span><span class="muted small">Bed</span><input type="time" data-act="tbed" data-week="${k}" aria-label="Bedtime on ${esc(phaseLabel(i))}" value="${esc(bedOn(new Date(), k) || TIMING.bed?.[k] || w.bed || TIMING.bedtime)}"></label>`;
    }).join("")}</div>`;
  }
  return `<div class="tanchors">
      <label>Workout<input type="time" data-act="twork" value="${esc(TIMING.workout)}"></label>
      <label>Bedtime<input type="time" data-act="tbed" value="${esc(TIMING.bedtime)}"></label>
    </div>
    <div class="chips">${WORKOUT_PRESETS.map(([t, n]) => `<button class="chip ${TIMING.workout === t ? "on" : ""}" data-act="tpreset" data-v="${t}">${n}</button>`).join("")}</div>`;
}
function caffeineWarnBanner(sch) {
  if (!sch.lateCaf) return "";
  return `<div class="flag warn">No caffeine before this session. It would still be in you at bedtime.</div>`;
}
function timingFullCard(date, { tickable = true, anchors = true } = {}) {
  pruneTimingTicks();
  const sch = timingSchedule(date), ticks = tickable ? timingTicks(date) : {};
  let h = `<div class="card timing"><div class="row between"><h3>Smart Timing</h3><span class="pill ${sch.type === "rest" ? "" : "solid"}">${dayWord(sch.type, sch.key)}</span></div>
    <p class="muted small">${sch.train ? `Built around training at ${esc(workoutHM(date))} and bed at ${esc(bedtimeHM(date))}.` : `Built around bed at ${esc(bedtimeHM(date))}. No training windows today.`} <strong>${esc(coffeeLine(date))}</strong></p>`;
  if (anchors) h += timingAnchors();
  h += caffeineWarnBanner(sch);
  if (sch.bicarbOk) h += `<div class="flag warn">Legs / hard day · bicarb window open. Weigh 9g and take it with food and water.</div>`;
  else if (sch.legs && sch.used >= 3) h += `<div class="flag warn">Already ${sch.used} bicarb days this week · skip bicarb.</div>`;
  h += `<div class="tlist">${sch.items.map((it) => timingRow(it, ticks, tickable)).join("")}</div>
    <h4 class="anytime">Any-time daily habits</h4>
    <p class="muted small">No clock-watching. Consistency beats timing.</p>
    <div class="tlist">${sch.anytime.map((it) => timingRow(it, ticks, tickable)).join("")}</div>
    <p class="muted small">General food and supplement timing, not medical advice. If you take medication or manage a health condition, check with a GP.</p></div>`;
  return h;
}
function timingNextCard(date, { expand = false, eatLink = false } = {}) {
  if (!PLAN) return "";
  try {
    const it = nextTimingItem(date), sch = timingSchedule(date);
    if (!it) return "";
    return `<div class="card timing-next"><div class="row between"><h3>Next timing window</h3><span class="pill">${esc(it.time || "Any time")}</span></div>
      <p><strong>${esc(it.title)}</strong></p>
      <p class="muted small">${esc(coffeeLine(date))}</p>
      <div class="row">
        ${eatLink ? `<button class="chip" data-act="tab" data-v="eat">Eat</button>` : ""}
        ${expand ? `<button class="chip" data-act="timingmore">${simpleOpen.timing ? "Hide full timing" : "Show full timing"}</button>` : `<button class="chip" data-act="twhy" data-v="${esc(it.id)}">Why?</button>`}
      </div>
      ${timingWhy === it.id ? timingWhyBlock(it) : ""}</div>`;
  } catch (e) { return ""; }
}
function tomorrowTimingCard() {
  if (!PLAN) return "";
  try {
    const tmr = tomorrowDate(), sch = timingSchedule(tmr);
    const keys = sch.items.filter((x) => ["bicarb", "pre", "collagen", "intra", "fish", "prebed"].includes(x.id));
    const word = dayWord(sch.type, sch.key).toLowerCase().replace(/ day$/, "");
    return `<div class="card"><div class="row between"><h3>Tomorrow’s timing</h3><span class="muted small">${sch.train ? `Train ${esc(workoutHM(tmr))} · ` : ""}Bed ${esc(bedtimeHM(tmr))}</span></div>
      <p class="muted small">Cues follow tomorrow’s ${word} day on your rota. <strong>${esc(coffeeLine(tmr))}</strong></p>
      ${caffeineWarnBanner(sch)}
      <div class="list small">${keys.map((x) => `<div class="li"><span>${esc(x.title)}</span><span class="muted">${esc(x.time)}</span></div>`).join("")}</div></div>`;
  } catch (e) { return ""; }
}

const eatViewPills = () => `<div class="chips eat-views">
    <button class="chip ${eatView === "plan" ? "on" : ""}" data-act="eatview" data-v="plan">Plan</button>
    <button class="chip ${eatView === "clean" ? "on" : ""}" data-act="eatview" data-v="clean">Clean Food</button>
  </div>`;
function viewCleanFood() {
  const phase = PLAN ? phaseLabel(phaseIndex()) : "";
  const opts = { pills: eatViewPills(), phase, openId: cleanOpen, esc };
  return isSimple() ? cleanFoodSimpleHTML(opts) : cleanFoodProHTML(opts);
}
function viewEatSimple() {
  if (!PLAN) return `<h1>Eat</h1>${eatViewPills()}<div class="card"><p class="muted">Loading the plan… open TOTEM once with signal.</p></div>`;
  const dp = dayPlan(new Date()), T = PLAN.targets || {}, supps = coreSupplements();
  let h = `<div class="row between"><h1>Eat</h1><span class="pill">${esc(phaseLabel(dp.pi))}</span></div>`;
  h += eatViewPills();
  h += `<p class="muted small">Simple Mode · hit protein and take the daily supplements.</p>`;
  h += `<div class="card"><div class="row between"><h2>Protein</h2><span class="pill solid">${T.proteinMin || 180}–${T.proteinMax || 200}g</span></div>
    ${barRow("Protein", dp.protein, T.proteinMin || 180, `${dp.protein}g planned · target ${T.proteinMin || 180}–${T.proteinMax || 200}g`)}
    <p class="muted small">${esc(prepPlan().proteinNote || "180–200g protein, shakes included.")}</p></div>`;
  h += timingNextCard(new Date(), { expand: true });
  if (simpleOpen.timing) h += timingFullCard(new Date(), { tickable: true, anchors: true });
  h += `<div class="card"><h3>Core daily supplements</h3>
    <div class="supp-pills">${supps.map((s) => `<span>${esc(s.name)}</span>`).join("")}</div>
    <div class="list small">${supps.map((s) => `<div class="li"><span>${esc(s.name)}</span><span class="muted">${esc(s.dose)}</span></div>`).join("")}</div></div>`;
  h += `<button class="btn ghost block" data-act="simplemore" data-k="eat">Show full meal plan</button>`;
  return h;
}
function viewEat() {
  if (eatView === "clean") return viewCleanFood();
  if (!PLAN) return `<h1>Eat</h1>${eatViewPills()}<div class="card"><p class="muted">Loading the plan… open TOTEM once with signal.</p></div>`;
  if (isSimple() && !simpleOpen.eat) return viewEatSimple();
  const ws = weekStart(), sel = selectedDay(), dp = dayPlan(sel), today = iso(new Date()), T = PLAN.targets || {};
  let h = foodHeader("Eat");
  h += eatViewPills();
  h += `<div class="card"><div class="row between"><h3>This week is</h3><span class="muted small">swap just this week</span></div><div class="chips">${[0, 1, 2].map((i) =>
    `<button class="chip ${phaseIndex(ws) === i ? "on" : ""}" data-act="swapweek" data-v="${i}">${esc(phaseLabel(i))}</button>`).join("")}</div></div>`;
  h += `<div class="daychips">${[0, 1, 2, 3, 4, 5, 6].map((i) => { const d = addDays(ws, i), on = iso(d) === iso(sel);
    return `<button class="dchip ${on ? "on" : ""} ${iso(d) === today ? "today" : ""}" data-act="eatday" data-v="${i}"><span>${d.toLocaleDateString("en-GB", { weekday: "short" })}</span><strong>${d.getDate()}</strong></button>`; }).join("")}</div>`;
  const typeWord = { train: "Training", legs: "Legs / hard", rest: "Light or rest" };
  const over = S.dayType[iso(sel)];
  h += `<div class="card"><div class="row between"><h2>${sel.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" })}</h2><span class="pill ${dp.type === "rest" ? "" : "solid"}">${dayWord(dp.type, dp.session)}</span></div>
    <p class="muted small">${dp.shift ? `Shift ${dp.shift}` : `No shift · ${esc(dp.ph.gym || "day off")}`}${dp.session && SESSIONS[dp.session] ? ` · ${esc(SESSIONS[dp.session].name)}<br>${esc(SESSIONS[dp.session].sub)}` : ""}</p>
    <div class="chips">${["train", "legs", "rest"].map((k) => `<button class="chip ${dp.type === k ? "on" : ""}" data-act="daytype" data-v="${k}">${typeWord[k]}</button>`).join("")}${over ? `<button class="chip" data-act="daytype" data-v="auto">Back to plan</button>` : ""}</div>
    ${kcalBar(dp.kcal, dp.type)}
    ${barRow("Protein", dp.protein, T.proteinMin || 180, `${dp.protein}g / ${T.proteinMin || 180}–${T.proteinMax || 200}g`)}
    <div class="slots">${dp.slots.map((s) => `<div class="slot ${s.m.note ? "note" : ""}"><div class="t">${esc(s.time)}</div><div class="b">
      <div class="row between"><span class="small muted">${esc(s.label)}${s.where ? ` · <span class="where">${esc(s.where)}</span>` : ""}</span>${s.m.note ? "" : `<span class="small muted">${s.m.kcal} kcal · ${s.m.protein}g</span>`}</div>
      <strong>${esc(s.name)}</strong>${s.desc ? `<p class="small muted">${esc(s.desc)}</p>` : ""}</div></div>`).join("")}</div>
    ${T.supplementsNote ? `<p class="muted small">${esc(T.supplementsNote)}</p>` : ""}</div>`;
  h += timingFullCard(sel, { tickable: true, anchors: true });
  if (dp.batch) h += `<div class="card"><div class="row between"><h3>${esc(fill(dp.batch.title, dp.mk))}</h3><span class="pill">Batch cook</span></div><ol class="cues">${(dp.batch.steps || []).map((x) => `<li>${esc(fill(x, dp.mk))}</li>`).join("")}</ol></div>`;
  h += tipCard("eat") + planFoot();
  if (isSimple()) h += `<button class="btn ghost block" data-act="simplemore" data-k="eat">Hide full meal plan</button>`;
  return h;
}
function viewShop() {
  if (!PLAN) return `<h1>Shop</h1><div class="card"><p class="muted">Loading the plan… open TOTEM once with signal.</p></div>`;
  const ws = weekStart(), rows = weekShop(ws), ticks = S.shopTicks[iso(ws)] || {}, done = rows.filter((r) => ticks[r.id]).length;
  let h = foodHeader("Shop");
  const meatRows = rows.filter((r) => r.aisle === "Meat & fish" && r.unit === "g"), sum = (k) => meatRows.reduce((t, r) => t + r[k], 0);
  const prot = rows.reduce((t, r) => t + r.protein, 0);
  h += `<div class="card"><div class="row between"><h3>${done} of ${rows.length} ticked</h3>${done ? `<button class="chip" data-act="clearticks">Clear ticks</button>` : ""}</div>
    <p class="muted small">Default shop: ${esc(PLAN.shop?.default || "")}. Meat and fish: the meals use ${fmtQty(sum("need"), "g")} and the packs come to ${fmtQty(sum("buy"), "g")}${prot ? `, about ${Math.round(prot)}g protein from meat and fish (${Math.round(prot / 7)}g a day)` : ""}.</p></div>`;
  const order = ["Meat & fish", "Dairy & eggs", "Fruit & veg", "Frozen", "Cupboard", "Other", "Check the cupboard first"];
  const groups = [...new Set([...order, ...rows.map((r) => r.aisle)])].filter((g) => rows.some((r) => r.aisle === g));
  for (const g of groups) h += `<div class="card"><h3>${esc(g)}</h3><div class="ticks">${rows.filter((r) => r.aisle === g).map((r) =>
    `<button class="tickrow ${ticks[r.id] ? "on" : ""}" data-act="tick" data-v="${r.id}"><span class="box">${ticks[r.id] ? "✓" : ""}</span><span class="nm">${esc(r.name)}${r.note ? `<span class="small muted"> · ${esc(r.note)}</span>` : ""}</span><span class="q">${esc(r.qty)}</span></button>`).join("")}</div></div>`;
  if (PLAN.shop?.supplements?.length) h += `<div class="card"><h3>Ordered online</h3><p class="muted small">${PLAN.shop.supplements.map(esc).join(" · ")}</p></div>`;
  h += tipCard("shop") + planFoot();
  return h;
}
// ---------- tomorrow prep (pack tonight) ----------
const PACK_PREFIX = "totem.pack.";
const PREP_FALLBACK = {
  proteinNote: "180–200g protein, shakes included.",
  supplements: [
    { id: "egg", name: "Egg white powder", dose: "1–2 × 30g servings", when: "always", timing: "Shakes through the day" },
    { id: "mct", name: "C8 MCT", dose: "1 tsp (building toward 1 tbsp)", when: "always", timing: "With breakfast" },
    { id: "fish", name: "Fish oil", dose: "5–7.5 ml", when: "always", timing: "With breakfast", optional: "Flaxseed oil if you want it" },
    { id: "intra", name: "Dextrose + clear whey", dose: "30–50g dextrose + 1 scoop clear whey", when: "train", timing: "Intra-workout" },
    { id: "bicarb", name: "Bicarb", dose: "9g starter", when: "legs", timing: "1–2 hours before training, with food", note: "With food and water, 2–3 times a week at most. Skip it with high blood pressure, kidney or heart disease." },
  ],
  kit: { gym: ["Gym kit", "Training shoes", "Water bottle", "Towel"], home: ["Training shoes", "Water bottle"], ferry: ["Water bottle"], core: ["Water bottle"], deload: ["Training shoes", "Water bottle"], rest: ["Water bottle"] },
};
const prepPlan = () => ({ ...PREP_FALLBACK, ...(PLAN?.prep || {}), supplements: PLAN?.prep?.supplements || PREP_FALLBACK.supplements, kit: { ...PREP_FALLBACK.kit, ...(PLAN?.prep?.kit || {}) } });
function packTicks(date) {
  try { const t = JSON.parse(localStorage.getItem(PACK_PREFIX + date)); return t && typeof t === "object" ? t : {}; } catch (e) { return {}; }
}
function savePackTicks(date, ticks) { localStorage.setItem(PACK_PREFIX + date, JSON.stringify(ticks)); }
function prunePackTicks() {
  const keep = iso(addDays(new Date(), -7));
  for (let i = localStorage.length - 1; i >= 0; i--) {
    const k = localStorage.key(i);
    if (k && k.startsWith(PACK_PREFIX) && k.slice(PACK_PREFIX.length) < keep) localStorage.removeItem(k);
  }
}
function moveTarget(it) {
  const e = EX[it.id]; if (!e) return "";
  const nx = suggest({ exId: it.id, lo: it.lo, hi: it.hi });
  const range = it.lo === it.hi ? `${it.lo}` : `${it.lo}–${it.hi}`;
  const reps = `${it.sets} × ${range}${e.type === "time" ? "s" : ""}`;
  if (e.type === "load") return `${reps} @ ${fmtLoad(e, nx.w)}`;
  return `${reps} · target ${nx.reps} ${unit(e)}`;
}
function kitFor(key) {
  const kit = prepPlan().kit;
  if (!key) return kit.rest || [];
  if (kit[key]) return kit[key];
  if (String(key).startsWith("gym") || /^(upper|lower|push|pull|legs|fb)/.test(String(key))) return kit.gym || kit.home || [];
  if (String(key).startsWith("home")) return kit.home || [];
  return kit.home || kit.rest || [];
}
function bicarbDaysThisWeek(date) {
  const mon = mondayOf(date), skip = iso(date);
  let n = 0;
  for (let i = 0; i < 7; i++) { const d = addDays(mon, i); if (iso(d) !== skip && dayType(d) === "legs") n++; }
  return n;
}
function tomorrowFoodItems(dp) {
  return (dp.slots || []).filter((s) => !s.m?.note).map((s) => {
    const packed = !!(s.m.pack || s.where);
    const bits = [s.time, s.label];
    if (s.where) bits.push(s.where);
    bits.push(packed ? "Pack" : "Prep");
    if (s.m.protein) bits.push(`${s.m.protein}g protein`);
    return { id: "food:" + s.id, name: s.name, detail: bits.join(" · "), packed };
  });
}
function tomorrowSupplements(dp, bicarbOk) {
  const train = dp.type === "train" || dp.type === "legs";
  return (prepPlan().supplements || []).filter((s) => {
    if (s.when === "always") return true;
    if (s.when === "train") return train;
    if (s.when === "legs") return bicarbOk;
    if (s.when === "nobicarb") return !bicarbOk;
    return false;
  });
}
function tomorrowChecklist(dp, key, bicarbOk) {
  const food = tomorrowFoodItems(dp).map((f) => ({ id: f.id, group: "food" }));
  const supps = tomorrowSupplements(dp, bicarbOk).map((s) => ({ id: "supp:" + s.id, group: "supp" }));
  const kit = kitFor(key).map((name, i) => ({ id: "kit:" + i, group: "kit", name }));
  return [...food, ...supps, ...kit];
}
function setTomorrowSession(v) {
  const d = iso(tomorrowDate());
  S.sessionOverride ||= {};
  if (v === "auto") { delete S.sessionOverride[d]; delete S.dayType[d]; }
  else {
    S.sessionOverride[d] = v;
    S.dayType[d] = v === "rest" ? "rest" : sessionDayType(v);
  }
  save(); render();
}
let tmrMore = !!NAV_BOOT.tmrMore;
function tomorrowSessionChips(date, key) {
  const sched = loadSchedule();
  const p = phaseIndex(date);
  const weekKeys = isDefaultShift(sched)
    ? [...new Set((p === 2 ? WEEK_PLAN.off : WEEK_PLAN.shift).filter((k) => k && SESSIONS[k]))]
    : sessionPickEntries().map(([k]) => k);
  const extra = Object.keys(SESSIONS).filter((k) => !weekKeys.includes(k));
  const showExtra = tmrMore || (key && extra.includes(key));
  const chips = [`<button class="chip ${!key ? "on" : ""}" data-act="tmrsess" data-v="rest">Rest day</button>`];
  for (const k of weekKeys) {
    const t = SESSIONS[k];
    chips.push(`<button class="chip ${k === key ? "on" : ""}" data-act="tmrsess" data-v="${k}">${esc(t.name)}</button>`);
  }
  if (showExtra) for (const k of extra) {
    const t = SESSIONS[k];
    chips.push(`<button class="chip ${k === key ? "on" : ""}" data-act="tmrsess" data-v="${k}">${esc(t.name)}</button>`);
  } else if (extra.length) chips.push(`<button class="chip" data-act="tmrmore">More sessions</button>`);
  if (S.sessionOverride?.[iso(date)]) chips.push(`<button class="chip" data-act="tmrsess" data-v="auto">Back to plan</button>`);
  return chips.join("");
}
// One word for the kind of day, the same on every screen.
const dayWord = (type, session) => type === "legs" ? "Legs / hard" : type === "train" ? "Training" : session ? "Light day" : "Rest day";
function tickRow(id, ticks, name, detail) {
  const on = !!ticks[id];
  return `<button class="tickrow ${on ? "on" : ""}" data-act="packt" data-v="${esc(id)}"><span class="box">${on ? "✓" : ""}</span><span class="nm">${esc(name)}${detail ? `<span class="small muted">${esc(detail)}</span>` : ""}</span><span class="q"></span></button>`;
}
function tomorrowPrepCard(simple = false) {
  const tmr = tomorrowDate(), key = plannedSession(tmr), t = key && SESSIONS[key];
  const date = iso(tmr), ticks = packTicks(date);
  let ready = false, total = 0, done = 0;
  try {
    if (PLAN) {
      const dp = dayPlan(tmr), bicarbOk = dp.type === "legs" && bicarbDaysThisWeek(tmr) < 3;
      const list = tomorrowChecklist(dp, key, bicarbOk);
      total = list.length; done = list.filter((x) => ticks[x.id]).length; ready = total > 0 && done === total;
    }
  } catch (e) {}
  const flex = loadSchedule().pattern === "flex";
  const sessPill = ready ? "Ready" : flex ? (t ? `Next Up · ${t.name}` : "Flexible") : (t ? t.name : "Rest day");
  const sessLine = flex
    ? `${fmtDate(date)} · Flexible: Next Up${t ? ` · ${esc(t.sub)}` : ""}. Pack for the next session whenever you train`
    : `${fmtDate(date)}${t ? ` · ${esc(t.sub)}` : " · rest day"}`;
  if (simple) {
    return `<div class="card ${ready ? "ready" : ""}"><div class="row between"><h3>Tomorrow</h3><span class="pill ${ready ? "solid" : ""}">${ready ? "Ready" : esc(sessPill)}</span></div>
      <p class="muted small">${sessLine}. Pack protein and daily supplements tonight.</p>
      <button class="btn ghost block" data-act="tab" data-v="tomorrow">${ready ? "Ready for tomorrow" : "Open Tomorrow"}</button></div>`;
  }
  return `<div class="card ${ready ? "ready" : ""}"><div class="row between"><h3>Pack for tomorrow</h3><span class="pill ${ready ? "solid" : ""}">${ready ? "Ready" : esc(sessPill)}</span></div>
    <p class="muted small">${sessLine}. Food, supplements and kit — tick them off tonight.${total ? ` ${done} of ${total} packed.` : ""}</p>
    ${packDuffelButton(ready ? "Ready for tomorrow" : "Open Tomorrow")}</div>`;
}
function packDuffelButton(label) {
  return `<button type="button" class="btn primary block pack-duffel-btn" data-act="tab" data-v="tomorrow">
    <svg class="pack-btn-handles" viewBox="0 0 200 30" aria-hidden="true" focusable="false">
      <path d="M46 30 C46 4 88 4 88 30"/>
      <path d="M112 30 C112 4 154 4 154 30"/>
    </svg>
    <span class="pack-btn-zip" aria-hidden="true"><i></i></span>
    <span class="pack-btn-label">${esc(label)}</span>
  </button>`;
}
function viewTomorrowSimple() {
  if (!PLAN) return `<h1>Tomorrow</h1><div class="card"><p class="muted">Loading the plan… open TOTEM once with signal.</p></div>`;
  prunePackTicks();
  const tmr = tomorrowDate(), date = iso(tmr), dp = dayPlan(tmr), key = plannedSession(tmr), t = key && SESSIONS[key];
  const T = PLAN.targets || {}, ticks = packTicks(date), xp = expressMeta(key);
  const used = bicarbDaysThisWeek(tmr), bicarbOk = dp.type === "legs" && used < 3;
  const core = coreSupplements();
  const extra = tomorrowSupplements(dp, bicarbOk).filter((s) => s.when !== "always");
  const flex = loadSchedule().pattern === "flex";
  let h = `<div class="row between"><h1>Tomorrow</h1><span class="pill">${esc(isDefaultShift() ? phaseLabel(dp.pi) : scheduleLabel())}</span></div>`;
  h += `<p class="muted small">${tmr.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" })} · Simple Mode${isDayRota() ? ` · ${esc(rotaCue(loadSchedule(), tmr))}` : ""}</p>`;
  h += `<div class="card express"><div class="row between"><h2>${flex ? (t ? `Flexible: Next Up · ${esc(t.name)}` : "Flexible") : (t ? esc(t.name) : "Rest day")}</h2><span class="pill solid">${t ? "Express option" : "Rest"}</span></div>
    <p class="muted">${t ? `${esc(xp.name)} · 15–20 min if energy is low. Full session is ${esc(t.mins)}.` : "Walk, stretch, drink water. Optional Express blood-pump."}</p>
    ${expressList(xp.items)}</div>`;
  h += `<div class="card"><div class="row between"><h3>Protein</h3><span class="pill solid">${T.proteinMin || 180}–${T.proteinMax || 200}g</span></div>
    ${barRow("Protein", dp.protein, T.proteinMin || 180, `${dp.protein}g planned · target ${T.proteinMin || 180}–${T.proteinMax || 200}g`)}</div>`;
  h += `<div class="card"><h3>Core daily supplements</h3>
    <div class="ticks">${core.map((s) => tickRow("supp:" + s.id, ticks, s.name, s.dose)).join("")}</div>
    ${extra.length ? `<p class="muted small">Training extras stay on the full pack list.</p>` : ""}</div>`;
  h += tomorrowTimingCard();
  h += `<button class="btn ghost block" data-act="simplemore" data-k="tomorrow">Show full pack list</button>`;
  return h;
}
function viewTomorrow() {
  if (!PLAN) return `<h1>Tomorrow</h1><div class="card"><p class="muted">Loading the plan… open TOTEM once with signal.</p></div>`;
  if (isSimple() && !simpleOpen.tomorrow) return viewTomorrowSimple();
  if (isSimple() && simpleOpen.tomorrow) {
    return viewTomorrowFull() + `<button class="btn ghost block" data-act="simplemore" data-k="tomorrow">Hide full pack list</button>`;
  }
  return viewTomorrowFull();
}
function viewTomorrowFull() {
  if (!PLAN) return `<h1>Tomorrow</h1><div class="card"><p class="muted">Loading the plan… open TOTEM once with signal.</p></div>`;
  prunePackTicks();
  const tmr = tomorrowDate(), date = iso(tmr), dp = dayPlan(tmr), key = plannedSession(tmr), t = key && SESSIONS[key];
  const T = PLAN.targets || {}, ticks = packTicks(date);
  const used = bicarbDaysThisWeek(tmr), bicarbOk = dp.type === "legs" && used < 3;
  const food = tomorrowFoodItems(dp), supps = tomorrowSupplements(dp, bicarbOk), kit = kitFor(key);
  const list = tomorrowChecklist(dp, key, bicarbOk);
  const done = list.filter((x) => ticks[x.id]).length, ready = list.length > 0 && done === list.length;
  const trainSlot = dp.slots.find((s) => s.id === "train");
  const flex = loadSchedule().pattern === "flex";
  let h = `<div class="row between"><h1>Tomorrow</h1><span class="pill">${esc(isDefaultShift() ? phaseLabel(dp.pi) : scheduleLabel())}</span></div>`;
  h += `<p class="muted">${tmr.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" })}${isDefaultShift() && dp.shift ? ` · Shift ${esc(dp.shift)}` : ""}${isDayRota() ? ` · ${esc(rotaCue(loadSchedule(), tmr))}` : ""}${flex ? " · Flexible: Next Up" : ""}</p>`;
  if (ready) h += `<div class="card ready"><div class="row between"><h2>Ready for tomorrow</h2><span class="pill solid">Packed</span></div><p class="muted small">Bag, food and supplements are ticked. Morning is just shoes and go.</p></div>`;
  h += `<div class="card"><div class="row between"><h2>${flex ? (t ? `Next Up · ${esc(t.name)}` : "Flexible") : (t ? esc(t.name) : "Rest day")}</h2><span class="pill ${dp.type === "rest" ? "" : "solid"}">${esc(dayWord(dp.type, key))}</span></div>
    <p class="muted">${t ? `${esc(t.sub)} · ${esc(t.mins)}` : "Walk, stretch, drink water. Pack tomorrow’s food tonight."}${trainSlot ? ` · Train ${esc(trainSlot.time)}` : ""}</p>`;
  if (t) h += `<div class="list small">${t.items.map((i) => `<div class="li"><span>${esc(EX[i.id]?.name || i.id)}${i.note ? ` <span class="muted">· ${esc(i.note)}</span>` : ""}</span><span class="muted">${esc(moveTarget(i))}</span></div>`).join("")}</div>`;
  h += `<p class="muted small">Switch tomorrow’s session and the food and supplement list updates with it.</p>
    <div class="chips">${tomorrowSessionChips(tmr, key)}</div></div>`;
  h += `<div class="card"><div class="row between"><h3>Food to pack tonight</h3><span class="muted small">${done} of ${list.length} packed</span></div>
    ${barRow("Protein", dp.protein, T.proteinMin || 180, `${dp.protein}g planned · target ${T.proteinMin || 180}–${T.proteinMax || 200}g`)}
    <p class="muted small">${esc(prepPlan().proteinNote || "180–200g protein, shakes included.")} ${dp.kcal.toLocaleString("en-GB")} kcal on tomorrow’s plan.</p>
    <div class="ticks">${food.map((f) => tickRow(f.id, ticks, f.name, f.detail)).join("")}</div></div>`;
  h += `<div class="card"><h3>Supplements</h3>`;
  if (bicarbOk) h += `<div class="flag warn">Bicarb day · weigh 9g, never guess. Take it with food and water.</div>`;
  else if (dp.type === "legs" && used >= 3) h += `<div class="flag warn">Already ${used} bicarb days this week · skip bicarb tomorrow.</div>`;
  h += `<div class="ticks">${supps.map((s) => tickRow("supp:" + s.id, ticks, s.name, [s.dose, s.timing, s.optional, s.note].filter(Boolean).join(" · "))).join("")}</div><p class="muted small">General guidance, not medical advice.</p></div>`;
  h += tomorrowTimingCard();
  if (kit.length) h += `<div class="card"><h3>Kit</h3><div class="ticks">${kit.map((name, i) => tickRow("kit:" + i, ticks, name, "")).join("")}</div></div>`;
  h += `<div class="card ${ready ? "ready" : ""}"><div class="row between"><h3>${ready ? "Ready for tomorrow" : "Pack checklist"}</h3><span class="pill ${ready ? "solid" : ""}">${done} / ${list.length}</span></div>
    <p class="muted small">${ready ? "Everything for tomorrow is packed." : "Tick each item as it goes in the bag. This list resets tomorrow night."}</p>
    ${done ? `<button class="chip" data-act="clearpack">Clear ticks</button>` : ""}</div>`;
  return h;
}

function nextMealCard() {
  if (!PLAN) return "";
  try {
    const now = new Date(), mins = now.getHours() * 60 + now.getMinutes(), early = now.getHours() < 4;
    // Before 04:00, finish yesterday's after-midnight slots first, then today's from the start.
    let s = early ? dayPlan(addDays(now, -1)).slots.find((x) => slotMins(x.time) >= mins + 1440 - 15 && !x.m.note) : null;
    if (!s) s = dayPlan(now).slots.find((x) => slotMins(x.time) >= (early ? 0 : mins - 15) && !x.m.note);
    if (!s) return "";
    return `<div class="card"><div class="row between"><h3>Next up · ${esc(s.time)}</h3><button class="chip" data-act="tab" data-v="eat">Eat</button></div><p><strong>${esc(s.name)}</strong></p><p class="muted small">${esc(s.label)}${s.where ? " · " + esc(s.where) : ""} · ${s.m.kcal} kcal · ${s.m.protein}g protein</p></div>`;
  } catch (e) { return ""; }
}

// ---------- overlays ----------
function renderOverlay() {
  const o = document.getElementById("overlay");
  document.documentElement.classList.toggle("noscroll", !!overlay && (overlay.startsWith("lib:") || overlay === "backup" || overlay === "restore" || overlay === "breath" || overlay === "schedule" || overlay === "adjust" || overlay === "past" || overlay === "meimport" || overlay === "meerror"));
  if (!overlay) { o.innerHTML = ""; return; }
  if (overlay === "breath") {
    if (isSimple() && (breathPick === "grit" || focusPick === "grit" || focusPick === "gritSlow")) { breathPick = "focus"; if (focusPick === "grit" || focusPick === "gritSlow") focusPick = "focus"; }
    const target = todayCallusTarget();
    o.innerHTML = breathOverlayHTML({
      simple: isSimple(), protocolId: breathPick, selectedId: focusPick,
      recommendedId: recommendedFocusNow(), focusLogged: !!target?.callus, canLogFocus: !!target,
    });
    paintBreathUI({ simple: isSimple(), protocolId: breathPick });
    bindFocusWheel();
    return;
  }
  if (overlay.startsWith("lib:")) {
    const e = EX[overlay.slice(4)], m = mOf(e), sec = LIB_SECTIONS.find((x) => x[0] === e.section)?.[1] ?? "";
    o.innerHTML = `<div class="backdrop" data-act="close"></div><div class="sheet" role="dialog" aria-label="${esc(e.name)} how-to"><div class="grab"></div><div class="sc">
      <div class="head"><div><span class="eyebrow">${esc(sec)} · ${esc(cap(e.area))}</span><h2>${esc(e.name)}</h2><p class="muted small">${esc(e.equipment)}</p></div>
        <button class="xbtn" data-act="close" aria-label="Close">✕</button></div>
      ${moveBlock(e, "sheet")}
      <div class="row" style="gap:6px">${chipsRow(e)}</div>
      <div class="feel"><div class="eyebrow">You should feel it in</div><p>${esc(e.feel)}</p></div>
      ${versionHTML(e)}
      <div><h3 style="margin-bottom:8px">Form tips</h3><ol class="cues">${e.cues.map((c) => `<li>${esc(c)}</li>`).join("")}</ol></div></div></div>`;
    paintAll(); paintFigures(); return;
  }
  if (overlay === "backup" && bkPending) { o.innerHTML = backupSheet(); return; }
  if (overlay === "restore" && bkRestore) { o.innerHTML = restoreSheet(); return; }
  if (overlay === "schedule") { o.innerHTML = scheduleSheetHTML({ esc, sessions: SESSIONS, schedule: schedDraft || loadSchedule(), confirmPending: schedConfirm }); return; }
  if (overlay === "adjust") { o.innerHTML = adjustSheetHTML({ esc, dateIso: adjustDate, past: false, error: adjustError, draft: dayDraft }); return; }
  if (overlay === "past") { o.innerHTML = `${pastDaySheetHTML({ esc, dateIso: adjustDate, error: adjustError, draft: dayDraft })}`; return; }
  if (overlay === "meimport" && meImportPending) { o.innerHTML = meImportSheet(); return; }
  if (overlay === "meerror") { o.innerHTML = meErrorSheet(); return; }
  if (overlay === "settings") {
    const st = S.settings;
    o.innerHTML = `<div class="overlay"><div class="wrap">
      <div class="row between"><h1>Settings</h1><button class="btn ghost" data-act="close">Done</button></div>
      ${myDetailsHTML()}
      ${scheduleDaySettingsHTML()}
      <div class="card"><h3>Shift rotation</h3><p class="muted small">Three-week cycle: earlies, lates, week off. Set which week this is and TOTEM works out the rest. Eat and Shop follow it. To swap just one week, use "This week is" on the Eat tab.</p>
        <select class="sel" data-act="phase">${PHASES.map((p, i) => `<option value="${i}" ${phaseIndex() === i ? "selected" : ""}>This week is: ${p}</option>`).join("")}</select></div>
      <div class="card"><div class="row between"><div><h3>Deload week</h3><p class="muted small">Swap training days for the knees-over-toes deload.</p></div><button class="toggle ${st.deload ? "on" : ""}" data-act="deload" aria-label="Deload week"></button></div></div>
      <div class="card"><h3>Look</h3><p class="muted small">Golden Era is the default. Night Watch and Standing Stone stay available.</p>
        <div class="scheme-picks">${SCHEMES.map(([k, n]) => `<button type="button" class="${loadScheme() === k ? "on" : ""}" data-act="scheme" data-v="${k}">${n}</button>`).join("")}</div>
        ${loadScheme() === "night" ? `<div class="row between"><h3>Light mode</h3><button class="toggle ${st.light ? "on" : ""}" data-act="light" aria-label="Light mode"></button></div>
        <h3>Accent</h3><div class="swatches">${ACCENTS.map(([n, c]) => `<button class="sw ${st.accent === c ? "on" : ""}" style="background:${c}" data-act="accent" data-v="${c}" aria-label="${n}" title="${n}"></button>`).join("")}</div>` : ""}</div>
      <div class="card"><div class="row between"><div><h3>Rest timer sound</h3><p class="muted small">A short beep when rest is over. Vibration is separate.</p></div><button class="toggle ${RP.mute ? "" : "on"}" data-act="rmute" aria-label="Rest timer sound"></button></div>
        <p class="muted small">Defaults: Compound 2:00 (heavy lifts 2:30–3:00) · Isolation 1:15 · Warm-up and stretch 0:30. Change a rest with −15s / +15s while it runs and TOTEM remembers it for that exercise.</p>
        ${Object.keys(RP.byEx).length ? `<div class="list small">${Object.entries(RP.byEx).map(([id, sec]) => `<div class="li"><span>${esc(EX[id]?.name ?? id)}</span><span class="row" style="gap:8px"><span>${sec ? mmss(sec) : "No timer"}</span><button class="chip" data-act="rreset" data-v="${id}">Reset</button></span></div>`).join("")}</div>` : ""}</div>
      ${backupCard()}
        <div class="row"><button class="btn primary" data-act="export">Export backup</button><button class="btn ghost" data-act="import">Import backup</button></div></div>
      <div class="card"><h3>Start again</h3><p class="muted small">Wipes sessions and weights on this phone and restarts the calibration week.</p><button class="btn ghost" style="color:var(--danger)" data-act="reset">Reset all data</button></div>
      <p class="muted small" style="text-align:center">TOTEM v0.3 · started ${fmtDate(S.startDate)}${PLAN?.updated ? ` · plan updated ${fmtDate(PLAN.updated)}` : ""}</p>
    </div></div>`;
  }
}
function toast(msg) { const t = document.createElement("div"); t.className = "toast"; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2200); }

const DOW_SHORT_ME = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DOW_ME = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
let meImportPending = null;
let meError = "";
function splitShift(s) {
  const [a, b] = String(s || "").split(/[–-]/);
  return [a || "", b || ""];
}
function shiftInputsHTML(phaseKey, title) {
  const shifts = getMe().rota?.phases?.[phaseKey]?.shifts || {};
  return `<p class="muted small">${title}</p><div class="me-shifts">${DOW_ME.map((d, i) => {
    const [start, end] = splitShift(shifts[d]);
    return `<div class="me-shift"><span>${DOW_SHORT_ME[i]}</span>
      <input type="time" data-act="meshift" data-p="${phaseKey}" data-d="${d}" data-k="start" value="${esc(start)}" aria-label="${title} ${DOW_SHORT_ME[i]} start">
      <input type="time" data-act="meshift" data-p="${phaseKey}" data-d="${d}" data-k="end" value="${esc(end)}" aria-label="${title} ${DOW_SHORT_ME[i]} end"></div>`;
  }).join("")}</div>`;
}
function myDetailsHTML() {
  const me = getMe();
  const sched = loadSchedule();
  return `<div class="card">
    <h3>My details</h3>
    <p class="muted small">Name, pet name, height, weight, rota times, gym and shops stay on this phone. They are not in the public plan. Export a private file, or import totem-me.json.</p>
    <div class="me-fields">
      <label>Name<input type="text" maxlength="40" data-act="mefield" data-k="name" value="${esc(me.name)}" placeholder="Optional"></label>
      <label>Pet name<input type="text" maxlength="40" data-act="mefield" data-k="petName" value="${esc(me.petName || "")}" placeholder="Optional"></label>
      <div class="me-row">
        <label>Height<input type="text" maxlength="20" data-act="mefield" data-k="height" value="${esc(me.height)}" placeholder="e.g. 180 cm"></label>
        <label>Weight (kg)<input type="number" inputmode="decimal" min="1" max="399" step="0.1" data-act="mefield" data-k="weightKg" value="${esc(me.weightKg)}" placeholder="kg"></label>
      </div>
      <label>Gym<input type="text" maxlength="80" data-act="mefield" data-k="gym" value="${esc(me.gym)}" placeholder="Your gym"></label>
      <label>Shops<input type="text" maxlength="80" data-act="mefield" data-k="shops" value="${esc(me.shops.default)}" placeholder="Your supermarket"></label>
    </div>
    <p class="muted small">Rota pattern: ${esc(scheduleLabel(sched))}. Change it with Change schedule above. Shift times below drive Today, Eat and Tomorrow.</p>
    ${shiftInputsHTML("earlies", "Earlies shift times")}
    ${shiftInputsHTML("lates", "Lates shift times")}
    <p class="muted small">Bed times for each week of the rota. Smart Timing uses these.</p>
    <div class="me-beds">
      ${["earlies", "lates", "off"].map((k) => `<label>${esc(me.rota.phases[k]?.label || k)} bed<input type="time" data-act="mebed" data-p="${k}" value="${esc(me.rota.phases[k]?.bed || "")}" aria-label="${esc(me.rota.phases[k]?.label || k)} bed time"></label>`).join("")}
    </div>
    <div class="row"><button class="btn primary" data-act="meexport">Export</button><button class="btn ghost" data-act="meimport">Import</button></div>
  </div>`;
}
function downloadMeFile() {
  const json = JSON.stringify(exportMe(), null, 2);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([json], { type: "application/json" }));
  a.download = "totem-me.json";
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  toast("Personal details downloaded");
}
function applyImportedMe(me) {
  setMe(me);
  const s = loadSchedule();
  saveSchedule({ ...s, pattern: me.rota?.pattern || s.pattern, shiftPreset: me.rota?.shiftPreset || s.shiftPreset });
  if (PLAN) applyMeToPlan(PLAN);
}
function meImportSheet() {
  const p = meImportPending;
  return `<div class="backdrop" data-act="mecancel"></div><div class="sheet" role="dialog" aria-label="Import personal details"><div class="grab"></div><div class="sc">
    <div class="head"><div><span class="eyebrow">My details</span><h2>Import personal details?</h2></div><button class="xbtn" data-act="mecancel" aria-label="Close">✕</button></div>
    <p class="muted small">${esc(p.name)} will replace the name, pet name, height, weight, rota times, gym and shops stored on this phone. Sessions, weights and ticks stay as they are.</p>
    <button class="btn primary block" data-act="meimportgo">Import this file</button>
    <button class="btn ghost block" data-act="mecancel">Cancel</button></div></div>`;
}
function meErrorSheet() {
  return `<div class="backdrop" data-act="mecancel"></div><div class="sheet" role="dialog" aria-label="Import failed"><div class="grab"></div><div class="sc">
    <div class="head"><div><span class="eyebrow">My details</span><h2>Couldn’t import</h2></div><button class="xbtn" data-act="mecancel" aria-label="Close">✕</button></div>
    <p class="muted small">${esc(meError || "That file isn't TOTEM personal details.")}</p>
    <button class="btn primary block" data-act="mecancel">OK</button></div></div>`;
}
function saveMeField(el) {
  const k = el.dataset.k, v = el.value;
  if (k === "shops") setMe({ shops: { ...getMe().shops, default: v } });
  else if (k === "weightKg") setMe({ weightKg: v });
  else setMe({ [k]: v });
  if (PLAN) applyMeToPlan(PLAN);
}
function saveMeShift(el) {
  const me = getMe();
  const phases = JSON.parse(JSON.stringify(me.rota.phases));
  const phase = el.dataset.p, day = el.dataset.d, which = el.dataset.k;
  const [start, end] = splitShift(phases[phase]?.shifts?.[day]);
  const nextStart = which === "start" ? el.value : start;
  const nextEnd = which === "end" ? el.value : end;
  if (!phases[phase]) return;
  phases[phase].shifts[day] = nextStart && nextEnd ? `${nextStart}–${nextEnd}` : (nextStart || nextEnd || "");
  setMe({ rota: { ...me.rota, phases } });
  if (PLAN) applyMeToPlan(PLAN);
}

// ---------- backup & restore (Google Drive via the Android share sheet) ----------
// Backup file format (totem-backup-YYYY-MM-DD.json):
// { app: "TOTEM", backupVersion: 1, exportedAt, counts: { sessions, sets, exercises },
//   data: <totem.v1 state>, rest: <totem.rest prefs or null>, keys: { "<any other totem.* key>": "<raw value>" } }
// Old exports ({ app, exportedAt, data } with no backupVersion, or the bare state) are read as backupVersion 0.
// Meta (last backup time, safety copy) lives in its own key, outside the backed-up data.
const BK_VERSION = 1;
const BK_KEY = "totem.backup";
const BK_SKIP = new Set([BK_KEY, PLAN_KEY, REST_RUN_KEY, NAV_KEY]);   // bookkeeping, synced plan copy, running rest timer, last tab
let BK = { lastAt: null, lastVia: "", safety: null, nudgeHidden: null };
try { const b = JSON.parse(localStorage.getItem(BK_KEY)); if (b && typeof b === "object") BK = { ...BK, ...b }; } catch (e) {}
const saveBK = () => { try { localStorage.setItem(BK_KEY, JSON.stringify(BK)); } catch (e) {} };
let bkPending = null, bkBack = null;   // prepared backup file waiting for the share tap: { file, name, json }
let bkRestore = null;   // parsed backup waiting for confirmation

const bkCounts = (d) => {
  const sets = (arr) => (Array.isArray(arr) ? arr : []).reduce((t, s) => t + (Array.isArray(s?.items) ? s.items.reduce((u, i) => u + (Array.isArray(i?.log) ? i.log.length : 0), 0) : 0), 0);
  return { sessions: Array.isArray(d.sessions) ? d.sessions.length : 0, sets: sets(d.sessions) + (d.active ? sets([d.active]) : 0),
    exercises: d.ex && typeof d.ex === "object" ? Object.values(d.ex).filter((v) => v && v.n > 0).length : 0 };
};
const bkIsExtra = (k) => !!k && k.startsWith("totem.") && !BK_SKIP.has(k) && k !== KEY && k !== REST_KEY;
const bkSnapshot = () => {
  const keys = {};
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (bkIsExtra(k)) keys[k] = localStorage.getItem(k); }
  let rest = null; try { rest = JSON.parse(localStorage.getItem(REST_KEY)); } catch (e) {}
  return { data: JSON.parse(JSON.stringify(S)), rest, keys };
};
function buildBackup(now = new Date()) {
  const snap = bkSnapshot();
  return { app: "TOTEM", backupVersion: BK_VERSION, exportedAt: now.toISOString(), counts: bkCounts(snap.data), ...snap };
}
// Returns { ok, error } or { ok, version, data, rest, keys, counts, exportedAt }; never throws.
function parseBackup(text) {
  let j;
  try { j = JSON.parse(text); } catch (e) { return { ok: false, error: "That file isn't valid JSON, so it isn't a TOTEM backup." }; }
  if (!j || typeof j !== "object" || Array.isArray(j)) return { ok: false, error: "That file isn't a TOTEM backup." };
  const wrapped = j.data && typeof j.data === "object";
  if (j.app && j.app !== "TOTEM") return { ok: false, error: "That file isn't a TOTEM backup." };
  const version = wrapped && Number.isInteger(j.backupVersion) ? j.backupVersion : 0;
  if (version > BK_VERSION) return { ok: false, error: "This backup was made by a newer TOTEM. Close and reopen TOTEM to update it, then try again." };
  const d = wrapped ? j.data : j;
  if (d.version !== 1 || !d.settings || typeof d.settings !== "object" || !Array.isArray(d.sessions)) return { ok: false, error: "That file isn't a TOTEM backup." };
  const rest = wrapped && j.rest && typeof j.rest === "object" ? j.rest : null;
  const keys = wrapped && j.keys && typeof j.keys === "object" ? j.keys : {};
  return { ok: true, version, data: d, rest, keys, counts: bkCounts(d), exportedAt: typeof j.exportedAt === "string" ? j.exportedAt : null };
}
function bkApply(snap) {
  const extra = [];
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (bkIsExtra(k)) extra.push(k); }
  for (const k of extra) if (!(snap.keys && k in snap.keys)) localStorage.removeItem(k);
  for (const [k, v] of Object.entries(snap.keys || {})) if (bkIsExtra(k) && typeof v === "string") localStorage.setItem(k, v);
  const d = JSON.parse(JSON.stringify(snap.data));
  d.settings.weekOverride ||= {}; d.dayType ||= {}; d.shopTicks ||= {}; d.sessionOverride ||= {}; d.ex ||= {}; d.sessions ||= [];
  d.callus ||= { reps: [] }; if (!Array.isArray(d.callus.reps)) d.callus.reps = [];
  S = d; save();
  if (snap.rest && typeof snap.rest === "object") {
    RP = { mute: !!snap.rest.mute, asked: !!snap.rest.asked, byEx: snap.rest.byEx && typeof snap.rest.byEx === "object" ? snap.rest.byEx : {} };
    saveRestPrefs();
  }
}
const bkWhen = (s) => { const d = new Date(s); return isNaN(d) ? "" : `${d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}, ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const bkDaysSince = () => {
  const from = BK.lastAt && !isNaN(new Date(BK.lastAt)) ? iso(new Date(BK.lastAt)) : (S.startDate || iso(new Date()));
  return Math.max(0, daysBetween(from, iso(new Date())));
};
const lastBackupText = () => (BK.lastAt ? `Last backup: ${fmtDate(iso(new Date(BK.lastAt)))}` : "Last backup: never");

// Step 1: build the file and show it. Step 2 (the share tap) opens the share sheet, so that tap counts as a user gesture.
function prepareBackup() {
  bkBack = overlay === "settings" ? "settings" : null;
  const now = new Date(), name = `totem-backup-${iso(now)}.json`, json = JSON.stringify(buildBackup(now), null, 2);
  let file = null, canShareFiles = false;
  try { file = new File([json], name, { type: "application/json" }); canShareFiles = !!(navigator.share && navigator.canShare && navigator.canShare({ files: [file] })); } catch (e) {}
  bkPending = { file, name, json, canShareFiles };
  overlay = "backup"; renderOverlay();
}
function bkDownload(p) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([p.json], { type: "application/json" })); a.download = p.name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
function bkDone(via) {
  BK.lastAt = new Date().toISOString(); BK.lastVia = via; BK.nudgeHidden = null; saveBK();
  bkPending = null; overlay = "settings"; render();
  toast(via === "share" ? "Backup shared" : "Backup file downloaded");
}
async function shareBackup() {
  const p = bkPending; if (!p) return;
  if (p.canShareFiles) {
    try { await navigator.share({ files: [p.file], title: "TOTEM backup" }); bkDone("share"); return; }
    catch (e) {
      if (e && e.name === "AbortError") { toast("Share cancelled. Backup not counted."); return; }
      toast("Sharing didn't work, so the file was downloaded instead");
    }
  }
  bkDownload(p); bkDone("download");
}
function downloadBackupOnly() { const p = bkPending; if (!p) return; bkDownload(p); bkDone("download"); }

document.getElementById("importFile").addEventListener("change", async (ev) => {
  const f = ev.target.files[0]; ev.target.value = "";
  if (!f) return;
  let text = "";
  try { text = await f.text(); } catch (e) {}
  const r = parseBackup(text);
  if (!r.ok) { alert(r.error); return; }
  bkRestore = { name: f.name, ...r };
  bkBack = overlay === "settings" ? "settings" : null;
  overlay = "restore"; renderOverlay();
});
document.getElementById("importMeFile").addEventListener("change", async (ev) => {
  const f = ev.target.files[0]; ev.target.value = "";
  if (!f) return;
  let text = "";
  try { text = await f.text(); } catch (e) {}
  let raw = null;
  try { raw = JSON.parse(text); } catch (e) {
    meError = "That file isn't valid JSON, so it isn't TOTEM personal details.";
    overlay = "meerror"; renderOverlay(); return;
  }
  const r = meFromImport(raw);
  if (!r.ok) { meError = r.error; overlay = "meerror"; renderOverlay(); return; }
  meImportPending = { name: f.name, me: r.me };
  overlay = "meimport"; renderOverlay();
});
function doRestore() {
  if (!bkRestore) return;
  const before = { at: new Date().toISOString(), counts: bkCounts(S), ...bkSnapshot() };
  const prevSafety = BK.safety;
  BK.safety = before;
  try { localStorage.setItem(BK_KEY, JSON.stringify(BK)); } catch (e) { BK.safety = prevSafety; alert("Couldn't save the safety copy (storage full?), so nothing was restored."); return; }
  try { bkApply(bkRestore); } catch (e) { bkApply(before); alert("Restore failed. Your data was left as it was."); bkRestore = null; render(); return; }
  const c = bkRestore.counts; bkRestore = null; stopRest();
  overlay = null; setTab("today");
  toast(`Restored ${c.sessions} sessions · ${c.sets} sets`);
}
function undoRestore() {
  if (!BK.safety) return;
  const redo = !!BK.safety.redo;
  if (!confirm(redo ? "Redo the restore?" : "Undo the last restore and go back to the data from just before it?")) return;
  const target = BK.safety;
  BK.safety = { at: new Date().toISOString(), counts: bkCounts(S), ...bkSnapshot(), redo: !redo };
  try { bkApply(target); } catch (e) { alert("Couldn't undo the restore."); return; }
  saveBK(); stopRest(); render();
  toast(redo ? "Restore redone" : "Restore undone");
}

function backupSheet() {
  const p = bkPending, c = bkCounts(S);
  return `<div class="backdrop" data-act="bkcancel"></div><div class="sheet bksheet" role="dialog" aria-label="Back up TOTEM"><div class="grab"></div><div class="sc">
    <div class="head"><div><span class="eyebrow">Backup</span><h2>Back up to Google Drive</h2></div><button class="xbtn" data-act="bkcancel" aria-label="Close">✕</button></div>
    <div class="bkfile"><span class="bkico" aria-hidden="true">📄</span><div><strong>${esc(p.name)}</strong><p class="muted small">${c.sessions} sessions · ${c.sets} sets · settings, weights and rest prefs</p></div></div>
    ${p.canShareFiles
      ? `<ol class="cues bksteps"><li>Tap <strong>Share backup file</strong>.</li><li>Pick <strong>Drive</strong> in the share sheet (or Files, Gmail…).</li><li>Choose a folder and tap <strong>Save</strong>.</li></ol>
         <button class="btn primary block" data-act="bkshare">Share backup file</button>
         <button class="btn ghost block" data-act="bkdownload">Download file instead</button>`
      : `<p class="muted small">This browser can't share files, so the backup downloads instead. Then upload it to Google Drive.</p>
         <button class="btn primary block" data-act="bkdownload">Download backup file</button>`}
    <button class="btn ghost block" data-act="bkcancel">Cancel</button></div></div>`;
}
function restoreSheet() {
  const r = bkRestore, cur = bkCounts(S);
  const when = r.exportedAt ? bkWhen(r.exportedAt) : "date unknown";
  return `<div class="backdrop" data-act="bkcancel"></div><div class="sheet bksheet" role="dialog" aria-label="Restore from backup"><div class="grab"></div><div class="sc">
    <div class="head"><div><span class="eyebrow">Restore</span><h2>Restore from backup?</h2></div><button class="xbtn" data-act="bkcancel" aria-label="Close">✕</button></div>
    <div class="list small">
      <div class="li"><span class="muted">File</span><span>${esc(r.name)}</span></div>
      <div class="li"><span class="muted">Made</span><span>${esc(when)}</span></div>
      <div class="li"><span class="muted">Sessions</span><span>${r.counts.sessions}</span></div>
      <div class="li"><span class="muted">Sets logged</span><span>${r.counts.sets}</span></div>
      <div class="li"><span class="muted">Exercises with weights</span><span>${r.counts.exercises}</span></div>
      <div class="li"><span class="muted">Format</span><span>${r.version === 0 ? "older export" : "v" + r.version}</span></div>
    </div>
    <p class="muted small">This replaces everything on this phone (now: ${cur.sessions} sessions · ${cur.sets} sets). A safety copy of what's here now is kept first, so you can undo it in Settings.</p>
    <button class="btn primary block" data-act="bkrestorego">Restore this backup</button>
    <button class="btn ghost block" data-act="bkcancel">Cancel</button></div></div>`;
}
function backupCard() {
  const safe = BK.safety;
  return `<div class="card"><div class="row between"><h3>Backup</h3><span class="pill ${BK.lastAt && bkDaysSince() < 7 ? "solid" : ""}">${esc(lastBackupText())}</span></div>
    <p class="muted small">Everything lives on this phone only. Back up to Google Drive once a week: TOTEM makes one file and you pick Drive in the share sheet. To get it back (new phone or after a reset), tap Restore and pick the file from Drive.</p>
    <button class="btn primary block" data-act="backup">Back up to Google Drive</button>
    <button class="btn ghost block" data-act="import">Restore from backup</button>
    ${safe ? `<div class="row between small" style="border-top:1px solid var(--line);padding-top:10px"><span class="muted">Safety copy from ${esc(bkWhen(safe.at))} · ${safe.counts?.sessions ?? "?"} sessions</span><button class="chip" data-act="bkundo">${safe.redo ? "Redo restore" : "Undo last restore"}</button></div>` : ""}</div>`;
}
function backupNudge() {
  const days = bkDaysSince();
  if (days < 7 || BK.nudgeHidden === iso(new Date()) || S.active) return "";
  const msg = BK.lastAt ? `Your last backup was ${days} days ago.` : S.sessions.length ? `Your ${S.sessions.length} logged sessions haven't been backed up.` : "Your logs only live on this phone.";
  return `<div class="card bknudge"><div class="row between"><h3>Back up your logs</h3><span class="pill warn">Weekly backup</span></div>
    <p class="muted small">${esc(msg)} Save a copy to Google Drive so nothing is lost if the phone is.</p>
    <div class="row"><button class="btn primary" style="flex:1" data-act="backup">Back up to Google Drive</button><button class="btn ghost" data-act="bklater">Later</button></div>
    <p class="muted small">${esc(lastBackupText())}</p></div>`;
}

// ---------- events ----------
document.addEventListener("click", (ev) => {
  if (dragged && ev.target.closest?.(".tt")) { dragged = false; return; }   // a drag that ends on a muscle is not a tap
  const b = ev.target.closest("[data-act]"); if (!b || b.tagName === "SELECT") return;
  const a = b.dataset.act, v = b.dataset.v;
  if (a === "tab") { setTab(v); }
  else if (a === "mode") { intensityOpen = ""; intensityEx = ""; stopRestPauseTimer(); setMode(v); scrollTo(0, 0); }
  else if (a === "simplemore") { simpleOpen[b.dataset.k] = !simpleOpen[b.dataset.k]; render(); }
  else if (a === "timingmore") { simpleOpen.timing = !simpleOpen.timing; render(); }
  else if (a === "tpreset") setTiming({ workout: v });
  else if (a === "twhy") { timingWhy = timingWhy === v ? "" : v; render(); }
  else if (a === "ttick") { const d = timingTickDate(); const t = timingTicks(d); if (t[v]) delete t[v]; else t[v] = 1; saveTimingTicks(d, t); pruneTimingTicks(); render(); }
  else if (a === "simplecues") { simpleOpen.cues = !simpleOpen.cues; render(); }
  else if (a === "startexpress") {
    if (S.active && !confirm("You have a session in progress. Replace it?")) return;
    startSession(v || null, true); scrollTo(0, 0);
  }
  else if (a === "start") {
    if (S.active && !confirm("You have a session in progress. Replace it?")) return;
    startSession(v); scrollTo(0, 0);
  }
  else if (a === "step") { const i = document.getElementById(b.dataset.f); i.value = String(Math.max(0, Math.round((Number(i.value) + Number(b.dataset.d)) * 100) / 100)); if (b.dataset.f === "inR") syncHoldTarget(Number(i.value)); }
  else if (a === "fb") logSet(v);
  else if (a === "undo") undoSet();
  else if (a === "next") { S.active.idx++; intensityOpen = ""; intensityEx = ""; stopRestPauseTimer(); stopHoldFlow(); save(); render(); scrollTo(0, 0); }
  else if (a === "prev") { S.active.idx--; intensityOpen = ""; intensityEx = ""; stopRestPauseTimer(); stopHoldFlow(); save(); render(); scrollTo(0, 0); }
  else if (a === "hstart") {
    const it = cur(), e = EX[it.exId];
    const reps = holdTargetSeconds();
    if (it.next) it.next.reps = reps;
    startHold({ exId: it.exId, target: reps, perSide: isPerSideHold(it, e), setNo: it.log.length + 1, autoFlow: holdPrefs().auto });
    paintHoldUI();
  }
  else if (a === "hpause") { pauseHold(); paintHoldUI(); }
  else if (a === "hresume") { resumeHold(); paintHoldUI(); }
  else if (a === "hreset") { resetHold(); paintHoldUI(); }
  else if (a === "hauto") { toggleHoldAuto(); render(); }
  else if (a === "hmute") { toggleHoldMute(); render(); }
  else if (a === "hskipprep") { skipPrep(); }
  else if (a === "hload") { const id = cur()?.exId; if (id) { loadOn[id] = !showingLoad(EX[id], cur().next); if (!loadOn[id] && cur().next) cur().next.w = 0; render(); } }
  else if (a === "finish") { stopHoldFlow(); finishSession(); }
  else if (a === "abandon") abandonSession();
  else if (a === "radj") adjustRest(Number(v));
  else if (a === "rpause") togglePause();
  else if (a === "rskip" || a === "rdone") { if (autoChain && holdPrefs().auto) continueAfterRest(); else stopRest(); }
  else if (a === "rjump") jumpToRest();
  else if (a === "breath") openBreath(v, { fromRest: b.dataset.from === "rest", auto: b.dataset.from === "rest" });
  else if (a === "focusopen") openFocusSheet();
  else if (a === "focuspick") { setFocusPick(v); paintFocusPicker(); scrollFocusWheelTo(v); }
  else if (a === "focusagain") { stopBreathTimer(); stopBreathSession(); syncWake(); renderOverlay(); }
  else if (a === "breathpick") { stopBreathTimer(); stopBreathSession(); setFocusPick(v); breathFromRest = false; renderOverlay(); }
  else if (a === "breathcadence") { saveBreathPrefs({ gritCadence: v }); stopBreathTimer(); stopBreathSession(); setFocusPick(v === "slow" ? "gritSlow" : "grit"); renderOverlay(); }
  else if (a === "breathstart") {
    const startId = focusPick === FOCUS_LOG_ID ? breathPick : (focusPick || breathPick);
    if (!breathActive() || breathEnded()) beginBreath(startId);
    else if (!breathRunning()) { pauseBreathSession(); startBreathTimer(); syncWake(); breathSig = ""; renderOverlay(); }
  }
  else if (a === "breathpause") {
    if (!breathActive()) return;
    pauseBreathSession(); if (breathRunning()) startBreathTimer(); else stopBreathTimer(); syncWake(); renderOverlay();
  }
  else if (a === "breathreset") { stopBreathTimer(); stopBreathSession(); syncWake(); renderOverlay(); }
  else if (a === "breathmute") { saveBreathPrefs({ mute: !breathPrefs().mute }); renderOverlay(); }
  else if (a === "breathclose") closeBreath();
  else if (a === "callus") toggleCallus();
  else if (a === "rask") answerAsk(v === "yes");
  else if (a === "rmute") { RP.mute = !RP.mute; saveRestPrefs(); renderOverlay(); }
  else if (a === "rreset") { delete RP.byEx[v]; saveRestPrefs(); render(); }
  else if (a === "settings") { schedFromSettings = false; overlay = "settings"; renderOverlay(); }
  else if (a === "xmuscle") { Object.assign(X, { muscle: v, area: "", ex: "", secf: "", help: false, angle: MUS[v].view === "back" ? 180 : 0 }); render(); turnFigure("train", MUS[v].view, () => document.getElementById("trainFig")); }
  else if (a === "xarea") {
    Object.assign(X, { area: v, muscle: "", ex: "", secf: "", help: false, angle: 0 }); render();
    const views = MUSCLES.filter((m) => m.area === v).map((m) => m.view);
    turnFigure("train", views.filter((x) => x === "back").length * 2 >= views.length ? "back" : "front", () => document.getElementById("trainFig"));
  }
  else if (a === "xclear") { Object.assign(X, { muscle: "", area: "", ex: "", secf: "", help: false, angle: 0 }); render(); }
  else if (a === "xclearex") { X.ex = ""; render(); }
  else if (a === "xex") { if (X.ex === v) { overlay = "lib:" + v; renderOverlay(); } else { X.ex = v; render(); scrollTo({ top: 0, behavior: "smooth" }); } }
  else if (a === "xsheet") { overlay = "lib:" + X.ex; renderOverlay(); }
  else if (a === "xsecf") { X.secf = X.secf === v ? "" : v; render(); }
  else if (a === "xhelp") { X.help = !X.help; render(); }
  else if (a === "totop") scrollTo({ top: 0, behavior: "smooth" });
  else if (a === "xspin") spinTo(Number(b.dataset.turn));
  else if (a === "xstep") spinTo(Math.round(X.angle / 90) * 90 + Number(b.dataset.d));
  else if (a === "libfilter") { libFilter[b.dataset.k] = libFilter[b.dataset.k] === v ? "" : v; render(); }
  else if (a === "lib") { overlay = "lib:" + v; renderOverlay(); }
  else if (a === "close") { closeScheduleOverlay(); render(); }
  else if (a === "deload") { S.settings.deload = !S.settings.deload; save(); render(); }
  else if (a === "light") { S.settings.light = !S.settings.light; save(); render(); }
  else if (a === "accent") { S.settings.accent = v; save(); render(); }
  else if (a === "scheme") { try { localStorage.setItem(SCHEME_KEY, v); } catch (e) {} applyScheme(); render(); }
  else if (a === "docklog") {
    const spot = document.querySelector('#setcard [data-act="fb"][data-v="spot"]');
    if (spot) spot.click();
    else document.getElementById("setcard")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  else if (a === "week") { viewWeek = Number(v); eatDay = viewWeek ? 0 : null; saveNav(); render(); }
  else if (a === "eatday") { eatDay = Number(v); saveNav(); render(); }
  else if (a === "eatview") { eatView = v === "clean" ? "clean" : "plan"; cleanOpen = ""; saveNav(); render(); scrollTo(0, 0); }
  else if (a === "cfopen") { cleanOpen = cleanOpen === v ? "" : v; render(); }
  else if (a === "sciwhy") { scienceOpen = !scienceOpen; render(); }
  else if (a === "progressview") {
    if (v === "posture") openPosture();
    else { progressView = "progress"; postureOpen = ""; saveNav(); render(); scrollTo(0, 0); }
  }
  else if (a === "schedopen") { schedFromSettings = overlay === "settings"; schedDraft = cloneSchedule(); schedConfirm = false; overlay = "schedule"; render(); }
  else if (a === "adjustopen") { schedFromSettings = overlay === "settings"; adjustDate = v || iso(new Date()); adjustPast = false; adjustError = ""; dayDraft = dayDraftFrom(adjustDate); overlay = "adjust"; render(); }
  else if (a === "pastopen") { schedFromSettings = overlay === "settings"; const y = addDays(new Date(), -1); adjustDate = iso(y); adjustPast = true; adjustError = ""; dayDraft = dayDraftFrom(adjustDate); overlay = "past"; render(); }
  else if (a === "inttoggle") { finishersOpen = !finishersOpen; render(); }
  else if (a === "homeswap") swapTo(v);
  else if (a === "swaptoggle") { swapOpen = !swapOpen; render(); }
  else if (a === "breathsafe") { breathSafeOpen = !breathSafeOpen; render(); }
  else if (a === "daymode") { ensureDayDraft(); dayDraft.mode = v; adjustError = ""; render(); }
  else if (a === "daypill") {
    if (!trainTimeAllowed(adjustDate, v)) { adjustError = "Pick a time from now onward"; render(); return; }
    ensureDayDraft(); dayDraft.trainTime = v; adjustError = ""; render();
  }
  else if (a === "daytimeclear") { ensureDayDraft(); dayDraft.trainTime = null; adjustError = ""; render(); }
  else if (a === "dayout") { ensureDayDraft(); dayDraft.outcome = v; dayDraft.mode = v === "trained" ? (dayDraft.mode || "normal") : v; adjustError = ""; render(); }
  else if (a === "dayapply") { applyDayDraft(); }
  else if (a === "pastsave") { applyPastDraft(); }
  else if (a === "schedpat") { schedDraft = draftPattern(v, schedDraft || loadSchedule()); schedConfirm = false; render(); }
  else if (a === "schedshift") { schedDraft = draftShiftPreset(v, schedDraft || loadSchedule()); schedConfirm = false; render(); }
  else if (a === "schedsplit") { schedDraft = draftSplit(v, schedDraft || loadSchedule()); schedConfirm = false; render(); }
  else if (a === "schedday") { schedDraft = draftTrainDay(v, schedDraft || loadSchedule()); schedConfirm = false; render(); }
  else if (a === "schedfour") { schedDraft = draftRotaToday(v, schedDraft || loadSchedule()); schedConfirm = false; render(); }
  else if (a === "schedwork") { schedDraft = draftWorkPhase(v, schedDraft || loadSchedule()); schedConfirm = false; render(); }
  else if (a === "schedpick") {
    if (overlay === "schedule") { schedDraft = draftQueueToKey(v, schedDraft || loadSchedule()); schedConfirm = false; render(); }
    else { setQueueToKey(v); afterScheduleChange(); }
  }
  else if (a === "schedadvance") {
    if (overlay === "schedule") { schedDraft = draftAdvanceQueue(schedDraft || loadSchedule()); schedConfirm = false; render(); toast("Queue staged. Save schedule to apply."); }
    else { advanceQueue(); afterScheduleChange(); toast("Queue advanced. Next session is up."); }
  }
  else if (a === "schedsave") { saveScheduleDraft(); }
  else if (a === "intform") { const p = loadIntensity(); setFormOk(!p.formOk); if (!loadIntensity().unlocked) { intensityOpen = ""; intensityEx = ""; stopRestPauseTimer(); } render(); }
  else if (a === "intunlock") {
    const p = loadIntensity();
    if (!p.unlocked && !p.formOk) { toast("Confirm baseline form and control first"); return; }
    setUnlocked(!p.unlocked); intensityOpen = ""; intensityEx = ""; stopRestPauseTimer(); render();
  }
  else if (a === "intopen") {
    const ex = b.dataset.ex || (S.active ? cur()?.exId : "") || "";
    if (intensityOpen === v && intensityEx === ex) { intensityOpen = ""; intensityEx = ""; stopRestPauseTimer(); }
    else { intensityOpen = v; intensityEx = ex; if (v !== "restpause") stopRestPauseTimer(); }
    render();
  }
  else if (a === "inttick") { toggleIntensityTick(v, b.dataset.m); render(); }
  else if (a === "inttimer") { startRestPauseTimer(); }
  else if (a === "posturearea") { toggleArea(v); render(); }
  else if (a === "posturestature") { setStature(v); render(); }
  else if (a === "posturetick") { toggleTick(v); render(); }
  else if (a === "postureopen") { postureOpen = postureOpen === v ? "" : v; render(); }
  else if (a === "swapweek") { const d = weekStart(), auto = phaseAuto(d), k = iso(d); if (Number(v) === auto) delete S.settings.weekOverride[k]; else S.settings.weekOverride[k] = Number(v); save(); render(); }
  else if (a === "daytype") { const d = iso(selectedDay()); if (v === "auto") delete S.dayType[d]; else S.dayType[d] = v; save(); render(); }
  else if (a === "tick") { const k = iso(weekStart()); const t = (S.shopTicks[k] ||= {}); if (t[v]) delete t[v]; else t[v] = 1; pruneTicks(); save(); render(); }
  else if (a === "clearticks") { delete S.shopTicks[iso(weekStart())]; save(); render(); }
  else if (a === "tmrsess") setTomorrowSession(v);
  else if (a === "tmrmore") { tmrMore = true; saveNav(); render(); }
  else if (a === "packt") { const d = iso(tomorrowDate()); const t = packTicks(d); if (t[v]) delete t[v]; else t[v] = 1; savePackTicks(d, t); prunePackTicks(); render(); }
  else if (a === "clearpack") { localStorage.removeItem(PACK_PREFIX + iso(tomorrowDate())); render(); }
  else if (a === "import") document.getElementById("importFile").click();
  else if (a === "meexport") downloadMeFile();
  else if (a === "meimport") document.getElementById("importMeFile").click();
  else if (a === "meimportgo") {
    if (meImportPending?.me) { applyImportedMe(meImportPending.me); toast("Personal details imported"); }
    meImportPending = null; overlay = "settings"; render();
  }
  else if (a === "mecancel") { meImportPending = null; meError = ""; overlay = "settings"; render(); }
  else if (a === "backup") prepareBackup();
  else if (a === "bkshare") shareBackup();
  else if (a === "bkdownload") downloadBackupOnly();
  else if (a === "bkrestorego") doRestore();
  else if (a === "bkundo") undoRestore();
  else if (a === "bklater") { BK.nudgeHidden = iso(new Date()); saveBK(); render(); }
  else if (a === "bkcancel") { const back = overlay === "restore" || overlay === "backup" ? bkBack : null; bkPending = null; bkRestore = null; overlay = back; render(); }
  else if (a === "reset") { if (confirm("Wipe all TOTEM data on this phone?")) { S = fresh(); S.sessionOverride = {}; S.callus = { reps: [] }; save(); try { localStorage.removeItem(SCHEDULE_KEY); } catch (e) {} stopHoldFlow(); overlay = null; setTab("today"); } }
});
document.addEventListener("change", (ev) => {
  const t = ev.target;
  if (t.dataset.act === "swap") swapTo(t.value);
  if (t.dataset.act === "phase") { S.settings.anchor = { week: iso(mondayOf(new Date())), phase: Number(t.value) }; delete S.settings.weekOverride[iso(mondayOf(new Date()))]; save(); render(); }
  if (t.dataset.act === "mefield") { saveMeField(t); render(); }
  if (t.dataset.act === "meshift") { saveMeShift(t); render(); }
  if (t.dataset.act === "twork" && t.value) setTiming({ workout: t.value });
  if (t.dataset.act === "tbed" && t.value) {
    if (t.dataset.week) { setBed(t.dataset.week, t.value); if (PLAN) applyMeToPlan(PLAN); render(); }
    else setTiming({ bedtime: t.value });
  }
  if (t.dataset.act === "mebed" && t.value) { setBed(t.dataset.p, t.value); if (PLAN) applyMeToPlan(PLAN); render(); }
  if (t.dataset.act === "schedon" && t.value) { schedDraft = draftDaysOn(t.value, schedDraft || loadSchedule()); schedConfirm = false; render(); }
  if (t.dataset.act === "schedoff" && t.value) { schedDraft = draftDaysOff(t.value, schedDraft || loadSchedule()); schedConfirm = false; render(); }
  if (t.dataset.act === "schedstart" && t.value) { schedDraft = draftCycleStart(t.value, schedDraft || loadSchedule()); schedConfirm = false; render(); }
  if (t.dataset.act === "daytime") {
    ensureDayDraft();
    if (!t.value) { dayDraft.trainTime = null; adjustError = ""; render(); return; }
    if (overlay !== "past" && !trainTimeAllowed(adjustDate, t.value)) { adjustError = "Pick a time from now onward"; render(); return; }
    dayDraft.trainTime = t.value; adjustError = ""; render();
  }
  if (t.dataset.act === "daynote") { ensureDayDraft(); dayDraft.note = t.value; }
  if (t.dataset.act === "pastdate" && t.value) {
    const today = iso(new Date());
    adjustDate = t.value > today ? today : t.value;
    adjustPast = adjustDate < today;
    overlay = adjustPast ? "past" : "adjust";
    dayDraft = dayDraftFrom(adjustDate);
    adjustError = "";
    render();
  }
});
document.addEventListener("input", (ev) => {
  if (ev.target && ev.target.id === "callusNote") setCallusNote(ev.target.value);
  if (ev.target && ev.target.dataset.act === "daynote") { ensureDayDraft(); dayDraft.note = ev.target.value; }
});

// ---------- offline ----------
const setOnline = () => (document.getElementById("offline").hidden = navigator.onLine);
addEventListener("online", setOnline); addEventListener("offline", setOnline); setOnline();
if ("serviceWorker" in navigator) {
  // When a new app version takes over, reload once so the new code runs (never mid-session).
  // Tab, sub-view and scroll are saved first so pull-to-refresh / the update reload stay on the same screen.
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (hadController && !reloaded && !S.active) {
      reloaded = true;
      saveNav();
      location.reload();
    }
  });
  const bootSW = () => navigator.serviceWorker.register("./sw.js").then((reg) => {
    const check = () => reg.update().catch(() => {});
    check();
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") check(); });
  }).catch(() => {});
  if (document.readyState === "complete") bootSW();
  else addEventListener("load", bootSW);
}
addEventListener("online", syncPlan);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") syncPlan(); });

// The dock and the tabs are one block. Everything that has to clear it (page, toast, pill) uses its real height.
new ResizeObserver(([e]) => document.documentElement.style.setProperty("--base-h", `${Math.round(e.target.getBoundingClientRect().height)}px`)).observe(document.getElementById("base"));
if (RT) { restSig = ""; restT = setInterval(tickRest, 250); if (!RT.ended && !RT.paused && Date.now() < RT.end) { syncWake(); scheduleNotify(); } }
syncTabUrl();
saveNav();
render();
renderRestUI();
tickRest();
syncPlan();
window.__totem = { get state() { return S; }, get plan() { return PLAN; }, EX, dayPlan, weekShop, buildBackup, parseBackup, get backupMeta() { return BK; }, packTicks, plannedSession, get mode() { return MODE; }, expressMeta, kcalVerdict, workoutHM, bedtimeHM, timingSchedule, nextTimingItem, get timing() { return TIMING; }, get tab() { return tab; }, get eatView() { return eatView; }, get trainView() { return "workout"; }, get progressView() { return progressView; }, loadPosture, loadIntensity, loadSchedule, callusTotal, rotaKept, get breath() { return breathActive(); }, getMe, setMe };
