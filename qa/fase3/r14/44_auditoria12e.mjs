// AUDITORÍA 12 · BLOQUE C3 (R23-AUD-10 con sincronización real entre equipos y pestañas; NEW-09 ids «~n» de «Eliminados por revisar»).
// Lo esperado sale de la REGLA del mandato, escrita a mano ANTES de ejecutar:
//  · una restauración que no se pudo guardar no se confirma: ninguna otra pestaña ni equipo la toma por un borrado; nada se pierde y la
//    entrada sigue por revisar (una sola vez). Con espacio, restaurar deja el registro UNA vez en todos, también tras recargar.
//  · errores 409/500 del servidor después de restaurar no pierden ni duplican.
//  · dos restauraciones seguidas y la misma restauración pedida dos veces: cada registro una vez.
//  · NEW-09: una entrada por revisar creada en un equipo que aún no recibió la lápida de una entrada ANTERIOR con el mismo id (otro
//    equipo la restauró y luego volvió a borrar el registro) no desaparece por esa lápida: si el registro no está vivo en ninguna parte,
//    su copia sigue por revisar, una sola vez, en los dos equipos.
//  · importar dos veces el mismo respaldo no duplica la entrada.
// Equipos A y B con la misma cuenta (servidor del repositorio sobre SQLite en memoria; no es D1 de Cloudflare), A con una segunda
// pestaña A2. Datos SINTÉTICOS.
export default h => {
  const {paso, cierra, espera, pestana, ronda, dosEquipos} = h;
  const PREP = String.raw`
  window.__r23 = () => (S.recetas||[]).filter(r=>/^qa23-/.test(r.id)).map(r=>r.id).sort();
  window.__ponRecetas23 = ids => { S.recetas = (S.recetas||[]).filter(r=>!/^qa23-/.test(r.id)).concat(ids.map(id=>({id, nombre:"Receta QA23 " + id.slice(-2), franja:"Almuerzo", porciones:1, ing:[], pasos:["Servir."]}))); guardar("recetas"); return true; };
  window.__borra23 = id => { S.recetas = S.recetas.filter(r=>r.id!==id); guardar("recetas"); return true; };
  window.__nRev23 = id => (S.prefs.borradosRevisar||[]).filter(y=>JSON.stringify(y).indexOf('"' + id + '"')>=0).length;
  window.__idRev23 = id => { const x = (S.prefs.borradosRevisar||[]).find(y=>JSON.stringify(y).indexOf('"' + id + '"')>=0); return x ? x.id : null; };
  window.__sinGuardar23 = clave => { const s0 = window.__s1_23 = window.__s1_23 || Storage.prototype.setItem;
    Storage.prototype.setItem = function(k, v){ if(String(k)===clave) throw new DOMException("lleno QA23", "QuotaExceededError"); return s0.call(this, k, v); }; return true; };
  window.__conGuardar23 = () => { if(window.__s1_23) Storage.prototype.setItem = window.__s1_23; window.__s1_23 = null; return true; };
  `;
  const prep = p => p.evaluate(P=>(0,eval)(P), PREP);
  const respaldo = p => p.evaluate(()=>{ const datos = {}; CLAVES.forEach(k=>{ datos[k] = JSON.parse(JSON.stringify(S[k])); }); return JSON.stringify({version:"0.1", fecha: hoyISO(), datos}); });
  const importa = async (p, texto) => { await p.evaluate(()=>{ SUBVISTA = null; ir("perfil"); render(); return true; });
    await p.setInputFiles("#archivo-import", {name:"respaldo_qa23.json", mimeType:"application/json", buffer: Buffer.from(texto)});
    await p.waitForSelector("#cf-si", {timeout: 10000}); await p.click("#cf-si"); await espera(1000); };
  const una = (x, id) => Array.isArray(x) && x.filter(y=>y===id).length===1;
  const sin = (x, id) => Array.isArray(x) && !x.includes(id);
  const PREPARA = async (nav, base, conA2) => { const D = await dosEquipos(nav, base); await prep(D.A.pag); await prep(D.B.pag);
    await D.A.pag.evaluate(()=>__ponRecetas23(["qa23-r1","qa23-r2","qa23-r3"])); await espera(500); await ronda([D.A.pag, D.B.pag], 2);
    if(conA2){ const t = await D.A.pag.evaluate(()=>Date.now()); D.A2 = await pestana(D.A.ctx, base, {reloj: t}); await prep(D.A2); await espera(400); }
    return D; };
  // r1 (y r2 si se pide) borrados sin conexión en A; se importa un respaldo que los trae; se sincroniza: quedan «por revisar»
  const porRevisar = async (D, ids) => { const texto = await respaldo(D.A.pag); D.A.red.estado = "caida";
    for(const id of ids) await D.A.pag.evaluate(i=>__borra23(i), id); await espera(700); await importa(D.A.pag, texto);
    D.A.red.estado = "ok"; await ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 1); return texto; };
  return {
  async "AUD12E-R23"(nav, base){
    const cs = [];
    await paso(cs, "AUD12.E10a (R23-AUD-10 + B10m, la restauración no se pudo guardar) r1 queda por revisar; en A el teléfono NO deja guardar la sección recetas y la persona restaura: se rechaza. Luego la PRIMERA en sincronizar es la otra pestaña A2, después B y A. Esperado: r1 no está en A, A2 ni B, y su copia sigue por revisar UNA vez en A y en B (nada se perdió). Control: con espacio, restaurar deja r1 UNA vez en A, A2 y B, también tras recargar A2, y la entrada sale",
      async ()=>{ const D = await PREPARA(nav, base, true);
        try{ await porRevisar(D, ["qa23-r1"]); const id = await D.A.pag.evaluate(()=>__idRev23("qa23-r1"));
          const rest = id ? await D.A.pag.evaluate(i=>{ __sinGuardar23(claveLocal("recetas")); try{ return restauraBorrado(i); } finally { __conGuardar23(); } }, id) : null;
          await espera(600); await ronda([D.A2, D.B.pag, D.A.pag, D.B.pag, D.A2], 1);
          const fA = await D.A.pag.evaluate(()=>__r23()), fA2 = await D.A2.evaluate(()=>__r23()), fB = await D.B.pag.evaluate(()=>__r23());
          const nA = await D.A.pag.evaluate(()=>__nRev23("qa23-r1")), nB = await D.B.pag.evaluate(()=>__nRev23("qa23-r1"));
          const id2 = await D.A.pag.evaluate(()=>__idRev23("qa23-r1")), rest2 = id2 ? await D.A.pag.evaluate(i=>restauraBorrado(i), id2) : null;
          await espera(600); await ronda([D.A2, D.B.pag, D.A.pag, D.B.pag, D.A2], 1);
          const gA = await D.A.pag.evaluate(()=>__r23()), gA2 = await D.A2.evaluate(()=>__r23()), gB = await D.B.pag.evaluate(()=>__r23());
          await h.recarga(D.A2); await prep(D.A2); await ronda([D.A2, D.B.pag], 1);
          const hA2 = await D.A2.evaluate(()=>__r23()), hB = await D.B.pag.evaluate(()=>__r23()), mA = await D.A.pag.evaluate(()=>__nRev23("qa23-r1"));
          const r = {id, rest, fA, fA2, fB, nA, nB, id2, rest2, gA, gA2, gB, hA2, hB, mA};
          return {ok: !!id && rest===false && sin(fA, "qa23-r1") && sin(fA2, "qa23-r1") && sin(fB, "qa23-r1") && nA===1 && nB===1
            && rest2===true && [gA, gA2, gB, hA2, hB].every(x=>una(x, "qa23-r1")) && mA===0, det: r}; }
        finally{ await cierra(D.A, D.B); } });
    await paso(cs, "AUD12.E10b (R23-AUD-10, errores del servidor después de restaurar) r1 se restaura (con espacio); la primera subida de A responde 500 y la siguiente 409; después el servidor responde normal. Esperado: r1 UNA vez en A y en B, sin entradas por revisar de r1",
      async ()=>{ const D = await PREPARA(nav, base, false);
        try{ await porRevisar(D, ["qa23-r1"]); const id = await D.A.pag.evaluate(()=>__idRev23("qa23-r1")); const rest = id ? await D.A.pag.evaluate(i=>restauraBorrado(i), id) : null;
          let n = 0; await D.A.ctx.route(/\/api\/sync/, async route=>{ const rq = route.request(); if(rq.method()==="PUT" && n < 2){ n++; return route.fulfill({status: n===1 ? 500 : 409, headers:{"content-type":"application/json"}, body: JSON.stringify({error: "QA23 " + (n===1 ? 500 : 409)})}); } return route.fallback(); });
          await espera(500); await ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag, D.A.pag, D.B.pag], 1);
          const gA = await D.A.pag.evaluate(()=>__r23()), gB = await D.B.pag.evaluate(()=>__r23()), nA = await D.A.pag.evaluate(()=>__nRev23("qa23-r1")), nB = await D.B.pag.evaluate(()=>__nRev23("qa23-r1"));
          const r = {id, rest, errores: n, gA, gB, nA, nB};
          return {ok: rest===true && n===2 && una(gA, "qa23-r1") && una(gB, "qa23-r1") && nA===0 && nB===0, det: r}; }
        finally{ await cierra(D.A, D.B); } });
    await paso(cs, "AUD12.E10c (R23-AUD-10, dos restauraciones y la misma dos veces; cuentas) r1 y r2 por revisar; se restaura r1, se restaura r2 y se vuelve a pedir r1 (ya no está por revisar: no hace nada). En otra cuenta del mismo equipo la restauración de esa entrada no existe. Esperado: r1 y r2 UNA vez en A y en B, sin entradas por revisar",
      async ()=>{ const D = await PREPARA(nav, base, false);
        try{ await porRevisar(D, ["qa23-r1","qa23-r2"]); const i1 = await D.A.pag.evaluate(()=>__idRev23("qa23-r1")), i2 = await D.A.pag.evaluate(()=>__idRev23("qa23-r2"));
          const otra = await D.A.pag.evaluate(i=>{ const d0 = DUENO; cambiaDueno("qa23-otra-cuenta"); let r; try{ r = {rest: restauraBorrado(i), recetas: (S.recetas||[]).filter(x=>/^qa23-/.test(x.id)).length}; } finally { cambiaDueno(d0); } return r; }, i1);
          const r1 = await D.A.pag.evaluate(i=>restauraBorrado(i), i1), r2 = await D.A.pag.evaluate(i=>restauraBorrado(i), i2), r1b = await D.A.pag.evaluate(i=>restauraBorrado(i), i1);
          await espera(600); await ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 1);
          const gA = await D.A.pag.evaluate(()=>__r23()), gB = await D.B.pag.evaluate(()=>__r23()), nA = await D.A.pag.evaluate(()=>__nRev23("qa23-r1") + __nRev23("qa23-r2"));
          const r = {i1, i2, otra, r1, r2, r1b, gA, gB, nA};
          return {ok: otra.rest===false && otra.recetas===0 && r1===true && r2===true && r1b===false && [gA, gB].every(x=>una(x, "qa23-r1") && una(x, "qa23-r2")) && nA===0, det: r}; }
        finally{ await cierra(D.A, D.B); } });
    await paso(cs, "AUD12.E10d (NEW-09, lápida recibida en la MISMA vuelta; primera versión: su condición previa «A ya tiene la entrada antes de sincronizar» era errónea —la entrada se crea al sincronizar— y se quitó; la carrera real es E10f) r1 se borra y se sincroniza; A queda sin conexión. B importa el respaldo (r1 por revisar), sincroniza, RESTAURA r1, sincroniza, lo BORRA otra vez y sincroniza. A, sin saber nada de eso, importa el mismo respaldo (r1 por revisar, con el mismo id de origen) y se conecta. Esperado: r1 no está vivo en ninguna parte, así que su copia sigue por revisar UNA vez en A y en B (la lápida de la entrada anterior no se la lleva)",
      async ()=>{ const D = await PREPARA(nav, base, false);
        try{ const texto = await respaldo(D.A.pag); await D.A.pag.evaluate(()=>__borra23("qa23-r1")); await espera(600); await ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 1);
          D.A.red.estado = "caida";
          await importa(D.B.pag, texto); await ronda([D.B.pag], 2); const idB = await D.B.pag.evaluate(()=>__idRev23("qa23-r1"));
          const restB = idB ? await D.B.pag.evaluate(i=>restauraBorrado(i), idB) : null; await espera(500); await ronda([D.B.pag], 2);
          await D.B.pag.evaluate(()=>__borra23("qa23-r1")); await espera(600); await ronda([D.B.pag], 2); const bB = await D.B.pag.evaluate(()=>__r23());
          await importa(D.A.pag, texto); const idA = await D.A.pag.evaluate(()=>__idRev23("qa23-r1"));
          D.A.red.estado = "ok"; await ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag, D.A.pag], 1);
          const fA = await D.A.pag.evaluate(()=>__r23()), fB = await D.B.pag.evaluate(()=>__r23()), nA = await D.A.pag.evaluate(()=>__nRev23("qa23-r1")), nB = await D.B.pag.evaluate(()=>__nRev23("qa23-r1"));
          const r = {idB, restB, bB, idA, fA, fB, nA, nB};
          return {ok: !!idB && restB===true && sin(bB, "qa23-r1") && sin(fA, "qa23-r1") && sin(fB, "qa23-r1") && nA===1 && nB===1, det: r}; }
        finally{ await cierra(D.A, D.B); } });
    await paso(cs, "AUD12.E10e (NEW-09, importar dos veces) r1 se borra sin conexión y se importa DOS veces el mismo respaldo que lo trae; se sincroniza. Esperado: r1 no revive y su copia está por revisar UNA sola vez en A y en B",
      async ()=>{ const D = await PREPARA(nav, base, false);
        try{ const texto = await respaldo(D.A.pag); D.A.red.estado = "caida"; await D.A.pag.evaluate(()=>__borra23("qa23-r1")); await espera(700);
          await importa(D.A.pag, texto); await importa(D.A.pag, texto); D.A.red.estado = "ok"; await ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 1);
          const fA = await D.A.pag.evaluate(()=>__r23()), fB = await D.B.pag.evaluate(()=>__r23()), nA = await D.A.pag.evaluate(()=>__nRev23("qa23-r1")), nB = await D.B.pag.evaluate(()=>__nRev23("qa23-r1"));
          const r = {fA, fB, nA, nB}; return {ok: sin(fA, "qa23-r1") && sin(fB, "qa23-r1") && nA===1 && nB===1, det: r}; }
        finally{ await cierra(D.A, D.B); } });
    await paso(cs, "AUD12.E10f (NEW-09, lápida AÚN NO recibida: la carrera) r1 se borra y se sincroniza. A importa el respaldo y sincroniza: crea su entrada por revisar de r1 (aún no la sube) y queda sin conexión. B importa el MISMO respaldo (misma entrada, mismo id de origen), sincroniza, la RESTAURA, sincroniza, BORRA r1 otra vez y sincroniza. A se conecta. Esperado: r1 no está vivo en ninguna parte, así que la copia de A sigue por revisar UNA vez en A y en B (la lápida de la entrada que B restauró no se la lleva)",
      async ()=>{ const D = await PREPARA(nav, base, false);
        try{ const texto = await respaldo(D.A.pag); await D.A.pag.evaluate(()=>__borra23("qa23-r1")); await espera(600); await ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 1);
          await importa(D.A.pag, texto); await ronda([D.A.pag], 1); const idA = await D.A.pag.evaluate(()=>__idRev23("qa23-r1")); D.A.red.estado = "caida";
          await importa(D.B.pag, texto); await ronda([D.B.pag], 2); const idB = await D.B.pag.evaluate(()=>__idRev23("qa23-r1"));
          const restB = idB ? await D.B.pag.evaluate(i=>restauraBorrado(i), idB) : null; await espera(500); await ronda([D.B.pag], 2); const vB = await D.B.pag.evaluate(()=>__r23());
          await D.B.pag.evaluate(()=>__borra23("qa23-r1")); await espera(600); await ronda([D.B.pag], 2); const bB = await D.B.pag.evaluate(()=>__r23());
          D.A.red.estado = "ok"; await ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag, D.A.pag], 1);
          const fA = await D.A.pag.evaluate(()=>__r23()), fB = await D.B.pag.evaluate(()=>__r23()), nA = await D.A.pag.evaluate(()=>__nRev23("qa23-r1")), nB = await D.B.pag.evaluate(()=>__nRev23("qa23-r1"));
          const r = {idA, idB, mismo: idA===idB, restB, vB, bB, fA, fB, nA, nB};
          return {ok: !!idA && !!idB && restB===true && una(vB, "qa23-r1") && sin(bB, "qa23-r1") && sin(fA, "qa23-r1") && sin(fB, "qa23-r1") && nA===1 && nB===1, det: r}; }
        finally{ await cierra(D.A, D.B); } });
    return {checks: cs};
  }};
};
