// How you move: six quick checks, one at a time, and what they change. Kind words only, and the numbers stay on the phone.
import { $, esc, on, sheet } from "../ui.js";
import { put } from "../log.js";
import { shortDay } from "../dates.js";
import { MOVES } from "../data/mobility.js";
import { testById, TESTS, WORDS } from "../data/tests.js";
import { exercise } from "../data/exercises.js";
import { canTest, drillsFor, drillSession, dueOn, record, waiting, weaker } from "../engine/movement.js";
import { build } from "../engine/mobility.js";
import { buzz, chime, clock, stayAwake } from "../timer.js";
import { inToCm, typed } from "../units.js";
import { now } from "../state.js";
import { join } from "./words.js";

let refresh = () => {}; export const onMoves = (fn) => { refresh = fn; };
const pips = (n) => `<span class="pips" role="img" aria-label="${n} out of 3">${[1, 2, 3].map((i) => `<i class="${i <= n ? "on" : ""}"></i>`).join("")}</span>`, moveName = (names) => { const id = names.split("|")[0]; return MOVES[id]?.name || exercise(id)?.name; };
const rows = (s) => TESTS.filter((t) => s.moves[t.id]).map((t) => { const r = s.moves[t.id], side = weaker(r, s.person.age), moved = r.was == null || r.was === r.score ? "" : r.score > r.was ? ", up since last time" : ", a bit tighter than last time"; return `<div class="line-row still-row"><span><b>${t.name}</b><small>${WORDS[r.score]}${side ? `, more on your ${side}` : ""}${moved}</small></span>${pips(r.score)}</div>`; }).join("");
export function movesSection(s) {
  if (s.rules.gentle) return ""; const due = dueOn(s.moves), has = due != null; if (!has) return `<section class="card potential"><h2>How you move</h2><p>Six quick checks for your ankles, hips, back and shoulders. After that, your warm-ups fit you.</p><button class="btn" data-act="moves-go">Check yourself, ten minutes</button></section>`;
  return `<section><h2>How you move</h2>${rows(s)}${due <= s.day ? '<button class="btn wide" data-act="moves-go">Time to check again</button>' : `<p class="quiet">Next check from ${shortDay(due)}. Four weeks is long enough to see a change. <button class="link" data-act="moves-go">Do it now</button></p>`}<button class="text-btn left" data-act="moves-done">What this changes</button></section>`;
}
// One test at a time. Every answer is saved as it's given, so stopping halfway keeps what's done.
let at = 0, list = [], got = {}, timer = null;
const stop = () => { clearInterval(timer); timer = null; stayAwake(false); };
function step() {
  stop(); const t = list[at]; if (!t) return results(); const s = now(), side = t.sides ? (got.left == null ? "left" : "right") : "", u = s.profile.units === "imperial" ? "in" : "cm", top = `<p class="quiet">${at + 1} of ${list.length}</p><h2 tabindex="-1">${t.name}</h2><ol class="steps">${t.how.map((h) => `<li>${esc(h)}</li>`).join("")}</ol>`;
  const body = t.ask === "pick" ? `${side ? `<h3>Turning to your ${side}</h3>` : ""}<div class="picks">${t.answers.map((a, i) => `<button class="pick-row" data-act="moves-pick" data-v="${i}"><b>${esc(a)}</b></button>`).join("")}</div>`
    : t.ask === "cm" ? `<div class="pair">${["left", "right"].map((k) => `<label class="field"><span class="field-name">${k[0].toUpperCase() + k.slice(1)} foot</span><span class="field-in"><input name="${k}" inputmode="decimal" autocomplete="off"><i>${u}</i></span></label>`).join("")}</div><p class="note bad" id="bad" role="alert" hidden></p><button class="btn gold wide" data-act="moves-cm">Next</button>`
      : `<div class="center"><p class="kicker">Standing on your ${side} foot</p><p class="shout big-time" id="hold" role="timer">0:00</p></div><button class="btn gold wide" id="hold-btn" data-act="moves-hold">Start</button>`;
  const d = sheet(`${top}${body}<button class="text-btn" data-act="moves-skip">Skip this one</button>`, { label: t.name, kind: "tall", onClose: () => { if (timer) stop(); refreshSoon(); } }); d.querySelector("h2").focus({ preventScroll: true });
}
const refreshSoon = () => setTimeout(() => { if (!document.querySelector("dialog[open]") && document.body.classList.contains("is-home")) refresh(); }, 0);
function keep(v) { const t = list[at], s = now(); if (t.sides) { if (v.left != null || v.right != null) got = { ...got, ...v }; else got[got.left == null ? "left" : "right"] = v.value; if (got.left == null || got.right == null) return step(); } else got = v; put("postureTests", record(t.id, got, { on: s.day, age: s.person.age })); got = {}; at++; step(); }
function results() {
  const s = now(), d = drillsFor(s.moves, s.person), w = waiting(s.moves, s.person.tried), made = drillSession(s.moves, s.person);
  sheet(`<h2 tabindex="-1">How you move today</h2>${rows(s) || "<p>Nothing checked yet.</p>"}${d.length ? `<h3>What we'll add</h3><ul class="dotted">${d.map((x) => `<li><b>${esc(moveName(x.move))}</b> for your ${esc(testById(x.for).name.toLowerCase())}</li>`).join("")}</ul><p>About ${build(made, s.person).minutes} minutes before you train. Skip them any day.</p><button class="btn gold wide" data-act="mob" data-id="drills">Try them now</button>` : Object.keys(s.moves).length ? "<p><b>Nothing needs extra work.</b> Your normal warm-up is plenty.</p>" : ""}${w.map((x) => `<p class="note">${esc(x.why)}</p>`).join("")}<p class="quiet small">This is a guide for your warm-up, not a diagnosis. If something hurts, see your GP or a physio.</p><button class="btn ${d.length ? "plain" : "gold"} wide" data-act="close-sheet">Done</button>`, { label: "How you move", kind: "tall", onClose: refreshSoon });
}
on({
  "moves-go": () => { const s = now(), skip = TESTS.filter((t) => !canTest(t, s.person)); list = TESTS.filter((t) => canTest(t, s.person)); at = 0; got = {}; sheet(`<h2>How you move</h2><p>${list.length === 6 ? "Six" : list.length} quick checks, about ten minutes. You'll want a wall, a chair, a tape measure and a clear bit of floor.</p><p>Warm up with a few easy squats and arm circles first. There's no pass or fail. It only tells us what to put in your warm-up.</p>${skip.length ? `<p class="note">Leaving out ${esc(join(skip.map((t) => t.name.toLowerCase())))} while you're sore.</p>` : ""}<button class="btn gold wide" data-act="moves-start">Start</button>`, { label: "How you move" }); },
  "moves-start": step, "moves-done": results, "moves-skip": () => { got = {}; at++; step(); }, "moves-pick": (d) => keep({ value: +d.v }),
  "moves-cm": () => { const imp = now().profile.units === "imperial", v = {}, no = (m) => { const b = $("#bad"); b.textContent = m; b.hidden = false; }; for (const k of ["left", "right"]) { const n = typed($(`.sheet [name=${k}]`).value); if (n == null || Number.isNaN(n)) return no("Both feet, please. Numbers only."); v[k] = +(imp ? inToCm(n) : n).toFixed(1); if (v[k] < 0 || v[k] > 30) return no("That doesn't look right. It's the gap between your big toe and the wall."); } keep(v); },
  "moves-hold": (d, b) => {
    if (timer) { const sec = Math.round((Date.now() - +b.dataset.at) / 100) / 10; buzz(60); return keep({ value: Math.min(list[at].most, sec) }); }
    b.dataset.at = Date.now(); b.textContent = "Stop"; stayAwake(true); timer = setInterval(() => { const sec = (Date.now() - +b.dataset.at) / 1000, el = $("#hold"); if (!el) return stop(); el.textContent = clock(sec); if (sec >= list[at].most) { chime(); keep({ value: list[at].most }); } }, 100);
  },
});
