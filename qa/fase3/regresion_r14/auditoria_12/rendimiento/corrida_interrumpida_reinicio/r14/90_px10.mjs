// Auditoría 10 · R21-AUD-18: sonda de MEDICIÓN (no es una prueba: siempre «ok»; su detalle se compara entre versiones con corridas
// alternadas en el mismo contenedor). Funciona igual en 3c5274c y en la versión final (solo usa funciones que existen en las dos).
// Mide: arranque (tiempos de navegación del navegador y hasta que la app quedó lista), Explorar recetas con un hogar de 4 personas
// con restricciones (en frío, en tibio, después de N guardados que NO cambian nada de Explorar y después de N que sí: alergias),
// la vista completa de Explorar, la semana con 1, 4 y 7 integrantes sobre el recetario de 1.560 recetas, la memoria del montón de
// JavaScript (solo Chromium) y las tareas largas (> 50 ms) que el navegador registró.
const N = 6;
export default h => ({ async "PX10"(nav, base){ const {abre, cierra} = h; const t0 = Date.now(); const E = await abre(nav, base); const abrir_ms = Date.now() - t0;
  const r = await E.pag.evaluate(async (N)=>{
    const navT = performance.getEntriesByType("navigation")[0];
    const arranque = navT ? {domContentLoaded_ms: Math.round(navT.domContentLoadedEventEnd), load_ms: Math.round(navT.loadEventEnd)} : null;
    const largas = []; try{ new PerformanceObserver(l=>l.getEntries().forEach(e=>largas.push(Math.round(e.duration)))).observe({type:"longtask", buffered:true}); }catch(e){}
    const mem = () => performance.memory ? Math.round(performance.memory.usedJSHeapSize/1048576*10)/10 : null;
    const ms = f => { const t = performance.now(); f(); return Math.round((performance.now() - t)*10)/10; };
    const memInicio = mem();
    __adulto(); S.prefs.franjas = ["Desayuno","Almuerzo","Once","Cena"]; S.prefs.bienvenida = {hecho:true};
    S.prefs.equipos = ["Cocina a gas","Sartén","Olla","Refrigerador","Hervidor","Horno","Congelador"];
    await new Promise(ok=>preparaPlanificador(ok));
    if(typeof cargaRecetario==="function" && REC_ESTADO!=="listo"){ await new Promise(ok=>{ cargaRecetario(); const t = setInterval(()=>{ if(REC_ESTADO==="listo"||REC_ESTADO==="error"){ clearInterval(t); ok(); } }, 50); }); }
    const frases = [["Alergia al kiwi (y frutilla)","No como palta ni tampoco kiwi"],["Alergia al maní"],["No comer nada con leche"],["Evitar alimentos con huevo","Sin productos de cerdo"],["Alergia (kiwi)"],["No comer arroz"]];
    const hogar = n => { S.prefs.miembros = frases.slice(0, n - 1).map((f,i)=>({id:"qa10px-"+i, nombre:"Integrante QA10PX "+i, edad:30+i, sexo:i%2?"M":"F", peso:60, alergias:f}));
      S.prefs.alergias = ["Alérgico/a al kiwi"]; sincronizaHogar(); guardar("prefs"); };
    hogar(4); EXP_COMPAT = false; EXP_BUSCA = ""; EXP_MOM = ""; EXP_RAPIDA = false;
    const ex = {fria: ms(()=>listaExplorar()), tibia: [], trasGuardarIrrelevante: [], trasGuardarRelevante: []};
    for(let i = 0; i < N; i++) ex.tibia.push(ms(()=>listaExplorar()));
    for(let i = 0; i < N; i++){ S.registro = S.registro.concat({id:"qa10px-r"+i, fecha:hoyISO(), franja:"Almuerzo", nombre:"Registro QA10PX "+i, kcal:100, prot:3, carb:15, gras:2}); guardar("registro"); ex.trasGuardarIrrelevante.push(ms(()=>listaExplorar())); }
    for(let i = 0; i < N; i++){ S.prefs.alergias = i % 2 ? ["Alérgico/a al kiwi"] : ["Alérgico/a al kiwi","maní"]; guardar("prefs"); ex.trasGuardarRelevante.push(ms(()=>listaExplorar())); }
    S.prefs.alergias = ["Alérgico/a al kiwi"]; guardar("prefs"); listaExplorar();
    TAB = "recetas"; REC_VISTA = "explorar"; const vista = ms(()=>render());
    const semana = {}; for(const n of [1, 4, 7]){ hogar(n); semana[n] = []; for(let v = 0; v < 2; v++) semana[n].push(ms(()=>planificaSemana("equilibrado"))); }
    await new Promise(ok=>setTimeout(ok, 100));
    return {recetario: RECETARIO ? RECETARIO.recetas.length : 0, recetasHogar: S.recetas.length, arranque, explorar: ex, vistaExplorar_ms: vista, semana_ms: semana,
      memoria_mb: {inicio: memInicio, fin: mem()}, tareasLargas: {n: largas.length, max: largas.length ? Math.max(...largas) : 0, total_ms: largas.reduce((a, b)=>a + b, 0)}};
  }, N);
  await cierra(E); return {checks:[{nombre:"x", ok:true, detalle: Object.assign({abrir_ms}, r)}]}; } });
