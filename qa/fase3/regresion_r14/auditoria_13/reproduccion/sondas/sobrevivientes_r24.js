// Búsqueda de casos que distingan los sobrevivientes M131c y M123f (procedencia «comprado» en sus dos lugares). Motor real.
await new Promise(ok=>cargaCatalogo(()=>ok()));
S.alimentos = S.alimentos.filter(a=>a.ref!=="fdc:170393"); const z = desdeCatalogo(catPorId("fdc:170393"));
S.alimentos = S.alimentos.filter(a=>a.id!=="qa24-ch").concat({id:"qa24-ch", nombre:"Choclo QA22", cat:"Verduras", kcal:86, prot:3.3, carb:19, gras:1.4, fib:2.7}); guardar("alimentos");
const E = (al, nombre, ing, pasos) => { __h21({al}); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); const c = compatibilidad({nombre, ing, pasos});
  return {estado: c.estado, motivo: (c.motivosEstrictos[0] || "").slice(0, 140)}; };
const Z = [{alim:z, g:100}], C = [{alim:"qa24-ch", g:100}], L = ["leche"], T = ["trigo"], TL = ["trigo","leche"];
return {
  mezclaComprada: E(L, "Puré de zanahoria", Z, ["Pela la zanahoria.", "Agrega la mezcla que compraste."]),
  mezclaCasera: E(L, "Puré de zanahoria", Z, ["Pela la zanahoria.", "Agrega la mezcla."]),
  caldoComprado: E(L, "Sopa de zanahoria", Z, ["Pela la zanahoria.", "Agrega el caldo que compraste."]),
  baseComprada: E(L, "Sopa de zanahoria", Z, ["Pela la zanahoria.", "Agrega la base que compraste."]),
  masaDelTarro: E(T, "Pastel de choclo", C, ["Muele el choclo hasta formar una masa.", "Agrega la masa del tarro."]),
  harinaComprada: E(T, "Arepa de choclo", C, ["Muele el choclo hasta formar una harina.", "Agrega la harina que compraste."]),
  harinaFormada: E(T, "Arepa de choclo", C, ["Muele el choclo hasta formar una harina.", "Agrega la harina."]),
  cremaComprada: E(L, "Crema de choclo", C, ["Licúa el choclo hasta formar una crema.", "Agrega la crema que compraste."]),
  cremaFormada: E(L, "Crema de choclo", C, ["Licúa el choclo hasta formar una crema.", "Agrega la crema."]),
  pastaDeLaBolsa: E(TL, "Pastel QA", C, ["Muele el choclo hasta formar una pasta de choclo.", "Agrega la pasta de choclo de la bolsa."])
};
