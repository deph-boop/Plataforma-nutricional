# Registro de trabajo · 12.ª ronda (estabilización profunda)

Bitácora REANUDABLE: si la sesión se corta, se sigue desde «Siguiente paso exacto». Datos sintéticos; nada publicado.

- Rama: `qa/fase-3-p0` · PR #4 (borrador, sin fusionar) · PR #5 sin tocar.
- Base auditada: código `4bcb714`, evidencia `a57138e`; HTML SHA-256 `f21ca98116df32a62588a5b63f056f96ef6d2427fc92b45f6925ee7d86d48a5e` (931.705 bytes), verificado.
- Copia inmutable de la base para las pruebas «antes»: carpeta temporal `antes4bc/` (solo lectura, SHA verificado). Se ejecuta con
  `--app=<antes4bc>/app --worker=<antes4bc>/worker/index.js`.
- Arnés: `qa/fase3/ronda12.mjs` (copia de `ronda11.mjs`, grupos en `qa/fase3/r12/`).

## Estado por bloque

| Bloque | Hallazgo | Estado | Commit |
|---|---|---|---|
| A | R11-01 factibilidad con desembolso real | corregido y probado (FIN-R12 21/21; en 4bcb714 8/21) | f39e2b0 |
| B | R11-02/R11-06 evidencia de revisión de etiquetas | corregido y probado (ETQ-R12 28/28; en 4bcb714 11/28) | 041b293 |
| C | R11-03 privacidad global de la interfaz | corregido y probado (PRI-R12 22/22; en 4bcb714 10/22) | 8e40810 |
| D | R11-04 cambios pendientes con fallos de almacenamiento + R12-NEW-01 | corregido y probado (PEN-R12 21/21; en 4bcb714 9/21) | 12e054c |
| E | R11-05 reconciliación compras/pagos/inventario + R12-NEW-02 | corregido y probado (COM-R12 12/12; en 4bcb714 3/12) | a4a2173 |
| F | R11-07 pisoEstricto: ramas de rechazo | corregido y probado (PLA-R12 18/18; en 4bcb714 7/18) | 2b4e7b1 |
| H | R11-08 versiones antiguas / SW | probado con el cliente REAL 4bcb714 (VER-R12 6/6 + 1 NO_APLICA); decisión H.2: no subir el protocolo (pendiente del propietario) | 3773889 |
| I | R11-09 / R11-10 + R12-NEW-03 (P0, regresión de E) + R12-NEW-06 (P2) | corregido y probado (ELI-R12 7/7, en 4bcb714 3/7; ESQ-R8 ×3) | 3773889 |
| G | simulaciones (22 perfiles) + R12-NEW-05 (P2) | SIM-R12 22/22 (en 4bcb714 0/22: r5 ausente en todos, r4 en G18 y G22) | f4b1100 |
| J | auditoría interna: R12-NEW-04 (P1, regresión de E) y R12-NEW-05 | corregidos y probados (COM-R12 13/13) | f4b1100 |
| M | regresión completa: 1.ª pasada en f4b1100 encontró 7 FAIL en ronda8 y 5 en pytest; R12-NEW-07 (P2, regresión de B) | corregido; 2.ª pasada sobre b6b7aa2 sin FAIL salvo C01/C02 (calendario 2027); pytest 93 + 1 | b6b7aa2 + (este commit) |
| K/L/O | tamaño, mutaciones, evidencia y docs §18 | hechos (§18.4, §18.7; evidencia en `qa/fase3/regresion_r12/`) | (este commit) |
| P/Q | cierre, comentario en el PR, resumen y prompt de auditoría | en curso | |

## Bloque A · R11-01 (P0)

- Causa raíz: `finalizaPlan` entregaba a `F3.finanzasAlternativa` la caja PROPORCIONAL (`cajaSemana`: precio × gramos usados,
  menos despensa) en vez de la compra en envases completos (lista de Compras). El segundo intento de `pisoEstricto` y la
  elección final (`noAbarata`) también comparaban la caja proporcional.
- Solución: `cotizaPlan(plan)` (contrato único; separa consumo, caja, desembolso y desembolsoSinPrecio; no modifica `S`);
  `anotaCaja`, `finalizaPlan`, el segundo intento y `noAbarata` lo usan.
- Pruebas: `qa/fase3/r12/01_finanzas.mjs` (FIN-R12): A1 catálogo real (perfil P01: antes «dentro» con 32.444 y compra 59.122;
  después «excede» 18.473 = 59.122 − 40.649), A2 (+ reserva 10 %), A3, A4, A5 (+ lote vencido), A6, A7 (+ control sin límite), A8
  (mes, mes faltante, cruces dic/ene y ene/feb), A9, A10, control de no modificación, planificador real, recarga.
- Mutación: entregar otra vez la caja proporcional → FIN-R12 6/21 (detectada).
- Prueba histórica modificada: `qa/fase3/r11/04_dinero.mjs` (R10-09 planificador): el esperado usaba `r.caja` (proporcional) =
  el error R11-01; ahora usa la compra pendiente de la lista de Compras del plan entregado. En 4bcb714 la prueba falla (18/19), después pasa (19/19).

## Bloque B · R11-02 / R11-06 (P0)

- Causa raíz R11-02: una revisión SIN presentación anotada (envase sin tamaño o sin unidad) se aceptaba frente a cualquier
  presentación; `fichaSeguridad` rellenaba el tamaño con `gramosPorUnidad` y trataba g = ml; la unión de sincronización aceptaba
  revisiones de presentaciones distintas.
- Causa raíz R11-06: «envasado» dependía de tener código de barras o URL; un producto procesado escrito a mano (salsa, «en cubos»,
  categoría Abarrotes, marca declarada) se trataba como alimento fresco y no pedía su etiqueta.
