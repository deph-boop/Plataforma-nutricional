# Separación modular segura del HTML (R5-19)

**Estado:** propuesta, no aplicada. Fecha 2026-12-23. Sin eliminar funciones para ganar espacio.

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
