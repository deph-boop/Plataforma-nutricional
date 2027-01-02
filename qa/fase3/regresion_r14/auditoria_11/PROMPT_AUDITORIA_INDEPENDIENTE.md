Eres un auditor independiente de «Mi alimentación». Es un planificador chileno de alimentación, recetas, supermercados y presupuesto
familiar, en español de Chile, en CLP y con la zona America/Santiago.

Te entrego el resultado del «MANDATO DE ESTABILIZACIÓN — AUDITORÍA 11» (hallazgos R22-AUD-01 … 13). Verifícalo de forma
independiente: no confíes en mis conclusiones, reprodúcelas.

No pido fusionar, publicar ni desplegar; eso lo decide solo el propietario. Usa solo datos sintéticos. No uses el D1 de producción.

1. VERSIONES EXACTAS
- Repositorio: https://github.com/deph-boop/Plataforma-nutricional, rama `qa/fase-3-p0`, PR #4 (BORRADOR, sin fusionar).
- Base auditada:
  - código `aafe390` y evidencia `dec25d2`;
  - HTML SHA-256 `a0b37a5e8dafec8dfd715236966376beb73e24aa55f9a838feb3bc286f445609`, 1.278.294 bytes;
  - punto de restauración: rama `respaldo/antes-auditoria11` (= `19cc874`).
- Candidato:
  - código `6b12c20`, sin cambios en `app/` ni `worker/` después de ese commit;
  - HTML SHA-256 `0bb3de5f3de97aa7da9580ba9ecef21df0fcc396bb2b4938199c1f35dacd51f6`, 1.316.193 bytes (62,8 % de 2 MiB);
  - `VERSION_APP` «2026-12-30-r14» y service worker «ma-2026-12-30-r14»;
  - el HTML intermedio de esta ronda, `84bb440` (`46a49623…`), es el de la segunda pasada; `6b12c20` corrige dos fallas de
    restauración encontradas después (R22-NEW-08 y 09) y quita `disputaLoteG`;
  - `app/datos/incrustados.js` y `catalogo.json` sin cambios: `node scripts/integridad.mjs --verificar` → ok.
- Evidencia: la punta de la rama `qa/fase-3-p0` (el commit que agrega `qa/fase3/regresion_r14/auditoria_11/PROMPT_AUDITORIA_INDEPENDIENTE.md`).
- Lo que no se hizo:
  - no se tocó el PR #5 (calendario 2027);
  - el protocolo nutricional y `PROTO_MINIMO_GLOBAL` siguen apagados;
  - no se cambiaron tolerancias;
  - no hay funciones de producto nuevas;
  - no se publicó ni se desplegó nada.

2. ESTADO POR HALLAZGO (texto del mandato, qué se hizo y qué verificar)

«CERRADO CON EVIDENCIA» quiere decir que hay:
- una prueba negativa que falla en `aafe390` y pasa en el candidato;
- un control positivo;
- las rutas listadas;
- un mutante que se detecta.

No quiere decir que la app esté terminada. La ficha completa de cada hallazgo está en `docs/RONDA14_REGISTRO.md` §18.2.

R22-AUD-01 — P0 — INSTRUCCIONES CON ALÉRGENO SIGUEN COMPATIBLES
- Mandato:
  - adulto con alergia a leche y «Crema de zanahoria» (zanahoria 100 g);
  - «Agrega leche espesa.», «Agrega crema espesa.», «No remuevas agrega leche.» y «Cocina sin sal agrega leche.» salían compatibles;
  - no reparar con una lista de frases: modelar acción, objeto y referente, el alcance local de la negación y la textura como
    resultado;
  - controles: «No agregar leche.», «Agrega agua.», «Tritura hasta formar una crema espesa», y «Agrega leche de coco» solo si está
    declarada;
  - negativas: añade, vierte, incorpora, mezcla; la negación de otra acción; una palabra regional o no reconocida; pasos vacíos o
    incompletos;
  - todas las rutas: tarjeta, detalle, filtros, menú, sustituto y texto exportado;
  - mutantes de alcance, textura y objeto de «agregar».
