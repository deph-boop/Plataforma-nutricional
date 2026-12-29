/* ESPERADO (escrito antes de ejecutar): todas las «neg*» con rutas en false (ninguna ruta reutiliza la revisión);
   «pos*» con las 6 rutas en true; «precioViejo» (registro de precio guardado con la composición vieja y hoy la nueva) false;
   «dosOfertas» (misma identificación, una igual y otra incompatible) false en todas */
__h21({al:["leche"]});
const base = {nombre:"Arroz preparado", ref:"ean:7800000000017", ingredientes:"arroz, leche de coco", trazas:"puede contener soya", marca:"Marca QA21", envase:{cant:500, u:"g"}};
const revisa = () => { const a = __prod21("qa21-arroz", JSON.parse(JSON.stringify(base))); a.etiquetaOk = revisionEtiqueta(a, ["leche"], []); guardar("alimentos"); return alimento("qa21-arroz"); };
const of = o => normalizaProductoSW(Object.assign({tienda:"Jumbo", url:"https://qa21.invalid/a", nombre:"Arroz preparado", marca:"Marca QA21", ingredientes:"arroz, leche de coco", trazas:"puede contener soya", ean:"7800000000017", tam:500, u:"g", precio:1990, disp:1}, o));
const caso = o => { const b = revisa(), x = of(o); return __conSW([x], ()=>{ const r = __rutas21(alimento("qa21-arroz"), x); return {difs: typeof diferenciasComposicion==="function" ? diferenciasComposicion(fichaPublicada(x), b) : "(no existe en esta versión)", valida: evidenciaRevision(alimento("qa21-arroz")).valida, rutas: r}; }); };
const R = {
  negLecheDeCoco: caso({ingredientes:"arroz, leche", alerg:"contiene leche"}),
  negTrazas: caso({trazas:"puede contener soya, sésamo"}),
  negIngredienteNuevo: caso({ingredientes:"arroz, leche de coco, sal"}),
  negIngredienteMenos: caso({ingredientes:"arroz"}),
  negContradiccion: caso({alerg:"sin soya"}),
  negContradiccionInterna: caso({alerg:"sin sesamo", trazas:"puede contener soya, sesamo"}),
  negMarca: caso({marca:"Otra Marca"}),
  negVariante: caso({variedad:"con queso"}),
  negProcedencia: caso({procedencia:"Tailandia"}),
  negSinNuevo: caso({alerg:"sin gluten"}),
  posFormato: caso({ingredientes:"Ingredientes:  ARROZ ;  Leche de   coco."}),
  posOrden: caso({ingredientes:"leche de coco, arroz"}),
  posTrazasMayus: caso({trazas:"PUEDE CONTENER SOYA."}),
  posIgual: caso({}),
  posAusencia: caso({trazas:null})
};
{ const b = revisa(), x1 = of({}), x2 = of({url:"https://qa21.invalid/b", ingredientes:"arroz, leche", alerg:"contiene leche"});
  R.dosOfertas = __conSW([x1, x2], ()=>({valida: evidenciaRevision(alimento("qa21-arroz")).valida, rutasX1: __rutas21(alimento("qa21-arroz"), x1), rutasX2: __rutas21(alimento("qa21-arroz"), x2)})); }
{ const b = revisa(), hoy = of({ingredientes:"arroz, leche", alerg:"contiene leche"});
  const p = Object.assign({tienda:"Jumbo", alim:"qa21-arroz", ean:"7800000000017", url:"https://qa21.invalid/a", nombreProducto:"Arroz preparado", marca:"Marca QA21", tipo:"ref", unidad:"un", cant:1, precio:1990}, fichaPrecio(of({})));
  R.precioViejo = __conSW([hoy], ()=>({compra: precioProductoSeguro(p, alimento("qa21-arroz")), ficha: (()=>{ const f = fichaSeguridad(fichaPublicada(uneFichas(hoy, {ingredientes: p.ingredientes, alerg: p.alerg, trazas: p.trazas})), null, "Arroz"); return {conf: !!f.composicionConflicto, ing: f.ingredientes || null}; })()})); 
  R.precioViejoSinHoy = (()=>({compra: precioProductoSeguro(p, alimento("qa21-arroz"))}))(); }
return R;
