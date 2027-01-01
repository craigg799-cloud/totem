// Eight breathing sessions. Steps are [word, seconds, how full the circle is at the end].
// Anyone with high blood pressure, a heart condition or a pregnancy never sees a held breath: a session is either swapped for its plain version or left out.
export const SOURCE = { kind: "content", ref: "TOTEM breathing", checkedOn: "2027-01-01", reviewer: "physio or coach", checkedBy: "" };
export const SAFE = "Sit, lie or stand somewhere safe. Never while you're driving, or in or near water. If you feel dizzy, stop and breathe normally.";
const BOX = [["In", 4, 1], ["Hold", 4, 1], ["Out", 4, 0], ["Hold", 4, 0]], LONG = [["In", 4, 1], ["Out", 6, 0]];
export const BREATHING = [
  { id: "box", name: "Box breathing", when: "Nerves, or a hard day", how: "Four even sides: in, hold, out, hold. Through your nose if you can.", steps: BOX, held: true, minutes: [2, 3] },
  { id: "slow", name: "Slow exhale", when: "To calm down, any time", how: "A long, easy breath out, twice as long as the breath in.", steps: [["In", 4, 1], ["Out", 8, 0]], minutes: [2, 3] },
  { id: "sigh", name: "The double breath", when: "After stress or a bad shift", how: "Breathe in through your nose, top it up with a second short sniff, then let it all go slowly through your mouth.", steps: [["In", 3, 0.8], ["And a bit more", 1, 1], ["All the way out", 7, 0]], minutes: [1, 3, 5] },
  { id: "sleep", name: "Before sleep", when: "In the last hour before bed", how: "Lights low, phone face up beside you. No sound and no buzz. It fades out on its own, so you don't need to do anything at the end.", steps: BOX, held: true, plain: LONG, minutes: [5], dark: true },
  { id: "setup", name: "Set-up breath", when: "Before a heavy set", how: "Fill your belly and sides, brace for a moment, and let it go slowly.", steps: [["In", 4, 1], ["Brace", 2, 1], ["Out", 4, 0]], held: true, rounds: 5 },
  { id: "between", name: "Between sets", when: "While you rest", how: "Long breaths out bring your heart rate down for the next set.", steps: [["In", 4, 1], ["Out", 7, 0]], rounds: 6 },
  { id: "downshift", name: "After training", when: "At the end of a session", how: "Lie on your back with your calves up on a bench, a sofa or a bed. Let your shoulders go heavy.", steps: LONG, minutes: [3] },
];
// The brace is a lesson, not a timer. The plain one never asks for a held breath.
export const BRACE = {
  id: "brace", name: "Learn the brace", when: "Before your first heavy squats and deadlifts",
  steps: ["Stand tall with your hands round your waist, thumbs at the back.", "Breathe into your hands, so your belly, sides and lower back all push out.", "Tighten everything, as if someone's about to poke you. Your ribs stay down.", "Hold that for the way down and the hard part of the way up.", "Breathe out once you're past the hard part. Then do it all again for the next rep."],
  plain: ["Stand tall with your hands round your waist, thumbs at the back.", "Breathe in on the easy part of the lift, and feel your belly and sides push into your hands.", "Keep your middle firm, ribs down.", "Breathe out through the hard part, every rep. Never hold it.", "If you can't talk straight after a set, the weight's too heavy for today."],
};
