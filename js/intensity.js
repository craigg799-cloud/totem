// Skill-gated Pro finishers for Train → Workout: lengthened partials and rest-pause.
// General training cues only — not medical, diagnostic, or physiotherapy advice.

export const INTENSITY_KEY = "totem.intensity";

export const INTENSITY_SAFETY =
  "Final set only — never trade joint control for extra reps.";

export const INTENSITY_DISCLAIMER =
  "General training cues only — not medical or diagnostic advice. Stop immediately if form breaks, a joint pinches, or you feel sharp pain.";

const todayISO = () => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

// Safe stretched-position movements only. Heavy unspotted axial free-weight lifts stay off this list.
export const PARTIALS = {
  "sissy-squat": {},
  "atg-split-squat": {},
  "goblet-squat": { extra: "A heel raise or slant board helps the knees travel so the quads stay loaded in the deep stretch." },
  "leg-press": {},
  "leg-extension": {},
  "calf-raise": {},
  "romanian-deadlift": { extra: "Keep a soft knee and a long hamstring stretch. Stop if the lower back rounds." },
  "single-leg-rdl": { extra: "Hold a support if you need it, and keep the stretch long rather than heavy." },
  "leg-curl": {},
  "nordic-curl": { extra: "Keep the lowering slow. These partials stay in the stretched half only if the hips stay straight." },
  "lat-pulldown": {},
  "one-arm-row": {},
  "incline-db-press": {},
  "overhead-extension": {},
};

// Machine, cable, dumbbell, and bodyweight finishers. Heavy barbell compounds stay off this list.
export const RESTPAUSE = {
  "leg-press": { drop: "Shift to a slightly higher foot position, or drop the load, for the extra reps." },
  "leg-curl": { drop: "Drop the pin one plate if the last reps lose control." },
  "leg-extension": { drop: "Keep the extra reps smooth and stop short of a hard lockout if the knees complain." },
  "lat-pulldown": { drop: "Switch to a closer or neutral grip if the wide grip fails first." },
  "face-pull": { drop: "Take a lighter band or cable setting and keep the elbows high." },
  "calf-raise": { drop: "Drop to bodyweight, or two-leg raises, if a single-leg set fails." },
  "incline-db-press": { drop: "Drop to a lighter pair, or flatten the bench a notch if the shoulders stay happy." },
  "one-arm-row": { drop: "Brace on the bench and keep the extra reps strict." },
  "dumbbell-curl": { drop: "Switch to hammer curls or a lighter pair, with no swing." },
  "hammer-curl": { drop: "Use a lighter pair and keep the wrists quiet." },
  "overhead-extension": { drop: "Use a lighter dumbbell and keep the elbows pointing forward." },
  "lateral-raise": { drop: "Sit down or use a lighter pair so the traps stay quiet." },
  "goblet-squat": { drop: "Hold a lighter bell, or switch to bodyweight squats, for the extra reps." },
  "sissy-squat": { drop: "Hold a rail or door frame and keep the extra reps controlled." },
  "atg-split-squat": { drop: "Hold a support and shorten the stride slightly for the extra reps." },
  "rfess": { drop: "Hold a support or drop the dumbbells for the extra reps." },
  "walking-lunge": { drop: "Switch to reverse lunges or bodyweight for the extra reps." },
  "single-leg-rdl": { drop: "Hold a support and keep the extra reps slower." },
  "push-up": { drop: "Drop to the knees, or elevate the hands, for the extra reps." },
  "diamond-push-up": { drop: "Open to a standard push-up, or drop to the knees." },
  "wide-push-up": { drop: "Drop to the knees, or elevate the hands." },
  "decline-push-up": { drop: "Bring the feet to the floor for a standard push-up." },
  "pike-push-up": { drop: "Shift to a standard or incline push-up." },
  "counter-push-up": { drop: "Stand a little closer to the counter so the extra reps stay clean." },
  "chair-dip": { drop: "Bend the knees more so the extra reps stay controlled." },
};

const PARTIAL_IDS = new Set(Object.keys(PARTIALS));
const REST_IDS = new Set(Object.keys(RESTPAUSE));

export const methodsFor = (id) => {
  const out = [];
  if (PARTIAL_IDS.has(id)) out.push("partials");
  if (REST_IDS.has(id)) out.push("restpause");
  return out;
};

const tickKey = (exId, method) => `${exId}:${method}`;

function blank() {
  return { unlocked: false, formOk: false, ticksDate: todayISO(), ticks: {} };
}

export function loadIntensity() {
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(INTENSITY_KEY)); } catch (e) {}
  const p = blank();
  if (raw && typeof raw === "object") {
    p.formOk = !!raw.formOk;
    p.unlocked = !!raw.unlocked && p.formOk;
    if (raw.ticksDate === todayISO() && raw.ticks && typeof raw.ticks === "object") {
      for (const [k, v] of Object.entries(raw.ticks)) if (v && /^[a-z0-9-]+:(partials|restpause)$/.test(k)) p.ticks[k] = 1;
    }
  }
  return p;
}

export function saveIntensity(p) {
  const next = {
    unlocked: !!p.unlocked && !!p.formOk,
    formOk: !!p.formOk,
    ticksDate: todayISO(),
    ticks: {},
  };
  if (p.ticks && typeof p.ticks === "object") {
    for (const [k, v] of Object.entries(p.ticks)) if (v && /^[a-z0-9-]+:(partials|restpause)$/.test(k)) next.ticks[k] = 1;
  }
  try { localStorage.setItem(INTENSITY_KEY, JSON.stringify(next)); } catch (e) {}
  return next;
}

