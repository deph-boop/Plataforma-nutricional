# Etapa 2: respuesta a la auditoría E1 del PR #5

Encargo: la auditoría independiente (ChatGPT) del PR borrador #5, rama `fase-4-calendario-panel`, código c4b4b11 y
evidencia 41ffd82. El objetivo era corregir lo detectado antes de agregar funciones nuevas. **No se fusiona, no se
publica y no se despliega.** El PR sigue en borrador hasta una nueva auditoría.

**Código probado:** commit **9980c38** (las correcciones están en f269c94 y 9980c38). HTML `cdbf83b1d259` (los 12 primeros
caracteres de su sha256), igual al del commit. Precios del snapshot `snap-9388094d3703-055b1c5074b9-0b016e84e264-1b2552a548a2`. Reloj fijo lunes 2027-01-04 10:00
America/Santiago. Chromium 158.

> **Nota de transparencia.** Los textos de los hallazgos E1-01 a E1-14 **no llegaron**. Llegó el pedido dividido en 5
> bloques con viñetas. La matriz de §1 responde a cada viñeta con un id propio (B1.1, B1.2…). Si los E1-xx tienen
> otro contenido, hay que volver a mapearlos.

## 1. Matriz de respuesta (por bloque y viñeta)
Estados: **resuelta** (hay prueba automática que pasa) · **parcial** · **abierta** · **bloqueada** (no se puede
probar aquí).

