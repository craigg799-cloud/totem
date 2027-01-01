// Bedtime worked back from when they need to be up, and what to do around night shifts. House lines built on NHS sleep advice, for the coach to check.
import { addDays, weekday } from "../dates.js";
import { factsFor } from "./timeoff.js";
export const SOURCE = { kind: "content", ref: "TOTEM sleep and shifts, from NHS guidance: 7 to 9 hours for adults, 8 to 10 for teenagers", checkedOn: "2027-01-01", reviewer: "physio or coach", checkedBy: "" };

export const mins = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; }, time = (n) => { const x = ((Math.round(n / 5) * 5) % 1440 + 1440) % 1440; return `${String(Math.floor(x / 60)).padStart(2, "0")}:${String(x % 60).padStart(2, "0")}`; };
export const isTime = (t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t || "");
export const hoursFor = (age) => (age < 18 ? 9 : age >= 65 ? 7.5 : 8);
// Lights out leaves a quarter of an hour to drop off. Screens go down an hour before, and the last coffee is nine hours before.
export function bedtimes(up, { age, coffee = true } = {}) { const lights = mins(up) - hoursFor(age) * 60 - 15; return { up, lights: time(lights), down: time(lights - 60), ...(coffee ? { coffee: time(lights - 540) } : {}), hours: hoursFor(age) }; }

// A working day or a day off, so each can keep its own time to be up.
export function kindOf(profile, marks, day) { const f = factsFor(profile, marks, day); return f.working ?? (f.away ? false : profile?.week?.pattern !== "regular" || ![0, 6].includes(weekday(day))) ? "work" : "off"; }
export const clockOf = time;
// saved: { work, off, on: { "2027-01-04": "05:15" }, recent: [...] }. What's set for that day wins, then the last time used on a day like it.
export const upFor = (saved, profile, marks, day) => saved?.on?.[day] || saved?.[kindOf(profile, marks, day)] || null;
export function keepUp(saved, up, profile, marks, day) {
  const on = Object.fromEntries(Object.entries(saved?.on || {}).filter(([d]) => d >= addDays(day, -1))); return { ...saved, [kindOf(profile, marks, day)]: up, on: { ...on, [day]: up }, recent: [up, ...(saved?.recent || []).filter((t) => t !== up)].slice(0, 3) };
}

// Where a day sits around nights: the first one, more of them, or the first day back. null on an ordinary day.
export function nightsFor(profile, marks, day) { const f = factsFor(profile, marks, day); return f.away ? null : f.night ? (f.afterNight ? "again" : "first") : f.afterNight ? "after" : null; }
const DRIVE = "Too tired to drive? Have a twenty-minute nap first, or get a lift.";
export const NIGHTS = {
  first: { title: "Night shift tonight", tips: ["Sleep for ninety minutes this afternoon, before it starts.", "A proper meal before you go, and something small with protein halfway.", { coffee: "Coffee in the first half of the shift only." }, "After it, a dark, cool room and straight to bed.", DRIVE] },
  again: { title: "On nights again", tips: ["Aim for seven hours in all. Split it in two if that's easier.", "Dark room, cool room, phone on silent.", { coffee: "Coffee in the first half of the shift only." }, "Training is best after you wake up, before the shift.", DRIVE] },
  after: { title: "Back from nights", tips: ["A short sleep this morning, and up by early afternoon.", "Get outside. Daylight puts your body clock right.", "Move easily today. Heavy legs can wait a day.", "Then bed at your normal time tonight."] },
};
export const tipsFor = (kind, coffee = true) => NIGHTS[kind].tips.filter((t) => typeof t === "string" || coffee).map((t) => t.coffee || t);
export const tomorrowOf = (day) => addDays(day, 1);
