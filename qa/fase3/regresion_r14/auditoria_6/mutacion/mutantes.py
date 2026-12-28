# Cada mutante deshace UNA corrección de la auditoría 6 (texto exacto → texto anterior). Uso: python3 mutantes.py <html> <dir-salida>
import sys, os, json
H = open(sys.argv[1], encoding='utf-8').read(); OUT = sys.argv[2]
M = {
 "M01_marcaNoLeidas": ("function marcaNoLeidas(e){", "function marcaNoLeidas(e){ return e;", "AUD6A-R14"),
 "M02_tablaSinCatalogo": ("    return !!c && txtCampo(c.n)===txtCampo(a.nombre) && txtCampo(c.o)===txtCampo(a.nombreOriginal); }\n  return false;\n}", "    return !!c && txtCampo(c.n)===txtCampo(a.nombre) && txtCampo(c.o)===txtCampo(a.nombreOriginal); }\n  return fuenteTabla(a);\n}", "AUD6B-R14"),
 "M03_elaboradoTabla": ("|| !!motivoElaboradoTabla(a)", "", "AUD6B-R14"),
 "M04_fichaSinEvidencia": ("if(a.etiquetaOk && vig.valida && !otroEnvase && !otroCodigo) f.etiquetaOk = a.etiquetaOk;", "if(a.etiquetaOk && !otroEnvase && !otroCodigo) f.etiquetaOk = a.etiquetaOk;", "AUD6C-R14"),
 "M07_sinRestarExceso": ("for(let i = us.length - 1; i >= 0 && quita > 1e-9; i--)", "for(let i = -1; i >= 0 && quita > 1e-9; i--)", "AUD6D-R14"),
 "M05_variedadFuera": ('const COMP_CAMPOS_SEG = COMP_CAMPOS.concat("variedad");', 'const COMP_CAMPOS_SEG = COMP_CAMPOS;', "AUD6C-R14"),
 "M06_unionSinEvidencia": ("const vale = x => !!x.etiquetaOk && evidenciaRevision(x).valida;", "const vale = x => !!x.etiquetaOk;", "AUD6C-R14"),
 "M08_creditoOtraReceta": ("if(u.rec && d.rec && u.rec!==d.rec) return;", "if(0) return;", "AUD6D-R14"),
 "M09_semanaVaciaValida": ("ok: !vacia && existen", "ok: existen", "AUD6E-R14"),
 "M10_protegidoSoloKcal": ("&& (!(nb[d].p > 0) || c.p >= nb[d].p*(1 - TOL_COB.prot)));", ");", "AUD6E-R14"),
 "M11_falloPisado": ("const g = new Set(leeFalloGuardado()); FALLO_SECCION.forEach(x=>g.add(x)); if(quita) g.delete(quita);", "const g = new Set(FALLO_SECCION); if(quita) g.delete(quita);", "AUD6F-R14"),
 "M12_saltaSinContenido": ("&& !FALLO_SECCION.has(k) && igualAloConfirmado(k)) break;", "&& !FALLO_SECCION.has(k)) break;", "AUD6F-R14"),
 "M14_parserApagado": ('return (xs||[]).flatMap(x=>interpretaRestriccion(x, esExcluye ? "exclusion" : "alergia").partes)', 'return (xs||[]).flatMap(x=>[x])', "AUD6A-R14"),
 "M13_recetaSinAviso": ('lin.push("", "⚠️ Antes de prepararla,', 'if(0) lin.push("", "⚠️ Antes de prepararla,', "AUD6G-R14"),
 "M15_memoSinVocabulario": ("if(IR_MEMO.v!==v) IR_MEMO = {v, m: new Map()};", "if(!IR_MEMO.v) IR_MEMO = {v, m: new Map()};", "AUD6H-R14"),
 "M16_memoModificable": ("[r.partes, r.noReconocidas, r.leidas].forEach(Object.freeze); r.leidas.forEach(Object.freeze); Object.freeze(r);", "", "AUD6H-R14"),
 "M17_coberturaIncompleta": ("cobertura: completo && !vv.vacia ? !!vv.cobertura : false", "cobertura: !!vv.cobertura", "AUD6E-R14"),
}
hechos = {}
for k, v in M.items():
    if v is None: continue
    a, b, g = v; c = H.count(a)
    if c != 1: hechos[k] = {"error": f"el texto aparece {c} veces"}; continue
    d = os.path.join(OUT, k, "app"); os.makedirs(d, exist_ok=True)
    open(os.path.join(d, "Mi alimentacion v1.4.html"), "w", encoding='utf-8').write(H.replace(a, b))
    hechos[k] = {"grupo": g, "dir": os.path.join(OUT, k)}
print(json.dumps(hechos, ensure_ascii=False))
