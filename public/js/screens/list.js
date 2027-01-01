// The shopping list. Type it, tick it, clear it. It's kept by the week, so last week's never gets in the way.
import { $, esc, icon, on, plural, toast } from "../ui.js";
import { get, put } from "../log.js";
import { mondayOf, today } from "../dates.js";

const week = () => mondayOf(today());
const load = () => get("shoppingLists", week()) || { id: week(), version: 1, source: { kind: "user" }, weekOf: week(), items: [] };
const save = (l) => { const r = put("shoppingLists", l); if (!r.ok) toast(r.problems[0].message); };
export function html() {
  const l = load(), left = l.items.filter((i) => !i.ticked).length;
  return `<h1>Shop list</h1><form id="add-item" class="adder"><label class="sr" for="new-item">Add something</label><input id="new-item" class="line" maxlength="60" placeholder="Chicken, rice, peppers" autocomplete="off"><button class="btn gold">Add</button></form>
    ${l.items.length ? `<p class="quiet">${left ? `${plural(left, "thing")} to get` : "That's everything."}</p><ul class="ticks">${l.items.map((i, n) => `<li><label><input type="checkbox" data-act="list-tick" data-n="${n}"${i.ticked ? " checked" : ""}><span>${esc(i.label)}</span></label><button class="icon-btn" data-act="list-drop" data-n="${n}" aria-label="Take ${esc(i.label)} off the list">${icon("x", 20)}</button></li>`).join("")}</ul>${l.items.some((i) => i.ticked) ? `<button class="btn plain" data-act="list-clear">Clear what's ticked</button>` : ""}`
      : `<p class="quiet">Nothing on it yet. Add what you need, one at a time or with commas in between.</p>`}`;
}
let refresh = () => {}; export const onRefresh = (fn) => { refresh = fn; };
export function draw() { $("#add-item").onsubmit = (e) => { e.preventDefault(); const l = load(), words = $("#new-item").value.split(",").map((x) => x.trim()).filter(Boolean); if (!words.length) return; l.items.push(...words.map((label) => ({ label: label.slice(0, 60), aisle: "", ticked: false, typedByHand: true }))); save(l); refresh(); $("#new-item").focus(); }; }
const edit = (fn) => { const l = structuredClone(load()); fn(l); save(l); refresh(); };
on({ "list-tick": (d, el) => edit((l) => { l.items[+d.n].ticked = el.checked; }), "list-drop": (d) => edit((l) => l.items.splice(+d.n, 1)), "list-clear": () => edit((l) => { l.items = l.items.filter((i) => !i.ticked); }) });
