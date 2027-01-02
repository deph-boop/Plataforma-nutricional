# Mutantes de la auditoría 12 (R23). Uso: python3 mutantes.py <html> <dir-salida>  (mismo formato y el mismo corre.sh/clasifica.mjs
# de la auditoría 11: cada mutante es (texto exacto, reemplazo, grupos[, extras]); grupo con «r5:», «r8:», «r9:» o «r10:» = otro arnés).
# 1) Los 52 HISTÓRICOS de la auditoría 11 se toman TAL CUAL de ../../auditoria_11/mutacion/mutantes.py (no se copian a mano). Los que
#    ya no calzan con el HTML porque esta ronda cambió ese texto se ADAPTAN abajo (ADAPTADOS: mismo defecto, texto nuevo), con su
#    motivo. Sus grupos se amplían con los de esta ronda que miran la misma causa (AMPLIA): así se ve si las pruebas nuevas los matan;
#    el detalle de clasifica.mjs dice QUÉ verificación lo detectó (vieja o nueva).
# 2) Los NUEVOS (M123–M130) deshacen, cada uno, UNA corrección de esta ronda (por causa de R23-AUD-01…12).
import sys, os, json
AQUI = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(AQUI, "..", "..", "auditoria_11", "mutacion", "mutantes.py"), encoding="utf-8").read()
ns = {}; exec(src[src.index("M = {"):src.index("\nhechos = {}")], ns); HIST = ns["M"]
H = open(sys.argv[1], encoding='utf-8').read(); OUT = sys.argv[2]
ADAPTADOS = {
 # R23-AUD-06 cambió marcaFallo/guardaRegistroFallo (un fallo «roto» se repone sin sello; la copia de la sesión): mismo defecto
 "M109a_sinSello": ('  if(!x.roto) try{ localStorage.setItem(selloFalloR(k, x.op), "1"); }catch(e){} return true; };', "  return true; };", "AUD11B-R22,AUD10F-R14"),
 "M109b_noRompeSellos": ("push(x); rompeSellosFallo(k); guardaFalloSesion(); avisoFalloSinGuardar(k);", "push(x); guardaFalloSesion(); avisoFalloSinGuardar(k);", "AUD11B-R22,AUD10F-R14"),
 # R23-AUD-10 reescribió restauraBorrado en etapas (ya no usa RESTAURA.add ni est[x.c]): mismo defecto en el texto nuevo
 "M110c_restauraSinCancelar": ('  quitaIntencionBorrado(k, [c]);\n  guardar(k, "prefs"); delete sucio[k]; delete sucio.prefs; return true;', '  guardar(k, "prefs"); delete sucio[k]; delete sucio.prefs; return true;', "AUD11B-R22,AUD10F-R14"),
 "M110h_restauraSinSellar": ("  if(conSello){ const v = descompone(k, S[k])[c]; if(v!==undefined){ SYNC.L = Math.max(n(SYNC.L), t0 ? n(t0[0]) : 0) + 1; est[c] = [hashTxt(JSON.stringify(v)), SYNC.L, equipoSync()]; delete tum[c]; } }\n", "", "AUD11B-R22,AUD10F-R14"),
 # R23-AUD-12 rotó la marca (r14 → r15): mismo defecto (una marca que no es la de este código)
 "M112_versionSinRotar": ('const VERSION_APP = "2026-12-31-r15"', 'const VERSION_APP = "2026-12-30-r12"', "SWR-R22"),
 # R23-AUD-07 agregó «mal» al resultado de costoExp
 "M104a_desconocidoCero": ("return {costo: sinPrecio.length ? null : costo, costoMin: costo, sinPrecio, mal}; }", "return {costo: costo, costoMin: costo, sinPrecio, mal}; }", "AUD11D-R22,AUD10I-R14"),
 # R23-AUD-05: los precios entran con ESTABLE (claves ordenadas) en vez de JSON.stringify
 "M108c_preciosPorId": ("const ps = (S.precios||[]).map(x=>{ if(!x || typeof x!==\"object\") return JSON.stringify(x); const o = Object.assign({}, x); delete o.id; return ESTABLE(o); }).sort();", "const ps = S.precios || [];", "AUD11D-R22,r5:MENU-R5"),
}
AMPLIA = {"M101": "AUD12A-R23", "M33a": "AUD12A-R23", "M102": "AUD12B-R23", "M103": "AUD12B-R23", "M43": "AUD12B-R23", "M47": "AUD12B-R23", "M83": "AUD12B-R23",
          "M109": "AUD12D-R23", "M89": "AUD12D-R23", "M110": "AUD12E-R23,AUD12D-R23", "M104": "AUD12F-R23", "M107": "AUD12F-R23",
          "M108": "AUD12C-R23", "M54": "AUD12C-R23", "M111": "AUD12F-R23", "M94": "AUD12F-R23", "M91a": "AUD12C-R23"}
