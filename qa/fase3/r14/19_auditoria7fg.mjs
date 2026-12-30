// AUDITORÍA 7 · BLOQUES F, G y parte de D (R19-AUD-18, R19-AUD-19, R19-AUD-20, R19-AUD-15). Datos SINTÉTICOS.
// Lo esperado sale de la REGLA del propietario, escrito a mano:
//  · F18: un registro que falta por un momento NO es un borrado. Solo un borrado explícito de esta pestaña (el registro estuvo en
//    su memoria y ya no está) deja lápida. Intercalado controlado, por sección: (1) la otra pestaña crea y su sello llega ANTES que
//    los datos; (2) esta pestaña sella → sin lápida falsa y sin lápida en el paquete que va a la cuenta; (3) llegan los datos → se
//    sellan normal; (4) un borrado legítimo sí deja lápida; (5) una copia antigua no revive lo borrado.
//  · F19: una confirmación ANTIGUA (lo recibido antes del fallo) no borra un fallo más nuevo; el almacenamiento lleno deja el fallo
//    en memoria; el fallo es de la cuenta que lo tuvo.
//  · G20: el texto que se comparte no lleva nombres de integrantes, alergias ni la frase de la restricción.
//  · D15: un monto desconocido no se muestra como $0; una meta desconocida no es «meta 0».
export default h => {
  const {abre, paso, cierra} = h;
  const PREP = String.raw`
  window.__secc7 = {
    alimentos: [S=>{ S.alimentos = S.alimentos.filter(x=>x.id!=="qa7f-a").concat({id:"qa7f-a", nombre:"Alimento QA7F", cat:"Otros", kcal:10, prot:0}); }, S=>{ S.alimentos = S.alimentos.filter(x=>x.id!=="qa7f-a"); }],
    recetas: [S=>{ S.recetas = S.recetas.filter(x=>x.id!=="qa7f-r").concat({id:"qa7f-r", nombre:"Receta QA7F", porciones:1, ing:[], pasos:["Servir."], franja:["Cena"]}); }, S=>{ S.recetas = S.recetas.filter(x=>x.id!=="qa7f-r"); }],
    despensa: [S=>{ S.despensa = (S.despensa||[]).filter(x=>x.id!=="qa7f-d").concat({id:"qa7f-d", alim:"qa7f-a", g:100, fecha:"2027-01-04"}); }, S=>{ S.despensa = (S.despensa||[]).filter(x=>x.id!=="qa7f-d"); }],
    compras: [S=>{ S.compras.compromisos = (S.compras.compromisos||[]).filter(x=>x.id!=="qa7f-c").concat({id:"qa7f-c", monto:1000, fecha:"2027-01-04", desc:"Compromiso QA7F"}); }, S=>{ S.compras.compromisos = (S.compras.compromisos||[]).filter(x=>x.id!=="qa7f-c"); }],
    prefs: [S=>{ S.prefs.gastos = (S.prefs.gastos||[]).filter(x=>x.id!=="qa7f-g").concat({id:"qa7f-g", monto:1000, fecha:"2027-01-04", desc:"Gasto QA7F"}); }, S=>{ S.prefs.gastos = (S.prefs.gastos||[]).filter(x=>x.id!=="qa7f-g"); }],
    plan: [S=>{ S.plan = Object.assign({}, S.plan, {"6|Cena": {rec:"qa7f-r", porciones:1}}); }, S=>{ const p = Object.assign({}, S.plan); delete p["6|Cena"]; S.plan = p; }]};
  window.__carrera7 = k => { __adulto(); const [pon, saca] = __secc7[k];
    SYNC.est = SYNC.est || {}; SYNC.tum = SYNC.tum || {}; sellaLocal(k);
    const antes = descompone(k, S[k]); const copia = JSON.parse(JSON.stringify(S[k])); pon(S); const conReg = descompone(k, S[k]);
    const c = Object.keys(conReg).find(z=>!(z in antes)); if(!c) return {k, error:"sin registro"};
    const v = conReg[c]; S[k] = copia;   // esta pestaña TODAVÍA no tiene el registro
    // (1) la otra pestaña guardó su marca de sincronización (con el sello del registro) antes que sus datos
    SYNC.L = n(SYNC.L) + 1; SYNC.est[k][c] = [hashTxt(JSON.stringify(v)), SYNC.L, "equipo-otra-pestana-qa7f"];
    // (2) esta pestaña sella en ese intervalo
    const r1 = sellaLocal(k); const falsa = !!(SYNC.tum[k] && SYNC.tum[k][c]), sigueSello = !!(SYNC.est[k] && SYNC.est[k][c]), paq = paqueteSync(k, r1), lapidaSube = !!(paq.b && paq.b[c]);
    // (3) llegan los datos de la otra pestaña
    pon(S); vioPestana(k, JSON.stringify(S[k])); sellaLocal(k);   // como lo hace el aviso «storage» de la otra pestaña
    const tieneReg = c in descompone(k, S[k]), sellado = !!(SYNC.est[k] && SYNC.est[k][c]) && !(SYNC.tum[k] && SYNC.tum[k][c]);
    // (4) borrado legítimo en esta pestaña
    saca(S); sellaLocal(k); const lapida = !!(SYNC.tum[k] && SYNC.tum[k][c]) && !(SYNC.est[k] && SYNC.est[k][c]);
    // (5) una copia antigua vuelve a traer el registro: no lo revive
    pon(S); sellaLocal(k); const revivido = c in descompone(k, S[k]);
    saca(S); if(k!=="plan") guardar(k);
    return {k, falsa, sigueSello, lapidaSube, tieneReg, sellado, lapida, revivido}; };
  window.__g7 = () => { __adulto(); S.prefs.alergias = []; S.prefs.estilo = ""; S.prefs.disgustos = [];
    S.prefs.miembros = [{id:"qa7g-m", nombre:"Integrante Reservado QA7G", edad:34, sexo:"F", peso:60, alergias:["maní"], estilo:"", excluye:["No como cilantro"]}]; sincronizaHogar();
    S.prefs.franjas = ["Desayuno","Almuerzo","Once","Cena"];
    S.alimentos = S.alimentos.filter(a=>!/^qa7g-/.test(a.id)).concat({id:"qa7g-mn", nombre:"Maní tostado", cat:"Frutos secos", kcal:580, prot:26, carb:16, gras:49, fib:8}, {id:"qa7g-ar", nombre:"Arroz QA7G", cat:"Cereales", kcal:360, prot:7, carb:79, gras:0.6, fib:1.3});
    S.recetas = S.recetas.filter(r=>!/^qa7g-/.test(r.id)).concat({id:"qa7g-r", nombre:"Postre QA7G de maní", porciones:1, ing:[{alim:"qa7g-mn", g:40}], pasos:["Servir."], franja:["Almuerzo"]}, {id:"qa7g-r2", nombre:"Arroz QA7G graneado", porciones:1, ing:[{alim:"qa7g-ar", g:80}], pasos:["Cocer."], franja:["Cena"]});
    const d = (new Date(FECHA+"T12:00:00").getDay()+6)%7; S.plan = {[d + "|Almuerzo"]: {rec:"qa7g-r", porciones:1}, [d + "|Cena"]: {rec:"qa7g-r2", porciones:1}}; guardar("perfil","prefs","alimentos","recetas","plan"); COMPRA_MEMO = null; if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
    const ds = textoDiarioSemanal(diaDS(d), DIAS.map((_,i)=>diaDS(i)), metas(), null);
    const sinMeta = textoDiarioSemanal(diaDS(d), DIAS.map((_,i)=>diaDS(i)), {prot:null, kcal:null}, null);
    S.prefs.miembros = []; sincronizaHogar(); guardar("prefs");
    return {aviso: /Postre QA7G de maní ⚠ (?:NO CUMPLE|SIN CONFIRMAR) las restricciones del hogar/.test(ds), fuga: /Reservado|alergia|cilantro|\(alergia|integrante/i.test(ds), control: /Arroz QA7G graneado/.test(ds) && !/Arroz QA7G graneado ⚠/.test(ds),
      sinMeta: /sin meta/.test(sinMeta) && !/meta 0\b/.test(sinMeta), texto: ds.split("\n").slice(0, 4).join(" / ")}; };
  `;
  const corre = (pag, fn) => pag.evaluate(async ([P, f])=>{ (0,eval)(P); return await (0,eval)("(" + f + ")")(); }, [PREP, String(fn)]);
  const SECC = ["alimentos","recetas","despensa","compras","prefs","plan"];
  return {
  async "AUD7FG-R19"(nav, base){
    const E = await abre(nav, base); const {pag} = E; const cs = [];
    const caso = async (nombre, fn, f) => paso(cs, nombre, async ()=>{ const r = await corre(pag, fn); return {ok: !!f(r), det: r}; });
    try{
    // ── R19-AUD-18 · carrera de sellaLocal, sección por sección ──
    for(const k of SECC){
      await caso(`AUD7.F18 «${k}»: el sello de la otra pestaña llega antes que sus datos → sin lápida falsa (ni aquí ni en lo que sube); llegan los datos → se sellan; un borrado legítimo → lápida; una copia antigua → no revive`,
        `()=>__carrera7(${JSON.stringify(k)})`,
        r=>!!r && r.k===k && r.falsa===false && r.sigueSello===true && r.lapidaSube===false && r.tieneReg===true && r.sellado===true && r.lapida===true && r.revivido===false);
    }
    // ── R19-AUD-19 · fallos de almacenamiento y confirmaciones antiguas ──
    await caso("AUD7.F19 una confirmación de lo recibido ANTES del fallo no lo suelta; una de lo recibido DESPUÉS sí; un fallo de otra pestaña más nuevo tampoco se suelta con una confirmación antigua; almacenamiento lleno → el fallo queda en memoria; otra cuenta no ve el fallo. Control: formato antiguo (lista) se suelta con una confirmación nueva",
      `()=>{ const marca = k => typeof marcaFallo==="function" ? marcaFallo(k) : (FALLO_SECCION.add(k), persisteFallo());
        const claveT = () => typeof claveFalloT==="function" ? claveFalloT() : claveFallo() + "_t";
        // auditoría 11 (R22-AUD-09): la marca también vive en registros propios (claveFallo()+"/<sección>/<op>"): se limpian igual
        const limpia = () => { try{ localStorage.removeItem(claveFallo()); localStorage.removeItem(claveT()); const p = claveFallo() + "/"; Object.keys(localStorage).filter(x=>x.indexOf(p)===0).forEach(x=>localStorage.removeItem(x)); }catch(_){} cargaFallo(); };
        // auditoría 10 (R21-AUD-12): la confirmación es la FICHA de una copia pedida (fichaRecepcion) en el momento que el caso indica
        const ficha = t => typeof fichaRecepcion==="function" ? fichaRecepcion() : t;
        limpia(); const t0 = ficha(Date.now() - 5000); marca("recetas"); const vieja = sueltaFallo("recetas", t0), sigue1 = estadoSeccion("recetas")==="fallo";
        sueltaFallo("recetas", ficha(Date.now() + 1000)); const suelta = estadoSeccion("recetas")!=="fallo";
        limpia(); const fo = ficha(Date.now()); localStorage.setItem(claveFallo(), JSON.stringify(["recetas"])); localStorage.setItem(claveT(), JSON.stringify({recetas: Date.now() + 60000})); cargaFallo(); sueltaFallo("recetas", fo); const otraPest = estadoSeccion("recetas")==="fallo";
        const lista = JSON.parse(localStorage.getItem(claveFallo()) || "null"); const formato = Array.isArray(lista);   // la lista sigue siendo una lista (versiones anteriores la leen)
        limpia(); const set0 = Storage.prototype.setItem; Storage.prototype.setItem = function(k, v){ if(String(k).endsWith("/fallo_sec") || String(k).includes("/fallo_sec/")) throw new Error("QuotaExceededError"); return set0.call(this, k, v); };
        let lleno; try{ marca("alimentos"); lleno = estadoSeccion("alimentos")==="fallo"; } finally { Storage.prototype.setItem = set0; }
        limpia(); marca("plan"); const d0 = DUENO; let otraCuenta; try{ DUENO = d0 + "-qa7f-otra"; otraCuenta = leeFalloGuardado().includes("plan"); } finally { DUENO = d0; }
        limpia(); localStorage.setItem(claveFallo(), JSON.stringify(["precios"])); cargaFallo(); const antiguo0 = estadoSeccion("precios")==="fallo"; sueltaFallo("precios", ficha(Date.now() + 1000)); const antiguo = antiguo0 && estadoSeccion("precios")!=="fallo";
        limpia(); return {sigue1, suelta, otraPest, formato, lleno, otraCuenta, antiguo}; }`,
      r=>!!r && r.sigue1===true && r.suelta===true && r.otraPest===true && r.formato===true && r.lleno===true && r.otraCuenta===false && r.antiguo===true);
    // ── R19-AUD-20 · texto compartido ──
    await caso("AUD7.G20 el diario semanal que se comparte avisa «NO CUMPLE / SIN CONFIRMAR las restricciones del hogar» sin el nombre del integrante, su alergia ni su exclusión; control: la receta compatible va sin aviso",
      `()=>__g7()`, r=>!!r && r.aviso===true && r.fuga===false && r.control===true);
    // ── R19-AUD-15 · formatos ──
    await caso("AUD7.D15 montos: desconocido (null, undefined, texto, NaN) → «sin dato», nunca «$0»; cero explícito → «$0»; $1.500 → «$1.500»; meta desconocida → «sin meta», nunca «meta 0»",
      `()=>({nulo: clp(null), indef: clp(undefined), texto: clp("abc"), nan: clp(NaN), cero: clp(0), monto: clp(1500), meta: __g7().sinMeta})`,
      r=>!!r && ["nulo","indef","texto","nan"].every(k=>r[k]==="sin dato") && r.cero==="$0" && r.monto==="$1.500" && r.meta===true);
    // ── R19-AUD-21 · memorias por versión del contenido, no por cantidad ──
    await caso("AUD7.H21 la asignación de la despensa guardada en memoria se rehace cuando cambia el INGREDIENTE de una receta (misma cantidad de recetas), cuando llega una receta cambiada por sincronización y cuando cambia un precio: siempre igual al cálculo sin memoria (referencia independiente)",
      `()=>{ __adulto(); S.prefs.franjas = ["Desayuno","Almuerzo","Once","Cena"]; const d = (new Date(FECHA+"T12:00:00").getDay()+6)%7;
        S.alimentos = S.alimentos.filter(a=>!/^qa7h-/.test(a.id)).concat({id:"qa7h-a", nombre:"Lentejas QA7H", cat:"Legumbres", kcal:340, prot:24, carb:60, gras:1, fib:11}, {id:"qa7h-b", nombre:"Garbanzos QA7H", cat:"Legumbres", kcal:360, prot:19, carb:61, gras:6, fib:12});
        S.recetas = S.recetas.filter(r=>!/^qa7h-/.test(r.id)).concat({id:"qa7h-r", nombre:"Guiso QA7H", porciones:1, ing:[{alim:"qa7h-a", g:100}], pasos:["Cocer."], franja:["Almuerzo"]});
        S.despensa = (S.despensa||[]).filter(x=>!/^qa7h-/.test(x.id)).concat({id:"qa7h-d1", alim:"qa7h-a", g:100, fecha:"2027-01-04"}, {id:"qa7h-d2", alim:"qa7h-b", g:100, fecha:"2027-01-04"});
        S.plan = {[d + "|Almuerzo"]: {rec:"qa7h-r", porciones:1}}; guardar("alimentos","recetas","despensa","plan");
        const igual = () => JSON.stringify(asignacionStock())===JSON.stringify(asignacionStock(S.plan));
        const a0 = igual(); const m0 = JSON.stringify(asignacionStock());
        S.recetas = S.recetas.map(r=>r.id==="qa7h-r" ? Object.assign({}, r, {ing:[{alim:"qa7h-b", g:100}]}) : r); guardar("recetas");
        const a1 = igual(), cambio1 = JSON.stringify(asignacionStock())!==m0;
        const rs = JSON.parse(JSON.stringify(S.recetas)).map(r=>r.id==="qa7h-r" ? Object.assign(r, {ing:[{alim:"qa7h-a", g:50}]}) : r); aplicaSeccion("recetas", rs);
        const a2 = igual();
        const total0 = compraEstimadaSemana(); S.precios = (S.precios||[]).filter(p=>!/^qa7h/.test(p.id||"")).concat({id:"qa7h-p", alim:"qa7h-a", tienda:"Jumbo", tipo:"ref", unidad:"kg", cant:1, precio:2000, fecha:"2027-01-04"}); guardar("precios");
        const t1 = JSON.stringify(compraEstimadaSemana()); S.precios = S.precios.map(p=>p.id==="qa7h-p" ? Object.assign({}, p, {precio: 9000}) : p); guardar("precios");
        const t2 = JSON.stringify(compraEstimadaSemana()); COMPRA_MEMO = null; const t2ref = JSON.stringify(compraEstimadaSemana());
        S.precios = S.precios.filter(p=>p.id!=="qa7h-p"); S.despensa = S.despensa.filter(x=>!/^qa7h-/.test(x.id)); S.plan = {}; guardar("precios","despensa","plan");
        return {a0, a1, cambio1, a2, precio: t2===t2ref}; }`,
      r=>!!r && r.a0===true && r.a1===true && r.cambio1===true && r.a2===true && r.precio===true);
    } finally { await cierra(E); }
    return {checks: cs};
  }};
};
