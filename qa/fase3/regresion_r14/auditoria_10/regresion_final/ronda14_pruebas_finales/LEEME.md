# ronda14 completa con las pruebas finales (cierre de la auditoría 10)

Por qué existe: la tercera pasada (`../tercera_pasada/`) se corrió con las pruebas de `aafe390`. Después se agregaron tres
comprobaciones a AUD10H (17i-ganaA, 17i-ganaB y 17j, por el mutante M47b; commit `a0c8165`). La app no cambió. Para que ninguna
prueba quede contada sin haberse ejecutado en una corrida completa, se volvió a correr `ronda14` entera sobre el HTML final y sobre la
base, con esas pruebas.

| Corrida | HTML | Comando | Inicio → fin (UTC) | Duración | Resultado |
|---|---|---|---|---|---|
| ronda14 (final) | `a0b37a5e…` (igual al inicio y al final) | `node qa/fase3/ronda14.mjs --salida=…/resultado_ronda14.json` | 2026-12-30 04:47:00 → 04:59:37 | 757 s | 536 comprobaciones: PASS 535 · NO_APLICA 1 (AUD2.4g, D14-02, el de siempre) |
| ronda14_antes (base `3c5274c`) | `13e8e3a2…` | `node qa/fase3/ronda14.mjs --app=<base>/app --worker=<base>/worker/index.js --salida=…/resultado_ronda14_antes.json` | 04:47:00 → 04:59:54 | 774 s | 536: PASS 438 · FAIL 97 · NO_APLICA 1 |

Las dos corrieron a la vez (2 procesos), sin otra carga.

Comparación comprobación por comprobación con la tercera pasada (`comparacion_con_tercera_pasada.txt`, con
`herramientas/compara_pasadas.mjs`): en las dos suites, 533 iguales, 0 con otra clase, 0 que falten y 3 nuevas (17i-ganaA, 17i-ganaB y
17j). Las 3 nuevas pasan en la final y también en la base: protegen una garantía de la auditoría 9 que la base ya cumplía; no son
negativas de un R21. Los 97 FAIL de la base son los mismos de la tercera pasada (94 negativas de AUD10 + 3 pruebas históricas cuya
expectativa cambió por el mandato, ver `../LEEME.md`).

Archivos: `resultado_ronda14.json`, `resultado_ronda14_antes.json`, `ronda14.log`, `ronda14_antes.log`, `resumen.txt`,
`sha_inicio.txt`, `commit_pruebas.txt`.
