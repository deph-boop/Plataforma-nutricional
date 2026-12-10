/* §32 Importar una receta desde un enlace.
 * POST /api/receta-enlace {url} → {receta: {nombre, porciones, ingredientes[], pasos[], minutos, fuente, autor}}
 * El servidor abre UNA página (la que la persona pegó, como haría su navegador) y lee solo los datos estructurados
 * schema.org/Recipe que el propio sitio publica para buscadores (JSON-LD). No guarda la página ni la receta: la app
 * la muestra para revisarla y la persona decide si la guarda en su teléfono, con el enlace a la fuente.
 * Si ya hay cuentas, pide sesión (igual que el resto del sitio).
 */
import { json, hayCuentas, sesionDe } from "./acceso.js";

const MAX_BYTES = 3_000_000;

export function recetasEnHtml(html){
  const out = [];
  const re = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while((m = re.exec(html))){
    let d; try{ d = JSON.parse(m[1].trim()); }catch(e){ continue; }
    const pila = [d];
    while(pila.length){
      const o = pila.pop();
      if(Array.isArray(o)){ pila.push(...o); continue; }
      if(!o || typeof o !== "object") continue;
      const t = [].concat(o["@type"] || []);
      if(t.includes("Recipe")) out.push(o);
      if(o["@graph"]) pila.push(o["@graph"]);
      if(o.mainEntity) pila.push(o.mainEntity);
    }
  }
  return out;
}
const texto = v => typeof v === "string" ? v.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").replace(/\s+([.,;:])/g, "$1").trim() : "";
function pasos(v){
  if(typeof v === "string") return v.split(/\r?\n|(?<=\.)\s+(?=\d+[.)]\s)/).map(texto).filter(Boolean);
  if(!Array.isArray(v)) return [];
  return v.flatMap(x => typeof x === "string" ? [texto(x)] : x && x["@type"] === "HowToSection" ? pasos(x.itemListElement) : [texto(x && (x.text || x.name))]).filter(Boolean);
}
function minutos(iso){            // "PT1H20M" → 80
  const m = typeof iso === "string" && iso.match(/^P(?:\d+D)?T?(?:(\d+)H)?(?:(\d+)M)?/i);
  return m && (m[1] || m[2]) ? (Number(m[1] || 0) * 60 + Number(m[2] || 0)) : null;
}
export function normalizaReceta(r, url){
  const y = [].concat(r.recipeYield || [])[0];
  const porc = y != null ? Number(String(y).match(/\d+/)?.[0]) || null : null;
  const autor = [].concat(r.author || [])[0];
  return {
    nombre: texto(r.name).slice(0, 120),
    porciones: porc && porc < 100 ? porc : null,
    ingredientes: [].concat(r.recipeIngredient || r.ingredients || []).map(texto).filter(Boolean).slice(0, 80),
    pasos: pasos(r.recipeInstructions).slice(0, 60),
    minutos: minutos(r.totalTime) ?? minutos(r.cookTime),
    fuente: url,
    autor: texto(typeof autor === "string" ? autor : autor && autor.name).slice(0, 80) || null,
  };
}

export async function recetaEnlace(request, env){
  if(request.method !== "POST") return json({error: "Método no permitido."}, 405);
  if(await hayCuentas(env) && !(await sesionDe(request, env))) return json({error: "Inicia sesión."}, 401);
  let b; try{ b = await request.json(); }catch(e){ return json({error: "Datos inválidos."}, 400); }
  let u; try{ u = new URL(String(b && b.url || "").trim()); }catch(e){ return json({error: "Ese enlace no es válido."}, 400); }
  if(!/^https?:$/.test(u.protocol) || /^(localhost|127\.|10\.|192\.168\.|169\.254\.)/.test(u.hostname)) return json({error: "Ese enlace no es válido."}, 400);
  let r;
  try{
    r = await fetch(u.toString(), {headers: {"user-agent": "MiAlimentacion/1.0 (importar una receta pedida por la persona)", "accept": "text/html"},
      redirect: "follow", signal: AbortSignal.timeout(12000)});
  }catch(e){ return json({error: "No pude abrir esa página."}, 502); }
  if(!r.ok) return json({error: `La página respondió ${r.status}.`}, 502);
  const buf = await r.arrayBuffer();
  if(buf.byteLength > MAX_BYTES) return json({error: "La página es demasiado grande."}, 413);
  const html = new TextDecoder().decode(buf);
  const rs = recetasEnHtml(html);
  if(!rs.length) return json({error: "No encontré una receta con datos estructurados en esa página. Copia el texto y usa \"Pegar una receta\"."}, 404);
  const rec = normalizaReceta(rs[0], u.toString());
  if(!rec.ingredientes.length) return json({error: "La página no trae la lista de ingredientes."}, 404);
  return json({receta: rec});
}
