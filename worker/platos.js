/* Del nombre de una receta en español a una descripción del plato en inglés para el generador de imágenes.
 *
 * Problema que resuelve (pedido del propietario, 2026-12-10): "Albóndigas con puré" salía solo con albóndigas.
 * Ahora el nombre se separa en sus componentes ("albóndigas de pavo en salsa de tomate" | "puré de papas" | "brócoli")
 * y el prompt pide cada componente como una porción propia, separada y visible en el plato.
 *
 * Todo es local y determinista (un diccionario), sin costo y sin llamar a ningún servicio.
 *   describePlato(nombre, momento) → {tipo: "plato"|"unico"|"bebida", partes: [{es, en}], texto, faltan: [palabras sin traducir]}
 */
const N = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/* Palabras que no se ven en una foto (marketing, horario, nutrición): se quitan. */
const RUIDO = /\((?:[^)]*)\)|\bpost ?entreno\b|\bde recuperacion\b|\bnocturn[oa]\b|\bproteic[oa]s?\b|\bfit\b|\bliviano?a?\b|\baligerad[oa]s?\b|\bversion\b|\brapid[oa]\b|\bcaser[oa]s?\b|\bsimple\b|\bestilo\b|\btipo\b|\bde colacion\b|\bsin azucar\b|\bcon poca sal\b|\bcon menos [a-z]+\b|\bal plato\b/g;

