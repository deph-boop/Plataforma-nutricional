Eres un auditor independiente de «Mi alimentación» (planificador chileno de alimentación, recetas, supermercados y presupuesto
familiar; español de Chile, CLP, America/Santiago). Te entrego el resultado del «MANDATO DE ESTABILIZACIÓN — AUDITORÍA 10»
(hallazgos R21-AUD-01 … 18). Verifica de forma independiente. No confíes en mis conclusiones: reprodúcelas. No pido fusionar,
publicar ni desplegar; eso lo decide solo el propietario.

1. VERSIONES EXACTAS
- Repositorio: https://github.com/deph-boop/Plataforma-nutricional · rama `qa/fase-3-p0` · PR #4 (BORRADOR, sin fusionar).
- Base auditada: código `3c5274c`, evidencia `18579e2`, HTML `app/Mi alimentacion v1.4.html` SHA-256 `13e8e3a2…`, 1.178.996 bytes.
  Punto de restauración: rama `respaldo/antes-auditoria10` (= `3c5274c`).
- Código entregado: la app no cambia desde `aafe390`. HTML SHA-256
  `a0b37a5e8dafec8dfd715236966376beb73e24aa55f9a838feb3bc286f445609`, 1.278.294 bytes (61,0 % del límite de 2 MiB).
  `git diff --stat 3c5274c -- app worker` → 1 archivo, +1.024 / −251. Datos, `sw.js`, `integridad.json`, `worker/*.js` y demás
  archivos de `app/` idénticos a la base; `node scripts/integridad.mjs --verificar` → ok.
- Evidencia y documentos: commit `dec25d2` (cierre). El commit siguiente solo agrega este texto como
  `qa/fase3/regresion_r14/auditoria_10/PROMPT_AUDITORIA_INDEPENDIENTE.md`. Commits de esta ronda: registro §17 (tabla inicial).
- PR #5 (calendario 2027) no se tocó ni se integró. Protocolo nutricional y `PROTO_MINIMO_GLOBAL` apagados. Nada publicado.

2. ESTADO POR HALLAZGO (IDs y títulos del mandato, sin renumerar)
| ID | Prioridad | Título del mandato | Estado |
|---|---|---|---|
| R21-AUD-01 | P0 | REVISIÓN ANTIGUA QUE SOBREVIVE A CAMBIOS DE COMPOSICIÓN | CERRADO CON EVIDENCIA |
| R21-AUD-02 | P0 | FRESCO SIN ETIQUETA CONFUNDE PROCESADOS Y CÓDIGOS DE TIENDA | CERRADO CON EVIDENCIA en el motor; revisión competente de la política: PENDIENTE EXTERNO |
| R21-AUD-03 | P0 | PRESENTACIÓN DESCONOCIDA HEREDA ENVASE REVISADO | CERRADO CON EVIDENCIA |
| R21-AUD-04 | P0 | LISTAS AMBIGUAS, ADITIVOS Y COMPOSICIÓN ANIDADA | CERRADO CON EVIDENCIA (+ decisión D-R21-01) |
| R21-AUD-05 | P0 | RECETA DECLARADA SIN ALÉRGENO PERO LAS INSTRUCCIONES LO AÑADEN | CERRADO CON EVIDENCIA, incluida mi corrección propia R21-NEW-06; sospecha S-R21-02 abierta |
| R21-AUD-06 | P0 | RESOLVER CANTIDAD DE LOTE CONVIERTE CONSUMO DISCUTIDO EN VÁLIDO | **PARCIAL**: «anular consumo» NOT_RUN porque la acción no existe y crearla es funcionalidad nueva (D-R21-03) |
| R21-AUD-07 | P1 | EL CONSUMO NO RESPETA VERSIÓN DE RECETA NI COBERTURA PARCIAL | CERRADO CON EVIDENCIA |
| R21-AUD-08 | P1 | RESÚMENES Y EXPORTACIONES MUESTRAN UN TOTAL PARCIAL COMO DEFINITIVO | CERRADO CON EVIDENCIA |
| R21-AUD-09 | P0 | LA HUELLA DEL PLAN IGNORA AJUSTE E INDIVIDUALIZACIÓN | CERRADO CON EVIDENCIA |
| R21-AUD-10 | P0 | NUTRIENTES DESCONOCIDOS SE CONVIERTEN EN COBERTURA APROBADA | CERRADO CON EVIDENCIA |
| R21-AUD-11 | P0/P1 | CAMBIO DE PERFIL DURANTE DIÁLOGO Y AJUSTES DE HOGAR | P0: CERRADO CON EVIDENCIA · P1: CERRADO CON EVIDENCIA (+ D-R21-06) |
| R21-AUD-12 | P0 | SINCRONIZACIÓN NORMAL NO CONSERVA MOMENTO DE RECEPCIÓN | CERRADO CON EVIDENCIA en el entorno de prueba; D1 real: PENDIENTE EXTERNO |
| R21-AUD-13 | P0 | MARCA DE FALLO Y MOMENTO SE GUARDAN POR SEPARADO | CERRADO CON EVIDENCIA en Chromium; Safari y teléfonos: PENDIENTE EXTERNO |
| R21-AUD-14 | P0 | INTENCIÓN DE BORRADO SOLO EN MEMORIA ANTE FALLO DE ESCRITURA | CERRADO CON EVIDENCIA en el entorno de prueba; D1 real: PENDIENTE EXTERNO |
| R21-AUD-15 | P0 | COTIZACIÓN MEMORIZADA IGNORA CAMBIO DE FECHA Y VENCIMIENTO | CERRADO CON EVIDENCIA |
| R21-AUD-16 | P1 | FORMULARIO ABIERTO ANTES DE MEDIANOCHE PUEDE GUARDAR EN FECHA INCORRECTA | CERRADO CON EVIDENCIA |
| R21-AUD-17 | P1 | DOS MUTANTES SOBREVIVIENTES NO SON EQUIVALENTES | CERRADO CON EVIDENCIA (incluye M47b, ver punto 5) |
| R21-AUD-18 | P2 | EXPLORAR SE RECALCULA TRAS CUALQUIER GUARDADO | CERRADO CON EVIDENCIA en el entorno de prueba; teléfonos: PENDIENTE EXTERNO |
Total: 17 CERRADO CON EVIDENCIA, 1 PARCIAL, 0 ABIERTO, 0 NO REPRODUCIDO como un todo. Por la regla §14 del mandato, con R21-AUD-06
PARCIAL la ronda NO se considera cerrada. Cada ficha (causa, nivel de confirmación, entrada, observado en 3c5274c, esperado escrito a
mano, causa raíz, archivo:línea antes/después, commit, negativa antes/después, control positivo, rutas, riesgos, estado) está en
`docs/RONDA14_REGISTRO.md` §17.2.

