// AUDITORÍA 9 · BLOQUE E (R20-AUD-21): memorias que deciden seguridad o dinero. Lo esperado se escribe a mano a partir de la
// regla del propietario (no se calcula con la misma función de la app) y los datos cambian por su RUTA REAL (formulario, botón,
// sincronización). NINGUNA prueba de este grupo vacía una memoria a mano: si la memoria no se entera del cambio, la prueba falla.
//   · AUD9-N4: «Explorar recetas» dice si una receta del recetario es apta con las restricciones de TODO el hogar. Un integrante
//     alérgico al huevo agregado con el formulario «+ Agregar integrante» hace que «Huevos al plato con tomate y pimentón» (lleva
//     huevo) deje de mostrarse como apta: con el filtro «Compatibles» (que se enciende solo porque el hogar tiene restricciones) no
//     aparece; sin el filtro aparece con su aviso, y su ficha avisa «huevo». Al quitar al integrante vuelve sin aviso (control).
//   · Envase más barato (lo que usa el planificador para estimar lo que se paga en caja): Arroz QA9E a $1.000 el kg en «T1 QA9E» y
//     $500 el kg en «T2 QA9E» → $500. Al desactivar T2 con su botón → $1.000; al volver a activarla → $500 (control). Si llega de
//     otro equipo el precio de T2 corregido a $900 (mismo registro, misma cantidad de precios) → $900.
//   · Lectura de restricciones: con el alimento propio «Quinzurra» creado en el formulario, la exclusión «quinzurra» se entiende y
//     unas galletas «harina de trigo, azúcar, sal» son compatibles; al eliminar el alimento con «Eliminar alimento», la exclusión
//     ya no se entiende y las galletas NO pueden darse por compatibles.
//   · AUD9-N5: el día que muestra el diario es una memoria de «hoy». Pestaña abierta el lunes 4 a las 23:50 con el diario en «Hoy»;
//     se vuelve a ella el martes 5 a las 08:00: el diario dice «Hoy» y lo que se anota con «+ Agregar comida» queda con fecha
//     2027-01-05. Control: si la persona eligió el domingo 3 con «‹ Anterior», al cambiar el día el diario se queda en el domingo 3.
// Datos SINTÉTICOS. Reloj fijo: lunes 2027-01-04 10:00 (America/Santiago), salvo donde se indica.
export default h => {
  const {abre, paso, cierra} = h;
  const PREP = String.raw`
  window.__e9 = () => { __adulto(); S.prefs.franjas = ["Almuerzo"]; S.prefs.gastos = []; S.prefs.alergias = []; S.prefs.disgustos = []; S.prefs.estilo = "";
    S.prefs.miembros = []; sincronizaHogar(); S.prefs.bienvenida = {hecho:true}; guardar("perfil","prefs"); };
  window.__carga9e = async () => { await new Promise(r=>cargaRecetario(r)); await new Promise(r=>cargaCatalogo(r)); return !!(RECETARIO && RECETARIO.recetas); };
  // la tarjeta de una receta del recetario en «Explorar» (búsqueda por su nombre exacto)
  window.__exp9e = nombre => { FICHA_REC = null; RECETA_ABIERTA = null; TAB = "recetas"; REC_VISTA = "explorar"; EXP_BUSCA = nombre; render();
    const r = RECETARIO.recetas.find(x=>x.nombre===nombre), c = r ? document.querySelector('#exp-grid [data-exp="' + r.id + '"]') : null, f = document.querySelector("#exp-compat");
    return {id: r ? r.id : null, enGrilla: !!c, aviso: c ? ((c.querySelector("[data-compat]")||{}).textContent || null) : null, filtro: f ? f.classList.contains("on") : null}; };
  window.__filtro9e = () => { const b = document.querySelector("#exp-compat"); if(!b) return false; b.click(); return true; };
  window.__ficha9e = id => { abreFichaRecetario(id); const a = document.querySelector(".aviso[data-compat]"), t = a ? a.textContent : null; FICHA_REC = null; render(); return t; };
  // «+ Agregar integrante» (formulario real)
  window.__miembro9e = al => { TAB = "perfil"; SUBVISTA = null; RECETA_ABIERTA = null; FICHA_REC = null; render(); const b = document.querySelector("#miembro-nuevo"); if(!b) return {ok:false, motivo:"sin botón"};
    b.click(); const campo = (id, v) => { const e = document.querySelector(id); if(e){ e.value = v; e.dispatchEvent(new Event("input", {bubbles:true})); } return !!e; };
    const ok = campo("#mi-nombre", "Integrante QA9E") && campo("#mi-edad", "35") && campo("#mi-alergias", al); const g = document.querySelector("#mi-guarda"); if(!ok || !g) return {ok:false, motivo:"sin formulario"};
    g.click(); return {ok: miembrosHogar().some(m=>m.nombre==="Integrante QA9E")}; };
  // «Quitar» al integrante y confirmar (botones reales)
  window.__quitaMiembro9e = () => { TAB = "perfil"; render(); const m = miembrosHogar().find(x=>x.nombre==="Integrante QA9E"); const b = m && document.querySelector('[data-miembro-quita="' + m.id + '"]');
    if(!b) return {ok:false}; b.click(); const si = document.querySelector("#cf-si"); if(!si) return {ok:false, motivo:"sin confirmación"}; si.click(); return {ok: !miembrosHogar().some(x=>x.nombre==="Integrante QA9E")}; };
  window.__arroz9e = () => { S.alimentos = S.alimentos.filter(x=>x.id!=="qa9e-ar").concat({id:"qa9e-ar", nombre:"Arroz QA9E", cat:"Cereales", kcal:360, prot:7, carb:78, gras:1});
    S.precios = (S.precios||[]).filter(p=>!/^qa9e-/.test(p.id)).concat({id:"qa9e-p1", alim:"qa9e-ar", tienda:"T1 QA9E", precio:1000, cant:1, unidad:"kg", fecha:hoyISO()},
      {id:"qa9e-p2", alim:"qa9e-ar", tienda:"T2 QA9E", precio:500, cant:1, unidad:"kg", fecha:hoyISO()});
    S.tiendas = (S.tiendas||[]).filter(t=>!/QA9E/.test(t.nombre)).concat({nombre:"T1 QA9E", grupo:"Otro", ok:true}, {nombre:"T2 QA9E", grupo:"Otro", ok:true}); guardar("alimentos","precios","tiendas"); };
  // el botón real de la tienda (Perfil → tiendas)
  window.__tienda9e = nombre => { TAB = "perfil"; SUBVISTA = null; render(); const b = document.querySelector('[data-tienda="' + nombre + '"]'); if(!b) return null; b.click(); const t = S.tiendas.find(x=>x.nombre===nombre); return t ? t.ok : null; };
  // alimento propio con el formulario «Nuevo alimento» y su botón «Eliminar alimento»
  window.__nuevoAlim9e = nombre => { modalAlimento(null); const e = document.querySelector("#al-nombre"), g = document.querySelector("#al-guardar"); if(!e || !g) return null; e.value = nombre; g.click();
    const a = S.alimentos.find(x=>x.nombre===nombre); return a ? a.id : null; };
  window.__borraAlim9e = id => { modalAlimento(id); const b = document.querySelector("#al-borrar"); if(!b) return false; b.click(); return !S.alimentos.some(x=>x.id===id); };
  // el campo real «No me gusta (nunca)» de Perfil
  window.__nomegusta9e = v => { TAB = "perfil"; SUBVISTA = null; render(); const e = document.querySelector('[data-prefs-texto="disgustos"]'); if(!e) return false; e.value = v; e.dispatchEvent(new Event("change", {bubbles:true})); return true; };
  // el diario: «Hoy» o la fecha que muestra, y lo anotado con el formulario real «+ Agregar comida»
  window.__diario9e = () => { TAB = "hoy"; SUBVISTA = null; RECETA_ABIERTA = null; render(); const b = document.querySelector("#dia-ant"), e = b && b.parentElement ? b.parentElement.querySelector("strong") : null;
    return {FECHA, titulo: e ? e.textContent.trim() : null, hoy: !!e && e.textContent.trim()==="Hoy"}; };
  window.__anota9e = () => { TAB = "hoy"; render(); const b = document.querySelector("#add-comida"); if(!b) return {ok:false, motivo:"sin botón"}; b.click();
    const sel = document.querySelector("#mc-alim"); if(!sel) return {ok:false, motivo:"sin selector"}; sel.value = "qa9e-ar"; sel.dispatchEvent(new Event("change", {bubbles:true}));
    const c = document.querySelector("#mc-cant"); if(c) c.value = "100"; const g = document.querySelector("#mc-guardar"); if(!g) return {ok:false}; g.click();
    const r = (S.registro||[]).filter(x=>/Arroz QA9E/.test(x.nombre||"")); return {ok: r.length===1, fechas: r.map(x=>x.fecha)}; };
  window.__vuelve9e = () => { document.dispatchEvent(new Event("visibilitychange")); return FECHA; };
  window.__galletas9e = () => productoSeguro({nombre:"Galletas QA9E", cat:"Snacks"}, {nombre:"Galletas QA9E", ingredientes:"harina de trigo, azúcar, sal"});
  `;
  const prep = p => p.evaluate(P=>(0,eval)(P), PREP);
  const HUEVOS = "Huevos al plato con tomate y pimentón";
  return {
  async "AUD9E-R20"(nav, base){
    const cs = [], act = {};
    // ── AUD9-N4 · Explorar con las restricciones de todo el hogar ──
    await paso(cs, "AUD9E.21a (AUD9-N4) «Explorar» ya se miró sin restricciones; se agrega con el formulario un integrante alérgico al huevo: «Huevos al plato con tomate y pimentón» no aparece con el filtro «Compatibles» (encendido solo), sin el filtro aparece CON aviso y su ficha dice «huevo»",
      async ()=>{ const E = await abre(nav, base); try{ await prep(E.pag);
          const r = await E.pag.evaluate(async H=>{ __e9(); const cargado = await __carga9e(); const antes = __exp9e(H);
            const m = __miembro9e("huevo"); const despues = __exp9e(H); const f = __filtro9e(); const sinFiltro = __exp9e(H); const ficha = sinFiltro.id ? __ficha9e(sinFiltro.id) : null;
            return {cargado, antes, m, despues, f, sinFiltro, ficha}; }, HUEVOS);
          act.a21 = r; const sT = t => String(t||"").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
          return {ok: r.cargado && r.antes.enGrilla && r.antes.aviso===null && r.m.ok && r.despues.filtro===true && !r.despues.enGrilla && r.f
                  && r.sinFiltro.filtro===false && r.sinFiltro.enGrilla && r.sinFiltro.aviso!==null && /huevo/.test(sT(r.ficha)), det: r}; }
        finally{ await cierra(E); } });
    await paso(cs, "AUD9E.21b (AUD9-N4, control) se quita al integrante con «Quitar»: la receta vuelve a la grilla SIN aviso y el filtro ya no se enciende solo",
      async ()=>{ const E = await abre(nav, base); try{ await prep(E.pag);
          const r = await E.pag.evaluate(async H=>{ __e9(); await __carga9e(); __miembro9e("huevo"); const con = __exp9e(H); const q = __quitaMiembro9e(); const sin = __exp9e(H); return {con, q, sin}; }, HUEVOS);
          act.b21 = r;
          return {ok: !r.con.enGrilla && r.q.ok && r.sin.enGrilla && r.sin.aviso===null && r.sin.filtro===false, det: r}; }
        finally{ await cierra(E); } });
    // ── envase más barato por tienda ──
    await paso(cs, "AUD9E.21c (R20-AUD-21) envase más barato: $1.000/kg en T1 y $500/kg en T2 → $500; T2 desactivada con su botón → $1.000; activada otra vez → $500",
      async ()=>{ const E = await abre(nav, base); try{ await prep(E.pag);
          const r = await E.pag.evaluate(()=>{ __e9(); __arroz9e(); const e1 = envaseMinDe("qa9e-ar"); const ok1 = __tienda9e("T2 QA9E"); const e2 = envaseMinDe("qa9e-ar");
            const ok2 = __tienda9e("T2 QA9E"); const e3 = envaseMinDe("qa9e-ar"); return {e1, ok1, e2, ok2, e3}; });
          act.c21 = r;
          return {ok: r.e1===500 && r.ok1===false && r.e2===1000 && r.ok2===true && r.e3===500, det: r}; }
        finally{ await cierra(E); } });
    await paso(cs, "AUD9E.21d (R20-AUD-21) otro equipo corrige el precio de T2 a $900 en el MISMO registro (la lista tiene la misma cantidad de precios y el mismo último id); llega por la sincronización → $900",
      async ()=>{ const D = await h.dosEquipos(nav, base); try{ await prep(D.A.pag); await prep(D.B.pag);
          await D.A.pag.evaluate(()=>{ __e9(); __arroz9e(); }); await h.ronda([D.A.pag, D.B.pag], 2);
          const e1 = await D.A.pag.evaluate(()=>envaseMinDe("qa9e-ar"));
          const b = await D.B.pag.evaluate(()=>{ const p = S.precios.find(x=>x.id==="qa9e-p2"); if(!p) return null; p.precio = 900; guardar("precios"); return {n: S.precios.length, ultimo: S.precios[S.precios.length-1].id}; });
          await h.ronda([D.B.pag, D.A.pag, D.B.pag, D.A.pag], 1);
          const a = await D.A.pag.evaluate(()=>({n: S.precios.length, ultimo: S.precios[S.precios.length-1].id, p2: (S.precios.find(x=>x.id==="qa9e-p2")||{}).precio, e2: envaseMinDe("qa9e-ar")}));
          const r = {e1, b, a}; act.d21 = r;
          return {ok: e1===500 && b && a.p2===900 && a.n===b.n && a.ultimo===b.ultimo && a.e2===900, det: r}; }
        finally{ await cierra(D.A, D.B); } });
    // ── lectura de restricciones y vocabulario ──
    await paso(cs, "AUD9E.21e (R20-AUD-21) «quinzurra» en «No me gusta» con el alimento propio «Quinzurra» creado en el formulario → las galletas sin quinzurra son compatibles; al eliminar el alimento con su botón la exclusión ya no se entiende → NO compatibles",
      async ()=>{ const E = await abre(nav, base); try{ await prep(E.pag);
          const r = await E.pag.evaluate(()=>{ __e9(); const id = __nuevoAlim9e("Quinzurra"); const campo = __nomegusta9e("quinzurra"); const s1 = __galletas9e();
            const borrado = id ? __borraAlim9e(id) : false; const s2 = __galletas9e(); return {id, campo, s1, borrado, s2}; });
          act.e21 = r;
          return {ok: !!r.id && r.campo && r.s1===true && r.borrado && r.s2===false, det: r}; }
        finally{ await cierra(E); } });
    // ── la fecha del diario cuando cambia el día con la pestaña abierta ──
    const NOCHE = "2027-01-04T23:50:00-03:00", MANANA = new Date("2027-01-05T08:00:00-03:00");
    await paso(cs, "AUD9E.21f (AUD9-N5) pestaña abierta el lunes 4 a las 23:50 con el diario en «Hoy»; se vuelve a ella el martes 5 a las 08:00: el diario dice «Hoy» y lo anotado con «+ Agregar comida» queda con fecha 2027-01-05",
      async ()=>{ const E = await abre(nav, base, {reloj: NOCHE}); try{ await prep(E.pag);
          const d0 = await E.pag.evaluate(()=>{ __e9(); __arroz9e(); S.registro = (S.registro||[]).filter(x=>!/QA9E/.test(x.nombre||"")); guardar("registro"); return __diario9e(); });
          await E.pag.clock.setSystemTime(MANANA);
          const r = await E.pag.evaluate(()=>{ const f = __vuelve9e(); const d1 = __diario9e(); const a = __anota9e(); return {hoy: hoyISO(), f, d1, a}; }); r.d0 = d0; act.f21 = r;
          return {ok: d0.FECHA==="2027-01-04" && d0.hoy && r.hoy==="2027-01-05" && r.f==="2027-01-05" && r.d1.hoy && r.a.ok && r.a.fechas[0]==="2027-01-05", det: r}; }
        finally{ await cierra(E); } });
    await paso(cs, "AUD9E.21g (AUD9-N5, control) la persona eligió el domingo 3 con «‹ Anterior»; al cambiar el día el diario se queda en el domingo 3 (su elección) y lo anotado queda con fecha 2027-01-03",
      async ()=>{ const E = await abre(nav, base, {reloj: NOCHE}); try{ await prep(E.pag);
          const d0 = await E.pag.evaluate(()=>{ __e9(); __arroz9e(); S.registro = (S.registro||[]).filter(x=>!/QA9E/.test(x.nombre||"")); guardar("registro"); __diario9e();
            const b = document.querySelector("#dia-ant"); if(b) b.click(); return {boton: !!b, FECHA}; });
          await E.pag.clock.setSystemTime(MANANA);
          const r = await E.pag.evaluate(()=>{ const f = __vuelve9e(); const d1 = __diario9e(); const a = __anota9e(); return {f, d1, a}; }); r.d0 = d0; act.g21 = r;
          return {ok: d0.boton && d0.FECHA==="2027-01-03" && r.f==="2027-01-03" && r.d1.FECHA==="2027-01-03" && !r.d1.hoy && r.a.ok && r.a.fechas[0]==="2027-01-03", det: r}; }
        finally{ await cierra(E); } });
    return {checks: cs, actual: act};
  }};
};
