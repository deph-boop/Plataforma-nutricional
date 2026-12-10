/* Ficha visual de una receta (MASTER_SPEC §53): de los datos reales de la receta (ingredientes con gramos, porciones,
 * pasos) a una descripción fotográfica en inglés para el generador de imágenes, y a la lista de lo que NO debe aparecer.
 *
 * Reglas del propietario (2026-12-10): la foto representa UNA porción cocinada tal como resulta la receta; no se agrega
 * ningún alimento que no esté en la receta (nada de perejil, limón o semillas "de adorno"); lo mezclado, disuelto o
 * absorbido no se fuerza a aparecer (la sal no se ve, el aceite es solo brillo, la avena de las albóndigas va adentro).
 *
 * Los datos físicos de INGREDIENTES son cualitativos y ESTIMADOS (criterio culinario, sin fuente verificada): sirven
 * para describir el aspecto, no para calcular. Los rendimientos de cocción son rangos aproximados, marcados como tales.
 * Todo es local: sin costo y sin llamar a servicios.
 */
import { describePlato, conTildes } from "./platos.js";

const N = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
export const VERSION_FICHA = 1;

/* [patrón sobre el nombre del catálogo, inglés, rol, aspecto servido (estimado)]
   rol: proteina · carbo · legumbre · verdura · fruta · lacteo · grasa · condimento · liquido · aglutinante · aromatico ·
        hierba · semilla · dulce · salsa · pan */
