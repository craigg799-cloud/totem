// Who to call, and the kind message that goes with a red flag.
import { closeSheet, on, sheet } from "../ui.js";
import { HELP } from "../safety.js";
import { FLAGS } from "../engine/flags.js";
import { saveProfile } from "../profile.js";
import { ownPick, replan } from "../onboarding.js";

const B = HELP.beat, lines = `<dl class="facts">${B.lines.map(([place, n]) => `<div><dt>${place}</dt><dd><a href="tel:${n.replace(/ /g, "")}">${n}</a></dd></div>`).join("")}</dl><p>${B.hours}. <a href="https://${B.site}" target="_blank" rel="noopener noreferrer">${B.site}</a></p>`;
export function supportSheet() {
  sheet(`<h2>You're not on your own</h2><p>If food, weight or exercise is getting hard, your GP can help, and so can <b>${B.name}</b>, the UK eating disorder charity. It's free and you don't need a diagnosis.</p>${lines}<p class="quiet">Chest pain or fainting when you exercise: call ${HELP.emergency.number} if it's heavy or spreading, or you can't get your breath. Otherwise call ${HELP.urgent.number} today.</p>`, { label: "Help and support" });
}
// One at a time. after runs when the last one is closed.
export function showFlags(list, after = () => {}) {
  const [id, ...rest] = list; if (!id) return after(); const f = FLAGS[id];
  sheet(`<h2>${f.title}</h2><p>${f.say}</p>${f.support ? `<h3>You're not on your own</h3><p>Your GP can help with this, and so can <b>${B.name}</b>, the UK eating disorder charity. It's free and you don't need a diagnosis.</p>${lines}` : ""}${f.food ? '<button class="btn wide" data-act="flag-hide">Hide calories and weight</button>' : ""}<button class="btn gold wide" data-act="close-sheet">Carry on</button>`, { label: f.title, onClose: () => showFlags(rest, after) });
}
on({ "flag-hide": () => { saveProfile({ privacy: { hideNumbers: true } }); replan(ownPick()); closeSheet(); } });
