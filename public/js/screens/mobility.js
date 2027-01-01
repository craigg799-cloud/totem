// Mobility: pick a session, put the phone down and follow along. It runs by itself from start to finish, and can read the moves out.
import { $, closeSheet, esc, icon, on, onChange, sheet } from "../ui.js";
import { get, put } from "../log.js";
import { today } from "../dates.js";
import { read, remove, write } from "../keys.js";
import { MOBILITY } from "../data/mobility.js";
import { at, build as buildFor, skipTo } from "../engine/mobility.js";
import { drillSession } from "../engine/movement.js";
import { canSpeak, chime, buzz, clock, ring, setRing, speak, stayAwake } from "../timer.js";
import { buildOf, now } from "../state.js";
import { figure, hasMove, move, paint, whenReady } from "../figure.js";

let run = null; const sides = ["", "Left side", "Right side"], person = () => now().person, build = (id, p) => buildFor(id === "drills" ? drillSession(now().moves, p) : id, p);
export const spoken = () => read("voice") === "1" && canSpeak();
function stop() { if (!run) return; clearInterval(run.timer); run = null; stayAwake(false); speak(""); }

const row = (m) => `<button class="line-row" data-act="mob" data-id="${m.id}"><span><b>${esc(m.name)}</b><small>${esc(m.when)}</small></span><span class="quiet">${m.minutes} min</span></button>`;
export function mobilityList() { const part = (t, f) => `<h3>${t}</h3>${MOBILITY.filter(f).map(row).join("")}`; sheet(`<h2>Loosen up</h2><p class="quiet">Put the phone where you can see it. Everything runs on a timer.</p>${part("Any day", (m) => !m.before && !m.focus && m.id !== "full")}${part("One area at a time", (m) => m.focus)}${part("Before training", (m) => m.before || m.id === "full")}`, { label: "Loosen up", kind: "tall" }); }
// What's in it, and anything left out today, before it starts.
export function openSession(id) {
  const b = build(id, person()), sore = b.left.length ? `<p class="note">Left out for now, to go easy on you: ${esc(b.left.join(", ").toLowerCase())}.</p>` : "";
  sheet(`<h2>${esc(b.name)}</h2><p class="quiet">${b.minutes} minutes. Move slowly, keep breathing, and stop short of anything sharp.</p>${sore}<ol class="lifts">${b.moves.map((m) => `<li><b>${esc(m.name)}</b><span>${m.seconds} s${m.side ? " each side" : ""}</span></li>`).join("")}</ol>${canSpeak() ? `<label class="switch"><span><b>Read the moves out</b><small>Handy when the phone's on the floor</small></span><input type="checkbox" role="switch" data-on="mob-voice"${read("voice") === "1" ? " checked" : ""}></label>` : ""}<button class="btn gold wide" data-act="mob-go" data-id="${id}">Start</button>`, { label: b.name, kind: "tall" });
}
function start(id) {
  const b = build(id, person()), d = sheet(`<div class="between mob-top"><span class="quiet" id="mob-n"></span><span class="quiet" id="mob-left"></span></div>${figure("mob-figure", "The bronze figure doing the move", "mob")}<div class="between" role="status"><h2 id="mob-name"></h2><p class="kicker" id="mob-side"></p></div><p id="mob-cue"></p><div class="center">${ring("mob-ring", "", "")}</div><div class="trio"><button class="btn" data-act="mob-skip" data-by="-1">Back</button><button class="btn gold" data-act="mob-pause">Pause</button><button class="btn" data-act="mob-skip" data-by="1">Next</button></div>`, { label: b.name, kind: "tall still", onClose: stop });
  run = { b, d, sec: 0, last: Date.now(), on: true, k: "", shown: -1 }; stayAwake(true); run.timer = setInterval(tick, 200); tick();
}
function tick() {
  const r = run; if (!r) return; if (r.on) r.sec += Math.min(5, (Date.now() - r.last) / 1000); r.last = Date.now(); const x = at(r.b, r.sec); if (x.done) return end();
  setRing($("#mob-ring"), x.share, clock(Math.ceil(x.left))); $("#mob-ring small").textContent = x.swap ? "Swap sides" : x.ready ? "Get ready" : "Slowly"; $("#mob-left").textContent = `${Math.ceil((r.b.total - r.sec) / 60)} min left`;
  if (r.shown !== `${x.i} ${x.side}`) { r.shown = `${x.i} ${x.side}`; const m = x.move; $("#mob-n").textContent = `${x.i + 1} of ${r.b.moves.length}`; $("#mob-name").textContent = m.name; $("#mob-cue").textContent = m.cues.slice(0, 2).join(" "); show(m, x.side); }
  $("#mob-side").textContent = sides[x.side]; const k = `${x.k}${x.ready}`; if (r.k === k) return; r.k = k;
  if (x.ready) { if (x.swap) { chime([660, 660], 0.15); if (spoken()) speak("Swap sides"); } else if (spoken()) speak(`${x.move.name}. ${x.move.cues[0]}`); } else { chime([880], 0.15); buzz(60); }
}
// Each move gets a fresh canvas, which is also what ends the animation before it.
function show(m, side) { const cv = $("#mob-figure"); if (!cv) return; cv.replaceWith(cv.cloneNode()); whenReady("mob-figure", (c) => { const r = run; if (!r || at(r.b, r.sec).move?.id !== m.id) return; const light = Object.fromEntries(m.lit.map((x) => [x, 1])), o = { build: buildOf(person()), light, side: ["", "L", "R"][side] }; if (!(hasMove(m.id) && move(c, m.id, o))) paint(c, { ...o, turn: ["hamstrings", "glutes", "calves", "upper_back", "lats", "lower_back", "traps", "rear_delts"].includes(m.lit[0]) ? 150 : -24 }); }); }
function end() {
  const { b, d } = run; stop(); chime(); buzz(); const day = today(), old = get("dayLogs", day) || { id: day, version: 1, source: { kind: "user" }, on: day }; put("dayLogs", { ...old, habits: { ...old.habits, loosen: true } }); document.dispatchEvent(new Event("habit"));
  d.classList.remove("still"); d.querySelector(".sheet-in").innerHTML = `<button class="x" data-act="close-sheet" aria-label="Close">${icon("x")}</button><h2 tabindex="-1">All loose</h2><p>${b.minutes} minutes of looking after yourself. It adds up.</p><button class="btn gold wide" data-act="close-sheet">Done</button>`; d.querySelector("h2").focus(); if (spoken()) speak("All done. Nice work.");
}
on({
  "mob-list": mobilityList, mob: (d) => openSession(d.id), "mob-go": (d) => start(d.id), "mob-skip": (d) => { if (!run) return; run.sec = skipTo(run.b, run.sec, +d.by); run.k = ""; tick(); },
  "mob-pause": (d, b) => { if (!run) return; run.on = !run.on; run.last = Date.now(); b.textContent = run.on ? "Pause" : "Carry on"; },
});
onChange({ "mob-voice": (f, kind) => { if (kind === "change") { f.checked ? write("voice", "1") : remove("voice"); if (f.checked) speak("I'll read them out."); } } });