const INGR = [
  [/^sal\b/, "salt", "condimento", ""],
  [/^aceite/, "oil", "grasa", "a light natural sheen"],
  [/^mantequilla de mani/, "peanut butter", "salsa", "creamy light brown"],
  [/^mantequilla/, "butter", "grasa", "a light glossy sheen"],
  [/^especias, (oregano)/, "dried oregano", "condimento", ""],
  [/^especias, comino/, "cumin", "condimento", ""],
  [/^especias, aji en polvo/, "paprika (aji de color)", "condimento", "a warm red tint in the sauce or crust"],
  [/^especias, canela/, "ground cinnamon", "condimento", "a light dusting of cinnamon"],
  [/^especias, curry/, "curry powder", "condimento", "a golden yellow tint"],
  [/^especias, curcuma/, "turmeric", "condimento", "a golden yellow tint"],
  [/^especias, pimienta/, "black pepper", "condimento", ""],
  [/^vinagre/, "vinegar", "condimento", ""],
  [/^leudantes|^polvo de hornear/, "baking powder", "condimento", ""],
  [/^azucar/, "sugar", "condimento", ""],
  [/^maicena/, "cornstarch", "aglutinante", ""],
  [/^harina, maiz/, "corn flour", "aglutinante", ""],
  [/^harina/, "flour", "aglutinante", ""],
  [/^jugo de limon/, "lemon juice", "condimento", ""],
  [/^salsa de soya/, "soy sauce", "condimento", "a light soy glaze"],
  [/^salsa de tomate/, "tomato sauce", "salsa", "smooth red tomato sauce"],
  [/^mostaza/, "mustard", "salsa", "a thin mustard glaze"],
  [/^miel/, "honey", "dulce", "a thin drizzle of honey"],
  [/^cacao/, "cocoa powder", "condimento", "a light cocoa color"],
  [/^cebollas, cebollin/, "scallions", "hierba", "thinly sliced green scallions"],
  [/^cebollas/, "onion", "aromatico", "soft cooked onion"],
  [/^ajo/, "garlic", "aromatico", ""],
  [/^raiz de jengibre/, "ginger", "aromatico", ""],
  [/^puerros/, "leek", "aromatico", "soft cooked leek"],
  [/^pimientos/, "red bell pepper", "verdura", "red bell pepper pieces"],
  [/^hojas de cilantro/, "fresh cilantro", "hierba", "a few fresh cilantro leaves"],
  [/^perejil/, "fresh parsley", "hierba", "a little chopped parsley"],
  [/^albahaca/, "fresh basil", "hierba", "a few fresh basil leaves"],
  [/^huevos?, .*clara/, "egg whites", "proteina", "cooked egg white"],
  [/^huevo/, "egg", "proteina", "egg"],
  [/^leche/, "milk", "liquido", ""],
  [/^kefir/, "kefir", "lacteo", "pourable white kefir"],
  [/^yogur, griego/, "greek yogurt", "lacteo", "thick creamy white greek yogurt"],
  [/^yogur/, "plain yogurt", "lacteo", "creamy white yogurt"],
  [/^queso cottage/, "cottage cheese", "lacteo", "white cottage cheese curds"],
  [/^queso, ricota/, "ricotta", "lacteo", "soft white ricotta"],
  [/^queso, parmesano/, "parmesan", "lacteo", "finely grated parmesan"],
  [/^queso, mozzarella/, "mozzarella", "lacteo", "melted mozzarella"],
  [/^queso, gouda/, "gouda cheese", "lacteo", "pale yellow gouda cheese"],
  [/^queso, fresco/, "Chilean fresh white cheese (queso fresco)", "lacteo", "soft white fresh cheese"],
  [/^bebidas, proteina/, "whey protein powder", "condimento", ""],
  [/^pollo, .*trutro/, "chicken thigh", "proteina", "cooked chicken thigh"],
  [/^pollo, molido/, "ground chicken", "proteina", "cooked ground chicken"],
  [/^pollo/, "chicken breast", "proteina", "cooked chicken breast"],
  [/^pavo/, "ground turkey", "proteina", "cooked ground turkey"],
  [/^vacuno, molido/, "lean ground beef", "proteina", "cooked ground beef"],
  [/^vacuno, osobuco/, "beef shank (osso buco)", "proteina", "braised beef shank"],
  [/^vacuno/, "lean beef", "proteina", "cooked lean beef"],
  [/^charqui/, "beef jerky (charqui)", "proteina", "shredded dried beef"],
  [/^cerdo/, "pork loin", "proteina", "cooked pork loin"],
  [/^cordero/, "lamb", "proteina", "cooked lamb"],
  [/^longaniza/, "smoked sausage (longaniza)", "proteina", "sliced cooked sausage"],
  [/^jamon/, "sliced ham", "proteina", "thin slices of ham"],
  [/^pescado, salmon/, "salmon", "proteina", "cooked salmon fillet"],
  [/^pescado, atun/, "canned tuna", "proteina", "flaked tuna"],
  [/^merluza/, "hake", "proteina", "cooked white hake fillet"],
  [/^reineta/, "reineta (pomfret) fish", "proteina", "cooked white fish fillet"],
  [/^congrio/, "conger eel", "proteina", "cooked conger eel fillet"],
  [/^jurel/, "jack mackerel", "proteina", "cooked jack mackerel"],
  [/^crustaceos, camaron/, "shrimp", "proteina", "pink cooked shrimp"],
  [/^tofu/, "firm tofu", "proteina", "golden tofu cubes"],
  [/^arroz, integral/, "brown rice", "carbo", "cooked brown rice"],
  [/^arroz/, "white rice", "carbo", "cooked white rice"],
  [/^quinoa/, "quinoa", "carbo", "cooked quinoa"],
  [/^cuscus/, "couscous", "carbo", "fluffy cooked couscous"],
  [/^bulgur/, "bulgur", "carbo", "cooked bulgur"],
  [/^semola/, "semolina", "carbo", "soft semolina"],
  [/^mote/, "mote (boiled whole wheat)", "carbo", "plump boiled wheat grains"],
  [/^pasta, integral/, "whole wheat pasta", "carbo", "cooked whole wheat pasta"],
  [/^pasta/, "pasta", "carbo", "cooked pasta"],
  [/^avena/, "rolled oats", "carbo", "oats"],
  [/^pan, pita/, "whole wheat pita bread", "pan", "pita bread"],
  [/^pan, 100% integral/, "whole wheat bread", "pan", "whole wheat bread slices"],
  [/^pan/, "bread", "pan", "bread"],
  [/^tortilla, harina/, "flour tortilla", "pan", "soft flour tortilla"],
  [/^papas/, "potatoes", "carbo", "cooked potatoes"],
  [/^camote/, "sweet potato", "carbo", "orange cooked sweet potato"],
  [/^maiz/, "sweet corn", "verdura", "yellow sweet corn kernels"],
  [/^lentejas/, "lentils", "legumbre", "cooked brown lentils"],
  [/^porotos, negro/, "black beans", "legumbre", "cooked black beans"],
  [/^porotos, verde/, "green beans", "verdura", "green beans"],
  [/^porotos granados/, "fresh cranberry beans", "legumbre", "cooked fresh cranberry beans"],
  [/^porotos/, "white beans", "legumbre", "cooked white beans"],
  [/^garbanzos/, "chickpeas", "legumbre", "cooked chickpeas"],
  [/^arvejas/, "green peas", "verdura", "green peas"],
  [/^tomates/, "tomato", "verdura", "ripe red tomato"],
  [/^zanahorias/, "carrot", "verdura", "orange carrot"],
  [/^zapallo, de verano/, "zucchini", "verdura", "zucchini"],
  [/^zapallo/, "pumpkin (Chilean zapallo)", "verdura", "orange pumpkin"],
  [/^espinaca/, "spinach", "verdura", "spinach"],
  [/^acelga/, "Swiss chard", "verdura", "Swiss chard"],
  [/^brocoli/, "broccoli", "verdura", "broccoli florets"],
  [/^coliflor/, "cauliflower", "verdura", "cauliflower florets"],
  [/^repollo/, "cabbage", "verdura", "finely shredded cabbage"],
  [/^lechuga/, "lettuce", "verdura", "fresh lettuce leaves"],
  [/^rucula/, "arugula", "verdura", "fresh arugula"],
  [/^pepino,.*acido|^pepinillos/, "pickles", "verdura", "sliced pickles"],
  [/^pepino/, "cucumber", "verdura", "fresh cucumber"],
  [/^apio/, "celery", "verdura", "celery"],
  [/^champinones/, "white mushrooms", "verdura", "sliced mushrooms"],
  [/^esparragos/, "asparagus", "verdura", "green asparagus spears"],
  [/^berenjena/, "eggplant", "verdura", "eggplant"],
  [/^betarraga/, "beetroot", "verdura", "deep red beetroot"],
  [/^alcachofas/, "artichoke", "verdura", "artichoke"],
  [/^aceitunas/, "black olives", "verdura", "black olives"],
  [/^paltas/, "avocado", "verdura", "green avocado"],
  [/^platanos/, "banana", "fruta", "banana slices"],
  [/^manzanas/, "apple", "fruta", "apple"],
  [/^peras/, "pear", "fruta", "pear"],
  [/^naranjas/, "orange", "fruta", "orange segments"],
  [/^mandarinas/, "mandarin", "fruta", "mandarin segments"],
  [/^kiwi/, "kiwi", "fruta", "green kiwi slices"],
  [/^frutillas/, "strawberries", "fruta", "red strawberries"],
  [/^frambuesas/, "raspberries", "fruta", "raspberries"],
  [/^arandanos/, "blueberries", "fruta", "blueberries"],
  [/^mangos/, "mango", "fruta", "mango cubes"],
  [/^pina/, "pineapple", "fruta", "pineapple pieces"],
  [/^duraznos, deshidratado|^huesillos/, "dried peaches (huesillos)", "fruta", "whole dried peaches"],
  [/^duraznos/, "peach", "fruta", "peach slices"],
  [/^damascos/, "apricot", "fruta", "apricot"],
  [/^ciruelas/, "plum", "fruta", "plum"],
  [/^uvas/, "green grapes", "fruta", "green grapes"],
  [/^sandia/, "watermelon", "fruta", "watermelon"],
  [/^pasas/, "raisins", "fruta", "raisins"],
  [/^frutos secos, nueces/, "walnuts", "semilla", "walnut pieces"],
  [/^frutos secos, almendras/, "almonds", "semilla", "almonds"],
  [/^frutos secos, pistachos/, "pistachios", "semilla", "pistachios"],
  [/^semillas de chia/, "chia seeds", "semilla", "chia seeds"],
  [/^linaza/, "ground flaxseed", "condimento", ""],
  [/^semillas, pasta de sesamo/, "tahini", "salsa", "tahini"],
  [/^semillas, semillas de sesamo/, "sesame seeds", "semilla", "sesame seeds"],
  [/^semillas, pepa de maravilla/, "sunflower seeds", "semilla", "sunflower seeds"],
];
export function ingrediente(nombreCatalogo){
  const t = N(nombreCatalogo);
  for(const [re, en, rol, aspecto] of INGR) if(re.test(t)) return {en, rol, aspecto, conocido: true};
  return {en: t.split(",")[0], rol: "verdura", aspecto: "", conocido: false};
}