| Id | Pedido | Estado | Qué se hizo | Dónde (archivo:línea en 9980c38) | Prueba |
|---|---|---|---|---|---|
| B1.1 | No depender de la hora del equipo (Date.now) | **resuelta** | Cada registro lleva un sello de Lamport [contador, equipo] que nunca baja; un empate se decide por el id del equipo | app:5832 `sellaLocal`, app:5849 `combinaSync` | e2_b1_relojes_desfasados, e2_b1_reloj_cambia_en_sesion, e2_b1_simultaneo_mismo_registro |
| B1.2 | Revisiones del servidor confiables | **resuelta** | `/api/sync2`: revisión por sección y escritura condicional. Si `base` ≠ revisión actual, responde 409. La clave primaria (cuenta, clave, rev, parte) impide dos escrituras con la misma base | worker/index.js:123 `sync2` | tests/worker_prueba.mjs (v2carrera [200,409], v2baseVieja 409, v2baseTexto 400) |
| B1.3 | Id único por registro | **resuelta** | `uid()` = hora en base 36 + 8 bytes aleatorios de `crypto`. El registro se identifica por id (o nombre o huella si no tiene) | app:352 `uid`, app:5800 `idReg` | e2_b1_relojes_identicos |
| B1.4 | Lo combinado en el equipo no queda sin subir | **resuelta** | Si el servidor no tiene la versión ganadora, se sube. Si la subida falla, el equipo lo recuerda tras recargar | app:5904 `sincroniza` | e2_b1_combinado_se_sube |
| B1.5 | Mezclar registros de consumo sin pisar secciones enteras | **resuelta** | Mezcla registro a registro (listas por id, mapas por clave) | app:5849 | e2_b1_relojes_identicos (registro de A + B) |
| B1.6 | Borrados persistentes | **resuelta** | Lápidas por registro (máx. 5.000) que viajan y no se reviven | app:5832 | e2_b1_borrados_persistentes |
| B1.7 | Aislamiento de cuentas, también con una sincronización en curso | **resuelta** | Token de generación `SYNC_GEN`. Si cambia el usuario o el código, la respuesta que llega se descarta. Durante un cambio de cuenta tampoco se escribe el estado de sincronización (ver §2) | app:5904 `vigente()`, app:5744 `guardaSync`, app:9052 `cambiaDuenoDatos` | e2_b1_aislamiento_en_curso |
| B1.8 | Recuperar respaldos después de recargar | **resuelta** | Botón «Recuperar lo que había en este equipo» (`ma_respaldo_antes_sync`). Recuperar tras revertir la migración ya no repone la versión de la migración | app:5993, app:1795 | e2_b1_respaldos_tras_recargar |
| B1.9 | Pruebas con 2 clientes y relojes desfasados, iguales y cambiados en la sesión | **resuelta** (servidor imitado) | Dos navegadores aislados contra el código real del servidor sobre SQLite | qa/etapa2/etapa2.mjs | 9 grupos B1 |
| B1.10 | Paso desde la versión 1 de la sincronización | **resuelta** | El primer equipo nuevo migra la cuenta. La app vieja recibe 410 «Actualiza la app» y no borra nada | worker/index.js, app:5900 `leeV1` | e2_b1_paso_v1_a_v2 |
| B1.11 | Sincronización contra el D1 real de Cloudflare | **bloqueada** | Este entorno no llega a Cloudflare | — | e2_b1_d1_real = NOT_RUN |
| B2.1 | Inventario acumulado por lote y fecha | **resuelta** | La semana que se mira descuenta lo que ya usan las semanas anteriores desde hoy (`demandasPrevias`) y lo ya cocinado (`S.compras.cocinadas`). Respeta vencimiento, reservas y compras futuras | app:2440, 2439, 2452, 2513 | e2_b2_inventario_entre_semanas (FIFO independiente) |
| B2.2 | La misma cantidad no se usa en dos semanas | **resuelta** | ídem | ídem | ídem (uso sem.1 + sem.2 ≤ stock; la lista de la sem.2 pide lo que falta) |
| B2.3 | Validación de precios centralizada; rechazar «1000abc» | **resuelta** | `validaPrecio` y `leeCantidad` únicos. Se usan en el registro de precio, la carga rápida, la lista pegada, la boleta y al cargar o sincronizar (`saneaDinero`) | app:863, 857, 699, 4441 | e2_b2_validador_precios |
| B2.4 | null, undefined o ingrediente desconocido nunca valen $0 | **resuelta** | El precio inválido se aparta y se avisa. Sin precio = desconocido («≥» o «sin precio») | app:701 | e2_b2_validador_precios |
| B2.5 | Costo estimado, pagado proporcional y desembolso real por separado | **resuelta** (de E1) | Ya estaba separado (E1). El panel muestra referencia, con tus precios, pagado y por comprar | app:2017 | etapa1 e1_p1_costos_separados |
| B2.6 | Precios manuales y mayoristas con historial | **resuelta** | Origen «anotado por ti», mínimo de compra (envases) y historial de precios quitados con fecha y motivo | app:874, 966, 4441 | e2_b2_mayorista_e_historial |
| B2.7 | Presupuesto por hogar, año y mes civil, con pendientes y pagos | **resuelta** | Una sola cuenta del mes (`cuentaMes`) para el panel del día y para Presupuesto: pagado + pendiente + marcado sin pago | app:5617, 2017 | e2_b2_presupuesto_mes_anio |
| B2.8 | Cambios de mes y año | **resuelta** | 31/12/2027 → diciembre; 01/01/2028 → enero 2028; febrero 2028 sin monto no hereda | — | e2_b2_presupuesto_mes_anio |
| B2.9 | Pagos y boletas idempotentes | **resuelta** | La misma boleta anotada en dos equipos queda una sola, con el mismo id | app:5870 `normalizaDinero` | e2_b2_boleta_dos_equipos, e2_b2_presupuesto_mes_anio (repetido no suma) |
| B3.1 | Suficiencia y seguridad obligatorias; el presupuesto limita | **resuelta** | Completar el mes evalúa cada semana con el mismo motor que «Mi semana» (`estadoSemanaCal`) | app:2126, 2147 | e2_b3_presupuesto_no_recorta_suficiencia |
| B3.2 | Si no hay plan que cumpla ambos, decirlo | **resuelta** | Aviso «No se encontró una alternativa adecuada dentro del presupuesto para la semana del …» | app:2147 | ídem |
| B3.3 | No recortar la suficiencia para cuadrar el precio | **resuelta** | Con un máximo imposible, las kcal y la proteína promedio quedan ≥ 98 % de las del plan sin límite | — | ídem |
| B3.4 | Sin datos nutricionales no hay adecuación | **resuelta** (fase 3) | Sin protocolo validado el estado es «no confirmado» (falla cerrado). Ninguna semana se declara «apto» | app `estadoPlanActual` | e2_b3_presupuesto_no_recorta_suficiencia, e2_b3_perfil_protegido_en_calendario |
| B3.5 | Revalidar fijadas al cambiar alergias, perfil o restricciones | **resuelta** | El mes avisa las comidas futuras que chocan (también las fijadas 📌). «Completar» las reemplaza y guarda la original en `planReemplazos` | app:2097, 2098, 2102 | e2_b3_alergia_y_fijadas_en_calendario |
| B3.6 | Mantener las protecciones de fase 3 (perfiles protegidos) | **resuelta** | Una persona de 15 años con objetivo «bajar» queda en modo seguro: sin meta de calorías, sin «apto» y solo comidas compatibles | — | e2_b3_perfil_protegido_en_calendario |
| B4.1 | Completar todas las comidas obligatorias | **resuelta** | `comidaPendiente` usa la regla del planificador (§49) | app:2134 | e2_b4_84_contra_73 |
| B4.2 | Explicar 84 contra 73 | **resuelta** | Las 11 que faltaban eran **todas Ensaladas** de almuerzos que ya traen ensalada: el planificador las deja vacías a propósito (§49) y el botón las contaba igual. Ahora el botón cuenta solo las obligatorias, y cada espacio vacío que queda tiene su explicación | app:2134, 2144 | e2_b4_84_contra_73 (cálculo independiente) |
| B4.3 | Fechas civiles de America/Santiago | **resuelta** | «Hoy» = fecha de Santiago, también cuando en UTC ya cambió el día y en los cambios de hora | — | e2_b4_calendario_civil |
| B4.4 | Años bisiestos, cambio de año, semanas que cruzan meses | **resuelta** | Febrero 2028 y 2000 con 29 días; 2027 y 2100 con 28; la semana del 27/12/2027 al 02/01/2028 | — | e2_b4_calendario_civil (+ etapa1 e1_p1_mover_entre_meses_y_anios) |
| B4.5 | La migración no restaura comidas borradas | **resuelta** | `sabeSemana` y `rellenaSinPisar`: si el archivo por fecha ya sabe algo de la semana (una comida o una lápida), no se rellena con la plantilla ni con la semana anterior | app:1753, 1757 | e2_b4_migracion_no_revive_borrados |
| B4.6 | Porciones planificadas separadas de las consumidas | **resuelta** | «Lo comí» con ½, ¾, 1, 1¼ o 1½ de lo planificado. El registro guarda las dos cantidades; lo planificado no cambia | app:2063 | e2_b4_porciones_consumidas |
| B4.7 | Verificar el panel práctico en la pantalla | **resuelta** | Pantalla real (día martes 5): 2648 kcal, 199 g en el círculo (198,7 g calculado), costo $5.843. Coincide con la suma hecha en Node desde los gramos, los nutrientes por 100 g y el precio por gramo | — | e2_b4_panel_practico_en_pantalla |
| B5.1 | Nada pasa solo porque existe un texto, una función o un atributo | **resuelta** (en etapa 2) | Cada comprobación compara valores (FIFO, reparto, kcal, cuentas) calculados aparte | qa/etapa2/etapa2.mjs | — |
| B5.2 | Resultados esperados independientes, pruebas negativas y servidor real | **resuelta** | «1000abc», 0, negativos, máximo imposible, borrados, cambio de usuario a mitad de una sincronización | — | 25 grupos |
| B5.3 | NOT_RUN y BLOCKED no son PASS | **resuelta** | El resumen los cuenta aparte y un grupo con uno de ellos no es PASS | — | resultado.json |
| B5.4 | Accesibilidad, fotos faltantes y teclado | **resuelta** (parcial para lector de pantalla) | Teclado: Tab, Enter, Espacio y Esc en el panel del día; el aviso deja el foco en «Entendido»; el foco vuelve al botón aunque la pantalla se haya redibujado. Foto que no existe → marcador neutro. VoiceOver real: BLOCKED | app:1176 `selectorDe`, app:1252 `avisa` | e2_b5_teclado_calendario, e2_b5_foto_faltante, etapa1 e1_p2_zoom_teclado (BLOCKED) |
| B5.5 | No ocultar elementos para mejorar las capturas | **resuelta** | La captura ya no deja la barra de pestañas «static»: se fotografía tal como se ve. Aparte se mide que la barra no tape el último contenido | qa/etapa1/etapa1.mjs `e1_p2_capturas` | e1_p2_capturas |

