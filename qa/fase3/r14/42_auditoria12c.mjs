// AUDITORÍA 12 · BLOQUE C1 (R23-AUD-05: ventana abierta que no ve cambios de «verificado», lo apartado y otros datos). Datos SINTÉTICOS.
// Lo esperado sale de la REGLA del mandato, escrita a mano ANTES de ejecutar (no se calcula con el código probado):
//  · una ventana (menú más barato / por tienda) calculada con unos datos NO se aplica si cambió CUALQUIER dato que cambie la decisión:
//    un lote que deja de estar verificado, lo apartado de un lote, cuándo llega (desde), un lote por revisar, sus consumos, un compromiso
//    o un pago (cualquier campo), los gramos por unidad o la composición de un alimento, una receta, la tienda elegida. El rechazo dice
//    por qué (motivo «datos») y no cambia NADA: ni el plan, ni recetas, precios, alimentos, despensa, compras, preferencias, ni lo
//    guardado, ni marca nada para sincronizar.
//  · aunque el contexto no haya cambiado, si la ÚLTIMA revisión (cada comida armada pasa por las restricciones del hogar) falla, el
//    rechazo tampoco deja nada a medias (antes los alimentos, precios y recetas nuevos quedaban guardados).
//  · controles: sin cambios se aplica una vez; los mismos precios rehechos con ids nuevos no rechazan.
export default h => {
  const {abre, paso, cierra, espera} = h;
  const PREP = String.raw`
  window.__cp = x => JSON.parse(JSON.stringify(x));
  // el montaje del auditor: arroz con un lote de 100 g verificado; la semana pide 100 g HOY; límite 40.000, pagos 30.000, compromisos 8.000
  window.__ctx23 = () => { const AR = "qa23-a5"; __adulto(); S.prefs.franjas = ["Almuerzo"]; S.prefs.alergias = []; S.prefs.miembros = []; if(typeof sincronizaHogar==="function") sincronizaHogar();
    S.prefs.presupuesto = 40000; S.prefs.sinLimite = false; S.prefs.reserva = null; S.prefs.presMeses = {}; delete S.prefs.presOrigen;
    S.prefs.gastos = [{id:"qa23-g5", fecha: hoyISO(), monto: 30000, tienda:"Tienda QA23", nota:"pago QA23"}];
    S.compras = {marcados:[], quitados:[], compromisos:[{id:"qa23-c5", alim:"qa23-otro", creado: 1, g: 1000, monto: 8000}]};
    S.alimentos = S.alimentos.filter(x=>!/^qa23-/.test(x.id)).concat({id:AR, nombre:"Arroz QA23", cat:"Cereales", kcal:360, prot:7, carb:78, gras:1, gramosPorUnidad:null});
    S.precios = S.precios.filter(p=>!/^qa23-/.test(p.alim)).concat({id:"qa23-p5", alim:AR, tienda:"Jumbo", tipo:"pag", precio:2000, cant:0.1, unidad:"kg", fecha:hoyISO()});
    S.recetas = S.recetas.filter(r=>!/^qa23-/.test(r.id)).concat({id:"qa23-r5", nombre:"Arroz QA23 cinco", porciones:1, ing:[{alim:AR, g:100}], pasos:["Cocer."], franja:["Almuerzo"]});
    S.despensa = [{id:"qa23-l5", nombre:"Arroz QA23 lote", alim:AR, cantidad:100, unidad:"g", fecha:hoyISO(), compra:hoyISO(), verificado:true, lugar:"despensa", vence:"2099-01-01"}];
    guardar("perfil","prefs","alimentos","precios","recetas","compras","despensa"); COMPRA_MEMO = null; return AR; };
  // lo que habría que comprar de arroz para 100 g hoy (la misma asignación de la lista de compras)
  window.__comprar23 = () => { COMPRA_MEMO = null; return tengoEnCasaPara("qa23-a5", [{fecha: hoyISO(), g: 100, ref: "qa23"}]).comprarG; };
  window.__todo23 = () => JSON.stringify(CLAVES.map(k=>[k, S[k]]));
  window.__guardado23 = () => { const o = {}; for(let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i); if(/(?:local|dueno|sync)/.test(k) && !/sesion|reloj/.test(k)) o[k] = localStorage.getItem(k); } return JSON.stringify(Object.keys(o).sort().map(k=>[k, o[k]])); };
  window.__aplica23 = c => { const v = revalidaContexto(c); let pm; try{ const x = pasaMenuASemana({contexto: c, lineas: []}); pm = {ok: x.ok, motivo: x.motivo || null}; }catch(e){ pm = {error: e.name}; } return {v: {ok: v.ok, motivo: v.motivo || null}, pm}; };
  `;
  const corre = (pag, fn) => pag.evaluate(async ([P, f])=>{ (0,eval)(P); return await (0,eval)("(" + f + ")")(); }, [PREP, String(fn)]);
  return {
  async "AUD12C-R23"(nav, base){
    const E = await abre(nav, base); const {pag} = E; const cs = [];
    const caso = async (nombre, fn, f) => paso(cs, nombre, async ()=>{ const r = await corre(pag, fn); return {ok: !!f(r), det: r}; });
    try{
    await caso("AUD12.C5a (R23-AUD-05, montaje del auditor) lote de 100 g verificado y 100 g pedidos hoy (comprar 0). Con la ventana abierta el lote pasa a NO verificado, o se apartan 100 g: comprar pasa de 0 a 100 y la ventana NO se aplica (motivo «datos») sin cambiar nada; sin cambios, sí",
      `()=>{ const o = {};
        __ctx23(); { const c0 = contextoDecision(); o.control = {comprar: __comprar23(), ok: revalidaContexto(c0).ok}; }
        __ctx23(); { const c0 = contextoDecision(), c1 = __comprar23(); S.despensa[0].verificado = false; guardar("despensa"); const f0 = __todo23(), a = __aplica23(c0); o.verificado = {antes: c1, despues: __comprar23(), v: a.v, pm: a.pm, igual: __todo23()===f0}; }
        __ctx23(); { const c0 = contextoDecision(), c1 = __comprar23(); S.despensa[0].reservadoG = 100; guardar("despensa"); const f0 = __todo23(), a = __aplica23(c0); o.reservado = {antes: c1, despues: __comprar23(), v: a.v, pm: a.pm, igual: __todo23()===f0}; }
        return o; }`,
      r=>r.control.comprar===0 && r.control.ok===true && ["verificado","reservado"].every(k=>r[k].antes===0 && r[k].despues===100 && r[k].v.ok===false && r[k].v.motivo==="datos" && r[k].pm.ok===false && r[k].pm.motivo==="datos" && r[k].igual===true));
    await caso("AUD12.C5b (R23-AUD-05, cada dato de la decisión) con la ventana abierta cambia UNA cosa: cuándo llega el lote (desde), un lote por revisar (revisarId), un consumo del lote, el monto de lo apartado de un compromiso (g), la tienda de un pago, los gramos por unidad del alimento, los alérgenos declarados del alimento, la cantidad de una receta, la tienda elegida de la lista de compras: la ventana NO se aplica (motivo «datos»)",
      `()=>{ const o = {}, M = {
          desde: ()=>{ S.despensa[0].desde = "2099-01-01"; guardar("despensa"); },
          revisarId: ()=>{ S.despensa[0].revisarId = {otro: {id:"qa23-l5", alim:"qa23-x"}}; guardar("despensa"); },
          consumo: ()=>{ registraConsumo(S.despensa[0], 10); guardar("despensa"); },
          compromisoG: ()=>{ S.compras.compromisos[0].g = 2000; guardar("compras"); },
          pagoTienda: ()=>{ S.prefs.gastos[0].tienda = "Otra QA23"; guardar("prefs"); },
          gramosUnidad: ()=>{ alimento("qa23-a5").gramosPorUnidad = 50; guardar("alimentos"); },
          alergenos: ()=>{ alimento("qa23-a5").alerg = "leche"; guardar("alimentos"); },
          receta: ()=>{ receta("qa23-r5").ing[0].g = 150; guardar("recetas"); },
          tiendaElegida: ()=>{ S.compras.soloTienda = "Jumbo"; guardar("compras"); }};
        for(const [k, f] of Object.entries(M)){ __ctx23(); const c0 = contextoDecision(); f(); const v = revalidaContexto(c0); o[k] = {ok: v.ok, motivo: v.motivo || null}; }
        return o; }`,
      r=>Object.keys(r).length===9 && Object.values(r).every(x=>x.ok===false && x.motivo==="datos"));
    await caso("AUD12.C5c (R23-AUD-05, controles) sin ningún cambio se acepta; los MISMOS precios rehechos con ids nuevos y en otro orden también; guardar otra vez los mismos datos (sin cambiar nada) también",
      `()=>{ const o = {};
        __ctx23(); { const c0 = contextoDecision(); o.nada = revalidaContexto(c0).ok; }
        __ctx23(); { const c0 = contextoDecision(); S.precios = S.precios.map(p=>Object.assign({}, p, {id: uid()})).reverse(); guardar("precios"); o.rehechos = revalidaContexto(c0).ok; }
        __ctx23(); { const c0 = contextoDecision(); guardar("perfil","prefs","alimentos","precios","recetas","compras","despensa"); o.guardaIgual = revalidaContexto(c0).ok; }
        return o; }`,
      r=>r.nada===true && r.rehechos===true && r.guardaIgual===true);
    await caso("AUD12.C5d (R23-AUD-05, última revisión que falla) contexto sin cambios y un menú real de una línea (arroz del catálogo); se hace fallar la ÚLTIMA revisión de cada comida armada (puedeEntrarAlPlan, inyectado): el rechazo no deja NADA (todas las secciones iguales, nada nuevo guardado, nada marcado para sincronizar); control: sin la inyección se aplica",
      `async ()=>{ await new Promise(ok=>cargaCatalogo(()=>ok())); const ar = (CATALOGO||[]).find(c=>/^arroz/i.test(sinTildes(c.n)) && c.k > 0);
        const linea = {it:{k:"arroz", nombre:"Arroz", unidad:"g"}, c:{x:{al: ar.i, nombre:"Arroz QA23 tienda", url:"https://qa23.invalid/arroz", tienda:"Jumbo", precio: 1500}, gCompra: 1000, pg: 1.5}, g: 100};
        const r0 = () => ({lineas: [linea], contexto: null});
        __ctx23(); S.plan = {}; guardar("plan"); await new Promise(ok=>setTimeout(ok, 400));
        const s0 = SYNC.sucio ? Object.keys(SYNC.sucio).length : 0, f0 = __todo23(), g0 = __guardado23(), orig = puedeEntrarAlPlan; let res;
        const rep = repartoMenuSemana([linea], S.prefs.franjas || []);
        try{ puedeEntrarAlPlan = () => ({ok:false, receta:"Menú QA23", motivo:"inyectado por la prueba"}); const r = r0(); r.contexto = contextoDecision(); res = pasaMenuASemana(r); }
        finally{ puedeEntrarAlPlan = orig; }
        await new Promise(ok=>setTimeout(ok, 500));
        const o = {rep: !!rep, res: {ok: res.ok, msg: String(res.msg || "").slice(0, 120)}, todo: __todo23()===f0, guardado: __guardado23()===g0, sucio: (SYNC.sucio ? Object.keys(SYNC.sucio).length : 0)===s0,
          nuevosAlim: S.alimentos.filter(a=>a.ref===ar.i).length, nuevosPrecio: S.precios.filter(p=>p.url==="https://qa23.invalid/arroz").length, nuevasRec: S.recetas.filter(x=>x.origen==="menu-barato").length};
        const r2 = r0(); r2.contexto = contextoDecision(); const ok2 = pasaMenuASemana(r2); o.control = {ok: ok2.ok, plan: Object.values(S.plan).filter(s=>s && s.rec && (receta(s.rec)||{}).origen==="menu-barato").length};
        S.plan = {}; S.recetas = S.recetas.filter(x=>x.origen!=="menu-barato"); S.precios = S.precios.filter(p=>p.url!=="https://qa23.invalid/arroz"); guardar("plan","recetas","precios"); return o; }`,
      r=>r.rep===true && r.res.ok===false && /inyectado/.test(r.res.msg) && r.todo===true && r.guardado===true && r.sucio===true && r.control.ok===true && r.control.plan===7);
    // interfaz real: la ventana del menú de menor costo abierta, la despensa cambia, se toca «Pasar este menú a mi semana»
    await paso(cs, "AUD12.C5e (R23-AUD-05, ventana real) se abre «Menú de menor costo» (botón real); con la ventana abierta el lote pasa a NO verificado; se toca «Pasar este menú a mi semana»: el mensaje dice que cambiaron los datos y la semana, recetas, precios y alimentos quedan iguales. Control: con la ventana abierta y sin cambios, el mismo botón la aplica",
      async ()=>{ const prep = async () => { await corre(pag, `()=>{ __ctx23(); S.plan = {}; S.prefs.gastos = []; S.compras.compromisos = []; S.prefs.presupuesto = 200000; guardar("plan","prefs","compras"); return true; }`);
          await pag.evaluate(()=>{ ir("semana"); modalMenuBarato(); }); await pag.waitForSelector("#mb-semana", {timeout: 30000}); };
        await prep(); await corre(pag, `()=>{ S.despensa[0].verificado = false; guardar("despensa"); window.__f23 = __todo23(); return true; }`);
        await pag.click("#mb-semana"); await espera(500);
        const neg = await corre(pag, `()=>({msg: ((document.querySelector("#mb-sem-res")||{}).textContent || "").slice(0, 200), igual: __todo23()===window.__f23, abierta: !!document.querySelector("#mb-semana")})`);
        await pag.evaluate(()=>cierraModal()); await prep();
        await pag.click("#mb-semana"); await espera(500);
        const pos = await corre(pag, `()=>{ const n = Object.values(S.plan).filter(s=>s && s.rec && (receta(s.rec)||{}).origen==="menu-barato").length; const r = {n, abierta: !!document.querySelector("#mb-semana")};
          S.plan = {}; S.recetas = S.recetas.filter(x=>x.origen!=="menu-barato"); guardar("plan","recetas"); if(typeof cierraModal==="function") cierraModal(); return r; }`);
        return {ok: /cambiaron tus pagos, compras, despensa/.test(neg.msg) && neg.igual===true && pos.n > 0 && pos.abierta===false, det: {neg, pos}}; });
    // escrita al cerrar la auditoría 12: C5a–C5e prueban el rechazo, pero no los MONTOS de la negativa del mandato (R23-AUD-05,
    // «40.000 límite, 30.000 pagado, 8.000 comprometido, compra 2.000 con stock… 43.000, exceso 3.000; reserva 10 % … 36.000, exceso
    // 7.000»). Los montos esperados están escritos a mano; la app solo los calcula.
    await caso("AUD12.C5f (R23-AUD-05, negativa del mandato con montos) límite 40.000, pagado 30.000 y comprometido 8.000 (los dos de esta semana); la semana pide 250 g de arroz a $20/g y hay 150 g verificados: con la ventana abierta la compra es 100 g = $2.000 y el total 40.000 (dentro, justo en el límite). El lote pasa a NO verificado: con los datos de ahora la compra es 250 g = $5.000, total 43.000 y exceso 3.000 (excede); con reserva 10 %, operativo 36.000 y exceso 7.000. La ventana abierta NO se aplica (motivo «datos») y no cambia nada (plan, alimentos, recetas, precios, despensa, compras, pagos)",
      `()=>{ const o = {}, AR = "qa23-a5";
        __ctx23(); S.compras.compromisos[0].fecha = hoyISO(); S.precios.find(p=>p.id==="qa23-p5").precio = 2000; S.despensa[0].cantidad = 150; guardar("compras","precios","despensa"); COMPRA_MEMO = null;
        const compraG = () => { COMPRA_MEMO = null; return tengoEnCasaPara(AR, [{fecha: hoyISO(), g: 250, ref: "qa23"}]).comprarG; };
        const fin = monto => { const f = F3.finanzasAlternativa(finanzasSemana(), monto, 0); return {total: f.totalComprometido, exceso: f.exceso, operativo: f.operativo, estado: f.estado, pagado: f.pagado, compromisos: f.compromisos}; };
        const c0 = contextoDecision(); const g0 = compraG(), m0 = Math.round(g0 * costoElegido(AR)); o.abre = {g: g0, monto: m0, fin: fin(m0)};
        S.despensa[0].verificado = false; guardar("despensa"); const g1 = compraG(), m1 = Math.round(g1 * costoElegido(AR)); o.ahora = {g: g1, monto: m1, fin: fin(m1)};
        S.prefs.reserva = 10; o.conReserva = fin(m1); S.prefs.reserva = null;
        const f0 = __todo23(), a = __aplica23(c0); o.aplica = {v: a.v, pm: a.pm, igual: __todo23()===f0};
        return o; }`,
      r=>r.abre.g===100 && r.abre.monto===2000 && r.abre.fin.total===40000 && r.abre.fin.estado==="dentro"
        && r.ahora.g===250 && r.ahora.monto===5000 && r.ahora.fin.total===43000 && r.ahora.fin.exceso===3000 && r.ahora.fin.estado==="excede"
        && r.conReserva.operativo===36000 && r.conReserva.exceso===7000 && r.conReserva.estado==="excede"
        && r.aplica.v.ok===false && r.aplica.v.motivo==="datos" && r.aplica.pm.ok===false && r.aplica.igual===true);
    } finally {
      await corre(pag, `()=>{ S.alimentos = S.alimentos.filter(x=>!/^qa23-/.test(x.id)); S.precios = S.precios.filter(p=>!/^qa23-/.test(p.alim) && p.url!=="https://qa23.invalid/arroz"); S.recetas = S.recetas.filter(r=>!/^qa23-/.test(r.id) && r.origen!=="menu-barato");
        S.despensa = S.despensa.filter(x=>!/^qa23-/.test(x.id)); S.prefs.gastos = (S.prefs.gastos||[]).filter(g=>!/^qa23-/.test(g.id)); S.compras = {marcados:[], quitados:[], compromisos:[]}; S.plan = {}; guardar("alimentos","precios","recetas","despensa","prefs","compras","plan"); return true; }`).catch(()=>null);
    }
    const errores = E.errores.slice(); await cierra(E);
    cs.push({nombre:"AUD12C sin errores de página (higiene: no cierra ningún hallazgo)", ok: !errores.length, clase: errores.length ? "FAIL" : "PASS", detalle: errores.slice(0, 3)});
    return {checks: cs};
  }};
};
