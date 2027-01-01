// The kitchen guide: short, practical and the same for every goal. Nothing in it calls a food good or bad.
// A section or a line can be for some people only. not: hidden from anyone with that diet, allergy or health tick. only: shown to them alone. checkedBy waits for the dietitian.
export const SOURCE = { kind: "content", ref: "Food safety from food.gov.uk and nhs.uk, the rest is ordinary kitchen sense", checkedOn: "2027-01-01", reviewer: "dietitian", checkedBy: "" };
const PLANTS = ["vegetarian", "vegan"], NO_MEAT = [...PLANTS, "pescatarian"], NO_FISH = [...PLANTS, "fish"], NO_MILK = ["vegan", "dairy_free", "milk"], NO_GLUTEN = ["gluten_free", "gluten"];
export const KITCHEN = [
  { id: "training", title: "Before and after training", lines: [
    ["A normal meal two or three hours before is plenty."],
    ["Short of time? A banana half an hour before sits well with most people."],
    ["Afterwards, just have your next meal, with some protein in it. The whole day matters more than the first hour.", { not: ["kidney"] }], ["Afterwards, just have your next meal.", { only: ["kidney"] }],
    ["Training before breakfast is fine. If you feel light-headed, eat something small first.", { not: ["diabetes", "medicines", "heart", "pregnant", "breastfeeding", "foodHistory", "young"] }], ["Eat something before you train, even if it's small.", { only: ["diabetes", "medicines", "heart", "pregnant", "breastfeeding", "foodHistory", "young"] }]] },
  { id: "protein", title: "Protein for less", not: ["kidney"], lines: [
    ["Tinned and frozen fish cost a lot less than fresh.", { not: NO_FISH }], ["Eggs are cheap, quick and hard to beat.", { not: ["vegan", "eggs"] }],
    ["Milk, skyr, yoghurt and cottage cheese go a long way.", { not: NO_MILK }], ["Chicken thighs and mince cost less than breasts and fillets.", { not: NO_MEAT }],
    ["Beans, lentils, tofu and soya mince all count. Mix them through the day.", { not: ["soya"] }], ["Beans, chickpeas and lentils all count. Mix them through the day.", { only: ["soya"] }], ["Buy the big pack, split it into portions and freeze them the same day."]] },
  { id: "safe", title: "Cooking meat and fish safely", not: PLANTS, lines: [
    ["Chicken, turkey, pork, mince and sausages need to be steaming hot in the middle, with no pink and clear juices.", { not: NO_MEAT }],
    ["Whole cuts of beef and lamb can be pink inside, as long as the outside is well browned.", { not: [...NO_MEAT, "pregnant"] }], ["While you're pregnant, cook all meat until there's no pink left, steak included.", { only: ["pregnant"], not: NO_MEAT }],
    ["Don't wash raw chicken. It spreads germs round the sink.", { not: NO_MEAT }], ["Fish is ready when it flakes easily and isn't see-through any more.", { not: NO_FISH }],
    ["Use one board for raw meat or fish and another for everything else, and wash your hands in between."]] },
  { id: "leftovers", title: "Leftovers and the freezer", lines: [
    ["Let food cool, then get it in the fridge within an hour or two. Rice within one."], ["Eat leftovers within two days, and cooked rice within one."], ["Heat it until it's steaming all the way through, and only heat it once."],
    ["Curries, stews, chillies and soups freeze well. Write the date on them."], ["Keep the fridge at 5°C or colder, and the freezer at about minus 18."]] },
  { id: "shifts", title: "Eating around shifts", only: ["shifts"], lines: [
    ["Before a night shift, have your main meal. During it, keep to something lighter."], ["Take food with you. It beats whatever's open at three in the morning."],
    ["Make your last coffee about nine hours before you want to be asleep.", { not: ["young"] }], ["Hungry after a late? Something small before bed is fine."]] },
  { id: "basics", title: "Fibre, salt and drinks", not: ["kidney"], lines: [
    ["Aim for about 30 g of fibre a day, from oats, beans, wholemeal bread, fruit and veg.", { not: NO_GLUTEN }], ["Aim for about 30 g of fibre a day, from beans, potatoes in their skins, fruit and veg.", { only: NO_GLUTEN }],
    ["New to fibre? Add it over a couple of weeks and drink a bit more.", { not: ["heart"] }], ["Keep salt under 6 g a day. Most of it hides in bread, sauces and ready meals."],
    ["Six to eight drinks a day. Water, tea and coffee all count. Have more when it's hot or you train hard.", { not: ["heart", "young"] }], ["Six to eight drinks a day, mostly water. Have more when it's hot or you train hard.", { only: ["young"], not: ["heart"] }]] },
];
// What one person sees. a: their food answers, with their health ticks as flags ("young" under 18, "shifts" if they work them).
export function guideFor(a = {}) {
  const mine = [...(a.diets || []), ...(a.allergens || []), ...(a.flags || [])], hit = (list) => list.some((x) => mine.includes(x)), fits = (o = {}) => !hit(o.not || []) && (!o.only || hit(o.only));
  return KITCHEN.filter(fits).map((k) => ({ id: k.id, title: k.title, lines: k.lines.filter(([, o]) => fits(o)).map(([text]) => text) })).filter((k) => k.lines.length > 1);
}
