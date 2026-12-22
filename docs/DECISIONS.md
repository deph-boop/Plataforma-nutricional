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
| 2026-12-04 | Cuentas con código de sincronización (sin correo) y datos cifrados en el navegador; Worker + D1 gratis. | Enviar correos requiere un servicio externo; el código es gratis y el servidor no puede leer datos de salud. |
| 2026-12-04 | Sincronización por sección: gana la versión más nueva; al conectar un equipo se respalda lo que tenía. | Simple y sin borrar datos; el riesgo (dos cambios a la vez en la misma sección) queda documentado. |
| 2026-12-07 | Agregar §48 (contundencia, saciedad y proteína) al prompt maestro | El propietario vio un plan de $40.000 con comidas livianas (~1.800 kcal) y hambre. Causa: el motor solo mira el total del día y agranda porciones de recetas livianas. Se define reparto por comida, ISE (estimado y documentado como tal), piso de proteína y holgura del presupuesto. Umbrales del ISE = decisión del proyecto, a calibrar con la pregunta de hambre. |
| 2026-12-07 | §49: almuerzo = plato de fondo + ensalada como regla por defecto; CBA oficial como referencia de presupuesto; no usar el Fullness Factor hasta verificar sus coeficientes | Pedido del propietario. La ensalada da volumen barato; la CBA es una referencia oficial y actualizada mensualmente; no se usan fórmulas que no se pudieron confirmar en su fuente. |
| 2026-12-07 | La ensalada del almuerzo es una comida aparte ("Ensalada") y no un cambio en la estructura de cada espacio del plan | Así funcionan sin cambios la lista de compras, el costo, la nutrición del día y el botón Cambiar; la persona puede quitarla. Si el plato de fondo ya trae ensalada, queda vacía |
| 2026-12-07 | Bebidas zero y jugos en polvo: opción de hidratación con precio, no comida ni promesa de bajar de peso; nunca para niños; el agua primero | Evidencia: equivalentes al agua en ensayos; la OMS (2023) no los recomienda para controlar peso; los líquidos sacian menos que los sólidos |
| 2026-12-07 | Para comparar otras cadenas (Líder, Unimarc, Tottus, Alvi, Acuenta…) se propone la vía SERNAC (cotizador público / Ley de Transparencia) en vez de leer sus sitios | Sus sitios lo prohíben o bloquean (§7); el SERNAC ya compara 9 cadenas por comuna |
| 2026-12-07 | Proteína: bajar + fuerza = 1,8 g/kg (extremo bajo del rango 1,8–2,2 de §49) | Con 2,0 g/kg y ~1.860 kcal el plan no alcanzaba la meta con las recetas y el presupuesto de $40.000; 1,8 está dentro de la evidencia y se puede subir a mano ("Fijar proteínas a mano") |
| 2026-12-10 | Lectura de Jumbo y Santa Isabel pasa de semanal a diaria, con historial de precios (solo cambios, un CSV por mes en data/supermercados/historial/) | El propietario pidió precios diarios y avanzar sin consultar (2026-12-09). Misma lectura ya autorizada (robots.txt, pausas ≥ 2 s), solo cambia la frecuencia; ~1 h diaria de GitHub Actions, gratis en repositorio público. Guardar solo cambios evita que el repositorio crezca ~3 MB por día |
| 2026-12-10 | Cinco vías para precios de más cadenas: (1) leer las que lo permiten, (2) pedir permiso a las bloqueadas, (3) precios que anota el usuario, (4) boletas, (5) fuentes públicas (SERNAC por Transparencia). Nunca evadir bloqueos (§7) | Plantillas de carta y solicitud en docs/plantillas/ |
| 2026-12-10 | Peso de referencia para proteína con IMC ≥ 30: peso ideal (IMC 25) + 0,25 × (actual − ideal), como dice §49.4 (antes la app usaba solo el peso ideal) | Alinear la app con el prompt maestro. Ej.: 1,70 m y 110 kg → 82 kg de referencia (antes 72) |
| 2026-12-10 | Cuentas de prueba con usuario y contraseña en el Worker (D1), administrador creado con un código de un solo uso cuyo hash está en el repo, y sugerencias que solo lee el administrador | El propietario quiere probar con ~10 conocidos y recibir sugerencias; no hay que configurar secretos en Cloudflare y el código queda inútil apenas se usa |
| 2026-12-10 | Acuenta no se lee (403 a su mapa de productos) aunque el propietario lo autorizó; Mayorista 10 es ahora Super10 sin catálogo en línea | No evadir bloqueos (CLAUDE.md); solo se puede leer lo que se publica sin restricción |
| 2026-12-10 | Deporte: gasto extra (MET − 1) sobre el reposo y "usar mi rutina como nivel de actividad" (1,2 + ejercicio diario ÷ basal) | Evita contar dos veces el gasto basal y que el factor de actividad y el ejercicio se sumen |
| 2026-12-10 | Las 1.494 recetas propuestas por IA se usan en el plan con la etiqueta "por revisar"; el propietario las revisa por partes al cocinarlas | Decisión del propietario |

