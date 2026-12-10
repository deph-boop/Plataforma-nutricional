/* Fotos REALES de recetas, con licencia libre, que el administrador aprueba una por una.
 *
 * - Cada día (Cron Trigger) se buscan candidatas en Wikimedia Commons para unas pocas recetas sin foto
 *   (lista: app/datos/recetas_fotos.json). Solo licencias libres que permiten uso comercial con crédito:
 *   CC0, dominio público, CC BY y CC BY-SA. Commons no exige clave ni cobra.
 * - El administrador ve las candidatas y toca "✓ Esta". Recién ahí la foto se descarga y se guarda en D1 con su
 *   crédito: queda fija para siempre, aunque la original cambie o se borre.
 * - Si no hay foto real buena, puede pedir una imagen con IA (Workers AI, mismo tope diario que la prueba).
 *
 *   GET  /api/fotos/mapa                 → {creditos: {receta: "Foto: autor · licencia · fuente"}}   (cualquier sesión)
 *   GET  /api/fotos/img/<receta>         → imagen aprobada
 *   GET  /api/fotos/pendientes           → candidatas por revisar + conteos                         (admin)
 *   GET  /api/fotos/cand/<receta>/<n>    → imagen de una candidata hecha con IA                     (admin)
 *   POST /api/fotos/aprobar {receta, n}  · /api/fotos/descartar {receta} · /api/fotos/ia {receta} · /api/fotos/buscar-ahora
 */
import { json, sesionDe, hayCuentas } from "./acceso.js";

const UA = "MiAlimentacion/1.0 (app de recetas; busca fotos con licencia libre)";
const POR_DIA = 10;                 // recetas nuevas por día (1 imagen con IA + fotos reales de Commons)
const MAX_POR_REVISAR = 30;         // si se juntan más sin revisar, no se agregan nuevas ese día
const MAX_FETCH = 40;               // consultas externas por ejecución (el plan gratis permite 50)
const MAX_IA_DIA = 20;
const ESQUEMA = [
  `CREATE TABLE IF NOT EXISTS foto_estado (receta TEXT PRIMARY KEY, nombre TEXT NOT NULL, estado TEXT NOT NULL, buscado TEXT NOT NULL, decidido TEXT)`,
  `CREATE TABLE IF NOT EXISTS foto_candidata (receta TEXT NOT NULL, n INTEGER NOT NULL, thumb TEXT, pagina TEXT, titulo TEXT,
     autor TEXT, licencia TEXT, fuente TEXT NOT NULL, img TEXT, PRIMARY KEY (receta, n))`,
  `CREATE TABLE IF NOT EXISTS foto_ok (receta TEXT PRIMARY KEY, img TEXT NOT NULL, tipo TEXT NOT NULL, credito TEXT NOT NULL,
     pagina TEXT, aprobado TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS foto_uso (dia TEXT PRIMARY KEY, n INTEGER NOT NULL)`];
let esquemaListo = false;
async function esquema(env){ if(!esquemaListo){ await env.DB.batch(ESQUEMA.map(q => env.DB.prepare(q))); esquemaListo = true; } }

/* ---------- estilo de las fotos (estándar elegido por el propietario el 2026-12-10) ----------
   Referencias que le gustaron: bowl de yogur con frutillas, plátano y arándanos; pollo grillado con quinoa/arroz y
   verduras de colores; botella de jugo verde. Luminosas, colores vivos, el plato y su contenido bien visibles, fondo
   limpio, aspecto de foto publicitaria. Lo que NO: fotos oscuras, manteles recargados, luz plana, platos poco apetitosos. */
export const ESTILO = "Professional food advertising photograph, bright natural window light, vibrant fresh colors, " +
  "the whole dish and every ingredient clearly visible and appetizing, close-up at a 45-degree angle, single portion centered, " +
  "simple clean light wooden table, minimal props, shallow depth of field, crisp focus, no text, no logos, no hands, no people.";
