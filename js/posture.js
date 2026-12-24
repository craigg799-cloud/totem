// Self-guided Alignment & Posture Check-In and corrective warm-up drills for the Progress tab.
// General mobility and movement-prep notes only — not medical, diagnostic, or physiotherapy advice.

export const POSTURE_KEY = "totem.posture";

export const POSTURE_DISCLAIMER =
  "General mobility and movement-prep guidance only — not medical or diagnostic advice. Stop immediately if you feel sharp pain, pinching, or numbness, and see a physio or GP for persistent pain or injury.";

export const AREAS = [
  {
    id: "ankles",
    title: "Ankles & Heels",
    hint: "Heels lifting on squats, or tight calves",
  },
  {
    id: "hips",
    title: "Hips & Lower Back",
    hint: "Tight hip flexors, or a stiff lower back from shifts or sitting",
  },
  {
    id: "upper",
    title: "Upper Back & Shoulders",
    hint: "Rounded shoulders, or a stiff thoracic spine",
  },
  {
    id: "neck",
    title: "Neck & Upper Traps",
    hint: "Forward head, or neck tension",
  },
  {
    id: "knees",
    title: "Knees & Tendon Prep",
    hint: "Stiff knees before leg work",
  },
];

export const STATURES = [
  { id: "long", label: "Longer femurs / tall" },
  { id: "balanced", label: "Balanced" },
  { id: "compact", label: "Compact" },
];

export const STATURE_CUES = {
  long: [
    "Heel elevation or a slant board often helps the knees travel without the heels lifting.",
    "A slightly wider stance, toes a little out, lets long femurs sit between the hips.",
    "Own the depth you can keep with a tall chest. Do not chase extra depth if the heels peel up.",
    "On a hinge, push the hips back. Longer femurs usually mean a bit more forward lean.",
  ],
  balanced: [
    "Heels down, stance about shoulder width, whole foot planted.",
    "Squat to parallel or just below if the heels stay down and the chest stays proud.",
    "Hinge from the hips with fairly quiet shins, bar or dumbbells close to the legs.",
  ],
  compact: [
    "You can often sit a little deeper. Keep the whole foot planted rather than rocking onto the toes.",
    "Stance can sit a touch narrower. Track the knees over the mid-foot.",
    "Do not chase extra depth by rounding the back.",
    "On a hinge, keep the load close. Compact femurs usually allow a more upright squat.",
  ],
};

