# Estudio de diseño y marketing para "Mi alimentación" (2026-12-14)

Pedido del propietario: "estudiar las formas de que la aplicación sea más dinámica y más visual, más marketing,
con un formato más accesible y más fácil de llevar, sobre todo para aplicaciones de alimentación… que no sean solo
mis instrucciones; dame recomendaciones o aspectos visuales".

Método: búsqueda en la web (fuentes al final) + revisión de la app actual en un iPhone simulado (390×844).
**Cuidado con la evidencia:** la mayoría de las cifras de apps vienen de las mismas empresas que las venden
(blogs de marketing). Se marcan así: **[fuerte]** estudio publicado o norma oficial; **[débil]** dato de empresa o
de prensa, sirve como orientación, no como prueba.

---

## 1. Lo que dicen las fuentes (resumen en simple)

| # | Hallazgo | Evidencia |
|---|---|---|
| 1 | La gente deja de anotar lo que come **por el esfuerzo y por querer hacerlo perfecto**. Ganan las apps que permiten anotar rápido y "aproximado" primero, y corregir después. | [débil] FatSecret, Fitia, Nutrola, blogs de desarrolladores |
| 2 | **Llegar rápido al primer uso real.** Las apps más usadas piden pocos datos (cuenta, datos básicos, meta) y llevan directo a la pantalla principal. | [débil] Nutrola (tiempo hasta el primer registro) |
| 3 | Quienes ponen **una meta medible** al empezar siguen usando la app más que quienes eligen "salud en general" (23,4 % vs 14,1 % al día 30, dato de una empresa). | [débil] Nutrola |
| 4 | En apps de salud/ejercicio, al día 30 suele quedar **~8–12 %** de los usuarios. Las **rachas** ayudan un poco, pero solas no retienen y pueden cansar; un "comodín" para no perder la racha es común. | [débil] Sahha, Martechvibe; estudio exploratorio en arXiv |
| 5 | Lo que más valoran en apps de **menú semanal**: lista de compras automática a partir del menú, **presupuesto semanal con "cuánto te queda"**, costo por receta con precios reales, despensa, editar la lista sin que se borre. | [débil] fichas de App Store (Mealime, MealTab, Budget Bites, Plan to Eat) y reseña de CNN |
| 6 | **Riesgo**: contar calorías puede gatillar culpa o trastornos alimentarios en personas vulnerables (mensajes y gráficos que castigan, usar el peso como única medida de salud). Recomiendan diseño sin culpa y consultar expertos. | [fuerte] JMIR mHealth 2019 (100 apps), BJPsych Open 2021, JMIR Human Factors 2026 |
| 7 | **"Sin culpa" en la práctica** (MacroFactor): no poner números en rojo cuando te pasas, no "castigar" con compensaciones, el plan se ajusta igual aunque no cumplas perfecto. | [débil] MacroFactor (descripción propia) |
| 8 | **Colores simples guían sin prohibir** (Noom: verde/amarillo/naranja según densidad calórica, "naranja no es malo"). Crítica: la gente igual termina viendo "comida mala". | [débil] Noom; reseña de Yahoo |
| 9 | **Yuka** creció a más de 55 millones de usuarios **sin pagar publicidad**: una nota simple de 0 a 100 con color al escanear, explicación detrás y una alternativa mejor. Boca a boca y un video viral en TikTok. | [débil] Yuka (datos propios), US Chamber, FoodNavigator |
| 10 | **Fotos de comida**: en Pinterest, las de mejor resultado muestran solo el plato terminado (84 %), sin personas (96 %), a unos 45° (69 %) y encuadre medio o cercano. Una foto buena puede pesar tanto como la nota de una receta al elegirla. | [débil] Pinterest (análisis propio); [fuerte, pequeño] tesis Weber State |
| 11 | **Chile**: 37 % usa apps de supermercado; menos del 10 % compra 100 % online y 2 de cada 3 prefiere combinar tienda física y online. | [débil] WOM-Cadem 2026, in-Store Media, Cadem-Falabella |
| 12 | **Sellos "ALTO EN"** (Ley 20.606): todos en Chile los conocen. Límites para sólidos por 100 g: 275 kcal, 400 mg sodio, 10 g azúcares, 4 g grasas saturadas; líquidos por 100 ml: 70 kcal, 100 mg, 5 g, 3 g. | [fuerte] Ley 20.606 y reglamento (verificar en el art. 120 bis antes de usar) |
| 13 | **Accesibilidad**: botones de al menos **44×44 px**, contraste de texto 4,5:1, más espacio entre botones para personas mayores. | [fuerte] W3C WCAG 2.2 |
| 14 | **Instalar la web como app** en iPhone: no hay aviso automático; se enseña "Safari → Compartir → Agregar a inicio", sin ventanas molestas, después de que la persona ya volvió 2–3 veces. | [fuerte] web.dev (Google) |