/* Rendimiento de cocción (peso cocido / peso crudo): RANGOS ESTIMADOS, pendientes de verificar con una tabla
   oficial de rendimientos (p. ej. USDA). Solo para dar una idea de porción al describir. */
const RENDIMIENTO = {carbo_seco: [2.3, 3.0], pasta_seca: [2.0, 2.5], legumbre_seca: [2.0, 2.6], carne: [0.65, 0.8], verdura_cocida: [0.8, 0.95]};
function rendimiento(nombre, rol, crudoSeco){
  const t = N(nombre);
  if(/^(arroz|quinoa, (?!cocido)|cuscus|bulgur, (?!cocido)|mote|semola)/.test(t) && !/cocido/.test(t)) return RENDIMIENTO.carbo_seco;
  if(/^pasta/.test(t)) return RENDIMIENTO.pasta_seca;
  if(/^(lentejas|porotos, (negro|cannellini)|garbanzos, granos secos, crudo)/.test(t)) return RENDIMIENTO.legumbre_seca;
  if(rol === "proteina" && /crudo|fresc|merluza|reineta|congrio/.test(t) && !/huevo|atun|jamon|tofu/.test(t)) return RENDIMIENTO.carne;
  return null;
}

/* Métodos de cocción leídos de los pasos. */
const METODOS = [
  [/\bhorn(o|ea|eas|ear|eado)/, "oven-baked", "baked in the oven: even golden color, no grill marks"],
  [/plancha|parrilla|grill/, "grilled", "grilled with light grill marks"],
  [/\bdor(a|ar|as|alas|alos|en)\b|sellar|sella/, "pan-browned", "lightly golden browned in a pan, no grill marks"],
  [/\bfrie|freir|fritura/, "fried", "fried"],
  [/vapor/, "steamed", "steamed: bright color, no browning"],
  [/saltea|saltear|wok/, "sautéed", "sautéed"],
  [/hierve|hervir|cuece|cocer|cocina .*agua|sancoch/, "boiled", "boiled: no browning"],
  [/guisa|estof|cocina tapado|a fuego bajo/, "stewed", "gently stewed in its sauce"],
  [/licua|procesa|mixer|batidora/, "blended", "blended smooth"],
  [/tritura|muele|aplasta|pure/, "mashed", "mashed"],
];

