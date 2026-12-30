# Auditoría 10 · cambios en pruebas históricas

Diff exacto: `cambios_pruebas_historicas.diff` (contra 3c5274c). No se quitó ninguna aserción, no se cambió ninguna tolerancia y
ningún caso pasó de «debe fallar» a «puede pasar». Solo se cambiaron **controles positivos**, y solo porque el mandato de la
auditoría 10 define una regla nueva del propietario que hace que la entrada antigua del control ya no sea «segura». Cada caso
negativo sigue igual de estricto. Lo que antes pasaba como control se conserva ahora como prueba explícita del caso nuevo
(AUD10A-R14).

## Contrato que obliga a cambiarlas

1. **R21-AUD-03 (presentación desconocida ≠ presentación revisada).** Una OFERTA que no publica su tamaño no hereda la revisión
   del envase revisado (no se sabe si es el mismo). Antes, un control «sin tamaño» se ofrecía en las 6 rutas.
   La ficha propia del alimento (sin oferta) conserva su presentación: eso NO cambió (la primera versión del arreglo lo rompía;
   se corrigió en el motor, ver §E del registro, R21-NEW-01).
2. **R21-AUD-04 (ingrediente que no dice de qué es).** «aceite» a secas puede ser aceite de maní o de soya. Para una alergia al
   maní o a la soya ya no es una lista completa: queda «sin confirmar» con el motivo ««aceite» no dice de qué es». Para otras
   alergias (trigo, huevo…) no cambia nada.

## Cambios, uno por uno

| Prueba | Antes | Ahora | Por qué sigue probando lo mismo |
|---|---|---|---|
| AUD6C.C1 (12) control «antes del cambio» | oferta sin tamaño | la oferta publica 500 g (el envase revisado) | El negativo «sin tamaño → no se ofrece» y «con 1.000 g → no se ofrece» no cambian; el control sigue probando que antes del cambio se ofrece en las 6 rutas. |
| AUD6C.C1c (12) control «antes» | ficha con oferta sin tamaño | ficha con oferta de 500 g | El «después» (1.000 g, sin revisión, con motivo de presentación) no cambia. |
| AUD6C.C2 (12) control «con avena» | oferta sin tamaño | oferta de 500 g | El negativo «con maní» se bloquea en las 6 rutas igual que antes. |
| AUD6C.C3/C3b (12) ayudante `UNION` | oferta sin tamaño | la oferta publica el envase del registro unido | C3 (A 500 g + B 1.000 g → nada vigente) sigue igual de estricto; C3b (A y B de 500 g) sigue probando que la revisión unida vale. |
| AUD7.A5 (17) | «avena, azúcar, aceite» | «avena, azúcar, aceite de maravilla» | Los 6 negativos siguen exigiendo «desconocido» POR «envasado» (con «aceite» a secas el motivo del aceite tapaba el del envasado); el control casero vuelve a ser una lista completa. |
| AUD9.A1b (21) `mayoL` | «mayonesa (huevo, aceite, limón, sal)» | «… aceite de maravilla …» | El control prueba que un compuesto CON su lista no queda «composición desconocida». |
| AUD9.A6a/A6b (21) | «arroz, aceite, sal» | «arroz, aceite de maravilla, sal» | Los negativos (señal comercial → revisión) no cambian; el control sin señal vuelve a ser una lista completa. |

El caso antiguo («aceite» a secas con maní → ahora desconocido; con trigo → compatible) queda cubierto en AUD10.A4d.

## Decisión del propietario pendiente

Que «aceite» a secas (sin tipo) deje sin confirmar una receta propia para alergias al maní o a la soya es más estricto que antes.
Es lo que pide la regla «composición desconocida ≠ compatible», pero obliga a anotar el tipo de aceite. Queda registrado en §H.

## Bloque B (R21-AUD-06 y 07)

La primera regresión completa del bloque (ronda14 sobre una versión intermedia) dio INV-R14 16/18: fallaron B.11 y B.12.

