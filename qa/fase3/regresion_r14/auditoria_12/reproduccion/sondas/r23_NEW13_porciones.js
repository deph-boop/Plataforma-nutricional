// R23-NEW-13 (auditoría 12, encontrado al cerrar, NO corregido): fuera de Explorar, Mis recetas sigue con «porciones || 1».
// Esperado (contrato de R23-AUD-07, escrito a mano): porciones null, 0, negativas o ilegibles NO son 1 ni se aceptan: la receta
// queda mal formada (nutrientes y costo por porción desconocidos) y el formulario no la guarda así.
// Montaje: un alimento sintético de 100 kcal, 10 g de proteína y $5/g; receta de 100 g de ese alimento con varias porciones.
const A = "qa23n-a";
S.alimentos = S.alimentos.filter(x=>x.id!==A).concat({id:A, nombre:"Arroz QA23N", cat:"Cereales", kcal:100, prot:10, carb:20, gras:1, gramosPorUnidad:null});
S.precios = S.precios.filter(p=>p.alim!==A).concat({id:"qa23n-p", alim:A, tienda:"Jumbo", tipo:"pag", precio:500, cant:0.1, unidad:"kg", fecha:hoyISO()});
const out = {motor: {}, formulario: null};
for(const por of [2, 1, null, 0, -2, "mal"]){
  const rec = {id:"qa23n-r", nombre:"Receta QA23N", porciones: por, ing:[{alim:A, g:100}], pasos:["Cocer."]};
  let r; try{ r = calculaReceta(rec); }catch(e){ r = {error: e.message}; }
  const pp = r && r.porciones ? {kcalPorcion: r.nut && r.nut.kcal!=null ? r.nut.kcal / r.porciones : null, costoPorcion: r.costo!=null ? r.costo / r.porciones : null} : null;
  out.motor[String(por)] = {porcionesUsadas: r && r.porciones, kcalTotal: r && r.nut && r.nut.kcal, costoTotal: r && r.costo, costoIncompleto: r && r.costoIncompleto, ...pp};
}
// el formulario real: lo que guarda «Porciones» con −2 (misma expresión que modalReceta, línea 4091)
out.formulario = {expresion: "n($(\"#re-por\").value)||1", conMenos2: n("-2")||1, conVacio: n("")||1, conCero: n("0")||1, conTexto: n("mal")||1};
return out;
