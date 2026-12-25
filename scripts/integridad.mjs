#!/usr/bin/env node
// 8.ª ronda (R7-22): MANIFEST de integridad del conjunto HTML + datos/incrustados.js + service worker.
//
// Dos verificaciones DISTINTAS (a una huella declarada no se le atribuye una protección que no tiene):
//  1. Al CONSTRUIR (este script, --verificar): a partir del contenido REAL comprueba que
//       - la huella del JSON de window.__DATOS (sha256[:12]) = ?v= = data-huella = window.__DATOS_HUELLA;
//       - integrity="sha256-…" de la etiqueta = sha256 de los BYTES del módulo;
//       - app/integridad.json corresponde a los archivos actuales.
//     Sin --verificar, reescribe app/integridad.json (la etiqueta la sella scripts/datos_app.py --sella).
//  2. En el NAVEGADOR: integrity (Subresource Integrity) hace que el navegador NO ejecute un módulo cuyos bytes no calzan,
//     y el service worker solo guarda un módulo si el sha256 de los bytes recibidos es el que pide el HTML.
//  Es una comprobación de COHERENCIA (actualización a medias, caché vieja, archivo alterado o cortado). No es una firma:
//  quien puede cambiar el HTML puede cambiar también sus sumas.
//
// Uso: node scripts/integridad.mjs [--verificar] [--html=app/Mi alimentacion v1.4.html]
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import {fileURLToPath} from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ETQ = /<script id="datos-app" src="(datos\/incrustados\.js)\?v=([0-9a-f]+)" data-huella="([0-9a-f]+)"(?: integrity="(sha256-[A-Za-z0-9+/=]+)")?><\/script>/;
const MARCA = "window.__DATOS=";

// fin del objeto JSON que empieza en i (sin evaluar el archivo: se cuentan llaves fuera de cadenas)
function finJson(s, i){
  let n = 0, cad = false, esc = false;
  for(let k = i; k < s.length; k++){ const c = s[k];
    if(cad){ if(esc) esc = false; else if(c === "\\") esc = true; else if(c === '"') cad = false; continue; }
    if(c === '"') cad = true; else if(c === "{") n++; else if(c === "}"){ n--; if(n === 0) return k + 1; } }
  return -1;
}
export const sri = b => "sha256-" + crypto.createHash("sha256").update(b).digest("base64");
const sha = b => crypto.createHash("sha256").update(b).digest("hex");

export function calcula(htmlRuta){
  const dir = path.dirname(htmlRuta), html = fs.readFileSync(htmlRuta, "utf8"), m = html.match(ETQ), err = [];
  if(!m) return {errores: ["no encontré la etiqueta del módulo de datos en el HTML"]};
  const modRuta = path.join(dir, m[1]);
  if(!fs.existsSync(modRuta)) return {errores: ["falta el archivo " + m[1]]};
  const bytes = fs.readFileSync(modRuta), s = bytes.toString("utf8"), i = s.indexOf(MARCA);
  let huellaJson = null;
  if(i < 0) err.push("el módulo no contiene window.__DATOS=");
  else { const f = finJson(s, i + MARCA.length); if(f < 0) err.push("el JSON del módulo está incompleto"); else huellaJson = sha(Buffer.from(s.slice(i + MARCA.length, f), "utf8")).slice(0, 12); }
  const declarada = (s.match(/^window\.__DATOS_HUELLA="([0-9a-f]*)";$/m) || [])[1] || null;
  const swRuta = path.join(dir, "sw.js"), sw = fs.existsSync(swRuta) ? fs.readFileSync(swRuta, "utf8") : null;
  const modulo = {archivo: m[1], bytes: bytes.length, huella_url: m[2], huella_etiqueta: m[3], huella_declarada: declarada, huella_json: huellaJson,
    integrity_html: m[4] || null, integrity_real: sri(bytes)};
  if(!(huellaJson && m[2] === m[3] && m[3] === declarada && declarada === huellaJson)) err.push(`huellas distintas: url ${m[2]}, etiqueta ${m[3]}, declarada ${declarada}, JSON ${huellaJson}`);
  if(!m[4]) err.push("la etiqueta no tiene integrity (sellar con scripts/datos_app.py --sella)");
  else if(m[4] !== modulo.integrity_real) err.push("integrity de la etiqueta ≠ sha256 de los bytes del módulo");
  if(!sw) err.push("falta sw.js");
  const manifest = {generado_por: "scripts/integridad.mjs", nota: "comprobación de coherencia, no una firma",
    version_app: (html.match(/const VERSION_APP = "([^"]+)"/) || [])[1] || null,
    modulos: [{archivo: m[1], huella: m[3], integrity: modulo.integrity_real, bytes: bytes.length}],
    service_worker: {archivo: "sw.js", version: sw ? (sw.match(/const VERSION = "([^"]+)"/) || [])[1] || null : null, sha256: sw ? sha(sw) : null}};
  return {errores: err, modulo, manifest};
}

function main(){
  const args = Object.fromEntries(process.argv.slice(2).map(a => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
  const HTML = path.resolve(RAIZ, args.html || "app/Mi alimentacion v1.4.html"), MAN = path.join(path.dirname(HTML), "integridad.json");
  const c = calcula(HTML), err = [...c.errores];
  if(args.verificar){
    if(c.manifest){ const viejo = fs.existsSync(MAN) ? fs.readFileSync(MAN, "utf8") : null;
      if(viejo == null) err.push("falta integridad.json"); else if(viejo !== JSON.stringify(c.manifest, null, 1) + "\n") err.push("integridad.json no corresponde a los archivos actuales"); }
    console.log(JSON.stringify({ok: !err.length, errores: err, modulo: c.modulo || null}, null, 1)); process.exit(err.length ? 1 : 0);
  }
  if(err.length){ console.error(err.join("\n")); process.exit(1); }
  fs.writeFileSync(MAN, JSON.stringify(c.manifest, null, 1) + "\n"); console.log(JSON.stringify({ok: true, escrito: path.relative(RAIZ, MAN)}));
}
if(process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
