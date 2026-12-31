# Auditoría 12 · cambios en pruebas históricas (contrato)

Regla del mandato (§6): un cambio de contrato conserva la entrada original como NEGATIVA y se justifica con su diff.
Ninguna prueba se quitó. Ninguna tolerancia se aumentó. Los diffs exactos están en `cambios_pruebas/`.

Las tres pruebas cambiadas se corrieron sobre el candidato 6b12c20 y sobre el arreglo. Sobre 6b12c20 fallan
(`corridas/historicas_cambiadas_candidato_6b12c20/`), porque 6b12c20 aprobaba esas entradas. Sobre el arreglo pasan.

| Prueba | Entrada (sin cambios) | Antes | Ahora | Por qué (regla, no código) |
|---|---|---|---|---|
| AUD10.A5g (c11) · `26_auditoria10a.mjs` | «No es necesario agregar leche.» con alergia a leche | control: compatible | negativa: sin confirmar («los pasos agregan leche») | R23-AUD-01: «No hace falta agregar leche» y «Es opcional agregar leche» son negativas del mandato. «No es necesario» dice lo mismo: la leche es opcional, así que la receta puede llevarla. No es una prohibición. |
| AUD11.A1k (conArticulo) · `35_auditoria11a.mjs` | «Cocina el choclo.» + «Cubre con la pasta de choclo.» con alergia a trigo | control: compatible | negativa: sin confirmar («los pasos agregan trigo») | R23-AUD-03: el artículo no prueba que la preparación exista. Cocinar no forma una pasta, así que la pasta no tiene antecedente. El mandato pide conservar esta entrada como negativa. **Control nuevo:** «Muele el choclo.» y luego «Cubre con la pasta de choclo.» → compatible (antecedente en un paso anterior). |
| AUD11.A1d (sinObjeto) · `35_auditoria11a.mjs` | pasos `["Agrega"]` | control: compatible (se juzgaba solo por los ingredientes) | negativa: sin confirmar («instrucción incompleta») | R23-AUD-03 pide revisar los pasos vacíos o incompletos. «Agrega» sin objeto agrega algo que no se dice, y lo ambiguo no se confirma. **Control nuevo:** «Agrega la zanahoria.» → compatible. Sin pasos (`[]`) se sigue juzgando por los ingredientes: no hay ninguna instrucción que agregue algo. |

## Regresión propia encontrada y corregida (no es un cambio de contrato)

- **AUD10I.18n-AB/BA.** Los pasos dicen «Agregar la leche de espelta» y lo declarado es «Bebida de espelta». El arreglo de R23-03
  exigía que «la X de Y» estuviera declarada tal cual o formada antes, y dejó de aprobar esta receta.
  - Se corrigió en el código: leche, bebida y yogur «de Y» nombran el mismo producto (la misma equivalencia que ya usa
    `AMBIGUO_RE`). Lo declarado se evalúa con su propia composición.
  - La prueba no se tocó.

## Pruebas nuevas cuya primera versión estaba mal (errores propios, conservados)

- **AUD12.A1c** (`40_auditoria12a.mjs`). La primera versión tenía un control «ni crema». Por la regla R21-NEW-06, «ni»
  extiende la negación y deja la crema sin confirmar, así que ese control estaba mal y se quitó.
  - Corrida conservada: `corridas/aud12a_candidato_primera_version_con_errores_de_montaje.json`.
- **AUD12.A2c y A3c.** A la bebida y a la harina declaradas les faltaba el envase. Sin envase no hay etiqueta que revisar, así que
  el control no podía pasar. Se agregó el envase.
- **AUD12.A4a.** La ayuda `__rutas23` llamaba a `__adulto()`, que borra las alergias. Ahora recibe las alergias.
- **AUD12.B1c.** El filtro de la condición dejaba fuera los registros «ABC…» (se corrigió el filtro, no lo esperado).
  - Corrida conservada: `corridas/aud12b_bloqueB_primera_con_error_de_filtro.json`.
- **AUD12.D10b.** La primera versión esperaba que, si fallaba solo «prefs», la receta quedara guardada y la entrada siguiera por revisar.
  - Se cambió ANTES de corregir el código, por la regla «no confirmar ni retirar hasta que todo esté comprometido» y «sin duplicados»:
    una receta viva sin sello y con su entrada por revisar vuelve como «copia anterior» y crea una segunda entrada. Ahora es todo o nada.
  - Corrida de la primera versión sobre 6b12c20: `corridas/aud12d_candidato_6b12c20.json`.
- **AUD12.E10d.** Su condición previa («A ya tiene la entrada antes de sincronizar») era errónea: la entrada se crea al sincronizar.
  - Se quitó la condición.
  - La carrera real que buscaba quedó como **AUD12.E10f**: reproduce la pérdida en 6b12c20 y en el arreglo previo a NEW-09.

## Bloque D (R23-AUD-07/08/09)

- Ninguna prueba histórica cambió. La ronda14 completa con los Bloques A–D dio 680 PASS, 0 FAIL y 1 NO_APLICA
  (`corridas/ronda14_bloquesABCD.json`). Las de Explorar que se creía que podían romperse (AUD11.D4a, rendimiento AUD10*/R21,
  `tests/test_db.py:911`) pasan sin tocarlas.
