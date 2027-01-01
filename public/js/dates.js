// Days are kept as "2027-01-04" in the phone's own time, so a session at 23:50 belongs to the day you did it.
// The sums run on UTC noon, which keeps them right through clock changes.
const pad = (n) => String(n).padStart(2, "0");
export const dayOf = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => dayOf();
const noon = (day) => Date.parse(day + "T12:00:00Z");
export const addDays = (day, n) => new Date(noon(day) + n * 864e5).toISOString().slice(0, 10);
export const daysBetween = (from, to) => Math.round((noon(to) - noon(from)) / 864e5);
export const weekday = (day) => new Date(noon(day)).getUTCDay();                       // 0 is Sunday
export const mondayOf = (day) => addDays(day, -((weekday(day) + 6) % 7));
export const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const shortDay = (day) => `${DAY_NAMES[weekday(day)].slice(0, 3)} ${+day.slice(8)} ${MONTHS[+day.slice(5, 7) - 1]}`;   // Mon 4 Jan
export const isDay = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || "") && !Number.isNaN(noon(s)) && addDays(s, 0) === s;

// Only the month and year of birth are asked for. In the birth month itself the birthday may not have come yet,
// so the older age starts the month after. That keeps the under-16 and under-18 rules on the safe side.
export function ageFrom(born, day = today()) {
  if (!/^\d{4}-\d{2}$/.test(born || "")) return null;
  const months = (+day.slice(0, 4) - +born.slice(0, 4)) * 12 + (+day.slice(5, 7) - +born.slice(5, 7));
  return Math.floor((months - 1) / 12);
}