- Hecho:
  - la negación tapa solo la acción que la sigue, hasta una coma o un verbo nuevo;
  - `rigePaso` toma la acción que rige la palabra;
  - la textura solo cuenta como resultado («hasta formar»), nunca como objeto de «agrega»;
  - el diminutivo («lechita») cuenta como la palabra;
  - «quita» y «saca» ya no son negaciones;
  - un producto nombrado en un paso solo se lee como producto si está declarado en los ingredientes;
  - un paso que no es texto deja la receta «sin confirmar».
  - Diferencial sobre las 1.560 recetas × 9 hogares: 0 cambios de estado.
- Pruebas: AUD11.A1a–A1g (FAIL → PASS), A1j (M33a) y A1k (FAIL → PASS), en `qa/fase3/r14/35_auditoria11a.mjs`.
  - A1k se escribió porque M101c sobrevivió a la primera corrida de mutación: con alergia al trigo y «Choclo QA22» declarado, «Cubre
    con pasta de choclo.», «Rellena con masa de choclo.», «Vierte masa de choclo.», «Mezcla harina de choclo.» y «Espolvorea harina
    de choclo.» no se aprueban; en la base salían compatibles. Controles: «Cubre con la pasta de choclo.» y «Muele el choclo hasta
    formar una pasta de choclo.».
  - Las rutas cubiertas son:
    - compatibilidad directa;
    - tarjeta y detalle de Recetas;
    - filtro «compatibles» de Explorar;
    - plan manual y semana guardada;
    - sugerencias para cambiar una comida;
    - planificador general y por tienda;
    - Diario y texto para compartir.
- Mutantes: M101a–e (M101c lo detecta A1k).
- Estado: CERRADO CON EVIDENCIA.
- Límite observado, del lado seguro: «Sirve la crema.» en «Crema de choclo» sale «sin confirmar».
- Sospecha abierta S-R22-01: «Agrega choclo cremoso.» con el producto sin declarar se aprueba. No se amplió el vocabulario por
  intuición. ¿Lo consideras un defecto?

R22-AUD-02 — P0 — CONSUMO EN DISPUTA AÚN CUENTA COMO COCINADO
- Mandato:
  - lote de base 200 g; A corrige a 100 y B a 150;
  - A registra 100 g en «0|Almuerzo» y B 100 g en «0|Cena» (2027-01-04);
  - `porcionesCocinadas` daba almuerzo 1 y cena 1. Esperado: almuerzo 1, cena 0 y disputa 100;
  - probar los dos órdenes, 3 equipos, recarga, importación, 100/120 con saldo 20, 2 ingredientes en 2 lotes, sin reasignar e
    idempotente.
- Hecho: lo cocinado sale de una sola cuenta, `usosPlanLote`, que usa lo acreditado y los gramos que el lote confirma
  (`gramosEventos`). La usan la lista, la caja, la despensa y las porciones.
- Pruebas:
  - FAIL → PASS: A2a, A2d, A2e, A2f y A3c;
  - controles que ya pasaban en la base: A2b (3 equipos, 6 órdenes) y A2c (100/120, saldo 20);
  - siguen sin cambios: INV-R14 B.12, AUD9B.10c y AUD9B.10f.
- Mutante: M102a.
- Estado: CERRADO CON EVIDENCIA. Sigue sin haber «anular consumo» (D-R21-03, AUSENTE).

R22-AUD-03 — P0 — EVENTO DE 10 g ACREDITA 100 g
- Mandato:
  - un lote de 100 g con un consumo de 10 g (saldo 90) y un vínculo con el plan de g:100 acreditaba 100 g y 1 porción;
  - esperado: como máximo 10 g acreditados y el saldo de 90 visible;
  - validar importación, restauración y unión canónica;
  - controles 10 → 10 y 100 → 100; una unidad sin gramos no acredita;
  - propiedades: lo acreditado ≤ los eventos; asociativa, conmutativa e idempotente.
- Hecho:
  - lo acreditado está acotado por `gramosEventos`;
  - la base de cada versión guarda `incG` por evento y la unión la conserva (`uneIncG`);
  - la despensa muestra «vínculo … mayor que su consumo».
- Pruebas: A3a, A3b, A3c (40 semillas) y A3d (importar con el botón real), FAIL → PASS.
- Mutantes: M103a y M103b.
- Estado: CERRADO CON EVIDENCIA.

R22-AUD-04 — P1 — EXPLORAR MUESTRA UN PRECIO DESCONOCIDO COMO $0
- Mandato:
  - una referencia inexistente daba «$0 /porción»;
  - controles: $500; si falta uno, «≥ $500» con el total en null; si faltan todos, «precio desconocido»;
  - probar el orden por precio y los filtros;
  - revisar `!c`, `g < 3` y `NO_COSTEA`.
