// R23-AUD-07/08/09 (auditoría 12) · el recetario REAL: cuántas recetas tienen cantidades o porciones que no son un número positivo,
// macros incompletas en el catálogo, e ingredientes sin precio que hoy se omiten (lista NO_COSTEA o menos de 3 g). Y cómo queda cada
// receta en Explorar (texto de costo y macros) con la versión que se prueba.
await new Promise(ok=>cargaCatalogo(()=>ok()));
if(REC_ESTADO!=="listo"){ await new Promise(ok=>{ cargaRecetario(); const t = setInterval(()=>{ if(REC_ESTADO==="listo"||REC_ESTADO==="error"){ clearInterval(t); ok(); } }, 50); }); }
if(typeof cargaPreciosAlimento==="function" && !hayPrecios()) await new Promise(ok=>{ cargaPreciosAlimento(()=>ok()); setTimeout(ok, 8000); });
const pos = v => typeof v==="number" && Number.isFinite(v) && v > 0;
const rs = RECETARIO.recetas, out = {n: rs.length, porcionesMal: 0, cantidadMal: 0, sinCatalogo: 0, macroIncompleta: {k:0, p:0, h:0, g:0}, omitidas: {noCostea: 0, menos3: 0}, recetasConOmitida: 0, tarjetas: {}};
const NC = typeof NO_COSTEA!=="undefined" ? NO_COSTEA : /^$/;
for(const r of rs){ if(!pos(r.porciones)) out.porcionesMal++; let om = false; const por = pos(r.porciones) ? r.porciones : 1;
  for(const i of (r.ing||[])){ if(!pos(i.g)) out.cantidadMal++; const c = catPorId(i.ref); if(!c){ out.sinCatalogo++; continue; }
    for(const d of ["k","p","h","g"]) if(typeof c[d]!=="number") out.macroIncompleta[d]++;
    if(precioGramoRef(c.i)==null){ if(NC.test(sinTildes(c.n))){ out.omitidas.noCostea++; om = true; } else if((+i.g||0)/por < 3){ out.omitidas.menos3++; om = true; } } }
  if(om) out.recetasConOmitida++;
  const x = infoExpDirecto(r); if(om && x.costo!=null && !x.sinPrecio.length){ out.exactasConOmitida = (out.exactasConOmitida||0) + 1; (out.ejemplos = out.ejemplos || []).length < 5 && out.ejemplos.push(r.nombre); }
  if(om){ const nombres = (r.ing||[]).map(i=>catPorId(i.ref)).filter(c=>c && precioGramoRef(c.i)==null).map(c=>c.n.split(",")[0]); nombres.forEach(q=>{ out.cuales = out.cuales || {}; out.cuales[q] = (out.cuales[q]||0) + 1; }); } out.tarjetas[r.id] = [textoCostoExp(x), x.kcal==null ? null : Math.round(x.kcal), x.prot==null ? null : Math.round(x.prot), x.carb==null ? null : Math.round(x.carb), x.gras==null ? null : Math.round(x.gras), x.sinDato ? 1 : 0].join("|"); }
out.hayPrecios = hayPrecios();
return out;
