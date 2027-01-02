#!/usr/bin/env node
// 8.ª ronda (Bloque H, punto 8): pruebas de MUTACIÓN dirigidas. Cada mutación se aplica SOLO a una copia temporal de la
// app (o de una prueba) y se corren los grupos de ronda8 que deben detectarla. «Detectada» = al menos una comprobación
// FAIL en esos grupos. Ninguna mutación toca el código del repositorio.
// Uso: node qa/fase3/mutaciones_r8.mjs [--solo=M1,M2] [--salida=qa/fase3/resultado_mutaciones_r8.json]
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import {execFileSync} from "node:child_process";
import {fileURLToPath} from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const arg = n => (process.argv.find(a=>a.startsWith(`--${n}=`)) || "").split("=").slice(1).join("=") || null;
const SOLO = (arg("solo") || "").split(",").filter(Boolean), SALIDA = path.resolve(RAIZ, arg("salida") || "qa/fase3/resultado_mutaciones_r8.json");
const HTMLF = "Mi alimentacion v1.4.html";
const M = [
  {id:"M1", n:"desactivar el filtro de alergias", g:["ALI-R8","SIM-R8"], a:'if(contienePalabra(txt, pal.map(sinTildes)) || contienePalabra(txtIng, platos)) motivos.push("contiene "+al+de(q));', b:"/* MUTACIÓN */"},
  {id:"M2", n:"convertir NULL en 0 (precio desconocido = $0)", g:["PRE-R8","FIN-R8"], a:"function precioRegistro(p){ return contratoPrecio(p).valor; }", b:"function precioRegistro(p){ return contratoPrecio(p).valor ?? 0; }"},
  {id:"M3", n:"omitir la reserva", g:["FIN-R8","COH-R8"], a:"  const v = pr.reserva; if(v==null) return 0;", b:"  const v = pr.reserva; return 0;"},
  {id:"M4", n:"duplicar un pago", g:["BOL-R8","FIN-R8","COH-R8"], a:"const {refAntigua, ...limpio} = g; gs.push({id:uid(), ...limpio}); return true;", b:"const {refAntigua, ...limpio} = g; gs.push({id:uid(), ...limpio}); gs.push({id:uid(), ...limpio}); return true;"},
  {id:"M5", n:"ignorar una lápida (borrado remoto)", g:["BOR-R8"], a:"    if(rb[c]) cands.push({s:rb[c], vivo:false});", b:"    /* MUTACIÓN */"},
  {id:"M6", n:"omitir la protección por edad", g:["PER-R8","SIM-R8"], a:"const menor = edadOk && edad < 18, seguro = !edadOk || menor || pp.protegido;", b:"const menor = edadOk && edad < 18, seguro = pp.protegido && false;"},
  {id:"M7", n:"sustituir la fecha efectiva por FECHA", g:["INV-R8"], a:"(ING_DIAS[a.id] = ING_DIAS[a.id] || []).push({fecha: F3.sumaDias(lun, i),", b:"(ING_DIAS[a.id] = ING_DIAS[a.id] || []).push({fecha: FECHA,"},
  {id:"M8", n:"permitir que un módulo incorrecto cargue (sin integrity ni comprobación de huella)", g:["INT-R8"], rx:[/ integrity="sha256-[A-Za-z0-9+/=]+"/, ""], a:"  if(window.__DATOS && window.__DATOS_HUELLA === e.dataset.huella) return;", b:"  if(window.__DATOS) return;"},
  {id:"M9", n:"cambiar un resultado esperado por un valor incorrecto (en la PRUEBA: exceso esperado + 1)", g:["COH-R8"], prueba:["10_integracion.mjs", "E.exceso = E.total - E.presupuesto;", "E.exceso = E.total - E.presupuesto + 1;"]},
  {id:"M10", n:"eliminar la comprobación de conflictos de boletas", g:["BOL-R8"], a:'  else if(ec.estado==="conflicto"){ v.anulado = {t: null, conflicto: true}; v.conflictoEstado = {opciones: ec.opciones}; }', b:'  else if(ec.estado==="conflicto"){ delete v.anulado; delete v.conflictoEstado; }'},
];
const out = [], t0 = Date.now();
for(const m of M){
  if(SOLO.length && !SOLO.includes(m.id)) continue;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "mut-r8-")), app = path.join(tmp, "app"), r8 = path.join(tmp, "r8");
  // copia de la app; los datos grandes (solo lectura) van como enlaces para no gastar 180 MB por mutación
  fs.cpSync(path.join(RAIZ, "app"), app, {recursive:true, filter: s => !s.includes(path.join("app", "datos"))});
  fs.mkdirSync(path.join(app, "datos"));
  for(const f of fs.readdirSync(path.join(RAIZ, "app/datos"))){ const o = path.join(RAIZ, "app/datos", f);
    if(f === "incrustados.js") fs.copyFileSync(o, path.join(app, "datos", f)); else fs.symlinkSync(o, path.join(app, "datos", f)); }
  let aplicada = true, extra = [];
  if(m.a){ const f = path.join(app, HTMLF); let t = fs.readFileSync(f, "utf8"); const n = t.split(m.a).length - 1; if(n!==1) aplicada = false; t = t.replace(m.a, m.b);
    if(m.rx){ if(!m.rx[0].test(t)) aplicada = false; t = t.replace(m.rx[0], m.rx[1]); } fs.writeFileSync(f, t); }
  if(m.prueba){ fs.cpSync(path.join(RAIZ, "qa/fase3/r8"), r8, {recursive:true}); const f = path.join(r8, m.prueba[0]); const t = fs.readFileSync(f, "utf8");
    if(t.split(m.prueba[1]).length - 1 !== 1) aplicada = false; fs.writeFileSync(f, t.replace(m.prueba[1], m.prueba[2])); extra = ["--r8=" + r8]; }
  let res = null, err = null; const sal = path.join(tmp, "r.json");
  if(aplicada){ try{ execFileSync(process.execPath, [path.join(RAIZ, "qa/fase3/ronda8.mjs"), "--solo=" + m.g.join(","), "--app=" + app, "--salida=" + sal, ...extra], {stdio:"pipe", timeout: 1800000}); }catch(e){ err = String(e.message).slice(0, 200); }
    try{ res = JSON.parse(fs.readFileSync(sal, "utf8")); }catch(e){} }
  const fallos = res ? res.grupos.flatMap(g=>g.checks.filter(c=>c.ok===false).map(c=>g.id + " · " + c.nombre.slice(0, 110))) : [];
  const r = {id: m.id, mutacion: m.n, grupos: m.g, aplicada, detectada: aplicada && fallos.length > 0, fallos: fallos.length, ejemplos: fallos.slice(0, 3), error: res ? null : err};
  out.push(r); console.log(`${m.id.padEnd(4)} ${r.detectada ? "DETECTADA" : aplicada ? "NO DETECTADA" : "NO SE PUDO APLICAR"}  ${m.n}  (${fallos.length} FAIL)`);
  fs.rmSync(tmp, {recursive:true, force:true});
}
const resumen = {total: out.length, detectadas: out.filter(x=>x.detectada).length, no_detectadas: out.filter(x=>x.aplicada && !x.detectada).map(x=>x.id), no_aplicadas: out.filter(x=>!x.aplicada).map(x=>x.id)};
fs.writeFileSync(SALIDA, JSON.stringify({ronda: "8 · mutaciones", commit: execFileSync("git", ["-C", RAIZ, "rev-parse", "--short", "HEAD"]).toString().trim(), fecha: new Date().toISOString(), minutos: Math.round((Date.now()-t0)/600)/100, resumen, mutaciones: out}, null, 1));
console.log(JSON.stringify(resumen));
