# Estado de importaciones

Datos heredados de la app v1.4 (importados antes de este repositorio; contados el 2026-12-03).

| Fuente | Tipo | Fecha datos | Registros en app | Estado |
|--------|------|-------------|------------------|--------|
| USDA FDC SR Legacy | Nutrición genérica | — | 6.803 | Heredado; re-importación completa pendiente (Fase 2) |
| USDA FDC Foundation Foods | Nutrición genérica | — | 307 | Heredado |
| INTA Chile | Nutrición chilena | — | 26 | Heredado; ampliar |
| Open Food Facts | Productos | — | 4.903 | Heredado; re-importar filtrado Chile |
| ODEPA Precios al Consumidor (CC BY) | Precios Temuco | sem. 45–48 2026 | 190 obs. | Heredado; automatizar |
| Líder / Jumbo web | Precios | 2026-12-03 | 105 obs. | Manual; sin automatización |
| Recetario propio + fotos Unsplash/Wikimedia | Recetas | — | 66 | Heredado |

## Importaciones ejecutadas por scripts

| Fecha | Fuente | Versión | Disponibles | Alimentos nuevos | Valores nutricionales nuevos | Porciones nuevas | Rechazados | Estado | Cómo repetir |
|---|---|---|---|---|---|---|---|---|---|
| 2026-12-03 | USDA SR Legacy (CSV) | 2018-04 | 7.793 | 990 | 515.871 | 14.431 | 0 | Completado (idempotente) | `scripts/import_usda.py … sr 2018-04` |
| 2026-12-03 | USDA Foundation Foods (CSV) | 2026-10-29 | 424 | 117 | 18.313 | 123 | 0 | Completado | `scripts/import_usda.py … ff 2026-10-29` |
| 2026-12-03 | ODEPA Precios al Consumidor (CSV) | 2026, hasta semana 48 (27-nov) | 299.156 filas, 9 regiones | 358 productos (237 enlazados a alimentos) | — | — | 0 | Completado (idempotente) | `scripts/import_odepa.py … --descargar 2026` |

Descarga: https://fdc.nal.usda.gov/download-datasets (archivos en data/raw/, no versionados).
Punto de recuperación: la importación es idempotente; volver a ejecutarla continúa sin duplicar.

| 2026-12-03 | Jumbo, catálogo online (páginas de categoría, schema.org) | lectura del día | 23.335 productos, 20 categorías | — | — | — | 0 (0 sin precio) | Completado: 770 visitas, sin bloqueos | `scripts/import_supermercado.py … --tiendas jumbo` |
| 2026-12-03 | Santa Isabel, catálogo online | lectura del día | 8.957 productos, 13 categorías | — | — | — | 0 | Completado: 237 visitas, sin bloqueos | `scripts/import_supermercado.py … --tiendas santaisabel` |
| 2026-12-14 | Fotos del propietario (ChatGPT), 2 zips + índice CSV | parte 1 (N° 1–135) y parte 2 (N° 136–188) | 186 JPG | 186 recetas con foto nueva (+10 originales = 196) | — | — | 0 (0 hash distinto, 0 ID sin receta, 0 duplicados) | Completado | `scripts/importa_fotos.py <zip> --indice data/fotos/indices/indice_parte_N.csv` |
| 2026-12-21 | Fotos del propietario (ChatGPT), 6 zips + inventario_maestro.csv (lote, archivo, sha256) | 40 lotes, N° 189–1019 (falta el lote 820–859) | 786 JPG | 786 recetas con foto nueva (total 982 de 1.560) | — | — | 0 (0 hash distinto, 0 sin receta, 0 duplicados, 0 fuera del rango de su lote) | Completado | índice armado con id = nombre de archivo (casa:/fit:/rec:, único): data/fotos/indices/indice_2026-12-21.csv; `scripts/importa_fotos.py <carpeta> --indice …` |
| 2026-12-21 | Fotos del propietario (ChatGPT), lote recuperado recetas_820_a_859.zip + inventario (lote, archivo_jpg, id_app, sha256) | N° 820–859 | 40 JPG de 1250×1000 | 40 recetas con foto nueva (total 1.022 de 1.560) | — | — | 0 | Completado | `scripts/importa_fotos.py <carpeta> --indice data/fotos/indices/indice_2026-12-21_820_a_859.csv` |
| 2026-12-21 | Fotos del propietario (ChatGPT), 3 zips recetas_nuevas_* + inventario_archivos.csv (lote, archivo_jpg, sha256) | N° 1020–1459 | 440 JPG | 440 recetas con foto nueva (total 1.462 de 1.560) | — | — | 0 | Completado | `scripts/importa_fotos.py <zip> --indice data/fotos/indices/indice_2026-12-21_1020_a_1459.csv` |
| 2026-12-22 | Fotos del propietario (ChatGPT), 2 zips Mi_alimentacion_fotos_* + inventario_maestro.csv (lote, archivo_jpg, sha256) | N° 1460–1549, 1552–1559 | 98 JPG de 1250×1000 | 98 recetas con foto nueva (total 1.560 de 1.560) | — | — | 0 (0 hash distinto, 0 repetidos, 0 sobrescritas) | Completado | `scripts/importa_fotos.py <zip> --indice data/fotos/indices/indice_2026-12-22_1460_a_1559.csv` |

