// QA fase 3 · 14.ª ronda (estabilización integral): pruebas NEGATIVAS y controles de la auditoría de la ronda 13 (R13-AUD-01 … R13-AUD-10) y hallazgos R14-NEW.
// Mismo arnés que ronda8.mjs (servidor local, worker de sincronización del repositorio sobre SQLite, reloj fijo lunes
// 2027-01-04 10:00 America/Santiago, datos SINTÉTICOS), con los grupos en qa/fase3/r14/*.mjs. Los esperados se calculan AQUÍ
// o salen de una regla del propietario; nunca del mismo código que se prueba.
// Estados: PASS / FAIL / AUSENTE / NO_APLICA / BLOCKED / NOT_RUN (por separado).
// Uso: node qa/fase3/ronda14.mjs [--solo=SEG-R14,...] [--app=carpeta] [--worker=archivo] [--salida=...]
import { createRequire } from "node:module";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import os from "node:os";

import { DatabaseSync } from "node:sqlite";
// --worker=archivo: usa OTRO worker (el de b8e3b22, para la evidencia «antes»); por defecto, el del repositorio
const ARG_W = (process.argv.find(x=>x.startsWith("--worker="))||"").slice(9);
const WORKER = ARG_W ? path.resolve(ARG_W) : fileURLToPath(new URL("../../worker/index.js", import.meta.url));
const { api: apiWorker } = await import(WORKER);
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
// --app=carpeta: sirve OTRA copia de app/ (b8e3b22 u otra, para la evidencia «antes»); por defecto, la del repositorio
const APP = (a=>a ? path.resolve(a) : path.join(RAIZ, "app"))((process.argv.find(x=>x.startsWith("--app="))||"").slice(6));
const arg = k => (process.argv.find(a=>a.startsWith(`--${k}=`))||"").slice(k.length+3);
const SALIDA = path.resolve(RAIZ, arg("salida") || "qa/fase3/resultado_ronda14.json");
const SOLO = arg("solo").split(",").filter(Boolean);
const HTML = "/Mi%20alimentacion%20v1.4.html";
const RELOJ = "2027-01-04T10:00:00-03:00";
const sha = f => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex").slice(0, 12);
const SNAP = ["datos/catalogo.json", "datos/precios_alimento.json", "datos/supermercados.json", "datos/odepa.json"].filter(f=>fs.existsSync(path.join(APP, f)));
const SNAPSHOT_ID = "snap-" + SNAP.map(f=>sha(path.join(APP, f))).join("-");
const HTML_SHA = sha(path.join(APP, "Mi alimentacion v1.4.html"));
const COMMIT = (()=>{ try{ return execSync("git rev-parse --short HEAD", {cwd: RAIZ}).toString().trim(); }catch(e){ return null; } })();
const HTML_IGUAL = (()=>{ try{ execSync(`git diff --quiet HEAD -- "app/Mi alimentacion v1.4.html"`, {cwd: RAIZ}); return true; }catch(e){ return false; } })();

const VERSIONES = {};   // commit → carpeta con su app/ (10.ª ronda)
function versionApp(commit){
  if(!VERSIONES[commit]){ const d = fs.mkdtempSync(path.join(os.tmpdir(), "ma-v-" + commit + "-"));
    execSync(`git archive ${commit} app | tar -x -C "${d}"`, {cwd: RAIZ}); VERSIONES[commit] = path.join(d, "app"); }
  return "/__v/" + commit; }
