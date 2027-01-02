// auditoría 13: misma sonda que r23_A_dif.js (auditoría 12), sin cambios, para el diferencial del Bloque A.
// R23-AUD-01/02/03 (auditoría 12; copia de la sonda R22-AUD-01) · diferencial del recetario real: para cada hogar, el estado de seguridad de las 1.560 recetas (Explorar,
// compatRecetario) y de las recetas propias; solo se guardan las recetas cuyo motivo nombra los PASOS o que cambian de estado.
await new Promise(ok=>cargaCatalogo(()=>ok()));
if(REC_ESTADO!=="listo"){ await new Promise(ok=>{ cargaRecetario(); const t = setInterval(()=>{ if(REC_ESTADO==="listo"||REC_ESTADO==="error"){ clearInterval(t); ok(); } }, 50); }); }
const H = {
  leche: {al:["leche"]}, trigo: {al:["trigo"]}, huevo: {al:["huevo"]}, mani_fs: {al:["maní","frutos secos"]},
  pescado_mar: {al:["pescado","mariscos"]}, soya_sesamo: {al:["soya","sésamo"]},
  excluye: {al:[], ex:["queso","crema","cebolla","ajo","pollo"]}, vegana: {al:[], est:"vegana"}, vegetariana: {al:[], est:"vegetariana"}};
const out = {n: RECETARIO.recetas.length, hogares: {}};
for(const [k, h] of Object.entries(H)){ __h21({al: h.al, ex: h.ex}); S.prefs.estilo = h.est || ""; sincronizaHogar(); guardar("prefs"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
  const m = {}; let n = {compatible:0, desconocido:0, incompatible:0};
  for(const r of RECETARIO.recetas){ const c = compatRecetario(r); n[c.estado] = (n[c.estado]||0) + 1;
    m[r.id] = c.estado + "|" + c.motivosEstrictos.filter(x=>/pasos/.test(x)).join(";"); }
  out.hogares[k] = {cuentas: n, estados: m}; }
return out;
