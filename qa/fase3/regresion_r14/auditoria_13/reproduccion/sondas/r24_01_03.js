// Sonda R24-AUD-01/02/03 (auditoría 13; versión 2: controles del agua corregidos, R24-NEW-01, y 6 casos más de la regla común): motor real (compatibilidad) en Chromium, datos sintéticos. Lo esperado está a mano en
// cada caso: «desc» = sin confirmar (desconocido o bloqueo), «ok» = compatible. El estado y el primer motivo se guardan tal cual.
await new Promise(ok=>cargaCatalogo(()=>ok()));
S.alimentos = S.alimentos.filter(a=>a.ref!=="fdc:170393"); const z = desdeCatalogo(catPorId("fdc:170393"));
const pon = (...as) => { const ids = as.map(a=>a.id); S.alimentos = S.alimentos.filter(a=>!ids.includes(a.id)).concat(as); guardar("alimentos"); };
pon({id:"qa24-ch", nombre:"Choclo QA22", cat:"Verduras", kcal:86, prot:3.3, carb:19, gras:1.4, fib:2.7},
    {id:"qa24-agua", nombre:"Agua", cat:"Bebidas", kcal:0, prot:0, carb:0, gras:0});
const E = (al, nombre, ing, pasos, esperado) => { __h21({al}); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
  const c = compatibilidad({nombre, ing, pasos}); const obs = c.estado==="compatible" ? "ok" : "desc";
  return {esperado, obs, coincide: obs===esperado, estado: c.estado, motivo: (c.motivosEstrictos[0] || "").slice(0, 160)}; };
