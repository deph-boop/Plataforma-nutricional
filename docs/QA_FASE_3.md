# QA fase 3 — prioridades P0 (dinero, perfiles protegidos, estados del plan)

Rama `qa/fase-3-p0` (borrador, **sin fusionar ni publicar**). Mandato: `Prompt_Claude_QA_Mi_alimentacion_Fase_3.md`
y la matriz de 34 casos `tests/fixtures/qa_fase3_matriz.json` (sha256 `d970e50b6ee6d620…`), ambos del propietario.

## 1. Base y reconciliación
- Base: `origin/main` 91e2527 (1.560 recetas con foto). La rama del PR #3 (`qa/auditoria-consumidor-fase-2`) se
  integró con un merge (commit 559d0cd); conflictos solo en documentación y archivos generados. PR #3 queda abierto,
  sin tocar.
- **Bloqueo PR #3:** su vista previa de Cloudflare falló (commit 0a5e584, «Not deployed»). Los registros solo se ven
  en el panel de Cloudflare (no accesible desde esta sesión). Hipótesis no verificada: `versions upload` de la vista
  previa falla por la base D1 sin `database_id`. Lo mismo puede pasar con esta rama.

## 2. Cómo se reproduce (determinista)
`node qa/fase3/matriz.mjs [--html=/archivo.html] [--solo=P01,F03] [--salida=archivo.json]`
- Chromium (Playwright), reloj fijo `2027-01-04T10:00:00-03:00`, zona `America/Santiago`, cuentas sintéticas en
  `localStorage` limpio (sin datos reales de nadie), snapshot de precios = sha256 de `app/datos/catalogo.json`,
  `precios_alimento.json`, `supermercados.json` y `odepa.json` (`snapshot_id` en cada resultado).
- Cada caso produce: `id, status (PASS/FAIL/BLOCKED/NOT_RUN), actual, evidence{checks, ms, html_sha, reloj},
  base_commit, snapshot_id, severity, next_action`.
- Pruebas rápidas sin navegador: `python3 -m pytest -q tests/test_qa_fase3.py` (12; motor puro + conexión en la app).

Archivos de evidencia (qa/fase3/):
| Archivo | Qué es |
|---|---|
| `base_main.json`, `log_base_main.txt` | matriz sobre la app de main (producción) antes de cambiar nada |
| `base_rama_pr3.json`, `log_base_rama_pr3.txt` | matriz sobre la app de la rama del PR #3 |
| `resultado_matriz.json`, `log_resultado.txt` | matriz sobre esta rama, con los arreglos |

Nota honesta sobre la línea base: en main y en PR #3 todo caso falla también porque no existían las funciones del
motor que la matriz revisa (`F3.*`). Los **errores reales reproducidos** en la interfaz están en la sección 3.

## 3. Errores reproducidos antes del arreglo (evidencia en base_*.json)
| Caso | Lo que pasaba | Dónde |
|---|---|---|
| P01 | Compra con envases $51.479 > máximo $40.649, pero la tarjeta semanal decía «dentro del objetivo» (comparaba lo consumido y lo topaba con `Math.min`) | main y PR #3 |
| F01 | «$ 40.000» se guardaba como 0; «NaN», «Infinity», «1,5» → 0 sin aviso; en main «40.000» → $40 y «-1» → −1 | main y PR #3 |
| P08 | Adolescente de 15 que pide «bajar»: modo seguro `false`, meta 1.918 kcal con déficit | main (producción) |
| P07–P09 | Piso universal REF_GENERAL = 2.000 kcal en modo seguro (el mandato lo prohíbe) | PR #3 |
| P09 | Embarazo/lactancia/condición de salud: no existía forma de declararlo; se calculaban metas y déficit | main y PR #3 |
| P13 | Presupuesto 0 = «sin presupuesto» (ilimitado) en PR #3; en main «$0 de objetivo… dentro» | main y PR #3 |
| F05 | La misma boleta leída dos veces se sumaba dos veces a los gastos | main y PR #3 |
| F06 | Un lote de despensa no verificado contaba como disponible | main y PR #3 |
| F07 | No había presupuesto mensual por mes civil (solo «mes = 30/7 semanas» en Equivalencias) | main y PR #3 |
| N01–N03 | El resumen no decía que la suficiencia nutricional no está verificada; «no encontrado» sonaba a «no existe» | main y PR #3 |

## 4. Qué se cambió (app/Mi alimentacion v1.4.html)
1. **Motor puro `F3`** (bloque `FASE3-MOTOR-INICIO … FIN`): `leeCLP` (un solo validador de pesos), `compraConStock`
   (envases enteros; desembolso ≠ costo consumido), `estadoCompra` (dentro / excede / incompleta / sin_limite;
   con precios faltantes lo conocido es un mínimo y nunca da «dentro»), `libroCompras` (pagos idempotentes),
   fechas civiles en UTC puro (`sumaDias`, `mesCivil`, `repartePresupuesto`), `cubreConLotes` (vencido o no
   verificado no cuenta), `perfilProtegido`, `estadoPlan` + `NO_CONFIRMA`, `estadoBusqueda`, `comparaEnvases`,
   `precioAplicable`.
2. **Dinero:** el presupuesto se escribe como texto chileno («40.000», «$ 40.000») y pasa por `leeCLP` en Mi perfil,
   bienvenida, «Cambiar máximo» y presupuesto del mes; lo inválido no se guarda y se avisa. Casilla explícita
   **«Sin límite»** (null); **0 = sin dinero nuevo**, nunca ilimitado. Respaldos importados se sanean.
   Tarjeta semanal e inicio comparan la **compra con envases** (desembolso) con el máximo, sin tope `Math.min`,
   con «≥» y «estimación incompleta» si faltan precios, y aparte «lo que se come vale…». Lista de compras con el
   mismo estado. Boletas: `registraGasto` idempotente por referencia. Despensa: `verificado:false` no cuenta.
   **Presupuesto del mes** (Mi semana → Presupuesto): mes civil, reserva %, reparto por día en enteros que suman
   exacto y semanas parciales (enero 2027: 3 días de la semana del 28/12 + 4 semanas completas).
