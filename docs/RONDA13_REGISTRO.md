# Registro de la 13.ª ronda (auditoría independiente n.º 12 del PR #4)

Base: código `b6b7aa2`, evidencia `8725500`. PR #4 sigue en **borrador**. No se fusiona, no se publica, no se integra el
PR #5, no se activa el protocolo de adecuación, no se aumentan tolerancias, no se usan datos reales.

Ciclo por hallazgo: reproducir → causa raíz → prueba negativa que falla → cambio mínimo → controles positivos →
regresión relacionada → registro. «Antes» = copia inmutable de `b6b7aa2` (`git archive`, SHA-256 del HTML
`a604ecba0348…`); «después» = la rama.

Estados: PASS solo si la prueba se ejecutó y cumplió. NOT_RUN, BLOCKED, NO_APLICA y AUSENTE nunca son PASS.

---

## R12-01 (P0) — Incertidumbres financieras en las alternativas

- **Causa raíz:** `F3.finanzasAlternativa` (`app/Mi alimentacion v1.4.html:769` en b6b7aa2) armaba sus «dudas»
  con compromisos por revisar, boletas por revisar, boletas sin monto y pago desconocido, pero **no** con
  `fin.gastosDesconocidos` (gastos con monto desconocido de la semana y sin fecha, que `finanzasSemana` sí cuenta,
  l. 6086). Además, con dudas, un «excede» quedaba **exacto**. Como todas las alternativas (planificador
  `finalizaPlan` l. 9356 y 9323, menú barato y menú por tienda vía `estadoAlternativa` l. 9992) pasan por esa función,
  el error aparecía en todas.
- **Reproducción en b6b7aa2:** máximo 40.000, pagado 30.000, otro gasto de monto desconocido, compra nueva 5.000 →
  la alternativa decía **«dentro», exacta, saldo 5.000**. El planificador entregaba `factibilidad.estado = "dentro"` y
  `cabeEnMaximo = true`.
- **Corrección (motor único, sin motores paralelos):** `finanzasAlternativa` reúne TODAS las incertidumbres del período en
  `dudasTipo` (compromisos por revisar —incluye pagos anulados—, boletas por revisar, boletas sin monto, gastos de
  monto desconocido o sin fecha, pagos desconocidos) y su suma `dudas`. Con dudas: «dentro» → «incompleta»,
  «sin límite» → «sin límite · incompleta», «excede» → exceso «al menos» (no exacto). `pastillaAlternativa` muestra
  además el estado financiero (`data-alt-fin`, texto «presupuesto sin confirmar (N montos desconocidos o por revisar)»),
  que antes quedaba tapado por el estado nutricional («Plan no confirmado»).
- **Prueba negativa:** `qa/fase3/r13/01_finanzas.mjs` (grupo FIN-R13), casos 1.1, 1.3, 1.5, 1.9, 1.11, 2.1, 2.3, 2.5.
- **Controles positivos:** 1.8 (reserva 10 % sin dudas → «dentro», saldo 1.000), 1.12 (sin dudas → «dentro», saldo
  5.000), 2.4 (menú barato sin dudas → «dentro»), 2.6 (menú por tienda sin el gasto → sin aviso de montos por revisar),
  1.2 (al aclarar el gasto en 7.000 → excede por 2.000, exacto).
- **Antes / después:** b6b7aa2 8 PASS / 10 FAIL; rama 18 PASS / 0 FAIL.
  - 2.4 y 2.6 fallan «antes» **solo porque falta el campo nuevo** `data-alt-fin` (no detectan el error real); las demás
    8 FAIL sí detectan el error real (estado «dentro»/exacto con un monto desconocido).
- **Regresión relacionada:** FIN-R12, COM-R12, PLA-R12, SIM-R12 19/19 PASS; DIN-R11 74/74 PASS; pytest 93 passed, 1 skipped.
- **Pantallas:** Mi semana, Compras y Presupuesto muestran el estado («incompleta») y el aviso; Inicio (`hoy`) y la
  bienvenida no muestran estado financiero semanal (solo el costo del día): la prueba exige que no digan «dentro de tu
  máximo». No se agregó un indicador nuevo a Inicio (sería funcionalidad nueva).
- **Riesgo residual:** el texto de `estadoEfectivo` para «presupuesto no confirmado» dice «faltan precios o la compra no se
  pudo calcular» también cuando la causa es un gasto desconocido (la pastilla sí da la causa correcta). En el menú por
  tienda, las tiendas con precios faltantes ya eran «incompleta» por eso; el caso 2.5 exige el aviso específico del gasto.
- **Estado real:** CORREGIDO (pruebas en Chromium headless con datos sintéticos).

---

## R12-02 (P0) — Seguridad de la composición desconocida

- **Causa raíz:** la clasificación era **implícita** y por exclusión: un alimento manual era «simple» salvo que su nombre
  mostrara una palabra de proceso conocida (`procesadoManual`, l. 8956 en b6b7aa2; `esEnvasado` l. 8958). Por eso
  «Pollo rebozado», «Pollo inyectado», «Pechuga reconstituida» o «Bocaditos crocantes» eran simples. Una preparación
  propia (`origen:"personal"`) siempre era simple, con o sin ingredientes (l. 8956). Y la exigencia de evidencia
  («producto envasado sin revisar», l. 9084) solo existía **con alergias**: un hogar vegano o con un alimento excluido
  aceptaba cualquier envasado sin revisar. La revisión de etiqueta (`revisionEtiqueta0`, l. 9041) solo guardaba alergias.
- **Reproducción en b6b7aa2 (CMP-R13):** hogar con alergia a maní (titular) y un integrante que no come cebolla: las
  cuatro comidas anteriores y «Guiso de la casa» (preparación propia sin ingredientes) → «compatible». Hogar vegano:
  «Galletas de agua» con código de barras y sin composición → «compatible» (en Alimentos y en la ruta de la tienda).
  Restricción solo del integrante → «compatible». El planificador usaba la receta de «Pollo rebozado».
