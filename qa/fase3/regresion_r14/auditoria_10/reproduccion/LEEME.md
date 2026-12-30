# Auditoría 10 · reproducciones (Bloque A: R21-AUD-01 a 05)

Todo se ejecutó en un navegador Chromium sin conexión, con el arnés `qa/fase3/ronda14.mjs` y datos sintéticos.

- `sondas/`: el código que se ejecutó dentro de la página (`p01x.js` = R21-AUD-01, `p02x.js`/`p02cat.js` = 02, `p03x.js` = 03,
  `p04x.js` = 04, `p05.js`/`p05rec.js` = 05), el preámbulo común `pre.js` (6 rutas: directo, tarjeta, filtro, compra, ficha,
  sustituto) y `sonda.sh` (uso: `bash sonda.sh <sonda.js> <carpeta app>`). Tipo de ejecución: **integración completa** (la app
  real cargada, sus funciones públicas y las 6 rutas de la interfaz), no funciones aisladas.
- `salidas/<sonda>_base_3c5274c.json`: el mismo código sobre la versión auditada (3c5274c). `salidas/<sonda>_rama.json`: sobre la
  rama corregida. `p05rec_resumen_base_vs_rama.json`: las 1.560 recetas × 12 alergias + exclusión «queso» (solo cambian 24, todas
  de compatible a desconocido, por pasos que agregan algo que la lista no tiene).
- `resultado_aud10a_base_3c5274c.json`: grupo AUD10A-R14 sobre 3c5274c (3/24: fallan los 21 casos negativos de los hallazgos).
  `resultado_aud10a_rama_bloqueA.json`: la rama (24/24).
- `resultado_ronda14_primera_rama_con_regresion_AUD6C.json`: la primera regresión completa con el Bloque A; mostró la regresión
  R21-NEW-01 (AUD6C 4/8) y los 4 controles con «aceite» a secas (ver `../CAMBIOS_PRUEBAS_HISTORICAS.md`).
- `resultado_historicas_*`: AUD6C, AUD7A, AUD9A, AUD9B y AUD10A tras el arreglo, en la base y en la rama.

## Bloque B (R21-AUD-06 y 07)

- `sondas/p06.js` (R21-AUD-06, lote con bases en disputa) y `sondas/p07.js` (R21-AUD-07, versión de receta y cobertura parcial):
  lo esperado está escrito a mano en la cabecera de cada sonda, antes de ejecutarla. Las salidas son el resultado de la página
  (`salidas/p06_*`, `salidas/p07_*`).
- **R21-AUD-06 en 3c5274c** (`p06_base_3c5274c.json`): E1 — tras confirmar que quedan 0 g, el crédito pasa de 100 a 200 g, la
  disputa a 0 y lo pendiente a $0 (**reproducido**); E2 — con tres equipos se pierde una versión y un evento (2/3) y el crédito
  depende del orden (200 o 250 g; **reproducido**). En la rama: crédito 100, disputa 100 (E1) o 200 (E2), $500 / $1.000, 3 versiones
  y 3 eventos en las 6 permutaciones y en las 2 agrupaciones.
- **R21-AUD-07 en 3c5274c** (`p07_base_3c5274c.json`): N1 (editar la cantidad), N2 (agregar un ingrediente), N3b (otro integrante),
  N5 (cocción parcial), N8 (vínculo sin evento) y N9 (uso sin versión) **reproducidos**; N4 (receta recreada con otro id), N6 (otro
  día) y N7 (dos cocciones sin conexión) **no reproducidos** (ya daban lo esperado). N3 (la comida pasa de 1 a 2 porciones): el
  esperado escrito antes de ejecutar era $1.000 (identidad estricta); se **revisó** a $500 cuando la regresión histórica INV-R14 B.11
  falló con esa regla (lo cocinado cuenta como ración: cubre 1 de 2 porciones). Con el esperado revisado N3 no se reproduce en
  3c5274c. La revisión y su motivo están en la cabecera de `p07.js` y como decisión del propietario en el registro (§17 H).
- `resultado_aud10b_base_3c5274c.json`: grupo AUD10B-R14 sobre 3c5274c (5/18; pasan solo los controles positivos y los casos que no
  se reproducían). En la rama: 18/18 (ver la regresión completa del bloque).

## Bloque C (R21-AUD-08)