Supermercados online (2026-12-03): con precio por kilo/litro/unidad de la tienda 21.002 (Jumbo) y 7.907 (Santa Isabel);
en oferta 5.320 / 2.288; con precio tarjeta 772 / 131; agotados 1.565 / 53; sin tamaño 377 / 87.
Exportación: `app/datos/supermercados.json` 32.292 productos, 4,7 MB (≈ 970 KB comprimido). Semanal: miércoles 04:41 UTC
(`.github/workflows/precios-supermercados.yml`). Una primera lectura se detuvo a propósito para agregar el precio por
medida (import_jobs: `interrumpido`) y se repitió completa.

Enlace producto → alimento (2026-12-03, `scripts/match_supermercado.py data/nutricion.db`): 19.296 productos de alimentos
(12.996 de limpieza, belleza, mascotas, etc. se omiten). 1.478 por etiqueta (Open Food Facts, similitud ≥ 0,75 y misma
marca), 1.761 por reglas genéricas (`data/mappings/super_genericos.csv`, 202 reglas), 16.057 sin enlace (NULL).
Solo se enlaza a alimentos con energía conocida (los que la app tiene). Tamaño de packs recalculado en 1.091 productos;
308 con precio por kilo del sitio incoherente con el tamaño (la app no los usa para ordenar).

Fichas de producto (desde 2026-12-04, `scripts/fichas_supermercado.py`): 15.543 fichas distintas por leer
(Jumbo y Santa Isabel comparten). Muestra de 40: 37 con tabla nutricional, 40 con código de barras, 36 con
ingredientes, 35 con porción en gramos, 0 con sellos en la ficha. Ritmo ≈ 14 fichas por minuto. Primera tanda local (2026-12-04, 1,9 h): 1.613 fichas
(1.534 con tabla nutricional, 1 sin ficha); 2.202 productos de la app ya muestran su etiqueta; quedan ≈ 13.930. Avance real:
contar líneas de `data/supermercados/fichas.jsonl`. Tandas: `.github/workflows/fichas-supermercados.yml`.

### Exportación a la app (manual)
`python3 scripts/export_app_catalogo.py data/nutricion.db data/extracted/catalogo.json app/datos` → 13.097 alimentos,
441 nutrientes extra en 64 partes (8,8 MB en total; la app baja ~1 parte de ≤280 KB por alimento abierto).
No está en el workflow semanal porque requiere las descargas USDA (data/raw/, no versionadas).

### Automatización
- `.github/workflows/precios-odepa.yml`: cada sábado descarga ODEPA del año, regenera `app/datos/odepa.json`
  (últimas 4 semanas, La Araucanía, calidad primera) y hace commit → Cloudflare publica solo. Botón manual: Actions → "Precios ODEPA semanales" → Run workflow.
