/* PROTOTIPO (2026-12-10): plato de la receta dibujado en píxeles con código, sin fotos de terceros.
   Mesa de madera + vajilla según el tipo (pocillo para sopas, plato beige para fondos, plato chico para ensaladas,
   plato blanco para postres, vaso de vidrio para bebidas) + los ingredientes principales encima.
   dibujoReceta({id, nombre, momento}, [[nombreAlimento, gramos], ...]) → SVG (72×48 píxeles lógicos). */
(function(global){
const W = 72, H = 48;
function semilla(t){ let h = 2166136261; for(const c of String(t)){ h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h>>>0; }
function azar(seed){ let a = seed; return ()=>{ a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a>>>15, 1 | a); t = t + Math.imul(t ^ t>>>7, 61 | t) ^ t; return ((t ^ t>>>14)>>>0) / 4294967296; }; }
const sinT = s => String(s).normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase();

/* qué se dibuja según el nombre del alimento (orden: primero lo más específico) */
const TIPOS = [
  [/salsa de tomate|pure de tomate|tomate triturado/,"salsa"],[/sal\b|aceite|especias|oregano|comino|pimienta|agua\b|caldo en cubo|vinagre/,null],
  [/perejil|cilantro|albahaca|ciboulette|cebollin/,"hierba"],[/molido|albondiga/,"albondiga"],[/pavo|pollo|pechuga|trutro/,"pollo"],
  [/vacuno|posta|carne|lomo|asiento|cerdo/,"carne"],[/salmon|merluza|reineta|pescado|jurel|atun/,"pescado"],[/huevo/,"huevo"],
  [/papa/,"papa"],[/arroz/,"arroz"],[/fideo|pasta|tallarin|espagueti/,"fideo"],[/poroto negro|porotos, negro/,"poroto_negro"],
  [/poroto|lenteja|garbanzo/,"legumbre"],[/brocoli/,"brocoli"],[/zanahoria/,"zanahoria"],[/pimiento|pimenton/,"pimenton"],
  [/cebolla/,"cebolla"],[/tomate/,"tomate"],[/lechuga|espinaca|acelga|repollo|rucula/,"hoja"],[/choclo|maiz/,"choclo"],
  [/palta|aguacate/,"palta"],[/zapallo/,"zapallo"],[/avena|pan\b|marraqueta/,"pan"],[/queso/,"queso"]];
function tipoDe(nombre){ const t = sinT(nombre); for(const [re,k] of TIPOS) if(re.test(t)) return k; return "otro"; }
const GRUPO = {albondiga:"prot",pollo:"prot",carne:"prot",pescado:"prot",huevo:"prot",papa:"carb",arroz:"carb",fideo:"carb",
  poroto_negro:"carb",legumbre:"carb",choclo:"carb",pan:"carb",brocoli:"veg",zanahoria:"veg",pimenton:"veg",cebolla:"veg",tomate:"veg",
  hoja:"veg",palta:"veg",zapallo:"veg",queso:"prot",otro:"veg"};

/* sprites: letras = colores; "." = transparente */
const PAL = {
  B:"#8b4a2b", b:"#5e2f1a", h:"#b0683f",              // carne
  O:"#9a5a35", o:"#5a321e", k:"#c98552",              // albóndiga
  P:"#e2c08a", p:"#b98f56", q:"#f2dcae",              // pollo
  Y:"#ecd27e", y:"#c9a24e", z:"#f7e7a8",              // papa
  G:"#3f8f3a", g:"#2a6328", s:"#86b86c",              // brócoli
  R:"#d0352b", r:"#9e2b20", t:"#ef6a52",              // pimentón / tomate
  C:"#efe6f2", c:"#cbbfd3",                           // cebolla
  E:"#f6df7c", e:"#fff6d8",                           // huevo
  V:"#4f9a40", v:"#2f6e28",                           // hierba / hoja
  W:"#f6f2e8", w:"#dcd4c0",                           // arroz
  N:"#2c2433", n:"#4a3d52",                           // poroto negro
  L:"#a8743f", l:"#7a522c",                           // legumbre
  F:"#e9c35c", f:"#c79c38",                           // fideo / choclo
  K:"#e57f2c", A:"#7fae45", a:"#c6d87a",              // zanahoria · palta
  S:"#e9d6c6", T:"#c9ad97", Q:"#f4d35e", U:"#c98b4a", u:"#9c6533"}; // pescado · queso · pan
const SPR = {
  carne:["..bbbb..",".bBhBBb.","bBBBBhBb",".bBBBBb.","..bbbb.."],
  carne_tira:["bBhBb",".bBb."],
  albondiga:["..ooo..",".oOkkOo.","oOkkOOOo","oOOkOOOo","oOOOOOOo",".oOOOOo.","..ooo.."],
  pollo:[".pppp.","pPqPPp","pPPPqp",".pppp."],
  pescado:[".TTTTT.","TSSSSST","TSSSSST",".TTTTT."],
  huevo:[".ee.","eEEe",".ee."], huevo_hilo:["EeE"],
  papa:[".yyy.","yYzYy","yYYYy","yYYzy",".yyy."], papa_rodaja:[".YY.","YzYY",".YY."],
  arroz:["..W..",".WwW.","WWwWW"],
  brocoli:[".gGg.","GGgGG","gGGgG","GgGGg",".sss.","..s.."],
  zanahoria:["KK","KK"], pimenton:["tR","Rr"], tomate:[".tR.","RRRr",".rr."],
  cebolla:["Cc"], hierba:["V"], hoja:[".V.","VvV",".V."], choclo:["FF","Ff"],
  poroto_negro:["Nn"], legumbre:["Ll"], fideo:["F.F","fFf"], palta:["Aa","AA"], zapallo:["KK","Kk"],
  pan:["UUU","Uuu"], queso:["QQ","QQ"], otro:["s"]};

function lienzo(){ const g = []; for(let y=0;y<H;y++) g.push(new Array(W).fill(null)); return g; }
function pon(g,x,y,c){ x|=0; y|=0; if(x>=0 && x<W && y>=0 && y<H && c) g[y][x] = c; }
function dentro(x,y,cx,cy,rx,ry){ const dx = (x+.5-cx)/rx, dy = (y+.5-cy)/ry; return dx*dx+dy*dy <= 1; }
function elipse(g,cx,cy,rx,ry,col){ for(let y=0;y<H;y++) for(let x=0;x<W;x++) if(dentro(x,y,cx,cy,rx,ry)) pon(g,x,y,typeof col==="function" ? col(x,y) : col); }
function sprite(g,nombre,x,y){ const s = SPR[nombre] || SPR.otro; s.forEach((fila,j)=>[...fila].forEach((ch,i)=>{ if(ch!==".") pon(g, x+i, y+j, PAL[ch]); })); }

function mesa(g, rnd){
  const tonos = ["#8a5a3b","#7f5236","#94633f","#875839"];
  for(let y=0;y<H;y++){
    const tabla = Math.floor(y/12), base = tonos[tabla % tonos.length];
    for(let x=0;x<W;x++) g[y][x] = y%12===11 ? "#4e2f1c" : base;
  }
  for(let k=0;k<26;k++){ const y = Math.floor(rnd()*H); if(y%12===11) continue; const x0 = Math.floor(rnd()*W), largo = 4+Math.floor(rnd()*12);
    for(let x=x0;x<Math.min(W,x0+largo);x++) g[y][x] = rnd()<.5 ? "#6b432a" : "#a5734c"; }
  for(let k=0;k<2;k++){ const x = 4+Math.floor(rnd()*(W-8)), y = 2+Math.floor(rnd()*(H-6)); if(y%12>8) continue; pon(g,x,y,"#5a3823"); pon(g,x+1,y,"#5a3823"); pon(g,x,y+1,"#6b432a"); }
}
function vajillaDe(r, nombres){
  const t = sinT(r.nombre + " " + (r.momento||""));
  if(/\b(jugo|batido|licuado|smoothie|limonada|te|cafe)\b/.test(t)) return "vaso";
  if(/sopa|crema|cazuela|ajiaco|caldo|consome|carbonada|charquican|chupe|valdiviano/.test(t)) return "pocillo";
  if(r.momento==="postre" || /postre|flan|leche asada|mousse|kuchen|torta|queque/.test(t)) return "postre";
  if(r.momento==="ensalada" || /^ensalada/.test(t)) return "chico";
  return "llano";
}
/* reparte n sprites dentro de una elipse, evitando montar demasiado */
function esparce(g, rnd, nombre, n, cx, cy, rx, ry){
  for(let k=0;k<n;k++){ let x, y, i = 0;
    do { x = cx + (rnd()*2-1)*rx; y = cy + (rnd()*2-1)*ry; i++; } while(i<20 && !dentro(x,y,cx,cy,rx,ry));
    const s = SPR[nombre] || SPR.otro; sprite(g, nombre, Math.round(x - s[0].length/2), Math.round(y - s.length/2)); }
}
function dibujoReceta(r, ings){
  const rnd = azar(semilla(r.id || r.nombre)), g = lienzo();
  mesa(g, rnd);
  const items = ings.map(([nom, gr])=>({k: tipoDe(nom), g: +gr||0})).filter(x=>x.k);
  const porTipo = {}; items.forEach(x=>{ porTipo[x.k] = (porTipo[x.k]||0) + x.g; });
  const tipos = Object.keys(porTipo).sort((a,b)=>porTipo[b]-porTipo[a]);
  const vaj = vajillaDe(r, ings.map(x=>x[0]));
  const cx = 36, cy = 23;
  if(vaj==="pocillo"){
    elipse(g, cx+2, cy+5, 23, 14, "#5a3823");                                    // sombra
    elipse(g, cx, cy+3, 21, 14, (x,y)=> y < cy ? null : (x < cx-8 ? "#e3d1ad" : x > cx+10 ? "#c3ad84" : "#d8c49d"));   // cuerpo
    elipse(g, cx, cy, 22, 11, "#a88d63"); elipse(g, cx, cy, 21, 10, "#ece0c4");  // borde
    const caldo = porTipo.salsa ? ["#c44a2e","#a6381f","#e07050"] : ["#d9a246","#b8822e","#efc46c"];
    elipse(g, cx, cy+.5, 18, 8, (x,y)=> dentro(x,y,cx,cy+.5,17,7) ? caldo[0] : caldo[1]);
    const total = tipos.reduce((t,k)=>t+porTipo[k],0) || 1;
    tipos.filter(k=>k!=="salsa" && k!=="hierba").forEach(k=>{
      const n = Math.max(2, Math.min(9, Math.round(porTipo[k]/total*22)));
      const nom = k==="carne" ? "carne_tira" : k==="papa" ? "papa_rodaja" : k==="huevo" ? "huevo_hilo" : k==="pimenton" ? "pimenton" : k;
      esparce(g, rnd, nom, n, cx, cy+.5, 14, 5);
    });
    if(porTipo.hierba) esparce(g, rnd, "hierba", 14, cx, cy+.5, 15, 6);
    [[cx-9,cy-3],[cx-8,cy-3],[cx+6,cy+3]].forEach(([x,y])=>pon(g,x,y,caldo[2]));   // brillo
    for(let k=0;k<3;k++){ const x0 = cx-8+k*8; [[0,-14],[1,-15],[0,-16],[-1,-17],[0,-18]].forEach(([dx,dy])=>pon(g,x0+dx,cy+dy,"#e9e2d6")); }   // vapor
  } else if(vaj==="vaso"){
    elipse(g, cx+2, cy+12, 11, 4, "#5a3823");
    for(let y=cy-14;y<=cy+11;y++) for(let x=cx-9;x<=cx+9;x++) pon(g,x,y, x===cx-9||x===cx+9 ? "#cfe6ef" : y<cy-8 ? "#e8f4f8" : "#e9a23b");
    elipse(g, cx, cy-14, 9, 2.5, "#f4fbfd");
  } else {
    const blanco = vaj==="postre", chico = vaj==="chico";
    const rx = chico ? 21 : 27, ry = chico ? 13 : 17;
    elipse(g, cx+2, cy+3, rx+1, ry, "#5a3823");
    elipse(g, cx, cy, rx, ry, blanco ? "#a9a9a2" : "#a88d63");
    elipse(g, cx, cy, rx-1, ry-1, blanco ? "#f7f7f4" : "#e9dcc0");
    elipse(g, cx, cy, rx-6, ry-4.5, blanco ? "#dcdcd6" : "#d4c19c");
    elipse(g, cx, cy+.6, rx-6.5, ry-5, blanco ? "#ffffff" : "#f2e8d2");
    const irx = rx-8, iry = ry-6;
    if(porTipo.salsa) elipse(g, cx-7, cy+.5, irx*.62, iry*.75, (x,y)=> dentro(x,y,cx-7,cy+.5,irx*.62-1,iry*.75-1) ? (rnd()<.08 ? "#e0604a" : "#c0392b") : "#9e2b20");
    const grupos = {prot:[], carb:[], veg:[]}; tipos.forEach(k=>{ if(k!=="salsa" && k!=="hierba") grupos[GRUPO[k]||"veg"].push(k); });
    const zonas = {prot:[cx-7, cy+.5, irx*.42, iry*.55], carb:[cx+8, cy-3, irx*.42, iry*.35], veg:[cx+8, cy+4.5, irx*.42, iry*.3]};
    if(!grupos.carb.length) zonas.veg = [cx+8, cy, irx*.42, iry*.6];
    if(!grupos.veg.length) zonas.carb = [cx+8, cy, irx*.42, iry*.6];
    ["carb","veg","prot"].forEach(gk=> grupos[gk].forEach((k,i)=>{
      const n = Math.max(3, Math.min(gk==="prot" ? 7 : 8, Math.round(porTipo[k]/60)));
      const [zx,zy,zrx,zry] = zonas[gk]; esparce(g, rnd, k, n, zx + i*3, zy + i*2, zrx, zry); }));
    if(porTipo.hierba) esparce(g, rnd, "hierba", 8, cx, cy, irx*.8, iry*.7);
  }
  // a SVG, juntando píxeles iguales seguidos de cada fila
  let rects = "";
  for(let y=0;y<H;y++){ let x = 0; while(x<W){ const c = g[y][x]; let k = x+1; while(k<W && g[y][k]===c) k++; if(c) rects += `<rect x="${x}" y="${y}" width="${k-x}" height="1" fill="${c}"/>`; x = k; } }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges" role="img" aria-label="Dibujo del plato: ${String(r.nombre).replace(/"/g,"")}">${rects}</svg>`;
}
global.dibujoReceta = dibujoReceta; global.tipoDe = tipoDe;
})(typeof window !== "undefined" ? window : globalThis);
