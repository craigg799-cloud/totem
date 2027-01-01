// The posture scan, live. Camera notice, one download the first time, stand the phone up, follow along, and a page of plain words at the end.
// The camera's picture only ever goes to the screen and to the body tracking. Points are drawn over it, never the picture itself, and only the numbers are kept.
import { $, closeSheet, esc, icon, on, sheet, toast } from "../ui.js";
import { put } from "../log.js";
import { today } from "../dates.js";
import { read, write } from "../keys.js";
import { buildOf, now } from "../state.js";
import { buzz, canSpeak, chime, speak, stayAwake } from "../timer.js";
import { figureState, loadFigure, outline } from "../figure.js";
import { LIMITS, MEASURES, record } from "../engine/scan.js";
import { ASK, begin, feed, PLACE, skip, STEPS, takeNo, view } from "../engine/scanflow.js";
import { PACK } from "../scan/pack.js";
import { fetchPack, megabytes, missing } from "../scan/files.js";
import { closeCamera, openCamera, whyNot } from "../scan/camera.js";
import { phone, stopLean, watchLean } from "../scan/level.js";
import { startEngine } from "../scan/engine.js";
import { about } from "./scans.js";

const NAMES = { front: "Front view", side: "Side view", squat: "Squats" }, STAND = { pose: { arm: { dir: [0.3, -1, 0], fore: [0.06, -1, 0.24] } } };
let run = null, done = () => {}, test = null; export const onScanned = (fn) => { done = fn; };
// The scanner's own test (scantest.js) runs the same scan, and takes the numbers itself. Call it straight from a tap.
export const testScan = (o) => { test = o; return start(); };
const voiceOn = () => read("scanVoice") !== "0" && canSpeak(), say = (text) => { if (voiceOn()) speak(text); };

// Everything that's running stops here: the camera first, then the engine, the tilt sensor and the voice.
function stop() { const r = run; run = null; closeCamera(); stopLean(); speak(""); stayAwake(false); if (!r) return; clearTimeout(r.timer); r.cancel?.abort(); r.engine?.then((e) => e.stop(), () => {}); }

// ---------- before the camera ----------
export async function openScan() {
  test = null;
  const left = await missing(), mb = Math.max(1, Math.round(left.reduce((n, [, size]) => n + size, 0) / 1e6));
  sheet(`<h2>Posture scan <span class="tag">Beta</span></h2><p class="kicker">Live only. Nothing kept.</p>
    <p>TOTEM is about to use your camera. Each frame is turned into points and angles on this phone, then thrown away. No picture is saved, recorded or sent. Only the numbers stay.</p>
    <ul class="dotted"><li>Two or three minutes, somewhere light, with room to stand 2 to 3 metres back.</li><li>Shorts and a fitted top work best. You don't need to undress.</li><li>Just you in the picture.</li><li>Your phone may ask about the camera, and about motion, which is how we tell if it's leaning. Say yes to both.</li><li>It's a rough camera reading, not a diagnosis. Skip the squats if they hurt.</li></ul>
    ${left.length ? `<p class="note">It needs one download first, about ${mb} MB. After that it works with no signal.</p>` : ""}
    <button class="btn gold wide" data-act="scan-go">${left.length ? "Download and start" : "Start the camera"}</button><button class="btn plain wide" data-act="close-sheet">Not now</button>`, { label: "Posture scan", kind: "tall" });
}
// The one tap that starts it all. Phones only let the tilt sensor and the voice begin straight after a tap, so both are asked for here.
async function start() {
  speak(voiceOn() ? "Let's get set up." : ""); const level = watchLean(), d = sheet(`<h2>Getting ready</h2><p id="scan-wait">One moment…</p><div class="scan-bar" role="progressbar" aria-label="Download" aria-valuemin="0" aria-valuemax="100" hidden><i></i></div><button class="btn plain wide" data-act="close-sheet">Stop</button>`, { label: "Getting ready", onClose: () => { if (run?.d === d) stop(); } });
  const r = (run = { d, cancel: new AbortController() }), mine = () => run === r; stayAwake(true);
  try {
    if ((await missing()).length) { if (!navigator.onLine) return trouble("You need a signal for the first download. After that it works anywhere."); const bar = $(".scan-bar", d); bar.hidden = false; await fetchPack((share) => { if (!mine()) return; const pc = Math.round(share * 100); bar.firstElementChild.style.width = `${pc}%`; bar.setAttribute("aria-valuenow", pc); $("#scan-wait", d).textContent = `Downloading the scanner, ${pc}% of ${megabytes()} MB.`; }, { signal: r.cancel.signal }); }
  } catch (e) { return mine() && trouble("The download stopped before the end. Check your signal and try again."); }
  if (!mine()) return; r.level = await level; if (!mine()) return; await live(r);
}
// Something's wrong. Say what, and how to put it right. The camera's off by now.
function trouble(words, title = "That didn't work") { stop(); sheet(`<h2>${title}</h2><p>${esc(words)}</p><button class="btn gold wide" data-act="scan-go">Try again</button><button class="btn plain wide" data-act="close-sheet">Leave it for now</button>`, { label: title }); }