## 2. Antes y después (pruebas de etapa 2)
La versión auditada (41ffd82) se sirvió aparte (`--app=`). Resultado guardado en `qa/etapa2/resultado_antes_41ffd82.json`.

| | Antes (41ffd82) | Después (f269c94) |
|---|---|---|
| Grupos | 2 PASS · 21 FAIL · 1 NOT_RUN | 24 PASS · 1 NOT_RUN (de 25; se agregó e2_b4_calendario_civil) |
| Comprobaciones | 17 PASS · 25 FAIL · 1 NOT_RUN (de 43) | 125 PASS · 1 NOT_RUN (de 126) |

Fallas de comportamiento de la versión anterior, medidas con la misma prueba:
- **La migración revivía comidas borradas.** Con borrados del 6 y el 7 de enero ya sincronizados, la versión
  anterior dejaba la semana en `1111111`; ahora queda `1100111`. Si la semana entera se borró en otro equipo,
  antes se copiaba la semana anterior encima (`1111111`); ahora queda `0000000`.
- **El precio mayorista no respetaba su mínimo:** para 2 kg, la versión anterior calculaba 2 envases por $3.000;
  ahora son 6 envases por $9.000 (por eso conviene el minorista, $4.000).
- **No había historial de precios quitados.**
- **Teclado:** el aviso dejaba el foco en la hoja, no en «Entendido», así que Enter no lo cerraba.
- Las demás fallas de la versión anterior son de cosas que **no existían**: sincronización por revisiones,
  validador único, inventario acumulado, reemplazo de comidas que chocan y porciones consumidas. Se informan como
  FAIL de ejecución, no como un arreglo medido.

