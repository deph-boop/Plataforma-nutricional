# Auditoría 13 · cambios en pruebas históricas (contrato)

Regla del mandato: un cambio de contrato conserva la entrada original como NEGATIVA y se justifica. Ninguna prueba se quitó.
Ninguna tolerancia se aumentó. **Ningún archivo de prueba histórico (ronda3…ronda14, `qa/fase3/r14/01…46`) se modificó en esta
auditoría** (`git diff --stat d3c7f79 -- qa/fase3/r14/ qa/fase3/*.mjs` solo muestra archivos nuevos 47…53).

## Pruebas históricas cuyo CONTRATO queda superado (sin tocar su archivo)

| Prueba | Qué comprueba (igual que antes) | Qué cambió en el contrato | Dónde está el contrato nuevo |
|---|---|---|---|
| AUD12.D6i · `43_auditoria12d.mjs` | Un registro SIN sello y una copia posterior: `sueltaFallo` devuelve `false` en ese instante y el registro sigue ahí | El mandato 13 (R24-AUD-07) pide que un registro roto NO quede bloqueado para siempre. Ahora `sueltaFallo` devuelve `false` (no suelta de inmediato) y la conciliación ocurre DESPUÉS, dentro de la transacción del diario (`diarioSuelta`), solo con una copia posterior. D6i mira el instante síncrono, así que sigue pasando; ya no describe el comportamiento final. Se conserva tal cual como negativa del momento síncrono (nunca se suelta sin transacción). | AUD13.C7a (se suelta con una copia posterior aplicada y guardada) y AUD13.C7b (una rev 8 simultánea queda pendiente) en `49_auditoria13c.mjs`; AUD13.C7c (sin IndexedDB sigue bloqueada: lado seguro) |
| AUD12.D6h · `43_auditoria12d.mjs` | Sin espacio en ninguna parte, cambio de cuenta y vuelta | Sin cambio de contrato. El mandato pidió además cierre abrupto y una pestaña C: está en AUD13.C6d | `49_auditoria13c.mjs` C6d |
| AUD12.D6j · `43_auditoria12d.mjs` | Fallo en memoria con la misma copia / copia posterior | Sin cambio de contrato. El mandato pidió una rev 2 AUTÉNTICA de B (otra pestaña real), no simulada en la misma página: está en AUD13.C6a (W1) y C6b (W2) con 3 pestañas reales | `49_auditoria13c.mjs` C6a, C6b |
| AUD13.A2d · `47_auditoria13a.mjs` (nueva de esta ronda) | Su primer control estaba mal montado (EXP_BUSCA), se conserva como negativa | Ver R24-NEW-03 en el registro §20 | — |

## Errores propios en pruebas NUEVAS de esta ronda (corridas conservadas)

- **R24-NEW-01** (sonda Etapa 0): el alimento «agua» se montó como «Bebidas» sin revisar la etiqueta. Corregido en la sonda v2; primera corrida conservada.
- **R24-NEW-04** (`48_auditoria13b.mjs`): «1,5» escrito en un campo numérico se leía 15, y un precio 0 sin `gratis:true` (contrato R7-10). Corregidos antes de la corrida que cuenta.
- **R24-NEW-05** (`50_auditoria13d.mjs`, C11d): la ruta de error 500/409 se instalaba DESPUÉS de que la pestaña C sincronizara al abrirse, así que no probaba nada (0 errores vistos). Ahora se instala antes. Primera corrida conservada en `corridas/bloqueC/t50d_intento1.*`.
- **R24-NEW-07** (`52_auditoria13f.mjs`, D5a–d): (a) la 3.ª corrida comparaba lo de A con lo que había ANTES, pero en D5d B sí cambió los precios; (b) la 6.ª comparaba la memoria de A con la de B, y B completa «compras» en memoria con valores por omisión sin guardarlos. Ahora se compara lo de A con lo GUARDADO. Corridas intermedias conservadas en `corridas/bloqueD/`.
- **R24-NEW-08** (`52_auditoria13f.mjs`): el oyente que «se traga» el aviso de almacenamiento (para probar ANTES de que A lo procese) se agregaba después de los de la app; en Chromium no corría primero (se midió: la memoria de A ya había cambiado). Ahora se registra con un script de inicio, antes que la app. Sin esto la prueba no distinguía el candidato del arreglo.

## Regresión propia encontrada por una prueba nueva y corregida en el código (no es cambio de contrato)

- **R24-NEW-06**: el arreglo de R24-AUD-08 (porciones no válidas bloquean la receta) se aplicaba dentro de `compatibilidad`, que
  también revisa objetos armados para UN PRODUCTO (`restriccionProducto`), un sustituto o un ingrediente suelto, sin porciones.
  Resultado: el «Menú de menor costo» decía «las restricciones del hogar dejan fuera 18 alimentos» en un hogar SIN restricciones.
  Lo encontró AUD13.D5 (corrida 2, diagnóstico en `corridas/bloqueD/t52f_diag_R24NEW06.json`). Corregido: la regla se aplica solo
  a recetas (con id o con porciones) y la revisión del recetario pasa sus porciones. La corrección va en el commit del Bloque B.

