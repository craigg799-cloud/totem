// TOTEM body-map figure: a flat SVG mannequin (front, back, side) built from point lists at startup, so the file stays small
// and there is no image to download. It only knows muscle ids (js/muscles.js), never exercises, so it can be reused for a
// "this week" figure (paint with levels) and replaced by a 3D model later without touching the exercise data.
// Left half of front/back is drawn and mirrored; the "Left" view is the side view flipped; the turntable squashes views on X.

const G = {
 front: {
  base: [[[52,82,55,71,63,66,70,70,71,98,67,124,65,142,63,166,59,196,60,212,56,226,49,229,42,222,41,206,43,194,45,166,47,140,49,112],1],[[75,194,86,190,99,192,99,226,97,262,96,268,98,288,95,320,94,348,95,366,93,380,84,385,73,381,72,368,78,350,80,322,75,290,76,268,71,246,71,218],1],[[100,62,110,62,122,63,132,67,134,78,129,100,124,124,121,146,121,164,126,178,127,198,100,200,73,198,74,178,79,164,79,146,76,124,71,100,66,78,68,67,78,63,90,62],0],[[100,12,110,14,116,24,115,36,108,48,100,52,92,48,85,36,84,24,90,14],0],[[91,46,109,46,109,66,91,66],0]],
  mus: [
   ["traps",[92,62,84,64,74,70,82,72,92,68],1],
   ["front_delts",[60,68,67,66,73,72,73,92,67,96,60,91,58,79],1],
   ["side_delts",[52,84,53,74,60,67,58,79,60,91,54,93],1],
   ["chest",[99,74,90,70,80,70,73,76,73,88,80,98,90,103,99,101],1],
   ["biceps",[56,94,64,93,68,100,66,116,62,130,54,128,52,114],1],
   ["forearms",[49,142,62,146,62,166,58,194,46,190,46,166],1],
   ["abs",[99,106,90,106,88,124,89,144,91,162,99,168],1],
   ["obliques",[87,106,79,112,76,130,79,150,84,165,90,165,88,146,87,126],1],
   ["hip_flexors",[90,170,99,172,99,192,92,190,86,180],1],
   ["quads",[76,200,88,196,96,204,97,230,95,256,92,268,80,268,74,240],1],
   ["adductors",[96,204,99,198,99,240,96,252,97,230],1],
   ["shins",[81,284,86,282,87,312,86,346,82,346,80,316],1],
   ["calves",[75,286,80,284,80,316,82,346,78,346,74,318],1],
  ],
  ln: [["M90 126 L99 126",1],["M90 146 L99 146",1],["M99.5 106 L99.5 168",1]],
  hair: "M86 28 C84 14 92 10 100 10 C108 10 116 14 114 28 C111 21 106 18 100 18 C94 18 89 21 86 28 Z",
 },
 back: {
  base: [[[52,82,55,71,63,66,70,70,71,98,67,124,65,142,63,166,59,196,60,212,56,226,49,229,42,222,41,206,43,194,45,166,47,140,49,112],1],[[75,194,86,190,99,192,99,226,97,262,96,268,98,288,95,320,94,348,95,366,93,380,84,385,73,381,72,368,78,350,80,322,75,290,76,268,71,246,71,218],1],[[100,62,110,62,122,63,132,67,134,78,129,100,124,124,121,146,121,164,126,178,127,198,100,200,73,198,74,178,79,164,79,146,76,124,71,100,66,78,68,67,78,63,90,62],0],[[100,12,110,14,116,24,115,36,108,48,100,52,92,48,85,36,84,24,90,14],0],[[91,46,109,46,109,66,91,66],0]],
  mus: [
   ["traps",[99,58,88,64,74,71,80,84,90,94,99,100],1],
   ["rear_delts",[60,68,67,66,73,72,73,92,67,96,60,91,58,79],1],
   ["side_delts",[52,84,53,74,60,67,58,79,60,91,54,93],1],
   ["upper_back",[99,102,90,98,85,106,88,118,99,124],1],
   ["lats",[86,98,78,94,73,100,75,120,81,140,90,154,92,140,89,122,85,110],1],
   ["lower_back",[99,128,92,128,90,146,92,164,99,176],1],
   ["triceps",[56,94,64,93,68,100,66,116,62,130,54,128,52,114],1],
   ["forearms",[49,142,62,146,62,166,58,194,46,190,46,166],1],
   ["glutes",[99,182,88,178,77,182,74,196,80,212,90,216,99,212],1],
   ["hamstrings",[76,218,88,220,98,218,97,240,95,262,80,264,74,242],1],
   ["calves",[79,278,91,276,95,296,92,322,88,346,82,346,78,322,76,296],1],
  ],
  ln: [["M99.5 62 L99.5 182",1],["M91 124 C94 126 97 126 99 126",1]],
  hair: "M85 34 C83 14 92 10 100 10 C108 10 117 14 115 34 C111 30 106 28 100 28 C94 28 89 30 85 34 Z",
 },
 side: {
  base: [[[94,52,91,62,84,74,80,90,80,110,84,130,86,146,80,164,73,180,72,196,75,210,79,232,83,252,84,268,80,286,80,306,85,330,88,350,87,366,86,382,100,386,126,386,130,378,124,368,112,356,111,338,113,318,115,296,117,274,121,252,123,228,122,204,121,184,120,160,122,140,125,118,128,98,124,80,116,68,110,58,108,50],0],[[104,12,114,14,120,24,124,36,119,40,118,46,110,52,100,52,92,46,88,34,89,22,95,14],0],[[93,46,110,46,112,66,92,66],0]],
  mus: [
   ["traps",[92,56,104,60,110,62,104,72,94,80,86,72],0],
   ["chest",[110,72,120,76,127,94,125,112,118,116,110,108,107,90],0],
   ["abs",[114,118,122,128,121,150,120,176,112,176,110,150,111,128],0],
   ["hip_flexors",[110,178,120,182,122,200,114,208,108,196],0],
   ["upper_back",[82,82,92,84,94,104,88,114,80,106,79,92],0],
   ["lats",[80,112,90,116,94,134,88,146,82,136],0],
   ["lower_back",[83,138,91,146,90,166,82,172,78,160],0],
   ["glutes",[72,180,84,168,96,176,98,196,90,208,76,206,72,194],0],
   ["quads",[98,202,112,206,120,214,121,240,117,268,100,268,98,240],0],
   ["hamstrings",[76,210,90,212,97,208,98,240,98,268,84,268,80,244],0],
   ["calves",[82,278,94,276,96,300,94,326,88,342,83,322,80,298],0],
   ["shins",[104,284,112,282,112,316,108,342,103,342,102,312],0],
   ["rear_delts",[90,82,93,71,98,68,98,98,92,96],0],
   ["side_delts",[98,68,105,67,106,100,98,98],0],
   ["front_delts",[105,67,112,74,114,88,112,98,106,100],0],
   ["triceps",[93,100,99,100,105,102,105,134,96,134,94,118],0],
   ["biceps",[106,102,112,100,112,120,111,134,106,134,105,118],0],
   ["forearms",[96,138,111,138,113,160,112,190,98,190,97,160],0],
  ],
  ln: [],
  hair: "M92 30 C89 14 98 11 106 12 C114 12 119 18 119 25 C112 21 105 20 99 23 C96 25 94 27 92 30 Z",
  arm: ["rear_delts","side_delts","front_delts","triceps","biceps","forearms"], armbase: [91,74,98,67,108,68,114,78,113,98,110,118,111,134,113,160,112,188,114,206,112,218,106,226,99,224,96,210,97,190,96,162,94,134,92,110,90,90],
 },
};