/* Platos con nombre propio o expresiones fijas → descripción visual en inglés (van primero, ganan a todo). */
const FIJOS = [
  ["ensalada chilena", "Chilean salad of sliced tomatoes and thin onion strips with cilantro"],
  ["ensalada rusa", "Russian salad of diced potatoes, carrots and peas with mayonnaise"],
  ["ensalada cesar", "caesar salad with romaine lettuce, croutons and parmesan"],
  ["pastel de choclo", "Chilean pastel de choclo, golden baked corn pie in a clay dish"],
  ["porotos granados", "Chilean porotos granados, fresh cranberry bean stew with corn and pumpkin"],
  ["porotos con riendas", "Chilean beans stew with spaghetti strands and pumpkin"],
  ["mote con huesillos?", "mote con huesillo, a glass of peach nectar with dried peaches and boiled wheat"],
  ["arroz con leche", "rice pudding with cinnamon"],
  ["semola con leche", "semolina pudding"],
  ["huevos pericos", "scrambled eggs with tomato and scallions"],
  ["huevos rancheros", "huevos rancheros, fried eggs on tortillas with tomato salsa"],
  ["tortilla espanola", "Spanish potato omelette, thick wedge"],
  ["carne mechada", "shredded braised beef"],
  ["barros luco", "Chilean sandwich of thin beef steak and melted cheese in a bread roll"],
  ["lomo saltado", "Peruvian lomo saltado, beef strips stir-fried with tomato, onion and french fries"],
  ["papas francesas", "french fries"],
  ["papas fritas", "french fries"],
  ["caldillo de congrio", "Chilean conger eel soup with potatoes"],
  ["pescado sudado", "Peruvian steamed fish in tomato and onion broth"],
  ["tostadas francesas", "french toast"],
  ["empanadas de pino", "Chilean baked empanadas filled with beef, onion, egg and olive"],
  ["pino magro de carne|pino magro|pino de carne", "Chilean pino filling of ground beef and onion"],
  ["aji de color", "paprika"],
  ["aji de gallina", "aji de gallina, creamy shredded chicken in yellow pepper sauce"],
  ["arroz chaufa", "chaufa fried rice"],
  ["chaufa", "chaufa fried rice"],
  ["salsa criolla", "onion salsa criolla"],
  ["pebre", "pebre salsa of chopped tomato, onion and cilantro"],
  ["pino", "Chilean pino filling of ground beef and onion"],
  ["charquican", "Chilean charquican, mashed stew of beef, pumpkin, potatoes, corn and peas"],
  ["tomatican", "Chilean tomatican, tomato and corn stew"],
  ["cazuela", "Chilean cazuela soup with a piece of meat, potato, pumpkin and corn on the cob in clear broth"],
  ["ajiaco", "Chilean ajiaco, beef and potato soup"],
  ["carbonada", "Chilean carbonada, beef and diced vegetable soup"],
  ["locro", "locro, squash and corn stew"],
  ["humitas?", "Chilean humitas, corn paste wrapped in corn husks"],
  ["pantrucas|pancutras", "Chilean pantrucas soup with hand-torn pasta sheets"],
  ["mazamorra", "mazamorra corn pudding"],
  ["sopaipillas?", "Chilean sopaipillas, round golden pumpkin flatbreads"],
  ["chupe", "chupe gratin in a clay dish"],
  ["salpicon", "salpicon, chopped beef salad with diced vegetables"],
  ["macedonia", "fruit salad"],
  ["paletas heladas", "homemade ice pops"],
  ["frutos secos", "mixed nuts"],
  ["pepas de zapallo", "pumpkin seeds"],
  ["pepas de maravilla", "sunflower seeds"],
  ["mantequilla de mani", "peanut butter"],
  ["aceite de oliva", "olive oil"],
  ["queso fresco", "fresh white cheese"],
  ["queso cottage", "cottage cheese"],
  ["carne molida", "ground beef"],
  ["pavo molido", "ground turkey"],
  ["claras de huevo", "egg whites"],
  ["cabellos de angel", "angel hair pasta"],
  ["zapallos? italianos?", "zucchini"],
  ["arroz integral", "brown rice"],
  ["arroz graneado", "fluffy white rice"],
  ["arroz (?:a la )?color", "Chilean rice tinted with paprika"],
  ["pan integral", "whole wheat bread"],
  ["fideos integrales", "whole wheat noodles"],
  ["huevos? duros?", "hard-boiled eggs"],
  ["huevos? revueltos?", "scrambled eggs"],
  ["huevos? pochados?", "poached egg"],
  ["porotos negros", "black beans"],
  ["porotos verdes", "green beans"],
  ["hojas verdes", "mixed salad leaves"],
  ["pure de papas?", "mashed potatoes"],
  ["papas cocidas", "boiled potatoes"],
  ["papas? al horno", "roasted potato wedges"],
  ["papas aplastadas", "smashed potatoes"],
  ["papas? asadas?", "roasted potatoes"],
  ["camote al horno", "roasted sweet potato"],
  ["verduras al vapor", "steamed vegetables"],
  ["verduras salteadas", "sautéed vegetables"],
  ["verduras asadas", "roasted vegetables"],
  ["pan pita", "pita bread"],
  ["yogur griego", "greek yogurt"],
  ["yogur natural", "plain yogurt"],
  ["leche de coco", "coconut milk"],
  ["salsa de soya", "soy sauce"],
  ["a la soya", "soy-glazed"],
  ["lomo liso", "beef sirloin"],
  ["posta (?:negra|rosada)", "lean beef steak"],
  ["sin [a-z]+", ""],
];
/* "X de Y" en español es "Y X" en inglés para estos platos. */
const CABEZA = {
  pure: "mash", ensalada: "salad", ensaladas: "salad", sopa: "soup", crema: "cream soup", caldo: "broth", consome: "consomme",
  albondigas: "meatballs", hamburguesas: "patties", hamburguesa: "patty", croquetas: "croquettes", tortitas: "patties",
  tortillitas: "fritters", tortilla: "omelette", omelette: "omelette", frittata: "frittata", budin: "bake", pastel: "pie",
  batido: "smoothie", licuado: "smoothie", smoothie: "smoothie", jugo: "juice", bowl: "bowl", brochetas: "skewers",
  rollitos: "rolls", bolitas: "balls", barritas: "bars", bastones: "sticks", cubos: "cubes", tostadas: "toasts",
  tostada: "toast", muffins: "muffins", muffin: "muffin", panqueques: "pancakes", panqueque: "pancake", crepes: "crepes",
  guiso: "stew", estofado: "stew", queque: "loaf cake", galletas: "cookies", compota: "compote", pudin: "pudding",
  mousse: "mousse", flan: "flan", lomo: "loin", trutro: "thigh", trutros: "thighs", pechuga: "breast", filete: "fillet",
  empanadas: "empanadas", tacos: "tacos", wrap: "wrap", wraps: "wraps", quesadillas: "quesadillas", quesadilla: "quesadilla",
  burrito: "burrito", burritos: "burritos", sandwich: "sandwich", copa: "cup", vaso: "glass", mix: "mix", chips: "chips",
  dip: "dip", gajos: "wedges", rodajas: "slices", capas: "layers", noquis: "gnocchi", pizzetas: "mini pizzas",
  arvejado: "stew with green peas", salteado: "stir-fry", saltado: "stir-fry", tabule: "tabbouleh", hummus: "hummus",
  fajitas: "fajitas", anticuchos: "anticuchos skewers", bandeja: "sheet-pan bake", wok: "wok stir-fry", revuelto: "scramble", enchiladas: "enchiladas", minestrone: "minestrone",
};
/* Preparaciones: se ponen delante en inglés ("pollo al horno" → "oven-baked chicken"). */
const PREP = [
  ["al horno|horneado?s?|horneadas?", "oven-baked"], ["a la plancha|plancha", "grilled"], ["al vapor|vapor", "steamed"],
  ["a la parrilla|parrilla", "grilled"], ["al sarten|sarten", "pan-seared"], ["a la olla|olla", "pot-braised"],
  ["salteado?s?|salteadas?", "sautéed"], ["asado?s?|asadas?", "roasted"], ["cocido?s?|cocidas?", "boiled"],
  ["guisado?s?|guisadas?", "stewed"], ["frito?s?|fritas?", "fried"], ["apanado?s?|apanadas?", "breaded"],
  ["gratinado?s?|gratinadas?", "au gratin"], ["relleno?s?|rellenas?", "stuffed"], ["desmenuzado?s?|desmechad[oa]s?", "shredded"],
  ["encebollado?s?|encebolladas?", "with caramelized onions"], ["pochado?s?|pochadas?", "poached"], ["glaseado?s?", "glazed"],
  ["tostado?s?|tostadas?", "toasted"], ["crujientes?", "crispy"], ["cremos[oa]s?", "creamy"], ["tibi[oa]s?", "warm"],
  ["fri[oa]s?", "cold"], ["calientes?", "hot"], ["crud[oa]s?", "raw"], ["remojad[oa]s?", "soaked"],
  ["rallad[oa]s?", "grated"], ["batid[oa]s?", "whipped"], ["a la jardinera|jardinera", "with mixed diced peas and carrots"], ["a la cacerola|cacerola", "casserole-braised"], ["aplastad[oa]s?", "smashed"], ["dorad[oa]s?", "golden"], ["derretid[oa]s?", "melted"], ["caldos[oa]s?", "brothy"],
  ["espes[oa]s?", "thick"], ["al pimenton", "paprika-rubbed"], ["al curry", "curry"], ["al ajillo", "garlic"],
  ["al ajo", "garlic"], ["al limon", "lemon"], ["a la mostaza", "mustard-glazed"], ["al oregano", "oregano"],
  ["al comino", "cumin-spiced"], ["a las finas hierbas|a las hierbas|a la hierbas|con hierbas", "herb-crusted"],
  ["al pesto", "pesto"], ["a la chilena", "Chilean-style"], ["a la mexicana", "Mexican-style"], ["a la peruana|peruan[oa]", "Peruvian-style"],
  ["a la bolonesa|bolonesa", "bolognese"], ["a la criolla|criolla", "creole-style"], ["a lo pobre", "with fried egg and caramelized onion"],
  ["a la provenzal|provenzal", "with garlic and parsley"], ["a la ranchera|ranchera", "ranchero-style"], ["a la naranja", "orange-glazed"],
  ["a la curcuma|con curcuma", "turmeric"], ["al cilantro", "cilantro"], ["a la menta", "mint"], ["al merken|merken", "merken-spiced"],
  ["en papillote|papillote", "baked in parchment paper"], ["al wok|wok", "wok-tossed"], ["en bandeja|bandeja", "sheet-pan"],
  ["asiatic[oa]", "Asian-style"], ["colombian[oa]", "Colombian-style"], ["mediterrane[oa]", "Mediterranean"], ["chilen[oa]", "Chilean-style"],
  ["mexican[oa]", "Mexican-style"], ["espanol[a]?", "Spanish-style"], ["de campo|campo", "country-style"], ["primavera", "spring vegetable"],
  ["magr[oa]s?", "lean"], ["integral(?:es)?", "whole wheat"], ["natural", "plain"], ["salad[oa]s?", "savory"], ["mini", "mini"],
];
/* Ingredientes y palabras sueltas. */
const PAL = {
  pollo: "chicken", ave: "chicken", pavo: "turkey", vacuno: "beef", carne: "beef", cerdo: "pork", cordero: "lamb", bistec: "beef steak",
  posta: "beef steak", osobuco: "osso buco", longaniza: "sausage", jamon: "ham", charqui: "beef jerky", pescado: "fish fillet",
  merluza: "hake fillet", reineta: "white fish fillet", congrio: "conger eel fillet", salmon: "salmon fillet", atun: "tuna",
  jurel: "jack mackerel", camarones: "shrimp", tofu: "tofu cubes", huevo: "egg", huevos: "eggs", clara: "egg white", claras: "egg whites",
  arroz: "rice", fideos: "noodles", tallarines: "spaghetti", spaghetti: "spaghetti", pasta: "pasta", cuscus: "couscous", quinoa: "quinoa",
  mote: "mote wheat grains", bulgur: "bulgur", polenta: "polenta", semola: "semolina", avena: "oats", granola: "granola", pan: "bread",
  marraqueta: "Chilean crusty bread roll", pita: "pita", tortillas: "tortillas", totopos: "tortilla chips",
  papas: "potatoes", papa: "potato", camote: "sweet potato", lentejas: "lentils", porotos: "beans", garbanzos: "chickpeas",
  arvejas: "green peas", choclo: "sweet corn", zapallo: "pumpkin", zapallos: "pumpkin", espinaca: "spinach", acelga: "chard",
  acelgas: "chard", brocoli: "broccoli", coliflor: "cauliflower", repollo: "cabbage", lechuga: "lettuce", rucula: "arugula",
  pepino: "cucumber", tomate: "tomato", tomates: "tomatoes", cherry: "cherry", zanahoria: "carrot", zanahorias: "carrots",
  betarraga: "beetroot", apio: "celery", cebolla: "onion", cebollin: "scallions", puerro: "leek", puerros: "leeks", ajo: "garlic",
  pimenton: "red bell pepper", pimentones: "bell peppers", champinones: "mushrooms", champinon: "mushroom", berenjena: "eggplant",
  berenjenas: "eggplant", esparragos: "asparagus", alcachofas: "artichokes", aceitunas: "olives", palta: "avocado",
  guacamole: "guacamole", verduras: "vegetables", verdura: "vegetables", vegetal: "vegetable", vegetales: "vegetables",
  platano: "banana", manzana: "apple", pera: "pear", peras: "pears", naranja: "orange", mandarina: "mandarin", mandarinas: "mandarins",
  kiwi: "kiwi", frutilla: "strawberry", frutillas: "strawberries", frambuesa: "raspberry", frambuesas: "raspberries",
  arandanos: "blueberries", mango: "mango", pina: "pineapple", durazno: "peach", duraznos: "peaches", damasco: "apricot",
  damascos: "apricots", ciruela: "plum", ciruelas: "plums", uva: "grape", uvas: "grapes", sandia: "watermelon", melon: "melon",
  frutas: "fruit", fruta: "fruit", pasas: "raisins", huesillos: "dried peaches", huesillo: "dried peach",
  nueces: "walnuts", almendras: "almonds", mani: "peanuts", pistachos: "pistachios", chia: "chia seeds", linaza: "flaxseed",
  sesamo: "sesame seeds", pepas: "seeds", cacao: "cocoa", canela: "cinnamon", miel: "honey", azucar: "sugar",
  yogur: "yogurt", kefir: "kefir", leche: "milk", queso: "cheese", quesillo: "fresh cheese", ricota: "ricotta", cottage: "cottage cheese",
  mozzarella: "mozzarella", parmesano: "parmesan", mantequilla: "butter", mayonesa: "mayonnaise", mostaza: "mustard",
  salsa: "sauce", vinagreta: "vinaigrette", pesto: "pesto", chimichurri: "chimichurri", tahini: "tahini", curry: "curry",
  oregano: "oregano", comino: "cumin", cilantro: "cilantro", perejil: "parsley", albahaca: "basil", menta: "mint",
  curcuma: "turmeric", especias: "spices", hierbas: "herbs", limon: "lemon", aji: "chili pepper", chili: "chili", soya: "soy sauce",
  aceite: "oil", oliva: "olive", sal: "salt", picadillo: "chopped mix", falafel: "falafel", ceviche: "ceviche", tabule: "tabbouleh",
  griego: "greek", griega: "greek", negros: "black", negras: "black", rojas: "red", rojos: "red", blancos: "white", blancas: "white",
  verde: "green", verdes: "green", fresco: "fresh", fresca: "fresh", estacion: "seasonal", molido: "ground", molida: "ground",
  bowl: "bowl", postre: "dessert", desayuno: "breakfast", cesar: "caesar", proteina: "protein", plato: "", media: "half",
  horno: "oven-baked", mini: "mini", copa: "cup", vaso: "glass", cubos: "cubes", rodajas: "slices", gajos: "wedges", sobre: "on top of", capas: "layers",
};
const CONECTOR = {y: "and", con: "with", en: "in", de: "of", del: "of", al: "", a: "", la: "", las: "", el: "", los: "", sobre: "on top of", o: "or"};

