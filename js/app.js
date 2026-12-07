import { LIBRARY } from "./library.js";
import { META, EXTRAS, SESSIONS, WEEK_PLAN, PHASES, ACCENTS, QUOTES } from "./plan.js";

// ---------- exercise catalogue ----------
const EX = {};
for (const e of LIBRARY) EX[e.id] = { ...e, ...META[e.id] };
for (const e of EXTRAS) EX[e.id] = { ...e, gif: null };

// ---------- dates ----------
const pad = (n) => String(n).padStart(2, "0");
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseISO = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const mondayOf = (d) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
const DAY = 86400000;
const daysBetween = (a, b) => Math.round((parseISO(b) - parseISO(a)) / DAY);
const fmtDate = (s) => parseISO(s).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

// ---------- state ----------
const KEY = "totem.v1";
function fresh() {
  return {
    version: 1,
    startDate: iso(new Date()),
    settings: { accent: "#00E8C4", light: false, deload: false, anchor: { week: iso(mondayOf(new Date())), phase: 0 } },
    ex: {}, sessions: [], active: null, lastSummary: null,
  };
}
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.version === 1) return s; } catch (e) {}
  return null;
}
let S = load() || fresh();
const save = () => localStorage.setItem(KEY, JSON.stringify(S));
save();

let tab = new URLSearchParams(location.search).get("tab") || "today";
let overlay = null; // "settings" | "rest" | "library:<id>"

// ---------- schedule ----------
function phaseIndex(date = new Date()) {
  const a = S.settings.anchor;
  const weeks = Math.floor(daysBetween(a.week, iso(mondayOf(date))) / 7);
  return (((a.phase + weeks) % 3) + 3) % 3;
}
function plannedSession(date = new Date()) {
  const p = phaseIndex(date);
  const key = (p === 2 ? WEEK_PLAN.off : WEEK_PLAN.shift)[date.getDay()];
  if (!key) return null;
  if (S.settings.deload && key !== "core") return "deload";
  return key;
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
  if (e.type !== "load") return "";
  if (e.plus) return w > 0 ? `+${w} kg` : "Bodyweight";
  return `${w} kg${e.perHand ? " each" : ""}`;
}
const unit = (e) => (e.type === "time" ? "sec" : "reps");

// ---------- session flow ----------
function startSession(key) {
  const t = SESSIONS[key];
  S.active = {
    id: Date.now().toString(36), tpl: key, name: t.name, sub: t.sub, date: iso(new Date()), started: Date.now(), idx: 0,
    calibration: inCalibration(),
    items: t.items.map((it) => ({ planned: it.id, exId: it.id, sets: it.sets, lo: it.lo, hi: it.hi, note: it.note || "", log: [], next: null })),
  };
  S.active.items.forEach((it) => (it.next = suggest(it)));
  save(); tab = "train"; overlay = null; render();
}
const cur = () => S.active && S.active.items[S.active.idx];

function logSet(fb) {
  const it = cur(), e = EX[it.exId];
  const w = e.type === "load" ? Number(document.getElementById("inW").value) || 0 : 0;
  const reps = Math.max(0, Math.round(Number(document.getElementById("inR").value) || 0));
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
  if (!(doneAll && lastEx)) startRest(e.rest || 90, doneAll ? nextLabel(S.active.idx + 1) : `Set ${it.log.length + 1} · ${describe(it, next)}`);
  render();
}
function describe(it, s) { const e = EX[it.exId]; const l = fmtLoad(e, s.w); return `${s.reps} ${unit(e)}${l ? " @ " + l : ""}`; }
function nextLabel(i) { const it = S.active.items[i]; return it ? `Next: ${EX[it.exId].name}` : "Last set done"; }

function undoSet() { const it = cur(); it.log.pop(); const l = it.log[it.log.length - 1]; it.next = l ? { w: l.w, reps: l.reps } : suggest(it); save(); render(); }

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
    calibration: A.calibration, items: A.items.filter((i) => i.log.length).map((i) => ({ exId: i.exId, planned: i.planned, log: i.log })) });
  S.lastSummary = { name: `${A.name} · ${A.sub}`, date: A.date, changes };
  S.active = null; save(); closeRest(); render();
}
function abandonSession() { if (confirm("Discard this session? Nothing will be logged.")) { S.active = null; save(); render(); } }

