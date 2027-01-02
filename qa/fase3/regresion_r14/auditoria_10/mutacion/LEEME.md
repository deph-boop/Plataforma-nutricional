# Auditoría 10 · prueba de mutación (R21-AUD-17)

## Qué hay en esta carpeta

**Scripts**

| Archivo | Qué hace |
|---|---|
| `mutantes.py` | Lista los mutantes. Cada uno deshace **una** corrección: texto exacto → texto anterior o apagado. Cada texto aparece una sola vez en el HTML; si no, el mutante queda NO_APLICA. |
| `corre.sh <carpeta> [paralelo]` | Crea las copias, enlaza el resto de `app/`, corre el grupo de ronda14 que debe detectar cada mutante y clasifica. |
| `historicas.sh <carpeta> [paralelo]` | Vuelve a correr, sin cambiarlos, los mutantes de las auditorías 6, 7 y 9 contra el HTML final. |
| `clasifica.mjs` | Clasifica cada mutante en una de estas clases. |

Clases de `clasifica.mjs`:
- **DETECTADO**: falla al menos una verificación de comportamiento.
- **SOBREVIVE**: todas pasan.
- **ERROR_EJECUCION**: la app no arranca, o solo falla «sin errores de página». Un mutante que rompe el arranque **no** acredita
  cobertura.
- **NO_APLICA**: el texto del mutante ya no está en el HTML.

**Evidencia**

| Archivo | Contenido |
|---|---|
| `resultado_final_a0b37a5e.txt` | **Corrida definitiva**: los 53 mutantes (47 + M96–M96e de R21-NEW-06) sobre el HTML final `a0b37a5e…`, con las pruebas finales (incluye A5g). |
| `metricas_mutantes_a0b37a5e.txt` | Por mutante: grupo, bytes, SHA-256 y líneas distintas del HTML final (cada mutante cambia de 1 a 4 líneas; ningún mutante es igual al final ni a otro). |
| `resultado_final.txt` | Corrida de los 47 mutantes sobre el HTML `840442c9…` (antes de R21-NEW-06). Se conserva tal cual. |
| `resultado_primera_corrida.txt` | Primera corrida (46 mutantes, antes de las pruebas nuevas A1g, 17g/17h y 18n). Se conserva tal cual. |
| `resultado_historicas.txt` | Auditorías 6, 7 y 9 sobre el HTML final. |
| `cruces.txt` | Mutantes que sobreviven en su grupo original, corridos contra el grupo nuevo que debería detectarlos. |
| `sondas/` y `salidas/` | Las sondas de análisis de los sobrevivientes y sus resultados (detalle abajo). |

## Resultado

| Corrida | Mutantes | DETECTADO | SOBREVIVE | ERROR_EJECUCION | NO_APLICA |
|---|---|---|---|---|---|
| Primera (antes de A1g, 17g/17h y 18n) | 46 | 39 | 7 | 0 | 0 |
| Final sobre `840442c9…`, con M94c y M95c en su grupo correcto | 47 | 43 | 4 | 0 | 0 |
| **Definitiva sobre `a0b37a5e…`** (2026-12-30 03:59:11 → 04:07:36, 3 en paralelo) | **53** | **49** | **4** | 0 | 0 |
| Históricas: auditoría 6 | 17 | 8 | 2 | 0 | 7 |
| Históricas: auditoría 7 | 13 | 8 | 0 | 0 | 5 |
| Históricas: auditoría 9 | 52 | 37 | 4 | 0 | 11 |

Los 4 que sobreviven en la corrida final, y otra vez en la definitiva, son **M33a, M91a, M44v2 y M94b** (los seis M96 se detectan). Los cuatro se clasifican como equivalentes, con la
justificación de abajo. No hay ningún sobreviviente sin explicar.

En las históricas sobreviven seis: M04, M15, M32a, M33a, M47a y M54.
- M04, M15, M32a y M47a los detectan grupos de esta ronda.
- M33a y M54 son equivalentes.

