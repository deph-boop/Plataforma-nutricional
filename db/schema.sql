-- Esquema inicial (Fase 1). Compatible con SQLite y Cloudflare D1.
-- Valores nutricionales por 100 g de parte comestible. Nutriente desconocido = fila ausente (NULL), nunca 0.
PRAGMA foreign_keys = ON;

CREATE TABLE data_sources (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, license TEXT, url TEXT
);

CREATE TABLE nutrients (
  code TEXT PRIMARY KEY,
  name_es TEXT NOT NULL,
  unit TEXT NOT NULL,
  usda_number TEXT UNIQUE,         -- número de nutriente USDA (p. ej. 208 = energía kcal)
  name_en TEXT,
  grp TEXT                         -- energia | macro | vitamina | mineral | acido_graso | aminoacido | otro
);

CREATE TABLE foods (
  id TEXT PRIMARY KEY,               -- estable: fdc:123, off:780..., inta:slug
  name TEXT NOT NULL,                -- nombre en español de Chile
  name_original TEXT,
  category TEXT NOT NULL,
  subcategory TEXT,
  list_kind TEXT NOT NULL CHECK (list_kind IN ('basico','supermercado')),
  source_id TEXT NOT NULL REFERENCES data_sources(id),
  source_ref TEXT,
  is_product INTEGER NOT NULL DEFAULT 0,
  us_product INTEGER NOT NULL DEFAULT 0,
  label_incomplete INTEGER NOT NULL DEFAULT 0,
  note TEXT,
  review_status TEXT NOT NULL DEFAULT 'heredado',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_foods_category ON foods(category, subcategory);
CREATE INDEX idx_foods_name ON foods(name);

CREATE TABLE food_nutrients (
  food_id TEXT NOT NULL REFERENCES foods(id),
  nutrient_code TEXT NOT NULL REFERENCES nutrients(code),
  amount REAL NOT NULL,
  value_kind TEXT NOT NULL DEFAULT 'fuente',   -- fuente | calculado | estimado | trazas
  PRIMARY KEY (food_id, nutrient_code)
);

CREATE TABLE products (
  food_id TEXT PRIMARY KEY REFERENCES foods(id),
  barcode TEXT,
  barcode_valid INTEGER NOT NULL DEFAULT 0,
  brand TEXT,
  quantity_text TEXT
);
CREATE INDEX idx_products_barcode ON products(barcode);

CREATE TABLE food_portions (
  food_id TEXT NOT NULL REFERENCES foods(id),
  unit_name TEXT NOT NULL,          -- etiqueta original de la fuente (USDA en inglés)
  grams REAL NOT NULL CHECK (grams > 0),
  unit_name_es TEXT,                -- etiqueta en español para mostrar
  PRIMARY KEY (food_id, unit_name)
);

CREATE TABLE food_external_ids (
  food_id TEXT NOT NULL, system TEXT NOT NULL, code TEXT NOT NULL,
  PRIMARY KEY (system, code)
);

CREATE TABLE retailers (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE price_observations (
  id INTEGER PRIMARY KEY,
  food_id TEXT NOT NULL REFERENCES foods(id),
  retailer_id INTEGER NOT NULL REFERENCES retailers(id),
  price_clp INTEGER NOT NULL CHECK (price_clp > 0),
  quantity REAL NOT NULL CHECK (quantity > 0),   -- precio corresponde a esta cantidad de `unit`
  unit TEXT NOT NULL,
  waste_pct REAL NOT NULL DEFAULT 0,
  price_min INTEGER, price_max INTEGER,
  description TEXT,
  observed_date TEXT NOT NULL,
  period TEXT,
  channel TEXT NOT NULL CHECK (channel IN ('online','presencial')),
  region TEXT, commune TEXT,
  source_id TEXT NOT NULL REFERENCES data_sources(id)
);
CREATE INDEX idx_prices_food ON price_observations(food_id, observed_date);

CREATE TABLE recipes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  meal_type TEXT NOT NULL,
  cuisine TEXT,
  servings REAL NOT NULL CHECK (servings > 0),
  prep_min INTEGER, cook_min INTEGER,
  note TEXT,
  image_path TEXT, image_author TEXT, image_license TEXT, image_url TEXT,
  source_id TEXT REFERENCES data_sources(id),
  review_status TEXT NOT NULL DEFAULT 'heredado'
);

CREATE TABLE recipe_ingredients (
  recipe_id TEXT NOT NULL REFERENCES recipes(id),
  position INTEGER NOT NULL,
  food_id TEXT NOT NULL REFERENCES foods(id),
  grams REAL NOT NULL CHECK (grams > 0),
  PRIMARY KEY (recipe_id, position)
);

CREATE TABLE recipe_steps (
  recipe_id TEXT NOT NULL REFERENCES recipes(id),
  position INTEGER NOT NULL,
  text TEXT NOT NULL,
  PRIMARY KEY (recipe_id, position)
);

-- Nutrición de receta calculada desde ingredientes, con cobertura (cuántos ingredientes tienen el dato).
CREATE VIEW recipe_nutrition AS
SELECT ri.recipe_id, fn.nutrient_code,
       SUM(fn.amount * ri.grams / 100.0) / r.servings AS amount_per_serving,
       COUNT(fn.food_id) AS ingredients_with_value,
       (SELECT COUNT(*) FROM recipe_ingredients x WHERE x.recipe_id = ri.recipe_id) AS ingredients_total
FROM recipe_ingredients ri
JOIN recipes r ON r.id = ri.recipe_id
LEFT JOIN food_nutrients fn ON fn.food_id = ri.food_id
WHERE fn.nutrient_code IS NOT NULL
GROUP BY ri.recipe_id, fn.nutrient_code;

-- Registro de cada importación (trazabilidad y punto de recuperación).
CREATE TABLE import_jobs (
  id INTEGER PRIMARY KEY,
  source_id TEXT NOT NULL REFERENCES data_sources(id),
  dataset_version TEXT,
  started_at TEXT NOT NULL DEFAULT (datetime('now')),
  finished_at TEXT,
  status TEXT NOT NULL DEFAULT 'en_ejecucion',
  records_available INTEGER, records_processed INTEGER,
  foods_inserted INTEGER, nutrients_inserted INTEGER, portions_inserted INTEGER,
  records_rejected INTEGER, notes TEXT
);

-- ODEPA Precios al Consumidor (CC BY). Datos semanales tal como los publica ODEPA.
CREATE TABLE odepa_products (
  id INTEGER PRIMARY KEY,
  producto TEXT NOT NULL,            -- nombre ODEPA original (puede venir "Producto|Variedad|Calidad")
  grupo TEXT,
  unidad TEXT NOT NULL,              -- p. ej. "$/kilo", "$/unidad"
  food_id TEXT REFERENCES foods(id), -- NULL = sin enlace (no se inventan coincidencias)
  map_method TEXT,
  UNIQUE (producto, unidad)
);
CREATE TABLE odepa_prices (
  product_id INTEGER NOT NULL REFERENCES odepa_products(id),
  anio INTEGER NOT NULL, semana INTEGER NOT NULL,
  fecha_inicio TEXT NOT NULL, fecha_termino TEXT NOT NULL,
  region_id INTEGER NOT NULL, region TEXT NOT NULL,
  sector TEXT NOT NULL, tipo_punto TEXT NOT NULL,
  precio_min REAL, precio_max REAL, precio_prom REAL NOT NULL,
  PRIMARY KEY (product_id, anio, semana, region_id, sector, tipo_punto)
) WITHOUT ROWID;
CREATE INDEX idx_odepa_region_fecha ON odepa_prices(region_id, fecha_termino);

-- Último precio semanal disponible por producto, región, sector y tipo de punto.
CREATE VIEW odepa_latest AS
SELECT p.*, op.producto, op.unidad, op.food_id
FROM odepa_prices p
JOIN odepa_products op ON op.id = p.product_id
WHERE p.fecha_termino = (SELECT MAX(x.fecha_termino) FROM odepa_prices x
                         WHERE x.product_id = p.product_id AND x.region_id = p.region_id
                           AND x.sector = p.sector AND x.tipo_punto = p.tipo_punto);

-- Catálogo online de supermercados con permiso del propietario (Jumbo, Santa Isabel; ver docs/SOURCES.md).
-- Se leen las páginas públicas de categoría (datos schema.org que el sitio publica), respetando robots.txt.
-- Precios ONLINE del sitio (sin tienda elegida): no se atribuyen a Temuco.
CREATE TABLE retailer_products (
  id INTEGER PRIMARY KEY,
  retailer_id INTEGER NOT NULL REFERENCES retailers(id),
  url TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  brand TEXT,
  category TEXT,                     -- categoría principal del sitio (slug)
  size_qty REAL, size_unit TEXT,     -- tamaño leído del nombre (g, ml, un); NULL si no se ve
  food_id TEXT REFERENCES foods(id), -- enlace a un alimento; NULL = sin enlace (no se inventa)
  food_match TEXT,                   -- cómo se enlazó: 'etiqueta' (mismo producto en Open Food Facts) o 'generico' (regla curada)
  food_score REAL,                   -- similitud del enlace por etiqueta (0–1); NULL en los genéricos
  first_seen TEXT NOT NULL,
  last_seen TEXT NOT NULL
);
CREATE INDEX idx_retailer_products_store ON retailer_products(retailer_id, last_seen);
-- Ficha de cada producto (scripts/fichas_supermercado.py): código de barras y etiqueta nutricional publicada por el sitio
CREATE TABLE IF NOT EXISTS retailer_labels (
  product_id INTEGER PRIMARY KEY REFERENCES retailer_products(id),
  gtin TEXT, sku TEXT,               -- código de barras (EAN) y código interno del sitio
  ingredients TEXT, portion_text TEXT, portion_g REAL, portions_per_pack REAL,
  net_content TEXT, origin_country TEXT, warnings TEXT,   -- warnings: sellos "ALTO EN …" si la ficha los trae
  label_date TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS retailer_label_nutrients (
  product_id INTEGER NOT NULL REFERENCES retailer_products(id),
  nutrient_code TEXT NOT NULL,       -- carbohydrate_available = hidratos "disponibles" de la etiqueta chilena
  per_100 REAL, per_portion REAL,    -- por 100 g/ml y por porción, tal como la etiqueta; NULL = sin dato
  PRIMARY KEY (product_id, nutrient_code)) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS idx_retailer_labels_gtin ON retailer_labels(gtin);
CREATE TABLE retailer_prices (
  product_id INTEGER NOT NULL REFERENCES retailer_products(id),
  observed_date TEXT NOT NULL,
  price_clp INTEGER NOT NULL CHECK (price_clp > 0),   -- precio de venta mostrado
  list_price_clp INTEGER,            -- precio normal tachado (hay oferta) o NULL
  card_price_clp INTEGER,            -- precio con tarjeta de la tienda o NULL
  in_stock INTEGER,                  -- 1 disponible, 0 agotado, NULL desconocido
  unit_price_clp INTEGER,            -- precio por medida que muestra la tienda ("$2.050 x kg") o NULL
  unit_price_per TEXT,               -- 'kg', 'l' o 'un'
  PRIMARY KEY (product_id, observed_date)
) WITHOUT ROWID;
