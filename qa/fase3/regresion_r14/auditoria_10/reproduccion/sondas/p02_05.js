await new Promise(ok=>cargaCatalogo(()=>ok()));
const cat = id => { const c = catPorId(id); return c ? {i: c.i, n: c.n, c: c.c} : null; };
const r02 = {cat: [cat("fdc:173941"), cat("fdc:170057"), cat("fdc:170393")],
  damascos: frescoSinEtiqueta({al:"fdc:173941", nombre:"Damascos granel", ean:"2000000000011"}),
  tomate: frescoSinEtiqueta({al:"fdc:170057", nombre:"Tomate granel", ean:"2000000000011"}),
  zanahoriaEnvTxt: frescoSinEtiqueta({al:"fdc:170393", nombre:"Zanahorias granel", ean:"117", envasado:"true"}),
  zanahoriaEnvTrue: frescoSinEtiqueta({al:"fdc:170393", nombre:"Zanahorias granel", ean:"117", envasado:true}),
  zanahoria117: frescoSinEtiqueta({al:"fdc:170393", nombre:"Zanahorias granel", ean:"117"})};
// R21-AUD-03: mismo EAN, A 500 g revisada, B tam:null,u:null; se elige B
__h21({al:["maní"]}); const ean = "7800000000024";
const a = __prod21("qa21-galleta", {nombre:"Galletas QA21 de avena", marca:"Marca QA21", ref:"ean:"+ean, envase:{cant:500, u:"g"}, ingredientes:"avena, azúcar, harina de trigo"});
a.etiquetaOk = revisionEtiqueta(a, ["maní"], []); guardar("alimentos");
const A = normalizaProductoSW({tienda:"Jumbo", url:"https://qa21.invalid/a", nombre:"Galletas QA21 de avena", marca:"Marca QA21", ean, precio:1990, tam:500, u:"g", disp:1});
const B = normalizaProductoSW({tienda:"Jumbo", url:"https://qa21.invalid/b", nombre:"Galletas QA21 de avena", marca:"Marca QA21", ean, precio:1990, tam:null, u:null, disp:1});
const r03 = __conSW([A, B], ()=>{ const b = alimento("qa21-galleta"), pB = productoComoAlimento({nombre:b.nombre, cat:b.cat}, B);
  return {fichaB: {envase: pB.envase || null, etiquetaOk: !!pB.etiquetaOk, valida: pB.etiquetaOk ? evidenciaRevision(pB).valida : null}, rutasB: __rutas21(b, B), rutasA: __rutas21(b, A)}; });
// R21-AUD-04
const L = t => { const r = listaIngredientes(t); return {ok: r.ok, motivo: r.motivo}; };
const r04 = {aceite: L("arroz, aceite vegetal"), almidon: L("arroz, almidon"), e9999: L("arroz, E9999"), corchete: L("arroz, salsa (tomate]"), vacio: L("arroz, salsa (tomate) ()"),
  olivaCtrl: L("arroz, aceite de oliva"), salsaCtrl: L("salsa (tomate, sal)"),
  abiertoMezcla: enIngredienteAbierto({ingredientes:"mezcla (avena, pasas)"}, ["pasas"]), abiertoPlano: enIngredienteAbierto({ingredientes:"avena, pasas"}, ["pasas"])};
// R21-AUD-05
__h21({al:["leche"]});
S.alimentos = S.alimentos.filter(z=>z.id!=="zanahoria" || true);
const zan = alimento("zanahoria") ? "zanahoria" : (S.alimentos.find(z=>/^zanahoria/i.test(z.nombre))||{}).id;
const c1 = compatibilidad({nombre:"Crema de zanahoria", ing:[{alim: zan, g:100}], pasos:["Cocina la zanahoria.","Agrega 100 ml de leche."]});
const c2 = compatibilidad({nombre:"Crema de zanahoria", ing:[], pasos:["Agrega leche"]});
const r05 = {zan, c1: {estado: c1.estado, ok: c1.ok, motivos: c1.motivosEstrictos}, c2: {estado: c2.estado, ok: c2.ok, motivos: c2.motivosEstrictos}};
return {r02, r03, r04, r05};
