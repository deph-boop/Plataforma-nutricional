// Bloque B (R10-02 · R10-03 · R10-06): revisiones de etiqueta sin procedencia, ficha completa de seguridad de los precios
// guardados, envase desconocido y precios de productos concretos sin URL ni código. Esperados según las reglas del
// propietario: con una alergia en el hogar, un producto envasado solo es compatible con una revisión DEMOSTRABLE de esa
// composición y ese producto; la falta de datos nunca es «sin alérgenos». Cada caso negativo tiene su control positivo.
export default h => {
  const {abre, paso, espera, ayuda7, HTML, AYUDA} = h;
  const PREP = String.raw`
  window.__ali11 = () => ({id:"qa11-env", ref:"ean:7800000011101", nombre:"Galleta QA11 de arroz", marca:"Marca QA11", cat:"Cereales", gramosPorUnidad:300, kcal:380, prot:7, carb:80, gras:3, fib:2, ingredientes:["arroz","sal"]});
  window.__prep11 = () => { __adulto(); S.prefs.alergias = ["leche"]; S.prefs.miembros = []; sincronizaHogar(); S.prefs.franjas = ["Desayuno","Almuerzo","Once"]; S.prefs.presupuesto = 80000; S.prefs.sinLimite = false;
    S.alimentos = S.alimentos.filter(x=>!/^qa11-/.test(x.id)).concat(__ali11(), {id:"qa11-alt", nombre:"Tostada QA11 alternativa", cat:"Cereales", kcal:350, prot:8, carb:75, gras:2, ref:"qa:alt11"},
      {id:"qa11-arroz", nombre:"Arroz QA11", cat:"Cereales", kcal:360, prot:7, carb:78, gras:1, fib:1});
    S.recetas = S.recetas.filter(r=>!/^qa11-/.test(r.id)).concat(["Desayuno","Almuerzo","Once"].flatMap(f=>[1,2,3].map(j=>({id:"qa11-ok-"+f+j, nombre:"Arroz QA11 "+f+" "+j, porciones:1, ing:[{alim:"qa11-arroz", g:60+10*j}], pasos:["Cocer."], franja:[f]}))),
      {id:"qa11-rec", nombre:"Colación QA11 galleta", porciones:1, ing:[{alim:"qa11-env", g:60}], pasos:["Servir."], franja:["Desayuno"]});
    guardar("alimentos","recetas","prefs"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); COMPRA_MEMO = null; };
  // la revisión «antigua»: huella de la composición ACTUAL (coincide), sin equipo ni producto (sin procedencia)
  window.__vieja11 = a => ({alergias:["leche"], fecha:"2026-10-01", version: versionComposicion(a)});
  window.__comp11 = () => { if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); const a = alimento("qa11-env");
    return {vigente: !!etiquetaVigente(a), comp: compatibilidad(receta("qa11-rec")).estricta ? "no" : "compatible", guardada: !!(a && a.etiquetaOk), fecha: a && a.etiquetaOk ? a.etiquetaOk.fecha || null : null}; };
  window.__sw11 = o => Object.assign({tienda:"Jumbo", url:"https://qa11.invalid/p/galleta", ean:"7800000011101", nombre:"Galleta QA11 de arroz 300 g", marca:"Marca QA11", tam:300, u:"g", precio:1290, disp:1, pk:1290}, o||{});
  window.__ponSW11 = items => { if(!SW) SW = {items:[], tiendas:{}}; SW.items = (SW.items||[]).filter(y=>!/qa11\.invalid/.test(y.url||"")).concat(items); SW._porAl = null; SW._porUrl = null; if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); COMPRA_MEMO = null; };
  window.__quitaSW11 = () => { if(SW && SW.items){ SW.items = SW.items.filter(y=>!/qa11\.invalid/.test(y.url||"")); SW._porAl = null; SW._porUrl = null; } if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); COMPRA_MEMO = null; };
  // un precio guardado DESDE el producto de la tienda (la misma función que usa el botón de supermercado online)
  window.__guardaPrecio11 = x => { S.precios = (S.precios||[]).filter(p=>p.alim!=="qa11-arroz").concat(Object.assign({id:"qa11-p", alim:"qa11-arroz", tienda:x.tienda, tipo:"ref", precio:x.precio, cant:x.tam, unidad:"g", merma:0, mermaTipo:"pct",
      fecha: hoyISO(), oferta:false, origen:"super-web", nota:x.nombre, url:x.url}, fichaPrecio(x))); guardar("precios"); };
  window.__ofrece11 = () => { if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); COMPRA_MEMO = null; return opcionesCompra("qa11-arroz", 1000).some(o=>o.precio && o.precio.id==="qa11-p"); };`;
  return {
  async "ETQ-R11"(nav, base){
    const cs = [], act = {};
    const P = await abre(nav, base); await ayuda7(P.pag); const pg = P.pag;
    const prep = async () => { await pg.addScriptTag({content: PREP}); await pg.evaluate(()=>__prep11()); };
    const recarga = async () => { await pg.reload(); await pg.waitForFunction(()=>typeof S!=="undefined" && typeof render==="function"); await espera(600); await pg.addScriptTag({content: AYUDA}); await ayuda7(pg); await pg.addScriptTag({content: PREP}); };
    await prep();
    const marca = await pg.evaluate(()=>!!ALM.raw("etq_v10"));   // la migración YA terminó en este equipo
    act.migracionTerminada = marca;

    // ── R10-02: la revisión antigua llega DESPUÉS de la migración, por cada vía ──
    await paso(cs, "R10-02 · IMPORTAR un respaldo cuya revisión antigua tiene la huella correcta pero NO tiene procedencia (llega con la migración ya terminada): no da compatibilidad con la alergia a la leche; la revisión se conserva (pendiente) y la pantalla pide revisar", async ()=>{
      // el producto viene SOLO en el respaldo (este equipo no lo tiene): su revisión entra tal cual, sin unirse con otra
      const resp = await pg.evaluate(()=>{ const d = {}; CLAVES.forEach(k=>d[k] = JSON.parse(JSON.stringify(S[k]))); const a = d.alimentos.find(x=>x.id==="qa11-env"); a.etiquetaOk = __vieja11(a);
        S.alimentos = S.alimentos.filter(x=>x.id!=="qa11-env"); guardar("alimentos"); return JSON.stringify({datos: d}); });
      await pg.evaluate(()=>{ SUBVISTA = null; ir("perfil"); render(); });
      await pg.setInputFiles("#archivo-import", {name:"respaldo_qa11.json", mimeType:"application/json", buffer: Buffer.from(resp)});
      await pg.waitForSelector("#cf-si", {timeout: 10000}); await pg.click("#cf-si");
      await pg.waitForFunction(()=>{ const a = alimento("qa11-env"); return !!(a && a.etiquetaOk && a.etiquetaOk.fecha==="2026-10-01"); }, null, {timeout: 10000}).catch(()=>{});
      const r = await pg.evaluate(()=>__comp11());
      const pantalla = await pg.evaluate(()=>{ ALIM_ABIERTO = "qa11-env"; const d = document.createElement("div"); d.innerHTML = typeof vistaAlimentoDetalle==="function" ? vistaAlimentoDetalle() : ""; return {aviso: !!d.querySelector("[data-etiqueta-vieja]"), boton: !!d.querySelector("[data-etiqueta-ok]")}; });
      act.importa = {...r, pantalla, marca};
      return {ok: marca && r.guardada && r.fecha==="2026-10-01" && !r.vigente && r.comp==="no" && pantalla.aviso && pantalla.boton, det: act.importa}; });
    await paso(cs, "R10-02 · la misma revisión sin procedencia llega por SINCRONIZACIÓN (se aplica la sección «alimentos» recibida de otro equipo): no da compatibilidad", async ()=>{
      await pg.evaluate(()=>__prep11());
      const r = await pg.evaluate(()=>{ const l = JSON.parse(JSON.stringify(S.alimentos)), a = l.find(x=>x.id==="qa11-env"); a.etiquetaOk = __vieja11(a); aplicaSeccion("alimentos", l); return __comp11(); });
      act.sync = r; return {ok: r.guardada && !r.vigente && r.comp==="no", det: r}; });
    await paso(cs, "R10-02 · la misma revisión vuelve al RESTAURAR un registro desde «Eliminados por revisar»: no da compatibilidad", async ()=>{
      await pg.evaluate(()=>__prep11());
      const r = await pg.evaluate(()=>{ const a = JSON.parse(JSON.stringify(alimento("qa11-env"))); a.etiquetaOk = __vieja11(a);
        S.alimentos = S.alimentos.filter(x=>x.id!=="qa11-env"); S.prefs.borradosRevisar = (S.prefs.borradosRevisar||[]).concat({id:"br-qa11", k:"alimentos", c:"i:qa11-env", valor:a, motivo:"qa", fecha: new Date().toISOString()});
        guardar("alimentos","prefs"); const ok = restauraBorrado("br-qa11"); return {restaurado: ok, ...__comp11()}; });
      act.restaura = r; return {ok: r.restaurado && r.guardada && !r.vigente && r.comp==="no", det: r}; });
    await paso(cs, "R10-02 · la revisión sin procedencia queda guardada por EDICIÓN directa y se RECARGA la app (la migración no vuelve a correr): sigue sin dar compatibilidad", async ()=>{
      await pg.evaluate(()=>{ __prep11(); const a = alimento("qa11-env"); a.etiquetaOk = __vieja11(a); guardar("alimentos"); });
      await espera(500); await recarga(); const r = await pg.evaluate(()=>({...__comp11(), marca: !!ALM.raw("etq_v10")}));
      act.edita = r; return {ok: r.marca && r.guardada && !r.vigente && r.comp==="no", det: r}; });
    await paso(cs, "R10-02 · una revisión con procedencia de OTRO producto (otro id de alimento) no se aplica a éste", async ()=>{
      const r = await pg.evaluate(()=>{ __prep11(); const a = alimento("qa11-env"); a.etiquetaOk = Object.assign(revisionEtiqueta(a, ["leche"]), {alimento:"qa11-otro"}); guardar("alimentos"); return __comp11(); });
      act.otroProducto = r; return {ok: !r.vigente && r.comp==="no", det: r}; });
    await paso(cs, "R10-02 (control positivo) · la persona revisa el envase en ESTE equipo (botón «Revisé el envase»): compatible, y sigue compatible al recargar", async ()=>{
      await pg.evaluate(()=>{ __prep11(); TAB = "alimentos"; ALIM_ABIERTO = "qa11-env"; render(); });
      const r0 = await pg.evaluate(()=>{ const d = document.createElement("div"); d.innerHTML = vistaAlimentoDetalle(); document.body.appendChild(d); const b = d.querySelector("[data-etiqueta-ok]"); return !!b; });
      const r1 = await pg.evaluate(()=>{ const a = alimento("qa11-env"); a.etiquetaOk = revisionEtiqueta(a, ["leche"]); guardar("alimentos"); return __comp11(); });
      await espera(500); await recarga(); const r2 = await pg.evaluate(()=>__comp11());
      act.control = {boton: r0, r1, r2}; return {ok: r0 && r1.vigente && r1.comp==="compatible" && r2.vigente && r2.comp==="compatible", det: act.control}; });

    // ── R10-03: ficha completa del producto en el precio guardado; envase desconocido ──
    const CASOS = [
      {id:"composición", n:"misma marca, mismo código y envase; la tienda publica ingredientes con «leche en polvo»", x:{ingredientes:"arroz, sal, leche en polvo"}},
      {id:"alérgenos", n:"la tienda publica el campo «alergenos» con leche", x:{alergenos:"leche"}},
      {id:"trazas", n:"la tienda publica «puede contener leche» en trazas", x:{trazas:"leche"}},
      {id:"marca", n:"la tienda publica OTRA marca que la declarada en el producto revisado", x:{marca:"Marca Distinta QA11"}},
      {id:"envase", n:"el mismo código, pero un envase de 500 g (se revisó el de 300 g)", x:{tam:500, nombre:"Galleta QA11 de arroz 500 g"}},
    ];
    for(const c of CASOS) await paso(cs, `R10-03 · producto del catálogo → precio guardado → SIN conexión y tras RECARGAR (${c.id}): ${c.n}. En línea, guardado sin conexión y tras recargar, el precio NO se ofrece con alergia a la leche`, async ()=>{
      await pg.evaluate(()=>{ __prep11(); const a = alimento("qa11-env"); a.etiquetaOk = revisionEtiqueta(a, ["leche"]); guardar("alimentos"); });
      const r = await pg.evaluate(o=>{ const x = __sw11(o); __ponSW11([x]); __guardaPrecio11(x); const enLinea = __ofrece11(); __quitaSW11(); const sinRed = __ofrece11();
        const g = S.precios.find(p=>p.id==="qa11-p"); return {enLinea, sinRed, guardado: {ean: g.ean, marca: g.marca, ingredientes: g.ingredientes, alergenos: g.alergenos, trazas: g.trazas, envase: g.envase}}; }, c.x);
      await espera(400); await recarga(); const tras = await pg.evaluate(()=>{ __quitaSW11(); return __ofrece11(); });
      act["r1003-" + c.id] = {...r, tras}; return {ok: r.enLinea===false && r.sinRed===false && tras===false, det: act["r1003-" + c.id]}; });
    await paso(cs, "R10-03 (control positivo) · EXACTAMENTE el producto revisado (mismo código, marca, 300 g, sin datos nuevos): se ofrece en línea, sin conexión y tras recargar", async ()=>{
      await pg.evaluate(()=>{ __prep11(); const a = alimento("qa11-env"); a.etiquetaOk = revisionEtiqueta(a, ["leche"]); guardar("alimentos"); });
      const r = await pg.evaluate(()=>{ const x = __sw11(); __ponSW11([x]); __guardaPrecio11(x); const enLinea = __ofrece11(); __quitaSW11(); return {enLinea, sinRed: __ofrece11()}; });
      await espera(400); await recarga(); const tras = await pg.evaluate(()=>{ __quitaSW11(); return __ofrece11(); });
      act.controlFicha = {...r, tras}; return {ok: r.enLinea===true && r.sinRed===true && tras===true, det: act.controlFicha}; });
    await paso(cs, "R10-03 · revisión que NO dice qué envase se revisó (producto sin tamaño anotado) frente a un envase publicado de 500 g: la revisión no se puede demostrar para ese producto (queda por revisar, no compatible)", async ()=>{
      const r = await pg.evaluate(()=>{ __prep11(); const a = alimento("qa11-env"); delete a.gramosPorUnidad; a.etiquetaOk = revisionEtiqueta(a, ["leche"]); guardar("alimentos"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
        const x = __sw11({tam:500, nombre:"Galleta QA11 de arroz 500 g"}), s = seguridadDe(productoComoAlimento({nombre:"Galleta de arroz", cat:"Cereales"}, x));
        /* 12.ª ronda (R11-02): antes el control esperaba «compatible» para la MISMA revisión sin envase frente a un producto que
           tampoco informa tamaño: eso es justamente el error R11-02 (una revisión que no dice qué presentación se revisó
           valía). Ahora ese caso queda por revisar, y el control positivo es una revisión COMPLETA (envase de 500 g anotado). */
        const ctl = seguridadDe(productoComoAlimento({nombre:"Galleta de arroz", cat:"Cereales"}, __sw11({tam:null, u:null, nombre:"Galleta QA11 de arroz"})));
        const env0 = a.etiquetaOk.envase; a.gramosPorUnidad = 500; a.unidadMedida = "g"; a.etiquetaOk = revisionEtiqueta(a, ["leche"]); guardar("alimentos"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
        const pos = seguridadDe(productoComoAlimento({nombre:"Galleta de arroz", cat:"Cereales"}, __sw11({tam:500, nombre:"Galleta QA11 de arroz 500 g"})));
        return {estado: s.estado, envaseRevisado: env0, control: ctl.estado, positivo: pos.estado}; });
      act.envaseDesconocido = r; return {ok: r.estado!=="compatible" && r.envaseRevisado==null && r.control!=="compatible" && r.positivo==="compatible", det: r}; });

    // ── R10-06: precio manual de un producto CONCRETO sin URL ni código ──
    await paso(cs, "R10-06 · precio MANUAL de un producto concreto sin URL ni código («Manjar QA11», marca declarada, alérgenos «leche»): no se ofrece con alergia a la leche; el precio genérico (sin identidad) del mismo alimento sí; sin la alergia, el concreto vuelve (causalidad)", async ()=>{
      const r = await pg.evaluate(()=>{ __prep11(); const ts = S.tiendas.filter(t=>tiendaOk(t.nombre || t)).map(t=>t.nombre || t).slice(0, 2);
        S.precios = (S.precios||[]).filter(p=>p.alim!=="qa11-arroz").concat(
          {id:"qa11-pm", alim:"qa11-arroz", tienda: ts[0], tipo:"pag", precio:700, cant:1, unidad:"kg", merma:0, mermaTipo:"pct", fecha: hoyISO(), oferta:false, origen:"manual", nombreProducto:"Manjar QA11", marca:"Lácteos QA11", alergenos:"leche"},
          {id:"qa11-pg", alim:"qa11-arroz", tienda: ts[1], tipo:"pag", precio:1200, cant:1, unidad:"kg", merma:0, mermaTipo:"pct", fecha: hoyISO(), oferta:false, origen:"manual"});
        guardar("precios"); COMPRA_MEMO = null; SEG_MEMO.clear();
        const op = () => opcionesCompra("qa11-arroz", 1000).map(o=>({tienda:o.tienda, id: o.precio && o.precio.id, costo:o.costo}));
        const con = op(); S.prefs.alergias = []; SEG_MEMO.clear(); COMPRA_MEMO = null; const sin = op(); S.prefs.alergias = ["leche"]; SEG_MEMO.clear(); COMPRA_MEMO = null;
        return {tiendas: ts, con, sin}; });
      act.r1006 = r;
      return {ok: r.tiendas.length===2 && !r.con.some(o=>o.id==="qa11-pm") && r.con.some(o=>o.id==="qa11-pg") && r.sin.some(o=>o.id==="qa11-pm"), det: r}; });
    await paso(cs, "R10-06 · un precio de referencia GENÉRICO (ODEPA / mediana online: solo su nota) sigue disponible con la alergia y NO certifica ningún producto (no es «concreto»)", async ()=>{
      const r = await pg.evaluate(()=>({odepa: precioConcreto({origen:"odepa", nota:"Arroz grado 2 · mediana regional"}), mediana: precioConcreto({origen:"super", nota:"mediana 4 tiendas"}), manual: precioConcreto({origen:"manual"}),
        concreto: precioConcreto({origen:"manual", marca:"Lácteos QA11"}), seguroGen: precioProductoSeguro({origen:"odepa", nota:"x"}, alimento("qa11-arroz"))}));
      act.generico = r; return {ok: r.odepa===false && r.mediana===false && r.manual===false && r.concreto===true && r.seguroGen===true, det: r}; });

    // ── todas las rutas con la revisión sin procedencia (negativo) y con la revisión legítima (control) ──
    for(const [nom, legit] of [["revisión antigua SIN procedencia", false], ["(control) revisión legítima de este equipo", true]]) await paso(cs, `R10-02 · seis rutas (menú barato, menú por tienda, sustituciones, lista de compras, mayorista, granel) con ${nom}: ${legit ? "el producto se acepta en todas" : "el producto se excluye en todas"}`, async ()=>{
      const r = await pg.evaluate(lg=>{ __prep11(); const a = alimento("qa11-env"); a.etiquetaOk = lg ? revisionEtiqueta(a, ["leche"]) : __vieja11(a); guardar("alimentos");
        const x = __sw11(), x5 = __sw11({tienda:"Alvi", url:"https://qa11.invalid/p/galleta-1500", tam:300, precio:1100, pk:1100});
        S.tiendas = (S.tiendas||[]).filter(t=>!["Jumbo","Alvi"].includes(t.nombre)).concat({nombre:"Jumbo", tipo:"Supermercado", ok:true}, {nombre:"Alvi", tipo:"Mayorista", ok:true}); guardar("tiendas");
        __ponSW11([x, x5]);
        S.precios = S.precios.filter(p=>p.alim!=="qa11-env").concat(
          Object.assign({id:"qa11-e1", alim:"qa11-env", tienda:"Jumbo", tipo:"ref", precio:1290, cant:300, unidad:"g", merma:0, mermaTipo:"pct", fecha: hoyISO(), oferta:false, origen:"super-web", nota:x.nombre, url:x.url}, fichaPrecio(x)),
          Object.assign({id:"qa11-e2", alim:"qa11-env", tienda:"Alvi", tipo:"ref", precio:3300, cant:1500, unidad:"g", merma:0, mermaTipo:"pct", fecha: hoyISO(), oferta:false, origen:"super-web", nota:x5.nombre, url:x5.url}, fichaPrecio(x5)));
        guardar("precios"); SEG_MEMO.clear(); COMPRA_MEMO = null;
        const it = {k:"qa11", nombre:a.nombre, cat:a.cat}, res = {}, prueba = (k, fn) => { try{ res[k] = fn(); }catch(e){ res[k] = "error: " + String(e && e.message || e).slice(0,120); } };
        // true = EXCLUIDO en esa ruta
        prueba("menuBarato", ()=>restriccionProductoMenu(it, x)!==null);
        prueba("menuPorTienda", ()=>{ const itT = Object.assign({}, it, {ref: a.ref}); return (restriccionMenu(itT) || restriccionProductoMenu(itT, x))!==null; });   // la línea del menú enlazada al producto
        prueba("sustituciones", ()=>!sustitutos("qa11-alt", 100).some(s=>s.b.id==="qa11-env"));
        S.plan = {"0|Desayuno": {rec:"qa11-rec", porciones:1}}; guardar("plan"); COMPRA_MEMO = null;
        prueba("listaCompras", ()=>!("qa11-env" in ingredientesSemana()));
        prueba("mayorista", ()=>{ const g = granelDe("qa11-env", 300); return !g || !g.grande; });
        prueba("granel", ()=>!opcionesCompra("qa11-env", 1500).some(o=>o.precio && /qa11\.invalid/.test(o.precio.url||"")));
        S.plan = {}; guardar("plan"); return res; }, legit);
      act["rutas-" + (legit ? "control" : "vieja")] = r;
      const vals = Object.values(r), todas = vals.length===6 && vals.every(v=>v===(!legit));
      return {ok: todas, det: r}; });

    // ── perfiles protegidos: sin metas ni déficit (las reglas de seguridad no se relajan con las correcciones) ──
    await paso(cs, "Perfiles protegidos · edad desconocida, embarazo, lactancia y un integrante de 9 años: ninguna meta calórica ni déficit (objetivo «bajar» no da kcal) y el menor queda protegido; control: adulto de 30 años sin etapa sí recibe metas", async ()=>{
      const r = await pg.evaluate(()=>{ const out = {}, lee = () => { const m = metas(); return {seguro: m.seguro, kcal: m.kcal ?? null, prot: m.prot ?? null}; };
        const pon = (edad, etapa) => { __adulto(); S.perfil.edad = edad; S.perfil.etapa = etapa; S.perfil.objetivo = "bajar"; delete S.perfil.edadConflicto; delete S.perfil.etapaConflicto; S.prefs.miembros = []; sincronizaHogar(); guardar("perfil","prefs"); };
        pon(null, ""); out.edadDesconocida = lee(); pon(30, "embarazo"); out.embarazo = lee(); pon(30, "lactancia"); out.lactancia = lee();
        pon(30, ""); S.prefs.miembros = [{id:"qa11-m", nombre:"Integrante QA11", edad:9, sexo:"H", peso:30, alergias:[], excluye:[]}]; sincronizaHogar(); out.menor = {protegidos: protegidosHogar().length};
        pon(30, ""); out.control = lee(); __adulto(); return out; });
      act.protegidos = r; const prot = x => x && x.seguro===true && x.kcal==null && x.prot==null;
      return {ok: prot(r.edadDesconocida) && prot(r.embarazo) && prot(r.lactancia) && r.menor.protegidos===1 && r.control.kcal > 0, det: r}; });
    return {checks: cs, actual: act};
  }};
};