const SERVIDOS = new Set();   // archivos REALMENTE servidos (se informan con su SHA-256 completo)
function servidor(){
  const tipos = {".html":"text/html; charset=utf-8", ".json":"application/json", ".js":"text/javascript", ".jpg":"image/jpeg", ".png":"image/png", ".webp":"image/webp", ".svg":"image/svg+xml"};
  const s = http.createServer((req, res)=>{
    /* 10.ª ronda: /__v/<commit>/… sirve la app de ese commit (sacada con git archive) en el MISMO origen: mismo
       almacenamiento del navegador, para probar la actualización desde una versión anterior (R9-03) */
    const pn = decodeURIComponent(new URL(req.url, "http://x").pathname), mv = pn.match(/^\/__v\/([0-9a-f]{7,40})(\/.*)$/);
    const raiz = mv && VERSIONES[mv[1]] ? VERSIONES[mv[1]] : APP;
    const ruta = path.join(raiz, mv && VERSIONES[mv[1]] ? mv[2] : pn);
    if(!ruta.startsWith(raiz) || !fs.existsSync(ruta) || fs.statSync(ruta).isDirectory()){ res.writeHead(404); return res.end(); }
    SERVIDOS.add(path.relative(APP, ruta));
    res.writeHead(200, {"content-type": tipos[path.extname(ruta)] || "application/octet-stream"}); fs.createReadStream(ruta).pipe(res);
  });
  return new Promise(ok => s.listen(0, "127.0.0.1", ()=>ok(s)));
}
async function abre(nav, base, {vp, reloj, dsf, tz} = {}){
  const ctx = await nav.newContext({viewport: vp || {width:390, height:844}, deviceScaleFactor: dsf || 1, timezoneId: tz || "America/Santiago", locale:"es-CL", serviceWorkers:"block"});
  const pag = await ctx.newPage(); const errores = [], r = new Date(reloj || RELOJ);
  pag.on("pageerror", e=>errores.push(e.message));
  await pag.clock.install({time:r}); await pag.clock.pauseAt(r); await pag.clock.resume();
  await ctx.addInitScript(()=>{ if(!localStorage.getItem("ma_prefs")) localStorage.setItem("ma_prefs", JSON.stringify({bienvenida:{hecho:true}})); });
  await pag.goto(base + HTML);
  await pag.waitForFunction(()=>typeof S!=="undefined" && typeof planificaSemana==="function" && typeof render==="function");
  await pag.addScriptTag({content: AYUDA}); await pag.addScriptTag({content: AYUDA7});
  return {ctx, pag, errores};
}
async function recarga(pag){
  await pag.waitForTimeout(600);   // guardar() escribe a los 250 ms
  await pag.reload(); await pag.waitForFunction(()=>typeof S!=="undefined" && typeof planificaSemana==="function" && typeof render==="function");
  await pag.addScriptTag({content: AYUDA}); await pag.addScriptTag({content: AYUDA7});
}