## Regresiones propias que encontró la REGRESIÓN COMPLETA (primera pasada sobre c2a8c35) y se corrigieron en el código

La primera pasada (`regresion_final/primera_pasada/`, conservada tal cual) dio FAIL que la auditoría 12 no tenía. Ninguno era
intermitente: cada uno se reprodujo aislado y se buscó el commit que lo trajo (`corridas/regresiones_propias/`).

- **R24-NEW-09** (ronda6 INV-R6 ×5 e IND-R6 ×1, ronda8 REC-R8 ×1): el arreglo R24-AUD-08 hizo que una LÍNEA INTERNA (sin id y sin
  campo «porciones»: el descuento de una compra o de un consumo) valiera «porciones desconocidas»; `descuentaReceta` no descontaba
  nada (el lote seguía en 1.000 g). Es la misma raíz que R24-NEW-06, que se había corregido solo en `compatibilidad`. Arreglo único:
  la regla «sin id y sin el campo = una porción» vive ahora en `porcionesReceta`, la misma para todas las rutas; `compatibilidad`
  vuelve a usar solo `porcionesReceta`. Una receta con id (guardada o importada) sigue el contrato D-R24-02. Mutante M139a.
- **R24-NEW-10** (ronda12 COM-R12 E.2): desde el Bloque C (diario IndexedDB) `estadoSeccion` dice «pendiente» hasta leer el diario
  (asíncrono). El arranque corría en seguida `reconciliaComprasLocal`, que exige secciones fiables: se saltaba y una marca
  «comprado» revivida por una versión anterior quedaba viva. Bisección: pasa en d3c7f79 y 2846cf5, falla desde dff7d0c. Arreglo:
  `iniciar` espera la primera lectura del diario (`diarioListo`, tope 4 s; si no se lee, la sección sigue «pendiente» y no se
  reconcilia: lado seguro). Mutante M139b.

## Pruebas HISTÓRICAS cuyo MONTAJE se ajustó (R24-NEW-11); lo esperado no cambia

- **AUD10F.13c** (`31_auditoria10f.mjs`): su premisa es «no se puede guardar NINGUNA marca». Desde R24-AUD-06 la marca también va al
  diario (IndexedDB), así que llenar solo localStorage ya no cumple la premisa: la marca queda guardada y sobrevive a la recarga sin
  que el navegador pregunte (FAIL en la primera pasada: `tipo: null`, `sigue: "fallo"`). Ahora el montaje llena también el diario
  (`IDBObjectStore.put` lanza QuotaExceededError). Lo esperado es el mismo (aviso «no cierres ni recargues», pregunta antes de
  recargar, sigue «fallo»). Pasa en la final y en la candidata. El caso «solo localStorage lleno, la marca sobrevive» lo cubre AUD13.C.
- **AUD12.D6j** (`43_auditoria12d.mjs`): `__limpia23` no conoce el diario, que guardaba fallos de casos ANTERIORES de la misma página
  (diagnóstico `diag_d6j_diario_contaminado.json`: «recetas» rev 2, que una copia rev 1 no cubre, así que la app hizo bien en no
  soltar). Ahora el caso parte de un diario vacío, espera la transacción del diario antes del control y acepta que, con diario, el
  fallo quede durable en el registro (no solo en memoria). Lo esperado al final no cambia (suelta, sin memoria, sin registros).
  Pasa en la final y en la candidata; con el diario limpio vuelve a probar su escenario original.

## pytest: arnés (R24-NEW-12); ninguna aserción cambió

Las pruebas de pytest copian trozos del HTML. Los arreglos de esta ronda usan funciones definidas fuera de esos trozos:
`porcionesReceta` (R24-AUD-08, y ahora también para objetos sin id) y `PALABRAS_CANTIDAD` (lectura de pasos, R24-AUD-03). Fallaban
con `ReferenceError` 5 pruebas (primera pasada) y, tras R24-NEW-09, 3 más (compatibilidad ahora siempre valida las porciones):
- `tests/test_db.py`: helper `_porciones(html)` (bloque `const PORC_MAX … porcionesReceta` de la app); `_globales_seguridad` lo agrega
  si existe; `test_app_recetario_vitrina` y `test_colacion_de_proteina_y_costo_en_caja` lo toman; `test_app_recetario_vitrina` toma
  además la línea `const PALABRAS_CANTIDAD =`;
- `tests/test_qa_perfiles.py` (2 pruebas) y `tests/test_qa_fase2.py` (`test_vencido_no_cuenta_como_disponible`): mismo bloque;
- montaje: las recetas sintéticas de los 2 planificadores (`mk`) llevan `porciones:1` explícito. Antes valían 1 por `porciones||1`;
  ahora, con id y sin porciones, son «porciones no válidas» (contrato D-R24-02, lo decide el propietario).
Resultado: 93 PASS y 1 omitida, como al cierre de la auditoría 12. Registros: `corridas/regresiones_propias/pytest_*.log`.