function vajilla(r){
  const t = sinT(r.nombre + " " + (r.momento || ""));
  if(/\b(jugo|batido|licuado|smoothie|limonada|te|cafe)\b/.test(t)) return "in a clear glass or glass bottle";
  if(/sopa|crema|cazuela|ajiaco|caldo|consome|carbonada|chupe|valdiviano/.test(t)) return "in a beige ceramic soup bowl";
  if(r.momento === "postre" || /postre|flan|mousse|kuchen|torta|queque/.test(t)) return "on a white plate";
  if(r.momento === "desayuno" && /yogur|avena|bowl|cereal|granola/.test(t)) return "in a ceramic bowl";
  if(r.momento === "ensalada" || /^ensalada/.test(t)) return "on a small beige plate";
  return "on a beige ceramic plate";
}
export function promptDe(r){
  return `Chilean home-cooked dish "${r.nombre}", served ${vajilla(r)}. Visible main ingredients: ${(r.ing || []).join(", ") || r.nombre}. ` + ESTILO;
}
async function generaIA(env, r){
  if(!env.AI) return {error: "Falta conectar Workers AI.", st: 503};
  const u = await usoIA(env);
  if(u.n >= MAX_IA_DIA) return {error: `Ya se hicieron ${MAX_IA_DIA} imágenes con IA hoy; vuelve mañana.`, st: 429};
  let res; try { res = await env.AI.run("@cf/black-forest-labs/flux-1-schnell", {prompt: promptDe(r), steps: 6}); }
  catch(e){ return {error: "Workers AI no pudo generar la imagen.", st: 502}; }
  if(!res || !res.image) return {error: "Workers AI no devolvió imagen.", st: 502};
  const sig = await env.DB.prepare("SELECT COALESCE(MAX(n), 89) + 1 AS n FROM foto_candidata WHERE receta = ? AND n >= 90").bind(r.id).first();
  await env.DB.batch([
    env.DB.prepare("INSERT INTO foto_candidata (receta, n, titulo, autor, licencia, fuente, img) VALUES (?, ?, 'Imagen con IA', 'IA', 'generada', 'Workers AI', ?)").bind(r.id, sig.n, res.image),
    env.DB.prepare("INSERT INTO foto_uso (dia, n) VALUES (?, 1) ON CONFLICT(dia) DO UPDATE SET n = n + 1").bind(u.dia)]);
  return {n: sig.n};
}

/* ---------- búsqueda ---------- */
const VACIAS = new Set("de del la las el los al a y en con sin para por o fit rapido rapida casero casera estilo tipo light al".split(" "));
const EN = {albondigas:"meatballs", pollo:"chicken", pavo:"turkey", vacuno:"beef", carne:"beef", cerdo:"pork", pescado:"fish",
  merluza:"hake", salmon:"salmon", atun:"tuna", jurel:"mackerel", huevos:"eggs", huevo:"egg", tortilla:"omelette", lentejas:"lentils",
  garbanzos:"chickpeas", porotos:"beans", arroz:"rice", fideos:"noodles", tallarines:"spaghetti", pasta:"pasta", papas:"potatoes",
  papa:"potato", pure:"mashed", ensalada:"salad", sopa:"soup", crema:"cream soup", guiso:"stew", estofado:"stew", avena:"oatmeal",
  batido:"smoothie", yogur:"yogurt", tostada:"toast", pan:"bread", palta:"avocado", brocoli:"broccoli", zapallo:"pumpkin",
  "zapallo italiano":"zucchini", espinaca:"spinach", acelga:"chard", choclo:"corn", quinoa:"quinoa", queso:"cheese",
  horno:"baked", plancha:"grilled", salsa:"sauce", tomate:"tomato", verduras:"vegetables", champinones:"mushrooms",
  panqueques:"pancakes", frutillas:"strawberries", platano:"banana", manzana:"apple", relleno:"stuffed", wok:"stir fry", salteado:"stir fry"};
