// R22-AUD-05 y R22-AUD-06 · reproducción (esperado escrito ANTES de ejecutar).
// 05 (montaje del auditor): presupuesto=null, sinLimite=false, presMeses={}. maxSemanaUI → sin_dato, pero textoResumenPlan dice
//    «elegiste «Sin límite»» y muestra la pastilla «sin límite». Esperado: ninguna vista dice «sin límite»; todas «Presupuesto sin
//    configurar» (Semana, Inicio, Presupuesto, informe y alternativas). Se prueba con el resumen guardado de AHORA y con uno guardado
//    sin «maximo» (copia anterior), que es como el resumen puede decir «sin límite» cuando el estado actual es «sin configurar».
//    Controles: «Sin límite» elegido → sí dice sin límite; 0 → máximo $0. (Caso 40.000/30.000/8.000/5.000: AUD9B.14a/b.)
// 06 (montaje del auditor): con una excepción SOLO en sinPrecioPlan(), textoResumenPlan muestra «Esta semana: $500» / «Pagas hoy: $500»
//    del resumen guardado. Esperado: «no se pudo recalcular» y ningún importe actual que no se haya probado; total actual null.
const AR = "qa22-ar5";
const prep = o => { __adulto(); S.prefs.franjas = ["Almuerzo"]; S.prefs.alergias = []; S.prefs.miembros = []; sincronizaHogar(); S.prefs.bienvenida = {hecho:true};
  S.prefs.presupuesto = o.pres; S.prefs.sinLimite = !!o.sinLimite; S.prefs.presMeses = {}; delete S.prefs.presOrigen; S.prefs.reserva = o.reserva==null ? null : o.reserva;
  S.prefs.gastos = o.gastos || []; S.compras = {marcados:[], quitados:[], compromisos: o.compromisos || []};
  S.alimentos = S.alimentos.filter(x=>x.id!==AR).concat({id:AR, nombre:"Arroz QA22", cat:"Cereales", kcal:360, prot:7, carb:78, gras:1});
  S.precios = S.precios.filter(p=>p.alim!==AR).concat({id:"qa22-p5", alim:AR, tienda:"Jumbo", tipo:"pag", precio:500, cant:0.1, unidad:"kg", fecha:hoyISO()});
  S.recetas = S.recetas.filter(r=>r.id!=="qa22-r5").concat({id:"qa22-r5", nombre:"Arroz QA22 cinco", porciones:1, ing:[{alim:AR, g:100}], pasos:["Cocer."], franja:["Almuerzo"]});
  S.plan = {"0|Almuerzo": {rec:"qa22-r5", porciones:1, auto:true}}; S.despensa = [];
  guardar("perfil","prefs","alimentos","precios","recetas","plan","compras","despensa"); COMPRA_MEMO = null; revalidaPlan("qa22"); };
const txt = h => { const d = document.createElement("div"); d.innerHTML = h; return d.textContent.replace(/\s+/g, " ").trim(); };
const vistas = () => { const o = {}; for(const [nm, f] of [["semana", ()=>vistaSemana()], ["inicio", ()=>vistaInicio()], ["presupuesto", ()=>vistaPresupuesto()], ["informe", ()=>vistaEstadisticas()]]){
    try{ const t = txt(f()); const m = t.match(/.{0,50}sin l[ií]mite.{0,30}/ig) || []; o[nm] = {sinLimite: m.length > 0, sinConfigurar: /sin configurar/i.test(t), dondeSinLimite: m.slice(0, 3)}; }catch(e){ o[nm] = {error: String(e.message)}; } }
  try{ const e = estadoAlternativa(S.prefs.ultimoPlan, 500, 0, S.plan); o.alternativa = {estado: e.estado, compra: e.compra || null, texto: txt(pastillaAlternativa(e))}; }catch(e){ o.alternativa = {error: String(e.message)}; }
  return o; };
const out = {};
prep({pres: null}); out.d05_maxUI = maxSemanaUI(); out.d05_resumenAhora = {maximo: S.prefs.ultimoPlan.maximo, sinLimite: S.prefs.ultimoPlan.sinLimite, maxEstado: S.prefs.ultimoPlan.maxEstado};
{ const t = txt(textoResumenPlan(S.prefs.ultimoPlan)); out.d05_tarjetaAhora = {sinLimite: /sin l[ií]mite/i.test(t), sinConfigurar: /sin configurar/i.test(t), trozo: (t.match(/Esta semana:[^·]*·[^·]*/)||[""])[0]}; }
{ const u = Object.assign({}, S.prefs.ultimoPlan); delete u.maximo; delete u.sinLimite; delete u.maxEstado; const t = txt(textoResumenPlan(u));
  out.d05_tarjetaCopiaAnterior = {sinLimite: /sin l[ií]mite/i.test(t), sinConfigurar: /sin configurar/i.test(t), trozo: (t.match(/Esta semana:[^·]*·[^·]*/)||[""])[0]}; }
{ const u = Object.assign({}, S.prefs.ultimoPlan, {maximo: null, sinLimite: true}); const t = txt(textoResumenPlan(u));
  out.d05_tarjetaGuardadaSinLimite = {sinLimite: /sin l[ií]mite/i.test(t), sinConfigurar: /sin configurar/i.test(t), trozo: (t.match(/Esta semana:[^·]*·[^·]*/)||[""])[0]}; }
out.d05_vistas = vistas();
prep({pres: null, sinLimite: true}); out.c05_sinLimiteElegido = {maxUI: maxSemanaUI().estado, vistas: vistas()};
prep({pres: 0}); out.c05_cero = {maxUI: maxSemanaUI().estado, vistas: vistas()};
// (el caso 40.000/30.000/8.000/5.000 es AUD9B.14a/b de la suite histórica: se corre en la regresión con su montaje canónico)
// 06
prep({pres: 40000}); { const u = S.prefs.ultimoPlan; out.d06_guardado = {costo: u.costo, caja: u.caja, compra: u.compra};
  const f0 = sinPrecioPlan; let t;
  try{ sinPrecioPlan = () => { throw new Error("fallo inyectado QA22"); }; t = txt(textoResumenPlan(u)); } finally { sinPrecioPlan = f0; }
  out.d06_tarjeta = {estaSemana: (t.match(/Esta semana: \S+/)||[""])[0], pagasHoy: (t.match(/Pagas hoy[^:]*: \S+/)||[""])[0], noRecalculo: /no se pudo recalcular|no pude recalcular/i.test(t)};
  out.d06_esperado = "sin importes de la semana actual; aviso de que no se pudo recalcular"; }
return out;
