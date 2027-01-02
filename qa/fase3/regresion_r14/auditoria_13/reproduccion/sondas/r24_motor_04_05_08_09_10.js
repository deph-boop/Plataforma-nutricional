// Sonda R24-AUD-04, 05, 08, 09 y 10 (auditoría 13): motor real en Chromium, datos sintéticos; montajes del mandato, tal cual.
// Lo esperado (a mano, del mandato) va en cada bloque como «esperado»; lo observado se guarda sin interpretar.
const cp = x => JSON.parse(JSON.stringify(x)), out = {};
// ── R24-04 · peso de nacimiento en conflicto reacreditado por incG
{ const A0 = "qa24-a"; S.alimentos = S.alimentos.filter(a=>a.id!==A0).concat([{id:A0, nombre:"Huevo QA24", cat:"Otros", kcal:143, prot:12.6, carb:0.7, gras:9.5, gramosPorUnidad:100}]);
  S.recetas = S.recetas.filter(r=>r.id!=="qa24-rh").concat([{id:"qa24-rh", nombre:"Huevo QA24 cocido", porciones:1, ing:[{alim:A0, g:100}], pasos:["Cocer."]}]); guardar("alimentos","recetas");
  const L = {id:"l", nombre:"Lote l", alim:A0, cantidad:3, unidad:"un", base:{ep:"B", c:3}, consumos:{}, fecha:"2027-01-01", compra:"2027-01-01", verificado:true, lugar:"despensa"};
  const e = registraConsumo(L, 1); L.planUsos = {[e]: {f:"2027-01-04", ref:"0|Almuerzo", g:100}};
  const A = cp(L); A.factorEv = Object.assign({}, A.factorEv, {[e]:100}); const B = cp(L); B.factorEv = Object.assign({}, B.factorEv, {[e]:200});
  const d = Object.assign(cp(A), {cantidad:2}); const r = corrigeCantidadLote(A, d); const C = (r && typeof r==="object") ? r : d;
  const mira = x => { COMPRA_MEMO = null; const u = usosPlanLote(cp(x)); const ge = gramosEventos(cp(x)); return {factorEv: (x.factorEv||{})[e], incG: ((x.base||{}).incG||{})[e] ?? null,
    gramosEvento: ge.has(e) ? ge.get(e) : "ausente", acreditado: u.reduce((s, y)=>s + y.g, 0), sinCantidad: u.reduce((s, y)=>s + y.sinCantidad, 0)}; };
  out.r04 = {esperado: "factorEv null, gramosEvento null, acreditado 0, sinCantidad 100 en C·B y B·C; control A·A 100 acreditado",
    CB: mira(uneLote(cp(C), cp(B))), BC: mira(uneLote(cp(B), cp(C))), C: mira(C), AA: mira(uneLote(cp(A), cp(A)))}; }
// ── R24-05 · tienda desactivada en otra pestaña (mismo almacenamiento, sin evento storage procesado)
{ S.tiendas = [{id:"t", nombre:"Jumbo", ok:true}]; ALM.set("tiendas", S.tiendas); vioPestana("tiendas", ALM.raw("tiendas"));
  const c0 = contextoDecision(); localStorage.setItem(claveLocal("tiendas"), JSON.stringify([{id:"t", nombre:"Jumbo", ok:false}]));
  const v = revalidaContexto(c0); out.r05 = {esperado: "revalidaContexto {ok:false} y tiendaOk(Jumbo) false", revalida: v, tiendaOk: tiendaOk("Jumbo"), almacenado: ALM.get("tiendas")};
  S.tiendas = [{id:"t", nombre:"Jumbo", ok:true}]; ALM.set("tiendas", S.tiendas); vioPestana("tiendas", ALM.raw("tiendas")); }
// ── R24-08 · porciones inválidas en Mis recetas
{ const AR = "qa24-arroz"; S.alimentos = S.alimentos.filter(a=>a.id!==AR).concat([{id:AR, nombre:"Arroz QA24", cat:"Cereales", kcal:100, prot:10, carb:20, gras:1, fib:1, sod:1}]);
  S.precios = (S.precios||[]).filter(p=>p.alim!==AR).concat([{id:"qa24-p", alim:AR, tienda:"Jumbo", precio:500, cant:100, unidad:"g", tipo:"ref", fecha: hoyISO()}]); guardar("alimentos","precios");
  const res = {}; for(const [k, v] of Object.entries({uno:1, dos:2, menos2:-2, cero:0, nulo:null, vacio:"", mal:"mal", nan:NaN, inf:Infinity, coma:"1,5"})){
    const rec = {id:"qa24-r-" + k, nombre:"QA24 " + k, porciones:v, ing:[{alim:AR, g:100}], pasos:["Cocer."]}; S.recetas = S.recetas.filter(r=>r.id!==rec.id).concat([rec]); guardar("recetas");
    const c = calculaReceta(rec, 1); res[k] = {kcal: c.porPorcion ? c.porPorcion.kcal : null, prot: c.porPorcion ? c.porPorcion.prot : null, costoPorcion: c.costoPorcion, costoIncompleto: c.costoIncompleto, falta: (c.nut||{}).falta, peso: c.pesoPorcion, entra: puedeEntrarAlPlan(rec.id)}; }
  out.r08 = {esperado: "uno 100 kcal/$500; dos 50/$250; menos2, cero, nulo, vacio, mal, nan, inf: sin cálculo efectivo y fuera del plan; coma 1,5 válido", res}; }
// ── R24-09 · ingrediente eliminado
{ const AR = "qa24-arroz"; const rec = {id:"qa24-r9", nombre:"QA24 eliminado", porciones:1, ing:[{alim:AR, g:100}, {alim:"noexiste", g:100}], pasos:["Cocer."]};
  S.recetas = S.recetas.filter(r=>r.id!==rec.id).concat([rec]); guardar("recetas"); const c = calculaReceta(rec, null);
  const ctl = calculaReceta({id:"x", nombre:"ctl", porciones:1, ing:[{alim:AR, g:100}]}, null);
  out.r09 = {esperado: "falta con las 6 dimensiones, costo exacto null, entra false o no factible; control solo arroz exacto (falta [])", falta: c.nut.falta, kcal: c.nut.kcal, faltan: c.faltan, monto: c.monto, costoIncompleto: c.costoIncompleto, entra: puedeEntrarAlPlan(rec.id), controlFalta: ctl.nut.falta, controlKcal: ctl.nut.kcal}; }
// ── R24-10 · compartir receta con proteína desconocida
{ const AP = "qa24-arrozp"; S.alimentos = S.alimentos.filter(a=>a.id!==AP).concat([{id:AP, nombre:"Arroz QA24P", cat:"Cereales", kcal:100, prot:null, carb:20, gras:1}]); guardar("alimentos");
  const t = textoReceta({nombre:"QA", porciones:1, ing:[{alim:AP, g:100}]});
  out.r10 = {esperado: "no dice «0 g de proteína»: «proteína sin dato» o equivalente", linea: t.split("\n")[1], texto: t.slice(0, 400)}; }
return out;
