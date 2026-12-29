// R21-AUD-09 · reproducción. Esperado (escrito a mano ANTES de ejecutar). Receta sintética R1: 1 porción = 1.000 kcal y 80 g de
// proteína (alimento QA de 1.000 kcal/80 g por 100 g, 100 g por porción). Siete días, almuerzo con R1. Plan A {porciones:1,
// ajuste:1}; plan B {porciones:1, ajuste:0.25} (la persona con metas come la cuarta parte).
//  N1 versionPlan(A) ≠ versionPlan(B); verificaCandidato(B, A) detecta la reducción: cobertura false (no null), ok false,
//     coberturaRef "referencia_independiente"; lo que come la persona baja de 1.000/80 a 250/20 por día (75 % menos).
//  N2 porciones 1 → 0 y 0 → 1: versiones distintas.
//  N3 comida individual reasignada de un integrante a otro (para m1 → m2): versiones distintas.
//  N4 la receta cambia manteniendo su id (100 g → 50 g): versiones distintas.
//  N5 individual true ↔ false: versiones distintas.
//  P1 reordenar las claves de cada comida (mismo significado) y escribir «1» en vez de 1: MISMA versión; marcar la comida como
//     fijada (fijo) tampoco cambia la versión (no cambia lo que se come).
//  P2 dos planes realmente iguales (copias independientes) → misma versión; verificaCandidato(A, copia de A) → «es la referencia»
//     (cobertura null), no un falso «mantenida».
const out = {};
__adulto(); S.prefs.franjas = ["Almuerzo"]; S.prefs.alergias = []; S.prefs.miembros = []; if(typeof sincronizaHogar==="function") sincronizaHogar(); guardar("perfil","prefs");
__alim({id:"qa21-k9", nombre:"Alimento QA21 nueve", cat:"Cereales", kcal:1000, prot:80, carb:10, gras:10, fib:1});
__receta("qa21-r9", "Receta QA21 nueve", [{alim:"qa21-k9", g:100}], "Almuerzo"); guardar("alimentos","recetas");
const semana = sl => { const p = {}; for(let d=0; d<7; d++) p[d+"|Almuerzo"] = Object.assign({}, sl); return p; };
const A = semana({rec:"qa21-r9", porciones:1, ajuste:1}), B = semana({rec:"qa21-r9", porciones:1, ajuste:0.25});
out.vA = versionPlan(A); out.vB = versionPlan(B);
const vc = verificaCandidato({plan:B}, {plan:A}); out.N1 = {cobertura: vc.cobertura, coberturaTitular: vc.coberturaTitular, ok: vc.ok, ref: vc.coberturaRef, nutB: vc.nut[0], parteA: partePersona(A["0|Almuerzo"], "Almuerzo"), parteB: partePersona(B["0|Almuerzo"], "Almuerzo")};
out.N2 = {v1: versionPlan(semana({rec:"qa21-r9", porciones:1})), v0: versionPlan(semana({rec:"qa21-r9", porciones:0}))};
out.N3 = {m1: versionPlan(semana({rec:"qa21-r9", porciones:1, individual:true, para:"qa21-m1"})), m2: versionPlan(semana({rec:"qa21-r9", porciones:1, individual:true, para:"qa21-m2"}))};
{ const P = semana({rec:"qa21-r9", porciones:1}), v100 = versionPlan(P); receta("qa21-r9").ing[0].g = 50; const v50 = versionPlan(P); receta("qa21-r9").ing[0].g = 100; out.N4 = {v100, v50}; }
out.N5 = {ind: versionPlan(semana({rec:"qa21-r9", porciones:1, individual:true})), com: versionPlan(semana({rec:"qa21-r9", porciones:1}))};
out.P1 = {a: versionPlan(semana({rec:"qa21-r9", porciones:1, ajuste:0.5})), b: versionPlan(semana({ajuste:0.5, porciones:"1", rec:"qa21-r9"})), fijo: versionPlan(semana({rec:"qa21-r9", porciones:1, ajuste:0.5, fijo:true}))};
{ const C = JSON.parse(JSON.stringify(A)); const v = verificaCandidato({plan:A}, {plan:C}); out.P2 = {iguales: versionPlan(A)===versionPlan(C), cobertura: v.cobertura, ref: v.coberturaRef, ok: v.ok}; }
return out;