- **Corrección (una clasificación, no más palabras):** `clasificaComposicion(a)` devuelve `simple`, `preparacion`,
  `procesado`, `desconocida` o `contradictoria`. La regla se invierte: «simple» exige **evidencia positiva**: tabla de
  composición (fdc:/inta:), producto fresco simple de la tienda, o un nombre manual hecho SOLO de alimentos simples
  conocidos (`SIMPLES_NOMBRE`) y palabras neutras (cantidad, color, tamaño, crudo, grado, integral…; las palabras con
  dígitos —tamaños, códigos— no describen composición). Lo que no tiene evidencia es «desconocida». En `compatibilidad`,
  con CUALQUIER restricción del hogar (alergias, dieta o excluidos de cualquier integrante): procesado y desconocida
  necesitan una revisión válida que cubra **todas** esas restricciones (nuevo motivo «composición desconocida (…)»), y
  contradictoria necesita confirmar la composición. La revisión guarda ahora `restricciones` (dieta y excluidos) además
  de `alergias`; la ventana real pregunta por todas y no pide tamaño de envase a lo que no es envasado. La ficha del
  alimento muestra el aviso y el botón también para lo desconocido y con dieta/excluidos.
- **Decisión D13-01 (pendiente de confirmación del propietario):** la evidencia exigida depende del TIPO de restricción.
  Alergias y dietas dependen de ingredientes ocultos: un procesado sin revisión que las cubra no es compatible. Un
  alimento excluido («no come cebolla», «no come colun») es un alimento con nombre: un procesado IDENTIFICADO se sigue
  revisando por su nombre, marca e ingredientes publicados; lo de composición DESCONOCIDA necesita revisión para todas
  las restricciones, también los excluidos. Motivo: en la primera versión (todo envasado exigía revisión con cualquier
  excluido) el menú barato con UNA exclusión quedaba vacío (MENU-R5 lo detectó). Si el propietario quiere que los
  excluidos exijan revisar cada envasado, el cambio es una línea (`env` usa `otrasR` en vez de `dietas`).
- **Prueba negativa:** `qa/fase3/r13/02_composicion.mjs` (CMP-R13), casos 1.* y 3.plan.
- **Controles positivos:** plátanos, pera, tomate, lechuga escarola, pechuga de pollo y huevos anotados a mano →
  simples y compatibles; preparación propia con ingredientes declarados → compatible en los dos hogares; tabla de
  composición → compatible; hogar sin restricciones → «Pollo rebozado» se puede usar (sigue clasificado como
  desconocido); revisión por la ventana real en H1 y H2 → compatible después, no antes.
- **Antes / después:** (primera medición, 24 casos) b6b7aa2 4 PASS / 20 FAIL; rama 24/24. Con D13-01 el grupo tiene 27
  casos (1.rev con dieta, 1.rev-desc, 2.excl, 2.excl-no); la cifra final antes/después está en `resultado_ronda13*.json`.
  - Detectan el error real: 1.pr, 1.pi, 1.pe, 1.bc, 1.prep, 1.veg, 1.veg-tienda, 1.miembro, 1.rev, 2.rev-H2, 2.rev-H1-pr, 3.plan (12).
  - Fallan «antes» **solo porque falta un campo nuevo** (`clase`, de `clasificaComposicion`): 2.pl, 2.pe2, 2.to, 2.le,
    2.pp, 2.hu, 2.prep, 2.h0 (8). En b6b7aa2 su veredicto ya era «compatible».
- **Pruebas históricas ajustadas (diff en la entrega):**
  - r8/15_simulaciones, r8/16_propiedades, r8/17_recorridos, r10/02_etiquetas: los alimentos básicos sintéticos («Arroz QA
    sim», «Arroz QA prop», «Arroz QA j2», «Hojuelas QA10 de arroz») llevan su referencia de tabla `fdc:`; su nombre con
    «QA …» no es identificable. No se cambió ningún esperado. No se agregó «qa» como palabra neutra (sería ajustar la app
    a la prueba).
  - `qa-k` «Producto QA con precio», el alimento base compartido por TODOS los arneses (matriz y rondas 3–13), lleva
    `ref:"fdc:qa-k"` (misma sustitución en cada archivo). ronda4 «Pollo QA, pechuga», ronda7 «Semillas de zapallo QA»
    y la referencia inventada `qa:avena-r7` (→ `fdc:qa-avena-r7`, en el alimento y en su producto de tienda): mismo motivo.
  - r12/02_etiquetas J.2: «Pan amasado» manual pasa de «compatible» a «no» (preparación sin ingredientes, puede llevar
    manteca o leche). Plátanos y pera siguen compatibles (lo que protegía R12-NEW-07).
  - tests/test_db.py: `_globales_seguridad` copia también `PALABRAS_CANTIDAD`; los nombres de tabla del test de alergias
    llevan `ref:"fdc:…"`; el test del planificador exige además que el nuevo motivo de «Mantequilla de maní» cuente
    exactamente 2 (los descartes anteriores, exactos e iguales).
- **Regresión relacionada:** ronda12 completa 158/159 + NA → con J.2 ajustado 29/29 en ETQ-R12; ETQ-R11 18/18; MEZ/ETQ-R10
  42/42; TAB/ETQ/RUT-R9 44/44; PER/ALI/SIM/PROP/REC/INT-R8 131+3 NA → 75/75 + 3 NA en los grupos ajustados; pytest 93 + 1 skipped.
- **Riesgo residual:** `SIMPLES_NOMBRE` es una lista cerrada: un alimento simple real con una palabra que no está
  (p. ej. «Manzana» con variedad en el nombre: «Manzana fuji») queda «desconocido» y pide revisión cuando hay
  restricciones (lado seguro; la variedad en su campo propio no molesta en frutas y verduras). Un hogar con un solo
  alimento excluido ahora pide revisar cada envasado: más trabajo para la persona, coherente con «exclusiones = obligatorias».
  Sin interfaz para anotar ingredientes de un alimento manual: se resuelve con la revisión («Revisé qué contiene»).
- **Estado real:** CORREGIDO (Chromium headless, datos sintéticos).

## R12-03 (P0) — Secciones incompletas: compras recibidas con la despensa pendiente

