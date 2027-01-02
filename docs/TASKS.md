# Tareas

Estados: Pendiente · En ejecución · Parcialmente implementado · Implementado sin verificar ·
Implementado y probado · Bloqueado · Requiere autorización

## Fase 0 — Memoria, auditoría y respaldo
| # | Tarea | Estado | Depende de |
|---|-------|--------|-----------|
| 0.1 | Crear CLAUDE.md y docs/ | Implementado sin verificar | — |
| 0.2 | Guardar prompt maestro en docs/MASTER_SPEC.md | Implementado sin verificar (transcrito del chat; original cortado al final) | — |
| 0.3 | Subir aplicación HTML existente a app/ | Implementado y probado | — |
| 0.4 | Respaldo del HTML original en backups/ | Implementado y probado | 0.3 |
| 0.5 | Auditoría: contar registros (docs/AUDITORIA.md) | Implementado y probado | 0.3 |
| 0.6 | Clasificar datos reales / simulados / incompletos | Implementado y probado | 0.5 |
| 0.7 | Matriz de cumplimiento app vs especificación | Implementado sin verificar | 0.5 |
| 0.9 | Perfil por defecto con datos personales → valores neutros | Implementado y probado | — |
| 0.8 | Instalar Claude GitHub App con permiso de escritura (para push) | Implementado y probado | — |

## Fase 1 — Arquitectura y base de datos
| 1.1 | Extraer datos del HTML a SQLite con script (scripts/build_db.py) | Implementado y probado | 0.5 |
| 1.2 | Esquema inicial (db/schema.sql, docs/DATA_SCHEMA.md) | Implementado y probado | 0.5 |
| 1.4 | Corregir bug: nutriente desconocido sumado como 0 en la app | Implementado y probado | — |
| 1.5 | API de lectura (Worker + D1) con búsqueda paginada | Pendiente | 1.3 |
| 1.6 | Pruebas automáticas en GitHub Actions | Implementado (2026-12-04, workflow "Pruebas" en cada push) | — |
| 1.3 | Cuenta Cloudflare + D1 (requiere autorización del propietario) | Requiere autorización | 1.2 |

## Fase 2 — Recopilación de datos (piloto)
| 2.1 | Importador USDA FoodData Central (SR Legacy + Foundation) | Implementado y probado | 1.2 |
| 2.1b | Traducir 1.107 alimentos USDA nuevos y porciones (scripts/translate_usda.py) | Implementado y probado (214 parciales por revisar) | 2.1 |
| 2.1c | Exportar base a la app por partes (catalogo.json + nutrientes/NN.json) y mostrar "Todos los nutrientes" | Implementado y probado | 2.1 |
| 2.2 | Importador Open Food Facts filtrado a Chile | Pendiente | 1.2 |
| 2.3 | Investigar fuentes chilenas (INTA, BDNAC) y licencias | Pendiente | — |
| 2.4 | Líder: robots.txt prohíbe productos/categorías → no automatizar; vías alternativas | Bloqueado (fuente) | — |
| 2.5 | Importador ODEPA + exportación a la app + GitHub Actions semanal | Implementado y probado (ejecución manual OK) | 1.2 |
| 2.6 | Revisar términos de Jumbo, Santa Isabel, Tottus | Implementado (Tottus: no; Jumbo/Santa Isabel: posible con condiciones) | — |
| 2.6b | Lector semanal del catálogo completo Jumbo/Santa Isabel + vista "Supermercado online" | Implementado y probado (autorizado 2026-12-03; workflow semanal sin ejecutar aún en GitHub) | 2.6 |
| 2.6c | Enlazar productos del supermercado con alimentos del catálogo (nutrición automática) | Implementado y probado (3.239 de 19.296 productos de alimentos; ampliar reglas en data/mappings/super_genericos.csv) | 2.6b |
| 2.6d | Fichas de producto: código de barras + tabla nutricional de la etiqueta (lectura por tandas nocturnas) | En ejecución (pedido 2026-12-04; ~18 h de lectura en total) | 2.6b |
| 2.7 | Ingreso de precios por boleta/CSV para cadenas sin acceso automatizado | Implementado y probado (boleta: texto pegado vía "Texto en vivo"; OCR propio pendiente) | — |

## Fase 3 — Experiencia estilo NeatEat (diseño original; MASTER_SPEC §19, §20, §34)
| # | Tarea | Estado | Depende de |
|---|-------|--------|-----------|
| 3.1 | Navegación del spec: Inicio · Mi semana · Recetas · Compras · Despensa · Mi perfil (Alimentos y Supermercado pasan a menú secundario, sin perder funciones) | Hecho 2026-12-04 (Despensa manual: nombre, cantidad, unidad, vencimiento) | — |
| 3.2 | Bienvenida "una pregunta por pantalla" (8 pasos §20: supermercado, personas, comidas, días, días de cocina, equipamiento, estilo, tiempo) con barra de progreso, autoguardado y omitir | Hecho 2026-12-04 (11 pantallas: + alergias, presupuesto/reserva y resumen editable; las respuestas aún no filtran recetas → 4.x) | 3.1 |
| 3.3 | Estilo visual: tarjetas de receta con foto, iconos, tipografía, modo claro/oscuro, transiciones suaves | Hecho 2026-12-04 (fotos solo las ya autorizadas del recetario; 28 de 66 recetas sin foto muestran ícono) | 3.1 |
| 3.4 | Mi semana: plan por día y comida con costo y nutrición, "cambiar esta receta" | Hecho 2026-12-04 (sugerencias compatibles, 📌 fijar, ♻ sobras) | 3.2, 4.1 |
| 3.5 | Compras: lista automática desde el plan, agrupada por pasillo, con precio Jumbo/Santa Isabel/ODEPA y total vs presupuesto | Hecho 2026-12-04 (descuenta lo que hay en casa) | 3.4, 2.6c |
| 3.6 | Despensa: lo comprado pasa al inventario; cocinar descuenta lo usado | Hecho 2026-12-04 (descuenta primero lo que vence antes) | 3.5 |
| 3.7 | Indicadores: proteína, fibra y calorías por $1.000; costo por porción | Hecho 2026-12-04 (Estadísticas: proteína y calorías por $1.000; costo por persona al día; costo por porción en cada receta) | 2.6d |

