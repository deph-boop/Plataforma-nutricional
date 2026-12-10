# Avance frente al prompt maestro

Actualizado: 2026-12-10. Estados: ✅ hecho · 🟡 parcial · ❌ falta.
Los porcentajes los calcula `python3 scripts/avance.py` desde estas tablas (✅ = 1, 🟡 = 0,5, ❌ = 0).
Es una **estimación por clasificación**, no una medición: cada fila pesa lo mismo aunque no cueste lo mismo.

## A. Secciones funcionales del MASTER_SPEC
(Se excluyen las secciones de proceso: §1–3, §38, §44–47.)

| Sección | Estado | Nota |
|---|---|---|
| §4–5 Visión y configuración Chile (CLP, es-CL, Temuco) | ✅ | |
| §6 Volumen | 🟡 | alimentos 13.097 (meta 10.000 ✓) · productos 42.390 de 4 cadenas (meta 25.000 ✓) · recetas 1.560 (meta 1.000 ✓) · historial de precios diario desde 2026-12-09 |
| §7 Recopilación exhaustiva | 🟡 | USDA, INTA, Open Food Facts, ODEPA, Jumbo, Santa Isabel, Unimarc, Alvi; faltan otras fuentes |
| §8 Fuentes nutricionales prioritarias | 🟡 | USDA completo; INTA 26 alimentos; Open Food Facts 4.903 con etiqueta |
| §9 Base maestra de alimentos genéricos | 🟡 | 13.097 alimentos; 195 con traducción parcial |
| §10 Información nutricional completa | 🟡 | hasta 461 nutrientes USDA; vacíos sin rellenar (NULL) |
| §11 Pesos y medidas | 🟡 | 14.554 medidas caseras en español |
| §12 Productos comerciales | 🟡 | 42.390 productos (Jumbo 23.226 · Santa Isabel 8.694 · Unimarc 7.408 · Alvi 3.062); fichas con etiqueta en lectura nocturna |
| §13 Supermercados chilenos | 🟡 | Jumbo, Santa Isabel, Unimarc, Alvi (diario) y ODEPA; Líder, Tottus, Cugat y Acuenta bloquean o prohíben (no se leen); Mayorista 10 = Super10 sin catálogo en línea (solo ofertas); faltan sucursales/comunas |
| §14 Líder | ❌ | bloqueado por el sitio; no se evade (solo boleta manual) |
| §15 Actualización automática de precios | 🟡 | diario en 4 cadenas + ODEPA semanal; historial con detección de cambios; se suspende ante bloqueo y conserva lo anterior; aviso de precio antiguo; precios por cantidad de Alvi; recordatorio de términos cada 6 meses; faltan sucursal y alertas |
| §16 Recetario masivo | 🟡 | 1.560 recetas (1.000 fitness, 46 ensaladas, 14 postres): meta inicial superada; 1.434 propuestas pendientes de revisión |
| §17 Categorías del recetario | 🟡 | 16 categorías (momento, chilenas, rápidas, vegetarianas, proteína, económicas, sopas, ensaladas, pescados, legumbres, pocos ingredientes, sin cocción, internacionales) y libros; 7 estilos internacionales con pocas recetas cada uno |
| §18 Gastronomía chilena | 🟡 | 96 recetas chilenas (varias propuestas por revisar) |
| §19 Fotografías | 🟡 | 38 de 1.500 con licencia registrada; el resto con ícono |
| §20 Experiencia inicial | 🟡 | 16 pantallas + arma la semana al terminar; falta pantalla de progreso detallado y perfiles por persona |
| §21 Motor automático de planificación | 🟡 | arma la semana sola (presupuesto, alergias, estilo, rechazos, equipamiento, tiempo, vibe, objetivo, despensa, aprovechamiento, valoración, desembolso por envase); falta micronutrientes y varias personas con metas distintas |
| §22 Aprovechamiento de ingredientes | ✅ | puntaje por ingredientes compartidos y despensa; penaliza envases sin usar; cocinar para el día siguiente; sobras anotadas ("Me sobró") van primero al plan antes de vencer (3 días, FoodSafety.gov) y no se compran |
| §23 Motor de costos | 🟡 | costo por gramo, mejor tienda, envases; separa consumo, desembolso, inventario, preparación (gas, luz, agua) y transporte/despacho; costo diario a anual; faltan merma y peso escurrido por alimento |
| §24 Calendario alimenticio | ✅ | vistas día/semana/quincena/mes; cambiar, regenerar comida, día, varios días o semana; mover, duplicar, fijar 📌 (se conserva al regenerar); semanas guardadas |
| §25 Lista de compras inteligente | 🟡 | por pasillo, envases, despensa, comparación, compartir e imprimir, tienda por producto, agregar y quitar productos, desglose pagas hoy/se usa/queda, productos con marca, formato y enlace de Jumbo/Santa Isabel por ítem (22 de 38 ítems de una lista de prueba); faltan código de barras en la lista y foto |
| §26 Comparación de supermercados | ✅ | A todo en una tienda · B mismo menú con total y % de cobertura por tienda · C menú optimizado por tienda · D compra combinada con traslado; no declara más barata una tienda incompleta; 4 cadenas con precio |
| §27 Presupuesto y ahorro | ✅ | panel: máximo, reserva, objetivo, compra estimada y confirmada, gasto real, costo de consumo, sobrantes, inventario, energía, agua, transporte, despacho y restante (%); ahorro separado en 4 tipos (el presupuesto no usado no se presenta como ahorro); semana, mes y último año |
| §28 Despensa | 🟡 | lo comprado entra y cocinar descuenta; lugar (despensa/refri/congelador), abierto, fecha y precio de compra, tienda, tiempos de conservación FDA con fecha límite; falta escanear códigos y etiquetas |
| §29 ¿Qué puedo cocinar? | ✅ | grupos por lo que falta, orden por costo extra, vencimiento, tiempo, proteína; excluye incompatibles |
| §30 Costos de artefactos | ✅ | luz, gas y agua por receta y semana con datos de la persona; potencia, tiempo y factor editables; comparación de artefactos por 30 minutos; estimaciones marcadas |
| §31 Ficha completa de receta | 🟡 | foto, tiempo, dificultad, equipamiento, alérgenos, porciones, costo, nutrición, paso a paso con temporizador, compartir, sustituciones, valoración 1–5, conservación; faltan productos y marcas compatibles |
| §32 Libros y favoritos | ✅ | favoritas y libros propios; importar receta desde texto pegado o desde un enlace (schema.org/Recipe, con la fuente) |
| §33 Estadísticas nutricionales | ✅ | semana, registro, micronutrientes, omega 3/6, consumo por categoría, mayores aportes por nutriente, más usados, indicadores por $1.000, costo por comida, evolución de 30 días y último año |
| §34 Experiencia visual y navegación | ✅ | pestañas del spec, tarjetas, modo oscuro, logros y racha; vistas secundarias: Estadísticas, Presupuesto, Supermercados, Equipamiento, Mis alimentos, Estado de los datos |
| §35 Base de datos e infraestructura | 🟡 | SQLite local + archivos JSON + D1 activa para sincronizar (Worker /api); falta API de lectura del catálogo en D1 |
| §36 Modelo de datos | 🟡 | db/schema.sql |
| §37 Automatización sin Claude | ✅ | GitHub Actions: ODEPA, supermercados, fichas, pruebas |
| §39 Panel de administración | 🟡 | "Estado de los datos" de solo lectura con exportación CSV (precios, registro, despensa, alimentos, recetas); sin acciones de administración |
| §40 Calidad y trazabilidad | 🟡 | fuente y fecha por dato; SOURCES.md |
| §41 Seguridad y privacidad / cuentas | 🟡 | cuentas de prueba con usuario y contraseña (PBKDF2), administrador, límite de intentos, sitio cerrado con sesión; sincronización cifrada; faltan borrar la cuenta desde la app, recuperar contraseña y varias personas por hogar |
| §42 Pruebas | 🟡 | 39 pruebas automáticas en cada cambio + pruebas de navegador por función |
| §48 Contundencia, saciedad y proteína | 🟡 | reparto de calorías por comida, castigo a comidas chicas agrandadas, proteína del almuerzo; falta índice de saciedad (ISE + agua), holgura del presupuesto y "quedé con hambre" |
| §49 Estructura de comidas, organización y presupuesto bajo | 🟡 | almuerzo = fondo + ensalada, sopa/postre/cena liviana u once, días de cocina, proteína semanal por objetivo y fuerza, listado de rescate; falta CBA oficial, niveles de presupuesto y patrones de 5 comidas |
| §50 Bebidas, catálogo completo, comparación y precios diarios | 🟡 | bebestible con costo real, comparación por código de barras, precios diarios en 4 cadenas; faltan SERNAC (solicitud lista) y otras cadenas |

