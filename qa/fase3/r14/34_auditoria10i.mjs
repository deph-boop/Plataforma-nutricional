// AUDITORÍA 10 · BLOQUE G (R21-AUD-18): «Explorar recetas» ya no se rehace con cualquier guardado. Lo esperado está escrito A MANO,
// antes de ejecutar, desde el texto del auditor y las reglas del propietario (nunca se calcula con el código probado):
//   · un cambio que NO es una dependencia (anotar en el diario, mover el plan, un pago, marcar una compra, un vencimiento en la
//     despensa, la etiqueta de un alimento propio sin cambiar su nombre, un precio u oferta propia) NO rehace ninguna receta
//     (0 recálculos de nutrición, costo y seguridad) y el resultado es IGUAL al de la referencia sin memoria (infoExpDirecto);
//   · un cambio que SÍ lo es rehace la seguridad y queda igual a la referencia: alergia del titular (también sin guardar),
//     integrante con un excluido, equipamiento, vocabulario (un alimento propio que hace reconocible una restricción), importar
//     un respaldo, sincronizar desde otro equipo y cambiar de cuenta (nada de una cuenta queda para la otra);
//   · reglas escritas a mano sobre el resultado: con alergia al huevo ninguna receta con un ingrediente llamado «huevo» queda
//     compatible; con «cebolla» excluida, ninguna con «cebolla»; sin Horno, las recetas que lo piden lo dicen y sus pasos hablan
//     del horno o de gratinar (CORRECCIÓN de lo esperado tras la primera corrida, con su motivo: la expectativa escrita antes decía
//     solo «horno» y 2 recetas —«Chupe de camarones» y «Coliflor gratinada con huevo»— piden el horno por «gratina 15 minutos»;
//     gratinar es usar el horno, y así lo dice la tabla de equipamiento de la app desde antes de esta ronda (EQUIPO_PASOS: «horno»,
//     «hornea», «gratina», «al horno»). La regla de la prueba se amplió a esa palabra; no se tomó la salida del motor como esperado); con una alergia ilegible («zorglub») ninguna receta es compatible hasta que la palabra se reconoce;
//   · los filtros de búsqueda (texto, momento, orden, rápidas, «compatibles») no rehacen nada;
//   · cada memoria tiene a lo más una entrada por receta del recetario.
//   · (R21-NEW-05, memorias de lectura de textos agregadas para recuperar el rendimiento en frío) editar los PASOS de una receta EN
//     EL MISMO OBJETO cambia el veredicto: con alergia a la leche, «Cocina la zanahoria.» no se contradice; al agregar «Agrega 100
//     ml de leche.» se contradice («pasos agregan leche»); al cambiarlo por «No agregar leche.» deja de contradecirse; otra receta
//     con los mismos pasos que la segunda también se contradice. Un nombre de la tabla editado en el mismo objeto también cambia lo
//     que se lee: «Tomate QA10I» (Verduras) no es elaborado; «Salsa de tomate QA10I» sí; de vuelta a «Tomate QA10I», no; con
//     variedad «en salsa», sí. Al cambiar de cuenta, ninguna memoria de textos guarda el nombre de una receta privada de la cuenta
//     anterior (y antes del cambio sí lo guardaba: la prueba no es vacía).
//   · (agregado tras la corrida de mutación, M95c) la memoria de las PALABRAS DE LOS INGREDIENTES es de cada receta: con alergia a la
//     leche, una receta que tiene «Bebida de espelta QA10I» (espelta y agua) y cuyos pasos dicen «Agregar la leche de espelta» no se
//     contradice (esa «leche» es la bebida que ya está en los ingredientes): compatible. Otra receta con los mismos pasos pero SIN
//     esa bebida sí se contradice («los pasos agregan leche»): no compatible. En los dos órdenes de evaluación.
// Sin vaciar memorias desde la prueba: los cambios van por las rutas normales (guardar, importar con el archivo, sincronizar,
// cambiar de cuenta). Datos SINTÉTICOS. Servidor del repositorio sobre SQLite en memoria (no es D1).
export default h => {
  const {abre, paso, cierra} = h;
  const PREP = String.raw`
  const EQ = ["Cocina a gas","Sartén","Olla","Refrigerador","Hervidor","Horno","Congelador","Licuadora","Microondas","Olla a presión","Batidora","Tostadora"];
  window.__eq10i = EQ;
  window.__rec10i = async () => { __adulto(); S.prefs.bienvenida = {hecho:true}; S.prefs.equipos = EQ.slice(); S.prefs.miembros = []; S.prefs.alergias = []; S.prefs.disgustos = []; S.prefs.estilo = "";
    sincronizaHogar(); guardar("prefs");
    if(REC_ESTADO!=="listo"){ cargaRecetario(); await new Promise(ok=>{ const t = setInterval(()=>{ if(REC_ESTADO==="listo" || REC_ESTADO==="error"){ clearInterval(t); ok(); } }, 50); }); }
    return {estado: REC_ESTADO, n: RECETARIO ? RECETARIO.recetas.length : 0}; };
  // normalización PROPIA de la prueba (no usa la de la app)
  const nt = t => String(t||"").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const ingN = r => (r.ing||[]).map(i=>{ const c = catPorId(i.ref); return c ? nt(c.n) : ""; });
  window.__lista10i = (oraculo) => { EXP_COMPAT = false; EXP_BUSCA = ""; EXP_MOM = ""; EXP_RAPIDA = false;
    const n0 = Object.assign({}, EXP_MEM_N), t0 = performance.now(); const l = listaExplorar(); const ms = Math.round((performance.now() - t0)*10)/10;
    const n1 = Object.assign({}, EXP_MEM_N), rehechas = {base: n1.base - n0.base, costo: n1.costo - n0.costo, seg: n1.seg - n0.seg};
    let difs = null, ej = null; if(oraculo){ difs = 0; RECETARIO.recetas.forEach(r=>{ const a = JSON.stringify(infoExp(r)), b = JSON.stringify(infoExpDirecto(r)); if(a!==b){ difs++; if(!ej) ej = {id: r.id, memo: a.slice(0, 300), ref: b.slice(0, 300)}; } }); }
    const con = re => l.lista.filter(y=>ingN(y.r).some(n=>re.test(n)));
    const huevo = con(/\bhuevos?\b/), cebolla = con(/\bcebollas?\b/);
    const horno = l.lista.filter(y=>y.x.compat.motivos.some(m=>/^necesita .*horno/.test(m)));
    return {total: RECETARIO.recetas.length, n: l.lista.length, ms, rehechas, difs, ej, tam: {base: EXP_MEM.base.size, costo: EXP_MEM.costo.size, seg: EXP_MEM.seg.size},
      ok: l.lista.filter(y=>y.x.compat.ok).length, huevo: huevo.length, huevoOk: huevo.filter(y=>y.x.compat.ok).length,
      huevoMotivo: l.lista.filter(y=>y.x.compat.motivos.some(m=>/huevo/.test(nt(m)))).length,
      cebolla: cebolla.length, cebollaOk: cebolla.filter(y=>y.x.compat.ok).length,
      horno: horno.length, hornoSinPaso: horno.filter(y=>!/horn|gratin/.test(nt((y.r.pasos||[]).join(" ")))).length, dueno: DUENO}; };
  `;
  const prep = p => p.evaluate(P=>(0,eval)(P), PREP);
  const ev = (pag, f, a) => a===undefined ? pag.evaluate(f) : pag.evaluate(f, a);
  const cero = r => !!r && r.rehechas.base===0 && r.rehechas.costo===0 && r.rehechas.seg===0;
  const acotado = r => !!r && r.tam.base <= r.total && r.tam.costo <= r.total && r.tam.seg <= r.total;
  return {
  async "AUD10I-R14"(nav, base){
    const cs = [], act = {};
    const E = await abre(nav, base); const {pag} = E;
    try{
    await prep(pag);
    await paso(cs, "AUD10I.18a (en frío) se calcula cada receta UNA vez y el resultado es igual a la referencia sin memoria; una segunda lectura no rehace nada", async ()=>{
      const c = await pag.evaluate(async ()=>await __rec10i());
      // auditoría 11 (R22-AUD-13): «UNA vez» se comprueba EXACTO (antes «<= total», que aceptaba 0). La memoria se vacía antes, para
      // que la pasada sea en frío pase lo que pase antes en la página, y cada parte (base, costo, seguridad) debe calcularse total veces.
      const vacia = await ev(pag, ()=>{ for(const k of ["base","costo","seg"]){ EXP_MEM[k].clear(); EXP_MEM_K[k] = ""; } EXP_DEPS = {t: null}; return EXP_MEM.base.size + EXP_MEM.costo.size + EXP_MEM.seg.size; });
      const r1 = await ev(pag, ()=>__lista10i(true)), r2 = await ev(pag, ()=>__lista10i(false)); act.a = {c, vacia, r1, r2};
      return {ok: c.estado==="listo" && c.n >= 1500 && vacia===0 && r1.difs===0 && r1.n===r1.total && r1.rehechas.seg===r1.total && r1.rehechas.base===r1.total && r1.rehechas.costo===r1.total && cero(r2) && acotado(r2), det: {c, vacia, r1, r2}}; });
    await paso(cs, "AUD10I.18b cambios que NO son dependencias (diario, plan, pago, compra, vencimiento, etiqueta de un alimento propio sin cambiar su nombre, precio y oferta propios): 0 recetas rehechas y resultado igual a la referencia", async ()=>{
      const r = await pag.evaluate(()=>{ const out = {};
        __alim({id:"qa10i-a1", nombre:"Galletas QA10I", cat:"Otros", kcal:450, prot:6, carb:70, gras:15, fib:2}); guardar("alimentos");
        out.preparacion = __lista10i(false);   // (el alimento NUEVO sí cambia el vocabulario: se rehace aquí, antes de medir)
        S.registro = S.registro.concat({id:"qa10i-reg", fecha:hoyISO(), franja:"Almuerzo", nombre:"Registro QA10I", kcal:100, prot:3, carb:15, gras:2}); guardar("registro"); out.diario = __lista10i(false);
        S.plan = {}; guardar("plan"); out.plan = __lista10i(false);
        S.prefs.gastos = (S.prefs.gastos||[]).concat({id:"qa10i-g", fecha:hoyISO(), monto:5000, desc:"Pago QA10I"}); guardar("prefs"); out.pago = __lista10i(false);
        S.compras = Object.assign({}, S.compras, {marcados: (S.compras.marcados||[]).concat("qa10i-x")}); guardar("compras"); out.compra = __lista10i(false);
        S.despensa = S.despensa.concat({id:"qa10i-L", nombre:"Arroz QA10I", cantidad:100, unidad:"g", fecha:hoyISO(), compra:hoyISO(), vence:"2027-01-10", lugar:"despensa"}); guardar("despensa"); out.vence = __lista10i(false);
        const a = S.alimentos.find(x=>x.id==="qa10i-a1"); a.ingredientes = "harina de trigo, azúcar, aceite de maravilla"; a.trazas = "puede contener maní"; guardar("alimentos"); out.etiqueta = __lista10i(false);
        __precio("qa10i-a1", 990, 0.2); guardar("precios"); out.precio = __lista10i(false);
        S.precios = S.precios.map(p=>p.alim==="qa10i-a1" ? Object.assign({}, p, {tipo:"oferta", precio:790}) : p); guardar("precios"); out.oferta = __lista10i(true);
        return out; }); act.b = r;
      const ks = ["diario","plan","pago","compra","vence","etiqueta","precio","oferta"];
      return {ok: ks.every(k=>cero(r[k]) && acotado(r[k])) && r.oferta.difs===0, det: Object.fromEntries(Object.entries(r).map(([k, v])=>[k, {rehechas: v.rehechas, ms: v.ms, difs: v.difs, ej: v.ej}]))}; });
    await paso(cs, "AUD10I.18c alergia al huevo del titular, primero SIN guardar y después guardada: la seguridad se rehace, ninguna receta con «huevo» queda compatible y el resultado es igual a la referencia", async ()=>{
      const r = await pag.evaluate(()=>{ S.prefs.alergias = ["huevo"]; const sin = __lista10i(true); guardar("prefs"); const con = __lista10i(true); return {sin, con}; }); act.c = r;
      return {ok: [r.sin, r.con].every(x=>x.difs===0 && x.huevo > 0 && x.huevoOk===0) && r.sin.rehechas.seg > 0 && r.sin.rehechas.base===0 && r.sin.rehechas.costo===0, det: r}; });
    await paso(cs, "AUD10I.18d integrante con «cebolla» excluida: se rehace, ninguna receta con «cebolla» queda compatible y es igual a la referencia", async ()=>{
      const r = await pag.evaluate(()=>{ S.prefs.alergias = []; S.prefs.miembros = [{id:"qa10i-m", nombre:"Integrante QA10I", edad:30, sexo:"F", peso:60, alergias:[], estilo:"", excluye:["cebolla"]}];
        sincronizaHogar(); guardar("prefs"); return __lista10i(true); }); act.d = r;
      return {ok: r.difs===0 && r.rehechas.seg > 0 && r.cebolla > 0 && r.cebollaOk===0 && r.huevoMotivo===0, det: r}; });
    await paso(cs, "AUD10I.18e sin Horno en el equipamiento: se rehace, hay recetas que dicen que lo necesitan y todas hablan del horno en sus pasos; igual a la referencia", async ()=>{
      const r = await pag.evaluate(()=>{ S.prefs.miembros = []; sincronizaHogar(); S.prefs.equipos = __eq10i.filter(x=>x!=="Horno"); guardar("prefs"); const sin = __lista10i(true);
        S.prefs.equipos = __eq10i.slice(); guardar("prefs"); const con = __lista10i(true); return {sin, con}; }); act.e = r;
      return {ok: r.sin.difs===0 && r.sin.rehechas.seg > 0 && r.sin.horno > 0 && r.sin.hornoSinPaso===0 && r.con.difs===0 && r.con.horno===0, det: r}; });
    await paso(cs, "AUD10I.18f vocabulario: con una alergia que la app no reconoce («zorglub») ninguna receta es compatible; al agregar un alimento propio con ese nombre se rehace y vuelven a haber compatibles; igual a la referencia", async ()=>{
      const r = await pag.evaluate(()=>{ S.prefs.alergias = ["zorglub"]; guardar("prefs"); const antes = __lista10i(true);
        __alim({id:"qa10i-z", nombre:"Zorglub QA10I", cat:"Otros", kcal:100, prot:1, carb:20, gras:1, fib:1}); guardar("alimentos"); const despues = __lista10i(true);
        S.prefs.alergias = []; guardar("prefs"); return {antes, despues}; }); act.f = r;
      return {ok: r.antes.difs===0 && r.antes.ok===0 && r.despues.difs===0 && r.despues.rehechas.seg > 0 && r.despues.ok > 0, det: r}; });
    await paso(cs, "AUD10I.18g los filtros (texto, momento, orden, rápidas, «compatibles») no rehacen ninguna receta y filtran lo pedido", async ()=>{
      const r = await pag.evaluate(()=>{ __lista10i(false); const n0 = Object.assign({}, EXP_MEM_N), nt = t => String(t||"").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
        EXP_BUSCA = "cazuela"; const a = listaExplorar().lista; EXP_BUSCA = "";
        EXP_MOM = "postre"; const b = listaExplorar().lista; EXP_MOM = "";
        EXP_ORDEN = "barata"; listaExplorar(); EXP_ORDEN = "proteina"; listaExplorar(); EXP_ORDEN = "destacadas";
        EXP_RAPIDA = true; const c = listaExplorar().lista; EXP_RAPIDA = false; EXP_COMPAT = true; listaExplorar(); EXP_COMPAT = false;
        const n1 = Object.assign({}, EXP_MEM_N);
        return {rehechas: {base: n1.base - n0.base, costo: n1.costo - n0.costo, seg: n1.seg - n0.seg}, cazuela: a.length, cazuelaOk: a.every(y=>nt(y.r.nombre).includes("cazuela")),
          postre: b.length, postreOk: b.every(y=>y.r.momento==="postre"), rapidas: c.length, rapidasOk: c.every(y=>y.x.min!=null && y.x.min <= EXP_MIN_RAPIDA)}; }); act.g = r;
      return {ok: r.rehechas.base===0 && r.rehechas.costo===0 && r.rehechas.seg===0 && r.cazuela > 0 && r.cazuelaOk && r.postre > 0 && r.postreOk && r.rapidas > 0 && r.rapidasOk, det: r}; });
    await paso(cs, "AUD10I.18h importar un respaldo (archivo, ruta real) con alergia al huevo: se rehace, ninguna receta con «huevo» queda compatible; igual a la referencia", async ()=>{
      const resp = await pag.evaluate(()=>{ __lista10i(false); const d = {}; CLAVES.forEach(k=>d[k] = JSON.parse(JSON.stringify(S[k]))); d.prefs.alergias = ["huevo"];
        SUBVISTA = null; ir("perfil"); render(); return JSON.stringify({datos: d}); });
      await pag.setInputFiles("#archivo-import", {name:"respaldo_qa10i.json", mimeType:"application/json", buffer: Buffer.from(resp)});
      await pag.waitForSelector("#cf-si", {timeout:10000}); await pag.click("#cf-si");
      await pag.waitForFunction(()=>(S.prefs.alergias||[]).includes("huevo"), null, {timeout:10000});
      const r = await ev(pag, ()=>__lista10i(true)); act.h = r;
      return {ok: r.difs===0 && r.rehechas.seg > 0 && r.huevo > 0 && r.huevoOk===0, det: r}; });
    await paso(cs, "AUD10I.18i cambio de cuenta: la otra cuenta (sin alergias) no ve ningún motivo «huevo» de la primera y su memoria no guarda más recetas que el recetario; al volver, la alergia vuelve a mandar; igual a la referencia en las dos", async ()=>{
      const r = await pag.evaluate(async ()=>{ const d0 = DUENO; const a = __lista10i(false);
        cambiaDueno("qa10i-cuenta-b"); await new Promise(ok=>setTimeout(ok, 200)); const b = __lista10i(true);
        cambiaDueno(d0); await new Promise(ok=>setTimeout(ok, 200)); const c = __lista10i(true); return {d0, a, b, c}; }); act.i = r;
      return {ok: r.a.huevoOk===0 && r.b.dueno==="qa10i-cuenta-b" && r.b.difs===0 && r.b.huevoMotivo===0 && r.b.rehechas.seg > 0 && acotado(r.b)
        && r.c.dueno===r.d0 && r.c.difs===0 && r.c.huevoOk===0 && r.c.huevoMotivo > 0, det: r}; });
    await paso(cs, "AUD10I.18k pasos editados EN EL MISMO OBJETO de la receta (alergia a leche): sin leche no se contradice; con «Agrega 100 ml de leche.» sí; con «No agregar leche.» no; otra receta con los mismos pasos que la segunda también se contradice", async ()=>{
      const r = await pag.evaluate(async ()=>{ await new Promise(ok=>cargaCatalogo(()=>ok())); S.prefs.alergias = ["leche"]; S.prefs.miembros = []; sincronizaHogar(); guardar("prefs");
        S.alimentos = S.alimentos.filter(a=>a.ref!=="fdc:170393"); const z = desdeCatalogo(catPorId("fdc:170393"));
        const R = {id:"qa10i-k", nombre:"Sopa QA10I", porciones:1, ing:[{alim:z, g:100}], pasos:["Cocina la zanahoria."], franja:["Almuerzo"]};
        S.recetas = S.recetas.filter(x=>x.id!=="qa10i-k").concat(R); guardar("recetas");
        const pa = c => c.motivos.filter(m=>/pasos agregan/.test(m));
        const k1 = pa(compatibilidad(R));
        R.pasos.push("Agrega 100 ml de leche."); guardar("recetas"); const k2 = pa(compatibilidad(R));
        R.pasos[1] = "No agregar leche."; guardar("recetas"); const k3 = pa(compatibilidad(R));
        const k4 = pa(compatibilidad({id:"qa10i-k2", nombre:"Sopa QA10I", porciones:1, ing:[{alim:z, g:100}], pasos:["Cocina la zanahoria.", "Agrega 100 ml de leche."], franja:["Almuerzo"]}));
        S.recetas = S.recetas.filter(x=>x.id!=="qa10i-k"); guardar("recetas"); return {k1, k2, k3, k4}; }); act.k = r;
      const leche = m => m.length===1 && /pasos agregan leche/.test(m[0]);
      return {ok: r.k1.length===0 && leche(r.k2) && r.k3.length===0 && leche(r.k4), det: r}; });
    await paso(cs, "AUD10I.18l nombre de un alimento de la tabla editado EN EL MISMO OBJETO: «Tomate QA10I» no es elaborado; «Salsa de tomate QA10I» sí; de vuelta, no; con variedad «en salsa», sí", async ()=>{
      const r = await pag.evaluate(()=>{ const a = {id:"qa10i-l", nombre:"Tomate QA10I", cat:"Verduras"}; const v = [compuestoTabla(a)];
        a.nombre = "Salsa de tomate QA10I"; v.push(compuestoTabla(a)); a.nombre = "Tomate QA10I"; v.push(compuestoTabla(a)); a.variedad = "en salsa"; v.push(compuestoTabla(a)); return v; }); act.l = r;
      return {ok: JSON.stringify(r)===JSON.stringify([false, true, false, true]), det: r}; });
    await paso(cs, "AUD10I.18m cambio de cuenta: antes del cambio las memorias de textos tienen la receta privada «Receta privada QA10I-A» de esta cuenta; después del cambio, ninguna la tiene (tampoco Explorar guarda resultados de la cuenta anterior)", async ()=>{
      const r = await pag.evaluate(async ()=>{ const d0 = DUENO; await new Promise(ok=>cargaCatalogo(()=>ok())); S.prefs.alergias = ["leche"]; guardar("prefs");
        S.alimentos = S.alimentos.filter(a=>a.ref!=="fdc:170393"); const z = desdeCatalogo(catPorId("fdc:170393")); const al = S.alimentos.find(a=>a.id===z); if(al) al.nombre = "Zanahoria privada QA10I-A";
        const R = {id:"qa10i-m", nombre:"Receta privada QA10I-A", porciones:1, ing:[{alim:z, g:100}], pasos:["Cocina la zanahoria privada.", "Sirve."], franja:["Almuerzo"]};
        S.recetas = S.recetas.filter(x=>x.id!=="qa10i-m").concat(R); guardar("recetas"); guardar("alimentos"); compatibilidad(R); __lista10i(false);
        const tiene = m => Array.from(m.keys()).filter(k=>/privada qa10i-a/i.test(String(k))).length;
        const antes = {pasos: tiene(PASOS_MEMO), ing: tiene(INGW_MEMO), tabla: tiene(COMP_TABLA_MEMO), exp: EXP_MEM.seg.size};
        cambiaDueno("qa10i-cuenta-c"); const justo = {pasos: tiene(PASOS_MEMO), ing: tiene(INGW_MEMO), tabla: tiene(COMP_TABLA_MEMO), expK: EXP_MEM_K.seg, exp: EXP_MEM.seg.size};
        await new Promise(ok=>setTimeout(ok, 200)); const b = __lista10i(true);
        const despues = {pasos: tiene(PASOS_MEMO), ing: tiene(INGW_MEMO), tabla: tiene(COMP_TABLA_MEMO), dueno: DUENO, difs: b.difs};
        cambiaDueno(d0); await new Promise(ok=>setTimeout(ok, 200)); S.recetas = S.recetas.filter(x=>x.id!=="qa10i-m"); guardar("recetas"); return {antes, justo, despues}; }); act.m = r;
      return {ok: r.antes.pasos > 0 && r.antes.ing > 0 && r.antes.exp > 0 && r.justo.pasos===0 && r.justo.ing===0 && r.justo.tabla===0 && r.justo.exp===0
        && r.despues.pasos===0 && r.despues.ing===0 && r.despues.tabla===0 && r.despues.dueno==="qa10i-cuenta-c" && r.despues.difs===0, det: r}; });
    }finally{ await cierra(E); }
    for(const orden of ["AB","BA"]){
      await paso(cs, `AUD10I.18n-${orden} (NEW-05, M95c) palabras de los ingredientes por receta (alergia a leche), evaluando primero ${orden[0]}: «A» lleva «Bebida de espelta QA10I» y sus pasos dicen «Agregar la leche de espelta» → compatible; «B», con los mismos pasos y sin la bebida, se contradice («los pasos agregan leche») → no compatible`, async ()=>{
        const E2 = await abre(nav, base); try{ await prep(E2.pag);
          const r = await ev(E2.pag, o=>{ S.prefs.alergias = ["leche"]; S.prefs.miembros = []; sincronizaHogar(); guardar("prefs");
            S.alimentos = S.alimentos.filter(a=>!/^qa10i-n/.test(a.id)).concat([{id:"qa10i-n-be", nombre:"Bebida de espelta QA10I", cat:"Bebidas", origen:"personal", ingredientes:"espelta, agua", kcal:40, prot:1, carb:7, gras:1, fib:0},
              {id:"qa10i-n-ar", nombre:"Arroz QA10I", cat:"Cereales", kcal:360, prot:7, carb:78, gras:1}]); guardar("alimentos");
            const pasos = ["Cocer el arroz.", "Agregar la leche de espelta y revolver."];
            S.recetas = S.recetas.filter(x=>!/^qa10i-n/.test(x.id)).concat([{id:"qa10i-nA", nombre:"Postre A QA10I", porciones:1, ing:[{alim:"qa10i-n-be", g:200}, {alim:"qa10i-n-ar", g:60}], pasos: pasos.slice(), franja:["Almuerzo"]},
              {id:"qa10i-nB", nombre:"Postre B QA10I", porciones:1, ing:[{alim:"qa10i-n-ar", g:60}], pasos: pasos.slice(), franja:["Almuerzo"]}]); guardar("recetas");
            const out = {}; for(const k of o.split("")){ const c = compatibilidad(receta("qa10i-n" + k)); out[k] = {estado: c.estado, pasos: (c.motivos||[]).filter(m=>/pasos agregan/.test(m))}; }
            return out; }, orden); act["n" + orden] = r;
          return {ok: r.A.estado==="compatible" && r.A.pasos.length===0 && r.B.estado!=="compatible" && r.B.pasos.length===1 && /pasos agregan leche/.test(r.B.pasos[0]) && !(E2.errores||[]).length, det: {r, errores: E2.errores}}; }
        finally{ await cierra(E2); } });
    }
    await paso(cs, "AUD10I.18j sincronización entre dos equipos: A anota alergia al huevo; B, que ya tenía Explorar calculado, la recibe: se rehace, ninguna receta con «huevo» queda compatible en B; igual a la referencia", async ()=>{
      const D = await h.dosEquipos(nav, base); try{ await prep(D.A.pag); await prep(D.B.pag);
        await D.A.pag.evaluate(async ()=>await __rec10i()); await D.B.pag.evaluate(async ()=>await __rec10i());
        await h.ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 2);
        const b0 = await ev(D.B.pag, ()=>__lista10i(false));
        await ev(D.A.pag, ()=>{ S.prefs.alergias = ["huevo"]; guardar("prefs"); });
        await h.ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 2);
        const b1 = await ev(D.B.pag, ()=>({al: S.prefs.alergias.slice(), r: __lista10i(true)})); act.j = {b0, b1};
        return {ok: b0.huevoMotivo===0 && b1.al.includes("huevo") && b1.r.difs===0 && b1.r.rehechas.seg > 0 && b1.r.huevo > 0 && b1.r.huevoOk===0, det: {b0, b1}}; }
      finally{ await cierra(D.A, D.B); } });
    await paso(cs, "AUD10I sin errores de página", async ()=>({ok: !(E.errores||[]).length, det: E.errores}));
    return {checks: cs, actual: act};
  }};
};