- Hecho:
  - un ingrediente fuera del catálogo cuenta como precio que falta;
  - `costo` vale null si falta alguno, y `costoMin` es lo conocido.
- Prueba: AUD11.D4a, FAIL → PASS: tarjeta, ficha y orden por precio.
- Mutantes: M104a y M104b.
- Estado: CERRADO CON EVIDENCIA.
- Decisión abierta D-R22-01: `NO_COSTEA` (sal, agua, especias…) y los ingredientes de menos de 3 g siguen sin contar como faltantes
  (código anterior, sin cambios). Son 112 recetas. ¿Deben llevar «≥»?

R22-AUD-05 — P1 — PRESUPUESTO SIN CONFIGURAR PRESENTADO COMO SIN LÍMITE
- Mandato:
  - con `presupuesto: null` y `sinLimite: false`, la tarjeta decía «elegiste «Sin límite»»;
  - usar `maxSemanaUI`;
  - probar sin configurar, sin límite elegido, cero, un mes que falta y un máximo real, en Semana, Inicio, presupuesto, informe y
    alternativas;
  - mantener el caso 40.000/30.000/8.000/5.000: 43.000 excede por 3.000; con reserva del 10 %, el operativo es 36.000 y excede por
    7.000.
- Hecho:
  - la tarjeta usa el estado ACTUAL del máximo;
  - si cambió desde que se armó la semana, lo avisa.
- Pruebas: D5a y D5b, FAIL → PASS. AUD9B.14a/b siguen sin cambios.
  - Histórica adaptada por tu contrato: E.26.2, con la negativa nueva E.26.2b y la prueba de pytest correspondiente.
  - El detalle está en `qa/fase3/regresion_r14/auditoria_11/CAMBIOS_PRUEBAS_HISTORICAS.md` y su `.diff`.
- Mutante: M105a.
- Estado: CERRADO CON EVIDENCIA.

R22-AUD-06 — P1 — RECÁLCULO FALLIDO RESUCITA IMPORTES GUARDADOS (S-R21-01, M54)
- Mandato:
  - con una excepción inyectada en `sinPrecioPlan()`, la tarjeta mostraba «Esta semana: $500» y «Pagas hoy: $500»;
  - esperado: «no se pudo recalcular», el total actual en null y el historial con su fecha;
  - M54 no es equivalente.
- Hecho:
  - si el recálculo falla, la tarjeta no muestra ningún monto actual;
  - lo guardado aparece solo como «Historial» con su fecha, y con «≥» si faltaba un precio.
- Prueba: D6a, FAIL → PASS. Mata M54.
- Mutante: M106a.
- Estado: CERRADO CON EVIDENCIA.

R22-AUD-07 — P1 — NUTRIENTES PARCIALES EXPORTADOS COMO TOTALES
- Mandato:
  - arroz (1.000 kcal, 80 g) más zanahoria sin datos daba «80 g proteína · 1.000 kcal» sin advertencia;
  - marcar «≥» por dimensión, sin porcentajes ni metas para perfiles protegidos;
  - probar: completo, kcal sí y proteína no, y viceversa, ambos null, un 0 real, exportación y pantalla.
- Hecho: `nutDS` marca cada dimensión («≥» o «sin dato de …») en la comida, el día y la semana, en la pantalla y en la exportación.
- Pruebas: D7a (adulto) y D7b (embarazo), FAIL → PASS.
- Mutante: M107a.
- Estado: CERRADO CON EVIDENCIA.

R22-AUD-08 — P1 (P0 si factible por error) — VENTANA OBSOLETA POR DINERO O STOCK
- Mandato:
  - `contextoDecision` no cambiaba con un gasto de 30.000 ni con la despensa;
  - revalidar una sola instantánea antes de cualquier efecto;
  - caso: compra de 5.000; B agrega pagos 30.000 y compromisos 8.000; límite 40.000 → no aplicar;
  - variantes: un precio pasa a null; el stock vence al cambiar el día;
  - el rechazo no cambia nada; el control sin cambios sí se aplica.
- Hecho:
  - el contexto guarda una huella de pagos, compromisos, despensa, precios y lista marcada, más el día civil;
  - los precios se comparan por contenido, sin id y en cualquier orden. Esa fue la regresión propia R22-NEW-01.
