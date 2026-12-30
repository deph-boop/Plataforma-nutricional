/* Explorar con la receta real «fit-arroz-con-pollo-y-huevo-post-entreno» (pasos que agregan trigo) y alergia al trigo.
   Esperado a mano: final → con el filtro «compatibles» no aparece; sin filtro aparece y no se marca compatible. Control: la misma
   receta sin alergias → aparece con el filtro. Base → aparece con el filtro (defecto). */
await new Promise(ok=>cargaCatalogo(()=>ok()));
if(REC_ESTADO!=="listo"){ await new Promise(ok=>{ cargaRecetario(); const t = setInterval(()=>{ if(REC_ESTADO==="listo"||REC_ESTADO==="error"){ clearInterval(t); ok(); } }, 50); }); }
const ID = "casa:fit-arroz-con-pollo-y-huevo-post-entreno";
const mira = al => { __adulto(); S.prefs.alergias = al; S.prefs.miembros = []; if(typeof sincronizaHogar==="function") sincronizaHogar(); guardar("prefs"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
  EXP_BUSCA = ""; EXP_MOM = ""; EXP_RAPIDA = false; EXP_COMPAT = true; const con = listaExplorar().lista; EXP_COMPAT = false; const sin = listaExplorar().lista; EXP_COMPAT = null;
  const id = z => z && z.r && z.r.id;
  const f = sin.find(z=>id(z)===ID);
  return {n: [con.length, sin.length], conFiltro: con.some(z=>id(z)===ID), sinFiltro: !!f, ok: f ? f.x.compat.ok : null, tarjeta: f ? (()=>{ const d = document.createElement("div"); d.innerHTML = tarjetaExp(f); return d.textContent.replace(/\s+/g, " ").slice(0, 300); })() : null}; };
return {trigo: mira(["trigo"]), ninguna: mira([])};