- **Causa raíz:** la regla de compras de este equipo (`reconciliaComprasLocal`) solo se saltaba si faltaban LAS DOS secciones
  (`SIN_DATOS_PROPIOS.has("compras") && SIN_DATOS_PROPIOS.has("despensa")`). Con las compras recibidas (compromiso + vínculo
  compra → lote) y la despensa todavía pendiente (valor de fábrica `[]`), `reconciliaCompras` recalcula `aDespensa` contra esa
  despensa vacía: el vínculo se borraba y se guardaba (y subía) «compras sin vínculo» y una despensa vacía. Además, si al
  aplicar una sección recibida fallaba el guardado (espacio lleno), `aplicaSeccion0` volvía al valor anterior pero ya había
  quitado la sección de `SIN_DATOS_PROPIOS`: un valor de fábrica quedaba contado como «dato propio».
- **Repro b6b7aa2:** `qa/fase3/r13/03_secciones.mjs` (SEC-R13) 3.1, 3.2, 3.6, 3.7, 3.11 (y 3.5, que no existía: sin estados).
  En 3.7 (dos equipos reales con el servidor de prueba, la despensa responde 500 al bajar): tras recargar C, el vínculo
  desaparece; al reconectar, el lote llega pero ya sin vínculo (la compra queda «comprada» sin lote).
- **Archivo/línea (b6b7aa2):** `app/Mi alimentacion v1.4.html` l.7057 (guardia de `reconciliaComprasLocal`), l.7162
  (`aplicaSeccion0`: `SIN_DATOS_PROPIOS.delete(k)` antes de saber si se guardó).
- **Corrección (rama):**
  - `FALLO_SECCION` + `estadoSeccion(k)` → `pendiente` / `fallo` / `vacia` / `datos`; `seccionFiable(k)` = vacía o con datos.
  - `aplicaSeccion0`: si el guardado falla, la sección queda `fallo` y, si nunca tuvo datos propios, vuelve a `pendiente`.
    `guardar(k)` y una aplicación exitosa la sacan de `fallo`; el cambio de cuenta limpia `FALLO_SECCION`.
  - `reconciliaComprasLocal`: con las compras no fiables no hace nada; con la despensa no fiable hace solo la parte de las
    MARCAS (una compra anulada no revive) y no toca ni guarda la despensa ni los vínculos de las compras que siguen marcadas.
- **Prueba negativa:** 3.1 (orden compras → despensa), 3.6 (recarga), 3.7 (500 en la despensa + recarga + reconexión),
  3.11 (compra anulada con la despensa pendiente: la marca se quita y la despensa NO se guarda), 3.5 (estados).
- **Controles positivos:** 3.3 (orden inverso), 3.4 (las dos recibidas y la despensa recibida vacía: el vínculo a un lote
  inexistente SÍ se limpia), 3.8 (500 en compras), 3.9 (falla de cuota al aplicar la despensa: estado «fallo», vínculo
  intacto, al liberar espacio llega todo), 3.10 (409 al subir: tras combinar, el mismo vínculo y el lote una sola vez).
- **Antes / después:** b6b7aa2 5 PASS / 6 FAIL; rama 11 PASS / 0 FAIL.
- **Riesgo residual:** mientras la despensa siga pendiente en un equipo (p. ej. el servidor nunca la tuvo), los vínculos
  compra → lote de ese equipo no se revisan; quedan como llegaron hasta que la despensa llegue o la persona la guarde.
  Probado solo en Chromium (Playwright) y con el servidor de prueba en memoria, no con D1 real.

## R12-04 (P0) — Compra marcada vs cantidad pendiente

- **Causa raíz:** la marca «comprado» es una por alimento (`S.compras.marcados`) y la lista la trataba como «toda la línea
  comprada»: `vistaCompras` (y `resumenCompra`) daban a una línea marcada `comprarG = necesidad ACTUAL` y la sacaban de lo
  pendiente. Si el plan crecía después, la parte adicional quedaba escondida: no aparecía para comprar, no entraba al
  desembolso (`pendiente`) ni a `cotizaPlan` (que usa la misma lista), y el total de la lista mostraba el costo de la
  necesidad nueva como si ya estuviera comprado.
- **Repro b6b7aa2:** `qa/fase3/r13/04_lineas.mjs` (LIN-R13) 4.1: se compran 100 g (1 envase de 100 g a $500, botón real);
  el plan pasa a 500 g → b6b7aa2: pendiente $0, cotización $0, total $2.500; esperado: pendiente $2.000 (400 g = 4 envases).
- **Archivo/línea (b6b7aa2):** `app/Mi alimentacion v1.4.html` `vistaCompras` (la línea marcada usa `comprarG: mapa[id]`),
  `resumenCompra` (ídem, `confirmada`), botón `[data-marca]` (solo marca/desmarca: no hay cómo comprar «lo que falta»).
- **Corrección (rama):**
  - `comprasMarcadasDe(id)`: las compras (compromisos abiertos) de la semana del plan para ese alimento; `lineaMarcada(id,
    demandas)`: reparte las comidas de la semana entre los lotes COMPRADOS (por la cantidad comprada, con su vencimiento:
    lo ya cocinado de esa compra no se vuelve a pedir; un lote que vence antes de la comida no la cubre) y el resto de la
    despensa apta; devuelve `compradoG` y `faltaG`.
  - la lista muestra la línea marcada por lo comprado y, si falta, una línea aparte «falta comprar: además de lo ya comprado»
    con su precio (envases enteros, granel, tienda elegida) y su botón `[data-marca-extra]`, que crea OTRA compra (su
    compromiso, su monto, su lote). Lo que falta entra a `pendiente`, `cotizaPlan` y `resumenCompra`.
  - «Deshacer» con varias compras anula solo la última (si no se usó) y la marca sigue por las otras.
  - «Anotar lo que pagaste» incluye las líneas «falta comprar»: el pago se asigna solo a esa compra nueva.
- **Prueba negativa:** 4.1, 4.2, 4.3 (compras repetidas), 4.4 (deshacer), 4.6 (lote consumido en parte), 4.7 (vencimiento),
  4.8 (envases de 250 g), 4.9 (granel $3.000/kg), 4.10 (cambio de supermercado), 4.12 (conciliación real).
