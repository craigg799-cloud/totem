// "How are you today?" Four taps, and the session fits the day. Something sore swaps the lifts that load it, for today.
import { closeSheet, esc, on, sheet } from "../ui.js";
import { all, get, put } from "../log.js";
import { today } from "../dates.js";
import { HELP } from "../safety.js";
import { checkCare } from "../care.js";
import { JOINTS } from "./onboarding.js";
import { showFlags } from "./support.js";
import { join } from "./words.js";

const ASK = [["sleep", "How did you sleep?", "Badly", "Really well"], ["energy", "How's your energy?", "Flat", "Full"], ["soreness", "How does your body feel?", "Very sore", "Fresh"], ["stress", "How's your head?", "Stressed", "Calm"]];
const SAY = { go: ["Good to go", "Push the last set if it's moving well."], plan: ["Normal day", "Do the work."], lighten: ["Lighter today", "Rough one. Same lifts, one set fewer. It still counts."], swap: ["An easy one today", "Your body's asking for a break. Twenty easy minutes, then rest."] };
let got = {}, again = false, changed = () => {}; export const onTaps = (fn) => { changed = fn; };
const save = (o) => { const day = today(), r = put("readiness", { ...(get("readiness", day) || { id: day, version: 1, source: { kind: "user" }, on: day }), ...o }); changed(); return r.ok; };

export function readyCard(s, easyWeek) {
  const r = s.ready, step = ASK.findIndex(([k]) => !got[k]);
  if (r && !again) {
    const low = ["lighten", "swap"].includes(r.band), [title, words] = low && easyWeek ? ["Good week for it", "It's an easy week already, so just do what's there."] : r.ease || !low ? SAY[r.band] : ["As planned", "Your call. Stop early if it isn't there."], sore = r.pain.length ? join(JOINTS.filter(([v]) => r.pain.includes(v)).map(([, n]) => n.toLowerCase())) : "";
    return `<section class="card ready" aria-live="polite"><h3 aria-level="2">${title}</h3><p>${words}${sore ? ` We've worked around your ${esc(sore)}.` : ""}</p><div class="links"><button class="text-btn" data-act="ready-pain">${sore ? "Change what's sore" : "Sore spot?"}</button>${r.record.stress <= 2 ? `<button class="text-btn" data-act="breathe" data-id="${s.rules.breathHolds ? "box" : "slow"}">Two calm minutes first</button>` : ""}${low && !easyWeek ? `<button class="text-btn" data-act="ready-full">${r.ease ? "Do the full one" : "Make it lighter"}</button>` : ""}<button class="text-btn" data-act="ready-again">Change</button></div></section>`;
  }
  const [key, title, low, high] = ASK[Math.max(0, step)];
  return `<section class="card ready"><div class="between"><h3 id="ready-q" aria-level="2">${title}</h3><span class="quiet small">${Math.max(0, step) + 1} of 4</span></div><div class="five" role="group" aria-labelledby="ready-q">${[1, 2, 3, 4, 5].map((n) => `<button data-act="ready-tap" data-k="${key}" data-v="${n}" aria-label="${n} out of 5${n === 1 ? `, ${low.toLowerCase()}` : n === 5 ? `, ${high.toLowerCase()}` : ""}"><i style="--n:${n}"></i></button>`).join("")}</div><div class="between ends" aria-hidden="true"><span>${low}</span><span>${high}</span></div></section>`;
}

// Shown instead of a session for the rest of the day.
export const stopCard = () => `<section class="card"><h2>Get this checked</h2><p>Chest pain or feeling faint when you exercise needs looking at.</p><p>If the pain is heavy, spreading, or you're short of breath, <b>call ${HELP.emergency.number}</b>. If not, <b>call ${HELP.urgent.number} today</b>.</p><div class="pair"><a class="btn" href="tel:${HELP.emergency.number}">Call ${HELP.emergency.number}</a><a class="btn plain" href="tel:${HELP.urgent.number}">Call ${HELP.urgent.number}</a></div><button class="text-btn" data-act="ready-unstop">I ticked that by mistake</button></section>`;

function pain() {
  const have = get("readiness", today())?.pain || [];
  sheet(`<h2>What hurts?</h2><p class="quiet">Just for today. We'll swap the lifts that load it.</p><div class="picks slim">${JOINTS.map(([v, n]) => `<label class="pick"><input type="checkbox" name="pain" value="${v}"${have.includes(v) ? " checked" : ""}><span>${n}</span></label>`).join("")}</div><button class="btn gold wide" data-act="ready-pain-save">Save</button><button class="btn plain wide" data-act="ready-chest">Chest pain, or feeling faint</button><p class="quiet">If it's sharp, swollen, or won't take your weight, leave it alone today and see your GP or a physio.</p>`, { label: "What hurts?", kind: "tall" });
}
const four = () => { const r = all("readiness").find((x) => x.on === today()); return r ? {} : { sleep: 3, energy: 3, soreness: 3, stress: 3 }; };
// Called from a session: this joint hurts today.
export const addPain = (joint) => save({ ...four(), pain: [...new Set([...(get("readiness", today())?.pain || []), joint])] });
export const stopToday = () => save({ ...four(), chest: true });
on({
  "ready-tap": (d) => { got[d.k] = +d.v; if (ASK.every(([k]) => got[k])) { const o = got; got = {}; again = false; save({ ...o, asPlanned: false }); } else changed(); },
  "ready-again": () => { got = {}; again = true; changed(); }, "ready-full": () => save({ asPlanned: !get("readiness", today())?.asPlanned }), "ready-pain": pain,
  "ready-pain-save": () => { const list = [...document.querySelectorAll(".sheet [name=pain]:checked")].map((x) => x.value); closeSheet(); save({ ...four(), pain: list }); showFlags(checkCare().show, changed); }, "ready-chest": () => { closeSheet(); save({ ...four(), chest: true }); scrollTo(0, 0); }, "ready-unstop": () => save({ chest: false }),
});