/* Traduce un fragmento ("albondigas de pavo en salsa de tomate"). */
function tr(t, faltan){
  t = t.trim().replace(/\s+/g, " ");
  if(!t) return "";
  let r = t.match(/^(.+?) rellen[oa]s? (?:de|con) (.+)$/);  // "champinones rellenos de queso"
  if(r) return `${tr(r[1], faltan)} stuffed with ${lista(r[2], faltan)}`;
  for(const [es, en] of FIJOS){                       // nombres propios / expresiones fijas
    const re = new RegExp("\\b(?:" + es + ")\\b");
    const m = t.match(re);
    if(m){
      const izq = tr(t.slice(0, m.index), faltan), resto = t.slice(m.index + m[0].length).trim();
      const der = /^(?:de|del|con) /.test(resto) ? ", made with " + lista(resto.replace(/^\S+ /, ""), faltan) : tr(resto, faltan);
      return [izq, en].filter(Boolean).join(" ") + (der.startsWith(",") ? der : der ? " " + der : "");
    }
  }
  let m = t.match(/^(.*?)\ben salsa (?:de )?(.+)$/);    // "X en salsa de Y" → "X in Y sauce"
  if(m) return `${tr(m[1], faltan)} in ${tr(m[2], faltan)} sauce`.trim();
  const pre = [];
  for(const [es, en] of PREP){                         // preparaciones → adjetivos delante
    const re = new RegExp("\\s(?:" + es + ")(?: y (" + SABOR + "))?(?=\\s|$)");
    const x = t.match(re);
    if(x && t.replace(re, " ").trim()){ pre.push(x[1] ? en + " and " + PAL[x[1]] : en); t = t.replace(re, " ").replace(/\s+/g, " ").trim(); }
  }
  t = t.replace(/\s+(?:al|a la|a lo|en)$/, "");        // restos de "al horno", etc.
  m = t.match(/^([a-z]+) (?:de|del) (.+)$/);           // "albondigas de pavo" → "turkey meatballs"
  let en;
  if(m && CABEZA[m[1]] !== undefined) en = `${lista(m[2], faltan)} ${CABEZA[m[1]]}`;
  else if(t === "pure") en = "mashed potatoes";
  else if(CABEZA[t] !== undefined) en = CABEZA[t];
  else en = palabras(t, faltan);
  return [...pre, en].filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
}
/* "porotos negros, choclo y tomate" → "black beans, sweet corn and tomato" */
function lista(t, faltan){
  const xs = t.split(/\s*,\s*|\s+y\s+/).filter(Boolean).map(x => tr(x, faltan));
  return xs.length < 2 ? xs.join("") : xs.slice(0, -1).join(", ") + " and " + xs[xs.length - 1];
}
/* Palabra por palabra; los adjetivos españoles van después del sustantivo, en inglés antes. */
function palabras(t, faltan){
  const out = [];
  for(const w of t.replace(/,/g, " y ").split(" ").filter(Boolean)){
    if(w in CONECTOR){ if(CONECTOR[w]) out.push(CONECTOR[w]); continue; }
    if(w in PAL){
      const en = PAL[w];
      if(ADJ.has(w) && out.length && !(out[out.length - 1] in INV)) out.splice(out.length - 1, 0, en);
      else if(en) out.push(en);
      continue;
    }
    if(CABEZA[w] !== undefined){ out.push(CABEZA[w]); continue; }
    const pr = PREP.find(([es]) => new RegExp("^(?:" + es + ")$").test(w));
    if(pr){ out.push(pr[1]); continue; }
    faltan.push(w); out.push(w);
  }
  return out.join(" ").replace(/\bof of\b/g, "of");
}
const SABOR = "perejil|oregano|ajo|cilantro|romero|miel|merken|comino|albahaca|limon|naranja|mostaza|hierbas|menta|pimenton|curcuma|canela";
/* Lo que se espolvorea o se rocía: no es una porción aparte, va "por encima". */
const TOPPING = /^(canela|miel|chia|cacao|sesamo|linaza|oregano|perejil|cilantro|comino|merken|aji de color|limon|jugo de limon|aceite de oliva|ajo|albahaca|menta|curcuma|pepas de [a-z]+|semillas)$/;
const ADJ = new Set("griego griega negros negras rojas rojos blancos blancas verde verdes fresco fresca molido molida cherry".split(" "));
const INV = {};

