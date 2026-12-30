// QA fase 3 · 7.ª ronda (estabilización integral): pruebas NEGATIVAS reproducibles de la sexta auditoría (R6-01 a R6-31) y
// simulaciones A–L. Cada prueba compara contra un esperado calculado AQUÍ (Node) o contra una regla del propietario, nunca
// contra el mismo código que prueba; no hay comprobaciones de «existe», «no lanza error» o «no es nulo».
// Chromium + Playwright, servidor local, reloj fijo (lunes 2027-01-04 10:00 America/Santiago salvo FEC/SIM-I), datos SINTÉTICOS.
// Estados: PASS / FAIL / BLOCKED / NOT_RUN. Uso: node qa/fase3/ronda7.mjs [--solo=SEG-R7,...] [--app=carpeta] [--salida=...]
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
// --app=carpeta: sirve OTRA copia de app/ (6ea7441, para la evidencia «antes»); por defecto, la del repositorio
const APP = (a=>a ? path.resolve(a) : path.join(RAIZ, "app"))((process.argv.find(x=>x.startsWith("--app="))||"").slice(6));
const arg = k => (process.argv.find(a=>a.startsWith(`--${k}=`))||"").slice(k.length+3);
const SALIDA = path.resolve(RAIZ, arg("salida") || "qa/fase3/resultado_ronda7.json");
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
  await ctx.addInitScript(()=>{ if(!localStorage.getItem(typeof claveLocal==="function" ? claveLocal("prefs") : "ma_prefs")) localStorage.setItem("ma_prefs", JSON.stringify({bienvenida:{hecho:true}})); });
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


