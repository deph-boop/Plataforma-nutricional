// Sonda del mutante M101c (auditoría 11): ¿qué frases cambian si los verbos de AGREGA_TOK (vierte, mezcla, cubre, rocía, unta,
// espolvorea, rellena, acompaña, decora, gratina, baña, bate y «con») dejan de contar como acción que AGREGA? Se ejecuta en el
// candidato y en el mutante y se comparan las filas. Esperado a mano (regla del propietario: ante la duda no se aprueba): un producto
// que una de estas acciones pone en la preparación, sin estar declarado ni formado antes, deja la receta «desconocido».
// Primera versión (descartada, se conserva el resultado en la evidencia): frases con «crema de zanahoria» y «pan de zanahoria», que la
// app ya marca por otras reglas (desambiguación del plato, «pan» en el nombre) y no distinguen el mutante.
const F = [
  // [nombre de la receta, alergia, frase, esperado]
  ["Pastel QA22", "trigo", "Cubre con pasta de choclo.", "desconocido"],
  ["Pastel QA22", "trigo", "Rellena con masa de choclo.", "desconocido"],
  ["Pastel QA22", "trigo", "Vierte masa de choclo.", "desconocido"],
  ["Pastel QA22", "trigo", "Mezcla harina de choclo.", "desconocido"],
  ["Pastel QA22", "trigo", "Espolvorea harina de choclo.", "desconocido"],
  ["Pastel QA22", "trigo", "Agrega pasta de choclo.", "desconocido"],
  ["Pastel QA22", "trigo", "Cubre con la pasta de choclo.", "compatible"],
  ["Pastel QA22", "trigo", "Muele el choclo hasta formar una pasta de choclo.", "compatible"],
  ["Pasta de choclo QA22", "trigo", "Cubre con la pasta.", "desconocido"],
  ["Pasta de choclo QA22", "trigo", "Rellena con la pasta.", "desconocido"],
  ["Pasta de choclo QA22", "trigo", "Decora con la pasta.", "desconocido"],
  ["Pasta de choclo QA22", "trigo", "Sirve la pasta.", "compatible"],
  ["Masa de choclo QA22", "trigo", "Unta con la masa.", "desconocido"],
  ["Masa de choclo QA22", "trigo", "Estira la masa.", "compatible"],
  ["Crema de choclo QA22", "leche", "Baña con la crema.", "desconocido"],
  ["Crema de choclo QA22", "leche", "Sirve la crema.", "compatible"],
  ["Sopa QA22", "leche", "Cubre con crema de choclo.", "desconocido"],
  ["Sopa QA22", "leche", "Mezcla con crema.", "desconocido"],
];
await new Promise(ok=>cargaCatalogo(()=>ok()));
S.alimentos = S.alimentos.filter(a=>a.id!=="qa22-ch").concat([{id:"qa22-ch", nombre:"Choclo", cat:"Verduras", kcal:86, prot:3.3, carb:19, gras:1.4, fib:2.7}]); guardar("alimentos");
const out = {filas: []};
for(const [nom, al, f, esp] of F){ __h21({al: [al]}); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
  const rec = {id:"qa22-m101c", nombre: nom, porciones:1, ing:[{alim:"qa22-ch", g:100}], pasos:["Cocina el choclo.", f]};
  const c = compatibilidad(rec);
  out.filas.push({nombre: nom, alergia: al, frase: f, esperado: esp, estado: c.estado, motivos: c.motivosEstrictos.slice(0, 1), igual: c.estado===esp}); }
out.resumen = {total: out.filas.length, comoEsperado: out.filas.filter(x=>x.igual).length, distintos: out.filas.filter(x=>!x.igual).map(x=>x.nombre + " · " + x.frase + " → " + x.estado)};
return out;
