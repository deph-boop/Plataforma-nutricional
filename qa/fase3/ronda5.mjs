// QA fase 3 · 5.ª ronda: pruebas NEGATIVAS reproducibles de la cuarta auditoría independiente del PR #4 (R4-01 a R4-19).
// Grupos SYNC-R5 (GET/PUT, alergias, planes sincronizados), FIN-R5 (conflictos de boletas, alternativas, pagos, lotes),
// MENU-R5 (menú barato y por tienda), PORC-R5 (porciones protegidas), DAT-R5 (precios nulos, compras desconocidas,
// mayorista), PRES-R5 (máximo semanal antiguo y fecha de Chile), CAJA-R5, PERS-R5 y A11Y-R5. Chromium + Playwright,
// servidor local, reloj fijo (lunes 2027-01-04 10:00, America/Santiago salvo la prueba de zona), datos SINTÉTICOS.
// Cada valor esperado se calcula AQUÍ. Estados: PASS / FAIL / BLOCKED / NOT_RUN.
// Uso: node qa/fase3/ronda5.mjs [--solo=SYNC-R5,...] [--app=carpeta] [--salida=qa/fase3/resultado_ronda5.json]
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
// --app=carpeta: sirve OTRA copia de app/ (la versión 90fedc5, para la evidencia «antes»); por defecto, la del repositorio
const APP = (a=>a ? path.resolve(a) : path.join(RAIZ, "app"))((process.argv.find(x=>x.startsWith("--app="))||"").slice(6));
const arg = k => (process.argv.find(a=>a.startsWith(`--${k}=`))||"").slice(k.length+3);
const SALIDA = path.resolve(RAIZ, arg("salida") || "qa/fase3/resultado_ronda5.json");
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