3. DÓNDE ESTÁ LA EVIDENCIA
- Registro: `docs/RONDA14_REGISTRO.md` §17 (17.1 estados · 17.2 fichas · 17.3 comandos y fechas · 17.4 regresión histórica · 17.5
  mutantes · 17.6 regresiones propias y sospechas · 17.7 tamaño y rendimiento · 17.8 matriz transversal · 17.9 validaciones externas ·
  17.10 conteos · 17.11 decisiones · 17.12 riesgos). Resumen en `docs/QA_FASE_3.md` §20.13.
- Pruebas nuevas: `qa/fase3/r14/26_auditoria10a.mjs` … `34_auditoria10i.mjs` (grupos AUD10A … AUD10I-R14), dentro de `qa/fase3/ronda14.mjs`.
- Evidencia: `qa/fase3/regresion_r14/auditoria_10/` → `regresion_final/` (primera, segunda y tercera pasada, `ronda14_pruebas_finales/`),
  `reproduccion/` (sondas y salidas antes/después), `mutacion/`, `limpiezas_memoria/`, `rendimiento/`, `MATRIZ_TRANSVERSAL.md`,
  `CAMBIOS_PRUEBAS_HISTORICAS.md` (+ diffs), `GUION_VALIDACION_MANUAL.md`, `herramientas/` (scripts para repetir todo).

