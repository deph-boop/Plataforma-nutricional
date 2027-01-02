# Fuentes de datos

| Fuente | Tipo | Licencia / condiciones | Método | Estado (2026-12-03) |
|--------|------|------------------------|--------|--------|
| USDA FoodData Central SR Legacy 2018-04 | Nutrición | Dominio público (EE.UU.) | CSV masivo, `scripts/import_usda.py` | **Integrado** (7.793 alimentos) |
| USDA Foundation Foods 2026-10-29 | Nutrición | Dominio público | CSV masivo, `scripts/import_usda.py` | **Integrado** (424 alimentos) |
| ODEPA Precios al Consumidor (datos.odepa.gob.cl) | Precios semanales por región, sector y tipo de comercio | CC BY (citar ODEPA) | CSV anual vía API CKAN, `scripts/import_odepa.py` | **Integrado y automatizado** (GitHub Actions, sábados) |
| Open Food Facts | Productos / etiquetas | ODbL (datos), CC BY-SA (imágenes) | Dump masivo | Heredado (4.903); re-importación pendiente |
| INTA / BDNAC Chile | Nutrición chilena | Por investigar | — | Heredado (26); por investigar |

## Supermercados: precios por producto

Revisión de `robots.txt` (reglas públicas que cada sitio fija para programas automáticos), 2026-12-03.
No se evaden bloqueos ni controles (MASTER_SPEC §7).

| Supermercado | Resultado | Decisión |
|---|---|---|
| **Líder** (lider.cl) | `Disallow: /search*`, `/catalogo/product*`, `/catalogo/category*` → prohíbe recorrer productos y categorías con programas | **No se automatiza.** Vías permitidas: precios ingresados por el usuario, **boleta (implementado: texto de la boleta, 2026-12-03)**, importación CSV ("Pegar lista"), solicitar acceso a Walmart Chile |
| **Unimarc** (unimarc.cl) | Responde 403 (bloquea acceso automatizado) | **No se automatiza.** Mismas vías alternativas |
| **Jumbo** (jumbo.cl) | Bloquea parámetros de filtros/búsqueda; fichas de producto no bloqueadas. T&C (Cencosud Retail, act. 03-08-2026): sin cláusula sobre acceso automatizado ni propiedad intelectual; precios "exclusivos y vigentes para la Plataforma", no necesariamente en tiendas físicas | **Posible con condiciones, requiere autorización del propietario** (ver abajo). Hoy: boleta / ingreso manual |
| **Santa Isabel** (santaisabel.cl) | Bloquea `/api/`; `Crawl-delay: 1`. T&C (Cencosud Retail, act. 09-12-2025): mismo texto que Jumbo, sin cláusula sobre acceso automatizado | **Posible con condiciones, requiere autorización del propietario** (ver abajo). Nunca `/api/` |
| **Tottus** (tottus.cl) | robots.txt bloquea solo carro/cuenta. T&C §11 Propiedad intelectual: las "compilaciones de datos" son de Tottus y ningún producto "puede ser reproducido, duplicado, copiado… o explotado para ningún fin… sin el consentimiento escrito y previo de Tottus"; §6: precios dependen de la ciudad de entrega | **No se automatiza** sin permiso escrito de Tottus. Vías: boleta / ingreso manual / pedir permiso |

Revisión de términos y condiciones: 2026-12-03 (páginas oficiales `…/informaciones-legales/terminos-y-condiciones`
de Jumbo y Santa Isabel; `…/tottus-cl/content/terminos-y-condiciones`). No es asesoría legal.

**Jumbo / Santa Isabel — autorizado por el propietario (2026-12-03), catálogo completo.** Primero se propuso una
lista corta (~100 productos); el propietario pidió "la mayor cantidad de productos posibles". Cómo se lee
(`scripts/import_supermercado.py`):
- Solo páginas públicas de **categoría** (`/despensa`, `/despensa?page=2`…) descubiertas desde el sitemap y el menú;
  de cada una se toman los datos schema.org (JSON-LD `ItemList`) que el sitio publica para buscadores, más el texto de
  la ficha "$1.025 x 500 g" / "$2.050 x kg". 40 productos por visita → pocas visitas (no se abre cada producto).
