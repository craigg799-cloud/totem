// Breathing: a circle to follow, one word at a time. Before sleep it goes dark and quiet, and fades out on its own.
import { $, closeSheet, esc, icon, on, sheet } from "../ui.js";
import { get, put } from "../log.js";
import { today } from "../dates.js";
import { readJSON, writeJSON } from "../keys.js";
import { SAFE } from "../data/breathing.js";
import { at, braceFor, roundsFor, sessionFor, sessionsFor } from "../engine/breath.js";
import { calm } from "../figure.js";
import { buzz, chime, clock, stayAwake } from "../timer.js";
import { now } from "../state.js";

const holds = () => now().rules.breathHolds, say = (m) => `${m} ${m === 1 ? "minute" : "minutes"}`;
export const knowsBrace = () => !!readJSON("breath")?.brace;
let run = null;
function stop() { if (!run) return; clearInterval(run.timer); run = null; stayAwake(false); }

// One session: what it is and the safety line first, then the circle.
export function breathe(id) {
  const b = sessionFor(id, holds()); if (!b) return; const list = b.minutes || [];
  sheet(`<h2>${esc(b.name)}</h2><p>${esc(b.how)}</p><p class="note">${SAFE}</p>${list.length > 1 ? `<div class="chips" role="group" aria-label="How long?">${list.map((m, i) => `<button class="mini${i ? "" : " on"}" aria-pressed="${!i}" data-act="breathe-min" data-m="${m}">${say(m)}</button>`).join("")}</div>` : `<p class="quiet">${list.length ? say(list[0]) : "About a minute"}</p>`}<button class="btn gold wide" data-act="breathe-go" data-id="${id}">Start</button>`, { label: b.name });
}
function start(id) {
  const b = sessionFor(id, holds()), m = +($(".sheet .mini.on")?.dataset.m || b.minutes?.[0] || 0), rounds = roundsFor(b, m), still = calm(), t0 = Date.now() + 1500; let n = -1;
  const d = sheet(`<h2 class="sr">${esc(b.name)}</h2><div class="breath"><div class="breath-ball" id="ball"></div><p class="breath-word" id="word" role="status">Get comfy</p></div><p class="center quiet" id="breath-left"></p><button class="btn plain wide" data-act="close-sheet">Stop</button>`, { label: b.name, kind: `tall still${b.dark ? " night" : ""}`, onClose: stop }), ball = $("#ball"), word = $("#word"), left = $("#breath-left");
  stayAwake(true); run = { timer: setInterval(() => {
    const sec = (Date.now() - t0) / 1000; if (sec < 0) return; const x = at(b, rounds, sec); if (x.done) return end(b, d); left.textContent = b.dark ? "" : clock(Math.ceil(x.left)); if (b.dark && x.left < 60) d.style.setProperty("--fade", Math.max(0.05, x.left / 60)); if (x.n === n) return; n = x.n; word.textContent = x.word;
    if (!still) { ball.style.transitionDuration = `${x.seconds}s`; ball.style.transform = `scale(${0.45 + 0.55 * x.size})`; } if (!b.dark) { chime([x.size > 0.5 ? 440 : 330], 0.05); buzz(25); }
  }, 100) };
}
function end(b, d) {
  stop(); const day = today(), old = get("dayLogs", day) || { id: day, version: 1, source: { kind: "user" }, on: day }; put("dayLogs", { ...old, habits: { ...old.habits, breathe: true } }); document.dispatchEvent(new Event("habit"));
  if (b.dark) { d.style.setProperty("--fade", 0.05); $("#word").textContent = ""; return; }
  d.querySelector(".sheet-in").innerHTML = `<button class="x" data-act="close-sheet" aria-label="Close">${icon("x")}</button><h2 tabindex="-1">Nicely done</h2><p>Carry that with you.</p><button class="btn gold wide" data-act="close-sheet">Done</button>`; d.classList.remove("still"); d.querySelector("h2").focus();
}
export function braceSheet() { const b = braceFor(holds()); sheet(`<h2>${b.name}</h2><p class="quiet">One minute now, and every heavy lift after it feels steadier.</p><ol class="steps">${b.steps.map((x) => `<li>${esc(x)}</li>`).join("")}</ol><button class="btn gold wide" data-act="brace-done">Got it</button>`, { label: b.name }); }

const row = (act, id, name, sub) => `<button class="line-row" data-act="${act}" data-id="${id}"><span><b>${esc(name)}</b><small>${esc(sub)}</small></span>${icon("next", 20)}</button>`;
export function breathingList() { const b = braceFor(holds()); sheet(`<h2>Breathing</h2><p class="quiet">A few slow minutes, whenever you need them.</p>${sessionsFor(holds()).map((x) => row("breathe", x.id, x.name, x.when)).join("")}${row("brace", "", b.name, b.when)}`, { label: "Breathing", kind: "tall" }); }
on({
  breathe: (d) => breathe(d.id), "breathing-list": breathingList, brace: braceSheet, "brace-done": () => { writeJSON("breath", { ...readJSON("breath"), brace: true }); closeSheet(); document.dispatchEvent(new Event("braced")); },
  "breathe-go": (d) => start(d.id), "breathe-min": (d, b) => { for (const x of b.parentNode.children) { const me = x === b; x.classList.toggle("on", me); x.setAttribute("aria-pressed", me); } },
});
