# Auditoría 11 (R22) · pruebas históricas modificadas

Regla del mandato (R22-AUD-13): no se quita ninguna prueba negativa antigua. Una expectativa solo cambia con un contrato explícito
(del propietario o del auditor). Cada cambio queda aquí con su motivo. El diff completo, contra el punto de restauración `19cc874`
(código `aafe390`), está en `CAMBIOS_PRUEBAS_HISTORICAS.diff`.

| Archivo / prueba | Qué cambió | Por qué | ¿Cambia lo esperado? |
|---|---|---|---|
| `r14/12_auditoria6.mjs` · AUD6C.C2 | Nada en C2. Se **agrega** C2d. | R22-AUD-13: la negativa de C2 no publica envase y su control sí. Desde R21-AUD-03 podía bloquearse por el envase desconocido y no por el maní. C2d repite la negativa con 500 g, unidad g, composición declarada y el mismo precio y tienda que el control. Exige el motivo del maní en cada ruta que da motivo y «no» en las que solo dicen sí o no. | No. C2 queda igual y C2d es una prueba nueva más estricta. |
| `r14/19_auditoria7fg.mjs` · AUD7.F19 | La limpieza borra también los registros propios de cada fallo (`claveFallo()+"/<sección>/<op>"`). Almacenamiento lleno también para esas claves. | R22-AUD-09: la marca de fallo pasó a registros indivisibles por acto. La lista es solo un espejo. Sin esto, la limpieza dejaba fallos de un caso anterior y la simulación de «lleno» no cubría la clave nueva. | No. Mismas condiciones; el montaje cubre las claves nuevas. |
| `r14/22_auditoria9b.mjs` · AUD9B.11a | El mismo cuerpo se corre 3 veces: ids de equipo sorteados (la original, sin cambios), fijos A<B y fijos B<A. | R22-AUD-13 (M43): el desempate de la unión usa el id de equipo. Con ids sorteados, el mutante se detectaba o no según el sorteo. | No. Se agregan dos corridas con el mismo criterio. |
| `r14/24_auditoria9d.mjs` · ayudas `__limpiaFallo9d`, `__lleno9d` | Mismo motivo que AUD7.F19. | R22-AUD-09. | No. |
| `r14/27_auditoria10b.mjs` · AUD10.B6i | 3 corridas: sorteados, A<B y B<A. | R22-AUD-13 (M83). | No. |
| `r14/31_auditoria10f.mjs` · `__guardada10f`, lleno, AUD10F.12e, privacidad 14h | `__guardada10f` lee los registros propios. Lleno cubre `…/fallo_sec/…` y `…/borrar_int/…`. 12e se corre con ids sorteados, C menor y C mayor. 14h busca las claves nuevas. | R22-AUD-09/10 (formato nuevo) y R22-AUD-13 (M89). **Error propio:** un comentario puesto a mitad de línea tapó `await prep(...)` en `PREPARA`, y la primera pasada dio 18 FAIL de AUD10F (`__p10f is not defined`). Se corrigió en `84bb440`. | No. |
| `r14/34_auditoria10i.mjs` · AUD10I.18a | «Una vez» se exige **exacto** (`=== total`, antes `<= total`, que aceptaba 0). La memoria se vacía antes para que la pasada sea en frío. | R22-AUD-13, pedido literal del auditor. | Sí, **más estricto**. |
| `ronda14.mjs` · `dosEquipos`, `equipoNuevo` | Parámetro opcional `devs` / `dev` para fijar el id de equipo. Sin él, igual que antes. | R22-AUD-13. | No. |
| `r14/06_textos.mjs` · E.26.2 | El control fija el máximo ACTUAL en $0 (`__presActual: 0`) además del resumen con $0. La condición antigua (resumen con $0 y máximo actual de $40.000 → se veía «máximo $0») queda como **negativa** E.26.2b: no debe verse el $0 guardado; debe verse «máximo actual $40.000» y el aviso de que cambió. | Contrato del auditor R22-AUD-05: la tarjeta usa el máximo de AHORA (`maxSemanaUI`), no el guardado. | Sí, por contrato explícito del auditor. La negativa conserva lo antiguo. |
| `tests/test_qa_fase2.py` · `test_modo_seguro_no_deja_dias_muy_chicos_y_sin_presupuesto_no_es_exceso` | Comprobaba el texto `const sinMax = u.maximo==null || u.sinLimite===true;`. Ahora exige que ese texto NO esté y que esté `sinMax = muR.estado==="sin_limite"`, con `maxSemanaUI` devolviendo «sin_limite» solo si se eligió y «cero» para $0. | R22-AUD-05 (la misma regla, leída del estado actual). Falló en la primera pasada (1 failed). | Misma regla; cambia el texto que la representa. |

Pruebas que la primera pasada mostró con el contrato antiguo y que **no** se tocaron, porque eran regresiones del código: MENU-R5 R4-09, TAB-R9 caso 8, MEZ-R10 caso 6 y CUA-R8 «reemplazada». Se corrigió la app (`84bb440`).

## Etapa 3: pruebas de esta ronda cambiadas después de la segunda pasada

Diff completo contra `5022e40` (el commit de la segunda pasada) en `CAMBIOS_PRUEBAS_ETAPA3.diff`.

| Archivo / prueba | Qué cambió | Por qué | ¿Cambia lo esperado? |
|---|---|---|---|
| `r14/35_auditoria11a.mjs` · ayudas `__mira22` y la medición de A2 | Usan `__disG22` (ayuda de la prueba, misma cuenta: gramos en disputa abierta del lote) en lugar de `disputaLoteG` de la app. | R22-AUD-13 (M44v2): `disputaLoteG` no tenía llamadas en la app y se quitó. Solo estas dos ayudas de medición la usaban. | No. Misma cuenta, ahora dentro de la prueba. |
| `r14/35_auditoria11a.mjs` · AUD11.A1k | Prueba nueva (verbos que agregan con objeto). | M101c sobrevivió a la primera corrida de mutación. | Prueba nueva, más estricta. |
| `r14/36_auditoria11b.mjs` · AUD11.B9f, B10j–B10p | Pruebas nuevas, al final del grupo AUD11B-R22. Ninguna prueba anterior del grupo cambió. | Mutantes sobrevivientes M109d, M110a–d y las fallas R22-NEW-08 y 09. | Pruebas nuevas. |
