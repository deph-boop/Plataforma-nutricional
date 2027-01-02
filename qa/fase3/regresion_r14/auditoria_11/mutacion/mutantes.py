# Mutantes de la auditoría 11 (R22): cada uno deshace UNA corrección de esta ronda (texto exacto → texto anterior o apagado), más los
# históricos que el mandato pide volver a mirar (M32a, M33a, M43, M44v2, M47a/b, M54, M83, M89/M89a, M91a, M94b/c/d).
# Uso: python3 mutantes.py <html> <dir-salida>. Cada mutante: (texto exacto, reemplazo, grupos[, extras]). «grupos» es una lista separada por
# comas; un grupo con prefijo «r5:», «r8:», «r9:» o «r10:» se corre con ese arnés (ronda5.mjs, ronda8.mjs…); sin prefijo, con ronda14.mjs.
# Un mutante está «detectado» si al menos una verificación de comportamiento de alguno de sus grupos falla (clasifica.mjs).
import sys, os, json
H = open(sys.argv[1], encoding='utf-8').read(); OUT = sys.argv[2]
M = {
 # ── R22-AUD-01: pasos de receta con el alérgeno ──
 "M101a_negacionSinAlcance": ("if(!ws.every(w=>ENTRE_NEG.has(w) || PON_TOK.test(w))) return false;", "", "AUD11A-R22,AUD10A-R14"),
 "M101b_texturaSinResultado": ('(TEXTURA_DESPUES.test(despues) && rige==="resultado")', "TEXTURA_DESPUES.test(despues)", "AUD11A-R22,AUD10A-R14"),
 "M101c_agregarSinObjeto": ('if(PON_TOK.test(w) || AGREGA_TOK.test(w)) return "agrega";', 'if(PON_TOK.test(w)) return "agrega";', "AUD11A-R22,AUD10A-R14"),
 "M101d_pasosIlegiblesOk": ("if(hayRestr && rec.pasos!=null && (!Array.isArray(rec.pasos)", "if(false && hayRestr && rec.pasos!=null && (!Array.isArray(rec.pasos)", "AUD11A-R22"),
 "M101e_productoSinDeclarar": ('return decl.includes(" " + sig + " ") || decl.includes(" " + sig + "s ") ? rr : m0.replace(/\\s/, " §nd "); }), s); };', "return rr; }), s); };", "AUD11A-R22,AUD10A-R14"),
 # ── R22-AUD-02/03: consumo en disputa y vínculo mayor que el evento ──
 "M102a_porcionesSinUnion": ("usosPlanLote(x).forEach(u=>{ if(!u.rec || !u.rv || !u.sv || !(u.g > 1e-9)) return;", "usosPlanLote(x).forEach(u=>{ if(!u.rec || !u.rv || !u.sv) return;", "AUD11A-R22,AUD9B-R20,AUD10B-R14",
   [("q.g[x.alim] = R6D(n(q.g[x.alim]) + u.g); }); });", "q.g[x.alim] = R6D(n(q.g[x.alim]) + u.g + u.disputa + u.sobreEvento + u.sinCantidad); }); });")]),
 "M103a_vinculoSinTope": ("const g = sabe && g0!=null ? R6D(Math.min(pide, g0)) : 0;", "const g = sabe ? pide : 0;", "AUD11A-R22,AUD9B-R20,AUD10B-R14"),
 "M103b_saldoInvisible": ("sobreEvento: sabe && g0!=null && pide > g0 + 1e-6 ? R6D(pide - g0) : 0}", "sobreEvento: 0}", "AUD11A-R22"),
 # ── R22-AUD-09: marcas de fallo de dos pestañas ──
 "M109a_sinSello": ('  try{ localStorage.setItem(selloFalloR(k, x.op), "1"); }catch(e){} return true; };', "  return true; };", "AUD11B-R22,AUD10F-R14"),
 "M109b_noRompeSellos": ("push(x); rompeSellosFallo(k); avisoFalloSinGuardar(k);", "push(x); avisoFalloSinGuardar(k);", "AUD11B-R22,AUD10F-R14"),
 "M109c_firmaSinRoto": ('const firmaFallo = x => "op:" + x.op + (x.roto ? "#roto" : "");', 'const firmaFallo = x => "op:" + x.op;', "AUD11B-R22,AUD10F-R14"),
 "M109d_sueltaDejaSello": (' try{ localStorage.removeItem(x.clave + "/s"); }catch(e){}', "", "AUD11B-R22,AUD10F-R14"),
 # ── R22-AUD-10: ACK antiguo e intención nueva ──
 "M110a_ackViejoConfirmaNuevo": ("const ops = it[c].ops.filter(op=>s.includes(op)); if(ops.length) quitaIntencionBorrado(k, [c], ops);", "const ops = it[c].ops.filter(op=>s.includes(op)); if(ops.length) quitaIntencionBorrado(k, [c]);", "AUD11B-R22,AUD10F-R14"),
 "M110b_presenciaCierra": ("else if(!est[c] && !tum[c] && !(c in cur)) quitaIntencionBorrado(k, [c]);", "else if((c in cur) || tum[c] || !est[c]) quitaIntencionBorrado(k, [c]);", "AUD11B-R22,AUD10F-R14"),
 "M110c_restauraSinCancelar": ('RESTAURA.add(x.k + "|" + x.c); quitaIntencionBorrado(x.k, [x.c]);', 'RESTAURA.add(x.k + "|" + x.c);', "AUD11B-R22,AUD10F-R14"),
 "M110d_sinCopiaSinMemoria": ("const m = memInt(); sin.forEach(c=>{ ((m[k] = m[k] || {})[c] = m[k][c] || []).push(idIntencion()); });", "", "AUD11B-R22,AUD10F-R14"),
 "M110e_reapareceRevive": ("if(intB[c] && !sel[c]){", "if(false && intB[c] && !sel[c]){", "AUD11B-R22,AUD10F-R14"),
 # regresiones que encontró la regresión completa (ver LEEME): la unión que CONSERVA un integrante no cancela el borrado; la cuarentena
 # vuelve a anotarse como borrado de la persona
 "M110f_unionNoCancela": ("if(uc && uc.v===v && uc.k===nm && uc.dueno===DUENO", "if(false && uc && uc.v===v && uc.k===nm && uc.dueno===DUENO", "AUD11B-R22,r9:TAB-R9,r10:MEZ-R10"),
 "M110g_cuarentenaEsBorrado": ('\n    && !(k==="plan" && c.indexOf("p:")===0 && cuar[c.slice(2)]));', ");", "AUD11B-R22,r8:CUA-R8"),
 # ── R22-AUD-12: versión y service worker ──
 "M112_versionSinRotar": ('const VERSION_APP = "2026-12-30-r14"', 'const VERSION_APP = "2026-12-30-r12"', "SWR-R22"),
 # ── R22-AUD-04..08 ──
 "M104a_desconocidoCero": ("return {costo: sinPrecio.length ? null : costo, costoMin: costo, sinPrecio}; }", "return {costo: costo, costoMin: costo, sinPrecio}; }", "AUD11D-R22,AUD10I-R14"),
 "M104b_minimoSinSigno": ('return x.costoMin > 0 ? `≥ ${clp(x.costoMin)} /porción` : "precio desconocido";', "return `${clp(x.costoMin)} /porción`;", "AUD11D-R22"),
 "M105a_sinDatoEsSinLimite": ('const muR = maxSemanaUI(), sinMax = muR.estado==="sin_limite";', 'const muR = maxSemanaUI(), sinMax = muR.estado==="sin_limite" || muR.estado==="sin_dato";', "AUD11D-R22,AUD9B-R20"),
 "M106a_fallaOculta": ("}catch(err){ recalculado = false; }", "}catch(err){ }", "AUD11D-R22"),
 "M107a_parcialComoTotal": ('const nutDS = (v, parcial, fmt, u) => parcial && !(v > 0) ? "sin dato de " + u : `${parcial ? "≥ " : ""}${fmt(v)} ${u}`;', "const nutDS = (v, parcial, fmt, u) => `${fmt(v)} ${u}`;", "AUD11D-R22"),
 "M108a_sinDatos": ("if(c1.datos!==c0.datos) return", "if(false) return", "AUD11D-R22"),
 "M108b_sinDia": ("if(c1.dia!==c0.dia) return", "if(false) return", "AUD11D-R22"),
 "M108c_preciosPorId": ("const ps = (S.precios||[]).map(x=>{ if(!x || typeof x!==\"object\") return JSON.stringify(x); const o = Object.assign({}, x); delete o.id; return JSON.stringify(o); }).sort();", "const ps = S.precios || [];", "AUD11D-R22,r5:MENU-R5"),
 # ── R22-AUD-11: memoria de Explorar ──
 "M111a_sinCongelar": ("function ponRecetario(j){ RECETARIO = j ? congelaRecetario(j) : j; VER_PUB++; return RECETARIO; }", "function ponRecetario(j){ RECETARIO = j; VER_PUB++; return RECETARIO; }", "AUD11D-R22,AUD10I-R14"),
 "M111b_sinVersionPub": ("function ponRecetario(j){ RECETARIO = j ? congelaRecetario(j) : j; VER_PUB++; return RECETARIO; }", "function ponRecetario(j){ RECETARIO = j ? congelaRecetario(j) : j; return RECETARIO; }", "AUD11D-R22,AUD10I-R14"),
 # ── etapa 3: los dos mecanismos juntos (doble defensa de los sobrevivientes M109d, M111b y M111d) y la corrección de B10m ──
 "M109e_sueltaSinSelloNiLimpieza": (' try{ localStorage.removeItem(x.clave + "/s"); }catch(e){}', "", "AUD11B-R22,AUD10F-R14", [('const hu = []; leeRegistrosFallo(hu); hu.forEach(c=>{ try{ localStorage.removeItem(c); }catch(e){} });', 'const hu = [];')]),
 "M110h_restauraSinSellar": ("SYNC.L = Math.max(n(SYNC.L), t ? n(t[0]) : 0) + 1; est[x.c] = [hashTxt(JSON.stringify(v)), SYNC.L, equipoSync()]; delete tum[x.c]; guardaSync();", "", "AUD11B-R22,AUD10F-R14"),
 "M110i_restauraQuedaVigente": ('    else if(!tum[c] && RESTAURA.has(k + "|" + c)) RESTAURA.delete(k + "|" + c); });', " });", "AUD11B-R22,AUD10F-R14"),
 "M110j_revisarIdFijo": ('  while(t["l:borradosRevisar:i:" + r]) r = id + "~" + (++i); return r; }', "  return r; }", "AUD11B-R22,AUD10F-R14"),
 "M111e_recetarioSinVersionNiIdentidad": ("function ponRecetario(j){ RECETARIO = j ? congelaRecetario(j) : j; VER_PUB++; return RECETARIO; }", "function ponRecetario(j){ RECETARIO = j ? congelaRecetario(j) : j; return RECETARIO; }", "AUD11D-R22,AUD10I-R14", [('id(S.recetas) + "|" + id(RECETARIO) + "|" + id(ct)', 'id(S.recetas) + "|" + 0 + "|" + id(ct)'), ('VER_PUB : 0) + "|" + id(RECETARIO) + "|" + CAT_ESTADO', 'VER_PUB : 0) + "|" + 0 + "|" + CAT_ESTADO')]),
 "M111f_catalogoSinVersionNiIdentidad": ("if(typeof CAT_ID!==\"undefined\") CAT_ID = null; VER_PUB++; return l; }", "if(typeof CAT_ID!==\"undefined\") CAT_ID = null; return l; }", "AUD11D-R22,AUD10I-R14", [('id(RECETARIO) + "|" + id(ct) + "|" + id(sw)', 'id(RECETARIO) + "|" + 0 + "|" + id(sw)'), ('CAT_ESTADO + "|" + id(ct) + ":" + (ct && ct.length)', 'CAT_ESTADO + "|" + 0 + ":" + (ct && ct.length)')]),
 "M111c_catalogoSinCongelar": ('l.forEach(x=>{ if(x && typeof x==="object") Object.freeze(x); }); Object.freeze(l);', "", "AUD11D-R22,AUD10I-R14"),
 "M111d_catalogoSinVersionPub": ("if(typeof CAT_ID!==\"undefined\") CAT_ID = null; VER_PUB++; return l; }", "if(typeof CAT_ID!==\"undefined\") CAT_ID = null; return l; }", "AUD11D-R22,AUD10I-R14"),
 # ── históricos ──
 "M32a_soloUnaCapa": ('  if(!parentesisOk(x0) || /\\?/.test(x0)) return {txt: x0, clase:"desconocido"};', "", "AUD10H-R14,AUD9A-R20"),
 "M33a_reglaRedundante": ('  [/\\bchoclo cremoso\\b/g, "choclo estilo cremoso", true],', "", "AUD10H-R14,AUD9A-R20,AUD11A-R22"),
 "M116_medianocheApagada": ('function vencioHoyModal(){ const m = $("#modal"), hoy = hoyISO(); if(!m || !MODAL_HOY || MODAL_HOY.dia===hoy) return null;', 'function vencioHoyModal(){ const m = $("#modal"), hoy = hoyISO(); if(true || !m || !MODAL_HOY || MODAL_HOY.dia===hoy) return null;', "AUD11E-R22,AUD10G-R14"),
 "M43_uneLoteSinBaseApagado": ('  if(g0 && o0 && typeof g0==="object" && typeof o0==="object" && (!!g0.base)!==(!!o0.base)', '  if(false && g0 && o0 && typeof g0==="object" && typeof o0==="object" && (!!g0.base)!==(!!o0.base)', "AUD9B-R20"),
 # M44v2 (disputaLoteG) se RETIRA en la corrida definitiva: la función se quitó de la app (sin llamadas desde R21-AUD-06; limpieza
 # pedida por el mandato tras revisar referencias dinámicas, pruebas y documentos). La primera corrida (con la función) la detectó solo
 # porque las pruebas la llamaban directamente como ayuda de medición.
 "M47a_tresViasCopiaInventario": ('        if(k==="despensa" && LOTE_INV.includes(f)) return;', "", "AUD10H-R14,AUD9B-R20"),
 "M47b_nuloEsCambio": (" && !(x[f]==null && base[f]==null))), cM = cambia(m), cO = cambia(o);", ")), cM = cambia(m), cO = cambia(o);", "AUD9B-R20,AUD10H-R14"),
 "M54_revalidaPierdeSinPrecio": ("...(sp0 => ({nSinPrecio: sp0.length, sinPrecio: sp0.slice(0, 8)}))(sinPrecioPlan()),", "", "AUD9B-R20,AUD11D-R22"),
 "M83_terceraBasePerdida": ("[g, o].forEach(x=>versionesLote(x).concat(x.versionesCantidad && x.versionesCantidad.some(v=>v && v.ep) ? [] : [", "[g, o].forEach(x=>[].concat(false ? [] : [", "AUD10B-R14"),
 "M89_sueltaSinFicha": ("  if(!esFicha(ficha) || ficha.gen!==DUENO) return false;\n  const u = refrescaFallo(), es = (u.secs[k] || []).concat(FALLO_SOLO_MEM[k] || []);", "  const u = refrescaFallo(), es = (u.secs[k] || []).concat(FALLO_SOLO_MEM[k] || []);", "AUD10F-R14"),
 "M89a_sueltaSinCubrir": ("  if(!es.every(x=>cubreFallo(ficha, k, x, firmaFallo(x)))) return false;\n", "", "AUD10F-R14,AUD11B-R22"),
 "M91a_compraSinDia": ("  const clave = JSON.stringify([hoyISO(), lunesISO(FECHA), S.plan,", "  const clave = JSON.stringify([lunesISO(FECHA), S.plan,", "AUD10G-R14,AUD11D-R22"),
 "M94b_firmaSinCuenta": ("const seg = hashExp(JSON.stringify([due, SW_ESTADO", 'const seg = hashExp(JSON.stringify(["", SW_ESTADO', "AUD10I-R14"),
 "M94c_firmaSinCuentaNiVaciado": ("const seg = hashExp(JSON.stringify([due, SW_ESTADO", 'const seg = hashExp(JSON.stringify(["", SW_ESTADO', "AUD10I-R14", [("  vaciaMemoriasTexto();\n", "\n")]),
 "M94d_sinVaciadoConFirma": ("  vaciaMemoriasTexto();\n", "\n", "AUD10I-R14"),
}
hechos = {}
for k, v in M.items():
    a, b, g = v[:3]; extra = v[3] if len(v) > 3 else []; c = H.count(a)
    if c != 1 or any(H.count(x) != 1 for x, _ in extra): hechos[k] = {"error": f"el texto aparece {c} veces" + ("".join(f"; extra {H.count(x)}" for x, _ in extra))}; continue
    h = H.replace(a, b)
    for x, y in extra: h = h.replace(x, y)
    d = os.path.join(OUT, k, "app"); os.makedirs(d, exist_ok=True)
    open(os.path.join(d, "Mi alimentacion v1.4.html"), "w", encoding='utf-8').write(h)
    hechos[k] = {"grupos": g.split(","), "dir": os.path.join(OUT, k)}
print(json.dumps(hechos, ensure_ascii=False))
