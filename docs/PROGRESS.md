# Progreso

## Estado actual (2027-01-02) — QA FASE 3 · 14.ª RONDA: ESTABILIZACIÓN DE RAÍZ (rama qa/fase-3-p0, PR #4 borrador, sin publicar)
- Mandato del propietario sobre `1ca00aa` + `5f4ea17`. El texto de la auditoría R13-AUD-01..10 no venía; se mapeó por
  bloques (es un supuesto, ver docs/RONDA14_REGISTRO.md §0).
- `qa/fase3/ronda14.mjs`, 6 grupos, 101 verificaciones:
  - en `1ca00aa`: 54 PASS / 47 FAIL;
  - en esta entrega: 101 PASS / 0 FAIL.
- Arreglos:
  - unión de revisiones independiente del orden; D13-01 estricta;
  - inventario: comprado ≠ disponible (100 g a $500 → pendiente $500);
  - semana que no pasa su revisión no se presenta como válida; estados separados;
  - `FALLO_SECCION` persistente por cuenta; R13-NEW-02 corregido;
  - textos para casos no verificables.
- Hallazgos nuevos R14-NEW-01 … 07. El más importante, R14-NEW-01: un hábito sin exclusiones se trataba como dieta
  estricta. Lo encontró pytest y está corregido.
- Regresión: ronda3 … ronda13 sin FAIL; matriz 26 PASS / 2 FAIL (C01, C02: calendario 2027); pytest 93 + 1 omitida.
  HTML 1.025.578 bytes; módulo de datos sin cambio.
- Efecto de la regla estricta: con alergia al maní, las recetas compatibles bajan de 1.556 a 1.205 (productos envasados sin
  revisar).
- **Auditoría interna posterior** (sin la auditoría externa): 16 casos adversos `AUD-R14`, 7 hallazgos más (R14-NEW-08 … 14),
  todos corregidos. 3 eran P0 y regresiones de esta misma ronda (un alérgeno escondido con trozos de 1–2 letras, un
  carácter invisible o otro alfabeto).
- **Auditoría 2** (revisión punto por punto pedida por el propietario): grupo `AUD2-R14`, 52 verificaciones, hallazgos
  R14-AUD-01 … 08, todos corregidos.
  - P0: alérgenos que no estaban en las listas, la categoría que no contaba, plurales y grupos, platos y productos de marca
    de la tabla USDA.
  - P1: dietas; listas con «con salsa»; un cambio en otra pestaña que no subía (regresión de esta ronda).
  - P2: semanas guardadas sin aviso.
  - Regresión: ronda14 169/169; ronda3 … 13 sin FAIL; matriz 26/2; pytest 93 + 1. HTML `822e7253…`, 1.037.863 bytes.
- **Auditoría 3** (autoauditoría de la auditoría 2, pedida por el propietario): grupo `AUD3-R14`, 18 verificaciones,
  hallazgos R15-AUD-01 … 07, todos corregidos (registro §11).
  - P0: nombres chilenos de alimentos (marraqueta, ricota, panga…); alergias escritas «lactosa», «APLV», «celíaco»; plural
    «-íes» y «carne de cerdo».
  - P1: regresión de la auditoría 2: 313 alimentos simples de la tabla quedaban como «envasados» por el método de cocción.
  - P2: semana actual en la vista Mes; una prueba que daba PASS sin afirmar nada; un dato del registro.
  - Regresión: ronda14 186 + 1 NO_APLICA; ronda3 … 13 sin FAIL; matriz 26/2; pytest 93 + 1. HTML `ea6e1734…`,
    1.041.391 bytes.
- **Auditoría 4** (revisión de la auditoría 3, pedida por el propietario): grupo `AUD4-R14`, 18 verificaciones, hallazgos
  R16-AUD-01 … 06, todos corregidos (registro §12).
  - P0: alergias y exclusiones escritas como frase o lista («alergia al maní», «maní y nueces», «no come cerdo»); 13
    nombres chilenos más.
  - P1: «carne asada» quitaba todo lo asado (regresión de la auditoría 3); «Diario y semanal» sin aviso.
  - P2: 17 alimentos «a la plancha» de la tabla bloqueados; dos subcasos de AUD3 que no probaban la regla.
  - Regresión: ronda14 204 + 1 NO_APLICA; ronda3 … 13 sin FAIL; matriz 26/2; pytest 93 + 1. HTML `7087a4b7…`,
    1.044.967 bytes.
- **Auditoría 5** (revisión de la auditoría 4, pedida por el propietario): grupo `AUD5-R14`, 15 verificaciones, hallazgos
  R17-AUD-01 … 08, todos corregidos (registro §13).
  - P0: paréntesis, calificativos y emojis en las alergias; más nombres chilenos; McDONALD'S y tocino como alimento simple.
  - P1: exclusiones a la chilena («me carga la palta»).
  - P2: «arroz con leche» quitaba toda la leche (regresión de la auditoría 4); carnes fritas en sartén bloqueadas; una
    prueba que aceptaba un resultado vacío.
  - Regresión: ronda14 219 + 1 NO_APLICA; ronda3 … 13 sin FAIL; matriz 26/2; pytest 93 + 1. HTML `a2f01ce3…`,
    1.048.271 bytes.