const MIRROR = 'transform="matrix(-1 0 0 1 200 0)"';
const n1 = (v) => +v.toFixed(1);
function smooth(p) {                      // closed Catmull-Rom spline through flat [x,y,x,y...] points -> SVG path
  const N = p.length / 2, P = (i) => [p[((i % N + N) % N) * 2], p[((i % N + N) % N) * 2 + 1]];
  let d = `M${p[0]} ${p[1]}`;
  for (let i = 0; i < N; i++) {
    const a = P(i - 1), b = P(i), c = P(i + 1), e = P(i + 2);
    d += `C${n1(b[0] + (c[0] - a[0]) / 6)} ${n1(b[1] + (c[1] - a[1]) / 6)} ${n1(c[0] - (e[0] - b[0]) / 6)} ${n1(c[1] - (e[1] - b[1]) / 6)} ${c[0]} ${c[1]}`;
  }
  return d + "Z";
}
const cache = {};
function parts(view) {
  if (cache[view]) return cache[view];
  const g = G[view];
  const base = g.base.map(([p, m]) => { const d = smooth(p); return `<path d="${d}"/>` + (m ? `<path d="${d}" ${MIRROR}/>` : ""); }).join("");
  const arm = new Set(g.arm || []);
  const mus = (list, act) => list.map(([id, p, both]) => { const d = smooth(p), a = `class="m" data-m="${id}"${act ? ` data-act="${act}" data-v="${id}"` : ""}`; return `<path ${a} d="${d}"/>` + (both ? `<path ${a} d="${d}" ${MIRROR}/>` : ""); }).join("");
  const lines = g.ln.map(([d, both]) => `<path class="ln" d="${d}"/>` + (both ? `<path class="ln" d="${d}" ${MIRROR}/>` : "")).join("");
  const hair = `<path class="hair" d="${g.hair}"/>`;
  return (cache[view] = { base, mus, arm, lines, hair, g });
}
// One figure. ctx tags what it is showing ("map", "ex", "sheet", later "week"); act makes muscles tappable.
export function figure(view, ctx = "", act = "") {
  const { base, mus, arm, lines, hair, g } = parts(view);
  const body = mus(g.mus.filter((m) => !arm.has(m[0]) || view !== "side"), act);
  let armG = "";
  if (view === "side") armG = `<g><path class="ab" d="${smooth(g.armbase)}"/>${mus(g.mus.filter((m) => arm.has(m[0])).slice(-6), act)}</g>`;
  return `<svg class="mq" data-ctx="${ctx}" data-view="${view}" viewBox="30 6 140 384" xmlns="http://www.w3.org/2000/svg"><g class="bo">${base}</g><g class="bf">${base}</g><g>${body}${lines}${hair}${armG}</g></svg>`;
}
export const miniFigure = (view, flip) => `<svg class="mini" viewBox="30 6 140 384"${flip ? ' style="transform:scaleX(-1)"' : ""}><g class="bo">${parts(view).base}</g></svg>`;