- **Controles positivos:** 4.5 (menos porciones: nada adicional), 4.11 (marcar sin cambios: una sola compra, $0).
- **Antes / después:** b6b7aa2 2 PASS / 10 FAIL; rama 12 PASS / 0 FAIL.
- **Riesgo residual:** una marca de una versión anterior SIN compromiso, o con cantidad comprada desconocida, sigue la regla
  anterior (cubre la línea): no hay dato de cuánto se compró y no se inventa. Las compras cuentan por la fecha de su
  compromiso (semana lunes–domingo, igual que las finanzas): lo comprado el domingo anterior para esta semana no se descuenta.
  Un consumo del lote comprado FUERA del plan no se resta de lo comprado (se cuenta la cantidad comprada).

## R12-05 (P1) — Lote de una compra anulada presente en las dos copias

- **Causa raíz:** en `reconciliaCompras(antes, …)` (importar y recuperación del respaldo previo a la sincronización), el lote
  que estaba en las DOS copias se unía con `masConsumido` y se conservaba ANTES de mirar si su compra estaba anulada
  (`deAnulada`): un lote de 1.000 g de una compra anulada volvía a estar disponible.
- **Repro b6b7aa2:** `qa/fase3/r13/05_anuladas.mjs` (ANU-R13) 5.1 (importar con el selector real: tras importar, 1.000 g
  disponibles), 5.3 (recuperación interna), 5.4 (evidencia contradictoria: quedaban 600 g disponibles sin aviso).
- **Archivo/línea (b6b7aa2):** `app/Mi alimentacion v1.4.html` `reconciliaCompras`, `if(l){ out.push(masConsumido(l, x)); return; }`
  antes de `if(x.id!=null && deAnulada.has(x.id))`.
- **Corrección (rama):** la anulación se mira primero. Lote de compra anulada sin uso → no vuelve. Con evidencia de uso en
  alguna copia (cantidad menor a la inicial, agotado, reservado o con consumos) → se conserva con su historial (la versión
  más consumida) como **no verificado** y con `revisarCompra` {motivo, desde}: no cuenta como disponible hasta que la
  persona confirme cuánto queda.
- **Prueba negativa:** 5.1, 5.3, 5.4. **Controles:** 5.2 (recarga), 5.5 y 5.6 (compra abierta: el lote sigue disponible,
  el más consumido), 5.7 (sincronizar con dos equipos: A anula y su PUT de la despensa falla; B no queda con el lote).
- **Antes / después:** b6b7aa2 4 PASS / 3 FAIL; rama 7 PASS / 0 FAIL. COM-R12 y PEN-R12 34/34 con el cambio.
- **Riesgo residual:** un lote «por revisar» se ve en la despensa como no verificado; la persona debe confirmarlo (no hay
  aviso nuevo aparte del estado existente de «no verificado»).

## R12-06 (P1) — Mismo número de precios desconocidos ≠ semanas comparables

- **Causa raíz:** `masBarato` (dentro de `planificaSemana`) daba por más barata la semana con presión de precio si su
  desembolso conocido era menor y tenía **igual o menos** ingredientes sin precio. Con 5.000 + 1 sin precio frente a
  10.000 + OTRO sin precio, declaraba la primera más barata con certeza, aunque lo desconocido puede costar cualquier cosa.
- **Repro b6b7aa2:** `qa/fase3/r13/06_comparacion.mjs` (CMP-COSTO-R13) 6.1 — decisión: b6b7aa2 usa la semana con presión.
- **Archivo/línea (b6b7aa2):** `app/Mi alimentacion v1.4.html` `planificaSemana`, `const masBarato = …` (l.~9440).
- **Corrección (rama):** comparación única `comparaDesembolso(a, b)` → `cierta` (A sin faltantes y menor que el mínimo
  conocido de B), `no`, `inconclusa` (A menor en lo conocido pero con faltantes) o `no_verificable`. Solo «cierta» cambia la
  semana. `resumen.comparacionCosto` guarda mínimos conocidos, faltantes y estado; la tarjeta del plan muestra la duda
  («al menos $X + N sin precio … no se puede saber cuál cuesta menos … Pendiente: anota esos precios»).
- **Prueba negativa:** 6.1 (decisión e informe), 6.2 (informe). **Controles:** 6.3 (5.000 sin faltantes frente a 10.000 + 1:
  sí, «cierta»), 6.4 (más cara: «no»), 6.5 (sin cotización: «no_verificable»), 6.6 (la regla en los dos sentidos).
- **Auditoría de la prueba:** en b6b7aa2 las comprobaciones de DECISIÓN de 6.2–6.5 pasan (la decisión ya era correcta);
  sus comprobaciones de INFORME y 6.6 fallan solo porque el campo `comparacionCosto` / la función no existían.
- **Riesgo residual:** con faltantes la semana con presión no se usa aunque probablemente sea más barata; se dice en
  pantalla y el pendiente es anotar los precios.


## R12-07 (P1) — Un contrato final para todos los candidatos del planificador

- **Causa raíz:** solo el SEGUNDO intento (pisoEstricto) pasaba por `verificaCandidato` (todo recalculado desde el plan). El
  PRIMER candidato con presión de precio se juzgaba con su propio resumen (`porDia`): un resumen desfasado o manipulado
  (misma cobertura que la semana sin presión) dejaba pasar una semana con menos cobertura, una receta con alérgeno de un
  integrante, porciones ilegibles, una comida obligatoria faltante o una receta inexistente.
- **Repro b6b7aa2:** `qa/fase3/r13/07_contrato.mjs` (CON-R13) 7.1–7.6: b6b7aa2 usa el primer candidato en todos.
- **Archivo/línea (b6b7aa2):** `planificaSemana`: `peorDia` / `peorSemana` solo desde `cob(ajustado)` (resumen).
- **Corrección (rama):** el primer candidato pasa por `verificaCandidato(ajustado, libre)`; si no cumple, se intenta el
  segundo (que ya pasaba por el contrato) o queda la semana sin presión. Puerta final única: una semana distinta de la sin
  presión se usa solo si `verificaCandidato` la aprueba. `resumen.contratoFinal` = {usada, verificación desde el plan,
  primer candidato, costo comparado (R12-06), finanzas del motor central (estado, desembolso, faltantes, desconocidos)}.
  También la semana sin presión de precio (sin máximo) informa su contrato (`usada: "unica"`). Tolerancias sin cambios
  (2 pp kcal, 1 pp proteína; 7.8).
