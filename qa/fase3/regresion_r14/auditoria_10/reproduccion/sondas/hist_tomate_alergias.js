/* Tomate de ronda6/ronda7 con alergias en el hogar. Esperado a mano: base = null en los dos (no pide etiqueta);
   final = el primero /^Tomate/ (pasta en conserva) PIDE etiqueta (R21-AUD-02); el fresco crudo no la pide (null) */
if(!CATALOGO) await new Promise(ok=>cargaCatalogo(ok));
const c1 = CATALOGO.find(z=>z.c==="Verduras" && /^Tomate/i.test(z.n)), c2 = CATALOGO.find(z=>z.c==="Verduras" && /^Tomates?, rojo, maduro, crudo/i.test(z.n));
const R = {};
for(const al of [["maní"], ["soya"]]){ S.prefs.alergias = al; S.prefs.miembros = []; guardar("prefs");
  const tom = c => ({cat: c.n, r: restriccionProductoMenu({k:"qa", nombre: c.n.split(",")[0]}, {nombre:"Tomate granel kg", url:"https://www.jumbo.cl/qa-tomate/p", ean:"2000000000011", al:c.i})});
  R[al[0]] = {primero: tom(c1), fresco: tom(c2)}; }
return R;
