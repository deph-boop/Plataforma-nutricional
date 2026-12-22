# Etapa 1 — calendario civil, panel del día y presupuesto diario

Encargo: «Prompt maestro complementario — Mi alimentación», del propietario. Rama `fase-4-calendario-panel`, apilada
sobre `qa/fase-3-p0` (PR #4). PR en borrador, **sin fusionar ni publicar**. Se trabaja por etapas sobre el código
existente, sin duplicar funciones.

> **Etapa 2 (respuesta a la auditoría E1 del PR #5):** ver docs/ETAPA_2_AUDITORIA_E1.md.

## 1. Estado de cada punto del encargo
| § | Tema | Estado | Dónde / nota |
|---|---|---|---|
| 1 | Calendario anual con fechas reales | **Hecho** | Mi semana → Mes. Selector de mes y año, ‹ ›, 12 meses del año, enero 2027 = 5 filas, febrero 28/29. Navegar semanas ‹ › en «Tu semana» |
| 1 | Planificar por día, semana o mes | **Hecho** | Día: ↻ volver a armar este día (solo ese día). Semana: «Planificar». Mes: «Completar N comidas sin plan» (solo espacios vacíos de hoy en adelante y solo de ese mes; ver §8) |
| 1 | Guardar, modificar, trasladar, sustituir | **Hecho** | Cambiar (selector de siempre, con recetas compatibles), Mover a otra fecha y comida (intercambia), 📌 fijar |
| 1 | Menús anteriores y futuros guardados | **Hecho** | Plan por fecha civil `S.prefs.planFechas`; respaldo previo, migración idempotente y reversible |
| 1 | Planificado vs consumido | **Hecho** | «✓ Lo comí» por comida (sin duplicados, se puede deshacer) y selector Planificado/Consumido |
| 1 | Regenerar días sin tocar el resto | **Hecho** | Ya existía para la semana; ahora en cualquier fecha. Lo fijado se conserva |
| 1 | Indicadores al cambiar una receta | **Hecho** | Los totales se calculan en vivo desde el recetario |
| 2 | Panel diario: fecha centrada, 3 círculos | **Hecho** | Calorías (total, meta estimada, %), proteínas (g, meta, %), torta de macros (% de energía 4/4/9) + gramos y % debajo |
| 2 | Selector Planificado / Consumido | **Hecho** | Cambia círculos, gramos y valores |
| 3 | Presupuesto del día | **Hecho** | Costo del día (proporcional), estimado de la plataforma (solo referencias), recalculado con tus precios pagados, ahorro o gasto adicional, desembolso efectivo del día (compras anotadas), proyección semanal y del mes civil, presupuesto disponible y saldo (mes si hay presupuesto mensual; si no, semana) |
| 4 | Tarjeta por comida | **Hecho** | Foto, nombre, hora sugerida, porciones del hogar y por persona, kcal, proteínas, carbohidratos, grasas, tiempo (prep + cocción), precio estimado, con tus precios, ingredientes con gramos, estado, Preparación, Cambiar, Mover, Lo comí. Orden por hora |
| 5 | Hidratación, frutas, verduras, micronutrientes | Pendiente (etapa 2) | El catálogo de la app guarda kcal, proteína, carbohidratos, grasas, fibra y sodio; los micronutrientes requieren importar y validar datos (USDA/INTA) antes de mostrarlos. No se inventan |
| 6 | Alertas inteligentes | Parcial | Ya existían: «no alcanza la meta», «sobre el máximo», precios faltantes, «No podemos confirmar…» (fase 3). Falta el panel de alternativas por tipo (etapa 2) |
| 7 | Registro manual de compras y congeladora | Parcial | Ya existían: despensa con lugar (despensa/refri/congelador), vencimiento, cantidad, descuento al cocinar y precios pagados por producto. Falta un formulario único de «compra» que cree precio + lote + gasto de una vez (etapa 2) |
| 8 | Caso práctico | **Hecho y verificado** | Ver §3 |
| 9 | Investigación de fuentes | Pendiente (etapa 3) | Se documentará en docs/SOURCES.md antes de importar nada |
| 10 | Prioridades del optimizador | Parcial | Alergias y restricciones son duras; con $0 ya no se arma un menú insuficiente (fase 3). Ordenar explícitamente los 9 criterios queda para la etapa 3 (QA3-01) |
| 11 | Pruebas | **Hecho para esta etapa** | qa/etapa1/etapa1.mjs + tests/test_etapa1_calendario.py; matriz fase 3 actualizada (C01–C04) |

## 2. Cómo funciona el plan por fecha (decisión)
- `S.plan` sigue siendo «la semana que estás viendo»; su lunes queda en `S.prefs.planLunes`. Así, cambiar, fijar,
  mover, volver a armar y la lista de compras funcionan igual en cualquier semana, con el mismo código de siempre.
- Cada cambio se guarda también por fecha real en `S.prefs.planFechas` (`"AAAA-MM-DD|Franja"`).
- Va dentro de `prefs` porque el servidor de sincronización solo acepta una lista fija de datos. Así no hubo que
  cambiar ni publicar el servidor.
- Al salir de «Mi semana», la app vuelve a la semana actual. Inicio, Compras y Presupuesto siempre muestran la semana
  de hoy.
- Migración: el plan de siempre queda como plantilla (`S.prefs.planPlantilla`) y se fecha **solo desde hoy**. Los días
  de esta semana que ya pasaron no se fechan ni aparecen consumidos; se avisa cuántos quedaron sin fecha. Antes de
  migrar se guarda un respaldo con hora y dueño (`localStorage` `ma_plan_respaldo_f4`). La migración se puede repetir
  sin cambiar nada y se puede revertir (`revierteMigracionPlan`): lo editado después queda guardado aparte
  (`S.prefs.planFechasRevertido`) y se recupera con un botón (ver §8).
- Cambio de semana:
  - lo que se vio la semana pasada queda guardado con sus fechas;
  - si la semana nueva ya fue planificada, se carga;
  - si no, sigue la semana anterior como plantilla (como siempre) y la app lo avisa.

## 3. Caso práctico (§8), verificado contra el repositorio vigente
Dos nombres del encargo estaban abreviados. En el recetario se llaman:
- «Yogur griego **proteico** con damasco y avena»;
- «**Pechuga de** pollo al limón **y orégano** con lentejas y ensalada de pepino».

| Comida | Receta (recetario) | Porciones | kcal | Proteínas | Costo |
|---|---|---|---|---|---|
| Desayuno | Tortilla de avena, huevo y queso | 2 | 777 | 48,2 g | $1.316 |
| Colación | Yogur griego proteico con damasco y avena | 1 | 185 | 19,0 g | $985 |
| Almuerzo | Lentejas con arroz y huevo frito | 2 | 1.060 | 61,0 g | $1.453 |
| Cena | Pechuga de pollo al limón y orégano con lentejas y ensalada de pepino | 1,5 | 625 | 70,6 g | $2.090 |

Totales que calcula la app:
- 2.648 kcal, 198,7 g de proteínas, 294,2 g de carbohidratos, 77,2 g de grasas y 42,5 g de fibra;
- $5.843 de costo proporcional;
- reparto de energía 30 % proteínas, 44 % carbohidratos y 26 % grasas.

Coinciden con los valores del encargo. Es una prueba matemática, **no una recomendación nutricional**.

Cambio de precio con una compra manual (precio pagado de huevo al 50 % de la referencia):
- el costo recalculado del día baja;
- el estimado de la plataforma y los nutrientes no cambian;
- las 227 recetas con huevo se recalculan solas.

## 4. Pruebas y evidencia
`node qa/etapa1/etapa1.mjs` (resultado en `qa/etapa1/resultado.json`) usa Chromium con reloj fijo
2027-01-04 10:00 (America/Santiago), cuentas sintéticas y `snapshot_id` de precios. Cubre 6 grupos:
1. Enero 2027 completo y navegación de meses y años.
2. Plan por fecha y persistencia tras recargar (cambio del 31/01, cena fijada).
3. Migración de la plantilla (idempotente, sin fechas inventadas, respaldo y reversión) y cambio de semana.
4. Panel del día:
   - círculos = totales y reparto 4/4/9;
   - orden por horario;
   - recuadro de presupuesto;
   - Lo comí / Deshacer;
   - precio pagado.
5. Caso práctico §8.
6. Celular y computador (320, 390, 768 y 1.280 px): sin scroll horizontal, fecha y recuadro centrados, círculos
   alineados.

Resultados medidos: §7.

## 5. Etapas siguientes (propuesta)
- **Etapa 2:**
  - formulario único de compra (precio + lote en despensa o congeladora + gasto, sin duplicar);
  - descontar del inventario al marcar «Lo comí» o «Cociné» (una vez por hogar);
  - hidratación (vasos o ml por día, sin meta universal);
  - frutas y verduras por día (por categoría del alimento);
  - panel de alertas con alternativas (sustituir, otra tienda, temporada, despensa, granel, congelados).
- **Etapa 3:**
  - fuentes de micronutrientes (USDA FoodData Central, INTA/tabla chilena, LATINFOODS, EFSA, OMS, Minsal) con
    licencia y unidades en docs/SOURCES.md;
  - barras de micronutrientes solo con datos y referencias aplicables;
  - ordenar el optimizador según las 9 prioridades del encargo y limitar la repetición de recetas baratas.
- Hora de cada comida editable (hoy es una hora sugerida fija por comida).

## 6. Limitaciones conocidas
- Sincronización real con el servidor (Cloudflare D1): NOT_RUN. Se probó la mezcla que hace la app con los datos ya
  bajados (dos equipos en dos navegadores) y el aislamiento de dos cuentas en un mismo equipo (servidor de cuentas
  simulado). La mezcla usa la hora de cada cambio: un equipo con el reloj muy atrasado puede perder un empate.
- Safari real y VoiceOver: BLOCKED (solo Chromium en este entorno). Teclado y etiquetas sí se probaron en Chromium.
- «Lo comí» anota la porción por persona; todavía no descuenta ingredientes de la despensa (etapa 2).
- La vista Quincena ya no permite elegir «semana guardada» para cada semana futura; para repetir una semana guardada
  se usa «Usar» en Semanas guardadas (sigue existiendo).

## 7. Resultados de la 1.ª ronda (histórico: html_sha 1483ffee6dab, base cbb5b7e)
| Prueba | Resultado |
|---|---|
| qa/etapa1/etapa1.mjs (6 grupos, 37 comprobaciones) | **6 PASS**, 0 FAIL (`qa/etapa1/resultado.json`, `log_resultado.txt`) |
| Matriz QA fase 3 (34 casos) | **27 PASS**, 2 FAIL (P06 miembros del hogar, P15 congelador), 4 NOT_RUN (C04 dos cuentas reales, T01–T03 tiendas), 1 BLOCKED (C06 Safari/VoiceOver). Antes de esta etapa: 24/4/5/1. Los 25 P0: 23 PASS, 2 FAIL (sin cambio) |
| pytest (suite completa) | **96 passed**, 1 skipped (USDA, requiere clave); antes 92 + 1 |
| scripts/auditoria_app.mjs | 0 errores, 0 botones bajo 44 px, 0 contraste malo, 0 letra bajo 11 px, CLS 0 |

Cambios en la matriz: C01–C02 pasan (la vista mensual ya existe; además la comprobación dejó de buscar el texto
«Repetir esta semana» dentro del código del script y mira solo lo visible). C03 ahora prueba de verdad el guardado por
fecha. C04 prueba la migración (idempotente, sin fechas inventadas, reversible) y queda NOT_RUN solo por la parte de
dos cuentas reales.
- Las capturas de la 1.ª ronda se reemplazaron por las de §8 (con el hash del HTML en el nombre).


## 8. Auditoría E1 (2.ª ronda, 2026-12-22)
La auditoría externa confirmó el calendario civil y el caso práctico. Pidió 7 correcciones. **Los textos de los
hallazgos E1-01 a E1-14 no llegaron en el mensaje**: abajo cada corrección se relaciona con la lista de 7 y con las
pruebas pedidas, no con un número E1. Los problemas críticos del PR #4 (P06 miembros del hogar, P15 congelador,
protocolo nutricional sin cargar = «no confirmado», Cloudflare en ramas) siguen **pendientes**.

### 8.1 Qué se cambió
| # | Corrección pedida | Cambio | Pruebas (qa/etapa1/etapa1.mjs) |
|---|---|---|---|
| 1 | Generación acotada al rango | `planificaEnRango`: el mes llena solo espacios vacíos de hoy en adelante y solo de ese mes; «volver a armar» cambia solo el día pedido. Lo planificado, lo fijado y los otros meses quedan igual | e1_p0_abril_conserva_mayo, e1_p1_completar_mes_parcial, e1_p1_regenera_un_dia_con_vacios |
| 2 | Migración, respaldo, reversión, aislamiento | Sin fechas pasadas; plantilla guardada; respaldo con hora y dueño; revertir guarda aparte lo editado y avisa («Recuperar»); un respaldo de otra cuenta no se aplica; datos por cuenta en el mismo equipo (`ma_dueno`, `ma@cuenta|…`); al sincronizar, plan por fecha, presupuestos por mes y gastos se combinan entrada por entrada (lo borrado viaja como lápida) | e1_p0_migracion_cualquier_dia, e1_p0_revertir_tras_editar, e1_p0_sincronizacion_y_cuentas |
| 3 | Precio desconocido en todas las rutas | Precio inválido (texto, 0, negativo, NaN, cantidad 0) = desconocido; ingrediente eliminado = costo y nutrientes «≥»; «≥»/«sin precio» en panel, tarjetas, semana, estadísticas, Hoy, consumo, compra y ficha | e1_p0_receta_sin_precio, e1_p0_eliminados_y_precios_invalidos |
| 4 | Separar costos y origen | Presupuesto del día: 1 referencia, 2 costo proporcional real (hogar y por persona), 3 sale de la despensa ya pagada, 4 por comprar; pagado del día aparte. Origen por receta («N pagados por ti · N de referencia · N sin precio»). Lo anotado como comido guarda el precio de ese día | e1_p1_costos_separados, e1_p1_costo_historico, e1_p0_compras_sin_duplicar |
| 5 | Vínculo plan ↔ consumo | «Lo comí» queda ligado a la receta: si se cambia la receta del espacio, la nueva no aparece consumida y el registro anterior queda en el historial (se avisa) | e1_p1_cambiar_receta_consumida |
| 6 | Presupuesto por mes, año y hogar | El panel usa el presupuesto del mes civil (`S.prefs.presMeses["AAAA-MM"]`): reparto diario, pagado del mes, saldo. Otro mes u otro año no hereda; cada cuenta (hogar) tiene los suyos | e1_p1_presupuesto_enero_febrero, e1_p0_sincronizacion_y_cuentas |
| 7 | Pruebas más fuertes | Las comprobaciones antiguas de textos se cambiaron por valores (montos en pantalla = cálculo; ahorro = |real − referencia|; «volver a armar» por el botón real). 19 pruebas negativas nuevas. Estados BLOCKED/NOT_RUN explícitos | todas |

Otros arreglos encontrados al probar:
- La tarjeta del día no marcaba una receta que ya no cumple las restricciones (la matriz P10–P12 lo detectó: la vista
  por defecto es «Día»). Ahora la marca igual que la vista Semana.
- Quincena: ahora muestra 14 fechas reales con ‹ › (antes repetía «esta semana»).
- Zoom 200 % (195 px): el panel y el mes se salían de la pantalla; se reacomodan solo en pantallas muy angostas. Los
  nombres de receta del panel ya no se cortan con «…».

### 8.2 Esperado vs obtenido (commit c4b4b11, html_sha 5c1a4f82afba, igual al commit)
| Prueba pedida | Esperado | Obtenido |
|---|---|---|
| Migrar desde cualquier día | Lunes a domingo: 0 fechas pasadas; se fechan hoy…domingo; plantilla completa; aviso con la cantidad | PASS (7 relojes, 5/5) |
| Revertir tras editar | Ediciones posteriores no se pierden; se recuperan; respaldo de otra cuenta rechazado | PASS 8/8 |
| Planificar abril y conservar mayo | 0 cambios fuera de abril; 30 días de abril con plan; fijada intacta; igual tras recargar | PASS 7/7 |
| Receta sin precio | «≥»/«sin precio» en Planificado, Consumido, Hoy, Semana, Estadísticas, compra y ficha; nunca $0 | PASS 10/10 |
| Ingredientes eliminados y precios inválidos | 6 precios inválidos = desconocidos; eliminado = «≥»; sin NaN | PASS 6/6 |
| Dos compras y una repetida | 21.000 pagados, 1 repetida rechazada, saldo 249.000, igual tras recargar | PASS 4/4 |
| Sincronización y cuentas | Dos equipos: mismo plan, ediciones y borrado conservados, gastos sumados; dos cuentas aisladas | 8/9 PASS; servidor real NOT_RUN |
| Completar mes parcial | Nada planificado cambia; solo 4–31 de enero; 28 días con plan | PASS 5/5 |
| Regenerar un día con días vacíos | Otros días iguales; vie–dom siguen vacíos; fijada conservada | PASS 5/5 |
| Mover entre meses y años | 29/02/2028 y 31/12/2027 tras recargar; origen vacío | PASS 4/4 |
| Cambiar receta consumida | Nueva no consumida; historial intacto; deshacer quita solo la nueva | PASS 4/4 |
| Presupuestos enero y febrero | 10/01 = $8.710; 10/02 = $6.429; marzo y enero 2028 sin presupuesto | PASS 5/5 |
| Costo histórico | Precio nuevo baja lo planificado; lo comido no cambia; precio anterior se conserva | PASS 4/4 |
| Costos separados | Referencia, real (÷ 2 personas), despensa, por comprar = real − despensa; pagado aparte | PASS 6/6 |
| Horario de verano y Quincena | «Hoy» correcto a las 23:30 del 03/04 y el 05/09; abril y septiembre 30 días; Quincena 14 fechas reales con ‹ › | PASS 7/7 |
| Cambiar porciones | Nutrientes y costos ×2; gramos ×2; registro coherente | PASS 5/5 |
| Fotos por id real | Archivo = id del recetario y carga; sin foto → 🍲 | PASS 3/3 |
| Zoom 200 %, teclado, VoiceOver, Safari | Sin desbordes, títulos completos, botones ≥ 24 px, teclado | 7/8 PASS; Safari/VoiceOver BLOCKED |
| Capturas con hash | 6 capturas con el hash del HTML probado | PASS (qa/etapa1/capturas/5c1a4f82afba_*.png) |

Total: 25 grupos, **144 comprobaciones: 142 PASS, 0 FAIL, 1 NOT_RUN, 1 BLOCKED**
(`qa/etapa1/resultado.json`, `qa/etapa1/log_resultado.txt`). Reloj 2027-01-04 10:00 America/Santiago, Chromium,
`snapshot_id` snap-9388094d3703-055b1c5074b9-0b016e84e264-1b2552a548a2. Las capturas se regeneraron con el mismo
HTML después de un ajuste solo del script de captura (la barra fija de pestañas tapaba el panel).

Además, sobre el mismo commit: matriz QA fase 3 **27 PASS, 2 FAIL (P06, P15), 4 NOT_RUN, 1 BLOCKED** (254 de 261
comprobaciones; `qa/fase3/resultado_matriz.json`, html_igual_a_commit true); pytest **96 OK, 1 omitida** (USDA, requiere
clave); `scripts/auditoria_app.mjs` 0 errores, 0 botones bajo 44 px, 0 contraste malo, CLS 0.
