# Esquema de datos

Fuente de verdad del esquema: `db/schema.sql` (SQLite, compatible con Cloudflare D1).
Construcción: `scripts/extract_html_data.py` → `scripts/build_db.py` → `data/nutricion.db` (no se versiona; se regenera).

| Tabla | Contenido | Registros (2026-12-03) |
|---|---|---|
| data_sources | Fuentes con licencia y URL | 7 |
| nutrients | Código, nombre es/en, unidad, número USDA, grupo | 461 |
| foods | Alimentos genéricos y productos (IDs estables `fdc:`, `off:`, `inta:`) | 13.146 |
| food_nutrients | Formato largo; **dato desconocido = fila ausente** | 700.312 |
| products | Código de barras (validado), marca, contenido | 4.903 |
| food_portions | Unidades domésticas en gramos (etiqueta original + `unit_name_es`) | 15.942 |
| food_external_ids | Códigos externos (ODEPA) | 26 |
| retailers | Cadenas y comercios | 25 |
| price_observations | Precio, cantidad, unidad, merma, fecha, canal, comuna, fuente | 293 |
| recipes / recipe_ingredients / recipe_steps | Recetario | 66 / 415 / 293 |
| retailer_labels / retailer_label_nutrients | Ficha de producto: EAN, porción, ingredientes, origen; tabla nutricional por 100 g/ml y por porción (`carbohydrate_available` = hidratos disponibles) | `data/supermercados/fichas.jsonl` |
| retailer_products | Catálogo online de Jumbo / Santa Isabel: URL, nombre, marca, categoría, tamaño, enlace opcional a `foods` (`food_match`: etiqueta / generico; `food_score`: similitud) | ver IMPORT_STATUS |
| retailer_prices | Precio por producto y día: venta, normal (si hay oferta), con tarjeta, disponibilidad, precio por kg/l/un de la tienda | ver IMPORT_STATUS |
| import_jobs | Registro de cada importación (fuente, versión, conteos, estado) | 2 |
| recipe_nutrition (vista) | Nutrientes por porción + cobertura de ingredientes | — |

Pendiente (Fase 2+): estados de preparación (crudo/cocido), sucursales, historial de precios por producto,
usuarios/hogares, despensa, planes, listas de compras.
