# Separación modular segura del HTML (R5-19)

**Estado (7.ª ronda, 2026-12-23):** la **etapa 1 está aplicada** (los datos salen del HTML; ver §6). Las etapas 2 y 3
no se aplicaron. No se eliminaron funciones para ganar espacio.

Las secciones 1 a 5 son la propuesta original de la 6.ª ronda y se dejan tal cual como historia.

## 1. Situación medida (`node scripts/tamano_html.mjs`)
El archivo `app/Mi alimentacion v1.4.html` tiene un límite de **2 MiB (2.097.152 bytes)**, exigido por
`tests/test_db.py`.

| Parte | Bytes (commit de la 6.ª ronda) |
|---|---|
| Total | 2.088.808 (99,6 %) · quedan **8.344** |
| Datos incrustados (`window.__DATOS`: recetario, ODEPA, supermercados resumido) | 1.335.924 |
| Código de la app | 725.814 |
| del cual, motor puro F3 (`FASE3-MOTOR-INICIO … FIN`) | 33.945 |
| del cual, comentarios de bloque / de línea (aprox.) | 71.615 / 7.549 |
| HTML y CSS | 27.070 |

En la 6.ª ronda el código nuevo (R5-01 … R5-18) ocupó cerca de 23 KB. Para no pasar el límite se **acortaron 66
comentarios largos de las rondas 1.ª a 5.ª** (9.806 bytes), que ya estaban documentados en este directorio. Se usó
un analizador JavaScript real (acorn): la secuencia de *tokens* del código quedó idéntica antes y después
(161.018 tokens). No se quitó ninguna función.

**Conclusión:** con 8 KB libres, la próxima ronda grande no cabe. La separación debe hacerse **antes** de agregar
funciones nuevas.

## 2. Qué depende del HTML de un solo archivo (hay que respetarlo)
- **«Copia independiente»**: el HTML funciona solo, sin conexión y sin carpetas al lado (`window.__DATOS` más un
  reemplazo de `fetch`).
- **Scripts que leen o escriben `window.__DATOS`** dentro del HTML: `extract_html_data.py`, `importa_fotos.py`,
  `agrega_recetas_propias.py`, `excel_prompts_fotos.py`, `fotos_faltantes.py`, `tabla_nutricional_recetas.py`,
  `qa_recetas.py`, y los flujos de GitHub Actions que los llaman.
- **`tests/test_qa_fase3.py`**: extrae el motor F3 del HTML entre los marcadores `FASE3-MOTOR-INICIO` y `FIN`.
- **`app/sw.js`**: guarda `./` y el HTML para usar la app sin conexión (`BASE`).
- **`wrangler.jsonc`**: publica `./app` como archivos estáticos (ya sirve cualquier `.js` de esa carpeta).

## 3. Plan por etapas (cada etapa con sus pruebas; nada se borra)
**Etapa 1. Datos fuera del HTML publicado** (libera ~1,3 MB; es la de mayor efecto)
1. Crear `app/datos/incrustados.js`, generado por un script, con el mismo `window.__DATOS={…}` y el mismo reemplazo
   de `fetch`.
2. El HTML publicado lo carga con `<script src="datos/incrustados.js">`, puesto **antes** del código de la app.
3. Nuevo `scripts/arma_copia_independiente.py`: arma la copia de un solo archivo pegando `incrustados.js` dentro del
   HTML. Así esa función se conserva igual.
4. Cambiar `MARCA = "window.__DATOS="` en los scripts del punto 2 para que lean o escriban `incrustados.js`. Se
   puede hacer con una función común `scripts/datos_incrustados.py` y probarla con pytest.
5. Agregar `datos/incrustados.js` a `BASE` en `sw.js` y subir la versión de la caché.
6. Pruebas:
   - pytest completo;
   - ronda3 a ronda6 y la matriz;
   - la copia independiente abierta como `file://` sin red;
   - la app publicada sin conexión, después de una primera visita.

**Etapa 2. Motor F3 en su propio archivo** (~34 KB)
1. `app/f3.js` con el mismo contenido entre los marcadores.
2. `tests/test_qa_fase3.py` lee `app/f3.js`, o sigue leyendo el HTML de la copia independiente.
3. Se agrega a `sw.js` y al armado de la copia independiente.

**Etapa 3 (opcional). Código de la app por áreas** (sincronización, finanzas, inventario, menús)
Se hace con el mismo patrón. Solo si las etapas 1 y 2 no bastan.

## 4. Riesgos y cómo se controlan
| Riesgo | Control |
|---|---|
| Un script sigue buscando `window.__DATOS` en el HTML | Prueba pytest que corre cada script en modo «solo lectura» |
| La copia independiente deja de funcionar sin red | Prueba Playwright con `file://` y la red cortada |
| La caché del service worker sirve un HTML nuevo con datos viejos | Versión de caché única para HTML y datos; prueba de actualización |
| El orden de carga (datos antes que la app) | Prueba que falla si `window.__DATOS` no existe cuando arranca la app |

## 5. Vigilancia mientras tanto
`node scripts/tamano_html.mjs` termina con error si quedan menos de 4.096 bytes (se puede cambiar con
`--minimo=`). Conviene correrlo en cada ronda junto con pytest.

## 6. Aplicado en la 7.ª ronda (R6-31)

**Archivos:**
- `app/datos/incrustados.js`: `window.__DATOS`, el reemplazo de `fetch` y `window.__DATOS_HUELLA`.
  - Lo genera `scripts/datos_app.py`, que también arma la copia de un solo archivo (`--copia`).
  - Los scripts de datos leen y escriben este archivo mediante esa función común.
- El HTML lo carga con `<script id="datos-app" src="datos/incrustados.js?v=HUELLA" data-huella="HUELLA">`.
  - Si el módulo falta o su huella no calza, la app **no arranca ni escribe nada**: muestra el motivo y un botón
    «Reintentar».

**Service worker (`app/sw.js`, versión `ma-2026-12-24-r7b`):**
- Guarda el conjunto HTML + módulo **completo o nada**. Rechaza un módulo de otra versión (`moduloCalza`).
- Un service worker solo guarda el HTML de su propia versión.
- Al activarse conserva la versión actual y la **anterior completa**.
- Sin internet abre la última versión completa; si la actual está incompleta, abre la anterior.

**Dos pestañas:** si se abre una versión nueva, la pestaña antigua pasa a «solo para mirar» y no escribe sobre los datos
nuevos.

**Pruebas:** `ronda7.mjs` SW-R7 cubre 6 escenarios reales en Chromium:
1. instalación con el módulo faltante;
2. actualización con la conexión cortada a mitad;
3. dos pestañas;
4. arranque sin internet;
5. volver a la versión anterior;
6. migración y recuperación de datos locales.

`resultado_ronda7.json` da 9/9; en `6ea7441` daba 2 PASS / 3 FAIL / 1 NOT_RUN.

**Medición antes / después** (`node qa/fase3/medicion_r7.mjs --antes=<copia de 6ea7441>`): ver
`qa/fase3/medicion_r7.json` y `docs/QA_FASE_3.md` §13.1.
- El HTML bajó de 2.088.808 a 786.827 bytes (37,5 % del límite de 2 MiB).
- El conjunto (HTML + datos) subió un 1,6 %, por el código nuevo de las correcciones.
- No se quitaron comentarios ni se minificó.

**No aplicado:** el motor F3 en un archivo aparte (etapa 2). Son ~35 KB, la ganancia es poca y pytest y la matriz lo
extraen del HTML.
