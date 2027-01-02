# Mutantes de la auditoría 13 (R24). Uso: python3 mutantes.py <html> <dir-salida>  (mismo formato, mismo corre.sh y clasifica.mjs de
# las auditorías 11 y 12: cada mutante es (texto exacto, reemplazo, grupos[, extras]); grupo con «r5:», «r8:», «r9:» o «r10:» = otro arnés).
# 1) Los HISTÓRICOS son la lista FINAL de la auditoría 12 (../../auditoria_12/mutacion/mutantes.py, que a su vez toma la de la 11): se
#    ejecuta ese archivo hasta antes de «hechos» (no se copian a mano). Los que ya no calzan porque esta ronda cambió ese texto se ADAPTAN
#    abajo con su motivo. Sus grupos se amplían (AMPLIA) con los de esta ronda que miran la misma causa.
# 2) Los NUEVOS (M131–M138) deshacen, cada uno, UNA corrección de esta ronda (R24-AUD-01…11 y 13).
import sys, os, json
AQUI = os.path.dirname(os.path.abspath(__file__))
F12 = os.path.join(AQUI, "..", "..", "auditoria_12", "mutacion", "mutantes.py"); src = open(F12, encoding="utf-8").read()
ns = {"__file__": F12, "__name__": "m12"}; exec(src[:src.index("\nhechos = {}")], ns); HIST = ns["M"]
H = open(sys.argv[1], encoding='utf-8').read(); OUT = sys.argv[2]
ADAPTADOS = {
 # R24-AUD-13 rotó la marca (r15 → r16 → r17): mismo defecto (una marca que no es la de este código)
 "M112_versionSinRotar": ('const VERSION_APP = "2027-01-01-r17"', 'const VERSION_APP = "2026-12-30-r12"', "SWR-R22"),
 "M130a_versionSinRotar": ('const VERSION_APP = "2027-01-01-r17"', 'const VERSION_APP = "2026-12-30-r14"', "SWR-R23"),
 # R24-AUD-01 agregó la condición retomaEntrePasos en la misma línea: mismo defecto (la negación vale sin ser firme)
 "M123a_negacionSinFirmeza": ('if(negacionAlcanza(antes, despues) && negacionFirme(despues, P.segs.slice(si + 1).map(x=>x[1]).join(" "))\n          && !retomaEntrePasos(', "if(negacionAlcanza(antes, despues)\n          && !retomaEntrePasos(", "AUD12A-R23,AUD11A-R22,AUD10A-R14"),
 # R24-AUD-03 cambió «!COMPRADO_RE.test(seg)» por «!comprado» (compradoTras): mismo defecto en el texto nuevo
 "M123e_articuloBasta": ('if(!comprado && (formado || proc) && (rige!=="agrega" || ARTICULO_FIN.test(antes) || formado)) continue;', 'if(rige!=="agrega" || formado || ARTICULO_FIN.test(antes)) continue;', "AUD12A-R23,AUD11A-R22,AUD10A-R14"),
 "M123f_compradoNoCuenta": ('if(!comprado && (formado || proc) && (rige!=="agrega" || ARTICULO_FIN.test(antes) || formado)) continue;', 'if((formado || proc) && (rige!=="agrega" || ARTICULO_FIN.test(antes) || formado)) continue;', "AUD12A-R23"),
}
AMPLIA = {"M123": "AUD13A-R24", "M101": "AUD13A-R24", "M124": "AUD13B-R24", "M128": "AUD13B-R24,AUD13F-R24", "M129": "AUD13F-R24",
          "M126": "AUD13C-R24", "M109": "AUD13C-R24", "M127": "AUD13D-R24", "M110": "AUD13D-R24", "M125": "AUD13F-R24", "M108": "AUD13F-R24"}
