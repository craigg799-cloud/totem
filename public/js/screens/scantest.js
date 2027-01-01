// The scanner's test, behind the testers' menu. It runs the same scan as everyone gets, keeps the numbers apart from anyone's log, and says which lines hold steady.
import { $, closeSheet, esc, on, onChange, sheet, toast } from "../ui.js";
import { readJSON, remove, writeJSON } from "../keys.js";
import { today } from "../dates.js";
import { num } from "../units.js";
import { now } from "../state.js";
import { MEASURES } from "../engine/scan.js";
import { leanCheck, limitOf, merge, NEED, pack, unpack, verdict, WHO } from "../engine/scantest.js";
import { canScan } from "./scans.js";
import { testScan } from "./scan.js";

let who = "A"; const load = () => readJSON("scanTest") || { phone: Math.random().toString(36).slice(2, 6).padEnd(4, "0"), model: "", rows: [], lean: {} }, keep = (t) => writeJSON("scanTest", t), mine = (t, w) => t.rows.filter((r) => r.phone === t.phone && r.who === w).length;
const unit = (id, v) => `${num(v, MEASURES[id].unit === "gap" ? 2 : 1)}${{ deg: "°", pct: "%", gap: "" }[MEASURES[id].unit]}`, STATE = { waiting: "", steady: "Steady", unsteady: "Not steady yet" };
export const testRow = () => (canScan(now()) ? `<button class="line-row" data-act="scan-test"><span><b>Scanner test</b><small>Ten people, three scans each, five phones</small></span></button>` : "");
function page() {
  const t = load(), v = verdict(t.rows), n = mine(t, who) + 1, lean = leanCheck(t.lean.level, t.lean.leaning), left = [v.more.people && `${v.more.people} more ${v.more.people === 1 ? "person" : "people"}`, v.more.phones && `${v.more.phones} more ${v.more.phones === 1 ? "phone" : "phones"}`].filter(Boolean).join(" and ");
  sheet(`<h2>Scanner test</h2><p>Does the same person read the same, three times running? Scan ${NEED.people} people, ${NEED.scans} times each, on ${NEED.phones} phones or more. A mix of skin tones, sizes, clothes and rooms tells you the most.</p><p class="quiet">Between scans, pick the phone up and stand it up again. Use letters, not names.</p>
    <div class="field"><label class="field-name" for="st-model">Which phone is this?</label><div class="field-in"><input id="st-model" data-on="st-model" value="${esc(t.model)}" maxlength="40" autocomplete="off"></div></div>
    <h3>Who's next?</h3><div class="chips" role="group" aria-label="Who's next">${WHO.map((w) => `<button class="mini${w === who ? " on" : ""}" aria-pressed="${w === who}" data-act="st-who" data-w="${w}">${w}${mine(t, w) ? ` ${mine(t, w)}/${NEED.scans}` : ""}</button>`).join("")}</div><button class="btn gold wide" data-act="st-go">Scan person ${who}, number ${n}</button>
    <h3>So far</h3><p class="quiet">${v.people} of ${NEED.people} people done, on ${v.phones} of ${NEED.phones} phones.${v.enough ? "" : ` ${left[0]?.toUpperCase() || ""}${left.slice(1)} to go.`}</p>${v.lines.map((l) => `<div class="line-row still-row"><span><b>${MEASURES[l.id].name}</b><small>${l.people ? `Usually within ${unit(l.id, l.typical)}, at worst ${unit(l.id, l.worst)}. ${l.within} of ${l.people} held inside ${unit(l.id, limitOf(l.id))}.` : "Nothing to compare yet"}</small></span><b>${STATE[l.state]}</b></div>`).join("")}
    ${v.enough ? `<p class="note">${v.lines.every((l) => l.state === "steady") ? "Every line held steady. The scan has passed, so trends and the build rating can be switched on in settings.js." : `A line that isn't steady shouldn't be shown yet. In settings.js, set hideLines to [${v.lines.filter((l) => l.state !== "steady").map((l) => `"${l.id}"`).join(", ")}]. Or send these numbers back to whoever's building the app.`}</p>` : ""}
    <h3>Is the phone's lean taken out?</h3><p class="quiet">Scan one person twice: once with the phone level, then with it leaning about five degrees to one side. Both should read the same.</p><div class="pair"><button class="btn" data-act="st-lean" data-k="level">Level${t.lean.level ? " ✓" : ""}</button><button class="btn" data-act="st-lean" data-k="leaning">Leaning${t.lean.leaning ? " ✓" : ""}</button></div>${lean ? `<p class="${lean === "good" ? "quiet" : "note"}" id="st-lean-says">${{ good: "Good. Both read the same on this phone.", more: "Lean it a bit more for the second one, and scan again.", bad: "They don't match, so this phone's lean isn't being taken out properly. Please report this one." }[lean]}</p>` : ""}
    <h3>Put five phones together</h3><p class="quiet">Copy each phone's numbers, send them to one phone and paste them here.</p><button class="btn wide" data-act="st-copy"${t.rows.length ? "" : " disabled"}>Copy this phone's numbers</button><textarea id="st-paste" aria-label="Another phone's numbers" placeholder="Paste another phone's numbers"></textarea><button class="btn wide" data-act="st-add">Add them</button><button class="text-btn" data-act="st-clear">Clear the test</button>`, { label: "Scanner test", kind: "tall" });
}
// Called straight from a tap, like any scan. What comes back is the same record a real scan would save, and it goes in the test's own box.
const scan = (steps, then) => testScan({ steps, done: (rec, more) => { const values = Object.fromEntries(Object.entries(rec?.measures || {}).map(([id, m]) => [id, m.value])); then(values, more); page(); } });
on({
  "scan-test": page, "st-who": (d) => { who = d.w; page(); },
  "st-go": () => scan(undefined, (values, { fps }) => { const t = load(), n = Math.max(0, ...t.rows.filter((r) => r.phone === t.phone && r.who === who).map((r) => r.n)) + 1; t.rows.push({ phone: t.phone, model: t.model, who, n, on: today(), fps, values }); keep(t); toast(Object.keys(values).length ? "Kept for the test." : "No steady reading. That's kept too."); if (mine(t, who) >= NEED.scans) who = WHO.find((w) => mine(t, w) < NEED.scans) || who; }),
  "st-lean": (d) => scan(["front"], (values, { lean }) => { const t = load(); t.lean = { ...t.lean, [d.k]: { values, lean } }; keep(t); }),
  "st-copy": async () => { try { await navigator.clipboard.writeText(pack(load().rows)); toast("Copied. It's only letters and numbers."); } catch (e) { toast("Your browser blocked that."); } },
  "st-add": () => { const rows = unpack($("#st-paste").value); if (!rows) return toast("That doesn't look like another phone's numbers."); const t = load(); t.rows = merge(t.rows, rows); keep(t); page(); toast("Added."); },
  "st-clear": (d, b) => { if (!b.dataset.sure) { b.dataset.sure = "1"; b.textContent = "Tap again to clear it for good"; return; } remove("scanTest"); who = "A"; page(); },
});
onChange({ "st-model": (f) => { const t = load(); t.model = f.value.trim(); for (const r of t.rows) if (r.phone === t.phone) r.model = t.model; keep(t); } });
