// Draws the Totem: twelve carved blocks, oak at the bottom, then stone, bronze and gold. Plain shapes of our own: rings, chevrons, plates and peaks.
import { BLOCKS } from "./engine/levels.js";
const INK = { Oak: ["#a06a3c", "#c48c57", "#5f3a1c"], Stone: ["#948c7e", "#b9b1a2", "#544e44"], Bronze: ["#b0702f", "#d99a55", "#6b3d12"], Gold: ["#e3a32c", "#f6cc6c", "#8a5a08"] };
// One carving for each block, drawn in a 100 by 28 box.
const CUT = [
  '<circle cx="50" cy="14" r="10"/><circle cx="50" cy="14" r="6"/><circle cx="50" cy="14" r="2"/><path d="M12 9h18M12 19h18M70 9h18M70 19h18"/>', '<path d="M10 20l10-12 10 12 10-12 10 12 10-12 10 12 10-12 10 12"/>', '<path d="M12 22a12 12 0 0 1 24 0M38 22a12 12 0 0 1 24 0M64 22a12 12 0 0 1 24 0M18 22a6 6 0 0 1 12 0M44 22a6 6 0 0 1 12 0M70 22a6 6 0 0 1 12 0"/>',
  '<path d="M10 10c7-6 13 6 20 0s13 6 20 0 13 6 20 0 13 6 20 0M10 19c7-6 13 6 20 0s13 6 20 0 13 6 20 0 13 6 20 0"/>', '<path d="M10 8h14v12h14V8h14v12h14V8h14v12h10"/>', '<path d="M20 5l9 9-9 9-9-9zM50 5l9 9-9 9-9-9zM80 5l9 9-9 9-9-9z"/>',
  '<path d="M14 14h72"/><circle cx="26" cy="14" r="9"/><circle cx="26" cy="14" r="3"/><circle cx="74" cy="14" r="9"/><circle cx="74" cy="14" r="3"/>', '<path d="M50 24V8M50 24L36 10M50 24l14-14M50 24l-27-9M50 24l27-9M12 24h76"/>', '<path d="M12 22c8 0 14-6 14-15 8 1 12 7 12 15M38 22c0-8 4-14 12-15 8 1 12 7 12 15M62 22c0-8 4-14 12-15 0 9 6 15 14 15"/>',
  '<path d="M10 23l18-16 10 9 12-11 12 11 10-9 18 16"/><path d="M24 23l4-4 4 4M68 23l4-4 4 4"/>', '<circle cx="50" cy="14" r="6"/><path d="M50 3v3M50 22v3M36 14h-5M69 14h-5M40 5l3 3M60 5l-3 3M40 23l3-3M60 23l-3-3M12 9l10 5-10 5M88 9l-10 5 10 5"/>', '<path d="M14 23V9l12 7 12-11 12 11L62 5l12 11 12-7v14z"/><path d="M22 23h56"/>',
];
// n blocks are carved. share is how far the next one has come, 0 to 1. fresh makes the top one drop into place.
export function totemArt(n, share = 0, { fresh = false, height = 372 } = {}) {
  const H = 28, GAP = 3, W = 120, tall = BLOCKS.length * (H + GAP);
  const block = (b, i) => {
    const w = 112 - i * 2.2, x = (W - w) / 2, y = tall - (i + 1) * (H + GAP), [base, light, dark] = INK[b.kind], on = i < n, next = i === n;
    if (!on) return `<g class="soon-block"><rect x="${x}" y="${y}" width="${w}" height="${H}" rx="5"/>${next && share > 0 ? `<rect class="grow" x="${x}" y="${y + H * (1 - share)}" width="${w}" height="${H * share}" rx="5"/>` : ""}</g>`;
    return `<g${fresh && i === n - 1 ? ' class="fresh"' : ""}><rect x="${x}" y="${y}" width="${w}" height="${H}" rx="5" fill="${base}"/><path d="M${x + 5} ${y + 1.5}h${w - 10}" stroke="${light}" stroke-width="2" stroke-linecap="round"/><path d="M${x + 5} ${y + H - 1.5}h${w - 10}" stroke="${dark}" stroke-width="2" stroke-linecap="round" opacity=".55"/><g transform="translate(${x + (w - 92) / 2} ${y + 1}) scale(.92)" fill="none" stroke="${dark}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">${CUT[i]}</g></g>`;
  };
  return `<svg class="totem" viewBox="0 0 ${W} ${tall + 8}" height="${height}" role="img" aria-label="Your Totem. ${n ? `${n} of 12 blocks, up to ${BLOCKS[n - 1].name}` : "Not started yet"}"><path d="M4 ${tall + 2}h${W - 8}" stroke="var(--line)" stroke-width="3" stroke-linecap="round"/>${BLOCKS.map(block).join("")}</svg>`;
}
