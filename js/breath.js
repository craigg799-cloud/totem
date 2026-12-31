// Guided breathing: safe, paced protocols for focus, between-set recovery, and mental grit.
// Timer is timestamp-based so a hidden tab or a short pause never drifts the cadence.

export const BREATH_KEY = "totem.breath";

export const BREATH_SAFETY =
  "Seated or a safe standing space only. Stop if dizzy. Never use while driving or in or near water. No forced hyperventilation.";

const PHASE = {
  inhale: { id: "inhale", label: "Inhale", cue: "In through the nose" },
  hold: { id: "hold", label: "Hold", cue: "Soft brace. Stay still." },
  exhale: { id: "exhale", label: "Exhale", cue: "Slow, controlled out" },
  brace: { id: "hold", label: "Hold", cue: "Brace for the next set" },
  nasal: { id: "inhale", label: "Inhale", cue: "Nasal inhale, 4 seconds" },
  slow: { id: "exhale", label: "Exhale", cue: "Long 6–8s exhale" },
};

export const BREATH_PROTOCOLS = {
  focus: {
    id: "focus",
    name: "Set-up breath",
    short: "Pre-set focus",
    blurb: "4s inhale · 2s brace · 4s exhale. Lock in before a heavy set.",
    durationLabel: "~50s",
    cycles: 5,
    phases: [
      { ...PHASE.inhale, sec: 4 },
      { ...PHASE.brace, sec: 2 },
      { ...PHASE.exhale, sec: 4 },
    ],
  },
  recover: {
    id: "recover",
    name: "Between-Set Recovery",
    short: "Between-set",
    blurb: "4s nasal inhale · 6–8s slow exhale. Bring the heart rate down.",
    durationLabel: "~1 min",
    cycles: 6,
    phases: [
      { ...PHASE.nasal, sec: 4 },
      { ...PHASE.slow, sec: 7 },
    ],
  },
  grit: {
    id: "grit",
    name: "Stamina & Mental Grit",
    short: "Mental grit",
    blurb: "Box breathing 4-4-4-4. Stay composed when it gets hard.",
    durationLabel: "2–3 min",
    cycles: 9,
    phases: [
      { ...PHASE.inhale, sec: 4, cue: "In for 4" },
      { ...PHASE.hold, sec: 4, cue: "Hold for 4" },
      { ...PHASE.exhale, sec: 4, cue: "Out for 4" },
      { ...PHASE.hold, sec: 4, cue: "Hold empty for 4" },
    ],
  },
  gritSlow: {
    id: "gritSlow",
    name: "Stamina & Mental Grit",
    short: "Slow exhale",
    blurb: "Paced slow-exhale: 4s in · 8s out. Train calm under fatigue.",
    durationLabel: "2–3 min",
    cycles: 12,
    phases: [
      { ...PHASE.inhale, sec: 4, cue: "In for 4" },
      { ...PHASE.slow, sec: 8, cue: "Out for 8" },
    ],
  },
};

export const SIMPLE_BREATH_IDS = ["focus", "recover"];
export const PRO_BREATH_IDS = ["focus", "recover", "grit"];

const RING_C = 2 * Math.PI * 104;

let prefs = { mute: false, gritCadence: "box" };
try {
  const p = JSON.parse(localStorage.getItem(BREATH_KEY));
  if (p && typeof p === "object") prefs = { mute: !!p.mute, gritCadence: p.gritCadence === "slow" ? "slow" : "box" };
} catch (e) {}

export const breathPrefs = () => prefs;
export function saveBreathPrefs(patch = {}) {
  prefs = { ...prefs, ...patch, mute: !!(patch.mute ?? prefs.mute), gritCadence: (patch.gritCadence ?? prefs.gritCadence) === "slow" ? "slow" : "box" };
  try { localStorage.setItem(BREATH_KEY, JSON.stringify(prefs)); } catch (e) {}
}

export function protocolById(id, { simple = false } = {}) {
  if (id === "gritSlow" && !simple) return BREATH_PROTOCOLS.gritSlow;
  if (id === "grit" && !simple) return prefs.gritCadence === "slow" ? BREATH_PROTOCOLS.gritSlow : BREATH_PROTOCOLS.grit;
  if (simple && !SIMPLE_BREATH_IDS.includes(id)) return BREATH_PROTOCOLS.focus;
  return BREATH_PROTOCOLS[id] || BREATH_PROTOCOLS.focus;
}

export function protocolsForMode(simple) {
  return (simple ? SIMPLE_BREATH_IDS : PRO_BREATH_IDS).map((id) => protocolById(id, { simple }));
}

