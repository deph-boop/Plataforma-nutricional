// R22-AUD-08 · reproducción (esperado escrito ANTES de ejecutar).
// Montaje del auditor: con la ventana abierta (contextoDecision tomado con una compra de 5.000), otra pestaña o equipo agrega pagos
// 30.000 + compromisos 8.000; límite 40.000. Observado: contextoDecision no cambia y revalidaContexto da ok:true. Esperado: rechazo
// (no se aplica como factible) sin cambiar nada. Variantes: un precio pasa a null; un lote vence al cambiar el día. Control: sin
// cambios → ok:true.
const AR = "qa22-ar8";
const prep = () => { __adulto(); S.prefs.franjas = ["Almuerzo"]; S.prefs.presupuesto = 40000; S.prefs.sinLimite = false; S.prefs.reserva = null; S.prefs.gastos = [];
  S.compras = {marcados:[], quitados:[], compromisos:[]}; S.alimentos = S.alimentos.filter(x=>x.id!==AR).concat({id:AR, nombre:"Arroz QA22", cat:"Cereales", kcal:360, prot:7, carb:78, gras:1});
  S.precios = S.precios.filter(p=>p.alim!==AR).concat({id:"qa22-p8", alim:AR, tienda:"Jumbo", tipo:"pag", precio:5000, cant:1, unidad:"kg", fecha:hoyISO()});
  S.despensa = [{id:"qa22-L8", nombre:"Arroz QA22 lote", alim:AR, cantidad:500, unidad:"g", fecha:hoyISO(), compra:hoyISO(), verificado:true, lugar:"despensa", vence: hoyISO()}];
  guardar("perfil","prefs","alimentos","precios","compras","despensa"); COMPRA_MEMO = null; };
const out = {};
prep(); { const c0 = contextoDecision(); out.control = revalidaContexto(c0); }
prep(); { const c0 = contextoDecision();
  S.prefs.gastos = [{id:"qa22-g8", fecha: hoyISO(), monto: 30000, tienda:"Tienda QA22", nota:"pago QA22"}];
  S.compras.compromisos = [{id:"qa22-c8", alim: AR, creado: Date.now(), g: 1000, monto: 8000}]; guardar("prefs","compras");
  out.pagos_compromisos = revalidaContexto(c0); out.finanzasAhora = (f=>({estado: f.estado, saldo: f.saldo}))(finanzasSemana(5000)); }
prep(); { const c0 = contextoDecision(); S.precios = S.precios.filter(p=>p.alim!==AR); guardar("precios"); out.precio_null = revalidaContexto(c0); }
prep(); { const c0 = contextoDecision(); S.despensa[0].cantidad = 100; guardar("despensa"); out.stock_cambia = revalidaContexto(c0); }
// el día: hoyISO es una constante de la página (no se puede cambiar desde aquí); se deja constancia de qué guarda el contexto. La
// variante «vence al cambiar el día» se prueba después con el reloj del navegador (desde fuera de la página).
prep(); out.clavesContexto = Object.keys(contextoDecision()); out.contextoTieneFecha = /20\d\d-\d\d-\d\d/.test(JSON.stringify(contextoDecision()));
out.esperado = {control: "ok:true", pagos_compromisos: "ok:false", precio_null: "ok:false", stock_cambia: "ok:false", contextoTieneFecha: true};
return out;
