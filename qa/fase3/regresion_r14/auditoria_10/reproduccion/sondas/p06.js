// R21-AUD-06 · reproducción. Valores esperados (a mano, antes de ejecutar; regla del propietario: un gramo se acredita solo si la
// evidencia lo justifica): envase sintético 100 g = $500; cada comida del plan pide 100 g.
//  E1 A100+B150 (dos correcciones distintas, cada una cocina 100 g para otra comida): crédito 100 g, disputa 100 g, falta 1 envase ($500).
//     Tras CONFIRMAR 0 g disponibles: el stock es 0, pero el crédito sigue 100 (min(100,150) − 0 = 100) y falta $500.
//  E2 A100/B150/C150' (tres bases distintas), 6 órdenes y 2 agrupaciones: 3 versiones, 3 eventos, crédito 100, falta $1.000 (2 envases).
//  E3 control: lote 300 g, base común, 3 eventos de 100 g para 3 comidas: saldo 0, crédito 300, falta $0, 3 eventos sin duplicar.
//  E4 100 g consumidos FUERA del plan: la comida del plan sigue pidiendo 100 g ($500).
const ID = "qa21-L", AR = "qa21-ar";
const prep = (g, franjas, plan) => { __adulto(); S.prefs.franjas = franjas; S.prefs.miembros = []; S.prefs.alergias = []; S.prefs.disgustos = []; if(typeof sincronizaHogar==="function") sincronizaHogar();
  S.prefs.presupuesto = 80000; S.prefs.sinLimite = false; S.prefs.gastos = []; S.prefs.gastosBorrados = []; S.prefs.bienvenida = {hecho:true}; S.compras = {marcados:[], quitados:[], compromisos:[]};
  S.alimentos = S.alimentos.filter(x=>x.id!==AR).concat({id:AR, nombre:"Arroz QA21 inventario", cat:"Cereales", kcal:360, prot:7, carb:78, gras:1});
  S.precios = S.precios.filter(p=>p.alim!==AR).concat({id:"qa21-p0", alim:AR, tienda:"Jumbo", tipo:"pag", precio:500, cant:0.1, unidad:"kg", fecha:hoyISO()});
  const rc = (id, nom) => ({id, nombre:nom, porciones:1, ing:[{alim:AR, g:100}], pasos:["Cocer."], franja: franjas});
  S.recetas = S.recetas.filter(r=>!/^qa21-r/.test(r.id)).concat(rc("qa21-rA","Arroz QA21 A"), rc("qa21-rB","Arroz QA21 B"), rc("qa21-rC","Arroz QA21 C"), rc("qa21-rX","Arroz QA21 fuera"));
  S.plan = plan; S.despensa = [{id:ID, nombre:"Arroz QA21 inventario", alim:AR, cantidad:g, unidad:"g", fecha:hoyISO(), compra:hoyISO(), verificado:true, lugar:"despensa"}];
  guardar("perfil","prefs","alimentos","precios","recetas","plan","compras","despensa"); COMPRA_MEMO = null; SUBVISTA = null; TAB = "despensa"; RECETA_ABIERTA = null; render(); };
const lote = () => (S.despensa||[]).find(d=>d.id===ID);
const cocina = rec => { const a0 = window.avisa, av = []; window.avisa = m=>av.push(String(m)); try{ TAB = "recetas"; SUBVISTA = null; RECETA_ABIERTA = rec; PORCIONES_VISTA = null; render();
  const b = document.querySelector("#descuenta-desp"); if(!b) return "sin botón"; b.click(); return av.join(" "); } finally{ window.avisa = a0; RECETA_ABIERTA = null; TAB = "despensa"; render(); } };
const corrige = g => { const d = lote(), it = JSON.parse(JSON.stringify(d)), x = Object.assign({}, it, {cantidad: g}); corrigeCantidadLote(it, x); S.despensa = [x]; guardar("despensa"); };
const ver = () => { COMPRA_MEMO = null; if(typeof ASIG_MEMO!=="undefined") ASIG_MEMO = null; SUBVISTA = null; TAB = "compras"; RECETA_ABIERTA = null; render(); const l = LISTA_ULT || {};
  const d = lote() || {}, c = cuentasLote(d), evs = new Set([...Object.keys(d.consumos||{}), ...(d.versionesCantidad||[]).flatMap(v=>Object.keys(v.consumos||{}))]);
  const credito = Object.values(cocinadoPlanDe(AR)).flat().reduce((a, u)=>a + u.g, 0);
  return {pendiente: l.pendiente==null ? null : Math.round(l.pendiente), cotiza: cotizaPlan(S.plan).desembolso, credito: R6D(credito), disputa: c.disputaG, disponible: c.disponibleG,
    versiones: (d.versionesCantidad||[]).length, eventos: evs.size, revisar: !!d.revisarCantidad, cant: d.cantidad, stock: lotesDe(AR).map(x=>x.g)}; };