- Solución: contrato único `evidenciaRevision(a)` → `{valida, motivo}` (procedencia, huella de composición exacta o normalizada
  con sello intacto, sin conflicto vivo, mismo código/referencia, y para envasados una presentación revisada {cant, u ∈ g/ml/un}
  igual a la actual). `etiquetaVigente` lo usa. `presentacionDe` / `mismaPresentacion` (no se supone g). `esEnvasado` +
  `procesadoManual` (palabras de proceso, marca, categoría procesada; lo «personal» —recetas propias— no). Ventana nueva
  `modalRevisaEtiqueta` (pide tamaño y unidad si el alimento no los tiene). `selloRevision`: una huella exacta alterada no se
  rescata con la normalizada (lo detectó la prueba histórica ETQ-R9 caso 6).
- Pruebas: `qa/fase3/r12/02_etiquetas.mjs` (ETQ-R12, 28 comprobaciones: 3 controles positivos, 20 negativos, frescos, 3 de rutas, UI).
- Mutaciones: quitar la exigencia de presentación → ETQ-R12 18/28; «sin código = no envasado» → 26/28 (ambas detectadas).
- Pruebas históricas modificadas (justificadas en comentarios):
  - `r11/02_etiquetas.mjs`: el control esperaba «compatible» para una revisión sin envase frente a un producto sin tamaño (= el
    error R11-02); ahora espera NO compatible y agrega un control positivo con 500 g revisados.
  - `r9/03_rutas.mjs`: bebida de 1 L publicada en ml: el alimento de prueba ahora dice `unidadMedida:"ml"` (antes g y ml se confundían).
  - `r9/02_etiquetas.mjs`: la galleta de prueba anota su envase (200 g); el clic real espera `#re-si` (ventana nueva) además de `#cf-si`.
  - `r10/01_union.mjs`: «Zapallo QA10 en cubos» → «Zapallo QA10» (la prueba es de unión de campos; «en cubos» ahora es procesado).
- Regresión del bloque: ETQ-R11 18/18, ETQ-R10 12/12, MEZ-R10 30/30, ETQ-R9 17/17, RUT-R9 7/7.

## Bloque C · R11-03 (P0)

- Causa raíz: la autorización se revisaba solo al pintar `#vista` (`render`). `iniciar` abría la bienvenida aunque la sesión
  hubiera quedado bloqueada; `bloqueaPestana` cerraba solo `#modal`; la verificación de sesión fijaba el bloqueo sin cerrar
  nada; `cambiaDueno` no cerraba ventanas de la cuenta anterior; exportar, crear código y conectar con código seguían después
  de un `await` aunque la cuenta hubiera cambiado; `CUENTA` (nombre de usuario) quedaba con la cuenta anterior; un aviso diferido
  se abría sobre la pantalla bloqueada.
- Solución (una sola regla, sin motor paralelo): `accesoCerrado()`, `ocultaPrivado()` (cierra bienvenida, ventanas y textos
  exportados), `ponBloqueo()` (bloqueo + `CUENTA_GEN++` + ocultar), `bienvenidaSiFalta()` (solo con sesión confirmada; se vuelve a
  ofrecer al recuperar la sesión). `abreModal`, `avisa`, `confirma` (además no ejecuta una confirmación de otra cuenta),
  `pideNumero`, `compartirTexto` (no copia si cambió la cuenta), `modalSync`, `abreBienvenida`, exportar respaldo/CSV, crear y
  conectar código revisan `accesoCerrado`/`mismaCuenta`. `verificaSesion` fija `CUENTA` de la sesión confirmada; `cargaCuenta`
  ignora respuestas antiguas.
- Pruebas: `qa/fase3/r12/03_privacidad.mjs` (PRI-R12, 22): DOM completo (outerHTML con atributos), valores de controles, título,
  lo mostrado un instante, almacenamiento fuera de A, descargas simuladas y portapapeles. Los 20 escenarios de C.3 + 2 controles
  positivos (bienvenida con sesión confirmada; exportación sin cambio). Nota: con la pestaña BLOQUEADA el propietario activo
  sigue siendo A (diseño de la 11.ª ronda, R10-07): sus datos quedan en memoria y en su espacio sin mostrarse.
- Regresión del bloque: CTA-R11 19/19, COL-R11 9/9, SES-R10 4/4, COL-R10 16/16, IMP-R10 3/3, TAB-R9 20/20, CTA-R9 11/11.
- Mutaciones (copias aisladas): C1 (bienvenida sin la regla) → PRI-R12 17/22; C2 (sin `ocultaPrivado` en `cambiaDueno`/`ponBloqueo`)
  → 19/22. Ambas detectadas.

## Bloque D · R11-04 (P0) + R12-NEW-01 (P0, encontrado en esta ronda)

- Causa raíz R11-04: si escribir en el almacenamiento del teléfono fallaba, el cambio quedaba solo en memoria del propietario
  activo; al cambiar de cuenta (o cerrar sesión) la memoria se reemplazaba y el cambio se perdía en silencio; los avisos de
  «Listo/Guardado» aparecían igual; las claves que se estaban escribiendo en ese momento no entraban en `guardaPendienteYa`.
- Solución: `RETENIDOS[dueño][sección] = {v, base, t}` (copia en sessionStorage «ma_8_retenidos», que sobrevive a una recarga de
  la misma pestaña), `retiene`/`sueltaRetenido` desde `escribeLocal`, `reintentaRetenidos` cada 5 s (para otro propietario escribe
  en SU espacio con `ALM.set(k, v, d)` y marca su sincronización pendiente), `recuperaRetenidos` al volver a esa cuenta (unión de
  tres vías con lo guardado), `EN_CURSO` para que `guardaPendienteYa` también escriba lo que estaba en curso, `#estado` «⚠ Cambios
  sin guardar», y `avisa` cambia un mensaje de éxito por «⚠ No quedó guardado…» si la escritura falló.
