// Small things that make the training work. Each one is a tick, takes no kit and can be done on the worst day of the week.
export const SOURCE = { kind: "content", ref: "TOTEM habits", checkedOn: "2027-01-01", reviewer: "physio or coach", checkedBy: "" };
// days: how many days out of seven makes a good week
export const HABITS = [
  { id: "walk", name: "A twenty-minute walk", why: "Good for your heart, your head and tomorrow's legs.", days: 4 },
  { id: "protein", name: "Protein at every meal", why: "A palm-sized piece each time. It's what muscle is built from.", days: 5 },
  { id: "winddown", name: "Phone down an hour before bed", why: "Sleep is when the training lands.", days: 4 },
  { id: "water", name: "Six glasses of water", why: "More on hot days and training days.", days: 5 },
  { id: "daylight", name: "Ten minutes of daylight", why: "Soon after you wake up, whatever time that is. It sets your body clock.", days: 5 },
  { id: "veg", name: "Veg or fruit at two meals", why: "Frozen counts. So does a tin.", days: 5 },
  { id: "loosen", name: "Five minutes of loosening up", why: "Moving well is half of lifting well. Any session under Train, Loosen up counts.", days: 3 },
  { id: "breathe", name: "Two minutes of slow breathing", why: "It settles you after a hard day. Any session under Train, Breathing counts.", days: 3 },
];
export const habit = (id) => HABITS.find((h) => h.id === id) || null;
// Where to start, by how they're eating.
export const FIRST = { deficit: "walk", surplus: "protein", recomp: "protein", hold: "winddown", noNumbers: "walk" };
