/* R21-NEW-06, versión final de la corrección. ESPERADO (escrito antes de correr):
   Con alergia a la leche: igual que neg2.js (n1–n5, f1, f2, s1, c4 NO compatibles; c1–c3, c5–c10 compatibles) y además
   f4 «Forma 6 unidades (agrega queso).»                                   → NO compatible
   Con alergia al trigo, receta de avena:
   t1 «Forma 6 unidades (bolitas, barras, galletas o muffins); hornea 18 minutos.» → compatible (formas, no trigo)
   t2 «Forma 12 galletas.»                                                  → compatible
   t3 «Forma 12 galletas y pásalas por pan rallado.»                        → NO compatible (el pan rallado se agrega) */
await new Promise(ok=>cargaCatalogo(()=>ok()));
const zan = desdeCatalogo(catPorId("fdc:170393"));
const avena = (CATALOGO||[]).find(x=>/^avena\b/i.test(x.n||"") || /^Cereales? .*avena/i.test(x.n||"")); const av = avena ? desdeCatalogo(avena) : null;
const f = (p, al) => compatibilidad({nombre:"Preparación QA", ing:[{alim: al, g:100}], pasos:["Mezcla todo.", p]}).estado;
__h21({al:["leche"]});
const L = {n1:"Cocina sin tapa y agrega 100 ml de leche.", n2:"Sin dejar de revolver, agrega la leche.", n3:"No agregues sal, agrega leche.",
  n4:"Sirve sin hielo, con queso rallado.", n5:"Cocina sin aceite y luego agrega leche.", f1:"Forma 12 galletas y agrega queso.", f2:"Haz bolitas y pásalas por queso rallado.",
  f4:"Forma 6 unidades (agrega queso).", s1:"No agregar leche y queso.", c1:"No agregar leche.", c2:"Agrega agua en vez de leche.", c3:"Reemplaza la leche por agua.",
  c4:"Reemplaza el agua por leche.", c5:"Cocina la zanahoria en agua.", c6:"No agregar leche ni queso.", c7:"Sin leche, el plato queda más liviano.", c8:"Sirve sin queso.",
  c9:"Cocina la zanahoria (sin leche).", c10:"Evita la leche; usa agua."};
const r = {avena: avena && avena.n}; for(const [k, p] of Object.entries(L)) r[k] = f(p, zan);
__h21({al:["trigo"]});
const T = {t1:"Forma 6 unidades (bolitas, barras, galletas o muffins); hornea 18 minutos.", t2:"Forma 12 galletas.", t3:"Forma 12 galletas y pásalas por pan rallado."};
for(const [k, p] of Object.entries(T)) r[k] = f(p, av);
return r;