**M95c.** Su grupo se corrigió después de la corrida final: estaba en AUD10A-R14 por error, y ese grupo no prueba esa memoria. En la
corrida final sobrevivió en AUD10A. Después se volvió a correr solo ese mutante, con AUD10I-R14, y quedó detectado. Las dos filas
están en `resultado_final.txt`.

**Variación entre corridas, solo en mutantes.** Con el mutante, M83 hace fallar AUD10.B6i en la primera corrida y no en la final. M89
hace fallar AUD10F.12e en la primera y no en la final. En los dos casos, lo que el mutante rompe es la independencia del orden:
- M83 pierde una de las bases;
- M89 suelta la marca de fallo sin la ficha.

Por eso, con dos equipos reales, el resultado del mutante depende de qué copia llega primero. Ese orden lo decide el arnés, no un
reloj artificial. Los dos mutantes se detectan en las dos corridas por otras pruebas:
- M83: B6b, B6c y B6k;
- M89: 12a, 12b, 12c, 13a y 13b.

Con el HTML sin mutar, B6i y 12e pasan en todas las corridas registradas. Ver la regresión final.

## Sobrevivientes y lo que se hizo con cada uno

Lo esperado de cada prueba nueva se escribió **a mano**, antes de ejecutarla, desde la regla del propietario. Nunca se tomó la salida
del motor como esperado.

### Mutantes de esta ronda

| Mutante | Qué deshace | Primera corrida | Causa de la supervivencia | Qué se hizo | Final |
|---|---|---|---|---|---|
| M78 `etiquetaNoSeInvalida` | R21-AUD-01: otra composición publicada hoy deja de invalidar la revisión | SOBREVIVE | Enmascarado. Las rutas siguen sin ofrecer el producto: `evidenciaRevision` lo rechaza por otra razón. Pero la ficha temporal pierde la composición publicada: muestra solo la antigua, y el motivo es genérico en vez de nombrar la leche o el sésamo. Es justo el defecto original («la ficha temporal conservó composición antigua»). Sonda: `sondas/m78_ficha_temporal.js`, con salidas rama y mutante. | Prueba nueva **AUD10.A1g**: la ficha temporal trae la versión publicada, no es compatible y el motivo nombra el alérgeno. Control: la oferta igual a la revisada. | DETECTADO (A1g) |
| M47a `tresViasCopiaInventario` (de la auditoría 9) | Quita la guardia `if(k==="despensa" && LOTE_INV.includes(f)) return;` en la unión de tres vías | SOBREVIVE | Con la entrada del auditor (base 100, A corrige a 80, B consume 20), la guardia no se alcanza. La cantidad se recalcula desde los consumos (R21-AUD-06), así que el mutante también da 60/60. La guardia sí se alcanza cuando la copia común ya trae historial (`base`): un consumo ya sincronizado antes de corregir. Sonda instrumentada: `sondas/m47a_con_historial.js`. En la rama la guardia se alcanza (`["base","base"]`) y da 40 g; el mutante da 60 g y pierde el segundo consumo. | Pruebas nuevas **AUD10H.17g-AB/BA**: dos equipos, los dos órdenes y recarga, 40 g guardados, almacenados y disponibles. **17h**: unión directa de tres vías con la copia común. La entrada del auditor (17e/17f) se conserva. | DETECTADO (17g-AB, 17g-BA, 17h) |
| M91a `compraSinDia` | R21-AUD-15: la clave de la compra pierde el día civil de hoy (conserva el lunes de la semana mirada) | SOBREVIVE | **Equivalente con el motor actual.** La compra no depende de la fecha de hoy cuando la semana mirada no cambia: los vencimientos se comparan con la fecha de **cada comida** (`F3.loteApto(l, fechaUso)`), los precios del total no tienen vigencia por día, y la vigencia a granel (`precioVigenteGranel`) solo alimenta una sugerencia que no entra en el total. Cuando la fecha sigue a hoy, el lunes cambia con el día y la clave cambia igual. Sonda: `sondas/m91a_compra_sin_dia.js` con `sondas/01_sondar.mjs` y el reloj del arnés. Semana del 11 fija y hoy = 4, 10, 11, 12, 13, 15 y 17 de enero, con un lote que vence en medio, una reserva, una sobra, precios a granel con «hasta» y una compra marcada: los siete cálculos sin memoria dan lo mismo ($9.300). El día queda en la clave como dependencia declarada (lo pide el mandato: «fecha civil de evaluación»), por si el cálculo llega a depender de hoy. | Ninguna prueba nueva: no hay entrada que lo distinga. | EQUIVALENTE (justificado) |
| M94b `firmaSinCuenta` | R21-AUD-18: la firma de Explorar pierde la cuenta | SOBREVIVE | **Defensa redundante.** `vaciaMemoriasTexto()` (R21-NEW-05), llamada en `cambiaDueno`, vacía Explorar al cambiar de cuenta. Mutante doble **M94c** (sin la cuenta y sin el vaciado): 18m lo detecta porque la memoria conserva entradas de la cuenta anterior. El resultado igual coincide con el oráculo, porque la firma tiene todos los datos que deciden la seguridad. | Mutante doble M94c agregado. | EQUIVALENTE (redundante; M94c DETECTADO) |
| M95c `ingWClaveUnica` | R21-NEW-05: la memoria de palabras de los ingredientes usa la misma clave para todas las recetas | SOBREVIVE | Ninguna prueba tenía un paso «… de X» con X entre los ingredientes de la receta y que no fuera un alimento simple. Sonda: `sondas/m95c_palabras_ingredientes.js`. «Leche de espelta» con la bebida en la receta → compatible; sin ella → «los pasos agregan leche». | Prueba nueva **AUD10I.18n-AB/BA**, en los dos órdenes de evaluación y en una página nueva. | DETECTADO (18n-AB, 18n-BA y 18m) |
| M33a `reglaRedundante` (de la auditoría 9) | Quita la regla `choclo cremoso` → `choclo estilo cremoso` | SOBREVIVE | **Equivalente por dominio.** Una regla posterior de la misma lista ya separa «cremoso» del alimento en cualquier frase con «choclo». Diferencial de 450 veredictos (`../reproduccion/sondas/m33a.js`): frases, mayúsculas, tildes, plurales, sinónimos (R21-NEW-03), negaciones y varias restricciones, rama contra mutante: **0 diferencias**. | Más cobertura (AUD10H.17b/17d y R21-NEW-03), pero ninguna prueba trivial sobre el texto del código. | EQUIVALENTE (justificado) |