**Hallazgo nuevo durante esta etapa (corregido en 9980c38).** Al cambiar de cuenta en el mismo equipo, un `guardar()`
que llegaba tarde volvía a escribir `ma_sync`, el código de sincronización de la cuenta que salía, dentro de los datos
de la que entraba. La cuenta nueva quedaba conectada a la sincronización de la anterior. Se descubrió porque
`e1_p0_sincronizacion_y_cuentas` fallaba 2 de cada 4 veces. La comprobación nueva («un guardado tardío… no escribe en
la que entró») falla con f269c94 y pasa con 9980c38. Es muy probable que el problema exista también en 41ffd82, cuyo
`guardaSync` no tenía esa protección, pero ahí no se pudo medir porque esa versión no tiene `SYNC_GEN`.

Otro hallazgo de E1 corregido: `e1_p0_sincronizacion_y_cuentas` (etapa 1) **suponía que los dos relojes eran
iguales** y mezclaba a mano con `aplicaSeccion`. Ahora usa dos equipos reales contra el servidor del repositorio, con
el reloj de B 3 días atrasado.

## 3. Evidencia de sincronización con clientes independientes
- Dos contextos de Chromium separados (cada uno con su almacenamiento, su reloj y su id de equipo) contra
  `worker/index.js` sobre una base SQLite en memoria (imita a D1; **no es Cloudflare**).
- Relojes iguales: se conservan las dos ediciones y el borrado; gastos 7.000 + 3.000, una vez cada uno.
- Reloj de B 3 días atrás: gana la corrección de B (250.000) aunque su hora sea menor. Con la hora del equipo
  habría ganado A. Con B 5 días adelante, gana A si edita después de ver lo de B.
- El reloj retrocede durante la sesión: el contador de Lamport nunca baja; gana el último cambio.
- Misma hora exacta: los dos equipos quedan con el mismo valor (regla determinista); el valor que pierde queda
  anotado como conflicto.
- Si una subida falla y se recarga, lo combinado se sube después.
- Cambio de usuario o de código a mitad de una sincronización: se cancela y no cae nada en la cuenta equivocada.
- Servidor: dos escrituras con la misma base → una 200 y otra 409 (tests/worker_prueba.mjs).

