# Piloto IA-QA: perfiles ficticios y precios (issue #1)

- **Fecha:** 2026-12-17 · **Rama:** `pilot/qa-perfiles` · **App:** `app/Mi alimentacion v1.4.html` (servida en local, nada en producción)
- **Quién:** Claude Code (desarrollo y QA). La revisión del PR la hace ChatGPT.
- **Todos los perfiles son FICTICIOS** (tabla del issue #1). Las cifras de calorías y macros que siguen solo comprueban que
  la app calcula bien. **No son recomendaciones de nutrición para nadie.**
- Evidencia: `qa/resultados_qa_perfiles.json` (salida completa de la prueba) y `qa/capturas/` (10 capturas).

## 1. Cómo reproducir

```bash
python3 -m pytest -q tests
```

```bash
node --no-warnings tests/qa_perfiles_prueba.mjs qa/capturas > qa/resultados_qa_perfiles.json
```

- `tests/qa_perfiles_prueba.mjs` levanta un servidor local de `app/` y abre Chromium (Playwright). Cada perfil parte con
  un navegador limpio: carga las 1.560 recetas, arma la semana en modo "Equilibrado" y lee los resultados.
- `tests/test_qa_perfiles.py` tiene 4 pruebas rápidas en Node (también corren en GitHub Actions) y 1 de punta a punta
  en el navegador. Esta última se omite si Playwright no está instalado, como pasa en GitHub Actions.

## 2. Perfiles usados

Cómo se tradujo el issue a la app: actividad moderada = 1,55, ligera = 1,375 y baja = 1,2 (sedentario). La app no tiene
"recreativa", así que para J se usó 1,375. E = "entreno fuerza: sí". H = hogar de 2 adultos y 2 niños.

| Perfil | Edad | Sexo | cm | kg | Actividad | Presupuesto | Otros |
|---|---:|---|---:|---:|---:|---:|---|
| A | 26 | H | 186 | 92 | 1,55 | 40.000 | — |
| B | 26 | H | 186 | 92 | 1,55 | 25.000 | — |
| C | 26 | H | 175 | 72 | 1,55 | 40.000 | — |
| D | 26 | H | 186 | 92 | 1,2 | 40.000 | — |
| E | 26 | H | 186 | 92 | 1,55 | 40.000 | fuerza sí |
| F | 26 | M | 164 | 64 | 1,55 | 40.000 | — |
| G | 26 | M | 164 | 64 | 1,55 | 25.000 | — |
| H | 38 | M | 168 | 75 | 1,2 | 90.000 | hogar 4 |
| I | 65 | H | 172 | 76 | 1,375 | 35.000 | — |
| J | 16 | H | 170 | 60 | 1,375 | 20.000 | **menor**; se le pidió "bajar" a propósito |
| K | 30 | M | 165 | 65 | 1,375 | 40.000 | alergia al maní (adulto aparte) |
| L | 30 | H | 175 | 75 | 1,375 | 40.000 | no le gusta el pescado; sin horno ni air fryer |

## 3. Resultados (reales, salidos de la prueba)

### 3.1 Cálculos verificados a mano

| Prueba | Fórmula | Ejemplo (perfil) | A mano | App | Resultado |
|---|---|---|---:|---:|---|
| Metabolismo basal | 10·kg + 6,25·cm − 5·edad + 5 (H) / − 161 (M) | A: 920 + 1.162,5 − 130 + 5 | 1.957,5 | 1.957,5 | ✅ pasó (los 12 perfiles) |
| Metabolismo basal | ídem | F: 640 + 1.025 − 130 − 161 | 1.374 | 1.374 | ✅ |
| Gasto diario | basal × factor de actividad | A: 1.957,5 × 1,55 | 3.034,1 | 3.034,1 | ✅ (los 12) |
| Proteína | kg × 1,3 (mantener) / 1,6 (con fuerza) | A: 92 × 1,3 · E: 92 × 1,6 | 119,6 · 147,2 | 119,6 · 147,2 | ✅ |
| Grasa | 25 % de las kcal ÷ 9 | A: 3.034,1 × 0,25 ÷ 9 | 84,3 g | 84,3 g | ✅ |
| Carbohidratos | (kcal − prot·4 − grasa·9) ÷ 4 | A: (3.034,1 − 478,4 − 758,5) ÷ 4 | 449,3 g | 449,3 g | ✅ |
| Costo proporcional | Σ (pesos por gramo × gramos usados) | C: burrito (7 ingredientes), p. ej. tortilla 120 g × $5,759/g = $691,08 | $1.809,20 | $1.809,20 | ✅ (en las 12 recetas revisadas) |
| Costo por porción | costo ÷ porciones | C: $1.809,20 ÷ 2 | $904,60 | $904,60 | ✅ |
| Presupuesto al 90 % | máximo × (1 − 10 % de reserva) | A: 40.000 × 0,9 | $36.000 | $36.000 | ✅ (los 12) |
| Alerta del 15 % | aviso si precio pagado > promedio personal × 1,15 | promedio $1/g: pago $1.150, $1.160 y $1.300 por kg | sin aviso, aviso, aviso | sin aviso, "16 %", "30 %" | ✅ (exactamente 15 % no avisa: "supera" se toma estricto) |

El costo por ingrediente sale del precio por gramo que elige la app (`costoElegido`): primero lo último que pagaste,
después tu promedio y al final la referencia de mercado. Esos precios no se inventaron en esta prueba: son los que la app
ya trae (ODEPA, Jumbo, Santa Isabel, Unimarc, Alvi). Esta prueba no confirma si un precio está bien en la tienda.

### 3.2 Plan semanal por perfil

Kcal y proteína = promedio por persona al día de la semana armada, contra la meta de la app.

| Perfil | Costo plan / objetivo 90 % / máximo | Kcal plan / meta | Proteína plan / meta | Recetas distintas |
|---|---|---|---|---:|
| A | 35.898 / 36.000 / 40.000 | 2.281 / 3.034 (75 %) | 120 / 120 g (101 %) | 27 |
| B | 22.483 / 22.500 / 25.000 | **1.776 / 3.034 (59 %)** | 95 / 120 g (80 %) | 22 |
| C | 35.989 / 36.000 / 40.000 | 2.111 / 2.618 (81 %) | 114 / 94 g | 26 |
| D | 35.973 / 36.000 / 40.000 | 2.169 / 2.349 (92 %) | 121 / 120 g | 27 |
| E | 35.998 / 36.000 / 40.000 | 2.296 / 3.034 (76 %) | 132 / 147 g (90 %) | 27 |
| F | 35.576 / 36.000 / 40.000 | 2.053 / 2.130 (96 %) | 122 / 83 g | 26 |
| G | 22.483 / 22.500 / 25.000 | 1.807 / 2.130 (85 %) | 90 / 83 g | 25 |
| H (hogar 4) | 80.757 / 81.000 / 90.000 | 1.724 / 1.739 (99 %) | 98 / 98 g | 25 |
| I | 31.354 / 31.500 / 35.000 | 2.003 / 2.083 (96 %) | 110 / 99 g | 26 |
| J (menor) | 17.984 / 18.000 / 20.000 | — (modo seguro: sin metas personales; solo indicadores) | — | 22 |
| K (maní) | 32.659 / 36.000 / 40.000 | 1.889 / 1.884 (100 %) | 113 / 84 g | 27 |
| L (sin pescado ni horno) | 35.981 / 36.000 / 40.000 | 2.051 / 2.336 (88 %) | 112 / 98 g | 27 |

Qué cambia entre perfiles y por qué:
- **A vs B y F vs G (presupuesto):** con $25.000 la app no se pasa del objetivo, pero la semana cubre menos calorías
  (A 75 % → B 59 %; F 96 % → G 85 %). No inventa costos ni corta el presupuesto. Pero tampoco avisa claramente que no
  alcanza (ver H-3).
- **A vs C (cuerpo):** la meta baja de 3.034 a 2.618 kcal porque baja el basal (menos peso y estatura). Con el mismo
  presupuesto cubre más (81 %).
- **A vs D (actividad):** el factor 1,55 → 1,2 baja la meta a 2.349 kcal. El plan cubre 92 %.
- **A vs E (fuerza):** la proteína pasa de 1,3 a 1,6 g/kg (119,6 → 147,2 g). Las calorías no cambian.
- **H (hogar):** la app cuenta 3 porciones (2 adultos + 2 niños × 0,6) y compara contra el presupuesto del hogar,
  no contra uno individual.
- En los 12 perfiles el costo del plan queda bajo el objetivo del 90 % y bajo el máximo.

### 3.3 Restricciones obligatorias

| Prueba | Resultado |
|---|---|
| K, alergia al maní: ninguna receta del plan con maní/cacahuate/peanut | ✅ pasó (3 recetas descartadas por maní; 0 en el plan). Con alergias, una receta con un ingrediente desconocido se descarta ("no se puede asegurar"), revisado en el código (`compatibilidad`). |
| L, sin horno ni air fryer: ninguna receta del plan con horno/hornear/gratinar | ✅ pasó (253 descartadas por horno) |
| L, "no me gusta: pescado": ninguna receta con pescado | ❌ **falló antes de corregir**: quedaban 92 recetas de pescado "compatibles" (Caldillo de congrio, Merluza a la plancha, Reineta…). ✅ Corregido (H-2): ahora quedan 0 (262 descartadas). |
| Sustituciones de ingredientes (cambiar uno por otro) que respeten alergias | ⚠️ no ejecutada en el navegador. El código dice que filtra por alergias, estilo y disgustos (texto del modal de reemplazo), pero no lo probé. Queda pendiente. |
| Todas las recetas del plan pasan `compatibilidad` | ✅ (los 12 perfiles: 0 incompatibles) |

### 3.4 Menores de 18 (perfil J)

| Prueba | Antes | Después de corregir |
|---|---|---|
| Sin déficit calórico aunque elija "Bajar de peso" | ❌ **falló**: se aplicaba −20 % | ✅ sin déficit ni superávit (indicador `deficitAplicado = false`) |
| Aviso de que Mifflin-St Jeor no es para menores | ⚠️ solo una línea general en la bienvenida larga. Nada en Mi perfil ni en la bienvenida corta. | ✅ tarjeta "Orientación general" en Mi perfil (captura `menor-movil-perfil-seguro.png`) |
| Aviso de consultar a un profesional | ⚠️ igual que arriba | ✅ "Pide tus metas a un profesional de la salud (nutricionista o pediatra)" |
| Peso objetivo / régimen personalizado | ⚠️ "Peso objetivo", "Bajar/Subir", metas en pantalla y metas manuales visibles y usadas | ✅ ronda 2: ocultos en Mi perfil, bienvenida, Inicio, Mi semana, receta y Deporte; metas manuales guardadas se ignoran |

### 3.5 Precios: fuente, fecha y cobertura (sin nuevas extracciones)

- Los 374 precios de referencia cargados tienen fecha y tienda (0 sin fecha, 0 sin tienda, 0 sin nota de origen). ✅
- La pantalla Compras muestra la tienda donde sale más barato. ODEPA trae fuente y licencia ("ODEPA… licencia CC BY.
  Región de La Araucanía, sectores de Temuco", 2026-12-11, semana s50). ✅
- Fechas por tienda: Jumbo 2026-12-03 a 12-16 · Santa Isabel, Unimarc y Alvi 2026-12-16 · ODEPA (feria, supermercado
  promedio Temuco, Vega, carnicería) 2026-12-03 a 12-11 · **Líder 2026-12-03 (68 precios)**.
- `app/datos/supermercados.json` (versión 2026-12-16) tiene 41.650 productos: Jumbo 22.606, Santa Isabel 8.798,
  Unimarc 7.177 y Alvi 3.069. Ningún precio está en 0 ni vacío. Todos son **precios online**, no de la tienda física
  ni de Temuco, y la app lo dice en la fuente.
- Mismo EAN en distintas tiendas: 5.641 EAN aparecen en más de una cadena. En 27 casos el mismo EAN tiene formatos
  distintos, incluso dentro de Jumbo (p. ej. un EAN con 92 g y 270 ml). Además, **Unimarc (7.152 de 7.177) y Alvi
  (3.046 de 3.069) casi no traen EAN**, así que no se pueden comparar por código con Jumbo o Santa Isabel (H-6).
- No se confirmó ninguna tienda física: no hay evidencia para hacerlo.

### 3.6 Visual (capturas en `qa/capturas/`, sin datos personales)

| Captura | Qué se ve |
|---|---|
| `bienvenida-movil.png`, `bienvenida-escritorio.png` | Bienvenida corta, paso 1/5 "¿Dónde compras?", con chips "con precios" |
| `inicio-movil.png`, `inicio-escritorio.png` | Inicio con anillos de calorías y proteína |
| `perfil-A-movil-semana.png`, `perfil-J-movil-semana.png` | Mi semana: A con % de su meta por día; J sin % ni meta (modo seguro) |
| `perfil-A-movil-compras.png`, `perfil-J-movil-compras.png` | Compras: "Pagas hoy (envases completos)" vs "Se usa esta semana" |
| `perfil-A-movil-metas.png`, `perfil-J-movil-metas.png`, `menor-movil-perfil-seguro.png` | A: "Tus metas del día". J: "Orientación general", sin números personales |

- Móvil = iPhone 13 simulado. Escritorio = 1366 × 900. La consola no mostró errores en ningún perfil.
- No se revisó con lector de pantalla. Tampoco se probaron a mano los datos inválidos de la bienvenida (texto en un
  campo de número, edades negativas): eso queda pendiente.

## 4. Hallazgos

| # | Gravedad | Hallazgo | Estado |
|---|---|---|---|
| H-1 | **Crítica** | Menor de 18 con "Bajar de peso" recibía déficit (−20 %), y "Subir" superávit, sin ningún aviso en Mi perfil. | **Corregido** (ronda 1) y completado con H-5 (ronda 2) |
| H-2 | **Alta** | "No me gusta: pescado" solo buscaba la palabra "pescado": 92 recetas de merluza, jurel, congrio, etc. seguían compatibles. Lo mismo pasaba con "mariscos". | **Corregido** (commit "No me gusta: pescado/mariscos…") |
| H-3 | Media | Con poco presupuesto el plan cubre muy pocas calorías (B: 59 %, J: 72 %) y el resumen dice "dentro" del presupuesto. Muestra la cifra de kcal, pero solo avisa cuando falta proteína, no cuando faltan calorías. | Pendiente: propuesta |
| H-4 | **Alta** (ronda 1) | La primera compra con envases completos supera el máximo en **los 12 perfiles (0 de 12 dentro)**. A: paga $81.730 hoy vs $40.000; lo consumido ≈ $34.806. El plan se marca "dentro" solo por consumo. Además, 6 perfiles tienen algún precio faltante: su costo real es mayor. El presupuesto máximo es una restricción obligatoria según CLAUDE.md. | Pendiente: **bloqueo para decisión del propietario** antes de cambiar el motor |
| H-5 | **Crítica** (ronda 1) | Para menores seguían visibles y activos: metas numéricas, "Peso objetivo", "Bajar/Subir", metas manuales (también las guardadas antes) y la tarjeta de déficit en Deporte. Una edad vacía o inválida daba el flujo adulto. | **Corregido** (ronda 2) |
| H-6 | Media | Unimarc y Alvi casi no traen EAN, y hay 27 EAN con formatos distintos. La comparación por EAN entre cadenas es parcial. | Pendiente |
| H-7 | Media | Origen de los 68 precios de Líder (`super.json`, "consultados el 3 de diciembre de 2026"): SOURCES.md dice que Líder no se lee y la bienvenida muestra "Líder: sin precios", pero el plan sí usa esos precios. No sé cómo se obtuvieron (¿a mano?). No lo doy por incumplimiento: falta registrar el método. | Revisado (2026-12-17, ver 7.4): origen rastreado y texto corregido; el propietario decide mantener o apagar |
| H-8 | Baja | La alerta del 15 % no avisa con exactamente +15,0 % (usa "mayor que"). Coincide con "supera", pero conviene escribirlo en MASTER_SPEC. | Documentado |
| H-9 | Baja | La actividad "recreativa" del issue no existe en la app. Se usó 1,375. | Documentado |

### Pasos para reproducir y propuestas

- **H-1/H-5:** Mi perfil → Edad 16 (o vacía) → antes: "Calorías objetivo" con −20 % si el objetivo era "Bajar", y
  metas manuales, peso objetivo y tarjeta de déficit visibles. Ahora aparece "Orientación general" sin números.
  Pruebas: `test_menor_de_18_sin_deficit_ni_superavit_ni_metas_manuales`,
  `test_edad_sin_dato_o_invalida_no_habilita_flujo_adulto`, `test_modo_seguro_oculta_metas_en_las_vistas` y `menorUI`
  en la prueba de navegador.
- **H-2:** Mi perfil → No me gusta → "pescado" → Armar semana. Antes: recetas de merluza o jurel podían entrar al plan.
  Prueba: `test_no_me_gusta_pescado_excluye_todas_las_especies`.
- **H-3:** perfil B → Armar semana → el resumen dice "dentro" y "1.776 kcal (meta 3.034)". Propuesta: una pastilla "faltan
  X kcal" igual a la de proteína y un aviso "con este presupuesto no alcanza para tu meta" con opciones (modo Económico,
  subir el presupuesto). Sin recortar comidas.
- **H-4:** perfil A → Compras → "Pagas hoy $81.730 de $40.000". Propuesta: que el propietario decida si el planificador
  debe limitar también el desembolso de la primera semana (hoy pesa solo × 0,5 en el puntaje).
- **H-6:** propuesta: revisar si las fichas de Unimarc y Alvi publican el EAN y marcar los EAN con más de un formato en
  DATA_QUALITY.
- **H-7:** propuesta: registrar en SOURCES.md cómo se consiguieron los precios de Líder del 3-12, o dejar de usarlos.

## 5. Ronda 1 de revisión (ChatGPT) y qué se hizo

Revisión del 2026-12-17 sobre `56ad0f5`, con prioridades P0 y P1.

**P0, menores (H-1/H-5): corregido en la ronda 2.**
- Modo seguro: se activa con edad menor de 18 **o** con edad vacía, cero, negativa, mayor de 120 o no numérica (una edad
  sin confirmar no habilita el flujo adulto). En modo seguro:
  - sin déficit ni superávit, y se ignoran las metas manuales, también las guardadas cuando el perfil era adulto;
  - en vez de "Tus metas del día", Mi perfil muestra la tarjeta "Orientación general", sin "Peso objetivo", sin
    "Bajar/Subir" y sin metas manuales;
  - la bienvenida no ofrece bajar ni subir de peso;
  - Inicio, Mi semana (calendario y días), la ficha de receta y el resumen del plan no muestran ninguna meta;
  - Deporte no muestra déficit.
- Las recetas, la cocina, la organización, la despensa y el presupuesto siguen disponibles. Internamente se usa una
  referencia de mantención solo para ajustar porciones; no se muestra como meta.
- Prueba por la interfaz real (`pruebaMenorUI`, Chromium, con clics y teclado):
  - parte de un adulto ficticio con metas manuales guardadas, le pone edad 16 en Mi perfil, recarga la página y revisa
    Inicio y Deporte;
  - arma la semana con los botones "Armar mi semana" → "Armar semana";
  - después prueba edad vacía y edad 150 y vuelve a 26 (regresión de adultos: sus metas manuales se respetan otra vez).
  - Todo pasó.
- Informe, JSON y capturas: el perfil J ya no trae metas numéricas, solo indicadores de seguridad.
- Queda pendiente (no cubierto): la pantalla Estadísticas, el "menú más barato" (abierto desde otro lugar) y los macros
  de la ficha del recetario todavía usan la referencia interna. Ver TASKS 4.78.

**P1, presupuesto (H-3/H-4): documentado como bloqueo, sin cambiar el motor.**
- El JSON ahora separa tres cosas: consumo (`costoConsumo`), caja de la primera compra (`pagasHoy`) y cobertura de
  precios (`nSinPrecio`, `sinPrecioLista`).
- `presupuestoConfirmado` solo es verdadero si no falta ningún precio **y** la caja cabe en el máximo. Resultado:
  **0 de 12 perfiles confirmados**.
- Cambiar el motor para limitar por caja y reserva (§23/§27) amplía el alcance del piloto: queda para decisión del
  propietario (TASKS 4.74).

**P1, trazabilidad (H-6/H-7): documentado.** En SOURCES.md los precios de Líder del 3-12 quedan marcados como "origen
no confirmado", a la espera del propietario. No hubo nuevas extracciones.

**Brechas que siguen sin certificarse:**
- la bienvenida completa recorrida con clics;
- sustituciones de ingredientes con alergias;
- accesibilidad (teclado, foco, etiquetas, contraste);
- la exactitud y actualidad de los precios;
- la adecuación clínica de las metas de adultos.

## 6. Ronda 2 de revisión (final): pendientes, sin más iteraciones

La revisión del 2026-12-17 sobre `bea012d` cerró las 2 rondas del piloto. No se hicieron más cambios de código: lo que pide
amplía el alcance y necesita la autorización del propietario.

- **P0, menores:** la interfaz ya no muestra metas, pero el motor (`planificaSemana`, `factorDia`, cambio de receta)
  todavía ajusta porciones con una referencia calculada con la edad, el peso y la estatura (fórmula de adultos). Falta
  que el modo seguro sea independiente de la biometría (TASKS 4.79) y que quede cubierto también en Estadísticas y el
  recetario (4.78).
- **P1, presupuesto:** la confirmación por caja + reserva vive solo en el script de QA; la app sigue usando el consumo y
  la pastilla "dentro" (TASKS 4.80, junto con 4.73–4.74).
- **P1, fuentes y alergias:** el origen de los precios de Líder sigue sin acreditar. Las alergias se verificaron solo con
  coincidencias de texto (TASKS 4.81). Faltan la bienvenida completa con clics y la accesibilidad (4.82).

## 7. Cambios autorizados por el propietario (2026-12-17, "autorizo todo mientras no sea pagar extra")

Costo: $0. No se usa ningún servicio, clave ni API de pago; solo cambia el código de la app y sus pruebas. Sigue sin merge
ni producción.

### 7.1 Modo seguro sin biometría (TASKS 4.78 y 4.79)
- `metas()` en modo seguro (menor de 18, o edad vacía o inválida) devuelve **todo vacío**: no calcula nada con edad,
  peso, estatura, sexo ni actividad, y no usa metas manuales.
- Planificador: factor de porción fijo en 1, es decir, la porción de la propia receta. No se aplican metas de calorías,
  proteína ni fibra, ni la proteína mínima por kg, ni los estilos restrictivos guardados ("baja en carbohidratos", "alta en
  proteínas"). Para no armar platos muy chicos, cada comida se compara con la **porción típica del recetario** para esa
  comida (la mediana de las recetas compatibles). Esa referencia sale de las recetas, no de la persona.
- "Cambiar receta" usa el mismo criterio. El texto de "Armar mi semana" dice "con porciones generales (sin metas
  personales)". El "menú más barato que cumpla mis metas" no se arma para menores.
- Estadísticas y las barras de Hoy ya no muestran "/ meta" ni la línea de meta.
- Prueba de independencia (`pruebaIndependencia`), todo ✅:
  - dos menores con biometría muy distinta (13 años y 40 kg frente a 17 años y 85 kg, con objetivos y metas manuales
    opuestos) reciben **el mismo plan y las mismas alternativas**;
  - lo mismo pasa con un perfil sin edad y con un menor que tiene guardado "baja en carbohidratos";
  - en todos, `metas()` no trae ningún número;
  - dos adultos distintos sí reciben planes distintos.
- Recorrí todas las pestañas con un menor: 0 "NaN" o "undefined", y no queda ninguna meta, salvo los avisos que explican
  que no se calculan.

### 7.2 Presupuesto según lo que se paga en caja (TASKS 4.73, 4.74 y 4.80)
- Planificador: la caja de la primera compra (envases completos) cuenta contra el objetivo del 90 % y el máximo. Pesa
  fuerte, pero menos que el máximo de consumo.
- Resumen de la semana: muestra "Pagas hoy (envases completos)" y "se come esta semana". La pastilla se decide con la
  caja: "sobre el máximo", "no confirmado" (si falta un precio), "usa la reserva" o "dentro".
- Si la compra no cabe, la app lo dice y da opciones: anotar la despensa, modo Económico, granel o feria, recetas más
  baratas. No recorta comidas.
- Nuevo aviso cuando la semana cubre menos del 90 % de las calorías de la meta de un adulto (H-3).

Resultado con los mismos 12 perfiles ficticios (antes = `bea012d`, después = esta versión). La caja es el total de la
lista de compras, sin despensa inicial:

| Perfil | Máximo | Caja antes | Caja después | Consumo antes | Consumo después | % kcal antes | % kcal después | Pastilla de la app |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| A | 40.000 | 81.730 | 60.089 | 35.898 | 35.936 | 75 | 70 | sobre el máximo |
| B | 25.000 | 65.866 | 51.061 | 22.483 | 22.474 | 59 | 56 | sobre el máximo |
| C | 40.000 | 71.717 | 56.869 | 35.989 | 35.986 | 81 | 81 | sobre el máximo |
| D | 40.000 | 70.611 | 59.012 | 35.973 | 35.981 | 92 | 89 | sobre el máximo |
| E | 40.000 | 78.440 | 67.859 | 35.998 | 35.888 | 76 | 68 | sobre el máximo |
| F | 40.000 | 56.807 | 51.061 | 35.576 | 35.510 | 96 | 92 | sobre el máximo |
| G | 25.000 | 53.907 | 44.657 | 22.483 | 22.472 | 85 | 76 | sobre el máximo |
| H (hogar 4) | 90.000 | 102.745 | 105.760 | 80.757 | 80.657 | 99 | 98 | sobre el máximo |
| I | 35.000 | 62.314 | 57.128 | 31.354 | 31.497 | 96 | 93 | sobre el máximo |
| J (menor) | 20.000 | 62.335 | 33.444 | 17.984 | 17.930 | — | — | sobre el máximo |
| K | 40.000 | 58.611 | 58.784 | 32.659 | 33.223 | 100 | 99 | sobre el máximo |
| L | 40.000 | 68.784 | 59.845 | 35.981 | 35.870 | 88 | 89 | sobre el máximo |

Lectura honesta:
- La caja baja en 10 de 12 perfiles, en promedio un 16 % (rango −46 % a +3 %). En H y K sube un poco (+3 % y +0,3 %): la búsqueda es
  aproximada.
- **Ningún perfil cabe en el máximo pagando envases completos en la primera semana sin despensa.** Ahora la app lo dice,
  en vez de marcar "dentro".
- La cobertura de calorías baja algunos puntos en varios perfiles (E −8, G −9, A −5). Se probó bajar a la mitad el peso
  de la caja: la caja subió y las calorías no mejoraron (A 69 %, E 66 %), así que se dejó el peso mayor. Cuando baja del
  90 %, la app avisa. Para cubrir más hace falta un presupuesto mayor o despensa: no se recortan comidas en silencio.
- El cambio en J también viene del modo seguro (porciones generales en vez de un factor personal).

### 7.3 Lo que sigue pendiente
- Precios de Líder (4.77): el propietario confirma su origen o se excluyen.
- Alergias más allá del texto (4.81), y bienvenida completa con clics y accesibilidad (4.82).
- La caja del resumen se calcula al armar la semana. Si después cambias recetas a mano, el número del resumen no se
  actualiza; la pestaña Compras siempre muestra el valor actual.
- Encontrado de paso, **ya existía en `main`**: abrir la vista secundaria "presupuesto" llamando a `ir("presupuesto")`
  lanza el error "Invalid time value". No confirmé si un usuario llega ahí por los menús.

## 8. Límites del piloto que se respetaron

- Sin push ni merge a main, sin publicar en producción y sin gastos. Rama `pilot/qa-perfiles`; PR en borrador.
- Sin nuevas extracciones de precios ni intentos de saltar bloqueos (Líder, Tottus).
- Sin datos personales: perfiles ficticios y un "Alimento QA ficticio" que solo existe dentro de la prueba.
- No se borró ninguna función. Los 2 arreglos van en commits separados y se pueden revertir uno por uno.
- El issue pedía "primero corregir solo un problema seguro y reversible". Corregí dos (H-1 y H-2) porque los dos son
  restricciones obligatorias y son cambios chicos. Si se prefiere uno solo, basta revertir el commit de H-2.
- No se generaron imágenes. Las capturas son de pantalla, no imágenes generadas.

### 7.4 Revisión de los precios de Líder (H-7, pedido del propietario)
- Medido con script sobre `super.json` incrustado: 73 precios de Líder en 72 alimentos (68 vigentes en la app tras
  combinar fuentes), todos del 2026-12-03; 51 alimentos solo tienen precio de Líder. Sin notas por producto.
- Origen: el archivo original del propietario (`backups/Mi_alimentacion_v1.4_original_2026-12-03.html`) ya los traía,
  iguales. No hay lector de Líder en `scripts/`; IMPORT_STATUS y AUDITORIA dicen "manual, sin automatización".
  No se hicieron lecturas nuevas de Líder.
- Corregido: la bienvenida decía "Sin precios: su sitio no permite leerlos" aunque el plan los usa. Ahora dice
  "Solo precios de referencia del 3 de diciembre (su sitio no permite leerlos a diario)".
- Hallazgo nuevo (H-10, TASKS 4.84): lo que se marcaba en "Dónde compras" no filtraba precios. **Corregido con
  autorización del propietario:** ahora filtra los precios de referencia de las tiendas que ofrece (Feria y Mayoristas
  agrupan sus comercios). Sin elección no filtra; carnicería, panadería y el promedio Odepa de supermercados siguen
  dependiendo solo de la lista de Tiendas; los precios pagados nunca se filtran. Prueba (adulto ficticio, máximo
  $40.000): sin elección la caja es $56.538 sin faltantes; sin Líder, $56.069 con 6 ingredientes sin precio
  (la app dice "no confirmado"); solo Líder, $49.985 con 6 sin precio. Los 12 perfiles no cambian (no eligen tiendas).
- Decisión del propietario (2026-12-17): **se mantienen** como referencia antigua, con su fecha visible.

### 7.5 Observaciones restantes (pedido del propietario: "avanza con las demás")
Cifras medidas con scripts (`tests/qa_perfiles_prueba.mjs`, `qa/resultados_qa_perfiles.json`).
- **4.83 Vista Presupuesto:** había dos funciones `lunesDe` (una devuelve texto, otra un Date) y la segunda tapaba a la
  primera. Ahora la de texto se llama `lunesISO`. La vista abre sin errores y un gasto ficticio de $12.345 aparece, con
  $27.655 restantes de $40.000. Antes también la tarjeta de ahorro contaba $0 de gastos de la semana.
- **4.81 Alergias (avance):** bulgur, freekeh, espelta, kamut y farro cuentan como trigo/gluten (antes el bulgur pasaba).
  Regla "puede contener" para productos sin etiqueta: salsa de soya → trigo/gluten; embutidos (jamón, longaniza,
  salchicha…) → leche, soya, trigo/gluten. Efecto sobre 1.560 recetas: con gluten quedan 868 compatibles (101 salen solo
  por "puede contener"); trigo 991 (102); leche 932 (7); soya 1.300 (12). El motivo dice "revisa la etiqueta". Los
  ingredientes desconocidos ya no eran seguros y los sustitutos se filtran por alergia. Falta: leer los alérgenos y
  trazas de la etiqueta de cada producto.
- **4.82 Bienvenida y accesibilidad:** la bienvenida completa (16 pasos) se recorrió **solo con teclado** para los 12
  perfiles: todos los controles alcanzables con Tab, los datos quedan guardados y se arma la semana; para J (16 años) no se
  ofrece "bajar de peso". Corregido: las ventanas son diálogos con nombre, el foco entra, Esc cierra y el foco vuelve;
  cada etiqueta se une a su campo; al marcar una opción o escribir la edad el foco ya no se pierde; el número de
  personas se anuncia. Revisión automática en 10 vistas: 0 botones sin nombre, 0 campos sin etiqueta, 0 imágenes sin
  texto alternativo, 0 textos bajo el contraste mínimo (WCAG AA). No se probó con un lector de pantalla real.
  La bienvenida no pregunta sexo ni actividad: se siguen completando en Mi perfil.
- **4.76 EAN:** el lector de Unimarc y Alvi sí trae el código de barras; lo borraba `anexar_etiquetas`. Corregido y
  regenerado: Unimarc 7.158 de 7.177, Alvi 3.069 de 3.069; 7.809 códigos en 2 o más cadenas. Los 12 perfiles dan el
  mismo resultado que antes.