export const DRILLS = [
  {
    id: "ankle-rocks",
    area: "ankles",
    rank: 1,
    name: "Knee-to-wall ankle rocks",
    dose: "8–10 rocks each side",
    why: "If the heel lifts in a squat, the ankle often cannot travel far enough over the foot. Rocking the knee towards the wall, heel glued down, is a simple way to open that range before you load it.",
    form: "Half-kneeling or split stance, front heel down. Drive the knee forward over the little-toe side without the heel peeling up. Small, slow rocks. Stop if the front of the ankle pinches.",
    diy: "Face a wall. No kit. A book under the toes is optional if you want a slightly bigger range.",
    kit: "Same rocks. A slant board or small wedge under the front foot can make the heel easier to keep down.",
  },
  {
    id: "calf-stretch",
    area: "ankles",
    rank: 2,
    name: "Slant-board calf stretch",
    dose: "30–40s each side",
    why: "Tight calves tug the heel up and can make the ankle feel blocked. A gentle hold on a slope lengthens the calf and Achilles without bouncing.",
    form: "Back heel down, knee straight for the upper calf, then a soft knee for the lower calf. Hips square, tall posture. Ease in; do not force the stretch.",
    diy: "Stand on a step or a thick book, heel hanging or pressed down. Hold a wall for balance.",
    kit: "Stand on a slant board, heels lower than the toes, and hold the stretch.",
  },
  {
    id: "tib-raises",
    area: "ankles",
    rank: 3,
    name: "Tibialis raises",
    dose: "12–15 slow reps",
    why: "The muscle on the front of the shin helps control the foot and can balance a lot of calf work. Raising the toes towards the shin wakes it up before squats or walks.",
    form: "Back against a wall, feet a short step forward. Keep the heels down and lift the toes as high as you can, then lower slowly. No bouncing.",
    diy: "Wall and floor only. Heels stay planted.",
    kit: "Same raise. A slant board under the heels makes the range a little bigger if the wall version feels easy.",
  },
  {
    id: "hip-opener",
    area: "hips",
    rank: 1,
    name: "Half-kneeling hip-flexor opener",
    dose: "30–40s each side",
    why: "Long sitting and shift work can leave the front of the hip tight, which then tugs on the lower back. A half-kneeling hold opens that front line without forcing the spine.",
    form: "Down on one knee, pad under the knee if you need it. Tuck the pelvis slightly (belt buckle towards the ribs) and shift forward until you feel the front of the kneeling hip. Squeeze the kneeling-side glute. Do not arch the lower back.",
    diy: "Floor and a folded towel or jumper under the knee.",
    kit: "Same opener. A slant board is not required; a pad is enough.",
  },
  {
    id: "hip-9090",
    area: "hips",
    rank: 2,
    name: "90/90 hip switches",
    dose: "6–8 switches each way",
    why: "Hips that feel stuck in one position often need controlled rotation, not just a stretch. Switching between two 90/90 shapes moves the hips without loading the spine.",
    form: "Sit with both knees bent near 90 degrees, one shin in front, one to the side. Keep the chest tall and rotate the knees to the other side. Hands can help on the floor. Move slowly.",
    diy: "Floor only. Sit on a cushion if the hips feel jammed.",
    kit: "Same switches. No slant board needed.",
  },
  {
    id: "glute-bridge",
    area: "hips",
    rank: 3,
    name: "Glute bridges",
    dose: "10–12 reps, 1s squeeze",
    why: "Waking the glutes helps the hips share load with the lower back. A short bridge is a low-skill way to switch them on before hinges or squats.",
    form: "Lie on your back, feet flat, ribs down. Drive through the heels, squeeze the glutes, and stop when the body is a straight line from knees to shoulders. Do not over-arch the lower back.",
    diy: "Floor only.",
    kit: "Same bridge. Feet can sit on a slant board if you want a slightly different angle; the floor is enough.",
  },
  {
    id: "dead-bug",
    area: "hips",
    rank: 4,
    name: "Dead bugs",
    dose: "6–8 slow reps each side",
    why: "A stiff lower back often prefers the spine to stay quiet while the arms and legs move. Dead bugs train that brace without sit-ups.",
    form: "On your back, arms up, knees over hips. Press the lower back gently towards the floor. Reach the opposite arm and leg away, then return. Keep the ribs down. Smaller range if the back arches.",
    diy: "Floor only.",
    kit: "Same drill. No kit.",
  },
  {
    id: "pec-opener",
    area: "upper",
    rank: 1,
    name: "Doorway pec opener",
    dose: "25–35s each side",
    why: "Rounded shoulders often come with a tight chest. A doorway hold opens the pecs so the shoulders can sit back without yanking the neck.",
    form: "Forearm on the door frame, elbow about shoulder height. Step through gently until you feel the chest, not the front of the shoulder. Keep the ribs down and the neck long.",
    diy: "Any doorway or a wall corner.",
    kit: "Same opener. No slant board.",
  },
  {
    id: "open-books",
    area: "upper",
    rank: 2,
    name: "Thoracic open-books",
    dose: "6–8 each side",
    why: "A stiff upper back makes the shoulders and neck do extra work. Open-books rotate the ribcage while the hips stay stacked, which is the mobility the thoracic spine is meant to give.",
    form: "Lie on your side, knees bent, arms stacked in front. Sweep the top arm open like a book, following the hand with your eyes. Keep the knees together. Stop if the lower back takes over.",
    diy: "Floor or a mat.",
    kit: "Same drill. No kit.",
  },
  {
    id: "wall-slides",
    area: "upper",
    rank: 3,
    name: "Wall slides / band pull-aparts",
    dose: "8–10 slow reps",
    why: "These wake the muscles that hold the shoulder blades on the ribcage, so the shoulders can sit down and back before pressing or pulling.",
    form: "Wall slides: back, head and arms on the wall if you can, slide the arms up and down without the ribs flaring. Pull-aparts: hold a band at chest height, pull it apart by squeezing the shoulder blades, then return slowly.",
    diy: "Wall slides need only a wall. No band required.",
    kit: "A light resistance band for pull-aparts. Wall slides still work if you have no band.",
  },
  {
    id: "chin-tucks",
    area: "neck",
    rank: 1,
    name: "Gentle chin tucks",
    dose: "8–10 reps, 2s hold",
    why: "A forward head often sits with the chin poked out. A small tuck slides the head back over the shoulders without cranking the neck.",
    form: "Sit or stand tall. Draw the chin straight back, as if making a gentle double chin. Keep the eyes level. Do not tip the head down hard.",
    diy: "No kit. A wall behind the head can give a target.",
    kit: "Same tucks. No kit.",
  },
  {
    id: "scap-depress",
    area: "neck",
    rank: 2,
    name: "Scapular depressions",
    dose: "8–10 reps, 2s hold",
    why: "Upper traps that sit high can feed neck tension. Sliding the shoulder blades down, away from the ears, gives the neck a quieter base.",
    form: "Stand tall, arms by your sides. Reach the fingertips down and slide the shoulder blades towards the back pockets. Keep the neck long. Do not shrug on the way back up.",
    diy: "No kit.",
    kit: "Same drill. Light dumbbells are optional, not required.",
  },
  {
    id: "neck-nods",
    area: "neck",
    rank: 3,
    name: "Slow neck nods",
    dose: "6–8 nods",
    why: "Small, slow nods keep the top of the neck moving without big circles, which can irritate a tense neck.",
    form: "Sit tall. Nod as if saying a small yes, only through a comfortable range. Move slowly. Skip any range that pinches or sends symptoms down the arm.",
    diy: "No kit.",
    kit: "Same nods. No kit.",
  },
  {
    id: "backwards-walk",
    area: "knees",
    rank: 1,
    name: "5-min backwards walk",
    dose: "5 min easy pace",
    why: "Walking backwards loads the knees in a friendly way and wakes the quads and calves before heavier leg work. Keep it easy; this is prep, not a workout.",
    form: "Clear a flat path. Short steps, chest tall, eyes up after you check the floor. Hold a wall or rail if balance is shaky. Stop if a knee feels sharp.",
    diy: "A hallway, garden path, or quiet car park. No kit.",
    kit: "Same walk. A treadmill on a very slow reverse is optional; walking is enough.",
  },
  {
    id: "poliquin-step",
    area: "knees",
    rank: 2,
    name: "Poliquin step-ups",
    dose: "8–10 slow reps each side",
    why: "A slow step-down from a small height asks the knee to track and the tendon to take load without a heavy squat. Useful when the knees feel stiff rather than painful.",
    form: "Stand on a low step or slant board. Shift onto one leg, then lower the other heel towards the floor slowly, tapping lightly, and stand back up. Knee tracks over the mid-foot. Hold a wall if needed.",
    diy: "A sturdy step, stair, or thick book. Keep the height low.",
    kit: "A slant board is the usual upgrade: heels higher, slow lower, same knee tracking.",
  },
  {
    id: "wall-sit",
    area: "knees",
    rank: 3,
    name: "Wall-sit / Spanish squat hold",
    dose: "20–40s hold",
    why: "An isometric hold can settle stiff knees before squats or lunges. The aim is a steady, tolerable tension, not a max-effort burn.",
    form: "Wall-sit: back on the wall, feet forward, sit to a comfortable height, knees tracking over the feet. Spanish squat: loop a band behind the knees, sit the hips back, shins fairly vertical, hold. Breathe. Stop if the pain is sharp.",
    diy: "Wall-sit needs only a wall.",
    kit: "A band around a post for a Spanish squat. A slant board under the heels is optional for the wall-sit.",
  },
];

