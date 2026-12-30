// QA fase 3 · 6.ª ronda: pruebas NEGATIVAS reproducibles de la quinta auditoría independiente del PR #4 (R5-01 a R5-19).
// Grupos SYNC-R6 (copias independientes, versiones, reintentos, primera conexión, recarga y validación inmediata), SEG-R6
// (combinar perfiles sin quitar protecciones), F3-R6 (compra desconocida, desconocido ≠ 0, validador de precios), ALE-R6
// (una sola regla de alérgenos), PAG-R6 (conciliación individual), BOL-R6 (eventos y versiones de boletas), INV-R6 (compras
// consumidas y consumos como eventos), MEN-R6 (stock por fecha y lista = cotización), POR-R6 (reparto), GRA-R6 (envase
// grande), FEC-R6 (fechas civiles y cambios de hora), A11Y-R6 (zoom, teclado, foco, árbol de accesibilidad, dispositivos) e
// IND-R6 (esperados calculados en Node). Chromium + Playwright, servidor local, reloj fijo (lunes 2027-01-04 10:00,
// America/Santiago salvo FEC-R6), datos SINTÉTICOS. Estados: PASS / FAIL / BLOCKED / NOT_RUN.
// Uso: node qa/fase3/ronda6.mjs [--solo=SYNC-R6,...] [--app=carpeta] [--salida=qa/fase3/resultado_ronda6.json]
import { createRequire } from "node:module";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { DatabaseSync } from "node:sqlite";
import { api as apiWorker } from "../../worker/index.js";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
// --app=carpeta: sirve OTRA copia de app/ (ced9c81, para la evidencia «antes»); por defecto, la del repositorio
const APP = (a=>a ? path.resolve(a) : path.join(RAIZ, "app"))((process.argv.find(x=>x.startsWith("--app="))||"").slice(6));
const arg = k => (process.argv.find(a=>a.startsWith(`--${k}=`))||"").slice(k.length+3);
const SALIDA = path.resolve(RAIZ, arg("salida") || "qa/fase3/resultado_ronda6.json");
const SOLO = arg("solo").split(",").filter(Boolean);
const HTML = "/Mi%20alimentacion%20v1.4.html";
const RELOJ = "2027-01-04T10:00:00-03:00";
const sha = f => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex").slice(0, 12);
const SNAP = ["datos/catalogo.json", "datos/precios_alimento.json", "datos/supermercados.json", "datos/odepa.json"].filter(f=>fs.existsSync(path.join(APP, f)));
const SNAPSHOT_ID = "snap-" + SNAP.map(f=>sha(path.join(APP, f))).join("-");
const HTML_SHA = sha(path.join(APP, "Mi alimentacion v1.4.html"));
const COMMIT = (()=>{ try{ return execSync("git rev-parse --short HEAD", {cwd: RAIZ}).toString().trim(); }catch(e){ return null; } })();
const HTML_IGUAL = (()=>{ try{ execSync(`git diff --quiet HEAD -- "app/Mi alimentacion v1.4.html"`, {cwd: RAIZ}); return true; }catch(e){ return false; } })();

function servidor(){
  const tipos = {".html":"text/html; charset=utf-8", ".json":"application/json", ".js":"text/javascript", ".jpg":"image/jpeg", ".png":"image/png", ".webp":"image/webp", ".svg":"image/svg+xml"};
  const s = http.createServer((req, res)=>{
    const ruta = path.join(APP, decodeURIComponent(new URL(req.url, "http://x").pathname));
    if(!ruta.startsWith(APP) || !fs.existsSync(ruta) || fs.statSync(ruta).isDirectory()){ res.writeHead(404); return res.end(); }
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
  await pag.addScriptTag({content: AYUDA});
  return {ctx, pag, errores};
}
async function recarga(pag){
  await pag.waitForTimeout(600);   // guardar() escribe a los 250 ms
  await pag.reload(); await pag.waitForFunction(()=>typeof S!=="undefined" && typeof planificaSemana==="function" && typeof render==="function");
  await pag.addScriptTag({content: AYUDA});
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
    try{ const r = await apiWorker(new Request(rq.url(), {method: rq.method(), headers: rq.headers(), body: ["GET","HEAD"].includes(rq.method()) ? undefined : rq.postData()}), {DB});
      await route.fulfill({status: r.status, headers: {"content-type":"application/json"}, body: await r.text()}); }
    catch(e){ try{ await route.fulfill({status: 500, headers: {"content-type":"application/json"}, body: JSON.stringify({error: "servidor de prueba: "+String(e.message||e)})}); }catch(_){} } });
  return red;
}
const chk = (nombre, ok, detalle) => ({nombre, ok: ok===null ? null : !!ok, detalle: detalle===undefined ? null : detalle});
const estado = cs => cs.some(c=>c.ok===false) ? "FAIL" : cs.some(c=>c.ok===null && /^BLOCKED/.test(String(c.detalle))) ? "BLOCKED" : cs.some(c=>c.ok===null) ? "NOT_RUN" : "PASS";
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


// ───────────── utilidades de esta ronda ─────────────
const zonaCL = iso => new Intl.DateTimeFormat("en-CA", {timeZone:"America/Santiago", year:"numeric", month:"2-digit", day:"2-digit"}).format(new Date(iso));   // Node (ICU), no el código auditado
const sumaDiasN = (f, d) => { const [y,m,x] = f.split("-").map(Number); return new Date(Date.UTC(y, m-1, x + d)).toISOString().slice(0,10); };
const lunesN = f => { const [y,m,x] = f.split("-").map(Number), w = new Date(Date.UTC(y, m-1, x)).getUTCDay(); return sumaDiasN(f, -((w+6)%7)); };
// dos (o tres) equipos conectados al MISMO código, con el servidor del repositorio sobre SQLite en memoria
async function dosEquipos(nav, base, prepara){
  const DB = d1Memoria(), codigo = nuevoCod();
  const A = await abre(nav, base), B = await abre(nav, base);
  A.red = await conServidorSync(A.ctx, DB); B.red = await conServidorSync(B.ctx, DB);
  await A.pag.evaluate(([c, f])=>{ __adulto(); S.prefs.gastos = []; S.registro = []; S.despensa = []; S.plan = {}; S.compras = {marcados:[], quitados:[]};
    if(f) (0, eval)("(" + f + ")")(); guardar("perfil","prefs","registro","despensa","plan","compras","alimentos","recetas","precios"); SYNC = {codigo:c}; SYNC_GEN++; guardaSync(); }, [codigo, prepara ? String(prepara) : null]);
  await espera(400); const s0 = await sync(A.pag);
  await B.pag.evaluate(c=>{ SYNC = {codigo:c, inicial:true}; SYNC_GEN++; guardaSync(); }, codigo);
  const s1 = await sync(B.pag); await espera(300); await sync(A.pag); await sync(B.pag);
  return {A, B, DB, codigo, ok: s0.ok && s1.ok, s0, s1};
}
const ronda = async (orden, veces = 1) => { for(let i=0; i<veces; i++) for(const p of orden){ await espera(450); await sync(p); } };
const cierra = async (...eqs) => { for(const e of eqs) await e.ctx.close().catch(()=>{}); };

