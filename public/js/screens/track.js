// The Bodybuilder track on Train: weak points, the year in phases, and posing in the mirror. It opens at Elite, and it's part of Plus.
import { $, closeSheet, esc, on, plural, sheet, toast } from "../ui.js";
import { MUSCLES } from "../../shared/muscles.js";
import { BLOCK_WEEKS, blockOn, canJoin, CHOICES, nearTop, phaseNow, PHASES, weakest } from "../engine/track.js";
import { numbers } from "../engine/numbers.js";
import { getPlan, savePlan } from "../profile.js";
import { replan } from "../onboarding.js";
import { hasPlus } from "../plus.js";
import { rank } from "../rank.js";
import { buildOf, now } from "../state.js";
import { figure, paint, spin, whenReady } from "../figure.js";
import { POSES } from "../poses.js";
import { buzz, chime } from "../timer.js";
import { tag } from "./plus.js";
import { join } from "./words.js";

let refresh = () => {}; export const onTrack = (fn) => { refresh = fn; };
const label = (m) => (MUSCLES.find((x) => x.id === m)?.label || m).toLowerCase();
export function trackSection(s) {
  const r = rank(s); if (!canJoin(s.person, r.level)) return ""; const plan = getPlan(), block = blockOn(plan, s.day), ph = phaseNow(plan, s.day), plus = hasPlus("programmes"), ffmi = numbers(s.person).ffmi;
  if (!plus) return `<section class="card"><div class="between"><h2>Bodybuilder track</h2>${tag}</div><p>You've reached Elite. This is what comes after: two weak points at a time, a year in phases, and posing.</p><button class="btn" data-act="plus-open">See Plus</button></section>`;
  return `<section class="card"><h2>Bodybuilder track</h2>${block ? `<p><b>Weak points: ${join(block.focus.map(label))}.</b> Week ${block.week} of ${BLOCK_WEEKS}. More sets there, and everything else holds.</p>` : `<p>Six weeks on two weak points. We'd pick ${join(weakest(r.patterns).map(label))}.</p>`}<button class="btn" data-act="weak">${block ? "Change them" : "Pick two weak points"}</button>
    ${ph ? `<p><b>${ph.name}, week ${ph.week}.</b> ${ph.say}</p>${ph.done ? `<button class="btn" data-act="phase" data-n="${ph.nextN}">Move on: ${ph.next.name.toLowerCase()}</button>` : ""}` : `<p>A year runs build, steady, lean, steady.</p><button class="btn" data-act="phase" data-n="0">Start with a build</button>`}
    <button class="btn plain" data-act="posing">Posing practice, ten minutes</button>${nearTop(s.person, ffmi) ? "<p class=\"quiet\">You're close to what most natural lifters ever reach. From here it's patience and detail.</p>" : ""}</section>`;
}
function weak() {
  const s = now(), have = blockOn(getPlan(), s.day)?.focus || weakest(rank(s).patterns); sheet(`<h2>Two weak points</h2><p class="quiet">They get the extra sets for six weeks. Everything else drops to a holding dose.</p><div class="chips">${CHOICES.map((m) => `<label class="chip"><input type="checkbox" name="weak" value="${m}"${have.includes(m) ? " checked" : ""}><span>${esc(MUSCLES.find((x) => x.id === m).label)}</span></label>`).join("")}</div><p class="note bad" id="bad" role="alert" hidden></p><button class="btn gold wide" data-act="weak-set">Start six weeks</button>`, { label: "Two weak points" });
}

// ---- posing: six poses, twice round, in front of a mirror. No camera, and nothing is scored.
const HOLD = 45, EASE = 10; let at = 0, timer = 0;
function posing() {
  at = 0; const d = sheet(`<h2 id="pose-name"></h2>${figure("pose-figure", "The figure showing the pose", "lib")}<ol class="steps" id="pose-say"></ol><p class="center"><b class="big" id="pose-clock"></b></p><div class="pair"><button class="btn" data-act="pose-by" data-by="-1">Back</button><button class="btn" data-act="pose-by" data-by="1">Next</button></div><p class="quiet">Shoes off, a mirror, good light. Breathe the whole time.</p>`, { label: "Posing practice", kind: "tall", onClose: () => clearInterval(timer) }); show(); return d;
}
function show() {
  const o = POSES[at % POSES.length], end = Date.now() + (HOLD + EASE) * 1000; $("#pose-name").textContent = o.name; $("#pose-say").innerHTML = o.say.map((x) => `<li>${esc(x)}</li>`).join("");
  whenReady("pose-figure", (cv) => { const v = { build: buildOf(now().person), pose: { ...o, tall: true }, turn: o.turn, light: {} }; paint(cv, v); spin(cv, v); });
  clearInterval(timer); let on = false; timer = setInterval(() => { const c = $("#pose-clock"); if (!c) return clearInterval(timer); const left = Math.ceil((end - Date.now()) / 1000), hold = left <= HOLD; if (hold && !on) { on = true; buzz(40); } c.textContent = hold ? `${Math.max(0, left)} s` : "Get set"; if (left <= 0) { chime(); buzz(); at++; at >= POSES.length * 2 ? (clearInterval(timer), closeSheet(), toast("That's posing done.")) : show(); } }, 250);
}
on({
  weak, posing, "pose-by": (d) => { at = Math.max(0, at + +d.by); at >= POSES.length * 2 ? closeSheet() : show(); },
  "weak-set": () => { const list = [...document.querySelectorAll("[name=weak]:checked")].map((x) => x.value); if (list.length !== 2) { const b = $("#bad"); b.textContent = `Pick two. You've got ${list.length}.`; b.hidden = false; return; } savePlan({ ...getPlan(), focus: list, focusOn: now().day }); closeSheet(); toast(`Six weeks on ${join(list.map(label))}.`); refresh(); },
  phase: (d) => { const n = +d.n; replan(PHASES[n].mode); savePlan({ ...getPlan(), phase: { n, on: now().day } }); toast(`${PHASES[n].name}: ${plural(PHASES[n].least, "week")} at least.`); refresh(); },
});
