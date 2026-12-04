# Decisiones

| Fecha | Decisión | Motivo |
|-------|----------|--------|
| 2026-12-03 | No se evaden bloqueos ni controles de acceso de sitios (p. ej. Líder), aunque se haya pedido en el chat. | La §7 de MASTER_SPEC lo prohíbe y es la regla correcta; se usan vías permitidas. |
| 2026-12-03 | MASTER_SPEC.md transcrito desde el chat con listas compactadas. | El propietario no pudo subirlo; el original llegó cortado al final de §47. |
| 2026-12-03 | Perfil por defecto del HTML cambiado a valores neutros (30 años, 165 cm, 65 kg, objetivo mantener). | Repo público con datos corporales; §10 prohíbe déficit por defecto. Los datos guardados en el dispositivo del usuario no cambian. El historial de git aún contiene la versión anterior. |
| 2026-12-03 | Base de datos: SQLite con SQL compatible con Cloudflare D1. | Gratis, un archivo, sin servidor; migra directo a D1. |
| 2026-12-03 | La base `data/nutricion.db` no se versiona; se regenera con scripts. Las fotos sí (data/images). | Evitar binarios grandes cambiantes en git. |
| 2026-12-03 | Precios de la app desde ODEPA (CC BY), solo calidad primera, últimas 4 semanas; alimento sin datos recientes se omite. | Fuente oficial abierta y automatizable; no mostrar precios viejos como vigentes. |
| 2026-12-03 | No automatizar Líder ni Unimarc. | robots.txt de Líder prohíbe productos/categorías; Unimarc bloquea (403). §7. |
| 2026-12-03 | No automatizar Tottus. | Sus T&C (§11) reservan las compilaciones de datos y prohíben reproducir/explotar productos sin permiso escrito. |
| 2026-12-03 | Jumbo y Santa Isabel: no se construye lector automático sin autorización explícita del propietario. | robots.txt y T&C no lo prohíben, pero es una decisión con riesgo legal/comercial que corresponde al propietario. |
| 2026-12-03 | El propietario autorizó leer Jumbo y Santa Isabel y pidió el catálogo completo. Se leen páginas de categoría (40 productos por visita, datos schema.org) en vez de cada ficha. | Cubre todo el catálogo con ~25 veces menos visitas; respeta robots.txt (sin búsqueda, filtros ni /api/). |
| 2026-12-03 | Precio por kilo/litro: se usa el que muestra la tienda ("$2.050 x kg"); si no hay, se calcula del tamaño del nombre. | En granel el precio es por porción ("x 500 g"); deducirlo del nombre daba valores erróneos. |
| 2026-12-03 | Precios por cadena vía boleta (texto pegado desde "Texto en vivo" del iPhone), sin OCR externo. | Funciona en cualquier cadena, sin servicios pagados ni datos fuera del teléfono; OCR propio queda pendiente. |
| 2026-12-03 | Enlace producto→alimento en dos pasos: primero el mismo producto en Open Food Facts (etiqueta); si no, reglas curadas solo para alimentos cuyo tipo define la nutrición, ancladas al inicio del nombre y por categoría. Lo demás queda sin enlace. | Más vale sin dato que un dato equivocado: "Galletas con leche" no es leche; los genéricos se muestran "aprox.". |
| 2026-12-03 | Si el precio por kilo del sitio y el del tamaño del nombre difieren más del doble, no se usa ninguno para ordenar. | Se vieron errores en ambos lados (packs y fichas del sitio); no se puede saber cuál es el correcto. |
| 2026-12-04 | Se leen las fichas de producto (pedido del propietario) por tandas nocturnas y se guardan en un archivo de texto en git, no solo en la base. | La base se regenera y no se versiona; así cada ficha se lee una sola vez y el proceso sigue sin Claude. |
| 2026-12-04 | En la app, la nutrición de un producto se toma primero de su propia ficha; luego de Open Food Facts (por código de barras o nombre); al final del alimento genérico "aprox.". | Del dato más exacto al más aproximado, siempre indicando el origen. |
| 2026-12-04 | Fase 3 imita la forma de presentar la información de NeatEat (una pregunta por pantalla, tarjetas grandes con icono, barra de pestañas), con diseño propio: sin su logo, nombre, colores, ilustraciones ni fotos. | El propietario pidió que se vea igual; el spec (§19) prohíbe usar material de otras apps sin autorización. |
| 2026-12-04 | Las respuestas de la bienvenida se guardan en `prefs` (superTiendas, superModo, comuna, hogar, periodo, estilo, reserva) aunque el planificador aún no las use. | Evita volver a preguntar cuando llegue el motor (4.x); la pantalla de alergias lo dice honestamente. |
| 2026-12-04 | Planificador en el navegador con búsqueda local y semilla fija (no programación lineal ni IA). | Con < 1.000 recetas tarda < 0,1 s, es reproducible y explicable; con miles se moverá al servidor (4.4). |
| 2026-12-04 | Alérgenos y equipamiento se deducen de nombres de ingredientes y pasos, descartando de más ante la duda. | Las recetas aún no los declaran; §20.11 exige no recomendar como seguro sin información. |
| 2026-12-04 | Porciones por día ajustadas en cuartos (0,75–1,5) hacia la meta de calorías. | §20.10: sin déficit por defecto; recetas fitness traen porciones chicas. |
| 2026-12-04 | Recetas nuevas escritas por el proyecto (no copiadas de sitios), sin fotos, sin nutrición a mano; ingredientes por clave → id del catálogo. Si un ingrediente no tiene precio, se cambia solo por un alimento equivalente que sí lo tenga; si no hay equivalente, queda "sin precio". | §16 y §19: originalidad y licencias; "no inventar datos". |
| 2026-12-04 | Vitaminas y minerales se comparan con los Valores Diarios de etiquetado de la FDA (2016, adultos), marcados como orientativos. | Referencia pública y fija; no son necesidades individuales (§20.10: no prescribir). |
| 2026-12-04 | "Económicas" = tercio más barato por porción entre las recetas con todos los precios, recalculado al cambiar recetas o precios. | Evita fijar un monto inventado; cambia con los precios reales. |
| 2026-12-04 | Logros y racha solo cuentan acciones reales (registro, favoritas, recetas revisadas, despensa, libros). | Sin puntos ni premios ficticios. |
| 2026-12-04 | Compartir usa el menú del teléfono; si no existe, copia al portapapeles; si tampoco, muestra el texto para copiar. | El visor de la app puede bloquear diálogos del navegador. |
| 2026-12-04 | Costo de gas/luz: solo con tarifa, precio del gas y potencias que escribe la persona; única constante 12,8 kWh/kg de gas licuado. | §30: no inventar consumos; todo editable y marcado "estimado". |