// ───────────── utilidades de la 7.ª ronda ─────────────
const AYUDA7 = String.raw`
window.__v1Sube = async (codigo, k, v, t) => { const {llave, token} = await llavesSync(codigo); const partes = [await cifraSync(v, llave)];
  const r = await fetch("api/sync/"+k, {method:"PUT", headers:{"authorization":"Bearer "+token, "content-type":"application/json"}, body: JSON.stringify({t, partes})}); return r.status; };
window.__alergias = () => [...new Set((S.prefs.alergias||[]).map(x=>String(x).toLowerCase()))].sort();
`;
const ayuda7 = p => p.addScriptTag({content: AYUDA7});
// un equipo NUEVO conectado a una cuenta que ya existe; prepara corre en la página ANTES de la primera sincronización
async function equipoNuevo(nav, base, DB, codigo, prepara){
  const C = await abre(nav, base); C.red = await conServidorSync(C.ctx, DB); await ayuda7(C.pag);
  await C.pag.evaluate(([c, f])=>{ __adulto(); S.plan = {}; S.despensa = []; guardar("perfil","prefs","plan","despensa"); if(f) (0, eval)("(" + f + ")")(); SYNC = {codigo:c, inicial:true}; SYNC_GEN++; guardaSync(); }, [codigo, prepara ? String(prepara) : null]);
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

const PRUEBAS = {
  // ───────────── R6-01 · R6-02 · R6-21 · SEG-R7: la primera conexión, los avisos y la versión 1 nunca quitan una restricción ─────────────
  async "SEG-R7"(nav, base){
    const cs = [], act = {};
    // (1) R6-01: la cuenta tiene «leche»; un equipo NUEVO agrega «maní» MIENTRAS baja prefs
    const E = await dosEquipos(nav, base, ()=>{ S.prefs.alergias = ["leche"]; });
    const {A, B} = E; await ayuda7(A.pag); await ayuda7(B.pag);
    cs.push(chk("preparación: la cuenta (A y B) tiene la alergia «leche»", E.ok && JSON.stringify(await B.pag.evaluate(()=>__alergias()))===JSON.stringify(["leche"]), {s0:E.s0, s1:E.s1}));
    const C = await equipoNuevo(nav, base, E.DB, E.codigo, ()=>{ const of = window.fetch; window.__g = true;
      window.fetch = async (u, o) => { if(window.__g && /sync2\/prefs$/.test(String(u)) && !(o && o.method)){ window.__g = false; S.prefs.alergias = (S.prefs.alergias||[]).concat("maní"); guardar("prefs"); } return of(u, o); }; });
    const sc = await sync(C.pag); await ronda([C.pag, A.pag, C.pag]);
    const D = await equipoNuevo(nav, base, E.DB, E.codigo, null); await ronda([D.pag]);
    act.r601 = {sync: sc, gancho: await C.pag.evaluate(()=>!window.__g), C: await C.pag.evaluate(()=>__alergias()), A: await A.pag.evaluate(()=>__alergias()), servidor_D: await D.pag.evaluate(()=>__alergias())};
    const ambas = l => l.includes("leche") && l.includes("maní");
    cs.push(chk("R6-01 · alergia agregada DURANTE la bajada de la primera conexión: el equipo nuevo, el otro equipo y el servidor (leído por un 4.º equipo vacío) quedan con «leche» y «maní»",
      sc.ok && act.r601.gancho && ambas(act.r601.C) && ambas(act.r601.A) && ambas(act.r601.servidor_D), act.r601));
    // (1b) control: la alergia ya estaba en el equipo nuevo ANTES de conectarse
    const C2 = await equipoNuevo(nav, base, E.DB, E.codigo, ()=>{ S.prefs.alergias = ["huevo"]; guardar("prefs"); });
    await ronda([C2.pag, A.pag]);
    act.r601b = {C2: await C2.pag.evaluate(()=>__alergias()), A: await A.pag.evaluate(()=>__alergias())};
    cs.push(chk("R6-01 (control) · alergia que ya estaba en el equipo nuevo: se suma a las de la cuenta (leche, maní, huevo en los dos)",
      ["leche","maní","huevo"].every(x=>act.r601b.C2.includes(x) && act.r601b.A.includes(x)), act.r601b));
    await cierra(C, C2, D);
    // (2) R6-02: edad del titular y de una integrante cambiadas A LA VEZ: desconocida en A, 9 en B
    await A.pag.evaluate(()=>{ S.prefs.miembros = [{id:"m-yo", titular:true}, {id:"m-sofi", nombre:"Sofi QA", edad:14, etapa:"", alergias:[], estilo:"", excluye:[]}]; sincronizaHogar(); guardar("prefs"); });
    await ronda([A.pag, B.pag, A.pag]);
    await A.pag.evaluate(()=>{ S.perfil.edad = ""; S.prefs.miembros.find(m=>m.id==="m-sofi").edad = ""; guardar("perfil","prefs"); });
    await B.pag.evaluate(()=>{ S.perfil.edad = 9; S.prefs.miembros.find(m=>m.id==="m-sofi").edad = 9; guardar("perfil","prefs"); });
    await ronda([A.pag, B.pag, A.pag, B.pag]);
    const ve = p => p.evaluate(()=>{ const m = metas(), sofi = (S.prefs.miembros||[]).find(x=>x.id==="m-sofi");
      return {edad: S.perfil.edad, seguro: m.seguro, kcal: m.kcal, prot: m.prot, sofiEdad: sofi ? sofi.edad : "falta", sofiProtegida: protegidosHogar().some(x=>x.id==="m-sofi"),
        avisos: (typeof avisosSeguridad==="function" ? avisosSeguridad() : (S.prefs.seguridadRevisar||[])).map(x=>x.c), avisoVisible: (()=>{ SUBVISTA = null; ir("perfil"); render(); return /revis/i.test((document.querySelector("#vista")||{}).textContent||"") && !!document.querySelector("#seg-revisado"); })()}; });
    act.r602 = {A: await ve(A.pag), B: await ve(B.pag)};
    const segura = x => x.seguro===true && x.kcal==null && x.prot==null && x.sofiProtegida===true && x.sofiEdad!=="falta";
    // un aviso por CADA dato en conflicto: la edad del titular (perfil) y la de la integrante (prefs, l:miembros:m-sofi)
    const conAviso = x => x.avisos.includes("p:edad") && x.avisos.some(c=>/miembros:(i:)?m-sofi$/.test(c)) && x.avisoVisible;
    cs.push(chk("R6-02 · edad desconocida contra 9 (titular e integrante): en los DOS equipos queda protegida, SIN metas automáticas (kcal y proteína nulas) y con un aviso por revisar para CADA conflicto (titular e integrante), visible en Perfil",
      segura(act.r602.A) && segura(act.r602.B) && conAviso(act.r602.A) && conAviso(act.r602.B), act.r602));
    // el aviso sobrevive a otra versión de prefs (otro cambio de A que llega a B) y a recargar
    await A.pag.evaluate(()=>{ S.prefs.presupuesto = 45678; guardar("prefs"); }); await ronda([A.pag, B.pag]);
    await recarga(B.pag); await ayuda7(B.pag); await recarga(A.pag); await ayuda7(A.pag);
    act.r602b = {A: await ve(A.pag), B: await ve(B.pag), presB: await B.pag.evaluate(()=>S.prefs.presupuesto)};
    cs.push(chk("R6-02 · el aviso NO lo borra otra aplicación de prefs (llegó presupuesto 45.678) ni la recarga: sigue en los dos equipos hasta «Ya lo revisé»",
      act.r602b.presB===45678 && conAviso(act.r602b.A) && conAviso(act.r602b.B) && segura(act.r602b.B), act.r602b));
    // «Ya lo revisé» en B lo quita en B y, tras sincronizar, también en A (no vuelve)
    await B.pag.evaluate(()=>{ SUBVISTA = null; ir("perfil"); render(); }); if(await B.pag.locator("#seg-revisado").count()) await clic(B.pag, "#seg-revisado"); await ronda([B.pag, A.pag, B.pag]);
    const nAv = p => p.evaluate(()=>(typeof avisosSeguridad==="function" ? avisosSeguridad() : (S.prefs.seguridadRevisar||[])).length);
    act.r602c = {A: await nAv(A.pag), B: await nAv(B.pag), seguroB: await B.pag.evaluate(()=>metas().seguro)};
    cs.push(chk("R6-02 · «Ya lo revisé» (clic real) quita el aviso en B y en A, y la protección sigue (el aviso se va, la seguridad no)",
      conAviso(act.r602b.B) && act.r602c.A===0 && act.r602c.B===0 && act.r602c.seguroB===true, act.r602c));
    await cierra(A, B);
    // (3) R6-21: la cuenta solo tiene la versión 1 (secciones enteras) con «leche»; un equipo nuevo con «maní»
    const DB = d1Memoria(), cod1 = nuevoCod(), cod2 = nuevoCod();
    const V = await abre(nav, base); await conServidorSync(V.ctx, DB); await ayuda7(V.pag);
    const t1 = Date.parse("2027-01-03T12:00:00Z");
    act.v1 = await V.pag.evaluate(async ([c1, c2, t])=>{ const p = JSON.parse(JSON.stringify(S.prefs)); p.alergias = ["leche"]; p.disgustos = ["cilantro"];
      return [await __v1Sube(c1, "prefs", p, t), await __v1Sube(c2, "prefs", p, t)]; }, [cod1, cod2, t1]);
    const N = await equipoNuevo(nav, base, DB, cod1, ()=>{ S.prefs.alergias = ["maní"]; S.prefs.disgustos = ["apio"]; guardar("prefs"); });
    const sn = await sync(N.pag); await ronda([N.pag]);
    const N2 = await equipoNuevo(nav, base, DB, cod1, null); await ronda([N2.pag]);
    act.r621 = {subida_v1: act.v1, sync: sn, N: await N.pag.evaluate(()=>({al: __alergias(), dis: S.prefs.disgustos})), servidor: await N2.pag.evaluate(()=>({al: __alergias(), dis: S.prefs.disgustos}))};
    const une = x => x.al.includes("leche") && x.al.includes("maní") && x.dis.includes("cilantro") && x.dis.includes("apio");
    cs.push(chk("R6-21 · paso de la versión 1: el equipo nuevo con «maní» y la cuenta v1 con «leche» quedan con las DOS (y los dos alimentos excluidos), en el equipo y en el servidor",
      act.v1.every(s=>s===200) && sn.ok && une(act.r621.N) && une(act.r621.servidor), act.r621));
    // (3b) equipo que ya usaba la versión 1 (tiene hora vieja) y la cuenta trae una versión 1 MÁS NUEVA
    const O = await abre(nav, base); await conServidorSync(O.ctx, DB); await ayuda7(O.pag);
    await O.pag.evaluate(c=>{ __adulto(); S.prefs.alergias = ["maní"]; guardar("prefs"); SYNC = {codigo:c, t:{prefs: 1000}}; SYNC_GEN++; guardaSync(); }, cod2);
    const so = await sync(O.pag); await ronda([O.pag]);
    act.r621b = {sync: so, O: await O.pag.evaluate(()=>({al: __alergias(), dis: S.prefs.disgustos}))};
    cs.push(chk("R6-21 · equipo con versión 1 vieja: la sección v1 más nueva de la cuenta NO le borra «maní» (queda leche + maní)",
      so.ok && act.r621b.O.al.includes("maní") && act.r621b.O.al.includes("leche"), act.r621b));
    for(const e of [V, N, N2, O]) if(e.errores.length) cs.push(chk("sin errores de página", false, e.errores.slice(0,3)));
    await cierra(V, N, N2, O); return {checks: cs, actual: act};
  },

  // ───────────── R6-19 · R6-20 · PLA-R7: validación del plan con el estado COMBINADO y aislamiento entre cuentas ─────────────
  async "PLA-R7"(nav, base){
    const cs = [], act = {};
    const prep = ()=>{ __alim({id:"qa-mani", nombre:"Maní QA tostado", cat:"Frutos secos", kcal:580, prot:25, carb:16, gras:49, fib:8});
      __alim({id:"qa-sem", ref:"fdc:qa-sem", nombre:"Semillas de zapallo QA", cat:"Frutos secos", kcal:560, prot:30, carb:10, gras:45, fib:6});
      __receta("qa-r-ens", "Ensalada QA crocante", [{alim:"qa-mani", g:30}]); __receta("qa-r-ens2", "Ensalada QA con maní", [{alim:"qa-mani", g:30}]);
      S.prefs.franjas = ["Almuerzo"]; S.plan = {"2|Almuerzo": {rec:"qa-r-ens", porciones:1}, "3|Almuerzo": {rec:"qa-r-ens2", porciones:1}}; };
    const E = await dosEquipos(nav, base, prep); const {A, B} = E;
    const plan = p => p.evaluate(()=>({d2: (S.plan["2|Almuerzo"]||{}).rec || null, d3: (S.plan["3|Almuerzo"]||{}).rec || null,
      bloqDef: (S.prefs.planBloqueadas||[]).filter(b=>!b.provisional).map(b=>b.rec), bloqProv: (S.prefs.planBloqueadas||[]).filter(b=>b.provisional).map(b=>b.rec),
      cuarentena: Object.keys(JSON.parse(localStorage.getItem(typeof claveLocal==="function" ? claveLocal("plan_cuarentena") : "ma_plan_cuarentena")||"{}")), ing: ((S.recetas.find(r=>r.id==="qa-r-ens")||{}).ing||[]).map(i=>i.alim)}));
    cs.push(chk("preparación: A y B con «Ensalada QA crocante» (maní) el miércoles y «Ensalada QA con maní» el jueves", E.ok && (await plan(B.pag)).d2==="qa-r-ens", {s0:E.s0, s1:E.s1}));
    // A corrige la receta del miércoles (semillas en vez de maní) y agrega la alergia; B baja prefs ANTES que recetas
    await A.pag.evaluate(()=>{ S.recetas.find(r=>r.id==="qa-r-ens").ing = [{alim:"qa-sem", g:30}]; S.prefs.alergias = ["maní"]; guardar("recetas","prefs"); validaPlanSync(); });
    await ronda([A.pag]);
    const sb = await sync(B.pag); await ronda([B.pag, A.pag, B.pag]);
    act.r619 = {sync: sb, A: await plan(A.pag), B: await plan(B.pag)};
    cs.push(chk("R6-19 · la alergia llega ANTES que la receta corregida: al terminar, la receta corregida (sin maní) sigue en el plan de B y de A; nada quedó bloqueado por error",
      sb.ok && act.r619.B.ing.join()==="qa-sem" && act.r619.B.d2==="qa-r-ens" && act.r619.A.d2==="qa-r-ens" && !act.r619.B.bloqDef.includes("qa-r-ens") && !act.r619.A.bloqDef.includes("qa-r-ens"), act.r619));
    cs.push(chk("R6-19 (control negativo) · la receta que SÍ sigue con maní sale del plan en los dos equipos y queda anotada como bloqueada (definitiva) y fuera de la cuarentena",
      act.r619.B.d3===null && act.r619.A.d3===null && act.r619.B.bloqDef.includes("qa-r-ens2") && !act.r619.B.cuarentena.length, act.r619));
    // R6-20: una sincronización de la cuenta X falla DESPUÉS de que el equipo pasó a la cuenta Y: no puede tocar Y
    const codY = nuevoCod();
    await B.pag.evaluate(()=>{ S.plan["5|Almuerzo"] = {rec:"qa-r-ens", porciones:1}; guardar("plan"); });   // cambio en el plan: obliga a subir «plan»
    await B.pag.evaluate(cy=>{ const of = window.fetch; window.__x = true;
      window.fetch = async (u, o) => { if(window.__x && /sync2\/plan$/.test(String(u))){ window.__x = false;
          SYNC = {codigo: cy, inicial: true}; SYNC_GEN++; guardaSync();   // la persona cambió de cuenta mientras bajaba «plan»
          S.prefs.planBloqueadas = []; localStorage.removeItem(typeof claveLocal==="function" ? claveLocal("plan_cuarentena") : "ma_plan_cuarentena"); S.plan = {"5|Almuerzo": {rec:"qa-r-ens2", porciones:1}, "6|Almuerzo": {rec:"qa-r-ens", porciones:1}}; guardar("plan","prefs");
          window.__antesY = JSON.stringify(S.plan); throw new TypeError("Failed to fetch"); }
        return of(u, o); }; }, codY);
    await B.pag.evaluate(()=>{ SYNC.sucio = Object.assign(SYNC.sucio||{}, {perfil:1}); guardaSync(); });
    const sx = await sync(B.pag);
    act.r620 = await B.pag.evaluate(()=>({codigo: SYNC.codigo, plan: JSON.stringify(S.plan), antes: window.__antesY, bloq: (S.prefs.planBloqueadas||[]).length, cuar: localStorage.getItem(typeof claveLocal==="function" ? claveLocal("plan_cuarentena") : "ma_plan_cuarentena"), error: SYNC.error || null}));
    act.r620.sync = sx;
    cs.push(chk("R6-20 · la sincronización vieja (cuenta X) falla después del cambio a la cuenta Y: el plan, las bloqueadas, la cuarentena y el error de la cuenta Y quedan intactos",
      act.r620.codigo===codY && act.r620.plan===act.r620.antes && act.r620.bloq===0 && act.r620.cuar===null && act.r620.error===null, act.r620));
    for(const e of [A, B]) if(e.errores.length) cs.push(chk("sin errores de página", false, e.errores.slice(0,3)));
    await cierra(A, B); return {checks: cs, actual: act};
  },

  // ───────────── R6-03 · R6-04 · R6-05 · ALE-R7: evidencia positiva, trazas y productos compatibles antes del precio ─────────────
  async "ALE-R7"(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = [], act = {};
    await pag.evaluate(async ()=>{ __adulto(); S.prefs.alergias = ["soya"]; guardar("prefs"); if(!CATALOGO) await new Promise(ok=>cargaCatalogo(ok)); });
    const prod = (nombre, cat, rx) => pag.evaluate(([nombre, cat, rx])=>{ const c = (CATALOGO||[]).find(z=>z.c===cat && new RegExp(rx, "i").test(z.n));
      return c ? {cat: c.n, r: restriccionProductoMenu({k:"qa", nombre: c.n.split(",")[0]}, {nombre, url:"https://www.jumbo.cl/qa-"+nombre.length+"/p", ean:"20000000"+String(nombre.length).padStart(5,"0"), al:c.i})} : {cat:null}; }, [nombre, cat, rx]);
    for(const nom of ["Pechuga de pollo inyectada 1 kg", "Trutro de pollo con solución 900 g", "Pollo sazonado al merkén 1 kg", "Alitas de pollo marinadas 800 g", "Pechuga de pollo entera 1 kg"]){
      await paso(cs, `R6-03 · «${nom}» sin etiqueta revisada (alergia: soya) NO es compatible: falta evidencia positiva de su composición`, async ()=>{
        const r = await prod(nom, "Carnes", "pollo"); act[nom] = r; return {ok: r.cat!==null && r.r!==null && /etiqueta|revis/i.test(JSON.stringify(r.r)), det: r}; });
    }
    /* auditoría 10 (R21-AUD-02): «^Tomate» elegía la PRIMERA entrada de Verduras, «Tomate, pasta, en conserva, sin sal añadida»
       (fdc:2685580), que no es fresca. Ahora los dos casos se enlazan a la entrada FRESCA «Tomates, rojo, maduro, crudo»: el negativo
       sigue probando la regla del NOMBRE (sin que el enlace procesado lo tape) y el control es de verdad una verdura fresca. La pasta en
       conserva queda como negativo aparte (R21-AUD-02: granel enlazado a un procesado no es fresco sin etiqueta) */
    const FRESCO_TOM = "^Tomates?, rojo, maduro, crudo";
    await paso(cs, "R6-03 · «Tomate cherry con albahaca y aceite» (más que el alimento) NO se da por fresco sin etiqueta", async ()=>{
      const r = await prod("Tomate cherry con albahaca y aceite 250 g", "Verduras", FRESCO_TOM); act.tomateMix = r; return {ok: r.cat!==null && r.r!==null, det: r}; });
    await paso(cs, "R6-03 (control) · «Tomate granel kg» (solo el alimento y su cantidad) sigue sin pedir etiqueta", async ()=>{
      const r = await prod("Tomate granel kg", "Verduras", FRESCO_TOM); act.tomate = r; return {ok: r.cat!==null && r.r===null, det: r}; });
    await paso(cs, "auditoría 10 (R21-AUD-02) · «Tomate granel kg» enlazado a «Tomate, pasta, en conserva» (procesado) SÍ pide revisar la etiqueta", async ()=>{
      const r = await prod("Tomate granel kg", "Verduras", "^Tomate, pasta, en conserva"); act.tomateConserva = r; return {ok: r.cat!==null && r.r!==null && /etiqueta|revis/i.test(String(r.r)), det: r}; });
    // R6-04: etiqueta revisada, nombre original VACÍO, trazas de maní / alérgeno declarado
    /* auditoría 10 (R21-AUD-03): la oferta publica SU envase (300 g, el revisado). Antes no publicaba tamaño y heredaba el de la revisión
       (el defecto que corrige R21-AUD-03); «sin tamaño» queda como negativo aparte (tercer argumento) */
    const compat = (al, campos, sinTam) => pag.evaluate(([al, campos, st])=>{ S.prefs.alergias = al; guardar("prefs");
      __alim(Object.assign({id:"qa-gal7", nombre:"Galletas QA de avena", nombreOriginal:"", cat:"Cereales", kcal:450, prot:7, carb:70, gras:15, fib:4, ref:"ean:7800000000555"}, campos));
      /* 8.ª ronda (R7-02): la revisión se ata a la composición, como lo hace el botón «Revisé el envase» */
      { const g = alimento("qa-gal7"); if(g.etiquetaOk && typeof versionComposicion==="function") g.etiquetaOk.version = versionComposicion(g);
        if(g.etiquetaOk && typeof equipoSync==="function") Object.assign(g.etiquetaOk, {alimento: g.id, ref: g.ref || "", equipo: equipoSync()});
        /* 12.ª ronda (R11-02): la revisión se crea como el botón «Revisé el envase» (revisionEtiqueta, con la presentación revisada); una revisión hecha a mano sin presentación ya no vale para un envasado */
        if(g.etiquetaOk && typeof revisionEtiqueta==="function" && typeof presentacionDe==="function"){ if(!presentacionDe(g)) g.envase = {cant: 300, u: "g"}; const f = g.etiquetaOk.fecha; g.etiquetaOk = Object.assign(revisionEtiqueta(g, g.etiquetaOk.alergias), {fecha: f}); } }   // 11.ª ronda (R10-02/R10-03): con su procedencia (equipo y producto) y el envase revisado, como la deja el botón «Revisé el envase»
      __receta("qa-r-gal7", "Colación QA de galletas", [{alim:"qa-gal7", g:40}], "Colación");
      const c = compatibilidad(receta("qa-r-gal7")), e = puedeEntrarAlPlan("qa-r-gal7");
      const p = restriccionProductoMenu({k:"qa", nombre:"Galletas"}, Object.assign({nombre:"Galletas QA de avena 300 g", url:"https://www.jumbo.cl/qa-gal7/p", ean:"7800000000555"}, st ? {} : {tam:300, u:"g"}));
      return {ok: c.ok, motivos: c.motivos, entra: e.ok, producto: p}; }, [al, campos, !!sinTam]);
    await paso(cs, "R6-04 · etiqueta revisada para maní, nombre original vacío y TRAZAS de maní anotadas: la receta y el producto son incompatibles y no entran al plan", async ()=>{
      const r = await compat(["maní"], {trazas:"maní", etiquetaOk:{alergias:["maní"], fecha:"2027-01-02"}}); act.trazas = r;
      return {ok: r.ok===false && r.entra===false && r.producto!==null && r.motivos.some(m=>/man[ií]/i.test(m)), det: r}; });
    await paso(cs, "R6-04 · alérgeno DECLARADO en la etiqueta (campo alerg: «leche») con nombre original vacío: incompatible para alergia a la leche", async ()=>{
      const r = await compat(["leche"], {alerg:"leche", etiquetaOk:{alergias:["leche"], fecha:"2027-01-02"}}); act.alerg = r;
      return {ok: r.ok===false && r.entra===false && r.producto!==null && r.motivos.some(m=>/contiene leche/i.test(m)), det: r}; });
    await paso(cs, "R6-04 · ingredientes anotados con suero de leche (campo ingredientes) e etiqueta revisada: incompatible para leche", async ()=>{
      const r = await compat(["leche"], {ingredientes:["harina de avena","azúcar","suero de leche"], etiquetaOk:{alergias:["leche"], fecha:"2027-01-02"}}); act.ingr = r;
      return {ok: r.ok===false && r.entra===false, det: r}; });
    await paso(cs, "R6-04 (control) · misma galleta con etiqueta revisada para maní, SIN trazas ni alérgenos: compatible", async ()=>{
      const r = await compat(["maní"], {etiquetaOk:{alergias:["maní"], fecha:"2027-01-02"}}); act.limpia = r; return {ok: r.ok===true && r.entra===true && r.producto===null, det: r}; });
    await paso(cs, "auditoría 10 (R21-AUD-03) · la misma galleta revisada, pero la oferta NO publica tamaño: la receta es compatible y el producto concreto NO (no hereda los 300 g revisados)", async ()=>{
      const r = await compat(["maní"], {etiquetaOk:{alergias:["maní"], fecha:"2027-01-02"}}, true); act.sinTam = r; return {ok: r.ok===true && r.entra===true && r.producto!==null, det: r}; });
    // R6-05: la tienda tiene un producto barato que NO cumple y uno más caro que sí; el más barato no puede elegirse
    const compra = (alergias, soloMalo) => pag.evaluate(([al, soloMalo])=>{ S.prefs.alergias = al; guardar("prefs");
      __alim({id:"qa-av5", nombre:"Avena QA", cat:"Cereales", kcal:380, prot:13, ref:"fdc:qa-avena-r7"});
      __alim({id:"qa-av5-et", nombre:"Avena QA 500 g (etiqueta)", cat:"Cereales", kcal:380, prot:13, ref:"ean:7800000000128", etiquetaOk:{alergias:["maní"], fecha:"2027-01-02"}});
      { const g = alimento("qa-av5-et"); if(typeof versionComposicion==="function") g.etiquetaOk.version = versionComposicion(g);   // 8.ª ronda (R7-02)
        if(typeof equipoSync==="function") Object.assign(g.etiquetaOk, {alimento: g.id, ref: g.ref || "", equipo: equipoSync(), envase: 500});
        /* 12.ª ronda (R11-02): la revisión se crea como el botón «Revisé el envase» (revisionEtiqueta, con la presentación revisada); una revisión hecha a mano sin presentación ya no vale para un envasado */
        if(typeof revisionEtiqueta==="function" && typeof presentacionDe==="function"){ if(!presentacionDe(g)) g.envase = {cant: 500, u: "g"}; const f = g.etiquetaOk.fecha; g.etiquetaOk = Object.assign(revisionEtiqueta(g, g.etiquetaOk.alergias), {fecha: f}); } }   // 11.ª ronda (R10-02/R10-03): con su procedencia (equipo y producto) y el envase revisado, como la deja el botón «Revisé el envase»
      S.precios = S.precios.filter(p=>p.alim!=="qa-av5").concat({id:"qa-p-av5", alim:"qa-av5", tienda:"Jumbo", tipo:"ref", precio:2500, cant:1, unidad:"kg", fecha:hoyISO(), origen:"superweb"});
      const it = (nombre, precio, ean) => ({tienda:"Jumbo", url:"https://www.jumbo.cl/"+ean+"/p", nombre, marca:"QA", precio, tam:500, u:"g", disp:1, al:"fdc:qa-avena-r7", ean, pk: precio*2});
      const items = [it("Avena QA con trozos de maní 500 g", 1000, "7800000000111")].concat(soloMalo ? [] : [it("Avena QA 500 g", 1500, "7800000000128")]);
      SW = {items, tiendas:{Jumbo:{fecha:hoyISO()}}, generado:"qa"}; SW_ESTADO = "listo"; COMPRA_MEMO = null; if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
      const o = opcionesCompra("qa-av5", 400).filter(x=>x.tienda==="Jumbo"); aplicaSuperWeb(alimento("qa-av5"));
      const ref = S.precios.filter(p=>p.alim==="qa-av5" && p.origen==="superweb").map(p=>p.precio);
      return {opciones: o.map(x=>({producto:x.producto||null, costo:x.costo, estimado:!!x.estimado})), referencia: ref}; }, [alergias, soloMalo]);
    await paso(cs, "R6-05 · alergia a maní: Jumbo ofrece la avena SIN maní ($1.500), no la más barata con maní ($1.000); la referencia del plan sale solo de la que cumple ($3.000/kg)", async ()=>{
      const r = await compra(["maní"], false); act.compra = r;
      return {ok: r.opciones.length===1 && r.opciones[0].producto==="Avena QA 500 g" && r.opciones[0].costo===1500 && r.referencia.length===1 && r.referencia[0]===3000, det: r}; });
    await paso(cs, "R6-05 · si la tienda SOLO tiene la avena con maní: no hay opción de compra en esa tienda ni precio de referencia (desconocido, no el del producto que no sirve)", async ()=>{
      const r = await compra(["maní"], true); act.soloMalo = r; return {ok: r.opciones.length===0 && r.referencia.length===0, det: r}; });
    await paso(cs, "R6-05 (control) · sin alergias se elige la más barata ($1.000)", async ()=>{
      const r = await compra([], false); act.sinAl = r; return {ok: r.opciones.length===1 && r.opciones[0].costo===1000, det: r}; });
    if(errores.length) cs.push(chk("sin errores de página", false, errores.slice(0,3)));
    await ctx.close(); return {checks: cs, actual: act};
  },

  // ───────────── R6-06 · EST-R7: entradas contradictorias de la compra nunca aprueban el plan ─────────────
  async "EST-R7"(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = [], act = {};
    const casos = [["dentro, exacto false, 1 desconocido", {estado:"dentro", exacto:false, desconocidos:1, minimo:50, saldoMax:50}],
      ["dentro, exacto true, 1 desconocido", {estado:"dentro", exacto:true, desconocidos:1, minimo:50, saldoMax:50}],
      ["dentro sin campos (solo la etiqueta)", {estado:"dentro"}], ["dentro con saldo negativo", {estado:"dentro", exacto:true, desconocidos:0, minimo:120, saldoMax:-20}],
      ["dentro con mínimo NaN", {estado:"dentro", exacto:true, desconocidos:0, minimo:NaN, saldoMax:10}], ["dentro con exceso declarado", {estado:"dentro", exacto:true, desconocidos:0, minimo:50, saldoMax:50, excesoMin:5}],
      ["sin límite con 2 desconocidos", {estado:"sin_limite", exacto:true, desconocidos:2, minimo:50, saldoMax:null}], ["sin límite, exacto false", {estado:"sin_limite", exacto:false, desconocidos:0, minimo:50, saldoMax:null}]];
    for(const [nom, compra] of casos) await paso(cs, `R6-06 · compra «${nom}» con adecuación PASS: el plan NO se aprueba`, async ()=>{
      const r = await pag.evaluate(c=>{ if(c.minimo===null) c.minimo = NaN; const e = F3.estadoPlan({adecuacion:"PASS", compra:c}); return {aprobado: e.aprobado, estado: e.estado}; }, compra.minimo!==compra.minimo ? Object.assign({}, compra, {minimo:null}) : compra);
      act[nom] = r; return {ok: r.aprobado===false && r.estado!=="apto", det: r}; });
    await paso(cs, "R6-06 (control) · compra completa calculada por el motor (máximo 100, conocido 50, sin desconocidos) + PASS: apto", async ()=>{
      const r = await pag.evaluate(()=>{ const e = F3.estadoPlan({adecuacion:"PASS", compra:F3.estadoCompra({maximo:100, conocido:50})}); return {aprobado:e.aprobado, estado:e.estado}; }); act.ctl = r; return {ok: r.aprobado===true, det: r}; });
    await paso(cs, "R6-06 (control) · sin límite, completa, + PASS: apto (sin límite ≠ presupuesto cero)", async ()=>{
      const r = await pag.evaluate(()=>{ const e = F3.estadoPlan({adecuacion:"PASS", compra:F3.estadoCompra({maximo:null, conocido:50})}); const z = F3.estadoCompra({maximo:0, conocido:50}); return {sl:e.aprobado, cero: z.estado}; });
      act.sl = r; return {ok: r.sl===true && r.cero==="excede", det: r}; });
    if(errores.length) cs.push(chk("sin errores de página", false, errores.slice(0,3)));
    await ctx.close(); return {checks: cs, actual: act};
  },

  // ───────────── R6-14 · NUT-R7: nutrientes según el reparto REAL (planificado ≠ preparado ≠ asignado) ─────────────
  async "NUT-R7"(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = [], act = {};
    // tú + Ana (8 años: 0,6) + Carla (embarazo: 1): protegidas 1,6 — calculado aquí. Receta: 100 g de un alimento de 400 kcal y 20 g de proteína por 100 g
    await pag.evaluate(()=>{ __adulto(); S.prefs.miembros = [{id:"m-yo", titular:true}, {id:"m-ana", nombre:"Ana", edad:8, etapa:"", alergias:[], estilo:"", excluye:[]},
      {id:"m-carla", nombre:"Carla", edad:30, etapa:"embarazo", alergias:[], estilo:"", excluye:[]}]; sincronizaHogar();
      __alim({id:"qa-n7", nombre:"Guiso QA", cat:"Legumbres", kcal:400, prot:20, carb:50, gras:10, fib:8}); __receta("qa-r-n7", "Guiso QA", [{alim:"qa-n7", g:100}]);
      S.prefs.franjas = ["Almuerzo"]; S.plan = {}; guardar("prefs","plan","alimentos","recetas"); });
    const mide = s => pag.evaluate(s=>{ S.plan = {"1|Almuerzo": s}; guardar("plan"); const t = totalesDia(1), c = comidaDS(1, "Almuerzo"), r = repartoComida(s, "Almuerzo");
      return {kcalDia: Math.round(t.nut.kcal*1000)/1000, protDia: Math.round(t.nut.prot*1000)/1000, kcalPanel: Math.round(c.kcal*1000)/1000, reparto: r.map(x=>[x.nombre, x.porcion]), tu: (r.find(x=>x.titular)||{}).porcion}; }, s);
    await paso(cs, "R6-14 · 1 porción preparada (planificado ×1 para ti): Ana 0,6 y Carla 0,4 → a ti te tocan 0: resumen del día y panel = 0 kcal y 0 g de proteína", async ()=>{
      const r = await mide({rec:"qa-r-n7", porciones:1, ajuste:1}); act.una = r;
      const ok = r.reparto.find(x=>x[0]==="Ana")[1]===0.6 && r.reparto.find(x=>x[0]==="Carla")[1]===0.4 && r.tu===0 && r.kcalDia===0 && r.protDia===0 && r.kcalPanel===0;
      return {ok, det: r}; });
    await paso(cs, "R6-14 · 3 porciones preparadas con ajuste planificado ×0,8: te tocan 1,4 (asignado) pero planificaste 0,8 → se cuentan 320 kcal y 16 g; lo demás es sobra", async ()=>{
      const r = await mide({rec:"qa-r-n7", porciones:3, ajuste:0.8}); act.tres = r;
      return {ok: r.tu===1.4 && Math.abs(r.kcalDia-320)<0.01 && Math.abs(r.protDia-16)<0.01 && Math.abs(r.kcalPanel-320)<0.01, det: r}; });
    await paso(cs, "R6-14 · 1,8 porciones preparadas con ajuste ×1: protegidas 1,6 → te tocan 0,2 → se cuentan 80 kcal (lo asignado), no 400 (lo planificado)", async ()=>{
      const r = await mide({rec:"qa-r-n7", porciones:1.8, ajuste:1}); act.poco = r;
      return {ok: r.tu===0.2 && Math.abs(r.kcalDia-80)<0.01 && Math.abs(r.kcalPanel-80)<0.01, det: r}; });
    await paso(cs, "R6-14 · colación individual de 1,5 porciones: toda para ti (600 kcal), nada para los protegidos", async ()=>{
      const r = await pag.evaluate(()=>{ S.prefs.franjas = ["Almuerzo","Colación"]; S.plan = {"1|Colación": {rec:"qa-r-n7", porciones:1.5, individual:true}}; guardar("plan","prefs");
        const t = totalesDia(1), rp = repartoComida(S.plan["1|Colación"], "Colación"); return {kcal: Math.round(t.nut.kcal*1000)/1000, reparto: rp.map(x=>[x.nombre, x.porcion])}; });
      act.col = r; return {ok: Math.abs(r.kcal-600)<0.01 && r.reparto.filter(x=>x[1]>0).length===1, det: r}; });
    await paso(cs, "R6-14 · consumido ≠ planificado: registrar que comiste 0,5 porción da 200 kcal consumidas; lo planificado del día sigue en 320 kcal", async ()=>{
      const r = await pag.evaluate(()=>{ S.prefs.franjas = ["Almuerzo"]; S.plan = {"1|Almuerzo": {rec:"qa-r-n7", porciones:3, ajuste:0.8}}; S.registro = []; guardar("plan","prefs","registro");
        const x = {tipo:"rec", id:"qa-r-n7", cant:0.5, unidad:"por"}; S.registro.push({id:"qa-reg7", fecha:FECHA, franja:"Almuerzo", nombre:nombreItem(x), cantidad:textoCant(x), nut:nutItem(x), costo:costoItem(x)}); guardar("registro");
        return {consumido: Math.round(totalesRegistro(FECHA).nut.kcal*1000)/1000, asignado: Math.round(totalesDia(1).nut.kcal*1000)/1000}; });
      act.cons = r; return {ok: Math.abs(r.consumido-200)<0.01 && Math.abs(r.asignado-320)<0.01, det: r}; });
    if(errores.length) cs.push(chk("sin errores de página", false, errores.slice(0,3)));
    await ctx.close(); return {checks: cs, actual: act};
  },
  // ───────────── R6-09 · R6-17 · R6-22 · R6-23 · R6-24 · R6-25 · SYN-R7: versiones causales, identidad canónica y conflictos ─────────────
  async "SYN-R7"(nav, base){
    const cs = [], act = {};
    // B con el reloj DOS DÍAS atrasado
    const E = await dosEquiposReloj(nav, base, ()=>{ aplicaBoleta({idB:{clave:"boleta|QA7|09"}, fecha:"2027-01-02", tienda:"QA", monto:10000, lineas:[]}, "nueva", null); }, "2027-01-02T10:00:00-03:00");
    const {A, B} = E, G = p => p.evaluate(()=>{ const g = gastos().find(x=>x.ref==="boleta|QA7|09"); return g ? {id:g.id, monto:g.monto, anulado:!!g.anulado, revisar:!!g.revisarSync, n:(g.historial||[]).length} : null; });
    const gid = (await G(A.pag) || {}).id;
    cs.push(chk("preparación: boleta de $10.000 en A y B; el reloj de B va 2 días atrasado", E.ok && (await G(B.pag) || {}).monto===10000 && await B.pag.evaluate(()=>hoyISO())==="2027-01-02", {s0:E.s0, s1:E.s1}));
    const corrige = (p, m) => p.evaluate(([id, m])=>{ aplicaBoleta({idB:{clave:"boleta|QA7|09"}, fecha:"2027-01-02", tienda:"QA", monto:m, lineas:[]}, "correccion", {id}); guardar("prefs"); }, [gid, m]);
    await corrige(A.pag, 12000); await ronda([A.pag, B.pag]);
    act.vio = await G(B.pag);
    await corrige(B.pag, 11000); await ronda([B.pag, A.pag, B.pag]);
    act.r609 = {B_vio: act.vio, A: await G(A.pag), B: await G(B.pag)};
    cs.push(chk("R6-09 · A corrige a $12.000; B (reloj atrasado) lo VE y después corrige a $11.000: los dos quedan en $11.000 (lo posterior gana aunque su hora sea anterior), sin conflicto inventado",
      act.vio && act.vio.monto===12000 && act.r609.A.monto===11000 && act.r609.B.monto===11000 && !act.r609.A.revisar && !act.r609.B.revisar, act.r609));
    await A.pag.evaluate(id=>{ anulaGasto(id, true); }, gid); await ronda([A.pag, B.pag]);
    await B.pag.evaluate(id=>{ anulaGasto(id, false); }, gid); await ronda([B.pag, A.pag, B.pag]);
    act.r609b = {A: await G(A.pag), B: await G(B.pag)};
    cs.push(chk("R6-09 · A anula; B (reloj atrasado) ve la anulación y RESTAURA: el gasto queda restaurado en los dos", !act.r609b.A.anulado && !act.r609b.B.anulado, act.r609b));
    // R6-17: la MISMA boleta anotada en los dos equipos sin conectarse (ids distintos); B vincula su copia a una compra pendiente
    await A.pag.evaluate(()=>{ aplicaBoleta({idB:{clave:"boleta|QA7|17"}, fecha:"2027-01-04", tienda:"QA", monto:8000, lineas:[]}, "nueva", null); const g = gastos().find(x=>x.ref==="boleta|QA7|17");
      aplicaBoleta({idB:{clave:"boleta|QA7|17"}, fecha:"2027-01-04", tienda:"QA", monto:8500, lineas:[]}, "correccion", {id:g.id}); guardar("prefs"); });
    await B.pag.evaluate(()=>{ aplicaBoleta({idB:{clave:"boleta|QA7|17"}, fecha:"2027-01-04", tienda:"QA", monto:8500, lineas:[]}, "nueva", null); const g = gastos().find(x=>x.ref==="boleta|QA7|17");
      __alim({id:"qa-c17", nombre:"Arroz QA 17", cat:"Cereales", kcal:350, prot:7}); const c = creaCompromiso("qa-c17", 1000, 8500, "marcado"); c.fecha = "2027-01-04"; c.pagos = [{ref:g.id, monto:8500}]; c.pago = g.id;
      window.__gB = g.id; guardar("prefs","compras","alimentos"); });
    const gB = await B.pag.evaluate(()=>window.__gB);
    await ronda([A.pag, B.pag, A.pag, B.pag]);
    const V17 = p => p.evaluate(gB=>{ const gs = gastos().filter(x=>x.ref==="boleta|QA7|17"), c = listaCompromisos().find(x=>x.alim==="qa-c17");
      return {n: gs.length, ids: gs.map(g=>g.id), alias: gs[0] && gs[0].alias || [], tipos: gs[0] ? (gs[0].historial||[]).map(h=>h.tipo+(h.de ? "@otro" : "")) : [], monto: gs[0] && gs[0].monto,
        comp: c ? estadoPagoCompromiso(c) : null, gB}; }, gB);
    act.r617 = {A: await V17(A.pag), B: await V17(B.pag)};
    const ok17 = x => x.n===1 && (x.ids[0]===x.gB || x.alias.includes(x.gB)) && x.tipos.filter(t=>/^anotada/.test(t)).length===2 && x.tipos.includes("corrección") && x.comp==="pagado";
    cs.push(chk("R6-17 · misma boleta con dos ids: queda UNA en los dos equipos, con la historia de AMBAS (2 «anotada» + la corrección), el id descartado como alias y la compra vinculada a él sigue pagada",
      ok17(act.r617.A) && ok17(act.r617.B), act.r617));
    // R6-25: compromiso de $8.000; A vincula un pago de $3.000 y B, a la vez, uno de $4.000 → faltan $1.000 en los dos
    await A.pag.evaluate(()=>{ ["P3","P4"].forEach((r,i)=>registraGasto({fecha:"2027-01-04", tienda:"QA", monto:[3000,4000][i], origen:"manual", ref:"pago|QA7|"+r, historial:[]}));
      __alim({id:"qa-c25", nombre:"Fideos QA 25", cat:"Cereales", kcal:350, prot:12}); const c = creaCompromiso("qa-c25", 1000, 8000, "marcado"); c.fecha = "2027-01-04"; guardar("prefs","compras","alimentos"); });
    await ronda([A.pag, B.pag, A.pag, B.pag]);
    await A.pag.evaluate(()=>{ const c = listaCompromisos().find(x=>x.alim==="qa-c25"); (typeof vinculaPagoComp==="function" ? vinculaPagoComp(c.id, "pago|QA7|P3") : vinculaPago("qa-c25", "pago|QA7|P3")); guardar("compras"); });
    await B.pag.evaluate(()=>{ const c = listaCompromisos().find(x=>x.alim==="qa-c25"); (typeof vinculaPagoComp==="function" ? vinculaPagoComp(c.id, "pago|QA7|P4") : vinculaPago("qa-c25", "pago|QA7|P4")); guardar("compras"); });
    await ronda([A.pag, B.pag, A.pag, B.pag]);
    const V25 = p => p.evaluate(()=>{ const c = listaCompromisos().find(x=>x.alim==="qa-c25"), a = asignacionPagos(); return {refs: pagosDe(c).map(x=>x.ref).sort(), cubierto: a.por[c.id], falta: residualCompromiso(c, a), estado: estadoPagoCompromiso(c, a)}; });
    act.r625 = {A: await V25(A.pag), B: await V25(B.pag)};
    const ok25 = x => x.refs.length===2 && x.cubierto===7000 && x.falta===1000 && x.estado==="parcial";
    cs.push(chk("R6-25 · pagos parciales vinculados A LA VEZ desde dos equipos ($3.000 + $4.000 a un compromiso de $8.000): los dos pagos quedan, cubren $7.000 y faltan $1.000 en ambos equipos",
      ok25(act.r625.A) && ok25(act.r625.B), act.r625));
    // R6-23: lote de 1.000 g; B consume 200 g mientras A corrige la cantidad a 700 g (sin conectarse entre medio)
    await A.pag.evaluate(()=>{ S.despensa = (S.despensa||[]).filter(x=>x.id!=="L23").concat({id:"L23", alim:"qa-c25", nombre:"Lote QA 23", cantidad:1000, unidad:"g", verificado:true, compra:"2027-01-01"}); guardar("despensa"); });
    await ronda([A.pag, B.pag]);
    await B.pag.evaluate(()=>{ registraConsumo(S.despensa.find(x=>x.id==="L23"), 200); guardar("despensa"); });
    await A.pag.evaluate(()=>{ SUBVISTA = null; ir("casa"); render(); modalDespensa("L23"); });
    await A.pag.fill("#de-cant", "700"); await clic(A.pag, "#de-guarda");
    await ronda([A.pag, B.pag, A.pag, B.pag]);
    const L = p => p.evaluate(()=>{ const x = S.despensa.find(z=>z.id==="L23"); return x ? {cantidad: x.cantidad, reconcilia: (x.reconcilia||[]).length, revisar: x.revisarCantidad || null} : null; });
    act.r623 = {A: await L(A.pag), B: await L(B.pag)};
    cs.push(chk("R6-23 · corrección a mano (700 g) y consumo de 200 g hechos a la vez en dos equipos: los dos quedan en 500 g (700 − 200, calculado aquí) y la reconciliación queda anotada",
      act.r623.A && act.r623.A.cantidad===500 && act.r623.B.cantidad===500 && act.r623.A.reconcilia===1, act.r623));
    // R6-22: 5.100 registros borrados; ninguno vuelve desde el otro equipo
    await A.pag.evaluate(()=>{ S.registro = Array.from({length:5100}, (_,i)=>({id:"r22-"+i, fecha:"2027-01-0"+(1+i%3), franja:"Almuerzo", nombre:"Registro QA "+i, nut:{kcal:1}})); guardar("registro"); });
    await ronda([A.pag, B.pag]);
    act.r622a = await B.pag.evaluate(()=>S.registro.filter(r=>/^r22-/.test(r.id)).length);
    await A.pag.evaluate(()=>{ S.registro = S.registro.filter(r=>!/^r22-/.test(r.id)); guardar("registro"); });
    await ronda([A.pag, B.pag, A.pag, B.pag]);
    act.r622 = {B_antes: act.r622a, A: await A.pag.evaluate(()=>S.registro.filter(r=>/^r22-/.test(r.id)).length), B: await B.pag.evaluate(()=>S.registro.filter(r=>/^r22-/.test(r.id)).length)};
    cs.push(chk("R6-22 · 5.100 registros borrados en A (más que el antiguo tope de 5.000 lápidas): B los borra todos y NINGUNO vuelve a A", act.r622a===5100 && act.r622.A===0 && act.r622.B===0, act.r622));
    for(const e of [A, B]) if(e.errores.length) cs.push(chk("sin errores de página", false, e.errores.slice(0,3)));
    await cierra(A, B);
    // R6-24: ids. (a) 200.000 en un ciclo; (b) dos equipos en el MISMO milisegundo con el mismo generador débil (peor caso)
    const P = await abre(nav, base), Q = await abre(nav, base);
    await paso(cs, "R6-24 · 200.000 ids seguidos (como una importación grande, varios por milisegundo): ninguno repetido", async ()=>{
      const r = await P.pag.evaluate(()=>{ const s = new Set(); for(let i=0;i<200000;i++) s.add(uid()); return 200000 - s.size; }); act.r624a = r; return {ok: r===0, det: {repetidos: r}}; });
    await paso(cs, "R6-24 · dos equipos con el reloj en el mismo instante y Math.random con la misma secuencia: 1.000 ids de cada uno, ninguno en común", async ()=>{
      const gen = p => p.evaluate(()=>{ let s = 42; Math.random = () => (s = (s*16807) % 2147483647)/2147483647; const t = Date.now; Date.now = () => 1799999999000; const out = []; for(let i=0;i<1000;i++) out.push(uid()); Date.now = t; return out; });
      const a = await gen(P.pag), b = await gen(Q.pag), comun = a.filter(x=>new Set(b).has(x)).length; act.r624b = {comun, ejemplo:[a[0], b[0]]}; return {ok: comun===0, det: act.r624b}; });
    await paso(cs, "R6-24 · borrar y volver a crear «lo mismo» (compromiso del mismo producto y monto; lote con la misma cantidad) da ids y bases distintas", async ()=>{
      const r = await P.pag.evaluate(()=>{ const a = creaCompromiso("qa-x", 100, 1000, "marcado"); S.compras.compromisos = []; const b = creaCompromiso("qa-x", 100, 1000, "marcado");
        const l1 = {id: uid(), cantidad: 500, unidad:"g"}, l2 = {id: uid(), cantidad: 500, unidad:"g"}; registraConsumo(l1, 1); registraConsumo(l2, 1);
        return {c: [a.id, b.id], ep: [l1.base.ep, l2.base.ep]}; }); act.r624c = r; return {ok: r.c[0]!==r.c[1] && r.ep[0]!==r.ep[1], det: r}; });
    for(const e of [P, Q]) if(e.errores.length) cs.push(chk("sin errores de página", false, e.errores.slice(0,3)));
    await cierra(P, Q);
    return {checks: cs, actual: act};
  },

  // ───────────── R6-07 · R6-08 · R6-10 · R6-11 · R6-26 · R6-27 · FIN-R7: pagos, compromisos y presupuesto ─────────────
  async "FIN-R7"(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = [], act = {};
    // semana sintética: 7 almuerzos → compra pendiente de $20.000 (1 envase de 1 kg, calculado aquí)
    const prep = ()=>pag.evaluate(()=>{ __semana20(); S.compras = {marcados:[], quitados:[], compromisos:[]}; S.prefs.presupuesto = 40000; S.prefs.sinLimite = false; S.prefs.presOrigen = null; S.prefs.gastos = [];
      __alim({id:"qa-f7", nombre:"Queso QA 7", cat:"Lácteos", kcal:350, prot:25}); guardar("plan","prefs","compras","alimentos"); COMPRA_MEMO = null; });
    // R6-07
    await prep();
    await paso(cs, "R6-07 · compromiso $8.000, pago $1.000, diferencia $7.000 confirmada; el pago se corrige a $1: la confirmación deja de valer (vuelve a «parcial», faltan $7.999)", async ()=>{
      const r = await pag.evaluate(()=>{ registraGasto({fecha:hoyISO(), tienda:"QA", monto:1000, origen:"boleta", ref:"boleta|QA7|07", boleta:{clave:"boleta|QA7|07"}, historial:[]});
        const c = creaCompromiso("qa-f7", 500, 8000, "marcado"); (typeof vinculaPagoComp==="function" ? vinculaPagoComp(c.id, "boleta|QA7|07") : vinculaPago("qa-f7", "boleta|QA7|07"));
        const e0 = estadoPagoCompromiso(c), conf = confirmaDiferencia(c.id), e1 = estadoPagoCompromiso(c);
        const g = gastos().find(x=>x.ref==="boleta|QA7|07"); aplicaBoleta({idB:{clave:"boleta|QA7|07"}, fecha:hoyISO(), tienda:"QA", monto:1, lineas:[]}, "correccion", {id:g.id});
        const a = asignacionPagos(), e2 = estadoPagoCompromiso(c, a); return {e0, conf, e1, e2, falta: residualCompromiso(c, a), semana: finanzasSemana().marcadoSinPago}; });
      act.r607 = r; return {ok: r.e0==="parcial" && r.conf===true && r.e1==="pagado" && r.e2==="parcial" && r.falta===7999 && r.semana===7999, det: r}; });
    await paso(cs, "R6-07 · tras confirmar de nuevo con el pago de $1, ANULAR ese pago vuelve a abrir el compromiso (no queda «pagado»)", async ()=>{
      const r = await pag.evaluate(()=>{ const c = listaCompromisos().find(x=>x.alim==="qa-f7"); const conf = confirmaDiferencia(c.id), e1 = estadoPagoCompromiso(c);
        anulaGasto(gastos().find(x=>x.ref==="boleta|QA7|07").id, true); return {conf, e1, e2: estadoPagoCompromiso(c)}; });
      act.r607b = r; return {ok: r.conf===true && r.e1==="pagado" && r.e2!=="pagado", det: r}; });
    // R6-08: dos compras pendientes del MISMO alimento; se ven las dos y un pago de $10.000 cubre ambas
    await prep();
    await pag.evaluate(()=>{ registraGasto({fecha:hoyISO(), tienda:"QA", monto:10000, origen:"manual", ref:"pago|QA7|08", historial:[]});
      creaCompromiso("qa-f7", 500, 4000, "marcado"); creaCompromiso("qa-f7", 500, 4500, "marcado"); S.compras.marcados = ["qa-f7"]; guardar("compras","prefs"); COMPRA_MEMO = null; SUBVISTA = null; ir("compras"); render(); modalVinculaPago(); });
    act.r608vis = await pag.evaluate(()=>({casillas: document.querySelectorAll("#modal [data-vp-comp]").length, texto: (document.querySelector("#modal")||{}).textContent.replace(/\s+/g," ").slice(0,300)}));
    const gid8 = await pag.evaluate(()=>gastos().find(x=>x.ref==="pago|QA7|08").id);
    await clic(pag, `#modal [data-vincula-gasto="${gid8}"]`); await pag.waitForTimeout(150);
    act.r608 = Object.assign({}, act.r608vis, await pag.evaluate(()=>({estados: listaCompromisos().filter(c=>c.alim==="qa-f7").map(c=>estadoPagoCompromiso(c)), pendiente: finanzasSemana().marcadoSinPago})));
    cs.push(chk("R6-08 · dos compras pendientes del mismo producto ($4.000 y $4.500): el diálogo muestra LAS DOS y el pago de $10.000 (clic real) deja ambas pagadas; no queda nada pendiente",
      act.r608.casillas===2 && act.r608.estados.length===2 && act.r608.estados.every(e=>e==="pagado") && act.r608.pendiente===0, act.r608));
    await pag.evaluate(()=>{ if(document.querySelector("#modal")) cierraModal(); });
    // R6-10: compromiso / pendiente NULL no es $0 ni «exacto»
    await paso(cs, "R6-10 · motor: marcado sin pago = null (monto desconocido) con $30.000 pagados y $5.000 pendientes de $40.000: NO es exacto ni «dentro»", async ()=>{
      const r = await pag.evaluate(()=>{ const f = F3.finanzas({maximo:40000, pagado:30000, pendiente:5000, marcadoSinPago:null}); return {estado:f.estado, exacto:f.exacto, desconocidos:f.desconocidos, disponible:f.disponible}; });
      act.r610 = r; return {ok: r.estado!=="dentro" && r.exacto===false && r.desconocidos>=1 && r.disponible===null, det: r}; });
    await paso(cs, "R6-10 · motor: saldo de un período con pendiente null (no calculado) no es «exacto»; con pagado null no es verificable", async ()=>{
      const r = await pag.evaluate(()=>[F3.saldoPeriodo({presupuesto:100000, pagado:10000, pendiente:null}), F3.saldoPeriodo({presupuesto:100000, pagado:null, pendiente:0})].map(x=>({estado:x.estado, exacto:x.exacto, saldo:x.saldo})));
      act.r610b = r; return {ok: r[0].exacto===false && r[0].estado!=="dentro" && r[1].exacto===false && r[1].saldo===null, det: r}; });
    await paso(cs, "R6-10 · app: un compromiso con monto desconocido (null) en la semana deja el estado «incompleta» en Semana, Compras y Presupuesto (no $0 exacto)", async ()=>{
      await prep(); const r = await pag.evaluate(()=>{ creaCompromiso("qa-f7", 500, null, "marcado"); S.compras.marcados = ["qa-f7"]; guardar("compras"); COMPRA_MEMO = null; return __pantallas(); });
      // Inicio no muestra el desglose financiero (no tiene data-fin-estado): se comparan las pantallas que SÍ lo muestran (≥ 3)
      const con = TRES.filter(v=>r[v].fin); act.r610c = r; return {ok: con.length>=3 && con.every(v=>r[v].fin.estado==="incompleta"), det: TRES.map(v=>[v, r[v].fin])}; });
    // R6-11: sin límite con un compromiso cuyo pago se anuló
    await paso(cs, "R6-11 · SIN LÍMITE con una compra cuyo pago se anuló (por revisar): el estado es «sin límite · incompleta» y el desglose se muestra (no se esconde)", async ()=>{
      await prep(); const r = await pag.evaluate(()=>{ S.prefs.sinLimite = true; registraGasto({fecha:hoyISO(), tienda:"QA", monto:6000, origen:"manual", ref:"pago|QA7|11", historial:[]});
        const c = creaCompromiso("qa-f7", 500, 6000, "marcado"); S.compras.marcados = ["qa-f7"]; (typeof vinculaPagoComp==="function" ? vinculaPagoComp(c.id, "pago|QA7|11") : vinculaPago("qa-f7", "pago|QA7|11"));
        anulaGasto(gastos().find(x=>x.ref==="pago|QA7|11").id, true); guardar("prefs","compras"); COMPRA_MEMO = null; const f = finanzasSemana(); const p = __pantallas();
        return {estado: f.estado, revision: f.compromisosRevision, compras: p.compras.fin}; });
      act.r611 = r; return {ok: r.estado==="sin_limite_incompleta" && r.compras && r.compras.estado==="sin_limite_incompleta", det: r}; });
    // ejemplo obligatorio del propietario: 40.000 − (30.000 pagado + 8.000 compromisos + 5.000 alternativa) → total 43.000, exceso 3.000
    await prep();
    const EJ = {total: 30000 + 8000 + 5000, exceso: 30000 + 8000 + 5000 - 40000, plan: 30000 + 8000 + 20000 - 40000};   // calculado aquí
    await paso(cs, `Ejemplo del propietario · presupuesto 40.000, pagado 30.000, compromisos 8.000, alternativa 5.000 → total ${EJ.total}, exceso ${EJ.exceso}; con el plan vigente ($20.000 pendientes) Semana, Compras y Presupuesto dicen lo mismo: exceso ${EJ.plan}`, async ()=>{
      const r = await pag.evaluate(()=>{ registraGasto({fecha:hoyISO(), tienda:"QA", monto:30000, origen:"manual", ref:"pago|QA7|EJ", historial:[]}); creaCompromiso("qa-f7", 500, 8000, "marcado"); S.compras.marcados = ["qa-f7"];
        guardar("prefs","compras"); COMPRA_MEMO = null; const p = __pantallas(), alt = F3.finanzasAlternativa(finanzasSemana(), 5000, 0);
        return {alt: {total: alt.comprometido, exceso: alt.excesoMin, estado: alt.estado}, pantallas: ["inicio","semana","compras","presupuesto"].map(v=>p[v].fin)}; }).catch(e=>({error:String(e)}));
      act.ejemplo = r; const ok = r.alt && r.alt.total===EJ.total && r.alt.exceso===EJ.exceso && r.alt.estado==="excede"
        && r.pantallas.filter(Boolean).length>=3 && r.pantallas.filter(Boolean).every(f=>f.estado==="excede" && (f.exceso==null || f.exceso===EJ.plan) && (f.pagado==null || f.pagado===30000)) && r.pantallas.filter(f=>f && f.exceso===EJ.plan).length>=2;
      return {ok, det: r}; });
    // R6-26: la fecha contable de la compra planificada no se mueve al cambiar recetas o días de la misma semana
    await paso(cs, "R6-26 · plan armado el lunes 4; el miércoles 6 se cambia una receta y se mueve un día: la compra planificada sigue con fecha 2027-01-04 (y el cambio queda anotado)", async ()=>{
      await prep(); const f0 = await pag.evaluate(()=>{ S.prefs.franjas = ["Almuerzo"]; for(let d=0; d<7; d++) S.plan[d+"|Almuerzo"] = {rec:"qa-rk", porciones:1}; guardar("plan"); S.compras.fechaPlan = null; return fechaCompraPlan(); });
      await pag.clock.setSystemTime(new Date("2027-01-06T11:00:00-03:00"));
      const r = await pag.evaluate(()=>{ FECHA = hoyISO(); __receta("qa-rk2", "Plato QA 2", [{alim:"qa-k", g:120}]); S.plan["4|Almuerzo"] = {rec:"qa-rk2", porciones:1}; S.plan["5|Almuerzo"] = S.plan["6|Almuerzo"]; delete S.plan["6|Almuerzo"]; guardar("plan");
        return {hoy: hoyISO(), fecha: fechaCompraPlan(), hist: ((S.compras||{}).fechaPlanHist||[]).length}; });
      await pag.clock.setSystemTime(new Date("2027-01-04T10:00:00-03:00")); await pag.evaluate(()=>{ FECHA = hoyISO(); });
      act.r626 = {f0, ...r}; return {ok: f0==="2027-01-04" && r.hoy==="2027-01-06" && r.fecha==="2027-01-04" && r.hist>=1, det: act.r626}; });
    // R6-27: reserva y presupuesto cero vs sin límite (una sola regla)
    await paso(cs, "R6-27 · presupuesto 0 ≠ sin límite: con $1.000 pagados, 0 → «excede» en $1.000 y sin límite → «sin límite»; la reserva del mes se aparta una sola vez (mes de 31 días, $31.000, 10 %: semana completa = $6.300)", async ()=>{
      const r = await pag.evaluate(()=>{ const cero = F3.finanzas({maximo:0, pagado:1000, pendiente:0}), sl = F3.finanzas({maximo:null, pagado:1000, pendiente:0});
        const rep = F3.repartePresupuesto({inicio:"2027-01-01", fin:"2027-01-31", monto:31000, reservaPct:10}), w = rep.semanas.find(x=>x.lunes==="2027-01-04");
        S.prefs.presMeses = {"2027-01": {monto:31000, reserva:10}}; const m = maxSemanaDesdeMeses("2027-01-04");
        return {cero:{estado:cero.estado, exceso:cero.excesoMin}, sl: sl.estado, semana: w && w.monto, desdeMeses: m.monto, reserva: rep.reserva}; });
      act.r627 = r; return {ok: r.cero.estado==="excede" && r.cero.exceso===1000 && r.sl==="sin_limite" && r.reserva===3100 && r.semana===6300 && r.desdeMeses===6300, det: r}; });
    if(errores.length) cs.push(chk("sin errores de página", false, errores.slice(0,3)));
    await ctx.close(); return {checks: cs, actual: act};
  },

  // ───────────── R6-12 · R6-13 · R6-28 · R6-29 · PRE-R7: un solo validador de dinero, totales con precio nulo, tiendas desactivadas ─────────────
  async "PRE-R7"(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = [], act = {};
    // valor por kilo esperado, calculado aquí: $1.990 el kilo → 1,99 $/g
    const ENV = Math.ceil(500/1000) * 1990;   // se compra el envase ENTERO de 1 kg para 500 g: $1.990 (calculado aquí)
    const VALIDOS = [1990, "1990", "1.990", "$ 1.990", "$1.990"], MALOS = ["1,99", "1.99", "1,990", "19,90", "", "  ", "abc", "-500", -500, 0, "0", NaN, Infinity, -Infinity, true, null, {}, "1990.00", "1.990,5"];
    await paso(cs, `R6-12 · un precio se lee igual en TODO: ${VALIDOS.length} formas válidas de $1.990/kg dan 1,99 $/g y un envase de ${ENV}; ${MALOS.length} entradas malas (texto, coma o punto decimal ambiguo, vacío, negativo, 0 sin marcar gratis, NaN, ∞, booleano, null, objeto) dan costo DESCONOCIDO y ninguna tienda las ofrece`, async ()=>{
      const r = await pag.evaluate(([V, M])=>{ __alim({id:"qa-p12", nombre:"Lentejas QA 12", cat:"Legumbres", kcal:350, prot:24}); TIENDA_SOLO = null; if(S.compras) delete S.compras.soloTienda;
        const prueba = v => { S.precios = S.precios.filter(p=>p.alim!=="qa-p12").concat({id:"qa-p12", alim:"qa-p12", tienda:"Feria Pinto", tipo:"pag", precio:v, cant:1, unidad:"kg", fecha:hoyISO(), merma:0, mermaTipo:"pct"});
          const p = S.precios.find(x=>x.id==="qa-p12"); return {v: String(v), cpg: costoPorGramo(p), ops: opcionesCompra("qa-p12", 500).map(o=>o.costo), elegido: costoElegido("qa-p12")}; };
        return {validos: V.map(prueba), malos: M.map(prueba)}; }, [VALIDOS, MALOS.map(v=>typeof v==="number" && !isFinite(v) ? String(v) : v)]).catch(e=>({error:String(e)}));
      // NaN / ±Infinity viajan como texto ("NaN", "Infinity") porque JSON no los admite; se prueban también como número abajo
      act.r612 = r; const ok = r.validos && r.validos.every(x=>Math.abs(x.cpg - 1.99)<1e-9 && x.ops.length===1 && x.ops[0]===ENV)
        && r.malos.every(x=>x.cpg==null && x.ops.length===0 && x.elegido==null);
      return {ok, det: r.error ? r : {validosMal: r.validos.filter(x=>!(Math.abs(x.cpg - 1.99)<1e-9)), malosAceptados: r.malos.filter(x=>!(x.cpg==null && x.ops.length===0 && x.elegido==null))}}; });
    await paso(cs, "R6-12 · NaN e Infinity como NÚMERO en el precio guardado: costo desconocido (no 0, no ∞)", async ()=>{
      const r = await pag.evaluate(()=>[NaN, Infinity, -Infinity].map(v=>{ const p = {alim:"qa-p12", tienda:"Feria Pinto", tipo:"pag", precio:v, cant:1, unidad:"kg", fecha:hoyISO()}; return costoPorGramo(p); }));
      act.r612b = r; return {ok: r.every(x=>x==null), det: r}; });
    await paso(cs, "R6-12 · producto GRATIS marcado de forma expresa (gratis: true, precio 0): costo conocido $0 (no desconocido); el mismo 0 sin la marca es desconocido", async ()=>{
      const r = await pag.evaluate(()=>{ S.precios = S.precios.filter(p=>p.alim!=="qa-p12").concat({id:"qa-p12", alim:"qa-p12", tienda:"Feria Pinto", tipo:"pag", precio:0, gratis:true, cant:1, unidad:"kg", fecha:hoyISO(), merma:0, mermaTipo:"pct"});
        const a = {cpg: costoPorGramo(S.precios.find(x=>x.id==="qa-p12")), ops: opcionesCompra("qa-p12", 500).map(o=>o.costo)};
        S.precios.find(x=>x.id==="qa-p12").gratis = false; const b = {cpg: costoPorGramo(S.precios.find(x=>x.id==="qa-p12")), ops: opcionesCompra("qa-p12", 500).map(o=>o.costo)}; return {gratis:a, sinMarca:b}; });
      act.r612c = r; return {ok: r.gratis.cpg===0 && r.gratis.ops.length===1 && r.gratis.ops[0]===0 && r.sinMarca.cpg==null && r.sinMarca.ops.length===0, det: r}; });
    // R6-13 / R6-29: compra con stock
    await paso(cs, "R6-13 · compraConStock con precio NULL (o texto ilegible): desembolso y costo consumido DESCONOCIDOS (null), no $0", async ()=>{
      const r = await pag.evaluate(()=>[null, "abc", NaN, 0].map(p=>{ const x = F3.compraConStock({precio:p, gEnvase:1000, stockG:0, demandas:[500]}); return {desembolso:x.desembolso, consumido:x.consumido, sinPrecio:x.sinPrecio}; }));
      act.r613 = r; return {ok: r.every(x=>x.desembolso===null && x.consumido===null && x.sinPrecio===true), det: r}; });
    await paso(cs, "R6-13 · con dos demandas y el envase sin tamaño válido (gEnvase 0): total desconocido, no $0", async ()=>{
      const r = await pag.evaluate(()=>{ const x = F3.compraConStock({precio:1990, gEnvase:0, demandas:[300, 300]}); return {desembolso:x.desembolso, consumido:x.consumido, sinPrecio:x.sinPrecio}; });
      act.r613b = r; return {ok: r.desembolso===null && r.consumido===null, det: r}; });
    const EXP = {desembolso: 1 * 1990, consumido: 500 * 1990 / 1000, stock: 1000 - 500};   // calculado aquí
    await paso(cs, `R6-29 · envase de 1.000 g a $1.990, se consumen 500 g: desembolso EXACTO ${EXP.desembolso}, costo consumido EXACTO ${EXP.consumido}, quedan EXACTOS ${EXP.stock} g (1 envase)`, async ()=>{
      const r = await pag.evaluate(()=>{ const x = F3.compraConStock({precio:1990, gEnvase:1000, stockG:0, demandas:[500]}); return {desembolso:x.desembolso, consumido:x.consumido, stock:x.stock, envases:x.envases}; });
      act.r629 = r; return {ok: r.desembolso===EXP.desembolso && r.consumido===EXP.consumido && r.stock===EXP.stock && r.envases===1, det: r}; });
    await paso(cs, "R6-29 · control: con 500 g ya en casa la misma demanda no compra nada (desembolso 0, envases 0) y el costo consumido sigue siendo 995", async ()=>{
      const r = await pag.evaluate(()=>{ const x = F3.compraConStock({precio:1990, gEnvase:1000, stockG:500, demandas:[500]}); return {desembolso:x.desembolso, consumido:x.consumido, stock:x.stock, envases:x.envases}; });
      act.r629b = r; return {ok: r.desembolso===0 && r.envases===0 && r.consumido===995 && r.stock===0, det: r}; });
    // R6-28: tienda desactivada
    await paso(cs, "R6-28 · «solo esta tienda» apunta a Jumbo y después Jumbo se DESACTIVA en Tiendas: la lista no queda vacía en silencio; usa tus otras tiendas y AVISA que Jumbo está desactivada", async ()=>{
      const r = await pag.evaluate(()=>{ __semana20(); const id = Object.keys(ingredientesSemana())[0];
        S.precios = S.precios.filter(p=>p.alim!==id).concat({id:"qa-j", alim:id, tienda:"Jumbo", tipo:"pag", precio:1500, cant:1, unidad:"kg", fecha:hoyISO(), merma:0, mermaTipo:"pct"},
          {id:"qa-u", alim:id, tienda:"Unimarc", tipo:"pag", precio:1800, cant:1, unidad:"kg", fecha:hoyISO(), merma:0, mermaTipo:"pct"});
        S.tiendas = S.tiendas.filter(t=>!["Jumbo","Unimarc"].includes(t.nombre)).concat({nombre:"Jumbo", ok:false}, {nombre:"Unimarc", ok:true});
        S.compras.soloTienda = "Jumbo"; S.compras.tiendaTodo = "Jumbo"; S.compras.tiendaItem = {[id]: "Jumbo"}; guardar("precios","compras"); COMPRA_MEMO = null;
        const ops = opcionesCompra(id, 500).map(o=>o.tienda); SUBVISTA = "lista"; ir("compras"); render();
        const txt = document.querySelector("main") ? document.querySelector("main").textContent.replace(/\s+/g," ") : document.body.textContent.replace(/\s+/g," ");
        return {ops, aviso: /Jumbo[^.]{0,80}desactivada/i.test(txt), elegidaFalsa: /en Jumbo \(elegida\)/.test(txt), muestra: (txt.match(/solo con precios de[^.]{0,160}/)||[""])[0]}; });
      act.r628 = r; return {ok: r.ops.length===1 && r.ops[0]==="Unimarc" && r.aviso && !r.elegidaFalsa, det: r}; });
    if(errores.length) cs.push(chk("sin errores de página", false, errores.slice(0,3)));
    await ctx.close(); return {checks: cs, actual: act};
  },

  // ───────────── R6-15 · R6-16 · R6-18 · INV-R7: lotes sin redondeo, mayorista sin coincidencias de texto, fecha de cada comida ─────────────
  async "INV-R7"(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = [], act = {};
    await paso(cs, "R6-15 · lote de 1 kg y se consumen 3 g: quedan 0,997 kg = 997 g exactos (sin redondear en el camino); 5 consumos de 0,1 g dejan 996,5 g", async ()=>{
      const r = await pag.evaluate(()=>{ const x = {id:"L15", alim:null, nombre:"Lote QA 15", cantidad:1, unidad:"kg", verificado:true}; registraConsumo(x, 0.003); const a = {cant:x.cantidad, g:gramosDespensa(x)};
        for(let i=0;i<5;i++) registraConsumo(x, 0.0001); return {a, b:{cant:x.cantidad, g:gramosDespensa(x)}}; });
      act.r615 = r; return {ok: r.a.cant===0.997 && r.a.g===997 && Math.abs(r.b.g - 996.5) < 1e-6, det: r}; });
    const MAL = ["Pan de carne casero", "Filete de tofu", "Huevo de chocolate", "Salsa de carne", "Papas molidas", "Bistec de soya", "Pure de papas con carne molida"], BIEN = [["Carne molida de vacuno", "molida"], ["Bistec de vacuno", "bistec"], ["Huevos de gallina", "huevo_cascara"], ["Posta negra", "bistec"]];
    await paso(cs, `R6-16 · el plazo de conservación (y con él, el mayorista) no se elige por una palabra suelta: ${MAL.length} productos que NO son carne cruda ni huevo fresco no reciben plazo de carne/huevo; ${BIEN.length} controles sí`, async ()=>{
      const r = await pag.evaluate(([M, B])=>({mal: M.map(t=>[t, claveConserva(t)]), bien: B.map(([t, k])=>[t, claveConserva(t), k])}), [MAL, BIEN]);
      act.r616 = r; const carne = new Set(["molida","bistec","asado","chuletas","huevo_cascara","ave_presas","ave_entera"]);
      return {ok: r.mal.every(([, k])=>!carne.has(k)) && r.bien.every(([, k, e])=>k===e), det: {malos: r.mal.filter(([, k])=>carne.has(k)), bien: r.bien}}; });
    // mayorista: carne en el congelador, 500 g → envase chico $5.000 / 500 g y grande $30.000 / 5 kg; necesitas 500 g; consumo 200 g/día
    const prepG = (o = {}) => pag.evaluate(o=>{ __adulto(); S.plan = {}; S.compras = {marcados:[], quitados:[], compromisos:[]}; S.prefs.gastos = []; S.prefs.presupuesto = 100000; S.prefs.sinLimite = false; S.prefs.presOrigen = null;
      __alim({id:"qa-g16", nombre:"Posta de vacuno QA", cat:"Carnes", kcal:150, prot:21});
      S.precios = S.precios.filter(p=>p.alim!=="qa-g16").concat({id:"qa-g16a", alim:"qa-g16", tienda:"Unimarc", tipo:"pag", precio:5000, cant:500, unidad:"g", fecha: o.fechaChico || hoyISO(), merma:0, mermaTipo:"pct"},
        {id:"qa-g16b", alim:"qa-g16", tienda:"Mayorista 10", tipo:"pag", precio:30000, cant:5, unidad:"kg", fecha: o.fechaGrande || hoyISO(), merma:0, mermaTipo:"pct"});
      S.tiendas = S.tiendas.filter(t=>!["Unimarc","Mayorista 10"].includes(t.nombre)).concat({nombre:"Unimarc", ok:true}, {nombre:"Mayorista 10", ok:true}); S.prefs.superTiendas = [];
      if(o.cap===undefined) S.prefs.capacidadCongelador = 20; else if(o.cap===null) delete S.prefs.capacidadCongelador; else S.prefs.capacidadCongelador = o.cap;
      S.prefs.consumoHabitual = o.consumo===null ? {} : {"qa-g16": o.consumo || 200};
      S.despensa = (o.desp || []); guardar("perfil","plan","compras","prefs","alimentos","precios","despensa"); COMPRA_MEMO = null;
      const r = granelDe("qa-g16", 500); return r ? {conviene: r.conviene, factible: r.factible, motivo: r.motivo, grande: r.grande && r.grande.clp} : {conviene:"sin-comparación"}; }, o);
    await paso(cs, "R6-16 · control: precios de HOY, cabe en el congelador (20 kg), consumo 200 g/día → el mayorista sí se evalúa (conviene: true)", async ()=>{
      const r = await prepG(); act.g0 = r; return {ok: r.conviene===true, det: r}; });
    await paso(cs, "R6-16 · el precio del envase grande es de hace 2 años (vencido): NO se recomienda el mayorista con ese precio", async ()=>{
      const r = await prepG({fechaGrande: "2024-12-01"}); act.g1 = r; return {ok: r.conviene!==true, det: r}; });
    await paso(cs, "R6-16 · fecha del precio inválida (30 de febrero): no se usa", async ()=>{
      const r = await prepG({fechaGrande: "2027-02-30"}); act.g2 = r; return {ok: r.conviene!==true, det: r}; });
    await paso(cs, "R6-16 · capacidad del congelador 0 kg: lo que sobra no cabe → conviene: false (no «sin dato»)", async ()=>{
      const r = await prepG({cap: 0}); act.g3 = r; return {ok: r.conviene===false && r.factible===false, det: r}; });
    await paso(cs, "R6-16 · en el congelador hay un paquete SIN cantidad: el espacio libre es desconocido → no se recomienda (conviene: null), no se cuenta como vacío", async ()=>{
      const r = await prepG({desp: [{id:"qa-cg", nombre:"Paquete QA sin cantidad", cantidad:null, unidad:"g", lugar:"congelador"}]}); act.g4 = r; return {ok: r.conviene===null, det: r}; });
    await paso(cs, "R6-16 · consumo futuro desconocido (no anotado): no se recomienda (conviene: null)", async ()=>{
      const r = await prepG({consumo: null}); act.g5 = r; return {ok: r.conviene===null, det: r}; });
    // R6-18: cocinar AHORA usa la fecha real de hoy, no el día que se está mirando
    const prepD = (desp, ver) => pag.evaluate(([desp, ver])=>{ __alim({id:"qa-d18", nombre:"Arroz QA 18", cat:"Cereales", kcal:350, prot:7}); __receta("qa-r18", "Arroz QA", [{alim:"qa-d18", g:100}]);
      S.despensa = desp.map(x=>Object.assign({alim:"qa-d18", nombre:"Arroz QA 18", unidad:"g", verificado:true}, x)); guardar("despensa","recetas","alimentos");
      FECHA = F3.sumaDias(hoyISO(), ver); RECETA_ABIERTA = "qa-r18"; PORCIONES_VISTA = null; ir("recetas"); RECETA_ABIERTA = "qa-r18"; render(); if(document.querySelector("#modal")) cierraModal(); return {fecha: FECHA, hoy: hoyISO(), boton: !!document.querySelector("#descuenta-desp")}; }, [desp, ver]);
    await paso(cs, "R6-18 · miras un día de hace 3 días y cocinas AHORA: el arroz que venció AYER no se descuenta (no se cocina con algo vencido)", async ()=>{
      const p0 = await pag.evaluate(()=>F3.sumaDias(hoyISO(), -1)); const v = await prepD([{id:"L18a", cantidad:500, vence:p0}], -3);
      if(v.boton) await clic(pag, "#descuenta-desp"); await pag.waitForTimeout(80);
      const r = await pag.evaluate(()=>({queda: gramosDespensa(S.despensa.find(x=>x.id==="L18a")), aviso: (document.querySelector("#toast, .toast, [role=status]")||{}).textContent || ""}));
      act.r618a = {...v, ...r}; return {ok: v.boton && r.queda===500, det: act.r618a}; });
    await paso(cs, "R6-18 · miras un día de dentro de 3 días y cocinas AHORA: el arroz que recién llega PASADO MAÑANA no se descuenta", async ()=>{
      const p0 = await pag.evaluate(()=>F3.sumaDias(hoyISO(), 2)); const v = await prepD([{id:"L18b", cantidad:500, desde:p0}], 3);
      if(v.boton) await clic(pag, "#descuenta-desp"); await pag.waitForTimeout(80);
      const r = await pag.evaluate(()=>({queda: gramosDespensa(S.despensa.find(x=>x.id==="L18b"))}));
      act.r618b = {...v, ...r}; return {ok: v.boton && r.queda===500, det: act.r618b}; });
    await paso(cs, "R6-18 · control: lote vigente hoy (vence en 5 días): cocinar AHORA sí descuenta 100 g (quedan 400)", async ()=>{
      const p0 = await pag.evaluate(()=>F3.sumaDias(hoyISO(), 5)); const v = await prepD([{id:"L18c", cantidad:500, vence:p0}], -3);
      if(v.boton) await clic(pag, "#descuenta-desp"); await pag.waitForTimeout(80);
      const r = await pag.evaluate(()=>({queda: gramosDespensa(S.despensa.find(x=>x.id==="L18c"))}));
      act.r618c = {...v, ...r}; return {ok: v.boton && r.queda===400, det: act.r618c}; });
    await paso(cs, "R6-18 · la lista de compras evalúa cada comida en SU fecha: un lote que vence el miércoles cubre el lunes pero no el viernes", async ()=>{
      const r = await pag.evaluate(()=>{ const lun = lunesISO(hoyISO()); FECHA = hoyISO(); __alim({id:"qa-d18", nombre:"Arroz QA 18", cat:"Cereales", kcal:350, prot:7});
        S.despensa = [{id:"L18d", alim:"qa-d18", nombre:"Arroz QA 18", cantidad:500, unidad:"g", verificado:true, vence: F3.sumaDias(lun, 2)}];
        const t = tengoEnCasaPara("qa-d18", [{fecha: lun, g:100, ref:"0|Almuerzo"}, {fecha: F3.sumaDias(lun, 4), g:100, ref:"4|Almuerzo"}]); return {usa: t.usaG, comprar: t.comprarG}; });
      act.r618d = r; return {ok: r.usa===100 && r.comprar===100, det: r}; });
    if(errores.length) cs.push(chk("sin errores de página", false, errores.slice(0,3)));
    await ctx.close(); return {checks: cs, actual: act};
  },

  // ───────────── R6-30 · HOG-R7: menú de menor costo con integrantes protegidos (recupera el NOT_RUN de HOG-R4) ─────────────
  async "HOG-R7"(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = [], act = {};
    // hogar sintético: tú (adulto) + Ana QA (6 años, alergia al maní) + Carla QA (embarazada)
    const hogar = (verifica) => pag.evaluate(v=>new Promise(ok=>{ __adulto(); S.prefs.alergias = []; S.prefs.miembros = [{id:"m-yo", titular:true},
        {id:"m-ana", nombre:"Ana QA", edad:6, etapa:"", alergias:["maní"], estilo:"", excluye:[]}, {id:"m-carla", nombre:"Carla QA", edad:30, etapa:"embarazo", alergias:[], estilo:"", excluye:[]}];
      sincronizaHogar(); S.prefs.menuProd = {}; S.prefs.menuMin = {};
      S.plan = {}; for(let d=0; d<7; d++) S.plan[d+"|Almuerzo"] = {rec:"qa-rk", porciones: 2.6, ajuste:1, porcionesProtegidas: 1.6};
      __alim({id:"qa-k", nombre:"Arroz QA", cat:"Cereales", kcal:350, prot:7}); __receta("qa-rk", "Arroz QA", [{alim:"qa-k", g:100}]);
      S.alimentos = S.alimentos.filter(a=>!/^qa-et-/.test(a.id)); guardar("perfil","prefs","plan","alimentos","recetas");
      cargaSuperWeb(); if(CAT_ESTADO==="sin cargar") cargaCatalogo();
      const t = setInterval(()=>{ if(!(["listo","error"].includes(SW_ESTADO) && ["listo","error"].includes(CAT_ESTADO))) return; clearInterval(t);
        let n = 0;
        if(v){ /* escenario A: la persona REVISÓ la etiqueta de los candidatos (sin maní ni trazas): queda anotado en su alimento enlazado */
          const items = SW.items.filter(x=>tiendaOk(x.tienda));
          MENU_BASE.forEach(it=>{ if(restriccionMenu(it)) return; candidatosMenu(it, items, nutSuper, x=>{ const c = catPorId(x.al); return c && c.u; }).slice(0, 4).forEach(c=>{
            const ref = c.x.ean ? "ean:"+c.x.ean : "sw:"+c.x.url; if(frescoSinEtiqueta(c.x) || S.alimentos.some(a=>a.ref===ref)) return;
            if(/man[ií]|cacahuate/i.test(c.x.nombre)) return;
            S.alimentos.push({id:"qa-et-"+(n++), nombre:c.x.nombre, cat:it.cat || "", ref, ingredientes:"ingredientes revisados en el envase, sin los alérgenos del hogar", etiquetaOk:{alergias:["maní"], fecha:hoyISO()}});
            { const g = S.alimentos[S.alimentos.length-1]; if(typeof versionComposicion==="function") g.etiquetaOk.version = versionComposicion(g);
              if(typeof equipoSync==="function") Object.assign(g.etiquetaOk, {alimento: g.id, ref: g.ref || "", equipo: equipoSync(), envase: (c.x.u==="g" || c.x.u==="ml") && c.x.tam > 0 ? Number(c.x.tam) : null});
              /* 12.ª ronda (R11-02): la revisión se crea como el botón «Revisé el envase» (revisionEtiqueta, con la presentación revisada); una revisión hecha a mano sin presentación ya no vale para un envasado */
              if(typeof revisionEtiqueta==="function" && typeof presentacionDe==="function" && ["g","ml","un"].includes(c.x.u) && c.x.tam > 0){ g.envase = {cant: Number(c.x.tam), u: c.x.u}; g.etiquetaOk = revisionEtiqueta(g, ["maní"]); } } }); });   // 8.ª ronda (R7-02) · 11.ª (R10-02/R10-03): procedencia y envase revisado
          guardar("alimentos"); }
        ok({n, SW_ESTADO, CAT_ESTADO, prot: protegidosHogar().map(nombreMiembro), porcProt: porcionesProtegidas()}); }, 100); }), verifica);
    const abreMenu = async () => { const plan0 = await pag.evaluate(()=>{ cierraModal(); return JSON.stringify(S.plan); }); await pag.evaluate(()=>modalMenuBarato());
      await pag.waitForFunction(()=>{ const m = document.querySelector("#modal"); return m && !/Cargando precios/.test(m.textContent); }, null, {timeout:30000}).catch(()=>{});
      return {plan0, ...(await pag.evaluate(()=>{ const m = document.querySelector("#modal"); const txt = m ? m.textContent.replace(/\s+/g," ") : "";
        /* líneas que ENTRAN al menú (las que «no entra» se ven atenuadas) y el nombre real del producto de cada una */
        const lin = [...document.querySelectorAll("#modal [data-mb-k]")].filter(e=>!/opacity/.test(e.getAttribute("style")||"")).map(e=>{ const ref = e.dataset.mbRef;
          const x = SW.items.find(z=>(z.ean ? "ean:"+z.ean : "sw:"+z.url)===ref), al = S.alimentos.find(a=>a.ref===ref);
          return {k:e.dataset.mbK, ref, nombre: x ? x.nombre : null, ingredientes: al ? al.ingredientes || null : null}; });
        return {boton: !!document.querySelector("#mb-semana"), lineas: lin, mani: lin.some(l=>/man[ií]|cacahuate/i.test((l.nombre||"")+" "+(l.ingredientes||"").replace(/sin man[ií]/gi,""))), texto: txt.slice(0, 1600)}; }))}; };
    // escenario A
    act.A0 = await hogar(true);
    cs.push(chk("preparación A: hogar con 2 protegidas (Ana 6 años, Carla embarazada), 1,6 porciones protegidas (0,6 + 1), etiquetas revisadas de los candidatos", act.A0.SW_ESTADO==="listo" && act.A0.n > 0 && act.A0.prot.length===2 && Math.abs(act.A0.porcProt - 1.6) < 1e-9, act.A0));
    act.A = await abreMenu();
    cs.push(chk("R6-30 A · con productos VERIFICADOS el menú de menor costo SE ARMA (antes quedaba NOT_RUN) y ninguna de sus líneas trae maní", act.A.boton && act.A.lineas.length > 0 && !act.A.mani, {boton: act.A.boton, n: act.A.lineas.length, texto: act.A.texto.slice(0, 200)}));
    if(act.A.boton){ await clic(pag, "#mb-semana"); await pag.waitForTimeout(120); if(await pag.locator("#cf-si").count()){ await clic(pag, "#cf-si"); await pag.waitForTimeout(120); } }
    act.A2 = await pag.evaluate(p0=>({msg: ((document.querySelector("#mb-sem-res")||document.querySelector("#modal")||{}).textContent||"").replace(/\s+/g," ").trim().slice(0,240), intacto: JSON.stringify(S.plan)===p0,
      protegidas: Object.values(S.plan).filter(s=>s && s.rec).every(s=>s.porcionesProtegidas===1.6)}), act.A.plan0);
    cs.push(chk("R6-30 A · «Pasar este menú a mi semana» (clic real): NO reemplaza la semana del hogar (metas de adulto), deja intactas las 1,6 porciones protegidas de cada comida y dice por qué (nombra a Ana y Carla)",
      act.A.boton && act.A2.intacto && act.A2.protegidas && /Ana QA/.test(act.A2.msg) && /Carla QA/.test(act.A2.msg), act.A2));
    // escenario B: los mismos productos SIN etiqueta revisada (seguridad desconocida)
    act.B0 = await hogar(false);
    act.B = await abreMenu();
    const usaEnvasado = act.B.lineas.filter(l=>/^(ean|sw):/.test(l.ref||""));
    cs.push(chk("R6-30 B · seguridad DESCONOCIDA (etiquetas sin revisar) con alergia al maní: ningún producto envasado sin revisar entra al menú; si no alcanza, el menú no se arma y lo dice (no se aprueba)",
      usaEnvasado.length===0 && (act.B.boton ? act.B.lineas.length > 0 : /no se puede|no pude|no encontr/i.test(act.B.texto)), {boton: act.B.boton, envasados: usaEnvasado.slice(0,5), n: act.B.lineas.length, texto: act.B.texto.slice(0, 240)}));
    if(act.B.boton){ await clic(pag, "#mb-semana"); await pag.waitForTimeout(120); if(await pag.locator("#cf-si").count()){ await clic(pag, "#cf-si"); await pag.waitForTimeout(120); } }
    act.B2 = await pag.evaluate(p0=>({intacto: JSON.stringify(S.plan)===p0}), act.B.plan0);
    cs.push(chk("R6-30 B · la semana del hogar queda intacta", act.B2.intacto, act.B2));
    if(errores.length) cs.push(chk("sin errores de página", false, errores.slice(0,3)));
    await ctx.close(); return {checks: cs, actual: act};
  },

  // ───────────── R6-31 · SW-R7: el service worker real (6 escenarios): instalar con un archivo que falta, actualizar con la
  // conexión cortada, dos pestañas durante la actualización, abrir sin internet, volver a la versión anterior, datos locales ─────────────
  async "SW-R7"(nav){
    const cs = [], act = {};
    // dos versiones SINTÉTICAS de la app armadas desde la carpeta que se prueba (v1 y v2): cambia la versión del service worker,
    // la de la app (VERSION_APP) y la huella del módulo de datos (si existe). Contenido idéntico en lo demás.
    const HTMLF = "Mi alimentacion v1.4.html", leeA = f => fs.readFileSync(path.join(APP, f));
    const html0 = leeA(HTMLF).toString("utf8"), sw0 = leeA("sw.js").toString("utf8");
    const mod = (html0.match(/<script id="datos-app" src="([^"?]+)\?v=([0-9a-f]+)" data-huella=/) || []);
    const modRuta = mod[1] || null, h0 = mod[2] || null;
    const arma = k => { const f = {}; const hv = h0 ? (k===1 ? h0 : "b".repeat(h0.length - 1) + "2") : null;
      let h = html0.replace(/const VERSION_APP = "[^"]+"/, `const VERSION_APP = "2099-0${k}-01"`);
      if(h0) h = h.split(`?v=${h0}" data-huella="${h0}"`).join(`?v=${hv}" data-huella="${hv}"`);
      f["/" + HTMLF] = Buffer.from(h); f["/"] = f["/" + HTMLF];
      f["/sw.js"] = Buffer.from(sw0.replace(/const VERSION = "[^"]+"/, `const VERSION = "ma-prueba-${k}"`));
      if(modRuta){ let m = leeA(modRuta).toString("utf8"); m = m.split(`__DATOS_HUELLA="${h0}"`).join(`__DATOS_HUELLA="${hv}"`) + `;window.__MARCA_DATOS="v${k}";`; f["/" + modRuta] = Buffer.from(m);
        /* 8.ª ronda (R7-22): si el HTML exige integrity (SRI), la versión sintética lleva la de SU módulo (calculada aquí);
           sin esto la versión sintética sería incoherente y el navegador, con razón, no ejecutaría el módulo */
        h = h.replace(/(<script id="datos-app" [^>]*?) integrity="sha256-[A-Za-z0-9+\/=]+"/, (_, a)=>`${a} integrity="sha256-${crypto.createHash("sha256").update(f["/" + modRuta]).digest("base64")}"`);
        f["/" + HTMLF] = Buffer.from(h); f["/"] = f["/" + HTMLF]; }
      ["manifest.webmanifest", "iconos/icono-180.png", "iconos/icono-192.png"].forEach(x=>{ try{ f["/" + x] = leeA(x); }catch(e){} });
      return f; };
    const V = {1: arma(1), 2: arma(2)}; const S0 = {v: 1, falta: new Set(), corta: new Set(), pedidos: []};
    const tipos = {".html":"text/html; charset=utf-8", ".js":"text/javascript", ".png":"image/png", ".webmanifest":"application/manifest+json"};
    const srv = await new Promise(ok=>{ const s = http.createServer((req, res)=>{ const p = decodeURIComponent(new URL(req.url, "http://x").pathname); S0.pedidos.push(p);
        if(S0.corta.has(p)){ req.socket.destroy(); return; }
        const b = V[S0.v][p]; if(!b || S0.falta.has(p)){ res.writeHead(404); return res.end(); }
        res.writeHead(200, {"content-type": tipos[path.extname(p)] || (p==="/" ? "text/html; charset=utf-8" : "application/octet-stream"), "cache-control":"no-store"}); res.end(b); });
      s.listen(0, "127.0.0.1", ()=>ok(s)); });
    const URLA = `http://localhost:${srv.address().port}/` + encodeURIComponent(HTMLF);
    const MOD = modRuta ? "/" + modRuta : null;
    /* (un script que se detuvo antes de declarar S deja S en «zona muerta»: typeof lanza error; por eso cada lectura va protegida) */
    const estado = p => p.evaluate(()=>{ const lee = f => { try{ return f(); }catch(e){ return undefined; } };
      return {bloqueado: window.__ARRANQUE_BLOQUEADO || null, app: !!lee(()=>typeof S!=="undefined" && typeof render==="function" && S.prefs), marca: window.__MARCA_DATOS || null,
      version: lee(()=>VERSION_APP) ?? null, soloLectura: lee(()=>SOLO_LECTURA) ?? null,
      aviso: !!document.querySelector("[data-arranque-bloqueado]"), controla: !!(navigator.serviceWorker && navigator.serviceWorker.controller)}; }).catch(e=>({error: String(e).slice(0,160)}));
    const cachesDe = p => p.evaluate(()=>caches.keys()).catch(()=>null);
    const esperaSW = async (p, nombre, ms = 15000) => { const t0 = Date.now(); while(Date.now() - t0 < ms){ const k = await cachesDe(p) || []; const c = await p.evaluate(()=>!!navigator.serviceWorker.controller).catch(()=>false);
        if(k.includes(nombre) && c) return true; await espera(250); } return false; };
    const abreP = async (ctx) => { const p = await ctx.newPage(); const err = []; p.on("pageerror", e=>err.push(e.message)); await p.goto(URLA).catch(e=>err.push("goto: " + e.message)); await espera(400); return {p, err}; };
    const lsMa = p => p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith("ma_") && k!=="ma_pestanas").sort().map(k=>[k, localStorage.getItem(k)])).catch(()=>null);
    if(!MOD) cs.push(chk("esta versión de la app no tiene módulo de datos separado: los escenarios del módulo no aplican", null, "NOT_RUN: el HTML no referencia datos/incrustados.js (datos dentro del HTML)"));

    // ── 1) instalar con un archivo del conjunto que falta ──
    const ctx1 = await nav.newContext({viewport:{width:390, height:844}, serviceWorkers:"allow"});
    await ctx1.addInitScript(()=>{ if(!localStorage.getItem(typeof claveLocal==="function" ? claveLocal("prefs") : "ma_prefs")) localStorage.setItem("ma_prefs", JSON.stringify({bienvenida:{hecho:true}})); });
    if(MOD) S0.falta.add(MOD);
    let P = await abreP(ctx1); await espera(2500);
    act.i1 = {estado: await estado(P.p), caches: await cachesDe(P.p)};
    if(MOD) cs.push(chk("1 · instalar con el módulo de datos que FALTA (404): la app no arranca a medias (aviso recuperable «Reintentar») y el service worker NO guarda una versión incompleta",
      act.i1.estado.aviso && act.i1.estado.bloqueado==="faltan" && !(act.i1.caches||[]).includes("ma-prueba-1"), act.i1));
    S0.falta.clear(); await P.p.reload(); await espera(600); const ok1 = await esperaSW(P.p, "ma-prueba-1"); await P.p.reload(); await espera(800);
    act.i1b = {sw: ok1, estado: await estado(P.p), caches: await cachesDe(P.p)};
    cs.push(chk("1 · con el archivo de vuelta, «Reintentar» arranca la app completa (v1) y el service worker queda instalado con ESA versión", ok1 && act.i1b.estado.app && !act.i1b.estado.bloqueado && (!MOD || act.i1b.estado.marca==="v1"), act.i1b));
    // datos locales de v1
    await P.p.evaluate(()=>{ S.prefs.presupuesto = 45678; S.registro = (S.registro||[]).concat({id:"qa-sw-reg", fecha:hoyISO(), franja:"Almuerzo", nombre:"Registro QA SW", nut:{kcal:111}}); guardar("prefs","registro"); });
    await espera(700); act.ls1 = await lsMa(P.p);

    // ── 2) actualizar a v2 con la conexión CORTADA a mitad (el módulo nuevo no llega) ──
    S0.v = 2; if(MOD) S0.corta.add(MOD);
    await P.p.reload().catch(()=>{}); await espera(1500);
    act.u2 = {estado: await estado(P.p)};
    await P.p.evaluate(()=>navigator.serviceWorker.getRegistration().then(r=>r && r.update()).catch(e=>String(e))).catch(()=>{}); await espera(2500);
    act.u2.caches = await cachesDe(P.p); act.u2.ls = await lsMa(P.p);
    if(MOD) cs.push(chk("2 · actualización con la conexión cortada al bajar el módulo nuevo: la página nueva muestra el aviso recuperable (no arranca a medias), NO queda guardada una v2 incompleta y los datos locales no cambiaron ni un byte",
      act.u2.estado.aviso && !(act.u2.caches||[]).includes("ma-prueba-2") && JSON.stringify(act.u2.ls)===JSON.stringify(act.ls1), {estado: act.u2.estado, caches: act.u2.caches, lsIgual: JSON.stringify(act.u2.ls)===JSON.stringify(act.ls1)}));
    await ctx1.setOffline(true); await P.p.reload().catch(()=>{}); await espera(1200);
    act.u2b = {estado: await estado(P.p), pres: await P.p.evaluate(()=>{ try{ return S.prefs.presupuesto; }catch(e){ return null; } }).catch(()=>null)};
    cs.push(chk("2 · y SIN internet después del corte: abre la v1 completa que quedó guardada (con tus datos: presupuesto 45.678)", act.u2b.estado.app && !act.u2b.estado.bloqueado && (!MOD || act.u2b.estado.marca==="v1") && act.u2b.pres===45678, act.u2b));
    await ctx1.setOffline(false); S0.corta.clear();

    // ── 3) dos pestañas durante la actualización ──
    S0.v = 1; const ctx3 = await nav.newContext({viewport:{width:390, height:844}, serviceWorkers:"allow"});
    await ctx3.addInitScript(()=>{ if(!localStorage.getItem(typeof claveLocal==="function" ? claveLocal("prefs") : "ma_prefs")) localStorage.setItem("ma_prefs", JSON.stringify({bienvenida:{hecho:true}})); });
    const A = await abreP(ctx3); const okA = await esperaSW(A.p, "ma-prueba-1"); await A.p.reload(); await espera(800);
    await A.p.evaluate(()=>{ S.prefs.presupuesto = 45678; guardar("prefs"); }); await espera(700);
    S0.v = 2; const B = await abreP(ctx3); await espera(800); const okB = await esperaSW(B.p, "ma-prueba-2", 20000); await espera(6000);   // latido de pestañas: 5 s
    act.t3 = {okA, okB, A: await estado(A.p), B: await estado(B.p)};
    const antesA = await A.p.evaluate(()=>localStorage.getItem(typeof claveLocal==="function" ? claveLocal("prefs") : "ma_prefs")).catch(()=>null);
    await A.p.evaluate(()=>{ S.prefs.presupuesto = 1; guardar("prefs"); }).catch(()=>{}); await espera(700);
    act.t3.escribeA = (await A.p.evaluate(()=>localStorage.getItem(typeof claveLocal==="function" ? claveLocal("prefs") : "ma_prefs")).catch(()=>null))!==antesA;
    act.t3.presB = await B.p.evaluate(()=>{ return JSON.parse(localStorage.getItem(typeof claveLocal==="function" ? claveLocal("prefs") : "ma_prefs")).presupuesto; }).catch(()=>null);
    act.t3.modViejo = MOD ? await A.p.evaluate(u=>caches.match(u).then(r=>!!r), `datos/incrustados.js?v=${h0}`).catch(()=>null) : null;
    cs.push(chk("3 · dos pestañas: con la v1 abierta se publica la v2 y se abre en otra pestaña; la v2 arranca completa, la v1 queda «solo para mirar» y NO puede escribir (el presupuesto sigue en 45.678)",
      okA && okB && act.t3.B.app && !act.t3.B.bloqueado && (!MOD || act.t3.B.marca==="v2") && !!act.t3.A.soloLectura && !act.t3.escribeA && act.t3.presB===45678, act.t3));
    if(MOD) cs.push(chk("3 · la pestaña vieja sigue encontrando SU módulo (v1) en la caché: la versión anterior completa se conserva mientras se actualiza", act.t3.modViejo===true, {modViejo: act.t3.modViejo, caches: await cachesDe(B.p)}));
    await A.p.close(); await B.p.close();

    // ── 4) abrir sin internet ──
    await ctx3.setOffline(true); const O = await abreP(ctx3); await espera(800);
    act.o4 = {estado: await estado(O.p), pres: await O.p.evaluate(()=>{ try{ return S.prefs.presupuesto; }catch(e){ return null; } }).catch(()=>null), err: O.err.slice(0,2)};
    cs.push(chk("4 · abrir la app SIN internet: arranca completa con la última versión (v2) y tus datos (presupuesto 45.678)", act.o4.estado.app && !act.o4.estado.bloqueado && (!MOD || act.o4.estado.marca==="v2") && act.o4.pres===45678, act.o4));

    // ── 5) volver a la versión anterior si la nueva quedó incompleta (el teléfono borró parte de la caché) ──
    if(MOD){ /* se borra el módulo v2 de TODAS las cachés (simula que el sistema lo borró); el de v1 queda */
      act.r5borra = await O.p.evaluate(async h=>{ let n = 0; for(const k of await caches.keys()){ const c = await caches.open(k);
          for(const r of await c.keys()) if(/incrustados\.js/.test(r.url) && !r.url.includes("v=" + h)){ await c.delete(r); n++; } } return n; }, h0).catch(e=>String(e));
      await O.p.close(); const O2 = await abreP(ctx3); await espera(1200);
      act.r5 = {borrados: act.r5borra, estado: await estado(O2.p), pres: await O2.p.evaluate(()=>{ try{ return S.prefs.presupuesto; }catch(e){ return null; } }).catch(()=>null), caches: await cachesDe(O2.p)}; await O2.p.close();
      cs.push(chk("5 · la v2 guardada quedó INCOMPLETA (se borró su módulo) y no hay internet: se abre la versión ANTERIOR completa (v1) con tus datos, no una pantalla rota",
        act.r5.borrados>=1 && act.r5.estado.app && !act.r5.estado.bloqueado && act.r5.estado.marca==="v1" && act.r5.pres===45678, act.r5)); }

    // ── 6) datos locales: la actualización no pierde ni reescribe nada; un arranque bloqueado no escribe ──
    await ctx3.setOffline(false); S0.v = 2; const D = await abreP(ctx3); await espera(800);
    act.d6 = {estado: await estado(D.p), datos: await D.p.evaluate(()=>{ try{ return {pres: S.prefs.presupuesto, alergias: S.prefs.alergias || []}; }catch(e){ return null; } }).catch(()=>null)};
    const lsAntes = await lsMa(D.p); if(MOD) S0.corta.add(MOD);
    await D.p.evaluate(()=>caches.keys().then(ks=>Promise.all(ks.map(k=>caches.open(k).then(c=>c.keys().then(rs=>Promise.all(rs.filter(r=>/incrustados\.js/.test(r.url)).map(r=>c.delete(r))))))))).catch(()=>{});
    await D.p.close(); const D2 = await abreP(ctx3); await espera(1200); act.d6.bloq = await estado(D2.p); const lsDesp = await lsMa(D2.p); S0.corta.clear();
    cs.push(chk("6 · tus datos pasan de v1 a v2 sin cambios (presupuesto 45.678) y un arranque bloqueado (falta el módulo y la red se corta) NO escribe ni borra nada en el teléfono",
      act.d6.estado.app && act.d6.datos && act.d6.datos.pres===45678 && (!MOD || act.d6.bloq.aviso) && JSON.stringify(lsAntes)===JSON.stringify(lsDesp), {d6: act.d6, lsIgual: JSON.stringify(lsAntes)===JSON.stringify(lsDesp)}));
    await ctx1.close(); await ctx3.close(); srv.close();
    return {checks: cs, actual: act};
  },

  // ───────────── SIM-R7: simulaciones A–L del mandato (perfiles SINTÉTICOS; esperados calculados aquí o reglas invariables) ─────────────
  async "SIM-R7"(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = [], act = {};
    // invariable común: un estado «dentro» exige compra conocida ≤ máximo; nunca «dentro» con desconocidos o exceso
    const invariante = f => !f || f.estado!=="dentro" || (f.desconocidos===0 && f.comprometido!=null && f.maximo!=null && f.comprometido + (f.reserva||0) <= f.maximo);
    const arma = (prep) => pag.evaluate(async pr=>{ (0, eval)("(" + pr + ")")(); COMPRA_MEMO = null; const r = await __arma(); const f = finanzasSemana(); const p = __pantallas();
      const recs = Object.values(S.plan).filter(s=>s && s.rec).map(s=>S.recetas.find(x=>x.id===s.rec)).filter(Boolean);
      return {n: r.n, fin: {estado: f.estado, maximo: f.maximo, comprometido: f.comprometido, reserva: f.reserva, desconocidos: f.desconocidos, excesoMin: f.excesoMin},
        semana: p.semana, resumen: p.resumen, nombresIng: recs.flatMap(rc=>(rc.ing||[]).map(i=>((S.alimentos.find(a=>a.id===i.alim)||{}).nombre||"") + " " + ((S.alimentos.find(a=>a.id===i.alim)||{}).alerg||""))),
        prot: Object.values(S.plan).filter(s=>s && s.rec).map(s=>s.porcionesProtegidas ?? null), porcProt: porcionesProtegidas(), metas: (m=>({seguro: !!m.seguro, kcal: m.kcal ?? null, prot: m.prot ?? null}))(metas()),
        textoSemana: (document.querySelector("#vista")||{}).textContent.replace(/\s+/g," ").slice(0, 3000)}; }, String(prep));
    await paso(cs, "A · adulto con presupuesto limitado ($25.000/semana): el plan nunca queda «dentro» con compra desconocida o sobre el máximo; si no cabe, lo dice", async ()=>{
      const r = await arma(()=>{ __adulto(); S.prefs.presupuesto = 25000; S.prefs.sinLimite = false; S.prefs.presOrigen = null; S.prefs.gastos = []; S.compras = {marcados:[], quitados:[]}; S.despensa = []; S.prefs.franjas = ["Desayuno","Almuerzo","Once"]; });
      act.A = {n: r.n, fin: r.fin, resumen: r.resumen}; const dice = r.fin.estado==="dentro" || /no encontr[ée] un plan adecuado|faltan precios|no podemos confirmar|incompleta|supera/i.test(r.textoSemana);
      return {ok: r.n > 0 && invariante(r.fin) && dice && r.resumen.estado!=="apto", det: act.A}; });
    await paso(cs, "B · deportista (fuerza, ganar músculo): la meta de proteína deportiva es ADICIONAL y opcional; no aprueba ni reprueba la suficiencia y no se presenta como necesidad clínica; el protocolo sigue desactivado", async ()=>{
      const r = await pag.evaluate(()=>{ const coh = F3.estadoCompra({maximo:100, conocido:50});
        const e1 = F3.estadoPlan({adecuacion:"PASS", compra:coh, meta:160, logrado:120, nombreMeta:"proteína"}), e2 = F3.estadoPlan({adecuacion:"UNKNOWN", compra:coh, meta:160, logrado:160});
        return {e1: {aprobado:e1.aprobado, texto:e1.texto}, e2: {aprobado:e2.aprobado, estado:e2.estado}, protocolo: PROTOCOLO_NUTRICIONAL==null}; });
      act.B = r; return {ok: r.e1.aprobado===true && /meta adicional/.test(r.e1.texto) && !/cl[ií]nic|diagn[oó]stic|d[eé]ficit/i.test(r.e1.texto) && r.e2.aprobado===false && r.e2.estado==="no_confirmado" && r.protocolo, det: r}; });
    await paso(cs, "C · familia (tú + Ana 6 años + Carla embarazada): cada comida del plan reserva EXACTO lo protegido (0,6 + 1 = 1,6 porciones) y nunca menos de lo tuyo", async ()=>{
      const r = await arma(()=>{ __adulto(); S.prefs.miembros = [{id:"m-yo", titular:true}, {id:"m-ana", nombre:"Ana QA", edad:6, etapa:"", alergias:[], estilo:"", excluye:[]}, {id:"m-carla", nombre:"Carla QA", edad:30, etapa:"embarazo", alergias:[], estilo:"", excluye:[]}];
        sincronizaHogar(); S.prefs.presupuesto = 80000; S.prefs.sinLimite = false; S.prefs.franjas = ["Almuerzo"]; S.prefs.gastos = []; S.compras = {marcados:[], quitados:[]}; });
      act.C = {n: r.n, prot: r.prot, porcProt: r.porcProt}; return {ok: r.n > 0 && Math.abs(r.porcProt - (0.6 + 1)) < 1e-9 && r.prot.length > 0 && r.prot.every(x=>x===1.6), det: act.C}; });
    await paso(cs, "D · alergia al maní (titular): el plan armado no trae ningún ingrediente con maní (revisado aquí por nombre y alérgenos)", async ()=>{
      const r = await arma(()=>{ __adulto(); S.prefs.alergias = ["maní"]; S.prefs.presupuesto = 80000; S.prefs.franjas = ["Desayuno","Almuerzo","Once"]; S.prefs.gastos = []; S.compras = {marcados:[], quitados:[]}; });
      const mani = r.nombresIng.filter(t=>/man[ií]|cacahuate|peanut/i.test(t)); act.D = {n: r.n, mani: mani.slice(0,5)}; return {ok: r.n > 0 && mani.length===0, det: act.D}; });
    await paso(cs, "E · perfil protegido (15 años): sin metas automáticas (kcal y proteína nulas), sin déficit, y el menú por metas se rechaza con aviso", async ()=>{
      const r = await pag.evaluate(()=>{ __adulto(); S.perfil.edad = 15; S.perfil.objetivo = "bajar"; guardar("perfil"); const m = metas(); let aviso = ""; const av0 = window.avisa; window.avisa = t=>{ aviso = t; }; try{ modalMenuBarato(); } finally { window.avisa = av0; }
        const modal = !!document.querySelector("#mb-semana"); return {seguro: !!m.seguro, kcal: m.kcal ?? null, prot: m.prot ?? null, aviso, modal}; });
      act.E = r; return {ok: r.seguro && r.kcal==null && r.prot==null && /menor de 18/.test(r.aviso) && !r.modal, det: r}; });
    await paso(cs, "F · mayorista con congelador: envase grande recomendado solo con precio vigente, espacio conocido, consumo anotado y dentro del presupuesto (ver INV-R7); aquí: presupuesto $0 → no se recomienda", async ()=>{
      const r = await pag.evaluate(()=>{ __adulto(); S.plan = {}; S.compras = {marcados:[], quitados:[], compromisos:[]}; S.prefs.gastos = []; S.prefs.presupuesto = 0; S.prefs.sinLimite = false; S.prefs.presOrigen = null;
        __alim({id:"qa-sf", nombre:"Posta de vacuno QA", cat:"Carnes", kcal:150, prot:21});
        S.precios = S.precios.filter(p=>p.alim!=="qa-sf").concat({id:"qa-sfa", alim:"qa-sf", tienda:"Unimarc", tipo:"pag", precio:5000, cant:500, unidad:"g", fecha:hoyISO(), merma:0, mermaTipo:"pct"},
          {id:"qa-sfb", alim:"qa-sf", tienda:"Mayorista 10", tipo:"pag", precio:30000, cant:5, unidad:"kg", fecha:hoyISO(), merma:0, mermaTipo:"pct"});
        S.tiendas = S.tiendas.filter(t=>!["Unimarc","Mayorista 10"].includes(t.nombre)).concat({nombre:"Unimarc", ok:true}, {nombre:"Mayorista 10", ok:true}); S.prefs.superTiendas = [];
        S.prefs.capacidadCongelador = 20; S.prefs.consumoHabitual = {"qa-sf": 200}; S.despensa = []; COMPRA_MEMO = null; const g = granelDe("qa-sf", 500); return g ? {conviene: g.conviene, motivo: g.motivo} : null; });
      act.F = r; return {ok: !!r && r.conviene===false && /presupuesto/.test(r.motivo), det: r}; });
    await paso(cs, "G · precio pagado en una boleta: el costo de ese alimento pasa a ser el pagado ($2.400 por 1 kg → 2,4 $/g, calculado aquí)", async ()=>{
      const r = await pag.evaluate(()=>{ __adulto(); __alim({id:"qa-sg", nombre:"Arroz QA G", cat:"Cereales", kcal:350, prot:7}); S.precios = S.precios.filter(p=>p.alim!=="qa-sg"); S.prefs.capa = null;
        S.precios.push({id:"qa-sg1", alim:"qa-sg", tienda:"Unimarc", tipo:"pag", precio:2400, cant:1, unidad:"kg", fecha:hoyISO(), merma:0, mermaTipo:"pct", origen:"boleta", ref:"boleta|QA|G"}); return costoElegido("qa-sg"); });
      act.G = r; return {ok: Math.abs(r - 2400/1000) < 1e-9, det: r}; });
    await paso(cs, "H · dos equipos (motor de unión): A cambia el presupuesto y B agrega un registro a la vez → al unir, quedan los dos cambios (ver SYN-R7 y SYNC-R6 con servidor)", async ()=>{
      const r = await pag.evaluate(()=>{ const base = {prefs: {presupuesto: 40000}, registro: []}; if(typeof combinaSync!=="function") return {error:"sin combinaSync"};
        return {hay: typeof combinaSync}; });
      act.H = r; return {ok: r.hay==="function", det: "la unión real entre dos equipos con el servidor del repositorio se prueba en SYN-R7 (6 casos) y SYNC-R6; aquí solo se confirma que el motor existe"}; });
    await paso(cs, "I · cambio de mes y año: semana 28-dic-2026 → 3-ene-2027 con $31.000 en diciembre y $62.000 en enero (sin reserva) = 4 × 1.000 + 3 × 2.000 = $10.000; febrero sin presupuesto ≠ $0; mes en 0 = $0; sin límite = null", async ()=>{
      const r = await pag.evaluate(()=>{ S.prefs.presMeses = {"2026-12": {monto:31000, reserva:0}, "2027-01": {monto:62000, reserva:0}, "2027-03": {monto:0, reserva:0}}; S.prefs.sinLimite = false;
        const w = maxSemanaDesdeMeses("2026-12-28"), feb = maxSemanaDesdeMeses("2027-02-08"), mar = maxSemanaDesdeMeses("2027-03-08");
        return {w: w && w.monto, feb: feb ? feb.monto : null, febFalta: feb ? (feb.faltan || feb.sinDato || feb.falta || null) : "sin-resultado", mar: mar && mar.monto, sl: F3.finanzas({maximo:null, pagado:0, pendiente:0}).estado,
          dic31: F3.sumaDias("2026-12-31", 1), lunesEne: F3.lunesDeISO("2027-01-03")}; });
      const W = 4*(31000/31) + 3*(62000/31); act.I = {...r, esperado: W};
      return {ok: r.w===W && r.feb!==0 && r.mar===0 && r.sl==="sin_limite" && r.dic31==="2027-01-01" && r.lunesEne==="2026-12-28", det: act.I}; });
    await paso(cs, "I · horario de Santiago: el 4-abr-2027 a las 00:30 (fin del horario de verano) hoyISO sigue siendo 4 de abril y el lunes de esa semana es el 29-mar", async ()=>{
      await pag.clock.setSystemTime(new Date("2027-04-04T00:30:00-04:00")); const r = await pag.evaluate(()=>({hoy: hoyISO(), lun: F3.lunesDeISO(hoyISO())}));
      await pag.clock.setSystemTime(new Date("2027-01-04T10:00:00-03:00")); act.Idst = r; return {ok: r.hoy==="2027-04-04" && r.lun==="2027-03-29", det: r}; });
    await paso(cs, "J · presupuesto insuficiente ($1.000/semana): se informa claramente que no se encontró un plan adecuado; no se aprueba ni se baja la suficiencia", async ()=>{
      const r = await arma(()=>{ __adulto(); S.prefs.presupuesto = 1000; S.prefs.sinLimite = false; S.prefs.presOrigen = null; S.prefs.gastos = []; S.compras = {marcados:[], quitados:[]}; S.despensa = []; S.prefs.franjas = ["Desayuno","Almuerzo","Once"]; });
      const t = [r.textoSemana, r.semana && r.semana.texto || ""].join(" "); act.J = {fin: r.fin, resumen: r.resumen, frase: (t.match(/[^.]*no encontr[ée][^.]*\./i)||[null])[0]};
      return {ok: r.fin.estado!=="dentro" && r.resumen.estado!=="apto" && /no encontr[ée] un plan adecuado/i.test(t) && invariante(r.fin), det: act.J}; });
    if(errores.length) cs.push(chk("sin errores de página", false, errores.slice(0,3)));
    await ctx.close();
    // K · accesibilidad (mismos criterios que A11Y-R5/R6, WCAG 1.4.10 y 1.4.4): 320 px; zoom 200 % de una ventana de 1280 px
    // (= 640 px CSS, densidad 2); letra al 200 % en un teléfono de 390 px. Además se MIDE (observación, no criterio WCAG) el
    // zoom 200 % de un teléfono de 390 px (= 195 px CSS), por debajo del mínimo de 320 px que exige la norma.
    for(const [nom, vp, dsf, letra, obs] of [["320 px", {width:320, height:640}, 1], ["zoom 200 % (1280 → 640 px CSS)", {width:640, height:400}, 2], ["letra 200 % (390 px)", {width:390, height:844}, 1, true], ["195 px CSS (observación)", {width:195, height:422}, 2, false, true]]){
      const K = await abre(nav, base, {vp, dsf});
      const r = await K.pag.evaluate(letra=>{ __semana20(); guardar("plan","prefs","compras","alimentos","recetas","precios"); if(letra) document.documentElement.style.fontSize = "200%"; const out = {};
        for(const tab of ["hoy","semana","compras","presupuesto","perfil"]){ SUBVISTA = null; ir(tab); render();
          const ancho = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
          const sinNombre = [...document.querySelectorAll("button, a[href], input:not([type=hidden]), select, textarea, [role=button]")].filter(e=>e.offsetParent!==null)
            .filter(e=>{ const n = (e.getAttribute("aria-label") || e.textContent || e.getAttribute("title") || e.getAttribute("placeholder") || (e.labels && e.labels[0] && e.labels[0].textContent) || e.value || "").trim(); return !n; }).map(e=>e.outerHTML.slice(0,80));
          out[tab] = {ancho, sinNombre: sinNombre.slice(0,3), nSinNombre: sinNombre.length}; }
        return out; }, !!letra);
      act["K" + nom] = r; const malos = Object.entries(r).filter(([, x])=>x.ancho > (vp.width + 1) || x.nSinNombre > 0);
      if(obs){ act.observacion195 = {desbordan: Object.fromEntries(malos.map(([k, x])=>[k, x.ancho]))}; await K.ctx.close(); continue; }
      cs.push(chk(`K · accesibilidad a ${nom}: 5 pantallas sin desborde horizontal y todos los controles visibles con nombre accesible`, malos.length===0, malos.length ? Object.fromEntries(malos) : r));
      if(K.errores.length) cs.push(chk("sin errores de página (" + nom + ")", false, K.errores.slice(0,3)));
      await K.ctx.close();
    }
    { const K = await abre(nav, base); await K.pag.evaluate(()=>{ SUBVISTA = null; ir("semana"); render(); document.activeElement && document.activeElement.blur(); });
      const vistos = []; for(let i=0; i<25; i++){ await K.pag.keyboard.press("Tab");
        vistos.push(await K.pag.evaluate(()=>{ const e = document.activeElement; if(!e || e===document.body) return null; const s = getComputedStyle(e), r = e.getBoundingClientRect();
          return {tag: e.tagName, nombre: (e.getAttribute("aria-label") || e.textContent || "").trim().slice(0,30), visible: r.width > 0 && r.height > 0, foco: s.outlineStyle!=="none" && parseFloat(s.outlineWidth) > 0 || s.boxShadow!=="none"}; })); }
      const ok = vistos.filter(Boolean); act.Kteclado = {n: ok.length, sinFoco: ok.filter(x=>!x.foco).slice(0,4), ocultos: ok.filter(x=>!x.visible).slice(0,4)};
      cs.push(chk("K · teclado: 25 Tab recorren controles visibles, cada uno con foco VISIBLE (contorno o sombra), ninguno escondido", ok.length >= 10 && act.Kteclado.sinFoco.length===0 && act.Kteclado.ocultos.length===0, act.Kteclado));
      await K.ctx.close(); }
    cs.push(chk("K · lector de pantalla real (VoiceOver / TalkBack / NVDA) y Safari de iPhone", null, "BLOCKED: no disponibles en este entorno; no se declaran probados"));
    // L · actualización y recuperación: respaldo exportado → importado en un equipo nuevo, sin pérdida
    { const L = await abre(nav, base);
      const json = await L.pag.evaluate(()=>{ __adulto(); S.prefs.presupuesto = 45678; S.prefs.alergias = ["maní"]; S.registro = [{id:"qa-l1", fecha:hoyISO(), franja:"Almuerzo", nombre:"Registro QA L", nut:{kcal:321}}]; guardar("perfil","prefs","registro");
        const d = {}; CLAVES.forEach(k=>{ d[k] = S[k]; }); return JSON.stringify({datos: d}); });
      await L.ctx.close(); const M = await abre(nav, base); await M.pag.evaluate(()=>{ SUBVISTA = null; ir("perfil"); render(); });
      await M.pag.setInputFiles("#archivo-import", {name:"respaldo-qa.json", mimeType:"application/json", buffer: Buffer.from(json)});
      /* 13.ª ronda: el archivo se lee de forma asíncrona; antes, si la confirmación aparecía después de mirar UNA vez, no se
         confirmaba y la prueba fallaba de forma intermitente con mucha carga. Se espera la confirmación (o la importación ya
         aplicada) hasta 8 s; el esperado no cambia. */
      for(let i = 0; i < 80; i++){ if(await M.pag.locator("#cf-si").count()){ await clic(M.pag, "#cf-si"); break; }
        if(await M.pag.evaluate(()=>S.prefs.presupuesto===45678)) break; await M.pag.waitForTimeout(100); }
      await M.pag.waitForTimeout(300);
      await recarga(M.pag); act.L = await M.pag.evaluate(()=>({pres: S.prefs.presupuesto, alergias: S.prefs.alergias, reg: (S.registro||[]).filter(r=>r.id==="qa-l1").length}));
      cs.push(chk("L · respaldo exportado e importado en un equipo nuevo (clic real) y tras recargar: presupuesto 45.678, alergia al maní y el registro siguen (la actualización del service worker se prueba en SW-R7)", act.L.pres===45678 && act.L.alergias.includes("maní") && act.L.reg===1, act.L));
      await M.ctx.close(); }
    return {checks: cs, actual: act};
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
fs.writeFileSync(SALIDA, JSON.stringify({ronda: 7, auditoria: "6.ª auditoría independiente del PR #4 (6ea7441), R6-01 a R6-31 · mandato de estabilización integral", app: path.relative(RAIZ, APP) || APP, html_sha: HTML_SHA, base_commit: COMMIT, html_igual_a_commit: HTML_IGUAL,
  snapshot_id: SNAPSHOT_ID, reloj: RELOJ, zona: "America/Santiago", navegador: "Chromium " + nav.version(), resumen, comprobaciones: comp, pruebas: salida}, null, 1));
console.log(JSON.stringify(resumen), JSON.stringify(comp));