| Prueba | Antes | Ahora | Por qué |
|---|---|---|---|
| INV-R14 B.11 (03) «cocinado para 1 porción, el plan sube a 3» | faltan 200 g ($1.000) | **sin cambio** | Fallaba porque la versión intermedia tomaba las porciones de la comida como identidad (lo cocinado para 1 no cubría nada → 300 g). Se corrigió el **código**, no la prueba: las porciones son ración (lo cocinado cuenta como 1 de 3). El esperado que yo había escrito en la sonda p07 (N3: 1→2 porciones = $1.000) se revisó a $500 por esta regla; queda anotado en la cabecera de `p07.js` y como decisión del propietario. |
| INV-R14 B.12 (03) «receta modificada después de cocinar (100 g → 150 g)» | faltan 50 g ($500) | faltan 150 g ($1.000) | Regla nueva del mandato (R21-AUD-07): «un consumo histórico conserva su versión… no satisface automáticamente una versión nueva»; el negativo «cambio de cantidad» está en su lista. Es **más estricto** (pide comprar más, nunca menos). Lo cocinado con la versión anterior sigue en la despensa como «cocinado con otra versión». Si el propietario prefiere que cuente en parte, es la decisión D-R21-07 (§H). |
| AUD9B.10c (22) «tras dos correcciones divergentes (100 / 120 g) y dos cocciones de 100 g, la persona confirma que quedan 20 g» | la disputa termina, las dos comidas cubiertas ($0) | el saldo queda confirmado (stock 20 g, la cantidad ya no está por revisar) pero se acreditan solo 80 g (min(100,120) − 20) y 120 g quedan en disputa → $500 | Es exactamente el hallazgo R21-AUD-06: «confirmar el stock de hoy no confirma los consumos anteriores». La regresión completa del Bloque B (r14_C1) lo mostró (27/29). **Más estricto**. La comprobación nueva además exige que la despensa diga «en disputa: 120 g» y no «no se usa como disponible». |
| AUD9B.10f (22) «confirmar con la casilla la cifra que ya muestra» | $0 | $500 (con q = 20: crédito 80 g; con q = 0: crédito 100 g; en los dos casos falta 1 envase) | La misma regla. Sigue detectando el mutante que apaga la casilla (sin la casilla la cantidad sigue «por revisar»). |

Al revisar 10c apareció un defecto propio, **R21-NEW-02**: con la disputa cerrada, la despensa decía «cantidad por revisar; no se usa como
disponible» aunque el saldo (20 g) sí estaba confirmado y sí se usaba. Corregido: ahora dice «por revisar: lo cocinado no cubre todo
el plan (el saldo de hoy sí está confirmado)».

## Bloque E (R21-AUD-12 y 13): confirmaciones de recepción

Regla nueva del mandato: una marca de fallo se suelta solo con una confirmación CAUSAL (la ficha de una copia pedida al servidor
después de que esta pestaña vio ese fallo, de la misma cuenta y de una revisión no anterior), nunca con la hora del teléfono ni sin
datos de origen («si falta metadato, no limpiar por defecto»). Las pruebas antiguas «confirmaban» de dos formas que la regla nueva
prohíbe: aplicando la sección SIN decir de qué copia venía (antes valía «ahora») o pasando un NÚMERO (la hora). Se cambió solo cómo
se entrega la confirmación; lo esperado de cada caso es el mismo.

| Prueba | Antes | Ahora | Garantía anterior → actual |
|---|---|---|---|
| PER-R14 D.19.2 (05) | `aplicaSeccion("prefs", …)` sin datos de origen debía soltar la marca | la misma llamada con la ficha de una copia recibida (`RECIBIDO_EN = fichaRecepcion()`) | «lo recibido y guardado suelta la marca» → igual, ahora con la ficha que entrega la sincronización real. Que aplicar SIN ficha NO suelte es el caso nuevo AUD10F.12c. |
| AUD6F.F1 (14) | `aplicaSeccion("despensa", [])` sin datos de origen | con ficha | igual que D.19.2 |
| AUD6F.F1b (14) | la lista guardada debía ser EXACTAMENTE `["compras","despensa"]` | se comparan las SECCIONES de la lista (sin el último elemento «§{…}», la identidad de los fallos, que las versiones anteriores ignoran) | «lo guardado queda con LAS DOS marcas» → igual. El formato cambió a propósito (R21-AUD-13: lista e identidad en UNA escritura). |
| AUD7FG.F19 (19) | `sueltaFallo("recetas", t)` con números (antes/después del fallo) | `fichaRecepcion()` tomada en el mismo punto del caso (antes del fallo para el negativo, después para el control); sin fichas (versión anterior) usa los números como antes | «una confirmación anterior al fallo no lo suelta; una posterior sí» → igual, con el orden causal en vez de la hora. |
| AUD9D.20a–20e (24) | `__confirma9d(k, R)` con R = hora | `__toma9d()` toma la ficha en el mismo momento en que antes se leía la hora | 20a/20c: copia pedida antes del fallo no suelta → igual. 20b: pedida después suelta → igual. 20d (cambio de hora de Chile): la copia anterior no suelta, la posterior sí → igual. 20e (reloj que retrocede): antes el negativo era «hora atrasada»; ahora es «copia pedida ANTES del fallo» (la hora ya no decide nada); con la hora atrasada y una copia pedida DESPUÉS del fallo, la marca se suelta (es un éxito posterior verdadero: lo prueba AUD10F.12d). |

