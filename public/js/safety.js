// Every safety number lives here, in one place, with where it came from and who has checked it.
// checkedBy stays empty until the dietitian and the physio or coach have signed off. `python3 tools/build_public.py --launch` refuses to build until it's filled.
const DIETITIAN = { reviewer: "dietitian", checkedBy: "" };
const COACH = { reviewer: "physio or coach", checkedBy: "" };
const GP = { reviewer: "GP, nurse or pharmacist", checkedBy: "" };

export const SAFETY = {
  minAge: { value: 16, source: "The app's minimum age, decided 1 January 2027", ...COACH },
  adultAge: { value: 18, source: "No fat-loss diets, stimulants or body ratings before this", ...DIETITIAN },
  floorKcal: { female: 1200, male: 1500, source: "House line. Never below resting burn either, unless their GP knows", ...DIETITIAN },
  biggestGap: { share: 0.25, leanShare: 0.20, source: "House line: the most a day can sit below daily burn", ...DIETITIAN },
  lowBmi: { value: 18.5, gp: 17.5, source: "NHS healthy weight range starts at 18.5. 17.5 is a house line for a GP chat", ...DIETITIAN },
  leanStop: { male: 8, female: 16, source: "House line: body-fat under this blocks a fat-loss plan", ...DIETITIAN },
  fastLoss: { pctPerWeek: 1.5, pctIn3Months: 10, source: "House lines. Over this, food goes back up and a GP is suggested", ...DIETITIAN },
  highWaist: { raised: 0.5, high: 0.6, source: "NICE quality standard QS212: waist divided by height", checkedOn: "2027-01-01", ...DIETITIAN },
  failure: { compoundMinRir: 1, tripleMinRir: 2, cautiousMinRir: 3, source: "House lines: reps always left in hand on heavy lifts", ...COACH },
  youngOld: { under: 18, from: 65, minReps: 5, source: "House line: no sets under five reps", ...COACH },
  // Foods that never turn up for someone who ticked one of these. Alcohol and powders are house lines.
  careFoods: { pregnant: ["chicken-liver", "lamb-liver", "blue-cheese", "brie", "goats-cheese", "smoked-salmon", "smoked-trout", "parma-ham", "venison", "tuna-steak", "red-wine", "white-wine", "beer"], breastfeeding: ["red-wine", "white-wine", "beer"], medicines: ["grapefruit"], kidney: ["whey", "soya-protein"], young: ["whey", "soya-protein", "red-wine", "white-wine", "beer"],
    source: "nhs.uk: foods to avoid in pregnancy, and does grapefruit affect my medicine", checkedOn: "2027-01-01", ...DIETITIAN },
  // The most meals a planned week has of each. The fish limits are for anyone who is or might become pregnant, and we hold everybody to them.
  weekMost: { oily: 2, tuna: 3, red: 4, cured: 2, source: "nhs.uk, fish and shellfish: two portions of oily fish a week. Red and processed meat is a house line, from the NHS's 70 g a day", checkedOn: "2027-01-01", ...DIETITIAN },
  leftovers: { days: 2, riceDays: 1, source: "food.gov.uk: eat leftovers within 48 hours, and cooked rice within 24", checkedOn: "2027-01-01", ...DIETITIAN },
  // Home readings, as [top, bottom]. Either number over its line counts. Nothing here names an illness or touches anyone's medicine: it only says when to show someone.
  bloodPressure: { high: [135, 85], over80: [145, 85], veryHigh: [180, 120], low: [90, 60], pregnant: [140, 90], source: "nhs.uk, high blood pressure: 135/85 or higher at home. British Heart Foundation: 180/120 is severe, 90/60 to 120/80 is usual, under 145/85 at home over 80. NICE NG133: 140/90 in pregnancy", checkedOn: "2027-01-01", ...GP },
  restingHeart: { usual: [60, 100], low: 40, oneOff: 120, source: "nhs.uk, how do I check my pulse: most adults are 60 to 100, and fit people can be 40 to 60. Under 40 or over 100 on average is a house line for a GP chat", checkedOn: "2027-01-01", ...GP },
  salt: { most: 6, highBloodPressure: 5, source: "NHS: no more than 6 g a day. 5 is a house line for anyone with high blood pressure", ...DIETITIAN },
};

export const HELP = {
  emergency: { number: "999", source: "NHS", checkedOn: "2027-01-01" },
  urgent: { number: "111", source: "NHS", checkedOn: "2027-01-01" },
  beat: {
    name: "Beat", site: "beateatingdisorders.org.uk", hours: "3pm to 8pm, Monday to Friday",
    lines: [["England", "0808 801 0677"], ["Scotland", "0808 801 0432"], ["Wales", "0808 801 0433"], ["Northern Ireland", "0808 801 0434"]],
    source: "https://beateatingdisorders.org.uk/support-services/helplines", checkedOn: "2027-01-01",
  },
};
