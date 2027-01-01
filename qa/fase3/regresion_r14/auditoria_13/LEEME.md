# Auditoría 13 (hallazgos R24-AUD-01 … 13): evidencia

- `MANDATO_AUDITORIA_13.txt`: el mandato tal como llegó (sin cambios).
- Punto de restauración: rama `respaldo/antes-auditoria13` = `d3c7f79` (código `961ea72`, HTML `19d1f961…`, 1.350.071 bytes).
- «Candidato» en esta carpeta = ese HTML, copiado sin cambios fuera del repositorio para correr las sondas.

## reproduccion/
Sondas independientes (motor real en Chromium, datos sintéticos) que reproducen cada hallazgo ANTES de corregir.
Uso: `bash qa/fase3/regresion_r14/auditoria_13/reproduccion/sondas/sonda.sh <sonda.js> [app-dir] [salida.json]`.

| Sonda | Hallazgos | Salida sobre el candidato |
|---|---|---|
| `r24_01_03.js` | R24-AUD-01, 02, 03 (37 casos con lo esperado a mano) | `salidas/r24_01_03_candidato_d3c7f79_intento1.json` |
| `r24_motor_04_05_08_09_10.js` | R24-AUD-04, 05, 08, 09, 10 (montajes del mandato) | `salidas/r24_motor_04_05_08_09_10_candidato_d3c7f79.json` |
| `r24_06_07.js` | R24-AUD-06 (W1, W2 y el control) y R24-AUD-07 | `salidas/r24_06_07_candidato_d3c7f79.json` |

Primera corrida de `r24_01_03.js`: 27 de los 37 casos dan «compatible» donde lo esperado es «sin confirmar» (todos los de R24-01,
02 y 03 salvo tres que el candidato ya rechazaba). Dos CONTROLES (`c01_agua`, `c01_generoDistinto`) fallaron por un error de
montaje mío: el agua se registró como «Bebidas» sin etiqueta revisada (producto envasado sin revisar). Se conserva tal cual y se
corrige el montaje en la segunda versión (R24-NEW-01).

## Sondas del cierre (R24-AUD-12: mutantes que el mandato pidió probar)
`sonda.sh` usa ahora el arnés copiado en `reproduccion/sondas/arnes/01_sonda.mjs` (antes estaba fuera del repositorio).

| Sonda | Qué mira | Salidas |
|---|---|---|
| `m91a_r24.js` (+ `m91a_r24_resumen.js`) | M91a: 11 escenarios con reloj fijo (medianoche, cruce de mes, vencimiento, promoción, precio de 60 días, reloj atrás, semana elegida) pasando por la memoria de la compra | `salidas/m91a_r24_{final,mutante,candidato}.{json,txt}` |
| `m111_m94_r24.js` (+ `m111_m94_r24_resumen.js`) | M111b/d y M94b: 10 pasos (hidratación, reemplazo del mismo largo, mismo objeto, catálogo, alergia, importación, actualización del SW, otra cuenta, recálculo interrumpido, sin conexión) con la memoria caliente | `salidas/m111_m94_{final,M111b…,M111d…,M111e…,M111f…,M94b…,M94c…}.{json,txt}` |

Resultado: M91a, M111b, M111d y M94b dan lo mismo que el final en todos los escenarios; los dobles M111e y M111f sí se ven (la sonda
puede detectar). De paso, `m91a_r24.js` mostró R24-NEW-13 (oferta vencida usada en la compra estimada; igual en la candidata).

## Otros
- `regresion_final/primera_pasada/` (sobre `c2a8c35`) y `regresion_final/segunda_pasada/` (sobre el final `636d0c9`), con
  `conteos_por_id.txt` y las comparaciones por ID.
- `GUION_ENSAYO_Y_VALIDACION_MANUAL.md`: guion de ensayo y propuesta de validación manual controlada (todo NOT_RUN).
- `PROMPT_AUDITORIA_INDEPENDIENTE.md`: el prompt para la auditoría siguiente.
