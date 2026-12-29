# Auditoría 9 · cambios en pruebas históricas (bloques A a E)

Diff exacto: `cambios_pruebas_historicas.diff` (contra ae9c024). No se quitó ninguna aserción, no se cambió ninguna tolerancia y
ningún caso pasó de «debe fallar» a «puede pasar». Cada cambio sale de un contrato nuevo del mandato de la auditoría 9, no del
resultado del código.

## Contrato que obliga a cambiarlas

1. **R20-AUD-01 (mezcla incompleta ≠ confirmada).** Un ingrediente que nombra un producto hecho de varias cosas («salsa de
   tomate», «tortilla de papas», «base de tomate», «almuerzo completo de verduras») sin su propia lista no es una composición
   confirmada. Antes contaba como «simple» y la preparación quedaba confirmada.
2. **R20-AUD-05 (lo habitual ≠ lo declarado).** Un plato que *suele* llevar el alérgeno («crepe» → trigo, «salsa golf» → huevo,
   «tortilla de papa» → huevo), sin composición declarada, ya no sale «contiene X» (eso afirma lo declarado). Sale
   «puede contener X («plato» suele llevarlo y su composición no está declarada…)». La receta **sigue sin ser compatible**: el
   estado pasa de `incompatible` a `desconocido` y se excluye igual en todas las rutas (directo, tarjeta, filtro, compra, ficha,
   sustituto: AUD9.A5a/A5b y `__rutas9`).

## Cambios, uno por uno

| Prueba | Antes | Ahora | Por qué sigue probando lo mismo |
|---|---|---|---|
| AUD.11 (07) | «pollo, salsa de tomate, cebolla» → compatible con maní | «pollo, salsa de tomate (tomate, sal), cebolla» → compatible | Control: una preparación propia que nombra una salsa no se trata como envasado. Con la salsa sin su lista ya no puede ser control positivo (contrato 1). |
| AUD2.6f (08) | «pollo, salsa de tomate, arroz» | «pollo, salsa de tomate (tomate, sal), arroz» | Igual que AUD.11. |
| AUD3.1g (09) | «tortilla de papas» (trigo) y «base de tomate» (pescado) | «tortilla de papas (papa, huevo, aceite, cebolla)» y «base de tomate (tomate, cebolla, sal)» | El control prueba que la regla del trigo no confunde «tortilla de papas» con «tortilla de harina», y que la del pescado no confunde «base» con «bass». La palabra sigue presente; solo se declara la mezcla (contrato 1). |
| AUD4.2b–d (10), AUD5.4a–b (11), ayudante `__v4` / `__v5` | «por restricción» = el motivo empieza por «contiene/tiene/no es» | además acepta el motivo de la regla del plato: `^puede contener X («plato» suele llevarlo` | Estas pruebas exigen «no compatible POR LA ALERGIA» (no por «composición desconocida» genérica). El motivo nuevo es de la regla de esa alergia y nombra el alérgeno (contrato 2). |
| AUD4.2e (10) | «tortilla de papas» (trigo) | «tortilla de papas (papa, huevo, aceite, cebolla)» | Como AUD3.1g. |
| AUD5.4c (11) | «tortillas de maíz», «tortilla de harina» (huevo); «tortilla de papas», «almuerzo completo de verduras» (trigo) | las mismas con su lista entre paréntesis | El control prueba que la regla del huevo no toma «tortilla de maíz/harina» y que la del trigo no toma «completo» (adjetivo) por el «completo» chileno. La palabra sigue; se declara la mezcla (contrato 1). |
| AUD7.A6a (17) | «Tortilla de papa» (plato, sin composición) → `incompatible` con «huevo» | → `desconocido` con un motivo que nombra «huevo» | Sigue excluida por la alergia al huevo; ahora dice que es lo habitual del plato, no lo declarado (contrato 2). |

## Comprobación

- En 9bacad6 (base auditada) estas pruebas pasaban; en la rama pasan con los cambios.
- La primera corrida completa con las correcciones del bloque A y las pruebas viejas (`resultado_ronda14_bloqueA_primera.json`)
  dio 13 FAIL. Dos eran **defectos de mis propias correcciones**, no del contrato, y se corrigieron en el código sin tocar la
  prueba: «frutas secas, avena» quedaba desconocido con una exclusión «carne seca» (AUD4.3a: lo que solo «puede llevar
  sulfitos» se tomaba como una mezcla) y «mezcla de arroz y quínoa» (AUD7.A4 g: una mezcla que nombra lo que mezcla). Los otros
  11 son los dos contratos de arriba. Aparte, al medir el vocabulario estricto con 168 palabras comunes de recetas caseras, 23 no
  se reconocían; se agregaron (control nuevo AUD9.A12).
- Las pruebas nuevas de la auditoría 9 (AUD9.A1b, A5a, A13) prueban el lado negativo de los mismos contratos y fallan en 9bacad6.

