# Cambios
## 2026-12-24 · QA fase 3 · 11.ª ronda, estabilización integral (rama qa/fase-3-p0, borrador, sin publicar)
- R10-01/R10-07: `espacioDeOtraCuenta` (un espacio de una cuenta no se adopta para otra), `preguntaSesion` (solo 404 o
  «abierto» = sin cuentas; 500/503/inválido/caído bloquean la pestaña y reintentan), `cierraEnServidor`, `marcaCuenta` /
  `mismaCuenta` (lo pendiente, la importación y la sincronización se cancelan si cambió la cuenta), cuarentena con
  procedencia y sesión confirmada.
- R10-02/R10-03/R10-06: `procedenciaRevision` al usar la revisión; ficha del precio completa (`fichaPrecio`, `uneFichas`);
  revisión sin envase no vale frente a un envase publicado; `precioConcreto` reconoce precios manuales concretos.
- R10-04: `falloAlmacen` (aviso y reintento), `exigeColaGuardada`, `vuelcaBorrados` solo vacía lo verificado, ids por
  propietario.
- R10-05/R10-08: `uneCompromisosDeOtraEpoca`, `gastoEliminado`, `apartaEliminados`: importar o recuperar no revive lo
  anulado o eliminado; queda en «Eliminados por revisar».
- R10-09: factibilidad del planificador por `F3.finanzasAlternativa`; segundo intento con seguridad, cobertura y costo real.
- Pruebas: `qa/fase3/ronda11.mjs` + `qa/fase3/r11/`, `qa/fase3/tabla_r11.py`; entorno de ESQ-R8 R7-24 F y r3_c2; datos de
  entrada de controles positivos históricos con procedencia (ver QA_FASE_3 §17.8).
- Versión `2026-12-29-r11` (caché del service worker `ma-2026-12-29-r11`). HTML 931.705 bytes.
## 2026-12-23 · QA fase 3 · 10.ª ronda, estabilización integral y cierre de errores (rama qa/fase-3-p0, borrador, sin publicar)
- R9-01: `uneRegistro` une campo por campo; un campo de seguridad cuyo cambio quita protección no se pliega solo (queda
  la protección y un aviso). Dos composiciones distintas quedan en conflicto hasta una resolución explícita. Base por
  registro en la sincronización (`SYNC.baseV`). Escrituras de pestaña con huella del padre (`pestana_meta/`).
- R9-02: una sola política en pestañas, sincronización, primera conexión e importación; `importaDinero` conserva pagos y
  compromisos al importar un respaldo, sin revivir lo eliminado.
- R9-03: migración `etq_v10`: las revisiones sin procedencia (selladas por `aa6fb3a`) quedan pendientes.
- R9-04 / R9-05: `fichaPublicada` (contrato comercial completo) y `fichaSeguridad` con identidad, composición y envase
  por separado; marca y nombre original solo contradicen si estaban declarados.
- R9-06: `precioConcreto`: los precios de boleta o con código de barras pasan por `productoSeguro`.
- R9-07 / R9-08: la sesión se confirma antes de mostrar datos; cerrar sesión pasa al espacio neutro; una pestaña de una
  cuenta cerrada se bloquea y no sincroniza.
- R9-09: cuarentena de lo escrito por versiones antiguas (solo la cuenta candidata o administración ven el contenido).
- R9-10 … R9-12: cola persistente e idempotente por propietario de «eliminados por revisar» (`borr_pend`); la copia se
  anota también si la sección local no cambia; sin recorte silencioso.
- R8-N1: la semana con presión de precio no puede tener menos cobertura semanal que la semana sin presión; segundo
  intento sin holgura por día; `coberturaSemana` y `cabeEnMaximo` separan suficiencia y factibilidad económica.
- Versión de la app `2026-12-28-r10`; service worker `ma-2026-12-28-r10`; `app/integridad.json` regenerado.
- Pruebas: `qa/fase3/ronda10.mjs` + `qa/fase3/r10/` (MEZ/ETQ/SES/COL/DIN/IMP-R10), `qa/fase3/tabla_r10.py`.
## 2026-12-23 · QA fase 3 · 9.ª ronda, estabilización integral (rama qa/fase-3-p0, borrador, sin publicar)
- R8-01:
  - `uneVersiones`: una sola regla para unir dos versiones de un registro (seguridad, lotes, boletas, compromisos).
  - `uneTresVias` / `escribeLocal`: las pestañas del mismo propietario ya no se pisan.
  - `combinaSync` usa la misma regla.
- R8-02:
  - sin huella automática para revisiones antiguas ni para objetos temporales;
  - `fichaSeguridad`: contrato único del producto;
  - `revisionEtiqueta` guarda producto, versión, alérgenos, fecha, equipo y conflicto;
  - `desdeEtiqueta` copia los alérgenos y trazas de la ficha.
- R8-03:
  - `precioProductoSeguro` en `opcionesCompra` y `granelDe`;
  - sin opciones de compra para alimentos que no cumplen;
  - `fichaPrecio`: lo que publica la tienda queda en el registro del precio.
- R8-04:
  - desconectar pasa al espacio neutro `sin_sesion`; volver a la cuenta no pregunta ni mezcla;
  - lo de una versión antigua va a `ma_8/sin_dueno/version_antigua`.
- R8-05: la cola `BORR_PEND` queda por propietario, código, generación, id y estado.
- Pruebas: `qa/fase3/ronda9.mjs`, `qa/fase3/r9/01–04`, `qa/fase3/tabla_r9.py`.

## 2026-12-23 · QA fase 3 · 8.ª ronda, estabilización integral (rama qa/fase-3-p0, borrador, sin publicar)
- app: edad y situación (embarazo, lactancia) en conflicto: la persona queda protegida y sin metas hasta que alguien
  elija a mano; la última escritura ya no quita una protección.
- app: la revisión de una etiqueta vale solo para la composición revisada; dos composiciones distintas quedan en conflicto
  y, mientras tanto, cuentan los alérgenos y trazas de ambas.
- app: un solo motor decide si un producto es seguro, en todas las pantallas; bolsas, bandejas y preparados no son
  «frescos».
- app: los datos de cada cuenta se guardan aparte en el teléfono; cambiar de cuenta no mezcla nada.
- app: el servidor rechaza escrituras de versiones antiguas; lo eliminado no revive solo (queda «por revisar»).
- app: la reserva que eliges se aparta una sola vez y en todas las pantallas (bruto, reserva, operativo, saldo); si no
  eliges, no se aparta dinero, y el planificador sigue apuntando al 90 % del máximo («meta del plan»).
- app: un gasto ilegible queda «por revisar» (monto desconocido, no $0); un precio «gratis» se conserva.
- app: los precios de supermercado se validan al cargarlos; la mediana necesita al menos 3 datos; el precio con
  tarjeta va aparte.
