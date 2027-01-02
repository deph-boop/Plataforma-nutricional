// esperado (a mano, antes de correr): N = incompatible en las 3 formas; C = compatible en las 3
const casos = [["maíz","choclo","N"],["choclo","maíz","N"],["maíz","elote","N"],["maíz","corn","N"],["maíz","maicena","N"],["maíz","polenta","N"],["maíz","humitas","N"],["choclo","maicena","N"],
 ["frutilla","fresa","N"],["fresa","frutillas","N"],["maní","cacahuate","N"],["maní","peanut","N"],["cerdo","chancho","N"],["palta","aguacate","N"],["durazno","melocotón","N"],["papa","patata","N"],
 ["betarraga","remolacha","N"],["camote","batata","N"],["arveja","guisante","N"],["poroto","frijoles","N"],["zapallo","calabaza","N"],["tomate","tomato","N"],["piña","ananá","N"],["plátano","banana","N"],
 ["maíz","arroz","C"],["choclo","zanahoria","C"],["papa","papaya","C"],["camote","papa","C"],["papa","camote","C"],["frutilla","frambuesa","C"],["maíz","trigo","C"],["piña","pepino","C"],
 ["maní","almendra","C"],["zapallo italiano","zapallo","Cx"],["cilantro","perejil","C"],["cerdo","pollo","C"],["poroto","lenteja","C"]];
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
