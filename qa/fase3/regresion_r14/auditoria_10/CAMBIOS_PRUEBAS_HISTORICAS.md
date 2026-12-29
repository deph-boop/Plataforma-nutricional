# Auditoría 10 · cambios en pruebas históricas

Diff exacto: `cambios_pruebas_historicas.diff` (contra 3c5274c). No se quitó ninguna aserción, no se cambió ninguna tolerancia y
ningún caso pasó de «debe fallar» a «puede pasar». Solo se cambiaron **controles positivos**, y solo porque el mandato de la
auditoría 10 define una regla nueva del propietario que hace que la entrada antigua del control ya no sea «segura». Cada caso
negativo sigue igual de estricto. Lo que antes pasaba como control se conserva ahora como prueba explícita del caso nuevo
(AUD10A-R14).

## Contrato que obliga a cambiarlas

1. **R21-AUD-03 (presentación desconocida ≠ presentación revisada).** Una OFERTA que no publica su tamaño no hereda la revisión
   del envase revisado (no se sabe si es el mismo). Antes, un control «sin tamaño» se ofrecía en las 6 rutas.
   La ficha propia del alimento (sin oferta) conserva su presentación: eso NO cambió (la primera versión del arreglo lo rompía;
   se corrigió en el motor, ver §E del registro, R21-NEW-01).
2. **R21-AUD-04 (ingrediente que no dice de qué es).** «aceite» a secas puede ser aceite de maní o de soya. Para una alergia al
   maní o a la soya ya no es una lista completa: queda «sin confirmar» con el motivo ««aceite» no dice de qué es». Para otras
   alergias (trigo, huevo…) no cambia nada.

## Cambios, uno por uno

| Prueba | Antes | Ahora | Por qué sigue probando lo mismo |
|---|---|---|---|
| AUD6C.C1 (12) control «antes del cambio» | oferta sin tamaño | la oferta publica 500 g (el envase revisado) | El negativo «sin tamaño → no se ofrece» y «con 1.000 g → no se ofrece» no cambian; el control sigue probando que antes del cambio se ofrece en las 6 rutas. |
| AUD6C.C1c (12) control «antes» | ficha con oferta sin tamaño | ficha con oferta de 500 g | El «después» (1.000 g, sin revisión, con motivo de presentación) no cambia. |
| AUD6C.C2 (12) control «con avena» | oferta sin tamaño | oferta de 500 g | El negativo «con maní» se bloquea en las 6 rutas igual que antes. |
| AUD6C.C3/C3b (12) ayudante `UNION` | oferta sin tamaño | la oferta publica el envase del registro unido | C3 (A 500 g + B 1.000 g → nada vigente) sigue igual de estricto; C3b (A y B de 500 g) sigue probando que la revisión unida vale. |
| AUD7.A5 (17) | «avena, azúcar, aceite» | «avena, azúcar, aceite de maravilla» | Los 6 negativos siguen exigiendo «desconocido» POR «envasado» (con «aceite» a secas el motivo del aceite tapaba el del envasado); el control casero vuelve a ser una lista completa. |
| AUD9.A1b (21) `mayoL` | «mayonesa (huevo, aceite, limón, sal)» | «… aceite de maravilla …» | El control prueba que un compuesto CON su lista no queda «composición desconocida». |
| AUD9.A6a/A6b (21) | «arroz, aceite, sal» | «arroz, aceite de maravilla, sal» | Los negativos (señal comercial → revisión) no cambian; el control sin señal vuelve a ser una lista completa. |

El caso antiguo («aceite» a secas con maní → ahora desconocido; con trigo → compatible) queda cubierto en AUD10.A4d.

## Decisión del propietario pendiente

Que «aceite» a secas (sin tipo) deje sin confirmar una receta propia para alergias al maní o a la soya es más estricto que antes.
Es lo que pide la regla «composición desconocida ≠ compatible», pero obliga a anotar el tipo de aceite. Queda registrado en §H.
