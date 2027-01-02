// R24-AUD-03 (exploración, auditoría 13): en el recetario real, ¿qué palabras son OBJETO de una acción de poner (agrega, añade,
// incorpora, echa, pon, usa, suma, vierte, espolvorea…) sin estar declaradas en los ingredientes ni ser un alimento simple conocido?
// Sirve para medir cuánto cambiaría una regla común «lo que se agrega y no se conoce = composición no confirmada». No decide nada.
await new Promise(ok=>cargaCatalogo(()=>ok()));
if(REC_ESTADO!=="listo"){ await new Promise(ok=>{ cargaRecetario(); const t = setInterval(()=>{ if(REC_ESTADO==="listo"||REC_ESTADO==="error"){ clearInterval(t); ok(); } }, 50); }); }
const ART = new Set("el la los las un una unos unas del al de lo le les se esa ese este esta estos estas esos esas su sus tu tus mas otro otra poco poca un resto mitad".split(" "));
const frec = {}, recs = new Set(); let n = 0;
for(const r of RECETARIO.recetas){ const txtIng = textoIngredientes(r, x=>catPorId(x) ? desdeCatalogoSinGuardar ? null : null : null, false); }
const txtDe = r => (r.ing||[]).map(i=>{ const c = catPorId(i.ref); return c ? c.n : ""; }).join(" ");
for(const r of RECETARIO.recetas){ const decl = new Set(palabrasClase(txtDe(r))); let hit = false;
  for(const p of (r.pasos||[])){ const ws = sinTildes(String(p)).replace(/[^a-z0-9ñ]+/g, " ").trim().split(" ").filter(Boolean);
    for(let i = 0; i < ws.length; i++){ if(!(PON_TOK.test(ws[i]) || (AGREGA_TOK.test(ws[i]) && ws[i]!=="con"))) continue;
      let j = i + 1; while(j < ws.length && (ART.has(ws[j]) || /^\d/.test(ws[j]) || palabraNeutra(ws[j]))) j++;
      const o = ws[j]; if(!o) continue; if(decl.has(o) || decl.has(o.replace(/e?s$/, "")) || palabraSimple(o)) continue;
      frec[o] = (frec[o]||0) + 1; hit = true; } }
  if(hit){ recs.add(r.id); } n++; }
const top = Object.entries(frec).sort((a, b)=>b[1]-a[1]);
return {recetas: n, recetasConObjetoDesconocido: recs.size, palabrasDistintas: top.length, top: top.slice(0, 150)};
