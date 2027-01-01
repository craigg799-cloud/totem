// Health wins, on Progress and in Settings only: waist, resting heart rate, sleep and, for anyone who wants it, blood pressure. And a page of plain facts to show a GP.
// Nothing here changes a workout, a programme or a meal, and nothing here ever tells anyone to change a medicine. The words are in data/health-words.js.
import { $, closeSheet, esc, icon, on, onChange, sheet, toast } from "../ui.js";
import { readJSON, writeJSON } from "../keys.js";
import { all, drop, get, put } from "../log.js";
import { addDays, shortDay, today } from "../dates.js";
import { HELP } from "../safety.js";
import { chartBox, drawChart } from "../chart.js";
import { ASK, FLAGS, FOOT, HOW, INTRO, MEDICINE, SHARE, WINS } from "../data/health-words.js";
import { fullDay, pressure, pressureFlag, pulseFlag, recent, series, shift, summary, wins } from "../engine/health.js";
import { change, history, PARTS } from "../engine/tape.js";
import { supplement } from "../data/supplements.js";
import { length, num, typed } from "../units.js";
import { now } from "../state.js";

let refresh = () => {}; export const onHealth = (fn) => { refresh = fn; };
const wantsBp = () => readJSON("health")?.bp === true, WAIST = PARTS.find((p) => p.id === "waist"), days = () => all("healthDays"), hasMedicine = (s) => s.profile.health.flags.some((f) => ["medicines", "bloodPressure", "diabetes", "heart", "kidney"].includes(f));
const tape = (s) => { const list = history(all("measurements"), WAIST), c = change(list); return { list, c, waist: c ? { was: list[0].y, now: list.at(-1).y, from: c.from } : null }; }, hidesWaist = (s) => s.rules.hideNumbers || s.profile.health.flags.includes("pregnant");
const hours = (n) => { const all = Math.round(n * 12) * 5, h = Math.floor(all / 60), m = all % 60; return [h && `${h} h`, (m || !h) && `${m} min`].filter(Boolean).join(" "); };                                    // to the nearest five minutes

const moved = (by, unit, from) => (Math.abs(by) < 0.5 ? `Steady since ${shortDay(from)}` : `${by < 0 ? "Down" : "Up"} ${unit(Math.abs(by))} since ${shortDay(from)}`);
function rows(s) {
  const d = days(), t = tape(s), pulse = series(d, "bpm"), sleep = series(d, "sleepHours"), p = pressure(d), ps = shift(pulse), ss = shift(sleep, 5), u = s.profile.units, row = (act, name, big, sub) => `<button class="line-row" ${act}><span><b>${name}</b><small>${sub}</small></span>${big ? `<b>${big}</b>` : icon("next", 20)}</button>`, open = (id) => `data-act="health-open" data-id="${id}"`, add = 'data-act="health-add"';
  return [!hidesWaist(s) && row('data-act="tape"', "Waist", t.list.length ? length(t.list.at(-1).y, u) : "", t.c ? (t.c.same ? `About the same since ${shortDay(t.c.from)}` : moved(t.c.by, (n) => length(n, u), t.c.from)) : t.list.length ? "Measure again in about a month" : "One minute with a tape"),
    row(pulse.length ? open("bpm") : add, "Resting heart rate", pulse.length ? `${Math.round(recent(pulse, pulse.length > 2 ? 3 : 1))}` : "", ps ? moved(ps.by, (n) => `${Math.round(n)}`, ps.from) : pulse.length > 2 ? "Beats a minute, averaged" : "Beats a minute, sitting still"),
    row(sleep.length ? open("sleepHours") : add, "Sleep", sleep.length ? hours(recent(sleep, 7)) : "", ss ? moved(ss.by, hours, ss.from) : sleep.length ? "A night, on average" : "Hours a night"),
    wantsBp() && row(p ? open("bp") : add, "Blood pressure", p ? `${p.sys}/${p.dia}` : "", p ? `Average of ${p.n} reading${p.n > 1 ? "s" : ""}` : "Top and bottom number")].filter(Boolean).join("");
}
// The calm notes for averages that are worth showing someone.
function notes(s) { const d = days(), p = wantsBp() && pressure(d), a = p && pressureFlag(p, s.person, p.n >= 4), b = pulseFlag(series(d, "bpm")); return [a, b].filter((f) => f && (FLAGS[f].calm || f !== "pulse")).map((f) => `<p class="note">${FLAGS[f].say}${FLAGS[f].calm ? "" : ` ${FLAGS[f].now}`}</p>`).join(""); }
export function healthSection(s) {
  const d = days(), t = tape(s), good = wins({ days: d, waist: t.waist, person: s.person, mode: s.goal?.mode, hide: hidesWaist(s) }), u = s.profile.units, any = d.length || t.list.length;
  const say = (w) => ({ waist: () => `${length(w.by, u)} off your waist`, bpm: () => `Resting heart rate down ${Math.round(w.by)}`, sleep: () => `${hours(w.by)} more sleep a night`, bp: () => `Blood pressure from ${w.was.sys}/${w.was.dia} to ${w.now.sys}/${w.now.dia}` })[w.id]();
  return `<section id="health"><h2>Health wins</h2>${good.length ? `<ul class="bests">${good.map((w) => `<li>${icon("star", 20)}<div><b>${say(w)}</b><small>${WINS[w.id]}</small></div></li>`).join("")}</ul>` : `<p class="quiet">${INTRO}</p>`}${rows(s)}${notes(s)}
    <div class="pair"><button class="btn" data-act="health-add">Add a reading</button><button class="btn" data-act="health-gp">Show my GP</button></div>${any ? `<p class="quiet">${good.length || hasMedicine(s) ? (hasMedicine(s) ? MEDICINE : SHARE) : SHARE}</p>` : ""}</section>`;
}
// In Settings: the way in, and the blood pressure switch.
export const healthSettings = () => `<button class="line-row" data-act="health-add"><span><b>Health wins</b><small>Add your resting heart rate${wantsBp() ? ", sleep or blood pressure" : " or sleep"}</small></span>${icon("next", 20)}</button><button class="line-row" data-act="health-gp"><span><b>A page for my GP</b><small>Your readings as plain facts, to show or copy</small></span>${icon("next", 20)}</button><label class="switch"><span><b>Track blood pressure too</b><small>If you've got a monitor at home</small></span><input type="checkbox" role="switch" data-on="health-bp"${wantsBp() ? " checked" : ""}></label>`;