const AREA_IDS = new Set(AREAS.map((a) => a.id));
const STATURE_IDS = new Set(STATURES.map((s) => s.id));
const DRILL_IDS = new Set(DRILLS.map((d) => d.id));

const todayISO = () => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

function blank() {
  return { areas: [], stature: "", ticksDate: todayISO(), ticks: {} };
}

export function loadPosture() {
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(POSTURE_KEY)); } catch (e) {}
  const p = blank();
  if (raw && typeof raw === "object") {
    if (Array.isArray(raw.areas)) p.areas = raw.areas.filter((id) => AREA_IDS.has(id));
    if (STATURE_IDS.has(raw.stature)) p.stature = raw.stature;
    if (raw.ticksDate === todayISO() && raw.ticks && typeof raw.ticks === "object") {
      for (const [k, v] of Object.entries(raw.ticks)) if (DRILL_IDS.has(k) && v) p.ticks[k] = 1;
    }
  }
  return p;
}

export function savePosture(p) {
  const next = {
    areas: Array.isArray(p.areas) ? p.areas.filter((id) => AREA_IDS.has(id)) : [],
    stature: STATURE_IDS.has(p.stature) ? p.stature : "",
    ticksDate: todayISO(),
    ticks: {},
  };
  if (p.ticks && typeof p.ticks === "object") {
    for (const [k, v] of Object.entries(p.ticks)) if (DRILL_IDS.has(k) && v) next.ticks[k] = 1;
  }
  try { localStorage.setItem(POSTURE_KEY, JSON.stringify(next)); } catch (e) {}
  return next;
}

