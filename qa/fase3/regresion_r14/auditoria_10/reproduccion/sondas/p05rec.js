await new Promise(ok=>cargaCatalogo(()=>ok()));
if(typeof cargaRecetario==="function" && REC_ESTADO!=="listo"){ await new Promise(ok=>{ cargaRecetario(); const t = setInterval(()=>{ if(REC_ESTADO==="listo"||REC_ESTADO==="error"){ clearInterval(t); ok(); } }, 50); }); }
const rs = (RECETARIO && RECETARIO.recetas) || [];
const ALS = ["leche","huevo","trigo","gluten","maní","frutos secos","soya","pescado","crustáceos","moluscos","sésamo","sulfitos"];
const est = {}, porRec = {};
for(const al of ALS){ __h21({al:[al]}); if(typeof EXP_CACHE!=="undefined") EXP_CACHE = null;
  const c = {compatible:0, incompatible:0, desconocido:0};
  rs.forEach(r=>{ const x = compatRecetario(r); c[x.estado]++; porRec[al + "|" + r.id] = x.estado + "|" + (x.motivosEstrictos[0]||"").slice(0,140); });
  est[al] = c; }
// exclusión y dieta
__h21({ex:["queso"]}); { const c = {compatible:0, incompatible:0, desconocido:0}; rs.forEach(r=>{ const x = compatRecetario(r); c[x.estado]++; porRec["ex:queso|" + r.id] = x.estado + "|" + (x.motivosEstrictos[0]||"").slice(0,140); }); est["ex:queso"] = c; }
return {n: rs.length, est, porRec};