- app: el estado de una boleta sale del orden real de los cambios, no del orden de llegada.
- app: el inventario del plan se mira en la fecha de cada comida; correcciones y consumos de dos equipos no se pisan.
- app: porciones ilegibles no inventan nutrientes; los protegidos reciben su parte completa o la app avisa.
- app: el foco vuelve al botón que abrió un diálogo; Inicio cabe en pantallas de 195 px.
- app: el módulo de datos lleva integridad (SRI) y el service worker comprueba sus bytes; la copia independiente
  incluye el catálogo; una versión antigua no pisa los datos nuevos.
- app: al combinar el dinero de la versión 1 se unen los eventos de ambos lados (defecto hallado por las pruebas de
  propiedades).
- pruebas: qa/fase3/ronda8.mjs (19 grupos, antes y después), propiedades con semilla fija, 10 mutaciones, 7 recorridos.
## 2026-12-23 · QA fase 3 · 7.ª ronda, estabilización integral (rama qa/fase-3-p0, borrador, sin publicar)
- app: los datos de recetas y precios van en un archivo aparte (`datos/incrustados.js`). Si falta, la app avisa y no
  toca tus datos.
- app: sin internet se abre la última versión completa; una pestaña vieja ya no escribe sobre los datos nuevos.
- app: la primera sincronización y los equipos antiguos ya no borran alergias; los avisos de seguridad no se pierden.
- app: carnes y productos con ingredientes, alérgenos o trazas declarados se revisan contra las alergias del hogar; el
  precio de referencia sale solo de productos compatibles.
- app: un plan no se aprueba con una compra contradictoria o incompleta.
- app: pagos y compromisos:
  - una diferencia confirmada deja de valer si cambia el pago;
  - se pueden vincular varias compras del mismo producto;
  - un monto desconocido nunca es $0.
- app: un solo lector de precios; un total con precio desconocido queda desconocido; los lotes no se redondean antes
  de tiempo.
- app: mayorista solo con precios recientes y espacio conocido; el inventario se evalúa en la fecha de uso; aviso si la
  tienda elegida está desactivada.
- app: sincronización:
  - correcciones ordenadas aunque el reloj de un equipo esté atrasado;
  - boletas duplicadas sin perder historia;
  - lotes y pagos simultáneos se unen;
  - ids únicos.
- pruebas: qa/fase3/ronda7.mjs (112 comprobaciones, antes y después), qa/fase3/medicion_r7.mjs y simulaciones A–L.
## 2026-12-23 · QA fase 3 · P0, 6.ª ronda (rama qa/fase-3-p0, borrador, sin publicar)
- app: la sincronización copia los datos antes de subir; un cambio hecho mientras baja o sube se reintenta y no se pierde.
- app: al combinar dos equipos, la edad desconocida y las situaciones protegidas se conservan y quedan por revisar.
- app: el plan se revisa apenas llega una alergia, aunque falle una petición posterior.
- app: una compra desconocida nunca aprueba el plan.
- app: una sola regla de alérgenos; un producto envasado sin etiqueta revisada no es seguro.
- app: los pagos se reparten uno a uno, con pagos parciales y diferencias confirmadas.
- app: las correcciones de boletas se guardan como eventos.
- app: los lotes consumidos se conservan y los consumos de dos equipos se suman.
- app: un solo validador de precios chilenos; desconocido nunca es 0 en el dinero.
- app: el menú barato usa el stock por fecha; la lista aplicada es igual a la cotización de la tienda.
- app: el reparto nunca supera lo preparado.
- app: el envase grande exige vida útil también congelado; «amasado» ya no se lee como «asado».
- qa/fase3: ronda6.mjs (81 comprobaciones) y evidencia antes/después.
- scripts: tamano_html.mjs.
- docs: MODULOS.md.
## 2026-12-23 · QA fase 3 · P0, 5.ª ronda (rama qa/fase-3-p0, borrador, sin publicar)
- app: sincronización sin perder cambios hechos mientras baja o sube; alergias e integrantes cambiados a la vez se
  unen; el plan que llega se revisa con las alergias sincronizadas.
- app: conflicto de una boleta guardado hasta que eliges el monto; «ya lo anoté» pide elegir el pago; cada compra
  marcada tiene su lote y deshacer no borra lo ya usado; alternativas «incompletas» cuando hay dudas.
- app: menú de menor costo con restricciones por producto y lo que tienes en casa; menú por tienda con su compra real.
- app: porciones del hogar exactas y reparto por persona; precio nulo nunca es $0; envase grande exige precio con
  fecha y tienda activa; máximo semanal recalculado por semana; fecha de Chile.
- app: fondo inerte mientras hay una ventana abierta; tabla de gasto anual con desplazamiento propio.
- qa/fase3: ronda5.mjs (55 comprobaciones) y evidencia antes/después.
## 2026-12-22 · QA fase 3 · P0, 4.ª ronda (rama qa/fase-3-p0, borrador, sin publicar)
- app: restricciones de todos los integrantes en menú barato, menú por tienda, sustituciones, semanas guardadas e
  importación; porciones de integrantes protegidos fuera del ajuste a tus metas; el informe copiado marca lo que no cumple.
- app: compromisos de compra con id, fecha, monto y pago; alternativas con pagos y compromisos; pago anulado vuelve a
  contar; compras repetidas permitidas; máximo semanal de dos meses; fecha contable que no cambia al navegar.
