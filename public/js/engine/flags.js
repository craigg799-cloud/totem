// Red flags: signs that someone should see a person, not an app. Each shows one kind message, and comes back only if the pattern does.
import { addDays, daysBetween } from "../dates.js";
import { SAFETY } from "../safety.js";
import { numbers } from "./numbers.js";
import { averages } from "./weight.js";

// food: what happens to calories. up200: a bit more, now. maintenance: the calorie gap is switched off. support: show who to call.
export const FLAGS = {
  fastLoss: { title: "That's coming off too fast", say: "You're losing weight faster than your body can keep up with, so we've added food back. If you weren't trying to lose it, please see your GP.", food: "up200" },
  lowFood: { title: "A quick check on food", say: "Your log shows very little food lately. Maybe some didn't get logged, and that's fine. If eating's been hard, you don't have to sort it alone.", food: "maintenance", support: true },
  period: { title: "Your body needs more fuel", say: "When periods stop or go irregular, it can mean your body isn't getting enough fuel. We've put your food back up. Please book a GP appointment.", food: "maintenance" },
  dizzy: { title: "Worth a GP visit", say: "Feeling dizzy more than once is worth a GP visit. Take the easy sessions this week, eat before training and drink more." },
  eating: { title: "That sounds hard", say: "Eating can get out of control for all sorts of reasons, and it's common. We've switched off the calorie gap. Talking to someone helps.", food: "maintenance", support: true },
  pain: { title: "That's hung around", say: "Two weeks is long enough to get it looked at. See a physio or your GP. We'll work around it until then." },
};
const within = (list, day, days) => list.filter((x) => (x.on || x.weekOf) > addDays(day, -days) && (x.on || x.weekOf) <= day);

// off: what they ticked in this week's check-in. Everything else comes from what's been logged.
export function redFlags({ person: p, measurements = [], checkIns = [], dayLogs = [], readiness = [], goal, day, off = [], check }) {
  const out = [], earlier = checkIns.filter((c) => c.weekOf < day), avg = averages(measurements, day), fair = avg.filter((a) => a.n >= 2), most = Math.max(0, ...fair.map((a) => a.kg));
  if (check?.red === "fastLoss" || (fair[0] === avg[0] && most && (most - avg[0].kg) / most > SAFETY.fastLoss.pctIn3Months / 100)) out.push("fastLoss");
  const burn = numbers(p).bmr, food = dayLogs.filter((d) => d.complete && d.eaten?.kcal != null), low = (d) => burn && d.eaten.kcal < burn; if (within(food, day, 7).filter(low).length >= 3) out.push("lowFood");
  if (off.includes("period")) out.push("period"); if (off.includes("dizzy") && within(earlier, day, 15).some((c) => c.off?.includes("dizzy"))) out.push("dizzy");
  const fine = goal?.targets?.kcal, two = within(food, day, 14), swings = fine ? two.filter((d) => d.eaten.kcal < 0.6 * fine && two.some((x) => x.on === addDays(d.on, 1) && x.eaten.kcal > 1.5 * fine)).length : 0; if (off.includes("eating") || swings >= 2) out.push("eating");
  const sore = {}; for (const r of readiness.filter((x) => x.on > addDays(day, -28) && x.on <= day)) for (const j of r.pain || []) (sore[j] ||= []).push(r.on);
  if (Object.values(sore).map((l) => l.sort()).some((l) => l.length >= 3 && daysBetween(l[0], l.at(-1)) >= 13 && daysBetween(l.at(-1), day) <= 7) || (off.includes("pain") && within(earlier, day, 15).some((c) => c.off?.includes("pain")))) out.push("pain");
  return out;
}
// Shown once, and again only if it has gone away and come back. Something they've just ticked always gets an answer.
export const fresh = (flags, shown, off = []) => flags.filter((f) => !shown.includes(f) || off.includes(f));
