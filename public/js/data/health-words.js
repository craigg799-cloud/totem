// Every word in Health wins, in one place, for a GP, nurse or pharmacist to read.
// The rule that matters most: TOTEM never suggests stopping, cutting or swapping a medicine, and never offers a supplement in place of one. tests/health.test.js holds the whole app to it.
export const SOURCE = { kind: "content", ref: "nhs.uk (blood pressure, pulse), British Heart Foundation (blood pressure tablets), NICE NG133 (pregnancy)", checkedOn: "2027-01-01", reviewer: "GP, nurse or pharmacist", checkedBy: "" };
export const INTRO = "Some of the best changes never show in a mirror. Track a few here and watch them move.";
export const MEDICINE = "Take any medicine? Keep taking it just as you've been told. Training and losing weight can change how some medicines work, so tell your GP or pharmacist what you're doing and show them your numbers. Any change is their decision, made with you.";
export const SHARE = "If your numbers are moving, show your GP. They can see what you've done and decide with you what happens next.";
export const HOW = {
  bpm: "Sit still for five minutes. Count the beats at your wrist for 30 seconds and double it, or read it off a watch.",
  sleepHours: "A rough guess is fine. Count naps too.",
  bp: "Sit quietly for five minutes, feet flat, arm resting level with your heart. No coffee, smoking or exercise for half an hour before. Take two, a minute apart.",
};
export const WINS = {
  waist: "Less round the middle is good news for your heart.", bpm: "Your heart's doing the same job in fewer beats.", sleep: "That's where the training lands.", bp: "Show your GP. They'll want to see this.",
};
// What to say about a reading, and who to go to. calm: a note on the page. Without it, the message comes up as soon as the reading is saved.
export const FLAGS = {
  veryHigh: { title: "Take that one again", say: "That's very high. Sit quietly for five minutes, then take it again. Still 180 over 120 or more? Call 111 today.", now: "Call 999 now if you have chest pain, you can't get your breath, or you have a sudden bad headache, blurred vision, weakness or confusion.", call: ["urgent", "emergency"] },
  pregnant: { title: "Call your midwife or maternity unit", say: "While you're pregnant, or if you've just had a baby, a reading this high needs checking today, day or night. Call your midwife or maternity unit now. If you can't reach them, call 111.", now: "Call straight away if you also have a bad headache, blurred vision, pain under your ribs, or sudden swelling in your face, hands or feet.", call: ["urgent", "emergency"] },
  pulse: { title: "Take that one again", say: "That's outside the usual range for someone at rest. Sit still for five minutes and count again. If it stays there, speak to your GP.", now: "If you feel faint, have chest pain or can't get your breath, call 999.", call: ["emergency"] },
  high: { calm: true, say: "Your average is on the high side for readings at home. That's common, and there's a lot that helps. Show your GP or pharmacist these numbers." },
  low: { calm: true, say: "Your average is on the low side. That's fine if you feel well. If you get dizzy or faint, tell your GP, and sooner if you take any medicine." },
  fast: { calm: true, say: "Your resting heart rate is averaging over 100. Worth mentioning to your GP." },
  slow: { calm: true, say: "Your resting heart rate is averaging under 40. Very fit people can run low, but mention it to your GP." },
};
export const ASK = { medicine: "I'd like to ask: do my medicines still suit me, now that these numbers have moved?", plain: "I'd like to ask: is there anything here you'd want to check?" };
export const FOOT = "These are my own readings, taken at home. They aren't a diagnosis.";