const sinT = s => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
export function consultas(nombre){
  const limpio = t => t.replace(/[^a-z ñ]/g, " ").replace(/\s+/g, " ").trim();
  const sig = t => limpio(t).replace("zapallo italiano", "zapallo_italiano").split(" ").filter(w => w && !VACIAS.has(w));
  const todo = sig(sinT(nombre)), base = sig(sinT(nombre).split(/ con | acompanad| y ensalada|,/)[0]);
  const en = base.map(w => EN[w.replace("_", " ")]);
  const qs = [todo.slice(0, 4), base, en.every(Boolean) ? en : [], base.slice(0, 2)].map(p => p.join(" ").replace(/_/g, " "));
  return [...new Set(qs.filter(q => q.length > 2))];
}
const LIC = /^(cc0|cc0 1\.0|public domain|pd|cc by(-sa)?( \d\.\d)?)$/i;
const limpia = h => String(h || "").replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim().slice(0, 120);
async function buscaCommons(q){
  const u = "https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=15" +
    "&gsrsearch=" + encodeURIComponent(q + " filetype:bitmap") + "&prop=imageinfo&iiprop=url|extmetadata|size|mime&iiurlwidth=640";
  const r = await fetch(u, {headers: {"user-agent": UA}});
  if(!r.ok) return [];
  const j = await r.json();
  return Object.values((j.query && j.query.pages) || {}).sort((a, b) => (a.index || 0) - (b.index || 0)).map(p => {
    const ii = (p.imageinfo || [])[0] || {}, m = ii.extmetadata || {};
    return {titulo: p.title, thumb: ii.thumburl, pagina: ii.descriptionurl, w: ii.width, h: ii.height, mime: ii.mime,
            licencia: limpia(m.LicenseShortName && m.LicenseShortName.value), autor: limpia(m.Artist && m.Artist.value) || "autor sin nombre"};
  }).filter(x => x.thumb && /jpeg|png/.test(x.mime || "") && x.w >= 500 && x.h >= 350 && x.w / x.h < 2.2 && x.h / x.w < 1.6
    && LIC.test(x.licencia) && !/logo|map|mapa|diagram|icon|bandera|flag|plant |planta|field|cultivo|seeds?\b|market|mercado|menu/i.test(x.titulo));
}
async function listaRecetas(env){ return (await (await env.ASSETS.fetch(new Request("https://x/datos/recetas_fotos.json"))).json()).recetas; }
export async function buscaLote(env, k = POR_DIA){
  await esquema(env);
  const atraso = (await env.DB.prepare("SELECT COUNT(*) AS c FROM foto_estado WHERE estado IN ('pendiente','sin_real')").first()).c;
  if(atraso >= MAX_POR_REVISAR) return {revisadas: 0, conFoto: 0, consultas: 0, atraso};
  k = Math.min(k, MAX_POR_REVISAR - atraso);
  const lista = {recetas: await listaRecetas(env)};
  const {results} = await env.DB.prepare("SELECT receta FROM foto_estado").all();
  const hechas = new Set(results.map(r => r.receta));
  const tanda = lista.recetas.filter(r => !hechas.has(r.id)).slice(0, k);
  let pedidas = 0, conFoto = 0;
  for(const r of tanda){
    const cands = [], vistos = new Set();
    for(const q of consultas(r.nombre)){
      if(cands.length >= 4 || pedidas >= MAX_FETCH) break;
      pedidas++;
      let xs = []; try { xs = await buscaCommons(q); } catch(e){ xs = []; }
      for(const x of xs){ if(cands.length < 4 && !vistos.has(x.pagina)){ vistos.add(x.pagina); cands.push(x); } }
    }
    if(pedidas >= MAX_FETCH && !cands.length) break;   // sin presupuesto de consultas: queda para mañana
    const ahora = new Date().toISOString();
    await env.DB.batch([
      env.DB.prepare("INSERT OR REPLACE INTO foto_estado (receta, nombre, estado, buscado) VALUES (?, ?, ?, ?)")
        .bind(r.id, r.nombre, cands.length ? "pendiente" : "sin_real", ahora),
      ...cands.map((c, n) => env.DB.prepare("INSERT OR REPLACE INTO foto_candidata (receta, n, thumb, pagina, titulo, autor, licencia, fuente) VALUES (?, ?, ?, ?, ?, ?, ?, 'Wikimedia Commons')")
        .bind(r.id, n, c.thumb, c.pagina, c.titulo, c.autor, c.licencia))]);
    const ia = await generaIA(env, r);
    if(ia.n != null) await env.DB.prepare("UPDATE foto_estado SET estado = 'pendiente' WHERE receta = ?").bind(r.id).run();
    if(cands.length || ia.n != null) conFoto++;
  }
  return {revisadas: tanda.length, conFoto, consultas: pedidas, atraso};
}

