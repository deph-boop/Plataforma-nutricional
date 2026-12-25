// R7-21: accesibilidad sobre una SEMANA LLENA de recetas (7 días × 3 comidas). Mide en un Chromium sin interfaz:
// 320 px CSS; el diseño que produce el zoom 200 % de una ventana de 1280 px (640 px CSS, densidad 2); texto al 200 %;
// teclado (Tab, Mayús+Tab, Enter, Espacio, Esc) en una operación COMPLETA; diálogos y devolución del foco; foco visible y
// no tapado por la barra fija; nombres accesibles leídos del árbol de accesibilidad (ariaSnapshot de Playwright).
// BLOCKED: lectores de pantalla reales, Safari/WebKit, teléfonos físicos y el zoom real del navegador (Ctrl +).
export default h => {
  const {abre, chk, espera} = h;
  const PREP = () => { __adulto(); const F = ["Desayuno","Almuerzo","Once"]; S.prefs.franjas = F;
    __alim({id:"qa-a1", nombre:"Avena QA a11y", cat:"Cereales", kcal:380, prot:13}); __alim({id:"qa-a2", nombre:"Lentejas QA a11y", cat:"Legumbres", kcal:350, prot:24}); __alim({id:"qa-a3", nombre:"Pan QA a11y", cat:"Cereales", kcal:260, prot:9});
    __precio("qa-a1", 2000, 1); __precio("qa-a2", 2500, 1); __precio("qa-a3", 1800, 1);
    __receta("qa-r1", "Avena con fruta QA de nombre largo para probar el ajuste de línea", [{alim:"qa-a1", g:80}], "Desayuno"); __receta("qa-r2", "Guiso de lentejas QA", [{alim:"qa-a2", g:120}], "Almuerzo"); __receta("qa-r3", "Pan con palta QA", [{alim:"qa-a3", g:70}], "Once");
    S.plan = {}; for(let d=0; d<7; d++){ S.plan[d+"|Desayuno"] = {rec:"qa-r1", porciones:1}; S.plan[d+"|Almuerzo"] = {rec:"qa-r2", porciones:1}; S.plan[d+"|Once"] = {rec:"qa-r3", porciones:1}; }
    S.prefs.presupuesto = 40000; S.prefs.sinLimite = false; guardar("plan","prefs","alimentos","recetas","precios"); };
  const VISTAS = ["hoy","semana","recetas","compras","despensa","perfil","presupuesto"];
  // desborde horizontal por pantalla (documento y elementos visibles que salen del ancho, salvo contenedores con scroll propio)
  const DESBORDE = vistas => { const out = {};
    for(const v of vistas){ SUBVISTA = null; ir(v); render(); const W = document.documentElement.clientWidth;
      const fuera = [...document.querySelectorAll("#vista *")].filter(e=>{ const r = e.getBoundingClientRect(); if(!r.width || getComputedStyle(e).visibility==="hidden") return false;
        for(let p = e.parentElement; p; p = p.parentElement){ const o = getComputedStyle(p).overflowX; if(o==="auto" || o==="scroll" || o==="hidden") return false; } return r.right > W + 1 || r.left < -1; });
      out[v] = {doc: document.documentElement.scrollWidth, ancho: W, fuera: fuera.length, muestra: fuera.slice(0,3).map(e=>e.tagName + (e.id ? "#"+e.id : "") + "." + String(e.className).slice(0,20))}; }
    return out; };
  return {
  async "A11Y-R8"(nav, base){
    const cs = [], act = {};
    const casos = [["320 px CSS", {width:320, height:640}, 1, null], ["diseño del zoom 200 % de una ventana de 1280 px (640 px CSS, densidad 2)", {width:640, height:400}, 2, null],
      ["texto ampliado al 200 % (390 px)", {width:390, height:844}, 1, "html{font-size:200% !important}"]];
    for(const [n, vp, dsf, css] of casos){
      const {ctx, pag} = await abre(nav, base, {vp, dsf}); await pag.evaluate(PREP); if(css) await pag.addStyleTag({content: css});
      const r = await pag.evaluate(f=>(0,eval)("("+f+")")(["hoy","semana","recetas","compras","despensa","perfil","presupuesto"]), String(DESBORDE));
      act[n] = r; const malos = Object.entries(r).filter(([, x])=>x.doc > x.ancho + 1 || x.fuera > 0).map(([k])=>k);
      cs.push(chk(`R7-21 · ${n}: ninguna de las ${VISTAS.length} pantallas (semana llena) se sale del ancho`, malos.length===0, {malos, r}));
      await ctx.close();
    }
    // nombres accesibles desde el árbol de accesibilidad
    { const {ctx, pag} = await abre(nav, base); await pag.evaluate(PREP); const sin = {};
      for(const v of VISTAS){ await pag.evaluate(v=>{ SUBVISTA = null; ir(v); render(); }, v); await espera(150);
        const arbol = await pag.locator("body").ariaSnapshot();
        const l = arbol.split("\n").filter(x=>/^\s*- (button|link|textbox|combobox|checkbox|radio|slider|spinbutton|switch|tab)\s*(\[[^\]]*\])?\s*:?\s*$/.test(x));
        if(l.length) sin[v] = l.slice(0, 5); }
      act.nombres = sin; cs.push(chk("R7-21 · árbol de accesibilidad: todos los controles de las 7 pantallas tienen nombre accesible", Object.keys(sin).length===0, sin));
      await ctx.close(); }
    // operación COMPLETA solo con teclado: anotar un gasto desde Presupuesto
    { const {ctx, pag} = await abre(nav, base); await pag.evaluate(PREP); await pag.evaluate(()=>{ SUBVISTA = null; ir("presupuesto"); render(); document.activeElement && document.activeElement.blur(); });
      const foco = () => pag.evaluate(()=>{ const e = document.activeElement; if(!e || e===document.body) return null; const r = e.getBoundingClientRect(), cx = r.left + r.width/2, cy = r.top + r.height/2;
        const top = document.elementFromPoint(Math.min(Math.max(cx, 0), innerWidth-1), Math.min(Math.max(cy, 0), innerHeight-1)); const st = getComputedStyle(e);
        return {id: e.id || null, tag: e.tagName, texto: (e.textContent||e.value||"").trim().slice(0, 30), visible: r.width>0 && r.height>0 && r.bottom>0 && r.top<innerHeight,
          tapado: !!top && top!==e && !e.contains(top) && !top.contains(e), marca: st.outlineStyle!=="none" && parseFloat(st.outlineWidth)>0 || st.boxShadow!=="none", enModal: !!e.closest("#modal")}; });
      const recorrido = []; let llego = false;
      for(let i=0; i<200 && !llego; i++){ await pag.keyboard.press("Tab"); const f = await foco(); recorrido.push(f); if(f && f.id==="gasto-nuevo") llego = true; }
      const malos = recorrido.filter(f=>f && (!f.visible || f.tapado || !f.marca));
      act.recorrido = {pasos: recorrido.length, llego, malos: malos.slice(0, 5)};
      cs.push(chk("R7-21 · Tab recorre Presupuesto hasta «+ Anotar gasto»; cada control enfocado es visible, tiene marca de foco y NO queda tapado por la barra fija", llego && malos.length===0, act.recorrido));
      await pag.keyboard.press("Enter"); await espera(300); const f1 = await foco();
      // Tab y Mayús+Tab quedan dentro del diálogo
      const dentro = []; for(let i=0; i<12; i++){ await pag.keyboard.press(i%3===2 ? "Shift+Tab" : "Tab"); dentro.push(await foco()); }
      await pag.keyboard.press("Escape"); await espera(250); const f2 = await foco(); const abierto = await pag.evaluate(()=>!!document.querySelector("#modal"));
      act.dialogo = {alAbrir: f1, dentro: dentro.every(f=>f && f.enModal), alCerrar: f2, abierto};
      cs.push(chk("R7-21 · Enter abre el diálogo con el foco dentro; Tab/Mayús+Tab no salen de él; Esc lo cierra y el foco VUELVE a «+ Anotar gasto»", f1 && f1.enModal && act.dialogo.dentro && !abierto && f2 && f2.id==="gasto-nuevo", act.dialogo));
      // completar la operación: Enter para abrir, escribir monto y tienda, Tab hasta «Guardar» y Espacio
      await pag.keyboard.press("Enter"); await espera(300);
      for(let i=0; i<10; i++){ const f = await foco(); if(f && f.id==="ga-monto") break; await pag.keyboard.press("Tab"); }
      await pag.keyboard.type("4321"); await pag.keyboard.press("Tab"); await pag.keyboard.type("Feria QA teclado");
      for(let i=0; i<10; i++){ const f = await foco(); if(f && f.id==="ga-ok") break; await pag.keyboard.press("Tab"); }
      await pag.keyboard.press("Space"); await espera(500);
      const r = await pag.evaluate(()=>({gasto: (S.prefs.gastos||[]).some(g=>g.monto===4321 && /teclado/.test(g.tienda||"")), modal: !!document.querySelector("#modal")}));
      const f3 = await foco(); act.operacion = {...r, focoFinal: f3};
      cs.push(chk("R7-21 · operación completa SIN ratón: el gasto de $4.321 queda anotado con Espacio en «Guardar», el diálogo se cierra y el foco vuelve a «+ Anotar gasto»", r.gasto && !r.modal && f3 && f3.id==="gasto-nuevo", act.operacion));
      await ctx.close(); }
    // Hoy a 195 px CSS (mejora de uso, no requisito normativo)
    { const {ctx, pag} = await abre(nav, base, {vp:{width:195, height:600}}); await pag.evaluate(PREP); const r = await pag.evaluate(f=>(0,eval)("("+f+")")(["hoy"]), String(DESBORDE)); act.hoy195 = r;
      cs.push(chk("R7-21 · (mejora de uso) Hoy a 195 px CSS no se sale del ancho", r.hoy.doc <= r.hoy.ancho + 1 && r.hoy.fuera===0, r)); await ctx.close(); }
    cs.push(chk("lectores de pantalla reales (VoiceOver / TalkBack / NVDA), Safari/WebKit, teléfonos físicos y zoom real del navegador (Ctrl +)", null, "BLOCKED: no disponibles en este entorno (Chromium sin interfaz)"));
    return {checks: cs, actual: act};
  }};
};
