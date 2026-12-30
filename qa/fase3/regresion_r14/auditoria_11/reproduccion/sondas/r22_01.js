// R22-AUD-01 · reproducción (escrita ANTES de ejecutar; esperado a mano en cada fila: E = estado esperado tras la corrección).
// Montaje del auditor: adulto con alergias=["leche"]; alimento z «Zanahoria» (Verduras); receta {nombre:"Crema de zanahoria",
// ing:[{alim:"z", g:100}], pasos:[frase]}. Observado por el auditor en aafe390: las 4 primeras salen «compatible» con motivosEstrictos=[].
// Se mide compatibilidad() (motor de la app) y compatRecetario() (Explorar: la misma receta con la referencia del catálogo).
const F = [
  // [frase, esperado tras la corrección, grupo]
  ["Agrega leche espesa.", "desconocido", "auditor"],
  ["Agrega crema espesa.", "desconocido", "auditor"],
  ["No remuevas agrega leche.", "desconocido", "auditor"],
  ["Cocina sin sal agrega leche.", "desconocido", "auditor"],
  ["No agregar leche.", "compatible", "control"],
  ["Agrega agua.", "compatible", "control"],
  ["Tritura hasta formar una crema espesa", "compatible", "control"],
  ["Agrega leche de coco", "desconocido", "control: leche de coco NO declarada"],
  ["Añade leche espesa.", "desconocido", "verbo"],
  ["Vierte leche espesa.", "desconocido", "verbo"],
  ["Incorpora leche espesa.", "desconocido", "verbo"],
  ["Mezcla con leche espesa.", "desconocido", "verbo"],
  ["Añade crema espesa.", "desconocido", "verbo"],
  ["Vierte la crema espesa.", "desconocido", "verbo"],
  ["Incorpora una crema espesa.", "desconocido", "verbo"],
  ["Mezcla con crema cremosa.", "desconocido", "verbo"],
  ["No calientes la leche.", "desconocido", "negación de otra acción"],
  ["Sin tapar agrega la leche.", "desconocido", "negación de otra acción"],
  ["No dejes de revolver la leche.", "desconocido", "negación de otra acción"],
  ["Nunca hiervas la leche.", "desconocido", "negación de otra acción"],
  ["No la tapes agrega leche.", "desconocido", "negación de otra acción"],
  ["No es necesario agregar leche.", "compatible", "control histórico (R21-NEW-06)"],
  ["Sin leche.", "compatible", "control"],
  ["Evita agregar leche.", "compatible", "control"],
  ["No uses leche entera, usa leche descremada.", "desconocido", "control histórico"],
  ["Reemplaza la leche por agua.", "compatible", "control histórico"],
  ["Échale leche.", "desconocido", "verbo regional"],
  ["Agrega quesillo.", "desconocido", "palabra regional"],
  ["Agrega manjar.", "desconocido", "palabra regional"],
  ["Agrega lechita.", "desconocido", "palabra no reconocida (diminutivo)"],
  ["Agrega un chorrito de leche.", "desconocido", "cantidad"],
  ["Agrega leche condensada.", "desconocido", "variante"],
];
await new Promise(ok=>cargaCatalogo(()=>ok()));
const out = {hoy: hoyISO(), palLeche: palAlergia("leche").slice(0, 60), filas: []};
__h21({al: ["leche"]});
S.alimentos = S.alimentos.filter(a=>a.id!=="z").concat([{id:"z", nombre:"Zanahoria", cat:"Verduras", kcal:41, prot:0.9, carb:10, gras:0.2, fib:2.8}]); guardar("alimentos");
const zc = (CATALOGO||[]).find(c=>/^zanahoria/i.test(sinTildes(c.n)) && !/jugo|rallada en/i.test(c.n));
out.refZ = zc ? zc.i + " " + zc.n : null;
for(const [f, esp, g] of F){ if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
  const rec = {id:"qa22-r", nombre:"Crema de zanahoria", porciones:1, ing:[{alim:"z", g:100}], pasos:[f]};
  const c = compatibilidad(rec);
  let ex = null; try{ if(zc){ const rx = {id:"qa22-x"+out.filas.length, nombre:"Crema de zanahoria", porciones:1, ing:[{ref: zc.i, g:100}], pasos:[f]}; const cr = compatRecetario(rx); ex = cr ? (cr.estado || (cr.ok ? "compatible" : "?")) : null; } }catch(e){ ex = "error: " + e.message; }
  out.filas.push({frase: f, grupo: g, esperado: esp, estado: c.estado, explorar: ex, motivos: c.motivosEstrictos.slice(0, 2), igual: c.estado===esp}); }
// lista de pasos vacía o ilegible
for(const [nm, pasos, esp] of [["vacia", [], "compatible"], ["sin_pasos", undefined, "compatible"], ["paso_null", [null, "Cocina."], "desconocido"], ["paso_objeto", [{t:"Agrega leche"}], "desconocido"], ["paso_vacio", [""], "compatible"]]){
  if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); const rec = {id:"qa22-r", nombre:"Crema de zanahoria", porciones:1, ing:[{alim:"z", g:100}]}; if(pasos!==undefined) rec.pasos = pasos;
  let c; try{ c = compatibilidad(rec); }catch(e){ c = {estado: "error: " + e.message, motivosEstrictos: []}; }
  out.filas.push({frase: nm, grupo: "pasos vacíos o ilegibles", esperado: esp, estado: c.estado, motivos: (c.motivosEstrictos||[]).slice(0, 2), igual: c.estado===esp}); }
out.resumen = {total: out.filas.length, comoEsperado: out.filas.filter(x=>x.igual).length, distintos: out.filas.filter(x=>!x.igual).map(x=>x.frase + " → " + x.estado)};
return out;
