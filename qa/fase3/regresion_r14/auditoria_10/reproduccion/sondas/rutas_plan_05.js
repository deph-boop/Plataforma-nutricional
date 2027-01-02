/* Sonda de diseño A5e (R21-AUD-05). Esperado a mano (escrito antes): final → con la receta contradictoria en la semana, estado
   «incompatible», no aprobado, el texto nombra la receta; Semana e Inicio muestran el aviso; el planificador (y el de una tienda)
   no la eligen. Base → aprobado. Control (pasos con agua) → aprobado en las dos. */
await new Promise(ok=>cargaCatalogo(()=>ok()));
__adulto(); S.prefs.franjas = ["Almuerzo"]; S.prefs.alergias = ["leche"]; S.prefs.miembros = []; S.prefs.presupuesto = null; S.prefs.sinLimite = true; S.prefs.presMeses = {}; S.prefs.colProt = false;
if(typeof sincronizaHogar==="function") sincronizaHogar();
S.alimentos = S.alimentos.filter(a=>a.ref!=="fdc:170393"); const z = desdeCatalogo(catPorId("fdc:170393"));
__alim({id:"qa21-k9", nombre:"Preparación QA21 de arroz", origen:"personal", ingredientes:"arroz, agua", cat:"Otros", kcal:1000, prot:80, carb:10, gras:10, fib:1}); __precio("qa21-k9", 500, 1);
__receta("qa21-r9", "Receta QA21 nueve", [{alim:"qa21-k9", g:100}], "Almuerzo");
const R = {};
for(const [k, paso] of [["contra", "Agrega 100 ml de leche."], ["control", "Agrega 100 ml de agua."]]){
  __receta("qa21-crema", "Crema de zanahoria QA21", [{alim:z, g:100}, {alim:"qa21-k9", g:50}], "Almuerzo"); const rc = receta("qa21-crema"); rc.pasos = ["Cocina la zanahoria.", paso];
  S.recetas = S.recetas.filter(r=>r.id==="qa21-r9" || r.id==="qa21-crema");
  guardar("perfil","prefs","alimentos","precios","recetas");
  const entra = puedeEntrarAlPlan("qa21-crema").ok, semGuard = filtraPlanSeguro({"1|Almuerzo": {rec:"qa21-crema", porciones:1}}, "semana guardada").bloqueadas.length;
  /* semana armada por el botón real con la receta segura, y después la contradictoria puesta a mano en el día 0 */
  S.recetas = S.recetas.filter(r=>r.id==="qa21-r9"); guardar("recetas");
  SUBVISTA = null; ir("semana"); render(); document.querySelector("#armar-semana").click();
  for(let i=0; i<40 && !document.querySelector("#pl-si"); i++) await new Promise(r=>setTimeout(r, 25));
  document.querySelector("#pl-si").click(); for(let i=0; i<200 && document.querySelector("#pl-si"); i++) await new Promise(r=>setTimeout(r, 25)); await new Promise(r=>setTimeout(r, 50));
  S.recetas = S.recetas.concat(rc); guardar("recetas");
  const k0 = indiceHoy() + "|Almuerzo"; S.plan[k0] = {rec:"qa21-crema", porciones:1}; guardar("plan");
  const e = estadoPlanActual() || {}; const r9 = puedeEntrarAlPlan("qa21-r9").ok, nPlan = Object.values(S.plan).filter(x=>x && x.rec).length;
  SUBVISTA = null; ir("semana"); render(); const tSem = document.querySelector("#vista").textContent.replace(/\s+/g, " ");
  SUBVISTA = null; ir("hoy"); render(); const tIni = document.querySelector("#vista").textContent.replace(/\s+/g, " ");
  SUBVISTA = null; ir("semana"); render(); const bd = document.querySelector("#ver-diario"); if(bd) bd.click(); await new Promise(r=>setTimeout(r, 120));
  const md = document.querySelector("#modal, .modal, [role=dialog]"); const tDia = md ? md.textContent.replace(/\s+/g, " ") : "(sin modal)";
  let tComp = null; const ct0 = window.compartirTexto; window.compartirTexto = (t, x) => { tComp = x; }; try{ const bc = document.querySelector("#ds-copia"); if(bc) bc.click(); } finally { window.compartirTexto = ct0; }
  if(typeof cierraModal==="function") cierraModal();
  SUBVISTA = null; ir("recetas"); render(); const tRec = document.querySelector("#vista").textContent.replace(/\s+/g, " ");
  const pl = planificaSemana("equilibrado"), usa = Object.values(pl.plan||{}).some(s=>s && s.rec==="qa21-crema");
  TIENDA_SOLO = "Jumbo"; let usaT; try{ usaT = Object.values(planificaSemana("equilibrado").plan||{}).some(s=>s && s.rec==="qa21-crema"); } finally { TIENDA_SOLO = null; }
  R[k] = {r9, nPlan, entra, semGuard, k0, estado: e.estado, aprobado: !!e.aprobado, texto: String(e.texto||"").slice(0, 260),
    semAviso: (tSem.match(/[^.]{0,80}ya no cumple[^.]{0,120}/)||[""])[0], iniAviso: (tIni.match(/[^.]{0,80}ya no cumple[^.]{0,120}/)||[""])[0], iniNombra: tIni.includes("Crema de zanahoria QA21"), iniTxt: tIni.slice(0, 400), diaNombra: tDia.includes("Crema de zanahoria QA21"), diaAviso: (tDia.match(/[^.]{0,80}(?:ya no cumple|no se aprueba|no cumple)[^.]{0,120}/)||[""])[0], diaTxt: tDia.slice(0, 200), comp: tComp ? (tComp.match(/[^\n]{0,60}Crema de zanahoria QA21[^\n]{0,200}/)||["(no nombra)"])[0] : "(sin texto)", recTxt: (tRec.match(/.{0,80}Crema de zanahoria QA21.{0,160}/)||["(no aparece)"])[0], planUsa: usa, tiendaUsa: usaT};
}
return R;
