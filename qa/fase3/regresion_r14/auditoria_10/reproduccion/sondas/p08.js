// R21-AUD-08 · reproducción. Esperado (escrito a mano ANTES de ejecutar; envase sintético arroz 100 g = $500, quínoa SIN precio):
//  A. Receta R8 = arroz 100 g ($500) + quínoa 100 g (sin precio), 1 porción, almuerzo del lunes; despensa vacía.
//     Importe conocido $500, 1 precio pendiente, total NULL. En TODAS las rutas que muestran dinero ninguna cifra de esa comida, ese
//     día, esa semana o ese mes se presenta como exacta: lleva «≥» / «subtotal conocido» / «precio pendiente».
//     Rutas: texto compartido «Diario y semanal», modal «Diario y semanal», vista Semana (tarjeta del lunes), Estadísticas,
//     Presupuesto, Inicio, calendario (Quincena), semanas guardadas, lista de compras (texto), cotizaPlan (desembolso NULL).
//  B. Control: arroz $500 + zapallo GRATIS ($0 explícito): total $500 COMPLETO, sin «≥» en las mismas rutas.
//  C. Dinero (caso obligatorio): máximo $40.000, reserva 10 % elegida, pagado $30.000, compromiso $8.000, compra $5.000 →
//     total $43.000, límite operativo $36.000 (una sola vez), exceso $7.000; sin reserva: exceso $3.000. Máximo $0 con compra
//     $500 → exceso $500. Máximo NO configurado → nunca «dentro». Precio desconocido con máximo $1.000.000 → «incompleta», no
//     «dentro». Marcar una compra (sin pago) no es pago confirmado: pagado sigue en $0.
const out = {};
const tx = el => el ? el.innerText.replace(/\s+/g, " ").trim() : "";
const vista = tab => { SUBVISTA = null; RECETA_ABIERTA = null; ir(tab); render(); return tx(document.querySelector("#vista")); };
// cifras de dinero que NO llevan una marca de incompletitud delante (≥) ni detrás (pendiente/conocido)
const sinMarca = t => (String(t).match(/(?:≥\s*)?\$[\d.]+(?:\s*(?:conocidos?|\(subtotal|\+ precio|· falta|de lo conocido))?/g) || []).filter(m=>!/^≥/.test(m) && !/conocid|subtotal|precio|falta/.test(m));
const prepA = gratis => { __adulto(); S.prefs.franjas = ["Almuerzo"]; S.prefs.alergias = []; S.prefs.miembros = []; if(typeof sincronizaHogar==="function") sincronizaHogar();
  S.prefs.presupuesto = 80000; S.prefs.sinLimite = false; S.prefs.presOrigen = null; delete S.prefs.reserva; S.prefs.gastos = []; S.prefs.gastosBorrados = [];
  S.compras = {marcados:[], quitados:[], compromisos:[]}; S.despensa = []; S.registro = [];
  __alim({id:"qa21-ar8", nombre:"Arroz QA21 ocho", cat:"Cereales", kcal:360, prot:7, carb:78, gras:1}); __precio("qa21-ar8", 500, 0.1);
  __alim({id:"qa21-qu8", nombre:"Quínoa QA21 ocho", cat:"Cereales", kcal:370, prot:14, carb:64, gras:6}); S.precios = S.precios.filter(p=>p.alim!=="qa21-qu8");
  if(gratis){ __precio("qa21-qu8", 0, 0.1); const p = S.precios.find(x=>x.alim==="qa21-qu8"); p.gratis = true; }
  __receta("qa21-r8", "Arroz con quínoa QA21", [{alim:"qa21-ar8", g:100}, {alim:"qa21-qu8", g:100}], "Almuerzo");
  S.plan = {"0|Almuerzo": {rec:"qa21-r8", porciones:1}}; guardar("perfil","prefs","alimentos","precios","recetas","plan","compras","despensa","registro"); COMPRA_MEMO = null; FECHA = hoyISO(); render(); };
const leeA = () => { const r = {};
  const c = calculaReceta(receta("qa21-r8"), null); r.receta = {costo: c.costo, sinPrecio: c.sinPrecio.length, incompleto: c.costoIncompleto, monto: c.monto || null};
  const semana = DIAS.map((_,d)=>diaDS(d)); let compra = null; try{ compra = resumenCompra(); }catch(e){}
  r.texto = textoDiarioSemanal(semana[0], semana, metas(), compra); r.textoSinMarca = sinMarca(r.texto);
  SUBVISTA = null; ir("semana"); render(); modalDiarioSemanal(); const mo = document.querySelector(".modal") || document.querySelector("#modal"); r.modal = tx(mo).slice(0, 1500); r.modalSinMarca = sinMarca(r.modal); if(typeof cierraModal==="function") cierraModal();
  const sem = vista("semana"); const t = [...document.querySelectorAll("#vista .tarjeta.ajustada")].find(x=>/^\s*Lunes\b/.test(x.innerText)); r.semanaLunes = t ? tx(t).slice(0, 200) : null;
  r.estad = (vista("estadisticas").match(/Semana completa \(todo el hogar\)[^A-Za-zÁ-ú]{0,30}/)||[""])[0];
  r.presup = (vista("presupuesto").match(/Costo del plan[^A-Za-zÁ-ú]{0,30}/)||[""])[0];
  const ini = vista("hoy"); r.inicio = (ini.match(/Lo que se come[^.]*\./)||[""])[0]; r.inicioSinMarca = sinMarca(r.inicio);
  S.prefs.vistaCal = "quincena"; guardar("prefs"); const q = vista("semana"); r.quincena = (q.match(/Quincena:[^·]{0,40}/)||[""])[0]; S.prefs.vistaCal = "dia"; guardar("prefs");
  try{ const n0 = semanasG().length; guardaSemana && guardaSemana("Semana QA21"); } catch(e){ r.guardaErr = String(e.message); }
  try{ const g = semanasG()[0]; r.guardada = g ? {costo: g.costo, inc: !!g.costoIncompleto} : null; }catch(e){}
  r.lista = (textoLista().match(/Total[^\n]*/g)||[]).slice(0, 3); vista("compras"); r.listaUlt = {pendiente: LISTA_ULT && LISTA_ULT.pendiente, sinPrecio: LISTA_ULT && LISTA_ULT.sinPrecio};
  const cot = cotizaPlan(S.plan); r.cotiza = {desembolso: cot.desembolso, consumo: cot.consumo, consumoIncompleto: !!cot.consumoIncompleto, caja: cot.caja, cajaIncompleta: cot.cajaIncompleta==null ? null : cot.cajaIncompleta};
  const f = finanzasSemana(compraEstimadaSemana()); r.fin = {estado: f.estado, desconocidos: f.desconocidos, pendiente: f.pendiente};
  return r; };
prepA(false); out.A = leeA();
prepA(true); out.B = leeA();
// C. dinero
const leeF = () => { const r = {}; for(const tab of ["semana","compras","presupuesto"]){ vista(tab); const e = document.querySelector("#vista [data-fin-estado]"), t = document.querySelector("#vista [data-fin-total]");
    r[tab] = e ? {estado: e.dataset.finEstado, exceso: Number(e.dataset.finExceso), total: t && t.dataset.finTotal!=="" ? Number(t.dataset.finTotal) : null} : null; }
  const f = finanzasSemana(compraEstimadaSemana()); r.motor = {estado: f.estado, operativo: f.operativo, total: f.totalComprometido, exceso: f.exceso, pagado: f.pagado, marcadoSinPago: f.marcadoSinPago};
  const e = estadoAlternativa({menuBarato:true}, 5000, 0); r.alt = {estado: e.estado, total: e.finanzas.totalComprometido, exceso: e.finanzas.exceso, operativo: e.finanzas.operativo}; return r; };
const prepF = o => { __f9b(o); };
window.__f9b = o => { __semana20(); __precio("qa-k", o.envase, 1); if(o.sinPrecio) S.precios = S.precios.filter(x=>x.alim!=="qa-k");
  S.compras = {marcados:[], quitados:[], compromisos:[]}; S.prefs.presupuesto = o.presupuesto; S.prefs.sinLimite = false; S.prefs.presOrigen = null;
  S.prefs.gastos = []; S.prefs.gastosBorrados = []; S.prefs.gastosInvalidos = []; S.prefs.boletasRevision = []; if(o.reserva!=null) S.prefs.reserva = o.reserva; else delete S.prefs.reserva;
  S.registro = []; S.despensa = []; __alim({id:"qa-c8", nombre:"Queso QA 8", cat:"Lácteos", kcal:350, prot:25});
  if(o.pagado) registraGasto({fecha:hoyISO(), tienda:"QA", monto:o.pagado, origen:"manual", ref:"pago|QA21|P", historial:[]});
  if(o.comp!==undefined){ creaCompromiso("qa-c8", 500, o.comp, "marcado"); S.compras.marcados = ["qa-c8"]; }
  if(o.marca) S.compras.marcados = (S.compras.marcados||[]).concat("qa-k");
  guardar("plan","prefs","compras","alimentos","recetas","precios","despensa","registro"); COMPRA_MEMO = null; revalidaPlan("qa"); };
prepF({presupuesto:40000, reserva:10, pagado:30000, comp:8000, envase:5000}); out.C_reserva10 = leeF();
prepF({presupuesto:40000, pagado:30000, comp:8000, envase:5000}); out.C_sinReserva = leeF();
prepF({presupuesto:0, envase:500}); out.C_cero = leeF();
prepF({presupuesto:null, envase:500}); out.C_noConfig = leeF();
prepF({presupuesto:"", envase:500}); out.C_noConfigVacio = leeF();
prepF({presupuesto:1000000, envase:500, sinPrecio:true}); out.C_desconocido = leeF();
prepF({presupuesto:40000, envase:500, marca:true}); out.C_marcado = leeF();
return out;
