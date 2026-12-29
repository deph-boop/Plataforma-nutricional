__adulto(); S.prefs.franjas = ["Desayuno","Almuerzo","Once","Cena"]; S.prefs.bienvenida = {hecho:true};
S.prefs.equipos = ["Cocina a gas","Sartén","Olla","Refrigerador","Hervidor","Horno","Congelador"];
await new Promise(ok=>preparaPlanificador(ok));
const H = [
 {al:["Alérgico/a al kiwi"], m:[["Alergia al kiwi (y frutilla)","No como palta ni tampoco kiwi"],["Alergia al maní"],["No comer nada con leche"],["Evitar alimentos con huevo","Sin productos de cerdo"],["Alergia (kiwi)"],["No comer arroz"]]},
 {al:["leche","huevo","maní"], m:[]},
 {al:[], dis:["harina","pasta","crema","cebolla"], m:[]},
 {al:["trigo","soya"], est:"vegetariano", m:[], ex:["queso","masa"]},
 {al:["mariscos","pescado"], est:"vegano", m:[]}];
const fnv = t => { let h = 2166136261; for(let i = 0; i < t.length; i++){ h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h>>>0).toString(16); };
const out = [];
for(const h of H){ S.prefs.alergias = h.al; S.prefs.disgustos = h.dis || []; S.prefs.estilo = h.est || "";
  S.prefs.miembros = h.m.map((f,i)=>({id:"qa10d-"+i, nombre:"Integrante QA10D "+i, edad:30+i, sexo:"F", peso:60, alergias:f, excluye:[]})).concat(h.ex ? [{id:"qa10d-x", nombre:"Integrante QA10D x", edad:40, sexo:"M", peso:70, alergias:[], excluye:h.ex}] : []);
  sincronizaHogar(); guardar("prefs"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
  const t0 = performance.now(); const rs = S.recetas.map(r=>{ const c = compatibilidad(r); return c.estado + "|" + c.motivos.join(";"); }); const ms = Math.round(performance.now() - t0);
  const ex = (RECETARIO ? RECETARIO.recetas : []).map(r=>{ const c = compatRecetario(r); return c.estado + "|" + c.motivos.join(";"); });
  out.push({ms, n: rs.length, hash: fnv(rs.join("\n")), hashEx: fnv(ex.join("\n")), contradice: rs.filter(x=>/se contradice/.test(x)).length, muestra: rs.filter(x=>/se contradice/.test(x)).slice(0, 2)}); }
return out;