### Mutantes de rondas anteriores que no se detectan en su grupo original (`historicas.sh`)

| Mutante | Grupo original | Por qué ya no lo detecta | Quién lo detecta ahora |
|---|---|---|---|
| M04 `fichaSinEvidencia` (aud. 6) | AUD6C.C1c | Desde R21-AUD-03, la oferta del «después» de C1c (no publica su envase) se rechaza por esa regla. La vigencia que M04 quita ya no es lo que C1c observa. Pérdida de discriminación causada por esta ronda. | **AUD10A.A1d**. Con M04, la oferta igual a la revisada se ofrece en 4 rutas (tarjeta, filtro, compra, ficha) aunque la misma identificación tiene otra oferta incompatible. `cruces.txt` |
| M15 `memoSinVocabulario` (aud. 6) | AUD6H.H3 | La auditoría 7 (R19-AUD-02) cambió lo esperado de H3: «lehce» protege la leche antes y después de que aparezca «Lehce QA6H», así que la memoria vieja da lo mismo. Pérdida **anterior** a esta ronda, no registrada entonces. | **AUD10I.18f** (vocabulario que hace reconocible una restricción). `cruces.txt` |
| M54 `revalidaPierdeSinPrecio` (aud. 9) | AUD9B.14d | Con el HTML de la auditoría 9 (3c5274c) y las pruebas de entonces, M54 **ya sobrevivía**: 29/29 (`salidas/M54_base_AUD9B_pruebas_3c5274c.json`). Desde R20-AUD-17, `textoResumenPlan` recalcula «sin precio» en vivo; el dato guardado solo se usa si ese recálculo lanza un error. El «detectado» del bloque B de la auditoría 9 fue antes de ese cambio. | Nadie: **EQUIVALENTE en uso normal** (solo cambia el camino de error). Riesgo anotado: si el recálculo falla, el resumen dependería del dato guardado. |
| M44v2 `sinDisputa` (aud. 9, portado) | AUD9B | `disputaLoteG` quedó **sin llamadas** desde R21-AUD-06: su único llamador (l. 2850 de 3c5274c) se reemplazó por `disputasLote`. Es código muerto. | Nadie: EQUIVALENTE (código muerto). Las disputas las prueban M80–M83 y AUD10B. Deuda: borrar la función en una limpieza. |
| M32a, M33a, M47a (aud. 9) | AUD9A / AUD9B | Sus grupos originales nunca los detectaron (R21-AUD-17). | M32a: AUD10H.17a. M47a: AUD10H.17g/17h. M33a: equivalente (arriba). |