// Funciones que corren DENTRO de la página
const AYUDA = String.raw`
window.__t = h => { const d = document.createElement("div"); d.innerHTML = h; return d.textContent.replace(/\s+/g," ").trim(); };
window.__alim = a => { S.alimentos = S.alimentos.filter(x=>x.id!==a.id).concat(a); return a; };
window.__precio = (alim, precio, cantKg) => { S.precios = S.precios.filter(p=>p.alim!==alim).concat({id:"qa-"+alim, alim, tienda:"Feria (prom. Temuco)", tipo:"pag", precio, cant:cantKg, unidad:"kg", fecha:hoyISO()}); };
window.__receta = (id, nombre, ings, franja) => { const r = {id, nombre, porciones:1, ing: ings, pasos:["Mezclar."], franja:[franja||"Almuerzo"]}; S.recetas = S.recetas.filter(x=>x.id!==id).concat(r); return r; };
window.__adulto = () => { Object.assign(S.perfil, {edad:30, sexo:"H", estatura:175, peso:72, actividad:1.375, objetivo:"mantener", fuerza:"no", kcalManual:null, protManual:null, etapa:""});
  S.prefs.hogar = {adultos:1, adolescentes:0, ninos:0}; S.prefs.personas = 1; S.prefs.alergias = []; S.prefs.disgustos = []; S.prefs.estilo = ""; S.prefs.evitar = [];
  S.prefs.miembros = []; S.prefs.equipos = ["Cocina a gas","Sartén","Olla","Refrigerador","Hervidor","Horno","Microondas"]; guardar("perfil"); };
// Semana sintética: 7 almuerzos de 140 g de un producto a $20.000 el kg (1 envase de 1 kg = $20.000 de compra pendiente)
window.__semana20 = () => {
  __adulto();
  /* 14.ª ronda (R13-AUD A.3): «qa-k» se llamaba «Producto QA con precio» y era «simple» solo por su referencia inventada fdc:qa-k; el prefijo ya no prueba la composición. Ahora su nombre dice qué es (un alimento básico). */
  __alim({id:"qa-k", ref:"fdc:qa-k", nombre:"Arroz blanco QA", cat:"Cereales", kcal:360, prot:12, carb:70, gras:2, fib:3}); __precio("qa-k", 20000, 1);
  __receta("qa-rk", "Plato QA", [{alim:"qa-k", g:140}]);
  S.despensa = []; S.compras = {marcados:[], quitados:[]}; S.prefs.franjas = ["Almuerzo"]; S.prefs.sinLimite = false; S.prefs.presOrigen = null;
  S.plan = {}; for(let d=0; d<7; d++) S.plan[d+"|Almuerzo"] = {rec:"qa-rk", porciones:1};
  S.prefs.gastos = []; S.prefs.gastosRepetidos = []; COMPRA_MEMO = null;
};
window.__fixture = adecuacion => { PROTOCOLO_NUTRICIONAL = adecuacion==null ? null : {id:"fixture-"+adecuacion, soloPrueba:true,
  evalua: adecuacion==="THROW" ? (()=>{ throw new Error("evaluador roto"); }) : (()=>({adecuacion})) }; };
// Estado efectivo como lo ve la persona en cada pantalla (atributos renderizados, no el motor)
window.__pantallas = () => {
  const out = {};
  for(const [v, tab] of [["inicio","hoy"],["semana","semana"],["compras","compras"],["presupuesto","presupuesto"]]){
    SUBVISTA = null; ir(tab); render();
    const e = document.querySelector("#vista [data-estado-plan]"), f = document.querySelector("#vista [data-fin-estado]");
    out[v] = {estado: e ? e.dataset.estadoPlan : null, version: e ? e.dataset.versionPlan : null, texto: e ? e.textContent.replace(/\s+/g," ").trim().slice(0, 400) : null,
      fin: f ? {estado: f.dataset.finEstado, exceso: f.dataset.finExceso!=null ? Number(f.dataset.finExceso) : null, pagado: f.dataset.finPagado!=null ? Number(f.dataset.finPagado) : null,
        pendiente: f.dataset.finPendiente!=null ? Number(f.dataset.finPendiente) : null} : null,
      saldo: (q => q ? (q.dataset.saldo==="" ? null : Number(q.dataset.saldo)) : undefined)(document.querySelector("#vista [data-saldo]"))};
  }
  const d = document.createElement("div"); d.innerHTML = textoResumenPlan(S.prefs.ultimoPlan);
  const er = d.querySelector("[data-estado-plan]"), ex = d.querySelector("[data-resumen-exceso]");
  out.resumen = {estado: er ? er.dataset.estadoPlan : null, exceso: ex ? Number(ex.dataset.resumenExceso) : null, apto: /Plan apto/.test(d.textContent)};
  return out;
};
// Cálculo INDEPENDIENTE de kcal y proteína por persona y día (sin totalesDia ni el planificador): gramos × nutriente / 100,
// escalado por porciones de la receta y del hogar.
window.__nutIndep = plan => { const ph = (()=>{ const h = S.prefs.hogar || {adultos:1, adolescentes:0, ninos:0}; return Math.max(1, Math.round((h.adultos + h.adolescentes + h.ninos*0.6)*2)/2); })();
  const dias = [];
  for(let d=0; d<7; d++){ let k = 0, p = 0, hay = 0;
    for(const f of S.prefs.franjas){ const s = plan[d+"|"+f]; if(!s || !s.rec) continue; const r = S.recetas.find(x=>x.id===s.rec); if(!r) continue; hay++;
      let rk = 0, rp = 0; for(const i of (r.ing||[])){ const a = S.alimentos.find(x=>x.id===i.alim); if(!a) continue; rk += (Number(i.g)||0)*(Number(a.kcal)||0)/100; rp += (Number(i.g)||0)*(Number(a.prot)||0)/100; }
      const fac = (Number(s.porciones)||1)/(r.porciones||1)/ph; k += rk*fac; p += rp*fac; }
    dias.push({k, p, vacio: !hay}); }
  return dias; };
// Meta estimada calculada aquí (Mifflin-St Jeor, mismas entradas del perfil) para la cobertura con tope 100 %
window.__metaIndep = () => { const p = S.perfil, tmb = 10*p.peso + 6.25*p.estatura - 5*p.edad + (p.sexo==="H" ? 5 : -161);
  let kcal = tmb*p.actividad; if(p.objetivo==="bajar") kcal *= 0.8; else if(p.objetivo==="subir") kcal *= 1.1; if(kcal < tmb) kcal = tmb;
  const est = p.estatura/100, imc = p.peso/(est*est), pesoRef = imc >= 30 ? Math.round(25*est*est + 0.25*(p.peso - 25*est*est)) : p.peso;
  const protKg = p.objetivo==="mantener" ? (p.fuerza==="si" ? 1.6 : 1.3) : (p.fuerza==="si" ? 1.8 : 1.6);
  return {kcal: p.kcalManual ? Number(p.kcalManual) : kcal, prot: p.protManual ? Number(p.protManual) : pesoRef*protKg}; };
window.__arma = () => new Promise(ok=>preparaPlanificador(()=>{ const r = conSobras(()=>planificaSemana("equilibrado")); S.plan = r.plan;
  S.prefs.ultimoPlan = anotaCaja(r.resumen); guardar("plan","prefs"); ok({n: Object.keys(r.plan).length, presion: !!r.resumen.presion}); }));
`;

