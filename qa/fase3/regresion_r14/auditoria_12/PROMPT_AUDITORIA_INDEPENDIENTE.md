Eres un auditor independiente de «Mi alimentación». Es un planificador chileno de alimentación, recetas, supermercados y presupuesto
familiar, en español de Chile, en CLP y con la zona America/Santiago.

Te entrego el resultado del «MANDATO DE ESTABILIZACIÓN — AUDITORÍA 12» (hallazgos R23-AUD-01 … 12). Verifícalo de forma
independiente: no confíes en mis conclusiones, reprodúcelas. Si algo no lo puedes ejecutar, dilo y no lo cuentes como aprobado.

No pido fusionar, publicar ni desplegar; eso lo decide solo el propietario. Usa solo datos sintéticos. No uses el D1 de producción.
El protocolo de adecuación nutricional y `PROTO_MINIMO_GLOBAL` deben seguir apagados.

1. VERSIONES EXACTAS
- Repositorio: https://github.com/deph-boop/Plataforma-nutricional, rama `qa/fase-3-p0`, PR #4 (BORRADOR, sin fusionar).
- Versión que auditaste la vez anterior («antes»):
  - código `6b12c20`, evidencia `af77c99`;
  - HTML SHA-256 `0bb3de5f3de97aa7da9580ba9ecef21df0fcc396bb2b4938199c1f35dacd51f6`, 1.316.193 bytes;
  - `VERSION_APP` 2026-12-30-r14 y `sw.js` ma-2026-12-30-r14;
  - punto de restauración: rama `respaldo/antes-auditoria12` (= `af77c99`).
- Final («después»):
  - código `961ea72`, sin cambios en `app/` ni `worker/` después de ese commit;
  - HTML SHA-256 `19d1f96197fad801dac1b2f93b6843bacbc787c423feb0d185c2f81f578fc94f`, 1.350.071 bytes (64,4 % de 2 MiB);
  - `VERSION_APP` 2026-12-31-r15 y `sw.js` ma-2026-12-31-r15 (SHA-256 de `sw.js`
    `5308563abc264372a5a45e9b14a79dfea7aa5dfeb44e8306b12f15d67226ee89`);
  - `app/datos/incrustados.js` y `catalogo.json` sin cambios: `node scripts/integridad.mjs --verificar` → ok.
- Evidencia: la punta de la rama `qa/fase-3-p0` (el commit que agrega este archivo).
  - Todo está en `qa/fase3/regresion_r14/auditoria_12/`; el índice es `LEEME.md`.
  - El registro completo es `docs/RONDA14_REGISTRO.md` §19.
- Commits de esta ronda:
  - `9a11330` Bloque A (R23-01/02/03);
  - `d48a1e7` Bloque B (R23-04);
  - `ef94785` Bloque C (R23-05/06/10);
  - `4cfe46a` Bloque D (R23-07/08/09);
  - `961ea72` Bloque E (R23-11/12);
  - `71630bb` cierre 1/2 (R23-NEW-14 en pytest, C5f, las 7 pruebas por los sobrevivientes de mutación y la evidencia);
  - y el cierre 2/2 (rendimiento, documentos y este prompt).
- Lo que no se hizo:
  - no se tocó el PR #5 (calendario 2027): C01 y C02 siguen FAIL a propósito;
  - no se cambiaron tolerancias ni se rebajó la suficiencia por precio;
  - no hay funciones nuevas; «anular consumo» sigue AUSENTE (D-R21-03);
  - no se publicó ni se desplegó nada;
  - el servidor de las pruebas es el `worker/` del repositorio sobre SQLite en memoria. No es D1.

2. ESTADO POR HALLAZGO
Para cada uno: la entrada exacta, lo que se observó antes y después, la causa, archivo:línea (del HTML final), la negativa, el control,
los mutantes, las rutas y el riesgo están en la ficha de §19.2 del registro. Aquí va lo esencial y lo que te pido verificar.

«CERRADO» quiere decir que hay:
- una prueba negativa que falla en `6b12c20` y pasa en el final;
- controles con lo esperado escrito a mano;
- las rutas listadas;
- mutantes que se detectan.
No quiere decir que la app esté terminada.

