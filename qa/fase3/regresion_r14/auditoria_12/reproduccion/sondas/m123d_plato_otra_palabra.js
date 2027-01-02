// Sonda del mutante M123d (auditoría 12, después de la primera corrida de mutación): ¿hay alguna entrada donde «el plato por
// CUALQUIER palabra del nombre» cambie el veredicto? Motor real (compatibilidad) en Chromium, datos sintéticos, alergia a leche.
// Esperado (regla R23-AUD-02, a mano): solo la PRIMERA palabra del nombre es el plato. «Sirve la crema …» en un plato cuyo nombre
// tiene «crema» en otra posición es un producto no declarado: no se aprueba. Se mira la ruta de la leche (11501/11505) y la de
// producto no declarado (11518), con y sin «de X».
await new Promise(ok=>cargaCatalogo(()=>ok()));
S.alimentos = S.alimentos.filter(a=>a.ref!=="fdc:170393"); const z = desdeCatalogo(catPorId("fdc:170393"));
const AR = "qa23-arroz"; S.alimentos = S.alimentos.filter(a=>a.id!==AR).concat([{id:AR, nombre:"Arroz", cat:"Cereales", kcal:360, prot:7, carb:78, gras:1}]); guardar("alimentos");
__h21({al:["leche"]});
const est = (nombre, ing, pasos) => { const c = compatibilidad({nombre, ing, pasos}); return {estado: c.estado, motivo: (c.motivosEstrictos[0] || "").slice(0, 150)}; };
const Z = [{alim:z, g:100}], A = [{alim:AR, g:100}], out = {};
const casos = {
  arrozConCrema: ["Arroz con crema", A, ["Cocina el arroz.", "Sirve la crema."]],
  arrozSinNombre: ["Arroz QA", A, ["Cocina el arroz.", "Sirve la crema."]],
  sopaCremaZan: ["Sopa con crema de zanahoria", Z, ["Cocina la zanahoria.", "Sirve la crema de zanahoria."]],
  sopaCremaZanSinDe: ["Sopa con crema de zanahoria", Z, ["Cocina la zanahoria.", "Sirve la crema."]],
  zanCrema: ["Zanahoria en crema", Z, ["Cocina la zanahoria.", "Sirve la crema."]],
  zanCremaDe: ["Zanahoria en crema", Z, ["Cocina la zanahoria.", "Sirve la crema de zanahoria."]],
  platoPure: ["Zanahoria con puré", Z, ["Cocina la zanahoria.", "Sirve el puré."]],
  controlPrimera: ["Crema de zanahoria", Z, ["Cocina la zanahoria.", "Sirve la crema."]],
  controlPrimeraDe: ["Crema de zanahoria", Z, ["Cocina la zanahoria.", "Sirve la crema de zanahoria."]]};
for(const [k, [n, i, p]] of Object.entries(casos)) out[k] = est(n, i, p);
return out;
