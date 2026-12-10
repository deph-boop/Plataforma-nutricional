/* Dictado libre de lo que comí y lo que compré (2026-12-10, pedido del propietario).
   La persona dicta un relato largo ("en el desayuno comí 2 tostadas de pan integral, 2 huevos como 130 gramos…
   a eso de las 3 me compré un chilenito… compré una caja de 180 huevos a 28.000"). Un modelo de lenguaje de Workers AI
   SOLO ordena el relato: comidas con sus alimentos y las cantidades QUE LA PERSONA DIJO, y las compras con su precio.
   No calcula calorías ni inventa gramos: los nutrientes salen después del catálogo de la app (leeComidaTexto) y lo que
   no está en el catálogo queda "sin dato" para que la persona lo complete.
   Costo: tramo gratis de Workers AI (se cuenta en la misma tabla ia_uso que las fotos, con un tope diario). */
import { sesionDe, hayCuentas } from "./acceso.js";

export const MODELO_TEXTO = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
// Neuronas por millón de tokens según el precio publicado del modelo (US$0,293 entrada / US$2,253 salida; 1 neurona = US$0,000011)
const NEU_ENTRADA = 26668, NEU_SALIDA = 204805, NEU_ESTIMADO = 250;
const TOPE_DIA = 9500;          // neuronas de TODO Workers AI en el día (fotos se detienen en 7.500); tramo gratis 10.000
const POR_PERSONA_DIA = 30;     // dictados por persona al día
const MAX_TEXTO = 4000;
export const COMIDAS = ["Desayuno", "Colación", "Entrada", "Almuerzo", "Ensalada", "Postre", "Once", "Snack", "Cena"];
const UNIDADES = ["un", "kg", "g", "l", "ml"];

const ESQUEMA = {
  type: "object",
  properties: {
    comidas: {type: "array", items: {type: "object", properties: {
      comida: {type: "string", enum: COMIDAS},
      hora: {type: ["string", "null"]},
      alimentos: {type: "array", items: {type: "object", properties: {
        nombre: {type: "string"}, cantidad: {type: ["string", "null"]}, gramos: {type: ["number", "null"]}, kcal_dichas: {type: ["number", "null"]}},
        required: ["nombre", "cantidad", "gramos", "kcal_dichas"]}}},
      required: ["comida", "hora", "alimentos"]}},
    compras: {type: "array", items: {type: "object", properties: {
      producto: {type: "string"}, cantidad: {type: ["number", "null"]}, unidad: {type: ["string", "null"], enum: [...UNIDADES, null]},
      precio_total: {type: ["number", "null"]}, peso_unidad_g: {type: ["number", "null"]}},
      required: ["producto", "cantidad", "unidad", "precio_total", "peso_unidad_g"]}},
    planes: {type: "array", items: {type: "string"}},
  },
  required: ["comidas", "compras", "planes"],
};

export const INSTRUCCIONES = `Eres un asistente que ORDENA lo que una persona de Chile dictó sobre lo que comió hoy y lo que compró.
El texto viene de un dictado por voz: tiene muletillas, dudas y repeticiones; ignóralas.
Responde SOLO con JSON con esta forma: {"comidas":[{"comida":"…","hora":"…"|null,"alimentos":[{"nombre":"…","cantidad":"…"|null,"gramos":número|null,"kcal_dichas":número|null}]}],"compras":[{"producto":"…","cantidad":número|null,"unidad":"un"|"kg"|"g"|"l"|"ml"|null,"precio_total":número|null,"peso_unidad_g":número|null}],"planes":["…"]}
Reglas:
- "comida" es una de: ${COMIDAS.join(", ")}. Usa la que la persona nombra. Si solo da una hora: antes de 11:00 Desayuno; 11:00–12:30 Colación; 12:30–15:00 Almuerzo; 15:00–16:30 Snack; 16:30–20:00 Once; después de 20:00 Cena. Algo comido "durante el día" o sin momento claro va en Colación.
- "nombre": el alimento en español de Chile, genérico y corto, sin marcas ni cantidades (ej.: "pan integral", "huevo", "lechuga", "café descafeinado", "leche", "nectarín", "tallarines", "garbanzos en conserva", "cebollín", "chilenito"). Un alimento por elemento: "pan con huevo" son dos.
- "cantidad": lo que la persona dijo, sin el nombre (ej.: "2 tostadas", "1 tacita", "1 cucharadita", "4 chicos"), o null.
- "gramos": SOLO si la persona dijo un peso o volumen (g, kilos, ml, cc; "como 130 gramos" → 130; "70 ml" → 70; "1 kilo" → 1000; "un Tetra Pak de 230 gramos" → 230). Si no lo dijo, null. NUNCA estimes ni inventes gramos.
- "kcal_dichas": SOLO si la persona dijo calorías ("debe tener unas 400 o 500 calorías" → 450, el promedio). Si no, null.
- Lo que la persona dice que NO comió ("no le eché yogur") no va.
- "compras": lo que dice que compró, con cantidad y unidad del envase ("caja de 180 huevos" → 180, "un"; "saco de 25 kilos de papa" → 25, "kg") y el precio total en pesos ("28 lucas" o "28.000" → 28000). "peso_unidad_g" solo si lo dijo ("cada huevo 60 a 65 gramos" → 62.5).
- "planes": lo que piensa comer o hacer después (ej.: "comer pan con huevo más tarde", "hacer deporte en un rato"), en frases cortas.
- No agregues alimentos, cantidades ni precios que la persona no dijo.`;

