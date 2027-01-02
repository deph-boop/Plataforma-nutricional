# Pruebas sin limpiezas artificiales de memoria (auditoría 10, R21-AUD-17)

Qué se probó: si alguna prueba pasa SOLO porque vacía a mano las memorias de la app antes de mirar. Si fuera así, la memoria de la
app guardaría un resultado viejo que la persona sí vería, y la prueba lo ocultaría. Eso lo prohíbe el mandato en R21-AUD-17: «limpiar
memorias para evitar la condición».

Método:
1. Una copia aparte del repositorio (git worktree en el commit `aafe390`, HTML `a0b37a5e…` idéntico al final; `cmp` lo confirma).
2. En las pruebas de esa copia, y solo ahí, cada limpieza manual de memoria se reemplazó por `void 0` (no hace nada):
   249 `COMPRA_MEMO = null`, 134 `SEG_MEMO.clear()` y 7 `ASIG_MEMO = null`, en 78 archivos (lista en
   `limpiezas_memoria/archivos.txt`, diff completo en `limpiezas_memoria/neutralizacion.diff`). La app no se tocó: sus propias
   limpiezas (al guardar, al cambiar de cuenta) siguen funcionando.
3. Se corrieron todas las suites del navegador (matriz y ronda3–ronda14) sobre esa copia. pytest no tiene limpiezas de memoria.
4. Se compara, comprobación por comprobación, con la tercera pasada normal (`regresion_final/tercera_pasada/`).

Resultado (2026-12-30 04:17:02 → 04:36:25, 1.162 s, 3 suites en paralelo; `limpiezas_memoria/resultados/`): las 1.794
comprobaciones de las 13 suites dan **la misma clase** que en la tercera pasada normal, una por una: 0 distintas, 0 que falten, 0
nuevas (`limpiezas_memoria/comparacion_normal_vs_sin_limpiezas.txt`, hecho con `herramientas/compara_pasadas.mjs`). Totales: PASS
1.765 · FAIL 2 (C01, C02) · NOT_RUN 12 · BLOCKED 9 · NO_APLICA 5 · AUSENTE 1, iguales a la normal.

Conclusión: ninguna prueba de la regresión pasa gracias a una limpieza manual de memoria. Las limpiezas que tienen las pruebas son
redundantes con las que hace la app al guardar. Lo que esto NO prueba: no recorre combinaciones que ninguna prueba ejecuta; para
eso están las comparaciones con un cálculo sin memoria de AUD10I (18a–18n).

Quedan 46 apariciones de esas tres limpiezas en 21 archivos que las suites NO ejecutan (ningún ejecutor de suites los carga; se
comprobó con `grep`): 7 diffs o parches de documentación, 2 herramientas en Python (`mutantes.py`, `sin_memorias.py` de la
auditoría 9) y 12 sondas de evidencia que se corren aparte con `sonda.sh`. No se tocaron.

La comprobación se corrió sobre las pruebas de `aafe390`. Las tres comprobaciones agregadas después en AUD10H (17i-ganaA, 17i-ganaB y
17j, por M47b) no tienen ninguna limpieza manual de memoria.

## Archivos

| Archivo | Qué es |
|---|---|
| `archivos.txt` | Los 78 archivos de prueba neutralizados (rutas del repositorio). |
| `neutralizacion.diff` | `git diff` completo de la copia: 337 líneas cambiadas (390 limpiezas → `void 0`); nada fuera de `qa/`. |
| `resultados/` | Resultados crudos de las 13 suites sobre la copia neutralizada, con sus registros y `resumen.txt`. |
| `comparacion_normal_vs_sin_limpiezas.txt` | Comparación comprobación por comprobación con `../regresion_final/tercera_pasada/`. |

Para repetirla: crear un worktree en `aafe390`, aplicar en sus pruebas el `sed` `s/COMPRA_MEMO = null/void 0/g;
s/SEG_MEMO\.clear()/void 0/g; s/ASIG_MEMO = null/void 0/g` sobre los archivos de `archivos.txt`, y desde esa copia correr
`bash qa/fase3/regresion_r14/auditoria_10/herramientas/segunda_pasada.sh <salida> - - 3 ronda14 ronda12 ronda8 ronda13 ronda3
ronda10 ronda9 ronda11 ronda4 ronda7 ronda5 ronda6 matriz`; comparar con `node …/herramientas/compara_pasadas.mjs`.