/* ---------- adding a reading ---------- */
function add() {
  const bp = wantsBp(), box = (id, name, unit, hint) => `<label class="field"><span class="field-name">${name}</span><span class="field-in"><input id="${id}" inputmode="decimal" autocomplete="off"><i>${unit}</i></span></label>${hint ? `<p class="quiet small">${hint}</p>` : ""}`;
  sheet(`<h2>Add a reading</h2><p class="quiet">Fill in what you've got.</p>${box("h-bpm", "Resting heart rate", "a minute", HOW.bpm)}${box("h-sleep", "Sleep last night", "hours", HOW.sleepHours)}${bp ? `<h3>Blood pressure</h3><div class="pair">${box("h-sys", "Top number", "")}${box("h-dia", "Bottom number", "")}</div><p class="quiet small">${HOW.bp}</p>` : '<button class="text-btn left" data-act="health-bp-on">Got a blood pressure monitor?</button>'}<label class="field"><span class="field-name">Day</span><input class="date" type="date" id="h-on"></label><p class="note bad" id="bad" role="alert" hidden></p><button class="btn gold wide" data-act="health-save">Save</button>`, { label: "Add a reading", kind: "tall" }); $("#h-on").value = today(); $("#h-on").max = today();
}
const no = (text) => { const b = $("#bad"); b.textContent = text; b.hidden = false; b.scrollIntoView({ block: "nearest" }); }, TEL = { urgent: HELP.urgent.number, emergency: HELP.emergency.number };
function save() {
  const read = (id) => typed($(`#${id}`)?.value), v = { bpm: read("h-bpm"), sleep: read("h-sleep"), sys: read("h-sys"), dia: read("h-dia") }, day = $("#h-on").value, on = day && day <= today() ? day : today();
  if (Object.values(v).some(Number.isNaN)) return no("Numbers only, please."); if (Object.values(v).every((x) => x == null)) return no("Fill in at least one."); if ((v.sys == null) !== (v.dia == null)) return no("Blood pressure needs both numbers."); if (v.sys != null && v.sys <= v.dia) return no("The top number should be the bigger one. Check the two.");
  if (v.bpm != null && (v.bpm < 25 || v.bpm > 220)) return no("That heart rate doesn't look right. Check the number."); if (v.sleep != null && (v.sleep < 0 || v.sleep > 20)) return no("That's a lot of sleep. Check the number."); if (v.sys != null && (v.sys < 50 || v.sys > 260 || v.dia < 30 || v.dia > 160)) return no("That blood pressure doesn't look right. Check the numbers.");
  const old = get("healthDays", on) || { id: on, version: 1, source: { kind: "user" }, on }, one = v.sys != null ? { sys: Math.round(v.sys), dia: Math.round(v.dia) } : null, r = put("healthDays", { ...old, ...(v.bpm != null ? { bpm: Math.round(v.bpm) } : {}), ...(v.sleep != null ? { sleepHours: Math.round(v.sleep * 10) / 10 } : {}), ...(one ? { bp: [...(old.bp || []), one].slice(-12) } : {}) }); if (!r.ok) return no(r.problems[0].message);
  closeSheet(); refresh(); const s = now(), f = (one && pressureFlag(one, s.person)) || (v.bpm != null && pulseFlag([{ y: v.bpm }])) || null; if (f) return warn(f); toast("Saved.");
}
function warn(id) { const f = FLAGS[id]; sheet(`<h2>${f.title}</h2><p>${f.say}</p><p class="note bad">${f.now}</p>${f.call.map((k) => `<a class="btn wide${k === "emergency" ? "" : " gold"}" href="tel:${TEL[k]}">Call ${TEL[k]}</a>`).join("")}<button class="btn plain wide" data-act="close-sheet">I've read this</button>`, { label: f.title }); }