// ---------- rest timer ----------
let restT = null, wakeLock = null;
const rest = { end: 0, total: 0, label: "", quote: "" };
async function startRest(sec, label) {
  rest.total = sec; rest.end = Date.now() + sec * 1000; rest.label = label; rest.quote = QUOTES[Math.floor(Math.random() * QUOTES.length)];
  rest.buzzed = false; overlay = "rest";
  try { wakeLock = await navigator.wakeLock?.request("screen"); } catch (e) {}
  clearInterval(restT); restT = setInterval(tickRest, 250);
}
function tickRest() {
  const left = Math.max(0, Math.ceil((rest.end - Date.now()) / 1000));
  const big = document.getElementById("restBig");
  if (big) {
    big.textContent = left > 0 ? `${Math.floor(left / 60)}:${pad(left % 60)}` : "GO";
    big.classList.toggle("go", left === 0);
    const arc = document.getElementById("restArc");
    if (arc) arc.style.strokeDashoffset = String(816 * (1 - left / rest.total));
  }
  if (left === 0 && !rest.buzzed) {
    rest.buzzed = true;
    try { navigator.vibrate?.([400, 150, 400, 150, 600]); } catch (e) {}
    beep();
    setTimeout(() => { if (overlay === "rest" && Date.now() >= rest.end) closeRest(); }, 2500);
  }
}
function closeRest() { clearInterval(restT); restT = null; try { wakeLock?.release(); } catch (e) {} wakeLock = null; if (overlay === "rest") { overlay = null; renderOverlay(); } }
function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.35].forEach((t) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 880; o.connect(g); g.connect(ctx.destination);
      g.gain.setValueAtTime(0.25, ctx.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.3); o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.3); });
  } catch (e) {}
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && overlay === "rest") { navigator.wakeLock?.request("screen").then((w) => (wakeLock = w)).catch(() => {}); tickRest(); } });

// ---------- views ----------
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const ICONS = {
  today: '<path d="M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  train: '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
  eat: '<path d="M7 3v8M4.5 3v5a2.5 2.5 0 0 0 5 0V3M7 11v10M17 21V3c-2 1.5-3 4-3 7v3h3"/>',
  shop: '<path d="M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2"/>',
  progress: '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',
};
const TABS = [["today", "Today"], ["train", "Train"], ["eat", "Eat"], ["shop", "Shop"], ["progress", "Progress"]];
function renderTabs() {
  document.getElementById("tabs").innerHTML = `<div class="inner">${TABS.map(([k, l]) =>
    `<button class="tab ${tab === k ? "on" : ""}" data-act="tab" data-v="${k}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${ICONS[k]}</svg>${l}</button>`).join("")}</div>`;
}
function greeting() { const h = new Date().getHours(); return h < 12 ? "Morning" : h < 18 ? "Afternoon" : "Evening"; }

