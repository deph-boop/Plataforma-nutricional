// Genera app/datos/precios_alimento.json: precio por alimento del catálogo (mediana sin tarjeta) a partir de
// app/datos/supermercados.json, con LAS MISMAS funciones de la app (porMedida, preciosPorAlimento), sacadas del HTML.
// Uso: node scripts/precios_alimento.mjs [supermercados.json] [salida.json]
// Lo corren los flujos que actualizan supermercados.json; tests/test_db.py revisa que esté al día.
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ENTRADA = process.argv[2] || path.join(RAIZ, "app/datos/supermercados.json");
const SALIDA = process.argv[3] || path.join(RAIZ, "app/datos/precios_alimento.json");
const html = fs.readFileSync(path.join(RAIZ, "app/Mi alimentacion v1.4.html"), "utf8");
const corta = (ini, fin) => html.slice(html.indexOf(ini), html.indexOf(fin));
const codigo = corta("function porMedida(x){", "// MENU-BARATO-INICIO") + corta("// PRECIOS-ALIMENTO-INICIO", "// PRECIOS-ALIMENTO-FIN");
const medidaDe = x => x.pm > 0 && x.med ? x.med : (x.u === "g" ? "kg" : x.u === "ml" ? "l" : "un");
const { porMedida, preciosPorAlimento } = new Function("medidaDe", codigo + "\nreturn {porMedida, preciosPorAlimento};")(medidaDe);

const d = JSON.parse(fs.readFileSync(ENTRADA, "utf8"));
const k = Object.fromEntries(d.campos.map((c, i) => [c, i]));
const items = d.p.map(f => {   // igual que cargaSuperWeb() en la app
  const x = { precio: f[k.precio], normal: f[k.precio_normal], tarjeta: f[k.precio_tarjeta], tam: f[k.tamano], u: f[k.unidad],
    disp: f[k.disponible], pm: k.precio_medida != null ? f[k.precio_medida] : null, med: k.medida != null ? f[k.medida] : null,
    al: k.alimento != null ? f[k.alimento] : null };
  x.pk = porMedida(x); return x;
});
const p = preciosPorAlimento(items);
const orden = Object.fromEntries(Object.keys(p).sort().map(i => [i, p[i]]));
const out = { version: d.version, generado: d.generado, nota: "Precio por alimento del catálogo: [por gramo (mediana de kilo/litro sin tarjeta), por unidad (mediana), n.º de productos]. Fuente: supermercados.json.", p: orden };
const texto = JSON.stringify(out);
fs.writeFileSync(SALIDA, texto);
console.log(JSON.stringify({ alimentos: Object.keys(p).length, kb: Math.round(texto.length / 1024), version: d.version }));