- `sondas/p08.js`: receta sintética con arroz 100 g ($500) y quínoa 100 g **sin precio**; lo esperado (escrito antes) está en la
  cabecera. `salidas/p08_base_3c5274c.json`: en 3c5274c el texto compartido «Diario y semanal» dice «Total del día … $500»,
  «Semana: $500 (≈ $71 al día) · Mes ≈ $2.150» y «Supermercado (envases completos): $500» **sin ninguna marca** de que falta un
  precio (`textoSinMarca`: 7 cifras); el modal, igual (**reproducido**). Las cifras de dinero del caso obligatorio (máximo $40.000,
  pagado $30.000, compromiso $8.000, compra $5.000; con y sin reserva del 10 %; máximo $0; máximo sin configurar; precio
  desconocido; compra marcada) ya eran correctas en 3c5274c: esas partes **no se reproducen** y quedan como controles.
- `salidas/p08_rama.json`: en la rama todas esas cifras salen del resultado central `Monto` y dicen «≥ $500 … falta al menos un
  precio».
- `resultado_aud10c_base_3c5274c.json`: AUD10C-R14 sobre 3c5274c: C8a, C8b y C8c FAIL (rutas sin marca; C8c además porque el campo
  `monto` no existe), C8d y C8e PASS (dinero ya correcto). En la rama 6/6.

## Bloque D (R21-AUD-09, 10 y 11)

- **R21-AUD-09** · `sondas/p09.js` → `salidas/p09_base_3c5274c.json`: plan A (ajuste 1) y plan B (ajuste 0,25) tienen la MISMA
  versión (`vtgkhhd-7`) y B frente a A da cobertura null y ok true (**reproducido**). También dan la misma versión porciones 1 y 0,
  una comida individual de un integrante y de otro, e individual sí/no. Cambiar la receta con el mismo id sí cambiaba la versión
  (no reproducido). En la rama (`p09_rama.json`): versiones distintas, B frente a A cobertura false, ok false, 250 kcal / 20 g; el
  control positivo (orden de claves, «1» por 1, comida fijada) mantiene la versión.
- **R21-AUD-10** · `sondas/p10.js` → `salidas/p10_base_3c5274c.json`: con todas las comidas sin kcal ni proteína, cobertura true y
  ok true (**reproducido**); referencia incompleta y candidata completa → true/ok (**reproducido**); perfil protegido con todo en 0
  conocido → true/ok (**reproducido**); meta manual 0 → true/ok (**reproducido**). Con una sola comida desconocida, solo kcal o solo
  proteína desconocidas, receta vacía, dato negativo o texto inválido, 3c5274c ya rechazaba (cobertura false), pero por la razón
  equivocada (lo desconocido sumado como 0 parecía una baja); en la rama queda null (desconocido) y ok false.
  `sondas/p10cat.js` → `salidas/p10cat_recetario_base_3c5274c.json`: el recetario real (1.560 recetas, 141 alimentos) tiene kcal y
  proteína completas y cantidades válidas en todas: la regla estricta no deja ninguna receta real sin cobertura (no hizo falta
  corregir datos).
- `resultado_aud10d_base_3c5274c.json`: AUD10D-R14 sobre 3c5274c, 2/11. Pasan D9c (control positivo) y «sin errores». D10c y D10e
  son controles cuyo comportamiento ya era correcto en 3c5274c (cobertura true con datos completos; presupuesto «incompleta» con un
  precio desconocido), pero fallan allí porque además exigen los estados nuevos separados (`adecuacionClinica: "no_validada"` y
  `datosNutricionales`), que no existían. En la rama 11/11.
- **R21-AUD-11** · `resultado_aud10e_base_3c5274c.json`: AUD10E-R14 (dos pestañas reales de la misma cuenta, clic real y recarga)
  sobre 3c5274c, 5/14. **Reproducido en integración**: con el diálogo «Menú de menor costo» abierto, si la otra pestaña cambia el
  titular a 15 años, embarazo, lactancia o edad sin dato, o cambia una exclusión, el presupuesto o la semana, el clic real **sí**
  reemplaza la semana con el menú de adulto y crea sus recetas y precios (7 de 8 variantes). La alergia nueva ya se rechazaba (las
  restricciones se revisan al aplicar). El cambio de cuenta ya bloqueaba la pestaña (no reproducido). «Diario y semanal» de un
  titular de 15 años decía «de 0» (**reproducido**). El ajuste del titular se aplicaba al otro adulto (dos adultos con factor 0,75 →
  1,5 porciones) y también con un titular protegido (2 → 1,5; **reproducido**). El texto compartido no nombraba a la integrante
  embarazada (no reproducido; queda como control). En la rama 14/14.

## Bloque E (R21-AUD-12, 13 y 14)

