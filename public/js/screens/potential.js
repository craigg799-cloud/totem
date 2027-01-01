// "Your body, your potential" on Progress: the bronze figure in your own shape, now and further on. You ask for it, you can hide it, and it only ever compares you with you.
import { $, esc, icon, on, onChange, plural, toast } from "../ui.js";
import { readJSON, writeJSON } from "../keys.js";
import { all } from "../log.js";
import { shortDay } from "../dates.js";
import { kgToLb, length, num } from "../units.js";
import { now } from "../state.js";
import { hasPlus } from "../plus.js";
import { calm, engine, figureState, loadFigure, outline, paint, putShape, spin } from "../figure.js";
import { between, definition, fit, loadShapes, normals, reach, shape } from "../body.js";
import { canShow, FREE_STOPS, missing, path, startOf, STOPS, tapeThen } from "../engine/physique.js";
import { CHEER, DOUBTS, GETS, INVITE, ROOM, SLOW } from "../data/figure-words.js";
import { proof } from "../engine/proof.js";
import { inWeek } from "../engine/today.js";
import { habitDays } from "../engine/checklist.js";
import { mondayOf } from "../dates.js";
import { rank } from "../rank.js";
import { height, weight } from "../units.js";
import { editAnswer } from "./onboarding.js";
import { plusSheet, tag } from "./plus.js";

// on: true once they've asked to see it, false once they've said no or hidden it. line: whether to draw the ghost outline. slow: they find muscle hard to build, so the path ahead is drawn slower.
const saved = () => readJSON("figure") || {}, save = (change) => writeJSON("figure", { ...saved(), ...change });
export const allowed = (s) => canShow(s.person), shown = () => saved().on === true;
export const setShown = (on) => save({ on: !!on });
export const ghost = () => saved().line !== false, setGhost = (on) => save({ line: !!on });
const reached = () => (hasPlus("figure") ? STOPS.length : FREE_STOPS) - 1;        // the furthest stop that's open

// What's on screen: at is the place on the slider, fits is the worked-out shape for each stop.
const view = { key: "", at: 0, turn: -18 }; let refresh = () => {}; export const onRefresh = (fn) => { refresh = fn; };
function work(s) {
  const p = s.person, t = s.body.tapeCm, key = JSON.stringify([p.sex, p.age, p.height, p.weight, p.bodyFat, p.goal, p.level, s.goal?.mode, s.goal?.expectPctPerWeek, t, saved().slow]); if (view.key === key) return view;
  const g = s.goal, steps = path(p, { mode: g?.mode, rate: g?.expectPctPerWeek ?? g?.ratePctPerWeek ?? 0, slow: !!saved().slow }), pair = (a, b) => (a && b ? (a + b) / 2 : a || b);
  return Object.assign(view, { key, p, steps, start: startOf(p, all("measurements"), s.day), tape: { waist: t.waist, hips: t.hips, chest: t.chest, neck: t.neck, arm: pair(t.armL, t.armR), thigh: pair(t.thighL, t.thighR) }, fits: [], was: null, at: 0, body: "" });
}