Los mutantes que ya no aplican (NO_APLICA) están en `../CAMBIOS_PRUEBAS_HISTORICAS.md`, Bloque G: 23 de 82. Son 7 anteriores a
esta ronda y 16 de esta, portados como «v2» cuando el cambio es de esta ronda.

## R21-NEW-06 (cierre): mutantes M96–M96e

Cada uno deshace una parte de la corrección del alcance de la negación (ver `../reproduccion/LEEME.md`). Se corrieron con
`corre.sh <carpeta> 4 '^M(8[12]|96)'`; el tercer argumento nuevo filtra los mutantes por nombre. Resultado en
`resultado_new06.txt`.

| Mutante | Qué deshace | Resultado |
|---|---|---|
| M96_negacionTodoElSegmento | la negación vuelve a valer para todo el segmento | DETECTADO (A5g) |
| M96a_formaTodoElSegmento | la «forma» vuelve a valer para todo lo que sigue | DETECTADO (A5g) |
| M96b_formaSinLista | la forma sin su lista entre paréntesis (bloqueo de más en el recetario) | DETECTADO (A5g, control t1) |
| M96c_negacionSinDistancia | la negación alcanza a cualquier distancia dentro de su frase | DETECTADO (A5g) tras agregar n9–n12; **sobrevivió** en la primera corrida |
| M96d_sinGerundio | el gerundio ya no abre otra acción | DETECTADO (A5g) |
| M96e_soloPrimeraVez | solo la primera vez que aparece la palabra | DETECTADO (A5g) |

M96c sobrevivió en la primera corrida: ninguna frase de A5g ponía la negación lejos del alimento sin un separador. Se agregaron
frases naturales de ese tipo (n9 «No dejes que hierva al agregar la leche», n10 «Quita la piel a la zanahoria antes de agregar la
leche», n11 «Cocina sin tapa hasta que espese antes de agregar el queso», n12 «No uses leche entera, usa leche descremada»). n12
destapó la parte de la causa que faltaba (solo se miraba la primera aparición) y se corrigió con `todasPalabraPaso`. La corrida
completa de todos los mutantes sobre el HTML final está en la tercera pasada (ver `../regresion_final/`).

## Cierre: corrida histórica definitiva y M47b (detección al azar en su grupo original)

`resultado_historicas_a0b37a5e.txt`: los 82 mutantes históricos (auditorías 6, 7 y 9) sin cambiarlos, contra el HTML final
`a0b37a5e…` y sus grupos originales, 2026-12-30 04:07:36 → 04:17:02. `resultado_historicas.txt` (sobre `840442c9…`) se conserva.

