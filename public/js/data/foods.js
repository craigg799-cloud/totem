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
[Tins, pasta and rice > Rice, pasta and grains]
basmati|Basmati rice|p|||1||500,1000||354|9.2|76.7|1|0.5|0|C_000001
white-rice|Long-grain white rice|p|||1||500,1000||351|7.9|77.1|0.6|2.5|0.04|C352000
brown-rice|Brown rice|p|||1||500,1000|wholegrain|360|8.4|73.4|2.7|4|0.01|C351000
wild-rice|Mixed basmati and wild rice|p|||2||500||360|9.6|73.4|2.3|4|0.01|C354100
pasta|Dried pasta|p|gl|so,mu|1||500,1000|spaghetti penne noodles|346|12.4|68.8|1.6|3.4|0.01|E401000
pasta-wholewheat|Wholewheat pasta|p|gl|so,mu|1||500|spaghetti penne wholemeal|356|14.3|62.9|2.9|10.2|0.01|E510000
egg-noodles|Dried egg noodles|e|gl,eg|so,mu|1|63 nest/nests|250|noodles|342|13.2|66.1|2|3.4|1.25|E432000
fresh-egg-pasta|Fresh egg pasta|e|gl,eg|so,mu,mi|1||300,500|tagliatelle|297|12.1|51.8|3.8|3.6|1|E438000
rice-noodles|Dried rice noodles|p|||1|50 nest/nests|250|noodles|365|7.2|81.9|0.6|1.6|0.24|C559000
glass-noodles|Glass noodles|p|||2|50 nest/nests|200|noodles vermicelli|350|0.2|85.9|0.1|2.7|0.04|H030400
couscous|Couscous|p|gl|so,mu|1||500,1000||350|11.7|68.9|1.7|6.2|0.02|C119200
bulgur|Bulgur wheat|p|gl|so,mu|1||500||353|12.4|68|2|6.7|0.03|C119100
quinoa|Quinoa|p||gl|2||300,500||361|12.6|59.6|6.3|7.6|0.01|C118000
pearl-barley|Pearl barley|p|gl||1||500||313|10.4|62.6|1.4|4.6|0.01|C148000
polenta|Polenta|p||gl,so|1||500|cornmeal|330|8.7|62.8|2.8|9.4|0|C346000
buckwheat|Buckwheat|p||gl|2||500||339|13.1|61.9|3.1|5.5|0|C322000
gnocchi|Gnocchi|p|gl,su|eg,mi,so|1||500||152|3.9|31.9|0.6|1.8|1.3|K270000
[Breakfast and baking > Cereals and flour]
oats|Porridge oats|p|gl||1|tbsp 8|500,1000|oatmeal|348|13.2|53.3|6.7|11|0|C133000
oat-bran|Oat bran|p|gl||1|tbsp 7|500||371|15.6|53.3|7.7|12.9|0|C138000
muesli|No-added-sugar muesli|p|gl,nu|mi,pe,se,so|1||500,750||327|9|55.9|4.9|10.5|0.04|C512300
granola|Granola|h|gl,nu|mi,pe,se,so|2||400,500||421|9|56.4|15.9|7.7|0.53|C514200
cornflakes|Cornflakes|p|gl||1||500||376|7.2|83|0.8|4.1|0.15|C515400
bran-flakes|Bran flakes|p|gl|nu,mi|1||500,750||344|9.9|62.2|2.1|18.3|1.35|us:17310
shredded-wheat|Shredded wheat|p|gl|nu,mi|1||500||367|11.8|69|2.1|12.4|0.01|us:17333
flour|Plain flour|p|gl||1|tbsp 9|500,1500||348|10.5|71.8|0.9|5.3|0|C214100
flour-wholemeal|Wholemeal flour|p|gl||1|tbsp 9|1000,1500||339|12.8|61.8|1.8|12.3|0|C211000
gram-flour|Gram flour|p||gl|1|tbsp 8|1000|chickpea flour|322|20|39.6|5.8|15.4|0.06|H720400
cornflour|Cornflour|p||gl|1|tbsp 8|250,500||348|0.4|85.9|0.1|1|0.01|C446000
[Bread > Bread and wraps]
bread-wholemeal|Wholemeal bread|p|gl,so|mi,se,eg,nu|1|40 slice/slices|800=800 g loaf|toast|248|8.8|41|3.7|7.9|1.2|B111200
bread-white|White bread|p|gl,so|mi,se,eg,nu|1|40 slice/slices|800=800 g loaf|toast|261|8.3|46.8|3.6|3.9|1.49|B314000
bread-seeded|Seeded bread|p|gl,so,se|mi,eg,nu|1|42 slice/slices|800=800 g loaf|toast|282|9.6|46|5.6|4.6|1.1|B314200
bread-rye|Rye bread|p|gl|so,se,mi,nu|2|45 slice/slices|500|toast|220|6|43|1.2|6.5|1.12|B221000
bread-gf|Gluten-free bread|e|eg|so,mi,mu|3|32 slice/slices|500=500 g loaf|toast|221|1.6|44|4|1.2|1.09|B8A8000
roll|Crusty roll|p|gl|so,mi,se|1|60 roll/rolls|240=4 rolls|bread|280|10.1|54|1.8|3.6|1.83|B511000
baguette|Baguette|p|gl|so,mi,se|1|250 baguette/baguettes|250=1 baguette|bread|252|8.3|50|1.3|3.7|1.6|B781200
bagel|Bagels|p|gl|se,so,mi,eg|1|85 bagel/bagels|425=5 bagels|bread|265|10.5|51.1|1.6|2.3|1.33|us:18466
pitta|Wholemeal pitta|p|gl|so,se,mi|1|60 pitta/pittas|360=6 pittas|bread|266|9.8|49.8|1.7|6.1|1.05|us:18332
wrap|Tortilla wraps|p|gl|so,mi,se|1|62 wrap/wraps|496=8 wraps|bread tortillas|296|8.8|46.6|7.8|1.2|1.54|B783012
naan|Plain naan|d|gl,mi|eg,se,so|1|110 naan/naans|220=2 naans|bread|287|9.6|48.2|5.7|2.2|1.16|us:15443
muffin|English muffins|d|gl,mi|so,eg,se|1|65 muffin/muffins|260=4 muffins|bread|226|7.7|43.3|1.8|2.7|1.16|us:16343
[Snacks, nuts and drinks > Crackers and crisps]
rice-cakes|Plain rice cakes|p||se,so|1|8 rice cake/rice cakes|130||371|8|77.5|2.4|3.6|0.01|C532700
crispbread|Rye crispbread|p|gl|se,mi|1|10 crispbread/crispbreads|275|ryvita crackers|334|9.4|62|1.3|18.2|1.29|B6A2000
tortilla-chips|Tortilla chips|p||mi,so,gl|1||200|nachos crisps|471|6|61.9|21.2|4.4|0.83|C546000
popcorn|Plain popping corn|p|||1||500||338|12|55.3|4.4|14.8|0.01|C533000
[Fruit and veg > Potatoes]
potato|Potatoes|p|||1|175 potato/potatoes|1000,2000||86|2|18.5|0.1|1.4|0.03|K120100
new-potato|New potatoes|p|||1|45 new potato/new potatoes|750,1000|baby potatoes|86|2|18.5|0.1|1.4|0.03|K120100
sweet-potato|Sweet potatoes|p|||1|200 sweet potato/sweet potatoes|750,1000||119|1.6|25.2|0.6|3.1|0.01|K420100
[Frozen > Potatoes]
oven-chips|Oven chips|p||gl|1||900,1500|fries|123|2.2|20.2|3.2|2.3|0.05|K130200
[Fruit and veg > Vegetables]
broccoli|Broccoli|p|||1|330 head/heads|330=1 head||35|3.6|2.3|0.6|3|0.07|G312100
tenderstem|Long-stem broccoli|p|||2|18 stem/stems|200|tenderstem|35|3.6|2.3|0.6|3|0.07|G312100
cauliflower|Cauliflower|p|||1|600 cauliflower/cauliflowers|600=1 cauliflower||35|2.4|5.3|0.3|2.9|0.03|G311100
carrot|Carrots|p|||1|80 carrot/carrots|500,1000||40|0.8|6.5|0.4|2.9|0.06|G620100
green-beans|Green beans|p|||1||220,400||28|2.2|3.4|0.2|1.9|0|G710100
spinach|Spinach|p|||1||200,400||18|2.1|0.9|0.3|1.8|0.12|G211100
kale|Kale|p|||1||200||53|4.2|3.3|0.7|8.4|0.06|G322100
cabbage|White cabbage|p|||1|700 cabbage/cabbages|700=1 cabbage||32|1.4|4.5|0.2|3|0.01|G342100
savoy|Savoy cabbage|p|||1|600 cabbage/cabbages|600=1 cabbage||37|2.8|4.1|0.3|2.8|0.02|G343100
sweetheart-cabbage|Sweetheart cabbage|p|||1|500 cabbage/cabbages|500=1 cabbage|pointed cabbage|31|1.2|4.5|0.2|3|0.04|G344100
red-cabbage|Red cabbage|p|||1|800 red cabbage/red cabbages|800=1 red cabbage||28|1.6|3.7|0.2|2.5|0.03|G341100
sprouts|Brussels sprouts|p|||1|18 sprout/sprouts|500||40|4.5|2.3|0.3|4.4|0.02|G332100
pak-choi|Pak choi|p|||1|110 pak choi/pak choi|230|bok choy|16|1.8|1|0.2|1.7|0.03|G324100
cos-lettuce|Romaine lettuce|p|||1|250 lettuce/lettuces|250=1 lettuce|salad|14|1.2|1.3|0.1|1.6|0.02|G107100
little-gem|Little gem lettuce|p|||1|90 little gem/little gems|180=2 little gems|salad|14|1.2|1.3|0.1|1.6|0.02|G107100
salad-leaves|Mixed salad leaves|p|||1||120,200|lettuce|15|1.2|1.3|0.1|1.8|0.07|G108100
rocket|Rocket|p|||1||60,100|salad leaves|21|3.6|0|0.4|1.7|0.07|G130100
cucumber|Cucumber|p|||1|350 cucumber/cucumbers|350=1 cucumber|salad|17|1.1|2|0.2|0.9|0.01|G520100
tomato|Tomatoes|p|||1|85 tomato/tomatoes|510=6 tomatoes|salad|22|0.9|3.2|0.1|1.3|0.01|G561100
cherry-tomato|Cherry tomatoes|p|||1|15 cherry tomato/cherry tomatoes|250,500|salad tomatoes|22|0.9|3.2|0.1|1.3|0.01|G561100
pepper|Peppers|p|||1|150 pepper/peppers|450=3 peppers|capsicum|36|1|6.2|0.2|2.2|0|G543100
onion|Onions|p|||1|150 onion/onions|1000||34|1.2|6|0.1|1.4|0.02|G480100
red-onion|Red onions|p|||1|130 red onion/red onions|390=3 red onions|onion|34|1.2|6|0.1|1.4|0.02|G480100
shallot|Shallots|p|||1|25 shallot/shallots|400|onion|33|2|3.2|0.1|5.4|0.03|G485100
spring-onion|Spring onions|p|||1|15 spring onion/spring onions|100=1 bunch|onion|27|1.9|3|0.2|2.6|0.03|G482100
leek|Leeks|p|||1|150 leek/leeks|450=3 leeks||36|2.1|5|0.2|2.2|0|G470100
garlic|Garlic|p|||1|4 clove/cloves|40=1 bulb||97|6|3|0.4|28.3|0.02|G490100
ginger|Fresh ginger|p|||1|tbsp 8|100=1 piece||48|1.9|6.8|0.8|1.9|0.03|R211200
chilli|Red chillies|p|||1|12 chilli/chillies|60|chilli chili spicy|40|1.9|6.2|0.4|1.5|0.02|G554100
mushroom|Mushrooms|p|||1|18 mushroom/mushrooms|250,400||29|3.7|2.9|0.3|1.9|0.1|K701100
shiitake|Shiitake mushrooms|p|||2|15 mushroom/mushrooms|125|mushroom|30|2.5|2.4|0.2|4.2|0|K724100
courgette|Courgettes|p|||1|200 courgette/courgettes|600=3 courgettes||22|1.3|3|0.3|1.1|0|G582100
aubergine|Aubergines|p|||1|300 aubergine/aubergines|300=1 aubergine||19|0.6|3|0.2|1.4|0.01|G510100
celery|Celery|p|ce||1|40 stick/sticks|350=1 head||17|1.2|1.5|0.1|2.6|0.2|G220100
celeriac|Celeriac|p|ce||1|600 celeriac/celeriacs|600=1 celeriac||30|1.6|2.8|0.3|4.2|0.19|G660100
fennel|Fennel|p|||1|230 bulb/bulbs|230=1 bulb||27|1.4|3.4|0.2|3.3|0.07|G430100
asparagus|Asparagus|p|||3|20 spear/spears|230||28|2|4|0.2|1.4|0.01|G450100
beetroot|Cooked beetroot|p|||1|60 beetroot/beetroots|250||58|1.6|11|0.3|2.6|0.13|G613132
parsnip|Parsnips|p|||1|110 parsnip/parsnips|500||59|2.7|9.7|0.4|2.1|0.02|G640100
swede|Swede|p|||1|600 swede/swedes|600=1 swede|neeps|22|1.2|2.3|0.2|2.9|0.03|G611100
butternut|Butternut squash|p|||1|800 squash/squashes|800=1 squash|pumpkin|48|1|9.7|0.1|2|0.01|us:13075
mangetout|Mangetout|p|||2||160|sugar snap peas|38|3.6|4.4|0.2|2|0.04|G761100
beansprouts|Beansprouts|p|||1||300||19|3.2|0.3|0.3|1.2|0.01|H650100
stir-fry-veg|Stir-fry veg mix|p|||1||320,600||30|2|3.6|0.3|2|0.02|G994100
radish|Radishes|p|||1|10 radish/radishes|200|salad|18|1.1|2.3|0.1|1.5|0.05|G691100
coriander|Fresh coriander|p|||1|tbsp 4|30,80|herbs cilantro|37|3.5|1.9|0.7|4.7|0.09|G_000001
parsley|Fresh parsley|p|||1|tbsp 4|30,80|herbs|33|4.1|1.3|0.4|4.2|0.31|G250100
mint|Fresh mint|p|||1|tbsp 4|30|herbs|46|4.7|2.4|0.6|5.9|0.04|G_000003
basil|Fresh basil|p|||1|tbsp 4|30|herbs|23|3.1|0.3|0.6|1.6|0.01|G061000
dill|Fresh dill|p|||1|tbsp 4|20|herbs|57|3.7|7.4|0.8|2.8|0.07|G_000002
chives|Fresh chives|p|||1|tbsp 4|20|herbs|29|2.6|1.5|0.7|2.6|0.02|G081100
[Frozen > Vegetables]
peas|Frozen peas|p|||1|tbsp 15|800=800 g bag|garden peas|77|4.9|10|0.7|5.3|0.01|G760200
spinach-frozen|Frozen spinach|p|||1||900=900 g bag||20|2.3|1|0.3|1.9|0.13|G211200
broccoli-frozen|Frozen broccoli|p|||1||900=900 g bag||31|2.2|2.4|0.7|3.3|0.07|G312200
green-beans-frozen|Frozen green beans|p|||1||800=800 g bag||29|1.9|3.7|0.3|2.1|0|G710200
mixed-veg|Frozen mixed veg|p|||1||1000=1 kg bag|peas carrots|62|3.4|8.9|0.4|4|0.03|G992200
[Tins, pasta and rice > Vegetables]
tinned-tomatoes|Tinned chopped tomatoes|p|||1|400 tin/tins|400=400 g tin,1600=4 tins||23|1.2|3.2|0.3|0.9|0.01|G568900
passata|Passata|p|||1|500 carton/cartons|500|tomatoes|29|1.2|3.9|0.1|1.8|0.31|R161200
sweetcorn|Tinned sweetcorn in water|p|||1|160 tin/tins|160=200 g tin|corn|67|3|9.6|1.3|2.9|0.01|G570232
roasted-peppers|Roasted peppers from a jar|p|||2|60 pepper/peppers|350||36|0.7|6.1|0.1|1.8|1.19|G543802
sundried-tomatoes|Sun-dried tomatoes in oil|p||su|2|8 piece/pieces|160||293|6.5|23.3|16.3|9.4|3.31|G567702
sauerkraut|Sauerkraut|p|||1|tbsp 20|500||34|1.1|2.4|0.4|4|0.98|G345902
[Fruit and veg > Fruit]
apple|Apples|p|||1|130 apple/apples|780=6 apples||58|0.4|11.7|0.5|2.3|0|F110100
banana|Bananas|p|||1|110 banana/bananas|550=5 bananas||79|1.3|15.9|0.4|2|0|F503100
orange|Oranges|p|||1|140 orange/oranges|700=5 oranges||49|1|8.8|0.2|2.2|0.01|F603100
satsuma|Satsumas|p|||1|65 satsuma/satsumas|390=6 satsumas|easy peelers clementines|50|0.8|9.6|0.3|1.1|0.01|F608100
pear|Pears|p|||1|140 pear/pears|560=4 pears||58|0.3|13.2|0.3|2.8|0|F130100
strawberry|Strawberries|p|||2|15 strawberry/strawberries|400|berries|37|0.8|5.9|0.4|2|0|F301100
raspberry|Raspberries|p|||3||150,225|berries|43|1|5.2|0.3|4.7|0|F302100
blueberry|Blueberries|p|||2||150,300|berries|61|0.5|9.7|0.6|4.9|0.01|F304100
blackberry|Blackberries|p|||2||150|berries|49|1.3|10.2|0.2|3.2|0|F303100
grapes|Grapes|p|||2|5 grape/grapes|400||61|0.8|12.2|0.3|1.6|0.01|F310100
kiwi|Kiwis|p|||1|65 kiwi/kiwis|390=6 kiwis||61|0.9|10.1|0.5|3.9|0.01|F514100
mango|Mangoes|p|||2|200 mango/mangoes|200=1 mango||60|0.7|12|0.5|1.7|0.02|F516100
pineapple|Pineapple|p|||2|500 pineapple/pineapples|500=1 pineapple||46|0.5|9.4|0.1|1.4|0.01|F501100
melon|Melon|p|||2|700 melon/melons|700=1 melon||46|0.5|10.1|0.1|1.1|0.04|F533100
watermelon|Watermelon|p|||2||1000|melon|35|0.6|7|0.4|0.2|0.01|F535100
peach|Peaches|p|||2|110 peach/peaches|440=4 peaches|nectarines|39|0.7|8|0.1|1.7|0|F203100
plum|Plums|p|||1|55 plum/plums|400||49|0.3|10.7|0.2|1.7|0|F220100
cherries|Cherries|p|||3|7 cherry/cherries|300||71|0.9|15.3|0.3|1.9|0|F211100
grapefruit|Grapefruit|p|||1|160 grapefruit/grapefruits|160=1 grapefruit||35|0.5|6.5|0.1|0.6|0|F604100
lemon|Lemons|p|||1|60 lemon/lemons|60=1 lemon,240=4 lemons||40|0.7|3.2|0.4|1.3|0.01|F601100
lime|Limes|p|||1|45 lime/limes|45=1 lime,180=4 limes||28|0.5|1.9|0.2|1.3|0.01|F602100
pomegranate|Pomegranate seeds|p|||2|tbsp 12|120||79|0.7|16.1|0.6|2.2|0.01|F506100
avocado|Avocados|p|||2|140 avocado/avocados|140=1 avocado,280=2 avocados||132|1.4|1.4|12.5|4.1|0.01|F502100
[Frozen > Fruit]
berries-frozen|Frozen mixed berries|p|||1|tbsp 15|500=500 g bag,1000=1 kg bag|raspberries blueberries|43|1|5.2|0.3|4.7|0|F302100
mango-frozen|Frozen mango|p|||1||500=500 g bag||60|0.7|12|0.5|1.7|0.02|F516100
[Breakfast and baking > Fruit]
raisins|Raisins|p||nu,pe,se|1|tbsp 12|500|sultanas dried fruit|288|2.7|61.8|1|5.4|0.03|F840100
dates|Dates|p||nu,pe,se|2|8 date/dates|250,500|dried fruit|356|2.6|79.3|0.4|11.2|0.01|F504400
apricots|Dried apricots|p|su|nu,pe|2|8 apricot/apricots|250,500|dried fruit|216|2.7|44|0.2|6|0.01|F201400
prunes|Prunes|p||nu,pe|1|9 prune/prunes|250|dried fruit|205|2.3|44.2|0|6.1|0|F220400
cranberries|Dried cranberries|p||nu,pe,se|2|tbsp 10|150|dried fruit|287|0.5|68.6|0.3|3.9|0.04|F414400
[Tins, pasta and rice > Fruit]
pineapple-tinned|Tinned pineapple in juice|p|||1|260 tin/tins|260=432 g tin||46|0.5|9.4|0.1|1.4|0.01|F501100
peaches-tinned|Tinned peaches in juice|p|||1|250 tin/tins|250=415 g tin||39|0.7|8|0.1|1.7|0|F203100
`;
