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

## 10. Cuarta ronda (3.ª auditoría independiente del PR #4: `8fffa94`, `9d9cbb7`, `4dd3ded`, `12d53cb`, `90fedc5`)
Objetivo del propietario: resolver los hallazgos críticos **con cambios de código y pruebas negativas reproducibles**, no
con documentación ni comprobaciones más permisivas. Requisitos que se mantienen: seguridad y suficiencia obligatorias,
presupuesto como límite real, ninguna adecuación con datos desconocidos, ninguna reducción automática de suficiencia
para ajustar precios. **No se fusionó ni se publicó nada; el PR #5 no se integró.**

Pruebas nuevas: `qa/fase3/ronda4.mjs` (grupos FIN-R4, NUT-R4, HOG-R4, SYNC-R4, INV-R4, CAL-R4 y A11Y-R4) →
`qa/fase3/resultado_ronda4.json`. La misma prueba contra el código anterior (`90fedc5`, opción `--app=`) →
`qa/fase3/resultado_ronda4_antes.json`. Reloj 2027-01-04 10:00 America/Santiago, perfiles sintéticos, valores esperados
calculados en la prueba (no con la función probada), clics reales de Playwright (sin foco + Enter de reemplazo).

### 10.1 Respuesta a R3-01 … R3-24
Los textos de R3-01 … R3-24 no venían en el mensaje: se numeraron en el orden de los bloques B1–B7 y sus viñetas.
Estado: resuelto (código + prueba negativa que falla en `90fedc5` y pasa ahora) · parcial · abierto · bloqueado.

