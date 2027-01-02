// QA fase 2 (§11): cuántas recetas del recetario descarta cada alergia (versión actual vs. otra versión del HTML).
// Uso: node qa/fase2/alergias_recetario.mjs [html_anterior]
import fs from "node:fs";
const sinTildes = t => String(t||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const cat = new Map(JSON.parse(fs.readFileSync("app/datos/catalogo.json","utf8")).map(c=>[c.i,c]));
function motor(archivo){
  const html = fs.readFileSync(archivo, "utf8");
  const tr = (a, b) => { const i = html.indexOf(a); return html.slice(i, html.indexOf(b, i)); };
  const code = tr("const ALERGENO_PAL", "const CARNE_PAL") + tr("const EQUIPO_PASOS", "function porcionesHogar");
  const ln = html.split("\n").find(l=>l.startsWith("window.__DATOS="));
  const R = JSON.parse(ln.slice(15).replace(/;?\s*(<\/script>)?\s*$/,""))["recetario.json"].recetas;
  const S = {prefs:{alergias:[], equipos:["Horno","Microondas","Licuadora"]}};
  const f = new Function("S","sinTildes","ESTILO_EXCLUYE", code + "; return compatibilidad;")(S, sinTildes, {});
  return {R, S, compat: r => f({nombre:r.nombre, pasos:r.pasos||[], ing:(r.ing||[]).map((x,k)=>({alim:k}))},
    k => { const c = cat.get(r.ing[k].ref); return c ? {nombre:c.n, nombreOriginal:c.o||"", cat:c.c, ref:c.i} : undefined; })};
}
const AL = ["leche","huevo","trigo","gluten","maní","frutos secos","soya","pescado","crustáceos","moluscos","sésamo"];
const res = {};
for(const [nom, arch] of [["actual","app/Mi alimentacion v1.4.html"], ["anterior", process.argv[2]]]){
  if(!arch) continue;
  const m = motor(arch); res[nom] = {};
  for(const al of AL){ m.S.prefs.alergias = [al]; res[nom][al] = m.R.filter(r=>!m.compat(r).ok).length; }
}
console.log(JSON.stringify(res));
if(process.argv[3]){
  const a = motor("app/Mi alimentacion v1.4.html"), b = motor(process.argv[2]), al = process.argv[3];
  a.S.prefs.alergias = [al]; b.S.prefs.alergias = [al];
  const cnt = {};
  a.R.forEach(r=>{ if(!a.compat(r).ok && b.compat(r).ok){ const m = a.compat(r).motivos.join("; "); cnt[m] = (cnt[m]||[]); cnt[m].push(r.nombre); } });
  for(const [m, l] of Object.entries(cnt)) console.log(l.length, "·", m.slice(0,150), "·", l.slice(0,3).join(" | "));
}
