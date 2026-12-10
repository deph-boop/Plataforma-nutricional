// Prueba de §32 importar receta desde enlace: lectura de schema.org/Recipe (JSON-LD), sin red.
import { recetasEnHtml, normalizaReceta } from "../worker/receta.js";
const html = `<html><head><script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"WebPage","name":"x"},
{"@type":["Recipe"],"name":"Porotos con riendas","recipeYield":"4 porciones","totalTime":"PT1H20M","author":{"@type":"Person","name":"Ana"},
"recipeIngredient":["250 g de porotos","150 g de tallarines","1 zapallo &amp; sal"],
"recipeInstructions":[{"@type":"HowToStep","text":"Remoja los porotos."},{"@type":"HowToSection","name":"Cocción","itemListElement":[{"@type":"HowToStep","text":"Cuece <b>40 minutos</b>."}]}]}]}</script>
<script type="application/ld+json">{malo</script></head></html>`;
const rs = recetasEnHtml(html);
const r = normalizaReceta(rs[0], "https://ejemplo.cl/r");
const sin = recetasEnHtml("<html><body>nada</body></html>").length;
console.log(JSON.stringify({n: rs.length, r, sin}));
