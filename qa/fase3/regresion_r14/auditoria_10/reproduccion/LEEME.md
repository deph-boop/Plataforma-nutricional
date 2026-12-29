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
