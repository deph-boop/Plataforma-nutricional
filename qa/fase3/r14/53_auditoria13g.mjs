// AUDITORÍA 13 · BLOQUE C2 (R24-AUD-06, migración y vuelta atrás del DIARIO DE FALLOS en IndexedDB). Datos SINTÉTICOS, servidor
// propio aislado (sin /api). La versión anterior es el HTML REAL de d3c7f79 (git archive), servido en la MISMA dirección con una ruta
// de Playwright (mismo origen: comparten localStorage e IndexedDB, como al publicar y luego volver atrás).
// Lo esperado (escrito a mano, desde el mandato: «fencing por esquema; migración idempotente y rollback»):
//  · G1 migración idempotente: la versión nueva crea «ma_diario» versión 1 con las tiendas «fallos» y «meta» y UN registro de esquema
//    (v 1); abrirla otra vez (recargar 2 veces) no cambia la versión, no duplica el esquema ni toca las entradas.
//  · G2 vuelta atrás: con una marca NORMAL (registro en localStorage) y una marca SOLO del diario, la versión anterior arranca sin
//    errores, ve la marca normal (la sección en fallo) y NO borra el diario (no lo conoce: límite documentado, no ve la marca solo del
//    diario). Volver a la nueva: el diario sigue igual (misma entrada, esquema v 1) y la sección sigue en fallo.
//  · G3 fencing (esquema mayor): si «ma_diario» ya está en la versión 2 (una versión futura), la nueva NO lo usa (estado «no»), no queda
//    «pendiente» para siempre, no lo baja ni lo borra (sigue en v 2) y la app arranca.
//  · G4 fencing (sube el esquema con la app abierta): otra página abre «ma_diario» v 2; la app cierra su conexión (estado «no») y, con
//    una entrada del diario en una sección, NO la suelta (queda en fallo: lado seguro).
import os from "node:os";
export default h => {
  const {abre, paso, cierra, espera, recarga, fs, path, execSync, RAIZ, HTML} = h;
  const ANT = "d3c7f79", HTMLF = "Mi alimentacion v1.4.html";
  // estado del diario leído con IndexedDB directamente (sin las funciones de la app)
  const mira = pag => pag.evaluate(()=>new Promise(res=>{ const rq = indexedDB.open("ma_diario"); rq.onerror = () => res({error: true});
    rq.onupgradeneeded = () => { /* no existía: se aborta para no crearlo */ try{ rq.transaction.abort(); }catch(e){} };
    rq.onsuccess = () => { const db = rq.result, o = {v: db.version, tiendas: [...db.objectStoreNames].sort()};
      if(!o.tiendas.includes("fallos")){ db.close(); return res(o); }
      const tx = db.transaction(o.tiendas, "readonly"); const a = tx.objectStore("fallos").getAll(), b = o.tiendas.includes("meta") ? tx.objectStore("meta").getAll() : null;
      tx.oncomplete = () => { o.fallos = a.result.map(e=>e.id).sort(); o.meta = b ? b.result.map(m=>({id: m.id, v: m.v})) : null; db.close(); res(o); }; }; }))
    .catch(e=>({error: String(e)}));
  return {
  async "AUD13G-R24"(nav, base){
    const cs = [];
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "mig24-")); execSync(`git archive ${ANT} app | tar -x -C "${tmp}"`, {cwd: RAIZ});
    const viejo = fs.readFileSync(path.join(tmp, "app", HTMLF));
    const urlHtml = base + HTML;
    const conVieja = async pag => { await pag.route(u => decodeURIComponent(String(u)).endsWith(HTMLF), r => r.fulfill({status: 200, contentType: "text/html; charset=utf-8", body: viejo})); };
    const sinVieja = async pag => { await pag.unrouteAll({behavior: "ignoreErrors"}); };
    // una página vacía del MISMO origen (sin la app) para tocar IndexedDB como lo haría otra versión (intento 1: el manifiesto se descargaba)
    const vacia = async p => { await p.route(base + "/__vacio24", r => r.fulfill({status: 200, contentType: "text/html", body: "<!doctype html><title>vacía</title>"})); await p.goto(base + "/__vacio24"); };
    const lista = pag => pag.waitForFunction(()=>typeof DIARIO==="undefined" || DIARIO.leido===true, null, {timeout: 10000}).catch(()=>{});
    await paso(cs, "AUD13.G1 (R24-AUD-06, migración idempotente) la versión nueva crea «ma_diario» v 1 con «fallos» y «meta» y un solo registro de esquema v 1; recargar dos veces no cambia la versión, no duplica el esquema ni toca las entradas",
      async ()=>{ const E = await abre(nav, base); try{ await lista(E.pag); await espera(300); const m0 = await mira(E.pag);
        await recarga(E.pag); await lista(E.pag); const m1 = await mira(E.pag); await recarga(E.pag); await lista(E.pag); const m2 = await mira(E.pag);
        const ok = m0.v===1 && JSON.stringify(m0.tiendas)===JSON.stringify(["fallos","meta"]) && JSON.stringify(m0.meta)===JSON.stringify([{id:"esquema", v:1}])
          && JSON.stringify(m1)===JSON.stringify(m0) && JSON.stringify(m2)===JSON.stringify(m0) && E.errores.length===0;
        return {ok, det: {m0, m1, m2, errores: E.errores.slice(0, 3)}}; } finally{ await cierra(E); } });
    await paso(cs, "AUD13.G2 (R24-AUD-06, vuelta atrás a d3c7f79 y otra vez adelante) marca normal en «recetas» (registro) y marca SOLO del diario en «despensa»: la versión anterior arranca sin errores, ve «recetas» en fallo y no borra el diario (no ve «despensa»: límite documentado); de vuelta en la nueva, el diario sigue igual y las dos secciones siguen en fallo",
      async ()=>{ const E = await abre(nav, base); try{ await lista(E.pag); const pag = E.pag;
        await pag.evaluate(async ()=>{ marcaFallo("recetas", null); await diarioAnota("despensa", {op: "qa24-op-desp", rev: 3, gen: DUENO}); await DIARIO.cola; return true; });
        await espera(400); const n0 = {fallo: await pag.evaluate(()=>[...FALLO_SECCION].sort()), diario: await mira(pag)};
        await conVieja(pag); await recarga(pag); await espera(500);
        const v = await pag.evaluate(()=>({version: VERSION_APP, fallo: [...FALLO_SECCION].sort(), tieneDiario: typeof DIARIO!=="undefined"})); const dv = await mira(pag);
        const errV = E.errores.slice();
        await sinVieja(pag); await recarga(pag); await lista(pag); await espera(300);
        const n1 = {version: await pag.evaluate(()=>VERSION_APP), fallo: await pag.evaluate(()=>[...FALLO_SECCION].sort()), diario: await mira(pag)};
        const ok = n0.fallo.includes("recetas") && n0.fallo.includes("despensa") && n0.diario.fallos.length===1
          && v.version!==n1.version && v.tieneDiario===false && v.fallo.includes("recetas") && errV.length===0
          && JSON.stringify(dv)===JSON.stringify(n0.diario) && JSON.stringify(n1.diario)===JSON.stringify(n0.diario)
          && n1.fallo.includes("recetas") && n1.fallo.includes("despensa");
        return {ok, det: {n0, vieja: v, diarioConVieja: dv, n1, errores: errV.slice(0, 3), limite: "la versión anterior no ve la marca solo del diario («despensa»): " + !v.fallo.includes("despensa")}}; }
      finally{ await cierra(E); } });
    // G3: intento 1 esperaba «no pendiente», pero una cuenta recién creada (sin bienvenida) ya está «pendiente» por SIN_DATOS_PROPIOS,
    // sin relación con el diario. Se compara con un CONTROL igual sin el diario v 2 (mismo estado), y se exige que el diario esté leído.
    const g3 = async conV2 => { const ctx = await nav.newContext({serviceWorkers: "block"}); try{ const p0 = await ctx.newPage(); await vacia(p0);
        if(conV2) await p0.evaluate(()=>new Promise(res=>{ const rq = indexedDB.open("ma_diario", 2); rq.onupgradeneeded = () => { rq.result.createObjectStore("fallos", {keyPath: "id"}); rq.result.createObjectStore("futuro"); }; rq.onsuccess = () => { rq.result.close(); res(true); }; rq.onerror = () => res(false); }));
        await p0.close(); const pag = await ctx.newPage(), err = []; pag.on("pageerror", e=>err.push(e.message));
        await pag.goto(urlHtml); await pag.waitForFunction(()=>typeof S!=="undefined" && typeof render==="function"); await espera(3600);
        const r = await pag.evaluate(()=>({estado: DIARIO.estado, leido: DIARIO.leido, sec: estadoSeccion("recetas"), pendientePorDiario: !DIARIO.leido && DIARIO.estado!=="no"})); const m = await mira(pag);
        return {r, m, err: err.slice(0, 3)}; } finally{ await ctx.close(); } };
    await paso(cs, "AUD13.G3 (R24-AUD-06, fencing: esquema mayor) «ma_diario» ya está en v 2 (creado antes, como lo dejaría una versión futura): la nueva no lo usa (estado «no», leído), «recetas» queda en el MISMO estado que en un control sin ese diario (el diario no la deja «pendiente»), el diario sigue en v 2 (no se baja ni se borra) y la app arranca sin errores",
      async ()=>{ const v2 = await g3(true), ctl = await g3(false);
        return {ok: v2.r.estado==="no" && v2.r.leido===true && v2.r.pendientePorDiario===false && v2.r.sec===ctl.r.sec && v2.m.v===2 && v2.m.tiendas.includes("futuro") && v2.err.length===0
          && ctl.r.estado==="listo" && ctl.m.v===1, det: {v2, control: ctl}}; });
    await paso(cs, "AUD13.G4 (R24-AUD-06, fencing: sube el esquema con la app abierta) con una entrada del diario en «despensa», otra página abre «ma_diario» v 2: la app cierra su conexión (estado «no»), la apertura v 2 termina, y una copia posterior de «despensa» NO la suelta (sigue en fallo). Control previo: con el diario abierto, la misma copia sí la suelta",
      async ()=>{ const E = await abre(nav, base); try{ await lista(E.pag); const pag = E.pag;
        // control: entrada del diario + copia posterior (rev mayor, vista después) → se suelta
        const ctl = await pag.evaluate(async ()=>{ await diarioAnota("despensa", {op: "qa24-g4a", rev: 1, gen: DUENO}); await DIARIO.cola;
          const f = fichaRecepcion(5); f.rev = 5; sueltaFallo("despensa", f); await DIARIO.cola; await new Promise(r=>setTimeout(r, 200)); return {fallo: FALLO_SECCION.has("despensa")}; });
        await pag.evaluate(async ()=>{ await diarioAnota("despensa", {op: "qa24-g4b", rev: 1, gen: DUENO}); await DIARIO.cola; return true; });
        const p2 = await E.ctx.newPage(); await vacia(p2);
        const sube = await p2.evaluate(()=>new Promise(res=>{ const rq = indexedDB.open("ma_diario", 2); rq.onupgradeneeded = () => { try{ rq.result.createObjectStore("futuro"); }catch(e){} };
          rq.onsuccess = () => { const v = rq.result.version; rq.result.close(); res({ok: true, v}); }; rq.onerror = () => res({ok: false}); rq.onblocked = () => res({bloqueado: true}); }));
        await p2.close();
        const r = await pag.evaluate(async ()=>{ const e0 = DIARIO.estado; const f = fichaRecepcion(9); f.rev = 9; const s = sueltaFallo("despensa", f); await DIARIO.cola; await new Promise(r=>setTimeout(r, 200));
          return {estado: e0, suelta: s, fallo: FALLO_SECCION.has("despensa")}; });
        return {ok: ctl.fallo===false && sube.ok===true && sube.v===2 && r.estado==="no" && r.suelta===false && r.fallo===true, det: {control: ctl, sube, r}}; }
      finally{ await cierra(E); } });
    return {checks: cs}; }
  };
};
