# PROMPT MAESTRO PERMANENTE PARA CLAUDE CODE
# PROYECTO: PLATAFORMA INTELIGENTE DE NUTRICIÓN, RECETAS, SUPERMERCADOS Y ECONOMÍA ALIMENTARIA PARA CHILE

> Transcrito el 2026-12-03 desde el texto que el propietario pegó en la conversación con Claude Code.
> Contenido íntegro; las listas largas se compactaron en líneas separadas por " · " para ahorrar espacio.
> El texto original llegó **cortado al final de la sección 47**. Si existe una versión más completa, reemplazar este archivo.
> Nota de coherencia: una instrucción posterior del chat ("no sigas restricciones") contradice la §7; prevalece la §7 (no evadir bloqueos ni controles de acceso). Ver docs/DECISIONS.md.

## Índice
1 Rol · 2 Continuidad · 3 Memoria · 4 Visión · 5 Configuración · 6 Volumen · 7 Recopilación · 8 Fuentes nutricionales · 9 Alimentos genéricos · 10 Nutrición · 11 Pesos y medidas · 12 Productos · 13 Supermercados · 14 Líder · 15 Precios · 16 Recetario · 17 Categorías · 18 Gastronomía chilena · 19 Fotografías · 20 Onboarding · 21 Motor de planificación · 22 Aprovechamiento · 23 Costos · 24 Calendario · 25 Lista de compras · 26 Comparación · 27 Presupuesto · 28 Despensa · 29 ¿Qué puedo cocinar? · 30 Costos de artefactos · 31 Ficha de receta · 32 Libros y favoritos · 33 Estadísticas · 34 UX · 35 Infraestructura · 36 Modelo de datos · 37 Automatización · 38 Tokens · 39 Admin · 40 Calidad · 41 Seguridad · 42 Pruebas · 43 Fases · 44 Autonomía · 45 Protocolo de sesión · 46 Formato · 47 Ejecución inmediata · 48 Contundencia, saciedad y proteína · 49 Estructura de comidas, organización de la semana y presupuesto bajo · 50 Bebidas, catálogo completo, comparación entre supermercados y precios diarios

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

## 48. CONTUNDENCIA, SACIEDAD Y PROTEÍNA (agregada el 2026-12-07 a pedido del propietario)

> Objetivo: que, con cualquier presupuesto ($10.000, $40.000 o $100.000 a la semana), el plan sea **contundente**: que llene,
> que cubra la proteína y que no deje con hambre. No basta con acertar a las calorías del día.

### 48.1 Problema observado (caso real)
Con un presupuesto de $40.000 semanales, el plan propuso, por ejemplo, desayuno pan con huevo, almuerzo una ensalada de
tomate y cena plátano con algo: unas 1.800 kcal, con sensación de poca comida. Causas en el motor actual (§21):
1. **No hay reparto por comida.** El motor solo mira el total del día, así que puede elegir recetas livianas.
2. **Inflado de porciones.** Después, el factor del día (0,75 a 1,5) agranda las porciones hasta llegar a la meta: "1,5 ensaladas de tomate" no es un almuerzo.
3. **Meta baja con objetivo "bajar".** La meta de calorías (Mifflin-St Jeor) queda en el 80 % del gasto. Eso es correcto como meta, pero hace aún más importante que las comidas llenen.
4. **No existe medida de saciedad, volumen ni proteína por comida.** La proteína solo se revisa como total diario.

### 48.2 Definiciones
- **Contundencia (de una comida):** energía y proteína que aporta, comparadas con lo que le corresponde a esa comida (48.3).
- **Saciedad estimada (de un alimento o receta):** cuánto llena por cada caloría. Aumenta con el **volumen o peso por caloría**
  (baja densidad energética, Rolls), la **proteína** y la **fibra**; baja con la grasa y el azúcar concentrados. Holt y
  colaboradores (1995) midieron la saciedad de 38 alimentos y encontraron que se relaciona positivamente con proteína, fibra y agua,
  y negativamente con la grasa.
- **Volumen:** gramos (o ml) de la porción, incluida el agua de sopas y guisos.

### 48.3 Reparto por comida (configurable)
- La persona elige su **comida principal**: almuerzo por defecto; puede ser la cena.
- Porcentaje de las calorías del día por comida (±5 puntos de tolerancia):

| Comidas al día | Desayuno | Colación | Almuerzo | Colación | Cena |
|---|---|---|---|---|---|
| 3 | 25 % | — | 40 % | — | 35 % |
| 4 | 25 % | 10 % | 35 % | — | 30 % |
| 5 | 20 % | 10 % | 35 % | 10 % | 25 % |

  Si la comida principal es la cena, se intercambian los porcentajes del almuerzo y la cena.
- **Proteína por comida:** desayuno, almuerzo y cena con al menos **0,3 g por kg de peso**; la comida principal con al menos
  **0,4 g/kg** (unos 25 a 35 g en un adulto). Así la proteína se reparte en el día y no se concentra en una comida (Schoenfeld y Aragon, 2018).
- **Regla anti-inflado:** una receta que por sí sola aporta menos del 60 % de las calorías de su comida **no se agranda más de 1,25 veces**.
  En su lugar, el motor agrega un **complemento**: pan o marraqueta, arroz, papas, huevo duro, legumbres, sopa de verduras,
  ensalada grande, fruta, leche o yogur. Cada receta tiene un **rol**: plato principal · entrada o sopa · acompañamiento · postre · colación.
- Las porciones "por persona" se siguen ajustando según la meta, ahora **comida por comida**, no solo en el total del día.

### 48.4 Índice de saciedad estimado (ISE, de 0 a 100) por porción
Se calcula con datos del catálogo y se muestra como **estimado, no medido**. Los umbrales son decisiones del proyecto, a calibrar con 48.7:
- volumen = gramos por cada 100 kcal = 100 / (kcal por gramo)
- ISE = 100 × [0,40 × mín(1, volumen/150) + 0,35 × mín(1, proteína por 100 kcal / 10) + 0,25 × mín(1, fibra por 100 kcal / 4)]
- Categorías: 🟢 alta (65 o más) · 🟡 media (40 a 64) · 🔴 baja (menos de 40).
- Para sopas y guisos se usa el **peso final** (con el agua agregada). Las recetas necesitan `peso_final_g` o `agua_agregada_ml`, y el catálogo
  debe importar el **agua (g/100 g)** de USDA FDC, que hoy no trae.
- Si falta la fibra u otro dato, el ISE queda "sin dato". No se rellena con 0.
- Uso en el motor: penalizar comidas principales con ISE bajo; si el objetivo es "bajar", dar más peso al ISE.

### 48.5 Proteína
- **Meta por objetivo** (g por kg de peso al día): mantener 1,4 · bajar 1,8 · subir 1,6 a 2,0. Nunca se sugiere más de 2,2.
  La persona o su profesional pueden cambiarla manualmente.
- **Piso:** 1,2 g/kg al día. El motor lo trata casi como una restricción: solo se baja si el presupuesto no alcanza, y entonces lo avisa.
  - Si la persona marca enfermedad renal, embarazo o lactancia, o si es menor de edad, no se sube la proteína sobre la recomendación general (0,8 g/kg en adultos) y se aconseja consultar con un profesional.
- **Proteína barata primero:** se ordenan las fuentes por **costo de 10 g de proteína**, con precios reales calculados por un script.
  Ver 48.6 y la función existente "proteína por $1.000".
- **Suplementos:** opcionales y **apagados por defecto**. Con la opción "acepto suplementos", el motor puede incluir proteína en polvo
  (suero de leche o soya) solo si hay precio en la base. Se muestra aparte, comparando su costo por 10 g de proteína con el de los alimentos.
  Nunca es obligatorio y no se promueven marcas.
- Lácteos altos en proteína y bajos en calorías (yogur griego o "protein", quesillo, cottage, leche con proteína agregada): se
  identifican por etiqueta (más de 8 g de proteína por cada 100 kcal) y se usan como complemento para llegar a la meta.

### 48.6 Relación presupuesto ↔ necesidades ("la fórmula")
Todas las cifras salen de scripts con precios reales y se recalculan cuando se actualizan los precios.
- **Necesidad semanal:** kcal_sem = Σ por persona (kcal_día × días con comida); prot_sem = Σ (prot_día × días).
- **Pesos disponibles por cada 1.000 kcal:** P1000 = presupuesto objetivo / (kcal_sem / 1.000).
- **Costo de referencia:** C_base = costo de 1.000 kcal de una **canasta básica balanceada**: mezcla fija de cereales y pan, legumbres,
  huevos, leche o yogur, verduras y frutas de estación, una carne o pescado económico y aceite. Se calcula con la mediana de los
  3 productos más baratos de cada grupo. **Holgura:** H = P1000 / C_base.
- **Niveles de holgura:**

| Holgura | Nivel | Qué hace el motor |
|---|---|---|
| Menos de 1 | Insuficiente | Avisa con números. Protege primero la proteína (piso) y después las calorías: legumbres, huevos, arroz, pan, harina, fideos, avena, papa. Ofrece subir el presupuesto o bajar las comidas cubiertas. |
| 1 a 1,5 | Ajustado | Canasta económica: legumbres 3 a 4 veces por semana, huevos, pollo trutro, jurel, verduras de estación y compras en feria. |
| 1,5 a 2,5 | Cómodo | Más carnes magras, pescado, lácteos altos en proteína y fruta variada. |
| Más de 2,5 | Holgado | Prioriza variedad, preferencias y comodidad, como el tiempo de cocina. |

- **Orden de prioridades** cuando no alcanza para todo:
  1. Alergias y exclusiones.
  2. Presupuesto máximo.
  3. Piso de proteína.
  4. Calorías de la meta, nunca bajo el metabolismo basal salvo meta manual.
  5. Contundencia y saciedad.
  6. Fibra y micronutrientes.
  7. Preferencias.
  8. Variedad.
- **Ejemplo (datos de supermercado del 2026-12-03):**
  - 1 persona, $40.000 a la semana, 10 % de reserva (objetivo $36.000) y 2.300 kcal al día (supuesto) dan 16.100 kcal por semana, es decir, **$2.236 por cada 1.000 kcal**.
  - Costo de 1.000 kcal en productos básicos: arroz $262 · fideos $380 · porotos negros $573 · lentejas $781 · marraqueta $842 · huevos de gallina unos $3.655.
  - Costo de 10 g de proteína: porotos negros $93 · lentejas $101 · harina $96 · pechuga de pollo entera $252 · huevos unos $415 · yogur 0 % sin lactosa $570.
  - Conclusión: $40.000 permiten un plan contundente si la base es legumbres, cereales, huevos y pollo. El problema del caso real no fue el presupuesto, sino cómo se repartieron las comidas.
  - Algunos productos tienen precios por kilo dudosos (por ejemplo, trutro de pollo a $28 cada 10 g de proteína). §40 debe detectarlos y excluirlos del cálculo.

### 48.7 Aprender de la persona
- **Pregunta al registrar una comida:** "¿Quedaste con hambre?", de 1 a 5. Si la respuesta es "con hambre" (1 o 2) dos veces seguidas, la receta baja en el plan y el motor sube el ISE mínimo de esa comida.
- **Botón "Hazlo más contundente"** en cada comida del plan: agrega un complemento (48.3) o cambia por una receta de ISE más alto, sin pasar el presupuesto.
- **Registro libre:** "Hoy comí: pan integral con 3 huevos…". Se convierte en gramos con pesos por unidad conocidos (huevo XL, marraqueta, etc.)
  y muestra kcal, proteína y la diferencia con la meta. Los supuestos (por ejemplo, "1 pan = 90 g") se dejan visibles y se pueden editar.

### 48.8 Datos nuevos
- **Alimentos:** agua (g/100 g) · densidad energética (calculada) · categoría de saciedad · peso por unidad (huevos por calibre,
  panes chilenos, frutas y verduras), con fuente.
