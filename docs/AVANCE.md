# Avance frente al prompt maestro

Actualizado: 2026-12-04. Estados: ✅ hecho · 🟡 parcial · ❌ falta.
Los porcentajes los calcula `python3 scripts/avance.py` desde estas tablas (✅ = 1, 🟡 = 0,5, ❌ = 0).
Es una **estimación por clasificación**, no una medición: cada fila pesa lo mismo aunque no cueste lo mismo.

## A. Secciones funcionales del MASTER_SPEC
(Se excluyen las secciones de proceso: §1–3, §38, §44–47.)

| Sección | Estado | Nota |
|---|---|---|
| §4–5 Visión y configuración Chile (CLP, es-CL, Temuco) | ✅ | |
| §6 Volumen | 🟡 | alimentos 13.097 (meta 10.000 ✓) · productos 32.292 (meta 25.000 ✓) · recetas 66 (meta 500 ✗) |
| §7 Recopilación exhaustiva | 🟡 | USDA, ODEPA, Jumbo, Santa Isabel; faltan otras fuentes |
| §8 Fuentes nutricionales prioritarias | 🟡 | USDA sí; INTA/BDNAC y Open Food Facts Chile pendientes |
| §9 Base maestra de alimentos genéricos | 🟡 | 13.097 alimentos; 214 traducciones parciales |
| §10 Información nutricional completa | 🟡 | hasta 461 nutrientes USDA; vacíos sin rellenar (NULL) |
| §11 Pesos y medidas | 🟡 | 14.554 medidas caseras en español |
| §12 Productos comerciales | 🟡 | 32.292 productos; fichas con etiqueta en lectura nocturna |
| §13 Supermercados chilenos | 🟡 | Jumbo, Santa Isabel, ODEPA; Unimarc/Tottus sin acceso |
| §14 Líder | ❌ | bloqueado por el sitio; no se evade (solo boleta manual) |
| §15 Actualización automática de precios | 🟡 | ODEPA semanal verificado; supermercados semanal aún sin primera ejecución |
| §16 Recetario masivo | ❌ | 66 recetas; meta inicial 500, meta final 10.000+ |
| §17 Categorías del recetario | 🟡 | solo momento del día |
| §18 Gastronomía chilena | 🟡 | 12 clásicos |
| §19 Fotografías | 🟡 | 38 de 66 con licencia registrada |
| §20 Experiencia inicial | 🟡 | 11 de 18 pasos (faltan estilo "vibe", disgustos, alimentos en casa, preparación anticipada, generación y resultado) |
| §21 Motor automático de planificación | ❌ | el plan se arma a mano |
| §22 Aprovechamiento de ingredientes | ❌ | |
| §23 Motor de costos | 🟡 | costo por gramo, mejor tienda, envases |
| §24 Calendario alimenticio | 🟡 | semana manual por comida |
| §25 Lista de compras inteligente | 🟡 | desde el plan, por categoría; falta por pasillo y envases óptimos |
| §26 Comparación de supermercados | 🟡 | "dónde conviene"; pocas cadenas |
| §27 Presupuesto y ahorro | 🟡 | máximo semanal y reserva elegible |
| §28 Despensa | 🟡 | manual con vencimientos; no se llena ni descuenta sola |
| §29 ¿Qué puedo cocinar? | ❌ | |
| §30 Costos de artefactos | ❌ | |
| §31 Ficha completa de receta | 🟡 | nutrición, costo, porciones, foto; faltan dificultad, equipamiento, alérgenos |
| §32 Libros y favoritos | ❌ | |
| §33 Estadísticas nutricionales | 🟡 | metas y totales del día/semana |
| §34 Experiencia visual y navegación | 🟡 | pestañas del spec, tarjetas con foto, modo oscuro; falta gamificación y vistas secundarias |
| §35 Base de datos e infraestructura | 🟡 | SQLite local + archivos JSON; sin D1/API (requiere autorización) |
| §36 Modelo de datos | 🟡 | db/schema.sql |
| §37 Automatización sin Claude | ✅ | GitHub Actions: ODEPA, supermercados, fichas |
| §39 Panel de administración | ❌ | |
| §40 Calidad y trazabilidad | 🟡 | fuente y fecha por dato; SOURCES.md |
| §41 Seguridad y privacidad / cuentas | ❌ | sin cuentas ni sincronización entre equipos |
| §42 Pruebas | 🟡 | 22 pruebas + navegador; no corren en cada cambio |

## B. Experiencia tipo NeatEat (lo que ve la persona; tomado de §16, §19–21, §24–25, §28, §34)

| Función | Estado | Nota |
|---|---|---|
| Bienvenida de una pregunta por pantalla | ✅ | |
| Pestañas Inicio · Mi semana · Recetas · Compras · Despensa · Mi perfil | ✅ | |
| Tarjetas de receta con foto, buscador y orden | ✅ | |
| Modo claro/oscuro y transiciones | ✅ | |
| Escalar porciones de una receta | ✅ | |
| Metas y totales nutricionales del día y la semana | ✅ | |
| Plan semanal generado automáticamente | ❌ | requiere motor (§21) |
| "Cambiar esta receta" con alternativas compatibles | ❌ | requiere motor |
| Recetas filtradas por alergias, estilo, tiempo y equipamiento | ❌ | respuestas guardadas, aún sin filtro |
| Biblioteca grande de recetas con fotos | ❌ | 66 recetas |
| Lista de compras automática desde el plan | 🟡 | existe; falta por pasillo y envases |
| Precios reales del supermercado en la lista | 🟡 | Jumbo, Santa Isabel y ODEPA |
| Despensa que se llena al comprar y descuenta al cocinar | 🟡 | solo manual |
| Modo cocinar paso a paso | 🟡 | los pasos se muestran en la ficha |
| Favoritos | ❌ | |
| Cuenta y sincronización entre teléfono y computador | ❌ | requiere infraestructura autorizada |
