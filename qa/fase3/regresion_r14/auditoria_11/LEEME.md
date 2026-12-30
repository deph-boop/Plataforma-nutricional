# Auditoría 11 (R22): evidencia

El mandato es «MANDATO DE ESTABILIZACIÓN — AUDITORÍA 11» (hallazgos R22-AUD-01 … 13).
- Base: `aafe390`; evidencia: `dec25d2`.
- Candidato final: `6b12c20`, HTML `0bb3de5f…` (el de la segunda pasada era `84bb440`, HTML `46a49623…`).
- Registro completo: `docs/RONDA14_REGISTRO.md` §18. Resumen: `docs/QA_FASE_3.md` §20.14.

| Carpeta o archivo | Qué tiene |
|---|---|
| `reproduccion/` | Una sonda por hallazgo sobre `aafe390`, con lo esperado escrito a mano en su encabezado (`sondas/`), y sus salidas (`salidas/*_aafe390.*`). También las sondas de M33a y M91a. Cómo correrlas: `reproduccion/LEEME.md` |
| `corridas/` | Corridas intermedias de los grupos de prueba, conservadas con sus fallos, por ejemplo `h2_primera_solo09_AUD10F_contaminado`. También están `aud11e_*` (R21-AUD-16 en el navegador real: base, candidato y mutante M116), `aud11d_d11c_*` (D11c en la base y el candidato) y `arreglos_regresiones_*` (las tres regresiones propias, después de corregirlas). En `etapa3_sobrevivientes/`: las pruebas B nuevas sobre el candidato, la base y los mutantes, y el diagnóstico de B10p (R22-NEW-09) |
| `regresion_final/primera_pasada/` | Primera regresión completa (commit `601964e`), tal cual: ahí aparecieron R22-NEW-01 … 04 |
| `regresion_final/segunda_pasada/` | Regresión completa sobre el HTML `46a49623…`, más `conteos_por_id.txt` y las comparaciones por ID con la primera pasada y con la tercera de la auditoría 10. Los logs `*_interrumpido_por_reinicio.log` son de las suites que cortó el reinicio del contenedor |
| `regresion_final/tercera_pasada/` | Regresión completa sobre el HTML final `0bb3de5f…`, con `conteos_por_id.txt` y la comparación por ID con la segunda pasada |
| `mutacion/` | `mutantes.py` (los mutantes y los grupos que deben detectarlos), `corre.sh`, `clasifica.mjs`, el resultado final `resultado_mutacion.txt` y la primera corrida `resultado_primera_corrida.txt` (con sus salidas en `salidas/primera_corrida/` y las corridas exploratorias en `salidas/sobrevivientes_exploracion/`) |
| `herramientas/conteo_por_id.mjs` | Lista por ID de todo lo que no es PASS ni FAIL, con tres formas de contar (§18.4) |
| `conteo_por_id_r21_tercera_pasada.txt` | Lo mismo, sobre la tercera pasada de la auditoría 10 |
| `CAMBIOS_PRUEBAS_HISTORICAS.md` + `.diff` | Cada prueba histórica modificada desde `19cc874`, con su motivo. `CAMBIOS_PRUEBAS_ETAPA3.diff`: lo que cambió en las pruebas 35 y 36 después de la segunda pasada |
| `PROMPT_AUDITORIA_INDEPENDIENTE.md` | El texto para la auditoría siguiente |

Para repetir, desde la raíz del repositorio:

```
bash qa/fase3/regresion_r14/auditoria_10/herramientas/regresion_completa.sh <salida> <app de aafe390> <worker de aafe390> 3
node qa/fase3/regresion_r14/auditoria_11/herramientas/conteo_por_id.mjs <salida>
node qa/fase3/regresion_r14/auditoria_10/herramientas/compara_pasadas.mjs <pasada A> <pasada B>
bash qa/fase3/regresion_r14/auditoria_11/mutacion/corre.sh <carpeta temporal> 3
```

`<app de aafe390>`: `git worktree add /tmp/base aafe390`, y luego usar `/tmp/base/app` y `/tmp/base/worker/index.js`.

Solo datos sintéticos. Nada se publicó ni se desplegó.