/* Platos que se sirven como una sola preparación (el "con" son toppings o relleno, no acompañamientos aparte). */
const UNICO = /^(ensaladas?|huevos? revueltos?|revuelto|cottage|ricota|quesillo|sopa|crema|caldo|caldillo|consome|batido|licuado|smoothie|jugo|bowl|avena|yogur|kefir|tostadas?|sandwich|wrap|tacos|burritos?|quesadillas?|tortilla|tortillitas|omelette|frittata|budin|muffins?|panqueques?|crepes|rollitos|bolitas|barritas|galletas|queque|pudin|compota|copa|vaso|mix|porotos con riendas|arroz con leche|semola|cazuela|ajiaco|carbonada|locro|chupe|guiso|estofado|charquican|tomatican|pastel|humitas|pizzetas|empanadas|enchiladas|fajitas|minestrone|tabule|hummus|dip|salpicon|macedonia|paletas|mote con|granola|chia|huevos pericos|huevos rancheros|pantrucas|pancutras)\b/;
const BEBIDA = /^(batido|licuado|smoothie|jugo|leche|kefir|vaso)\b/;
/* Un "y" dentro de una ensalada que acompaña ("ensalada de tomate y pepino") sigue siendo la misma ensalada. */
const CRUDO = /^(tomates?|pepino|lechuga|palta|zanahoria|repollo|choclo|apio|rucula|cebolla|cebollin|betarraga|hojas verdes|aceitunas|cilantro|perejil|limon)\b/;

