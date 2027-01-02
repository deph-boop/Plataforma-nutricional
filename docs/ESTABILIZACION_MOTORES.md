# Estabilización por motor (auditoría 14)

Mandato: `qa/fase3/regresion_r14/auditoria_14/MANDATO_AUDITORIA_14.txt`. Matriz legible por máquina: `qa/fase3/contratos_motores.json`
(una fila por hallazgo, con motor, causa, funciones, rutas, reproducción en la base, estado, prueba, control, commit y riesgo).

Base: código `636d0c9`, evidencia `2d519d5`, HTML `5224d679ef54ba4505053f6f2ff41c9f69a96f7bfc0cdc492eb74f1c158216e9` (1.385.611
bytes), r17. Punto de restauración: rama `respaldo/antes-auditoria14` (= `2d519d5`).

Regla de trabajo: se cierra una **familia** por su causa común, no una frase. Cada bloque: reproducción en la base con oráculo escrito
a mano → arreglo en el motor → consumidores revisados → negativas que fallan en la base por la razón correcta → controles positivos
→ rutas → mutantes de la causa común → suites relacionadas. Estados: CERRADO (motor), PARCIAL, ABIERTO, NO REPRODUCIDO, PENDIENTE
EXTERNO.

## Motores y hallazgos

| Motor | Hallazgos nuevos | Históricos de la misma familia | Reproducción en la base |
|---|---|---|---|
| PERSISTENCIA (diario, marcas de fallo, estado fiable) | R25-AUD-09, R25-AUD-10 | R24-06, 07, 11; R21-12, 13, 14; R22-09, 10 | `reproduccion/salidas/r25_bloqueA_base.json` (09 y 10 por INYECCIÓN controlada con IndexedDB real) |
| DECISION (ventana de confirmación) | R25-AUD-11 | R24-05, R21-11 | ídem (motor) |
| SEGURIDAD_RECETA (pasos: acción, objeto, polaridad, referente, procedencia) | R25-AUD-01, 02, 03, 04 | R24-01, 02, 03; R23-01…03; R22/R21 | `r25_bloqueB_base.json`: 12 de 18 casos no coinciden con lo esperado (incluido el falso positivo conservador de la doble prohibición) |
| PORCIONES_NUTRICION | R25-AUD-05, 06, 07 | R24-08, 09, 10 | `r25_bloqueCDE_base.json` |
| INVENTARIO | R25-AUD-12 | R24-04 | ídem (motor; ruta de interfaz no demostrada) |
| PRECIOS | R25-AUD-08 (= R24-NEW-13) | — | ídem: 5.000 en vez de 5.600 en las 5 variantes |
| EVIDENCIA | R25-AUD-13 | R24-12 | revisión estática |

Orden de trabajo (mandato §3.J): A persistencia/decisión → B seguridad de recetas → C porciones y nutrición → D inventario → E precios
→ F evidencia, versión, regresión consolidada.

(Las secciones de cada motor —consumidores, contrato, arreglo, pruebas, estado— se agregan al cerrar su bloque.)
