/* Fotos de recetas que quedan FIJAS: 3 opciones por receta, un revisor automático y el administrador.
 *
 * Formato elegido por el propietario (2026-12-10, MASTER_SPEC §51.4): foto realista tipo publicidad, luminosa, colores
 * vivos, fondo de madera clara, vajilla según el plato, y TODO lo que dice el nombre de la receta visible: "albóndigas
 * con puré" = albóndigas y puré como porciones separadas en el plato (worker/platos.js arma esa descripción).
 *
 * - Cada 10 minutos (Cron Trigger) se toma 1 receta sin foto (app/datos/recetas_fotos.json) y se generan 3 opciones
 *   con Workers AI (FLUX.1 schnell; si se acaba el tramo gratis del día, SDXL-Lightning, que figura a $0).
 * - Un modelo de visión (Llama 3.2 11B Vision) revisa cada opción: ¿están todos los componentes?, ¿separados?,
 *   ¿foto realista, luminosa, sin texto? Si la mejor pasa todo, se aprueba sola; si no, queda para el administrador.
 * - Todo se cuenta en "neuronas" estimadas por día y se para antes del tramo gratis (10.000). En el plan gratis de
 *   Workers no se cobra: si se pasa, Cloudflare rechaza la llamada.
 * - Aprobada (a mano o sola), la imagen se guarda en D1 y no cambia más. El administrador puede quitar una
 *   aprobada sola ("✗ Quitar") y la receta vuelve a la cola.
 * - 2026-12-10 (tarde): la IA quedó APAGADA por pedido del propietario; ahora se buscan fotos REALES por los
 *   componentes de la receta y el revisor elige las 3 mejores (ver "fotos REALES buscadas" más abajo).
 *
 *   GET  /api/fotos/mapa                 → {creditos: {receta: "..."}}                                (cualquier sesión)
 *   GET  /api/fotos/img/<receta>         → imagen aprobada
 *   GET  /api/fotos/pendientes           → opciones por revisar, aprobadas solas, conteos                (admin)
 *   GET  /api/fotos/cand/<receta>/<n>    → imagen de una opción hecha con IA                            (admin)
 *   POST /api/fotos/aprobar {receta, n}  · descartar {receta} · ia {receta} · quitar {receta} · buscar-ahora
 */
import { json, sesionDe, hayCuentas } from "./acceso.js";
import { describePlato, conTildes } from "./platos.js";
import { fichaVisual, preguntaCalidad, leeCalidad } from "./ficha.js";

const UA = "MiAlimentacion/1.0 (app de recetas; busca fotos con licencia libre)";
const POR_TANDA = 1;                // recetas por ejecución del cron (cada 10 min)
const MAX_POR_REVISAR = 30;         // si hay más esperando al administrador, no se agregan nuevas
const MAX_FETCH = 40;               // consultas externas por ejecución (el plan gratis permite 50)
const OPCIONES = 3;
const PRESUPUESTO = 7500;           // neuronas estimadas por día; tramo gratis 10.000. Desde 2026-12-10 deja ~2.500 para ordenar dictados (worker/dictado.js)
const PRESUPUESTO_FLUX = 6000;      // hasta aquí se usa FLUX (≈100 imágenes); después SDXL-Lightning ($0) y lo demás para revisar
/* Neuronas por llamada (precios publicados): FLUX schnell 1024x1024 = 4 mosaicos x 4,8 + 4 pasos x 9,6 ≈ 58.
   SDXL-Lightning figura a $0. La revisión se calcula con los tokens que devuelve el modelo; si no los da, se cuentan 20. */
const NEU = {flux: 58, sdxl: 0, revision: 20};
const FLUX = "@cf/black-forest-labs/flux-1-schnell", SDXL = "@cf/bytedance/stable-diffusion-xl-lightning",
  VISION = "@cf/meta/llama-3.2-11b-vision-instruct";
const NOMBRE_MODELO = {flux: "FLUX.1 schnell", sdxl: "SDXL-Lightning"};
const ESQUEMA = [
  `CREATE TABLE IF NOT EXISTS foto_estado (receta TEXT PRIMARY KEY, nombre TEXT NOT NULL, estado TEXT NOT NULL, buscado TEXT NOT NULL, decidido TEXT)`,
  `CREATE TABLE IF NOT EXISTS foto_candidata (receta TEXT NOT NULL, n INTEGER NOT NULL, thumb TEXT, pagina TEXT, titulo TEXT,
     autor TEXT, licencia TEXT, fuente TEXT NOT NULL, img TEXT, PRIMARY KEY (receta, n))`,
  `CREATE TABLE IF NOT EXISTS foto_ok (receta TEXT PRIMARY KEY, img TEXT NOT NULL, tipo TEXT NOT NULL, credito TEXT NOT NULL,
     pagina TEXT, aprobado TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS foto_uso (dia TEXT PRIMARY KEY, n INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS ia_uso (dia TEXT NOT NULL, tipo TEXT NOT NULL, n INTEGER NOT NULL, neuronas REAL NOT NULL, PRIMARY KEY (dia, tipo))`,
  `CREATE TABLE IF NOT EXISTS foto_revision (receta TEXT NOT NULL, n INTEGER NOT NULL, ok INTEGER NOT NULL, puntaje REAL NOT NULL,
     detalle TEXT NOT NULL, PRIMARY KEY (receta, n))`,
  `CREATE TABLE IF NOT EXISTS foto_auto (receta TEXT PRIMARY KEY, aprobado TEXT NOT NULL, puntaje REAL NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS foto_config (clave TEXT PRIMARY KEY, valor TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS foto_trabajo (receta TEXT PRIMARY KEY, nombre TEXT NOT NULL, modo TEXT NOT NULL, etapa TEXT NOT NULL,
     intentos INTEGER NOT NULL DEFAULT 0, version TEXT, ficha TEXT, nota TEXT, actualizado TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS openai_uso (dia TEXT PRIMARY KEY, n INTEGER NOT NULL, usd REAL NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS foto_intento (receta TEXT NOT NULL, intento INTEGER NOT NULL, n INTEGER NOT NULL, modelo TEXT NOT NULL,
     prompt TEXT NOT NULL, puntaje REAL, aprobada INTEGER NOT NULL DEFAULT 0, detalle TEXT, neuronas REAL, creado TEXT NOT NULL,
     PRIMARY KEY (receta, intento))`];
let esquemaListo = false;
export function _reiniciaEsquema(){ esquemaListo = false; }   // solo para pruebas
async function esquema(env){ if(!esquemaListo){ await env.DB.batch(ESQUEMA.map(q => env.DB.prepare(q))); await limpieza(env); await limpieza2(env); esquemaListo = true; } }
/* 2026-12-10, pedido del propietario: "necesito las que yo subí, ninguna más… algunas muestran cosas que no son".
   Una sola vez: se borran las fotos aprobadas que NO subió él (bancos de fotos e IA aprobada sola), las opciones de
   fotos reales que esperaban revisión, y el modo "fotos reales" pasa a "piloto". Quedan las suyas (ChatGPT). */
const PROPIA = "%(ChatGPT) por el propietario";
async function limpieza(env){
  const hecho = await env.DB.prepare("SELECT valor FROM foto_config WHERE clave = 'limpieza_fotos'").first();
  if(hecho) return;
  const ahora = new Date().toISOString();
  await env.DB.batch([
    env.DB.prepare("DELETE FROM foto_ok WHERE credito NOT LIKE ?").bind(PROPIA),
    env.DB.prepare("DELETE FROM foto_auto"),
    env.DB.prepare("DELETE FROM foto_revision WHERE n < 90"),
    env.DB.prepare("DELETE FROM foto_candidata WHERE n < 90"),
    env.DB.prepare("DELETE FROM foto_estado WHERE receta NOT IN (SELECT receta FROM foto_ok) AND receta NOT IN (SELECT receta FROM foto_trabajo)"),
    env.DB.prepare("UPDATE foto_estado SET estado = 'pendiente' WHERE estado = 'aprobada' AND receta NOT IN (SELECT receta FROM foto_ok)"),
    env.DB.prepare("UPDATE foto_trabajo SET etapa = 'revision_manual' WHERE etapa = 'aprobada' AND receta NOT IN (SELECT receta FROM foto_ok)"),
    env.DB.prepare("UPDATE foto_config SET valor = 'piloto' WHERE clave = 'modo' AND valor = 'reales'"),
    env.DB.prepare("INSERT OR REPLACE INTO foto_config (clave, valor) VALUES ('limpieza_fotos', ?)").bind(ahora)]);
}
/* Segunda limpieza única (2026-12-11): las recetas que quedaron "en revisión" o "pendientes" SIN ninguna imagen de IA
   (las de fotos reales borradas, o intentos que fallaron sin guardar el error) vuelven a la cola. */