// Light muscles on every figure under root: ids in main (bright), helpers (dim), or levels {id: 0-4} for a heat map.
export function paint(svg, { main = [], helpers = [], levels = null } = {}) {
  const M = new Set(main), H = new Set(helpers);
  let any = false;
  svg.querySelectorAll(".m").forEach((p) => {
    const id = p.dataset.m, c = p.classList;
    c.remove("main", "help"); p.removeAttribute("data-l");
    if (levels) { if (levels[id]) p.dataset.l = levels[id]; any = true; }
    else if (M.has(id)) { c.add("main"); any = true; } else if (H.has(id)) { c.add("help"); any = true; }
  });
  svg.classList.toggle("has", any);
}

// Turntable: four flat views stacked, each squashed on X by cos(angle away from camera). GPU-only, no WebGL.
export const TURN = [["front", 0, "Front"], ["side", 90, "Right"], ["back", 180, "Back"], ["side", 270, "Left"]];
export function turntable(height, ctx = "map", act = "") {
  return `<div class="stage tt" style="height:${height}px">${TURN.map(([v, a]) => `<div class="v ${a === 270 ? "flip" : ""}" data-a="${a}">${figure(v, ctx, act)}</div>`).join("")}<div class="floor"></div></div>`;
}
export function setAngle(a) {
  document.querySelectorAll(".tt .v").forEach((el) => {
    const d = Math.abs((((a - +el.dataset.a) % 360) + 540) % 360 - 180);          // 0..180 away from the camera
    const c = Math.cos(Math.min(d, 90) * Math.PI / 180), flip = el.classList.contains("flip") ? -1 : 1;
    el.style.transform = `scaleX(${(Math.max(c, 0.001) * flip).toFixed(3)})`;
    el.style.opacity = d >= 90 ? 0 : Math.min(1, c * 1.6).toFixed(2);
    el.style.pointerEvents = d < 40 ? "auto" : "none";
  });
  const k = document.querySelector(".track .knob");
  if (k) k.style.left = Math.min(100, (((a % 360) + 360) % 360) / 270 * 100) + "%";
  document.querySelectorAll("[data-turn]").forEach((b) => b.classList.toggle("on", Math.abs((((a - +b.dataset.turn) % 360) + 540) % 360 - 180) < 45));
}
