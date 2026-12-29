// R21-AUD-07 · reproducción. Esperado (a mano, antes de ejecutar): envase sintético 100 g arroz = $500, 100 g pollo = $1.000.
//  N1 cocinar R1 (arroz 100 g) para el almuerzo y luego EDITAR R1 a 150 g: lo cocinado (versión A) no cubre la versión B → faltan
//     150 g = 2 envases = $1.000 (3c5274c: acredita 100 g → $500).
//  N2 editar R1 agregando pollo 100 g: el arroz de la versión A no cubre → arroz $500 + pollo $1.000 = $1.500.
//  N3 la comida pasa de 1 a 2 porciones. Esperado ORIGINAL (escrito antes de ejecutar): no cubre → 200 g = $1.000. REVISADO después de
//     que la regresión histórica INV-R14 B.11 fallara con esa regla: B.11 (regla vigente desde la 14.ª ronda) dice que lo cocinado
//     cuenta como RACIÓN («cocinado para 1, el plan sube a 3: faltan 200 g, no 300 g ni 100 g»), y el mandato pone como negativos el
//     cambio de cantidad, ingrediente y participante, no el de porciones. Esperado revisado: lo cocinado cubre 1 de 2 porciones →
//     faltan 100 g = $500 (no $0, que sería tomarlo como cocinado entero). Queda como decisión del propietario (§17 H).
//  N3b la comida individual cambia de integrante (para): no cubre → $500.
//  N4 receta borrada y creada de nuevo (otro id, mismo contenido) en el almuerzo: no cubre → $500.
//  N5 R2 = arroz 100 + pollo 100, en la despensa SOLO arroz; se cocina: la comida NO queda «cocinada» (otra cocción sigue yendo al
//     almuerzo); el pollo sigue pendiente ($1.000).
//  N6 lo cocinado el lunes para el almuerzo del lunes no cubre el almuerzo del martes → $500.
//  N7 dos equipos sin conexión cocinan el MISMO almuerzo (100 g cada uno, lote 200 g): el almuerzo se cubre una vez; la cena sigue
//     pendiente → $500.
//  N8 un vínculo con el plan cuyo evento de consumo NO existe no cubre → la cena pendiente → $500.
//  N9 un uso antiguo sin versión (rv): indeterminado, no cubre → $500.
//  P1 control: almuerzo y cena con la MISMA versión, cocinados una vez cada uno, lote 200 g → $0, los dos acreditados.
const AR = "qa21-ar", PO = "qa21-po";
const base = (o) => { __adulto(); S.prefs.franjas = ["Almuerzo","Cena"]; S.prefs.alergias = []; S.prefs.disgustos = []; S.prefs.miembros = o.miembros || []; if(typeof sincronizaHogar==="function") sincronizaHogar();
  S.prefs.presupuesto = 80000; S.prefs.sinLimite = false; S.prefs.gastos = []; S.prefs.gastosBorrados = []; S.prefs.bienvenida = {hecho:true}; S.compras = {marcados:[], quitados:[], compromisos:[]};
  S.alimentos = S.alimentos.filter(x=>x.id!==AR && x.id!==PO).concat({id:AR, nombre:"Arroz QA21", cat:"Cereales", kcal:360, prot:7, carb:78, gras:1}, {id:PO, nombre:"Pollo QA21", cat:"Carnes", kcal:120, prot:22, carb:0, gras:3});
  S.precios = S.precios.filter(p=>p.alim!==AR && p.alim!==PO).concat({id:"qa21-p0", alim:AR, tienda:"Jumbo", tipo:"pag", precio:500, cant:0.1, unidad:"kg", fecha:hoyISO()}, {id:"qa21-p1", alim:PO, tienda:"Jumbo", tipo:"pag", precio:1000, cant:0.1, unidad:"kg", fecha:hoyISO()});
  S.recetas = S.recetas.filter(r=>!/^qa21-r/.test(r.id)).concat({id:"qa21-r1", nombre:"Arroz QA21 R1", porciones:1, ing:[{alim:AR, g:100}], pasos:["Cocer."], franja:["Almuerzo","Cena"]},
    {id:"qa21-r2", nombre:"Arroz con pollo QA21 R2", porciones:1, ing:[{alim:AR, g:100}, {alim:PO, g:100}], pasos:["Cocer."], franja:["Almuerzo","Cena"]});
  S.plan = o.plan; S.despensa = (o.lotes || [[ "qa21-L", AR, o.g==null ? 100 : o.g ]]).map(([id, al, g])=>({id, nombre:"Lote "+id, alim: al, cantidad: g, unidad:"g", fecha:hoyISO(), compra:hoyISO(), verificado:true, lugar:"despensa"}));
  guardar("perfil","prefs","alimentos","precios","recetas","plan","compras","despensa"); COMPRA_MEMO = null; SUBVISTA = null; TAB = "despensa"; RECETA_ABIERTA = null; render(); };
const cocina = rec => { const a0 = window.avisa, av = []; window.avisa = m=>av.push(String(m)); try{ TAB = "recetas"; SUBVISTA = null; RECETA_ABIERTA = rec; PORCIONES_VISTA = null; render();
  const b = document.querySelector("#descuenta-desp"); if(!b) return "sin botón"; b.click(); return av.join(" "); } finally{ window.avisa = a0; RECETA_ABIERTA = null; TAB = "despensa"; render(); } };
