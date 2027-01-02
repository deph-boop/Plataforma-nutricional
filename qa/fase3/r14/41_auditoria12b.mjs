// AUDITORÍA 12 · BLOQUE B (R23-AUD-04: los gramos por unidad de HOY cambiaban lo que ya se consumió). Datos SINTÉTICOS.
// Lo esperado sale de la REGLA del mandato, escrita a mano ANTES de ejecutar (no se calcula con el código probado):
//  · un consumo es un hecho del pasado: los gramos que descontó se fijan cuando NACE (cantidad × gramos por unidad de ESE momento).
//    Cambiar después los «gramos por unidad» del alimento (formulario Alimentos) no cambia lo acreditado al plan, ni lo que queda en
//    disputa, ni lo que una corrección de la cantidad guarda en gramos (incG). Un consumo antiguo en unidades del que no se sabe con
//    qué peso nació queda INDETERMINADO (no cubre, a la vista en la despensa), nunca se recalcula con el peso actual.
//  · g, kg y l no dependen del alimento: son controles (no cambian).
//  · la unión de copias es conmutativa, asociativa e idempotente; recargar, importar un respaldo con el botón real y editar el peso
//    con el formulario real no cambian nada de lo anterior.
export default h => {
  const {abre, paso, cierra, recarga, espera} = h;
  const PREP = String.raw`
  window.__F0 = "2027-01-04";
  window.__cp = x => JSON.parse(JSON.stringify(x));
  // alimento en UNIDADES (Huevo QA23, 100 g por unidad) y una receta de 100 g (1 porción)
  window.__b23 = (gpu) => { const A = "qa23-hu"; S.alimentos = S.alimentos.filter(a=>a.id!==A).concat([{id:A, nombre:"Huevo QA23", cat:"Otros", kcal:143, prot:12.6, carb:0.7, gras:9.5, gramosPorUnidad: gpu==null ? 100 : gpu}]);
    S.recetas = S.recetas.filter(r=>!/^qa23-rh/.test(r.id)).concat([{id:"qa23-rh", nombre:"Huevo QA23 cocido", porciones:1, ing:[{alim:A, g:100}], pasos:["Cocer."]}]);
    guardar("alimentos","recetas"); return A; };
  window.__gpu = v => { alimento("qa23-hu").gramosPorUnidad = v; guardar("alimentos"); COMPRA_MEMO = null; };
  window.__lote23 = (id, c, u) => ({id, nombre:"Lote " + id, alim:"qa23-hu", cantidad:c, unidad: u || "un", fecha:"2027-01-01", compra:"2027-01-01", verificado:true, lugar:"despensa"});
  // un consumo REAL (registraConsumo, como descuentaReceta) con su vínculo al plan (lo que la comida pidió, en g)
  window.__usa23 = (x, cant, ref, pide) => { const r = receta("qa23-rh"), ev = registraConsumo(x, cant); x.planUsos = x.planUsos || {};
    x.planUsos[ev] = {f: __F0, ref, rec:"qa23-rh", rv: versionReceta(r), sv: versionComida({rec:"qa23-rh", porciones:1}), coc:"c-" + ev, por:1, g: pide}; return ev; };
  window.__corrige23 = (x, c, u) => { const d = Object.assign(__cp(x), {cantidad: c}, u ? {unidad: u} : {}); corrigeCantidadLote(x, d); delete d.revisarCantidad; delete d.versionesCantidad; delete d.revisarHistorial; if(n(d.cantidad) > 0) delete d.agotado; return d; };
  window.__k23 = ref => __F0 + "|" + ref + "|qa23-rh|" + versionReceta(receta("qa23-rh")) + "|" + versionComida({rec:"qa23-rh", porciones:1});
  // lo acreditado por comida (g), lo indeterminado y lo que queda en disputa, con el peso por unidad que haya HOY
  window.__mira23 = lotes => { S.despensa = lotes.map(__cp); COMPRA_MEMO = null; const o = {};
    S.despensa.forEach(x=>usosPlanLote(x).forEach(u=>{ o[u.ref] = R6D((o[u.ref] || 0) + u.g); o["sin:" + u.ref] = R6D((o["sin:" + u.ref] || 0) + u.sinCantidad); }));
    o.disputa = S.despensa.map(x=>disputasLote(x).filter(d=>d.abierta).reduce((a, d)=>a + d.g, 0)); return o; };
  `;
  const corre = (pag, fn) => pag.evaluate(async ([P, f])=>{ (0,eval)(P); return await (0,eval)("(" + f + ")")(); }, [PREP, String(fn)]);
  const igual = (a, b) => JSON.stringify(a)===JSON.stringify(b);
  return {
  async "AUD12B-R23"(nav, base){
    const E = await abre(nav, base); const {pag} = E; const cs = [];
    const caso = async (nombre, fn, f) => paso(cs, nombre, async ()=>{ const r = await corre(pag, fn); return {ok: !!f(r), det: r}; });
    try{
    await caso("AUD12.B1a (R23-AUD-04, montaje del auditor) alimento a 100 g por unidad; lote {cantidad 0 un, base 1 un, consumo e = 1 un, vínculo con el almuerzo de 200 g}; se cambia el peso a 200 g por unidad: lo acreditado NO pasa a 200 g; queda igual que antes del cambio y como máximo en los 100 g de cuando nació (o indeterminado, a la vista)",
      `()=>{ const A = __b23(100); const L = {id:"l", alim:A, cantidad:0, unidad:"un", base:{ep:"B", c:1}, consumos:{e:1}, planUsos:{e:{f:"2027-01-04", ref:"0|Almuerzo", g:200}}};
        const antes = usosPlanLote(__cp(L)).map(u=>({g: u.g, sin: u.sinCantidad})); __gpu(200); const despues = usosPlanLote(__cp(L)).map(u=>({g: u.g, sin: u.sinCantidad})); return {antes, despues}; }`,
      r=>r.despues.length===1 && r.despues[0].g!==200 && r.despues[0].g <= 100 && igual(r.antes, r.despues) && (r.despues[0].g===100 || r.despues[0].sin===200));
    await caso("AUD12.B1b (R23-AUD-04, consumo real) lote de 5 un a 100 g/un: consumo de 1 un con vínculo de 300 g (almuerzo) y de 2 un con vínculo de 200 g (cena), registrados con registraConsumo. Con el peso actual en 50, 100, 200 o 400 g/un lo acreditado es SIEMPRE 100 g y 200 g (lo que descontaron al nacer)",
      `()=>{ __b23(100); const L = __lote23("LB", 5); __usa23(L, 1, "0|Almuerzo", 300); __usa23(L, 2, "0|Cena", 200); const R = {};
        [50, 100, 200, 400].forEach(v=>{ __gpu(v); const m = __mira23([L]); R[v] = {al: m["0|Almuerzo"], ce: m["0|Cena"]}; }); __gpu(100); return R; }`,
      r=>[50, 100, 200, 400].every(v=>r[v] && r[v].al===100 && r[v].ce===200));
    await caso("AUD12.B1c (R23-AUD-04, sincronización: conmutativa, asociativa, idempotente) tres equipos consumen 1 un cada uno del MISMO lote (base 5 un) con el peso que tenían en ese momento: A a 100, B a 200 y C a 150 g/un, vínculos de 300 g. En los 6 órdenes de unión, unido consigo mismo y con el peso actual en 50 o 400: A acredita 100, B 200 y C 150",
      `()=>{ __b23(100); const L0 = __lote23("LS", 5); L0.base = {ep: "eLS", c: 5}; L0.consumos = {};
        const A = __cp(L0), B = __cp(L0), C = __cp(L0); __gpu(100); __usa23(A, 1, "0|Almuerzo", 300); __gpu(200); __usa23(B, 1, "0|Cena", 300); __gpu(150); __usa23(C, 1, "1|Almuerzo", 300);
        const V = {A, B, C}, u = (x, y) => uneVersiones("despensa", "l:LS", __cp(x), __cp(y)), R = {};
        ["ABC","ACB","BAC","BCA","CAB","CBA"].forEach(o=>{ const m = u(u(V[o[0]], V[o[1]]), V[o[2]]); [50, 400].forEach(v=>{ __gpu(v); const x = __mira23([m]); R[o + v] = [x["0|Almuerzo"], x["0|Cena"], x["1|Almuerzo"]]; }); });
        const AB = u(A, B); [50, 400].forEach(v=>{ __gpu(v); R["AB·AB" + v] = (x=>[x["0|Almuerzo"], x["0|Cena"]])(__mira23([u(AB, AB)])); R["AB" + v] = (x=>[x["0|Almuerzo"], x["0|Cena"]])(__mira23([AB])); });
        __gpu(100); return R; }`,
      r=>{ /* (primera versión, corregida antes de usarla como evidencia: el filtro /^AB/ también quitaba ABC50 y ABC400) */ const t = Object.entries(r).filter(([k])=>!/^AB(?:·AB)?\d+$/.test(k)); return t.length===12 && t.every(([, v])=>igual(v, [100, 200, 150])) && igual(r["AB·AB50"], [100, 200]) && igual(r["AB·AB400"], [100, 200]) && igual(r.AB50, r["AB·AB50"]); });
    await caso("AUD12.B1d (R23-AUD-04, controles g / kg / l) lotes en g (consumo 100 g), kg (0,1 kg) y l (0,1 l), vínculos de 300 g: acreditan 100 g cada uno con el peso por unidad en 100 y en 400 (no dependen del alimento)",
      `()=>{ __b23(100); const Lg = __lote23("Lg", 500, "g"), Lk = __lote23("Lk", 1, "kg"), Ll = __lote23("Ll", 1, "l");
        __usa23(Lg, 100, "0|Almuerzo", 300); __usa23(Lk, 0.1, "0|Cena", 300); __usa23(Ll, 0.1, "1|Almuerzo", 300); const R = {};
        [100, 400].forEach(v=>{ __gpu(v); const m = __mira23([Lg, Lk, Ll]); R[v] = [m["0|Almuerzo"], m["0|Cena"], m["1|Almuerzo"]]; }); __gpu(100); return R; }`,
      r=>igual(r[100], [100, 100, 100]) && igual(r[400], [100, 100, 100]));
    await caso("AUD12.B1e (R23-AUD-04, incG) lote 5 un; consumo de 1 un a 100 g/un (vínculo 300 g); el peso pasa a 200 g/un y DESPUÉS se corrige la cantidad (a 3 un, y en otra copia a 300 g en otra unidad): lo que la base nueva guarda en gramos de ese consumo es 100 y lo acreditado sigue en 100",
      `()=>{ __b23(100); const L = __lote23("LI", 5); const ev = __usa23(L, 1, "0|Almuerzo", 300); __gpu(200);
        const c3 = __corrige23(__cp(L), 3), cg = __corrige23(__cp(L), 300, "g");
        const r = {incG3: c3.base && c3.base.incG ? c3.base.incG[ev] ?? null : null, incGg: cg.base && cg.base.incG ? cg.base.incG[ev] ?? null : null, al3: __mira23([c3])["0|Almuerzo"], alg: __mira23([cg])["0|Almuerzo"]}; __gpu(100); return r; }`,
      r=>r.incG3===100 && r.incGg===100 && r.al3===100 && r.alg===100);
    await caso("AUD12.B1f (R23-AUD-04, disputa) lote de 2 un a 100 g/un; A corrige a 1 un y consume 1 un (almuerzo, 100 g); B corrige a 1,5 un y consume 1 un (cena, 100 g); unidos: con el peso actual en 50 o en 200, el almuerzo acredita 100, la cena 0 y quedan 100 g en disputa (lo que el peso de cuando nacieron dice)",
      `()=>{ __b23(100); const L0 = __lote23("LD", 2); const A = __corrige23(__cp(L0), 1), B = __corrige23(__cp(L0), 1.5); __usa23(A, 1, "0|Almuerzo", 100); __usa23(B, 1, "0|Cena", 100);
        const AB = uneVersiones("despensa", "l:LD", __cp(A), __cp(B)), BA = uneVersiones("despensa", "l:LD", __cp(B), __cp(A)), R = {};
        [50, 100, 200].forEach(v=>{ __gpu(v); [["AB", AB], ["BA", BA]].forEach(([k, m])=>{ const x = __mira23([m]); R[k + v] = [x["0|Almuerzo"], x["0|Cena"] || 0, x.disputa[0]]; }); }); __gpu(100); return R; }`,
      r=>Object.keys(r).length===6 && Object.values(r).every(v=>igual(v, [100, 0, 100])));
    await caso("AUD12.B1g (R23-AUD-04, varios lotes) dos lotes del mismo alimento: L1 consume 1 un a 100 g/un (almuerzo) y L2, después de cambiar el peso a 200 g/un, 1 un (cena); vínculos de 300 g. Con el peso actual en 400: almuerzo 100 y cena 200",
      `()=>{ __b23(100); const L1 = __lote23("L1", 3), L2 = __lote23("L2", 3); __usa23(L1, 1, "0|Almuerzo", 300); __gpu(200); __usa23(L2, 1, "0|Cena", 300); __gpu(400);
        const m = __mira23([L1, L2]); __gpu(100); return {al: m["0|Almuerzo"], ce: m["0|Cena"]}; }`,
      r=>r.al===100 && r.ce===200);
    await caso("AUD12.B1h (R23-AUD-04, datos antiguos sin evidencia) un lote en unidades con un consumo que no dice con qué peso nació (como los de antes de esta versión) y un vínculo de 100 g: NO se acredita con el peso actual (queda indeterminado: 0 acreditado, 100 g sin cantidad) y la despensa lo muestra",
      `()=>{ __b23(100); const L = __lote23("LV", 3); L.base = {ep:"eLV", c:3}; L.consumos = {ev1: 1}; const r = receta("qa23-rh");
        L.planUsos = {ev1: {f: __F0, ref:"0|Almuerzo", rec:"qa23-rh", rv: versionReceta(r), sv: versionComida({rec:"qa23-rh", porciones:1}), coc:"V", por:1, g:100}}; recalculaLote(L);
        const m = __mira23([L]); const lunes = FECHA; FECHA = __F0; COMPRA_MEMO = null; S.despensa = [__cp(L)]; guardar("despensa"); if(typeof cierraModal==="function") cierraModal(); TAB = "despensa"; SUBVISTA = null; render();
        const t = ((document.querySelector("#vista")||{}).textContent || "").replace(/\\s+/g, " "); FECHA = lunes; S.despensa = []; guardar("despensa"); render();
        return {al: m["0|Almuerzo"], sin: m["sin:0|Almuerzo"], visible: /sin la cantidad del consumo/.test(t)}; }`,
      r=>r.al===0 && r.sin===100 && r.visible===true);
    // escritas después de la primera corrida de mutación (M124c y M124b sobrevivían). Lo esperado sale de la regla de R23-AUD-04:
    // dos pesos de nacimiento DISTINTOS para el mismo evento no se resuelven tomando uno (queda indeterminado), y un consumo en unidades
    // sin peso conocido es desconocido (NULL), nunca 0 g.
    await caso("AUD12.B1k (R23-AUD-04, mutante M124c) el MISMO consumo (1 un, vínculo de 300 g al almuerzo) llega en dos copias que dicen pesos de nacimiento distintos (100 y 200 g/un): unidas en los dos órdenes, el peso de ese evento queda indeterminado (null) y no se acredita nada (0 acreditado, 300 g sin cantidad), también con el peso actual en 200; la copia unida consigo misma conserva sus 100 g/un y acredita 100",
      `()=>{ __b23(100); const L0 = __lote23("LK", 5); L0.base = {ep:"eLK", c:5}; L0.consumos = {};
        const A = __cp(L0); __gpu(100); const ev = __usa23(A, 1, "0|Almuerzo", 300); const B = __cp(A); B.factorEv = Object.assign({}, B.factorEv, {[ev]: 200});
        const u = (x, y) => uneVersiones("despensa", "l:LK", __cp(x), __cp(y)), AB = u(A, B), BA = u(B, A), AA = u(A, A);
        const m = x => { const o = __mira23([x]); return [o["0|Almuerzo"], o["sin:0|Almuerzo"]]; };
        __gpu(100); const R = {AB: m(AB), BA: m(BA), AA: m(AA)[0], fAB: (AB.factorEv || {})[ev], fBA: (BA.factorEv || {})[ev], fAA: (AA.factorEv || {})[ev]};
        __gpu(200); R.AB200 = m(AB); __gpu(100); return R; }`,
      r=>r.fAB===null && r.fBA===null && r.fAA===100 && igual(r.AB, [0, 300]) && igual(r.BA, [0, 300]) && igual(r.AB200, [0, 300]) && r.AA===100);
    await caso("AUD12.B1l (R23-AUD-04, mutante M124b) un lote en unidades con un consumo antiguo de 1 un que no dice con qué peso nació, FUERA del plan: lo consumido fuera del plan es desconocido (null), no 0 g, y lo que una corrección guardaría en gramos de ese consumo también (null); control: un consumo real de 1 un a 100 g/un fuera del plan da 100 g en los dos",
      `()=>{ __b23(100); const L = __lote23("LO", 3); L.base = {ep:"eLO", c:3}; L.consumos = {viejo: 1}; recalculaLote(L);
        const sinPeso = cuentasLote(__cp(L)).fueraG, incSin = gramosDeInc(L, {viejo: 1}, "un").viejo;
        const L2 = __lote23("LO2", 3); L2.base = {ep:"eLO2", c:3}; L2.consumos = {}; const ev = registraConsumo(L2, 1);
        return {sinPeso, incSin, conPeso: cuentasLote(__cp(L2)).fueraG, incCon: gramosDeInc(L2, {[ev]: 1}, "un")[ev]}; }`,
      r=>r.sinPeso===null && r.incSin===null && r.conPeso===100 && r.incCon===100);
    // interfaz real: formulario de Alimentos, recarga e importación con el botón
    await paso(cs, "AUD12.B1i (R23-AUD-04, formulario real + recarga) lote de 5 un: 1 un a 100 g/un con vínculo de 300 g (almuerzo) y 2 un con vínculo de 200 g (cena). Se cambia «Gramos por unidad» a 400 con el formulario de Alimentos (clic en Guardar) y se recarga la página: siguen 100 g y 200 g acreditados",
      async ()=>{ const antes = await corre(pag, `()=>{ __b23(100); const L = __lote23("LF", 5); __usa23(L, 1, "0|Almuerzo", 300); __usa23(L, 2, "0|Cena", 200);
          S.despensa = [L]; guardar("despensa"); COMPRA_MEMO = null; const m = __mira23([L]); TAB = "alimentos"; SUBVISTA = null; render(); modalAlimento("qa23-hu"); return {al: m["0|Almuerzo"], ce: m["0|Cena"]}; }`);
        await pag.waitForSelector("#al-gu", {timeout: 10000}); await pag.fill("#al-gu", "400"); await pag.click("#al-guardar"); await espera(700);
        const tras = await corre(pag, `()=>({gpu: alimento("qa23-hu").gramosPorUnidad, m: __mira23(S.despensa.filter(x=>x.id==="LF"))})`);
        await recarga(pag);
        const desp = await corre(pag, `()=>{ const L = S.despensa.find(x=>x.id==="LF"); const r = {gpu: (alimento("qa23-hu")||{}).gramosPorUnidad, m: L ? __mira23([L]) : null}; S.despensa = S.despensa.filter(x=>x.id!=="LF"); guardar("despensa"); return r; }`);
        const r = {antes, tras, desp};
        return {ok: antes.al===100 && antes.ce===200 && tras.gpu===400 && tras.m["0|Almuerzo"]===100 && tras.m["0|Cena"]===200 && desp.gpu===400 && desp.m && desp.m["0|Almuerzo"]===100 && desp.m["0|Cena"]===200, det: r}; });
    await paso(cs, "AUD12.B1j (R23-AUD-04, importar con el botón real) un respaldo con un lote cuyo consumo de 1 un nació a 100 g/un (vínculo 300 g) se importa cuando el alimento ya dice 250 g/un: se acreditan 100 g",
      async ()=>{ const texto = await corre(pag, `()=>{ __b23(100); const L = __lote23("LM", 4); __usa23(L, 1, "0|Almuerzo", 300); __gpu(250);
          const datos = {}; CLAVES.forEach(k=>{ datos[k] = JSON.parse(JSON.stringify(S[k])); }); datos.despensa = [L]; return JSON.stringify({version:"0.1", fecha: hoyISO(), datos}); }`);
        await pag.evaluate(()=>{ SUBVISTA = null; ir("perfil"); render(); });
        await pag.setInputFiles("#archivo-import", {name:"respaldo_qa23.json", mimeType:"application/json", buffer: Buffer.from(texto)});
        await pag.waitForSelector("#cf-si", {timeout: 10000}); await pag.click("#cf-si"); await espera(900);
        const r = await corre(pag, `()=>{ const L = S.despensa.find(x=>x.id==="LM"); const r = {gpu: (alimento("qa23-hu")||{}).gramosPorUnidad, m: L ? __mira23([L]) : null}; S.despensa = S.despensa.filter(x=>x.id!=="LM"); guardar("despensa"); return r; }`);
        return {ok: r.gpu===250 && !!r.m && r.m["0|Almuerzo"]===100, det: r}; });
    } finally {
      await corre(pag, `()=>{ S.alimentos = S.alimentos.filter(a=>a.id!=="qa23-hu"); S.recetas = S.recetas.filter(r=>!/^qa23-rh/.test(r.id)); S.despensa = S.despensa.filter(x=>!/^(?:l|LB|LS|Lg|Lk|Ll|LI|LD|L1|L2|LV|LF|LM|LK|LO|LO2)$/.test(x.id)); guardar("alimentos","recetas","despensa"); return true; }`).catch(()=>null);
    }
    const errores = E.errores.slice(); await cierra(E);
    cs.push({nombre:"AUD12B sin errores de página (higiene: no cierra ningún hallazgo)", ok: !errores.length, clase: errores.length ? "FAIL" : "PASS", detalle: errores.slice(0, 3)});
    return {checks: cs};
  }};
};