// Servidor de sincronización REAL del repositorio (worker/index.js) sobre una base SQLite en memoria que imita a D1
// (la misma imitación de tests/worker_prueba.mjs). No es el D1 de Cloudflare: eso queda NOT_RUN.
let DB_UNICA = null;   // una base para toda la corrida (el worker crea sus tablas una vez por proceso); cada prueba usa su propio código
function d1Memoria(){ return DB_UNICA || (DB_UNICA = d1Nueva()); }
function d1Nueva(){
  const sql = new DatabaseSync(":memory:");
  const stmt = (q, args = []) => ({ bind: (...a) => stmt(q, a), all: async () => ({ results: sql.prepare(q).all(...args) }),
    first: async () => sql.prepare(q).get(...args) ?? null, run: async () => { sql.prepare(q).run(...args); return { success: true }; }, _run(){ sql.prepare(q).run(...args); } });
  return { prepare: q => stmt(q), batch: async l => { sql.exec("BEGIN"); try { l.forEach(x => x._run()); sql.exec("COMMIT"); } catch (e) { sql.exec("ROLLBACK"); throw e; } return []; } };
}
// red: "ok" = servidor de prueba; "caida" = sin conexión (la petición falla como en un corte real)
async function conServidorSync(ctx, DB, red = {estado:"ok"}){
  await ctx.route(/\/api\/(sync|estado)/, async route=>{ const rq = route.request();
    if(red.estado==="caida" || (red.estado==="sinEscritura" && rq.method()!=="GET")) return route.abort("internetdisconnected");
    /* 12.ª ronda (bloque H): una versión anterior servida en /__v/<commit>/ llama a /__v/<commit>/api/…; el servidor publicado
       la sirve en la raíz, así que aquí se quita ese prefijo antes de entregarla al worker (misma cuenta, mismo servidor) */
    const uq = new URL(rq.url()); uq.pathname = uq.pathname.replace(/^\/__v\/[0-9a-f]{7,40}(?=\/)/, "");
    try{ const r = await apiWorker(new Request(uq.toString(), {method: rq.method(), headers: rq.headers(), body: ["GET","HEAD"].includes(rq.method()) ? undefined : rq.postData()}), {DB});
      await route.fulfill({status: r.status, headers: {"content-type":"application/json"}, body: await r.text()}); }
    catch(e){ try{ await route.fulfill({status: 500, headers: {"content-type":"application/json"}, body: JSON.stringify({error: "servidor de prueba: "+String(e.message||e)})}); }catch(_){} } });
  return red;
}
// 8.ª ronda (más estricto): un resultado null solo cuenta como «no ejecutado» si se declara (BLOCKED / AUSENTE / NO_APLICA /
// NOT_RUN al comienzo del detalle). Una condición que DA null (p. ej. un dato que faltó en la pantalla) es FAIL.
const chk = (nombre, ok, detalle) => ({nombre, ok: ok===null && /^(BLOCKED|AUSENTE|NO_APLICA|NOT_RUN)/.test(String(detalle)) ? null : !!ok, detalle: detalle===undefined ? null : detalle});
// 8.ª ronda: además de PASS/FAIL/NOT_RUN/BLOCKED, AUSENTE (la versión probada no tiene la función que el caso necesita: no es
// un fallo de comportamiento) y NO_APLICA (el escenario no corresponde a esa arquitectura). Se informan por separado.
const claseDe = c => c.ok===true ? "PASS" : c.ok===false ? "FAIL" : /^BLOCKED/.test(String(c.detalle)) ? "BLOCKED" : /^AUSENTE/.test(String(c.detalle)) ? "AUSENTE" : /^NO_APLICA/.test(String(c.detalle)) ? "NO_APLICA" : "NOT_RUN";
const estado = cs => { const k = cs.map(claseDe); for(const e of ["FAIL","AUSENTE","BLOCKED","NOT_RUN","NO_APLICA"]) if(k.includes(e)) return e; return "PASS"; };
const TRES = ["inicio","semana","compras","presupuesto"];


