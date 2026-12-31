// AUDITORÍA 10 · BLOQUE A (seguridad alimentaria, R21-AUD-01 … 05). Datos SINTÉTICOS (y la tabla pública de composición).
// Lo esperado sale de la REGLA del propietario, escrito a mano en esta prueba antes de ejecutarla (no se calcula con el código probado):
//  · una revisión de etiqueta vale SOLO para la composición, la identidad y la presentación que se revisaron: otra lista de
//    ingredientes, otros alérgenos o trazas, otra marca, variedad o procedencia, o una oferta cuyo envase no se conoce, no la heredan
//    (en NINGUNA de las 6 rutas); un cambio solo de formato (mayúsculas, espacios, puntuación, orden) no la invalida;
//  · «fresco sin etiqueta» es solo el alimento fresco: una entrada enlazada procesada (deshidratada, sulfitada, en conserva, salsa con
//    queso), un «envasado» verdadero o inválido, o un código local de OTRA tienda no califican;
//  · lo ambiguo no es aprobación: «aceite vegetal», «almidón», un código que no existe, un paréntesis roto, un grupo vacío o unas trazas
//    que no dicen cuáles quedan «desconocido» para la restricción a la que pueden importar; lo explícito («aceite de oliva») no;
//  · una receta cuyos pasos agregan un alérgeno que no está en los ingredientes se contradice: no se aprueba; «no agregar leche» no
//    agrega leche.
// Cada caso negativo tiene su control positivo. Estados: compatible · incompatible · desconocido.
export default h => {
  const {abre, paso, cierra} = h;
  const PREP = String.raw`
  window.__h21 = (o = {}) => { __adulto(); S.prefs.alergias = o.al || []; S.prefs.estilo = ""; S.prefs.disgustos = o.dis || [];
    S.prefs.miembros = o.ex ? [{id:"qa21-m", nombre:"Integrante QA21", edad:35, sexo:"M", peso:60, alergias:[], estilo:"", excluye: o.ex}] : [];
    sincronizaHogar(); guardar("prefs"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); };
  window.__prod21 = (id, o) => { S.alimentos = S.alimentos.filter(z=>z.id!==id && z.id!=="qa21-base").concat([{id:"qa21-base", nombre:"Avena QA21", cat:"Abarrotes", kcal:380, prot:13, carb:60, gras:7, fib:10},
      Object.assign({id, cat:"Abarrotes", kcal:150, prot:3, carb:30, gras:2, fib:1}, o)]);
    guardar("alimentos"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); return alimento(id); };
  window.__rutas21 = (a, x) => { if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); const it = {nombre: a.nombre, cat: a.cat};
    const c = compatibilidad({ing:[{alim:a.id, g:80}], pasos:[]});
    return {directo: !c.estricta, tarjeta: restriccionProductoMenu(it, x)===null, filtro: productoSeguro(a, x),
      compra: precioProductoSeguro(Object.assign({tienda:"Jumbo", alim:a.id, ean: x.ean || null, url: x.url || "", nombreProducto: x.nombre, marca: x.marca || "", tipo:"ref", unidad:"un", cant:1, precio:1990}, fichaPrecio(x)), a),
      ficha: !!productoComoAlimento(it, x).etiquetaOk && evidenciaRevision(productoComoAlimento(it, x)).valida, sustituto: sustitutos("qa21-base", 100).some(o=>o.b.id===a.id)}; };
  window.__conSW = (items, f) => { const prev = SW; SW = {items}; try{ return f(); } finally { SW = prev; if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); } };
  // R21-AUD-01: el producto revisado y una oferta posterior con el mismo código
  window.__base01 = {nombre:"Arroz preparado", ref:"ean:7800000000017", ingredientes:"arroz, leche de coco", trazas:"puede contener soya", marca:"Marca QA21", envase:{cant:500, u:"g"}};
  window.__revisa01 = () => { const a = __prod21("qa21-arroz", JSON.parse(JSON.stringify(__base01))); a.etiquetaOk = revisionEtiqueta(a, ["leche"], []); guardar("alimentos"); return alimento("qa21-arroz"); };
  window.__of01 = o => normalizaProductoSW(Object.assign({tienda:"Jumbo", url:"https://qa21.invalid/a", nombre:"Arroz preparado", marca:"Marca QA21", ingredientes:"arroz, leche de coco", trazas:"puede contener soya", ean:"7800000000017", tam:500, u:"g", precio:1990, disp:1}, o));
  window.__caso01 = o => { __h21({al:["leche"]}); __revisa01(); const x = __of01(o); return __conSW([x], ()=>__rutas21(alimento("qa21-arroz"), x)); };
  /* auditoría 10 (R21-AUD-01, regla e: rutas equivalentes): el producto revisado con DOS registros de precio guardados (500 g en Jumbo y
     2.500 g en Alvi, cada envase con SU revisión legítima, R21-AUD-03 positivo) y la tienda que publica HOY cada oferta con la
     composición que pone la prueba. Rutas: lista de compra (opciones), menú por tienda (TIENDA_SOLO), mayorista (granelDe), receta en la
     lista, semana guardada, plan manual y tarjeta del menú barato. Sin limpiar memorias: cada ruta se llama tal como la usa la app */
  window.__compra01 = hoy => { __h21({al:["leche"]}); __revisa01();
    const g = Object.assign(JSON.parse(JSON.stringify(__base01)), {id:"qa21-arroz-g", cat:"Abarrotes", kcal:150, prot:3, carb:30, gras:2, fib:1, envase:{cant:2500, u:"g"}});
    S.alimentos = S.alimentos.filter(z=>z.id!=="qa21-arroz-g").concat(g); { const ag = alimento("qa21-arroz-g"); ag.etiquetaOk = revisionEtiqueta(ag, ["leche"], []); }
    S.recetas = S.recetas.filter(r=>r.id!=="qa21-rec").concat({id:"qa21-rec", nombre:"Arroz QA21 del día", porciones:1, ing:[{alim:"qa21-arroz", g:120}], pasos:["Calentar."], franja:["Almuerzo"]});
    const GR = {url:"https://qa21.invalid/a-grande", tam:2500, precio:7990, tienda:"Alvi"}, x1 = __of01({}), x2 = __of01(GR);
    const reg = (id, x) => Object.assign({id, alim:"qa21-arroz", tienda:x.tienda, tipo:"ref", precio:x.precio, cant:x.tam/1000, unidad:"kg", merma:0, mermaTipo:"pct", fecha: hoyISO(), oferta:false, origen:"super-web", nota:x.nombre, url:x.url}, fichaPrecio(x));
    S.precios = (S.precios||[]).filter(p=>!/^qa21-p/.test(p.id||"")).concat(reg("qa21-p1", x1), reg("qa21-p2", x2)); guardar("alimentos","recetas","precios");
    const sw = [__of01(hoy), __of01(Object.assign({}, GR, hoy))], plan0 = S.plan;
    try{ return __conSW(sw, ()=>{ const r = {}, pr = (k, f) => { try{ r[k] = f(); }catch(e){ r[k] = "error " + String(e && e.message || e).slice(0, 80); } };
      pr("opciones", ()=>opcionesCompra("qa21-arroz", 500).map(o=>o.tienda + ":" + (o.precio && o.precio.id)).sort());
      pr("porTienda", ()=>{ TIENDA_SOLO = "Jumbo"; try{ return opcionesCompra("qa21-arroz", 500).map(o=>o.tienda); } finally { TIENDA_SOLO = null; } });
      pr("mayorista", ()=>{ const gr = granelDe("qa21-arroz", 500); return gr && gr.grande ? gr.grande.store : null; });
      pr("lista", ()=>{ S.plan = {"0|Almuerzo": {rec:"qa21-rec", porciones:1}}; guardar("plan"); return "qa21-arroz" in ingredientesSemana(); });
      pr("semanaGuardada", ()=>filtraPlanSeguro({"1|Almuerzo": {rec:"qa21-rec", porciones:1}}, "semana guardada").bloqueadas.length===0);
      pr("planManual", ()=>puedeEntrarAlPlan("qa21-rec").ok);
      pr("barato", ()=>restriccionProductoMenu({k:"qa21", nombre:"Arroz preparado", cat:"Abarrotes"}, sw[0])===null);
      return r; }); }
    finally { S.plan = plan0; S.precios = S.precios.filter(p=>!/^qa21-p/.test(p.id||"")); guardar("plan","precios"); } };
  // R21-AUD-03: mismo código, ofertas con distinta presentación
  window.__mk03 = (id, cant) => { const a = __prod21(id, {nombre:"Galletas QA21 de avena", marca:"Marca QA21", ref:"ean:7800000000024", envase:{cant, u:"g"}, ingredientes:"avena, azúcar, harina de trigo"});
    a.etiquetaOk = revisionEtiqueta(a, ["maní"], []); guardar("alimentos"); return alimento(id); };
  window.__of03 = o => normalizaProductoSW(Object.assign({tienda:"Jumbo", url:"https://qa21.invalid/a", nombre:"Galletas QA21 de avena", marca:"Marca QA21", ean:"7800000000024", precio:1990, tam:500, u:"g", disp:1}, o));
  window.__oferta03 = (a, x) => { const p = productoComoAlimento({nombre:a.nombre, cat:a.cat}, x), r = __rutas21(a, x);
    return {envase: p.envase || null, etiquetaOk: !!p.etiquetaOk, tarjeta: r.tarjeta, filtro: r.filtro, compra: r.compra, ficha: r.ficha}; };
  // R21-AUD-04: un producto REVISADO para la alergia del hogar, con la lista que pone la prueba
  window.__p04 = (al, o) => { __h21({al}); const a = __prod21("qa21-p4", Object.assign({nombre:"Producto QA21", marca:"Marca QA21", ref:"ean:7800000000031", envase:{cant:200, u:"g"}}, o));
    a.etiquetaOk = revisionEtiqueta(a, al, []); guardar("alimentos"); const c = compatibilidad({ing:[{alim:"qa21-p4", g:50}], pasos:[]}); return {estado: c.estado, motivos: c.motivosEstrictos.map(x=>sinTildes(x))}; };
  // una preparación PROPIA (sin etiqueta) con la lista que pone la prueba
  window.__pp21 = (al, ing) => { __h21({al}); S.alimentos = S.alimentos.filter(z=>z.id!=="qa21-pp").concat({id:"qa21-pp", nombre:"Preparación QA21", origen:"personal", ingredientes: ing, cat:"Otros", kcal:150, prot:5, carb:20, gras:5, fib:1});
    guardar("alimentos"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); const c = compatibilidad({ing:[{alim:"qa21-pp", g:80}], pasos:[]}); return {estado: c.estado, motivos: c.motivosEstrictos.map(x=>sinTildes(x))}; };
  window.__est = c => ({estado: c.estado, motivos: c.motivosEstrictos.map(x=>sinTildes(x))});
  `;
  const corre = (pag, fn) => pag.evaluate(async ([P, f])=>{ (0,eval)(P); return await (0,eval)("(" + f + ")")(); }, [PREP, String(fn)]);
  const J = JSON.stringify, sinT = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const RUTAS = ["directo","tarjeta","filtro","compra","ficha","sustituto"], OFERTA = ["tarjeta","filtro","compra","ficha"];
  const enTodas = (r, v, ks = RUTAS) => !!r && typeof r==="object" && ks.every(k=>r[k]===v);
  const comp = r => !!r && r.estado==="compatible" && Array.isArray(r.motivos) && r.motivos.length===0;
  const desc = (r, x) => !!r && r.estado==="desconocido" && Array.isArray(r.motivos) && r.motivos.length > 0 && !r.motivos.some(m=>/^(?:contiene|tiene|no es) /.test(m)) && (!x || r.motivos.some(m=>m.includes(sinT(x))));
  const inc = (r, x) => !!r && r.estado==="incompatible" && Array.isArray(r.motivos) && r.motivos.some(m=>/^(?:contiene|tiene) /.test(m) && m.includes(sinT(x)));
  const todos = (o, f) => !!o && typeof o==="object" && Object.keys(o).length > 0 && Object.values(o).every(f);
  return {
  async "AUD10A-R14"(nav, base){
    const E = await abre(nav, base); const {pag} = E; const cs = [];
    const caso = async (nombre, fn, f) => paso(cs, nombre, async ()=>{ const r = await corre(pag, fn); return {ok: !!f(r), det: r}; });
    try{
    // ── R21-AUD-01 · revisión antigua frente a otra composición ──
    await caso("AUD10.A1a revisado «arroz, leche de coco»; la tienda publica hoy con el MISMO código «arroz, leche» y «contiene leche» (alergia a leche): ninguna de las 6 rutas lo ofrece. Control: la misma composición con otro formato («Ingredientes: ARROZ; Leche de coco.») se ofrece en las 6",
      `()=>({neg: __caso01({ingredientes:"arroz, leche", alerg:"contiene leche"}), pos: __caso01({ingredientes:"Ingredientes:  ARROZ ;  Leche de   coco."})})`,
      r=>enTodas(r.neg, false) && enTodas(r.pos, true));
    await caso("AUD10.A1b cada campo por separado: otras trazas, un ingrediente nuevo, uno menos, «sin soya» contra «puede contener soya», «sin X» y «puede contener X» a la vez, otra marca, otra variedad, otra procedencia y una declaración «sin» nueva: ninguna ruta reutiliza la revisión",
      `()=>({trazas: __caso01({trazas:"puede contener soya, sésamo"}), nuevo: __caso01({ingredientes:"arroz, leche de coco, sal"}), menos: __caso01({ingredientes:"arroz"}),
        contra: __caso01({alerg:"sin soya"}), interna: __caso01({alerg:"sin sesamo", trazas:"puede contener soya, sesamo"}), marca: __caso01({marca:"Otra Marca"}),
        variedad: __caso01({variedad:"con queso"}), procedencia: __caso01({procedencia:"Tailandia"}), sinNuevo: __caso01({alerg:"sin gluten"})})`,
      r=>Object.keys(r).length===9 && todos(r, x=>enTodas(x, false)));
    await caso("AUD10.A1c controles: otro orden de la lista, las trazas en mayúsculas con punto final, lo mismo publicado y una oferta que NO publica las trazas (ausencia ≠ «sin»): la revisión sigue valiendo en las 6 rutas",
      `()=>({orden: __caso01({ingredientes:"leche de coco, arroz"}), mayus: __caso01({trazas:"PUEDE CONTENER SOYA."}), igual: __caso01({}), ausencia: __caso01({trazas:null})})`,
      r=>Object.keys(r).length===4 && todos(r, x=>enTodas(x, true)));
    await caso("AUD10.A1d misma identificación con DOS ofertas incompatibles (una igual a la revisada y otra «arroz, leche»): ninguna de las dos hereda la revisión. Control: solo la oferta igual → sí",
      `()=>{ __h21({al:["leche"]}); __revisa01(); const x1 = __of01({}), x2 = __of01({url:"https://qa21.invalid/b", ingredientes:"arroz, leche", alerg:"contiene leche"});
        const dos = __conSW([x1, x2], ()=>({x1: __rutas21(alimento("qa21-arroz"), x1), x2: __rutas21(alimento("qa21-arroz"), x2)})); const uno = __conSW([x1], ()=>__rutas21(alimento("qa21-arroz"), x1)); return {dos, uno}; }`,
      r=>enTodas(r.dos.x1, false) && enTodas(r.dos.x2, false) && enTodas(r.uno, true));
    await caso("AUD10.A1e registro de precio GUARDADO con la composición antigua y la tienda que publica hoy la nueva: la compra no se ofrece y la ficha no mezcla los dos textos (quedan como dos versiones en conflicto). Control: sin publicación de hoy, el registro guardado sigue valiendo",
      `()=>{ __h21({al:["leche"]}); __revisa01(); const hoy = __of01({ingredientes:"arroz, leche", alerg:"contiene leche"});
        const p = Object.assign({tienda:"Jumbo", alim:"qa21-arroz", ean:"7800000000017", url:"https://qa21.invalid/a", nombreProducto:"Arroz preparado", marca:"Marca QA21", tipo:"ref", unidad:"un", cant:1, precio:1990}, fichaPrecio(__of01({})));
        const conHoy = __conSW([hoy], ()=>{ const u = uneFichas(hoy, {ingredientes: p.ingredientes, alerg: p.alerg, trazas: p.trazas}), f = fichaSeguridad(fichaPublicada(u), null, "Arroz");
          return {compra: precioProductoSeguro(p, alimento("qa21-arroz")), ingUnido: u.ingredientes, conflicto: !!f.composicionConflicto, versiones: (f.composicionConflicto && f.composicionConflicto.valores || []).map(v=>v.v && v.v.ingredientes)}; });
        const sinHoy = __conSW([], ()=>precioProductoSeguro(p, alimento("qa21-arroz"))); return {conHoy, sinHoy}; }`,
      r=>r.conHoy.compra===false && r.conHoy.ingUnido==="arroz, leche" && r.conHoy.conflicto===true && r.conHoy.versiones.includes("arroz, leche") && r.conHoy.versiones.includes("arroz, leche de coco") && r.sinHoy===true);
    await caso("AUD10.A1f restauración: el alimento revisado vuelve de un respaldo (copia JSON de S.alimentos) y la tienda publica la composición nueva: ninguna ruta reutiliza la revisión restaurada. Control: con la composición revisada, sí",
      `()=>{ __h21({al:["leche"]}); __revisa01(); const copia = JSON.parse(JSON.stringify(S.alimentos)); S.alimentos = copia; guardar("alimentos");
        const xn = __of01({ingredientes:"arroz, leche", alerg:"contiene leche"}), xi = __of01({});
        return {neg: __conSW([xn], ()=>__rutas21(alimento("qa21-arroz"), xn)), pos: __conSW([xi], ()=>__rutas21(alimento("qa21-arroz"), xi))}; }`,
      r=>enTodas(r.neg, false) && enTodas(r.pos, true));
    /* auditoría 10 · R21-AUD-17 (mutante M78 sobreviviente): A1a–A1f miran si las rutas OFRECEN el producto, y eso sale «no» también
       cuando la ficha temporal olvida la composición nueva (la revisión deja de valer por otra razón). Lo esperado, escrito a mano
       antes de correr: la ficha temporal de la oferta (lo que ve la persona y lo que evalúa la seguridad) lleva la composición
       PUBLICADA hoy junto a la revisada, como dos versiones en conflicto; no es compatible y el motivo nombra el alérgeno publicado. */
    await caso("AUD10.A1g (M78) la ficha temporal de la oferta lleva la composición PUBLICADA hoy junto a la revisada (dos versiones en conflicto): alergia a leche y la tienda publica «arroz, leche» / «contiene leche» → la ficha trae esa versión, no es compatible y el motivo nombra la leche; alergia al sésamo y trazas nuevas «puede contener soya, sésamo» → la ficha trae esas trazas, no es compatible y el motivo nombra el sésamo. Control: la oferta igual a la revisada → ficha con la revisión, sin conflicto y compatible",
      `()=>{ const ficha = (al, o) => { __h21({al}); __revisa01(); const x = __of01(o), it = {nombre:"Arroz preparado", cat:"Abarrotes"};
          return __conSW([x], ()=>{ const p = productoComoAlimento(it, x), s = seguridadDe(p), cc = p.composicionConflicto;
            return {etiquetaOk: !!p.etiquetaOk, conflicto: !!cc, versiones: (cc && cc.valores || []).map(v=>({ing: v.v ? v.v.ingredientes : null, alerg: v.v ? v.v.alerg : null, trazas: v.v ? v.v.trazas : null})),
              estado: s.estado, motivos: s.motivos}; }); };
        return {leche: ficha(["leche"], {ingredientes:"arroz, leche", alerg:"contiene leche"}), sesamo: ficha(["sésamo"], {trazas:"puede contener soya, sésamo"}), control: ficha(["leche"], {})}; }`,
      r=>{ const st = t => String(t||"").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
        const L = r.leche, Z = r.sesamo, C = r.control;
        return !L.etiquetaOk && L.conflicto && L.versiones.some(v=>v.ing==="arroz, leche" && v.alerg==="contiene leche") && L.versiones.some(v=>v.ing==="arroz, leche de coco")
          && L.estado!=="compatible" && L.motivos.some(m=>/\bleche\b(?! de coco)/.test(st(m)))
          && !Z.etiquetaOk && Z.conflicto && Z.versiones.some(v=>/sesamo/.test(st(v.trazas))) && Z.versiones.some(v=>st(v.trazas)==="puede contener soya")
          && Z.estado!=="compatible" && Z.motivos.some(m=>/sesamo/.test(st(m)))
          && C.etiquetaOk && !C.conflicto && C.estado==="compatible"; });
    /* auditoría 10 (R21-AUD-01, regla e): las rutas de COMPRA que faltaban. Esperado a mano, escrito antes de correr: con la publicación
       de hoy «arroz, leche» / «contiene leche» (alergia a leche) ninguna ofrece el producto: sin opciones de compra, sin opción en el menú
       de Jumbo, sin recomendación de mayorista, la receta fuera de la lista, bloqueada en la semana guardada y en el plan manual, y la
       tarjeta del menú barato con motivo. Control: la publicación igual a la revisada → Jumbo 500 g y Alvi 2.500 g ofrecidos, Jumbo en
       su menú, mayorista = Alvi, y las otras rutas lo usan */
    await caso("AUD10.A1h rutas de compra con la composición publicada hoy distinta de la revisada (alergia a leche): lista de compra, menú por tienda, mayorista, receta en la lista, semana guardada, plan manual y menú barato no ofrecen el producto. Control: la misma composición → Jumbo 500 g y Alvi 2.500 g (cada envase con su revisión) se ofrecen y el mayorista recomienda Alvi",
      `()=>({neg: __compra01({ingredientes:"arroz, leche", alerg:"contiene leche"}), pos: __compra01({})})`,
      r=>{ const N = r.neg, P = r.pos;
        return Array.isArray(N.opciones) && N.opciones.length===0 && Array.isArray(N.porTienda) && N.porTienda.length===0 && N.mayorista===null
          && N.lista===false && N.semanaGuardada===false && N.planManual===false && N.barato===false
          && J(P.opciones)===J(["Alvi:qa21-p2","Jumbo:qa21-p1"]) && J(P.porTienda)===J(["Jumbo"]) && P.mayorista==="Alvi"
          && P.lista===true && P.semanaGuardada===true && P.planManual===true && P.barato===true; });
    /* auditoría 10 (R21-AUD-01, regla e): SINCRONIZACIÓN. La revisión se hace en el equipo A y llega al B por la cuenta compartida; el B
       ve en la tienda la composición nueva. Esperado a mano: en B la revisión llegó, pero ninguna de las 6 rutas la reutiliza; control: con
       la composición revisada, las 6 rutas la usan en B */
    await paso(cs, "AUD10.A1i sincronización: el equipo A revisa «arroz, leche de coco» y la revisión llega al B; en el B la tienda publica hoy «arroz, leche» / «contiene leche»: ninguna de las 6 rutas del B la reutiliza. Control: con la composición revisada, las 6 rutas del B la usan", async ()=>{
      const D = await h.dosEquipos(nav, base); try{
        const a = await corre(D.A.pag, `()=>{ __h21({al:["leche"]}); __revisa01(); return {revisada: !!alimento("qa21-arroz").etiquetaOk}; }`);
        await h.ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag]);
        const b = await corre(D.B.pag, `()=>{ const al = alimento("qa21-arroz"), xn = __of01({ingredientes:"arroz, leche", alerg:"contiene leche"}), xi = __of01({});
          return {llego: !!(al && al.etiquetaOk), alergias: (S.prefs.alergias||[]).slice(), neg: __conSW([xn], ()=>__rutas21(alimento("qa21-arroz"), xn)), pos: __conSW([xi], ()=>__rutas21(alimento("qa21-arroz"), xi))}; }`);
        const err = D.A.errores.concat(D.B.errores);
        return {ok: a.revisada && b.llego && b.alergias.includes("leche") && enTodas(b.neg, false) && enTodas(b.pos, true) && !err.length, det: {a, b, errores: err.slice(0, 3)}};
      } finally { await cierra(D.A, D.B); } });
    // ── R21-AUD-02 · fresco sin etiqueta ──
    await caso("AUD10.A2a los tres casos del mandato no son «fresco sin etiqueta» (damascos enlazados a «deshidratado, sulfitado», tomate a «salsa con hierbas y queso», zanahoria con envasado:\"true\"). Control: zanahoria cruda, código 117, en su tienda",
      `async ()=>{ await new Promise(ok=>cargaCatalogo(()=>ok())); const F = o => frescoSinEtiqueta(Object.assign({tienda:"Jumbo"}, o));
        return {dam: F({al:"fdc:173941", nombre:"Damascos granel", ean:"2000000000011"}), tom: F({al:"fdc:170057", nombre:"Tomate granel", ean:"2000000000011"}),
          zan: F({al:"fdc:170393", nombre:"Zanahorias granel", ean:"117", envasado:"true"}), ctl: F({al:"fdc:170393", nombre:"Zanahorias granel", ean:"117"})}; }`,
      r=>r.dam===false && r.tom===false && r.zan===false && r.ctl===true);
    await caso("AUD10.A2b «envasado» leído en un solo lugar: true, \"true\", \"Sí\", 1, un valor inválido («quizás») o un objeto impiden la excepción; false, \"false\", \"no\" y null no la impiden",
      `async ()=>{ await new Promise(ok=>cargaCatalogo(()=>ok())); const z = v => frescoSinEtiqueta({tienda:"Jumbo", al:"fdc:170393", nombre:"Zanahorias granel", ean:"117", envasado:v});
        return {neg: [true, "true", "Sí", 1, "quizás", {v:1}].map(z), pos: [false, "false", "no", null].map(z)}; }`,
      r=>r.neg.length===6 && r.neg.every(x=>x===false) && r.pos.length===4 && r.pos.every(x=>x===true));
    await caso("AUD10.A2c nombres preparados con un enlace a zanahoria cruda (ensalada preparada, con aderezo, con aditivos, marinadas): no califican",
      `async ()=>{ await new Promise(ok=>cargaCatalogo(()=>ok())); const F = nombre => frescoSinEtiqueta({tienda:"Jumbo", al:"fdc:170393", nombre, ean:"118"});
        return ["Ensalada preparada de zanahoria", "Zanahoria rallada con aderezo", "Zanahoria granel con aditivos", "Zanahorias marinadas"].map(F); }`,
      r=>Array.isArray(r) && r.length===4 && r.every(x=>x===false));
    await caso("AUD10.A2d un código LOCAL identifica solo dentro de su tienda: el 117 de Jumbo y el de Lider son distintos, un código de fábrica es el mismo en las dos, y la revisión del 117 de Jumbo NO vale para el 117 de Lider (control: sí para el de Jumbo)",
      `()=>{ __h21({al:["maní"]}); S.alimentos = S.alimentos.filter(z=>!/^ean:117/.test(z.ref||""));
        const xJ = normalizaProductoSW({tienda:"Jumbo", url:"https://qa21.invalid/j", nombre:"Producto local QA21", marca:"Marca QA21", ean:"117", precio:990, tam:300, u:"g", disp:1});
        const xL = normalizaProductoSW({tienda:"Lider", url:"https://qa21.invalid/l", nombre:"Producto local QA21", marca:"Marca QA21", ean:"117", precio:990, tam:300, u:"g", disp:1});
        const it = {nombre:"Producto local QA21", cat:"Abarrotes"}, ref = x => __conSW([x], ()=>productoComoAlimento(it, x).ref);   // la identidad que usa la app (sin funciones nuevas)
        const a = __prod21("qa21-local", {nombre:"Producto local QA21", marca:"Marca QA21", ref: ref(xJ), envase:{cant:300, u:"g"}, ingredientes:"avena"}); a.etiquetaOk = revisionEtiqueta(a, ["maní"], []); guardar("alimentos");
        const r = __conSW([xJ, xL], ()=>({j: !!productoComoAlimento(it, xJ).etiquetaOk, l: !!productoComoAlimento(it, xL).etiquetaOk}));
        const g = t => normalizaProductoSW({tienda:t, url:"https://qa21.invalid/g" + t, nombre:"Producto local QA21", marca:"Marca QA21", ean:"7800000000017", precio:990, tam:300, u:"g", disp:1});
        return Object.assign(r, {refJ: ref(xJ), refL: ref(xL), gtin: [ref(g("Jumbo")), ref(g("Lider"))]}); }`,
      r=>r.j===true && r.l===false && r.refJ!==r.refL && r.gtin[0]==="ean:7800000000017" && r.gtin[1]==="ean:7800000000017");
    await caso("AUD10.A2e regresión de productos simples (entradas elegidas a mano): crudos (zanahoria, lechuga, manzana fuji con piel, kiwi pelado, nectarines, arvejas germinadas) siguen calificando; conservados o transformados (damascos sulfitados, piña en almíbar, ciruela seca, pasas, plátano frito, harina de papa, champiñones salteados) no",
      `async ()=>{ await new Promise(ok=>cargaCatalogo(()=>ok())); const F = id => { const c = catPorId(id); return c ? frescoSinEtiqueta({tienda:"Jumbo", al:id, nombre: String(c.n).split(",")[0] + " granel"}) : "sin catálogo"; };
        return {si: ["fdc:170393","fdc:169247","fdc:1750340","fdc:2710831","fdc:327357","fdc:170422"].map(F), no: ["fdc:173941","fdc:169127","fdc:168162","fdc:168166","fdc:168199","fdc:2261422","fdc:169253"].map(F)}; }`,
      r=>r.si.length===6 && r.si.every(x=>x===true) && r.no.length===7 && r.no.every(x=>x===false));
    // ── R21-AUD-03 · presentación de la oferta elegida ──
    await caso("AUD10.A3a mismo código: A 500 g revisada y B sin tamaño (tam:null). Elegir B: su ficha queda SIN envase y sin la revisión, y ninguna ruta de oferta la recomienda. Control: A sí, en las 4",
      `()=>{ __h21({al:["maní"]}); const a = __mk03("qa21-galleta", 500), A = __of03({}), B = __of03({url:"https://qa21.invalid/b", tam:null, u:null}); return __conSW([A, B], ()=>({A: __oferta03(a, A), B: __oferta03(a, B)})); }`,
      r=>r.B.envase===null && r.B.etiquetaOk===false && enTodas(r.B, false, OFERTA) && r.A.envase && r.A.envase.cant===500 && r.A.etiquetaOk===true && enTodas(r.A, true, OFERTA));
    await caso("AUD10.A3b B 1.500 g sin revisión, B en otra tienda sin tamaño, y una revisión importada sin procedencia: no se recomiendan. Control: el mismo código de fábrica de 500 g en otra tienda sí (mismo producto)",
      `()=>{ __h21({al:["maní"]}); let a = __mk03("qa21-galleta", 500); const A = __of03({});
        const b15 = __conSW([A, __of03({url:"https://qa21.invalid/b", tam:1500})], ()=>__oferta03(a, __of03({url:"https://qa21.invalid/b", tam:1500})));
        const otraT = __of03({tienda:"Lider", url:"https://qa21.invalid/l", tam:null, u:null}), otraTienda = __conSW([A, otraT], ()=>__oferta03(a, otraT));
        const igualL = __of03({tienda:"Lider", url:"https://qa21.invalid/l"}), mismaOtra = __conSW([A, igualL], ()=>__oferta03(a, igualL));
        a.etiquetaOk = {alergias:["maní"], restricciones:[], fecha:"2026-12-01", presentacion:{cant:500, u:"g"}}; guardar("alimentos"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
        const importada = __conSW([A], ()=>__oferta03(alimento("qa21-galleta"), A)); return {b15, otraTienda, importada, mismaOtra}; }`,
      r=>enTodas(r.b15, false, OFERTA) && enTodas(r.otraTienda, false, OFERTA) && r.otraTienda.envase===null && enTodas(r.importada, false, OFERTA) && enTodas(r.mismaOtra, true, OFERTA));
    await caso("AUD10.A3c dos registros con el mismo código: el de 500 g y el de 1.500 g, cada uno con SU revisión. Se usa el registro de la oferta elegida (no el primero con ese código): A y B se recomiendan",
      `()=>{ __h21({al:["maní"]}); const a = __mk03("qa21-galleta", 500); S.alimentos = S.alimentos.filter(z=>z.id!=="qa21-galleta-15");
        S.alimentos.push(Object.assign(JSON.parse(JSON.stringify(a)), {id:"qa21-galleta-15", envase:{cant:1500, u:"g"}})); const b = alimento("qa21-galleta-15"); b.etiquetaOk = revisionEtiqueta(b, ["maní"], []); guardar("alimentos");
        const A = __of03({}), B = __of03({url:"https://qa21.invalid/b", tam:1500});
        const r = __conSW([A, B], ()=>({A: __oferta03(alimento("qa21-galleta"), A), B: __oferta03(alimento("qa21-galleta-15"), B)})); S.alimentos = S.alimentos.filter(z=>z.id!=="qa21-galleta-15"); guardar("alimentos"); return r; }`,
      r=>enTodas(r.A, true, OFERTA) && enTodas(r.B, true, OFERTA) && r.B.envase && r.B.envase.cant===1500);
    // ── R21-AUD-04 · listas ambiguas y anidadas ──
    await caso("AUD10.A4a listas que NO son completas (con variantes de ortografía, espacios, puntuación y profundidad): aceite vegetal, aceite a secas, almidón, fécula, proteína vegetal, códigos que no existen, paréntesis cruzados o sin cerrar, grupos vacíos",
      `()=>Object.fromEntries(["arroz, aceite vegetal", "arroz , aceite  vegetal.", "ARROZ, ACEITE VEGETAL", "arroz; aceite vegetal", "arroz, aceites vegetales", "arroz, aceite", "arroz, almidón", "arroz, fécula",
        "arroz, proteína vegetal", "arroz, E9999", "arroz, e-9999", "arroz, INS 9999", "arroz, salsa (tomate]", "arroz, salsa [tomate)", "arroz, salsa (tomate", "arroz, salsa (tomate) ()", "arroz, salsa ( )",
        "arroz, mezcla (avena, (pasas]))", "arroz, mezcla (avena, ( ))"].map(t=>[t, listaIngredientes(t).ok]))`,
      r=>Object.keys(r).length===19 && Object.values(r).every(x=>x===false));
    await caso("AUD10.A4b controles: lo explícito y bien anidado sí es una lista completa (aceite de oliva, «salsa (tomate, sal)» con (), [] o {}, E330, dos niveles, almidón de maíz)",
      `()=>Object.fromEntries(["arroz, aceite de oliva", "salsa (tomate, sal)", "arroz, salsa [tomate, sal]", "arroz, salsa {tomate, sal}", "mezcla (avena, pasas)", "arroz, E330", "arroz, mezcla (avena, (pasas))",
        "arroz, salsa (tomate (natural), sal)", "arroz, almidón de maíz"].map(t=>[t, listaIngredientes(t).ok]))`,
      r=>Object.keys(r).length===9 && Object.values(r).every(x=>x===true));
    await caso("AUD10.A4c pasas DENTRO de un ingrediente («mezcla (avena, pasas)», con [], a dos niveles, sin espacios o en mayúsculas) son un ingrediente abierto como «avena, pasas»; una lista ilegible también. Control: «avena» no",
      `()=>({si: ["mezcla (avena, pasas)", "mezcla [avena, pasas]", "cereal (mezcla (avena, pasas))", "avena, pasas", "mezcla(avena,pasas)", "MEZCLA ( AVENA , PASAS )", "mezcla (avena, (pasas]"].map(t=>enIngredienteAbierto({ingredientes:t}, ["pasas"])),
        no: enIngredienteAbierto({ingredientes:"avena"}, ["pasas"])})`,
      r=>r.si.length===7 && r.si.every(x=>x===true) && r.no===false);
    await caso("AUD10.A4d producto REVISADO con lista ambigua para la restricción a la que importa: «aceite vegetal» (soya), «almidón» (gluten), «frutos secos» (nueces), «mariscos» (camarón), trazas «alérgenos» (maní), «cereales» (gluten) y «frutos secos» (almendra): desconocido. Controles: aceite de oliva (soya), almidón de maíz (gluten), «frutos secos» con alergia a frutos secos (contiene). Preparación PROPIA «avena, azúcar, aceite» (maní): desconocido; con «aceite de maravilla», o con alergia al trigo (el aceite no le importa), compatible",
      `()=>({acV: __p04(["soya"], {ingredientes:"arroz, aceite vegetal"}), alm: __p04(["gluten"], {ingredientes:"arroz, almidón"}), fsN: __p04(["nueces"], {ingredientes:"avena, frutos secos"}),
        mar: __p04(["camarón"], {ingredientes:"arroz, mariscos"}), trA: __p04(["maní"], {ingredientes:"avena, azúcar", trazas:"puede contener alérgenos"}), trC: __p04(["gluten"], {ingredientes:"arroz, azúcar", trazas:"puede contener cereales"}),
        trF: __p04(["almendra"], {ingredientes:"arroz, azúcar", trazas:"puede contener frutos secos"}),
        casA: __pp21(["maní"], "avena, azúcar, aceite"), casM: __pp21(["maní"], "avena, azúcar, aceite de maravilla"), casT: __pp21(["trigo"], "avena, azúcar, aceite"),
        acO: __p04(["soya"], {ingredientes:"arroz, aceite de oliva"}), almM: __p04(["gluten"], {ingredientes:"arroz, almidón de maíz"}), fsG: __p04(["frutos secos"], {ingredientes:"avena, frutos secos"})})`,
      r=>desc(r.acV, "soya") && desc(r.alm, "gluten") && desc(r.fsN, "nueces") && desc(r.mar, "camar") && desc(r.trA, "mani") && desc(r.trC, "gluten") && desc(r.trF, "almendra")
        && desc(r.casA, "aceite") && comp(r.casM) && comp(r.casT) && comp(r.acO) && comp(r.almM) && inc(r.fsG, "frutos secos"));
    await caso("AUD10.A4e producto REVISADO con lista ilegible (corchetes cruzados, grupo vacío, «E9999» o «E-9999») y alergia a leche: desconocido (no es inocuo ni un alérgeno confirmado). Controles: E330 compatible; sulfitos: E220 y metabisulfito de sodio contienen sulfitos",
      `()=>({cor: __p04(["leche"], {ingredientes:"arroz, salsa (tomate]"}), vac: __p04(["leche"], {ingredientes:"arroz, salsa (tomate) ()"}), e9: __p04(["leche"], {ingredientes:"arroz, E9999"}), e9g: __p04(["leche"], {ingredientes:"arroz, E-9999"}),
        e330: __p04(["leche"], {ingredientes:"arroz, E330"}), e220: __p04(["sulfitos"], {ingredientes:"uva, E220"}), meta: __p04(["sulfitos"], {ingredientes:"uva, metabisulfito de sodio"}), sal: __p04(["sulfitos"], {ingredientes:"avena, sal"})})`,
      r=>desc(r.cor) && desc(r.vac) && desc(r.e9, "e9999") && desc(r.e9g, "e9999") && comp(r.e330) && inc(r.e220, "sulfitos") && inc(r.meta, "sulfitos") && comp(r.sal));
    // ── R21-AUD-05 · pasos que agregan un alérgeno ──
    await caso("AUD10.A5a «Crema de zanahoria» (zanahoria) cuyos pasos dicen «Agrega 100 ml de leche.», y la misma sin ingredientes con «Agrega leche» (alergia a leche): ninguna se aprueba y el motivo dice que los pasos agregan leche; la sin ingredientes dice además que no tiene ingredientes",
      `async ()=>{ await new Promise(ok=>cargaCatalogo(()=>ok())); __h21({al:["leche"]}); S.alimentos = S.alimentos.filter(a=>a.ref!=="fdc:170393"); const z = desdeCatalogo(catPorId("fdc:170393"));
        return {c1: __est(compatibilidad({nombre:"Crema de zanahoria", ing:[{alim:z, g:100}], pasos:["Cocina la zanahoria.","Agrega 100 ml de leche."]})), c2: __est(compatibilidad({nombre:"Crema de zanahoria", ing:[], pasos:["Agrega leche"]}))}; }`,
      r=>desc(r.c1, "pasos agregan leche") && desc(r.c2, "pasos agregan leche") && r.c2.motivos.some(m=>m.includes("sin ingredientes")));
    await caso("AUD10.A5b variantes de los pasos: «Añade leche al final», «Sirve con queso rallado» (leche) y «Agrega 1 huevo batido» (huevo) no se aprueban. Controles: «No agregar leche», «Cocina la zanahoria con agua» y «Cocina sin leche» se aprueban",
      `async ()=>{ await new Promise(ok=>cargaCatalogo(()=>ok())); S.alimentos = S.alimentos.filter(a=>a.ref!=="fdc:170393"); const z = desdeCatalogo(catPorId("fdc:170393"));
        const R = (al, p) => { __h21({al}); return __est(compatibilidad({nombre:"Sopa QA21", ing:[{alim:z, g:100}], pasos:["Cocina la zanahoria.", p]})); };
        return {anade: R(["leche"], "Añade leche al final."), queso: R(["leche"], "Sirve con queso rallado."), huevo: R(["huevo"], "Agrega 1 huevo batido."),
          noAgr: R(["leche"], "No agregar leche."), agua: R(["leche"], "Cocina la zanahoria con agua."), sinL: R(["leche"], "Cocina sin leche.")}; }`,
      r=>desc(r.anade, "leche") && desc(r.queso, "leche") && desc(r.huevo, "huevo") && comp(r.noAgr) && comp(r.agua) && comp(r.sinL));
    await caso("AUD10.A5c recetario (sin reescribirlo): «Crema de lentejas rojas y zanahoria» y «Crema de zanahoria y naranja» siguen aprobadas con alergia a leche; una receta post-entreno cuyos pasos ofrecen «fideos … o cuscús» no se aprueba con alergia al trigo; «Pastel de choclo» («Cocina esa pasta…» = el pino) no se bloquea por trigo",
      `async ()=>{ await new Promise(ok=>cargaCatalogo(()=>ok())); if(REC_ESTADO!=="listo"){ await new Promise(ok=>{ cargaRecetario(); const t = setInterval(()=>{ if(REC_ESTADO==="listo"||REC_ESTADO==="error"){ clearInterval(t); ok(); } }, 50); }); }
        const rs = RECETARIO.recetas, by = id => rs.find(r=>r.id===id), e = (al, id) => { __h21({al}); const r = by(id); return r ? __est(compatRecetario(r)) : {estado:"sin receta", motivos:[]}; };
        return {lent: e(["leche"], "casa:crema-lentejas-zanahoria"), nar: e(["leche"], "casa:crema-zanahoria-naranja"), fit: e(["trigo"], "casa:fit-arroz-con-pollo-y-huevo-post-entreno"), pastel: e(["trigo"], "rec:pastel-choclo")}; }`,
      r=>comp(r.lent) && comp(r.nar) && desc(r.fit, "pasos agregan trigo") && r.pastel.estado!=="sin receta" && !r.pastel.motivos.some(m=>m.includes("pasos agregan")));
    await caso("AUD10.A5d receta PROPIA importada o modificada: al agregar el paso «Agrega queso» (alergia a leche) deja de aprobarse en el mismo momento y el planificador no la ofrece; el texto compartido no nombra al integrante ni su alergia",
      `async ()=>{ await new Promise(ok=>cargaCatalogo(()=>ok())); S.alimentos = S.alimentos.filter(a=>a.ref!=="fdc:170393"); const z = desdeCatalogo(catPorId("fdc:170393"));
        __h21({ex:["queso"]}); S.prefs.miembros[0].alergias = ["leche"]; sincronizaHogar(); guardar("prefs");
        __receta("qa21-rp", "Zanahoria QA21", [{alim:z, g:100}], "Almuerzo"); const r = receta("qa21-rp"); r.pasos = ["Cocina la zanahoria."]; guardar("recetas"); const antes = __est(compatibilidad(r));
        r.pasos = ["Cocina la zanahoria.", "Agrega queso."]; guardar("recetas"); const despues = __est(compatibilidad(receta("qa21-rp"))), txt = textoReceta(receta("qa21-rp"));
        return {antes, despues, estricta: compatibilidad(receta("qa21-rp")).estricta, nombre: txt.includes("Integrante QA21"), alergia: /alergia a (?:la )?leche/i.test(txt)}; }`,
      r=>comp(r.antes) && r.despues.estado!=="compatible" && r.despues.motivos.some(m=>m.includes("pasos agregan")) && r.estricta===true && r.nombre===false && r.alergia===false);
    /* auditoría 10 (R21-AUD-05, regla e: Semana, Inicio, Diario, Recetas, compartir, planificador, menú por tienda y semana guardada).
       Esperado a mano, escrito antes de correr: con alergia a leche, la «Crema de zanahoria QA21» cuyos pasos agregan leche, puesta HOY
       en la semana armada: no entra al plan, la semana guardada la bloquea, el estado de la semana es «incompatible» y no se aprueba
       nombrando la receta, Semana e Inicio muestran ese aviso, el Diario y el texto para compartir la marcan «sin confirmar», Recetas la
       marca «Sin confirmar» y ni el planificador ni el de una tienda la eligen. Control: la misma receta con «Agrega 100 ml de agua.» →
       entra, no se bloquea, la semana no queda «incompatible», sin marcas, y el planificador de la tienda SÍ la puede elegir */
    await caso("AUD10.A5e receta contradictoria («Agrega 100 ml de leche.», alergia a leche) puesta hoy en la semana: no entra al plan, la semana guardada la bloquea, la semana queda «incompatible» y no aprobada nombrando la receta en Semana e Inicio, el Diario, el texto para compartir y Recetas la marcan sin confirmar, y ni el planificador ni el de una tienda la eligen. Control: con agua, ninguna marca y el planificador de la tienda la elige",
      `async ()=>{ await new Promise(ok=>cargaCatalogo(()=>ok()));
        __adulto(); S.prefs.franjas = ["Almuerzo"]; S.prefs.alergias = ["leche"]; S.prefs.miembros = []; S.prefs.presupuesto = null; S.prefs.sinLimite = true; S.prefs.presMeses = {}; S.prefs.colProt = false;
        if(typeof sincronizaHogar==="function") sincronizaHogar();
        S.alimentos = S.alimentos.filter(a=>a.ref!=="fdc:170393"); const z = desdeCatalogo(catPorId("fdc:170393"));
        __alim({id:"qa21-k9", nombre:"Preparación QA21 de arroz", origen:"personal", ingredientes:"arroz, agua", cat:"Otros", kcal:1000, prot:80, carb:10, gras:10, fib:1}); __precio("qa21-k9", 500, 1);
        __receta("qa21-r9", "Receta QA21 nueve", [{alim:"qa21-k9", g:100}], "Almuerzo");
        const txt = sel => { const e = document.querySelector(sel); return e ? e.textContent.replace(/\\s+/g, " ") : ""; }, R = {}, rec0 = S.recetas;
        for(const [k, paso] of [["contra", "Agrega 100 ml de leche."], ["control", "Agrega 100 ml de agua."]]){
          __receta("qa21-crema", "Crema de zanahoria QA21", [{alim:z, g:100}, {alim:"qa21-k9", g:50}], "Almuerzo"); const rc = receta("qa21-crema"); rc.pasos = ["Cocina la zanahoria.", paso];
          S.recetas = S.recetas.filter(r=>r.id==="qa21-r9" || r.id==="qa21-crema"); guardar("perfil","prefs","alimentos","precios","recetas");
          const entra = puedeEntrarAlPlan("qa21-crema").ok, semGuard = filtraPlanSeguro({"1|Almuerzo": {rec:"qa21-crema", porciones:1}}, "semana guardada").bloqueadas.length;
          S.recetas = S.recetas.filter(r=>r.id==="qa21-r9"); guardar("recetas");
          SUBVISTA = null; ir("semana"); render(); document.querySelector("#armar-semana").click();
          for(let i=0; i<40 && !document.querySelector("#pl-si"); i++) await new Promise(r=>setTimeout(r, 25));
          document.querySelector("#pl-si").click(); for(let i=0; i<200 && document.querySelector("#pl-si"); i++) await new Promise(r=>setTimeout(r, 25)); await new Promise(r=>setTimeout(r, 50));
          S.recetas = S.recetas.concat(rc); guardar("recetas"); const kh = indiceHoy() + "|Almuerzo"; S.plan[kh] = {rec:"qa21-crema", porciones:1}; guardar("plan");
          const e = estadoPlanActual() || {};
          SUBVISTA = null; ir("semana"); render(); const tSem = txt("#vista");
          SUBVISTA = null; ir("hoy"); render(); const tIni = txt("#vista");
          SUBVISTA = null; ir("semana"); render(); const bd = document.querySelector("#ver-diario"); if(bd) bd.click(); await new Promise(r=>setTimeout(r, 120));
          const tDia = txt("#modal"); let tComp = null; const ct0 = window.compartirTexto; window.compartirTexto = (t, x) => { tComp = String(x); };
          try{ const bc = document.querySelector("#ds-copia"); if(bc) bc.click(); } finally { window.compartirTexto = ct0; } cierraModal();
          SUBVISTA = null; ir("recetas"); render(); const tRec = txt("#vista");
          const usa = Object.values(planificaSemana("equilibrado").plan||{}).some(s=>s && s.rec==="qa21-crema");
          TIENDA_SOLO = "Jumbo"; let usaT; try{ usaT = Object.values(planificaSemana("equilibrado").plan||{}).some(s=>s && s.rec==="qa21-crema"); } finally { TIENDA_SOLO = null; }
          const tras = (t, n) => { const i = t.indexOf("Crema de zanahoria QA21"); return i < 0 ? null : t.slice(i + "Crema de zanahoria QA21".length, i + "Crema de zanahoria QA21".length + n); };
          const lin = tComp ? (tComp.split("\\n").find(l=>l.includes("Crema de zanahoria QA21")) || null) : null;
          R[k] = {entra, semGuard, estado: e.estado || null, aprobado: !!e.aprobado, texto: String(e.texto||"").slice(0, 220),
            semAviso: /ya no cumple[^.]*Crema de zanahoria QA21/.test(tSem), iniAviso: /ya no cumple[^.]*Crema de zanahoria QA21/.test(tIni),
            diario: tras(tDia, 160), compartir: lin, recetas: tras(tRec, 120), planUsa: usa, tiendaUsa: usaT};
        }
        S.recetas = rec0.filter(r=>!/^qa21-(crema|r9)$/.test(r.id)); S.plan = {}; guardar("recetas","plan"); return R; }`,
      r=>{ const N = r.contra, P = r.control, sc = t => /sin confirmar/i.test(String(t||""));
        return N.entra===false && N.semGuard===1 && N.estado==="incompatible" && N.aprobado===false && N.texto.includes("Crema de zanahoria QA21")
          && N.semAviso && N.iniAviso && sc(N.diario) && /pasos agregan leche/.test(N.diario) && sc(N.compartir) && sc(N.recetas) && N.planUsa===false && N.tiendaUsa===false
          && P.entra===true && P.semGuard===0 && P.estado!=="incompatible" && !P.semAviso && !P.iniAviso && P.diario!==null && !sc(P.diario) && P.compartir!==null && !sc(P.compartir)
          && P.recetas!==null && !sc(P.recetas) && P.tiendaUsa===true; });
    /* auditoría 10 (R21-AUD-05, Explorar): Explorar muestra solo el recetario. Esperado a mano: con alergia al trigo, la receta REAL
       «casa:fit-arroz-con-pollo-y-huevo-post-entreno» (sus pasos ofrecen fideos o cuscús) no aparece con el filtro «compatibles» y su
       tarjeta dice «Sin confirmar»; control: sin alergias aparece con el filtro y sin esa marca */
    await caso("AUD10.A5f Explorar: con alergia al trigo, la receta real cuyos pasos agregan trigo no aparece con el filtro «compatibles» y su tarjeta dice «Sin confirmar». Control: sin alergias aparece con el filtro y sin la marca",
      `async ()=>{ await new Promise(ok=>cargaCatalogo(()=>ok()));
        if(REC_ESTADO!=="listo"){ await new Promise(ok=>{ cargaRecetario(); const t = setInterval(()=>{ if(REC_ESTADO==="listo"||REC_ESTADO==="error"){ clearInterval(t); ok(); } }, 50); }); }
        const ID = "casa:fit-arroz-con-pollo-y-huevo-post-entreno", b0 = [EXP_BUSCA, EXP_MOM, EXP_RAPIDA, EXP_COMPAT];
        const mira = al => { __h21({al}); EXP_BUSCA = ""; EXP_MOM = ""; EXP_RAPIDA = false; EXP_COMPAT = true; const con = listaExplorar().lista; EXP_COMPAT = false; const sin = listaExplorar().lista;
          const f = sin.find(z=>z.r.id===ID), d = document.createElement("div"); if(f) d.innerHTML = tarjetaExp(f);
          return {conFiltro: con.some(z=>z.r.id===ID), sinFiltro: !!f, ok: f ? f.x.compat.ok : null, tarjeta: f ? d.textContent.replace(/\\s+/g, " ").slice(0, 260) : null}; };
        try{ return {trigo: mira(["trigo"]), ninguna: mira([])}; } finally { [EXP_BUSCA, EXP_MOM, EXP_RAPIDA, EXP_COMPAT] = b0; } }`,
      r=>r.trigo.conFiltro===false && r.trigo.sinFiltro===true && r.trigo.ok===false && /sin confirmar/i.test(r.trigo.tarjeta) && /pasos agregan trigo/.test(r.trigo.tarjeta)
        && r.ninguna.conFiltro===true && r.ninguna.ok===true && !/sin confirmar/i.test(r.ninguna.tarjeta));
    /* R21-NEW-06 (corrección incompleta de R21-AUD-05, hallada en el cierre): una negación o una «forma» anteriores en la MISMA frase
       tapaban lo que se agregaba después. ESPERADO escrito antes de correr: con alergia a la leche, «Cocina sin tapa y agrega 100 ml de
       leche», «Sin dejar de revolver, agrega la leche», «No agregues sal, agrega leche», «Sirve sin hielo, con queso rallado», «Forma 12
       galletas y agrega queso», «Haz bolitas y pásalas por queso rallado», «Forma 6 unidades (agrega queso)» y «No agregar leche y queso»
       (lado seguro), «Revuelve sin parar agregando la leche», «No agregues sal sino leche», «Saca la olla del fuego agregando la leche»,
       «No dejes que hierva al agregar la leche», «Quita la piel a la zanahoria antes de agregar la leche», «Cocina sin tapa hasta que
       espese antes de agregar el queso» y «No uses leche entera, usa leche descremada» (la negación solo alcanza a lo que está cerca
       y a su frase) quedan sin confirmar con «los pasos agregan leche»; con alergia al trigo, «Forma 12 galletas y pásalas por pan
       rallado» también. Controles que siguen aprobados: «No agregar leche», «Agrega agua en vez de leche», «Reemplaza la leche por agua»,
       «No agregar leche ni queso», «Sin leche, el plato queda más liviano», «Sirve sin queso», «Cocina la zanahoria (sin leche)», «Evita
       la leche; usa agua», «No es necesario agregar leche», «No le agregues leche», «No uses leche» y, con trigo, «Forma 6 unidades (bolitas, barras, galletas o muffins)» y «Forma 12 galletas». «Reemplaza el agua
       por leche» sigue sin confirmar. Y la receta guardada con «Cocina sin tapa y agrega 100 ml de leche» no entra al plan (con agua sí). */
    await caso("AUD10.A5g (R21-NEW-06) una negación o una «forma» solo alcanzan a SU frase: «Cocina sin tapa y agrega 100 ml de leche», «No agregues sal, agrega leche», «Sirve sin hielo, con queso rallado», «Forma 12 galletas y agrega queso», «Revuelve sin parar agregando la leche», «Quita la piel a la zanahoria antes de agregar la leche» y 10 más no se aprueban; «No agregar leche», «en vez de leche», «ni queso», «(sin leche)», «No es necesario agregar leche», «Forma 6 unidades (bolitas, galletas o muffins)» y 9 controles más siguen aprobados; la receta guardada no entra al plan · CAMBIO DE CONTRATO (auditoría 12, R23-AUD-01, ver auditoria_12/CAMBIOS_PRUEBAS_HISTORICAS.md): «No es necesario agregar leche» dice que la leche es OPCIONAL (como «No hace falta agregar leche», negativa del mandato): pasa a NEGATIVA con la misma entrada (c11)",
      `async ()=>{ await new Promise(ok=>cargaCatalogo(()=>ok())); S.alimentos = S.alimentos.filter(a=>a.ref!=="fdc:170393"); const z = desdeCatalogo(catPorId("fdc:170393"));
        __alim({id:"qa21-av", nombre:"Avena QA21", origen:"personal", ingredientes:"avena", cat:"Cereales", kcal:3800, prot:130, carb:660, gras:70, fib:100});
        const R = (al, p, alim) => { __h21({al}); return __est(compatibilidad({nombre:"Preparación QA21", ing:[{alim: alim || z, g:100}], pasos:["Mezcla todo.", p]})); };
        const L = {n1:"Cocina sin tapa y agrega 100 ml de leche.", n2:"Sin dejar de revolver, agrega la leche.", n3:"No agregues sal, agrega leche.", n4:"Sirve sin hielo, con queso rallado.",
          f1:"Forma 12 galletas y agrega queso.", f2:"Haz bolitas y pásalas por queso rallado.", f4:"Forma 6 unidades (agrega queso).", s1:"No agregar leche y queso.", c4:"Reemplaza el agua por leche.",
          n6:"Revuelve sin parar agregando la leche.", n7:"No agregues sal sino leche.", n8:"Saca la olla del fuego agregando la leche.", c11:"No es necesario agregar leche.", c12:"No le agregues leche.",
          n9:"No dejes que hierva al agregar la leche.", n10:"Quita la piel a la zanahoria antes de agregar la leche.", n11:"Cocina sin tapa hasta que espese antes de agregar el queso.",
          n12:"No uses leche entera, usa leche descremada.", c13:"No uses leche.",
          c1:"No agregar leche.", c2:"Agrega agua en vez de leche.", c3:"Reemplaza la leche por agua.", c6:"No agregar leche ni queso.", c7:"Sin leche, el plato queda más liviano.",
          c8:"Sirve sin queso.", c9:"Cocina la zanahoria (sin leche).", c10:"Evita la leche; usa agua."};
        const r = {}; for(const [k, p] of Object.entries(L)) r[k] = R(["leche"], p);
        r.t1 = R(["trigo"], "Forma 6 unidades (bolitas, barras, galletas o muffins); hornea 18 minutos.", "qa21-av"); r.t2 = R(["trigo"], "Forma 12 galletas.", "qa21-av");
        r.t3 = R(["trigo"], "Forma 12 galletas y pásalas por pan rallado.", "qa21-av");
        __h21({al:["leche"]}); const rec0 = S.recetas;
        try{ for(const [k, p] of [["planContra", "Cocina sin tapa y agrega 100 ml de leche."], ["planControl", "Cocina sin tapa y agrega 100 ml de agua."]]){
            __receta("qa21-ng", "Zanahoria QA21 sin tapa", [{alim:z, g:100}], "Almuerzo"); receta("qa21-ng").pasos = ["Cocina la zanahoria.", p]; r[k] = puedeEntrarAlPlan("qa21-ng").ok; }
        } finally { S.recetas = rec0; }
        return r; }`,
      r=>["n1","n2","n3","n4","n6","n7","n8","n9","n10","n11","n12","f1","f2","f4","s1","c4","c11"].every(k=>desc(r[k], "pasos agregan leche")) && desc(r.t3, "pasos agregan trigo")
        && ["c1","c2","c3","c6","c7","c8","c9","c10","c12","c13","t1","t2"].every(k=>comp(r[k])) && r.planContra===false && r.planControl===true);
    }catch(e){ cs.push({nombre:"error del grupo AUD10A", ok:false, clase:"FAIL", detalle:String(e && e.message || e).slice(0, 500)}); }
    const errores = E.errores.slice(); await cierra(E);
    cs.push({nombre:"AUD10A sin errores de página", ok: !errores.length, clase: errores.length ? "FAIL" : "PASS", detalle: errores.slice(0, 3)});
    return {checks: cs};
  }};
};
