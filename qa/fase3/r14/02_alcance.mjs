// 14.ª ronda · bloque A, control de ALCANCE (A.4 y punto 29 del mandato): la regla estricta no puede pasar «rechazándolo todo».
// Cuenta, con el recetario REAL del catálogo (compatRecetario) y las recetas de la persona (compatibilidad), cuántas recetas
// quedan disponibles por tipo de restricción. Esperado (regla, no cifra inventada): con una alergia o una exclusión quedan
// recetas (> 0) y TODA receta que se rechaza tiene un motivo dicho; sin restricciones no se rechaza ninguna por seguridad.
// Las cifras se informan tal cual para comparar antes/después. Datos SINTÉTICOS (perfiles); recetario real del repositorio.
export default h => ({
  async "ALC-R14"(nav, base){
    const E = await h.abre(nav, base); const cs = [], act = {};
    try{
      const r = await E.pag.evaluate(async ()=>{ await new Promise(ok=>cargaCatalogo(()=>ok())); if(typeof preparaPlanificador==="function") await new Promise(ok=>preparaPlanificador(ok));
        const RC = (window.__DATOS && __DATOS["recetario.json"] && (__DATOS["recetario.json"].recetas || __DATOS["recetario.json"])) || [];
        const lista = Array.isArray(RC) ? RC : Object.values(RC);
        const casos = {sin: {}, mani: {al:["maní"]}, leche: {al:["leche"]}, cebolla: {ex:["cebolla"]}, vegana: {est:"vegana"}, todo: {al:["maní"], ex:["cebolla"], est:"vegana"}};
        const out = {};
        for(const [k, o] of Object.entries(casos)){
          __adulto(); S.prefs.alergias = o.al || []; S.prefs.estilo = ""; S.prefs.disgustos = [];
          S.prefs.miembros = (o.ex || o.est) ? [{id:"qa14-m", nombre:"Integrante QA14", edad:35, sexo:"M", peso:60, alergias:[], estilo: o.est || "", excluye: o.ex || []}] : [];
          sincronizaHogar(); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
          let ok = 0, no = 0, sinMotivo = 0; const porMotivo = {};
          for(const rc of lista){ const c = compatRecetario(rc); if(c.estricta){ no++; if(!(c.motivosEstrictos||[]).length) sinMotivo++; (c.motivosEstrictos||[]).forEach(m=>{ const t = m.replace(/\s*\(.*$/, "").slice(0, 40); porMotivo[t] = (porMotivo[t]||0) + 1; }); } else ok++; }
          let okM = 0, noM = 0; for(const rc of S.recetas){ const c = compatibilidad(rc); if(c.estricta) noM++; else okM++; }
          out[k] = {recetario: {ok, no, sinMotivo}, mias: {ok: okM, no: noM}, motivos: Object.entries(porMotivo).sort((a,b)=>b[1]-a[1]).slice(0, 6)};
        }
        return {n: lista.length, nMias: S.recetas.length, out}; });
      act.r = r;
      cs.push(h.chk("recetario real cargado (si no, la prueba no dice nada)", r.n > 0, {n: r.n, mias: r.nMias}));
      cs.push(h.chk("sin restricciones: ninguna receta del recetario se rechaza por seguridad", r.n > 0 && r.out.sin.recetario.no===0, r.out.sin));
      for(const k of ["mani","leche","cebolla","vegana","todo"]) cs.push(h.chk(`${k}: quedan recetas disponibles (> 0) y toda receta rechazada dice por qué`, r.out[k].recetario.ok > 0 && r.out[k].recetario.sinMotivo===0, r.out[k]));
    } finally{ await h.cierra(E); }
    return {checks: cs, actual: act};
  }});