- app: sincronización por registros con revisiones del servidor (motor del PR #5) y reconexión automática.
- app: cocinar respeta lo reservado; granel no se aprueba sin presupuesto, espacio y consumo anotado.
- app: el foco del teclado ya no queda bajo la barra inferior; con letra grande nada se sale de la pantalla.
- qa/fase3: ronda4.mjs (87 comprobaciones) y evidencia antes/después.
## 2026-12-22 · QA fase 3 · P0, 3.ª ronda (rama qa/fase-3-p0, borrador, sin publicar)
- app: motor financiero único (F3.finanzas) en Inicio, Mi semana, Compras, Presupuesto, resumen y menús alternativos;
  plan atado a su versión e invalidado por peso, estatura, actividad, objetivo, metas, hogar, integrantes y más; importar
  un respaldo ya no mezcla el plan viejo con el nuevo.
- app: boletas con identidad sin depender del orden, correcciones con historial, revisión de boletas ambiguas, anular y
  restaurar, conciliar lo pendiente con el pago real; sincronización que combina gastos de dos equipos.
- app: lotes verificado / no verificado / desconocido, una sola asignación de stock para lista y caja, reserva, compra
  futura, capacidad del congelador y comparación de granel sin suponer ahorro; mes civil con fecha de pago, compra y
  consumo.
- app: integrantes del hogar con sus alergias, dieta y exclusiones; accesibilidad (etiquetas unidas al renderizar,
  Tab atrapado en ventanas).
- qa/fase3: ronda3.mjs (101 comprobaciones) y matriz con 268.
## 2026-12-22 · QA fase 3 · P0, 2.ª ronda (rama qa/fase-3-p0, borrador, sin publicar)
- app: estado efectivo del plan en Inicio, Mi semana, Compras y resumen; invalidación por cambio de perfil protegido;
  semana sin presión de precio como referencia de suficiencia; restricciones estrictas en fijadas, sobras, elección
  manual, sustituciones y lista de compras; promedios /7 y espacios vacíos informados; tiempo estricto por día.
- app: CLP validado en gasto, precio, boleta, respaldo y sincronización; boletas con folio y huella de líneas; saldo
  (pagado + pendiente); presupuesto por mes civil con navegación; reserva una sola vez; stock por fecha de consumo y
  sin cantidad = se compra; guardado inmediato al cerrar/recargar; foto rota → marcador 🍲.
- qa/fase3: matriz con 260 comprobaciones desde la UI real; tabla_md.py genera «esperado vs obtenido».
## 2026-12-22 · QA fase 3 · P0 (rama qa/fase-3-p0, borrador, sin publicar)
- app: motor puro F3 (dinero CLP, envases/desembolso, estados de compra, pagos idempotentes, fechas civiles, perfiles
  protegidos, estados del plan). Presupuesto con validador único («$ 40.000» ok; negativo, NaN, ∞, decimales no),
  «Sin límite» explícito y 0 = sin dinero nuevo. Tarjeta semanal/inicio/lista comparan la compra con envases con el
  máximo (sin tope Math.min; «≥» si faltan precios). Boletas idempotentes. Lote no verificado no cuenta. Presupuesto
  del mes civil. Situación de salud opcional (embarazo, lactancia, condición, TCA) → modo seguro. Sin piso de 2.000
  kcal. Aviso «No podemos confirmar que este plan cubra tus necesidades…». Tiempo estricto y «evitar si se puede».
- qa/fase3: matriz de 34 casos en Chromium (reloj fijo, snapshot de precios) con líneas base de main y PR #3.
- tests: test_qa_fase3.py (12). Actualizadas 2 pruebas de fase 2 que fijaban el piso de 2.000 kcal y «0 = sin
  presupuesto» (docs/QA_FASE_3.md §6).
## 2026-12-22 · Últimas 98 fotos: 1.560 de 1.560
- app: 98 recetas pasan a foto propia (N° 1460–1549, 1552–1559); ya no falta ninguna. Importadas con
  scripts/importa_fotos.py --indice, sin --reemplazar. Índices guardados en data/fotos/indices/. MASTER_SPEC §75.
- tests: test_excel_prompts_fotos y test_importa_fotos_por_indice ya no suponen que queden recetas sin foto.
## 2026-12-21 · 440 fotos más (N° 1020–1459)
- app: 440 recetas pasan a foto propia (1.462 de 1.560). Importadas con scripts/importa_fotos.py --indice (id_app
  exacto y sha256 del inventario de ChatGPT). Faltan 98 (data/fotos/FALTANTES.md). MASTER_SPEC §74.
## 2026-12-21 · QA fase 2 (rama qa/auditoria-consumidor-fase-2, sin publicar)
- Integra el piloto QA (PR #2): modo seguro para menores, pescado por especie, «puede contener», caja de la compra.
- app: alergias por sobre comidas fijadas y sobras; más palabras y platos compuestos; envasados sin revisar no son
  seguros («Revisé el envase…»); «Me sobró» ya no rompe Armar mi semana; lo vencido no cuenta; tras comprar se
  calcula lo que falta; «≥ $X»/«sin precio»; presupuesto «40.000», negativo, 0 personas y «sin presupuesto»;
  menores: piso general de 2.000 kcal (solo agranda porciones) y aviso. Pruebas: tests/test_qa_fase2.py (7).
- qa/fase2: simulación de 17 perfiles (perfiles_fase2.mjs), puntaje, auditorías de alérgenos y recetas.
## 2026-12-21 · Menú barato a la semana
- app: botón «Pasar este menú a mi semana» (4 recetas «Menú barato · …», 7 días, lista de compras al día) y mínimo
  al día por alimento. Prueba: test_menu_barato_minimos_y_reparto_en_la_semana (MASTER_SPEC §72).

## 2026-12-21 · Sellos «ALTO EN»
- app: sellos de la Ley 20.606 en productos del supermercado con tabla propia y en las fichas de recetas (por 100 g, con
  nota 🟢/🟡/🔴/⚪); dato faltante = «sin dato», nunca 0. Prueba: test_sellos_alto_en (MASTER_SPEC §71).

## 2026-12-21 · Claras desde tus huevos
- app: la lista de compras no pide claras ni yemas si tus huevos enteros alcanzan (clara 66 % del huevo, USDA); el
  costo en caja las cuenta $0. Prueba: test_claras_desde_huevos_de_la_despensa (MASTER_SPEC §70).

## 2026-12-21 · Lote recuperado N° 820–859
- datos: 40 fotos (1250×1000) → 1.022 de 1.560 recetas con foto; data/fotos/faltantes.csv queda con 538 por generar.

## 2026-12-21 · Lista exacta de fotos que faltan
- scripts/fotos_faltantes.py → data/fotos/faltantes.csv, faltantes_prompts.csv y FALTANTES.md (578: 40 por recuperar,
  538 por generar); importa_fotos.py la actualiza sola. Prueba: test_lista_de_fotos_faltantes_al_dia (MASTER_SPEC §69).

## 2026-12-21 · 786 fotos más del propietario
- datos: 786 fotos + miniaturas (982 de 1.560 recetas con foto); índice data/fotos/indices/indice_2026-12-21.csv; 6 hojas de contacto.
- scripts/exporta_recetas_fotos.py lee app/datos/catalogo.json (antes dejaba ingredientes "?"). Prueba nueva (MASTER_SPEC §68).

## 2026-12-21 · Dictar la despensa, colación de proteína, Diario/Semanal y costo en caja
- app: Despensa → dictar o escribir lo que tengo (lector local); lo anotado sin cantidad no se compra; el planificador
  cuenta lo de la despensa como $0 en caja y arma una colación de proteína en los días que faltan; Mi semana →
  "📋 Diario y semanal" con plato, ingredientes, proteína, kcal y costo por comida (MASTER_SPEC §67).
  Pruebas: test_dictar_despensa, test_colacion_de_proteina_y_costo_en_caja, test_despensa_sin_cantidad_no_se_compra.

## 2026-12-17 (b)
- Bienvenida: Líder dice "Solo precios de referencia del 3 de diciembre" (antes "sin precios").
- "Dónde compras" filtra los precios de referencia del plan y de la lista de compras (4.84).
- Vista Presupuesto: ya no falla ("Invalid time value") y suma los gastos de la semana (4.83).
- Alergias: bulgur, espelta, kamut y farro cuentan como trigo; salsa de soya y embutidos "pueden contener" (4.81).
- Accesibilidad: diálogos con nombre, foco y Esc; etiquetas unidas a campos; el foco no se pierde en la bienvenida (4.82).
- Datos: los EAN de Unimarc y Alvi ya no se borran al anexar fichas (`scripts/export_app_supermercados.py`) (4.76).

## 2026-12-17 · Piloto IA-QA: perfiles ficticios (issue #1)
- Autorizado: metas() sin biometría en modo seguro; el planificador usa porciones generales (mediana del recetario)
  y no aplica estilos restrictivos a menores; la caja de envases completos cuenta en el planificador y en el resumen
  (sobre el máximo / no confirmado / usa la reserva / dentro), y hay aviso de calorías insuficientes.
- Ronda 1 de revisión: modo seguro (menor de 18 o edad sin dato/inválida) en metas(), Mi perfil, bienvenida, Inicio,
  Mi semana, receta y Deporte; la prueba de navegador recorre la interfaz con un menor y separa consumo/caja/precios.
- app: metas() sin déficit ni superávit para menores de 18 + aviso en Mi perfil; "no me gusta" pescado/mariscos usa
  todas las especies. Pruebas: tests/test_qa_perfiles.py, tests/qa_perfiles_prueba.mjs. Informe: qa/pilot-qa-perfiles.md.

## 2026-12-14 · App liviana, instalable y sin internet
- app: catálogo fuera del HTML (5,3 → 1,6 MB); manifest.webmanifest, iconos/, sw.js (primero internet, copia para
  usar sin conexión). scripts: extract_html_data.py, agrega_recetas_propias.py y tabla_nutricional_recetas.py leen
  app/datos/catalogo.json; nuevo iconos_app.py. Pruebas: test_catalogo_fuera_del_html, test_app_instalable_y_sin_internet.

## 2026-12-14 · 186 fotos del propietario
- datos: 186 fotos nuevas + miniaturas en app/datos/fotos_propias/; recetas con `img` y crédito; índices en data/fotos/indices/.
- scripts/importa_fotos.py: --indice (id_app exacto + sha256), sin agrandar fotos chicas, no pisa archivos, omite
  archivos dañados al crear miniaturas. Prueba: test_importa_fotos_por_indice.

## 2026-12-14 · Miniaturas de fotos de recetas (estudio visual E3)
- scripts/importa_fotos.py: miniatura 480×384 por foto en app/datos/fotos_propias/min/ (y relleno de las que falten).
- app: cuadrículas con miniatura, ficha con foto grande, vuelta automática a la grande. 10 miniaturas creadas.

## 2026-12-14 · Precios livianos para la vitrina de recetas (estudio visual E2)
- datos: nuevo app/datos/precios_alimento.json (80 KB) generado por scripts/precios_alimento.mjs; lo actualizan los
  flujos de precios. app: Recetas lo usa en vez de supermercados.json (8,6 MB).
- Pruebas: test_precios_alimento_al_dia; test_app_recetario_vitrina compara ambos caminos.

## 2026-12-14 · Ficha de receta con foto grande
- app: ficha a pantalla completa (foto arriba, se abre en grande; macros en 4 casillas con % del día; ingredientes
  con porciones; pasos numerados; más información abajo). La usan mis recetas y el recetario. − / + de 44 px.
- auditoría: mide también la ficha. Prueba: test_app_ficha_receta.

## 2026-12-14 · Escala de letra y números tabulares (estudio visual T1–T2)
- app: 29 tamaños de letra del CSS → 8 variables (--t1…--t8); números tabulares; corazón de favoritos de 44 px.
- auditoría: cuenta también los tamaños escritos como variables. Prueba: test_app_escala_de_letra.

## 2026-12-14 · Tono sin culpa, sin sello en títulos, botones de 44 px (estudio A3–A5)
- app: barras de comida en ámbar (no rojo), "sobre la meta" en vez de "te pasaste"; presupuesto con palabras neutras;
  "Solo en este equipo" solo en Mi perfil → Sincronizar; chips, botones chicos, campos y resúmenes de 44 px.
- Prueba: test_app_tono_y_botones. Auditoría: botones < 44 px 134 → 0.

## 2026-12-14 · Bienvenida corta (estudio A2)
- app: la primera bienvenida pasa de 16 a 4 preguntas + resumen y abre el planificador; "Afina tu plan" en Inicio con
  las otras 11; Mi perfil sigue abriendo las 16. Prueba: test_app_bienvenida_corta.

## 2026-12-14 · Auditoría automática, estudio visual y programa autónomo
- scripts/auditoria_app.mjs: iPhone 13 simulado (CPU 4×), 6 pestañas en claro y oscuro: LCP, CLS, cambio de pestaña,
  letra, contraste WCAG por texto, botones < 44/24 px, colores; informe docs/AUDITORIA_APP.md. Flujo auditoria-app.yml (lunes).
- app: "Solo en este equipo" con contraste ≥ 4,5:1; menú inferior, logros y gráfico de gasto a 11 px.
- docs/ESTUDIO_EFICIENCIA_VISUAL.md y docs/PLAN_AUTONOMO.md.

## 2026-12-14 · Recetas como vitrina de fotos (estudio A1)
- app: la pestaña Recetas tiene "🍽 Recetario" (cuadrícula de 1.560 recetas con fotos primero, buscador, chips de momento
  y orden, rápidas, compatibles con tus alergias, $ y proteína por porción, vista previa) y "⭐ Mis recetas".
- compatibilidad() y textoIngredientes() aceptan una función para buscar ingredientes (sirven para el recetario).
- Prueba: test_app_recetario_vitrina (alergia a huevo filtra todo, orden por precio, mediana de precios, costo NULL).

## 2026-12-14 · Fichas de supermercados: se caía todos los días
- scripts/fichas_supermercado.py: desde que Unimarc y Alvi están en la exportación, el lector de fichas (solo Jumbo y
  Santa Isabel) se caía con KeyError: 'Unimarc' al primer producto de esas tiendas; era el correo de error de cada mañana
  (flujo "Fichas supermercados", fallido 11–14 dic). Ahora se saltan las tiendas sin lector de fichas.

## 2026-12-14 · Fotos 11: fotos de ChatGPT por tandas
- scripts/excel_prompts_fotos.py: Excel con 155 tandas de 10, mensaje listo para ChatGPT con N° y nombre de archivo.
- scripts/importa_fotos.py: importa un .zip de fotos a app/datos/fotos_propias/ (1000×800) y las asigna a sus recetas; hoja de contacto.
- .github/workflows/importa-fotos.yml: al subir un .zip a data/fotos/entrada/ se importa y publica solo.
- Pruebas: pillow y openpyxl en el flujo "pruebas".

## 2026-12-11 · Fotos 10: modo OpenAI automático (apagado, con topes)
- worker/fotos_reales.js: modo "openai" (MASTER_SPEC §56). Usa la API de imágenes de OpenAI con el prompt del propietario y su
  foto de referencia; 1 imagen por receta; topes de US$ (por defecto 0) y de imágenes por día; tabla openai_uso.
- /fotos-revisar.html: botón "💳 OpenAI (de pago)" con confirmación, panel con gasto estimado, topes, calidad y modelo.
- Prueba: tests/fotos_ia_prueba.mjs simula OpenAI (sin internet ni gasto): sin clave, tope 0, tope alcanzado, clave mala.

## 2026-12-11 · Fotos 9: por qué no salían las fotos del piloto
- worker/fotos_reales.js: si FLUX.2 klein falla, reintenta sin referencia y luego con FLUX.1 schnell; el error se guarda
  (foto_config.ultimo_error) y se muestra en /fotos-revisar.html; "Procesar 1 ahora" explica el resultado.
- Antes: un error del modelo dejaba la receta como "hecha" sin imagen y se saltaba en silencio; un error con la palabra
  "limit" marcaba el día como agotado. Ahora la receta vuelve a la cola y solo el tope real (4006) detiene el día.
- Limpieza única 2: las recetas "en revisión" sin ninguna imagen vuelven a la cola y ya no cuentan para el tope de 30.

## 2026-12-11 · Menú más barato que cumpla mis metas
- App: botón "💰 Menú más barato que cumpla mis metas" (Mi semana y Mi perfil), símplex propio sin librerías, cambio de marca.
- App: porMedida() usa el precio normal y no el de tarjeta de Jumbo (afecta precios de referencia y "más barato por kilo").
- scripts/match_supermercado.py: no enlaza por código de barras si la ficha de Open Food Facts no cuadra con la etiqueta del
  sitio (±40 kcal y ±50 %); data/mappings/super_genericos.csv: legumbres y pasta con "drenado" o palmito no son secas.
- app/datos/supermercados.json corregido con las mismas reglas (138 enlaces quitados) hasta la próxima lectura diaria.

## 2026-12-10 · Dictado libre de comidas y compras
- worker/dictado.js: POST /api/dictado/comida (Workers AI llama-3.3-70b, salida JSON con esquema), topes por persona y diarios.
- App: botón "🎤 Dictar o escribir", "🪄 Entender lo que dicté", calorías propias para lo que no está en el catálogo,
  compras con precio por unidad → boleta, planes y orientación general para entrenar.
- worker/fotos_reales.js: tope diario de fotos baja a 7.500 neuronas para dejar espacio al dictado.

## 2026-12-10 · Fotos 8: referencia de estilo y prueba de 3 recetas
- worker/fotos_reales.js: foto del propietario como imagen de entrada de FLUX.2 klein según el tipo de plato.
- app/datos/fotos_piloto.json: las 3 recetas de prueba van primero; la página muestra la referencia y si el prompt es el tuyo.

## 2026-12-10 · Fotos 7: solo las fotos del propietario
- Recetario sin las 37 fotos de Unsplash/Commons; data/images/recetas/ eliminado (sigue en git).
- worker/fotos_reales.js: limpieza única en D1 (foto_config.limpieza_fotos); sin modo "fotos reales" en página ni API.

## 2026-12-10 · Fotos 6: prompts y fotos del propietario
- data/fotos/recetas_prompts.csv → prompt por receta en app/datos/recetas_detalle; la IA lo usa tal cual (worker/ficha.js).
- POST /api/fotos/subir y sección "📤 Fotos hechas por ti (ChatGPT)" en /fotos-revisar.html (achica a 1.250 px en el teléfono).
- 10 fotos del propietario como fotos fijas (app/datos/fotos_propias/); srcFoto usa también la foto de la receta original (ref).
- scripts/agrega_recetas_propias.py conserva esas fotos si se regeneran las recetas.

## 2026-12-10 · Recetario en PDF
- scripts/recetario.py: PDF con todas las recetas (ingredientes en gramos y preparación), índice por momento del día y marca "propuesta sin revisar".

## 2026-12-10 · Fotos 5: estilo de las referencias del propietario
- worker/ficha.js: fondos oscuros, luz lateral "moody", poca profundidad de campo, cerámica artesanal, accesorios
  desenfocados (servilleta, cubierto, frutas de la receta), vapor en sopas; el revisor acepta esos accesorios.
- docs/referencias_fotos/: 7 imágenes de referencia recortadas de las capturas del propietario.

## 2026-12-10 · Fotos 4: piloto IA con ficha visual y control de calidad (§53)
- worker/ficha.js: interpretación culinaria (visibilidad, cocción, estructura, porción), ficha JSON, prompt y revisión 100 puntos.
- worker/fotos_reales.js: modos piloto / ia / reales; FLUX.2 klein; 3 intentos con correcciones; tablas foto_config,
  foto_trabajo, foto_intento; API /api/fotos/config y /api/fotos/regenerar.
- scripts/exporta_recetas_fotos.py: bloques app/datos/recetas_detalle/; scripts/fichas_fotos.mjs: estadísticas y lista piloto.
- app/fotos-revisar.html: modos, umbral, ficha visual, puntajes por intento, nota y "Regenerar".

## 2026-12-10 · Fotos 3: fotos reales por las características, IA apagada
- worker/fotos_reales.js: búsquedas con los componentes en inglés; Pexels/Pixabay (con clave), Openverse y Commons;
  revisor ordena hasta 6 y quedan 3; sin aprobación automática; IA apagada en el cron.
- app/fotos-revisar.html: fuente y licencia con enlace por opción, sin botón de IA, créditos a los bancos de fotos.


## 2026-12-10 · Fotos 2: todo lo del nombre visible, 3 opciones y revisor automático
- worker/platos.js: separa el nombre en componentes y los traduce (diccionario propio; 1.556 de 1.556 recetas sin palabras sueltas).
- worker/fotos_reales.js: 3 opciones con FLUX.1 schnell (SDXL-Lightning después del tope de FLUX), revisión con
  Llama 3.2 11B Vision, aprobación automática, "✗ Quitar", conteo de neuronas por día, cron cada 10 min.
- app/fotos-revisar.html: "Debe verse", motivo de la revisión por opción, sección "Aprobadas solas".
- MASTER_SPEC §51.4 actualizado y §52 (resumen de todo lo pedido).

## 2026-12-10 (cierre 2) — fotos de recetas diarias y fijas
- `worker/fotos_reales.js`: cron diario que agrega ~10 recetas con 1 imagen IA en el estilo elegido (luminosa, tipo foto publicitaria) y fotos reales de Wikimedia Commons con licencia libre; el admin aprueba en `app/fotos-revisar.html` y la foto queda guardada en D1 con su crédito.
- La app muestra la foto aprobada en tarjetas, calendario y detalle (con crédito). Botón "Revisar fotos" en la pantalla de administrador.
- `scripts/exporta_recetas_fotos.py` → `app/datos/recetas_fotos.json` (1.556 recetas con ingredientes principales).

## 2026-12-10 (cierre) — prompt de diseño y prueba de platos
- MASTER_SPEC §51: estilo pixel, personaje que evoluciona con hábitos, Compras tipo juego, fotos de platos dibujadas, deporte con kg y 1RM, hidratación.
- Prototipo `scripts/prototipos/dibujo_receta.js` (mesa de madera + vajilla según tipo + ingredientes en píxeles) y prueba con 2 recetas en `docs/diseno/` (queda como ícono).
- Fotos realistas: `worker/fotos.js` con Workers AI (FLUX.1 schnell) y página `/prueba-fotos.html` (solo admin, guarda cada imagen en D1, máx. 20 nuevas al día); binding `AI` en wrangler.jsonc.

## 2026-12-10 (noche) — diseño, primera parte
- Inicio: anillo grande de calorías que se llena con lo anotado y tres anillos chicos (proteína, carbohidratos, movimiento del deporte); al tocar uno chico pasa a ser el grande (se recuerda). Mensaje del día (contextual o consejo rotativo).
- Inicio: moneda de píxeles girando y gráfico de barras del gasto en comida por día de la semana (hoy resaltado, los demás difuminados): parte del plan, extra y tope diario (presupuesto/7).
- Mi semana: calendario grande arriba (comidas, % de la meta, deporte hecho o pendiente); al tocar un día se ven y se cambian sus recetas (con foto o ícono). Debajo, la actividad deportiva de la semana.
- Despensa: ícono según el producto (🥚 huevos, 🍗 pollo, 🫘 legumbres…; si no, por categoría).
- Compras (arreglo): los precios "por kilo" de supermercado online (mediana) se trataban como un envase de 1 kg (ej.: 2 g de canela → $33.333). Ahora se elige el producto real más barato que alcance; la feria/vega se compra por peso; el promedio de supermercado Odepa queda como estimado. Prueba con un plan de $30.000: total a pagar $156.918 → $63.572 (se usa ≈ $27.420).

## 2026-12-10 (tarde)
- Dictado por voz (🎤 Dictar) en "Escribir lo que comí", "Pegar receta" y "Sugerencias" (Web Speech API del navegador; "coma", "punto", "nueva línea" se convierten en signos). La comida dictada sin dos puntos ("desayuno 2 huevos…") también se reconoce.
- **Cuentas de prueba**: usuario y contraseña, el propietario como administrador (código de un solo uso), pestaña
  lateral "Sugerencias" que solo lee el administrador, Mi cuenta (contraseña, cerrar sesión) y Administración
  (crear cuentas con contraseña al azar, "prueba1…prueba10", nueva contraseña, desactivar, leer sugerencias).
- **Deporte**: calorías por actividad (correr/caminar por velocidad, cuerda, flexiones, abdominales, sentadillas, barras,
  saltos, bicicleta, fútbol), rutina semanal, anotar lo de hoy, déficit y proteína, ajustar el nivel de actividad.
- **Escribir lo que comí** en Inicio (texto o dictado, por comida).
- **Sobras** (§22): "Me sobró" en Despensa; el plan las pone primero y no se compran.
- **Receta desde un enlace** (§32).
- **Alvi: precios por cantidad** en la ficha del producto.
- Mayorista 10 (= Super10, sin catálogo en línea) y Acuenta (403, no se lee) revisadas; recordatorio de términos cada 6 meses.
- Avance del prompt maestro: 60 % → 62 % (11 secciones completas).

## 2026-12-10
- Precios de Jumbo y Santa Isabel: lectura **diaria** (antes semanal) e **historial de precios** en
  `data/supermercados/historial/AAAA-MM.csv` (`scripts/historial_precios.py`: foto inicial y luego solo cambios, nuevos
  y retirados). Cargado con las lecturas del 2026-12-03 y 2026-12-09: 2.870 cambios de precio, 497 nuevos, 869 retirados.
- Plantillas para el propietario: carta de permiso a cadenas bloqueadas y solicitud de Transparencia a SERNAC
  (`docs/plantillas/`).
- **Unimarc y Alvi**: términos de uso revisados (no prohíben la lectura) y lector diario de su sección de alimentos
  (`scripts/lector_smu.py`, workflow `precios-smu.yml`) → `data/supermercados/smu/`. Prueba nueva (33 pasan).
- Proteína: con IMC ≥ 30 el peso de referencia es peso ideal + 0,25 × (actual − ideal), como dice §49.4.
- Explorador de fuentes: términos de uso con navegador, muestra de catálogo y qué datos pide cada página.
- Unimarc y Alvi en la app (10.470 productos; alimento y etiqueta copiados por código de barras) y en precios de referencia.
- Calendario (§24): vistas día/semana/quincena/mes, regenerar un día o varios, mover y duplicar comidas.
- Supermercados (§26): cobertura %, "Menú por tienda" (planifica en cada cadena) y compra combinada con traslado.
- Artefactos (§30): costo del agua y comparación de artefactos por 30 minutos; vista propia "Equipamiento" (§34).
- Estadísticas (§33): omega 3 y 6, consumo por categoría, mayores aportes por nutriente, costo por comida y último año.
- Presupuesto (§27): panel completo de la semana, ahorro separado en 4 tipos y gasto de los últimos 12 meses.
- Precios antiguos (§15): aviso en la lista y en Presupuesto cuando el precio tiene más de 3 semanas.
- Avance del prompt maestro (scripts/avance.py): 52 % → 60 % (9 secciones completas).

## 2026-12-07 (tarde)
- Almuerzo = plato de fondo + ensalada (§49): nueva comida "Ensalada" junto al almuerzo (se puede quitar en
  Preferencias → Comidas). Si el plato de fondo ya trae ensalada, no se agrega otra. Usuarios existentes la reciben una vez.
- 46 ensaladas de acompañamiento nuevas (`data/recetas/ensaladas.py`; 26 crudas y 20 cocidas o tibias para invierno),
  de $234 a $1.287 por porción. Recetario: 1.546 recetas.
- Planificador: reparto de calorías por comida (el almuerzo, con su ensalada, ~40 % del día), castigo a comidas chicas
  que solo alcanzan agrandando la porción, y proteína mínima en el almuerzo (0,4 g por kg de peso). Prueba nueva.
- §50 del prompt maestro: bebidas y ayudas de saciedad, catálogo completo, comparación entre supermercados (EAN, SERNAC)
  y propuesta de precios diarios. Script `scripts/bebidas_saciedad.py` → `data/analisis/bebidas_saciedad.csv`.
- Mi semana → "🛟 Alimentos baratos con proteína" (destacado si el plan se pasa del presupuesto): listado de rescate
  (§49.5) con la proteína más barata ($ cada 10 g), carnes/lácteos/pescados más baratos por proteína y la energía más
  barata ($ cada 1.000 kcal), con enlace y fecha del precio. Descarta etiquetas imposibles y packs de tamaño dudoso.
- "Armar mi semana" pregunta "¿Cómo quieres organizar tu semana?": cena completa, once o liviana (sopa o crema con
  proteína); ensalada sí/no; sopa de entrada y postre (no, algunos días = lunes/miércoles/viernes, o todos los días);
  cocinar todos los días o día por medio. Nuevas comidas "Entrada" y "Postre"; 14 postres simples (fruta, compotas,
  yogur, sémola). El plato de fondo solo debe ser al menos la mitad del almuerzo. Recetario: 1.560.
- Proteína (§49.4): meta según objetivo y entrenamiento de fuerza (nueva pregunta en Mi perfil): mantener 1,3 g/kg
  (1,6 con fuerza), bajar 1,6 (1,8 con fuerza), subir 1,6 (1,8); con IMC ≥ 30 se usa el peso de referencia (IMC 25).
  El planificador cumple la proteína en la SEMANA (un día puede quedar 15 % abajo) y el resumen muestra "Proteína de la semana".
- Bebestible del almuerzo (§50.1): agua, jugo en polvo, bebida zero en botella o en lata; la app calcula el costo
  semanal con el formato más barato de la última lectura (p. ej. jugo en polvo $420, zero 3 L $801, latas $4.655 a la
  semana) y lo descuenta del presupuesto antes de armar el plan.
- Supermercado: cada producto muestra el precio del mismo producto (código de barras) en la otra tienda.
- Lector de supermercados: "1.3 kg" se leía como 13 kg (carnes al vacío); corregido para la próxima lectura semanal.

## 2026-12-03
- Memoria del proyecto (CLAUDE.md, docs/) y MASTER_SPEC.md.
- App v1.4 subida, respaldada y auditada (docs/AUDITORIA.md).
- Perfil por defecto neutralizado en el HTML.
- Fase 1: `db/schema.sql`, `scripts/build_db.py`, 38 fotos extraídas a `data/images/recetas/`, 13 pruebas.
- App publicada en Cloudflare (Workers, despliegue automático desde GitHub).
- Fase 2: importador USDA (scripts/import_usda.py): +1.107 alimentos, +534.184 valores, 461 nutrientes.
- Precios ODEPA automatizados (importador, exportador a la app, workflow semanal). Revisión robots.txt de supermercados.
- Traductor USDA→español (893 completos, 214 parciales) y 14.554 medidas caseras en español.
- App conectada a la base: `app/datos/catalogo.json` (13.097 alimentos) y sección "Todos los nutrientes" que carga
  por partes `app/datos/nutrientes/` (scripts/export_app_catalogo.py). Marca "traducción parcial" en el buscador.
- Supermercado online: catálogo completo de Jumbo y Santa Isabel (32.292 productos), actualización semanal.
- Revisión de términos de Jumbo, Santa Isabel y Tottus (docs/SOURCES.md).
- Nueva pantalla "Boleta": precios pagados desde el texto de la boleta, con revisión antes de guardar.
- Fichas de producto Jumbo/Santa Isabel: código de barras y tabla nutricional de la etiqueta (lectura nocturna por
  tandas); la app las muestra y permite agregar el producto con su etiqueta a "mis alimentos". Enlace exacto por código.
- Supermercado: 3.239 productos enlazados con su nutrición (etiqueta o alimento genérico aprox.); filtro "Solo con
  nutrición", orden "Más proteína por $", "Agregar a mis alimentos". Tamaño de packs corregido; precio por kilo dudoso marcado.
- Corregido: un nutriente sin dato ya no se suma como 0. Totales marcados "≥" y fichas con "sin dato".

## 2026-12-04 (Fase 3)
- Navegación del spec: Inicio · Mi semana · Recetas · Compras · Despensa · Mi perfil; menú secundario en Mi perfil.
- Bienvenida "una pregunta por pantalla" con progreso, Atrás, Omitir, ✕ (terminar después) y resumen editable.
- Despensa (manual) y pantalla de Inicio. Comida "Once" y 28 artefactos de cocina. Reserva del presupuesto configurable.
- Estilo visual: tarjetas de receta con foto, buscador y orden; recetario en tarjetas; modo claro/oscuro; transiciones.
- Planificador automático de la semana (5 modos), "cambiar esta receta" con sugerencias, 📌 fijar, ♻ sobras,
  filtro "Compatibles conmigo" en Recetas y precio online de referencia (mediana Jumbo/Santa Isabel).
- Corregido: la nutrición del día en Mi semana se calcula por persona (antes sumaba todo el hogar).
- Compras por pasillo con total vs presupuesto; no pide lo que ya está en la despensa; "Comprado" lo pasa a la despensa;
  en la receta, "Descontar los ingredientes de mi despensa".
- ❤️ Favoritas (filtro y preferencia leve en el planificador) y "¿Qué puedo cocinar con lo que tengo?" en Despensa.
- Pruebas automáticas en GitHub en cada cambio (workflow "Pruebas").
- Recetario 3.1: 94 recetas propias nuevas (32 almuerzos, 27 cenas, 15 desayunos, 14 colaciones, 6 post-entreno;
  chilenas y caseras), redactadas con ayuda de IA y marcadas "📝 Propuesta, pendiente de revisión" (§16), con botón
  "La cociné y está bien" y filtro "Propuestas". Total: 160 recetas. Script `scripts/agrega_recetas_propias.py`.
- Corregido: la berenjena estaba en la categoría "Huevos" (el filtro vegano la descartaba); ahora es "Verduras".
- Ficha de receta completa: dificultad, equipamiento y alérgenos deducidos; categorías en el recetario; modo cocina
  paso a paso (pantalla encendida) con temporizador cuando un paso dice "N minutos"; compartir receta.
- Estadísticas (Mi semana → Estadísticas): calorías por día vs meta, promedios, fibra, sodio (OMS), reparto de macros,
  verduras y frutas (OMS 400 g), legumbres y pescado (Guías Alimentarias de Chile), vitaminas y minerales vs Valor
  Diario (FDA, orientativo), alimentos más usados, costo, proteína y calorías por cada $1.000, gas y luz estimados.
- Libros de recetas propios (crear, renombrar, borrar, agregar recetas) y filtro por libro.
- Bienvenida completa (16 pantallas): tipo de comida (vibe), objetivo, no me gusta, qué hay en casa y organización;
  avisa incompatibilidades y al terminar arma la semana.
- Costo de cocinar con gas y luz (§30): tarifa, precio del gas y potencias los escribe la persona; estimación por receta
  y por semana. Nada inventado: si falta un dato, no se calcula.
- Planificador: aprovecha ingredientes entre recetas (menos productos distintos que comprar).
- Recetario 3.2: 69 recetas propias más (163 propuestas en total, 229 recetas). Marcadas pendientes de revisión.
- Panel "Estado de los datos" (Mi perfil): catálogo por fuente, fechas de precios, recetario y datos del equipo.
- Logros y racha en Inicio (solo con acciones reales de la persona).
- Compras: compartir la lista (menú del teléfono o copiar) e imprimir.
- ¿Qué puedo cocinar?: grupos "tengo todo / falta 1 / faltan 2–3 / compra adicional" y orden por costo extra,
  vencimiento, tiempo o proteína.
- Recetario: categorías económicas (tercio más barato por porción), sopas y cremas, ensaladas, pescados, legumbres,
  5 ingredientes o menos, sin cocción e internacionales; la ficha muestra el estilo de cocina.
- Recetario 3.3: 51 recetas propias más (peruanas, mexicanas, árabes, italianas, asiáticas, indias, mediterráneas y
  chilenas): 280 recetas, 214 propuestas pendientes de revisión. Se descartaron 20 borradores por parecerse a recetas existentes.
- Recetario 3.4: 33 recetas propias más (legumbres, pescados, sopas, onces e internacionales): 313 recetas, 247
  propuestas pendientes de revisión. Se descartaron 12 borradores por parecerse a recetas existentes.
- Pegar una receta desde texto (§32): reconoce nombre, porciones, ingredientes (g, kg, ml, taza, cucharada, unidades)
  y pasos; lo dudoso queda marcado "aprox." o "sin gramos" y se revisa en el editor antes de guardar.
- Valoración con estrellas (el plan propone menos las de 1–2 y más las de 4–5) y categoría "⭐ 4 o más".
- Sustituir un ingrediente (§31): opciones del mismo tipo compatibles con alergias, estilo y rechazos, con diferencia
  de costo y proteína; queda registro del cambio.
- Presupuesto (Mi semana → Presupuesto): máximo, reserva, costo del plan, gastos reales (totales de boletas o
  anotados a mano), gasto por semana y equivalencias diaria/quincenal/mensual.
- Despensa: lugar (despensa, refrigerador, congelador), fecha de apertura y compra, precio y tienda.
- Semanas guardadas: guardar la semana con nombre y volver a usarla.
- Compras: elegir tienda por producto o "todo en una tienda"; desglose "pagas hoy (envases completos) / se usa esta
  semana / queda en tu despensa".
- Planificador: considera el costo de envases completos. Medido con 280 recetas: lo que se paga en caja bajó de
  $123.561 a $95.604 (equilibrado) y de $118.024 a $83.152 (económico), con la misma proteína y dentro del presupuesto.
- Estado de los datos: exportar precios, registro, despensa, alimentos y recetas a CSV (Excel/Sheets, separador ";").
- Estadísticas: evolución de los últimos 30 días registrados.
- Compras: agregar productos a mano ("Otros productos", también sin plan) y quitar un producto de la lista
  (se puede volver a poner); salen en el texto para compartir.
- Ficha de receta: "Cómo guardar las sobras" (regla general del USDA).
- Compras → "¿Dónde comprar?": productos de Jumbo y Santa Isabel enlazados al alimento, con marca, precio,
  precio por kilo/litro y enlace (en una lista de prueba: 22 de 38 ítems tienen productos enlazados).
- Pruebas: 25 (nueva: lector de recetas pegadas y temporizador).
- Sincronizar entre equipos (Mi perfil → Sincronizar): código de sincronización sin correo, datos cifrados en el
  teléfono, Worker de Cloudflare + D1 (plan gratuito). Probado con dos navegadores y una base local. Prueba nueva del Worker (26 pruebas).
- Precios: 11 reglas nuevas en data/mappings/super_genericos.csv (canela molida, marraqueta, tortilla de trigo, vinagre de
  manzana, puré/passata de tomate, pan pita integral, aceitunas negras/Azapa, jamón de pierna, mostaza, harina de maíz/polenta,
  huesillos). Ingredientes de recetas sin precio: 12 → 1 (betarraga: se vende por unidad y el alimento no tiene peso por unidad).
  Productos enlazados con nutrición: 3.271 → 4.319 (incluye códigos de barras de las fichas nocturnas).
- Compras: mensaje cuando la compra supera el presupuesto por envases completos (despensa vacía / primera compra):
  lo que sobra queda en Despensa y el plan lo usa primero; opción de comprar suelto en feria, verdulería o almacén.
- "Lo bueno de hoy" (Inicio) y "Lo bueno de esta receta": qué vitaminas y minerales aporta cada alimento (% del Valor
  Diario FDA), para qué sirven (NIH) y consejos de combinación. Sin dato no se muestra. Prueba nueva (27 pruebas).
- Despensa: cuánto dura cada alimento en refrigerador y congelador (tabla oficial FDA, 46 filas), "consumir antes del"
  desde la fecha de apertura o compra, aviso si pasó el plazo o si un perecible está fuera del refrigerador. Prueba nueva (28).
- Recetario 3.5: +14 recetas propias (data/recetas/propias5.py; propuestas pendientes de revisión) → 327 en total.
- Recetario 3.6: +173 recetas propias (data/recetas/propias6.py y propias7.py; propuestas pendientes de revisión) → 500 en total
  (76 desayunos, 76 colaciones, 34 post-entrenamiento, 127 almuerzos, 121 cenas). Se descartaron 13 borradores con nombre igual
  o muy parecido a recetas existentes. "esparrago" ahora apunta a fdc:168389 (Espárragos, crudo), el mismo alimento que usan
  los productos de supermercado, para que tenga precio. Solo las 2 recetas con betarraga quedan sin precio (se vende por unidad).
- Recetario 4.0: +500 recetas fitness (data/recetas/fitness.py, cocina "fitness") → 1.000 en total. Se arman combinando piezas
  escritas a mano: 37 preparaciones de proteína magra (estilos chileno, peruano, mexicano, argentino) × acompañamientos,
  bowls latinos, ensaladas proteicas, wraps/tacos, sopas con proteína, desayunos (omelettes de claras, panqueques y avena
  proteica, batidos sin suplementos), colaciones y post-entreno. Propuestas pendientes de revisión.
- Nuevo scripts/tabla_nutricional_recetas.py: tabla nutricional por porción (kcal, proteína, carbohidratos, grasa, fibra,
  sodio y % de calorías desde proteína) calculada desde el catálogo; genera data/recetas/tabla_nutricional_fitness.csv
  y data/recetas/tabla_nutricional_recetas.csv. Nutriente desconocido = celda vacía, nunca 0.
- Recetario 4.1: +500 recetas fitness (data/recetas/fitness2.py) → 1.000 fitness y 1.500 en total. Piezas nuevas: 25
  preparaciones (pollo a la naranja, cerdo saltado, posta a la jardinera, camarones a la criolla, huevos a la ranchera…),
  10 acompañamientos, salteados al wok, pastas/cuscús/quínoa, ceviches peruanos, guisos fit (lentejas, porotos, garbanzos,
  estofados, tomaticán, rellenos), bandejas al horno, frittatas, brochetas, desayunos (revueltos, smoothie bowls, avena
  nocturna, wraps, crepes de avena y claras), colaciones y post-entreno. Verificado en navegador: las 1.000 fitness tienen
  precio y calorías.
  Se descartaron 16 borradores por repetir platos que ya estaban (charquicán, cazuela, pollo arvejado, etc.).