- **Recetas:** rol · peso final o agua agregada · ISE · proteína por porción · etiqueta "contundente" (ISE 🟢 y al menos 0,4 g/kg de proteína en una porción normal).
- **Perfil:** comida principal · acepta suplementos · condiciones que limitan la proteína · respuestas de hambre.

### 48.9 Interfaz
- En el plan, cada comida muestra: kcal · proteína · saciedad (🟢🟡🔴).
- En el día: barra de proteína (por ejemplo, "100 de 112 g") y de calorías.
- En la ficha de receta: ISE con una explicación simple ("llena mucho por su volumen y su proteína").
- Presupuesto: nivel de holgura (48.6) explicado en lenguaje simple.

### 48.10 Criterios de aceptación
1. Con 1 persona, $40.000 y 4 comidas, ninguna comida principal tiene menos del 25 % de las kcal del día y no hay recetas agrandadas más de 1,25 veces sin un complemento.
2. Cuando el presupuesto lo permite, la proteína del día es mayor o igual al piso en los 7 días.
3. El ISE está calculado o marcado "sin dato" en el 100 % de las recetas. Nunca aparece un 0 inventado.
4. Prueba con el día real del propietario (pan integral con 3 huevos ×2, garbanzos con yogur y zanahoria, yogur con avena): unas 1.545 kcal y 100 g de proteína con los supuestos indicados.
5. Si la holgura es menor a 1, la app lo explica con números y ofrece alternativas. Nunca entrega un plan "válido" que no cumpla el piso sin decirlo.

### 48.11 Fuentes
- Mifflin MD y colaboradores, 1990 (gasto energético).
- Rolls BJ, 2009, *Physiology & Behavior* (densidad energética y saciedad).
- Holt SHA y colaboradores, 1995, *European Journal of Clinical Nutrition*, "A satiety index of common foods".
- Schoenfeld BJ y Aragon AA, 2018, *Journal of the International Society of Sports Nutrition* (proteína por comida).
- Jäger R y colaboradores, 2017, posición de la ISSN (1,4 a 2,0 g/kg en personas que entrenan).
- IOM DRI, 2005 (0,8 g/kg al día en adultos).
- Precios: datos de supermercado del proyecto (§13 y §15).

## 49. ESTRUCTURA DE COMIDAS, ORGANIZACIÓN DE LA SEMANA Y PRESUPUESTO BAJO (2026-12-07, a pedido del propietario)

> Complementa la §48. Si algo choca con la §48, prevalece esta sección.

### 49.1 Reglas de estructura (obligatorias por defecto; la persona puede cambiarlas)
| Comida | Estructura mínima | Opcional |
|---|---|---|
| **Almuerzo** | **Plato de fondo + ensalada**, siempre | Sopa o entrada · postre (fruta o dulce) |
| Desayuno | Base (pan, avena, cereal o fruta) + **proteína** (huevo, lácteo, quesillo, legumbre) | Fruta |
| Colación | Fruta, lácteo o frutos secos; al menos una colación al día con proteína | — |
| Cena | La persona elige: **cena completa** (fondo + ensalada) · **once chilena** (pan + proteína + té o leche) · **cena liviana** (sopa o crema con proteína) | Postre |

- **Plato de fondo:** receta con rol "fondo". Debe aportar al menos 0,3 g/kg de proteína (0,4 g/kg si es la comida principal) y llegar a su parte
  de las calorías (§48.3), sola o con un complemento. Una ensalada sola **no** es un plato de fondo, salvo que cumpla esas dos condiciones
  (por ejemplo, una ensalada de quínoa con pollo).
- **Ensalada de acompañamiento:** al menos 150 g de verduras por porción, cruda o cocida (en invierno puede ser tibia), con aliño simple.
  Es barata, da volumen y fibra y casi no suma calorías: es la herramienta principal de saciedad.
- **Patrones de comidas que puede elegir la persona:**
  - D-A-C (3 comidas);
  - D-A-Col-C (4);
  - D-Col-A-C (4);
  - D-Col-A-Col-C (5);
  - D-A-Once (3, estilo chileno).
- **Rol de cada receta:** fondo · ensalada · sopa o entrada · postre · desayuno · colación · once · complemento.
  - Se asigna automáticamente: sopas y cremas son "sopa o entrada", salvo que aporten 300 kcal o más y 20 g o más de proteína, en cuyo caso pueden ser "fondo".
  - El recetario necesita **al menos 40 ensaladas de acompañamiento** simples y baratas (chilena, repollo y zanahoria, lechuga, pepino y tomate, betarraga, porotos verdes, coliflor, brócoli, apio y manzana, choclo y tomate, verduras cocidas, etc.).

### 49.2 Cuestionario "¿Cómo quieres organizar tu semana?" (en la bienvenida, §20, y editable en Mi perfil)
1. ¿Cuántas comidas al día y cuáles? (patrones de 49.1).
2. ¿Cuál es tu comida principal? (almuerzo o cena).
3. ¿Cómo es tu cena? (completa, once o liviana).
4. ¿Agregamos sopa o entrada? (nunca · algunos días · todos los días · solo en invierno).
5. ¿Postre? (no · fruta · a veces algo dulce).
6. Variedad:
   - distinto todos los días;
   - cocino para 2 días;
   - cocino 1 o 2 veces a la semana y guardo en potes (*meal prep*);
   - lo mismo de lunes a viernes.
7. ¿Cuántas veces a la semana quieres legumbres (porotos, lentejas, garbanzos) y pescado? ¿Días sin carne?
8. ¿Prefieres platos abundantes, aunque sean más livianos? Si dice que sí, el motor da más peso a la saciedad (ISE).
9. Objetivo (bajar, mantener o subir de peso) y entrenamiento (fuerza, cardio o ninguno; días por semana).
10. ¿Aceptas suplementos de proteína? (no, por defecto).
11. ¿Dónde compras?
    - supermercado · feria · almacén · mayorista (por ejemplo, la Vega) · internet;
    - ¿puedes ir a la feria y qué días?
12. Tiempo y equipamiento (ya existe).

### 49.3 Saciedad: cómo se calcula (precisa la §48.4)
- **Volumen o cantidad de comida.** Se muestra el peso del plato en gramos y una referencia en tazas (1 taza ≈ 240 ml).
  - Supuesto: 1 g ≈ 1 ml en comidas con mucha agua (sopas, guisos, ensaladas aliñadas). Para hojas verdes la taza es solo referencia.
  - Ejemplo de mensaje: "Este almuerzo pesa 650 g, unas 2,5 tazas de comida".
- **Densidad energética (kcal/g), en las categorías de Rolls (Volumetrics):**

  | Categoría | kcal por gramo | Cómo se usa |
  |---|---|---|
  | Muy baja | menos de 0,6 | comer libremente |
  | Baja | 0,6 a 1,5 | comer libremente |
  | Media | 1,5 a 4 | moderar |
  | Alta | más de 4 | moderar |

  Las personas tienden a comer un peso parecido de comida cada día, así que bajar la densidad deja la misma saciedad con menos calorías.
- **ISE de 0 a 100** (fórmula de la §48.4: volumen, proteína y fibra por cada 100 kcal).
  - Umbrales: 🟢 65 o más · 🟡 40 a 64 · 🔴 menos de 40. Son coherentes con la escala de Diet Doctor (0 a 100; 60 o más es saciedad alta, 40 a 59 media), que según su autor no fue probada en ensayos aleatorios. Por eso el ISE se presenta como **estimado**.
  - **ISE de una comida** = promedio del ISE de sus partes, ponderado por las calorías de cada una.
- **Referencias y validación:**
  - Índice de saciedad de Holt y colaboradores (1995, PMID 7498104): 38 alimentos en porciones de 240 kcal, con el pan blanco como 100. La papa cocida fue el más saciante (alrededor de 323).
    - **Prueba de calibración:** para los alimentos que estén en ambas listas, el orden del ISE debe parecerse al de Holt (correlación de Spearman de 0,5 o más). La tabla completa se carga desde el artículo original (no inventar valores).
  - El "Fullness Factor" (NutritionData, patente US 7.620.531) usa calorías, proteína, fibra y grasa por cada 100 g. **Sus coeficientes no se pudieron verificar en la fuente**: no se usa hasta confirmarlos.
- **Mínimos de volumen del almuerzo (decisión del proyecto, a calibrar con "¿quedaste con hambre?"):**
  - plato de fondo: 300 g o más;
  - ensalada: 150 g o más;
  - con objetivo "bajar": almuerzo completo de 450 g o más.

### 49.4 Proteína semanal y déficit calórico
- **Meta semanal = meta diaria × 7.** Un día puede variar ±15 %, pero la **suma de la semana** debe llegar al 100 %, o al menos al piso de 1,2 g/kg si el presupuesto no alcanza, y se avisa.
- **Metas por situación** (g por kg de peso de referencia al día):

  | Situación | g/kg/día |
  |---|---|
  | Mantener sin entrenamiento | 1,2 a 1,4 |
  | Bajar sin entrenamiento | 1,4 a 1,6 |
  | Bajar con entrenamiento de fuerza | 1,8 a 2,2 |
  | Subir con entrenamiento | 1,6 a 2,0 |

  - Con déficit, más proteína protege mejor la masa muscular: se ve una relación lineal entre proteína y masa magra (revisión de Refalo, Trexler y Helms) y se recomiendan 2,3 a 3,1 g por kg de masa magra (Helms y colaboradores, 2014).
  - Con obesidad (IMC 30 o más), se usa un **peso de referencia** en vez del peso actual: peso ideal + 0,25 × (peso actual − peso ideal).
- **Tamaño del déficit:** como máximo 20 % del gasto (o bajar 0,5 a 1 % del peso por semana). Nunca menos que el metabolismo basal, salvo meta manual.
- **Con déficit, la proteína va antes que las calorías** en el orden de prioridades de la §48.6. En el modo crítico (49.5) es al revés: primero la energía.
- **Proteína vegetal:** combinar legumbres y cereales en el mismo día mejora la calidad (no tiene que ser en el mismo plato). La soya es de buena calidad.
  En planes 100 % vegetales, avisar sobre la vitamina B12.

### 49.5 Modo presupuesto bajo
- **Referencia oficial:** Canasta Básica de Alimentos (CBA) del Ministerio de Desarrollo Social y Familia.
  - Abril de 2026: **$90.384 por persona al mes**, unos **$20.858 por semana** (× 12 / 52).
  - Se importa cada mes desde el Observatorio Social (PDF oficial) con fuente y fecha (tarea de §15/§37).
- **Nivel según presupuesto semanal por persona ÷ CBA semanal:**

  | Razón | Nivel |
  |---|---|
  | menos de 0,5 | 🔴 crítico |
  | 0,5 a 1 | 🟠 bajo |
  | 1 a 1,5 | 🟡 ajustado |
  | 1,5 a 2,5 | 🟢 cómodo |
  | más de 2,5 | 🔵 holgado |

  El motor usa además la holgura interna de la §48.6.
- **Ejemplo calculado con precios reales del 2026-12-03:** $10.000 a la semana = 0,48 CBA, nivel crítico.
  - Canasta de $9.270: porotos negros 1 kg · lentejas 1 kg · arroz 1 kg · spaghetti 800 g · avena 500 g · zanahoria 500 g · plátano 500 g.
  - Aporta unas **2.299 kcal y 104 g de proteína al día** (vegetal, legumbres con cereales) y 55 g de fibra.
  - **Sí cubre energía y proteína.** Le falta calcio, vitamina B12, variedad de verduras y frutas, y grasas.
    - La fibra es alta: subirla de a poco y con agua.
    - Las legumbres secas necesitan remojo y cocción larga: considerar el costo del gas (§30).