| Auditoría | Mutantes | DETECTADO | SOBREVIVE | ERROR_EJECUCION | NO_APLICA | Diferencia con la corrida sobre `840442c9…` |
|---|---|---|---|---|---|---|
| 6 | 17 | 8 | 2 (M04, M15) | 0 | 7 | ninguna |
| 7 | 13 | 8 | 0 | 0 | 5 | ninguna |
| 9 | 52 | **36** | **5** (M32a, M33a, M47a, **M47b**, M54) | 0 | 11 | **M47b**: antes DETECTADO (AUD9B.11e), ahora SOBREVIVE |

**Qué hace M47b.** En `uneRegistro` (la unión de tres vías de un registro), vuelve a contar como CAMBIO pasar de un campo AUSENTE en
la copia común a `null`. El formulario de la despensa guarda `vence: null` cuando el vencimiento queda vacío. Entonces, si sin conexión
A cambia el lugar (y su formulario deja `vence: null`) y B pone un vencimiento, para el mutante los DOS cambiaron el vencimiento:
queda el del equipo que gana el desempate de sellos iguales. Ese desempate compara el identificador del equipo, que se crea al azar
(`equipoSync`, `crypto.getRandomValues`). Si gana A, el vencimiento que puso B se pierde sin aviso. Si gana B, el resultado es correcto.

**Por qué cambió el resultado.** AUD9B.11e no fija los identificadores, así que detecta M47b solo cuando gana A: más o menos la mitad de
las veces. El cambio de R21-NEW-06 (lectura de pasos de receta) no tiene relación con esto. Reproducción controlada, mismo HTML
mutado y mismas pruebas, corridas una tras otra (`../reproduccion/salidas/m47b_*`):

| Corrida | AUD9B.11e con M47b | vence en A y B |
|---|---|---|
| histórica sobre `840442c9…` (2026-12-29 22:51) | FAIL → DETECTADO | null / null |
| auditoría 9 (bloque B, 2026-12-29 12:14) | FAIL → DETECTADO | null / null |
| histórica definitiva (2026-12-30 04:1x) | PASS → SOBREVIVE | 2027-02-01 / 2027-02-01 |
| repetición 1 (04:29) | FAIL | null / null |
| repetición 2 (04:31) | PASS | 2027-02-01 / 2027-02-01 |
| repetición 3 (04:32) | PASS | 2027-02-01 / 2027-02-01 |

Sin el mutante, AUD9B.11e pasa en todas las corridas registradas: la app une bien gane quien gane.

**Qué se hizo** (solo pruebas; la app no se toca): M47b no es equivalente, porque pierde un cambio real de un equipo. Se agregaron
a AUD10H-R14 tres comprobaciones que fijan quién gana, como ya hacía AUD9D.19a:
- AUD10H.17i-ganaA y 17i-ganaB: dos equipos reales, formulario real y sincronización, cada una con un ganador fijo del desempate.
  Lo esperado, escrito a mano antes de correr: lugar «refri», vence 2027-02-01, 100 g en los dos equipos, también al recargar;
- AUD10H.17j: la unión directa de tres vías con la copia común, en los dos órdenes.

El mutante M47b se agregó a `mutantes.py` de esta ronda con el grupo AUD10H-R14 (mismo texto que el histórico). Resultado con M47b: en
2 de 2 corridas FALLAN 17i-ganaA y 17j y PASA 17i-ganaB, siempre igual. Sin el mutante: 13/13 en la final y 11/13 en la base
`3c5274c` (fallan solo 17b y 17d, las negativas de R21-NEW-03, igual que antes; 17i y 17j pasan: la unión de tres vías ya
existía en la base, así que son controles de una garantía de la auditoría 9, no negativas de un R21).
AUD9B.11e queda igual que antes, sin cambios, porque sigue probando lo que su nombre dice.

La otra diferencia de la corrida definitiva es del mismo tipo y no cambia la clasificación: **M43** (`uneLoteSinBaseApagado`) se
detecta en las dos corridas, antes por AUD9B.11a, 11b y 11d y ahora por 11b y 11d. AUD9B.11a depende del mismo desempate al azar
(lo dice su propio comentario en `22_auditoria9b.mjs`, que por eso agregó 11e); 11b y 11d unen directamente en los dos órdenes y lo
detectan siempre.
