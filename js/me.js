// Personal details live on this device only (localStorage key totem.me).
// Public plan files keep neutral defaults; import totem-me.json to restore a private rota.

export const ME_KEY = "totem.me";

const DOW = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const PHASE_KEYS = ["earlies", "lates", "off"];

const GENERIC_SHIFTS_EARLY = {
  mon: "09:00–17:00", tue: "09:00–17:00", wed: "09:00–17:00", thu: "09:00–17:00",
  fri: "09:30–17:00", sat: "09:30–17:00", sun: "11:00–18:00",
};
const GENERIC_SHIFTS_LATE = {
  mon: "14:00–22:00", tue: "14:00–22:00", wed: "14:00–22:00", thu: "14:00–22:00",
  fri: "14:00–22:30", sat: "14:00–22:30", sun: "09:30–13:30",
};

export const GENERIC_PHASES = {
  earlies: {
    label: "Earlies",
    shifts: { ...GENERIC_SHIFTS_EARLY },
    slots: [
      { id: "breakfast", time: "07:15", label: "Breakfast", meal: "oats" },
      { id: "snack", time: "10:15", label: "Packed snack", meal: "yog_apple", where: "Work" },
      { id: "lunch", time: "13:15", label: "Packed lunch", meal: "$lunch", where: "Work" },
      { id: "bicarb", time: "14:20", label: "Bicarb with the apple", meal: "bicarb", when: "legs" },
      { id: "apple", time: "14:20", label: "Apple", meal: "apple", where: "Work" },
      { id: "pre_carb", time: "16:20", label: "Pre-training carbs", meal: "pre_carb", when: "train" },
      { id: "train", time: "18:20", label: "Train", meal: "train_drink", when: "train" },
      { id: "dinner", time: "19:20", label: "Dinner", meal: "$dinner" },
      { id: "evening", time: "21:20", label: "Evening shake", meal: "$evening" },
    ],
    byDay: {
      fri: { breakfast: "07:45" },
      sat: { breakfast: "07:45" },
      sun: {
        breakfast: "10:20",
        snack: "11:45",
        lunch: { time: "16:20", label: "Packed shift meal" },
        apple: "19:20",
        dinner: { time: "20:20", label: "Shift meal", where: "Work" },
        evening: { time: "22:20", label: "After-shift shake" },
      },
    },
    bed: "21:00",
  },
  lates: {
    label: "Lates",
    shifts: { ...GENERIC_SHIFTS_LATE },
    slots: [
      { id: "breakfast", time: "08:15", label: "Breakfast", meal: "oats" },
      { id: "bicarb", time: "08:15", label: "Bicarb with breakfast", meal: "bicarb", when: "legs" },
      { id: "pre_carb", time: "09:20", label: "Pre-training carbs", meal: "pre_carb", when: "train" },
      { id: "train", time: "10:45", label: "Train", meal: "train_drink", when: "train" },
      { id: "lunch", time: "13:20", label: "Lunch", meal: "$lunch" },
      { id: "snack", time: "14:20", label: "Packed snack", meal: "yog_apple", where: "Work" },
      { id: "dinner", time: "19:20", label: "Packed shift meal", meal: "$dinner", where: "Work" },
      { id: "apple", time: "21:20", label: "Apple", meal: "apple", where: "Work" },
      { id: "evening", time: "22:20", label: "Late snack", meal: "$evening" },
    ],
    byDay: {
      fri: { evening: "22:50" },
      sat: { evening: "22:50" },
      sun: {
        breakfast: "07:20",
        snack: "10:20",
        lunch: "13:20",
        apple: "16:20",
        dinner: { time: "18:45", label: "Dinner", where: "" },
        evening: { time: "21:20", label: "Evening shake" },
      },
    },
    bed: "01:30",
  },
  off: {
    label: "Week off",
    gym: "",
    slots: [
      { id: "breakfast", time: "08:45", label: "Breakfast", meal: "oats" },
      { id: "snack", time: "11:15", label: "Snack", meal: "yog_apple" },
      { id: "lunch", time: "13:45", label: "Lunch", meal: "$lunch" },
      { id: "bicarb", time: "13:45", label: "Bicarb with lunch", meal: "bicarb", when: "legs" },
      { id: "pre_carb", time: "16:15", label: "Pre-training carbs", meal: "pre_carb", when: "train" },
      { id: "train", time: "17:15", label: "Train", meal: "train_drink", when: "train" },
      { id: "apple", time: "18:15", label: "Apple", meal: "apple" },
      { id: "dinner", time: "19:45", label: "Dinner", meal: "$dinner" },
      { id: "evening", time: "21:45", label: "Evening shake", meal: "$evening" },
    ],
    byDay: {},
    bed: "23:00",
  },
};

const validHM = (s) => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(s || ""));
const DEFAULT_BEDS = { earlies: "21:00", lates: "01:30", off: "23:00" };