const PRUEBAS = {
  // ───────────── R5-01 · R5-03 · SYNC-R6: copias independientes, versiones de modificación, reintentos y validación inmediata ─────────────
  async "SYNC-R6"(nav, base){
    const cs = [], act = {};
    const E = await dosEquipos(nav, base, ()=>{ S.despensa = [{id:"L1", alim:"qa-a", nombre:"Lote QA 1", cantidad:500, unidad:"g", verificado:true, compra:"2027-01-01"}]; });
    const {A, B} = E, cant = (p, id) => p.evaluate(id=>{ const x = (S.despensa||[]).find(z=>z.id===id); return x ? x.cantidad : null; }, id);
    cs.push(chk("preparación: dos equipos con el servidor de sincronización del repositorio; B recibió el lote L1 (500 g)", E.ok && await cant(B.pag, "L1")===500, {s0:E.s0, s1:E.s1}));
    // (1) GET: A cambia DENTRO de un registro existente (L1.cantidad, mismo objeto) mientras baja «despensa»
    await B.pag.evaluate(()=>{ S.despensa.push({id:"L2", alim:"qa-b", nombre:"Lote QA 2", cantidad:50, unidad:"g", verificado:true, compra:"2027-01-01"}); guardar("despensa"); });
    await ronda([B.pag]);
    await A.pag.evaluate(()=>{ const of = window.fetch; window.__g1 = true;
      window.fetch = async (u, o) => { if(window.__g1 && /sync2\/despensa$/.test(String(u)) && !(o && o.method)){ window.__g1 = false; S.despensa.find(x=>x.id==="L1").cantidad = 321; guardar("despensa"); } return of(u, o); }; });
    const sg = await sync(A.pag); await ronda([A.pag, B.pag], 2);
    act.get = {sync: sg, gancho: await A.pag.evaluate(()=>!window.__g1), A: await cant(A.pag, "L1"), B: await cant(B.pag, "L1"), AL2: await cant(A.pag, "L2")};
    cs.push(chk("R5-01 · cambio DENTRO de un registro existente durante la bajada (GET): A conserva 321 g, recibe L2 de B y B termina con 321 g",
      sg.ok && act.get.gancho && act.get.A===321 && act.get.B===321 && act.get.AL2===50, act.get));
    // (2) PUT: A cambia L1 en el mismo objeto JUSTO después de enviar la subida
    await A.pag.evaluate(()=>{ const of = window.fetch; window.__p1 = true;
      window.fetch = async (u, o) => { const r = await of(u, o); if(window.__p1 && /sync2\/despensa$/.test(String(u)) && o && o.method==="PUT"){ window.__p1 = false; S.despensa.find(x=>x.id==="L1").cantidad = 222; guardar("despensa"); } return r; };
      S.despensa.find(x=>x.id==="L2").cantidad = 60; guardar("despensa"); });
    const sp = await sync(A.pag); act.put0 = await A.pag.evaluate(()=>({sucio: Object.keys(SYNC.sucio||{}), gancho: !window.__p1}));
    await ronda([B.pag, A.pag, B.pag]);
    act.put = {sync: sp, ...act.put0, A: await cant(A.pag, "L1"), B: await cant(B.pag, "L1"), BL2: await cant(B.pag, "L2")};
    cs.push(chk("R5-01 · cambio DENTRO de un registro existente durante la subida (PUT): no se da por subido; se vuelve a subir y B termina con 222 g (y L2 = 60)",
      sp.ok && act.put.gancho && act.put.A===222 && act.put.B===222 && act.put.BL2===60, act.put));
    // (3) recuperación tras recargar: cambio durante la subida y la red se corta enseguida (antes del reintento)
    await A.pag.evaluate(()=>{ const of = window.fetch; window.__p2 = true; window.__corta = false;
      window.fetch = async (u, o) => { if(window.__corta && /\/api\//.test(String(u))) throw new TypeError("Failed to fetch");
        const r = await of(u, o); if(window.__p2 && /sync2\/despensa$/.test(String(u)) && o && o.method==="PUT"){ window.__p2 = false; S.despensa.find(x=>x.id==="L1").cantidad = 111; guardar("despensa"); window.__corta = true; } return r; };
      S.despensa.find(x=>x.id==="L2").cantidad = 70; guardar("despensa"); });
    const sr = await sync(A.pag); await espera(300); await recarga(A.pag);
    act.recarga0 = await A.pag.evaluate(()=>({sucio: Object.keys(SYNC.sucio||{}), L1: (S.despensa.find(x=>x.id==="L1")||{}).cantidad}));
    await ronda([A.pag, B.pag], 2);
    act.recarga = {sync: sr, ...act.recarga0, B: await cant(B.pag, "L1"), BL2: await cant(B.pag, "L2")};
    cs.push(chk("R5-01 · recuperación: el cambio hecho durante la subida, con la red cortada y la página recargada, queda pendiente y llega a B (111 g)",
      act.recarga.L1===111 && act.recarga.B===111 && act.recarga.BL2===70, act.recarga));
    // (4) primera conexión: un tercer equipo C agrega un lote MIENTRAS baja la cuenta
    const C = await abre(nav, base); await conServidorSync(C.ctx, E.DB);
    await C.pag.evaluate(c=>{ __adulto(); S.despensa = []; guardar("despensa"); SYNC = {codigo:c, inicial:true}; SYNC_GEN++; guardaSync(); const of = window.fetch; window.__c1 = true;
      window.fetch = async (u, o) => { if(window.__c1 && /sync2\/despensa$/.test(String(u)) && !(o && o.method)){ window.__c1 = false;
        S.despensa.push({id:"LC", alim:"qa-c", nombre:"Lote QA durante la conexión", cantidad:80, unidad:"g", verificado:true, compra:"2027-01-01"}); guardar("despensa"); } return of(u, o); }; }, E.codigo);
    const sc = await sync(C.pag); await ronda([C.pag, A.pag]);
    act.inicial = {sync: sc, gancho: await C.pag.evaluate(()=>!window.__c1), C: await C.pag.evaluate(()=>(S.despensa||[]).map(x=>x.id).sort()), A: await A.pag.evaluate(()=>(S.despensa||[]).map(x=>x.id).sort())};
    cs.push(chk("R5-01 · primera conexión: lo agregado MIENTRAS se baja la cuenta no se pisa (C conserva LC y recibe L1/L2) y llega a A",
      sc.ok && act.inicial.gancho && act.inicial.C.includes("LC") && act.inicial.C.includes("L1") && act.inicial.A.includes("LC"), act.inicial));
    await cierra(C);
    // (5) R5-03: B tiene en su plan una receta con maní; A agrega la alergia; la bajada de una sección POSTERIOR falla
    await B.pag.evaluate(()=>{ __alim({id:"qa-mani", nombre:"Maní QA tostado", cat:"Frutos secos", kcal:580, prot:25, carb:16, gras:49, fib:8});
      __receta("qa-r-mani", "Ensalada QA con maní", [{alim:"qa-mani", g:30}]); S.prefs.franjas = ["Almuerzo"]; S.plan["2|Almuerzo"] = {rec:"qa-r-mani", porciones:1}; guardar("alimentos","recetas","plan","prefs"); });
    await ronda([B.pag, A.pag]);
    await A.pag.evaluate(()=>{ S.prefs.alergias = ["maní"]; S.registro.push({id:"reg-qa", fecha:hoyISO(), texto:"registro QA"}); guardar("prefs","registro"); }); await ronda([A.pag]);
    await B.ctx.route(/sync2\/(registro|compras|despensa)$/, r=>r.request().method()==="GET" ? r.abort("internetdisconnected") : r.fallback());
    const sf = await sync(B.pag);
    act.r503 = await B.pag.evaluate(()=>({alergias: S.prefs.alergias, d2: (S.plan["2|Almuerzo"]||{}).rec || null, bloqueada: (S.prefs.planBloqueadas||[]).some(b=>b.rec==="qa-r-mani"), puede: puedeEntrarAlPlan("qa-r-mani").ok}));
    act.r503.sync = sf;
    cs.push(chk("R5-03 · la alergia llegó y una petición POSTERIOR falló: igual la receta con maní sale del plan en ese momento y queda anotada; no puede volver a entrar",
      act.r503.alergias.includes("maní") && act.r503.d2!=="qa-r-mani" && act.r503.bloqueada && act.r503.puede===false, act.r503));
    await B.ctx.unroute(/sync2\/(registro|compras|despensa)$/);
    for(const e of [A, B]) if(e.errores.length) cs.push(chk("sin errores de página", false, e.errores.slice(0,3)));
    await cierra(A, B); return {checks: cs, actual: act};
  },

  // ───────────── R5-02 · SEG-R6: combinar perfiles nunca quita una protección ─────────────
  async "SEG-R6"(nav, base){
    const cs = [], act = {};
    const E = await dosEquipos(nav, base, ()=>{ S.perfil.edad = 30; S.perfil.etapa = ""; S.prefs.alergias = ["maní"];
      S.prefs.miembros = [{id:"m-yo", titular:true}, {id:"m-ana", nombre:"Ana", edad:8, etapa:"", alergias:[], estilo:"", excluye:[]}, {id:"m-eva", nombre:"Eva", edad:29, etapa:"", alergias:[], estilo:"", excluye:[]}];
      __alim({id:"qa-env", nombre:"Galletas QA envasadas", cat:"Cereales", kcal:450, prot:6, carb:70, gras:15, fib:2, ref:"sw:https://qa.example/galletas", alerg:""}); });
    const {A, B} = E;
    cs.push(chk("preparación: perfil, integrantes y un producto envasado iguales en los dos equipos", E.ok, {s0:E.s0, s1:E.s1}));
    // B cambia primero; A cambia lo mismo con un reloj de cambios MUY adelantado (en «el último gana», A ganaría)
    await B.pag.evaluate(()=>{ S.perfil.edad = 31; const m = S.prefs.miembros; m.find(x=>x.id==="m-ana").edad = 9; m.find(x=>x.id==="m-eva").etapa = "lactancia";
      S.alimentos.find(a=>a.id==="qa-env").alerg = "contiene maní"; guardar("perfil","prefs","alimentos"); });
    await A.pag.evaluate(()=>{ SYNC.L = (SYNC.L||0) + 1000; S.perfil.edad = null; const m = S.prefs.miembros; m.find(x=>x.id==="m-ana").edad = null; m.find(x=>x.id==="m-eva").etapa = "embarazo";
      S.alimentos.find(a=>a.id==="qa-env").etiquetaOk = {alergias:["maní"], fecha: hoyISO()}; guardar("perfil","prefs","alimentos"); });
    await ronda([B.pag, A.pag, B.pag, A.pag]);
    const foto = p => p.evaluate(()=>{ const a = S.alimentos.find(x=>x.id==="qa-env") || {}, c = compatibilidad({nombre:"Plato QA", ing:[{alim:"qa-env", g:30}], pasos:[]});
      return {edad: S.perfil.edad ?? null, protegido: F3.perfilProtegido(S.perfil).protegido, ana: (S.prefs.miembros.find(x=>x.id==="m-ana")||{}).edad ?? null,
        eva: (S.prefs.miembros.find(x=>x.id==="m-eva")||{}).etapa || "", alerg: a.alerg || "", etiqueta: a.etiquetaOk || null, estricta: c.estricta,
        /* 8.ª ronda (R7-02): las dos composiciones ya no se concatenan; la que dice «contiene maní» queda en el conflicto pendiente */
        alergConf: a.composicionConflicto && a.composicionConflicto.estado==="pendiente" ? (a.composicionConflicto.valores||[]).map(v=>(v.v||{}).alerg||"").join(" | ") : "",
        revisar: (S.prefs.seguridadRevisar||[]).flatMap(x=>x.motivos||[]), union: (SYNC.conflictos||[]).filter(x=>x.union).length}; });
    act.A = await foto(A.pag); act.B = await foto(B.pag);
    const dos = f => [act.A, act.B].every(f);
    cs.push(chk("R5-02 · edad desconocida en un equipo frente a 31 en otro: queda DESCONOCIDA (protegida, sin metas) en los dos, no 31", dos(x=>x.edad===null), {A:act.A.edad, B:act.B.edad}));
    cs.push(chk("R5-02 · integrante con edad desconocida frente a 9: queda desconocida en los dos", dos(x=>x.ana===null), {A:act.A.ana, B:act.B.ana}));
    cs.push(chk("R5-02 · dos situaciones protegidas distintas a la vez (embarazo / lactancia): queda una protegida, la MISMA en los dos", dos(x=>["embarazo","lactancia"].includes(x.eva)) && act.A.eva===act.B.eva, {A:act.A.eva, B:act.B.eva}));
    cs.push(chk("R5-02 · lo unido «por si acaso» queda PENDIENTE DE REVISIÓN (edad y situación) en los dos equipos",
      dos(x=>x.revisar.some(m=>/edad/.test(m)) && x.revisar.some(m=>/situaci/.test(m))), {A:act.A.revisar, B:act.B.revisar}));
    cs.push(chk("R5-02 · etiqueta revisada en un equipo mientras el otro anotaba «contiene maní»: se conservan los alérgenos y la etiqueta deja de contar como revisada; la receta con el producto queda bloqueada",
      dos(x=>(/maní/.test(x.alerg) || /maní/.test(x.alergConf)) && !x.etiqueta && x.estricta), {A:{alerg:act.A.alerg, conflicto:act.A.alergConf, etiqueta:act.A.etiqueta, estricta:act.A.estricta}, B:{alerg:act.B.alerg, conflicto:act.B.alergConf, etiqueta:act.B.etiqueta, estricta:act.B.estricta}}));
    await paso(cs, "R5-02 · la persona lo ve en Perfil (aviso «revisa edad, situación y alergias»)", async ()=>{
      const r = await A.pag.evaluate(()=>{ SUBVISTA = null; ir("perfil"); render(); const e = document.querySelector("#vista [data-seguridad-revisar]"); return e ? e.textContent.replace(/\s+/g," ").trim().slice(0,200) : null; });
      return {ok: !!r, det: r}; });
    for(const e of [A, B]) if(e.errores.length) cs.push(chk("sin errores de página", false, e.errores.slice(0,3)));
    await cierra(A, B); return {checks: cs, actual: act};
  },

  // ───────────── R5-04 · R5-09 · R5-10 · F3-R6: compra desconocida, desconocido ≠ 0, validador de precios ─────────────
  async "F3-R6"(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = [], act = {};
    await paso(cs, "R5-04 · F3.estadoPlan con adecuación PASS y compra null/undefined/desconocida: aprobado false", async ()=>{
      act.ep = await pag.evaluate(()=>[null, undefined, {estado:"no_verificable"}, {estado:"incompleta"}, {estado:"sin_limite_incompleta"}].map(compra=>{ const r = F3.estadoPlan({adecuacion:"PASS", compra}); return {compra: compra===undefined ? "undefined" : compra, aprobado: r.aprobado, estado: r.estado}; }));
      return {ok: act.ep.every(x=>x.aprobado===false), det: act.ep}; });
    await paso(cs, "R5-04 (control) · con compra «dentro» y adecuación PASS sí se aprueba (la regla no bloquea todo)", async ()=>{
      const r = await pag.evaluate(()=>F3.estadoPlan({adecuacion:"PASS", compra:F3.estadoCompra({maximo:100, conocido:50})})); return {ok: r.aprobado===true, det: r}; });
    await paso(cs, "R5-04 · ninguna ruta aprueba una compra desconocida: estadoEfectivo y estadoAlternativa (con evaluador PASS de prueba) sin monto → no aprobado", async ()=>{
      act.rutas = await pag.evaluate(()=>{ __semana20(); __fixture("PASS"); const a = estadoAlternativa({kcalDia:2000, protDia:90}, null, 0, null), b = estadoAlternativa({kcalDia:2000, protDia:90}, NaN, 0, null);
        const e = F3.estadoEfectivo({adecuacion:"PASS", compra:null}); __fixture(null); return {alt: [a.aprobado, a.estado], altNaN: [b.aprobado, b.estado], efectivo: [e.aprobado, e.estado]}; });
      return {ok: act.rutas.alt[0]===false && act.rutas.altNaN[0]===false && act.rutas.efectivo[0]===false, det: act.rutas}; });
    // R5-10: precios chilenos (valores esperados escritos aquí)
    const TABLA = [["1.990", 1990], ["$ 1.990", 1990], ["1990", 1990], ["12.500", 12500], [1990, 1990], ["1,99", null], ["1.99", null], ["1,990", null], [true, null], [false, null], ["", null], [0, null], [-500, null], [null, null], ["abc", null], [NaN, null]];
    await paso(cs, "R5-10 · un solo validador de precios (F3.leePrecio): «1.990» = 1990, true NO es 1, formatos ambiguos («1,99», «1.99», «1,990») se rechazan", async ()=>{
      act.lp = await pag.evaluate(t=>t.map(([v])=>F3.leePrecio(v==="NaN" ? NaN : v)), TABLA.map(([v,e])=>[Number.isNaN(v) ? "NaN" : v, e]));
      const malos = TABLA.map(([v,e],i)=>({v: String(v), esperado:e, obtenido: act.lp[i]})).filter(x=>x.esperado!==x.obtenido); return {ok: !malos.length, det: {malos, todos: act.lp}}; });
    await paso(cs, "R5-10 · reproducción del error: un precio guardado como «1.990» se leía 1,99 y true como 1; al abrir la app «1.990» queda 1990 y true/«1,99» se apartan (no se suman)", async ()=>{
      await pag.evaluate(()=>{ const f = hoyISO(); S.precios = S.precios.filter(p=>!/^qa-p\d$/.test(p.id)).concat([{id:"qa-p1", alim:"qa-a", tienda:"Feria (prom. Temuco)", tipo:"pag", precio:"1.990", cant:1, unidad:"kg", fecha:f},
        {id:"qa-p2", alim:"qa-b", tienda:"Feria (prom. Temuco)", tipo:"pag", precio:true, cant:1, unidad:"kg", fecha:f}, {id:"qa-p3", alim:"qa-c", tienda:"Feria (prom. Temuco)", tipo:"pag", precio:"1,99", cant:1, unidad:"kg", fecha:f},
        {id:"qa-p4", alim:"qa-d", tienda:"Feria (prom. Temuco)", tipo:"pag", precio:2500, cant:true, unidad:"kg", fecha:f}]); localStorage.setItem(typeof claveLocal==="function" ? claveLocal("precios") : "ma_precios", JSON.stringify(S.precios)); });   // 8.ª ronda (R7-04): clave del propietario activo
      await recarga(pag);
      act.precios = await pag.evaluate(()=>({p1: (S.precios.find(p=>p.id==="qa-p1")||{}).precio ?? "ausente", p2: (S.precios.find(p=>p.id==="qa-p2")||{}).precio ?? "ausente",
        p3: (S.precios.find(p=>p.id==="qa-p3")||{}).precio ?? "ausente", p4: (S.precios.find(p=>p.id==="qa-p4")||{}).cant ?? "ausente", apartados: (S.prefs.preciosInvalidos||[]).map(p=>p.id)}));
      return {ok: act.precios.p1===1990 && act.precios.p2==="ausente" && act.precios.p3==="ausente" && act.precios.p4==="ausente" && ["qa-p2","qa-p3","qa-p4"].every(i=>act.precios.apartados.includes(i)), det: act.precios}; });
    await paso(cs, "R5-10 · cálculo con un precio ambiguo: compraConStock y evaluaGranel no convierten «1.990»/true en un número inventado", async ()=>{
      act.cc = await pag.evaluate(()=>({texto: F3.compraConStock({precio:"1.990", gEnvase:1000, demandas:[{fecha:"2027-01-04", g:500}]}), bool: F3.compraConStock({precio:true, gEnvase:1000, demandas:[{fecha:"2027-01-04", g:500}]}),
        granel: F3.evaluaGranel({chico:{g:1000, clp:true}, grande:{g:5000, clp:1}, requeridoG:700, consumoDiarioG:100, congela:false, vidaUtilDias:30, capacidadLibreG:1e9, disponible:1e9}).conviene}));
      const costo = r => r && (r.costo ?? r.clp ?? r.total ?? null);
      return {ok: costo(act.cc.texto)!==1.99 && costo(act.cc.bool)==null && act.cc.granel!==true, det: act.cc}; });
    // R5-09: desconocido nunca es 0
    await paso(cs, "R5-09 · motor financiero: lo marcado sin pago con monto desconocido (NaN) NO es $0: hay un desconocido y lo disponible no se calcula", async ()=>{
      act.f = await pag.evaluate(()=>{ const r = F3.finanzas({maximo:40000, pagado:10000, pendiente:0, pendienteDesconocidos:0, marcadoSinPago:NaN}); return {estado: r.estado, desconocidos: r.desconocidos, disponible: r.disponible}; });
      return {ok: act.f.estado!=="dentro" && act.f.desconocidos>=1 && act.f.disponible==null, det: act.f}; });
    await paso(cs, "R5-09 · alternativa SIN LÍMITE con compromisos por revisar o desconocidos (NaN): «sin límite · incompleta», nunca «sin límite» limpio", async ()=>{
      act.fa = await pag.evaluate(()=>[{maximo:null, pagado:0, compromisosRevision:1}, {maximo:null, pagado:0, compromisosDesconocidos:NaN}, {maximo:null, pagado:0, porRevisarDesconocidos:1}].map(fin=>{ const r = F3.finanzasAlternativa(fin, 5000, 0); return {estado: r.estado, desconocidos: r.desconocidos}; }));
      return {ok: act.fa.every(x=>x.estado==="sin_limite_incompleta" || (x.estado!=="sin_limite" && x.desconocidos>=1)), det: act.fa}; });
    await paso(cs, "R5-09 · boleta por revisar con un monto DESCONOCIDO (null): se cuenta como desconocido, no como diferencia $0; la alternativa queda incompleta", async ()=>{
      act.bol = await pag.evaluate(()=>{ __semana20(); S.prefs.presupuesto = 100000;
        S.prefs.gastos = [{id:"g-r1", ref:"boleta|QA|5", monto:10000, fecha:"2027-01-04", historial:[{tipo:"anotada", t:1, monto:10000}], revisarSync:[{id:"g-r1", monto:10000}, {id:"g-r2", monto:null}]}];
        guardar("prefs"); COMPRA_MEMO = null; const f = finanzasSemana(), a = F3.finanzasAlternativa(f, 5000, 0); return {porRevisar: f.porRevisar, desconocidas: f.porRevisarDesconocidos ?? null, nPorRevisar: f.nPorRevisar, alt: a.estado}; });
      return {ok: act.bol.desconocidas>=1 && act.bol.alt!=="dentro", det: act.bol}; });
    if(errores.length) cs.push(chk("sin errores de página", false, errores.slice(0,3)));
    await ctx.close(); return {checks: cs, actual: act};
  },

  // ───────────── R5-05 · ALE-R6: una sola regla de alérgenos en menú barato, envasados, tiendas, recetas y planificador ─────────────
  async "ALE-R6"(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = [], act = {};
    await pag.evaluate(()=>{ __adulto(); S.prefs.alergias = []; S.prefs.miembros = [{id:"m-yo", titular:true}, {id:"m-ana", nombre:"Ana", edad:8, etapa:"", alergias:["maní"], estilo:"", excluye:[]}];
      sincronizaHogar(); guardar("prefs"); });
    // producto de supermercado con etiqueta (ficha), nombre sin «maní»; y su alimento enlazado
    /* auditoría 10 (R21-AUD-03): la oferta publica SU envase (300 g, el revisado). Antes no publicaba tamaño y heredaba el de la revisión
       (el defecto que corrige R21-AUD-03); «sin tamaño» queda como negativo aparte (segundo argumento) */
    const evalua = (trazas, sinTam) => pag.evaluate(([tz, st])=>{ const x = Object.assign({nombre:"Galletas QA de avena 300 g", url:"https://www.jumbo.cl/qa-galletas/p", ean:"7800000000017", et:[450,6,70,15,2,0.5], alerg:"", trazas: tz, precio:1500, tienda:"Jumbo"}, st ? {} : {tam:300, u:"g"});
      const it = {k:"qa", nombre:"Galletas", cat:"Cereales"}, ref = "ean:7800000000017";
      if(!S.alimentos.some(a=>a.id==="qa-gal")) __alim({id:"qa-gal", nombre:"Galletas QA de avena", cat:"Cereales", kcal:450, prot:6, carb:70, gras:15, fib:2, ref, nombreOriginal: tz});
      const a = S.alimentos.find(a=>a.id==="qa-gal"); a.nombreOriginal = tz;
      __receta("qa-r-gal", "Once QA con galletas", [{alim:"qa-gal", g:40}], "Once");
      return {menu: restriccionMenu({nombre:x.nombre, alerg:"", trazas:tz, ref, etiquetaOk: a.etiquetaOk || null}), producto: restriccionProductoMenu(it, x),
        receta: compatibilidad(receta("qa-r-gal")).estricta, planificador: puedeEntrarAlPlan("qa-r-gal").ok }; }, [trazas, !!sinTam]);
    await paso(cs, "R5-05 · etiqueta SIN REVISAR con alergia de un integrante: el producto se bloquea igual en menú barato, producto por tienda, receta y planificador", async ()=>{
      act.sin = await evalua(""); return {ok: !!act.sin.menu && !!act.sin.producto && act.sin.receta===true && act.sin.planificador===false, det: act.sin}; });
    await paso(cs, "R5-05 · «puede contener maní» en las trazas del producto: bloqueado en las cuatro rutas", async ()=>{
      act.trazas = await evalua("puede contener maní"); return {ok: !!act.trazas.menu && !!act.trazas.producto && act.trazas.receta===true && act.trazas.planificador===false, det: act.trazas}; });
    await paso(cs, "R5-05 · revisar la etiqueta en la interfaz cubre las alergias de TODO el hogar (también las de Ana), no solo las tuyas", async ()=>{
      await pag.evaluate(()=>{ S.alimentos.find(a=>a.id==="qa-gal").nombreOriginal = ""; delete S.alimentos.find(a=>a.id==="qa-gal").etiquetaOk; guardar("alimentos"); SUBVISTA = null; ir("alimentos"); ALIM_ABIERTO = "qa-gal"; render(); });
      const hay = await pag.locator('#vista [data-etiqueta-ok="qa-gal"]').count();
      await clic(pag, '[data-etiqueta-ok="qa-gal"]'); await pag.waitForTimeout(60); if(await pag.locator("#cf-si").count()) await clic(pag, "#cf-si");
      /* 12.ª ronda (R11-02): desde 4bcb714+1 revisar el envase abre un formulario que ANOTA la presentación revisada (#re-si); el
         alimento no la tiene registrada, así que se indica la del producto (300 g). Antes era una confirmación (#cf-si). */
      if(await pag.locator("#re-si").count()){ if(await pag.$eval("#re-cant", e=>!e.readOnly)){ await pag.fill("#re-cant", "300"); await pag.selectOption("#re-u", "g"); } await clic(pag, "#re-si"); }
      await pag.waitForTimeout(60);
      act.etq = await pag.evaluate(()=>(S.alimentos.find(a=>a.id==="qa-gal").etiquetaOk||{}).alergias || null); return {ok: Array.isArray(act.etq) && act.etq.includes("maní"), det: act.etq}; });
    await paso(cs, "R5-05 (control, sin sobre-bloqueo) · etiqueta revisada que cubre «maní» y sin trazas: el producto vale en las cuatro rutas", async ()=>{
      await pag.evaluate(()=>{ const g = S.alimentos.find(a=>a.id==="qa-gal"); g.etiquetaOk = {alergias:["maní"], fecha: hoyISO()};
        if(typeof versionComposicion==="function") g.etiquetaOk.version = versionComposicion(g);
        if(typeof equipoSync==="function") Object.assign(g.etiquetaOk, {alimento: g.id, ref: g.ref || "", equipo: equipoSync()});
        /* 12.ª ronda (R11-02): la revisión se crea como el botón «Revisé el envase» (revisionEtiqueta, con la presentación revisada); una revisión hecha a mano sin presentación ya no vale para un envasado */
        if(typeof revisionEtiqueta==="function" && typeof presentacionDe==="function"){ if(!presentacionDe(g)) g.envase = {cant: 300, u: "g"}; g.etiquetaOk = revisionEtiqueta(g, ["maní"]); }
        guardar("alimentos"); });   // 8.ª ronda (R7-02): atada a la composición · 11.ª (R10-02): con su procedencia
      act.ok = await evalua(""); return {ok: !act.ok.menu && !act.ok.producto && act.ok.receta===false && act.ok.planificador===true, det: act.ok}; });
    await paso(cs, "auditoría 10 (R21-AUD-03) · la misma oferta SIN tamaño publicado no hereda el envase revisado (300 g): el producto concreto NO vale; la receta y el planificador (alimento revisado) sí", async ()=>{
      act.sinTam = await evalua("", true); return {ok: !!act.sinTam.producto && act.sinTam.receta===false && act.sinTam.planificador===true, det: act.sinTam}; });
    /* auditoría 10 (R21-AUD-02): el control elegía la PRIMERA entrada «Tomate…» de Verduras del catálogo, que es «Tomate, pasta, en
       conserva, sin sal añadida» (fdc:2685580): no es una verdura fresca. Ahora elige la entrada fresca «Tomates, rojo, maduro, crudo»
       (lo que el control dice probar) y la pasta en conserva queda como negativo: R21-AUD-02 pide que un granel enlazado a un
       procesado no pase como fresco sin etiqueta */
    const tomate = rx => pag.evaluate(async rx=>{ if(!CATALOGO) await new Promise(ok=>cargaCatalogo(ok)); const c = (CATALOGO||[]).find(z=>z.c==="Verduras" && new RegExp(rx, "i").test(z.n));
        return c ? {cat: c.n, id: c.i, r: restriccionProductoMenu({k:"qa", nombre:"Tomate"}, {nombre:"Tomate granel kg", url:"https://www.jumbo.cl/qa-tomate/p", ean:"2000000000011", al:c.i})} : null; }, rx);
    await paso(cs, "R5-05 (control) · verdura fresca de un solo ingrediente del supermercado no necesita etiqueta (su alérgeno estaría en el nombre)", async ()=>{
      act.fresco = await tomate("^Tomates?, rojo, maduro, crudo");
      return {ok: !!act.fresco && act.fresco.r===null, det: act.fresco}; });
    await paso(cs, "auditoría 10 (R21-AUD-02) · «Tomate granel kg» enlazado a «Tomate, pasta, en conserva» (procesado) SÍ pide revisar la etiqueta", async ()=>{
      act.conserva = await tomate("^Tomate, pasta, en conserva");
      return {ok: !!act.conserva && act.conserva.r!==null && /etiqueta|revis/i.test(String(act.conserva.r)), det: act.conserva}; });
    if(errores.length) cs.push(chk("sin errores de página", false, errores.slice(0,3)));
    await ctx.close(); return {checks: cs, actual: act};
  },

  // ───────────── R5-06 · PAG-R6: conciliación INDIVIDUAL de compromisos ─────────────
  async "PAG-R6"(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = [], act = {};
    // esperado calculado aquí: dos compromisos de 8.000 y un pago de 1.000
    const C1 = 8000, C2 = 8000, P = 1000;
    await pag.evaluate(([c1, c2, p])=>{ __adulto(); S.prefs.presupuesto = 100000; S.prefs.gastos = []; registraGasto({fecha:"2027-01-04", tienda:"QA", monto:p, origen:"manual", ref:"qa-p1000"});
      __alim({id:"qa-x1", nombre:"Producto QA uno", cat:"Otros", kcal:100, prot:1}); __alim({id:"qa-x2", nombre:"Producto QA dos", cat:"Otros", kcal:100, prot:1});
      S.compras = {marcados:["qa-x1","qa-x2"], quitados:[], compromisos:[{id:"cm-1", alim:"qa-x1", g:1000, monto:c1, fecha:"2027-01-04", creado:1, origen:"marcado", pago:null},
        {id:"cm-2", alim:"qa-x2", g:1000, monto:c2, fecha:"2027-01-04", creado:2, origen:"marcado", pago:null}]};
      guardar("prefs","compras","alimentos"); COMPRA_MEMO = null; SUBVISTA = null; ir("presupuesto"); render(); }, [C1, C2, P]);
    const falta = () => pag.evaluate(()=>{ COMPRA_MEMO = null; return finanzasSemana().marcadoSinPago; });
    act.antes = await falta();
    await paso(cs, `R5-06 · un pago de $${P} vinculado desde la interfaz NO cierra dos compromisos de $8.000: falta ${C1 + C2 - P}`, async ()=>{
      await clic(pag, "#vista [data-marcado-pagado]"); await clic(pag, '#modal [data-vincula-gasto]'); await pag.waitForTimeout(120);
      act.vinc = {falta: await falta(), botones: await pag.locator("#modal [data-confirma-dif]").count(),
        asign: await pag.evaluate(()=>S.compras.compromisos.map(c=>({id:c.id, pagos: c.pagos || (c.pago ? [{ref:c.pago}] : [])})))};
      return {ok: act.antes===C1 + C2 && act.vinc.falta===C1 + C2 - P, det: {antes: act.antes, ...act.vinc}}; });
    await paso(cs, "R5-06 · la asignación es identificable: cm-1 tiene {pago qa-p1000, $1.000}; cm-2 no tiene pago (el pago no alcanzaba)", async ()=>{
      const a = act.vinc && act.vinc.asign; const c1 = a && a.find(x=>x.id==="cm-1"), c2 = a && a.find(x=>x.id==="cm-2");
      return {ok: !!c1 && c1.pagos.length===1 && c1.pagos[0].ref==="qa-p1000" && c1.pagos[0].monto===P && !!c2 && c2.pagos.length===0, det: a}; });
    await paso(cs, `R5-06 · diferencia CONFIRMADA de forma expresa (botón) solo para cm-1: falta ${C2}`, async ()=>{
      await clic(pag, "#modal [data-confirma-dif]"); await pag.waitForTimeout(60); if(await pag.locator("#vp-listo").count()) await clic(pag, "#vp-listo");
      act.conf = await falta(); return {ok: act.conf===C2, det: act.conf}; });
    await paso(cs, `R5-06 · anular el pago (interfaz): cm-1 vuelve a contar y queda por revisar → falta ${C1 + C2}; restaurarlo: falta ${C2}`, async ()=>{
      await pag.evaluate(()=>{ cierraModal(); SUBVISTA = null; ir("presupuesto"); render(); });
      const id = await pag.evaluate(()=>gastos().find(g=>g.ref==="qa-p1000").id);
      await clic(pag, `#vista [data-gasto-anula="${id}"][data-anular="1"]`); await pag.waitForTimeout(60); if(await pag.locator("#cf-si").count()) await clic(pag, "#cf-si");
      act.anulado = await falta(); await pag.evaluate(()=>{ SUBVISTA = null; render(); });
      await clic(pag, `#vista [data-gasto-anula="${id}"][data-anular="0"]`); await pag.waitForTimeout(60); if(await pag.locator("#cf-si").count()) await clic(pag, "#cf-si");
      act.restaurado = await falta(); return {ok: act.anulado===C1 + C2 && act.restaurado===C2, det: {anulado: act.anulado, restaurado: act.restaurado}}; });
    await recarga(pag);
    await paso(cs, "R5-06 · persistencia: tras recargar sigue faltando $8.000", async ()=>{ const r = await falta(); return {ok: r===C2, det: r}; });
    if(errores.length) cs.push(chk("sin errores de página", false, errores.slice(0,3)));
    await ctx.close(); return {checks: cs, actual: act};
  },

  // ───────────── R5-07 · BOL-R6: boletas con eventos y versiones entre equipos ─────────────
  async "BOL-R6"(nav, base){
    const cs = [], act = {};
    const E = await dosEquipos(nav, base, ()=>{ aplicaBoleta({idB:{clave:"boleta|QA|77"}, fecha:"2027-01-04", tienda:"QA", monto:10000, lineas:[]}, "nueva", null); });
    const {A, B} = E, gid = await A.pag.evaluate(()=>(gastos().find(g=>g.ref==="boleta|QA|77")||{}).id || null);
    const g = p => p.evaluate(id=>{ const x = gastos().find(z=>z.id===id) || {}; return {monto: x.monto, anulado: !!x.anulado, revisar: (x.revisarSync||[]).map(r=>r.monto).sort(), hist: (x.historial||[]).map(h=>h.tipo), n: gastos().filter(z=>z.ref==="boleta|QA|77").length}; }, gid);
    const corrige = (p, m) => p.evaluate(([id, m])=>{ aplicaBoleta({idB:{clave:"boleta|QA|77"}, fecha:"2027-01-04", tienda:"QA", monto:m, lineas:[]}, "correccion", {id}); }, [gid, m]);
    cs.push(chk("preparación: la boleta de $10.000 está en los dos equipos", E.ok && !!gid && (await g(B.pag)).monto===10000, {gid}));
    // (1) A anula y B corrige a 12.000 A LA VEZ
    await A.pag.evaluate(id=>{ anulaGasto(id, true); guardar("prefs"); }, gid); await corrige(B.pag, 12000); await B.pag.evaluate(()=>guardar("prefs"));
    await ronda([A.pag, B.pag, A.pag, B.pag]); act.c1 = {A: await g(A.pag), B: await g(B.pag)};
    cs.push(chk("R5-07 · anular en A y corregir a $12.000 en B a la vez: no se pierde ninguno (anulada Y con monto 12.000, historial con los dos eventos) en los dos equipos",
      [act.c1.A, act.c1.B].every(x=>x.anulado && x.monto===12000 && x.hist.includes("anulado") && x.hist.includes("corrección") && x.n===1), act.c1));
    // (2) restaurar en otro equipo
    await B.pag.evaluate(id=>{ anulaGasto(id, false); guardar("prefs"); }, gid); await ronda([B.pag, A.pag]); act.c2 = {A: await g(A.pag), B: await g(B.pag)};
    cs.push(chk("R5-07 · restaurar en B: A la ve restaurada con $12.000", [act.c2.A, act.c2.B].every(x=>!x.anulado && x.monto===12000), act.c2));
    // (3) dos correcciones distintas a la vez → por revisar; se resuelve en A desde la interfaz
    await corrige(A.pag, 13000); await corrige(B.pag, 14000); await A.pag.evaluate(()=>guardar("prefs")); await B.pag.evaluate(()=>guardar("prefs"));
    await ronda([A.pag, B.pag, A.pag, B.pag]); act.c3 = {A: await g(A.pag), B: await g(B.pag)};
    cs.push(chk("R5-07 · correcciones SIMULTÁNEAS distintas (13.000 y 14.000): las dos quedan por revisar en los dos equipos (no gana una en silencio)",
      [act.c3.A, act.c3.B].every(x=>x.revisar.includes(13000) && x.revisar.includes(14000)), act.c3));
    await paso(cs, "R5-07 · la persona elige 13.000 en la interfaz de A; tras sincronizar B queda en 13.000 sin revisión pendiente", async ()=>{
      await A.pag.evaluate(()=>{ SUBVISTA = null; ir("presupuesto"); render(); }); await clic(A.pag, '#vista [data-sync-elige][data-monto="13000"]'); await A.pag.waitForTimeout(60); await cierraAviso(A.pag);
      await ronda([A.pag, B.pag, A.pag]); act.c3b = {A: await g(A.pag), B: await g(B.pag)};
      return {ok: [act.c3b.A, act.c3b.B].every(x=>x.monto===13000 && !x.revisar.length), det: act.c3b}; });
    // (4) una corrección POSTERIOR a la resolución no desaparece
    await corrige(B.pag, 15000); await B.pag.evaluate(()=>guardar("prefs")); await ronda([B.pag, A.pag, B.pag]); act.c4 = {A: await g(A.pag), B: await g(B.pag)};
    cs.push(chk("R5-07 · corrección POSTERIOR (15.000 en B) después de resolver: llega a A y no se descarta por estar «ya resuelta»", [act.c4.A, act.c4.B].every(x=>x.monto===15000 && !x.revisar.length), act.c4));
    // (5) la MISMA boleta anotada por separado en dos equipos (dos ids, misma ref): se resuelve; después llega una corrección
    // posterior de la copia del otro equipo (con la normalización que corre en cada sincronización de «prefs»)
    await paso(cs, "R5-07 · boleta duplicada (dos ids) ya resuelta: una corrección POSTERIOR de la otra copia (22.000) no se descarta por tener un id «ya resuelto»", async ()=>{
      act.c5 = await A.pag.evaluate(()=>{ const p0 = JSON.parse(JSON.stringify(S.prefs.gastos)), cop = x => JSON.parse(JSON.stringify(x));
        const gA = {id:"g-dupA", ref:"boleta|QA|88", monto:20000, fecha:"2027-01-04", tienda:"QA", origen:"boleta", boleta:{clave:"boleta|QA|88"}, t:1, historial:[{t:1, tipo:"anotada", monto:20000}]};
        const gB = {id:"g-dupB", ref:"boleta|QA|88", monto:21000, fecha:"2027-01-04", tienda:"QA", origen:"boleta", boleta:{clave:"boleta|QA|88"}, t:2, historial:[{t:2, tipo:"anotada", monto:21000}]};
        const p = {gastos:[cop(gA), cop(gB)]}; normalizaDinero(p); S.prefs.gastos = p.gastos; const conflicto = (p.gastos[0].revisarSync||[]).map(x=>x.monto);
        resuelveConflictoSync(p.gastos[0].id, 20000); const w = cop(gastos().find(g=>g.ref==="boleta|QA|88"));
        // la otra copia recibe una corrección con la función de la app (aplicaBoleta), como en su equipo
        S.prefs.gastos = [cop(gB)]; aplicaBoleta({idB:{clave:"boleta|QA|88"}, fecha:"2027-01-04", tienda:"QA", monto:22000, lineas:[]}, "correccion", {id:"g-dupB"}); const b2 = cop(gastos()[0]);
        const q = {gastos:[w, b2]}; normalizaDinero(q); S.prefs.gastos = p0; guardar("prefs");
        const r = q.gastos.filter(g=>g.ref==="boleta|QA|88");
        return {conflicto, resuelto: w.id, quedan: r.map(g=>({id:g.id, monto:g.monto, revisar:(g.revisarSync||[]).map(x=>x.monto)}))}; });
      const vis = act.c5.quedan.some(g=>g.monto===22000 || g.revisar.includes(22000));
      return {ok: act.c5.conflicto.length>=2 && vis, det: act.c5}; });
    for(const e of [A, B]) if(e.errores.length) cs.push(chk("sin errores de página", false, e.errores.slice(0,3)));
    await cierra(A, B); return {checks: cs, actual: act};
  },

  // ───────────── R5-08 · R5-11 · INV-R6: compra consumida entera y consumos como eventos ─────────────
  async "INV-R6"(nav, base){
    const cs = [], act = {};
    { const {ctx, pag, errores} = await abre(nav, base);
      await pag.evaluate(()=>{ __adulto(); __alim({id:"qa-arr", nombre:"Arroz QA", cat:"Cereales", kcal:360, prot:7, carb:79, gras:1, fib:1}); __precio("qa-arr", 1000, 1);
        __receta("qa-r-arr", "Arroz QA 250 g", [{alim:"qa-arr", g:250}]); S.prefs.franjas = ["Almuerzo"]; S.plan = {}; for(let d=0; d<4; d++) S.plan[d+"|Almuerzo"] = {rec:"qa-r-arr", porciones:1};
        S.despensa = []; S.compras = {marcados:[], quitados:[]}; S.prefs.gastos = []; guardar("alimentos","precios","recetas","plan","despensa","compras","prefs"); COMPRA_MEMO = null; SUBVISTA = null; ir("compras"); render(); });
      await clic(pag, '#vista [data-marca="qa-arr"]'); await pag.waitForTimeout(80);
      act.marcado = await pag.evaluate(()=>{ const c = compromisoAbierto("qa-arr"), l = (S.despensa||[]).find(x=>x.alim==="qa-arr"); return {c: c && {id:c.id, monto:c.monto}, lote: l && {id:l.id, cantidad:l.cantidad, unidad:l.unidad}}; });
      await pag.evaluate(()=>{ descuentaReceta({ing:[{alim:"qa-arr", g:1000}]}, 1); guardar("despensa"); COMPRA_MEMO = null; SUBVISTA = null; ir("compras"); render(); });
      act.consumido = await pag.evaluate(()=>(S.despensa||[]).filter(x=>x.alim==="qa-arr").map(x=>({id:x.id, cantidad:x.cantidad, agotado: !!x.agotado})));
      await paso(cs, "R5-08 · desmarcar una compra cuyo lote se consumió ENTERO no borra su compromiso financiero (sigue contando su monto)", async ()=>{
        await clic(pag, '#vista [data-marca="qa-arr"]'); await pag.waitForTimeout(80); const av = await cierraAviso(pag);
        act.desmarca = await pag.evaluate(id=>{ const c = (S.compras.compromisos||[]).find(x=>x.id===id); COMPRA_MEMO = null; const f = finanzasSemana();
          return {c: c ? {anulado: !!c.anulado, monto: c.monto} : null, marcadoSinPago: f.marcadoSinPago, lote: (S.despensa||[]).filter(x=>x.alim==="qa-arr").map(x=>({cantidad:x.cantidad, agotado: !!x.agotado, inicial: x.cantidadInicial}))}; }, act.marcado.c && act.marcado.c.id);
        act.desmarca.aviso = av;
        return {ok: !!act.marcado.c && !!act.desmarca.c && !act.desmarca.c.anulado && act.desmarca.marcadoSinPago>=act.marcado.c.monto, det: {marcado: act.marcado, consumido: act.consumido, ...act.desmarca}}; });
      await paso(cs, "R5-08 · el historial del lote se conserva (cantidad inicial y consumos) y no aparece como disponible", async ()=>{
        const r = await pag.evaluate(()=>{ const l = (S.despensa||[]).find(x=>x.alim==="qa-arr"); return {existe: !!l, inicial: l && l.cantidadInicial, consumos: l && l.consumos ? Object.values(l.consumos).reduce((a,v)=>a+v,0) : null, disponible: tengoEnCasa("qa-arr").g}; });
        return {ok: r.existe && r.consumos!=null && Math.abs(r.consumos - (act.marcado.lote ? act.marcado.lote.cantidad : 0))<0.01 && !(r.disponible>0), det: r}; });
      if(errores.length) cs.push(chk("sin errores de página", false, errores.slice(0,3)));
      await ctx.close(); }
    // R5-11: 1.000 g; A consume 300 y B 400 a la vez; esperado 1000 − 300 − 400 = 300 en cualquier orden
    const E = await dosEquipos(nav, base, ()=>{ S.despensa = [{id:"LQ1", alim:"qa-arr", nombre:"Arroz QA", cantidad:1000, unidad:"g", verificado:true, compra:"2027-01-01"},
      {id:"LQ2", alim:"qa-fid", nombre:"Fideos QA", cantidad:1000, unidad:"g", verificado:true, compra:"2027-01-01"}]; });
    const {A, B} = E, cant = (p, id) => p.evaluate(id=>{ const x = (S.despensa||[]).find(z=>z.id===id); return x ? x.cantidad : null; }, id);
    const consume = (p, alim, g) => p.evaluate(([a, g])=>{ descuentaReceta({ing:[{alim:a, g}]}, 1); guardar("despensa"); }, [alim, g]);
    cs.push(chk("preparación: dos lotes de 1.000 g en los dos equipos", E.ok && await cant(B.pag, "LQ1")===1000 && await cant(B.pag, "LQ2")===1000, {s0:E.s0, s1:E.s1}));
    await consume(A.pag, "qa-arr", 300); await consume(B.pag, "qa-arr", 400); await ronda([A.pag, B.pag, A.pag, B.pag]);
    act.orden1 = {A: await cant(A.pag, "LQ1"), B: await cant(B.pag, "LQ1")};
    cs.push(chk("R5-11 · consumos de 300 g (A) y 400 g (B) del mismo lote, sincronizando A primero: los dos equipos terminan en 300 g", act.orden1.A===300 && act.orden1.B===300, act.orden1));
    await consume(A.pag, "qa-fid", 300); await consume(B.pag, "qa-fid", 400); await ronda([B.pag, A.pag, B.pag, A.pag]);
    act.orden2 = {A: await cant(A.pag, "LQ2"), B: await cant(B.pag, "LQ2")};
    cs.push(chk("R5-11 · lo mismo sincronizando B primero: 300 g en los dos (el orden no cambia el resultado)", act.orden2.A===300 && act.orden2.B===300, act.orden2));
    await paso(cs, "R5-11 · una corrección A MANO de la cantidad (500 g) empieza una base nueva: el siguiente consumo de 100 g deja 400 g (no se recalcula desde la base antigua)", async ()=>{
      const r = await A.pag.evaluate(()=>{ const x = S.despensa.find(z=>z.id==="LQ1"); DESP_ABIERTO = null;
        modalDespensa(x.id); document.querySelector("#de-cant").value = "500"; document.querySelector("#de-guarda").click();
        descuentaReceta({ing:[{alim:"qa-arr", g:100}]}, 1); return S.despensa.find(z=>z.id==="LQ1").cantidad; }).catch(e=>"error: "+e.message);
      return {ok: r===400, det: r}; });
    for(const e of [A, B]) if(e.errores.length) cs.push(chk("sin errores de página", false, e.errores.slice(0,3)));
    await cierra(A, B); return {checks: cs, actual: act};
  },

  // ───────────── R5-12 · R5-13 · MEN-R6: stock por fecha en el menú barato y lista = cotización por tienda ─────────────
  async "MEN-R6"(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = [], act = {};
    // líneas sintéticas del menú (producto con etiqueta → su alimento enlazado tiene un lote); 100 g por persona y día, hogar de 1
    const casa = lote => pag.evaluate(l=>{ __adulto(); FECHA = hoyISO(); __alim({id:"qa-mb", nombre:"Avena QA", cat:"Cereales", kcal:380, prot:13, ref:"ean:7800000000024"});
      S.despensa = [Object.assign({id:"lot-mb", alim:"qa-mb", nombre:"Avena QA", cantidad:100000, unidad:"g", verificado:true, compra:"2027-01-01"}, l)]; guardar("alimentos","despensa");
      const x = {nombre:"Avena QA 1 kg", et:[380,13,60,7,10,0], ean:"7800000000024", url:"https://www.jumbo.cl/qa-avena/p", precio:2000}, L1 = {c:{x}, g:100}, L2 = {c:{x}, g:100};
      const f = typeof enCasaMenuSemana==="function" ? (ls => { const m = enCasaMenuSemana(ls); return ls.map(l=>m.get(l).g); }) : (ls => ls.map(l=>enCasaMenu(l).g));
      return {una: f([L1])[0], dos: f([L1, L2]).reduce((a,b)=>a+b, 0)}; }, lote);
    // esperado calculado aquí (no con el código): 100 g/día × 7 días; vence = FECHA+2 → sirve hoy, mañana y pasado (3 días)
    await paso(cs, "R5-12 · un lote que VENCE a mitad de semana cubre solo los días antes de vencer: 3 × 100 g = 300 g (no los 700 g de la semana)", async ()=>{
      act.vence = await casa({vence: sumaDiasN("2027-01-04", 2)}); return {ok: act.vence.una===300, det: act.vence}; });
    await paso(cs, "R5-12 · un lote RESERVADO entero no cubre nada del menú (0 g)", async ()=>{ act.res = await casa({reservadoG:100000}); return {ok: act.res.una===0, det: act.res}; });
    await paso(cs, "R5-12 · un alimento usado en DOS comidas del menú: el lote (700 g) se reparte una sola vez (700 g en total, no 1.400 g)", async ()=>{
      act.dos = await casa({cantidad:700}); return {ok: act.dos.dos===700, det: act.dos}; });
    await paso(cs, "R5-12 (control) · lote sin vencimiento y suficiente: cubre la semana entera (700 g)", async ()=>{ act.ctl = await casa({}); return {ok: act.ctl.una===700, det: act.ctl}; });
    // R5-13: usar el menú de una tienda y abrir Compras por la interfaz (sin tocar TIENDA_SOLO)
    await pag.evaluate(()=>{ __adulto(); S.prefs.franjas = ["Almuerzo","Once"]; S.plan = {}; S.despensa = []; S.compras = {marcados:[], quitados:[]}; S.prefs.presupuesto = 100000; guardar("plan","prefs","despensa","compras"); });
    act.mt = await pag.evaluate(()=>new Promise(ok=>{ modalMenuPorTienda(); let t = 0; const iv = setInterval(()=>{ const rows = [...document.querySelectorAll("#modal [data-mt-tienda]")];
      if(rows.length || /No hay|sin precios/i.test((document.querySelector("#mt-res")||{}).textContent||"") || ++t > 400){ clearInterval(iv);
        ok(rows.map((x,i)=>({i, tienda: x.dataset.mtTienda, compra: x.dataset.mtCompra, sinPrecio: Number((x.children[2]||{}).textContent||0)}))); } }, 100); }));
    if(!act.mt.length) cs.push(chk("R5-13 · menú por tienda", null, "NOT_RUN: sin tiendas con precios en el snapshot"));
    else {
      const fila = act.mt.find(x=>x.compra!=="" && x.sinPrecio>0) || act.mt.find(x=>x.compra!=="");
      await clic(pag, `#modal [data-usa-menu="${fila.i}"]`); await pag.waitForTimeout(150); await cierraAviso(pag);
      await pag.evaluate(()=>{ cierraModal(); }); await clic(pag, '[data-tab="compras"]');
      await pag.waitForTimeout(150);
      act.lista = await pag.evaluate(()=>({total: LISTA_ULT ? Math.round(LISTA_ULT.total) : null, sinPrecio: LISTA_ULT ? LISTA_ULT.sinPrecio : null, tiendaSolo: TIENDA_SOLO, solo: (S.compras||{}).soloTienda || null,
        texto: ((document.querySelector("#vista [data-solo-tienda]")||{}).textContent||"").replace(/\s+/g," ").slice(0,120)}));
      cs.push(chk(`R5-13 · la lista aplicada por la interfaz (Compras) es EXACTAMENTE la cotización de ${fila.tienda}: total ${fila.compra} y ${fila.sinPrecio} sin precio; sin forzar TIENDA_SOLO`,
        act.lista.tiendaSolo===null && Number(fila.compra)===act.lista.total && fila.sinPrecio===act.lista.sinPrecio, {fila, lista: act.lista}));
      await recarga(pag); await pag.evaluate(()=>{ SUBVISTA = null; ir("compras"); render(); });
      const tr = await pag.evaluate(()=>LISTA_ULT ? Math.round(LISTA_ULT.total) : null);
      cs.push(chk("R5-13 · tras recargar la lista sigue siendo la de esa tienda", tr===Number(fila.compra), {antes: fila.compra, despues: tr}));
    }
    if(errores.length) cs.push(chk("sin errores de página", false, errores.slice(0,3)));
    await ctx.close(); return {checks: cs, actual: act};
  },

  // ───────────── R5-14 · POR-R6: el reparto individual nunca supera lo preparado ─────────────
  async "POR-R6"(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = [], act = {};
    await pag.evaluate(()=>{ __adulto(); S.prefs.miembros = [{id:"m-yo", titular:true}, {id:"m-ana", nombre:"Ana", edad:8, etapa:"", alergias:[], estilo:"", excluye:[]},
      {id:"m-carla", nombre:"Carla", edad:30, etapa:"embarazo", alergias:[], estilo:"", excluye:[]}, {id:"m-dani", nombre:"Dani", edad:28, etapa:"lactancia", alergias:[], estilo:"", excluye:[]}];
      sincronizaHogar(); guardar("prefs"); });
    const NEC = {Ana:0.6, Carla:1, Dani:1};   // calculado aquí
    const rep = (s, franja) => pag.evaluate(([s, f])=>{ const r = repartoComida(s, f); return {r: r.map(x=>({n:x.nombre, p:x.porcion, prot:x.protegido, falta:x.falta||0})), suma: Math.round(r.reduce((a,x)=>a+(x.porcion||0), 0)*1000)/1000, alcanza: r.alcanza}; }, [s, franja]);
    for(const [nom, s, f] of [["editada a mano con 2 porciones", {porciones:2}, "Almuerzo"], ["fijada con 1,5 porciones", {porciones:1.5, fija:true}, "Cena"], ["importada con porciones ilegibles", {porciones:"abc"}, "Almuerzo"], ["normal (3,6)", {porciones:3.6}, "Almuerzo"]]){
      await paso(cs, `R5-14 · comida ${nom}: la suma del reparto ≤ lo preparado; cada protegido recibe ≤ lo que necesita y lo que falta queda dicho`, async ()=>{
        const r = await rep(s, f), tot = Number(s.porciones) || 0, prot = r.r.filter(x=>NEC[x.n]!=null);
        const ok = r.suma <= tot + 0.001 && prot.every(x=>x.p <= NEC[x.n] + 1e-9 && Math.abs(x.p + x.falta - NEC[x.n]) < 0.002)
          // 8.ª ronda (R7-17): con porciones ilegibles «alcanza» queda SIN VERIFICAR (null), no «no alcanza» (no es un dato conocido)
          && (s.porciones==="abc" ? r.alcanza===null : tot >= 2.6 ? r.alcanza!==false : r.alcanza===false);
        act[nom] = r; return {ok, det: r}; });
    }
    await paso(cs, "R5-14 · colación (individual): solo la persona que la planificó recibe su porción; la suma = lo preparado", async ()=>{
      const r = await rep({porciones:1}, "Colación"); act.colacion = r; return {ok: r.suma <= 1.001 && r.r.filter(x=>x.p>0).length===1, det: r}; });
    if(errores.length) cs.push(chk("sin errores de página", false, errores.slice(0,3)));
    await ctx.close(); return {checks: cs, actual: act};
  },

  // ───────────── R5-15 · GRA-R6: envase grande solo con vida útil, fechas y consumo comprobables ─────────────
  async "GRA-R6"(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = [], act = {};
    await paso(cs, "R5-15 · congelar NO es duración ilimitada: sin plazo de congelador (null, 0, NaN, texto) el envase grande no «conviene»", async ()=>{
      act.f3 = await pag.evaluate(()=>[null, 0, NaN, "90", -5].map(v=>{ const r = F3.evaluaGranel({chico:{g:1000, clp:2000}, grande:{g:5000, clp:8000}, requeridoG:700, consumoDiarioG:100, congela:true, vidaCongeladoDias:v, capacidadLibreG:20000, disponible:50000}); return {v: String(v), conviene: r.conviene, motivo: r.motivo}; }));
      return {ok: act.f3.every(x=>x.conviene!==true), det: act.f3}; });
    await paso(cs, "R5-15 · sin congelar: vida útil 0 o consumo como TEXTO («100») no permiten recomendarlo", async ()=>{
      act.f3b = await pag.evaluate(()=>({vida0: F3.evaluaGranel({chico:{g:1000, clp:2000}, grande:{g:5000, clp:8000}, requeridoG:700, consumoDiarioG:100, congela:false, vidaUtilDias:0, capacidadLibreG:20000, disponible:50000}).conviene,
        consumoTexto: F3.evaluaGranel({chico:{g:1000, clp:2000}, grande:{g:5000, clp:8000}, requeridoG:700, consumoDiarioG:"100", congela:false, vidaUtilDias:60, capacidadLibreG:20000, disponible:50000}).conviene}));
      return {ok: act.f3b.vida0!==true && act.f3b.consumoTexto!==true, det: act.f3b}; });
    await paso(cs, "R5-15 (control) · con plazo de congelador conocido (90 días) sí conviene", async ()=>{
      const r = await pag.evaluate(()=>F3.evaluaGranel({chico:{g:1000, clp:2000}, grande:{g:5000, clp:8000}, requeridoG:700, consumoDiarioG:100, congela:true, vidaCongeladoDias:90, capacidadLibreG:20000, disponible:50000}).conviene);
      return {ok: r===true, det: r}; });
    // interfaz «¿Dónde comprar?» (como DAT-R5): 1 kg a $2.000 y 5 kg a $8.000
    const prepara = x => pag.evaluate(x=>{ __adulto(); __alim({id:"qa-g", nombre: x.nombre, cat: x.cat, kcal:250, prot:20, carb:0, gras:18});
      S.precios = S.precios.filter(p=>p.alim!=="qa-g").concat({id:"qa-g1", alim:"qa-g", tienda:"Feria (prom. Temuco)", tipo:"pag", precio:2000, cant:1, unidad:"kg", fecha:hoyISO()},
        {id:"qa-g5", alim:"qa-g", tienda:"Feria (prom. Temuco)", tipo:"pag", precio:8000, cant:5, unidad:"kg", fecha: x.fecha===undefined ? hoyISO() : x.fecha});
      __receta("qa-r-g", "Plato QA granel", [{alim:"qa-g", g:100}]); S.prefs.franjas = ["Almuerzo"]; S.plan = {}; for(let d=0; d<7; d++) S.plan[d+"|Almuerzo"] = {rec:"qa-r-g", porciones:1};
      S.despensa = []; S.compras = {marcados:[], quitados:[]}; S.prefs.gastos = []; S.prefs.presupuesto = 100000; S.prefs.capacidadCongelador = 20; S.prefs.consumoHabitual = {"qa-g": x.consumo===undefined ? 100 : x.consumo};
      guardar("alimentos","precios","recetas","plan","despensa","compras","prefs"); COMPRA_MEMO = null;
      modalTiendaItem("qa-g", 700); const e = document.querySelector("#ti-granel"); const r = e ? e.dataset.granel : null; cierraModal(); return r; }, x);
    act.control = await prepara({nombre:"Carne QA molida", cat:"Carnes"});
    cs.push(chk("control: carne molida (congelador 3–4 meses según la tabla FDA de la app), consumo anotado, espacio y presupuesto → se recomienda", act.control==="si", act.control));
    for(const [nom, x] of [["pan SIN plazo de congelador en la tabla", {nombre:"Pan QA amasado", cat:"Pan"}], ["fecha del precio INVÁLIDA (2027-02-30)", {nombre:"Carne QA molida", cat:"Carnes", fecha:"2027-02-30"}],
      ["fecha del precio FUTURA (2027-06-01)", {nombre:"Carne QA molida", cat:"Carnes", fecha:"2027-06-01"}], ["consumo anotado ambiguo («100abc»)", {nombre:"Carne QA molida", cat:"Carnes", consumo:"100abc"}],
      ["consumo anotado booleano (true)", {nombre:"Carne QA molida", cat:"Carnes", consumo:true}]]){
      await paso(cs, `R5-15 · ${nom}: el envase grande no se recomienda`, async ()=>{ const r = await prepara(x); act[nom] = r; return {ok: r!=="si", det: r}; });
    }
    if(errores.length) cs.push(chk("sin errores de página", false, errores.slice(0,3)));
    await ctx.close(); return {checks: cs, actual: act};
  },

  // ───────────── R5-16 · FEC-R6: fechas civiles y cambios de hora de Chile ─────────────
  async "FEC-R6"(nav, base){
    const cs = [], act = {};
    // instantes alrededor de los cambios de hora de 2027 (fin: 3–4 abr; inicio: 4–5 sep); esperado con Intl de Node (ICU), no con la app
    const INST = ["2027-04-04T02:30:00Z", "2027-04-04T03:30:00Z", "2027-04-04T04:30:00Z", "2027-09-05T03:30:00Z", "2027-09-05T04:30:00Z", "2027-09-05T05:30:00Z"];
    const ver = [];
    for(const t of INST){ const {ctx, pag} = await abre(nav, base, {tz:"UTC", reloj:t});
      const r = await pag.evaluate(()=>({hoy: hoyISO(), lunes: lunesISO(hoyISO())})); ver.push({t, app: r, esperado: {hoy: zonaCL(t), lunes: lunesN(zonaCL(t))}}); await ctx.close(); }
    act.inst = ver;
    cs.push(chk("R5-16 · equipo en UTC, cambios de hora de Chile 2027: la fecha de la app (Santiago) y su lunes coinciden con Intl de Node en los 6 instantes", ver.every(v=>v.app.hoy===v.esperado.hoy && v.app.lunes===v.esperado.lunes), ver));
    { const {ctx, pag, errores} = await abre(nav, base, {tz:"UTC", reloj:"2027-04-04T03:30:00Z"});   // sábado 3 abr 23:30 en Chile
      await paso(cs, "R5-16 · sumar días cruzando el cambio de hora (abr y sep) da la fecha civil correcta (esperado calculado en UTC puro)", async ()=>{
        const casos = [["2027-04-03", 1], ["2027-09-04", 1], ["2027-04-01", 30], ["2027-08-30", 7], ["2027-03-29", 6]];
        act.suma = await pag.evaluate(c=>c.map(([f,d])=>F3.sumaDias(f, d)), casos);
        return {ok: casos.every(([f,d],i)=>act.suma[i]===sumaDiasN(f, d)), det: act.suma}; });
      await paso(cs, "R5-16 · marcar una compra el sábado 3 abr 23:30 (Chile) la deja con fecha contable 2027-04-03 y en la semana del 29 mar; meses después sigue igual", async ()=>{
        await pag.evaluate(()=>{ __semana20(); FECHA = hoyISO(); guardar("prefs","plan"); COMPRA_MEMO = null; SUBVISTA = null; ir("compras"); render(); });
        await clic(pag, '#vista [data-marca="qa-k"]'); await pag.waitForTimeout(60);
        const a = await pag.evaluate(()=>{ const c = compromisoAbierto("qa-k"); return c ? c.fecha : null; });
        await pag.clock.setSystemTime(new Date("2027-06-15T15:00:00Z")); await recarga(pag);
        const b = await pag.evaluate(()=>{ const c = compromisoAbierto("qa-k"); FECHA = "2027-04-03"; COMPRA_MEMO = null; const f = finanzasSemana(); FECHA = hoyISO(); COMPRA_MEMO = null; const g = finanzasSemana();
          return {fecha: c ? c.fecha : null, lunes: f.lunes, cuentaAbril: f.marcadoSinPago, cuentaJunio: g.marcadoSinPago, hoy: hoyISO()}; });
        act.contable = {a, b};
        return {ok: a==="2027-04-03" && b.fecha==="2027-04-03" && b.lunes==="2027-03-29" && b.cuentaAbril>0 && !(b.cuentaJunio>0), det: act.contable}; });
      await paso(cs, "R5-16 · presupuesto mensual de abril (30 días) y marzo (31): días civiles del mes correctos", async ()=>{
        const r = await pag.evaluate(()=>[F3.mesCivil(2027, 4), F3.mesCivil(2027, 3), F3.mesCivil(2027, 9)].map(x=>({ini:x.ini, fin:x.fin, dias: Array.isArray(x.dias) ? x.dias.length : x.dias})));
        const dias = x => x && (typeof x.dias==="number" ? x.dias : (Date.parse(x.fin+"T12:00:00Z") - Date.parse(x.ini+"T12:00:00Z"))/864e5 + 1);
        act.mes = r; return {ok: dias(r[0])===30 && dias(r[1])===31 && dias(r[2])===30, det: r}; });
      if(errores.length) cs.push(chk("sin errores de página", false, errores.slice(0,3)));
      await ctx.close(); }
    return {checks: cs, actual: act};
  },

  // ───────────── R5-17 · A11Y-R6: zoom, teclado completo, foco visible, árbol de accesibilidad, dispositivos ─────────────
  async "A11Y-R6"(nav, base){
    const cs = [], act = {};
    const VISTAS = [["hoy","hoy"], ["semana","semana"], ["compras","compras"], ["presupuesto","presupuesto"], ["perfil","perfil"], ["despensa","despensa"]];
    const prepara = pag => pag.evaluate(()=>{ __semana20(); S.prefs.presupuesto = 40000; guardar("alimentos","precios","recetas","plan","prefs","compras"); COMPRA_MEMO = null; });
    const ve = (pag, v) => pag.evaluate(v=>{ cierraModal(); SUBVISTA = null; ir(v); render(); window.scrollTo(0,0); }, v);
    // (1) zoom 400 % de una ventana de 1280 px = 320 px CSS con densidad 4 (lo que hace Chromium al hacer zoom); y 200 % de 1280 = 640 px
    for(const [nom, vp, dsf] of [["zoom 400 % (1280 px → 320 px CSS, densidad 4)", {width:320, height:400}, 4], ["zoom 200 % (1280 px → 640 px CSS, densidad 2)", {width:640, height:400}, 2]]){
      const {ctx, pag, errores} = await abre(nav, base, {vp, dsf}); await prepara(pag); const malos = [];
      for(const [v] of VISTAS){ await ve(pag, v); const d = await pag.evaluate(()=>document.scrollingElement.scrollWidth - innerWidth); if(d > 1) malos.push({v, desborde: d}); }
      cs.push(chk(`${nom}: ninguna de las 6 vistas principales necesita desplazamiento lateral`, !malos.length, malos)); if(errores.length) cs.push(chk(`${nom}: sin errores`, false, errores.slice(0,3))); await ctx.close();
    }
    cs.push(chk("zoom con Ctrl + en un navegador con ventana (no automatizable sin interfaz)", null, "NOT_RUN: Chromium sin interfaz no tiene el zoom de la ventana; se usó el equivalente (ancho CSS y densidad)"));
    // (2) teclado completo y foco visible
    { const {ctx, pag, errores} = await abre(nav, base, {vp:{width:390, height:844}}); await prepara(pag);
      const res = [];
      for(const [v] of VISTAS){ await ve(pag, v); await pag.evaluate(()=>{ if(document.activeElement) document.activeElement.blur(); });
        const todos = await pag.evaluate(()=>{ const sel = 'a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
          let i = 0; return [...document.querySelectorAll(sel)].filter(e=>{ const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width>0 && r.height>0 && s.visibility!=="hidden" && !e.closest("[inert],[hidden]"); })
            .map(e=>{ if(!e.dataset.qaK) e.dataset.qaK = "k" + (++i); return e.dataset.qaK; }); });
        const vistos = new Set(), sinFoco = []; let vueltas = 0;
        for(let i=0; i<todos.length + 30 && i<500; i++){ await pag.keyboard.press("Tab");
          const r = await pag.evaluate(()=>{ const e = document.activeElement; if(!e || e===document.body) return null; const s = getComputedStyle(e);
            const visible = (s.outlineStyle!=="none" && parseFloat(s.outlineWidth)>0) || (s.boxShadow && s.boxShadow!=="none");
            return {k: e.dataset.qaK || null, visible, tag: e.tagName, txt: (e.textContent||e.value||"").trim().slice(0,30)}; });
          if(!r) continue; if(r.k && vistos.has(r.k)){ vueltas++; if(vueltas > 2) break; continue; }
          if(r.k) vistos.add(r.k); if(!r.visible) sinFoco.push(r); }
        const noAlcanzados = todos.filter(k=>!vistos.has(k));
        const nombres = noAlcanzados.length ? await pag.evaluate(ks=>ks.slice(0,5).map(k=>{ const e = document.querySelector(`[data-qa-k="${k}"]`); return e ? e.outerHTML.slice(0,100) : k; }), noAlcanzados) : [];
        res.push({v, total: todos.length, alcanzados: vistos.size, noAlcanzados: nombres, sinFocoVisible: sinFoco.slice(0,5), nSinFoco: sinFoco.length});
      }
      act.teclado = res;
      cs.push(chk("teclado completo: en las 6 vistas, Tab alcanza TODOS los controles visibles (botones, enlaces, campos)", res.every(r=>!r.noAlcanzados.length), res.map(r=>({v:r.v, total:r.total, alcanzados:r.alcanzados, no:r.noAlcanzados}))));
      cs.push(chk("foco visible: cada control enfocado con Tab muestra un contorno o sombra (estilo calculado del navegador)", res.every(r=>r.nSinFoco===0), res.map(r=>({v:r.v, n:r.nSinFoco, ej:r.sinFocoVisible}))));
      // (3) árbol de accesibilidad real de Chromium (CDP): controles sin nombre y regiones
      const cdp = await ctx.newCDPSession(pag); const arbol = [];
      for(const [v] of VISTAS){ await ve(pag, v); const {nodes} = await cdp.send("Accessibility.getFullAXTree");
        const roles = ["button","link","textbox","combobox","checkbox","radio","switch","slider","spinbutton","tab","menuitem","searchbox","listbox"];
        const sin = nodes.filter(n=>!n.ignored && roles.includes(n.role && n.role.value) && !(n.name && String(n.name.value||"").trim())).map(n=>n.role.value);
        const hay = r => nodes.some(n=>!n.ignored && n.role && n.role.value===r);
        arbol.push({v, sinNombre: sin.length, ejemplos: sin.slice(0,5), main: hay("main"), nav: hay("navigation")}); }
      act.arbol = arbol;
      cs.push(chk("árbol de accesibilidad (Chromium, CDP): ningún control sin nombre accesible y hay región principal y navegación en las 6 vistas", arbol.every(a=>a.sinNombre===0 && a.main && a.nav), arbol));
      if(errores.length) cs.push(chk("teclado: sin errores de página", false, errores.slice(0,3)));
      await ctx.close(); }
    // (4) dispositivo compatible emulado (Android Chrome, Pixel 7) y los no disponibles
    { const pixel = (require("playwright").devices||{})["Pixel 7"];
      if(!pixel) cs.push(chk("Android Chrome emulado (Pixel 7)", null, "NOT_RUN: la descripción del dispositivo no está en esta versión de Playwright"));
      else { const ctx = await nav.newContext({...pixel, timezoneId:"America/Santiago", locale:"es-CL", serviceWorkers:"block"}); const pag = await ctx.newPage(); const errores = []; pag.on("pageerror", e=>errores.push(e.message));
        const r = new Date(RELOJ); await pag.clock.install({time:r}); await pag.clock.pauseAt(r); await pag.clock.resume();
        await ctx.addInitScript(()=>{ if(!localStorage.getItem("ma_prefs")) localStorage.setItem("ma_prefs", JSON.stringify({bienvenida:{hecho:true}})); });
        await pag.goto(base + HTML); await pag.waitForFunction(()=>typeof S!=="undefined" && typeof render==="function"); await pag.addScriptTag({content: AYUDA}); await prepara(pag);
        const malos = []; for(const [v] of VISTAS){ await ve(pag, v); const d = await pag.evaluate(()=>document.scrollingElement.scrollWidth - innerWidth); if(d > 1) malos.push({v, d}); }
        cs.push(chk("Android Chrome EMULADO (Pixel 7, táctil, densidad 2,6): sin desplazamiento lateral en las 6 vistas (emulación, no un teléfono real)", !malos.length && !errores.length, {malos, errores: errores.slice(0,3)})); await ctx.close(); } }
    cs.push(chk("Safari de iPhone (WebKit)", null, "BLOCKED: WebKit no está instalado en este entorno (solo Chromium)"));
    cs.push(chk("lector de pantalla real (VoiceOver / TalkBack / NVDA) y teléfonos reales", null, "BLOCKED: no hay lector de pantalla ni dispositivos reales en este entorno"));
    return {checks: cs, actual: act};
  },

  // ───────────── R5-18 · IND-R6: esperados calculados FUERA de la app (Node) a partir de los datos crudos ─────────────
  async "IND-R6"(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = [], act = {};
    // datos crudos (escritos aquí): 1 adulto; 7 almuerzos de 140 g de un alimento de 360 kcal y 12 g de proteína por 100 g; envase de 1 kg a $20.000
    const AL = {kcal:360, prot:12}, G = 140, PRECIO = 20000, ENV = 1000;
    const GASTOS = [{monto:10000, fecha:"2027-01-04"}, {monto:7000, fecha:"2027-01-06"}, {monto:3000, fecha:"2027-01-05", anulado:true}, {monto:5000, fecha:"2026-12-31"}];
    await pag.evaluate(gs=>{ __semana20(); S.prefs.presupuesto = 100000; S.prefs.gastos = []; gs.forEach((g,i)=>{ registraGasto({fecha:g.fecha, tienda:"QA", monto:g.monto, origen:"manual", ref:"qa-ind-"+i}); if(g.anulado) anulaGasto(gastos().at(-1).id, true); });
      guardar("prefs"); COMPRA_MEMO = null; }, GASTOS);
    const crudo = await pag.evaluate(()=>JSON.parse(JSON.stringify({alimentos: S.alimentos.filter(a=>a.id==="qa-k"), recetas: S.recetas.filter(r=>r.id==="qa-rk"), plan: S.plan, franjas: S.prefs.franjas})));
    // nutrición en Node
    const kcalN = [], protN = [];
    for(let d=0; d<7; d++){ let k = 0, p = 0; for(const f of crudo.franjas){ const s = crudo.plan[d+"|"+f]; if(!s) continue; const r = crudo.recetas.find(x=>x.id===s.rec);
      for(const i of r.ing){ const a = crudo.alimentos.find(x=>x.id===i.alim); k += i.g*a.kcal/100*(s.porciones/r.porciones); p += i.g*a.prot/100*(s.porciones/r.porciones); } } kcalN.push(k); protN.push(p); }
    await paso(cs, `nutrición: kcal y proteína por día calculadas en Node (${G} g × ${AL.kcal}/100 = ${G*AL.kcal/100} kcal; ${G*AL.prot/100} g) = las de la app`, async ()=>{
      const r = await pag.evaluate(()=>resumenVivo(null).porDia.map(x=>({k:x.k, p:x.p}))); act.nut = {app: r, node: kcalN.map((k,i)=>({k, p: protN[i]}))};
      return {ok: r.length===7 && r.every((x,i)=>Math.abs(x.k - kcalN[i])<0.5 && Math.abs(x.p - protN[i])<0.05) && Math.abs(kcalN[0] - G*AL.kcal/100)<1e-9, det: act.nut}; });
    // dinero en Node: semana del lunes 2027-01-04
    const lunes = "2027-01-04", dom = sumaDiasN(lunes, 6);
    const pagadoN = GASTOS.filter(g=>!g.anulado && g.fecha>=lunes && g.fecha<=dom).reduce((a,g)=>a+g.monto, 0), pendienteN = Math.ceil(7*G/ENV)*PRECIO;
    await paso(cs, `dinero: pagado de la semana = ${pagadoN} (sin el anulado ni el de otra semana) y compra pendiente = ${Math.ceil(7*G/ENV)} envase × ${PRECIO} = ${pendienteN}, calculados en Node = lo que muestra Compras (desglose)`, async ()=>{
      const r = await pag.evaluate(()=>{ SUBVISTA = null; ir("compras"); render(); const f = document.querySelector("#vista .desglose[data-fin-estado]"); return f ? {pagado: Number(f.dataset.finPagado), pendiente: Number(f.dataset.finPendiente)} : null; });
      act.din = {app: r, node: {pagado: pagadoN, pendiente: pendienteN}}; return {ok: !!r && r.pagado===pagadoN && r.pendiente===pendienteN, det: act.din}; });
    // inventario en Node: lote de 1.000 g, se cocina 300 g y luego 400 g
    await paso(cs, "inventario: lote de 1.000 g − 300 g − 400 g = 300 g (Node) = lo que queda en la despensa de la app", async ()=>{
      const r = await pag.evaluate(()=>{ __alim({id:"qa-inv", nombre:"Lentejas QA", cat:"Legumbres", kcal:350, prot:24}); S.despensa = [{id:"L-ind", alim:"qa-inv", nombre:"Lentejas QA", cantidad:1000, unidad:"g", verificado:true, compra:"2027-01-01"}];
        descuentaReceta({ing:[{alim:"qa-inv", g:300}]}, 1); descuentaReceta({ing:[{alim:"qa-inv", g:400}]}, 1); return S.despensa.find(x=>x.id==="L-ind").cantidad; });
      act.inv = {app: r, node: 1000 - 300 - 400}; return {ok: r===act.inv.node, det: act.inv}; });
    if(errores.length) cs.push(chk("sin errores de página", false, errores.slice(0,3)));
    await ctx.close(); return {checks: cs, actual: act};
  },
};

const nav = await chromium.launch();
const srv = await servidor(); const base = `http://127.0.0.1:${srv.address().port}`;
const salida = [];
for(const [id, fn] of Object.entries(PRUEBAS)){
  if(SOLO.length && !SOLO.includes(id)) continue;
  const t0 = Date.now(); let r, reloj;
  const tope = new Promise((_, no)=>{ reloj = setTimeout(()=>no(new Error("tiempo agotado (420 s): la prueba no terminó")), 420000); });
  try{ r = await Promise.race([fn(nav, base), tope]); }catch(e){ r = {checks: [chk("ejecución", false, String(e).slice(0, 1500))], actual: null}; for(const c of nav.contexts()) await c.close().catch(()=>{}); }
  finally{ clearTimeout(reloj); }
  const st = estado(r.checks);
  salida.push({id, status: st, checks: r.checks, actual: r.actual, ms: Date.now()-t0});
  console.log(id.padEnd(10), st.padEnd(8), `${r.checks.filter(c=>c.ok===true).length}/${r.checks.length}`, r.checks.filter(c=>c.ok!==true).map(c=>c.nombre.slice(0, 80)).join(" · ").slice(0, 400));
}
await nav.close(); srv.close();
const resumen = salida.reduce((a,x)=>(a[x.status]=(a[x.status]||0)+1, a), {});
const comp = salida.flatMap(x=>x.checks).reduce((a,c)=>{ const k = c.ok===true ? "PASS" : c.ok===false ? "FAIL" : /^BLOCKED/.test(String(c.detalle)) ? "BLOCKED" : "NOT_RUN"; a[k]=(a[k]||0)+1; a.total++; return a; }, {total:0});
fs.writeFileSync(SALIDA, JSON.stringify({ronda: 6, auditoria: "5.ª auditoría independiente del PR #4 (ced9c81), R5-01 a R5-19", app: path.relative(RAIZ, APP) || APP, html_sha: HTML_SHA, base_commit: COMMIT, html_igual_a_commit: HTML_IGUAL,
  snapshot_id: SNAPSHOT_ID, reloj: RELOJ, zona: "America/Santiago", navegador: "Chromium " + nav.version(), resumen, comprobaciones: comp, pruebas: salida}, null, 1));
console.log(JSON.stringify(resumen), JSON.stringify(comp));
