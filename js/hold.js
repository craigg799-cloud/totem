// Timed / hold set timer for Train: countdown, per-side holds, and optional Auto flow.
// General training cues only — not medical advice.

export const HOLD_KEY = "totem.hold";

const READY_SEC = 5;
const SWITCH_SEC = 5;
const PREP_SEC = 10;
const HOLD_RING_C = 2 * Math.PI * 54;

export function isTimedExercise(e) {
  return !!(e && (e.type === "time" || e.unit === "s"));
}

export function isLoadedExercise(e) {
  return !!(e && e.type === "load");
}

export function isUnweightedExercise(e) {
  return !!(e && !isLoadedExercise(e));
}

export function isPerSideHold(it, e) {
  if (!isTimedExercise(e)) return false;
  const blob = `${it?.note || ""} ${(e?.cues || []).join(" ")} ${e?.name || ""}`.toLowerCase();
  return /\b(each|per)\s+(side|leg)\b/.test(blob) || /\b(other side|swap sides|switch sides)\b/.test(blob);
}

export function canOptionalLoad(e) {
  if (!e || isLoadedExercise(e)) return false;
  const t = `${e.kit || ""} ${e.equipment || ""}`.toLowerCase();
  return /dumbbell|kettlebell|backpack|weight|plate|belt/.test(t);
}

export function effortLabels(e) {
  if (isLoadedExercise(e)) return { light: "Too light", spot: "Spot on", heavy: "Too heavy" };
  return { light: "Easy", spot: "Spot on", heavy: "Tough" };
}

export function loadHoldPrefs() {
  try {
    const r = JSON.parse(localStorage.getItem(HOLD_KEY));
    if (r && typeof r === "object") return { auto: !!r.auto, mute: !!r.mute };
  } catch (e) {}
  return { auto: false, mute: false };
}

export function saveHoldPrefs(p) {
  try { localStorage.setItem(HOLD_KEY, JSON.stringify({ auto: !!p.auto, mute: !!p.mute })); } catch (e) {}
}

let HP = loadHoldPrefs();
let HT = null; // { phase, side, total, end, paused, left, target, perSide, auto, held, workLeft, label, exId }
let holdTick = null;
let holdSig = "";
let hooks = {};

export function holdPrefs() { return HP; }
export function holdState() { return HT; }
export function holdAutoOn() { return !!HP.auto; }
export function holdRunning() { return !!(HT && !HT.paused && HT.phase && HT.phase !== "idle" && HT.phase !== "done"); }
export function holdActive() { return !!(HT && HT.phase && HT.phase !== "idle"); }
export function holdNeedsWake() { return holdRunning(); }

export function bindHold(next) { hooks = next || {}; }

