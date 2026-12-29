await new Promise(ok=>cargaCatalogo(()=>ok()));
if(typeof cargaRecetario==="function" && REC_ESTADO!=="listo"){ await new Promise(ok=>{ cargaRecetario(); const t = setInterval(()=>{ if(REC_ESTADO==="listo"||REC_ESTADO==="error"){ clearInterval(t); ok(); } }, 50); }); }
const rs = (RECETARIO && RECETARIO.recetas) || [];
const ALS = ["leche","huevo","trigo","gluten","maní","frutos secos","soya","pescado","crustáceos","moluscos","sésamo"];
const res = {total: rs.length, sinIng: 0, sinPasos: 0, porAl: {}, ejemplos: {}, palabras: {}};
rs.forEach(r=>{ if(!(r.ing||[]).length) res.sinIng++; if(!(r.pasos||[]).length) res.sinPasos++;
  const als = (r.ing||[]).map(i=>{ const c = catPorId(i.ref); return c ? {nombre:c.n, nombreOriginal:c.o||"", cat:c.c, ref:c.i} : null; });
  const txt = textoIngredientes({nombre:"", ing: als.map((a,k)=>({alim:k}))}, k=>als[k] || undefined);
  const pasos = desambigua(sinTildes((r.pasos||[]).join(" | ")));
  ALS.forEach(al=>{ const pal = palAlergia(al); if(!pal.length) return;
    const enPasos = pal.filter(p=>contienePalabra(pasos, [p]));
    if(enPasos.length && !contienePalabra(txt, pal)){ res.porAl[al] = (res.porAl[al]||0) + 1; enPasos.forEach(p=>{ res.palabras[al+":"+p] = (res.palabras[al+":"+p]||0)+1; });
      (res.ejemplos[al] = res.ejemplos[al] || []).length < 99 && res.ejemplos[al].push({id: r.id, nombre: r.nombre, p: enPasos, frase: (r.pasos||[]).find(s=>contienePalabra(desambigua(sinTildes(s)), enPasos))}); } }); });
return res;