R23-AUD-01 — P0 — Negación que reconoce un alérgeno ya usado u opcional como ausente — CERRADO (motor y rutas)
- Hecho: la negación solo vale si es FIRME (`negacionFirme`, línea 11388). No vale si la frase o el paso habla de tiempo o condición, de
  algo ya agregado, lo retoma con un pronombre o lo agrega en la frase siguiente. «No hace falta», «No es necesario» y «Es opcional»
  ya no son prohibiciones.
- Pruebas: AUD12.A1a/A1b/A1d (negativas), A1c (controles), A4a/A4b (rutas y Explorar) en `qa/fase3/r14/40_auditoria12a.mjs`. La sonda
  `reproduccion/sondas/r23_01_03.js` tiene las 23 frases del mandato: 8/23 en `aafe390`, 12/23 en `6b12c20`, 23/23 en el final.
- Verifica: otras formas de decir que el alimento ya está («como ya pusiste la leche»), una negación con dos objetos, una frase
  partida en dos pasos.

R23-AUD-02 — P0 — Nombre de receta usado como prueba de ingrediente — CERRADO (motor y rutas)
- Hecho: el nombre del plato ya no cuenta como ingrediente declarado (`lecturaPasos` 11456, `desambiguaPaso` 11051).
- Pruebas: AUD12.A2a/A2b (negativas, con lata, marca y bebida de composición desconocida) y A2c (control con bebida declarada y
  revisada; etiqueta que cambia; bebida vegetal cuya composición declara leche).
- Límite declarado: no hay prueba que pase por el botón de importar receta con este caso; el motor es el mismo.

R23-AUD-03 — P0 — Artículo sin antecedente y choclo cremoso (S-R22-01) — CERRADO (motor y rutas)
- Hecho: «la pasta de choclo» vale solo si está declarada o se formó antes con ese alimento, y nada dice que se compró («tarro», «que
  compraste»). Un producto nombrado en los pasos y no declarado queda sin confirmar. «Agrega» sin objeto también.
- Contrato cambiado: AUD11.A1k, AUD10.A5g c11 y AUD11.A1d. La entrada original queda como negativa; diff en `cambios_pruebas/`.
- Pruebas: AUD12.A3a/A3b/A3d (negativas) y A3c (controles con la pasta formada antes).
- Verifica: procesados regionales («chuchoca», «harina tostada»), el artículo con un demostrativo distinto.

R23-AUD-04 — P0 — Evento anterior gana gramos al cambiar gramosPorUnidad — CERRADO
- Hecho: cada evento en unidades guarda su factor al nacer (`registraConsumo` 3418, `factorEvDe`/`gramosEvento` 3174–3175). Un evento
  antiguo sin factor queda desconocido. La unión (`uneFactorEv` 3180) es conmutativa, asociativa e idempotente.
- Pruebas: AUD12.B1a–B1j en `41_auditoria12b.mjs` (formulario real con recarga, importar con el botón, tres equipos, g/kg/l, incG,
  disputa, varios lotes, datos antiguos).

R23-AUD-05 — P1 — Ventana obsoleta por verificación y reserva — CERRADO
- Hecho: la huella de la decisión (`huellaDecision` 5587) cubre todos los campos que cambian la factibilidad; `pasaMenuASemana` (5610)
  prepara en una caja aislada (`GUARDA_DIFERIDO` 1588).
- Pruebas: AUD12.C5a–C5f en `42_auditoria12c.mjs`. C5f tiene los montos de tu negativa (40.000 / 30.000 / 8.000; compra 2.000 → 5.000;
  total 43.000, exceso 3.000; reserva 10 %: operativo 36.000, exceso 7.000). C5f se escribió al cerrar: FAIL en `6b12c20` (grupo 2/7: los montos calzan con los escritos a mano, pero la ventana vieja igual aplica el menú) y PASS en el final (7/7: rechaza con motivo «datos» y el estado no cambia). C5f no está en las cuentas de la regresión.

R23-AUD-06 — P0 — Marca durable de un fallo nuevo — **PARCIAL**
- Hecho: `sueltaFallo` (1532) limpia de forma CONDICIONAL. Si el sello desaparece mientras borra, repone el registro sin sello y no
  suelta. Lo que no se puede guardar vive en una memoria por cuenta y en la copia de la sesión. Sin ninguna copia, la sección queda
  BLOQUEADA con aviso.