function viewToday() {
  const p = phaseIndex(), key = plannedSession(), today = iso(new Date());
  const doneToday = S.sessions.filter((s) => s.date === today);
  let h = `<div class="row between"><h1>${greeting()}, Craig</h1><span class="pill">${PHASES[p]}</span></div>`;
  if (S.settings.deload) h += `<div class="card"><div class="row"><span class="pill warn">Deload week</span></div><p class="muted">Knees-over-toes work, lighter loads. Let the joints catch up.</p></div>`;
  if (inCalibration()) h += `<div class="card"><div class="row between"><h3>Calibration week</h3><span class="pill">Day ${calibrationDay()} of 7</span></div>
    <p class="muted small">Starting weights are cautious guesses for a 6ft, 89 kg man back after a year off. Tap Too light, Spot on or Too heavy honestly and TOTEM sets your real working weights.</p></div>`;
  if (p === 0 && new Date().getDay() !== 6) h += `<div class="card"><div class="row between"><h3>Earlies tomorrow</h3><span class="pill">05:30</span></div><p class="muted small">Pack kit and lunch tonight so the morning is just shoes and go.</p></div>`;
  if (S.active) {
    const A = S.active, done = A.items.filter((i) => i.log.length >= i.sets).length;
    h += `<div class="card"><div class="row between"><h2>${esc(A.name)}</h2><span class="pill">In progress</span></div><p class="muted">${esc(A.sub)} · ${done} of ${A.items.length} exercises done</p>
      <button class="btn primary block" data-act="tab" data-v="train">Resume session</button></div>`;
  } else if (doneToday.length) {
    const s = doneToday[0];
    h += `<div class="card"><div class="row between"><h2>${esc(s.name)}</h2><span class="pill solid">Done</span></div><p class="muted">${esc(s.sub)} · ${s.items.length} exercises · ${s.mins} min</p></div>`;
  } else if (key) {
    const t = SESSIONS[key];
    h += `<div class="card"><div class="row between"><h2>${t.name}</h2><span class="muted small">${t.mins}</span></div><p class="muted">${t.sub}</p>
      <div class="list small">${t.items.map((i) => `<div class="li"><span>${esc(EX[i.id].name)}</span><span class="muted">${i.sets} × ${i.lo === i.hi ? i.lo : i.lo + "–" + i.hi}${EX[i.id].type === "time" ? "s" : ""}</span></div>`).join("")}</div>
      <button class="btn primary block" data-act="start" data-v="${key}">Start session</button></div>`;
  } else {
    h += `<div class="card"><h2>Rest day</h2><p class="muted">Walk Fern, stretch, drink water. Or pick a short session below.</p></div>`;
  }
  if (S.lastSummary && !S.active) h += summaryCard(S.lastSummary);
  h += `<div class="card"><h3>Pick a different session</h3><div class="chips">${Object.entries(SESSIONS).map(([k, t]) =>
    `<button class="chip ${k === key ? "on" : ""}" data-act="start" data-v="${k}">${t.name}${k.startsWith("home") || k.startsWith("gym") ? " · " + t.sub : ""}</button>`).join("")}</div></div>`;
  h += `<p class="muted small" style="text-align:center">${esc(QUOTES[new Date().getDate() % QUOTES.length])}</p>`;
  return h;
}
function summaryCard(sm) {
  const word = { light: "Too light", spot: "Spot on", heavy: "Too heavy" };
  return `<div class="card changes"><div class="row between"><h3>Next time</h3><span class="muted small">${esc(sm.name)}</span></div>
    <div class="list small">${sm.changes.map((c) => `<div class="li"><span>${esc(c.name)} <span class="fb-${c.verdict}">· ${word[c.verdict]}</span></span><span>${esc(c.after)}</span></div>`).join("")}</div></div>`;
}

