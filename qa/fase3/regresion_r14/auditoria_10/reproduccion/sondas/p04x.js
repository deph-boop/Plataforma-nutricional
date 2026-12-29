/* ESPERADO (antes de ejecutar): NEG → ok:false; POS → ok:true; ABIERTO → true salvo «avena» (false);
   trazas ambiguas → estado distinto de «compatible»; sulfitos: E220 / metabisulfito → incompatible; pasas sin lista → no compatible */
const L = t => { const r = listaIngredientes(t); return r.ok; };
const NEG = ["arroz, aceite vegetal", "arroz , aceite  vegetal.", "ARROZ, ACEITE VEGETAL", "arroz; aceite vegetal", "arroz, aceites vegetales", "arroz, aceite", "arroz, grasa vegetal",
  "arroz, almidón", "arroz, almidon modificado", "arroz, fécula", "arroz, E9999", "arroz, e-9999", "arroz, INS 9999", "arroz, salsa (tomate]", "arroz, salsa [tomate)", "arroz, salsa (tomate",
  "arroz, salsa tomate)", "arroz, salsa {tomate)", "arroz, salsa (tomate) ()", "arroz, salsa ( )", "arroz, salsa []", "arroz, mezcla (avena, (pasas]))", "arroz, salsa", "arroz, mezcla",
  "arroz, proteína vegetal", "arroz, proteína hidrolizada", "arroz, mezcla (avena, ( ))", "arroz, salsa ((tomate)"];
const POS = ["arroz, aceite de oliva", "arroz, aceite de oliva extra virgen", "salsa (tomate, sal)", "arroz, salsa [tomate, sal]", "arroz, salsa {tomate, sal}", "mezcla (avena, pasas)", "arroz, E330",
  "arroz, mezcla (avena, (pasas))", "arroz, salsa (tomate (natural), sal)", "Arroz,  sal.", "arroz, almidón de maíz", "arroz, almidón de papa"];
const R = {neg: Object.fromEntries(NEG.map(t=>[t, L(t)])), pos: Object.fromEntries(POS.map(t=>[t, L(t)]))};
const AB = t => enIngredienteAbierto({ingredientes: t}, ["pasas"]);
R.abierto = Object.fromEntries(["mezcla (avena, pasas)", "mezcla [avena, pasas]", "cereal (mezcla (avena, pasas))", "avena, pasas", "avena", "mezcla (avena, (pasas]", "mezcla(avena,pasas)", "MEZCLA ( AVENA , PASAS )"].map(t=>[t, AB(t)]));
/* trazas ambiguas y sulfitos, con la ruta completa (producto revisado con la alergia del hogar) */
const prod = (al, o) => { __h21({al}); const a = __prod21("qa21-p4", Object.assign({nombre:"Producto QA21", marca:"Marca QA21", ref:"ean:7800000000031", envase:{cant:200, u:"g"}}, o)); a.etiquetaOk = revisionEtiqueta(a, al, []); guardar("alimentos");
  const c = compatibilidad({ing:[{alim:"qa21-p4", g:50}], pasos:[]}); return {estado: c.estado, motivos: c.motivosEstrictos.slice(0, 2)}; };
R.rutas = {
  trazaAlergenos: prod(["maní"], {ingredientes:"avena, azúcar", trazas:"puede contener alérgenos"}),
  trazaCereales: prod(["gluten"], {ingredientes:"arroz, azúcar", trazas:"puede contener cereales"}),
  trazaFrutosSecosNuez: prod(["nueces"], {ingredientes:"arroz, azúcar", trazas:"puede contener frutos secos"}),
  aceiteVegetalSoya: prod(["soya"], {ingredientes:"arroz, aceite vegetal"}),
  aceiteOlivaSoya: prod(["soya"], {ingredientes:"arroz, aceite de oliva"}),
  almidonGluten: prod(["gluten"], {ingredientes:"arroz, almidón"}),
  almidonMaizGluten: prod(["gluten"], {ingredientes:"arroz, almidón de maíz"}),
  e9999Leche: prod(["leche"], {ingredientes:"arroz, E9999"}),
  mezclaPasasSulf: prod(["sulfitos"], {ingredientes:"avena, mezcla (pasas, maní)"}),
  e220Sulf: prod(["sulfitos"], {ingredientes:"uva, E220"}),
  metabisulfSulf: prod(["sulfitos"], {ingredientes:"uva, metabisulfito de sodio"}),
  controlSulf: prod(["sulfitos"], {ingredientes:"avena, sal"}),
  trazaFrutosSecosAlmendra: prod(["almendra"], {ingredientes:"arroz, azúcar", trazas:"puede contener frutos secos"}),
  ingFrutosSecosNuez: prod(["nueces"], {ingredientes:"avena, frutos secos"}),
  ingMariscosCamaron: prod(["camarón"], {ingredientes:"arroz, mariscos"}),
  controlFrutosSecosGrupo: prod(["frutos secos"], {ingredientes:"avena, frutos secos"}),
  corcheteLeche: prod(["leche"], {ingredientes:"arroz, salsa (tomate]"}),
  vacioLeche: prod(["leche"], {ingredientes:"arroz, salsa (tomate) ()"}),
  e9999LecheGuion: prod(["leche"], {ingredientes:"arroz, E-9999"}),
  e330Leche: prod(["leche"], {ingredientes:"arroz, E330"}),
  controlNuezAvena: prod(["nueces"], {ingredientes:"avena, azúcar", trazas:"puede contener soya"})
};
return R;