- Pruebas: AUD12.D6a–D6g en `43_auditoria12d.mjs` (barrera real en `removeItem`, tercera pestaña real, dos fallos en una pestaña real
  sin espacio, cuentas, reloj atrás).
- **Lo que sigue abierto** (sonda `reproduccion/sondas/r23_06_ventana_residual.js`): tu intercalación quedó cerrada: en `6b12c20` se soltaba la marca y no quedaba nada guardado; en el final queda el registro de A y A
  dice «fallo». Quedan dos ventanas:
  - W1: B lee la lista de registros después de que A quitó el suyo;
  - W2: B leyó antes y borra los sellos después de que A quitó el sello.

  En las dos versiones, W1 y W2 sueltan la marca y no queda nada guardado, así que una pestaña nueva no ve el fallo de B. No se
  pierden datos guardados: B lo sigue mostrando y lo conserva al recargar. Salidas: `reproduccion/salidas/r23_06_ventana_residual_*.json`.
- Te pido: confirma o refuta esas dos ventanas y dime si Web Locks (con una alternativa segura cuando no exista) o IndexedDB es la
  dirección correcta.

R23-AUD-07 — P1 — Cantidad inválida en Explorar — **PARCIAL**
- Hecho en Explorar: `numPosRec`/`malFormadaRec` (4375–4376); `baseExp` (4383) y `costoExp` (4400) no dan nutrientes ni costo a una
  receta inválida; la tarjeta, la ficha y «Agregar a mis recetas» lo dicen.
- Pruebas: AUD12.F7a–F7e2 en `45_auditoria12f.mjs` (interfaz real y recarga).
- **Abierto (R23-NEW-13):** en Mis recetas el formulario guarda «Porciones» con `n(valor)||1` (−2 queda −2) y `calculaReceta` (2056) usa
  `rec.porciones||1`. Sonda `reproduccion/sondas/r23_NEW13_porciones.js`: con un alimento de 100 kcal y $500, −2 porciones dan **−50 kcal y −$250 por porción**, igual en `6b12c20` y en el final; 0 o vacío
  pasan a 1 porción en silencio. `grep -n "porciones *|| *1"` encuentra 27 líneas (30 apariciones); `calculaReceta` tiene 21 llamadas. No se corrigió en esta ronda.

R23-AUD-08 — P1 — NO_COSTEA y menos de 3 g — CERRADO, sin política nueva
- Hecho: se mantuvo la incertidumbre: total exacto NULL y «≥ mínimo» (`costoExp` 4400–4406). `NO_COSTEA` (4280) queda solo como
  lista para la decisión D-R22-01.
- Recetario real: 562 recetas tienen un ingrediente que antes se omitía; 38 se veían exactas y ahora dicen «≥»; ningún nutriente
  cambia (`reproduccion/salidas/r23_D_dif_recetario.json`). La cifra 112 de la ronda anterior contaba otra cosa (recetas con algo de
  menos de 3 g).
- Pruebas: AUD12.F8a–F8e (incluye stock y el recetario real).

R23-AUD-09 — P1 — Macros parciales como ceros — CERRADO
- Hecho: cada macro se suma por separado (`baseExp` 4383–4390): lo desconocido es «falta», no 0. También en la ficha (`macrosFicha`
  4509), los anillos de Inicio (`valorAnillo` 9376), el informe (`faltaReparto` 6598) y el menú.
- Pruebas: AUD12.F9a–F9j (Explorar real, Mis recetas, Diario de control, Inicio, informe, menú en motor y diálogo real, perfil
  protegido).

R23-AUD-10 — P0 — Restauración sellada antes de persistir — CERRADO en el entorno de prueba
- Hecho: `restauraBorrado` (7821) va en etapas: registro guardado → fuera de «por revisar» guardado → sello guardado
  (`guardaSync` 7661 dice si quedó) → recién entonces se cancela la intención. Si una etapa falla, se deshacen las anteriores, solo
  para ese registro. `reclaveRevisar` (7769) evita perder una entrada por una lápida aún no recibida (R23-NEW-08).
- Pruebas: AUD12.D10a/b (`43`) y E10a–E10f (`44_auditoria12e.mjs`, sincronización real A/A2/B, 500 y 409, cuentas, importación
  repetida).