function loopBlock(e) {
  if (e.gif) return `<img class="loop" src="${e.gif}" alt="${esc(e.name)} loop">`;
  const r = e.ref && EX[e.ref];
  if (r) return `<img class="loop" src="${r.gif}" alt="${esc(r.name)} loop"><div class="ref">No loop yet. Closest movement shown: ${esc(r.name)}.</div>`;
  return `<div class="noloop">No loop for this one yet.<br>Follow the three cues below.</div>`;
}
function viewTrain() {
  if (!S.active) {
    let h = `<h1>Train</h1>`;
    if (S.lastSummary) h += summaryCard(S.lastSummary);
    h += `<div class="card"><h3>Start a session</h3><div class="list">${Object.entries(SESSIONS).map(([k, t]) =>
      `<div class="li"><span><strong>${t.name}</strong> <span class="muted small">· ${t.sub}</span></span><button class="chip" data-act="start" data-v="${k}">Start</button></div>`).join("")}</div></div>`;
    h += `<div class="card"><h3>Exercise library</h3><p class="muted small">${LIBRARY.length} loops, plus ${EXTRAS.length} cue cards.</p><div class="chips">${Object.values(EX).map((e) =>
      `<button class="chip" data-act="lib" data-v="${e.id}">${esc(e.name)}</button>`).join("")}</div></div>`;
    return h;
  }
  const A = S.active, it = cur(), e = EX[it.exId], st = exState(it.exId), nx = it.next || suggest(it);
  const done = it.log.length >= it.sets, lastEx = A.idx === A.items.length - 1;
  const word = { light: "Too light", spot: "Spot on", heavy: "Too heavy" };
  const range = it.lo === it.hi ? `${it.lo}` : `${it.lo}–${it.hi}`;
  let h = `<div class="row between"><div><h2>${esc(A.name)} <span class="muted" style="font-weight:500">· ${esc(A.sub)}</span></h2>
    <p class="muted small">Exercise ${A.idx + 1} of ${A.items.length}</p></div>${A.calibration || !st.calibrated ? `<span class="pill">Calibrating</span>` : ""}</div>
    <div class="progress-dots">${A.items.map((x, i) => `<span class="${x.log.length >= x.sets ? "done" : i === A.idx ? "cur" : ""}"></span>`).join("")}</div>
    <div class="card">${loopBlock(e)}
      <div><h1 style="font-size:24px">${esc(e.name)}</h1><p class="muted small">${esc(e.equipment)}${it.exId !== it.planned ? ` · swapped from ${esc(EX[it.planned].name)}` : ""}</p></div>
      <p class="target"><strong>${it.sets} sets · ${range} ${unit(e)}</strong>${e.type === "load" ? ` · ${fmtLoad(e, nx.w)}` : ""}${it.note ? ` <span class="muted">· ${esc(it.note)}</span>` : ""}</p>
      <ol class="cues">${e.cues.map((c) => `<li>${esc(c)}</li>`).join("")}</ol>
      <p class="feel small"><strong>Feel it:</strong> ${esc(e.feel)}</p>
      ${e.kit ? `<p class="muted small">Kit later: ${esc(e.kit)}</p>` : ""}
    </div>`;
  if (it.log.length) h += `<div class="sets">${it.log.map((s, i) => `<div class="set"><span class="muted">Set ${i + 1}</span><span>${s.reps} ${unit(e)}</span><span>${e.type === "load" ? fmtLoad(e, s.w) : ""}</span><span class="fb-${s.fb} small">${word[s.fb]}</span></div>`).join("")}</div>`;
  h += `<div class="card"><div class="row between"><h3>${done ? "Extra set?" : `Set ${it.log.length + 1} of ${it.sets}`}</h3>${it.log.length ? `<button class="chip" data-act="undo">Undo last</button>` : ""}</div>
    <div class="steppers ${e.type === "load" ? "" : "one"}">
      ${e.type === "load" ? `<div class="stepper"><label>${e.plus ? "Added kg" : e.perHand ? "kg each hand" : "kg"}</label><div class="ctl"><button data-act="step" data-f="inW" data-d="-${e.step}">−</button><input id="inW" type="number" inputmode="decimal" step="${e.step}" value="${nx.w}"><button data-act="step" data-f="inW" data-d="${e.step}">+</button></div></div>` : ""}
      <div class="stepper"><label>${e.type === "time" ? "Seconds" : "Reps"}</label><div class="ctl"><button data-act="step" data-f="inR" data-d="-${e.type === "time" ? 5 : 1}">−</button><input id="inR" type="number" inputmode="numeric" value="${nx.reps}"><button data-act="step" data-f="inR" data-d="${e.type === "time" ? 5 : 1}">+</button></div></div>
    </div>
    <p class="muted small">Change the numbers to what you actually did, then tap how it felt. That logs the set.</p>
    <div class="fb"><button class="light" data-act="fb" data-v="light">Too light</button><button class="spot" data-act="fb" data-v="spot">Spot on</button><button class="heavy" data-act="fb" data-v="heavy">Too heavy</button></div>
  </div>`;
  const alts = Object.values(EX).filter((x) => x.id !== it.exId).sort((a, b) => (b.group === e.group) - (a.group === e.group) || a.name.localeCompare(b.name));
  h += `<div class="card"><h3>Swap exercise</h3><select class="sel" id="swapSel" data-act="swap"><option value="">Choose a replacement…</option>
    ${alts.map((x) => `<option value="${x.id}">${esc(x.name)}${x.group === e.group ? "" : " (other)"}</option>`).join("")}</select></div>`;
  h += `<div class="row" style="gap:8px">
    <button class="btn ghost" style="flex:1" data-act="prev" ${A.idx === 0 ? "disabled" : ""}>Back</button>
    ${lastEx ? `<button class="btn primary" style="flex:2" data-act="finish">Finish session</button>` : `<button class="btn ${done ? "primary" : "ghost"}" style="flex:2" data-act="next">Next exercise</button>`}
  </div>
  ${lastEx ? "" : `<button class="btn ghost block" data-act="finish">Finish early and save</button>`}
  <button class="btn ghost block" style="color:var(--danger)" data-act="abandon">Discard session</button>`;
  return h;
}
function viewPlaceholder(title, phase, lines) {
  return `<h1>${title}</h1><div class="card"><span class="pill">${phase}</span><ul class="cues">${lines.map((l) => `<li>${l}</li>`).join("")}</ul></div>`;
}
function viewProgress() {
  let h = viewPlaceholder("Progress", "Coming in phase 3", ["Fresh PB totem to climb", "Weekly check-in and smoothed weight trend", "Weekly muscle-mannequin summary"]);
  if (S.sessions.length) h += `<div class="card"><h3>Logged sessions</h3><div class="list small">${S.sessions.slice(0, 20).map((s) =>
    `<div class="li"><span>${esc(s.name)} · ${esc(s.sub)}${s.calibration ? ' <span class="muted">· calibration</span>' : ""}</span><span class="muted">${fmtDate(s.date)}</span></div>`).join("")}</div></div>`;
  const known = Object.entries(S.ex).filter(([, v]) => v.n > 0);
  if (known.length) h += `<div class="card"><h3>Working weights</h3><div class="list small">${known.map(([id, v]) => { const e = EX[id];
    return `<div class="li"><span>${esc(e.name)}${v.calibrated ? "" : ' <span class="muted">· calibrating</span>'}</span><span>${e.type === "load" ? fmtLoad(e, v.w) + " × " + v.reps : v.reps + " " + unit(e)}</span></div>`; }).join("")}</div></div>`;
  return h;
}
function render() {
  document.documentElement.classList.toggle("light", !!S.settings.light);
  document.documentElement.style.setProperty("--accent", S.settings.accent);
  document.querySelector('meta[name="theme-color"]').content = S.settings.light ? "#F4F6F8" : "#0B0F12";
  renderTabs();
  const m = document.getElementById("main");
  m.innerHTML = tab === "today" ? viewToday() : tab === "train" ? viewTrain()
    : tab === "eat" ? viewPlaceholder("Eat", "Coming in phase 2", ["Batch-cook planner for the rice cooker", "Meals for shift blocks", "Small private water tracker"])
    : tab === "shop" ? viewPlaceholder("Shop", "Coming later", ["Weekly list grouped by aisle", "Quantities only", "Tick off as you go"])
    : viewProgress();
  renderOverlay();
}