## 4. Otras suites (mismo código f269c94)
| Suite | Antes: bf6ed19 (base rebasada) o 41ffd82 | Después: 9980c38 |
|---|---|---|
| qa/etapa2/etapa2.mjs | 41ffd82: 2 PASS · 21 FAIL · 1 NOT_RUN | **24 PASS · 1 NOT_RUN** (125/126 comprobaciones) |
| qa/etapa1/etapa1.mjs | bf6ed19: 23 PASS · 1 NOT_RUN · 1 BLOCKED (142/144); con relojes iguales supuestos | **23 PASS · 1 NOT_RUN · 1 BLOCKED** (144/146; la prueba de sincronización ahora usa dos equipos reales, con el reloj de B 3 días atrás) |
| qa/fase3/matriz.mjs | bf6ed19: 29 PASS · 4 NOT_RUN · 1 BLOCKED (264/269) | **29 PASS · 4 NOT_RUN · 1 BLOCKED** (264/269), sin regresiones |
| qa/fase3/ronda3.mjs | bf6ed19: 99/101 | **7 PASS · 1 BLOCKED · 1 NOT_RUN** (99/101) |
| scripts/auditoria_app.mjs | 0 errores | **0 errores**, contraste 0, botones bajo 44 px 0, LCP 868 ms |
| pytest (tests/) | bf6ed19: 96 OK, 1 omitida | 96 OK, 1 omitida (USDA, sin red) |

NOT_RUN y BLOCKED (sin cambios): D1 real de Cloudflare; lector de pantalla y Safari reales; C04 (dos usuarios en
el servidor real); T01–T03 (datos del catálogo que la app todavía no tiene).

Cambios en pruebas anteriores, con su motivo:
- etapa 1: los avisos de «Completar el mes» y «Volver a armar el día» pueden empezar con «No se encontró una
  alternativa adecuada dentro del presupuesto…» (el presupuesto de prueba es $40.000 a la semana). La prueba exige
  igual el «Listo: … armado de nuevo» o «N comidas nuevas».
- ronda 3 (C5): el fixture ponía la semana en `S.plan` sin mover `S.prefs.planLunes`. Ahora la lista de compras usa
  la semana cargada (corrección del bloque 2), así que el fixture se alineó.

## 5. Pendientes (transparente)
- **D1 real de Cloudflare** con dos equipos físicos: NOT_RUN (sin acceso desde aquí). Hay que probarlo en el sitio de
  pruebas antes de publicar.
- **Lector de pantalla real** (VoiceOver o TalkBack): BLOCKED. Teclado y nombres accesibles sí se probaron.
- El reemplazo de comidas que chocan se hace al **completar o regenerar**. Fuera de eso solo se avisa (⚠ en el mes y
  en el día, y no se compran): no se cambia un plan sin que la persona lo pida.
- Lo cocinado se descuenta de las semanas siguientes solo cuando se usa «Descontar de la despensa». Marcar «Lo
  comí» no descuenta la despensa: la persona puede haber comido fuera.
- La recomendación de la sincronización 1 → 2 es actualizar todos los equipos. Un equipo con la app vieja puede
  leer, pero no escribir (410).
- El protocolo nutricional sigue sin validar: ninguna semana sale «apto». Es intencional (falla cerrado).
- **Tamaño del HTML:** 2.096.047 bytes, apenas 1,1 KB bajo el tope de 2 MiB que fija `tests/test_db.py`. Para que
  quepa, se acortaron los comentarios largos de las etapas 1 y 2 (la explicación queda en este documento) y se quitaron
  4 funciones sin uso. El siguiente paso recomendado es sacar `recetario.json` (1,3 MB) del HTML, como ya se hizo con
  el catálogo (§66). Es un cambio de arquitectura, así que se deja para después de la auditoría.
- `precioCL` (lectura de boletas por foto) toma solo dígitos de grupos ya reconocidos; no se cambió.

## 6. Cómo reproducir
```
node qa/etapa2/etapa2.mjs                       # 25 grupos (después)
node qa/etapa2/etapa2.mjs --app=<copia de app/ de 41ffd82> --salida=/tmp/antes.json   # antes
node qa/etapa1/etapa1.mjs ; node qa/fase3/matriz.mjs ; node qa/fase3/ronda3.mjs
python3 -m pytest -q tests
```