const fija = L => { S.despensa = [JSON.parse(JSON.stringify(L))]; guardar("despensa"); };
const version = (L0, g, rec) => { fija(L0); if(g!=null) corrige(g); const a = cocina(rec); return {L: JSON.parse(JSON.stringify(lote())), aviso: a}; };
const U = (a, b) => uneVersiones("despensa", "l:" + ID, JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)));
const out = {};
// E1
const P2 = {"0|Almuerzo": {rec:"qa21-rA", porciones:1}, "0|Cena": {rec:"qa21-rB", porciones:1}};
prep(500, ["Almuerzo","Cena"], P2); let L0 = JSON.parse(JSON.stringify(lote()));
const A = version(L0, 100, "qa21-rA"), B = version(L0, 150, "qa21-rB");
fija(U(A.L, B.L)); out.E1_antes = ver(); out.E1_avisos = [A.aviso, B.aviso];
{ const d = lote(), it = JSON.parse(JSON.stringify(d)), x = Object.assign({}, it, {cantidad: 0}); corrigeCantidadLote(it, x); delete x.revisarCantidad; delete x.versionesCantidad; delete x.revisarHistorial;   // lo mismo que el formulario con la casilla
  S.despensa = [x]; guardar("despensa"); }
out.E1_confirma0 = ver();
// E2: tres equipos (C con otra base de 150 g: corrigió 500→140→150)
const P3 = {"0|Desayuno": {rec:"qa21-rC", porciones:1}, "0|Almuerzo": {rec:"qa21-rA", porciones:1}, "0|Cena": {rec:"qa21-rB", porciones:1}};
prep(500, ["Desayuno","Almuerzo","Cena"], P3); L0 = JSON.parse(JSON.stringify(lote()));
const A3 = version(L0, 100, "qa21-rA"), B3 = version(L0, 150, "qa21-rB");
fija(L0); corrige(140); const C3 = version(JSON.parse(JSON.stringify(lote())), 150, "qa21-rC");
const V = {A: A3.L, B: B3.L, C: C3.L}, perms = ["ABC","ACB","BAC","BCA","CAB","CBA"];
out.E2 = {}; for(const p of perms){ fija(U(U(V[p[0]], V[p[1]]), V[p[2]])); out.E2[p] = ver(); }
fija(U(V.A, U(V.B, V.C))); out.E2["A+(B+C)"] = ver(); fija(U(U(V.A, V.B), V.C)); out.E2["(A+B)+C"] = ver();
{ const ab = U(V.A, V.B); fija(U(ab, ab)); out.E2_reenvio_AB = ver(); }
// E2b: C con la MISMA base que B (500→150 en los dos: misma huella)
const C3b = version(L0, 150, "qa21-rC"); out.E2b = {}; for(const p of ["ABC","CBA"]){ const W = {A: A3.L, B: B3.L, C: C3b.L}; fija(U(U(W[p[0]], W[p[1]]), W[p[2]])); out.E2b[p] = ver(); }
// E3 control: 300 g, base común, tres cocciones en tres equipos
prep(300, ["Desayuno","Almuerzo","Cena"], P3); L0 = JSON.parse(JSON.stringify(lote()));
const a = version(L0, null, "qa21-rA"), b = version(L0, null, "qa21-rB"), c = version(L0, null, "qa21-rC");
out.E3 = {}; for(const p of ["ABC","CBA","BAC"]){ const W = {A: a.L, B: b.L, C: c.L}; fija(U(U(W[p[0]], W[p[1]]), W[p[2]])); out.E3[p] = ver(); }
// E4 fuera del plan
prep(100, ["Almuerzo","Cena"], {"0|Almuerzo": {rec:"qa21-rA", porciones:1}}); out.E4_aviso = cocina("qa21-rX"); out.E4 = ver();
return out;
