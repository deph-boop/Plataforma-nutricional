# Etapa 1 — calendario civil, panel del día y presupuesto diario

Encargo: «Prompt maestro complementario — Mi alimentación», del propietario. Rama `fase-4-calendario-panel`, apilada
sobre `qa/fase-3-p0` (PR #4). PR en borrador, **sin fusionar ni publicar**. Se trabaja por etapas sobre el código
existente, sin duplicar funciones.

## 1. Estado de cada punto del encargo
| § | Tema | Estado | Dónde / nota |
|---|---|---|---|
| 1 | Calendario anual con fechas reales | **Hecho** | Mi semana → Mes. Selector de mes y año, ‹ ›, 12 meses del año, enero 2027 = 5 filas, febrero 28/29. Navegar semanas ‹ › en «Tu semana» |
| 1 | Planificar por día, semana o mes | **Hecho** | Día: ↻ volver a armar este día. Semana: «Planificar». Mes: «Planificar las N semanas sin plan» (no repite las recetas de la semana anterior; no toca lo ya planificado) |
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
- Migración: el plan de siempre queda como el de la semana actual. **No se inventan fechas pasadas.** Antes de migrar
  se guarda un respaldo (`localStorage` `ma_plan_respaldo_f4`). La migración se puede repetir sin cambiar nada y se
  puede revertir (`revierteMigracionPlan`).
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
- La sincronización entre dos cuentas (usuario B no lee el plan de A) no se probó: requiere dos cuentas reales.
- Safari real y VoiceOver: sin probar (solo Chromium en este entorno).
- «Lo comí» anota la porción por persona; todavía no descuenta ingredientes de la despensa (etapa 2).

## 7. Resultados (medidos el 2026-12-22, html_sha 1483ffee6dab, base cbb5b7e)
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
- Capturas a 390 px: qa/etapa1/captura_panel_dia_390.png y captura_mes_390.png (caso práctico del 4 de enero).