export function toggleArea(id) {
  const p = loadPosture();
  if (!AREA_IDS.has(id)) return p;
  p.areas = p.areas.includes(id) ? p.areas.filter((x) => x !== id) : [...p.areas, id];
  return savePosture(p);
}

export function setStature(id) {
  const p = loadPosture();
  p.stature = p.stature === id ? "" : (STATURE_IDS.has(id) ? id : "");
  return savePosture(p);
}

export function toggleTick(id) {
  const p = loadPosture();
  if (!DRILL_IDS.has(id)) return p;
  if (p.ticks[id]) delete p.ticks[id];
  else p.ticks[id] = 1;
  return savePosture(p);
}

export function drillsForAreas(areas) {
  const set = new Set(areas || []);
  return AREAS.filter((a) => set.has(a.id)).flatMap((a) => DRILLS.filter((d) => d.area === a.id));
}

export function simpleDrills(areas) {
  const lists = AREAS.filter((a) => (areas || []).includes(a.id)).map((a) => DRILLS.filter((d) => d.area === a.id));
  const picked = [];
  for (let rank = 0; rank < 4 && picked.length < 4; rank++) {
    for (const list of lists) {
      if (picked.length >= 4) break;
      if (list[rank]) picked.push(list[rank]);
    }
  }
  return picked;
}

export function remainingCount(drills, ticks) {
  return drills.filter((d) => !ticks?.[d.id]).length;
}

export function postureCueHTML(p) {
  const drills = simpleDrills(p.areas);
  if (!p.areas.length || !drills.length) return "";
  const left = remainingCount(drills, p.ticks);
  const label = left === 0
    ? "Posture warm-up: done for today"
    : `Posture warm-up: ${left} drill${left === 1 ? "" : "s"} ready →`;
  return `<button type="button" class="posture-cue" data-act="progressview" data-v="posture">${label}</button>`;
}

function areaToggles(p, { compact } = {}) {
  if (compact) {
    return `<div class="chips posture-areas">${AREAS.map((a) =>
      `<button type="button" class="chip ${p.areas.includes(a.id) ? "on" : ""}" data-act="posturearea" data-v="${a.id}">${a.title}</button>`
    ).join("")}</div>`;
  }
  return `<div class="posture-toggles">${AREAS.map((a) => {
    const on = p.areas.includes(a.id);
    return `<button type="button" class="posture-area ${on ? "on" : ""}" data-act="posturearea" data-v="${a.id}" aria-pressed="${on ? "true" : "false"}">
      <span class="pa-box">${on ? "✓" : ""}</span>
      <span class="pa-body"><strong>${a.title}</strong><span class="muted small">${a.hint}</span></span>
    </button>`;
  }).join("")}</div>`;
}

function drillTickRow(d, ticks, extra) {
  const on = !!ticks[d.id];
  return `<div class="pdrill ${on ? "on" : ""}">
    <button type="button" class="tickrow ${on ? "on" : ""}" data-act="posturetick" data-v="${d.id}">
      <span class="box">${on ? "✓" : ""}</span>
      <span class="nm">${d.name}<span class="small muted">${d.dose}</span></span>
      <span class="q"></span>
    </button>${extra || ""}</div>`;
}