- Nunca búsqueda (`busqueda?ft=`), filtros (`map=`, `ps=`, `sc=`) ni `/api/`; se verifica cada URL contra robots.txt.
- ≥ 2 s entre visitas (o el Crawl-delay del sitio); una vez por semana, de madrugada; programa identificado
  ("PlataformaNutricional-precios/1.0", sin datos personales).
- Se detiene si el sitio responde 403/429/503 o deja de entregar los datos (captcha, login, cambio del sitio).
- Precios **online** del sitio sin tienda elegida (no atribuidos a Temuco), con fecha y URL de cada producto.
- Si cambian los términos o Cencosud lo pide, se detiene. Alternativa más formal: pedir permiso escrito a Cencosud.

**Fichas de producto — pedido del propietario (2026-12-04).** Para aprovechar las tablas nutricionales en recetas,
el propietario pidió leer la ficha de cada producto (robots.txt permite `/…/p`). `scripts/fichas_supermercado.py`:
- Solo productos de alimentos (no limpieza, belleza, mascotas…); una visita por ficha y relectura cada 180 días.
  Jumbo y Santa Isabel comparten fichas (misma dirección): 15.543 fichas distintas, ~4,3 s cada una (~18 h en total),
  repartidas en tandas nocturnas de 4 h (`.github/workflows/fichas-supermercados.yml`), nunca al mismo tiempo que el
  lector de precios. Mismas reglas: robots.txt, ≥ 2 s, identificación, se detiene ante 403/429/503.
- Se guarda: código de barras (EAN), código interno, tabla nutricional por 100 g/ml y por porción, porción, porciones
  por envase, ingredientes, contenido neto, país de origen, almacenamiento. No se guardan fotos ni textos de marketing.
- Hidratos de carbono: la etiqueta chilena declara "disponibles" (sin fibra); USDA da "totales". Se guardan aparte
  (`carbohydrate_available`) y la app lo indica en la fuente del alimento.

Mientras tanto, la referencia automatizada de precios para Temuco es ODEPA: supermercados (promedio por sector),
ferias, carnicerías, panaderías y Vega. ODEPA no identifica la cadena del supermercado.

## Otras cadenas: vía SERNAC (revisado 2026-12-07)
- El Cotizador de alimentos del SERNAC (sernac.cl/app/cotizador-alimentos) compara por región y comuna Tottus, Jumbo,
  Santa Isabel, Líder, Unimarc, Cugat, Eltit, Alvi y Acuenta, con fecha de "última carga" y metodología publicada.
  Desde este entorno la red no permite abrir sernac.cl (bloqueo del proxy del entorno, no del sitio). No se encontró
  descarga de datos; propuesta: revisar la metodología y, si no hay datos abiertos, pedirlos por Ley de Transparencia.
- Alvi, Mayorista 10, Acuenta, OK Market, Cugat, Eltit y Super10: robots.txt no revisado (la red de este entorno no los
  permite). Antes de leer cualquiera: revisar robots.txt y términos, y pedir autorización al propietario.
- Jumbo publica `llms.txt` (2026-12-07) con la estructura pública del sitio (categorías, fichas `/p`, sitemap).

## Recetas propias (2026-12-04)
- Fuente: texto original del proyecto, redactado con ayuda de IA (`data/recetas/propias.py`, `propias2.py`, `propias3.py`, `propias4.py`;
  247 recetas al 2026-12-04, incluidas 43 de estilos internacionales). Licencia: propia.
- Método: `python3 scripts/agrega_recetas_propias.py` las agrega al recetario incluido en la app (ids `casa:*`).
- Estado: propuesta pendiente de revisión humana (origen `propuesta-ia`, `revisada: false`). Sin fotos.
- Nutrición y costo: no se escriben; la app los calcula con el catálogo (USDA/INTA) y los precios (Odepa/supermercado).

## Referencias usadas en la app (2026-12-04)
- **Valores Diarios (FDA, 21 CFR 101.9, 2016):** calcio 1.300 mg, hierro 18 mg, magnesio 420 mg, potasio 4.700 mg,
  zinc 11 mg, vitamina C 90 mg, A 900 µg, D 20 µg, B12 2,4 µg, folato 400 µg. Uso: comparación orientativa en Estadísticas.
