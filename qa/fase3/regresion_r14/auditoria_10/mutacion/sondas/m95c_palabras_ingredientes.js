const cand = ["avellana","almendra","coco","avena","soya","tigre","caju","cajú","maravilla","nuez","arroz","quinoa","macadamia","pistacho","castaña","sesamo","chufa","cañamo","alpiste","linaza","marañon","marañón","espelta","kamut","amaranto","sorgo","mijo","tigernut"];
const simples = {}; cand.forEach(w=>simples[w] = palabraSimple(w));
__h21({al:["leche"]});
const mk = (x) => { const idA = "qa95-bx-" + x, idR = "qa95-ar";
  S.alimentos = S.alimentos.filter(z=>z.id!==idA && z.id!==idR).concat([{id:idA, nombre:"Bebida de " + x + " QA95", cat:"Bebidas", origen:"personal", ingredientes: x + ", agua", kcal:40, prot:1, carb:5, gras:2, fib:0},
    {id:idR, nombre:"Arroz QA95", cat:"Cereales", kcal:360, prot:7, carb:78, gras:1}]);
  __receta("qa95-rA-" + x, "Postre A QA95 " + x, [{alim:idA, g:200}, {alim:idR, g:60}], "Almuerzo"); receta("qa95-rA-" + x).pasos = ["Cocer el arroz.", "Agregar la leche de " + x + " y revolver."];
  __receta("qa95-rB-" + x, "Postre B QA95 " + x, [{alim:idR, g:60}], "Almuerzo"); receta("qa95-rB-" + x).pasos = ["Cocer el arroz.", "Agregar la leche de " + x + " y revolver."];
  guardar("alimentos","recetas"); const cA = compatibilidad(receta("qa95-rA-" + x)), cB = compatibilidad(receta("qa95-rB-" + x));
  return {A: cA.estado, B: cB.estado, mB: (cB.motivos||[]).join(" | ").slice(0, 160)}; };
const out = {}; ["avellana","macadamia","tigre","chufa","espelta"].forEach(x=>{ out[x] = mk(x); });
return {simples, out, ingSize: typeof INGW_MEMO!=="undefined" ? INGW_MEMO.size : null};