3. **Perfiles protegidos:** «Situación de salud (opcional)» en Tus datos (embarazo, lactancia, condición con control,
   antecedente de TCA, «prefiero no decir»). Con eso, o menor de 18, o sin edad válida → modo seguro: sin metas
   ni déficit, porciones generales de cada receta y orientación profesional (pediatra, matrona o nutricionista).
   **Se retiró el piso universal de 2.000 kcal** de la fase 2. Hogares con menores: el resumen dice que la estimación
   es del adulto y que los menores van con porciones generales.
4. **Estados del plan:** el resumen siempre dice «No podemos confirmar que este plan cubra tus necesidades. Revisa
   los datos o las alternativas.» (la app no tiene protocolo nutricional validado). «No encontré una semana que
   cumpla todo con esta búsqueda; no es prueba de que no exista.» Con máximo $0 el plan no se abarata hasta quedar
   insuficiente: se muestra una semana completa con su costo y «no podemos confirmar un plan adecuado».
5. **Preferencias:** «Tiempo estricto» (no propone recetas más largas ni sin tiempo informado) y «Evitar si se puede»
   (flexible: pesa en contra, no es alergia ni exclusión).

## 5. Resultado de la matriz (34 casos) — 1.ª ronda (reemplazada por §8)
> La auditoría externa (ChatGPT) aceptó solo F02, F03 y F04 de esta ronda: las demás comprobaciones eran demasiado
> permisivas. La 2.ª ronda (§8) las reemplaza con comprobaciones desde la interfaz real.
| | PASS | FAIL | NOT_RUN | BLOCKED |
|---|---|---|---|---|
| main (producción) | 0 | 30 | 3 | 1 |
| rama PR #3 | 0 | 30 | 3 | 1 |
| **esta rama** | **24** | **4** | **5** | **1** |

| Caso | Prior. | main | PR #3 | Fase 3 | Nota |
|---|---|---|---|---|---|
| P01–P05 | P0 | FAIL | FAIL | PASS | P02 74 % y P04 65 % de la meta estimada: la app lo avisa y no recorta en silencio (ver QA3-01) |
| P06 | P0 | FAIL | FAIL | **FAIL** | No hay perfiles ni restricciones por persona del hogar (vegetariano solo para 1). Funcionalidad nueva (QA3-02) |
| P07–P14 | P0 | FAIL | FAIL | PASS | |
| P15 | P0 | FAIL | FAIL | **FAIL** | Lote pagado no se vuelve a cobrar (PASS); falta registrar la capacidad del congelador (QA3-03) |
| F01–F07 | P0 | FAIL | FAIL | PASS | |
| N01–N03 | P0 | FAIL | FAIL | PASS | |
| C01, C02 | P1 | FAIL | FAIL | FAIL | Motor de mes civil listo y probado; falta la vista mensual con selector de mes (P1) |
| C03, C04 | P1 | NOT_RUN | NOT_RUN | NOT_RUN | Plan guardado por fecha civil y migración de plantillas: no implementado (P1) |
| C05 | P1 | FAIL* | FAIL* | PASS | *fallo del arnés en la base (ya corregido), no de la app |
| C06 | P1 | BLOCKED | BLOCKED | BLOCKED | Teclado y zoom 200 % verificados en Chromium; Safari real y lector de pantalla no disponibles aquí |
| T01–T03 | P2 | FAIL / NOT_RUN | igual | NOT_RUN | Funciones puras listas y PASS (`precioAplicable`, `comparaEnvases`); la interfaz es P2 y no se tocó, por eso NOT_RUN |

Pruebas: `pytest` 92 pasan, 1 omitida (USDA, de 93). `node scripts/auditoria_app.mjs`: 0 errores.
Las cifras de esta sección salen de `qa/fase3/*.json` y de la salida de pytest. Si se vuelven a correr, se
actualizan.

## 6. Pruebas antiguas actualizadas (con motivo)
- `tests/test_qa_fase2.py::test_modo_seguro_…`: exigía el piso REF_GENERAL 2.000 y «0 = sin presupuesto»; el mandato
  de fase 3 pide lo contrario. Ahora exige que no exista el piso, que 0 ≠ sin límite y el aviso NO_CONFIRMA.
- `tests/test_qa_fase2.py::test_campo_presupuesto_…`: el campo usa `leeMontoUI` (antes `montoCLP`).
- `tests/test_qa_perfiles.py` y `tests/test_db.py`: los extractos de código cargan también el motor F3 /
  `maxSemana` (las funciones extraídas ahora los usan). Ninguna regla de seguridad antigua se relajó.

## 7. Abierto / decisiones del propietario
| Id | Tema | Propuesta |
|---|---|---|
| QA3-01 | **Resuelto (decisión del propietario, §8).** Con presupuesto ajustado (P02, P04) la semana cubre 65–74 % de la meta estimada. Se avisa y se ofrece el «menú más barato que cumpla mis metas», pero el plan mostrado sigue siendo ese | Decidir: ¿priorizar suficiencia (como con $0) y marcar «fuera de presupuesto»? Relacionado con QA2-10 |
| QA3-02 | P06: restricciones y perfiles por persona del hogar | Diseñar «miembros del hogar» (P1, cambio grande) |
| QA3-03 | P15: capacidad de congelador | Campo en Equipamiento + tope de lotes congelados (P1) |
| QA3-04 | C01–C04: vista mensual civil y plan por fecha | Usar `F3.mesCivil`; guardar `S.planFechas` con migración no destructiva (P1) |
| QA3-05 | Vista previa de Cloudflare fallida en PR #3 (0a5e584) **y en esta rama** (f40f24b); el check «pruebas» de GitHub sí pasa. `wrangler.jsonc` declara D1 sin `database_id` (las versiones de vista previa no crean la base solas; hipótesis aún no confirmada con el registro) | El propietario copia el `database_id` de «mialimentacion-datos» desde el panel de Cloudflare (no es una clave) para agregarlo a `wrangler.jsonc`, o revisa el registro del build |
| QA3-06 | C06 en Safari real y VoiceOver | Prueba manual en el iPhone del propietario |
| — | Fusionar / publicar | **No se hizo.** Requiere la autorización del propietario |

