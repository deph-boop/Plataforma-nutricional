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