export function setFormOk(on) {
  const p = loadIntensity();
  p.formOk = !!on;
  if (!p.formOk) p.unlocked = false;
  return saveIntensity(p);
}

export function setUnlocked(on) {
  const p = loadIntensity();
  if (on && !p.formOk) return p;
  p.unlocked = !!on;
  return saveIntensity(p);
}

export function toggleTick(exId, method) {
  const p = loadIntensity();
  const k = tickKey(exId, method);
  if (p.ticks[k]) delete p.ticks[k];
  else p.ticks[k] = 1;
  return saveIntensity(p);
}

export const isLogged = (p, exId, method) => !!p?.ticks?.[tickKey(exId, method)];

export function intensityStripHTML({ esc, open = false }) {
  const p = loadIntensity();
  const locked = !p.unlocked;
  return `<div class="card int-strip ${locked ? "locked" : "open"} ${open ? "expanded" : "collapsed"}">
    <button type="button" class="int-expand" data-act="inttoggle" aria-expanded="${open ? "true" : "false"}">
      <span>Finishers (optional)</span>
      <span class="int-caret">${open ? "▴" : "▾"}</span>
    </button>
    ${open ? `<div class="row between">
      <div>
        <p class="muted small">${locked
          ? "Baseline form and control come first. Unlock only when every working rep stays clean."
          : "Lengthened partials and rest-pause on eligible moves. Tap a badge for the cue."}</p>
      </div>
      <button type="button" class="toggle ${p.unlocked ? "on" : ""}" data-act="intunlock" aria-label="Finishers" aria-pressed="${p.unlocked ? "true" : "false"}" ${p.formOk || p.unlocked ? "" : "disabled"}></button>
    </div>
    <button type="button" class="int-check ${p.formOk ? "on" : ""}" data-act="intform" aria-pressed="${p.formOk ? "true" : "false"}">
      <span class="box">${p.formOk ? "✓" : ""}</span>
      <span>Baseline form and control are solid</span>
    </button>
    <p class="muted small">${esc(INTENSITY_SAFETY)}</p>` : ""}
  </div>`;
}

function tickRowHTML(exId, method, logged) {
  return `<button type="button" class="tickrow int-tick ${logged ? "on" : ""}" data-act="inttick" data-v="${exId}" data-m="${method}">
    <span class="box">${logged ? "✓" : ""}</span>
    <span class="nm">Finisher logged today</span>
    <span class="q"></span>
  </button>`;
}

function partialsCueHTML(exId, p, esc) {
  const extra = PARTIALS[exId]?.extra;
  const logged = isLogged(p, exId, "partials");
  return `<div class="why int-cue" data-cue="partials">
    <p>Complete full-ROM reps with clean form first, then add 3–5 controlled half-reps in the deep stretched position — smooth tempo, no bouncing.</p>
    ${extra ? `<p class="muted small">${esc(extra)}</p>` : ""}
    <p><strong>Why?</strong> 2025–2026 stretch-mediated hypertrophy work finds that training in the lengthened position matches full-ROM growth and can raise per-set efficiency. Keep these half-reps honest: same stretch, no bounce.</p>
    <p class="muted small">Final working set only. Stop immediately if form breaks or a joint pinches.</p>
    ${tickRowHTML(exId, "partials", logged)}
  </div>`;
}

function restPauseCueHTML(exId, p, esc, timerHTML) {
  const drop = RESTPAUSE[exId]?.drop;
  const logged = isLogged(p, exId, "restpause");
  return `<div class="why int-cue" data-cue="restpause">
    <p>Take your final set to clean technical failure, rest 15–20 s (3–5 slow breaths), then get 3–5 more controlled reps — optionally repeat once.</p>
    ${drop ? `<p class="muted small"><strong>Mechanical drop set:</strong> ${esc(drop)}</p>` : ""}
    ${timerHTML || ""}
    <p class="muted small">${esc(INTENSITY_SAFETY)}</p>
    ${tickRowHTML(exId, "restpause", logged)}
  </div>`;
}

export function intensityBadgesHTML({ simple, exId, open, esc, timerHTML }) {
  const p = loadIntensity();
  if (!p.unlocked) return "";
  const methods = methodsFor(exId);
  if (!methods.length) return "";
  const badges = methods.map((m) => {
    const on = open === m;
    const logged = isLogged(p, exId, m);
    const label = m === "partials" ? "+ Partials" : "Rest-Pause";
    return `<button type="button" class="chip int-badge ${on ? "on" : ""} ${logged ? "logged" : ""}" data-act="intopen" data-v="${m}" data-ex="${exId}" aria-expanded="${on ? "true" : "false"}">${label}${logged ? " · logged" : ""}</button>`;
  }).join("");
  let cue = "";
  if (open === "partials" && PARTIAL_IDS.has(exId)) cue = partialsCueHTML(exId, p, esc);
  if (open === "restpause" && REST_IDS.has(exId)) cue = restPauseCueHTML(exId, p, esc, timerHTML);
  return `<div class="int-block">
    <div class="chips int-badges">${badges}</div>
    ${cue}
  </div>`;
}

export function restPauseTimerHTML(left, running, ended) {
  const label = ended ? "GO · extra reps" : running ? `${left} s` : "15 s Rest-Pause";
  return `<div class="int-timer-wrap">
    <button type="button" class="btn ${ended ? "primary" : "ghost"} block" data-act="inttimer" id="inttimerbtn">${label}</button>
    <p class="muted small" id="inttimerhint">${ended ? "Mini-rest done. Take 3–5 more controlled reps." : running ? "Breathe slowly. Stay on this exercise." : "Times the 15 s mini-rest without leaving the cue."}</p>
  </div>`;
}
