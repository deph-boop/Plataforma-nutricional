# Auditoría 9 · bloque E · revisión de las memorias (R20-AUD-21)

Pregunta de cada fila: si cambia UNA entrada (fecha, cuenta, catálogo, precios, composición, perfil o inventario), ¿la memoria
devuelve lo mismo que un cálculo nuevo?

Cómo se revisó:
- Se leyó la clave de cada memoria y lo que lee la función que memoriza.
- Donde había una duda, una sonda de exploración (fuera del repositorio) comparó la respuesta de la memoria con la de un cálculo
  nuevo. Para el cálculo nuevo se vació la memoria solo en la sonda, nunca en una prueba.
- Las pruebas del repositorio (grupo `AUD9E-R20`, archivo `qa/fase3/r14/25_auditoria9e.mjs`) cambian el dato por su ruta real
  (formulario, botón o sincronización), no vacían ninguna memoria y comparan con un valor escrito a mano.

| Memoria | Qué guarda | Clave antes | ¿Se entera del cambio? | Resultado |
|---|---|---|---|---|
| `COMPRA_MEMO` (`compraEstimadaSemana`) | lo que falta comprar en la semana | plan, despensa, compras, franjas, hogar, personas, `VER_DATOS`, identidad de precios, alimentos y recetas, estado del súper | Sí. Probado con la fecha del diario +2 días (botón «Siguiente ›») y con el reloj +2 días: la memoria y el cálculo nuevo dan lo mismo. Se vacía al cambiar de cuenta, al recibir datos y al cargar el catálogo. | sin cambio |
| `ASIG_MEMO` (`asignacionStock`) | qué lote cubre cada comida | `FECHA`, plan, despensa, franjas, `VER_DATOS`, identidades, marcados | Sí. Reloj +2 días: igual al cálculo nuevo. | sin cambio |
| `EXP_CACHE` (`infoExp`, «Explorar recetas») | nutrientes, costo y **compatibilidad** de cada receta del recetario | estado del súper, precios y catálogo + alergias, dieta, «no me gusta» y equipos **del titular** | **No.** La compatibilidad usa las restricciones de TODO el hogar; un integrante alérgico agregado no cambiaba la clave. | **AUD9-N4, corregido**: a la clave anterior (que se conserva) se suman `VER_DATOS` y la identidad de preferencias, alimentos, recetas y recetario; el filtro «Compatibles» se enciende con las restricciones del hogar (`hayRestricciones`) |
| `ENVASE_CACHE` (`envaseMinDe`) | el envase más barato de un alimento (estimación de lo que se paga en caja dentro del planificador) | cuántos precios hay + id del último | **No** para: una tienda desactivada, las tiendas elegidas, un precio corregido en su lugar o llegado de otro equipo, otra cuenta con la misma cantidad de precios. | **corregido**: a la clave anterior (que se conserva) se suman `VER_DATOS` y la identidad de precios, tiendas y preferencias |
| `SEG_MEMO` (`productoSeguro`) | si un producto es compatible | restricciones del hogar + descripción completa del producto | **No** cuando cambia el vocabulario: «quinzurra» deja de entenderse al eliminar el alimento propio que la definía y la memoria seguía diciendo «compatible». | **corregido**: se vacía cuando cambia la clave del vocabulario (`VOCAB_K`) |
| `IR_MEMO` (`interpretaRestriccion`) | la lectura de una frase de restricción | el objeto vocabulario (se rehace con `VER_DATOS` e identidades) | Sí (prueba histórica AUD6H.H3). | sin cambio |
| `VOCAB_R` / `VOCAB_K` | vocabulario de restricciones | `VER_DATOS` + identidad y largo de alimentos, recetas y catálogo | Sí | sin cambio |
| `DESAMB_MEMO` (`desambigua`) | texto normalizado | el texto | Sí: `desambigua0` solo usa reglas fijas (equivalencia probada en la auditoría 7) | sin cambio |
| `DONDE_CACHE` (`dondeOk`) | tiendas permitidas | tiendas elegidas | Sí (la tabla de tiendas es fija) | sin cambio |
| `CAT_ID` (`catPorId`) | índice del catálogo | se arma una vez | El catálogo se carga una sola vez por sesión | sin cambio |
| `VOCAB_BASE`, `VOCAB_LISTA`, `SUELTO_SET`, `PROC_PAL`, `PROC_RE`, `COMPUESTO_NOMBRE_L` | listas de palabras | — | Solo usan constantes del código | sin cambio |
| `SW._pa` | precios por alimento del súper | el objeto `SW` | Una carga nueva del súper reemplaza el objeto | sin cambio |
| `LISTA_ULT` | la última lista de Compras | se rehace en cada vista de Compras | El menú simple la respalda y la devuelve (no la pisa) | sin cambio |
| `CAL_MEMO` | — | — | Nunca se crea: solo hay líneas que la vacían, protegidas con `typeof` (código muerto inofensivo) | anotado |
| `FECHA` (día del diario) | «hoy» del diario | se fija al abrir la pestaña | **No.** Con la pestaña abierta pasada la medianoche, el diario seguía en el día anterior y lo anotado quedaba con la fecha de ayer. | **AUD9-N5, corregido**: si el diario estaba en «hoy», pasa al día nuevo (al dibujar o al volver a la pestaña); si la persona eligió otro día, se respeta |