const Z = [{alim:z, g:100}], ZA = [{alim:z, g:100}, {alim:"qa24-agua", g:100}], C = [{alim:"qa24-ch", g:100}], L = ["leche"], TL = ["trigo","leche"];
const casos = {
  // R24-01 · pronombre en un paso posterior que retoma lo negado
  a01_incorporala: [L, "Crema de zanahoria", Z, ["No agregues leche.", "Incorpórala al final."], "desc"],
  a01_anadela: [L, "Crema de zanahoria", Z, ["No agregar leche.", "Añádela al final."], "desc"],
  a01_usarla: [L, "Crema de zanahoria", Z, ["No agregar leche.", "Usarla al servir."], "desc"],
  a01_agregala: [L, "Crema de zanahoria", Z, ["No agregues leche!", "Agrégala al servir."], "desc"],
  a01_proclitico: [L, "Crema de zanahoria", Z, ["No agregues leche.", "La incorporas al final."], "desc"],
  a01_dosObjetos: [L, "Crema de zanahoria", Z, ["No agregues leche ni crema.", "Incorpóralas al final."], "desc"],
  a01_plural: [["huevo"], "Crema de zanahoria", Z, ["No agregues huevos.", "Agrégalos al final."], "desc"],
  a01_masc: [["queso"], "Crema de zanahoria", Z, ["No agregues queso.", "Agrégalo al final."], "desc"],
  a01_tercerPaso: [L, "Crema de zanahoria", Z, ["No agregues leche.", "Cocina 10 minutos.", "Incorpórala al final."], "desc"],
  a01_sinTildes: [L, "Crema de zanahoria", Z, ["no agregues leche", "incorporala al final"], "desc"],
  // controles escritos a mano (deben seguir compatibles)
  c01_soloNeg: [L, "Crema de zanahoria", Z, ["No agregar leche."], "ok"],
  c01_sirve: [L, "Crema de zanahoria", Z, ["No agregar leche.", "Sirve la crema de zanahoria."], "ok"],
  c01_agua: [L, "Crema de zanahoria", Z, ["No agregues leche.", "Agrega agua."], "ok"],   // v2: agua sin declarar (básica); v1 la declaraba como bebida envasada sin revisar (R24-NEW-01)
  c01_pronSeguro: [L, "Crema de zanahoria", Z, ["No agregues leche.", "Pela la zanahoria.", "Incorpórala a la olla."], "ok"],
  c01_generoDistinto: [L, "Crema de zanahoria", Z, ["No agregues leche.", "Calienta el agua.", "Agrégalo a la olla."], "ok"],   // v2 (R24-NEW-01)
  c01_otraAccion: [L, "Crema de zanahoria", Z, ["No agregues leche.", "Córtala en cubos."], "ok"],
  // R24-02 · procesamiento negado o condicional no forma nada
  a02_noMuelasHarina: [TL, "Choclo QA22", C, ["No muelas el choclo.", "Añade la harina de choclo."], "desc"],
  a02_noMuelasPasta: [TL, "Choclo QA22", C, ["No muelas el choclo.", "Agrega la pasta de choclo."], "desc"],
  a02_noTritures: [TL, "Choclo QA22", C, ["No tritures el choclo.", "Agrega la pasta de choclo."], "desc"],
  a02_sinMoler: [TL, "Choclo QA22", C, ["Deja el choclo sin moler.", "Agrega la pasta de choclo."], "desc"],
  a02_siQuieres: [TL, "Choclo QA22", C, ["Si quieres muele el choclo.", "Agrega la pasta de choclo."], "desc"],
  a02_evitaLicuar: [TL, "Choclo QA22", C, ["Evita licuar el choclo.", "Agrega la pasta de choclo."], "desc"],
  a02_mueleHarina: [TL, "Choclo QA22", C, ["Muele el choclo.", "Añade la harina de choclo."], "desc"],
  a02_otroAlimento: [TL, "Choclo QA22", C, ["Muele el maíz.", "Agrega la pasta de choclo."], "desc"],
  c02_formada: [TL, "Choclo QA22", C, ["Muele el choclo hasta formar una pasta de choclo.", "Cubre con la pasta de choclo."], "ok"],
  c02_muelePasta: [TL, "Choclo QA22", C, ["Muele el choclo.", "Cubre con la pasta de choclo."], "ok"],
  // R24-03 · procedencia comprada
  a03_compraste: [TL, "Choclo QA22", C, ["Muele el choclo hasta formar una pasta de choclo.", "Agrega la pasta de choclo que compraste."], "desc"],
  a03_tarro: [TL, "Choclo QA22", C, ["Muele el choclo hasta formar una pasta de choclo.", "Agrega la pasta de choclo del tarro."], "desc"],
  a03_tienda: [TL, "Choclo QA22", C, ["Muele el choclo hasta formar una pasta de choclo.", "Agrega la pasta de choclo de la tienda."], "desc"],
  a03_bolsa: [TL, "Choclo QA22", C, ["Muele el choclo hasta formar una pasta de choclo.", "Agrega la pasta de choclo de la bolsa."], "desc"],
  a03_comprada: [TL, "Choclo QA22", C, ["Muele el choclo hasta formar una pasta de choclo.", "Agrega la pasta de choclo comprada."], "desc"],
  a03_trajiste: [TL, "Choclo QA22", C, ["Muele el choclo hasta formar una pasta de choclo.", "Agrega la pasta de choclo que trajiste."], "desc"],
  a03_esta: [TL, "Choclo QA22", C, ["Muele el choclo hasta formar una pasta de choclo.", "Agrega esta pasta de choclo comprada."], "desc"],
  a03_chuchoca: [TL, "Choclo QA22", C, ["Agrega chuchoca."], "desc"],
  a03_harinaTostada: [TL, "Choclo QA22", C, ["Agrega harina tostada."], "desc"],
  a03_preparado: [TL, "Choclo QA22", C, ["Agrega preparado de choclo."], "desc"],
  a03_soloLecheComprada: [L, "Choclo QA22", C, ["Muele el choclo hasta formar una pasta de choclo.", "Agrega la pasta de choclo que compraste."], "desc"],
  a03_salsa: [L, "Choclo QA22", C, ["Cocina el choclo.", "Sirve con salsa."], "desc"],
  a03_mezclaLista: [L, "Choclo QA22", C, ["Agrega mezcla para panqueques."], "desc"],
  c03_mezclaPropia: [L, "Choclo QA22", C, ["Muele el choclo.", "Vierte la mezcla en el molde."], "ok"],
  c03_sal: [L, "Choclo QA22", C, ["Cocina el choclo.", "Agrega sal."], "ok"],
  c01_dosPasos: [L, "Crema de zanahoria", Z, ["No agregues leche.", "Agrega la zanahoria.", "Incorpórala al final."], "ok"],
  c03_formadaEsta: [TL, "Choclo QA22", C, ["Muele el choclo hasta formar una pasta de choclo.", "Cubre con esta pasta de choclo."], "ok"],
};
const out = {}; for(const [k, [al, n, i, p, e]] of Object.entries(casos)) out[k] = E(al, n, i, p, e);
out.__resumen = {total: Object.keys(casos).length, coinciden: Object.values(out).filter(x=>x.coincide).length, distintos: Object.keys(out).filter(k=>out[k].coincide===false)};
return out;