export const FOCUS_LOG_ID = "callus";

const STRENGTH_TPLS = new Set([
  "gym1", "gym2", "gym3", "gym4", "gym5", "home1", "home2", "home3",
  "fbA", "fbB", "fbC", "upperA", "lowerA", "upperB", "lowerB",
  "pushA", "pullA", "legsA", "pushB", "pullB", "legsB",
]);

export function protocolCadence(p) {
  if (!p?.phases?.length) return "";
  return p.phases.map((ph) => `${ph.sec}s ${String(ph.label || "").toLowerCase()}`).join(" · ");
}

export function focusWheelOptions({ simple = false } = {}) {
  const breaths = simple
    ? [BREATH_PROTOCOLS.focus, BREATH_PROTOCOLS.recover]
    : [BREATH_PROTOCOLS.focus, BREATH_PROTOCOLS.recover, BREATH_PROTOCOLS.grit, BREATH_PROTOCOLS.gritSlow];
  const list = breaths.map((p) => ({
    id: p.id,
    kind: "breath",
    name: p.id === "gritSlow" ? "Mental grit · slow exhale" : p.name,
    short: p.id === "gritSlow" ? "Slow exhale" : p.short,
    blurb: p.blurb,
    durationLabel: p.durationLabel,
    cadence: protocolCadence(p),
  }));
  list.push({
    id: FOCUS_LOG_ID,
    kind: "log",
    name: simple ? "Showed up today" : "Log a rough day",
    short: "Rough day",
    blurb: simple
      ? "Mark that you showed up. Express counts."
      : "Log a rough day when you show up anyway, or push safely past the quit point.",
    durationLabel: "Showed up",
    cadence: "One tap. No timer.",
  });
  return list;
}

export function recommendedFocusId({
  simple = false, tpl = "", sub = "", name = "", restActive = false,
} = {}) {
  if (restActive) return "recover";
  const blob = `${tpl} ${sub} ${name}`.toLowerCase();
  if (tpl === "deload" || /deload|mobility|stretch/.test(blob)) return "recover";
  if (tpl === "ferry" || /between runs|conditioning|recovery/.test(blob)) return "recover";
  if (tpl === "core" || /core \+ posture|posture/.test(blob)) return simple ? "recover" : "grit";
  if (STRENGTH_TPLS.has(tpl) || /heavy|strength|hypertrophy|legs|push|pull/.test(blob)) return "focus";
  return "focus";
}

export function rankedFocusOptions(ctx = {}) {
  const rec = recommendedFocusId(ctx);
  const list = focusWheelOptions({ simple: !!ctx.simple });
  return [...list].sort((a, b) => (a.id === rec ? 0 : 1) - (b.id === rec ? 0 : 1));
}

export function focusOptionById(id, { simple = false } = {}) {
  return focusWheelOptions({ simple }).find((o) => o.id === id) || focusWheelOptions({ simple })[0];
}

export const cycleSeconds = (p) => p.phases.reduce((t, ph) => t + ph.sec, 0);
export const protocolSeconds = (p, cycles = p.cycles) => cycleSeconds(p) * cycles;

export function recoverCyclesForRest(leftSec) {
  const cycle = cycleSeconds(BREATH_PROTOCOLS.recover);
  const n = Math.floor(Math.max(0, leftSec) / cycle);
  return Math.max(2, Math.min(8, n || 2));
}

// BR: { protocolId, cycles, startedAt, paused, pausedElapsed, ended, fromRest }
let BR = null;
let lastPhaseKey = "";

export const breathRunning = () => !!(BR && !BR.paused && !BR.ended);
export const breathActive = () => !!BR;
export const breathEnded = () => !!(BR && BR.ended);
export const breathState = () => BR;

function elapsedMs(now = Date.now()) {
  if (!BR) return 0;
  if (BR.paused || BR.ended) return BR.pausedElapsed;
  return BR.pausedElapsed + Math.max(0, now - BR.startedAt);
}