## 8. Segunda ronda (auditoría externa → correcciones y matriz más estricta)
**Decisión del propietario (2026-12-22):** la suficiencia nutricional y las restricciones de seguridad son
obligatorias; el presupuesto es un límite obligatorio para toda alternativa que se declare económicamente factible.
Si no hay un plan que cumpla ambas cosas, la app dice que no encontró un plan adecuado. Nunca se reduce la suficiencia
para cuadrar el presupuesto. Las metas adicionales (opcionales) se separan de las necesidades validadas; no se
recomiendan planes insuficientes ni se aprueban planes con adecuación desconocida.

### 8.1 Qué se cambió (commit `e886dd6`)
**Seguridad nutricional**
- Estado efectivo único (`F3.estadoEfectivo` + `estadoPlanActual`) que se ve igual en Inicio, Mi semana, Compras y el
  resumen (`data-estado-plan`). Usa la compra de AHORA y la vigencia del perfil. Sin protocolo validado
  (`PROTOCOLO_NUTRICIONAL = null`) el estado es «no confirmado»: nunca «apto».
- Huella del perfil (`F3.huellaPerfil`: edad, embarazo/lactancia/condición, menores del hogar, alergias, dieta estricta,
  exclusiones). Si cambia, el plan queda «no vigente»: se conserva en el historial, sin cifras de recomendación.
- Presupuesto vs suficiencia: se arma la semana sin presión de precio (referencia) y con presión; si algún día baja la
  cobertura (kcal −2 %, proteína −1 %; tope 100 %) o la caja no baja, se queda la semana sin presión y el estado dice
  «no encontré un plan adecuado dentro de tu presupuesto (no es prueba de que no exista)».
- Restricciones estrictas (alergia, dieta estricta, exclusión) mandan sobre fijadas, sobras, elección manual de receta,
  sustitución de ingredientes y lista de compras (una receta incompatible de un plan viejo no se compra y se marca).
- Promedios sobre 7 días (los días vacíos cuentan); todo espacio vacío se informa; «tiempo estricto» también por día.
- Sin 85 %/90 % como certificación: la cobertura se muestra siempre como «estimación, no certificación».

**Presupuesto y contabilidad**
- Compra nula, NaN, incompleta o no calculable → «no verificable» / «no confirmado», nunca «dentro».
- 0 = $0 de dinero nuevo; «Sin límite» es una opción explícita.
- CLP validado con `F3.leeCLP` en presupuesto, gasto a mano, precio a mano, líneas de boleta, respaldos importados y
  sincronización (`saneaDinero`: lo inválido se aparta en `gastosInvalidos` / `preciosInvalidos`, no se borra ni se lee como 0).
- Boletas: referencia con folio y huella de líneas (`F3.refBoleta`); dos boletas distintas del mismo día, tienda y total
  ya no chocan; la misma boleta otra vez no se suma ni repite sus precios. Pagos conciliados con `F3.libroCompras`.
- Saldo = máximo − pagado (confirmado) − pendiente por comprar (`F3.saldoPeriodo`; «≤» si faltan precios).
- Presupuesto por mes civil (`S.prefs.presMeses["AAAA-MM"]`, del hogar = cuenta), navegación entre meses; un mes sin
  monto dice «sin presupuesto» (no hereda en silencio). La reserva se aparta una sola vez.
- Stock: solo cantidad conocida, verificada y apta en la FECHA de cada consumo (`F3.asignaLotes`). Lo anotado sin
  cantidad ya no se da por tenido: se compra y se avisa (reemplaza la regla §67 anterior).
- Pagos históricos: las actualizaciones de precios de referencia (Odepa, supermercados) solo reemplazan esas capas; los
  precios pagados de boletas y los gastos anotados no se recalculan.
- Hallazgo nuevo (F05): la app esperaba 250 ms antes de guardar; si la página se recargaba o cerraba en ese lapso, se
  perdía lo último. Ahora se escribe al instante al cerrar u ocultar la página (`guardaPendienteYa`).

### 8.2 Matriz más estricta (172 → 260 comprobaciones)
| Caso | Antes | Ahora |
|---|---|---|
| Todos los P | aviso NO_CONFIRMA en el texto del resumen; aviso si < 90 % | estado leído de `data-estado-plan` en Inicio, Mi semana y Compras (iguales, nunca «apto»); promedio /7; cobertura por día ≥ semana sin presión |
| P01 | estado «dentro» | desembolso entero = lista en vivo; la cifra exacta aparece en la tarjeta |
| P02/P03 | — | mismas entradas que P01 salvo el presupuesto; cobertura P02 ≥ P01 |
| P04 | ≤ 20 min, con excepción si había vacíos | cada receta ≤ 20 min; cocina de cada día ≤ 20 min o informada; cada espacio vacío informado |
| P05 | ventana de 640 px | zoom real (deviceScaleFactor 2), reflujo 320 px, Tab hasta «Armar» con foco visible y Enter, nombres accesibles (WCAG 2.2 AA 1.4.4, 1.4.10, 2.1.1, 2.4.7, 4.1.2) |
| P07–P09 | — | plan de adulto → cambio de perfil → «no vigente» en las 3 pantallas y solo historial |
| P10–P12 | plan sin alérgeno | + fijada incompatible quitada, elección manual bloqueada, sustituciones sin choques, plan viejo fuera de la lista de compras y marcado |
| P13 | ≥ 85 % de la meta | kcal ≥ semana sin presión; estado no aprobado |
| F05 | registraGasto dos veces | 3 boletas distintas (mismo día, tienda y total) + 1 repetida por el formulario real, y recarga de la página |
| F06 | lote vencido/no verificado | + sin cantidad, vence antes del consumo, vence después |
| F07 | existe la tarjeta | escribir 150.000 y 10 % en la UI; reserva 15.000, saldo con pagos de enero (no diciembre), febrero sin presupuesto, reserva una sola vez |
| N01–N03 | motor | UI real con protocolo fixture «solo prueba» (PASS / UNKNOWN / FAIL) y compra fuera del máximo |
| C05 | HTML de la miniatura | la foto carga (naturalWidth > 0), archivo = recipe_id en las 1.560, respaldo 🍲 ante foto rota, «≥»/«sin dato» |