Primera corrida del grupo nuevo AUD10F en la rama: 13/19. Seis fallas eran de la PRUEBA, no del código, y se corrigieron antes de
la corrida definitiva (19/19):
- 12a, 12b, 13a, 13b: al recargar A2 la app sincroniza sola y, con espacio, baja la sección de nuevo y la guarda: suelta la marca con
  razón (éxito posterior verdadero). Lo que se mira al recargar es lo GUARDADO: la recarga ahora es sin conexión.
- 12e: C, al terminar la primera conexión, pide «recetas» otra vez DESPUÉS de ver el fallo (bajada forzada) y la guarda (r1 y r2):
  suelta con razón. Registro de la sonda: `reproduccion/dbg12e_rama_primera_version.json` (la consulta 9 sale con la marca aún puesta:
  la copia vieja NO la soltó). La prueba ahora corta la conexión de C justo después de recibir la copia vieja y agrega el control
  (con conexión, una sincronización real la suelta y C tiene r1 y r2).
- 14h: `compartirTexto(título, texto)`: la prueba guardaba solo el título.
En la base 3c5274c, con la prueba ya corregida: 7/19 (`reproduccion/resultado_aud10f_base_3c5274c.json`).

## Bloque G (R21-AUD-17 y 18): pytest y mutantes históricos

### pytest (tests/): 5 pruebas que dejaron de correr o de pasar por cambios de ESTA ronda (R21-NEW-04)

La primera corrida de pytest de la ronda (después del bloque F) dio 88 PASS / 5 FAIL / 1 skipped. Ninguna falla era del
comportamiento de la app; eran pruebas que cargan SOLO un bloque del HTML y que esta ronda dejó sin poder correr, o pruebas cuyo
caso de prueba (recetas SIN ingredientes) choca con una regla nueva que el mandato pidió (R21-AUD-05). Tras corregirlas: 93 PASS +
1 skipped (igual que la línea base). Lo esperado de cada caso NO cambió; se cambió cómo se entrega el código o se agregó la regla nueva.

| Prueba | Causa | Cambio | Garantía anterior → actual |
|---|---|---|---|
| test_qa_perfiles.py (4 llamadas a node) | el bloque del motor de restricciones pasó de 124.972 bytes (3c5274c) a 143.111 (2082cfd, bloque A) y 146.214 (final): Linux no acepta más de 131.072 bytes en UN argumento («Argument list too long») | el código se entrega por la entrada estándar (`node -`), igual que test_db.py desde la auditoría 7 | la misma: mismo código, mismas aserciones |
| test_no_me_gusta_pescado_excluye_todas_las_especies | sus recetas no tienen ingredientes a propósito (se prueba el NOMBRE); con R21-AUD-05 una receta sin ingredientes y con restricciones ya no es «compatible» | se compara lo que decía antes `ok` con «no hay ningún motivo salvo el de la receta vacía» y se EXIGE además el motivo de la receta vacía en todas | «qué nombres activan la restricción» → igual (mismas listas esperadas) + regla nueva de R21-AUD-05 |
| test_alergias_trigo_oculto_y_puede_contener | igual que la anterior | igual que la anterior; «puede contener gluten … revisa la etiqueta» y «sin restricciones = todas compatibles» sin cambios | igual + regla nueva |
| test_app_planner_respects_constraints, test_app_planner_almuerzo_con_ensalada_y_reparto, test_colacion_de_proteina_y_costo_en_caja | el bloque del planificador usa `nutDato` (R21-AUD-10), que está definida fuera del bloque: ReferenceError | la prueba agrega la línea `const nutDato = …` tomada del HTML (la de la app, no una copia escrita a mano) | la misma |
| test_app_recetario_vitrina (no fallaba) | la prueba vaciaba la memoria de Explorar a mano (`EXP_CLAVE = ""`), algo que el mandato prohíbe y que ya no hace falta: la variable dejó de existir (R21-AUD-18) | se quitó el vaciado; el cambio de precios (SW→PA) invalida la memoria solo | la misma, ahora sin ayuda de la prueba |