const PRUEBAS = {
  // ───────────── R4-01 · R4-02 · R4-03 · SYNC-R5: GET/PUT sin pérdida, restricciones unidas, plan sincronizado validado ─────────────
  async "SYNC-R5"(nav, base){
    const cs = [], act = {};
    const DB = d1Memoria(), codigo = nuevoCod();
    const A = await abre(nav, base), B = await abre(nav, base);
    await conServidorSync(A.ctx, DB); await conServidorSync(B.ctx, DB);
    await A.pag.evaluate(c=>{ __adulto(); S.prefs.gastos = []; S.registro = []; S.despensa = []; S.plan = {}; S.perfil.estatura = 170; S.perfil.peso = 70;
      guardar("perfil","prefs","registro","despensa","plan"); SYNC = {codigo:c}; SYNC_GEN++; guardaSync(); }, codigo);
    await espera(400); const s0 = await sync(A.pag);
    await B.pag.evaluate(c=>{ SYNC = {codigo:c, inicial:true}; SYNC_GEN++; guardaSync(); }, codigo);
    const s1 = await sync(B.pag); await sync(A.pag);
    cs.push(chk("preparación: dos equipos conectados al servidor de sincronización del repositorio (SQLite en memoria)", s0.ok && s1.ok, {s0, s1}));
    // (1) R4-01 GET: B cambia el peso; A cambia la estatura MIENTRAS baja la sección «perfil» (justo antes de la petición)
    await B.pag.evaluate(()=>{ S.perfil.peso = 90; guardar("perfil"); }); await espera(400); await sync(B.pag);
    await A.pag.evaluate(()=>{ const of = window.fetch; window.__hookGet = true;
      window.fetch = async (u, o) => { if(window.__hookGet && /sync2\/perfil$/.test(String(u)) && !(o && o.method)){ window.__hookGet = false; S.perfil.estatura = 177; guardar("perfil"); } return of(u, o); }; });
    const sg = await sync(A.pag); act.get1 = await A.pag.evaluate(()=>({peso: S.perfil.peso, estatura: S.perfil.estatura, gancho: !window.__hookGet}));
    await espera(400); await sync(A.pag); await sync(B.pag); act.getB = await B.pag.evaluate(()=>({peso: S.perfil.peso, estatura: S.perfil.estatura}));
    cs.push(chk("R4-01 · cambio hecho DURANTE la bajada (GET): A conserva su estatura 177 y recibe el peso 90 de B; después B también tiene 177",
      sg.ok && act.get1.gancho && act.get1.peso===90 && act.get1.estatura===177 && act.getB.estatura===177 && act.getB.peso===90, {sync: sg, A: act.get1, B: act.getB}));
    // (2) R4-01 PUT: A agrega un lote MIENTRAS sube «despensa» (red lenta: la subida tarda 500 ms)
    await A.pag.evaluate(()=>{ const of = window.fetch; window.__hookPut = true;
      window.fetch = async (u, o) => { const r = await of(u, o); if(window.__hookPut && /sync2\/despensa$/.test(String(u)) && o && o.method==="PUT"){ window.__hookPut = false;
        (S.despensa = S.despensa||[]).push({id:"lot-put", alim:"qa-a", nombre:"Lote durante la subida", cantidad:200, unidad:"g", verificado:true}); guardar("despensa"); await new Promise(ok=>setTimeout(ok, 500)); } return r; };
      (S.despensa = S.despensa||[]).push({id:"lot-antes", alim:"qa-a", nombre:"Lote antes", cantidad:100, unidad:"g", verificado:true}); guardar("despensa"); });
    await espera(400); const sp = await sync(A.pag);
    act.put = await A.pag.evaluate(()=>({sucio: Object.keys(SYNC.sucio||{}), lotes: (S.despensa||[]).map(x=>x.id).sort(), gancho: !window.__hookPut}));
    await sync(A.pag); await sync(B.pag); act.putB = await B.pag.evaluate(()=>(S.despensa||[]).map(x=>x.id).sort());
    cs.push(chk("R4-01 · cambio hecho DURANTE la subida (PUT): la sección queda pendiente y el lote llega a B en la siguiente sincronización",
      sp.ok && act.put.gancho && act.putB.includes("lot-put") && act.putB.includes("lot-antes"), {sync: sp, A: act.put, B: act.putB}));
    // (3) R4-02 alergias: punto de partida común ["gluten"]; A agrega maní y B agrega mariscos a la vez
    await A.pag.evaluate(()=>{ S.prefs.alergias = ["gluten"]; S.prefs.miembros = [{id:"m-ana", nombre:"Ana", edad:8, etapa:"", alergias:[], estilo:"", excluye:[]}]; guardar("prefs"); });
    await espera(400); await sync(A.pag); await sync(B.pag);
    act.base3 = await B.pag.evaluate(()=>({alergias: S.prefs.alergias, ana: (S.prefs.miembros||[]).find(m=>m.id==="m-ana")}));
    await A.pag.evaluate(()=>{ S.prefs.alergias = ["gluten","maní"]; const a = S.prefs.miembros.find(m=>m.id==="m-ana"); a.alergias = ["huevo"]; guardar("prefs"); });
    await B.pag.evaluate(()=>{ S.prefs.alergias = ["gluten","mariscos"]; const a = S.prefs.miembros.find(m=>m.id==="m-ana"); a.edad = 7; a.excluye = ["cerdo"]; guardar("prefs"); });
    await espera(400); for(const p of [A.pag, B.pag, A.pag, B.pag]) await sync(p);
    const fotoAl = p => p.evaluate(()=>({alergias: (S.prefs.alergias||[]).slice().sort(), ana: (S.prefs.miembros||[]).find(m=>m.id==="m-ana"), union: (SYNC.conflictos||[]).filter(c=>c.union).length}));
    act.al = {A: await fotoAl(A.pag), B: await fotoAl(B.pag)};
    const esperado = ["gluten","maní","mariscos"];
    cs.push(chk("R4-02 · alergias cambiadas en los dos equipos a la vez: se UNEN (gluten, maní y mariscos) en ambos; ninguna se pierde",
      act.base3.alergias.join()==="gluten" && ["A","B"].every(k=>act.al[k].alergias.join()===esperado.join()), {base: act.base3, ...act.al}));
    cs.push(chk("R4-02 · integrante editado en los dos equipos (A: alergia huevo; B: edad 7 y excluye cerdo): quedan las tres cosas en ambos",
      ["A","B"].every(k=>{ const a = act.al[k].ana; return a && (a.alergias||[]).join()==="huevo" && (a.excluye||[]).join()==="cerdo"
        // 8.ª ronda (R7-01, política conservadora única): la edad 7 de B ya no se impone por ser la última escrita; queda como
        // conflicto PENDIENTE con los dos valores (8 y 7), la persona protegida y la edad sin confirmar hasta que se resuelva
        && (Number(a.edad)===7 || (a.edad==null && a.edadConflicto && a.edadConflicto.estado==="pendiente" && a.edadConflicto.protege===true
          && [7,8].every(v=>(a.edadConflicto.valores||[]).some(x=>Number(x.v)===v)))); }), act.al));
    cs.push(chk("R4-02 · la unión queda anotada como conflicto para revisar", act.al.A.union + act.al.B.union > 0, {A: act.al.A.union, B: act.al.B.union}));
    // control: quitar una alergia en UN solo equipo se respeta (no se vuelve a unir)
    await A.pag.evaluate(()=>{ S.prefs.alergias = ["maní","mariscos"]; guardar("prefs"); }); await espera(400); await sync(A.pag); await sync(B.pag); await sync(A.pag);
    act.quita = {A: (await fotoAl(A.pag)).alergias, B: (await fotoAl(B.pag)).alergias};
    cs.push(chk("control: quitar «gluten» en un solo equipo se respeta en los dos (la unión es solo para cambios simultáneos)", act.quita.A.join()==="maní,mariscos" && act.quita.B.join()==="maní,mariscos", act.quita));
    // (4) R4-03 plan sincronizado: A agrega alergia a la soya mientras B pone en su plan una receta con soya
    await A.pag.evaluate(()=>{ __alim({id:"qa-soya", nombre:"Soya QA texturizada", cat:"Legumbres", kcal:330, prot:50, carb:30, gras:1}); __receta("qa-r-soya", "Guiso QA de soya", [{alim:"qa-soya", g:80}]);
      /* 14.ª ronda (R13-AUD A.3): «qa-k» se llamaba «Producto QA con precio» y era «simple» solo por su referencia inventada fdc:qa-k; el prefijo ya no prueba la composición. Ahora su nombre dice qué es (un alimento básico). */
      __alim({id:"qa-k", ref:"fdc:qa-k", nombre:"Arroz blanco QA", cat:"Cereales", kcal:360, prot:12, carb:70, gras:2, fib:3}); __receta("qa-rk", "Plato QA", [{alim:"qa-k", g:140}]); guardar("alimentos","recetas"); });
    await espera(400); await sync(A.pag); await sync(B.pag);
    await A.pag.evaluate(()=>{ S.prefs.alergias = (S.prefs.alergias||[]).concat("soya"); guardar("prefs"); });
    await B.pag.evaluate(()=>{ S.plan["2|Almuerzo"] = {rec:"qa-r-soya", porciones:1}; S.plan["3|Almuerzo"] = {rec:"qa-rk", porciones:1}; guardar("plan"); });
    await espera(400); for(const p of [A.pag, B.pag, A.pag, B.pag]) await sync(p);
    const fotoPlan = p => p.evaluate(()=>{ const r = {plan: Object.keys(S.plan).sort().map(k=>k+"="+S.plan[k].rec), alergias: S.prefs.alergias, bloq: (S.prefs.planBloqueadas||[]).filter(b=>b.origen==="sincronización").map(b=>b.rec)}; if(document.querySelector("#av-ok")) cierraModal(); return r; });
    act.plan = {A: await fotoPlan(A.pag), B: await fotoPlan(B.pag)};
    cs.push(chk("R4-03 · un plan que llega (o queda) con una receta que ya no cumple las alergias sincronizadas: la receta con soya sale del plan en ambos equipos, la otra queda, y se anota por qué",
      ["A","B"].every(k=>!act.plan[k].plan.some(x=>/qa-r-soya/.test(x)) && act.plan[k].plan.includes("3|Almuerzo=qa-rk") && (act.plan[k].alergias||[]).includes("soya")) && (act.plan.A.bloq.includes("qa-r-soya") || act.plan.B.bloq.includes("qa-r-soya")), act.plan));
    // persistencia: lo sellado y la base de la sincronización sobreviven a recargar
    await recarga(A.pag); act.recarga = await A.pag.evaluate(()=>({base: !!(SYNC.base && SYNC.base.prefs), alergias: S.prefs.alergias, plan: Object.keys(S.plan).length}));
    const s9 = await sync(A.pag); act.tras = await A.pag.evaluate(()=>({alergias: (S.prefs.alergias||[]).slice().sort()}));
    cs.push(chk("persistencia: tras recargar, la sincronización sigue (base guardada) y no revive lo quitado", s9.ok && act.recarga.base && act.tras.alergias.join()==="maní,mariscos,soya", {recarga: act.recarga, sync: s9, tras: act.tras}));
    cs.push(chk("sincronización con el D1 REAL de Cloudflare entre dos equipos", null, "NOT_RUN: este entorno no llega a Cloudflare; se usó el código del worker del repositorio con SQLite en memoria"));
    const err = A.errores.concat(B.errores); if(err.length) cs.push(chk("sin errores de página", false, err.slice(0,3)));
    await A.ctx.close(); await B.ctx.close(); return {checks: cs, actual: act};
  },

  // ───────────── R4-04 … R4-07 · FIN-R5: conflictos de boletas, incertidumbre en alternativas, pagos identificables, lotes ─────────────
  async "FIN-R5"(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = [], act = {};
    // (1) R4-04 misma boleta en dos equipos, mismas correcciones y distinto monto
    await paso(cs, "R4-04 · el conflicto de la boleta (7.000 vs 7.500) sigue guardado después de volver a normalizar (antes se borraba al no estar la otra versión)", async ()=>{
      act.puro = await pag.evaluate(()=>{ const gC = {id:"g-c1", ref:"boleta|QA|9", monto:7000, fecha:"2027-01-04", historial:[{tipo:"pago", t:1}]}, gD = {id:"g-d1", ref:"boleta|QA|9", monto:7500, fecha:"2027-01-04", historial:[{tipo:"pago", t:2}]};
        const p = combinaDinero({gastos:[gC]}, {gastos:[gD]}); const r1 = p.gastos.map(g=>({id:g.id, revisar: (g.revisarSync||[]).map(x=>x.monto)}));
        normalizaDinero(p); const r2 = p.gastos.map(g=>({id:g.id, revisar: (g.revisarSync||[]).map(x=>x.monto)})); window.__pConf = p; return {r1, r2}; });
      const ok = a => a.length===1 && a[0].revisar.slice().sort().join()==="7000,7500";
      return {ok: ok(act.puro.r1) && ok(act.puro.r2), det: act.puro}; });
    await paso(cs, "R4-04 · el conflicto sobrevive a recargar y a una sección que llega de otro equipo; Presupuesto lo muestra y la semana no queda «exacta»", async ()=>{
      await pag.evaluate(()=>{ __semana20(); S.prefs.presupuesto = 100000; S.prefs.gastos = JSON.parse(JSON.stringify(window.__pConf.gastos)); guardar("alimentos","precios","recetas","plan","prefs","compras"); });
      await recarga(pag);
      act.pers = await pag.evaluate(()=>{ const a = gastos().filter(g=>g.revisarSync).length; aplicaSeccion("prefs", JSON.parse(JSON.stringify(S.prefs))); const b = gastos().filter(g=>g.revisarSync).length;
        COMPRA_MEMO = null; const f = finanzasSemana(); SUBVISTA = null; ir("presupuesto"); render(); return {trasRecargar: a, trasLlegar: b, nPorRevisar: f.nPorRevisar, porRevisar: f.porRevisar, exacto: f.exacto, ui: !!document.querySelector("#vista [data-conflicto-sync]")}; });
      return {ok: act.pers.trasRecargar===1 && act.pers.trasLlegar===1 && act.pers.nPorRevisar===1 && act.pers.porRevisar===500 && act.pers.exacto===false && act.pers.ui, det: act.pers}; });
    await paso(cs, "R4-04 · la persona elige 7.500 con un clic: queda 7.500, sin conflicto, y la versión vieja de 7.000 que vuelve a llegar no lo reabre", async ()=>{
      await clic(pag, '#vista [data-sync-elige][data-monto="7500"]'); await pag.waitForTimeout(80); await cierraAviso(pag);
      act.res = await pag.evaluate(()=>{ const g = gastos(); const a = {montos: g.map(x=>x.monto), conflicto: g.filter(x=>x.revisarSync).length};
        const p = combinaDinero({gastos: JSON.parse(JSON.stringify(g))}, {gastos:[{id:"g-c1", ref:"boleta|QA|9", monto:7000, fecha:"2027-01-04", historial:[{tipo:"pago", t:1}]}]});
        return {...a, despues: p.gastos.map(x=>x.monto+":"+(x.revisarSync ? "revisar" : "ok"))}; });
      return {ok: act.res.montos.join()==="7500" && act.res.conflicto===0 && act.res.despues.join()==="7500:ok", det: act.res}; });
    // (2) R4-05 alternativas con incertidumbres del período
    await paso(cs, "R4-05 · con una boleta por revisar en la semana, una alternativa de 5.000 (10.000 pagado, máximo 40.000) NO es «dentro» ni «apto»", async ()=>{
      act.alt1 = await pag.evaluate(()=>{ __semana20(); __precio("qa-k", 8000, 1); S.prefs.presupuesto = 40000; __fixture("PASS"); registraGasto({fecha:"2027-01-04", tienda:"QA", monto:10000, origen:"manual", ref:"qa-p10"});
        S.prefs.boletasRevision = [{id:"br-1", fecha:"2027-01-04", tienda:"QA", monto:2000, idB:{clave:"boleta-sf|2027-01-04|qa|2000", folio:null}}]; guardar("alimentos","precios","recetas","plan","prefs","compras"); COMPRA_MEMO = null;
        const f = F3.finanzasAlternativa(finanzasSemana(), 5000, 0), e = estadoAlternativa({menuBarato:true, kcalDia:2400, protDia:120}, 5000, 0); return {fin: f.estado, estado: e.estado}; });
      return {ok: act.alt1.fin!=="dentro" && act.alt1.estado!=="apto", det: act.alt1}; });
    await paso(cs, "R4-05 · un compromiso cuyo pago se ANULÓ deja la alternativa sin confirmar (no «dentro»)", async ()=>{
      act.alt2 = await pag.evaluate(()=>{ S.prefs.boletasRevision = []; registraGasto({fecha:"2027-01-04", tienda:"QA", monto:8000, origen:"manual", ref:"qa-p8"});
        S.compras = {marcados:["qa-k"], quitados:[], compromisos:[{id:"cm-qa", alim:"qa-k", g:1000, monto:8000, fecha:"2027-01-04", creado:1, origen:"marcado", pago:"qa-p8"}]}; guardar("prefs","compras");
        anulaGasto(gastos().find(g=>g.ref==="qa-p8").id, true); COMPRA_MEMO = null; const fs = finanzasSemana(), f = F3.finanzasAlternativa(fs, 5000, 0); return {revision: fs.compromisosRevision, fin: f.estado}; });
      return {ok: act.alt2.revision===1 && act.alt2.fin!=="dentro", det: act.alt2}; });
    await paso(cs, "R4-05 · desconocidos no numéricos (NaN, texto) cuentan como desconocidos, no como 0", async ()=>{
      act.alt3 = await pag.evaluate(()=>{ const f0 = {maximo:40000, pagado:10000, marcadoSinPago:0, compromisosDesconocidos:0}; return {nan: F3.finanzasAlternativa(f0, 5000, NaN).estado, txt: F3.finanzasAlternativa(f0, 5000, "2").estado, cero: F3.finanzasAlternativa(f0, 5000, 0).estado}; });
      return {ok: act.alt3.nan!=="dentro" && act.alt3.txt!=="dentro" && act.alt3.cero==="dentro", det: act.alt3}; });
    // (3) R4-06 pagos identificables
    await paso(cs, "R4-06 · «ya lo anoté» SIN ningún pago anotado no deja de contar lo marcado (antes bastaba confirmar)", async ()=>{
      await pag.evaluate(()=>{ __semana20(); __precio("qa-k", 8000, 1); S.prefs.presupuesto = 40000; guardar("alimentos","precios","recetas","plan","prefs","compras"); COMPRA_MEMO = null; SUBVISTA = null; ir("compras"); render(); });
      await clic(pag, '#vista [data-marca="qa-k"]'); await pag.waitForTimeout(80); await cierraAviso(pag);
      await pag.evaluate(()=>{ SUBVISTA = null; ir("presupuesto"); render(); window.scrollTo(0,0); });
      await clic(pag, "#vista [data-marcado-pagado]"); await pag.waitForTimeout(80);
      if(await pag.locator("#cf-si").count()) await clic(pag, "#cf-si"); else await cierraAviso(pag);
      act.decl = await pag.evaluate(()=>{ COMPRA_MEMO = null; const f = finanzasSemana(); return {marcadoSinPago: f.marcadoSinPago, pago: ((S.compras.compromisos||[])[0]||{}).pago || null}; });
      return {ok: act.decl.marcadoSinPago===8000 && !act.decl.pago, det: act.decl}; });
    await paso(cs, "R4-06 · con un pago anotado se elige ESE pago (clic): deja de contar; si ese pago se anula, vuelve a contar y queda por revisar", async ()=>{
      await pag.evaluate(()=>{ registraGasto({fecha:"2027-01-04", tienda:"QA", monto:9000, origen:"manual", ref:"qa-p9"}); guardar("prefs"); SUBVISTA = null; ir("presupuesto"); render(); window.scrollTo(0,0); });
      await clic(pag, "#vista [data-marcado-pagado]"); await pag.waitForTimeout(80);
      const sel = await pag.evaluate(()=>{ const g = gastos().find(x=>x.ref==="qa-p9"); return g ? `#modal [data-vincula-gasto="${g.id}"]` : null; });
      await clic(pag, sel); await pag.waitForTimeout(80); await cierraAviso(pag);
      act.vinc = await pag.evaluate(()=>{ COMPRA_MEMO = null; const a = finanzasSemana().marcadoSinPago, c = (S.compras.compromisos||[])[0]; anulaGasto(gastos().find(x=>x.ref==="qa-p9").id, true); COMPRA_MEMO = null; const f = finanzasSemana();
        return {antes: a, pago: c && c.pago, despues: f.marcadoSinPago, revision: f.compromisosRevision}; });
      return {ok: act.vinc.antes===0 && act.vinc.pago==="qa-p9" && act.vinc.despues===8000 && act.vinc.revision===1, det: act.vinc}; });
    await paso(cs, "R4-06 · un compromiso antiguo marcado «declarado» (sin pago identificable) no cuenta como pagado", async ()=>{
      act.legado = await pag.evaluate(()=>estadoPagoCompromiso({id:"cm-x", alim:"qa-k", monto:8000, fecha:"2027-01-04", pago:"declarado|2027-01-04"}));
      return {ok: act.legado!=="pagado", det: act.legado}; });
    // (4) R4-07 compras repetidas con lotes independientes
    await paso(cs, "R4-07 · desmarcar una compra cuyo lote YA SE USÓ no borra ese lote ni anula su compromiso", async ()=>{
      await pag.evaluate(()=>{ __semana20(); __precio("qa-k", 8000, 1); S.prefs.presupuesto = 40000; guardar("alimentos","precios","recetas","plan","prefs","compras"); COMPRA_MEMO = null; SUBVISTA = null; ir("compras"); render(); });
      await clic(pag, '#vista [data-marca="qa-k"]'); await pag.waitForTimeout(80);
      act.l1 = await pag.evaluate(()=>{ const l = (S.despensa||[]).find(x=>x.alim==="qa-k"); descuentaReceta(receta("qa-rk"), 1); guardar("despensa"); COMPRA_MEMO = null; render(); const l2 = (S.despensa||[]).find(x=>x.id===l.id); return {id: l.id, inicial: l.cantidadInicial ?? null, ahora: l2 ? l2.cantidad : null}; });
      await clic(pag, '#vista [data-marca="qa-k"]'); await pag.waitForTimeout(80); await cierraAviso(pag);
      act.d1 = await pag.evaluate(id=>({lote: ((S.despensa||[]).find(x=>x.id===id)||{}).cantidad ?? null, compromisos: (S.compras.compromisos||[]).map(c=>({lote:c.lote||null, anulado: !!c.anulado}))}), act.l1.id);
      return {ok: act.d1.lote===act.l1.ahora && act.d1.lote > 0 && act.d1.compromisos.length===1 && !act.d1.compromisos[0].anulado, det: {lote1: act.l1, ...act.d1}}; });
    await paso(cs, "R4-07 · comprar otra vez crea OTRO lote y otro compromiso (cada uno con su lote); deshacer la segunda quita solo su lote intacto; todo sigue igual al recargar", async ()=>{
      await pag.evaluate(()=>{ COMPRA_MEMO = null; SUBVISTA = null; ir("compras"); render(); });
      await clic(pag, '#vista [data-marca="qa-k"]'); await pag.waitForTimeout(80); await cierraAviso(pag);
      act.l2 = await pag.evaluate(()=>({lotes: (S.despensa||[]).filter(x=>x.alim==="qa-k").map(x=>x.id), comp: (S.compras.compromisos||[]).filter(c=>!c.anulado).map(c=>c.lote||null)}));
      await clic(pag, '#vista [data-marca="qa-k"]'); await pag.waitForTimeout(80); await cierraAviso(pag);
      await recarga(pag);
      act.l3 = await pag.evaluate(()=>({lotes: (S.despensa||[]).filter(x=>x.alim==="qa-k").map(x=>x.id), vivos: (S.compras.compromisos||[]).filter(c=>!c.anulado).map(c=>c.lote||null), anulados: (S.compras.compromisos||[]).filter(c=>c.anulado).length}));
      const L1 = act.l1.id;
      return {ok: act.l2.lotes.length===2 && act.l2.lotes.includes(L1) && act.l2.comp.length===2 && act.l2.comp.every(Boolean) && new Set(act.l2.comp).size===2
        && act.l3.lotes.join()===L1 && act.l3.vivos.join()===L1 && act.l3.anulados===1, det: {L1, dosCompras: act.l2, trasDeshacerYRecargar: act.l3}}; });
    if(errores.length) cs.push(chk("sin errores de página", false, errores.slice(0,3)));
    await ctx.close(); return {checks: cs, actual: act};
  },
  // ───────────── R4-08 · R4-09 · MENU-R5: compra REAL del menú barato y del menú por tienda (inventario y restricciones por producto) ─────────────
  async "MENU-R5"(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = [], act = {};
    const leeMenu = () => pag.evaluate(()=>new Promise(ok=>{ cierraModal(); modalMenuBarato(); let t = 0; const iv = setInterval(()=>{ const e = document.querySelector("#modal [data-mb-estado]");
      if(e || ++t > 300){ clearInterval(iv); const sel = [...document.querySelectorAll("#modal select[data-mb]")].map(s=>({k: s.dataset.mb, nombre: (s.selectedOptions[0]||{}).textContent || ""}));
        const cards = [...document.querySelectorAll("#modal [data-mb-k]")].map(c=>({k: c.dataset.mbK, ref: c.dataset.mbRef, sin: c.dataset.mbSemanaSin==="" ? null : Number(c.dataset.mbSemanaSin), con: c.dataset.mbSemana==="" ? null : Number(c.dataset.mbSemana)}));
        const q = document.querySelector("#modal [data-mb-prod-quitados]");
        const r = e ? {estado: e.dataset.mbEstado, compra: e.dataset.mbCompra==="" ? null : Number(e.dataset.mbCompra), sel, cards, quitados: q ? Number(q.dataset.mbProdQuitados) : 0} : null; cierraModal(); ok(r); } }, 100); }));
    await pag.evaluate(()=>{ __adulto(); S.despensa = []; S.prefs.presupuesto = 100000; S.prefs.franjas = ["Desayuno","Almuerzo","Once","Cena"]; guardar("prefs","despensa"); });
    act.m0 = await leeMenu();
    if(!act.m0 || !act.m0.sel.length){ cs.push(chk("menú de menor costo con los precios del snapshot", null, "NOT_RUN: el snapshot no trae precios de supermercado para armarlo")); }
    else {
      // (1) R4-08 restricción de un PRODUCTO: una palabra de la marca elegida (que no está en el nombre del alimento base) se excluye
      act.palabra = await pag.evaluate(sel=>{ const base = new Set(MENU_BASE.flatMap(it=>sinTildes(it.nombre).split(/\W+/)));
        for(const s of sel){ const w = sinTildes(s.nombre.split("·")[0]).split(/[^a-z]+/).filter(x=>x.length>=5 && !base.has(x) && !/^(gramos?|unidad|bolsa|envase|natural|precio)$/.test(x)); if(w.length) return {k:s.k, palabra:w[0], producto:s.nombre}; }
        return null; }, act.m0.sel);
      if(!act.palabra) cs.push(chk("R4-08 · restricción por producto", null, "NOT_RUN: ninguna marca elegida tiene una palabra propia para excluirla"));
      else {
        await pag.evaluate(w=>{ S.prefs.disgustos = [w]; guardar("prefs"); }, act.palabra.palabra);
        act.m1 = await leeMenu();
        await pag.evaluate(()=>{ S.prefs.disgustos = []; guardar("prefs"); });
        const sigue = act.m1 ? act.m1.sel.filter(s=>sinTildesN(s.nombre).includes(act.palabra.palabra)) : null;
        cs.push(chk(`R4-08 · cada PRODUCTO pasa por las restricciones del hogar: excluir «${act.palabra.palabra}» (de ${act.palabra.producto.slice(0,40)}) saca esa marca del menú y lo dice`,
          !!act.m1 && sigue.length===0 && act.m1.quitados>0, {palabra: act.palabra, seleccion: act.m1 && act.m1.sel, quitados: act.m1 && act.m1.quitados}));
      }
      // (2) R4-08 inventario: un lote verificado que cubre una línea completa la saca de la primera compra
      const card = act.m0.cards.find(c=>c.ref && c.sin > 0);
      if(!card) cs.push(chk("R4-08 · la primera compra descuenta lo que hay en casa", false, {motivo: "el menú no informa el costo semanal ni el alimento de cada línea", cards: act.m0.cards}));
      else {
        await pag.evaluate(ref=>{ let a = S.alimentos.find(z=>z.ref===ref); if(!a){ a = {id:"qa-mb-casa", ref, nombre:"Alimento QA del menú", cat:"Otros", kcal:100, prot:5}; S.alimentos.push(a); }
          S.despensa = [{id:"lot-mb", alim:a.id, nombre:"Lote QA en casa", cantidad:100000, unidad:"g", verificado:true, vence:null, compra:"2027-01-01", fecha:"2027-01-01"}]; guardar("alimentos","despensa"); }, card.ref);
        act.m2 = await leeMenu();
        await pag.evaluate(()=>{ S.despensa = []; guardar("despensa"); });
        const esperado = act.m0.compra - card.sin;
        cs.push(chk(`R4-08 · con ${card.k} ya en casa la primera compra baja exactamente su costo semanal: ${act.m0.compra} − ${card.sin} = ${esperado}`,
          !!act.m2 && Math.abs(act.m2.compra - esperado) <= 1, {antes: act.m0.compra, linea: card, despues: act.m2 && act.m2.compra}));
      }
      cs.push(chk("R4-08 · la compra del menú es para todo el hogar y numérica (nunca vacía o NaN)", Number.isFinite(act.m0.compra), act.m0.compra));
    }
    // (3) R4-09 menú por tienda: compra real = la lista de compras de ese plan con los precios de esa tienda
    await pag.evaluate(()=>{ __adulto(); S.prefs.franjas = ["Almuerzo","Once"]; S.plan = {}; S.despensa = []; S.compras = {marcados:[], quitados:[]}; S.prefs.presupuesto = 100000; guardar("plan","prefs","despensa","compras"); });
    act.mt = await pag.evaluate(()=>new Promise(ok=>{ modalMenuPorTienda(); let t = 0; const iv = setInterval(()=>{ const rows = [...document.querySelectorAll("#modal [data-mt-tienda]")];
      if(rows.length || /No hay|sin precios/i.test((document.querySelector("#mt-res")||{}).textContent||"") || ++t > 400){ clearInterval(iv);
        ok(rows.map(x=>({tienda: x.dataset.mtTienda, compra: x.dataset.mtCompra, sinPrecio: Number((x.children[2]||{}).textContent||0)}))); } }, 100); }));
    if(!act.mt.length) cs.push(chk("R4-09 · menú por tienda", null, "NOT_RUN: sin tiendas con precios en el snapshot"));
    else {
      cs.push(chk("R4-09 · cada tienda informa la COMPRA de su menú (número; con precios faltantes es un mínimo «≥»); antes quedaba vacía y la alternativa nunca se podía verificar",
        act.mt.every(x=>x.compra!=="" && Number.isFinite(Number(x.compra))), act.mt.slice(0, 8)));
      const i = act.mt.findIndex(x=>x.compra!=="");
      if(i>=0){
        await clic(pag, `#modal [data-usa-menu="${i}"]`); await pag.waitForTimeout(150); await cierraAviso(pag);
        act.usa = await pag.evaluate(t=>{ TIENDA_SOLO = t; COMPRA_MEMO = null; CALCULANDO_LISTA++; try{ vistaCompras(); } finally { CALCULANDO_LISTA--; TIENDA_SOLO = null; } return {lista: LISTA_ULT ? Math.round(LISTA_ULT.total) : null, caja: Math.round(cajaSemana())}; }, act.mt[i].tienda);
        cs.push(chk(`R4-09 · la compra informada para ${act.mt[i].tienda} es la lista de compras de ese plan con sus precios (y la caja)`,
          Number(act.mt[i].compra)===act.usa.lista, {fila: act.mt[i], ...act.usa}));
      } else await pag.evaluate(()=>cierraModal());
    }
    if(errores.length) cs.push(chk("sin errores de página", false, errores.slice(0,3)));
    await ctx.close(); return {checks: cs, actual: act};
  },

  // ───────────── R4-10 · PORC-R5: porciones protegidas individuales y sin redondeo ─────────────
  async "PORC-R5"(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = [], act = {};
    // tú (adulto) + Ana 8 años (0,6) + Carla embarazada (1) + Dani en lactancia (1): hogar 3,6, protegidas 2,6 — calculado aquí
    const HOG = 3.6, PROT = 2.6, FDS = [0.75, 0.8, 1, 1.2, 1.5];
    await pag.evaluate(()=>{ __adulto(); S.prefs.miembros = [{id:"m-yo", titular:true}, {id:"m-ana", nombre:"Ana", edad:8, etapa:"", alergias:[], estilo:"", excluye:[]},
      {id:"m-carla", nombre:"Carla", edad:30, etapa:"embarazo", alergias:[], estilo:"", excluye:[]}, {id:"m-dani", nombre:"Dani", edad:28, etapa:"lactancia", alergias:[], estilo:"", excluye:[]}];
      sincronizaHogar(); guardar("prefs"); });
    await paso(cs, `el hogar suma EXACTO ${HOG} porciones (antes 3,5 por redondear a medias) y lo protegido ${PROT}`, async ()=>{
      act.base = await pag.evaluate(()=>({p: porcionesHogar(), q: porcionesProtegidas()})); return {ok: Math.abs(act.base.p-HOG)<1e-9 && Math.abs(act.base.q-PROT)<1e-9, det: act.base}; });
    await paso(cs, "con tu ajuste (×0,75 a ×1,5) nunca queda menos que lo protegido + tu parte; el redondeo solo toca tu parte (máx. +0,25)", async ()=>{
      act.aj = await pag.evaluate(f=>f.map(fd=>({fd, p: porcionesConAjuste(fd)})), FDS);
      return {ok: act.aj.every(x=>x.p >= PROT + (HOG-PROT)*x.fd - 1e-9 && x.p <= PROT + (HOG-PROT)*x.fd + 0.25 + 1e-9), det: act.aj}; });
    await paso(cs, "reparto INDIVIDUAL de cada comida: Ana 0,6, Carla 1 y Dani 1 exactos; la suma de todos = las porciones de la comida", async ()=>{
      act.rep = await pag.evaluate(f=>f.map(fd=>{ const s = {porciones: porcionesConAjuste(fd), ajuste: fd}, r = repartoComida(s);
        return {fd, porciones: s.porciones, r: r.map(x=>[x.nombre, x.porcion, x.protegido]), suma: Math.round(r.reduce((a,x)=>a+x.porcion, 0)*1000)/1000, tu: partePersona(s)}; }), FDS);
      return {ok: act.rep.every(x=>{ const m = Object.fromEntries(x.r.map(y=>[y[0], y[1]])); return m.Ana===0.6 && m.Carla===1 && m.Dani===1 && Math.abs(x.suma - x.porciones) < 0.002 && Math.abs(x.tu - x.fd) < 1e-9; }), det: act.rep}; });
    await paso(cs, "planificador con el hogar: cada comida deja lo protegido exacto (porciones − 2,6 ≥ tu ajuste) y lo anota en la comida", async ()=>{
      act.plan = await pag.evaluate(()=>new Promise(ok=>preparaPlanificador(()=>{ const r = conSobras(()=>planificaSemana("equilibrado"));
        const ms = Object.entries(r.plan).filter(([k,s])=>s && s.rec && !k.endsWith("|Colación")).map(([k,s])=>({k, p: s.porciones, aj: s.ajuste ?? 1, prot: s.porcionesProtegidas ?? null}));
        ok({n: ms.length, malos: ms.filter(x=>x.p - 2.6 < x.aj - 1e-9 || x.prot!==2.6).slice(0,5)}); })));
      return {ok: act.plan.n>0 && act.plan.malos.length===0, det: act.plan}; });
    await recarga(pag);
    await paso(cs, "persistencia: tras recargar el hogar y lo protegido son los mismos", async ()=>{ const r = await pag.evaluate(()=>({p: porcionesHogar(), q: porcionesProtegidas()})); return {ok: Math.abs(r.p-HOG)<1e-9 && Math.abs(r.q-PROT)<1e-9, det: r}; });
    if(errores.length) cs.push(chk("sin errores de página", false, errores.slice(0,3)));
    await ctx.close(); return {checks: cs, actual: act};
  },

  // ───────────── R4-11 · R4-12 · R4-13 · DAT-R5: precios nulos, compras desconocidas y recomendación de envase grande/mayorista ─────────────
  async "DAT-R5"(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = [], act = {};
    await paso(cs, "R4-11 · un precio null, vacío, 0, texto o NaN del envase grande NO es $0: nunca «conviene» ni «factible»", async ()=>{
      act.nulos = await pag.evaluate(()=>{ const ch = {g:1000, clp:1000}, f = clp => F3.evaluaGranel({chico:ch, grande:{g:2000, clp}, requeridoG:700, consumoDiarioG:100, congela:true, capacidadLibreG:1e9, disponible:Infinity});
        return Object.fromEntries([["null",null],["vacío",""],["cero",0],["texto","1900"],["NaN",NaN],["indefinido",undefined]].map(([k,v])=>{ const r = f(v); return [k, {conviene:r.conviene, factible:r.factible}]; })); });
      return {ok: Object.values(act.nulos).every(r=>r.conviene!==true && r.factible!==true), det: act.nulos}; });
    await paso(cs, "R4-11 · cantidad requerida desconocida (NaN/null) no se evalúa como si fuera 0", async ()=>{
      act.req = await pag.evaluate(()=>[NaN, null].map(q=>{ const r = F3.evaluaGranel({chico:{g:1000, clp:1000}, grande:{g:2000, clp:1500}, requeridoG:q, consumoDiarioG:100, congela:true, capacidadLibreG:1e9, disponible:Infinity}); return {conviene:r.conviene, factible:r.factible}; }));
      return {ok: act.req.every(r=>r.conviene!==true), det: act.req}; });
    // interfaz «¿Dónde comprar?»: carne a $2.000 (1 kg) y $8.000 (5 kg); con consumo anotado, espacio y presupuesto el grande se recomienda (control)
    const prepara = extra => pag.evaluate(x=>{ __adulto(); __alim({id:"qa-carne", nombre:"Carne QA molida", cat:"Carnes", kcal:250, prot:20, carb:0, gras:18});
      S.precios = S.precios.filter(p=>!["qa-carne","qa-np"].includes(p.alim)).concat({id:"qa-c1", alim:"qa-carne", tienda:"Feria (prom. Temuco)", tipo:"pag", precio:2000, cant:1, unidad:"kg", fecha:hoyISO()},
        {id:"qa-c5", alim:"qa-carne", tienda: x.tiendaGrande || "Feria (prom. Temuco)", tipo:"pag", precio:8000, cant:5, unidad:"kg", fecha: x.sinFecha ? null : hoyISO()});
      __receta("qa-r-carne", "Carne QA", [{alim:"qa-carne", g:100}]); S.prefs.franjas = ["Almuerzo"]; S.plan = {}; for(let d=0; d<7; d++) S.plan[d+"|Almuerzo"] = {rec:"qa-r-carne", porciones:1};
      if(x.sinPrecio){ __alim({id:"qa-np", nombre:"Producto QA sin precio", cat:"Otros", kcal:100, prot:1}); __receta("qa-r-np", "Plato QA sin precio", [{alim:"qa-np", g:50}], "Once"); S.prefs.franjas = ["Almuerzo","Once"]; S.plan["0|Once"] = {rec:"qa-r-np", porciones:1}; }
      if(x.tiendaApagada){ const t = S.tiendas.find(t=>t.nombre===x.tiendaGrande); if(t) t.ok = false; else S.tiendas.push({nombre:x.tiendaGrande, tipo:"Mayorista", ok:false}); }
      S.despensa = []; S.compras = {marcados:[], quitados:[]}; S.prefs.gastos = []; S.prefs.presupuesto = 100000; S.prefs.capacidadCongelador = 20; S.prefs.consumoHabitual = {"qa-carne": 100};
      guardar("alimentos","precios","recetas","plan","despensa","compras","prefs","tiendas"); COMPRA_MEMO = null;
      modalTiendaItem("qa-carne", 700); const e = document.querySelector("#ti-granel"); const r = e ? e.dataset.granel : null; cierraModal();
      if(x.tiendaApagada){ const t = S.tiendas.find(t=>t.nombre===x.tiendaGrande); if(t) t.ok = true; guardar("tiendas"); } return r; }, extra);
    act.control = await prepara({});
    cs.push(chk("control: con precios, consumo anotado, espacio y presupuesto conocidos el envase grande se recomienda", act.control==="si", act.control));
    await paso(cs, "R4-12 · con otra compra de la semana SIN precio, lo disponible es desconocido: el grande no se recomienda", async ()=>{ act.desc = await prepara({sinPrecio:true}); return {ok: act.desc!=="si", det: act.desc}; });
    await paso(cs, "R4-13 (control, ya correcto en 7688def) · un envase grande de un mayorista que NO está entre tus tiendas no se recomienda", async ()=>{ act.may = await prepara({tiendaGrande:"Mayorista 10", tiendaApagada:true}); return {ok: act.may!=="si", det: act.may}; });
    await paso(cs, "R4-13 · un precio de envase grande SIN fecha no basta para recomendarlo", async ()=>{ act.sinF = await prepara({sinFecha:true}); return {ok: act.sinF!=="si", det: act.sinF}; });
    if(errores.length) cs.push(chk("sin errores de página", false, errores.slice(0,3)));
    await ctx.close(); return {checks: cs, actual: act};
  },
  // ───────────── R4-14 · R4-15 · PRES-R5: máximo semanal antiguo y fecha contable de Chile ─────────────
  async "PRES-R5"(nav, base){
    const cs = [], act = {};
    { const {ctx, pag, errores} = await abre(nav, base);
      // reparto calculado AQUÍ: dic = 310.000 con 10 % → 9.000/día; ene = 155.000 → 5.000/día; feb = 140.000 → 5.000/día
      const dic = 279000/31, ene = 155000/31, ene2 = 186000/31;
      await pag.evaluate(()=>{ __semana20(); __precio("qa-k", 8000, 1); S.prefs.presMeses = {"2026-12":{monto:310000, reserva:10}, "2027-01":{monto:155000, reserva:0}, "2027-02":{monto:140000, reserva:0}};
        S.prefs.presupuesto = 100000; guardar("alimentos","precios","recetas","plan","prefs","compras"); FECHA = "2026-12-30"; PM_VER = null; SUBVISTA = null; ir("presupuesto"); render(); window.scrollTo(0,0); });
      await clic(pag, "#vista [data-usa-pres-mes]"); await pag.waitForTimeout(60); await cierraAviso(pag);
      const max = f => pag.evaluate(f=>{ FECHA = f; COMPRA_MEMO = null; const x = finanzasSemana(); return {maximo: Number.isNaN(x.maximo) ? "NaN" : x.maximo, estado: x.estado}; }, f);
      act.tomado = await pag.evaluate(()=>S.prefs.presupuesto);
      cs.push(chk(`preparación: se toma el máximo de la semana del cruce desde los meses = ${4*dic + 3*ene}`, act.tomado===4*dic + 3*ene, act.tomado));
      await paso(cs, `R4-14 · en la semana del 4 de enero el máximo es el de ESA semana (7 × 5.000 = ${7*ene}), no el de la semana en que se tomó (${4*dic+3*ene})`, async ()=>{
        act.ene = await max("2027-01-04"); return {ok: act.ene.maximo===7*ene, det: act.ene}; });
      await paso(cs, `R4-14 · si el presupuesto de enero cambia a 186.000, el máximo del cruce pasa a ${4*dic + 3*ene2} (no queda el antiguo ${4*dic+3*ene})`, async ()=>{
        await pag.evaluate(()=>{ S.prefs.presMeses["2027-01"].monto = 186000; guardar("prefs"); }); act.cambio = {cruce: await max("2026-12-30"), ene: await max("2027-01-04")};
        return {ok: act.cambio.cruce.maximo===4*dic + 3*ene2 && act.cambio.ene.maximo===7*ene2, det: act.cambio}; });
      await paso(cs, "R4-14 · sin presupuesto de febrero, la semana del 1 de febrero NO usa el máximo antiguo: queda «no verificable» y Presupuesto dice qué mes falta", async ()=>{
        act.feb = await pag.evaluate(()=>{ delete S.prefs.presMeses["2027-02"]; guardar("prefs"); FECHA = "2027-02-03"; COMPRA_MEMO = null; const x = finanzasSemana(); SUBVISTA = null; PM_VER = null; ir("presupuesto"); render();
          const e = document.querySelector("#vista [data-max-falta]"); return {maximo: Number.isNaN(x.maximo) ? "NaN" : x.maximo, estado: x.estado, aviso: e ? e.dataset.maxFalta : null, texto: (document.querySelector("#vista [data-fin-estado]")||{}).textContent || ""}; });
        return {ok: act.feb.maximo==="NaN" && act.feb.estado==="no_verificable" && act.feb.aviso==="2027-02" && !/NaN/.test(act.feb.texto), det: act.feb}; });
      await paso(cs, "control: un máximo escrito a mano (60.000) queda igual en cualquier semana", async ()=>{
        await pag.evaluate(()=>{ S.prefs.presupuesto = 60000; guardar("prefs"); }); act.manual = [await max("2027-01-04"), await max("2027-02-03")];
        return {ok: act.manual.every(x=>x.maximo===60000), det: act.manual}; });
      await recarga(pag);
      await paso(cs, "persistencia: tras recargar el origen del máximo y los meses siguen iguales", async ()=>{
        const r = await pag.evaluate(()=>({o: S.prefs.presOrigen && S.prefs.presOrigen.tipo, pres: S.prefs.presupuesto, ene: S.prefs.presMeses["2027-01"].monto})); return {ok: r.o==="meses" && r.pres===60000 && r.ene===186000, det: r}; });
      if(errores.length) cs.push(chk("sin errores de página (máximo)", false, errores.slice(0,3)));
      await ctx.close(); }
    // R4-15: teléfono con la zona en UTC; en Chile son las 23:30 del jueves 31 de diciembre de 2026 (02:30 UTC del 1 de enero)
    { const {ctx, pag, errores} = await abre(nav, base, {tz:"UTC", reloj:"2027-01-01T02:30:00Z"});
      await paso(cs, "R4-15 · con el equipo en UTC, «hoy» es la fecha civil de Chile: 2026-12-31 (jueves), no 2027-01-01", async ()=>{
        act.zona = await pag.evaluate(()=>({hoy: hoyISO(), dia: indiceHoy(), fecha: FECHA})); return {ok: act.zona.hoy==="2026-12-31" && act.zona.dia===3, det: act.zona}; });
      await paso(cs, "R4-15 · marcar comprado a esa hora deja el compromiso el 31 de diciembre (diciembre contable) y el pago se propone con esa fecha", async ()=>{
        await pag.evaluate(()=>{ __semana20(); __precio("qa-k", 8000, 1); S.prefs.presupuesto = 40000; guardar("alimentos","precios","recetas","plan","prefs","compras"); COMPRA_MEMO = null; SUBVISTA = null; ir("compras"); render(); window.scrollTo(0,0); });
        await clic(pag, '#vista [data-marca="qa-k"]'); await pag.waitForTimeout(80);
        act.zc = await pag.evaluate(()=>{ const c = (S.compras.compromisos||[])[0]; modalConcilia(); const f = (document.querySelector("#cc-fecha")||{}).value; cierraModal(); return {compromiso: c && c.fecha, pago: f}; });
        return {ok: act.zc.compromiso==="2026-12-31" && act.zc.pago==="2026-12-31", det: act.zc}; });
      if(errores.length) cs.push(chk("sin errores de página (zona)", false, errores.slice(0,3)));
      await ctx.close(); }
    return {checks: cs, actual: act};
  },

  // ───────────── R4-17 · CAJA-R5: caja = lista = pendiente con inventario, reservas y compras repetidas ─────────────
  async "CAJA-R5"(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = [], act = {};
    // 7 × 140 g = 980 g de qa-k a $20.000 el kg (envase de 1 kg) — calculado aquí. CAJA = costo de lo que se come que NO
    // sale de la despensa (gramos que faltan × $20/g); LISTA y PENDIENTE = desembolso en envases enteros. Las tres usan la
    // MISMA regla de stock (disponible = verificado, no vencido, sin lo reservado).
    const caso = lotes => pag.evaluate(ls=>{ __semana20(); S.despensa = ls; guardar("alimentos","precios","recetas","plan","prefs","compras","despensa"); COMPRA_MEMO = null; SUBVISTA = null; ir("compras"); render();
      return {lista: LISTA_ULT ? Math.round(LISTA_ULT.total) : null, caja: Math.round(cajaSemana()), pendiente: finanzasSemana().pendiente, boton: !!document.querySelector('#vista [data-marca="qa-k"]')}; }, lotes);
    const L = (id, g, extra) => ({id, alim:"qa-k", nombre:"Lote QA", cantidad:g, unidad:"g", verificado:true, vence:null, compra:"2027-01-02", fecha:"2027-01-02", ...(extra||{})});
    await paso(cs, "lote de 1.000 g con 600 g reservados: quedan 400 g; faltan 580 g → caja 580 × 20 = 11.600 y lista = pendiente = 1 envase de $20.000", async ()=>{
      act.res = await caso([L("lot-r", 1000, {reservadoG:600})]); return {ok: act.res.lista===20000 && act.res.caja===580*20 && act.res.pendiente===20000 && act.res.boton, det: act.res}; });
    await paso(cs, "dos compras del mismo producto (lotes de 600 g y 500 g, independientes): juntas cubren los 980 g → caja = lista = pendiente = 0", async ()=>{
      act.dos = await caso([L("lot-1", 600), L("lot-2", 500, {compra:"2027-01-03", fecha:"2027-01-03"})]); return {ok: act.dos.lista===0 && act.dos.caja===0 && act.dos.pendiente===0, det: act.dos}; });
    await paso(cs, "un lote vencido y uno sin verificar no cuentan: caja 980 × 20 = 19.600 y lista = pendiente = $20.000", async ()=>{
      act.malos = await caso([L("lot-v", 1000, {vence:"2027-01-01"}), L("lot-nv", 1000, {verificado:false})]); return {ok: act.malos.lista===20000 && act.malos.caja===980*20 && act.malos.pendiente===20000, det: act.malos}; });
    await paso(cs, "marcar comprado (clic): la caja y la lista quedan en 0 y el compromiso (8.000 → aquí 20.000) cuenta una sola vez", async ()=>{
      await caso([]); await clic(pag, '#vista [data-marca="qa-k"]'); await pag.waitForTimeout(80);
      act.marca = await pag.evaluate(()=>{ COMPRA_MEMO = null; render(); const f = finanzasSemana(); return {pendiente: f.pendiente, marcado: f.marcadoSinPago, comprometido: f.comprometido, caja: Math.round(cajaSemana())}; });
      return {ok: act.marca.pendiente===0 && act.marca.marcado===20000 && act.marca.comprometido===20000 && act.marca.caja===0, det: act.marca}; });
    if(errores.length) cs.push(chk("sin errores de página", false, errores.slice(0,3)));
    await ctx.close(); return {checks: cs, actual: act};
  },

  // ───────────── R4-18 · PERS-R5: lo nuevo sobrevive a recargar dos veces ─────────────
  async "PERS-R5"(nav, base){
    const {ctx, pag, errores} = await abre(nav, base); const cs = [], act = {};
    await pag.evaluate(()=>{ __semana20(); __precio("qa-k", 8000, 1); S.prefs.presupuesto = 40000;
      const p = combinaDinero({gastos:[{id:"g-c1", ref:"boleta|QA|9", monto:7000, fecha:"2027-01-04", historial:[{tipo:"pago", t:1}]}]}, {gastos:[{id:"g-d1", ref:"boleta|QA|9", monto:7500, fecha:"2027-01-04", historial:[{tipo:"pago", t:2}]}]});
      S.prefs.gastos = p.gastos; S.prefs.miembros = [{id:"m-yo", titular:true}, {id:"m-ana", nombre:"Ana", edad:8, etapa:"", alergias:[], estilo:"", excluye:[]}]; sincronizaHogar();
      guardar("alimentos","precios","recetas","plan","prefs","compras"); COMPRA_MEMO = null; SUBVISTA = null; ir("compras"); render(); window.scrollTo(0,0); });
    await clic(pag, '#vista [data-marca="qa-k"]'); await pag.waitForTimeout(80);
    const foto = () => pag.evaluate(()=>{ SUBVISTA = null; ir("presupuesto"); render(); const c = (S.compras.compromisos||[])[0] || {};
      return {conflicto: gastos().filter(g=>g.revisarSync).length, lote: c.lote || null, loteExiste: !!(S.despensa||[]).find(x=>x.id===c.lote), inicial: ((S.despensa||[]).find(x=>x.id===c.lote)||{}).cantidadInicial ?? null,
        porciones: porcionesHogar(), fechaPlan: (S.compras||{}).fechaPlan || null, hoy: hoyISO()}; });
    act.f0 = await foto(); await recarga(pag); act.f1 = await foto(); await recarga(pag); act.f2 = await foto();
    await paso(cs, "tras recargar dos veces: el conflicto de la boleta, el compromiso con SU lote, la cantidad inicial del lote, las porciones (1,6) y la fecha de la compra planificada siguen iguales", async ()=>{
      const ok = f => f.conflicto===1 && f.lote && f.loteExiste && f.inicial > 0 && Math.abs(f.porciones - 1.6) < 1e-9 && f.fechaPlan==="2027-01-04";
      return {ok: ok(act.f0) && JSON.stringify(act.f0)===JSON.stringify(act.f1) && JSON.stringify(act.f1)===JSON.stringify(act.f2), det: [act.f0, act.f1, act.f2]}; });
    if(errores.length) cs.push(chk("sin errores de página", false, errores.slice(0,3)));
    await ctx.close(); return {checks: cs, actual: act};
  },

  // ───────────── R4-16 · A11Y-R5: ventanas nuevas, fondo inerte, foco y tamaños ─────────────
  async "A11Y-R5"(nav, base){
    const cs = [], act = {};
    const prepara = pag => pag.evaluate(()=>{ __semana20(); __precio("qa-k", 8000, 1); S.prefs.presupuesto = 40000;
      const p = combinaDinero({gastos:[{id:"g-c1", ref:"boleta|QA|9", monto:7000, fecha:"2027-01-04", historial:[{tipo:"pago", t:1}]}]}, {gastos:[{id:"g-d1", ref:"boleta|QA|9", monto:7500, fecha:"2027-01-04", historial:[{tipo:"pago", t:2}]}]});
      S.prefs.gastos = p.gastos; registraGasto({fecha:"2027-01-04", tienda:"QA", monto:9000, origen:"manual", ref:"qa-p9"});
      S.compras = {marcados:["qa-k"], quitados:[], compromisos:[{id:"cm-qa", alim:"qa-k", g:1000, monto:8000, fecha:"2027-01-04", creado:1, origen:"marcado", pago:null}]};
      guardar("alimentos","precios","recetas","plan","prefs","compras"); COMPRA_MEMO = null; SUBVISTA = null; ir("presupuesto"); render(); window.scrollTo(0,0); });
    { const {ctx, pag, errores} = await abre(nav, base); await prepara(pag);
      await paso(cs, "la ventana para vincular lo marcado a un pago se abre con CLIC: diálogo modal con nombre, foco dentro y el FONDO INERTE (Tab y lector no salen de ella)", async ()=>{
        await clic(pag, "#vista [data-marcado-pagado]"); await pag.waitForTimeout(80);
        act.vp = await pag.evaluate(()=>{ const h = document.querySelector("#modal [role=dialog]"), lb = h && h.getAttribute("aria-labelledby"), el = lb && document.getElementById(lb);
          return h ? {modal: h.getAttribute("aria-modal"), nombre: (el ? el.textContent : h.getAttribute("aria-label")||"").trim().slice(0,60), focoDentro: h.contains(document.activeElement),
            fondoInerte: !!document.querySelector("#vista").closest("[inert]"), opciones: h.querySelectorAll("[data-vincula-gasto]").length} : null; });
        const fuera = []; for(let i=0; i<15; i++){ await pag.keyboard.press("Tab"); const d = await pag.evaluate(()=>!!document.activeElement.closest("#modal")); if(!d) fuera.push(i); }
        await pag.keyboard.press("Escape"); await pag.waitForTimeout(60);
        act.vp2 = await pag.evaluate(()=>({cerrado: !document.querySelector("#modal"), foco: document.activeElement && document.activeElement.matches("[data-marcado-pagado]"), fondoLibre: !document.querySelector("#vista").closest("[inert]")}));
        return {ok: !!act.vp && act.vp.modal==="true" && act.vp.nombre.length>0 && act.vp.focoDentro && act.vp.fondoInerte && act.vp.opciones>0 && fuera.length===0 && act.vp2.cerrado && act.vp2.foco && act.vp2.fondoLibre, det: {...act.vp, tabFuera: fuera, ...act.vp2}}; });
      if(errores.length) cs.push(chk("sin errores de página", false, errores.slice(0,3)));
      await ctx.close(); }
    for(const [nom, vp, dsf, letra] of [["320 px", {width:320, height:568}, 1, false], ["letra 200 %", {width:390, height:844}, 1, true], ["zoom 200 %", {width:640, height:400}, 2, false]]){
      const {ctx, pag, errores} = await abre(nav, base, {vp, dsf}); await prepara(pag);
      if(letra) await pag.evaluate(()=>{ document.documentElement.style.fontSize = "200%"; render(); });
      await paso(cs, `${nom}: los botones para elegir el monto de una boleta en conflicto se alcanzan con Tab, no quedan tapados y no hay desplazamiento lateral`, async ()=>{
        await pag.evaluate(()=>{ window.scrollTo(0,0); if(document.activeElement) document.activeElement.blur(); });
        const vistos = []; for(let i=0; i<300; i++){ await pag.keyboard.press("Tab");
          const r = await pag.evaluate(()=>{ const e = document.activeElement; if(!e || !e.matches("[data-sync-elige]")) return null; const b = e.getBoundingClientRect(), t = document.elementFromPoint(b.left + b.width/2, b.top + Math.min(b.height/2, 10));
            return {monto: e.dataset.monto, ok: !!t && (t===e || e.contains(t))}; });
          if(r){ vistos.push(r); if(vistos.length>=2) break; } }
        const desborde = await pag.evaluate(()=>document.scrollingElement.scrollWidth - innerWidth);
        return {ok: vistos.length===2 && vistos.every(v=>v.ok) && desborde<=1, det: {vistos, desborde}}; });
      if(errores.length) cs.push(chk(`${nom}: sin errores de página`, false, errores.slice(0,3)));
      await ctx.close();
    }
    cs.push(chk("lector de pantalla real (VoiceOver / TalkBack / NVDA) y Safari de iPhone", null, "BLOCKED: no hay lector de pantalla ni Safari en este entorno"));
    return {checks: cs, actual: act};
  },
};

