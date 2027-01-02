# QA fase 2 — Perfiles sintéticos

Todos los perfiles son **ficticios** (no son personas ni prescripciones). Se prueban en Chromium con un navegador
limpio cada uno: `node qa/fase2/perfiles_fase2.mjs` (resultados en `qa/fase2/resultados_perfiles.json`; tablas
generadas con `python3 qa/fase2/tablas_md.py`). Actividad: moderada 1,55 · ligera 1,375 · sedentaria 1,2.

**Supuestos** (el pedido no da todos los datos): E = cuerpo de A + entrenamiento de fuerza; «E-subir» y «A-bajar»
solo cambian el objetivo; H = pareja (2 adultos, metas de A); I = familia de 4 (2 adultos + 2 niños); J 65 años,
172 cm, 76 kg, ligera; K 22 años, 175 cm, 70 kg; L 30 años, mujer, 164 cm, 62 kg, vegetariana; M = A con 28 años y
alergia al maní; N = A con 25 años, sin horno ni microondas (cocina a gas, hervidor, sartén, olla a presión,
licuadora); O 16 años, 172 cm, 62 kg, pide «bajar» a propósito para comprobar que no se aplica déficit.

## Perfiles (rama, 2026-12-21)
«Se come» = lo que cuesta en caja comer la semana; «Pagas hoy» = la compra con envases completos (lo que sobra queda
en la despensa). Gasto diario a mano = Mifflin-St Jeor × actividad (sin objetivo).

| Perfil | Meta kcal / prot (app) | Gasto diario a mano | Plan kcal / prot por día | Se come (consumo) | Pagas hoy (envases) | Máximo | Resumen de la app | Plan en main (kcal) |
|---|---|---|---|---|---|---|---|---|
| A | 3.034 / 120 g | 3.034 | 2.008 / 126 g | $35.966 | $55.671 | $40.000 | sobre el máximo | 2.213 |
| B | 3.034 / 120 g | 3.034 | 1.683 / 95 g | $22.483 | $46.314 | $25.000 | sobre el máximo | 1.772 |
| C | 2.618 / 94 g | 2.618 | 2.118 / 125 g | $35.985 | $61.710 | $40.000 | sobre el máximo | 2.151 |
| D | 2.349 / 120 g | 2.349 | 2.125 / 127 g | $34.873 | $60.285 | $40.000 | sobre el máximo | 2.081 |
| E | 3.034 / 147 g | 3.034 | 2.277 / 144 g | $44.997 | $75.545 | $50.000 | sobre el máximo | 2.390 |
| E-subir | 3.338 / 166 g | 3.034 | 2.253 / 147 g | $44.859 | $76.750 | $50.000 | sobre el máximo | 2.438 |
| A-bajar | 2.427 / 147 g | 3.034 | 1.937 / 135 g | $35.982 | $61.238 | $40.000 | sobre el máximo | 1.956 |
| F | 2.130 / 83 g | 2.130 | 1.944 / 110 g | $35.778 | $61.309 | $40.000 | sobre el máximo | 2.069 |
| G | 2.130 / 83 g | 2.130 | 1.604 / 82 g | $22.464 | $42.462 | $25.000 | sobre el máximo | 1.759 |
| H | 3.034 / 120 g | 3.034 | 1.933 / 111 g | $53.972 | $86.607 | $60.000 | sobre el máximo | 1.946 |
| I | 3.034 / 120 g | 3.034 | 1.947 / 109 g | $80.859 | $118.794 | $90.000 | sobre el máximo | 1.966 |
| J | 2.083 / 99 g | 2.083 | 1.918 / 116 g | $31.095 | $44.743 | $35.000 | sobre el máximo | 1.940 |
| K | 2.618 / 91 g | 2.618 | 1.286 / 63 g | $14.840 | $34.462 | $15.000 | sobre el máximo | 1.318 |
| L | 1.834 / 81 g | 1.834 | 1.750 / 94 g | $31.343 | $53.268 | $35.000 | sobre el máximo | 1.840 |
| M | 3.019 / 120 g | 3.019 | 1.829 / 121 g | $35.930 | $61.554 | $40.000 | sobre el máximo | 2.329 |
| N | 3.042 / 120 g | 3.042 | 1.782 / 106 g | $26.973 | $53.391 | $30.000 | sobre el máximo | 1.927 |
| O | modo seguro (sin metas) | 2.511 | 1.376 / 70 g | $17.972 | $39.001 | $20.000 | sobre el máximo | 1.551 |

Restricciones verificadas en el plan: M 0 recetas con maní · L 0 con carne o pescado · N 0 que pidan horno o
microondas · 0 recetas incompatibles en los 17 planes · 0 errores de la app.