### Mutantes históricos cuyo texto ya no existe

`mutantes.py` de las auditorías 6, 7 y 9 se conserva SIN cambios (es la evidencia de esas rondas). Sobre el HTML final, 23 de sus 82
mutantes ya no encuentran su texto: 7 porque el código cambió en rondas anteriores (ya no aplicaban en 3c5274c: aud6 M11, M12, M16,
M17; aud7 M20, M22, M26) y 16 por cambios de ESTA ronda (aud6 M07, M08, M10; aud7 M24, M27; aud9 M31, M38, M44, M46, M49, M56, M57,
M64, M66, M70, M74). Para no perder la garantía, la MISMA idea se reescribió sobre el código nuevo («puerto», sufijo `v2`) en
`auditoria_10/mutacion/mutantes.py` y se corre contra el MISMO grupo histórico que la detectaba. También se portaron M11 (aud6) y
M27 (aud7), de la marca de fallo reescrita en R21-AUD-12/13. M12, M16, M17, M20, M22 y M26 ya no aplicaban antes de esta ronda: no se
portaron (quedan anotados en «Riesgos» del registro §17).

### Mutantes históricos que sobreviven en su grupo original (sin cambiar sus pruebas)

Ver `mutacion/resultado_historicas.txt` y `mutacion/cruces.txt`. Cada uno se investigó. No se cambió ninguna prueba histórica para
que lo detecte: la cobertura se agregó en los grupos de esta ronda.

| Mutante | Grupo original | Desde cuándo no lo detecta | Garantía anterior | Garantía actual |
|---|---|---|---|---|
| M04 `fichaSinEvidencia` (aud. 6) | AUD6C.C1c | **Esta ronda** (R21-AUD-03, `ef51f86`). La oferta del «después» de C1c no publica su envase, así que la regla nueva de presentación desconocida la rechaza antes que la vigencia de la revisión que M04 quita. La oferta sigue rechazada. Lo que se perdió es la discriminación: C1c ya no distingue si la vigencia funciona. En el bloque A anoté que el «después» de C1c «no cambia»; es más débil de lo que dije: el resultado no cambia, pero ya no mide lo mismo. | C1c detectaba que la ficha se aceptaba sin evidencia vigente | **AUD10A.A1d** lo detecta: con M04, la oferta igual a la revisada se ofrece en 4 rutas aunque la misma identificación tiene otra oferta incompatible. C1c se mantiene sin cambios. |
| M15 `memoSinVocabulario` (aud. 6) | AUD6H.H3 | **Auditoría 7** (R19-AUD-02). Lo esperado de H3 cambió: «lehce» ya protege la leche antes y después de que aparezca el alimento «Lehce QA6H», y la memoria vieja da el mismo veredicto. No se registró entonces. | H3 detectaba que la memoria de seguridad no se invalidaba cuando cambia el vocabulario | **AUD10I.18f**: una palabra nueva del vocabulario hace reconocible una restricción, y Explorar la aplica de inmediato. |
| M54 `revalidaPierdeSinPrecio` (aud. 9) | AUD9B.14d | **Ya sobrevivía en 3c5274c** con las pruebas de entonces: 29/29, `mutacion/salidas/M54_base_AUD9B_pruebas_3c5274c.json`. El control sin mutante también da 29/29. | — | Equivalente en uso normal. `textoResumenPlan` recalcula «sin precio» en vivo desde R20-AUD-17; el dato guardado solo se usa si ese recálculo lanza un error. Con las pruebas finales sobre 3c5274c fallan 10c y 10f, pero también sin el mutante: lo esperado de esos dos casos se hizo más estricto en `82d2602` (R21-AUD-06). |
| M32a, M33a y M47a (aud. 9) | AUD9A y AUD9B | Nunca los detectaron (R21-AUD-17). | — | M32a: AUD10H.17a. M47a: AUD10H.17g y 17h. M33a: equivalente por dominio (`mutacion/LEEME.md`). |