- **Prueba negativa:** 7.1 (cobertura), 7.2 (alergia de un integrante), 7.3 (porciones), 7.4 (comida obligatoria),
  7.5 (receta inexistente), 7.6 (segundo candidato también recalculado). **Controles:** 7.0 (copia idéntica más barata: se
  usa), 7.7 (informe del contrato), 7.8 (tolerancias).
- **Auditoría de la prueba:** en b6b7aa2, 7.7 falla solo porque `contratoFinal` no existía; 7.1–7.6 detectan el error real.
- **Antes / después:** b6b7aa2 2 PASS (7.0, 7.8) / 7 FAIL; rama 9 PASS / 0 FAIL. PLA-R12, SIM-R12 y FIN-R12 61/61.
- **Riesgo residual:** la semana sin presión (la base) se verifica contra sí misma: comidas y cobertura no tienen otra
  referencia; si la propia base fallara en seguridad o porciones, queda anotado en `contratoFinal.verificacion` pero no se
  reemplaza por otra semana.

## R13-NEW-01 (prueba intermitente) — SIM-R7 «L · respaldo exportado e importado»

- **Qué pasó:** en la regresión con 3 suites en paralelo, L falló una vez (presupuesto 40.000, sin alergia ni registro) y
  pasó al repetirla con la MISMA copia de la app. No depende del cambio: también pasa en R12-03 y R12-04 al repetir.
- **Causa raíz (en la prueba):** el archivo importado se lee de forma asíncrona; la prueba miraba UNA sola vez si la
  confirmación (`#cf-si`) existía y, si aún no aparecía, no confirmaba: la importación nunca se aplicaba.
- **Corrección (solo la prueba, `qa/fase3/ronda7.mjs`):** espera hasta 8 s la confirmación o la importación ya aplicada;
  el esperado (45.678, maní, registro) no cambia. No se debilita: antes podía pasar o fallar por tiempo, ahora mide la app.

## R12-10 (P1) — Persistencia de emergencia (fallan localStorage, sessionStorage y la conexión)

- **Causa raíz:** `espejoRetenidos` calculaba `RET_ESPEJO_OK` (¿quedó la copia temporal de la pestaña?) pero NADIE lo leía:
  con sessionStorage también fallando, el estado decía lo mismo («⚠ Cambios sin guardar») que con copia; recargar perdía
  el cambio sin preguntar; no había respaldo desde el aviso; y la pantalla de privacidad decía «Lo que tenías pendiente
  quedó guardado» aunque no existiera ninguna copia.
- **Repro b6b7aa2:** `qa/fase3/r13/08_emergencia.mjs` (EME-R13) 8.1, 8.3, 8.4, 8.5 (y 8.2, ver auditoría).
- **Archivo/línea (b6b7aa2):** `app/Mi alimentacion v1.4.html` `espejoRetenidos` / `pintaEstadoGuardado` (l.~1135–1164) y
  `render` (aviso de pestaña bloqueada, l.~10459).
- **Corrección (rama):** `estadoPersistencia()` → copia «pestana» (sessionStorage; sobrevive a recargar, no a cerrar) o
  «memoria» (sin ninguna copia). El estado lo dice («⚠ Cambios SOLO en esta pantalla» / «⚠ Cambios sin guardar (copia
  temporal)») y al tocarlo abre un aviso con el texto exacto y **Exportar respaldo de emergencia** (`exportaEmergencia`:
  solo `S` de la cuenta activa, nunca lo retenido de otras cuentas; comprueba que la cuenta no cambió; no necesita el
  almacenamiento). Sin copia, recargar o cerrar pide confirmación (`beforeunload`, aviso estándar del navegador). La pantalla
  de privacidad ya no promete «quedó guardado» si hay retenidos: dice si hay copia temporal o si se pierden.
- **Prueba negativa:** 8.1, 8.3, 8.4 (respaldo con 33.337 y sin «SECRETO-OTRA-CUENTA»), 8.5. **Controles:** 8.2 (solo falla
  localStorage: «copia temporal»), 8.3b (con copia, recargar no pregunta y el cambio vuelve), 8.6 (al volver el espacio el
  reintento escribe y el aviso desaparece).
- **Auditoría de la prueba:** en b6b7aa2, 8.2 falla porque `modalEmergencia` no existe (el error real que mide —no distinguir
  la copia temporal— sí existe: el texto era igual en los dos casos). 8.3b y 8.6 pasan en b6b7aa2 (controles de conducta).
- **Antes / después:** b6b7aa2 2 PASS / 5 FAIL; rama 7/7 (dos veces). PEN-R12 y PRV-R12 21/21 con el cambio.
- **Riesgo residual:** `beforeunload` no se muestra si la persona no interactuó con la página, y en iPhone/Safari puede no
  mostrarse nunca (NO probado: sin WebKit en este entorno). El respaldo de emergencia en un navegador sin descargas queda
  en un cuadro de texto para copiar. Nada de esto recupera un cambio si la persona cierra sin exportar: se dice así.

## R12-08 (P2) — Clasificación uniforme: alimento anotado a mano y fresco de la tienda

- **Causa raíz:** dos reglas distintas para «¿este nombre muestra proceso?». Lo manual (`procesadoManual`) buscaba las raíces
  de proceso al COMIENZO de cada palabra; lo fresco de la tienda (`frescoSinEtiqueta`) las buscaba DENTRO de cualquier
  palabra: «plátano» contiene «lata» → el plátano a granel de la tienda era «envasado» (necesitaba etiqueta) mientras el
  plátano anotado a mano era simple. Además ninguna regla sabía que una palabra que ES una fruta no es un proceso:
  «nectarina» empieza por «néctar» → el nectarín anotado a mano era «procesado».
