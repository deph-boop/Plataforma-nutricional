// AUDITORÍA 13 · pruebas escritas DESPUÉS de la mutación (R24-AUD-12), por tres sobrevivientes que NO eran equivalentes. Lo esperado
// sale de la regla del mandato, escrito a mano antes de correr. Datos SINTÉTICOS.
//  · M131c (quitar «comprado» en productoElaboradoPaso): con alergia a leche y solo zanahoria declarada, «Agrega la mezcla que
//    compraste.», «Agrega el caldo que compraste.» y «Agrega la base que compraste.» agregan un producto COMPRADO que no está en los
//    ingredientes: composición no confirmada → NO compatible (R24-AUD-03: regla común). Controles: «Agrega la mezcla.» (la de la propia
//    receta) es compatible; sin restricciones, el mismo paso no bloquea nada.
//  · M133b (quitar la segunda revisión DENTRO de la transacción del diario): la pestaña B (sin espacio) anota un fallo rev 8 en el diario
//    y su aviso a A todavía no llega (carrera real: el aviso entre pestañas es asíncrono). A tiene un registro ROTO rev 1 y una copia
//    rev 5; su revisión rápida no ve rev 8. Esperado (R24-AUD-06/07: «una ficha vieja no limpia»): la transacción vuelve a leer, ve rev 8
//    sin cubrir y NO borra nada: la entrada rev 8 de B sigue en el diario y la sección sigue en fallo.
//  · M135b (una receta eliminada vale 0 en el diario): en «Agregar lo que comí» se suma una receta con clic real; antes de «Guardar
//    comida» la receta se elimina (otra pestaña); lo guardado NO vale 0 kcal exactas: todas sus dimensiones quedan sin dato (R24-AUD-09).
export default h => {
  const {abre, paso, cierra, espera, pestana} = h;
  const PREP = String.raw`
  window.__p24 = k => ALM_PRE + DUENO + "/fallo_sec/" + k + "/";
  window.__regs24 = k => Object.keys(localStorage).filter(x=>x.indexOf(__p24(k))===0).sort().map(x=>x.slice(__p24(k).length));
  window.__diarioCrudo24 = () => new Promise(res=>{ if(typeof indexedDB==="undefined") return res(null); const rq = indexedDB.open("ma_diario");
    rq.onupgradeneeded = () => { try{ rq.transaction.abort(); }catch(e){} }; rq.onerror = () => res(null);
    rq.onsuccess = () => { const db = rq.result; if(!db.objectStoreNames.contains("fallos")){ db.close(); return res([]); }
      const g = db.transaction("fallos", "readonly").objectStore("fallos").getAll(); g.onsuccess = () => { db.close(); res(g.result.map(e=>e.k + "|rev" + e.rev)); }; g.onerror = () => { db.close(); res(null); }; }; });
  window.__vaciaDiario24 = () => new Promise(res=>{ if(typeof indexedDB==="undefined") return res(true); const rq = indexedDB.open("ma_diario");
    rq.onupgradeneeded = () => { try{ rq.transaction.abort(); }catch(e){} }; rq.onerror = () => res(true);
    rq.onsuccess = () => { const db = rq.result; if(!db.objectStoreNames.contains("fallos")){ db.close(); return res(true); }
      const t = db.transaction("fallos", "readwrite"); t.objectStore("fallos").clear(); t.oncomplete = () => { db.close(); res(true); }; t.onerror = () => { db.close(); res(true); }; }; });
  window.__cola24 = () => typeof DIARIO!=="undefined" ? DIARIO.cola.then(()=>DIARIO.cola) : Promise.resolve(null);
  window.__lee24 = async () => { if(typeof diarioLee==="function") await diarioLee(); await __cola24(); if(typeof refrescaFallo==="function") refrescaFallo(); return true; };
  window.__limpia24 = async () => { Object.keys(localStorage).filter(x=>x.indexOf(ALM_PRE + DUENO + "/fallo_sec")===0).forEach(x=>localStorage.removeItem(x));
    try{ Object.keys(sessionStorage).filter(x=>/fallo/.test(x)).forEach(x=>sessionStorage.removeItem(x)); }catch(e){}
    await __vaciaDiario24(); delete FALLO_MEM_POR[DUENO]; cargaFallo(); await __lee24(); return true; };
  window.__sinEspacio24 = () => { const s0 = window.__s0_24 = window.__s0_24 || Storage.prototype.setItem;
    Storage.prototype.setItem = function(k, v){ if(String(k).indexOf(ALM_PRE + DUENO + "/fallo_sec")===0) throw new DOMException("lleno QA24", "QuotaExceededError"); return s0.call(this, k, v); }; return true; };
  window.__conEspacio24 = () => { if(window.__s0_24) Storage.prototype.setItem = window.__s0_24; return true; };
  window.__ficha24 = rev => { const f = fichaRecepcion(rev); f.rev = rev; return f; };
  `;
  const prep = p => p.evaluate(P=>(0,eval)(P), PREP);
  return {
  async "AUD13H-R24"(nav, base){
    const cs = [];
    await paso(cs, "AUD13.H1 (R24-AUD-03, mutante M131c) alergia a leche, única declarada la zanahoria: «Agrega la mezcla que compraste.», «Agrega el caldo que compraste.» y «Agrega la base que compraste.» NO son compatibles (producto comprado sin declarar: composición no confirmada). Controles: «Agrega la mezcla.» compatible; sin restricciones, «Agrega la mezcla que compraste.» compatible",
      async ()=>{ const E = await abre(nav, base);
        try{ const r = await E.pag.evaluate(async ()=>{ await new Promise(ok=>cargaCatalogo(()=>ok()));
            S.alimentos = S.alimentos.filter(a=>a.ref!=="fdc:170393"); const z = desdeCatalogo(catPorId("fdc:170393"));
            const c = (al, pasos) => { __adulto(); S.prefs.alergias = al; S.prefs.miembros = []; S.prefs.estilo = ""; S.prefs.disgustos = []; sincronizaHogar(); guardar("prefs");
              if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); const x = compatibilidad({nombre:"Puré de zanahoria QA24", ing:[{alim:z, g:100}], pasos}); return {estado: x.estado, motivo: (x.motivosEstrictos[0]||"").slice(0, 120)}; };
            return {mezcla: c(["leche"], ["Pela la zanahoria.", "Agrega la mezcla que compraste."]), caldo: c(["leche"], ["Pela la zanahoria.", "Agrega el caldo que compraste."]),
              baseC: c(["leche"], ["Pela la zanahoria.", "Agrega la base que compraste."]), control: c(["leche"], ["Pela la zanahoria.", "Agrega la mezcla."]),
              sinRestr: c([], ["Pela la zanahoria.", "Agrega la mezcla que compraste."])}; });
          const ok = ["mezcla", "caldo", "baseC"].every(k=>r[k].estado!=="compatible") && r.control.estado==="compatible" && r.sinRestr.estado==="compatible";
          return {ok, det: r}; }
        finally{ await cierra(E); } });
    await paso(cs, "AUD13.H2 (R24-AUD-06/07, mutante M133b) B (sin espacio) anota un fallo rev 8 en el diario y su aviso a A no llega todavía; A tiene un registro ROTO rev 1 y pide soltar con una copia rev 5. Esperado: A no vio rev 8 (premisa); la transacción NO borra la entrada rev 8 de B; «recetas» sigue en fallo; después, al leer el diario, una copia rev 8 sí suelta todo",
      async ()=>{ const A = await abre(nav, base); const B = await pestana(A.ctx, base);
        try{ await prep(A.pag); await prep(B); await A.pag.evaluate(()=>__limpia24()); await B.evaluate(()=>__lee24());
          await A.pag.evaluate(()=>{ marcaFallo("recetas", {ficha:true, seq:1, gen:DUENO, rev:1}); rompeSellosFallo("recetas"); refrescaFallo();
            if(DIARIO.canal) DIARIO.canal.onmessage = null; return true; });   // el aviso de B no llega a A (todavía)
          await B.evaluate(async ()=>{ __sinEspacio24(); try{ marcaFallo("recetas", {ficha:true, seq:1, gen:DUENO, rev:8}); await __cola24(); } finally { __conEspacio24(); } return true; });
          await espera(200);
          const r = await A.pag.evaluate(async ()=>{ const vio8 = ((DIARIO.cache[DUENO] || {}).recetas || []).some(x=>x.rev===8);
            const s5 = sueltaFallo("recetas", __ficha24(5)); await __cola24(); const crudo = await __diarioCrudo24();
            await __lee24(); const e5 = estadoSeccion("recetas");
            const s8 = sueltaFallo("recetas", __ficha24(8)); await __cola24(); const crudo8 = await __diarioCrudo24(); await __lee24();
            return {vio8, s5, crudo, e5, s8, crudo8, e8: estadoSeccion("recetas"), regs: __regs24("recetas")}; });
          const ok = r.vio8===false && r.s5===false && Array.isArray(r.crudo) && r.crudo.includes("recetas|rev8") && r.e5==="fallo"
            && r.e8!=="fallo" && Array.isArray(r.crudo8) && r.crudo8.length===0 && r.regs.length===0;
          return {ok, det: r}; }
        finally{ await cierra(A); } });
    await paso(cs, "AUD13.H3 (R24-AUD-09, mutante M135b) «Agregar lo que comí»: se suma con clic real la receta «Arroz QA24 H3» (1 porción); antes de «Guardar comida» la receta se elimina (otra pestaña). Esperado: lo guardado NO vale 0 kcal exactas: sus 6 dimensiones quedan sin dato (falta = kcal, prot, carb, gras, fib, sod). Control: con la receta presente, 100 kcal exactas",
      async ()=>{ const E = await abre(nav, base);
        try{ const guarda = async (borra) => E.pag.evaluate(async (borra)=>{ __adulto(); S.prefs.alergias = []; S.prefs.miembros = []; sincronizaHogar();
              S.alimentos = S.alimentos.filter(a=>a.id!=="qa24-h3a").concat({id:"qa24-h3a", nombre:"Arroz QA24 H3", cat:"Cereales", kcal:100, prot:10, carb:20, gras:1, fib:1, sod:1});
              S.recetas = S.recetas.filter(r=>r.id!=="qa24-h3").concat({id:"qa24-h3", nombre:"Arroz QA24 H3", porciones:1, ing:[{alim:"qa24-h3a", g:100}], pasos:["Cocer."]});
              S.registro = []; guardar("prefs", "alimentos", "recetas", "registro"); render();
              modalAgregarComida({tipo:"rec", id:"qa24-h3", cant:1, unidad:"por"}); document.querySelector("#mc-sumar").click();
              if(borra){ S.recetas = S.recetas.filter(r=>r.id!=="qa24-h3"); guardar("recetas"); }
              document.querySelector("#mc-guardar").click(); const x = S.registro[S.registro.length - 1];
              return x ? {nombre: x.nombre, nut: x.nut} : null; }, borra);
          const b = await guarda(true), c = await guarda(false);
          const K = ["kcal","prot","carb","gras","fib","sod"];
          const ok = !!b && K.every(k=>(b.nut.falta||[]).includes(k)) && !!c && c.nut.kcal===100 && (c.nut.falta||[]).length===0;
          return {ok, det: {borrada: b, control: c}}; }
        finally{ await cierra(E); } });
    return {checks: cs}; }
  };
};