const json = (o, st = 200) => new Response(JSON.stringify(o), {status: st, headers: {"content-type": "application/json; charset=utf-8", "cache-control": "no-store"}});
const hoy = () => new Date().toISOString().slice(0, 10);

async function esquema(env){
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS ia_uso (dia TEXT NOT NULL, tipo TEXT NOT NULL, n INTEGER NOT NULL, neuronas REAL NOT NULL, PRIMARY KEY (dia, tipo))"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS dictado_uso (dia TEXT NOT NULL, persona TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (dia, persona))")]);
}

/* Deja el resultado del modelo en una forma segura y predecible (el modelo puede equivocarse de tipos). */
export function limpiaDictado(o){
  const txt = (v, max = 80) => typeof v === "string" ? v.replace(/[\r\n,;:]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : "";
  const num = v => { const x = typeof v === "string" ? parseFloat(v.replace(/\./g, "").replace(",", ".")) : v; return typeof x === "number" && isFinite(x) && x > 0 ? x : null; };
  const comidas = (Array.isArray(o && o.comidas) ? o.comidas : []).map(c => ({
    comida: COMIDAS.includes(c && c.comida) ? c.comida : porHora(c && c.hora),
    hora: txt(c && c.hora, 20) || null,
    alimentos: (Array.isArray(c && c.alimentos) ? c.alimentos : []).map(a => ({
      nombre: txt(a && a.nombre, 60), cantidad: txt(a && a.cantidad, 40) || null,
      gramos: num(a && a.gramos), kcal_dichas: num(a && a.kcal_dichas)})).filter(a => a.nombre)})).filter(c => c.alimentos.length);
  const compras = (Array.isArray(o && o.compras) ? o.compras : []).map(c => ({
    producto: txt(c && c.producto, 60), cantidad: num(c && c.cantidad), unidad: UNIDADES.includes(c && c.unidad) ? c.unidad : null,
    precio_total: num(c && c.precio_total), peso_unidad_g: num(c && c.peso_unidad_g)})).filter(c => c.producto);
  const planes = (Array.isArray(o && o.planes) ? o.planes : []).map(p => txt(p, 120)).filter(Boolean).slice(0, 6);
  return {comidas, compras, planes};
}

/* Comida según la hora dicha ("15:30", "a las 4"), con las mismas reglas que se le dan al modelo. */
export function porHora(h){
  const m = String(h || "").match(/(\d{1,2})(?:[:.](\d{2}))?/);
  if(!m) return "Colación";
  let x = Number(m[1]) + (m[2] ? Number(m[2]) / 60 : 0);
  if(x >= 1 && x < 8 && !m[2] && !/ma[nñ]ana|\bam\b|madrugada/i.test(String(h))) x += 12;   // "a las 4" = de la tarde
  return x < 11 ? "Desayuno" : x < 12.5 ? "Colación" : x < 15 ? "Almuerzo" : x < 16.5 ? "Snack" : x < 20 ? "Once" : "Cena";
}
/* Texto en el formato que ya lee la app: "Desayuno: 2 tostadas de pan integral, huevo (130 g)". */
export function lineasComida(d){
  return d.comidas.map(c => `${c.comida}: ` + c.alimentos.map(a =>
    a.gramos ? `${a.nombre} (${Math.round(a.gramos)} g)`
      : [a.cantidad, a.cantidad && /[a-záéíóúñ]$/i.test(a.cantidad) && !/\bde$/i.test(a.cantidad) ? "de" : "", a.nombre].filter(Boolean).join(" ")
  ).join(", ")).join("\n");
}

function leeSalida(salida){
  const r = salida && salida.response;
  if(r && typeof r === "object") return r;
  if(typeof r !== "string") return null;
  const m = r.match(/\{[\s\S]*\}/);
  try { return m ? JSON.parse(m[0]) : null; } catch(e){ return null; }
}

export async function apiDictado(request, env, ruta){
  if(ruta !== "/api/dictado/comida") return null;
  if(request.method !== "POST") return json({error: "No existe."}, 404);
  if(!(request.headers.get("content-type") || "").includes("application/json")) return json({error: "Se esperaba JSON."}, 415);
  const abierto = !(await hayCuentas(env)), s = abierto ? null : await sesionDe(request, env);
  if(!abierto && !s) return json({error: "Inicia sesión para usar el dictado inteligente."}, 401);
  if(!env.AI) return json({error: "El dictado inteligente no está disponible ahora."}, 503);
  let b; try { b = await request.json(); } catch(e){ b = null; }
  const texto = b && typeof b.texto === "string" ? b.texto.trim() : "";
  if(texto.length < 5) return json({error: "Dicta o escribe lo que comiste."}, 400);
  if(texto.length > MAX_TEXTO) return json({error: `Es muy largo: máximo ${MAX_TEXTO} caracteres. Divídelo en dos.`}, 413);
  await esquema(env);
  const dia = hoy(), persona = s ? String(s.usuario || s.id || "cuenta") : "abierto";
  const uso = await env.DB.prepare("SELECT COALESCE(SUM(neuronas), 0) AS neu FROM ia_uso WHERE dia = ?").bind(dia).first();
  const mio = await env.DB.prepare("SELECT n FROM dictado_uso WHERE dia = ? AND persona = ?").bind(dia, persona).first();
  if((mio && mio.n >= POR_PERSONA_DIA) || uso.neu + NEU_ESTIMADO > TOPE_DIA)
    return json({error: "Se acabó el uso gratis de hoy para ordenar dictados. Puedes escribirlo así: \"Desayuno: 2 huevos (130 g), pan integral\"."}, 429);
  let salida;
  try {
    salida = await env.AI.run(MODELO_TEXTO, {messages: [{role: "system", content: INSTRUCCIONES}, {role: "user", content: texto}],
      response_format: {type: "json_schema", json_schema: ESQUEMA}, max_tokens: 1500, temperature: 0});
  } catch(e){
    return json({error: "No pude ordenar el dictado ahora (" + String(e && e.message || e).slice(0, 80) + ")."}, 502);
  }
  const us = salida && salida.usage;
  const neu = us && us.prompt_tokens != null ? (us.prompt_tokens * NEU_ENTRADA + (us.completion_tokens || 0) * NEU_SALIDA) / 1e6 : NEU_ESTIMADO;
  await env.DB.batch([
    env.DB.prepare("INSERT INTO ia_uso (dia, tipo, n, neuronas) VALUES (?, 'dictado', 1, ?) ON CONFLICT(dia, tipo) DO UPDATE SET n = n + 1, neuronas = neuronas + excluded.neuronas").bind(dia, neu),
    env.DB.prepare("INSERT INTO dictado_uso (dia, persona, n) VALUES (?, ?, 1) ON CONFLICT(dia, persona) DO UPDATE SET n = n + 1").bind(dia, persona)]);
  const o = leeSalida(salida);
  if(!o) return json({error: "No entendí el dictado. Prueba de nuevo o escríbelo por comida."}, 422);
  const d = limpiaDictado(o);
  return json({...d, lineas: lineasComida(d)});
}
