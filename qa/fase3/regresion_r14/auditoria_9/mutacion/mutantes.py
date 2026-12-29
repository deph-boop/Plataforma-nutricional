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
 "M38_frescoIgnoraEnvase": ("  if((txtCampo(x.ean).trim() && !codigoDeTienda(x.ean)) || (Array.isArray(x.et) && x.et.length) || x.envasado===true) return false;", "", "AUD9A-R20"),
 # R20-AUD-08: la tabla que dice «puede tener aditivos» vuelve a ser simple
 "M39_aditivoIncierto": ('  { const ma = t.match(ADITIVO_INCIERTO); if(ma) return "puede tener aditivos sin nombrarlos: «" + ma[0] + "»"; }', "", "AUD9A-R20"),
 # R20-AUD-09: la carga de la tienda vuelve a perder ingredientes, alérgenos, trazas y variedad
 "M40_cargaPierdeCampos": ('          .forEach(([c, campo])=>{ if(k[c]!=null && f[k[c]]!=null && String(f[k[c]]).trim()!=="") x[campo] = f[k[c]]; });', "          ;", "AUD9A-R20"),
 # R20-AUD-09: un tamaño publicado ilegible vuelve a borrarse (y recupera la revisión antigua)
 "M41_envaseIlegibleBorrado": ('if(x.tam==null){ motivos.push("tamaño"); if(publicado(tam0)) x.envaseInvalido = true; }', 'if(x.tam==null){ motivos.push("tamaño"); }', "AUD9A-R20"),
 # R20-AUD-09: los números del envase vuelven a leerse con parseFloat («500abc» = 500)
 "M42_numeroLaxo": ('const numEstricto = v => typeof v==="number" ? (isFinite(v) ? v : null) : typeof v==="string" && /^\\s*\\d+(?:[.,]\\d+)?\\s*$/.test(v) ? Number(v.trim().replace(",", ".")) : null;',
                    'const numEstricto = v => { const x = parseFloat(String(v).replace(",", ".")); return isFinite(x) ? x : null; };', "AUD9A-R20"),
 # ── bloque B (inventario y finanzas) ──
 # R20-AUD-11 (causa): la unión de un lote con una copia SIN historial vuelve a elegir una de las dos (uneLote0: la copia sin base gana)
 "M43_uneLoteSinBaseApagado": ("  if(g0 && o0 && typeof g0===\"object\" && typeof o0===\"object\" && (!!g0.base)!==(!!o0.base)", "  if(false && g0 && o0 && typeof g0===\"object\" && typeof o0===\"object\" && (!!g0.base)!==(!!o0.base)", "AUD9B-R20"),
 # R20-AUD-10 (causa): lo que dos correcciones divergentes ponen EN DISPUTA vuelve a acreditarse
 "M44_sinDisputa": ("function disputaLoteG(x){ const vs = ((x && x.versionesCantidad) || []).filter(v=>v && v.ep); if(vs.length < 2) return 0;", "function disputaLoteG(x){ return 0; const vs = [];", "AUD9B-R20"),
 # AUD9-N2: la confirmación de la persona («queda lo que anoté») vuelve a no resolver la disputa
 "M45_sinConfirmarCantidad": ('    const confirma = !!($("#de-confirma-cant") && $("#de-confirma-cant").checked) && d.cantidad!=null;', "    const confirma = false;", "AUD9B-R20"),
 # R20-AUD-12 (causa): UNA cocción vuelve a completar la comida del plan aunque falten porciones
 "M46_unaCoccionCompleta": ("    if(u.por==null || !u.coc){ m[k] = Infinity; return; }", "    { m[k] = Infinity; return; }", "AUD9B-R20"),
 # AUD9-N3: el lote vuelve a combinarse sin la base común (una edición descriptiva concurrente se pierde)
 "M47_despensaSinTresVias": ('k==="despensa" ? uneRegistro(k, c, (SYNC.baseV && SYNC.baseV[k] || {})[c], g.v, o.v) : uneVersiones(k, c, g.v, o.v);', "uneVersiones(k, c, g.v, o.v);", "AUD9B-R20"),
 # AUD9-N3 (capa): la unión a tres vías vuelve a copiar también los campos de inventario (cantidad, eventos) del lado que cambió
 "M47a_tresViasCopiaInventario": ('        if(k==="despensa" && LOTE_INV.includes(f)) return;', "", "AUD9B-R20"),
 # AUD9-N3 (segunda causa): pasar de un campo AUSENTE a null vuelve a contar como cambio (el vencimiento de otro equipo se pierde)
 "M47b_nuloEsCambio": (" && !(x[f]==null && base[f]==null))), cM = cambia(m), cO = cambia(o);", ")), cM = cambia(m), cO = cambia(o);", "AUD9B-R20"),
 # R20-AUD-13 (causa): lo que se anota sin precio vuelve a valer $0 exacto
 "M48_sinPrecioEsCero": ("return c!=null ? {costo: c*gramosItem(x), incompleto: false} : {costo: null, incompleto: true}; }", "return c!=null ? {costo: c*gramosItem(x), incompleto: false} : {costo: 0, incompleto: false}; }", "AUD9B-R20"),
 # R20-AUD-13 (causa): una receta con un ingrediente sin precio vuelve a dar un subtotal «exacto»
 "M49_recetaSinIncompleto": ('          costoIncompleto: sinPrecio.length > 0 || faltan.includes("ingrediente eliminado"),', "          costoIncompleto: false,", "AUD9B-R20"),
 # R20-AUD-13 (formato): el formato único vuelve a ignorar la incertidumbre
 "M50_formatoIgnoraIncompleto": ('const clpAl = (v, incompleto) => incompleto ? (Number(v) > 0 ? "≥ " + clp(v) : "precio desconocido") : clp(v);', "const clpAl = (v, incompleto) => clp(v || 0);", "AUD9B-R20"),
 # R20-AUD-14 (causa): el tope diario vuelve a salir del monto guardado (S.prefs.presupuesto / 7), no del motor
 "M51_topeDiarioCrudo": ("tope = opS!=null && opS>0 ? opS/7 : 0;", "tope = n(S.prefs.presupuesto)>0 ? n(S.prefs.presupuesto)/7 : 0;", "AUD9B-R20"),
 # R20-AUD-14 (causa): el diario vuelve a decir «te quedan» aunque la semana ya supere el máximo
 "M52_diarioIgnoraSemana": ('  const estado = fS.estado==="excede" ? `', '  const estado = false ? `', "AUD9B-R20"),
 # R20-AUD-14 (causa): Inicio vuelve a comparar solo lo que falta comprar con el máximo
 "M53_inicioSoloPendiente": ("(yaH > 0 && usoH!=null ? `con lo ya pagado y comprometido:", "(false ? `con lo ya pagado y comprometido:", "AUD9B-R20",
   [('${fH.estado==="excede" ? ` · supera en ${fH.exacto ? "" : "al menos "}${clp(fH.excesoMin)}` : !cmpH', '${false ? `` : !cmpH')]),
 # R20-AUD-14 (causa): el resumen revalidado vuelve a perder cuántos ingredientes no tienen precio («Esta semana: $0»)
 "M54_revalidaPierdeSinPrecio": ("...(sp0 => ({nSinPrecio: sp0.length, sinPrecio: sp0.slice(0, 8)}))(sinPrecioPlan()),", "", "AUD9B-R20"),
 # R20-AUD-14: el subtítulo de Mi semana vuelve a mostrar el monto guardado aunque se eligiera «sin límite»
 "M55_subtituloCrudo": ('return mu.estado==="sin_limite" ? "Sin límite de presupuesto" : mu.estado==="sin_dato" ? "Presupuesto sin configurar" : `Presupuesto ${mu.texto} a la semana`; })() : "";', 'return `Presupuesto ${clp(S.prefs.presupuesto)} a la semana`; })() : "";', "AUD9B-R20"),
 # ── bloque C (nutrición y hogares mixtos) ──
 # R20-AUD-17 (causa): una semana comparada consigo misma vuelve a tener «cobertura mantenida» (sí)
 "M56_mismoDaCobertura": ("  const coberturaTitular = mismo ? null : cobertura;", "  const coberturaTitular = cobertura;", "AUD9C-R20",
   [("  cobertura = mismo ? null : coberturaTitular!==false && coberturaIntegrantes!==false;", "  cobertura = coberturaTitular!==false && coberturaIntegrantes!==false;")]),
 # R20-AUD-15 (causa): la comparación vuelve a mirar solo al titular (los integrantes protegidos no se comparan)
 "M57_sinIntegrantesProtegidos": ("  const coberturaIntegrantes = mismo || !protM.length ? null :", "  const coberturaIntegrantes = true ? null :", "AUD9C-R20"),
 # R20-AUD-17 (cifras): el resumen vuelve a mostrar las cifras guardadas al armar (no las de ahora)
 "M58_resumenConCifrasGuardadas": ("  try{ const c = compraEstimadaSemana(), sp = sinPrecioPlan();", "  try{ if(true) throw 0; const c = compraEstimadaSemana(), sp = sinPrecioPlan();", "AUD9C-R20"),
 # R20-AUD-17 (cifras nutricionales): la estimación por día vuelve a ser la del momento de armar
 "M59_estimacionGuardada": ("const mV = metas(), kV = ef.vivo && ef.vivo.kcalDia!=null ? ef.vivo.kcalDia : u.kcalDia, pV = ef.vivo && ef.vivo.protDia!=null ? ef.vivo.protDia : u.protDia;",
   "const mV = metas(), kV = u.kcalDia, pV = u.protDia;", "AUD9C-R20"),
 # R20-AUD-17 (vigencia): la referencia vuelve a usarse aunque cambiaron el perfil o las recetas y nutrientes
 "M60_referenciaSiempreVigente": ('    if(!(ref.huella ? ref.huella===hu : vig) || versionPlan(ref.plan)!==ref.version) coberturaRef = "referencia_no_vigente";', '    if(false) coberturaRef = "referencia_no_vigente";', "AUD9C-R20"),
 # R20-AUD-17 (costo): la comparación de costo vuelve a presentarse aunque cambiaron los precios
 "M61_costosSiempreVigentes": ("  e.costosVigentes = !!(ref && ref.costos && !planCambiado && huellaCostos(ref.plan, S.plan)===ref.costos);", "  e.costosVigentes = !!ref;", "AUD9C-R20"),
 # R20-AUD-17 (exceso): la huella de costos vuelve a depender de CUALQUIER guardado (VER_DATOS): la comparación desaparece sola
 "M62_costosConVerDatos": ("S.prefs.superTiendas||[], S.prefs.traslado||null]));", "S.prefs.superTiendas||[], S.prefs.traslado||null, VER_DATOS]));", "AUD9C-R20"),
 # R20-AUD-16 (causa): el menú simple vuelve a estimar a los protegidos con las porciones de todo el hogar
 "M63_menuConProtegidos": ("  const nProt = typeof protegidosHogar===\"function\" ? protegidosHogar().length : 0, ph = nProt ? Math.max(0, Math.round((porcionesHogar() - porcionesProtegidas())*100)/100) : porcionesHogar();",
   "  const nProt = 0, ph = porcionesHogar();", "AUD9C-R20"),
 # ── bloque D (sincronización, persistencia y privacidad) ──
 # R20-AUD-20 (causa): una sección de la lista de fallos sin momento vuelve a valer momento 0
 "M64_momentoCero": (": vis(k)])); }catch(e){ return {}; } }", ": 0])); }catch(e){ return {}; } }", "AUD9D-R20"),
 # R20-AUD-18 (causa): la intención de borrado guardada deja de usarse al sellar (solo la memoria de la pestaña)
 "M65_intencionIgnorada": ("  Object.keys(est).forEach(c=>{ if(!(c in recs) && (vistos.has(c) || intB[c]!=null)){", "  Object.keys(est).forEach(c=>{ if(!(c in recs) && (vistos.has(c))){", "AUD9D-R20"),
 # R20-AUD-18 (capa): la intención de borrado deja de anotarse al guardar
 "M66_intencionNoSeAnota": ("  if(ok) anotaIntencionBorrado(clave);", "  if(false) anotaIntencionBorrado(clave);", "AUD9D-R20"),
 # R20-AUD-18 (ausencia temporal): un registro sellado que falta aquí deja de volver a bajarse con la misma revisión
 "M67_faltanteNoVuelve": ("        const faltaLocal = revR && revR===revL &&", "        const faltaLocal = false &&", "AUD9D-R20",
   [(" && !faltanSellados(k)) break;", ") break;")]),
 # R20-AUD-18 (una capa): solo se quita la revisión «falta algo sellado» del atajo «nada cambió»
 "M67a_atajoSinFaltantes": (" && !faltanSellados(k)) break;", ") break;", "AUD9D-R20"),
 # R20-AUD-19 (causa): la versión de partida deja de viajar con la revisión entre pestañas
 "M68_baseNoViaja": ("  Object.entries(src.rev||{}).forEach(([k,v])=>{ if(n(v) > n((dest.rev||{})[k])){", "  Object.entries({}).forEach(([k,v])=>{ if(n(v) > n((dest.rev||{})[k])){", "AUD9D-R20"),
 # R20-AUD-20 (privacidad): el diario compartido vuelve a decir que en el hogar hay menores o embarazo
 "M69_textoRevelaProtegidos": ('    L.push("Las porciones son las del plan del hogar; no son recomendaciones individuales.");',
   '    if(porcionesProtegidas() > 0) L.push("Las porciones de los integrantes protegidos (menores, embarazo, lactancia) son las generales: no se ajustan a tus metas.");', "AUD9D-R20"),
 # ── bloque E (memorias) ──
 # AUD9-N4 (causa): la memoria de «Explorar» vuelve a indexarse solo con las preferencias del titular
 "M70_explorarSoloTitular": ('  const clave = SW_ESTADO + "|" + PA_ESTADO + "|" + CAT_ESTADO + "|" + ver + "|" + id(S.prefs) + "|" + id(S.alimentos) + "|" + id(S.recetas) + "|" + id(RECETARIO)\n    + "|" + JSON.stringify([S.prefs.alergias, S.prefs.estilo, S.prefs.disgustos, S.prefs.equipos]);',
   '  const clave = SW_ESTADO + "|" + PA_ESTADO + "|" + CAT_ESTADO + "|" + JSON.stringify([S.prefs.alergias, S.prefs.estilo, S.prefs.disgustos, S.prefs.equipos]);', "AUD9E-R20"),
 # AUD9-N4 (capa): el filtro «Compatibles» vuelve a encenderse solo con las restricciones del titular
 "M71_filtroSoloTitular": ('  const conPrefs = typeof hayRestricciones==="function" ? hayRestricciones()', "  const conPrefs = false ? 0", "AUD9E-R20"),
 # R20-AUD-21 (causa): el envase más barato vuelve a indexarse por cuántos precios hay y el id del último
 "M72_envasePorCantidad": ('  const k = (TIENDA_SOLO||"") + "|" + VER_DATOS + "|" + idObj(S.precios) + "|" + idObj(S.tiendas) + "|" + idObj(S.prefs)\n    + "|" + S.precios.length + "|" + (S.precios[S.precios.length-1]||{}).id;',
   '  const k = (TIENDA_SOLO||"")+"|"+S.precios.length+"|"+(S.precios[S.precios.length-1]||{}).id;', "AUD9E-R20"),
 # R20-AUD-21 (causa): la seguridad de un producto vuelve a recordarse aunque cambie el vocabulario
 "M73_seguridadSinVocabulario": ("  try{ vocabularioR(); if(SEG_VOCAB!==VOCAB_K){ SEG_MEMO.clear(); SEG_VOCAB = VOCAB_K; } }catch(e){ SEG_MEMO.clear(); }", "", "AUD9E-R20"),
 # AUD9-N5 (causa): el día del diario vuelve a quedar fijo en el día en que se abrió la pestaña
 "M74_diarioSinAlinearFecha": ("function alineaFechaHoy(){ const h = hoyISO();", "function alineaFechaHoy(){ return; const h = hoyISO();", "AUD9E-R20"),
 # ── correcciones de las regresiones del bloque A encontradas en la regresión completa ──
 # el código que la tienda asigna a lo fresco suelto (balanza, PLU) vuelve a contarse como envase de fábrica
 "M75_codigoTiendaEsEnvase": ("  if((txtCampo(x.ean).trim() && !codigoDeTienda(x.ean)) ||", "  if((txtCampo(x.ean).trim()) ||", "AUD9A-R20"),
 # un código de fábrica vuelve a no contar como envase (la corrección R20-AUD-07 apagada por el otro lado)
 "M76_codigoFabricaNoEsEnvase": ("  if((txtCampo(x.ean).trim() && !codigoDeTienda(x.ean)) ||", "  if((false) ||", "AUD9A-R20"),
 # una revisión de 500 g vuelve a anularse con CUALQUIER otra presentación publicada con el mismo código (sobre-bloqueo)
 "M77_otraPresentacionAnula": ("    if(fichasHoy.some(f=>f.envaseInvalido) || (legibles.length && !legibles.some(f=>mismaPresentacion(pr, {cant: f.envase, u: f.envaseU}))))",
   "    if(fichasHoy.some(f=>f.envaseInvalido || (f.envase > 0 && !mismaPresentacion(pr, {cant: f.envase, u: f.envaseU}))))", "AUD9A-R20"),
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
