// AUDITORÍA 10 · BLOQUE D-2 (perfil que cambia durante un diálogo y ajustes del hogar: R21-AUD-11). Datos SINTÉTICOS.
// Lo esperado sale de la REGLA del propietario y se escribió a mano ANTES de ejecutar (no se calcula con el código probado):
//  P0 · Dos pestañas de la MISMA cuenta. En la pestaña A (titular adulto de 30 años, semana con 1 almuerzo conocido) se abre «Menú de
//    menor costo». Con el diálogo abierto, la pestaña B cambia algo y lo guarda. Después, en A, clic REAL en «Pasar este menú a mi
//    semana» (y «Cambiar» si lo pide). Esperado en cada variante: la semana de A NO cambia (ni en memoria ni tras RECARGAR), no se crea
//    ninguna receta «Menú barato», no se guarda ningún precio del menú y A dice «No cambié tu semana». Variantes: titular menor (15),
//    embarazo, lactancia, edad sin dato, alergia nueva (maní), exclusión nueva, presupuesto ajustado y semana cambiada en B (como una
//    semana importada o recibida por sincronización). Cambio de cuenta: A queda bloqueada y la semana guardada de su cuenta no cambia.
//    Control positivo: sin cambios en B, el mismo clic SÍ pasa el menú a la semana (los 7 días).
//  P1 · «Diario y semanal» de un titular protegido (15 años): dice «sin meta automática» y nunca «de 0».
//  P1 · Porciones con el ajuste del titular (factor 0,75, en cuartos): un adulto solo → 0,75; dos adultos → 1 + 0,75 = 1,75 (antes
//    1,5: el otro adulto comía 0,75 sin pedirlo); hogar mixto (titular + niña de 6 años 0,6 + otro adulto) → 0,6 + 1 + 0,75 = 2,35;
//    con factor 1,5 → 0,6 + 1 + 1,5 = 3,1; titular protegido (15 años) → el factor no se aplica (2 adultos: 2).
//  Privacidad · el texto que se comparte (Diario y semanal, lista de compras) no nombra a la integrante embarazada ni dice
//    «embarazo», «lactancia» ni una condición.
export default h => {
  const {abre, paso, cierra} = h;
  const PREP = String.raw`
  window.__a11 = () => { __adulto(); S.perfil.edad = 30; S.perfil.etapa = ""; S.prefs.alergias = []; S.prefs.miembros = []; S.prefs.evitar = []; S.prefs.franjas = ["Desayuno","Almuerzo","Once"];
    S.prefs.presupuesto = 80000; S.prefs.sinLimite = false; S.prefs.bienvenida = {hecho:true};
    __alim({id:"qa11-k", nombre:"Alimento QA11", cat:"Cereales", kcal:350, prot:10, carb:70, gras:2}); __receta("qa11-r", "Receta QA11", [{alim:"qa11-k", g:100}], "Almuerzo");
    S.plan = {"0|Almuerzo": {rec:"qa11-r", porciones:1}}; guardar("perfil","prefs","alimentos","recetas","plan"); render(); };
  window.__abreMenu11 = async () => { cierraModal(); modalMenuBarato();
    for(let i=0;i<300;i++){ const m = document.querySelector("#modal"); if(m && !/Cargando precios/.test(m.textContent) && document.querySelector("#mb-semana")) break; await new Promise(r=>setTimeout(r,100)); }
    return !!document.querySelector("#mb-semana"); };
  // avisos que ve la persona (el rechazo puede mostrarse en el diálogo o como aviso, si la confirmación reemplazó el diálogo)
  window.__avisos11 = []; { const a0 = window.avisa; window.avisa = (t, ...x) => { __avisos11.push(String(t)); return a0(t, ...x); }; }
  // texto que se compartiría con el botón REAL «Copiar o compartir» del modal «Diario y semanal»
  window.__comparte11 = () => { const c0 = window.compartirTexto; let t = null; window.compartirTexto = (tit, x) => { t = x; };
    try{ SUBVISTA = null; ir("semana"); render(); modalDiarioSemanal(); const m = ((document.querySelector("#modal")||{}).innerText||"").replace(/\s+/g," "); document.querySelector("#ds-copia").click(); cierraModal(); return {modal: m, texto: t || ""}; }
    finally { window.compartirTexto = c0; } };
  window.__foto11 = () => ({plan: JSON.stringify(S.plan), menuRec: S.recetas.filter(r=>r.origen==="menu-barato").length, menuPrecios: S.precios.filter(p=>p.origen==="menu-barato").length,
    msg: ((document.querySelector("#mb-sem-res")||{}).textContent||"").replace(/\s+/g," ").trim().slice(0,300), aviso: __avisos11.slice(-2).join(" | ").slice(0,400)});
  `;
  const prep = p => p.evaluate(P=>(0,eval)(P), PREP);
  const corre = (pag, fn, arg) => pag.evaluate(async ([f, a])=>await (0,eval)("(" + f + ")")(a), [String(fn), arg]);
  // cambios que la pestaña B guarda mientras A tiene el diálogo abierto
  const CAMBIOS = {
    menor: `()=>{ S.perfil.edad = 15; guardar("perfil"); }`,
    embarazo: `()=>{ S.perfil.etapa = "embarazo"; guardar("perfil"); }`,
    lactancia: `()=>{ S.perfil.etapa = "lactancia"; guardar("perfil"); }`,
    edadSinDato: `()=>{ S.perfil.edad = null; guardar("perfil"); }`,
    alergia: `()=>{ S.prefs.alergias = ["maní"]; guardar("prefs"); }`,
    exclusion: `()=>{ S.prefs.evitar = ["atún"]; guardar("prefs"); }`,
    presupuesto: `()=>{ S.prefs.presupuesto = 20000; guardar("prefs"); }`,
    semana: `()=>{ S.plan = Object.assign({}, S.plan, {"1|Almuerzo": {rec:"qa11-r", porciones:2}}); guardar("plan"); }`,
    ninguno: `()=>{}`,
  };
  return {
  async "AUD10E-R14"(nav, base){
    const cs = [];
    const E = await abre(nav, base); const {pag} = E; await prep(pag);
    try{
    // una variante: A abre el diálogo, B guarda el cambio, A hace clic real; se mira A en memoria y tras recargar
    const variante = async (nombre) => {
      await corre(pag, `()=>{ __a11(); }`); const okModal = await corre(pag, `async ()=>await __abreMenu11()`);
      const antes = await corre(pag, `()=>__foto11()`);
      const B = await h.pestana(E.ctx, base, {reloj: await pag.evaluate(()=>Date.now())}); await prep(B);
      await corre(B, CAMBIOS[nombre]); const planB = await corre(B, `()=>JSON.stringify(S.plan)`); await B.close();
      await pag.waitForTimeout(400);   // A ya recibió el aviso de la otra pestaña (secuencia controlada, sin cambiar el reloj)
      if(await pag.locator("#mb-semana").count()) await pag.click("#mb-semana");
      await pag.waitForTimeout(150); if(await pag.locator("#cf-si").count()){ await pag.click("#cf-si"); await pag.waitForTimeout(150); }
      const despues = await corre(pag, `()=>__foto11()`);
      await h.recarga(pag); await prep(pag); const recargada = await corre(pag, `()=>__foto11()`);
      return {okModal, antes, planB, despues, recargada}; };
    const sinCambio = r => r.okModal && r.despues.plan===r.planB && r.recargada.plan===r.planB && r.despues.menuRec===r.antes.menuRec && r.recargada.menuRec===r.antes.menuRec
      && r.recargada.menuPrecios===r.antes.menuPrecios && /No cambi[eé] tu semana/.test(r.despues.msg + " " + r.despues.aviso);
    for(const [k, txt] of [["menor","titular pasa a 15 años"],["embarazo","titular con embarazo"],["lactancia","titular con lactancia"],["edadSinDato","edad del titular sin dato"],
      ["alergia","alergia nueva al maní"],["exclusion","exclusión nueva"],["presupuesto","presupuesto ajustado a $20.000"],["semana","semana cambiada (importada o sincronizada)"]]){
      await paso(cs, `AUD10.E11a-${k} (R21-AUD-11, P0) dos pestañas: diálogo «Menú de menor costo» abierto en A, la pestaña B guarda «${txt}», clic real en A → la semana NO cambia (en memoria y tras recargar), sin recetas ni precios del menú, y A dice «No cambié tu semana»`,
        async ()=>{ const r = await variante(k); return {ok: sinCambio(r), det: r}; }); }
    await paso(cs, "AUD10.E11b (R21-AUD-11) control positivo: sin cambios en la pestaña B, el mismo clic real SÍ pasa el menú a la semana (los 7 días con las recetas «Menú barato») y se mantiene tras recargar",
      async ()=>{ const r = await variante("ninguno"); const p = JSON.parse(r.recargada.plan); const dias = new Set(Object.keys(p).filter(x=>p[x] && p[x].rec).map(x=>x.split("|")[0]));
        return {ok: r.okModal && r.despues.plan!==r.planB && r.recargada.menuRec > 0 && dias.size===7, det: {dias: dias.size, menuRec: r.recargada.menuRec, msg: r.despues.msg}}; });
    await paso(cs, "AUD10.E11c (R21-AUD-11) cambio de cuenta en otra pestaña con el diálogo abierto: A queda bloqueada, no escribe y la semana guardada de su cuenta no cambia",
      async ()=>{ await corre(pag, `()=>{ __a11(); }`); const okModal = await corre(pag, `async ()=>await __abreMenu11()`); const antes = await corre(pag, `()=>({plan: JSON.stringify(S.plan), dueno: DUENO, clave: ALM_PRE + DUENO + "/plan"})`);
        await pag.evaluate(()=>{ const k = ALM_PRE + "dueno"; const v = "qa11-otra-cuenta"; localStorage.setItem(k, v); dispatchEvent(new StorageEvent("storage", {key: k, newValue: v})); });
        await pag.waitForTimeout(200); if(await pag.locator("#mb-semana").count()){ await pag.click("#mb-semana", {timeout: 2000}).catch(()=>{}); await pag.waitForTimeout(150); if(await pag.locator("#cf-si").count()) await pag.click("#cf-si").catch(()=>{}); }
        const despues = await pag.evaluate(c=>({plan: JSON.stringify(S.plan), guardado: localStorage.getItem(c), solo: typeof SOLO_LECTURA!=="undefined" ? !!SOLO_LECTURA : null}), antes.clave);
        await pag.evaluate(d=>{ localStorage.setItem(ALM_PRE + "dueno", d); }, antes.dueno);
        let guardadoOk = false; try{ guardadoOk = JSON.stringify(JSON.parse(despues.guardado))===antes.plan; }catch(e){}
        return {ok: okModal && despues.plan===antes.plan && guardadoOk, det: {okModal, solo: despues.solo, guardadoOk}}; });
    await h.recarga(pag); await prep(pag);
    await paso(cs, "AUD10.E11d (R21-AUD-11, P1) «Diario y semanal» de un titular protegido (15 años): dice «sin meta automática» y nunca «de 0»; control: un adulto ve sus metas",
      async ()=>{ const r = await corre(pag, `()=>{ __a11(); S.perfil.edad = 15; guardar("perfil"); const p = __comparte11();
          S.perfil.edad = 30; guardar("perfil"); const a = __comparte11(); return {m: p.modal.slice(0, 1500), t: p.texto.slice(0, 1200), a: a.modal.slice(0, 1500)}; }`);
        return {ok: /sin meta automática/.test(r.m) && !/ de 0\b/.test(r.m) && /sin meta automática/.test(r.t) && !/meta 0\b/.test(r.t) && / de \d{2,}/.test(r.a), det: r}; });
    await paso(cs, "AUD10.E11e (R21-AUD-11, P1) el ajuste del titular es solo suyo: factor 0,75 → un adulto 0,75 (control); dos adultos 1,75; hogar mixto (niña 6 años + otro adulto) 2,35; factor 1,5 → 3,1; titular de 15 años con otro adulto → 2 (sin ajuste)",
      async ()=>{ const r = await corre(pag, `()=>{ __a11(); const o = {}; const m = (nombre, edad, extra) => Object.assign({id:"qa11-" + nombre, nombre: "QA11 " + nombre, edad}, extra || {});
          S.prefs.miembros = [m("tit", 30, {titular:true})]; sincronizaHogar(); o.uno = porcionesConAjuste(0.75);
          S.prefs.miembros = [m("tit", 30, {titular:true}), m("otra", 35)]; sincronizaHogar(); o.dos = porcionesConAjuste(0.75);
          S.prefs.miembros = [m("tit", 30, {titular:true}), m("nina", 6), m("otra", 35)]; sincronizaHogar(); o.mixto = porcionesConAjuste(0.75); o.mixto15 = porcionesConAjuste(1.5); o.protegidas = porcionesProtegidas();
          S.perfil.edad = 15; S.prefs.miembros = [m("tit", 15, {titular:true}), m("otra", 35)]; sincronizaHogar(); guardar("perfil","prefs"); o.titProt = porcionesConAjuste(0.75); o.seguro = !!metas().seguro;
          return o; }`);
        return {ok: r.uno===0.75 && r.dos===1.75 && r.mixto===2.35 && r.mixto15===3.1 && r.protegidas===0.6 && r.seguro && r.titProt===2, det: r}; });
    await paso(cs, "AUD10.E11f (R21-AUD-11) privacidad: con una integrante embarazada («Carla QA11»), el texto compartido del Diario y la lista de compras no la nombran ni dicen embarazo, lactancia ni una condición",
      async ()=>{ const r = await corre(pag, `()=>{ __a11(); S.prefs.miembros = [{id:"qa11-t", nombre:"Titular QA11", edad:30, titular:true}, {id:"qa11-c", nombre:"Carla QA11", edad:28, etapa:"embarazo"}]; sincronizaHogar(); guardar("prefs");
          const t = __comparte11().texto + "\\n" + (typeof textoLista==="function" ? textoLista() : ""); return {t: t.slice(0, 2000), carla: /Carla/i.test(t), cond: /embaraz|lactan|condici[oó]n de salud|diagn/i.test(t)}; }`);
        return {ok: !r.carla && !r.cond, det: r}; });
    }catch(e){ cs.push({nombre:"error del grupo AUD10E", ok:false, clase:"FAIL", detalle:String(e && e.message || e).slice(0, 500)}); }
    const errores = E.errores.slice(); await cierra(E);
    cs.push({nombre:"AUD10E sin errores de página", ok: !errores.length, clase: errores.length ? "FAIL" : "PASS", detalle: errores.slice(0, 3)});
    return {checks: cs};
  }};
};
