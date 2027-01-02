// R21-AUD-10 · reproducción. Esperado (escrito a mano ANTES de ejecutar). Dos semanas con recetas DISTINTAS (versiones distintas).
//  N1 todas las comidas con kcal:null y prot:null (en las dos semanas): cobertura y coberturaTitular NULL (desconocidas), ok false.
//  N2 una sola comida (lunes) desconocida, el resto conocido e idéntico: cobertura NULL, ok false.
//  N3 proteína conocida y kcal desconocidas (todas las comidas): NULL; y al revés: NULL.
//  N4 receta vacía (sin ingredientes) en la candidata: NULL (no «0 conocido»), ok false.
//  N5 dato negativo (kcal -100) o texto inválido («abc», «12abc») en un alimento: es desconocido → NULL.
//  N6 referencia completa y candidata incompleta → NULL; al revés → NULL.
//  N7 perfil protegido (sin metas; la comparación es contra la referencia): todos los alimentos con 0 kcal y 0 g CONOCIDOS → el
//     denominador es 0: NULL (no 100 %). Adulto con meta manual «0» kcal → NULL (no 100 %).
//  P1 dos semanas completas con totales sintéticos idénticos (recetas distintas): cobertura true, ok true; la adecuación clínica
//     sigue sin validar (no se afirma).
const out = {};
const al = (id, kcal, prot) => __alim({id, nombre: "Alimento " + id, cat:"Cereales", kcal, prot, carb:10, gras:5, fib:1});
const rc = (id, alim) => __receta(id, "Receta " + id, [{alim, g:100}], "Almuerzo");
const sem = (rA, rB) => { const p = {}; for(let d=0; d<7; d++) p[d+"|Almuerzo"] = {rec: d===0 && rB ? rB : rA, porciones:1}; return p; };
const vc = (a, b) => { const v = verificaCandidato({plan:a}, {plan:b}); return {cobertura: v.cobertura, coberturaTitular: v.coberturaTitular, ok: v.ok, ref: v.coberturaRef, motivos: v.motivos}; };
__adulto(); S.prefs.franjas = ["Almuerzo"]; S.prefs.alergias = []; S.prefs.miembros = []; if(typeof sincronizaHogar==="function") sincronizaHogar(); guardar("perfil","prefs");
al("q10-n1", null, null); al("q10-n2", null, null); al("q10-k1", 600, 30); al("q10-k2", 600, 30); al("q10-pk", null, 30); al("q10-kp", 600, null);
al("q10-neg", -100, 30); al("q10-abc", "abc", 30); al("q10-12abc", "12abc", 30); al("q10-z1", 0, 0); al("q10-z2", 0, 0);
["n1","n2","k1","k2","pk","kp","neg","abc","12abc","z1","z2"].forEach(x=>rc("q10r-"+x, "q10-"+x));
S.recetas = S.recetas.filter(r=>r.id!=="q10r-vac").concat({id:"q10r-vac", nombre:"Receta vacía", porciones:1, ing:[], pasos:["Nada."], franja:["Almuerzo"]});
guardar("alimentos","recetas");
out.N1 = vc(sem("q10r-n2"), sem("q10r-n1"));
out.N2 = vc(sem("q10r-k2", "q10r-n2"), sem("q10r-k1"));
out.N3 = {kcalDesc: vc(sem("q10r-pk"), sem("q10r-k1")), protDesc: vc(sem("q10r-kp"), sem("q10r-k1"))};
out.N4 = vc(sem("q10r-k2", "q10r-vac"), sem("q10r-k1"));
out.N5 = {neg: vc(sem("q10r-k2", "q10r-neg"), sem("q10r-k1")), abc: vc(sem("q10r-k2", "q10r-abc"), sem("q10r-k1")), x12: vc(sem("q10r-k2", "q10r-12abc"), sem("q10r-k1"))};
out.N6 = {candInc: vc(sem("q10r-k2", "q10r-n2"), sem("q10r-k1")), refInc: vc(sem("q10r-k2"), sem("q10r-k1", "q10r-n1"))};
out.P1 = vc(sem("q10r-k2"), sem("q10r-k1"));
// N7: perfil protegido (embarazo) y meta manual 0
S.perfil.etapa = "embarazo"; guardar("perfil"); out.N7prot = Object.assign(vc(sem("q10r-z2"), sem("q10r-z1")), {seguro: metas().seguro});
S.perfil.etapa = ""; S.perfil.kcalManual = "0"; S.perfil.protManual = "0"; guardar("perfil"); out.N7meta0 = Object.assign(vc(sem("q10r-k2"), sem("q10r-k1")), {kcal: metas().kcal, prot: metas().prot});
S.perfil.kcalManual = null; S.perfil.protManual = null; guardar("perfil");
// estados separados del plan vigente: plan con kcal desconocidas
S.plan = sem("q10r-n2"); guardar("plan"); try{ revalidaPlan("qa"); }catch(e){}
try{ const e = estadoPlanActual(); out.estados = {estado: e.estado, estadosPlan: e.estadosPlan}; }catch(e){ out.estadosErr = String(e.message); }
return out;