const clone = (v) => JSON.parse(JSON.stringify(v));

export function defaultMe() {
  return {
    version: 1,
    name: "",
    petName: "",
    height: "",
    weightKg: "",
    gym: "",
    shops: {
      default: "Your supermarket",
      tip: "Use Your supermarket for the weekly shop.",
      itemNotes: { venison_mince: "Butcher or supermarket. Beef if there's none." },
    },
    rota: {
      pattern: "shift",
      shiftPreset: "2on1off",
      phases: clone(GENERIC_PHASES),
    },
  };
}

const str = (v, max = 80) => String(v ?? "").trim().slice(0, max);
const numOrBlank = (v) => {
  if (v === "" || v == null) return "";
  const n = Number(v);
  return Number.isFinite(n) && n > 0 && n < 400 ? Math.round(n * 10) / 10 : "";
};

function cleanPhases(raw) {
  const base = clone(GENERIC_PHASES);
  if (!raw || typeof raw !== "object") return base;
  for (const key of PHASE_KEYS) {
    const src = raw[key];
    if (!src || typeof src !== "object") continue;
    if (src.label) base[key].label = str(src.label, 40);
    if (src.gym != null) base[key].gym = str(src.gym, 80);
    if (src.shifts && typeof src.shifts === "object") {
      for (const d of DOW) if (src.shifts[d]) base[key].shifts[d] = str(src.shifts[d], 20);
    }
    if (Array.isArray(src.slots) && src.slots.length) base[key].slots = clone(src.slots);
    if (src.byDay && typeof src.byDay === "object") base[key].byDay = clone(src.byDay);
    if (validHM(src.bed)) base[key].bed = src.bed;
    if (src.bedByDay && typeof src.bedByDay === "object") {
      const days = {};
      for (const d of DOW) if (validHM(src.bedByDay[d])) days[d] = src.bedByDay[d];
      if (Object.keys(days).length) base[key].bedByDay = days;
    }
    if (!validHM(base[key].bed)) base[key].bed = DEFAULT_BEDS[key];
  }
  return base;
}

export function normaliseMe(raw) {
  const d = defaultMe();
  if (!raw || typeof raw !== "object") return d;
  const shops = raw.shops && typeof raw.shops === "object" ? raw.shops : {};
  const rota = raw.rota && typeof raw.rota === "object" ? raw.rota : {};
  return {
    version: 1,
    name: str(raw.name, 40),
    petName: str(raw.petName, 40),
    height: str(raw.height, 20),
    weightKg: numOrBlank(raw.weightKg ?? raw.weight),
    gym: str(raw.gym, 80),
    shops: {
      default: str(shops.default ?? raw.shop, 80) || d.shops.default,
      tip: str(shops.tip, 160) || d.shops.tip,
      itemNotes: {
        ...d.shops.itemNotes,
        ...(shops.itemNotes && typeof shops.itemNotes === "object" ? shops.itemNotes : {}),
      },
    },
    rota: {
      pattern: rota.pattern === "weekly" || rota.pattern === "flex" ? rota.pattern : "shift",
      shiftPreset: ["2on1off", "2on2off", "4on4off", "custom"].includes(rota.shiftPreset) ? rota.shiftPreset : "2on1off",
      phases: cleanPhases(rota.phases || raw.phases),
    },
  };
}

export function initMe() {
  try {
    const raw = localStorage.getItem(ME_KEY);
    if (raw) return normaliseMe(JSON.parse(raw));
  } catch (e) {}
  const fresh = defaultMe();
  try { localStorage.setItem(ME_KEY, JSON.stringify(fresh)); } catch (e) {}
  return fresh;
}

export function getMe() {
  try {
    const raw = localStorage.getItem(ME_KEY);
    if (raw) return normaliseMe(JSON.parse(raw));
  } catch (e) {}
  return initMe();
}

export function setMe(patch) {
  const cur = getMe();
  const next = normaliseMe({
    ...cur,
    ...(patch && typeof patch === "object" ? patch : {}),
    shops: { ...cur.shops, ...(patch?.shops && typeof patch.shops === "object" ? patch.shops : {}) },
    rota: {
      ...cur.rota,
      ...(patch?.rota && typeof patch.rota === "object" ? patch.rota : {}),
      phases: patch?.rota?.phases || patch?.phases || cur.rota.phases,
    },
  });
  try { localStorage.setItem(ME_KEY, JSON.stringify(next)); } catch (e) {}
  return next;
}

export function exportMe() {
  const me = getMe();
  return { app: "TOTEM", kind: "totem.me", version: 1, ...me };
}

function shopTipFromPlan(plan) {
  const tips = plan?.tips?.shop;
  if (!Array.isArray(tips)) return "";
  return tips.find((t) => /supermarket|weekly shop|big shop|top-up/i.test(String(t))) || "";
}

