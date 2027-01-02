// R22-AUD-04 · reproducción (esperado escrito ANTES de ejecutar).
// Montaje del auditor: PA_ESTADO="listo", SW_ESTADO="listo"; receta con una referencia que NO existe (fdc:9999999999, 100 g).
// Observado: costo 0, sinPrecio [], texto «$0 /porción». Esperado tras la corrección: costo desconocido (null) y nunca «$0»; el
// ingrediente desconocido queda nombrado como sin precio. Controles: un ingrediente conocido de $500 → «$500 /porción»; ese + uno
// desconocido → «≥ $500» y total null; todo desconocido → «precio desconocido». Orden «barata»: lo desconocido no va antes que lo conocido.
// Además se cuentan, con los precios REALES cargados, las recetas del recetario que hoy omiten algo por !c, por g<3 o por NO_COSTEA.
await new Promise(ok=>cargaCatalogo(()=>ok()));
if(REC_ESTADO!=="listo"){ await new Promise(ok=>{ cargaRecetario(); const t = setInterval(()=>{ if(REC_ESTADO==="listo"||REC_ESTADO==="error"){ clearInterval(t); ok(); } }, 50); }); }
await new Promise(ok=>cargaPreciosAlimento(()=>ok()));
const out = {estados: {PA_ESTADO, SW_ESTADO, REC_ESTADO}};
// conteo con los precios reales (antes de forzar nada)
{ const rs = RECETARIO.recetas || []; let sinC = 0, menor3 = 0, noCostea = 0, alguno = 0, conSinPrecio = 0;
  rs.forEach(r=>{ const por = r.porciones || 1; let a = false, b = false, c = false;
    (r.ing||[]).forEach(i=>{ const cc = catPorId(i.ref), g = (+i.g||0)/por; if(!cc){ a = true; return; } if(precioGramoRef(cc.i)!=null) return;
      if(NO_COSTEA.test(sinTildes(cc.n))) c = true; else if(g < 3) b = true; });
    if(a) sinC++; if(b) menor3++; if(c) noCostea++; if(a||b||c) alguno++; if(costoExp(r).sinPrecio.length) conSinPrecio++; });
  out.recetario = {total: rs.length, conRefInexistente: sinC, conMenos3gSinPrecio: menor3, conNoCosteaSinPrecio: noCostea, conAlgunaOmision: alguno, conSinPrecioHoy: conSinPrecio}; }
// forzado como el auditor
const PA0 = PA, PAE0 = PA_ESTADO, SWE0 = SW_ESTADO, SW0 = SW;
const conocido = (CATALOGO||[]).find(c=>/^arroz/i.test(sinTildes(c.n)));
try{ PA = {p: {[conocido.i]: [5, null]}}; PA_ESTADO = "listo"; SW_ESTADO = "listo"; SW = null;
  const caso = (nm, ing, esp) => { const r = {id:"qa22-x-" + nm, nombre:"QA22 " + nm, porciones:1, ing, pasos:["Servir."]}; const c = costoExp(r);
    return {nm, costo: c.costo, sinPrecio: c.sinPrecio, texto: textoCostoExp(Object.assign({}, c)), esperado: esp}; };
  out.casos = [
    caso("inexistente", [{ref:"fdc:9999999999", g:100}], "costo null; texto sin «$0»; sinPrecio nombra el ingrediente"),
    caso("conocido500", [{ref: conocido.i, g:100}], "$500 /porción"),
    caso("conocido_mas_inexistente", [{ref: conocido.i, g:100}, {ref:"fdc:9999999999", g:100}], "≥ $500 /porción; costo total null"),
    caso("todo_desconocido", [{ref:"fdc:9999999999", g:100}, {ref:"fdc:9999999998", g:50}], "precio desconocido"),
    caso("menos3g_sin_precio", [{ref: conocido.i, g:100}, {ref: (CATALOGO.find(c=>/^canela/i.test(sinTildes(c.n)))||{}).i || "fdc:0", g:2}], "≥ $500 (algo sin precio)") ];
  out.casos.forEach(x=>{ x.dicePeso0 = /\$\s?0\b/.test(x.texto); });
} finally { PA = PA0; PA_ESTADO = PAE0; SW_ESTADO = SWE0; SW = SW0; }
return out;