async function limpieza2(env){
  const hecho = await env.DB.prepare("SELECT valor FROM foto_config WHERE clave = 'limpieza_fotos2'").first();
  if(hecho) return;
  await env.DB.batch([
    env.DB.prepare("DELETE FROM foto_trabajo WHERE etapa <> 'aprobada' AND receta NOT IN (SELECT receta FROM foto_candidata WHERE n >= 90)"),
    env.DB.prepare("DELETE FROM foto_estado WHERE receta NOT IN (SELECT receta FROM foto_ok) AND receta NOT IN (SELECT receta FROM foto_trabajo)"),
    env.DB.prepare("INSERT OR REPLACE INTO foto_config (clave, valor) VALUES ('limpieza_fotos2', ?)").bind(new Date().toISOString())]);
}
/* Último error de la IA de imágenes, para mostrarlo en /fotos-revisar.html (antes se perdía sin aviso). */
const textoError = e => String(e && e.message || e || "error desconocido").slice(0, 300);
const guardaError = (env, receta, msg) => env.DB.prepare("INSERT OR REPLACE INTO foto_config (clave, valor) VALUES ('ultimo_error', ?)")
  .bind(JSON.stringify({fecha: new Date().toISOString(), receta, mensaje: msg})).run();
const esImagen = b64 => typeof b64 === "string" && /^(\/9j\/|iVBOR|UklGR)/.test(b64);

/* ---------- estilo de las fotos (estándar elegido por el propietario el 2026-12-10) ----------
   Referencias que le gustaron: bowl de yogur con frutillas, plátano y arándanos; pollo grillado con quinoa/arroz y
   verduras de colores; botella de jugo verde. Luminosas, colores vivos, el plato y su contenido bien visibles, fondo
   limpio, aspecto de foto publicitaria. Lo que NO: fotos oscuras, manteles recargados, luz plana, platos poco apetitosos,
   y (2026-12-10) que falte un componente del nombre ("albóndigas con puré" sin el puré). */
export const ESTILO = "Professional food advertising photograph, bright natural window light, vibrant fresh colors, " +
  "the whole dish and every ingredient clearly visible and appetizing, close-up, single portion centered, " +
  "simple clean light wooden table, minimal props, shallow depth of field, crisp focus, no text, no logos, no hands, no people.";