- Pruebas: D8a (tu montaje, null, stock y precios rehechos), D8b (dos pestañas reales) y D8c (23:59 → 00:00), FAIL → PASS.
- Mutantes: M108a, M108b y M108c.
- Estado: CERRADO CON EVIDENCIA.

R22-AUD-09 — P0 — MARCAS DE FALLO DE DOS PESTAÑAS SE PISAN
- Mandato:
  - A y B leen la marca vacía y escriben cada una la suya; solo queda «despensa»;
  - usar registros indivisibles, sin timestamps;
  - probar barreras en los dos órdenes, marcar contra limpiar, copia vieja y nueva, fallo de escritura más recarga, cambio de cuenta y
    dos contextos reales.
- Hecho:
  - cada fallo es un registro `…/fallo_sec/<sección>/<op>` con su sello;
  - soltar quita solo lo que cubre la ficha de recepción;
  - sin espacio, el fallo se queda en la memoria de la pestaña y el navegador pregunta antes de cerrar;
  - la lista anterior queda como espejo (v:4), para las versiones antiguas.
- Pruebas:
  - FAIL → PASS: B9a, B9b y B9c;
  - B9d (dos pestañas reales): el navegador NO reprodujo la carrera sin barrera; queda como control;
  - B9e (almacenamiento lleno y otra cuenta): control;
  - B9f: marcar y soltar 5 veces no deja registros ni sellos (FAIL → PASS);
  - AUD10F.12–13 siguen.
- Mutantes: M109a–e. M109d (soltar sin quitar el sello) sobrevive: `refrescaFallo` quita los sellos sin registro (defensa doble).
  M109e quita las dos y lo detecta B9f.
- Estado: CERRADO CON EVIDENCIA en Chromium. Safari y teléfonos: PENDIENTE EXTERNO.

R22-AUD-10 — P0 — ACK ANTIGUO DE r BORRA LA INTENCIÓN NUEVA
- Mandato:
  - no borrar la intención porque r está en una instantánea antigua;
  - identidad causal del acto; confirmar solo con la lápida correspondiente reconocida en el servidor, o con una cancelación explícita
    de la misma operación;
  - un ACK antiguo no confirma una operación nueva;
  - si ALM falla, no dar la ausencia por hecha; sin copia para reponer, mostrar el estado bloqueado;
  - probar dos borrados intercalados, reloj que retrocede, fallo de la intención, fallo de los datos, 409/500, recarga, cambio de
    dueño, importación y reaparición de la copia anterior;
  - control: el borrado confirmado permanece, y la restauración expresa no es revivir.
- Hecho:
  - cada intención es un acto con `op` propia (registro `…/borrar_int/<sección>/<registro>/<op>`);
  - `sellaLocal` sella los actos en la lápida, y `cierraIntenciones` confirma solo los actos sellados en una lápida aceptada;
  - `restauraBorrado` cancela el acto de ese registro;
  - lo que reaparece con un acto sin sellar es una copia antigua y se quita.
  - Corregí dos regresiones propias:
    - R22-NEW-02: una unión que CONSERVA un integrante con una alergia nueva cancela ESE acto al aplicarse;
    - R22-NEW-03: la cuarentena del plan no es un borrado.
  - Y dos fallas más, encontradas en la etapa 3 al escribir pruebas para los mutantes que sobrevivían:
    - R22-NEW-08 (ya estaba en `aafe390`): restaurar en una pestaña mientras otra pestaña del mismo teléfono sincroniza primero perdía
      la restauración. Ahora `restauraBorrado` sella el registro vivo en el estado compartido y `sellaLocal` suelta la marca de
      restauración cuando ya quedó sellado;
    - R22-NEW-09: restaurar, volver a borrar e importar un respaldo con la misma versión: la copia se quitaba bien pero no quedaba
      «por revisar» (la lápida de la entrada ya restaurada la ocultaba). La entrada nueva lleva un id libre `~n`.
- Pruebas:
  - FAIL → PASS: B10a, B10b, B10c, B10d, B10f, B10h y B10i;
  - controles que también pasan en la base: B10e (500 y luego 409) y B10g (otra cuenta; el borrado confirmado permanece);
  - etapa 3: B10j (subida retenida, escritura de datos diferida, red caída, cierre y pestaña nueva), B10k (acto nuevo después de
    restaurar, ruta real; pasa también en la base), B10l (500 solo en la subida de «recetas», restaurar y recargar), B10m
    (R22-NEW-08), B10n (fallo de la escritura de la intención: memoria, pregunta y aviso), B10o (montaje: el ACK confirma solo el
    acto sellado, no un acto 2 del mismo registro) y B10p (R22-NEW-09);
  - AUD10F.14a–h siguen.
