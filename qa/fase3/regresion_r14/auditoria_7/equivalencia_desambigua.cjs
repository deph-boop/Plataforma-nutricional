// Equivalencia: desambigua nueva (pista + memoria) vs la regla original, sobre todos los textos de los datos + casos armados.
const fs = require("fs"); const H = fs.readFileSync(process.argv[2], "utf8");
const ini = H.indexOf("const PLANTA_AMB"), fin = H.indexOf("function textoIngredientes(");
const bloque = H.slice(ini, fin);
const sinTildes = t => String(t||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff]/g,"");
const f = new Function("sinTildes", bloque + "; return {desambigua, desambigua0, AMBIGUO_RE};")(sinTildes);
const original = t => f.AMBIGUO_RE.reduce((x, [re, r])=>x.replace(re, r), String(t||""));
const textos = new Set();
const junta = v => { if(typeof v === "string") textos.add(v); else if(Array.isArray(v)) v.forEach(junta); else if(v && typeof v === "object") Object.values(v).forEach(junta); };
junta(JSON.parse(fs.readFileSync("app/datos/catalogo.json", "utf8")));
const inc = fs.readFileSync("app/datos/incrustados.js", "utf8"); for(const m of inc.matchAll(/"((?:[^"\\]|\\.){2,400})"/g)) textos.add(m[1]);
const armados = ["leche de coco","Leche de Coco","leche vegetal de almendras","mantequilla de mani","mantequilla de cacao","nuez moscada","nuez","pan-fried","pan fried","pan","panqueque","pancake","pan-broiled steak","queso de cabeza","leche de tigre","almond milk","peanut butter","cocoa butter","cream-style corn","cream style","estilo crema","choclo cremoso","yogur de soya","bebida de avena","crema de zapallo","crema","queso","milk","butter","cheese","leche | de coco","leche  de   coco","leche\tde coco","lechedecoco","cremoso","estilos","pana","japan fried","s pan-fried",""," ",null,undefined,0,"maní","leche entera | Pan amasado | nuez moscada | almond milk | queso de cabeza"];
let n = 0, dif = 0, sinPista = 0; const ej = [];
const prueba = t => { const a = original(t), b = f.desambigua(t), c = f.desambigua(t); n++; if(a !== b || a !== c){ dif++; if(ej.length < 5) ej.push([t, a, b]); } };
for(const t of textos){ prueba(t); prueba(sinTildes(t)); }
for(const t of armados){ prueba(t); prueba(sinTildes(t)); }
// combinaciones: unir textos de a pares con " | " (como textoIngredientes) sobre una muestra
const arr = [...textos].slice(0, 3000).map(sinTildes); for(let i=0;i+1<arr.length;i+=2) prueba(arr[i] + " | " + arr[i+1]);
for(const t of textos){ if(!/\b(?:leche|bebida|yogur|yoghurt|mantequilla|manteca|crema|queso|manjar|milk|butter|cream|cheese|cocoa|nuez|estilo|choclo|pan)\b/.test(sinTildes(t))) sinPista++; }
console.log(JSON.stringify({textos: textos.size, comparaciones: n, diferencias: dif, sin_pista_pct: Math.round(100*sinPista/textos.size), ejemplos: ej}));
process.exit(dif ? 1 : 0);