- **Repro b6b7aa2:** `qa/fase3/r13/09_frescos.mjs` (FRE-R13) 9.1 (plátano: a mano compatible, tienda no) y 9.2 (nectarín a
  mano no compatible con alergia a maní). En b6b7aa2 también fallan 9.5 (pan amasado) y 9.7 (prefijo desconocido), que ya
  corrigió R12-02 (clasificación explícita).
- **Archivo/línea (b6b7aa2):** `frescoSinEtiqueta` (`PROCESADO.test(nm) || PROCESO_EXTRA.test(nm)`, l.~4370) y
  `procesadoManual` (`procRe()`).
- **Corrección (rama):** una sola regla por PALABRA, `palabraProceso` / `muestraProceso`, usada por las dos rutas: la palabra
  empieza por una raíz de proceso (con o sin prefijo conocido) y NO es ella misma un alimento simple conocido (ni una palabra
  del nombre del alimento del catálogo). La marca declarada es etiqueta también en la tienda. Un prefijo desconocido
  («extracongelado») no se reconoce como proceso, pero tampoco es un alimento conocido: nunca deja el producto «simple».
  Las carnes frescas de la tienda siguen necesitando etiqueta (R6-03, sin cambio).
- **Prueba negativa:** 9.1, 9.2. **Controles:** 9.3 (marca), 9.4 (pera), 9.5 (pan amasado), 9.6 (proceso como palabra),
  9.7 (prefijo desconocido), 9.8 (prefijo conocido pegado), 9.9 (carne fresca de la tienda).
- **Auditoría de la prueba:** b6b7aa2 no tiene `clasificaComposicion`; allí la prueba mide la CONDUCTA (veredicto con alergia
  a maní). La primera versión de la prueba daba PASS sin datos cuando no encontraba el catálogo: se corrigió (`noSimple`
  exige un resultado real) antes de usarla.
- **Antes / después:** b6b7aa2 5/9; rama 9/9. CMP-R13 27/27; r8 288 PASS (+3 NO_APLICA, 1 BLOCKED, 1 AUSENTE, igual que
  antes), r9 55/55, r10 71/71, r12 159 + 1 NO_APLICA con el cambio.
- **Riesgo residual:** el catálogo tiene «Nectarines, crudo» en la categoría Bebidas: en la tienda no puede ser «fresco
  simple» (dato del módulo de datos, que no se modifica en esta ronda). Las listas de alimentos simples y de raíces de
  proceso siguen siendo listas: un alimento simple que no está en ellas queda «desconocido» (pide revisión, no se aprueba).

## R12-09 (P2) — Presupuesto sin configurar ≠ $0 ≠ sin límite, en todas las pantallas

- **Causa raíz:** `maxSemana()` devuelve 0 cuando no hay máximo anotado (correcto para el planificador: sin holgura). Las
  pantallas usaban ese 0 como MONTO: «de $0» en Inicio, Mi semana y Compras; «Máximo semanal $0», «Al día $0 máximo»,
  reserva/operativo $0 y «Te pasas del máximo» en Presupuesto; «objetivo $0 · máximo $0» en el resumen del plan. Con «sin
  límite», el panel también decía «Te pasas del máximo» y las equivalencias «$0 máximo» (pres = 0).
- **Repro b6b7aa2:** `qa/fase3/r13/10_presupuesto.mjs` (PRE-R13) 10.1–10.4 (sin configurar) y 10.6 (sin límite: «Te pasas
  del máximo»).
- **Archivo/línea (b6b7aa2):** `vistaSemana` (l.~2254/2309), lista de Compras (l.~2998), `vistaPresupuesto` (l.~6355–6408),
  `tarjetaPanelSemana`/`tarjetaAhorro`, `vistaInicio` (l.~8264/8290), `textoResumenPlan` y los resúmenes guardados.
- **Corrección (rama):** `maxSemanaUI()` → estado «cero» / «monto» / «sin_dato» / «sin_limite» con su texto; todas esas
  pantallas usan ese estado (`data-maximo-estado`). Sin configurar: «Presupuesto sin configurar», barra vacía (no llena ni
  «cerca»), sin reserva/objetivo, panel «Restante del máximo: Presupuesto sin configurar», equivalencias «sin configurar».
  El resumen del plan guarda `maxEstado` y dice «Presupuesto sin configurar: no puedo decir si la semana cabe». `maxSemana()`
  no cambia (el planificador sigue sin suponer holgura).
- **Prueba negativa:** 10.1–10.4, 10.6. **Control:** 10.5 (un máximo ANOTADO en $0 sigue mostrándose $0).
- **Antes / después:** b6b7aa2 1/6; rama 6/6.
- **Riesgo residual:** con «sin límite» la fila «Reserva (0 %)» sigue mostrando $0 (0 % de nada); no confunde el estado.
  Resúmenes de planes guardados ANTES del cambio no tienen `maxEstado`: se muestran como antes hasta volver a armar o revisar.

## Auditoría de pruebas — perfiles SIM (SIMP-R13) y revisión de r1, r4, r5 de `r12/09_perfiles.mjs`

- **r1 (restricciones):** el barrido INDEPENDIENTE de nombres solo admitía plural en «-s»: «camarones», «jureles» o
  «salmones» no se detectaban. Se reforzó en su lugar (`(?:es|s)?`): la prueba solo se vuelve más estricta. Sigue sin mirar
  el texto de ingredientes de alimentos manuales; eso lo cubren CMP-R13 y FRE-R13.
- **r4 (presupuesto):** el esperado se arma con el pendiente de la LISTA de Compras: es otra pantalla del mismo motor
  financiero. Mide coherencia entre pantallas, no un valor independiente. Se conserva tal cual y el valor independiente se
  agrega en SIMP-R13 13.6–13.9 (paquetes enteros × precio + pagado frente al máximo, calculado en la prueba).