export function breathSnapshot(now = Date.now(), { simple = false, protocolId = "focus" } = {}) {
  const proto = protocolById(BR?.protocolId || protocolId || "focus", { simple });
  const cycle = cycleSeconds(proto);
  const total = protocolSeconds(proto, BR?.cycles || proto.cycles);
  const elapsed = Math.min(total, elapsedMs(now) / 1000);
  const done = !!BR && (BR.ended || elapsed >= total - 0.001);
  const inCycle = cycle ? elapsed % cycle : 0;
  let t = inCycle, phase = proto.phases[0], phaseIdx = 0, phaseElapsed = 0;
  for (let i = 0; i < proto.phases.length; i++) {
    const ph = proto.phases[i];
    if (t < ph.sec || i === proto.phases.length - 1) {
      phase = ph; phaseIdx = i; phaseElapsed = Math.min(ph.sec, t); break;
    }
    t -= ph.sec;
  }
  const phaseLeft = Math.max(0, Math.ceil(phase.sec - phaseElapsed - 1e-6));
  const phaseFrac = phase.sec ? Math.min(1, phaseElapsed / phase.sec) : 1;
  const sessionFrac = total ? Math.min(1, elapsed / total) : 0;
  const cycleIdx = Math.min((BR?.cycles || proto.cycles) - 1, Math.floor(elapsed / cycle));
  return {
    proto, cycle, total, elapsed, done, phase, phaseIdx, phaseLeft, phaseFrac, sessionFrac,
    cycleIdx: Math.max(0, cycleIdx),
    cycles: BR?.cycles || proto.cycles,
    paused: !!BR?.paused,
    idle: !BR,
    ended: done,
    left: Math.max(0, Math.ceil(total - elapsed - 1e-6)),
    ring: RING_C,
  };
}

export function startBreathSession(protocolId, { cycles, fromRest = false, simple = false } = {}) {
  const proto = protocolById(protocolId, { simple });
  BR = {
    protocolId: proto.id === "gritSlow" ? "grit" : proto.id,
    cycles: cycles || proto.cycles,
    startedAt: Date.now(),
    paused: false,
    pausedElapsed: 0,
    ended: false,
    fromRest: !!fromRest,
  };
  lastPhaseKey = "";
  return breathSnapshot(Date.now(), { simple });
}

export function pauseBreathSession() {
  if (!BR || BR.ended) return;
  if (BR.paused) {
    BR.startedAt = Date.now();
    BR.paused = false;
  } else {
    BR.pausedElapsed = elapsedMs();
    BR.paused = true;
  }
}

export function resetBreathSession() {
  if (!BR) return;
  BR.startedAt = Date.now();
  BR.paused = true;
  BR.pausedElapsed = 0;
  BR.ended = false;
  lastPhaseKey = "";
}

export function stopBreathSession() {
  BR = null;
  lastPhaseKey = "";
}

export function tickBreath(now = Date.now(), opts = {}) {
  if (!BR || BR.paused || BR.ended) return { changedPhase: false, endedNow: false, snap: breathSnapshot(now, opts) };
  const snap = breathSnapshot(now, opts);
  if (snap.done) {
    BR.ended = true;
    BR.paused = true;
    BR.pausedElapsed = snap.total * 1000;
    return { changedPhase: false, endedNow: true, snap: breathSnapshot(now, opts) };
  }
  const key = `${snap.cycleIdx}:${snap.phaseIdx}`;
  const changedPhase = lastPhaseKey !== "" && key !== lastPhaseKey;
  lastPhaseKey = key;
  return { changedPhase, endedNow: false, snap };
}

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export function breathLaunchCard({ simple = false, compact = false, safeOpen = false } = {}) {
  const list = protocolsForMode(simple);
  if (simple || compact) {
    return `<div class="card breath-launch breath-small"><div class="breath-head"><h3>Guided breathing</h3><button type="button" class="breath-q" data-act="breathsafe" aria-label="Breathing safety" aria-expanded="${safeOpen ? "true" : "false"}">?</button></div>
      <div class="chips">${list.map((p) => `<button class="chip" data-act="breath" data-v="${p.id === "gritSlow" ? "grit" : p.id}">${esc(p.short)}</button>`).join("")}</div>
      ${safeOpen ? `<p class="muted small breath-safe">${esc(BREATH_SAFETY)}</p>` : ""}</div>`;
  }
  return `<div class="card breath-launch"><div class="row between"><h3>Guided breathing</h3><span class="pill">Mind + body</span></div>
    <p class="muted small">Short paced breathing for focus, recovery between sets, and mental grit.</p>
    <div class="list small">${list.map((p) => `<div class="li"><span><strong>${esc(p.name)}</strong><span class="muted"> · ${esc(p.durationLabel)}</span><div class="muted small">${esc(p.blurb)}</div></span>
      <button class="chip" data-act="breath" data-v="${p.id === "gritSlow" ? "grit" : p.id}">Start</button></div>`).join("")}</div>
    <p class="muted small breath-safe">${esc(BREATH_SAFETY)}</p></div>`;
}