/* Estructura de la preparación (lista del documento del propietario). */
const ESTRUCTURAS = [
  [/^(batido|licuado|smoothie|jugo|leche|kefir)\b/, "batido"],
  [/^(te|infusion|cafe)\b/, "bebida"],
  [/^crema\b/, "crema"],
  [/^(sopa|caldo|caldillo|consome|cazuela|ajiaco|chupe|carbonada|pantrucas|minestrone)\b/, "sopa"],
  [/^(guiso|estofado|charquican|tomatican|locro|porotos|lentejas|garbanzos guisados|arvejado)\b/, "guiso"],
  [/^pure\b/, "pure"],
  [/^(ensalada|tabule|salpicon|macedonia)\b/, "ensalada"],
  [/^(lasana|pastel|budin)\b|\ben capas\b/, "capas"],
  [/^(hamburguesa)/, "hamburguesa"],
  [/^(pizza|pizzetas)/, "pizza"],
  [/^empanada/, "empanada"],
  [/^(sandwich|barros|wrap|tostadas?|pan |ave palta)|\ben (marraqueta|pan)\b|^(tacos|burritos?|quesadillas?|fajitas|enchiladas)\b/, "sandwich"],
  [/\brellen[oa]s?\b/, "rellena"],
  [/^(queque|muffins?|galletas|barritas|panqueques?|crepes|tortitas de avena|bolitas|sopaipillas)/, "reposteria"],
  [/^(flan|mousse|compota|arroz con leche|paletas|postre|semola con leche|mazamorra|mote con huesillo)/, "postre"],
  [/^(hummus|dip|guacamole|pebre)/, "untable"],
  [/^(bowl|avena|yogur|cottage|ricota|granola|chia)\b/, "bowl"],
  [/^(tortilla|omelette|frittata|revuelto|huevos? revueltos?|huevos? pericos|huevos? rancheros)\b/, "huevo"],
  [/^(salteado|wok|stir|arroz chaufa|chaufa)\b/, "mezclada"],
];
const DESCRIBE_ESTRUCTURA = {
  plato: "a plated main dish with its components as separate portions",
  sopa: "a soup with solid pieces in a reasonable amount of broth", crema: "a smooth homogeneous cream soup",
  guiso: "a home-style stew where the ingredients are cooked together", pure: "a smooth mash",
  ensalada: "a fresh salad", capas: "a baked dish with coherent visible layers", hamburguesa: "a burger that keeps its vertical structure",
  pizza: "a pizza", empanada: "baked empanadas", sandwich: "a sandwich or wrap with its filling visible at the cut edge",
  rellena: "a stuffed preparation with the filling visible", reposteria: "a baked good", postre: "a dessert",
  untable: "a spread or dip", bowl: "a bowl", huevo: "an egg preparation with its ingredients folded in",
  mezclada: "a mixed stir-fry where ingredients are tossed together", batido: "a blended drink", bebida: "a drink",
  bocadillo: "a small snack", unico: "a single preparation",
};
const VAJILLA = {
  plato: "a flat round matte ceramic dinner plate about 26 cm wide", sopa: "a deep matte ceramic soup bowl",
  crema: "a matte ceramic soup bowl", guiso: "a shallow deep plate", pure: "a matte ceramic plate",
  ensalada: "a wide shallow ceramic bowl", capas: "a small rectangular ceramic baking dish with one portion cut",
  hamburguesa: "a flat matte ceramic plate", pizza: "a wooden board", empanada: "a flat matte ceramic plate",
  sandwich: "a flat matte ceramic plate", rellena: "a flat matte ceramic plate", reposteria: "a small ceramic plate",
  postre: "a small glass cup or small dessert bowl", untable: "a small ceramic bowl", bowl: "a ceramic bowl",
  huevo: "a flat matte ceramic plate", mezclada: "a shallow ceramic bowl", batido: "a clear drinking glass",
  bebida: "a ceramic cup", bocadillo: "a small ceramic plate", unico: "a matte ceramic plate",
};
const CAMARA = {
  batido: "eye-level side view, slightly above the rim", bebida: "low side angle", hamburguesa: "low side angle showing the layers",
  capas: "side angle around 30 degrees showing the cut layers", sandwich: "45-degree angle showing the cut edge",
  ensalada: "overhead or 60-degree angle", bowl: "overhead or 60-degree angle", sopa: "50 to 60-degree angle", crema: "60-degree angle",
};
const TRADICIONAL = /cazuela|pastel de choclo|porotos granados|charquican|humitas|porotos con riendas|ajiaco|carbonada|chupe/;
/* Estilo de las 7 referencias del propietario (docs/referencias_fotos/): fondos oscuros y "moody", luz lateral de ventana,
   poca profundidad de campo, cerámica artesanal mate. */
