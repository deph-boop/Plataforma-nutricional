// AUDITORÍA 10 · BLOQUE G (R21-AUD-17): pruebas que faltaban para los mutantes que sobrevivían (M32a, M47a, M33a) y para el defecto
// que apareció al ampliar M33a a sinónimos (R21-NEW-03). Lo esperado está escrito A MANO, antes de ejecutar, desde la regla del
// propietario y el texto del auditor (nunca se calcula con el código probado):
//   · M32a: «arroz, salsa? (tomate)» y «arroz, arroz ? (cebolla)» no son una composición confirmada (el «?» dice que no se sabe):
//     con alergia al maní quedan DESCONOCIDOS, nunca compatibles. Control: «arroz, salsa (tomate)» compatible.
//   · M47a: lote con base 100 g; sin conexión, el equipo A corrige a 80 g y el B consume 20 g fuera del plan. Al unirse quedan 60 g
//     guardados (cantidad del lote) y 60 g calculados (lo disponible), en los dos equipos, en los dos órdenes de sincronización y
//     después de recargar. Nada de 80 ni de 100.
//   · M47a (2.ª parte, agregada tras la corrida de mutación: el caso de arriba pasa también con la guardia quitada, porque la
//     unión vuelve a calcular la cantidad desde los consumos). Lote de 100 g del que B ya consumió 20 g y eso ya se sincronizó (los
//     dos equipos ven 80 g, con su historial). Sin conexión, A cuenta lo que hay y lo corrige a 60 g; B, sin saberlo, consume otros
//     20 g. Al unirse quedan 40 g guardados, almacenados y disponibles (la corrección de A no conocía el segundo consumo), en los
//     dos equipos, en los dos órdenes y después de recargar; la unión directa de tres vías con la copia común da lo mismo. Nada de 60.
//   · R21-NEW-03 (sinónimos): una alergia, una exclusión o un «no me gusta» a «maíz» alcanza al «choclo» (y al revés), «frutilla» a
//     «fresa», «maní» a «cacahuate», «cerdo» a «chancho» (también como alergia), «palta» a «aguacate»… en las tres formas. Lo
//     HECHO de maíz sin nombrarlo (maicena, humitas) también. Mayúsculas, tildes y plurales no cambian nada. Controles: alimentos
//     distintos con nombres parecidos («papa» no es «papaya» ni «camote»; «frutilla» no es «frambuesa») siguen compatibles.
//   · M47b (agregado en el cierre: en la corrida histórica sobre el HTML final AUD9B.11e NO lo detectó, en las dos anteriores sí). La
//     causa: con el mutante, «vence: null» (lo que guarda el formulario si el campo queda vacío) frente a «vence» AUSENTE en la copia
//     común cuenta como un cambio, así que los DOS equipos «cambiaron» el vencimiento y queda el del que gana el desempate de sellos
//     iguales, que es por identificador de equipo, aleatorio. AUD9B.11e solo lo ve cuando gana A. Aquí se fija quién gana, en los
//     dos sentidos. Lote de 100 g sin vencimiento; sin conexión A cambia el LUGAR a «refri» con el formulario (deja el vencimiento
//     vacío) y B el VENCIMIENTO a 2027-02-01. Al unirse, gane A o gane B el desempate: lugar «refri», vence 2027-02-01 y 100 g en los
//     dos equipos, también después de recargar, sin «por revisar». La unión directa de tres vías (uneRegistro con la copia común)
//     da lo mismo en los dos órdenes y no modifica las copias de entrada.
// Sin vaciar memorias desde la prueba: cada caso guarda con la ruta normal (guardar) y lee el resultado como lo leería la pantalla.
// Datos SINTÉTICOS. Servidor del repositorio sobre SQLite en memoria (no es D1). Reloj: lunes 2027-01-04 10:00 (America/Santiago).
export default h => {
  const {abre, paso, cierra, espera} = h;
  const PREP = String.raw`
  // un plato propio con UNA lista de ingredientes, evaluado para el hogar dado (nada se vacía a mano: se guarda y se evalúa)
  window.__n10h = (window.__n10h || 0);
  window.__hog10h = (o) => { __adulto(); S.prefs.alergias = o.al || []; S.prefs.disgustos = o.dis || []; S.prefs.estilo = "";
    S.prefs.miembros = o.ex ? [{id:"qa10h-m", nombre:"Integrante QA10H", edad:35, sexo:"M", peso:60, alergias:[], estilo:"", excluye:o.ex}] : [];
    sincronizaHogar(); guardar("prefs"); };
  window.__plato10h = (ing, hog) => { __hog10h(hog || {}); const n = ++window.__n10h, id = "qa10h-a" + n, rid = "qa10h-r" + n;
    S.alimentos = S.alimentos.concat({id, nombre:"Plato QA10H " + n, cat:"Otros", origen:"personal", ingredientes: ing, kcal:120, prot:4, carb:20, gras:2, fib:1}); guardar("alimentos");
    __receta(rid, "Receta QA10H " + n, [{alim:id, g:80}], "Almuerzo"); guardar("recetas");
    const c = compatibilidad(receta(rid)), s = seguridadDe(alimento(id));
    return {receta: c.estado || null, alimento: s && s.estado || null}; };
  // ── M47a: lote de 100 g con base, receta de 20 g fuera del plan ──
  window.__p10h = () => { __adulto(); S.prefs.franjas = ["Almuerzo"]; S.prefs.miembros = []; S.prefs.alergias = []; S.prefs.disgustos = []; sincronizaHogar();
    S.prefs.gastos = []; S.prefs.bienvenida = {hecho:true}; S.compras = {marcados:[], quitados:[], compromisos:[]}; S.plan = {};
    S.alimentos = S.alimentos.filter(x=>x.id!=="qa10h-ar").concat({id:"qa10h-ar", nombre:"Arroz QA10H", cat:"Cereales", kcal:360, prot:7, carb:78, gras:1});
    S.recetas = S.recetas.filter(r=>r.id!=="qa10h-r20").concat({id:"qa10h-r20", nombre:"Arroz QA10H de 20 g", porciones:1, ing:[{alim:"qa10h-ar", g:20}], pasos:["Cocer."], franja:["Almuerzo"]});
    S.despensa = [{id:"qa10h-L", nombre:"Arroz QA10H", alim:"qa10h-ar", cantidad:100, unidad:"g", fecha:hoyISO(), compra:hoyISO(), verificado:true, lugar:"despensa"}];
    guardar("perfil","prefs","alimentos","recetas","despensa","compras","plan"); TAB = "despensa"; SUBVISTA = null; RECETA_ABIERTA = null; render(); };
  // corrige la cantidad con el formulario REAL de la despensa
  window.__corrige10h = async (g) => { const av = []; const a0 = window.avisa; window.avisa = m => av.push(String(m)); try{
      TAB = "despensa"; SUBVISTA = null; render(); const it = document.querySelector('[data-edita-desp="qa10h-L"]'); if(!it) return {ok:false, motivo:"sin fila"};
      it.click(); await new Promise(r=>setTimeout(r, 60)); const c = document.querySelector("#de-cant"); if(!c) return {ok:false, motivo:"sin formulario"};
      c.value = String(g); document.querySelector("#de-guarda").click(); await new Promise(r=>setTimeout(r, 60)); return {ok:true, aviso: av.join(" ")}; } finally{ window.avisa = a0; } };
  // M47b: cambia el lugar o el vencimiento con el formulario REAL (sin tocar la cantidad); el vencimiento vacío se guarda como null
  window.__forma10h = async (o) => { const av = []; const a0 = window.avisa; window.avisa = m => av.push(String(m)); try{
      TAB = "despensa"; SUBVISTA = null; render(); const it = document.querySelector('[data-edita-desp="qa10h-L"]'); if(!it) return {ok:false, motivo:"sin fila"};
      it.click(); await new Promise(r=>setTimeout(r, 60)); if(!document.querySelector("#de-cant")) return {ok:false, motivo:"sin formulario"};
      if(o.lugar){ const b = document.querySelector('#de-lugar [data-l="' + o.lugar + '"]'); if(!b) return {ok:false, motivo:"sin lugar"}; b.click(); }
      if(o.vence) document.querySelector("#de-vence").value = o.vence;
      document.querySelector("#de-guarda").click(); await new Promise(r=>setTimeout(r, 60)); return {ok:true, aviso: av.join(" ")}; } finally{ window.avisa = a0; } };
  window.__desc10h = () => { const d = (S.despensa||[]).find(x=>x.id==="qa10h-L") || {}; return {lugar: d.lugar || null, vence: d.vence===undefined ? "AUSENTE" : d.vence, cant: d.cantidad, revisar: !!d.revisarCantidad}; };
  // cocina la receta de 20 g (fuera del plan) con el botón REAL «Descontar de la despensa»
  window.__consume10h = () => { const av = []; const a0 = window.avisa; window.avisa = m => av.push(String(m)); try{
      TAB = "recetas"; SUBVISTA = null; RECETA_ABIERTA = "qa10h-r20"; render(); const b = document.querySelector("#descuenta-desp"); if(!b) return {ok:false};
      b.click(); return {ok:true, aviso: av.join(" ")}; } finally{ window.avisa = a0; RECETA_ABIERTA = null; TAB = "despensa"; render(); } };
  // lo GUARDADO (la cantidad del lote en memoria y en el almacenamiento) y lo CALCULADO (lo disponible para el plan y la lista)
  window.__lote10h = () => { const d = (S.despensa||[]).find(x=>x.id==="qa10h-L") || {};
    let alm = null; try{ const v = ALM.get ? ALM.get("despensa") : JSON.parse(localStorage.getItem(claveLocal("despensa"))); const l = (Array.isArray(v) ? v : []).find(x=>x && x.id==="qa10h-L"); alm = l ? l.cantidad : null; }catch(e){ alm = "error: " + e.message; }
    return {guardada: d.cantidad==null ? null : d.cantidad, almacenada: alm, disponible: lotesDe("qa10h-ar").reduce((s, x)=>s + (x.g==null ? NaN : x.g), 0), revisar: !!d.revisarCantidad}; };
  `;
  const prep = p => p.evaluate(P=>(0,eval)(P), PREP);
  const ev = (pag, f, a) => a===undefined ? pag.evaluate(f) : pag.evaluate(f, a);
  const J = JSON.stringify;
  const desc = r => !!r && r.receta==="desconocido" && r.alimento!=="compatible";
  const comp = r => !!r && r.receta==="compatible" && r.alimento==="compatible";
  const sesenta = x => !!x && x.guardada===60 && x.almacenada===60 && x.disponible===60 && !x.revisar;
  return {
  async "AUD10H-R14"(nav, base){
    const cs = [], act = {};
    const E = await abre(nav, base); const {pag} = E;
    try{
    await prep(pag);
    // ── M32a ──
    await paso(cs, "AUD10H.17a (M32a) un «?» pegado a la cabeza de un ingrediente con lista: «arroz, salsa? (tomate)» y «arroz, arroz ? (cebolla)» con alergia al maní quedan DESCONOCIDOS (receta y alimento), nunca compatibles. Control: «arroz, salsa (tomate)» compatible",
      async ()=>{ const r = await ev(pag, ()=>({q1: __plato10h("arroz, salsa? (tomate)", {al:["maní"]}), q2: __plato10h("arroz, arroz ? (cebolla)", {al:["maní"]}),
          q3: __plato10h("ARROZ, SALSA? (TOMATE)", {al:["maní"]}), ok: __plato10h("arroz, salsa (tomate)", {al:["maní"]})})); act.a = r;
        return {ok: desc(r.q1) && desc(r.q2) && desc(r.q3) && comp(r.ok), det: r}; });
    // ── R21-NEW-03 (al ampliar M33a): sinónimos, mayúsculas, tildes, plurales y derivados ──
    const N = [["maíz","choclo, sal"],["choclo","maíz, sal"],["Maíz","Choclo, sal"],["MAÍZ","choclos, sal"],["maices","choclo, sal"],["maíz","maicena, sal"],["choclo","humitas, sal"],
      ["frutilla","fresa, sal"],["fresa","frutillas, sal"],["maní","cacahuate, sal"],["maní","peanut, sal"],["cerdo","chancho, sal"],["palta","aguacate, sal"],["aguacate","palta, sal"],
      ["durazno","melocotón, sal"],["betarraga","remolacha, sal"],["camote","batata, sal"],["plátano","banana, sal"],["huevo","egg, sal"],["soya","soja, sal"],["sésamo","ajonjolí, sal"]];
    const C = [["maíz","arroz, sal"],["papa","papaya, sal"],["camote","papa, sal"],["papa","camote, sal"],["frutilla","frambuesa, sal"],["piña","pepino, sal"],["maní","almendra, sal"],["cerdo","pollo, sal"],["poroto","lenteja, sal"]];
    const forma = (r, t) => t==="al" ? {al:[r]} : t==="ex" ? {ex:[r]} : {dis:[r]};
    await paso(cs, "AUD10H.17b (R21-NEW-03) el MISMO alimento con otro nombre (21 pares: maíz↔choclo, frutilla↔fresa, maní→cacahuate, cerdo→chancho, palta↔aguacate, huevo→egg, soya→soja…, con mayúsculas, tildes y plurales, y lo hecho de maíz: maicena, humitas) es INCOMPATIBLE como alergia, exclusión de un integrante y «no me gusta»",
      async ()=>{ const r = await ev(pag, ([N, f])=>{ const fo = (0,eval)("(" + f + ")"); const out = {};
          for(const [r, ing] of N) for(const t of ["al","ex","dis"]) out[r + "→" + ing + "|" + t] = __plato10h(ing, fo(r, t)).receta; return out; }, [N, String(forma)]); act.b = r;
        const malos = Object.entries(r).filter(([k, v])=>v!=="incompatible");
        return {ok: Object.keys(r).length===N.length*3 && !malos.length, det: {malos, total: Object.keys(r).length}}; });
    await paso(cs, "AUD10H.17c (R21-NEW-03, controles) alimentos DISTINTOS con nombres parecidos siguen COMPATIBLES en las tres formas: maíz/arroz, papa/papaya, camote/papa, papa/camote, frutilla/frambuesa, piña/pepino, maní/almendra, cerdo/pollo, poroto/lenteja",
      async ()=>{ const r = await ev(pag, ([C, f])=>{ const fo = (0,eval)("(" + f + ")"); const out = {};
          for(const [r, ing] of C) for(const t of ["al","ex","dis"]) out[r + "→" + ing + "|" + t] = __plato10h(ing, fo(r, t)).receta; return out; }, [C, String(forma)]); act.c = r;
        const malos = Object.entries(r).filter(([k, v])=>v!=="compatible");
        return {ok: Object.keys(r).length===C.length*3 && !malos.length, det: {malos, total: Object.keys(r).length}}; });
    await paso(cs, "AUD10H.17d (M33a, frases y varias restricciones) «choclo cremoso», «CHOCLO CREMOSO», «choclos cremosos», «pastel de choclo cremoso» y «sin choclo cremoso» con exclusión de maíz + alergia a la leche: incompatibles (tienen choclo). Control: «arroz, zanahoria» con las mismas dos restricciones, compatible",
      async ()=>{ const r = await ev(pag, ()=>{ const h = {ex:["maíz"], al:["leche"]}; const out = {};
          for(const t of ["choclo cremoso","CHOCLO CREMOSO","choclos cremosos","pastel de choclo cremoso","sin choclo cremoso"]) out[t] = __plato10h(t + ", sal", h).receta;
          out.ok = __plato10h("arroz, zanahoria", h).receta; return out; }); act.d = r;
        return {ok: Object.entries(r).every(([k, v])=>k==="ok" ? v==="compatible" : v==="incompatible"), det: r}; });
    }finally{ await cierra(E); }
    // ── M47a: dos equipos reales, en los dos órdenes ──
    const caso47 = async (orden) => { const D = await h.dosEquipos(nav, base); try{ await prep(D.A.pag); await prep(D.B.pag);
        await ev(D.A.pag, ()=>__p10h()); await h.ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 2);
        const ini = {A: await ev(D.A.pag, ()=>__lote10h()), B: await ev(D.B.pag, ()=>__lote10h())};
        D.A.red.estado = "caida"; D.B.red.estado = "caida";
        const a = await D.A.pag.evaluate(()=>__corrige10h(80)), b = await ev(D.B.pag, ()=>__consume10h());
        const sinRed = {A: await ev(D.A.pag, ()=>__lote10h()), B: await ev(D.B.pag, ()=>__lote10h())};
        D.A.red.estado = "ok"; D.B.red.estado = "ok";
        const pp = orden==="AB" ? [D.A.pag, D.B.pag] : [D.B.pag, D.A.pag];
        await h.ronda([pp[0], pp[1], pp[0], pp[1], pp[0]], 2);
        const unidos = {A: await ev(D.A.pag, ()=>__lote10h()), B: await ev(D.B.pag, ()=>__lote10h())};
        D.A.red.estado = "caida"; D.B.red.estado = "caida";
        await h.recarga(D.A.pag); await prep(D.A.pag); await h.recarga(D.B.pag); await prep(D.B.pag); await espera(300);
        const recargados = {A: await ev(D.A.pag, ()=>__lote10h()), B: await ev(D.B.pag, ()=>__lote10h())};
        return {a, b, ini, sinRed, unidos, recargados, errores: [...(D.A.errores||[]), ...(D.B.errores||[])]}; }
      finally{ await cierra(D.A, D.B); } };
    for(const orden of ["AB","BA"]){
      await paso(cs, `AUD10H.17e-${orden} (M47a) base 100 g; sin conexión A corrige a 80 g y B consume 20 g fuera del plan; se sincroniza primero ${orden[0]}: 60 g guardados, almacenados y disponibles en los dos equipos, también después de recargar (ni 80 ni 100)`,
        async ()=>{ const r = await caso47(orden); act["e" + orden] = r;
          return {ok: r.a.ok && r.b.ok && r.ini.A.guardada===100 && r.ini.B.guardada===100 && r.sinRed.A.guardada===80 && r.sinRed.B.guardada===80
            && sesenta(r.unidos.A) && sesenta(r.unidos.B) && sesenta(r.recargados.A) && sesenta(r.recargados.B), det: r}; });
    }
    await paso(cs, "AUD10H.17f (M47a, unión directa en los dos órdenes) uneVersiones con la copia corregida (80 g) y la consumida (20 g): 60 g guardados y 60 g disponibles en cualquier orden; las copias de entrada no se modifican",
      async ()=>{ const E2 = await abre(nav, base); try{ await prep(E2.pag);
          const r = await ev(E2.pag, async ()=>{ __p10h(); const L0 = JSON.parse(JSON.stringify(S.despensa[0]));
            const ver = async f => { S.despensa = [JSON.parse(JSON.stringify(L0))]; guardar("despensa"); await f(); return JSON.parse(JSON.stringify(S.despensa.find(x=>x.id==="qa10h-L"))); };
            const A = await ver(()=>__corrige10h(80)), B = await ver(async ()=>__consume10h()), a0 = JSON.stringify(A), b0 = JSON.stringify(B), out = {};
            for(const [k, u] of [["AB", uneVersiones("despensa", "l:qa10h-L", A, B)], ["BA", uneVersiones("despensa", "l:qa10h-L", B, A)]]){ S.despensa = [u]; guardar("despensa"); out[k] = __lote10h(); }
            return {out, intactos: JSON.stringify(A)===a0 && JSON.stringify(B)===b0, A: A.cantidad, B: B.cantidad}; }); act.f = r;
          return {ok: r.intactos && r.A===80 && r.B===80 && ["AB","BA"].every(k=>r.out[k] && r.out[k].guardada===60 && r.out[k].disponible===60 && !r.out[k].revisar), det: r}; }
        finally{ await cierra(E2); } });
    // ── M47a, 2.ª parte: el lote ya traía historial (un consumo sincronizado) cuando se corrigió ──
    const cuarenta = x => !!x && x.guardada===40 && x.almacenada===40 && x.disponible===40 && !x.revisar;
    const caso47g = async (orden) => { const D = await h.dosEquipos(nav, base); try{ await prep(D.A.pag); await prep(D.B.pag);
        await ev(D.A.pag, ()=>__p10h()); await h.ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 2);
        const b0 = await ev(D.B.pag, ()=>__consume10h()); await h.ronda([D.B.pag, D.A.pag, D.B.pag, D.A.pag], 2);
        const ini = {A: await ev(D.A.pag, ()=>__lote10h()), B: await ev(D.B.pag, ()=>__lote10h())};
        D.A.red.estado = "caida"; D.B.red.estado = "caida";
        const a = await D.A.pag.evaluate(()=>__corrige10h(60)), b = await ev(D.B.pag, ()=>__consume10h());
        const sinRed = {A: await ev(D.A.pag, ()=>__lote10h()), B: await ev(D.B.pag, ()=>__lote10h())};
        D.A.red.estado = "ok"; D.B.red.estado = "ok";
        const pp = orden==="AB" ? [D.A.pag, D.B.pag] : [D.B.pag, D.A.pag];
        await h.ronda([pp[0], pp[1], pp[0], pp[1], pp[0]], 2);
        const unidos = {A: await ev(D.A.pag, ()=>__lote10h()), B: await ev(D.B.pag, ()=>__lote10h())};
        D.A.red.estado = "caida"; D.B.red.estado = "caida";
        await h.recarga(D.A.pag); await prep(D.A.pag); await h.recarga(D.B.pag); await prep(D.B.pag); await espera(300);
        const recargados = {A: await ev(D.A.pag, ()=>__lote10h()), B: await ev(D.B.pag, ()=>__lote10h())};
        return {b0, a, b, ini, sinRed, unidos, recargados, errores: [...(D.A.errores||[]), ...(D.B.errores||[])]}; }
      finally{ await cierra(D.A, D.B); } };
    for(const orden of ["AB","BA"]){
      await paso(cs, `AUD10H.17g-${orden} (M47a con historial) lote de 100 g; B consume 20 g y se sincroniza (los dos ven 80 g); sin conexión A corrige a 60 g y B consume otros 20 g; se sincroniza primero ${orden[0]}: 40 g guardados, almacenados y disponibles en los dos equipos, también después de recargar (ni 60 ni 80)`,
        async ()=>{ const r = await caso47g(orden); act["g" + orden] = r;
          return {ok: r.b0.ok && r.a.ok && r.b.ok && r.ini.A.guardada===80 && r.ini.B.guardada===80 && r.sinRed.A.guardada===60 && r.sinRed.B.guardada===60
            && cuarenta(r.unidos.A) && cuarenta(r.unidos.B) && cuarenta(r.recargados.A) && cuarenta(r.recargados.B), det: r}; });
    }
    await paso(cs, "AUD10H.17h (M47a con historial, unión directa de tres vías) uneRegistro con la copia común (80 g, con el primer consumo), la corregida a 60 g y la del segundo consumo, en los dos órdenes: 40 g guardados y 40 g disponibles; las copias de entrada no se modifican",
      async ()=>{ const E2 = await abre(nav, base); try{ await prep(E2.pag);
          const r = await ev(E2.pag, async ()=>{ __p10h(); const b0 = __consume10h(); const L0 = JSON.parse(JSON.stringify(S.despensa.find(x=>x.id==="qa10h-L")));
            const ver = async f => { S.despensa = [JSON.parse(JSON.stringify(L0))]; guardar("despensa"); await f(); return JSON.parse(JSON.stringify(S.despensa.find(x=>x.id==="qa10h-L"))); };
            const A = await ver(()=>__corrige10h(60)), B = await ver(async ()=>__consume10h()), a0 = JSON.stringify(A), b1 = JSON.stringify(B), l0 = JSON.stringify(L0), out = {};
            for(const [k, u] of [["AB", uneRegistro("despensa", "l:qa10h-L", L0, A, B)], ["BA", uneRegistro("despensa", "l:qa10h-L", L0, B, A)]]){ S.despensa = [u]; guardar("despensa"); out[k] = __lote10h(); }
            return {b0: b0.ok, L0: L0.cantidad, out, intactos: JSON.stringify(A)===a0 && JSON.stringify(B)===b1 && JSON.stringify(L0)===l0, A: A.cantidad, B: B.cantidad}; }); act.h = r;
          return {ok: r.b0 && r.L0===80 && r.intactos && r.A===60 && r.B===60 && ["AB","BA"].every(k=>r.out[k] && r.out[k].guardada===40 && r.out[k].disponible===40 && !r.out[k].revisar), det: r}; }
        finally{ await cierra(E2); } });
    // ── M47b: un campo vacío (null) frente a uno ausente no es un cambio; el desempate se fija en los dos sentidos ──
    const descOk = x => !!x && x.lugar==="refri" && x.vence==="2027-02-01" && x.cant===100 && !x.revisar;
    const caso47b = async (gana) => { const D = await h.dosEquipos(nav, base); try{ await prep(D.A.pag); await prep(D.B.pag);
        const [dA, dB] = gana==="A" ? ["ezzzzzzzz-qa10h-A", "e00000000-qa10h-B"] : ["e00000000-qa10h-A", "ezzzzzzzz-qa10h-B"];
        await D.A.pag.evaluate(d=>{ SYNC.dev = d; guardaSync(); }, dA); await D.B.pag.evaluate(d=>{ SYNC.dev = d; guardaSync(); }, dB);
        await ev(D.A.pag, ()=>__p10h()); await h.ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 2);
        const ini = {A: await ev(D.A.pag, ()=>__desc10h()), B: await ev(D.B.pag, ()=>__desc10h())};
        D.A.red.estado = "caida"; D.B.red.estado = "caida";
        const a = await D.A.pag.evaluate(()=>__forma10h({lugar:"refri"})), b = await D.B.pag.evaluate(()=>__forma10h({vence:"2027-02-01"}));
        const sinRed = {A: await ev(D.A.pag, ()=>__desc10h()), B: await ev(D.B.pag, ()=>__desc10h())};
        D.A.red.estado = "ok"; D.B.red.estado = "ok"; await h.ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 2);
        const unidos = {A: await ev(D.A.pag, ()=>__desc10h()), B: await ev(D.B.pag, ()=>__desc10h())};
        D.A.red.estado = "caida"; D.B.red.estado = "caida";
        await h.recarga(D.A.pag); await prep(D.A.pag); await h.recarga(D.B.pag); await prep(D.B.pag); await espera(300);
        const recargados = {A: await ev(D.A.pag, ()=>__desc10h()), B: await ev(D.B.pag, ()=>__desc10h())};
        return {dev: {A: dA, B: dB}, a, b, ini, sinRed, unidos, recargados, errores: [...(D.A.errores||[]), ...(D.B.errores||[])]}; }
      finally{ await cierra(D.A, D.B); } };
    for(const gana of ["A","B"]){
      await paso(cs, `AUD10H.17i-gana${gana} (M47b) lote de 100 g sin vencimiento; sin conexión A cambia el lugar a «refri» con el formulario (el vencimiento queda vacío) y B el vencimiento a 2027-02-01; el desempate lo gana ${gana}: en los dos equipos lugar «refri», vence 2027-02-01 y 100 g, también después de recargar`,
        async ()=>{ const r = await caso47b(gana); act["i" + gana] = r;
          return {ok: r.a.ok && r.b.ok && r.ini.A.vence==="AUSENTE" && r.ini.B.vence==="AUSENTE" && r.sinRed.A.vence===null && r.sinRed.A.lugar==="refri" && r.sinRed.B.vence==="2027-02-01"
            && descOk(r.unidos.A) && descOk(r.unidos.B) && descOk(r.recargados.A) && descOk(r.recargados.B), det: r}; });
    }
    await paso(cs, "AUD10H.17j (M47b, unión directa de tres vías) uneRegistro con la copia común SIN vencimiento, la de A (lugar «refri», vencimiento vacío = null) y la de B (vence 2027-02-01), en los dos órdenes: lugar «refri», vence 2027-02-01 y 100 g; las copias de entrada no se modifican",
      async ()=>{ const E2 = await abre(nav, base); try{ await prep(E2.pag);
          const r = await ev(E2.pag, async ()=>{ __p10h(); const L0 = JSON.parse(JSON.stringify(S.despensa.find(x=>x.id==="qa10h-L")));
            const ver = async o => { S.despensa = [JSON.parse(JSON.stringify(L0))]; guardar("despensa"); const f = await __forma10h(o); return {f: f.ok, v: JSON.parse(JSON.stringify(S.despensa.find(x=>x.id==="qa10h-L")))}; };
            const A = await ver({lugar:"refri"}), B = await ver({vence:"2027-02-01"}), a0 = JSON.stringify(A.v), b0 = JSON.stringify(B.v), l0 = JSON.stringify(L0), out = {};
            for(const [k, u] of [["AB", uneRegistro("despensa", "l:qa10h-L", L0, A.v, B.v)], ["BA", uneRegistro("despensa", "l:qa10h-L", L0, B.v, A.v)]]){ S.despensa = [u]; guardar("despensa"); out[k] = __desc10h(); }
            return {formas: A.f && B.f, L0vence: "vence" in L0 ? L0.vence : "AUSENTE", Avence: A.v.vence===undefined ? "AUSENTE" : A.v.vence, out,
              intactos: JSON.stringify(A.v)===a0 && JSON.stringify(B.v)===b0 && JSON.stringify(L0)===l0}; }); act.j = r;
          return {ok: r.formas && r.L0vence==="AUSENTE" && r.Avence===null && r.intactos && ["AB","BA"].every(k=>descOk(r.out[k])), det: r}; }
        finally{ await cierra(E2); } });
    return {checks: cs, actual: act};
  }};
};