- R12-NEW-01 (P0, pérdida de dinero entre equipos): `combinaSync` deja `SYNC.est[k]` con lo combinado ANTES de aplicarlo; si la
  aplicación fallaba por almacenamiento, la siguiente sincronización tomaba los registros remotos que no llegaron como «borrados
  aquí» y subía el borrado: un gasto creado en otro equipo desaparecía de la cuenta. Solución: foto de `SYNC` por sección
  (`fotoSyncK`) al inicio de cada sección y `restauraFotoSync(k)` si la aplicación falla. Prueba: «fallo ANTES de aplicar» en PEN-R12.
- Pruebas: `qa/fase3/r12/04_pendientes.mjs` (PEN-R12, 21): cuota agotada, recuperación, una y varias secciones, preferencias,
  compromisos, inventario, boleta + recarga brusca, cambio de cuenta (control), cierre de sesión con fallo, dos pestañas, fallos
  parciales, metadatos del propietario, estado de sesión, cola de borrados, sincronización (fallo antes/después de aplicar, 409, 500).
- Antes (4bcb714): 9/21. Después: 21/21. Mutaciones: D1 (sin `retiene`) 10/21; D2 (sin `restauraFotoSync`) 20/21. Ambas detectadas.
- Regresión: FIN-R12 21/21, ETQ-R12 28/28, PRI-R12 22/22, ronda11 completa (CTA 19/19, ETQ 18/18, COL 9/9, DIN 19/19), ronda10 completa (MEZ 30/30, ETQ 12/12, SES 4/4, COL 16/16, DIN 6/6, IMP 3/3).
- Límite: si el navegador se cierra con el almacenamiento lleno, sessionStorage también se pierde; el aviso lo dice.

## Bloque E · R11-05 (P1) + R12-NEW-02 (P1, encontrado en esta ronda)

- Causa raíz R11-05: importar un respaldo reemplazaba `compras` y `despensa` con lo del respaldo, sin mirar lo que ya había
  pasado aquí: la marca «comprado» de una compra que después se desmarcó (compromiso anulado) volvía, el lote de esa compra
  volvía al inventario, un lote consumido volvía lleno, y `finanzasSemana` contaba la marca revivida como compra «antigua»
  sin pago (cobraba el producto otra vez). Lo mismo al recuperar el respaldo interno de sincronización.
- R12-NEW-02 (P1): con un compromiso ELIMINADO aquí (lápida) la importación lo revivía junto con su marca, su lote y su monto.
- Solución: una sola regla, `reconciliaCompras(antes, eliminados)`:
  - compromisos eliminados aquí cuentan como anulados;
  - el lote de una compra anulada no vuelve (salvo que lo use otra compra abierta);
  - un lote que este equipo conocía y ya no está, no revive;
  - un lote en los dos lados queda con lo MÁS consumido (`masConsumido`);
  - una marca con compra abierta: decide el equipo que la conocía; con la última compra anulada, la marca no vuelve.
  - Se usa al importar (con lo de antes y la cola de eliminados) y al recuperar el respaldo interno.
  - `reconciliaComprasLocal()` aplica la MISMA regla, sin «antes», a lo que llega por sincronización, a lo que dejó guardado
    una versión anterior de la app en este navegador (al abrir), al cambiar de cuenta y a lo que escribe otra pestaña (que
    puede tener la versión anterior abierta). Solo guarda si algo cambió.
  - `finanzasSemana` (y el vínculo de pagos): una marca cuyas compras están TODAS anuladas ya no es «compra antigua sin pago».