Reproducción en **integración completa**: pestañas y equipos reales del arnés (`dosEquipos`, A, A2 = otra pestaña de A, B, C),
el servidor del repositorio (`worker/index.js`) sobre SQLite en memoria (**no es D1**), barreras deterministas (la respuesta queda
detenida con una promesa hasta que la prueba la suelta; ningún reloj artificial para ocultar la carrera) y fallos de almacenamiento
selectivos (se hace fallar UNA clave de `localStorage`).
- `resultado_aud10f_base_3c5274c.json`: AUD10F-R14 sobre 3c5274c, **7/19**.
  - **Reproducidos** (FAIL en 3c5274c): 12a (una copia recibida ANTES del fallo lo soltaba), 12c (soltar sin decir qué copia se
    recibió), 12d (reloj atrasado), 12e (reloj adelantado en la primera conexión), 13a (falla solo la escritura del momento: la marca
    quedaba con el momento viejo y una confirmación de t=1500 la soltaba), 13b (ninguna escritura de la marca funciona), 13c (sin
    marca previa y sin espacio), 14a–14e (intención de borrado solo en memoria: el lote, la receta, la boleta, el compromiso y la
    comida del plan REVIVÍAN al reconectar).
  - **No reproducidos** (PASS ya en 3c5274c; quedan como controles): 12b (dos fallos seguidos: la copia anterior al segundo ya no lo
    soltaba), 12f (control positivo: solo se suelta la sección confirmada), 13d (migración del formato anterior), 13e (cuentas), 14f
    (lo que solo falta por carga parcial vuelve), 14g (un respaldo antiguo no revive en silencio) y **14h (privacidad)**: con el mismo
    menú para adulto, niño de 8 años, embarazada y lactancia, el texto compartido y lo que se sube a la cuenta B no mostraban nombres
    ni condiciones ya en 3c5274c. No se marca como corregido: se informa como no reproducido.
- `dbg12e_sonda.mjs` y `dbg12e_rama_primera_version.json`: la sonda con que se depuró 12e (reloj adelantado) y la primera corrida de
  la rama, que todavía fallaba en 12e (corregido después en `dee362d`: la ficha causal de recepción, no el reloj de pared).
- En la rama: 19/19 (`../regresion_final/`).

## Bloque F (R21-AUD-15 y 16)

Reloj controlado de forma determinista dentro de la página (America/Santiago; `Date` del navegador fijado por el arnés a la fecha de
cada caso, sin saltos para ocultar carreras), datos sintéticos y las rutas reales (formulario, botón «Guardar», pantalla de Compras).
- `resultado_aud10g_base_3c5274c.json`: AUD10G-R14 sobre 3c5274c, **9/15**.
  - **R21-AUD-15**: el caso exacto del auditor por la ruta normal (15a: la pantalla «despierta» al volver a la pestaña) **no se
    reproduce** en 3c5274c: al volver a la pestaña, 3c5274c ya alineaba el día (`alineaFechaHoy`, AUD9-N5) y volvía a dibujar, y la
    cifra salía bien ($500). Tampoco 15b (cambio de mes), 15c
    (cambio de hora de Chile), 15e (cambio remoto) ni los controles 15f/15g. **Sí se reproduce** sin ese evento (15h: la primera
    consulta del lunes 11 llega sin que la pantalla se haya «despertado», por ejemplo desde un temporizador): la memoria devolvía $0
    con un lote vencido el domingo 10. También 15d (el diario mira otro día que hoy). Causa: la clave de `COMPRA_MEMO` no tenía el día
    civil; ahora lo tiene (y la asignación del diario también).
  - Memorias revisadas por la misma causa: `SEG_MEMO`, `IR_MEMO` y `ENVASE_CACHE` no dependen de la fecha (se dejan igual);
    `CAL_MEMO` nunca se declara con `let/const` (se usa con `typeof … !== "undefined"`), así que esa línea no hace nada: se dejó como
    estaba y se anota como deuda menor (no es un defecto de resultado).
  - **R21-AUD-16**: reproducidos 16a (formulario abierto el 4 a las 23:58 en «hoy» y guardado el 5 a las 00:05: se anotaba en el 5 sin
    aviso), 16b (fin de año), 16e (gasto con la fecha a la vista) y 16g (pantalla del diario que quedó en «Hoy»). No reproducidos:
    16c (la fecha ELEGIDA se conservaba), 16d (cambio de hora) y 16f (pago del 31/01 a las 22:30 de Chile = 01:30 UTC del 1/02 ya
    quedaba en enero).