- **r5 (desembolso):** compara el desembolso del planificador con el pendiente de la lista: misma observación que r4.
- **SIMP-R13 (nuevo, `qa/fase3/r13/11_perfiles.mjs`):** metas nulas explícitas en menor/embarazo/lactancia (13.1–13.3);
  sin déficit en protegidos (con «bajar» + kcal y proteína manuales el planificador arma la MISMA semana que con
  «mantener»); control adulto con metas numéricas (13.4, para que la prueba no pase en vacío); meta deportiva opcional por
  encima de la necesidad base sin confirmar adecuación (13.5); adecuación nunca confirmada sin protocolo (ningún «apto»);
  finanzas con esperado independiente (13.6–13.9). Rama 12/12 (12 verificaciones; «nunca apto» se exige dentro de 13.1–13.5). No encontró defectos: es cobertura que faltaba.
- **Negativas que detectan errores reales vs. las que fallan por un campo nuevo (b6b7aa2):**

| Prueba | Error real en b6b7aa2 | Falla solo por campo/función nueva |
|---|---|---|
| FIN-R13 | 2.1–2.3, 2.5, 2.7–… (registro R12-01) | 2.4, 2.6 |
| CMP-R13 | reproducciones 1.x, 2.excl | 8 controles que leen `clase` |
| SEC-R13 | 3.1, 3.2, 3.5, 3.6, 3.7, 3.11 | — |
| LIN-R13 | 10 de 12 | — |
| ANU-R13 | 5.1, 5.3, 5.4 | — |
| CMP-COSTO-R13 | 6.1 (decisión) | 6.2–6.5 (informe), 6.6 (función) |
| CON-R13 | 7.1–7.6, 7.9 (7.9 falla en b6b7aa2 porque usa el candidato que no cumple; en la rama antes del arreglo, por R13-NEW-03) | 7.7 (`contratoFinal`) |
| EME-R13 | 8.1, 8.3, 8.4, 8.5 | 8.2 (`modalEmergencia`; el error que mide sí existe) |
| FRE-R13 | 9.1, 9.2 (9.5, 9.7 ya los corrigió R12-02) | — (mide conducta sin `clasificaComposicion`) |
| PRE-R13 | 10.1–10.4, 10.6 | — |
| PRO-R13 | — (preparación, no defecto) | W2, W3, A1 (el mínimo global no existía) |

- NOT_RUN, BLOCKED, NO_APLICA y AUSENTE se informan aparte y nunca cuentan como PASS.

## R13-NEW-02 (observado, P2, NO corregido) — «prefs» queda marcada como pendiente de sincronizar

- **Qué se vio:** al preparar PRO-R13, tras una sincronización correcta (y otra sin nada que subir: `subidas: 0`), `SYNC.sucio`
  sigue con «prefs». Lo mismo en b6b7aa2: no lo causa esta ronda.
- **Causa probable:** después de subir, `sincroniza` compara `descompone("prefs", S.prefs)` con lo sellado (`recs`) y, para
  prefs, no coinciden nunca; la sección se vuelve a marcar pendiente (l.~7409).
- **Efecto:** no se pierde ni se duplica nada (el otro equipo recibe lo subido; no hay subidas extra), pero la marca no se
  limpia. No se corrigió: no está en el mandato y tocar la sincronización exige su propia ronda de pruebas.

## Plan externo — rechazo de escritura por protocolo mínimo (preparado, NO activado)

- **Qué existe desde la 8.ª ronda:** mínimo POR CUENTA (`sync2_proto`): una app más antigua que la que ya escribió en esa
  cuenta recibe 426.
- **Qué se preparó:** mínimo GLOBAL en `worker/index.js` leído de la variable del Worker `PROTO_MINIMO_GLOBAL`. Sin la
  variable (hoy) no hace nada. Con «8», toda escritura con protocolo < 8 (y toda escritura v1) recibe 426 sin guardar nada;
  leer sigue permitido. Valores no válidos (vacío, 0, texto, negativo) = inactivo.
- **Pruebas (PRO-R13, servidor del repositorio sobre SQLite en memoria, NO D1 real):** W1 inactivo igual que antes; W2
  activo rechaza 7 y acepta 8; W3 v1 rechazada y lectura permitida; W4 reintento del mismo envío = 409 sin doble escritura;
  W5 dos escrituras simultáneas = una 200 y una 409; W6 valores no válidos = inactivo; A1 app real: cambio sin conexión →
  rechazo 426 → sigue pendiente tras recargar → al «actualizar» se sube y otro equipo lo recibe. Rama 7 PASS + 1 NOT_RUN
  (D1 real). b6b7aa2: W2, W3, A1 fallan (no tenía el mínimo global).
- **Activarlo exige autorización expresa del propietario** (es configuración de producción en Cloudflare):
  1. publicar primero una versión de la app con `PROTO_SYNC` ≥ N y esperar que los equipos se actualicen;
  2. en Cloudflare › Workers › Settings › Variables, agregar `PROTO_MINIMO_GLOBAL = N` (texto);
  3. vigilar los 426 en los registros del Worker; para revertir, borrar la variable (efecto inmediato, sin migración).
- **D1 real (plan, NOT_RUN):** crear una base D1 de PRUEBA separada (`wrangler d1 create ma-prueba`), un Worker de prueba con
  otro nombre que la use (`wrangler deploy --name ma-prueba --env prueba`), y correr PRO-R13 y SYNC/VER de las rondas 10–12
  apuntando a esa URL con códigos sintéticos. Necesita autorización (crea recursos en la cuenta de Cloudflare; puede tener
  costo dentro o fuera del plan gratuito) y no debe compartir la base de producción.

## Validación externa — BLOQUEADA en este entorno (instrucciones manuales reproducibles)

Este entorno solo tiene Chromium sin interfaz (Linux). **No hay** Safari/WebKit, iPhone, Android ni lectores de pantalla
(VoiceOver, TalkBack, NVDA). Nada de esto se declara probado: en las suites figura como BLOCKED. Para hacerlo a mano:

**Preparación (una vez):** servir la RAMA en un equipo de pruebas, no producción (publicar está prohibido en esta ronda):
`npx serve app -l 8080` en un computador y abrir `http://<ip-del-computador>:8080/Mi%20alimentacion%20v1.4.html` desde el
teléfono en la misma red Wi-Fi. Usar SOLO datos inventados (no la cuenta real).