- Mutantes: M110a–j. M110a sobrevive en las rutas reales porque hoy hay a lo más un acto por registro (`anotaIntencionBorrado` no
  anota uno que ya tiene intención); lo detecta el montaje B10o.
- Estado: CERRADO CON EVIDENCIA en el entorno de prueba (SQLite en memoria). D1 real: PENDIENTE EXTERNO.

R22-AUD-11 — P2 (P0 si una ruta real cambia el catálogo en su lugar) — MEMORIA DE EXPLORAR POR IDENTIDAD Y LARGO
- Mandato:
  - cambiar `r.pasos` en su lugar dejaba `infoExp` en compatible y `infoExpDirecto` en desconocido;
  - datos inmutables y reemplazo atómico con versión, sin hash de las 1.560 recetas en cada guardado;
  - probar catálogo actualizado, ingredientes, pasos y nutrientes, precio del mismo alimento y otra cuenta;
  - medir en un equipo físico.
- Hecho:
  - el recetario y el catálogo están congelados (`congelaRecetario`, `ponCatalogo`);
  - se reemplazan enteros (`ponRecetario` y `ponCatalogo`) y suben `VER_PUB`, que va en la clave;
  - `grep`: `RECETARIO`, `CATALOGO`, `PA` y `SW` solo se asignan enteros. No encontré ninguna ruta de la interfaz que los cambie en su
    lugar.
- Pruebas:
  - D11a (receta real, cambio en su lugar y reemplazo), FAIL → PASS;
  - D11b (40 guardados sin recalcular; mediana 2 ms y p90 4 ms en Chromium): control;
  - D11c (catálogo actualizado +100 kcal, el mismo alimento cambiado en su lugar, precio $5 → $8, cuentas A y B), FAIL → PASS. En la
    base, Explorar queda en 483 kcal y el cálculo directo da 1;
  - AUD10I.18a exige exactamente una pasada en frío.
- Mutantes: M111a–f. M111b y M111d sobreviven (la clave también lleva la identidad del arreglo nuevo: defensa doble); M111e y M111f
  quitan las dos defensas.
- Estado: CERRADO CON EVIDENCIA en Chromium. Teléfono físico: PENDIENTE EXTERNO.

R22-AUD-12 — P0 BLOQUEO — VERSION_APP Y SERVICE WORKER SIN ROTAR
- Mandato:
  - el HTML (línea 328) y `sw.js` (línea 20) seguían en r12;
  - rotarlos juntos;
  - probar SW-R7 y VER-R12 con el commit anterior REAL y el candidato: en línea y sin red, pestaña antigua abierta, módulo que falta o
    está alterado, recarga y la cuenta conservada;
  - servir aislado, sin desplegar.
- Hecho: los dos pasan a r13 juntos (etapa 1) y otra vez a **r14** (etapa 3), porque el HTML cambió después.
- Prueba: SWR-R22 (37_auditoria11c.mjs), con `aafe390` real y el candidato servidos aislados. SWR.0 y SWR.2–6 van FAIL → PASS;
  SWR.1 es el montaje. VER-R12 sigue.
- Mutante: M112.
- Estado: CERRADO CON EVIDENCIA servido aislado. Despliegue real: no hecho (prohibido).

R22-AUD-13 — P2 — CALIDAD DE LA EVIDENCIA Y CLASIFICACIÓN
- Mandato:
  - reconciliar 12/9 con 13/8;
  - AUD10I.18a con `<=`;
  - la consistencia de costos no es corrección;
  - AUD6C.C2: una negativa con 500 g, unidad válida, composición declarada, mismo precio y tienda, y el motivo maní en CADA ruta;
  - no quitar negativos antiguos y cambiar lo esperado solo con un contrato explícito;
  - ids de equipo fijos en los dos órdenes para M43, M83 y M89, con semillas y primeros fallos conservados;
  - «sin errores de página» es higiene.
