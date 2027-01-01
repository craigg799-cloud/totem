// Where someone stands right now: their level, their Totem and their milestones, read from the log.
import { all } from "./log.js";
import { standing, totem, milestones } from "./engine/levels.js";
import { weeksKept } from "./engine/streak.js";
import { allTrees, skillLevels } from "./engine/skills.js";

// Their weight on a day: the last weigh-in up to then, or the first one after it.
export function weighedOn() { const list = all("measurements").filter((m) => m.weightKg); return (day) => (list.findLast((m) => m.on <= day) || list[0])?.weightKg; }
export function rank(s, sessions = s.sessions) {
  const weightOn = weighedOn(), at = standing(sessions, s.person, { weightOn, skills: skillLevels(sessions, s.person) }), k = weeksKept({ sessions, marks: s.marks, checkIns: all("checkIns"), plan: s.plan, day: s.day });
  return { ...at, kept: k.kept, totem: totem(at.score, k.kept, sessions.length > 0), milestones: milestones(sessions, s.person, { weightOn, weeks: k.weeks, body: !s.rules.hideNumbers, step: allTrees(sessions, s.person, true).flatMap((t) => t.steps.map((x) => x.on)).filter(Boolean).sort()[0] }) };
}