## Comparaciones pedidas
| Comparación | Qué cambia | Meta kcal | Meta prot | Plan kcal/día | Plan prot/día | Se come | Pagas hoy |
|---|---|---|---|---|---|---|---|
| A → B | solo baja el presupuesto | 3.034 → 3.034 | 120 → 120 | 2.008 → 1.683 | 126 → 95 | $35.966 → $22.483 | $55.671 → $46.314 |
| A → C | menos estatura y peso | 3.034 → 2.618 | 120 → 94 | 2.008 → 2.118 | 126 → 125 | $35.966 → $35.985 | $55.671 → $61.710 |
| A → D | sedentario | 3.034 → 2.349 | 120 → 120 | 2.008 → 2.125 | 126 → 127 | $35.966 → $34.873 | $55.671 → $60.285 |
| A → E | fuerza (y +$10.000) | 3.034 → 3.034 | 120 → 147 | 2.008 → 2.277 | 126 → 144 | $35.966 → $44.997 | $55.671 → $75.545 |
| E → E-subir | solo cambia el objetivo | 3.034 → 3.338 | 147 → 166 | 2.277 → 2.253 | 144 → 147 | $44.997 → $44.859 | $75.545 → $76.750 |
| A → A-bajar | solo cambia el objetivo | 3.034 → 2.427 | 120 → 147 | 2.008 → 1.937 | 126 → 135 | $35.966 → $35.982 | $55.671 → $61.238 |
| F → G | solo baja el presupuesto | 2.130 → 2.130 | 83 → 83 | 1.944 → 1.604 | 110 → 82 | $35.778 → $22.464 | $61.309 → $42.462 |
| A → H | pareja | 3.034 → 3.034 | 120 → 120 | 2.008 → 1.933 | 126 → 111 | $35.966 → $53.972 | $55.671 → $86.607 |
| A → M | alergia al maní | 3.034 → 3.019 | 120 → 120 | 2.008 → 1.829 | 126 → 121 | $35.966 → $35.930 | $55.671 → $61.554 |
| A → N | sin horno ni microondas | 3.034 → 3.042 | 120 → 120 | 2.008 → 1.782 | 126 → 106 | $35.966 → $26.973 | $55.671 → $53.391 |

Lectura simple: bajar el presupuesto (A→B, F→G) baja calorías y proteína del plan; el plan no recorta en silencio
(la app avisa). Cambiar solo el objetivo cambia la meta (A→A-bajar −20 %, E→E-subir +10 %) pero el plan casi no se
mueve porque el presupuesto ya limita. La alergia al maní y no tener horno restan recetas y calorías (A→M, A→N).

## Presupuestos límite (perfil A)
Inválido (negativo) ≠ insuficiente ($5.000: «lo que se come supera tu máximo»). En el planificador un negativo se
trata como «sin presupuesto»; en el campo de Mi perfil se rechaza con aviso. Incluso sin límite, A llega a 85 % de
sus calorías (QA2-10).

| Presupuesto (perfil A) | Resumen | Se come | Pagas hoy | kcal/día | prot/día |
|---|---|---|---|---|---|
| $0 | sin presupuesto | $58.044 | $97.708 | 2.589 | 150 g |
| $-1.000 | sin presupuesto | $58.044 | $97.708 | 2.589 | 150 g |
| $5.000 | sobre el máximo | $11.759 | $23.316 | 1.027 | 44 g |
| $10.000 | sobre el máximo | $12.209 | $22.522 | 1.071 | 49 g |
| $15.000 | sobre el máximo | $14.992 | $37.834 | 1.318 | 69 g |
| $25.000 | sobre el máximo | $22.483 | $46.314 | 1.683 | 95 g |
| $40.000 | sobre el máximo | $35.966 | $55.671 | 2.008 | 126 g |
| $60.000 | sobre el máximo | $53.996 | $90.699 | 2.263 | 156 g |
| $100.000 | dentro | $58.287 | $96.066 | 2.476 | 151 g |
| $1.000.000.000 | dentro | $58.044 | $97.708 | 2.589 | 150 g |

| Escrito en Mi perfil | Se guarda | Aviso |
|---|---|---|
| `-5000` | $40.000 | El presupuesto no puede ser negativo. Escribe cuánto puedes gastar a la semana, por ejemplo 40000. Si lo dejas |
| `40.000` | $40.000 | — |
| `500` | $500 | Anoté $500 a la semana. Si quisiste escribir $500.000, escríbelo sin puntos: 500000. |
| `0` | $0 | — |


## Semana de 7 días (perfil M, maní)
| Día | Qué se probó | Resultado |
|---|---|---|
| 1 | Configuración y plan | sobre el máximo · se come $35.930 · pagas hoy $61.554 · 0 incompatibles |
| 2 | Comprar todo | 31 productos a la despensa · 0 negativos · desmarcar uno lo saca (31 → 30) |
| 3 | Cocinar | «Tofu a la mexicana con fideos integrales y espinaca»: 9 ingredientes descontados · 0 negativos |
| 4 | Fijar y cambiar el plan (modo Económico) | la fijada sigue: sí · te falta comprar $27.844 · dentro |
| 5 | Precio ×2, sin stock, recarga, sin conexión | precio sube: sí · sale de la lista: sí · la recarga conserva 23 comidas y la alergia · sin conexión abre: sí |
| 6 | Sobras y alergia nueva (huevo) con una comida fijada | sobra usada en 2 comidas · la fijada con huevo sigue en el plan: no · avisa: sí |
| 7 | Evaluación | 2.199 kcal/día de 3.019 · 147 g de proteína de 120 g · 0 incompatibles |

En main, los días 6 y 7 fallan («Invalid time value») apenas hay una sobra en la despensa (QA2-05).
Productos agotados: la app no tiene stock en tiempo real; se probó «ya no está» (quitar de la lista).

## Economía del arroz (caso del pedido)
1 kg a $1.800, receta de 100 g: la receta cuesta **$180**, en caja se paga **$1.800**, quedan **900 g**; la receta
siguiente de 200 g **no vuelve a comprar** (lista $0, costo en caja $0). Vencido: no cuenta y se vuelve a comprar.
Sin precio: la lista lo cuenta aparte («sin precio»), no como $0. Claras desde huevos: probado en
tests/test_db.py::test_claras_desde_huevos_de_la_despensa (el navegador limpio no trae claras en sus alimentos).

## Pantallas
Inicio, Mi semana, Compras, Despensa y Mi perfil en 320×568, 375×812, 390×844, 412×915, 768×1024, 1366×768 y
1920×1080: sin desborde horizontal ni botones de menos de 32 px. Capturas: `qa/fase2/capturas/vp-*.png` y
`perfil-*.png` (A, K, M, O).
