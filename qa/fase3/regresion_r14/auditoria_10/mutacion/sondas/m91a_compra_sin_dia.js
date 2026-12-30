window.__prepR = () => { __adulto(); S.prefs.franjas = ["Almuerzo","Cena"]; S.prefs.alergias = []; S.prefs.miembros = []; sincronizaHogar();
  S.prefs.presupuesto = 80000; S.prefs.sinLimite = false; S.prefs.gastos = []; S.prefs.bienvenida = {hecho:true};
  __alim({id:"qa91-ar", nombre:"Arroz QA91", cat:"Cereales", kcal:360, prot:7, carb:78, gras:1}); __precio("qa91-ar", 500, 0.1);
  __alim({id:"qa91-po", nombre:"Pollo QA91", cat:"Carnes", kcal:200, prot:25, carb:0, gras:8}); __precio("qa91-po", 2000, 0.5);
  __alim({id:"qa91-le", nombre:"Lentejas QA91", cat:"Legumbres", kcal:340, prot:24, carb:60, gras:1});
  S.precios = (S.precios||[]).concat([{id:"qa91-pg1", alim:"qa91-le", tienda:"Feria", tipo:"ref", unidad:"g", cant:1000, precio:1800, fecha:"2027-01-04", hasta:"2027-01-12"},
    {id:"qa91-pg2", alim:"qa91-le", tienda:"Feria", tipo:"ref", unidad:"g", cant:5000, precio:7000, fecha:"2027-01-04", hasta:"2027-01-12"}]);
  __receta("qa91-r1", "Arroz QA91 solo", [{alim:"qa91-ar", g:100}], "Almuerzo");
  __receta("qa91-r2", "Pollo QA91 con arroz", [{alim:"qa91-po", g:150}, {alim:"qa91-ar", g:80}], "Cena");
  __receta("qa91-r3", "Lentejas QA91", [{alim:"qa91-le", g:120}], "Almuerzo");
  S.despensa = [{id:"qa91-L1", nombre:"Arroz QA91", alim:"qa91-ar", cantidad:300, unidad:"g", compra:"2027-01-04", vence:"2027-01-12", verificado:true, lugar:"despensa"},
    {id:"qa91-L2", nombre:"Pollo QA91", alim:"qa91-po", cantidad:300, unidad:"g", compra:"2027-01-04", vence:"2027-01-14", verificado:true, lugar:"refrigerador", reservadoG:100},
    {id:"qa91-S1", tipo:"sobra", nombre:"Sobra Pollo QA91", rec:"qa91-r2", porciones:2, vence:"2027-01-12", fecha:"2027-01-10", verificado:true}];
  S.plan = {}; for(let d = 0; d < 7; d++){ S.plan[d + "|Almuerzo"] = {rec: d % 2 ? "qa91-r3" : "qa91-r1", porciones:1}; S.plan[d + "|Cena"] = {rec:"qa91-r2", porciones:1}; }
  S.compras = {marcados:["qa91-po"], quitados:[], compromisos:[]};
  guardar("perfil","prefs","alimentos","precios","recetas","despensa","compras","plan"); TAB = "hoy"; SUBVISTA = null; render(); };
window.__mideR = () => { FECHA_ELEGIDA = "2027-01-13"; COMPRA_MEMO = null; VER_DATOS++;
  const c = compraEstimadaSemana(); TAB = "compras"; SUBVISTA = null; render(); const t = LISTA_ULT ? {total: Math.round(LISTA_ULT.total), sinPrecio: LISTA_ULT.sinPrecio, pendiente: LISTA_ULT.pendiente} : null;
  const txt = (document.querySelector("#vista")||{innerText:""}).innerText.replace(/\s+/g, " ");
  return {hoy: hoyISO(), lun: lunesISO(FECHA), c, t, txt: txt.slice(0, 260)}; };
