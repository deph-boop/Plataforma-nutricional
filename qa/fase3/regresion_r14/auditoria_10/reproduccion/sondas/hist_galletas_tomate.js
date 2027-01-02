/* Reproducción de los FAIL de ronda6/7/9 en la regresión final. Esperado a mano (escrito antes de correr):
   base 3c5274c: galleta sin tamaño publicado = compatible (hereda el envase revisado: es el defecto R21-AUD-03);
   final: galleta sin tamaño = desconocida; galleta con el MISMO tamaño revisado (200 g / 300 g) = compatible en las dos versiones;
   tomate: base = null (no pide etiqueta, aunque el catálogo enlazado es pasta en conserva: defecto R21-AUD-02); final = pide etiqueta;
   tomate enlazado a «Tomates, rojo, maduro, crudo»: null (no pide etiqueta) en las dos. */
const R = {};
if(!CATALOGO) await new Promise(ok=>cargaCatalogo(ok));
/* ronda9 ETQ-R9: alimento revisado 200 g; oferta de tienda con el mismo código */
const EAN = "7800000000889", REF = "ean:" + EAN;
S.prefs.alergias = []; S.prefs.miembros = []; guardar("prefs");
S.alimentos = S.alimentos.filter(x=>x.id!=="qa-gal9").concat({id:"qa-gal9", nombre:"Galletas QA9", cat:"Cereales", kcal:450, prot:7, carb:70, gras:15, fib:4, ref:REF, ingredientes:["harina de avena","azúcar"], alerg:"", trazas:"", gramosPorUnidad:200, unidadMedida:"g"});
S.recetas = S.recetas.filter(r=>r.id!=="qa-r-gal9").concat({id:"qa-r-gal9", nombre:"Colación QA9", porciones:1, ing:[{alim:"qa-gal9", g:40}], pasos:["Servir."], franja:["Colación"]});
guardar("alimentos","recetas");
{ const a = alimento("qa-gal9"); a.etiquetaOk = revisionEtiqueta(a, ["leche","maní"]); guardar("alimentos"); }
const x9 = c => Object.assign({tienda:"Jumbo", url:"https://qa.invalid/galletas-qa9", ean:EAN, nombre:"Galletas QA9", alerg:"", trazas:"", precio:1290, pk:1}, c||{});
S.prefs.alergias = ["maní"]; guardar("prefs");
const est9 = x => { const a = alimento("qa-gal9"), sp = seguridadProducto({nombre:a.nombre, cat:a.cat}, x9(x)); return {receta: !compatibilidad(receta("qa-r-gal9")).estricta, tienda: sp.estado, motivos: sp.motivos}; };
R.r9_sinTam = est9(null); R.r9_tam200 = est9({tam:200, u:"g"}); R.r9_tam500 = est9({tam:500, u:"g"});
/* ronda6/7: galleta con nombre «… 300 g», revisada para maní con envase 300 g */
S.alimentos = S.alimentos.filter(x=>x.id!=="qa-gal").concat({id:"qa-gal", nombre:"Galletas QA de avena", cat:"Cereales", kcal:450, prot:6, carb:70, gras:15, fib:2, ref:"ean:7800000000017", nombreOriginal:""});
{ const g = alimento("qa-gal"); if(!presentacionDe(g)) g.envase = {cant:300, u:"g"}; g.etiquetaOk = revisionEtiqueta(g, ["maní"]); guardar("alimentos"); }
const x6 = c => Object.assign({nombre:"Galletas QA de avena 300 g", url:"https://www.jumbo.cl/qa-galletas/p", ean:"7800000000017", et:[450,6,70,15,2,0.5], alerg:"", trazas:"", precio:1500, tienda:"Jumbo"}, c||{});
const it = {k:"qa", nombre:"Galletas", cat:"Cereales"};
R.r6_sinTam = restriccionProductoMenu(it, x6()); R.r6_tam300 = restriccionProductoMenu(it, x6({tam:300, u:"g"}));
/* tomate: el primero /^Tomate/ de Verduras (lo que eligen ronda6 y ronda7) y uno fresco */
S.prefs.alergias = []; guardar("prefs");
const c1 = CATALOGO.find(z=>z.c==="Verduras" && /^Tomate/i.test(z.n)), c2 = CATALOGO.find(z=>z.c==="Verduras" && /^Tomates?, rojo, maduro, crudo/i.test(z.n));
const tom = c => ({cat: c.n, id: c.i, r: restriccionProductoMenu({k:"qa", nombre:"Tomate"}, {nombre:"Tomate granel kg", url:"https://www.jumbo.cl/qa-tomate/p", ean:"2000000000011", al:c.i})});
R.tomPrimero = tom(c1); R.tomFresco = tom(c2);
return R;
