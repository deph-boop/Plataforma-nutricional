# Cambios

## 2026-12-03
- Memoria del proyecto (CLAUDE.md, docs/) y MASTER_SPEC.md.
- App v1.4 subida, respaldada y auditada (docs/AUDITORIA.md).
- Perfil por defecto neutralizado en el HTML.
- Fase 1: `db/schema.sql`, `scripts/build_db.py`, 38 fotos extraídas a `data/images/recetas/`, 13 pruebas.
- App publicada en Cloudflare (Workers, despliegue automático desde GitHub).
- Fase 2: importador USDA (scripts/import_usda.py): +1.107 alimentos, +534.184 valores, 461 nutrientes.
- Precios ODEPA automatizados (importador, exportador a la app, workflow semanal). Revisión robots.txt de supermercados.
- Traductor USDA→español (893 completos, 214 parciales) y 14.554 medidas caseras en español.
- App conectada a la base: `app/datos/catalogo.json` (13.097 alimentos) y sección "Todos los nutrientes" que carga
  por partes `app/datos/nutrientes/` (scripts/export_app_catalogo.py). Marca "traducción parcial" en el buscador.
- Supermercado online: catálogo completo de Jumbo y Santa Isabel (32.292 productos), actualización semanal.
- Revisión de términos de Jumbo, Santa Isabel y Tottus (docs/SOURCES.md).
- Nueva pantalla "Boleta": precios pagados desde el texto de la boleta, con revisión antes de guardar.
- Fichas de producto Jumbo/Santa Isabel: código de barras y tabla nutricional de la etiqueta (lectura nocturna por
  tandas); la app las muestra y permite agregar el producto con su etiqueta a "mis alimentos". Enlace exacto por código.
- Supermercado: 3.239 productos enlazados con su nutrición (etiqueta o alimento genérico aprox.); filtro "Solo con
  nutrición", orden "Más proteína por $", "Agregar a mis alimentos". Tamaño de packs corregido; precio por kilo dudoso marcado.
- Corregido: un nutriente sin dato ya no se suma como 0. Totales marcados "≥" y fichas con "sin dato".

## 2026-12-04 (Fase 3)
- Navegación del spec: Inicio · Mi semana · Recetas · Compras · Despensa · Mi perfil; menú secundario en Mi perfil.
- Bienvenida "una pregunta por pantalla" con progreso, Atrás, Omitir, ✕ (terminar después) y resumen editable.
- Despensa (manual) y pantalla de Inicio. Comida "Once" y 28 artefactos de cocina. Reserva del presupuesto configurable.
- Estilo visual: tarjetas de receta con foto, buscador y orden; recetario en tarjetas; modo claro/oscuro; transiciones.
- Planificador automático de la semana (5 modos), "cambiar esta receta" con sugerencias, 📌 fijar, ♻ sobras,
  filtro "Compatibles conmigo" en Recetas y precio online de referencia (mediana Jumbo/Santa Isabel).
- Corregido: la nutrición del día en Mi semana se calcula por persona (antes sumaba todo el hogar).
- Compras por pasillo con total vs presupuesto; no pide lo que ya está en la despensa; "Comprado" lo pasa a la despensa;
  en la receta, "Descontar los ingredientes de mi despensa".
- ❤️ Favoritas (filtro y preferencia leve en el planificador) y "¿Qué puedo cocinar con lo que tengo?" en Despensa.
- Pruebas automáticas en GitHub en cada cambio (workflow "Pruebas").
- Recetario 3.1: 94 recetas propias nuevas (32 almuerzos, 27 cenas, 15 desayunos, 14 colaciones, 6 post-entreno;
  chilenas y caseras), redactadas con ayuda de IA y marcadas "📝 Propuesta, pendiente de revisión" (§16), con botón
  "La cociné y está bien" y filtro "Propuestas". Total: 160 recetas. Script `scripts/agrega_recetas_propias.py`.
- Corregido: la berenjena estaba en la categoría "Huevos" (el filtro vegano la descartaba); ahora es "Verduras".
- Ficha de receta completa: dificultad, equipamiento y alérgenos deducidos; categorías en el recetario; modo cocina
  paso a paso (pantalla encendida) con temporizador cuando un paso dice "N minutos"; compartir receta.
- Estadísticas (Mi semana → Estadísticas): calorías por día vs meta, promedios, fibra, sodio (OMS), reparto de macros,
  verduras y frutas (OMS 400 g), legumbres y pescado (Guías Alimentarias de Chile), vitaminas y minerales vs Valor
  Diario (FDA, orientativo), alimentos más usados, costo, proteína y calorías por cada $1.000, gas y luz estimados.
- Libros de recetas propios (crear, renombrar, borrar, agregar recetas) y filtro por libro.
- Bienvenida completa (16 pantallas): tipo de comida (vibe), objetivo, no me gusta, qué hay en casa y organización;
  avisa incompatibilidades y al terminar arma la semana.
- Costo de cocinar con gas y luz (§30): tarifa, precio del gas y potencias los escribe la persona; estimación por receta
  y por semana. Nada inventado: si falta un dato, no se calcula.
- Planificador: aprovecha ingredientes entre recetas (menos productos distintos que comprar).
- Recetario 3.2: 69 recetas propias más (163 propuestas en total, 229 recetas). Marcadas pendientes de revisión.
- Panel "Estado de los datos" (Mi perfil): catálogo por fuente, fechas de precios, recetario y datos del equipo.
- Logros y racha en Inicio (solo con acciones reales de la persona).
- Compras: compartir la lista (menú del teléfono o copiar) e imprimir.
- ¿Qué puedo cocinar?: grupos "tengo todo / falta 1 / faltan 2–3 / compra adicional" y orden por costo extra,
  vencimiento, tiempo o proteína.
- Recetario: categorías económicas (tercio más barato por porción), sopas y cremas, ensaladas, pescados, legumbres,
  5 ingredientes o menos, sin cocción e internacionales; la ficha muestra el estilo de cocina.
- Recetario 3.3: 51 recetas propias más (peruanas, mexicanas, árabes, italianas, asiáticas, indias, mediterráneas y
  chilenas): 280 recetas, 214 propuestas pendientes de revisión. Se descartaron 20 borradores por parecerse a recetas existentes.

