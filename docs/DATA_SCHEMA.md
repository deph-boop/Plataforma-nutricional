# Esquema de datos

Fuente de verdad del esquema: `db/schema.sql` (SQLite, compatible con Cloudflare D1).
Construcción: `scripts/extract_html_data.py` → `scripts/build_db.py` → `data/nutricion.db` (no se versiona; se regenera).

| Tabla | Contenido | Registros (2026-12-03) |
|---|---|---|
| data_sources | Fuentes con licencia y URL | 7 |
| nutrients | Código, nombre, unidad (por 100 g) | 20 |
| foods | Alimentos genéricos y productos (IDs estables `fdc:`, `off:`, `inta:`) | 12.039 |
| food_nutrients | Formato largo; **dato desconocido = fila ausente** | 166.128 |
| products | Código de barras (validado), marca, contenido | 4.903 |
| food_portions | Unidades domésticas en gramos | 1.388 |
| food_external_ids | Códigos externos (ODEPA) | 26 |
| retailers | Cadenas y comercios | 25 |
| price_observations | Precio, cantidad, unidad, merma, fecha, canal, comuna, fuente | 293 |
| recipes / recipe_ingredients / recipe_steps | Recetario | 66 / 415 / 293 |
| recipe_nutrition (vista) | Nutrientes por porción + cobertura de ingredientes | — |

Pendiente (Fase 2+): estados de preparación (crudo/cocido), sucursales, historial de precios por producto,
usuarios/hogares, despensa, planes, listas de compras.
