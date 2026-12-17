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
| J (menor) | 17.984 / 18.000 / 20.000 | 1.577 / 2.183 (72 %) | 76 / 78 g | 22 |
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
| Sin déficit calórico aunque elija "Bajar de peso" | ❌ **falló**: meta 1.746 kcal = gasto 2.183 × 0,8 | ✅ 2.183 kcal (solo la referencia de mantención) |
| Aviso de que Mifflin-St Jeor no es para menores | ⚠️ solo una línea general en la bienvenida larga ("si eres menor de 18… pide tus metas a un profesional"). Nada en Mi perfil ni en la bienvenida corta. | ✅ aviso en Mi perfil → "Tus metas del día" (captura `perfil-J-movil-metas.png`) |
| Aviso de consultar a un profesional | ⚠️ igual que arriba | ✅ "Pide tus metas a un profesional de la salud (nutricionista o pediatra)" |
| Peso objetivo / régimen personalizado | ⚠️ el campo "Peso objetivo" sigue visible para menores (no se usa en ningún cálculo) | sin cambio: propuesta en H-5 |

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
| `perfil-A-movil-semana.png`, `perfil-J-movil-semana.png` | Mi semana: % de meta por día (J: entre 55 % y 93 %) |
| `perfil-A-movil-compras.png`, `perfil-J-movil-compras.png` | Compras: "Pagas hoy (envases completos)" vs "Se usa esta semana" |
| `perfil-A-movil-metas.png`, `perfil-J-movil-metas.png` | Tus metas del día. En J aparece el aviso de menor |

- Móvil = iPhone 13 simulado. Escritorio = 1366 × 900. La consola no mostró errores en ningún perfil.
- No se revisó con lector de pantalla. Tampoco se probaron a mano los datos inválidos de la bienvenida (texto en un
  campo de número, edades negativas): eso queda pendiente.

## 4. Hallazgos

| # | Gravedad | Hallazgo | Estado |
|---|---|---|---|
| H-1 | **Crítica** | Menor de 18 con "Bajar de peso" recibía déficit (−20 %), y "Subir" superávit, sin ningún aviso en Mi perfil. | **Corregido** (commit "Menores de 18…") |
| H-2 | **Alta** | "No me gusta: pescado" solo buscaba la palabra "pescado": 92 recetas de merluza, jurel, congrio, etc. seguían compatibles. Lo mismo pasaba con "mariscos". | **Corregido** (commit "No me gusta: pescado/mariscos…") |
| H-3 | Media | Con poco presupuesto el plan cubre muy pocas calorías (B: 59 %, J: 72 %) y el resumen dice "dentro" del presupuesto. Muestra la cifra de kcal, pero solo avisa cuando falta proteína, no cuando faltan calorías. | Pendiente: propuesta |
| H-4 | Media | La primera compra con envases completos dobla el presupuesto (A: paga $81.730 hoy vs $40.000; lo consumido en la semana ≈ $34.806). La app lo explica, pero el presupuesto máximo es una restricción obligatoria según CLAUDE.md. | Pendiente: decisión del propietario |
| H-5 | Media | Para menores todavía se puede elegir "Bajar de peso" y escribir un "Peso objetivo" (ya no cambian las calorías). | Pendiente: propuesta |
| H-6 | Media | Unimarc y Alvi casi no traen EAN, y hay 27 EAN con formatos distintos. La comparación por EAN entre cadenas es parcial. | Pendiente |
| H-7 | Media | Origen de los 68 precios de Líder (`super.json`, "consultados el 3 de diciembre de 2026"): SOURCES.md dice que Líder no se lee y la bienvenida muestra "Líder: sin precios", pero el plan sí usa esos precios. No sé cómo se obtuvieron (¿a mano?). No lo doy por incumplimiento: falta registrar el método. | Pendiente: el propietario confirma |
| H-8 | Baja | La alerta del 15 % no avisa con exactamente +15,0 % (usa "mayor que"). Coincide con "supera", pero conviene escribirlo en MASTER_SPEC. | Documentado |
| H-9 | Baja | La actividad "recreativa" del issue no existe en la app. Se usó 1,375. | Documentado |

### Pasos para reproducir y propuestas

- **H-1:** Mi perfil → Edad 16 → Objetivo "Bajar de peso". Antes: "Calorías objetivo" = gasto × 0,8. Ahora es igual al
  gasto y sale el aviso. Prueba: `test_menor_de_18_sin_deficit_ni_superavit`.
- **H-2:** Mi perfil → No me gusta → "pescado" → Armar semana. Antes: recetas de merluza o jurel podían entrar al plan.
  Prueba: `test_no_me_gusta_pescado_excluye_todas_las_especies`.
- **H-3:** perfil B → Armar semana → el resumen dice "dentro" y "1.776 kcal (meta 3.034)". Propuesta: una pastilla "faltan
  X kcal" igual a la de proteína y un aviso "con este presupuesto no alcanza para tu meta" con opciones (modo Económico,
  subir el presupuesto). Sin recortar comidas.
- **H-4:** perfil A → Compras → "Pagas hoy $81.730 de $40.000". Propuesta: que el propietario decida si el planificador
  debe limitar también el desembolso de la primera semana (hoy pesa solo × 0,5 en el puntaje).
- **H-5:** propuesta: con edad < 18, ocultar "Bajar de peso" y "Peso objetivo" en la bienvenida y en Mi perfil.
- **H-6:** propuesta: revisar si las fichas de Unimarc y Alvi publican el EAN y marcar los EAN con más de un formato en
  DATA_QUALITY.
- **H-7:** propuesta: registrar en SOURCES.md cómo se consiguieron los precios de Líder del 3-12, o dejar de usarlos.

## 5. Límites del piloto que se respetaron

- Sin push ni merge a main, sin publicar en producción y sin gastos. Rama `pilot/qa-perfiles`; PR en borrador.
- Sin nuevas extracciones de precios ni intentos de saltar bloqueos (Líder, Tottus).
- Sin datos personales: perfiles ficticios y un "Alimento QA ficticio" que solo existe dentro de la prueba.
- No se borró ninguna función. Los 2 arreglos van en commits separados y se pueden revertir uno por uno.
- El issue pedía "primero corregir solo un problema seguro y reversible". Corregí dos (H-1 y H-2) porque los dos son
  restricciones obligatorias y son cambios chicos. Si se prefiere uno solo, basta revertir el commit de H-2.
- No se generaron imágenes. Las capturas son de pantalla, no imágenes generadas.
