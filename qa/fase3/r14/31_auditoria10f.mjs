// AUDITORÍA 10 · BLOQUE E (R21-AUD-12, 13 y 14): marcas de fallo, momento de recepción e intención de borrado. Lo esperado está
// escrito a mano, ANTES de ejecutar, desde la regla del propietario y el texto del auditor (no desde el código):
//   · R21-AUD-12: una copia del servidor PEDIDA o RECIBIDA antes de un fallo nuevo no puede soltar ese fallo, aunque se aplique y
//     guarde después; tampoco una confirmación sin datos de origen. Solo una copia pedida después del fallo, aplicada y guardada
//     de verdad, lo suelta, y solo en su sección y su cuenta. No depende de la hora del teléfono (adelantada o atrasada).
//   · R21-AUD-13: la marca de fallo y lo que la identifica son UNA unidad: si una escritura falla a medias, ninguna pestaña ni una
//     recarga toman como confirmado el fallo nuevo con una copia anterior a él; si no se puede guardar nada, la persona lo ve y
//     el navegador pregunta antes de cerrar o recargar; migrar el formato anterior dos veces no duplica marcas ni las quita.
//   · R21-AUD-14: un borrado y su intención guardada son inseparables: si la intención no se puede guardar, el borrado no se da
//     por hecho (el registro sigue a la vista y se avisa); nunca «se borra» y luego reaparece desde la cuenta. Un registro que
//     solo falta por una carga parcial vuelve; uno restaurado a propósito vuelve. Cambiar de cuenta no lleva datos, avisos ni
//     cola de la cuenta A a la B.
// Barreras deterministas (no esperas al azar): la respuesta del servidor de una sección se RECIBE y la página queda detenida
// justo después (antes de aplicarla) hasta que la prueba la suelta. Datos SINTÉTICOS. Servidor del repositorio sobre SQLite en
// memoria (no es D1 de Cloudflare). Reloj de partida: lunes 2027-01-04 10:00 (America/Santiago).
export default h => {
  const {abre, paso, cierra, espera} = h;
  const PREP = String.raw`
  window.__p10f = () => { __adulto(); S.prefs.franjas = ["Almuerzo"]; S.prefs.gastos = []; S.prefs.bienvenida = {hecho:true};
    S.alimentos = S.alimentos.filter(x=>x.id!=="qa10f-ar").concat({id:"qa10f-ar", nombre:"Arroz QA10F", cat:"Cereales", kcal:360, prot:7, carb:78, gras:1});
    const lote = (id, g) => ({id, nombre:"Arroz QA10F " + id.slice(-1), alim:"qa10f-ar", cantidad:g, unidad:"g", fecha:hoyISO(), compra:hoyISO(), verificado:true, lugar:"despensa"});
    S.despensa = [lote("qa10f-L", 500), lote("qa10f-M", 300)];
    S.recetas = S.recetas.filter(r=>!/^qa10f-/.test(r.id)).concat({id:"qa10f-r0", nombre:"Receta QA10F cero", franja:"Almuerzo", porciones:1, ing:[{alim:"qa10f-ar", g:100}], pasos:["Cocer."]});
    S.prefs.gastos = [{id:"qa10f-g1", fecha:hoyISO(), monto:5000, tienda:"Tienda QA10F", nota:"Boleta QA10F"}];
    S.compras = Object.assign({}, S.compras||{}, {compromisos: [{id:"qa10f-c1", alim:"qa10f-ar", creado:Date.now(), g:1000, monto:2000}]});
    S.plan = {"0|Almuerzo": {rec:"qa10f-r0", porciones:1}, "1|Almuerzo": {rec:"qa10f-r0", porciones:1}};
    guardar("perfil","prefs","alimentos","recetas","despensa","compras","plan"); TAB = "despensa"; SUBVISTA = null; RECETA_ABIERTA = null; render(); };
  // receta nueva de otro equipo (cambia «recetas» en la cuenta)
  window.__agregaReceta10f = id => { S.recetas = S.recetas.concat({id, nombre:"Receta QA10F " + id.slice(-2), franja:"Almuerzo", porciones:1, ing:[{alim:"qa10f-ar", g:80}], pasos:["Servir."]}); guardar("recetas"); return S.recetas.length; };
  window.__recetas10f = () => (S.recetas||[]).filter(r=>/^qa10f-/.test(r.id)).map(r=>r.id).sort();
  window.__estado10f = k => estadoSeccion(k);
  // auditoría 11 (R22-AUD-09): con registros propios por fallo, «guardada» = hay al menos un registro de k (la lista es solo espejo)
  window.__guardada10f = k => { try{ if(typeof leeRegistrosFallo==="function") return (leeRegistrosFallo()[k] || []).length ? 1 : 0;
    const v = JSON.parse(localStorage.getItem(ALM_PRE + DUENO + "/fallo_sec") || "[]"); const ks = Array.isArray(v) ? v : Object.keys(v||{});
    return ks.filter(x=>x===k).length; }catch(e){ return -1; } };
  // almacenamiento lleno para las claves que terminan en alguno de los sufijos (QuotaExceededError), hasta __libre10f()
  window.__lleno10f = suf => { if(!window.__s0_10f) window.__s0_10f = Storage.prototype.setItem; const s0 = window.__s0_10f;
    // R22-AUD-09/10: «/fallo_sec» y «/borrar_int» también cubren sus registros propios («…/fallo_sec/<sección>/<op>», «…/borrar_int/<sección>/<registro>/<op>»)
    Storage.prototype.setItem = function(k, v){ if(suf.some(f=>String(k).endsWith(f) || ((f==="/fallo_sec" || f==="/borrar_int") && String(k).includes(f + "/")))) throw new DOMException("lleno QA10F", "QuotaExceededError"); return s0.call(this, k, v); }; };
  window.__libre10f = () => { if(window.__s0_10f) Storage.prototype.setItem = window.__s0_10f; };
  // BARRERA: la próxima bajada de la sección k se recibe y la página se detiene después de recibirla (antes de descifrarla y
  // aplicarla) hasta __suelta10f(k). Envuelve funciones de red/cifrado de la página (instrumentación de prueba).
  window.__bar10f = {};
  window.__barrera10f = k => { const b = window.__bar10f[k] = {armada:true, recibida:false, enEspera:false}; b.p = new Promise(r=>{ b.suelta = r; });
    if(!window.__api0_10f){ window.__api0_10f = apiSync2; window.__des0_10f = descifraSync;
      apiSync2 = async function(ruta, codigo, opts){ const r = await window.__api0_10f.apply(this, arguments);
        const m = /^\/(\w+)$/.exec(String(ruta||"")); const x = m && window.__bar10f[m[1]];
        if(x && x.armada && !x.recibida && !(opts && opts.method) && r && r.ok){ x.recibida = true; x.tRecibida = Date.now(); window.__pendiente10f = x; }
        return r; };
      descifraSync = async function(){ const v = await window.__des0_10f.apply(this, arguments); const x = window.__pendiente10f;
        if(x){ window.__pendiente10f = null; x.enEspera = true; await x.p; x.enEspera = false; } return v; }; }
    return true; };
  window.__suelta10f = k => { const b = window.__bar10f[k]; if(b){ b.armada = false; b.suelta(); } return true; };
  window.__sync10f = () => { window.__res10f = Promise.resolve(sincroniza()).then(r=>r ? {ok:true, bajadas:r.bajadas} : {ok:false, error:"sincroniza no corrió (" + String(r) + ")"}, e=>({ok:false, error:String(e.message||e)})); return true; };
  // avisos que ve la persona (se capturan para leerlos)
  window.__avisos10f = []; if(!window.__avisa0_10f){ window.__avisa0_10f = avisa; avisa = function(t){ window.__avisos10f.push(String(t)); return window.__avisa0_10f.apply(this, arguments); }; }
  window.__ve10f = () => ({L: (S.despensa||[]).filter(x=>x.id==="qa10f-L").length, M: (S.despensa||[]).filter(x=>x.id==="qa10f-M").length,
    r0: (S.recetas||[]).filter(r=>r.id==="qa10f-r0").length, g1: (S.prefs.gastos||[]).filter(g=>g.id==="qa10f-g1").length,
    c1: ((S.compras||{}).compromisos||[]).filter(c=>c.id==="qa10f-c1").length, p1: S.plan && S.plan["1|Almuerzo"] && S.plan["1|Almuerzo"].rec==="qa10f-r0" ? 1 : 0,
    revisar: ((S.prefs||{}).borradosRevisar||[]).filter(x=>/qa10f/.test(JSON.stringify(x))).length});
  window.__quita10f = id => { TAB = "despensa"; SUBVISTA = null; RECETA_ABIERTA = null; render(); const b = document.querySelector('[data-quita-desp="' + id + '"]');
    if(!b) return {ok:false, motivo:"sin botón"}; b.click(); return {ok:true}; };
  `;
  const prep = p => p.evaluate(P=>(0,eval)(P), PREP);
  const ev = (p, f, a) => p.evaluate(f, a);
  const espBarrera = async (p, k, campo = "enEspera") => { for(let i = 0; i < 200; i++){ if(await p.evaluate(([k, c])=>!!(window.__bar10f[k] && window.__bar10f[k][c]), [k, campo])) return true; await espera(50); } return false; };
  const fin10f = p => p.evaluate(()=>window.__res10f);
  // dos equipos (A y B) con la misma cuenta; A con una segunda pestaña A2 en el MISMO navegador (mismo almacenamiento y reloj)
  // devs: auditoría 11 (R22-AUD-13), ids de equipo fijos [A, B] (sin devs, los que sortea la app)
  const PREPARA = async (nav, base, devs) => { const D = await h.dosEquipos(nav, base, undefined, devs); await prep(D.A.pag); await prep(D.B.pag);
    await D.A.pag.evaluate(()=>__p10f()); await h.ronda([D.A.pag, D.B.pag], 2);
    const t = await D.A.pag.evaluate(()=>Date.now()); D.A2 = await h.pestana(D.A.ctx, base, {reloj: t}); await prep(D.A2); await espera(400); return D; };
  // recarga A2 SIN conexión: al abrir, la app sincroniza sola y una bajada real con espacio suelta la marca de forma legítima
  // (éxito posterior verdadero); lo que se mira al recargar es lo que quedó GUARDADO. La conexión vuelve a como estaba al terminar.
  const recargaA2 = async (D, base, leer) => { const prev = D.A.red.estado; D.A.red.estado = "caida";
    try{ const t = await D.A2.evaluate(()=>Date.now()); await D.A2.close(); D.A2 = await h.pestana(D.A.ctx, base, {reloj: t}); await prep(D.A2); await espera(300);
      return leer ? await leer() : undefined; } finally { D.A.red.estado = prev; } };
  return {
  async "AUD10F-R14"(nav, base){
    const cs = [], act = {};
    // ───────── R21-AUD-12 ─────────
    await paso(cs, "AUD10F.12a (R21-AUD-12) A recibe «recetas» (versión 1) y queda detenida antes de aplicarla; B cambia «recetas» otra vez; la pestaña A2 baja la versión 2 y NO la puede guardar (fallo nuevo); A aplica y guarda su versión 1 (anterior al fallo). Esperado: el fallo sigue en A, en A2 y tras recargar A2",
      async ()=>{ const D = await PREPARA(nav, base);
        try{ await D.B.pag.evaluate(()=>__agregaReceta10f("qa10f-r1")); await h.sync(D.B.pag);
          await D.A.pag.evaluate(()=>{ __barrera10f("recetas"); return __sync10f(); }); const det = await espBarrera(D.A.pag, "recetas");
          await D.B.pag.evaluate(()=>__agregaReceta10f("qa10f-r2")); await h.sync(D.B.pag);
          await D.A2.evaluate(()=>__lleno10f(["/recetas"])); const s2 = await h.sync(D.A2); await D.A2.evaluate(()=>__libre10f()); const e2 = await ev(D.A2, ()=>__estado10f("recetas"));
          await D.A.pag.evaluate(()=>__suelta10f("recetas")); const s1 = await fin10f(D.A.pag); await espera(500);
          const eA = await ev(D.A.pag, ()=>__estado10f("recetas")), eA2 = await ev(D.A2, ()=>__estado10f("recetas")); const eR = await recargaA2(D, base, ()=>ev(D.A2, ()=>__estado10f("recetas")));
          act["12a"] = {det, s2, e2, s1, eA, eA2, eR};
          return {ok: det && s2.ok===false && e2==="fallo" && s1.ok===true && eA==="fallo" && eA2==="fallo" && eR==="fallo", det: act["12a"]}; }
        finally{ await cierra(D.A, D.B); } });
    await paso(cs, "AUD10F.12b (R21-AUD-12) dos fallos seguidos de la misma sección en A2 (dos bajadas sin espacio); A aplica después una copia recibida ANTES del segundo fallo. Esperado: el fallo sigue (A, A2, recarga). Control: con espacio, la siguiente sincronización real de A2 lo suelta y las dos pestañas tienen las recetas r1 y r2",
      async ()=>{ const D = await PREPARA(nav, base);
        try{ await D.B.pag.evaluate(()=>__agregaReceta10f("qa10f-r1")); await h.sync(D.B.pag);
          await D.A2.evaluate(()=>__lleno10f(["/recetas"])); const f1 = await h.sync(D.A2);
          await D.A.pag.evaluate(()=>{ __barrera10f("recetas"); return __sync10f(); }); const det = await espBarrera(D.A.pag, "recetas");
          await D.B.pag.evaluate(()=>__agregaReceta10f("qa10f-r2")); await h.sync(D.B.pag);
          const f2 = await h.sync(D.A2); await D.A2.evaluate(()=>__libre10f());
          await D.A.pag.evaluate(()=>__suelta10f("recetas")); const s1 = await fin10f(D.A.pag); await espera(500);
          const eA = await ev(D.A.pag, ()=>__estado10f("recetas")), eA2 = await ev(D.A2, ()=>__estado10f("recetas")); const eR = await recargaA2(D, base, ()=>ev(D.A2, ()=>__estado10f("recetas")));
          const s3 = await h.sync(D.A2); await espera(500); const cA2 = {e: await ev(D.A2, ()=>__estado10f("recetas")), r: await ev(D.A2, ()=>__recetas10f())};
          const cA = {e: await ev(D.A.pag, ()=>__estado10f("recetas")), r: await ev(D.A.pag, ()=>__recetas10f())};
          act["12b"] = {f1, f2, det, s1, eA, eA2, eR, s3, cA2, cA};
          const tiene = r => r.includes("qa10f-r1") && r.includes("qa10f-r2");
          return {ok: det && f1.ok===false && f2.ok===false && eA==="fallo" && eA2==="fallo" && eR==="fallo" && s3.ok===true && cA2.e!=="fallo" && cA.e!=="fallo" && tiene(cA2.r) && tiene(cA.r), det: act["12b"]}; }
        finally{ await cierra(D.A, D.B); } });
    await paso(cs, "AUD10F.12c (R21-AUD-12) una confirmación SIN datos de origen (aplicar la sección sin una copia recibida del servidor, o soltar la marca sin decir qué copia se recibió) no suelta un fallo. Esperado: el fallo sigue",
      async ()=>{ const E = await abre(nav, base);
        try{ await prep(E.pag); await E.pag.evaluate(()=>__p10f());
          const r = await E.pag.evaluate(()=>{ __lleno10f(["/recetas"]); let e0; try{ aplicaSeccion("recetas", JSON.parse(JSON.stringify(S.recetas))); e0 = "aplicó"; }catch(e){ e0 = estadoSeccion("recetas"); } __libre10f();
            aplicaSeccion("recetas", JSON.parse(JSON.stringify(S.recetas))); const e1 = estadoSeccion("recetas"); sueltaFallo("recetas"); const e2 = estadoSeccion("recetas"); return {e0, e1, e2}; });
          await h.recarga(E.pag); await prep(E.pag); const e3 = await ev(E.pag, ()=>__estado10f("recetas")); act["12c"] = Object.assign({e3}, r);
          return {ok: r.e0==="fallo" && r.e1==="fallo" && r.e2==="fallo" && e3==="fallo", det: act["12c"]}; }
        finally{ await cierra(E); } });
    await paso(cs, "AUD10F.12d (R21-AUD-12, reloj atrasado) después del fallo de A2, el reloj del teléfono retrocede 1 hora; A sincroniza de verdad (pide la copia DESPUÉS del fallo, la aplica y la guarda). Esperado: el fallo se suelta en A y A2, no vuelve al recargar, y A tiene r1",
      async ()=>{ const D = await PREPARA(nav, base);
        try{ await D.B.pag.evaluate(()=>__agregaReceta10f("qa10f-r1")); await h.sync(D.B.pag);
          await D.A2.evaluate(()=>__lleno10f(["/recetas"])); const f = await h.sync(D.A2); await D.A2.evaluate(()=>__libre10f());
          const t = await D.A.pag.evaluate(()=>Date.now()); await D.A.pag.clock.setSystemTime(new Date(t - 3600e3)); await D.A2.clock.setSystemTime(new Date(t - 3600e3));
          const s = await h.sync(D.A.pag); await espera(500);
          const eA = await ev(D.A.pag, ()=>__estado10f("recetas")), eA2 = await ev(D.A2, ()=>__estado10f("recetas")), r = await ev(D.A.pag, ()=>__recetas10f());
          const eR = await recargaA2(D, base, ()=>ev(D.A2, ()=>__estado10f("recetas"))); act["12d"] = {f, s, eA, eA2, eR, r};
          return {ok: f.ok===false && s.ok===true && eA!=="fallo" && eA2!=="fallo" && eR!=="fallo" && r.includes("qa10f-r1"), det: act["12d"]}; }
        finally{ await cierra(D.A, D.B); } });
    // 12e (corregida tras la primera corrida en la rama, ver LEEME «Bloque E»): en la versión inicial C, al terminar, volvía a pedir
    // «recetas» DESPUÉS de ver el fallo (bajada forzada) y la guardaba: un éxito posterior VERDADERO que suelta la marca con razón
    // (registro dbg12e). Para mirar solo la copia vieja, C pierde la conexión justo después de recibirla: nada posterior la confirma.
    // auditoría 11 (R22-AUD-13): el mismo cuerpo con los ids que sortea la app (la original) y con ids FIJOS: C con el menor y con el
    // mayor de los tres equipos (M89: el resultado del mutante dependía de qué copia llegaba primero)
    for(const [suf, devs, devC, k] of [["", null, null, "12e"], [" · ids fijos C<A<B", ["e0000000000000a01", "e0000000000000b02"], "e0000000000000001", "12e_c0"], [" · ids fijos A<B<C", ["e0000000000000a01", "e0000000000000b02"], "effffffffffffff0", "12e_cf"]])
    await paso(cs, "AUD10F.12e (R21-AUD-12, reloj adelantado) equipo C que se conecta por primera vez: con el reloj 1 hora ADELANTADO recibe «recetas» y queda detenido; el reloj se corrige; la otra pestaña C2 falla al guardar «recetas» (fallo nuevo); C pierde la conexión y aplica su copia (recibida antes del fallo). Esperado: el fallo sigue en C, C2 y tras recargar C2. Control: con conexión, una sincronización real de C lo suelta y C tiene r1 y r2" + suf,
      async ()=>{ const D = await PREPARA(nav, base, devs); let C = null;
        try{ await D.B.pag.evaluate(()=>__agregaReceta10f("qa10f-r1")); await h.sync(D.B.pag);
          C = await h.equipoNuevo(nav, base, D.DB, D.codigo, undefined, devC); await prep(C.pag); const t = await C.pag.evaluate(()=>Date.now());
          await C.pag.clock.setSystemTime(new Date(t + 3600e3));
          await C.pag.evaluate(()=>{ __barrera10f("recetas"); return __sync10f(); }); const det = await espBarrera(C.pag, "recetas");
          await C.pag.clock.setSystemTime(new Date(t + 5e3)); const C2 = await h.pestana(C.ctx, base, {reloj: t + 6e3}); await prep(C2); await espera(300);
          await D.B.pag.evaluate(()=>__agregaReceta10f("qa10f-r2")); await h.sync(D.B.pag);
          await C2.evaluate(()=>__lleno10f(["/recetas"])); const s2 = await h.sync(C2); await C2.evaluate(()=>__libre10f()); const f = await ev(C2, ()=>__estado10f("recetas"));
          C.red.estado = "caida"; await C.pag.evaluate(()=>__suelta10f("recetas")); const s1 = await fin10f(C.pag); await espera(500);
          const eC = await ev(C.pag, ()=>__estado10f("recetas")), eC2 = await ev(C2, ()=>__estado10f("recetas")), rC0 = await ev(C.pag, ()=>__recetas10f());
          const t2 = await C2.evaluate(()=>Date.now()); await C2.close(); const C3 = await h.pestana(C.ctx, base, {reloj: t2}); await prep(C3); const eR = await ev(C3, ()=>__estado10f("recetas"));
          C.red.estado = "ok"; const s3 = await h.sync(C.pag); await espera(500);
          const cC = {e: await ev(C.pag, ()=>__estado10f("recetas")), r: await ev(C.pag, ()=>__recetas10f())}, cC3 = await ev(C3, ()=>__estado10f("recetas"));
          act[k] = {det, s2, f, s1, eC, eC2, rC0, eR, s3, cC, cC3, devs, devC};
          return {ok: det && f==="fallo" && s1.ok===false && eC==="fallo" && eC2==="fallo" && eR==="fallo" && s3.ok===true && cC.e!=="fallo" && cC3!=="fallo"
            && cC.r.includes("qa10f-r1") && cC.r.includes("qa10f-r2"), det: act[k]}; }
        finally{ await cierra(D.A, D.B); if(C) await cierra(C); } });
    await paso(cs, "AUD10F.12f (R21-AUD-12, control positivo) fallos en «recetas» y «despensa»; con espacio solo para «recetas», una sincronización real suelta SOLO «recetas»; «despensa» sigue fallida; la marca de otra cuenta del mismo teléfono no cambia",
      async ()=>{ const D = await PREPARA(nav, base);
        try{ await D.B.pag.evaluate(()=>{ __agregaReceta10f("qa10f-r1"); S.despensa = S.despensa.concat({id:"qa10f-N", nombre:"Arroz QA10F N", alim:"qa10f-ar", cantidad:200, unidad:"g", fecha:hoyISO(), compra:hoyISO(), verificado:true, lugar:"despensa"}); guardar("despensa"); }); await h.sync(D.B.pag);
          const otra = await D.A2.evaluate(()=>{ const k = ALM_PRE + "qa10f-otra-cuenta/fallo_sec", v = JSON.stringify(["plan"]); localStorage.setItem(k, v); return v; });
          await D.A2.evaluate(()=>__lleno10f(["/recetas", "/despensa"])); const f = await h.sync(D.A2);
          await D.A2.evaluate(()=>{ __libre10f(); __lleno10f(["/despensa"]); }); const f2 = await h.sync(D.A2); await D.A2.evaluate(()=>__libre10f()); await espera(400);
          const eR = await ev(D.A2, ()=>__estado10f("recetas")), eD = await ev(D.A2, ()=>__estado10f("despensa")), r = await ev(D.A2, ()=>__recetas10f());
          const otraDespues = await D.A2.evaluate(()=>localStorage.getItem(ALM_PRE + "qa10f-otra-cuenta/fallo_sec"));
          act["12f"] = {f, f2, eR, eD, r, otra, otraDespues};
          return {ok: f.ok===false && eR!=="fallo" && eD==="fallo" && r.includes("qa10f-r1") && otraDespues===otra, det: act["12f"]}; }
        finally{ await cierra(D.A, D.B); } });
    // ───────── R21-AUD-13 ─────────
    // el fallo viejo (versión 0) ya está marcado; A pide y recibe la versión 1 y queda detenida; A2 marca un fallo NUEVO y la segunda
    // escritura de la marca (la que la identifica: momento o sello) falla; A aplica su copia anterior al fallo nuevo
    const caso13 = async (nav, base, sufijos, nombre) => { const D = await PREPARA(nav, base);
      try{ await D.B.pag.evaluate(()=>__agregaReceta10f("qa10f-r1")); await h.sync(D.B.pag);
        await D.A2.evaluate(()=>__lleno10f(["/recetas"])); const f1 = await h.sync(D.A2); await D.A2.evaluate(()=>__libre10f());
        await D.B.pag.evaluate(()=>__agregaReceta10f("qa10f-r2")); await h.sync(D.B.pag);
        await D.A.pag.evaluate(()=>{ __barrera10f("recetas"); return __sync10f(); }); const det = await espBarrera(D.A.pag, "recetas");
        await D.B.pag.evaluate(()=>__agregaReceta10f("qa10f-r3")); await h.sync(D.B.pag);
        await D.A2.evaluate(s=>__lleno10f(["/recetas"].concat(s)), sufijos); const f2 = await h.sync(D.A2); await D.A2.evaluate(()=>__libre10f());
        await D.A.pag.evaluate(()=>__suelta10f("recetas")); const s1 = await fin10f(D.A.pag); await espera(500);
        const eA = await ev(D.A.pag, ()=>__estado10f("recetas")), eA2 = await ev(D.A2, ()=>__estado10f("recetas"));
        const {eR, veces} = await recargaA2(D, base, async ()=>({eR: await ev(D.A2, ()=>__estado10f("recetas")), veces: await ev(D.A2, ()=>__guardada10f("recetas"))}));
        act[nombre] = {f1, det, f2, s1, eA, eA2, eR, veces};
        return {ok: f1.ok===false && det && f2.ok===false && s1.ok===true && eA==="fallo" && eA2==="fallo" && eR==="fallo" && veces===1, det: act[nombre]}; }
      finally{ await cierra(D.A, D.B); } };
    await paso(cs, "AUD10F.13a (R21-AUD-13) ya hay un fallo de «recetas»; A recibe una copia y queda detenida; A2 marca un fallo NUEVO y la escritura que lo identifica (momento/sello) falla; A aplica su copia (anterior al fallo nuevo). Esperado: el fallo sigue en A, A2 y tras recargar (una sola marca)",
      ()=>caso13(nav, base, ["/fallo_sec_t", "/fallo_sec_sello"], "13a"));
    await paso(cs, "AUD10F.13b (R21-AUD-13) lo mismo, pero NINGUNA escritura de la marca funciona (lista, momento y sello: solo se puede borrar). Esperado: el fallo sigue en A, A2 y tras recargar",
      ()=>caso13(nav, base, ["/fallo_sec", "/fallo_sec_t", "/fallo_sec_sello"], "13b"));
    await paso(cs, "AUD10F.13c (R21-AUD-13) fallo en una sección SIN marca previa y no se puede guardar ninguna marca (almacenamiento lleno para la marca). Esperado: la sección queda «fallo» en esa pestaña, la persona ve un aviso que dice que no se pudo guardar y que no cierre ni recargue, y el navegador pregunta antes de recargar",
      async ()=>{ const E = await abre(nav, base);
        try{ await prep(E.pag); await E.pag.evaluate(()=>__p10f()); await E.pag.evaluate(()=>{ window.__avisos10f = []; });
          /* auditoría 13 (R24-NEW-11): desde R24-AUD-06 la marca también se guarda en el DIARIO (IndexedDB). La premisa de esta prueba
             («no se puede guardar NINGUNA marca») exige ahora llenar también el diario; con solo localStorage lleno la marca queda
             guardada en el diario y sobrevive a la recarga sin preguntar (lo prueba AUD13.C de 49_auditoria13c). Lo esperado no cambia. */
          await E.pag.evaluate(()=>{ if(typeof IDBObjectStore!=="undefined") IDBObjectStore.prototype.put = function(){ throw new DOMException("QA: diario lleno", "QuotaExceededError"); }; });
          const e = await E.pag.evaluate(()=>{ __lleno10f(["/despensa", "/fallo_sec", "/fallo_sec_t", "/fallo_sec_sello"]); let x; try{ aplicaSeccion("despensa", JSON.parse(JSON.stringify(S.despensa))); x = "aplicó"; }catch(er){ x = estadoSeccion("despensa"); } return x; });
          await espera(400); const av = await E.pag.evaluate(()=>window.__avisos10f.join(" | "));
          let tipo = null; const hd = d => { tipo = d.type(); d.dismiss().catch(()=>{}); }; E.pag.on("dialog", hd);
          try{ await E.pag.mouse.click(5, 5); await E.pag.evaluate(()=>{ setTimeout(()=>location.reload(), 0); }); await E.pag.waitForTimeout(1500); } finally{ E.pag.off("dialog", hd); }
          const sigue = await E.pag.evaluate(()=>typeof estadoSeccion==="function" ? estadoSeccion("despensa") : null).catch(()=>null);
          act["13c"] = {e, av: av.slice(0, 300), tipo, sigue};
          const avisoOk = /no (pude|se pudo) guardar/i.test(av) && /(no cierres|no recargues|no cierre)/i.test(av);
          return {ok: e==="fallo" && avisoOk && tipo==="beforeunload" && sigue==="fallo", det: act["13c"]}; }
        finally{ await cierra(E); } });
    await paso(cs, "AUD10F.13d (R21-AUD-13, migración) marca guardada en el formato anterior (lista + momentos aparte); recargar DOS veces sin conexión (al abrir, la app sincroniza sola). Esperado: «recetas» sigue «fallo» en cada recarga, guardada UNA vez; control: una sincronización real posterior (con espacio) la suelta",
      async ()=>{ const D = await PREPARA(nav, base);
        try{ await D.B.pag.evaluate(()=>__agregaReceta10f("qa10f-r1")); await h.sync(D.B.pag);
          D.A.red.estado = "caida"; await D.A2.evaluate(()=>{ localStorage.setItem(ALM_PRE + DUENO + "/fallo_sec", JSON.stringify(["recetas"])); localStorage.setItem(ALM_PRE + DUENO + "/fallo_sec_t", JSON.stringify({recetas: Date.now() - 1000})); return true; });
          const [e1, v1] = await recargaA2(D, base, async ()=>[await ev(D.A2, ()=>__estado10f("recetas")), await ev(D.A2, ()=>__guardada10f("recetas"))]);
          const [e2, v2] = await recargaA2(D, base, async ()=>[await ev(D.A2, ()=>__estado10f("recetas")), await ev(D.A2, ()=>__guardada10f("recetas"))]);
          D.A.red.estado = "ok"; const s = await h.sync(D.A2); await espera(400); const e3 = await ev(D.A2, ()=>__estado10f("recetas"));
          act["13d"] = {e1, v1, e2, v2, s, e3};
          return {ok: e1==="fallo" && v1===1 && e2==="fallo" && v2===1 && s.ok===true && e3!=="fallo", det: act["13d"]}; }
        finally{ await cierra(D.A, D.B); } });
    await paso(cs, "AUD10F.13e (R21-AUD-13, cuentas) fallo de «recetas» en la cuenta A; se cambia a otra cuenta del mismo teléfono y se confirma allí «recetas»; se vuelve a A. Esperado: en la otra cuenta no figura el fallo de A; al volver, el fallo de A sigue",
      async ()=>{ const E = await abre(nav, base);
        try{ await prep(E.pag); await E.pag.evaluate(()=>__p10f());
          const r = await E.pag.evaluate(()=>{ __lleno10f(["/recetas"]); let e0; try{ aplicaSeccion("recetas", JSON.parse(JSON.stringify(S.recetas))); e0 = "aplicó"; }catch(e){ e0 = estadoSeccion("recetas"); } __libre10f();
            const d0 = DUENO; cambiaDueno("qa10f-otra"); const enOtra = estadoSeccion("recetas");
            const f = typeof fichaRecepcion==="function" ? fichaRecepcion() : Date.now() + 5000; RECIBIDO_EN = f; try{ aplicaSeccion("recetas", JSON.parse(JSON.stringify(S.recetas))); }catch(e){} finally{ RECIBIDO_EN = null; }
            cambiaDueno(d0); return {e0, enOtra, deVuelta: estadoSeccion("recetas")}; });
          act["13e"] = r; return {ok: r.e0==="fallo" && r.enOtra!=="fallo" && r.deVuelta==="fallo", det: r}; }
        finally{ await cierra(E); } });
    // ───────── R21-AUD-14 ─────────
    // borrado sin conexión con la intención que NO se puede guardar; la pestaña se cierra enseguida; otra pestaña se abre, vuelve la
    // conexión y se sincroniza con el servidor que aún tiene el registro. Válido: (i) el borrado se cumple en A y B, una vez, sin
    // «por revisar»; o (ii) el borrado NO se da por hecho: el registro sigue a la vista en A apenas se intenta, con un aviso, y al
    // final está en A y en B una sola vez. Inválido: desaparece de la pantalla y vuelve después.
    const caso14 = async (nav, base, nombre, campo, borra) => { const D = await PREPARA(nav, base);
      try{ await D.A2.close(); D.A2 = null; await D.A.pag.evaluate(()=>{ window.__avisos10f = []; });
        D.A.red.estado = "caida"; await D.A.pag.evaluate(()=>__lleno10f(["/borrar_int"]));
        const b = await D.A.pag.evaluate(borra); await espera(300);
        const a0 = await ev(D.A.pag, ()=>__ve10f()), av = await D.A.pag.evaluate(()=>window.__avisos10f.join(" | "));
        const t = await D.A.pag.evaluate(()=>Date.now()); await D.A.pag.close();
        D.A.pag = await h.pestana(D.A.ctx, base, {reloj: t}); await prep(D.A.pag); D.A.red.estado = "ok";
        await h.ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 1); const fA = await ev(D.A.pag, ()=>__ve10f()), fB = await ev(D.B.pag, ()=>__ve10f());
        act[nombre] = {b, a0, av: av.slice(0, 200), fA, fB};
        const cumplido = a0[campo]===0 && fA[campo]===0 && fB[campo]===0 && fA.revisar===0 && fB.revisar===0;
        const noHecho = a0[campo]===1 && av.length > 0 && fA[campo]===1 && fB[campo]===1;
        return {ok: cumplido || noHecho, det: Object.assign({resultado: cumplido ? "borrado cumplido" : noHecho ? "borrado no hecho, avisado" : "REAPARECIÓ o quedó inconsistente"}, act[nombre])}; }
      finally{ await cierra(D.A, D.B); } };
    await paso(cs, "AUD10F.14a (R21-AUD-14, lote) sin conexión, A quita el lote L (500 g, ya sincronizado) con el botón «Quitar»; la despensa se guarda pero la intención de borrado NO; la pestaña se cierra enseguida; otra pestaña reconecta con el servidor que aún tiene L. Esperado: L no reaparece después de haberse mostrado borrado",
      ()=>caso14(nav, base, "14a", "L", ()=>__quita10f("qa10f-L")));
    await paso(cs, "AUD10F.14b (R21-AUD-14, receta) lo mismo con una receta", ()=>caso14(nav, base, "14b", "r0", ()=>{ S.recetas = S.recetas.filter(r=>r.id!=="qa10f-r0"); guardar("recetas"); return true; }));
    await paso(cs, "AUD10F.14c (R21-AUD-14, boleta/pago) lo mismo con una boleta registrada", ()=>caso14(nav, base, "14c", "g1", ()=>{ S.prefs.gastos = S.prefs.gastos.filter(g=>g.id!=="qa10f-g1"); guardar("prefs"); return true; }));
    await paso(cs, "AUD10F.14d (R21-AUD-14, compromiso de compra) lo mismo con un compromiso", ()=>caso14(nav, base, "14d", "c1", ()=>{ S.compras.compromisos = S.compras.compromisos.filter(c=>c.id!=="qa10f-c1"); guardar("compras"); return true; }));
    await paso(cs, "AUD10F.14e (R21-AUD-14, plan) lo mismo con una comida del plan", ()=>caso14(nav, base, "14e", "p1", ()=>{ delete S.plan["1|Almuerzo"]; guardar("plan"); return true; }));
    await paso(cs, "AUD10F.14f (R21-AUD-14, control) el lote M solo FALTA en la copia local (carga parcial: nadie lo borró) y la intención no se puede guardar; al reconectar M vuelve en A y sigue en B (no es un borrado)",
      async ()=>{ const D = await PREPARA(nav, base);
        try{ await D.A2.close(); D.A2 = null; D.A.red.estado = "caida";
          await D.A.pag.evaluate(()=>{ const v = JSON.parse(localStorage.getItem(claveLocal("despensa"))); localStorage.setItem(claveLocal("despensa"), JSON.stringify(v.filter(x=>x.id!=="qa10f-M"))); return true; });
          const t = await D.A.pag.evaluate(()=>Date.now()); await D.A.pag.close(); D.A.pag = await h.pestana(D.A.ctx, base, {reloj: t}); await prep(D.A.pag);
          await D.A.pag.evaluate(()=>__lleno10f(["/borrar_int"])); const a0 = await ev(D.A.pag, ()=>__ve10f()); D.A.red.estado = "ok";
          await h.ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 1); await D.A.pag.evaluate(()=>__libre10f()); const fA = await ev(D.A.pag, ()=>__ve10f()), fB = await ev(D.B.pag, ()=>__ve10f());
          act["14f"] = {a0, fA, fB}; return {ok: a0.M===0 && fA.M===1 && fB.M===1 && fA.L===1, det: act["14f"]}; }
        finally{ await cierra(D.A, D.B); } });
    await paso(cs, "AUD10F.14g (R21-AUD-14, control) borrado normal de L (con espacio) sincronizado; un respaldo antiguo que trae L no lo revive en silencio (queda «por revisar»); la persona lo RESTAURA a propósito: L vuelve en A y en B, una vez",
      async ()=>{ const D = await PREPARA(nav, base);
        try{ await D.A2.close(); D.A2 = null; await D.A.pag.evaluate(()=>__quita10f("qa10f-L")); await h.ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 1);
          const b0 = {A: await ev(D.A.pag, ()=>__ve10f()), B: await ev(D.B.pag, ()=>__ve10f())};
          await D.A.pag.evaluate(()=>{ S.despensa = S.despensa.concat({id:"qa10f-L", nombre:"Arroz QA10F L", alim:"qa10f-ar", cantidad:500, unidad:"g", fecha:hoyISO(), compra:hoyISO(), verificado:true, lugar:"despensa"}); guardar("despensa"); return true; });
          await h.ronda([D.A.pag, D.B.pag], 1); const r1 = {A: await ev(D.A.pag, ()=>__ve10f()), B: await ev(D.B.pag, ()=>__ve10f())};
          const id = await D.A.pag.evaluate(()=>{ const x = (S.prefs.borradosRevisar||[]).find(y=>/qa10f-L/.test(JSON.stringify(y))); return x ? x.id : null; });
          const rest = id ? await D.A.pag.evaluate(i=>restauraBorrado(i), id) : null; await h.ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 1);
          const r2 = {A: await ev(D.A.pag, ()=>__ve10f()), B: await ev(D.B.pag, ()=>__ve10f())};
          act["14g"] = {b0, r1, id, rest, r2};
          return {ok: b0.A.L===0 && b0.B.L===0 && r1.A.L===0 && r1.B.L===0 && !!id && rest===true && r2.A.L===1 && r2.B.L===1, det: act["14g"]}; }
        finally{ await cierra(D.A, D.B); } });
    await paso(cs, "AUD10F.14h (R21-AUD-14, privacidad) cuenta A con el MISMO menú para cuatro perfiles (adulto, niño de 8 años, embarazada, en lactancia) y un borrado pendiente sin conexión; la receta compartida no nombra a nadie ni condiciones; se cambia a la cuenta B con el botón real: ni datos, ni cola de borrados, ni avisos de A aparecen en B, y un equipo nuevo de B no recibe nada de A",
      async ()=>{ const D = await PREPARA(nav, base); let C = null;
        try{ await D.A2.close(); D.A2 = null;
          const priv = await D.A.pag.evaluate(async ()=>{ S.prefs.miembros = [{id:"qa10f-m1", nombre:"Tomasa QA", edad:8, sexo:"M", alergias:["maní"]}, {id:"qa10f-m2", nombre:"Carla QA", edad:31, sexo:"M", embarazo:true}, {id:"qa10f-m3", nombre:"Lucía QA", edad:29, sexo:"M", lactancia:true}];
            if(typeof sincronizaHogar==="function") sincronizaHogar(); guardar("prefs"); let txt = null; const c0 = window.compartirTexto; window.compartirTexto = (titulo, texto) => { txt = String(titulo) + "\n" + String(texto); return Promise.resolve(true); };   // compartirTexto(título, texto)
            try{ RECETA_ABIERTA = "qa10f-r0"; TAB = "recetas"; render(); await new Promise(r=>setTimeout(r, 100)); const b = document.querySelector("#rec-compartir"); if(b) b.click(); await new Promise(r=>setTimeout(r, 200)); } finally{ window.compartirTexto = c0; }
            return {txt}; });
          await h.ronda([D.A.pag], 1); D.A.red.estado = "caida"; await D.A.pag.evaluate(()=>__quita10f("qa10f-M")); D.A.red.estado = "ok";
          const codB = h.nuevoCod(); const EB = await abre(nav, base); EB.red = await h.conServidorSync(EB.ctx, D.DB);
          await EB.pag.evaluate(c=>{ __adulto(); S.prefs.miembros = []; S.despensa = []; S.plan = {}; guardar("perfil","prefs","despensa","plan"); SYNC = {codigo:c}; SYNC_GEN++; guardaSync(); }, codB); await espera(400); const sB = await h.sync(EB.pag); await cierra(EB);
          const cambio = await D.A.pag.evaluate(async c=>{ const z = ms => new Promise(r=>setTimeout(r, ms)); modalSync(); await z(200); const s = document.querySelector("#sy-sale"); if(!s) return {ok:false, motivo:"sin «Desconectar»"};
            s.click(); await z(200); const si = document.querySelector("#cf-si"); if(!si) return {ok:false, motivo:"sin confirmación"}; si.click(); await z(400);
            modalSync(); await z(200); const i = document.querySelector("#sy-cod"); if(!i) return {ok:false, motivo:"sin campo de código"};
            i.value = c; document.querySelector("#sy-usa").click(); for(let k = 0; k < 100 && SYNC.codigo!==c; k++) await z(100); await z(2000); return {ok: SYNC.codigo===c, dueno: DUENO}; }, codB);
          const enB = await D.A.pag.evaluate(()=>{ const txt = JSON.stringify([S.prefs, S.despensa, S.recetas, S.compras, S.plan]);
            return {nombres: /Tomasa QA|Carla QA|Lucía QA/.test(txt), lotes: /qa10f-L|qa10f-M/.test(txt), receta: /qa10f-r0/.test(txt), intenciones: Object.keys(localStorage).filter(x=>x.indexOf(ALM_PRE + DUENO + "/borrar_int")===0).join(",") || null,   // R22-AUD-10: la lista y los registros
              cola: (typeof BORR_PEND!=="undefined" ? BORR_PEND : []).filter(x=>x.dueno===DUENO && /qa10f/.test(JSON.stringify(x))).length, revisar: ((S.prefs||{}).borradosRevisar||[]).length,
              fallos: Object.keys(localStorage).filter(x=>x.indexOf(ALM_PRE + DUENO + "/fallo_sec")===0).join(",") }; });   // R22-AUD-09: la lista y los registros
          await h.sync(D.A.pag);
          C = await h.equipoNuevo(nav, base, D.DB, codB); await prep(C.pag); await h.sync(C.pag); const enC = await C.pag.evaluate(()=>{ const txt = JSON.stringify([S.prefs, S.despensa, S.recetas, S.compras, S.plan]);
            return {nombres: /Tomasa QA|Carla QA|Lucía QA/.test(txt), lotes: /qa10f-L|qa10f-M/.test(txt), receta: /qa10f-r0/.test(txt), embarazo: /"embarazo":true|"lactancia":true/.test(txt)}; });
          const t = priv.txt || ""; const fuga = /Tomasa|Carla|Lucía|embaraz|lactanc|8 años|maní/i.test(t);
          act["14h"] = {compartido: t.slice(0, 400), fuga, sB, cambio, enB, enC};
          return {ok: t.length > 20 && /Receta QA10F cero/.test(t) && !fuga && cambio.ok && !enB.nombres && !enB.lotes && !enB.receta && !enB.intenciones && enB.cola===0 && enB.revisar===0 && !enB.fallos
            && !enC.nombres && !enC.lotes && !enC.receta && !enC.embarazo, det: act["14h"]}; }
        finally{ await cierra(D.A, D.B); if(C) await cierra(C); } });
    return {checks: cs, actual: act};
  } };
};