NUEVOS = {
 # ── R24-AUD-01: pronombre en un paso posterior ──
 "M131a_sinRetomaEntrePasos": ("function retomaEntrePasos(antes, pw, despues, txt){", "function retomaEntrePasos(antes, pw, despues, txt){ return false;", "AUD13A-R24,AUD12A-R23"),
 # ── R24-AUD-02: un proceso negado crea un antecedente falso ──
 "M131b_procesoNegadoCuenta": ('    if(!NO_PROCESO_ANTES.test(" " + (ctx || "") + " " + pre + " ")){ const cl =', "    if(true){ const cl =", "AUD13A-R24,AUD12A-R23"),
 # ── R24-AUD-03: producto comprado / regionalismo ──
 "M131c_compradoNoCuenta": ("const comprado = compradoTras(despues), regional = REGIONAL_ELABORADO.has(o),", "const comprado = false, regional = REGIONAL_ELABORADO.has(o),", "AUD13A-R24,AUD13H-R24"),
 "M131d_regionalNoCuenta": ("const comprado = compradoTras(despues), regional = REGIONAL_ELABORADO.has(o),", "const comprado = compradoTras(despues), regional = false,", "AUD13A-R24"),
 # ── R24-AUD-04: peso de nacimiento en conflicto acreditado por incG ──
 "M132a_incGAcredita": ("  const fe = x.factorEv; if(fe && typeof fe===\"object\") for(const k of m.keys()) if(Object.prototype.hasOwnProperty.call(fe, k) && factorEvDe(x, k)==null) m.set(k, null);\n", "", "AUD13B-R24,AUD12B-R23"),
 # ── R24-AUD-05: tienda de otra pestaña no absorbida ──
 "M132b_absorbeListaVieja": ("  absorbeOtraPestana(CLAVES);", '  absorbeOtraPestana(["perfil","prefs","plan","recetas","alimentos","despensa","compras","precios"]);', "AUD13F-R24,AUD12C-R23"),
 # ── R24-AUD-06: W1/W2 (el fallo sin registro no queda en el diario / se suelta sin revisar) ──
 "M133a_diarioNoAnota": ("    diarioAnota(k, x); }   // auditoría 13 (R24-AUD-06)", "    }   // auditoría 13 (R24-AUD-06)", "AUD13C-R24,AUD12D-R23"),
 "M133b_sueltaSinCubrir": ("    if(!todo.every(([x, f])=>cubreFallo(ficha, k, x, f))){ tx.abort(); return false; }\n", "", "AUD13C-R24,AUD13H-R24"),
 # ── R24-AUD-07: marca rota bloqueada para siempre ──
 "M133c_rotoBloqueaSiempre": ('if((u.secs[k] || []).some(x=>x.diario || x.roto)){ if(DIARIO.estado!=="no" && !SOLO_LECTURA) diarioSuelta(k, ficha); return false; }', 'if((u.secs[k] || []).some(x=>x.diario || x.roto)){ return false; }', "AUD13C-R24,AUD12D-R23"),
 # ── R24-AUD-08: porciones no válidas ──
 "M134a_porcionesNegativas": ("return isFinite(x) && x > 0 && x <= PORC_MAX && Math.abs(x*4 - Math.round(x*4)) < 1e-9 ? x : null; }", "return isFinite(x) && x !== 0 ? x : null; }", "AUD13B-R24,AUD12F-R23"),
 "M134b_porcionesSinCuartos": ("return isFinite(x) && x > 0 && x <= PORC_MAX && Math.abs(x*4 - Math.round(x*4)) < 1e-9 ? x : null; }", "return isFinite(x) && x > 0 && x <= PORC_MAX ? x : null; }", "AUD13B-R24"),
 # ── R24-AUD-09: ingrediente eliminado ──
 "M135a_eliminadoSoloCosto": ('    if(!a){ faltan.push("ingrediente eliminado"); nut.falta = [...new Set([...nut.falta, ...NUT_K])]; pesoIncompleto = true; return; }', '    if(!a){ faltan.push("ingrediente eliminado"); return; }', "AUD13F-R24,AUD12F-R23"),
 "M135b_diarioEliminadoCero": ("  const rec = receta(x.id); if(!rec) return nutDesconocido();", "  const rec = receta(x.id); if(!rec) return nutCero();", "AUD13F-R24,AUD13H-R24"),
 # ── R24-AUD-10: «0 g de proteína» por un dato desconocido ──
 "M136a_proteinaCero": ('  const dimT = (k, f, suf, nombre) => p[k]==null || (fa.includes(k) && !(p[k] > 0)) ? nombre + " sin dato" : (fa.includes(k) ? "≥ " : "") + f(p[k]) + suf;', '  const dimT = (k, f, suf, nombre) => f(p[k]||0) + suf;', "AUD13F-R24"),
 # ── R24-AUD-11: la marca «hay que subir» en una escritura aparte ──
 "M137a_sucioAparte": ("  if(SYNC.codigo){ SYNC.sucio = SYNC.sucio || {}; SYNC.sucio[k] = tickSucio(); SYNC.sucio.prefs = tickSucio(); SYNC.ok = SYNC.ok || {}; SYNC.ok[k] = null; SYNC.ok.prefs = null; }", "", "AUD13D-R24,AUD12E-R23"),
 # ── R24-AUD-13: marca de versión sin rotar ──
 "M138a_versionSinRotar": ('const VERSION_APP = "2027-01-01-r17"', 'const VERSION_APP = "2027-01-01-r16"', "SWR-R24"),
 # ── R24-NEW-09/10 (regresiones propias que encontró la regresión completa): sus detectores son las suites históricas ──
 "M139a_lineaInternaSinPorcion": ('  if(rec.id==null && !Object.prototype.hasOwnProperty.call(rec, "porciones")) return 1;\n', "", "r6:INV-R6,r6:IND-R6,r8:REC-R8,AUD13F-R24"),
 "M139b_arranqueSinDiario": ("  await diarioListo();         // R24-NEW-10", "  // R24-NEW-10", "r12:COM-R12"),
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