- En la rama: 15/15.

## Bloque G (R21-AUD-17) y H (R21-AUD-18)

- `resultado_aud10h_base_3c5274c.json`: AUD10H-R14 sobre 3c5274c, **5/7**. 17a (M32a) y 17e/17f (M47a) pasan en 3c5274c porque allí
  las guardias existen: son pruebas para DETECTAR su pérdida (ver `../mutacion/`). 17b y 17d fallan en 3c5274c: es el defecto propio
  **R21-NEW-03** (anterior a esta ronda) que encontré al construir el grupo: con alergia o exclusión a «maíz», una receta con «choclo»
  quedaba compatible (y «choclo cremoso» desconocido en vez de incompatible). `sondas/sinon2.js` (37 pares, esperado escrito antes):
  3c5274c falla 25/37, la rama 0/37 (`salidas/sinon2_*`). `sondas/sinon3.js` (24 pares más): 3c5274c falla 18/21; la rama falla 3/24
  y los 3 son errores del ESPERADO de la sonda, no de la app, con su motivo: «eggplant» con alergia al huevo y «soyuz» con alergia a
  la soya quedan **desconocidos** (palabras que la app no conoce: no se aprueban, que es lo seguro; la sonda esperaba «compatible»), y
  «harina de maíz» como exclusión o «no me gusta» no alcanza «maicena» (almidón, no harina; como ALERGIA sí la alcanza). La amplitud
  de los derivados del maíz queda como decisión del propietario (§17 H).
- M33a: `sondas/m33a.js` compara la versión final con el mutante M33a en 450 veredictos (frases con «choclo cremoso», mayúsculas,
  tildes, plurales, sinónimos, negaciones y varias restricciones): **0 diferencias** (`salidas/m33a_rama.json` y
  `salidas/m33a_mutante_M33a.json`). Ver la justificación de dominio en `../mutacion/` y en el registro.
- **R21-AUD-18 en 3c5274c**: los contadores de recálculo no existen en 3c5274c, así que AUD10I no puede correr allí; la reproducción es
  la medición de `../rendimiento/` (después de un guardado que no afecta Explorar, p50 1.589 ms en 3c5274c frente a 9 ms en la rama).
  `resultado_aud10i_rama_R21-18.json` (11/11) y `resultado_aud10i_rama_R21-18_primera_corrida_18e.json` (10/11: la expectativa 18e
  escrita antes decía solo «horno»; ver la cabecera de `qa/fase3/r14/34_auditoria10i.mjs`). `resultado_aud10i_rama_NEW-05.json`:
  14/14 con las memorias de textos (18k–18m).
- **R21-NEW-05** (`sondas/difpasos.js`): 5 hogares (de 1 a 7 integrantes, alergias, exclusiones, estilos) × 1.560 recetas: la huella
  del veredicto completo (estado + todos los motivos) es la MISMA antes y después de las memorias de lectura de textos
  (`salidas/difpasos_antes_NEW-05.json`, `salidas/difpasos_despues_NEW-05.json`).

## Cierre (2026-12-30): fallos de la regresión final y rutas que faltaban

- `sondas/hist_galletas_tomate.js`, `hist_tomate_alergias.js`, `hist_memoria_bebida.js` (salidas `salidas/hist_*_{base_3c5274c,final}.json`):
  reproducen en la base y en la final los 8 FAIL de ronda6/7/8/9/12 de la primera pasada (oferta sin tamaño → R21-AUD-03; primera entrada
  «Tomate…» del catálogo = pasta en conserva → R21-AUD-02). Detalle en `../CAMBIOS_PRUEBAS_HISTORICAS.md`.
- `sondas/rutas_compra_01.js`, `rutas_plan_05.js`, `rutas_explorar_05.js`: sondas de diseño de AUD10.A1h, A5e y A5f (con su esperado
  escrito arriba). Las pruebas definitivas están en `qa/fase3/r14/26_auditoria10a.mjs`.
- `resultado_aud10a_cierre_base_3c5274c.json` (3 PASS / 26 FAIL) y `resultado_aud10a_cierre_final.json` (29 PASS): el grupo AUD10A con
  A1h, A1i, A5e y A5f, en la base y en la final.

## R21-NEW-06 · alcance de la negación en los pasos de receta (P0, corrección incompleta propia de R21-AUD-05)