- **"Listado de rescate"** que la app entrega cuando el nivel es crítico o bajo:
  - Alimentos ordenados por **$ cada 10 g de proteína** y **$ cada 1.000 kcal**, con precios de esa semana. Por ejemplo, con los datos del 2026-12-03:

    | Alimento | $ por 10 g de proteína | $ por 1.000 kcal |
    |---|---|---|
    | Porotos negros | 93 | 573 |
    | Harina | 96 | — |
    | Lentejas | 101 | 781 |
    | Proteína de soya texturizada ("carne de soya", 1 kg) | 104 | — |
    | Fideos | 122 | 380 |
    | Garbanzos secos | 141 | — |
    | Arroz | 148 | 262 |
    | Harina tostada | 198 | — |
    | Avena | 240 | — |
    | Leche en polvo descremada | 280 | — |
    | Huevos | 415 | — |

  - Más verduras y frutas de estación (zanahoria, repollo, zapallo, cebolla, papa, plátano y manzana), de preferencia de la feria.
  - El texto dice: "Puedes elegir entre estos alimentos y repartirlos como prefieras". Abajo trae 2 o 3 menús de ejemplo armados con el listado.
- **Consejos que muestra la app:**
  - Legumbres y cereales secos en vez de listos (en caja o lata), comprar a granel, cocinar en cantidad y congelar.
  - Olla a presión para ahorrar gas.
  - Ir a la feria al final del día.
  - Mayoristas (Vega Modelo de Temuco) o compras compartidas entre vecinos.
  - Leche en polvo en vez de líquida.
  - Huevos por bandeja de 30.
- **Comprar fuera del supermercado:**
  - Usar precios ODEPA al consumidor (ya integrados) de **ferias**, carnicerías, panaderías y Vega de Temuco para comparar con el supermercado.
  - Usar los boletines mayoristas de ODEPA (Vega Modelo de Temuco) como referencia.
  - Nunca se evaden bloqueos (§7).
- **Ayuda pública:** si el nivel es crítico, mostrar con respeto y sin juzgar información oficial de programas como **PNAC** (niños, embarazo y lactancia) y **PACAM** (personas mayores), que se retiran en el CESFAM, y JUNAEB (estudiantes), con enlaces oficiales y sin pedir datos personales.
- **Honestidad:** el plan muestra "lo que sí cubre", "lo que falta" y "si sumas $X a la semana, cubres Y". Nunca se presenta como completo si no lo es.
- **Prioridades en el modo crítico:**
  1. Alergias y exclusiones.
  2. Presupuesto máximo.
  3. Energía hasta el metabolismo basal.
  4. Piso de proteína.
  5. Calorías de la meta.
  6. Saciedad.
  7. Micronutrientes clave (calcio, hierro, B12, vitamina C).
  8. Variedad.

### 49.6 Criterios de aceptación
1. Con el almuerzo activado, el 100 % de los almuerzos del plan tienen fondo + ensalada. El postre y la sopa solo aparecen si la persona los pidió.
2. El cuestionario de 49.2 cambia el plan: por ejemplo, "once" en la cena o "meal prep" (máximo 2 días de cocina) se respetan.
3. La proteína semanal llega a la meta cuando el nivel es ajustado o mejor. En los niveles bajo y crítico se informa cuánto falta.
4. Con $10.000 a la semana y 1 persona, la app muestra el nivel crítico, el listado de rescate con precios de la semana y un plan que cubre al menos la energía basal y el piso de proteína, o explica por qué no.
5. Prueba de calibración del ISE contra Holt (49.3).

### 49.7 Fuentes (§49)
- Rolls BJ, 2009, *Physiology & Behavior* 97:609–615 (densidad energética); categorías de Volumetrics.
- Holt SHA, Brand Miller JC, Petocz P, Farmakalidis E, 1995, *Eur J Clin Nutr* 49(9):675–690.
- Diet Doctor, "Satiety score" (escala de 0 a 100; no validada en ensayos).
- Helms ER y colaboradores, 2014 (proteína en déficit, 2,3 a 3,1 g/kg de masa magra); Refalo, Trexler y Helms (metarregresión).
- Ministerio de Desarrollo Social y Familia, Observatorio Social: informes de la CBA 2026.
- ODEPA: precios al consumidor y boletines mayoristas.
- Precios de supermercado del proyecto (2026-12-03).


## 50. BEBIDAS Y AYUDAS DE SACIEDAD, CATÁLOGO COMPLETO, COMPARACIÓN ENTRE SUPERMERCADOS Y PRECIOS DIARIOS (2026-12-07, a pedido del propietario)

### 50.1 Bebidas e hidratación (idea del propietario)
- El propietario propone jugos en polvo y bebidas zero como ayuda barata para hidratarse y "acompañar" (por ejemplo, una
  lata en el almuerzo), cuidando el presupuesto (una lata en oferta puede costar ~$500). La app las trata como **opción**,
  no como comida: no cuentan en el reparto de calorías (§49) ni reemplazan la ensalada o la proteína.
- Lo que dice la evidencia (para los textos de la app, sin exagerar):
  - **Agua antes de las comidas**: dos ensayos chicos encontraron más pérdida de peso con 500 ml de agua antes de las
    comidas principales (Dennis 2010: ~2 kg más en 12 semanas, personas de 55 a 75 años; Parretti 2015: 1,3 kg más).
  - **Bebidas con endulzantes vs agua**: ensayos aleatorizados de 12 semanas a 2 años muestran resultados parecidos al
    agua para bajar o mantener peso (Peters 2016 favoreció a las bebidas dietéticas; ensayos posteriores, equivalencia).
    La OMS (2023) sugiere **no usar** endulzantes como estrategia para controlar el peso (recomendación condicional,
    basada en buena parte en estudios observacionales). Conclusión para la app: "reemplazar bebidas con azúcar por agua
    o zero ayuda a no sumar calorías; el agua es lo primero; las zero son opcionales".
  - Los **líquidos llenan menos que los sólidos**: la bebida no reemplaza al plato contundente. Sí llenan las preparaciones
    con agua "dentro" del alimento: sopas, verduras, frutas y **gelatina sin azúcar** (~8 kcal por porción).
  - Niños: la etiqueta chilena de productos con edulcorantes dice "no recomendable para niños"; la app no sugiere zero
    ni jugos con edulcorante en planes de niños.
- **Precios reales** (script `scripts/bebidas_saciedad.py`, lectura Jumbo/Santa Isabel del 2026-12-04, etiqueta de cada
  producto; salida `data/analisis/bebidas_saciedad.csv`, 442 productos):
  | Opción | Más barato encontrado | Costo |
  |---|---|---|
  | Bebida zero/light 3 L | Máxima / Piri Zero 3 L ($980–$1.250) | **$114–$146 por 350 ml** ($327–$417 el litro) |
  | Lata zero en pack de 6 | Sprite sin azúcar pack 6 ($3.990) | **$665 por lata** |
  | Agua purificada 6 L | Cuisine & Co 6 L ($1.650) | $96 por 350 ml ($275 el litro) |
  | Jugo en polvo (sobre 7 g, 5 porciones según etiqueta) | Cuisine & Co ($210) | **$42 por porción**, ~5 kcal |
  | Gelatina sin azúcar (22 g, 10 porciones) | Gelatina Stevia ($760) | $76 por porción, ~8 kcal |
  Lectura: la lata sale ~5 veces más cara que la misma cantidad de bebida en botella de 3 L; el agua de la llave es
  prácticamente gratis. La app debe mostrarlo así: "tu lata diaria = $X a la semana; en botella grande = $Y".
- Funciones (tarea 4.21):
  1. Pregunta en el cuestionario (§49.2): "¿Qué tomas con las comidas?" agua de la llave / jugo en polvo / bebida zero /
     té o mate / no sé. Y "¿Cuántas al día?".
  2. Línea "Bebestibles" en la lista de compras y en el presupuesto semanal, con el formato más barato por litro
     (sobre, botella grande o lata) y aviso si la lata pesa mucho en el presupuesto (> 5 %).
  3. En modo presupuesto bajo (§49.5) se sugiere agua y jugo en polvo; nunca latas.
  4. "Ayudas de saciedad" baratas en el plan: sopa de verduras, gelatina sin azúcar, agua antes de comer, té o mate
     (registrar el endulzante: azúcar suma calorías).

### 50.2 Catálogo completo de un supermercado (estado real)
- **Ya se tiene el catálogo completo online de Jumbo (23.335 productos) y Santa Isabel (8.957)**, con precio, precio
  normal, precio con tarjeta, tamaño, precio por kilo/litro y enlace (lectura del 2026-12-03, `app/datos/supermercados.json`).
  Como referencia, un Jumbo mediano declara "más de 15.000 productos" por local (prensa 2022), incluyendo no alimentos.
- Alimentos y bebidas: 13.081 productos en Jumbo y 4.747 en Santa Isabel. Con etiqueta nutricional leída: 17.206 filas
  (15.543 fichas distintas, todas leídas al 2026-12-07). Enlazados a un alimento genérico del catálogo: 4.319.
- Lo que falta no es "tener más productos", sino **usarlos mejor**:
  1. Usar la **etiqueta del producto** directamente como alimento (proteína, kcal, porción) en el planificador y en el
     listado de rescate (§49.5), no solo el alimento genérico (tarea 4.22).
  2. Enlazar más productos con su alimento genérico (hoy 4.319 de ~17.800 de alimentos), con revisión por muestra.

### 50.3 Comparar el mismo producto entre supermercados
- Se compara por **código de barras (EAN)**: hoy 5.466 productos están en Jumbo y en Santa Isabel a la vez. Con la
  lectura del 2026-12-03: Santa Isabel más barato en 2.848, Jumbo en 1.674, igual en 944.
- Sin EAN (frutas, verduras, carnes a granel, marcas propias): se compara por **alimento genérico** y precio por kilo.
- Función (tarea 4.23): en cada producto, "En otro supermercado: $X (−Y %)"; en Compras, "Esta lista en Santa Isabel
  cuesta $A; en Jumbo, $B; dividiendo la compra, $C". Siempre con fecha del precio y aviso de que es precio online.
- **Otros supermercados** (estado al 2026-12-07; no se evaden bloqueos, §7):
  | Cadena | Estado | Vía permitida |
  |---|---|---|
  | Líder / Acuenta (Walmart) | robots.txt prohíbe recorrer productos y categorías | Boleta, ingreso manual, pedir acceso a Walmart Chile |
  | Unimarc / Alvi / Mayorista 10 / OK Market (SMU) | Unimarc responde 403; los demás no se pudieron revisar desde este entorno | Boleta, ingreso manual, pedir permiso a SMU |
  | Tottus | Términos prohíben reproducir sus compilaciones de datos sin permiso escrito | Pedir permiso escrito |
  | Cugat, Eltit y otros regionales | No revisados (bloqueados por la red de este entorno) | Revisar robots.txt y términos antes de cualquier lectura |
  - **Vía pública recomendada: SERNAC.** El "Cotizador de alimentos" del SERNAC compara por región y comuna Tottus, Jumbo,
    Santa Isabel, Líder, Unimarc, Cugat, Eltit, Alvi y Acuenta, con fecha de "última carga" y metodología publicada.
    Es información de un servicio público. Pasos (tarea 4.24): (1) revisar su metodología y si publica datos
    descargables; (2) si no, **pedir los datos por Ley de Transparencia** (gratis, portal.transparencia.cl); (3) usarlos
    como referencia por cadena y comuna (Temuco), con fuente y fecha, igual que ODEPA.
  - Precios aportados por personas: boleta (ya existe) y, más adelante, compartir precios de forma anónima entre
    usuarios de la misma comuna (requiere cuentas, §37).

### 50.4 Precios diarios
- Hoy los precios de Jumbo y Santa Isabel se leen **una vez por semana** (miércoles de madrugada), que fue la condición
  autorizada (docs/SOURCES.md). Un precio diario requiere **autorización expresa del propietario** y mantener las mismas
  reglas: robots.txt, pausa ≥ 2 s, programa identificado, se detiene ante 403/429.
