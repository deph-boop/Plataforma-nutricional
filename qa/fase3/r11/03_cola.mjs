// Bloque C (R10-04): persistencia de la cola de «eliminados por revisar» y de los cambios pendientes cuando el
// ALMACENAMIENTO DEL TELÉFONO FALLA (espacio lleno, escritura rechazada). El fallo se inyecta en el navegador de prueba
// (Storage.prototype.setItem lanza QuotaExceededError para las claves elegidas; la orden vive en sessionStorage, que
// sobrevive a la recarga). Escenario base (el mismo de la 10.ª ronda): un gasto de $1.000 sincronizado en A y B; A lo
// elimina y B le cambia el monto a $1.500. Esperado: el gasto queda eliminado y la versión de $1.500 queda EXACTAMENTE UNA
// vez en «Eliminados por revisar» en A, B y un equipo nuevo, o sigue pendiente con aviso; nunca desaparece en silencio.
export default h => {
  const {paso, sync, espera, dosEquipos, equipoNuevo, ronda, recarga, cierra, abre, ayuda7} = h;
  const gasto = id => ({id, fecha:"2027-01-04", monto:1000, tienda:"QA cola 11", origen:"manual", ref:"qa11-ref-" + id});
  const FALLA = () => { if(Storage.prototype.__qa11) return; Storage.prototype.__qa11 = true; const o = Storage.prototype.setItem;
    Storage.prototype.setItem = function(k, v){ try{ if(this===window.localStorage){ const pat = sessionStorage.getItem("qa11_falla");
        if(pat && new RegExp(pat).test(k)){ let n = Number(sessionStorage.getItem("qa11_falla_n") || "-1"); if(n!==0){ if(n>0) sessionStorage.setItem("qa11_falla_n", String(n-1));
          (window.__fallas = window.__fallas || []).push(k); throw new DOMException("espacio lleno (prueba)", "QuotaExceededError"); } } } }catch(e){ if(e && e.name==="QuotaExceededError") throw e; }
      return o.call(this, k, v); }; };
  const falla = (p, pat, n) => p.evaluate(([pat, n])=>{ if(pat==null){ sessionStorage.removeItem("qa11_falla"); sessionStorage.removeItem("qa11_falla_n"); } else { sessionStorage.setItem("qa11_falla", pat); sessionStorage.setItem("qa11_falla_n", String(n==null ? -1 : n)); } }, [pat, n]);
  const LEE = (p, id) => p.evaluate(id=>{ let cola = 0; try{ cola = (JSON.parse(localStorage.getItem(claveLocal("borr_pend")) || "[]") || []).filter(x=>String(x.c).endsWith(":" + id)).length; }catch(e){ cola = -1; }
    const guardadoRev = (()=>{ try{ return ((JSON.parse(localStorage.getItem(claveLocal("prefs"))||"{}").borradosRevisar)||[]).filter(x=>String(x.c).endsWith(":" + id)).length; }catch(e){ return -1; } })();
    return {dueno: DUENO, vivo: (S.prefs.gastos||[]).filter(x=>x.id===id).map(x=>x.monto), rev: (S.prefs.borradosRevisar||[]).filter(x=>String(x.c).endsWith(":" + id)).map(x=>x.valor && x.valor.monto),
      guardadoRev, cola, mem: typeof BORR_PEND!=="undefined" ? BORR_PEND.filter(x=>String(x.c).endsWith(":" + id)).length : null, error: (SYNC && SYNC.error) || null, fallas: (window.__fallas||[]).length}; }, id);
  const UNA = r => r.vivo.length===0 && r.rev.length===1 && r.rev[0]===1500 && r.guardadoRev===1;
  const PEND = r => r.vivo.length===0 && r.rev.length===0 && r.cola>=1;   // pendiente con aviso (aún no volcado)
  const intercepta = async (p, red, haz) => p.route(/\/api\/sync2\//, async route=>{ const rq = route.request(), sec = new URL(rq.url()).pathname.split("/").pop();
    const e = {m: rq.method(), sec, t: Date.now()}; red.push(e); let r; try{ r = await haz(e, route); }catch(x){ r = 1; } if(r===undefined) try{ await route.fallback(); }catch(x){} });
  const fondo = p => p.evaluate(()=>{ window.__s = sincroniza().then(r=>({ok:true}), e=>({ok:false, e: String(e.message||e), almacenamiento: !!e.almacenamiento, cancelada: !!e.cancelada})); });
  const prepara = async (nav, base, id) => {
    const E = await dosEquipos(nav, base, new Function(`S.prefs.gastos = [${JSON.stringify(gasto(id))}];`)); E.base = base;
    await E.B.ctx.addInitScript(FALLA); await E.B.pag.evaluate(FALLA);
    E.B.red.estado = "caida";
    await E.A.pag.evaluate(id=>{ S.prefs.gastos = S.prefs.gastos.filter(x=>x.id!==id); guardar("prefs"); }, id); await espera(400); E.sA = await sync(E.A.pag);
    await E.B.pag.evaluate(id=>{ const x = S.prefs.gastos.find(y=>y.id===id); x.monto = 1500; S.prefs.gastos.push({id: id + "-extra", fecha:"2027-01-05", monto:333, tienda:"QA cola 11", origen:"manual", ref:"qa11-ref-x-" + id}); guardar("prefs"); }, id); await espera(400);
    E.B.red.estado = "ok"; return E; };
  const final = async (nav, E, id, det) => {
    await falla(E.B.pag, null); await E.B.pag.unroute(/\/api\/sync2\//).catch(()=>{}); E.B.red.estado = "ok";
    await ronda([E.B.pag, E.A.pag, E.B.pag, E.A.pag]); det.B = await LEE(E.B.pag, id); det.A = await LEE(E.A.pag, id);
    await recarga(E.B.pag); await sync(E.B.pag); det.Brec = await LEE(E.B.pag, id);
    await recarga(E.B.pag); det.Brec2 = await LEE(E.B.pag, id);   // recuperación repetida: sin duplicar
    const C = await equipoNuevo(nav, E.base, E.DB, E.codigo); await sync(C.pag); det.C = await LEE(C.pag, id); await cierra(C);
    return UNA(det.B) && UNA(det.A) && UNA(det.Brec) && UNA(det.Brec2) && UNA(det.C) && det.Brec2.cola===0; };
  const caso = (cs, nav, base, nombre, id, fn) => paso(cs, nombre, async ()=>{
    const E = await prepara(nav, base, id), det = {red: []};
    try{ const extra = await fn(E, det); const ok = await final(nav, E, id, det); det.red = det.red.map(x=>x.m + " " + x.sec + (x.r ? " → " + x.r : "")).slice(0, 24);
      return {ok: ok && extra!==false, det}; }
    finally{ await cierra(E.A, E.B); } });
  return {
  async "COL-R11"(nav, base){
    const cs = [], act = {};
    await caso(cs, nav, base, "R10-04 #1 · espacio LLENO en B durante toda la sincronización (ninguna escritura entra) y B se cierra: no se da nada por aplicado; con espacio, la copia de $1.500 queda una vez en A, B (también tras dos recargas) y un equipo nuevo", "qa11-c1", async (E, det)=>{
      await falla(E.B.pag, "^ma_8/"); det.s = await sync(E.B.pag); det.durante = await LEE(E.B.pag, "qa11-c1"); await recarga(E.B.pag); det.trasCerrar = await LEE(E.B.pag, "qa11-c1");
      return det.durante.fallas > 0; });
    await caso(cs, nav, base, "R10-04 #2 · falla guardar la COLA la primera vez (una sola escritura rechazada): se reintenta y la copia no se pierde", "qa11-c2", async (E, det)=>{
      await falla(E.B.pag, "/borr_pend$", 1); det.s = await sync(E.B.pag); det.durante = await LEE(E.B.pag, "qa11-c2");
      return det.durante.fallas===1 && (UNA(det.durante) || PEND(det.durante)); });
    await caso(cs, nav, base, "R10-04 #3 · la COLA no se puede guardar (siempre) y la pestaña se CIERRA con la subida en curso (después de anotar la copia, antes de volcarla): al volver la copia está, una vez", "qa11-c3", async (E, det)=>{
      let suelta; const ret = new Promise(r=>{ suelta = r; });
      await intercepta(E.B.pag, det.red, async (e, route)=>{ if(e.m==="PUT" && e.sec==="prefs"){ e.r = "retenida"; await ret; await route.abort().catch(()=>{}); return 1; } });
      await falla(E.B.pag, "/borr_pend$"); await fondo(E.B.pag); await espera(1500); det.durante = await LEE(E.B.pag, "qa11-c3");
      await recarga(E.B.pag); suelta(); det.trasCerrar = await LEE(E.B.pag, "qa11-c3"); det.s = null;
      // reproducción: el gasto de $1.500 NO debe haber quedado borrado en el teléfono sin su copia guardada
      return !(det.trasCerrar.vivo.length===0 && det.trasCerrar.cola===0 && det.trasCerrar.guardadoRev===0); });
    await caso(cs, nav, base, "R10-04 #4 · falla escribir «Eliminados por revisar» (sección prefs) al VOLCAR la copia y la pestaña se cierra: la operación sigue en la cola y se vuelca después (exactamente una vez)", "qa11-c4", async (E, det)=>{
      // la sección prefs se puede escribir UNA vez (al aplicar la combinación) y falla la siguiente (el volcado)
      await falla(E.B.pag, "/prefs$", -1); await E.B.pag.evaluate(()=>{ sessionStorage.setItem("qa11_falla_desde", "1"); });
      await E.B.pag.evaluate(()=>{ const o = ALM.set; let vistas = 0; ALM.set = (nombre, v, d) => { if(nombre==="prefs" && vistas++===0){ const pat = sessionStorage.getItem("qa11_falla"); sessionStorage.removeItem("qa11_falla"); const r = o(nombre, v, d); sessionStorage.setItem("qa11_falla", pat); return r; } return o(nombre, v, d); }; });
      det.s = await sync(E.B.pag); det.durante = await LEE(E.B.pag, "qa11-c4"); await recarga(E.B.pag); det.trasCerrar = await LEE(E.B.pag, "qa11-c4");
      return !(det.trasCerrar.vivo.length===0 && det.trasCerrar.cola===0 && det.trasCerrar.guardadoRev===0); });
    await caso(cs, nav, base, "R10-04 #5 · error 500 al subir con el espacio lleno a la vez: nada se pierde; al reintentar con red y espacio, una copia", "qa11-c5", async (E, det)=>{
      await intercepta(E.B.pag, det.red, async (e, route)=>{ if(e.m==="PUT" && e.sec==="prefs"){ e.r = "500"; await route.fulfill({status:500, contentType:"application/json", body: JSON.stringify({error:"falla de prueba"})}); return 1; } });
      await falla(E.B.pag, "/borr_pend$"); det.s = await sync(E.B.pag); det.durante = await LEE(E.B.pag, "qa11-c5"); await recarga(E.B.pag); det.trasCerrar = await LEE(E.B.pag, "qa11-c5");
      return det.s && det.s.ok===false; });
    // ── colisiones entre cuentas y pestañas; recuperación repetida ──
    await paso(cs, "R10-04 #6 · dos cuentas en el mismo navegador con el MISMO registro y la misma versión: los ids de sus operaciones no chocan; volcar en una no saca de la cola guardada la operación de la otra", async ()=>{
      const P = await abre(nav, base); await ayuda7(P.pag);
      try{ const r = await P.pag.evaluate(()=>{ const v = {id:"g-qa11", fecha:"2027-01-04", monto:1500, tienda:"QA", origen:"manual"}, out = {};
          cambiaDueno("c-qa11y"); S.prefs.borradosRevisar = []; anotaBorrado("prefs", "l:gastos:i:g-qa11", v, "prueba", "pendiente"); guardaColaBorrados();
          out.idY = (BORR_PEND.find(x=>x.dueno==="c-qa11y")||{}).id;
          cambiaDueno("c-qa11x"); S.prefs.borradosRevisar = []; anotaBorrado("prefs", "l:gastos:i:g-qa11", v, "prueba", "aplicado"); out.idX = (BORR_PEND.find(x=>x.dueno==="c-qa11x")||{}).id; vuelcaBorrados();
          out.revX = (S.prefs.borradosRevisar||[]).length;
          cambiaDueno("c-qa11y"); guardaColaBorrados(); const g = ALM.get("borr_pend"); out.colaY = (Array.isArray(g) ? g : []).filter(x=>x && x.c==="l:gastos:i:g-qa11").length;
          out.memY = BORR_PEND.filter(x=>x.dueno==="c-qa11y").length; out.revY = (S.prefs.borradosRevisar||[]).filter(x=>x.c==="l:gastos:i:g-qa11").length;
          // la copia de Y existe exactamente una vez: en su cola (pendiente) o ya en su «Eliminados por revisar» (al volver, su registro ya no está)
          cambiaDueno("c-qa11x"); out.revXfinal = (S.prefs.borradosRevisar||[]).filter(x=>x.c==="l:gastos:i:g-qa11").length; return out; });
        act.cuentas = r; return {ok: !!r.idX && !!r.idY && r.idX!==r.idY && r.revX===1 && (r.colaY + r.revY)===1 && r.revXfinal===1, det: r}; }
      finally{ await cierra(P); } });
    await paso(cs, "R10-04 #7 · dos PESTAÑAS del mismo propietario sobre la misma cola: lo que vuelca una no borra la operación pendiente de la otra", async ()=>{
      const P = await abre(nav, base); await ayuda7(P.pag); const Q = await P.ctx.newPage(); await Q.goto(P.pag.url()); await Q.waitForFunction(()=>typeof S!=="undefined" && typeof render==="function"); await espera(500);
      try{ await P.pag.evaluate(()=>{ anotaBorrado("prefs", "l:gastos:i:g-t1", {id:"g-t1", monto:111}, "prueba", "pendiente"); guardaColaBorrados(); });
        const r = await Q.evaluate(()=>{ anotaBorrado("prefs", "l:gastos:i:g-t2", {id:"g-t2", monto:222}, "prueba", "aplicado"); vuelcaBorrados(); const g = ALM.get("borr_pend");
          return {cola: (Array.isArray(g) ? g : []).map(x=>x.c), rev: (S.prefs.borradosRevisar||[]).map(x=>x.c)}; });
        act.pestanas = r; return {ok: r.cola.includes("l:gastos:i:g-t1") && !r.cola.includes("l:gastos:i:g-t2") && r.rev.includes("l:gastos:i:g-t2"), det: r}; }
      finally{ await cierra(P); } });
    await paso(cs, "R10-04 #8 · cierre DESPUÉS de aplicar la sección y ANTES de volcar (la operación quedó «aplicada» en la cola guardada): al recargar dos veces la copia queda una sola vez y la cola queda vacía", async ()=>{
      const P = await abre(nav, base); await ayuda7(P.pag);
      try{ await P.pag.evaluate(()=>{ S.prefs.borradosRevisar = []; guardar("prefs"); anotaBorrado("prefs", "l:gastos:i:g-r8", {id:"g-r8", monto:1500}, "prueba", "aplicado"); guardaColaBorrados(); BORR_PEND = []; });
        await recarga(P.pag); const r1 = await P.pag.evaluate(()=>({rev: (S.prefs.borradosRevisar||[]).filter(x=>x.c==="l:gastos:i:g-r8").length, cola: (ALM.get("borr_pend")||[]).length}));
        await recarga(P.pag); const r2 = await P.pag.evaluate(()=>({rev: (S.prefs.borradosRevisar||[]).filter(x=>x.c==="l:gastos:i:g-r8").length, cola: (ALM.get("borr_pend")||[]).length}));
        act.recupera = {r1, r2}; return {ok: r1.rev===1 && r2.rev===1 && r2.cola===0, det: act.recupera}; }
      finally{ await cierra(P); } });
    // ── cambios comunes con el almacenamiento fallando ──
    await paso(cs, "R10-04 #9 · la persona cambia su presupuesto con el espacio LLENO: la pantalla avisa que no se pudo guardar, el cambio sigue pendiente y se guarda solo cuando vuelve el espacio (sin otra acción); control: sin fallo se guarda a la primera", async ()=>{
      const P = await abre(nav, base); await ayuda7(P.pag); await P.ctx.addInitScript(FALLA); await P.pag.evaluate(FALLA);
      try{ await falla(P.pag, "/prefs$");
        const r0 = await P.pag.evaluate(async ()=>{ const t = document.body.innerText; S.prefs.presupuesto = 51111; guardar("prefs"); await new Promise(r=>setTimeout(r, 900));
          return {aviso: /No pude guardar en este teléfono/.test(document.body.innerText), pendiente: !!sucio.prefs, guardado: JSON.parse(localStorage.getItem(claveLocal("prefs"))||"{}").presupuesto ?? null}; });
        await falla(P.pag, null); await espera(6500);
        const r1 = await P.pag.evaluate(()=>({pendiente: !!sucio.prefs, guardado: JSON.parse(localStorage.getItem(claveLocal("prefs"))||"{}").presupuesto ?? null}));
        await recarga(P.pag); const r2 = await P.pag.evaluate(()=>S.prefs.presupuesto);
        const c = await P.pag.evaluate(async ()=>{ S.prefs.presupuesto = 52222; guardar("prefs"); await new Promise(r=>setTimeout(r, 700)); return JSON.parse(localStorage.getItem(claveLocal("prefs"))||"{}").presupuesto; });
        act.presupuesto = {r0, r1, r2, control: c};
        return {ok: r0.aviso && r0.pendiente && r0.guardado!==51111 && !r1.pendiente && r1.guardado===51111 && r2===51111 && c===52222, det: act.presupuesto}; }
      finally{ await cierra(P); } });
    return {checks: cs, actual: act};
  }};
};