const kilos = (kg, u) => (u === "imperial" ? kgToLb(kg) : kg), unit = (u) => (u === "imperial" ? "lb" : "kg");
// "72 to 74 kg": the further ahead, the wider it gets.
function span(kg, i, u) { const wide = [0, 1, 2, 3, 3][i] * (u === "imperial" ? 2 : 1), x = Math.round(kilos(kg, u)); return `${x - wide} to ${x + wide} ${unit(u)}`; }
const made = (kg, u) => { const x = kilos(Math.abs(kg), u); return x < 0.75 ? "" : `${Math.round(x)} ${unit(u)}`; };
// The change in words: "About 1 kg more muscle and 6 kg less fat."
function change(a, b, u) { const m = made(b.lean - a.lean, u), dFat = b.kg - b.lean - (a.kg - a.lean), f = made(dFat, u), parts = [m && `${m} more muscle`, f && `${f} ${dFat < 0 ? "less" : "more"} fat`].filter(Boolean); return parts.length ? `About ${parts.join(" and ")}.` : "Much the same, and a bit stronger."; }
export function words(v, i, u) {
  const a = v.steps[0], x = v.steps[i], fat = (n) => `body-fat about ${Math.round(n)}%`, waist = i && !a.guessed ? tapeThen(v.p, a, x).waist : v.tape.waist;
  if (!i) return { big: [`${num(kilos(a.kg, u))} ${unit(u)}`, waist && `waist ${length(waist, u)}`].filter(Boolean).join(", "), line: a.guessed ? "Drawn from your height and weight. Add your waist and neck, and it gets closer to you." : `Drawn from your own numbers, with ${fat(a.fatPct)}.` };
  const big = [span(x.kg, i, u), !a.guessed && waist && `waist about ${u === "imperial" ? `${Math.round(waist / 2.54)} in` : `${Math.round(waist)} cm`}`].filter(Boolean).join(", ");
  return { big, line: x.id === "top" ? "Close to the most muscle someone your height can build without drugs. It takes many years. Most people stop well before it, and feel great." : `${change(a, x, u)} That's if you keep most of your sessions and eat close to plan.` };
}
const WHEN = ["You now", "In 12 weeks", "In 6 months", "In a year", "Your natural ceiling"];
// The three things that do it, with their own numbers beside them. A tick means it's done for this week. Nothing is ever marked as missed.
function gets(s) {
  const monday = mondayOf(s.day), t = s.goal?.targets, per = s.plan.perWeek, row = (ok, [name, why], what) => `<li class="${ok ? "ok" : ""}"><i>${ok ? icon("tick", 16) : ""}</i><span><b>${name}</b> ${what}<small>${why}</small></span></li>`;
  return `<h3>What gets you there</h3><ul class="needs gets">${row(inWeek(s.sessions, s.day).length >= per, GETS.work, `${plural(per, "session")} a week, and a short one counts.`)}${row(habitDays("protein", s.marks, monday) >= 5, GETS.eat, t && s.goal.mode !== "noNumbers" && s.rules.proteinTarget ? `About ${t.protein} g of protein a day, and food close to plan.` : "Proper meals, most days.")}${row(habitDays("loosen", s.marks, monday) >= 3, GETS.stretch, "Five minutes, three days a week.")}</ul><p class="quiet">${ROOM}</p>`;
}
function sofar(s, v) {
  const u = s.profile.units, list = proof({ sessions: s.sessions, kept: rank(s).kept, start: v.start, waist: v.tape.waist, mode: s.goal?.mode }), say = (x) => ({ sessions: () => `${plural(x.n, "session")} done`, lift: () => `${esc(x.ex.name.toLowerCase())} from ${x.by === "kg" ? `${weight(x.from, u)} to ${weight(x.to, u)}` : `${x.from} to ${x.to} reps`}`, weeks: () => `${plural(x.n, "week")} kept`, waist: () => `${length(x.cm, u)} off your waist` })[x.id]();
  return `<h3>What you've already done</h3><p id="pot-proof">${list.length ? `${list.map(say).join(", ").replace(/^./, (c) => c.toUpperCase())}. That was you.` : "Nobody starts with proof. Your first session goes here."}</p>`;
}
const outlineWords = (v, i) => (i ? "The line is you now" : v.start ? `The line is you on ${shortDay(v.start.on)}` : "Once your numbers change, a line shows where you started");