- Hecho:
  - 18a exacta;
  - C2d nueva, con C2 intacta;
  - AUD9B.11a, AUD10.B6i y AUD10F.12e con ids fijos en los dos órdenes;
  - `clasifica.mjs` no cuenta la higiene como detección;
  - primeras corridas conservadas (también la primera corrida de mutación);
  - M44v2: `disputaLoteG` no tenía llamadas (revisé referencias dinámicas, pruebas y documentos) y se quitó; dos ayudas de medición
    de las pruebas 35 usan ahora una copia local de la misma cuenta;
  - M91a: la sonda de 10 escenarios de la misma semana da el mismo resultado en el candidato y en el mutante; lo informo como
    equivalente, sin inventar una prueba.
- Reconciliación (`herramientas/conteo_por_id.mjs`):
  - por comprobación: NOT_RUN 12, BLOCKED 9, NO_APLICA 5 y AUSENTE 1;
  - por prueba: NOT_RUN 12, BLOCKED 7, NO_APLICA 4 y AUSENTE 1;
  - con ninguna de esas formas salen 13/8. Registro §18.4, con la lista de los 27 IDs.
- PIDO tu lista por ID de los 13 NOT_RUN y los 8 BLOCKED, para encontrar la comprobación que contamos distinto.
- Estado: CERRADO, salvo la reconciliación.

3. MATRIZ R21 → R22 (registro §18.3)
- Cerrados por R22: R21-05 (por R22-01), 06 y 07 (por R22-02/03), 08 (por R22-04 a 07), 10 (por R22-07), 11 (por R22-08), 13 (por
  R22-09), 14 (por R22-10), 17 (por R22-06 y M54) y 18 (por R22-04/11).
- R21-16 (formulario a medianoche), que dejaste PARCIAL sin un R22 vinculado:
  - pruebas nuevas en el navegador real, AUD11.E16a–e (39_auditoria11e.mjs): clic real, teclado (Enter y Espacio), nuevo dibujo de la
    pantalla con la ventana abierta (visibilitychange), recarga y doble clic;
  - 5/5 PASS en la base y en el candidato, sin cambio de código;
  - el mutante M116 (pregunta apagada) hace fallar 4 de las 5.
- PENDIENTE EXTERNO, sin cambios: R21-02 (política de frescos, revisión profesional) y R21-12 (D1 real).
- CERRADO antes y sin cambios: R21-01, 03, 04, 09 y 15.