const nav = await chromium.launch();
const srv = await servidor(); const base = `http://127.0.0.1:${srv.address().port}`;
const salida = [];
for(const [id, fn] of Object.entries(PRUEBAS)){
  if(SOLO.length && !SOLO.includes(id)) continue;
  const t0 = Date.now(); let r, reloj;
  // tope por prueba (6 min): una prueba que se cuelga (p. ej. una función que no existe en la versión anterior) es FAIL y no detiene la corrida
  const tope = new Promise((_, no)=>{ reloj = setTimeout(()=>no(new Error("tiempo agotado (360 s): la prueba no terminó")), 360000); });
  try{ r = await Promise.race([fn(nav, base), tope]); }catch(e){ r = {checks: [chk("ejecución", false, String(e).slice(0, 1500))], actual: null}; for(const c of nav.contexts()) await c.close().catch(()=>{}); }
  finally{ clearTimeout(reloj); }
  const st = estado(r.checks);
  salida.push({id, status: st, checks: r.checks, actual: r.actual, ms: Date.now()-t0});
  console.log(id.padEnd(10), st.padEnd(8), `${r.checks.filter(c=>c.ok===true).length}/${r.checks.length}`, r.checks.filter(c=>c.ok!==true).map(c=>c.nombre.slice(0, 80)).join(" · ").slice(0, 400));
}
await nav.close(); srv.close();
const resumen = salida.reduce((a,x)=>(a[x.status]=(a[x.status]||0)+1, a), {});
const comp = salida.flatMap(x=>x.checks).reduce((a,c)=>{ const k = c.ok===true ? "PASS" : c.ok===false ? "FAIL" : /^BLOCKED/.test(String(c.detalle)) ? "BLOCKED" : "NOT_RUN"; a[k]=(a[k]||0)+1; a.total++; return a; }, {total:0});
fs.writeFileSync(SALIDA, JSON.stringify({ronda: 5, auditoria: "4.ª auditoría independiente del PR #4 (7688def), R4-01 a R4-19", app: path.relative(RAIZ, APP) || APP, html_sha: HTML_SHA, base_commit: COMMIT, html_igual_a_commit: HTML_IGUAL,
  snapshot_id: SNAPSHOT_ID, reloj: RELOJ, zona: "America/Santiago", navegador: "Chromium " + nav.version(), resumen, comprobaciones: comp, pruebas: salida}, null, 1));
console.log(JSON.stringify(resumen), JSON.stringify(comp));
