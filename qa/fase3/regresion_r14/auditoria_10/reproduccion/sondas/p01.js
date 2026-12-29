__h21({al:["leche"]});
const a = __prod21("qa21-arroz", {nombre:"Arroz preparado", ref:"ean:7800000000017", ingredientes:"arroz, leche de coco", envase:{cant:500, u:"g"}});
a.etiquetaOk = revisionEtiqueta(a, ["leche"], []); guardar("alimentos");
const antes = {valida: evidenciaRevision(alimento("qa21-arroz")).valida, rutas: __rutas21(alimento("qa21-arroz"), {tienda:"Jumbo", url:"https://qa21.invalid/a", nombre:"Arroz preparado", ingredientes:"arroz, leche de coco", ean:"7800000000017", tam:500, u:"g", precio:1990})};
const x = normalizaProductoSW({tienda:"Jumbo", url:"https://qa21.invalid/a", nombre:"Arroz preparado", ingredientes:"arroz, leche", alerg:"contiene leche", ean:"7800000000017", tam:500, u:"g", precio:1990, disp:1});
return __conSW([x], ()=>{ const b = alimento("qa21-arroz"), p = productoComoAlimento({nombre:b.nombre, cat:b.cat}, x);
  return {antes, x, publicaOtra: publicaOtra(fichaPublicada(x), b), valida: evidenciaRevision(b).valida, motivo: evidenciaRevision(b).motivo,
    hoja: {ingredientes: p.ingredientes, alerg: p.alerg, etiquetaOk: !!p.etiquetaOk, composicionDistinta: p.composicionDistinta || null, revisionNoAplica: p.revisionNoAplica || null},
    rutas: __rutas21(b, x)}; });
