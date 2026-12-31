# Auditoría 12 (R23): evidencia

El mandato es «MANDATO DE ESTABILIZACIÓN — AUDITORÍA 12» (hallazgos R23-AUD-01 … 12). El texto completo, tal como llegó, está en
`MANDATO_AUDITORIA_12.txt`.

Versiones:
- versión auditada (el «antes» de esta ronda): código `6b12c20`, evidencia `af77c99`, HTML `0bb3de5f…`;
- base anterior: `aafe390`;
- final: commit `961ea72`, HTML `19d1f961…` (`VERSION_APP` 2026-12-31-r15, `sw.js` ma-2026-12-31-r15);
- punto de restauración: rama `respaldo/antes-auditoria12` (= `af77c99`).

Registro completo: `docs/RONDA14_REGISTRO.md` §19. Resumen: `docs/QA_FASE_3.md` §20.15.

| Carpeta o archivo | Qué tiene |
|---|---|
| `MANDATO_AUDITORIA_12.txt` | El mandato íntegro |
| `reproduccion/sondas/` | Sondas con lo esperado escrito a mano en su encabezado. `r23_01_03.js`: las 23 frases de R23-01/02/03. `r23_A_dif.js` y `r23_D_recetario.js`: el recetario real de 1.560 recetas. `r23_06_ventana_residual.js` y `r23_NEW13_porciones.js`: las sondas de cierre (lo que sigue abierto). `sonda.sh <sonda.js> <app> <salida>` las corre. `m123d_plato_otra_palabra.js`: busca la entrada que separa el mutante M123d (salidas `_final` y `_mutante`) |
| `reproduccion/salidas/` | Salidas de las sondas: `*_base` = `aafe390`, `*_cand` y `*_candidato_6b12c20` = `6b12c20`, `*_final` o `*_bloqueX` = el arreglo. `m91a_misma_semana_a12_*` y `m109d_sello_huerfano_a12_*`: las sondas de equivalencia de la auditoría 11, vueltas a correr sobre el HTML final y sobre los mutantes M91a y M109d |
| `corridas/` | Cada grupo de prueba nuevo (`aud12a` … `aud12f`) corrido sobre `6b12c20` (`*_candidato_6b12c20.*`, ANTES de corregir) y sobre el arreglo. También las primeras versiones que fallaron por errores del montaje (`*_primera_*`), los refuerzos de R23-AUD-11 (`refuerzos_*`), las pruebas históricas cambiadas (`historicas_cambiadas_*`), la ronda14 de los Bloques A–D y C5f (`aud12c_c5f_*`) |
| `corridas/aud12c_c5f_*` | C5f (R23-AUD-05 con los montos del mandato), escrita al cerrar: `6b12c20` 2/7, final 7/7. No está en las cuentas de la regresión |
| `corridas/version_sw/` | R23-AUD-12: SW-R7, VER-R12, SWR-R22 y SWR-R23 con la versión r15, con hashes (`sw_hashes.txt`). Incluye la primera corrida de SWR-R23 que se colgó 600 s (R23-NEW-12), las 7 siguientes y SWR-R23 sobre `6b12c20` (1/7) |
| `CAMBIOS_PRUEBAS_HISTORICAS.md` + `cambios_pruebas/*.diff` | Cada prueba histórica cambiada (contrato), con la entrada original conservada como negativa, y los refuerzos de R23-AUD-11 (el diff solo agrega líneas) |
| `herramientas/conteo_por_id.mjs` | Clasificación POR COMPROBACIÓN (clase explícita, prefijo del detalle, ok, estado del grupo). `--prueba` corre el fixture mixto |
| `reconciliacion/` | El conteo por ID de la tercera pasada de la auditoría 11 (13 NOT_RUN y 8 BLOCKED, 1.873), con la versión anterior del conteo al lado |
| `regresion_final/primera_pasada/` | Regresión completa sobre el HTML final, con `conteos_por_id.txt`, la comparación por ID con la tercera pasada de la auditoría 11 (`comparacion_a11_tercera_vs_a12_primera.txt`), las 7 comprobaciones que solo cambiaron de texto (`comparacion_textos_cambiados.txt`) y `6b12c20` hoy frente a `6b12c20` en la auditoría 11 (`comparacion_6b12c20_a11_vs_hoy.txt`). `pytest.log` es la primera corrida (90/3, R23-NEW-14) y `pytest_tras_R23-NEW-14.log` la de después (93 + 1 omitida) |
| `mutacion/` | `mutantes.py` (52 históricos, 7 de ellos adaptados al texto nuevo; 32 nuevos M123–M130; y 2 combinados M126f y M126g, agregados después de la primera corrida), `corre.sh` y tres corridas conservadas: `resultado_mutacion.txt` (PRIMERA, 84 mutantes, tal como salió), `resultado_mutacion_segunda_corrida.txt` (11 sobrevivientes + 2 combinados, con A2d, B1k y B1l) y `resultado_mutacion_tercera_corrida.txt` (5, con A2e, D6h, D6i y D6j); cada una con su `*_salida_completa.txt`. En las salidas completas de la segunda y la tercera, clasifica.mjs lista como «ERROR_EJECUCION sin resultado» los mutantes que el filtro no corrió. `salidas/primera_corrida/` (los 11 sobrevivientes), `salidas/segunda_corrida/` y `salidas/tercera_corrida/`: los JSON por mutante |
| `corridas/aud12ab_tras_mutacion_*`, `corridas/aud12ad_tras_mutacion2_*` | Las pruebas escritas por los sobrevivientes (A2d, B1k, B1l; luego A2e, D6h, D6i, D6j), en el final y en `6b12c20`. `aud12ad_tras_mutacion2_final_intento1_D6h_sintaxis.*`: el primer intento, con D6h mal escrita (error de sintaxis en la prueba), conservado. No están en las cuentas de la regresión |
| `rendimiento/` | `corre.sh` y `resume.mjs` (la sonda PX10 de la auditoría 10: 1.560 recetas, hogares de 1, 4 y 7 integrantes; p50, p90 y p95). `corrida/`: 5 corridas alternadas de cada versión (19:40:43–19:48:08 UTC), con `resumen.txt` y `resumen.json`. `corrida_interrumpida_reinicio/`: la primera, cortada en final_4 por un reinicio del contenedor, conservada sin resumir |
| `PROMPT_AUDITORIA_INDEPENDIENTE.md` | El texto para la auditoría siguiente |

Para repetir, desde la raíz del repositorio (`<app de 6b12c20>`: `git worktree add /tmp/c6b 6b12c20`, y luego `/tmp/c6b/app` y
`/tmp/c6b/worker/index.js`):

```
bash qa/fase3/regresion_r14/auditoria_10/herramientas/regresion_completa.sh <salida> <app de 6b12c20> <worker de 6b12c20> 3
node qa/fase3/regresion_r14/auditoria_12/herramientas/conteo_por_id.mjs <salida>
node qa/fase3/regresion_r14/auditoria_10/herramientas/compara_pasadas.mjs <pasada A> <pasada B>
bash qa/fase3/regresion_r14/auditoria_12/mutacion/corre.sh <carpeta temporal> 3
bash qa/fase3/regresion_r14/auditoria_12/rendimiento/corre.sh <app de 6b12c20> <worker de 6b12c20> app <salida> 5
node qa/fase3/ronda14.mjs --solo=AUD12A-R23 --app=<app> --worker=<worker> --salida=<json>   # un grupo
```

Solo datos sintéticos. Nada se publicó ni se desplegó. El servidor de las pruebas es el `worker/` del repositorio sobre SQLite en
memoria; no es D1.
