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

### Exportación a la app (manual)
`python3 scripts/export_app_catalogo.py data/nutricion.db data/extracted/catalogo.json app/datos` → 13.097 alimentos,
441 nutrientes extra en 64 partes (8,8 MB en total; la app baja ~1 parte de ≤280 KB por alimento abierto).
No está en el workflow semanal porque requiere las descargas USDA (data/raw/, no versionadas).

### Automatización
- `.github/workflows/precios-odepa.yml`: cada sábado descarga ODEPA del año, regenera `app/datos/odepa.json`
  (últimas 4 semanas, La Araucanía, calidad primera) y hace commit → Cloudflare publica solo. Botón manual: Actions → "Precios ODEPA semanales" → Run workflow.
- Exportación actual: versión 2026-s48, 102 alimentos, 190 precios; 177/190 coinciden ±1% con los cargados a mano en la app v1.4.
