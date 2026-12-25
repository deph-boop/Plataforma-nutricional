# QA fase 2 — Hallazgos

Rama `qa/auditoria-consumidor-fase-2`. Perfiles 100 % sintéticos (docs/QA_PERFILES.md). Evidencia reproducible:
`node qa/fase2/perfiles_fase2.mjs --capturas` → `qa/fase2/resultados_perfiles.json` y `qa/fase2/capturas/`.
«Antes» = `main` en producción (commit 70afa00), medido con la misma herramienta (`qa/fase2/base_main_*.json`).
Gravedad: P0 seguridad/salud o restricción obligatoria rota · P1 función principal rota o cifra engañosa ·
P2 molestia o dato incompleto · P3 mejora menor. Commit: el de QA fase 2 en esta rama (ver `git log`).

## Resumen por gravedad

| Gravedad | Encontrados | Corregidos | Mitigados | Pendientes |
|---|---|---|---|---|
| P0 | 4 | 3 | 1 | 0 |
| P1 | 7 | 4 | 1 | 2 |
| P2 | 7 | 3 | 0 | 4 |
| P3 | 2 | 0 | 0 | 2 |
| **Total** | **20** | **10** | **2** | **8** |

«Mitigado» = mejorado y avisado al usuario, pero no resuelto del todo; necesita una decisión del propietario.

---