- Propuesta (tarea 4.25): lectura **diaria solo de categorías de alimentos y bebidas** (~445 visitas/día, ~20–30 min
  de madrugada) y semanal para el resto (hogar, limpieza, mascotas…). Guardar el **historial** de precio por producto y
  día (mínimo histórico, "precio más bajo de los últimos 30 días", ofertas reales vs "falsas ofertas").
- La app debe mostrar siempre la fecha del precio, y avisar si tiene más de 7 días.
- Diseño técnico (cuando se autorice): `import_supermercado.py --solo-alimentos` (salta categorías no alimentarias) y
  `export_app_supermercados.py` que **combine por categoría** (lo no leído hoy se conserva con su fecha anterior; hoy
  solo conserva tiendas completas). Historial: archivo aparte por mes (`data/supermercados/historial/AAAA-MM.csv.gz`,
  ruta;fecha;precio, solo cambios), para no inflar `supermercados.json`.

### 50.5 Fuentes de esta sección
- Dennis EA y colaboradores, Obesity 2010 (PubMed 19661958); Parretti HM y colaboradores, Obesity 2015 (PubMed 26237305).
- Peters JC y colaboradores, Obesity 2016; ensayos posteriores 2023–2024 de bebidas con endulzantes vs agua (resumen en
  PMC10630128); OMS 2023, guía sobre edulcorantes (resumen de Harvard Nutrition Source).
- SERNAC: Cotizador de alimentos (sernac.cl/app/cotizador-alimentos) y ficha ChileAtiende 110025.
- Jumbo: llms.txt (estructura pública del sitio: categorías, fichas, sitemap).
- Datos propios: `scripts/bebidas_saciedad.py`, `app/datos/supermercados.json`, `data/supermercados/fichas.jsonl`.

## 51. DISEÑO PIXEL, PERSONAJE Y FOTOS DE PLATOS (2026-12-10, a pedido del propietario)

Estado al 2026-12-10: primera parte hecha (Inicio con anillos, mensaje del día, moneda pixel y gráfico de gasto;
calendario en Mi semana; íconos en Despensa). El resto de esta sección es la guía para continuar.
Cuando el propietario diga "continuemos con el diseño", partir por 51.1 y 51.4 (ver docs/TASKS.md 4.34–4.40).

### 51.1 Estilo general: toda la app en pixel art
- Referencias de estilo que dio el propietario (solo como inspiración de estética, NO copiar arte, personajes, nombres
  ni pantallas de esos juegos): "Bitcoin Billionaire" (pixel art 16-bit detallado, vertical para celular, vista
  isométrica tipo maqueta, mitad superior escena y mitad inferior pestañas grandes y coloridas, colores saturados,
  bordes definidos, animaciones constantes: luces, monedas que saltan) y "Room Clicker" (pixel art moderno, plano,
  frontal 2D, mucho espacio libre, menús discretos en los bordes).
- Le gustó la moneda pixel que gira y el gráfico de barras con días laterales difuminados: mantener ese lenguaje.
- Íconos: pixelados, estilo bloques (como los de los juegos de construcción), dibujados por nosotros.
- Aplicar por partes sin romper lo que funciona: primero tipografía/bordes/botones pixel, luego íconos, luego escenas.
- Respetar accesibilidad: contraste, tamaño de toque, `prefers-reduced-motion` para las animaciones.

### 51.2 Personaje (avatar) que evoluciona con los hábitos (idea tipo "mascota" de Duolingo)
- Creador de personaje pixel: hombre, mujer, sin género u otro; pelo largo/corto y estilos; colores de piel y pelo;
  ropa (poleras, vestidos, pantalones, etc.). Los sprites se dibujan por código o se toman de un paquete con licencia
  libre (registrar licencia en SOURCES.md). Nada de personajes de juegos existentes.
- Evoluciona con lo que la persona registra: comidas anotadas, ejercicio, hidratación, constancia.
  Con ejercicio de fuerza constante gana musculatura.
- Cuando no se usa la app: DECISIÓN PENDIENTE del propietario. Su idea inicial fue que el personaje engorde.
  Recomendación registrada: mostrar el descuido como cansancio, tristeza, plantas marchitas o pieza desordenada,
  y no como aumento de peso del cuerpo, para no asociar gordura con castigo (estigma de peso; la app la usarán
  personas que quieren bajar de peso). Confirmar con el propietario antes de implementar.
- Puede vivir en una "pieza" pixel que mejora con logros (escena tipo maqueta en Inicio o en Mi perfil).

### 51.3 Compras estilo videojuego e indicadores
- Compras con estética pixel/juego, más ordenada y dinámica.
- Indicadores tipo finanzas: proteína comprada vs meta semanal, gasto por categoría, cuánto queda en despensa
  para la próxima semana, compras que cuestan más hoy pero dejan insumos para otras recetas, y sugerencias de
  recetas de la semana siguiente que aprovechan lo que sobró.
- Precios siempre según los formatos reales del supermercado (hecho el 2026-12-10: ya no se compra "1 kg"
  de referencia; se elige el producto real que alcanza).

### 51.4 Fotos de recetas: realistas, estéticas y FIJAS (decisión del propietario, 2026-12-10)
- Estándar visual (las 3 fotos que eligió como modelo, en data/images/recetas/): `fit_yogur-frutillas-almendras.jpg`
  (bowl de yogur con frutas), `fit_pollo-quinoa-brocoli.jpg` (pollo grillado con arroz/quinoa y verduras de colores) y
  `fit_batido-verde.jpg` (botella de jugo verde). Luminosas, colores vivos, el plato y su contenido bien visibles,
  fondo limpio, aspecto de foto publicitaria ("que se vea como venta"), apetitosas.
- Lo que NO: `rec_cazuela.jpg`, `rec_pastel-choclo.jpg`, `rec_porotos-riendas.jpg` (oscuras, mantel recargado,
  luz plana, poco apetitosas). Se pueden reemplazar con el mismo flujo.
- Vajilla: plato beige para fondos, pocillo para sopas, plato chico para ensaladas, blanco para postres, vidrio para bebidas.
- Las fotos son realistas; el resto de la app va en estilo pixel. El dibujo pixel del plato
  (`scripts/prototipos/dibujo_receta.js`) queda como ícono (p. ej. al buscar recetas).
- **Todo lo que dice el nombre tiene que verse** (pedido del 2026-12-10): "Albóndigas con puré" = las albóndigas Y el
  puré, como porciones separadas en el plato. `worker/platos.js` separa el nombre en componentes (plato principal, cada
  acompañamiento, ensalada; lo espolvoreado como canela o chía va "por encima") y los traduce al inglés con un
  diccionario propio ($0, sin servicios externos). Platos de una sola preparación (sopas, bowls, batidos, tortillas,
  rellenos) piden que cada ingrediente nombrado se vea encima o en el corte.
- **Formato del prompt** (fijo, en `promptDe`): `Chilean home-cooked dish "<nombre>": <componentes y su lugar en el plato>.
  Served <vajilla>, <vista>. Every component named above must be clearly visible and recognizable.` + estilo publicitario
  (luz natural, colores vivos, madera clara, sin texto, sin manos). Las 3 opciones cambian la vista: 45°, desde arriba, 30°.
- **Revisión automática** (el formato convertido en preguntas, `preguntaRevision`/`leeRevision`): un modelo de visión
  (Llama 3.2 11B Vision en Workers AI) responde en JSON si se ve cada componente, si están separados, si es foto
  realista, nota de luminosidad/apetito 0–10 y si tiene texto. Pasa si: todos los componentes visibles, nota ≥ 7, sin
  texto, realista y (en platos con acompañamientos) separados. Si la mejor de las 3 pasa, se aprueba sola; si no, queda
  para el propietario con el motivo ("no se ve: puré de papas").
- Flujo (worker/fotos_reales.js, app/fotos-revisar.html, Mi perfil → Administrador → Revisar fotos):
  1. Cada 10 minutos (cron) se toma 1 receta sin foto y se generan 3 opciones con IA (FLUX.1 schnell; pasado el tope
     planificado para FLUX, SDXL-Lightning, que Cloudflare publica a $0) y se revisan solas.
  2. Costo $0: se cuentan las "neuronas" estimadas del día y se para en 8.000 (el tramo gratis es 10.000). En el plan
     gratis de Workers, si se pasara, Cloudflare rechaza la llamada y no cobra; la app lo marca y sigue al otro día.
     Si hay 30 o más recetas esperando al propietario, no se agregan nuevas.
  3. El propietario elige "✓ Esta", pide "Otra con IA" o "Sin foto por ahora"; y en "Aprobadas solas" puede
     "✗ Quitar" una que no le guste (la receta vuelve a la cola).
  4. La aprobada se guarda en D1 con su crédito y queda fija para siempre.
  5. Wikimedia Commons (fotos reales CC0/CC BY/CC BY-SA) quedó apagado (`BUSCA_COMMONS`): rara vez muestran la receta exacta.
- Ritmo esperado (estimado, verificar en el panel de Cloudflare → Workers AI): ~35 recetas/día con FLUX + más con
  SDXL mientras alcance el tramo gratis → las 1.556 recetas en 3 a 6 semanas, sin pagar.
