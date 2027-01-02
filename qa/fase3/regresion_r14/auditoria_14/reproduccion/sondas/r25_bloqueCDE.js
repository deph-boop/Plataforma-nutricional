// Sonda R25-AUD-05/06/07 (C), 12 (D) y 08 (E) sobre la base: motor real en Chromium, datos sintéticos; lo esperado escrito a mano.
const RD = Date.now.bind(Date); let T = null; Date.now = () => T==null ? RD() : T;
const AR = "qa25-ar", R = "qa25-r", out = {};
const base = () => { __adulto(); S.prefs.franjas = ["Almuerzo"]; S.prefs.alergias = []; S.prefs.miembros = []; sincronizaHogar();
  S.prefs.presupuesto = 80000; S.prefs.sinLimite = false; S.despensa = []; S.registro = [];
  S.alimentos = S.alimentos.filter(x=>x.id!==AR).concat({id:AR, nombre:"Arroz QA25", cat:"Cereales", kcal:100, prot:10, carb:20, gras:1, fib:1, sod:1, micro:{ca:40}});
  S.precios = S.precios.filter(p=>p.alim!==AR).concat({id:"qa25-p", alim:AR, tienda:"Jumbo", tipo:"pag", precio:200, cant:100, unidad:"g", fecha: hoyISO()});
  guardar("perfil","prefs","alimentos","precios","despensa","registro"); COMPRA_MEMO = null; };
const receta1 = ing => { S.recetas = S.recetas.filter(r=>r.id!==R).concat({id:R, nombre:"Arroz QA25 receta", porciones:1, ing, pasos:["Cocer."], franja:["Almuerzo"]}); guardar("recetas"); };
const plan1 = por => { S.plan = {"0|Almuerzo": {rec:R, porciones: por}}; guardar("plan"); COMPRA_MEMO = null; };
const J = x => JSON.parse(JSON.stringify(x));
// ── R25-05 porciones de DESTINO (las elegidas en el plan)
base(); receta1([{alim:AR, g:100}]);
out.r25_05 = {esperado: "−2, 0, null, «mal»: nada exacto (ni kcal ni $ inventados), el espacio queda por revisar o fuera; 1,25: 125 kcal y $250 proporcional", casos: {}};
for(const por of [-2, 0, null, "mal", 1.25]){ plan1(por); const s = S.plan["0|Almuerzo"], c = calculaReceta(receta(R), por);
  const f = filtraPlanSeguro(S.plan, "qa25"); const caja = cajaSlotM(s, "0|Almuerzo"); const comp = compraEstimadaSemana();
  out.r25_05.casos[String(por)] = {kcal: c.nut.kcal, falta: c.nut.falta, costo: c.costo, monto: J(c.monto), enPlan: !!f.plan["0|Almuerzo"], caja: J(caja), compraTotal: comp && comp.total, compraTotalMonto: comp && J(comp.monto || null)}; }
// ── R25-06 composición vacía, cantidad negativa y micros con un ingrediente inexistente
base(); receta1([]); { const c = calculaReceta(receta(R), null); out.r25_06_vacia = {monto: J(c.monto), pesoFinal: c.pesoFinal, costoIncompleto: c.costoIncompleto, falta: c.nut.falta, entra: puedeEntrarAlPlan(R),
  esperado: "costo y peso desconocidos (null), no «$0 exacto», no entra como completa"}; }
receta1([{alim:AR, g:-10}]); { const c = calculaReceta(receta(R), null); out.r25_06_negativa = {pesoFinal: c.pesoFinal, pesoIncompleto: c.pesoIncompleto, esperado: "ningún peso negativo; peso exacto null"}; }
receta1([{alim:AR, g:100}, {alim:"qa25-no-existe", g:100}]); plan1(1); { const m = microsSemana(), g = gruposSemana();
  out.r25_06_micros = {micros: J(m), grupos: J(g), esperado: "calcio ≥40 con falta de calcio marcada; grupos con parte desconocida"}; }
