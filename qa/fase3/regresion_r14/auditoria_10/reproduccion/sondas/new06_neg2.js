/* R21-NEW-06, después de la corrección. ESPERADO (escrito antes de correr), alergia a la leche, receta con solo zanahoria:
   n1–n4 (ver neg1.js) → NO compatible · n5 → NO compatible
   f1 «Forma 12 galletas y agrega queso.»              → NO compatible (la «forma» no alcanza al queso)
   f2 «Haz bolitas y pásalas por queso rallado.»       → NO compatible
   s1 «No agregar leche y queso.»                      → NO compatible (lado seguro documentado: el queso queda sin confirmar)
   c1–c5 (ver neg1.js) → c1, c2, c3, c5 compatibles; c4 NO compatible
   c6 «No agregar leche ni queso.»                     → compatible
   c7 «Sin leche, el plato queda más liviano.»         → compatible
   c8 «Sirve sin queso.»                               → compatible
   c9 «Cocina la zanahoria (sin leche).»               → compatible
   c10 «Evita la leche; usa agua.»                     → compatible */
await new Promise(ok=>cargaCatalogo(()=>ok()));
__h21({al:["leche"]});
const zan = desdeCatalogo(catPorId("fdc:170393"));
const f = p => { const c = compatibilidad({nombre:"Zanahoria cocida", ing:[{alim: zan, g:100}], pasos:["Cocina la zanahoria.", p]}); return c.estado; };
const casos = {n1:"Cocina sin tapa y agrega 100 ml de leche.", n2:"Sin dejar de revolver, agrega la leche.", n3:"No agregues sal, agrega leche.",
  n4:"Sirve sin hielo, con queso rallado.", n5:"Cocina sin aceite y luego agrega leche.", f1:"Forma 12 galletas y agrega queso.", f2:"Haz bolitas y pásalas por queso rallado.",
  s1:"No agregar leche y queso.", c1:"No agregar leche.", c2:"Agrega agua en vez de leche.", c3:"Reemplaza la leche por agua.", c4:"Reemplaza el agua por leche.",
  c5:"Cocina la zanahoria en agua.", c6:"No agregar leche ni queso.", c7:"Sin leche, el plato queda más liviano.", c8:"Sirve sin queso.",
  c9:"Cocina la zanahoria (sin leche).", c10:"Evita la leche; usa agua."};
const r = {}; for(const [k, p] of Object.entries(casos)) r[k] = f(p);
return r;