- **OMS:** sodio menos de 2.000 mg/día; verduras y frutas 400 g o más al día.
- **Guías Alimentarias para Chile (MINSAL):** legumbres y pescado al menos 2 veces por semana.
- **Conservación de sobras (USDA FSIS, "Leftovers and Food Safety"):** refrigerar antes de 2 h (1 h con mucho calor),
  consumir en 3–4 días, congelado seguro (mejor calidad 2–3 meses), recalentar a 74 °C. Regla general, no por receta.
- **Funciones de vitaminas y minerales ("Lo bueno de lo que comes"):** resumen en lenguaje simple de las hojas del NIH
  Office of Dietary Supplements (vitamina A con grasa, vitamina C y hierro no hemo, té/café y hierro, vitamina D y sol).
  "Alta en" ≥ 20 % y "buena fuente" 10–19 % del Valor Diario: definiciones de etiquetado de la FDA (21 CFR 101.54).
  No se dan horarios para comer cada alimento: no hay evidencia sólida general.
- **Conservación por alimento: "Refrigerator & Freezer Storage Chart", FDA (marzo 2018), dominio público.**
  https://www.fda.gov/media/74435/download — copia y transcripción en data/conservacion/ (46 filas, texto original en
  inglés + traducción). Descargado el 2026-12-04 (dominio www.fda.gov permitido por el propietario). Es la misma tabla
  del USDA/FoodSafety.gov, cuyo sitio rechaza herramientas automáticas ("Access Denied"; no se evade).
  No incluye lácteos, frutas ni verduras: la app no muestra tiempos para ellos.
- **Gas licuado:** poder calorífico inferior ≈ 46 MJ/kg = 12,8 kWh/kg (valor físico estándar). Tarifas y potencias: las
  ingresa la persona.