- Exportación actual: versión 2026-s48, 102 alimentos, 190 precios; 177/190 coinciden ±1% con los cargados a mano en la app v1.4.
- 2026-12-22 · QA fase 3, 3.ª ronda: sin importaciones nuevas ni cambios de fuentes (solo lógica de la app y pruebas con datos sintéticos).
- 2026-12-22 · QA fase 3, 4.ª ronda: sin importaciones nuevas ni cambios de fuentes (lógica de la app y pruebas con datos sintéticos).
- 2026-12-23 · QA fase 3, 8.ª ronda: sin importaciones nuevas ni cambios de fuentes. `app/datos/precios_alimento.json` sigue igual (pytest lo regenera y compara); la copia independiente ahora incluye el catálogo y los precios por alimento.
- 2026-12-23 · QA fase 3, 9.ª ronda: sin importaciones nuevas ni cambios de fuentes. Los precios que se guardan desde un producto de tienda ahora conservan el código, los alérgenos y las trazas que publica la ficha (`fichaPrecio`).
- 2026-12-23 · QA fase 3, 7.ª ronda: sin importaciones nuevas ni cambios de fuentes. Los datos incrustados se movieron sin cambios a app/datos/incrustados.js (misma huella 86f0cfb184c7).
- 2026-12-23 · QA fase 3, 6.ª ronda: sin importaciones nuevas ni cambios de fuentes (lógica de la app y pruebas con datos sintéticos)
- 2026-12-23 · QA fase 3, 5.ª ronda: sin importaciones nuevas ni cambios de fuentes (lógica de la app y pruebas con datos sintéticos)
- 2026-12-23 · QA fase 3, 10.ª ronda: sin importaciones nuevas ni cambios de fuentes. Al importar un RESPALDO (archivo de la persona), los pagos y compromisos que la app ya tenía se conservan (unión por id) y lo eliminado no revive.
- 2026-12-24 · QA fase 3, 11.ª ronda: sin importaciones nuevas ni cambios de fuentes. Al importar un RESPALDO de la persona, lo que aquí estaba anulado o eliminado no vuelve a sumar y queda en «Eliminados por revisar».
- 2026-12-24 · QA fase 3, 13.ª ronda: sin importaciones nuevas ni cambios de fuentes; el módulo de datos `app/datos/incrustados.js` no cambió. Observación de datos: «Nectarines, crudo» está en la categoría Bebidas del catálogo (no se corrige en esta ronda).
- 2026-12-24 · QA fase 3, 14.ª ronda: sin importaciones nuevas ni cambios de fuentes; el módulo de datos `app/datos/incrustados.js` no cambió. La procedencia de los alimentos de tabla se verifica contra el catálogo o la fuente «FDC <id>» / INTA (el prefijo `fdc:` del id ya no basta).
- 2026-12-24 · 14.ª ronda, auditoría 2: sin importaciones nuevas; el módulo de datos no cambió. Se recorrieron las 13.097 entradas de `app/datos/catalogo.json` (solo lectura) para buscar alérgenos escondidos; resultado en `qa/fase3/regresion_r14/auditoria_2/barrido_catalogo_*.json`.
- 2026-12-24 · 14.ª ronda, auditoría 3: sin importaciones nuevas; el módulo de datos no cambió. Se leyeron (solo lectura) las 8.194 entradas de tabla de `app/datos/catalogo.json` para medir cuántas cuentan como preparación: 2.542 en 0a9ad58, 3.460 en 934c501 y 3.156 ahora (lista de las 313 que salieron en `qa/fase3/regresion_r14/auditoria_3/tabla_ya_no_preparacion.json`).
- 2026-12-25 · 14.ª ronda, auditoría 4: sin importaciones nuevas; el módulo de datos no cambió. Se leyeron (solo lectura) las 8.194 entradas de tabla de `app/datos/catalogo.json`: «preparación o procesado» 3.156 en 8808d62 y 3.139 ahora (las 17 que salieron, en `qa/fase3/regresion_r14/auditoria_4/tabla_ya_no_preparacion.json`).
- 2026-12-25 · 14.ª ronda, auditoría 5: sin importaciones nuevas; el módulo de datos no cambió. Lectura (solo lectura) de las 8.194 entradas de tabla: «preparación o procesado» 3.139 en 69f92ca y 3.138 ahora (salen 31 carnes fritas o doradas en sartén; entran 17 productos de McDONALD'S y 13 de tocino; lista en `qa/fase3/regresion_r14/auditoria_5/tabla_cambios.json`).
- 2026-12-28 · 14.ª ronda, auditoría 6 (mandato de estabilización): sin importaciones nuevas; el módulo de datos `app/datos/incrustados.js` no cambió y `app/datos/catalogo.json` no cambió. Se clasificaron (solo lectura) las 8.194 entradas de tabla con una regla documentada (registro §14.2): «preparación o procesado» 3.138 → 3.870 (entran 732, salen 0). Lista completa con el motivo de cada entrada: `qa/fase3/regresion_r14/auditoria_6/tabla_clasificacion.json`.
- 2026-12-28 · 14.ª ronda, auditoría 7 (mandato de estabilización definitiva): sin importaciones nuevas; el módulo de datos `app/datos/incrustados.js` no cambió y `app/datos/catalogo.json` no cambió (integridad «ok»). Se clasificaron (solo lectura) las 8.194 entradas de tabla con la regla nueva de formulados (registro §15.3): «preparación o procesado» 3.870 → 3.884 (entran 14, salen 0). Lista completa: `qa/fase3/regresion_r14/auditoria_7/tabla_clasificacion7.json`. Muestra independiente de 120 entradas clasificadas a mano: `muestra_independiente_120.json`.
- 2026-12-29 · 14.ª ronda, auditoría 9 (mandato de estabilización): sin importaciones nuevas; `app/datos/incrustados.js` y `app/datos/catalogo.json` no cambiaron (integridad «ok»; SHA-256 en `RONDA14_REGISTRO.md` §16.8). No se leyó ni se consultó ninguna fuente externa. Solo cambió cómo la app lee los datos que ya tiene: la carga de la tienda conserva ingredientes, trazas y envases inválidos (R20-AUD-09), y el código que la tienda asigna a lo fresco suelto (balanza GS1, PLU) no se toma como envase de fábrica.
- 2026-12-30 · 14.ª ronda, auditoría 10 (mandato de estabilización): sin importaciones nuevas; `app/datos/incrustados.js` y `app/datos/catalogo.json` no cambian (`node scripts/integridad.mjs --verificar` → ok antes de cada commit); recetario, imágenes y fuentes nutricionales intactos (no se reescribió ninguna receta; D-R21-02).
- 2026-12-30 · 14.ª ronda, auditoría 11 (mandato de estabilización): sin importaciones nuevas; `app/datos/incrustados.js` y `app/datos/catalogo.json` no cambian (`node scripts/integridad.mjs --verificar` → "ok": true antes de cada commit). Solo datos sintéticos en las pruebas.
- 2026-12-31 · 14.ª ronda, auditoría 12 (mandato de estabilización): sin importaciones nuevas; `app/datos/incrustados.js` y `app/datos/catalogo.json` no cambian (`node scripts/integridad.mjs --verificar` → "ok": true antes de cada commit). `app/integridad.json` se regeneró solo por la rotación de versión del HTML (r15). Solo datos sintéticos en las pruebas. El recetario real se leyó solo para medir el efecto de R23-AUD-08 (38 recetas pasan de exacto a «≥»), sin cambiarlo.
- 2027-01-02 · 14.ª ronda, auditoría 13 (mandato de estabilización): sin importaciones nuevas; `app/datos/incrustados.js` y `app/datos/catalogo.json` no cambian (`node scripts/integridad.mjs --verificar` → "ok": true antes de cada commit). `app/integridad.json` se regeneró solo por las rotaciones de versión del HTML (r16 y r17). Solo datos sintéticos (`qa24-…`) en las pruebas; ningún D1 de producción.
