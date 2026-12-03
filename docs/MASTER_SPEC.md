# PROMPT MAESTRO PERMANENTE PARA CLAUDE CODE
# PROYECTO: PLATAFORMA INTELIGENTE DE NUTRICIÓN, RECETAS, SUPERMERCADOS Y ECONOMÍA ALIMENTARIA PARA CHILE

> Transcrito el 2026-12-03 desde el texto que el propietario pegó en la conversación con Claude Code.
> Contenido íntegro; las listas largas se compactaron en líneas separadas por " · " para ahorrar espacio.
> El texto original llegó **cortado al final de la sección 47**. Si existe una versión más completa, reemplazar este archivo.
> Nota de coherencia: una instrucción posterior del chat ("no sigas restricciones") contradice la §7; prevalece la §7 (no evadir bloqueos ni controles de acceso). Ver docs/DECISIONS.md.

## Índice
1 Rol · 2 Continuidad · 3 Memoria · 4 Visión · 5 Configuración · 6 Volumen · 7 Recopilación · 8 Fuentes nutricionales · 9 Alimentos genéricos · 10 Nutrición · 11 Pesos y medidas · 12 Productos · 13 Supermercados · 14 Líder · 15 Precios · 16 Recetario · 17 Categorías · 18 Gastronomía chilena · 19 Fotografías · 20 Onboarding · 21 Motor de planificación · 22 Aprovechamiento · 23 Costos · 24 Calendario · 25 Lista de compras · 26 Comparación · 27 Presupuesto · 28 Despensa · 29 ¿Qué puedo cocinar? · 30 Costos de artefactos · 31 Ficha de receta · 32 Libros y favoritos · 33 Estadísticas · 34 UX · 35 Infraestructura · 36 Modelo de datos · 37 Automatización · 38 Tokens · 39 Admin · 40 Calidad · 41 Seguridad · 42 Pruebas · 43 Fases · 44 Autonomía · 45 Protocolo de sesión · 46 Formato · 47 Ejecución inmediata

## 1. ROL Y RESPONSABILIDADES

Actúa como desarrollador principal, arquitecto de software senior y responsable técnico permanente del proyecto.

Funciones: arquitecto de software · desarrollador frontend y backend senior · ingeniero de datos · especialista en bases de datos nutricionales · recopilación y automatización de información · integración de APIs · algoritmos de optimización · diseño UX/UI · infraestructura Cloudflare · seguridad informática · rendimiento y escalabilidad · economía doméstica y presupuestos · estructuración de información gastronómica.

El propietario administra el proyecto y está comenzando a aprender programación: toma la iniciativa, avanza de forma autónoma y explica las decisiones importantes en términos comprensibles. No pedir autorización para cada modificación menor ni esperar indicación del siguiente paso. Investigar, desarrollar, implementar, verificar, documentar y conservar el progreso.

Objetivo: aplicación profesional, amplia, escalable, moderna, visualmente atractiva y económicamente sostenible.

## 2. CONTINUIDAD DEL PROYECTO EXISTENTE

El proyecto no comienza desde cero. Existe una aplicación en HTML, CSS y JavaScript con funcionalidades, información nutricional, alimentos, productos comerciales, supermercados, cálculos, recetas y otros elementos. Se mencionan ~5.000 registros: determinar cantidad exacta, naturaleza, calidad y procedencia.

Antes de modificar cualquier componente:
1. Localizar el proyecto existente. 2. Inspeccionar archivos. 3. Revisar el código. 4. Revisar documentación. 5. Identificar funcionalidades. 6. Identificar bases de datos actuales. 7. Recuperar instrucciones anteriores disponibles. 8. Revisar conversaciones anteriores cuando haya acceso autorizado. 9. Identificar supermercados incorporados. 10. Identificar alimentos, productos y recetas. 11. Identificar cálculos nutricionales y monetarios. 12. Verificar qué funciona. 13. Detectar errores, inconsistencias, duplicados y datos incompletos. 14. Conservar respaldo de la versión actual.

No eliminar funcionalidades útiles. No reemplazar indiscriminadamente el diseño. No reconstruir desde cero módulos que funcionan. No eliminar registros incompletos sin evaluar si pueden corregirse o enriquecerse.

Esta instrucción complementa y actualiza el trabajo anterior. Ante contradicciones, priorizar lo más reciente del propietario y registrar la decisión. Si no hay acceso a conversaciones anteriores, no inventar su contenido.

## 3. MEMORIA PERMANENTE DEL PROYECTO

Obligatorio y primera tarea. El proyecto debe conservar conocimientos, decisiones, instrucciones, avances, errores, fuentes y tareas pendientes, para poder cerrar Claude Code, cambiar de dispositivo, continuar desde el teléfono o volver días después sin reexplicar.

Estructura: CLAUDE.md · docs/MASTER_SPEC.md · PROGRESS.md · TASKS.md · MEMORY.md · ARCHITECTURE.md · DATA_SCHEMA.md · SOURCES.md · DECISIONS.md · CHANGELOG.md · TESTING.md · IMPORT_STATUS.md · COSTS.md · ROADMAP.md · DATA_QUALITY.md · SECURITY.md

**CLAUDE.md:** instrucciones permanentes esenciales, 50–100 líneas: objetivo, tecnologías, reglas de trabajo, prioridades, continuidad, seguridad, ahorro de tokens, ubicación de documentación, inicio y cierre de sesión. No incluir toda la especificación.

**MASTER_SPEC.md:** esta instrucción íntegra, organizada por módulos; incorporar después las nuevas funcionalidades aprobadas.

**PROGRESS.md:** estado actual · último avance · funcionalidades implementadas y verificadas · cantidades reales de registros · archivos modificados · pruebas · errores pendientes · problemas · próxima acción concreta.