// ---------- overlays ----------
function renderOverlay() {
  const o = document.getElementById("overlay");
  if (!overlay) { o.innerHTML = ""; return; }
  if (overlay === "rest") {
    o.innerHTML = `<div class="overlay rest">
      <p class="muted">Rest</p>
      <svg class="ring" viewBox="0 0 280 280"><circle cx="140" cy="140" r="130" fill="none" stroke="var(--line)" stroke-width="10"/>
        <circle id="restArc" cx="140" cy="140" r="130" fill="none" stroke="var(--accent)" stroke-width="10" stroke-linecap="round" stroke-dasharray="816" stroke-dashoffset="0" transform="rotate(-90 140 140)"/>
        <foreignObject x="0" y="70" width="280" height="140"><div xmlns="http://www.w3.org/1999/xhtml" style="text-align:center"><div id="restBig" class="big" style="font-size:96px"></div></div></foreignObject></svg>
      <p class="quote">“${esc(rest.quote)}”</p>
      <p class="muted">${esc(rest.label)}</p>
      <div class="row" style="justify-content:center"><button class="btn ghost" data-act="rest" data-v="-15">−15s</button><button class="btn primary" data-act="rest" data-v="skip">Skip rest</button><button class="btn ghost" data-act="rest" data-v="15">+15s</button></div>
    </div>`;
    tickRest(); return;
  }
  if (overlay.startsWith("lib:")) {
    const e = EX[overlay.slice(4)];
    o.innerHTML = `<div class="overlay"><div class="wrap"><div class="row between"><h2>${esc(e.name)}</h2><button class="btn ghost" data-act="close">Close</button></div>
      <div class="card">${loopBlock(e)}<p class="muted small">${esc(e.equipment)}</p><ol class="cues">${e.cues.map((c) => `<li>${esc(c)}</li>`).join("")}</ol><p class="feel small"><strong>Feel it:</strong> ${esc(e.feel)}</p></div></div></div>`;
    return;
  }
  if (overlay === "settings") {
    const st = S.settings;
    o.innerHTML = `<div class="overlay"><div class="wrap">
      <div class="row between"><h1>Settings</h1><button class="btn ghost" data-act="close">Done</button></div>
      <div class="card"><h3>Shift rotation</h3><p class="muted small">Three-week cycle: earlies, lates, week off. Set which week this is and TOTEM works out the rest.</p>
        <select class="sel" data-act="phase">${PHASES.map((p, i) => `<option value="${i}" ${phaseIndex() === i ? "selected" : ""}>This week is: ${p}</option>`).join("")}</select></div>
      <div class="card"><div class="row between"><div><h3>Deload week</h3><p class="muted small">Swap training days for the knees-over-toes deload.</p></div><button class="toggle ${st.deload ? "on" : ""}" data-act="deload" aria-label="Deload week"></button></div></div>
      <div class="card"><div class="row between"><h3>Light mode</h3><button class="toggle ${st.light ? "on" : ""}" data-act="light" aria-label="Light mode"></button></div>
        <h3>Accent</h3><div class="swatches">${ACCENTS.map(([n, c]) => `<button class="sw ${st.accent === c ? "on" : ""}" style="background:${c}" data-act="accent" data-v="${c}" aria-label="${n}" title="${n}"></button>`).join("")}</div></div>
      <div class="card"><h3>Backup</h3><p class="muted small">Everything lives on this phone. Export a backup file now and then, and import it on a new phone or after a reset.</p>
        <div class="row"><button class="btn primary" data-act="export">Export backup</button><button class="btn ghost" data-act="import">Import backup</button></div></div>
      <div class="card"><h3>Start again</h3><p class="muted small">Wipes sessions and weights on this phone and restarts the calibration week.</p><button class="btn ghost" style="color:var(--danger)" data-act="reset">Reset all data</button></div>
      <p class="muted small" style="text-align:center">TOTEM MVP · v0.1 · started ${fmtDate(S.startDate)}</p>
    </div></div>`;
  }
}
function toast(msg) { const t = document.createElement("div"); t.className = "toast"; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2200); }