### Pruebas nuevas agregadas en el cierre (no cambian ninguna prueba anterior)

Lo esperado se escribió a mano, antes de ejecutar, desde la regla del propietario. Se agregaron después de que los mutantes
sobrevivieran en la primera corrida. Cada una pasa con el HTML final y falla con su mutante: `mutacion/cruces.txt`.
- **AUD10A.A1g** (M78, R21-AUD-01):
  - la ficha temporal de una oferta que cambió de composición trae la versión publicada y no la antigua;
  - no es compatible y el motivo nombra el alérgeno: leche, sin aceptar «leche de coco»; o sésamo en las trazas;
  - control: la oferta igual a la revisada sigue compatible.
- **AUD10H.17g-AB, 17g-BA y 17h** (M47a, R21-AUD-17):
  - el lote ya tiene un consumo sincronizado (100 → 80);
  - sin conexión, A corrige a 60 y B consume 20;
  - en los dos órdenes de llegada y tras recargar: 40 g guardados, almacenados y disponibles;
  - 17h es la unión directa de tres vías, en los dos órdenes;
  - la entrada original del auditor (17e/17f, 60/60) sigue sin cambios.
- **AUD10I.18n-AB y 18n-BA** (M95c, R21-NEW-05):
  - «Agregar la leche de espelta» con la bebida de espelta entre los ingredientes es compatible;
  - sin ella, dice «los pasos agregan leche»;
  - en los dos órdenes de evaluación y en una página nueva.

## Regresión final (primera pasada, 2026-12-30 02:12–02:41 UTC): 8 FAIL en ronda6, 7, 8, 9 y 12, y por qué se cambiaron esas pruebas

La regresión completa sobre el HTML final (840442c9…) dio 8 FAIL fuera de la matriz, en suites que en la auditoría 9 pasaban enteras
(`regresion_final/conteos_primera_pasada.txt`). Las ocho se reprodujeron una por una en la base 3c5274c y en la final con sondas propias
(esperado escrito antes de correr), y las ocho son **controles positivos cuyo dato de prueba era justo el caso que el auditor marcó como
defecto**: no son regresiones de la app.

| Suite · caso | Dato de prueba antiguo | Base 3c5274c | Final | Hallazgo que lo cambia |
|---|---|---|---|---|
| ronda9 ETQ-R9 «control» y «caso 10b» | oferta de tienda `__x9` SIN tamaño; revisión de 200 g | compatible (hereda los 200 g) | desconocida | R21-AUD-03: «B conserva presentación desconocida y no puede presentarse como la oferta revisada» |
| ronda6 ALE-R6 «R5-05 (control, sin sobre-bloqueo)» | oferta «Galletas QA de avena 300 g» SIN tamaño; revisión de 300 g | vale | «puede contener maní…» | R21-AUD-03 |
| ronda7 ALE-R7 «R6-04 (control)» | la misma oferta sin tamaño | vale | no vale | R21-AUD-03 |
| ronda8 ALI-R8 «R7-03 · memoria (SEG_MEMO)» | oferta de 1 L SIN tamaño; revisión de 1.000 ml | antes = true | antes = false (por el tamaño: la prueba ya no probaba la memoria) | R21-AUD-03 |
| ronda6 «R5-05 (control) verdura fresca», ronda7 «R6-03 (control) Tomate granel kg», ronda12 ETQ-R12 «B.3 frescos» | la PRIMERA entrada `/^Tomate/` de Verduras del catálogo = «Tomate, pasta, en conserva, sin sal añadida» (fdc:2685580) | no pide etiqueta | pide revisar la etiqueta | R21-AUD-02: un granel enlazado a una entrada procesada no es «fresco sin etiqueta» |

Reproducción (sondas en el área de trabajo, resultados copiados a `reproduccion/`): con la oferta que publica el MISMO tamaño revisado,
las cuatro galletas/bebida dan «compatible» en la base y en la final; con 500 g (otro tamaño) dan «desconocida» en las dos. Con la
entrada fresca «Tomates, rojo, maduro, crudo, promedio anual» (fdc:170457) el tomate no pide etiqueta en las dos versiones; con la pasta
en conserva solo la final la pide.