## B. Experiencia tipo NeatEat (lo que ve la persona; tomado de §16, §19–21, §24–25, §28, §34)

| Función | Estado | Nota |
|---|---|---|
| Bienvenida de una pregunta por pantalla | ✅ | 16 pantallas, termina armando la semana |
| Pestañas Inicio · Mi semana · Recetas · Compras · Despensa · Mi perfil | ✅ | |
| Tarjetas de receta con foto, buscador y orden | ✅ | |
| Modo claro/oscuro y transiciones | ✅ | |
| Escalar porciones de una receta | ✅ | |
| Metas y totales nutricionales del día y la semana | ✅ | |
| Plan semanal generado automáticamente | ✅ | 5 modos |
| "Cambiar esta receta" con alternativas compatibles | ✅ | |
| Recetas filtradas por alergias, estilo, tiempo y equipamiento | ✅ | "Compatibles conmigo" |
| Biblioteca grande de recetas con fotos | 🟡 | 1.560 recetas, 38 con foto |
| Lista de compras automática desde el plan | ✅ | por pasillo, envases, compartir |
| Precios reales del supermercado en la lista | 🟡 | Jumbo, Santa Isabel y ODEPA |
| Despensa que se llena al comprar y descuenta al cocinar | ✅ | |
| Modo cocinar paso a paso | ✅ | con temporizador |
| Favoritos | ✅ | y libros |
| Estadísticas de la semana | ✅ | |
| Logros y racha | ✅ | |
| Cuenta y sincronización entre teléfono y computador | ✅ | código de sincronización (sin correo), cifrado; servidor activo confirmado por el propietario |