## Bloque C (R20-AUD-17)

### Contrato que obliga a cambiarlas

3. **R20-AUD-17 (comparar una semana consigo misma no prueba nada).** `verificaCandidato(x, x)` ya no responde «cobertura
   mantenida: sí». No hay una referencia independiente, así que la cobertura queda **sin dato (null)** y no se presenta como
   mantenida. La revisión estructural (`ok`) no cambia: una semana igual a sí misma sigue siendo válida.
4. **R20-AUD-17 (las cifras de la tarjeta son las de ahora).** La tarjeta «Semana armada» calcula costo en caja, lo que falta
   pagar, lo que no tiene precio y la estimación por día con la semana TAL COMO ESTÁ. Una comparación de costo guardada se
   muestra solo si la semana de referencia con la que se hizo sigue vigente (mismos precios, despensa, lista y tiendas).

### Cambios, uno por uno

| Prueba | Antes | Ahora | Por qué sigue probando lo mismo |
|---|---|---|---|
| AUD6E.E3 (12) | control positivo: `verificaCandidato(base, base)` → cobertura sí | control positivo con una semana DISTINTA que da más (cada comida × 1,25) → cobertura sí; además se exige que `verificaCandidato(base, base)` dé cobertura null y ok true | El control positivo sigue siendo una semana que mantiene la cobertura, ahora independiente de la referencia (contrato 3). Se agrega la aserción del caso «consigo misma». |
| AUD6E.E3b / E3c (12) | (sin el caso consigo misma) | también exigen cobertura null consigo misma | Aserción agregada; ninguna quitada. |
| AUD6E.E0 (12) | el estado vivo de una semana recién armada con «cobertura: sí» | acepta «sí» con referencia independiente **o** «sin dato» cuando la semana ES su referencia (`es_la_referencia`) | La semana sin presión de precio es su propia referencia: decir «sí» sería compararla consigo misma (contrato 3). Si fuera otra semana, se sigue exigiendo «sí». |
| TXT-R14 E.25.1–E.25.3 (06), ayudante `tarjeta` | resumen sintético con cifras ($30.000, 2 sin precio) y una semana VACÍA (`S.plan = {}`) | la semana es real y coherente con el resumen: 7 almuerzos de 140 g a $20.000 el kg = $19.600 en caja (cuenta a mano); en E.25.3 la receta lleva dos ingredientes de verdad sin precio; el resumen anota una referencia vigente (la misma semana) | Las tres pruebas siguen exigiendo lo mismo: «no di ninguna por más barata», «no se puede saber cuál cuesta menos», «≥ $X» y «Falta el precio de 2 ingredientes». Antes pasaban porque la tarjeta copiaba cifras guardadas que no eran las de la semana (contrato 4). E.25.3 exige «≥ $19.600» en vez de «≥ $30.000» porque $30.000 no era el costo de ninguna semana. |

### Comprobación (bloque C)

- En la rama: AUD6E-R14 6/6 y TXT-R14 6/6 con los cambios. En 9bacad6 con las pruebas cambiadas: TXT-R14 5/6 (E.25.3 falla:
  la tarjeta de 9bacad6 ignoraba los ingredientes sin precio de la semana real y mostraba «$19.600» sin «≥» → es el defecto
  R20-AUD-13/17, no una regresión).
- Las pruebas nuevas AUD9C.17a–17g prueban el lado negativo del contrato y fallan en 9bacad6.

### Bloque C · cambio detectado en la regresión final (ronda 13)

Este cambio no se vio al cerrar los bloques C y D. En ese momento solo se corrieron la ronda 14 y pytest, no la ronda 13.
Apareció en la regresión completa del HTML final (`3289c80f…`): CMP-COSTO-R13 6.1 y 6.2 daban FAIL, con la nota de la
comparación en null.

| Prueba | Antes | Ahora | Por qué sigue probando lo mismo |
|---|---|---|---|
| CMP-COSTO-R13 (`qa/fase3/r13/06_comparacion.mjs`, ayudante `__corre6`) | dibuja `textoResumenPlan(r.resumen)` con `S.plan` vacío, que no es la semana del resumen | antes de dibujar pone la semana armada (`S.plan = r.plan`), como hace la app. La app solo muestra el resumen con `textoResumenPlan(S.prefs.ultimoPlan)` cuando la semana armada está puesta (única llamada, l. 2458) | Contrato del bloque C (R20-AUD-17): una comparación de costo de una semana que no es la puesta no se presenta como vigente. Con la prueba vieja, 6.1 y 6.2 fallaban por la ruta irreal. Además, 6.3 y 6.4 («sin nota») pasaban sin probar nada, porque la nota no aparecía nunca. No se quitó ni se cambió ninguna aserción. Resultado: 11/11 en 9bacad6 y 11/11 en la rama (`resultado_cmp13_9bacad6.json`, `resultado_cmp13_rama.json`) |

