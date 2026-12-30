// R22-AUD-02 y R22-AUD-03 · reproducción (esperado escrito ANTES de ejecutar).
// 02 (montaje del auditor): receta r = 100 g de arroz, 1 porción; lote L de base 200 g; A corrige a 100 g y B a 150 g (sin conexión);
//    A registra 100 g para «0|Almuerzo» y B 100 g para «0|Cena»; fecha 2027-01-04; rv = versionReceta(r); sv = versionComida({rec:"r",
//    porciones:1}); coc distintos; unión en los dos órdenes. Observado por el auditor: usosPlanLote → almuerzo 100, cena 0, disputa 100;
//    porcionesCocinadas → almuerzo 1 y cena 1 (también después de confirmar saldo 0 con corrigeCantidadLote).
//    Esperado tras la corrección: porcionesCocinadas almuerzo 1, cena 0; disputa 100 conservada; igual en los dos órdenes.
// 03 (montaje del auditor): lote 100 g; registraConsumo(l, 10) → saldo 90; planUsos[ev] = {f, ref:"0|Almuerzo", rec:"r", rv, sv, coc:"A",
//    por:1, g:100}. Observado: se acreditan 100 g y porciones 1. Esperado: nunca más de 10 g (o 0 hasta reconciliar), saldo 90,
//    porciones ≤ 0,1, y la inconsistencia visible.
const AR = "qa22-arroz", F0 = "2027-01-04";
S.alimentos = S.alimentos.filter(a=>a.id!==AR).concat([{id:AR, nombre:"Arroz QA22", cat:"Cereales", kcal:360, prot:7, carb:78, gras:1}]);
S.recetas = S.recetas.filter(r=>r.id!=="r").concat([{id:"r", nombre:"Arroz QA22", porciones:1, ing:[{alim:AR, g:100}], pasos:["Cocer."]}]); guardar("alimentos","recetas");
const r = receta("r"), rv = versionReceta(r), sv = versionComida({rec:"r", porciones:1});
const lote = g => ({id:"L", nombre:"Lote L", alim:AR, cantidad:g, unidad:"g", fecha:"2027-01-01", compra:"2027-01-01", verificado:true, lugar:"despensa"});
const cp = x => JSON.parse(JSON.stringify(x));
const usa = (x, g, ref, coc) => { const ev = registraConsumo(x, g); x.planUsos = x.planUsos || {}; x.planUsos[ev] = {f:F0, ref, rec:"r", rv, sv, coc, por:1, g}; return ev; };
// corrección como la hace el formulario de la despensa (línea 9628 de aafe390): corrigeCantidadLote y luego quita revisarCantidad,
// versionesCantidad y revisarHistorial
const corrige = (x, c) => { const d = Object.assign(cp(x), {cantidad: c}); corrigeCantidadLote(x, d); delete d.revisarCantidad; delete d.versionesCantidad; delete d.revisarHistorial; if(n(d.cantidad) > 0) delete d.agotado; return d; };
const mira = x => { S.despensa = [x]; COMPRA_MEMO = null; const pc = porcionesCocinadas(), us = usosPlanLote(x);
  return {saldo: x.cantidad, almuerzo: pc[F0+"|0|Almuerzo|r|"+rv+"|"+sv] ?? null, cena: pc[F0+"|0|Cena|r|"+rv+"|"+sv] ?? null,
    usos: us.map(u=>({ref:u.ref, g:u.g, disputa:u.disputa, sinEvento:u.sinEvento})), disputaG: disputaLoteG(x), cocinadoPlan: cocinadoPlanDe(AR)}; };
const out = {};
// 02
const L0 = lote(200), A = corrige(cp(L0), 100), B = corrige(cp(L0), 150);
usa(A, 100, "0|Almuerzo", "cocA"); usa(B, 100, "0|Cena", "cocB");
const AB = uneVersiones("despensa", "l:L", cp(A), cp(B)), BA = uneVersiones("despensa", "l:L", cp(B), cp(A));
out.d02_AB = mira(cp(AB)); out.d02_BA = mira(cp(BA));
const conf = corrige(cp(AB), 0); out.d02_confirma0 = mira(cp(conf));
out.d02_esperado = {almuerzo: 1, cena: 0, disputa: "100 g (abierta) o la disputa cerrada que limita a 100 g", saldo: "la del lote"};
out.d02_ok = [out.d02_AB, out.d02_BA, out.d02_confirma0].every(m=>m.almuerzo===1 && (m.cena===0 || m.cena==null));
// 03
const L3 = lote(100); const ev = registraConsumo(L3, 10); L3.planUsos = {[ev]: {f:F0, ref:"0|Almuerzo", rec:"r", rv, sv, coc:"A", por:1, g:100}};
out.d03 = mira(cp(L3)); out.d03_esperado = {saldo: 90, acreditadoMax: 10, porcionesMax: 0.1};
out.d03_ok = out.d03.saldo===90 && out.d03.usos.every(u=>u.g <= 10 + 1e-9) && !(out.d03.almuerzo > 0.1 + 1e-9);
// 03 controles: 10 g → 10; 100 g → 100
{ const x = lote(100); usa(x, 10, "0|Almuerzo", "c1"); out.d03_c10 = mira(cp(x)); }
{ const x = lote(100); usa(x, 100, "0|Almuerzo", "c2"); out.d03_c100 = mira(cp(x)); }
return out;
