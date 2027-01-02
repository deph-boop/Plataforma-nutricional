const T = ["choclo cremoso","Choclo Cremoso","CHOCLO CREMOSO","chóclo cremóso","choclos cremosos","choclo  cremoso","choclo-cremoso","choclo cremoso.","maíz cremoso","maiz cremoso","elote cremoso","choclo estilo crema","maíz estilo crema","corn, cream style","cream-style corn",
  "sin choclo cremoso","no contiene choclo cremoso","choclo cremoso casero","pastel de choclo cremoso","choclo cremoso (choclo, sal)","choclo cremoso (choclo, leche, sal)","choclo cremoso (choclo, crema de leche)","arroz, choclo cremoso","puede contener choclo cremoso","choclo cremoso y leche"];
const R = {exChoclo:{ex:["choclo"]}, exMaiz:{ex:["maíz"]}, alLeche:{al:["leche"]}, alLecheExChoclo:{al:["leche"], ex:["choclo"]}, disChoclo:{dis:["choclo"]}, alMani:{al:["maní"]}};
const out = {}; let n = 0;
for(const t of T){ out[t] = {d: desambigua(sinTildes(t))};
  for(const [rk, o] of Object.entries(R)){ __adulto(); S.prefs.alergias = o.al || []; S.prefs.estilo = ""; S.prefs.disgustos = o.dis || [];
    S.prefs.miembros = o.ex ? [{id:"m33-m", nombre:"Integrante M33", edad:35, sexo:"M", peso:60, alergias:[], estilo:"", excluye:o.ex}] : []; sincronizaHogar(); guardar("prefs");
    const r = {};
    for(const [modo, al] of [["nombre", {nombre: t, ingredientes: "choclo, sal"}], ["lista", {nombre: "Plato M33", ingredientes: t}], ["listaArroz", {nombre: "Plato M33", ingredientes: "arroz, " + t}]]){
      const id = "m33-a" + (n++); S.alimentos = S.alimentos.concat(Object.assign({id, cat:"Otros", origen:"personal", kcal:100, prot:3, carb:20, gras:1, fib:2}, al)); guardar("alimentos");
      const rid = "m33-r" + n; __receta(rid, "Receta M33 " + n, [{alim:id, g:80}], "Almuerzo"); guardar("recetas");
      const c = compatibilidad(receta(rid)); r[modo] = (c.estado || "?") + ":" + (c.motivosEstrictos||[]).map(x=>sinTildes(x)).join("|"); }
    out[t][rk] = r; } }
// auditoría 11 (R22-AUD-13, M33a): también los PASOS de receta (R22-AUD-01: los productos se leen según lo declarado)
const PASOS = ["Agrega choclo cremoso.","Agrega el choclo cremoso.","Añade choclo cremoso y revuelve.","No agregues choclo cremoso.","No remuevas, agrega choclo cremoso.","Sirve con choclo cremoso.",
  "Mezcla hasta que quede cremoso.","Agrega choclo estilo crema.","Cubre con el choclo cremoso.","Incorpora choclos cremosos.","Vierte el CHOCLO CREMOSO.","Agrega maíz cremoso."];
const DECL = {declarado: "choclo cremoso", conComposicion: "choclo cremoso (choclo, sal)", soloChoclo: "choclo", nada: "arroz"};
const pasos = {};
for(const ps of PASOS){ pasos[ps] = {};
  for(const [dk, dv] of Object.entries(DECL)) for(const [rk, o] of Object.entries(R)){ __adulto(); S.prefs.alergias = o.al || []; S.prefs.estilo = ""; S.prefs.disgustos = o.dis || [];
    S.prefs.miembros = o.ex ? [{id:"m33-m", nombre:"Integrante M33", edad:35, sexo:"M", peso:60, alergias:[], estilo:"", excluye:o.ex}] : []; sincronizaHogar(); guardar("prefs");
    const id = "m33p-a" + (n++); S.alimentos = S.alimentos.concat({id, nombre: dv === "arroz" ? "Arroz M33" : (dv === "choclo" ? "Choclo M33" : "Choclo cremoso M33"), cat:"Otros", origen:"personal", kcal:100, prot:3, carb:20, gras:1, fib:2, ingredientes: dv}); guardar("alimentos");
    const rid = "m33p-r" + n; __receta(rid, "Receta M33 pasos " + n, [{alim:id, g:80}], "Almuerzo"); const rr = receta(rid); rr.pasos = ["Prepara los ingredientes.", ps]; guardar("recetas");
    const c = compatibilidad(rr); pasos[ps][dk + "|" + rk] = (c.estado || "?") + ":" + (c.motivosEstrictos||[]).map(x=>sinTildes(x)).join("|"); } }
return {etiquetas: out, pasos};