## Bloque D (R20-AUD-18..20)

No se cambió ninguna prueba histórica. Las pruebas nuevas están en `24_auditoria9d.mjs`. Ahí, la expresión de privacidad de
AUD9D.20f se acotó antes de su primera entrega: el aviso genérico de cada receta («según las alergias y restricciones de quien la
vaya a comer») es un texto constante que no revela a nadie. Se dejó fuera solo «alergias» en plural genérico, y siguen exigidos el
nombre de cada integrante, «embaraz», «lactan», «menores», «menor de», «niño(s)», «alergia de», «alérgic» y «maní».

## Bloque E (R20-AUD-21..24)

- No se cambió ninguna prueba histórica.
- `04_planificador.mjs` C.13.1 y C.13.2 llaman `verificaCandidato(r, r)`, es decir, comparan la semana consigo misma. Se dejaron
  así a propósito: comprueban que una comida con porciones inválidas no pasa como plan válido, y eso no depende de la referencia.
  La cobertura frente a una referencia INDEPENDIENTE se prueba en AUD9C.15a–15d y 17a–17c. Como la semana es su propia
  referencia, la cobertura de esas dos pruebas queda «sin dato» (no «sí»).
- Limpiezas artificiales de memoria: las pruebas históricas vacían a mano `SEG_MEMO`, `COMPRA_MEMO`, `ASIG_MEMO`, `EXP_CACHE` o
  `ENVASE_CACHE` en 98 lugares. Se conservan, y se hizo una corrida completa aparte con las 98 neutralizadas (ver
  `MEMORIAS_BLOQUE_E.md`). Si una prueba pasara solo gracias a una limpieza manual, en esa corrida fallaría.

## Regresión completa sobre `5af7d49`: FAIL nuevos en suites históricas (se corrigió la APLICACIÓN)

La regresión completa del HTML `3289c80f…` (commit `5af7d49`) dio FAIL que en `9bacad6` eran PASS. En los cuatro casos la
prueba histórica pedía lo correcto, y la que estaba mal era la corrección nueva. **No se cambió ninguna de estas pruebas**: se
corrigió la aplicación en `3c5274c`. Durante el diagnóstico se probó y se descartó un cambio a las pruebas de ronda6 y ronda7 (otro
tomate del catálogo). Se descartó porque ocultaba la causa: el código de balanza.

| Prueba histórica | `9bacad6` | `5af7d49` | Causa (regla nueva demasiado amplia) | Corrección en la app | `3c5274c` |
|---|---|---|---|---|---|
| ALE-R6 «producto fresco simple sigue sin pedir etiqueta» (`ronda6.mjs`) | PASS | FAIL | R20-AUD-07: cualquier código contaba como envase, también el `2000000000011` que imprime la balanza de la tienda | `codigoDeTienda`: balanza GS1 de circulación restringida, PLU o código interno corto no son envase | ver regresión final |
| ALE-R7 R6-03 (control) «Tomate granel kg» (`ronda7.mjs`) | PASS | FAIL | ídem | ídem | ver regresión final |
| ALI-R8 R7-03 «Lechuga granel kg», «Lechuga malla» frescos (`r8/02_alimentos.mjs`, códigos cortos «117», «118») | PASS | FAIL | ídem (código interno corto) | ídem | ver regresión final |
| ETQ-R12 B.5 (control positivo) y UI «Revisé el envase… 300 g» (`r12/02_etiquetas.mjs`) | PASS | FAIL | R20-AUD-09: la revisión de 300 g se anulaba si la tienda publicaba, con el mismo código, OTRO envase (1,5 kg) además del revisado. Tras recargar, sin los datos de la tienda cargados, volvía a «compatible»: el resultado dependía del estado de carga | se anula solo si hay un envase ilegible o si NINGUNO de los publicados es el revisado | 29/29 |
| pytest `test_app_recetario_vitrina` | PASS | FAIL (`ReferenceError: hayRestricciones is not defined`) | AUD9-N4: el bloque EXPLORAR, que la prueba corre solo, pasó a usar funciones de fuera del bloque | lo de fuera se lee con `typeof`; sin ello queda la regla anterior | PASS (`pytest_vitrina_regresion_bloqueE.txt`) |

Pruebas nuevas que fijan las dos reglas (no son históricas): AUD9.A7b y AUD9.A9d en `qa/fase3/r14/21_auditoria9a.mjs`. Resultado:
`9bacad6` 5/26, `5af7d49` 24/26 (A7b y A9d FAIL), rama 26/26 (`resultado_aud9a_regresiones_*.json`). Mutantes M75–M77 (y M38, M70 y
M71 con el texto nuevo): 6/6 detectados (`mutacion/resultado_regresiones.txt`).
