// Made by tools/make_foods.py from tools/foods.txt. Don't edit it by hand: change foods.txt and run that again.
// Numbers are per 100 g, as bought. They come from the German food tables, BLS 4.0 (Max Rubner-Institut, 2025, CC BY 4.0, DOI 10.25826/Data20251217-134202-0),
// and where the code starts with us: from the American ones (USDA FoodData Central, SR Legacy). Allergens were typed in from general knowledge of UK products.
// Nobody has checked them against labels yet: the public launch waits for that.
export const SOURCE = { kind: "content", ref: "BLS 4.0 and USDA SR Legacy", checkedOn: "2027-01-01", reviewer: "someone with the labels in front of them, and a dietitian", checkedBy: "" };
// id | name | kind | contains | may contain | cost | one of them | packs | other words | kcal | protein | carbs | fat | fibre | salt | code. The key is in tools/foods.txt.
export const TABLE = `
[Meat and fish > Meat and poultry]
chicken-breast|Chicken breast, no skin|c|||2|160 breast/breasts|300,650,1000||109|23.2|0|1.8|0|0.13|V416100
chicken-thigh|Chicken thigh fillets, no skin|c|||2|90 fillet/fillets|500,1000||131|20.2|0|5.6|0|0.2|V413000
chicken-thigh-skin|Chicken thighs, skin on|c|||1|120 thigh/thighs|720=1 kg pack||212|17.2|0|16|0|0.19|V4A5100
chicken-drumstick|Chicken drumsticks|c|||1|80 drumstick/drumsticks|640=1 kg pack||151|18.6|0|8.6|0|0.24|V4B5100
chicken-whole|Whole chicken|c|||1|950 medium chicken/medium chickens|950=1.5 kg chicken||186|18.4|0|12.5|0|0.16|V414100
chicken-wings|Chicken wings|c|||1|45 wing/wings|450=1 kg pack||199|18.3|0|13.9|0|0.23|V417100
chicken-liver|Chicken livers|c|||1||225,400|offal|112|17.4|1.2|4.2|0|0.28|V634100
cooked-chicken|Cooked chicken breast|c|||2||160,240||140|30.3|0|2|0|0.13|V416172
turkey-breast|Turkey breast steaks|c|||2|120 steak/steaks|360,500||105|24.1|0|1|0|0.11|V486100
turkey-mince|Turkey mince, 7% fat|c|||1||500||150|18.7|0|8.3|0|0.17|us:16365
turkey-mince-lean|Turkey breast mince, 2% fat|c|||2||500||112|23.6|0|2|0|0.13|us:16362
turkey-slices|Sliced cooked turkey|c|||2|20 slice/slices|120,200||107|23|0|1.6|0|3.05|W561000
duck|Duck breast, skin on|c|||3|170 breast/breasts|340=2 breasts||227|18.1|0|17.2|0|0.1|V464100
beef-mince-lean|Beef mince, 5% fat|b|||2||250,500,750||115|22|0|3|0|0.17|U070100
beef-mince|Beef mince, standard|b|||1||500,750||224|19.1|0|16.4|0|0.15|U010100
sirloin|Sirloin steak, fat trimmed|b|||3|200 steak/steaks|200=1 steak,400=2 steaks||130|22.4|0|4.5|0|0.14|U131100
rump|Rump steak, fat trimmed|b|||3|200 steak/steaks|200=1 steak,400=2 steaks||110|22.1|0|2.4|0|0.14|U284100
fillet-steak|Fillet steak|b|||3|170 steak/steaks|170=1 steak,340=2 steaks||121|21.2|0|4|0|0.1|U216100
stewing-beef|Stewing beef|b|||2||400,800|braising steak casserole|128|20.2|0|5.3|0|0.12|U151100
beef-joint|Beef roasting joint|b|||2||1000,1500|topside|124|20.9|0|4.5|0|0.12|U287100
brisket|Beef brisket|b|||2||1000||200|18.6|0|14|0|0.15|U255100
pork-loin|Pork loin steaks, fat trimmed|k|||1|125 steak/steaks|250=2 steaks,500=4 steaks||115|23.6|0|2.4|0|0.11|U624100
pork-chop|Pork chops|k|||1|160 chop/chops|320=2 chops,640=4 chops||175|21|0|10.1|0|0.12|U522100
pork-fillet|Pork fillet|k|||2|450 whole fillet/whole fillets|450=1 fillet|tenderloin|118|22.8|0|3|0|0.12|U611100
pork-mince-lean|Pork mince, 5% fat|k|||1||500||136|21.4|0|5.6|0|0.15|U602100
pork-shoulder|Pork shoulder, fat trimmed|k|||1||500,1000||135|20.5|0|5.8|0|0.16|U665100
pork-belly|Pork belly slices|k|||1|120 slice/slices|500||324|17.7|0|28.1|0|0.15|U642100
pork-sausage|Pork sausages|k|gl,su|mi,eg,so,mu,ce|1|55 sausage/sausages|440=8 sausages||268|12.5|0.1|24.1|0.1|1.79|U065100
bacon-medallions|Bacon medallions|k|||2|28 medallion/medallions|250,300||107|22|0|2.2|0|3.08|W510000
streaky-bacon|Streaky bacon|k|||1|15 rasher/rashers|200,300||304|16.6|0.5|26.2|0|4.5|W411300
ham|Cooked ham|k|||1|20 slice/slices|120,200||106|19.2|0.5|3|0|1.75|W423000
parma-ham|Parma ham|k|||3|13 slice/slices|80|prosciutto|307|26.7|0.1|21.8|0|5.3|W441000
lamb-leg-steak|Lamb leg steaks, fat trimmed|l|||3|150 steak/steaks|300=2 steaks||128|22.6|0|4.2|0|0.16|U881100
lamb-mince|Lamb mince, 10% fat|l|||2||500||180|18.8|0|11.6|0|0.15|U882100
lamb-chop|Lamb chops|l|||3|80 chop/chops|320=4 chops||217|18.5|0|15.9|0|0.15|U727100
lamb-diced|Diced lamb, fat trimmed|l|||3||400,800||121|19.8|0|4.6|0|0.18|U867100
lamb-liver|Lamb's liver|l|||1||250,400|offal|131|20.6|1|4.9|0|0.17|V535100
venison|Venison steaks|g|||3|125 steak/steaks|250=2 steaks|game|112|20.6|0|3.3|0|0.16|V212100
[Meat and fish > Fish and seafood]
cod|Cod fillets|f|fi||3|140 fillet/fillets|280=2 fillets|white fish|79|17.8|0|0.8|0|0.18|T204100
haddock|Haddock fillets|f|fi||3|140 fillet/fillets|280=2 fillets|white fish|74|17.1|0|0.6|0|0.17|T206100
smoked-haddock|Smoked haddock|f|fi||3|130 fillet/fillets|260=2 fillets|white fish|93|22.1|0|0.5|0|1.39|T206600
hake|Hake fillets|f|fi||3|120 fillet/fillets|240=2 fillets|white fish|86|17.2|0|1.9|0|0.25|T209100
plaice|Plaice fillets|f|fi||3|130 fillet/fillets|260=2 fillets|white fish|76|17.2|0|0.8|0|0.15|T305100
basa|Basa fillets|fx|fi||1|120 fillet/fillets|240=2 fillets|white fish|76|14.9|0|1.8|0|0.59|T507100
sea-bass|Sea bass fillets|f|fi||3|90 fillet/fillets|180=2 fillets||92|18.4|0|2|0|0.17|us:18558
salmon|Salmon fillets|f|fi||3|120 fillet/fillets|240=2 fillets,480=4 fillets||180|19.9|0|11.2|0|0.08|T410100
smoked-salmon|Smoked salmon|f|fi||3|25 slice/slices|100,200||170|21.2|0.2|9.2|0|2.92|T410600
trout|Trout fillets|f|fi||3|120 fillet/fillets|240=2 fillets||136|19|0|6.5|0|0.11|T422112
smoked-trout|Smoked trout|f|fi||3|60 fillet/fillets|125||137|21.2|0|5.5|0|2.1|T422600
mackerel|Mackerel fillets|f|fi||2|90 fillet/fillets|180=2 fillets||149|18.6|0|8.3|0|0.38|T107100
smoked-mackerel|Smoked mackerel|f|fi||1|85 fillet/fillets|200,340||338|18.9|0|29.2|0|1.8|T107600
sardines|Fresh sardines|f|fi||1|45 sardine/sardines|270=6 sardines||151|19.4|0|8.2|0|0.34|T105100
kippers|Kippers|f|fi||1|120 kipper/kippers|200|herring|224|21.2|0|15.5|0|1.63|T102600
tuna-steak|Tuna steaks|f|fi||3|120 steak/steaks|240=2 steaks||102|24.4|0|0.5|0|0.12|T124100
prawns|Raw prawns, peeled|s|cr|fi,mo|3||150,300|shrimp seafood shellfish|87|18.6|0|1.4|0|0.36|T753100
cooked-prawns|Cooked prawns|s|cr|fi,mo|2||150,300|shrimp seafood shellfish|94|19.1|0|2|0|0.43|T753132
mussels|Mussel meat|s|mo|cr,fi|2||200,400|seafood shellfish|60|10.5|0|2|0|0.74|T792100
squid|Squid|s|mo|cr,fi|2||250|calamari seafood|87|15.6|3.1|1.4|0|0.11|us:17645
scallops|Scallops|s|mo|cr,fi|3|25 scallop/scallops|150,200|seafood shellfish|63|15.6|0|0.1|0|0.74|T793100
crab-sticks|Crab sticks|fs|fi,cr,eg,gl,so|mo,mi|1|16 stick/sticks|250|surimi seafood|89|7.8|6.2|3.6|0|2.18|T890100
[Tins, pasta and rice > Fish and seafood]
tinned-tuna|Tinned tuna in spring water|f|fi||1|102 tin/tins|102=145 g tin,408=4 tins||95|22.9|0|0.4|0|0.9|T121902
tuna-oil|Tinned tuna in oil|f|fi||1|102 tin/tins|102=145 g tin,408=4 tins||207|28.3|0|10.4|0|0.85|T121702
tinned-salmon|Tinned salmon|f|fi||2|150 tin/tins|150=213 g tin||145|15.5|0|9.2|0|0.72|T417902
tinned-mackerel|Tinned mackerel in brine|f|fi||1|88 tin/tins|88=125 g tin||114|13.8|0|6.5|0|0.53|T107902
mackerel-tomato|Tinned mackerel in tomato sauce|f|fi|mu,ce|1|125 tin/tins|125=125 g tin||200|10|5.6|15|0.6|0.91|T831900
tinned-sardines|Tinned sardines in oil|f|fi||1|90 tin/tins|90=120 g tin||222|24.1|0|13.9|0|0.92|T105702
sardines-tomato|Tinned sardines in tomato sauce|f|fi|mu,ce|1|120 tin/tins|120=120 g tin||151|11.4|1.9|10.7|0.4|1.12|T817900
crab|Tinned crab|s|cr|fi,mo|3|105 tin/tins|105=145 g tin|seafood shellfish|78|17.9|0|0.7|0|1.41|us:15564
anchovies|Anchovy fillets|f|fi||2|4 fillet/fillets|30=50 g tin||211|20.1|0|14.5|0|14.89|T104400
[Fridge > Eggs and dairy]
egg|Eggs|e|eg||1|50 egg/eggs|300=6 eggs,500=10 eggs,600=12 eggs||135|13.2|0.3|9|0|0.39|E111100
egg-white|Egg white from a carton|e|eg||2|ml 1.03|515=500 ml|eggs|42|9.9|0.4|0|0|0.46|E113100
milk-whole|Whole milk|d|mi||1|ml 1.03|585=1 pint,1170=2 pints,2340=4 pints|dairy|62|3.5|4|3.5|0|0.09|M111300
milk-semi|Semi-skimmed milk|d|mi||1|ml 1.03|585=1 pint,1170=2 pints,2340=4 pints|dairy|44|3.5|3.9|1.5|0|0.09|M111200
milk-skimmed|Skimmed milk|d|mi||1|ml 1.03|585=1 pint,1170=2 pints,2340=4 pints|dairy|34|3.4|4.8|0.1|0|0.13|M111100
milk-lactose-free|Lactose-free milk|d|mi||2|ml 1.03|1030=1 litre|dairy|45|3.5|4.1|1.5|0|0.12|M114200
yoghurt|Natural yoghurt, whole milk|d|mi||1|tbsp 20|500,1000|yogurt dairy|67|4|4.1|3.5|0|0.1|M141300
yoghurt-low|Natural yoghurt, low fat|d|mi||1|tbsp 20|500|yogurt dairy|62|5|6|1.6|0|0.14|M141200
yoghurt-0|Natural yoghurt, fat free|d|mi||1|tbsp 20|500|yogurt dairy|48|5.3|5.8|0.1|0|0.14|M141100
greek-yoghurt|Greek-style yoghurt|d|mi||1|tbsp 20|500,1000|yogurt dairy|124|3.3|4.5|10|0|0.11|M141500
skyr|Skyr, or 0% strained yoghurt|d|mi||2|tbsp 20|450,950|yogurt dairy|64|10.3|3.2|0.8|0.2|0.08|M710100
quark|Quark|d|mi||1|tbsp 20|250|cheese dairy|66|11.8|3.7|0.2|0|0.08|M713100
cottage-cheese|Cottage cheese|d|mi||1|tbsp 20|300|cheese dairy|109|13.3|3.6|4.3|0|0.58|M711300
cottage-cheese-low|Cottage cheese, low fat|d|mi||1|tbsp 20|300|cheese dairy|73|11.8|3|1.2|0|0.5|M711100
cheddar|Cheddar|d|mi||1||200,350|cheese dairy|387|23|0.2|32.2|0|1.45|M303700
mozzarella|Mozzarella|d|mi||1|125 ball/balls|125|cheese dairy|259|17.1|0|21|0|0.47|M032100
mozzarella-light|Light mozzarella|d|mi||1|125 ball/balls|125|cheese dairy|158|19.9|0|8.5|0|0.54|M0A1000
feta|Feta|d|mi||2||200|cheese dairy|284|15.7|0|24.1|0|2.39|M012200
halloumi|Halloumi|d|mi||2||225|cheese dairy|315|21.5|0.1|25.1|0|1.57|M524500
parmesan|Parmesan|dr|mi|eg|2|tbsp 5|60,200|cheese dairy|391|35.6|0.1|27.4|0|1.67|M306400
ricotta|Ricotta|d|mi||2||250|cheese dairy|159|8.6|3.4|12.3|0|0.46|M741600
soft-cheese|Full-fat soft cheese|d|mi||1|tbsp 15|180|cream cheese dairy|252|6.6|3.7|23.2|0|0.71|M710800
soft-cheese-light|Light soft cheese|d|mi||1|tbsp 15|180|cream cheese dairy|165|12.4|3.4|11|0|0.54|M820500
goats-cheese|Goat's cheese|d|mi||2||125|cheese dairy|285|17.9|1.9|22.7|0.6|1.48|M6A9600
emmental|Emmental|dr|mi||2|25 slice/slices|200|cheese dairy|374|27.5|0|29.1|0|0.53|M304600
edam|Edam|dr|mi||1|20 slice/slices|200|cheese dairy|317|25.9|0|23.4|0|1.93|M401500
brie|Brie|dr|mi||2||200|cheese dairy|341|22.1|0.1|27.9|0|1.57|M601700
blue-cheese|Blue cheese|dr|mi||2||150,220|stilton cheese dairy|346|21.4|0|28.7|0|2.2|M502700
mascarpone|Mascarpone|d|mi||2|tbsp 15|250|cheese dairy|395|4.5|3.4|40.3|0|0.11|M7A6800
kefir|Kefir|d|mi||2|ml 1.03|515=500 ml|dairy|63|3.2|4.1|3.5|0|0.11|M130300
buttermilk|Buttermilk|d|mi||1|ml 1.03|293=284 ml|dairy|39|3.2|4.7|0.6|0|0.09|M150000
soured-cream|Soured cream|d|mi||1|tbsp 15|150,300|cream dairy|206|2.8|3|20|0|0.1|M172700
creme-fraiche|Crème fraîche|d|mi||1|tbsp 15|200,300|cream dairy|265|2.4|2.5|27|0|0.08|M176800
whipping-cream|Whipping cream|d|mi||1|tbsp 15|300|cream dairy|363|2.2|3|38|0|0.07|M173900
butter|Butter|d|mi||1|tsp 5|250|dairy|732|1.2|0.6|80.6|0|1.94|Q6A4000
ghee|Ghee|d|mi||2|tsp 5|500|butter dairy|897|0.2|0|99.5|0|0.01|Q683000
[Breakfast and baking > Eggs and dairy]
milk-powder|Dried skimmed milk|d|mi||1|tbsp 8|200,300|dairy|347|34.3|50.5|0.5|0|1.39|M884000
whey|Whey protein|d|mi,so|gl,eg,pe,nu|3|30 scoop/scoops|1000|protein powder dairy|346|78.1|3.2|1.6|3.1|0.39|us:16687
[Fridge > Plant protein]
tofu|Firm tofu|p|so||1||280,400|soya|115|15.5|0|5.6|1.3|0.03|H861000
silken-tofu|Silken tofu|p|so||1||300|soya|46|4.6|0|2.9|0.6|0.02|H861100
tempeh|Tempeh|p|so|gl|2||200|soya|207|18.6|8.2|10.8|1.3|0.02|H_000001
seitan|Seitan|p|gl,so|ce,mu|2||200||199|28.4|4|7.2|2.1|1.63|C558000
tofu-sausage|Tofu sausages|p|so,gl|mu,ce,mi,eg,nu|2|50 sausage/sausages|250,300|vegan sausages|195|18.4|5.3|9.8|5.5|1.71|H910300
falafel|Falafel|p|gl|se,so,nu,mi,eg,mu,ce|1|22 falafel/falafels|200||341|13.3|31.8|17.8|0|0.73|us:15970
hummus|Hummus|p|se||1|tbsp 20|200,300|houmous|324|5.9|8|28.5|5.9|0.98|H960000
soya-yoghurt|Plain soya yoghurt|p|so|nu|1|tbsp 20|500|dairy free yogurt|44|4.2|0.3|2.7|0|0.09|H844000
soya-cream|Soya cream|p|so|nu|1|tbsp 15|250|dairy free cream|157|2.2|1.4|15.7|0.5|0.13|H845000
[Tins, pasta and rice > Plant protein]
soya-mince|Dried soya mince|p|so|gl|1||300|tvp vegan mince|351|50.2|13.5|6.7|18.1|0|H765000
soya-milk|Unsweetened soya milk|p|so|nu|1|ml 1.03|1030=1 litre|dairy free milk|30|3.2|0.4|1.3|1.8|0.06|H841100
oat-milk|Oat milk|p|gl||1|ml 1.03|1030=1 litre|dairy free milk|29|0.7|4|1|0.5|0.12|C660000
almond-milk|Unsweetened almond milk|p|nu|so|1|ml 1.03|1030=1 litre|dairy free milk|24|0.9|0.2|2.2|0.1|0.13|H800000
[Breakfast and baking > Plant protein]
soya-protein|Soya protein powder|p|so|gl,mi,nu,pe|2|30 scoop/scoops|1000|protein powder|384|88.3|0|3.4|0|2.5|H011000
nutritional-yeast|Nutritional yeast|p||gl|2|tbsp 5|125||305|48.7|6.2|4.5|22.5|0.35|K762400
[Frozen > Plant protein]
edamame|Edamame beans, podded|p|so||1||500|soya beans|146|13|6.2|6.8|4.2|0.04|G750100
[Frozen > Fish and seafood]
pollock|Frozen white fish fillets|f|fi|cr,mo|1|110 fillet/fillets|520|pollock|57|12.3|0|0.8|0|0.27|T213100
`;
