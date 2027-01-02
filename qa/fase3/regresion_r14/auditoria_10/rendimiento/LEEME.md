# Rendimiento (auditoría 10, R21-AUD-18 y R21-NEW-05)

Mediciones, no pruebas: las sondas siempre dan «ok» y su detalle se compara entre versiones. Todo se midió en el Chromium sin
pantalla del contenedor de pruebas; **no en teléfonos** (PENDIENTE EXTERNO). Explicación y tabla completa: `docs/RONDA14_REGISTRO.md`
§17.7.

| Carpeta o archivo | Qué es |
|---|---|
| `corre.sh`, `resume.mjs`, `sonda_r21.mjs` (PX10) | Corre la sonda alternando base `3c5274c` y final, N veces cada una, y saca p50/p95. Se corre desde la raíz del repositorio: `bash qa/fase3/regresion_r14/auditoria_10/rendimiento/corre.sh <base>/app <base>/worker/index.js app <salida> 5` |
| `corrida1_R21-18_antes_de_NEW-05/` | Corrida 1 (2026-12-29) sobre una versión intermedia: mostró la regresión propia R21-NEW-05 |
| `corrida2_final/` | **Corrida 2 sobre el HTML final `a0b37a5e…`** (2026-12-30 04:36:25 → 04:44:21), 5 + 5 alternadas; `resumen.txt` |
| `perfil/sonda_perfil.mjs` (PF10) y `perfil/*.json` | Perfil de CPU de `compatibilidad()` sobre todas las recetas; `perfil/corrida2_final/` = base y final, 2 corridas cada una |
| `sonda_memoria.mjs` (PM10) y `memoria_corrida2_final/` | Memoria del montón de JavaScript tras abrir, tras Explorar y tras guardados y semanas; base y final, 2 corridas cada una |
| `tam_transferido.txt` | Tamaño con gzip y brotli (estimación local con `zlib`, no medición de red) |

Resultado de la corrida 2 (p50, ms): Explorar tras un guardado que no lo afecta 1.411 → 8; tras uno que sí 1.566 → 987; en frío
1.592 → 1.344; semana de 7 integrantes 6.111 → 5.159; abrir 287 → 295. Memoria: unos 5 MB más en la final (+12 %).