4. REGRESIÓN
- Tercera pasada (`regresion_final/tercera_pasada/`, HTML final `0bb3de5f…`, igual al inicio y al final):
  - candidato: PASS 1.844 · FAIL 2 · NOT_RUN 12 · BLOCKED 9 · NO_APLICA 5 · AUSENTE 1. Las 2 FAIL son C01 y C02 de la matriz (el
    calendario 2027 del PR #5, a propósito);
  - pytest: 93 passed y 1 skipped, aparte;
  - ronda14 sobre `aafe390` con las mismas pruebas: 559 PASS y 52 FAIL, que son las negativas de R22 y E.26.2b;
  - por ID contra la segunda pasada: 1.859 iguales, 0 distintas, 0 de PASS a FAIL; 10 pruebas nuevas (A1k, B9f, B10j–B10p y D11c) y
    4 SWR que cambiaron de nombre porque el nombre lleva la versión.
- Segunda pasada (HTML `46a49623…`, conservada): PASS 1.834; 0 de PASS a FAIL contra la primera; contra la tercera pasada de la
  auditoría 10: 1.793 iguales, 0 distintas y 70 nuevas. El contenedor se reinició a mitad; las 4 suites cortadas se corrieron otra vez
  con el mismo HTML y sus logs cortados se conservan.
- Primera pasada (`601964e`, conservada con sus fallos): ahí aparecieron R22-NEW-01 … 04.

5. MUTANTES (`mutacion/resultado_mutacion.txt`)
- Primera corrida, HTML `46a49623…`: 47 mutantes, 37 detectados y 10 sobreviven (`mutacion/resultado_primera_corrida.txt`).
- Corrida final, HTML `0bb3de5f…`: 52 mutantes, **47 detectados y 5 sobreviven**, 0 errores (`mutacion/resultado_mutacion.txt`).
- De los 10 sobrevivientes de la primera:
  - M101c, M110b, M110c y M110d no eran equivalentes: pruebas nuevas A1k, B10j, B10l y B10n. Al escribir la de M110c salió la falla
    real R22-NEW-08;
  - M110a: equivalente en las rutas reales (a lo más un acto por registro); lo detecta el montaje B10o;
  - M109d, M111b y M111d: defensas dobles; M109e, M111e y M111f quitan las dos y se detectan;
  - M91a: la sonda de 10 escenarios da lo mismo en el candidato y en el mutante;
  - M94b: defensa doble; M94c se detecta.
- Nuevos: M109e, M110h, M110i, M110j, M111e y M111f, todos detectados. M44v2 se retiró (se quitó `disputaLoteG`).
- Variación entre corridas en mutantes que siguen detectados: AUD9B.11e frente a M47b (3 de 4 corridas) y AUD10F.12e frente a M89a
  (las variantes con ids fijos también varían: depende del momento). Las pruebas que fijan el orden los detectan siempre. No se
  cambió ninguna de esas pruebas.

6. ERRORES PROPIOS (registro §18.7)
- R22-NEW-01: precios con ids nuevos rechazaban siempre el menú por tienda.
- R22-NEW-02: una unión que conserva una alergia la perdía al recargar.
- R22-NEW-03: la cuarentena se tomaba como un borrado.
- R22-NEW-04: un comentario `//` a mitad de línea en una prueba.
- R22-NEW-05: D11a usaba una receta que pide licuadora.
- R22-NEW-06: E.26.2 y pytest esperaban el contrato anterior.
- R22-NEW-07: la primera D11c no vaciaba `CAT_ID` en la base.
- R22-NEW-08: restaurar en una pestaña con otra pestaña que sincroniza primero perdía la restauración (ya estaba en `aafe390`).
- R22-NEW-09: tras restaurar y volver a borrar, una copia que volvía con un respaldo no quedaba «por revisar».
- R22-NEW-10: escribí que `refrescaFallo` nunca recibía los sellos huérfanos; era falso (por eso M109d sobrevivía).
- R22-NEW-11: errores al escribir pruebas de la etapa 3 (B10l ponía el 500 en la subida equivocada; la primera A1k no distinguía
  M101c; las pruebas nuevas quedaron primero dentro de otra función). Vistos antes de usarlas como evidencia.

Las cuatro primeras las encontró la primera pasada al compararla por ID, aunque los totales se veían bien. La 08 y la 09 salieron
al escribir pruebas para los mutantes que sobrevivían.

7. DECISIONES, RIESGOS Y PENDIENTES EXTERNOS
- Decisiones del propietario:
  - D-R22-01 (NO_COSTEA y menos de 3 g);
  - D-R22-02 (lo de seguridad que vuelve en una copia antigua queda «por revisar»);
  - D-R22-03 (sin espacio, la marca de fallo vive solo en memoria);
  - S-R22-01;
  - y las vigentes D-R21-01 … 07.
- Pendientes externos, sin ejecutar:
  - D1 real;
  - Safari/WebKit y iPhone;
  - Android de gama baja;
  - VoiceOver, TalkBack y NVDA;
  - rendimiento en un teléfono físico;
  - actualización real en Cloudflare;
  - revisión profesional de los frescos.
- No afirmo que se pueda publicar ni doy fecha.

8. LO QUE TE PIDO
1. Reproduce cada R22-AUD en `aafe390` y en el candidato, y ataca mis correcciones con casos que yo no probé:
   - en R22-01: otros verbos, sujetos implícitos y frases con dos acciones;
   - en R22-09 y 10: intercalaciones distintas a las mías.
2. Revisa cada mutante que sobrevive y dime si mi justificación de equivalencia es válida (M91a, M109d, M110a, M111b, M111d y
   M94b). Revisa también las correcciones R22-NEW-08 (sello al restaurar) y R22-NEW-09 (id `~n` de «por revisar»), que son
   posteriores a la segunda pasada.
3. Entrega tu lista por ID de NOT_RUN y BLOCKED (13/8).
4. Da tu opinión técnica sobre D-R22-01 y S-R22-01, sin decidir por el propietario.
5. Formato de cada hallazgo nuevo:
   - ID R23-AUD-xx, prioridad, confirmación (motor / interfaz / inyección), entrada exacta, observado, esperado escrito a mano,
     archivo:línea y qué hacer;
   - con el texto completo, no solo números;
   - estados: ABIERTO, PARCIAL, CERRADO o PENDIENTE EXTERNO.
6. No declares la app terminada porque las pruebas pasen.