function drillPro(d, ticks, openId, esc) {
  const on = !!ticks[d.id];
  const open = openId === d.id;
  return `<div class="pdrill ${on ? "on" : ""} ${open ? "open" : ""}">
    <div class="pdrill-main">
      <button type="button" class="tix" data-act="posturetick" data-v="${d.id}" aria-label="${on ? "Undo" : "Mark done"}"><span class="box">${on ? "✓" : ""}</span></button>
      <button type="button" class="pdrill-body" data-act="postureopen" data-v="${d.id}">
        <strong>${esc(d.name)}</strong>
        <span class="muted small">${esc(d.dose)}</span>
        <span class="muted small">${open ? "Hide Why + Form cue" : "Why + Form cue"}</span>
      </button>
    </div>
    ${open ? `<div class="why pdrill-why">
      <p><strong>Why:</strong> ${esc(d.why)}</p>
      <p><strong>Form cue:</strong> ${esc(d.form)}</p>
      <p><strong>DIY / no kit:</strong> ${esc(d.diy)}</p>
      <p><strong>Equipment upgrade:</strong> ${esc(d.kit)}</p>
    </div>` : ""}
  </div>`;
}

export function postureSimpleHTML({ pills, esc }) {
  const p = loadPosture();
  const drills = simpleDrills(p.areas);
  const done = drills.filter((d) => p.ticks[d.id]).length;
  let h = `${pills}<h1>Progress</h1>
    <p class="muted small">Simple Mode · 3–5 min Quick Reset. Tick the areas that feel tight, then work down the list.</p>
    <div class="card"><div class="row between"><h2>Quick check-in</h2><span class="muted small">Tap what needs attention</span></div>
      ${areaToggles(p, { compact: true })}</div>`;
  if (!p.areas.length) {
    h += `<div class="card"><p class="muted">Pick one or more areas to build today’s Quick Reset.</p></div>`;
  } else {
    h += `<div class="card"><div class="row between"><h2>Quick Reset</h2><span class="pill ${done === drills.length ? "solid" : ""}">${done} / ${drills.length}</span></div>
      <p class="muted small">Top drills for the areas you picked. Clear rep or hold targets, then get on with the session.</p>
      <div class="ticks">${drills.map((d) => drillTickRow(d, p.ticks)).join("")}</div></div>`;
  }
  h += `<p class="muted small">${esc(POSTURE_DISCLAIMER)}</p>`;
  return h;
}

export function postureProHTML({ pills, openId, esc }) {
  const p = loadPosture();
  const drills = drillsForAreas(p.areas);
  const done = drills.filter((d) => p.ticks[d.id]).length;
  const stature = STATURES.find((s) => s.id === p.stature);
  let h = `${pills}<h1>Progress</h1>
    <p class="muted small">Alignment & Posture Check-In. Toggle what feels tight, then tick the mobilisations as you go. Ticks reset each day.</p>
    <div class="card"><div class="row between"><h2>Check-In</h2><span class="muted small">${p.areas.length ? `${p.areas.length} selected` : "None selected"}</span></div>
      ${areaToggles(p)}</div>
    <div class="card"><div class="row between"><h2>Stature & limb proportions</h2><span class="muted small">Optional · Pro</span></div>
      <p class="muted small">A quick selector for lifting setup cues. It does not change the warm-up list.</p>
      <div class="chips">${STATURES.map((s) =>
        `<button type="button" class="chip ${p.stature === s.id ? "on" : ""}" data-act="posturestature" data-v="${s.id}">${esc(s.label)}</button>`
      ).join("")}</div>
      ${stature ? `<div class="stature-cues"><span class="eyebrow">${esc(stature.label)} setup</span>
        <ul class="cues">${STATURE_CUES[stature.id].map((c) => `<li>${esc(c)}</li>`).join("")}</ul></div>` : ""}
    </div>`;
  if (!p.areas.length) {
    h += `<div class="card"><p class="muted">Toggle the areas that feel tight, stiff, or in need of attention. Corrective drills will appear here.</p></div>`;
  } else {
    h += `<div class="row between"><h2>Corrective drills</h2><span class="pill ${done === drills.length && drills.length ? "solid" : ""}">${done} / ${drills.length}</span></div>`;
    for (const area of AREAS.filter((a) => p.areas.includes(a.id))) {
      const list = DRILLS.filter((d) => d.area === area.id);
      h += `<div class="card"><h3>${esc(area.title)}</h3>
        ${list.map((d) => drillPro(d, p.ticks, openId, esc)).join("")}</div>`;
    }
  }
  h += `<p class="muted small">${esc(POSTURE_DISCLAIMER)}</p>`;
  return h;
}