**Cómo se encontró.** Al revisar el motor de lectura de pasos durante el cierre (no lo detectó ninguna prueba). En la versión
`840442c9…` (la de 308b17c), una negación o una «forma» anteriores en la MISMA frase valían para todo lo que venía después. El
segmento solo se cortaba en «. ; : ! ?», salto de línea o «pero / luego / después». Además, de cada palabra prohibida se miraba
solo la PRIMERA vez que aparecía en el segmento.

**Reproducción** (alergia a la leche; receta que declara solo zanahoria): `sondas/new06_neg1.js`, `new06_neg2.js` y
`new06_neg3.js`. Lo esperado está escrito en la cabecera de cada sonda antes de correrla.

| Paso | 3c5274c | 840442c9 (antes) | final |
|---|---|---|---|
| «Cocina sin tapa y agrega 100 ml de leche.» | compatible | **compatible** | sin confirmar |
| «No agregues sal, agrega leche.» | compatible | **compatible** | sin confirmar |
| «Sirve sin hielo, con queso rallado.» | compatible | **compatible** | sin confirmar |
| «Forma 12 galletas y agrega queso.» | compatible | **compatible** | sin confirmar |
| «No agregar leche.» (control) | compatible | compatible | compatible |
| «Reemplaza la leche por agua.» (control) | compatible | compatible | compatible |
| «Reemplaza el agua por leche.» | compatible | sin confirmar | sin confirmar |

Salidas: `salidas/new06_neg{1,2,3}_final.json`, `salidas/new06_neg{1,2,3}_antes_correccion_840442c9.json` y
`salidas/new06_neg2_base_3c5274c.json`. La base nunca leía los pasos, por eso todo sale compatible.

**Causa raíz y corrección** (`app/Mi alimentacion v1.4.html`, junto a `pasoAgrega`):
- `negacionAlcanza(antes)`: la negación vale solo hasta el fin de SU frase (coma, paréntesis, «y», «e», «con», «sino», «mientras»,
  «cuando»). Toma la ÚLTIMA negación de esa frase y alcanza a lo que está a 3 palabras o menos (por eso «No es necesario agregar
  leche» se respeta). No alcanza si en medio hay un gerundio que abre otra acción («Revuelve sin parar agregando la leche») ni más
  allá de «por» («Reemplaza el agua por leche»).
- `FORMA_OBJETO`: la «forma» cubre solo su objeto («Forma 12 galletas») y la lista de formas entre paréntesis que le sigue
  («Forma 6 unidades (bolitas, barras, galletas o muffins)»). No cubre lo que viene después («… y agrega queso»).
- `todasPalabraPaso`: se revisan TODAS las veces que aparece la palabra en el segmento, no solo la primera. Así lo exige «No uses
  leche entera, usa leche descremada»: la primera leche está negada, la segunda se agrega. Este caso lo encontró la prueba nueva
  A5g al agregarlo; antes de eso la versión intermedia lo dejaba compatible.
- Lado seguro: ante la duda, el alimento cuenta como agregado. «No agregar leche y queso» deja el queso sin confirmar. Es un bloqueo
  de más, documentado, y se elige a propósito. «No agregar leche ni queso» sí se respeta.

**Prueba nueva AUD10.A5g** (grupo AUD10A): 17 frases que deben quedar sin confirmar (16 con leche y 1 con trigo), 13 controles que
siguen aprobados y la receta guardada que no entra al plan (con agua sí entra).

| HTML | AUD10A | A5g |
|---|---|---|
| 3c5274c (`13e8e3a2…`) | 3/30 | FAIL |
| 840442c9 (antes de la corrección) | 29/30 | **FAIL** (solo A5g) |
| final | 30/30 | PASS |

Resultados: `resultado_aud10a_new06_base_3c5274c.json`, `resultado_aud10a_new06_antes_correccion_840442c9.json` y
`resultado_aud10a_new06_final.json`.

**Recetario** (`sondas/new06_recetario.js`; 1.560 recetas × 12 alergias + exclusión «queso» = 20.280 veredictos;
resumen en `salidas/new06_recetario_resumen.json`):
- La primera versión de la corrección (`FORMA_OBJETO` sin la lista entre paréntesis) cambió 5 veredictos a «sin confirmar» y el
  motivo de un sexto. Son 5 recetas «fit2» con el paso «Forma 6 unidades (bolitas, barras, galletas o muffins); hornea…»: «galletas»
  y «muffins» se leían como trigo agregado, aunque ahí son nombres de forma.
- Se revisaron a mano: ninguna agrega harina en los pasos. Era un bloqueo de más, y se corrigió.
- Versión final: **0 cambios** frente a la versión anterior a la corrección, en las 13 restricciones.
