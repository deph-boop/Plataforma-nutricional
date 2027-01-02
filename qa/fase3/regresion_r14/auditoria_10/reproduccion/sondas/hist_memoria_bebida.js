/* ronda8 ALI-R8 «memoria (SEG_MEMO)». Esperado a mano: base: sin tamaño antes=true, después=false; final: sin tamaño antes=false
   (la oferta no publica 1 L: R21-AUD-03), después=false; con tam 1000 ml: antes=true, después=false en las dos (la memoria no
   devuelve un resultado viejo). Sin limpiar SEG_MEMO entre antes y después. */
const ean = "7800000000999", ref = "ean:" + ean;
S.prefs.alergias = ["leche"]; S.prefs.miembros = []; guardar("prefs");
const arma = () => { S.alimentos = S.alimentos.filter(x=>!/^qa-beb/.test(x.id)).concat({id:"qa-beb", nombre:"Bebida QA Clásica", cat:"Bebidas", kcal:60, prot:3, carb:5, gras:3, ref, ingredientes:"", alerg:"", trazas:"", nombreOriginal:"Bebida de arroz"});
  const a = alimento("qa-beb"); a.gramosPorUnidad = 1000; a.unidadMedida = "ml"; a.etiquetaOk = revisionEtiqueta(a, ["leche"]); guardar("alimentos"); return a; };
const R = {};
for(const [k, extra] of [["sinTam", {}], ["tam1000ml", {tam:1000, u:"ml"}]]){ const a = arma();
  const x = Object.assign({tienda:"Jumbo", url:"https://www.jumbo.cl/7800000000999/p", nombre:"Bebida QA Clásica 1 L", ean, al:"qa-cat-beb"}, extra);
  const antes = productoSeguro(a, x); a.nombreOriginal = "Leche entera"; const despues = productoSeguro(a, x); R[k] = {antes, despues}; }
return R;