### QA2-01 · P0 · Metas · Corregido (falta autorizar la publicación)
- **Perfil:** O (16 años, pide «bajar»). **Pasos:** Mi perfil → edad 16 → objetivo bajar → Armar mi semana.
- **Esperado:** sin déficit ni metas de peso para menores. **Observado (main):** meta 2.009 kcal = gasto 2.511 − 20 %.
- **Evidencia:** `base_main_perfiles.json` (O: `seguro=false`, kcal 2.009). **Causa:** `main` no tiene el modo seguro
  del piloto (PR #2 nunca se fusionó). **Solución:** se integró el piloto (`metas().seguro`).
- **Validación:** O → `seguro=true`, sin metas; tests/test_qa_perfiles.py (8 pruebas) pasan.

### QA2-02 · P0 · Planificador (menores) · Mitigado — decisión del propietario
- **Perfil:** O ($20.000). **Esperado:** sin restricción encubierta. **Observado:** en modo seguro la semana daba
  957 kcal/día (porciones «generales» que el presupuesto achicaba). **Causa:** en modo seguro no había ningún piso de
  calorías. **Solución:** piso con la referencia GENERAL de 2.000 kcal de las etiquetas (no usa edad ni peso); las
  porciones solo se agrandan (hasta 1,5), nunca se achican; aviso «las porciones quedan chicas para alguien en
  crecimiento… consulta a un profesional». **Validación:** O sube a 1.376 kcal/día con el mismo gasto ($17.972);
  test_modo_seguro_no_deja_dias_muy_chicos… **Pendiente:** con $20.000 sigue bajo; ¿se acepta este piso general?

### QA2-03 · P0 · Alergias · Corregido
- **Perfil:** M (maní). **Pasos:** fijar (📌) una comida con huevo → anotar alergia al huevo → Armar mi semana.
- **Esperado:** la comida sale del plan. **Observado:** las fijadas se respetaban sin revisar alergias.
- **Causa:** `planificaSemana` copiaba los fijos sin `compatibilidad`. **Solución:** `compatibilidad()` informa
  `alergia`; una fijada (o sobra) que choca no se respeta y el resumen avisa «Cambié N comidas fijadas…». En Mi
  semana, una receta que choca muestra «⚠️ choca con tus alergias: cámbiala».
- **Validación:** jornada día 6: `sigueEnPlan=false`, aviso presente; test_fijada_que_choca_con_alergia….

### QA2-04 · P0 · Alergias (catálogo) · Corregido
- **Observado (main):** 1.452 alimentos del catálogo con un alérgeno no detectado según una lista de control
  independiente (leche 337, huevo 192, trigo 748, frutos secos 117, moluscos 17, soya 16, pescado 11, sésamo 8,
  crustáceos 6). **Solución:** más palabras (lactosa, caseína, ghee, surimi, hummus, seitán, especies de pescado…),
  platos compuestos buscados en los ingredientes (helado, flan, lasaña, pesto…), «puede contener» para pastelería,
  chocolates, galletas, caldos, y productos envasados no se dan por seguros hasta revisar el envase (botón «Revisé el
  envase…» en el alimento). Palabras con «=» son exactas («tamari» no calza con «tamarindo»).
- **Validación:** quedan 11 (ruido de la lista de control: «rice cakes», tamarindo); `alergenos_auditoria.json`;
  test_alergias_sin_falsos_negativos_conocidos y test_alergias_trigo_oculto_y_puede_contener.

### QA2-05 · P1 · Planificador · Corregido
- **Pasos:** Despensa → «♻ Me sobró» → Armar mi semana. **Esperado:** la semana usa la sobra.
- **Observado (main):** error «Invalid time value»; la semana no se arma mientras haya una sobra (días 6 y 7 de la
  jornada fallan en main). **Causa:** hay dos `lunesDe`; la segunda devuelve un `Date` y `colocaSobras` espera texto.
- **Solución:** `conSobras` usa `lunesISO(FECHA)`. **Validación:** jornada día 6 `sobraUsada=2`;
  test_sobras_en_casa_no_rompen_armar_semana.

### QA2-06 · P1 · Despensa · Corregido
- **Observado (main):** lo vencido contaba como disponible: no se compraba, se descontaba al cocinar (primero lo
  vencido) y aparecía como «por vencer». **Solución:** `despensaUtil()`; lo vencido se sigue viendo («N vencidos: no se
  cuentan como disponibles») pero no cuenta. **Validación:** economía: `vencido.hay=false`, lista $1.800,
  `vencidoTrasCocinar=1000`; test_vencido_no_cuenta_como_disponible.

### QA2-07 · P1 · Compras · Corregido
- **Pasos:** marcar todo «Comprado» → re-armar la semana. **Observado:** «Pagas hoy» $82.285 y «sobre el máximo»
  justo después de comprar (lo marcado se contaba otra vez entero). **Solución:** `anotaCaja` calcula lo que falta con
  lo marcado ya en la despensa: «Te falta comprar (ya marcaste N productos…)». **Validación:** día 4: $27.844, «dentro».

### QA2-08 · P1 · Costos · Corregido
- **Observado:** con un precio faltante, Mi semana y la ficha mostraban «$0» o un costo como si fuera exacto.
  **Solución:** `clpMin`: «≥ $X» o «sin precio», y «falta el precio de…». **Validación:** test_precio_desconocido….

### QA2-09 · P1 · Presupuesto (primera compra) · Pendiente — decisión del propietario
- **Observado:** en los 17 perfiles lo que se paga hoy con envases completos supera el máximo (A: $55.671 de $40.000;
  K: $34.462 de $15.000), aunque lo que se come sí cabe (A: $35.966). Main decía «dentro» sin mostrarlo.
- **Causa:** envases mínimos (aceite, especias, arroz 1 kg) que duran varias semanas. **Propuesta:** separar
  «compra de arranque» (dura semanas) de la compra semanal, o priorizar recetas que compartan ingredientes.

### QA2-10 · P1 · Nutrición · Mitigado — decisión del propietario
- **Observado:** el plan cubre poco de las calorías: A 66 %, H 64 %, I 64 %, K 49 %; incluso sin límite de plata A
  llega a 85 %. Frente a main bajó (A 2.213 → 2.008; M 2.329 → 1.829 kcal/día) por la penalización de envases del
  piloto (prueba: sin ese término la rama da lo mismo que main). **Solución aplicada:** el aviso de calorías ofrece el
  «Menú más barato que cumpla mis metas». **Decisión:** ¿mantener la penalización de envases (compra más chica, menos
  calorías) o volver a la de main (más calorías, compra más grande)? Datos en QA_PERFILES.md.

### QA2-11 · P1 · Supermercados · Pendiente
- 8.045 de 41.530 productos (19,4 %) enlazados a un alimento; 91 de 141 ingredientes del recetario tienen producto
  enlazado (69,3 % de los usos). (La cifra «3.239 de 19.296» del pedido corresponde a una versión anterior del archivo.)

### QA2-12 · P2 · Presupuesto (campo) · Corregido
- **Observado (main):** «40.000» se guardaba como $40; «-5000» y 0 personas se aceptaban sin aviso.
- **Solución:** `montoCLP`; negativo y 0 personas no se guardan y avisan; < $1.000 o > $5.000.000 avisan.
- **Validación:** campo: −5000 → no se guarda + aviso; «40.000» → $40.000; test_presupuesto_escrito_a_la_chilena.

### QA2-13 · P2 · Resumen · Corregido
- Presupuesto 0 decía «sobre el máximo · máximo $0». Ahora «sin presupuesto: el plan no se limita por precio».

### QA2-14 · P2 · Alergias · Corregido
- «Hamburguesa de seitán» no se marcaba con trigo (seitán es gluten de trigo). Se agregó «seitan» a trigo.

### QA2-15 · P2 · Recetas · Pendiente (no se hacen cambios masivos sin evidencia)
- 1.494 de 1.560 recetas son propuestas «por revisar»; 71 tienen pasos genéricos de plantilla; 14 pasos nombran un
  ingrediente que no está en la lista; 1 receta bajo 40 kcal (`qa/fase2/recetas_auditoria.json`).

### QA2-16 · P2 · Nutrición · Pendiente
- Sin «Colación» en las comidas, varios perfiles quedan bajo la proteína (K 63 g de 91; B 95 de 120). La app lo avisa.
  Propuesta: sugerir colación cuando la meta supera ~2.800 kcal o falta proteína 3+ días.

### QA2-17 · P2 · Privacidad · Pendiente — requiere autorización
- No hay forma de borrar la cuenta ni los datos sincronizados (ni en la app ni en `worker/index.js`). Implementarlo
  toca la base de datos de producción: necesita autorización.

### QA2-18 · P2 · Compras · Pendiente
- El costo del día en Mi semana (suma de comidas) no marca «≥» cuando falta un precio (las tarjetas sí).

### QA2-19 · P3 · Fotos · Pendiente (propietario)
- 1.022 de 1.560 recetas con foto, 0 rotas; faltan 538 (N° 1020–1549, 1552–1559); 7 smoothie bowls en vaso por
  rehacer. No se generó ni reemplazó ninguna foto.

### QA2-20 · P3 · Rendimiento · Pendiente
- El HTML pesa 1,7 MB (292 KB comprimido; 1,2 MB son datos embebidos). En móvil lento simulado: LCP 1,87 s,
  INP 56 ms, CLS 0,007 (cumple), pero es medición de laboratorio, no de usuarios reales.
