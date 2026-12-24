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