4. RESULTADOS POR ESTADO Y REGRESIÓN
- Tercera pasada completa sobre el HTML final (2026-12-30 03:31 → 03:59 UTC; HTML igual al inicio y al final): PASS 1.765 · FAIL 2 ·
  NOT_RUN 12 · BLOCKED 9 · NO_APLICA 5 · AUSENTE 1. Los 2 FAIL son C01 y C02 de la matriz (calendario 2027 del PR #5, a propósito).
  Matriz 26/2/5/1 (igual a la línea base). pytest 93 passed + 1 skipped (igual). Ningún NO_APLICA ni AUSENTE es nuevo.
- ronda14 completa otra vez con las pruebas finales (incluye las 3 de M47b; 04:47 → 05:00 UTC): final 535 PASS + 1 NO_APLICA (536);
  frente a la tercera pasada 533 iguales, 0 distintas, 3 nuevas. Totales con las pruebas finales: PASS 1.768 · FAIL 2 · NOT_RUN 12 ·
  BLOCKED 9 · NO_APLICA 5 · AUSENTE 1. Línea base del mandato: ronda14 393 + 1 NA → ahora 535 + 1 NA (ninguna prueba histórica
  eliminada ni rebajada).
- ronda14 sobre la base `3c5274c` con las mismas pruebas: 97 FAIL = 94 negativas nuevas de AUD10 + 3 pruebas históricas cuya
  expectativa cambió por el mandato (INV-R14 B.12 por R21-AUD-07; AUD9B.10c y 10f por R21-AUD-06), documentadas una por una en
  `CAMBIOS_PRUEBAS_HISTORICAS.md`. Grupos AUD10 antes → después: A 3/30 → 30/30, B 5/18 → 18/18, C 3/6 → 6/6, D 2/11 → 11/11,
  E 5/14 → 14/14, F 8/19 → 19/19, G 9/15 → 15/15, H 8/10 → 10/10, I 2/16 → 16/16.
- Comparación comprobación por comprobación entre pasadas (`herramientas/compara_pasadas.mjs`): segunda vs tercera 0 diferencias;
  primera vs tercera, 8 FAIL → PASS (controles históricos que mis primeras correcciones rompieron y arreglé en `308b17c`) y 0 perdidas.
- Sin las 390 limpiezas manuales de memoria de 78 archivos de prueba: 1.794 comprobaciones con la misma clase, 0 diferencias.
- Rendimiento (Chromium del contenedor, 5 corridas alternadas base/final, p50): Explorar tras un guardado que no lo afecta 1.411 → 8 ms;
  tras uno que sí 1.566 → 987 ms (recalcula); en frío 1.592 → 1.344 ms; semana de 7 integrantes 6.111 → 5.159 ms; abrir 287 → 295 ms;
  memoria de JavaScript +5 MB (+12 %).

5. MUTANTES NO DETECTADOS Y SU EXPLICACIÓN
- Esta ronda, definitiva sobre el HTML final: 53 mutantes, 49 detectados, 4 sobreviven, 0 errores. Más M47b corrido aparte: detectado.
  - M33a (regla redundante «choclo cremoso»): equivalente por dominio; diferencial de 450 veredictos, 0 diferencias.
  - M91a (día de hoy en la clave de la compra): equivalente con el motor actual (los vencimientos se comparan con la fecha de cada comida).
  - M94b (cuenta en la firma de Explorar): defensa redundante; el mutante doble M94c se detecta (AUD10I.18m).
  - M44v2 (`disputaLoteG`): código muerto desde R21-AUD-06; borrarlo es una limpieza pendiente.
- Los dos del mandato (M32a y M47a) se detectan ahora con pruebas de comportamiento (AUD10H.17a; 17g/17h).
- Históricos, corridos SIN cambiar sus grupos originales: auditoría 6 8 detectados / 2 sobreviven (M04, M15) / 7 NO_APLICA; auditoría 7
  8/0/5; auditoría 9 36/5/11 (M32a, M33a, M47a, M47b, M54). M04, M15, M32a y M47a los detectan las pruebas nuevas de esta ronda.
- M47b cambió de DETECTADO a SOBREVIVE entre dos corridas con el mismo grupo. Causa: AUD9B.11e no fija qué equipo gana el desempate
  de sellos iguales (identificador aleatorio), así que solo lo detecta si gana A. Reproducido con el mismo HTML mutado: FAIL, PASS,
  PASS. No es equivalente (pierde un vencimiento real). Agregué AUD10H.17i-ganaA/ganaB (desempate fijado en los dos sentidos) y 17j
  (unión directa en los dos órdenes): con M47b fallan siempre; sin mutante pasan. AUD9B.11e no se modificó.
- Variación conocida, sin cambiar la clasificación: M43 (por AUD9B.11a), M83 (por B6i) y M89 (por 12e) dependen del orden o del
  desempate en esas pruebas puntuales; los detectan siempre otras pruebas.

6. REGRESIONES PROPIAS, SOSPECHAS Y NO REPRODUCIDOS
- R21-NEW-01 … 06, todos corregidos con prueba negativa. R21-NEW-06 (P0): mi primera corrección de R21-AUD-05 dejaba que una negación
  anterior tapara un alérgeno agregado después en la misma frase («Cocina sin tapa y agrega 100 ml de leche»); la encontré revisando el
  motor, no por una prueba; ahora AUD10.A5g y M96–M96e. R21-NEW-05: esa misma corrección hacía más lento Explorar (medido); corregido.
  R21-NEW-03: defecto anterior a la ronda (sinónimos choclo/maíz, frutilla/fresa, palta/aguacate, cerdo/chancho, maní/cacahuate).
- Sospechas abiertas (no son defectos confirmados ni casos aprobados): S-R21-01 (si el recálculo de «sin precio» lanzara un error, el
  resumen usaría el dato guardado); S-R21-02 (pasos de receta con una palabra que la app no conoce, o con una negación lejana sin
  separadores); S-R21-03 (negativos antiguos de tienda con una oferta sin tamaño podrían pasar por la razón equivocada).
- Casos puntuales del mandato que ya se comportaban bien en `3c5274c` están marcados como «no reproducidos» en cada ficha y quedan como
  controles; no se cuentan como corregidos.

7. RIESGOS PENDIENTES Y VALIDACIONES EXTERNAS
- Todas NOT_RUN o BLOCKED, ninguna contada como PASS: Safari/WebKit real, iPhone, Android de gama baja, VoiceOver, TalkBack, NVDA,
  accesibilidad completa, D1 real de Cloudflare (R21-AUD-12, 13, 14) y revisión competente de la política de alérgenos y códigos de
  tienda. Guion manual con datos sintéticos: `GUION_VALIDACION_MANUAL.md`.
- Decisiones del propietario: D-R21-01 («aceite» a secas), D-R21-02 (14 recetas / 24 veredictos con pasos que agregan algo no
  declarado), D-R21-03 («anular consumo»), D-R21-04 (con dos bases, gana la menor), D-R21-05 (porción N3), D-R21-06 (el ajuste del
  titular no pasa al hogar), D-R21-07 (D1 real y teléfonos).
- Riesgos: la seguridad depende del vocabulario de la app (lo desconocido queda «sin confirmar», pero una palabra desconocida en un
  paso no se detecta); `VERSION_APP` y la caché del service worker no cambian desde la 12.ª ronda aunque el HTML sí (hay que subirla y
  repetir SW-R7 y VER-R12 antes de publicar); +5 MB de memoria; rendimiento no medido en teléfonos; pruebas antiguas de dos equipos
  que no fijan el desempate.

8. QUÉ TE PIDO
Verifica de forma independiente, con datos sintéticos y en un entorno aislado:
a) Reproduce al menos un caso negativo de cada R21-AUD en `3c5274c` y confirma que en el HTML final ya no ocurre, incluidas las rutas
   equivalentes (directo, tarjeta, filtro, compra, ficha, sustituto, menú barato, exportación, otra pestaña, otro equipo, recarga).