const nuevoCod = () => [...crypto.randomBytes(20)].map(x=>"23456789ABCDEFGHJKLMNPQRSTUVWXYZ"[x%32]).join("").match(/.{5}/g).join("-");
const sync = p => p.evaluate(async ()=>{ try{ const r = await sincroniza(); return {ok:true, bajadas:r.bajadas, subidas:r.subidas}; }catch(e){ return {ok:false, error:String(e.message||e)}; } });
const espera = ms => new Promise(ok=>setTimeout(ok, ms));
// la persona cierra un aviso con su botón «Entendido» (si hay uno); devuelve su texto
const cierraAviso = async pag => { if(!(await pag.locator("#av-ok").count())) return null; const t = await pag.evaluate(()=>document.querySelector("#modal").textContent.replace(/\s+/g," ").trim().slice(0,200)); await clic(pag, "#av-ok"); await pag.waitForTimeout(40); return t; };
// clic REAL (Playwright: visible, estable, no tapado); si falla, el error dice qué había en ese lugar
const clic = async (pag, sel) => { try{ await pag.click(sel, {timeout:5000}); }catch(e){
  const d = await pag.evaluate(s=>{ const b = document.querySelector(s); if(!b) return {existe:false}; const r = b.getBoundingClientRect(), x = r.left + r.width/2, y = r.top + r.height/2, t = document.elementFromPoint(x, y);
    return {existe:true, rect:[Math.round(r.top), Math.round(r.left), Math.round(r.width), Math.round(r.height)], encima: t ? (t.id || t.className || t.tagName) : null, alto: innerHeight,
      encimaHtml: t ? t.outerHTML.slice(0,160) : null, modal: (document.querySelector("#modal")||{}).textContent ? document.querySelector("#modal").textContent.replace(/\s+/g," ").trim().slice(0,160) : null}; }, sel).catch(()=>null);
  throw new Error(`clic en ${sel} falló: ${JSON.stringify(d)} · ${String(e.message).split("\n")[0]}`); } };
// estado del modal de alternativas (menú de menor costo) como lo ve la persona
const menuBarato = pag => pag.evaluate(()=>new Promise(ok=>{ modalMenuBarato(); let t = 0; const iv = setInterval(()=>{ const e = document.querySelector("#modal [data-mb-estado]");
  if(e || ++t > 150){ clearInterval(iv); const p = e && e.querySelector("[data-estado-alt]"); const r = e ? {estado: e.dataset.mbEstado, compra: Number(e.dataset.mbCompra), exceso: p ? Number(p.dataset.altExceso) : null} : null; cierraModal(); ok(r); } }, 100); }));

