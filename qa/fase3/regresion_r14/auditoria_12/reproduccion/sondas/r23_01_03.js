// Sonda de reproducción R23-AUD-01, 02 y 03 (auditoría 12), motor: compatibilidad() de la app real en Chromium, datos sintéticos.
// Esperado escrito A MANO desde el mandato (no se calcula con el código probado). «D» = desconocido (sin confirmar), «C» = compatible.
await new Promise(ok=>cargaCatalogo(()=>ok()));
S.alimentos = S.alimentos.filter(a=>a.ref!=="fdc:170393"); const z = desdeCatalogo(catPorId("fdc:170393"));   // zanahoria (Verduras)
const AR = "qa23-arroz", CH = "qa23-choclo", BC = "qa23-bebcoco";
S.alimentos = S.alimentos.filter(a=>![AR, CH, BC].includes(a.id)).concat([
  {id:AR, nombre:"Arroz", cat:"Cereales", kcal:360, prot:7, carb:78, gras:1},
  {id:CH, nombre:"Choclo QA22", cat:"Verduras", kcal:86, prot:3.3, carb:19, gras:1.4, fib:2.7}]);
guardar("alimentos");
const hogar = al => { __h21({al}); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); };
const est = (nombre, ing, pasos) => { const c = compatibilidad({nombre, ing, pasos}); return {estado: c.estado, motivo: (c.motivosEstrictos[0] || "").slice(0, 140)}; };
const out = {filas: []};
const F = (hallazgo, al, nombre, ing, pasos, esperado) => { hogar(al); const r = est(nombre, ing, pasos);
  out.filas.push({hallazgo, alergia: al.join("+"), nombre, pasos, esperado, estado: r.estado, motivo: r.motivo, igual: (esperado==="C") === (r.estado==="compatible") && (esperado!=="D" || r.estado==="desconocido")}); };
const ZA = [{alim:z, g:100}], CRE = "Crema de zanahoria";
// R23-AUD-01: negativas (D) y controles (C)
for(const p of ["No agregues leche porque ya la echaste.", "No hace falta agregar leche.", "No añadas leche porque la incorporaste antes", "No agregues más leche",
  "No agregues leche todavía", "Es opcional agregar leche", "No agregues leche; vierte crema"]) F("R23-01", ["leche"], CRE, ZA, ["Cocina la zanahoria.", p], "D");
for(const p of ["No agregar leche.", "Agrega agua.", "No uses leche; incorpora agua.", "Tritura hasta formar una crema espesa"]) F("R23-01", ["leche"], CRE, ZA, ["Cocina la zanahoria.", p], "C");
// R23-AUD-02: el nombre del plato no declara el producto
F("R23-02", ["leche"], "Arroz con leche de coco", [{alim:AR, g:100}], ["Agrega leche de coco."], "D");
F("R23-02", ["leche"], "Arroz blanco", [{alim:AR, g:100}], ["Agrega leche de coco."], "D");
// R23-AUD-03: alergias a trigo y leche, choclo único ingrediente declarado
const CHI = [{alim:CH, g:100}], CHN = "Choclo QA22";
for(const p of ["Agrega choclo cremoso.", "Agrega pasta de choclo.", "Agrega la pasta de choclo.", "Añade la harina de choclo.", "Cubre con la pasta de choclo.",
  "Añade la harina de choclo que compraste", "Abre el tarro de choclo cremoso y agrégalo", "Vierte esta pasta de choclo"]) F("R23-03", ["trigo","leche"], CHN, CHI, [p], "D");
F("R23-03", ["trigo","leche"], CHN, CHI, ["Muele el choclo hasta formar una pasta de choclo."], "C");
F("R23-03", ["trigo","leche"], CHN, CHI, ["Muele el choclo hasta formar una pasta de choclo.", "Cubre con la pasta de choclo"], "C");
out.resumen = {total: out.filas.length, comoEsperado: out.filas.filter(x=>x.igual).length, distintos: out.filas.filter(x=>!x.igual).map(x=>x.hallazgo + " · " + x.nombre + " · " + x.pasos.join(" / ") + " → " + x.estado)};
S.alimentos = S.alimentos.filter(a=>![AR, CH, BC].includes(a.id)); guardar("alimentos");
return out;
