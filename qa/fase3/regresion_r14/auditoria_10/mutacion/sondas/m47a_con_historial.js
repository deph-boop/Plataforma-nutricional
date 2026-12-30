
  // un plato propio con UNA lista de ingredientes, evaluado para el hogar dado (nada se vacía a mano: se guarda y se evalúa)
  window.__n10h = (window.__n10h || 0);
  window.__hog10h = (o) => { __adulto(); S.prefs.alergias = o.al || []; S.prefs.disgustos = o.dis || []; S.prefs.estilo = "";
    S.prefs.miembros = o.ex ? [{id:"qa10h-m", nombre:"Integrante QA10H", edad:35, sexo:"M", peso:60, alergias:[], estilo:"", excluye:o.ex}] : [];
    sincronizaHogar(); guardar("prefs"); };
  window.__plato10h = (ing, hog) => { __hog10h(hog || {}); const n = ++window.__n10h, id = "qa10h-a" + n, rid = "qa10h-r" + n;
    S.alimentos = S.alimentos.concat({id, nombre:"Plato QA10H " + n, cat:"Otros", origen:"personal", ingredientes: ing, kcal:120, prot:4, carb:20, gras:2, fib:1}); guardar("alimentos");
    __receta(rid, "Receta QA10H " + n, [{alim:id, g:80}], "Almuerzo"); guardar("recetas");
    const c = compatibilidad(receta(rid)), s = seguridadDe(alimento(id));
    return {receta: c.estado || null, alimento: s && s.estado || null}; };
  // ── M47a: lote de 100 g con base, receta de 20 g fuera del plan ──
  window.__p10h = () => { __adulto(); S.prefs.franjas = ["Almuerzo"]; S.prefs.miembros = []; S.prefs.alergias = []; S.prefs.disgustos = []; sincronizaHogar();
    S.prefs.gastos = []; S.prefs.bienvenida = {hecho:true}; S.compras = {marcados:[], quitados:[], compromisos:[]}; S.plan = {};
    S.alimentos = S.alimentos.filter(x=>x.id!=="qa10h-ar").concat({id:"qa10h-ar", nombre:"Arroz QA10H", cat:"Cereales", kcal:360, prot:7, carb:78, gras:1});
    S.recetas = S.recetas.filter(r=>r.id!=="qa10h-r20").concat({id:"qa10h-r20", nombre:"Arroz QA10H de 20 g", porciones:1, ing:[{alim:"qa10h-ar", g:20}], pasos:["Cocer."], franja:["Almuerzo"]});
    S.despensa = [{id:"qa10h-L", nombre:"Arroz QA10H", alim:"qa10h-ar", cantidad:100, unidad:"g", fecha:hoyISO(), compra:hoyISO(), verificado:true, lugar:"despensa"}];
    guardar("perfil","prefs","alimentos","recetas","despensa","compras","plan"); TAB = "despensa"; SUBVISTA = null; RECETA_ABIERTA = null; render(); };
  // corrige la cantidad con el formulario REAL de la despensa
  window.__corrige10h = async (g) => { const av = []; const a0 = window.avisa; window.avisa = m => av.push(String(m)); try{
      TAB = "despensa"; SUBVISTA = null; render(); const it = document.querySelector('[data-edita-desp="qa10h-L"]'); if(!it) return {ok:false, motivo:"sin fila"};
      it.click(); await new Promise(r=>setTimeout(r, 60)); const c = document.querySelector("#de-cant"); if(!c) return {ok:false, motivo:"sin formulario"};
      c.value = String(g); document.querySelector("#de-guarda").click(); await new Promise(r=>setTimeout(r, 60)); return {ok:true, aviso: av.join(" ")}; } finally{ window.avisa = a0; } };
  // cocina la receta de 20 g (fuera del plan) con el botón REAL «Descontar de la despensa»
  window.__consume10h = () => { const av = []; const a0 = window.avisa; window.avisa = m => av.push(String(m)); try{
      TAB = "recetas"; SUBVISTA = null; RECETA_ABIERTA = "qa10h-r20"; render(); const b = document.querySelector("#descuenta-desp"); if(!b) return {ok:false};
      b.click(); return {ok:true, aviso: av.join(" ")}; } finally{ window.avisa = a0; RECETA_ABIERTA = null; TAB = "despensa"; render(); } };
  // lo GUARDADO (la cantidad del lote en memoria y en el almacenamiento) y lo CALCULADO (lo disponible para el plan y la lista)
  window.__lote10h = () => { const d = (S.despensa||[]).find(x=>x.id==="qa10h-L") || {};
    let alm = null; try{ const v = ALM.get ? ALM.get("despensa") : JSON.parse(localStorage.getItem(claveLocal("despensa"))); const l = (Array.isArray(v) ? v : []).find(x=>x && x.id==="qa10h-L"); alm = l ? l.cantidad : null; }catch(e){ alm = "error: " + e.message; }
    return {guardada: d.cantidad==null ? null : d.cantidad, almacenada: alm, disponible: lotesDe("qa10h-ar").reduce((s, x)=>s + (x.g==null ? NaN : x.g), 0), revisar: !!d.revisarCantidad}; };
  
// sonda M47a: unión de TRES VÍAS (uneRegistro, con la base sincronizada L0), que es donde está la guardia
__p10h(); const h0 = __consume10h(); window.__G47 = []; const L0 = JSON.parse(JSON.stringify(S.despensa[0]));
const ver = async f => { S.despensa = [JSON.parse(JSON.stringify(L0))]; guardar("despensa"); await f(); return JSON.parse(JSON.stringify(S.despensa.find(x=>x.id==="qa10h-L"))); };
const A = await ver(()=>__corrige10h(60)), B = await ver(async ()=>__consume10h()), out = {};
const campos = o => Object.keys(o).filter(k=>!["id","alim","nombre","unidad","fecha","compra","verificado","lugar"].includes(k)).reduce((r,k)=>(r[k]=o[k], r), {});
for(const [k, u] of [["AB", uneRegistro("despensa", "l:qa10h-L", L0, A, B)], ["BA", uneRegistro("despensa", "l:qa10h-L", L0, B, A)]]){ S.despensa = [u]; guardar("despensa"); out[k] = Object.assign(__lote10h(), {u: campos(u)}); }
return {L0: campos(L0), h0, out, A: campos(A), B: campos(B), guardia: window.__G47 || null};
