# Mutantes M18–M30 de la auditoría 7: cada uno deshace UNA corrección (texto exacto → texto anterior o apagado).
# Uso: python3 mutantes.py <html> <dir-salida>. Un mutante está «detectado» si al menos una verificación de su grupo falla.
import sys, os, json
H = open(sys.argv[1], encoding='utf-8').read(); OUT = sys.argv[2]
M = {
 # R19-AUD-01/03: lo no entendido deja de bloquear («restricción sin confirmar» apagada)
 "M18_sinConfirmarApagado": ("  if(nlR.length){ const x = nlR[0],", "  if(0 && nlR.length){ const x = nlR[0],", "AUD7A-R19"),
 # R19-AUD-02: el catálogo editable vuelve a quitar la corrección de tipeo de un alérgeno
 "M19_catalogoQuitaTipeo": ("tk.forEach(k=>{ if(k.f && !k.fijo && !k.leido){ const c = corrigeR(k.w); if(c){ k.leido = c; leidas.push({escrito: k.w, leido: c}); } } });", "", "AUD7A-R19"),
 # R19-AUD-04: «sin información» / «ilegible» en la lista de ingredientes vuelve a contar como un ingrediente conocido
 "M20_listaSinDuda": ('  if(DUDA_ING.test(" " + x0.replace(/[().:*·-]+/g, " ").replace(/\\s+/g, " ") + " ")) return {txt: x0, clase:"desconocido"};', "", "AUD7A-R19"),
 # R19-AUD-05: un producto de origen personal con marca o código vuelve a saltarse la revisión
 "M21_personalSinSenal": ('if(a.origen==="personal") return senalComercial(a);', 'if(a.origen==="personal") return false;', "AUD7A-R19"),
 # R19-AUD-07: sin desambiguar (leche de coco = leche, nuez moscada = nuez, pan-fried = pan)
 "M22_sinDesambiguar": ('const desambigua0 = t => AMBIGUO_RE.reduce((x, [re, r])=>x.replace(re, r), String(t||""));', 'const desambigua0 = t => String(t||"");', "AUD7A-R19"),
 # R19-AUD-08: los productos formulados de la tabla vuelven a ser «simples»
 "M23_formuladoSimple": ('  { const mf = t.match(FORMULADO_TABLA); if(mf) return "formulado o con otro ingrediente: «" + mf[0] + "»"; }', "", "AUD7BC-R19"),
 # R19-AUD-09: la variedad publicada deja de contar como otra composición
 "M24_variedadIgnorada": (" && contieneTxt(ident, pub.variedad)", "", "AUD7BC-R19"),
 # R19-AUD-10: una presentación de hoy desconocida o ilegible vuelve a «demostrar» la revisada
 "M25_presentacionDesconocida": ('    const hoy = presentacionDe(a); if(!hoy) return {valida:false, motivo:"la presentación de hoy es desconocida o ilegible: no demuestra que sea el envase revisado"};', "    const hoy = presentacionDe(a); if(!hoy) return {valida:true, motivo:null};", "AUD7BC-R19"),
 # R19-AUD-18: un registro que falta por un momento vuelve a dejar lápida
 "M26_lapidaFalsa": ("if(!(c in recs) && vistos.has(c)){", "if(!(c in recs)){", "AUD7FG-R19"),
 # R19-AUD-19: una confirmación antigua vuelve a soltar un fallo más nuevo
 "M27_confirmacionAntigua": ("const sueltaFallo = (k, desde) => { const t = leeFalloT(), d = desde==null ? Date.now() : desde,", "const sueltaFallo = (k, desde) => { const t = leeFalloT(), d = Infinity,", "AUD7FG-R19"),
 # R19-AUD-21: la memoria de la asignación vuelve a depender de la CANTIDAD de recetas y precios
 "M28_memoPorCantidad": ('"|" + VER_DATOS + "|" + idObj(S.precios) + "|" + idObj(S.recetas) + "|" + idObj(S.alimentos) + "|" + JSON.stringify((S.compras||{}).marcados||[])', '"|" + (S.precios||[]).length + "|" + JSON.stringify((S.compras||{}).marcados||[]) + "|" + (S.recetas||[]).length', "AUD7FG-R19"),
 # R19-AUD-14: la caja de cada comida vuelve a calcular la despensa aparte (sin lo ya cocinado)
 "M30_cajaSinCocinado": ("const t = asignaInventario(id, demandasDe(id, mapa[id])); porAlim[id] = t;", "const t = tengoEnCasaPara(id, demandasDe(id, mapa[id])); porAlim[id] = t;", "AUD7D-R19"),
 # R19-AUD-20: el texto compartido vuelve a copiar el primer motivo (nombre del integrante y su alergia)
 "M29_textoConMotivo": ('(cc.estado==="desconocido" ? " ⚠ SIN CONFIRMAR para las restricciones del hogar (no se compra)" : " ⚠ NO CUMPLE las restricciones del hogar (no se compra)")', '` ⚠ NO CUMPLE: ${cc.motivosEstrictos[0]} (no se compra)`', "AUD7FG-R19"),
}
hechos = {}
for k, v in M.items():
    a, b, g = v; c = H.count(a)
    if c != 1: hechos[k] = {"error": f"el texto aparece {c} veces"}; continue
    d = os.path.join(OUT, k, "app"); os.makedirs(d, exist_ok=True)
    open(os.path.join(d, "Mi alimentacion v1.4.html"), "w", encoding='utf-8').write(H.replace(a, b))
    hechos[k] = {"grupo": g, "dir": os.path.join(OUT, k)}
print(json.dumps(hechos, ensure_ascii=False))