**Cambio en cada prueba (ninguna se borra, ninguna pasa a NO_APLICA, ningún esperado se afloja):**

1. La oferta del control publica SU envase (el revisado): `tam:200,u:"g"` (ronda9 `__x9`), `tam:300,u:"g"` (ronda6 `evalua`, ronda7
   `compat`), `tam:1000,u:"ml"` (ronda8, igual que la oferta de las 12 rutas de ese mismo grupo). Es el mismo cambio que AUD6C.C1/C2/C3
   (arriba).
2. El caso ANTIGUO queda como **negativo nuevo** con el esperado contrario: «la misma oferta SIN tamaño publicado no hereda el envase
   revisado» (ronda9: receta compatible y producto de la tienda no, en A y B; ronda6 y ronda7: el producto concreto no vale y la receta sí;
   ronda8: `sinTam=false` y `conTam=true`). En la base estos negativos FALLAN (es el defecto); en la final pasan.
3. En ronda9 el tamaño se puso en la oferta por defecto (`__x9`), así que los negativos de composición (casos 1, 2a, 2b, 3a, 3b…)
   también se evalúan ahora con la oferta del tamaño revisado: siguen teniendo que fallar por la COMPOSICIÓN y no solo porque falta el
   tamaño (antes, tras R21-AUD-03, podían pasar por la razón equivocada). Es más estricto, no menos.
4. Tomate: el control se enlaza a la entrada FRESCA (lo que el control dice probar). En ronda7 y ronda12 los negativos por NOMBRE
   («Tomate cherry con albahaca y aceite», mezcla, marinado, condimentado, pebre, con ingredientes) también se enlazan a la entrada
   fresca, para que sigan probando la regla del nombre sin que el enlace procesado los tape. La pasta en conserva queda como **negativo
   nuevo** («Tomate granel kg enlazado a Tomate, pasta, en conserva SÍ pide revisar la etiqueta»; en ronda12, la clave `conserva`).

La segunda pasada (`regresion_final/segunda_pasada/` en la final y `segunda_pasada_base/` en la base) corre de nuevo ronda6, 7, 8, 9, 12
y 14 con estas pruebas.

### Riesgo que esto deja a la vista (R21-AUD-17)

Después de R21-AUD-03, cualquier prueba antigua cuyo NEGATIVO de tienda use una oferta sin tamaño puede pasar por la razón equivocada (el
tamaño desconocido) aunque la regla que dice probar (composición, trazas, alérgenos) se rompa. Se corrigieron los casos de las pruebas
tocadas arriba; no se revisaron una por una todas las ofertas sin tamaño de ronda3–ronda14. La protección de esas reglas con una oferta
del tamaño correcto queda en AUD10A (A1a–A1i, ofertas de 500 g) y en ETQ-R12 (ofertas de 300 g). Queda anotado como sospecha S-R21-03.

### Pruebas nuevas de rutas (regla e) en AUD10A (26_auditoria10a.mjs)

| Prueba | Hallazgo | Rutas | Base 3c5274c | Final |
|---|---|---|---|---|
| AUD10.A1h | R21-AUD-01 | lista de compra (opciones), menú por tienda (TIENDA_SOLO), mayorista (granelDe), receta en la lista, semana guardada, plan manual, menú barato | FAIL (el negativo se ofrece en todas; el control no ofrece el envase de 2.500 g con su revisión: falso negativo R21-AUD-03) | PASS |
| AUD10.A1i | R21-AUD-01 | sincronización entre dos equipos (la revisión llega a B; B ve la composición nueva) × 6 rutas | FAIL (B reutiliza la revisión en las 6) | PASS |
| AUD10.A5e | R21-AUD-05 | plan manual, semana guardada, estado de la semana, Semana, Inicio, Diario, texto para compartir, Recetas, planificador, planificador de una tienda | FAIL (la receta entra, no se marca y el planificador de Jumbo la elige) | PASS |
| AUD10.A5f | R21-AUD-05 | Explorar (filtro «compatibles» y tarjeta) con una receta REAL del recetario | FAIL (aparece como compatible) | PASS |

Los esperados se escribieron antes de correr (comentario sobre cada caso) y cada uno tiene su control positivo independiente. Estas
pruebas no limpian memorias por su cuenta.