| # | Dónde | Pasos | Resultado esperado |
|---|---|---|---|
| M1 | iPhone (Safari) y Android (Chrome) | Mi perfil › presupuesto vacío → Inicio, Mi semana, Compras, Presupuesto | Dice «Presupuesto sin configurar»; nunca «de $0» (R12-09) |
| M2 | iPhone y Android | Ajustes del teléfono: llenar el almacenamiento o usar modo privado de Safari; cambiar el presupuesto | El estado arriba dice «Cambios sin guardar (copia temporal)» o «SOLO en esta pantalla»; al tocarlo, «Exportar respaldo de emergencia» descarga o muestra el texto (R12-10) |
| M3 | iPhone (Safari) | Con «SOLO en esta pantalla», recargar | Anotar si Safari pregunta antes de salir. **Safari puede no preguntar nunca**: si no pregunta, registrar como limitación (no como PASS) |
| M4 | iPhone y Android | Compras: marcar un ingrediente como comprado y luego aumentar porciones | Aparece la línea «falta comprar: además de lo ya comprado» con su costo (R12-04) |
| M5 | iPhone con VoiceOver / Android con TalkBack / Windows con NVDA | Inicio → Presupuesto → «+ Anotar gasto» → guardar; luego tocar el estado «Cambios sin guardar» | Se anuncian el nombre de cada botón y el estado; el diálogo se lee; el foco vuelve al botón al cerrar |
| M6 | Teléfono sin conexión (modo avión) | Cambiar algo con cuenta sincronizada; volver a conectar | El cambio se sube al volver (no se pierde) |

Registrar por fila: equipo, sistema y versión, navegador y versión, fecha, PASS/FAIL y una captura. Un resultado que no se
pudo observar se anota NOT_RUN, nunca PASS.

## R13-NEW-03 (P0, regresión de ESTA ronda, causada por R12-07) — el planificador se caía con perfiles protegidos

- **Cómo se encontró:** primera pasada de la regresión completa: `tests/test_qa_perfiles.py` (perfil J, 16 años, máximo
  $20.000) y la matriz P09 (embarazo) fallaron con `TypeError: Cannot read properties of null (reading 'k')` en
  `planificaSemana`. Ninguna prueba de la ronda 13 lo había visto: todas usaban adultos, o protegidos sin presión de precio.
- **Causa raíz:** R12-07 hizo que un PRIMER candidato que no cumple el contrato abriera el segundo intento
  (`peorSemana = true`). En un perfil protegido (`seg`: menor, embarazo, lactancia) no hay cobertura semanal numérica
  (`cobSemana` devuelve null) y el segundo intento la lee. En b6b7aa2 `peorSemana` nunca era verdadero con `seg`, así que
  esa rama no se usaba.
- **Repro:** CON-R13 7.9 (perfil de 16 años; el primer candidato pierde el 30 % de una comida): en la rama antes del arreglo
  da FAIL con ese mismo error; `tests/test_qa_perfiles.py` y la matriz P09 también.
- **Archivo/línea:** `planificaSemana`, `if(!v1.ok && !peorDia) peorSemana = true;` (l.~9503).
- **Corrección:** con `seg`, un primer candidato que no cumple el contrato no se usa: queda la semana sin presión y no hay
  segundo intento, como en b6b7aa2. El resumen avisa «No reduje las porciones para cuadrar el presupuesto», igual que con el
  contrato final. Tolerancias sin cambio.
- **Prueba negativa:** CON-R13 7.9. **Control:** CON-R13 7.10 (mismo perfil sin montajes y $20.000: hay semana, metas
  nulas, nada «apto»; pasa con y sin el defecto porque ahí el candidato real cumple el contrato, así que es CONTROL, no
  repro). Las otras repros son `test_qa_perfiles` (8/8) y la matriz P09 (PASS).
- **Antes / después:** CON-R13 antes del arreglo 10 PASS / 1 FAIL (7.9); después 11/11. Matriz 25/3 → 26/2 (C01, C02
  como en la ronda 12). pytest 87/6 → 93 + 1 omitida.
- **Lección para la auditoría:** la prueba de la propia corrección (CON-R13) no cubría perfiles protegidos. Solo la
  regresión completa con suites antiguas lo detectó. Por eso no se declara nada terminado sin la regresión completa.

## Primera pasada de la regresión completa: los otros 5 fallos de pytest (causa y corrección, sin ocultar ninguno)

| Prueba | Causa | Corrección | ¿Error de la app? |
|---|---|---|---|
| `test_qa_perfiles.py::test_perfiles_de_punta_a_punta_en_navegador` | R13-NEW-03 | arriba | **sí** |
| `test_db.py` ×3 (planificador aislado) | el bloque del planificador se prueba sin la app completa; R12-08 agregó `palabraProceso`/`muestraProceso` (globales nuevas), R12-09 llamó a `maxSemanaUI()` y R12-07 hizo que el contrato (que usa `repartoComida` → `miembrosHogar`) corra también para el primer candidato | la lista de globales que la prueba copia TAL CUAL del HTML suma las 3 nuevas (cambio de prueba, en el diff); en la app, `palabraProceso` en una línea (solo formato) y `typeof … === "function"` antes de `maxSemanaUI` y `repartoComida` (el planificador ya usa esa forma con `cotizaPlan` y `miembrosHogar`) | no (en la app completa esas funciones siempre existen) |
| `test_db.py::test_alergias_sin_falsos_negativos_conocidos` | mismas globales de R12-08 | misma lista | no |
| `test_qa_fase2.py::test_modo_seguro_…` | busca el TEXTO `const sinMax = u.maximo==null \|\| u.sinLimite===true;`; R12-09 agregó una segunda variable en esa misma línea | la app vuelve a declarar `sinMax` sola en su línea (la prueba no se tocó) | no |

- **Riesgo residual:** con el `typeof miembrosHogar` en `verificaCandidato`, una prueba aislada sin `miembrosHogar` ya no
  comprueba la porción de los protegidos. En la app completa siempre existe; las rondas 12 y 13 la comprueban en el navegador.