const ver = () => { COMPRA_MEMO = null; if(typeof ASIG_MEMO!=="undefined") ASIG_MEMO = null; SUBVISTA = null; TAB = "compras"; RECETA_ABIERTA = null; render(); const l = LISTA_ULT || {};
  const usos = (S.despensa||[]).flatMap(x=>Object.values(x.planUsos||{}).map(u=>({f:u.f, ref:u.ref, rec:u.rec||null, g:u.g, por:u.por==null?null:u.por, rv: u.rv ? 1 : 0})));
  return {pendiente: l.pendiente==null ? null : Math.round(l.pendiente), cotiza: cotizaPlan(S.plan).desembolso, usos, eventos: (S.despensa||[]).reduce((a,x)=>a + Object.keys(x.consumos||{}).length, 0)}; };
const P1 = {"0|Almuerzo": {rec:"qa21-r1", porciones:1}}, out = {hoy: hoyISO(), lunes: lunesISO(FECHA)};
// N1
base({plan: JSON.parse(JSON.stringify(P1))}); out.N1_aviso = cocina("qa21-r1"); out.N1_antes = ver(); receta("qa21-r1").ing[0].g = 150; guardar("recetas"); out.N1 = ver();
// N2
base({plan: JSON.parse(JSON.stringify(P1))}); cocina("qa21-r1"); receta("qa21-r1").ing.push({alim:PO, g:100}); guardar("recetas"); out.N2 = ver();
// N3
base({plan: JSON.parse(JSON.stringify(P1))}); cocina("qa21-r1"); S.plan["0|Almuerzo"].porciones = 2; guardar("plan"); out.N3 = ver();
// N3b para (comida individual de otro integrante)
const M = [{id:"qa21-m1", nombre:"Integrante QA21 uno", edad:35, sexo:"M", peso:70, alergias:[], estilo:"", excluye:[]}, {id:"qa21-m2", nombre:"Integrante QA21 dos", edad:36, sexo:"F", peso:60, alergias:[], estilo:"", excluye:[]}];
base({plan: {"0|Almuerzo": {rec:"qa21-r1", porciones:1, individual:true, para:"qa21-m1"}}, miembros: M}); out.N3b_aviso = cocina("qa21-r1"); S.plan["0|Almuerzo"].para = "qa21-m2"; guardar("plan"); out.N3b = ver();
// N4
base({plan: JSON.parse(JSON.stringify(P1))}); cocina("qa21-r1"); { const r = JSON.parse(JSON.stringify(receta("qa21-r1"))); S.recetas = S.recetas.filter(x=>x.id!=="qa21-r1").concat(Object.assign(r, {id:"qa21-r1b"})); S.plan["0|Almuerzo"].rec = "qa21-r1b"; guardar("recetas","plan"); } out.N4 = ver();
// N5
base({plan: {"0|Almuerzo": {rec:"qa21-r2", porciones:1}}}); out.N5_aviso = cocina("qa21-r2"); out.N5 = ver(); out.N5_siguiente = comidaPlanCocinada("qa21-r2");
// N6
base({plan: JSON.parse(JSON.stringify(P1))}); cocina("qa21-r1"); S.plan = {"1|Almuerzo": {rec:"qa21-r1", porciones:1}}; guardar("plan"); out.N6 = ver();
// N7 dos equipos: misma copia inicial, cada uno cocina el almuerzo
base({plan: {"0|Almuerzo": {rec:"qa21-r1", porciones:1}, "0|Cena": {rec:"qa21-r1", porciones:1}}, g: 200});
{ const L0 = JSON.parse(JSON.stringify(S.despensa[0])); cocina("qa21-r1"); const A = JSON.parse(JSON.stringify(S.despensa[0])); S.despensa = [JSON.parse(JSON.stringify(L0))]; guardar("despensa"); cocina("qa21-r1"); const B = JSON.parse(JSON.stringify(S.despensa[0]));
  S.despensa = [uneVersiones("despensa", "l:qa21-L", A, B)]; guardar("despensa"); out.N7 = ver(); }
// N8 vínculo sin evento
base({plan: {"0|Almuerzo": {rec:"qa21-r1", porciones:1}, "0|Cena": {rec:"qa21-r1", porciones:1}}, g: 100}); cocina("qa21-r1");
{ const x = S.despensa[0], u0 = Object.values(x.planUsos)[0]; x.planUsos["qa21-evX"] = Object.assign({}, u0, {ref:"0|Cena", coc:"qa21-cX"}); guardar("despensa"); } out.N8 = ver();
// N9 uso antiguo sin versión
base({plan: JSON.parse(JSON.stringify(P1)), g: 100}); cocina("qa21-r1"); { const x = S.despensa[0]; Object.values(x.planUsos).forEach(u=>{ delete u.rv; delete u.coc; delete u.por; }); guardar("despensa"); } out.N9 = ver();
// P1
base({plan: {"0|Almuerzo": {rec:"qa21-r1", porciones:1}, "0|Cena": {rec:"qa21-r1", porciones:1}}, g: 200}); out.P1_avisos = [cocina("qa21-r1"), cocina("qa21-r1")]; out.P1 = ver();
return out;
