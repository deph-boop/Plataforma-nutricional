/* Prueba de fotos realistas de recetas con Workers AI (modelo FLUX.1 [schnell], licencia Apache 2.0).
 * Solo para el administrador (o cualquiera mientras el sitio no tenga cuentas). Cada imagen se guarda en D1
 * para no volver a generarla; "otra versión" (nueva=1) está limitada a 20 imágenes nuevas por día.
 *   GET /api/foto-prueba?n=0..2[&nueva=1]  → image/jpeg
 *   GET /api/foto-prueba/lista             → [{n, nombre, plato}]
 */
import { json, sesionDe, hayCuentas } from "./acceso.js";

const MODELO = "@cf/black-forest-labs/flux-1-schnell";
const MAX_DIA = 20;
const ESTILO = "Realistic appetizing food photograph, three-quarter top-down view, single portion centered, " +
  "rustic warm brown wooden table, soft natural daylight, homemade Chilean food, shallow depth of field, " +
  "no text, no logos, no hands, no people.";
export const FOTOS_PRUEBA = [
  {id: "casa:ajiaco-chileno", nombre: "Ajiaco de vacuno", plato: "pocillo beige (sopa)",
   prompt: "A beige ceramic soup bowl filled with Chilean ajiaco: golden beef broth with thin strips of boiled beef, " +
     "sliced potato rounds, sautéed onion and red bell pepper, ribbons of cooked beaten egg, sprinkled with chopped fresh parsley, light steam. "},
  {id: "casa:fit2-albondigas-de-pavo-en-salsa-de-tomate-con-papas-cocidas-y-brocoli",
   nombre: "Albóndigas de pavo en salsa de tomate con papas cocidas y brócoli", plato: "plato beige (fondo)",
   prompt: "A beige ceramic dinner plate with four turkey meatballs covered in tomato sauce, boiled potato chunks " +
     "and bright green steamed broccoli florets arranged side by side. "},
  {id: "casa:garbanzos-con-fideos-y-acelga", nombre: "Garbanzos con fideos y acelga", plato: "plato hondo beige (guiso)",
   prompt: "A deep beige ceramic plate of Chilean chickpea stew with short spaghetti noodles and chopped Swiss chard " +
     "in a light orange paprika broth. "},
];
const ESQUEMA = [
  `CREATE TABLE IF NOT EXISTS foto_receta (id TEXT PRIMARY KEY, prompt TEXT NOT NULL, img TEXT NOT NULL, creado TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS foto_uso (dia TEXT PRIMARY KEY, n INTEGER NOT NULL)`];

export async function fotoPrueba(request, env, ruta, url){
  if(request.method !== "GET") return json({error: "Método no permitido."}, 405);
  if(await hayCuentas(env)){
    const s = await sesionDe(request, env);
    if(!s || s.rol !== "admin") return json({error: "Solo el administrador puede ver la prueba de fotos."}, 403);
  }
  if(ruta === "/api/foto-prueba/lista") return json(FOTOS_PRUEBA.map((f, n) => ({n, nombre: f.nombre, plato: f.plato})));
  const f = FOTOS_PRUEBA[parseInt(url.searchParams.get("n"), 10)];
  if(!f) return json({error: "No existe."}, 404);
  if(!env.AI) return json({error: "Falta conectar Workers AI (binding AI en wrangler.jsonc)."}, 503);
  await env.DB.batch(ESQUEMA.map(q => env.DB.prepare(q)));
  const prompt = f.prompt + ESTILO, nueva = url.searchParams.get("nueva") === "1";
  let fila = nueva ? null : await env.DB.prepare("SELECT img FROM foto_receta WHERE id = ? AND prompt = ?").bind(f.id, prompt).first();
  if(!fila){
    const dia = new Date().toISOString().slice(0, 10);
    const uso = await env.DB.prepare("SELECT n FROM foto_uso WHERE dia = ?").bind(dia).first();
    if(uso && uso.n >= MAX_DIA) return json({error: `Ya se generaron ${MAX_DIA} imágenes hoy; vuelve mañana.`}, 429);
    let r;
    try { r = await env.AI.run(MODELO, {prompt, steps: 6}); }
    catch(e){ return json({error: "Workers AI no pudo generar la imagen: " + String(e && e.message || e).slice(0, 200)}, 502); }
    if(!r || !r.image) return json({error: "Workers AI no devolvió imagen."}, 502);
    fila = {img: r.image};
    await env.DB.batch([
      env.DB.prepare("INSERT INTO foto_receta (id, prompt, img, creado) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET prompt = excluded.prompt, img = excluded.img, creado = excluded.creado")
        .bind(f.id, prompt, r.image, new Date().toISOString()),
      env.DB.prepare("INSERT INTO foto_uso (dia, n) VALUES (?, 1) ON CONFLICT(dia) DO UPDATE SET n = n + 1").bind(dia)]);
  }
  const bin = Uint8Array.from(atob(fila.img), c => c.charCodeAt(0));
  return new Response(bin, {headers: {"content-type": "image/jpeg", "cache-control": "private, no-cache"}});
}