const FONDOS = ["a dark charcoal slate stone surface", "a dark textured concrete surface in deep grey", "a deep dark green textured plaster surface", "a dark rustic walnut wooden table"];
const PLATOS_COLOR = ["matte charcoal black stoneware", "speckled cream stoneware with a raw brown rim", "matte dark green stoneware", "rustic brown glazed stoneware"];
const LUZ = "soft directional natural window light from one side, low-key moody editorial lighting with deep soft shadows and gentle highlights on moist surfaces";
/* Accesorios de fondo, desenfocados: solo objetos neutros o ingredientes que SÍ están en la receta. */
const CON_INGREDIENTES = ["batido", "postre", "reposteria", "untable", "bebida"];
const CALIENTE = ["sopa", "crema", "guiso"];
/* Lo que el generador suele inventar "de adorno" (regla 10 del documento). */
const ADORNOS = {"fresh parsley": /perejil/, "fresh cilantro": /cilantro/, rosemary: /romero/, "fresh basil": /albahaca/,
  "sesame or other seeds": /semilla|sesamo|chia|linaza/, nuts: /frutos secos|nueces|almendras|mani|pistacho/, "lemon wedges": /limon/,
  "cherry tomatoes": /tomate/, cheese: /queso/, bread: /\bpan\b|tortilla, harina/, "extra sauce": /salsa/, "chili flakes": /aji|pimiento/,
  "microgreens or sprouts": /^$/, "lime": /^$/};