export function describePlato(nombre, momento){
  const faltan = [];
  let t = N(nombre).replace(/[^a-zñ,() ]/g, " ").replace(RUIDO, " ").replace(/\s+/g, " ").replace(/\s+,/g, ",").trim();
  t = t.replace(/^(.*?) acompanad[oa]s? (?:de|con) /, "$1 con ").replace(/\b(rellen[oa]s?) con /, "$1 de ");
  const bebida = BEBIDA.test(t), unico = bebida || UNICO.test(t);
  let partes;
  if(unico){
    // El plato completo es una cosa; se nombran los ingredientes que deben verse.
    const i = t.indexOf(" con ");
    const base = i > 0 && !/^(porotos con riendas|arroz con leche|mote con)/.test(t) ? t.slice(0, i) : t;
    const extra = base === t ? "" : t.slice(i + 5);
    partes = [{es: base, en: tr(base, faltan)}];
    if(extra) for(const x of extra.split(/\s*,\s*|\s+y\s+/).filter(Boolean)) partes.push({es: x, en: tr(x, faltan)});
  } else {
    const i = t.indexOf(" con ");
    const principal = i > 0 ? t.slice(0, i) : t, resto = i > 0 ? t.slice(i + 5) : "";
    partes = [{es: principal, en: tr(principal, faltan)}];
    const piezas = resto ? resto.split(/\s*,\s*|\s+y\s+/).filter(Boolean) : [];
    const lados = [];
    for(const p of piezas){
      const ult = lados[lados.length - 1];
      if(ult && /^ensalada\b/.test(ult) && CRUDO.test(p)) lados[lados.length - 1] = ult + " y " + p;
      else lados.push(p);
    }
    for(const x of lados) partes.push({es: x, en: /^ensalada de .* y /.test(x) ? tr(x.replace(/ y ([^ ]+)$/, ", $1"), faltan) : tr(x, faltan)});
  }
  partes = partes.filter(p => p.en);
  const encima = partes.filter((p, k) => k > 0 && TOPPING.test(p.es));
  partes = partes.filter(p => !encima.includes(p));
  const tipo = bebida ? "bebida" : unico ? "unico" : partes.length > 1 ? "plato" : "unico";
  let texto = textoPlato(tipo, partes);
  if(encima.length) texto += `, sprinkled with ${encima.map(p => p.en).join(" and ")}`;
  return {tipo, partes: [...partes, ...encima], texto, faltan: [...new Set(faltan)]};
}