- Pendiente externo: D1 real; cierre de la app en un teléfono.

R23-AUD-11 — P2 — Conteo, controles débiles y mutantes — CERRADO para el conteo y los refuerzos
- `herramientas/conteo_por_id.mjs` clasifica por comprobación. Sobre la tercera pasada de la auditoría 11 reproduce tus 13 NOT_RUN y
  8 BLOCKED (1.873).
- Refuerzos sin tocar las originales: D8a2, D4a2, D7c (FAIL → PASS), D11a2 y C2e (controles que también pasan en `6b12c20`). B9f y B10m
  llevan un comentario que apunta a las pruebas que sí prueban la carrera y el fallo (AUD12.D6*, E10a).

R23-AUD-12 — P1 — Caché y validación externa — PENDIENTE EXTERNO
- Hecho: HTML (línea 330) y `sw.js` (línea 20) rotados juntos a r15; `integridad.json` regenerado. SW-R7 9/9, VER-R12 6 + 1
  NO_APLICA, SWR-R22 7/7 y SWR-R23 7/7 (con `6b12c20` REAL servido aislado). En `6b12c20` SWR-R23 da 1/7.
- R23-NEW-12: la primera corrida de SWR-R23 se colgó hasta el tope de 600 s sin decir dónde; las 7 siguientes pasaron. Se conserva
  como FAIL. Ahora la prueba escribe una traza por paso. Causa no determinada.

3. REGRESIÓN (registro §19.5)
- Una pasada completa sobre el HTML final, conservada tal cual: `regresion_final/primera_pasada/`. Comandos en `LEEME.md`.
- Por ID (`conteos_por_id.txt`): PASS 1.925 · FAIL 2 (C01 y C02) · NOT_RUN 13 · BLOCKED 8 · NO_APLICA 5 · AUSENTE 1. Total
  1.954 = 1.873 + 81 nuevas.
- Por suite: ronda14 final 692 PASS, 1 NO_APLICA y 0 FAIL; ronda14 sobre `6b12c20` con las mismas pruebas, 631 PASS, 1 NO_APLICA
  y 61 FAIL (solo comprobaciones nuevas o reforzadas).
- Frente a tu tercera pasada de la auditoría 11 (`comparacion_a11_tercera_vs_a12_primera.txt`): matriz y ronda3 … 13 idénticas;
  ronda14 con 605 iguales y 0 de clase distinta. 7 cambiaron solo de texto y siguen en PASS (`comparacion_textos_cambiados.txt`).
- pytest: la primera corrida dio 90 PASS, 3 FAIL y 1 omitida. Fue un error mío, R23-NEW-14: tres pruebas copian solo un bloque del
  HTML y les faltaba `nutDato`, que el Bloque D empezó a usar. Se corrigió en las pruebas, igual que en la auditoría 10
  (`tests/test_db.py:484`), sin cambiar aserciones. Después: 93 PASS y 1 omitida.
- C5f y las 7 pruebas que pidió la mutación (A2d, A2e, B1k, B1l, D6h, D6i, D6j) se escribieron después y se corrieron aparte;
  no están en estas cuentas.

4. MUTANTES (registro §19.6)
- Tres corridas sobre el HTML final, conservadas: mutacion/resultado_mutacion.txt (primera: 84 mutantes, 73 DETECTADO, 11 SOBREVIVE,
  0 ERROR_EJECUCION, 0 NO_APLICA), resultado_mutacion_segunda_corrida.txt y resultado_mutacion_tercera_corrida.txt.
- Seis sobrevivientes no eran equivalentes y recibieron pruebas escritas DESPUÉS de la regresión: M124b (B1l), M124c (B1k), M123d
  (A2d no bastó; A2e), M126b (D6i), M126c (D6h) y M109c (D6j). Revisen que cada prueba mire la regla y no el código.
- Quedan 5 vivos, los mismos de la auditoría 11: M109d, M111b, M111d, M91a y M94b. El alcance de cada equivalencia está en §19.6.
- M126g (combinado) se detecta, pero no prueba nada sobre M126c, porque M126d solo ya se detectaba. Juzguen si sobra.
- En las salidas completas de la segunda y la tercera corrida, clasifica.mjs lista como «ERROR_EJECUCION sin resultado» los mutantes
  que el filtro no corrió. No son errores.

