// AUDITORÍA 11 (R22) · R21-AUD-16 quedó PARCIAL para el auditor: las pruebas AUD10G.16a–g tocaban el botón con element.click() desde
// la página y no probaban el clic REAL del navegador, el TECLADO, un nuevo dibujo de la pantalla con la ventana abierta ni RECARGAR.
// Lo esperado está escrito a mano antes de ejecutar, desde la regla del propietario (la misma de R21-AUD-16): una ventana abierta en
// «hoy» antes de la medianoche no guarda en silencio con el día anterior; pregunta o muestra el día antes de guardar; se guarda UNA vez.
// Recargar con la ventana abierta no guarda nada a medias; la ventana nueva, abierta ya el martes, guarda el martes sin preguntar.
// Datos SINTÉTICOS (Arroz QA22E). Reloj del navegador (Playwright clock): lunes 4 de enero de 2027 23:58 → martes 5 00:05 (Chile, UTC-3).
export default h => {
  const {abre, paso, cierra, espera} = h;
  const PREP = String.raw`
  window.__p22e = () => { __adulto(); S.prefs.franjas = ["Almuerzo"]; S.prefs.alergias = []; S.prefs.miembros = []; if(typeof sincronizaHogar==="function") sincronizaHogar();
    S.prefs.presupuesto = 80000; S.prefs.sinLimite = false; S.prefs.gastos = []; S.prefs.bienvenida = {hecho:true}; S.compras = {marcados:[], quitados:[], compromisos:[]}; S.registro = [];
    __alim({id:"qa22e-ar", nombre:"Arroz QA22E", cat:"Cereales", kcal:360, prot:7, carb:78, gras:1}); __precio("qa22e-ar", 500, 0.1);
    S.despensa = []; S.plan = {}; guardar("perfil","prefs","alimentos","precios","despensa","compras","plan","registro"); TAB = "hoy"; SUBVISTA = null; RECETA_ABIERTA = null; render(); return hoyISO(); };
  window.__reg22e = () => (S.registro||[]).filter(r=>/Arroz QA22E/.test(r.nombre||"")).map(r=>r.fecha);
  window.__modal22e = () => { const m = document.querySelector("#modal"); return m ? m.innerText.replace(/\s+/g, " ").trim().slice(0, 400) : null; };
  window.__pregunta22e = () => [...document.querySelectorAll("#modal [data-elige-dia]")].map(b=>b.dataset.eligeDia);
  `;
  const prep = p => p.evaluate(P=>(0,eval)(P), PREP);
  const ev = (p, f, a) => p.evaluate(f, a);
  const ABRE = "2027-01-05T02:58:00Z", GUARDA = "2027-01-05T03:05:00Z";
  // abre «Agregar lo que comí» y lo llena con el ratón y el teclado REALES del navegador (no element.click() desde la página)
  const llena = async pag => { await pag.click("#add-comida"); await pag.waitForSelector("#mc-alim", {timeout: 5000});
    await pag.selectOption("#mc-alim", "qa22e-ar"); await pag.fill("#mc-cant", "100"); return ev(pag, ()=>({FECHA, hoy: hoyISO(), modal: !!document.querySelector("#mc-guardar")})); };
  const corre = async (nav, base, fn) => { const E = await abre(nav, base, {reloj: ABRE});
    try{ await prep(E.pag); const d0 = await ev(E.pag, ()=>__p22e()); const r = await fn(E); r.d0 = d0; r.errores = E.errores.slice(0, 3); return r; }
    finally{ await cierra(E); } };
  const sinSilencio = r => !r.r1.includes("2027-01-04");
  return {
  async "AUD11E-R22"(nav, base){
    const cs = [], act = {};
    await paso(cs, "AUD11.E16a (R21-AUD-16, clic REAL) «Agregar lo que comí» se abre y se llena con el ratón real el lunes 4 a las 23:58 en «hoy»; a las 00:05 del martes 5 se hace clic real en «Guardar». Esperado: nada queda en silencio en el lunes 4; la app pregunta qué día; con clic real en «hoy» queda UN registro del martes 5, también tras recargar",
      async ()=>{ const r = await corre(nav, base, async E=>{ const a = await llena(E.pag); await E.pag.clock.setSystemTime(new Date(GUARDA));
          await E.pag.click("#mc-guardar"); await espera(200); const r1 = await ev(E.pag, ()=>__reg22e()), p1 = await ev(E.pag, ()=>__pregunta22e()), m1 = await ev(E.pag, ()=>__modal22e());
          let eligio = false; if(p1.includes("hoy")){ await E.pag.click('#modal [data-elige-dia="hoy"]'); eligio = true; } await espera(200);
          const r2 = await ev(E.pag, ()=>__reg22e()); await h.recarga(E.pag); await prep(E.pag); const r3 = await ev(E.pag, ()=>__reg22e()); return {a, r1, p1, m1, eligio, r2, r3}; });
        act.E16a = r; return {ok: r.a.modal && sinSilencio(r) && r.r1.length===0 && r.p1.includes("hoy") && r.eligio && r.r2.length===1 && r.r2[0]==="2027-01-05" && r.r3.length===1 && r.r3[0]==="2027-01-05", det: r}; });
    await paso(cs, "AUD11.E16b (R21-AUD-16, TECLADO) lo mismo, pero «Guardar» se activa con el teclado (foco en el botón y Enter) y la respuesta («el día en que lo abrí») también con el teclado (foco y Espacio). Esperado: pregunta antes de guardar y queda UN registro del lunes 4 (lo eligió la persona), sin duplicar",
      async ()=>{ const r = await corre(nav, base, async E=>{ const a = await llena(E.pag); await E.pag.clock.setSystemTime(new Date(GUARDA));
          await E.pag.focus("#mc-guardar"); await E.pag.keyboard.press("Enter"); await espera(200); const r1 = await ev(E.pag, ()=>__reg22e()), p1 = await ev(E.pag, ()=>__pregunta22e());
          let eligio = false; if(p1.includes("antes")){ await E.pag.focus('#modal [data-elige-dia="antes"]'); await E.pag.keyboard.press(" "); eligio = true; } await espera(200);
          const r2 = await ev(E.pag, ()=>__reg22e()); await h.recarga(E.pag); await prep(E.pag); const r3 = await ev(E.pag, ()=>__reg22e()); return {a, r1, p1, eligio, r2, r3}; });
        act.E16b = r; return {ok: r.a.modal && r.r1.length===0 && r.p1.includes("antes") && r.eligio && r.r2.length===1 && r.r2[0]==="2027-01-04" && r.r3.length===1 && r.r3[0]==="2027-01-04", det: r}; });
    await paso(cs, "AUD11.E16c (R21-AUD-16, la pantalla se vuelve a dibujar con la ventana abierta) se abre y se llena el lunes 4 a las 23:58; a las 00:05 la pestaña «despierta» (visibilitychange) y la pantalla se vuelve a dibujar; después clic real en «Guardar». Esperado: si la ventana sigue abierta, no guarda en silencio en el lunes 4 (pregunta); si el nuevo dibujo la cerró, no se guardó nada a medias; nunca dos registros",
      async ()=>{ const r = await corre(nav, base, async E=>{ const a = await llena(E.pag); await E.pag.clock.setSystemTime(new Date(GUARDA));
          await ev(E.pag, ()=>{ document.dispatchEvent(new Event("visibilitychange")); render(); return true; }); await espera(200);
          const sigue = await ev(E.pag, ()=>!!document.querySelector("#mc-guardar")); let r1 = await ev(E.pag, ()=>__reg22e()), p1 = [], r2 = r1;
          if(sigue){ await E.pag.click("#mc-guardar"); await espera(200); r1 = await ev(E.pag, ()=>__reg22e()); p1 = await ev(E.pag, ()=>__pregunta22e());
            if(p1.includes("hoy")){ await E.pag.click('#modal [data-elige-dia="hoy"]'); await espera(200); } r2 = await ev(E.pag, ()=>__reg22e()); }
          await h.recarga(E.pag); await prep(E.pag); const r3 = await ev(E.pag, ()=>__reg22e()); return {a, sigue, r1, p1, r2, r3}; });
        act.E16c = r; return {ok: r.a.modal && sinSilencio(r) && r.r3.length <= 1 && !r.r3.includes("2027-01-04") && (r.sigue ? (r.r1.length===0 && r.p1.includes("hoy") && r.r2.length===1 && r.r2[0]==="2027-01-05") : r.r1.length===0), det: r}; });
    await paso(cs, "AUD11.E16d (R21-AUD-16, RECARGAR con la ventana abierta) se abre y se llena el lunes 4 a las 23:58; a las 00:05 se RECARGA la página sin guardar. Esperado: no hay ningún registro (nada a medias); la ventana nueva, abierta ya el martes 5 con el ratón real, guarda UN registro del martes 5 sin preguntar",
      async ()=>{ const r = await corre(nav, base, async E=>{ const a = await llena(E.pag); await E.pag.clock.setSystemTime(new Date(GUARDA));
          await h.recarga(E.pag); await prep(E.pag); const r1 = await ev(E.pag, ()=>__reg22e()); await ev(E.pag, ()=>{ TAB = "hoy"; SUBVISTA = null; render(); return true; });
          const b = await llena(E.pag); await E.pag.click("#mc-guardar"); await espera(200); const p2 = await ev(E.pag, ()=>__pregunta22e()), r2 = await ev(E.pag, ()=>__reg22e());
          await h.recarga(E.pag); await prep(E.pag); const r3 = await ev(E.pag, ()=>__reg22e()); return {a, r1, b, p2, r2, r3}; });
        act.E16d = r; return {ok: r.a.modal && r.r1.length===0 && r.b.hoy==="2027-01-05" && r.p2.length===0 && r.r2.length===1 && r.r2[0]==="2027-01-05" && r.r3.length===1, det: r}; });
    await paso(cs, "AUD11.E16e (R21-AUD-16, doble clic real) a las 00:05 se hace DOBLE clic real en «Guardar» y luego clic real en «hoy» dos veces seguidas si sigue a la vista. Esperado: UN solo registro del martes 5 (sin duplicar)",
      async ()=>{ const r = await corre(nav, base, async E=>{ const a = await llena(E.pag); await E.pag.clock.setSystemTime(new Date(GUARDA));
          await E.pag.dblclick("#mc-guardar"); await espera(200); const p1 = await ev(E.pag, ()=>__pregunta22e());
          for(let i = 0; i < 2; i++){ const hay = await ev(E.pag, ()=>!!document.querySelector('#modal [data-elige-dia="hoy"]')); if(hay) await E.pag.click('#modal [data-elige-dia="hoy"]', {timeout: 2000}).catch(()=>{}); await espera(100); }
          const r2 = await ev(E.pag, ()=>__reg22e()); await h.recarga(E.pag); await prep(E.pag); const r3 = await ev(E.pag, ()=>__reg22e()); return {a, p1, r2, r3}; });
        act.E16e = r; return {ok: r.a.modal && r.p1.includes("hoy") && r.r2.length===1 && r.r2[0]==="2027-01-05" && r.r3.length===1, det: r}; });
    return {checks: cs, actual: act};
  }};
};
