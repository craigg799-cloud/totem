// One small line chart: a number over time. The line is the thing to read, and the dots are single days behind it.
// Tap, drag or hover to read any point. Every chart comes with its numbers in words or a list as well.
import { $, esc } from "./ui.js";
import { daysBetween, shortDay } from "./dates.js";

export const chartBox = (id, label) => `<div class="chart" id="${id}" role="img" aria-label="${esc(label)}"></div>`;
const nice = (lo, hi) => { if (hi - lo < 0.2) { lo -= 0.5; hi += 0.5; } const raw = (hi - lo) / 2, p = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map((x) => x * p).find((x) => x >= raw), from = Math.floor(lo / step) * step; return Array.from({ length: Math.ceil((hi - from) / step - 1e-9) + 1 }, (_, i) => +(from + i * step).toFixed(3)); };

// line: [{ on, y }] oldest first. dots: the same, drawn small. band: [{ on, lo, hi }], shaded behind the line: how far a reading can wobble. show: turns a value into words, like "77.1 kg".
export function drawChart(id, { line, dots = [], band = [], show = String }) {
  const box = $("#" + id); if (!box || line.length < 2) return; const rem = parseFloat(getComputedStyle(document.documentElement).fontSize), W = box.clientWidth, small = rem * 0.85, H = Math.round(Math.min(W * 0.52, 210) + small);
  const all = [...line, ...dots, ...band.flatMap((b) => [{ on: b.on, y: b.lo }, { on: b.on, y: b.hi }])], ticks = nice(Math.min(...all.map((p) => p.y)), Math.max(...all.map((p) => p.y))), lo = ticks[0], hi = ticks.at(-1), first = all.map((p) => p.on).sort()[0], span = Math.max(1, daysBetween(first, line.at(-1).on));
  const L = Math.ceil(Math.max(...ticks.map((t) => show(t).length)) * small * 0.56) + 8, R = 14, T = small + 6, B = small * 1.7, x = (on) => L + ((W - L - R) * daysBetween(first, on)) / span, y = (v) => T + (H - T - B) * (1 - (v - lo) / (hi - lo)), last = line.at(-1), f = (n) => n.toFixed(1);
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${ticks.map((t) => `<line class="grid" x1="${L}" x2="${W - R}" y1="${f(y(t))}" y2="${f(y(t))}"/><text x="${L - 8}" y="${f(y(t) + small * 0.34)}" text-anchor="end">${esc(show(t))}</text>`).join("")}
    <text x="${L}" y="${f(H - 4)}">${shortDay(first).slice(4)}</text><text x="${W - R}" y="${f(H - 4)}" text-anchor="end">${shortDay(last.on).slice(4)}</text>
    ${dots.map((p) => `<circle class="dot" cx="${f(x(p.on))}" cy="${f(y(p.y))}" r="2.6"/>`).join("")}${band.length > 1 ? `<path class="wobble" d="${[...band.map((b) => [b.on, b.hi]), ...[...band].reverse().map((b) => [b.on, b.lo])].map(([on, v], i) => `${i ? "L" : "M"}${f(x(on))} ${f(y(v))}`).join("")}Z"/>` : ""}<path class="trend" d="${line.map((p, i) => `${i ? "L" : "M"}${f(x(p.on))} ${f(y(p.y))}`).join("")}"/><circle class="end" cx="${f(x(last.on))}" cy="${f(y(last.y))}" r="5"/>
    <g class="cross" hidden><line y1="${T}" y2="${H - B}"/><circle r="5"/></g></svg><div class="tip" hidden></div>`;
  const cross = $(".cross", box), tip = $(".tip", box), at = (e) => {
    const px = e.clientX - box.getBoundingClientRect().left, p = line.reduce((a, b) => (Math.abs(x(b.on) - px) < Math.abs(x(a.on) - px) ? b : a)), cx = x(p.on); cross.removeAttribute("hidden"); tip.hidden = false; $("line", cross).setAttribute("x1", cx); $("line", cross).setAttribute("x2", cx); $("circle", cross).setAttribute("cx", cx); $("circle", cross).setAttribute("cy", y(p.y));
    tip.innerHTML = `<b>${esc(show(p.y))}</b><span>${shortDay(p.on)}</span>`; const w = tip.offsetWidth; tip.style.left = `${Math.max(0, Math.min(W - w, cx - w / 2))}px`;
  }, off = () => { cross.setAttribute("hidden", ""); tip.hidden = true; };
  box.onpointerdown = box.onpointermove = (e) => { if (e.pointerType === "mouse" || e.buttons || e.type === "pointerdown") at(e); }; box.onpointercancel = off; box.onpointerleave = (e) => { if (e.pointerType === "mouse") off(); };      // after a tap the reading stays up
}