// ---------- the live view ----------
async function live(r) {
  const d = sheet(`<div class="between scan-top"><p class="kicker" id="scan-where">Set up</p></div><div class="scan-room"><div class="scan-stage" id="scan-stage"><video id="scan-video" muted playsinline aria-label="What your camera sees now. Nothing is saved."></video><canvas id="scan-guide" aria-hidden="true"></canvas><canvas id="scan-points" aria-hidden="true"></canvas></div></div>
    <div class="scan-say"><p id="scan-ask" role="status">Stand the phone up at hip height, somewhere it can't fall.</p><div class="scan-level" id="scan-level"><div class="tube"><i></i></div><p id="scan-lean" class="quiet"></p></div><div class="scan-bar" id="scan-share" hidden><i></i></div></div>
    <div class="scan-foot" id="scan-foot"><button class="btn gold" data-act="scan-placed">It's in place</button></div>`, { label: "Posture scan", kind: "scan", onClose: () => { if (run?.d === d) stop(); } });
  r.d = d; r.stage = "place"; stayAwake(true); r.engine ||= startEngine(); r.engine.catch(() => {});
  const video = (r.video = $("#scan-video", d)); try { await openCamera(video); } catch (e) { const words = whyNot(e); return run === r && words ? trouble(words, "No camera yet") : undefined; } if (run !== r) return closeCamera();
  // The stage takes the picture's own shape, as big as there's room for, so the points land where the body is.
  const stage = $("#scan-stage", d), room = stage.parentElement, fit = () => { const w = video.videoWidth, h = video.videoHeight, k = w && Math.min(room.clientWidth / w, room.clientHeight / h); if (!k) return; stage.style.width = `${Math.floor(w * k)}px`; stage.style.height = `${Math.floor(h * k)}px`; guide(r, r.flow ? view(r.flow) : "front"); }; video.onloadedmetadata = video.onresize = fit; new ResizeObserver(fit).observe(room); fit();
  if (!r.level) { $("#scan-level", d).innerHTML = `<p class="note">We can't tell how level this phone is, and a phone that leans makes a person look like they lean. So this one's just the squats. If your phone asks about motion and orientation, tap Allow.</p>`; }
  if (r.flow) placed(); else tube(r);
}
// A bubble that shows how the phone's standing, until they say it's in place.
function tube(r) {
  if (run !== r || r.stage !== "place") return; const p = r.level && phone(); if (p) { const ok = !p.flat && Math.abs(p.lean) <= PLACE.lean && p.tip <= PLACE.tip, i = $("#scan-level .tube i", r.d); i.style.left = `${50 - Math.max(-42, Math.min(42, p.lean * 4))}%`; i.parentElement.classList.toggle("ok", ok);
    $("#scan-lean", r.d).textContent = p.flat ? "Stand it up, the tall way round." : ok ? "Level enough. We take out the last bit." : p.tip > PLACE.tip ? "It's tipped. Stand it up straighter." : `Leaning ${Math.round(Math.abs(p.lean))}° to the ${p.lean > 0 ? "right" : "left"}.`; } r.timer = setTimeout(() => tube(r), 120);
}
async function placed() {
  const r = run; if (!r || r.stage === "go") return; r.stage = "wait"; clearTimeout(r.timer); $("#scan-level", r.d)?.setAttribute("hidden", ""); $("#scan-ask", r.d).textContent = "Waking the scanner up…"; $("#scan-foot", r.d).innerHTML = "";
  let engine; try { engine = await r.engine; } catch (e) { return run === r && trouble("The scanner wouldn't start on this phone. Close your other apps and try once more. The movement tests on Progress work on any phone."); } if (run !== r) return;
  const s = now(), squats = !(s.rules.gentle || s.person.sore.some((j) => ["knee", "hip", "ankle", "lower_back"].includes(j))), steps = (test?.steps || STEPS).filter((v) => (v === "squat" ? squats || test : r.level)); if (!steps.length) return trouble("There's nothing left to scan today: we can't tell how level the phone is, and we've left the squats out to go easy on you.", "Not today");
  r.flow ||= begin(steps); r.stage = "go"; r.seen = ""; $("#scan-share", r.d).hidden = false; $("#scan-foot", r.d).innerHTML = `${canSpeak() ? `<button class="btn" data-act="scan-voice" aria-pressed="${voiceOn()}">Voice ${voiceOn() ? "on" : "off"}</button>` : ""}<button class="btn" data-act="scan-skip">Skip this part</button>`;
  r.flow.before = null; $("#scan-ask", r.d).textContent = "Walk back 2 to 3 metres."; say("Walk back two to three metres."); r.timer = setTimeout(() => tick(r, engine), 1200);
}
// One frame: read it, feed the points to the steps, draw the points, let the frame go. At most twelve a second, which is plenty and keeps the phone cool.
function tick(r, engine) {
  if (run !== r) return; const t = performance.now(), v = r.video;
  try { if (v.readyState >= 2 && v.currentTime !== r.at) { r.at = v.currentTime; r.frames = (r.frames || 0) + 1; r.from ||= t; const points = engine.read(v), f = points && { points, roll: r.level ? phone()?.lean || 0 : 0 }, was = r.flow.takes.front.length + r.flow.takes.side.length; feed(r.flow, f, t, { w: v.videoWidth, h: v.videoHeight }); if (run !== r) return; dots(r, f); show(r, was); } } catch (e) { setTimeout(() => { throw e; }); return trouble("The scanner stopped part way. Nothing was kept."); }
  if (r.flow.phase === "done") return finish(r); r.timer = setTimeout(() => tick(r, engine), Math.max(16, 80 - (performance.now() - t)));
}
function show(r, was) {
  const s = r.flow, v = view(s), key = `${v} ${takeNo(s)} ${s.phase === "squat"}`; if (s.takes.front.length + s.takes.side.length > was) { chime([880, 1320], 0.25); buzz(120); } if (s.say) say(s.say);
  if (s.ask) { const words = s.phase === "squat" && s.reps ? `${s.reps} of 5. ${ASK.up}` : ASK[s.ask], el = $("#scan-ask", r.d); if (el.textContent !== words) el.textContent = words; } $("#scan-share i", r.d).style.width = `${Math.round(s.share * 100)}%`;
  if (r.seen !== key) { r.seen = key; $("#scan-where", r.d).textContent = `${NAMES[v]}${v === "squat" ? "" : `, ${takeNo(s)} of ${LIMITS.takes}`}`; guide(r, v); } if (s.trouble && !r.told) { r.told = true; toast("No luck? Try more light, a plain wall behind you, or skip this part."); } if (!s.trouble) r.told = false;
}
// Lines through the points being measured. Only dots and lines are ever drawn here.
function dots(r, f) {
  const cv = $("#scan-points", r.d), box = cv.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1), w = Math.round(box.width * k), h = Math.round(box.height * k); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const x = cv.getContext("2d"); x.clearRect(0, 0, w, h); if (!f) return;
  const v = view(r.flow), sx = w / r.video.videoWidth, sy = h / r.video.videoHeight, at = (i) => f.points[i], ok = (i) => at(i).seen >= LIMITS.seen, side = at(11).seen + at(23).seen >= at(12).seen + at(24).seen ? [7, 11, 23] : [8, 12, 24];
  x.strokeStyle = x.fillStyle = "#e3a32c"; x.lineWidth = 3 * k; x.lineCap = "round"; for (const line of v === "side" ? [side] : v === "squat" ? [[23, 25, 27], [24, 26, 28]] : [[11, 12], [23, 24]]) { const l = line.filter(ok); if (l.length > 1) { x.beginPath(); l.forEach((i, n) => x[n ? "lineTo" : "moveTo"](at(i).x * sx, at(i).y * sy)); x.stroke(); } for (const i of l) { x.beginPath(); x.arc(at(i).x * sx, at(i).y * sy, 6 * k, 0, 7); x.fill(); } }
}
// The bronze figure's own outline, to stand in. The scan works without it.
async function guide(r, v) { const want = `${v} ${$("#scan-stage", r.d)?.style.cssText}`; if (r.guide === want) return; r.guide = want; if (figureState() !== "ready" && !(await loadFigure())) return; const cv = $("#scan-guide", r.d); if (run !== r || !cv || r.guide !== want) return; cv.getContext("2d").clearRect(0, 0, cv.width, cv.height); outline(cv, { build: buildOf(now().person), pose: STAND, turn: v === "side" ? 90 : 0, tilt: 0, zoom: 0.8 }, "rgb(247 234 208 / .7)", 2); }

