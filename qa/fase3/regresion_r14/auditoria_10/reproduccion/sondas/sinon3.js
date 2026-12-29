// esperado (a mano, antes de correr): N = incompatible en las 3 formas; C = compatible en las 3
const casos = [["aguacate","palta","N"],["melocotón","durazno","N"],["guisante","arvejas","N"],["batata","camote","N"],["calabacín","zapallo italiano","N"],["Maíz","choclo","N"],["MAÍZ","Choclo","N"],["maices","choclo","N"],["choclos","maíz","N"],
 ["huevo","egg","N"],["leche","milk","N"],["soya","soja","N"],["trigo","wheat","N"],["sésamo","ajonjolí","N"],["huevos","huevo","N"],["nueces","nuez","N"],["camarón","camarones","N"],
 ["maíz tostado","choclo","Cx"],["harina de maíz","maicena","N"],["aguacate","pera","C"],["batata","papa","C"],["leche","coco","C"],["huevo","eggplant","C"],["soya","soyuz","C"]];
const out = []; let n = 0;
for(const [r, food, esp] of casos){ const fila = {r, food, esp};
  for(const tipo of ["al","ex","dis"]){ __adulto(); S.prefs.alergias = tipo==="al" ? [r] : []; S.prefs.disgustos = tipo==="dis" ? [r] : []; S.prefs.estilo = "";
    S.prefs.miembros = tipo==="ex" ? [{id:"sn-m", nombre:"Integrante SN", edad:35, sexo:"M", peso:60, alergias:[], estilo:"", excluye:[r]}] : []; sincronizaHogar(); guardar("prefs");
    const id = "sn-a" + (n++); S.alimentos = S.alimentos.concat({id, nombre: "Plato SN " + n, cat:"Otros", origen:"personal", ingredientes: food + ", sal", kcal:100, prot:3, carb:20, gras:1, fib:2}); guardar("alimentos");
    const rid = "sn-r" + n; __receta(rid, "Receta SN " + n, [{alim:id, g:80}], "Almuerzo"); guardar("recetas");
    fila[tipo] = compatibilidad(receta(rid)).estado; }
  if(esp==="Cx"){ fila.ok = fila.al!=="compatible" && fila.ex==="compatible" && fila.dis==="compatible"; out.push(fila); continue; }
  fila.ok = esp==="N" ? ["al","ex","dis"].every(t=>fila[t]==="incompatible") : ["al","ex","dis"].every(t=>fila[t]==="compatible");
  out.push(fila); }
return {fallan: out.filter(x=>!x.ok).length, total: out.length, out};