---

## 2. Cómo está hoy la app (revisión en iPhone, 2026-12-14)

Lo bueno: diseño limpio y ordenado, verde de marca, tarjetas claras, barra inferior con 6 pestañas, anillos de
proteína y calorías en Inicio, calendario de la semana, botones de "Armar mi semana" y "Menú más barato", dictado,
"Copiar el día anterior", "Alimentos baratos con proteína". Mucho de lo que las fuentes recomiendan **ya está**.

Lo que más frena (de mayor a menor):

1. **Bienvenida de 16 preguntas** antes de ver algo útil. Las fuentes dicen: pocas preguntas y valor inmediato.
2. **La pestaña Recetas parte vacía** ("Aún no tienes recetas") aunque hay **1.560 recetas** en el recetario.
   Es la vitrina más visual de la app y hoy está escondida detrás del botón "Recetario".
3. **Compras parte vacía** hasta armar la semana.
4. Una etiqueta **"Solo en este equipo"** en el título de cada pantalla: es un detalle técnico que distrae.
5. **Íconos con emojis mezclados** (el estilo depende del teléfono). El documento §51 ya pide íconos propios.
6. **No se puede instalar como app** (falta el archivo "manifest" e ícono para la pantalla de inicio del iPhone).
7. Mucho texto explicativo chico en tarjetas; poca foto.

---

## 3. Recomendaciones (ordenadas: primero lo que más se nota con menos trabajo)

### A. Rápidas (1–2 días cada una)
1. **Recetas como vitrina de fotos**: al abrir Recetas, mostrar el recetario en cuadrícula de fotos grandes
   (2 columnas), con filtros en "chips": Desayuno · Almuerzo · Cena · Rápidas · Baratas · Alta proteína · Con lo que
   tengo. Cada tarjeta: foto, nombre, minutos, $ por porción y proteína. Las recetas propias van en una pestaña
   "Mis recetas". *Es el mejor uso de las 1.560 fotos que estás haciendo.*
2. **Bienvenida corta (3–4 preguntas)**: objetivo (con número: "bajar 0,5 kg por semana"), presupuesto semanal,
   personas, alergias. Al terminar, **mostrar la semana ya armada con fotos y su costo**. El resto (supermercado,
   equipamiento, cena u once, gustos) se pregunta después, en el momento en que hace falta, con "Mejorar mi plan".
3. **Tono sin culpa**: nunca números en rojo por pasarse; "te pasaste" → "hoy llevas X; mañana seguimos". Celebrar
   constancia (días anotados), no solo el peso. Ya está decidido que el personaje no engorde como castigo (§51.2).
4. **Quitar "Solo en este equipo"** de los títulos; dejar un ícono discreto de nube/candado en Mi perfil.
5. **Botones de 44 px como mínimo** y contraste revisado (sobre todo textos grises chicos de las tarjetas).

### B. Medianas (3–5 días)
6. **Sellos "ALTO EN" en productos de supermercado** (calculados con la tabla nutricional que ya tenemos de
   ~22.000 productos) y una **nota simple con color** de la receta (como Yuka: fácil de entender, con la explicación
   detrás y "una alternativa más barata o más sana"). Es visual, chileno y fácil de compartir.
7. **El ahorro como cifra estrella**: en Inicio y en Compras, "Esta semana: $36.500 · ahorras $4.200 comprando en
   Unimarc en vez de Jumbo". El precio de la comida es el gancho en Chile.