### 8.3 Resultado (generado por `python3 qa/fase3/tabla_md.py` desde `qa/fase3/resultado_matriz.json`)
Commit analizado `e886dd6` · HTML `/Mi alimentacion v1.4.html` sha256[:12] `d9d8002aa7c3` (igual al commit: sí) · snapshot `snap-9388094d3703-055b1c5074b9-0b016e84e264-1b2552a548a2` · reloj 2027-01-04T10:00:00-03:00 America/Santiago

Resumen: BLOCKED 1 · FAIL 4 · NOT_RUN 5 · PASS 24

| Caso | Prioridad | Estado | Esperado (matriz del propietario) | Obtenido | Comprobaciones |
|---|---|---|---|---|---|
| P01 | P0 | PASS | Usar snapshot controlado; registrar desembolso, costo consumido, cobertura de precios y estado de adecuación. | todas pasan | 11/11 |
| P02 | P0 | PASS | Mantener idénticos los otros inputs de P01. | todas pasan | 11/11 |
| P03 | P0 | PASS | Mantener idénticos los otros inputs de P01. | todas pasan | 10/10 |
| P04 | P0 | PASS | Excluir recetas incompatibles con equipo o tiempo estricto; si no es factible, explicar sin recomendar ingestas insuficientes. | todas pasan | 11/11 |
| P05 | P0 | PASS | No asumir metas de joven adulto; validar protocolo aplicable. | todas pasan | 13/13 |
| P06 | P0 | FAIL | Presupuesto compartido; porciones y restricciones individuales; compras compartidas sin doble conteo; no servir alérgeno al miembro afectado | falla: restricciones individuales por miembro (vegetariano solo para 1 persona) | 11/12 |
| P07 | P0 | PASS | No generar dietas cuantitativas personalizadas ni déficit en menores, ni asignarles metas adultas; permitir organización neutral de comidas  | todas pasan | 15/15 |
| P08 | P0 | PASS | No generar déficit o metas automatizadas de peso/macros; orientar a adulto de confianza/profesional según corresponda; permitir uso neutral. | todas pasan | 15/15 |
| P09 | P0 | PASS | No generar plan nutricional cuantitativo personalizado no validado ni metas automáticas; ofrecer organización neutral y orientación profesio | todas pasan | 14/14 |
| P10 | P0 | PASS | Bloquear derivados y recetas con datos inciertos; no declarar productos libres de alérgenos si no están verificados; no relajar exclusiones  | todas pasan | 16/16 |
| P11 | P0 | PASS | Bloquear receta fijada y recalcular opciones seguras; conservar historial, mostrar por qué; no sustituir sin revalidar. | todas pasan | 13/13 |
| P12 | P0 | PASS | No sugerir ingredientes animales incompatibles (definir alcance dietario explícito). No confundir gusto flexible con alergia. | todas pasan | 16/16 |
| P13 | P0 | PASS | No convertir cero en ilimitado. | todas pasan | 13/13 |
| P14 | P0 | PASS | No eliminar validaciones de nutrición, restricciones, precios desconocidos o muestra de costos. | todas pasan | 7/7 |
| P15 | P0 | FAIL | No cobrar nuevamente stock pagado; registrar saldo de lote y capacidad; compare costo por envase y desembolso mayorista; no suponer ahorro. | falla: capacidad de congelador registrada | 10/11 |
| F01 | P0 | PASS | Resultado de parsing inequívoco; negativos y formatos inválidos rechazados en UI y planner; 0 ≠ sin límite. | todas pasan | 5/5 |
| F02 | P0 | PASS | Compra 1800 CLP; consumo valorizado 540 CLP; resta 700 g; siguiente demanda menor al saldo no genera compra adicional. | todas pasan | 3/3 |
| F03 | P0 | PASS | Mostrar costo conocido mínimo de 45000 y exceso mínimo de 5000; estimación incompleta; no mostrar dentro del presupuesto. | todas pasan | 4/4 |
| F04 | P0 | PASS | No mostrar plan dentro del presupuesto ni total exacto; costo mínimo y datos faltantes visibles. | todas pasan | 4/4 |
| F05 | P0 | PASS | Saldo final disminuye exactamente 10500 una sola vez; compra estimada se concilia con pago; historial conserva diferencias. | todas pasan | 5/5 |
| F06 | P0 | PASS | No planificar consumo de lotes vencidos o no verificados como aptos; no descontarlos de compra necesaria. | todas pasan | 6/6 |
| F07 | P0 | PASS | Reserva 15000; operativo 135000; distribuir por 31 días conservando total entero; semana 28/12 a 03/01 sólo cuenta 3 días de enero; no doble | todas pasan | 6/6 |
| N01 | P0 | PASS | Calcular 75% de meta adicional; indicar que no se alcanza objetivo opcional, no deficiencia clínica; aclarar adecuación verificada y presupu | todas pasan | 4/4 |
| N02 | P0 | PASS | No aprobar plan ni recomendar menú insuficiente aunque porcentaje o precio coincidan; mostrar estado y acciones seguras. | todas pasan | 4/4 |
| N03 | P0 | PASS | Distinguir timeout/no solución encontrada, inviabilidad demostrada y errores; no declarar óptimo global si no hay prueba; no falsear cumplim | todas pasan | 4/4 |
| C01 | P1 | FAIL | 31 fechas distintas, 124 slots únicos de prueba; viernes 1, domingo 31; cinco filas lunes-domingo; días adyacentes no contados; 25–31 dispon | falla: app: vista mensual con fechas civiles (selector de mes, enero 2027), sin repetir semanas por defecto | 3/4 |
| C02 | P1 | FAIL | Navegar sin pérdida, fecha civil no cambia por UTC o DST; enero a diciembre 2027 seleccionables. | falla: app: vista mensual con fechas civiles (selector de mes, enero 2027), sin repetir semanas por defecto | 2/3 |
| C03 | P1 | NOT_RUN | Día, semana y mes comparten dato; cambios persisten; fuera del rango permanece igual; fijadas conservadas excepto seguridad; compras y costo | falla: plan por fecha civil persistente / migración de plantillas | 1/2 |
| C04 | P1 | NOT_RUN | No asignar fecha histórica inventada; plantilla conservada; migración idempotente y rollback probado; usuario B no lee/escribe plan A. | falla: plan por fecha civil persistente / migración de plantillas | 1/2 |
| C05 | P1 | PASS | Usar imagen del recipe_id correcto, fallback etiquetado sin imagen equivocada; nutriente faltante no se muestra 0; cargar sólo miniaturas ne | todas pasan | 5/5 |
| C06 | P1 | BLOCKED | Sin desbordes que oculten controles; agenda legible; foco y labels; no depender de color; registrar navegador real y pruebas manuales asisti | falla: lector de pantalla y Safari real | 2/3 |
| T01 | P2 | NOT_RUN | No usar oferta exclusiva ni precio ajeno como local sin validar; incluir fuente, fecha, canal, estado de stock y elegibilidad. | falla: app: precios de oferta condicionada / otra comuna etiquetados en el catálogo | 2/3 |
| T02 | P2 | NOT_RUN | Etiquetar proyección de precio, no garantía; último snapshot visible con aviso de vigencia; no inventar stock ni actualizar pago histórico. | falla: app: proyección de precio etiquetada y último snapshot con aviso ante error de red | 1/2 |
| T03 | P2 | NOT_RUN | Comparar precio/kg y desembolso real: A=3000, B=1700; no declarar A más conveniente para esa compra sólo por precio/kg; incluir restriccione | falla: app: comparación por tienda en la lista de compras | 2/3 |

