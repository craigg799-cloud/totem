// One short line a day on Today. All of them are our own. They talk about turning up and owning it, and never about a day someone didn't train.
import { daysBetween } from "../dates.js";
export const LINES = [
  "Do the hard thing first. The rest feels lighter.", "Motivation visits. Discipline lives here.", "Nobody else can lift it for you. Good.", "Write it down. Beat it by one.", "Clean first. Heavy second. Both, eventually.",
  "Slow weeks still count as weeks.", "You don't have to feel ready. You have to start the warm-up.", "Strong is built on ordinary days.", "Ten good minutes beat a perfect plan for later.", "The bar doesn't mind what kind of day you've had.",
  "Show up small. Leave bigger.", "One more clean rep. That's the whole secret.", "Patience is a training method.", "Own the last inch of every rep.", "Eat, train, sleep, repeat. Boring works.",
  "Your only rival is last month's log.", "Stand tall. It's free.", "Light weights, done well, make heavy ones possible.", "Nothing fancy. Just again.", "Rest is training too. Do it properly.",
  "Start before you've talked yourself out of it.", "Earn the next plate.", "Build it slowly and you get to keep it.", "Good form is the fast way.", "Kit on. The rest follows.",
  "Make today easy to be proud of.", "Dull from close up, huge from far away. That's consistency.", "Train like you'll be doing this at eighty.", "Big legs, calm head.", "Squeeze, pause, own it.",
  "A plan beats a mood.", "Every block in your Totem was one session once.", "Lift with care. Live with energy.", "Take the stairs. Then take the bar.", "You can't rush an oak.",
  "Breathe. Brace. Go.", "You get good at what you repeat.", "Short session, full attention.", "Tomorrow's you says thanks for going.", "Leave one in the tank. You'll want it next time.",
  "It goes quiet inside a good set.", "Nobody drifts into strong.", "Chase the feeling, then the number.", "Water, protein, early night. Three wins before the bar even moves.", "Small plates are still plates.",
  "Calm hands, strong back.", "Strong enough to help a friend move a sofa.", "Promise yourself the warm-up. The rest is a bonus.", "You chose this. That's the powerful bit.", "Hold the standard. Drop the fuss.",
  "Work the plan on the dull days. That's when it works on you.", "A clean ten beats a messy fifteen.", "Nothing good was ever built in a hurry.", "Your body keeps count of the good things too.", "Walk in tired, walk out taller.",
  "Turn up, tune in, tick it off.", "Bronze takes time. So do you.", "Finish the way you started: on purpose.", "Half an hour for you. The day can wait that long.", "Strength is a skill. Practise it.",
];
// The same line all day, and all of them before any comes round again.
export const lineFor = (day) => LINES[(((daysBetween("2026-01-05", day) * 7) % LINES.length) + LINES.length) % LINES.length];