5. RENDIMIENTO Y TAMAÑO (registro §19.7)
- Sonda PX10 de la auditoría 10 sin cambios; base 6b12c20 y final alternadas, 5 corridas de cada una, sin otras pruebas
  (rendimiento/corrida/). La primera corrida se cortó por un reinicio del contenedor y se conserva en
  rendimiento/corrida_interrumpida_reinicio/.
- Ninguna diferencia supera la variación entre corridas de la misma versión. Revisen en especial la cola de «Explorar tras un
  guardado que sí lo afecta» (p95 1.674 → 2.175 ms) y la semana de 4 integrantes (la base fue lenta en sus 3 primeras corridas).
- HTML 1.350.071 bytes (64,38 % de 2 MiB, +33.878 frente a 6b12c20); incrustados.js, catalogo.json y el resto de app/datos/ con el
  mismo sha256. Falta medir en un teléfono físico.

6. ERRORES PROPIOS (registro §19.8)
R23-NEW-01 … 18. Lo principal:
- NEW-01: una regresión propia (AUD10I.18n) que encontró la ronda14 completa, corregida en el código sin tocar la prueba;
- NEW-08: la carrera de NEW-09 con una lápida aún no recibida, corregida;
- NEW-12: el cuelgue de SWR-R23, sin causa;
- NEW-13: porciones en Mis recetas, abierto.
- NEW-14: tres pruebas de pytest sin `nutDato`; la regresión lo encontró y se corrigió en las pruebas, sin cambiar aserciones.
- NEW-15 a NEW-18: A2d no bastó para M123d (se agregó A2e); el combinado M126g no informa nada; D6h tuvo un error de sintaxis en su primera versión; una hora no medida en un encabezado de la mutación, corregida antes de usarla.
El resto son errores de montaje de pruebas nuevas, todos vistos antes de usarlas como evidencia y con su primera corrida conservada.

7. DECISIONES, RIESGOS Y PENDIENTES EXTERNOS
- Decisiones del propietario:
  - D-R22-01: NO_COSTEA y menos de 3 g; ahora NULL y «≥»;
  - D-R22-02: copia antigua «por revisar»;
  - D-R22-03: sin espacio; falta la política, y también afecta a R23-AUD-06;
  - D-R21-03: anular consumo, AUSENTE;
  - revisión profesional de los frescos.
- Pendientes externos, sin ejecutar:
  - D1 de prueba;
  - Safari/iOS y Android de gama baja;
  - VoiceOver, TalkBack y NVDA;
  - zoom físico;
  - el ciclo real de actualización en el dominio;
  - rendimiento en un teléfono.
- Como R23-AUD-06 y R23-AUD-07 siguen PARCIAL, no pedí permiso para preparar la validación manual (§7 de tu mandato). No doy
  porcentaje de preparación ni fecha.

8. LO QUE TE PIDO
1. Reproduce cada R23-AUD en `6b12c20` y en el final, y ataca mis correcciones con casos que yo no probé:
   - en R23-01/02/03: otras formas de referirse a algo ya agregado, procesados regionales, recetas importadas;
   - en R23-05: un dato de la decisión que no esté en la huella;
   - en R23-06 y R23-10: intercalaciones distintas a las mías, en especial las dos ventanas residuales de R23-06;
   - en R23-07/08/09: otras pantallas que todavía usen «‖ 1» o «‖ 0» para cantidades, porciones o macros.
2. Revisa los mutantes que sobreviven y mi descripción de su alcance (§19.6).
3. Confirma el conteo por ID de la regresión nueva.
4. Da tu opinión técnica sobre D-R22-01 y D-R22-03, sin decidir por el propietario.
5. Formato de cada hallazgo nuevo:
   - ID R24-AUD-xx, prioridad, confirmación (motor / interfaz / inyección), entrada exacta, observado, esperado escrito a mano,
     archivo:línea y qué hacer;
   - con el texto completo, no solo números;
   - estados: ABIERTO, PARCIAL, CERRADO o PENDIENTE EXTERNO.
6. No declares la app terminada porque las pruebas pasen.