/* ---------- API ---------- */
function aBase64(buf){ const b = new Uint8Array(buf); let s = ""; for(let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); }
const deBase64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
async function cuerpo(request){ try { return await request.json(); } catch(e){ return null; } }
async function usoIA(env){
  const dia = new Date().toISOString().slice(0, 10);
  const u = await env.DB.prepare("SELECT n FROM foto_uso WHERE dia = ?").bind(dia).first();
  return {dia, n: u ? u.n : 0};
}
export async function apiFotos(request, env, ruta){
  if(!ruta.startsWith("/api/fotos/")) return null;
  await esquema(env);
  const M = request.method, abierto = !(await hayCuentas(env)), s = abierto ? null : await sesionDe(request, env);
  if(!abierto && !s) return json({error: "Inicia sesión."}, 401);
  const admin = abierto || (s && s.rol === "admin");

  if(ruta === "/api/fotos/mapa" && M === "GET"){
    const {results} = await env.DB.prepare("SELECT receta, credito FROM foto_ok").all();
    return json({creditos: Object.fromEntries(results.map(r => [r.receta, r.credito]))});
  }
  let m = ruta.match(/^\/api\/fotos\/img\/(.+)$/);
  if(m && M === "GET"){
    const f = await env.DB.prepare("SELECT img, tipo FROM foto_ok WHERE receta = ?").bind(decodeURIComponent(m[1])).first();
    if(!f) return json({error: "Sin foto."}, 404);
    return new Response(deBase64(f.img), {headers: {"content-type": f.tipo, "cache-control": "private, max-age=604800"}});
  }
  if(!admin) return json({error: "Solo el administrador."}, 403);

  if(ruta === "/api/fotos/pendientes" && M === "GET"){
    const {results: est} = await env.DB.prepare("SELECT receta, nombre, estado FROM foto_estado WHERE estado IN ('pendiente','sin_real') ORDER BY estado, buscado LIMIT 6").all();
    const out = [];
    for(const e of est){
      const {results: cs} = await env.DB.prepare("SELECT n, thumb, pagina, titulo, autor, licencia, fuente, img IS NOT NULL AS ia FROM foto_candidata WHERE receta = ? ORDER BY (n >= 90) DESC, n").bind(e.receta).all();
      out.push({receta: e.receta, nombre: e.nombre, estado: e.estado, cands: cs.map(c => Object.assign(c, {ia: !!c.ia}))});
    }
    const cuenta = async q => (await env.DB.prepare(q).first()).c;
    const total = (await listaRecetas(env)).length;
    return json({recetas: out, aprobadas: await cuenta("SELECT COUNT(*) AS c FROM foto_ok"),
      porRevisar: await cuenta("SELECT COUNT(*) AS c FROM foto_estado WHERE estado IN ('pendiente','sin_real')"),
      buscadas: await cuenta("SELECT COUNT(*) AS c FROM foto_estado"), total, iaHoy: (await usoIA(env)).n, iaMax: MAX_IA_DIA});
  }
  m = ruta.match(/^\/api\/fotos\/cand\/(.+)\/(\d+)$/);
  if(m && M === "GET"){
    const c = await env.DB.prepare("SELECT img FROM foto_candidata WHERE receta = ? AND n = ?").bind(decodeURIComponent(m[1]), +m[2]).first();
    if(!c || !c.img) return json({error: "No existe."}, 404);
    return new Response(deBase64(c.img), {headers: {"content-type": "image/jpeg", "cache-control": "private, max-age=86400"}});
  }
  if(M !== "POST") return json({error: "No existe."}, 404);
  if(!(request.headers.get("content-type") || "").includes("application/json")) return json({error: "Se esperaba JSON."}, 415);
  if(ruta === "/api/fotos/buscar-ahora") return json(await buscaLote(env, 10));
  const b = await cuerpo(request), receta = b && typeof b.receta === "string" ? b.receta.slice(0, 200) : null;
  const est = receta && await env.DB.prepare("SELECT nombre FROM foto_estado WHERE receta = ?").bind(receta).first();
  if(!est) return json({error: "Receta desconocida."}, 404);
  const ahora = new Date().toISOString();

  if(ruta === "/api/fotos/aprobar"){
    const c = await env.DB.prepare("SELECT * FROM foto_candidata WHERE receta = ? AND n = ?").bind(receta, Number(b.n)).first();
    if(!c) return json({error: "Esa opción ya no existe."}, 404);
    let img = c.img, tipo = "image/jpeg";
    if(!img){
      const r = await fetch(c.thumb, {headers: {"user-agent": UA}});
      if(!r.ok) return json({error: "No pude descargar la foto (" + r.status + ")."}, 502);
      tipo = (r.headers.get("content-type") || "image/jpeg").split(";")[0];
      if(!/^image\/(jpeg|png|webp)$/.test(tipo)) return json({error: "El archivo no es una imagen."}, 502);
      const buf = await r.arrayBuffer();
      if(buf.byteLength > 1_400_000) return json({error: "La foto es demasiado grande."}, 413);
      img = aBase64(buf);
    }
    const credito = c.img ? "Imagen generada con IA (Workers AI · FLUX.1 schnell)" : `Foto: ${c.autor} · ${c.licencia} · ${c.fuente}`;
    await env.DB.batch([
      env.DB.prepare("INSERT OR REPLACE INTO foto_ok (receta, img, tipo, credito, pagina, aprobado) VALUES (?, ?, ?, ?, ?, ?)").bind(receta, img, tipo, credito, c.pagina, ahora),
      env.DB.prepare("UPDATE foto_estado SET estado = 'aprobada', decidido = ? WHERE receta = ?").bind(ahora, receta),
      env.DB.prepare("DELETE FROM foto_candidata WHERE receta = ?").bind(receta)]);
    return json({ok: true, credito});
  }
  if(ruta === "/api/fotos/descartar"){
    await env.DB.batch([env.DB.prepare("UPDATE foto_estado SET estado = 'descartada', decidido = ? WHERE receta = ?").bind(ahora, receta),
      env.DB.prepare("DELETE FROM foto_candidata WHERE receta = ?").bind(receta)]);
    return json({ok: true});
  }
  if(ruta === "/api/fotos/ia"){
    const r = (await listaRecetas(env)).find(x => x.id === receta) || {id: receta, nombre: est.nombre};
    const g = await generaIA(env, r);
    if(g.error) return json({error: g.error}, g.st);
    await env.DB.prepare("UPDATE foto_estado SET estado = 'pendiente' WHERE receta = ?").bind(receta).run();
    return json({ok: true, n: g.n});
  }
  return json({error: "No existe."}, 404);
}
