// AUDITORÍA 9 · BLOQUE D (R20-AUD-18/19/20): sincronización, persistencia y privacidad. Lo esperado sale de la regla del
// propietario, escrito a mano (no del código):
//   · R20-AUD-18: borrar un registro es una INTENCIÓN de la persona y no se pierde por estar sin conexión, recargar, cerrar la
//     pestaña o reconectar con errores del servidor (503, 500, 409): al volver la conexión el registro queda borrado en todos los
//     equipos, una sola vez, sin «por revisar». Al revés, un registro que solo FALTA en la copia local (sin que nadie lo borrara)
//     no es un borrado: vuelve desde la cuenta.
//   · R20-AUD-19: lo que una pestaña recibió del servidor (la versión de partida de cada registro) es lo que las demás pestañas del
//     mismo equipo usan como partida: un cambio más nuevo de otro equipo no se pierde porque esta pestaña partía de una versión vieja.
//   · R20-AUD-20: una confirmación ANTIGUA (copia recibida antes del fallo) nunca borra un fallo más nuevo, aunque el momento del
//     fallo no se haya podido guardar (almacenamiento lleno a medias); los relojes se comparan en tiempo real (UTC: el cambio de
//     hora de Chile no confunde el orden); un reloj que retrocede deja el fallo puesto (lado seguro) hasta que vuelve a avanzar.
//     El texto que se comparte no revela condiciones del hogar (nombres, alergias, embarazo, menores).
// Datos SINTÉTICOS. Reloj fijo: lunes 2027-01-04 10:00 (America/Santiago), salvo donde se indica.
export default h => {
  const {abre, paso, cierra, espera} = h;
  const PREP = String.raw`
  window.__d9 = () => { __adulto(); S.prefs.franjas = ["Almuerzo"]; S.prefs.gastos = []; S.prefs.bienvenida = {hecho:true};
    S.alimentos = S.alimentos.filter(x=>x.id!=="qa9d-ar").concat({id:"qa9d-ar", nombre:"Arroz QA9D", cat:"Cereales", kcal:360, prot:7, carb:78, gras:1});
    const lote = (id, g) => ({id, nombre:"Arroz QA9D " + id.slice(-1), alim:"qa9d-ar", cantidad:g, unidad:"g", fecha:hoyISO(), compra:hoyISO(), verificado:true, lugar:"despensa"});
    S.despensa = [lote("qa9d-L", 500), lote("qa9d-M", 300)];
    guardar("perfil","prefs","alimentos","despensa"); TAB = "despensa"; SUBVISTA = null; RECETA_ABIERTA = null; render(); };
  // borra un lote con el botón REAL «Quitar» de la despensa
  window.__quita9d = id => { TAB = "despensa"; SUBVISTA = null; RECETA_ABIERTA = null; render(); const b = document.querySelector('[data-quita-desp="' + id + '"]');
    if(!b) return {ok:false, motivo:"sin botón"}; b.click(); return {ok: !S.despensa.some(x=>x.id===id)}; };
  // agrega un lote nuevo (otro equipo)
  window.__agrega9d = id => { S.despensa = S.despensa.concat({id, nombre:"Arroz QA9D " + id.slice(-1), alim:"qa9d-ar", cantidad:200, unidad:"g", fecha:hoyISO(), compra:hoyISO(), verificado:true, lugar:"despensa"}); guardar("despensa"); return {ok:true}; };
  window.__ve9d = () => { const ids = (S.despensa||[]).filter(x=>/^qa9d-/.test(x.id)).map(x=>x.id);
    return {ids: ids.slice().sort(), L: ids.includes("qa9d-L"), M: ids.includes("qa9d-M"), N: ids.includes("qa9d-N"), repetidos: ids.length - new Set(ids).size,
      revisar: (typeof BORR_PEND!=="undefined" ? BORR_PEND : []).filter(x=>x.dueno===DUENO && /qa9d/.test(String(x.c))).length,
      lote: (()=>{ const l = (S.despensa||[]).find(x=>x.id==="qa9d-L"); return l ? {lugar: l.lugar || "despensa", vence: l.vence || null, cant: l.cantidad, revisar: !!l.revisarCantidad} : null; })()}; };
  // formulario REAL de la despensa (lugar y vencimiento)
  window.__forma9d = async (o) => { TAB = "despensa"; SUBVISTA = null; render(); const it = document.querySelector('[data-edita-desp="qa9d-L"]'); if(!it) return {ok:false, motivo:"sin fila"};
    it.click(); await new Promise(r=>setTimeout(r, 60)); if(!document.querySelector("#de-cant")) return {ok:false, motivo:"sin formulario"};
    if(o.lugar){ const b = document.querySelector('#de-lugar [data-l="' + o.lugar + '"]'); if(!b) return {ok:false, motivo:"sin lugar"}; b.click(); }
    if(o.vence) document.querySelector("#de-vence").value = o.vence;
    document.querySelector("#de-guarda").click(); await new Promise(r=>setTimeout(r, 60)); return {ok:true}; };
  // marca de fallo: limpia las dos claves guardadas y la memoria de ESTA pestaña
  // auditoría 11 (R22-AUD-09): también los registros propios de cada fallo (claveFallo()+"/<sección>/<op>")
  window.__limpiaFallo9d = () => { try{ localStorage.removeItem(claveFallo()); localStorage.removeItem(claveFallo() + "_t"); const p = claveFallo() + "/"; Object.keys(localStorage).filter(x=>x.indexOf(p)===0).forEach(x=>localStorage.removeItem(x)); }catch(_){} cargaFallo(); return Date.now(); };
  // falla al guardar en el teléfono lo que termina en «fin» (QuotaExceededError) mientras corre fn
  // R22-AUD-09: «/fallo_sec» = la lista y los registros propios («…/fallo_sec/<sección>/<op>»)
  window.__lleno9d = (fin, fn) => { const s0 = Storage.prototype.setItem; Storage.prototype.setItem = function(k, v){ if(fin.some(f=>String(k).endsWith(f) || (f==="/fallo_sec" && String(k).includes("/fallo_sec/")))) throw new DOMException("lleno QA9D", "QuotaExceededError"); return s0.call(this, k, v); };
    try{ return fn(); } finally{ Storage.prototype.setItem = s0; } };
  // la ruta REAL de lo recibido: aplicaSeccion con el momento en que se recibió (RECIBIDO_EN)
  // auditoría 10 (R21-AUD-12): una confirmación es la FICHA de una copia pedida al servidor (fichaRecepcion), tomada en el momento
  // que el caso indica; una versión sin fichas usa el momento del reloj como antes. __toma9d() → {id, t}
  window.__f9d = []; window.__toma9d = () => ({id: typeof fichaRecepcion==="function" ? (window.__f9d.push(fichaRecepcion()), "f" + (window.__f9d.length - 1)) : Date.now(), t: Date.now()});
  window.__confirma9d = (k, recibido) => { RECIBIDO_EN = typeof recibido==="string" && /^f\d+$/.test(recibido) ? window.__f9d[Number(recibido.slice(1))] : recibido; try{ aplicaSeccion(k, JSON.parse(JSON.stringify(S[k]))); return true; } catch(e){ return String(e.message||e); } finally{ RECIBIDO_EN = null; } };
  `;
  const prep = p => p.evaluate(P=>(0,eval)(P), PREP);
  const ve = p => p.evaluate(()=>__ve9d());
  // la pestaña se cierra y se abre otra en el MISMO equipo (mismo almacenamiento), con el reloj donde iba
  const reabre = async (E, base) => { const t = await E.pag.evaluate(()=>Date.now()); await E.pag.waitForTimeout(600); await E.pag.close(); E.pag = await h.pestana(E.ctx, base, {reloj: t}); await prep(E.pag); };
  const DOS = async (nav, base) => { const D = await h.dosEquipos(nav, base); await prep(D.A.pag); await prep(D.B.pag);
    await D.A.pag.evaluate(()=>__d9()); await h.ronda([D.A.pag, D.B.pag], 2); return D; };
  // borrado final: sin L, con lo demás una sola vez, sin «por revisar»
  const borradoOk = (x, otros) => !x.L && x.repetidos===0 && x.revisar===0 && otros.every(k=>x[k]);
  return {
  async "AUD9D-R20"(nav, base){
    const cs = [], act = {};
    // ── R20-AUD-18 · intención de borrado ──
    await paso(cs, "AUD9D.18a (R20-AUD-18) sin conexión, A borra el lote L con «Quitar» y RECARGA la página (sigue sin conexión); vuelve la conexión: L queda borrado en A y en B, el lote M sigue en los dos (una vez) y nada queda «por revisar»",
      async ()=>{ const D = await DOS(nav, base); try{ const b0 = await ve(D.B.pag);
          D.A.red.estado = "caida"; const q = await D.A.pag.evaluate(()=>__quita9d("qa9d-L")); await h.recarga(D.A.pag); await prep(D.A.pag); const a1 = await ve(D.A.pag);
          D.A.red.estado = "ok"; await h.ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 1);
          const r = {b0, q, a1, A: await ve(D.A.pag), B: await ve(D.B.pag)}; act.a18 = r;
          return {ok: b0.L && b0.M && q.ok && !a1.L && borradoOk(r.A, ["M"]) && borradoOk(r.B, ["M"]), det: r}; }
        finally{ await cierra(D.A, D.B); } });
    await paso(cs, "AUD9D.18b (R20-AUD-18) sin conexión, A borra L y CIERRA la pestaña; abre otra (mismo equipo) y vuelve la conexión: L queda borrado en A y en B y M sigue",
      async ()=>{ const D = await DOS(nav, base); try{
          D.A.red.estado = "caida"; const q = await D.A.pag.evaluate(()=>__quita9d("qa9d-L")); await reabre(D.A, base); const a1 = await ve(D.A.pag);
          D.A.red.estado = "ok"; await h.ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 1);
          const r = {q, a1, A: await ve(D.A.pag), B: await ve(D.B.pag)}; act.b18 = r;
          return {ok: q.ok && !a1.L && borradoOk(r.A, ["M"]) && borradoOk(r.B, ["M"]), det: r}; }
        finally{ await cierra(D.A, D.B); } });
    await paso(cs, "AUD9D.18c (R20-AUD-18, control: ausencia temporal) la copia guardada en A NO tiene L, pero nadie lo borró (se escribió sin L por fuera de la app, como una copia incompleta); A recarga y sincroniza: L NO se borra en la cuenta, vuelve a A y sigue en B",
      async ()=>{ const D = await DOS(nav, base); try{
          await D.A.pag.evaluate(()=>{ const k = claveLocal("despensa"), v = JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v.filter(x=>x.id!=="qa9d-L"))); });
          await D.A.pag.reload(); await D.A.pag.waitForFunction(()=>typeof S!=="undefined" && typeof render==="function"); await D.A.pag.addScriptTag({content: h.AYUDA}); await D.A.pag.addScriptTag({content: h.AYUDA7}); await prep(D.A.pag);
          const a1 = await ve(D.A.pag); await h.ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 1);
          const r = {a1, A: await ve(D.A.pag), B: await ve(D.B.pag)}; act.c18 = r;
          return {ok: !a1.L && [r.A, r.B].every(x=>x.L && x.M && x.repetidos===0), det: r}; }
        finally{ await cierra(D.A, D.B); } });
    await paso(cs, "AUD9D.18d (R20-AUD-18, errores del servidor) sin conexión, A borra L y recarga; mientras, B agrega el lote N (la cuenta avanza: la subida de A recibe 409); al volver la conexión, la primera subida de A responde 503 y la segunda 500: al final L está borrado y M y N están UNA vez en A y en B",
      async ()=>{ const D = await DOS(nav, base); try{
          D.A.red.estado = "caida"; const q = await D.A.pag.evaluate(()=>__quita9d("qa9d-L")); await h.recarga(D.A.pag); await prep(D.A.pag);
          await D.B.pag.evaluate(()=>__agrega9d("qa9d-N")); await h.ronda([D.B.pag], 2);
          let fallas = [503, 500]; const vistos = [];
          await D.A.ctx.route(/\/api\/sync/, async route=>{ const rq = route.request(); if(rq.method()==="PUT" && fallas.length){ const st = fallas.shift(); vistos.push(st);
              return route.fulfill({status: st, headers: {"content-type":"application/json"}, body: JSON.stringify({error: "servidor de prueba QA9D: " + st})}); } return route.fallback(); });
          D.A.red.estado = "ok"; const s = []; for(let i = 0; i < 4; i++){ await espera(450); s.push(await h.sync(D.A.pag)); }
          await h.ronda([D.B.pag, D.A.pag, D.B.pag], 1);
          const r = {q, vistos, s: s.map(x=>x.ok ? "ok" : String(x.error).slice(0, 60)), A: await ve(D.A.pag), B: await ve(D.B.pag)}; act.d18 = r;
          return {ok: q.ok && vistos.join(",")==="503,500" && borradoOk(r.A, ["M","N"]) && borradoOk(r.B, ["M","N"]), det: r}; }
        finally{ await cierra(D.A, D.B); } });
    // ── R20-AUD-19 · identidad de lo recibido entre pestañas ──
    // El desempate de sellos iguales es por equipo: se fija A > B para que la prueba sea determinista (si la versión de partida
    // de la pestaña 2 es vieja, la unión ve «los dos cambiaron el lugar» y gana A con su lugar viejo).
    await paso(cs, "AUD9D.19a (R20-AUD-19) A tiene dos pestañas. B cambia el lugar de L a «refri» y la pestaña 1 de A lo recibe (la 2 lo ve por la otra pestaña); B lo cambia otra vez a «congelador»; la pestaña 2 cambia el vencimiento (2027-03-01) con el formulario y sincroniza: en los tres queda «congelador» (lo último de B) y el vencimiento de A, 500 g, sin «por revisar»",
      async ()=>{ const D = await DOS(nav, base); let P2 = null; try{
          await D.A.pag.evaluate(()=>{ SYNC.dev = "ezzzzzzzz-qa9d-A"; guardaSync(); }); await D.B.pag.evaluate(()=>{ SYNC.dev = "e00000000-qa9d-B"; guardaSync(); });
          await h.ronda([D.A.pag, D.B.pag], 1);
          const t = await D.A.pag.evaluate(()=>Date.now()); P2 = await h.pestana(D.A.ctx, base, {reloj: t}); await prep(P2);
          const b1 = await D.B.pag.evaluate(()=>__forma9d({lugar:"refri"})); await h.ronda([D.B.pag], 1);
          await h.sync(D.A.pag); await espera(900); const p2a = await ve(P2);
          const b2 = await D.B.pag.evaluate(()=>__forma9d({lugar:"congelador"})); await h.ronda([D.B.pag], 1);
          const f = await P2.evaluate(()=>__forma9d({vence:"2027-03-01"})); await espera(400); await h.sync(P2); await espera(600);
          await h.ronda([D.B.pag, D.A.pag, P2, D.B.pag], 1); await espera(600);
          const r = {b1, b2, f, p2a, A1: await ve(D.A.pag), A2: await ve(P2), B: await ve(D.B.pag)}; act.a19 = r;
          const bien = x => x.lote && x.lote.lugar==="congelador" && x.lote.vence==="2027-03-01" && x.lote.cant===500 && !x.lote.revisar && x.revisar===0 && x.repetidos===0;
          return {ok: b1.ok && b2.ok && f.ok && p2a.lote && p2a.lote.lugar==="refri" && bien(r.A1) && bien(r.A2) && bien(r.B), det: r}; }
        finally{ if(P2) await P2.close().catch(()=>{}); await cierra(D.A, D.B); } });
    // ── R20-AUD-20 · marca de fallo entre pestañas, relojes y almacenamiento ──
    await paso(cs, "AUD9D.20a (R20-AUD-20) dos pestañas del mismo equipo. La 2 recibió «recetas» en el momento R; DESPUÉS la 1 marca un fallo en «recetas» y el teléfono guarda la lista de fallos pero NO su momento (lleno a medias); la 2 confirma su copia recibida en R (antigua): el fallo sigue en las dos pestañas y tras recargar la 1",
      async ()=>{ const E = await abre(nav, base); let P2 = null; try{ await prep(E.pag); await E.pag.evaluate(()=>__limpiaFallo9d());
          const t = await E.pag.evaluate(()=>Date.now()); P2 = await h.pestana(E.ctx, base, {reloj: t}); await prep(P2); await P2.evaluate(()=>cargaFallo());
          const FR = await P2.evaluate(()=>__toma9d()), R = FR.t; await espera(400);
          const m = await E.pag.evaluate(()=>__lleno9d(["/fallo_sec_t"], ()=>{ marcaFallo("recetas"); return {lista: localStorage.getItem(claveFallo()), momentos: localStorage.getItem(claveFallo() + "_t"), t: Date.now()}; }));
          await espera(400); const b0 = await P2.evaluate(()=>estadoSeccion("recetas"));
          const c = await P2.evaluate(R=>__confirma9d("recetas", R), FR.id); await espera(400);
          const b1 = await P2.evaluate(()=>estadoSeccion("recetas")), a1 = await E.pag.evaluate(()=>estadoSeccion("recetas"));
          await h.recarga(E.pag); const a2 = await E.pag.evaluate(()=>estadoSeccion("recetas"));
          const r = {R, m, b0, c, b1, a1, a2}; act.a20 = r;
          return {ok: R < m.t && /recetas/.test(m.lista || "") && !m.momentos && b0==="fallo" && c===true && b1==="fallo" && a1==="fallo" && a2==="fallo", det: r}; }
        finally{ if(P2) await P2.close().catch(()=>{}); await cierra(E); } });
    await paso(cs, "AUD9D.20b (R20-AUD-20, control) lo mismo, pero la pestaña 2 confirma una copia recibida DESPUÉS del fallo: el fallo se suelta en las dos pestañas y no vuelve al recargar",
      async ()=>{ const E = await abre(nav, base); let P2 = null; try{ await prep(E.pag); await E.pag.evaluate(()=>__limpiaFallo9d());
          const t = await E.pag.evaluate(()=>Date.now()); P2 = await h.pestana(E.ctx, base, {reloj: t}); await prep(P2); await P2.evaluate(()=>cargaFallo());
          const m = await E.pag.evaluate(()=>__lleno9d(["/fallo_sec_t"], ()=>{ marcaFallo("recetas"); return {t: Date.now()}; }));
          await espera(1500); const F2 = await P2.evaluate(()=>__toma9d()), R2 = F2.t; const c = await P2.evaluate(R=>__confirma9d("recetas", R), F2.id); await espera(400);
          const b1 = await P2.evaluate(()=>estadoSeccion("recetas")), a1 = await E.pag.evaluate(()=>estadoSeccion("recetas"));
          await h.recarga(E.pag); const a2 = await E.pag.evaluate(()=>estadoSeccion("recetas"));
          const r = {m, R2, c, b1, a1, a2}; act.b20 = r;
          return {ok: R2 > m.t && c===true && b1!=="fallo" && a1!=="fallo" && a2!=="fallo", det: r}; }
        finally{ if(P2) await P2.close().catch(()=>{}); await cierra(E); } });
    await paso(cs, "AUD9D.20c (R20-AUD-20, almacenamiento lleno del todo) la pestaña 1 no puede guardar ni la lista ni el momento: el fallo queda en SU memoria; la pestaña 2 (que no lo conoce) confirma una copia antigua: el fallo de la 1 sigue",
      async ()=>{ const E = await abre(nav, base); let P2 = null; try{ await prep(E.pag); await E.pag.evaluate(()=>__limpiaFallo9d());
          const t = await E.pag.evaluate(()=>Date.now()); P2 = await h.pestana(E.ctx, base, {reloj: t}); await prep(P2); await P2.evaluate(()=>cargaFallo());
          const FR = await P2.evaluate(()=>__toma9d()); await espera(300);
          const m = await E.pag.evaluate(()=>__lleno9d(["/fallo_sec", "/fallo_sec_t"], ()=>{ marcaFallo("alimentos"); return {lista: localStorage.getItem(claveFallo()), est: estadoSeccion("alimentos")}; }));
          const c = await P2.evaluate(R=>__confirma9d("alimentos", R), FR.id); await espera(400);
          const r = {m, c, b: await P2.evaluate(()=>estadoSeccion("alimentos")), a: await E.pag.evaluate(()=>estadoSeccion("alimentos"))}; act.c20 = r;
          return {ok: !m.lista && m.est==="fallo" && c===true && r.a==="fallo", det: r}; }
        finally{ if(P2) await P2.close().catch(()=>{}); await cierra(E); } });
    await paso(cs, "AUD9D.20d (R20-AUD-20, cambio de hora de Chile) el fallo se marca a las 23:30 del sábado 3 de abril de 2027 (antes de que la hora retroceda a las 00:00); una copia recibida a las 23:20 (antes del fallo) no lo suelta; una recibida a las 23:10 de la SEGUNDA pasada (después del cambio: más tarde en tiempo real aunque el reloj marque una hora menor) sí lo suelta",
      async ()=>{ const E = await abre(nav, base, {reloj: "2027-04-04T02:20:00Z"}); try{ await prep(E.pag); await E.pag.evaluate(()=>__limpiaFallo9d());
          const hora = () => E.pag.evaluate(()=>new Intl.DateTimeFormat("es-CL", {timeZone:"America/Santiago", hour:"2-digit", minute:"2-digit", hourCycle:"h23"}).format(new Date()));
          const F1 = await E.pag.evaluate(()=>__toma9d()), h1 = await hora();
          await E.pag.clock.fastForward(10*60*1000); const h2 = await hora(); await E.pag.evaluate(()=>marcaFallo("recetas"));
          const c1 = await E.pag.evaluate(R=>__confirma9d("recetas", R), F1.id), e1 = await E.pag.evaluate(()=>estadoSeccion("recetas"));
          await E.pag.clock.fastForward(40*60*1000); const h3 = await hora(), F3 = await E.pag.evaluate(()=>__toma9d());
          const c3 = await E.pag.evaluate(R=>__confirma9d("recetas", R), F3.id), e3 = await E.pag.evaluate(()=>estadoSeccion("recetas"));
          const r = {h1, h2, h3, c1, e1, c3, e3}; act.d20 = r;
          return {ok: h1==="23:20" && h2==="23:30" && h3==="23:10" && c1===true && e1==="fallo" && c3===true && e3!=="fallo", det: r}; }
        finally{ await cierra(E); } });
    await paso(cs, "AUD9D.20e (R20-AUD-20, reloj que retrocede) tras marcar el fallo, el reloj del teléfono vuelve 1 hora atrás: una copia recibida en ese momento NO suelta el fallo (no se puede saber si es posterior: queda del lado seguro, la sección se vuelve a bajar); cuando el reloj pasa el momento del fallo, una copia nueva sí lo suelta",
      async ()=>{ const E = await abre(nav, base); try{ await prep(E.pag); await E.pag.evaluate(()=>__limpiaFallo9d());
          // auditoría 10: la copia que NO debe soltar es una pedida ANTES del fallo (en una versión sin fichas: la hora atrasada, como antes)
          const F0 = await E.pag.evaluate(()=>__toma9d()); await espera(20);
          const T = await E.pag.evaluate(()=>{ marcaFallo("recetas"); return Date.now(); });
          await E.pag.clock.setSystemTime(new Date(T - 3600*1000)); const R1 = await E.pag.evaluate(()=>Date.now());
          const c1 = await E.pag.evaluate(R=>__confirma9d("recetas", R), typeof F0.id==="string" ? F0.id : R1), e1 = await E.pag.evaluate(()=>estadoSeccion("recetas"));
          await E.pag.clock.setSystemTime(new Date(T + 60*1000)); const F2 = await E.pag.evaluate(()=>__toma9d()), R2 = F2.t;
          const c2 = await E.pag.evaluate(R=>__confirma9d("recetas", R), F2.id), e2 = await E.pag.evaluate(()=>estadoSeccion("recetas"));
          const r = {T, R1, R2, c1, e1, c2, e2}; act.e20 = r;
          return {ok: R1 < T && c1===true && e1==="fallo" && R2 > T && c2===true && e2!=="fallo", det: r}; }
        finally{ await cierra(E); } });
    // ── R20-AUD-20 · textos compartidos ──
    await paso(cs, "AUD9D.20f (R20-AUD-20, privacidad) hogar con una integrante EMBARAZADA y un niño de 8 años alérgico al maní: el diario semanal, la lista de compras y una receta que se comparten (botones reales, texto capturado) no llevan nombres de integrantes, «embarazo», «lactancia», «menor», «niño», «alergia de», «alérgico» ni «maní»; control: los textos sí tienen su contenido (el nombre de la receta)",
      async ()=>{ const E = await abre(nav, base); try{ await prep(E.pag);
          const r = await E.pag.evaluate(async ()=>{ __adulto(); S.prefs.franjas = ["Almuerzo"]; S.prefs.bienvenida = {hecho:true};
            S.prefs.miembros = [{id:"titular", titular:true}, {id:"qa9d-emb", nombre:"Integrante QA9D Rosa", edad:30, sexo:"M", peso:65, etapa:"embarazo", alergias:[], excluye:[]},
              {id:"qa9d-nin", nombre:"Integrante QA9D Tomás", edad:8, sexo:"H", peso:28, alergias:["maní"], excluye:[]}]; if(typeof sincronizaHogar==="function") sincronizaHogar();
            S.alimentos = S.alimentos.filter(x=>x.id!=="qa9d-ar").concat({id:"qa9d-ar", nombre:"Arroz QA9D", cat:"Cereales", kcal:360, prot:7, carb:78, gras:1});
            S.precios = S.precios.filter(p=>p.alim!=="qa9d-ar").concat({id:"qa9d-p", alim:"qa9d-ar", tienda:"Jumbo", tipo:"pag", precio:1000, cant:1, unidad:"kg", fecha:hoyISO()});
            S.recetas = S.recetas.filter(x=>x.id!=="qa9d-r").concat({id:"qa9d-r", nombre:"Arroz QA9D graneado", porciones:1, ing:[{alim:"qa9d-ar", g:100}], pasos:["Cocer."], franja:["Almuerzo"]});
            S.plan = {}; for(let d = 0; d < 7; d++) S.plan[d + "|Almuerzo"] = {rec:"qa9d-r", porciones:2.6};
            S.despensa = []; S.compras = {marcados:[], quitados:[], compromisos:[]}; guardar("perfil","prefs","alimentos","precios","recetas","plan","despensa","compras"); COMPRA_MEMO = null;
            const capt = []; try{ Object.defineProperty(navigator, "share", {value: undefined, configurable:true}); }catch(_){}
            Object.defineProperty(navigator, "clipboard", {value: {writeText: t => { capt.push(String(t)); return Promise.resolve(); }}, configurable:true});
            const pausa = () => new Promise(ok=>setTimeout(ok, 120));
            await new Promise(ok=>preparaPlanificador(ok)); modalDiarioSemanal(); await pausa(); const bd = document.querySelector("#ds-copia"); if(bd) bd.click(); await pausa(); cierraModal();
            TAB = "compras"; SUBVISTA = null; RECETA_ABIERTA = null; render(); await pausa(); const bl = document.querySelector("#lista-compartir"); if(bl) bl.click(); await pausa();
            TAB = "recetas"; RECETA_ABIERTA = "qa9d-r"; render(); await pausa(); const br = document.querySelector("#rec-compartir"); if(br) br.click(); await pausa(); RECETA_ABIERTA = null;
            return {botones: [!!bd, !!bl, !!br], textos: capt}; });
          // (el aviso GENÉRICO de la receta —«según las alergias y restricciones de quien la vaya a comer»— va siempre, con o sin condiciones en el hogar: no revela nada; por eso «alergia» sola no se busca)
          const prohibido = /Rosa|Tom[aá]s|Integrante QA9D|embaraz|lactan|menores|menor de|ni[nñ]os?(?![a-záéíóúñ])|alergia de|al[eé]rgic|man[ií](?![a-záéíóúñ])/i;
          const fugas = r.textos.map(t=>{ const m = prohibido.exec(t); return m ? m[0] + " … " + t.slice(Math.max(0, m.index - 60), m.index + 60).replace(/\n/g, " ⏎ ") : null; });
          act.f20 = {botones: r.botones, n: r.textos.length, fugas};
          return {ok: r.botones.every(Boolean) && r.textos.length===3 && fugas.every(x=>x===null) && r.textos.every(t=>/Arroz QA9D/.test(t)), det: {botones: r.botones, n: r.textos.length, fugas, inicio: r.textos.map(t=>t.slice(0, 120))}}; }
        finally{ await cierra(E); } });
    return {checks: cs, actual: act};
  }};
};
