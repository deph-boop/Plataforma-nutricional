// Sonda R25-AUD-01..04 (bloque B) sobre la base: motor real (compatibilidad) en Chromium. «desc» = no compatible (sin confirmar
// o bloqueo); «ok» = compatible. Lo esperado está escrito a mano según el mandato.
await new Promise(ok=>cargaCatalogo(()=>ok()));
S.alimentos = S.alimentos.filter(a=>a.ref!=="fdc:170393"); const z = desdeCatalogo(catPorId("fdc:170393"));
S.alimentos = S.alimentos.filter(a=>!["qa25-ch","qa25-agua"].includes(a.id)).concat({id:"qa25-ch", nombre:"Choclo QA22", cat:"Verduras", kcal:86, prot:3.3, carb:19, gras:1.4, fib:2.7},
  {id:"qa25-agua", nombre:"Agua", cat:"Bebidas", kcal:0, prot:0, carb:0, gras:0}); guardar("alimentos");
const E = (al, nombre, ing, pasos, esperado) => { __h21({al}); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
  const c = compatibilidad({nombre, ing, pasos}); const obs = c.estado==="compatible" ? "ok" : "desc";
  return {esperado, obs, coincide: obs===esperado, estado: c.estado, motivo: (c.motivosEstrictos[0] || "").slice(0, 150)}; };
const Z = [{alim:z, g:100}], C = [{alim:"qa25-ch", g:100}], CA = [{alim:"qa25-ch", g:100}, {alim:"qa25-agua", g:100}], L = ["leche"], TL = ["trigo","leche"];
const casos = {
  // R25-01 · referentes entre pasos
  r01_ella: [L, "Crema de zanahoria", Z, ["No agregues leche.", "Vierte un poco de ella al final."], "desc"],
  r01_misma: [L, "Crema de zanahoria", Z, ["No agregues leche.", "Añade una cucharada de la misma."], "desc"],
  r01_parte: [L, "Crema de zanahoria", Z, ["No agregues leche.", "Luego usa parte de ella."], "desc"],
  r01_ctl_solo: [L, "Crema de zanahoria", Z, ["No agregues leche."], "ok"],
  r01_ctl_zanahoria: [L, "Crema de zanahoria", Z, ["No agregues leche.", "Pela la zanahoria.", "Incorpórala al final."], "ok"],
  r01_doble_prohibicion: [L, "Crema de zanahoria", Z, ["No agregues leche.", "No la incorpores."], "ok"],
  // R25-02 · formación negada u opcional
  r02_tritura_negado: [TL, "Choclo QA22", C, ["No tritures el choclo hasta formar una pasta de choclo.", "Agrega la pasta de choclo."], "desc"],
  r02_muele_negado: [TL, "Choclo QA22", C, ["No muelas el choclo hasta formar harina de choclo.", "Añade la harina de choclo."], "desc"],
  r02_si_quieres: [TL, "Choclo QA22", C, ["Si quieres:", "Muele el choclo.", "Agrega la pasta de choclo."], "desc"],
  r02_ctl: [TL, "Choclo QA22", C, ["Muele el choclo hasta formar una pasta de choclo.", "Cubre con la pasta de choclo."], "ok"],
  // R25-03 · procedencia externa con el mismo nombre
  r03_regalaron: [TL, "Choclo QA22", C, ["Muele el choclo hasta formar una pasta de choclo.", "Agrega la pasta de choclo que te regalaron."], "desc"],
  r03_vecino: [TL, "Choclo QA22", C, ["Muele el choclo hasta formar una pasta de choclo.", "Agrega la pasta de choclo que tenía tu vecino."], "desc"],
  r03_paquete: [TL, "Choclo QA22", C, ["Muele el choclo hasta formar una pasta de choclo.", "Agrega la pasta de choclo que viene en el paquete."], "desc"],
  r03_ctl: [TL, "Choclo QA22", C, ["Muele el choclo hasta formar una pasta de choclo.", "Agrega la pasta de choclo."], "ok"],
  // R25-04 · acciones con varios objetos (solo choclo declarado, como en el mandato; el agua de la llave no es un ingrediente a declarar)
  r04_agua_caldo: [TL, "Choclo QA22", C, ["Vierte agua y caldo de pollo."], "desc"],
  r04_agua_salsa: [TL, "Choclo QA22", C, ["Agrega agua y salsa de tomate."], "desc"],
  r04_ctl_agua: [TL, "Choclo QA22", C, ["Agrega agua."], "ok"],
  r04_ctl_declarado: [TL, "Choclo QA22", C, ["Agrega agua y choclo."], "ok"]
};
const out = {}; for(const [k, a] of Object.entries(casos)) out[k] = E(...a);
out.__resumen = {total: Object.keys(casos).length, noCoinciden: Object.keys(casos).filter(k=>!out[k].coincide)};
return out;
