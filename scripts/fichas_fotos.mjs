// Arma la ficha visual de TODAS las recetas (worker/ficha.js), muestra conteos y elige las 20 del piloto.
// Uso: node scripts/fichas_fotos.mjs [texto a buscar para ver una ficha completa]
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fichaVisual } from "../worker/ficha.js";
const raiz = new URL("../app/datos/", import.meta.url);
const lista = JSON.parse(readFileSync(new URL("recetas_fotos.json", raiz))).recetas;
const det = {};
for (const f of readdirSync(new URL("recetas_detalle/", raiz))) Object.assign(det, JSON.parse(readFileSync(new URL("recetas_detalle/" + f, raiz))));
const fichas = lista.map(r => fichaVisual({ ...r, ...det[r.id] }));
const cuenta = (xs) => xs.reduce((o, x) => (o[x] = (o[x] || 0) + 1, o), {});
console.log("recetas:", fichas.length);
console.log("estructuras:", JSON.stringify(cuenta(fichas.map(f => f.recipe_structure))));
const inc = fichas.flatMap(f => f.uncertainties);
console.log("con incertidumbres:", fichas.filter(f => f.uncertainties.length).length, JSON.stringify(cuenta(inc.map(x => x.replace(/:.*/, "")))));
console.log("confianza promedio:", (fichas.reduce((s, f) => s + f.confidence_score, 0) / fichas.length).toFixed(2));
console.log("largo del prompt (caracteres): máx", Math.max(...fichas.map(f => f.positive_prompt.length)), "promedio", Math.round(fichas.reduce((s, f) => s + f.positive_prompt.length, 0) / fichas.length));
// Piloto (§53, etapa 7): 20 recetas de estructuras distintas; primero las que pidió el propietario como ejemplo.
const fijas = [/albondigas.*pure/i, /cazuela/i, /pastel de choclo/i, /porotos granados/i, /salm[oó]n al horno con camote/i];
const elegidas = [];
for (const re of fijas) { const f = fichas.find(f => re.test(f.recipe_name.normalize("NFD").replace(/[̀-ͯ]/g, "")) && !elegidas.includes(f)); if (f) elegidas.push(f); }
const porTipo = {};
for (const f of fichas) (porTipo[f.recipe_structure] ||= []).push(f);
const tipos = Object.keys(porTipo).sort((a, b) => porTipo[b].length - porTipo[a].length);
for (let vuelta = 0; elegidas.length < 20 && vuelta < 5; vuelta++)
  for (const t of tipos) { const f = porTipo[t].filter(x => !elegidas.includes(x) && x.confidence_score >= 0.7)[vuelta * 3 % Math.max(1, porTipo[t].length)]; if (f && elegidas.length < 20) elegidas.push(f); }
// prueba pedida por el propietario (2026-12-10): estas 3 primero, con su prompt y una de sus fotos como referencia de estilo
const PRUEBA = ["rec:cazuela", "fit:pollo-quinoa-brocoli", "fit:panqueques-avena"];
const ids = [...PRUEBA, ...elegidas.map(f => f.recipe_id).filter(id => !PRUEBA.includes(id))];
writeFileSync(new URL("fotos_piloto.json", raiz), JSON.stringify({ creado: "2026-12-10", prueba: PRUEBA, recetas: ids }, null, 1));
console.log("piloto:", elegidas.length); for (const f of elegidas) console.log("  ·", f.recipe_structure.padEnd(11), f.recipe_name);
if (process.argv[2]) { const f = fichas.find(f => f.recipe_name.toLowerCase().includes(process.argv[2].toLowerCase())); console.log(JSON.stringify(f, null, 1)); }
