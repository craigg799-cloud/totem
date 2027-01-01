// Small helpers every screen uses. Screens are strings of HTML, and a tap on anything with data-act runs the action of that name.
export const $ = (q, el = document) => el.querySelector(q);
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const plural = (n, one, many = one + "s") => `${n.toLocaleString("en-GB")} ${n === 1 ? one : many}`;

// Runs one part of a page. If it ever fails, the rest of the page still shows, and the error goes where the feedback page can find it.
export const part = (fn, ...a) => { try { return fn(...a) ?? ""; } catch (e) { setTimeout(() => { throw e; }); return ""; } };

const acts = {}, changes = {};
export const on = (map) => Object.assign(acts, map);                 // taps:    data-act="name"
export const onChange = (map) => Object.assign(changes, map);        // fields:  data-on="name"
document.addEventListener("click", (e) => { const b = e.target.closest?.("[data-act]"); if (b && !b.disabled) acts[b.dataset.act]?.(b.dataset, b, e); });
for (const kind of ["input", "change"]) document.addEventListener(kind, (e) => { const f = e.target.closest?.("[data-on]"); if (f) changes[f.dataset.on]?.(f, kind, e); });

// A sheet that slides up over the page. The browser's own <dialog> keeps focus inside it, closes on Escape and puts focus back after.
let open = null;
export function sheet(html, { label = "", kind = "", onClose } = {}) {
  closeSheet(); const d = open = document.createElement("dialog"); d.className = ("sheet " + kind).trim(); d.setAttribute("aria-label", label); d.onclose = () => { d.remove(); if (open === d) open = null; onClose?.(); };
  d.innerHTML = `<div class="sheet-in"><button class="x" data-act="close-sheet" aria-label="Close">${icon("x")}</button>${html}</div>`;
  d.addEventListener("click", (e) => { if (e.target === d) d.close(); }); document.body.append(d); d.showModal(); d.scrollTop = 0; return d;
}
export function closeSheet() { const d = open; open = null; if (d) { d.close(); d.remove(); } }
export const sheetOpen = () => !!open;
on({ "close-sheet": () => closeSheet() });

let toastTimer = 0;
export function toast(text) {
  document.querySelectorAll(".toast").forEach((t) => t.remove()); const t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); (open || document.body).append(t);
  requestAnimationFrame(() => { t.textContent = text; }); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.remove(), 3200);
}

const ICONS = {
  x: '<path d="M6 6l12 12M18 6L6 18"/>', back: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', tick: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  file: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/>',
};
export const addIcons = (more) => Object.assign(ICONS, more);
export const icon = (name, size = 24) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ""}</svg>`;
