const M = require(__dirname + '/motor7.cjs')(process.argv[2], ['listaIngredientes','clasificaComposicion']);
const L = ["Arroz, sin información","Arroz, condimentos de la abuela","Arroz, mezcla de especias","Arroz, sabor natural","Arroz, sal, aceite","Harina de trigo, azúcar, leche en polvo",
 "Chocolate (cacao, azúcar, leche), maní","Arroz, especias (pimienta, comino)","Arroz, salsa de tomate","Arroz, salsa","Arroz, salsa de la abuela","Pollo con salsa","Arroz, aceite vegetal",
 "Arroz, especias","Arroz, sazonador","Arroz, aroma idéntico al natural","Arroz, colorante (caramelo)","Arroz, no informa","Arroz, ?","Arroz, etc.","Arroz, mezcla de arroz y quínoa"];
for(const x of L){ const r = M.listaIngredientes(x); console.log(`«${x}» → ok=${r.ok} ${r.motivo||""} ${JSON.stringify((r.clases||[]).map(c=>c.clase))}`); }