// ---------- backup ----------
function exportBackup() {
  const blob = new Blob([JSON.stringify({ app: "TOTEM", exportedAt: new Date().toISOString(), data: S }, null, 2)], { type: "application/json" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `totem-backup-${iso(new Date())}.json`;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  toast("Backup exported");
}
document.getElementById("importFile").addEventListener("change", async (ev) => {
  const f = ev.target.files[0]; ev.target.value = "";
  if (!f) return;
  try {
    const j = JSON.parse(await f.text()); const d = j.data || j;
    if (d.version !== 1 || !d.settings || !Array.isArray(d.sessions)) throw new Error("Not a TOTEM backup");
    if (!confirm(`Replace everything on this phone with the backup (${d.sessions.length} sessions)?`)) return;
    S = d; save(); overlay = null; render(); toast("Backup imported");
  } catch (e) { alert("That file isn't a TOTEM backup."); }
});

// ---------- events ----------
document.addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-act]"); if (!b || b.tagName === "SELECT") return;
  const a = b.dataset.act, v = b.dataset.v;
  if (a === "tab") { tab = v; overlay = null; render(); scrollTo(0, 0); }
  else if (a === "start") {
    if (S.active && !confirm("You have a session in progress. Replace it?")) return;
    startSession(v); scrollTo(0, 0);
  }
  else if (a === "step") { const i = document.getElementById(b.dataset.f); i.value = String(Math.max(0, Math.round((Number(i.value) + Number(b.dataset.d)) * 100) / 100)); }
  else if (a === "fb") logSet(v);
  else if (a === "undo") undoSet();
  else if (a === "next") { S.active.idx++; save(); render(); scrollTo(0, 0); }
  else if (a === "prev") { S.active.idx--; save(); render(); scrollTo(0, 0); }
  else if (a === "finish") finishSession();
  else if (a === "abandon") abandonSession();
  else if (a === "rest") { if (v === "skip") closeRest(); else { rest.end += Number(v) * 1000; rest.total = Math.max(1, rest.total + Number(v)); rest.buzzed = false; tickRest(); } }
  else if (a === "settings") { overlay = "settings"; renderOverlay(); }
  else if (a === "lib") { overlay = "lib:" + v; renderOverlay(); }
  else if (a === "close") { overlay = null; render(); }
  else if (a === "deload") { S.settings.deload = !S.settings.deload; save(); render(); }
  else if (a === "light") { S.settings.light = !S.settings.light; save(); render(); }
  else if (a === "accent") { S.settings.accent = v; save(); render(); }
  else if (a === "export") exportBackup();
  else if (a === "import") document.getElementById("importFile").click();
  else if (a === "reset") { if (confirm("Wipe all TOTEM data on this phone?")) { S = fresh(); save(); overlay = null; tab = "today"; render(); } }
});
document.addEventListener("change", (ev) => {
  const t = ev.target;
  if (t.dataset.act === "swap") swapTo(t.value);
  if (t.dataset.act === "phase") { S.settings.anchor = { week: iso(mondayOf(new Date())), phase: Number(t.value) }; save(); render(); }
});

// ---------- offline ----------
const setOnline = () => (document.getElementById("offline").hidden = navigator.onLine);
addEventListener("online", setOnline); addEventListener("offline", setOnline); setOnline();
if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));

render();
window.__totem = { get state() { return S; }, EX };