function focusWheelHTML({ simple = false, selectedId = "focus", recommendedId = "focus" } = {}) {
  const items = [...focusWheelOptions({ simple })].sort((a, b) => (a.id === recommendedId ? 0 : 1) - (b.id === recommendedId ? 0 : 1));
  return `<div class="focus-wheel-wrap">
    <div class="focus-wheel" id="focusWheel" role="listbox" aria-label="Breathing options" tabindex="0">
      <div class="focus-wheel-pad" aria-hidden="true"></div>
      ${items.map((o) => `<button type="button" class="focus-wheel-item ${o.id === selectedId ? "on" : ""}" role="option" aria-selected="${o.id === selectedId ? "true" : "false"}" data-act="focuspick" data-v="${esc(o.id)}">
        <span class="fw-name">${esc(o.name)}${o.id === recommendedId ? ` <span class="pill fw-rec">Recommended</span>` : ""}</span>
        <span class="fw-meta">${esc(o.durationLabel)}${o.id === recommendedId ? ` · Best for this workout` : ""}</span>
      </button>`).join("")}
      <div class="focus-wheel-pad" aria-hidden="true"></div>
    </div>
    <div class="focus-wheel-band" aria-hidden="true"></div>
  </div>
  <p class="muted small focus-wheel-hint">Swipe or tap to choose</p>`;
}

export function breathOverlayHTML({
  simple = false, protocolId = "focus", selectedId = "", recommendedId = "focus",
  focusLogged = false, canLogFocus = false,
} = {}) {
  const pick = selectedId || protocolId || "focus";
  const option = focusOptionById(pick, { simple });
  const selected = option.kind === "breath" ? protocolById(option.id, { simple }) : protocolById(protocolId, { simple });
  const snap = BR ? breathSnapshot(Date.now(), { simple }) : null;
  const proto = snap?.proto || selected;
  const phaseLabel = snap && !snap.idle ? (snap.ended ? "Done" : snap.paused ? "Paused" : snap.phase.label) : "Ready";
  const count = snap && !snap.idle && !snap.ended ? String(snap.phaseLeft) : snap?.ended ? "✓" : String(proto.phases[0].sec);
  const left = snap && !snap.idle ? `${Math.floor(snap.left / 60)}:${String(snap.left % 60).padStart(2, "0")}` : proto.durationLabel;
  const cue = snap && !snap.idle && !snap.ended ? snap.phase.cue : proto.blurb;
  const running = !!(snap && !snap.idle && !snap.paused && !snap.ended);
  const paused = !!(snap && snap.paused && !snap.ended && snap.elapsed > 0);
  const startLabel = paused ? "Resume" : snap?.ended ? "Again" : "Start";
  const showPicker = !BR;
  const logPick = showPicker && option.kind === "log";
  const preview = logPick
    ? option.blurb
    : `${option.cadence || protocolCadence(selected)} · ${option.blurb}`;
  const startAct = logPick ? "callus" : "breathstart";
  const pickerStart = logPick
    ? (focusLogged ? (simple ? "Showed up today ✓" : "Rough day logged") : (simple ? "Showed up today" : "Log a rough day"))
    : "Start";
  const pickerDisabled = logPick && !canLogFocus;
  return `<div class="overlay breath-overlay" id="breathOverlay"><div class="wrap">
    <div class="row between"><h1>Breathing</h1><button class="btn ghost" data-act="breathclose">Done</button></div>
    ${showPicker ? `${focusWheelHTML({ simple, selectedId: option.id, recommendedId })}
    <p class="focus-preview" id="focusPreview">${esc(preview)}</p>
    ${logPick && !canLogFocus ? `<p class="muted small">Available after you start or log today’s session. Express still counts.</p>` : ""}
    <button class="btn primary block" data-act="${startAct}" ${pickerDisabled ? "disabled" : ""} id="focusStart">${esc(pickerStart)}</button>` : `
    <section class="card breathcard ${running ? "running" : ""} ${paused ? "paused" : ""} ${snap?.ended ? "done" : ""}" aria-label="${esc(proto.name)}">
      <div class="row between"><span class="eyebrow">${esc(proto.name)}</span><span class="muted small" id="brLeft">${esc(left)}</span></div>
      <div class="ring-wrap breath-ring">
        <svg class="ring2" viewBox="0 0 240 240" aria-hidden="true">
          <circle class="trk" cx="120" cy="120" r="104"/>
          <circle class="prg" id="brProg" cx="120" cy="120" r="104" stroke-dasharray="${RING_C.toFixed(2)}" transform="rotate(-90 120 120)"/>
        </svg>
        <div class="breath-orb" id="brOrb" aria-hidden="true"></div>
        <div class="ring-mid"><div class="rc-eye" id="brPhase">${esc(phaseLabel)}</div><div class="rc-time" id="brCount">${esc(count)}</div></div>
      </div>
      <div class="breath-bar" aria-hidden="true"><span id="brBar"></span></div>
      <p class="breath-cue" id="brCue">${esc(cue)}</p>
      <p class="muted small" id="brMeta">${esc(proto.durationLabel)} · cycle ${snap && !snap.idle ? snap.cycleIdx + 1 : 1} of ${snap?.cycles || proto.cycles}</p>
      <div class="rc-ctl">
        <button class="rb-btn pri" data-act="breathstart" ${running ? "disabled" : ""}>${startLabel}</button>
        <button class="rb-btn" data-act="breathpause" ${running ? "" : "disabled"}>Pause</button>
        <button class="rb-btn" data-act="breathreset">Reset</button>
      </div>
      <div class="row between">
        <span class="muted small">Gentle cue on phase change</span>
        <button class="toggle ${prefs.mute ? "" : "on"}" data-act="breathmute" aria-label="Breathing cues"></button>
      </div>
    </section>
    ${snap?.ended ? `<button class="btn ghost block" data-act="focusagain">Choose another</button>` : ""}`}
    <p class="muted small breath-safe">${esc(BREATH_SAFETY)}</p>
    <p class="muted small">Not medical advice. Keep the breath easy — never gasp or force air.</p>
  </div></div>`;
}

