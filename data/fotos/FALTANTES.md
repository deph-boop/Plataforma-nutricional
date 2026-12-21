# Fotos que faltan

Generado por `scripts/fotos_faltantes.py` desde la app (no editar a mano). Se actualiza solo cada vez que se importan fotos.
- Lista (N°, ID, nombre original, categoría, estado, archivo): [faltantes.csv](faltantes.csv) — enlace directo: https://raw.githubusercontent.com/deph-boop/Plataforma-nutricional/main/data/fotos/faltantes.csv
- La misma lista con el prompt de cada receta: [faltantes_prompts.csv](faltantes_prompts.csv)

| | Recetas |
|---|---|
| Total del recetario | 1560 |
| Con foto propia en la app | 982 |
| **Faltan** | **578** |
| — por recuperar (N° antes del último entregado, 1019: ya generadas, no llegaron) | 40 · N° 820–859 |
| — por generar | 538 · N° 1020–1549, 1552–1559 |

## Cómo entregar las fotos
- Una foto por receta de esta lista; **solo estas** (las demás ya están en la app).
- Nombre del archivo = columna `archivo_jpg` (así se asocia sola a su receta). JPG.
- Formato 5:4 horizontal. Tamaño recomendado **1250 × 1000 px** (mínimo 1000 × 800): la app las guarda a 1000 × 800.
- En el zip, un `inventario_maestro.csv` con `lote,archivo,sha256` (como el del 2026-12-21).
- Si una receta de la lista ya tiene foto generada en ChatGPT, se recupera esa (estado `recuperar`) en vez de generar otra.
