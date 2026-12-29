# Auditoría 9 · cambios en pruebas históricas (bloque A)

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