b) Intenta romper cada corrección con entradas nuevas que yo no probé, en especial: R21-AUD-01 a 05 (composición, presentación,
   listas anidadas, pasos de receta con negaciones), R21-AUD-06/07 (lotes, consumos y versiones), R21-AUD-12 a 14 (sincronización con
   fallos y carreras reales, sin relojes artificiales) y R21-AUD-15/16 (fechas en America/Santiago, medianoche).
c) Revisa si los 4 sobrevivientes son de verdad equivalentes y si alguna prueba nueva compara el motor consigo mismo, valida solo un
   texto o acepta un no-null como correcto.
d) Revisa las 3 pruebas históricas cuya expectativa cambió y la justificación de cada una.
e) Confirma que no se perdió ninguna prueba histórica (ronda3 … ronda14, matriz de 34 casos, pytest) y que los NO_APLICA/AUSENTE son
   los mismos de la auditoría 9.
f) Evalúa si R21-AUD-06 puede quedar PARCIAL hasta la decisión D-R21-03 o si exige otra solución sin crear funcionalidad nueva.
g) Revisa las sospechas S-R21-01 … 03 y busca regresiones mías que no haya visto.
Entrega una tabla por ID con tu estado (CERRADO CON EVIDENCIA / PARCIAL / ABIERTO / NO REPRODUCIDO / PENDIENTE EXTERNO), los
hallazgos nuevos con su prioridad y el siguiente paso controlado que recomiendas. No recomiendes fusionar ni publicar: la app no está
declarada lista y esa autorización corresponde solo al propietario.