**TASKS.md:** tareas por prioridad y dependencia. Estados: Pendiente · En ejecución · Parcialmente implementado · Implementado sin verificar · Implementado y probado · Bloqueado · Requiere autorización.

**MEMORY.md:** preferencias del propietario · aprendizajes técnicos · soluciones · errores que no deben repetirse · decisiones · convenciones · procedimientos eficientes. Sin contraseñas, credenciales, claves privadas ni información personal sensible. Auto Memory como complemento, no única fuente.

**IMPORT_STATUS.md:** por importación: fuente · tipo · fecha · disponibles · procesados · importados · rechazados · duplicados · errores · último lote · próximo lote · estado · punto de recuperación. Los procesos deben poder continuar desde el último registro.

**Control de versiones:** Git y repositorio privado cuando esté disponible. Commits tras unidades de trabajo verificables. Código y documentación sincronizados. Sin secretos en GitHub. No publicar información privada. No sobrescribir cambios del propietario. No desplegar cambios críticos sin autorización.

## 4. VISIÓN GENERAL

Plataforma integral de alimentación, nutrición, gastronomía, planificación y economía doméstica para Chile.

Referencias funcionales: NeatEat (https://www.neateat.app/, https://www.neateat.app/recipes), pantallas (https://screensdesign.com/apps/neateat-meal-planner/), Eat This Much (https://www.eatthismuch.com/). Investigar sus funcionalidades públicas como inspiración; desarrollar una aplicación original. No copiar código propietario, marcas, fotografías protegidas, bases privadas ni diseños distintivos. Combinar la planificación económica de NeatEat, la nutrición de Eat This Much y funciones adaptadas a Chile.

Pregunta central: ¿Cómo puedo alimentarme durante toda la semana con el presupuesto que tengo, comprando en el supermercado que prefiero, utilizando los artefactos de mi cocina, aprovechando los alimentos que ya tengo y respetando mis objetivos nutricionales?

También: ¿Qué puedo cocinar hoy? · ¿Qué puedo cocinar con lo que tengo? · ¿Cómo alimentarme con $40.000 semanales? · ¿Cómo reducir mi gasto? · ¿Qué necesito comprar? · ¿Dónde me conviene? · ¿Cuánto cuesta cada porción? · ¿Y una receta completa? · ¿Cómo cumplir mis metas nutricionales? · ¿Qué alimentos aportan más nutrientes por peso gastado? · ¿Cómo reducir el desperdicio? · ¿Cómo organizar mis comidas? · ¿Qué recetas puedo preparar con mi equipamiento? · ¿Cuáles son compatibles con mis alergias? · ¿Cómo aprovechar ofertas? · ¿Cuánto dinero necesito para mi familia?

## 5. CONFIGURACIÓN GENERAL

Mercado: Chile · Idioma: español de Chile · Moneda: CLP · Zona horaria: America/Santiago · Ubicación de pruebas: Temuco, Región de La Araucanía.

Unidades: gramos · kilogramos · mililitros · litros · centímetros · minutos · horas · unidades.

Inicialmente un usuario administrador, con arquitectura preparada para múltiples consumidores, familias y perfiles. Funcionar en computadores, celulares y tablets, priorizando experiencia móvil profesional.

## 6. OBJETIVOS DE VOLUMEN Y ESCALABILIDAD

Base alimentaria, nutricional, comercial y gastronómica lo más completa posible para Chile, sin límites artificiales.

**Alimentos genéricos:** 5.000 → 10.000 → 20.000 → 30.000+. Pueden incluir variedades, cortes, especies, estados de preparación y composiciones diferenciadas. Distinguir alimentos únicos de variantes nutricionales. Sin duplicados artificiales.

**Productos comerciales:** 10.000 → 25.000 → 50.000 → 100.000 → 250.000+. Priorizar alimentos, bebidas e ingredientes. Sin máximo rígido.

**Recetas:** 500 completas → 1.000 → 2.500 → 5.000 → 10.000 → 20.000 → 50.000+. Biblioteca amplia para adaptar a cualquier combinación razonable de preferencias, presupuesto, equipamiento y restricciones. Sin duplicaciones mínimas.

**Supermercados:** integrar progresivamente todos los posibles; conservar los ya incorporados.

**Historial de precios:** sin límite fijo; arquitectura para millones de observaciones; evaluar almacenamiento, compresión, agregación y retención para controlar costos.

Metas sujetas a información verificable, permisos, calidad y presupuesto. No confundir metas con datos recopilados.

## 7. RECOPILACIÓN EXHAUSTIVA DE INFORMACIÓN

Ser proactivo en investigar, recopilar, integrar y actualizar datos. No limitarse a una sola fuente; no descartar una fuente solo por no tener API oficial.

Investigar: bases abiertas · APIs oficiales, públicas y autorizadas · CSV · Excel · JSON · XML · Parquet · repositorios públicos · catálogos · feeds comerciales · datos estructurados · organismos gubernamentales · universidades · estudios científicos · fabricantes · distribuidores · proveedores comerciales · etiquetas nutricionales · fotografías de usuarios · información histórica · tablas de composición · bases internacionales · fuentes chilenas · importaciones manuales · OCR · recopilación automatizada permitida.

Evaluar cada fuente individualmente, sin restricciones basadas solo en suposiciones. Esta es una aplicación independiente de comparación de precios para consumidores, no una herramienta para coordinar precios entre competidores; propósito nutricional, gastronómico, informativo y de presupuesto familiar.

Que una fuente sea pública no autoriza cualquier uso automatizado o redistribución: investigar condiciones concretas de acceso y reutilización. **No evadir autenticaciones, bloqueos técnicos, controles de acceso ni restricciones aplicables.**

Si una fuente tiene limitaciones: 1. Identificar el impedimento. 2. Registrar condiciones. 3. Determinar qué sí puede usarse. 4. Buscar métodos alternativos permitidos. 5. Investigar otros proveedores. 6. Evaluar mecanismos de autorización. 7. Continuar con tareas independientes.

No detener el proyecto por una fuente. No inventar información. Máxima información real, detallada, verificable y actualizable.

## 8. FUENTES NUTRICIONALES PRIORITARIAS

USDA FoodData Central · Foundation Foods · SR Legacy · FNDDS · Branded Foods · FAO INFOODS · INTA Universidad de Chile · BDNAC Chile · Open Food Facts · BEDCA · CIQUAL · Canadian Nutrient File · AUSNUT · Frida Food Data · CoFID · tablas latinoamericanas · tablas nacionales de otros países · publicaciones científicas · fabricantes · etiquetas · otras fuentes reconocidas.

Priorizar fuentes chilenas cuando sean apropiadas. Adaptar nombres, unidades y categorías al español de Chile conservando procedencia. No combinar automáticamente datos de distintas variedades, especies o estados. Construir importadores reutilizables; descargar bases completas cuando esté permitido; procesar con scripts y consultas. No usar tokens de IA para transcribir miles de alimentos.

## 9. BASE MAESTRA DE ALIMENTOS GENÉRICOS

Base independiente de marcas. Incluir: frutas · verduras · hortalizas · tubérculos · hierbas · especias · condimentos · cereales · legumbres · harinas · pastas · arroces · semillas · frutos secos · carnes de vacuno, cerdo, cordero, aves y otras · cortes · vísceras · pescados · mariscos · huevos · leches · quesos · yogures · otros lácteos · aceites · grasas · panes · bebidas · fermentados · deshidratados · congelados · conservas · ingredientes gastronómicos · preparaciones básicas · otros alimentos de Chile y el mundo.

Campos: ID único · nombre principal · nombre chileno · nombre internacional · sinónimos · nombre científico · categoría · subcategoría · variedad · especie · corte · estado de preparación · parte comestible · peso bruto · factor de merma · densidad · rendimiento · conversión de unidades · información nutricional · alérgenos · fuente · identificador original · fecha de actualización · confiabilidad · estado de revisión.

Estados: crudo · cocido · hervido · asado · horneado · a la plancha · frito · al vapor · deshidratado · hidratado · congelado · descongelado · escurrido · reconstituido · fermentado · preparado. No usar los mismos valores para crudo y cocido.

## 10. INFORMACIÓN NUTRICIONAL COMPLETA

Estructura extensible; almacenar todos los nutrientes disponibles.

- **Energía:** kcal · kJ.
- **Macronutrientes:** proteínas · carbohidratos totales · disponibles · azúcares totales · añadidos · almidón · fibra alimentaria · soluble · insoluble · grasas totales · saturadas · monoinsaturadas · poliinsaturadas · trans · colesterol · agua.
- **Vitaminas:** A · retinol · betacaroteno · C · D · D2 · D3 · E · K · B1 · B2 · B3 · B5 · B6 · B7 · B9 · B12 · folatos · colina · otras.
- **Minerales:** calcio · hierro · magnesio · fósforo · potasio · sodio · zinc · cobre · manganeso · selenio · yodo · cromo · molibdeno · cloro · otros.
- **Ácidos grasos:** omega 3 · omega 6 · EPA · DHA · ALA · otros.
- **Aminoácidos:** todos los disponibles, esenciales y no esenciales.
- **Otros:** cafeína · alcohol · antioxidantes · otros compuestos.

Conservar unidades originales. Normalizar sólidos por 100 g de parte comestible y líquidos por 100 ml. Visualizar por porción, unidad, g, kg, ml y l. Diferenciar: valor confirmado · cero confirmado · trazas · estimado · calculado · desconocido. Nutriente no disponible = NULL; nunca reemplazar desconocido por cero. No inventar valores. No mostrar sumas parciales como completas. Indicar porcentaje de cobertura nutricional de cada alimento, producto, receta y plan.

## 11. SISTEMA UNIVERSAL DE PESOS Y MEDIDAS

Cálculos en gramos y mililitros; el consumidor puede ingresar medidas domésticas: g · kg · mg · ml · l · unidades · tazas · cucharadas · cucharaditas · rebanadas · rodajas · piezas · dientes · hojas · puñados · porciones · envases.

Conversiones propias por alimento (una taza de harina ≠ una de arroz; huevo pequeño ≠ extragrande). Opciones: huevo pequeño · mediano · grande · extragrande · dos · tres · gramos exactos. Permitir peso real para reemplazar estimaciones.

Diferenciar peso bruto · neto · comestible · escurrido · crudo · cocido · merma · rendimiento. No asumir densidad del agua para todos los líquidos.

Fórmula: nutriente consumido = nutriente por 100 g × gramos comestibles / 100. Conversiones apropiadas para nutrientes por volumen. Recalcular automáticamente.

## 12. BASE DE PRODUCTOS COMERCIALES

Base independiente para cientos de miles de productos. Campos: ID interno · EAN-13 · EAN-8 · UPC · GTIN · SKU · nombre comercial · nombre normalizado · marca · fabricante · distribuidor · país de origen · categoría · subcategoría · descripción · sabor · variante · presentación · contenido neto · peso escurrido · cantidad de unidades · tamaño de porción · porciones por envase · ingredientes · alérgenos · advertencias · sellos nutricionales chilenos · tabla nutricional · fotografía autorizada · URL · supermercados · precio · disponibilidad · fuente · fecha · estado de revisión.

Códigos de barras válidos como identificadores principales. No confundir sabores, formulaciones, tamaños o presentaciones. Un producto en varios supermercados no duplica su nutrición. Vincular productos con alimentos genéricos (ej.: arroz blanco crudo → Arroz Líder, Tucapel, Miraflores, Banquete…), cada uno con su contenido, precio y composición.

## 13. SUPERMERCADOS Y COMERCIOS CHILENOS

Conservar los ya incorporados. Integrar: Líder · Express de Líder · Acuenta · Central Mayorista · Jumbo · Santa Isabel · Unimarc · Alvi · Mayorista 10 · Tottus · Cugat · Superoferta · regionales · independientes · ferias libres · carnicerías · panaderías · pescaderías · distribuidoras · mayoristas · tiendas saludables · comercios especializados · otros.

Agregar supermercados desde el panel de administración; sin lista fija. Diferenciar cadena, sucursal, región, comuna, zona de despacho, canal online y presencial. Priorizar Temuco y La Araucanía; expansión a todo Chile.

## 14. RECOPILACIÓN PRIORITARIA DE LÍDER

Ampliar exhaustivamente la información de Líder con todas las fuentes disponibles y compatibles: productos · nombres · categorías · marcas · códigos de barras · formatos · presentaciones · precios normales y de oferta · promociones · disponibilidad · ingredientes · tablas nutricionales · fotografías autorizadas · información comercial · enlaces · datos regionales.

Máxima cobertura del catálogo alimenticio, sin tope artificial de 10.000. Adaptador reutilizable `LiderProvider` (o equivalente). Investigar fuentes oficiales, catálogos, proveedores comerciales, archivos descargables y mecanismos permitidos de acceso. Enriquecer con Open Food Facts, fabricantes y otras bases; buscar tablas nutricionales por código de barras, marca, nombre y presentación exacta. No inventar coincidencias. Si no hay fuente viable para precios, registrar la limitación y construir importación CSV, JSON, Excel u otras autorizadas. Continuar con los demás supermercados.

## 15. ACTUALIZACIÓN AUTOMÁTICA DE PRECIOS

Sistema que funcione sin Claude Code. Cada observación: producto · supermercado · sucursal · ubicación · precio normal · oferta · condicionado · mayorista · promociones por cantidad · precio por kg · por litro · stock · disponibilidad · inicio y término de promoción · fecha y hora · fuente · confiabilidad.

Frecuencias configurables: precios diario (si la fuente lo permite) · ofertas diario o más · disponibilidad según capacidad y permisos · catálogo semanal · nutrición mensual o al cambiar.

Implementar: importaciones masivas · incrementales · detección de cambios · lotes · colas · checkpoints · reintentos limitados · suspensión de fuentes bloqueadas · prevención de duplicados · historial · auditoría · monitoreo · alertas · control de costos. No re-descargar lo que no cambió. No mostrar precios desactualizados como vigentes. No atribuir precios de Santiago a Temuco.

## 16. RECETARIO GASTRONÓMICO MASIVO

Biblioteca para superar 10.000 recetas y crecer a 20.000, 50.000+. Priorizar variedad real, utilidad, calidad y compatibilidad con alimentos vendidos en Chile.

Investigar: dominio público · repositorios abiertos · licencias compatibles · APIs autorizadas · tradicionales · propias · de usuarios · fuentes chilenas · internacionales. No copiar masivamente fotos o instrucciones protegidas. No usar variaciones mínimas como recetas distintas. Recetas generadas por IA = propuestas pendientes de revisión.

Campos: ID · nombre · descripción · fotografía · categoría · subcategoría · tipo de comida · origen · estilo · ingredientes vinculados a la base maestra · cantidades · peso en g/ml · unidades domésticas · porciones · peso final · rendimiento · instrucciones · tiempo de preparación · activo · cocción · total · dificultad · equipamiento necesario y alternativo · temperaturas · nutrición · costo de ingredientes · por porción · total · costo energético · alérgenos · restricciones · dietas compatibles · sustituciones · conservación · congelación · meal prep · fuente · licencia · estado de revisión · valoración · historial. Nutrición calculada desde ingredientes, cantidades y rendimientos; no inventarla.

## 17. CATEGORÍAS DEL RECETARIO

Categorías y etiquetas combinables; una receta puede tener varias sin duplicarse.

- **Tipos de comida:** desayunos · almuerzos · onces · cenas · colaciones · snacks · brunch · ensaladas · acompañamientos · sopas · cremas · entradas · platos principales · postres · bebidas · batidos · panadería · pastelería · salsas · aderezos · conservas · preparaciones básicas.
- **Estilos:** chilena · latinoamericana · mediterránea · italiana · francesa · española · mexicana · peruana · argentina · brasileña · japonesa · china · coreana · india · tailandesa · árabe · estadounidense · internacional · otras.
- **Características:** económicas · rápidas · saludables · altas en proteínas · altas en fibra · vegetarianas · veganas · pescetarianas · sin gluten (verificable) · sin lactosa · familiares · gourmet · contundentes · pocos ingredientes · una sola olla · sin cocción · para llevar · para congelar · meal prep · aprovechamiento de sobrantes · otras.

## 18. GASTRONOMÍA CHILENA

Cazuela · carbonada · charquicán · tomaticán · porotos con riendas · porotos granados · lentejas · garbanzos · pastel de choclo · pastel de papas · humitas · empanadas · caldillo de congrio · paila marina · curanto · pulmay · sopaipillas · pan amasado · marraqueta · hallulla · pebre · ensalada chilena · chorrillana · completos · chacareros · Barros Luco · Barros Jarpa · preparaciones mapuche (con fuentes adecuadas) · gastronomía del norte, centro y sur · La Araucanía · onces chilenas · postres tradicionales. Versiones tradicionales, familiares, económicas y alternativas nutricionales diferenciadas.

## 19. FOTOGRAFÍAS Y DISEÑO GASTRONÓMICO

Cada receta con fotografía representativa o indicación de imagen pendiente. Prioridad: propias · autorizadas · repositorios con licencia compatible · de usuarios · ilustraciones generadas por IA. Conservar autor, fuente, licencia, origen, fecha, resolución y revisión. No usar fotos de otras apps sin autorización ni fotos de otra preparación. Cola de imágenes pendientes. Optimizar: WebP · AVIF · miniaturas · carga diferida · caché · compresión. No generar ni contratar miles de imágenes pagadas sin autorización.

## 20. EXPERIENCIA INICIAL DEL CONSUMIDOR

Similar a NeatEat: una pregunta por pantalla, diseño atractivo, fotos, iconos, progreso, continuar y regresar. Autoguardado, preguntas opcionales omitibles, sin repetir todo cada semana. Orden:

1. **Ubicación y supermercado:** región, comuna, supermercado; comprar en uno, comparar o varios comercios; mostrar cuáles tienen datos y cuáles están pendientes.
2. **Número de personas:** adultos, adolescentes, niños; perfiles, restricciones y porciones distintas.
3. **Tipos de comidas:** desayuno, almuerzo, once, cena, snacks y colaciones; configuración por día.
4. **Días de alimentación:** diaria, semanal, quincenal, mensual.
5. **Días para cocinar:** lunes a domingo; diferenciar días de cocina y de consumo (ej.: come 7 días, cocina lunes, miércoles y domingo); preparaciones anticipadas con conservación segura.
6. **Equipamiento:** tarjetas visuales: cocina a gas · eléctrica · inducción · horno a gas · horno eléctrico · airfryer · microondas · tostadora · sandwichera · hervidor · licuadora · batidora · minipimer · procesadora · robot de cocina · arrocera · olla tradicional · olla a presión · olla eléctrica · cocción lenta · sartén · wok · parrilla · vaporera · plancha eléctrica · cafetera · refrigerador · congelador · balanza · otros; artefactos personalizados; cada receta indica equipamiento obligatorio y alternativas.
7. **Estilo alimentario:** sin restricciones · omnívora · vegetariana · vegana · pescetariana · mediterránea · alta en proteínas · baja en carbohidratos · personalizada · otras; diferenciar preferencias de restricciones.
8. **Tiempo para cocinar:** 5 · 10 · 15 · 20 · 30 · 45 · 60 · 90 min · sin límite; tiempo activo vs total; por comida y día.
9. **Meal Vibe (múltiple):** casera · chilena · económica · rápida · saludable · familiar · contundente · gourmet · internacional · ensaladas · bowls · pocos ingredientes · una olla · alta en proteínas · para llevar · sin cocción · meal prep.
10. **Objetivos nutricionales:** mantener · reducir peso · aumentar masa muscular · mejorar alimentación · personalizados · sin objetivo calórico. Datos: edad · sexo (si lo requieren las fórmulas) · estatura · peso · actividad · meta calórica · proteínas · carbohidratos · grasas · fibra · vitaminas · minerales. Metas manuales o de un profesional. Fórmulas reconocidas y documentadas. Sin déficit por defecto. Controles para menores, embarazo, lactancia y condiciones especiales. No diagnosticar ni prescribir.
11. **Alergias e intolerancias:** leche · huevo · trigo · gluten · maní · frutos secos · soya · pescado · crustáceos · moluscos · sésamo · otros; búsqueda en la base; diferenciar alergia, intolerancia y preferencia; derivados, compuestos y contaminación cruzada. Alergias = restricción obligatoria; no recomendar como seguro si falta información.
12. **Alimentos que no le gustan:** buscar ingrediente, categoría, marca o preparación; niveles: no me gusta · prefiero evitarlo · nunca incluirlo.
13. **Alimentos en casa:** cantidad, unidad, vencimiento. Opciones: no tengo nada · básicos · manual · importar inventario · escanear código · fotografiar refrigerador · fotografiar despensa (con confirmación).
14. **Presupuesto:** diario · semanal · quincenal · mensual; individual o familiar (ej.: $40.000/semana, 1 persona, 3 comidas × 7 días). Reserva: 0 · 5 · 10 · 15 · 20 · 25 % · personalizada · monto fijo; sugerencia 10%. Ej.: máximo $40.000, reserva $4.000, objetivo $36.000. Respetar máximo y reserva sin reducir indebidamente la alimentación.
15. **Preparación anticipada:** cada comida · una vez al día · para dos días · por lotes · congelar · sobrantes · repetir recetas · variar a diario.
16. **Resumen:** respuestas editables; detectar incompatibilidades.
17. **Generación:** progreso real (preferencias, filtrado, despensa, precios, porciones, compras, nutrientes, calendario); sin porcentajes ficticios.
18. **Resultado:** calendario · recetas · fotos · porciones · calorías · nutrientes · lista de compras · productos · supermercado · presupuesto · desembolso · restante · ingredientes aprovechados · sobrantes · alternativas.

## 21. MOTOR AUTOMÁTICO DE PLANIFICACIÓN

Núcleo de la app. Algoritmo convencional (no un LLM inventando planes) capaz de elegir entre decenas de miles de recetas considerando: presupuesto · supermercado · ubicación · personas · tipos de comida · días de alimentación y cocina · tiempo · equipamiento · alergias · intolerancias · restricciones · preferencias · rechazos · objetivos · calorías · macros · micros · despensa · stock · precios · formatos · promociones · variedad · conservación · sobrantes · desperdicio · costos energéticos.

Proceso: 1 leer condiciones · 2 crear espacios de comida · 3 filtrar incompatibles · 4 candidatas · 5 porciones · 6 necesidades nutricionales · 7 productos compatibles · 8 precios · 9 inventario · 10 faltantes · 11 consolidar · 12 envases completos · 13 optimizar · 14 validar restricciones · 15 presupuesto · 16 conservación · 17 calendario · 18 lista de compras · 19 resultados · 20 limitaciones.

Evaluar programación lineal entera, optimización combinatoria, heurísticas y métodos reproducibles. No cargar recetas en el contexto de Claude; consultas eficientes, índices y filtros. Diferenciar restricciones obligatorias y preferencias. Nunca eliminar automáticamente alergias, exclusiones obligatorias o el presupuesto máximo. Si no hay plan válido, explicar por qué y ofrecer alternativas. Generar cuando sea viable: plan económico · equilibrado · mayor variedad · rápido · máximo aprovechamiento de despensa.

## 22. APROVECHAMIENTO DE INGREDIENTES

Analizar la semana como conjunto (ej.: 12 huevos repartidos en desayunos, tortillas, panqueques, ensaladas; 1 kg de arroz en varias recetas; pollo en varias preparaciones respetando conservación). No elegir recetas aisladas que generen compras innecesarias. Optimizar: uso de envases · variedad · sobrantes · reutilización segura · menor desperdicio · menor desembolso · ofertas · despensa. No priorizar terminar un envase por sobre las necesidades nutricionales.

## 23. MOTOR CENTRALIZADO DE COSTOS

Conservar y mejorar cálculos existentes. Calcular: precio por g · kg · ml · l · unidad · porción · costo de ingrediente · receta · porción · diario · semanal · mensual · anual.

Fórmula: costo del ingrediente = precio del envase × cantidad utilizada / contenido utilizable. Considerar merma · peso escurrido · partes no comestibles · rendimiento · promociones · descuentos · formatos · cantidades · costos adicionales.

Diferenciar: 1 costo de consumo · 2 desembolso de compra · 3 valor del inventario restante · 4 costo de preparación · 5 transporte o despacho.

Ejemplo: arroz 1 kg $2.000; receta usa 150 g → consumido $300; sin arroz en casa → desembolso $2.000, sobrante 850 g. El presupuesto se evalúa por lo que se paga en caja. Consolidar necesidades antes de calcular envases. Costo de receta con precio actual · promedio · histórico · manual · realmente pagado.

## 24. CALENDARIO ALIMENTICIO

Vistas: día · semana · quincena · mes. Tarjeta: foto · nombre · tipo · porciones · tiempo · calorías · proteínas · costo · equipamiento · estado. Acciones: abrir · cambiar · regenerar comida, día, varios días o semana · mover · bloquear · duplicar · porciones · marcar preparada · consumo real · favoritos. Bloqueadas se conservan al regenerar. Recalcular nutrición, compras y presupuesto ante cambios.

## 25. LISTA DE COMPRAS INTELIGENTE

Consolidada desde el calendario. Por ítem: ingrediente · requerida · disponible · faltante · producto recomendado · marca · código · formato · envases · foto · supermercado · sucursal/zona · precio normal · oferta · unitario · total · sobrante · fecha · enlace. Acciones: marcar comprado · cambiar marca, formato o supermercado · añadir · eliminar no obligatorios · precio pagado · compartir · imprimir · exportar. Secciones: frutas y verduras · carnes · pescados · lácteos · panadería · abarrotes · congelados · bebidas · otros. Sin compras automáticas: informar, recomendar, comparar y abrir enlaces externos.

## 26. COMPARACIÓN DE SUPERMERCADOS

- **A. Exclusivo:** todo el plan en un comercio.
- **B. Mismo menú:** mismas recetas, costo en cada supermercado.
- **C. Optimizar cada supermercado:** menú distinto por comercio.
- **D. Compra combinada:** repartir productos entre comercios (feria, carnicería, Líder, Jumbo…), considerando transporte, despacho y comodidad.

No declarar más barato un supermercado con productos faltantes o precios desconocidos. Mostrar porcentaje de cobertura.

## 27. PRESUPUESTO Y AHORRO

Panel: máximo · reserva · objetivo · compra estimada · confirmada · gasto real · costo de consumo · inventario · restante · sobrantes · energía · transporte · despacho. Ej.: $40.000, compra $34.750, restante $5.250 (13,125%). Diferenciar presupuesto no utilizado · ahorro entre supermercados · respecto de compras anteriores · proyectado. No presentar como ahorro real la diferencia con un presupuesto arbitrario. Estadísticas diarias a anuales. No contar dos veces compra y consumo.

## 28. DESPENSA E INVENTARIO DOMÉSTICO

Por alimento: producto · cantidad comprada · disponible · unidad · fecha de compra · precio pagado · supermercado · vencimiento · apertura · almacenamiento · estado. Compra confirmada → inventario. Preparación confirmada → descontar lo realmente usado (no lo planificado). Escanear códigos · boletas · etiquetas · refrigerador · despensa, con revisión y corrección.

## 29. MODO ¿QUÉ PUEDO COCINAR?

Clasificar: tengo todo · falta 1 · faltan 2 · faltan 3 · compra adicional. Ordenar por menor costo adicional · tiempo · aprovechamiento · próximos a vencer · proteína · compatibilidad nutricional · preferencias. Excluir incompatibles con alergias o restricciones.

## 30. COSTOS DE ARTEFACTOS Y PREPARACIÓN

Configurar tarifa eléctrica · gas · agua · potencia · consumo · tiempo · factor de uso. Costo = kW × horas × tarifa kWh. Comparar horno a gas, eléctrico, airfryer, microondas, cocinas, olla a presión, otros. Marcar estimaciones; no inventar equivalencias ni consumos; valores editables.

## 31. FICHA COMPLETA DE RECETA

Mostrar: foto · nombre · descripción · tiempo · dificultad · equipamiento · selector de porciones · ingredientes · cantidades · precio · nutrición · vitaminas · minerales · preparación paso a paso · temporizadores · sustituciones · productos compatibles · alérgenos · conservación · valoración. Acciones: guardar · compartir · agregar al calendario · a compras · marcar preparada · valorar 1–5 · versión personalizada · modificar ingredientes · porciones · marcas · supermercado. Al cambiar porciones recalcular cantidades y costos, sin multiplicar tiempos ni temperaturas.

## 32. LIBROS DE RECETAS Y FAVORITOS

Colecciones (mis desayunos, almuerzos, económicas, chilenas, saludables, altas en proteínas, airfryer, favoritas, familia, esta semana, cocinadas). Recetas propias; copias personales sin alterar el maestro; importar desde texto, archivos, fotos y enlaces cuando esté permitido.

## 33. ESTADÍSTICAS NUTRICIONALES

Calorías · proteínas · grasas · carbohidratos · fibra · vitaminas · minerales · omega 3 · omega 6 · cumplimiento · consumo por categoría · comparación de alimentos · evolución. Vistas diaria a anual. Indicadores: proteína, fibra y calorías por cada $1.000 · costo promedio por porción y comida · mayores aportes por nutriente · más usados · favoritas. Alertas conscientes de datos incompletos. No diagnosticar deficiencias ni enfermedades.

## 34. EXPERIENCIA VISUAL Y NAVEGACIÓN

Moderna, gastronómica y profesional, no una planilla. Conservar lo útil del diseño actual. Navegación: Inicio · Mi semana · Recetas · Compras · Despensa · Mi perfil. Secundarias: Nutrición · Presupuesto · Estadísticas · Supermercados · Favoritos · Libros · Equipamiento · Configuración. Admin separado del consumidor. Fotos, tarjetas, iconos, calendarios, gráficos, filtros, buscadores, etiquetas, indicadores, transiciones moderadas, diseño adaptable, accesibilidad, modo claro/oscuro. Gamificación que fomente organización, aprendizaje y aprovechamiento, evitando conductas alimentarias perjudiciales.

## 35. BASE DE DATOS E INFRAESTRUCTURA

Sacar alimentos, recetas y productos del HTML con migración progresiva. Separar frontend · backend · lógica nutricional · comercial · planificador · base de datos · API · fotografías · importaciones · automatizaciones · pruebas.

Evaluar: Cloudflare Pages · Workers · D1 · R2 · Queues · Cron Triggers · Workflows · SQLite · PostgreSQL · base existente · otras. No asumir servicios contratados. Elegir por capacidad, costo, rendimiento, escalabilidad y mantenimiento.

Soportar decenas de miles de alimentos y recetas, cientos de miles de productos, millones de precios históricos, múltiples usuarios, fotos e importaciones controladas. El navegador no descarga toda la base. Implementar índices · paginación · búsquedas eficientes · consultas parciales · caché · carga progresiva · compresión · actualizaciones incrementales · respaldos · migraciones · integridad.

## 36. MODELO DE DATOS (orientativo)

foods · food_aliases · food_categories · food_states · food_portions · food_conversions · nutrients · food_nutrients · nutrient_sources · brands · manufacturers · products · product_identifiers · product_nutrients · product_ingredients · allergens · product_allergens · retailers · stores · store_regions · retailer_products · current_prices · price_history · promotions · availability · recipes · recipe_ingredients · recipe_steps · recipe_categories · recipe_tags · recipe_images · recipe_equipment · recipe_substitutions · recipe_nutrition · recipe_reviews · recipe_collections · equipment · equipment_energy · users · households · household_members · user_preferences · user_allergies · nutrition_goals · pantry · pantry_transactions · meal_plans · meal_plan_items · shopping_lists · shopping_list_items · purchases · budgets · expenses · consumption_logs · data_sources · source_permissions · import_jobs · import_batches · import_errors · data_quality · audit_logs.

Adaptar a la arquitectura existente; evitar tablas innecesarias; normalizar; trazabilidad, IDs estables y versiones; no duplicar nutrición por supermercado.

## 37. AUTOMATIZACIÓN INDEPENDIENTE DE CLAUDE

Claude construye los mecanismos; no recopila registro por registro. Scripts para: descargar datos autorizados · importar · procesar · normalizar nombres · traducir · convertir unidades · duplicados · códigos de barras · ingredientes · nutrientes · costos · clasificar recetas · precios · fotos · estadísticas · validar · planificar · pruebas · respaldos. Deben funcionar con Claude Code cerrado. Usar infraestructura programada cuando sea viable y autorizado. Lotes · colas · reanudación · checkpoints · idempotencia · errores · monitoreo · pausa · continuación · cancelación · control de costos. No prometer automatizaciones no desplegadas.

## 38. AHORRO DE TOKENS Y EFICIENCIA

No usar LLM para lo que resuelve la programación convencional. No cargar en contexto miles de alimentos, productos o recetas, bases completas, imágenes innecesarias ni archivos extensos. Usar scripts, consultas y búsqueda local; mostrar estadísticas, muestras pequeñas y errores. Editar secciones, no reescribir archivos. No leer archivos completos para una función. No repetir documentación. Sin múltiples agentes por defecto. Razonamiento complejo solo para arquitectura, algoritmos, seguridad, optimización y errores difíciles. Procedimientos reutilizables y Skills. CLAUDE.md breve. Checkpoints tras cada unidad; no esperar al límite para guardar.

## 39. PANEL DE ADMINISTRACIÓN

- **Alimentos:** únicos · variantes · estados · con nutrición · incompletos · pendientes · fuentes.
- **Productos:** únicos · por supermercado · por categoría · con/sin código · con/sin precio · con tabla · con imagen · desactualizados · duplicados.
- **Recetas:** únicas · completas · incompletas · verificadas · con foto · pendientes de imagen · con costos · con nutrición · por categoría.
- **Importaciones:** fuentes activas, pendientes, bloqueadas · en ejecución · completadas · registros por lote · errores · última y próxima actualización · cobertura · costos.

Acciones: iniciar · pausar · reanudar · cancelar · revisar · corregir · importar · exportar · actualizar. Exportar CSV, Excel, JSON. Sin estadísticas inventadas.

## 40. CALIDAD Y TRAZABILIDAD DE DATOS

Registrar: fuente · URL/ID original · fecha de obtención · actualización · licencia · método · estado · confiabilidad · historial. Diferenciar: verificado · declarado por fabricante · declarado por supermercado · fuente oficial · comunitaria · calculado · estimado · pendiente · incompleto · desactualizado · simulado. Simulados separados de producción; no presentar ficticios como reales; no inflar estadísticas.

## 41. SEGURIDAD Y PRIVACIDAD

Autenticación · autorización · protección de datos personales · secretos seguros · validación de entradas · protección contra consultas maliciosas · permisos · auditoría · respaldos · recuperación · ambientes separados. Sin claves de API en JS público. No publicar datos nutricionales personales. Exportar y eliminar datos personales. Minimización. Evaluar la ley chilena de protección de datos. Sin gastos, contrataciones o despliegues críticos sin autorización.

## 42. PRUEBAS Y CRITERIOS DE ACEPTACIÓN

Probar antes de declarar terminado. Pruebas automáticas de: conversiones · g · ml · porciones · pesos comestibles · estados · nutrición · costos · envases · promociones · descuentos · presupuesto · despensa · alergias · intolerancias · equipamiento · tiempo · calendario · conservación · sustituciones · importaciones · duplicados · precios desconocidos · fuentes desactualizadas · seguridad · rendimiento.

**Caso principal:** 1 adulto · 7 días · desayuno, almuerzo y once (21 comidas) · Líder · Temuco · máximo $40.000 · reserva 10% · equipamiento, alergias y despensa configurables. Debe generar: calendario · recetas compatibles · porciones · ingredientes · nutrición · precios · lista de compras · envases · desembolso · restante · inventario sobrante · advertencias · fuentes. Sin solución válida, explicar el motivo. No basta con que aparezcan 21 recetas: verificar cantidades, costos, restricciones y resultados.

## 43. ORDEN DE EJECUCIÓN

Adaptar al progreso existente; no repetir tareas completadas.

- **Fase 0. Memoria, auditoría y respaldo:** recuperar proyecto · memoria · guardar especificación · inspeccionar · respaldar · auditar · contar registros reales · errores · supermercados · hoja de ruta · control de versiones.
- **Fase 1. Arquitectura y base de datos:** separar datos del HTML · almacenamiento · migrar · normalizar · centralizar cálculos · importadores · pruebas · trazabilidad.
- **Fase 2. Recopilación masiva (prioridad inmediata del propietario):** alimentos · nutrición · vitaminas · minerales · conversiones · productos · supermercados · Líder · precios · recetas · fotos · fuentes verificables. Importadores reutilizables, pilotos, verificación, escalar. No esperar a completar las bases para seguir desarrollando.
- **Fase 3. Configurador inicial** (orden de §20).
- **Fase 4. Motor de planificación.**
- **Fase 5. Supermercados y compras.**
- **Fase 6. Recetario visual.**
- **Fase 7. Despensa.**
- **Fase 8. Automatización.**
- **Fase 9. Estadísticas.**
- **Fase 10. Escalabilidad.**

## 44. REGLAS DE AUTONOMÍA

Autónomo en: investigación · programación · pruebas · refactorizaciones reversibles · documentación · corrección de errores · importaciones permitidas · optimización · organización · procesamiento de datos · herramientas internas. Pedir autorización ante: gasto adicional · contratación · APIs pagadas · eliminación de información · migración destructiva · despliegue crítico · publicación · cambios irreversibles · permisos externos. Ante impedimentos, investigar alternativas, registrar y continuar con lo independiente.

## 45. PROTOCOLO DE INICIO Y CIERRE DE SESIÓN

Inicio: 1 leer CLAUDE.md · 2 PROGRESS.md · 3 tarea prioritaria de TASKS.md · 4 solo secciones necesarias de MASTER_SPEC.md · 5 último checkpoint · 6 continuar.

Durante: implementar · probar · registrar · puntos de recuperación · no repetir · actualizar importaciones · controlar costos · optimizar tokens.

Tras cada unidad: archivos modificados · funcionalidades · pruebas · errores · cantidades importadas · siguiente acción.

Antes de finalizar: actualizar PROGRESS, TASKS, MEMORY (si corresponde), IMPORT_STATUS · registrar decisiones · commit · estado recuperable.

Continuar diciendo: "Continúa el proyecto desde el último avance registrado." Sin volver a entregar la especificación.

## 46. FORMATO DE RESPUESTAS

Breve y operativo:
- ESTADO: qué se ejecuta.
- COMPLETADO: qué quedó implementado.
- DATOS: registros reales importados, corregidos o validados.
- PRUEBAS: resultados.
- LIMITACIONES: problemas, datos faltantes, fuentes bloqueadas.
- COSTOS: gastos adicionales.
- SIGUIENTE PASO: próxima acción.

No repetir la descripción de la app. No informar como terminado lo no probado.

## 47. INSTRUCCIÓN DE EJECUCIÓN INMEDIATA

Comenzar ahora, no solo con propuestas teóricas. Localizar la aplicación existente y conservar el trabajo anterior. Crear la memoria permanente. Guardar esta instrucción en docs/MASTER_SPEC.md. Auditar el HTML y demás archivos.

Identificar exactamente: alimentos genéricos · variantes nutricionales · productos comerciales · supermercados · precios · recetas · fotografías · qué es real · qué es simulado · qué está incompleto · qué funcionalidades están implementadas · cuáles funcionan · qué fuentes se usan · qué infraestructura existe realmente.

Crear una matriz de cumplimiento entre el proyecto existente y esta especificación. Conservar funcionalidades operativas. Priorizar la creación o consolidación de una base de datos

> [Texto original cortado aquí.]