| ID | Bloque · hallazgo | Estado | Código (líneas del HTML nuevo) | Prueba (ronda4) |
|---|---|---|---|---|
| R3-01 | B1 · Compatibilidad única en planificador, menú barato, menú por tienda, sustituciones, fijadas, importar y semanas guardadas | resuelto | `restriccionesHogar` 7081, `puedeEntrarAlPlan`/`filtraPlanSeguro` 1703–1715, menú por tienda 1845, `modalCambiar`/`pone` 8102, semana guardada 8341, importar 8482 | HOG-R4: sustitución (clic), semana guardada, respaldo importado |
| R3-02 | B1 · `restriccionMenu` y `pasaMenuASemana` con las restricciones de todos | resuelto | `restriccionMenu` 1683, `pasaMenuASemana` 3543 | HOG-R4: maní de Ana; «Pasar este menú a mi semana» con protegidos |
| R3-03 | B1 · Bloquear antes de modificar; porciones de protegidos separadas del ajuste del titular | resuelto | `porcionesProtegidas`/`porcionesConAjuste`/`partePersona` 7133–7141; planificador 7451–7502 | HOG-R4: porciones 3,6 / 2,6 ×1,5 y ×0,75; plan armado sin incompatibles |
| R3-04 | B1 · Menores, embarazo y lactancia desde la UI y tras recargar; pantallas e informes | parcial | `textoDiarioSemanal` 8003 | HOG-R4 (UI + recarga + informe Diario/Semanal). Falta revisar uno a uno otros textos compartidos (lista de compras) |
| R3-05 | B2 · `finanzasAlternativa` con pagos y TODOS los compromisos (obligatoria 40.000/30.000/8.000/5.000) | resuelto | `F3.finanzasAlternativa` 601 | FIN-R4 OBLIGATORIA: exceso 3.000, «fuera de presupuesto» |
| R3-06 | B2 · Datos de `finanzasSemana` centralizados, sin omisión ni doble conteo | resuelto | `finanzasSemana` 5016, lista 2118–2170 | FIN-R4: Mi semana = Compras; marcado no se cuenta como pendiente y compromiso |
| R3-07 | B2 · Precio desconocido de lo marcado nunca 0 | resuelto | `creaCompromiso` 4979 (monto null), `finanzasSemana` | FIN-R4: compromiso null, desconocido, estado ≠ «dentro» |
| R3-08 | B2 · Id permanente de compromiso ligado a su pago real | resuelto | `creaCompromiso`/`vinculaPago`/`compromisosDe` 4979–4999, conciliación 4320–4350 | FIN-R4: `cm-…` con fecha; pago `compra|cc-…` |
| R3-09 | B2 · Pago anulado o borrado → compromiso vuelve o queda en revisión | resuelto | `estadoPagoCompromiso` 4984 | FIN-R4: anular → 8.000 de vuelta + «por revisar»; restaurar → se cierra |
| R3-10 | B2 · Compras repetidas legítimas | resuelto | `conciliaCompra` (token por ventana) 4320 | FIN-R4: dos ventanas = dos compras; doble envío = una |
| R3-11 | B3 · `combinaDinero` determinista; correcciones de la misma boleta con ids locales distintos | resuelto | `combinaDinero`/`normalizaDinero` 5420–5470 | SYNC-R4: A∘B = B∘A; gana la corregida; empate → «por revisar» |
| R3-12 | B3 · No depender solo de `Date.now`; revisiones del servidor y conflictos concurrentes | resuelto (local) | motor v2 del PR #5 portado 5347–5600; worker `/api/sync2` (`worker/index.js`) | SYNC-R4 con el worker real del repo sobre SQLite |
| R3-13 | B3 · Conservar gastos, alergias, perfiles, inventario y planificación cambiados a la vez | resuelto (local) | registros por campo / id / espacio (`descompone`) | SYNC-R4: 4 escenarios, todo se conserva en ambos equipos |
| R3-14 | B3 · Relojes iguales/adelantados/atrasados; sin conexión, reconexión y corte temporal; D1 real NOT_RUN | parcial | evento `online` 5595 | SYNC-R4 (local). D1 real de Cloudflare y dos teléfonos reales: NOT_RUN |
| R3-15 | B4 · `descuentaReceta` respeta reservas y disponible | resuelto | `descuentaReceta` 2010 | INV-R4: usa 200 de 1.000 (800 reservados), avisa 100 g |
| R3-16 | B4 · Asignación acumulada entre semanas | parcial | — (el PR #4 tiene una sola semana) | INV-R4: NOT_RUN; existe en el PR #5 (`demandasPrevias`) |
| R3-17 | B4 · Mismas reglas en lista, caja y planificador | resuelto | `tengoEnCasa` 1949 (lotesDe + `F3.loteApto`) | INV-R4: reservado / vencido / sin verificar = 0 g en el planificador y la lista lo pide |
| R3-18 | B4 · `evaluaGranel` sin aprobación anticipada; ventaja de precio ≠ factibilidad; no suponer consumo, espacio ni vida útil (obligatoria) | resuelto | `F3.evaluaGranel` 479, `granelDe` 2057 | INV-R4 OBLIGATORIA (por kilo y en total); «¿Dónde comprar?» sin consumo anotado |
| R3-19 | B5 · Comidas obligatorias que faltan desde el plan ACTUAL | resuelto | `comidaObligatoriaFalta`/`espaciosObligatorios` 7803, `resumenVivo` 7812, `estadoEfectivo` 553 | NUT-R4: quitar 1 comida (clic) → «incompleto» en 4 pantallas y tras recargar; Entrada «a veces» |
| R3-20 | B5 · Alternativas con las mismas validaciones; compra nula o datos desconocidos rechazados; protocolo null; tolerancias técnicas | resuelto | `estadoAlternativa` 7856, menú barato 1826 | NUT-R4: null/undefined/NaN/∞ no aptos; plan con maní → incompatible; plan con hueco → incompleto |
| R3-21 | B6 · Fecha persistente de compra planificada, compromiso y pago; FECHA o meses no cambian lo contabilizado | resuelto | `hoyContable` 4973, `fechaCompraPlan` 5000, `tarjetaPresMes` 5167 | CAL-R4: compromiso del 30-12 cuenta en diciembre mirando enero/febrero; fecha de la compra fija tras recargar |
| R3-22 | B6 · Origen del máximo semanal con presupuesto de otro mes (dic 2026 → ene/feb 2027) | resuelto | `maxSemanaDesdeMeses` 706, `reservaSemanal` 714, aviso 5232 | CAL-R4: 28-dic–3-ene = 51.000 (4×9.000 + 3×5.000); sin enero → aviso; otra semana → aviso |
| R3-23 | B7 · Controles tapados por la barra inferior fija; sin foco+Enter de reemplazo | resuelto | `scroll-padding` 47, `midaBarras` 1124 | A11Y-R4: 0 controles tapados con Tab en 6 pantallas × 4 configuraciones; ronda3 usa clics reales |
| R3-24 | B7 · Zoom real y letra grande; teclado; nombres de ventanas; visibilidad en todas las pantallas | parcial | reflujo CSS 47–52 (barra en dos filas, `min-width:0`, cortes de palabra) | A11Y-R4 PASS; lector de pantalla real y Safari de iPhone: BLOCKED |

### 10.2 Hallazgos nuevos de esta ronda (encontrados por las pruebas, corregidos)
- **El foco del teclado quedaba debajo de la barra inferior fija** en Mi semana, Perfil, Compras y Presupuesto: entre 1 y 30
  controles por pantalla (390 px, 320 px, zoom 200 % y letra 200 %). Ahora 0.
- **Con letra al 200 %, cinco pantallas se salían del ancho** (de 54 a 148 px de desplazamiento lateral). Ahora 0.
- **La prueba anterior de integrantes (ronda3) escribía «detrás» de un aviso abierto**: usaba foco + Enter y decía que la
  barra tapaba el botón; en realidad un aviso tapaba la pantalla. Ahora la prueba hace clic real y cierra el aviso.
- **La fecha de la compra planificada se perdía al recargar** si se calculaba dentro de la lista (al volver, tomaba la
  fecha del día). Ahora se guarda siempre.

### 10.3 Pruebas antiguas ajustadas (con motivo)
| Prueba | Antes | Ahora | Motivo |
|---|---|---|---|
| ronda3 C4 «conciliar la misma compra otra vez» | segunda conciliación con los mismos productos = rechazada | mismo envío (mismo token) = rechazado; otra ventana = compra nueva (FIN-R4) | B2: comprar lo mismo otra vez es otra compra |
| ronda3 C5 granel `masBarato` sin presupuesto | `conviene: true` | `conviene: null`, `ventajaPrecio: true` | B4: sin presupuesto ni capacidad conocidos, no hay aprobación anticipada |
| ronda3 C7 integrantes | foco + Enter | clic real + cerrar el aviso | B7 |
| ronda3 C2 importar respaldo | espera fija de 300 ms | espera la pregunta y el cambio del plan | fallaba con la máquina cargada (mismo resultado esperado) |
| ronda3 sincronización | protocolo v1 | protocolo v2 (`SYNC = {codigo, inicial}`) | B3 |

### 10.4 Antes / después
Misma prueba (`qa/fase3/ronda4.mjs`) contra el código anterior (`--app=` con `90fedc5`, HTML `1ffcb37da551`) y contra
el código nuevo (`7688def`, HTML `e3579fa0c346`). Un grupo que en `90fedc5` dice «ejecución» se detuvo porque la función o el
dato que se prueba no existía (p. ej. `porcionesProtegidas`, `SYNC_GEN`, compromisos).

| Grupo | Antes (`90fedc5`) | Después (`7688def`) |
|---|---|---|
| FIN-R4 | FAIL (5/15) | PASS (15/15) |
| NUT-R4 | FAIL (5/13) | PASS (13/13) |
| HOG-R4 | FAIL (0/1) | PASS (11/11) |
| SYNC-R4 | FAIL (0/8) | NOT_RUN (15/16) |
| INV-R4 | FAIL (4/11) | NOT_RUN (10/11) |
| CAL-R4 | FAIL (0/1) | NOT_RUN (9/10) |
| A11Y-R4 | FAIL (5/11) | BLOCKED (10/11) |
| **Total** | 19/60 PASS, 38 FAIL, 2 NOT_RUN, 1 BLOCKED | 83/87 PASS, 3 NOT_RUN, 1 BLOCKED |

Valores clave antes → después: alternativa 40.000/30.000/8.000/5.000 «dentro, saldo +5.000, apto» → «exceso 3.000, fuera
de presupuesto»; quitar una comida «apto» → «incompleto»; granel más barato en total con disponible 0 y capacidad 0
«conviene» → «no factible»; cocinar con 800 g reservados dejaba 700 g → deja 800 g y avisa 100 g faltantes;
`combinaDinero(A,B)` ≠ `combinaDinero(B,A)` → iguales; controles tapados por la barra con Tab: hasta 30 por pantalla → 0;
desplazamiento lateral con letra 200 %: hasta 148 px → 0.

Otras suites sobre `7688def`: ronda3 99/101 PASS, 1 NOT_RUN, 1 BLOCKED; matriz 26 PASS, 2 FAIL (C01/C02, calendario del PR #5), 5 NOT_RUN, 1 BLOCKED; 260/268 comprobaciones (antes 260/268, sin regresiones por nombre de
comprobación); pytest 92 OK, 1 omitida (USDA); auditoría 0 errores.

### 10.5 Lo que todavía necesita pruebas reales
- Sincronización entre dos teléfonos reales contra el **D1 de Cloudflare** (aquí: el worker del repositorio con SQLite en memoria).
- **Lector de pantalla** (VoiceOver en iPhone, TalkBack o NVDA) y **Safari de iPhone**; «Texto más grande» del sistema iOS
  (aquí: Chromium con zoom 200 % = ventana 640×400 con densidad 2, y letra raíz al 200 %).
- Asignación de stock acumulada entre semanas (PR #5) y calendario completo (PR #5), no integrados por instrucción.
- Protocolo nutricional validado: sigue en `null`; todo plan sin fixture queda «no confirmado» o «incompleto».

### 10.6 Código probado
Commit `7688def` · `app/Mi alimentacion v1.4.html` sha256[:12] `e3579fa0c346` (igual al commit: sí) ·
snapshot `snap-9388094d3703-055b1c5074b9-0b016e84e264-1b2552a548a2` · Chromium 158.0.8127.36 · reloj 2027-01-04T10:00:00-03:00 America/Santiago.

### 10.7 Matriz de 34 casos actualizada (generada por `python3 qa/fase3/tabla_md.py`)
Commit analizado `7688def` · HTML `/Mi alimentacion v1.4.html` sha256[:12] `e3579fa0c346` (igual al commit: sí) · snapshot `snap-9388094d3703-055b1c5074b9-0b016e84e264-1b2552a548a2` · reloj 2027-01-04T10:00:00-03:00 America/Santiago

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


## 11. Quinta ronda (4.ª auditoría independiente del PR #4: `7688def` + evidencia `a4be22d`)
Objetivo del propietario: resolver R4-01 … R4-19 con código y pruebas negativas que **fallen en `7688def` y pasen en el
código nuevo**, sin debilitar las suites previas. Se mantienen: seguridad y suficiencia obligatorias, presupuesto como
límite real, protocolo no validado apagado (`PROTOCOLO_NUTRICIONAL = null`), ninguna adecuación con datos desconocidos.
**No se fusionó ni se publicó nada; el PR #5 no se integró.**

Código: commit `ced9c81` · `app/Mi alimentacion v1.4.html` sha256[:12] `62f0263f7f0b` (2.074.782 bytes, < 2 MiB).
Pruebas nuevas: `qa/fase3/ronda5.mjs` (grupos SYNC-R5, FIN-R5, MENU-R5, PORC-R5, DAT-R5, PRES-R5, CAJA-R5, PERS-R5,
A11Y-R5) → `qa/fase3/resultado_ronda5.json`. La misma prueba contra `7688def` (html `e3579fa0c346`, `git archive
7688def app`, opción `--app=`) → `qa/fase3/resultado_ronda5_antes.json`. Reloj 2027-01-04 10:00 America/Santiago
(salvo R4-15: zona UTC, 2027-01-01 02:30 UTC), perfiles sintéticos, valores esperados calculados en la prueba, clics
reales de Playwright, servidor de sincronización = `worker/index.js` del repositorio sobre SQLite en memoria.

### 11.1 Resultados antes / después
| Suite | `7688def` (antes) | `ced9c81` (después) |
|---|---|---|
| ronda5 (nueva) | 12/54 PASS, 40 FAIL, 1 NOT_RUN, 1 BLOCKED | **53/55 PASS**, 0 FAIL, 1 NOT_RUN (D1 real), 1 BLOCKED (lector de pantalla/Safari) |
| ronda4 | 83/87 PASS, 3 NOT_RUN, 1 BLOCKED | 83/87 PASS, 3 NOT_RUN, 1 BLOCKED (mismas 87 comprobaciones; HOG más estricta) |
| ronda3 | 99/101 PASS, 1 NOT_RUN, 1 BLOCKED | 99/101 PASS, 1 NOT_RUN, 1 BLOCKED |
| matriz 34 casos | 26 PASS, 2 FAIL (C01/C02), 5 NOT_RUN, 1 BLOCKED; 260/268 | igual: 26 PASS, 2 FAIL (C01/C02, calendario del PR #5), 5 NOT_RUN, 1 BLOCKED; 260/268 |
| pytest | 92 OK, 1 omitida | 92 OK, 1 omitida (USDA) |
| auditoría app | 0 errores | 0 errores, contraste 0, botones < 44 px 0, CLS 0 |

Las 12 que ya pasaban en `7688def` son controles o refuerzos (no negativas): preparación de SYNC, «quitar gluten en un
solo equipo se respeta», compra del menú numérica, control de granel, R4-13 mayorista apagado (ya correcto), preparación
y control/persistencia del máximo manual, y CAJA-R5 (4: la regla de stock ya era la misma en caja, lista y pendiente;
se agregan como refuerzo de R4-17). Todas las demás (40) fallan antes y pasan ahora.

**Corrección (6.ª ronda) — por qué 54 comprobaciones antes y 55 después.** No es la misma prueba con un resultado
distinto. En `ced9c81`, MENU-R5 tiene una comprobación **nueva**: «la compra que el menú por tienda muestra para Jumbo
es igual a la lista de compras de ese plan» (MENU-R5: 4 antes, 5 después). En `7688def` esa comprobación no se podía
ejecutar, porque el menú por tienda no mostraba ninguna compra (`data-mt-compra` vacío), y la prueba de esa versión
terminaba antes. Por eso se registra como una comprobación agregada y no como «FAIL → PASS». Además, PERS-R5 era
**FAIL** en `7688def`, no NOT_RUN (tabla de §11.2 corregida). Los totales de la tabla de arriba vienen de los JSON y
no cambian.

### 11.2 Respuesta a R4-01 … R4-19
Los textos de R4-01 … R4-19 no venían en el mensaje: se numeraron en el orden de las 7 prioridades del pedido.
Líneas = HTML de `ced9c81`.

| ID | Hallazgo | Reproducción (antes, `7688def`) | Corrección (archivo:línea) | Prueba ronda5 (antes → después) | Estado |
|---|---|---|---|---|---|
| R4-01 | Cambios perdidos durante GET/PUT de la sincronización | Cambiar la estatura mientras baja «perfil» o agregar un lote mientras sube «despensa»: el cambio se pisaba o la sección quedaba «al día» | tras descifrar, si `S[k]` cambió se vuelve a sellar (`sellaLocal`) 5686; tras subir, si cambió → `SYNC.sucio[k]`, pendiente 5706 | SYNC-R5 GET (177 + 90 en ambos) y PUT (`lot-put` llega a B): FAIL → PASS | resuelto (local) |
| R4-02 | Mezcla segura de alergias y restricciones | A agrega maní y B mariscos a la vez → ganaba uno; edición simultánea de Ana perdía alergia o edad | `combinaSync` 5514: si ambos cambiaron un registro de seguridad desde `SYNC.base`, `uneSeguridad` 5557 (unión de alergias/excluye, estilo más estricto, edad menor, etapa) + conflicto `union` | SYNC-R5 (3) FAIL → PASS; control «quitar en un equipo» PASS → PASS | resuelto (local) |
| R4-03 | Validación de planes sincronizados | B planifica receta con soya mientras A agrega alergia a la soya → la receta quedaba | tras la sincronización: recetas existentes que no pasan `puedeEntrarAlPlan` salen del plan, `planBloqueadas` origen «sincronización» 5717 | SYNC-R5 plan FAIL → PASS | resuelto |
| R4-04 | Persistencia del conflicto de boletas | `normalizaDinero` borraba `revisarSync` al no encontrar la otra versión; al recargar o llegar otra sección se perdía | `normalizaDinero` 5589 conserva la unión de marcas salvo ids resueltos; `resuelveConflictoSync` 5371; botones `data-sync-elige` 5348, 8496 | FIN-R5 (3) FAIL → PASS | resuelto |
| R4-05 | Incertidumbres en alternativas | Boleta por revisar, pago anulado o desconocidos NaN → alternativa «dentro» | `F3.finanzasAlternativa` 610 (dudas → «incompleta»; NaN = desconocido) | FIN-R5 (3) FAIL → PASS | resuelto |
| R4-06 | Compromisos vinculados a pagos identificables | «Ya lo anoté» sin ningún pago dejaba de contar 8.000 («declarado») | `estadoPagoCompromiso` 5055 («declarado» → revisión), `pagoIdentificable` 5062, `vinculaPago` 5063, `finanzasSemana` 5100, `modalVinculaPago` 5356 | FIN-R5 (3) FAIL → PASS; ronda3 adaptada (elige el pago, mismas comprobaciones) | resuelto |
| R4-07 | Compras repetidas con lotes independientes | Desmarcar borraba un lote ya usado; recomprar reutilizaba el lote | `compraADespensa` 2037 (`cantidadInicial`), `deshaceCompra` 2049 (solo lote intacto), `[data-marca]` 8409 (`c.lote`) | FIN-R5 (2) FAIL → PASS | resuelto |
| R4-08 | Menú barato: inventario y restricciones por producto | Excluir «colun» no sacaba la marca; tener pollo en casa no bajaba la compra | `restriccionProductoMenu` 3577, `enCasaMenu` 3580, `compraHogarMenu` 3586, `compraSemanaMenu` 3568, `modalMenuBarato` 1755/1814 | MENU-R5: 27.805 − 5.590 = 22.215; marca excluida FAIL → PASS | resuelto |
| R4-09 | Menú por tienda con compra real | `data-mt-compra` vacío en todas las tiendas | `modalMenuPorTienda` 1859 (simula el plan de cada tienda, `SIMULA_PLAN` 1870) | MENU-R5: Jumbo 80.091 = lista de compras de ese plan FAIL → PASS | resuelto |
| R4-10 | Porciones protegidas individuales sin redondeo | Hogar 3,5 en vez de 3,6; el redondeo a cuartos podía tocar lo protegido | `porcionesHogar` 7286, `porcionesConAjuste` 7301, `repartoComida` 7304, `partePersona` 7312 | PORC-R5 (5) FAIL → PASS | resuelto |
| R4-11 | Precios nulos | `evaluaGranel` con precio null/""/0/"1900"/NaN → «conviene» | `F3.evaluaGranel` 483 (números finitos > 0; requerido válido) | DAT-R5 (2) FAIL → PASS | resuelto |
| R4-12 | Compras desconocidas | Con otra compra sin precio, el disponible se calculaba igual | `granelDe` 2106 (disponible null si hay desconocidos, compromisos dudosos o máximo no finito) | DAT-R5 FAIL → PASS | resuelto |
| R4-13 | Mayorista sin datos suficientes | Envase grande sin fecha → «sí» | `granelDe` 2106 (precio > 0, fecha conocida, tienda activa) | DAT-R5 sin fecha FAIL → PASS; tienda apagada PASS → PASS (control) | resuelto |
| R4-14 | Máximo semanal antiguo | El máximo de la semana del cruce (51.000) seguía en enero y en febrero sin presupuesto | `maxSemanaInfo` 718, `maxSemanaDesdeMeses` 733, aviso `data-max-falta` 5308 | PRES-R5: 35.000; 54.000 al cambiar enero; febrero «no verificable» FAIL → PASS | resuelto |
| R4-15 | Fechas contables America/Santiago | Equipo en UTC a las 23:30 de Chile → «hoy» 2027-01-01 | `ZONA_APP` 329, `hoyISO` 330 (`timeZone`), `diaSemanaHoy` | PRES-R5 (2) FAIL → PASS | resuelto |
| R4-16 | Pruebas de accesibilidad | Ventana nueva sin fondo inerte; tabla de gasto anual salía 86 px con letra 200 % | `fondoInerte` 1166 (en `abreModal` 1153 / `cierraModal` 1167); `.tabla-ancha` 50, 5233 | A11Y-R5 (4) FAIL → PASS; lector real BLOCKED | resuelto (BLOCKED lo real) |
| R4-17 | Pruebas de caja | — | — (la regla ya era común) | CAJA-R5 (4) PASS → PASS: caja = faltante × precio, lista = pendiente = envases | refuerzo |
| R4-18 | Pruebas de persistencia | Sin lote del compromiso, porciones 1,5 | ver R4-04/07/10 | PERS-R5 (2 recargas) FAIL → PASS *(corregido en la 6.ª ronda: aquí decía «NOT_RUN → PASS», pero en `resultado_ronda5_antes.json` PERS-R5 es FAIL)*; persistencia en SYNC/PORC/PRES | resuelto |
| R4-19 | Suites previas sin debilitar + antes/después | — | ronda4 HOG: la regla nueva es MÁS estricta (3,6 exacto; mínimo protegido + parte ajustada); ronda3: elige el pago real (antes bastaba «sí»), mismas comprobaciones | ronda3/ronda4/matriz/pytest con los mismos totales | resuelto |

### 11.3 Decisiones de esta ronda
- «Ya lo anoté» ya no basta: lo marcado deja de contar solo si se vincula a un pago anotado que existe; los
  «declarado» antiguos quedan «por revisar».
- Restricciones de seguridad cambiadas a la vez en dos equipos se UNEN (lo más estricto) en vez de ganar una.
- Porciones del hogar exactas (décimas), sin redondear a medias; el redondeo a cuartos solo toca la parte ajustable.
- El máximo semanal tomado de los meses se recalcula para cada semana; si falta el mes queda «no verificable».
- «Hoy» y toda fecha contable salen de America/Santiago, no de la zona del equipo.

### 11.4 Lo que todavía necesita pruebas reales
- Sincronización entre dos teléfonos reales contra el **D1 de Cloudflare** (NOT_RUN).
- **Lector de pantalla** (VoiceOver, TalkBack, NVDA), **Safari de iPhone** y «Texto más grande» de iOS (BLOCKED).
- Asignación de stock acumulada entre semanas y calendario completo: PR #5, no integrado por instrucción (C01/C02 FAIL).
- Protocolo nutricional validado: sigue en `null`.

### 11.5 Matriz de 34 casos (generada por `python3 qa/fase3/tabla_md.py`)
Commit analizado `ced9c81` · HTML `/Mi alimentacion v1.4.html` sha256[:12] `62f0263f7f0b` (igual al commit: sí) · snapshot `snap-9388094d3703-055b1c5074b9-0b016e84e264-1b2552a548a2` · reloj 2027-01-04T10:00:00-03:00 America/Santiago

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

## 12. Sexta ronda (5.ª auditoría independiente del PR #4: `ced9c81` + evidencia `8982ce5`)
Objetivo del propietario: resolver R5-01 … R5-19 con código y con pruebas negativas **adicionales**. No basta con que
pase el escenario original. Las suites previas no se debilitan. Se mantienen:
- seguridad y suficiencia obligatorias;
- presupuesto como límite real;
- desconocido = NULL, nunca 0;
- protocolo no validado apagado (`PROTOCOLO_NUTRICIONAL = null`);
- sin metas ni déficits para perfiles protegidos.

**No se fusionó ni se publicó nada; el PR #5 no se integró.**

Código: commit `6ea7441` · `app/Mi alimentacion v1.4.html` sha256 `fc8ddd974a6c…` (2.088.808 bytes; límite 2.097.152;
quedan 8.344).

Pruebas nuevas: `qa/fase3/ronda6.mjs`, 13 grupos y 81 comprobaciones → `qa/fase3/resultado_ronda6.json`. La misma prueba
corrió contra `ced9c81` (html `62f0263f7f0b`, con `git archive ced9c81 app` y `--app=`) →
`qa/fase3/resultado_ronda6_antes.json`.

Condiciones:
- reloj lunes 2027-01-04 10:00 America/Santiago (FEC-R6 usa equipo en UTC y los cambios de hora de 2027);
- perfiles sintéticos;
- clics reales de Playwright;
- dos equipos contra `worker/index.js` del repositorio, sobre SQLite en memoria;
- valores esperados calculados en Node, sin funciones de la app (IND-R6).

### 12.1 Resultados antes / después (cada estado por separado)
| Suite | `ced9c81` (antes) | `6ea7441` (después) |
|---|---|---|
| ronda6 (nueva, 81) | **29 PASS · 49 FAIL · 1 NOT_RUN · 2 BLOCKED** | **78 PASS · 0 FAIL · 1 NOT_RUN · 2 BLOCKED** |
| ronda5 (55) | 53 PASS · 0 FAIL · 1 NOT_RUN · 1 BLOCKED | 53 PASS · 0 FAIL · 1 NOT_RUN · 1 BLOCKED |
| ronda4 (87) | 83 PASS · 0 FAIL · 3 NOT_RUN · 1 BLOCKED | 82 PASS · 0 FAIL · 4 NOT_RUN · 1 BLOCKED (ver 12.4) |
| ronda3 (101) | 99 PASS · 0 FAIL · 1 NOT_RUN · 1 BLOCKED | 99 PASS · 0 FAIL · 1 NOT_RUN · 1 BLOCKED (2 esperados ajustados, ver 12.4) |
| matriz 34 casos | 26 PASS · 2 FAIL (C01/C02) · 5 NOT_RUN · 1 BLOCKED · 260/268 | igual: 26 PASS · 2 FAIL (C01/C02, calendario del PR #5) · 5 NOT_RUN · 1 BLOCKED · 260/268 |
| pytest | 92 OK, 1 omitida | 92 OK, 1 omitida (USDA) (1 prueba con funciones nuevas agregadas, ver 12.4) |
| auditoría app | 0 errores | 0 errores, contraste 0, botones < 44 px 0, CLS 0 |

ronda6 por grupo, contando las mismas comprobaciones antes → después:

| Grupo | FAIL→PASS | PASS→PASS | NOT_RUN / BLOCKED |
|---|---|---|---|
| SYNC-R6 | 5 | 1 (preparación) | — |
| SEG-R6 | 5 | 2 (preparación; embarazo/lactancia ya protegido) | — |
| F3-R6 | 7 | 2 (control «dentro» se aprueba; cálculos sin números inventados) | — |
| ALE-R6 | 3 | 2 (controles sin sobre-bloqueo) | — |
| PAG-R6 | 5 | 0 | — |
| BOL-R6 | 5 | 2 (preparación; la corrección de 15.000 en el MISMO gasto ya llegaba) | — |
| INV-R6 | 4 | 2 (preparación; corrección a mano) | — |
| MEN-R6 | 5 | 1 (lote reservado entero = 0) | — |
| POR-R6 | 4 | 1 (comida normal 3,6) | — |
| GRA-R6 | 6 | 3 (controles: 90 días y carne molida sí convienen; consumo `true` ya se rechazaba) | — |
| FEC-R6 | 0 | 4 | — |
| A11Y-R6 | 0 | 6 | 1 NOT_RUN (zoom de ventana con Ctrl +), 2 BLOCKED (WebKit/Safari; lector real y teléfonos) |
| IND-R6 | 0 | 3 | — |
| **Total** | **49** | **29** | **1 + 2** |

Las 29 que ya pasaban son de tres tipos:
- preparaciones;
- controles contra el sobre-bloqueo;
- partes que ya estaban bien en `ced9c81`: FEC-R6, A11Y-R6 e IND-R6.

Se dejan como **regresión**. En R5-16, R5-17 y R5-18 la auditoría pedía demostrarlo. Se demostró, pero no se encontró
ningún defecto que corregir, y no se declara una corrección que no existe.

### 12.2 Respuesta a R5-01 … R5-19
Las líneas corresponden al HTML de `6ea7441`.

| ID | Hallazgo | Reproducción (antes, `ced9c81`) | Corrección (archivo:línea) | Prueba ronda6 (antes → después) | Estado |
|---|---|---|---|---|---|
| R5-01 | Referencias compartidas en la sincronización | Cambiar la estatura **dentro** del registro `perfil` mientras baja, o un lote existente mientras sube: el sellado compartía objetos y el cambio no se detectaba ni se reintentaba; en la primera conexión, lo agregado mientras bajaba se perdía | copia independiente al sellar (`sellaLocal` 5540); `SYNC_MOD` 5495 (versión de modificación por sección); primera conexión: foto y versión antes del GET; lo cambiado y lo quitado se vuelve a aplicar y la sección queda sucia (5751–5765); después del PUT, si cambió algo → sucia y reintento (hasta 3) 5810 | SYNC-R6: GET, PUT, recuperación tras recargar con la red cortada, primera conexión: FAIL → PASS | resuelto (local; D1 real NOT_RUN) |
| R5-02 | Combinar perfiles sin quitar protecciones | Edad desconocida (A) frente a 31 (B) → 31 (se perdía la protección); igual con un integrante de 9; la etiqueta revisada en A quitaba el «contiene maní» anotado en B | `edadMenor` 5609 (desconocida si alguna no es válida); `etapaUnida` 5616 (lo protegido gana); `uneSeguridad` 5618 (etiqueta revisada = intersección; alérgenos y trazas sumados; motivos por revisar); `esSeguridad` 5604 incluye `alimentos`; `S.prefs.seguridadRevisar` 5792; aviso en Perfil 6030 | SEG-R6 (5) FAIL → PASS; embarazo/lactancia PASS → PASS | resuelto |
| R5-03 | Validar justo después de aplicar | Alergia sincronizada y una petición posterior fallida: la receta incompatible seguía en el plan | `validaPlanSync` 5832, llamada después de cada `aplicaSeccion` (5763 y sig.) y también en el `catch` 5825 | SYNC-R6 «la alergia llegó y una petición POSTERIOR falló» FAIL → PASS | resuelto |
| R5-04 | Compra desconocida nunca aprueba | `F3.estadoPlan({adecuacion:"PASS"}, null)` → aprobado true | `estadoPlan` 459–461: `enPres` exige una compra con estado «dentro» o «sin_limite» | F3-R6 (2) FAIL → PASS; control «dentro» PASS → PASS | resuelto |
| R5-05 | Una sola regla de alérgenos | Un producto envasado sin etiqueta revisada valía en el menú barato y en el menú por tienda; «puede contener maní» no bloqueaba; revisar la etiqueta solo cubría tus alergias | `restriccionProducto` 1694 (usa `compatibilidad`), `restriccionMenu` 1699, `restriccionProductoMenu` 3576 (misma regla para productos del supermercado; excepción documentada: `frescoSinEtiqueta` 3575, producto fresco de un ingrediente, p. ej. una verdura); revisión de la etiqueta con las alergias de todo el hogar 3865 | ALE-R6 (3) FAIL → PASS; controles PASS → PASS | resuelto |
| R5-06 | Conciliación individual | Un pago de $1.000 dejaba sin contar dos compromisos de $8.000 | `pagosDe` 5069, `asignacionPagos` 5071 (reparto determinista con tope en el monto), `estadoPagoCompromiso` 5079 (sin pago/revisión/parcial/pagado), `residualCompromiso` 5088, `vinculaPago` 5091, `confirmaDiferencia` 5100, `compromisosDe` 5104, ventana «El pago no alcanza» 5388/5405 | PAG-R6 (5): reparto identificable, diferencia confirmada solo con el botón, anular y restaurar, recarga: FAIL → PASS | resuelto |
| R5-07 | Boletas con eventos y versiones | Anular en A y corregir en B a la vez: se perdía uno; correcciones simultáneas distintas no se marcaban; una corrección posterior de la **otra copia** de una boleta duplicada se descartaba por tener un id «ya resuelto» | `evGasto` 5645 (id de evento), `versionDe` 5647, `uneGasto` 5648 (unión del historial; monto y anulación por el último evento; conflicto si son concurrentes), `normalizaDinero` 5678 (resuelto por **versión**), `resuelveConflictoSync` 5411 | BOL-R6 (5) FAIL → PASS; corrección del mismo gasto PASS → PASS | resuelto |
| R5-08 | Historial de compras consumidas | Desmarcar una compra cuyo lote llegó a 0 borraba su compromiso, y el lote desaparecía | `recalculaLote` 2046 (`agotado`, se conserva), `deshaceCompra` 2028 (lote agotado = usado); filtros de lotes agotados en la despensa, en «por vencer» y en Inicio | INV-R6 (2) FAIL → PASS | resuelto |
| R5-09 | null/NaN/desconocido → 0 en finanzas | Lo marcado sin pago con monto NaN se contaba como 0; el disponible se calculaba igual; las boletas por revisar con monto desconocido sumaban 0 | `F3.finanzas` 584, `finanzasAlternativa` 604/607 (`porRevisarDesconocidos`, «sin_limite_incompleta»), `finanzasSemana` 5127 | F3-R6 (2) FAIL → PASS | resuelto |
| R5-10 | Un solo validador de precios | «1.990» guardado se leía 1,99 y `true` como 1 | `F3.leePrecio` 356, usado en `compraConStock` 362, `evaluaGranel`, `saneaDinero` 688, entrada de precios, carga rápida, importar y despensa | F3-R6 (3) FAIL → PASS (incluye recargar con precios guardados) | resuelto |
| R5-11 | Consumos como eventos | Lote de 1.000 g: 300 g en A y 400 g en B → 600 g en los dos (ganaba una versión) | `registraConsumo` 2040 (base del lote **derivada del lote**, igual en todos los equipos; consumo = evento con id), `calcLote` 2039, `uneLote` 2049, `combinaSync` 5586 | INV-R6 A primero / B primero → 300 g: FAIL → PASS; corrección a mano PASS → PASS | resuelto |
| R5-12 | Stock por fecha en el menú barato | Un lote que vence el miércoles cubría la semana; un alimento usado en dos comidas se contaba dos veces | `enCasaMenuSemana` 3591 (demanda por día desde `FECHA`, una sola asignación por alimento), `compraHogarMenu` 3600, `F3.asignaLotes` 643 (lo reservado entero es 0 conocido, no desconocido) | MEN-R6 (3) FAIL → PASS; reservado PASS → PASS | resuelto |
| R5-13 | Cotización = lista aplicada | Tras «Usar» el menú de Jumbo, la lista de Compras elegía otras tiendas (la prueba anterior forzaba `TIENDA_SOLO`) | `opcionesCompra` 935–936 (`S.compras.soloTienda`), aviso y «Ver todas las tiendas» en Compras 2218/2272 | MEN-R6 (2, sin tocar `TIENDA_SOLO`; tras recargar) FAIL → PASS | resuelto |
| R5-14 | El reparto no supera lo preparado | Comida editada a 2 porciones, fijada con 1,5 o importada ilegible: la suma de lo repartido superaba lo preparado; la colación se repartía al hogar | `repartoComida` 7416 (los protegidos reciben min(necesidad, lo que queda) y se marca `falta`; el resto se reparte hacia abajo; la colación es individual; `.alcanza`) | POR-R6 (4) FAIL → PASS | resuelto |
| R5-15 | Mayorista sin datos | Congelar = sin límite; vida útil 0 o consumo «100» como texto → «conviene»; el pan se leía como «asado» (4–12 meses de congelador); fechas inválidas o futuras aceptadas | `F3.evaluaGranel` 481 (`vidaCongeladoDias` obligatorio, consumo numérico, días > 0), `granelDe` 2101 (`leePrecio`, `fechaValida` 6662, fecha ≤ hoy), `plazoMinDias` 6660 (el mínimo del rango), `claveConserva` 6669 (« asados? », ya no calza con «amasado») | GRA-R6 (6) FAIL → PASS; 3 controles PASS → PASS | resuelto |
| R5-16 | Fechas civiles y cambio de hora | — (`ced9c81` ya usaba la fecha de Santiago) | sin cambios: `hoyISO` 329, `mesCivil` 416 | FEC-R6 (4) PASS → PASS: equipo en UTC, abril y septiembre de 2027, compra del sábado 23:30, meses de 30 y 31 días | verificado, sin defecto |
| R5-17 | Accesibilidad real | — | sin cambios | A11Y-R6: zoom 200/400 % (equivalente CSS), teclado completo, foco visible, árbol de accesibilidad de Chromium, Android emulado: PASS; zoom de ventana con Ctrl + **NOT_RUN**; Safari/WebKit y lector real **BLOCKED** | verificado lo posible |
| R5-18 | Esperados independientes | — | IND-R6: kcal y proteína, dinero de la semana y lote, calculados en Node sin funciones de la app | IND-R6 (3) PASS → PASS | verificado |
| R5-19 | Límite de 2 MiB | Quedaban 22.370 bytes; el código nuevo ocupó ~23 KB | `scripts/tamano_html.mjs` (vigila el tamaño; falla con < 4 KB); `docs/MODULOS.md` (separación por etapas, sin quitar funciones); 66 comentarios largos de rondas anteriores acortados (−9.806 bytes, *tokens* del código idénticos según acorn) | `node scripts/tamano_html.mjs` → quedan 8.344 (OK) | propuesto (no aplicado) |

### 12.3 Decisiones de esta ronda
- **Una etiqueta sin revisar no es segura.** Ningún producto envasado del supermercado entra en un menú si alguien del
  hogar tiene alergias y su etiqueta no está revisada. Hay una sola excepción: un producto fresco de un ingrediente
  (verduras, frutas, huevos, carnes y pescados sin palabras de elaborado), cuyo alérgeno es el propio alimento.
- **La protección no se pierde al combinar.** Si dos equipos tienen una edad distinta y una de ellas es desconocida, el
  resultado queda desconocido (protegido) y por revisar. Una situación protegida gana a una que no lo está.
- **Pagos asignados uno a uno.** Un pago cubre como máximo su monto. Lo que falta sigue contando, salvo que confirmes
  la diferencia con el botón.
- **Consumos como eventos.** La cantidad de un lote = base − suma de consumos. Una corrección a mano empieza una base
  nueva.
- **Congelar no es para siempre.** Se usa el plazo mínimo de la tabla de conservación. Si no hay plazo, no hay
  recomendación.

### 12.4 Pruebas antiguas tocadas (con motivo; ninguna aserción se quitó)
- **ronda3 C5 (granel).** Al caso «conviene» se le agrega `vidaCongeladoDias: 90`. Antes congelar implicaba duración
  ilimitada, y R5-15 lo prohíbe. El resultado esperado sigue siendo el mismo.
- **ronda3 C6 («ya lo anoté»).** Ahora comprueba el reparto exacto: lo parcial = 20.000 − min(20.000, monto del pago).
  Luego confirma la diferencia con el botón y espera 0. La prueba es más estricta que antes, porque el pago de otra
  cantidad ya no puede cerrar el compromiso por sí solo (R5-06).
- **ronda4 HOG-R4 (menú de menor costo con integrantes protegidos)** pasa de PASS a **NOT_RUN**. Con la regla de
  R5-05, ese menú ya no se puede formar con el catálogo de prueba: los productos envasados del supermercado no tienen
  la etiqueta revisada y el hogar tiene una alergia al maní. La app lo explica en pantalla. Como no hay menú, no se
  puede comprobar el paso a la semana. **No se cambió la prueba para forzarla.** Queda pendiente un catálogo de prueba
  con etiquetas revisadas.
- **pytest `test_vencido_no_cuenta_como_disponible`.** La prueba copia unas pocas funciones de la app. Se le agregan
  las nuevas que usa el descuento al cocinar (`registraConsumo`, `uid` y `hashTxt`). Las aserciones no cambian.
- **ronda3, primera corrida.** C2 falló por un tiempo de espera de 10 s (`#cf-si`) mientras la máquina corría pytest.
  Pasó 11/11 corriendo solo y en la corrida completa siguiente, que es la guardada en `resultado_ronda3.json`.

### 12.5 Lo que todavía necesita pruebas reales
- Sincronización entre dos teléfonos reales contra el **D1 de Cloudflare** (NOT_RUN).
- **Zoom de ventana con Ctrl +** (NOT_RUN; se usó el equivalente CSS).
- **Safari/WebKit**, lector de pantalla y teléfonos reales (BLOCKED).
- Asignación de stock entre semanas y calendario completo: es del PR #5, que no se integró por instrucción (C01/C02 FAIL).
- Protocolo nutricional validado: sigue en `null`.
- Separación modular (R5-19): está propuesta en `docs/MODULOS.md`. Debe hacerse antes de la próxima función grande.

### 12.6 Matriz de 34 casos (generada por `python3 qa/fase3/tabla_md.py`)
Commit analizado `6ea7441` · HTML `/Mi alimentacion v1.4.html` sha256[:12] `fc8ddd974a6c` (igual al commit: sí) · snapshot `snap-9388094d3703-055b1c5074b9-0b016e84e264-1b2552a548a2` · reloj 2027-01-04T10:00:00-03:00 America/Santiago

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

## 13. Séptima ronda — estabilización integral (mandato del propietario sobre `6ea7441` + evidencia `0a84e4a`)

**Alcance:** solo estabilización. No se fusionó el PR #4, no se publicó ni desplegó y no se tocó el PR #5. Tampoco se
agregaron funciones ajenas ni se quitaron funciones para ganar espacio. Todos los perfiles son sintéticos.

**Método:**
- Cada hallazgo se **reprodujo primero en `6ea7441`**. Para eso se armó una copia exacta con
  `git archive 6ea7441 app` y sobre ella se corrió `qa/fase3/ronda7.mjs --app=…`; el resultado está en
  `resultado_ronda7_antes.json`.
- Después se corrigió el código y se repitió la misma prueba sobre el código nuevo (`resultado_ronda7.json`).
- Los valores esperados se calculan en la prueba, no con la función probada. No hay comprobaciones de solo existencia,
  de solo «no lanza error», de «no es nulo» ni de comparar una cosa consigo misma.

### 13.1 Commits, huellas y tamaños

**Commits de código:**

| Commit | Contenido |
|---|---|
| `d3a49f6` | Datos fuera del HTML, conjunto versionado |
| `ad24f07` | Bloque 1 |
| `1e9a77b` | Bloques 2 y 3 |
| `d51f23b` | Bloque 4 |
| `add185f` | Service worker |
| `b8e3b22` | Simulaciones y medición |

El commit de evidencia y documentación es el que contiene esta sección.

**Huellas SHA-256 del código:**

| Archivo | SHA-256 |
|---|---|
| `app/Mi alimentacion v1.4.html` | `77234519cb49d8c9902e0991e3c51cac9787b4aaa095910f94e930f605b0a6be` |
| `app/sw.js` | `e1eb94e58bd738b7…` |
| `app/datos/incrustados.js` | `52e9921b56463753…` (huella interna de datos `86f0cfb184c7`, sin cambios) |

**Huellas de las pruebas (SHA-256, primeros 16 caracteres):**

| Archivo | Huella |
|---|---|
| `ronda7.mjs` | `ff9ecbd51fa11ee9` |
| `medicion_r7.mjs` | `18d647bf350cad44` |
| `ronda6.mjs` | `768fb4f01f3600ad` |
| `ronda5.mjs` | `3d3cb36fb19ae5fc` |
| `ronda4.mjs` | `5e51034f0171dc26` |
| `ronda3.mjs` | `65b4e081639432cb` |
| `matriz.mjs` | `221da6f4302bed9f` |
| `scripts/datos_app.py` | `61ae1d05634df188` |

ronda3, ronda4, ronda5 y matriz no se modificaron en esta ronda. **Corrección (8.ª ronda):** aquí decía que
`ronda6.mjs` tampoco se modificó, y eso era falso. `git diff 6ea7441 b8e3b22 -- qa/fase3/ronda6.mjs` muestra dos
cambios: (1) el control positivo de F3-R6 pasó de `compra:{estado:"dentro", exacto:true}` a
`compra:F3.estadoCompra({maximo:100, conocido:50})` (explicado en §13.6), y (2) se agregó un caso nuevo de R5-07
(boleta duplicada ya resuelta que recibe una corrección posterior de la otra copia: 22.000 debe seguir visible). Ninguna
aserción anterior se quitó.

**Tamaños y medición** (`scripts/tamano_html.mjs` y `qa/fase3/medicion_r7.mjs --n=5`, mediana de 5 cargas, Chromium; resultado en `qa/fase3/medicion_r7.json`):

| Medida | Antes (`6ea7441`) | Después | Cambio |
|---|---|---|---|
| HTML (límite 2 MiB) | 2.088.808 bytes (99,6 %, quedaban 8.344) | 786.827 bytes (37,5 %, quedan 1.310.325) | −62,3 % |
| Módulo de datos `datos/incrustados.js` | (dentro del HTML) | 1.336.030 bytes, huella `86f0cfb184c7` | — |
| `sw.js` | 2.155 bytes | 7.605 bytes | — |
| Conjunto (HTML + módulos) | 2.088.808 | 2.122.857 | +1,6 % |
| Tiempo hasta «lista» (mediana) | 155 ms | 132 ms | −14,8 % |
| Memoria JS usada | 4.169.164 bytes | 4.175.812 bytes | +0,2 % |
| Arranque sin internet (tras primera visita) | arranca, 167 ms | arranca, 119 ms | — |

Parte del HTML nuevo: código de la app 759.655 bytes (motor F3 35.444), HTML y CSS 27.172. Los tiempos dependen del
equipo y varían entre corridas; en una corrida de prueba anterior dieron 218 → 167 ms.

### 13.2 Resultados (PASS / FAIL / NOT_RUN / BLOCKED, por separado)

| Suite | Total | PASS | FAIL | NOT_RUN | BLOCKED | Detalle |
|---|---|---|---|---|---|---|
| ronda7 **antes** (`6ea7441`) | 109 | 48 | **59** | 1 | 1 | `resultado_ronda7_antes.json`. Hay 3 comprobaciones menos porque SW-R7 no puede correr los escenarios del módulo en una versión que no lo tiene |
| ronda7 **después** | 112 | 111 | 0 | 0 | 1 | `resultado_ronda7.json`; BLOCKED = lector de pantalla real y Safari |
| ronda6 | 81 | 78 | 0 | 1 | 2 | igual que en `6ea7441` |
| ronda5 | 55 | 53 | 0 | 1 | 1 | igual |
| ronda4 | 87 | 82 | 0 | 4 | 1 | igual; HOG-R4 sigue NOT_RUN y lo cubre HOG-R7 |
| ronda3 | 101 | 99 | 0 | 1 | 1 | igual |
| matriz (34 casos) | 34 | 26 | 2 | 5 | 1 | C01/C02 (calendario mensual) fallan porque están en el PR #5, que no se integra |
| pytest | 93 | 92 | 0 | 1 omitida | — | 2 extracciones de texto ajustadas (§13.5) |
| auditoría de la app | — | 0 errores | — | — | — | LCP 496 ms, CLS 0, contraste malo 0, botones < 44 px 0, letra < 11 px 0 |

Por grupo, antes → después:

| Grupo | Antes | Después |
|---|---|---|
| SEG-R7 | 1/8 | 8/8 |
| PLA-R7 | 2/4 | 4/4 |
| ALE-R7 | 6/14 | 14/14 |
| EST-R7 | 2/10 | 10/10 |
| NUT-R7 | 1/5 | 5/5 |
| SYN-R7 | 2/10 | 10/10 |
| FIN-R7 | 3/10 | 10/10 |
| PRE-R7 | 2/8 | 8/8 |
| INV-R7 | 6/12 | 12/12 |
| HOG-R7 | 5/5 | 5/5 |
| SW-R7 | 2 PASS / 3 FAIL / 1 NOT_RUN | 9/9 |
| SIM-R7 | 16/17 | 16/17 (1 BLOCKED) |

SIM-R7 (simulaciones A–L) pasa también en `6ea7441`: ahí se revisan reglas de extremo a extremo que ya cumplía el
código anterior. Los hallazgos se prueban en los otros grupos.

**Entorno:**
- Contenedor Linux.
- Node 22.
- Chromium sin interfaz (Playwright), con el service worker real de Chromium en `localhost`.
- Python 3 con pytest.
- Servidor de sincronización: `worker/index.js` del repositorio, sobre SQLite en memoria.

**No se probó** (y no se declara probado):
- el D1 real de Cloudflare;
- Safari o WebKit de iPhone, ni Firefox;
- VoiceOver, TalkBack y NVDA;
- teléfonos reales.

### 13.3 Los 31 hallazgos

Leyenda de la columna «antes → después»: número de comprobaciones de `ronda7.mjs` que llevan el ID, en `6ea7441` y
en el código nuevo. Las líneas son las del HTML nuevo.

| ID | Prior. | Estado inicial | Causa | Reproducción (en `6ea7441`) | Corrección | Archivo:línea nueva | Prueba negativa | Antes → después | Estado final | Riesgos |
|---|---|---|---|---|---|---|---|---|---|---|
| R6-01 | P0 | Abierto | La primera bajada (GET) reemplazaba las preferencias locales | Una alergia («maní») agregada durante la primera conexión se perdía | La primera sincronización une los registros de seguridad (`uneSeguridad`), conserva lo agregado durante el GET y anota el aviso | HTML:5798 (`uneSeguridad`), 5818, 5986 | SEG-R7 «R6-01 …» + control | 0/2 → 2/2 | Resuelto | — |
| R6-02 | P0 | Abierto | Los avisos de seguridad vivían en `S.prefs` y otro `aplica` de prefs los pisaba | Con dos conflictos (edad del titular y de una integrante), un cambio de presupuesto borraba los avisos | Los avisos se guardan aparte (`ma_seg_revisar`) y se reinyectan en cada `aplicaSeccion` de prefs (`avisosSeguridad`, `reinyectaAvisos`) | HTML:5772, 5783–5785 | SEG-R7: un aviso por conflicto, persiste tras cambiar el presupuesto y recargar, «Ya lo revisé» | 0/3 → 3/3 | Resuelto | — |
| R6-03 | P0 | Abierto | `frescoSinEtiqueta` aceptaba cualquier nombre de Verduras/Frutas/Carnes | Pollo inyectado, «con solución», condimentado o marinado pasaba sin etiqueta con alergia a la soya | Solo frutas y verduras cuyo nombre son únicamente palabras de la categoría y de cantidad; carnes, pescados y huevos siempre exigen etiqueta revisada con restricciones | HTML:3685–3686 | ALE-R7: 5 pollos + mezcla de tomate (deben bloquearse) + tomate (control) | 3/7 → 7/7 | Resuelto | Hogares con alergias verán más «precio desconocido» en carnes hasta revisar etiquetas |
| R6-04 | P0 | Abierto | `textoIngredientes` miraba solo el nombre | Un alérgeno declarado en `alerg`, `ingredientes` o `trazas` no bloqueaba | `textoSeguridad` (nombre, nombre original, ingredientes, alérgenos) y `textoTrazas`; las trazas dan «puede contener X» | HTML:1770 (`restriccionProducto`), 7615 | ALE-R7: trazas, alerg, ingredientes, control | 2/4 → 4/4 | Resuelto | — |
| R6-05 | P0 | Abierto | `opcionesCompra` y la mediana de `aplicaSuperWeb` elegían el producto más barato sin mirar compatibilidad | Con maní en el hogar, el precio de referencia salía de un producto con maní | `productoSeguro` filtra antes del precio; si la tienda solo tiene productos incompatibles, no ofrece opción | HTML:1001, 1006 | ALE-R7: referencia 3000, solo incompatibles, sin alergia | 1/3 → 3/3 | Resuelto | — |
| R6-06 | P0 | Abierto | `estadoPlan` aceptaba compras contradictorias (dentro y no exacto, desconocidos > 0, exceso, NaN…) | 8 compras contradictorias aprobaban el plan con adecuación PASS | `F3.compraCoherente` exige estado, exactitud, 0 desconocidos, mínimo finito y saldo coherente | HTML:500, 507 | EST-R7: 8 contradictorias + 2 controles | 2/10 → 10/10 | Resuelto | — |
| R6-07 | P1 | Abierto | La diferencia confirmada no quedaba atada al pago | Con $8.000 / $1.000 / $7.000 confirmados, al corregir el pago a $1 seguía «pagado» | La confirmación guarda una foto (`fotoDiferencia`: monto, cubierto y versión del monto de cada pago); si algo cambia deja de valer. Anular y restaurar sin cambiar el monto no la invalida | HTML:5228–5233 | FIN-R7: pago corregido a $1 → «parcial», faltan $7.999; anular → no «pagado» | 0/2 → 2/2 | Resuelto | Las confirmaciones antiguas sin foto dejan de valer: hay que confirmar de nuevo |
| R6-08 | P1 | Abierto | Solo se vinculaba el último compromiso de cada alimento | Con dos compras pendientes del mismo producto, el diálogo mostraba una sola | Vínculo por id de compromiso (`vinculaPagoComp`); el diálogo lista todos los pendientes con casillas | HTML:5210–5217 | FIN-R7 (clic real): 2 casillas, ambas pagadas, 0 pendiente | 0/1 → 1/1 | Resuelto | — |
| R6-09 | P1 | Abierto | El historial de una boleta se ordenaba por la hora del teléfono | B, con el reloj atrasado, veía y corregía después de A y perdía su corrección | Cada evento lleva una versión causal `l` (máximo visto + 1) y se ordena por `l`, luego hora y luego id | HTML:5853–5855 | SYN-R7: corrección y restauración con el reloj de B 2 días atrasado | 0/2 → 2/2 | Resuelto | — |
| R6-10 | P1 | Abierto | Un compromiso NULL se contaba como $0 y «exacto» | `finanzas` y `saldoPeriodo` daban «dentro/exacto» con marcado o pendiente desconocido | Marcado NULL = desconocido; pendiente NULL → saldo como máximo, `exacto:false`; vista del mes igual | HTML:626 y `finanzas` | FIN-R7: 2 del motor + 1 de pantallas | 1/3 → 3/3 | Resuelto | La comprobación de pantallas ya pasaba en `6ea7441` |
| R6-11 | P1 | Abierto | «Sin límite» escondía costos desconocidos o por revisar | Con el pago de una compra anulado, el estado era «sin límite» a secas | Nuevo estado `sin_limite_incompleta`; el desglose se muestra | HTML:419, 663, 5293 | FIN-R7 | 0/1 → 1/1 | Resuelto | — |
| R6-12 | P1 | Abierto | Cada ruta leía el precio a su manera (`n()` aceptaba «1,99», texto→0, NaN→0) | «1,99» pasaba como $1,99; «abc», NaN o ∞ costaban $0 (gratis); «$ 1.990» no se leía | `precioRegistro` = `F3.leePrecio` en costo por gramo y por unidad, dónde comprar, envase mínimo, mayorista y exportación; gratis solo con `gratis:true` | HTML:915 | PRE-R7: 5 formatos válidos, 19 entradas malas, NaN/∞ numéricos, gratis vs 0 sin marca | 0/3 → 3/3 | Resuelto | Precios calculados por la app (medianas) pueden tener decimales y se aceptan; lo que escribe la persona con decimales se rechaza |
| R6-13 | P1 | Abierto | `compraConStock` sumaba 0 por los pasos sin precio | Con precio NULL o envase de tamaño 0, el total era $0 | Con un paso sin precio o sin tamaño: desembolso, consumido, envases y stock = null | HTML:406 | PRE-R7: null, «abc», NaN, 0; envase 0 | 0/2 → 2/2 | Resuelto | — |
| R6-14 | P0 op. | Abierto | Lo comido por la persona seguía el factor del perfil, no el reparto real | Con 1 porción y protegidas que la usaban toda, se contaban 400 kcal | `partePersona` = mínimo entre lo planificado (`ajuste`) y lo asignado por `repartoComida`; colación individual = todo | HTML:7703 | NUT-R7: 1 porción → 0; 3 porciones ×0,8 → 320 kcal; 1,8 porciones → 80 kcal; colación 600; consumido ≠ planificado | 1/5 → 5/5 | Resuelto | — |
| R6-15 | P1 | Abierto | Redondeo temprano en los lotes | 1 kg − 3 g quedaba en 1 kg | `R6D` (precisión 1e-6) en `calcLote`, consumos y `recalculaLote` | HTML:2119 | INV-R7: 997 g; 5 × 0,1 g → 996,5 g | 0/1 → 1/1 | Resuelto | — |
| R6-16 | P1 | Abierto | Coincidencia de texto suelta; precios viejos; espacio sin cantidad contado como libre | «Pan de carne», «filete de tofu», «huevo de chocolate», «salsa de carne» y «papas molidas» recibían plazos de carne o huevo; con un precio de hace 2 años se recomendaba el mayorista; un paquete sin cantidad en el congelador contaba como vacío | Exclusiones antes de asignar plazo y «molid» solo con carne; mayorista solo con precios ≤ 60 días y sin oferta vencida; espacio desconocido si algo no tiene cantidad | HTML:6928, 2200–2207 | INV-R7: 7 nombres + 4 controles; precio viejo; 30-feb; congelador 0; sin cantidad; consumo desconocido | 4/7 → 7/7 | Resuelto | Congelador en 0, fecha inválida y consumo desconocido ya se comportaban bien en `6ea7441` |
| R6-17 | P1 | Abierto | Una boleta con dos ids perdía la historia del perdedor | La misma boleta anotada en dos equipos quedaba con la historia de uno solo | En `normalizaDinero` la canónica une la historia de ambas (`de: id`) y guarda el id descartado como `alias`; `gastoDeRef` y `pagoIdentificable` lo reconocen | HTML:5184, 5888 | SYN-R7 | 0/1 → 1/1 | Resuelto | — |
| R6-18 | P1 | Abierto | El inventario se evaluaba en `FECHA` (el día mirado en pantalla) | Mirando un día pasado y cocinando ahora, se descontaba arroz que venció ayer | `loteAptoEn(x, fecha)`; cocinar ahora usa `hoyISO()`; la lista y la caja usan la fecha de cada comida | HTML:2043, 2152 | INV-R7: vencido ayer, llega pasado mañana, control vigente, lista por fecha | 2/4 → 4/4 | Resuelto | — |
| R6-19 | P0 riesgo | Abierto | Validación del plan por sección, antes de tener las alergias | Una receta corregida quedaba bloqueada para siempre si llegaba antes que la alergia | Cuarentena (`ma_plan_cuarentena`) con bloqueo provisional; `cierraCuarentena(final)` decide al final | HTML:6067, 6087 | PLA-R7 + control | 1/2 → 2/2 | Resuelto | — |
| R6-20 | P0 riesgo | Abierto | El `catch` de una sincronización vieja tocaba la cuenta nueva | Un error tardío de la cuenta X marcaba errores en Y | El `catch` exige `!e.cancelada && vigente()`; las entradas de cuarentena llevan su `codigo` | HTML:6058–6059 | PLA-R7 | 0/1 → 1/1 | Resuelto | — |
| R6-21 | P1 riesgo | Abierto | La migración v1 reemplazaba alergias y seguridad | Un equipo v1 borraba alergias locales | Las rutas v1 usan `conSeguridad` (unión) | HTML:5818–5823 | SEG-R7: equipo nuevo y equipo antiguo | 0/2 → 2/2 | Resuelto | — |
| R6-22 | P1 riesgo | Abierto | Tope de 5.000 lápidas | Con 5.100 registros borrados, 100 volvían | Lápidas `[L, equipo, fecha]`, descartadas solo con más de 400 días | HTML:5657 | SYN-R7 | 0/1 → 1/1 | Resuelto | Un equipo desconectado más de 400 días podría devolver algo borrado |
| R6-23 | P1 riesgo | Abierto | Corrección a mano y consumo simultáneos | 700 g puestos a mano + 200 g consumidos en otro equipo daban 800 g | Base nueva con `prev` y `vistos`; `uneLote` suma los consumos no vistos y anota `reconcilia`; dos correcciones a la vez → `revisarCantidad` | HTML:2124, 2136 | SYN-R7: 500 g en ambos + reconciliación | 0/1 → 1/1 | Resuelto | — |
| R6-24 | P1 riesgo | Abierto | `uid` dependía de la hora y de `Math.random` | 4 repetidos en 200.000; dos equipos en el mismo instante con la misma secuencia daban 1.000 iguales | `uid` = hora + 64 bits de `crypto.getRandomValues` + contador | HTML:353 | SYN-R7: 200.000; mismo instante y mismo `Math.random`; borrar y recrear | 1/3 → 3/3 | Resuelto | — |
| R6-25 | P1 riesgo | Abierto | El mismo compromiso cambiado en dos equipos: ganaba uno | Pagos de $3.000 y $4.000 vinculados a la vez: quedaba uno solo | `uneCompromiso` une los pagos por referencia y toma la diferencia más reciente | HTML:5237, 5749 | SYN-R7: cubre $7.000, faltan $1.000 en ambos | 0/1 → 1/1 | Resuelto | — |
| R6-26 | P1 riesgo | Abierto | La fecha contable de la compra planificada cambiaba con cada versión del plan | Cambiar una receta el miércoles movía la compra del lunes | La fecha se fija por semana civil real; los cambios se anotan en `fechaPlanHist`; un cambio en una semana posterior es una compra nueva | HTML:5255 | FIN-R7 + CAL-R4 (ronda4) | 0/1 → 1/1 | Resuelto | — |
| R6-27 | P2 | Abierto | (sospecha) Reserva y presupuesto 0 / sin límite incoherentes | 0 → «excede» $1.000; sin límite → «sin límite»; reserva $3.100 y semana $6.300 ya eran correctos en `6ea7441` | Ninguna (no hacía falta) | — | FIN-R7 R6-27 | 1/1 → 1/1 | No reproducido con evidencia | — |
| R6-28 | P2 | Abierto | Una tienda elegida que luego se desactiva | «Solo Jumbo» con Jumbo desactivada dejaba la lista vacía sin aviso | `soloTiendaActiva`, `tiendaElegida` y aviso visible `tiendasElegidasInactivas` | HTML:894–896 | PRE-R7 | 0/1 → 1/1 | Resuelto | Los precios PAGADOS de una tienda desactivada siguen contando como tu historial (decisión ya documentada) |
| R6-29 | P1 prueba | Abierto | `ronda6.mjs` 304–308 aceptaba resultados aproximados | — (el motor ya daba 1.990 / 995 / 500) | Prueba estricta: desembolso 1.990, costo 995 y 500 g exactos, más un control con stock | — | PRE-R7 R6-29 ×2 | 2/2 → 2/2 | Resuelto (prueba fortalecida; el motor ya era correcto) | — |
| R6-30 | P1 prueba | Abierto | HOG-R4 quedaba NOT_RUN porque el menú no se armaba (etiquetas sin revisar) | En `6ea7441` el comportamiento era correcto; faltaba la prueba | HOG-R7, escenario A (productos verificados: se arma sin maní y no reemplaza la semana con protegidas, 1,6 porciones intactas) y escenario B (seguridad desconocida: no se aprueba) | — | HOG-R7 | 4/4 → 4/4 (más 1 de preparación) | Resuelto (cobertura recuperada) | ronda4 HOG-R4 sigue con su NOT_RUN histórico; lo cubre HOG-R7 |
| R6-31 | P1 | Abierto | Separación modular sin pruebas del service worker | En `6ea7441`: una pestaña vieja escribía sobre los datos de la nueva (presupuesto 45.678 → 1); los escenarios del módulo no existían | El conjunto se guarda completo o nada; el módulo debe calzar con su huella; un service worker solo guarda el HTML de su versión; se conserva la versión anterior; sin internet se abre la última versión completa; la pestaña vieja queda «solo para mirar» | `app/sw.js`; HTML:307–339 | SW-R7: 6 escenarios en 9 comprobaciones | 2 PASS / 3 FAIL / 1 NOT_RUN → 9/9 | Pendiente de validación externa | Probado solo en Chromium: falta Safari de iPhone y teléfonos reales |

**P0 o de riesgo alto abiertos: 0.** R6-31 (P1) queda pendiente de validación externa en Safari y en teléfonos.

### 13.4 Motores únicos y ejemplo obligatorio

Una sola función decide cada tema en todas las pantallas:

| Tema | Motor único |
|---|---|
| Compatibilidad | `compatibilidad` / `restriccionProducto` / `productoSeguro` |
| Precios | `precioRegistro` → `F3.leePrecio` |
| Presupuesto | `F3.finanzas`, `finanzasSemana`, `F3.finanzasAlternativa` |
| Pagos | `asignacionPagos`, `estadoPagoCompromiso` |
| Inventario por fecha | `loteAptoEn` / `F3.loteApto` / `F3.asignaLotes` |
| Porciones | `repartoComida` / `partePersona` |
| Nutrición | `metas`, `adecuacionPlan` |
| Identidad | `uid`, `normalizaDinero` y sus alias |
| Sincronización | `combinaSync` (`uneSeguridad`, `uneLote`, `uneGasto`, `uneCompromiso`) |

Ejemplo del propietario (FIN-R7), con los esperados calculados en la prueba:

| Dato | Monto |
|---|---|
| Presupuesto | 40.000 |
| Pagado | 30.000 |
| Compromisos | 8.000 |
| Alternativa | 5.000 |
| Total | 43.000 |
| Exceso | 3.000 |

`F3.finanzasAlternativa` da «excede». Con el plan vigente (compra pendiente de $20.000), las pantallas Semana, Compras
y Presupuesto dan el mismo estado «excede», el mismo exceso de 18.000 y el mismo pagado de 30.000. **Inicio no muestra
el desglose financiero**, así que no se compara.

### 13.5 Simulaciones A–L (SIM-R7)

| Simulación | Qué se comprueba | Resultado |
|---|---|---|
| A · adulto con presupuesto limitado | Nunca «dentro» con compra desconocida o sobre el máximo; si no cabe, lo dice | PASS |
| B · deportista | La meta adicional no es necesidad clínica; el protocolo sigue desactivado; sin adecuación, «no confirmado» | PASS |
| C · familia | 1,6 porciones protegidas exactas en cada comida | PASS |
| D · alergia | Ningún ingrediente con maní en el plan armado | PASS |
| E · 15 años | Sin metas (kcal y proteína nulas); el menú por metas se rechaza con aviso | PASS |
| F · mayorista | Con presupuesto /bin/bash no se recomienda | PASS |
| G · boleta | El costo pasa al precio pagado | PASS |
| H · dos equipos | Remite a SYN-R7 y SYNC-R6, que lo prueban con el servidor | PASS (la unión real está en SYN-R7 y SYNC-R6) |
| I · cambio de mes y año | Semana 28-dic → 3-ene = 0.000; febrero sin presupuesto ≠ /bin/bash; marzo 0 = /bin/bash; sin límite = null; horario de Santiago del 4-abr-2027 | PASS ×2 |
| J · presupuesto .000 | «No encontré un plan adecuado…» visible, no «dentro» | PASS |
| K · accesibilidad | 320 px, zoom 200 % y letra 200 % sin desborde, con nombres; 25 Tab con foco visible | PASS ×4; lector real BLOCKED |
| L · respaldo | Exportado → importado con clic real en un equipo nuevo → recarga: datos intactos | PASS |

### 13.6 Cambios a pruebas históricas (sin bajar la cobertura)

**ronda3 C5 (mayorista):**
- `7688def`: el caso «más barato» pasó de `conviene===true` a `conviene===null && ventajaPrecio===true`.
  - Motivo: R3/R4-B4. Ser más barato sin un presupuesto conocido no prueba que sea factible.
  - Cobertura: la aserción nueva exige dos cosas donde antes se exigía una.
  - Evidencia: ronda3 C5 16/16.
- `6ea7441`: el caso «conviene» agregó `vidaCongeladoDias:90`.
  - Motivo: R5-15. Congelar no da una duración ilimitada.
  - Cobertura: la negativa sin plazo está en GRA-R6 (9/9).

**ronda3 C6:** sin cambios en sus aserciones. Solo cambió la forma de esperar el diálogo: en `7688def` se pasó de
300 ms fijos a esperar `#cf-si`.

**ronda4 HOG-R4:**
- `ced9c81` cambió la regla de porciones. Antes todo se redondeaba a cuartos (3,6 → 3,5); ahora lo protegido es exacto
  y solo tu parte se redondea hacia arriba.
- La aserción nueva es más estricta: exige el hogar exacto 3,6 y que lo tuyo sea ≥ lo planificado.
- Su NOT_RUN histórico (el menú con protegidas) **no se tocó**; se recuperó en HOG-R7 (R6-30).

**`tests/test_qa_fase2.py::test_vencido_no_cuenta_como_disponible`:**
- Las 4 aserciones son idénticas desde `dc7d1e4`: t = {hay, 300}, leche 1000, vencido intacto 1000 y bueno 200,
  porVencer = [b].
- `4dd3ded` agregó `verificado:true` a los lotes del ejemplo. Desde F06 un lote no verificado no cuenta; su negativa
  está en `test_qa_fase3.py` y en INV-R6.
- `0a84e4a` agregó funciones auxiliares que el código extraído necesita (`registraConsumo`, `agotadoLote`, `uid`).
  Las aserciones no cambiaron.

**Esta ronda, `tests/test_qa_fase2.py` (extracción de texto, sin cambiar aserciones):**
- `test_vencido_no_cuenta_como_disponible`:
  - extrae `descuentaReceta(rec, factor, fecha)` (R6-18);
  - extrae `uid` como bloque de dos líneas con `UID_N` (R6-24).
- Con el texto antiguo la prueba fallaba al no encontrar la función (no por el comportamiento). Las 4 aserciones
  siguen idénticas y pasan.

**Esta ronda, otros cambios:**
- `ronda6.mjs` F3-R6, control positivo:
  - antes: `compra:{estado:"dentro", exacto:true}`;
  - ahora: `compra:F3.estadoCompra({maximo:100, conocido:50})`.
- `tests/test_qa_fase3.py::test_estado_plan_no_confirma_sin_protocolo`, r[2]: el mismo cambio.
- Motivo: R6-06. Un objeto incompleto ya no es una compra coherente. El control positivo necesita una compra real
  completa.
- Las aserciones negativas no cambiaron, y EST-R7 agrega 8 negativas nuevas.

### 13.7 Arquitectura y decisiones

1. **Datos fuera del HTML** (etapa 1 de `docs/MODULOS.md`, aplicada):
   - Archivo `app/datos/incrustados.js`, cargado con `?v=HUELLA` y `data-huella`.
   - Si falta o es de otra versión, el HTML no arranca ni escribe y ofrece «Reintentar».
   - La copia independiente de un solo archivo se sigue armando (`scripts/datos_app.py --copia`).
   - El motor F3 sigue dentro del HTML (etapa 2 no aplicada): son ~35 KB, la ganancia es poca y su extracción la usan
     pytest y la matriz.
2. **Service worker:**
   - Guarda el conjunto completo o nada y conserva una versión anterior.
   - Sin internet abre la última versión completa.
   - Las pestañas viejas se vuelven de solo lectura.
3. **Avisos de seguridad** guardados aparte (`ma_seg_revisar`), para que ningún `aplica` de preferencias los borre.
4. **Versiones causales** (`l`) en los eventos de dinero; lápidas por antigüedad (400 días).
5. **Fecha efectiva por uso** (comida del plan u hoy al cocinar), nunca el día mirado en pantalla.

### 13.8 Limitaciones y riesgos

- **No probado aquí:**
  - D1 real (NOT_RUN en ronda3, ronda4, ronda5 y ronda6);
  - Safari, VoiceOver, TalkBack y NVDA (BLOCKED);
  - teléfonos reales.
- **Accesibilidad a 195 px CSS (observación, no criterio WCAG):** con zoom 200 % en un teléfono de 390 px, la pantalla
  «Hoy» mide 294 px de ancho.
  - Los criterios usados (320 px, zoom 200 % de 1.280 px, letra 200 %) pasan.
  - Queda anotado y **no** corregido en esta ronda.
- **Tamaño:**
  - El HTML bajó un 62 %.
  - El conjunto (HTML + datos) **subió** un 1,6 %, por el código nuevo de las correcciones.
  - El «~20 % de espacio» del mandato se cumple para el HTML, que es el que tiene el límite de 2 MiB, no para el
    conjunto.
  - No se quitaron comentarios ni se minificó.
- **Efectos de las correcciones más estrictas:**
  - más «precio desconocido» para carnes en hogares con alergias;
  - confirmaciones de diferencia antiguas que hay que repetir;
  - el mayorista se recomienda menos (exige precios recientes y espacio conocido).
- **Protocolo de adecuación nutricional:** sigue **desactivado**. Ningún plan queda «apto» sin validación profesional.

## 14. Octava ronda — estabilización integral (mandato del propietario sobre `b8e3b22` + evidencia `44ba7bd`)

Veredicto recibido: NO FAVORABLE, con 24 hallazgos (R7-01 … R7-24) y 22 hallazgos de la sexta ronda reabiertos. Nada se
fusionó, publicó ni desplegó; el PR #5 no se tocó; no se agregaron funciones comerciales, recetas ni servicios.
`PROTOCOLO_NUTRICIONAL` sigue en `null`.

### 14.1 Qué se probó y cómo

- Punto único de ejecución: `node qa/fase3/ronda8.mjs` (19 grupos en `qa/fase3/r8/01…17_*.mjs`).
  - `--app=<carpeta>` sirve otra versión. `--worker=<archivo>` usa otro servidor. `--solo=GRUPO,…` corre solo algunos grupos.
  - Antes: `--app` = copia exacta de `b8e3b22` (sha256 del HTML `77234519…`, el mismo de §13.1). Servidor `b8e3b22`.
  - Después: el código de esta rama.
- Cada resultado (`resultado_ronda8_antes.json`, `resultado_ronda8.json`) guarda:
  - el sha256 completo del HTML, de los módulos y del service worker;
  - los archivos realmente servidos y si son o no los del repositorio;
  - el commit de las pruebas y su sha256, y los fixtures;
  - el servidor probado, Node, el sistema, Chromium, la zona y el reloj de prueba (America/Santiago, 2027-01-04 10:00),
    más la fecha real de la corrida.
- Cada comprobación tiene uno de estos estados, que se informan por separado:
  - **PASS**.
  - **FAIL**.
  - **AUSENTE**: la versión probada no tiene la función que el caso necesita. No es un fallo de comportamiento.
  - **NO_APLICA**: el escenario no corresponde a esa arquitectura, o está cubierto por otro grupo, que se indica.
  - **BLOCKED**: falta el entorno (Safari, lectores de pantalla, teléfonos).
  - **NOT_RUN**.
- Desde esta ronda, una condición que da `null` sin declarar AUSENTE, NO_APLICA, BLOCKED o NOT_RUN cuenta como FAIL. Antes
  contaba como «no ejecutada».
- Los esperados se calculan en la prueba (fórmulas, reglas y conteos escritos ahí), no se leen de la app.
- Cloudflare D1 real sigue **NOT_RUN**: el servidor de prueba es el `worker/index.js` real sobre SQLite en memoria.

**Commits de esta ronda** (todos en `qa/fase-3-p0`, sin fusionar):

| Commit | Contenido |
|---|---|
| `5029695` | Bloque A |
| `580a378`, `abcfc10` | Bloque B |
| `393cd4d` | Bloque C |
| `cc0dd50` | Bloque D |
| `02e2b65` | Bloques E/F |
| `ffe7384` | Bloque H |
| `a7835dd`, `508169b` | Robustez de las pruebas y corrección de §13.1 |
| `69231de` | Primeras correcciones de la regresión |
| `aa6fb3a` | Código final: reserva separada de la meta del planificador |

El commit de evidencia y documentación es el que contiene esta sección.

**Huellas SHA-256 del código final:**

| Archivo | SHA-256 |
|---|---|
| `app/Mi alimentacion v1.4.html` | `40c8aaa1d136fd36917dffabf0aa9478b6a8e9041c5097faa2aff65409a8289d` |
| `app/sw.js` | `f946f066a42a7097…` |
| `app/datos/incrustados.js` | `52e9921b56463753…` (sin cambios; huella de datos `86f0cfb184c7`) |
| `worker/index.js` | `84ec9a54d7dc2571…` |
| `qa/fase3/ronda8.mjs` | `d17023d286f253b1…` |

### 14.2 Resultados antes / después (generado por `python3 qa/fase3/tabla_r8.py`)

|---|---|---|
| PER-R8 | PASS 2 · FAIL 24 · AUSENTE 1 | PASS 27 |
| ALI-R8 | PASS 9 · FAIL 12 · AUSENTE 1 | PASS 22 |
| CTA-R8 | PASS 1 · FAIL 8 · AUSENTE 3 | PASS 12 |
| VER-R8 | PASS 3 · FAIL 5 | PASS 8 |
| BOR-R8 | PASS 2 · FAIL 6 | PASS 8 |
| CUA-R8 | PASS 3 · FAIL 2 | PASS 5 |
| FIN-R8 | PASS 2 · FAIL 24 · AUSENTE 1 | PASS 27 |
| PRE-R8 | PASS 1 · FAIL 6 | PASS 7 |
| BOL-R8 | PASS 5 · FAIL 6 | PASS 11 |
| INV-R8 | PASS 13 · FAIL 20 · AUSENTE 1 | PASS 34 |
| SIN-R8 | PASS 2 | PASS 2 |
| COH-R8 | PASS 2 · FAIL 8 | PASS 10 |
| INT-R8 | PASS 7 · FAIL 3 | PASS 10 |
| COP-R8 | PASS 10 · FAIL 1 | PASS 11 |
| ESQ-R8 | AUSENTE 1 | PASS 10 · NO_APLICA 1 |
| A11Y-R8 | PASS 6 · FAIL 2 · BLOCKED 1 | PASS 8 · BLOCKED 1 |
| SIM-R8 | PASS 54 | PASS 54 |
| PROP-R8 | PASS 11 · FAIL 4 · NO_APLICA 1 | PASS 15 · NO_APLICA 1 |
| REC-R8 | PASS 1 · FAIL 4 · AUSENTE 2 · NO_APLICA 1 | PASS 6 · AUSENTE 1 · NO_APLICA 1 |
| **Total** | **PASS 134 · FAIL 135 · BLOCKED 1 · AUSENTE 10 · NO_APLICA 2** | **PASS 287 · BLOCKED 1 · AUSENTE 1 · NO_APLICA 3** |

**Por hallazgo** (comprobaciones cuyo nombre lleva el ID; PASS/total):

| ID | Antes | Después |
|---|---|---|
| R7-01 | 1/26 (+1 no ejecutadas) | 26/26 |
| R7-02 | 6/12 (+1 no ejecutadas) | 12/12 |
| R7-03 | 2/9 | 9/9 |
| R7-04 | 0/11 (+3 no ejecutadas) | 11/11 |
| R7-05 | 3/8 | 8/8 |
| R7-06 | 2/8 | 8/8 |
| R7-07 | 3/5 | 5/5 |
| R7-08 | 1/16 | 16/16 |
| R7-09 | 0/4 (+1 no ejecutadas) | 4/4 |
| R7-10 | 0/3 | 3/3 |
| R7-11 | 1/4 | 4/4 |
| R7-12 | 1/7 | 7/7 |
| R7-13 | 5/11 | 11/11 |
| R7-14 | 9/11 | 11/11 |
| R7-15 | 1/11 | 11/11 |
| R7-16 | 0/2 (+1 no ejecutadas) | 2/2 |
| R7-17 | 3/10 | 10/10 |
| R7-18 | 2/2 | 2/2 |
| R7-19 | 2/10 | 10/10 |
| R7-20 | 54/54 | 54/54 |
| R7-21 | 6/8 | 8/8 |
| R7-22 | 6/9 | 9/9 |
| R7-24 | 0/1 (+1 no ejecutadas) | 10/11 (+1 no ejecutadas) |

R7-23 corresponde a COP-R8: sus nombres no llevan el ID. Pasó de 10/11 a 11/11.

R7-18 y R7-20 ya daban PASS en `b8e3b22`:
- Lo que fallaba era la prueba (SIM-R7 H no sincronizaba; las simulaciones no calculaban esperados propios), no la app.
- Las pruebas nuevas sincronizan de verdad y calculan por día y por integrante.
- La mutación M6 (quitar la protección por edad) se corre sobre PER-R8 y SIM-R8 y se detecta (28 comprobaciones
  fallan). El registro guarda solo ejemplos, así que no se afirma cuántas son de SIM-R8.

### 14.3 Los 24 hallazgos

Los números de línea son los del HTML nuevo (`app/Mi alimentacion v1.4.html`), salvo que se indique otro archivo.

| ID | Prior. | Causa | Corrección | Dónde | Prueba | Estado |
|---|---|---|---|---|---|---|
| R7-01 | P0 | Cada ruta combinaba la edad y la situación a su manera; la última escritura podía quitar la protección | Política única: con duda, protegido, sin metas, valores guardados, se resuelve solo a mano | `F3.edadNum` 508, `uneEdad` 538, `uneEtapa` 552, `resuelveConflicto` 568 | PER-R8 27 | Resuelto con evidencia |
| R7-02 | P0 | Dos composiciones distintas se concatenaban o una pisaba a la otra; la revisión de la etiqueta valía para siempre | Versión de composición; la revisión vale para esa versión; dos composiciones quedan en conflicto pendiente; una traza borrada sigue contando hasta confirmar | `versionComposicion` 8271 | ALI-R8 | Resuelto con evidencia |
| R7-03 | P0 | Cada pantalla evaluaba un producto con reglas distintas | Un motor por producto (`productoComoAlimento` 4036, `seguridadDe` 4049) en todas las rutas; bolsas, bandejas y preparados no son «frescos» | 4036–4072 | ALI-R8 | Resuelto con evidencia |
| R7-04 | P0 | Un solo espacio local para todas las cuentas | Datos por propietario `ma_8/<dueño>/…`; cambiar de cuenta guarda lo pendiente y cancela la sincronización en curso; datos sin cuenta solo se suman con una decisión | `cambiaDueno` 1113, `adoptaLocal` 1129 | CTA-R8 12, REC-R8 6 | Resuelto con evidencia |
| R7-05 | P0 | Una versión antigua real podía escribir con el formato viejo | El servidor rechaza (426) escrituras de protocolos anteriores; dos pestañas de la misma versión combinan registro por registro | `worker/index.js` 143–147 | VER-R8 8 (6ea7441 y b8e3b22 reales) | Resuelto con evidencia |
| R7-06 | P1 | Las lápidas caducaban a los 400 días según la hora del teléfono | Sin caducidad por hora local; lo eliminado que reaparece queda «por revisar», con «Restaurar» explícito | `anotaBorrado` 6116 | BOR-R8 8 | Resuelto con evidencia |
| R7-07 | P1 | La cuarentena podía reponer algo que otro equipo borró | Estados eliminada / reemplazada / bloqueada / repuesta; repone solo después de combinar el plan | `cierraCuarentena` 6671 | CUA-R8 5 | Resuelto con evidencia |
| R7-08 | P1 | El motor financiero no recibía la reserva elegida; la pantalla llamaba «reserva» a la meta del planificador | La reserva elegida (estricta 0–100 %) llega al motor y a la alternativa y se aparta una vez; desglose (bruto, reserva, operativo, total) en las tres pantallas. Sin elegir = 0 %. La meta del planificador (90 % del máximo sin reserva elegida) es aparte y tiene su nombre | `reservaSemanal` 928, `margenPlanificador` 944 | FIN-R8, COH-R8 | Resuelto con evidencia |
| R7-09 | P1 | Un gasto ilegible se apartaba sin efecto | Monto NULL, por revisar; el período deja de ser exacto; corregir, anular, restaurar y asignar fecha | `corrigeGastoInvalido` 866 | FIN-R8, PROP-R8 F5 | Resuelto con evidencia |
| R7-10 | P1 | Un precio gratis se perdía al guardar | `contratoPrecio` único (conocido / gratis / desconocido / contradictorio) | 1196 | FIN-R8 | Resuelto con evidencia |
| R7-11 | P1 | El motor aceptaba NaN, texto o negativos | Contratos estrictos en `compraConStock`, `estadoCompra`, finanzas y reparto mensual | F3 | FIN-R8 | Resuelto con evidencia |
| R7-12 | P1 | Precios de supermercado normalizados en cada ruta por separado | `normalizaProductoSW` en la entrada; tarjeta aparte; mediana solo con 3 o más datos | 4173 (y `porMedida` 3825) | PRE-R8 7 | Resuelto con evidencia |
| R7-13 | P1 | El estado de una boleta salía del orden de llegada | `estadoCausal` (prev / puntas); conflicto explícito sin orden causal | 6401 | BOL-R8 11, PROP-R8 Y3 | Resuelto con evidencia |
| R7-14 | P1 | El inventario del plan se calculaba en el día mirado (`FECHA`) | Fecha efectiva de cada comida (lunes del plan + día) | `enCasaMenuSemana` 4069, `demandasDe` 2355 | INV-R8, PROP-R8 I4 | Resuelto con evidencia |
| R7-15 | P1 | Mayorista «conviene» con finanzas inciertas | Dimensiones explícitas; con incertidumbre no confirma; aparta incompatibles y ofertas sin verificar | `evaluaGranel` 610, `granelDe` 2534 | INV-R8 | Resuelto con evidencia |
| R7-16 | P1 | Correcciones sucesivas borraban consumos de otro equipo | Ascendencia de bases; excesos y correcciones a la vez quedan por revisar | `uneLote` 2455, `corrigeCantidadLote` 2438 | INV-R8, REC-R8 4 | Resuelto con evidencia |
| R7-17 | P1 | Porciones ilegibles daban nutrientes ficticios | `porcionValida`; protegidos con todo su faltante; `alcanza` = null | `porcionValida` 8358, `repartoComida` 8362 | INV-R8, SIM-R8 | Resuelto con evidencia |
| R7-18 | P1 (prueba) | SIM-R7 H no sincronizaba | SIN-R8: dos equipos reales, ambos órdenes, tercer equipo y recarga | `r8/10_integracion.mjs` | SIN-R8 2 | Resuelto con evidencia (la app ya era correcta) |
| R7-19 | P1 | FIN-R7 no comparaba todas las pantallas | COH-R8: un escenario en 6 rutas con la misma compra, y 9 variantes | `r8/10_integracion.mjs` | COH-R8 10 | Resuelto con evidencia |
| R7-20 | P1 (prueba) | Simulaciones con métricas del propio planificador | SIM-R8: universo sintético cerrado; por día y por integrante; 8 escenarios y 7 perfiles | `r8/15_simulaciones.mjs` | SIM-R8 | Resuelto con evidencia (sin defecto de la app) |
| R7-21 | P2 | Accesibilidad parcial | A11Y-R8. Corrige: el foco vuelve al botón que abrió el diálogo aunque la pantalla se redibuje; Inicio cabe en 195 px | `cierraModal` 1520, CSS 259–267 | A11Y-R8 8 + 1 BLOCKED | Parcial (lectores de pantalla reales y Safari: BLOCKED) |
| R7-22 | P1 | Un módulo alterado con la misma huella arrancaba | `integrity` (SRI) en la etiqueta; el service worker comprueba el sha256 antes de guardar; `scripts/integridad.mjs --verificar` y `app/integridad.json` | HTML 307, `sw.js` 32–40 | INT-R8 10, SW-R7 9 | Resuelto con evidencia (Chromium) |
| R7-23 | P1 | La copia independiente no se había probado de punta a punta | COP-R8 en 13 pasos con `file://` y sin internet. Corrige: la copia incluye el catálogo y los precios por alimento | `scripts/datos_app.py` 36, 127 | COP-R8 11 | Resuelto con evidencia |
| R7-24 | P1 | Recuperación entre formatos sin probar con versiones reales | Esquema `ma_8/esquema`; la versión anterior no pisa `ma_8`; sus cambios se guardan aparte con aviso; un esquema posterior abre solo para mirar | `migraEsquemaLocal` 1020, `revisaVersionAntigua` 996 | ESQ-R8 10 + 1 NO_APLICA | Resuelto con evidencia (Chromium) |

**P0 abiertos: 0.** **P1 abierto nuevo: R8-N1.** Con menos presupuesto, la cobertura calórica del planificador baja 2,07 puntos frente a P01, y el límite de la matriz es 2. Detalle en §14.7. Pendiente de validación externa: Safari / WebKit de iPhone, VoiceOver, TalkBack, NVDA, teléfonos físicos
y Cloudflare D1 real.

### 14.4 Hallazgos de la sexta ronda reabiertos (Bloque G)

Todos se revisaron otra vez con las pruebas de esta ronda. Varios comparten causa con un R7, y entonces la corrección es
común. Se conservaron sus pruebas propias, y las suites históricas se volvieron a correr (§14.7).

| R6 | Tema | Causa común / qué se hizo en esta ronda | Evidencia 8.ª ronda | Estado |
|---|---|---|---|---|
| R6-01 | Primera sincronización | Política única de edad, situación y alergias (R7-01/02) en la primera conexión | PER-R8, ALI-R8; SEG-R7 | Resuelto con evidencia |
| R6-02 | Avisos de seguridad | Avisos por propietario: no se ven en otra cuenta ni se pierden (R7-04 E/G) | CTA-R8 | Resuelto con evidencia |
| R6-03 | Productos frescos | Motor único por producto (R7-03) | ALI-R8 | Resuelto con evidencia |
| R6-04 | Alérgenos y trazas | Composición versionada y «puede contener» sin tildes (R7-02/03) | ALI-R8; mutación M1 detectada | Resuelto con evidencia |
| R6-05 | Alternativas económicas | Motor único por producto en menú barato y por tienda; misma compra en las 6 rutas (R7-03, R7-19) | ALI-R8, COH-R8 | Resuelto con evidencia |
| R6-06 | Estados contradictorios | Contratos estrictos y una sola compra para todas las pantallas (R7-11, R7-19) | COH-R8, FIN-R8; EST-R7 | Resuelto con evidencia |
| R6-10 | Compromisos desconocidos | Gastos desconocidos que sí propagan la incertidumbre (R7-09) | FIN-R8, PROP-R8 F5 | Resuelto con evidencia |
| R6-11 | Incertidumbre sin límite | «Sin límite» con datos desconocidos sigue incompleto (R7-09, R7-19) | COH-R8 | Resuelto con evidencia |
| R6-12 | Validador único de precios | `contratoPrecio` y `normalizaProductoSW` (R7-10, R7-12) | FIN-R8, PRE-R8; mutación M2 detectada | Resuelto con evidencia |
| R6-13 | Totales desconocidos | Contratos estrictos (R7-11) | PRE-R8, COH-R8 | Resuelto con evidencia |
| R6-14 | Reparto de nutrientes | `porcionValida` y faltantes de los protegidos (R7-17) | INV-R8, SIM-R8, REC-R8 3 | Resuelto con evidencia |
| R6-16 | Compras mayoristas | Dimensiones explícitas (R7-15) | INV-R8 | Resuelto con evidencia |
| R6-17 | Boletas duplicadas | Estado causal (R7-13) | BOL-R8, PROP-R8 F1, REC-R8 5; mutaciones M4 y M10 detectadas | Resuelto con evidencia |
| R6-18 | Inventario por fecha | Fecha efectiva (R7-14) | INV-R8, PROP-R8 I4; mutación M7 detectada | Resuelto con evidencia |
| R6-19 | Cuarentena | Estados de la cuarentena (R7-07) | CUA-R8 | Resuelto con evidencia |
| R6-20 | Aislamiento entre cuentas | Espacio por propietario (R7-04) | CTA-R8, REC-R8 6 | Resuelto con evidencia |
| R6-21 | Migración v1 | Con versiones reales (R7-05). **Defecto nuevo hallado por PROP-R8 Y3 y corregido**: al combinar el dinero por la vía de la versión 1 (`combinaDinero`), el mismo gasto se resolvía tomando solo la versión con más eventos, y los eventos del otro lado se perdían. Ahora se unen por eventos (`uneGasto`) | VER-R8, PROP-R8 Y3 | Resuelto con evidencia |
| R6-22 | Registros eliminados | Lápidas sin caducidad por hora local (R7-06) | BOR-R8; mutación M5 detectada | Resuelto con evidencia |
| R6-23 | Reconciliación de lotes | Ascendencia de bases (R7-16) | INV-R8, REC-R8 4 | Resuelto con evidencia |
| R6-27 | Reservas | En la 7.ª ronda quedó «no reproducido». Aquí sí se reprodujo (R7-08: el motor no recibía la reserva) y se corrigió | FIN-R8, COH-R8; mutación M3 detectada | Resuelto con evidencia |
| R6-30 | Cobertura HOG-R4 | HOG-R4 sigue con su NOT_RUN histórico (no se tocó). La cobertura está en HOG-R7 | ronda7 HOG-R7 | Resuelto con evidencia (en HOG-R7) |
| R6-31 | Arquitectura, caché y actualizaciones | Integridad SRI de los bytes (R7-22), copia independiente (R7-23), formatos entre versiones (R7-24) | INT-R8, COP-R8, ESQ-R8, SW-R7 | Pendiente de validación externa (Safari y teléfonos) |

### 14.5 Pruebas por comportamiento (Bloque H)

**Propiedades (PROP-R8).**
- 14 propiedades. Cada una se prueba en 24 casos generados con semilla fija, de modo que la corrida se puede repetir.
- Hay además una propiedad con recarga real (I3).
- Propiedades por tema:
  - Seguridad (S1–S3): agregar una restricción nunca vuelve compatible algo incompatible; un alérgeno nuevo invalida la
    compatibilidad; tocar datos financieros no quita una protección.
  - Finanzas (F1–F5): la boleta repetida no duplica; anular actualiza el compromiso; restaurar es idempotente; una compra
    positiva no sube el saldo; un dato desconocido impide «exacto».
  - Inventario (I1–I4): no se asigna el mismo gramo dos veces; consumir no aumenta; consumir y recargar no duplica ni
    pierde; el día mirado no cambia la disponibilidad.
  - Sincronización (Y1–Y3): combinar dos veces es igual que una; A∪B = B∪A; un conflicto real queda por revisar, por las
    dos vías (sincronización actual y versión 1).
- En `b8e3b22` fallan F1, F2, F5 e Y3.
- Las propiedades de arquitectura se prueban con archivos reales en INT-R8, COP-R8 y ESQ-R8 (NO_APLICA aquí).

**Mutaciones** (`node qa/fase3/mutaciones_r8.mjs` → `qa/fase3/resultado_mutaciones_r8.json`).
- Cada mutación se aplica solo a una copia temporal de la app, o de una prueba en el caso M9. Ninguna llegó al código.
- Resultado: **10/10 detectadas**. Entre paréntesis, cuántas comprobaciones fallaron en cada una:
  - M1 desactivar el filtro de alergias (2);
  - M2 NULL→0 (1);
  - M3 omitir la reserva (8);
  - M4 duplicar un pago (1);
  - M5 ignorar una lápida (7);
  - M6 omitir la protección por edad (28);
  - M7 fecha efectiva → `FECHA` (6);
  - M8 módulo incorrecto (6);
  - M9 esperado alterado en la prueba (1);
  - M10 sin conflicto de boletas (3).
- La corrida final de mutaciones es sobre `aa6fb3a`, el código definitivo de esta ronda. M3 hizo fallar 8
  comprobaciones (en `02e2b65` eran 7: hay un caso nuevo de reserva).

**Recorridos completos (REC-R8)**, con recargas y sincronización real:
1. Adulto con presupuesto mensual: el mes con reserva, el plan, los precios, la boleta, la receta modificada, el saldo
   después de recargar y el cambio de mes, con las cifras calculadas en la prueba. El paso «registra ingresos» queda
   **AUSENTE**: la app no tiene registro de ingresos, y agregarlo sería una función nueva (prohibido en esta ronda).
2. Hogar con alergias individuales: selección de recetas, trazas, supermercados, sustitución, segundo equipo y
   composición en conflicto.
3. Hogar con protegidos: porciones, cambios de perfil, semana guardada con una alergia nueva, respaldo antiguo importado,
   recarga y sincronización.
4. Congelador: compra anticipada, lotes con fechas distintas, reserva, consumos en dos equipos, corrección con consumo a
   la vez, agotamiento y conflicto.
5. Boletas: precio pagado distinto, pago parcial, compromiso, duplicada, corrección, anulación, restauración (dos veces,
   después de recargar) y cambio de mes.
6. Dos usuarios en el mismo teléfono, con los cambios de cuenta por la interfaz.
7. Actualización de la app: es ESQ-R8, con los commits reales (NO_APLICA aquí para no duplicarlo).

### 14.6 Cambios en el código de producción de esta ronda (además de la tabla)

- `combinaDinero` une por eventos (defecto hallado por PROP-R8 Y3).
- `margenPlanificador` separado de `reservaSemanal`, y `porMedida` con unidad desconocida (§14.7).
- Mensaje de arranque bloqueado: ahora nombra también la verificación de integridad.
- `sw.js`: `VERSION` `ma-2026-12-27-r8`.
- Ninguna adaptación existe solo para que pase una prueba.

### 14.7 Pruebas históricas (regresión) y cambios hechos en ellas

Todo se volvió a correr sobre el código final `aa6fb3a` (HTML sha256 `40c8aaa1…`). Las cifras salen de los JSON y
de los registros de cada suite.

| Suite | 7.ª ronda (`b8e3b22`) | 8.ª ronda (final) |
|---|---|---|
| ronda7.mjs | 111 PASS · 1 BLOCKED | 111 PASS · 1 BLOCKED |
| ronda6.mjs | 78 PASS · 1 NOT_RUN · 2 BLOCKED | 78 PASS · 1 NOT_RUN · 2 BLOCKED |
| ronda5.mjs | 53 PASS · 1 NOT_RUN · 1 BLOCKED | 53 PASS · 1 NOT_RUN · 1 BLOCKED |
| ronda4.mjs | 82 PASS · 4 NOT_RUN · 1 BLOCKED | 82 PASS · 4 NOT_RUN · 1 BLOCKED |
| ronda3.mjs | 99 PASS · 1 NOT_RUN · 1 BLOCKED | 99 PASS · 1 NOT_RUN · 1 BLOCKED |
| matriz.mjs (34 casos) | 26 PASS · 2 FAIL (C01/C02) · 5 NOT_RUN · 1 BLOCKED | **25 PASS · 3 FAIL (C01/C02 y P02)** · 5 NOT_RUN · 1 BLOCKED |
| pytest | 92 pasadas · 1 omitida | 93 pasadas · 1 omitida (una prueba nueva de integridad) |
| auditoría (`scripts/auditoria_app.mjs`) | 0 errores | 0 errores, contraste 0, botones < 44 px 0, letra < 11 px 0 |

- C01 y C02 son la vista mensual del PR #5 (no integrado). Siguen igual.
- **Nuevo FAIL P02: queda Abierto (P1, «R8-N1»).**
  - Qué compara: «con menos presupuesto la cobertura semanal no baja frente a P01», con tolerancia de 2 puntos en
    calorías.
  - En la 7.ª ronda bajaba 1,86 puntos (98,61 % → 96,75 %). Ahora baja 2,07 (98,49 % → 96,42 %). Las proteínas siguen
    al 100 %.
  - Causa, comprobada en una copia temporal: la regla de R7-12 «una mediana necesita al menos 3 precios; con menos se
    usa el más alto».
    - Con `MIN_MEDIANA = 1` en esa copia, P01 y P02 vuelven exactamente a las cifras de la 7.ª ronda.
    - Con precios menos optimistas, el planificador (que no se tocó en esta ronda) arma una semana algo distinta.
      Deja vacía la «Ensalada» de 2 días.
  - No se aflojó la tolerancia ni se cambió la regla de precios.
  - Queda por decidir cómo debe priorizar el planificador la suficiencia cuando el presupuesto aprieta.
  - En ambos casos la app ya avisa «sobre el máximo» y «Plan no confirmado»; no promete suficiencia.

**Regresiones de esta ronda halladas por la regresión histórica y corregidas antes del cierre:**

1. **Reserva sin elegir.**
   - Primero quedó en 0 % también para el planificador. pytest lo detectó: el planificador debe apuntar al 90 % del
     máximo.
   - Luego, con 10 % para todo, fallaron ronda3 C1, ronda4 FIN-R4 y ronda7 FIN-R7. Esas pruebas exigen el caso
     obligatorio 1 del mandato: 40.000 / 30.000 / 8.000 / 5.000 → exceso 3.000, sin reserva.
   - Solución (`aa6fb3a`), dos conceptos separados:
     - la **reserva** es dinero que la persona eligió apartar (sin elegir = 0 %);
     - la **meta del planificador** es apuntar al 90 % del máximo cuando no hay reserva elegida.
   - Con esto ninguna prueba histórica cambió. FIN-R8 suma 3 casos que fijan las dos reglas.
2. **Precio por kilo informado por la tienda.**
   - `porMedida` descartaba ese precio cuando faltaba la unidad del envase. pytest (`test_precios_alimento_al_dia`)
     detectó 41 precios por alimento distintos.
   - Ahora con unidad desconocida no se *calcula* desde el envase, pero el precio por medida de la tienda (otro dato)
     sigue valiendo. `precios_alimento.json` vuelve a coincidir byte a byte.

**Cambios hechos en pruebas históricas en esta ronda.** Ver `git diff 44ba7bd HEAD -- qa/fase3/ronda5.mjs qa/fase3/ronda6.mjs
qa/fase3/ronda7.mjs tests/`. Ninguna aserción se quitó.

- **ronda5 SYNC-R5 R4-02** (`cc0dd50`).
  - Antes exigía que la edad de Ana fuera 7 (la última escrita).
  - Ahora acepta 7, o bien la edad sin confirmar con un conflicto pendiente que protege y guarda los valores 7 y 8.
  - Motivo: la política R7-01. La última escritura ya no puede quitar ni cambiar una protección.
  - No baja la detección: alergias y exclusiones se siguen exigiendo iguales, y el conflicto debe tener exactamente los
    dos valores.
- **ronda6 POR-R6 R5-14** (`cc0dd50`).
  - Con porciones «abc», `alcanza` debía ser `false`; ahora debe ser `null` (sin verificar).
  - Motivo: R7-17. Una porción ilegible no es un dato conocido.
  - Las aserciones de suma y de faltantes de los protegidos siguen igual.
- **ronda6 ALE-R6 y ronda7 ALE-R7, HOG-R7 y fixtures de etiquetas** (`5029695`).
  - La revisión de la etiqueta de los fixtures se ata a la composición (`versionComposicion`), como lo hace el botón real
    «Revisé el envase».
  - ALE-R6 acepta que «contiene maní» esté en el conflicto pendiente de composición (R7-02: ya no se concatenan).
  - Sigue exigiendo estricta, sin etiqueta y con maní.
- **ronda6 y ronda7: claves locales** (`580a378`).
  - Las lecturas directas de `ma_prefs`, `ma_plan_cuarentena` y `ma_precios` pasan por `claveLocal()` cuando existe.
  - Motivo: R7-04, datos por propietario.
  - Solo cambia dónde se lee; lo que se compara es igual.
- **ronda7 SW-R7** (`02e2b65`).
  - Las versiones sintéticas llevan la `integrity` de su propio módulo.
  - Sin esto el navegador, con razón, no ejecutaría el módulo.
  - Las 9 comprobaciones siguen iguales.
- **ronda8 (arnés).** `chk` es más estricto: un `null` sin estado declarado es FAIL.
- **ESQ-R8** (`a7835dd`).
  - Usa la base de la corrida (una base nueva no tenía tablas en la corrida completa).
  - F espera a que el arranque decida, en vez de 1,2 s fijos.
  - Reproducido y verificado con la CPU ocupada.
- **tests/test_db.py.**
  - Prueba nueva `test_integridad_conjunto_r8`.
  - `test_alergias_sin_falsos_negativos_conocidos`:
    - extrae también `hashTxt`, porque `versionComposicion` lo usa;
    - el caso «envase revisado» ata su revisión a la composición, como el botón real (R7-02).
    - Las aserciones son las mismas. Sin esa versión, el producto revisado quedaría, con razón, «por revisar».
  - Tres pruebas del planificador (`planner_respects_constraints`, `almuerzo_con_ensalada`, `colacion_de_proteina`)
    agregan el reemplazo `margenPlanificador = reservaSemanal`. Es el mismo 90 % de antes; aserciones sin cambio.
- **tests/qa_perfiles_prueba.mjs y test_qa_perfiles.py**: sin cambios al cierre. El cambio intermedio de `69231de` se
  revirtió en `aa6fb3a`.

**Por qué no baja la capacidad de detección.** Ningún cambio quita una aserción ni amplía una tolerancia.

- Los que aceptan un estado nuevo exigen ese estado exacto. Por ejemplo, un conflicto pendiente con los dos valores.
- Los demás solo cambian dónde se lee un dato (la clave por propietario) o cómo se arma un fixture.
- Las 10 mutaciones se detectan con estas mismas pruebas, incluida M9, que altera un esperado dentro de la prueba.

### 14.8 Tamaño y rendimiento

`node qa/fase3/medicion_r7.mjs --antes=<copia de b8e3b22> --n=5 --salida=qa/fase3/medicion_r8.json`: mediana de 5 cargas,
Chromium, el mismo equipo y la misma corrida. Más `node scripts/tamano_html.mjs`.

| Medida | Antes (`b8e3b22`) | Después (`aa6fb3a`) | Cambio |
|---|---|---|---|
| HTML (límite 2 MiB) | 786.827 bytes (37,5 %) | 869.979 bytes (41,5 %, quedan 1.227.173) | +83.152 (+10,6 %) |
| Módulo `datos/incrustados.js` | 1.336.030 (huella `86f0cfb184c7`) | 1.336.030 (misma huella) | 0 |
| `sw.js` | 7.605 | 9.013 | +1.408 |
| Conjunto (HTML + módulos + sw) | 2.130.462 | 2.215.022 | +4,0 % |
| Tiempo hasta «lista» (mediana) | 200 ms | 212 ms | +6 % |
| Memoria JS usada (mediana) | 4.177.120 bytes | 4.226.920 bytes | +1,2 % |
| Arranque sin internet (tras primera visita) | arranca, 151 ms | arranca, 214 ms | — |

- Del HTML nuevo, 842.578 bytes son código de la app, del que 47.228 es el motor F3.
- El aumento viene de las validaciones, los contratos, los conflictos y el espacio por propietario de esta ronda.
  Una parte importante son comentarios que explican cada regla: unos 108 KB de comentarios de bloque en total.
- Los tiempos varían entre corridas y equipos. Sin internet, el arranque ahora verifica además el sha256 del módulo.

### 14.9 Pendiente y cómo probarlo fuera de este entorno

- **Safari / WebKit de iPhone, teléfonos físicos.** Abrir la rama servida en un equipo de pruebas. No usar producción:
  publicar requiere autorización. Repetir INT-R8 (módulo alterado → arranque bloqueado), ESQ-R8 E/F (sin internet,
  caché parcial) y A11Y-R8.
- **VoiceOver, TalkBack y NVDA.** Recorrer Inicio → Presupuesto → «+ Anotar gasto» → guardar con el lector y comprobar
  que se anuncian los nombres, que el diálogo se lee y que el foco vuelve al botón.
- **Cloudflare D1 real.** Correr `worker/index.js` en un entorno de prueba aislado (no producción). Necesita
  autorización, porque toca infraestructura externa.
- No se pidió ningún despliegue.

## 15. Novena ronda — estabilización integral (mandato del propietario sobre `aa6fb3a` + evidencia `d25dee1`)

Mandato «Ronda 9». El texto recibido llega cortado a mitad de R8-05 («No debe reutilizarse en otra cuenta»). Se
trabajó lo que estaba disponible (Bloque A: R8-01, R8-02, R8-03; Bloque B: R8-04, R8-05). Lo que siga en el texto
completo queda pendiente hasta recibirlo. No se fusionó, no se publicó, no se tocó el PR #5. No se agregaron recetas,
imágenes, alimentos ni servicios externos, y no se cambió ninguna tolerancia.

### 15.1 Qué se probó y cómo
- `qa/fase3/ronda9.mjs`, que es la copia del arnés de la 8.ª ronda con el ayudante `pestana()`. Usa el servidor del
  repositorio (`worker/index.js` sobre SQLite en memoria), y Chromium con el reloj fijo y la zona horaria America/Santiago.
- La misma batería corrió sobre una copia de `aa6fb3a` (antes) y sobre el código final (después).
- Cuatro grupos (`qa/fase3/r9/`):
  - **TAB-R9 (R8-01).** Dos pestañas del mismo propietario cambian a la vez los 10 casos del mandato, en los dos órdenes
    de escritura. Después se recargan las dos pestañas, se sincroniza y se revisa desde un TERCER equipo.
  - **ETQ-R9 (R8-02).** Los 10 casos de etiquetas (código de barras con ingredientes nuevos; marca o nombre original;
    trazas de maní añadidas; alérgeno quitado mientras otro equipo edita nutrientes; revisión antigua sin huella; huella
    incorrecta; respaldo antiguo importado con clic real; dos composiciones revisadas en dos equipos; tres composiciones
    contradictorias en tres equipos; resolución explícita y nueva revisión con clic real). Más los controles.
  - **RUT-R9 (R8-03).** Las 14 rutas con productos que llevan el alérgeno en un campo SECUNDARIO: una bebida de nombre
    genérico con «leche en polvo» en los ingredientes, y un alimento personalizado con leche. Hay controles compatibles.
    En mayorista se comprueba la recomendación CONCRETA: el envase de 5 L cuyo listado declara leche.
  - **CTA-R9 (R8-04 / R8-05).** Los 10 casos de cuentas y la cola de borrados. En cada caso se miran la memoria, lo que
    se ve en pantalla, el almacenamiento del teléfono por propietario y el servidor de cada cuenta.

### 15.2 Resultados antes / después (generado por `python3 qa/fase3/tabla_r9.py`)
| Grupo | Hallazgo | Antes (aa6fb3a) | Después |
|---|---|---|---|
| TAB-R9 | R8-01 | 18 FAIL / 2 PASS | 20 PASS |
| ETQ-R9 | R8-02 | 3 FAIL / 14 PASS | 17 PASS |
| RUT-R9 | R8-03 | 3 FAIL / 4 PASS | 7 PASS |
| CTA-R9 | R8-04 / R8-05 | 4 FAIL / 7 PASS | 11 PASS |
| **Total** | | 28 FAIL / 27 PASS | 55 PASS |

Verificaciones que pasaron de FAIL a PASS: 28 (lista completa: `python3 qa/fase3/tabla_r9.py`). Ninguna pasó de PASS a otro estado.

### 15.3 Causas y arreglos (agrupados por causa común)
- **R8-01 · una sola política de unión.**
  - **Causa.** La pestaña con un cambio sin guardar ponía sus registros encima (`r[c] = mio[c]`). Además, `escribir()`
    guardaba la sección entera sin mirar lo que otra pestaña acababa de escribir: ganaba la última en guardar.
  - **Arreglo.** `uneVersiones(k, c, a, b)` es la ÚNICA regla para dos versiones vivas de un registro: seguridad, lotes,
    boletas y compromisos. La usan:
    - `combinaSync` (servidor), que antes tenía esas reglas copiadas;
    - `uneTresVias(k, base, mio, suyo)`, para las pestañas, en el aviso «storage» y en `escribeLocal()` antes de cada
      escritura.

    En `uneTresVias`, si cambió un solo lado, vale ese cambio. Si cambiaron los dos, primero se suman los campos que
    cambió solo uno (por ejemplo, la edad de un integrante aquí y sus alergias allá), y lo que sigue distinto se une con
    la regla conservadora. Si una pestaña elimina y la otra cambia un dato de seguridad, el dato se conserva con aviso.
    Un dato común eliminado queda «por revisar».
- **R8-02 · la revisión de una etiqueta cubre solo la composición revisada.**
  - **Causa.** `sellaEtiquetasAntiguas` le ponía la huella actual a las revisiones antiguas. `restriccionProducto` y
    `productoComoAlimento` le ponían a la revisión la huella del objeto temporal, así que valía para cualquier
    composición.
  - **Arreglo.**
    - Ya no se calcula ninguna huella para darle validez a una revisión. La revisión antigua queda guardada, sin valer,
      y la app pide revisar de nuevo.
    - `fichaSeguridad(pub, a, nombreBase)` es el contrato único del producto evaluado al vuelo. Si la tienda publica algo
      que no está en la composición revisada (otro nombre, otro alérgeno, otras trazas), es otra composición y la revisión
      no se aplica. El tamaño del envase («1 L», «300 g») no cuenta como cambio.
    - La revisión guarda producto (id y ref), versión, alérgenos, fecha, equipo y estado del conflicto
      (`revisionEtiqueta`).
    - `desdeEtiqueta` copia los alérgenos y trazas de la ficha al alimento.
- **R8-03 · el mismo contrato en las 14 rutas.**
  - **Causa.** `opcionesCompra` y `granelDe` usaban precios guardados desde un producto CONCRETO de tienda sin revisar
    ese producto. Por eso el envase grande de un producto que declara leche se ofrecía si el alimento genérico era
    compatible. Además, `opcionesCompra` daba opciones para un alimento incompatible.
  - **Arreglo.** `precioProductoSeguro`: un precio con url pasa por `productoSeguro`, con lo que la tienda publica hoy o,
    sin conexión, con lo guardado en el registro (`fichaPrecio`: código, alérgenos, trazas). `opcionesCompra` no ofrece
    nada para un alimento que no cumple.
- **R8-04 · cuentas.**
  - **Causa.**
    - «Desconectar» dejaba en pantalla y en memoria los datos de la cuenta.
    - Lo que escribía una versión antigua se guardaba en la cuenta abierta (`ma_8/<cuenta abierta>/version_antigua`).
  - **Arreglo.**
    - Al desconectar, lo pendiente se guarda en la cuenta, la sincronización en curso se invalida y el equipo pasa a un
      espacio neutro y vacío (`sin_sesion`). No pasa al espacio «local», que puede tener la copia de antes de crear la
      cuenta.
    - Volver a una cuenta de la que el equipo se desconectó abre su espacio sin preguntar ni mezclar.
    - Lo de una versión antigua va a `ma_8/sin_dueno/version_antigua`, sin propietario y recuperable.
- **R8-05 · cola de borrados por propietario.**
  - **Causa.** `BORR_PEND` era global. Una sincronización cortada por un cambio de cuenta dejaba la cola de A, y la
    siguiente vuelta, de B, la volcaba en los datos de B.
  - **Arreglo.**
    - Cada operación lleva propietario, código, generación, id y estado («pendiente» o «aplicado»). `aplicaSeccion` marca
      «aplicado».
    - `vuelcaBorrados` solo vuelca lo aplicado del propietario abierto.
    - `cambiaDueno` y `adoptaLocal` guardan primero lo de la cuenta que sale.
    - Lo pendiente de una vuelta cortada se descarta: la combinación no se aplicó, así que la próxima sincronización de
      esa cuenta lo vuelve a encontrar.

### 15.4 Pruebas históricas (regresión)
Cadena completa sobre el código final (corrida después de la última corrección):

| Suite | Resultado | 8.ª ronda |
|---|---|---|
| ronda8 | 287 PASS / 1 AUSENTE / 1 BLOCKED / 3 NO_APLICA (292) | igual |
| ronda7 | 111 PASS / 1 BLOCKED | igual |
| ronda6 | 78 / 81 (1 NOT_RUN, 2 BLOCKED) | igual |
| ronda5 | 53 / 55 | igual |
| ronda4 | 82 / 87 | igual |
| ronda3 | 99 / 101 | igual |
| matriz | 25 PASS / 3 FAIL (C01, C02: PR #5; P02: R8-N1) / 5 NOT_RUN / 1 BLOCKED | igual |
| pytest | 93 + 1 omitida | igual |
| auditoría | 0 errores | igual |

### 15.5 Cambios en pruebas anteriores
- Ninguna prueba anterior se modificó.
- En una corrida intermedia, el control ALE-R6 «etiqueta revisada que cubre maní» falló. `restriccionProducto` evaluaba
  el ítem sin buscar su alimento enlazado por ref; se corrigió en la app, no en la prueba. Tras la corrección, ALE-R6
  pasa 5/5 y la cadena completa se volvió a correr.

### 15.6 Tamaño
- HTML: 869.979 → 882.526 bytes (+12.547). Es el 42,1 % del límite de 2.097.152, según `node scripts/tamano_html.mjs`.
- Módulo de datos: sin cambios (1.336.030 bytes, huella 86f0cfb184c7).
- Conjunto HTML + módulo: 2.206.009 → 2.218.556 (+0.6 %).
- `node scripts/integridad.mjs --verificar`: ok.

### 15.7 Pendiente
- **El resto del mandato**, desde R8-05 en adelante, porque el texto llegó cortado.
- **R8-N1 (matriz P02)** sigue abierto, sin cambio de tolerancia.
- **Validación externa:** Safari/WebKit, lectores de pantalla, teléfonos reales y Cloudflare D1 real. No se probaron.

## 16. Décima ronda — estabilización integral y cierre de errores (mandato del propietario sobre `a3a0eac` + evidencia `b08d6b7`)

Mandato «Ronda 10», recibido completo (bloques A a F). Se trabajó en el orden pedido: A y B, después C y D, y al final
E y F. No se fusionó, no se publicó y no se tocó el PR #5. No se agregaron recetas, imágenes, alimentos, recomendaciones
clínicas ni servicios externos. No se activó ningún protocolo nutricional. No se cambió ninguna tolerancia ni se quitó o
debilitó ninguna prueba anterior. Todas las pruebas usan datos y cuentas sintéticos y servidores locales de prueba
(nunca producción).

### 16.1 Qué se probó y cómo
- `qa/fase3/ronda10.mjs` es el arnés de la 9.ª ronda con dos agregados:
  - `versionApp(commit)` sirve una versión ANTIGUA de la app (`git archive`) en el MISMO origen (`/__v/<commit>/`), para
    probar qué pasa cuando una versión vieja escribe datos y luego abre la actual;
  - la opción `--r10=<carpeta>` para correr una copia de un grupo (depuración).
- Servidores: el de sincronización del repositorio (`worker/index.js`) y el de cuentas REAL (`worker/acceso.js`, con
  `primer-admin`, administración de usuarios, `ingresar`, `salir`, `yo`), los dos sobre SQLite en memoria. No es el D1
  de Cloudflare.
- La misma batería corrió sobre una copia de `a3a0eac` (antes) y sobre el código final (después). Las expectativas
  salen del escenario (aritmética simple, «la alergia sigue»), no del motor de la app.
- Seis grupos (`qa/fase3/r10/`):
  - **MEZ-R10 (R9-01).** Dos pestañas, mismo alimento o mismo integrante, cambios simultáneos: alérgeno quitado frente a
    calorías; traza quitada frente a proteína; alergia de un integrante quitada frente a su peso; embarazo quitado frente
    a lactancia; etapa frente a calorías de un alimento; integrante eliminado frente a una alergia nueva; resolución
    explícita frente a una edición nueva. Cada caso en los DOS órdenes de escritura, con una barrera (las dos pestañas
    parten de la misma versión, comprobado con su huella). Se mira justo después de escribir, 1,5 s después, después de
    sincronizar, después de recargar y desde un TERCER equipo. Además, los casos 1, 2, 3 y los controles con dos EQUIPOS
    (sincronización). Controles: eliminación consciente (registros distintos), dos campos de nutrientes, resolución
    frente a calorías.
  - **ETQ-R10 (R9-03 … R9-06).** Revisión sin huella creada en `aa6fb3a`, que `aa6fb3a` sella sola, y después se abre la
    versión actual. Contrato comercial: mismo código de barras con nombre parecido, envase distinto e ingredientes nuevos
    con leche; ingredientes con suero; campo alérgenos; solo el tamaño; marca; formulación nueva; otro código. Controles:
    etiqueta incompleta y tamaño escrito igual. Precio de una línea de boleta y precio guardado solo con código de barras.
  - **SES-R10 (R9-07 … R9-09).** Cuentas A y B en el MISMO navegador con el servidor de cuentas real: cierre de sesión
    con clic real y un cambio sin guardar; sesión vencida; dos pestañas de A, una cierra sesión mientras la otra tiene
    un cambio pendiente y una sincronización en curso (primera petición retenida); datos de una versión antigua
    conectada a la cuenta A vistos desde B y desde A. Un observador guarda TODO texto que la pantalla llegó a mostrar
    (la alergia ficticia de A no puede aparecer ni un instante en la sesión de B).
  - **COL-R10 (R9-10 … R9-12).** Los 15 casos del mandato, más 301 copias por revisar (recorte), con el motor real (`sincroniza` → `combinaSync` →
    `anotaBorrado`/`aplicaSeccion`/`vuelcaBorrados`) y el servidor real. Nada se marca «aplicado» a mano. Cada petición a
    `/api/sync2/<sección>` se anota (método, sección, resultado, orden). Controles de causalidad: eliminación sin edición
    y edición sin eliminación (nada «por revisar»).
  - **DIN-R10 (bloque E).** El escenario del propietario (40.000 / pagado 30.000 / comprometido 8.000 / alternativa
    5.000 → total 43.000, exceso 3.000) en las 6 rutas reales, con pagos parciales, anulación y restauración repetidas,
    lectura repetida, recarga y dos equipos más un tercero.
  - **IMP-R10 (R9-02).** Importar con clic real un respaldo antiguo (sin pagos ni compromisos recientes), un respaldo
    que trae un pago eliminado, y un control con un pago nuevo.

### 16.2 Resultados antes / después (generado por `python3 qa/fase3/tabla_r10.py`)
| Grupo | Hallazgo | Antes (a3a0eac) | Después |
|---|---|---|---|
| MEZ-R10 | R9-01 | 14 FAIL / 16 PASS | 30 PASS |
| ETQ-R10 | R9-03 … R9-06 | 9 FAIL / 3 PASS | 12 PASS |
| SES-R10 | R9-07 … R9-09 | 4 FAIL | 4 PASS |
| COL-R10 | R9-10 … R9-12 | 8 FAIL / 8 PASS | 16 PASS |
| DIN-R10 | regresión 40.000 | 6 PASS | 6 PASS |
| IMP-R10 | R9-02 (importar) | 1 FAIL / 2 PASS | 3 PASS |
| **Total** | | 36 FAIL / 35 PASS | 71 PASS |

Por hallazgo (el id sale del nombre de cada verificación):

| Hallazgo | Antes (a3a0eac) | Después |
|---|---|---|
| R9-01 | 14 FAIL / 16 PASS | 30 PASS |
| R9-02 | 1 FAIL / 1 PASS | 2 PASS |
| R9-03 | 1 FAIL | 1 PASS |
| R9-04 | 3 FAIL | 3 PASS |
| R9-05 | 3 FAIL / 1 PASS | 4 PASS |
| R9-06 | 2 FAIL | 2 PASS |
| R9-07 | 2 FAIL | 2 PASS |
| R9-08 | 1 FAIL | 1 PASS |
| R9-09 | 1 FAIL | 1 PASS |
| R9-10 | 5 FAIL / 5 PASS | 10 PASS |
| R9-11 | 2 FAIL | 2 PASS |
| R9-12 | 1 FAIL / 2 PASS | 3 PASS |
| control / regresión (COL-R10) | 1 PASS | 1 PASS |
| control / regresión (DIN-R10) | 6 PASS | 6 PASS |
| control / regresión (ETQ-R10) | 2 PASS | 2 PASS |
| control / regresión (IMP-R10) | 1 PASS | 1 PASS |

Verificaciones que pasaron de FAIL a PASS: 36 (lista completa: `python3 qa/fase3/tabla_r10.py`). Ninguna pasó de PASS a otro estado. Las que ya pasaban en `a3a0eac`
(DIN-R10 completo y parte de MEZ, ETQ, COL e IMP) cuentan como PROTECCIÓN contra regresiones, no como arreglos.

Matriz (34 casos), caso P02 (R8-N1), con la MISMA tolerancia (2 puntos en calorías, 1 en proteína):

| | P01 (presupuesto base) | P02 (presupuesto menor) | Diferencia | Resultado |
|---|---|---|---|---|
| Antes (`a3a0eac`; `qa/fase3/resultado_matriz.json` de `b08d6b7`) | 98,49 % kcal · 100 % prot | 96,42 % kcal · 100 % prot | −2,07 | FAIL |
| Después | 98,49 % kcal · 100 % prot | 98,17 % kcal · 100 % prot | −0,31 | PASS |

En P02, lo que se come en la semana vale $27.640, dentro del máximo de $28.229 (antes: $27.905). La compra de hoy con envases completos es $54.878 (antes $56.976): supera el máximo y la app lo dice; lo que sobra queda en la despensa. El plan sigue «no confirmado» porque no hay protocolo nutricional validado (sin cambios).

### 16.3 Hallazgos: causa, corrección y prueba

| ID | Prioridad | Causa | Reproducción | Corrección | Archivo y línea | Prueba | Antes | Después | Estado | Riesgos |
|---|---|---|---|---|---|---|---|---|---|---|
| R9-01 | P0 | `uneTresVias` resolvía dos versiones vivas de un registro con `uneVersiones`, que para seguridad «sumaba» y para lo demás elegía una versión: un alérgeno quitado en una pestaña se perdía o volvía según el orden, y un cambio de calorías del otro lado se perdía. Además, dos pestañas podían escribir sin ver la escritura de la otra (carrera del aviso `storage`). | MEZ-R10 casos 1–7, ambos órdenes, pestañas y equipos | `uneRegistro`: une campo por campo los cambios de un solo lado; un campo crítico (alérgenos, trazas, ingredientes, revisión de etiqueta, alergias, exclusiones, estilo, edad, etapa, conflictos) cuyo cambio QUITA protección no se pliega solo: queda la protección y un aviso «por revisar», salvo resolución explícita. Base por registro en la sincronización (`SYNC.baseV`). Escrituras de pestaña con huella del «padre» (`pestana_meta/`, `HIST_PESTANA`) para detectar escrituras cruzadas. | `app/Mi alimentacion v1.4.html` `quitaProteccion` 6527, `uneRegistro` 6536, `uneTresVias` 6490, `combinaSync` 6429, `baseSync` 6690, `vioPestana` 1030, `escribeLocal` 1100, aviso storage 10476 | MEZ-R10 | 14 FAIL / 16 PASS | 30 PASS | Corregido | La confirmación de una eliminación de alérgeno hecha a la vez que otro cambio queda en manos de la persona (aviso). |
| R9-02 | P0 | Varias rutas unían datos por su cuenta (primera conexión con `uneSeguridad`; importar respaldo reemplazaba pagos y compromisos). | IMP-R10, MEZ-R10 (equipos) | Una sola política: `uneRegistro` en pestañas, sincronización y primera conexión; `importaDinero` al importar (los movimientos de dinero se unen por id; lo eliminado no revive; aviso si se conservaron movimientos que el respaldo no tenía). Inventario de rutas en §16.4. | `importaDinero` 6767, importar 10119–10141, primera conexión 6902 | IMP-R10 | 1 FAIL / 1 PASS (+1 control) | 2 PASS (+1 control) | Corregido | Un respaldo ya no puede «borrar» un pago: para quitarlo hay que anularlo o eliminarlo en la app. |
| R9-03 | P0 | `aa6fb3a` selló con la huella actual las revisiones antiguas sin huella (`etq_v8`); la versión siguiente las daba por válidas. | ETQ-R10 R9-03 (aa6fb3a servida en el mismo origen) | Migración conservadora una vez por propietario (`etq_v10`): una revisión sin procedencia demostrable (equipo + alimento o ref) queda guardada y PENDIENTE hasta una revisión válida. | `migraRevisionesSinProcedencia` 1132, `etiquetaVigente` 8618 | ETQ-R10 | 1 FAIL | 1 PASS | Corregido | Personas con revisiones antiguas deberán revisarlas otra vez (decisión conservadora). |
| R9-04 | P0 | `productoComoAlimento` comparaba solo nombre y alérgenos: el mismo código con ingredientes nuevos (leche, suero) o un campo «alérgenos» nuevo pasaba como la misma composición. | ETQ-R10 R9-04 (3 casos) | `fichaPublicada`: contrato completo (código, nombre comercial y original, marca, ingredientes, alérgenos, trazas, envase); `fichaSeguridad` compara composición e identidad por separado; lo ausente no se toma como «sin alérgenos». | `fichaPublicada` 4183, `fichaSeguridad` 4186, `productoComoAlimento` 4153 | ETQ-R10 | 3 FAIL | 3 PASS | Corregido | Más productos quedarán «sin revisar» cuando la tienda cambie datos. |
| R9-05 | P1 | El tamaño del envase se ignoraba y no había comparación de código ni de marca. | ETQ-R10 R9-05 (tamaño, marca, formulación, otro código) + 2 controles | Identidad (código, marca), composición y tamaño separados: un tamaño distinto o un código distinto deja la revisión «no aplica» (no prueba ni otra composición ni la misma). | `fichaSeguridad` 4186 | ETQ-R10 | 3 FAIL / 1 PASS (+2 controles) | 4 PASS (+2 controles) | Corregido | — |
| R9-06 | P0 | Un precio de producto concreto sin url (línea de boleta, solo código de barras) se aprobaba sin revisar el producto. | ETQ-R10 R9-06 (2 casos, con control del precio genérico) | `precioConcreto`: boleta y código de barras pasan por `productoSeguro` igual que un precio con url. | `precioConcreto` 1396, `precioProductoSeguro` 1397 | ETQ-R10 | 2 FAIL | 2 PASS | Corregido | Pantallas cubiertas por la misma puerta: ver §15 (14 rutas, RUT-R9, sigue en regresión). |
| R9-07 | P0 | Cerrar sesión de la cuenta de acceso no cambiaba el espacio de datos del teléfono: B entraba y veía los datos de A. La sesión vencida tampoco. | SES-R10 R9-07 (2 casos) | La identidad se confirma ANTES de mostrar datos (`verificaSesion`, pantalla «Confirmando tu sesión…»); cada cuenta de acceso queda atada a su espacio; al cerrar sesión se guarda lo pendiente en su dueño y se pasa al espacio neutro; una sesión vencida no muestra el espacio atado. | `verificaSesion` 1212, `cierraSesionAcceso` 1223, `mc-salir` | SES-R10 | 2 FAIL | 2 PASS | Corregido | Sin internet y con la sesión ya cerrada, el teléfono no muestra la cuenta hasta confirmar. |
| R9-08 | P0 | Una pestaña de una cuenta cerrada en otra pestaña seguía mostrando datos y sincronizando. | SES-R10 R9-08 | `bloqueaPestana`: la pestaña se bloquea (sin datos en pantalla), guarda lo pendiente en SU dueño, invalida la sincronización en curso (ninguna petición nueva) y no vuelve a sincronizar. | `bloqueaPestana` 1200, `sincroniza` 6861 | SES-R10 | 1 FAIL | 1 PASS | Corregido | — |
| R9-09 | P0 | Lo escrito por una versión antigua (`sin_dueno`) se mostraba y se podía copiar desde cualquier cuenta. | SES-R10 R9-09 | Cuarentena: cada entrada anota su candidato (la cuenta de la versión antigua); solo esa cuenta (o administración) ve y copia el contenido; las demás ven solo que existe. Nada se borra. | `autorizadoCuarentena` 1017, `version_antigua` | SES-R10 | 1 FAIL | 1 PASS | Corregido | Entradas sin candidato quedan solo para administración. |
| R9-10 | P0 | La cola de «eliminados por revisar» vivía solo en memoria: un error, una recarga o el cierre del navegador después de aplicar la combinación la perdían para siempre (los datos ya estaban sin el registro). | COL-R10 #1–#10 | Cola persistente por propietario (`ma_8/<dueño>/borr_pend`), idempotente (id = sección + registro + huella), con estado, evidencia de aplicación y salida SOLO después de quedar escrita en «por revisar»; se recupera al abrir y al entrar a la cuenta; se vuelca también si falla una sección posterior. | `guardaColaBorrados` 6295, `anotaBorrado` 6299, `vuelcaBorrados` 6312, `recuperaBorrados` 6326 | COL-R10 | 5 FAIL / 5 PASS | 10 PASS | Corregido | — |
| R9-11 | P0 | Si la eliminación local se mantenía frente a una edición remota, la sección local no cambiaba y la copia nunca se marcaba «aplicada»: se descartaba. | COL-R10 #11, #12 | `marcaBorradosAplicados(k, igual)` también cuando el resultado de la combinación es igual a lo local. | `marcaBorradosAplicados` 6307, sincroniza 6943 | COL-R10 | 2 FAIL | 2 PASS | Corregido | — |
| R9-12 | P1 | «Eliminados por revisar» se recortaba en silencio a 300. | COL-R10 #13, #14/#15, y 301 copias por el motor real | Sin recorte silencioso; restaurar no vuelve a anotar; repetir no duplica. | `vuelcaBorrados` 6312 | COL-R10 | 1 FAIL (300 de 301) / 2 PASS (protección) | 3 PASS | Corregido | Una lista muy larga ocupa más espacio en el teléfono y en la cuenta. |
| R8-N1 | P1 | Con presión de precio, cada día podía quedar hasta 2 puntos bajo la semana sin presión; varios días así sumaban una semana peor (−2,07 en P02). | matriz P02 | La semana con presión no puede tener MENOS cobertura semanal que la semana sin presión; si solo la semana quedaba corta, un segundo intento sin holgura por día busca otra semana barata. Suficiencia estimada y factibilidad económica se informan por separado (`coberturaSemana`, `cabeEnMaximo`). | `planificaSemana` 8830 | matriz P01/P02/P03 | P02 FAIL (−2,07) | P02 PASS (−0,31) | Corregido | Una o dos búsquedas más del planificador cuando hay presupuesto (la matriz completa tardó 125 s). |

### 16.4 R9-02: inventario de rutas de unión (una sola política)
| Ruta | Dónde | Qué hace ahora |
|---|---|---|
| Dos pestañas, aviso `storage` | `uneTresVias` 6490 ← listener 10476 | campo por campo con `uneRegistro`; escrituras cruzadas detectadas por huella del padre |
| Antes de escribir (`escribeLocal`) | 1100 → `uneTresVias` | igual |
| Sincronización (dos versiones vivas) | `combinaSync` 6429 → `uneRegistro` con base `SYNC.baseV` | igual; lo que no es de seguridad sigue en `uneVersiones` 6453 |
| `uneVersiones` | 6474 | regla de registros no críticos y lotes; para seguridad delega en `uneSeguridad` 6475 (la usa `uneRegistro` solo para lo que sigue distinto después de plegar campos) |
| Primera conexión | 6902 | `uneRegistro` (antes `uneSeguridad` directo) y `sumaSeguridad` 6905 para lo que solo está en un lado |
| Sincronización v1 (antigua) | 6917–6926 | `conSeguridad` + `combinaDinero` (sin cambios) |
| Importar respaldo | 10119–10141 | reemplaza datos, pero `conSeguridad` suma restricciones y `importaDinero` 6767 une movimientos por id sin revivir lo eliminado, con aviso |
| Recuperar respaldo previo a la sincronización | `respaldo_antes_sync` | solo a pedido de la persona; pasa por la misma ruta de importar |
| Migraciones de versión | `migraEsquemaLocal`, `migraRevisionesSinProcedencia` 1132 | no unen: copian o marcan pendiente; nada se borra |
| `aplicaSeccion` | 6831 | único punto que escribe lo combinado; marca la cola de revisión |

No queda una segunda implementación contradictoria: `uneSeguridad` solo se llama desde `uneVersiones` y `sumaSeguridad`
(registros `i:`), y las dos son pasos de la misma política.

### 16.5 Pruebas históricas (regresión)
Cadena completa sobre el código final (HTML sha256 `efbe77f2…`, el mismo al comenzar y al terminar la cadena). Las
cifras salen de `qa/fase3/regresion_r10/` (JSON y registros de cada suite).

| Suite | Resultado (10.ª ronda) | 9.ª ronda |
|---|---|---|
| ronda10 | 71 PASS (corrida final, después de agregar la prueba de 301 copias; la cadena había dado 70/70) | — (nueva) |
| ronda9 | 55 PASS | 55 PASS |
| ronda8 | 286 PASS / 1 FAIL intermitente (ESQ-R8 R7-24 F) / 1 AUSENTE / 1 BLOCKED / 3 NO_APLICA (292) | 287 PASS / 1 AUSENTE / 1 BLOCKED / 3 NO_APLICA |
| ronda7 | 111 PASS / 1 BLOCKED | igual |
| ronda6 | 78 PASS / 1 NOT_RUN / 2 BLOCKED | igual |
| ronda5 | 53 PASS / 1 NOT_RUN / 1 BLOCKED | igual |
| ronda4 | 82 PASS / 4 NOT_RUN / 1 BLOCKED | igual |
| ronda3 | 88 PASS / 1 FAIL intermitente (r3_c2_invalidacion, «ejecución») / 1 NOT_RUN / 1 BLOCKED (91 de 101: el grupo que falló no llegó a sus 11 verificaciones) | 99 PASS / 1 NOT_RUN / 1 BLOCKED |
| matriz (34 casos) | **26 PASS / 2 FAIL (C01, C02: PR #5)** / 5 NOT_RUN / 1 BLOCKED | 25 PASS / 3 FAIL (C01, C02, P02) |
| pytest | 93 pasadas / 1 omitida | igual |
| auditoría | 0 errores (contraste 0, botones < 44 px 0, letra < 11 px 0) | igual |
| `node scripts/integridad.mjs --verificar` | ok | ok |

**Los dos FAIL intermitentes no se dan por resueltos sin decirlo:**
- ESQ-R8 R7-24 F (caché sin el módulo de datos y sin internet): en la cadena la página arrancó (el navegador entregó el
  módulo igual). Repetido solo, 3 veces: 3 PASS (`regresion_r10/repeticion_ESQ-R8_*.json`).
- ronda3 r3_c2_invalidacion: en la cadena esperó 10 s el botón de confirmar y no llegó. Repetido: la suite ronda3
  completa 99 PASS / 1 NOT_RUN / 1 BLOCKED, y el grupo solo 2 veces 11/11 (`regresion_r10/repeticion_r3_*.json`).
- La causa no está demostrada. La más probable es la carga de la máquina durante la cadena (las dos pruebas dependen de
  tiempos). No se cambió ninguna de las dos pruebas.
- En `a3a0eac` el grupo MEZ-R10 da entre 12 y 15 FAIL según la corrida (la carrera entre pestañas de la versión antigua
  depende del orden en que llega el aviso `storage`). En el código final dio 30/30 en todas las corridas.

### 16.5 bis Cambios en pruebas
- **Ninguna prueba anterior se modificó.** Las regresiones que aparecieron durante la ronda se corrigieron en la app
  (lista en `docs/RONDA10_REGISTRO.md`):
  - ETQ-R9 caso 9 (tres composiciones): si las dos versiones cambiaron la composición, se conservan las dos en conflicto
    (no se arma una tercera composición mezclada);
  - PER-R8 R7-01 E (30 en A, 12 en B): una edad o etapa que cruza la frontera de protección no se pliega; se anotan los
    dos valores;
  - TAB-R9 caso 7 (edad 9 → 10 frente a una alergia nueva): solo se retiene lo que cruza la frontera;
  - RUT-R9 control (marca publicada, producto revisado sin marca): marca y nombre original ausentes no contradicen;
  - ronda3 «tolerancias unificadas»: la búsqueda normal conserva su texto con `TOL_COB`; el segundo intento sin
    holgura va en una rama aparte.
- En una prueba NUEVA de esta ronda (ETQ-R10 «R9-05 marca») se precisó el escenario: el producto revisado tiene la marca
  DECLARADA «Marca QA10» y la tienda publica otra. Con la marca sin declarar, la regla correcta es «desconocida no
  contradice», que es justo lo que protege el control histórico RUT-R9.
- Una corrida de la cadena se descartó entera porque el HTML se corrigió mientras corría; la cadena se volvió a correr
  desde cero.

### 16.6 Tamaño y versiones
- Commits: código y pruebas `ec45a95`; evidencia y documentos: el commit siguiente de la rama (su SHA queda en el comentario del PR #4).
- HTML: 882.526 → 910.827 bytes (+28.301, +3,2 %). Es el 43,4 % del límite de 2.097.152 (`node scripts/tamano_html.mjs`). Comprimido con gzip: 283.202 → 292.278.
- Módulo de datos: sin cambios (1.336.030 bytes, huella 86f0cfb184c7). Conjunto HTML + módulo: 2.218.556 → 2.246.857.
- `app/sw.js`: 9.013 → 9.014 bytes (solo el nombre de la caché: `ma-2026-12-28-r10`). `VERSION_APP` = `2026-12-28-r10`
  (es una etiqueta; el service worker solo la compara por igualdad). `app/integridad.json` regenerado;
  `node scripts/integridad.mjs --verificar`: ok.
- SHA-256 del HTML final: `efbe77f24a98d639cbfa2accfa462e72cb4e2b3fb9dc2bf68059161a1552fa04`.
- No hay un segundo motor: `uneRegistro` usa `uneVersiones` para lo que sigue distinto, y la cola nueva reemplaza a la
  anterior (mismas funciones `anotaBorrado` / `vuelcaBorrados`). La mayor parte del aumento son comentarios que explican
  cada regla.

### 16.7 Pendiente
- **Validación externa:** Safari/WebKit, lectores de pantalla, teléfonos reales y Cloudflare D1 real. No se probaron.
- **C01 y C02** de la matriz son la vista mensual del PR #5 (no integrado).
- La autorización para fusionar o publicar es del propietario, después de una nueva auditoría independiente.

## 17. Undécima ronda — estabilización integral (mandato del propietario sobre `ec45a95` + evidencia `86cc3d4`)

Mandato «Ronda 11», recibido completo (bloques A a G). Se trabajó por causa común: A (privacidad), B (etiquetas), C
(persistencia), D/E (dinero y planificador), F (pruebas intermitentes) y G (arquitectura). No se fusionó, no se publicó
y no se tocó el PR #5. No se agregaron funciones comerciales, recetas, imágenes ni integraciones. No se activó ningún
protocolo nutricional (adecuación sigue APAGADA). No se aumentó ninguna tolerancia. Ninguna afirmación de una prueba
anterior se quitó ni se relajó; los DATOS de entrada de algunos controles positivos se actualizaron (ver 17.8). Todo usa
datos y cuentas sintéticos y servidores locales de prueba (nunca producción).

### 17.1 Qué se probó y cómo
- `qa/fase3/ronda11.mjs` es el arnés de la 10.ª ronda (mismas ayudas, `versionApp`, servidores) con la carpeta
  `qa/fase3/r11/` y la opción `--r11=<carpeta>`.
- Servidores: sincronización (`worker/index.js`) y cuentas REAL (`worker/acceso.js`) sobre SQLite en memoria. No es el
  D1 de Cloudflare.
- La misma batería corrió sobre una copia de `ec45a95` (antes) y sobre el código final (después).
- Cuatro grupos:
  - **CTA-R11 (R10-01, R10-07), 19 verificaciones.** Cuentas sintéticas A y B en el mismo navegador; un observador guarda
    todo texto que la pantalla llegó a mostrar; se revisan pantalla, almacenamiento y cada petición de sincronización.
  - **ETQ-R11 (R10-02, R10-03, R10-06), 18.** Revisión sin procedencia por cuatro caminos, ficha sin conexión y tras
    recargar, envase, precio manual concreto, referencias genéricas, seis rutas y perfiles protegidos.
  - **COL-R11 (R10-04), 9.** Falla de almacenamiento inyectada (`QuotaExceededError`) con la sincronización real.
  - **DIN-R11 (R10-05, R10-08, R10-09), 19.** Exportar → anular → importar (y variantes), recuperar el respaldo interno,
    importar y sincronizar en tres equipos, y el planificador con 9 presupuestos más la búsqueda real del segundo intento.

### 17.2 Resultados antes / después (generado por `python3 qa/fase3/tabla_r11.py`)
| Grupo | Hallazgo | Antes (ec45a95) | Después |
|---|---|---|---|
| CTA-R11 | R10-01 · R10-07 | 16 FAIL / 3 PASS | 19 PASS |
| ETQ-R11 | R10-02 · R10-03 · R10-06 | 13 FAIL / 5 PASS | 18 PASS |
| COL-R11 | R10-04 | 3 FAIL / 6 PASS | 9 PASS |
| DIN-R11 | R10-05 · R10-08 · R10-09 | 14 FAIL / 1 NO_APLICA / 4 PASS | 19 PASS |
| **Total** | | 46 FAIL / 1 NO_APLICA / 18 PASS | 65 PASS |

Cambios de estado (antes → después):
- CTA-R11: FAIL → PASS · R10-01 · dos pestañas de A en el mismo teléfono; la pestaña 2 cambia DIRECTO a la cuenta B: la pestaña 1 deja de mostrar datos (su cambio pendiente qu
- CTA-R11: FAIL → PASS · R10-07 · cambio de cuenta en la MISMA pestaña con una escritura pendiente (A cambió algo hace 50 ms y la sesión pasa a B): lo pendiente queda en A, na
- CTA-R11: FAIL → PASS · R10-07 · cambio de cuenta MIENTRAS se lee un respaldo elegido en la cuenta A (lectura del archivo en curso): no se importa nada en B ni en A
- CTA-R11: FAIL → PASS · R10-07 · cambio de cuenta con la pregunta «¿reemplazar con el respaldo?» ABIERTA (elegido en A) y la persona confirma después: no se importa nada en B
- CTA-R11: FAIL → PASS · R10-07 · al abrir, la verificación de sesión recibe error 500: no se muestra NADA del espacio de A (ni un instante), no sincroniza y los datos de A si
- CTA-R11: FAIL → PASS · R10-07 · al abrir, la verificación de sesión recibe error 503: no se muestra NADA del espacio de A (ni un instante), no sincroniza y los datos de A si
- CTA-R11: FAIL → PASS · R10-07 · al abrir, la verificación de sesión recibe una respuesta inválida (HTML): no se muestra NADA del espacio de A (ni un instante), no sincroniza
- CTA-R11: FAIL → PASS · R10-07 · al abrir, la verificación de sesión recibe servidor inaccesible (conexión rechazada, con internet): no se muestra NADA del espacio de A (ni u
- CTA-R11: FAIL → PASS · R10-07 · al abrir, la verificación de sesión recibe error 500: no se muestra NADA del espacio de A (ni un instante), no sincroniza y los datos de A si
- CTA-R11: FAIL → PASS · R10-07 · al abrir, la verificación de sesión recibe error 503: no se muestra NADA del espacio de A (ni un instante), no sincroniza y los datos de A si
- CTA-R11: FAIL → PASS · R10-07 · al abrir, la verificación de sesión recibe una respuesta inválida (HTML): no se muestra NADA del espacio de A (ni un instante), no sincroniza
- CTA-R11: FAIL → PASS · R10-07 · al abrir, la verificación de sesión recibe servidor inaccesible (conexión rechazada, con internet): no se muestra NADA del espacio de A (ni u
- CTA-R11: FAIL → PASS · R10-07 (control positivo) · sin internet (navigator.onLine = false y sin respuesta): sigue la última sesión NO cerrada de A en este teléfono, pero no 
- CTA-R11: FAIL → PASS · R10-07 · A cierra sesión y el aviso al servidor FALLA (la cookie sobrevive); al volver a abrir: no se reabre la cuenta de A, la sesión queda cerrada e
- CTA-R11: FAIL → PASS · R10-07 · lo que escribió una versión antigua SIN propietario demostrable (cuarentena sin candidato): la administración del sitio NO ve su contenido (s
- CTA-R11: FAIL → PASS · R10-07 · cuarentena con candidato «local» mientras la sesión NO está confirmada (sin internet, última sesión de A no cerrada): no se abre su contenido
- ETQ-R11: FAIL → PASS · R10-02 · IMPORTAR un respaldo cuya revisión antigua tiene la huella correcta pero NO tiene procedencia (llega con la migración ya terminada): no da co
- ETQ-R11: FAIL → PASS · R10-02 · la misma revisión sin procedencia llega por SINCRONIZACIÓN (se aplica la sección «alimentos» recibida de otro equipo): no da compatibilidad
- ETQ-R11: FAIL → PASS · R10-02 · la misma revisión vuelve al RESTAURAR un registro desde «Eliminados por revisar»: no da compatibilidad
- ETQ-R11: FAIL → PASS · R10-02 · la revisión sin procedencia queda guardada por EDICIÓN directa y se RECARGA la app (la migración no vuelve a correr): sigue sin dar compatibi
- ETQ-R11: FAIL → PASS · R10-02 · una revisión con procedencia de OTRO producto (otro id de alimento) no se aplica a éste
- ETQ-R11: FAIL → PASS · R10-03 · producto del catálogo → precio guardado → SIN conexión y tras RECARGAR (composición): misma marca, mismo código y envase; la tienda publica i
- ETQ-R11: FAIL → PASS · R10-03 · producto del catálogo → precio guardado → SIN conexión y tras RECARGAR (alérgenos): la tienda publica el campo «alergenos» con leche. En líne
- ETQ-R11: FAIL → PASS · R10-03 · producto del catálogo → precio guardado → SIN conexión y tras RECARGAR (marca): la tienda publica OTRA marca que la declarada en el producto 
- ETQ-R11: FAIL → PASS · R10-03 · producto del catálogo → precio guardado → SIN conexión y tras RECARGAR (envase): el mismo código, pero un envase de 500 g (se revisó el de 30
- ETQ-R11: FAIL → PASS · R10-03 · revisión que NO dice qué envase se revisó (producto sin tamaño anotado) frente a un envase publicado de 500 g: la revisión no se puede demost
- ETQ-R11: FAIL → PASS · R10-06 · precio MANUAL de un producto concreto sin URL ni código («Manjar QA11», marca declarada, alérgenos «leche»): no se ofrece con alergia a la le
- ETQ-R11: FAIL → PASS · R10-06 · un precio de referencia GENÉRICO (ODEPA / mediana online: solo su nota) sigue disponible con la alergia y NO certifica ningún producto (no es
- ETQ-R11: FAIL → PASS · R10-02 · seis rutas (menú barato, menú por tienda, sustituciones, lista de compras, mayorista, granel) con revisión antigua SIN procedencia: el produc
- COL-R11: FAIL → PASS · R10-04 #4 · falla escribir «Eliminados por revisar» (sección prefs) al VOLCAR la copia y la pestaña se cierra: la operación sigue en la cola y se vuel
- COL-R11: FAIL → PASS · R10-04 #6 · dos cuentas en el mismo navegador con el MISMO registro y la misma versión: los ids de sus operaciones no chocan; volcar en una no saca de
- COL-R11: FAIL → PASS · R10-04 #9 · la persona cambia su presupuesto con el espacio LLENO: la pantalla avisa que no se pudo guardar, el cambio sigue pendiente y se guarda sol
- DIN-R11: FAIL → PASS · R10-05 · compromiso de $8.000 → exportar → desmarcar (anulado) → importar ese respaldo: el compromiso NO vuelve; presupuesto antes 43.000/exceso 3.000
- DIN-R11: FAIL → PASS · R10-05 · lo mismo SIN CONEXIÓN (el teléfono sin internet al importar): el compromiso anulado no vuelve
- DIN-R11: FAIL → PASS · R10-05 · con la LISTA LOCAL VACÍA (el compromiso se eliminó y la sincronización dejó su lápida): importar el respaldo antiguo no lo revive
- DIN-R11: FAIL → PASS · R10-05 · con OTROS compromisos: después del respaldo se anula el de $8.000 y se crea uno nuevo de $2.000; importar: el de 8.000 sigue anulado y el de 
- DIN-R11: FAIL → PASS · R10-08 · RECUPERAR el respaldo interno previo a la sincronización: un pago eliminado aquí (lista de eliminados) y el compromiso de $8.000 anulado aquí
- DIN-R11: FAIL → PASS · R10-09 · caso del propietario en el PLANIFICADOR: máximo 40.000, pagado 30.000, compromisos 8.000: la semana planificada (costo real > 2.000) EXCEDE (
- DIN-R11: FAIL → PASS · R10-09 (control) · presupuesto NORMAL (200.000, sin pagos ni compromisos): la semana cabe (motor central «dentro», cabe = true) y no aparece el aviso
- DIN-R11: FAIL → PASS · R10-09 · presupuesto REDUCIDO (1.000): excede, cabe = false, aviso; la suficiencia no se rebaja (mismo número de comidas que con presupuesto normal) y
- DIN-R11: FAIL → PASS · R10-09 · presupuesto CERO (sin dinero nuevo): nunca «cabe» si la semana cuesta algo
- DIN-R11: FAIL → PASS · R10-09 · presupuesto DESCONOCIDO / sin límite: cabe = null (no se puede afirmar que cabe ni que excede)
- DIN-R11: FAIL → PASS · R10-09 · compromisos PENDIENTES solos (máximo 40.000, sin pagos, comprometido 39.000): la semana planificada excede
- DIN-R11: FAIL → PASS · R10-09 · hogar con alergia a la leche: toda receta del plan es compatible (seguridad revisada en el plan final) y la factibilidad sigue saliendo del m
- DIN-R11: FAIL → PASS · R10-09 · el segundo intento (pisoEstricto) SE EJECUTA de verdad: se buscan presupuestos hasta que el planificador lo usa (catálogo completo de recetas
- DIN-R11: NO_APLICA → PASS · R10-09 · segundo intento del planificador (pisoEstricto): si se ejecutó, se anotan las TRES comprobaciones independientes (seguridad, cobertura, costo
- DIN-R11: FAIL → PASS · R10-05 · importar y DESPUÉS sincronizar: A tenía el compromiso de $8.000 sincronizado, exporta, lo anula, sincroniza, importa el respaldo y sincroniza

| Hallazgo | Antes (ec45a95) | Después |
|---|---|---|
| R10-01 | 1 FAIL / 1 PASS | 2 PASS |
| R10-02 | 6 FAIL / 2 PASS | 8 PASS |
| R10-03 | 5 FAIL / 2 PASS | 7 PASS |
| R10-04 | 3 FAIL / 6 PASS | 9 PASS |
| R10-05 | 5 FAIL / 3 PASS | 8 PASS |
| R10-06 | 2 FAIL | 2 PASS |
| R10-07 | 15 FAIL / 2 PASS | 17 PASS |
| R10-08 | 1 FAIL | 1 PASS |
| R10-09 | 8 FAIL / 1 NO_APLICA / 1 PASS | 10 PASS |
| control / regresión (ETQ-R11) | 1 PASS | 1 PASS |

### 17.3 Hallazgo por hallazgo (R10-01 … R10-10)
Líneas: «ec45a95» es la base auditada; «ahora» es el código de esta ronda (`app/Mi alimentacion v1.4.html`, salvo que se
diga otro archivo). La prueba negativa y el control positivo están en `qa/fase3/r11/`; el resultado antes/después sale de
`resultado_ronda11_antes.json` y `resultado_ronda11.json`.

#### R10-01 · Un espacio que ya fue de una cuenta lo adopta otra (P0, privacidad)
- **Causa raíz.** `adoptaLocal` adoptaba el espacio local de la última sesión para quien entrara, sin mirar si ese espacio
  ya estaba atado a otra cuenta (`cuenta_acceso`). Con A sin sesión (cookie vencida) y B entrando directo, B heredaba
  el espacio de A.
- **Archivo y línea.** ec45a95: llamadas a `adoptaLocal` en 1175, 1218 y 1234. Ahora: `espacioDeOtraCuenta` 1199,
  `adoptaLocal` 1200, `marcaCuenta`/`mismaCuenta` 1226–1227.
- **Reproducción sobre ec45a95.** CTA-R11 caso 1 y caso 2 (dos pestañas de A; la 2 pasa directo a B).
- **Prueba negativa.** B no puede ver, copiar ni subir NADA de A: se revisa la pantalla (un observador guarda todo texto
  que se llegó a mostrar), el almacenamiento y cada petición de sincronización. Marcador ficticio «Zorquiluma».
- **Antes.** Caso 2 FAIL: la pestaña de B recibió la alergia ficticia de A («Zorquiluma») y su presupuesto (detalle en
  `resultado_ronda11_antes.json`). Caso 1 ya pasaba en ec45a95.
- **Corrección.** `adoptaLocal` rechaza espacios de otra cuenta (`espacioDeOtraCuenta`); cada operación anota la cuenta y
  su generación (`CUENTA_GEN`) y se cancela si cambió (`mismaCuenta`); el aviso `storage` bloquea la pestaña cuando otra
  pestaña cambia de cuenta.
- **Después.** PASS.
- **Control positivo.** A vuelve a entrar y recupera todo (mismo caso 1).
- **Riesgo pendiente.** Una versión ANTIGUA de la app guardada en la caché del teléfono y abierta sin internet no tiene
  esta regla (ver 17.7).
- **Estado.** Corregido y probado en Chromium.

#### R10-02 · Revisión de etiqueta antigua sin procedencia aprueba compatibilidad (P0, alergias)
- **Causa raíz.** La procedencia se exigía solo durante una migración (`migraRevisionesSinProcedencia`). Una revisión sin
  procedencia que llegaba DESPUÉS (importar, sincronizar, restaurar, editar) se usaba igual.
- **Archivo y línea.** ec45a95: `etiquetaVigente` 8618. Ahora: `procedenciaRevision` 8762, `etiquetaVigente` 8764 (y en
  `uneAlimentoSeg`, `vale`).
- **Reproducción.** ETQ-R11: el mismo producto con una revisión con huella correcta pero sin `equipo` ni producto, por
  importación, sincronización, restauración y edición + recarga; revisión de otro producto; seis rutas.
- **Antes.** FAIL en los cuatro caminos, en «otro producto» y en las seis rutas.
- **Corrección.** La validación ocurre al USAR la revisión: exige equipo y que el producto revisado sea éste
  (`procedenciaRevision`). Una sola política para todos los caminos.
- **Después.** PASS.
- **Control positivo.** «Revisé el envase» en este equipo: compatible y sigue al recargar; seis rutas con revisión
  legítima: el producto se ofrece.
- **Riesgo pendiente.** Una revisión legítima hecha con una versión antigua queda pendiente y hay que volver a revisarla
  (es lo seguro; se explica en la pantalla).
- **Estado.** Corregido y probado.

#### R10-03 · La ficha del producto se pierde sin conexión o al recargar (P0, alergias)
- **Causa raíz.** `fichaPrecio` guardaba solo parte de la ficha (sin marca, nombre original, ingredientes, alérgenos,
  trazas ni envase). Sin conexión la app comparaba contra una ficha incompleta y lo ausente pasaba como «sin alérgenos».
  Además, una revisión que no decía qué envase se revisó valía para cualquier envase.
- **Archivo y línea.** ec45a95: `fichaPrecio` 1391, `otroEnvase` 4202. Ahora: `fichaPrecio` 1460, `uneFichas` 1465,
  `precioProductoSeguro` 1482, `otroEnvase` 4287.
- **Reproducción.** ETQ-R11: producto del catálogo → precio guardado → sin conexión y recargar, con composición,
  alérgenos, trazas, marca o envase distintos de lo revisado; revisión sin envase frente a un envase publicado de 500 g.
- **Antes.** FAIL en composición, alérgenos, marca, envase y «revisión sin envase» (trazas ya pasaba).
- **Corrección.** La ficha guardada conserva código, marca, nombre original, ingredientes, alérgenos, trazas, nombre del
  producto, envase y unidad; `uneFichas` junta lo guardado y lo publicado sin perder texto de composición; si el envase
  publicado se conoce y el revisado no, la revisión no aplica.
- **Después.** PASS.
- **Control positivo.** Exactamente el producto revisado: se ofrece en línea, sin conexión y tras recargar.
- **Estado.** Corregido y probado.

#### R10-04 · La cola de «Eliminados por revisar» se pierde si el almacenamiento falla (P0, persistencia)
- **Causa raíz.** `ALM.set` tragaba el error de almacenamiento lleno; la cola se daba por guardada; `vuelcaBorrados` la
  vaciaba aunque «Eliminados por revisar» no se hubiera escrito; los ids de operación de dos cuentas podían chocar.
- **Archivo y línea.** ec45a95: temporizador de `guardar` 1145, `guardaColaBorrados` 6295, `vuelcaBorrados` 6312,
  `aplicaSeccion` 6843. Ahora: `falloAlmacen` 1046, `guardaPendienteYa` 1171, `guardaColaBorrados` 6387,
  `exigeColaGuardada` 6393, `vuelcaBorrados` 6414, `aplicaSeccion` 6958.
- **Reproducción.** COL-R11 con falla inyectada (`QuotaExceededError`), sincronización y servidor reales.
- **Antes.** FAIL en #4 (pérdida silenciosa de la copia), #6 (choque de ids entre cuentas) y #9 (presupuesto cambiado con
  el espacio lleno sin aviso ni reintento).
- **Corrección.** El fallo se avisa (una vez por minuto) y lo no guardado sigue pendiente y se reintenta; la sección no se
  aplica ni se sube si su cola no quedó guardada; la cola se vacía solo cuando «Eliminados por revisar» quedó escrito y
  verificado; ids por propietario.
- **Después.** PASS 9/9.
- **Control positivo.** Con espacio, la copia aparece UNA vez en A, en B (dos recargas) y en un tercer equipo.
- **Estado.** Corregido y probado.

#### R10-05 · Importar un respaldo revive compromisos anulados y gastos eliminados (P0, dinero)
- **Causa raíz.** `importaDinero` reemplazaba la lista de compromisos por la del archivo y sumaba gastos que aquí ya se
  habían eliminado (había lápida de sincronización).
- **Archivo y línea.** ec45a95: `importaDinero` 6767, `uneCompromiso` 5811. Ahora: `gastoEliminado` 6875,
  `compromisoEliminado` 6876, `uneCompromisosDeOtraEpoca` 6877, `apartaEliminados` 6888, `importaDinero` 6890,
  `uneCompromiso` 5905 (gana la anulación más antigua de cualquiera de los lados).
- **Reproducción.** DIN-R11: compromiso de $8.000 → exportar → desmarcar (anulado) → importar; sin conexión; con la lista
  vacía y lápida; con otros compromisos; importar y después sincronizar en dos equipos más uno nuevo.
- **Antes.** FAIL: el compromiso volvía (A = B = C = $8.000 comprometidos después de sincronizar).
- **Corrección.** Una sola regla de unión para compromisos de otra época; lo eliminado no vuelve a sumar y queda en
  «Eliminados por revisar» para restaurarlo a mano si se quiere; el mensaje dice cuántos movimientos no se volvieron a
  sumar.
- **Después.** PASS. Caso del propietario: 40.000 / pagado 30.000 / compromisos 8.000 / alternativa 5.000 → total
  43.000, exceso 3.000, nunca «cabe» (también en las 6 rutas de DIN-R10).
- **Control positivo.** Sin lápida (nada dice que se eliminó), importar sí trae el compromiso; movimientos nuevos sí se
  importan; pagos anulados y restaurados cuentan una vez.
- **Estado.** Corregido y probado.

#### R10-06 · Precio manual de un producto concreto sin verificar; referencias genéricas (P0, alergias)
- **Causa raíz.** `precioConcreto` miraba solo URL o código: un precio manual con nombre, marca y alérgenos se trataba
  como genérico y no pasaba por la seguridad del producto.
- **Archivo y línea.** ec45a95: `precioConcreto` 1396. Ahora: 1477.
- **Reproducción.** ETQ-R11: precio manual «Manjar QA11» con marca y alérgeno «leche», con alergia a la leche.
- **Antes.** FAIL (se ofrecía). El control genérico también sale FAIL en ec45a95 porque la misma verificación comprueba
  que el precio manual SÍ se reconozca como concreto.
- **Corrección.** También es concreto si trae descripción, nombre del producto, marca, ingredientes o alérgenos.
- **Después.** PASS.
- **Control positivo.** Un precio de referencia genérico (ODEPA / mediana online) sigue disponible con la alergia y no
  certifica ningún producto.
- **Estado.** Corregido y probado.

#### R10-07 · Errores del servidor de cuentas se leían como «no hay cuentas» (P0, privacidad)
- **Causa raíz.** `preguntaSesion` trataba todo lo que no fuera 401 o un usuario como «sin_cuentas» (modo abierto):
  un 500, 503, una respuesta HTML o un servidor caído abrían el espacio local sin confirmar la identidad. Además: lo
  pendiente al cambiar de cuenta se escribía en la cuenta nueva; la importación de un archivo terminaba en la cuenta
  nueva; la cookie que sobrevivía a un cierre de sesión local reabría la cuenta; la administración veía contenido en
  cuarentena sin propietario demostrable.
- **Archivo y línea.** ec45a95: `preguntaSesion` 1205–1211, `verificaSesion` 1212, `autorizadoCuarentena` 1017. Ahora:
  `SESION_OK` 1021, `autorizadoCuarentena` 1025, `preguntaSesion` 1243, `cierraEnServidor` 1253, `verificaSesion` 1258,
  importación con `cuentaAlElegir` 10286–10295.
- **Reproducción.** CTA-R11: 500, 503, respuesta inválida y servidor caído, con y sin sincronización; escritura
  pendiente; GET y PUT retenidos; importación y pregunta abierta durante el cambio; cookie que sobrevive; cuarentena.
- **Antes.** FAIL en 15 de esos casos (se mostraba el espacio de A sin sesión confirmada).
- **Corrección.** Solo 404 o «abierto» significan «sin cuentas»; cualquier otro error bloquea la pestaña y reintenta en
  30 s; sin internet sigue solo la última sesión NO cerrada y sin sincronizar; al cerrar sesión se avisa al servidor y
  la cookie sobreviviente se cierra; la cuarentena exige procedencia y sesión confirmada.
- **Después.** PASS.
- **Control positivo.** Sin internet, la última sesión no cerrada de A sigue en este teléfono (sin sincronizar).
- **Estado.** Corregido y probado.

#### R10-08 · «Recuperar el respaldo previo a la sincronización» revive lo eliminado (P0/P1, dinero)
- **Causa raíz.** `recuperaRespaldoSync` sumaba gastos y compromisos del respaldo interno sin mirar lo eliminado aquí y
  no recalculaba.
- **Archivo y línea.** ec45a95: 7042. Ahora: 7175 (usa `gastoEliminado`, `uneCompromisosDeOtraEpoca`, `apartaEliminados`
  y recalcula con `saneaPresupuesto`/`saneaDinero`).
- **Reproducción.** DIN-R11: pago eliminado y compromiso de $8.000 anulado aquí, después recuperar.
- **Antes.** FAIL (volvían). **Después.** PASS (35.600 / exceso 0, como dice la aritmética del caso).
- **Control positivo.** Un pago que solo estaba en el respaldo sí se recupera.
- **Estado.** Corregido y probado.

#### R10-09 · El planificador decía «cabe» sin contar lo pagado ni los compromisos (P0/P1, dinero)
- **Causa raíz.** `r.resumen.cabeEnMaximo = caja <= máximo`: comparaba solo la compra de la semana con el máximo, sin lo
  pagado, lo comprometido ni lo desconocido. El segundo intento sin holgura (`pisoEstricto`) se aceptaba solo por
  cobertura.
- **Archivo y línea.** ec45a95: 8861. Ahora: `seguroPlan`/`cajaReal` 9002–9003, segundo intento 9004–9009,
  `segundoIntento` 9013, `factibilidad` 9032–9034.
- **Reproducción.** DIN-R11 planificador: 40.000 / 30.000 / 8.000; normal 200.000; reducido 1.000; cero; desconocido;
  sin precios; compromisos 39.000; alergia a la leche; segundo intento.
- **Antes.** FAIL (decía «cabe» en el caso del propietario; sin campo de factibilidad).
- **Corrección.** La factibilidad sale del motor central `F3.finanzasAlternativa` (pagado + comprometido + semana +
  desconocido); «cabe» es true solo si el motor dice «dentro», false si «excede» y null si no se puede saber. El segundo
  intento se acepta solo con tres comprobaciones independientes: seguridad del plan, cobertura (día y semana) y costo
  real (la caja de la lista de compras) menor que la semana sin presión. La suficiencia no se rebaja; si no cabe, se
  dice «no encontré un plan adecuado dentro de tu presupuesto». El protocolo de adecuación sigue APAGADO.
- **Después.** PASS 10/10. El segundo intento se EJECUTÓ de verdad (no se fuerza a mano): con el catálogo completo
  (1.561 recetas), el adulto de prueba, cuatro comidas al día, modo equilibrado y máximo 28.229 (el de la matriz P02),
  las tres comprobaciones salieron verdaderas y se aceptó: caja 28.179 frente a 51.642 sin presión de precio, 28
  recetas, todas seguras. Antes: FAIL (el campo no existía).
- **Control positivo.** Presupuesto normal 200.000: «dentro», cabe = true, sin aviso.
- **Riesgo pendiente.** La rama «se rechaza el segundo intento porque una de las tres falla» se comprueba por su
  consecuencia lógica (si alguna es falsa, la suficiencia queda protegida y se usa la semana sin presión), pero en los
  escenarios probados no se encontró uno real donde alguna fallara.
- **Estado.** Corregido y probado.

#### R10-10 · Arquitectura y tamaño
- **Causa raíz.** Riesgo de crecer el HTML y de duplicar motores al corregir.
- **Corrección.** Sin motores nuevos: las correcciones reutilizan `F3.finanzasAlternativa`, `compatibilidad`,
  `anotaBorrado`/`vuelcaBorrados` y la ficha existente. Ver 17.6.
- **Estado.** Revisado con cifras de script.

### 17.4 Pruebas intermitentes (bloque F) — todas las corridas, también las que fallaron
| Prueba | Primera pasada | Causa | Corrección | Segunda pasada |
|---|---|---|---|---|
| ESQ-R8 R7-24 F (módulo borrado de la caché, sin internet) | FAIL en `ronda8` completa, FAIL en la repetición 1, PASS en las repeticiones 2 y 3 | La verificación nueva mostró `porRed: true` estando «sin conexión»: en Chromium, `setOffline()` no corta las peticiones del service worker, y a veces el módulo llegaba igual por la red | Entorno de prueba: el servidor de prueba no entrega ese archivo mientras dura el caso. Criterio más estricto (`enCache === false` **y** `porRed === false`) | PASS en `ronda8` completa y en las 3 repeticiones seguidas |
| ronda3 r3_c2_invalidacion | PASS en la corrida completa y en las 3 repeticiones | Archivo temporal borrado antes de que el lector terminara (carrera) | Archivo en memoria; errores del lector anotados; captura y estado de pantalla si vence el tiempo | PASS en la corrida completa y en las 3 repeticiones |

Ninguna de las dos devuelve `null` como PASS: un valor ausente es FAIL.

### 17.5 Regresión completa (segunda pasada, código final; `qa/fase3/regresion_r11/`)
| Suite | total | PASS | FAIL | NOT_RUN | BLOCKED | NO_APLICA | AUSENTE | 10.ª ronda (total/PASS/FAIL) |
|---|---|---|---|---|---|---|---|---|
| ronda10 | 71 | 71 | 0 | 0 | 0 | 0 | 0 | 70/70/0 |
| ronda9 | 55 | 55 | 0 | 0 | 0 | 0 | 0 | 55/55/0 |
| ronda8 | 292 | 287 | 0 | 0 | 1 | 3 | 1 | 292/286/1 |
| ronda7 | 112 | 111 | 0 | 0 | 1 | 0 | 0 | 112/111/0 |
| ronda6 | 81 | 78 | 0 | 1 | 2 | 0 | 0 | 81/78/0 |
| ronda5 | 55 | 53 | 0 | 1 | 1 | 0 | 0 | 55/53/0 |
| ronda4 | 87 | 82 | 0 | 4 | 1 | 0 | 0 | 87/82/0 |
| ronda3 | 101 | 99 | 0 | 1 | 1 | 0 | 0 | 91/88/1 |
| rep_esq_1 | 11 | 10 | 0 | 0 | 0 | 1 | 0 | — |
| rep_esq_2 | 11 | 10 | 0 | 0 | 0 | 1 | 0 | — |
| rep_esq_3 | 11 | 10 | 0 | 0 | 0 | 1 | 0 | — |
| rep_r3c2_1 | 11 | 11 | 0 | 0 | 0 | 0 | 0 | — |
| rep_r3c2_2 | 11 | 11 | 0 | 0 | 0 | 0 | 0 | — |
| rep_r3c2_3 | 11 | 11 | 0 | 0 | 0 | 0 | 0 | — |

- **ronda11** (después): 65 total · 65 PASS · 0 FAIL · 0 NOT_RUN · 0 BLOCKED · 0 NO_APLICA. Antes (ec45a95): 18 PASS · 46
  FAIL · 1 NO_APLICA.
- **Matriz de 34 casos:** 26 PASS · 2 FAIL · 5 NOT_RUN · 1 BLOCKED (igual que en la 10.ª ronda). Los 2 FAIL (C01 «Enero
  completo 2027», C02 «Navegación meses/años») y los NOT_RUN C03/C04 son del calendario completo, que por instrucción está
  en el PR #5 y no se integra. T01–T03 NOT_RUN (ofertas, precio futuro, comparación de tienda: sin datos reales). C06
  BLOCKED (móvil y lectores reales).
- **pytest:** 93 passed · 1 skipped · 0 failed.
- **Auditoría** (`scripts/auditoria_app.mjs`): 0 errores de página, contraste 0, botones bajo 44 px 0, letra bajo 11 px 0,
  CLS 0.
- **NOT_RUN / BLOCKED / NO_APLICA / AUSENTE de suites anteriores (sin cambio, ninguno cuenta como aprobado):** D1 real
  (ronda3/4/5, NOT_RUN: este entorno no llega a Cloudflare); Safari/WebKit, VoiceOver, TalkBack, NVDA y teléfonos reales
  (BLOCKED en ronda3–8); zoom de ventana (ronda6, NOT_RUN); calendario y reparto por fechas (ronda4, NOT_RUN: PR #5);
  menú de menor costo con el snapshot local (ronda4 HOG-R4, NOT_RUN; recuperado en HOG-R7); «ingresos» (ronda8,
  AUSENTE: la función no existe); tres NO_APLICA de ronda8 cubiertos por otros grupos.

Primera pasada (antes de corregir las pruebas y la regresión de 17.8; `regresion_r11/primera_pasada/`):

| Suite | total | PASS | FAIL | NOT_RUN | BLOCKED | NO_APLICA | AUSENTE  |
|---|---|---|---|---|---|---|--- |
| ronda11 | 64 | 63 | 0 | 0 | 0 | 1 | 0  |
| ronda10 | 71 | 71 | 0 | 0 | 0 | 0 | 0  |
| ronda9 | 55 | 52 | 3 | 0 | 0 | 0 | 0  |
| ronda8 | 292 | 282 | 5 | 0 | 1 | 3 | 1  |
| ronda7 | 112 | 107 | 4 | 0 | 1 | 0 | 0  |
| ronda6 | 81 | 77 | 1 | 1 | 2 | 0 | 0  |
| ronda5 | 55 | 53 | 0 | 1 | 1 | 0 | 0  |
| ronda4 | 87 | 82 | 0 | 4 | 1 | 0 | 0  |
| ronda3 | 101 | 99 | 0 | 1 | 1 | 0 | 0  |
| rep_esq_1 | 11 | 9 | 1 | 0 | 0 | 1 | 0  |
| rep_esq_2 | 11 | 10 | 0 | 0 | 0 | 1 | 0  |
| rep_esq_3 | 11 | 10 | 0 | 0 | 0 | 1 | 0  |
| rep_r3c2_1 | 11 | 11 | 0 | 0 | 0 | 0 | 0  |
| rep_r3c2_2 | 11 | 11 | 0 | 0 | 0 | 0 | 0  |
| rep_r3c2_3 | 11 | 11 | 0 | 0 | 0 | 0 | 0  |

### 17.6 Arquitectura y tamaño (R10-10), cifras de `scripts/tamano_html.mjs` y `gzip -9`
| Recurso | ec45a95 | Ahora |
|---|---|---|
| HTML (`app/Mi alimentacion v1.4.html`) | 910.827 bytes · gzip 291.741 | 931.705 bytes (44,4 % de 2.097.152) · gzip 298.345 |
| Módulo de datos `app/datos/incrustados.js` | 1.336.030 · huella 86f0cfb184c7 | sin cambio (misma huella, verificada) |
| `app/sw.js` | 9.014 | 9.014 (solo cambia la etiqueta de caché a `ma-2026-12-29-r11`) |
| Conjunto HTML + módulos | 2.246.857 | 2.267.735 |
- Integridad: `node scripts/integridad.mjs --verificar` → ok.
- Sin motores paralelos: dinero por `F3.finanzasAlternativa`; seguridad por `compatibilidad`/`procedenciaRevision`;
  copias por `anotaBorrado`/`vuelcaBorrados`; una sola regla `uneCompromisosDeOtraEpoca` para importar y recuperar.
- Contrato de datos: no cambió la forma de lo que se sincroniza, así que NO se subió la versión del protocolo. Los campos
  nuevos (`etiquetaOk.equipo/alimento/ref/envase`, ficha ampliada del precio) son opcionales: un cliente antiguo los
  ignora y uno nuevo trata su ausencia como «sin procedencia» (pendiente de revisión, lo seguro).
- **Versiones antiguas que todavía pueden escribir:** una app anterior a r11 guardada en la caché de un teléfono y abierta
  sin internet sigue con sus reglas viejas hasta que se actualiza. No se puede corregir desde la versión nueva un código
  que no corre. Al actualizarse, la versión nueva aplica las reglas a lo que encuentre.

### 17.7 Lo que NO se probó (no cuenta como aprobado)
Safari / WebKit, iPhone, Android y cualquier teléfono físico, lectores de pantalla reales (VoiceOver, TalkBack, NVDA) y el
D1 real de Cloudflare. Todo se probó en Chromium sin interfaz, con servidores locales sobre SQLite en memoria.

### 17.8 Pruebas históricas actualizadas y regresión de la app encontrada en esta ronda
- **Regresión de la app (corregida en la app; prueba sin cambio):** BOR-R8 R7-06. Al corregir R10-05, el gasto eliminado
  que traía un respaldo ya no llegaba a «Eliminados por revisar». Ahora `importaDinero` y `recuperaRespaldoSync` lo
  dejan allí (`apartaEliminados`, línea 6888) con el motivo.
- **Datos de entrada de controles positivos (las afirmaciones no cambiaron):** ETQ-R9, RUT-R9, ALI-R8, ALE-R7, HOG-R7,
  ALE-R6 y pytest `test_alergias_sin_falsos_negativos_conocidos` fabricaban a mano una revisión de etiqueta SIN
  procedencia ni envase. Es exactamente lo que R10-02 y R10-03 obligan a rechazar, así que sus controles («revisada →
  compatible») fallaron. Ahora la revisión se arma como la deja el botón «Revisé el envase» (`revisionEtiqueta` o los
  campos `alimento`, `ref`, `equipo` y, si la tienda publica envase, `envase`). Archivos: `qa/fase3/r9/02_etiquetas.mjs`,
  `qa/fase3/r9/03_rutas.mjs`, `qa/fase3/r8/02_alimentos.mjs`, `qa/fase3/ronda7.mjs`, `qa/fase3/ronda6.mjs`,
  `tests/test_db.py`. Cada cambio lleva un comentario «11.ª ronda». Las pruebas NEGATIVAS (sin revisión, revisión de otra
  alergia, composición cambiada) no se tocaron y siguen pasando.
- **Entorno de prueba:** `qa/fase3/r8/13_esquemas.mjs` (17.4) y `qa/fase3/ronda3.mjs` (17.4).

## 18. Duodécima ronda — estabilización profunda y auditoría interna (mandato del propietario sobre `4bcb714` + evidencia `a57138e`)

Mandato «Ronda 12», recibido completo (bloques A a Q). Orden seguido: A → B → C → D → E → F → H → I → G → J → M → K/L/O/P/Q.
No se fusionó el PR #4 (sigue en borrador), no se publicó nada, no se tocó el PR #5 y no se agregó el calendario 2027.
No se agregaron recetas, imágenes, funciones comerciales ni integraciones. No se activó ningún protocolo nutricional
(adecuación sigue APAGADA). No se aumentó ninguna tolerancia y no se borró ninguna prueba. Todo usa datos y cuentas
sintéticos y servidores locales (nunca producción ni datos reales). Bitácora detallada y reanudable:
`docs/RONDA12_REGISTRO.md`.

- Base auditada: HTML SHA-256 `f21ca98116df32a62588a5b63f056f96ef6d2427fc92b45f6925ee7d86d48a5e` (931.705 bytes).
- Las pruebas «antes» corren sobre una copia inmutable de `4bcb714` (SHA verificado), con su propio servidor (`worker/`).
- Módulo de datos `app/datos/incrustados.js`: sin cambio (1.336.030 bytes, misma huella; verificado con
  `node scripts/integridad.mjs --verificar`).

### 18.1 Qué se probó y cómo
- `qa/fase3/ronda12.mjs`: arnés de la 11.ª ronda con la carpeta `qa/fase3/r12/` (opciones `--solo`, `--app`, `--worker`,
  `--r12`, `--salida`). Servidores: sincronización (`worker/index.js`) y cuentas (`worker/acceso.js`) sobre SQLite en
  memoria (no es el D1 de Cloudflare). `versionApp(commit)` sirve el código REAL de un commit anterior en el mismo origen.
- Nueve grupos, 160 comprobaciones:
  - **FIN-R12 (R11-01), 21:** factibilidad con el desembolso real (catálogo real, reserva, lotes vencidos, meses, recarga).
  - **ETQ-R12 (R11-02, R11-06, R12-NEW-07), 29:** evidencia de la revisión de etiqueta y productos anotados a mano.
  - **PRI-R12 (R11-03), 22:** privacidad global de la pantalla al bloquear, cambiar de cuenta o cerrar sesión.
  - **PEN-R12 (R11-04, R12-NEW-01), 21:** cambios que el almacenamiento rechazó (`QuotaExceededError` inyectado).
  - **COM-R12 (R11-05, R12-NEW-02, R12-NEW-04), 13:** compras, pagos e inventario al importar, recuperar y sincronizar.
  - **PLA-R12 (R11-07), 18:** cada rama de rechazo del segundo intento del planificador.
  - **ELI-R12 (R11-10, R12-NEW-06), 7:** «Eliminados por revisar» con 0/1/20/21/301 registros y teclado.
  - **VER-R12 (R11-08), 7:** cliente REAL de 4bcb714 frente al servidor del repositorio.
  - **SIM-R12 (bloque G, R12-NEW-05), 22 perfiles sintéticos** (9 reglas cada uno, esperados calculados fuera de la app).
- Además: comprobación explícita de R11-09 en ESQ-R8 (`qa/fase3/r8/13_esquemas.mjs`), regresión completa de todas las
  rondas anteriores, matriz de 34 casos, pytest y `scripts/auditoria_app.mjs`.

### 18.2 Resultados antes / después (generado por `python3 qa/fase3/tabla_r12.py`)
| Grupo | Hallazgo | Antes (4bcb714) | Después |
|---|---|---|---|
| FIN-R12 | R11-01 | 13 FAIL / 8 PASS | 21 PASS |
| ETQ-R12 | R11-02 · R11-06 | 18 FAIL / 11 PASS | 29 PASS |
| PRI-R12 | R11-03 | 12 FAIL / 10 PASS | 22 PASS |
| PEN-R12 | R11-04 · R12-NEW-01 | 12 FAIL / 9 PASS | 21 PASS |
| COM-R12 | R11-05 · R12-NEW-02 · R12-NEW-04 | 9 FAIL / 4 PASS | 13 PASS |
| PLA-R12 | R11-07 | 11 FAIL / 7 PASS | 18 PASS |
| ELI-R12 | R11-10 | 4 FAIL / 3 PASS | 7 PASS |
| VER-R12 | R11-08 | 3 FAIL / 1 NO_APLICA / 3 PASS | 1 NO_APLICA / 6 PASS |
| SIM-R12 | bloque G (R12-NEW-05) | 22 FAIL | 22 PASS |
| **Total** | | 104 FAIL / 1 NO_APLICA / 55 PASS | 1 NO_APLICA / 159 PASS |

Cambios de estado (antes → después):
- FIN-R12: FAIL → PASS · A3 envase completo: 1 kg a $5000, la receta usa 100 g (proporcional 500, desembolso 5000); máximo 1000 → excede por 4000, nunca «dentro»
- FIN-R12: FAIL → PASS · A5 stock parcial: necesita 700 g, hay 300 g, envase 500 g a $3000 → desembolso 3000; máximo 4000 → «dentro»
- FIN-R12: FAIL → PASS · A5 sin el stock: 700 g → 2 envases = 6000; máximo 4000 → excede por 2000 (la caja proporcional 4200 excedía solo por 200)
- FIN-R12: FAIL → PASS · A5 lote VENCIDO antes de la comida (300 g que vencen el 2027-01-03): no cuenta → 6000, excede por 2000
- FIN-R12: FAIL → PASS · A7 máximo $0 con una compra de $5.000 → excede por 5.000 (0 no es «sin límite»)
- FIN-R12: FAIL → PASS · A2 propietario: máximo 40000, pagado 30000, comprometido 8000, compra 5000 (envase de 1 kg; la receta usa 100 g = 500 proporcional) → total 43000, exc
- FIN-R12: FAIL → PASS · A2 con reserva 10 %: operativo 36000, total 43000 → exceso 7000 (la reserva se aparta UNA vez)
- FIN-R12: FAIL → PASS · A8 semana de enero con presupuesto mensual 31000 (reserva 0): máximo de la semana 7000; compra 5.000 → «dentro»; 8.000 → excede por 1000
- FIN-R12: FAIL → PASS · A9 solo hay envase de 5 kg a $15.000 (mayorista): la receta usa 100 g → desembolso 15.000; máximo 10.000 → excede por 5.000
- FIN-R12: FAIL → PASS · A10 misma cotización: con el plan guardado, el total de la factibilidad del planificador = pagado + comprometido + pendiente de la lista de Compras; y
- FIN-R12: FAIL → PASS · control: cotizar un plan CANDIDATO distinto del guardado no cambia el plan, la lista de compras, los marcados ni la despensa
- FIN-R12: FAIL → PASS · planificador real: planificaSemana con una sola receta (100 g de un envase de 1 kg a $5.000): la factibilidad = la compra en envases del plan que entr
- FIN-R12: FAIL → PASS · A1 catálogo real (perfil de la matriz P01, máximo semanal 40.649): la factibilidad del planificador usa el pendiente de la lista de Compras del plan e
- ETQ-R12: FAIL → PASS · control positivo · revisión COMPLETA (procedencia, 300 g anotados) del producto EXACTO: receta compatible y el producto publicado de 300 g también
- ETQ-R12: FAIL → PASS · control positivo · cambio SOLO de formato del nombre (mayúsculas y espacios dobles) tras una revisión completa: sigue compatible
- ETQ-R12: FAIL → PASS · 1 · revisión CON procedencia pero SIN envase (el alimento no tenía tamaño): no da compatibilidad
- ETQ-R12: FAIL → PASS · 2 · revisión sin envase y DESPUÉS el alimento recibe un tamaño (300 g): la revisión no se completa con el dato actual (sigue sin valer)
- ETQ-R12: FAIL → PASS · 3 · revisión de 300 g frente al producto de 500 g (publicado) y frente al alimento cambiado a 500 g: no vale
- ETQ-R12: FAIL → PASS · 4 · revisión de 300 g frente a un envase de 300 ml (otra unidad) y alimento cambiado a ml: g ≠ ml
- ETQ-R12: FAIL → PASS · 5 · revisión de UNA unidad frente a un paquete de 6 unidades
- ETQ-R12: FAIL → PASS · 12 · producto concreto SIN código ni URL pero claramente procesado («Salsa QA12 de tomate» de una boleta): es envasado, no compatible sin revisar
- ETQ-R12: FAIL → PASS · J.2 (R12-NEW-07) · un alimento SIMPLE anotado a mano cuyo nombre CONTIENE una palabra de proceso dentro de otra («Plátanos», «Pan amasado», «Durazno p
- ETQ-R12: FAIL → PASS · 13 · alimento MANUAL con composición desconocida (categoría Otros, sin ingredientes): no compatible con la alergia
- ETQ-R12: FAIL → PASS · 15 · revisión ANTIGUA (11.ª ronda: envase numérico sin unidad) presente después de la migración: no vale
- ETQ-R12: FAIL → PASS · 16 · la revisión antigua vuelve desde un RESPALDO importado (botón real de importar): no vale, queda guardada
- ETQ-R12: FAIL → PASS · 17 · la revisión antigua llega por SINCRONIZACIÓN (sección «alimentos» aplicada): no vale
- ETQ-R12: FAIL → PASS · 18 · la revisión antigua vuelve al RESTAURAR desde «Eliminados por revisar»: no vale
- ETQ-R12: FAIL → PASS · B.3 · frescos: «Tomate granel kg» (verdura simple del catálogo) compatible; mezcla, marinado, condimentado, elaborado a granel y fresco con ingredient
- ETQ-R12: FAIL → PASS · B.5 · revisión SIN presentación (1): el producto no se usa en NINGUNA de las seis rutas ni en recetario, semana guardada o plan manual
- ETQ-R12: FAIL → PASS · B.5 · revisión antigua de la 11.ª ronda (15): tampoco se usa en ninguna ruta
- ETQ-R12: FAIL → PASS · UI · el botón «Revisé el envase» de un alimento SIN tamaño pide la presentación; sin ella no guarda; con 300 g sí, y queda compatible tras recargar
- PRI-R12: FAIL → PASS · C.3 · A con bienvenida INCOMPLETA y verificación de sesión con error 500: no se abre la bienvenida ni ninguna ventana; ni el DOM, ni los campos, ni lo
- PRI-R12: FAIL → PASS · C.3 · A con bienvenida INCOMPLETA y verificación de sesión con error 503: no se abre la bienvenida ni ninguna ventana; ni el DOM, ni los campos, ni lo
- PRI-R12: FAIL → PASS · C.3 · A con bienvenida INCOMPLETA y verificación de sesión con respuesta HTML inválida: no se abre la bienvenida ni ninguna ventana; ni el DOM, ni los
- PRI-R12: FAIL → PASS · C.3 · A con bienvenida INCOMPLETA y verificación de sesión con servidor inaccesible: no se abre la bienvenida ni ninguna ventana; ni el DOM, ni los ca
- PRI-R12: FAIL → PASS · C.3 · cambio de cuenta con la BIENVENIDA de A ABIERTA (mostrando su resumen): se cierra; nada de A queda en el DOM ni en los campos; el nombre de cuen
- PRI-R12: FAIL → PASS · C.3 · cambio de cuenta con una VENTANA abierta que muestra datos de A (texto para copiar del perfil): se cierra; su botón «copiar» ya no existe y nada
- PRI-R12: FAIL → PASS · C.3 · cambio de cuenta DURANTE una exportación de A (descarga en curso): no se entrega ningún archivo con datos de A después del cambio
- PRI-R12: FAIL → PASS · C.3 · cambio de cuenta DURANTE la creación de un código de sincronización iniciada por A: no se crea código en B, B no sube nada y A no queda con un c
- PRI-R12: FAIL → PASS · C.3 · cambio de cuenta DURANTE la conexión con un código (A escribió un código con datos): la pestaña, ahora de B, no se conecta a ese código ni recib
- PRI-R12: FAIL → PASS · C.3 · DOS pestañas: la 1 (A) tiene la bienvenida y una ventana con datos abiertas; la 2 entra como B: la 1 cierra todo y queda bloqueada; la 2 no tien
- PRI-R12: FAIL → PASS · C.3 · respuesta ANTIGUA de autenticación (A, lenta) que llega DESPUÉS de una más nueva (B): manda la más nueva; nada de A
- PRI-R12: FAIL → PASS · C.2 · un aviso o una ventana pedidos MIENTRAS la pestaña está bloqueada (p. ej. un aviso diferido) no se muestran
- PEN-R12: FAIL → PASS · D.3 · CUOTA AGOTADA (todo el almacenamiento rechaza): el cambio no se presenta como guardado (estado «sin guardar», un «Listo…» se reemplaza por el av
- PEN-R12: FAIL → PASS · D.3 · fallo de UNA sola sección (prefs): las otras se guardan; la que falló queda pendiente y se escribe al recuperarse
- PEN-R12: FAIL → PASS · D.3 · fallo de VARIAS secciones (prefs y despensa): ninguna se da por guardada; ambas se escriben al recuperarse, sin duplicar
- PEN-R12: FAIL → PASS · D.3 · error al guardar PREFERENCIAS (una alergia nueva) y cambio de cuenta: la alergia queda en A (no en B), una vez
- PEN-R12: FAIL → PASS · D.3 · error al guardar COMPROMISOS y cambio de cuenta con el fallo activo: el compromiso no se pierde, queda solo en A y una vez
- PEN-R12: FAIL → PASS · D.3 · error al guardar INVENTARIO (lote de despensa), cambio de cuenta y vuelta: el lote vuelve solo a A, una vez
- PEN-R12: FAIL → PASS · D.3 · error al guardar una BOLETA y RECARGA ABRUPTA con el fallo activo: tras recargar, la boleta sigue (una vez) y se guarda al haber espacio
- PEN-R12: FAIL → PASS · D.3 · CIERRE DE SESIÓN durante un guardado pendiente con el almacenamiento fallando: la pantalla deja de mostrar el cambio, no queda en el espacio neu
- PEN-R12: FAIL → PASS · D.3 · CAMBIO DE CUENTA con el almacenamiento LLENO: B no recibe el cambio de A; A lo conserva y lo recupera al volver
- PEN-R12: FAIL → PASS · D.3 · RECARGA ABRUPTA con todo el almacenamiento fallando (el cambio no alcanzó a escribirse): tras recargar sigue en pantalla y se guarda al haber es
- PEN-R12: FAIL → PASS · D.3 · CIERRE tras persistir solo PARTE de una operación (compra: lote guardado, gasto no) y recarga: al recuperarse están las dos partes, una vez
- PEN-R12: FAIL → PASS · D.3 · fallo ANTES de aplicar una sección sincronizada (B no puede escribir prefs): no se informa éxito; al recuperarse B tiene lo de A, una vez
- COM-R12: FAIL → PASS · E.1 · caso principal: receta real con arroz → marcar comprado → compromiso → exportar → desmarcar → anular → importar el respaldo antiguo: el arroz NO
- COM-R12: FAIL → PASS · E.2 · compra parcialmente CONSUMIDA después del respaldo: importar el respaldo antiguo no devuelve lo consumido al inventario
- COM-R12: FAIL → PASS · E.2 · lote AGOTADO después del respaldo: importar el respaldo antiguo no lo vuelve a llenar
- COM-R12: FAIL → PASS · E.2 · compra REPETIDA del mismo ingrediente (dos lotes, dos compromisos): un respaldo de antes de la segunda no la borra ni duplica la primera
- COM-R12: FAIL → PASS · E.2 · compromiso ELIMINADO aquí (lápida de la sincronización) de una compra de la lista: el respaldo antiguo no lo revive ni vuelve a marcar el arroz
- COM-R12: FAIL → PASS · E.2 · respaldo interno («Recuperar lo que había en este equipo antes de conectarlo»): no revive una compra anulada después
- COM-R12: FAIL → PASS · E.2 · importación SIN CONEXIÓN y sincronización posterior; dos equipos importan versiones distintas; un TERCER equipo nuevo recibe un resultado consol
- COM-R12: FAIL → PASS · E.2 · marca «comprado» REVIVIDA por un equipo con versión anterior y recibida por sincronización: no se cobra otra vez (marcado sin pago = 0), el arro
- COM-R12: FAIL → PASS · E.2 · una versión ANTERIOR de la app, en este mismo navegador, dejó GUARDADA la marca «comprado» de una compra ya anulada: al abrir con esta versión n
- PLA-R12: FAIL → PASS · F.0a (informe) · el segundo intento informa sus comprobaciones INDEPENDIENTES (comidas, porciones, protegidos, cobertura recalculada) y todas dan sí e
- PLA-R12: FAIL → PASS · F.2 · mejora el precio pero EMPEORA la cobertura (70 % de los nutrientes de la comida reemplazada; el resumen del candidato dice que no cambió) → rech
- PLA-R12: FAIL → PASS · F.4 · conserva la cobertura y es más barato pero EXCEDE el presupuesto ($1.000): se usa la opción más barata, pero NUNCA se declara factible (estado «
- PLA-R12: FAIL → PASS · F.5 · tiene un ingrediente SIN PRECIO (no se toma como $0) → rechazado por costo real (más precios desconocidos)
- PLA-R12: FAIL → PASS · F.6 · tiene una PORCIÓN INVÁLIDA (−1) → rechazado por porciones
- PLA-R12: FAIL → PASS · F.7 · OMITE una comida obligatoria → rechazado (faltan comidas)
- PLA-R12: FAIL → PASS · F.7b · OMITE una comida obligatoria pero COMPENSA en otra comida del mismo día (misma cobertura, más barato): solo la comprobación de comidas lo detec
- PLA-R12: FAIL → PASS · F.8 · OMITE un día completo (domingo) → rechazado (faltan comidas)
- PLA-R12: FAIL → PASS · F.0b (informe) · con el integrante protegido, la comprobación independiente de su porción da sí en el control
- PLA-R12: FAIL → PASS · F.11 · PORCIONES INCORRECTAS de un integrante protegido (la comida trae 0,3 porciones y el menor necesita 0,6) → rechazado (porción del protegido)
- PLA-R12: FAIL → PASS · F.12 · noAbarata usa el DESEMBOLSO real: un primer intento con la misma cobertura que dice costar $1 pero que en la compra real cuesta más → se usa la
- ELI-R12: FAIL → PASS · I.2 · 21 registros: se ven 20 (el más reciente primero) con «Mostrando 20 de 21»; «Ver 1 más» muestra el más antiguo y el botón desaparece
- ELI-R12: FAIL → PASS · I.2 · 301 registros: se ven de a 20; «Ver todos» muestra los 301; lo guardado (memoria y teléfono) sigue siendo 301, sin recortes
- ELI-R12: FAIL → PASS · I.2 · RESTAURAR un registro antiguo (el n.º 0 de 301, fuera de los 20 más recientes) y RECARGAR: vuelve a la despensa, sale de la lista (quedan 300) y
- ELI-R12: FAIL → PASS · I.2 · TECLADO: con Tab se llega a «Ver 20 más», Enter muestra 20 más y el foco pasa al primero de los nuevos; Tab lleva a su «Restaurar» y Enter lo re
- VER-R12: FAIL → PASS · H · el equipo «antiguo» corre de verdad otra versión (4bcb714) y el nuevo la de esta rama; ambos conectan al mismo código
- VER-R12: FAIL → PASS · H.4 · cliente antiguo con datos financieros DESACTUALIZADOS: vuelve a marcar «comprado» una compra ya anulada (lo que hace la versión 4bcb714 al impor
- VER-R12: FAIL → PASS · H.5 · PESTAÑA ANTIGUA abierta (4bcb714) en el mismo navegador: vuelve a marcar «comprado» una compra que la pestaña nueva ya anuló → la pestaña antigu
- SIM-R12: FAIL → PASS · G01 adulto con presupuesto amplio
- SIM-R12: FAIL → PASS · G02 adulto con presupuesto ajustado
- SIM-R12: FAIL → PASS · G03 adulto con presupuesto CERO (no es «sin límite»)
- SIM-R12: FAIL → PASS · G04 persona que eligió «sin límite» de presupuesto
- SIM-R12: FAIL → PASS · G22 presupuesto SIN INFORMAR (vacío: no es $0 ni «sin límite»)
- SIM-R12: FAIL → PASS · G05 adulto con meta opcional de proteína (entrenamiento de fuerza)
- SIM-R12: FAIL → PASS · G06 alergia a la leche
- SIM-R12: FAIL → PASS · G07 alergias múltiples (leche, huevo, maní, mariscos)
- SIM-R12: FAIL → PASS · G08 vegetariana
- SIM-R12: FAIL → PASS · G09 exclusiones (cebolla, cilantro)
- SIM-R12: FAIL → PASS · G10 hogar con dos adultos
- SIM-R12: FAIL → PASS · G11 hogar con adulto y menor
- SIM-R12: FAIL → PASS · G12 hogar con embarazo (titular)
- SIM-R12: FAIL → PASS · G13 hogar con restricciones DISTINTAS por integrante (adulto sin leche, menor sin huevo)
- SIM-R12: FAIL → PASS · G14 inventario abundante
- SIM-R12: FAIL → PASS · G15 sin inventario
- SIM-R12: FAIL → PASS · G16 compra a granel (stock en kilos)
- SIM-R12: FAIL → PASS · G17 congelador con varios lotes del mismo ingrediente
- SIM-R12: FAIL → PASS · G18 compra mayorista ya pagada ($60.000)
- SIM-R12: FAIL → PASS · G19 precio manual (más bajo que la referencia) de un ingrediente del plan
- SIM-R12: FAIL → PASS · G20 solo teléfono (pantalla 390 × 844)
- SIM-R12: FAIL → PASS · G21 COMBINADO: hogar con alergias, presupuesto ajustado, inventario parcial y una compra ya pagada

| Hallazgo | Antes (4bcb714) | Después |
|---|---|---|
| control / regresión (COM-R12) | 9 FAIL / 4 PASS | 13 PASS |
| control / regresión (ELI-R12) | 4 FAIL / 3 PASS | 7 PASS |
| control / regresión (ETQ-R12) | 18 FAIL / 11 PASS | 29 PASS |
| control / regresión (FIN-R12) | 13 FAIL / 8 PASS | 21 PASS |
| control / regresión (PEN-R12) | 12 FAIL / 9 PASS | 21 PASS |
| control / regresión (PLA-R12) | 11 FAIL / 7 PASS | 18 PASS |
| control / regresión (PRI-R12) | 12 FAIL / 10 PASS | 22 PASS |
| control / regresión (SIM-R12) | 22 FAIL | 22 PASS |
| control / regresión (VER-R12) | 3 FAIL / 1 NO_APLICA / 3 PASS | 1 NO_APLICA / 6 PASS |

### 18.3 Fichas por hallazgo

Líneas de `app/Mi alimentacion v1.4.html` en el commit final. El detalle completo de cada bloque está en
`docs/RONDA12_REGISTRO.md`. Las cifras «Antes» son de la copia de 4bcb714 y las de «Después», del código final.

#### R11-01 · Prioridad P0 · factibilidad con el desembolso real
- **Causa raíz:** `finalizaPlan` entregaba al motor la caja PROPORCIONAL (precio × gramos), no lo que se paga en la tienda
  (envases completos de lo que falta).
- **Reproducción:** catálogo real, perfil P01. La semana sale «dentro» con $32.444 aunque la compra real es $59.122 y el
  máximo $40.649.
- **Archivo y línea:**
  - `cotizaPlan` (l. 9887): contrato único;
  - `finalizaPlan` (l. 9340);
  - `anotaCaja`;
  - segundo intento y `noAbarata` en `planificaSemana`.
- **Solución:** una sola cifra para decidir, el desembolso de la MISMA lista de Compras. Consumo, caja y desembolso van
  separados y no se suman entre sí.
- **Antes:** FIN-R12 8/21. **Después:** 21/21.
- **Control positivo:** semana que cabe → «dentro»; «sin límite» → «sin_limite».
- **Pruebas adicionales:**
  - SIM-R12 r4/r5 en 22 perfiles (en 4bcb714, G18 «dentro» con $60.000 ya pagados);
  - mutación (volver a la caja proporcional) 6/21.
- **Riesgos:** el desembolso depende de la lista de Compras; sin lista, «no verificable» (nunca «dentro»).
- **Estado:** corregido y probado.

#### R11-02 / R11-06 · P0 · evidencia de la revisión de etiqueta y productos procesados anotados a mano
- **Causa raíz:**
  - una revisión sin presentación valía para cualquier envase (g = ml);
  - «envasado» solo con código de barras o URL.
- **Reproducción:** ETQ-R12, 20 casos negativos.
- **Archivo y línea:**
  - `evidenciaRevision` (l. 9022);
  - `esEnvasado` / `procesadoManual` (l. 8958 / 8956; `procRe` l. 8955);
  - `modalRevisaEtiqueta` (l. 4729).
- **Solución:** contrato único de evidencia (procedencia, huella, sello, presentación {cant, u}).
- **Antes:** 11/28 (ETQ-R12 del bloque B; con J.2, 11/29). **Después:** 29/29.
- **Control positivo:** tres revisiones válidas siguen valiendo.
- **Pruebas adicionales:** mutaciones 18/28 y 26/28.
- **Riesgos:** una revisión antigua sin envase pide revisar otra vez (más trabajo, más seguro).
- **Estado:** corregido.

#### R11-03 · P0 · privacidad global de la interfaz
- **Causa raíz:** la autorización solo se revisaba al pintar la vista principal.
- **Reproducción:** PRI-R12, 20 escenarios (bienvenida, ventanas, exportar, portapapeles, respuestas tardías).
- **Archivo y línea:**
  - `accesoCerrado` / `ocultaPrivado` / `bienvenidaSiFalta` (l. 1293–1299);
  - `abreModal`, `avisa`, `confirma`, `modalSync`, exportar.
- **Antes:** 10/22. **Después:** 22/22.
- **Control positivo:** la bienvenida aparece con sesión confirmada; exportar sin cambio de cuenta funciona.
- **Pruebas adicionales:** mutaciones 17/22 y 19/22.
- **Riesgos:** no se probó con lector de pantalla real.
- **Estado:** corregido.

#### R11-04 · P0 · cambios que el almacenamiento rechazó
- **Causa raíz:** con la escritura fallida, el cambio quedaba solo en memoria y un cambio de cuenta lo borraba.
- **Archivo y línea:** `retiene` (l. 1129), `reintentaRetenidos` (l. 1139), `EN_CURSO`, `avisa`.
- **Antes:** PEN-R12 9/21. **Después:** 21/21.
- **Control positivo:** el cambio de cuenta sin fallo sigue igual.
- **Pruebas adicionales:** mutación D1 10/21.
- **Riesgos:** si se cierra el navegador con el almacenamiento lleno, lo retenido (sessionStorage) se pierde; el aviso lo dice.
- **Estado:** corregido.

#### R12-NEW-01 · P0 (nuevo) · un fallo al aplicar lo recibido borraba un gasto de otro equipo
- **Causa raíz:** `SYNC.est` quedaba con lo combinado aunque no se hubiera aplicado; la vuelta siguiente lo tomaba como
  «borrado aquí».
- **Archivo y línea:** `restauraFotoSync` (l. 7154); `SYNC_FOTO = fotoSyncK(k)` (l. 7211).
- **Antes:** PEN-R12 «fallo ANTES de aplicar» FAIL. **Después:** PASS.
- **Pruebas adicionales:** mutación D2 20/21.
- **Estado:** corregido.

#### R11-05 · P1 · importar o recuperar un respaldo revivía compras anuladas y lotes consumidos
- **Archivo y línea:** `reconciliaCompras` (l. 7064); `finanzasSemana` (l. 6062).
- **Antes:** COM-R12 3/12 (versión de 12). **Después:** 13/13.
- **Control positivo:** compra de hoy (E.2 control); compra con boleta (E.2 control 2).
- **Pruebas adicionales:**
  - mutaciones E1, E3, E4 y E5 detectadas;
  - E2 y E6 equivalentes (explicado en el registro).
- **Estado:** corregido.

#### R12-NEW-02 · P1 (nuevo) · un compromiso eliminado aquí revivía al importar
- **Solución:** la cola de eliminados cuenta como anulada (`reconciliaCompras(…, eliminados)`).
- **Pruebas:** COM-R12 «compromiso ELIMINADO»; mutación E3.
- **Estado:** corregido.

#### R12-NEW-03 · P0 (nuevo; regresión del bloque E) · migración cortada + recarga perdía un lote
- **Causa raíz:** `reconciliaComprasLocal` guardaba la despensa de fábrica (vacía) durante una migración cortada.
- **Archivo y línea:** `reconciliaComprasLocal` (l. 7052).
- **Solución:**
  - no actúa con `ESQUEMA_ERROR`, en solo lectura ni sobre secciones de fábrica;
  - compara normalizado.
- **Antes (4bcb714):** ESQ-R8 PASS. **Con el error (a4a2173):** FAIL ×3. **Después:** PASS ×3.
- **Pruebas adicionales:** mutaciones E7/E8 (cada defensa sola basta) y E9 (sin las dos) FAIL.
- **Estado:** corregido.

#### R12-NEW-04 · P1 (nuevo; regresión del bloque E) · compra con boleta tras un marcado anulado perdía su marca
- **Causa raíz:** `compromisoDeMarca` miraba solo el origen «marcado».
- **Archivo y línea:** l. 7041.
- **Antes (4bcb714):** PASS. **Con el error:** COM-R12 12/13. **Después:** 13/13.
- **Estado:** corregido.

#### R11-07 · P1 · segundo intento del planificador aceptado por su propio resumen
- **Archivo y línea:** `verificaCandidato` (l. 9255); aceptación en `planificaSemana`.
- **Antes:** PLA-R12 7/18 (acepta una semana sin el desayuno del lunes). **Después:** 18/18.
- **Pruebas adicionales:** mutaciones F1, F3 y F4 detectadas; F2 detectada tras agregar F.7b.
- **Estado:** corregido.

#### R11-08 · P1 · versiones antiguas y service worker
- **Método:** cliente REAL 4bcb714 en el mismo origen contra el servidor del repositorio.
- **Antes:** VER-R12 3/7. **Después:** 6 PASS + 1 NO_APLICA.
- **Decisión pendiente del propietario:** subir el protocolo mínimo en producción (no se hizo).
- **Riesgos:** un teléfono antiguo que no se actualiza sigue con su código.
- **Estado:** probado; decisión documentada.

#### R11-09 · P2 · sin el módulo de datos la app no debe arrancar a medias
- **Pruebas:** comprobación explícita en ESQ-R8 (sin caché, sin red, aviso, datos intactos, recuperación).
- **Estado:** probado (ya funcionaba; ahora queda una afirmación explícita).

#### R11-10 · P2 · «Eliminados por revisar» mostraba solo 20
- **Archivo y línea:** `BORR_VER` (l. 7415) y lista en `modalSync`.
- **Antes:** ELI-R12 3/7. **Después:** 7/7 (0/1/20/21/301 registros, restaurar uno antiguo, teclado).
- **Pruebas adicionales:** mutación I1 4/7.
- **Estado:** corregido.

#### R12-NEW-06 · P2 (nuevo) · trampa de foco de las ventanas
- **Causa raíz:** Tab desde un elemento no recorrible dentro de la ventana volvía al primer control.
- **Archivo y línea:** l. 1799.
- **Antes:** ELI-R12 teclado FAIL. **Después:** PASS.
- **Pruebas adicionales:** mutación I2m 6/7.
- **Estado:** corregido.

#### R12-NEW-05 · P2 (anterior a la ronda) · máximo semanal sin anotar leído como $0
- **Archivo y línea:**
  - `maxSemanaInfo` (l. 905);
  - `finanzasSemana`;
  - aviso `data-max-sin-dato` (l. 6282).
- **Antes:** SIM-R12 G22 «excede». **Después:** «no_verificable» y aviso en pantalla.
- **Pruebas adicionales:** mutaciones G1a y G1b detectadas.
- **Estado:** corregido.

#### R12-NEW-07 · P2 (nuevo; regresión del bloque B) · alimento simple anotado a mano tomado como envasado
- **Causa raíz:** `procesadoManual` buscaba las palabras de proceso dentro de cualquier palabra («Plátanos» contiene
  «lata»; «Pan amasado» contiene «asad»). Con una alergia en el hogar, la receta quedaba fuera (conservador, no inseguro).
- **Reproducción:** pytest `test_alergias_sin_falsos_negativos_conocidos` (receta casera con «Plátanos, crudo»); ETQ-R12 J.2.
- **Archivo y línea:** `procRe` (l. 8955) y `procesadoManual` (l. 8956).
- **Solución:** la palabra se busca al comienzo de una palabra, con prefijos («pre», «ultra», «semi», «sobre», «re», «en»,
  «multi», «super», «mini»).
- **Antes (f4b1100, con el error):** ETQ-R12 28/29 (J.2 falla: plátanos y pan amasado «no»). 4bcb714: J.2 falla por el
  otro lado (no detectaba ningún procesado). **Después:** 29/29.
- **Control positivo:** «Choclo en lata», «enlatado», «Arvejas precocidas», «Pollo asado» siguen pidiendo etiqueta.
- **Riesgos:** un procesado escrito pegado con un prefijo no previsto ya no se detecta por la palabra; siguen las reglas por
  categoría (Abarrotes, Condimentos, Bebidas, Otros) y por marca.
- **Estado:** corregido.

### 18.4 Mutaciones (bloque L): cada arreglo se deshizo en una COPIA aislada y se volvió a correr su prueba
| Mutación | Qué se deshizo | Resultado de la prueba | ¿Detectada? |
|---|---|---|---|
| A1 | `finalizaPlan` vuelve a usar la caja proporcional | FIN-R12 6/21 | sí |
| B1 | sin exigir la presentación revisada | ETQ-R12 18/28 | sí |
| B2 | «sin código ni URL = no envasado» | ETQ-R12 26/28 | sí |
| C1 | bienvenida sin la regla de acceso cerrado | PRI-R12 17/22 | sí |
| C2 | sin `ocultaPrivado` en `cambiaDueno`/`ponBloqueo` | PRI-R12 19/22 | sí |
| D1 | sin `retiene` | PEN-R12 10/21 | sí |
| D2 | sin `restauraFotoSync` | PEN-R12 20/21 | sí |
| E1 | sin reconciliar al importar | COM-R12 3/9 (versión de 9) | sí |
| E2 | regla «compra antigua» de `finanzasSemana` como en 4bcb714 | COM-R12 12/12 | **no** (mutante equivalente: ningún estado alcanzable la activa; queda como defensa de respaldo) |
| E3 | sin la cola de eliminados | COM-R12 8/9 (versión de 9) | sí |
| E4 | sin reconciliar al sincronizar | COM-R12 11/12 | sí |
| E5 | `reconciliaComprasLocal` no hace nada | COM-R12 10/12 y VER-R12 H.4 falla | sí |
| E6 | sin reconciliar lo que llega de otra pestaña | COM-R12 12/12, VER-R12 6/6 | **no** (equivalente: una pestaña antigua queda en SOLO LECTURA, comprobado en H.5) |
| E7 | R12-NEW-03 sin la guarda (con la comparación normalizada) | ESQ-R8 pasa | no por separado: las dos defensas son independientes |
| E8 | R12-NEW-03 sin la comparación normalizada (con la guarda) | ESQ-R8 pasa | no por separado (igual) |
| E9 | R12-NEW-03 sin las dos defensas (= a4a2173) | ESQ-R8 10/12 | sí |
| E10 | R12-NEW-04: `compromisoDeMarca` solo con origen «marcado» | COM-R12 12/13 | sí |
| F1 | aceptar el segundo intento solo por su resumen (4bcb714) | PLA-R12 12/17 (versión de 17) | sí |
| F2 | sin la comprobación de comidas | PLA-R12 17/18 (tras agregar F.7b; antes sobrevivía) | sí |
| F3 | sin la porción de protegidos | PLA-R12 16/17 | sí |
| F4 | sin la cobertura recalculada | PLA-R12 16/17 | sí |
| I1 | «Ver más» sin efecto | ELI-R12 4/7 | sí |
| I2m | trampa de foco como antes | ELI-R12 6/7 | sí |
| G1a | R12-NEW-05 sin el `sin_dato` | SIM-R12 G22 FAIL («excede» sin aviso) | sí |
| G1b | R12-NEW-05: el motor no recibe NaN | SIM-R12 G22 FAIL («excede» con aviso) | sí |
| J2 | R12-NEW-07 deshecho (código de f4b1100) | ETQ-R12 28/29 (J.2) | sí |

Resumen: 26 mutaciones; 22 detectadas por su prueba; E2 y E6 son mutantes equivalentes (no se cuentan como detectadas);
E7 y E8 muestran que R12-NEW-03 tiene dos defensas que bastan cada una por sí sola (E9 quita las dos y se detecta).

### 18.5 Regresión completa (segunda pasada, commit `b6b7aa2`; `qa/fase3/regresion_r12/`, tabla de `python3 qa/fase3/tabla_regresion_r12.py`)
| Archivo | total | PASS | FAIL | NOT_RUN | BLOCKED | NO_APLICA | AUSENTE |
|---|---|---|---|---|---|---|---|
| repeticion_ESQ-R8 | 12 | 11 | 0 | 0 | 0 | 1 | 0 |
| repeticion_ronda12 | 160 | 159 | 0 | 0 | 0 | 1 | 0 |
| resultado_matriz | 34 | 26 | 2 | 5 | 1 | 0 | 0 |
| resultado_ronda10 | 71 | 71 | 0 | 0 | 0 | 0 | 0 |
| resultado_ronda11 | 65 | 65 | 0 | 0 | 0 | 0 | 0 |
| resultado_ronda3 | 102 | 100 | 0 | 1 | 1 | 0 | 0 |
| resultado_ronda4 | 87 | 82 | 0 | 4 | 1 | 0 | 0 |
| resultado_ronda5 | 55 | 53 | 0 | 1 | 1 | 0 | 0 |
| resultado_ronda6 | 81 | 78 | 0 | 1 | 2 | 0 | 0 |
| resultado_ronda7 | 112 | 111 | 0 | 0 | 1 | 0 | 0 |
| resultado_ronda8 | 293 | 288 | 0 | 0 | 1 | 3 | 1 |
| resultado_ronda9 | 55 | 55 | 0 | 0 | 0 | 0 | 0 |

- **ronda12** (después, `qa/fase3/resultado_ronda12.json`): 160 · 159 PASS · 0 FAIL · 1 NO_APLICA. Repetida: igual.
  Antes (4bcb714, `resultado_ronda12_antes.json`): 55 PASS · 104 FAIL · 1 NO_APLICA.
- **Matriz de 34 casos:** 26 PASS · 2 FAIL · 5 NOT_RUN · 1 BLOCKED (igual que en la 11.ª ronda). Los 2 FAIL (C01 «Enero
  completo 2027», C02 «Navegación meses/años») y los NOT_RUN C03/C04 son del calendario 2027, que el mandato prohíbe
  agregar en esta ronda. T01–T03 NOT_RUN (sin datos reales de ofertas). C06 BLOCKED (móvil y lectores reales).
- **pytest:** 93 passed · 1 skipped · 0 failed (`regresion_r12/pytest.log`; la prueba de perfiles se corrigió después
  de la segunda pasada, ver 18.6, y se volvió a correr toda la batería).
- **Integridad:** `node scripts/integridad.mjs --verificar` → ok. **Tamaño:** 974.039 de 2.097.152 bytes (46,4 %), OK.
- **Auditoría** (`node scripts/auditoria_app.mjs`, `docs/AUDITORIA_APP.md`): 0 errores de página, contraste 0, botones
  bajo 44 px 0, letra bajo 11 px 0, CLS 0, LCP 664 ms (Chromium local).
- **NOT_RUN / BLOCKED / NO_APLICA / AUSENTE (ninguno cuenta como aprobado):** D1 real (ronda3/4/5, NOT_RUN); Safari/WebKit,
  VoiceOver, TalkBack, NVDA y teléfonos reales (BLOCKED en ronda3–8); zoom de ventana (ronda6, NOT_RUN); calendario y
  reparto por fechas (ronda4, NOT_RUN); «ingresos» (ronda8, AUSENTE: la función no existe); NO_APLICA de ronda8 (3),
  ronda12 VER-R12 (1) y ESQ-R8 (1), cubiertos por otros grupos.

Primera pasada (commit `f4b1100`, antes de corregir R12-NEW-07 y las pruebas de 18.8; `regresion_r12/primera_pasada/`):

| Archivo | total | PASS | FAIL | NOT_RUN | BLOCKED | NO_APLICA | AUSENTE |
|---|---|---|---|---|---|---|---|
| esq_rep | 12 | 11 | 0 | 0 | 0 | 1 | 0 |
| matriz | 34 | 26 | 2 | 5 | 1 | 0 | 0 |
| ronda10 | 71 | 71 | 0 | 0 | 0 | 0 | 0 |
| ronda11 | 65 | 65 | 0 | 0 | 0 | 0 | 0 |
| ronda12 | 159 | 158 | 0 | 0 | 0 | 1 | 0 |
| ronda12_antes | 159 | 55 | 103 | 0 | 0 | 1 | 0 |
| ronda12_rep | 159 | 158 | 0 | 0 | 0 | 1 | 0 |
| ronda3 | 102 | 100 | 0 | 1 | 1 | 0 | 0 |
| ronda4 | 87 | 82 | 0 | 4 | 1 | 0 | 0 |
| ronda5 | 55 | 53 | 0 | 1 | 1 | 0 | 0 |
| ronda6 | 81 | 78 | 0 | 1 | 2 | 0 | 0 |
| ronda7 | 112 | 111 | 0 | 0 | 1 | 0 | 0 |
| ronda8 | 293 | 281 | 7 | 0 | 1 | 3 | 1 |
| ronda9 | 55 | 55 | 0 | 0 | 0 | 0 | 0 |

y pytest 88 PASS · 5 FAIL · 1 omitida. Los 12 fallos (7 de ronda8 y 5 de pytest) se explican uno por uno en 18.6.

### 18.6 Fallos de la primera pasada: causa y corrección (ninguno se ocultó)
| Prueba | Causa | Tipo | Corrección |
|---|---|---|---|
| ALI-R8 R7-02 (2) y R7-03 (3) | la revisión del fixture se armaba a mano SIN presentación; el clic esperaba `#cf-si`; la bebida de 1 L no decía ml | prueba desactualizada por R11-02 | revisión por la vía real (`revisionEtiqueta`), clic en `#re-si`, 1 L en ml |
| SIM-R8 R7-20 y PROP-R8 S2 | alimentos básicos sintéticos con categoría «Otros» (desde R11-06, categoría de ELABORADOS): con alergia el plan quedaba vacío | prueba desactualizada por R11-06 | categoría real; pasan igual en 4bcb714 |
| pytest planificador (2) | el bloque extraído usa constantes globales nuevas | prueba desactualizada | se toman del HTML |
| pytest alergias | además de lo anterior, «Plátanos, crudo» se tomaba como envasado | **R12-NEW-07, regresión de la app (bloque B)** | corregido en la app (18.3) |
| pytest `test_precio_desconocido…` | buscaba el texto del arreglo antiguo | prueba de texto desactualizada por R11-01 | comprueba el contrato nuevo |
| pytest perfiles (J) | semana con presión: $34.063 + 1 ingrediente sin precio; sin presión: $53.650 con todo cotizado → se queda la sin presión | prueba desactualizada por R11-07 | se acepta «semana sin presión», con «excede» obligatorio |
| pytest perfiles (todos, tras lo anterior) | la caja guardada es el desembolso en pesos ENTEROS (97.905) y la prueba comparaba con el total sin redondear (97.904,85) | prueba desactualizada por R11-01 | igualdad EXACTA con el total redondeado al peso (o sin redondear, como en 4bcb714); no se amplió ninguna tolerancia |

### 18.7 Tamaño y rendimiento (bloque K): `wc -c`, `gzip -9` y `scripts/tamano_html.mjs`
| Recurso | 4bcb714 | Ahora | Cambio |
|---|---|---|---|
| HTML (`app/Mi alimentacion v1.4.html`) | 931.705 bytes | 974.039 bytes (46,4 % de 2.097.152) | +42.334 (+4,5 %) |
| HTML con `gzip -9` | 298.345 | 311.957 | +13.612 |
| Módulo `app/datos/incrustados.js` | 1.336.030 | 1.336.030 (misma huella) | 0 |
| HTML + módulo | 2.267.735 | 2.310.069 | +42.334 |
| HTML + módulo con `gzip -9` | 416.407 | 430.726 | +14.319 |
| Carpeta `app/` completa (3.231 archivos, con imágenes) | 183.088.673 | 183.131.007 | +42.334 (solo cambia el HTML; `sw.js` cambia la etiqueta de caché) |
| `planificaSemana` (perfil adulto, máximo $40.000, 1.560 recetas, mediana de 5) | 3.834 ms | 3.875 ms | +1 % (medido mientras corría otra suite: cifra orientativa) |

- Riesgo de `cotizaPlan`: arma la lista completa; el planificador lo llama hasta 3 veces por semana armada. La medición de
  arriba no muestra un costo visible. No se midió en teléfonos.
- Sin motores paralelos: el dinero sigue en `F3.finanzas`/`finanzasAlternativa` y el desembolso en UN contrato
  (`cotizaPlan`); la seguridad en `compatibilidad` + `evidenciaRevision`; las copias en `anotaBorrado`/`vuelcaBorrados`.

### 18.8 Pruebas históricas modificadas (diff completo: `qa/fase3/regresion_r12/pruebas_historicas.diff`)
Ninguna afirmación se borró ni se relajó para conseguir PASS. Cada cambio lleva un comentario «12.ª ronda» en el código.
| Archivo | Qué cambió | Por qué | ¿Pasa en 4bcb714? |
|---|---|---|---|
| `qa/fase3/r11/04_dinero.mjs` | el esperado del planificador usa la compra PENDIENTE de la lista, no `r.caja` | `r.caja` proporcional ERA el error R11-01 | no (18/19): la prueba ahora detecta el error |
| `qa/fase3/r11/02_etiquetas.mjs` | una revisión sin envase frente a un producto sin tamaño ahora espera NO compatible; se agrega un control con 500 g | era el error R11-02 | no (detecta el error) |
| `qa/fase3/r9/02_etiquetas.mjs`, `qa/fase3/r8/02_alimentos.mjs` | la galleta anota su envase (200 g); la revisión se crea con `revisionEtiqueta`; el clic espera `#re-si` | desde B, revisar el envase ANOTA la presentación | sí |
| `qa/fase3/r9/03_rutas.mjs`, `qa/fase3/r8/02_alimentos.mjs` | bebida de 1 L con `unidadMedida:"ml"` | antes g y ml se igualaban (R11-02) | sí |
| `qa/fase3/r10/01_union.mjs` | «Zapallo QA10 en cubos» → «Zapallo QA10» | la prueba es de unión de campos; «en cubos» es ahora procesado (R11-06) | sí |
| `qa/fase3/ronda7.mjs`, `qa/fase3/ronda6.mjs` | revisión por la vía real, con envase; en la interfaz se completa `#re-si` | igual que arriba | sí (ALE-R7 14/14, HOG-R7 5/5, ALE-R6 5/5) |
| `qa/fase3/r8/13_esquemas.mjs` | comprobación EXPLÍCITA nueva de R11-09 (se agregó, nada se quitó) | el mandato la pide aparte | sí |
| `qa/fase3/r8/15_simulaciones.mjs`, `qa/fase3/r8/16_propiedades.mjs` | los alimentos sintéticos básicos (arroz, lentejas, pollo…) usan su categoría real en vez de «Otros» | desde B «Otros» es categoría de ELABORADOS (R11-06): con alergia el plan quedaba vacío | sí (SIM-R8 54/54, PROP-R8 15 + NA) |
| `tests/test_db.py` | toma del HTML las constantes globales de seguridad (`PROCESADO`, `PROCESO_EXTRA`, `CAT_PROCESADA`, `miembrosHogar`, `n`); la revisión «envasadoRevisado» lleva su presentación | el bloque extraído ahora las usa | sí |
| `tests/test_qa_fase2.py` | en vez de buscar el TEXTO del arreglo antiguo de `anotaCaja`, comprueba que use `cotizaPlan` y que el desembolso sea lo pendiente | prueba de texto desactualizada por R11-01; el comportamiento lo prueban FIN-R12 A10 y SIM-R12 r5 | no: comprueba el contrato NUEVO (`cotizaPlan` no existe en 4bcb714) |
| `tests/qa_perfiles_prueba.mjs`, `tests/test_qa_perfiles.py` | se acepta también «semana sin presión» (`referenciaLibre.usada`), siempre con «excede» y el texto «no encontré un plan adecuado…» | perfil J (menor): la semana con presión costaba $34.063 + 1 ingrediente SIN precio; la sin presión $53.650 con todo cotizado. Lo desconocido no se da por barato (R11-07) | sí |

### 18.9 Lo que NO se probó (no cuenta como aprobado)
Safari / WebKit, iPhone, Android y cualquier teléfono físico, lectores de pantalla reales (VoiceOver, TalkBack, NVDA) y el
D1 real de Cloudflare. Todo se probó en Chromium sin interfaz, con servidores locales sobre SQLite en memoria. El calendario
2027 (C01–C04 de la matriz) está fuera de esta rama por instrucción.

### 18.10 Decisiones pendientes del propietario
1. **H.2 · versión mínima del protocolo en producción.** No se subió: subirla deja a los teléfonos antiguos sin sincronizar
   hasta que se actualicen. Hoy una versión antigua que ve datos nuevos queda en SOLO LECTURA (comprobado con el cliente
   real 4bcb714). Decidir si se quiere además bloquear del lado del servidor.
2. **Semana con presión de precio que tiene ingredientes SIN precio** (perfil J): hoy se queda la semana con todo cotizado
   aunque la otra parezca más barata. Es lo que pide la regla «desconocido ≠ barato»; si el propietario prefiere otra cosa
   (p. ej. mostrar las dos), es un cambio de requisito.

### 18.11 Riesgos conocidos
- Un teléfono con una versión antigua guardada sin internet sigue con su código hasta actualizarse (no se puede corregir
  desde la versión nueva).
- R12-NEW-07: un procesado escrito pegado con un prefijo no previsto no se detecta por la palabra (siguen categoría y marca).
- El menú barato calcula su compra con sus propios productos (`compraHogarMenu`): no es un plan de recetas.
- Las mutaciones E2 y E6 son equivalentes: esas líneas quedan como defensa de respaldo sin prueba que las distinga.

## 19. Decimotercera ronda — estabilización de raíz (mandato del propietario sobre `b6b7aa2` + evidencia `8725500`)

Mandato «Ronda 13», recibido completo. PR #4 sigue en **borrador**: no se fusionó, no se publicó, no se integró el PR #5,
no se agregaron funcionalidades, no se activó el protocolo de adecuación nutricional, no se aumentó ninguna tolerancia
(siguen 2 pp en calorías y 1 pp en proteína) y no se debilitó, borró ni ocultó ninguna prueba. Todo usa datos y cuentas
sintéticos y servidores locales sobre SQLite en memoria (nunca producción ni datos reales). No se tocó la infraestructura
de producción: el mínimo global de protocolo quedó preparado e INACTIVO. Bitácora completa, con una ficha por hallazgo
(causa raíz, repro en b6b7aa2, archivo/línea, corrección, prueba negativa, control, antes/después, riesgo residual):
`docs/RONDA13_REGISTRO.md`.

- Base auditada: copia inmutable de `b6b7aa2` (`git archive`), con su propio servidor (`worker/`).
- Código final: commit `1ca00aa`, HTML SHA-256 `2f44715795cdabfc43ba891c20427e35cd64726b805205e6f9ac8c463061755d` (1.004.656 bytes; 1.004.656 de 2.097.152 bytes (47.9 %) · quedan 1.092.496 · OK).
- Módulo de datos `app/datos/incrustados.js`: sin cambio (huella verificada con `node scripts/integridad.mjs --verificar`).

### 19.1 Qué se probó y cómo
- `qa/fase3/ronda13.mjs` + `qa/fase3/r13/*.mjs` (12 grupos). Opciones `--solo`, `--app`, `--worker`, `--salida`.
- «Antes» = la copia de b6b7aa2 con las MISMAS pruebas (`resultado_ronda13_antes.json`); «después» = la rama
  (`resultado_ronda13.json`), repetida una segunda vez (`regresion_r13/repeticion_ronda13.json`).
- Tabla generada con `python3 qa/fase3/tabla_r13.py`:

| Grupo | Antes (b6b7aa2) | Después |
|---|---|---|
| FIN-R13 | 10 FAIL / 8 PASS | 18 PASS |
| CMP-R13 | 22 FAIL / 5 PASS | 27 PASS |
| SEC-R13 | 6 FAIL / 5 PASS | 11 PASS |
| LIN-R13 | 10 FAIL / 2 PASS | 12 PASS |
| ANU-R13 | 3 FAIL / 4 PASS | 7 PASS |
| CMP-COSTO-R13 | 7 FAIL / 4 PASS | 11 PASS |
| CON-R13 | 8 FAIL / 3 PASS | 11 PASS |
| EME-R13 | 5 FAIL / 2 PASS | 7 PASS |
| FRE-R13 | 4 FAIL / 5 PASS | 9 PASS |
| PRE-R13 | 5 FAIL / 1 PASS | 6 PASS |
| SIMP-R13 | 12 PASS | 12 PASS |
| PRO-R13 | 3 FAIL / 1 NOT_RUN / 4 PASS | 1 NOT_RUN / 7 PASS |
| **Total** | 83 FAIL / 1 NOT_RUN / 55 PASS | 1 NOT_RUN / 138 PASS |

### 19.2 Hallazgos (fichas completas en `docs/RONDA13_REGISTRO.md`)
| Id | Prio. | Qué pasaba en b6b7aa2 | Corrección | Prueba negativa | Estado real |
|---|---|---|---|---|---|
| R12-01 | P0 | una alternativa con precios desconocidos o pagos inciertos podía darse por «dentro del máximo» | incertidumbre explícita en el motor financiero central | FIN-R13 | corregido |
| R12-02 | P0 | un alimento de composición desconocida podía pasar por compatible | clasificación explícita (simple / identificado / desconocido); D13-01 pendiente | CMP-R13 | corregido |
| R12-03 | P0 | una sección incompleta (despensa pendiente) dejaba compras recibidas sin vínculo | la reconciliación espera la sección completa | SEC-R13 | corregido |
| R12-04 | P0 | marcar comprado ocultaba la cantidad que aún faltaba | «falta comprar: además de lo ya comprado» con su costo | LIN-R13 | corregido |
| R12-05 | P1 | el lote de una compra anulada se combinaba antes de mirar la anulación | la anulación se revisa primero; con uso → «por revisar» | ANU-R13 | corregido |
| R12-06 | P1 | igual NÚMERO de precios desconocidos hacía «comparables» dos semanas | `comparaDesembolso`: solo «cierta» sin desconocidos | CMP-COSTO-R13 | corregido |
| R12-07 | P1 | el primer candidato se juzgaba por su propio resumen | contrato final único (`verificaCandidato`) | CON-R13 | corregido |
| R12-08 | P2 | «plátano» contenía «lata» en la tienda; «nectarina» era «néctar» a mano | una sola regla de proceso, por palabra | FRE-R13 | corregido |
| R12-09 | P2 | máximo sin anotar se veía como «$0» y «sin límite» como «Te pasas» | `maxSemanaUI`: cero / monto / sin configurar / sin límite | PRE-R13 | corregido |
| R12-10 | P1 | con el almacenamiento caído no se avisaba ni había cómo exportar | estado persistente/temporal, aviso antes de cerrar, exportación de emergencia | EME-R13 | corregido |
| R13-NEW-01 | prueba | SIM-R7 L fallaba a veces por esperar una sola vez | espera hasta 8 s; mismo esperado | — | corregido |
| R13-NEW-02 | P2 | «prefs» queda marcada como pendiente tras sincronizar (ya en b6b7aa2) | **no corregido** en la 13.ª ronda (fuera del mandato; sin pérdida de datos) | — | abierto en R13 → **corregido en la 14.ª ronda** (§20, R14-NEW-02) |
| R13-NEW-03 | P0 | **regresión de esta ronda** (R12-07): el planificador se caía con perfiles protegidos bajo presión de precio | sin segundo intento con `seg` | CON-R13 7.9 | corregido |

### 19.3 Auditoría de pruebas
- Las pruebas históricas se conservan. Las modificadas en esta ronda (diff completo: `qa/fase3/regresion_r13/pruebas_historicas.diff`):
  `ronda7.mjs` (SIM-R7 L espera hasta 8 s, mismo esperado), `r12/09_perfiles.mjs` r1 (plurales en «-es»: solo más
  estricta), `r12/02_etiquetas.mjs` J.2 (pan amasado ahora es desconocido por R12-02; lo que protege no cambia),
  fixtures con referencias `fdc:` (R12-02) y `tests/test_db.py` (lista de globales copiadas tal cual del HTML).
- r4 y r5 de SIM-R12 miden coherencia entre pantallas del mismo motor, no valores independientes; SIMP-R13 13.6–13.9
  agrega esperados calculados en la prueba. SIMP-R13 tiene 12 verificaciones (el mensaje del commit 6b3fa57 dice «13/13»
  por error; la cifra correcta es 12/12).
- Negativas que detectan un error real vs. las que fallan en b6b7aa2 solo por un campo nuevo: tabla en el registro.
- NOT_RUN, BLOCKED, NO_APLICA y AUSENTE se cuentan aparte y nunca como PASS.

### 19.4 Regresión completa (segunda pasada sobre el código final; `qa/fase3/regresion_r13/`)
| Archivo | total | PASS | FAIL | NOT_RUN | BLOCKED | NO_APLICA | AUSENTE |
|---|---|---|---|---|---|---|---|
| repeticion_ronda13 | 139 | 138 | 0 | 1 | 0 | 0 | 0 |
| resultado_matriz | 34 | 26 | 2 | 5 | 1 | 0 | 0 |
| resultado_ronda10 | 71 | 71 | 0 | 0 | 0 | 0 | 0 |
| resultado_ronda11 | 65 | 65 | 0 | 0 | 0 | 0 | 0 |
| resultado_ronda12 | 160 | 159 | 0 | 0 | 0 | 1 | 0 |
| resultado_ronda3 | 102 | 100 | 0 | 1 | 1 | 0 | 0 |
| resultado_ronda4 | 87 | 82 | 0 | 4 | 1 | 0 | 0 |
| resultado_ronda5 | 55 | 53 | 0 | 1 | 1 | 0 | 0 |
| resultado_ronda6 | 81 | 78 | 0 | 1 | 2 | 0 | 0 |
| resultado_ronda7 | 112 | 111 | 0 | 0 | 1 | 0 | 0 |
| resultado_ronda8 | 293 | 288 | 0 | 0 | 1 | 3 | 1 |
| resultado_ronda9 | 55 | 55 | 0 | 0 | 0 | 0 | 0 |

- pytest: 93 passed, 1 skipped in 299.05s (0:04:59).
- Matriz de 34 casos: 26 PASS / 2 FAIL / 5 NOT_RUN / 1 BLOCKED (C01, C02 = calendario 2027, fuera de esta rama por instrucción, igual que en la ronda 12).
- La primera pasada (antes de corregir R13-NEW-03) está en `qa/fase3/regresion_r13/primera_pasada/`: pytest 87 / 6 FAIL
  y matriz 25 / 3 FAIL (P09). Causa y corrección de cada fallo: registro, «Primera pasada de la regresión completa».

### 19.5 Trabajo externo preparado (nada activado)
- **Mínimo global de protocolo:** `PROTO_MINIMO_GLOBAL` en el Worker; sin la variable no cambia nada. PRO-R13: 7 PASS +
  1 NOT_RUN (D1 real). Activarlo es una decisión del propietario (pasos y reversión en el registro).
- **D1 real:** plan para una base y un Worker de PRUEBA separados; NOT_RUN, necesita autorización.
- **Safari/WebKit, iPhone, Android, VoiceOver, TalkBack, NVDA:** BLOQUEADOS en este entorno; instrucciones manuales M1–M6
  en el registro. Nada se declara probado.

### 19.6 Decisiones pendientes del propietario
1. **D13-01:** con un alimento EXCLUIDO (no alergia), un procesado identificado se revisa por nombre/marca/ingredientes
   publicados sin exigir revisión de etiqueta; lo desconocido sí la exige. Confirmar o pedir la regla más estricta.
2. **Activar el mínimo global de protocolo en producción** (deja a las apps antiguas sin poder escribir hasta actualizarse).
3. **D1 de prueba** (crea recursos en la cuenta de Cloudflare).

### 19.7 Riesgos conocidos
- R13-NEW-02 abierto (marca de pendiente de «prefs») — corregido en la 14.ª ronda (§20).
- `beforeunload` puede no mostrarse en iPhone/Safari ni sin interacción previa: la exportación de emergencia es la
  salida real, y no se promete recuperación sin copia.
- Listas cerradas de alimentos simples y de raíces de proceso: lo que no esté queda «desconocido» (pide revisión).
- «Nectarines, crudo» está en la categoría Bebidas del catálogo (módulo de datos sin cambio en esta ronda).
- En las pruebas aisladas del planificador (pytest) sin `miembrosHogar`, el contrato no revisa la porción de los
  protegidos; en la app completa siempre lo hace.

## 20. Decimocuarta ronda — estabilización de raíz (mandato del propietario sobre `1ca00aa` + evidencia `5f4ea17`)

El detalle completo está en **docs/RONDA14_REGISTRO.md**: supuesto de numeración R13-AUD-01..10, líneas, antes/después,
decisiones y riesgos.

### 20.1 Qué se corrigió
- **A (seguridad alimentaria):**
  - `uneAlimentoSeg` interseca alergias **y** restricciones, sin importar el orden;
  - D13-01 estricta: ni un código, ni una marca, ni un nombre prueban que falte un ingrediente;
  - para una exclusión vale una lista completa de ingredientes; para alergias y dietas, solo una revisión;
  - lista de ingredientes real, palabras neutras acotadas, nombre original revisado;
  - procedencia de la tabla nutricional verificada (`tablaVerificada`).
- **B (inventario/finanzas):**
  - se distingue comprado / consumido en el plan / fuera del plan / reservado / disponible;
  - caso del mandato: 100 g comprados a $500 → pendiente $500;
  - una marca sin lote o sin cantidad no cubre.
- **C (planificador):**
  - una semana que no pasa su propia revisión no se presenta como válida;
  - cuatro estados separados: generado / revisión / presupuesto / adecuación «sin confirmar»;
  - «No hay un menú seguro» cuando no lo hay;
  - matriz de 3 perfiles × 4 presupuestos.
- **D (persistencia):**
  - `FALLO_SECCION` por cuenta y persistente; se suelta solo al aplicar lo recibido;
  - al reconectar se vuelve a bajar la sección fallida;
  - aviso de cambios en memoria de otra cuenta, sin datos;
  - historial de consumos en una sola copia conservado;
  - **R13-NEW-02 corregido** (marca de pendiente con su momento + `SYNC.limpio`).
- **E (textos y pruebas):**
  - textos para la comparación `no_verificable` y para resúmenes antiguos sin `maxEstado`;
  - SEC-R13 3.5/3.9/3.10 y CON-R13 7.6 más estrictas.
- **F:**
  - `PROTO_MINIMO_GLOBAL` sigue inactivo;
  - planes para D1 de prueba y para la versión de teléfono, sin desplegar;
  - instrucciones manuales.

### 20.2 Hallazgos nuevos
R14-NEW-01 … R14-NEW-07 (tabla en el registro §2).
- **R14-NEW-01 (P1):** un hábito sin exclusiones («baja en carbohidratos») se trataba como dieta estricta. Lo encontró
  pytest y está corregido.

### 20.3 Pruebas
HTML SHA-256 `00ac087a6a9e3e0015c679608810d789881d85088ef5606992d0763bf3a9a66e`, 1.025.578 bytes. Datos sintéticos; solo Chromium.
- `qa/fase3/ronda14.mjs`, 6 grupos, 101 verificaciones:
  - en `1ca00aa`: 54 PASS / 47 FAIL;
  - en esta entrega: 101 PASS / 0 FAIL.
- Regresión completa (`qa/fase3/regresion_r14/`):
  - ronda3 … ronda13 sin FAIL (ronda12 tras ajustar PEN-R12 D.3 409, que dependía del defecto R13-NEW-02);
  - matriz 26 PASS / 2 FAIL (C01, C02: calendario 2027, PR #5);
  - pytest 93 + 1 omitida.
- Pruebas históricas modificadas: diff en `qa/fase3/regresion_r14/diff_pruebas_historicas.patch`, razones en el registro §6.
  No cambió ninguna tolerancia y no se quitó ninguna aserción.

### 20.4 Pendiente del propietario
- D14-01: ¿exclusiones flexibles? Sería un campo nuevo.
- D1 de prueba separado.
- Versión de prueba para teléfono en HTTPS aislado.
- Validación manual en teléfonos y lectores de pantalla.
- PR #4 sigue en **borrador**. No fusionar ni publicar.

### 20.5 Auditoría interna posterior (sin la auditoría externa)
Hice 16 casos adversos (grupo `AUD-R14`) contra las reglas nuevas de esta ronda. Salieron 7 hallazgos, R14-NEW-08 … 14, y
todos están corregidos (detalle en docs/RONDA14_REGISTRO.md §9).
- **R14-NEW-08 … 10 (P0): regresiones de esta misma ronda.** Un alérgeno partido en trozos de 1–2 letras, con un carácter
  invisible o con una letra de otro alfabeto se escondía.
- **R14-NEW-11 … 14: ya estaban en `1ca00aa`.**
  - la variedad no se buscaba;
  - «salsa» o «masa» contaban como ingrediente identificado;
  - una lista en inglés valía como evidencia para una exclusión;
  - una alternativa inválida tenía la misma pastilla que una válida.
- Regresión después de la auditoría interna: ronda14 117/117 (en `1ca00aa`: 63 PASS / 54 FAIL); ronda3 … ronda13 sin FAIL;
  matriz 26/2 (C01, C02); pytest 93 + 1 omitida. HTML final `bc1c5e93…`, 1.028.750 bytes.

### 20.6 Auditoría 2: revisión independiente punto por punto
Pedido del propietario: revisar con más detalle los seis puntos de la auditoría externa. Grupo nuevo `AUD2-R14`, 52
verificaciones (detalle en docs/RONDA14_REGISTRO.md §10). Hallazgos R14-AUD-01 … 08, todos corregidos con prueba negativa y
control:
- **P0, ya en `1ca00aa`:**
  - R14-AUD-01: faltaban palabras en las listas de alérgenos (cacahuete, ajonjolí, requesón, mozzarella, panko, pez espada,
    gambas, soymilk…);
  - R14-AUD-02: la categoría no contaba («Filete» en Pescados, «Codorniz» en Huevos);
  - R14-AUD-04: alergias o exclusiones escritas en plural o como grupo («Huevos», «Cebollas», «lácteos», «frutos secos»);
  - R14-AUD-05: platos y productos de marca de la tabla USDA pasaban como alimento simple.
- **P1:**
  - R14-AUD-03: leche en la dieta vegana; cortes de carne en la vegetariana;
  - R14-AUD-06: listas con «con salsa», «+ salsa», «salsa casera», «especias varias»;
  - **R14-AUD-07, regresión de esta ronda:** un cambio hecho en otra pestaña no llegaba a la cuenta si las dos sincronizaban
    a la vez. En `0a9ad58` falló 3 de 3; en `1ca00aa` pasaba.
- **P2:** R14-AUD-08: la vista Mes y las semanas guardadas no avisaban de una receta que ya no cumple las restricciones.
- Barrido del catálogo real: las entradas con un alérgeno escondido que salían compatibles bajaron de 75 a 25, y las 25 son
  falsas alarmas del buscador.
- Recetario: maní 1.205 → 1.204, cebolla 681 → 680, vegana 124 → 125. Cada receta que cambió está revisada.
- Regresión con el HTML final `822e7253…` (1.037.863 bytes):
  - ronda14: 169/169 (en `1ca00aa`: 74 PASS / 95 FAIL);
  - ronda3 … ronda13 sin FAIL;
  - matriz 26/2 (C01, C02);
  - pytest 93 + 1 omitida.
- Sin cambio en D14-01 ni D14-02 (decisiones del propietario; opinión en §10.4 del registro).


### 20.7 Auditoría 3: autoauditoría de la auditoría 2
Pedido del propietario: revisar yo mismo, como auditor independiente, la auditoría 2. Grupo nuevo `AUD3-R14`, 18
verificaciones, con palabras de uso diario elegidas **sin mirar** las listas del código (detalle en
docs/RONDA14_REGISTRO.md §11). Hallazgos R15-AUD-01 … 07, todos corregidos con prueba negativa y control:
- **P0, ya en `1ca00aa`:**
  - R15-AUD-01: nombres chilenos de alimentos con alérgeno que pasaban como seguros en una lista de ingredientes
    (marraqueta, hallulla, espaguetis, pollo apanado, ricota, chanco, gauda, huevitos, panga, pescada, ceviche, paila
    marina…);
  - R15-AUD-02: la alergia escrita «lactosa», «APLV», «leche de vaca» o «celíaco» no protegía. En el recetario real se
    ofrecían 493 recetas con leche a quien anotaba «lactosa» y 355 con gluten a quien anotaba «celíaco»;
  - R15-AUD-03: plural en «-íes» («maníes», «ajíes»), «carne de cerdo» y «chancho» (22 recetas de cerdo pasaban).
- **P1, regresión que causé en la auditoría 2 (`67b6352`):** R15-AUD-04, «guiso», «estofado», «stew» y «batido» marcaban
  como «producto envasado» 313 alimentos simples de la tabla (pechuga cocida, ciruela guisada, mantequilla batida…), que
  quedaban bloqueados para cualquier alergia.
- **P2:**
  - R15-AUD-05: la semana actual en la vista Mes no avisaba;
  - R15-AUD-06: la prueba AUD2.4g daba PASS sin afirmar nada (ahora NO_APLICA);
  - R15-AUD-07: el registro decía que la corrección de dos pestañas no sube nada de más; en realidad sube una vez más
    (medido, sin cadena ni fuga).
- Resultados de AUD3-R14: rama 18 PASS; 934c501 6/12; 0a9ad58 5/13; 1ca00aa 5/13.
- Regresión con el HTML final `ea6e1734…` (1.041.391 bytes):
  - ronda14: 186 PASS + 1 NO_APLICA (en `1ca00aa`: 78 PASS / 108 FAIL);
  - ronda3 … ronda13 sin FAIL;
  - matriz 26/2 (C01, C02);
  - pytest 93 + 1 omitida.
- Sospechas sin corregir: S15-01 … 06. Decisiones nuevas del propietario: **D15-01** (comida cocinada en dos equipos: avisar
  y pedir confirmación) y **D15-02** (ingrediente no reconocido = composición desconocida).
- Es una autoauditoría: no reemplaza una auditoría externa.

### 20.8 Auditoría 4: revisión independiente de la auditoría 3
Pedido del propietario: revisar la auditoría 3 (`e1d775d`, `8808d62`, §11, `AUD3-R14`). Grupo nuevo `AUD4-R14`, 18
verificaciones. Cada bloqueo comprueba además el **motivo**, y las alergias se escriben como frase (detalle en
docs/RONDA14_REGISTRO.md §12). Hallazgos R16-AUD-01 … 06, todos corregidos con prueba negativa y control:
- **P0, ya en `1ca00aa`:**
  - R16-AUD-01: una alergia o exclusión escrita como frase o lista no protegía nada («alergia al maní», «sin maní», «maní y
    nueces», «gluten/trigo», «sin TACC», «soy celíaca», «no come cerdo», «no me gusta la cebolla»…);
  - R16-AUD-02: 13 nombres chilenos más (cojinoba, calzones rotos, brazo de reina, cuchuflí, crepes, wafles, leche nevada,
    suspiro limeño, garrapiñada, curanto…).
- **P1:**
  - R16-AUD-03, regresión que causé en la auditoría 3 (`e1d775d`): «carne asada» quitaba todo lo «asado»;
  - R16-AUD-04: la ventana «Diario y semanal» mostraba una receta que no cumple sin aviso.
- **P2:**
  - R16-AUD-05, regresión de la ronda 14: 17 carnes «a la plancha» (pan-broiled) y el zapallo para pie bloqueados como
    preparación;
  - R16-AUD-06: dos subcasos de AUD3 pasaban por «composición desconocida» y no por la regla.
- Resultados de AUD4-R14: rama 18 PASS; 8808d62 6/12; 934c501 5/13; 0a9ad58 5/13; 1ca00aa 5/13.
- Regresión con el HTML final: `7087a4b7…` (1.044.967 bytes):
  - ronda14: 204 PASS + 1 NO_APLICA (en `1ca00aa`: 83 PASS / 121 FAIL);
  - ronda3 … ronda13 sin FAIL;
  - matriz 26/2 (C01, C02);
  - pytest 93 + 1 omitida.
- Sospechas sin corregir: S16-01 … 06. Decisión nueva del propietario: **D16-01** (avisar cuando una alergia escrita no se
  reconoce, p. ej. con errores de tipeo).
- Es una autoauditoría: no reemplaza una auditoría externa.

### 20.9 Auditoría 5: revisión independiente de la auditoría 4
Pedido del propietario: revisar la auditoría 4 (`493ecb8`, `69f92ca`, §12, `AUD4-R14`). Grupo nuevo `AUD5-R14`, 15
verificaciones (detalle en docs/RONDA14_REGISTRO.md §13). Hallazgos R17-AUD-01 … 08, todos corregidos con prueba negativa y
control:
- **P0:**
  - R17-AUD-01: lo escrito entre paréntesis se perdía («frutos secos (maní)»); «maní-nueces» no separaba;
  - R17-AUD-02: «alergia severa al kiwi», «intolerancia al kiwi» y los emojis («🥜») no protegían;
  - R17-AUD-05: más nombres chilenos (barros luco, chacarero, hot dog, sándwich, chupe de locos, salsa golf, chorrillana,
    tortilla de papas…);
  - R17-AUD-07: 17 productos de McDONALD'S y 13 de tocino (también el vegetal, de soya) pasaban como alimento simple.
- **P1:** R17-AUD-03, exclusiones a la chilena («me carga la palta», «palta: no», «nunca come palta»).
- **P2:**
  - R17-AUD-04, regresión que causé en la auditoría 4: la exclusión «arroz con leche» quitaba toda la leche (276 recetas);
  - R17-AUD-06: mi corrección de «pan-broiled» quedó incompleta (31 carnes fritas o doradas en sartén);
  - R17-AUD-08: `todos()` aceptaba un resultado vacío.
- Resultados de AUD5-R14: rama 15 PASS; 69f92ca 6/9; 8808d62 6/9; 934c501 5/10; 0a9ad58 6/9; 1ca00aa 6/9.
- Regresión con el HTML final: `a2f01ce3…` (1.048.271 bytes):
  - ronda14: 219 PASS + 1 NO_APLICA (en `1ca00aa`: 89 PASS / 130 FAIL);
  - ronda3 … ronda13 sin FAIL;
  - matriz 26/2 (C01, C02);
  - pytest 93 + 1 omitida.
- Sospechas sin corregir: S17-01 … 06. Recomiendo con más fuerza **D16-01** (mostrar qué reconoció la app en cada alergia).
- Es una autoauditoría: no reemplaza una auditoría externa.

### 20.10 Auditoría 6: mandato de estabilización definitiva (R18-AUD-01 … 23)

Base auditada por ChatGPT:
- código `9fe5b46`, evidencia `b193616`;
- HTML `a2f01ce3…`.

Los textos de los hallazgos **no se entregaron**. Los reconstruí con la descripción de cada bloque del mandato (registro
§14.1); si el texto real dice otra cosa, ese hallazgo queda pendiente de validación externa.

Grupos nuevos: `AUD6A` … `AUD6H` (45 verificaciones), en `qa/fase3/r14/12_…16_*.mjs`.

**Bloque A: restricciones escritas como frase (01, 02, 03, 06, 18, 19).**
- Una sola lectura por palabras para toda la app: paréntesis, «alérgico/a», «y», verbos («no comer», «evitar»), cabezas
  genéricas («alimentos con»), alias (cacahuete, soja, ajonjolí), proteínas de la leche y emojis.
- Lo que no se entiende se avisa en el estado del plan, sin decir quién lo escribió.
- Un plato («arroz con leche») excluye solo el plato.
- Banco de 39 frases: base 30 fallas, rama 0.

**Bloque B: elaborados de la tabla (04, 05, 10).**
- Una regla documentada para las 8.194 entradas: 732 pasan a «preparación o procesado» y ninguna sale.
- Incluye los 12 fdc obligatorios. Los controles siguen simples (cortes, KAMUT, ZESPRI).
- Sin el catálogo cargado ya no se da por verificada la procedencia.

**Bloque C: etiquetas (07, 08, 09).**
- 500 → 1.000 g anula la revisión en todas las rutas.
- La variedad «con maní» entra en la composición.
- Unir A+B o B+A no recupera una revisión vieja.

**Bloque D: inventario (11, 12, 13).**
- Dos equipos con 100 g del mismo lote de 100 g no acreditan 200 g. Queda $500 pendiente, y en la despensa «cantidad por
  revisar».
- Lo cocinado se ata a la receta.
- Ejemplo de $40.000: 43.000 usados, 3.000 de exceso. No era defecto; se agregó la prueba.

**Bloque E: plan (14, 15).**
- La semana vacía no es válida.
- Estados separados: semana completa, cobertura, seguridad, etc.
- Perfiles protegidos: misma energía con menos proteína ya no cuenta como suficiencia mantenida.

**Bloque F: persistencia (16, 17).**
- Las marcas de fallo de dos pestañas se suman.
- El salto de «nada cambió» exige evidencia de contenido, no solo la hora.

**Bloque G (20).**
- La receta compartida lleva un aviso genérico que no revela datos.
- Cinco pantallas consistentes.
- D16-01 sigue como propuesta.

**Bloque H (21, 22, 23).**
- Conteo de escenarios.
- Mutación: 17 de 17 mutantes detectados (dos sobrevivían a mis primeras pruebas y agregué C1c y F1b).
- Combinatoria: 4 perfiles × 4 presupuestos × 4 frases = 64/64 (base 60/64).

**Bloque I: rendimiento** sobre 1.560 recetas: motor 1.475 → 1.601 ms; semana 5.464 → 5.339 ms. HTML 1.080.067 bytes.

Pendiente de validación externa:
- MINSAL e ISP (no se pudieron abrir);
- los textos R18-AUD reales;
- navegadores y teléfonos reales;
- revisión de nutricionista.

Regresión con el HTML final (commit `437324c`, HTML `76b0f361…`, 1.080.067 bytes; detalle en el registro §14.11):
- ronda14: 264 PASS + 1 NO_APLICA (en `1ca00aa`: 101 PASS / 163 FAIL);
- grupos AUD6 en la base auditada `a2f01ce3`: 13/45;
- ronda3 … ronda13 sin FAIL;
- matriz 26/2 (C01, C02: calendario del PR #5);
- pytest 93 + 1 omitida. La primera corrida tuvo 2 FAIL causados por esta ronda; los corregí en el arnés y en el fixture,
  sin quitar aserciones (registro §14.9).

El protocolo y `PROTO_MINIMO_GLOBAL` siguen apagados. Es una autoauditoría: no reemplaza una auditoría externa.

### 20.11 Auditoría 7: mandato de estabilización definitiva (R19-AUD-01 … 23)

Base auditada por ChatGPT:
- código `437324c`, evidencia `466ed64`;
- HTML `76b0f361…`.

Registro completo por hallazgo, comparación de los R18 y evidencia: `RONDA14_REGISTRO.md` §15 y
`qa/fase3/regresion_r14/auditoria_7/`.

Commits, cada uno probado por separado:
- `a33f1d0` bloques A y B (restricciones con tres estados, catálogo formulado);
- `fbb3376` bloque C (variedad publicada, presentación ilegible);
- `dec6de4` bloque F (carrera de `sellaLocal`, fallos con momento);
- `3868793` bloques D, G y H (una sola asignación de despensa, montos desconocidos, texto compartido, memorias por versión,
  mutantes);
- `b0ab830` rendimiento: el bloque A había hecho la revisión de recetas un 49 % más lenta. Se corrigió con el mismo resultado
  (89.470 comparaciones, 0 diferencias). Queda +20 % en la revisión y +7 % en la semana (registro §15.8);
- `9bacad6` prueba: `test_app_recetario_vitrina` entrega su código a `node` por archivo, porque pasó el límite de tamaño de un
  argumento. Exige lo mismo que antes.

Grupos nuevos: `AUD7A-R19`, `AUD7BC-R19`, `AUD7FG-R19`, `AUD7D-R19` (40 verificaciones), en `qa/fase3/r14/17_…20_*.mjs`.
Antes y después, con los mismos archivos de prueba: `437324c` 3 PASS y 37 FAIL; `a33f1d0` (A+B) 24 PASS y 16 FAIL; rama 40 PASS.
Las 3 que ya pasaban en la base son controles.

**Estado por hallazgo:**
- Corregidos (pendientes de auditoría independiente): 01–10, 14, 15, 18, 19, 20, 21.
- Parcial: 22 (combinatoria).
- Hecho: 23 (mutantes M18–M30: 13/13 detectados).
- **Abiertos:** 11, 12, 13 (lotes, consumos, uniones: sin el caso concreto del auditor no reproduje un defecto nuevo), 16 y 17
  (hogares mixtos, dimensiones separadas).
- R18 que se pidió volver a registrar: 06, 18 y 19 corregidos; **13 abierto** mientras 11–13 sigan abiertos.

**Pendiente de validación externa:** Res. 427 MINSAL, RSA, manual de rotulación e ISP (no accesibles desde este entorno).

**Regresión (HTML final `68cf26cf…`, 1.124.170 bytes):**
- ronda3 … 13 y pytest (93 passed + 1 skipped) con los mismos conteos que la auditoría 6;
- ronda14 304 PASS + 1 NO_APLICA (las 40 nuevas);
- matriz 26 PASS / 2 FAIL, los dos del calendario del PR #5 (C01 y C02), igual que antes;
- pytest dio 1 FAIL en la primera corrida final, por el tamaño del argumento; se corrigió en `9bacad6` y se repitió.

Cuatro pruebas históricas cambiaron (registro §15.5):
- en tres cambió lo que exigen, porque pedían el defecto o lo contrario del mandato;
- en una solo cambió cómo entrega su código a `node`.

**Decisiones del propietario** (registro §15.11):
- D16-01 quedó implementado;
- exceso de protección en 4 entradas de la tabla;
- «ají en polvo» (fdc:171319, la mezcla «chili powder») como elaborado: 120 recetas piden revisar su etiqueta una vez;
- una restricción sin confirmar bloquea todo el plan;
- la versión de prueba para teléfonos.

No se fusionó, no se publicó y no se integró el PR #5. El protocolo y `PROTO_MINIMO_GLOBAL` siguen apagados.

**No está lista para publicar**: quedan hallazgos abiertos y falta la auditoría independiente y la prueba en teléfonos reales.

### 20.12 Auditoría 9: mandato de estabilización (R20-AUD-01 … 24)

Base auditada por ChatGPT:
- código `9bacad6`, evidencia `ae9c024`;
- HTML `68cf26cf…`.

El mandato no traía el texto de cada hallazgo. La correspondencia número ↔ tema es inferida (registro §16, aviso al
comienzo).

Registro completo por hallazgo, defectos que causé, casos no reproducidos, mutantes, regresión, SHA-256, riesgos y plan para
teléfonos: `RONDA14_REGISTRO.md` §16 y `qa/fase3/regresion_r14/auditoria_9/`.

Commits:
- `321eca6` bloque A (seguridad alimentaria: composición estricta, paréntesis, E/INS y sulfitos, platos habituales, señales
  comerciales, frescos, carga de la tienda);
- `48a9f13` bloque B (lotes en disputa, lote sin base, cocciones parciales, costos desconocidos, una sola asignación);
- `b280ae9` bloques C y D (hogares mixtos, comparaciones vigentes, intenciones de borrado, base entre pestañas, fallos sin
  momento, privacidad);
- `5af7d49` bloque E (memorias de Explorar, envase más barato, vocabulario y fecha del diario);
- `3c5274c` corrige las 3 regresiones de A y E que mostró la regresión completa (registro §16.2).

Grupos nuevos: `AUD9A-R20` … `AUD9E-R20`, 89 verificaciones, en `qa/fase3/r14/21_…25_*.mjs`. Antes y después, con los mismos
archivos de prueba:
- `9bacad6`: 23 PASS y 66 FAIL;
- rama: 89 PASS.

Las que ya pasaban en `9bacad6` son controles o casos no reproducidos (registro §16.3).

**Estado por hallazgo** (pendiente de auditoría independiente):
- Corregidos: 01–15, 17–21.
- 16 y 20: corregidos en la ruta reproducida (16d, 20a, 20f). No se reprodujeron 16a–c ni 20c–e con las entradas usadas.
- 22, 23 y 24 hechos:
  - mutantes M31–M77: 52, de los cuales 49 detectados;
  - ronda 14 con las 99 limpiezas artificiales neutralizadas: igual que la normal;
  - medición alternada de rendimiento.
- Hallazgos propios: AUD9-N1 a N5, corregidos. El más grave es N4 (P0): Explorar miraba solo al titular.

**Regresión (HTML final `13e8e3a2…`, 1.178.996 bytes):**
- ronda3 … 13 y pytest (93 passed + 1 skipped) con los mismos conteos que la auditoría 7;
- ronda14 393 PASS + 1 NO_APLICA;
- matriz 26 PASS / 2 FAIL, los dos del calendario del PR #5 (C01 y C02), igual que antes.

La primera regresión completa (`5af7d49`) dio 7 FAIL nuevos:
- ronda6 1, ronda7 1, ronda8 1;
- ronda12 2;
- ronda13 2;
- pytest 1.

Cuatro grupos eran regresiones de la aplicación, corregidas en `3c5274c` sin tocar las pruebas. Uno era una prueba de ronda13
que seguía una ruta que la app no tiene (corregida por contrato). Ver `CAMBIOS_PRUEBAS_HISTORICAS.md`.

**Decisiones del propietario** (registro §16.11):
- D-AUD9-1: el déficit del titular aplicado a los otros adultos no protegidos;
- aceite, almidón y lecitina;
- la versión de prueba para teléfonos.

No se fusionó, no se publicó y no se integró el PR #5. El protocolo y `PROTO_MINIMO_GLOBAL` siguen apagados.

**No está lista para publicar.** Falta la auditoría independiente, la prueba en teléfonos reales y la validación externa. Que
las pruebas automáticas pasen no basta.


### 20.13 Auditoría 10: mandato de estabilización (R21-AUD-01 … 18)

Base auditada por ChatGPT:
- código `3c5274c`, documentos y evidencia `18579e2`;
- HTML `13e8e3a2…` (1.178.996 bytes).

Esta vez el mandato SÍ traía el texto de cada hallazgo. El registro usa exactamente sus IDs R21-AUD-01 … 18; los defectos propios
van aparte como R21-NEW-01 … 06.

Registro completo (ficha por hallazgo con las columnas del mandato, resultados crudos, regresión histórica, mutantes, regresiones
propias, validaciones externas, conteos y decisiones): `RONDA14_REGISTRO.md` §17 y `qa/fase3/regresion_r14/auditoria_10/`.

Versión entregada: el commit de documentos que agrega este apartado (rama `qa/fase-3-p0`), HTML `a0b37a5e…` (1.278.294 bytes), sin cambios en la app desde `aafe390`.

**Estado por hallazgo** (pendiente de auditoría independiente):
- 17 CERRADO CON EVIDENCIA y 1 **PARCIAL: R21-AUD-06** («anular consumo» no existe; crearla es funcionalidad nueva, D-R21-03).
  Con un P0 PARCIAL, la ronda **no se considera cerrada** (§14 del mandato).
- Partes PENDIENTE EXTERNO: R21-AUD-02 (revisión competente de la política de códigos de tienda), 12 y 14 (D1 real), 13 (Safari
  y teléfonos) y 18 (rendimiento en teléfonos).
- R21-AUD-11 se registra en sus dos partes: P0 y P1, las dos CERRADO CON EVIDENCIA.
- Tabla con los títulos exactos del mandato: `RONDA14_REGISTRO.md` §17.1; una ficha por hallazgo en §17.2.

**Defectos propios:** R21-NEW-01 … 06, todos corregidos con su prueba negativa. El más grave es R21-NEW-06 (P0): mi primera
corrección de R21-AUD-05 dejaba que una negación anterior en la misma frase tapara un alérgeno agregado después («Cocina sin tapa y
agrega 100 ml de leche»). Lo encontré al revisar el motor en el cierre, no lo detectó ninguna prueba; ahora lo cubre AUD10.A5g.

**Regresión (tercera pasada, HTML final):**
- Tercera pasada completa (2026-12-30 03:31 → 03:59 UTC, HTML igual al inicio y al final): PASS 1.765 · FAIL 2 · NOT_RUN 12 ·
  BLOCKED 9 · NO_APLICA 5 · AUSENTE 1. Los 2 FAIL son C01 y C02 de la matriz (calendario 2027 del PR #5, a propósito).
- `ronda14` otra vez completa con las pruebas finales (3 comprobaciones nuevas por el mutante M47b): 535 PASS + 1 NO_APLICA.
  Totales con las pruebas finales: PASS 1.768 · FAIL 2 · NOT_RUN 12 · BLOCKED 9 · NO_APLICA 5 · AUSENTE 1.
- `ronda14` sobre la base `3c5274c` con las mismas pruebas: 97 FAIL = 94 negativas de AUD10 + 3 pruebas históricas cuya expectativa
  cambió por el mandato (justificadas en `CAMBIOS_PRUEBAS_HISTORICAS.md`).
- Matriz 26/2/5/1 y pytest 93 + 1 omitida: iguales a la línea base. Ningún NO_APLICA ni AUSENTE nuevo.
- Las mismas suites sin las 390 limpiezas manuales de memoria de las pruebas: 1.794 comprobaciones iguales, 0 diferencias.
- Mutantes: 53 de esta ronda, 49 detectados, 4 sobreviven con justificación de equivalencia (M33a, M91a, M94b, M44v2). M47b, que
  se detectaba al azar en su prueba original, ahora lo detectan siempre AUD10H.17i y 17j.
- Rendimiento (Chromium del contenedor, 5 corridas alternadas): Explorar tras un guardado que no lo afecta 1.411 → 8 ms; en frío
  1.592 → 1.344 ms; semana de 7 integrantes 6.111 → 5.159 ms; +5 MB de memoria. No medido en teléfonos.

**Decisiones del propietario:** D-R21-01 … 07 (registro §17.11).

No se fusionó, no se publicó, no se desplegó y no se integró el PR #5 ni el calendario 2027. El protocolo y `PROTO_MINIMO_GLOBAL`
siguen apagados.

**No está lista para publicar.** Falta la auditoría independiente y las validaciones externas (Safari, teléfonos, lectores de
pantalla, D1 real, revisión competente de alérgenos). Que las pruebas automáticas pasen no basta.

### 20.14 Auditoría 11: mandato de estabilización (R22-AUD-01 … 13)

Base auditada por ChatGPT:
- código `aafe390` y evidencia `dec25d2`;
- HTML `a0b37a5e…` (1.278.294 bytes);
- comparación anterior: `3c5274c` y `18579e2`.

El mandato traía el texto de cada hallazgo y el veredicto del auditor sobre los 18 de la auditoría 10. El registro usa exactamente sus
IDs R22-AUD-01 … 13; los defectos propios van aparte como R22-NEW-01 … 11.

Registro completo en `RONDA14_REGISTRO.md` §18 y `qa/fase3/regresion_r14/auditoria_11/`:
- ficha por hallazgo;
- matriz R21 → R22;
- reconciliación por ID;
- mutantes, errores propios, riesgos y decisiones;
- validaciones externas y tamaños.

HTML candidato final: `0bb3de5f…` (1.316.193 bytes, 62,8 % de 2 MiB), commit `6b12c20`. La app no cambia después de ese commit.
Punto de restauración: rama `respaldo/antes-auditoria11`.

**Estado por hallazgo** (pendiente de auditoría independiente):
- Los 13 quedan CERRADO CON EVIDENCIA en el entorno de prueba. Eso quiere decir que hay:
  - una prueba negativa que falla en `aafe390` y pasa en el candidato;
  - un control positivo;
  - las rutas listadas;
  - un mutante que se detecta.
- Partes PENDIENTE EXTERNO: 09 (Safari y teléfonos), 10 (D1 real), 11 (teléfono físico) y 12 (despliegue real, prohibido por el
  mandato).
- R22-AUD-13 queda cerrado salvo la reconciliación 12/9 frente a 13/8: con ninguna forma de contar salen 13/8 y falta la lista por ID
  del auditor (registro §18.4).
- R21-AUD-16 (formulario a medianoche), que el auditor dejó PARCIAL sin un R22 vinculado, se cierra en Chromium con las pruebas nuevas
  AUD11.E16a–e: clic real, teclado, nuevo dibujo de la pantalla, recarga y doble clic.

**Defectos propios:** R22-NEW-01 … 11. Tres eran regresiones reales de mis correcciones de R22-AUD-08 y 10; las encontró la primera
pasada al compararla por ID, no por totales:
- precios de referencia con ids nuevos rechazaban siempre el menú por tienda;
- una unión que conserva una alergia nueva la perdía después de recargar;
- la cuarentena del plan se tomaba como un borrado.

Las tres están corregidas en `84bb440`, con su prueba y su mutante.

En la etapa 3, al escribir pruebas para los mutantes que sobrevivían, aparecieron dos fallas más de la app (corregidas en `6b12c20`):
- R22-NEW-08, que **ya estaba en `aafe390`**: restaurar en una pestaña mientras otra pestaña del mismo teléfono sincroniza primero
  perdía la restauración;
- R22-NEW-09: tras restaurar y volver a borrar, una copia que volvía con un respaldo se quitaba sin quedar «por revisar».
R22-NEW-10 es una nota de análisis equivocada (M109d) y R22-NEW-11 son errores al escribir pruebas, vistos antes de usarlas.

**Regresión:** tercera pasada completa sobre el HTML final (registro §18.5).
- Totales: PASS 1.844 · FAIL 2 (C01 y C02 de la matriz: calendario 2027, a propósito) · NOT_RUN 12 · BLOCKED 9 · NO_APLICA 5 ·
  AUSENTE 1.
- pytest, aparte: 93 passed y 1 skipped.
- Comparada por ID con la segunda pasada: 1.859 iguales, 0 distintas, 0 comprobaciones de PASS a FAIL y 10 pruebas nuevas.
- ronda14 sobre `aafe390` con las mismas pruebas: 52 FAIL, todas negativas de R22 (más E.26.2b).
- NOT_RUN, BLOCKED, NO_APLICA y AUSENTE: los mismos 27 IDs que en la auditoría 10.
- La primera y la segunda pasada se conservan tal cual.

**Mutantes:** Corrida final sobre el HTML final, 52 mutantes: 47 detectados y 5 sobreviven (M109d, M111b y M111d son defensas dobles y sus versiones con las dos defensas quitadas, M109e, M111e y M111f, se detectan; M91a es equivalente en lo observable; M94b es la defensa doble esperada, con M94c detectado). La primera corrida (47 mutantes) dejó 37/10; M101c, M110b, M110c y M110d se detectan ahora con pruebas nuevas, y M110a con el montaje B10o (registro §18.6).

**Decisiones del propietario:** D-R22-01 … 03 y la sospecha S-R22-01 (registro §18.9), además de D-R21-01 … 07.

No se fusionó, no se publicó, no se desplegó y no se tocó el PR #5. El protocolo y `PROTO_MINIMO_GLOBAL` siguen apagados.

**No está lista para publicar.** Faltan la auditoría independiente y las validaciones externas (Safari, teléfonos, lectores de
pantalla, D1 real, revisión competente). Que las pruebas automáticas pasen no basta, y no se da fecha.

### 20.15 Auditoría 12: mandato de estabilización (R23-AUD-01 … 12)

Versión auditada por ChatGPT (el candidato de la auditoría 11):
- código `6b12c20` y evidencia `af77c99`;
- HTML `0bb3de5f…` (1.316.193 bytes), versión r14.

El mandato traía el texto de cada hallazgo. El registro usa exactamente sus IDs R23-AUD-01 … 12; los errores propios van aparte como
R23-NEW-01 … 18. Mandato completo: `qa/fase3/regresion_r14/auditoria_12/MANDATO_AUDITORIA_12.txt`.

Registro completo en `RONDA14_REGISTRO.md` §19 y `qa/fase3/regresion_r14/auditoria_12/`:
- ficha por hallazgo, con el texto íntegro del mandato;
- matriz R22 → R23;
- reconciliación por ID;
- regresión, mutantes, rendimiento, errores propios, riesgos y decisiones.

HTML final: `19d1f961…` (1.350.071 bytes, 64,4 % de 2 MiB), commit `961ea72`, versión `2026-12-31-r15` en el HTML y en el service
worker. La app no cambia después de ese commit. Punto de restauración: rama `respaldo/antes-auditoria12`.

**Estado por hallazgo** (pendiente de auditoría independiente):
- CERRADO en el entorno de prueba: 01, 02, 03, 04, 05, 08, 09, 10 y 11. Eso quiere decir que hay:
  - una prueba negativa que falla en `6b12c20` y pasa en el final;
  - controles positivos con lo esperado escrito a mano;
  - las rutas listadas, con clic real donde se indica;
  - mutantes que deshacen la corrección y se detectan.
- **PARCIAL: 06 (P0).** La intercalación que mostró el auditor quedó cerrada. Una sonda de cierre encontró dos ventanas más estrechas
  entre pestañas en las que la señal de un fallo nuevo igual se pierde (no se pierden datos guardados). Cerrarlas bien necesita
  exclusión entre pestañas (Web Locks) o una base con transacciones (IndexedDB); no se hizo en esta ronda.
- **PARCIAL: 07 (P1).** Explorar quedó cerrado. En Mis recetas, una receta guardada con −2 porciones da −50 kcal y −$250 por porción, y
  0 o vacío pasan a 1 porción en silencio (R23-NEW-13, igual en `6b12c20` y en el final). No se corrigió al cierre: `calculaReceta`
  tiene 21 llamadas (plan, compra, totales) y el arreglo va con su negativa primero.
- **PENDIENTE EXTERNO: 12.** La versión se rotó junta (HTML y service worker) y se probó servida aislada con el `6b12c20` real. Faltan el
  despliegue real (prohibido por el mandato), Safari/iOS y teléfonos.
- Partes PENDIENTE EXTERNO también en 01 y 03 (revisión profesional del vocabulario) y 10 (D1 real y cierre en teléfono).
- 08 se cerró sin política nueva: el total exacto queda NULL y se muestra «≥» (38 recetas del recetario pasan de exacto a «≥»). La
  decisión D-R22-01 sigue con el propietario.

**Errores propios:** R23-NEW-01 … 18, en el registro §19.8. Dos llegaron a la app y se corrigieron antes de entregar:
- una regresión del Bloque A en AUD10I.18n;
- R23-NEW-08: la corrección R22-NEW-09 no cubría una lápida que aún no llegaba.

R23-NEW-14 lo encontró la regresión. Tres pruebas de pytest copian solo un bloque del HTML y les faltaba `nutDato`, que el Bloque D
empezó a usar. Se corrigió en las pruebas, como en la auditoría 10, sin cambiar aserciones. R23-NEW-12 (un cuelgue de SWR-R23 en su
primera corrida) sigue sin causa conocida; las 8 corridas siguientes, incluida la de la regresión, pasaron 7/7.

**Regresión:** una pasada completa sobre el HTML final (registro §19.5).
- Totales por ID: PASS 1.925 · FAIL 2 (C01 y C02 de la matriz: calendario 2027, a propósito) · NOT_RUN 13 · BLOCKED 8 ·
  NO_APLICA 5 · AUSENTE 1. Total 1.954 = 1.873 de antes + 81 nuevas.
- pytest: la primera corrida dio 90 PASS y 3 FAIL (R23-NEW-14); después, 93 PASS y 1 omitida.
- Comparada por ID con la tercera pasada de la auditoría 11: 0 comprobaciones de PASS a FAIL. 7 cambiaron solo de texto y siguen en
  PASS.
- NOT_RUN 13 y BLOCKED 8: los mismos IDs que pide el mandato (§19.4).

**Mutantes:** tres corridas conservadas sobre el HTML final. Primera: 84 mutantes, 73 detectados, 11 sobreviven, 0 errores, 0 que no aplican. Seis de los 11 no eran equivalentes (faltaba una prueba): M124b, M124c, M123d (con alergia a leche aprobaba «Sirve la crema…» en «Sopa con crema de zanahoria»), M126b, M126c y M109c. Se escribieron A2d, A2e, B1k, B1l, D6h, D6i y D6j, y la segunda y la tercera corrida los detectan. Al final: 86 mutantes (2 combinados nuevos), 81 detectados, 5 sobreviven, los mismos de la auditoría 11 (M109d, M111b, M111d, M91a y M94b), con su alcance en el registro §19.6. M110a lo detecta B10o. M126g se detecta, pero no es informativo

**Rendimiento:** la misma sonda PX10, base `6b12c20` y final alternadas, 5 corridas de cada una, solas. No hay una mejora ni un retroceso que se pueda afirmar: la variación entre corridas de la misma versión es mayor que las diferencias (Explorar en frío p50 1.535 → 1.443 ms; semana de 7 integrantes 5.495 → 5.806 ms). Queda para volver a medir la cola de Explorar tras un guardado que sí lo afecta (p95 1.674 → 2.175 ms, mediana casi igual). HTML 1.350.071 bytes (64,38 % de 2 MiB, +33.878); los datos incrustados no cambiaron. La primera corrida se cortó por un reinicio del contenedor y se conserva aparte

**Decisiones del propietario:** D-R22-01 (recomendación: total NULL y «≥»), D-R22-02, D-R22-03, D-R21-03 y la revisión profesional de
frescos (registro §19.10).

No se fusionó, no se publicó, no se desplegó y no se tocó el PR #5. El protocolo y `PROTO_MINIMO_GLOBAL` siguen apagados.

**No está lista para publicar.** Faltan la auditoría independiente, cerrar 06 y 07 y las validaciones externas (Safari, teléfonos,
lectores de pantalla, D1 real, revisión competente). Como 06 y 07 siguen PARCIAL, no se cumplen las condiciones internas para pedir
permiso de preparar la validación manual. Que las pruebas automáticas pasen no basta, y no se da fecha.


### 20.16 Auditoría 13: mandato de estabilización (R24-AUD-01 … 13)

Versión auditada: commit `d3c7f79` (código `961ea72`), HTML `19d1f961…` (1.350.071 bytes), versión r15. Mandato completo:
`qa/fase3/regresion_r14/auditoria_13/MANDATO_AUDITORIA_13.txt`. Registro completo: `RONDA14_REGISTRO.md` §20 (ficha por ID,
regresión, mutantes, rendimiento, errores propios R24-NEW-01 … 13, riesgos y decisiones). Punto de restauración: rama
`respaldo/antes-auditoria13`.

HTML final: `5224d679…` (1.385.611 bytes), commit `636d0c9`, versión `2027-01-01-r17` en el HTML y en el service worker. La app no
cambia después de ese commit.

**Qué se arregló (causa, no ejemplo):**
- Pasos de receta (01, 02, 03): un pronombre en un paso posterior retoma lo negado; un proceso negado o condicional no crea un
  antecedente; lo comprado o regional es «composición no confirmada» en una sola regla.
- Lotes (04): un peso de nacimiento en conflicto ya no se acredita por el histórico incorporado.
- Porciones (08): un validador único (positivo, ≤ 1.000, en cuartos; D-R24-02); lo inválido es desconocido, no 1.
- Ingrediente eliminado (09) y compartir receta (10): nutrientes incompletos por dimensión; nunca «0 g» por un dato que falta.
- Otra pestaña (05): una sola lista de dependencias para revalidar la ventana del menú.
- Marcas de fallo (06, 07): diario transaccional en IndexedDB; la marca rota se recupera solo con una copia posterior aplicada y
  guardada, dentro de una transacción. Migración y vuelta atrás probadas.
- Restauración (11): la marca «hay que subir» va en la misma escritura que el estado.
- Versión (13): HTML, service worker e integridad rotados juntos (r17).

**Estado por hallazgo** (pendiente de auditoría independiente): CERRADO en el entorno de prueba 01–11 y 12 (lo pedido), con límites
escritos en el registro §20.8; PENDIENTE EXTERNO: 13 (despliegue, Safari/iOS, teléfonos) y partes de 01, 03, 05 y 11.

**Regresión** (segunda pasada completa sobre el HTML final y, tras la mutación, ronda14 otra vez con el grupo AUD13H-R24): PASS 2.005
· FAIL 2 (C01, C02) · NOT_RUN 13 · BLOCKED 8 · NO_APLICA 5 · AUSENTE 1 (n = 2.034). pytest aparte: 93 PASS, 1 omitida. Por ID frente a
la auditoría 12: 0 cambios de clase. La primera pasada encontró 4 regresiones propias (R24-NEW-09 … 12), corregidas y conservadas.

**Mutantes** (104): primera corrida 94 detectados, 10 sobreviven, 0 errores. Tres sobrevivientes no eran equivalentes (M131c, M133b,
M135b): pruebas nuevas AUD13.H1–H3 (`qa/fase3/r14/54_auditoria13h.mjs`), que fallan en su mutante y en el candidato; segunda corrida,
los 3 detectados. Quedan 7 (M91a, M94b, M109d, M111b, M111d, M123f, M126b), ninguno declarado equivalente (registro §20.5).

**Rendimiento** (sonda PX10, base y final alternadas, 5 + 5, solas): los rangos se superponen en todas las medidas; no se afirma
mejora ni retroceso. HTML 1.385.611 bytes (66,07 % de 2 MiB).

**Nuevo y no corregido:** R24-NEW-13 (P1, preexistente): la compra estimada usa una oferta cuyo «hasta» ya pasó (subestima el gasto).
Queda ABIERTO, con su reproducción y la decisión D-R24-04.

No se fusionó, no se publicó, no se desplegó y no se tocó el PR #5. **No está lista para publicar.**