// ---------- afterwards ----------
function finish(r) {
  const rec = record(r.flow.takes, { on: today(), engine: PACK.engine }), tried = Object.entries(MEASURES).filter(([id, m]) => r.flow.takes[m.view].length && !rec?.measures[id]).map(([, m]) => m.name.toLowerCase()); const more = { fps: Math.round((10000 * (r.frames || 0)) / Math.max(1, performance.now() - (r.from || 0))) / 10, lean: Math.round((phone()?.lean || 0) * 10) / 10 }; stop(); if (test) { const t = test; test = null; return t.done(rec, more); }
  if (!rec) { sheet(`<h2>Nothing to keep this time</h2><p>${tried.length ? "We couldn't get a steady reading. Better no number than a wrong one." : "Every part was skipped, so there's nothing to show."}</p>${tried.length ? `<p class="quiet">More light, a plain wall behind you and a fitted top all help.</p>` : ""}<button class="btn gold wide" data-act="scan-go">Try again</button><button class="btn plain wide" data-act="close-sheet">Close</button>`, { label: "Nothing to keep" }); return; }
  sheet(`<h2>Here's what it saw</h2><p class="quiet">The camera's off. A rough camera reading, not a diagnosis.</p>${Object.entries(rec.measures).map(([id, m]) => `<div class="line-row still-row"><span><b>${MEASURES[id].name}</b><small>${about(id, m.value)}</small></span><span class="quiet">Trust: ${m.trust}</span></div>`).join("")}${tried.length ? `<p class="quiet">No steady reading for ${tried.join(", ")}, so we've left it out.</p>` : ""}<p class="quiet small">If something hurts, or you're worried about how you stand, see your GP or a physio. A camera can't check that.</p><button class="btn gold wide" id="scan-keep">Keep these numbers</button><button class="btn plain wide" data-act="close-sheet">Throw them away</button>`, { label: "Your scan", kind: "tall" });
  $("#scan-keep").onclick = () => { put("scans", rec); closeSheet(); toast("Kept. Only the numbers."); done(); };
}
// Leaving the app turns the camera off at once. Coming back picks up at the same part.
document.addEventListener("visibilitychange", () => {
  const r = run; if (!r?.video) return; if (document.hidden) { clearTimeout(r.timer); closeCamera(); speak(""); r.away = true; if (r.flow) { r.flow.before = null; r.flow.frames = []; if (["hold", "squat"].includes(r.flow.phase)) r.flow.phase = "find"; r.flow.okSince = null; r.flow.reps = 0; } }
  else if (r.away) { r.away = false; r.d.querySelector(".sheet-in").innerHTML = `<button class="x" data-act="close-sheet" aria-label="Close">${icon("x")}</button><h2>The camera's off</h2><p>It went off the moment you left the app.${r.flow ? " We can carry on from where you were." : ""}</p><button class="btn gold wide" data-act="scan-on">Turn it back on</button><button class="btn plain wide" data-act="close-sheet">Stop the scan</button>`; }
});
on({
  "scan-open": openScan, "scan-go": start, "scan-placed": placed, "scan-skip": () => { const r = run; if (r?.flow) { skip(r.flow, performance.now()); if (r.flow.say) say(r.flow.say); show(r, 9); } },
  "scan-on": async () => { const r = run; if (r) { r.level = r.level && (await watchLean()); r.guide = ""; await live(r); } }, "scan-voice": (d, b) => { const off = voiceOn(); write("scanVoice", off ? "0" : "1"); if (off) speak(""); b.textContent = `Voice ${off ? "off" : "on"}`; b.setAttribute("aria-pressed", !off); if (!off) say("Voice on."); },
});
