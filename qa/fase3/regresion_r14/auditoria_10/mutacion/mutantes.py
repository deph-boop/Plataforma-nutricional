# Mutantes M78– de la auditoría 10 (R21-AUD-17): cada uno deshace UNA corrección de esta ronda (texto exacto → texto anterior o apagado).
# Uso: python3 mutantes.py <html> <dir-salida>. Un mutante está «detectado» si al menos una verificación de su grupo falla. Un mutante
# que impide ARRANCAR la app (error de página al cargar) se informa como «error de ejecución», no como detectado.
# También se vuelven a correr los tres sobrevivientes de la auditoría 9 (M32a, M33a, M47a) contra el grupo nuevo AUD10H-R14.
import sys, os, json
H = open(sys.argv[1], encoding='utf-8').read(); OUT = sys.argv[2]
M = {
 # ── sobrevivientes de la auditoría 9, ahora contra el grupo AUD10H-R14 ──
 "M32a_soloUnaCapa": ('  if(!parentesisOk(x0) || /\\?/.test(x0)) return {txt: x0, clase:"desconocido"};', "", "AUD10H-R14"),
 "M33a_reglaRedundante": ('  [/\\bchoclo cremoso\\b/g, "choclo estilo cremoso"],', "", "AUD10H-R14"),
 "M47a_tresViasCopiaInventario": ('        if(k==="despensa" && LOTE_INV.includes(f)) return;', "", "AUD10H-R14"),
 # cierre (M47b, auditoría 9, mismo texto que su mutante histórico): «vence: null» frente a «vence» ausente vuelve a contar como un cambio.
 # Su grupo original (AUD9B.11e) lo detecta solo si gana A el desempate de sellos, que es aleatorio; AUD10H.17i/17j fijan el ganador.
 "M47b_nuloEsCambio": (" && !(x[f]==null && base[f]==null))), cM = cambia(m), cO = cambia(o);", ")), cM = cambia(m), cO = cambia(o);", "AUD10H-R14"),
 # ── bloque A ──
 # R21-AUD-01 (invalidación de etiqueta): otra composición publicada hoy deja de invalidar la revisión anterior
 "M78_etiquetaNoSeInvalida": ("const difs = diferenciasComposicion(pub, a), otra = difs.length > 0 || versiones.length > 0;", "const difs = diferenciasComposicion(pub, a), otra = false;", "AUD10A-R14"),
 # R21-AUD-02 (fresco procesado): «envasado» como texto («true», «sí») o inválido vuelve a pasar como fresco
 "M79_envasadoTextoIgnorado": ('  { const ev = envasadoValor(x); if(ev===true || ev==="invalido") return false; }', "", "AUD10A-R14"),
 # R21-AUD-03 (envase NULL): la oferta que no publica su envase vuelve a darse por la presentación revisada
 "M80_envaseNuloIgual": ("const otroEnvase = !!(pub.envaseInvalido || (oferta && !prPub) || (prPub && !mismaPresentacion(prRev, prPub)));", "const otroEnvase = !!(pub.envaseInvalido || (prPub && !mismaPresentacion(prRev, prPub)));", "AUD10A-R14"),
 # R21-AUD-04 (estructura anidada): un grupo vacío «()» vuelve a ser composición conocida
 "M81_grupoVacioConocido": ('  if(grupos.some(g=>!/[a-z0-9ñ]/.test(g))) return {txt: x0, clase:"desconocido"};', "", "AUD10A-R14"),
 # R21-AUD-04 (ambiguos): lo ambiguo dentro de la lista («aceite vegetal») vuelve a certificar la composición
 "M81a_ambiguoCertifica": ("  if(ambiguos.length) return {ok:false, soloAmbiguos:true,", "  if(false) return {ok:false, soloAmbiguos:true,", "AUD10A-R14"),
 # R21-AUD-05 (receta contradictoria): los pasos que agregan el alérgeno dejan de contar
 "M82_pasosNoContradicen": ("    else if((paso = pasoAgrega(rec, pal, txtIng))) motivos.push(", "    else if(false && (paso = pasoAgrega(rec, pal, txtIng))) motivos.push(", "AUD10A-R14"),
 # ── bloque B ──
 # R21-AUD-06 (tercera base perdida): la unión vuelve a tomar solo las dos bases de entrada (no el conjunto de versiones)
 "M83_terceraBasePerdida": ("[g, o].forEach(x=>versionesLote(x).concat(x.versionesCantidad && x.versionesCantidad.some(v=>v && v.ep) ? [] : [", "[g, o].forEach(x=>[].concat(false ? [] : [", "AUD10B-R14"),
 # R21-AUD-07 (revisión de receta): lo cocinado vuelve a cubrir por el id de la receta (sin versión de receta ni de comida)
 "M84_usoSinVersion": ("const usoCubre = (u, d) => !!(u && d && u.rec && d.rec && u.rec===d.rec && u.rv && d.rv && u.rv===d.rv && u.sv && d.sv && u.sv===d.sv);",
   "const usoCubre = (u, d) => !!(u && d && u.rec && d.rec && u.rec===d.rec);", "AUD10B-R14"),
 # ── bloques C y D ──
 # R21-AUD-08 (costo desconocido): un importe con faltantes vuelve a tener total (el subtotal conocido como si fuera el total)
 "M85_desconocidoEsTotal": ("    return {conocido: c, faltan: f, total: f ? null : c}; },", "    return {conocido: c, faltan: f, total: c}; },", "AUD10C-R14"),
 # R21-AUD-09 (huella sin ajuste): la versión del plan vuelve a ignorar el ajuste de porción
 "M86_huellaSinAjuste": ('    if(k==="porciones" || k==="ajuste" || k==="porcionesProtegidas"){ const q = porcionValida(v); v = q==null ? {ilegible: String(v)} : q; }',
   '    if(k==="ajuste") return;\n    if(k==="porciones" || k==="porcionesProtegidas"){ const q = porcionValida(v); v = q==null ? {ilegible: String(v)} : q; }', "AUD10D-R14"),
 # R21-AUD-10 (cobertura NULL): una cobertura desconocida vuelve a aprobar
 "M87_coberturaNulaAprueba": ("(mismo || cobertura===true), motivos,", "(mismo || cobertura!==false), motivos,", "AUD10D-R14"),
 # ── bloque E ──
 # R21-AUD-11 (revalidación del perfil): el menú del diálogo vuelve a pasar a la semana sin revisar el contexto con que se calculó
 "M88_sinRevalidarContexto": ("  if(r && r.contexto){ const v = revalidaContexto(r.contexto); if(!v.ok) return {ok:false, msg: v.msg, motivo: v.motivo}; }",
   "  if(false && r && r.contexto){ const v = revalidaContexto(r.contexto); if(!v.ok) return {ok:false, msg: v.msg, motivo: v.motivo}; }", "AUD10E-R14"),
 # ── bloques F (sincronización) ──
 # R21-AUD-12 (marca de fallo): cualquier aplicación (sin ficha de una copia pedida después del fallo) vuelve a soltar la marca
 "M89_sueltaSinFicha": ("  if(!esFicha(ficha) || ficha.gen!==DUENO) return false;\n  const u = refrescaFallo(), es = [];", "  const u = refrescaFallo(), es = [];", "AUD10F-R14",
   [("  if(!es.every(([x, fi])=>cubreFallo(ficha, k, x, fi))) return false;\n", "")]),
 # R21-AUD-13 (orden causal): una copia pedida ANTES del fallo vuelve a soltarlo (solo se quita la verificación de cobertura)
 "M89a_sueltaSinCubrir": ("  if(!es.every(([x, fi])=>cubreFallo(ficha, k, x, fi))) return false;\n", "", "AUD10F-R14"),
 # R21-AUD-14 (cola de borrado): si la intención no se puede guardar, el borrado vuelve a darse por hecho
 "M90_borradoSinIntencion": ("    if(ib && ib.cs.length && !ib.ok){ const r = reponeBorrado(clave, ib.cs);", "    if(false){ const r = reponeBorrado(clave, ib.cs);", "AUD10F-R14"),
 # R21-AUD-15 (causa): «hoy» del diario vuelve a quedar fijo en el primer día que se leyó (FECHA como memoria)
 "M91_fechaCongelada": ("  get(){ return FECHA_ELEGIDA==null ? hoyISO() : FECHA_ELEGIDA; },", "  get(){ return FECHA_ELEGIDA==null ? (FECHA_ELEGIDA = hoyISO()) : FECHA_ELEGIDA; },", "AUD10G-R14"),
 # R21-AUD-15 (memoria de compra): la clave de la compra estimada vuelve a no tener el día civil
 "M91a_compraSinDia": ("  const clave = JSON.stringify([hoyISO(), lunesISO(FECHA), S.plan,", "  const clave = JSON.stringify([lunesISO(FECHA), S.plan,", "AUD10G-R14"),
 # R21-AUD-16 (medianoche): la ventana abierta antes de medianoche vuelve a guardar con el día anterior sin preguntar
 "M92_sinPreguntaMedianoche": ("const v = vencioHoyModal(); if(!v) return;", "const v = null; if(!v) return;", "AUD10G-R14"),
 # ── mutantes históricos cuyo texto ya no existe (el código de la marca de fallo se reescribió en R21-AUD-12/13): la MISMA idea
 #    sobre el código nuevo, corrida contra el grupo HISTÓRICO que los detectaba (ver CAMBIOS_PRUEBAS_HISTORICAS.md) ──
 # M11 (auditoría 6, «fallo pisado»): al marcar un fallo, lo guardado por otra pestaña se pisa con lo de esta (se pierde una marca)
 "M11v2_falloPisado": ("  const u = leeFalloUnidad(), g = conMemoria(Object.assign({}, u.secs), k);", "  const u = leeFalloUnidad(), g = conMemoria({}, k);", "AUD6F-R14"),
 # M27 (auditoría 7, «confirmación antigua»): una copia pedida ANTES de ver el fallo vuelve a soltarlo
 "M27v2_confirmacionAntigua": ("function cubreFallo(f, k, x, firma){ const vis = VISTO_FALLO[firma]; if(vis==null || !(f.seq > vis)) return false;",
   "function cubreFallo(f, k, x, firma){ const vis = VISTO_FALLO[firma]; if(false) return false;", "AUD7FG-R19"),
 # ── PUERTOS de mutantes históricos cuyo texto cambió EN ESTA RONDA (misma idea sobre el código nuevo, mismo grupo histórico) ──
 # auditoría 6 · M07: el exceso consumido deja de restarse de los usos anotados (se recorre una lista vacía)
 "M07v2_sinRestarExceso": ("  const quita = (ids, g) => { for(let i = us.length - 1; i >= 0 && g > 1e-9; i--){", "  const quita = (ids, g) => { for(let i = -1; i >= 0 && g > 1e-9; i--){", "AUD6D-R14"),
 # auditoría 6 · M08: lo cocinado para OTRA receta vuelve a cubrir la comida del plan
 "M08v2_creditoOtraReceta": ("const usoCubre = (u, d) => !!(u && d && u.rec && d.rec && u.rec===d.rec && u.rv && d.rv && u.rv===d.rv && u.sv && d.sv && u.sv===d.sv);",
   "const usoCubre = (u, d) => true;", "AUD6D-R14"),
 # auditoría 6 · M10: el perfil protegido vuelve a revisarse solo por calorías (sin la proteína)
 "M10v2_protegidoSoloKcal": ('  if(seg) cobertura = y3(nc.flatMap((c,d)=>[contraRef(c, nb[d], "k", TOL_COB.kcal), contraRef(c, nb[d], "p", TOL_COB.prot)]));',
   '  if(seg) cobertura = y3(nc.flatMap((c,d)=>[contraRef(c, nb[d], "k", TOL_COB.kcal)]));', "AUD6E-R14"),
 # auditoría 7 · M24: la variedad publicada deja de compararse con la revisada
 "M24v2_variedadIgnorada": ('  if((!soloComposicion || txtCampo(a.variedad)) && !contieneTxt([a.nombre, a.nombreOriginal, a.marca, a.variedad].map(canonComp).join(" "), canonComp(pub.variedad))) d.push("variedad");',
   "", "AUD7BC-R19"),
 # auditoría 9 · M31: toda palabra de una lista de ingredientes vuelve a darse por conocida
 "M31v2_palabraDesconocidaConocida": ("const palabraIngConocida = w => { if(CODIGO_E.test(w)) return codigoConocido(w); if(!w ||", "const palabraIngConocida = w => { if(CODIGO_E.test(w)) return codigoConocido(w); if(true || !w ||", "AUD9A-R20"),
 # auditoría 9 · M38: un fresco con código de fábrica o tabla de etiqueta vuelve a pasar como fresco
 "M38v2_frescoIgnoraEnvase": ("  if((txtCampo(x.ean).trim() && !codigoDeTienda(x.ean)) || (Array.isArray(x.et) && x.et.length)) return false;", "", "AUD9A-R20"),
 # auditoría 9 · M44: los gramos en disputa de un lote vuelven a ser 0
 "M44v2_sinDisputa": ("function disputaLoteG(x){ return disputasLote(x).filter(d=>d.abierta).reduce((a, d)=>a + d.g, 0); }", "function disputaLoteG(x){ return 0; }", "AUD9B-R20"),
 # auditoría 9 · M46: cualquier uso anotado vuelve a contar como la comida completa
 "M46v2_unaCoccionCompleta": ("    const as = Object.keys(pide); m[k] = as.length ? R6D(Math.min(...as.map(a=>n(q.g[a]) / pide[a]))) : 0; });", "    m[k] = Infinity; });", "AUD9B-R20"),
 # auditoría 9 · M49: la receta con un ingrediente sin precio vuelve a tener costo completo
 "M49v2_recetaSinIncompleto": ('          costoIncompleto: sinPrecio.length > 0 || sinCantidad.length > 0 || faltan.includes("ingrediente eliminado"),', "          costoIncompleto: false,", "AUD9B-R20"),
 # auditoría 9 · M56: la misma semana vuelve a dar cobertura (en vez de «sin comparación»)
 "M56v2_mismoDaCobertura": ("  const coberturaTitular = mismo ? null : cobertura;", "  const coberturaTitular = cobertura;", "AUD9C-R20",
   [("  cobertura = mismo ? null : y3([coberturaTitular].concat(protM.length ? [cobInt] : []));", "  cobertura = y3([coberturaTitular].concat(protM.length ? [cobInt] : []));")]),
 # auditoría 9 · M57: los integrantes protegidos dejan de revisarse
 "M57v2_sinIntegrantesProtegidos": ("  cobertura = mismo ? null : y3([coberturaTitular].concat(protM.length ? [cobInt] : []));", "  cobertura = mismo ? null : y3([coberturaTitular]);", "AUD9C-R20"),
 # auditoría 9 · M64: el momento en que esta pestaña vio el fallo vuelve a ser «0» (cualquier copia lo suelta)
 "M64v2_momentoCero": ("  act.forEach(f=>{ if(VISTO_FALLO[f]==null) VISTO_FALLO[f] = fichaSeq(); })", "  act.forEach(f=>{ if(VISTO_FALLO[f]==null) VISTO_FALLO[f] = 0; })", "AUD9D-R20"),
 # auditoría 9 · M66: la intención de borrado deja de anotarse
 "M66v2_intencionNoSeAnota": ("  if(!SOLO_LECTURA){ const ib = anotaIntencionBorrado(clave);", "  if(!SOLO_LECTURA){ const ib = null;", "AUD9D-R20"),
 # auditoría 9 · M70: Explorar vuelve a mirar solo las restricciones del titular (sin el hogar)
 "M70v2_explorarSoloTitular": ('pr.equipos, hog,\n    typeof restriccionesHogar==="function" ? restriccionesHogar() : null])', "pr.equipos, null, null])", "AUD9E-R20"),
 # auditoría 9 · M74: el «hoy» del diario deja de alinearse al volver a la app
 "M74v2_diarioSinAlinearFecha": ("function alineaFechaHoy(){ HOY_DEL_DIARIO = hoyISO(); }", "function alineaFechaHoy(){ }", "AUD9E-R20"),
 # ── R21-AUD-18 (dependencias de Explorar) ──
 # la firma de seguridad deja de incluir el vocabulario (los nombres de tus alimentos y recetas)
 "M94_firmaSinVocabulario": ('+ "\\u0003" + voc);', ');', "AUD10I-R14"),
 # la memoria de cada parte deja de vaciarse cuando cambia su firma (resultado viejo después de un cambio relevante)
 "M94a_memoriaNoSeInvalida": ("const memExp = (parte, k, id, f) => { if(EXP_MEM_K[parte]!==k){ EXP_MEM[parte].clear(); EXP_MEM_K[parte] = k; }",
   "const memExp = (parte, k, id, f) => { if(!EXP_MEM_K[parte]){ EXP_MEM_K[parte] = k; }", "AUD10I-R14"),
 # la firma de seguridad deja de incluir la cuenta (defensa adicional: con restricciones iguales el resultado es el mismo)
 "M94b_firmaSinCuenta": ("const seg = hashExp(JSON.stringify([due, SW_ESTADO", 'const seg = hashExp(JSON.stringify(["", SW_ESTADO', "AUD10I-R14"),
 # ── R21-NEW-05 (memorias de lectura de textos, para recuperar el rendimiento en frío) ──
 # la lectura de los pasos se recuerda solo por el nombre de la receta (editar los pasos no cambia el veredicto)
 "M95_pasosClaveSinPasos": ('const k = JSON.stringify([pid, rec.nombre || "", rec.pasos]);', 'const k = JSON.stringify([pid, rec.nombre || ""]);', "AUD10I-R14"),
 # «compuesto en la tabla» se recuerda sin el nombre (renombrar «Tomate» a «Salsa de tomate» no cambia nada)
 "M95a_tablaClaveSinNombre": ("const k = JSON.stringify([txtCampo(a.nombre), txtCampo(a.nombreOriginal)", "const k = JSON.stringify([txtCampo(a.nombreOriginal)", "AUD10I-R14"),
 # al cambiar de cuenta, las memorias de textos ya no se vacían
 "M95b_sinVaciarMemorias": ("  vaciaMemoriasTexto();\n", "\n", "AUD10I-R14"),
 # las palabras de la lista de ingredientes se recuerdan con UNA clave para todas las recetas. Grupo: AUD10I-R14 (memorias de
 # textos de R21-NEW-05, pruebas 18m y 18n). En la primera asignación quedó AUD10A-R14 por error, donde no hay ninguna prueba de
 # esa memoria (la corrida de 47 lo dio SOBREVIVE allí; ver resultado_final.txt).
 "M95c_ingWClaveUnica": ('const ingWDe = txt => { const k = String(txt || "");', 'const ingWDe = txt => { const k = "";', "AUD10I-R14"),
 # M94b sobrevive porque vaciaMemoriasTexto (R21-NEW-05) también vacía Explorar al cambiar de cuenta: son dos defensas para lo mismo.
 # Mutante DOBLE (las dos quitadas) para mostrar que la cuenta en la firma no es inútil: sin ninguna de las dos, ¿queda algo de la otra cuenta?
 "M94c_firmaSinCuentaNiVaciado": ("const seg = hashExp(JSON.stringify([due, SW_ESTADO", 'const seg = hashExp(JSON.stringify(["", SW_ESTADO', "AUD10I-R14", [("  vaciaMemoriasTexto();\n", "\n")]),
 # R21-NEW-03 (sinónimos): una restricción vuelve a alcanzar solo su propio nombre («maíz» no alcanza «choclo»)
 "M93_sinMismoAlimento": ("const mismoAlimento = v => MISMO_IDX[v] || [];", "const mismoAlimento = v => [];", "AUD10H-R14"),
 # R21-NEW-06 (cierre): la negación vuelve a valer para TODO el segmento («Cocina sin tapa y agrega leche» → compatible)
 "M96_negacionTodoElSegmento": ("const tramo = antes.slice(c); let fin = -1;", "const tramo = antes; let fin = -1;", "AUD10A-R14"),
 # R21-NEW-06: la negación alcanza a cualquier distancia dentro de su frase («Saca la olla del fuego agregando la leche» → compatible)
 "M96c_negacionSinDistancia": ("  return ws.length <= 3; };", "  return true; };", "AUD10A-R14"),
 # R21-NEW-06: el gerundio ya no abre otra acción («Revuelve sin parar agregando la leche» → compatible)
 # R21-NEW-06: solo la PRIMERA vez que aparece la palabra («No uses leche entera, usa leche descremada» → compatible)
 "M96e_soloPrimeraVez": ("r.push({i: off + m.i, len: m.len}); off += m.i + m.len; } return r; };", "r.push({i: off + m.i, len: m.len}); break; } return r; };", "AUD10A-R14"),
 "M96d_sinGerundio": ("  if(ws.slice(1).some(w=>/(?:ando|iendo|yendo)$/.test(w))) return false;", "", "AUD10A-R14"),
 # R21-NEW-06: la «forma» vuelve a valer para todo lo que sigue («Forma 12 galletas y agrega queso» → compatible)
 "M96a_formaTodoElSegmento": ('if(FORMA_PASO.test(seg0.trim() + " ") && FORMA_OBJETO.test(antes)) continue;', 'if(FORMA_PASO.test(seg0.trim() + " ") && !/\\s(?:con|de)\\s+(?:(?:la|el|los|las|un|una)\\s+)?$/.test(antes)) continue;', "AUD10A-R14"),
 # R21-NEW-06: la forma sin su lista entre paréntesis («Forma 6 unidades (bolitas, galletas o muffins)» → «agrega trigo», sobre-bloqueo)
 "M96b_formaSinLista": ("(?:\\S+\\s+\\(\\s+(?:[a-zñ]+\\s+(?:,|o|u|y|e)\\s+)*)?$/;", "$/;", "AUD10A-R14"),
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
