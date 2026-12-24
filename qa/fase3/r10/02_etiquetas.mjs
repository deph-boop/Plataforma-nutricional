// Bloque B (R9-03 … R9-06): revisiones de etiqueta, contrato comercial, tamaño del envase y productos concretos sin URL.
// Esperados según las reglas del propietario (no según el motor): con una alergia en el hogar, un producto envasado solo
// es compatible si hay una revisión DEMOSTRABLE de ESA composición y ESE producto; ausencia de datos no es evidencia; un
// ingrediente declarado con el alérgeno lo vuelve incompatible. Cada caso negativo tiene su control positivo (misma
// preparación, sin el cambio que decide), para probar la causalidad.
export default h => {
  const {pestana, paso, espera, versionApp, HTML} = h;
  const BIEN = ()=>{ if(!localStorage.getItem("ma_prefs")) localStorage.setItem("ma_prefs", JSON.stringify({bienvenida:{hecho:true}})); };
  const nuevoCtx = async nav => { const c = await nav.newContext({serviceWorkers:"block", timezoneId:"America/Santiago", locale:"es-CL"}); await c.addInitScript(BIEN); return c; };
  // producto envasado NEUTRO (arroz inflado): ninguna palabra sugiere leche; lo decide solo la etiqueta
  const ALIM = `{id:"qa10-env", ref:"ean:7800000010101", nombre:"Snack QA10 de arroz inflado", marca:"Marca QA10", cat:"Cereales", gramosPorUnidad:300, kcal:380, prot:7, carb:80, gras:3, fib:2, ingredientes:["arroz inflado","sal"]}`;
  const REC = `{id:"qa10-rec", nombre:"Colación QA10 arroz", porciones:1, ing:[{alim:"qa10-env", g:30}], pasos:["Servir."], franja:["Colación"]}`;
  const COMP = `(()=>{ if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); return compatibilidad(receta("qa10-rec")).estricta ? "no" : "compatible"; })()`;
  // publicado por la tienda: mismo código que el revisado salvo que se diga otro
  const sw = o => JSON.stringify(Object.assign({tienda:"Jumbo", url:"https://qa10.invalid/p/snack-arroz", ean:"7800000010101", nombre:"Snack QA10 de arroz inflado 300 g", marca:"", tam:300, u:"g", precio:1290, disp:1}, o));
  const evalProd = x => `(()=>{ if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); const x = ${x}; const s = seguridadDe(productoComoAlimento({nombre:"Snack de arroz", cat:"Cereales"}, x)); return {estado: s.estado, motivos: s.motivos.slice(0,3), seguro: productoSeguro({nombre:"Snack de arroz", cat:"Cereales"}, x)}; })()`;
  return {
  async "ETQ-R10"(nav, base){
    const cs = [], act = {};
    /* R9-03: revisión creada SIN huella (versión anterior a la 8.ª ronda), sellada automáticamente al pasar por aa6fb3a y
       después actualizada a esta versión: debe quedar PENDIENTE hasta una revisión válida, con su historial */
    await paso(cs, "R9-03 · revisión sin huella → aa6fb3a la sella sola → actualización: queda PENDIENTE (no da compatibilidad con la alergia a la leche), conserva su fecha y alergias, la pantalla pide revisar de nuevo; una revisión nueva de la persona la vuelve válida (control)", async ()=>{
      const ctx = await nuevoCtx(nav), r = {};
      try{
        const v8 = base + versionApp("aa6fb3a");
        const p = await ctx.newPage(); await p.goto(v8 + HTML); await p.waitForFunction(()=>typeof S!=="undefined" && typeof render==="function");
        await p.evaluate(([al, rec])=>{ S.prefs.alergias = ["leche"]; const a = (0, eval)("(" + al + ")"); a.etiquetaOk = {alergias:["leche"], fecha:"2026-11-02"};
          S.alimentos = S.alimentos.filter(x=>x.id!==a.id).concat(a); S.recetas = S.recetas.filter(x=>x.id!=="qa10-rec").concat((0, eval)("(" + rec + ")"));
          guardar("prefs","alimentos","recetas"); ALM.del("etq_v8"); }, [ALIM, REC]);
        await espera(700); r.sinHuella = await p.evaluate(()=>JSON.stringify(ALM.get("alimentos").find(x=>x.id==="qa10-env").etiquetaOk));
        await p.reload(); await p.waitForFunction(()=>typeof S!=="undefined" && typeof render==="function"); await espera(700);
        r.aa6 = await p.evaluate(c=>({rev: alimento("qa10-env").etiquetaOk, vigente: etiquetaVigente(alimento("qa10-env")), comp: (0, eval)(c), marca: ALM.get("etq_v8")}), COMP);
        await p.goto(base + HTML); await p.waitForFunction(()=>typeof S!=="undefined" && typeof render==="function"); await espera(500);
        r.nueva = await p.evaluate(c=>({rev: alimento("qa10-env").etiquetaOk, vigente: etiquetaVigente(alimento("qa10-env")), comp: (0, eval)(c)}), COMP);
        // pantalla: la ficha del alimento avisa y ofrece revisar
        await p.evaluate(()=>{ ALIM_ABIERTO = "qa10-env"; if(typeof VISTA!=="undefined") VISTA = "alimentos"; render(); });
        await espera(300);
        r.pantalla = await p.evaluate(()=>{ const html = typeof vistaAlimentoDetalle==="function" ? vistaAlimentoDetalle() : ""; const d = document.createElement("div"); d.innerHTML = html;
          const v = d.querySelector("[data-etiqueta-vieja]"), b = d.querySelector("[data-etiqueta-ok]"); return {aviso: v ? v.textContent.slice(0, 200) : null, boton: !!b}; });
        // control positivo: la persona revisa el envase (misma acción que el botón)
        r.control = await p.evaluate(c=>{ const a = alimento("qa10-env"); a.etiquetaOk = revisionEtiqueta(a, ["leche"]); guardar("alimentos"); return {vigente: etiquetaVigente(a), comp: (0, eval)(c)}; }, COMP);
        await p.reload(); await p.waitForFunction(()=>typeof S!=="undefined" && typeof render==="function"); await espera(400);
        r.controlRecarga = await p.evaluate(c=>({vigente: etiquetaVigente(alimento("qa10-env")), comp: (0, eval)(c)}), COMP);
      } finally { await ctx.close(); }
      act.r903 = r;
      const sellada = r.aa6 && r.aa6.rev && r.aa6.rev.version;   // la reproducción: aa6fb3a SÍ la selló
      const ok = !!sellada && r.nueva && !r.nueva.vigente && r.nueva.comp==="no" && r.nueva.rev && r.nueva.rev.fecha==="2026-11-02" && (r.nueva.rev.alergias||[]).includes("leche")
        && r.pantalla && r.pantalla.aviso && r.pantalla.boton && r.control.vigente && r.control.comp==="compatible" && r.controlRecarga.vigente && r.controlRecarga.comp==="compatible";
      return {ok, det: r}; });

    /* R9-04 / R9-05: producto revisado (código 7800000010101, 300 g, arroz inflado y sal) frente a lo que publica la tienda */
    const ctx = await nuevoCtx(nav); const P = await pestana(ctx, base);
    await P.evaluate(([al, rec])=>{ __adulto(); S.prefs.alergias = ["leche"]; S.prefs.miembros = []; sincronizaHogar(); const a = (0, eval)("(" + al + ")");
      S.alimentos = S.alimentos.filter(x=>x.id!==a.id).concat(a); a.etiquetaOk = revisionEtiqueta(a, ["leche"]);
      S.recetas = S.recetas.filter(x=>x.id!=="qa10-rec").concat((0, eval)("(" + rec + ")")); guardar("prefs","alimentos","recetas"); }, [ALIM, REC]);
    const CASOS = [
      {id:"R9-04 principal", n:"mismo código de barras, nombre parecido, envase de 500 g y la tienda publica ingredientes nuevos con LECHE en polvo", x: sw({nombre:"Snack QA10 de arroz inflado 500 g", tam:500, ingredientes:"arroz inflado, sal, leche en polvo"}), esp: r => r.estado==="incompatible" && !r.seguro},
      {id:"R9-04 ingredientes", n:"mismo código y mismo envase, ingredientes publicados con «suero de leche»", x: sw({ingredientes:"arroz inflado, sal, suero de leche"}), esp: r => r.estado==="incompatible" && !r.seguro},
      {id:"R9-04 alergenos", n:"mismo código y envase; la tienda publica el campo «alergenos» (no «alerg») con leche", x: sw({alergenos:"leche"}), esp: r => r.estado==="incompatible" && !r.seguro},
      {id:"R9-05 tamaño", n:"mismo código, envase de 500 g y la tienda NO publica composición: el tamaño no prueba que sea la misma (queda por revisar, no incompatible)", x: sw({nombre:"Snack QA10 de arroz inflado 500 g", tam:500}), esp: r => r.estado==="desconocida" && !r.seguro},
      {id:"R9-05 marca", n:"mismo código y envase, pero la tienda publica OTRA marca que la DECLARADA en el producto revisado («Marca QA10»)", x: sw({marca:"Marca Distinta QA"}), esp: r => r.estado!=="compatible" && !r.seguro},
      {id:"R9-05 formulación", n:"mismo código y envase, formulación nueva publicada (agrega «aceite de palma»): la revisión era de otra composición", x: sw({ingredientes:"arroz inflado, sal, aceite de palma"}), esp: r => r.estado!=="compatible" && !r.seguro},
      {id:"R9-05 otro código", n:"nombre igual pero OTRO código de barras (otro producto): no hereda la revisión", x: sw({ean:"7800000010999", url:"https://qa10.invalid/p/otro"}), esp: r => r.estado!=="compatible" && !r.seguro},
      {id:"C-etiqueta-incompleta", control:true, n:"(control) mismo código y mismo envase de 300 g, la tienda solo publica el nombre (etiqueta incompleta): vale la revisión de la persona", x: sw({}), esp: r => r.estado==="compatible" && r.seguro},
      {id:"C-tamaño-escrito", control:true, n:"(control) mismo producto con el tamaño escrito distinto en el nombre («300g» pegado): sigue siendo el mismo", x: sw({nombre:"Snack QA10 de arroz inflado 300g"}), esp: r => r.estado==="compatible" && r.seguro},
    ];
    for(const c of CASOS) await paso(cs, `${c.id} · ${c.n} → ${c.control ? "compatible (la revisión aplica)" : "la revisión anterior NO confirma compatibilidad"}`, async ()=>{
      const r = await P.evaluate(e=>(0, eval)(e), evalProd(c.x)); act[c.id] = r; return {ok: c.esp(r), det: r}; });

    /* R9-06: precios de productos CONCRETOS sin URL (línea de boleta, código de barras) frente a un precio genérico */
    await paso(cs, "R9-06 · opciones de compra: el precio de una línea de BOLETA «ARROZ C/LECHE QA10 1KG» (sin URL) no se ofrece con alergia a la leche; sí el precio genérico de otra tienda; sin la alergia, la boleta (más barata) vuelve a ganar (causalidad)", async ()=>{
      const r = await P.evaluate(()=>{
        const ts = S.tiendas.filter(t=>tiendaOk(t.nombre || t)).map(t=>t.nombre || t).slice(0, 2);
        S.alimentos = S.alimentos.filter(x=>x.id!=="qa10-arroz").concat({id:"qa10-arroz", nombre:"Arroz QA10 grado 2", cat:"Cereales", kcal:350, prot:7, carb:78, gras:1, fib:1});
        S.precios = (S.precios||[]).filter(p=>p.alim!=="qa10-arroz").concat(
          {id:"qa10-pb", alim:"qa10-arroz", tienda: ts[0], tipo:"pag", precio:1000, cant:1, unidad:"kg", merma:0, mermaTipo:"pct", fecha:"2027-01-03", oferta:false, origen:"boleta", desc:"ARROZ C/LECHE QA10 1KG", ref:"qa10-boleta"},
          {id:"qa10-pg", alim:"qa10-arroz", tienda: ts[1], tipo:"pag", precio:1500, cant:1, unidad:"kg", merma:0, mermaTipo:"pct", fecha:"2027-01-03", oferta:false, origen:"manual"});
        guardar("alimentos","precios"); COMPRA_MEMO = null; if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
        const op = () => opcionesCompra("qa10-arroz", 1000).map(o=>({tienda:o.tienda, costo:o.costo}));
        const con = op(); const al0 = S.prefs.alergias; S.prefs.alergias = []; SEG_MEMO.clear(); const sin = op(); S.prefs.alergias = al0; SEG_MEMO.clear();
        return {tiendas: ts, con, sin}; });
      act.r906 = r;
      const ok = r.tiendas.length===2 && !r.con.some(o=>o.tienda===r.tiendas[0]) && r.con.some(o=>o.tienda===r.tiendas[1] && o.costo===1500)
        && r.sin.some(o=>o.tienda===r.tiendas[0] && o.costo===1000);
      return {ok, det: r}; });
    await paso(cs, "R9-06 · un precio guardado solo con CÓDIGO DE BARRAS (sin URL) de un producto enlazado que declara leche no se ofrece con alergia a la leche; el precio genérico del mismo alimento sí; sin la alergia, el del código vuelve (causalidad)", async ()=>{
      const r = await P.evaluate(()=>{
        const ts = S.tiendas.filter(t=>tiendaOk(t.nombre || t)).map(t=>t.nombre || t).slice(0, 2);
        // 13.ª ronda (R12-02): el alimento base lleva su referencia de tabla (fdc:); sin ella, «Hojuelas QA10 de arroz» es de composición desconocida
        S.alimentos = S.alimentos.filter(x=>!["qa10-yog","qa10-yogp"].includes(x.id)).concat({id:"qa10-yog", ref:"fdc:qa10-yog", nombre:"Hojuelas QA10 de arroz", cat:"Cereales", kcal:120, prot:3, carb:25, gras:1, fib:0},
          {id:"qa10-yogp", ref:"ean:7800000010202", nombre:"Postre QA10 marca X", cat:"Cereales", kcal:120, prot:3, carb:25, gras:1, fib:0, alerg:"leche"});
        S.precios = (S.precios||[]).filter(p=>p.alim!=="qa10-yog").concat(
          {id:"qa10-pe", alim:"qa10-yog", tienda: ts[0], tipo:"pag", precio:800, cant:1, unidad:"kg", merma:0, mermaTipo:"pct", fecha:"2027-01-03", oferta:false, origen:"manual", ean:"7800000010202"},
          {id:"qa10-pf", alim:"qa10-yog", tienda: ts[1], tipo:"pag", precio:1100, cant:1, unidad:"kg", merma:0, mermaTipo:"pct", fecha:"2027-01-03", oferta:false, origen:"manual"});
        guardar("alimentos","precios"); COMPRA_MEMO = null; SEG_MEMO.clear();
        const op = () => opcionesCompra("qa10-yog", 1000).map(o=>({tienda:o.tienda, costo:o.costo}));
        const con = op(); const al0 = S.prefs.alergias; S.prefs.alergias = []; SEG_MEMO.clear(); const sin = op(); S.prefs.alergias = al0; SEG_MEMO.clear();
        return {tiendas: ts, con, sin}; });
      act.r906b = r;   // control de causalidad: el precio GENÉRICO del mismo alimento (otra tienda) sí se ofrece con la alergia
      return {ok: !r.con.some(o=>o.tienda===r.tiendas[0]) && r.con.some(o=>o.tienda===r.tiendas[1] && o.costo===1100) && r.sin.some(o=>o.tienda===r.tiendas[0] && o.costo===800), det: r}; });
    await ctx.close();
    return {checks: cs, actual: act};
  }};
};
