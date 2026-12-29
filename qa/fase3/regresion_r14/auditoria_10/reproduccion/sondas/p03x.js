/* ESPERADO (antes de ejecutar): B nula → ficha sin envase, etiquetaOk false y las rutas de oferta (tarjeta, filtro, compra, ficha)
   en false; B 1.500 g sin revisión → false; B en otra tienda con tam null → false; oferta retirada A (disp 0) → no se recomienda en
   el menú por tienda; revisión importada sin procedencia → false en todas; positivos: A con su revisión → true; B 1.500 g con SU
   propio registro revisado → true para B (y A sigue true con el suyo) */
__h21({al:["maní"]}); const ean = "7800000000024";
const mk = (id, cant, o) => { const a = __prod21(id, Object.assign({nombre:"Galletas QA21 de avena", marca:"Marca QA21", ref:"ean:"+ean, envase:{cant, u:"g"}, ingredientes:"avena, azúcar, harina de trigo"}, o||{}));
  a.etiquetaOk = revisionEtiqueta(a, ["maní"], []); guardar("alimentos"); return alimento(id); };
const of = o => normalizaProductoSW(Object.assign({tienda:"Jumbo", url:"https://qa21.invalid/a", nombre:"Galletas QA21 de avena", marca:"Marca QA21", ean, precio:1990, tam:500, u:"g", disp:1}, o));
const oferta = (a, x) => { const p = productoComoAlimento({nombre:a.nombre, cat:a.cat}, x); const r = __rutas21(a, x); return {envase: p.envase || null, etiquetaOk: !!p.etiquetaOk, revisionNoAplica: p.revisionNoAplica || null, tarjeta: r.tarjeta, filtro: r.filtro, compra: r.compra, ficha: r.ficha, alimId: p.id}; };
const R = {};
{ const a = mk("qa21-galleta", 500), A = of({}), B = of({url:"https://qa21.invalid/b", tam:null, u:null});
  R.bNula = __conSW([A, B], ()=>({A: oferta(a, A), B: oferta(a, B)})); }
{ const a = mk("qa21-galleta", 500), A = of({}), B = of({url:"https://qa21.invalid/b", tam:1500});
  R.b1500SinRevision = __conSW([A, B], ()=>({A: oferta(a, A), B: oferta(a, B)})); }
{ const a = mk("qa21-galleta", 500), A = of({}), B = of({tienda:"Lider", url:"https://qa21.invalid/l", tam:null, u:null});
  R.dosTiendas = __conSW([A, B], ()=>({A: oferta(a, A), B: oferta(a, B)})); }
{ const a = mk("qa21-galleta", 500), A = of({}), B = of({tienda:"Lider", url:"https://qa21.invalid/l"});
  R.dosTiendasMismoEnvase = __conSW([A, B], ()=>({B: oferta(a, B)})); }
{ const a = mk("qa21-galleta", 500), A = of({disp:0}), B = of({url:"https://qa21.invalid/b", tam:null, u:null});
  R.retirada = __conSW([A, B], ()=>({B: oferta(a, B), Adisp: A.disp})); }
{ const a = mk("qa21-galleta", 500); a.etiquetaOk = {alergias:["maní"], restricciones:[], fecha:"2026-12-01", presentacion:{cant:500, u:"g"}}; guardar("alimentos"); if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
  const A = of({}); R.importadaSinProcedencia = __conSW([A], ()=>({ev: evidenciaRevision(alimento("qa21-galleta")), A: oferta(alimento("qa21-galleta"), A)})); }
{ const a = mk("qa21-galleta", 500); S.alimentos = S.alimentos.filter(z=>z.id!=="qa21-galleta-15");
  S.alimentos.push(Object.assign({}, JSON.parse(JSON.stringify(a)), {id:"qa21-galleta-15", envase:{cant:1500, u:"g"}})); const b = alimento("qa21-galleta-15"); b.etiquetaOk = revisionEtiqueta(b, ["maní"], []); guardar("alimentos");
  const A = of({}), B = of({url:"https://qa21.invalid/b", tam:1500});
  R.b1500ConSuRevision = __conSW([A, B], ()=>({A: oferta(alimento("qa21-galleta"), A), B: oferta(alimento("qa21-galleta-15"), B), Bdesde: productoComoAlimento({nombre:"Galletas QA21 de avena", cat:"Abarrotes"}, B).etiquetaOk ? "revisada" : "no"})); 
  S.alimentos = S.alimentos.filter(z=>z.id!=="qa21-galleta-15"); guardar("alimentos"); }
return R;
