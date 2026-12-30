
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
  
const ficha = (al, o) => { __h21({al}); __revisa01(); const x = __of01(o), it = {nombre:"Arroz preparado", cat:"Abarrotes"};
  return __conSW([x], ()=>{ const p = productoComoAlimento(it, x), s = seguridadDe(p), cc = p.composicionConflicto;
    return {etiquetaOk: !!p.etiquetaOk, conflicto: !!cc, versiones: (cc && cc.valores || []).map(v=>({ing: v.v && v.v.ingredientes, alerg: v.v && v.v.alerg, trazas: v.v && v.v.trazas})),
      ingFicha: p.ingredientes, trazasFicha: p.trazas, estado: s.estado, motivos: s.motivos}; }); };
return {leche: ficha(["leche"], {ingredientes:"arroz, leche", alerg:"contiene leche"}), sesamo: ficha(["sésamo"], {trazas:"puede contener soya, sésamo"}), control: ficha(["leche"], {})};