// ── R25-07 estadísticas de un perfil protegido (15 años)
base(); S.perfil.edad = 15; guardar("perfil"); receta1([{alim:AR, g:400}]); plan1(1);
{ const h = String(vistaEstadisticas()); out.r25_07 = {seguro: metas().seguro, kcal: metas().kcal, adultos: /adultos/i.test(h), porcentaje: /\d+\s*%/.test(h), oms: /OMS/.test(h),
  muestra: (h.match(/Calcio[^<]{0,80}/) || [""])[0], esperado: "sin comparación con metas de adulto (% / barras / límite OMS) para un perfil protegido"}; }
// ── R25-12 mismo evento con vínculos distintos en dos copias
base(); S.alimentos = S.alimentos.map(a=>a.id===AR ? Object.assign({}, a, {gramosPorUnidad:100}) : a); guardar("alimentos");
{ const A = {id:"qa25-l", alim:AR, cantidad:3, unidad:"un", base:{ep:"B", c:3}, consumos:{}, planUsos:{}};
  const e = registraConsumo(A, 1); A.planUsos[e] = {f:"2027-01-04", ref:"0|Almuerzo", g:100};
  const B = J(A); B.planUsos[e].ref = "0|Cena";
  const ab = uneVersiones("despensa", "i:qa25-l", J(A), J(B)), ba = uneVersiones("despensa", "i:qa25-l", J(B), J(A));
  const v = x => { const y = x && (x.v || x.valor || x); return {usos: J(usosPlanLote(y)), planUsos: J(y.planUsos), conflicto: J(y.conflicto || y.disputa || null)}; };
  out.r25_12 = {evento: e, ab: v(ab), ba: v(ba), esperado: "los dos órdenes dan lo mismo y ninguna comida queda cubierta de forma confirmada (conflicto)"}; }
// ── R25-08 oferta vencida (reloj fijo 2027-04-01 12:00 Chile)
T = Date.parse("2027-04-01T15:00:00Z"); HOY_MEMO = {min: NaN, v: ""};
base(); S.precios = S.precios.filter(p=>p.alim!==AR).concat({id:"p", alim:AR, tienda:"Jumbo", tipo:"pag", precio:200, cant:100, unidad:"g", fecha:"2027-03-31"});
receta1([{alim:AR, g:400}]); S.plan = {}; for(let d=0; d<7; d++) S.plan[d + "|Almuerzo"] = {rec:R, porciones:1}; guardar("plan","precios"); COMPRA_MEMO = null;
const sinOferta = compraEstimadaSemana();
const of = o => Object.assign({id:"o", alim:AR, tienda:"Jumbo", tipo:"ref", precio:5000, cant:5, unidad:"kg", fecha:"2027-03-31", oferta:true, hasta:"2027-03-31"}, o);
const conOf = o => { S.precios = S.precios.filter(p=>p.id!=="o").concat(of(o)); guardar("precios"); COMPRA_MEMO = null; const c = compraEstimadaSemana(); const op = opcionesCompra(AR, 2800); return {total: c.total, uso: c.uso, opcion: J((op && (op[0] || op.mejor)) || op)}; };
out.r25_08 = {hoy: hoyISO(), sinOferta: {total: sinOferta.total, uso: sinOferta.uso},
  vencida: conOf({}), hastaMal: conOf({hasta:"mal"}), futura: conOf({fecha:"2027-04-02", hasta:"2027-04-03"}), hastaNull: conOf({hasta:null}), condicion: conOf({hasta:"2027-04-30", condicion:"tarjeta", condicionVerificada:false}),
  esperado: "vencida, «mal», futura y condicionada sin verificar no se usan: total 5.600 (uso 2.800); hasta null: no se asume vigente"};
T = null; HOY_MEMO = {min: NaN, v: ""};
return out;