8. **Modo tienda**: la lista de compras con casillas grandes, ordenada por sección del súper (frutas y verduras,
   carnicería, lácteos…), precio esperado y total que se actualiza. Sirve en la tienda física, que es donde compra
   la mayoría.
9. **Instalar como app**: ícono, nombre y pantalla de inicio; una tarjeta en Mi perfil "Ponla en tu pantalla de
   inicio" con los 3 pasos de Safari (sin ventanas que interrumpan).
10. **Compartir bonito**: botón "Compartir mi menú de la semana" que genera una imagen (fotos de los platos, total
    en $, proteína) para WhatsApp o Instagram. Es el boca a boca que hizo crecer a Yuka, sin pagar publicidad.

### C. Grandes (1–2 semanas)
11. **Registro en 1 toque**: "Mis comidas frecuentes" arriba, porción chica/mediana/grande sin pesar, y escanear el
    código de barras con la cámara (ya tenemos el código de barras de ~29.000 productos, ~22.700 con tabla nutricional; en iPhone se necesita una librería de
    lectura de códigos porque Safari no trae el lector incorporado).
12. **Estilo pixel como identidad, no en todo** (§51): la escena de Inicio, la moneda, el personaje, los logros y
    los íconos en pixel; las listas, números y formularios con letra normal y limpia para que se lean bien.
13. **Racha suave con comodín**: días seguidos anotando, con 1 comodín por semana para no perderla; logros por
    constancia ("7 días anotando", "primera semana bajo presupuesto"), nunca por bajar de peso.

### Qué NO hacer (según las fuentes)
- Ventanas emergentes para instalar o suscribirse en la primera visita.
- Rojo, alarmas o "castigos" por comer de más; usar el peso como única medida de éxito.
- Rachas que se pierden enteras por un día (cansan y hacen abandonar).
- Etiquetar alimentos como "malos" (incluso con colores): explicar "más calorías por bocado", no "prohibido".

---

## 4. Ideas de marketing (para cuando se quiera mostrar la app)

- **Una promesa en una frase**: "Come bien toda la semana con tu presupuesto, en tu supermercado".
- **Contenido que se comparte solo**: cada semana, "Menú de la semana con $30.000 para 1 persona en Temuco" con fotos,
  hecho por la misma app (imagen para redes).
- **Demostrar con números reales**: "Leche descremada: $990 en Jumbo, $1.000 en Santa Isabel" (siempre con fecha).
- **Página de presentación** con 3 capturas (semana con fotos, lista de compras con ahorro, menú barato) y el botón
  "Agregar a inicio".
- Antes de publicitar: revisar con una nutricionista los mensajes sobre déficit y proteína (lo recomienda la
  investigación sobre riesgos).

---

## 5. Propuesta de orden

1. Recetas como vitrina de fotos (A1) — se luce con las fotos que llegan esta semana.
2. Bienvenida corta + semana armada al terminar (A2).
3. Rápidas A3–A5 (tono, etiqueta, botones).
4. Ahorro como cifra estrella + modo tienda (B7–B8), junto con "comparar el carro entre supermercados".
5. Sellos y nota simple (B6), instalar como app (B9), compartir bonito (B10).
6. Grandes: registro en 1 toque, pixel por partes, racha suave.

---

## Fuentes

