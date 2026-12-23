// Clean Food, Proper Oils & Easy-Prep guide for the Eat tab.
// Static kitchen notes only — general nutrition, not medical or dietetic advice.

export const CLEAN_DISCLAIMER =
  "General food notes for training and shift work, not medical or dietetic advice. If you have a health condition, allergy, or take medication, check with a GP or registered dietitian.";

const OILS = [
  {
    id: "cook",
    kicker: "Cook",
    title: "High-heat cooking",
    items: "Beef tallow, ghee, butter (medium heat), refined avocado oil, coconut oil",
    why: "These fats stay steadier when the pan is hot. Tallow, ghee and refined avocado oil handle a hard sear. Butter is for medium heat — it browns, then burns if the pan is screaming. Coconut oil is fine for a medium-high stir-fry.",
  },
  {
    id: "cold",
    kicker: "Cold",
    title: "Cold, finishing, low heat",
    items: "Extra-virgin olive oil (EVOO), cold-pressed avocado oil",
    why: "EVOO and cold-pressed avocado oil keep their flavour when they are not blasted. Dress, drizzle, or cook gently. Save the hard sear for tallow, ghee or refined avocado oil.",
  },
  {
    id: "skip",
    kicker: "Skip",
    title: "Limit for high-heat cooking",
    items: "Sunflower, rapeseed (canola), corn, soybean, generic “vegetable oil” blends",
    why: "These are the usual fats in industrial frying and in a lot of packaged snacks and marinades. Under high heat they can oxidise more readily than the cooking fats above, and they often travel with ultra-processed food. This is a practical swap, not a scare story: if a pack lists one of these as the main oil, pick another option when you can. A splash in a home pan is not a crisis.",
  },
];

const STAPLES = [
  {
    id: "proteins",
    title: "Proteins",
    items: "Beef mince or steak, chicken thighs or breast, eggs, salmon or sardines, Greek yoghurt, cottage cheese, whey or casein",
    why: "These cover the day’s 180–200 g protein without a long shopping list. Mince, thighs, eggs and tins of fish batch well. Greek yoghurt, cottage cheese and casein cover the slow pre-bed feed in Smart Timing.",
  },
  {
    id: "carbs",
    title: "Clean carbs",
    items: "Basmati or jasmine rice, potatoes, oats, berries or bananas, sourdough, honey",
    why: "Simple carbs that cook or pack easily. Rice and potatoes fill a shift box. Oats, fruit, sourdough and honey cover breakfast and a fast pre-session bite.",
  },
  {
    id: "extras",
    title: "Extras and label rules",
    items: "Sea salt, seasonal veg, kefir or sauerkraut",
    why: "Salt the food, fill half the box with veg, and keep one fermented basic in the fridge. On a UK pack: short ingredient list, check which oil is in marinades and snacks, and read protein per 100 g.",
  },
];

const LABEL_CHECK = [
  { n: "1", title: "Short ingredient list", detail: "You should be able to picture every item." },
  { n: "2", title: "Check the oil", detail: "Marinades, dressings and snacks often hide rapeseed, sunflower or “vegetable oil”." },
  { n: "3", title: "Protein per 100 g", detail: "Useful on mince, yoghurt, bread, bars and ready pots." },
];

const MEALS_SIMPLE = [
  {
    id: "bowl",
    title: "Beef or chicken & rice bowl",
    line: "Mince or thighs, rice, frozen veg, tallow or ghee. Box it for the shift.",
  },
  {
    id: "oats",
    title: "Overnight oats or Greek yoghurt pot",
    line: "Oats or Greek yoghurt, whey, berries or banana. No cooking in the morning.",
  },
  {
    id: "eggs",
    title: "Pan eggs, sourdough & fruit",
    line: "Eggs in butter or ghee, sourdough, a banana or berries. Ten minutes.",
  },
];

