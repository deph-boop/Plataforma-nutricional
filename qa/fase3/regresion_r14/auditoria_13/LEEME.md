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
