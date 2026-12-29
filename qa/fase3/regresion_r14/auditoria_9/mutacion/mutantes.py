# Mutantes M31– de la auditoría 9: cada uno deshace UNA corrección (texto exacto → texto anterior o apagado).
# Uso: python3 mutantes.py <html> <dir-salida>. Un mutante está «detectado» si al menos una verificación de su grupo falla.
import sys, os, json
H = open(sys.argv[1], encoding='utf-8').read(); OUT = sys.argv[2]
M = {
 # ── bloque A (seguridad alimentaria) ──
 # R20-AUD-01: una palabra que la app no conoce vuelve a contar como alimento identificado
 "M31_palabraDesconocidaConocida": ("const palabraIngConocida = w => { if(!w ||", "const palabraIngConocida = w => { if(true || !w ||", "AUD9A-R20"),
 # R20-AUD-02 (causa completa): el paréntesis vuelve a leerse del PRIMER «(» al ÚLTIMO «)» y sin la revisión de «?» y paréntesis rotos
 "M32_parentesisCodicioso": ('const trozaIng = x => { let d = 0, cab = "", g = ""; const grupos = [];',
   'const trozaIng = x => { const i = x.indexOf("("), j = x.lastIndexOf(")"); return i < 0 || j < i ? {cab: x, grupos: []} : {cab: (x.slice(0, i) + " " + x.slice(j + 1)).trim(), grupos: [x.slice(i + 1, j)]}; };\nconst trozaIng0 = x => { let d = 0, cab = "", g = ""; const grupos = [];', "AUD9A-R20",
   [('  if(!parentesisOk(x0) || /\\?/.test(x0)) return {txt: x0, clase:"desconocido"};', '')]),
 # R20-AUD-02 (UNA capa): solo se quita la revisión de «?» y paréntesis rotos de claseIngrediente; la lectura por grupos y la revisión de la lista siguen
 "M32a_soloUnaCapa": ('  if(!parentesisOk(x0) || /\\?/.test(x0)) return {txt: x0, clase:"desconocido"};', "", "AUD9A-R20"),
 # R20-AUD-03 (causa): la regla «estilo crema» vuelve a tragarse «choclo cremoso» (y con él el choclo)
 "M33_desambiguaBorraChoclo": ('  [/\\b(?:estilo crema|cream[\\s-]+style)\\b/g, "estilo cremoso"],', '  [/\\b(?:estilo crema|cream[\\s-]+style|choclo cremoso)\\b/g, "estilo cremoso"],', "AUD9A-R20"),
 # R20-AUD-03 (normalización redundante): solo se quita la regla nueva «choclo cremoso → choclo estilo cremoso»
 "M33a_reglaRedundante": ('  [/\\bchoclo cremoso\\b/g, "choclo estilo cremoso"],', "", "AUD9A-R20"),
 # R20-AUD-04: «INS 223», «E-223» o «E 223» dejan de leerse como el aditivo
 "M34_codigosSinNormalizar": ('const normaCodigos = t => String(t==null ? "" : t).replace(', 'const normaCodigos = t => String(t==null ? "" : t); const normaCodigos0 = t => String(t).replace(', "AUD9A-R20"),
 # R20-AUD-05: lo habitual de un plato vuelve a pasar por encima de lo declarado
 "M35_platoSobreDeclarado": ('    if((clasificaComposicion(a).clase==="preparacion" && !enIngredienteAbierto(a, [p])) || (esEnvasado(a) && etiquetaCubre(a, al))) continue;   // lo declarado o revisado manda', "", "AUD9A-R20"),
 # AUD9-N1: la lista declarada vuelve a apagar el aviso de un ingrediente sin su composición («avena, pasas» con sulfitos)
 "M36_listaApagaAviso": ("const enIngredienteAbierto = (a, pp) => {", "const enIngredienteAbierto = (a, pp) => false; const enIngredienteAbierto0 = (a, pp) => {", "AUD9A-R20"),
 # R20-AUD-06: la referencia comercial vuelve a mirarse solo en minúsculas y sin espacios
 "M37_refComercialEstricta": ('const refComercial = a => /^\\s*(?:ean|sw|off)\\s*:/i.test(String(a && a.ref || ""));', 'const refComercial = a => /^(?:ean|sw|off):/.test(String(a && a.ref || ""));', "AUD9A-R20"),
 # R20-AUD-07: un producto fresco con variedad, código de barras o tabla vuelve a ser «solo el alimento»
 "M38_frescoIgnoraEnvase": ("  if(txtCampo(x.ean).trim() || (Array.isArray(x.et) && x.et.length) || x.envasado===true) return false;", "", "AUD9A-R20"),
 # R20-AUD-08: la tabla que dice «puede tener aditivos» vuelve a ser simple
 "M39_aditivoIncierto": ('  { const ma = t.match(ADITIVO_INCIERTO); if(ma) return "puede tener aditivos sin nombrarlos: «" + ma[0] + "»"; }', "", "AUD9A-R20"),
 # R20-AUD-09: la carga de la tienda vuelve a perder ingredientes, alérgenos, trazas y variedad
 "M40_cargaPierdeCampos": ('          .forEach(([c, campo])=>{ if(k[c]!=null && f[k[c]]!=null && String(f[k[c]]).trim()!=="") x[campo] = f[k[c]]; });', "          ;", "AUD9A-R20"),
 # R20-AUD-09: un tamaño publicado ilegible vuelve a borrarse (y recupera la revisión antigua)
 "M41_envaseIlegibleBorrado": ('if(x.tam==null){ motivos.push("tamaño"); if(publicado(tam0)) x.envaseInvalido = true; }', 'if(x.tam==null){ motivos.push("tamaño"); }', "AUD9A-R20"),
 # R20-AUD-09: los números del envase vuelven a leerse con parseFloat («500abc» = 500)
 "M42_numeroLaxo": ('const numEstricto = v => typeof v==="number" ? (isFinite(v) ? v : null) : typeof v==="string" && /^\\s*\\d+(?:[.,]\\d+)?\\s*$/.test(v) ? Number(v.trim().replace(",", ".")) : null;',
                    'const numEstricto = v => { const x = parseFloat(String(v).replace(",", ".")); return isFinite(x) ? x : null; };', "AUD9A-R20"),
}
hechos = {}
for k, v in M.items():
    a, b, g = v[:3]; extra = v[3] if len(v) > 3 else []; c = H.count(a)
    if c != 1 or any(H.count(x) != 1 for x, _ in extra): hechos[k] = {"error": f"el texto aparece {c} veces"}; continue
    h = H.replace(a, b)
    for x, y in extra: h = h.replace(x, y)
    d = os.path.join(OUT, k, "app"); os.makedirs(d, exist_ok=True)
    open(os.path.join(d, "Mi alimentacion v1.4.html"), "w", encoding='utf-8').write(h)
    hechos[k] = {"grupo": g, "dir": os.path.join(OUT, k)}
print(json.dumps(hechos, ensure_ascii=False))