const TEMPLATES = [
  {
    id: "bowl",
    title: "Batch beef or chicken & rice bowls",
    time: "15 min",
    oil: "Tallow or ghee",
    protein: "~40–50 g protein",
    carbs: "~50–70 g carbs",
    steps: [
      "Brown 150–200 g beef mince or chicken thighs in tallow or ghee. Salt well.",
      "Steam or microwave rice (about 60–75 g dry) and a bag of frozen veg.",
      "Box protein, rice and veg. Cool fast, fridge within an hour, reheat once piping hot.",
    ],
    pack: "Shift-box: two boxes if it is a long day. Keep sauce separate so the rice stays firm.",
  },
  {
    id: "oats",
    title: "High-protein overnight oats or Greek yoghurt pot",
    time: "5 min",
    oil: "No cooking oil",
    protein: "~35–45 g protein",
    carbs: "~40–55 g carbs",
    steps: [
      "Jar: 50 g oats, 30 g whey, 150 ml milk or water, pinch of salt. Or skip oats and use 250 g Greek yoghurt.",
      "Add berries or half a banana. Fridge overnight, or eat the yoghurt pot straight away.",
      "Honey on top if you want it. No need to cook.",
    ],
    pack: "Shift-box: lidded jar or yoghurt pot. Eats cold, so it is the easy early-shift breakfast.",
  },
  {
    id: "eggs",
    title: "Pan eggs, sourdough & fruit",
    time: "10 min",
    oil: "Butter or ghee",
    protein: "~25–35 g protein",
    carbs: "~30–45 g carbs",
    steps: [
      "Melt a knob of butter or ghee over medium heat. Fry or scramble 3 eggs.",
      "Toast 1–2 slices of sourdough. Fruit on the side: banana or a handful of berries.",
      "Salt, plate, eat. Wash the pan while the toast cools.",
    ],
    pack: "Better eaten fresh. If you must pack it, wrap the eggs in the sourdough and keep fruit whole.",
  },
  {
    id: "prebed",
    title: "Pre-bed slow protein bowl",
    time: "2 min",
    oil: "No cooking oil",
    protein: "30–40 g slow protein",
    carbs: "Low carb, or fruit if you trained late",
    steps: [
      "Pick one: casein shake, 300 g Greek yoghurt, or 250 g cottage cheese.",
      "Aim for 30–40 g protein, 30–60 min before bed — the same window as Smart Timing.",
      "Berries optional. Keep it simple so it actually happens after a late shift.",
    ],
    pack: "Not a shift-box meal. Make it at home after you unpack. Casein travels; yoghurt and cottage cheese stay in the fridge.",
  },
];

function whyBlock(open, id, text, esc) {
  if (open !== id) return "";
  return `<div class="why cf-why"><p>${esc(text)}</p></div>`;
}

function oilScan() {
  return `<div class="oilgrid">${OILS.map((o) =>
    `<div class="oilcard ${o.id}"><span class="eyebrow">${o.kicker}</span><strong>${o.title}</strong><p class="muted small">${o.items}</p></div>`
  ).join("")}</div>`;
}

function oilPro(open, esc) {
  return `<div class="cflist">${OILS.map((o) => {
    const on = open === "oil-" + o.id;
    return `<div class="cfrow ${o.id} ${on ? "open" : ""}">
      <button class="cfbtn" data-act="cfopen" data-v="oil-${o.id}">
        <span class="eyebrow">${o.kicker}</span>
        <span class="cfb"><strong>${esc(o.title)}</strong><span class="muted small">${esc(o.items)}</span>
        <span class="muted small">${on ? "Hide why" : "Why?"}</span></span>
      </button>${whyBlock(open, "oil-" + o.id, o.why, esc)}</div>`;
  }).join("")}</div>`;
}

