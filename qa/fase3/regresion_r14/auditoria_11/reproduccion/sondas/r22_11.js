// R22-AUD-11 · reproducción (esperado escrito ANTES de ejecutar).
// Montaje del auditor: la firma de los datos públicos usa la identidad de RECETARIO/CATALOGO más su largo; cambiar r.pasos EN SU LUGAR
// deja infoExp «compatible» mientras infoExpDirecto da «desconocido». Esperado tras la corrección: infoExp = infoExpDirecto después de
// cualquier cambio de contenido (o el cambio en su lugar es imposible).
await new Promise(ok=>cargaCatalogo(()=>ok()));
if(REC_ESTADO!=="listo"){ await new Promise(ok=>{ cargaRecetario(); const t = setInterval(()=>{ if(REC_ESTADO==="listo"||REC_ESTADO==="error"){ clearInterval(t); ok(); } }, 50); }); }
__adulto(); S.prefs.alergias = ["leche"]; S.prefs.miembros = []; sincronizaHogar(); guardar("prefs"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
const r = RECETARIO.recetas.find(x=>infoExpDirecto(x).compat.estado==="compatible" && Array.isArray(x.pasos) && x.pasos.length);
const antes = {cache: infoExp(r).compat.estado, directo: infoExpDirecto(r).compat.estado};
let mutado = true; const p0 = r.pasos.slice();
try{ r.pasos.push("Agrega 100 ml de leche."); }catch(e){ mutado = "no se pudo: " + e.message; }
const despues = {cache: infoExp(r).compat.estado, directo: infoExpDirecto(r).compat.estado};
try{ r.pasos.length = 0; p0.forEach(x=>r.pasos.push(x)); }catch(e){}
return {receta: r.id, antes, mutado, despues, esperado: "despues.cache === despues.directo", ok: despues.cache===despues.directo};