- Pruebas nuevas cuya primera versión estaba mal (`45_auditoria12f.mjs`, errores propios del montaje, no de lo esperado):
  - ids con `slice(7)` en vez de `slice(6)` (F7b, F8a, F9b);
  - barras invertidas simples dentro de las funciones de la prueba (`\s`, `\d` se pierden en el texto: hay que escribir `\\s`);
  - F9h: el menú de prueba no tenía solución con esos productos (se rehízo con arroz, lentejas, aceite y leche);
  - la expresión `/^10\b/` no calza con «10g» (se usa `/^10(?!\d)/`);
  - F9j: con todos los productos sin grasa el menú no tenía solución; con solo el arroz sin grasa el menú no elegía arroz
    (`falta: []` era correcto, lo confirmó una sonda). Versión final: sin hidratos todos y sin grasa las verduras.
  - Corrida conservada: `corridas/aud12f_bloqueD_primera_con_error_de_regex.json`.

## Bloque E (R23-AUD-11): pruebas débiles reforzadas SIN tocar la original

Regla: la prueba original queda igual (ni su entrada, ni lo esperado, ni su nombre); el refuerzo es un caso NUEVO al lado, con lo
esperado escrito a mano. Todos fallan en 6b12c20 donde corresponde y pasan en el arreglo (`corridas/refuerzos_*`).

| Original | Lo que el auditor dijo que le faltaba | Refuerzo nuevo | 6b12c20 | Arreglo |
|---|---|---|---|---|
| AUD11.D8a (`38_auditoria11d.mjs`) | cambia la cantidad del lote, no su verificación ni la reserva | **AUD11.D8a2**: lote deja de estar verificado → «datos»; reserva de $5.000 → «presupuesto»; compromiso de 500 g → rechazo; nada cambia | FAIL (el lote no verificado se aplicaba: `verif.ok: true`) | PASS |
| AUD11.D11a | compara Explorar con el cálculo directo (los dos podían estar mal) | **AUD11.D11a2**: veredicto ESPERADO a mano en cada lado: compatible antes; «desconocido: receta que se contradice» con motivo que nombra la leche después | PASS (el defecto de D11a ya estaba corregido en 6b12c20) | PASS |
| AUD11.D4a | sin cantidad ilegible ni ingrediente «no se cobra» | **AUD11.D4a2**: cantidad «mal» → «precio desconocido»; Sal REAL sin precio → «≥ $500 /porción»; control 100 g + 2 g → «$510» exacto | FAIL («$0 /porción», «$500» exacto) | PASS |
| AUD11.D7a / D7b | sin hidratos ni grasas en Explorar | **AUD11.D7c**: ficha de Explorar con hidratos y grasas desconocidos → «≥» y «—»; perfil protegido sin «% del día» | FAIL («0g», «0% del día») | PASS |
| AUD6C.C2d (`12_auditoria6.mjs`) | el motivo nombra el maní, pero el bloqueo podría ser por otra cosa | **AUD6C.C2e**: cada motivo nombra el maní y NINGÚN otro bloqueo; sin la alergia (y nada más) se ofrece en las 6 rutas | PASS | PASS |
| AUD11.B9f (`36_auditoria11b.mjs`) | es serial, no la carrera de R23-06 | sin refuerzo nuevo: la carrera la prueban AUD12.D6a/D6b/D6c (pestaña real) y los mutantes M126*; se dejó un comentario en B9f que lo dice | — | — |
| AUD11.B10m | sin fallo de persistencia en la restauración | sin refuerzo nuevo: es AUD12.E10a (misma preparación, el teléfono no deja guardar); comentario en B10m | — | — |
| E.26.2b / 18a | (el auditor confirma: E.26.2b conserva la negativa del máximo antiguo; 18a es más estricta) | sin cambios | — | — |
| `tests/test_qa_fase2.py` | guardas estructurales (buscan texto), no prueban comportamiento | sin cambiar ninguna aserción: el encabezado del archivo dice cuáles son guardas estructurales y que no cuentan como evidencia funcional | — | — |

D11a2 y C2e pasan también en 6b12c20: reforzaban pruebas que estaban débiles, no defectos abiertos. Se declara así, sin
presentarlos como negativas.

**Error propio en un refuerzo (conservado):** la primera versión de D11a2 esperaba «incompatible». El contrato vigente desde R22-AUD-01
es que unos pasos que agregan un alérgeno NO declarado dan «desconocido: receta que se contradice» (bloquea igual que incompatible).
Lo esperado se corrigió a ese contrato (no al resultado): `corridas/refuerzos_AUD11D_primera_con_D11a2_esperado_mal.json`.

## Bloque E (R23-AUD-12): SWR-R22 pasa a ser una fábrica (sin cambiar lo que prueba)

- `37_auditoria11c.mjs`: el cuerpo de SWR-R22 queda en `fabricaSWR({ANT, GRUPO, HALLAZGO, SOLO_NUEVA})`. Con los valores de la
  auditoría 11 (`aafe390`, `SWR-R22`, `R22-AUD-12`, `leeRegistrosFallo`) los textos y las condiciones son los mismos de antes. Lo
  único que cambia en la reproducción SWR.6 es cómo se pregunta si existe la función del código nuevo: `typeof window[f]` en vez de
  `typeof leeRegistrosFallo` (las funciones declaradas viven en `window`, así que es lo mismo). Diff: `cambios_pruebas/37_auditoria11c.diff`.
- `46_auditoria12g.mjs` (nuevo): `SWR-R23` = la misma prueba contra la versión anterior REAL 6b12c20, con `reclaveRevisar` (solo
  existe desde el Bloque C) para la reproducción.