export function potentialSection(s) {
  if (!allowed(s) || saved().on === false) return ""; const need = missing(s.person), title = "<h2>Your body, your potential</h2>";
  if (!shown()) return `<section class="card potential">${title}${INVITE.map((l) => `<p>${l}</p>`).join("")}<p class="quiet">It's drawn from your numbers. No photos, ever.</p><div class="pair"><button class="btn" data-act="pot-show">Show mine</button><button class="btn plain" data-act="pot-hide">Not for me</button></div></section>`;
  if (need) return `<section class="card potential">${title}<p>It needs your ${need === "about" ? "age and sex" : "height and weight"} to draw you.</p><div class="pair"><button class="btn" data-act="pot-need" data-step="${need}">Add them</button><button class="btn plain" data-act="pot-hide">Hide this</button></div></section>`;
  const v = work(s), u = s.profile.units, i = Math.min(Math.round(v.at), reached()), w = words(v, i, u), last = reached();
  return `<section class="potential">${title}
    <div class="pot-stage"><p class="pot-tag">An illustration, not a prediction</p><canvas class="figure" id="pot-figure" role="img" aria-label="${label(i)}"></canvas><button class="icon-btn pot-turn" data-act="pot-turn" aria-label="Turn round">${icon("turn", 22)}</button><p class="pot-wait" id="pot-wait" role="status">${figureState() === "failed" ? "This phone can't draw the figure, but the numbers still work." : "Drawing your figure"}</p></div>
    <input type="range" class="pot-slide" id="pot-slide" data-on="pot-at" min="0" max="${STOPS.length - 1}" step="0.01" value="${v.at}" aria-label="How far ahead" aria-valuetext="${STOPS[i].name}">
    <div class="pot-stops">${STOPS.map((x, n) => `<button data-act="pot-go" data-n="${n}"${n === i ? ' aria-current="true"' : ""}><span>${x.name}</span></button>`).join("")}${last < STOPS.length - 1 ? `<i class="pot-plus">${tag}</i>` : ""}</div>
    <div class="pot-words" aria-live="polite"><p class="kicker" id="pot-when">${WHEN[i]}</p><p class="big" id="pot-big">${w.big}</p><p id="pot-line">${w.line}</p><p class="cheer" id="pot-cheer">${CHEER[i]}</p></div>
    ${v.steps[0].guessed ? '<button class="btn" data-act="tape">Add the tape</button>' : ""}
    <label class="switch"><span><b>Ghost outline</b><small id="pot-outline">${outlineWords(v, i)}</small></span><input type="checkbox" role="switch" data-on="pot-line"${ghost() ? " checked" : ""}></label>
    <label class="switch"><span><b>Muscle comes slowly for me</b><small>${saved().slow ? SLOW : "Draws a slower path, so it's honest for you"}</small></span><input type="checkbox" role="switch" data-on="pot-slow"${saved().slow ? " checked" : ""}></label>
    ${gets(s)}${sofar(s, v)}<details class="more"><summary>If you're doubting it</summary><ul class="dotted">${DOUBTS.map((d) => `<li>${d}</li>`).join("")}</ul></details>
    <p class="quiet small">Drawn from your profile: ${[height(v.p.height, u), `${num(kilos(v.p.weight, u))} ${unit(u)}`, v.tape.waist && `waist ${length(v.tape.waist, u)}`].filter(Boolean).join(", ")}. <button class="link" data-act="pot-need" data-step="size">Change them</button></p>
    <div class="between"><p class="quiet small">Real bodies vary a lot. Yours is the only one it's ever compared with.</p><button class="text-btn" data-act="pot-hide">Hide this</button></div></section>`;
}
const label = (i) => (i ? `The bronze figure in the shape you could be in after ${STOPS[i].id === "top" ? "many years" : STOPS[i].name}` : "The bronze figure in your shape now");