function now() { return Date.now(); }
function mmss(sec) {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function holdLeft() {
  if (!HT) return 0;
  if (HT.paused) return Math.max(0, HT.left);
  return Math.max(0, Math.ceil((HT.end - now()) / 1000));
}

function cue(kind) {
  if (HP.mute) return;
  try { navigator.vibrate?.(kind === "done" ? [30, 40, 50] : kind === "switch" ? [20, 30, 20] : 18); } catch (e) {}
  try { hooks.tone?.(kind); } catch (e) {}
}

function persistPrefs() { saveHoldPrefs(HP); }

export function setHoldAuto(on) {
  HP.auto = !!on;
  persistPrefs();
  if (HT) HT.auto = HP.auto;
}

export function toggleHoldAuto() { setHoldAuto(!HP.auto); return HP.auto; }

export function toggleHoldMute() {
  HP.mute = !HP.mute;
  persistPrefs();
  return HP.mute;
}

function clearHoldTick() {
  if (holdTick) { clearInterval(holdTick); holdTick = null; }
}

function armHoldTick() {
  clearHoldTick();
  holdTick = setInterval(() => tickHold(), 200);
}

function phaseTotal(phase, target) {
  if (phase === "ready") return READY_SEC;
  if (phase === "switch") return SWITCH_SEC;
  if (phase === "prep") return PREP_SEC;
  return Math.max(1, target || 1);
}

function beginPhase(phase, extra = {}) {
  const target = extra.target ?? HT?.target ?? 30;
  const total = extra.total ?? phaseTotal(phase, target);
  HT = {
    phase,
    side: extra.side || "",
    total,
    end: now() + total * 1000,
    paused: false,
    left: total,
    target,
    perSide: extra.perSide ?? HT?.perSide ?? false,
    auto: extra.auto ?? HP.auto,
    held: extra.held ?? HT?.held ?? 0,
    workLeft: extra.workLeft ?? target,
    label: extra.label || "",
    exId: extra.exId ?? HT?.exId ?? "",
    setNo: extra.setNo ?? HT?.setNo ?? 1,
  };
  holdSig = "";
  armHoldTick();
  hooks.wake?.();
  hooks.paint?.();
}

export function stopHold({ keepPrefs = true } = {}) {
  HT = null;
  holdSig = "";
  clearHoldTick();
  if (!keepPrefs) HP = loadHoldPrefs();
  hooks.wake?.();
  hooks.paint?.();
}

export function pauseHold() {
  if (!HT || HT.paused || HT.phase === "idle" || HT.phase === "done") return;
  HT.left = holdLeft();
  HT.paused = true;
  if (HT.phase === "work") HT.workLeft = HT.left;
  clearHoldTick();
  hooks.wake?.();
  hooks.paint?.();
}

export function resumeHold() {
  if (!HT || !HT.paused) return;
  HT.end = now() + Math.max(0, HT.left) * 1000;
  HT.paused = false;
  armHoldTick();
  hooks.wake?.();
  hooks.paint?.();
}

export function resetHold() {
  const target = currentTarget();
  const perSide = HT?.perSide ?? false;
  const exId = HT?.exId ?? "";
  stopHold();
  HT = {
    phase: "idle", side: perSide ? "left" : "", total: target, end: 0, paused: false, left: target,
    target, perSide, auto: HP.auto, held: 0, workLeft: target, label: "", exId, setNo: 1,
  };
  holdSig = "";
  hooks.paint?.();
}

function currentTarget() {
  const fromInput = Number(hooks.targetSeconds?.());
  if (fromInput > 0) return Math.round(fromInput);
  return HT?.target || 30;
}

export function startHold({ exId, target, perSide, setNo, autoFlow } = {}) {
  const sec = Math.max(1, Math.round(target || currentTarget() || 30));
  const useAuto = autoFlow ?? HP.auto;
  if (HT && HT.paused && HT.phase !== "idle") { resumeHold(); return; }
  if (HT && HT.phase === "prep" && HT.paused) { beginPhase("prep", { ...HT, total: holdLeft() || PREP_SEC, label: HT.label }); return; }
  HT = { phase: "idle", side: perSide ? "left" : "", total: sec, end: 0, paused: false, left: sec, target: sec, perSide: !!perSide, auto: useAuto, held: 0, workLeft: sec, label: "", exId: exId || "", setNo: setNo || 1 };
  if (useAuto) beginPhase("ready", { target: sec, perSide: !!perSide, auto: true, exId, setNo, side: perSide ? "left" : "", label: perSide ? "Left side" : "Hold", held: 0 });
  else beginPhase("work", { target: sec, perSide: !!perSide, auto: false, exId, setNo, side: perSide ? "left" : "", label: perSide ? "Left side" : "Hold", held: 0, workLeft: sec });
  cue("go");
}

export function startPrep({ exId, name, setNo } = {}) {
  beginPhase("prep", {
    target: currentTarget(),
    perSide: false,
    auto: true,
    exId: exId || "",
    setNo: setNo || 1,
    label: name ? `Get ready for ${name}` : "Get ready",
    held: 0,
  });
  cue("ready");
}

export function startReadyForSet({ exId, target, perSide, setNo } = {}) {
  const sec = Math.max(1, Math.round(target || currentTarget() || 30));
  beginPhase("ready", {
    target: sec, perSide: !!perSide, auto: true, exId, setNo,
    side: perSide ? "left" : "", label: `Get ready for Set ${setNo || 1}`, held: 0, workLeft: sec,
  });
  cue("ready");
}

export function skipPrep() {
  if (!HT || HT.phase !== "prep") return;
  finishPrep();
}

function finishPrep() {
  const exId = HT?.exId;
  stopHold();
  hooks.onPrepDone?.(exId);
}

function finishWorkPhase() {
  if (!HT) return;
  if (HT.perSide && HT.side === "left") {
    HT.held = HT.target;
    cue("switch");
    beginPhase("switch", { ...HT, side: "switch", label: "Switch sides", held: HT.target });
    return;
  }
  const held = HT.target;
  const auto = HT.auto;
  const perSide = HT.perSide;
  stopHold();
  cue("done");
  hooks.onHoldComplete?.({ held, auto, perSide, early: false });
}

function tickHold() {
  if (!HT || HT.paused) return;
  const left = holdLeft();
  if (left > 0 && left <= 3 && HT._tick !== left) { HT._tick = left; cue("tick"); }
  if (left > 0) { hooks.paint?.(); return; }
  if (HT.phase === "ready") {
    cue("go");
    beginPhase("work", { ...HT, side: HT.perSide ? "left" : "", label: HT.perSide ? "Left side" : "Hold", workLeft: HT.target, held: 0 });
    return;
  }
  if (HT.phase === "switch") {
    cue("go");
    beginPhase("work", { ...HT, side: "right", label: "Right side", workLeft: HT.target, held: HT.target });
    return;
  }
  if (HT.phase === "prep") { finishPrep(); return; }
  if (HT.phase === "work") finishWorkPhase();
}

export function stopHoldEarly() {
  if (!HT) return { held: currentTarget(), early: true };
  let held = HT.target;
  if (HT.phase === "work") held = Math.max(1, HT.target - holdLeft());
  else if (HT.phase === "ready" || HT.phase === "switch" || HT.phase === "prep") held = HT.held || 0;
  const early = HT.phase !== "done";
  stopHold();
  return { held: Math.max(0, held), early };
}

export function syncHoldTarget(sec) {
  if (!HT || HT.phase !== "idle") return;
  const target = Math.max(1, Math.round(sec || HT.target || 30));
  HT.target = target; HT.left = target; HT.total = target; HT.workLeft = target;
  holdSig = "";
  hooks.paint?.();
}

function eyeText() {
  if (!HT) return "HOLD";
  if (HT.paused) return "PAUSED";
  if (HT.phase === "ready") return "GET READY";
  if (HT.phase === "switch") return "SWITCH SIDES";
  if (HT.phase === "prep") return "GET READY";
  if (HT.phase === "work" && HT.side === "left") return "LEFT SIDE";
  if (HT.phase === "work" && HT.side === "right") return "RIGHT SIDE";
  if (HT.phase === "work") return "HOLD";
  return "HOLD";
}

function subText() {
  if (!HT) return "";
  if (HT.phase === "prep") return HT.label || "Get ready";
  if (HT.phase === "ready") return HT.label || (HT.perSide ? "Left side next" : "Get into position");
  if (HT.phase === "switch") return "Change sides, then hold";
  if (HT.perSide && HT.phase === "idle") return "Left side, then right";
  if (HT.perSide && HT.side === "left") return "Then switch sides";
  if (HT.perSide && HT.side === "right") return "Last side of this set";
  return HT.auto ? "Auto flow on" : "Manual hold";
}

export function holdCardHTML({ timed, perSide, target, setNo } = {}) {
  if (!timed && !(HT && HT.phase === "prep")) return "";
  const idleTarget = Math.max(1, Math.round(target || 30));
  if (!HT) {
    HT = { phase: "idle", side: perSide ? "left" : "", total: idleTarget, end: 0, paused: false, left: idleTarget, target: idleTarget, perSide: !!perSide, auto: HP.auto, held: 0, workLeft: idleTarget, label: "", exId: "", setNo: setNo || 1 };
  } else if (HT.phase === "idle") {
    HT.target = idleTarget; HT.left = idleTarget; HT.total = idleTarget; HT.perSide = !!perSide; HT.auto = HP.auto; HT.setNo = setNo || HT.setNo;
  }
  const left = HT.phase === "idle" ? HT.target : holdLeft();
  const running = holdRunning();
  const paused = !!(HT && HT.paused);
  const prep = HT.phase === "prep";
  const primary = prep ? (paused ? "Resume" : "Start now") : running ? "Pause" : paused ? "Resume" : "Start";
  const primaryAct = prep ? (paused ? "hresume" : "hskipprep") : running ? "hpause" : paused ? "hresume" : "hstart";
  return `<div class="hold ${running ? "run" : ""} ${paused ? "paused" : ""} ${prep ? "prep" : ""}" id="holdcard" aria-label="Hold timer">
    <div class="hold-top">
      <span class="hold-kicker">Hold timer</span>
      <div class="hold-toggles">
        <button type="button" class="chip ${HP.auto ? "on" : ""}" data-act="hauto" aria-pressed="${HP.auto ? "true" : "false"}">Auto: ${HP.auto ? "On" : "Off"}</button>
        <button type="button" class="chip ${HP.mute ? "on" : ""}" data-act="hmute" aria-pressed="${HP.mute ? "true" : "false"}">${HP.mute ? "Muted" : "Sound"}</button>
      </div>
    </div>
    <div class="hold-main">
      <div class="hold-ring-wrap">
        <svg class="hold-ring" viewBox="0 0 128 128" aria-hidden="true">
          <circle class="trk" cx="64" cy="64" r="54"/>
          <circle class="prg" id="holdProg" cx="64" cy="64" r="54" stroke-dasharray="${HOLD_RING_C.toFixed(2)}" transform="rotate(-90 64 64)"/>
        </svg>
        <div class="hold-mid">
          <div class="hold-eye" id="holdEye">${eyeText()}</div>
          <div class="hold-time" id="holdTime">${mmss(left)}</div>
        </div>
      </div>
      <div class="hold-copy">
        <div class="hold-side" id="holdSide">${subText()}</div>
        <div class="hold-bar" aria-hidden="true"><span id="holdBar"></span></div>
      </div>
    </div>
    <div class="hold-ctl">
      <button type="button" class="btn primary" data-act="${primaryAct}" id="holdPrimary">${primary}</button>
      <button type="button" class="btn ghost" data-act="hreset">Reset</button>
    </div>
  </div>`;
}

export function paintHoldUI() {
  const card = document.getElementById("holdcard");
  if (!card) { holdSig = ""; return; }
  if (!HT) return;
  const left = HT.phase === "idle" ? HT.target : holdLeft();
  const total = Math.max(1, HT.total || HT.target || 1);
  const frac = HT.phase === "idle" ? 1 : Math.max(0, Math.min(1, left / total));
  const sig = [HT.phase, HT.paused ? "p" : "r", HP.auto ? "a" : "m", HP.mute ? "q" : "s", HT.side].join();
  if (sig !== holdSig) {
    holdSig = sig;
    card.classList.toggle("run", holdRunning());
    card.classList.toggle("paused", !!HT.paused);
    card.classList.toggle("prep", HT.phase === "prep");
    const primary = document.getElementById("holdPrimary");
    if (primary) {
      const prep = HT.phase === "prep";
      const running = holdRunning();
      primary.textContent = prep ? (HT.paused ? "Resume" : "Start now") : running ? "Pause" : HT.paused ? "Resume" : "Start";
      primary.dataset.act = prep ? (HT.paused ? "hresume" : "hskipprep") : running ? "hpause" : HT.paused ? "hresume" : "hstart";
    }
  }
  const eye = document.getElementById("holdEye"); if (eye) eye.textContent = eyeText();
  const time = document.getElementById("holdTime"); if (time) time.textContent = mmss(left);
  const side = document.getElementById("holdSide"); if (side) side.textContent = subText();
  const prog = document.getElementById("holdProg");
  if (prog) prog.style.strokeDashoffset = (HOLD_RING_C * (1 - frac)).toFixed(2);
  const bar = document.getElementById("holdBar");
  if (bar) bar.style.width = `${Math.round(frac * 100)}%`;
}

export function holdTickHandle() { return holdTick; }
export function clearHoldInterval() { clearHoldTick(); }
export function restartHoldInterval() { if (holdRunning()) armHoldTick(); }
