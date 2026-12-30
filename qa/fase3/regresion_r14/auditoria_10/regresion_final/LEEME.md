# Regresión final de la auditoría 10 (primera y segunda pasada: HTML 840442c9…, 1.275.848 bytes; tercera pasada: HTML final a0b37a5e…, 1.278.294 bytes)

Todo se corrió en este contenedor (Linux, 4 CPU, Node, Chromium 158.0.8127.36 de Playwright), con datos sintéticos y el servidor del
repositorio sobre SQLite en memoria (no es D1). Nada de esto es una ejecución externa ni nocturna.

| Carpeta / archivo | Qué es | Pruebas | Cuándo (UTC) | Duración |
|---|---|---|---|---|
| `resultado_*.json`, `*.log`, `pytest.log`, `resumen.txt` | **Primera pasada**: TODAS las suites (matriz, ronda3–ronda14, pytest) y `ronda14_antes` (las pruebas nuevas sobre la base 3c5274c) | commit `969a37c` | 2026-12-30 02:12:31 → 02:41:27 | 1.736 s |
| `conteos_primera_pasada.txt` | Conteo por estado de la primera pasada con `herramientas/resume_regresion.mjs` (el `resumen.txt` mostraba «{}» en ronda3–7 porque su contador no leía ese formato; ya está corregido en `regresion_completa.sh`) | — | — | — |
| `segunda_pasada/` | **Segunda pasada**, versión final: ronda6, 7, 8, 9, 12 y 14 con las pruebas corregidas (`CAMBIOS_PRUEBAS_HISTORICAS.md`, sección «Regresión final») y AUD10A con A1h, A1i, A5e y A5f | `969a37c` + cambios sin commit (los del commit siguiente) | 02:42:51 → 02:55:43 | 772 s |
| `segunda_pasada_base/` | Las mismas suites (menos ronda14, que ya está en `ronda14_antes`) sobre la base 3c5274c | ídem | ver su `resumen.txt` | — |
| `tercera_pasada/` | **Tercera pasada, la definitiva**: TODAS las suites, pytest y `ronda14_antes`, sobre el HTML final `a0b37a5e…` (1.278.294 bytes), después de R21-NEW-06 | commit `aafe390` (app) con las pruebas de ese commit | 2026-12-30 03:31:04 → 03:59:11 | 1.687 s |
| `conteos_tercera_pasada.txt` | Conteo por estado de la tercera pasada (`herramientas/resume_regresion.mjs`) | — | — | — |

La primera pasada queda tal cual, con sus 10 FAIL (2 de la matriz, C01/C02 del PR #5, y 8 de controles históricos): no se reemplaza por
la segunda.

Comandos:
- `bash qa/fase3/regresion_r14/auditoria_10/herramientas/regresion_completa.sh <salida> <app-base> <worker-base> 3`
- `bash qa/fase3/regresion_r14/auditoria_10/herramientas/segunda_pasada.sh <salida> <app|-> <worker|-> 3 ronda14 ronda12 ronda8 ronda9 ronda7 ronda6`
- `node qa/fase3/regresion_r14/auditoria_10/herramientas/resume_regresion.mjs <carpeta> [suite …]`

## Tercera pasada (HTML final `a0b37a5e…`)

Se corrió porque R21-NEW-06 cambió el HTML después de la segunda pasada. Es la que vale para el estado final; la primera y la segunda
se conservan tal cual.

| Suite | Tercera pasada | Comparación |
|---|---|---|
| matriz | 26 / 2 FAIL (C01, C02) / 5 NR / 1 B | igual a la auditoría 9 (C01/C02: calendario del PR #5) |
| ronda3 / 4 / 5 | 100 / 82 / 53 (+ sus NR y B) | iguales |
| ronda6 / 7 / 8 / 9 | 80 / 113 / 289 / 56, 0 FAIL | iguales a la segunda pasada |
| ronda10 / 11 / 13 | 71 / 65 / 139 + 1 NR | iguales |
| ronda12 | 159 + 1 NA | igual a la segunda pasada |
| ronda14 | **532** + 1 NA, 0 FAIL | 531 de la segunda pasada + AUD10.A5g |
| `ronda14_antes` (pruebas finales sobre 3c5274c) | 435 / **97 FAIL** / 1 NA | 92 de la primera pasada + las 5 negativas agregadas después (A1h, A1i, A5e, A5f, A5g). De las 97: 94 son comprobaciones de los grupos AUD10 (AUD10A 3/30, B 5/18, C 3/6, D 2/11, E 5/14, F 8/19, G 9/15, H 8/10, I 2/16 en la base: 45/139; en la final 139/139) y 3 son pruebas históricas cuya expectativa cambió por una regla del mandato (INV-R14 B.12, AUD9B.10c y 10f; `CAMBIOS_PRUEBAS_HISTORICAS.md`). El mensaje del commit `f8657b4` dice «las 97 son las negativas nuevas»: es impreciso, el desglose correcto es este. |
| pytest | 93 passed + 1 skipped (281 s) | igual a la línea base |

Total de las suites finales (sin `ronda14_antes`): PASS 1.765 · FAIL 2 (C01, C02) · NOT_RUN 12 · BLOCKED 9 · NO_APLICA 5 · AUSENTE 1;
más pytest 93 + 1 omitida. La lista completa de lo que no es PASS está en `conteos_tercera_pasada.txt`.

### Comparación comprobación por comprobación (`herramientas/compara_pasadas.mjs`)

- `comparacion_segunda_vs_tercera.txt`: ronda6, 7, 8, 9, 12 y 14. 1.239 comprobaciones iguales, **0 con clase distinta**, 1 nueva
  en la tercera (AUD10.A5g). El cambio de R21-NEW-06 no movió ninguna otra comprobación.
- `comparacion_primera_vs_tercera.txt`: todas las suites. 1.775 iguales; 8 con clase distinta, todas FAIL → PASS: son los controles
  históricos de ronda6, 7, 8, 9 y 12 corregidos en `308b17c` (ver 17.4.2 del registro: el control usaba una oferta sin tamaño o un
  dato que la corrección de R21-AUD-02/03 ya no acepta, y se le dio el dato que su nombre dice); 11 solo en la tercera (6 controles
  históricos nuevos y A1h, A1i, A5e, A5f, A5g); 0 solo en la primera (no se perdió ninguna comprobación).

## ronda14 con las pruebas finales (cierre)

Después de la tercera pasada se agregaron 3 comprobaciones a AUD10H por el mutante M47b (`a0c8165`; la app no cambió). `ronda14`
se volvió a correr entera sobre la final y la base: `ronda14_pruebas_finales/` (su LEEME tiene comandos, horas y comparación). Final:
536 comprobaciones, PASS 535 · NO_APLICA 1. Base: PASS 438 · FAIL 97 · NO_APLICA 1. Frente a la tercera pasada: 533 iguales, 0
distintas, 3 nuevas que pasan en las dos. Totales de las suites del navegador sobre la final con las pruebas finales: PASS 1.768 ·
FAIL 2 · NOT_RUN 12 · BLOCKED 9 · NO_APLICA 5 · AUSENTE 1.
