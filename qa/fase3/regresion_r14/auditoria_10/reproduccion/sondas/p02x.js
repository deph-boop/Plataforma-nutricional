/* ESPERADO (antes de ejecutar): negativos false; positivos true; regresión: lista de productos reales que cambian (se revisa a mano) */
await new Promise(ok=>cargaCatalogo(()=>ok()));
const RDO = typeof refDeOferta==="function" ? refDeOferta : x => x.ean ? "ean:"+x.ean : "sw:"+x.url;
const F = o => frescoSinEtiqueta(Object.assign({tienda:"Jumbo"}, o));
const z = {al:"fdc:170393", nombre:"Zanahorias granel", ean:"117"};
const R = {
  damascos: F({al:"fdc:173941", nombre:"Damascos granel", ean:"2000000000011"}),
  tomate: F({al:"fdc:170057", nombre:"Tomate granel", ean:"2000000000011"}),
  zEnvTxtTrue: F(Object.assign({}, z, {envasado:"true"})), zEnvTrue: F(Object.assign({}, z, {envasado:true})), zEnvSi: F(Object.assign({}, z, {envasado:"Sí"})), zEnv1: F(Object.assign({}, z, {envasado:1})),
  zEnvInvalido: F(Object.assign({}, z, {envasado:"quizás"})), zEnvObjeto: F(Object.assign({}, z, {envasado:{v:1}})),
  ensaladaPreparada: F({al:"fdc:170393", nombre:"Ensalada preparada de zanahoria", ean:"2000000000028"}),
  conAderezo: F({al:"fdc:170393", nombre:"Zanahoria rallada con aderezo", ean:"2000000000035"}),
  conAditivos: F({al:"fdc:170393", nombre:"Zanahoria granel con aditivos", ean:"118"}),
  marinada: F({al:"fdc:170393", nombre:"Zanahorias marinadas", ean:"119"}),
  /* positivos */
  zanahoria117: F(z), zEnvTxtFalse: F(Object.assign({}, z, {envasado:"false"})), zEnvFalse: F(Object.assign({}, z, {envasado:false})), zEnvNull: F(Object.assign({}, z, {envasado:null})), zEnvNo: F(Object.assign({}, z, {envasado:"no"}))
};
/* identidad de tienda: el 117 de Jumbo y el 117 de Lider */
R.refJumbo = RDO({tienda:"Jumbo", ean:"117", url:"https://qa21.invalid/j"}); R.refLider = RDO({tienda:"Lider", ean:"117", url:"https://qa21.invalid/l"});
R.refGtin = [RDO({tienda:"Jumbo", ean:"7800000000017"}), RDO({tienda:"Lider", ean:"7800000000017"})];
R.refLocalSinTienda = RDO({ean:"117", url:"https://qa21.invalid/x"});
/* registro creado desde la tienda Jumbo con código local: no se reutiliza para el 117 de Lider */
{ __h21({al:["maní"]}); S.alimentos = S.alimentos.filter(z=>!/^ean:117/.test(z.ref||""));
  const xJ = normalizaProductoSW({tienda:"Jumbo", url:"https://qa21.invalid/j", nombre:"Producto local QA21", marca:"Marca QA21", ean:"117", precio:990, tam:300, u:"g", disp:1, cat:0});
  const xL = normalizaProductoSW({tienda:"Lider", url:"https://qa21.invalid/l", nombre:"Producto local QA21", marca:"Marca QA21", ean:"117", precio:990, tam:300, u:"g", disp:1, cat:0});
  const a = __prod21("qa21-local", {nombre:"Producto local QA21", marca:"Marca QA21", ref: RDO(xJ), envase:{cant:300, u:"g"}, ingredientes:"avena"}); a.etiquetaOk = revisionEtiqueta(a, ["maní"], []); guardar("alimentos");
  R.localJumbo = __conSW([xJ, xL], ()=>{ const pJ = productoComoAlimento({nombre:a.nombre, cat:a.cat}, xJ), pL = productoComoAlimento({nombre:a.nombre, cat:a.cat}, xL);
    return {jumboRevisada: !!pJ.etiquetaOk, liderRevisada: !!pL.etiquetaOk, liderRef: pL.ref, mismos: publicadosMismoCodigo(alimento("qa21-local")).map(x=>x.tienda)}; }); }
/* regresión amplia: todos los productos reales de la tienda */
await new Promise(ok=>{ const t = setInterval(()=>{ if(SW_ESTADO==="listo"){ clearInterval(t); ok(); } }, 50); cargaSuperWeb(); });
const si = []; let n = 0; SW.items.forEach(x=>{ if(frescoSinEtiqueta(x)){ n++; si.push([x.tienda, x.nombre, x.al, x.ean||""].join(" | ")); } });
R.regresion = {total: SW.items.length, frescos: n, lista: si};
return R;