- **Auditoría 6** (mandato de estabilización, 2026-12-28): grupos `AUD6A` … `AUD6H`, 45 verificaciones, hallazgos
  R18-AUD-01 … 23 (registro §14). Los textos de los hallazgos no se entregaron; los reconstruí con la descripción de los
  bloques.
  - Restricciones: una sola lectura por palabras, con paréntesis, verbos, alias, proteínas de la leche y emojis; lo que no
    se entiende se avisa.
  - Catálogo: una regla para las 8.194 entradas de tabla (+732 elaborados, 0 salen); sin catálogo no hay procedencia.
  - Etiquetas: el tamaño, la variedad y las uniones no reviven revisiones viejas.
  - Inventario: el mismo lote usado por dos equipos no se acredita dos veces; lo cocinado se ata a la receta.
  - Plan: la semana vacía no es válida; estados separados; en perfiles protegidos, la proteína también cuenta.
  - Sincronización: las marcas de fallo de dos pestañas se suman; «ya subido» exige evidencia de contenido.
  - Receta compartida con aviso genérico.
  - Pruebas: mutación 17/17, combinatoria 64/64. Rendimiento: 1.560 recetas en 1,6 s.
  - Regresión (HTML `76b0f361…`, 1.080.067 bytes): ronda14 264 + 1 NO_APLICA; ronda3 … 13 sin FAIL; matriz 26/2 (C01, C02:
    calendario del PR #5); pytest 93 + 1 (dos pruebas adaptadas, registro §14.9).
- **Auditoría 7** (mandato de estabilización definitiva, 2026-12-28): grupos `AUD7A-R19`, `AUD7BC-R19`, `AUD7FG-R19` y
  `AUD7D-R19`, 40 verificaciones, hallazgos R19-AUD-01 … 23 (registro §15).
  - Restricciones con tres estados en todas las rutas: compatible, no cumple o sin confirmar. Una frase no se da por entendida
    por tener una palabra conocida. D16-01 quedó a la vista bajo cada campo.
  - Catálogo: 14 formulados de la tabla pasan a «elaborado» y ninguno sale; muestra independiente de 120 entradas clasificadas a
    mano.
  - Etiquetas: la variedad publicada con el mismo código, o una presentación ilegible, invalidan la revisión.
  - Dinero: la caja de cada comida usa la misma asignación de despensa que la lista; un monto desconocido dice «sin dato».
  - Sincronización (crítico R19-AUD-18): un sello que llega antes que los datos ya no deja lápidas falsas; una confirmación
    antigua ya no suelta un fallo nuevo.
  - El diario compartido ya no copia nombres ni alergias. Las memorias se rehacen cuando cambia el contenido, no la cantidad.
  - Mutantes M18–M30: 13/13 detectados. Antes y después: `437324c` 3/40, rama 40/40.
  - Rendimiento: el bloque A había hecho la revisión un 49 % más lenta; se corrigió con el mismo resultado. Queda +20 % en la
    revisión y +7 % en la semana.
  - Regresión (HTML `68cf26cf…`, 1.124.170 bytes): ronda14 304 + 1 NO_APLICA; ronda3 … 13 y pytest con los mismos conteos que
    la auditoría 6; matriz 26/2 (C01, C02: calendario del PR #5). Cuatro pruebas históricas cambiaron (registro §15.5).
  - **Abiertos:** R19-AUD-11, 12, 13 (falta el caso concreto del auditor), 16 y 17 (no trabajados), 22 parcial; R18-AUD-13.
  - Pendiente de validación externa: MINSAL, RSA, manual de rotulación e ISP.
- **Auditoría 9** (mandato de estabilización, 2026-12-29). Base `9bacad6` y evidencia `ae9c024`. Grupos `AUD9A`…`AUD9E-R20`,
  89 verificaciones. Hallazgos R20-AUD-01 … 24. El mandato no traía el texto de cada uno: la correspondencia número ↔ tema es
  inferida (registro §16).
  - Antes y después, con los mismos archivos de prueba:
    - AUD9A 5/26 → 26/26;
    - AUD9B 8/29 → 29/29;
    - AUD9C 5/16 → 16/16;
    - AUD9D 4/11 → 11/11;
    - AUD9E 1/7 → 7/7.
  - Seguridad alimentaria:
    - una palabra desconocida, paréntesis rotos o «puede tener aditivos» ya no confirman una composición;
    - E/INS y sulfitos escritos de cualquier forma;
    - lo habitual de un plato queda «sin confirmar»;
    - identificadores comerciales normalizados;
    - la carga de la tienda conserva ingredientes, trazas y envases inválidos;
    - números estrictos.
  - Inventario y dinero:
    - dos correcciones divergentes del mismo lote quedan en disputa hasta que la persona confirma;
    - un lote antiguo sin base no revive lo consumido;
    - dos cocciones parciales no cuentan dos comidas;
    - un precio desconocido nunca se muestra como $0 («≥ $X»);
    - una sola asignación en todas las pantallas (caso 40.000: $43.000, exceso $3.000).
  - Hogares mixtos: a ningún protegido le baja energía ni proteína; la comparación consigo misma o vencida da «sin dato».
  - Sincronización:
    - un borrado sin conexión sobrevive a recargar y cerrar;
    - la base viaja con la revisión;
    - un fallo sin momento ya no se suelta solo;
    - el diario compartido no revela protegidos.
  - Memorias:
    - Explorar miraba solo al titular (AUD9-N4, P0);
    - envase más barato y seguridad por vocabulario;
    - la fecha del diario pasada la medianoche (AUD9-N5).
  - **Regresiones mías** encontradas en la regresión completa sobre `5af7d49`, corregidas en la aplicación en `3c5274c` (sin
    tocar las pruebas):
    - lo fresco con código de balanza o PLU pedía etiqueta (ALE-R6, ALE-R7, ALI-R8);
    - una revisión de 300 g se anulaba porque la tienda vendía otro tamaño (ETQ-R12);
    - el bloque EXPLORAR ya no funcionaba solo (pytest).
  - Mutantes M31–M77: 52, 49 detectados; sobreviven M32a, M33a (capas con respaldo) y M47a (probablemente equivalente).
  - Ronda 14 con las 99 limpiezas artificiales de memoria neutralizadas: igual que la normal (393 PASS + 1 NO_APLICA, 0
    diferencias).
  - Regresión final (HTML `13e8e3a2…`, 1.178.996 bytes, 56,2 % de 2 MiB):
    - ronda14 393 + 1 NO_APLICA;
    - ronda3 … 13 y pytest (93 + 1 omitida) con los mismos conteos que la auditoría 7;
    - matriz 26/2 (C01, C02: calendario del PR #5).
  - Rendimiento, con 5 corridas alternadas contra `9bacad6`:
    - revisión de recetas +23,6 %; semana +9 %; Explorar en frío +11 %;
    - Explorar después de cualquier guardado: 0 → 0,9 s. Es el costo de corregir AUD9-N4; queda como riesgo P2, con propuesta.
    - Con un hogar de 7 personas, 2 recetas «Crema de…» sin lácteos declarados dejan de bloquearse, como pide R20-AUD-05.
  - **Pendiente:**
    - auditoría independiente;
    - R20-AUD-16 y 20: no se reprodujeron 16a–c y 20c–e (falta la entrada del auditor);
    - D-AUD9-1;
    - aceite, almidón y lecitina;
    - teléfonos físicos (necesita autorización);
    - validación externa (MINSAL, RSA).
- **Auditoría 10** (mandato de estabilización, 2026-12-30). Base `3c5274c` y evidencia `18579e2` (HTML `13e8e3a2…`). Hallazgos
  R21-AUD-01 … 18, con el texto completo del mandato (registro §17). Grupos `AUD10A`…`AUD10I-R14` en `qa/fase3/r14/26_auditoria10a.mjs` … `34_auditoria10i.mjs`.
  - Antes y después, con los mismos archivos de prueba (base `3c5274c` → final):
    - AUD10A 3/30 → 30/30; AUD10B 5/18 → 18/18; AUD10C 3/6 → 6/6; AUD10D 2/11 → 11/11; AUD10E 5/14 → 14/14;
    - AUD10F 8/19 → 19/19; AUD10G 9/15 → 15/15; AUD10H 8/10 → 10/10 (más 17i/17j del cierre: 11/13 → 13/13); AUD10I 2/16 → 16/16.
  - Estado: 17 CERRADO CON EVIDENCIA y 1 **PARCIAL (R21-AUD-06**: «anular consumo» no existe y crearla es funcionalidad nueva,
    D-R21-03). Partes PENDIENTE EXTERNO en 02 (revisión competente), 12 y 14 (D1 real), 13 (Safari y teléfonos) y 18 (teléfonos).
    Por la regla del mandato (§14), **la ronda no se considera cerrada** mientras R21-AUD-06 siga PARCIAL.
  - Seguridad alimentaria: una revisión de etiqueta ya no se reutiliza si la composición cambió (se compara campo por campo, no
    por palabras en común); lo fresco sin etiqueta ya no confunde preparados ni códigos de tienda; una presentación desconocida no hereda un envase revisado;
    listas ambiguas, aditivos y composición anidada quedan «sin confirmar»; los pasos de una receta que agregan un alérgeno que su
    lista no tiene la dejan «sin confirmar».
  - Inventario, consumo y dinero: un consumo discutido no se vuelve válido al resolver la cantidad del lote; el consumo usa la
    versión de la receta y la cobertura parcial; los resúmenes y exportaciones muestran «≥ $X» o «parcial», nunca un total
    definitivo; la cotización memorizada mira la fecha y el vencimiento; si el día cambia con un formulario abierto, se pregunta.
  - Plan y nutrición: la huella del plan incluye ajuste e individualización; un nutriente desconocido no cuenta como cubierto; si el
    perfil cambia con un diálogo abierto, se revalida antes de guardar y se rechaza sin escribir nada; el ajuste del titular no
    pasa al hogar.
  - Sincronización: una respuesta vieja ya no suelta una marca de fallo más nueva (solo la confirmación de la versión exacta la
    suelta); marca de fallo y momento se guardan como una unidad; un borrado que no se pudo guardar no revive el registro (si no se
    puede asegurar, queda en conflicto visible).
  - **Defectos míos** (R21-NEW-01 … 06), todos corregidos con prueba negativa. El más grave, **R21-NEW-06 (P0)**: mi primera
    corrección de R21-AUD-05 dejaba que una negación anterior tapara un alérgeno agregado después en la misma frase. R21-NEW-05: la
    misma corrección hacía más lento Explorar; se corrigió con memorias de lectura de textos.
  - Mutantes: 53 de esta ronda sobre el HTML final, 49 detectados; los 4 que sobreviven tienen justificación de equivalencia. Los 82
    históricos: aud6 8/2, aud7 8/0, aud9 36/5 (el resto NO_APLICA). M47b se detectaba al azar (desempate por identificador
    aleatorio); ahora lo detectan siempre AUD10H.17i y 17j.
  - Regresión final (HTML `a0b37a5e…`, 1.278.294 bytes, 61,0 % de 2 MiB):
    - tercera pasada completa: PASS 1.765 · FAIL 2 (C01, C02: calendario del PR #5) · NOT_RUN 12 · BLOCKED 9 · NO_APLICA 5 ·
      AUSENTE 1; ronda14 con las pruebas finales 535 + 1 NO_APLICA (línea base 393 + 1);
    - ronda3 … 13, matriz 26/2/5/1 y pytest (93 + 1 omitida) con los mismos conteos que la auditoría 9; ninguna prueba histórica
      perdida; 3 cuyas expectativas cambió el mandato, justificadas una por una.
  - Sin limpiezas artificiales de memoria (390 en 78 archivos de prueba): 1.794 comprobaciones iguales, 0 diferencias.
  - Rendimiento, 5 corridas alternadas contra `3c5274c`: Explorar tras un guardado que no lo afecta 1.411 → 8 ms (p50); en frío
    1.592 → 1.344 ms; semana de 7 integrantes 6.111 → 5.159 ms; unos 5 MB más de memoria. No medido en teléfonos.
  - **Pendiente:** auditoría independiente; decisiones D-R21-01 … 07; validaciones externas (Safari, teléfonos, lectores de
    pantalla, D1 real, revisión competente), todas NOT_RUN; subir `VERSION_APP` antes de cualquier publicación.
- **Auditoría 11** (mandato de estabilización, 2026-12-30). Base `aafe390`, evidencia `dec25d2` (HTML `a0b37a5e…`). Hallazgos
  R22-AUD-01 … 13 con el texto completo del mandato (registro §18). Grupos `AUD11A`, `AUD11B`, `SWR`, `AUD11D` y `AUD11E-R22`, en
  `qa/fase3/r14/35_auditoria11a.mjs` … `39_auditoria11e.mjs`.
  - HTML final `0bb3de5f…` (commit `6b12c20`, versión r14). Antes y después, con los mismos archivos de prueba (base `aafe390` →
    candidato): AUD11A 4/21 → 21/21 · AUD11B 5/22 → 22/22 · SWR 1/7 → 7/7 · AUD11D 2/13 → 13/13 · AUD11E 5/5 → 5/5 (control de
    R21-AUD-16). Las cuentas incluyen las comprobaciones de higiene.
  - Estado: los 13 CERRADO CON EVIDENCIA en el entorno de prueba. Partes PENDIENTE EXTERNO:
    - 09 (Safari y teléfonos);
    - 10 (D1 real);
    - 11 (teléfono físico);
    - 12 (despliegue real, prohibido).
    R22-AUD-13: falta la lista por ID del auditor para la diferencia 12/9 frente a 13/8.
  - **Seguridad alimentaria:** los pasos de receta se leen por acción, objeto y alcance. «Agrega leche espesa», «No remuevas agrega
    leche», «Cocina sin sal agrega leche» y «Cubre con pasta de choclo» (con alergia al trigo) dejan la receta «sin confirmar».
    «Tritura hasta formar una crema espesa» y «No agregar leche» no.
  - **Lotes:** lo cocinado para el plan sale de lo acreditado. Un consumo en disputa no cuenta como cocinado, y un evento de 10 g no
    acredita 100 g: el saldo de 90 se ve.
  - **Dinero y nutrientes:**
    - Explorar ya no muestra $0 por un precio desconocido: muestra «≥ $X» o «precio desconocido»;
    - «sin configurar» no se muestra como «sin límite»;
    - un recálculo fallido no muestra montos guardados como actuales;
    - los nutrientes parciales se exportan con «≥» por dimensión;
    - la ventana de un plan se revalida por dinero, stock y día antes de aplicarse.
  - **Sincronización:**
    - la marca de fallo es un registro por acto, así que dos pestañas ya no se pisan;
    - un borrado se confirma por la identidad del acto sellada en la lápida que el servidor aceptó, no porque el registro esté en una
      copia vieja;
    - una restauración se sella en el momento: otra pestaña abierta no la deshace (R22-NEW-08, ya estaba en `aafe390`);
    - una copia que vuelve después de restaurar y borrar otra vez queda «por revisar» (R22-NEW-09).
  - **Explorar y versión:**
    - el recetario y el catálogo son inmutables y llevan una versión;
    - `VERSION_APP` y el service worker pasan a «r14» (r13 en la etapa 1); se probó con el `aafe390` real servido aislado.
  - Se quitó `disputaLoteG`, sin llamadas en la app (M44v2).
  - **Defectos míos** (R22-NEW-01 … 11), todos corregidos. Tres eran regresiones reales de esta ronda que la primera pasada encontró
    al compararla por ID (precios con ids nuevos, una alergia que la unión conservaba y se perdía, la cuarentena tomada por un
    borrado). Dos eran fallas de la app que salieron al escribir pruebas para los mutantes sobrevivientes (08 y 09).
  - R21-AUD-16 (formulario a medianoche): pruebas nuevas en el navegador real (clic, teclado, nuevo dibujo de la pantalla, recarga);
    pasan; el mutante M116 las hace fallar.
  - Regresión: tercera pasada sobre el HTML final:
    - PASS 1.844 · FAIL 2 (C01 y C02: calendario 2027) · NOT_RUN 12 · BLOCKED 9 · NO_APLICA 5 · AUSENTE 1;
    - pytest 93 + 1 omitida (aparte);
    - por ID contra la segunda pasada: 1.859 iguales, 0 distintas, 0 de PASS a FAIL y 10 pruebas nuevas.
  - Mutantes: corrida final sobre el HTML final, 52 mutantes: 47 detectados y 5 sobreviven (M109d, M111b y M111d son defensas dobles y sus versiones con las dos defensas quitadas, M109e, M111e y M111f, se detectan; M91a es equivalente en lo observable; M94b es la defensa doble esperada, con M94c detectado). La primera corrida (47 mutantes) dejó 37/10; M101c, M110b, M110c y M110d se detectan ahora con pruebas nuevas, y M110a con el montaje B10o.
  - HTML 1.316.193 bytes (62,8 % de 2 MiB; +37.899 frente a `aafe390`). El módulo de datos no cambió.
  - **Pendiente:**
    - auditoría independiente (auditoría 12);
    - decisiones D-R22-01 … 03, S-R22-01 y D-R21-01 … 07;
    - validaciones externas NOT_RUN: Safari, teléfonos, lectores de pantalla, D1 real y revisión competente.
- **Auditoría 12** (mandato de estabilización, 2026-12-31). Versión auditada: `6b12c20` (HTML `0bb3de5f…`, r14). Hallazgos
  R23-AUD-01 … 12, con el texto completo del mandato (registro §19). Grupos `AUD12A-R23` … `AUD12F-R23` y `SWR-R23`, en
  `qa/fase3/r14/40_auditoria12a.mjs` … `46_auditoria12g.mjs`.
  - HTML final `19d1f961…` (commit `961ea72`, versión `2026-12-31-r15` en el HTML y en el service worker). Antes y después, con los
    mismos archivos de prueba (`6b12c20` → final): AUD12A 3/14 → 14/14 · AUD12B 2/11 → 11/11 · AUD12C 2/6 → 6/6 (y C5f, escrita
    al cerrar: 2/7 → 7/7) · AUD12D 4/10 → 10/10 · AUD12E 4/6 → 6/6 · AUD12F 5/22 → 22/22 · SWR-R23 1/7 → 7/7. Las cuentas incluyen
    las comprobaciones de higiene. Después de la regresión, por los sobrevivientes de mutación, se agregaron A2d y A2e (AUD12A 16/16),
    B1k y B1l (AUD12B 13/13) y D6h, D6i y D6j (AUD12D 13/13); en `6b12c20`: 3/16, 2/13 y 4/13.
  - Estado:
    - CERRADO en el entorno de prueba: 01, 02, 03, 04, 05, 08, 09, 10 y 11;
    - **PARCIAL:** 06 (P0: quedan dos ventanas más estrechas entre pestañas; arreglarlas necesita Web Locks o IndexedDB) y 07 (P1:
      Explorar cerrado; en Mis recetas, −2 porciones dan −50 kcal por porción, R23-NEW-13);
    - PENDIENTE EXTERNO: 12 (despliegue real prohibido; Safari/iOS y teléfonos), y partes de 01, 03 y 10.
  - **Seguridad alimentaria:**
    - una negación no borra un alérgeno ya usado ni uno opcional;
    - el nombre de la receta no cuenta como ingrediente declarado;
    - «la pasta de choclo» vale solo si está declarada o se formó antes;
    - un producto nombrado en los pasos y no declarado («choclo cremoso») queda sin confirmar.
  - **Lotes:** los gramos por unidad de cada evento quedan fijos al registrarlo; cambiar el alimento después no cambia lo ya consumido.
  - **Dinero y nutrientes:**
    - la ventana del menú se revalida con una huella de todo lo que cambia la decisión, y se prepara en una copia;
    - un ingrediente sin precio de la lista «no se cobra» o de menos de 3 g deja el total exacto en NULL y muestra «≥» (38 recetas;
      D-R22-01 sigue con el propietario);
    - las macros se informan por dimensión: un dato que falta no es 0.
  - **Sincronización:**
    - la marca de fallo se suelta solo si su registro sigue ahí después de quitar el sello;
    - una restauración se guarda en etapas y no se sella antes de que el dato quede guardado;
    - una copia con una lápida que aún no llega queda «por revisar» (R23-NEW-08).
  - **Conteo:** `conteo_por_id.mjs` reproduce NOT_RUN 13 y BLOCKED 8 con los IDs del mandato.
  - **Defectos míos:** R23-NEW-01 … 18 (registro §19.8). Dos fallas de la app aparecieron en la ronda y se corrigieron antes de
    entregar: una regresión propia del Bloque A (AUD10I.18n) y R23-NEW-08 (la corrección R22-NEW-09 no cubría una lápida que aún no llegaba).
    R23-NEW-14 (tres pruebas de pytest a las que les faltaba `nutDato`) lo encontró la regresión. R23-NEW-12 (un cuelgue de SWR-R23)
    sigue sin causa.
  - Regresión, una pasada sobre el HTML final:
    - por ID: PASS 1.925 · FAIL 2 (C01 y C02) · NOT_RUN 13 · BLOCKED 8 · NO_APLICA 5 · AUSENTE 1 (1.954 = 1.873 + 81 nuevas);
    - 0 de PASS a FAIL frente a la tercera pasada de la auditoría 11;
    - pytest: 90/3 en la primera corrida; después de R23-NEW-14, 93 PASS y 1 omitida.
  - Mutantes: tres corridas conservadas sobre el HTML final. Primera: 84 mutantes, 73 detectados, 11 sobreviven, 0 errores, 0 que no aplican. Seis de los 11 no eran equivalentes (faltaba una prueba): M124b, M124c, M123d (con alergia a leche aprobaba «Sirve la crema…» en «Sopa con crema de zanahoria»), M126b, M126c y M109c. Se escribieron A2d, A2e, B1k, B1l, D6h, D6i y D6j, y la segunda y la tercera corrida los detectan. Al final: 86 mutantes (2 combinados nuevos), 81 detectados, 5 sobreviven, los mismos de la auditoría 11 (M109d, M111b, M111d, M91a y M94b), con su alcance en el registro §19.6. M110a lo detecta B10o. M126g se detecta, pero no es informativo
  - Rendimiento: la misma sonda PX10, base `6b12c20` y final alternadas, 5 corridas de cada una, solas. No hay una mejora ni un retroceso que se pueda afirmar: la variación entre corridas de la misma versión es mayor que las diferencias (Explorar en frío p50 1.535 → 1.443 ms; semana de 7 integrantes 5.495 → 5.806 ms). Queda para volver a medir la cola de Explorar tras un guardado que sí lo afecta (p95 1.674 → 2.175 ms, mediana casi igual). HTML 1.350.071 bytes (64,38 % de 2 MiB, +33.878); los datos incrustados no cambiaron. La primera corrida se cortó por un reinicio del contenedor y se conserva aparte
  - **Pendiente:**
    - auditoría independiente (auditoría 13);
    - R23-AUD-06 (ventanas residuales) y R23-NEW-13 (porciones en Mis recetas);
    - decisiones D-R22-01 … 03, D-R21-03 y revisión profesional de frescos;
    - validaciones externas NOT_RUN: Safari, teléfonos, lectores de pantalla, D1 real y revisión competente.
- **Auditoría 13** (mandato de estabilización, 2027-01-01/02). Versión auditada: `d3c7f79` (código `961ea72`, HTML `19d1f961…`,
  r15). Hallazgos R24-AUD-01 … 13, con el texto completo del mandato (`qa/fase3/regresion_r14/auditoria_13/MANDATO_AUDITORIA_13.txt`;
  registro §20). Grupos `AUD13A-R24` … `AUD13H-R24` y `SWR-R24`, en `qa/fase3/r14/47_auditoria13a.mjs` … `54_auditoria13h.mjs`.
  Punto de restauración: rama `respaldo/antes-auditoria13`.
  - HTML final `5224d679…` (1.385.611 bytes, commit `636d0c9`, versión `2027-01-01-r17` en el HTML y en el service worker).
  - Estado: CERRADO en el entorno de prueba 01, 02, 03, 04, 05 (Chromium), 06 y 07 (con límites), 08, 09, 10, 11 y 12; 13: rotación
    cerrada. PENDIENTE EXTERNO: partes de 01, 03, 05, 11 y 13 (vocabulario y regionalismos con revisión competente, otros navegadores,
    D1 real, teléfonos, lectores de pantalla).
  - **Causas de raíz corregidas:** pronombre de un paso posterior que retoma lo negado; proceso negado que creaba un antecedente;
    producto comprado o regional que heredaba la preparación casera (regla común «composición no confirmada»); peso de nacimiento en
    conflicto acreditado otra vez; tienda desactivada en otra pestaña (lista de dependencias única); fallos entre pestañas en un
    diario transaccional de IndexedDB (W1/W2) y recuperación causal de una marca rota; porciones no válidas (validador único);
    ingrediente eliminado = sin dato por dimensión; «0 g de proteína» al compartir; «hay que subir» en la misma escritura de la
    restauración; versiones rotadas juntas.
  - **Defectos míos:** R24-NEW-01 … 13 (registro §20.7). NEW-09 y NEW-10 (app) y NEW-11/12 (pruebas) los encontró la primera pasada
    de la regresión y se corrigieron. **R24-NEW-13 (P1, preexistente) queda ABIERTO:** la compra estimada usa una oferta cuyo «hasta»
    ya pasó (`vigentesPorTienda`); decisión D-R24-04.
  - Regresión: segunda pasada completa sobre el HTML final (2.582 s) y, después de la mutación, ronda14 otra vez con AUD13H-R24.
    Por ID: **PASS 2.005 · FAIL 2 (C01, C02) · NOT_RUN 13 · BLOCKED 8 · NO_APLICA 5 · AUSENTE 1** (n = 2.034); 0 cambios de clase
    frente a la auditoría 12; pytest 93 PASS y 1 omitida (aparte).
  - Mutantes: 104. Primera corrida: 94 detectados, 10 sobreviven, 0 errores. Tres no eran equivalentes (M131c, M133b, M135b):
    pruebas nuevas AUD13.H1–H3 y segunda corrida, los 3 detectados. Quedan 7 (M91a, M94b, M109d, M111b, M111d, M123f, M126b), ninguno
    declarado equivalente (registro §20.5).
  - Rendimiento: la misma sonda PX10, base `d3c7f79` y final alternadas, 5 corridas de cada una, solas: los rangos se
    superponen en todas las medidas; no se afirma mejora ni retroceso. HTML 1.385.611 bytes (66,07 % de 2 MiB; +35.540). El módulo de
    datos no cambió.
  - **Pendiente:**
    - auditoría independiente (prompt en `qa/fase3/regresion_r14/auditoria_13/PROMPT_AUDITORIA_INDEPENDIENTE.md`);
    - R24-NEW-13 (oferta vencida) con la prueba negativa primero, según D-R24-04;
    - decisiones D-R22-01, D-R22-03 (recomendaciones), D-R24-02, D-R24-03, D-R24-04; D-R21-03 sigue AUSENTE;
    - validaciones externas NOT_RUN (guion en `auditoria_13/GUION_ENSAYO_Y_VALIDACION_MANUAL.md`).
- **Próxima acción:**
  - auditoría independiente de la auditoría 13 (prompt en `qa/fase3/regresion_r14/auditoria_13/PROMPT_AUDITORIA_INDEPENDIENTE.md`);
  - después: R24-NEW-13 con la prueba negativa primero, según lo que decida el propietario (D-R24-04);
  - no se pide todavía permiso para preparar la validación manual en teléfonos: R24-NEW-13 (P1) sigue ABIERTO;
  - no fusionar, no publicar y no integrar el PR #5 sin autorización.
- Próxima acción anterior (auditoría 12, ya atendida por la auditoría 13):
  - auditoría independiente de la auditoría 12 (prompt en `qa/fase3/regresion_r14/auditoria_12/PROMPT_AUDITORIA_INDEPENDIENTE.md`);
  - después: cerrar R23-AUD-06 y R23-NEW-13, con la prueba negativa primero;
  - no se pide todavía permiso para preparar la validación manual en teléfonos: 06 y 07 siguen PARCIAL;
  - no fusionar, no publicar y no integrar el PR #5 sin autorización.

## Estado anterior (2026-12-24) — QA FASE 3 · 13.ª RONDA: ESTABILIZACIÓN DE RAÍZ (rama qa/fase-3-p0, PR #4 borrador, sin publicar)
- Mandato del propietario sobre `b6b7aa2` + `8725500`, recibido completo.
- `qa/fase3/ronda13.mjs`, 12 grupos, 139 verificaciones:
  - en `b6b7aa2`: 55 PASS / 83 FAIL / 1 NOT_RUN;
  - en el código final: 138 PASS / 0 FAIL / 1 NOT_RUN (D1 real), repetida: igual.
- Arreglos R12-01 … R12-10:
  - dinero con incertidumbre explícita; composición desconocida ≠ compatible; secciones incompletas; «falta comprar» aunque
    esté marcado; lote anulado; semanas con precios desconocidos no comparables; un contrato final para el planificador;
  - una sola regla de «procesado» (plátano ya no es «lata»); «Presupuesto sin configurar» en vez de $0;
  - aviso y exportación de emergencia cuando no se puede guardar.
- Hallazgos nuevos:
  - R13-NEW-01: prueba intermitente, corregida;
  - R13-NEW-02: marca de pendiente de prefs, abierta y sin pérdida de datos;
  - **R13-NEW-03**: regresión de esta ronda, el planificador se caía con perfiles protegidos bajo presión de precio.
    La encontró la regresión completa y está corregida.
- Regresión (segunda pasada): ronda3 … ronda12 sin ningún FAIL; matriz 26 PASS / 2 FAIL (C01, C02: calendario 2027);
  pytest 93 + 1 omitida. HTML 1.004.656 bytes (47,9 % del límite); módulo de datos sin cambio.
- Preparado y NO activado: mínimo global de protocolo en el Worker (`PROTO_MINIMO_GLOBAL`).
- Detalle en docs/QA_FASE_3.md §19 y docs/RONDA13_REGISTRO.md.
- **Próxima acción:**
  - auditoría independiente del propietario;
  - decisiones: D13-01, activar el mínimo global, D1 de prueba;
  - validación manual M1–M6 (teléfonos y lectores de pantalla);
  - No fusionar, no publicar y no integrar el PR #5 sin autorización.

## Estado anterior (2026-12-24) — QA FASE 3 · 12.ª RONDA: ESTABILIZACIÓN PROFUNDA Y AUDITORÍA INTERNA (rama qa/fase-3-p0, PR #4 borrador, sin publicar)
- Mandato del propietario sobre `4bcb714` + `a57138e`, recibido completo (bloques A a Q).
- `qa/fase3/ronda12.mjs`, 9 grupos, 160 verificaciones:
  - en `4bcb714`: 55 PASS / 104 FAIL / 1 NO_APLICA;
  - en el código final (`b6b7aa2`): 159 PASS / 0 FAIL / 1 NO_APLICA (repetida: igual).
- Arreglos R11-01 … R11-10 y 7 hallazgos nuevos (R12-NEW-01 … 07; tres eran regresiones de esta misma ronda, encontradas
  por la auditoría interna y la regresión completa, y corregidas):
  - dinero: la factibilidad usa el desembolso real de la lista de Compras (`cotizaPlan`); un máximo sin anotar ya no es $0;
  - etiquetas: una revisión vale solo con la presentación revisada; productos procesados escritos a mano piden etiqueta;
  - privacidad, cambios que el almacenamiento rechaza, compras/pagos/inventario al importar o sincronizar, segundo intento
    del planificador, «Eliminados por revisar» completo y con teclado.
- Regresión (segunda pasada): ronda3 … ronda11 sin ningún FAIL; matriz 26 PASS / 2 FAIL (C01, C02: calendario 2027,
  prohibido en esta ronda); pytest 93 + 1 omitida; auditoría 0 errores; 26 mutaciones (22 detectadas, 2 equivalentes).
- HTML 974.039 bytes (46,4 % del límite); módulo de datos sin cambio. Detalle en docs/QA_FASE_3.md §18 y
  docs/RONDA12_REGISTRO.md.
- **Próxima acción:**
  - auditoría independiente del propietario (ChatGPT u otra);
  - decisiones pendientes: protocolo mínimo en producción (H.2) y semana con ingredientes sin precio (§18.10);
  - validación externa (Safari/WebKit, lectores de pantalla, teléfonos reales, D1 real);
  - No fusionar, no publicar y no integrar el PR #5 sin autorización.

## Estado anterior (2026-12-24) — QA FASE 3 · 11.ª RONDA: ESTABILIZACIÓN INTEGRAL (rama qa/fase-3-p0, PR #4 borrador, sin publicar)
- Mandato del propietario sobre `ec45a95` + `86cc3d4`, recibido completo (bloques A a G).
- `qa/fase3/ronda11.mjs`, 4 grupos, 65 verificaciones:
  - en `ec45a95`: 18 PASS / 46 FAIL / 1 NO_APLICA;
  - en el código final: 65 PASS / 0 FAIL.
- Arreglos R10-01 … R10-10:
  - privacidad: un espacio de una cuenta no se adopta para otra; errores 500/503/inválido/caído ya no abren datos;
    operaciones pendientes se cancelan al cambiar de cuenta; cuarentena con procedencia y sesión confirmada;
  - etiquetas: la revisión necesita procedencia y envase al USARSE; ficha completa del producto sin conexión; precio
    manual concreto verificado;
  - persistencia: la cola de «eliminados por revisar» no se pierde si el almacenamiento falla (aviso y reintento);
  - dinero: importar o recuperar no revive lo anulado o eliminado (queda «por revisar»); el planificador usa el motor
    central (40.000 / 30.000 / 8.000 / 5.000 → 43.000, exceso 3.000, nunca «cabe»); segundo intento con 3 comprobaciones.
- Regresión (segunda pasada): ronda3 … ronda10 sin ningún FAIL; ESQ-R8 R7-24 F y ronda3 r3_c2 estables (3 de 3 cada una);
  matriz 26 PASS / 2 FAIL (C01, C02 del PR #5) igual que antes; pytest 93 + 1; auditoría 0 errores.
- HTML 931.705 bytes (44,4 % del límite); módulo de datos sin cambio. Detalle en docs/QA_FASE_3.md §17 y
  docs/RONDA11_REGISTRO.md.
- **Próxima acción:**
  - auditoría independiente del propietario (ChatGPT u otra);
  - validación externa (Safari/WebKit, lectores de pantalla, teléfonos reales, D1 real);
  - No fusionar, no publicar y no integrar el PR #5 sin autorización.

## Estado anterior (2026-12-23) — QA FASE 3 · 10.ª RONDA: ESTABILIZACIÓN INTEGRAL Y CIERRE DE ERRORES (rama qa/fase-3-p0, PR #4 borrador, sin publicar)
- Mandato del propietario sobre `a3a0eac` + `b08d6b7`, recibido completo (bloques A a F).
- `qa/fase3/ronda10.mjs`, 6 grupos, 71 verificaciones:
  - en `a3a0eac`: 35 PASS / 36 FAIL;
  - en el código final: 71 PASS / 0 FAIL.
- Arreglos: R9-01 … R9-12 (unión campo por campo sin perder restricciones, una sola política, revisiones antiguas
  pendientes, contrato comercial, tamaño/código/marca, precios de boleta y código, sesión de acceso confirmada antes de
  mostrar datos, pestañas bloqueadas, cuarentena por cuenta, cola persistente de «eliminados por revisar») y R8-N1
  (matriz P02 pasa con la MISMA tolerancia: −0,31 puntos).
- Regresión: ronda9 55/55, ronda8 286 + 1 FAIL intermitente (pasa 3 de 3 repetido), ronda7 111/112, ronda6 78/81,
  ronda5 53/55, ronda4 82/87, ronda3 1 FAIL intermitente (pasa repetido: 99/101), matriz 26 PASS / 2 FAIL (C01, C02 del
  PR #5), pytest 93 + 1, auditoría 0 errores.
- HTML 910.827 bytes (43,4 % del límite). Detalle en docs/QA_FASE_3.md §16 y docs/RONDA10_REGISTRO.md.
- **Próxima acción:**
  - auditoría independiente del propietario (ChatGPT u otra);
  - validación externa (Safari/WebKit, lectores de pantalla, teléfonos reales, D1 real);
  - No fusionar, no publicar y no integrar el PR #5 sin autorización.

## Estado anterior (2026-12-23) — QA FASE 3 · 9.ª RONDA: ESTABILIZACIÓN INTEGRAL (rama qa/fase-3-p0, PR #4 borrador, sin publicar)
- Mandato del propietario sobre `aa6fb3a` + `d25dee1`. **El texto recibido llegó cortado a mitad de R8-05**: se
  trabajaron R8-01 … R8-05 y falta recibir el resto.
- `qa/fase3/ronda9.mjs`, 4 grupos, 55 verificaciones:
  - en `aa6fb3a`: 27 PASS / 28 FAIL;
  - en el código final: 55 PASS / 0 FAIL.
- Arreglos:
  - R8-01: una sola política de unión (`uneVersiones`), usada por el servidor y por las pestañas (`uneTresVias`).
  - R8-02: ninguna revisión de etiqueta recibe una huella automática.
  - R8-03: `fichaSeguridad` y `precioProductoSeguro`; la recomendación mayorista concreta pasa por el contrato único.
  - R8-04: desconectar oculta los datos (espacio `sin_sesion`); lo de una versión antigua queda sin propietario.
  - R8-05: la cola de borrados queda atada a propietario, código, generación, id y estado.
- Regresión igual a la 8.ª ronda: ronda8 287/292, ronda7 111/112, ronda6 78/81, ronda5 53/55, ronda4 82/87,
  ronda3 99/101, matriz 25 PASS / 3 FAIL (C01, C02 del PR #5; P02 = R8-N1, abierto), pytest 93 + 1, auditoría 0 errores.
- HTML 882.526 bytes (42,1 % del límite). Detalle en docs/QA_FASE_3.md §15.
- **Próxima acción:**
  - recibir el resto del mandato de la 9.ª ronda;
  - auditoría de ChatGPT;
  - decisión sobre R8-N1.
  - No fusionar, no publicar y no integrar el PR #5.

## Estado anterior (2026-12-23) — QA FASE 3 · 8.ª RONDA: ESTABILIZACIÓN INTEGRAL (rama qa/fase-3-p0, PR #4 borrador, sin publicar)
- Mandato del propietario sobre `b8e3b22`: los 24 hallazgos R7-01 … R7-24 y 22 hallazgos de la sexta ronda reabiertos.
- `qa/fase3/ronda8.mjs`, 19 grupos:
  - en `b8e3b22`: 134 PASS / 135 FAIL / 10 AUSENTE / 1 BLOCKED / 2 NO_APLICA;
  - en el código final `aa6fb3a`: 287 PASS / 0 FAIL / 1 AUSENTE (la app no tiene registro de ingresos) / 1 BLOCKED
    (lectores de pantalla, Safari) / 3 NO_APLICA.
- Estados:
  - 23 hallazgos «Resuelto con evidencia»;
  - R7-21 «Parcial» (lectores de pantalla reales: BLOCKED);
  - R6-31 «Pendiente de validación externa»;
  - P0 abiertos: 0.
- Pruebas por comportamiento:
  - 14 propiedades con semilla fija. Encontraron un defecto real en `combinaDinero` (vía de la versión 1), ya
    corregido.
  - 10/10 mutaciones detectadas.
  - 7 recorridos completos con recargas y sincronización.
- Regresión:
  - ronda7 111/112, ronda6 78/81, ronda5 53/55, ronda4 82/87, ronda3 99/101 (igual que en la 7.ª ronda);
  - pytest 93 + 1 omitida;
  - auditoría 0 errores.
  - **Matriz 25 PASS / 3 FAIL**: C01/C02 (PR #5) y **P02 nuevo, R8-N1, abierto**. Con la regla «mediana con ≥ 3
    precios», el planificador baja la cobertura calórica 2,07 puntos con menos presupuesto; el límite es 2.
- HTML 869.979 bytes (41,5 % del límite); conjunto +4,0 %; arranque +6 %.
- Detalle en docs/QA_FASE_3.md §14.
- **Próxima acción:**
  - auditoría de ChatGPT;
  - decisión del propietario sobre R8-N1 (cómo debe priorizar el planificador la suficiencia con poco presupuesto).
  - No fusionar, no publicar y no integrar el PR #5.

## Estado anterior (2026-12-23) — QA FASE 3 · 7.ª RONDA: ESTABILIZACIÓN INTEGRAL (rama qa/fase-3-p0, PR #4 borrador, sin publicar)
- Mandato del propietario sobre `6ea7441`: los 31 hallazgos R6-01 … R6-31.
  - Cada hallazgo se reprodujo primero en `6ea7441`: ronda7 antes daba 48 PASS / 59 FAIL.
  - Después se corrigió: ronda7 da 111 PASS / 0 FAIL / 1 BLOCKED, de 112.
  - Estados finales: 29 Resuelto, R6-27 No reproducido con evidencia, R6-31 Pendiente de validación externa (Safari y
    teléfonos).
  - P0 abiertos: 0.
- Los datos salieron del HTML (`app/datos/incrustados.js`). El HTML pasó de 2.088.808 a 786.827 bytes; el conjunto
  creció un 1,6 %.
- El service worker guarda el conjunto completo o nada y conserva la versión anterior.
- Regresión sin fallas nuevas:
  - ronda6 78/81, ronda5 53/55, ronda4 82/87, ronda3 99/101;
  - matriz 26 PASS / 2 FAIL (C01/C02, PR #5) / 5 NOT_RUN / 1 BLOCKED;
  - pytest 92 + 1 omitida;
  - auditoría 0 errores.
- Detalle en docs/QA_FASE_3.md §13.
- **Próxima acción:** auditoría de ChatGPT y autorización del propietario. No fusionar, no publicar y no integrar el
  PR #5 hasta entonces.

## Estado anterior (2026-12-23) — QA FASE 3 · P0, 6.ª RONDA
- 5.ª auditoría independiente (R5-01 … R5-19) resuelta con código (`6ea7441`, html `fc8ddd974a6c`, 2.088.808 bytes):
  - sincronización con copias independientes y reintentos;
  - combinar perfiles sin perder protecciones;
  - el plan se valida justo después de sincronizar;
  - una compra desconocida nunca aprueba;
  - una sola regla de alérgenos;
  - pagos repartidos uno a uno;
  - boletas por eventos;
  - lotes agotados conservados y consumos como eventos;
  - validador único de precios;
  - stock por fecha en el menú;
  - la lista es igual a la cotización de la tienda;
  - el reparto nunca supera lo preparado;
  - el envase grande exige vida útil (también congelado).
- Pruebas:
  - ronda6: 78/81 PASS, 0 FAIL, 1 NOT_RUN, 2 BLOCKED (en ced9c81: 29 PASS, 49 FAIL);
  - ronda5: 53/55;
  - ronda4: 82/87 (HOG-R4 NOT_RUN por la regla de etiquetas);
  - ronda3: 99/101;
  - matriz: 260/268, igual que antes;
  - pytest: 92 OK;
  - auditoría: 0 errores.
  Detalle: docs/QA_FASE_3.md §12.
- Tamaño: quedan 8.344 bytes bajo los 2 MiB. Separación modular propuesta en docs/MODULOS.md; vigilancia con
  `node scripts/tamano_html.mjs`.
- Próxima acción: 6.ª auditoría independiente. No fusionar ni publicar sin autorización.

## Estado actual (2026-12-23) — QA FASE 3 · P0, 5.ª RONDA (rama qa/fase-3-p0, PR #4 borrador, sin publicar)
- 4.ª auditoría independiente (R4-01 … R4-19) resuelta con código (`ced9c81`) y pruebas negativas: cambios durante la
  sincronización ya no se pierden; restricciones de seguridad simultáneas se unen; el plan sincronizado se valida;
  conflicto de boletas persistente; alternativas «incompletas» con dudas; pagos identificables; lotes por compra;
  menú barato y por tienda con compra real; porciones exactas; precios nulos, compras desconocidas y mayorista sin
  datos rechazados; máximo semanal recalculado; fecha de Chile; fondo inerte en ventanas.
- Pruebas: ronda5 53/55 PASS, 1 NOT_RUN, 1 BLOCKED (en 7688def: 12/54 PASS, 40 FAIL); ronda4 83/87; ronda3 99/101;
  matriz 26 PASS, 2 FAIL (C01/C02, PR #5), 5 NOT_RUN, 1 BLOCKED, 260/268; pytest 92 OK, 1 omitida; auditoría 0 errores.
  Detalle: docs/QA_FASE_3.md §11.
- Pendiente real: D1 de Cloudflare, lector de pantalla y Safari reales, asignación entre semanas y calendario (PR #5).
- Próxima acción: 5.ª auditoría independiente. No fusionar ni publicar sin autorización.

## Estado actual (2026-12-22) — QA FASE 3 · P0, 4.ª RONDA (rama qa/fase-3-p0, PR #4 borrador, sin publicar)
- 3.ª auditoría independiente (bloques B1–B7) resuelta con código y pruebas negativas: restricciones de todo el hogar
  en cada entrada al plan; finanzas de las alternativas con pagos y compromisos (40.000/30.000/8.000/5.000 → exceso
  3.000); compromisos con id, fecha y pago; sincronización v2 portada del PR #5 y combinación determinista; reservas y
  granel sin aprobación anticipada; comidas obligatorias desde el plan actual; fecha contable persistente; foco nunca
  bajo la barra fija y reflujo con letra 200 %.
- Pruebas: ronda4 «83/87 PASS, 3 NOT_RUN, 1 BLOCKED» (antes, en 90fedc5: «19/60 PASS, 38 FAIL, 2 NOT_RUN, 1 BLOCKED»); ronda3 99/101 PASS, 1 NOT_RUN, 1 BLOCKED; matriz 26 PASS, 2 FAIL (C01/C02, calendario del PR #5), 5 NOT_RUN, 1 BLOCKED; 260/268 comprobaciones; pytest 92 OK, 1 omitida (USDA);
  auditoría 0 errores. Detalle: docs/QA_FASE_3.md §10.
- Pendiente real: D1 de Cloudflare con dos equipos, lector de pantalla y Safari reales, asignación entre semanas (PR #5).
- Próxima acción: 4.ª auditoría independiente; después rebasar PR #5. No fusionar ni publicar sin autorización.

## Estado actual (2026-12-22) — QA FASE 3 · P0, 3.ª RONDA (rama qa/fase-3-p0, PR #4 borrador, sin publicar)
- 2.ª auditoría independiente (ChatGPT) → 8 correcciones: motor financiero único en todas las pantallas (regresión
  40.000/30.000/20.000 → exceso 10.000), plan atado a su versión e invalidado por cualquier dato de planificación,
  suficiencia probada con un cálculo independiente (tolerancias 2 pp / 1 pp, no clínicas), boletas con identidad sin
  depender del orden + correcciones + revisión + conciliación + anular, lotes verificados y asignación única de stock,
  congelador y granel sin suponer ahorro, presupuesto civil con fecha de pago / compra / consumo, integrantes del hogar
  con restricciones propias, accesibilidad con semana llena.
- Matriz: 26 PASS, 2 FAIL (C01, C02: calendario del PR #5), 5 NOT_RUN, 1 BLOCKED; 260/268 comprobaciones (antes
  24 PASS, 250/260); sin regresiones. Ronda 3: 99/101 (1 BLOCKED lector de pantalla, 1 NOT_RUN D1 real). pytest 92 OK,
  1 omitida. Auditoría 0 errores. Detalle: docs/QA_FASE_3.md §9.
- Próxima acción: 3.ª auditoría independiente; después rebasar PR #5 (calendario 2027) sobre estos commits. No fusionar
  ni publicar sin autorización.

## Estado actual (2026-12-22) — QA FASE 3 · P0, 2.ª RONDA (rama qa/fase-3-p0, PR #4 borrador, sin publicar)
- La auditoría externa aceptó solo F02–F04 de la 1.ª ronda. Corregido según la decisión del propietario: estado
  efectivo único en todas las pantallas (sin protocolo = «no confirmado»), plan «no vigente» si cambia el perfil
  protegido, el presupuesto nunca baja la suficiencia («no encontré un plan adecuado»), restricciones estrictas en
  fijadas/sustituciones/compras, CLP validado en todas las entradas, boletas sin choques, saldo, presupuesto por mes
  civil, stock por fecha de consumo, guardado inmediato al cerrar la página.
- Matriz con 260 comprobaciones desde la UI real (antes 172): 24 PASS, 4 FAIL (P06, P15, C01, C02), 5 NOT_RUN,
  1 BLOCKED; P0 23 de 25. pytest 92 OK, 1 omitida. Detalle: docs/QA_FASE_3.md §8.
- Cloudflare: falla en todas las ramas que no son main (config idéntica a main) → falta `database_id` de D1 o
  desactivar builds de ramas (decisión del propietario, QA3-05).
- Próxima acción: segunda auditoría independiente (ChatGPT); luego rebasar PR #5 sobre esta rama. No fusionar ni
  publicar sin autorización.

## Estado actual (2026-12-22) — QA FASE 3 · P0 (rama qa/fase-3-p0, PR borrador, sin publicar)
- Matriz de 34 casos del propietario (docs/QA_FASE_3.md, MASTER_SPEC §76). main y PR #3: 0 PASS. Esta rama: 24 PASS,
  4 FAIL (P06 miembros del hogar, P15 congelador, C01–C02 vista mensual), 5 NOT_RUN (C03–C04, T01–T03), 1 BLOCKED
  (Safari/VoiceOver). Los 25 casos P0: 23 PASS, 2 FAIL.
- Corregido: tarjeta semanal decía «dentro» con compra sobre el máximo; «$ 40.000»/NaN/∞ guardados como 0; menor de
  15 con déficit (producción); piso universal de 2.000 kcal; 0 = ilimitado; boleta sumada dos veces; lote no
  verificado contado; sin presupuesto mensual civil; suficiencia nunca confirmada sin protocolo.
- Esperando al propietario: revisar el PR borrador y autorizar fusión/publicación; decidir QA3-01 (suficiencia vs
  presupuesto ajustado). Próxima acción: P1 (vista mensual civil, QA3-04) si el propietario lo aprueba.

## Estado actual (2026-12-22) — LAS 1.560 RECETAS CON FOTO PROPIA
- +98 fotos (N° 1460–1549 y 1552–1559, 2 zips de ChatGPT de 1250×1000; MASTER_SPEC §75). Faltan 0, rotas 0.
- Revisadas: sha256 de cada inventario_maestro.csv por separado (50/50 y 48/48), 0 repetidos, 0 fuera de la lista,
  0 sobrescritas; hoja de contacto revisada a ojo completa (98 de 98), cada foto corresponde a su receta.
- Sigue pendiente: rehacer los 7 smoothie bowl en vaso. Rama QA fase 2 (PR #3) espera la autorización del propietario.

## Estado actual (2026-12-21) — 1.462 RECETAS CON FOTO PROPIA
- +440 fotos (N° 1020–1459, 3 zips de ChatGPT; MASTER_SPEC §74). Revisadas: hash del inventario, sin repetidos, todas de
  la lista de faltantes; hojas de contacto revisadas a ojo (≈ 140 de 440), sin fotos cambiadas de receta.
- Faltan 98: N° 1460–1549 y 1552–1559 (data/fotos/faltantes.csv). 436 de las 440 llegaron de 550–690 px de ancho
  (bajo los 1250 × 1000 recomendados): se ven bien en el teléfono, algo suaves en pantallas grandes.
- Sigue pendiente: rehacer los 7 smoothie bowl en vaso. Rama QA fase 2 (PR #3) espera la autorización del propietario.
## Estado actual (2026-12-21) — QA FASE 2 (rama qa/auditoria-consumidor-fase-2, PR #3 borrador, sin publicar)
- 17 perfiles sintéticos, semana de 7 días, casos límite y 7 tamaños de pantalla (docs/QA_FASE_2.md, MASTER_SPEC §73).
- Integra el piloto QA (PR #2): en producción un menor de 16 que pide «bajar» recibe −20 % de calorías (P0).
- Corregido en la rama: alergias por sobre comidas fijadas, 1.452 → 11 falsos negativos de alérgenos, «Me sobró»
  rompía Armar semana, vencidos contaban como disponibles, recobro tras comprar, «$0» con precio faltante,
  «40.000» = $40, presupuesto 0/negativo. Puntaje 58 → 86 (qa/fase2/puntaje.py).
- Esperando al propietario: autorizar publicar/fusionar; decidir QA2-02 (piso general para menores), QA2-09
  (primera compra) y QA2-10 (penalización de envases vs calorías). Próxima acción: según esa decisión.

## Estado actual (2026-12-21) — SELLOS «ALTO EN» Y MENÚ BARATO A LA SEMANA
- Productos del supermercado (con su tabla) y recetas muestran los sellos de la Ley 20.606 y una nota 🟢🟡🔴 (§71).
- Menú barato → «Pasar este menú a mi semana» y mínimos por alimento (§72).
- Próxima acción: PLAN_AUTONOMO §3 n.º 11 — «proteína más barata hoy» (TASKS 4.14).

## Estado actual (2026-12-21) — CLARAS DESDE TUS HUEVOS
- La lista de compras ya no pide claras/yemas si tus huevos alcanzan (MASTER_SPEC §70).
- Próxima acción: PLAN_AUTONOMO §3 n.º 8 — sellos "ALTO EN" (Ley 20.606) y nota simple (TASKS 4.65).

## Estado actual (2026-12-21) — 982 RECETAS CON FOTO PROPIA
- +786 fotos (N° 189–1019, MASTER_SPEC §68). Faltan 578: lote N° 820–859 y N° 1020–1549, 1552–1559.
- Lista exacta para ChatGPT: data/fotos/faltantes.csv y FALTANTES.md (§69). Lote 820–859 recuperado: 1.022 con foto;
  faltan 538, todas por generar (N° 1020–1549, 1552–1559).
  Recomendación: entregar las nuevas de 1250×1000 px; 805 de las actuales llegaron de 550–699 px.
- Pendiente del propietario: rehacer los 7 smoothie bowl en vaso. Próxima acción: sellos "ALTO EN" (TASKS 4.65).

## Estado actual (2026-12-21) — DICTAR DESPENSA, COLACIÓN DE PROTEÍNA, DIARIO/SEMANAL
- Dictar la despensa, colación de proteína automática, vista Diario/Semanal y costo en caja (MASTER_SPEC §67).
- Pendiente: descontar claras desde los huevos enteros de la despensa (TASKS 4.71). Fotos: el propietario genera más
  (desde N° 189). Próxima acción: PLAN_AUTONOMO §3 n.º 8 — sellos "ALTO EN" (Ley 20.606) y nota simple (TASKS 4.65).

## Estado actual (2026-12-17) — PILOTO IA-QA: PERFILES FICTICIOS (issue #1, rama pilot/qa-perfiles, PR borrador)
- 12 perfiles ficticios probados en Chromium (tests/qa_perfiles_prueba.mjs). Metabolismo basal, gasto diario, macros,
  costo por ingrediente y por porción, presupuesto al 90 % y alerta del 15 %: coinciden con el cálculo a mano.
- Corregido: menores de 18 ya no reciben déficit ni superávit y ven el aviso de consultar a un profesional;
  "no me gusta: pescado/mariscos" excluye todas las especies (antes quedaban 92 recetas de pescado).
- Pendiente (informe qa/pilot-qa-perfiles.md, H-3 a H-7): aviso cuando el plan no alcanza las calorías, primera compra
  con envases completos sobre el presupuesto, EAN de Unimarc/Alvi y origen de los precios Líder del 3-12.
- Ronda 1 de ChatGPT atendida: modo seguro completo para menores y edad sin dato (H-1/H-5); presupuesto separado en
  consumo, caja y precios faltantes → 0 de 12 perfiles confirmados dentro del máximo (H-4, bloqueo para el propietario).
- Ronda 2 (final) recibida: sin más cambios de código. Quedan para autorización del propietario: el motor en modo seguro
  independiente de la biometría (4.79), el presupuesto por caja en la app (4.80/4.74) y los precios de Líder (4.77);
  también alergias más allá del texto (4.81) y la bienvenida y accesibilidad (4.82).
- Autorizado por el propietario (sin gastos) y hecho: modo seguro sin biometría también en el planificador (4.78/4.79) y
  presupuesto confirmado por caja con avisos (4.73/4.74/4.80). La caja baja en 10 de 12 perfiles, pero ninguno cabe en el
  máximo sin despensa, y la app ahora lo dice.
- Precios de Líder revisados (4.77): venían en el archivo original del propietario (consulta manual del 3-12, sin lector
  en el repo); registrado en SOURCES y la bienvenida ya no dice "sin precios". Nuevo: "Dónde compras" no filtra precios (4.84).
- El propietario decidió mantener los precios de Líder del 3-12 como referencia antigua.
- "Dónde compras" ahora filtra los precios de referencia (4.84, autorizado). Sin elección no cambia nada; con una
  elección, los alimentos sin precio en esas tiendas quedan "sin precio" y el presupuesto dice "no confirmado".
- Observaciones restantes atendidas: vista Presupuesto arreglada (4.83), alergias con "puede contener" (4.81, avance),
  bienvenida por teclado y accesibilidad (4.82) y EAN de Unimarc/Alvi recuperados (4.76).
- Próxima acción: el propietario revisa el PR borrador. No hacer merge. Pendiente: alérgenos de etiqueta y trazas (4.81)
  y probar con un lector de pantalla real (4.82). No hacer merge.

## Estado actual (2026-12-14) — APP LIVIANA, INSTALABLE Y SIN INTERNET
- Catálogo fuera del HTML (5,3 → 1,6 MB) + manifest, ícono y sw.js (MASTER_SPEC §66). Sin internet funciona con lo ya
  usado. Auditoría: LCP 0,96 s.
- Fotos: el propietario genera más mañana 10:00 (desde la receta N° 189); rehacer los 7 smoothie bowl en vaso.
- Próxima acción: PLAN_AUTONOMO §3 n.º 8 — sellos "ALTO EN" (Ley 20.606) y nota simple (TASKS 4.65).

## Estado actual (2026-12-14) — 186 FOTOS DEL PROPIETARIO
- 196 recetas con foto propia (10 + 186), asociadas por ID exacto; datos de recetas sin cambios (MASTER_SPEC §65).
- Observación para el propietario: 7 "Smoothie bowl proteico" (frutilla, kiwi y espinaca, mango, manzana y avena, pera y
  canela, piña y plátano, plátano y cacao) tienen foto en vaso, no en bowl; se pueden rehacer con --reemplazar.
- Próxima receta pendiente de foto según el índice: N° 189. Próxima acción técnica: catálogo fuera del HTML + PWA (E1/E4).

## Estado actual (2026-12-14) — MINIATURAS LISTAS PARA LAS FOTOS
- El importador de fotos crea miniaturas 480×384 (≈ 35 KB) automáticamente; la cuadrícula las usa y la ficha la foto
  grande (MASTER_SPEC §64). Las 10 fotos actuales ya tienen miniatura.
- Fotos del propietario: en ~1 semana. Próxima acción: catálogo fuera del HTML + app instalable (TASKS 4.68 E1 /
  PLAN_AUTONOMO E4): hoy Recetas baja además datos/catalogo.json (4,4 MB).

## Estado actual (2026-12-14) — PRECIOS LIVIANOS PARA RECETAS
- La vitrina de Recetas baja 19 KB de precios en vez de 1,7 MB (comprimido); mismos costos en las 1.560 recetas
  (MASTER_SPEC §63). 2.336 alimentos con precio (2.259 por kilo/litro, 171 por unidad).
- Fotos: el propietario las tendrá en ~1 semana. Próxima acción: miniaturas 480 px en el importador (TASKS 4.68 E3),
  luego catálogo fuera del HTML + app instalable (E1/E4): hoy Recetas baja además datos/catalogo.json (4,4 MB).

## Estado actual (2026-12-14) — FICHA DE RECETA CON FOTO GRANDE
- Pedido del propietario: tocar una receta abre la foto grande (ampliable) y abajo macros, ingredientes y preparación
  (MASTER_SPEC §62). Probado en iPhone simulado, claro y oscuro; la auditoría ahora revisa también la ficha.
- Próxima acción: PLAN_AUTONOMO §3 n.º 4–5 — precios compactos para la vitrina y miniaturas (TASKS 4.68).

## Estado actual (2026-12-14) — ESCALA DE LETRA
- 8 tamaños de letra en variables (en pantalla 13 → 7) y números tabulares (MASTER_SPEC §61). Auditoría: contraste 0,
  letra < 11 px 0, botones < 44 px 0, errores 0.
- Próxima acción: PLAN_AUTONOMO §3 n.º 4–5 — precios compactos para la vitrina y miniaturas (TASKS 4.68).

## Estado actual (2026-12-14) — TONO, SELLO Y BOTONES
- Comida nunca en rojo ni "te pasaste"; sello "Solo en este equipo" fuera de los títulos (queda en Mi perfil →
  Sincronizar); 0 botones bajo 44 px (antes 134). MASTER_SPEC §60.
- Próxima acción: PLAN_AUTONOMO §3 n.º 3 — escala de letra de 7 tamaños + números tabulares (TASKS 4.67).

## Estado actual (2026-12-14) — BIENVENIDA CORTA
- Primera vez: 4 preguntas (dónde compras, cuántos, alergias, presupuesto) y se arma la semana; las otras 11 quedan
  en "Afina tu plan" en Inicio (MASTER_SPEC §59). Probado en iPhone simulado: ~4 s de punta a punta.
- Próxima acción: PLAN_AUTONOMO §3 n.º 2 — botones ≥ 44 px, tono sin culpa, sello fuera de los títulos (TASKS 4.64).

## Estado actual (2026-12-14) — PROGRAMA AUTÓNOMO Y ESTUDIO VISUAL
- docs/PLAN_AUTONOMO.md: semáforo de permisos (solo / aviso / autorización), ciclo de cada tarea y cola de 16 tareas.
- docs/ESTUDIO_EFICIENCIA_VISUAL.md + scripts/auditoria_app.mjs (informe en docs/AUDITORIA_APP.md; flujo semanal).
- Arreglado: contraste de "Solo en este equipo" y textos < 11 px (menú, logros, gráfico). Auditoría: 0 y 0.
- Aprobada por el propietario la regla de publicación permanente (CLAUDE.md, PLAN_AUTONOMO §5).
- Próxima acción: cola §3 n.º 1, bienvenida corta (TASKS 4.63).

## Estado actual (2026-12-14) — RECETAS COMO VITRINA DE FOTOS
- La pestaña Recetas ya no parte vacía: muestra el recetario completo en fotos, con buscador, filtros en chips,
  $ y proteína por porción, y vista previa con "Agregar a mis recetas" (MASTER_SPEC §58, TASKS 4.62).
- Próxima acción: estudio A2 (bienvenida corta, TASKS 4.63) o A3–A5 (tono, sello "Solo en este equipo", botones 44 px).

## Estado actual (2026-12-14) — ESTUDIO DE DISEÑO Y MARKETING
- docs/ESTUDIO_DISENO_MARKETING.md: lo que dicen las fuentes, cómo está la app hoy (revisada en iPhone) y 13
  recomendaciones en orden. Lo que más frena: bienvenida de 16 preguntas y la pestaña Recetas que parte vacía.
- Fichas de supermercados arregladas (se caían desde el 11-12 con Unimarc/Alvi).
- Próxima acción: el propietario elige; propuesta: Recetas como vitrina de fotos (TASKS 4.62).

## Estado actual (2026-12-14, fotos 11) — FOTOS DE CHATGPT POR TANDAS
- El propietario tiene ChatGPT Plus y hará las 1.550 fotos que faltan en tandas de 10 (MASTER_SPEC §57).
- Listo: Excel por tandas (scripts/excel_prompts_fotos.py), importador de .zip (scripts/importa_fotos.py) y flujo
  automático al subir el .zip a data/fotos/entrada/. Hay 10 recetas con foto propia.
- Próxima acción: el propietario hace la tanda 1 (N° 1 y 3–11), manda el .zip; se revisa la hoja de contacto.

## Estado actual (2026-12-11, fotos 10) — FOTOS AUTOMÁTICAS CON OPENAI (APAGADAS)
- Listo el modo "💳 OpenAI (de pago)" en /fotos-revisar.html (MASTER_SPEC §56): genera sola 1 imagen por receta con el
  prompt del propietario, cada 10 min, hasta los topes. Apagado: sin clave y con tope US$ 0 no gasta nada.
- Próxima acción: el propietario crea su clave de OpenAI, pone un límite de gasto allá, la guarda en Cloudflare como
  OPENAI_API_KEY y autoriza un tope (propuesto: prueba de 10 imágenes ≈ US$ 0,20–0,60).

## Estado actual (2026-12-11, fotos 9) — PILOTO IA: ERRORES A LA VISTA
- El propietario no vio fotos del piloto. Corregido lo que podía frenarlo en silencio (ver CHANGELOG Fotos 9).
- Próxima acción: el propietario abre /fotos-revisar.html, toca "Procesar 1 ahora" y cuenta el mensaje que sale.

## Estado actual (2026-12-11) — MENÚ MÁS BARATO QUE CUMPLA MIS METAS
- Nuevo botón en Mi semana y Mi perfil: arma el menú básico más barato que cumple calorías y proteína (MASTER_SPEC §55).
- Precios corregidos: ya no se usa el precio con tarjeta Jumbo como precio por kilo. Enlaces malos corregidos (ver DATA_QUALITY).
- Próxima acción: el propietario lo prueba; luego pasar el menú a la semana y a la lista de compras (TASKS 4.57).

## Estado actual (2026-12-10, dictado) — DICTAR LO QUE COMISTE
- Inicio → "🎤 Dictar o escribir" → "🪄 Entender lo que dicté": la IA ordena el dictado por comida y hora, el catálogo
  calcula; lo que no tiene gramos queda para completar; compras → precio pagado. Ver MASTER_SPEC §54.
- Próxima acción: el propietario lo prueba en el sitio con su dictado real y se ajusta.

## Estado actual (2026-12-10, fotos 7) — SOLO FOTOS DEL PROPIETARIO
- Quedan solo las 10 fotos del propietario; las 37 de bancos de fotos se quitaron y en D1 se borran una vez las que no subió él.
- Las 1.560 recetas (incluidas las 3 de referencia antiguas) tienen su prompt y esperan foto con el formato actual.

## Estado actual (2026-12-10, fotos 6) — PROMPTS Y FOTOS DEL PROPIETARIO
- La IA usa ahora el prompt del propietario de cada receta (data/fotos/recetas_prompts.csv), tal cual.
- Nuevo en /fotos-revisar.html: buscar receta, "Copiar prompt" y "Subir foto" (hecha en ChatGPT) → queda fija.
- Las 10 fotos de ejemplo del propietario ya son las fotos de sus recetas (app/datos/fotos_propias/).
- Próxima acción: el propietario sube más fotos desde ChatGPT; ver si FLUX.2 klein se acerca con los mismos prompts.

## Estado actual (2026-12-10, fotos 4) — PILOTO IA CON FICHA VISUAL
- Implementada la especificación del propietario (MASTER_SPEC §53): ficha visual por receta, FLUX.2 klein, control de
  calidad de 100 puntos (umbral 90), hasta 3 intentos con correcciones, revisión manual obligatoria.
- El cron quedó en modo "piloto": 1 receta cada 10 min de las 20 de app/datos/fotos_piloto.json, $0 (tramo gratis).
  El propietario puede cambiar a "Fotos reales" o "IA en todas" desde /fotos-revisar.html.
- Próxima acción: el propietario revisa el piloto; con eso se ajusta el umbral/reglas y se decide cómo seguir (§53.4).
  Verificar que la respuesta real de FLUX.2 klein trae `image` (solo probado con simulación).

## Estado actual (2026-12-10, fotos 3)
- El propietario vio las fotos con IA: "se ven muy falsas". IA apagada (IA_ACTIVA = false). Ahora el cron busca fotos
  REALES con los componentes de la receta (Openverse y Commons sin clave; Pexels/Pixabay cuando haya clave), el
  revisor ordena y quedan 3 para que el propietario elija.
- Pendiente del propietario: crear cuenta gratis en Pexels (pexels.com/api), copiar la clave y guardarla en
  Cloudflare como secreto PEXELS_API_KEY (Workers → plataforma-nutricional → Settings → Variables and Secrets).
- Próxima acción: ver en /fotos-revisar.html cómo salen las reales; quitar las aprobadas solas por la IA si no gustan.

## Estado actual (2026-12-10, fotos 2)
- Fotos: el nombre de la receta se separa en componentes (worker/platos.js) y el prompt pide cada uno visible y
  separado ("albóndigas" + "puré"). 3 opciones por receta (vistas 45°, desde arriba, 30°). Revisor automático
  (visión en Workers AI) aprueba solo si se ve todo; si no, espera al propietario con el motivo. Cron cada 10 min,
  tope de 8.000 neuronas estimadas al día (tramo gratis 10.000) → $0.
- Todo lo pedido hasta hoy quedó resumido en MASTER_SPEC §52.
- Próxima acción: el propietario abre /fotos-revisar.html, mira "Aprobadas solas" y las que esperan; con eso se
  ajustan reglas del revisor o del prompt. Verificar en el panel de Cloudflare el uso real de neuronas del primer día.

## Estado actual (2026-12-10, cierre) — DISEÑO
- Hecho: dictado por voz; Inicio con anillos (calorías grande + proteína/carbohidratos/movimiento), mensaje del día,
  moneda pixel y gráfico de gasto del día; calendario grande en Mi semana con día elegido y actividad deportiva;
  íconos por producto en Despensa; Compras con envases reales (no más "1 kg" de referencia).
- Fotos de recetas: realistas, estéticas y fijas (estándar = 3 fotos de referencia, §51.4). Cada día llegan ~10
  (IA + reales con licencia libre) a /fotos-revisar.html; el propietario aprueba y quedan fijas. Dibujo pixel = ícono.
- La visión completa de diseño quedó en MASTER_SPEC §51 (estilo pixel en toda la app, personaje que evoluciona,
  Compras tipo juego con indicadores, fotos dibujadas, deporte con kg y calculadora 1RM, hidratación).
- Próxima acción (cuando el propietario diga "continuemos con el diseño"): revisar con el propietario cómo salen las fotos
  diarias (ajustar el estilo en worker/fotos_reales.js si hace falta); luego §51.1 estilo pixel e íconos; §51.5 deporte con kg; §51.2 personaje
  (antes, confirmar cómo se muestra el descuido).

## Estado actual (2026-12-10, noche)
- Hecho: cuentas de prueba + administrador + sugerencias; Deporte; escribir lo que comí; sobras; receta desde enlace;
  precios por cantidad de Alvi. Avance medido: **62 %** (11 secciones completas).
- **Pendiente del propietario:** crear su cuenta de administrador en /ingresar con el código de un solo uso (entregado
  por chat, no está en el repositorio). Hasta entonces el sitio sigue abierto.
- Próxima acción: lector de ofertas de Super10; §21 metas por persona del hogar; §48 "quedé con hambre".

## Estado actual (2026-12-10, tarde)
- Pedido del propietario: avanzar hacia el 75 % del prompt maestro sin tareas que necesiten su permiso.
- Resultado medido (`python3 scripts/avance.py`): **60 %** de las secciones (antes 52 %); 9 completas.
  Cerradas hoy: §24 calendario, §26 comparación, §27 presupuesto, §30 artefactos, §33 estadísticas, §34 navegación.
- No se llegó al 75 %: lo que falta para subir más depende sobre todo del propietario (cartas a cadenas, SERNAC,
  revisar 1.494 recetas propuestas, cuentas/pagos) o es trabajo grande (fotos con licencia, más fuentes, API D1).
- Próxima acción: §15 (sucursal/promociones por cantidad de Alvi), §22 sobrantes, §32 importar receta desde enlace.

## Estado actual (2026-12-09 noche → 2026-12-10)
- Trabajo autónomo pedido por el propietario hasta las 22:30 (Chile), foco: precios diarios de supermercados.
- Hecho: Jumbo y Santa Isabel pasan a lectura **diaria** con **historial de precios** (solo cambios, un CSV por mes);
  Unimarc y Alvi: términos revisados (permiten) y **lector diario** de alimentos (`precios-smu.yml`); plantillas de carta
  a cadenas bloqueadas y de solicitud a SERNAC (`docs/plantillas/`); peso de referencia de proteína según §49.4.
- Las 5 vías para precios (DECISIONS 2026-12-10): 1 leer las permitidas (en curso), 2 pedir permiso (carta lista,
  la envía el propietario), 3 precios anotados por el usuario y 4 boletas (ya existen en la app: Registrar precio y
  Boleta), 5 SERNAC por Transparencia (texto listo).
- Próxima acción: mostrar Unimarc y Alvi en la vista Supermercado y en "precio en la otra tienda" (unir por EAN);
  historial para SMU; buscar términos de Mayorista 10 / Acuenta.


## Estado actual (2026-12-07, tarde)
- Trabajo autónomo pedido por el propietario hasta ~14:00 (Chile). Hecho: almuerzo = fondo + ensalada en el planificador,
  46 ensaladas, reparto de calorías por comida y proteína mínima del almuerzo (§48/§49, tareas 4.12 parcial y 4.17);
  §50 (bebidas, catálogo completo, comparación entre supermercados, precios diarios) con datos reales de bebidas.
  Además: listado de rescate (alimentos baratos con proteína), precio en la otra tienda por código de barras,
  cuestionario de organización semanal (cena/once/liviana, sopa, postre, días de cocina) y 14 postres (1.560 recetas),
  proteína semanal según objetivo y fuerza, bebestible del almuerzo con costo real. Todo publicado (Workers Builds OK).
  31 pruebas automáticas; probado en navegador iPhone 13 con las 1.546 recetas.
- Esperando respuestas del propietario: perfil (peso, estatura, edad, entrenamiento, objetivo), tipo de cena,
  ensaladas cocidas en invierno (se hicieron 20), autorización de precios diarios (4.25) y solicitud al SERNAC (4.24).
- Próxima acción: 4.14 piso de proteína y proteína semanal (4.19), 4.21 bebestibles, 4.22 etiqueta como alimento.


## Estado actual (2026-12-04, mediodía)
- Trabajo autónomo autorizado por el propietario hasta las 12:00 (Chile). Desde las 10:00: valoración y sustituciones en
  recetas, pegar una receta desde texto, Presupuesto con gastos reales, despensa con lugar/apertura/compra, semanas
  guardadas, tienda por producto, agregar/quitar productos en Compras, CSV, evolución 30 días, conservación de sobras,
  y el planificador considera envases completos. 25 pruebas automáticas.
- Antes de las 10:00: Hecho (cada parte probada en navegador iPhone 13 y con
  `pytest`, subida a main): ficha de receta completa y modo cocina con temporizador; estadísticas con vitaminas y
  minerales; libros de recetas; bienvenida de 16 pantallas; costo de gas y luz; aprovechamiento de ingredientes;
  1.500 recetas (1.000 fitness; 1.434 propuestas por revisar, 43 internacionales); panel "Estado de los datos"; logros y racha; compartir/imprimir la lista;
  ¿Qué puedo cocinar? por grupos; más categorías en el recetario. Detalle en CHANGELOG.md y AVANCE.md.
- Próxima acción: revisar las recetas propuestas (botón "La cociné y está bien"), seguir hacia 500 recetas, y decidir
  (propietario) si se autoriza D1 + cuentas para sincronizar entre equipos.

## Estado anterior (2026-12-03)
- **Publicada** en Cloudflare Workers (assets estáticos de app/, wrangler.jsonc), conectada a GitHub: cada push a main se despliega solo. Primer despliegue OK el 2026-12-03. URL: https://plataforma-nutricional.mialimentacion.workers.dev
- Fase 0 completa: memoria, MASTER_SPEC.md, respaldo, auditoría, perfil por defecto neutralizado.
- Fase 1 iniciada: base SQLite normalizada (db/schema.sql + scripts/build_db.py), 13 pruebas OK.
- App: `app/Mi alimentacion v1.4.html` (7 MB, funciona sin errores en las 5 pestañas).
- Detalle completo y matriz de cumplimiento: docs/AUDITORIA.md (2026-12-03). Avance actualizado: docs/AVANCE.md
  (`python3 scripts/avance.py`: 51% del prompt y 89% de la experiencia tipo NeatEat al 2026-12-04, mañana).

## Cantidades reales de registros (verificadas por script, 2026-12-03)
- Alimentos/ítems: 13.146 (8.243 USDA · 26 INTA · 4.903 productos Open Food Facts). 1.107 nuevos traducidos automáticamente: 893 completos, 214 parciales (marcados `traduccion_parcial`).
- Valores nutricionales: 700.312; nutrientes distintos: 461 (vitaminas B1–B12, E, K, colina, minerales, EPA/DHA/ALA, 19 aminoácidos).
- Porciones domésticas: 15.942, todas con etiqueta en español (`unit_name_es`).
- Precios ODEPA: 299.156 observaciones semanales 2026 (9 regiones; 50.981 de La Araucanía), 358 productos, 237 enlazados.
- La app lee `app/datos/catalogo.json` (13.097 alimentos de la base; 49 sin energía omitidos) y, al abrir un alimento,
  descarga solo su parte de `app/datos/nutrientes/NN.json` (64 partes, 441 nutrientes extra, parte mayor 280 KB).
  Si no hay internet o se abre como archivo local, usa el catálogo interno (7.990).
- Corregido "nutriente desconocido = 0": los totales (día, semana, receta, registro) recuerdan qué dato faltó y se
  muestran como "≥ X" (o "sin dato"); las fichas muestran "sin dato" en vez de 0. En el catálogo faltan fibra en 3.241
  alimentos y sodio en 1.039; las 66 recetas del recetario tienen todos sus datos principales.
  Los registros diarios guardados antes de este cambio quedan como estaban (no se puede saber qué faltaba).
- Pantalla **Boleta** (Alimentos → Boleta): se pega el texto de la boleta (iPhone: Fotos → Texto en vivo → Copiar todo),
  la app detecta tienda, fecha, total, cantidades ("2 X 1.290"), granel ("0,734 KG X 1.990"), descuentos y tamaño del
  envase; sugiere el alimento y recuerda las elecciones (prefs.boletaAlias). Guarda precios "lo que pagué" con
  origen "boleta"; un descuento marca el precio como oferta. Sin servicios externos ni datos que salgan del teléfono.
- **Supermercado online** (Alimentos → Supermercado online): catálogo completo de Jumbo (23.335) y Santa Isabel (8.957)
  con precio, oferta, precio tarjeta, precio por kilo/litro de la tienda y enlace a la ficha; buscar, filtrar por tienda,
  categoría u ofertas, ordenar por precio por kilo; "Usar este precio" lo asigna a un alimento propio (referencia online).
  Autorizado por el propietario; reglas en SOURCES.md. Tottus no (sus términos lo prohíben).
- **Productos enlazados con alimentos** (scripts/match_supermercado.py, semanal): 3.239 de 19.296 productos de alimentos
  muestran kcal, proteína por 100 g y "g de proteína por $1.000". 1.478 por **etiqueta** (mismo producto en Open Food
  Facts: misma marca y nombre casi igual) y 1.761 por **regla genérica** (202 reglas curadas: fruta, verdura, carne
  cruda por corte, leche, huevos, arroz, harina, legumbres, frutos secos…; se muestran "aprox."). Cobertura: frutas y
  verduras 60 %, carnes ~40 %, despensa 24 %, lácteos ~21 %. Galletas, yogures, salsas, etc. quedan sin enlace (no se
  adivina). Muestras revisadas a mano (190 productos): errores encontrados corregidos con exclusiones.
  En la app: filtro "Solo con nutrición", orden "Más proteína por $" y botón "Agregar … a mis alimentos" al usar un precio.
- **Fichas de producto (2026-12-04, en curso):** se lee la ficha de cada producto de alimentos (15.543 fichas
  distintas, ~18 h en tandas nocturnas): código de barras, tabla nutricional por 100 g y por porción, porción,
  ingredientes, origen (`data/supermercados/fichas.jsonl`, en git). La app muestra "🏷 Etiqueta (ficha del
  supermercado)" y "Agregar este producto a mis alimentos (con su etiqueta)" → sirve en recetas y registro diario.
  El código de barras también enlaza exacto con Open Food Facts (96 productos con las primeras fichas).
- Corregido el tamaño de packs ("Pack 6 un. Leche 200 ml" = 1.200 ml; antes 200 ml) en 1.091 productos. Si el precio por
  kilo del sitio y el tamaño no cuadran (308 productos, a veces error del propio sitio) se muestra "precio por kilo dudoso".
- **Fase 3 iniciada (2026-12-04):** navegación nueva Inicio · Mi semana · Recetas · Compras · Despensa · Mi perfil
  (Mis alimentos y Supermercados en "Mi perfil"). Inicio muestra las comidas de hoy, gasto de la semana y despensa.
  Despensa nueva (cantidad desconocida = sin anotar, no 0; avisa lo que vence en ≤3 días). Bienvenida de una pregunta
  por pantalla (11 pantallas, se abre sola la primera vez, autoguarda y se puede retomar). Se agregó "Once" a las
  comidas y 28 artefactos de cocina. La reserva del presupuesto ya no es fija en 10%. Diseño propio (no copia NeatEat).
  3.3: Recetas en tarjetas con foto (buscador sin tildes; orden A-Z, más barata, más proteína, más rápida; costo "≥ $X"
  si falta algún precio, nunca $0), recetario en tarjetas, modo claro/oscuro (automático o elegido en Mi perfil) y
  transiciones suaves (se desactivan si el teléfono pide menos movimiento).
- **Planificador (2026-12-04):** "✨ Armar mi semana" en Mi semana e Inicio. Respeta alergias, estilo, rechazos y
  equipamiento (deducidos de ingredientes y pasos), presupuesto con reserva, tiempo, días de cocina (♻ sobras ≤ 2 días),
  despensa y variedad; ajusta porciones a la meta (sin déficit por defecto). "Cambiar" ofrece alternativas compatibles.
  Prueba real: 66 recetas, alergia a maní, sin horno, $40.000 → $35.913, 1.813/1.884 kcal, 104/104 g proteína, 0,09 s.
- La app lee `app/datos/odepa.json` (actualizado semanalmente por GitHub Actions) con respaldo interno. Recetas: 66.

## Archivos modificados en esta sesión
CLAUDE.md, README.md, .gitignore, docs/*, scripts/extract_html_data.py, app/ (subido por el propietario), backups/.

## Pruebas
- tests/test_db.py: 22/22 OK (incluye fichas de producto) (incluye enlace producto→alimento) (incluye lector de boletas y lector de supermercados) (incluye regla "sin dato ≠ 0" en los totales de la app, con Node) (incluye exportación del catálogo: 0 diferencias en valores principales, hash igual a la app) (incluye traductor) (importación USDA y ODEPA idempotentes; exportación solo calidad primera).
- Navegador: la app servida por HTTP carga `datos/odepa.json` v2026-s48 y `datos/catalogo.json` (13.097); "Todos los nutrientes" pide solo `_meta.json` + 1 parte; 0 errores.
  Abierta como archivo local, el navegador no permite leer datos/odepa.json y la app usa su copia interna (esperado).

## Próxima acción concreta
1. Workflow "Precios ODEPA semanales" verificado: ejecución manual 2026-12-03 exitosa (todos los pasos OK). Próxima automática: sábado.
2. Verificar la primera ejecución del workflow "Precios supermercados semanales" (miércoles) o lanzarlo a mano; GitHub podría ser bloqueado por los sitios.
3. Revisar las tandas nocturnas de fichas (workflow "Fichas supermercados", diario 06:13 UTC) hasta completar.
4. Fase 3: siguiente es 3.4 (Mi semana por día con "cambiar esta receta"); depende en parte del motor 4.x.
5. Ampliar reglas genéricas (rúcula, carne molida sin %, café/té…) si el propietario lo pide.
4. El catálogo NO se regenera solo (necesita las descargas USDA): tras reimportar, correr `scripts/export_app_catalogo.py`.
5. Revisar 214 traducciones parciales (comida rápida/infantil EE.UU.).