## Fase 4 — Motor de planificación (MASTER_SPEC §21)
| # | Tarea | Estado | Depende de |
|---|-------|--------|-----------|
| 4.1 | Planificador en la app: filtra alergias/estilo/rechazos/equipamiento, búsqueda local con semilla fija (presupuesto, calorías, proteína, fibra, tiempo, variedad, despensa), 5 modos, sobras en días sin cocina, porciones ajustadas a la meta | Implementado y probado (prueba Node + navegador; < 0,1 s con 66 recetas) | 3.2 |
| 4.2 | Precio online de referencia por alimento (mediana Jumbo/Santa Isabel de productos enlazados) | Implementado y probado | 2.6c |
| 4.3 | Equipamiento y alérgenos declarados en cada receta (hoy se deducen de nombres y pasos) | Parcial: se deducen y se muestran en la ficha; falta declararlos y revisarlos receta por receta | recetario |
| 4.4 | Motor en servidor para miles de recetas (D1) | Requiere autorización | 1.3 |
| 4.5 | Aprovechamiento de ingredientes entre recetas (§22) | Hecho 2026-12-04 (puntaje por ingredientes compartidos; condimentos y despensa no cuentan) | 4.1 |
| 4.6 | Bienvenida completa (§20: vibe, objetivo, no me gusta, en casa, organización) que termina armando la semana | Hecho 2026-12-04 (16 pantallas; falta pantalla de progreso detallado) | 3.2 |
| 4.7 | Costo de cocinar con gas y luz (§30) | Hecho 2026-12-04 (falta agua) | — |
| 4.8 | Estadísticas (§33): semana, registro, micronutrientes, más usados, indicadores por $ | Hecho 2026-12-04 (evolución de 30 días hecha; faltan vista anual y omega 3/6, que requieren exportar esos nutrientes al catálogo de la app) | 4.1 |
| 4.9 | Libros de recetas (§32) y panel "Estado de los datos" (§39, solo lectura) | Hecho 2026-12-04 (importar desde texto pegado y exportar CSV hechos; falta importar desde enlace y acciones en el panel) | — |
| 4.10 | Recetario hacia 500 recetas (§16) | Meta alcanzada: 1.500 (500 generales + 1.000 fitness; 1.434 propuestas pendientes de revisión) | — |
| 4.11 | Cuentas y sincronización (§41), base D1 (§35) | Hecho 2026-12-04: código de sincronización + cifrado + Worker + D1 (autorizado; base creada al publicar). Falta borrar cuenta desde la app | 1.3 |
| 4.12 | §48 Reparto por comida + regla anti-inflado + rol de receta | **Parte hecha 2026-12-07** (publicado): reparto de calorías por comida (almuerzo 40 % con su ensalada), castigo a comidas chicas agrandadas y proteína mínima del almuerzo 0,4 g/kg. Falta: tope ×1,25 con complemento y roles | — |
| 4.13 | §48 Índice de saciedad estimado (ISE) + importar agua (g/100 g) de USDA + peso final de sopas | Pendiente | 4.12 |
| 4.14 | §48 Piso de proteína (1,2 g/kg) y proteína por comida; fuentes ordenadas por $ cada 10 g | Pendiente | 4.12 |
| 4.15 | §48 Holgura del presupuesto (P1000 / canasta base) con mensaje y prioridades | Pendiente | 4.12 |
| 4.16 | §48 "¿Quedaste con hambre?" en el registro + botón "Hazlo más contundente" | Pendiente | 4.13 |
| 4.17 | §49 Estructura obligatoria: almuerzo = fondo + ensalada; roles de receta; 40+ ensaladas de acompañamiento | **Hecho 2026-12-07** (publicado): comida "Ensalada" junto al almuerzo, 46 ensaladas (momento `ensalada`, 20 cocidas/tibias), no se agrega si el fondo ya trae ensalada; migración para usuarios existentes | 4.12 |
| 4.18 | §49.2 Cuestionario "¿Cómo quieres organizar tu semana?" (cena/once, sopa, postre, variedad, meal prep) | **Parte hecha 2026-12-07**: en "Armar mi semana": cena completa/once/liviana, ensalada sí/no, sopa de entrada y postre (no/algunos días/todos), cocinar todos los días o día por medio; 14 postres nuevos. Falta: patrones de 5 comidas, entrenamiento, suplementos, dónde compras | 4.17 |
| 4.19 | §49.4 Meta de proteína semanal y metas por situación (déficit + fuerza) | **Hecho 2026-12-07**: meta semanal (un día puede quedar 15 % abajo), meta por objetivo y fuerza (pregunta nueva en Mi perfil), peso de referencia con IMC ≥ 30, "Proteína de la semana" en el resumen del plan | 4.14 |
| 4.20 | §49.5 Modo presupuesto bajo: CBA oficial (import mensual), niveles, listado de rescate, ayuda pública | Parte hecha 2026-12-07: listado de rescate en Mi semana con precios de supermercado (falta CBA, niveles, feria y ayuda pública) | 4.15 |
| 4.21 | §50.1 Bebestibles: pregunta en el cuestionario, línea en compras y presupuesto con el formato más barato por litro, ayudas de saciedad (gelatina sin azúcar, agua antes de comer) | **Parte hecha 2026-12-07**: pregunta "¿Qué tomas con el almuerzo?" (agua, jugo en polvo, zero en botella, zero en lata) en Armar mi semana; costo semanal con el formato más barato real, descontado del objetivo y mostrado en el resumen. Falta: línea en Compras, ayudas de saciedad (gelatina, agua antes de comer) | 4.18 |
| 4.22 | §50.2 Usar la etiqueta del producto de supermercado como alimento en el planificador y en el listado de rescate | Pendiente | 4.14 |
| 4.23 | §50.3 Comparar el mismo producto entre Jumbo y Santa Isabel (EAN) y la lista completa por tienda | **Hecho 2026-12-07**: en Supermercado cada producto muestra su precio en la otra tienda (mismo código de barras); la lista por tienda ya existía en Compras | — |
| 4.24 | §50.3 (en pausa, ver 4.30) SERNAC: revisar metodología/datos del Cotizador de alimentos; si no hay descarga, solicitud por Ley de Transparencia (la presenta el propietario) | Pendiente (propietario) | — |
| 4.25 | §50.4 Precios diarios de alimentos y bebidas + historial de precios | **Parte hecha** (2026-12-10): lectura diaria Jumbo + Santa Isabel con historial (data/supermercados/historial/); lectura diaria de Unimarc y Alvi (data/supermercados/smu/). Falta: mostrar Unimarc y Alvi en la app (unir por EAN), historial de SMU, gráfico de precios, Mayorista 10 / Acuenta (términos no encontrados) | — |
| 4.26 | Cuentas de prueba, administrador y sugerencias (pedido del propietario) | **Hecho 2026-12-10** (worker/acceso.js); falta que el propietario cree su cuenta en /ingresar | — |
| 4.27 | Deporte: calorías por actividad, rutina, déficit y proteína (pedido del propietario) | **Hecho 2026-12-10** | — |
| 4.28 | Escribir lo que comí (texto o dictado) | **Hecho 2026-12-10** | — |
| 4.29 | Lector de ofertas de Super10 (ex Mayorista 10) | Pendiente | 4.25 |
| 4.30 | SERNAC por Transparencia y cartas a Líder/Tottus/Cugat | **Descartado por ahora** (decisión del propietario 2026-12-10) | — |
| 4.31 | Dictado por voz en cuadros de texto (comida, receta, sugerencias) | Hecho | tests/test_db.py::test_app_comida_por_texto + prueba en navegador con reconocimiento simulado |
| 4.32 | Diseño 1: Inicio con anillos, mensaje del día y gasto de hoy; calendario en Mi semana; íconos en Despensa | Hecho | tests/test_db.py::test_app_inicio_anillos_e_iconos + capturas iPhone |
| 4.33 | Compras: envase real en vez de "1 kg" de referencia | Hecho | prueba en navegador: $156.918 → $63.572 con plan de $30.000 |
| 4.34 | Diseño 2: Compras estilo videojuego/píxel con indicadores (proteína comprada, sobrantes para la próxima semana) | Pendiente: ejemplo del propietario | — |
| 4.35 | §51.4 Fotos de recetas realistas y fijas (primera versión; reemplazada por 4.41) | Hecho | tests/test_worker.py::test_fotos_diarias_y_aprobacion |
| 4.36 | §51.1 Estilo pixel en toda la app (tipografía, bordes, botones, luego escenas) | Pendiente | — |
| 4.37 | §51.1 Íconos pixelados propios (estilo bloques) | Pendiente | — |
| 4.38 | §51.2 Personaje pixel personalizable que evoluciona con hábitos (decisión pendiente: cómo se ve el descuido) | Pendiente | — |
| 4.39 | §51.5 Deporte: kg/series/repeticiones + calculadora 1RM | Pendiente | — |
| 4.40 | §51.5 Registro de hidratación | Pendiente | — |
| 4.41 | §51.4 Fotos: todo lo del nombre visible y separado, 3 opciones, revisor automático, cada 10 min hasta el tramo gratis | Hecho (probado con IA simulada; falta ver resultados reales en el sitio) | tests/test_worker.py::test_fotos_diarias_y_aprobacion |
| 4.42 | §51.4 Fotos REALES por las características de la receta (Pexels/Pixabay con clave, Openverse, Commons) + revisor ordena las 3 mejores; IA apagada | Hecho (probado con bancos simulados; falta clave de Pexels del propietario y ver resultados reales) | tests/test_worker.py::test_fotos_diarias_y_aprobacion |
| 4.43 | §53 Ficha visual por receta (worker/ficha.js) + detalle de recetas para el Worker | Hecho | tests/test_worker.py::test_fotos_ia_piloto_con_ficha_visual |
| 4.44 | §53 Piloto IA: FLUX.2 klein + control de calidad 100 puntos, 3 intentos con correcciones, panel con modos/umbral/regenerar | Hecho (probado con IA simulada; falta ver el piloto real en el sitio) | tests/test_worker.py::test_fotos_ia_piloto_con_ficha_visual |
| 4.45 | §53 Revisar el piloto (20 recetas) con el propietario y ajustar reglas/umbral | Pendiente | — |
| 4.46 | §53 Pasar a "IA en todas" (gratis ~30/día) o pagado con presupuesto autorizado | Pendiente (requiere decisión del propietario) | — |
| 4.47 | §53 Variantes WebP, base numérica de propiedades con fuentes, investigación de recetas complejas, imágenes de referencia | Pendiente | — |
| 4.48 | §53.5 Prompts del propietario en la IA + subir fotos hechas en ChatGPT + 10 fotos de ejemplo fijas | Hecho | tests/test_worker.py::test_fotos_ia_piloto_con_ficha_visual |
| 4.49 | §53.5 Subir fotos de ChatGPT para el resto de las recetas (propietario) | Pendiente (lo hace el propietario) | — |
| 4.50 | §53.6 Quitar todas las fotos que no son del propietario (recetario + limpieza única en D1) | Hecho | tests/test_worker.py::test_fotos_ia_piloto_con_ficha_visual |
| 4.51 | §54 Dictado libre: comidas por hora, gramos solo si se dicen, calorías dichas por el usuario, compras → precio pagado, planes | Hecho (probado con IA simulada y en iPhone simulado; falta probar en el sitio) | tests/test_worker.py::test_dictado_libre_de_comidas_y_compras |
| 4.52 | §54 Sugerir momentos para hacer ejercicio según las comidas registradas | Pendiente | — |
| 4.53 | §54 Alimentos propios desde la etiqueta (tallarines extra proteína, chilenito) y compras → despensa | Pendiente | — |
| 4.54 | §55 Botón "Menú más barato que cumpla mis metas" (símplex con precios online sin tarjeta) | Hecho | tests/test_db.py::test_app_menu_mas_barato |
| 4.55 | §55.4 Precio por kilo de Jumbo venía con precio de tarjeta → precio normal | Hecho | tests/test_db.py::test_app_menu_mas_barato |
| 4.56 | Enlaces malos: código de barras con ficha de Open Food Facts que no cuadra (agua Aquarius → "Pera" 457 kcal) y legumbres/pasta "drenado" enlazadas a secas | Hecho | tests/test_db.py::test_supermarket_matching_links_without_guessing |
| 4.57 | §55 Pasar el menú barato a la semana y a la lista de compras; mínimos por alimento (p. ej. "quiero huevos") | **Hecho 2026-12-21** (§72) | — |
| 4.58 | §53 Piloto IA sin fotos: errores guardados y visibles, respaldo FLUX.1 schnell, cola sin recetas vacías | Hecho (probado con IA simulada; falta ver el mensaje real en el sitio) | tests/test_worker.py::test_fotos_ia_piloto_con_ficha_visual |
| 4.59 | §56 Modo OpenAI automático (de pago, apagado): clave en Cloudflare + modo + tope US$; 1 imagen por receta con el prompt del propietario | Hecho (probado con OpenAI simulado; falta que el propietario ponga su clave y autorice el gasto) | tests/test_worker.py::test_fotos_ia_piloto_con_ficha_visual |
| 4.60 | §57 Fotos de ChatGPT por tandas: Excel con mensaje y nombre de archivo, importador de .zip, hoja de contacto y flujo automático desde data/fotos/entrada/ | Hecho (probado con zip de prueba; falta la primera tanda real) | tests/test_db.py::test_importa_fotos_del_propietario, test_excel_prompts_fotos |
| 4.61 | Estudio de diseño y marketing (docs/ESTUDIO_DISENO_MARKETING.md) | Hecho | — |
| 4.62 | Estudio A1: Recetas como vitrina de fotos (cuadrícula, filtros en chips, $ y proteína por porción) | Hecho 2026-12-14 (MASTER_SPEC §58) | 4.61 |
| 4.63 | Estudio A2: bienvenida de 3–4 preguntas y semana armada al terminar; el resto se pregunta después | Hecho 2026-12-14 (MASTER_SPEC §59) | tests/test_db.py::test_app_bienvenida_corta |
| 4.64 | Estudio A3–A5: tono sin culpa (sin rojo), quitar "Solo en este equipo" de los títulos, botones ≥ 44 px | Hecho 2026-12-14 (MASTER_SPEC §60) | tests/test_db.py::test_app_tono_y_botones |
| 4.65 | Estudio B6–B10: sellos ALTO EN y nota simple, ahorro como cifra estrella, modo tienda, instalar como app, compartir menú como imagen | Instalar como app hecho (§66); sellos ALTO EN y nota simple hechos (§71); resto pendiente | 4.61 |
| 4.66 | Estudio de eficiencia, tipografía y color (docs/ESTUDIO_EFICIENCIA_VISUAL.md) + auditoría automática (scripts/auditoria_app.mjs, flujo semanal) + programa autónomo (docs/PLAN_AUTONOMO.md) | Hecho 2026-12-14 (contraste 0 fallas, letra < 11 px: 0) | 4.61 |
| 4.67 | Estudio visual T1–T2, C2–C4: escala de 7 tamaños de letra, números tabulares, prefers-contrast, revisar verde/rojo | T1–T2 hecho 2026-12-14 (MASTER_SPEC §61); C2–C4 pendiente | tests/test_db.py::test_app_escala_de_letra |
| 4.69 | Ficha de receta con foto grande (ampliable) y abajo macros, ingredientes y preparación (pedido "como en NeatEat") | Hecho 2026-12-14 (MASTER_SPEC §62) | tests/test_db.py::test_app_ficha_receta |
| 4.70 | Dictar la despensa, colación de proteína automática, vista Diario/Semanal con costo por comida y costo en caja (despensa = $0) | Hecho 2026-12-21 (MASTER_SPEC §67) | tests/test_db.py::test_dictar_despensa, test_colacion_de_proteina_y_costo_en_caja |
| 4.72 | Fotos del propietario: N° 189–1019 (786) | Hecho 2026-12-21 (MASTER_SPEC §68) + lote 820–859 + N° 1020–1459 (440, §74) + N° 1460–1559 (98, §75): 1.560 de 1.560 | tests/test_db.py::test_detalle_recetas_con_nombres_de_ingredientes |
| 4.73 | Lista exacta de recetas sin foto (N°, ID, nombre) para ChatGPT, al día tras cada importación | Hecho 2026-12-21 (MASTER_SPEC §69) | tests/test_db.py::test_lista_de_fotos_faltantes_al_dia |
| 4.74 | Reemplazar las 820 fotos de menos de 700 px por su original más grande (si ChatGPT lo tiene) | Pendiente (propietario) | 4.73 |
| 4.71 | Descontar las claras de las recetas desde los huevos enteros de la despensa | Hecho 2026-12-21 (MASTER_SPEC §70) | tests/test_db.py::test_claras_desde_huevos_de_la_despensa |
| 4.68 | Estudio visual E1–E3: precios compactos para la vitrina, miniaturas 480 px, catálogo fuera del HTML | Hecho (E2 §63, E3 §64, E1 §66) | 4.66 |
| — | *Nota QA fase 2: las filas 4.70–4.84 que siguen vienen del piloto (PR #2) y repiten números de main (4.70–4.74); se citan como «piloto 4.xx».* | — | — |
| 4.70 | Piloto IA-QA (issue #1): perfiles ficticios A–L, prueba de punta a punta e informe qa/pilot-qa-perfiles.md | Implementado y probado (rama pilot/qa-perfiles, PR borrador; sin merge) | — |
| 4.71 | QA H-1/H-5: modo seguro (menor de 18 o edad sin dato/inválida): sin déficit/superávit, sin metas manuales, sin peso objetivo, metas ocultas en Perfil, bienvenida, Inicio, Mi semana, receta y Deporte | Implementado y probado (test_qa_perfiles.py + flujo por interfaz) | 4.70 |
| 4.72 | QA H-2: "no me gusta" pescado/mariscos excluye todas las especies | Implementado y probado (test_qa_perfiles.py) | 4.70 |
| 4.73 | QA H-3: avisar cuando el plan no alcanza las calorías con ese presupuesto (como el aviso de proteína) | Implementado y probado (2026-12-17, aviso si la semana cubre < 90 % de las kcal) | 4.70 |
| 4.74 | QA H-4: primera compra con envases completos sobre el máximo en 12 de 12 perfiles; limitar por caja + reserva (§23/§27) | Implementado y probado (autorizado 2026-12-17; caja en el planificador y en el resumen; 0 de 12 perfiles caben sin despensa) | 4.70 |
| 4.75 | QA H-5: con edad < 18 ocultar "Bajar de peso" y "Peso objetivo" | Implementado y probado (dentro de 4.71) | 4.71 |
| 4.76 | QA H-6: EAN casi ausente en Unimarc/Alvi; 27 EAN con formatos distintos | Corregido 2026-12-17: el lector sí los trae; `anexar_etiquetas` los borraba. Ahora Unimarc 7.158/7.177 y Alvi 3.069/3.069; 7.809 EAN en 2+ cadenas. Los formatos distintos siguen sin unirse automáticamente | — |
| 4.77 | QA H-7: registrar en SOURCES.md el método de los 68 precios Líder (super.json, 2026-12-03) o dejar de usarlos | Revisado 2026-12-17: origen rastreado (archivo original del propietario, consulta manual), registrado en SOURCES y texto de bienvenida corregido. Decisión del propietario (2026-12-17): se mantienen como referencia antigua con su fecha. Hecho | — |
| 4.78 | QA: modo seguro también en Estadísticas, "menú más barato" y macros de la ficha del recetario | Implementado y probado (Estadísticas, barras de Hoy, menú más barato y macros de la ficha) | 4.71 |
| 4.79 | QA ronda 2 (P0): modo seguro independiente de la biometría también en el motor (planificaSemana, factorDia, cambio de receta) con porciones generales no personalizadas; sin hábitos restrictivos guardados; texto de "Armar semana" sin "calorías y proteínas" para menores | Implementado y probado (autorizado 2026-12-17; prueba de independencia de la biometría) | 4.71 |
| 4.80 | QA ronda 2 (P1): confirmación de presupuesto en la app por caja + reserva; costo con precios faltantes = "no confirmado"; mostrar inviabilidad con alternativas | Implementado y probado (autorizado 2026-12-17; pastillas sobre el máximo / no confirmado / usa la reserva / dentro) | 4.74 |
| 4.81 | QA ronda 2 (P1): alergias más allá de coincidencias de texto: sustituciones, ingredientes sin información nunca "seguros", etiquetas y contaminación cruzada | Avance 2026-12-17: bulgur/espelta/kamut/farro = trigo; "puede contener" para salsa de soya (trigo) y embutidos (leche, soya, trigo) sin etiqueta; ingrediente desconocido ya no es seguro; sustitutos filtrados. Falta: alérgenos de la etiqueta de productos y trazas | 4.70 |
| 4.82 | QA ronda 2: bienvenida completa recorrida con clics para los 12 perfiles + accesibilidad (teclado, foco, etiquetas, contraste, lector de pantalla) | Hecho 2026-12-17: bienvenida completa solo con teclado para los 12 perfiles; ventanas como diálogo con nombre, foco adentro, Esc y foco de vuelta; etiquetas unidas a sus campos; foco no se pierde al redibujar; contraste revisado en 10 vistas. Falta prueba con lector de pantalla real | 4.70 |
| 4.83 | Vista "presupuesto": `ir("presupuesto")` lanza "Invalid time value" (ya en main; revisar si un usuario llega por los menús) | Corregido 2026-12-17: había dos funciones `lunesDe`; la de texto pasa a `lunesISO`. La vista abre y los gastos de la semana ya se suman (antes daban $0 también en la tarjeta de ahorro) | — |
| 4.84 | Las tiendas elegidas en la bienvenida ("Dónde compras") no filtran los precios: el plan usa la lista de Tiendas (Líder activa por defecto) | Hecho 2026-12-17 (autorizado por el propietario): filtra los precios de referencia de las tiendas que ofrece; sin elección no filtra; tus precios pagados nunca se filtran | — |
| 4.90 | QA fase 2: auditoría integral, 17 perfiles sintéticos, semana de 7 días, casos límite, pantallas, puntaje (docs/QA_FASE_2.md) | Hecho en la rama, sin publicar (MASTER_SPEC §73) | piloto 4.70 |
| 4.91 | QA2-02: piso general de 2.000 kcal en modo seguro (menores) | Reemplazado en QA fase 3 (el mandato prohíbe un piso universal; ver 4.99) | 4.90 |
| 4.92 | QA2-09: primera compra con envases completos sobre el máximo en los 17 perfiles (separar «compra de arranque») | Pendiente (decisión del propietario) | 4.90 |
| 4.93 | QA2-10: penalización de envases del piloto baja las calorías del plan frente a main (A −205, M −500 kcal/día) | Pendiente (decisión del propietario) | 4.90 |
| 4.94 | QA2-11: enlazar más productos de supermercado (19,4 %) e ingredientes del recetario (91 de 141) | Pendiente | 4.90 |
| 4.95 | QA2-15: revisar recetas propuestas (1.494), 71 con pasos de plantilla, 14 pasos con ingrediente ausente | Pendiente (sin cambios masivos) | 4.90 |
| 4.96 | QA2-16: sugerir «Colación» cuando la meta es alta o falta proteína | Pendiente | 4.90 |
| 4.97 | QA2-17: borrar cuenta y datos sincronizados (worker + app) | Pendiente (requiere autorización: toca producción) | 4.90 |
| 4.98 | QA2-18: costo del día en Mi semana con «≥» si falta un precio | Pendiente | 4.90 |
| 4.99 | QA fase 3 · P0: dinero, perfiles protegidos y estados del plan (docs/QA_FASE_3.md, matriz 34 casos) | Hecho en la rama qa/fase-3-p0 (24 PASS de 34; P0 23 de 25), sin publicar | 4.90 |
| 4.100 | QA3-01: presupuesto ajustado deja la semana en 65–74 % de la meta estimada (se avisa) | Hecho: decisión del propietario, la suficiencia manda (QA_FASE_3 §8) | 4.99 |
| 4.101 | QA3-02: restricciones y perfiles por persona del hogar (P06) | Pendiente (P1) | 4.99 |
| 4.102 | QA3-03: capacidad del congelador (P15) | Pendiente (P1) | 4.99 |
| 4.103 | QA3-04: vista mensual civil y plan por fecha con migración (C01–C04) | Pendiente (P1) | 4.99 |
| 4.104 | QA3-05: Workers Builds falla en todas las ramas que no son main (config = main) | Diagnosticado (QA_FASE_3 §8.4); falta database_id de D1 o desactivar builds de ramas (propietario) | 4.99 |
| 4.106 | QA fase 3 · 2.ª ronda: correcciones de la auditoría externa y matriz más estricta (260 comprobaciones) | Hecho en qa/fase-3-p0 (24 PASS; P0 23/25), sin publicar; espera 2.ª auditoría | 4.99 |
| 4.105 | QA3-06: Safari real y VoiceOver (C06) | Pendiente (prueba manual en iPhone) | 4.99 |
| 4.107 | QA fase 3 · 3.ª ronda: C1–C8 de la 2.ª auditoría independiente (motor financiero, versión del plan, suficiencia independiente, boletas, lotes, mes civil, hogar, accesibilidad) | Hecho en qa/fase-3-p0 (26 PASS; P0 25/25; ronda3 99/101), sin publicar; espera la 3.ª auditoría | 4.106 |
| 4.108 | Pruebas manuales: VoiceOver/Safari en iPhone, zoom del sistema iOS, sincronización real entre dos equipos contra D1 | Pendiente (propietario) | 4.107 |
| 4.109 | Menús individuales por integrante del hogar; vida útil abierta por producto para granel | Pendiente (P1) | 4.107 |
| 4.110 | QA fase 3 · 4.ª ronda: B1–B7 de la 3.ª auditoría (hogar, finanzas de alternativas, compromisos, sincronización v2, reservas/granel, comidas obligatorias, fechas contables, barra fija y letra grande) | Implementado y probado en qa/fase-3-p0 (ronda4 83/87 PASS, 3 NOT_RUN, 1 BLOCKED), sin publicar; espera 4.ª auditoría | 4.107 |
| 4.111 | Asignación de stock acumulada entre semanas en el PR #4 | Parcial: existe en el PR #5 (demandasPrevias); se integra al rebasar | 4.110 |
| 4.112 | Revisar uno a uno los demás textos compartidos (lista de compras) con las restricciones del hogar | Pendiente | 4.110 |
| 4.113 | QA fase 3 · 5.ª ronda: R4-01 … R4-19 de la 4.ª auditoría (sincronización GET/PUT y seguridad, boletas, pagos identificables, lotes, menús con compra real, porciones exactas, precios nulos, máximo semanal, fecha de Chile, accesibilidad) | Implementado y probado en qa/fase-3-p0 (ced9c81; ronda5 53/55 PASS, 1 NOT_RUN, 1 BLOCKED), sin publicar; espera 5.ª auditoría | 4.110 |
| 4.115 | QA fase 3 · 6.ª ronda: R5-01 … R5-19 de la 5.ª auditoría | Implementado y probado en qa/fase-3-p0 (6ea7441; ronda6 78/81 PASS, 0 FAIL, 1 NOT_RUN, 2 BLOCKED), sin publicar; espera 6.ª auditoría | 4.113 |
| 4.116 | Separación modular del HTML (docs/MODULOS.md, etapa 1: datos incrustados en app/datos/incrustados.js) | Hecho en la 7.ª ronda: HTML 786.827 bytes, quedan 1.310.325; SW-R7 9/9 | 4.115 |
| 4.117 | Catálogo de prueba con etiquetas revisadas para volver a ejecutar HOG-R4 (hoy NOT_RUN por la regla R5-05) | Hecho como HOG-R7 (R6-30, escenarios A y B, 5/5) | 4.115 |
| 4.114 | Sincronización con el D1 real de Cloudflare entre dos teléfonos | Pendiente (NOT_RUN: el entorno no llega a Cloudflare) | 4.113 |
| 4.115 | Lector de pantalla real (VoiceOver/TalkBack/NVDA), Safari de iPhone y «Texto más grande» de iOS | Pendiente (BLOCKED) | 4.113 |
| 4.118 | QA fase 3 · 7.ª ronda: estabilización integral, R6-01 … R6-31 | Implementado y probado en qa/fase-3-p0 (ronda7 antes 48/109, después 111/112; 0 FAIL); sin publicar; espera auditoría de ChatGPT y autorización | 4.115 |
| 4.119 | Probar el service worker y la accesibilidad en Safari de iPhone y teléfonos reales; revisar el desborde de «Hoy» a 195 px CSS | Desborde a 195 px corregido en la 8.ª ronda (A11Y-R8, Chromium); Safari y teléfonos siguen pendientes (fuera del alcance de este entorno) | 4.118 |
| 4.120 | QA fase 3 · 8.ª ronda: estabilización integral, R7-01 … R7-24 + R6 reabiertos | Implementado y probado en qa/fase-3-p0 (ronda8 antes 134/282, después 287/292, 0 FAIL; mutaciones 10/10); sin publicar; espera auditoría de ChatGPT y autorización | 4.118 |
| 4.121 | R8-N1: con menos presupuesto, la cobertura calórica del planificador baja 2,07 puntos (matriz P02, límite 2) tras la regla «mediana con ≥ 3 precios» | Cerrado en la 10.ª ronda: la presión de precio no puede bajar la cobertura semanal; P02 pasa con la misma tolerancia (−0,31) | 4.120 |
| 4.122 | QA fase 3 · 9.ª ronda: R8-01 … R8-05 (pestañas, etiquetas, 14 rutas, cuentas, cola de borrados) | Implementado y probado en qa/fase-3-p0 (ronda9 antes 27/55, después 55/55; regresión igual a la 8.ª ronda); sin fusionar ni publicar |
| 4.123 | 9.ª ronda: el mandato llegó cortado en R8-05 | Resuelto: el mandato completo llegó como 10.ª ronda |
| 4.124 | QA fase 3 · 10.ª ronda: R9-01 … R9-12 + R8-N1 (unión sin perder restricciones, contrato comercial, sesión de acceso, pestañas, cuarentena, cola persistente, suficiencia frente a presupuesto) | Implementado y probado en qa/fase-3-p0 (ronda10 antes 35/71, después 71/71; matriz 26 PASS / 2 FAIL del PR #5; dos FAIL intermitentes de la cadena pasan repetidos) |
| 4.125 | 10.ª ronda: validación externa (Safari/WebKit, VoiceOver/TalkBack/NVDA, teléfonos, D1 real) y auditoría independiente | Pendiente (propietario) |
| 4.126 | QA fase 3 · 11.ª ronda: R10-01 … R10-10 (espacio de otra cuenta, errores del servidor de cuentas, revisión con procedencia y envase, ficha completa sin conexión, precio manual concreto, cola persistente con espacio lleno, importar/recuperar sin revivir, factibilidad del planificador con el motor central, segundo intento con 3 comprobaciones, pruebas intermitentes ESQ-R8 R7-24 F y r3_c2) | Hecho (ronda11 65/65; antes 18/65; regresión sin FAIL) |
| 4.127 | 11.ª ronda: validación externa (Safari/WebKit, VoiceOver/TalkBack/NVDA, teléfonos, D1 real) y auditoría independiente | Pendiente (propietario) |
| 4.128 | 11.ª ronda: versión antigua (anterior a r11) en la caché de un teléfono y abierta sin internet sigue con sus reglas viejas hasta actualizarse | Riesgo documentado (no corregible desde la versión nueva) |
| 4.129 | QA fase 3 · 12.ª ronda: R11-01 … R11-10 + R12-NEW-01 … 07 (detalle en QA_FASE_3.md §18) | Implementado y probado en qa/fase-3-p0 (b6b7aa2; ronda12 159/160 + 1 NO_APLICA); sin publicar | 4.126 |
| 4.130 | QA fase 3 · 13.ª ronda: R12-01 … R12-10 + R13-NEW-01, R13-NEW-03 (detalle en QA_FASE_3.md §19 y docs/RONDA13_REGISTRO.md) | Implementado y probado en qa/fase-3-p0 (ronda13 b6b7aa2 55 PASS / 83 FAIL → rama 138 PASS / 0 FAIL / 1 NOT_RUN); sin publicar; espera auditoría independiente | 4.129 |
| 4.131 | 13.ª ronda: R13-NEW-02 («prefs» queda marcada como pendiente tras sincronizar; ya en b6b7aa2, sin pérdida de datos) | Corregido en la 14.ª ronda (R14-NEW-02; PER-R14 D.24) | 4.130 |
| 4.132 | 13.ª ronda: activar el mínimo global de protocolo (`PROTO_MINIMO_GLOBAL`) en producción | Requiere autorización (preparado e inactivo; pasos en RONDA13_REGISTRO.md) | 4.130 |
| 4.133 | 13.ª ronda: D1 de PRUEBA separado para correr PRO-R13 y la sincronización contra D1 real | Requiere autorización (crea recursos en Cloudflare) | 4.130 |
| 4.134 | 13.ª ronda: validación manual M1–M6 (iPhone/Safari, Android, VoiceOver, TalkBack, NVDA, sin conexión) | Bloqueado en este entorno (instrucciones en RONDA13_REGISTRO.md) | 4.130 |
| 4.135 | 13.ª ronda: D13-01 (procesado identificado con un alimento EXCLUIDO se revisa por nombre/marca/ingredientes, sin exigir etiqueta) | Resuelto en la 14.ª ronda con la regla ESTRICTA (mandato); queda la decisión D14-01 (4.137) | 4.130 |
| 4.136 | QA fase 3 · 14.ª ronda: R13-AUD-01 … 10 + R14-NEW-01 … 07 (detalle en QA_FASE_3.md §20 y docs/RONDA14_REGISTRO.md) | Implementado y probado en qa/fase-3-p0 (ronda14 1ca00aa 54 PASS / 47 FAIL → 101 PASS / 0 FAIL); sin publicar | 4.130 |
| 4.137 | 14.ª ronda: D14-01, ¿campo de preferencia flexible («prefiero evitar») separado de las exclusiones estrictas? | Requiere decisión del propietario (sería una función nueva) | 4.136 |
| 4.139 | 14.ª ronda · auditoría interna: R14-NEW-08 … 14 (casos adversos AUD-R14; QA_FASE_3.md §20.5) | Implementado y probado en qa/fase-3-p0; sin publicar | 4.136 |
| 4.140 | 14.ª ronda: D14-02, ¿«no come leche» incluye los lácteos (queso, yogur, mantequilla)? | Requiere decisión del propietario | 4.136 |
| 4.141 | 14.ª ronda · auditoría 2: R14-AUD-01 … 08 (grupo AUD2-R14; QA_FASE_3.md §20.6) | Implementado y probado en qa/fase-3-p0; sin publicar | 4.139 |
| 4.142 | 14.ª ronda · auditoría 3 (autoauditoría): R15-AUD-01 … 07 (grupo AUD3-R14; QA_FASE_3.md §20.7) | Implementado y probado en qa/fase-3-p0; sin publicar | 4.141 |
| 4.143 | 14.ª ronda · auditoría 4 (revisión de la auditoría 3): R16-AUD-01 … 06 (grupo AUD4-R14; QA_FASE_3.md §20.8) | Implementado y probado en qa/fase-3-p0; sin publicar | 4.142 |
| 4.144 | 14.ª ronda · auditoría 5 (revisión de la auditoría 4): R17-AUD-01 … 08 (grupo AUD5-R14; QA_FASE_3.md §20.9) | Implementado y probado en qa/fase-3-p0; sin publicar | 4.143 |
| 4.145 | 14.ª ronda · auditoría 6, mandato de estabilización: R18-AUD-01 … 23 (grupos AUD6A … AUD6H; QA_FASE_3.md §20.10; registro §14) | Implementado y probado en qa/fase-3-p0; sin publicar; textos de los hallazgos reconstruidos (pendiente de validación externa) | 4.144 |
| 4.146 | D16-01: mostrar bajo cada campo de alergia o exclusión lo que la app entendió («Protegido: kiwi, frutilla» / «No reconocí: 🫕») | Implementado y probado en qa/fase-3-p0 (el mandato de la auditoría 7 lo pidió dentro de R19-AUD-03; AUD7.A3d); requiere confirmación del propietario | 4.145 |
| 4.147 | 14.ª ronda · auditoría 7, mandato de estabilización definitiva: R19-AUD-01 … 10, 14, 15, 18 … 21, 23 (grupos AUD7A/BC/FG/D-R19; QA_FASE_3.md §20.11; registro §15) | Implementado y probado en qa/fase-3-p0; sin publicar; pendiente de auditoría independiente | 4.145 |
| 4.148 | Auditoría 7: R19-AUD-11, 12, 13 (lotes, consumos, uniones) y R18-AUD-13 | Pendiente: no se reprodujo un defecto nuevo; falta el caso concreto del auditor | 4.147 |
| 4.149 | Auditoría 7: R19-AUD-16 (hogares mixtos) y R19-AUD-17 (dimensiones separadas con referencia independiente) | Pendiente (no trabajados en esta ronda) | 4.147 |
| 4.150 | Auditoría 7: R19-AUD-22, pruebas combinatorias completas | Parcialmente implementado | 4.147 |
| 4.151 | Decisión: «Especias, ají en polvo» (fdc:171319, «chili powder») como elaborado; 120 recetas piden revisar su etiqueta | Requiere decisión del propietario (registro §15.11) | 4.147 |
| 4.152 | Auditoría 7: validación externa de sulfitos, clara/yema, mariscos chilenos y platos sin composición (Res. 427 MINSAL, RSA, manual de rotulación, ISP) | Bloqueado (fuentes no accesibles desde este entorno) | 4.147 |
| 4.153 | 14.ª ronda · auditoría 9, mandato de estabilización: R20-AUD-01 … 24 y hallazgos propios AUD9-N1 … N5 (grupos AUD9A … AUD9E-R20; QA_FASE_3.md §20.12; registro §16) | Implementado y probado en qa/fase-3-p0; sin publicar; la correspondencia número ↔ tema es inferida (el mandato no traía el texto de cada hallazgo); pendiente de auditoría independiente | 4.147 |
| 4.154 | D-AUD9-1: ¿el déficit que el titular fija para sí se aplica también a los otros adultos NO protegidos del hogar? (hoy sí; a los protegidos nunca) | Cambiado por el mandato de la auditoría 10 (R21-AUD-11): el ajuste del titular ya no pasa al hogar; queda la confirmación del propietario en 4.164 | 4.153 |
| 4.155 | Auditoría 9: aceite, almidón y lecitina sin más detalle, ¿se tratan como simples o se pide la etiqueta? | Requiere decisión del propietario | 4.153 |
| 4.156 | Auditoría 9: R20-AUD-16 (16a–16c) y R20-AUD-20 (20c–20e) no se reprodujeron con las entradas usadas (registro §16.3) | Pendiente: falta la entrada concreta del auditor | 4.153 |
| 4.157 | Auditoría 9: 3 mutantes sobreviven (M32a, M33a: capa con respaldo; M47a: probablemente equivalente) | Resuelto en la auditoría 10 (R21-AUD-17): M32a y M47a se detectan con AUD10H.17a y 17g/17h; M33a es equivalente por dominio (diferencial de 450 veredictos); registro §17.5 | 4.159 |
| 4.158 | Auditoría 9: prueba en teléfonos físicos, navegadores reales y lectores de pantalla (plan en registro §16.10) | Requiere autorización (despliegue de prueba con datos sintéticos) | 4.138 |
| 4.159 | 14.ª ronda · auditoría 10, mandato de estabilización: R21-AUD-01 … 18 y defectos propios R21-NEW-01 … 06 (grupos AUD10A … AUD10I-R14; QA_FASE_3.md §20.13; registro §17) | Implementado y probado en qa/fase-3-p0; sin publicar; pendiente de auditoría independiente | 4.153 |
| 4.160 | D-R21-01: «aceite» a secas, sin tipo, ¿deja «sin confirmar» una receta propia para alergias al maní o a la soya? (hoy sí) | Requiere decisión del propietario | 4.159 |
| 4.161 | D-R21-02: ¿corregir las 14 recetas del recetario (24 veredictos receta × restricción) cuyos pasos agregan algo que su lista no tiene? (hoy quedan «sin confirmar»; no se reescribió ninguna) | Requiere decisión del propietario | 4.159 |
| 4.162 | D-R21-03: acción «anular consumo» de un lote (R21-AUD-06 queda PARCIAL sin ella; es funcionalidad nueva) | Requiere decisión del propietario | 4.159 |
| 4.163 | D-R21-04 y D-R21-05: con dos bases distintas para un lote gana la menor; ¿una porción N3 cuenta como ración consumida? | Requiere decisión del propietario (hoy: lo más seguro) | 4.159 |
| 4.164 | D-R21-06: el ajuste del titular no pasa al resto del hogar (aplicado como pide el mandato de la auditoría 10; confirma D-AUD9-1) | Requiere confirmación del propietario | 4.154 |
| 4.165 | Auditoría 10: validaciones externas NOT_RUN (Safari/WebKit, iPhone, Android de gama baja, VoiceOver, TalkBack, NVDA, D1 real, revisión competente de alérgenos); guion en qa/fase3/regresion_r14/auditoria_10/GUION_VALIDACION_MANUAL.md | Requiere autorización y equipos (D-R21-07) | 4.158 |
| 4.166 | Auditoría 10: sospechas S-R21-01 … 03 (resumen con «sin precio» si falla el recálculo; lectura de pasos con vocabulario desconocido o negación lejana; negativos de tienda con oferta sin tamaño) | Pendiente de investigación (registro §17.6) | 4.159 |
| 4.167 | Limpieza: `disputaLoteG` quedó sin llamadas desde R21-AUD-06 (mutante M44v2 equivalente) | Hecho en la auditoría 11 (`6b12c20`): se quitó tras revisar referencias dinámicas, pruebas y documentos | 4.159 |
| 4.168 | 14.ª ronda · auditoría 11, mandato de estabilización: R22-AUD-01 … 13 y defectos propios R22-NEW-01 … 11 (grupos AUD11A, AUD11B, SWR, AUD11D, AUD11E-R22; QA_FASE_3.md §20.14; registro §18) | Implementado y probado en qa/fase-3-p0; sin publicar; pendiente de auditoría independiente | 4.159 |
| 4.169 | D-R22-01: en Explorar, ¿un ingrediente sin precio de menos de 3 g o de la lista «no se cobra» (sal, agua, especias…) cuenta como precio que falta («≥ $X»)? (hoy no; 112 recetas) | Requiere decisión del propietario | 4.168 |
| 4.170 | D-R22-02 y D-R22-03: registro de seguridad que vuelve en una copia antigua queda «por revisar»; sin espacio, la marca de fallo vive solo en la memoria de la pestaña | Requiere confirmación del propietario (hoy: lo más seguro) | 4.168 |
| 4.171 | S-R22-01: «Agrega choclo cremoso.» con el producto sin declarar y alergia a leche se aprueba («cremoso» como adjetivo) | Resuelta en la auditoría 12 (R23-AUD-03) con el criterio del auditor: queda «sin confirmar» (composición desconocida, sin atribuir el alérgeno); falta la revisión profesional | 4.168 |
| 4.172 | Auditoría 11: reconciliación 12 NOT_RUN / 9 BLOCKED frente a 13 / 8 (lista por ID en el registro §18.4) | Resuelta en la auditoría 12 (R23-AUD-11): `conteo_por_id.mjs` reproduce 13 / 8 con los IDs del auditor (la diferencia es A11Y-R6[2]; registro §19.4) | 4.168 |
| 4.173 | Auditoría 11: validaciones externas NOT_RUN (D1 real, Safari/WebKit, teléfonos físicos, lectores de pantalla, actualización real en Cloudflare, revisión profesional de frescos) | Requiere autorización y equipos | 4.165 |
| 4.174 | Auditoría 11: «Sirve la crema.» en una receta «Crema de …» sale «sin confirmar» (más estricto de lo necesario, lado seguro); mutantes equivalentes documentados M91a, M109d, M110a (rutas reales), M111b, M111d y M94b | Información para el auditor; no requiere acción si se acepta | 4.168 |
| 4.175 | 14.ª ronda · auditoría 12, mandato de estabilización: R23-AUD-01 … 12 y defectos propios R23-NEW-01 … 18 (grupos AUD12A … AUD12F-R23 y SWR-R23; QA_FASE_3.md §20.15; registro §19) | Implementado y probado en qa/fase-3-p0; sin publicar; 06 y 07 PARCIAL; pendiente de auditoría independiente | 4.168 |
| 4.176 | R23-AUD-06: dos ventanas residuales entre pestañas en las que la señal de un fallo nuevo se pierde (sonda `r23_06_ventana_residual.js`); arreglo con Web Locks o IndexedDB, que vuelve asíncrona la marca de fallo | Pendiente (P0, PARCIAL); prueba negativa primero | 4.175 |
| 4.177 | R23-NEW-13: Mis recetas guarda porciones −2 (y 0 o vacío como 1) y `calculaReceta` da −50 kcal y −$250 por porción; arreglo: porciones inválidas = desconocido en `calculaReceta` y sus 21 llamadas, y el formulario no guarda un valor inválido | Pendiente (P1; R23-AUD-07 PARCIAL); prueba negativa primero | 4.175 |
| 4.178 | D-R22-01 (recomendación: total NULL y «≥»; 38 recetas), D-R22-02, D-R22-03 y D-R21-03 | Requiere decisión del propietario | 4.175 |
| 4.179 | Auditoría 12: validaciones externas NOT_RUN (Safari/iOS, Android de gama baja, VoiceOver/TalkBack/NVDA, zoom físico, D1 de prueba separado, ciclo real de actualización, revisión profesional de frescos y del vocabulario de pasos) | Requiere autorización y equipos | 4.173 |
| 4.180 | R23-NEW-12: SWR-R23 se colgó una vez hasta el tope de 600 s; sin causa; 8 corridas siguientes 7/7 (traza por paso agregada) | Vigilar en la próxima ronda; si se repite, la traza dice en qué paso | 4.175 |
| 4.181 | 14.ª ronda · auditoría 13, mandato de estabilización: R24-AUD-01 … 13 y defectos propios R24-NEW-01 … 12 (grupos AUD13A … AUD13H-R24 y SWR-R24; QA_FASE_3.md §20.16; registro §20) | Hecho (2027-01-02), pendiente de auditoría independiente | 4.175 |
| 4.182 | R24-NEW-13 (P1, preexistente): la compra estimada usa una oferta cuyo «hasta» ya pasó (`vigentesPorTienda`, HTML:1995); reproducción en la sonda `m91a_r24.js` (escenario cruceDeMesPromo: $5.000 en vez de $5.600) | ABIERTO; requiere decisión D-R24-04 y después prueba negativa primero | 4.181 |
| 4.183 | D-R22-01 y D-R22-03 (recomendaciones), D-R24-02 (porciones), D-R24-03 (ingrediente eliminado sin restricciones), D-R24-04 (oferta vencida); D-R21-03 sigue AUSENTE | Requiere decisión del propietario | 4.181 |
| 4.184 | Auditoría 13: validaciones externas NOT_RUN (D1 aislado, Safari/WebKit, iPhone, Android de gama baja, VoiceOver/TalkBack/NVDA, zoom físico, actualización real, rendimiento en teléfono, revisión competente de alérgenos, frescos y vocabulario); guion `auditoria_13/GUION_ENSAYO_Y_VALIDACION_MANUAL.md` | Requiere autorización del propietario (no pedida en esta ronda) | 4.181 |
| 4.185 | Mutantes vivos tras la auditoría 13: M91a, M94b, M109d, M111b, M111d, M123f, M126b (ninguno declarado equivalente; registro §20.5) | Revisar en la auditoría independiente | 4.181 |
| 4.138 | 14.ª ronda: versión de prueba para teléfono en HTTPS aislado con datos sintéticos (plan en RONDA14_REGISTRO.md §7) | Requiere autorización (despliegue) | 4.136 |
