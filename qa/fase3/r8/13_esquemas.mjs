// R7-24: recuperación entre versiones con formatos distintos, con los COMMITS REALES 6ea7441 y b8e3b22 y la versión
// probada. Un servidor propio sirve, en el MISMO origen (el mismo «teléfono»), la versión que se elige en cada paso.
// Se comparan identidades (ids de pagos, boletas, lotes, eventos de consumo, integrantes) y no solo el presupuesto.
import http from "node:http";
import os from "node:os";
import {execFileSync} from "node:child_process";
export default h => {
  const {fs, path, RAIZ, APP, chk, espera, d1Nueva, conServidorSync, nuevoCod, equipoNuevo, sync, cierra} = h;
  const HTMLF = "Mi alimentacion v1.4.html";
  const ARCH = [HTMLF, "sw.js", "manifest.webmanifest", "datos/incrustados.js"];
  const extrae = (commit, dir) => { fs.mkdirSync(path.join(dir, "datos"), {recursive:true});
    for(const f of ARCH){ try{ fs.writeFileSync(path.join(dir, f), execFileSync("git", ["-C", RAIZ, "show", `${commit}:app/${f}`], {maxBuffer: 64*1024*1024})); }catch(e){} } return dir; };
  return {
  async "ESQ-R8"(nav, base){
    // la versión probada sin esquema local versionado (p. ej. b8e3b22, con --app) no tiene qué migrar ni proteger: AUSENTE
    // (función que todavía no existía), no FAIL
    const htmlP = fs.readFileSync(path.join(APP, HTMLF), "utf8");
    if(!/function migraEsquemaLocal\(/.test(htmlP)) return {checks: [chk("R7-24 · la versión probada no tiene esquema local versionado (ma_8/esquema, migraEsquemaLocal): no hay migración entre formatos que probar", null, "AUSENTE: la versión probada no tiene migraEsquemaLocal")], actual: {}};
    const cs = [], act = {}, tmp = fs.mkdtempSync(path.join(os.tmpdir(), "esq-r8-"));
    const V = {v6: extrae("6ea7441", path.join(tmp, "6ea7441")), v7: extrae("b8e3b22", path.join(tmp, "b8e3b22")), nueva: APP};
    const E = {dir: V.v6, falta: new Set()};
    const tipos = {".html":"text/html; charset=utf-8", ".js":"text/javascript", ".webmanifest":"application/manifest+json", ".json":"application/json"};
    const srv = await new Promise(ok=>{ const s = http.createServer((req, res)=>{ let p = decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/^\//, ""); if(p==="") p = HTMLF;
        const f = path.join(E.dir, p); if(E.falta.has(p) || !f.startsWith(E.dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ res.writeHead(404); return res.end(); }
        res.writeHead(200, {"content-type": tipos[path.extname(p)] || "application/octet-stream", "cache-control":"no-store"}); fs.createReadStream(f).pipe(res); }); s.listen(0, "127.0.0.1", ()=>ok(s)); });
    const URLA = `http://localhost:${srv.address().port}/` + encodeURIComponent(HTMLF);
    const ctxNuevo = async (sw) => { const c = await nav.newContext({viewport:{width:390, height:844}, serviceWorkers: sw ? "allow" : "block", timezoneId:"America/Santiago", locale:"es-CL"});
      await c.addInitScript(()=>{ if(!Object.keys(localStorage).some(k=>/prefs$/.test(k))) localStorage.setItem("ma_prefs", JSON.stringify({bienvenida:{hecho:true}}));
        // corte simulado de la migración: con qa_corte=1, la 3.ª escritura en ma_8/ lanza un error (como una cuota llena o un cierre)
        if(localStorage.getItem("qa_corte")==="1"){ const s0 = Storage.prototype.setItem; let n = 0; localStorage.removeItem("qa_corte");
          Storage.prototype.setItem = function(k, v){ if(String(k).startsWith("ma_8/") && ++n===3){ Storage.prototype.setItem = s0; throw new Error("corte simulado"); } return s0.call(this, k, v); }; } });
      return c; };
    const abreV = async (c, ver) => { E.dir = V[ver]; const p = await c.newPage(); const err = []; p.on("pageerror", e=>err.push(e.message)); await p.goto(URLA).catch(()=>{});
      await p.waitForFunction(()=>typeof S!=="undefined" && typeof render==="function", null, {timeout: 20000}).catch(()=>{}); await espera(900); p.__err = err; return p; };
    const lsTodo = p => p.evaluate(()=>Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith("ma_") && k!=="ma_pestanas").sort().map(k=>[k, localStorage.getItem(k)])));
    const ma8 = ls => Object.fromEntries(Object.entries(ls).filter(([k])=>k.startsWith("ma_8/")));
    // registros reales creados POR LA VERSIÓN ANTIGUA (6ea7441), con sus propias funciones cuando existen
    const CREA = (codigo) => { S.perfil = Object.assign({}, S.perfil, {nombre:"QA esquema", edad:34, sexo:"f", peso:60, talla:165, actividad:"moderada"});
      S.prefs.alergias = ["maní"]; S.prefs.miembros = [{id:"m-yo", titular:true}, {id:"m-nina", nombre:"Nina QA", edad:7, etapa:"", alergias:["huevo"], estilo:"", excluye:[]}];
      if(typeof sincronizaHogar==="function") sincronizaHogar(); S.prefs.presupuesto = 40000; S.prefs.sinLimite = false; S.prefs.reserva = 10; S.prefs.gastos = S.prefs.gastos || [];
      if(typeof registraGasto==="function"){ registraGasto({fecha: hoyISO(), tienda:"Feria QA", monto: 12000, origen:"manual", ref:"pago|QA|ESQ1", historial:[]});
        registraGasto({fecha: hoyISO(), tienda:"Unimarc QA", monto: 8500, origen:"boleta", ref:"boleta|QA|ESQ2", boleta:{clave:"boleta|QA|ESQ2"}, historial:[]}); }
      else S.prefs.gastos.push({id:"g-qa-esq1", fecha: hoyISO(), tienda:"Feria QA", monto:12000});
      S.compras = S.compras || {}; if(typeof creaCompromiso==="function"){ try{ creaCompromiso("qa-esq-a", 500, 3000, "marcado"); }catch(e){} }
      S.despensa = [{id:"qa-lote-esq", alim:"qa-esq-a", nombre:"Arroz QA esquema", cantidad:1000, unidad:"g", verificado:true, vence:"2027-03-01"}];
      if(typeof registraConsumo==="function"){ try{ registraConsumo(S.despensa[0], 150); }catch(e){} }
      S.registro = (S.registro||[]).concat({id:"qa-reg-esq", fecha: hoyISO(), franja:"Almuerzo", nombre:"Registro QA esquema", cantidad:"1 plato", nut:{kcal:450}});
      try{ localStorage.setItem("ma_plan_cuarentena", JSON.stringify([{id:"qa-cuar-esq", motivo:"plan importado sin validar", plan:{"0|Almuerzo":{rec:"x"}}}])); }catch(e){}
      guardar(...CLAVES); if(codigo && typeof guardaSync==="function"){ SYNC = {codigo}; guardaSync(); } };
    // identidades que deben sobrevivir (se leen del estado de la app y de lo guardado)
    const IDS = () => { const g = (S.prefs.gastos||[]); const lote = (S.despensa||[]).find(x=>x.id==="qa-lote-esq");
      return {pres: S.prefs.presupuesto, alergias: [...(S.prefs.alergias||[])].sort(), miembros: (S.prefs.miembros||[]).map(m=>m.id).sort(), ninaAlergia: ((S.prefs.miembros||[]).find(m=>m.id==="m-nina")||{}).alergias,
        gastos: g.map(x=>x.id).sort(), refs: g.map(x=>x.ref).filter(Boolean).sort(), nGastos: g.length, lote: lote ? {cant: lote.cantidad, consumos: Object.keys(lote.consumos||{}).sort()} : null,
        registro: (S.registro||[]).filter(x=>x.id==="qa-reg-esq").length, cuarentena: (()=>{ try{ return (JSON.parse(localStorage.getItem(typeof claveLocal==="function" ? claveLocal("plan_cuarentena") : "ma_plan_cuarentena"))||[]).map(x=>x.id); }catch(e){ return null; } })()}; };
    const idsDe = p => p.evaluate(f=>(0,eval)("("+f+")")(), String(IDS)).catch(e=>({error:String(e)}));
    const mismasIds = (a, b) => a && b && JSON.stringify([a.alergias, a.miembros, a.ninaAlergia, a.gastos, a.refs, a.lote && a.lote.consumos, a.registro, a.cuarentena]) === JSON.stringify([b.alergias, b.miembros, b.ninaAlergia, b.gastos, b.refs, b.lote && b.lote.consumos, b.registro, b.cuarentena]);
    const preparaAntigua = async (c, codigo) => { const p = await abreV(c, "v6"); await p.evaluate(([f, cod])=>(0,eval)("("+f+")")(cod), [String(CREA), codigo || null]); await espera(900);
      const ids = await idsDe(p), ls = await lsTodo(p); await p.close(); return {ids, ls}; };

    // ── A) migración hacia la versión nueva ──
    const cA = await ctxNuevo(false); const A0 = await preparaAntigua(cA); act.antigua = {ids: A0.ids, claves: Object.keys(A0.ls)};
    let pA = await abreV(cA, "nueva"); const A1 = await idsDe(pA), lsA = await lsTodo(pA);
    const viejasIntactas = Object.entries(A0.ls).every(([k, v])=>lsA[k]===v);
    act.A = {ids: A1, ma8: Object.keys(ma8(lsA)), viejasIntactas, errores: pA.__err.slice(0,3)};
    cs.push(chk("R7-24 A · migración 6ea7441 → nueva: perfil, alergias (maní), integrantes (Nina con huevo), presupuesto, pagos y boleta, compromiso, lote con su consumo, registro y cuarentena llegan con las MISMAS identidades; las claves antiguas quedan intactas",
      A0.ids.nGastos >= 1 && mismasIds(A0.ids, A1) && A1.pres===40000 && viejasIntactas && Object.keys(ma8(lsA)).length > 0, {antes: A0.ids, despues: A1, viejasIntactas}));
    // repetir la migración (volver a abrir) no duplica nada
    await pA.reload(); await espera(900); const A2 = await idsDe(pA);
    cs.push(chk("R7-24 A · abrir de nuevo (migración repetida) no duplica registros", mismasIds(A1, A2) && A2.nGastos===A1.nGastos, {A1: A1.nGastos, A2: A2.nGastos}));

    // ── D) volver a una versión anterior real (b8e3b22) después de usar la nueva ──
    await pA.evaluate(()=>{ S.prefs.presupuesto = 55555; registraGasto({fecha: hoyISO(), tienda:"Líder QA", monto: 999, origen:"manual", ref:"pago|QA|NUEVA", historial:[]}); guardar("prefs"); }); await espera(900);
    const L8 = ma8(await lsTodo(pA)); await pA.close();
    const pV = await abreV(cA, "v7"); const vVieja = await pV.evaluate(()=>({pres: S.prefs.presupuesto, version: typeof VERSION_APP!=="undefined" ? VERSION_APP : null})).catch(e=>({error:String(e)}));
    await pV.evaluate(()=>{ S.prefs.presupuesto = 11111; guardar("prefs"); }).catch(()=>{}); await espera(900);
    const L8b = ma8(await lsTodo(pV)); await pV.close();
    const intacto8 = JSON.stringify(L8)===JSON.stringify(L8b);
    let pA3 = await abreV(cA, "nueva"); const D = await pA3.evaluate(()=>({pres: S.prefs.presupuesto, nueva: (S.prefs.gastos||[]).filter(g=>g.ref==="pago|QA|NUEVA").length,
      aparte: typeof versionAntigua==="function" ? versionAntigua().map(x=>({clave: x.clave, tiene11111: x.valor.includes("11111")})) : null})).catch(e=>({error:String(e)}));
    const avisoD = await pA3.evaluate(()=>{ SUBVISTA = null; ir("perfil"); render(); return !!document.querySelector("[data-version-antigua]"); }).catch(()=>false);
    await pA3.reload(); await espera(900); const D2 = await pA3.evaluate(()=>typeof versionAntigua==="function" ? versionAntigua().length : null).catch(()=>null);
    act.D = {vieja: vVieja, intacto8, nueva: D, avisoD, aparteTrasReabrir: D2};
    cs.push(chk("R7-24 D · al abrir la versión anterior real (b8e3b22) y editar, NO pisa los datos de la nueva (ma_8 idéntico byte a byte)", intacto8, {intacto8, vieja: vVieja}));
    cs.push(chk("R7-24 D · al volver a la nueva: siguen sus datos ($55.555 y el pago nuevo una vez) y lo que cambió la versión anterior ($11.111) quedó GUARDADO APARTE con aviso, sin mezclarse ni perderse; reabrir no lo duplica",
      D.pres===55555 && D.nueva===1 && Array.isArray(D.aparte) && D.aparte.some(x=>x.clave==="prefs" && x.tiene11111) && avisoD && D2===D.aparte.length, act.D));

    // ── esquema POSTERIOR (lo escribió una versión más nueva): esta no lo interpreta para escribir ──
    await pA3.evaluate(()=>{ const k = "ma_8/esquema"; const e = JSON.parse(localStorage.getItem(k)); e.version = 99; localStorage.setItem(k, JSON.stringify(e)); }); await pA3.close();
    const pF = await abreV(cA, "nueva"); const lsF0 = await lsTodo(pF);
    const F9 = await pF.evaluate(()=>({solo: typeof SOLO_LECTURA!=="undefined" ? SOLO_LECTURA : null, aviso: !!document.querySelector("[data-esquema-posterior]")})).catch(e=>({error:String(e)}));
    await pF.evaluate(()=>{ try{ S.prefs.presupuesto = 1; guardar("prefs"); }catch(e){} }).catch(()=>{}); await espera(900); const lsF1 = await lsTodo(pF);
    act.posterior = {...F9, sinEscrituras: JSON.stringify(lsF0)===JSON.stringify(lsF1)};
    cs.push(chk("R7-24 · datos con un esquema POSTERIOR (versión 99): la app queda solo para mirar, lo avisa y no escribe nada", !!F9.solo && F9.aviso && act.posterior.sinEscrituras, act.posterior));
    await pF.close(); await cA.close();

    // ── B) interrupción durante la migración · C) recarga durante la migración ──
    const cB = await ctxNuevo(false); const B0 = await preparaAntigua(cB);
    { const pz = await abreV(cB, "v6"); await pz.evaluate(()=>localStorage.setItem("qa_corte", "1")); await pz.close(); }   // la próxima carga corta la migración
    const pB = await abreV(cB, "nueva"); const corte = await pB.evaluate(()=>({error: typeof ESQUEMA_ERROR!=="undefined" ? ESQUEMA_ERROR : null, marca: !!localStorage.getItem("ma_8/esquema")})).catch(e=>({e:String(e)}));
    await pB.reload(); await espera(900); await pB.reload(); await espera(900); const B1 = await idsDe(pB); const lsB = await lsTodo(pB);
    act.B = {corte, ids: B1, viejasIntactas: Object.entries(B0.ls).every(([k, v])=>lsB[k]===v)};
    cs.push(chk("R7-24 B-C · la migración se CORTA a mitad (error al escribir) y se recarga dos veces: termina sin perder ni duplicar (mismas identidades) y sin tocar las claves antiguas",
      mismasIds(B0.ids, B1) && B1.nGastos===B0.ids.nGastos && act.B.viejasIntactas, act.B));
    await cB.close();

    // ── H) dos pestañas durante la recuperación: la nueva abierta y la antigua real (b8e3b22) al mismo tiempo ──
    const cH = await ctxNuevo(false); await preparaAntigua(cH); const pH1 = await abreV(cH, "nueva"); await espera(5500);
    const pH2 = await abreV(cH, "v7"); await espera(6000); const lsH0 = await lsTodo(pH2);
    const H2 = await pH2.evaluate(()=>({solo: typeof SOLO_LECTURA!=="undefined" ? SOLO_LECTURA : null})).catch(e=>({error:String(e)}));
    await pH2.evaluate(()=>{ try{ S.prefs.presupuesto = 2; guardar("prefs"); }catch(e){} }).catch(()=>{}); await espera(900); const lsH1 = await lsTodo(pH2);
    act.H = {...H2, sinEscrituras: JSON.stringify(lsH0)===JSON.stringify(lsH1)};
    cs.push(chk("R7-24 H · con la versión nueva abierta, una pestaña de la versión anterior real (b8e3b22) queda solo para mirar y no escribe", !!H2.solo && act.H.sinEscrituras, act.H));
    await cH.close();

    // ── E) sin conexión · F) pérdida parcial de la caché ──
    const cE = await ctxNuevo(true); await preparaAntigua(cE); let pE = await abreV(cE, "nueva");
    const t0 = Date.now(); let swOk = false; while(Date.now() - t0 < 15000){ swOk = await pE.evaluate(async ()=>!!navigator.serviceWorker.controller && (await caches.keys()).length > 0).catch(()=>false); if(swOk) break; await espera(300); }
    await pE.reload(); await espera(900); const E0 = await idsDe(pE); await cE.setOffline(true); await pE.reload().catch(()=>{}); await espera(1200); const E1 = await idsDe(pE);
    act.E = {swOk, ids: E1};
    cs.push(chk("R7-24 E · sin conexión la versión nueva abre desde la caché con los MISMOS datos migrados", swOk && mismasIds(E0, E1) && E1.pres===40000, act.E));
    const lsE = await lsTodo(pE);
    const borrado = await pE.evaluate(async ()=>{ let n = 0; for(const k of await caches.keys()){ const c = await caches.open(k); for(const r of await c.keys()) if(/incrustados\.js/.test(r.url)){ await c.delete(r); n++; } } return n; }).catch(()=>null);
    /* 11.ª ronda (bloque F): escenario DETERMINISTA. La caché HTTP / en memoria del navegador se desactiva de forma explícita
       (antes podía entregar el módulo igual y la app arrancaba: era el fallo intermitente de la 10.ª ronda), y se confirma que
       el módulo realmente NO está disponible (ni en Cache Storage ni por la red, a través del service worker) antes de recargar. */
    /* Causa encontrada en la 11.ª ronda (la verificación de abajo la mostró: «porRed: true» estando sin conexión): en Chromium,
       setOffline() no corta las peticiones que hace el SERVICE WORKER, así que a veces el módulo llegaba igual por la red y la
       app arrancaba. Ahora el servidor de prueba, además, no entrega el módulo mientras dura este caso (E.falta): «sin
       internet» para ese archivo es un hecho, no una carrera. */
    E.falta.add("datos/incrustados.js");
    const cdpF = await cE.newCDPSession(pE); await cdpF.send("Network.enable"); await cdpF.send("Network.setCacheDisabled", {cacheDisabled: true});
    const sinModulo = await pE.evaluate(async ()=>{ const s = [...document.scripts].map(x=>x.src).find(x=>/incrustados\.js/.test(x)) || "datos/incrustados.js";
      const enCache = !!(await caches.match(s, {ignoreSearch: true})); let porRed = null; try{ const r = await fetch(s, {cache: "no-store"}); porRed = r.ok; }catch(e){ porRed = false; }
      return {url: s.replace(/^.*\//, ""), enCache, porRed, controlado: !!navigator.serviceWorker.controller}; }).catch(e=>({error: String(e)}));
    await pE.reload().catch(()=>{});
    // se espera a que la página TERMINE de decidir (arranque bloqueado o app lista), no un tiempo fijo: con la máquina cargada
    // (corrida completa) 1,2 s no alcanzaba y se leía la página a medio cargar
    // (S es «let»: si el arranque se detuvo antes de declararlo, leerlo lanza ReferenceError; de ahí el try)
    const listo = () => { try{ return typeof S!=="undefined" && typeof render==="function" && !!document.querySelector("#vista"); }catch(e){ return false; } };
    await pE.waitForFunction(l=>{ const ok = (0, eval)("(" + l + ")"); return !!(window.__ARRANQUE_BLOQUEADO || document.querySelector("[data-arranque-bloqueado]") || ok()); }, String(listo), {timeout:20000}).catch(()=>{});
    await espera(300);
    const F = await pE.evaluate(()=>({bloqueado: window.__ARRANQUE_BLOQUEADO || null, aviso: !!document.querySelector("[data-arranque-bloqueado]"), appArranco: (()=>{ try{ return typeof S!=="undefined"; }catch(e){ return false; } })()})).catch(e=>({error:String(e)}));
    const lsF = await lsTodo(pE); E.falta.delete("datos/incrustados.js"); await cE.setOffline(false); await pE.reload().catch(()=>{}); await espera(1200); const F2 = await idsDe(pE);
    await cdpF.send("Network.setCacheDisabled", {cacheDisabled: false}).catch(()=>{}); await cdpF.detach().catch(()=>{}); E.falta.delete("datos/incrustados.js");
    act.F = {borrado, sinModulo, ...F, datosIntactos: JSON.stringify(lsE)===JSON.stringify(lsF), alVolver: F2};
    cs.push(chk("R7-24 F · el teléfono pierde parte de la caché (el módulo de datos) y sin internet: aviso recuperable, no arranca a medias, los datos no cambian ni un byte; con internet vuelve con todo",
      borrado > 0 && sinModulo && sinModulo.enCache===false && sinModulo.porRed===false && F.aviso && act.F.datosIntactos && mismasIds(E0, F2), act.F));
    /* 12.ª ronda (R11-09): afirmación EXPLÍCITA y separada de que la app NO arrancó a medias (antes solo se exigía el aviso; en
       la primera pasada de la 11.ª ronda el detalle mostró «aviso:false, appArranco:true» porque el módulo llegó por la red del
       service worker; eso lo corrigió el entorno de la 11.ª ronda, E.falta, que se conserva). Se exige: el módulo no estaba en
       caché ni llegó por red, el arranque quedó BLOQUEADO con su motivo, el estado de la app (S) NO existe, hay aviso recuperable,
       los datos no cambiaron y, con conexión, la app vuelve a funcionar con los mismos datos. */
    cs.push(chk("R11-09 · sin el módulo indispensable (ni en caché ni por red) la app NO arranca parcialmente: arranque bloqueado con motivo, sin estado de la app, aviso recuperable, datos intactos y vuelve a funcionar al recuperar la conexión",
      !!sinModulo && sinModulo.enCache===false && sinModulo.porRed===false && F.appArranco===false && !!F.bloqueado && F.aviso===true && act.F.datosIntactos===true && mismasIds(E0, F2) && !(F2 && F2.error),
      {enCache: sinModulo && sinModulo.enCache, porRed: sinModulo && sinModulo.porRed, appArranco: F.appArranco, bloqueado: F.bloqueado, aviso: F.aviso, datosIntactos: act.F.datosIntactos, vuelveConConexion: mismasIds(E0, F2)}));
    await cE.close();

    // ── I) reconexión con operaciones pendientes ──
    // la base compartida de la corrida (el worker crea sus tablas una vez por proceso: una base nueva NO tiene tablas si otro
    // grupo ya inició el worker; por eso fallaba solo en la corrida completa). Cada prueba usa su propio código.
    const DB = h.d1Memoria(), codigo = nuevoCod(); const cI = await ctxNuevo(false); const red = await conServidorSync(cI, DB);
    const I0 = await preparaAntigua(cI, codigo); const pI = await abreV(cI, "nueva");
    const s1 = await sync(pI); red.estado = "caida";
    await pI.evaluate(()=>{ registraGasto({fecha: hoyISO(), tienda:"Feria QA", monto: 777, origen:"manual", ref:"pago|QA|PEND", historial:[]}); guardar("prefs"); }); await espera(600);
    const s2 = await sync(pI); red.estado = "ok"; const s3 = await sync(pI); await espera(400);
    const C = await equipoNuevo(nav, base, DB, codigo); await sync(C.pag); await espera(400); await sync(C.pag);
    const I1 = await C.pag.evaluate(()=>({pend: (S.prefs.gastos||[]).filter(g=>g.ref==="pago|QA|PEND").length, refs: (S.prefs.gastos||[]).map(g=>g.ref).filter(Boolean).sort(), nina: ((S.prefs.miembros||[]).find(m=>m.id==="m-nina")||{}).alergias}));
    act.I = {s1, s2: {ok: s2.ok}, s3, tercero: I1, antes: I0.ids.refs};
    cs.push(chk("R7-24 I · migrada desde 6ea7441 y con un pago hecho SIN conexión: al reconectar sube una sola vez; un equipo nuevo ve ese pago una vez, los pagos antiguos con sus mismas referencias y la alergia de Nina",
      s1.ok && !s2.ok && s3.ok && I1.pend===1 && I0.ids.refs.every(r=>I1.refs.filter(x=>x===r).length===1) && JSON.stringify(I1.nina)===JSON.stringify(["huevo"]), act.I));
    await cierra(C); await cI.close();
    cs.push(chk("R7-24 G · restauración después de una actualización fallida: se prueba en INT-R8 (casos 7 y 8) y SW-R7 (2) con versiones armadas desde la probada; no con un commit real anterior con service worker distinto", null, "NO_APLICA aquí: cubierto en INT-R8 / SW-R7"));
    srv.close(); fs.rmSync(tmp, {recursive:true, force:true});
    return {checks: cs, actual: act};
  }};
};
