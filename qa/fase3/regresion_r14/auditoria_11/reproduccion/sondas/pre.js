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