const NEGATIVO = "text, watermark, logo, letters, hands, people, dark, blurry, cartoon, illustration, drawing, deformed food, messy table";
const VISTAS = ["seen from a 45-degree angle", "seen from directly above as a top-down flat lay", "seen from a low 30-degree angle, slightly closer"];
function vajilla(r){
  const t = sinT(r.nombre + " " + (r.momento || ""));
  if(/\b(jugo|batido|licuado|smoothie|limonada|te|cafe)\b/.test(t)) return "in a clear glass or glass bottle";
  if(/sopa|crema|cazuela|ajiaco|caldo|consome|carbonada|chupe|valdiviano/.test(t)) return "in a beige ceramic soup bowl";
  if(r.momento === "postre" || /postre|flan|mousse|kuchen|torta|queque/.test(t)) return "on a white plate";
  if(r.momento === "desayuno" && /yogur|avena|bowl|cereal|granola/.test(t)) return "in a ceramic bowl";
  if(r.momento === "ensalada" || /^ensalada/.test(t)) return "on a small beige plate";
  return "on a beige ceramic plate";
}
/* v = 0, 1, 2: las 3 opciones cambian el ángulo (desde arriba se ven mejor los componentes separados). */
export function promptDe(r, v = 0){
  const d = describePlato(r.nombre, r.momento);
  return `Chilean home-cooked dish "${r.nombre}": ${d.texto}. Served ${vajilla(r)}, ${VISTAS[v % VISTAS.length]}. ` +
    `Every component named above must be clearly visible and recognizable. ` + ESTILO;
}
const semilla = (id, v) => { let h = 7 + v * 7919; for(const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h % 2147483647; };
/* Solo el tope gratis diario ("4006: you have used up your daily free allocation of 10,000 neurons"). Antes también
   "limit": un error como "image size limit" marcaba el día como agotado y se detenía todo hasta el día siguiente. */
const esCuota = e => /\b4006\b|free allocation|neurons? (?:quota|allocation)|daily (?:free )?(?:allocation|quota)/i.test(String(e && e.message || e));
async function usoDia(env){
  const dia = new Date().toISOString().slice(0, 10);
  const {results} = await env.DB.prepare("SELECT tipo, n, neuronas FROM ia_uso WHERE dia = ?").bind(dia).all();
  const u = {dia, neuronas: 0, flux: 0, imagenes: 0, revisiones: 0, agotado: false};
  for(const x of results){ u.neuronas += x.neuronas; if(x.tipo === "flux") u.flux += x.neuronas; if(x.tipo === "revision") u.revisiones += x.n; else if(x.tipo === "agotado") u.agotado = true; else u.imagenes += x.n; }
  return u;
}
const sumaUso = (env, dia, tipo, neu) => env.DB.prepare("INSERT INTO ia_uso (dia, tipo, n, neuronas) VALUES (?, ?, 1, ?) " +
  "ON CONFLICT(dia, tipo) DO UPDATE SET n = n + 1, neuronas = neuronas + excluded.neuronas").bind(dia, tipo, neu);
const quedaParaRevisar = u => !u.agotado && u.neuronas + OPCIONES * NEU.revision <= PRESUPUESTO;
async function aBase64Bin(x){ return aBase64(await new Response(x).arrayBuffer()); }

/* Una opción con IA para la receta r. Devuelve {n, img, modelo} o {error, st}. */
async function generaIA(env, r, v = 0){
  if(!env.AI) return {error: "Falta conectar Workers AI.", st: 503};
  const u = await usoDia(env);
  if(u.agotado) return {error: "Hoy ya se usó el tramo gratis de Workers AI; vuelve mañana.", st: 429};
  const prompt = promptDe(r, v), seed = semilla(r.id, v);
  const agota = async e => { if(esCuota(e)) await sumaUso(env, u.dia, "agotado", 0).run(); return {error: esCuota(e) ? "Se acabó el tramo gratis de hoy." : "Workers AI no pudo generar la imagen.", st: esCuota(e) ? 429 : 502}; };
  let modelo = u.flux + NEU.flux <= PRESUPUESTO_FLUX ? "flux" : "sdxl", img = null;
  if(modelo === "flux"){
    try { const res = await env.AI.run(FLUX, {prompt, steps: 4, seed}); img = res && res.image; }
    catch(e){ if(esCuota(e)) return await agota(e); }    // otro error de FLUX: se intenta con SDXL
  }
  if(!img){
    modelo = "sdxl";
    try { img = await aBase64Bin(await env.AI.run(SDXL, {prompt, negative_prompt: NEGATIVO, width: 768, height: 768, seed})); }
    catch(e){ return await agota(e); }
    if(!img || img.length > 1_900_000) return {error: "La imagen salió vacía o demasiado grande.", st: 502};
  }
  const sig = await env.DB.prepare("SELECT COALESCE(MAX(n), 89) + 1 AS n FROM foto_candidata WHERE receta = ? AND n >= 90").bind(r.id).first();
  await env.DB.batch([
    env.DB.prepare("INSERT INTO foto_candidata (receta, n, titulo, autor, licencia, fuente, img) VALUES (?, ?, ?, 'IA', ?, 'Workers AI', ?)")
      .bind(r.id, sig.n, "Imagen con IA · vista " + (v + 1), NOMBRE_MODELO[modelo], img),
    sumaUso(env, u.dia, modelo, NEU[modelo]),
    env.DB.prepare("INSERT INTO foto_uso (dia, n) VALUES (?, 1) ON CONFLICT(dia) DO UPDATE SET n = n + 1").bind(u.dia)]);
  return {n: sig.n, img, modelo};
}

/* ---------- revisión automática (el "formato" del propietario convertido en preguntas) ---------- */
let licenciaAceptada = false;
async function corre(env, modelo, entrada){
  try { return await env.AI.run(modelo, entrada); }
  catch(e){
    // Meta pide aceptar su licencia una vez enviando "agree" (requisito del modelo en Workers AI).
    if(!licenciaAceptada && /agree/i.test(String(e && e.message || e))){ licenciaAceptada = true; await env.AI.run(modelo, {prompt: "agree"}); return await env.AI.run(modelo, entrada); }
    throw e;
  }
}
const tipoImg = b64 => b64.startsWith("iVBOR") ? "image/png" : b64.startsWith("UklGR") ? "image/webp" : "image/jpeg";
export function preguntaRevision(r){
  const d = describePlato(r.nombre, r.momento);
  const comps = d.partes.map(p => p.en);
  return {d, comps, texto: `You are a strict reviewer of food photos for a recipe app. The photo must show the dish "${r.nombre}". ` +
    `Required components: ${comps.map((c, i) => `${i + 1}) ${c}`).join("; ")}. ` +
    (d.tipo === "plato" ? "They should be separate portions on the plate, not mixed together. " : "") +
    `Look carefully at the image and answer ONLY with JSON, no other text: ` +
    `{"components": [true or false for each required component, in order], "separated": true or false, ` +
    `"realistic_photo": true or false, "bright_and_appetizing": number 0 to 10, "text_or_watermark": true or false, "problem": "short reason"}`};
}
export function leeRevision(r, salida){
  const {d, comps} = preguntaRevision(r);
  let j = salida && typeof salida.response === "object" ? salida.response : null;
  if(!j){ const m = String(salida && salida.response || "").match(/\{[\s\S]*\}/); try { j = m ? JSON.parse(m[0]) : null; } catch(e){ j = null; } }
  if(!j) return {ok: false, puntaje: 0, detalle: "El revisor no respondió claro; revisar a mano."};
  const vistos = Array.isArray(j.components) ? j.components.map(x => x === true || x === "true") : [];
  const faltan = d.partes.filter((p, i) => !vistos[i]).map(p => conTildes(r.nombre, p.es));
  const nota = Math.max(0, Math.min(10, Number(j.bright_and_appetizing) || 0));
  const texto = j.text_or_watermark === true || j.text_or_watermark === "true", real = j.realistic_photo !== false && j.realistic_photo !== "false";
  const separado = d.tipo !== "plato" || (j.separated !== false && j.separated !== "false");
  const ok = !faltan.length && nota >= 7 && !texto && real && separado;
  const puntaje = Math.round(((comps.length - faltan.length) / Math.max(1, comps.length)) * 10 + nota - (texto ? 5 : 0) - (real ? 0 : 5) - (separado ? 0 : 2));
  const motivos = [faltan.length ? "no se ve: " + faltan.join(", ") : "", !separado ? "componentes mezclados" : "", texto ? "tiene texto" : "",
    !real ? "no parece foto" : "", nota < 7 ? `poco apetitosa (${nota}/10)` : ""].filter(Boolean);
  return {ok, puntaje, detalle: ok ? `Revisión automática: todo visible, ${nota}/10` : "Revisión automática: " + motivos.join("; ")};
}
async function revisa(env, r, n, img){
  const u = await usoDia(env);
  if(u.agotado || u.neuronas + NEU.revision > PRESUPUESTO) return null;
  const {texto} = preguntaRevision(r);
  let salida;
  try {
    salida = await corre(env, VISION, {messages: [{role: "user", content: texto}], image: `data:${tipoImg(img)};base64,${img}`, max_tokens: 200, temperature: 0});
  } catch(e){ if(esCuota(e)) await sumaUso(env, u.dia, "agotado", 0).run(); return null; }
  const us = salida && salida.usage, neu = us && us.prompt_tokens != null
    ? (us.prompt_tokens * 4410 + (us.completion_tokens || 0) * 61493) / 1e6 : NEU.revision;
  const v = leeRevision(r, salida);
  await env.DB.batch([
    env.DB.prepare("INSERT OR REPLACE INTO foto_revision (receta, n, ok, puntaje, detalle) VALUES (?, ?, ?, ?, ?)").bind(r.id, n, v.ok ? 1 : 0, v.puntaje, v.detalle),
    sumaUso(env, u.dia, "revision", neu)]);
  return v;
}
async function aprueba(env, receta, n, auto){
  const c = await env.DB.prepare("SELECT * FROM foto_candidata WHERE receta = ? AND n = ?").bind(receta, n).first();
  if(!c) return {error: "Esa opción ya no existe.", st: 404};
  let img = c.img, tipo = c.img ? tipoImg(c.img) : "image/jpeg";
  if(!img){
    const r = await fetch(c.thumb, {headers: {"user-agent": UA}});
    if(!r.ok) return {error: "No pude descargar la foto (" + r.status + ").", st: 502};
    tipo = (r.headers.get("content-type") || "image/jpeg").split(";")[0];
    if(!/^image\/(jpeg|png|webp)$/.test(tipo)) return {error: "El archivo no es una imagen.", st: 502};
    const buf = await r.arrayBuffer();
    if(buf.byteLength > 1_400_000) return {error: "La foto es demasiado grande.", st: 413};
    img = aBase64(buf);
  }
  const credito = c.img ? `Imagen generada con IA (${c.fuente === "OpenAI" ? "OpenAI" : "Workers AI"} · ${c.licencia || "FLUX.1 schnell"})` : `Foto: ${c.autor} · ${c.licencia} · ${c.fuente}`;
  const ahora = new Date().toISOString();
  await env.DB.batch([
    env.DB.prepare("INSERT OR REPLACE INTO foto_ok (receta, img, tipo, credito, pagina, aprobado) VALUES (?, ?, ?, ?, ?, ?)").bind(receta, img, tipo, credito, c.pagina, ahora),
    env.DB.prepare("UPDATE foto_estado SET estado = 'aprobada', decidido = ? WHERE receta = ?").bind(ahora, receta),
    env.DB.prepare("UPDATE foto_trabajo SET etapa = 'aprobada', actualizado = ? WHERE receta = ?").bind(ahora, receta),
    auto ? env.DB.prepare("INSERT OR REPLACE INTO foto_auto (receta, aprobado, puntaje) VALUES (?, ?, ?)").bind(receta, ahora, auto.puntaje)
         : env.DB.prepare("DELETE FROM foto_auto WHERE receta = ?").bind(receta),
    env.DB.prepare("DELETE FROM foto_candidata WHERE receta = ?").bind(receta),
    env.DB.prepare("DELETE FROM foto_revision WHERE receta = ?").bind(receta)]);
  return {ok: true, credito};
}
/* 3 opciones + revisión; si la mejor pasa todo, queda aprobada sola. */
async function procesaReceta(env, r){
  const hechas = [];
  for(let v = 0; v < OPCIONES; v++){ const g = await generaIA(env, r, v); if(g.n != null) hechas.push(g); }
  let mejor = null;
  for(const g of hechas){
    const rev = await revisa(env, r, g.n, g.img);
    if(rev && rev.ok && (!mejor || rev.puntaje > mejor.puntaje)) mejor = {n: g.n, puntaje: rev.puntaje};
  }
  if(mejor){ await aprueba(env, r.id, mejor.n, mejor); return "auto"; }
  return hechas.length ? "pendiente" : null;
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
/* ---------- fotos REALES buscadas por las características de la receta (2026-12-10, pedido del propietario) ----------
   La IA quedó apagada ("se ven muy falsas, cambia las verduras y la fruta"). Ahora se buscan fotos reales con los
   componentes del nombre en inglés ("meatballs mashed potatoes broccoli"), en bancos con licencia que permite uso
   comercial: Pexels y Pixabay (si hay clave: secretos PEXELS_API_KEY / PIXABAY_API_KEY en Cloudflare), Openverse y
   Wikimedia Commons (sin clave; solo CC0, dominio público, CC BY y CC BY-SA). El revisor de visión puntúa cada una con
   el mismo formato (componentes, luz, sin texto) y se guardan las 3 mejores para que el propietario elija. */
const IA_ACTIVA = false;            // cron sin IA (el botón manual sigue en la API, oculto en la página)
const AUTO_APROBAR = false;         // con fotos reales elige el propietario
const MAX_REVISAR_REALES = 6;       // candidatas que mira el revisor por receta
const QUEDAN = 3;                   // opciones que se le muestran al propietario
const RELLENO = /(^|\s)(a|an|the|of|with|and|in|on|top|plate|style|made|thick|lean|fresh|warm|hot|cold|creamy|golden|homemade|chilean-style|mexican-style|peruvian-style|oven-baked|pan-seared|pot-braised|sautéed|boiled|stewed|toasted|whole|wheat)(?=\s|$)/gi;
const corto = en => { const w = en.replace(/[,;()]/g, " ").replace(RELLENO, " ").replace(RELLENO, " ").split(/\s+/).filter(Boolean); return (w.length > 5 ? [...w.slice(0, 4), w[w.length - 1]] : w).join(" "); };
export function busquedas(r){
  const d = describePlato(r.nombre, r.momento);
  const ps = d.partes.map(p => corto(p.en));
  const es = sinT(r.nombre).split(/ con | acompanad/)[0].replace(/[^a-zñ ]/g, " ").replace(/\s+/g, " ").trim();
  return [...new Set([ps.slice(0, 3).join(" "), ps.slice(0, 2).join(" "), ps[0], es].filter(q => q && q.length > 2))];
}
const enc = encodeURIComponent;
async function pexels(env, q){
  if(!env.PEXELS_API_KEY) return [];
  const r = await fetch("https://api.pexels.com/v1/search?per_page=10&query=" + enc(q), {headers: {authorization: env.PEXELS_API_KEY, "user-agent": UA}});
  if(!r.ok) return [];
  return ((await r.json()).photos || []).filter(p => p.src && p.width >= 500).map(p => ({thumb: p.src.large || p.src.medium, pagina: p.url,
    titulo: limpia(p.alt) || q, autor: limpia(p.photographer) || "autor sin nombre", licencia: "Licencia de Pexels", fuente: "Pexels"}));
}
async function pixabay(env, q){
  if(!env.PIXABAY_API_KEY) return [];
  const r = await fetch("https://pixabay.com/api/?image_type=photo&category=food&safesearch=true&per_page=10&key=" + enc(env.PIXABAY_API_KEY) + "&q=" + enc(q), {headers: {"user-agent": UA}});
  if(!r.ok) return [];
  return ((await r.json()).hits || []).filter(h => h.webformatURL && h.imageWidth >= 500).map(h => ({thumb: h.webformatURL, pagina: h.pageURL,
    titulo: limpia(h.tags) || q, autor: limpia(h.user) || "autor sin nombre", licencia: "Licencia de Pixabay", fuente: "Pixabay"}));
}
const LIC_OV = {"by": "CC BY", "by-sa": "CC BY-SA", "cc0": "CC0", "pdm": "Dominio público"};
async function openverse(q){
  const r = await fetch("https://api.openverse.org/v1/images/?page_size=12&mature=false&license_type=commercial&q=" + enc(q), {headers: {"user-agent": UA}});
  if(!r.ok) return [];
  return ((await r.json()).results || []).filter(x => LIC_OV[x.license] && (x.thumbnail || x.url) && !(x.width < 500) && !(x.height < 350)
    && !/logo|map|menu|market|restaurant sign|plant/i.test(x.title || "")).map(x => ({thumb: x.thumbnail || x.url, pagina: x.foreign_landing_url || x.url,
    titulo: limpia(x.title) || q, autor: limpia(x.creator) || "autor sin nombre",
    licencia: (LIC_OV[x.license] + (x.license_version && /by/.test(x.license) ? " " + x.license_version : "")).trim(), fuente: "Openverse · " + limpia(x.source || x.provider || "")}));
}
async function buscaReales(env, r){
  const cands = [], vistos = new Set(); let pedidas = 0;
  const fuentes = [q => pexels(env, q), q => pixabay(env, q), q => openverse(q),
    async q => (await buscaCommons(q)).map(x => Object.assign(x, {fuente: "Wikimedia Commons"}))];
  for(const q of busquedas(r)){
    for(const f of fuentes){
      if(cands.length >= MAX_REVISAR_REALES || pedidas >= 14) break;
      pedidas++;
      let xs = []; try { xs = await f(q); } catch(e){ xs = []; }
      for(const x of xs){ if(cands.length < MAX_REVISAR_REALES && x.thumb && !vistos.has(x.pagina)){ vistos.add(x.pagina); cands.push(x); } }
    }
  }
  return {cands, pedidas};
}
async function miniatura(url){
  try {
    const r = await fetch(url, {headers: {"user-agent": UA}});
    if(!r.ok || !/^image\/(jpeg|png)/.test(r.headers.get("content-type") || "")) return null;
    const buf = await r.arrayBuffer();
    return buf.byteLength <= 600_000 ? aBase64(buf) : null;
  } catch(e){ return null; }
}
/* Busca, revisa y deja las 3 mejores. Devuelve "pendiente", "auto" o null (nada encontrado). */
async function procesaReales(env, r){
  const {cands, pedidas} = await buscaReales(env, r);
  if(!cands.length) return {res: null, pedidas};
  await env.DB.batch(cands.map((c, n) => env.DB.prepare("INSERT OR REPLACE INTO foto_candidata (receta, n, thumb, pagina, titulo, autor, licencia, fuente) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(r.id, n, c.thumb, c.pagina, c.titulo, c.autor, c.licencia, c.fuente)));
  const notas = [];
  for(let n = 0; n < cands.length; n++){
    const img = await miniatura(cands[n].thumb);
    const v = img ? await revisa(env, r, n, img) : null;
    notas.push({n, puntaje: v ? v.puntaje : -1, ok: !!(v && v.ok)});
  }
  notas.sort((a, b) => b.puntaje - a.puntaje);
  const sobran = notas.slice(QUEDAN).map(x => x.n);
  if(sobran.length) await env.DB.batch(sobran.flatMap(n => [
    env.DB.prepare("DELETE FROM foto_candidata WHERE receta = ? AND n = ?").bind(r.id, n),
    env.DB.prepare("DELETE FROM foto_revision WHERE receta = ? AND n = ?").bind(r.id, n)]));
  if(AUTO_APROBAR && notas[0].ok){ await aprueba(env, r.id, notas[0].n, notas[0]); return {res: "auto", pedidas}; }
  return {res: "pendiente", pedidas};
}

/* ---------- fotos con IA a partir de la FICHA VISUAL (MASTER_SPEC §53, documento del propietario 2026-12-10) ----------
   Modo "piloto": 20 recetas representativas (app/datos/fotos_piloto.json). Modo "ia": todas, solo cuando el
   propietario apruebe el piloto. Modo "reales": búsqueda de fotos reales (arriba). Nada se aprueba solo: el
   propietario elige. Hasta 3 intentos por receta; cada intento usa las correcciones del revisor del anterior. */
const MAX_INTENTOS = 3;
const FLUX2 = "@cf/black-forest-labs/flux-2-klein-4b";
const NEU_FLUX2 = 116;              // 4 mosaicos de 512 de salida (1024x816) x 26,05 + 2 de entrada (referencia 640x512) x 5,37
/* Referencia de estilo (2026-12-10): una de las fotos del propietario, del mismo tipo de plato, va como imagen de entrada.
   Su prompt ya dice "Estética de la referencia… No copiar los alimentos de la referencia". */
const REFERENCIA = {sopa: "cazuela-vacuno", crema: "ajiaco-pollo-papa", guiso: "charquican", pure: "charquican",
  bowl: "fit-ensalada-de-quinoa-con-camarones", ensalada: "fit-ensalada-de-quinoa-con-camarones", mezclada: "fit-ensalada-de-quinoa-con-camarones",
  postre: "pos-leche-nevada-liviana", reposteria: "pos-leche-nevada-liviana", capas: "pos-leche-nevada-liviana",
  batido: "pos-yogur-platano-avena", bebida: "pos-yogur-platano-avena", untable: "pos-yogur-platano-avena",
  sandwich: "burrito-desayuno", hamburguesa: "burrito-desayuno", empanada: "burrito-desayuno", bocadillo: "burrito-desayuno", huevo: "burrito-desayuno"};
async function referencia(env, f, momento){
  const nombre = (f.recipe_structure === "reposteria" && momento === "desayuno" ? "avena-cacao-platano" : null) || REFERENCIA[f.recipe_structure] || (momento === "desayuno" ? "avena-cacao-platano" : f.recipe_structure === "unico" && momento === "postre" ? "pos-macedonia" : "salmon-arroz-brocoli");
  try {
    const r = await env.ASSETS.fetch(new Request(`https://x/datos/fotos_propias/ref/${nombre}.jpg`));
    return r.ok ? {nombre, datos: await r.arrayBuffer()} : null;
  } catch(e){ return null; }
}
const ANCHO = 1024, ALTO = 816;     // 5:4 aprox., múltiplos de 16
const CONFIG = {modo: "piloto", umbral: "90", oa_modelo: "gpt-image-2", oa_calidad: "low", oa_tope_dia: "20", oa_tope_usd: "0"};
/* ---------- modo "openai" (2026-12-11, pedido del propietario: "que genere las imágenes sola con mi prompt exacto") ----------
   DE PAGO y APAGADO: solo funciona si (1) existe el secreto OPENAI_API_KEY en Cloudflare, (2) el propietario elige el modo
   "openai" en /fotos-revisar.html y (3) pone un tope de gasto en US$ mayor que 0 (por defecto 0 = no gasta nada).
   Usa el prompt del propietario tal cual (o el automático de la ficha si la receta no tiene) y su foto de referencia de estilo.
   1 intento por receta (sin bucle de correcciones, para no gastar de más); el resultado queda en revisión: nada se aprueba solo.
   El gasto se lleva con un costo ESTIMADO por imagen (alto a propósito); el límite real hay que ponerlo también en OpenAI. */
const OA_COSTO = {low: 0.02, medium: 0.07, high: 0.25};   // US$ por imagen 1536x1024, estimación conservadora (sobre el precio publicado)
const OA_TAMANO = "1536x1024";
const OA_MAX_DIA = 100;
async function usoOpenAI(env){
  const dia = new Date().toISOString().slice(0, 10);
  const h = await env.DB.prepare("SELECT n FROM openai_uso WHERE dia = ?").bind(dia).first();
  const t = await env.DB.prepare("SELECT COALESCE(SUM(n), 0) AS n, COALESCE(SUM(usd), 0) AS usd FROM openai_uso").first();
  return {dia, hoy: h ? h.n : 0, total: t.n, usd: Math.round(t.usd * 1000) / 1000};
}
/* null si se puede generar una imagen más; si no, el motivo en palabras simples. */
async function frenoOpenAI(env, cfg){
  if(!env.OPENAI_API_KEY) return "Falta la clave: guarda el secreto OPENAI_API_KEY en Cloudflare (Workers → plataforma-nutricional → Settings → Variables and Secrets).";
  const tope = Number(cfg.oa_tope_usd) || 0, costo = OA_COSTO[cfg.oa_calidad] || OA_COSTO.low, u = await usoOpenAI(env);
  if(tope <= 0) return "El tope de gasto en US$ está en 0: ponle un tope para encender el modo de pago.";
  if(u.usd + costo > tope + 1e-9) return `Se llegó al tope de gasto (US$ ${u.usd.toFixed(2)} de ${tope.toFixed(2)}, estimado). Súbelo si quieres seguir.`;
  if(u.hoy >= (Number(cfg.oa_tope_dia) || 0)) return `Se llegó al tope de ${cfg.oa_tope_dia} imágenes de hoy. Mañana sigue sola.`;
  return null;
}
async function generaOpenAI(env, cfg, prompt, ref){
  const p = {model: cfg.oa_modelo || CONFIG.oa_modelo, prompt: prompt.slice(0, 30000), n: 1, size: OA_TAMANO,
    quality: OA_COSTO[cfg.oa_calidad] ? cfg.oa_calidad : "low", output_format: "jpeg", output_compression: 82};
  const auth = {authorization: "Bearer " + env.OPENAI_API_KEY};
  let res;
  if(ref){                          // con la foto de referencia de estilo del propietario (endpoint de edición)
    const form = new FormData();
    for(const [k, v] of Object.entries(p)) form.append(k, String(v));
    form.append("image", new Blob([ref.datos], {type: "image/jpeg"}), ref.nombre + ".jpg");
    res = await fetch("https://api.openai.com/v1/images/edits", {method: "POST", headers: auth, body: form});
  } else res = await fetch("https://api.openai.com/v1/images/generations", {method: "POST", headers: {...auth, "content-type": "application/json"}, body: JSON.stringify(p)});
  let d = null; try { d = await res.json(); } catch(e){}
  if(!res.ok) throw new Error(`OpenAI ${res.status}: ` + (d && d.error && d.error.message || "sin detalle"));
  const img = d && d.data && d.data[0] && d.data[0].b64_json;
  if(!esImagen(img)) throw new Error("OpenAI no devolvió una imagen");
  if(img.length > 1_900_000) throw new Error("la imagen de OpenAI es demasiado grande para guardarla (" + Math.round(img.length / 1e6 * 0.75 * 10) / 10 + " MB)");
  return img;
}
async function config(env){
  const {results} = await env.DB.prepare("SELECT clave, valor FROM foto_config").all();
  return Object.assign({}, CONFIG, Object.fromEntries(results.map(x => [x.clave, x.valor])));
}
async function detalleReceta(env, r){
  try {
    const b = await (await env.ASSETS.fetch(new Request(`https://x/datos/recetas_detalle/${String(r.b ?? 0).padStart(2, "0")}.json`))).json();
    return Object.assign({}, r, b[r.id] || {});
  } catch(e){ return r; }
}
async function generaFlux2(env, prompt, seed, ref = null){
  const form = new FormData();
  form.append("prompt", prompt); form.append("width", String(ANCHO)); form.append("height", String(ALTO)); form.append("seed", String(seed));
  if(ref) form.append("input_image_0", new Blob([ref.datos], {type: "image/jpeg"}), ref.nombre + ".jpg");
  const fr = new Response(form);
  const res = await env.AI.run(FLUX2, {multipart: {body: fr.body, contentType: fr.headers.get("content-type")}});
  let img = null;
  if(res && typeof res.image === "string") img = res.image.replace(/^data:[^,]*,/, "");
  else if(res && (res instanceof ReadableStream || res instanceof ArrayBuffer || ArrayBuffer.isView(res))) img = await aBase64Bin(res);
  else if(res && res.image && (res.image instanceof ReadableStream || res.image instanceof ArrayBuffer || ArrayBuffer.isView(res.image))) img = await aBase64Bin(res.image);
  if(!esImagen(img)) throw new Error("la respuesta no trae una imagen (" + (res && typeof res === "object" ? "campos: " + Object.keys(res).join(", ") : typeof res) + ")");
  return img;
}
/* Si FLUX.2 klein falla (no por el tope gratis): se reintenta sin la foto de referencia y, si sigue fallando, con
   FLUX.1 schnell (el modelo que ya generó fotos en el sitio). Devuelve {img, modelo, neu} o null; el error queda guardado. */
async function generaConRespaldo(env, receta, prompt, seed, ref){
  const errores = [];
  const intenta = async (nombre, fn) => { try { const img = await fn(); if(esImagen(img)) return img; errores.push(nombre + ": imagen vacía"); }
    catch(e){ if(esCuota(e)) throw e; errores.push(nombre + ": " + textoError(e)); } return null; };
  let img = await intenta("FLUX.2 klein" + (ref ? " con referencia" : ""), () => generaFlux2(env, prompt, seed, ref));
  if(img) return {img, modelo: "FLUX.2 klein 4B", neu: NEU_FLUX2};
  if(ref){ img = await intenta("FLUX.2 klein sin referencia", () => generaFlux2(env, prompt, seed, null)); if(img) { await guardaError(env, receta, errores.join(" · ")); return {img, modelo: "FLUX.2 klein 4B", neu: NEU_FLUX2}; } }
  img = await intenta("FLUX.1 schnell", async () => { const r = await env.AI.run(FLUX, {prompt: prompt.slice(0, 2000), steps: 4, seed}); return r && r.image; });
  await guardaError(env, receta, errores.join(" · "));
  return img ? {img, modelo: "FLUX.1 schnell", neu: NEU.flux} : null;
}
async function calidad(env, f, img, umbral){
  const u = await usoDia(env);
  let salida;
  try { salida = await corre(env, VISION, {messages: [{role: "user", content: preguntaCalidad(f)}], image: `data:${tipoImg(img)};base64,${img}`, max_tokens: 400, temperature: 0}); }
  catch(e){ if(esCuota(e)) await sumaUso(env, u.dia, "agotado", 0).run(); return null; }
  const us = salida && salida.usage, neu = us && us.prompt_tokens != null ? (us.prompt_tokens * 4410 + (us.completion_tokens || 0) * 61493) / 1e6 : NEU.revision;
  await sumaUso(env, u.dia, "revision", neu).run();
  return Object.assign(leeCalidad(f, salida, umbral), {neuronas: neu});
}
const etapa = (env, receta, e, extra = "") => env.DB.prepare("UPDATE foto_trabajo SET etapa = ?, actualizado = ?" + extra + " WHERE receta = ?").bind(e, new Date().toISOString(), receta);
/* Una receta: ficha → hasta 3 intentos (generar, evaluar, corregir) → revisión manual. */
export async function procesaIA(env, r0, modo, nota = null){
  const cfg = await config(env), umbral = Number(cfg.umbral) || 90;
  const ahora = new Date().toISOString();
  const previo = await env.DB.prepare("SELECT nota FROM foto_trabajo WHERE receta = ?").bind(r0.id).first();
  nota = nota ?? (previo && previo.nota) ?? "";
  await env.DB.batch([
    env.DB.prepare("INSERT INTO foto_trabajo (receta, nombre, modo, etapa, intentos, nota, actualizado) VALUES (?, ?, ?, 'analizando', 0, ?, ?) " +
      "ON CONFLICT(receta) DO UPDATE SET modo = excluded.modo, etapa = 'analizando', intentos = 0, nota = excluded.nota, actualizado = excluded.actualizado").bind(r0.id, r0.nombre, modo, nota, ahora),
    env.DB.prepare("INSERT INTO foto_estado (receta, nombre, estado, buscado) VALUES (?, ?, 'generando', ?) ON CONFLICT(receta) DO UPDATE SET estado = 'generando'").bind(r0.id, r0.nombre, ahora)]);
  const r = await detalleReceta(env, r0);
  const ref = await referencia(env, fichaVisual(r, {}), r.momento);
  let correcciones = "", mejor = null, hechos = 0;
  const pago = modo === "openai";
  for(let k = 1; k <= (pago ? 1 : MAX_INTENTOS); k++){
    const u = await usoDia(env);
    if(pago){ const freno = await frenoOpenAI(env, cfg); if(freno){ await guardaError(env, r.id, freno); break; } }
    else if(u.agotado || u.neuronas + NEU_FLUX2 + NEU.revision > PRESUPUESTO) break;
    const f = fichaVisual(r, {nota, correcciones});
    f.style_reference = ref ? ref.nombre : null;
    if(k > 1) await etapa(env, r.id, "requiere_correccion").run();
    await env.DB.prepare("UPDATE foto_trabajo SET etapa = 'generando', ficha = ?, version = ?, intentos = ?, actualizado = ? WHERE receta = ?")
      .bind(JSON.stringify(f), f.recipe_version, k, new Date().toISOString(), r.id).run();
    let gen = null;
    if(pago){
      try { const m = cfg.oa_modelo || CONFIG.oa_modelo; gen = {img: await generaOpenAI(env, cfg, f.positive_prompt, ref), modelo: m, neu: 0}; }
      catch(e){ await guardaError(env, r.id, textoError(e)); }
      if(gen){ const usd = OA_COSTO[cfg.oa_calidad] || OA_COSTO.low;
        await env.DB.prepare("INSERT INTO openai_uso (dia, n, usd) VALUES (?, 1, ?) ON CONFLICT(dia) DO UPDATE SET n = n + 1, usd = usd + excluded.usd").bind(u.dia, usd).run(); }
    } else {
      try { gen = await generaConRespaldo(env, r.id, f.positive_prompt, semilla(r.id, k), ref); }
      catch(e){ if(esCuota(e)) await sumaUso(env, u.dia, "agotado", 0).run(); await guardaError(env, r.id, "Tope gratis de Workers AI: " + textoError(e)); }
    }
    if(!gen){ await etapa(env, r.id, "error").run(); break; }
    const img = gen.img;
    if(!pago) await sumaUso(env, u.dia, gen.modelo === "FLUX.1 schnell" ? "flux" : "flux2", gen.neu).run();
    const n = 89 + k;
    await env.DB.batch([
      env.DB.prepare("INSERT OR REPLACE INTO foto_candidata (receta, n, titulo, autor, licencia, fuente, img) VALUES (?, ?, ?, 'IA', ?, ?, ?)").bind(r.id, n, "Intento " + k, gen.modelo.replace(" 4B", ""), pago ? "OpenAI" : "Workers AI", img),
      env.DB.prepare("INSERT INTO foto_uso (dia, n) VALUES (?, 1) ON CONFLICT(dia) DO UPDATE SET n = n + 1").bind(u.dia)]);
    await etapa(env, r.id, "evaluando").run();
    const u2 = await usoDia(env);    // con OpenAI la revisión automática es gratis (Workers AI) y solo se hace si queda tramo
    const q = pago && (u2.agotado || u2.neuronas + NEU.revision > PRESUPUESTO) ? null : await calidad(env, f, img, umbral);
    hechos++;
    const detalle = q ? {puntos: q.detalle, criticos: q.criticos, faltan: q.faltan, extras: q.extras, correcciones: q.correcciones} : {criticos: ["sin revisión (tope del día)"]};
    const motivos = q ? [...q.criticos, q.faltan.length ? "no se ve: " + q.faltan.join(", ") : ""].filter(Boolean) : [];
    const texto = !q ? "Sin revisión automática" : q.aprobada ? `Calidad ${q.puntaje}/100: pasa`
      : `Calidad ${q.puntaje}/100: ` + (motivos.length ? motivos.join("; ") : `bajo el mínimo de ${umbral}`);
    await env.DB.batch([
      env.DB.prepare("INSERT OR REPLACE INTO foto_intento (receta, intento, n, modelo, prompt, puntaje, aprobada, detalle, neuronas, creado) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
        .bind(r.id, k, n, gen.modelo, f.positive_prompt, q ? q.puntaje : null, q && q.aprobada ? 1 : 0, JSON.stringify(detalle), gen.neu + (q ? q.neuronas : 0), new Date().toISOString()),
      env.DB.prepare("INSERT OR REPLACE INTO foto_revision (receta, n, ok, puntaje, detalle) VALUES (?, ?, ?, ?, ?)").bind(r.id, n, q && q.aprobada ? 1 : 0, q ? q.puntaje : 0, texto)]);
    if(q && (!mejor || q.puntaje > mejor.puntaje)) mejor = {n, puntaje: q.puntaje, aprobada: q.aprobada};
    if(!q || q.aprobada) break;
    correcciones = q.correcciones;
  }
  const fin = !hechos ? "pendiente" : "revision_manual";
  await env.DB.batch([etapa(env, r.id, fin),
    env.DB.prepare("UPDATE foto_estado SET estado = ? WHERE receta = ?").bind(hechos ? "pendiente" : "sin_real", r.id)]);
  if(!hechos) await env.DB.batch([env.DB.prepare("DELETE FROM foto_trabajo WHERE receta = ?").bind(r.id),     // sin imagen: vuelve a la cola
    env.DB.prepare("DELETE FROM foto_estado WHERE receta = ? AND receta NOT IN (SELECT receta FROM foto_ok)").bind(r.id)]);
  return {hechos, mejor};
}
async function siguienteIA(env, modo){
  const recetas = await listaRecetas(env);
  const {results} = await env.DB.prepare("SELECT receta FROM foto_trabajo").all();
  const hechas = new Set(results.map(x => x.receta));
  let ids;
  if(modo === "piloto"){
    try { ids = (await (await env.ASSETS.fetch(new Request("https://x/datos/fotos_piloto.json"))).json()).recetas; } catch(e){ ids = []; }
  } else {
    const {results: ok} = await env.DB.prepare("SELECT receta FROM foto_ok").all();
    const conFoto = new Set(ok.map(x => x.receta));
    ids = recetas.filter(r => !conFoto.has(r.id)).map(r => r.id);
  }
  const id = ids.find(x => !hechas.has(x));
  return id ? recetas.find(r => r.id === id) || null : null;
}

export async function buscaLote(env, k = POR_TANDA){
  await esquema(env);
  const {modo} = await config(env);
  if(modo === "piloto" || modo === "ia" || modo === "openai"){
    const atrasoIA = (await env.DB.prepare("SELECT COUNT(*) AS c FROM foto_trabajo t WHERE t.etapa = 'revision_manual' AND EXISTS (SELECT 1 FROM foto_candidata c WHERE c.receta = t.receta AND c.n >= 90)").first()).c;
    if(atrasoIA >= MAX_POR_REVISAR) return {modo, procesadas: 0, atraso: atrasoIA};
    if(modo === "openai"){ const freno = await frenoOpenAI(env, await config(env)); if(freno) return {modo, procesadas: 0, atraso: atrasoIA, freno}; }
    else { const u = await usoDia(env);
      if(u.agotado || u.neuronas + NEU_FLUX2 + NEU.revision > PRESUPUESTO) return {modo, procesadas: 0, atraso: atrasoIA, sinPresupuesto: true}; }
    let procesadas = 0, intentos = 0, error = null;
    for(let i = 0; i < k; i++){
      const r = await siguienteIA(env, modo);
      if(!r) return {modo, procesadas, intentos, atraso: atrasoIA, terminado: true};
      const antes = (await config(env)).ultimo_error;
      const x = await procesaIA(env, r, modo);
      if(!x.hechos){ const c = await config(env); if(c.ultimo_error !== antes) try { error = JSON.parse(c.ultimo_error).mensaje; } catch(e){} break; }
      procesadas++; intentos += x.hechos;
    }
    return {modo, procesadas, intentos, atraso: atrasoIA, ...(error ? {error} : {})};
  }
  // solo cuentan las que esperan una elección; las "sin foto encontrada" no frenan la cola
  const atraso = (await env.DB.prepare("SELECT COUNT(*) AS c FROM foto_estado WHERE estado = 'pendiente'").first()).c;
  if(atraso >= MAX_POR_REVISAR) return {revisadas: 0, conFoto: 0, auto: 0, consultas: 0, atraso};
  if(!quedaParaRevisar(await usoDia(env))) return {revisadas: 0, conFoto: 0, auto: 0, consultas: 0, atraso, sinPresupuesto: true};
  k = Math.min(k, MAX_POR_REVISAR - atraso);
  const recetas = await listaRecetas(env);
  const {results} = await env.DB.prepare("SELECT receta, estado FROM foto_estado").all();
  const est = new Map(results.map(r => [r.receta, r.estado]));
  const tanda = [...recetas.filter(r => est.get(r.id) === "rehacer"), ...recetas.filter(r => !est.has(r.id))].slice(0, k);
  let pedidas = 0, conFoto = 0, auto = 0;
  for(const r of tanda){
    await env.DB.prepare("INSERT OR REPLACE INTO foto_estado (receta, nombre, estado, buscado) VALUES (?, ?, 'sin_real', ?)")
      .bind(r.id, r.nombre, new Date().toISOString()).run();
    const real = await procesaReales(env, r);
    pedidas += real.pedidas;
    let res = real.res;
    if(!res && IA_ACTIVA) res = await procesaReceta(env, r);
    if(res === "pendiente") await env.DB.prepare("UPDATE foto_estado SET estado = 'pendiente' WHERE receta = ?").bind(r.id).run();
    if(res === "auto") auto++;
    if(res) conFoto++;
  }
  return {revisadas: tanda.length, conFoto, auto, consultas: pedidas, atraso};
}

/* ---------- API ---------- */
function aBase64(buf){ const b = new Uint8Array(buf); let s = ""; for(let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); }
const deBase64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
async function cuerpo(request){ try { return await request.json(); } catch(e){ return null; } }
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
    const {results: est} = await env.DB.prepare("SELECT e.receta, e.nombre, e.estado, t.etapa, t.intentos, t.ficha, t.nota FROM foto_estado e " +
      "LEFT JOIN foto_trabajo t ON t.receta = e.receta WHERE e.estado IN ('pendiente','sin_real') ORDER BY t.receta IS NULL, e.estado, e.buscado LIMIT 6").all();
    const out = [];
    for(const e of est){
      const {results: cs} = await env.DB.prepare("SELECT c.n, c.thumb, c.pagina, c.titulo, c.autor, c.licencia, c.fuente, c.img IS NOT NULL AS ia, " +
        "v.ok AS rev_ok, v.puntaje, v.detalle FROM foto_candidata c LEFT JOIN foto_revision v ON v.receta = c.receta AND v.n = c.n " +
        "WHERE c.receta = ? ORDER BY COALESCE(v.puntaje, -1) DESC, (c.n >= 90) DESC, c.n").bind(e.receta).all();
      let trabajo = null;
      if(e.etapa){
        const f = JSON.parse(e.ficha || "{}");
        const {results: ints} = await env.DB.prepare("SELECT intento, n, puntaje, aprobada, detalle FROM foto_intento WHERE receta = ? ORDER BY intento").bind(e.receta).all();
        trabajo = {etapa: e.etapa, intentos: e.intentos, nota: e.nota || "", ficha: f.recipe_id ? {estructura: f.recipe_structure, porcion_g: f.serving_weight_g_estimado,
          visibles: (f.visible_ingredients || []).map(x => `${x.en} (${x.g} g crudo)`), mezclados: (f.partially_visible_ingredients || []).map(x => x.en),
          ocultos: (f.hidden_ingredients || []).map(x => `${x.en}: ${x.como}`), prohibidos: f.prohibited_ingredients || [], vajilla: f.vessel_type, camara: f.camera_angle,
          fondo: f.background_description, referencia: f.style_reference || null, origen: f.prompt_origen || null, confianza: f.confidence_score, incertidumbres: f.uncertainties || [], prompt: f.positive_prompt} : null,
          intentos_log: ints.map(x => ({intento: x.intento, n: x.n, puntaje: x.puntaje, aprobada: !!x.aprobada, detalle: JSON.parse(x.detalle || "{}")}))};
      }
      out.push({receta: e.receta, nombre: e.nombre, estado: e.estado, trabajo, componentes: describePlato(e.nombre).partes.map(p => conTildes(e.nombre, p.es)),
        cands: cs.map(c => ({n: c.n, thumb: c.thumb, pagina: c.pagina, titulo: c.titulo, autor: c.autor, licencia: c.licencia, fuente: c.fuente,
          ia: !!c.ia, revision: c.detalle == null ? null : {ok: !!c.rev_ok, puntaje: c.puntaje, detalle: c.detalle}}))});
    }
    const {results: autos} = await env.DB.prepare("SELECT a.receta, e.nombre, a.puntaje, a.aprobado FROM foto_auto a JOIN foto_estado e ON e.receta = a.receta ORDER BY a.aprobado DESC LIMIT 12").all();
    const cuenta = async q => (await env.DB.prepare(q).first()).c;
    const u = await usoDia(env);
    const cfg = await config(env);
    let piloto = [];
    try { piloto = (await (await env.ASSETS.fetch(new Request("https://x/datos/fotos_piloto.json"))).json()).recetas; } catch(e){ piloto = []; }
    const prom = await env.DB.prepare("SELECT AVG(puntaje) AS p, COUNT(*) AS c FROM foto_intento WHERE puntaje IS NOT NULL").first();
    const ia = {modo: cfg.modo, umbral: Number(cfg.umbral), pilotoTotal: piloto.length,
      pilotoHechas: piloto.length ? (await env.DB.prepare(`SELECT COUNT(*) AS c FROM foto_trabajo WHERE receta IN (${piloto.map(() => "?").join(",")})`).bind(...piloto).first()).c : 0,
      enRevision: await cuenta("SELECT COUNT(*) AS c FROM foto_trabajo t WHERE t.etapa = 'revision_manual' AND EXISTS (SELECT 1 FROM foto_candidata c WHERE c.receta = t.receta AND c.n >= 90)"),
      ultimoError: (() => { try { return JSON.parse(cfg.ultimo_error); } catch(e) { return null; } })(),
      openai: {clave: !!env.OPENAI_API_KEY, modelo: cfg.oa_modelo, calidad: cfg.oa_calidad, topeDia: Number(cfg.oa_tope_dia), topeUsd: Number(cfg.oa_tope_usd),
        costoImagen: OA_COSTO[cfg.oa_calidad] || OA_COSTO.low, ...(await usoOpenAI(env))},
      intentos: prom.c, puntajePromedio: prom.p == null ? null : Math.round(prom.p), neuronasIA: Math.round((await env.DB.prepare("SELECT COALESCE(SUM(neuronas), 0) AS s FROM foto_intento").first()).s)};
    return json({ia, recetas: out, auto: autos, aprobadas: await cuenta("SELECT COUNT(*) AS c FROM foto_ok"),
      aprobadasSolas: await cuenta("SELECT COUNT(*) AS c FROM foto_auto"),
      porRevisar: await cuenta("SELECT COUNT(*) AS c FROM foto_estado WHERE estado IN ('pendiente','sin_real')"),
      buscadas: await cuenta("SELECT COUNT(*) AS c FROM foto_estado"), total: (await listaRecetas(env)).length,
      hoy: {imagenes: u.imagenes, revisiones: u.revisiones, neuronas: Math.round(u.neuronas), presupuesto: PRESUPUESTO, agotado: u.agotado}});
  }
  m = ruta.match(/^\/api\/fotos\/cand\/(.+)\/(\d+)$/);
  if(m && M === "GET"){
    const c = await env.DB.prepare("SELECT img FROM foto_candidata WHERE receta = ? AND n = ?").bind(decodeURIComponent(m[1]), +m[2]).first();
    if(!c || !c.img) return json({error: "No existe."}, 404);
    return new Response(deBase64(c.img), {headers: {"content-type": tipoImg(c.img), "cache-control": "private, max-age=86400"}});
  }
  if(M !== "POST") return json({error: "No existe."}, 404);
  if(!(request.headers.get("content-type") || "").includes("application/json")) return json({error: "Se esperaba JSON."}, 415);
  if(ruta === "/api/fotos/buscar-ahora") return json(await buscaLote(env, 1));
  if(ruta === "/api/fotos/config"){
    const b = await cuerpo(request) || {}, cambios = [];
    if(b.modo === "openai" && !env.OPENAI_API_KEY) return json({error: "Primero guarda la clave OPENAI_API_KEY en Cloudflare (Workers → plataforma-nutricional → Settings → Variables and Secrets)."}, 400);
    if(["piloto", "ia", "openai"].includes(b.modo)) cambios.push(["modo", b.modo]);
    if(OA_COSTO[b.calidad] && b.calidad !== "high") cambios.push(["oa_calidad", b.calidad]);
    if(typeof b.modelo === "string" && /^[a-z0-9][a-z0-9.\-]{2,40}$/.test(b.modelo)) cambios.push(["oa_modelo", b.modelo]);
    if(b.topeDia !== undefined && Number.isInteger(Number(b.topeDia)) && Number(b.topeDia) >= 0 && Number(b.topeDia) <= OA_MAX_DIA) cambios.push(["oa_tope_dia", String(Number(b.topeDia))]);
    if(b.topeUsd !== undefined && Number(b.topeUsd) >= 0 && Number(b.topeUsd) <= 100) cambios.push(["oa_tope_usd", String(Math.round(Number(b.topeUsd) * 100) / 100)]);
    if(Number(b.umbral) >= 50 && Number(b.umbral) <= 100) cambios.push(["umbral", String(Math.round(Number(b.umbral)))]);
    if(!cambios.length) return json({error: "Nada que cambiar."}, 400);
    await env.DB.batch(cambios.map(([k, v]) => env.DB.prepare("INSERT OR REPLACE INTO foto_config (clave, valor) VALUES (?, ?)").bind(k, v)));
    return json({ok: true, config: await config(env)});
  }
  const b = await cuerpo(request), receta = b && typeof b.receta === "string" ? b.receta.slice(0, 200) : null;
  if(ruta === "/api/fotos/subir"){              // foto hecha por el propietario (p. ej. en ChatGPT con su prompt): queda aprobada
    const r = receta && (await listaRecetas(env)).find(x => x.id === receta);
    if(!r) return json({error: "Receta desconocida."}, 404);
    const img = typeof b.img === "string" ? b.img.replace(/^data:[^,]*,/, "") : "";
    if(!/^(\/9j\/|iVBOR|UklGR)/.test(img)) return json({error: "El archivo no es una imagen JPG, PNG o WebP."}, 400);
    if(img.length > 1_400_000) return json({error: "La foto es demasiado grande (máximo ~1 MB)."}, 413);
    const credito = "Imagen generada con IA (ChatGPT) por el propietario", ahora = new Date().toISOString();
    await env.DB.batch([
      env.DB.prepare("INSERT OR REPLACE INTO foto_ok (receta, img, tipo, credito, pagina, aprobado) VALUES (?, ?, ?, ?, NULL, ?)").bind(receta, img, tipoImg(img), credito, ahora),
      env.DB.prepare("INSERT INTO foto_estado (receta, nombre, estado, buscado, decidido) VALUES (?, ?, 'aprobada', ?, ?) " +
        "ON CONFLICT(receta) DO UPDATE SET estado = 'aprobada', decidido = excluded.decidido").bind(receta, r.nombre, ahora, ahora),
      env.DB.prepare("UPDATE foto_trabajo SET etapa = 'aprobada', actualizado = ? WHERE receta = ?").bind(ahora, receta),
      env.DB.prepare("DELETE FROM foto_auto WHERE receta = ?").bind(receta)]);
    return json({ok: true, receta, nombre: r.nombre, credito});
  }
  const est = receta && await env.DB.prepare("SELECT nombre FROM foto_estado WHERE receta = ?").bind(receta).first();
  if(!est) return json({error: "Receta desconocida."}, 404);
  const ahora = new Date().toISOString();

  if(ruta === "/api/fotos/aprobar"){
    const a = await aprueba(env, receta, Number(b.n), null);
    return a.error ? json({error: a.error}, a.st) : json(a);
  }
  if(ruta === "/api/fotos/descartar"){
    await env.DB.batch([env.DB.prepare("UPDATE foto_estado SET estado = 'descartada', decidido = ? WHERE receta = ?").bind(ahora, receta),
      env.DB.prepare("UPDATE foto_trabajo SET etapa = 'rechazada', actualizado = ? WHERE receta = ?").bind(ahora, receta),
      env.DB.prepare("DELETE FROM foto_candidata WHERE receta = ?").bind(receta), env.DB.prepare("DELETE FROM foto_revision WHERE receta = ?").bind(receta)]);
    return json({ok: true});
  }
  if(ruta === "/api/fotos/regenerar"){         // nueva tanda de hasta 3 intentos, con la nota del propietario
    const r = (await listaRecetas(env)).find(x => x.id === receta);
    if(!r) return json({error: "Receta desconocida."}, 404);
    const nota = typeof b.nota === "string" ? b.nota.slice(0, 400) : null;
    const cfgR = await config(env);
    if(cfgR.modo === "openai"){ const freno = await frenoOpenAI(env, cfgR); if(freno) return json({error: "No se generó (modo de pago). " + freno}, 429); }   // sin borrar las imágenes que ya hay
    await env.DB.batch([env.DB.prepare("DELETE FROM foto_intento WHERE receta = ?").bind(receta),
      env.DB.prepare("DELETE FROM foto_candidata WHERE receta = ? AND n >= 90").bind(receta), env.DB.prepare("DELETE FROM foto_revision WHERE receta = ? AND n >= 90").bind(receta)]);
    const x = await procesaIA(env, r, (await config(env)).modo === "reales" ? "manual" : (await config(env)).modo, nota);
    if(!x.hechos){ let m = ""; try { m = JSON.parse((await config(env)).ultimo_error).mensaje; } catch(e){}
      return json({error: "No se pudo generar (" + (cfgR.modo === "openai" ? "error de OpenAI" : "tope gratis del día o error del modelo") + ")." + (m ? " Detalle: " + m : "")}, 429); }
    return json({ok: true, ...x});
  }
  if(ruta === "/api/fotos/quitar"){             // quitar una foto aprobada (sobre todo las aprobadas solas): vuelve a la cola
    await env.DB.batch([env.DB.prepare("DELETE FROM foto_ok WHERE receta = ?").bind(receta), env.DB.prepare("DELETE FROM foto_auto WHERE receta = ?").bind(receta),
      env.DB.prepare("UPDATE foto_estado SET estado = 'rehacer', decidido = ? WHERE receta = ?").bind(ahora, receta)]);
    return json({ok: true});
  }
  if(ruta === "/api/fotos/ia"){
    const r = (await listaRecetas(env)).find(x => x.id === receta) || {id: receta, nombre: est.nombre};
    const ya = (await env.DB.prepare("SELECT COUNT(*) AS c FROM foto_candidata WHERE receta = ? AND n >= 90").bind(receta).first()).c;
    const g = await generaIA(env, r, ya);
    if(g.error) return json({error: g.error}, g.st);
    const rev = await revisa(env, r, g.n, g.img);
    await env.DB.prepare("UPDATE foto_estado SET estado = 'pendiente' WHERE receta = ?").bind(receta).run();
    return json({ok: true, n: g.n, revision: rev});
  }
  return json({error: "No existe."}, 404);
}
