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

Descarga: https://fdc.nal.usda.gov/download-datasets (archivos en data/raw/, no versionados).
Punto de recuperación: la importación es idempotente; volver a ejecutarla continúa sin duplicar.