## Pruebas AUD9E-R20 (antes en 9bacad6 → después en la rama)

| Prueba | Qué cambia y por qué ruta | Esperado (a mano) | 9bacad6 | Rama |
|---|---|---|---|---|
| 21a | un integrante alérgico al huevo, con el formulario «+ Agregar integrante» | «Huevos al plato…» no aparece con el filtro; sin filtro aparece con aviso; la ficha dice «huevo» | FAIL (sin aviso, filtro apagado) | PASS |
| 21b | control: se quita al integrante con «Quitar» | vuelve sin aviso y sin filtro | FAIL (seguía «No apta: contiene huevo») | PASS |
| 21c | T2 desactivada con su botón y activada otra vez | $500 → $1.000 → $500 | FAIL ($500 siempre) | PASS |
| 21d | precio de T2 corregido a $900 en otro equipo, llega por sincronización | $900 | FAIL ($500) | PASS |
| 21e | alimento propio «Quinzurra» creado y eliminado con sus botones | compatible → NO compatible | FAIL (seguía compatible) | PASS |
| 21f | pestaña abierta el lunes a las 23:50; se vuelve el martes a las 08:00 | «Hoy» y lo anotado con fecha 2027-01-05 | FAIL (quedó 2027-01-04) | PASS |
| 21g | control: la persona eligió el domingo con «‹ Anterior» | se queda en el domingo | PASS | PASS |

## Mutantes (deshacen cada corrección)

- M70 (memoria de Explorar solo con el titular) → detectado por 21a y 21b.
- M71 (filtro solo con el titular) → detectado por 21a y 21b.
- M72 (envase por cantidad de precios) → detectado por 21c y 21d.
- M73 (seguridad sin vocabulario) → detectado por 21e.
- M74 (diario sin alinear la fecha) → detectado por 21f.

Los 5 mutantes se corrieron con el HTML final del bloque E (`mutacion/resultado_bloqueE.txt`).

## Por qué se conserva la clave anterior

La clave nueva depende de que cada cambio pase por `guardar` (que sube `VER_DATOS`). La clave anterior también detectaba un
cambio del titular hecho sin guardar, o un precio agregado sin guardar. Para no perder esa protección, la clave anterior se
conserva entera y la nueva se le suma. Cuesta poco: unos pocos textos cortos por receta (ver `rendimiento/`).

**Nota posterior (`3c5274c`).** El bloque EXPLORAR también se prueba solo, sin el resto de la app (`tests/test_db.py`). Por eso
`infoExp` y el filtro leen `VER_DATOS`, `idObj` y `hayRestricciones` con `typeof`. En la app las tres existen y la clave es la misma
de arriba. En la prueba aislada queda la regla anterior (solo el titular, y sin versión). Se corrigió porque la regresión completa
mostró `test_app_recetario_vitrina` FAIL con «ReferenceError». Los mutantes M70 y M71 se ajustaron al texto nuevo y se siguen
detectando.