## 2026-12-10 · Fotos con IA: ficha visual + FLUX.2 klein, sin aprobación automática
- Se vuelve a la IA (el propietario entregó una especificación detallada) pero con FLUX.2 klein (más realista que FLUX.1
  schnell), una ficha visual por receta y control de calidad de 100 puntos. Se parte con un piloto de 20 recetas gratis.
- Nada se aprueba solo: el revisor de visión es pequeño y puede equivocarse en detalles; decide el propietario.
- Las fotos reales quedan como modo alternativo. Cualquier proveedor pagado espera presupuesto y autorización.

## 2026-12-10 · Solo fotos del propietario
- Por pedido explícito del propietario se eliminan las fotos de bancos (algunas no mostraban la receta). El código del
  flujo de fotos reales se conserva (probado), pero no se puede activar desde la página ni la API.

## 2026-12-14 · Fotos de ChatGPT en el repositorio (1000×800, JPEG 80)
- Las fotos del propietario van como archivos estáticos en app/datos/fotos_propias/ (igual que las 10 primeras), no en D1:
  no ocupan la base, se sirven con caché y no dependen del Worker. 1000×800 a calidad 80 ≈ 160 KB cada una (las 10 primeras
  son 1250×1000 ≈ 250 KB); 1.560 fotos ≈ 250 MB, dentro de lo razonable para GitHub y Cloudflare (límite 25 MiB por archivo).
- Si el repositorio se vuelve pesado, la alternativa es R2 (servicio de pago aparte: requiere autorización).

## 2026-12-14 · Publicación sin preguntar (aprobada por el propietario)
- El propietario respondió "sí" a la regla propuesta: se publican en producción, sin preguntar, los cambios que pasen
  todas las pruebas, no borren datos ni funciones, no gasten dinero y no toquen claves. Gastos, borrados, claves,
  terceros y fuentes bloqueadas siguen pidiendo autorización (CLAUDE.md, docs/PLAN_AUTONOMO.md).
| 2026-12-14 | Catálogo solo en app/datos/catalogo.json; sw.js "primero internet" (no "primero copia"). | La copia en el HTML era vieja y pesaba 3,6 MB; con primero internet los precios y la sesión siempre están al día y la copia solo se usa sin conexión. |
| 2026-12-17 | Modo seguro (menor de 18 o edad sin dato/inválida): sin ningún cálculo con biometría; porciones generales = porción de la receta, con la mediana del recetario por comida como referencia para no armar platos muy chicos. | Issue #1 y revisión del piloto: la fórmula Mifflin-St Jeor es para adultos; ocultar números no bastaba. Autorizado por el propietario (sin gastos). |
| 2026-12-17 | El presupuesto se confirma por caja (envases completos, descontada la despensa) y solo si no falta ningún precio; si no cabe, se avisa con alternativas sin recortar comidas. | CLAUDE.md: el máximo es una restricción obligatoria; antes se marcaba "dentro" solo por consumo. Autorizado por el propietario (sin gastos). |
| 2026-12-17 | Se mantienen los 73 precios web de Líder del 3-12 (consulta manual, archivo original del propietario) como referencia antigua con fecha; no se hacen lecturas nuevas de Líder. | Decisión del propietario tras la revisión 4.77; apagarlos dejaba 51 alimentos sin precio. |
| 2026-12-17 | "Dónde compras" filtra los precios de referencia de las tiendas que ofrece; sin elección no filtra y los precios pagados nunca se filtran. | Autorizado por el propietario (4.84): lo elegido en la bienvenida debe respetarse; un ingrediente sin precio queda NULL y el presupuesto avisa "no confirmado". |
| 2026-12-21 | QA fase 2: una alergia manda sobre una comida fijada o una sobra; lo vencido no cuenta como disponible; un costo con precio faltante se muestra «≥ $X» o «sin precio». | CLAUDE.md: alergias y presupuesto son restricciones obligatorias; dato desconocido ≠ 0 (MASTER_SPEC §73). |
| 2026-12-21 | Propuesta (espera confirmación): en modo seguro, piso con la referencia general de 2.000 kcal de las etiquetas; las porciones solo se agrandan. No usa edad, peso ni estatura. | QA2-02: con $20.000 la semana de un menor bajaba a 957 kcal/día. Reversible. |