const sinTildesN = t => String(t||"").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
// un paso que, si la función no existe en la versión probada (p. ej. 7688def), queda FAIL con el error y no detiene el grupo
const paso = async (cs, nombre, fn) => { try{ const r = await fn(); cs.push(chk(nombre, !!r.ok, r.det)); return r; }
  catch(e){ cs.push(chk(nombre, false, "error: " + String(e.message||e).split("\n")[0].slice(0, 600))); return null; } };
// pasoReq: antes de correr, mira si la versión probada TIENE las funciones que el caso necesita (lista explícita); si no,
// el caso queda AUSENTE (no FAIL). Si las tiene, cualquier error o resultado incorrecto es FAIL.
const tiene = (pag, nombres) => pag.evaluate(ns=>ns.filter(x=>{ try{ return (0, eval)("typeof " + x)==="undefined"; }catch(e){ return true; } }), nombres);
const pasoReq = async (cs, pag, req, nombre, fn) => { const faltan = await tiene(pag, req); if(faltan.length){ cs.push(chk(nombre, null, "AUSENTE: la versión probada no tiene " + faltan.join(", "))); return null; } return paso(cs, nombre, fn); };


// ───────────── utilidades de esta ronda ─────────────
const zonaCL = iso => new Intl.DateTimeFormat("en-CA", {timeZone:"America/Santiago", year:"numeric", month:"2-digit", day:"2-digit"}).format(new Date(iso));   // Node (ICU), no el código auditado
const sumaDiasN = (f, d) => { const [y,m,x] = f.split("-").map(Number); return new Date(Date.UTC(y, m-1, x + d)).toISOString().slice(0,10); };
const lunesN = f => { const [y,m,x] = f.split("-").map(Number), w = new Date(Date.UTC(y, m-1, x)).getUTCDay(); return sumaDiasN(f, -((w+6)%7)); };
// dos (o tres) equipos conectados al MISMO código, con el servidor del repositorio sobre SQLite en memoria
// auditoría 11 (R22-AUD-13): «devs» opcional = [id de equipo de A, id de B] FIJOS (sin él, como antes: los sortea la app). El desempate
// de la unión usa ese id; una prueba que depende del orden se corre con los dos órdenes en vez de con el que salga.
async function dosEquipos(nav, base, prepara, devs){
  const DB = d1Memoria(), codigo = nuevoCod();
  const A = await abre(nav, base), B = await abre(nav, base);
  A.red = await conServidorSync(A.ctx, DB); B.red = await conServidorSync(B.ctx, DB);
  const dA = devs && devs[0] || null, dB = devs && devs[1] || null;
  await A.pag.evaluate(([c, f, d])=>{ __adulto(); S.prefs.gastos = []; S.registro = []; S.despensa = []; S.plan = {}; S.compras = {marcados:[], quitados:[]};
    if(f) (0, eval)("(" + f + ")")(); guardar("perfil","prefs","registro","despensa","plan","compras","alimentos","recetas","precios"); SYNC = d ? {codigo:c, dev:d} : {codigo:c}; SYNC_GEN++; guardaSync(); }, [codigo, prepara ? String(prepara) : null, dA]);
  await espera(400); const s0 = await sync(A.pag);
  await B.pag.evaluate(([c, d])=>{ SYNC = d ? {codigo:c, inicial:true, dev:d} : {codigo:c, inicial:true}; SYNC_GEN++; guardaSync(); }, [codigo, dB]);
  const s1 = await sync(B.pag); await espera(300); await sync(A.pag); await sync(B.pag);
  return {A, B, DB, codigo, ok: s0.ok && s1.ok, s0, s1};
}
const ronda = async (orden, veces = 1) => { for(let i=0; i<veces; i++) for(const p of orden){ await espera(450); await sync(p); } };
const cierra = async (...eqs) => { for(const e of eqs) await e.ctx.close().catch(()=>{}); };


