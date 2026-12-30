// R22-AUD-09 y R22-AUD-10 · reproducción (esperado escrito ANTES de ejecutar).
// 09 (montaje del auditor): las pestañas A y B leen leeFalloUnidad().secs (vacío); A agrega recetas {op:"A",rev:1,gen:DUENO,t:100} y B
//    agrega despensa {op:"B",rev:1,gen:DUENO,t:101}; las dos escriben la unidad. Observado: se pierde «recetas» (actualización perdida).
//    Esperado tras la corrección: las dos marcas quedan (en cualquier orden de escritura). Aquí la intercalación es determinista
//    (leer A, leer B, escribir A, escribir B) con las funciones de la página, que es lo que hacen dos pestañas a la vez.
// 10 (montaje del auditor): cierraIntenciones("recetas", recsAntiguos) con una copia ANTIGUA que contiene r quita la intención de
//    borrado más nueva de r. Esperado tras la corrección: la intención sigue (solo la cierra la lápida de ESA operación reconocida
//    por el servidor o una cancelación explícita de la misma operación).
const out = {};
// 09
{ try{ localStorage.removeItem(claveFallo()); localStorage.removeItem(claveFalloSello()); }catch(e){}
  const uA = leeFalloUnidad().secs, uB = leeFalloUnidad().secs;
  const gA = Object.assign({}, uA, {recetas: {op:"A", rev:1, gen:DUENO, t:100}}), gB = Object.assign({}, uB, {despensa: {op:"B", rev:1, gen:DUENO, t:101}});
  out.d09_escribeA = escribeFalloUnidad(gA); out.d09_escribeB = escribeFalloUnidad(gB);
  out.d09_marcas = Object.keys(leeFalloUnidad().secs).sort(); out.d09_esperado = ["despensa","recetas"];
  out.d09_ok = JSON.stringify(out.d09_marcas)===JSON.stringify(out.d09_esperado);
  try{ localStorage.removeItem(claveFallo()); localStorage.removeItem(claveFalloSello()); }catch(e){} refrescaFallo(); }
// 10
{ const cod0 = SYNC.codigo, est0 = JSON.stringify(SYNC.est || {}), tum0 = JSON.stringify(SYNC.tum || {}), int0 = localStorage.getItem(claveIntBorra());
  S.recetas = S.recetas.filter(r=>r.id!=="qa22-r10").concat({id:"qa22-r10", nombre:"Receta QA22 diez", porciones:1, ing:[], pasos:["Servir."]});
  const recsAntiguos = JSON.parse(JSON.stringify(descompone("recetas", S.recetas))), c = Object.keys(recsAntiguos).find(k=>/qa22-r10/.test(k) || /qa22-r10/.test(JSON.stringify(recsAntiguos[k])));
  try{ SYNC.codigo = "qa22-codigo-sintetico"; SYNC.est = SYNC.est || {}; SYNC.est.recetas = {}; Object.keys(recsAntiguos).forEach(k=>{ SYNC.est.recetas[k] = [hashTxt(JSON.stringify(recsAntiguos[k])), 1, "qa22-dev"]; });
    SYNC.tum = SYNC.tum || {}; SYNC.tum.recetas = {}; VISTO_LOCAL.recetas = new Set(Object.keys(recsAntiguos));
    localStorage.removeItem(claveIntBorra()); INT_BORRA_MEM = {};
    S.recetas = S.recetas.filter(r=>r.id!=="qa22-r10");          // la persona borra r (intención NUEVA)
    out.d10_anota = anotaIntencionBorrado("recetas"); out.d10_clave = c;
    out.d10_antes = Object.keys(intencionesBorrado("recetas"));
    cierraIntenciones("recetas", recsAntiguos);                   // cierre con la copia ANTIGUA (que aún tenía r)
    out.d10_despues = Object.keys(intencionesBorrado("recetas"));
    out.d10_esperado = "la intención de " + c + " sigue";
    out.d10_ok = out.d10_despues.includes(c);
  } finally { SYNC.codigo = cod0; SYNC.est = JSON.parse(est0); SYNC.tum = JSON.parse(tum0); if(int0==null) localStorage.removeItem(claveIntBorra()); else localStorage.setItem(claveIntBorra(), int0); INT_BORRA_MEM = {}; } }
return out;
