// QA fase 2 (§11): busca falsos negativos de alergias en TODO el catálogo (nombre + nombre original), comparando
// las palabras de la app (ALERGENO_PAL + PUEDE_CONTENER) con una lista de control independiente y más amplia.
// Uso: node qa/fase2/alergenos_auditoria.mjs [html] [salida.json] → qa/fase2/alergenos_auditoria.json
import fs from "node:fs";
const html = fs.readFileSync(process.argv[2] || "app/Mi alimentacion v1.4.html", "utf8");   // otra versión: línea base
const trozo = (a, b) => html.slice(html.indexOf(a), html.indexOf(b, html.indexOf(a)));
const codigo = trozo("const ALERGENO_PAL", "const CARNE_PAL") + trozo("function contienePalabra", "function textoIngredientes");
const sinTildes = t => String(t||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const app = new Function("sinTildes", codigo + "; return {ALERGENO_PAL, ALERGENO_PLATOS: typeof ALERGENO_PLATOS==='undefined' ? {} : ALERGENO_PLATOS, PUEDE_CONTENER: typeof PUEDE_CONTENER==='undefined' ? [] : PUEDE_CONTENER, contienePalabra};")(sinTildes);
// Lista de control: platos y productos que casi siempre llevan el alérgeno aunque el nombre no lo diga
const CONTROL = {
  "leche": ["helado","ice cream","leche condensada","condensed milk","lactosa","lactose","caseina","casein","ghee","bechamel","salsa blanca","flan","chocolate con leche","milk chocolate","pudding","budin","alfajor","panqueque","pancake","waffle","queque","bizcocho","muffin","cheesecake","pizza","lasana","lasagna","gratinado","au gratin","souffle","fondue","nougat","praline","turron"],
  "huevo": ["mayonesa","mayonnaise","merengue","meringue","flan","panqueque","pancake","waffle","queque","bizcocho","muffin","french toast","souffle","quiche","tortilla espanola","fideos al huevo","egg noodle","alioli","aioli","custard","natilla","brioche"],
  "trigo": ["lasana","lasagna","noqui","gnocchi","raviol","ravioli","empanada","pizza","queque","bizcocho","sopaipilla","crutones","croutons","pan rallado","breadcrumb","cerveza","beer","malta","malt","seitan","waffle","pancake","panqueque","muffin","croissant","pretzel","cracker","biscuit","cookie","cake","pie","brownie","donut","doughnut","bagel","tortellini","teriyaki","cereal"],
  "maní": ["mani","cacahuate","peanut","satay","pad thai"],
  "frutos secos": ["frutos secos","pinon","pine nut","pesto","mazapan","marzipan","turron","nougat","praline","nutella","nut butter","granola","muesli","baklava","castana de para","brazil nut"],
  "soya": ["lecitina","lecithin","proteina vegetal texturizada","textured vegetable protein","teriyaki","edamame","natto","shoyu","tamari"],
  "pescado": ["surimi","salsa inglesa","worcestershire","anchoveta","pejerrey","lenguado","sierra","albacora","bonito","caballa","mackerel","herring","arenque","pollock","abadejo","halibut","tilapia","bagre","catfish","carp","carpa","perch","pike","snapper","pargo","mero","grouper","whiting","roe","caviar","huevas","fish sauce","salsa de pescado"],
  "crustáceos": ["marisco","seafood","surimi","krill","cigala","langostino","crawfish","crayfish"],
  "moluscos": ["marisco","seafood","caracol","snail","escargot","jibia","cuttlefish","abalon","abalone","whelk","navaja"],
  "sésamo": ["hummus","humus","gomasio","halva","halvah","sesame"]
};
const cat = JSON.parse(fs.readFileSync("app/datos/catalogo.json", "utf8"));
const out = {};
for(const [al, pal] of Object.entries(CONTROL)){
  const appPal = (app.ALERGENO_PAL[al] || []).concat(app.ALERGENO_PLATOS[al] || []).map(sinTildes);
  const pc = app.PUEDE_CONTENER.filter(([, als]) => als.includes(sinTildes(al)));
  const miss = [];
  for(const c of cat){
    const t = sinTildes(c.n + " " + (c.o || ""));
    if(!app.contienePalabra(t, pal.map(sinTildes))) continue;            // la lista de control lo marca
    if(app.contienePalabra(t, appPal)) continue;                          // la app lo detecta
    if(pc.some(([pp]) => app.contienePalabra(t, pp))) continue;           // la app avisa «puede contener»
    if(/\b(sin|free|libre de)\s+\w*/.test(t) && new RegExp("(sin|free|libre de)\\s+(" + pal.map(sinTildes).join("|") + ")").test(t)) continue;
    miss.push(c.n);
  }
  out[al] = {faltan: miss.length, ejemplos: miss.slice(0, 12)};
}
fs.mkdirSync("qa/fase2", {recursive: true});
fs.writeFileSync(process.argv[3] || "qa/fase2/alergenos_auditoria.json", JSON.stringify({catalogo: cat.length, porAlergeno: out}, null, 1));
console.log(JSON.stringify(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.faltan]))));
for(const [k, v] of Object.entries(out)) if(v.faltan) console.log(k, "→", v.ejemplos.slice(0, 6).join(" | "));
