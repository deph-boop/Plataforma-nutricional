# Regresión final de la auditoría 10 (HTML 840442c9…, 1.275.848 bytes)

Todo se corrió en este contenedor (Linux, 4 CPU, Node, Chromium 158.0.8127.36 de Playwright), con datos sintéticos y el servidor del
repositorio sobre SQLite en memoria (no es D1). Nada de esto es una ejecución externa ni nocturna.

| Carpeta / archivo | Qué es | Pruebas | Cuándo (UTC) | Duración |
|---|---|---|---|---|
| `resultado_*.json`, `*.log`, `pytest.log`, `resumen.txt` | **Primera pasada**: TODAS las suites (matriz, ronda3–ronda14, pytest) y `ronda14_antes` (las pruebas nuevas sobre la base 3c5274c) | commit `969a37c` | 2026-12-30 02:12:31 → 02:41:27 | 1.736 s |
| `conteos_primera_pasada.txt` | Conteo por estado de la primera pasada con `herramientas/resume_regresion.mjs` (el `resumen.txt` mostraba «{}» en ronda3–7 porque su contador no leía ese formato; ya está corregido en `regresion_completa.sh`) | — | — | — |
| `segunda_pasada/` | **Segunda pasada**, versión final: ronda6, 7, 8, 9, 12 y 14 con las pruebas corregidas (`CAMBIOS_PRUEBAS_HISTORICAS.md`, sección «Regresión final») y AUD10A con A1h, A1i, A5e y A5f | `969a37c` + cambios sin commit (los del commit siguiente) | 02:42:51 → 02:55:43 | 772 s |
| `segunda_pasada_base/` | Las mismas suites (menos ronda14, que ya está en `ronda14_antes`) sobre la base 3c5274c | ídem | ver su `resumen.txt` | — |

La primera pasada queda tal cual, con sus 10 FAIL (2 de la matriz, C01/C02 del PR #5, y 8 de controles históricos): no se reemplaza por
la segunda.

Comandos:
- `bash qa/fase3/regresion_r14/auditoria_10/herramientas/regresion_completa.sh <salida> <app-base> <worker-base> 3`
- `bash qa/fase3/regresion_r14/auditoria_10/herramientas/segunda_pasada.sh <salida> <app|-> <worker|-> 3 ronda14 ronda12 ronda8 ronda9 ronda7 ronda6`
- `node qa/fase3/regresion_r14/auditoria_10/herramientas/resume_regresion.mjs <carpeta> [suite …]`
