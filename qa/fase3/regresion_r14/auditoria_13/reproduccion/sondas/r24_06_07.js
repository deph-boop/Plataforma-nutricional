// Sonda R24-AUD-06/07 (auditoría 13). Parte 1 = la sonda r23_06_ventana_residual.js de la auditoría 12, sin cambios (W1, W2 y el control del auditor).
// Parte 2 (R24-AUD-07): marca de recetas rev 1, se quita su sello (rompeSellosFallo), y fichas posteriores rev 5, 6 y 7. Esperado (mandato, a mano):
// una copia pedida DESPUÉS de ver la marca rota, recibida y guardada, concilia (no bloqueo perpetuo); una pedida ANTES no.
// R23-AUD-06 · VENTANA RESIDUAL (auditoría 12, sonda escrita al cerrar; no es una prueba de la suite y no se presenta como cierre).
// La corrección del Bloque C (sueltaFallo condicional) cierra la intercalación del auditor: la otra pestaña quita el sello ANTES de
// que A borre el registro (AUD12.D6a, barrera en removeItem del registro). localStorage no tiene transacciones ni bloqueo entre
// pestañas, así que quedan dos ventanas en las que la pestaña sin espacio (B) llega TARDE:
//   W1: B lee los registros DESPUÉS de que A borró el del rev 1 → no ve ningún registro → rompeSellosFallo no quita nada → A ve el
//       sello, lo borra y suelta.
//   W2: B leyó los registros ANTES (ve el del rev 1) pero quita su sello DESPUÉS de que A ya lo borró → no quita nada útil.
// Esperado según el mandato (escrito a mano): un ACK de rev 1 no debe dejar a rev 2 sin señal durable. Lo que se mide aquí: lo que
// queda en localStorage de «recetas» (lo único que ve una pestaña NUEVA de la misma cuenta, que no tiene la memoria ni la copia de
// sesión de B). Si queda vacío, la señal durable de rev 2 se perdió en esa ventana.
const P = ALM_PRE + DUENO + "/fallo_sec/recetas/";
const regs = () => Object.keys(localStorage).filter(x=>x.indexOf(P)===0).sort().map(x=>x.slice(P.length));
const limpia = () => { Object.keys(localStorage).filter(x=>x.indexOf(ALM_PRE + DUENO + "/fallo_sec")===0).forEach(x=>localStorage.removeItem(x)); try{ Object.keys(sessionStorage).filter(x=>/fallo/.test(x)).forEach(x=>sessionStorage.removeItem(x)); }catch(e){} cargaFallo(); };
const g0 = Storage.prototype.getItem, r0 = Storage.prototype.removeItem;
const vuelta = modo => {
  limpia(); marcaFallo("recetas", {ficha:true, seq: 1, gen: DUENO, rev: 1}); const f = fichaRecepcion(1); f.rev = 1; const antes = regs();
  let borrado = false, hecho = false, vistosPorB = null;
  // lo que hace B (pestaña sin espacio, mismo almacenamiento), con SU código real: rompeSellosFallo lee los registros y quita sus sellos
  const B_lee = () => { vistosPorB = (leeRegistrosFallo()["recetas"] || []).map(x=>x.op); };
  const B_quita = () => { (vistosPorB || []).forEach(op=>{ try{ r0.call(localStorage, selloFalloR("recetas", op)); }catch(e){} }); };
  Storage.prototype.removeItem = function(c){ const r = r0.call(this, c);
    if(this===localStorage && String(c).indexOf(P)===0 && !/\/s$/.test(c)) borrado = true;              // A borró el registro
    if(modo==="W2" && !hecho && this===localStorage && /\/s$/.test(String(c)) && String(c).indexOf(P)===0){ hecho = true; B_quita(); }   // B quita tarde
    return r; };
  Storage.prototype.getItem = function(c){
    if(modo==="W1" && !hecho && borrado && this===localStorage && /\/s$/.test(String(c)) && String(c).indexOf(P)===0){ hecho = true; B_lee(); B_quita(); }
    return g0.call(this, c); };
  if(modo==="W2"){ B_lee(); }   // B leyó ANTES de que A empiece a borrar
  let s; try{ s = sueltaFallo("recetas", f); } finally { Storage.prototype.removeItem = r0; Storage.prototype.getItem = g0; }
  refrescaFallo(); const r = {modo, antes, vistosPorB, suelta: s, quedaEnAlmacenamiento: regs(), estadoA: estadoSeccion("recetas")};
  limpia(); return r; };
// control: la intercalación del auditor (B quita el sello ANTES del borrado del registro) sigue cerrada
const control = (() => { limpia(); marcaFallo("recetas", {ficha:true, seq: 1, gen: DUENO, rev: 1}); const f = fichaRecepcion(1); f.rev = 1; let hecho = false;
  Storage.prototype.removeItem = function(c){ if(!hecho && this===localStorage && String(c).indexOf(P)===0 && !/\/s$/.test(c)){ hecho = true; rompeSellosFallo("recetas"); } return r0.call(this, c); };
  let s; try{ s = sueltaFallo("recetas", f); } finally { Storage.prototype.removeItem = r0; } refrescaFallo();
  const r = {modo: "auditor (control)", suelta: s, quedaEnAlmacenamiento: regs(), estadoA: estadoSeccion("recetas")}; limpia(); return r; })();
const r07 = (() => { limpia(); const antes = fichaRecepcion(1); antes.rev = 1; marcaFallo("recetas", {ficha:true, seq: 1, gen: DUENO, rev: 1}); rompeSellosFallo("recetas"); refrescaFallo();
  const sAntes = sueltaFallo("recetas", antes); const res = [5, 6, 7].map(rv=>{ const f = fichaRecepcion(rv); f.rev = rv; return {rev: rv, suelta: sueltaFallo("recetas", f), regs: regs(), estado: estadoSeccion("recetas")}; });
  const r = {fichaAnteriorSuelta: sAntes, posteriores: res}; limpia(); return r; })();
return {control, W1: vuelta("W1"), W2: vuelta("W2"), r07, idb: typeof indexedDB, locks: typeof (navigator.locks||{}).request};