NUEVOS = {
 # ── R23-AUD-01: negación en los pasos ──
 "M123a_negacionSinFirmeza": ('if(negacionAlcanza(antes, despues) && negacionFirme(despues, P.segs.slice(si + 1).map(x=>x[1]).join(" "))) continue;', "if(negacionAlcanza(antes, despues)) continue;", "AUD12A-R23,AUD11A-R22,AUD10A-R14"),
 "M123b_opcionalEsProhibicion": ('const ENTRE_NEG = new Set("le les se te me lo la los las el un una unos unas nada de ningun ninguna tipo debes debe deben debera deberas".split(" "));',
    'const ENTRE_NEG = new Set("le les se te me lo la los las el un una unos unas nada de ningun ninguna tipo es necesario hace falta hay que debes debe deben debera deberas puedes puede necesitas necesita tienes tiene conviene recomendable recomienda".split(" "));', "AUD12A-R23,AUD11A-R22,AUD10A-R14"),
 # ── R23-AUD-02: el nombre de la receta como ingrediente declarado ──
 "M123c_nombreDeclara": ('out = [], decl = " " + String(txtIng || "").replace(/[^a-z0-9ñ]+/g, " ") + " ";', 'out = [], decl = " " + String(txtIng || "").replace(/[^a-z0-9ñ]+/g, " ") + " " + desambigua(sinTildes(rec.nombre || "")).replace(/[^a-z0-9ñ]+/g, " ") + " ";', "AUD12A-R23,AUD11A-R22,AUD10A-R14"),
 "M123d_platoCualquierPalabra": ("const esPlato = (nomT, w, pw, despues) => { const h = nomT[0]; if(!h) return false;", "const esPlato = (nomT, w, pw, despues) => { if(nomT.includes(w) || nomT.includes(pw)) return true; const h = nomT[0]; if(!h) return false;", "AUD12A-R23,AUD11A-R22"),
 # ── R23-AUD-03: artículo sin antecedente / producto no declarado ──
 "M123e_articuloBasta": ('if(!COMPRADO_RE.test(seg) && (formado || proc) && (rige!=="agrega" || ARTICULO_FIN.test(antes) || formado)) continue;', 'if(rige!=="agrega" || formado || ARTICULO_FIN.test(antes)) continue;', "AUD12A-R23,AUD11A-R22,AUD10A-R14"),
 "M123f_compradoNoCuenta": ('if(!COMPRADO_RE.test(seg) && (formado || proc)', "if((formado || proc)", "AUD12A-R23"),
 # ── R23-AUD-04: gramos por unidad de cada evento ──
 "M124a_factorDeHoy": ('const gramosEvento = (x, k, c, u) => { if(u==="un"){ const f = factorEvDe(x, k); return f!=null ? c*f : null; }', "const gramosEvento = (x, k, c, u) => {", "AUD12B-R23,AUD11A-R22,AUD9B-R20"),
 "M124b_sinFactorEsCero": ("const f = factorEvDe(x, k); return f!=null ? c*f : null; }", "const f = factorEvDe(x, k); return f!=null ? c*f : 0; }", "AUD12B-R23"),
 "M124c_uneFactorSinAbsorber": ('o[k] = !ta ? vb : !tb ? va : (typeof va==="number" && va===vb) ? va : null; });', "o[k] = !ta ? vb : !tb ? va : Math.max(n(va), n(vb)); });", "AUD12B-R23"),
 "M124d_noAnotaFactor": ("x.factorEv = Object.assign({}, x.factorEv || {}); x.factorEv[ev] = gu > 0 ? gu : null; }", "}", "AUD12B-R23"),
 # ── R23-AUD-05: ventana vencida / estado a medias ──
 "M125a_huellaSoloIds": ("const PORID = a => (Array.isArray(a) ? a : []).map(x=>ESTABLE(SIN_FOTO(x))).sort();", "const PORID = a => (Array.isArray(a) ? a : []).map(x=>String(x && x.id)).sort();", "AUD12C-R23,AUD11D-R22"),
 "M125b_sinCajaAislada": ("} finally { GUARDA_DIFERIDO = null; if(!preparado){", "} finally { GUARDA_DIFERIDO = null; if(false){", "AUD12C-R23,AUD11D-R22"),
 # ── R23-AUD-06: carrera de la marca de fallo ──
 "M126a_limpiezaSinReverificar": ("    if(sello()==null){ let rep = false; try{ localStorage.setItem(x.clave, val!=null ? val : JSON.stringify({rev: x.rev, gen: x.gen})); rep = true; }catch(e){}", "    if(false){ let rep = false; try{ localStorage.setItem(x.clave, val!=null ? val : JSON.stringify({rev: x.rev, gen: x.gen})); rep = true; }catch(e){}", "AUD12D-R23,AUD11B-R22,AUD10F-R14"),
 "M126b_sinSelloSeBorra": ("    if(sello()==null){ ok = false; break; }\n", "", "AUD12D-R23,AUD11B-R22,AUD10F-R14"),
 "M126c_memoriaSeVacia": ("function cargaFallo(){ FALLO_SOLO_MEM = FALLO_MEM_POR[DUENO] = FALLO_MEM_POR[DUENO] || {};", "function cargaFallo(){ FALLO_SOLO_MEM = FALLO_MEM_POR[DUENO] = {};", "AUD12D-R23,AUD11B-R22,AUD10F-R14"),
 "M126d_sinCopiaSesion": ("  try{ if(ks.length) sessionStorage.setItem(claveFalloSes(), JSON.stringify(Object.fromEntries(ks.map(k=>[k, FALLO_SOLO_MEM[k]])))); else sessionStorage.removeItem(claveFalloSes()); }catch(e){ ok = false; }\n", "", "AUD12D-R23,AUD11B-R22,AUD10F-R14"),
 "M126e_sinBloqueo": ("FALLO_BLOQUEADO = new Set(ok ? [] : ks); return ok; }", "FALLO_BLOQUEADO = new Set(); return ok; }", "AUD12D-R23"),
 # ── R23-AUD-10: restauración sellada antes de persistir (y NEW-09) ──
 "M127a_restauraSinGuardarDatos": ("  if(!escribeLocal(k)){ deshaceDatos(false); avisoNo(); return false; }\n", "  escribeLocal(k);\n", "AUD12D-R23,AUD12E-R23,AUD11B-R22"),
 "M127b_retiraSinGuardar": ('  if(!escribeLocal("prefs")){ const lp = S.prefs.borradosRevisar = S.prefs.borradosRevisar || []; if(!lp.some(y=>y.id===id)) lp.push(x); vuelveRet("prefs"); deshaceDatos(true); avisoNo(); return false; }\n', '  escribeLocal("prefs");\n', "AUD12D-R23,AUD12E-R23,AUD11B-R22"),
 "M127c_selloSinComprobar": ("let sellado = false; try{ sellado = guardaSync()!==false; }catch(e){ sellado = false; }", "let sellado = true; try{ guardaSync(); }catch(e){}", "AUD12D-R23,AUD12E-R23,AUD11B-R22"),
 "M127d_sinReclave": ('if(k==="prefs" && String(c).startsWith("l:borradosRevisar:")){ reclaveRevisar(v); return; }', 'if(k==="prefs" && String(c).startsWith("l:borradosRevisar:")){ return; }', "AUD12E-R23,AUD11B-R22"),
 # ── R23-AUD-12: marca de versión sin rotar (solo el HTML: este arnés muta el HTML; sw.js se enlaza sin cambios) ──
 "M130a_versionSinRotar": ('const VERSION_APP = "2026-12-31-r15"', 'const VERSION_APP = "2026-12-30-r14"', "SWR-R23"),
 # ── R23-AUD-07: cantidades y porciones inválidas ──
 "M128a_invalidaEsCero": ("function malFormadaRec(r){ const m = [];", "function malFormadaRec(r){ return []; const m = [];", "AUD12F-R23,AUD11D-R22,AUD10I-R14"),
 "M128b_porcionesUno": ('if(numPosRec(r && r.porciones)==null) m.push("porciones");', "", "AUD12F-R23,AUD11D-R22",
   [("function costoExp(r){ const mal = malFormadaRec(r), por = numPosRec(r.porciones);", "function costoExp(r){ const mal = malFormadaRec(r), por = numPosRec(r.porciones) || 1;"),
    ("function baseExp(r){ const mal = malFormadaRec(r), por = numPosRec(r.porciones),", "function baseExp(r){ const mal = malFormadaRec(r), por = numPosRec(r.porciones) || 1,")]),
 "M128c_recetarioAceptaMalFormada": ("if(malFormadaRec(src).length){ malFormadas.push(src.nombre); return; }", "", "AUD12F-R23"),
 # ── R23-AUD-08: ingredientes sin precio omitidos (NO_COSTEA por nombre, < 3 g por umbral) ──
 "M128d_noCosteaOmite": ("const pg = precioGramoRef(c.i); if(pg != null) costo += pg*g; else sinPrecio.push(c.n.split(\",\")[0]); });", "const pg = precioGramoRef(c.i); if(pg != null) costo += pg*g; else if(!NO_COSTEA.test(sinTildes(c.n))) sinPrecio.push(c.n.split(\",\")[0]); });", "AUD12F-R23,AUD11D-R22"),
 "M128e_menos3gOmite": ("const pg = precioGramoRef(c.i); if(pg != null) costo += pg*g; else sinPrecio.push(c.n.split(\",\")[0]); });", "const pg = precioGramoRef(c.i); if(pg != null) costo += pg*g; else if(!(g < 3)) sinPrecio.push(c.n.split(\",\")[0]); });", "AUD12F-R23,AUD11D-R22"),
 # ── R23-AUD-09: macros parciales mostradas como cero ──
 "M129a_nuloEsCero": ("const x = nutDato(c[d]); if(x==null) falta.add(k); else { v[k] += x*g/100; hay[k] = true; }", "const x = nutDato(c[d]); if(x==null){ if(k==='kcal' || k==='prot') falta.add(k); hay[k] = true; } else { v[k] += x*g/100; hay[k] = true; }", "AUD12F-R23,AUD11D-R22"),
 "M129b_fichaMinimoCero": ('val = pre && !(v[k] > 0) ? null : v[k],', "val = v[k],", "AUD12F-R23"),
 "M129c_repartoSinComprobar": ('const faltaReparto = [["prot","proteína"],["carb","hidratos"],["gras","grasas"]].filter(([k])=>incompleto(prom, k))', 'const faltaReparto = [["prot","proteína"],["carb","hidratos"],["gras","grasas"]].filter(([k])=>false)', "AUD12F-R23"),
 "M129d_menuSinFalta": ('falta: [["gras","g"],["carb","h"]].filter(([, d])=>usadoSin(d)).map(([k])=>k),', "falta: [],", "AUD12F-R23"),
 "M129e_anilloCero": ('const valorAnillo = (x, pre) => x.inc && !(x.v > 0) ? "sin dato" :', "const valorAnillo = (x, pre) => false ? \"sin dato\" :", "AUD12F-R23"),
 # ── agregados DESPUÉS de la primera corrida (resultado_mutacion.txt), para comprobar dos defensas dobles: M109c (firma sin «#roto») y
 #    M126b (la limpieza no mira si el registro ya no tiene sello) sobreviven cada uno solo; M126c (la memoria se vacía al cambiar de
 #    cuenta) sobrevive porque la copia de la sesión la repone. Cada combinado quita las DOS defensas: si se detecta, el par es una
 #    defensa doble y no un hueco de pruebas.
 "M126f_sinSelloNiFirmaRoto": ("    if(sello()==null){ ok = false; break; }\n", "", "AUD12D-R23,AUD11B-R22,AUD10F-R14",
   [('const firmaFallo = x => "op:" + x.op + (x.roto ? "#roto" : "");', 'const firmaFallo = x => "op:" + x.op;')]),
 "M126g_memoriaSeVaciaSinCopia": ("function cargaFallo(){ FALLO_SOLO_MEM = FALLO_MEM_POR[DUENO] = FALLO_MEM_POR[DUENO] || {};", "function cargaFallo(){ FALLO_SOLO_MEM = FALLO_MEM_POR[DUENO] = {};", "AUD12D-R23,AUD11B-R22,AUD10F-R14",
   [("  try{ if(ks.length) sessionStorage.setItem(claveFalloSes(), JSON.stringify(Object.fromEntries(ks.map(k=>[k, FALLO_SOLO_MEM[k]])))); else sessionStorage.removeItem(claveFalloSes()); }catch(e){ ok = false; }\n", "")]),
}
M = {}
for k, v in HIST.items():
    v = ADAPTADOS.get(k, v); pre = next((p for p in sorted(AMPLIA, key=len, reverse=True) if k.startswith(p)), None)
    if pre: v = (v[0], v[1], v[2] + "," + AMPLIA[pre]) + tuple(v[3:])
    M[k] = v
M.update(NUEVOS)
hechos = {}
for k, v in M.items():
    a, b, g = v[:3]; extra = v[3] if len(v) > 3 else []; c = H.count(a)
    if c != 1 or any(H.count(x) != 1 for x, _ in extra): hechos[k] = {"error": f"el texto aparece {c} veces" + ("".join(f"; extra {H.count(x)}" for x, _ in extra))}; continue
    t = H.replace(a, b)
    for x, y in extra: t = t.replace(x, y)
    d = os.path.join(OUT, k, "app"); os.makedirs(d, exist_ok=True); open(os.path.join(d, "Mi alimentacion v1.4.html"), "w", encoding="utf-8").write(t)
    hechos[k] = {"grupos": g.split(","), "adaptado": k in ADAPTADOS, "nuevo": k in NUEVOS}
print(json.dumps(hechos, ensure_ascii=False, indent=1))