function staplesPro(open, esc) {
  return `<div class="cflist">${STAPLES.map((s) => {
    const on = open === "st-" + s.id;
    return `<div class="cfrow ${on ? "open" : ""}">
      <button class="cfbtn" data-act="cfopen" data-v="st-${s.id}">
        <span class="cfb"><strong>${esc(s.title)}</strong><span class="muted small">${esc(s.items)}</span>
        <span class="muted small">${on ? "Hide why" : "Why?"}</span></span>
      </button>${whyBlock(open, "st-" + s.id, s.why, esc)}</div>`;
  }).join("")}</div>`;
}

function labelCard() {
  return `<div class="card"><h3>UK supermarket label check</h3>
    <div class="lablist">${LABEL_CHECK.map((x) =>
      `<div class="labrow"><span class="labn">${x.n}</span><div><strong>${x.title}</strong><p class="muted small">${x.detail}</p></div></div>`
    ).join("")}</div></div>`;
}

function mealsSimple() {
  return `<div class="card"><h3>Three clean meal builders</h3>
    <p class="muted small">Zero-thought plates. Hit protein, use a proper cooking fat, pack what you can.</p>
    <div class="list">${MEALS_SIMPLE.map((m) =>
      `<div class="li cfmeal"><span><strong>${m.title}</strong><span class="muted small">${m.line}</span></span></div>`
    ).join("")}</div></div>`;
}

function templatesPro(open, esc) {
  return TEMPLATES.map((t) => {
    const on = open === "tp-" + t.id;
    return `<div class="card cftpl ${on ? "open" : ""}">
      <button class="cfbtn tpl" data-act="cfopen" data-v="tp-${t.id}">
        <span class="row between"><strong>${esc(t.title)}</strong><span class="pill">${esc(t.time)}</span></span>
        <span class="cfmeta"><span>${esc(t.oil)}</span><span>${esc(t.protein)}</span><span>${esc(t.carbs)}</span></span>
        <span class="muted small">${on ? "Hide steps" : "Prep steps"}</span>
      </button>
      ${on ? `<ol class="cues">${t.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>
        <p class="muted small">${esc(t.pack)}</p>` : ""}
    </div>`;
  }).join("");
}

export function cleanFoodSimpleHTML({ pills, phase, esc }) {
  return `<div class="row between"><h1>Eat</h1><span class="pill">${esc(phase)}</span></div>
    ${pills}
    <p class="muted small">Simple Mode · cook with a stable fat, build a clean plate, check the label.</p>
    <div class="card"><div class="row between"><h2>Proper oils</h2><span class="muted small">Cook / Cold / Skip</span></div>
      ${oilScan()}</div>
    ${mealsSimple()}
    ${labelCard()}
    <p class="muted small">${CLEAN_DISCLAIMER}</p>`;
}

export function cleanFoodProHTML({ pills, phase, openId, esc }) {
  return `<div class="row between"><h1>Eat</h1><span class="pill">${esc(phase)}</span></div>
    ${pills}
    <p class="muted small">Clean Food · proper oils, UK supermarket staples, 10–20 min shift prep. Tap a card for Why? or the steps.</p>
    <div class="card"><div class="row between"><h2>Proper oils & fats</h2><span class="muted small">Cook vs Cold vs Skip</span></div>
      ${oilPro(openId, esc)}</div>
    <div class="card"><h2>Clean whole-food staples</h2>
      <p class="muted small">UK supermarket friendly. Short lists beat clever products.</p>
      ${staplesPro(openId, esc)}
      <div class="lablist inset">${LABEL_CHECK.map((x) =>
        `<div class="labrow"><span class="labn">${x.n}</span><div><strong>${x.title}</strong><p class="muted small">${x.detail}</p></div></div>`
      ).join("")}</div></div>
    <div class="row between"><h2>Easy shift-friendly meal prep</h2><span class="muted small">10–20 min</span></div>
    ${templatesPro(openId, esc)}
    <p class="muted small">${CLEAN_DISCLAIMER}</p>`;
}
