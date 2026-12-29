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

## Bloque B (R21-AUD-06 y 07)

La primera regresión completa del bloque (ronda14 sobre una versión intermedia) dio INV-R14 16/18: fallaron B.11 y B.12.

| Prueba | Antes | Ahora | Por qué |
|---|---|---|---|
| INV-R14 B.11 (03) «cocinado para 1 porción, el plan sube a 3» | faltan 200 g ($1.000) | **sin cambio** | Fallaba porque la versión intermedia tomaba las porciones de la comida como identidad (lo cocinado para 1 no cubría nada → 300 g). Se corrigió el **código**, no la prueba: las porciones son ración (lo cocinado cuenta como 1 de 3). El esperado que yo había escrito en la sonda p07 (N3: 1→2 porciones = $1.000) se revisó a $500 por esta regla; queda anotado en la cabecera de `p07.js` y como decisión del propietario. |
| INV-R14 B.12 (03) «receta modificada después de cocinar (100 g → 150 g)» | faltan 50 g ($500) | faltan 150 g ($1.000) | Regla nueva del mandato (R21-AUD-07): «un consumo histórico conserva su versión… no satisface automáticamente una versión nueva»; el negativo «cambio de cantidad» está en su lista. Es **más estricto** (pide comprar más, nunca menos). Lo cocinado con la versión anterior sigue en la despensa como «cocinado con otra versión». Si el propietario prefiere que cuente en parte, es la decisión D-R21-07 (§H). |
| AUD9B.10c (22) «tras dos correcciones divergentes (100 / 120 g) y dos cocciones de 100 g, la persona confirma que quedan 20 g» | la disputa termina, las dos comidas cubiertas ($0) | el saldo queda confirmado (stock 20 g, la cantidad ya no está por revisar) pero se acreditan solo 80 g (min(100,120) − 20) y 120 g quedan en disputa → $500 | Es exactamente el hallazgo R21-AUD-06: «confirmar el stock de hoy no confirma los consumos anteriores». La regresión completa del Bloque B (r14_C1) lo mostró (27/29). **Más estricto**. La comprobación nueva además exige que la despensa diga «en disputa: 120 g» y no «no se usa como disponible». |
| AUD9B.10f (22) «confirmar con la casilla la cifra que ya muestra» | $0 | $500 (con q = 20: crédito 80 g; con q = 0: crédito 100 g; en los dos casos falta 1 envase) | La misma regla. Sigue detectando el mutante que apaga la casilla (sin la casilla la cantidad sigue «por revisar»). |

Al revisar 10c apareció un defecto propio, **R21-NEW-02**: con la disputa cerrada, la despensa decía «cantidad por revisar; no se usa como
disponible» aunque el saldo (20 g) sí estaba confirmado y sí se usaba. Corregido: ahora dice «por revisar: lo cocinado no cubre todo
el plan (el saldo de hoy sí está confirmado)».