/* ---------- drawing ---------- */
let kit = null, moving = 0, slow = false;
const sex = () => view.p.sex, fitAt = (i) => (view.fits[i] ||= (() => { const a = view.steps[0], x = view.steps[i], w = fit(kit, sex(), view.p.height, x, i ? tapeThen(view.p, a, x) : view.tape, i ? fitAt(0).tape : {}); w.bump = definition(sex(), x.fatPct, w.m); return w; })());
const fitStart = () => (view.was ||= (() => { const b = view.start, w = fit(kit, sex(), view.p.height, b, b.tape); w.bump = 1; return w; })());
function put(name, w) { const X = shape(kit, sex(), w), arms = reach(kit, X); putShape(name, X, normals(kit, X.pos), sex() === "female"); return arms; }
let line = { key: "", arms: 0 };
function draw(cv) {
  if (!kit || figureState() !== "ready" || !cv?.isConnected) return; const at = view.at, lo = Math.floor(at), w = at === lo ? fitAt(lo) : between(fitAt(lo), fitAt(lo + 1), at - lo), t0 = performance.now(), key = `${view.key}:${at}`;
  if (view.body !== key) { view.arms = put("me", w); view.body = key; } paint(cv, { build: "me", turn: view.turn, arms: view.arms, bump: w.bump });
  const before = !ghost() ? null : at >= 0.5 ? "now" : view.start ? "start" : null; if (!before || (moving && slow)) return;
  const k = `${view.key}:${before}`; if (line.key !== k) line = { key: k, arms: put("before", before === "now" ? fitAt(0) : fitStart()) };
  outline(cv, { build: "before", turn: view.turn, arms: line.arms }, getComputedStyle(cv).getPropertyValue("--pot-line").trim() || "#2a1210", 1); if (moving) slow = performance.now() - t0 > 45;
}
export async function drawPotential() {
  const cv = $("#pot-figure"); if (!cv) return; const ok = await loadFigure(); let problem = !ok;
  if (ok && !kit) try { kit = await loadShapes(engine()); } catch (e) { problem = true; }
  const el = $("#pot-figure"), wait = $("#pot-wait"); if (!el) return; if (problem) { if (wait) wait.textContent = "This phone can't draw the figure, but the numbers still work."; return; }
  draw(el); if (wait) wait.hidden = true; spin(el, view, null, draw); const key = view.key, ahead = (i) => { if (i > reached() || view.key !== key) return; fitAt(i); setTimeout(ahead, 40, i + 1); }; setTimeout(ahead, 80, 1);           // the next stops are ready before anyone slides
}
function say(i) {
  const u = now().profile.units, w = words(view, i, u), slide = $("#pot-slide"); if (!slide) return; $("#pot-when").textContent = WHEN[i]; $("#pot-big").textContent = w.big; $("#pot-line").textContent = w.line; $("#pot-cheer").textContent = CHEER[i]; $("#pot-outline").textContent = outlineWords(view, i); $("#pot-figure").setAttribute("aria-label", label(i)); slide.setAttribute("aria-valuetext", STOPS[i].name);
  document.querySelectorAll(".pot-stops button").forEach((b, n) => (n === i ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current")));
}
// Slides to a stop, the figure changing on the way. Jumps straight there for anyone who prefers less movement.
function go(i) {
  const from = view.at, t0 = performance.now(), id = ++moving, slide = $("#pot-slide"); i = Math.max(0, Math.min(reached(), i)); say(i); const end = () => { view.at = i; if (slide) slide.value = i; moving = 0; draw($("#pot-figure")); };
  if (calm() || from === i) return end(); const step = (t) => { if (moving !== id || !$("#pot-figure")) return; const k = Math.min(1, (t - t0) / (260 + 160 * Math.abs(i - from))), e = k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2; if (k >= 1) return end(); view.at = from + (i - from) * e; if (slide) slide.value = view.at; draw($("#pot-figure")); requestAnimationFrame(step); }; requestAnimationFrame(step);
}
let due = 0;
onChange({
  "pot-at": (f, kind) => {
    const top = reached(), at = Math.min(top, +f.value); if (kind === "change") { if (+f.value > top + 0.3) $("#pot-line").textContent = "Further ahead is part of Plus."; else return go(Math.round(at)); view.at = top; f.value = top; moving = 0; return draw($("#pot-figure")); }
    moving = moving || 1; if (at !== +f.value) f.value = at; view.at = at; const i = Math.round(at); if (f.getAttribute("aria-valuetext") !== STOPS[i].name) say(i); if (!due) due = requestAnimationFrame(() => { due = 0; draw($("#pot-figure")); });
  },
  "pot-line": (f, kind) => { if (kind === "change") { setGhost(f.checked); draw($("#pot-figure")); } }, "pot-slow": (f, kind) => { if (kind !== "change") return; const at = Math.round(view.at); save({ slow: f.checked }); refresh(); view.at = at; go(at); },
});
on({
  "pot-show": () => { setShown(true); refresh(); }, "pot-hide": () => { setShown(false); refresh(); toast("Hidden. You can bring it back in Settings."); },
  "pot-need": (d) => editAnswer(d.step, refresh), "pot-go": (d) => (+d.n > reached() ? plusSheet() : go(+d.n)), "pot-turn": () => { view.turn = view.turn > 60 ? -18 : 162; draw($("#pot-figure")); },
});
document.addEventListener("keydown", (e) => { if (e.target.id !== "pot-slide") return; const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 1, PageDown: -1, Home: -9, End: 9 }[e.key]; if (by) { e.preventDefault(); go(Math.round(view.at) + by); } });