- Registro de comidas y abandono: [FatSecret](https://www.fatsecret.com/articles/lifestyle/make-food-logging-easier-to-stick-to),
  [Fitia 2026](https://fitia.app/learn/article/what-makes-calorie-counter-simple-easy-app-2026/),
  [Nutrola: la más fácil](https://nutrola.app/en/blog/what-is-the-easiest-calorie-tracker-to-use),
  [Nutrola: curva de abandono](https://nutrola.app/en/blog/calorie-tracking-dropout-curve-when-and-why-users-quit-data-study),
  [DEV: registrar impreciso primero](https://dev.to/johns23424234324234/the-best-food-log-lets-you-be-imprecise-first-1g21),
  [DEV: mantener el impulso](https://dev.to/johns23424234324234/food-logging-ux-should-preserve-momentum-not-demand-precision-2d0g)
- Retención y gamificación: [Sahha](https://sahha.ai/blog/gamification-behavioral-nudges-health-apps/),
  [Martechvibe](https://martechvibe.com/?p=32648), [arXiv 1708.04418](https://arxiv.org/pdf/1708.04418),
  [RevenueCat](https://www.revenuecat.com/blog/growth/gamification-in-apps-complete-guide)
- Menú semanal y presupuesto: [Mealime](https://apps.apple.com/US/app/id1079999103),
  [MealTab](https://apps.apple.com/app/id6812939131), [Budget Bites](https://apps.apple.com/app/id6758355847),
  [Plan to Eat](https://apps.apple.com/us/app/plan-to-eat/id1215348056),
  [CNN Underscored](https://amp.cnn.com/cnn/cnn-underscored/reviews/best-meal-planning-apps)
- Riesgos y diseño sin culpa: [JMIR mHealth 2019](https://mhealth.jmir.org/2019/6/e14239/),
  [PMC6604512](https://pmc.ncbi.nlm.nih.gov/articles/PMC6604512), [BJPsych Open 2021 (PMC8485346)](https://pmc.ncbi.nlm.nih.gov/articles/PMC8485346),
  [JMIR Human Factors 2026](https://humanfactors.jmir.org/2026/1/e81439/PDF),
  [KSL / Flinders University](https://www.ksl.com/article/51582307/nutrition-apps-can-help-build-healthy-habits-for-some-users-their-gaming-features-carry-risks),
  [MacroFactor](https://macrofactorapp.com/?p=4706), [MacroFactor App Store](https://apps.apple.com/app/id1553503471)
- Colores de alimentos: [Noom](https://www.noom.com/support/faqs/using-the-app/food-logging/2025/10/how-nooms-food-color-system-works/),
  [Yahoo](https://au.news.yahoo.com/full-list-foods-eat-noom-195900636.html)
- Yuka: [Presskit](https://yuka.io/wp-content/uploads/presskit/us/yuka-presskit.pdf),
  [US Chamber](https://www.uschamber.com/co/good-company/the-leap/yuka-app-organic-growth),
  [FoodNavigator 2026](https://www.foodnavigator.com/Article/2026/02/09/yuka-drives-reformulation-but-shuts-out-food-makers/)
- Fotos: [Pinterest](https://create.pinterest.com/blog/food-content-ideas-examples/),
  [Weber State](https://digital.weber.edu/details?id=168081), [UGA](https://www.fcs.uga.edu/news/story/dominating-over-junk-food-on-social-media)
- Chile: [Pauta (WOM-Cadem)](https://www.pauta.cl/tendencias/2026/08/17/en-chile-7-de-cada-10-personas-reemplazan-actividades-presenciales-por-aplicaciones-moviles.html),
  [Portal Innova (in-Store Media)](https://portalinnova.cl/observatorio-shopper-experience-estudio-revela-como-compramos-los-chilenos/),
  [DF](https://www.df.cl/tendencias/tecnologia/supermercado-online-no-despega-chilenos-todavia-prefieren-hacer-sus),
  [America Retail](https://americaretail-malls.com/paises/chile/cuatro-de-cada-diez-compras-en-el-supermercado-son-por-internet/)
- Sellos: [Ley 20.606 (BCN)](https://www.bcn.cl/leychile/navegar?idLey=20606),
  [Minsal: manual de etiquetado](https://www.minsal.cl/ley-de-alimentos-manual-de-etiquetado-nutricional/),
  [PUCP (tabla de límites)](https://revistas.pucp.edu.pe/index.php/derechoysociedad/article/download/19892/19930)
- Accesibilidad: [W3C WCAG 2.2 tamaño de objetivo](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced),
  [BrowserStack](https://www.browserstack.com/docs/app-accessibility/rule-repository/rules-list/touch-target/touch-target-size)
- Instalar como app: [web.dev: aviso de instalación](https://web.dev/learn/pwa/installation-prompt),
  [web.dev: patrones](https://web.dev/articles/promote-install)