- **CAMBIO 2026-12-10 (tarde): IA APAGADA.** El propietario vio las fotos con IA en el sitio: "se ven muy falsas,
  cambia las verduras y la fruta". Decisión: fotos REALES buscadas por las características de la receta.
  1. `busquedas(r)` arma búsquedas en inglés con los componentes ("turkey meatballs tomato sauce mashed potatoes
     broccoli" → menos exigente → nombre en español).
  2. Se busca en Pexels y Pixabay (si hay clave: secretos PEXELS_API_KEY / PIXABAY_API_KEY en Cloudflare, cuentas
     gratis), Openverse y Wikimedia Commons (sin clave; solo CC0, dominio público, CC BY, CC BY-SA).
  3. El revisor de visión puntúa hasta 6 candidatas con el mismo formato (componentes, luz, sin texto); quedan las
     3 mejores ordenadas y el propietario elige (sin aprobación automática: `AUTO_APROBAR = false`).
  4. `IA_ACTIVA = false`: el cron ya no genera imágenes. Las aprobadas solas antes del cambio siguen visibles en
     "Aprobadas solas por la IA" para quitarlas.
  Limitación: una foto real rara vez tiene exactamente los mismos acompañamientos; el revisor pone primero la que más calza.
- Lista de recetas: `python3 scripts/exporta_recetas_fotos.py` → app/datos/recetas_fotos.json (volver a correr si
  se agregan recetas). No usar fotos de terceros "modificadas": cambiar una foto con derechos no la vuelve libre.

### 51.5 Deporte: peso levantado y calculadora
- Registrar en cada sesión de fuerza: ejercicio, kg, series y repeticiones.
- Calculadora de 1 repetición máxima (fórmulas de Epley y Brzycki, citar fuente) y sugerencia de carga por
  repeticiones; progreso por ejercicio en el tiempo.
- Hidratación: registro simple de vasos/litros por día (alimenta también al personaje).

## 52. RESUMEN DE TODO LO PEDIDO HASTA EL 2026-12-10 (para retomar sin depender de la memoria)

El propietario pidió dejar en un solo lugar todo lo que ha pedido. Detalle en cada sección; estado en docs/TASKS.md.

### 52.1 Ya hecho y publicado
- Recetario con fichas, planificador semanal, presupuesto, despensa, compras con comparación de supermercados
  (§20–§50; ver TASKS 1.x–4.33).
- Estructura de comidas y modo presupuesto bajo (§49), bebidas y ayudas de saciedad, catálogo de supermercado (§50).
- Dictado por voz en los cuadros de texto (4.31).
- Inicio: anillos de calorías/proteína/carbohidratos/movimiento (eliges cuál va grande), mensaje del día, moneda pixel
  que gira y gráfico de gasto por día con lo gastado hoy. Mi semana: calendario primero, tocar un día muestra sus
  recetas, deporte de la semana debajo. Despensa: íconos por producto (4.32).
- Compras: precio según el envase real del supermercado, no "1 kg" de referencia (4.33).
- Fotos de recetas: realistas, fijas una vez aprobadas, 3 opciones por receta, revisión automática, todo lo del
  nombre visible y separado (§51.4, 4.35 y 4.41).

### 52.2 Pendiente (en orden sugerido)
1. Fotos: mirar las primeras aprobadas solas y las que esperan; si el revisor se equivoca, ajustar reglas (§51.4).
2. Estilo pixel en toda la app: tipografía, bordes, botones, luego escenas (§51.1, 4.36) e íconos propios estilo
   bloques (4.37). Inspiración solo estética: "Bitcoin Billionaire" y "Room Clicker", sin copiar nada.
3. Personaje pixel que evoluciona con comidas, ejercicio e hidratación (§51.2, 4.38). DECISIÓN PENDIENTE del
   propietario: cómo se ve el descuido (recomendación: cansancio o pieza desordenada, no engordar).
4. Compras estilo videojuego con indicadores: proteína comprada vs meta, gasto por categoría, sobrantes para la
   próxima semana y recetas que los aprovechan (§51.3, 4.34; el propietario iba a mandar un ejemplo).
5. Deporte: kg, series, repeticiones y calculadora de 1RM (§51.5, 4.39); hidratación diaria (4.40).
6. Saciedad y proteína (§48: 4.13–4.16), etiqueta del supermercado como alimento (4.22), Super10 (4.29),
   equipamiento/alérgenos declarados por receta (4.3), API paginada (1.5), Open Food Facts (2.2), INTA/BDNAC (2.3).
7. En pausa por decisión del propietario: SERNAC por Transparencia y cartas a supermercados (4.24, 4.30).

### 52.3 Reglas que el propietario fijó
- Sin pagar: todo dentro de tramos gratis; cualquier gasto se pregunta antes (CLAUDE.md).
- Respuestas en español simple con ESTADO / COMPLETADO / DATOS / PRUEBAS / LIMITACIONES / COSTOS / SIGUIENTE PASO.
- No inventar datos; no evadir bloqueos de sitios; no guardar claves ni datos personales en el repositorio.

## 53. SISTEMA AUTOMATIZADO DE FOTOS GASTRONÓMICAS CON IA (2026-12-10, especificación del propietario, secciones 1–20)

### 53.1 Auditoría (qué se reutilizó)
- Recetas: `app/Mi alimentacion v1.4.html` (ingredientes con gramos, porciones, pasos). El exportador
  `scripts/exporta_recetas_fotos.py` ahora también escribe `app/datos/recetas_detalle/NN.json` (bloques de 100 recetas)
  para que el Worker lea ingredientes, gramos y pasos sin cargar el HTML completo.
- Worker: `worker/fotos_reales.js` (cola, cron cada 10 min, revisión, aprobación, conteo de neuronas) y `worker/platos.js`
  (componentes del nombre). Se conserva el flujo de fotos reales (§51.4) como modo "reales".
- Nuevo: `worker/ficha.js` (motor de interpretación culinaria + ficha visual + prompt + control de calidad).

### 53.2 Ficha visual (JSON guardado en D1, tabla foto_trabajo.ficha, con versión)
- Campos: receta, estructura (23 tipos: plato, bowl, sopa, crema, guiso, sandwich, hamburguesa, ensalada, batido, huevo,
  repostería, postre, rellena, capas, untable, empanada, pizza, puré, bocadillo, único, mezclada…), porción por persona
  (g), ingredientes con clase de visibilidad, métodos de cocción (leídos de los pasos), vajilla, cámara, fondo, prohibidos,
  prompt positivo (inglés), prompt negativo, confianza e incertidumbres.
- Visibilidad: visible / secundario / mezclado / triturado / interno (dentro de la masa: pan, huevo, avena en albóndigas
  o hamburguesas) / absorbido / base líquida / solo brillo (aceite) / solo color / no visible (sal, especias).
- Propiedades físicas: solo cualitativas y rangos ESTIMADOS (p. ej. arroz seco rinde 2,3–3,0 veces), marcadas como estimadas;
  no se inventan valores exactos. Falta una base numérica con fuentes (etapa posterior).
- Identidad fotográfica fija: editorial, luz natural lateral, 5:4 (1024×816), 45–65°, 50–85 mm, fondo piedra oscura /
  madera / neutro, cerámica mate, sin texto, sin manos, sin adornos que no estén en la receta (perejil, limón, etc.).
  Cocina tradicional chilena → greda. Fondo y color de plato por receta (fijos, no al azar en cada intento).
- Estilo ajustado a las 7 referencias del propietario (`docs/referencias_fotos/`, hechas por él con ChatGPT): fondos
  oscuros (pizarra, concreto gris, verde profundo, nogal), luz lateral de ventana con sombras suaves ("moody"), poca
  profundidad de campo, encuadre cercano (el plato ocupa ~2/3), cerámica artesanal mate (negra, crema moteada con borde
  café, verde oscura, café rústica), vaso de vidrio para batidos, vapor suave en sopas/guisos. Accesorios desenfocados:
  servilleta de lino y cubierto; en batidos, postres y desayunos, hasta 2 frutas crudas QUE ESTÁN en la receta. Las
  referencias traen adornos (perejil, menta) que no siempre están en la receta: se mantiene la regla de no agregarlos.

### 53.3 Generación y control de calidad
- Modelo: FLUX.2 klein 4B en Workers AI (≈105 neuronas por imagen, dentro del tramo gratis).
- Revisor: Llama 3.2 11B Vision, 100 puntos: ingredientes 25 · proporciones 20 · realismo 15 · cocción 10 · texturas y
  colores 10 · composición 10 · estilo 5 · calidad técnica 5. Umbral 90 (ajustable 50–100 en la página).
- Errores críticos (rechazo aunque el puntaje alcance): ingrediente principal equivocado, componente del nombre ausente,
  alimentos agregados que no están en la receta.
- Si no pasa: se genera de nuevo con correcciones ("Make clearly visible: …", "Remove: …"); máximo 3 intentos, luego
  revisión manual. NADA se aprueba solo: el propietario elige en /fotos-revisar.html.
- Estados (foto_trabajo.etapa): analizando → generando → evaluando → requiere_correccion → revision_manual → aprobada /
  rechazada. Cada intento queda en foto_intento (prompt, puntaje, detalle, neuronas).
- Panel: modos 🧪 Piloto (20 recetas, `app/datos/fotos_piloto.json`) / 🤖 IA en todas / 📷 Fotos reales; umbral; ficha
  visual y prompt por receta; puntajes por intento; nota del propietario + "↻ Regenerar (hasta 3 intentos)".

### 53.4 Costos y etapas
- Piloto 20 recetas: $0 (tramo gratis, tope propio 8.000 neuronas/día). Ver COSTS.md.
- Las 1.556 recetas: gratis a ~30 recetas por día (~2 meses), o pagado más rápido SOLO con autorización del propietario.
- Pendiente (no implementado, con motivo): variantes WebP en varios tamaños (no hay procesamiento de imágenes gratis
  en el Worker; se guarda la imagen en D1); módulo de investigación de recetas complejas; base numérica de propiedades
  con fuentes; imágenes de referencia de estilo (los enlaces de ChatGPT no se pueden abrir desde la sesión); proveedor
  pagado (OpenAI) que requiere presupuesto autorizado.

### 53.5 Prompts y fotos del propietario (2026-12-10)
- El propietario entregó `data/fotos/recetas_prompts.csv`: un prompt en español por receta (1.560), hecho con ChatGPT a
  partir del recetario, y 10 imágenes generadas con esos prompts. Es el formato EXACTO que quiere para las fotos.
- El exportador copia cada prompt a `app/datos/recetas_detalle/` (por nombre de receta: 1.556 de 1.556 en la lista).
  La IA del Worker usa ese prompt tal cual; solo le suma al final las correcciones del revisor y la nota del propietario.
  Si una receta no tiene prompt, se usa el automático (§53.2).
- Camino recomendado y gratis para la calidad de los ejemplos: el propietario genera en ChatGPT y sube la imagen en
  /fotos-revisar.html ("📤 Fotos hechas por ti": buscar receta o "Siguiente sin foto" → "Copiar prompt" → "Subir foto").
  Queda aprobada en D1 (foto_ok) con el crédito "Imagen generada con IA (ChatGPT) por el propietario"; se achica a 1.250 px.
- Las 10 imágenes de ejemplo quedaron como fotos fijas de sus recetas (`app/datos/fotos_propias/`). Las recetas copiadas
  a "mis recetas" ahora usan la foto aprobada o la del recetario original (srcFoto busca también por `ref`).

### 53.6 Solo las fotos del propietario (2026-12-10)
- Pedido: "necesito las que yo subí recién, ninguna más; las demás elimina sus imágenes porque algunas muestran cosas
  que no son; vamos a hacerlo con el formato de ahora".
- Se quitaron del recetario las 37 fotos de Unsplash/Wikimedia Commons (incluidas las 3 que antes eran "estándar") y
  sus copias en data/images/recetas/ (quedan en el historial de git). Quedan solo las 10 del propietario.
- En el sitio (D1), una limpieza única borra las fotos aprobadas que no subió él (bancos de fotos, IA aprobada sola) y
  las opciones de fotos reales en espera; el modo "fotos reales" se retiró de la página y de la API.
- Formato oficial desde ahora: el de sus prompts (data/fotos/recetas_prompts.csv) y sus 10 fotos: vajilla mate oscura,
  fondo de piedra gris carbón, paño de lino a rayas o cuadros, luz natural lateral, encuadre cercano, 5:4, ~55°.

### 53.7 Referencia de estilo y prueba de 3 recetas (2026-12-10)
- Cada imagen de FLUX.2 klein lleva como entrada (input_image_0) una foto del propietario del mismo tipo de plato
  (app/datos/fotos_propias/ref/, 640×512): sopa → cazuela, crema → sopa de pollo, guiso/puré → charquicán,
  bowl/ensalada → quínoa con camarones, postres → leche asada, batidos → yogur, sándwich/huevo → burrito,
  desayuno → avena con cacao, el resto → salmón. Su prompt ya dice "No copiar los alimentos de la referencia".
- Prueba pedida: Cazuela de pollo, Pollo a la plancha con quinoa y brócoli, Panqueques de avena y plátano (primeras del piloto).
- Opción de calidad igual a ChatGPT: API de OpenAI (gpt-image-2) con el mismo prompt y referencia; requiere clave y
  presupuesto autorizado por el propietario (no implementado aún).


## 54. DICTADO LIBRE DE COMIDAS Y COMPRAS (2026-12-10, pedido del propietario)
54.1 Pedido: dictar de corrido lo que comió en el día (con horas, cantidades, lo que NO comió), compras con precio
y planes ("más rato deporte"); la app ordena por comida, calcula con las bases y lo que falta se va incorporando.
54.2 Flujo: Inicio → "🎤 Dictar o escribir" → dictar → "🪄 Entender lo que dicté" (POST /api/dictado/comida, Workers AI
llama-3.3-70b con esquema JSON) → líneas "Comida: alimento (X g), …" → el lector de siempre (leeComidaTexto) busca cada
alimento en el catálogo → el usuario completa gramos → Guardar en el registro.
54.3 Reglas del modelo: gramos SOLO si se dijeron (nunca inventados; sin gramos no se suma y el total queda "≥");
calorías solo si las dijo el usuario (promedio de un rango) y se guardan como "calorías estimadas por ti" con el
resto de nutrientes en "falta"; se excluye lo que dijo que no comió; comida por nombre o por hora.
54.4 Compras: precio por unidad/kg y botón "Anotar como precio pagado" (abre la boleta ya llenada).
54.5 Planes: se muestran como "Para más tarde"; si mencionan deporte, orientación general (esperar 2–3 h tras una
comida grande, 30–60 min tras algo liviano; consultar al médico ante condiciones de salud). No es consejo médico.
54.6 Límites: 30 dictados por persona al día y tope global de Workers AI 9.500 neuronas (fotos bajan a 7.500).
Pendiente: momentos sugeridos para moverse, alimentos propios desde etiqueta (p. ej. tallarines extra proteína,
chilenito), pasar compras a la despensa.


## 55. MENÚ MÁS BARATO QUE CUMPLA MIS METAS (2026-12-11, pedido del propietario)
55.1 Pedido: "¿cómo llego a ~200 g de proteína con déficit calórico con la base de datos y cuánto cuesta?", y un
botón en la app que lo calcule con los precios del sistema.
55.2 Botón "💰 Menú más barato que cumpla mis metas" en Mi semana y en Mi perfil (tarjeta de metas). Calorías y
proteína vienen de metas() y se pueden cambiar en la ventana.
55.3 Cálculo: 18 alimentos básicos (MENU_BASE: leche descremada, pechuga deshuesada, huevos, atún en agua, lentejas,
porotos y garbanzos secos, avena, arroz, fideos, marraqueta, papa, plátano, manzana, zanahoria, tomate, cebolla,
aceite) con el producto online más barato por gramo comestible (o el que elija la persona). Programa lineal (símplex)
que minimiza el costo con: calorías ±50, proteína ≥ meta, grasa 20–30 %, fibra ≥ meta, verduras ≥ 300 g, fruta ≥ 200 g,
legumbres ≤ 150 g y topes por alimento (leche 1 L, pollo 400 g, 4 huevos, atún 50 g ≈ 3 latas a la semana…).
Respeta alergias, estilo y lo que no le gusta; avisa si supera el presupuesto semanal.
55.4 Precios: el precio que paga cualquiera (no el de tarjeta). Corrección general: Jumbo informa el precio por kilo
con su tarjeta (leche $1.000 → "$750 el litro"); porMedida() ahora lo pasa al precio normal.
55.5 Muestra: costo al día, semana (×7), mes (×30) y primera compra con envases enteros; reparto por comida;
cambiar marca por alimento (S.prefs.menuProd). No es una indicación médica.

## 56. FOTOS AUTOMÁTICAS CON OPENAI (DE PAGO, APAGADO POR DEFECTO) (2026-12-11, pedido del propietario)
Pedido: "cómo puedo automatizarlo … y puedas ayudarme a generar imágenes exactamente como el prompt".
- Modo "openai" del piloto de fotos (worker/fotos_reales.js). Solo funciona con las tres llaves puestas:
  1. secreto OPENAI_API_KEY en Cloudflare (nunca en el repositorio ni en el chat);
  2. el propietario elige "💳 OpenAI (de pago)" en /fotos-revisar.html (pide confirmación);
  3. tope de gasto en US$ mayor que 0 (por defecto 0: no gasta nada). También tope de imágenes por día (por defecto 20, máx. 100).
- Prompt: el del propietario tal cual (data/fotos/recetas_prompts.csv); si la receta no tiene, el automático de la ficha visual.
  Se envía con la foto de referencia de estilo (POST /v1/images/edits); sin referencia, /v1/images/generations.
  Tamaño 1536x1024, JPEG calidad 82, calidad "low" (o "medium"); "high" no se permite. Modelo editable (por defecto gpt-image-2).
- 1 intento por receta (sin bucle de correcciones). La revisión automática gratis (Workers AI) se hace solo si queda tramo del día.
  Todo queda "en revisión": nada se aprueba solo. Crédito al aprobar: "Imagen generada con IA (OpenAI · modelo)".
- Gasto: tabla D1 openai_uso (día, imágenes, US$ estimados: 0,02 baja / 0,07 media por imagen, a propósito por encima del
  precio publicado). El límite real de dinero lo pone el propietario también en su cuenta de OpenAI.
- Frenos: sin clave, tope 0, tope de US$ o de imágenes del día alcanzado, 30 recetas esperando revisión. "Regenerar" en modo
  de pago revisa los topes ANTES de borrar las imágenes que ya hay. Errores de OpenAI (clave mala, modelo inexistente) se ven
  en "⚠ Último error" y la receta vuelve a la cola.

## 57. FOTOS HECHAS EN CHATGPT PLUS POR TANDAS (2026-12-14, pedido del propietario)
Pedido: "quiero empezar a crear todas las imágenes… por tandas… ChatGPT va a ir haciendo las imágenes para incorporarlas todas en un archivo zip".
- Excel (scripts/excel_prompts_fotos.py): hojas "Cómo usar" (mensaje inicial y final para ChatGPT), "Por hacer" (recetas sin
  foto propia en tandas de 10; "Mensaje para ChatGPT" = N°, nombre de archivo `NNNN_nombre-receta.png` y el prompt del
  propietario tal cual) y "Listas". Se rehace después de cada importación.
- Importador (scripts/importa_fotos.py): lee un .zip o carpeta en memoria; reconoce cada imagen por el N° de 4 dígitos al
  inicio del nombre (= "ID PDF" del CSV de prompts) o por el nombre de la receta (exacto, o aproximado ≥ 0,85 y marcado para
  revisar); recorta al centro a 5:4 y guarda JPEG 1000×800 calidad 80 (≈ 160 KB) en app/datos/fotos_propias/<id>.jpg; la receta
  del recetario (dentro de la app) pasa a `img` + crédito "Propietario · imagen generada con IA (ChatGPT)". No reemplaza fotos
  propias que ya existen (salvo --reemplazar). Informa repetidas, sin receta y archivos que no son imagen. Hoja de contacto
  (cuadrícula con N° y nombre) para revisar la tanda. --probar no guarda nada.
- Automático sin Claude: subir el .zip en GitHub a data/fotos/entrada/ → flujo "Importar fotos de recetas"
  (.github/workflows/importa-fotos.yml) importa, deja la hoja en data/fotos/hojas/, borra lo procesado de entrada/, corre las
  pruebas y publica.
- Tamaño: 1.560 fotos × ~160 KB ≈ 250 MB en el repositorio (ver DECISIONS).

## 58. RECETAS COMO VITRINA DE FOTOS (2026-12-14, estudio A1)
- La pestaña Recetas abre con dos vistas: "🍽 Recetario (1.560)" y "⭐ Mis recetas (N)". Si aún no tienes recetas propias
  parte en el Recetario (antes partía vacía).
- Recetario: cuadrícula de fotos, buscador, chips de momento (desayuno, almuerzo, cena, colación, post-entreno,
  ensaladas, postres) y de orden (✨ Destacadas = con foto primero, 💸 Más baratas, 💪 Más proteína, ⚡ Más rápidas),
  "⏱ Hasta 20 min" y "✓ Compatibles conmigo". De a 24, con "Ver más".
- Compatibles conmigo: se enciende solo si el perfil tiene alergias, estilo o disgustos (restricción obligatoria); usa la
  misma revisión que "Mis recetas" (compatibilidad) sobre los ingredientes del catálogo, sin agregarlos.
- Cada tarjeta: minutos, proteína y kcal por porción, y $ por porción = mediana del precio online sin tarjeta por kg/l de
  los productos enlazados (o por unidad ÷ gramos de la unidad). Si falta el precio de un ingrediente que pesa (≥ 3 g, no
  sal/especias) se muestra "≥ $…" y en "Más baratas" va al final. Sin precios cargados: sin costo (NULL, nunca $0).
- Tocar una tarjeta abre la vista previa (foto, nutrición, costo, ingredientes, preparación, crédito) con
  "+ Agregar a mis recetas" (la copia y la abre) o "Abrir en mis recetas" si ya está.
- "Mis recetas" ordena por ✨ Destacadas (con foto primero) por defecto.

## 59. BIENVENIDA CORTA (2026-12-14, estudio A2)
- Primera vez: 4 preguntas + resumen — dónde compras, para cuántos cocinas, alergias (restricción obligatoria) y
  presupuesto — y "✨ Listo, armar mi semana" abre el planificador. Lo demás queda con los valores comunes de siempre.
- Inicio muestra "Afina tu plan (opcional)": las otras 11 preguntas (comidas, período, días de cocina, equipamiento,
  estilo, tiempo, tipo de comida, objetivo y datos, no me gusta, qué tengo en casa, organización) + resumen; al terminar
  "rearmar mi semana". La tarjeta desaparece al afinar.
- Mi perfil → Mis preferencias abre las 16 preguntas. Quien había dejado la bienvenida larga a medio camino sigue en ella.
- Se guarda en prefs.bienvenida: {hecho, paso, modo, corta, afinado, fecha}.

## 60. TONO SIN CULPA, SIN SELLO EN LOS TÍTULOS Y BOTONES DE 44 PX (2026-12-14, estudio A3–A5)
- Lo que se come nunca va en rojo: barras de calorías, nutrientes y sodio pasan a ámbar al acercarse o pasar la meta;
  el anillo dice "200 kcal sobre la meta" (antes "te pasaste"). El presupuesto, que es restricción obligatoria, sigue
  marcándose en rojo, con palabras neutras: "Supera tu máximo por $…", "Llevas $… sobre el máximo", "$… sobre el tope".
- "Solo en este equipo" ya no aparece en el título de cada pantalla; Mi perfil → Sincronizar dice "🔒 Tus datos están
  solo en este teléfono" o "☁️ Conectado".
- Zonas táctiles ≥ 44 × 44 px (Apple): botones chicos, chips, campos y listas; los días del calendario más juntos.
  Auditoría: 0 botones bajo 44 px (antes 134).

## 61. ESCALA DE LETRA Y NÚMEROS TABULARES (2026-12-14, estudio visual T1–T2)
- 8 tamaños como variables en :root: --t1 11 px (mínimo) · --t2 13 (secundario) · --t3 15 · --t4 16 (cuerpo) · --t5 18 ·
  --t6 22 (títulos de sección) · --t7 26 (título de pantalla) · --t8 40 (íconos grandes y cifras). Ningún font-size
  escrito a mano (salvo los puntos del calendario). En pantalla quedan 7 tamaños (antes 13; en el CSS 29 → 9).
- Números tabulares en toda la app (precios, gramos y kcal alineados).
- Corazón de favoritos en las tarjetas: 44 px.

## 62. FICHA DE RECETA CON FOTO GRANDE (2026-12-14, pedido del propietario: "como en NeatEat")
- Al tocar una receta (recetario, mis recetas, Mi semana, Inicio) se abre una ficha a pantalla completa, sin el
  encabezado: foto a todo lo ancho arriba con botones encima (‹ volver; en mis recetas también 📚 libro y ✏️ editar).
  Tocar la foto ("⤢ Ver en grande") la abre sobre fondo negro, con zoom de dedos; ✕ o tocar cierra.
- Debajo, en este orden: nombre; chips de minutos, porciones y momento; "Por porción" en 4 casillas (calorías,
  proteína, hidratos, grasas, cada una con barra y % de tu meta del día; "≥" si falta un dato); costo por porción;
  ingredientes con − / + de porciones; preparación con pasos numerados y botones (paso a paso, cocinada, compartir,
  descontar de despensa); "Más información" (dificultad, equipamiento, alérgenos, sobras, lo bueno, valoración, costo
  de gas/luz y agua, % de calorías). No se quitó nada de la ficha anterior.
- Recetario: la vista previa pasa a ser esta ficha; "＋ Agregar a mis recetas" bajo el costo; volver deja la cuadrícula
  donde estaba.

## 63. PRECIOS LIVIANOS PARA LA VITRINA DE RECETAS (2026-12-14, estudio visual E2)
- La vitrina de Recetas y la ficha ya no bajan supermercados.json (8,6 MB; 1,7 MB comprimido). Usan
  app/datos/precios_alimento.json (80 KB; 19 KB comprimido): por alimento del catálogo, [precio por gramo = mediana de
  kilo/litro sin tarjeta, precio por unidad = mediana, n.º de productos]. Dato desconocido = null.
- Lo genera scripts/precios_alimento.mjs con las MISMAS funciones de la app (porMedida, preciosPorAlimento, sacadas del
  HTML), así no hay dos cálculos distintos. Lo corren los flujos precios-supermercados y precios-smu después de
  actualizar supermercados.json.
- Si la lista completa ya está cargada (Compras, Despensa), la vitrina la usa directamente.
- Pruebas: test_precios_alimento_al_dia (archivo igual al regenerado; nunca 0) y test_app_recetario_vitrina (mismos
  costos con el archivo liviano que con la lista completa). Verificado en navegador: 1.560 recetas, 0 diferencias.

## 64. MINIATURAS DE LAS FOTOS PROPIAS (2026-12-14, estudio visual E3)
- scripts/importa_fotos.py guarda cada foto dos veces: grande 1000×800 (ficha de receta) y miniatura 480×384, JPEG
  calidad 72 (≈ 35 KB), en app/datos/fotos_propias/min/ con el mismo nombre. Al final de cada importación crea las
  miniaturas que falten; sin argumentos (`python3 scripts/importa_fotos.py`) solo hace eso.
- App: cuadrículas y listas (tarjetaReceta, fotoReceta) usan la miniatura; la ficha usa la grande. Si una miniatura no
  existe, la imagen vuelve sola a la grande (atributo data-grande y un escucha de errores de imagen).
- Con las 10 fotos actuales: 352 KB de miniaturas contra 2,5 MB de fotos grandes. Para la tanda de ~1.500 fotos del
  propietario la cuadrícula bajará ~7 veces menos datos.
- Pruebas: test_importa_fotos_del_propietario (miniatura y relleno) y test_miniaturas_fotos_propias.

## 65. 186 FOTOS DEL PROPIETARIO INCORPORADAS (2026-12-14)
- 2 zips con índice CSV/JSON (N°, receta, id_app, archivo, sha256). Importados con `scripts/importa_fotos.py <zip>
  --indice <csv>`: asociación por id_app exacto, hash revisado, nunca se pisa un archivo existente; solo cambian `img` y
  `credito` de esas recetas. Las 10 fotos originales quedaron igual. Índices guardados en data/fotos/indices/.
- Las fotos llegaron de varios tamaños (550×440 a 1400×1120; 5 apaisadas de 697×370): se recortan a 5:4 y se
  achican a lo más a 1000×800, sin agrandar las chicas. Miniaturas 480×384 (o del ancho de la foto si es menor).
- Hojas de contacto para revisar: data/fotos/hojas/2026-12-14_parte_1.jpg y _parte_2.jpg.
- Verificado en iPhone simulado: 196 fotos visibles en la cuadrícula (miniatura) y en la ficha (grande), 0 faltantes.

## 66. CATÁLOGO FUERA DEL HTML Y APP INSTALABLE SIN INTERNET (2026-12-14, estudio visual E1 + PLAN_AUTONOMO n.º 7)
- El HTML ya no trae el catálogo de alimentos (copia vieja de 12.039 alimentos): pasa de 5,3 MB a 1,6 MB. La app
  usa solo app/datos/catalogo.json (13.097 alimentos, mismos IDs y más datos: omega 3/6, nombres originales).
  La copia vieja sigue en el historial de git y en backups/.
- scripts/extract_html_data.py toma app/datos/catalogo.json si el HTML no trae catálogo (build_db y pruebas igual);
  agrega_recetas_propias.py y tabla_nutricional_recetas.py leen el mismo archivo.
- Instalable: app/manifest.webmanifest (standalone, es-CL), íconos en app/iconos/ (scripts/iconos_app.py: plato
  con hoja), apple-touch-icon y theme-color claro/oscuro. El manifest se pide con cookie (el sitio pide sesión).
- Sin internet: app/sw.js. Pide primero a internet y guarda lo que llega bien (app, catálogo, precios, recetas);
  fotos desde lo guardado y se actualizan por detrás. Nunca guarda /api/*, /ingresar, redirecciones, errores ni lo
  que no es GET. Al cambiar VERSION se borran las copias viejas. Solo se registra en https o localhost.
- iPhone: la app agregada al inicio guarda sus datos aparte de Safari (regla de Apple): al abrirla por primera vez hay
  que ingresar y, para traer el plan, usar Mi perfil → Sincronizar con el mismo código.
- Verificado en iPhone simulado: sin internet abre, carga 13.097 alimentos, precios, recetas y fotos ya vistas.
  Auditoría: página 1,5 MB, LCP 0,96 s (antes 1,7 s).

## 67. DICTAR LA DESPENSA, COLACIÓN DE PROTEÍNA, VISTA DIARIO/SEMANAL Y COSTO EN CAJA (2026-12-21, pedido del propietario)
- Despensa → "🎤 Dictar o escribir lo que tengo": "tengo 160 huevos, 2 kilos de lentejas, medio kilo de arroz, comino,
  canela y sal". Lector local (sin internet ni IA, `leeDespensaTexto`): separa por comas, "y", puntos y líneas;
  cantidad en número (coma decimal), palabra, docena o "medio kilo"; unidades kg/g/l/ml/unidades/paquetes. Sin cantidad
  queda "cantidad sin anotar" (null, nunca 0). Busca el alimento que más usan las recetas (así se descuenta de la
  lista): "porotos" no son porotos verdes ni granados si no se dice; "pimienta" no es "pimientos". Se revisa antes de
  guardar; lo que ya estaba se suma.
- Lista de compras: lo anotado en la despensa sin cantidad se da por tenido ("revisa que alcance") y no se pide.
- Costo en caja (`cajaPorcion`): lo que ya tienes en la despensa no se vuelve a pagar. El planificador compara el
  presupuesto con lo que pagas en caja; así, con un tope de plata, aprovecha lo que hay en casa (huevos, legumbres…).
  Mi semana e Inicio muestran lo que pagas en caja y, aparte, el valor total de la comida.
- Colación de proteína: al armar la semana, si un día queda bajo 97 % de la meta de proteína, la colación se elige y se
  agranda (hasta 2 porciones) con la proteína más barata en caja, sin pasar las calorías del día en más de 5 %. Si no
  había "Colación" y faltaba proteína, se agrega a las comidas una vez (se avisa; se quita en Mi perfil → Comidas).
- Mi semana → "📋 Diario y semanal": por comida el plato, sus ingredientes principales con gramos, proteína, kcal y
  costo en caja; total del día frente a las metas; la semana día por día; semana, día y mes (4,3 semanas); lo que se
  paga en el super con envases completos. Botón para copiar o compartir el texto en ese mismo formato.
- Simulación con un perfil de prueba de meta alta (180 g de proteína, 2.457 kcal, déficit), 4 comidas, despensa dictada
  con 160 huevos, avena, leche y condimentos, modo Económico: tope $52.500 → 182 g de proteína al día, $51.111 en caja
  (≈ $7.302 al día), Colación agregada; tope $35.000 → 174 g, $37.816 (≈ $5.402 al día; 2 días bajo la meta).
- Pendiente: las claras de las recetas son otro alimento ("Huevos, clara") y no se descuentan de los huevos enteros.
- Pruebas: test_dictar_despensa, test_colacion_de_proteina_y_costo_en_caja, test_despensa_sin_cantidad_no_se_compra.

## 68. 786 FOTOS MÁS DEL PROPIETARIO (2026-12-21)
- 6 zips (40 lotes, N° 189 a 1019) con inventario_maestro.csv (lote, archivo, sha256), sin columna id_app. El ID se
  tomó del nombre del archivo: casa:<nombre>, o fit:/rec:<nombre> en 28 casos; siempre un solo ID posible. Control
  cruzado: el N° de cada receta (CSV de prompts) cae dentro del rango de su lote en las 786. Índice guardado en
  data/fotos/indices/indice_2026-12-21.csv; hojas de contacto data/fotos/hojas/2026-12-21_parte_1..6.jpg.
- Resultado: 982 de 1.560 recetas con foto propia. Faltan 578: el lote N° 820–859 (40) y N° 1020–1549 y 1552–1559 (538).
- Arreglo: scripts/exporta_recetas_fotos.py leía los nombres de ingredientes del catálogo dentro del HTML, que ya no
  está ahí (§66); al rehacer recetas_detalle quedaban como "?". Ahora lee app/datos/catalogo.json. Prueba:
  test_detalle_recetas_con_nombres_de_ingredientes.

## 69. LISTA EXACTA DE FOTOS QUE FALTAN (2026-12-21, pedido del propietario)
- scripts/fotos_faltantes.py escribe data/fotos/faltantes.csv (N°, id_app, nombre original del CSV de prompts,
  categoría, estado, archivo_jpg), data/fotos/faltantes_prompts.csv (lo mismo + prompt) y data/fotos/FALTANTES.md.
  Lo corre importa_fotos.py después de cada importación, así la lista queda siempre al día.
- estado: "recuperar" = N° antes del último entregado (1019): ya se generó y no llegó; "generar" = después.
  Hoy: 578 faltan = 40 por recuperar (N° 820–859) + 538 por generar (N° 1020–1549, 1552–1559).
  Cuadra con ChatGPT: 1.022 generadas − 982 en la app = 40 (el lote 820–859).
- archivo_jpg = ID sin prefijo: con ese nombre la foto se asocia sola; ninguno pisa una foto existente.
- Calidad (medida): 982 fotos 5:4 en JPEG calidad 80, a lo más 1000×800 (no se agrandan). 805 llegaron de 550–699 px
  de ancho, 55 de 700–999, 107 de ≥ 1000 y 15 de menos de 550. Promedio 66 KB; miniaturas 480×384, 31 KB.
  En iPhone (3 px por punto) la cuadrícula usa 171 puntos = 513 px: la miniatura de 480 px se ve nítida. La ficha usa
  390 puntos = 1.170 px: una foto de 570 px se agranda ≈ 2 veces y se ve algo suave. Para las que faltan conviene
  entregarlas de 1250×1000 (mínimo 1000×800); las de 565 px se pueden cambiar después con --reemplazar.
- Prueba: test_lista_de_fotos_faltantes_al_dia.
- Actualización 2026-12-21: llegó el lote recuperado N° 820–859 (40 fotos de 1250×1000, inventario con id_app y
  sha256; 0 errores). 1.022 de 1.560 con foto; faltan 538, todas por generar (N° 1020–1549, 1552–1559).

## 70. CLARAS Y YEMAS DESDE LOS HUEVOS DE LA DESPENSA (2026-12-21, TASKS 4.71)
- Las recetas usan "Huevos, grado A, grande, clara" (otro alimento). Si en la despensa hay huevos enteros, la lista de
  compras (y el resumen de la compra) pasa las claras y yemas a gramos de huevo entero y no las pide, siempre que los
  huevos alcancen; si no alcanzan, se compran como antes. "Ya lo tienes en casa" dice cuántos huevos se usan.
- Proporción del catálogo (USDA FoodData Central): huevo grande 50,3 g (fdc:748967), yema 17 g (fdc:172184) →
  clara 66 %, yema 34 %. No se usan huevos deshidratados, congelados, cocidos ni de otras aves.
- Costo en caja: esas claras cuentan $0 si tienes huevos. Simulación (perfil de prueba, 160 huevos, tope $52.500):
  182 g de proteína al día, $38.986 en caja (≈ $5.569 al día; antes $51.111), primera compra $64.117 (antes $81.223).
  La semana usa ≈ 2,2 kg de huevo entero y ≈ 2,8 kg de claras (≈ 133 huevos de 160): las yemas sobrantes quedan.
- Límite: el costo en caja revisa que alcance para cada porción, no el total de la semana; la lista de compras sí
  descuenta el total (compra lo que falte).
- Prueba: test_claras_desde_huevos_de_la_despensa.

## 71. SELLOS «ALTO EN» Y NOTA SIMPLE (2026-12-21, TASKS 4.65, PLAN_AUTONOMO n.º 8)
- Límites (Ley 20.606; DS 13/2015 que agrega el art. 120 bis al DS 977, Tabla N°1, etapa final vigente desde
  junio de 2019): sólidos por 100 g → 275 kcal, 400 mg sodio, 10 g azúcares, 4 g grasas saturadas; líquidos por
  100 ml → 70 kcal, 100 mg, 5 g, 3 g. Ver SOURCES (fuentes revisadas y lo que no se pudo abrir desde esta sesión).
- Productos del supermercado: solo con su propia tabla (ficha del sitio o etiqueta Open Food Facts), nunca con un
  genérico aproximado. Se muestran como etiquetas negras «ALTO EN …» (no imitan el octógono oficial) con la nota
  «según su tabla · manda el envase», o «✓ Sin sellos según su tabla». Líquido = unidad ml o «1,5 L / 500 cc» en el
  nombre, o leche, bebida, jugo, néctar, agua, kéfir. Sin sellos: alcohol (norma propia), fórmulas infantiles
  (exentas) y lo que no es alimento.
- Recetas (recetario y mis recetas): referencia por 100 g del plato, con nota simple 🟢 sin sellos / 🟡 1 / 🔴 2 o más,
  ⚪ si falta un dato. Se avisa que la ley no se aplica a lo casero y que el azúcar incluye el natural.
- Dato que falta no se inventa: si lo ya sumado supera el límite, es «alto»; si no, se usa el tope seguro
  (azúcares ≤ hidratos, saturadas ≤ grasas); si el tope tampoco lo descarta, queda «sin dato» y se nombra el
  ingrediente (p. ej. Avena, Arroz crudo: sin dato de azúcares en USDA).
- Peso del plato: mis recetas usan el peso pesado o crudo × rendimiento; el recetario, el crudo. Si un 10 % o más
  del peso es arroz, fideos, legumbres, mote, etc. crudos y los pasos lo cuecen en agua, un «alto» pasa a «quizás»
  (etiqueta punteada): con el agua la cifra baja.
- Recuento (scripts en el momento del cambio): recetario 1.560 → 1.042 🟢 sin sellos, 96 con 1, 32 con 2, 1 con 3,
  6 solo «quizás», 383 ⚪ sin sellos en lo revisado pero con un dato faltante (casi siempre azúcares de avena o arroz).
  Supermercado: 18.994 productos con tabla propia evaluados → 12.872 con algún sello, 5.510 sin sellos, 612 sin dato;
  los otros 22.536 no tienen tabla propia, solo un genérico, o están excluidos.
- Prueba: test_sellos_alto_en.

## 72. MENÚ BARATO → MI SEMANA Y LISTA DE COMPRAS; MÍNIMOS POR ALIMENTO (2026-12-21, TASKS 4.57, PLAN_AUTONOMO n.º 10)
- En «💰 Menú más barato que cumpla mis metas», cada alimento tiene «Mínimo al día» (g, ml o huevos). El programa
  lineal agrega gramos ≥ mínimo (nunca más que el tope del alimento). Se guarda en S.prefs.menuMin. El mínimo se
  aplica al tocar «Calcular» (o al tocar «Pasar…», que primero recalcula y pide revisar).
- Botón «📅 Pasar este menú a mi semana»: crea o actualiza 4 recetas «Menú barato · Desayuno / Almuerzo / Once / Cena»
  (origen "menu-barato", 1 porción = 1 persona, gramos en crudo), las pone los 7 días con porciones = personas, y la
  lista de compras sale de la semana como siempre. Comidas que la persona no usa (p. ej. sin «Once») van a la más
  cercana; el aceite se reparte entre almuerzo y cena. Si la semana ya tenía comidas, pide confirmar; no borra recetas
  ni toca otras comidas (p. ej. Ensalada), y lo avisa.
- Cada producto elegido pasa a «mis alimentos» con su etiqueta (o el alimento enlazado) y su precio de referencia
  (origen "menu-barato"), para que el costo de la semana use el mismo precio que el menú.
- Simulación en iPhone (perfil de prueba, mínimo 4 huevos): menú $2.755 al día (sin mínimo $2.606); en la semana
  queda en caja $19.005 (≈ 7 × $2.715), primera compra $26.007 con envases completos. Sin errores.
- Prueba: test_menu_barato_minimos_y_reparto_en_la_semana.

## 74. 440 FOTOS MÁS: N° 1020–1459 (2026-12-21, pedido del propietario)
- Origen: 3 zips de ChatGPT (recetas_nuevas_1020_a_1179, 1180_a_1339, 1340_a_1459), cada uno con inventario_archivos.csv
  (lote, archivo_jpg, sha256). El índice para importar se arma uniendo archivo_jpg con data/fotos/faltantes.csv (id_app).
- Controles: 440 de 440 con sha256 igual al inventario, 0 repetidos, 0 fuera de la lista, 0 imágenes en blanco o negras.
- Tamaño de llegada: 192 de 560×448, 172 de 690×552, 72 de 550×440 y 4 de 1390×1112; no se agrandan (quedan así).
- Resultado: 1.462 de 1.560 recetas con foto propia; faltan 98 (N° 1460–1549, 1552–1559).
(§73 es la auditoría QA fase 2, en la rama qa/auditoria-consumidor-fase-2.)

## 75. ÚLTIMAS 98 FOTOS: N° 1460–1549 y 1552–1559 (2026-12-22, pedido del propietario)
- Origen: 2 zips de ChatGPT (Mi_alimentacion_fotos_1460_a_1509: 50 JPG; Mi_alimentacion_fotos_1510_a_1559: 48 JPG),
  cada uno con su inventario_maestro.csv (lote, archivo_jpg, sha256), verificado por separado.
- Controles: 98 de 98 con sha256 igual a su inventario, 0 archivos fuera del inventario ni del inventario sin archivo,
  0 repetidos, 0 fuera de data/fotos/faltantes.csv, 0 que ya tuvieran foto (no se sobrescribe nada), 0 en blanco o negras.
- Tamaño: las 98 llegaron de 1250×1000; la app las guarda a 1000×800 (miniatura 480×384), como las demás.
- Índice (archivo_jpg, id_app, sha256, numero): data/fotos/indices/indice_2026-12-22_1460_a_1559.csv (también se guardó
  el del §74: indice_2026-12-21_1020_a_1459.csv).
- Resultado: 1.560 de 1.560 recetas con foto propia, 0 rutas rotas, 1.560 archivos distintos. Solo cambiaron img y
  credito de esas 98 recetas; los bloques de app/datos/recetas_detalle se reordenan (mismo contenido).
## 73. QA FASE 2: AUDITORÍA DEL CONSUMIDOR (2026-12-21, rama qa/auditoria-consumidor-fase-2)
- Hallazgos, perfiles, pruebas y puntaje: docs/QA_FASE_2.md, QA_HALLAZGOS.md, QA_PERFILES.md, QA_REGRESION.md.
- Reglas nuevas (obligatorias):
  1. Una alergia manda sobre una comida fijada (📌) o una sobra: si choca, sale del plan y el resumen avisa.
  2. Lo vencido se muestra («N vencidos») pero no cuenta como disponible: ni lista, ni costo en caja, ni cocina.
  3. Un costo con un precio faltante se muestra «≥ $X» o «sin precio», nunca como exacto ni $0.
  4. Montos en pesos «40.000» = cuarenta mil. Negativo o 0 personas no se guardan; presupuesto 0 = «sin presupuesto».
  5. Producto envasado (supermercado/OFF) con alergias: no es seguro hasta que la persona revise el envase y lo marque.
  6. Modo seguro (menores): sin metas personales; si el día queda bajo la referencia general de 2.000 kcal de las
     etiquetas, las porciones se agrandan (hasta 1,5), nunca se achican. (Pendiente de confirmación del propietario.)
     → REEMPLAZADO en §76 (QA fase 3): sin piso universal; porciones generales de cada receta.
  7. Al re-armar después de marcar compras, «Te falta comprar» cuenta lo marcado como ya en la despensa.

## 76. QA FASE 3 · P0 (2026-12-22, rama qa/fase-3-p0, PR borrador)
Detalle, evidencia y resultados: docs/QA_FASE_3.md. Reglas nuevas:
  1. Pesos chilenos = enteros, un solo validador (F3.leeCLP): «40.000», «$ 40.000», «40000» y «0» válidos; negativo,
     NaN, Infinity, decimales y texto inválidos (no se guardan, se avisa). «Sin límite» = casilla explícita (null).
     0 = sin dinero nuevo: nunca ilimitado; con $0 el plan no se abarata hasta quedar insuficiente y se avisa que no
     se puede confirmar un plan adecuado.
  2. Compra (desembolso, envases enteros, sin lo de la despensa verificada y vigente) ≠ costo consumido. El estado
     frente al máximo sale del desembolso, nunca se topa con el máximo, y con precios faltantes es «≥» / «estimación
     incompleta» (jamás «dentro»).
  3. Presupuesto del mes = mes civil; reserva % aparte; reparto diario en enteros que suman exacto; las semanas que
     cruzan de mes suman solo sus días.
  4. Gastos con referencia (boletas) son idempotentes. Un lote con verificado:false no cuenta como disponible.
  5. Modo seguro (sin metas, sin déficit, porciones generales, orientación profesional): menor de 18, sin edad válida,
     embarazo, lactancia, condición de salud con control o antecedente de TCA (campo opcional «Situación de salud»).
  6. Sin protocolo nutricional validado el plan nunca se declara suficiente (texto NO_CONFIRMA). «No encontrado» no
     es «no existe».
  7. «Tiempo estricto» = límite de minutos duro. «Evitar si se puede» = preferencia flexible (no es alergia).

### §76 addendum — 2.ª ronda (2026-12-22)
- Decisión del propietario: suficiencia y seguridad obligatorias; presupuesto obligatorio para lo que se declare
  factible; si no hay plan que cumpla ambos, «no encontré un plan adecuado». Detalle en docs/QA_FASE_3.md §8.
- Estado efectivo único (`estadoPlanActual`) en todas las pantallas; huella del perfil protegido invalida el plan.
- Dinero: `saneaDinero`, `F3.refBoleta`, `pagosConfirmados`, `F3.saldoPeriodo`, `S.prefs.presMeses`, `reservaSemanal`.
- Stock: `F3.asignaLotes` por fecha de consumo; sin cantidad = se compra (reemplaza §67).
## 77. ETAPA 1: CALENDARIO CIVIL Y PANEL DEL DÍA (2026-12-22, rama fase-4-calendario-panel, PR borrador)
Detalle, caso práctico y resultados: docs/ETAPA_1_CALENDARIO.md. Reglas nuevas:
  1. El plan se guarda por fecha civil (prefs.planFechas, «AAAA-MM-DD|Franja»). S.plan es la semana que se ve
     (prefs.planLunes); fuera de «Mi semana» siempre es la semana actual. Un mes no son cuatro semanas fijas.
  2. La migración del plan semanal nunca inventa fechas pasadas, guarda respaldo, es idempotente y reversible.
  3. Tres costos distintos, nunca sumados entre sí: estimado (solo precios de referencia), proporcional con tus
     precios (lo que se usa) y desembolso efectivo (compras anotadas ese día). Un costo proporcional nunca se muestra
     como dinero pagado. Precio faltante = «faltan precios», nunca $0.
  4. Planificado y consumido son datos separados: «Lo comí» anota una vez (referencia fecha|comida) y se puede deshacer.
  5. Torta de macros = % de energía con 4/4/9 kcal por gramo; sin datos no se dibuja.