/* Para mostrar: el trozo del nombre original (con tildes y mayúsculas) que corresponde al componente. */
export function conTildes(nombre, es){
  const o = String(nombre || "").normalize("NFC"), n = N(o), i = n.indexOf(es);
  return i >= 0 && n.length === o.length ? o.slice(i, i + es.length) : es;
}

/* Disposición en el plato: cada componente con su lugar, para que ninguno quede tapado o mezclado. */
const LUGAR = {2: ["on the left half of the plate", "on the right half of the plate"],
  3: ["at the front of the plate", "at the back left", "at the back right"],
  4: ["at the front left", "at the front right", "at the back left", "at the back right"]};
function textoPlato(tipo, partes){
  const [p, ...xs] = partes.map(x => x.en);
  if(tipo === "bebida") return `${p}${xs.length ? ` made with ${xs.join(" and ")}` : ""}, with a few pieces of ${xs.length ? xs.join(" and ") : "its ingredients"} placed beside the glass so the ingredients are recognizable`;
  if(tipo === "unico") return xs.length
    ? `${p} with ${xs.join(", ")}; every one of these ingredients clearly visible and recognizable on top or in the cut section: ${[p, ...xs].join("; ")}`
    : p;
  const n = Math.min(partes.length, 4), lug = LUGAR[n];
  const orden = partes.slice(0, 4).map((x, k) => `${x.en} ${lug[k]}`).join("; ");
  return `a plate with ${n} separate, clearly distinct portions that do not overlap or mix: ${orden}${partes.length > 4 ? "; plus " + partes.slice(4).map(x => x.en).join(", ") : ""}`;
}
