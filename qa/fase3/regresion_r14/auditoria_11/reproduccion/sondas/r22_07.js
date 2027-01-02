// R22-AUD-07 · reproducción (esperado escrito ANTES de ejecutar).
// Montaje del auditor: arroz 100 g con 1.000 kcal / 80 g de proteína / $500, más zanahoria 100 g con kcal y proteína null.
// Observado: textoDiarioSemanal dice «80 g proteína · 1.000 kcal» y «Total del día…» sin aviso de nutrientes. Esperado: «≥ 80 g» y
// «≥ 1.000 kcal» (o «sin dato»), por dimensión, con el aviso; sin % exactos ni metas para perfiles protegidos. Controles: datos
// completos (sin «≥»); kcal conocidas y proteína desconocida y al revés; las dos null; un 0 real (no es «sin dato»).
const A = "qa22-ar7", Z = "qa22-za7";
const prep = (za) => { __adulto(); S.prefs.franjas = ["Almuerzo"]; S.prefs.alergias = []; S.prefs.miembros = []; sincronizaHogar(); S.prefs.presupuesto = 40000; S.prefs.sinLimite = false;
  S.alimentos = S.alimentos.filter(x=>x.id!==A && x.id!==Z).concat({id:A, nombre:"Arroz QA22", cat:"Cereales", kcal:1000, prot:80, carb:10, gras:1}, Object.assign({id:Z, nombre:"Zanahoria QA22", cat:"Verduras", carb:10, gras:0.2}, za));
  S.precios = S.precios.filter(p=>p.alim!==A).concat({id:"qa22-p7", alim:A, tienda:"Jumbo", tipo:"pag", precio:500, cant:0.1, unidad:"kg", fecha:hoyISO()});
  S.recetas = S.recetas.filter(r=>r.id!=="qa22-r7").concat({id:"qa22-r7", nombre:"Arroz con zanahoria QA22", porciones:1, ing:[{alim:A, g:100}, {alim:Z, g:100}], pasos:["Cocer."], franja:["Almuerzo"]});
  S.plan = {"0|Almuerzo": {rec:"qa22-r7", porciones:1}}; S.despensa = []; guardar("perfil","prefs","alimentos","precios","recetas","plan","despensa"); COMPRA_MEMO = null; };
const linea = za => { prep(za); const sem = DIAS.map((_,d)=>diaDS(d)); const t = textoDiarioSemanal(sem[0], sem, metas(), null).split("\n");
  return {comida: t.find(l=>/proteína · /.test(l) && /^\s/.test(l)) || null, total: t.find(l=>/^Total del día/.test(l)) || null, lunes: t.find(l=>/^Lunes:/.test(l)) || null, aviso: t.some(l=>/≥|sin dato/.test(l))}; };
return {
  auditor_nulls: Object.assign(linea({kcal:null, prot:null}), {esperado: "«≥ 80 g» y «≥ 1.000 kcal» o «sin dato», con aviso"}),
  completo: Object.assign(linea({kcal:41, prot:1}), {esperado: "81 g · 1.041 kcal sin «≥»"}),
  kcalSi_protNo: Object.assign(linea({kcal:41, prot:null}), {esperado: "≥ 80 g proteína; 1.041 kcal exactas"}),
  kcalNo_protSi: Object.assign(linea({kcal:null, prot:1}), {esperado: "81 g; ≥ 1.000 kcal"}),
  cero_real: Object.assign(linea({kcal:0, prot:0}), {esperado: "80 g · 1.000 kcal exactos (0 real no es desconocido)"}) };