// ───────────── utilidades de la 7.ª ronda ─────────────
const AYUDA7 = String.raw`
window.__v1Sube = async (codigo, k, v, t) => { const {llave, token} = await llavesSync(codigo); const partes = [await cifraSync(v, llave)];
  const r = await fetch("api/sync/"+k, {method:"PUT", headers:{"authorization":"Bearer "+token, "content-type":"application/json"}, body: JSON.stringify({t, partes})}); return r.status; };
window.__alergias = () => [...new Set((S.prefs.alergias||[]).map(x=>String(x).toLowerCase()))].sort();
`;
const ayuda7 = p => p.addScriptTag({content: AYUDA7});
// un equipo NUEVO conectado a una cuenta que ya existe; prepara corre en la página ANTES de la primera sincronización
async function equipoNuevo(nav, base, DB, codigo, prepara, dev){   // dev opcional: id de equipo FIJO (auditoría 11, R22-AUD-13)
  const C = await abre(nav, base); C.red = await conServidorSync(C.ctx, DB); await ayuda7(C.pag);
  await C.pag.evaluate(([c, f, d])=>{ __adulto(); S.plan = {}; S.despensa = []; guardar("perfil","prefs","plan","despensa"); if(f) (0, eval)("(" + f + ")")(); SYNC = d ? {codigo:c, inicial:true, dev:d} : {codigo:c, inicial:true}; SYNC_GEN++; guardaSync(); }, [codigo, prepara ? String(prepara) : null, dev || null]);
  return C;
}

// dos equipos con relojes DISTINTOS (B con relB)
async function dosEquiposReloj(nav, base, prepara, relB){
  const DB = d1Memoria(), codigo = nuevoCod();
  const A = await abre(nav, base), B = await abre(nav, base, {reloj: relB});
  A.red = await conServidorSync(A.ctx, DB); B.red = await conServidorSync(B.ctx, DB);
  await A.pag.evaluate(([c, f])=>{ __adulto(); S.prefs.gastos = []; S.registro = []; S.despensa = []; S.plan = {}; S.compras = {marcados:[], quitados:[]};
    if(f) (0, eval)("(" + f + ")")(); guardar("perfil","prefs","registro","despensa","plan","compras","alimentos","recetas","precios"); SYNC = {codigo:c}; SYNC_GEN++; guardaSync(); }, [codigo, prepara ? String(prepara) : null]);
  await espera(400); const s0 = await sync(A.pag);
  await B.pag.evaluate(c=>{ SYNC = {codigo:c, inicial:true}; SYNC_GEN++; guardaSync(); }, codigo);
  const s1 = await sync(B.pag); await espera(300); await sync(A.pag); await sync(B.pag);
  return {A, B, DB, codigo, ok: s0.ok && s1.ok, s0, s1};
}


// ───────────── grupos (qa/fase3/r10/*.mjs: cada archivo exporta h => ({ "GRUPO-R8": async (nav, base) => {checks, actual} })) ─────────────
async function pestana(ctx, base, {reloj} = {}){
  const pag = await ctx.newPage(), errores = [], r = new Date(reloj || RELOJ); pag.on("pageerror", e=>errores.push(e.message));
  await pag.clock.install({time:r}); await pag.clock.resume();
  await pag.goto(base + HTML); await pag.waitForFunction(()=>typeof S!=="undefined" && typeof planificaSemana==="function" && typeof render==="function");
  await pag.addScriptTag({content: AYUDA}); await pag.addScriptTag({content: AYUDA7}); pag.__err = errores; return pag;
}
const H = {versionApp, pestana, fs, path, crypto, RAIZ, APP, HTML, RELOJ, AYUDA, AYUDA7, abre, recarga, chk, paso, pasoReq, tiene, sync, espera, clic, cierraAviso, menuBarato, sinTildesN,
  apiWorker, WORKER, execSync, zonaCL, sumaDiasN, lunesN, dosEquipos, dosEquiposReloj, equipoNuevo, ronda, cierra, ayuda7, d1Memoria, d1Nueva, conServidorSync, nuevoCod};
const PRUEBAS = {};
// --r9=<carpeta>: solo para pruebas de mutación, que corren una COPIA alterada de una prueba
const R8DIR = arg("r14") ? path.resolve(arg("r14")) : path.join(RAIZ, "qa/fase3/r14");
for(const f of fs.readdirSync(R8DIR).filter(x=>/^\d.*\.mjs$/.test(x)).sort()){
  const m = await import(path.join(R8DIR, f)); Object.assign(PRUEBAS, m.default(H)); }

