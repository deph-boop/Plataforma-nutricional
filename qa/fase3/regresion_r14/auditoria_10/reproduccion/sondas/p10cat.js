await new Promise(ok=>cargaCatalogo(()=>ok()));
if(typeof cargaRecetario==="function" && REC_ESTADO!=="listo"){ await new Promise(ok=>{ cargaRecetario(); const t = setInterval(()=>{ if(REC_ESTADO==="listo"||REC_ESTADO==="error"){ clearInterval(t); ok(); } }, 50); }); }
const rs = (RECETARIO && RECETARIO.recetas) || [];
const strict = v => typeof v==="number" ? (isFinite(v) && v>=0 ? v : null) : typeof v==="string" && /^\s*\d+(?:[.,]\d+)?\s*$/.test(v) ? Number(v.trim().replace(",", ".")) : null;
const ids = [...new Set(rs.flatMap(r=>(r.ing||[]).map(i=>i.ref)))]; const M = {k:"kcal",p:"prot",h:"carb",g:"gras",fi:"fib",s:"sod"};
const st = {}; let raros = [];
ids.forEach(id=>{ const c = catPorId(id); if(!c){ st.sinCat = (st.sinCat||0)+1; return; } Object.keys(M).forEach(k=>{ const v = c[k]; const key = M[k] + (v==null ? ":null" : strict(v)==null ? ":raro" : ":ok"); st[key] = (st[key]||0)+1; if(v!=null && strict(v)==null) raros.push([id,k,v]); }); });
// recetas con kcal/prot completos
const recOk = rs.filter(r=>(r.ing||[]).every(i=>{ const c = catPorId(i.ref); return c && strict(c.k)!=null && strict(c.p)!=null; })).length;
const gRaros = rs.filter(r=>(r.ing||[]).some(i=>!(typeof i.g==="number" && i.g>0))).length;
return {nRec: rs.length, nIds: ids.length, st, raros: raros.slice(0,8), recKcalProtCompletas: recOk, gRaros};