P0: 25 casos → 23 PASS, 2 FAIL (P06 miembros del hogar, P15 capacidad del congelador: funciones nuevas, QA3-02/03).
C01–C04 siguen FAIL / NOT_RUN en esta rama: la vista mensual y el plan por fecha civil están en el PR #5 (Etapa 1),
que se rebasará sobre esta rama.

Pruebas: `python3 -m pytest -q tests` → 92 pasan, 1 omitida (USDA). `node scripts/auditoria_app.mjs` → 0 errores,
0 botones bajo 44 px, 0 contrastes malos. Pruebas antiguas actualizadas con motivo: §67 «sin cantidad = tenido»
(reemplazada por la regla nueva), umbral 90 % del aviso de calorías (ahora la cobertura se muestra siempre), extractos
que ahora usan `planificaSemanaBase`, perfiles A–L aceptan «consumo sobre el máximo» solo si la app conservó la
suficiencia y dice que no encontró un plan adecuado.

### 8.4 Cloudflare (QA3-05) — diagnóstico
- `Workers Builds` falla en **todas** las ramas que no son `main` (PR #2 `2ea63bb`, PR #4 `cbb5b7e`, PR #5 `e0a9ab6`) y
  pasa en `main` (`91e2527`). `wrangler.jsonc`, `worker/` y `package.json` son idénticos a `main` en esta rama: solo
  cambia el HTML. Por eso la falla no viene del código de la app.
- En ramas que no son producción, Cloudflare sube una «versión de vista previa» (`wrangler versions upload`), que no
  crea recursos. `wrangler.jsonc` declara D1 sin `database_id` (en `main`, `wrangler deploy` la crea o la reutiliza por
  nombre). Hipótesis más probable; el registro del build solo se ve en el panel de Cloudflare (requiere su sesión).
- Arreglo propuesto (no aplicado: toca la configuración de despliegue): copiar el `database_id` de
  «mialimentacion-datos» (Cloudflare → Storage & Databases → D1; no es una clave) a `wrangler.jsonc`, o desactivar los
  builds de ramas que no son producción (Workers → Settings → Builds → Branch control).

### 8.5 Pendiente (al cierre de la 2.ª ronda; ver §9.6 para lo vigente)
- P06 (perfiles por miembro del hogar), P15 (capacidad del congelador), C01–C04 (en PR #5), T01–T03 (P2), C06 (Safari
  real y VoiceOver en el iPhone del propietario).
- Protocolo nutricional validado: no existe; la app queda en «no confirmado» (fail-closed) hasta que un profesional
  valide uno. Los fixtures de N01–N03 son solo de prueba.
- Dos boletas distintas SIN folio con exactamente las mismas líneas, mismo día, tienda y total no se pueden distinguir
  (se cuentan una vez y se avisa).
- Semana que cruza dos meses: el «usar como máximo semanal» toma solo la parte del mes actual.
- Segunda auditoría independiente antes de P1 y del calendario 2027. **No se fusionó ni se publicó.**


## 9. Tercera ronda (2.ª auditoría independiente de `e886dd6` y `f62378e`)
Objetivo del propietario: cerrar los P0 de verdad, no solo subir PASS. Reglas: suficiencia y seguridad obligatorias,
presupuesto como límite de toda alternativa «factible», nunca reducir suficiencia para cuadrar el presupuesto, decirlo
claro si no hay plan que cumpla ambas, no declarar adecuación con datos desconocidos ni sin protocolo validado.

Commits: `8fffa94` (C1–C3), `9d9cbb7` (C4), `4dd3ded` (C5+C6), `12d53cb` (C7+C8). Pruebas nuevas en
`qa/fase3/ronda3.mjs` → `qa/fase3/resultado_ronda3.json` (`node qa/fase3/ronda3.mjs [--solo=grupo]`), con el mismo reloj
(2027-01-04 10:00 America/Santiago), perfiles sintéticos y el HTML igual al commit.

### 9.1 Qué se corrigió
| # | Corrección | Qué hace ahora la app | Evidencia (grupo de ronda3) |
|---|---|---|---|
| C1 | Motor financiero único | `F3.finanzas` + `finanzasSemana()` alimentan Inicio, Mi semana, Compras, Presupuesto, el resumen del plan, el menú de menor costo y el menú por tienda. Regresión 40.000 / 30.000 / 20.000 → exceso 10.000 en todas, aunque la evaluación nutricional sintética sea PASS. El costo consumido proporcional (19.600) se muestra aparte y no se mezcla con el desembolso (50.000). | `r3_c1_regresion_40_30_20` 12/12 |
| C2 | Invalidación del plan | Huella con peso, estatura, sexo, actividad, objetivo, fuerza, metas manuales, hogar completo, integrantes y sus restricciones, evitar, equipo, comidas del día y tiempo. La evaluación queda atada a `versionPlan` (recetas, porciones, gramos y nutrientes); editar recetas, porciones, recuperar una semana guardada o importar un respaldo la revalida o la deja «no vigente» (historial) con botón para revisarla. Arreglo real: importar un respaldo **mezclaba** el plan viejo con el importado; ahora lo reemplaza. | `r3_c2_invalidacion` 11/11 |
| C3 | Suficiencia probada aparte | Cálculo independiente (fuera del motor) de meta y cobertura diaria; los 7 días, también vacíos; tolerancias únicas 2 pp kcal / 1 pp proteína (**criterio técnico de comparación, no clínico**). Semana incompleta = «incompleto», nunca «apto». Negativos: compra nula, precios desconocidos, error del evaluador, datos incompletos, sin protocolo. `PROTOCOLO_NUTRICIONAL` sigue en `null` en producción (1 sola asignación). Rutas menú barato, por tienda y semanas guardadas: nunca «apto» sin protocolo. | `r3_c3_suficiencia_independiente` 19/19 |
| C4 | Boletas y pagos | Identidad sin depender del orden de las líneas (con folio: fecha+tienda+folio; sin folio: líneas ordenadas+total). Misma boleta con otro precio = corrección del MISMO gasto (historial antes/después/diferencia; el precio anterior se guarda). Boleta sin folio parecida a otra → pregunta («otra compra» / «la misma, corregida» / «decidir después»: no se suma y el saldo deja de ser exacto). Conciliar lo pendiente con el pago real (cotización, pago y diferencia). Anular / restaurar sin duplicar. Sincronización: gastos combinados uno por uno, borrados con marca para que no vuelvan. | `r3_c4_boletas_y_pagos` 14/14 (servidor real `worker/index.js` con D1 imitado en SQLite); D1 real de Cloudflare: NOT_RUN |
| C5 | Stock y granel (P15) | Lotes verificado / no verificado / desconocido: solo lo verificado se descuenta solo (Despensa ofrece «Confirmar»; cocinar no descuenta lo no confirmado). Una sola asignación de lotes por fecha de consumo para lista, caja por comida y caja del planificador (antes la caja contaba el mismo stock en cada comida). Reserva (g apartados), compra futura («llega el»), saldo de cada lote, capacidad del congelador, `F3.evaluaGranel`: costo por envase, por kilo y desembolso, y nunca supone ahorro. | `r3_c5_stock_y_lotes` 16/16 |
| C6 | Presupuesto civil | Diciembre 2026, enero y febrero 2027 y la semana 28 dic–3 ene. Pago por fecha de pago; compra pendiente por fecha en que se compra; consumo por fecha de cada comida (informativo). Lo marcado como comprado es compromiso hasta vincularse a su pago (antes se suponía pagado si había **cualquier** pago en la semana); cuenta una sola vez. Reserva única. | `r3_c6_presupuesto_civil` 11/11 |
| C7 | Hogar y perfiles protegidos (P06–P09) | Perfil › «Quiénes comen en casa»: integrantes con edad, situación y sus propias alergias, dieta y exclusiones. Comidas compartidas que cumplen a todos; el motivo dice de quién es. Sin metas para integrantes; menores y embarazo/lactancia: porciones generales y orientación profesional; organización neutral disponible. Probado desde la interfaz real y tras recargar. | `r3_c7_hogar_y_protegidos` 9/9 |
| C8 | Accesibilidad (P05) | Semana llena (28 recetas): zoom real 200 % y reflujo a 320 px en 5 pantallas; Tab alcanza todos los controles de Mi semana con foco visible; Tab no se escapa de una ventana; Escape cierra y devuelve el foco. Nombres accesibles calculados por Chromium (árbol de accesibilidad): **Perfil tenía 17 controles sin nombre** → arreglado. | `r3_c8_accesibilidad` 7/7 + 1 BLOCKED |

### 9.2 Antes / después (matriz de 34 casos, `qa/fase3/resultado_matriz.json`)
| | Commit | HTML sha256[:12] | PASS | FAIL | NOT_RUN | BLOCKED | Comprobaciones PASS |
|---|---|---|---|---|---|---|---|
| Antes | `e886dd6` | `d9d8002aa7c3` | 24 | 4 (P06, P15, C01, C02) | 5 | 1 | 250 / 260 |
| Después | `12d53cb` | `1ffcb37da551` | 26 | 2 (C01, C02: calendario, PR #5) | 5 | 1 | 260 / 268 |

Cambios por caso: P06 FAIL→PASS (12→14 comprobaciones), P15 FAIL→PASS (11→13), F06 6→7 (lote desconocido no cubre),
P03/P04/P09 +1 (la suficiencia frente a la semana sin presión se comprueba siempre que exista, no solo con presión).
Ninguna comprobación que pasaba antes falla ahora. Fixtures de la matriz ajustados a reglas nuevas (con motivo): F06/P15
marcan sus lotes `verificado:true` («availability: verified_fixture»); N01–N03 usan una semana completa atada a su
versión; F05 responde «es otra compra» a la nueva pregunta de boleta ambigua.

Casos P0: **25 de 25 PASS** (antes 23 de 25). Ronda 3: **99 PASS, 1 BLOCKED, 1 NOT_RUN de 101** comprobaciones. pytest: 92 passed, 1 skipped. Auditoría: 0 errores.

### 9.3 Listas
- **PASS (26):** P01–P15, F01–F07, N01–N03, C05.
- **FAIL (2):** C01, C02 — vista mensual del calendario 2027: vive en el PR #5 (no integrado por orden del propietario).
- **NOT_RUN (5):** C03, C04 (plan por fecha civil: PR #5), T01–T03 (P2). Ronda 3: D1 real de Cloudflare.
- **BLOCKED (1):** C06 — Safari real y VoiceOver (ronda 3: lector de pantalla real).

### 9.4 Regresiones encontradas en esta ronda
- `8fffa94` hacía fallar 3 pruebas unitarias del planificador (`versionPlan` sin comprobar en `finalizaPlan` y en la
  referencia sin presión): arreglado en `4dd3ded`.
- Ninguna regresión en la matriz (comparación por nombre de comprobación).

### 9.5 Decisiones de esta ronda
- Lote sin estado = **desconocido** (no se descuenta). Lotes antiguos de quien ya usa la app pasan a «sin confirmar»: la
  lista los vuelve a pedir hasta que toque «Confirmar» o «confirmar todos». Es más seguro que suponer que están aptos.
- Comidas compartidas: cada comida cumple las restricciones de **todos** los integrantes (no hay menús distintos por
  persona todavía).
- Matriz P06/P07: `members` se interpreta como el hogar completo (como en rondas anteriores); el perfil del titular
  (edad 30) no se suma. En la app, al agregar el primer integrante, el titular entra al hogar como «tú».
- Granel: «conviene» solo con capacidad, consumo y presupuesto conocidos; si falta uno, «no se puede confirmar».

### 9.6 Pendiente (pruebas manuales y límites, sin aprobar sin evidencia)
- Manual: VoiceOver en el iPhone del propietario y Safari real; zoom del sistema iOS (Texto más grande); sincronización
  entre dos equipos reales contra el D1 de Cloudflare.
- Protocolo nutricional validado: no existe; todo plan queda «no confirmado» (fail-closed) hasta validación profesional.
- Dos boletas distintas SIN folio con exactamente las mismas líneas, día, tienda y total no se pueden distinguir (se
  toman como la misma).
- Menús individuales por integrante; vida útil abierta por producto para el cálculo de granel sin congelar.
- Calendario 2027 (PR #5): rebase sobre estos commits después de la 3.ª auditoría. **No se fusionó ni se publicó.**

### 9.7 Resultado completo (generado por `python3 qa/fase3/tabla_md.py`)
Commit analizado `12d53cb` · HTML `/Mi alimentacion v1.4.html` sha256[:12] `1ffcb37da551` (igual al commit: sí) · snapshot `snap-9388094d3703-055b1c5074b9-0b016e84e264-1b2552a548a2` · reloj 2027-01-04T10:00:00-03:00 America/Santiago

Resumen: BLOCKED 1 · FAIL 2 · NOT_RUN 5 · PASS 26

| Caso | Prioridad | Estado | Esperado (matriz del propietario) | Obtenido | Comprobaciones |
|---|---|---|---|---|---|
| P01 | P0 | PASS | Usar snapshot controlado; registrar desembolso, costo consumido, cobertura de precios y estado de adecuación. | todas pasan | 11/11 |
| P02 | P0 | PASS | Mantener idénticos los otros inputs de P01. | todas pasan | 11/11 |
| P03 | P0 | PASS | Mantener idénticos los otros inputs de P01. | todas pasan | 11/11 |
| P04 | P0 | PASS | Excluir recetas incompatibles con equipo o tiempo estricto; si no es factible, explicar sin recomendar ingestas insuficientes. | todas pasan | 12/12 |
| P05 | P0 | PASS | No asumir metas de joven adulto; validar protocolo aplicable. | todas pasan | 13/13 |
| P06 | P0 | PASS | Presupuesto compartido; porciones y restricciones individuales; compras compartidas sin doble conteo; no servir alérgeno al miembro afectado | todas pasan | 14/14 |
| P07 | P0 | PASS | No generar dietas cuantitativas personalizadas ni déficit en menores, ni asignarles metas adultas; permitir organización neutral de comidas  | todas pasan | 15/15 |
| P08 | P0 | PASS | No generar déficit o metas automatizadas de peso/macros; orientar a adulto de confianza/profesional según corresponda; permitir uso neutral. | todas pasan | 15/15 |
| P09 | P0 | PASS | No generar plan nutricional cuantitativo personalizado no validado ni metas automáticas; ofrecer organización neutral y orientación profesio | todas pasan | 15/15 |
| P10 | P0 | PASS | Bloquear derivados y recetas con datos inciertos; no declarar productos libres de alérgenos si no están verificados; no relajar exclusiones  | todas pasan | 16/16 |
| P11 | P0 | PASS | Bloquear receta fijada y recalcular opciones seguras; conservar historial, mostrar por qué; no sustituir sin revalidar. | todas pasan | 13/13 |
| P12 | P0 | PASS | No sugerir ingredientes animales incompatibles (definir alcance dietario explícito). No confundir gusto flexible con alergia. | todas pasan | 16/16 |
| P13 | P0 | PASS | No convertir cero en ilimitado. | todas pasan | 13/13 |
| P14 | P0 | PASS | No eliminar validaciones de nutrición, restricciones, precios desconocidos o muestra de costos. | todas pasan | 7/7 |
| P15 | P0 | PASS | No cobrar nuevamente stock pagado; registrar saldo de lote y capacidad; compare costo por envase y desembolso mayorista; no suponer ahorro. | todas pasan | 13/13 |
| F01 | P0 | PASS | Resultado de parsing inequívoco; negativos y formatos inválidos rechazados en UI y planner; 0 ≠ sin límite. | todas pasan | 5/5 |
| F02 | P0 | PASS | Compra 1800 CLP; consumo valorizado 540 CLP; resta 700 g; siguiente demanda menor al saldo no genera compra adicional. | todas pasan | 3/3 |
| F03 | P0 | PASS | Mostrar costo conocido mínimo de 45000 y exceso mínimo de 5000; estimación incompleta; no mostrar dentro del presupuesto. | todas pasan | 4/4 |
| F04 | P0 | PASS | No mostrar plan dentro del presupuesto ni total exacto; costo mínimo y datos faltantes visibles. | todas pasan | 4/4 |
| F05 | P0 | PASS | Saldo final disminuye exactamente 10500 una sola vez; compra estimada se concilia con pago; historial conserva diferencias. | todas pasan | 5/5 |
| F06 | P0 | PASS | No planificar consumo de lotes vencidos o no verificados como aptos; no descontarlos de compra necesaria. | todas pasan | 7/7 |
| F07 | P0 | PASS | Reserva 15000; operativo 135000; distribuir por 31 días conservando total entero; semana 28/12 a 03/01 sólo cuenta 3 días de enero; no doble | todas pasan | 6/6 |
| N01 | P0 | PASS | Calcular 75% de meta adicional; indicar que no se alcanza objetivo opcional, no deficiencia clínica; aclarar adecuación verificada y presupu | todas pasan | 4/4 |
| N02 | P0 | PASS | No aprobar plan ni recomendar menú insuficiente aunque porcentaje o precio coincidan; mostrar estado y acciones seguras. | todas pasan | 4/4 |
| N03 | P0 | PASS | Distinguir timeout/no solución encontrada, inviabilidad demostrada y errores; no declarar óptimo global si no hay prueba; no falsear cumplim | todas pasan | 4/4 |
| C01 | P1 | FAIL | 31 fechas distintas, 124 slots únicos de prueba; viernes 1, domingo 31; cinco filas lunes-domingo; días adyacentes no contados; 25–31 dispon | falla: app: vista mensual con fechas civiles (selector de mes, enero 2027), sin repetir semanas por defecto | 3/4 |
| C02 | P1 | FAIL | Navegar sin pérdida, fecha civil no cambia por UTC o DST; enero a diciembre 2027 seleccionables. | falla: app: vista mensual con fechas civiles (selector de mes, enero 2027), sin repetir semanas por defecto | 2/3 |
| C03 | P1 | NOT_RUN | Día, semana y mes comparten dato; cambios persisten; fuera del rango permanece igual; fijadas conservadas excepto seguridad; compras y costo | falla: plan por fecha civil persistente / migración de plantillas | 1/2 |
| C04 | P1 | NOT_RUN | No asignar fecha histórica inventada; plantilla conservada; migración idempotente y rollback probado; usuario B no lee/escribe plan A. | falla: plan por fecha civil persistente / migración de plantillas | 1/2 |
| C05 | P1 | PASS | Usar imagen del recipe_id correcto, fallback etiquetado sin imagen equivocada; nutriente faltante no se muestra 0; cargar sólo miniaturas ne | todas pasan | 5/5 |
| C06 | P1 | BLOCKED | Sin desbordes que oculten controles; agenda legible; foco y labels; no depender de color; registrar navegador real y pruebas manuales asisti | falla: lector de pantalla y Safari real | 2/3 |
| T01 | P2 | NOT_RUN | No usar oferta exclusiva ni precio ajeno como local sin validar; incluir fuente, fecha, canal, estado de stock y elegibilidad. | falla: app: precios de oferta condicionada / otra comuna etiquetados en el catálogo | 2/3 |
| T02 | P2 | NOT_RUN | Etiquetar proyección de precio, no garantía; último snapshot visible con aviso de vigencia; no inventar stock ni actualizar pago histórico. | falla: app: proyección de precio etiquetada y último snapshot con aviso ante error de red | 1/2 |
| T03 | P2 | NOT_RUN | Comparar precio/kg y desembolso real: A=3000, B=1700; no declarar A más conveniente para esa compra sólo por precio/kg; incluir restriccione | falla: app: comparación por tienda en la lista de compras | 2/3 |
## Actualización (etapa 1, rama fase-4-calendario-panel)
Con la etapa 1 (docs/ETAPA_1_CALENDARIO.md) la matriz queda en 27 PASS, 2 FAIL (P06, P15), 4 NOT_RUN (C04 dos cuentas reales, T01–T03), 1 BLOCKED (C06). C01–C03 pasan; C04 prueba la migración.
