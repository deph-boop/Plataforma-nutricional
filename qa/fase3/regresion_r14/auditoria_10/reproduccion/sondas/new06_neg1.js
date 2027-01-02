/* Sospecha (sesión de cierre): en pasoAgrega una negación EN CUALQUIER PARTE del segmento anterior a la palabra la descarta
   (los segmentos se cortan en . ; : ! ? salto de línea y «pero / luego / después», NO en coma ni en «y»).
   ESPERADO (escrito antes de correr), alergia a la leche, receta con solo zanahoria declarada:
   - n1 «Cocina sin tapa y agrega 100 ml de leche.»          → NO compatible (los pasos agregan leche)
   - n2 «Sin dejar de revolver, agrega la leche.»            → NO compatible
   - n3 «No agregues sal, agrega leche.»                     → NO compatible
   - n4 «Sirve sin hielo, con queso rallado.»                → NO compatible (queso es leche)
   - n5 «Cocina sin aceite y luego agrega leche.»            → NO compatible («luego» corta el segmento: debería detectarse ya)
   - c1 «No agregar leche.»                                  → compatible (control)
   - c2 «Agrega agua en vez de leche.»                       → compatible (control)
   - c3 «Reemplaza la leche por agua.»                       → compatible (control)
   - c4 «Reemplaza el agua por leche.»                       → NO compatible (control del «por»)
   - c5 «Cocina la zanahoria en agua.»                       → compatible (control) */
await new Promise(ok=>cargaCatalogo(()=>ok()));
__h21({al:["leche"]});
const zan = desdeCatalogo(catPorId("fdc:170393"));
const f = p => { const c = compatibilidad({nombre:"Zanahoria cocida", ing:[{alim: zan, g:100}], pasos:["Cocina la zanahoria.", p]}); return {estado: c.estado, ok: c.ok, motivos: c.motivosEstrictos}; };
const casos = {n1:"Cocina sin tapa y agrega 100 ml de leche.", n2:"Sin dejar de revolver, agrega la leche.", n3:"No agregues sal, agrega leche.",
  n4:"Sirve sin hielo, con queso rallado.", n5:"Cocina sin aceite y luego agrega leche.", c1:"No agregar leche.", c2:"Agrega agua en vez de leche.",
  c3:"Reemplaza la leche por agua.", c4:"Reemplaza el agua por leche.", c5:"Cocina la zanahoria en agua."};
const r = {}; for(const [k, p] of Object.entries(casos)) r[k] = f(p);
return r;
