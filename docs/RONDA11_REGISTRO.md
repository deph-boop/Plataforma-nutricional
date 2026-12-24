# Registro de trabajo · 11.ª ronda (para retomar si se corta la sesión)

Base auditada `ec45a95` (evidencia `86cc3d4`). Rama `qa/fase-3-p0`, PR #4 en borrador. No fusionar, no publicar, no
integrar el PR #5, no agregar funciones, recetas, imágenes ni integraciones, no activar protocolos nutricionales.
Copia «antes»: `git archive ec45a95 app worker`. Arnés: `node qa/fase3/ronda11.mjs [--solo=…]
[--app=<copia>/app --worker=<copia>/worker/index.js]`. Tabla: `python3 qa/fase3/tabla_r11.py`.

| Bloque | Hallazgos | Estado | Prueba | Notas |
|---|---|---|---|---|
| A | R10-01, R10-07 | Hecho | CTA-R11 (19) | Servidor de cuentas real (`worker/acceso.js`) sobre SQLite en memoria; cuentas sintéticas `qa11…`. Los casos 500/503/respuesta inválida/servidor caído se probaron con y sin sincronización configurada: en la primera versión de la prueba la variante «con sincronización» pasaba también en `ec45a95` porque la sincronización ya cortaba; se agregó la variante sin sincronización y la exigencia «pestaña bloqueada y espacio sin cambiar». |
| B | R10-02, R10-03, R10-06 | Hecho | ETQ-R11 (18) | La revisión necesita procedencia (equipo + producto) y el envase revisado. Las pruebas históricas que fabricaban revisiones a mano sin procedencia se actualizaron para usar el camino real (ver «Pruebas históricas actualizadas»). |
| C | R10-04 | Hecho | COL-R11 (9) | Falla de almacenamiento inyectada (`Storage.prototype.setItem` lanza `QuotaExceededError`), sincronización y servidor reales. |
| D | R10-05, R10-08 | Hecho | DIN-R11 (casos de importación y recuperación) | Caso del propietario 40.000 / 30.000 / 8.000 / 5.000 → 43.000, exceso 3.000. |
| E | R10-09 | Hecho | DIN-R11 (planificador, 10) | La factibilidad del planificador sale del motor central (`F3.finanzasAlternativa`); el segundo intento exige tres comprobaciones. En la primera versión de la prueba el segundo intento no se activaba (NO_APLICA) porque la página no cargaba el catálogo completo; ahora la prueba carga el catálogo (`preparaPlanificador`, como la matriz) y BUSCA un presupuesto que lo active: con 28.229 se ejecutó y pasó las tres. Si ninguno lo activa, la prueba es FAIL, no PASS. |
| F | ESQ-R8 R7-24 F, ronda3 r3_c2_invalidacion | Hecho | 3 repeticiones + corridas completas | Ver «Pruebas intermitentes». |
| G | R10-10 | Hecho | `scripts/tamano_html.mjs`, auditoría | Sin cambio del módulo de datos. |

## Pruebas intermitentes (bloque F)
- **ESQ-R8 R7-24 F** (módulo de datos borrado de la caché y sin internet). Primera pasada de la cadena: FALLÓ en la
  corrida completa de `ronda8` y en la repetición 1; PASÓ en las repeticiones 2 y 3. La verificación nueva (`sinModulo`)
  mostró la causa: `porRed: true` estando «sin conexión». En Chromium, `setOffline()` no corta las peticiones del
  SERVICE WORKER, así que a veces el módulo llegaba igual y la app arrancaba. Corrección del entorno de prueba (no de la
  app ni del criterio): el servidor de prueba deja de entregar ese archivo mientras dura el caso. El criterio quedó más
  estricto (exige `enCache === false` y `porRed === false`). Segunda pasada: PASS en `ronda8` completa y en las 3
  repeticiones seguidas.
- **ronda3 r3_c2_invalidacion**. Se cambió el archivo temporal (que se borraba) por un archivo en memoria, se anotan los
  errores del lector y, si vence el tiempo, se guarda una captura y se informa el estado de la pantalla. Primera
  pasada: PASS en la corrida completa y PASS en las 3 repeticiones. Segunda pasada: igual (4 de 4).

## Regresiones encontradas durante la ronda
- **BOR-R8 R7-06 (reinstalación con un respaldo antiguo)**: al corregir R10-05 (importar no revive lo eliminado), el gasto
  eliminado ya no llegaba a «Eliminados por revisar», porque antes llegaba allí solo DESPUÉS de revivir y ser retirado por
  la sincronización. Corrección en la app: `importaDinero` y `recuperaRespaldoSync` dejan lo que no vuelven a sumar en
  «Eliminados por revisar» (`apartaEliminados`), con el motivo. La prueba BOR-R8 no se cambió.
- **pytest `test_alergias_sin_falsos_negativos_conocidos`**, ETQ-R9, RUT-R9, ALI-R8, ALE-R7, HOG-R7, ALE-R6: fallaban sus
  CONTROLES POSITIVOS porque fabricaban a mano una revisión de etiqueta sin procedencia ni envase, justo lo que R10-02 y
  R10-03 obligan a rechazar. Ver la sección siguiente.

## Pruebas históricas actualizadas (ninguna afirmación se quitó ni se relajó)
Solo cambió el DATO de entrada de los controles positivos: la revisión ahora se arma como la deja el botón «Revisé el
envase» (con `alimento`, `ref`, `equipo` y, cuando la tienda publica un envase, `envase`). Cada cambio lleva un comentario
«11.ª ronda» en el archivo. Las pruebas negativas no se tocaron.
- `qa/fase3/r9/02_etiquetas.mjs` (`__revisa`): usa `revisionEtiqueta(a, al)` si existe.
- `qa/fase3/r9/03_rutas.mjs` (dos productos de control): `revisionEtiqueta` y `gramosPorUnidad = 1000`.
- `qa/fase3/r8/02_alimentos.mjs` (`__revisa` y `__rutas`): procedencia; en `__rutas` el envase revisado de 1 L.
- `qa/fase3/ronda7.mjs` (galleta R6-04, avena R6-05, candidatos HOG-R7): procedencia y envase.
- `qa/fase3/ronda6.mjs` (galleta R5-05): procedencia.
- `tests/test_db.py` (`envasadoRevisado`): procedencia.
- `qa/fase3/r8/13_esquemas.mjs` (R7-24 F): entorno sin red real para el módulo; criterio más estricto.
- `qa/fase3/ronda3.mjs` (r3_c2_invalidacion): archivo en memoria y diagnóstico.

## Riesgo pendiente que se documenta
Una versión ANTIGUA de la app (anterior a r11) que siga en la caché de un teléfono y se abra sin internet no tiene estas
protecciones: sigue mostrando el espacio de la última cuenta como antes. Al actualizarse, la versión nueva aplica las
reglas. No se puede corregir desde la versión nueva un código que no corre.

## Resultado final (segunda pasada completa sobre el código final)
- ronda11: después 65/65 PASS; antes (ec45a95) 18 PASS · 46 FAIL · 1 NO_APLICA.
- ronda3 … ronda10: 0 FAIL (detalle en `docs/QA_FASE_3.md` §17.5 y `qa/fase3/regresion_r11/`).
- Matriz 34: 26 PASS · 2 FAIL · 5 NOT_RUN · 1 BLOCKED (igual que la 10.ª ronda; los FAIL son del calendario del PR #5).
- pytest: 93 passed · 1 skipped. Auditoría: 0 errores.
- No probado: Safari/WebKit, teléfonos físicos, lectores de pantalla reales, D1 real.
