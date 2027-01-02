await new Promise(ok=>cargaCatalogo(()=>ok()));
const out = []; let tot = 0, si = 0;
CATALOGO.forEach(c=>{ if(!["Verduras","Frutas"].includes(c.c)) return; tot++; const r = frescoSinEtiqueta({tienda:"Jumbo", al:c.i, nombre: String(c.n).split(",")[0] + " granel"}); if(r) si++; out.push(c.i + " | " + (r ? "SI" : "no") + " | " + c.n + " | " + (c.o||"")); });
return {tot, si, out};