/* ---------- one thing over time ---------- */
const NAMES = { bpm: "Resting heart rate", sleepHours: "Sleep", bp: "Blood pressure" };
function open(id) {
  const list = series(days(), id), show = { bpm: (y) => `${Math.round(y)}`, sleepHours: (y) => `${num(y)} h`, bp: (y) => `${Math.round(y)}` }[id], text = (d) => (id === "bp" ? d.bp.map((x) => `${x.sys}/${x.dia}`).join(", ") : id === "bpm" ? `${d.bpm} a minute` : hours(d.sleepHours));
  sheet(`<h2>${NAMES[id]}</h2>${list.length > 2 ? chartBox("health-chart", `${NAMES[id]}, ${show(list[0].y)} on ${shortDay(list[0].on)} and ${show(list.at(-1).y)} on ${shortDay(list.at(-1).on)}`) : ""}${id === "bp" && list.length > 2 ? '<p class="quiet small">The line is the top number, averaged for each day.</p>' : ""}${[...days()].filter((d) => (id === "bp" ? d.bp?.length : d[id] != null)).sort((a, b) => (a.on < b.on ? 1 : -1)).slice(0, 60).map((d) => `<div class="between past-row"><span>${shortDay(d.on)}</span><b>${text(d)}</b><button class="text-btn" data-act="health-drop" data-id="${esc(d.id)}" data-k="${id}">Delete</button></div>`).join("")}<button class="btn wide" data-act="health-add">Add a reading</button>`, { label: NAMES[id], kind: "tall" });
  if (list.length > 2) drawChart("health-chart", { line: list, show });
}

/* ---------- the page for a GP ---------- */
function facts(s) { const take = (readJSON("supps")?.take || []).map((id) => supplement(id)?.name).filter(Boolean); return summary({ days: days(), measurements: all("measurements"), sessions: s.sessions, person: s.person, goal: s.goal, hide: hidesWaist(s), supplements: take, day: s.day }); }
let page = []; const body = () => [`My readings, ${fullDay(today())}`, "Name:", page.filter((x) => $(`#gp-${x.id}`)?.checked).map((x) => `${x.name}: ${x.text}`).join("\n"), $("#gp-ask")?.checked ? $("#gp-ask").dataset.text : "", FOOT].filter(Boolean).join("\n\n");
function gp() {
  const s = now(), ask = hasMedicine(s) ? ASK.medicine : ASK.plain; page = facts(s); if (!page.length) return sheet(`<h2>A page for my GP</h2><p>There's nothing to show yet. Add a reading or two first.</p><button class="btn gold wide" data-act="health-add">Add a reading</button>`, { label: "A page for my GP" });
  sheet(`<h2>A page for my GP</h2><p class="quiet">Plain facts, ready to show on your phone or send ahead. Untick anything you'd rather leave out.</p>${page.map((x) => `<label class="pick slim-pick"><input type="checkbox" id="gp-${x.id}" checked><span><b>${esc(x.name)}</b><small>${esc(x.text)}</small></span></label>`).join("")}<label class="pick slim-pick"><input type="checkbox" id="gp-ask" data-text="${esc(ask)}" checked><span><b>A question to ask</b><small>${esc(ask)}</small></span></label>
    <p class="note">${MEDICINE}</p>${navigator.share ? '<button class="btn gold wide" data-act="health-share">Share it</button>' : ""}<button class="btn ${navigator.share ? "" : "gold "}wide" data-act="health-copy">Copy it</button><p class="quiet small">It stays on your phone until you send it. ${FOOT}</p>`, { label: "A page for my GP", kind: "tall" });
}
on({
  "health-add": add, "health-save": save, "health-open": (d) => open(d.id), "health-gp": gp, "health-bp-on": () => { writeJSON("health", { bp: true }); add(); },
  "health-drop": (d) => { const old = get("healthDays", d.id); if (!old) return; const { [d.k]: gone, ...rest } = old; rest.bpm != null || rest.sleepHours != null || rest.bp?.length ? put("healthDays", rest) : drop("healthDays", d.id); refresh(); series(days(), d.k).length ? open(d.k) : closeSheet(); },
  "health-share": async () => { try { await navigator.share({ title: "My readings", text: body() }); closeSheet(); } catch (e) { if (e.name !== "AbortError") toast("That didn't work. Copy it instead."); } },
  "health-copy": async () => { try { await navigator.clipboard.writeText(body()); closeSheet(); toast("Copied. Paste it wherever you need it."); } catch (e) { toast("Your browser blocked the copy. Show them this page instead."); } },
});
onChange({ "health-bp": (f, kind) => { if (kind === "change") { writeJSON("health", { bp: f.checked }); refresh(); } } });