export function paintBreathUI({ simple = false, protocolId = "focus" } = {}) {
  if (!document.getElementById("breathOverlay")) return;
  const snap = breathSnapshot(Date.now(), { simple, protocolId });
  const proto = snap.proto;
  const phaseEl = document.getElementById("brPhase");
  const countEl = document.getElementById("brCount");
  const cueEl = document.getElementById("brCue");
  const leftEl = document.getElementById("brLeft");
  const metaEl = document.getElementById("brMeta");
  const prog = document.getElementById("brProg");
  const bar = document.getElementById("brBar");
  const orb = document.getElementById("brOrb");
  const card = document.querySelector(".breathcard");
  if (!BR) {
    if (phaseEl) phaseEl.textContent = "Ready";
    if (countEl) countEl.textContent = String(proto.phases[0].sec);
    return;
  }
  const phaseLabel = snap.ended ? "Done" : snap.paused ? "Paused" : snap.phase.label;
  if (phaseEl) phaseEl.textContent = phaseLabel;
  if (countEl) countEl.textContent = snap.ended ? "✓" : String(Math.max(0, snap.phaseLeft));
  if (cueEl) cueEl.textContent = snap.ended ? "Session complete. Notice the calmer breath." : snap.paused ? "Paused. Resume when you are ready." : snap.phase.cue;
  if (leftEl) leftEl.textContent = `${Math.floor(snap.left / 60)}:${String(snap.left % 60).padStart(2, "0")}`;
  if (metaEl) metaEl.textContent = `${proto.durationLabel} · cycle ${Math.min(snap.cycles, snap.cycleIdx + 1)} of ${snap.cycles}`;
  // Phase ring: inhale fills, hold stays, exhale empties.
  let phaseRing = snap.phaseFrac;
  if (snap.phase.id === "exhale") phaseRing = 1 - snap.phaseFrac;
  if (snap.phase.id === "hold") phaseRing = snap.phaseIdx === 0 ? 1 : (proto.phases[snap.phaseIdx - 1]?.id === "inhale" ? 1 : 0);
  if (snap.ended) phaseRing = 1;
  if (prog) prog.style.strokeDashoffset = (RING_C * (1 - phaseRing)).toFixed(2);
  if (bar) bar.style.width = `${Math.round(snap.sessionFrac * 100)}%`;
  if (orb) {
    const scale = snap.phase.id === "inhale" ? 0.72 + 0.28 * snap.phaseFrac
      : snap.phase.id === "exhale" ? 1 - 0.28 * snap.phaseFrac
      : snap.phase.id === "hold" && proto.phases[Math.max(0, snap.phaseIdx - 1)]?.id === "exhale" ? 0.72
      : 1;
    orb.style.transform = `scale(${scale.toFixed(3)})`;
  }
  if (card) {
    card.classList.toggle("running", !snap.paused && !snap.ended);
    card.classList.toggle("paused", snap.paused && !snap.ended);
    card.classList.toggle("done", snap.ended);
    card.dataset.phase = snap.ended ? "done" : snap.phase.id;
  }
}