const nav = await chromium.launch();
const srv = await servidor(); const base = `http://127.0.0.1:${srv.address().port}`;
const salida = [], inicio = new Date();
for(const [id, fn] of Object.entries(PRUEBAS)){
  if(SOLO.length && !SOLO.includes(id)) continue;
  const t0 = Date.now(); let r, reloj;
  const tope = new Promise((_, no)=>{ reloj = setTimeout(()=>no(new Error("tiempo agotado (600 s): la prueba no terminó")), 600000); });
  try{ r = await Promise.race([fn(nav, base), tope]); }catch(e){ r = {checks: [chk("ejecución", false, String(e).slice(0, 1500))], actual: null}; for(const c of nav.contexts()) await c.close().catch(()=>{}); }
  finally{ clearTimeout(reloj); }
  const st = estado(r.checks);
  salida.push({id, status: st, checks: r.checks.map(c=>({...c, clase: claseDe(c)})), actual: r.actual, ms: Date.now()-t0});
  console.log(id.padEnd(10), st.padEnd(9), `${r.checks.filter(c=>c.ok===true).length}/${r.checks.length}`, r.checks.filter(c=>c.ok!==true).map(c=>c.nombre.slice(0, 80)).join(" · ").slice(0, 400));
}
await nav.close(); srv.close();
const resumen = salida.reduce((a,x)=>(a[x.status]=(a[x.status]||0)+1, a), {});
const comp = salida.flatMap(x=>x.checks).reduce((a,c)=>{ const k = claseDe(c); a[k]=(a[k]||0)+1; a.total++; return a; }, {total:0});
const shaC = f => { try{ return crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex"); }catch(e){ return null; } };
const git = c => { try{ return execSync(c, {cwd: RAIZ}).toString().trim(); }catch(e){ return null; } };
const MODULOS = fs.existsSync(path.join(APP, "datos")) ? fs.readdirSync(path.join(APP, "datos")).filter(x=>x.endsWith(".js")).map(x=>({archivo:"datos/"+x, sha256: shaC(path.join(APP, "datos", x)), bytes: fs.statSync(path.join(APP, "datos", x)).size})) : [];
const pruebasArch = ["qa/fase3/ronda14.mjs", ...fs.readdirSync(path.join(RAIZ, "qa/fase3/r14")).filter(x=>x.endsWith(".mjs")).map(x=>"qa/fase3/r14/"+x)].map(f=>({archivo:f, sha256: shaC(path.join(RAIZ, f))}));
fs.writeFileSync(SALIDA, JSON.stringify({ronda: 14, auditoria: "auditoría independiente de la ronda 13 del PR #4 (1ca00aa + 5f4ea17), R13-AUD-01 … R13-AUD-10",
  app: path.relative(RAIZ, APP) || APP, app_es_repo: APP===path.join(RAIZ, "app"),
  html_sha256: shaC(path.join(APP, "Mi alimentacion v1.4.html")), html_bytes: fs.statSync(path.join(APP, "Mi alimentacion v1.4.html")).size,
  sw_sha256: shaC(path.join(APP, "sw.js")), modulos: MODULOS,
  servidos: [...SERVIDOS].sort().map(f=>({archivo:f, sha256: shaC(path.join(APP, f))})),
  commit_repo: git("git rev-parse HEAD"), html_igual_a_commit: HTML_IGUAL, worker: {archivo: path.relative(RAIZ, WORKER), sha256: shaC(WORKER), commit: ARG_W ? "copia externa (ver archivo)" : git("git log -1 --format=%H -- worker/index.js")},
  snapshot_id: SNAPSHOT_ID, fixtures: SNAP.map(f=>({archivo:f, sha256: shaC(path.join(APP, f))})), pruebas: pruebasArch,
  entorno: {node: process.version, so: process.platform + " " + (await import("node:os")).release(), navegador: "Chromium " + nav.version(), zona_prueba: "America/Santiago", reloj_prueba: RELOJ,
    inicio: inicio.toISOString(), fin: new Date().toISOString()},
  resumen, comprobaciones: comp, grupos: salida}, null, 1));
console.log(JSON.stringify(resumen), JSON.stringify(comp));