export function meFromImport(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { ok: false, error: "That file isn't TOTEM personal details." };
  if (raw.kind === "totem.me" || raw.name != null || raw.petName != null || raw.rota || raw.gym != null || raw.shops || raw.height != null || raw.weightKg != null) {
    return { ok: true, me: normaliseMe(raw) };
  }
  if (raw.meals && raw.phases && raw.items) {
    const gym = raw.phases?.off?.gym || "";
    const train = (raw.phases?.off?.slots || []).find((s) => s.id === "train");
    const gymFromLabel = String(train?.label || "").replace(/^Train at\s+/i, "");
    return {
      ok: true,
      me: normaliseMe({
        name: raw.name || "",
        petName: raw.petName || "",
        height: raw.height || "",
        weightKg: raw.weightKg || raw.weight || "",
        gym: gym || (gymFromLabel && gymFromLabel !== "Train" ? gymFromLabel : ""),
        shops: {
          default: raw.shop?.default || "Your supermarket",
          tip: shopTipFromPlan(raw),
          itemNotes: { venison_mince: raw.items?.venison_mince?.note || "" },
        },
        rota: { pattern: "shift", shiftPreset: "2on1off", phases: raw.phases },
      }),
    };
  }
  return { ok: false, error: "That file isn't TOTEM personal details or a private plan." };
}

export function applyMeToPlan(plan) {
  if (!plan || typeof plan !== "object") return plan;
  const me = getMe();
  plan.phases = clone(me.rota.phases);
  if (plan.phases.off) {
    plan.phases.off.gym = me.gym || "";
    const train = (plan.phases.off.slots || []).find((s) => s.id === "train");
    if (train) train.label = me.gym ? `Train at ${me.gym}` : "Train";
  }
  plan.shop = plan.shop && typeof plan.shop === "object" ? plan.shop : {};
  plan.shop.default = me.shops.default || "Your supermarket";
  if (Array.isArray(plan.tips?.shop) && me.shops.tip) {
    const i = plan.tips.shop.findIndex((t) => /supermarket|weekly shop|big shop|top-ups?/i.test(String(t)));
    if (i >= 0) plan.tips.shop[i] = me.shops.tip;
  }
  if (plan.items && me.shops.itemNotes) {
    for (const [id, note] of Object.entries(me.shops.itemNotes)) {
      if (plan.items[id] && note) plan.items[id] = { ...plan.items[id], note: String(note) };
    }
  }
  return plan;
}

export function greetLine(now = new Date()) {
  const name = getMe().name;
  const h = now.getHours();
  if (!name) return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  const bit = h < 12 ? "Morning" : h < 18 ? "Afternoon" : "Evening";
  return `${bit}, ${name}`;
}

export function shiftStartOn(date, phaseKey = "earlies") {
  const shifts = getMe().rota?.phases?.[phaseKey]?.shifts;
  if (!shifts) return "";
  const raw = shifts[DOW[date.getDay()]] || "";
  return String(raw).split(/[–-]/)[0] || "";
}

export function shiftLineOn(date, phaseKey = "earlies") {
  const shifts = getMe().rota?.phases?.[phaseKey]?.shifts;
  if (!shifts) return "";
  return String(shifts[DOW[date.getDay()]] || "").replace("-", " to ").replace("–", " to ");
}

export function bedOn(date, phaseKey) {
  const week = getMe().rota?.phases?.[phaseKey] || {};
  const day = DOW[date.getDay()];
  if (validHM(week.bedByDay?.[day])) return week.bedByDay[day];
  if (validHM(week.bed)) return week.bed;
  return DEFAULT_BEDS[phaseKey] || "22:30";
}

export function trainSlotOn(date, phaseKey) {
  const week = getMe().rota?.phases?.[phaseKey] || {};
  const dow = DOW[date.getDay()];
  const patch = week.byDay?.[dow];
  let time = (week.slots || []).find((s) => s.id === "train")?.time || "";
  if (patch && typeof patch === "object" && patch.train != null) {
    time = typeof patch.train === "string" ? patch.train : (patch.train.time || time);
  }
  return validHM(time) ? time : "";
}

export function setBed(phaseKey, hm) {
  if (!PHASE_KEYS.includes(phaseKey) || !validHM(hm)) return getMe();
  const me = getMe();
  const phases = clone(me.rota.phases);
  if (!phases[phaseKey]) return me;
  phases[phaseKey].bed = hm;
  return setMe({ rota: { ...me.rota, phases } });
}

export function calibrationGuessCopy() {
  const me = getMe();
  const bits = [];
  if (me.height) bits.push(me.height);
  if (me.weightKg !== "" && me.weightKg != null) bits.push(`${me.weightKg} kg`);
  if (!bits.length) return "Starting weights are cautious guesses. Tap Too light, Spot on or Too heavy honestly and TOTEM sets your real working weights.";
  return `Starting weights are cautious guesses for ${bits.join(", ")}. Tap Too light, Spot on or Too heavy honestly and TOTEM sets your real working weights.`;
}

initMe();