/* Preparaciones con masa o mezcla: el pan rallado, la avena, el huevo o la harina van adentro. */
const MASA = /albondiga|hamburguesa|tortita|tortillita|budin|bolita|barrita|muffin|queque|galleta|panqueque|croqueta|empanada|pastel|pizza|sopaipilla/;
const hash = s => { let h = 7; for(const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };

/* r = {id, nombre, momento, porciones, pasos: [..], ing: [{n: nombre del catálogo, g: gramos de toda la receta}]} */
export function fichaVisual(r, opciones = {}){
  const plato = describePlato(r.nombre, r.momento);
  const nom = N(r.nombre), pasos = N((r.pasos || []).join(" "));
  const porciones = Math.max(1, Number(r.porciones) || 1);
  let estructura = (ESTRUCTURAS.find(([re]) => re.test(nom)) || [])[1] || (plato.tipo === "plato" ? "plato" : plato.tipo === "bebida" ? "batido" : "unico");
  if(estructura === "unico" && r.momento === "colacion" && plato.partes.length >= 2) estructura = "bocadillo";
  const titulo = plato.partes.map(p => N(p.es)).join(" | ");
  const incertidumbres = [];
  const ings = (r.ing || []).map(x => {
    const info = ingrediente(x.n);
    if(!info.conocido) incertidumbres.push(`ingrediente sin ficha: ${x.n}`);
    const gPorcion = Math.round((Number(x.g) || 0) / porciones);
    const enTitulo = palabrasClave(x.n).some(w => titulo.includes(w));
    let visibilidad;
    if(info.rol === "condimento") visibilidad = info.aspecto ? "color" : "no_visible";
    else if(info.rol === "grasa") visibilidad = "brillo";
    else if(info.rol === "liquido") visibilidad = ["batido", "bebida", "sopa", "crema"].includes(estructura) ? "base_liquida" : "absorbido";
    else if(info.rol === "aglutinante") visibilidad = "interno";
    else if(/^(avena|pan\b|huevo|harina|maicena)/.test(N(x.n)) && MASA.test(nom)) visibilidad = "interno";
    else if(enTitulo) visibilidad = "visible";
    else if(info.rol === "aromatico") visibilidad = "mezclado";
    else if(["batido", "crema", "pure", "untable"].includes(estructura)) visibilidad = "triturado";
    else if(["guiso", "sopa", "mezclada", "huevo", "capas", "rellena"].includes(estructura)) visibilidad = "mezclado";
    else visibilidad = "secundario";
    const rend = rendimiento(x.n, info.rol);
    return {nombre: x.n, en: info.en, rol: info.rol, g_porcion: gPorcion, visibilidad, aspecto: info.aspecto,
      cocido_g_estimado: rend ? [Math.round(gPorcion * rend[0]), Math.round(gPorcion * rend[1])] : null};
  }).filter(x => x.g_porcion > 0 || x.visibilidad !== "no_visible");

  const metodos = METODOS.filter(([re]) => re.test(pasos)).map(([, en, desc]) => ({en, desc}));
  const visibles = ings.filter(x => ["visible", "secundario", "color", "base_liquida"].includes(x.visibilidad));
  const ocultos = ings.filter(x => ["no_visible", "interno", "absorbido", "triturado"].includes(x.visibilidad));
  const mezclados = ings.filter(x => x.visibilidad === "mezclado");
  const brillo = ings.some(x => x.visibilidad === "brillo");
  const enReceta = N((r.ing || []).map(x => x.n).join(" | ") + " | " + r.nombre);
  const prohibidos = Object.entries(ADORNOS).filter(([, re]) => !re.test(enReceta)).map(([en]) => en);
  const gTotal = ings.filter(x => x.visibilidad !== "no_visible").reduce((s, x) => s + (x.cocido_g_estimado ? (x.cocido_g_estimado[0] + x.cocido_g_estimado[1]) / 2 : x.g_porcion), 0);
  const tradicional = TRADICIONAL.test(nom);
  const h = hash(r.id);
  const vajilla = tradicional ? "a traditional Chilean brown clay (greda) bowl or dish" : (v => /glass|wooden/.test(v) ? v : `${v}, ${PLATOS_COLOR[h % PLATOS_COLOR.length]}`)(VAJILLA[estructura] || VAJILLA.unico);
  const camara = CAMARA[estructura] || "45 to 60-degree angle";
  const fondo = FONDOS[(h >> 3) % FONDOS.length];
  const frutas = CON_INGREDIENTES.includes(estructura) || r.momento === "desayuno"
    ? [...new Set(ings.filter(x => x.rol === "fruta" && x.visibilidad !== "no_visible").sort((a, b) => b.g_porcion - a.g_porcion).map(x => x.en))].slice(0, 2) : [];
  const accesorios = ["a folded linen napkin", ["batido", "bebida"].includes(estructura) ? null : ["sopa", "crema", "postre", "untable"].includes(estructura) ? "a spoon" : "a fork"].filter(Boolean)
    .concat(frutas.map(en => `a few whole or halved raw ${en} (an ingredient of this recipe)`));
  if(plato.faltan.length) incertidumbres.push("palabras del nombre sin traducir: " + plato.faltan.join(", "));
  if(!metodos.length && !["ensalada", "batido", "bowl", "bocadillo"].includes(estructura)) incertidumbres.push("método de cocción no reconocido en los pasos");
  const confianza = Math.max(0.3, Math.round((1 - 0.12 * incertidumbres.length - (estructura === "unico" ? 0.1 : 0)) * 100) / 100);

  const ficha = {
    recipe_id: r.id, recipe_name: r.nombre, recipe_version: hash(JSON.stringify([r.nombre, r.porciones, r.ing, r.pasos])).toString(36),
    ficha_version: VERSION_FICHA, cuisine_origin: "Chile (cocina casera)", serving_count: porciones, target_servings: 1,
    serving_weight_g_estimado: Math.round(gTotal), recipe_structure: estructura,
    main_components: plato.partes.map(p => ({es: conTildes(r.nombre, p.es), en: p.en})),
    visible_ingredients: visibles.map(x => ({en: x.en, g: x.g_porcion, cocido_g_estimado: x.cocido_g_estimado, aspecto: x.aspecto, rol: x.rol, visibilidad: x.visibilidad})),
    partially_visible_ingredients: mezclados.map(x => ({en: x.en, g: x.g_porcion})),
    hidden_ingredients: ocultos.map(x => ({en: x.en, como: x.visibilidad})).concat(brillo ? [{en: "oil/butter", como: "brillo"}] : []),
    cooking_methods: metodos.map(m => m.en), vessel_type: vajilla, camera_angle: camara,
    lighting_description: LUZ, props: accesorios, steam: CALIENTE.includes(estructura) || tradicional && estructura !== "capas",
    background_description: fondo, visual_style: "moody dark editorial food photography, photorealistic",
    prohibited_ingredients: prohibidos, uncertainties: incertidumbres, research_sources: [],
    confidence_score: confianza, notas_usuario: opciones.nota || "", correcciones: opciones.correcciones || "",
  };
  /* Si el propietario dejó su prompt para la receta (data/fotos/recetas_prompts.csv), se usa tal cual; solo se le suman
     las correcciones del revisor y la nota del propietario. Si no, se arma el prompt automático en inglés. */
  ficha.prompt_origen = r.prompt ? "propietario" : "automatico";
  ficha.positive_prompt = r.prompt
    ? [r.prompt, ficha.correcciones ? `Correcciones del intento anterior (revisor automático, en inglés): ${ficha.correcciones}` : "",
       ficha.notas_usuario ? `Nota del propietario: ${ficha.notas_usuario}` : ""].filter(Boolean).join(" ")
    : promptPositivo(ficha, plato, metodos, brillo);
  ficha.negative_prompt = NEGATIVO;
  return ficha;
}
function palabrasClave(nombreCatalogo){
  const t = N(nombreCatalogo).split(",")[0].trim();
  const base = t.replace(/s$/, "");
  const extra = {"hojas de cilantro": ["cilantro"], "crustaceos": ["camaron"], "maiz": ["choclo", "maiz"], "paltas": ["palta"],
    "zapallo": N(nombreCatalogo).includes("verano") ? ["zapallo italiano"] : ["zapallo"], "quinoa": ["quinoa"], "pescado": [N(nombreCatalogo).split(",")[1] || "pescado"],
    "frutos secos": [(N(nombreCatalogo).split(",")[1] || "").trim()], "especias": [(N(nombreCatalogo).split(",")[1] || "").trim()],
    "semillas de chia": ["chia"], "vacuno": ["carne", "vacuno", "posta", "osobuco"], "crustaceo": ["camaron"], "huevos": N(nombreCatalogo).includes("clara") ? ["clara"] : ["huevo"]}[t];
  return (extra || [t, base]).map(w => w.trim()).filter(w => w.length > 2);
}
export const NEGATIVO = "illustration, cartoon, 3D render, CGI, plastic-looking food, painting, deformed food, impossible proportions, " +
  "duplicated ingredients, oversized portion, garnish not in the recipe, oversaturated colors, artificial gloss, floating food, " +
  "burnt food, excessive steam, cluttered background, hands, people, commercial packaging, text, letters, logo, watermark, collage, multiple photos";
function lista(xs){ return xs.length < 2 ? xs.join("") : xs.slice(0, -1).join(", ") + " and " + xs[xs.length - 1]; }
function promptPositivo(f, plato, metodos, brillo){
  const comp = f.recipe_structure === "plato" || f.recipe_structure === "bocadillo"
    ? plato.texto
    : `${DESCRIBE_ESTRUCTURA[f.recipe_structure] || DESCRIBE_ESTRUCTURA.unico}: ${plato.texto}`;
  const vis = f.visible_ingredients.filter(x => x.visibilidad !== "color").map(x => `${x.aspecto || x.en} (about ${x.cocido_g_estimado ? x.cocido_g_estimado[0] + "-" + x.cocido_g_estimado[1] : x.g} g)`);
  const color = f.visible_ingredients.filter(x => x.visibilidad === "color").map(x => x.aspecto);
  const mezcla = f.partially_visible_ingredients.map(x => x.en);
  const oculto = f.hidden_ingredients.filter(x => x.como === "interno").map(x => x.en);
  const partes = [
    `Professional editorial food photograph of one single serving of "${f.recipe_name}", Chilean home cooking, shown exactly as it looks once cooked and served.`,
    `The dish: ${comp}.`,
    vis.length ? `Visible food, realistic single-portion amounts: ${lista(vis)}.` : "",
    color.length ? `${lista(color)}.` : "",
    mezcla.length ? `${lista(mezcla)} ${mezcla.length > 1 ? "are" : "is"} cooked into the dish, at most small soft pieces, not separate piles.` : "",
    oculto.length ? `${lista(oculto)} ${oculto.length > 1 ? "are" : "is"} inside the preparation and not shown separately.` : "",
    brillo ? "Oil only shows as a light natural sheen." : "",
    metodos.length ? `Cooking methods used in the recipe: ${metodos.map(m => m.en).join(", ")}${metodos.some(m => m.en === "grilled") ? "" : ", so no grill marks"}.` : "",
    `About ${f.serving_weight_g_estimado} g of food in total, a modest realistic portion that fits the vessel, not heaped.`,
    `Served in ${f.vessel_type}, on ${f.background_description}.`,
    `Softly out-of-focus in the background: ${lista(f.props)}; nothing else.`,
    f.steam ? "A gentle wisp of steam rises from the hot food." : "",
    `Camera: ${f.camera_angle}, close framing so the dish fills about two thirds of the frame, 50-85 mm lens look, shallow depth of field (around f/2.8) with sharp focus on the food and a softly blurred background; ${f.lighting_description}.`,
    "Natural true-to-life colors, detailed real textures, small organic imperfections; genuinely cooked food, not styled plastic.",
    f.prohibited_ingredients.length ? `Do not add anything that is not in the recipe: no ${lista(f.prohibited_ingredients)}.` : "",
    f.correcciones ? `Corrections from the previous attempt: ${f.correcciones}` : "",
    f.notas_usuario ? `Owner's note: ${f.notas_usuario}` : "",
    "No text, no letters, no logo, no watermark, no hands, no people, a single photo (not a collage).",
  ];
  return partes.filter(Boolean).map(x => x[0].toUpperCase() + x.slice(1)).join(" ").replace(/\s+/g, " ").trim();
}

/* Control de calidad (§14 del documento): pregunta al modelo de visión y puntaje sobre 100. */
export function preguntaCalidad(f){
  const esperados = f.main_components.map(c => c.en);
  return `You are a strict quality inspector for food photos of a recipe app. Recipe: "${f.recipe_name}" (one serving). ` +
    `It must show: ${esperados.map((c, i) => `${i + 1}) ${c}`).join("; ")}. Structure: ${DESCRIBE_ESTRUCTURA[f.recipe_structure] || "a dish"}. ` +
    `Cooking: ${f.cooking_methods.join(", ") || "as appropriate"}. Foods that are NOT in the recipe: ${f.prohibited_ingredients.join(", ") || "none listed"}. ` +
    `Look at the image and answer ONLY with JSON: {"expected": [true/false for each required item, in order], ` +
    `"extra_foods": [foods visible in the photo that are not in the recipe], "main_ingredient_correct": true/false, ` +
    `"scores": {"ingredient_fidelity": 0-25, "proportions": 0-20, "photorealism": 0-15, "cooking_fidelity": 0-10, ` +
    `"textures_colors": 0-10, "composition": 0-10, "visual_identity": 0-5, "technical_quality": 0-5}, ` +
    `"critical_errors": [short strings], "corrections": "short instructions to fix the next attempt"}. ` +
    `Blurred background props (napkin, cutlery, raw ingredients that are in the recipe) are allowed and are not extra foods. ` +
    `Target style for visual_identity: moody dark editorial food photo, side window light, shallow depth of field. ` +
    `You cannot measure grams from a photo: judge proportions only as plausible or not.`;
}
const MAXIMOS = {ingredient_fidelity: 25, proportions: 20, photorealism: 15, cooking_fidelity: 10, textures_colors: 10, composition: 10, visual_identity: 5, technical_quality: 5};
export function leeCalidad(f, salida, umbral = 90){
  let j = salida && typeof salida.response === "object" ? salida.response : null;
  if(!j){ const m = String(salida && salida.response || "").match(/\{[\s\S]*\}/); try { j = m ? JSON.parse(m[0]) : null; } catch(e){ j = null; } }
  if(!j) return {aprobada: false, puntaje: 0, criticos: ["el revisor no respondió claro"], faltan: [], extras: [], correcciones: "", detalle: {}};
  const sc = j.scores || {}, detalle = {};
  let puntaje = 0;
  for(const [k, max] of Object.entries(MAXIMOS)){ const v = Math.max(0, Math.min(max, Number(sc[k]) || 0)); detalle[k] = v; puntaje += v; }
  const vistos = Array.isArray(j.expected) ? j.expected.map(x => x === true || x === "true") : [];
  const faltan = f.main_components.filter((c, i) => !vistos[i]).map(c => c.es);
  const enReceta = N(f.recipe_name + " " + f.visible_ingredients.map(x => x.en).join(" ") + " " + f.partially_visible_ingredients.map(x => x.en).join(" "));
  const extras = (Array.isArray(j.extra_foods) ? j.extra_foods : []).map(String).filter(x => x && !enReceta.includes(N(x).replace(/s$/, "")));
  const criticos = (Array.isArray(j.critical_errors) ? j.critical_errors : []).map(String).filter(Boolean);
  if(j.main_ingredient_correct === false || j.main_ingredient_correct === "false") criticos.push("ingrediente principal incorrecto");
  if(faltan.length && faltan[0] === f.main_components[0].es) criticos.push("no se ve el componente principal");
  if(extras.length) criticos.push("alimentos que no están en la receta: " + extras.join(", "));
  const aprobada = puntaje >= umbral && !criticos.length && !faltan.length;
  const correcciones = [faltan.length ? `Make clearly visible: ${f.main_components.filter((c, i) => !vistos[i]).map(c => c.en).join(", ")}.` : "",
    extras.length ? `Remove: ${extras.join(", ")}.` : "", String(j.corrections || "").slice(0, 300)].filter(Boolean).join(" ");
  return {aprobada, puntaje, criticos, faltan, extras, correcciones, detalle};
}