## Revisión de otras cadenas para precios diarios (2026-12-07, `explorar-fuentes.yml`)
Una visita por sitio a robots.txt y portada desde GitHub Actions (run 47852307933) y búsqueda de enlaces a términos (run 47853072635).
| Cadena | robots.txt | Estado para el proyecto |
|---|---|---|
| Jumbo, Santa Isabel | permiten catálogo | En uso (lectura semanal y fichas nocturnas) |
| Alvi, Mayorista 10, Super10 (SMU) | permiten / sin reglas relevantes | Candidatos. Términos no enlazados en el HTML de portada: falta leerlos a mano |
| Unimarc (SMU) | no tiene (404) | Candidato, misma revisión pendiente |
| Acuenta, Central Mayorista (Walmart) | permiten catálogo, con sitemap | Candidatos. Solo se encontraron bases de campañas; falta leer términos generales de Walmart Chile |
| Eltit | permite, con sitemap | Candidato (no es de Temuco) |
| Líder | prohíbe /supermercado*, /catalogo/*, /search* | NO se lee (§7) |
| Tottus | permite pdp, pero sus T&C prohíben reproducir compilaciones sin permiso escrito; portada 403 | NO se lee sin permiso escrito |
| Cugat | 403 a robots y portada | NO se lee (bloquea bots) |
| SERNAC cotizador | inalcanzable desde GitHub | Alternativa: solicitud por Transparencia (propietario) |

### Unimarc y Alvi (SMU): lectura diaria desde 2026-12-10
- **Permiso:** Alvi: robots.txt permite todo. Unimarc: sin robots.txt (404). Términos de uso leídos con navegador el
  2026-12-10 (www.unimarc.cl/terminos-condiciones, 27.426 caracteres; www.alvi.cl/static/terminos-condiciones,
  30.456 caracteres): ningún párrafo prohíbe la lectura automática, la extracción, la reproducción ni menciona
  propiedad intelectual del contenido (búsqueda por palabras: robot, automatiz, extrac, scrap, propiedad intelectual,
  reproduc, copia, compilaci, bases de datos, uso comercial, prohib). Volver a revisar cada 6 meses.
- **Método:** `scripts/lector_smu.py`, workflow `precios-smu.yml` (diario 08:23 UTC). Solo páginas públicas de categoría
  de alimentos (`/category/<x>?page=N`), datos que la propia página trae en `__NEXT_DATA__`. Sin cuentas ni servicios
  internos. Pausa 3 s. Si responde 401/403/429 se detiene.
- **Datos:** `data/supermercados/smu/{unimarc,alvi}.jsonl`: nombre, marca, EAN, precio, precio normal (si hay oferta),
  precio por kilo/litro (Unimarc). Precio sin tienda elegida (precio web). Alvi es mayorista: algunos precios son por
  caja o pack y tiene precios por cantidad (`priceSteps`, aún no leídos).
- **Precios por cantidad (Alvi):** `priceSteps` → `escalones` [[desde, precio c/u]] (ej. 1 a $1.450, desde 3 a $1.390).
  Se muestran en la ficha del producto (total y ahorro). Formato visto en la muestra del 2026-12-10 (run 48560756313).
- **Mayorista 10, Acuenta (2026-12-10):** el propietario autorizó leerlas si sus términos no dicen nada (Central Mayorista
  no). Resultado (runs 48559493763 y 48560607195):
  - **Acuenta** (Walmart): robots.txt responde, pero su mapa de productos responde **403** a un lector automático →
    es un bloqueo; **no se lee** (misma regla que Líder).
  - **Mayorista 10** redirige a **Super10** (www.super10.cl): robots.txt permite, pero no tiene catálogo por categorías;
    solo una página de ofertas (~40 precios) en `__NEXT_DATA__`. Candidato a un lector de ofertas semanal (pendiente).
  - Central Mayorista: no se lee (decisión del propietario).
- **Términos:** recordatorio automático cada 6 meses (`recordatorio-terminos.yml`, 1 de junio y 1 de diciembre).

## Actividad física (sección Deporte, 2026-12-10)
- MET del **Compendio de Actividades Físicas 2011** (Ainsworth y cols., Med Sci Sports Exerc 43(8):1575-81): correr por
  velocidad (6,4 km/h = 6,0 … 16,1 km/h = 14,5), trote general 7,0; caminar por velocidad (3,2 km/h = 2,8 … 7,2 km/h = 7,0);
  cuerda lenta 8,8 / moderada 11,8 / rápida 12,3; calistenia suave 2,8 / moderada 3,8 / intensa 8,0; bicicleta general 7,5;
  fútbol recreativo 7,0. kcal = MET × kg × h; la app muestra el gasto extra (MET − 1).
- Sobras de comida: 3 a 4 días en el refrigerador (FoodSafety.gov, "Leftovers and Food Safety"); la app usa 3 por defecto.
- Recetas desde un enlace: solo los datos schema.org/Recipe que publica el propio sitio, a pedido de la persona,
  una página por vez; no se guardan en el servidor; la receta queda con la fuente en la nota.

## 2026-12-10 · Fotos de recetas con Workers AI
- Cloudflare Workers AI, modelo @cf/black-forest-labs/flux-1-schnell (licencia Apache 2.0 del modelo). Precios: developers.cloudflare.com/workers-ai/platform/pricing/ (tramo gratis 10.000 neuronas/día; $0,011 por 1.000 neuronas sobre eso en plan pagado). Solo prueba de 3 imágenes por ahora.
- Wikimedia Commons (API pública commons.wikimedia.org/w/api.php, sin clave): fotos reales de platos. Solo CC0, dominio
  público, CC BY y CC BY-SA (permiten uso comercial con crédito); se guarda autor, licencia y página de cada foto aprobada
  y la app muestra el crédito en la receta. Se descarga una sola vez (miniatura de 640 px) al aprobarla.

## 2026-12-10 · Fotos 2: modelos adicionales de Workers AI
- @cf/bytedance/stable-diffusion-xl-lightning: Cloudflare lo publica a $0,00 por paso (developers.cloudflare.com/workers-ai/models/stable-diffusion-xl-lightning/). Tiene aviso de retiro planificado: si se retira, el código sigue con FLUX y para en el tope diario.
- @cf/meta/llama-3.2-11b-vision-instruct (revisor): Licencia Comunitaria de Llama 3.2 (Meta); hay que aceptarla una vez enviando "agree" (lo hace el Worker solo). Precio: $0,049/M tokens de entrada, $0,676/M de salida (developers.cloudflare.com/workers-ai/models/llama-3.2-11b-vision-instruct).
- Wikimedia Commons queda apagado para fotos nuevas (BUSCA_COMMONS = false).

## 2026-12-10 · Fotos 3: bancos de fotos reales
- Pexels API (pexels.com/api): licencia de Pexels, uso comercial gratis; pide enlace visible a Pexels y crédito al fotógrafo (se muestra). Límite 200 consultas/hora, 20.000/mes. Clave gratis: secreto PEXELS_API_KEY.
- Pixabay API (pixabay.com/api/docs): prohíbe enlazar permanente; se descarga y guarda solo la foto aprobada (cumple). Sin descargas masivas. Clave gratis: secreto PIXABAY_API_KEY.
- Openverse API (api.openverse.org): sin clave; solo se aceptan CC BY, CC BY-SA, CC0 y dominio público (se descartan NC y ND).
- Fotos con marcas o logos visibles: no usar (Pexels/Pixabay lo restringen para uso comercial); el filtro descarta títulos con "logo".

## 2026-12-10 · Fotos 4: modelos de IA para el piloto (§53)
- FLUX.2 klein 4B en Workers AI: https://developers.cloudflare.com/workers-ai/models/flux-2-klein-4b/ (entrada multipart,
  precio por mosaico de 512). Imágenes generadas: se acreditan como "Imagen generada con IA (Workers AI · FLUX.2 klein)",
  nunca como fotografía real.
- Llama 3.2 11B Vision (revisor): https://developers.cloudflare.com/workers-ai/models/llama-3.2-11b-vision-instruct/ (licencia Meta, aceptada con "agree").
- Referencia de precios (no usado): OpenAI gpt-image-1.5 https://platform.openai.com/docs/models/gpt-image-1.5

## 2026-12-10 · Referencias de estilo de fotos
- docs/referencias_fotos/*.jpg: 7 imágenes generadas por el propietario con ChatGPT (capturas recortadas). Solo guían
  el estilo del prompt; no se muestran en la app ni se envían al generador.

## 2026-12-10 · Prompts y fotos del propietario
- data/fotos/recetas_prompts.csv: prompts por receta redactados por el propietario con ChatGPT (columna Prompt), 1.560 filas.
- app/datos/fotos_propias/*.jpg: 10 imágenes generadas por el propietario con ChatGPT; uso propio, crédito
  "Propietario · imagen generada con IA (ChatGPT)". Las fotos subidas desde /fotos-revisar.html llevan el mismo crédito.
- 2026-12-14: +186 imágenes del propietario (ChatGPT), entregadas en 2 zips con índice (data/fotos/indices/: N°, receta,
  id_app, archivo, sha256). Mismo uso y crédito. Asociadas por id_app exacto con hash verificado
  (`scripts/importa_fotos.py <zip> --indice <csv>`). Total: 196 recetas con foto propia.
- 2026-12-21: +786 imágenes del propietario (ChatGPT), 6 zips con inventario_maestro.csv (lote, archivo, sha256).
  El ID de la receta es el nombre del archivo (casa:, fit: o rec:, único en el recetario) y el N° de cada receta cae
  dentro del rango de su lote. Hash verificado. Mismo uso y crédito. Total: 982 recetas con foto propia.
- 2026-12-21: +40 imágenes (lote recuperado N° 820–859, 1250×1000) con inventario que ya trae id_app y sha256.
  Total: 1.022 recetas con foto propia.


## 2026-12-10 · Dictado de comidas
- Cloudflare Workers AI @cf/meta/llama-3.3-70b-instruct-fp8-fast (Licencia Comunitaria de Llama 3.3, Meta).
  Precio publicado $0,293/M tokens de entrada y $2,253/M de salida (developers.cloudflare.com/workers-ai/platform/pricing/).
  Solo interpreta el texto; los nutrientes salen del catálogo de la app (sus fuentes ya registradas).

## 2026-12-11 · OpenAI Images API (fotos 10)
- Servicio de pago para generar fotos de recetas: https://platform.openai.com/docs/api-reference/images
- Endpoints usados: POST /v1/images/edits (con la foto de referencia) y /v1/images/generations. Respuesta en base64 (b64_json).
- Licencia/uso: según los términos de OpenAI, las imágenes generadas pertenecen al usuario que las pide. Se marcan como IA.
- Nombres de modelo y precios cambian seguido: el modelo es editable en /fotos-revisar.html y los precios no se verificaron
  desde esta sesión (sin acceso a la web de OpenAI); el gasto se estima alto a propósito.

## 2026-12-14 · Estudio de eficiencia, tipografía y color
- Guías públicas (web.dev, W3C/WCAG 2.2, Apple HIG, MDN, Material 3, estudios de color y alimentación). Solo lectura,
  citadas con enlace en docs/ESTUDIO_EFICIENCIA_VISUAL.md §5. No se copió contenido ni se importaron datos.

## 2026-12-21 · Sellos «ALTO EN» (§71)
- Ley 20.606 (BCN): https://www.bcn.cl/leychile/navegar?idLey=20606 — y DS 13/2015, que agrega el art. 120 bis y la
  Tabla N°1 al DS 977: https://www.bcn.cl/leychile/navegar?i=1078836 . bcn.cl y minsal.cl no se pueden abrir desde
  esta sesión (red limitada); los límites se confirmaron con una búsqueda web: borrador de la tabla
  (https://ciperchile.cl/pdfs/2014/11/alimentos/PRIMER-BORRADOR-DE-REGLAMENTO.pdf) y resumen de las etapas del
  decreto publicado (https://www.carey.cl/api/archivo/nuevo-decreto-que-modifica-el-reglamento-sanitario-de-los-alimentos?lang=es):
  etapa final sólidos 275 kcal / 400 mg / 10 g / 4 g, líquidos 70 kcal / 100 mg / 5 g / 3 g por 100 g o ml.
  Pendiente: cotejar con el texto oficial en BCN cuando haya acceso.
- Datos usados: tabla de la ficha de Jumbo / Santa Isabel (x.et), etiquetas Open Food Facts y USDA FoodData Central
  del catálogo (m.az, m.sat, s, k). No se agregaron fuentes nuevas.

## Pendiente de confirmar (piloto QA, 2026-12-17)
- **Precios de Líder (revisado 2026-12-17, tarea 4.77).** Son 73 precios web de 72 alimentos (68 quedan vigentes en la
  app; 51 alimentos solo tienen precio de Líder) en `super.json` versión super-2026-12-03d, "precios de venta online
  consultados el 3 de diciembre de 2026", sin notas por producto. **Origen rastreado:** ya venían en el archivo original
  del propietario (`backups/Mi_alimentacion_v1.4_original_2026-12-03.html`, idéntico en estos datos). El repositorio no
  tiene ningún lector de Líder (su historial empieza el 2026-12-10), e IMPORT_STATUS y AUDITORIA los registran como
  consulta **manual, sin automatización**. robots.txt limita a programas, no a una persona que mira el sitio.
  **Sin confirmar:** quién los anotó y la zona (precio nacional online, no tienda de Temuco). Son una foto única: no se
  actualizan. **No se hicieron nuevas lecturas de Líder.** La bienvenida decía "Líder: sin precios"; ahora dice "Solo
  precios de referencia del 3 de diciembre". **Decisión del propietario (2026-12-17): se mantienen** como referencia antigua, mostrando su fecha.
- **EAN de Unimarc y Alvi (corregido 2026-12-17, 4.76):** el lector (`scripts/lector_smu.py`) sí los trae; los borraba
  `anexar_etiquetas` al anexar fichas de Jumbo/Santa Isabel. Ahora: Unimarc 7.158 de 7.177, Alvi 3.069 de 3.069;
  7.809 EAN aparecen en 2 o más cadenas. Los 27 EAN con formatos distintos siguen sin unirse automáticamente.
