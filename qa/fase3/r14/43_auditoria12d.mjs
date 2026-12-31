// AUDITORÍA 12 · BLOQUE C2 (R23-AUD-06: la única marca durable de un fallo nuevo desaparecía; R23-AUD-10: una restauración se sellaba
// y salía de «por revisar» antes de quedar guardada). Datos SINTÉTICOS. Lo esperado sale de la REGLA del mandato, escrita a mano ANTES
// de ejecutar (no se calcula con el código probado):
//  · R23-06: la confirmación (ACK) de un fallo anterior NO cierra uno nuevo. Si otra pestaña no pudo guardar el registro de su fallo
//    nuevo y solo alcanzó a quitar el sello del registro anterior (su única señal durable), la limpieza de la pestaña que confirma no
//    puede borrar esa señal: queda el registro (sin sello) y una TERCERA pestaña ve la sección en fallo. Un fallo que no se pudo
//    guardar en el almacenamiento común sigue tras recargar esa pestaña (copia de la sesión de la pestaña) y, si tampoco eso se puede,
//    la pestaña lo dice (estado bloqueado: «no cierres ni recargues»). Controles: un solo fallo se limpia con su ACK; un fallo nuevo
//    durable queda hasta SU ACK; cada cuenta ve solo lo suyo; mover el reloj no cambia nada (no se usa la hora).
//  · R23-10: restaurar un borrado no se confirma (no se sella para la sincronización ni sale de «Eliminados por revisar») hasta que el
//    registro restaurado quedó GUARDADO. Si el teléfono no deja guardar la sección, la restauración se rechaza: la sección y la lista
//    de revisión quedan como estaban (en memoria y en lo guardado) y no queda ningún sello de restauración.
// Barrera real: en la pestaña que limpia, la PRIMERA eliminación de un registro de fallo ejecuta antes, sobre el mismo almacenamiento
// del navegador, lo que hace la otra pestaña sin espacio (intentar escribir su registro → falla → quitar el sello del registro anterior).
// Las pestañas son páginas reales del mismo contexto (mismo almacenamiento). Servidor del repositorio sobre SQLite en memoria.
export default h => {
  const {abre, paso, cierra, espera, pestana} = h;
  const PREP = String.raw`
  window.__regs23 = k => { const p = ALM_PRE + DUENO + "/fallo_sec/" + k + "/"; return Object.keys(localStorage).filter(x=>x.indexOf(p)===0).sort().map(x=>x.slice(p.length)); };
  window.__limpia23 = () => { const p = ALM_PRE + DUENO + "/"; Object.keys(localStorage).filter(x=>x.indexOf(p + "fallo_sec")===0).forEach(x=>localStorage.removeItem(x)); try{ Object.keys(sessionStorage).filter(x=>/fallo/.test(x)).forEach(x=>sessionStorage.removeItem(x)); }catch(e){} cargaFallo(); return true; };
  // sin espacio para la marca: setItem de las claves de la marca (y, si se pide, de la copia de la sesión) lanza QuotaExceededError
  window.__lleno23 = total => { const s0 = window.__s0_23 = window.__s0_23 || Storage.prototype.setItem;
    Storage.prototype.setItem = function(k, v){ if(String(k).indexOf(ALM_PRE + DUENO + "/fallo_sec")===0 || (total && this===sessionStorage)) throw new DOMException("lleno QA23", "QuotaExceededError"); return s0.call(this, k, v); }; return true; };
  window.__vacio23 = () => { if(window.__s0_23) Storage.prototype.setItem = window.__s0_23; return true; };
  // BARRERA: antes de la PRIMERA eliminación de un registro de fallo de k en esta pestaña, se ejecuta f (lo que hace la otra pestaña)
  window.__barrera23 = (k, f) => { const r0 = window.__r0_23 = window.__r0_23 || Storage.prototype.removeItem, p = ALM_PRE + DUENO + "/fallo_sec/" + k + "/"; let hecho = false;
    Storage.prototype.removeItem = function(c){ if(!hecho && this===localStorage && String(c).indexOf(p)===0 && !/\/s$/.test(c)){ hecho = true; f(); } return r0.call(this, c); }; return true; };
  window.__sinBarrera23 = () => { if(window.__r0_23) Storage.prototype.removeItem = window.__r0_23; return true; };
  // lo que hace, en el almacenamiento, una pestaña sin espacio que marca un fallo NUEVO de k: no puede escribir; solo quitar sellos
  //   (su escritura falla por espacio, así que no deja nada escrito; la pestaña que limpia sí puede escribir: acaba de liberar ese espacio)
  window.__otraSinEspacio23 = k => () => { const p = ALM_PRE + DUENO + "/fallo_sec/" + k + "/", r0 = window.__r0_23 || Storage.prototype.removeItem;
    Object.keys(localStorage).filter(x=>x.indexOf(p)===0 && /\/s$/.test(x)).forEach(x=>r0.call(localStorage, x)); };
  // R23-10: el montaje del auditor
  window.__rest23 = () => { SYNC.codigo = "QA"; SYNC.est = {recetas:{}}; SYNC.tum = {recetas:{"i:r":[5, "QA"]}, prefs:{}}; SYNC.L = 5; SYNC.dev = "QA"; S.recetas = [];
    S.prefs.borradosRevisar = [{id:"br-r", k:"recetas", c:"i:r", valor:{id:"r", nombre:"Receta QA", ing:[]}}]; guardaPendienteYa(); guardar("recetas","prefs"); return guardaPendienteYa(); };
  window.__sinGuardar23 = clave => { const s0 = window.__s1_23 = window.__s1_23 || Storage.prototype.setItem;
    Storage.prototype.setItem = function(k, v){ if(String(k)===clave) throw new DOMException("lleno QA23", "QuotaExceededError"); return s0.call(this, k, v); }; return true; };
  window.__conGuardar23 = () => { if(window.__s1_23) Storage.prototype.setItem = window.__s1_23; return true; };
  window.__disco23 = () => { const rec = ALM.get("recetas") || [], pr = ALM.get("prefs") || {}, sy = ALM.get("sync") || {};
    return {recetas: rec.map(r=>r.id), revisar: (pr.borradosRevisar || []).map(x=>x.id), sello: sy.est && sy.est.recetas ? sy.est.recetas["i:r"] || null : null, tum: sy.tum && sy.tum.recetas ? sy.tum.recetas["i:r"] || null : null}; };
  `;
  const corre = (pag, fn) => pag.evaluate(async ([P, f])=>{ (0,eval)(P); return await (0,eval)("(" + f + ")")(); }, [PREP, String(fn)]);
  const prep = p => p.evaluate(P=>(0,eval)(P), PREP);
  return {
  async "AUD12D-R23"(nav, base){
    const E = await abre(nav, base); const {pag} = E; const cs = [];
    const caso = async (nombre, fn, f) => paso(cs, nombre, async ()=>{ const r = await corre(pag, fn); return {ok: !!f(r), det: r}; });
    const tercera = async () => { const t = await pag.evaluate(()=>Date.now()); const C = await pestana(E.ctx, base, {reloj: t}); await prep(C);
      try{ return await C.evaluate(()=>{ refrescaFallo(); return {estado: estadoSeccion("recetas"), regs: __regs23("recetas")}; }); } finally { await C.close().catch(()=>{}); } };
    try{
    // ───────── R23-AUD-06 ─────────
    await paso(cs, "AUD12.D6a (R23-AUD-06, montaje del auditor) A tiene un fallo de «recetas» (rev 1) y una copia recibida y guardada que lo cubre; JUSTO antes de que A borre el registro, otra pestaña sin espacio intenta guardar su fallo NUEVO (rev 2), no puede y quita el sello del registro anterior. Esperado: A no se lleva esa señal; una TERCERA pestaña (real) ve «recetas» en fallo",
      async ()=>{ const r = await corre(pag, `()=>{ __limpia23(); marcaFallo("recetas", {ficha:true, seq: 1, gen: DUENO, rev: 1}); const f = fichaRecepcion(1); f.rev = 1; const antes = __regs23("recetas");
          __barrera23("recetas", __otraSinEspacio23("recetas")); let s; try{ s = sueltaFallo("recetas", f); } finally { __sinBarrera23(); }
          refrescaFallo(); return {antes, suelta: s, despues: __regs23("recetas"), estado: estadoSeccion("recetas")}; }`);
        const C = await tercera(); const det = {r, C};
        return {ok: r.antes.length===2 && C.estado==="fallo" && C.regs.length >= 1 && r.estado==="fallo", det}; });
    await paso(cs, "AUD12.D6b (R23-AUD-06, el otro orden) la otra pestaña sin espacio actúa ANTES de que A confirme (quita el sello); A confirma con una copia pedida antes de ver eso: no suelta; la tercera pestaña ve «recetas» en fallo",
      async ()=>{ const r = await corre(pag, `()=>{ __limpia23(); marcaFallo("recetas", {ficha:true, seq: 1, gen: DUENO, rev: 1}); const f = fichaRecepcion(1); f.rev = 1; __otraSinEspacio23("recetas")();
          const s = sueltaFallo("recetas", f); refrescaFallo(); return {suelta: s, despues: __regs23("recetas"), estado: estadoSeccion("recetas")}; }`);
        const C = await tercera(); return {ok: r.estado==="fallo" && C.estado==="fallo", det: {r, C}}; });
    await paso(cs, "AUD12.D6c (R23-AUD-06, dos fallos nuevos en otra pestaña REAL sin espacio) A tiene un fallo de «recetas» (rev 1) y ya pidió la copia que lo cubre; B (pestaña real) no puede guardar los registros de «recetas» ni de «plan»; luego A aplica esa copia y suelta: B sigue con las dos secciones en fallo, y tras RECARGAR B las sigue viendo (copia de la sesión de la pestaña)",
      async ()=>{ const t = await pag.evaluate(()=>Date.now()); const B = await pestana(E.ctx, base, {reloj: t}); await prep(B);
        try{ await corre(pag, `()=>{ __limpia23(); marcaFallo("recetas", {ficha:true, seq: 1, gen: DUENO, rev: 1}); window.__fA23 = fichaRecepcion(1); return true; }`); await espera(300);
          await B.evaluate(()=>{ refrescaFallo(); __lleno23(false); try{ marcaFallo("recetas", {ficha:true, seq: 1, gen: DUENO, rev: 2}); marcaFallo("plan", {ficha:true, seq: 1, gen: DUENO, rev: 2}); } finally { __vacio23(); } return true; });
          const sA = await corre(pag, `()=>sueltaFallo("recetas", window.__fA23)`); await espera(300);
          const b1 = await B.evaluate(()=>{ refrescaFallo(); return {recetas: estadoSeccion("recetas"), plan: estadoSeccion("plan")}; });
          await h.recarga(B); await prep(B); const b2 = await B.evaluate(()=>{ refrescaFallo(); return {recetas: estadoSeccion("recetas"), plan: estadoSeccion("plan")}; });
          return {ok: b1.recetas==="fallo" && b1.plan==="fallo" && b2.recetas==="fallo" && b2.plan==="fallo", det: {sA, b1, b2}}; }
        finally{ await B.evaluate(()=>{ try{ Object.keys(sessionStorage).filter(x=>/fallo/.test(x)).forEach(x=>sessionStorage.removeItem(x)); }catch(e){} return true; }).catch(()=>{}); await B.close().catch(()=>{}); } });
    await caso("AUD12.D6d (R23-AUD-06, sin espacio en NINGUNA parte) si ni el registro ni la copia de la sesión se pueden guardar, la sección queda en fallo en la pestaña, el navegador pregunta antes de cerrar y la pestaña queda BLOQUEADA para esa marca (lo dice: estado de persistencia sin copia)",
      `()=>{ __limpia23(); __lleno23(true); try{ marcaFallo("despensa", {ficha:true, seq: 1, gen: DUENO, rev: 3}); } finally { __vacio23(); }
        const r = {estado: estadoSeccion("despensa"), mem: Object.keys(FALLO_SOLO_MEM), bloqueo: typeof FALLO_BLOQUEADO!=="undefined" ? [...FALLO_BLOQUEADO] : null};
        __limpia23(); return r; }`,
      r=>r.estado==="fallo" && r.mem.includes("despensa") && Array.isArray(r.bloqueo) && r.bloqueo.includes("despensa"));
    await caso("AUD12.D6e (R23-AUD-06, sellos huérfanos y registros sin sello) un sello SIN registro se limpia y no cuenta como fallo; un registro SIN sello sí cuenta y una copia pedida antes de verlo no lo suelta",
      `()=>{ __limpia23(); const p = ALM_PRE + DUENO + "/fallo_sec/"; localStorage.setItem(p + "compras/op-huerfano/s", "1"); refrescaFallo(); const huerfano = {estado: estadoSeccion("compras"), regs: __regs23("compras")};
        const f = fichaRecepcion(9); localStorage.setItem(p + "registro/op-roto", JSON.stringify({rev: 4, gen: DUENO})); refrescaFallo(); const s = sueltaFallo("registro", f);
        const roto = {estado: estadoSeccion("registro"), suelta: s}; __limpia23(); return {huerfano, roto}; }`,
      r=>r.huerfano.estado!=="fallo" && r.huerfano.regs.length===0 && r.roto.estado==="fallo" && r.roto.suelta===false);
    await caso("AUD12.D6f (R23-AUD-06, controles) un solo fallo (rev 1) se limpia con su ACK (registro y sello); un fallo nuevo DURABLE (rev 2) marcado después queda hasta SU ACK (una copia de rev 1 no lo suelta; una de rev 2 pedida después de verlo sí); con el reloj una hora ATRÁS da lo mismo",
      `()=>{ const vuelta = () => { __limpia23(); marcaFallo("precios", {ficha:true, seq: 1, gen: DUENO, rev: 1}); const f1 = fichaRecepcion(1); f1.rev = 1; const s1 = sueltaFallo("precios", f1), r1 = __regs23("precios").length;
          marcaFallo("precios", {ficha:true, seq: 1, gen: DUENO, rev: 1}); const f1b = fichaRecepcion(1); f1b.rev = 1; marcaFallo("precios", {ficha:true, seq: 1, gen: DUENO, rev: 2});
          const s2 = sueltaFallo("precios", f1b), e2 = estadoSeccion("precios"), f2 = fichaRecepcion(2); f2.rev = 2; const s3 = sueltaFallo("precios", f2), r3 = __regs23("precios").length, e3 = estadoSeccion("precios");
          return {s1, r1, s2, e2, s3, r3, e3}; };
        const a = vuelta(), D0 = Date.now; let b; try{ Date.now = () => D0() - 3600000; b = vuelta(); } finally { Date.now = D0; } __limpia23(); return {a, b}; }`,
      r=>[r.a, r.b].every(v=>v.s1===true && v.r1===0 && v.s2===false && v.e2==="fallo" && v.s3===true && v.r3===0 && v.e3!=="fallo"));
    await caso("AUD12.D6g (R23-AUD-06, cuentas) el fallo de la cuenta A no se suelta con una copia de la cuenta B; al cambiar a B no se ve; al volver a A sigue (también el que quedó solo en la sesión)",
      `()=>{ __limpia23(); const d0 = DUENO; marcaFallo("recetas", {ficha:true, seq: 1, gen: DUENO, rev: 1}); __lleno23(false); try{ marcaFallo("plan", {ficha:true, seq: 1, gen: DUENO, rev: 1}); } finally { __vacio23(); }
        const fB = {ficha:true, seq: fichaRecepcion().seq + 5, gen: "qa23-otra-cuenta", rev: 9}; const s = sueltaFallo("recetas", fB);
        cambiaDueno("qa23-otra-cuenta"); const enB = {recetas: estadoSeccion("recetas"), plan: estadoSeccion("plan")}; cambiaDueno(d0); const deVuelta = {recetas: estadoSeccion("recetas"), plan: estadoSeccion("plan")};
        __limpia23(); return {s, enB, deVuelta}; }`,
      r=>r.s===false && r.enB.recetas!=="fallo" && r.enB.plan!=="fallo" && r.deVuelta.recetas==="fallo" && r.deVuelta.plan==="fallo");
    // ───────── R23-AUD-10 ─────────
    await caso("AUD12.D10a (R23-AUD-10, montaje del auditor) sincronización «QA» con la lápida de «i:r» (L 5), «Receta QA» por revisar; el teléfono NO deja guardar ma_8/<cuenta>/recetas: restaurar se RECHAZA, en memoria y en lo guardado la receta sigue fuera y la revisión sigue en la lista, y no queda ningún sello de restauración (est) en lo guardado",
      `()=>{ __limpia23(); const ok0 = __rest23(); const clave = claveLocal("recetas"); __sinGuardar23(clave); let rest, pend;
        try{ rest = restauraBorrado("br-r"); pend = guardaPendienteYa(); } finally { __conGuardar23(); }
        const mem = {recetas: (S.recetas||[]).map(r=>r.id), revisar: (S.prefs.borradosRevisar||[]).map(x=>x.id), sello: SYNC.est && SYNC.est.recetas ? SYNC.est.recetas["i:r"] || null : null};
        const disco = __disco23(); SYNC.codigo = null; SYNC.est = {}; SYNC.tum = {}; S.prefs.borradosRevisar = []; S.recetas = []; guardar("recetas","prefs"); guardaPendienteYa(); guardaSync();
        return {ok0, rest, pend, mem, disco}; }`,
      r=>r.ok0===true && r.rest===false && !r.mem.recetas.includes("r") && r.mem.revisar.includes("br-r") && r.mem.sello===null && !r.disco.recetas.includes("r") && r.disco.revisar.includes("br-r") && r.disco.sello===null);
    /* D10b · primera versión (corrida sobre 6b12c20, conservada en corridas/aud12d_candidato_6b12c20.json) esperaba, si fallaba solo la
       lista (prefs), «receta guardada y entrada aún por revisar». Se cambió ANTES de corregir, por la regla del mandato («no confirmar
       ni retirar hasta que todo esté comprometido» y «sin duplicados silenciosos»): una receta viva sin sello y con su entrada por revisar
       vuelve a aparecer como «copia anterior» en la próxima sincronización y crea una SEGUNDA entrada. Lo esperado ahora: todo o nada. */
    await caso("AUD12.D10b (R23-AUD-10, cada fallo por separado y juntos) que falle solo la lista de revisión (prefs), solo el estado de sincronización (sync) o las tres: la restauración se RECHAZA y NADA cambia (memoria y guardado: la receta fuera, la entrada por revisar, sin sello ni marca de restauración); con espacio, restaurar otra vez funciona UNA vez (sin duplicar). Control sin fallos: receta guardada, sellada (L > 5) y la entrada sale",
      `()=>{ const caso = claves => { __limpia23(); __rest23(); claves.forEach(c=>__sinGuardar23(claveLocal(c))); let rest; try{ rest = restauraBorrado("br-r"); guardaPendienteYa(); } finally { __conGuardar23(); window.__s1_23 = null; }
          const sy = ALM.get("sync") || {}, r = {rest, mem: {recetas: (S.recetas||[]).filter(x=>x.id==="r").length, revisar: (S.prefs.borradosRevisar||[]).map(x=>x.id), sello: SYNC.est && SYNC.est.recetas ? SYNC.est.recetas["i:r"] || null : null, restaura: !!(SYNC.restaura && SYNC.restaura["recetas|i:r"])},
            disco: __disco23(), discoRestaura: !!(sy.restaura && sy.restaura["recetas|i:r"])};
          if(r.mem.revisar.includes("br-r")){ const otra = restauraBorrado("br-r"); guardaPendienteYa(); r.otra = {rest: otra, recetas: (S.recetas||[]).filter(x=>x.id==="r").length, disco: __disco23()}; }
          SYNC.codigo = null; SYNC.est = {}; SYNC.tum = {}; SYNC.restaura = {}; S.prefs.borradosRevisar = []; S.recetas = []; guardar("recetas","prefs"); guardaPendienteYa(); guardaSync(); return r; };
        return {prefs: caso(["prefs"]), sync: caso(["sync"]), tres: caso(["prefs","recetas","sync"]), control: caso([])}; }`,
      r=>["prefs","sync","tres"].every(q=>{ const v = r[q]; return v.rest===false && v.mem.recetas===0 && v.mem.revisar.includes("br-r") && v.mem.sello===null && v.mem.restaura===false
          && !v.disco.recetas.includes("r") && v.disco.revisar.includes("br-r") && v.disco.sello===null && v.discoRestaura===false
          && v.otra && v.otra.rest===true && v.otra.recetas===1 && v.otra.disco.recetas.filter(x=>x==="r").length===1 && !v.otra.disco.revisar.includes("br-r"); })
        && r.control.rest===true && r.control.disco.recetas.includes("r") && !r.control.disco.revisar.includes("br-r") && Array.isArray(r.control.disco.sello) && r.control.disco.sello[1] > 5);
    } finally {
      await corre(pag, `()=>{ try{ __vacio23(); __sinBarrera23(); __conGuardar23(); __limpia23(); }catch(e){} return true; }`).catch(()=>null);
    }
    const errores = E.errores.slice(); await cierra(E);
    cs.push({nombre:"AUD12D sin errores de página (higiene: no cierra ningún hallazgo)", ok: !errores.length, clase: errores.length ? "FAIL" : "PASS", detalle: errores.slice(0, 3)});
    return {checks: cs};
  }};
};
