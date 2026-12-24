# Registro de trabajo · 12.ª ronda (estabilización profunda)

Bitácora REANUDABLE: si la sesión se corta, se sigue desde «Siguiente paso exacto». Datos sintéticos; nada publicado.

- Rama: `qa/fase-3-p0` · PR #4 (borrador, sin fusionar) · PR #5 sin tocar.
- Base auditada: código `4bcb714`, evidencia `a57138e`; HTML SHA-256 `f21ca98116df32a62588a5b63f056f96ef6d2427fc92b45f6925ee7d86d48a5e` (931.705 bytes), verificado.
- Copia inmutable de la base para las pruebas «antes»: carpeta temporal `antes4bc/` (solo lectura, SHA verificado). Se ejecuta con
  `--app=<antes4bc>/app --worker=<antes4bc>/worker/index.js`.
- Arnés: `qa/fase3/ronda12.mjs` (copia de `ronda11.mjs`, grupos en `qa/fase3/r12/`).

## Estado por bloque

| Bloque | Hallazgo | Estado | Commit |
|---|---|---|---|
| A | R11-01 factibilidad con desembolso real | corregido y probado (FIN-R12 21/21; en 4bcb714 8/21) | (pendiente) |
| B | R11-02/R11-06 evidencia de revisión de etiquetas | pendiente | |
| C | R11-03 privacidad global de la interfaz | pendiente | |
| D | R11-04 cambios pendientes con fallos de almacenamiento | pendiente | |
| E | R11-05 reconciliación compras/pagos/inventario | pendiente | |
| F | R11-07 pisoEstricto: ramas de rechazo | pendiente | |
| H | R11-08 versiones antiguas / SW | pendiente | |
| I | R11-09 / R11-10 | pendiente | |
| G | simulaciones (20 perfiles) | pendiente | |
| M | regresión completa | pendiente | |
| J/K/L/O/P/Q | auditoría, tamaño, mutaciones, docs, cierre | pendiente | |

## Bloque A · R11-01 (P0)

- Causa raíz: `finalizaPlan` entregaba a `F3.finanzasAlternativa` la caja PROPORCIONAL (`cajaSemana`: precio × gramos usados,
  menos despensa) en vez de la compra en envases completos (lista de Compras). El segundo intento de `pisoEstricto` y la
  elección final (`noAbarata`) también comparaban la caja proporcional.
- Solución: `cotizaPlan(plan)` (contrato único; separa consumo, caja, desembolso y desembolsoSinPrecio; no modifica `S`);
  `anotaCaja`, `finalizaPlan`, el segundo intento y `noAbarata` lo usan.
- Pruebas: `qa/fase3/r12/01_finanzas.mjs` (FIN-R12): A1 catálogo real (perfil P01: antes «dentro» con 32.444 y compra 59.122;
  después «excede» 18.473 = 59.122 − 40.649), A2 (+ reserva 10 %), A3, A4, A5 (+ lote vencido), A6, A7 (+ control sin límite), A8
  (mes, mes faltante, cruces dic/ene y ene/feb), A9, A10, control de no modificación, planificador real, recarga.
- Mutación: entregar otra vez la caja proporcional → FIN-R12 6/21 (detectada).
- Prueba histórica modificada: `qa/fase3/r11/04_dinero.mjs` (R10-09 planificador): el esperado usaba `r.caja` (proporcional) =
  el error R11-01; ahora usa la compra pendiente de la lista de Compras del plan entregado. En 4bcb714 la prueba falla (18/19), después pasa (19/19).

## Siguiente paso exacto

Commit del bloque A; luego bloque B (R11-02/R11-06): leer `procedenciaRevision`/`etiquetaVigente` y escribir `r12/02_etiquetas.mjs`.

## Riesgos conocidos

- `cotizaPlan` calcula la lista completa: el planificador hace hasta 3 cálculos más por armado (medir en bloque K).
- El menú barato calcula su compra con sus propios productos (`compraHogarMenu`, envases completos): no es un plan de recetas;
  se revisa su coherencia en el bloque A10/G.