- Pruebas: `qa/fase3/r12/05_compras.mjs` (COM-R12, 12 comprobaciones) con la receta REAL del recetario (Carbonada, con arroz),
  la lista real de Compras, el botón real «comprado», el export/import reales (#exportar, #archivo-import, #cf-si) y el
  servidor del repositorio sobre SQLite en memoria para los casos con dos o tres equipos.
- Nota de prueba: los precios de referencia del supermercado llegan en segundo plano (`precioOnlineLuego` tras `traeRecetas`);
  la prueba espera a que terminen ANTES de medir (si no, el total pendiente cambia entre dos lecturas por precios, no por la
  regla). No es una tolerancia: la igualdad sigue siendo exacta.
- Pruebas históricas modificadas (con justificación, sin cambiar lo que comprueban):
  - `qa/fase3/ronda7.mjs` (ALE-R7 R6-04 control, R6-05; HOG-R7 R6-30 A) y `qa/fase3/ronda6.mjs` (ALE-R6 R5-05 ×2):
    armaban a mano una revisión de etiqueta SIN la presentación revisada; desde el bloque B (R11-02) una revisión sin
    presentación no vale para un envasado (es lo que pide el propietario). Ahora la revisión se crea como el botón real
    (`revisionEtiqueta`, con el envase anotado) y, en la interfaz, se completa el formulario `#re-si`. Pasan también en 4bcb714
    (ALE-R7 14/14, HOG-R7 5/5, ALE-R6 5/5): el ajuste no debilita la prueba.
- Resultados (COM-R12, 12 comprobaciones):
  - 4bcb714: 3/12 (FAIL). Después: 12/12 (PASS).
  - Mutaciones (copias aisladas):
    - E1 (sin reconciliar al importar): 3/9 (versión de 9 comprobaciones), detectada.
    - E3 (sin la cola de eliminados): 8/9, detectada.
    - E4 (sin reconciliar al sincronizar): COM 11/12, detectada.
    - E5 (`reconciliaComprasLocal` no hace nada): COM 10/12 y VER H.4 falla, detectada.
    - E6 (sin reconciliar lo de otra pestaña): COM 12/12, VER 6/6, **sobrevive**: toda versión que comparte el almacenamiento
      (prefijo `ma_8/`, desde la 8.ª ronda) pasa a SOLO LECTURA al ver datos de una versión más nueva (comprobado en H.5),
      así que ninguna pestaña antigua puede escribir la marca. Se deja como defensa de respaldo; mutante equivalente, no detectada.
    - E2 (regla «compra antigua» de `finanzasSemana` como en 4bcb714): COM 12/12, **sobrevive**. Con las capas de
      reconciliación (importar, sincronizar, abrir, cambiar de cuenta, otra pestaña) ningún estado alcanzable deja una marca
      con todas sus compras anuladas, así que esa regla queda como defensa de respaldo. Se informa como mutante equivalente;
      no se cuenta como detectada.
- Regresión tras el bloque E:
  - ronda12: FIN 21/21, PEN 21/21, ETQ 28/28, PRI 22/22.
  - ronda11 65/65; ronda10 71/71; ronda5: 53 PASS, 1 NOT_RUN (D1 real), 1 BLOCKED (lector de pantalla).
  - ronda7 y ronda6: los 6 fallos eran pruebas con revisiones sin presentación (ver arriba). Ajustadas: ALE-R7 14/14,
    HOG-R7 5/5, ALE-R6 5/5, iguales en 4bcb714.

## Bloque F · R11-07 (P1): segundo intento del planificador (`pisoEstricto`)

- Causa raíz: el segundo intento («semana con presión de precio, pero sin bajar cobertura») se aceptaba con lo que el propio
  candidato decía de sí mismo: `resumen.porDia` (cobertura), `seguroPlan` y el costo. No se volvía a mirar el plan:
  - un candidato con una comida o un día menos, con porciones inválidas o con la porción de un menor recortada podía pasar
    si su resumen decía lo correcto;
  - el presupuesto (después de pagos y compromisos) no se anotaba;
  - `noAbarata` y la comparación usaban el costo informado por el candidato.
- Solución: `verificaCandidato(cand, base)`, en `app/Mi alimentacion v1.4.html` (función junto a `planificaSemana`). Recalcula
  desde el plan, sin usar el resumen del candidato:
  - recetas que existen;
  - seguridad con `compatibilidad` (restricciones de TODOS los integrantes);
  - cada comida que tenía la semana sin presión sigue llena (días y comidas);
  - `porcionValida` > 0 en porciones y ajustes;
  - `repartoComida` sin faltante para ningún protegido;
  - cobertura con `calculaReceta` × `partePersona`, con las MISMAS tolerancias (2 pp kcal, 1 pp proteína por día; promedio
    semanal sin bajar, EPS 1e-4). Las tolerancias no cambiaron.
- Aceptación: solo si TODO eso da sí **y** el desembolso real (`cotizaPlan`: lo que falta comprar, con lo reservado apartado)
  es menor y no tiene más precios desconocidos. El estado del presupuesto después de pagos y compromisos se anota con el
  mismo motor (`F3.finanzasAlternativa`); no hay un motor paralelo: `finalizaPlan` sigue decidiendo «dentro/excede».
- `resumen.segundoIntento` informa cada comprobación por separado (seguridad, cobertura, coberturaResumen,
  coberturaRecalculada, comidas, porciones, protegidos, costoReal, presupuesto, motivos, desembolso de los dos).
- Pruebas: `qa/fase3/r12/06_planificador.mjs` (PLA-R12). Se envuelve `planificaSemanaBase` para entregar en el segundo
  intento un candidato construido con un solo defecto. El candidato siempre MIENTE en su resumen (dice costar $1 y conserva
  la cobertura de la semana sin presión), así que solo una verificación independiente lo puede rechazar. Escenarios:
  - F.0a y F.0b: controles positivos (sin y con un integrante de 9 años) que deben aceptarse.
  - F.1 alergia de un integrante.
  - F.2 cobertura al 70 %.
  - F.3 cuesta más.
  - F.4 excede el presupuesto.
  - F.5 ingrediente sin precio.
  - F.6 porción −1.
  - F.7 omite una comida; F.7b la omite y compensa en otra comida del mismo día (solo «comidas» lo detecta).
  - F.8 omite el domingo.
  - F.9 stock reservado reutilizado; F.9b es su control sin reserva.
  - F.10 receta eliminada.
  - F.11 porciones de un menor recortadas.
  - F.12 `noAbarata` con el desembolso real.
- Prueba ajustada dentro de la ronda (no es histórica): los controles F.0a y F.0b se separaron en comportamiento (se acepta
  un candidato correcto: debe pasar en 4bcb714 y en la rama) e informe (las comprobaciones nuevas, que solo existen tras el
  arreglo). F.3 lee el desembolso como `desembolso` o `caja` (en 4bcb714 el mismo número se llamaba `caja`); la comparación
  no cambió.
- Resultados PLA-R12 (18 comprobaciones):
  - 4bcb714: 7/18. Pasan F.0a, F.0b, F.1, F.3, F.9, F.9b y F.10. Fallan F.2, F.4–F.8, F.7b, F.11, F.12 y los 2 informes.
    En 4bcb714 F.7b ACEPTA la semana sin desayuno del lunes.
  - Después: 18/18.
- Mutaciones (copias aisladas):
  - F1, aceptar como en 4bcb714 (solo el resumen del candidato): 12/17 (versión de 17 comprobaciones, antes de F.7b), detectada.
  - F2, sin la comprobación de comidas: primero 17/17, **sobrevivió** (F.7 y F.8 los rechazaba la cobertura recalculada).
    Se agregó F.7b (omite y compensa); con ella F2 da 17/18, detectada.
  - F3, sin la porción de protegidos: 16/17 (versión de 17), detectada.
  - F4, sin cobertura recalculada: 16/17 (versión de 17), detectada.
- Regresión tras el bloque F:
  - DIN-R11 19/19, DIN-R10 6/6, FIN-R12 21/21, PLA-R7 4/4.
  - Matriz de 34 casos: 26 PASS, 2 FAIL, 5 NOT_RUN, 1 BLOCKED. La evidencia guardada tenía 25 PASS y 3 FAIL: P02 pasó a PASS.
    C01 y C02 (calendario de enero de 2027) fallan igual que antes: el calendario 2027 no está en esta rama y el mandato
    prohíbe agregarlo en esta ronda.

## Bloque H · R11-08 (versiones antiguas, caché y service worker)

- Método: el «equipo antiguo» corre el código REAL del commit auditado 4bcb714 (sacado con `git archive`, servido en
  `/__v/4bcb714/` en el mismo origen), contra el mismo servidor del repositorio (worker/index.js sobre SQLite en memoria).
  No es una simulación con banderas: es la versión anterior completa. Grupo `VER-R12` (`qa/fase3/r12/08_versiones.mjs`).
- Escenarios del mandato y dónde se prueban:

| Escenario | Prueba | Resultado |
|---|---|---|
| cliente antiguo con datos válidos | VER-R12 H.1 | PASS |
| revisión de etiqueta sin procedencia desde un cliente antiguo | ETQ-R12 (bloque B) y ETQ-R11: se rechaza (fail-closed) | PASS (ETQ-R12 28/28, ETQ-R11 18/18) |
| cliente antiguo con finanzas desactualizadas | VER-R12 H.4 | PASS |
| cliente nuevo recibe del antiguo | VER-R12 H.1, H.4 | PASS |
| cliente antiguo sobrescribe un dato corregido | VER-R12 H.3 | PASS |
| pestaña antigua abierta | VER-R12 H.5 (pestaña 4bcb714 en el mismo navegador) | PASS |
| antiguo vuelve a conectarse tras estar sin conexión | VER-R12 H.2, H.3 | PASS |
| antiguo sincroniza tras cambio de propietario | PRI-R12 / CTA-R11 (aislamiento por cuenta, mismo motor; no con el cliente 4bcb714) | PASS (PRI-R12 22/22, CTA-R11 19/19) |
| actualización parcial · módulo corrupto · módulo ausente · caché antigua + HTML nuevo | ESQ-R8 (`qa/fase3/r8/13_esquemas.mjs`) y SW-R7 | PASS (ESQ-R8 ×3: 11 + 1 NO_APLICA; SW-R7 9/9) |
| HTML antiguo + módulo nuevo | `app/datos/incrustados.js` es idéntico en 4bcb714 y en la rama (misma huella) | NO_APLICA |

### H.2 · ¿Hace falta una versión mínima del protocolo para escribir?

- Decisión: **NO subir `PROTO_SYNC` (8) ni el mínimo de la cuenta en esta ronda.**
- Motivos (verificados con las pruebas de arriba):
  1. Lo que un cliente antiguo puede ENVIAR ya no daña al nuevo: una revisión de etiqueta sin procedencia o sin presentación
     no aprueba nada (fail-closed, bloque B); una marca de compra revivida o un lote de una compra anulada se corrige al
     recibirlo (`reconciliaComprasLocal`, bloque E); las finanzas se calculan en cada equipo desde los registros (pagos,
     compromisos con id permanente), no se copian totales.
  2. Subir el mínimo hace que el servidor rechace (426) TODA escritura de un equipo antiguo: sus cambios quedan en ese
     teléfono hasta que se actualice. Es más seguro para los datos ya corregidos, pero corta la sincronización de quien no
     actualiza; el mandato pide «no aumentar el protocolo automáticamente».
  3. El mínimo vive en la base de datos de producción de cada cuenta (`sync2_proto.minimo`): cambiarlo es modificar producción,
     que es un punto de detención del mandato.
- Lo que NO se puede resolver desde aquí: un teléfono con la versión antigua que no vuelve a conectarse sigue mostrando y
  calculando con SU código (por ejemplo, mostrará como comprado algo que otro equipo anuló, hasta que se actualice). Nadie
  puede cambiar a distancia un código que no se descarga. Mitigaciones existentes: el service worker se actualiza al volver
  la conexión (SW-R7), el aviso de versión antigua (`[data-version-antigua]`, 8.ª ronda) y el rechazo 426 si el propietario
  decide subir el mínimo.
- **Decisión pendiente del propietario:** si quiere obligar a actualizar (subir el mínimo de protocolo de su cuenta en
  producción). No se hizo.

## R12-NEW-03 (P0) · regresión introducida en esta ronda por el bloque E (a4a2173) y corregida

- Cómo apareció: al repetir la regresión histórica, ESQ-R8 («R7-24 B-C: la migración se corta a mitad y se recarga dos
  veces») pasó de PASS a FAIL. El lote de la despensa de la versión antigua desaparecía (`lote: null`). En 4bcb714 pasa.
  Con `reconciliaComprasLocal` desactivada en una copia, pasa: la causa era el arreglo del bloque E. No se había corrido
  ronda8 después de E (sí ronda5, 6, 7, 10 y 11).
- Causa raíz: al abrir con una migración cortada, la app arranca con las secciones de fábrica (despensa vacía).
  `reconciliaComprasLocal()` normalizaba `aDespensa` (ausente → `{}`), lo tomaba como un cambio y **guardaba la despensa
  vacía** en el espacio nuevo; la migración reintentada ya no traía el lote antiguo. Pérdida de inventario.
- Solución (`parche_e4`):
  - `reconciliaComprasLocal` no hace nada con una migración cortada (`ESQUEMA_ERROR`), en solo lectura, ni sobre secciones
    que el equipo aún no tiene (`SIN_DATOS_PROPIOS` con compras y despensa);
  - compara lo que la regla puede cambiar ya normalizado (completar un campo ausente no es un cambio).
- Pruebas: ESQ-R8 ×3 (ver tabla). Mutación E7 (sin la guarda): ESQ-R8 debe volver a fallar.
- Lección: la regresión histórica COMPLETA (bloque M) se corre antes de cerrar, no solo las rondas «cercanas».

## Bloque I · R11-09 / R11-10

### I.1 · la app no arranca a medias sin el módulo de datos

- `qa/fase3/r8/13_esquemas.mjs` tiene ahora una comprobación EXPLÍCITA aparte («R11-09 · sin el módulo indispensable…»). Exige:
  - el módulo no está en caché (`enCache: false`) ni en la red (`porRed: false`);
  - la app no arrancó (`appArranco: false`), queda bloqueada con aviso recuperable (`bloqueado`, `aviso: true`);
  - los datos guardados quedan intactos y con las mismas identidades;
  - al volver la conexión, la app arranca sin error.
- Justificación del cambio en una prueba histórica: no cambia ninguna comprobación existente; agrega una que antes estaba
  implícita (en la 11.ª ronda una primera pasada mostró `aviso: false` / `appArranco: true` porque el módulo llegaba por red).

### I.2 · «Eliminados por revisar» mostraba solo los 20 más recientes

- Causa raíz: `slice(-20)` en `modalSync`: del 21.º hacia atrás no se podían ver ni restaurar (lo guardado sí estaba).
- Solución (`parche_i`):
  - la lista se muestra de 20 en 20 (`BORR_VER`), los más recientes primero, con «Mostrando X de N» (aria-live), «Ver N más»
    y «Ver todos (N)»;
  - lista con `role="list"` / `listitem`; el foco pasa al primero de los nuevos;
  - cada «Restaurar» tiene un nombre accesible con lo que restaura;
  - no se recorta nada de lo guardado.
- R12-NEW-06 (P2), hallazgo al probar con teclado (`parche_i2`): la trampa de foco de las ventanas (`keydown` Tab) mandaba el foco al PRIMER
  control cuando el foco estaba dentro de la ventana en un elemento no recorrible (la fila enfocada). Ahora, si el foco está
  dentro, el navegador pasa al siguiente control. Afecta a todas las ventanas (mejora; ver regresión).
- Pruebas: `qa/fase3/r12/07_eliminados.mjs` (ELI-R12, 7):
  - 0, 1, 20, 21 y 301 registros;
  - restaurar uno antiguo y recargar;
  - teclado con 45 registros.
- Resultados:
  - ELI-R12: 4bcb714 3/7; después 7/7. Mutaciones: I1 («Ver más» sin efecto) 4/7 e I2m (trampa de foco como antes) 6/7, ambas detectadas.
  - ESQ-R8 (con la comprobación I.1): 4bcb714 11/12 + 1 NO_APLICA; después, tres corridas seguidas: 11/12 + 1 NO_APLICA cada una.
  - R12-NEW-03:
    - E7 (sin la guarda, con la comparación normalizada): ESQ-R8 pasa.
    - E8 (con la guarda, sin la comparación normalizada): ESQ-R8 pasa.
    - E9 (sin las dos, = a4a2173): ESQ-R8 10/12, falla.
    - Conclusión: son dos defensas independientes y cada una basta.
  - Después de los cambios de I: COM-R12 12/12, VER-R12 6/6 + 1 NO_APLICA.

## Bloque G · simulación de perfiles sintéticos (SIM-R12)

- Archivo: `qa/fase3/r12/09_perfiles.mjs`. Son datos de QA, no una función nueva. Las metas son fixtures de software, no
  recomendaciones médicas.
- 22 perfiles: G01–G20, G21 (combinado) y G22 (presupuesto sin anotar, agregado en la auditoría J).
- Para cada perfil se arma la semana con el planificador REAL (catálogo completo) y se aplica como el botón «Armar semana».
- Se revisan nueve puntos:
  - r1 restricciones: la compatibilidad de la app y un barrido INDEPENDIENTE de nombres de ingredientes;
  - r2 recetas elegibles;
  - r3 lista ↔ plan (mismos ingredientes);
  - r4 presupuesto: el estado se recalcula en la prueba con el máximo, los pagos, los compromisos y lo pendiente que
    muestra la LISTA. Es un valor independiente del campo de la app y existe también en 4bcb714;
  - r5 costo estimado ≠ desembolso, y desembolso = pendiente de la lista;
  - r6 despensa / precio manual / pantalla de teléfono, según el perfil;
  - r7 aviso cuando no cabe;
  - r8 se conserva al recargar;
  - r9 cambiar el perfil deja el plan como «no vigente».
- Resultados (generados desde los JSON de SIM-R12; en 4bcb714 r1–r3 y r6–r9 pasan en los 22 perfiles):

| Perfil | 4bcb714 (antes) | Después |
|---|---|---|
| G01 adulto con presupuesto amplio | FAIL (r5) | PASS |
| G02 adulto con presupuesto ajustado | FAIL (r5) | PASS |
| G03 adulto con presupuesto CERO (no es «sin límite») | FAIL (r5) | PASS |
| G04 persona que eligió «sin límite» de presupuesto | FAIL (r5) | PASS |
| G22 presupuesto SIN INFORMAR (vacío: no es $0 ni «sin límite») | FAIL (r4, r5) | PASS |
| G05 adulto con meta opcional de proteína (entrenamiento de fuerza) | FAIL (r5) | PASS |
| G06 alergia a la leche | FAIL (r5) | PASS |
| G07 alergias múltiples (leche, huevo, maní, mariscos) | FAIL (r5) | PASS |
| G08 vegetariana | FAIL (r5) | PASS |
| G09 exclusiones (cebolla, cilantro) | FAIL (r5) | PASS |
| G10 hogar con dos adultos | FAIL (r5) | PASS |
| G11 hogar con adulto y menor | FAIL (r5) | PASS |
| G12 hogar con embarazo (titular) | FAIL (r5) | PASS |
| G13 hogar con restricciones DISTINTAS por integrante (adulto sin leche, menor sin huevo) | FAIL (r5) | PASS |
| G14 inventario abundante | FAIL (r5) | PASS |
| G15 sin inventario | FAIL (r5) | PASS |
| G16 compra a granel (stock en kilos) | FAIL (r5) | PASS |
| G17 congelador con varios lotes del mismo ingrediente | FAIL (r5) | PASS |
| G18 compra mayorista ya pagada ($60.000) | FAIL (r4, r5) | PASS |
| G19 precio manual (más bajo que la referencia) de un ingrediente del plan | FAIL (r5) | PASS |
| G20 solo teléfono (pantalla 390 × 844) | FAIL (r5) | PASS |
| G21 COMBINADO: hogar con alergias, presupuesto ajustado, inventario parcial y una compra ya pagada | FAIL (r5) | PASS |

- Mutaciones de R12-NEW-05: G1a (sin `sin_dato`) → G22 FAIL «excede» sin aviso; G1b (el motor no recibe NaN) → G22 FAIL «excede» con aviso. Ambas detectadas.
- Cambios a la prueba mientras se depuraba (no son tolerancias):
  - G19 esperaba que un precio manual ALTO subiera la lista. La lista elige la tienda más barata por línea (diseño de
    rondas anteriores), así que un precio más alto no se usa. Se cambió a un precio más BAJO ($10/kg) en una de las tiendas
    de la persona: la línea baja a ≤ $11 (antes $1.878).
  - r4 usaba el campo `desembolso` de la app y ahora usa lo pendiente de la lista. Con el campo, en 4bcb714 fallaba por
    AUSENCIA, no por comportamiento; con la lista, en 4bcb714 queda a la vista el error real R11-01 en G18.
- En 4bcb714:
  - r5 falla en todos los perfiles porque el resumen no informa desembolso (campo AUSENTE: es R11-01);
  - r4 falla en G18 (máximo $120.000, ya pagado $60.000, falta comprar $63.776 → «dentro»; debía ser «excede») y en G22.

## Bloque J · auditoría interna (revisión del diff 4bcb714 → rama, 483 líneas del HTML)

Se leyó todo el cambio del HTML de esta ronda. Se buscaron rutas que guardan sin necesidad, reglas que miran solo una parte
de los datos y desconocidos tratados como 0. Salieron tres hallazgos; los tres están corregidos y probados.

### R12-NEW-04 (P1) · regresión del bloque E: una compra hecha con la BOLETA perdía su marca al recargar

- Reproducción: marcar el arroz como comprado → desmarcarlo (compromiso anulado) → anotar la boleta de lo pendiente
  (conciliación, compromiso «conciliado») → recargar.
- Antes del arreglo (a4a2173…3773889): tras recargar, el arroz salía «no comprado» y se perdía el vínculo producto → pago
  (`pagados`).
- En 4bcb714 la marca se conservaba; lo rompió la regla nueva.
- Causa raíz: `reconciliaCompras` contaba solo los compromisos de la MARCA (`origen` «marcado»). El último era el anulado, así
  que la regla quitaba la marca y borraba `pagados[id]`.
- Solución (`parche_e5`): `compromisoDeMarca` cuenta todo compromiso de compra del ingrediente (marca y boleta: son los dos
  orígenes que existen en `creaCompromiso`).
- Prueba nueva: COM-R12 «E.2 (control 2)»:
  - 4bcb714 PASS (control: el comportamiento correcto existía);
  - con el error 12/13;
  - después 13/13.

### R12-NEW-05 (P2, anterior a esta ronda) · un máximo semanal SIN ANOTAR se leía como $0

- Reproducción: `S.prefs.presupuesto = null` sin «sin límite». Puede llegar en un respaldo o desde otro equipo; la interfaz
  normal siempre pide un número.
- Antes: «excede» («supera tu máximo» de $0).
- Regla del propietario: desconocido = NULL, nunca 0 (ni ilimitado).
- Causa raíz: `maxSemanaInfo` devolvía `Math.max(0, n(null))` = 0.
- Solución (`parche_g1`):
  - `maxSemanaInfo` devuelve `{monto: null, origen: "sin_dato"}`;
  - `finanzasSemana` lo pasa al motor como NaN → «no verificable» (igual que un mes sin presupuesto, regla ya existente);
  - la pantalla de presupuesto lo dice (`data-max-sin-dato`).
  - `maxSemana()` sigue devolviendo 0 para el planificador: sin presión de precio, como antes; no decide la factibilidad.
- Prueba: SIM-R12 G22 (estado «no_verificable» y aviso en la pantalla):
  - 4bcb714: «excede», sin aviso;
  - después PASS.
  - Mutaciones: G1a (sin el `sin_dato`) y G1b (el motor no lo recibe como NaN), ver tabla.

### Otras revisiones sin hallazgo

- La reconciliación al recibir de otra pestaña no hace ida y vuelta: solo guarda si algo cambió, y una pestaña antigua queda
  en solo lectura.
- `pagados` se borra solo de productos no marcados, la misma regla que el botón «comprado».
- `conciliaCompra` siempre marca el producto.

## Bloque M · regresión completa, primera pasada (sobre f4b1100)

Resultado de `m_run.sh` (todas las suites, ~58 min): ronda12 158 PASS + 1 NO_APLICA (repetición igual); ronda12 sobre
4bcb714 55 PASS / 103 FAIL / 1 NO_APLICA; ronda11 65/65; ronda10 71/71; ronda9 55/55; **ronda8 281 PASS, 7 FAIL, 5
NO_APLICA**; ronda7 11 + 1 BLOCKED; ronda6 12 + 1 BLOCKED; ronda5 7 + 1 NOT_RUN + 1 BLOCKED; ronda4 2 + 4 NOT_RUN + 1
BLOCKED; ronda3 7 + 1 NOT_RUN + 1 BLOCKED; matriz 26 PASS / 2 FAIL (C01, C02: calendario 2027, prohibido en esta ronda) /
5 NOT_RUN / 1 BLOCKED; **pytest 88 PASS, 5 FAIL, 1 omitida**; integridad ok; tamaño OK (46,4 %); ESQ-R8 repetida 11 + 1 NA.

Los 12 fallos se revisaron uno por uno (ninguno se ocultó ni se borró):

| Prueba | Causa | Tipo | Arreglo |
|---|---|---|---|
| ALI-R8 R7-02 (2) | la revisión del fixture `__revisa` se armaba a mano SIN presentación; el clic esperaba `#cf-si` (ahora el formulario `#re-si`) | prueba desactualizada por B (R11-02) | el fixture usa `revisionEtiqueta` (la vía del botón) con la galleta de 200 g; el clic completa `#re-cant`/`#re-u` |
| ALI-R8 R7-03 (3) | la bebida de 1 L se revisaba sin unidad (`envaseU`) | igual | 1 L en ml + `revisionEtiqueta` |
| SIM-R8 R7-20 | todos los alimentos sintéticos tenían categoría «Otros» (desde B es categoría de ELABORADOS): con alergia el plan quedaba vacío | igual (R11-06) | categoría real (Cereales, Legumbres, Carnes). En 4bcb714 la categoría no cambia nada: SIM-R8 54/54 allí también |
| PROP-R8 S2 | igual («Otros») | igual | Cereales / Legumbres / Verduras; PROP-R8 15/16 + NA en rama y en 4bcb714 |
| pytest `test_app_planner_respects_constraints`, `…almuerzo_con_ensalada…` | extraen el bloque del planificador, que ahora usa `PROCESADO`, `CAT_PROCESADA`, `miembrosHogar` | prueba desactualizada | `_globales_seguridad(html)` toma esas líneas tal cual del HTML (si no existen, en 4bcb714, se omiten) |
| pytest `test_alergias_sin_falsos_negativos_conocidos` | (1) igual; (2) la revisión «envasadoRevisado» no traía presentación; (3) **«Plátanos, crudo» se tomaba como envasado** | (3) es **R12-NEW-07**, regresión de B | (1)(2) en la prueba; (3) en la app (abajo) |
| pytest `test_precio_desconocido_no_se_muestra_como_cero` | buscaba el texto del arreglo antiguo de `anotaCaja` (vaciar marcados un momento) | prueba de TEXTO desactualizada por A (R11-01) | ahora comprueba que `anotaCaja` usa `cotizaPlan` y que el desembolso es lo pendiente; el comportamiento lo prueban FIN-R12 A10 y SIM-R12 r5 |
| pytest `test_perfiles_de_punta_a_punta_en_navegador` (perfil J, menor) | la semana con presión de precio costaba $34.063 **+ 1 ingrediente sin precio**; la sin presión $53.650 con todo cotizado. La regla de F (lo desconocido no se da por barato) se queda la sin presión; la prueba solo aceptaba «consumo ≤ máximo» o `suficienciaProtegida` | prueba desactualizada por F (R11-07); el estado sigue diciendo «excede … no encontré un plan adecuado dentro de tu presupuesto» | se acepta también `semanaSinPresion` (= `referenciaLibre.usada`), con «excede» y el mismo texto obligatorios. Nunca «dentro» |

### R12-NEW-07 (P2) · un alimento simple anotado a mano pedía etiqueta por una palabra escondida

- Causa raíz: `procesadoManual` (agregado en B) buscaba las palabras de proceso en cualquier parte: «Plá**tano**s» contiene
  «lata», «Pan am**asad**o» contiene «asad». Con alergias en el hogar, la receta quedaba fuera (conservador, no inseguro,
  pero quita recetas válidas).
- Arreglo (`parche_j2.py`): la palabra se busca al COMIENZO de una palabra, con prefijos («pre», «ultra», «semi», «sobre»,
  «re», «en», «multi», «super», «mini»). Siguen detectándose «Choclo en lata», «enlatado», «precocidas», «ultracongelado»,
  «Pollo asado», «Salsa de tomate».
- Prueba nueva ETQ-R12 «J.2»: rama 29/29; f4b1100 (sin el arreglo) 28/29, falla J.2 (plátanos y pan amasado «no»);
  4bcb714 falla J.2 por el otro lado (no detectaba ningún procesado: R11-06).
- Riesgo: un nombre procesado escrito pegado sin prefijo conocido (p. ej. «hiperprocesado») ya no se detecta por la palabra;
  sigue la regla por categoría (Abarrotes, Condimentos, Bebidas, Otros) y por marca.

## Bloque M · segunda pasada (sobre b6b7aa2)

- ronda12 159 PASS + 1 NO_APLICA (repetida igual); 4bcb714 55 PASS / 104 FAIL / 1 NO_APLICA. ronda11 65/65, ronda10 71/71,
  ronda9 55/55, ronda8 288 PASS + 3 NO_APLICA + 1 AUSENTE + 1 BLOCKED, ronda7…ronda3 sin FAIL, matriz 26/2/5/1 (C01, C02),
  ESQ-R8 repetida 11 + 1 NA, integridad ok, tamaño 46,4 %, auditoría 0 errores.
- pytest: 92 PASS, 1 FAIL. `test_perfiles_de_punta_a_punta_en_navegador` llegó a una afirmación posterior: la caja guardada
  es el desembolso de `cotizaPlan` en pesos ENTEROS (97.905) y la prueba la comparaba con el total sin redondear
  (97.904,85, `pytest.approx` relativo 1e-6). Corrección: igualdad EXACTA con el total redondeado al peso (o sin redondear,
  como en 4bcb714); no se amplió ninguna tolerancia. Después: pytest completo 93 PASS + 1 omitida (en 4bcb714, con las
  pruebas nuevas: 92 + 1 omitida y 1 FAIL esperado, `test_precio_desconocido…`, que comprueba el contrato nuevo).
- Evidencia copiada a `qa/fase3/resultado_ronda12*.json` y `qa/fase3/regresion_r12/` (la ruta de la copia temporal de
  4bcb714 en los JSON se reemplazó por `<copia-temporal>`).

## Siguiente paso exacto

P/Q: comentario en el PR #4 (sigue en borrador), resumen ejecutivo y prompt de auditoría para ChatGPT.

## Riesgos conocidos

- `cotizaPlan` calcula la lista completa: el planificador hace hasta 3 cálculos más por armado (medir en bloque K).
- El menú barato calcula su compra con sus propios productos (`compraHogarMenu`, envases completos): no es un plan de recetas;
  se revisa su coherencia en el bloque A10/G.
