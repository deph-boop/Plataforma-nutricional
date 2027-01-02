# Ronda 14 — registro de hallazgos, cambios y pruebas

- **Base:** código `1ca00aa`, evidencia `5f4ea17` (rama `qa/fase-3-p0`, PR #4 **en borrador**).
- **Mandato:** estabilizar sin agregar funciones. No se integró el calendario del PR #5, no se fusionó, no se publicó y no se
  activó el protocolo de adecuación nutricional. `PROTO_MINIMO_GLOBAL` sigue desactivado.
- **Datos:** todos sintéticos. Servidor de sincronización del repositorio sobre SQLite en memoria (no D1 real).
- **No probado:** Chromium de Playwright es el único navegador probado. No se probaron Safari/WebKit, teléfonos reales,
  VoiceOver, TalkBack ni NVDA.

## 0. Supuesto de numeración (R13-AUD-01..10)

El texto de la auditoría R13 con su numeración no venía en el mandato. **Supuesto:** cada ID corresponde a un bloque, en el
orden del mandato. Si la numeración real es otra, hay que remapear la tabla sin cambiar el contenido.

| ID (supuesto) | Bloque / ítems | Tema | Estado |
|---|---|---|---|
| R13-AUD-01 | A.1 | `uneAlimentoSeg`: intersecar alergias **y** restricciones; resultado independiente del orden | corregido |
| R13-AUD-02 | A.2 | D13-01: un código, una marca o un nombre no prueban que falte un ingrediente (regla estricta) | corregido (decisión D14-01 pendiente) |
| R13-AUD-03 | A.3–A.5 | `clasificaComposicion` / `simpleIdentificado` / `palabraNeutra` / `refTabla`; misma regla en todas las rutas | corregido |
| R13-AUD-04 | B.6–B.12 | `lineaMarcada`: lo comprado no es stock actual; caso 100 g a $500 | corregido |
| R13-AUD-05 | C.13–C.15 | semana base que no pasa su propia revisión; estados separados; «sin alternativa segura» | corregido |
| R13-AUD-06 | C.16–C.18 | perfiles protegidos × presupuesto; no recortar porciones ni cobertura | verificado (matriz 12 casos) |
| R13-AUD-07 | D.19–D.20 | `FALLO_SECCION` por cuenta, persistente, sin borrarse antes de tiempo | corregido |
| R13-AUD-08 | D.21–D.22 | cambios solo en memoria de cuentas inactivas; respaldo de emergencia | corregido (D.21) / verificado (D.22) |
| R13-AUD-09 | D.23–D.24 | `reconciliaCompras` con historial en una sola copia; R13-NEW-02 | corregido |
| R13-AUD-10 | E.25–E.30 | textos, resúmenes antiguos, pruebas más estrictas, clasificación de fallos | corregido / reforzado |

## 1. Cambios por hallazgo (línea actual · antes → después · riesgo residual)

Las líneas de §1 y §2 son las del archivo `app/Mi alimentacion v1.4.html` en el commit `a24bbc7`. La auditoría interna
(§9) agregó unas pocas líneas, así que en la versión final se corren un poco. Las de §9 son las de la versión final.

### R13-AUD-01 — `uneAlimentoSeg` (l. 7048)
- **Antes:** el resultado dependía del orden de los registros. Las restricciones (excluye / estilo) no se intersecaban, y se
  perdía una revisión que solo cubría restricciones.
- **Después:**
  - la revisión base se elige de forma determinista;
  - alergias **y** restricciones se intersecan (solo vale lo que ambos equipos revisaron);
  - se conserva una revisión que cubre solo restricciones.
- **Pruebas:** SEG-R14 A.1.1–A.1.5 y A.5.1–A.5.4 (dos equipos a la vez).
- **Riesgo residual:** ninguno conocido.

### R13-AUD-02 — regla estricta D13-01 (`compatibilidad`, l. 9417)
- **Antes:** un producto envasado con código, marca o nombre «inocente» («Galletas … libres de alérgenos») podía darse por
  compatible con una exclusión sin evidencia.
- **Después:**
  - alergias y dietas necesitan una revisión de etiqueta vigente;
  - para una exclusión («no come X») sirve una revisión o una **lista de ingredientes completa** publicada en el producto;
  - en esa lista, la palabra excluida se busca como siempre.
- **Decisión D14-01 (pendiente del propietario):** hoy todas las exclusiones («No me gusta (nunca)», «No come (nunca)») se
  tratan como **estrictas**, porque no existe un campo de preferencia flexible. Crear ese campo sería una función nueva,
  fuera del mandato.
- **Efecto medido (ALC-R14, 1.560 recetas del recetario):** ver §4. Bajan las recetas compatibles con una exclusión. La causa
  son los productos procesados sin revisión, no recetas peligrosas.
- **Riesgo residual:** una lista de ingredientes publicada pero incompleta o falsa se toma como evidencia para exclusiones
  (no para alergias).

### R13-AUD-03 — composición (`COMPUESTO_TABLA` l. 9179, `tablaVerificada` l. 9182, `palabraNeutra` l. 9232, `listaIngredientes` l. 9237, `simpleIdentificado` l. 9245, `clasificaComposicion` l. 9255)
- **Antes:**
  - cualquier texto valía como lista de ingredientes;
  - toda palabra con dígitos era «neutra» («mani2» se ignoraba);
  - el nombre original no se revisaba;
  - el prefijo `fdc:` bastaba como evidencia de alimento de tabla.
- **Después:**
  - **Lista de ingredientes:** solo vale una lista real (ítems de al menos 3 letras, sin comodines como «varios», «etc.»,
    «condimentos» o «aditivos»).
  - **Palabras neutras:** solo números y medidas, códigos de hasta 2 letras con dígitos, y palabras de 1–2 letras (salvo «té»).
  - **Nombre original:** no puede tener señales de producto compuesto o elaborado, en español ni en inglés («Chicken
    teriyaki», «nuggets»).
  - **Alimento de tabla:** se verifica contra el catálogo (mismo nombre y nombre original) o contra la fuente «FDC <id>» / INTA.
  - **Alimentos compuestos de tabla** (pan, caldo, salsa, polvo de hornear…) son «procesados»; la categoría sola no es evidencia.
- **Rutas (A.4):** recetas, planificador, menú barato (`restriccionProductoMenu`), tienda, sustituciones y sincronización usan
  `compatibilidad` / `clasificaComposicion`, que es una sola regla.
- **Pruebas:** SEG-R14 A.3.1–A.3.15 y A.3.13b; regresión ETQ-R10/R11/R12, ALE-R7, CMP-R13.
- **Riesgo residual:** un código corto con significado (p. ej. «B12») se toma como neutro.

### R13-AUD-04 — inventario y finanzas (`asignaInventario` l. 2713, `comidaPlanCocinada` l. 2854, `uneLote` l. 2821, `descuentaReceta` l. 2862, `lineaMarcada` l. 6104, `resumenCompra` l. 6286)
- **Antes:** `lineaMarcada` tomaba la cantidad **comprada** como si siguiera en la despensa. Caso del mandato: se compraron
  100 g a $500 y el lote se consumió o reservó; el plan pide 100 g y el pendiente salía $0.
- **Después:**
  - Se distinguen cinco cantidades: comprado / consumido para el plan (`planUsos`, unido entre equipos) / consumido fuera del
    plan / reservado / disponible.
  - No cubren lo que pide el plan:
    - un lote agotado, reservado, vencido, por revisar, no verificado o borrado;
    - una marca sin lote;
    - una marca antigua sin cantidad.
  - En el caso del mandato, el **pendiente es $500**.
  - Hay un solo motor: lista, cotización del plan y finanzas dan la misma cifra.
- **Pruebas:** INV-R14 B.1–B.18 (variantes: otra semana / congelado, envase entero, receta modificada, mismo gramo dos veces,
  dos equipos).
- **Riesgo residual:** un consumo antiguo sin vínculo con el plan cuenta como hecho fuera del plan. Es conservador: puede
  pedir comprar de nuevo.

### R13-AUD-05 — planificador (`estadoPlanActual` l. 10363, tarjeta l. 10433; menú barato l. 2492)
- **Antes:**
  - una semana que no pasaba su propia revisión (porciones inválidas, comida que no alcanza a un protegido) se mostraba
    como «✨ Semana armada», sin advertencia;
  - el menú barato sin productos seguros decía «baja la proteína».
- **Después:**
  - La semana tal como está pasa por `verificaCandidato`. Si no pasa, aparece el aviso «no la presento como un plan válido»
    con sus motivos.
  - Cuatro estados separados (`data-estados-plan`): generado · revisión del plan · presupuesto · adecuación nutricional
    (sin protocolo = «sin confirmar»).
  - En el menú barato: «No hay un menú seguro con los productos disponibles», con la causa (etiquetas sin revisar).
- **Pruebas:** PLA-R14 C.13.1–C.15.3.

### R13-AUD-06 — perfiles × presupuesto
- **Matriz:** 3 perfiles (adulto, menor de 12, embarazo) × 4 presupuestos ($0, sin configurar, ajustado $15.000, sin límite)
  = 12 casos (PLA-R14 C.17). En todos:
  - nada queda «apto»;
  - los perfiles protegidos tienen metas nulas;
  - el presupuesto se muestra según su estado;
  - ninguna porción queda bajo las del hogar;
  - con presión de precio, la cobertura no baja.
- **E.28:** hogar con un menor (10 años): el reparto alcanza y la semana pasa su revisión.
- No hubo que cambiar código. En la versión base estos casos ya pasaban (control positivo).

### R13-AUD-07 — `FALLO_SECCION` (`persisteFallo` / `cargaFallo` l. 1236; `aplicaSeccion0`; reconexión l. 7438)
- **Antes:**
  - la marca vivía solo en memoria;
  - se vaciaba al cambiar de cuenta;
  - `guardar()` la borraba **antes** de escribir, y también con los guardados automáticos al abrir la app (R14-NEW-03).
- **Después:**
  - la marca es de cada cuenta y se guarda en su espacio (`ma_8/<dueño>/fallo_sec`);
  - solo se suelta cuando lo recibido se aplica y se guarda;
  - al reconectar, una sección fallida se vuelve a bajar aunque la revisión del servidor no haya cambiado.
- **Pruebas:** PER-R14 D.19.1–D.20.2; SEC-R13 3.5 y 3.9 reforzadas.
- **Riesgo residual:** si tampoco se puede guardar la marca, vive solo en memoria mientras la pestaña esté abierta.

### R13-AUD-08 — memoria de cuentas inactivas (`memoriaSinCopia` l. 1204, `pintaEstadoGuardado`)
- **Antes:** el aviso al cerrar o recargar miraba solo la cuenta activa.
- **Después:**
  - también se cuentan los cambios solo en memoria de otras cuentas;
  - el estado dice «Otra cuenta tiene cambios…» sin decir cuál ni qué cambió;
  - el respaldo de emergencia sigue trayendo solo la cuenta activa (D.22, control).

### R13-AUD-09 — historial de consumos en una sola copia (`masConsumido` l. 7227) y R13-NEW-02 (`limpiaSucio` / `mezclaSync` l. 6579)
- **Lote con historial en una sola copia.**
  - *Antes:* si solo una copia del lote tenía historial (base + eventos), se elegía por cantidad y el historial y su
    vínculo con el plan se perdían.
  - *Después:* se conserva el historial. Si la otra copia dice que queda menos, la cantidad queda **por revisar** y no se
    usa como stock.
- **R13-NEW-02.**
  - *Causa raíz (R14-NEW-02):* la marca «falta subir» era `1` y al combinar con la copia guardada se **unía** siempre, así
    que la marca borrada volvía. Afectaba a cualquier sección; se notaba en «prefs».
  - *Después:* la marca guarda el momento en que se hizo, y cada sección guarda hasta cuándo quedó confirmada
    (`SYNC.limpio`). Las marcas anteriores no reviven y las posteriores se conservan.
- **Pruebas:** PER-R14 D.23.1–D.24.3.
- **Riesgo residual:** si otra pestaña marcó justo antes de un sellado y sus datos aún no llegaban, esa pestaña lo sube en
  su propia sincronización.

### R13-AUD-10 — textos y pruebas
- **E.25:** la comparación imposible (`no_verificable`) ahora se dice (l. 10471). Ya se decían la inconclusa y los precios
  desconocidos («≥», cuántos faltan).
- **E.26:** un resumen de una versión anterior, sin `maxEstado`, ya no muestra «máximo $0». Dice que no quedó registrado
  (l. 10438).
- **E.27:** pruebas históricas más estrictas, sin quitar aserciones:
  - SEC-R13 3.5: un guardado local no borra el fallo;
  - SEC-R13 3.9: la segunda sincronización resulta y la despensa queda guardada;
  - SEC-R13 3.10: el 409 ocurrió de verdad y el cambio posterior llegó;
  - CON-R13 7.6: la semana que queda pasa su revisión.
- **E.28:** procedencia de tablas nutricionales (`tablaVerificada`) y hogar con un protegido (TXT-R14 E.28).
- **E.29:** fallos de la versión base separados en dos tipos (§3).

## 2. Hallazgos nuevos (R14-NEW-NN)

| ID | Gravedad | Hallazgo | Estado |
|---|---|---|---|
| R14-NEW-01 | P1 | Con la regla estricta, un hábito como «baja en carbohidratos» (que no excluye nada) se trataba como dieta que exige etiqueta revisada y cambiaba el plan, también el de un menor. Lo detectó `tests/test_qa_perfiles.py`. | corregido (`estiloExcluye`, l. 9271) |
| R14-NEW-02 | P2 | Causa raíz de R13-NEW-02: la marca «falta subir» se unía al combinar y no se podía borrar (cualquier sección). | corregido |
| R14-NEW-03 | P1 | Los guardados automáticos al abrir la app borraban la marca de fallo (D.20.1). | corregido |
| R14-NEW-04 | P2 | Menú barato sin productos seguros sugería «baja la proteína» en vez de decir que no hay menú seguro (R4-08). | corregido |
| R14-NEW-05 | P2 | La regla estricta reduce las recetas compatibles con exclusiones (§4): la persona debe revisar etiquetas. | documentado; D14-01 pendiente |
| R14-NEW-06 | P2 | Comparación de costo `no_verificable` sin texto (E.25.1). | corregido |
| R14-NEW-07 | P2 | Resumen antiguo sin `maxEstado` mostraba «máximo $0» (E.26.1). | corregido |

## 3. Antes / después (ronda14 sobre `1ca00aa` vs. esta entrega)

Las cifras salen de `qa/fase3/regresion_r14/resultado_ronda14_antes.json` y `resultado_ronda14.json` (§5).

**E.29 — tipos de fallo en la versión base:**
- **Defecto real** (la base hace algo incorrecto):
  - SEG A.1, A.2 y A.3;
  - INV B.*;
  - C.13.1;
  - D.19.1, D.19.3, D.20.1, D.21.1, D.21.2, D.23.1, D.23.3;
  - D.24.1 (la marca pendiente nunca se limpiaba);
  - E.25.1, E.26.1.
- **Campo o función nueva** (en la base no existe, no es un defecto):
  - C.13.2 y C.14 (`valido` / `estadosPlan`);
  - D.24.3 (`limpiaSucio`).
- **Cambio de diseño intencional:** D.19.2 (en la base, guardar soltaba la marca).
- **Efecto de otra corrección:**
  - C.15.2: en la base sí había menú, porque no existía la regla estricta;
  - D.24.2: la marca nunca se limpiaba (es el mismo defecto que D.24.1).

## 4. Alcance de la regla estricta (ALC-R14)

Recetas del recetario (1.560) compatibles con cada restricción. Las cifras salen de ALC-R14 en
`resultado_ronda14(_antes).json`.

| Restricción | `1ca00aa` | esta entrega |
|---|---|---|
| sin restricciones | 1.560 | 1.560 |
| alergia maní | 1.556 | 1.205 |
| excluye leche | 938 | 714 |
| excluye cebolla | 892 | 681 |
| vegana | 164 | 124 |
| todas a la vez | 85 | 64 |

La baja se explica casi entera por «producto envasado sin revisar»: por ejemplo, 352 de las 355 recetas descartadas con
maní; las otras 3 contienen maní. Al revisar la etiqueta de esos productos en Alimentos, las recetas vuelven.

## 5. Regresión completa

HTML probado: SHA-256 `00ac087a6a9e3e0015c679608810d789881d85088ef5606992d0763bf3a9a66e`, 1.025.578 bytes. La foto
congelada se probó y es idéntica al archivo de la entrega. Archivos: `qa/fase3/regresion_r14/` (JSON por suite,
`pytest.log`, `resumen.txt`).

| Suite | PASS | FAIL | NOT_RUN | BLOCKED | NO_APLICA | AUSENTE |
|---|---|---|---|---|---|---|
| ronda14 (esta entrega) | 101 | 0 | 0 | 0 | 0 | 0 |
| ronda14 sobre `1ca00aa` | 54 | 47 | 0 | 0 | 0 | 0 |
| ronda13 | 139 | 0 | 1 | 0 | 0 | 0 |
| ronda12 (repetida, §6) | 159 | 0 | 0 | 0 | 1 | 0 |
| ronda11 | 65 | 0 | 0 | 0 | 0 | 0 |
| ronda10 | 71 | 0 | 0 | 0 | 0 | 0 |
| ronda9 | 55 | 0 | 0 | 0 | 0 | 0 |
| ronda8 | 288 | 0 | 0 | 1 | 3 | 1 |
| ronda7 | 111 | 0 | 0 | 1 | 0 | 0 |
| ronda6 | 78 | 0 | 1 | 2 | 0 | 0 |
| ronda5 | 53 | 0 | 1 | 1 | 0 | 0 |
| ronda4 | 82 | 0 | 4 | 1 | 0 | 0 |
| ronda3 | 100 | 0 | 1 | 1 | 0 | 0 |
| matriz (34 casos) | 26 | 2 (C01, C02: calendario 2027, PR #5; sin cambio) | 5 | 1 | 0 | 0 |
| pytest | 93 | 0 | — | — | 1 omitida | — |

- La primera pasada de la ronda 12 dio 158 PASS / 1 FAIL (PEN-R12 D.3 409, §6).
- Los NOT_RUN, BLOCKED, NO_APLICA y AUSENTE son los mismos de las rondas anteriores: D1 real, Safari, lector de pantalla y
  versiones sin la función.

## 6. Pruebas históricas modificadas

El diff completo está en `qa/fase3/regresion_r14/diff_pruebas_historicas.patch` (contra `5f4ea17`). Ninguna tolerancia
cambió y no se quitó ninguna aserción. Razones:
- **Fixture `qa-k`:** el nombre «Producto QA con precio» pasa a «Arroz blanco QA» (16 lugares). El nombre anterior parecía
  un producto procesado sin revisión y la regla estricta lo excluía. El valor esperado no cambia.
- **r8/15, r8/16, r10/02:** nombres de alimentos sintéticos simples («… QA» en vez de «QA sim» / «Hojuelas QA10 de arroz»),
  por la misma razón.
- **r8/17 recorrido 5:** el fixture crea el lote como el botón real «Comprado» (`compraADespensa`) y lo guarda.
- **r13/02 «2.excl»:** espera «no» (regla estricta) y agrega el control «2.excl-ok» (con revisión → compatible).
- **r13/04 4.6:** cocina con el botón real (`#descuenta-desp`) en vez de escribir la cantidad. El esperado no cambia.
- **ronda3 «marcado sin pago»:** una marca antigua sin cantidad ya no cubre el plan. Se sigue exigiendo que el monto no
  desaparezca y no se cuente dos veces.
- **r13/03 3.5, 3.9, 3.10 y r13/07 7.6:** más estrictas (E.27).
- **r12/04 PEN-R12 D.3 (409):** esa prueba aceptaba que la marca «pendiente» siguiera puesta después de una subida
  **exitosa**. Eso solo pasaba por el defecto R13-NEW-02. Ahora:
  - si la sincronización falla, debe seguir pendiente, como antes;
  - si termina bien (409 → bajar, combinar y subir), debe quedar limpia.
  - Con 500 no cambia nada.
  - En la regresión, la ronda 12 se volvió a correr después de este ajuste: 159 PASS / 1 NO_APLICA.
- **tests/test_db.py:** la estructura usa `asignaInventario` (2 llamadas) y `tengoEnCasaPara` (1). Las fixtures de tabla
  llevan su fuente «FDC <id>».
- **tests/test_qa_fase2.py:** la firma de `descuentaReceta` tiene un 4.º parámetro.

## 7. Bloque F

- **F.31 `PROTO_MINIMO_GLOBAL`:** sigue sin definirse (inactivo). Quitar la variable **no** baja el mínimo por cuenta
  (`sync2_proto`, `worker/index.js` l. 44/155/182): una cuenta donde ya escribió la versión 8 sigue rechazando versiones
  anteriores (426), haya o no variable global.
- **F.32 D1 real:** solo en infraestructura de prueba **separada**, con autorización del propietario:
  - una base D1 nueva (p. ej. `pn-prueba-d1`) y un Worker de prueba con su propio nombre;
  - nunca la base de producción;
  - pruebas: W1–W6 de PRO-R13 y SYNC/PER-R14 contra esa URL;
  - costo esperado $0 (plan gratuito), pero **requiere autorización** antes de crear nada.
- **F.33 versión de prueba para teléfono:** HTTPS aislado con datos sintéticos.
  - Propuesta: un proyecto Cloudflare Pages de prueba (`pn-prueba`), separado de producción, con el Worker y la D1 de F.32.
  - Antes de abrir, se cargan datos sintéticos (ningún dato real).
  - **No se desplegó:** requiere autorización.
- **F.34 pruebas manuales (no hechas por mí; las hace una persona):**
  1. **iPhone + Safari + VoiceOver** (Ajustes → Accesibilidad → VoiceOver):
     - abrir la versión de prueba;
     - recorrer con deslizamiento: pestañas, «Armar semana», tarjeta de la semana (deben leerse los 4 estados), lista de compras;
     - marcar «Comprado» en un producto de 100 g; cocinar su receta fuera del plan; comprobar que la lista vuelve a pedirlo
       (caso $500);
     - activar el modo avión, cambiar el presupuesto, volver a conectar y comprobar que el cambio llega a otro equipo.
  2. **Android + Chrome + TalkBack** (Ajustes → Accesibilidad → TalkBack): el mismo recorrido; además, cerrar la pestaña
     con un cambio sin guardar y ver si aparece el aviso.
  3. **Computador + NVDA + Chrome/Firefox:**
     - recorrer con Tab y flechas;
     - comprobar que los avisos (`role="alert"` / `role="note"`) se anuncian;
     - abrir el menú barato con un hogar que excluye «colun» y comprobar que dice «No hay un menú seguro».
  4. En cada paso anotar: aparato, versión del sistema y del navegador, qué se oyó y qué falló. Sin datos personales.

## 8. Riesgos abiertos

- D14-01 (exclusiones flexibles) es decisión del propietario.
- D14-02: ¿«no come leche» incluye queso, yogur y mantequilla? Hoy no (§9). Lo decide el propietario.
- Listas de ingredientes publicadas pero incorrectas valen como evidencia para exclusiones (no para alergias).
- Códigos cortos con significado se toman como neutros.
- Consumos antiguos sin vínculo cuentan como hechos fuera del plan (pueden pedir comprar de nuevo).
- Marca de fallo sin almacenamiento: vive solo en memoria.
- Carrera entre pestañas al limpiar «falta subir» (la otra pestaña lo sube en su sincronización).
- Sin pruebas en Safari/WebKit, teléfonos reales, lectores de pantalla ni D1 real.
- La aplicación **no** se declara terminada: pasar las pruebas ejecutadas no lo demuestra.

## 9. Auditoría interna posterior a la entrega (sin la auditoría externa)

El propietario avisó que la auditoría externa no estaba disponible por ahora. Hice yo mismo la revisión que se le iba a
pedir, con casos **adversos** contra las reglas nuevas de esta ronda: grupo `AUD-R14`, archivo
`qa/fase3/r14/07_auditoria.mjs`, 16 casos. Cada caso adverso tiene su control positivo. Los esperados salen de la regla del
propietario: lo que no se puede asegurar no se ofrece.

| ID | Gravedad | Hallazgo | Origen | Corrección (línea) |
|---|---|---|---|---|
| R14-NEW-08 | P0 | «Pollo ma ni» (el alérgeno partido en trozos de 1–2 letras) se daba por simple y compatible con maní. La regla nueva «toda palabra de 1–2 letras es neutra» lo permitía. | **regresión de esta ronda** (en `1ca00aa` pasaba) | una palabra suelta de 1–2 letras sigue siendo neutra (ningún alérgeno ni excluido tiene menos de 3 letras), pero **varios trozos cortos seguidos** hacen que el nombre no sea simple (`trozosCortos`, l. 9240) |
| R14-NEW-09 | P0 | Un carácter invisible dentro del alérgeno («ma\u200bní») lo escondía. | regresión de esta ronda (misma causa) | `sinTildes` quita los caracteres invisibles (l. 3435) |
| R14-NEW-10 | P0 | Una letra de otro alfabeto que se ve igual («mаní» con «а» cirílica) lo escondía. | regresión de esta ronda (misma causa) | `textoLegible` (l. 9239): un nombre así no es «simple» y una lista así no es lista |
| R14-NEW-11 | P1 | La **variedad** no se buscaba: «Palta» · «con camarón» pasaba con alergia a crustáceos, y «Tomate» · «con cebolla» con la exclusión de cebolla. | ya en `1ca00aa` | `textoSeguridad` incluye la variedad (l. 9380) |
| R14-NEW-12 | P1 | Una preparación propia «pollo, salsa» o «masa, relleno» contaba como lista de ingredientes completa. Un ingrediente compuesto sin decir cuál puede esconder cualquier alérgeno. | ya en `1ca00aa` | `COMPUESTO_ING` (l. 9244); «salsa de tomate» sigue valiendo |
| R14-NEW-13 | P1 | Una lista publicada en inglés («water, salt, onion powder») valía como evidencia para la exclusión de cebolla, que se busca en español. | ya en `1ca00aa` | `listaEnEspanol` (l. 9247) en la evidencia de exclusiones (l. 9435) |
| R14-NEW-14 | P2 | Una alternativa de menú por tienda que no pasaba la revisión de la semana mostraba la misma pastilla que una válida. | ya en `1ca00aa` | `estadoAlternativa` aplica `verificaCandidato` → «No pasó su revisión» (l. 10402) |

**Resultados de `AUD-R14`** (JSON en `qa/fase3/regresion_r14/`):
- en esta versión: 16 PASS;
- en `1ca00aa`: 9 PASS / 7 FAIL (AUD.4, 6, 7, 9, 10, 12, 14).
  - AUD.4 es un control: en la base, «Huevo XL» quedaba como desconocido. Por eso se agregó la regla de 1–2 letras, que causó
    R14-NEW-08.
  - AUD.1–3 pasaban en la base y fallaban con la primera versión de esta ronda.
- **Primer intento de arreglo, descartado:** aceptar solo una lista cerrada de tallas («XL», «AA»). La regresión mostró que
  así cualquier sigla suelta («Arroz QA») quedaba «desconocida»: 11 fallos en las rondas 4, 5, 7, 8 y 11. La regla final
  (trozos cortos **seguidos**) cierra el hueco sin ese efecto.

**Regresión completa después de la auditoría interna** (`qa/fase3/regresion_r14/auditoria_interna/`):
- HTML final: SHA-256 `bc1c5e93cc326fce0e03343b3c4555e0f93ed13e4dc3873ca808abfa7a458d0e`, 1.028.750 bytes.
- ronda14 completa (7 grupos, 117 verificaciones):
  - sobre el HTML final: 117 PASS;
  - sobre `1ca00aa`: 63 PASS / 54 FAIL.
- ronda3 … ronda13 sin FAIL. Mismos NOT_RUN, BLOCKED, NO_APLICA y AUSENTE que en §5.
- matriz: 26 PASS / 2 FAIL (C01, C02, sin cambio).
- pytest sobre el HTML final: 93 + 1 omitida.
- Las rondas 3 … 13 y la matriz se corrieron sobre una foto que difiere de la final en **una sola cosa**: la definición de
  `textoLegible` se movió dentro del bloque del planificador (2 líneas, mismo contenido). Ese cambio salió porque pytest, que
  extrae ese bloque aparte, no la encontraba. Después del cambio, ronda14 y pytest se repitieron sobre el HTML final.

**Alcance:** ALC-R14 no cambió (maní 1.205, leche 714, cebolla 681, vegana 124, todas 64). Estas correcciones no quitaron
recetas del recetario.

**Riesgos que siguen abiertos:**
- `LISTA_OTRO_IDIOMA` y `COMPUESTO_ING` son listas cerradas de palabras: una lista en otro idioma con palabras que no están
  en la lista, o un compuesto con otro nombre, no se detecta.
- La exclusión «leche» se busca como palabra. Comprobado con un alimento sintético copiado de la tabla (fdc:2346384, «Queso
  cottage, entero…»):
  - con «no come leche» la receta sale **compatible**;
  - con **alergia** a la leche sale **no** («contiene leche»).
  - Si «no come leche» debe incluir los lácteos, lo tiene que decidir el propietario (decisión D14-02). No lo cambié.

## 10. Auditoría 2: revisión independiente punto por punto (pedido del propietario)

El propietario pidió revisar con más detalle los seis puntos de la auditoría externa. Busqué lo que la auditoría interna
(§9) **no** cubría. Nuevo grupo de pruebas: `AUD2-R14`, archivo `qa/fase3/r14/08_auditoria2.mjs`, 52 verificaciones. Cada
caso adverso tiene su control positivo. Los esperados salen de la regla del propietario («alergias y exclusiones son
obligatorias»: lo que no se puede asegurar no se ofrece; un cambio guardado llega a la cuenta), no del código.

Versiones comparadas:
- **rama** = esta versión;
- **0a9ad58** = entrega anterior de la ronda 14 (con la auditoría interna);
- **1ca00aa** = base de la ronda 14.

### 10.1 Defectos confirmados (reproducidos y corregidos)

| ID | Gravedad | Hallazgo | Cómo se reproduce | Causa | Origen | Corrección (línea) | Prueba negativa |
|---|---|---|---|---|---|---|---|
| R14-AUD-01 | P0 | Faltaban palabras en las listas cerradas de alérgenos: «cacahuete», «ajonjolí», «requesón», «mozzarella», «parmesano», «cheddar», «panko», «salvado», «mote», «castaña», «sierra», «pez espada», «mahi mahi», «picoroco», «gambas», «soymilk», «dumplings», «gyozas», «tortitas», «batido»… | Preparación propia «pollo, cacahuetes» con alergia a maní → compatible | Listas cerradas incompletas (`ALERGENO_PAL`, `ALERGENO_PLATOS`) | ya en 1ca00aa | palabras agregadas (l. 9135–9160) | AUD2.1a–1o (control 1p) |
| R14-AUD-02 | P0 | La **categoría** no contaba: «Filete» o «Posta» en Pescados con alergia a pescado, «Codorniz» en Huevos con alergia a huevo, «Semillas» (sin decir cuáles) con alergia a sésamo → compatibles y «simples» | Alimento a mano «Filete», categoría Pescados, alergia pescado → compatible | El alérgeno se buscaba solo en el texto; el nombre no lo decía | ya en 1ca00aa | `alergenoPorCategoria` (l. 9337): Pescados = pescado (salvo lo identificado como marisco), Huevos = huevo, Lácteos = leche; en esas categorías el nombre debe nombrar el alimento para ser «simple» (l. 9280–9284) | AUD2.2a–2d (controles 2e, 2f) |
| R14-AUD-03 | P1 | Dietas: una preparación «arroz, leche, azúcar» pasaba como **vegana**; «arroz, costilla, papa» y «gallina, papa, zapallo» como **vegetarianas** | Integrante vegana + preparación con leche → compatible | La lista vegana no tenía la leche; `CARNE_PAL` no tenía cortes ni aves | ya en 1ca00aa | vegana incluye la lista de la leche, sin contar la leche **vegetal** (`VEGETAL_RE`, l. 9330); cortes y carnes agregados (l. 9341) | AUD2.3a–3c (control 3d) |
| R14-AUD-04 | P0 | Restricción escrita en **plural** o como **grupo**: alergia «Huevos» + «mayonesa»; exclusión «Cebollas» + «Cebolla»; «nuez» + «Nueces»; «frutos secos» + «Nuez»; «lácteos» + «Queso» → compatibles | Alergia escrita «Huevos», preparación «papa, mayonesa» → compatible | La palabra se buscaba tal cual («huevos» no es una llave de la lista; «cebollas» no calza con «cebolla») | ya en 1ca00aa | `singularR`, `palAlergia`, `palExcluye` (l. 9317–9328) en recetas, menú y tienda (l. 2433, 9453, 9497). La exclusión de un alimento único («leche») **no** se amplía: es D14-02 | AUD2.4a–4e (control 4f) |
| R14-AUD-05 | P0 | Entradas **reales** de la tabla USDA que son platos o productos de marca pasaban como alimento simple: batidos de comida rápida, «BURGER KING batido», «pollo a la parmesana», «tortitas de jaiba, receta casera», «Lean Pockets», «Vitasoy Soymilk», «Harina, castaña», «Dorado» (mahi mahi), «Pez espada» | Copiar fdc:175102 (batido) a una receta, alergia leche → compatible | `COMPUESTO_TABLA` no tenía batido, guiso, dumpling, «receta casera», restaurante…; el nombre de marca en mayúsculas no contaba | ya en 1ca00aa | `COMPUESTO_TABLA` ampliado y `MARCA_ORIGINAL` (l. 9191, 9201) | AUD2.5a–5h (control 5i) |
| R14-AUD-06 | P1 | Listas de ingredientes que esconden un compuesto: «pollo con salsa», «pollo + salsa», «salsa casera», «especias varias», «aromas naturales» valían como listas completas | Preparación «pollo, salsa casera», alergia maní → compatible | `COMODIN_ING` y `COMPUESTO_ING` comparan el elemento entero; «con», «+» y un calificativo vago al final lo dejaban pasar | ya en 1ca00aa | «con», «+» y «&» separan; `VAGO_ING` quita calificativos vagos antes de comparar (l. 9254, 9264) | AUD2.6a–6e (control 6f) |
| R14-AUD-07 | P1 | **Dos pestañas**: un cambio hecho en la pestaña 2 no llegaba nunca a la cuenta si la pestaña 1 sincronizaba justo antes de que la 2 escribiera sus datos y la 2 se cerraba | Pestaña 2 cambia el presupuesto; pestaña 1 sincroniza enseguida; se cierra la 2 → el otro equipo sigue con el valor viejo | La marca «falta subir» se escribe 250 ms antes que los datos; la sincronización de la pestaña 1 (R13-NEW-02, `limpiaSucio` con `t0`) la borraba sin haber visto los datos | **regresión de esta ronda**: en 0a9ad58 falló 3 de 3 intentos; en 1ca00aa pasó 3 de 3 | al recibir datos de otra pestaña se vuelve a marcar la sección (l. 11487) | AUD2.7a (3 intentos; control 7b) |
| R14-AUD-08 | P2 | Vista **Mes/Quincena** y tarjeta de **semanas guardadas**: una semana guardada con una receta que hoy no cumple una alergia (anotada después) se mostraba sin aviso, como si sirviera | Guardar una semana con maní; anotar alergia a maní; ver «Mes» → la receta aparece sin aviso | Esas vistas no revisaban las restricciones (solo «Usar» la filtraba) | ya en 1ca00aa | marca «no cumple tus restricciones» y cuenta las recetas bloqueadas (l. 2392–2405, 2637) | AUD2.8a (control 8b) |

**Resultados de `AUD2-R14`** (52 verificaciones; JSON en `qa/fase3/regresion_r14/auditoria_2/`):
- rama: 52 PASS;
- 0a9ad58: 10 PASS / 42 FAIL;
- 1ca00aa: 11 PASS / 41 FAIL.
- Diferencia entre las dos versiones anteriores: AUD2.7a falla en 0a9ad58 y pasa en 1ca00aa. Esa es la regresión R14-AUD-07.
- El control AUD2.8b también falla en las versiones anteriores. No es un error de la regla: la marca que la prueba lee no
  existía antes.

**Barrido del catálogo real** (mismo método que antes; búsqueda propia de palabras de alérgenos en el nombre y el nombre
original de 13.097 entradas, sobre las entradas de tabla). Entradas marcadas que la app daba como compatibles con la
alergia:

| Alérgeno | 0a9ad58 | rama |
|---|---|---|
| leche | 46 | 12 |
| huevo | 6 | 5 |
| trigo | 11 | 4 |
| maní | 0 | 0 |
| frutos secos | 3 | 0 |
| soya | 3 | 0 |
| pescado | 5 | 3 |
| crustáceos | 1 | 1 |
| moluscos | 0 | 0 |
| sésamo | 0 | 0 |

Revisé a mano las 25 que quedan (medición con la primera versión de las correcciones; la versión final solo quitó «batido» y «shake» de la lista de platos de la leche: esos productos de la tabla se detectan ahora como compuestos): todas son **falsas alarmas de mi buscador**. Son bebida de soya (no es leche), «milkfish»,
berenjena («eggplant»), mollejas («sweetbread»), aceitunas y manzanas silvestres («crabapples»).

**Alcance (ALC-R14 y recetario, 1.560 recetas)**, antes (0a9ad58) → rama:
- maní 1.205 → 1.204;
- leche 714 → 714;
- cebolla 681 → 680;
- vegana 124 → 125;
- todas 64 → 64.

Recetas que cambiaron, revisadas una por una:
- +1 rechazada con cualquier restricción: «Smoothie de mango y kéfir». Su kéfir es de marca (LIFEWAY, en mayúsculas en la
  tabla), así que ahora pide revisar la etiqueta;
- +1 vegana: «Manzana con mantequilla de maní». La mantequilla de maní es vegetal.
- Descarté un primer intento que agregaba «tortilla» a la lista del huevo. Marcaba 34 wraps y quesadillas (tortilla de
  trigo) como si tuvieran huevo. Lo detectó esta misma medición.

### 10.2 Sospechas y riesgos (no confirmados como defecto, sin corregir)

- **S-01 (P2):** la misma comida del plan, cocinada en dos equipos sin conexión, queda dos veces en `planUsos`.
  - El dinero sale bien: pendiente $0 en los dos.
  - El lote queda en 0 g con «revisar cantidad».
  - No se puede saber si la persona cocinó dos veces. No lo cambié.
- **S-02:** las listas siguen siendo cerradas. Un nombre de especie, marca o idioma que no esté en ellas no se detecta. El
  barrido del catálogo solo cubre lo que mi buscador reconoce.
- **S-03:** la regla de marca usa el nombre original en mayúsculas de USDA.
  - No ve una marca escrita en minúsculas.
  - Siglas nuevas en mayúsculas pueden marcar de más.
- **S-04:** dejé fuera palabras ambiguas porque marcarían de más:
  - «tortilla» (de huevo en Chile, de trigo en México);
  - «dorado/dorada» (pez o «papas doradas»).
  - En cambio, «mote» ahora cuenta como trigo, aunque el «mote» de maíz no lo tiene. Ahí preferí descartar de más.
- **S-05:** con la corrección de R14-AUD-07, la pestaña que recibe datos de otra vuelve a revisar esa sección. Esto agrega
  consultas de sincronización, pero sin subir nada si no hubo cambio. No vi fugas entre cuentas: el aviso entre pestañas
  solo se acepta con el prefijo del mismo propietario.
- **Puntos revisados sin defecto nuevo:**
  - 100 g comprados en $500 y consumidos: pendiente $500 (ronda 14, bloque B, sigue en PASS).
  - Perfiles protegidos en «menú barato»: «apto» pasa a «no confirmado» (sin cambio).
  - `FALLO_SECCION` por cuenta (bloque D, sigue en PASS).

### 10.3 Revisión del diff de pruebas históricas (punto 5)

Revisé `qa/fase3/regresion_r14/diff_pruebas_historicas.patch` (23 archivos):
- Las aserciones de r13/03 (3.5, 3.9, 3.10) y r13/07 (7.6) quedaron **más estrictas** (se agregaron condiciones).
- Cambiaron cuatro valores esperados, cada uno con su motivo escrito en la prueba:
  - marca antigua sin cantidad: 20.000 «por comprar» en vez de «marcado sin pago». Se sigue comprobando que el monto no
    desaparezca ni se cuente dos veces;
  - PEN-R12 D.3: dependía del defecto R13-NEW-02;
  - pytest `asignaInventario`: el conteo de llamadas cambió por el nuevo motor;
  - R9-06.
- **Posible debilitamiento (bajo):** se cambió el nombre de alimentos de prueba con referencia `fdc:` inventada.
  - Cambios: «Producto QA con precio» → «Arroz blanco QA» y «Hojuelas QA10 de arroz» → «Arroz QA10».
  - Esas pruebas son de dinero y de precios por código de barras, no de composición, así que siguen probando lo mismo.
  - Pero ya no pasan por un alimento «de composición desconocida». Ese camino sigue cubierto en r13/02 y en AUD-R14 /
    AUD2-R14.
- No encontré aserciones eliminadas ni tolerancias cambiadas.

### 10.4 Opinión sobre las decisiones pendientes (punto 6)

Las dos las decide el propietario; aquí no cambié ninguna.
- **D14-01 (exclusiones flexibles):** recomiendo dejar la regla estricta como está.
  - La regla del proyecto dice que las exclusiones son obligatorias.
  - Si se quiere un «prefiero evitar» que no bloquee, sería un campo nuevo, es decir una función nueva. Necesita la
    autorización del propietario.
- **D14-02 (¿«no come leche» incluye los lácteos?):** recomiendo que **sí**, por seguridad, con el aviso «incluye queso,
  yogur, mantequilla y crema».
  - En el uso diario, quien «no come leche» casi siempre evita también sus derivados.
  - Hoy, quien escriba «lácteos» ya queda cubierto (R14-AUD-04), pero quien escriba «leche» no.
  - Mientras el propietario no decida, la regla sigue como está.

### 10.5 Problemas que causé yo y que la regresión detectó (ya corregidos)

- **Primer intento con «batido», «malteada» y «shake» en la lista de platos de la leche.** El control R8-03 de la ronda 9
  falló: un batido casero declarado «agua, avena» quedaba prohibido con alergia a la leche en 6 rutas y permitido en las
  otras 8 (rutas distintas entre sí).
  - Decisión: esos nombres se quitaron de la lista de platos.
  - Los batidos de la tabla USDA se detectan como **producto compuesto** (`COMPUESTO_TABLA`), así que piden revisar la
    etiqueta.
  - Las pruebas AUD2.5a y 5b siguen en PASS.
- **pytest `test_alergias_sin_falsos_negativos_conocidos`** extrae el tramo `ALERGENO_PAL … CARNE_PAL`. Las funciones nuevas
  estaban después de ese tramo y no las encontraba. Las moví antes de `CARNE_PAL` (mismo contenido).

### 10.6 Regresión completa (HTML final)

Evidencia en `qa/fase3/regresion_r14/auditoria_2/`.
- HTML final: SHA-256 `822e7253a51874f610a8abb202cf0a1fe9cfdc083fe80cda1cdbddc387d375be`, 1.037.863 bytes. Módulo de datos
  sin cambio.
- ronda14 completa (8 grupos, 169 verificaciones):
  - en esta versión: 169 PASS;
  - en `1ca00aa`: 74 PASS / 95 FAIL.
- ronda3 … ronda13 sin FAIL:
  - ronda13: 139 + 1 NOT_RUN;
  - ronda12: 159 + 1 NO_APLICA;
  - ronda11: 65;
  - ronda10: 71;
  - ronda9: 55;
  - ronda8: 288 + 3 NO_APLICA + 1 BLOCKED + 1 AUSENTE;
  - ronda7: 111 + 1 BLOCKED;
  - ronda6: 78 + 1 NOT_RUN + 2 BLOCKED;
  - ronda5: 53 + 1 NOT_RUN + 1 BLOCKED;
  - ronda4: 82 + 4 NOT_RUN + 1 BLOCKED;
  - ronda3: 100 + 1 BLOCKED + 1 NOT_RUN.
- matriz: 26 PASS / 2 FAIL (C01, C02, sin cambio: calendario 2027) / 5 NOT_RUN / 1 BLOCKED.
- pytest: 93 + 1 omitida.
- Sigue sin probarse en Safari/WebKit, teléfonos reales, lectores de pantalla y D1 real.
- Pasar estas pruebas **no** demuestra que la aplicación esté terminada.

## 11. Auditoría 3: autoauditoría de la auditoría 2 (hallazgos R15-AUD-NN)

El propietario pidió que revisara yo mismo la auditoría 2 (commits `67b6352` y `934c501`, §10, grupo `AUD2-R14`), como auditor
independiente y con el código a la vista. Nuevo grupo de pruebas: `AUD3-R14`, archivo `qa/fase3/r14/09_auditoria3.mjs`, 18
verificaciones. Esta vez las palabras de las pruebas **no** salieron de las listas del código: son nombres chilenos comunes de
alimentos y de alergias, escritos como los escribe una persona. Por eso aparecieron huecos que la auditoría 2 no vio: sus
pruebas usaban las mismas palabras que se acababan de agregar.

Versiones comparadas:
- **rama** = esta versión (HTML `ea6e1734…`, 1.041.391 bytes);
- **934c501** = entrega de la auditoría 2;
- **0a9ad58** = entrega anterior;
- **1ca00aa** = base de la ronda 14.

### 11.1 Defectos confirmados (reproducidos, corregidos, con prueba negativa y control)

| ID | Gravedad | Hallazgo | Cómo se reproduce | Causa | Origen | Corrección (línea) | Prueba negativa |
|---|---|---|---|---|---|---|---|
| R15-AUD-01 | P0 | Nombres chilenos que pasaban como seguros en una lista de ingredientes: con alergia a **trigo/gluten**, «marraqueta», «hallulla», «dobladita», «pancitos», «espaguetis», «macarrones», «canelones», «pollo apanado», «tostadas», «churros»; con **leche**, «ricota», «chanco», «gauda», «gorgonzola», «roquefort», «emmental», «provoleta», «quesitos»; con **huevo**, «huevitos», «omelette», «leche asada»; con **pescado**, «panga», «basa», «pescada», «rollizo», «tollo», «ceviche»; con **mariscos**, «paila marina», «mariscal», «navajuelas» | Preparación propia «marraqueta, palta» con alergia a trigo → compatible | Listas cerradas; R14-AUD-01 agregó las palabras de los ejemplos y no las de uso diario en Chile. «pan» se busca como palabra entera, así que «pancito» o «marraqueta» no calzaban | ya en 1ca00aa | palabras en `ALERGENO_PAL` (l. 9139–9155) y platos en `ALERGENO_PLATOS` (l. 9157–9163) | AUD3.1a–1f (control 1g: «lechuga», «maíz tostado», «tortilla de papas», «avena tostada», «base de tomate» siguen compatibles) |
| R15-AUD-02 | P0 | La alergia escrita como se dice en Chile no protegía: «lactosa», «intolerancia a la lactosa», «APLV», «leche de vaca» → la leche entera compatible; «celíaco», «celíaca», «celiaquía», «enfermedad celíaca» → el trigo y la cebada compatibles. En el recetario real: con «lactosa» se ofrecían **493 recetas con leche**; con «celíaco», **355 recetas con gluten** | Alergia «lactosa», alimento «Leche entera» (Lácteos) → compatible | Solo se buscaba la palabra escrita; esos nombres no eran una llave ni un grupo | ya en 1ca00aa | grupos nuevos en `GRUPO_RESTRICCION` (l. 9332–9337): «lactosa», «APLV», «leche de vaca»… → leche; «celíaco/a», «celiaquía», «sin gluten» → gluten | AUD3.2a, 2b (control 2c: arroz y palta siguen compatibles) |
| R15-AUD-03 | P0 (alergia) / P1 (exclusión) | Plural en **-íes** y nombres compuestos: alergia «maníes» → el maní compatible; exclusión «ajíes» → el ají compatible; exclusión «carne de cerdo» o «chancho» → el lomo de cerdo compatible. En el recetario, «carne de cerdo» dejaba pasar **22 recetas de cerdo** | Alergia escrita «maníes», alimento «Maní» → compatible | `singularR` (R14-AUD-04) quitaba solo la «s» («manie»); una frase se buscaba entera; no había sinónimos | ya en 1ca00aa | `variantesR` (l. 9340): «-íes» → sin «es», «carne de X» → «X»; `SINONIMO_EXCLUYE` (cerdo = chancho = puerco); `palAlergia`, `llaveAlergia` y `palExcluye` usan las variantes (l. 9344–9350) | AUD3.3a, 3b (control 3c: «carne de cerdo» no quita el pollo; «ajíes» no quita el ajo) |
| R15-AUD-04 | P1 | **Regresión que causé yo en la auditoría 2.** `COMPUESTO_TABLA` contaba como preparación todo lo que dijera «guiso», «estofado», «stew» o «batido». En la tabla USDA eso es casi siempre el **método de cocción** de un alimento simple: 313 entradas pasaron a «producto envasado sin revisar» y quedaban **bloqueadas para cualquier alergia** (288 carnes cocidas, p. ej. «Pollo, pechuga, cocido, estofado»; ciruelas y damascos guisados; tomate guisado; «Mantequilla, batido»; «Cordero en cubos para guiso»). También el kiwi ZESPRI y el trigo KAMUT, por la regla de marca | Copiar fdc:171140 (pechuga de pollo cocida) a una receta, alergia a maní → no compatible | Agregué esas palabras como «plato» sin medir la tabla completa | **regresión de 67b6352**: AUD3.4a pasa en 0a9ad58 y 1ca00aa, falla en 934c501 | solo cuenta el PLATO: «guiso de…», «stew» (no «stewed» ni «for stew»), «batido de…»; se quitó «estofado»; KAMUT, ZESPRI y EMI-TSUNOMATA no son marcas de un elaborado; «topping» y «pressurized» sí son elaborados (l. 9193–9201) | AUD3.4a (control 4b: batidos de comida rápida, BURGER KING, tortitas de jaiba, sopa de guiso de ostras y, con alergia a leche, la mantequilla batida siguen bloqueados) |
| R15-AUD-05 | P2 | Vista **Mes**: la semana **actual** (primera tarjeta) mostraba una receta que ya no cumple una alergia sin ningún aviso. La vista Semana sí avisaba | Plan con «Ensalada con maní», anotar alergia a maní, abrir Mes → la primera semana sin aviso | R14-AUD-08 revisó solo las semanas siguientes (`w>0`) | ya en 1ca00aa (R14-AUD-08 incompleto) | la semana actual también se revisa y cuenta lo bloqueado (l. 2394–2402) | AUD3.5a lee el **texto visible**, no la marca interna (control 5b) |
| R15-AUD-06 | P2 (prueba) | La prueba AUD2.4g aceptaba los dos resultados y figuraba como PASS sin afirmar nada | Leer `08_auditoria2.mjs` l. 79–80 (versión 934c501) | Era «solo informativa», pero se contaba como PASS | 934c501 | queda **NO_APLICA** con el resultado de hoy, hasta que el propietario decida D14-02 (`08_auditoria2.mjs` l. 79–83) | — |
| R15-AUD-07 | P2 (registro) | §10.2 (S-05) decía que la corrección de R14-AUD-07 no sube nada si no hubo cambio. Medido: un cambio en la pestaña 2 produce **2 subidas** de esa sección (la de la pestaña 2 y otra de la pestaña que lo recibió). No hay subidas en cadena, ni conflicto, ni fuga entre cuentas (el aviso entre pestañas exige el prefijo del mismo propietario y no se aplica en modo solo lectura) | Contar los PUT `sync2/prefs` en las dos pestañas durante 25 s | La pestaña que recibe vuelve a marcar la sección; su sincronización sube lo mismo otra vez | 934c501 | se corrige el registro; la segunda subida se acepta como costo (es la que evita perder el cambio) | AUD3.6: entre 1 y 2 subidas, ninguna más en 12 s de calma, y el otro equipo recibe el cambio |

**Resultados de `AUD3-R14`** (18 verificaciones; JSON en `qa/fase3/regresion_r14/auditoria_3/`):
- rama: 18 PASS;
- 934c501: 6 PASS / 12 FAIL;
- 0a9ad58: 5 PASS / 13 FAIL;
- 1ca00aa: 5 PASS / 13 FAIL.
- AUD3.4a pasa en 0a9ad58 y 1ca00aa y falla en 934c501: esa es la regresión R15-AUD-04. AUD3.4b falla en las versiones
  anteriores a 934c501 porque ahí los batidos y platos de la tabla aún no se detectaban (R14-AUD-05).
- AUD3.5b falla en 0a9ad58 y 1ca00aa solo porque la prueba ubica la tarjeta por una marca (`data-cal-semana`) que
  agregó R14-AUD-08; lo que afirma (el aviso) se lee en el texto visible.
- AUD3.6 pasa en todas: es una guarda contra subidas en cadena, no la reproducción de un defecto.

**Recetario real (1.560 recetas), rechazadas antes (934c501) → rama** (`recetario_diferencias.json`, cada receta listada):
- maní 356 → 356; leche 846 → 846; trigo 542 → 542; gluten 708 → 708; huevo 566 → 566; pescado 562 → 562; mariscos 397 →
  397; cebolla 880 → 880; vegana 1.435 → 1.435; vegetariana 986 → 986 (sin cambio);
- **«lactosa» 353 → 846** (igual que «leche»): +493 recetas con leche que antes se ofrecían;
- **«celíaco» 353 → 708** (igual que «gluten»): +355 recetas con gluten que antes se ofrecían;
- **exclusión «carne de cerdo» 353 → 375**: +22 recetas de cerdo.
- ALC-R14 sin cambio: maní 1.204, leche 714, cebolla 680, vegana 125, todo 64 compatibles.
- Tabla USDA (8.194 entradas): «preparación o procesado» 2.542 en 0a9ad58, 3.460 en 934c501, **3.156** en la rama. Las 313
  que salieron respecto de 934c501 están en `tabla_ya_no_preparacion.json`; las revisé por categoría y por palabras de
  alérgenos. Solo 3 tienen una: el trigo KAMUT (sigue con «trigo»/«wheat») y la mantequilla batida (sigue siendo leche por
  su categoría y sus palabras). La crema batida en spray («cream topping, pressurized») sigue como elaborada.

### 11.2 Sospechas y riesgos (no confirmados como defecto o fuera del mandato; sin corregir)

- **S15-01 (= S-01, P2) · la misma comida cocinada en dos equipos sin conexión.** Queda dos veces en `planUsos`.
  - Lo que ya está bien: el dinero (pendiente $0 en los dos) y el lote, que queda en 0 g con «revisar cantidad».
  - Lo que no: lo «consumido» de ese día se cuenta dos veces.
  - Opinión: **sí es un defecto**, pero no se puede corregir borrando una de las dos, porque una familia puede de verdad
    cocinar dos veces (en dos casas). Lo correcto es conservar las dos y pedir a la persona que confirme («esta comida
    aparece cocinada en dos equipos: ¿se cocinó dos veces?»). Es un aviso nuevo: queda como **decisión D15-01** del
    propietario.
  - Prueba propuesta: dos equipos sin red cocinan `0|Almuerzo`; al sincronizar debe quedar un aviso pendiente y lo
    consumido no puede sumarse dos veces sin confirmación.
- **S15-02 (P2) · las listas siguen cerradas (causa de fondo de R14-AUD-01 y R15-AUD-01).** En una preparación propia, un
  ingrediente que el sistema no reconoce se trata como seguro. Cada auditoría encuentra palabras nuevas.
  - Corrección de raíz posible: «ingrediente no reconocido = composición desconocida» (lo bloquearía la regla estricta
    D13-01).
  - Bloquearía muchas preparaciones caseras legítimas («zapallo italiano», «cilantro»…) hasta tener un vocabulario de
    alimentos seguros. Cambia un requisito: **decisión D15-02** del propietario.
  - Prueba propuesta: una preparación con un ingrediente inventado («xyzzy») y alergia a maní no debe ser compatible.
- **S15-03 (P2) · las categorías Lácteos y Huevos cuentan aunque la etiqueta esté revisada.** Una bebida de almendra
  guardada en Lácteos, o «NotMayo» (mayonesa sin huevo) en Huevos, no se ofrece con esa alergia aunque la etiqueta revisada
  diga que no la tiene. Es descartar de más, del lado seguro.
  - Prueba propuesta: etiqueta revisada «sin leche» de «Bebida de almendra» (Lácteos), con alergia a leche, debe ser
    compatible.
- **S15-04 (P2) · «lactosa» se trata como la leche.** Un producto «sin lactosa» solo se ofrece si su etiqueta está
  revisada. Es descartar de más a propósito, y el motivo dice «contiene lactosa» o «contiene celíaco», no «contiene
  leche/gluten» (texto mejorable).
- **S15-05 (P2) · palabras ambiguas que no agregué:** «carne roja» (grupo de vacuno, cerdo, cordero…), «erizo» y «piure»
  para quien dice «mariscos» (no son crustáceos ni moluscos), «nueces» (¿solo nuez o todos los frutos secos?), «lisa» y
  «bonito» (peces, pero también adjetivos), «tortilla», «dorado». Siguen como en §10.2. Decide el propietario.
- **S15-06 (P2) · el total del Mes suma el costo de las recetas bloqueadas**, igual que el total de la semana actual. La
  lista de compras ya no las compra. Así el total queda alto (del lado prudente), pero no coincide con la lista.
  - Prueba propuesta: semana con una receta bloqueada → el total del Mes debe ser igual a lo que se compra o decir que
    incluye lo bloqueado.

### 11.3 Punto 5: ¿alguna prueba de AUD2-R14 dependía del código y no de la regla?

- **AUD2.4g** no afirmaba nada → corregida (R15-AUD-06).
- **AUD2.1a–1o:** las palabras de las pruebas eran las mismas que se agregaron al código. No dependen del código en
  ejecución, pero **no son independientes**: por eso no vieron «marraqueta», «ricota» ni «lactosa». AUD3.1 a AUD3.3 usan
  palabras de uso diario elegidas sin mirar las listas, y encontraron 30 nombres de alimentos y 12 formas de escribir una
  alergia o una exclusión que pasaban (en 934c501). «kuchen», «alfajor», «torta» y «queso chanco» ya se rechazaban; quedan
  en la prueba como guarda.
- **AUD2.8a/8b** leen una marca interna (`data-cal-bloqueadas`) creada por la misma corrección; por eso el control falla en
  las versiones antiguas. AUD3.5 lee el **texto visible**.
- **AUD2.2e y 5i** exigen además la clase interna «simple». Es más estricto que la regla (compatible), no la debilita; queda
  así.
- **AUD2.7a** depende de tiempos: en la versión sin corrección falló 1 de 3 intentos. Detecta la regresión, pero no siempre.
- No eliminé aserciones ni cambié tolerancias. Las demás pruebas de AUD2 siguen iguales.

### 11.4 Punto 6: D14-01 y D14-02

- **D14-01 (exclusiones flexibles):** sigo recomendando la regla estricta. Un «prefiero evitar» sería una función nueva.
- **D14-02 (¿«no come leche» incluye los lácteos?):** sigo recomendando que **sí**, con el aviso «incluye queso, yogur,
  mantequilla y crema».
  - Esta auditoría lo refuerza: quien escribe «lactosa», «APLV» o «leche de vaca» ya queda protegido con todos los lácteos
    (R15-AUD-02), y quien escribe «lácteos» también (R14-AUD-04). La palabra «leche», escrita como **exclusión**, es hoy el
    único caso que sigue sin incluirlos.
  - Mientras el propietario no decida, la regla sigue como está y AUD2.4g queda NO_APLICA.

### 11.5 Problemas que causé yo en esta auditoría (detectados antes de entregar)

- Agregué «tostada» a las palabras del trigo. La comparación del recetario mostró 3 recetas nuevas rechazadas por «avena
  tostada». Lo cambié a «tostadas» (sustantivo plural) y agregué «avena tostada» al control AUD3.1g.
- Al revisar las 313 entradas que dejaban de ser preparación vi la crema batida en spray. Agregué «topping» y «pressurized»
  como elaborados.
- Las dos veces detuve la regresión completa, que recién comenzaba, y la volví a correr con el HTML final.

### 11.6 Regresión completa (HTML final)

Evidencia en `qa/fase3/regresion_r14/auditoria_3/`.
- HTML final: SHA-256 `ea6e1734264e93b3d3b940d2af2ba28a0d6391873c1116d435dd0126a3daf39a`, 1.041.391 bytes. Módulo de datos
  sin cambio.
- ronda14 completa (9 grupos, 187 verificaciones):
  - en esta versión: 186 PASS + 1 NO_APLICA (AUD2.4g);
  - en `1ca00aa`: 78 PASS / 108 FAIL / 1 NO_APLICA.
- ronda3 … ronda13 sin FAIL (mismos totales que §10.6):
  - ronda13: 139 + 1 NOT_RUN;
  - ronda12: 159 + 1 NO_APLICA;
  - ronda11: 65;
  - ronda10: 71;
  - ronda9: 55;
  - ronda8: 288 + 3 NO_APLICA + 1 BLOCKED + 1 AUSENTE;
  - ronda7: 111 + 1 BLOCKED;
  - ronda6: 78 + 1 NOT_RUN + 2 BLOCKED;
  - ronda5: 53 + 1 NOT_RUN + 1 BLOCKED;
  - ronda4: 82 + 4 NOT_RUN + 1 BLOCKED;
  - ronda3: 100 + 1 BLOCKED + 1 NOT_RUN.
- matriz: 26 PASS / 2 FAIL (C01, C02, sin cambio: calendario 2027) / 5 NOT_RUN / 1 BLOCKED.
- pytest: 93 + 1 omitida.
- Sigue sin probarse en Safari/WebKit, teléfonos reales, lectores de pantalla y D1 real.
- Esta auditoría la hice yo sobre mi propio trabajo: **no reemplaza una auditoría externa**. Pasar estas pruebas **no**
  demuestra que la aplicación esté terminada.

## 12. Auditoría 4: revisión independiente de la auditoría 3 (hallazgos R16-AUD-NN)

Alcance pedido por el propietario: los commits `e1d775d` y `8808d62`, §11, el grupo `AUD3-R14` y su evidencia. Nuevo grupo
`AUD4-R14`, archivo `qa/fase3/r14/10_auditoria4.mjs`, 18 verificaciones. Cambio de método respecto de AUD3:
- cada bloqueo comprueba además el **motivo**: tiene que nombrar la restricción («contiene…», «tiene…», «no te gusta…»).
  Un «no compatible» por «composición desconocida» o «producto envasado» ya no cuenta como acierto;
- las alergias y exclusiones se escriben **como frase**, como las escribe una persona en el formulario («alergia al maní»,
  «no come cerdo», «maní y nueces»), y no solo como una palabra suelta.

Versiones comparadas:
- **rama** = esta versión (HTML `7087a4b7…`, 1.044.967 bytes);
- **8808d62** = entrega de la auditoría 3;
- **934c501** = entrega de la auditoría 2;
- **0a9ad58** = entrega anterior;
- **1ca00aa** = base de la ronda 14.

### 12.1 Defectos confirmados (reproducidos, corregidos, con prueba negativa y control)

| ID | Gravedad | Hallazgo | Cómo se reproduce | Causa | Origen | Corrección (línea) | Prueba negativa |
|---|---|---|---|---|---|---|---|
| R16-AUD-01 | P0 | Una alergia o exclusión escrita como **frase**, **lista** o con **puntuación** no protegía **nada**: «alergia al maní», «alérgico al maní», «no puede comer maní», «sin maní», «maní.», «maní (grave)», «maní y nueces», «maní, nueces», «gluten/trigo», «pescado y mariscos», «alergia a la leche», «leche y derivados», «alérgico a los mariscos», «sin TACC», «soy celíaca», «me cae mal la leche», «todo tipo de mariscos», «huevo crudo»; exclusiones «no come cerdo», «sin cebolla», «cerdo y vacuno», «ni cerdo ni vacuno»; disgusto «no me gusta la cebolla». Vale para el titular y para cada integrante. En el recetario real, con «alergia al maní» se ofrecían 3 recetas con maní (avena y manzana con mantequilla de maní, batido verde con avena); con «sin TACC», 355 recetas con gluten; con «no me gusta la cebolla», 527 recetas con cebolla | Alergia «alergia al maní», alimento «Maní» (Frutos secos) → compatible. El formulario acepta texto libre («Alergias, separadas por coma») | `palAlergia` y `palExcluye` buscaban la frase **entera** como si fuera una palabra; una lista con «y» o «/» era una sola palabra; «TACC» no era un grupo | ya en 1ca00aa | `partesRestriccion` (l. 9465–9482): separa por coma, punto y coma, «/», «+», «y», «e», «o», «ni»; quita paréntesis, puntuación y el comienzo de la frase («alergia al», «no puede comer», «sin», «no me gusta la», «me cae mal»…); además agrega cada nombre de alérgeno o grupo conocido que aparece dentro. Lo usa `restriccionesHogar` (l. 9483), la única fuente de restricciones de todas las rutas. Lo escrito se guarda tal cual. «tacc» y «derivados lácteos» como grupo (l. 9340) | AUD4.1a, 1b, 1c, 1d, 1f (control 1e: arroz, papa, pollo y tomate siguen compatibles con esas frases) |
| R16-AUD-02 | P0 | Nombres chilenos que seguían pasando como seguros en una lista de ingredientes: con **pescado**, «cojinoba» (la lista decía «cojinova»); con **trigo/gluten**, «crepes», «wafles», «magdalenas», «donas», «calzones rotos», «brazo de reina», «cuchuflí», «tortilla de rescoldo»; con **huevo**, «leche nevada», «suspiro limeño»; con **maní**, «garrapiñada»; con **mariscos**, «curanto» | Preparación propia «calzones rotos» con alergia a trigo → compatible | Listas cerradas (S15-02): la auditoría 3 agregó palabras sin buscar más allá de sus propios ejemplos | ya en 1ca00aa | `ALERGENO_PAL` (l. 9148) y `ALERGENO_PLATOS` (l. 9157–9164) | AUD4.2a–2d (control 2e: «tortilla de papas» con trigo, «leche descremada» con huevo y «almendras» con maní siguen compatibles) |
| R16-AUD-03 | P1 | **Regresión que causé yo en la auditoría 3.** La regla «carne de X» tenía el «de» opcional, así que tomaba un **adjetivo** como alimento: la exclusión «carne asada» quitaba todo lo «asado» (papas asadas, manzana asada, berenjena asada), «carne seca» quitaba las frutas secas y «carne vegetal» el aceite vegetal. En el recetario, «carne asada» rechazaba 6 recetas sin carne | Exclusión «carne asada», preparación «papas asadas, lechuga» → no compatible | Expresión regular `^carnes? (?:de )?([a-zñ]+)$` | **regresión de e1d775d**: AUD4.3a pasa en 934c501, 0a9ad58 y 1ca00aa y falla en 8808d62 | solo «carne **de** X» (l. 9344) | AUD4.3a (control 3b: «carne de cerdo» y «carnes de vacuno» siguen quitando el cerdo y el vacuno) |
| R16-AUD-04 | P1 | La ventana **«📋 Diario y semanal»** («qué como») mostraba una receta que ya no cumple una alergia como una comida normal, con sus ingredientes («Maní 80 g») y sin aviso. El texto que se comparte desde esa ventana sí decía «⚠ NO CUMPLE» desde la 4.ª ronda; la pantalla no | Plan con «Ensalada con maní», anotar alergia a maní, Semana → «📋 Diario y semanal» → sin aviso | La 4.ª ronda (B1) corrigió `textoDiarioSemanal` pero no `modalDiarioSemanal` | ya en 1ca00aa | `modalDiarioSemanal` muestra «⚠ no cumple tus restricciones: contiene maní (no se compra)» (l. 10679–10680) | AUD4.4a lee el texto visible de la ventana (control 4b: sin la alergia, sin aviso) |
| R16-AUD-05 | P2 | 17 alimentos **simples** de la tabla USDA quedaban como «preparación» y bloqueados para **cualquier** alergia: 16 carnes «pan-broiled» (a la plancha: pavo, cerdo, bisonte, ciervo, avestruz, emú…) y el «zapallo para pie» (una variedad de zapallo). Del lado seguro, pero esconde alimentos que sí sirven | Copiar fdc:172851 (pavo molido a la plancha) a una receta, alergia a maní → no compatible | `\bpan\b` calzaba con «pan-broiled» y `\bpie\b` con «pie pumpkin» / «para pie» | **regresión de la ronda 14** (AUD4.5a pasa en 1ca00aa y falla desde 0a9ad58) | `\bpan\b(?!-broil)` y `(?<!para )\bpie\b(?! pumpkin)` (l. 9198–9199) | AUD4.5a (control 5b: la masa de pie y la hamburguesa de vacuno a la plancha siguen bloqueadas) |
| R16-AUD-06 | P2 (prueba) | Dos subcasos de AUD3 pasaban sin probar la regla: AUD3.2a «proteína de leche de vaca» con «Yogur natural» y AUD3.3b «cerdo» con «Costillar de chancho» daban «no» por **composición desconocida**, también en la versión sin corrección. Además, las pruebas de AUD3 comprobaban solo «no», no el motivo | Leer el motivo: «composición desconocida (Costillar de chancho)…» en 934c501 y en 8808d62 | Las pruebas no miraban el motivo | 8808d62 | No quité ni cambié las aserciones de AUD3. AUD4.6a repite esos casos con alimentos que no son de composición desconocida («Leche entera», «Lomo de chancho») y exige el motivo | AUD4.6a (falla en 934c501, 0a9ad58 y 1ca00aa) |

**Resultados de `AUD4-R14`** (18 verificaciones; JSON en `qa/fase3/regresion_r14/auditoria_4/`):
- rama: 18 PASS;
- 8808d62: 6 PASS / 12 FAIL;
- 934c501: 5 PASS / 13 FAIL;
- 0a9ad58: 5 PASS / 13 FAIL;
- 1ca00aa: 5 PASS / 13 FAIL.
- AUD4.3a pasa en 934c501, 0a9ad58 y 1ca00aa y falla en 8808d62: es la regresión R16-AUD-03, causada por mí.
- AUD4.5a pasa solo en 1ca00aa: es la regresión R16-AUD-05.
- AUD4.6a pasa en 8808d62 (lo corrigió R15-AUD-02) y falla antes: confirma que AUD3.2a no lo probaba con el yogur.
- Los controles (1e, 2e, 3b, 4b, 5b) pasan en todas las versiones, salvo 3b, que falla antes de 8808d62 porque «carne de
  cerdo» recién se reconoce desde R15-AUD-03, y 5b, que falla en 1ca00aa porque ahí la tabla aún no reconocía la masa de pie
  ni la hamburguesa como preparación (se agregaron en la ronda 14).

**Recetario real (1.560 recetas), rechazadas en 8808d62 → rama** (`recetario_diferencias.json`, cada receta listada):
- los 13 perfiles de una palabra («maní», «leche», «trigo», «gluten», «huevo», «pescado», «mariscos», «lactosa», «celíaco»,
  «cebolla», «carne de cerdo», «vegana», «vegetariana») **no cambian**: las 13 palabras nuevas no rechazan de más ninguna
  receta del recetario;
- «alergia al maní» 353 → 356 (igual que «maní»): +3;
- «maní y nueces» 353 → 396: +43 (maní y frutos secos);
- «sin TACC» 353 → 708 (igual que «gluten»): +355;
- exclusión «no come cerdo» 353 → 375 (igual que «carne de cerdo»): +22;
- disgusto «no me gusta la cebolla» 353 → 880 (igual que «cebolla»): +527;
- exclusión «carne asada» 359 → 353: **−6** recetas sin carne que ya no se rechazan (cuscús con verduras asadas, manzana
  asada ×2, berenjena asada, leche asada ×2);
- las 353 de base se rechazan por otros motivos (composición desconocida, horno…), con cualquier perfil.

**Tabla USDA (8.194 entradas):** «preparación o procesado» 3.156 en 8808d62 → **3.139** en la rama. Las 17 que salieron están
en `tabla_ya_no_preparacion.json`: 16 carnes «pan-broiled» y el zapallo para pie. Las revisé una por una: ninguna es un plato.
Dos son lomos de cerdo «with added solution» (con agua y sal inyectadas): no llevan alérgenos, pero son procesados; queda
anotado en S16-05.

### 12.2 Sospechas y riesgos (no confirmados como defecto o fuera del mandato; sin corregir)

- **S16-01 (P2) · palabras de la auditoría 3 que descartan de más.** «espaguetis de zapallo italiano» y «tostadas de maíz»
  (con trigo), «ceviche de champiñones» (con pescado) y «pollo rollizo» (con pescado, por «rollizo») quedan como no
  compatibles. Es del lado seguro. Una excepción para cada caso agregaría más reglas frágiles.
  - Prueba propuesta: con alergia a trigo, «tostadas de maíz» debe ser compatible.
- **S16-02 (P1) · platos chilenos que a veces llevan el alérgeno y a veces no.** No los agregué porque dependen de la
  receta:
  - «humitas» (leche o mantequilla según la casa);
  - «chorrillana» (casi siempre con huevo frito);
  - «completo» (lleva pan, pero también es un adjetivo: «almuerzo completo»);
  - «milcao» (a veces con harina);
  - «erizos» y «piure» para quien escribe «mariscos» (siguen de S15-05).
  - Opinión: «chorrillana» con huevo y «completo» con trigo deberían agregarse; las demás debe decidirlas el propietario.
  - Prueba propuesta: «chorrillana» con alergia a huevo no debe ser compatible.
- **S16-03 (P2) · frases que piden una excepción.** «frutos secos excepto almendras» bloquea **todos** los frutos secos,
  también las almendras. «ya no tengo alergia al maní» sigue bloqueando el maní. Es del lado seguro. Entender excepciones
  sería una función nueva.
- **S16-04 (P1) · errores de tipeo.** «lehce», «gluthen», «mariscoz» y «manni» no protegen. Las tildes y las mayúsculas sí
  se reconocen. Buscar palabras parecidas daría falsos positivos.
  - Opinión: lo correcto es **avisar en el formulario** cuando una alergia no se reconoce («no reconozco «lehce»: ¿quisiste
    decir leche?»). Es una función nueva: queda como **decisión D16-01** del propietario.
  - Prueba propuesta: una alergia que no calza con nada conocido debe mostrar un aviso visible antes de guardar.
- **S16-05 (P2) · lomo de cerdo «with added solution»** (fdc:167913, 167912) vuelve a contar como alimento simple. No tiene
  alérgenos; la solución es agua y sal.
- **S16-06 (P2) · el motivo repite lo escrito.** Con «lactosa» el motivo dice «contiene lactosa» y con «alergia al maní»
  dice «contiene maní». Es correcto, pero no siempre nombra el alérgeno de fondo (S15-04).

### 12.3 Punto 4: ¿otra pantalla muestra una receta bloqueada como válida?

Revisé con una receta con maní y la alergia anotada después:
- **Semana** y **Día:** avisan «ya no cumple tus restricciones (contiene maní): cámbiala · no se compra».
- **Quincena** y **Mes:** cuentan lo que no cumple en cada semana (R14-AUD-08 y R15-AUD-05).
- **Recetas:** «⚠ contiene maní».
- **Lista de compras:** no la compra.
- **Texto compartido** del «Diario y semanal»: «⚠ NO CUMPLE».
- **Ventana «Diario y semanal»:** **no avisaba** → R16-AUD-04, corregido.
- **Menú barato** y **semanas guardadas:** filtran con las restricciones de todo el hogar (4.ª ronda B1 y R14-AUD-08).
- **Año:** no existe en esta rama; es parte del PR #5, que no se integra.
- Sigue abierto S15-06: el total del Mes suma el costo de lo bloqueado.

### 12.4 Punto 5: decisiones y sospechas anteriores

- **D15-01 (comida cocinada en dos equipos):** mantengo la recomendación. Conservar los dos registros y pedir confirmación;
  nunca borrar uno solo.
- **D15-02 (ingrediente no reconocido = composición desconocida):** esta auditoría la refuerza, porque encontró 13 nombres
  más (R16-AUD-02). Bloquear todo lo desconocido escondería muchas preparaciones caseras.
  - Propuesta intermedia: marcar como desconocida solo la línea de ingredientes en la que **ninguna** palabra es un alimento
    conocido del catálogo, y avisar «no reconozco este ingrediente».
  - Antes de decidir habría que medir cuántas preparaciones afecta. Sigue siendo decisión del propietario.
- **S15-01:** sigue igual (D15-01).
- **S15-02:** confirmada otra vez (R16-AUD-02).
- **S15-03:** sigue; es del lado seguro.
- **S15-04:** sigue; ver S16-06.
- **S15-05:** agregué «curanto», que lleva choritos y almejas. Siguen pendientes «erizos», «piure», «carne roja»,
  «nueces», «lisa», «bonito», «tortilla» y «dorado».
- **S15-06:** sigue; el total no coincide con la lista de compras.
- **Nueva decisión D16-01:** avisar en el formulario cuando una alergia o exclusión no se reconoce (S16-04).

### 12.5 Punto 6: ¿alguna prueba de AUD3-R14 depende del código o pasa sin afirmar?

- **AUD3.2a** (subcaso «proteína de leche de vaca» con yogur) y **AUD3.3b** (subcaso «Costillar de chancho»): pasaban por
  composición desconocida, también sin la corrección. No los quité: AUD4.6a los repite exigiendo el motivo (R16-AUD-06).
- **AUD3.1a–1f:** comprueban solo «no». Revisé el motivo de cada palabra en 8808d62: todas dicen «contiene leche/huevo/
  trigo/pescado/moluscos» (`motivos_aud3.json`). Son válidas.
- **AUD3.4a:** las 6 entradas salieron de la lista de las 313 que cambió mi propio código, pero lo esperado (un alimento
  simple es compatible) es la regla del propietario. Válida.
- **AUD3.5a/5b:** ubican la tarjeta por una marca que creó la misma corrección (`data-cal-semana`), pero leen el aviso en el
  texto visible. Por eso 5b falla en las versiones anteriores sin que haya defecto.
- **AUD3.6:** el límite «como mucho 2 subidas» lo medí en mi propio código, y pasa en todas las versiones. Es una **guarda**
  contra subidas en cadena, no la reproducción de un defecto. Debería leerse así, no como prueba de una corrección.
- No eliminé aserciones ni cambié tolerancias.

### 12.6 Problemas que causé yo en esta auditoría (detectados antes de entregar)

- La primera versión de la expresión de frases tenía un paréntesis de más y dejaba la página sin cargar. La revisión de
  sintaxis y AUD4 lo detectaron antes de la regresión.
- El orden «a / a la» dejaba «la leche» sin reconocer en «alergia a la leche» (AUD4.1c). Corregido.
- Después de la primera pasada encontré más frases que no protegían: «soy celíaca», «me cae mal la leche», «todo tipo de
  mariscos», «huevo crudo». Detuve la regresión, que recién comenzaba, agregué la búsqueda de nombres conocidos dentro de la
  frase y la prueba AUD4.1f, y volví a correr todo con el HTML final.
- Esa búsqueda agregaba también la forma sin tilde («maní» y «mani»), y el planificador contaba el mismo motivo dos veces
  («contiene maní: 2» y «contiene mani: 2»). Lo detectó pytest (`test_app_planner_respects_constraints`). Ahora las
  restricciones repetidas con otra tilde o mayúscula se cuentan una sola vez.
- En el segundo intento de regresión pasé mal la carpeta de la versión y casi todas las suites fallaron al cargar. No
  cuento esos resultados; la regresión de §12.7 es la tercera pasada, con el HTML final.

### 12.7 Regresión completa (HTML final)

Evidencia en `qa/fase3/regresion_r14/auditoria_4/`.
- HTML final: SHA-256 `7087a4b7643a188401dfc91e2cbdb466de7d51d064da79ed92b6a1c556910482`, 1.044.967 bytes. Módulo de datos
  sin cambio.
- ronda14 completa (10 grupos, 205 verificaciones):
  - en esta versión: 204 PASS + 1 NO_APLICA (AUD2.4g);
  - en `1ca00aa`: 83 PASS / 121 FAIL / 1 NO_APLICA.
- ronda3 … ronda13 sin FAIL (mismos totales que §11.6):
  - ronda13: 139 + 1 NOT_RUN;
  - ronda12: 159 + 1 NO_APLICA;
  - ronda11: 65;
  - ronda10: 71;
  - ronda9: 55;
  - ronda8: 288 + 3 NO_APLICA + 1 BLOCKED + 1 AUSENTE;
  - ronda7: 111 + 1 BLOCKED;
  - ronda6: 78 + 1 NOT_RUN + 2 BLOCKED;
  - ronda5: 53 + 1 NOT_RUN + 1 BLOCKED;
  - ronda4: 82 + 4 NOT_RUN + 1 BLOCKED;
  - ronda3: 100 + 1 BLOCKED + 1 NOT_RUN.
- matriz: 26 PASS / 2 FAIL (C01, C02, sin cambio: calendario 2027) / 5 NOT_RUN / 1 BLOCKED.
- pytest: 93 + 1 omitida.
- Sigue sin probarse en Safari/WebKit, teléfonos reales, lectores de pantalla y D1 real.
- Esta auditoría la hice yo sobre mi propio trabajo: **no reemplaza una auditoría externa**. Pasar estas pruebas **no**
  demuestra que la aplicación esté terminada.

## 13. Auditoría 5: revisión independiente de la auditoría 4 (hallazgos R17-AUD-NN)

Alcance pedido por el propietario: los commits `493ecb8` y `69f92ca`, §12, el grupo `AUD4-R14` y su evidencia. Nuevo grupo
`AUD5-R14`, archivo `qa/fase3/r14/11_auditoria5.mjs`, 15 verificaciones, con el mismo método que AUD4:
- lo esperado sale de la regla del propietario;
- cada bloqueo exige que el motivo nombre la restricción;
- cada caso adverso tiene su control;
- y, nuevo, **un resultado vacío ya no puede dar PASS**.

Esta vez revisé también la tabla USDA completa buscando la **clase** de cada defecto, no solo los ejemplos que yo había
corregido. Así aparecieron R17-AUD-06 y 07.

Versiones comparadas:
- **rama** = esta versión (HTML `a2f01ce3…`, 1.048.271 bytes);
- **69f92ca** = entrega de la auditoría 4;
- **8808d62** = auditoría 3;
- **934c501** = auditoría 2;
- **0a9ad58** = entrega anterior;
- **1ca00aa** = base de la ronda 14.

### 13.1 Defectos confirmados (reproducidos, corregidos, con prueba negativa y control)

| ID | Gravedad | Hallazgo | Cómo se reproduce | Causa | Origen | Corrección (línea) | Prueba negativa |
|---|---|---|---|---|---|---|---|
| R17-AUD-01 | P0 | Lo escrito **entre paréntesis** se perdía: «frutos secos (maní)», «alergia (maní)», «nueces (y maní)» dejaban pasar el maní. «maní-nueces», «maní \| nueces» y «maní, y nueces» tampoco separaban | Alergia «frutos secos (maní)», alimento «Maní» → compatible | R16-AUD-01 **borraba** el paréntesis entero y no separaba por «-», «\|», «·» ni quitaba una «y» al comienzo | incompleto de 493ecb8 (antes de la auditoría 4 tampoco protegía) | dentro del paréntesis se buscan los alérgenos y grupos conocidos (no las demás palabras: «(grave)» o «(crudo)» no se vuelven alimentos); separadores «-», «\|», «·», salto de línea; «y/e/o/u» al comienzo; una palabra de enlace suelta se descarta (l. 9476–9500) | AUD5.1a, 1b (control 1d: «huevo (crudo)» no quita el tomate crudo; «maní 🥜 y 🥛» no quita «arroz y porotos») |
| R17-AUD-02 | P0 | Con un alimento que no es un alérgeno de la lista (kiwi, frutilla), un calificativo rompía la protección: «alergia severa al kiwi», «alergia grave a las frutillas», «alergia alimentaria al kiwi», «intolerancia al kiwi» → compatible. «alergia al kiwi» sí protegía. Los emojis («🥜», «🦐», «🥛») no protegían | Alergia «alergia severa al kiwi», alimento «Kiwi» → compatible | `FRASE_RESTRICCION` no aceptaba calificativos ni «intolerancia», y la búsqueda de nombres conocidos (R16-AUD-01) solo cubre los alérgenos de la lista | ya en 1ca00aa | calificativos (severa, grave, leve, fuerte, alimentaria, crónica) e «intolerancia» (l. 9475); 16 emojis de alimentos con alérgeno (`EMOJI_ALIMENTO`, l. 9481) | AUD5.1c (control 1d: «alergia severa al kiwi» no quita el plátano; «🥜» no quita el arroz) |
| R17-AUD-03 | P1 | Exclusiones dichas a la chilena no se respetaban: «me carga la palta», «palta: no», «palta no», «detesto la palta», «nunca come palta», «no soporta la palta»; disgusto «me cargan los pepinos» | Exclusión «me carga la palta», alimento «Palta» → compatible | Faltaban esos verbos y el «no» al final | ya en 1ca00aa | «me/le carga(n)», «detesto», «odia», «no soporta/aguanta», «nunca (come)», «jamás»; quita «no», «nunca», «por favor» al final (l. 9475, 9494) | AUD5.2a (control 2b: tomate y papa siguen compatibles) |
| R17-AUD-04 | P2 | **Regresión que causé yo en la auditoría 4.** En una **exclusión**, el ingrediente de un plato excluía todo ese ingrediente: «arroz con leche» quitaba la leche, «salsa de soya» la soya, «leche de coco» la leche; disgusto «pan con huevo» quitaba el huevo | Exclusión «arroz con leche», alimento «Leche entera» → no compatible | La búsqueda de nombres conocidos dentro de la frase (R16-AUD-01) no miraba el contexto | **regresión de 493ecb8**: AUD5.3a pasa en 8808d62, 934c501, 0a9ad58 y 1ca00aa y falla en 69f92ca | En una exclusión no se toma un nombre conocido precedido de «con», «de», «al», «en», «sin» ni seguido de «de»/«con». En una **alergia** sí se toma («mantequilla de maní» protege del maní) (l. 9483–9486) | AUD5.3a (control 3b: la exclusión «arroz con leche» sigue quitando el arroz con leche; la alergia «mantequilla de maní» sigue quitando el maní) |
| R17-AUD-05 | P0 | Más nombres chilenos que pasaban como seguros: con **trigo**, «barros luco», «chacarero», «completo italiano», «pantrucas», «pancutras», «chapalele», «hot dog», «sándwich», «chupe de locos»; con **huevo**, «salsa golf», «berlines», «chorrillana» y la **tortilla chilena** («tortilla de papas», «de acelga», «española»: es una omelette); con **leche**, «chupe de locos» | Preparación propia «tortilla de papas» con alergia a huevo → compatible | Listas cerradas (S15-02) | ya en 1ca00aa | `ALERGENO_PLATOS` (l. 9156–9164). «tortillas de maíz/harina» no se tocan | AUD5.4a, 4b (control 4c: «tortillas de maíz» y «tortilla de harina» con huevo; «tortilla de papas» y «almuerzo completo de verduras» con trigo) |
| R17-AUD-06 | P2 | **Mi corrección R16-AUD-05 quedó incompleta**: otras **31 carnes simples** «pan-fried» (fritas en sartén) y «pan-browned» (doradas) seguían bloqueadas como preparación para cualquier alergia | Copiar fdc:168293 (lomo de cerdo frito) a una receta, alergia maní → no compatible | Solo corregí «pan-broiled», el ejemplo que tenía a la vista | regresión de la ronda 14 (como R16-AUD-05) | `\bpan\b(?!-(?:broil|fri|brown))` (l. 9204) | AUD5.5a (control 5b: el tocino curado frito sigue bloqueado) |
| R17-AUD-07 | P0 | **17 productos de McDONALD'S** de la tabla (sundaes, papas fritas, Egg McMUFFIN, ensaladas, McGRIDDLES…) y **13 de tocino** («bacon»: curado, de pavo y el **vegetal, hecho de soya**) pasaban como **alimento simple**. Con alergia a maní o soya se ofrecían sin revisar la etiqueta | Copiar fdc:173302 (Hot Fudge Sundae) a una receta, alergia maní → compatible | La regla de marcas no veía «McDONALD'S» (la «c» minúscula tapa la palabra en mayúsculas); el tocino no estaba entre los curados, como sí el jamón | ya en 1ca00aa (AUD5.6a falla en todas las versiones) | `MARCA_ORIGINAL` acepta «Mc»/«Mac» (l. 9211); «bacon» como procesado (l. 9204). La grasa fresca de cerdo («backfat», «tocino» en español) **no** se marca | AUD5.6a (control 5b: «NY strip», KAMUT y ZESPRI siguen compatibles; 6b: sin restricciones la sundae se puede usar) |
| R17-AUD-08 | P2 (prueba) | En AUD4, `todos()` daba PASS con un resultado **vacío** (`[].every` es verdadero). Ningún caso de AUD4 salió vacío, pero la prueba lo permitía | Leer `10_auditoria4.mjs` l. 25 (versión 69f92ca) | — | 493ecb8 | `todos()` exige al menos un caso en AUD4 y AUD5 (endurece, no quita aserciones) | — |

**Resultados de `AUD5-R14`** (15 verificaciones; JSON en `qa/fase3/regresion_r14/auditoria_5/`):
- rama: 15 PASS;
- 69f92ca: 6 PASS / 9 FAIL;
- 8808d62: 6 / 9;
- 934c501: 5 / 10;
- 0a9ad58: 6 / 9;
- 1ca00aa: 6 / 9.
- AUD5.3a pasa desde 8808d62 hacia atrás y falla en 69f92ca: es la regresión R17-AUD-04, causada por mí.
- AUD5.5a pasa solo en 1ca00aa: «pan-fried» se volvió preparación en la ronda 14 (R17-AUD-06).
- AUD5.6a falla en todas: McDONALD'S y el tocino nunca se reconocieron (R17-AUD-07).
- Controles:
  - AUD5.3b falla antes de 69f92ca porque «nunca come cerdo» no se reconocía;
  - AUD5.5b falla en 934c501 por la regresión R15-AUD-04 (KAMUT y ZESPRI bloqueados);
  - los demás controles pasan en todas las versiones.

**Recetario real (1.560 recetas), rechazadas en 69f92ca → rama** (`recetario_diferencias.json`, cada receta listada):
- los 13 perfiles de una palabra y los 6 perfiles de frase de la auditoría 4 **no cambian**: los nombres nuevos y los
  cambios en la separación no rechazan de más ninguna receta;
- «frutos secos (maní)» 412 → 415: +3 recetas con maní;
- «alergia severa al kiwi» 353 → 375: +22 recetas con kiwi;
- exclusión «me carga la palta» 353 → 403 y «palta: no» 353 → 403: +50 recetas con palta;
- exclusión «arroz con leche» 630 → 354: **−276** recetas con leche que se quitaban de más (R17-AUD-04);
- exclusión «salsa de soya» 353 → 353.

**Tabla USDA (8.194 entradas):** «preparación o procesado» 3.139 en 69f92ca → **3.138** en la rama.
- Salen 31 carnes fritas o doradas en sartén.
- Entran 30: 17 de McDONALD'S y 13 de tocino.
- Lista completa en `tabla_cambios.json`. Revisé una por una las que salen: todas son un corte de carne o carne molida, sin
  otro ingrediente.

### 13.2 Sospechas y riesgos (no confirmados como defecto o fuera del mandato; sin corregir)

- **S17-01 (P2, ya existía) · se esconden alimentos que no tienen el alérgeno.** Con alergia a **leche**: «leche de coco»,
  «leche de almendras», «mantequilla de maní», «manjar blanco de coco». Con **frutos secos**: «nuez moscada» (una especia).
  Es del lado seguro. Corregirlo pide un mecanismo de excepciones en todas las rutas, que hoy no existe.
  - Prueba propuesta: con alergia a leche, «leche de coco» debe ser compatible.
- **S17-02 (P2) · exclusión de un plato que empieza con el ingrediente.** «huevos revueltos» o «leche asada» como exclusión
  quitan todo el huevo o toda la leche. Es ambiguo: puede que la persona no coma huevo en absoluto.
- **S17-03 (P2) · el texto de una receta compartida no lleva el aviso de alergia.** «Compartir receta» (`textoReceta`) no
  dice «contiene maní». No es el plan, pero quien lo recibe no ve el aviso. La pantalla de la receta sí avisa.
- **S17-04 (P1) · nombres que dependen de la receta**, sin agregar:
  - «calugas» (dulce con leche, o pescado apanado);
  - «completo» solo (también es un adjetivo);
  - «humitas»;
  - «milcao»;
  - «erizos» y «piure» (siguen de S15-05).
- **S17-05 (P2) · emojis.** Reconozco 16. Otros (🍤, 🥐, 🍕, 🥖) no protegen.
- **S17-06 (P2) · el motivo muestra la forma escrita.** Puede decir «contiene mani» (sin tilde) o «contiene MANÍ». Es solo
  texto.

### 13.3 Punto 4: ¿otra ventana o texto muestra una receta bloqueada como válida?

Con una receta con maní y la alergia anotada después:
- detalle de la receta: avisa («⚠ Según tus preferencias: contiene maní»);
- lista de compras (pantalla y texto compartido): no la incluye;
- Inicio: no la muestra;
- Semana, Día, Mes, Recetas y «Diario y semanal» (pantalla y texto): avisan (§12.3);
- la ventana «Editar receta» no presenta nada como válido;
- la exportación CSV de recetas no dice si cumple, pero es una tabla de datos, no el plan;
- solo el texto de «Compartir receta» no lleva el aviso (S17-03).

### 13.4 Punto 5: S16-01 … S16-06 y D16-01

- **S16-01:** sigue; es del lado seguro.
- **S16-02:** agregué «chorrillana» y «completo italiano». «humitas», «milcao», «erizos» y «piure» siguen para el
  propietario (S17-04).
- **S16-03:** sigue. «lácteos (excepto mantequilla)» bloquea también la mantequilla (del lado seguro).
- **S16-04 y D16-01:** recomiendo con más fuerza avisar en el formulario, porque es la única defensa contra lo que nadie
  previó.
  - La forma más simple: mostrar bajo el campo **qué reconoció la app** («Protegido: maní, frutos secos»), y avisar cuando no
    reconoce nada.
  - Con eso la persona ve al instante si «lehce» o «🍤» quedaron sin proteger. Es una función nueva: decide el propietario.
- **S16-05:** sigue, sin riesgo.
- **S16-06:** sigue (ver S17-06).

### 13.5 Punto 6: ¿alguna prueba de AUD4-R14 depende del código o pasa sin afirmar?

- **AUD4.5a** usaba tres entradas que elegí de la lista de lo que cambió mi propio código. Por eso no vio las 31 carnes
  fritas en sartén (R17-AUD-06): la prueba confirmaba mi corrección, no la regla. AUD5.5a usa otras formas de cocción.
- **`todos()`** aceptaba un resultado vacío (R17-AUD-08). Ningún caso salió vacío; quedó corregido.
- **«por restricción»** acepta cualquier motivo que empiece con «contiene», «tiene» o «no es». Es válido porque cada caso
  pone una sola restricción, pero no comprueba qué alérgeno nombra.
- **AUD4.4a** busca «no cumple», que es mi propio texto. Lee lo visible, pero aceptaría cualquier frase que lo contenga.
- Las demás pruebas siguen iguales. No eliminé aserciones ni cambié tolerancias.

### 13.6 Problemas que causé yo en esta auditoría (detectados antes de entregar)

- La primera versión con emojis dejaba una «y» suelta como alergia («maní 🥜 y 🥛»). Habría bloqueado cualquier texto con
  «y». La encontré al probar frases en Node; ahora una palabra de enlace suelta se descarta, con control (AUD5.1d).
- «tocino» (en español) marcaba la grasa fresca de cerdo como procesada. Dejé solo «bacon».
- Detuve dos veces las pruebas, antes de la regresión, para agregar estos casos y los de la tabla.

### 13.7 Regresión completa (HTML final)

Evidencia en `qa/fase3/regresion_r14/auditoria_5/`.
- HTML final: SHA-256 `a2f01ce361c1be61be9f46f929d433dfcc7f9dc3e7a5a52818f2394ad931a47f`, 1.048.271 bytes. Módulo de datos
  sin cambio.
- ronda14 completa (11 grupos, 220 verificaciones):
  - en esta versión: 219 PASS + 1 NO_APLICA (AUD2.4g);
  - en `1ca00aa`: 89 PASS / 130 FAIL / 1 NO_APLICA.
- ronda3 … ronda13 sin FAIL (mismos totales que §12.7):
  - ronda13: 139 + 1 NOT_RUN;
  - ronda12: 159 + 1 NO_APLICA;
  - ronda11: 65;
  - ronda10: 71;
  - ronda9: 55;
  - ronda8: 288 + 3 NO_APLICA + 1 BLOCKED + 1 AUSENTE;
  - ronda7: 111 + 1 BLOCKED;
  - ronda6: 78 + 1 NOT_RUN + 2 BLOCKED;
  - ronda5: 53 + 1 NOT_RUN + 1 BLOCKED;
  - ronda4: 82 + 4 NOT_RUN + 1 BLOCKED;
  - ronda3: 100 + 1 BLOCKED + 1 NOT_RUN.
- matriz: 26 PASS / 2 FAIL (C01, C02, sin cambio: calendario 2027) / 5 NOT_RUN / 1 BLOCKED.
- pytest: 93 + 1 omitida.
- Sigue sin probarse en Safari/WebKit, teléfonos reales, lectores de pantalla y D1 real.
- Esta auditoría la hice yo sobre mi propio trabajo: **no reemplaza una auditoría externa**. Pasar estas pruebas **no**
  demuestra que la aplicación esté terminada.

## 14. Auditoría 6: mandato de estabilización definitiva (hallazgos R18-AUD-01 … 23)

Base auditada por ChatGPT:
- código `9fe5b46`, evidencia `b193616`;
- §13 de este registro y `qa/fase3/r14/11_auditoria5.mjs`;
- HTML `a2f01ce3…` (1.048.271 bytes).

**Importante: los textos de los hallazgos R18-AUD-NN no se entregaron.** El mandato solo dice qué hallazgos van en cada bloque
(A: 01, 02, 03, 06, 18, 19; B: 04, 05, 10; C: 07, 08, 09; D: 11, 12, 13; E: 14, 15; F: 16, 17; G: 20; H: 21, 22, 23) y
describe cada bloque. Reconstruí cada hallazgo con esa descripción (tabla de §14.1). Si el texto real de un hallazgo dice
otra cosa, ese hallazgo queda **Pendiente de validación externa**.

Método por defecto:
1. reproducirlo en la versión auditada (`a2f01ce3`);
2. buscar la causa raíz y las otras funciones y pantallas afectadas;
3. buscar otros ejemplos de la misma clase;
4. corregir en un solo lugar, sin motores nuevos en paralelo;
5. agregar una prueba negativa y un control positivo independiente;
6. correr las pruebas históricas y revisar si hay regresiones.

Versiones comparadas:
- **rama** = esta entrega: commit de código `437324c`, HTML `76b0f361…`, 1.080.067 bytes (< 2 MiB);
- **base** = versión auditada `a2f01ce3` (commit `9fe5b46`);
- **1ca00aa** = base de la ronda 14.

Pruebas nuevas, en `qa/fase3/r14/`, 45 verificaciones:

| Grupo | Archivo | Verificaciones |
|---|---|---|
| AUD6A-R14 | `12_auditoria6.mjs` | 8 |
| AUD6B-R14 | `12_auditoria6.mjs` | 5 |
| AUD6C-R14 | `12_auditoria6.mjs` | 8 |
| AUD6E-R14 | `12_auditoria6.mjs` | 6 |
| AUD6D-R14 | `13_auditoria6d.mjs` | 8 |
| AUD6F-R14 | `14_auditoria6f.mjs` | 4 |
| AUD6G-R14 | `15_auditoria6g.mjs` | 3 |
| AUD6H-R14 | `16_auditoria6h.mjs` | 3 |

### 14.1 Registro de cierre por hallazgo

En «Antes», «Después» y «Prueba negativa»:
- «base» es la versión auditada;
- «rama» es esta entrega;
- las líneas son del HTML final.

| ID | Prioridad | Hallazgo reconstruido | Causa raíz | Archivo y línea | Reproducción en la base | Corrección (central) | Prueba negativa → control positivo | Antes → después | Riesgo residual | Estado |
|---|---|---|---|---|---|---|---|---|---|---|
| R18-AUD-01 | P0 | Frases comunes no protegían: «Alergia (kiwi)», «Alergia al kiwi (y frutilla)», «Alérgico/a al kiwi», «Alergia al kiwi y a la frutilla», «No tolero alimentos con kiwi» | La restricción se comparaba como texto entero (o casi): el paréntesis, «/a», los verbos y la «y» no se separaban | `interpretaRestriccion0` l. 9681; `partesRestriccion` l. 9700; `restriccionesHogar` l. 9708 | Banco de 39 frases (`frases_base.txt`): 30 fallan; AUD6.A1 FAIL | Una sola lectura por palabras para toda la app (`interpretaRestriccion`): emojis, «/a», paréntesis, separadores, verbos y cabezas genéricas. La usan compatibilidad, productos, menú, sustituciones y plan | AUD6.A1 (7 escenarios) → AUD6.A4 (8 controles: «Alergia al kiwi (grave)» deja la manzana) | base 1/8 → rama 8/8 en AUD6A; banco 30/39 → 0/39 fallas | Frases que nadie previó: se avisan (R18-AUD-06), no se adivinan | PASS |
| R18-AUD-02 | P0 | Alias del mismo alérgeno: cacahuete→maní, soja→soya, ajonjolí→sésamo; proteínas de la leche (caseína, lactoalbúmina, lactoglobulina) | Lista de palabras sin alias ni proteínas | `ALERGENO_PAL` l. 9195; `GRUPO_RESTRICCION` (alias) l. 9434 | AUD6.A2 FAIL en la base | Alias agregados en la lista ÚNICA de alérgenos (no hay otra lista). Fuente: FDA, «casein, sodium caseinate, and whey are all milk proteins». Lactoalbúmina y lactoglobulina: proteínas de la leche (definición del nombre) | AUD6.A2 (8) → AUD6.A4 f/g («Cacahuete» deja el arroz; «Soja» deja los porotos negros) | FAIL → PASS | **Pendiente de validación externa**: no pude abrir MINSAL ni ISP (sitios bloqueados desde aquí). No inventé otras equivalencias clínicas | PASS (fuente chilena pendiente) |
| R18-AUD-03 | P0 | Exclusiones con verbo o cabeza genérica: «No comer arroz», «No comer nada con leche», «Evitar alimentos con huevo», «Sin productos de cerdo», «No comer alimentos con maní», «No como palta ni tampoco kiwi» | Igual que 01: la frase entera se buscaba como alimento | mismas líneas que 01 (`nucleoR`, `R_*`) | AUD6.A3 FAIL en la base | La misma lectura única (01) | AUD6.A3 (8) → A4 (8) | FAIL → PASS | — | PASS |
| R18-AUD-04 | P0 | Productos elaborados de la tabla (embutidos, dulces, pan, pastelería…) pasaban como alimento simple; 12 fdc obligatorios | La clasificación miraba solo algunas palabras del nombre; no la subcategoría ni marcas mixtas | `SUBCAT_ELABORADA` l. 9299; `motivoElaboradoTabla` l. 9308; `compuestoTabla` l. 9315 | AUD6.B1: los 12 fdc compatibles con alergia en la base | Clasificación documentada de las 8.194 entradas (§14.2): subcategoría → nombre → curado/ahumado (solo en carnes, pescados…) → marca. «Elaborado» = con restricciones en el hogar pide etiqueta; **no** lo declara incompatible para todos | AUD6.B1 (12) + B1b (8 de la misma clase) → B2 (10 controles: cortes simples, KAMUT, ZESPRI, cocoa en polvo, aceite) | FAIL → PASS; 732 entradas cambian, 0 salen | Algunas de las 732 pueden ser simples de verdad (del lado seguro). Lista con motivo por entrada: `tabla_clasificacion.json` | PASS |
| R18-AUD-05 | P1 | La clasificación debía revisar la tabla completa (no solo los ejemplos); «pan-fried» no debe volver simple a un producto | Correcciones anteriores por ejemplo (R17-AUD-06/07) | mismas líneas que 04; `simpleIdentificado` l. 9388 | B1b FAIL en la base | Misma regla para todas las entradas; «pan-fried» solo no clasifica, «with added solution», «kielbasa» sí | B1b → B2 | FAIL → PASS | Ver 04 | PASS |
| R18-AUD-06 | P0 | Una expresión que no se logra leer quedaba como si estuviera protegida | No había ningún aviso de lo no reconocido | `restriccionesNoLeidas` l. 9700; `marcaNoLeidas` l. 10738 (en `estadoPlanActual` y `estadoAlternativa`) | AUD6.A5 FAIL en la base | Lo no reconocido se dice en el estado del plan («No reconocí «🫕»»), no aprueba y no revela quién lo escribió. Un tipeo de una letra se lee y se avisa («lehce» como «leche») | AUD6.A5 + A5c (pantalla) → A5b (control sin avisos) | FAIL → PASS | El aviso no está en el formulario mismo (D16-01, §14.6) | PASS |
| R18-AUD-07 | P0 | Revisión de etiqueta hecha con 500 g seguía valiendo con 1.000 g en otras pantallas (también sin tamaño publicado) | La ficha del producto copiaba la revisión sin mirar si seguía vigente | `fichaSeguridad` l. 4533 (vigencia l. 4563); `evidenciaRevision` l. 9553 | AUD6C.C1: tarjeta, filtro, compra y ficha seguían «seguras» | La ficha copia la revisión solo si es vigente; si no, dice por qué (`revisionNoAplica`). El envase de origen cuenta aunque la tienda no publique tamaño | AUD6C.C1 (6 rutas, con y sin tamaño) + C1c (ficha) → control «antes del cambio sí» | FAIL → PASS | — | PASS |
| R18-AUD-08 | P0 | La variedad «con maní» no se bloqueaba en la tarjeta, la compra, el menú por tienda, el menú barato ni las sustituciones | La variedad no entraba en la composición revisada | `COMP_CAMPOS_SEG` l. 9527; `versionComposicionN` l. 9552 | AUD6C.C2 FAIL en la base | La variedad entra en la huella SOLO si existe (las huellas antiguas no cambian: C2c) | AUD6C.C2 + C2b → control «con avena» y C2c | FAIL → PASS | — | PASS |
| R18-AUD-09 | P0 | Unir A+B o B+A recuperaba una revisión vieja | La unión daba por válida una revisión sin mirar su evidencia y recalculaba la huella | `uneAlimentoSeg` l. 7107 (`vale` l. 7119) | AUD6C.C3: en orden A+B, revisión vigente y rutas «seguras» | Se conserva solo la revisión con evidencia válida, sin recalcular la huella antigua | AUD6C.C3 (ambos órdenes) → C3b (ambas de 500 g: válida) y C3c | FAIL → PASS | — | PASS |
| R18-AUD-10 | P0 | Sin el catálogo cargado, una referencia fdc inventada y un texto de fuente «probaban» la procedencia | `tablaVerificada` aceptaba la fuente escrita si el catálogo no estaba | `tablaVerificada` l. 9279; vaciado de memorias al cargar el catálogo l. 3932 | AUD6.B3/B4 FAIL en la base | Sin catálogo no hay procedencia: no se da por verificada. Al cargar el catálogo se vacían las memorias de seguridad, compra y calendario | AUD6.B3 (fdc:999999999) → control NY strip real; B4 | FAIL → PASS | Sin conexión al catálogo, más productos piden etiqueta (del lado seguro) | PASS |
| R18-AUD-11 | P0 | Un lote de 100 g usado por dos equipos sin conexión acreditaba 200 g: compra pendiente $0 | Cada consumo «para el plan» acreditaba lo anotado, aunque superara el lote | `cocinadoPlanDe` l. 2737; `asignaInventario` l. 2745; `porRevisarLote` l. 8698 | AUD6D.D1/D1b: pendiente $0, la despensa no lo mostraba | Lo acreditado se limita a lo que el lote pudo dar (el exceso se descuenta de los últimos usos). Los dos eventos quedan; la despensa dice «cantidad por revisar»; no se usa como disponible | D1 y D1b (los dos órdenes) → D2 (sin conflicto) y D4 | FAIL → PASS ($500 en las 3 rutas de dinero) | — | PASS |
| R18-AUD-12 | P1 | Consumo fuera del plan, receta reemplazada después de cocinar | Lo cocinado se ataba a la comida (día y franja), no a la receta | `ING_DIAS` l. 1788; `comidaPlanCocinada` l. 2887; `descuentaReceta` l. 2897 | AUD6D.D5 FAIL en la base | Cada uso recuerda la receta. Si la comida cambia de receta, lo cocinado ya no cubre la nueva | D3, D5 → D5b (vuelve la receta: $0) | FAIL → PASS | Usos antiguos sin receta anotada valen para cualquier receta (compatibilidad hacia atrás) | PASS |
| R18-AUD-13 | P0 | Dinero: $40.000 + $30.000 pagado + $8.000 comprometido + $5.000 alternativa; $0 ≠ sin límite; precio desconocido = NULL | — (el motor ya lo cumplía) | `F3.finanzas` l. 731 (dentro de `F3`, l. 372); `finanzasAlternativa` l. 10009 | AUD6D.D6 PASS en la base | Sin cambios: se agregó la prueba con esperados calculados en la prueba | D6 (43.000 usados, 3.000 exceso, nunca «dentro»; $0 con $1 = exceso 1; sin máximo ≠ dentro; desconocido = no exacto) | PASS → PASS | — | PASS (no era defecto) |
| R18-AUD-14 | P0 | Una semana vacía pasaba como plan válido; una incompleta no se distinguía de una suficiente | `verificaCandidato` no tenía nada que fallara con 0 comidas | `verificaCandidato` l. 9923 (`vacia` l. 9947); `estadosPlan` l. 10708 | AUD6E.E1/E2 FAIL en la base | Semana vacía → no válida, motivo «semana vacía». Estados separados: generado, válido, seguridad, semana completa, cobertura estimada (solo si está completa), económico y adecuación (UNKNOWN). La tarjeta dice «Semana: incompleta» | E1, E2 → E0 (semana completa de adulto: válida, «apto» nunca) | FAIL → PASS | — | PASS |
| R18-AUD-15 | P0 | Perfil protegido: una alternativa con la misma energía y menos proteína pasaba como suficiencia mantenida | En modo seguro (sin metas) la cobertura comparaba solo calorías | `verificaCandidato` l. 9923 (cobertura protegida); `peorDia` l. 9967 en `planificaSemana` | AUD6E.E3/E3b FAIL en la base (menor, embarazo) | En perfiles protegidos se compara con la semana sin presión en calorías **y** proteína (sin inventar metas) | E3 (menor), E3b (embarazo) → control: la misma semana contra sí misma; E3c (adulto) | FAIL → PASS | Otros nutrientes (hierro, calcio…) no se comparan: no hay protocolo validado | PASS |
| R18-AUD-16 | P1 | Dos pestañas: A con fallo en Despensa y B con fallo en Compras; al recargar quedaba solo una marca | Cada pestaña escribía su copia en memoria entera | `persisteFallo` l. 1243; `sueltaFallo` l. 1250; aviso entre pestañas l. 1252 | AUD6F.F1/F1b FAIL en la base | Cada cambio es una operación sobre lo guardado (sumar o quitar UNA sección). Las otras pestañas leen la marca nueva; solo se suelta la sección que de verdad se guardó | F1 (dos pestañas y recarga), F1b (sin aviso) → confirmar una suelta solo esa | FAIL → PASS | Si el almacenamiento entero falla, la marca vive solo en memoria (ya documentado) | PASS |
| R18-AUD-17 | P1 | «Ya está en el servidor» se decidía solo con una marca con hora; una marca perdida entre pestañas dejaba un cambio sin subir para siempre | El salto «nada cambió» miraba solo la marca | `igualAloConfirmado` l. 6854; salto l. 7500 | AUD6F.F2: el cambio no llegó al otro equipo | Además de la marca, evidencia de contenido: cada registro debe estar sellado con su misma huella | F2 → F2b (sin cambios, no sube nada) | FAIL → PASS | Un BORRADO cuya marca se perdió espera al próximo cambio (para no subir lápidas de registros de otra pestaña) | PASS |
| R18-AUD-18 | P1 | Los emojis reconocibles desaparecían en silencio | Se borraban como símbolos | `EMOJI_ALIMENTO` l. 9610 (dentro de la lectura única) | Banco de frases y A5 en la base | 🥜🥛🧀🥚🍳🐟🐠🦐🦀🦞… se leen como su alimento; un emoji desconocido se avisa | A5 (🫕 avisa) → A5b (🥜 protege, sin aviso) | FAIL → PASS | Emojis no listados solo se avisan | PASS |
| R18-AUD-19 | P1 | Alergia, exclusión, preferencia y preparación se confundían («no me gusta el arroz con leche» ≠ «no puedo consumir productos con leche») | Sin distinción del plato y su ingrediente | lectura única (01): `interpretaRestriccion0` l. 9679 | A3b/A4 en la base | El plato excluye solo el plato; «no puedo consumir productos con leche» excluye la leche | A3b → A4 a/b | FAIL → PASS | — | PASS |
| R18-AUD-20 | P1 | «Compartir receta» sin aviso; revisar consistencia de pantallas y textos | El texto compartido no tenía aviso | `textoReceta` l. 5948 | AUD6G.G2 FAIL; G1 FAIL en la base por R18-AUD-01 | Aviso genérico, igual para todos (no dice quién tiene qué restricción) | G1 (Semana, Inicio, Mes, Recetas, Diario) + G2 → G1b (sin restricción, nada marcado) | FAIL → PASS | D16-01 sigue como decisión del propietario (§14.6) | PASS |
| R18-AUD-21 | P1 | Las pruebas debían comprobar que corrieron todos sus escenarios | — | todas las pruebas AUD6 | — | Cada caso cuenta sus escenarios (`todos()` exige el número exacto); H1 exige 64/64 | — | — | — | PASS |
| R18-AUD-22 | P1 | Ningún PASS con evidencia débil (vacío, nulo, función contra sí misma, motivo genérico) | Encontré 2 casos míos (§14.7) | pruebas AUD6 | — | Cada bloqueo exige un motivo que nombre la restricción. La lista compartida no puede estar vacía. Prueba de mutación: 14 mutantes, todos detectados | §14.7 | — | — | PASS |
| R18-AUD-23 | P1 | Combinatoria y TODAS las suites | — | `16_auditoria6h.mjs` | AUD6H.H1 en la base: 4/64 escenarios fallan (adulto con «No comer arroz») | 4 perfiles × 4 presupuestos × 4 frases con invariantes independientes; regresión completa (§14.11) | H1 → H2/H3 | 60/64 → 64/64 | §14.10 | PASS |

### 14.2 Clasificación documentada de la tabla (bloque B)

Las 8.194 entradas de tabla (`fdc:` e `inta:`) de `app/datos/catalogo.json` se clasifican con **una sola regla**
(`motivoElaboradoTabla`). La lista completa, con el motivo de cada entrada, está en
`qa/fase3/regresion_r14/auditoria_6/tabla_clasificacion.json`.

Criterios, en este orden:
1. **Subcategoría elaborada** (`SUBCAT_ELABORADA`, 23 subcategorías): embutidos, dulces, pan, pastelería, galletas,
   cereales de desayuno, snacks, comida rápida, platos preparados, alimentos infantiles, helados, margarinas, etc.
   - Excepciones de un solo ingrediente (`SIMPLE_EN_ELABORADA`): manteca (lard), azúcar granulada, mijo inflado, cacao en
     polvo, gomas de semilla y aceites sin sabor.
2. **Nombre** (`ELABORADO_TABLA`, en español e inglés): pancakes, waffles, salami, kielbasa, «with added solution»,
   bebidas, néctares, gaseosas, sustitutos, imitación, «flavored», «made with», «self-rising», «pasteurized process», etc.
   - Coincidencias que corregí: «danish» (repollo danés), «custard-apple» (chirimoya), «basis for ice cream», «to be
     cured», «cola», «brined» y «en salmuera» (choclo en conserva), «succotash».
3. **Curado o ahumado** (`CURADO_TABLA`), solo en carnes, pescados, lácteos, huevos, bebidas y otros. No se aplica a algas
   ni verduras.
4. **Marca** de un producto mixto (`MARCA_MIXTA`).

Resultado: «preparación o procesado» pasa de 3.138 a **3.870**. Cambian 732 entradas y no sale ninguna.
- Por subcategoría: 239. Por nombre: 479 (incluye curado y ahumado). Por marca: 14.
- Entre los cambios:
  - 51 embutidos;
  - 52 dulces y chocolates;
  - 35 panes;
  - 28 de pastelería;
  - 50 jugos y néctares;
  - 33 gaseosas;
  - 62 carnes «with added solution» (inyectadas con salmuera).
- Están los **12 fdc obligatorios** del mandato.
- Los **controles siguen simples**: cortes simples (incluidos «pan-fried»), KAMUT y ZESPRI (AUD6.B2, 10 controles).

**«Elaborado» no es «incompatible».**
- Sin restricciones en el hogar, todo se puede usar.
- Con restricciones, un elaborado pide revisar su etiqueta («producto envasado sin revisar»). No se bloquea para siempre.
- Las 732 son **candidatas para revisión**, como pide el mandato. Algunas pueden ser simples de verdad; ese error es del lado
  seguro.

### 14.3 Bloque D: variantes del inventario y el dinero

| Variante | Dónde se prueba | Estado |
|---|---|---|
| Conflicto de dos equipos (100 g + 100 g) | AUD6D.D1, D1b | PASS |
| Sin conflicto / intacto / cocinado para el plan | D2, D4 | PASS |
| Consumo fuera del plan | D3 | PASS |
| Receta reemplazada después de cocinar (y vuelta atrás) | D5, D5b | PASS |
| Dos comidas que comparten un ingrediente | D1 (almuerzo y cena con el mismo arroz) | PASS |
| Ejemplo $40.000, $0, sin máximo, precio desconocido | D6 | PASS |
| Parcial, agotado, reservado, vencido, futuro, congelador | INV-R14, ronda5, ronda6, ronda7 (históricas) | PASS (sin cambios) |
| Cambio de porciones | INV-R14, PLA-R14, ronda10–13 | PASS (sin cambios) |
| Pago anulado y restaurado; boletas iguales; comprometido con y sin pago | ronda5, ronda6, ronda7 (R6-17, R6-25) | PASS (sin cambios) |
| Pagado distinto de lo estimado | sin prueba nueva específica en esta ronda | **NOT_RUN** (cubierto solo en parte por R6-25, pagos parciales) |

### 14.4 Bloque E: estados separados del plan

`estadoPlanActual().estadosPlan` informa cada estado por separado. Ninguno se deduce de otro.

| Estado | Qué dice |
|---|---|
| `generado` | si hay comidas |
| `valido` | si pasa la revisión estructural |
| `seguridad` | restricciones del hogar |
| `completo` | si no falta ningún día ni comida |
| `cobertura` | cobertura estimada; solo si la semana está completa y no está vacía |
| `economico` | presupuesto |
| `desembolso` | lo que falta pagar |
| `adecuacion` | `UNKNOWN`: el protocolo sigue apagado y `PROTO_MINIMO_GLOBAL` también |

- No se reduce la suficiencia para que el costo calce.
- En perfiles protegidos no hay metas personales ni recortes; H1 lo comprueba en 48 escenarios.

### 14.5 Bloque F: persistencia, sincronización y privacidad

Lo nuevo:
- marca de fallo común a las pestañas (R18-AUD-16);
- evidencia de contenido además de la hora (R18-AUD-17).

Lo que ya estaba probado y volví a correr sin cambios:
- GET o PUT interrumpido, 409 y 500/503: ronda5, 6, 9 y 10;
- dos equipos, relojes distintos y almacenamiento lleno: PER-R14 y ronda12;
- sin conexión y reconexión: PER-R14 D.20;
- cambio de cuenta: ronda9, 10, 11 y PER-R14 D.19;
- «Otra cuenta tiene cambios» sin datos: PER-R14 D.21.2;
- respaldo de emergencia solo de la cuenta activa: D.22;
- borrados que no reviven: ronda7 y 8.

Riesgo que ya existía (no lo agrandé):
- Una pestaña que sincroniza justo cuando otra acaba de sellar un registro nuevo, cuyo dato aún no le llega (menos de
  250 ms), puede subir ese registro como borrado.
- Lo encontré con una sonda. Mi primera versión de R18-AUD-17 **agrandaba** esa ventana, y la cambié antes de entregar
  (§14.9).

### 14.6 Bloque G: pantallas, textos y D16-01

Con una integrante cuya restricción dice «Alergia al kiwi (y frutilla)», la receta con frutilla queda marcada en:
- Semana;
- Inicio;
- Mes (semana actual);
- Recetas;
- el texto «Diario y semanal».

Ninguna pantalla la llama apta (AUD6G.G1). Antes ya se comprobaban (§12.3, §13.3):
- la lista de compras;
- el menú barato;
- el menú por tienda;
- las sustituciones;
- las semanas guardadas;
- el respaldo de emergencia.

Los textos que salen del hogar:
- «Compartir receta» lleva el aviso genérico. No nombra a la integrante ni su restricción (G2).
- «Compartir lista» tampoco, y se probó con una lista con productos, no vacía.

**D16-01 (decisión pendiente del propietario; NO implementada).** Forma mínima propuesta:
- bajo cada campo de alergia o exclusión del perfil y de cada integrante, una línea que diga lo que la app entendió, por
  ejemplo «Protegido: kiwi, frutilla»;
- si no entendió algo, un aviso, por ejemplo «No reconocí: 🫕»;
- usaría la misma `interpretaRestriccion`, sin un motor nuevo.

Hoy ese aviso aparece solo en el estado del plan (R18-AUD-06). Es una función nueva: decide Philippe.

### 14.7 Bloque H: auditoría de las pruebas y mutación

**Prueba de mutación.** 17 mutantes. Cada uno deshace una corrección de esta ronda. Script en
`qa/fase3/regresion_r14/auditoria_6/mutacion/mutantes.py`; resultado en `mutacion.json`.

| Mutante | Grupo | Lo detectan |
|---|---|---|
| M01 marcaNoLeidas apagado | AUD6A | A5, A5c |
| M14 lectura única apagada | AUD6A | A1, A3, A3b, A5 |
| M02 procedencia sin catálogo | AUD6B | B3 |
| M03 sin clasificación de la tabla | AUD6B | B1, B1b |
| M04 ficha sin mirar vigencia | AUD6C | C1c (nueva) |
| M05 variedad fuera de la huella | AUD6C | C2 |
| M06 unión sin evidencia | AUD6C | C3 |
| M07 sin descontar el exceso | AUD6D | D1, D1b |
| M08 crédito a otra receta | AUD6D | D5 |
| M09 semana vacía válida | AUD6E | E1 |
| M10 protegido solo con calorías | AUD6E | E3, E3b |
| M11 marca de fallo pisada | AUD6F | F1b (nueva) |
| M12 salto sin evidencia de contenido | AUD6F | F2 |
| M13 receta compartida sin aviso | AUD6G | G2 |
| M15 memoria de lectura que no se rehace al cambiar el vocabulario | AUD6H | H3 |
| M16 memoria de lectura modificable desde fuera | AUD6H | H3 |
| M17 cobertura informada en una semana incompleta | AUD6E | E1, E2 |

- Dos mutantes **sobrevivieron** a mis primeras pruebas:
  - M04: otra capa (`etiquetaCubre`) vuelve a revisar la vigencia, así que la ruta seguía segura;
  - M11: el aviso entre pestañas tapaba el defecto.
- Agregué C1c y F1b, que miran la ficha y lo guardado directamente.
- La corrida final, sobre el HTML final, detecta los **17 de 17** (`mutacion/resultado.txt`).
- Para repetirla: `bash qa/fase3/regresion_r14/auditoria_6/mutacion/corre.sh <carpeta temporal>`.

**Pruebas mías que daban PASS por una razón débil (corregidas antes de entregar):**
- AUD6G.G2 comprobaba que «Compartir lista» no revelaba datos, pero la lista estaba **vacía**. Ahora exige un producto.
- AUD6H.H2 tenía una condición confusa que podía pasar con resultados distintos de los esperados. Ahora compara los cuatro
  valores exactos.

No eliminé aserciones históricas ni cambié tolerancias.

### 14.8 Bloque I: tamaño, rendimiento y memorias

- HTML: 1.080.067 bytes (base 1.048.271; +31.796). Límite: 2 MiB.
- No quité validaciones, comentarios esenciales ni recuperaciones.
- **Rendimiento**: 1.560 recetas del recetario, hogar de 7 personas, 17 restricciones escritas como frases. Mediana de 15
  mediciones por versión, en esta máquina; `rendimiento.json`.

| Medición | Base | Rama | Cambio |
|---|---|---|---|
| Motor de restricciones sobre 1.560 recetas | 1.475 ms | 1.601 ms | +9 % |
| Una semana completa del planificador | 5.464 ms | 5.339 ms | −2 % (ruido) |
| Recetas bloqueadas | 1.026 | 1.136 | +110 (frases que antes no protegían) |

- Para no releer cada frase en cada receta, la lectura se guarda (`IR_MEMO`). Se rehace cuando cambia el vocabulario
  (AUD6H.H3) y queda congelada, así que nadie puede modificarla.
- **Memorias sin resultados viejos:**
  - `SEG_MEMO` usa como clave las restricciones y la ficha completa del producto (AUD6H.H2: alergia nueva, alergia quitada,
    ingredientes nuevos);
  - al cargar el catálogo se vacían las memorias de seguridad, compra y calendario (AUD6.B4).

### 14.9 Problemas que causé yo en esta ronda (detectados antes de entregar)

- **R18-AUD-17, primera versión.** También tomaba como «cambio» un sello de otra pestaña cuyo dato aún no llegaba. La
  pestaña habría subido una lápida de un registro ajeno.
  - Lo vi con una sonda: una segunda pestaña recién abierta hacía subir `compras`.
  - Ahora la regla va en un solo sentido: solo lo que esta pestaña tiene sin sellar. F2b comprueba que no se sube nada sin
    cambios.
- **AUD6C.C1c, primera versión**, usaba el mismo código de barras que el control de C2 e hizo fallar C2. Le cambié el
  código.
- **Pruebas débiles** AUD6G.G2 y AUD6H.H2 (§14.7).
- **pytest, primera corrida de la regresión final: 2 FAIL causados por esta ronda.**
  - `test_app_planner_respects_constraints` no llegó a correr («Argument list too long»). La prueba le entrega a Node el
    bloque del planificador como un solo argumento. El bloque pasó de 104.592 a 126.367 bytes con esta ronda, y con el resto
    de la prueba supera el límite de Linux de 128 KiB por argumento.
    - Corrección del arnés, no de la aserción: las 18 llamadas `node -e js` de `tests/test_db.py` ahora entregan el código por
      la entrada estándar (`node -`).
  - `test_alergias_sin_falsos_negativos_conocidos`: sus controles positivos («Panqueques de avena y plátano» con alergia al
    trigo; «Tamarindos» con soya) «probaban» que un alimento era de la tabla solo con la fuente anotada («… · FDC <id>») y sin
    catálogo. Eso es justo lo que R18-AUD-10 ya no acepta.
    - La prueba ahora pone cada alimento de tabla en un catálogo de prueba, como en la app, donde `desdeCatalogo` crea el
      alimento desde la entrada. No se quitó ninguna aserción.
    - Se agregó el caso negativo `panqueSinCatalogo`: la misma receta, con el catálogo sin cargar, no se da por segura. Falla en
      la base (`a2f01ce3`) y pasa en la rama.
  - Corrida final: 93 PASS + 1 omitida.
  - Antes no corrí pytest en las corridas intermedias de los bloques A y B. Debí correrlo.
- **ronda6 A11Y-R6.** Con tres suites en paralelo dio 1 FAIL: Tab no alcanzó 4 controles de Compras. Corrida sola, pasa en
  la versión anterior y en esta (intermitente por carga). En la regresión final (§14.11) no se repitió. Queda anotado como intermitente.

### 14.10 Validaciones externas pendientes

- MINSAL e ISP (Res. 427/2010 y fuentes chilenas sobre caseína, lactoalbúmina y lactoglobulina): no pude abrirlas desde
  aquí. Usé la FDA.
- Los textos reales de R18-AUD-01 … 23: no se entregaron; los reconstruí (§14).
- Safari/WebKit, teléfonos reales, lectores de pantalla reales y D1 real de Cloudflare.
- Una revisión de nutricionista: el protocolo de adecuación sigue apagado y **no se declara ninguna adecuación**.
- Una auditoría independiente: esta la hice yo sobre mi propio trabajo y **no la reemplaza**.

### 14.11 Regresión completa (HTML final)

HTML `76b0f361dd37ac552fa89e4fd049bfdcc95043b581f908e016d1768fa6362403`, 1.080.067 bytes.

Todas las suites corrieron sobre una copia congelada del HTML final (`resumen.txt` y `resultado_*.json` en
`qa/fase3/regresion_r14/auditoria_6/`). La columna «auditoría 5» es la entrega anterior (`a2f01ce3`).

| Suite | Esta entrega | Auditoría 5 |
|---|---|---|
| ronda14 (19 grupos, incluidos AUD6A … H) | **264 PASS** + 1 NO_APLICA | 219 + 1 NO_APLICA |
| ronda14 en `1ca00aa` (antes de la ronda) | 101 PASS / **163 FAIL** / 1 NO_APLICA | 89 / 130 / 1 |
| ronda13 | 139 + 1 NOT_RUN | igual |
| ronda12 | 159 + 1 NO_APLICA | igual |
| ronda11 | 65 | igual |
| ronda10 | 71 | igual |
| ronda9 | 55 | igual |
| ronda8 | 288 + 3 NO_APLICA + 1 BLOCKED + 1 AUSENTE | igual |
| ronda7 | 111 + 1 BLOCKED | igual |
| ronda6 | 78 + 1 NOT_RUN + 2 BLOCKED | igual (el FAIL intermitente de §14.9 no se repitió) |
| ronda5 | 53 + 1 NOT_RUN + 1 BLOCKED | igual |
| ronda4 | 82 + 4 NOT_RUN + 1 BLOCKED | igual |
| ronda3 | 100 + 1 BLOCKED + 1 NOT_RUN | igual |
| matriz (34 casos) | 26 PASS / 2 FAIL (C01, C02) / 5 NOT_RUN / 1 BLOCKED | igual |
| pytest | **93 PASS + 1 omitida** (primera corrida: 2 FAIL, ver §14.9) | 93 + 1 |

- C01 y C02 son el calendario mensual del PR #5, que no está integrado (no se integra en esta ronda).
- Los NOT_RUN, BLOCKED y AUSENTE son los mismos de rondas anteriores: Safari real, lector de pantalla, teléfonos y precios
  de oferta.
- ronda14 sube de 219 a 264 por las 45 verificaciones nuevas.

**Grupos nuevos en la versión auditada (`a2f01ce3`) y en esta entrega** (`resultado_aud6_a2f01ce3.json`):

| Grupo | Verificaciones | PASS en la base | PASS en la rama | PASS en la base (son controles positivos o casos que ya funcionaban) |
|---|---|---|---|---|
| AUD6A | 8 | 1 | 8 | A4 |
| AUD6B | 5 | 1 | 5 | B2 |
| AUD6C | 8 | 2 | 8 | C2c, C3b |
| AUD6D | 8 | 5 | 8 | D2, D3, D4, D5b, D6 |
| AUD6E | 6 | 1 | 6 | E3c |
| AUD6F | 4 | 1 | 4 | F2b |
| AUD6G | 3 | 1 | 3 | G1b |
| AUD6H | 3 | 1 | 3 | H2 |
| **Total** | **45** | **13** | **45** | |

En la base:
- AUD6H.H1 falla en 4 de 64 escenarios, todos de adultos con «No comer arroz»: el plan trae recetas con arroz integral.
- AUD6H.H3 falla porque la lectura única (`interpretaRestriccion`) no existe.
- AUD6E.E0 falla porque los estados separados no existen. Es un control nuevo, no independiente de la corrección.

**Comprobaciones del archivo**:
- sintaxis de los 2 bloques de código: 0 errores;
- `node scripts/integridad.mjs --verificar`: `"ok": true`;
- `app/datos/incrustados.js` y `app/datos/catalogo.json` sin cambios.

## 15. Auditoría 7: mandato de estabilización definitiva (hallazgos R19-AUD-01 … 23)

Base auditada por ChatGPT:
- código `437324c`, evidencia `466ed64`;
- HTML `76b0f361…` (1.080.067 bytes).

Reglas del mandato que se respetaron:
- no se fusionó, no se publicó, no se integró el PR #5 y no se activó el protocolo de adecuación nutricional;
- `PROTOCOLO_NUTRICIONAL` sigue en `null` y `PROTO_MINIMO_GLOBAL` sigue sin definirse (inactivo);
- no hay funciones comerciales nuevas: solo seguridad, funcionamiento, recuperación, accesibilidad y estabilidad;
- no se cambiaron datos nutricionales (`app/datos/incrustados.js` y `app/datos/catalogo.json` sin cambios; integridad «ok»);
- no se sobrescribió la evidencia anterior: todo lo nuevo está en `qa/fase3/regresion_r14/auditoria_7/`;
- datos sintéticos en todas las pruebas; el PR #4 sigue en borrador.

Método para cada hallazgo:
1. reproducirlo en `437324c` con una prueba negativa (lo esperado sale de la regla, escrito a mano);
2. buscar la causa raíz y las otras rutas con la misma causa;
3. corregir en un solo lugar;
4. agregar un control positivo independiente (lo que SÍ debe seguir funcionando);
5. correr la prueba antes (`437324c`) y después (rama);
6. correr las pruebas históricas y resolver cualquier regresión antes del bloque siguiente;
7. agregar un mutante que deshace la corrección y comprobar que la prueba lo detecta.

Commits de código (cada uno probado antes del siguiente):
- `a33f1d0` bloques A y B: restricciones con tres estados y catálogo formulado;
- `fbb3376` bloque C: variedad publicada y presentación ilegible;
- `dec6de4` bloque F: sin lápidas falsas entre pestañas, sin confirmaciones antiguas;
- `3868793` bloques D, G y H: una sola asignación de despensa, montos desconocidos, texto compartido, memorias por versión;
- `b0ab830` rendimiento: arregla la regresión de velocidad que causó el bloque A (§15.8), con el mismo resultado;
- `9bacad6` prueba: `test_app_recetario_vitrina` entrega su código por archivo (§15.5).

Versiones comparadas:
- **437324c** = versión auditada;
- **AB** = commit `a33f1d0` (bloques A y B, antes de C);
- **rama** = esta entrega: el HTML `68cf26cf…` (1.124.170 bytes, < 2 MiB) es el del commit `b0ab830`; `9bacad6` solo cambia una
  prueba.

SHA-256 de los archivos probados (HTML final):

| Archivo | Bytes | SHA-256 | ¿Cambió desde `437324c`? |
|---|---|---|---|
| `app/Mi alimentacion v1.4.html` | 1.124.170 | `68cf26cf4002c0676812fa4dbe55c98a4760c88383809ebaede1a3465f49f33e` | Sí |
| `app/sw.js` | 9.014 | `d1b701eb89070ceeac89e47e522af5704a5e48c59e2851bc543c73c6b212c407` | No |
| `app/datos/incrustados.js` | 1.336.030 | `52e9921b564637534fd90858f42a81f9b6642ae2877e7a5666333bbdc609c1b2` | No |
| `app/datos/catalogo.json` | 4.516.202 | `9388094d3703256f45ba6d305ad0852775b75f64397561514a2ac079d5f3ec20` | No |
| `worker/index.js` | 14.457 | `327d4eddf0d11f43aa5b232c1a5ff884bf372ea2f8c3c7d8f2fc02c55fac45fd` | No |
| `qa/fase3/r14/17_auditoria7a.mjs` | 26.501 | `aeeedd2ab59f0ed6f992902f5a943ffa5bd21b7ea7af40a04dd701b240f4dca8` | nuevo |
| `qa/fase3/r14/18_auditoria7bc.mjs` | 14.612 | `a89e573cb7135580f302b252298e3990a031db6f8988b7ee1fc882ce7d52ae4f` | nuevo |
| `qa/fase3/r14/19_auditoria7fg.mjs` | 13.389 | `2d20546192c56b3fbffbddfab359fa3914dd1ccc1c074252b9e9b6a364af213d` | nuevo |
| `qa/fase3/r14/20_auditoria7d.mjs` | 5.622 | `38210f54516dcf34f091043c5a2bc967dd9e08662cf8c8552a459819ed03eda6` | nuevo |
| `qa/fase3/regresion_r14/auditoria_7/mutacion/mutantes.py` | 4.381 | `37e4942984207b82a5b6143f11c1fd3e0d1e1f949f3a97bcbd8e3cc1119462fa` | nuevo |

HTML de las versiones intermedias:
- `437324c` `76b0f361…`;
- `a33f1d0` `59d4cd31…`;
- `fbb3376` `d23ba8e9…`;
- `dec6de4` `3928b862…`;
- `3868793` `19f4b73c…`.

Pruebas nuevas, en `qa/fase3/r14/`, 40 verificaciones:

| Grupo | Archivo | Verificaciones | 437324c | AB | rama |
|---|---|---|---|---|---|
| AUD7A-R19 | `17_auditoria7a.mjs` | 19 | 1 PASS, 18 FAIL | 19 PASS | 19 PASS |
| AUD7BC-R19 | `18_auditoria7bc.mjs` | 8 | 1 PASS, 7 FAIL | 4 PASS, 4 FAIL | 8 PASS |
| AUD7FG-R19 | `19_auditoria7fg.mjs` | 10 | 0 PASS, 10 FAIL | 0 PASS, 10 FAIL | 10 PASS |
| AUD7D-R19 | `20_auditoria7d.mjs` | 3 | 1 PASS, 2 FAIL | 1 PASS, 2 FAIL | 3 PASS |
| **Total** | | **40** | **3 PASS, 37 FAIL** | **24 PASS, 16 FAIL** | **40 PASS** |

Las 3 verificaciones que ya pasan en `437324c` (AUD7.A6b, AUD7.C2c, AUD7D.H14a) **no** son evidencia de una corrección:
- A6b y C2c ya funcionaban en la base; quedan como controles de que no se rompieron;
- H14a es el control positivo de H14.

Resultados guardados:
- `resultado_aud7_437324c.json`, `resultado_aud7_AB.json`, `resultado_aud7_rama.json`: los 4 grupos con los archivos de prueba
  finales, corridos sobre `git archive` de cada commit;
- `resultado_aud7a_437324c.json` / `resultado_aud7a_rama.json`: corrida anterior del bloque A (se conserva, no se sobrescribe).

### 15.1 Registro de cierre por hallazgo

Las líneas son del HTML final. «Corregido» significa: el defecto se reproduce en `437324c`, la prueba pasa en la rama y el mutante
que deshace la corrección se detecta. **El cierre definitivo lo decide la auditoría independiente.**

| ID | Hallazgo (resumen del mandato) | Causa raíz | Corrección (un solo lugar) | Prueba negativa → control positivo | 437324c → rama | Riesgo residual | Estado |
|---|---|---|---|---|---|---|---|
| R19-AUD-01 | Frases que no protegían o se daban por entendidas: «Alergia kiwi más frutilla», «frutilla por contacto», «muy severa al kiwi sin excepción», «No puedo comer kiwi crudo», «ni frutillas cocidas», «arroz más papa», «maní más frutllla», «kiwi xqzw» | La frase se daba por entendida si UNA palabra era un alimento conocido; «más», «por contacto», «crudo», «sin excepción» no tenían clase | `interpretaRestriccion0` (l. 9923): vocabulario de calificativos (`R_CALIFICA`), dudas (`R_DUDA`, `R_DUDA_FRASE`), «ninguna» (`R_NINGUNA`), adjetivos después de un alimento (`R_ADJ_ALIM`), tramos por alimento; toda palabra que sobra va a «no reconocido» o «duda» | A1a–A1f (manzana, palta y «No tomo té» como controles) | FAIL → PASS | El vocabulario es finito: una frase nueva puede no entenderse, pero queda «sin confirmar», nunca «compatible» | Corregido |
| R19-AUD-02 | «Lehce QA6H»: un alimento llamado «Lehce» en el catálogo editable quitaba la corrección lehce→leche | La corrección de tipeo solo corría sobre palabras desconocidas | l. 9970: una palabra conocida SOLO por tus alimentos o el catálogo igual se revisa contra los alérgenos (`corrigeR`) | A2 (antes, durante y después de agregar el alimento) | FAIL → PASS | Una palabra del catálogo muy parecida a un alérgeno queda «leída como» el alérgeno (exceso de protección, se avisa) | Corregido. También se corrigió la prueba AUD6H.H3, que exigía el defecto (§15.5) |
| R19-AUD-03 | Tres estados (compatible / no cumple / sin confirmar) aplicados en todas las rutas, más D16-01 | `compatibilidad` tenía dos estados; lo no entendido solo se avisaba en el estado del plan | `compatibilidad` agrega el motivo «restricción sin confirmar» (l. 10089) → estado `desconocido`; recetario, plan, tarjeta de tienda/menú barato, filtro de productos, precio de compra, sustituciones y planificador usan esa misma función. D16-01: bajo cada campo de alergia o exclusión se muestra lo que la app entendió | A3a (9 escenarios), A3b (6 rutas), A3c (planificador), A3d (D16-01) | FAIL → PASS | D16-01 era una decisión pendiente (TASKS 4.146); el mandato 7 la pidió dentro de R19-AUD-03. Si el propietario no la quiere, se puede ocultar sin tocar la protección | Corregido |
| R19-AUD-04 | La lista de ingredientes «Arroz, sin información» / «condimentos de la abuela» / «mezcla de especias» / «sabor natural» contaba como completa | `claseIngrediente` no reconocía frases de duda | `claseIngrediente` (l. 9499) con `DUDA_ING`; contrato de `listaIngredientes` (l. 9515): completa solo si cada parte es simple o compuesta conocida | A4 (controles: lista completa real) | FAIL → PASS | Frases de duda nuevas no listadas | Corregido |
| R19-AUD-05 | Producto comercial guardado con origen «personal» se saltaba la revisión de etiqueta | Se confiaba en el campo `origen` | `senalComercial` (l. 9427): marca, código de barras, enlace de tienda o «envasado» exigen etiqueta aunque el origen diga «personal» | A5 (importación antigua, edición, respaldo; control: alimento casero sin señales) | FAIL → PASS | Un producto sin ninguna señal comercial sigue como casero | Corregido |
| R19-AUD-06 | Clara, tortilla, humitas, piure, erizos, picaroco, sulfitos; no confundir umbrales de rotulación con umbrales individuales | Faltaban palabras y platos; los platos sin composición se suponían | `ALERGENO_PAL` (clara/yema → huevo; picaroco → crustáceos; piure y erizo → otros mariscos; sulfitos E220–E228, l. 9292); platos sin composición → «sin confirmar», no «contiene». Cualquier mención de sulfitos protege, sin umbral | A6a–A6d (sal = cloruro de sodio NO se bloquea; manzana) | A6b ya PASS en la base; el resto FAIL → PASS | Res. 427 MINSAL, RSA (DS 977), manual de rotulación e ISP **no son accesibles** desde este entorno | Corregido en la app; **pendiente de validación externa** |
| R19-AUD-07 | Falsos positivos: leche de coco, nuez moscada, pan-fried (y mantequilla de maní, leche de tigre, queso de cabeza) | Se buscaba la palabra sin mirar la frase | `desambigua` (l. 9760; la regla original es `desambigua0`, l. 9759) con `AMBIGUO_RE`, antes de buscar alérgenos; lo que sí tienen se conserva (la mantequilla de maní sigue con maní; la leche de coco envasada sin revisar queda sin confirmar) | A7a, A7b (10 escenarios) | FAIL → PASS | Frases ambiguas nuevas | Corregido |
| R19-AUD-08 | Las 8.194 entradas de tabla: productos formulados como «simples» (fdc:169411, 170180, 169215, 168478) | La regla de «elaborado» no miraba «formulado», «imitación», «estilo crema», «con queso», etc. | `FORMULADO_TABLA` (l. 9407) dentro de `motivoElaboradoTabla`: entran 14 a «elaborado», salen 0; **sin cambiar datos nutricionales** | B1 (4 entradas del mandato; control: pollo y kiwi), B2 (eggnog, queso americano; maíz estilo crema NO «contiene leche»), B3 (muestra independiente, §15.3) | FAIL → PASS | 4 entradas simples quedan como elaboradas (exceso de protección, §15.3) | Corregido |
| R19-AUD-09 | Producto revisado de 500 g; la tienda publica hoy la variedad «con maní» con el MISMO código → la revisión vieja no vale | La variedad publicada no era parte del contrato | `variedadPublicada`, `publicaOtra` (l. 4593, ahora con la variedad), `publicadosMismoCodigo` (l. 4598); `fichaPrecio` guarda la variedad; `evidenciaRevision` (l. 9699) deja de valer si el mismo código publica otra variedad | C1 (6 rutas; controles: sin variedad, avena), C1b (sin conexión) | FAIL → PASS | Si la tienda no publica la variedad, no hay cómo saberlo | Corregido |
| R19-AUD-10 | Una presentación de hoy inválida, desconocida, modificada o ilegible no demuestra nada | Sin presentación de hoy se aceptaba la revisión | `evidenciaRevision`: sin presentación legible → no vale (l. 9716); `fichaPublicada` marca `envaseInvalido` → las 4 rutas de la tienda no ofrecen el producto | C2 (abc, lb, 0, borrada, 1.000 g; control 500 g), C2b (tienda publica abc/0/−500), C2c (8 campos × edición, respaldo y sincronización en los dos órdenes) | C2, C2b FAIL → PASS; C2c ya PASS en la base | Un envase ilegible publicado por la tienda solo afecta a las rutas de la tienda: las del registro siguen con la revisión, porque el registro sigue en 500 g (decisión documentada) | Corregido |
| R19-AUD-11 | Lotes | — | — | AUD6D (8/8) cubre los casos de lotes que construí | Sin reproducción nueva | No tengo el caso concreto del auditor | **Abierto** |
| R19-AUD-12 | Eventos de consumo | — | — | AUD6D.D1/D1b (los dos órdenes), D2–D5 | Sin reproducción nueva | Igual | **Abierto** |
| R19-AUD-13 | Uniones (merges) de lotes y consumos | — | — | AUD6D.D1/D1b, AUD7.C2c | Sin reproducción nueva | Igual | **Abierto** |
| R19-AUD-14 | Una sola fuente entre `asignaInventario` y `asignacionStock`; caso obligatorio $40.000 / $30.000 / $8.000 / $5.000 | `asignacionStock` (caja de cada comida) llamaba aparte a `tengoEnCasaPara` sin acreditar lo ya cocinado para el plan: cocinar el almuerzo con un envase comprado lo volvía a cobrar ($0 en la lista, $500 en la caja) | `asignaInventario` (l. 2789) devuelve también `cocinadoPorRef`; `asignacionStock` (l. 11181) usa `asignaInventario` | AUD7D.H14b (lista, cotización, caja de la semana y del almuerzo = $0); controles H14a ($0 sin cocinar) y H14c (con cena: $500 en las cuatro rutas). El caso de $40.000 → usado 43.000, exceso 3.000, nunca factible: AUD6D.D6 PASS (base y rama) | H14b, H14c FAIL → PASS | Otras rutas de dinero no revisadas en esta ronda | Corregido |
| R19-AUD-15 | Formatos: un precio desconocido no es $0; una meta nula protegida no es 0 | `clp(null)` mostraba «$0» | `clp` (l. 363): desconocido → «sin dato»; `metaTxt` (l. 11236): «sin meta» | AUD7.D15 (null, undefined, texto, NaN; controles: 0 → «$0», 1.500 → «$1.500») | FAIL → PASS | Algún texto que no use `clp` | Corregido |
| R19-AUD-16 | Hogares mixtos | — | — | — | NOT_RUN | — | **Abierto** |
| R19-AUD-17 | Separar las dimensiones (seguridad, nutrición, dinero) con una referencia independiente | — | — | — | NOT_RUN | — | **Abierto** |
| R19-AUD-18 | **CRÍTICO** · Carrera de `sellaLocal`: la otra pestaña escribe el sello antes que sus datos → lápida falsa | `sellaLocal` dejaba lápida a todo registro sellado que faltaba en memoria, aunque esta pestaña nunca lo hubiera tenido | `VISTO_LOCAL` / `anotaVistos` (l. 1064); `sellaLocal` (l. 6901) solo deja lápida si el registro estuvo en la memoria de esta pestaña. **No se subió la espera de 250 ms** | F18 × 6 secciones (compras, alimentos, despensa, recetas, preferencias, plan), 5 pasos cada una: sin lápida falsa, sello conservado, nada en el paquete, datos sellados, borrado legítimo con lápida, copia antigua no revive | FAIL → PASS | Probado con intercalado controlado de funciones, no con dos navegadores reales y servidor | Corregido |
| R19-AUD-19 | Concurrencia de `persisteFallo` / `sueltaFallo` / `cargaFallo` | Una confirmación antigua (lo recibido antes del fallo) soltaba un fallo más nuevo | Cada fallo lleva su momento (`marcaFallo`); `sueltaFallo` (l. 1278) solo suelta si lo confirmado se recibió después. La lista `fallo_sec` sigue igual que antes (una pestaña con la versión anterior la sigue leyendo); los momentos van aparte (`fallo_sec_t`) | F19 (antigua no suelta; nueva sí; otra pestaña más nueva; almacenamiento lleno → memoria; otra cuenta no lo ve; formato de lista conservado; control: formato antiguo) | FAIL → PASS | Si caben la lista pero no los momentos, otra pestaña ve momento 0 (esta pestaña los conserva en memoria) | Corregido |
| R19-AUD-20 | Textos exportados sin datos privados | El diario semanal copiaba el primer motivo, que puede nombrar al integrante y su alergia | `textoDiarioSemanal` (l. 11225): aviso genérico «NO CUMPLE / SIN CONFIRMAR las restricciones del hogar». Revisados también: lista de compras, receta (AUD6G), CSV (precios, registro, despensa, alimentos, recetas), invitación, código de sincronización | G20 (integrante «Integrante Reservado QA7G» con maní y cilantro; control: receta compatible sin aviso) | FAIL → PASS | Textos nuevos futuros | Corregido |
| R19-AUD-21 | Memorias con clave por versión del contenido | `asignacionStock` y `compraEstimadaSemana` usaban la CANTIDAD de recetas y precios: cambiar un ingrediente o un precio devolvía el resultado viejo | La firma usa `VER_DATOS` (sube en cada guardado, en cada sección recibida por sincronización y en cada cambio de otra pestaña) y la identidad de las listas (`idObj`) | H21 (ingrediente cambiado con la misma cantidad de recetas, receta recibida por sincronización, precio cambiado; referencia: el cálculo sin memoria) | FAIL → PASS | `SEG_MEMO` ya usaba el contenido; `IR_MEMO`, el vocabulario | Corregido |
| R19-AUD-22 | Pruebas combinatorias más fuertes | — | Nuevas combinaciones: 8 campos × 3 vías × 2 órdenes (C2c), 6 rutas (A3b, C1, C2b), 6 secciones × 5 pasos (F18), 4 rutas de dinero × 3 casos (H14) | — | — | No es una prueba combinatoria completa (todas las combinaciones de todas las dimensiones) | **Parcial** |
| R19-AUD-23 | Mutantes M18–M28 que fallan en 437324c y pasan después | — | 13 mutantes M18–M30 (§15.6) | — | — | — | Hecho (§15.6) |

### 15.2 Hallazgos R18 que el mandato pidió volver a registrar

| ID | Qué decía | Qué se hizo en la auditoría 6 | Defecto original demostrado corregido ahora | Estado |
|---|---|---|---|---|
| R18-AUD-06 | Una expresión que no se lee quedaba como protegida | Aviso en el estado del plan | Sí: con una restricción no leída, ninguna ruta ofrece la receta como segura (A3a, A3b, A3c FAIL en 437324c → PASS) | Corregido (pendiente de auditoría independiente) |
| R18-AUD-13 | Caso de dinero 40.000 / 30.000 / 8.000 / 5.000 | Sin cambios (AUD6D.D6 PASS) | El caso sigue en PASS. La fuente única (R19-AUD-14) se corrigió, pero R19-AUD-11..13 siguen abiertos | **Abierto** |
| R18-AUD-18 | Emojis | Emojis conocidos leídos como su alimento | Sí: un emoji desconocido (🫕) deja todo «sin confirmar» en las 6 rutas (A3a, A3b) | Corregido (pendiente de auditoría independiente) |
| R18-AUD-19 | Alergia, exclusión, preferencia y preparación se confundían | Plato ≠ ingrediente | Sí: «kiwi crudo», «frutillas cocidas», «Tortilla de papa», «leche de tigre», «queso de cabeza» (A1c, A6a, A7b FAIL en 437324c → PASS) | Corregido (pendiente de auditoría independiente) |

### 15.3 Catálogo (bloque B): muestra independiente

- Regla: `FORMULADO_TABLA` (formulado, imitación, sustitutos, análogos, sabores, estilo crema, «estilo» de cocina, chile en polvo,
  eggnog, barbacoa, teriyaki, chili con carne, queso americano, sin carne, texturizado, «con …», «en salsa …»).
- Entran a «elaborado» 14 entradas, salen 0: fdc:169082, 171319, 169411, 170180, 171258, 173761, 169065, 170863, 169215,
  169346, 169362, 169363, 168478, 168471. Lista completa: `tabla_clasificacion7.json`.
- Muestra independiente: 120 entradas al azar (semilla 20261228), clasificadas **a mano** sin mirar la regla
  (`muestra_independiente_120.json`): 56 simples, 62 elaboradas, 2 dudosas.

| Versión | Simple → simple | Simple → elaborado (exceso) | Elaborado → elaborado | Elaborado → simple (**peligro**) | Dudoso → elaborado |
|---|---|---|---|---|---|
| 437324c | 52 | 4 | 61 | **1** (fdc:170863, queso americano) | 2 |
| rama | 52 | 4 | 62 | **0** | 2 |

- Las 4 de exceso de protección: fdc:168225 (pierna de cerdo, «ham»), 174039 y 174032 (hamburguesa de vacuno), 174291 (tofu con
  nigari). Se dejan así (más vale pedir la etiqueta que suponer).
- Con 120 de 8.194 entradas, 0 peligrosas en la muestra **no prueba** que no haya ninguna en el resto. Límite superior del 95 % para
  la proporción de peligrosas (regla de 3): 3/120 = 2,5 %.

### 15.4 Pruebas antes y después

| Verificación | Qué mide (resumen) | 437324c | a33f1d0 (A+B) | rama |
|---|---|---|---|---|
| AUD7.A1a | «Alergia kiwi más frutilla»: kiwi y frutilla incompatibles (nombrados); manzana y palta compatibles (4… | FAIL | PASS | PASS |
| AUD7.A1b | «Alergia a la frutilla por contacto» y «Alergia muy severa al kiwi sin excepción»: protegen frutilla y… | FAIL | PASS | PASS |
| AUD7.A1c | exclusiones «No puedo comer kiwi crudo» (kiwi y kiwi cocido excluidos), «No puedo consumir kiwi ni… | FAIL | PASS | PASS |
| AUD7.A1d | «Alergia a maní más frutllla»: maní incompatible; frutilla incompatible (leída con error de tipeo);… | FAIL | PASS | PASS |
| AUD7.A1e | una frase NO se da por entendida por tener una palabra conocida: «Alergia al kiwi xqzw» protege el kiwi y… | FAIL | PASS | PASS |
| AUD7.A1f | la LECTURA de cada frase: entidades, palabras desconocidas y dudas separadas (7 frases del mandato + 3… | FAIL | PASS | PASS |
| AUD7.A2 | «lehce» protege la leche ANTES y DESPUÉS de agregar un alimento «Lehce QA7» (y al quitarlo): la receta con… | FAIL | PASS | PASS |
| AUD7.A3a | restricción desconocida (🫕, «?», «alergia», «no sé», «lehce», «kiwi xqzw», «No como más de 2 huevos») →… | FAIL | PASS | PASS |
| AUD7.A3b | la misma regla en todas las rutas: con «🫕» en el hogar, la manzana no se ofrece como segura en recetario,… | FAIL | PASS | PASS |
| AUD7.A3c | planificador con una restricción sin confirmar: no propone ninguna receta como segura y el estado no es… | FAIL | PASS | PASS |
| AUD7.A3d | D16-01: bajo el campo de alergias se muestra lo que la app entendió (protegido, no reconocido, leído… | FAIL | PASS | PASS |
| AUD7.A4 | lista de ingredientes: «Arroz, sin información», «Arroz, condimentos de la abuela», «Arroz, mezcla de… | FAIL | PASS | PASS |
| AUD7.A5 | producto envasado guardado con origen «personal» (de una importación antigua, editado a mano o restaurado… | FAIL | PASS | PASS |
| AUD7.A6a | «Alergia a la clara»: el huevo entero es incompatible; «yema» igual; la manzana compatible. «Tortilla de… | FAIL | PASS | PASS |
| AUD7.A6b | sin suponer la receta: «Tortilla de zanahoria» SIN composición → sin confirmar (no «contiene»); hecha con… | PASS | PASS | PASS |
| AUD7.A6c | mariscos chilenos: con alergia a los «mariscos», piure, erizo y picaroco son incompatibles; con alergia a… | FAIL | PASS | PASS |
| AUD7.A6d | sulfitos: «sulfitos» y «metabisulfito de sodio» protegen un alimento con metabisulfito; la sal (cloruro de… | FAIL | PASS | PASS |
| AUD7.A7a | leche de coco: con alergia a la leche, la leche de coco casera (coco y agua) es compatible; una receta con… | FAIL | PASS | PASS |
| AUD7.A7b | nuez moscada, pan-fried, mantequilla de maní, leche de tigre y queso de cabeza: sin falsos positivos y sin… | FAIL | PASS | PASS |
| AUD7.B1 | alergia maní: frutos secos FORMULADOS a base de trigo (fdc:169411, fdc:170180), maíz «estilo crema»… | FAIL | PASS | PASS |
| AUD7.B2 | alergia leche: el «Eggnog» (fdc:171258, el nombre en castellano no dice leche) y el queso americano… | FAIL | PASS | PASS |
| AUD7.B3 | MUESTRA independiente de 120 entradas de la tabla clasificadas a mano: ninguna elaborada (E) ni dudosa (D)… | FAIL | PASS | PASS |
| AUD7.C1 | producto revisado (500 g, código X); la tienda publica HOY la variedad «con maní» (o el sabor «maní… | FAIL | FAIL | PASS |
| AUD7.C1b | la variedad publicada queda en el registro del precio (fichaPrecio) y se evalúa SIN conexión: un precio… | FAIL | FAIL | PASS |
| AUD7.C2 | revisión de 500 g: si la presentación de HOY es ilegible («abc»), de unidad desconocida («lb»), cero,… | FAIL | FAIL | PASS |
| AUD7.C2b | la tienda publica un envase ILEGIBLE («abc», 0 o negativo) del producto revisado de 500 g: no demuestra… | FAIL | FAIL | PASS |
| AUD7.C2c | cambios por otras vías (edición, respaldo importado o restaurado, y sincronización en LOS DOS órdenes) de… | PASS | PASS | PASS |
| AUD7.F18 | «alimentos»: el sello de la otra pestaña llega antes que sus datos → sin lápida falsa (ni aquí ni en lo… | FAIL | FAIL | PASS |
| AUD7.F18 | «recetas»: el sello de la otra pestaña llega antes que sus datos → sin lápida falsa (ni aquí ni en lo que… | FAIL | FAIL | PASS |
| AUD7.F18 | «despensa»: el sello de la otra pestaña llega antes que sus datos → sin lápida falsa (ni aquí ni en lo que… | FAIL | FAIL | PASS |
| AUD7.F18 | «compras»: el sello de la otra pestaña llega antes que sus datos → sin lápida falsa (ni aquí ni en lo que… | FAIL | FAIL | PASS |
| AUD7.F18 | «prefs»: el sello de la otra pestaña llega antes que sus datos → sin lápida falsa (ni aquí ni en lo que… | FAIL | FAIL | PASS |
| AUD7.F18 | «plan»: el sello de la otra pestaña llega antes que sus datos → sin lápida falsa (ni aquí ni en lo que… | FAIL | FAIL | PASS |
| AUD7.F19 | una confirmación de lo recibido ANTES del fallo no lo suelta; una de lo recibido DESPUÉS sí; un fallo de… | FAIL | FAIL | PASS |
| AUD7.G20 | el diario semanal que se comparte avisa «NO CUMPLE / SIN CONFIRMAR las restricciones del hogar» sin el… | FAIL | FAIL | PASS |
| AUD7.D15 | montos: desconocido (null, undefined, texto, NaN) → «sin dato», nunca «$0»; cero explícito → «$0»; $1.500… | FAIL | FAIL | PASS |
| AUD7.H21 | la asignación de la despensa guardada en memoria se rehace cuando cambia el INGREDIENTE de una receta… | FAIL | FAIL | PASS |
| AUD7D.H14a | control: envase de 100 g a $500 comprado, almuerzo de 100 g en el plan, SIN cocinar: lista, cotización,… | PASS | PASS | PASS |
| AUD7D.H14b | (caso adverso) se COCINA el almuerzo con el envase comprado (botón real): lista, cotización, caja de la… | FAIL | FAIL | PASS |
| AUD7D.H14c | control: cocinado el almuerzo, el plan también pide la cena (100 g): lista, cotización y caja de la semana… | FAIL | FAIL | PASS |

Además, la verificación histórica cambiada HOG-R4 «informe exportado» (§15.5) corrida en `437324c`: **FAIL**. El texto compartido
decía «⚠ NO CUMPLE: contiene maní (Ana)» (`resultado_ronda4_HOG_437324c.json`). En la rama: PASS.

### 15.5 Diferencias en las pruebas históricas

Cambiaron **cuatro** pruebas históricas. Las cuatro diferencias completas están en `qa/fase3/regresion_r14/auditoria_7/`.
- En tres cambió lo que exigen: lo que pedía la prueba vieja es el defecto que el mandato pide corregir, o lo contradice.
- En una solo cambió cómo entrega su código a `node`; exige lo mismo que antes.

| Prueba | Antes exigía | Ahora exige | Por qué | Diferencia |
|---|---|---|---|---|
| AUD6H.H3 (`r14/16_auditoria6h.mjs`) | Que al aparecer un alimento «Lehce QA6H», «lehce» dejara de leerse como leche (`leido1` vacío) | Que la receta con leche entera quede bloqueada «contiene leche» antes, durante y después del cambio, y que la lectura siga siendo «leche» | Lo viejo ES el defecto R19-AUD-02 | `correccion_AUD6H_H3.diff` |
| HOG-R4, «informe exportado» (`ronda4.mjs`) | «NO CUMPLE» **y** el nombre «Ana» en el texto que se comparte | «NO CUMPLE» **sin** «Ana» ni «contiene maní» | R19-AUD-20 pide textos compartidos sin datos privados: lo contrario del requisito de la 4.ª ronda | `correccion_ronda4_HOG_informe.diff` |
| `test_despensa_sin_cantidad_se_compra_y_se_avisa` (`tests/test_db.py`) | 2 usos de `asignaInventario` y 1 de `tengoEnCasaPara` («la caja sigue con tengoEnCasaPara») | 3 y 0 | Esa llamada aparte era el defecto R19-AUD-14 | `correccion_test_db_asignacion.diff` |
| `test_app_recetario_vitrina` (`tests/test_db.py`) | Lo mismo que ahora; el código iba como argumento de `node -e` | Lo mismo; el código va en un archivo y se evalúa con el mismo `node -e` (mismo `process.argv[1]`) | Con el HTML final, el código pasó los 131.072 bytes que Linux acepta en un argumento («Argument list too long»). No es una falla de la app. Un error dentro del código sigue haciendo fallar la prueba | `correccion_test_db_vitrina_argumento.diff` |

No se quitó ninguna otra aserción. Ninguna otra prueba de `qa/fase3/*.mjs`, `qa/fase3/r14/1[0-6]_*.mjs` ni `tests/` cambió
(`git diff 466ed64 -- qa/fase3 tests` lo muestra).

Regresiones que causé yo en esta ronda y resolví antes de seguir:
1. **AUD6F.F1b** falló en la regresión intermedia. El primer arreglo de R19-AUD-19 guardaba la marca de fallo como objeto
   `{sección: momento}`; la prueba, y una pestaña con la versión anterior de la app, esperan una lista. Se volvió a la lista de
   siempre y los momentos se guardan aparte (`fallo_sec_t`). AUD6F 4/4; AUD7.F19 ahora también verifica el formato.
2. **5 pruebas de `tests/`** fallaron (las pruebas rápidas cargan solo el bloque del motor de restricciones): yo había movido
   `idObj` fuera de ese bloque. Se devolvió a su lugar.
3. **1 prueba de `tests/`** falló porque `evidenciaRevision` llamaba a `publicadosMismoCodigo`, que está fuera de ese bloque. Se
   protegió con `typeof`, como las demás llamadas de ese bloque.
4. **Velocidad**: la primera regresión completa (HTML `19f4b73c…`) pasó sin FAIL, pero la sonda de rendimiento mostró la revisión
   de recetas un 49 % más lenta y la semana un 35 % más lenta. El perfil de CPU apuntó a `desambigua` (bloque A). Se corrigió en
   `b0ab830` sin cambiar resultados (§15.8) y la regresión completa se repitió sobre el HTML final.
5. **pytest, 1 FAIL** en esa repetición: `test_app_recetario_vitrina`, por el tamaño del argumento (fila 4 de la tabla). Las 8 líneas
   de `b0ab830` pasaron el límite: con `19f4b73c` faltaban 815 bytes para llegar. Se corrigió en `9bacad6`. Las demás pruebas que
   usan `node -e` llegan a 109.692 bytes como máximo (`margen_argumento_node.txt`).

### 15.6 Mutantes M18–M30

Cada mutante deshace UNA corrección (`mutacion/mutantes.py`; se corre con `mutacion/corre.sh`). Un mutante está «detectado» si al
menos una verificación de su grupo falla. Resultado sobre el HTML final: `mutacion/resultado.txt`.

| Mutante | Hallazgo | Qué deshace | Grupo | Verificaciones que lo detectan | Resultado |
|---|---|---|---|---|---|
| M18_sinConfirmarApagado | R19-AUD-01/03 | lo no entendido deja de dar «sin confirmar» | AUD7A-R19 | AUD7.A1d, AUD7.A1e, AUD7.A2, AUD7.A3a, AUD7.A3b, AUD7.A3c | detectado |
| M19_catalogoQuitaTipeo | R19-AUD-02 | el catálogo editable vuelve a quitar la corrección de tipeo | AUD7A-R19 | AUD7.A2 | detectado |
| M20_listaSinDuda | R19-AUD-04 | «sin información» vuelve a contar como ingrediente conocido | AUD7A-R19 | AUD7.A4 | detectado |
| M21_personalSinSenal | R19-AUD-05 | origen «personal» con marca o código vuelve a saltarse la etiqueta | AUD7A-R19 | AUD7.A5 | detectado |
| M22_sinDesambiguar | R19-AUD-07 | sin desambiguar leche de coco, nuez moscada, pan-fried | AUD7A-R19 | AUD7.A7a, AUD7.A7b | detectado |
| M23_formuladoSimple | R19-AUD-08 | los formulados de la tabla vuelven a ser simples | AUD7BC-R19 | AUD7.B1, AUD7.B2, AUD7.B3 | detectado |
| M24_variedadIgnorada | R19-AUD-09 | la variedad publicada deja de contar | AUD7BC-R19 | AUD7.C1, AUD7.C1b | detectado |
| M25_presentacionDesconocida | R19-AUD-10 | una presentación ilegible vuelve a demostrar la revisada | AUD7BC-R19 | AUD7.C2 | detectado |
| M26_lapidaFalsa | R19-AUD-18 | un registro que falta por un momento vuelve a dejar lápida | AUD7FG-R19 | AUD7.F18 ×6 | detectado |
| M27_confirmacionAntigua | R19-AUD-19 | una confirmación antigua vuelve a soltar un fallo nuevo | AUD7FG-R19 | AUD7.F19 | detectado |
| M28_memoPorCantidad | R19-AUD-21 | la memoria vuelve a depender de la cantidad | AUD7FG-R19 | AUD7.H21 | detectado |
| M29_textoConMotivo | R19-AUD-20 | el texto compartido vuelve a copiar el motivo con el nombre | AUD7FG-R19 | AUD7.G20 | detectado |
| M30_cajaSinCocinado | R19-AUD-14 | la caja vuelve a calcular la despensa aparte | AUD7D-R19 | AUD7D.H14b, AUD7D.H14c | detectado |

**13/13 detectados.** Además, cada corrección se reprodujo como FAIL en `437324c` (§15.4). Los mutantes M01–M17 de la auditoría 6
siguen en `auditoria_6/mutacion/`. Límite: un mutante detectado solo prueba que ESA forma de deshacer la corrección se nota; otras
formas pueden sobrevivir.

### 15.7 Regresión completa (HTML final)

Corrí la regresión completa dos veces, cada una de corrido y sin otras cargas:
- sobre `19f4b73c` (commit `3868793`); se guarda como historial en `regresion_19f4b73c/`;
- sobre el HTML final `68cf26cf` (commit `b0ab830`), después del arreglo de velocidad.

Cada corrida usó una copia hecha con `git archive`, idéntica al commit (`app/` y `worker/` comparados con `diff -rq`).
`resultado_matriz.json` lo confirma con `html_igual_a_commit: true`.

| Suite | Auditoría 6 (`76b0f361…`) | 1.ª corrida (`19f4b73c…`) | **Final (`68cf26cf…`)** | Diferencia con la auditoría 6 |
|---|---|---|---|---|
| matriz (34 casos) | 26 PASS · 2 FAIL · 5 NOT_RUN · 1 BLOCKED | 26 PASS · 2 FAIL · 5 NOT_RUN · 1 BLOCKED | 26 PASS · 2 FAIL · 5 NOT_RUN · 1 BLOCKED | igual |
| ronda3 | 100 PASS · 1 NOT_RUN · 1 BLOCKED | 100 PASS · 1 NOT_RUN · 1 BLOCKED | 100 PASS · 1 NOT_RUN · 1 BLOCKED | igual |
| ronda4 | 82 PASS · 4 NOT_RUN · 1 BLOCKED | 82 PASS · 4 NOT_RUN · 1 BLOCKED | 82 PASS · 4 NOT_RUN · 1 BLOCKED | igual |
| ronda5 | 53 PASS · 1 NOT_RUN · 1 BLOCKED | 53 PASS · 1 NOT_RUN · 1 BLOCKED | 53 PASS · 1 NOT_RUN · 1 BLOCKED | igual |
| ronda6 | 78 PASS · 1 NOT_RUN · 2 BLOCKED | 78 PASS · 1 NOT_RUN · 2 BLOCKED | 78 PASS · 1 NOT_RUN · 2 BLOCKED | igual |
| ronda7 | 111 PASS · 1 BLOCKED | 111 PASS · 1 BLOCKED | 111 PASS · 1 BLOCKED | igual |
| ronda8 | 288 PASS · 1 BLOCKED · 3 NO_APLICA · 1 AUSENTE | 288 PASS · 1 BLOCKED · 3 NO_APLICA · 1 AUSENTE | 288 PASS · 1 BLOCKED · 3 NO_APLICA · 1 AUSENTE | igual |
| ronda9 | 55 PASS | 55 PASS | 55 PASS | igual |
| ronda10 | 71 PASS | 71 PASS | 71 PASS | igual |
| ronda11 | 65 PASS | 65 PASS | 65 PASS | igual |
| ronda12 | 159 PASS · 1 NO_APLICA | 159 PASS · 1 NO_APLICA | 159 PASS · 1 NO_APLICA | igual |
| ronda13 | 139 PASS · 1 NOT_RUN | 139 PASS · 1 NOT_RUN | 139 PASS · 1 NOT_RUN | igual |
| ronda14 | 264 PASS · 1 NO_APLICA | 304 PASS · 1 NO_APLICA | 304 PASS · 1 NO_APLICA | +40 PASS (los 4 grupos nuevos) |
| ronda14 sobre `1ca00aa` (antes de la ronda 14) | 101 PASS · 163 FAIL · 1 NO_APLICA | 103 PASS · 201 FAIL · 1 NO_APLICA | 103 PASS · 201 FAIL · 1 NO_APLICA | +38 FAIL, +2 PASS: las 40 verificaciones nuevas corridas en `1ca00aa` |
| pytest (`tests/`) | 93 passed · 1 skipped | 93 passed, 1 skipped | 93 passed, 1 skipped | igual (con `test_db.py` adaptado, §15.5) |

- **pytest en la corrida final:** 1 FAIL (`test_app_recetario_vitrina`, «Argument list too long», §15.5 fila 4;
  `pytest_antes_9bacad6.log`). Se corrigió en `9bacad6` y pytest completo se repitió: 93 passed · 1 skipped (`pytest.log`).
- **matriz:** los 2 FAIL son C01 y C02 (selector de mes y navegación del calendario). Pertenecen al PR #5, que el mandato prohíbe
  integrar. Igual que en las auditorías anteriores.
- **ronda14 sobre `1ca00aa`:** es la referencia «antes» de toda la ronda 14, así que más FAIL es lo esperado (pruebas nuevas sobre
  código viejo). Las 2 nuevas que pasan allí son AUD7.A6b y AUD7D.H14a: un control y un caso que ya funcionaba (no prueban
  correcciones).
- Los NOT_RUN / BLOCKED / NO_APLICA / AUSENTE son los mismos que en la auditoría 6. Piden un teléfono, un lector de pantalla, el
  PR #5 o un servicio externo. No se convirtió ninguno en PASS.
- La integridad del módulo de datos dio «ok» antes de cada commit.

### 15.8 Tamaño y rendimiento

**Tamaño**
- HTML: `437324c` 1.080.067 bytes → final 1.124.170 bytes (+44.103; el límite de la ronda es 2 MiB = 2.097.152).
- Módulo de datos `incrustados.js` (1.336.030 bytes) y `catalogo.json` sin cambios (integridad «ok»).

**Rendimiento** (`rendimiento.json`; misma sonda de la auditoría 6, sin cambios)
- Método: 5 corridas por versión, alternadas con la base, de a una y en el mismo contenedor. Cada corrida hace 3 pasadas de
  `compatibilidad()` sobre 1.560 recetas (con la memoria de seguridad vaciada antes de cada pasada) y 2 semanas completas, para
  un hogar de 7 personas con 6 frases de restricciones.
- La base se midió dos veces y dio lo mismo (1.639 y 1.648 ms): las mediciones son comparables.

| Versión | Revisión de 1.560 recetas, ms: mediana (mín–máx) · vs base | 1.ª pasada (sin memoria), mediana | Semana del hogar, ms: mediana (mín–máx) · vs base | Recetas no ofrecidas |
|---|---|---|---|---|
| 437324c (medición 1) | 1.639 (1.340–2.164) | 1.808 | 5.324 (4.707–5.976) | 1.136 |
| `19f4b73c` (antes del arreglo) | 2.443 (2.082–2.777) · +49 % | 2.639 | 7.173 (6.363–8.730) · +35 % | 1.206 |
| 437324c (medición 2) | 1.648 (1.347–1.847) | 1.796 | 5.275 (4.712–5.772) | 1.136 |
| **final `68cf26cf`** | 1.984 (1.534–2.332) · +20 % | 2.235 | 5.663 (5.155–6.033) · +7 % | 1.206 |

**Regresión de velocidad encontrada y corregida** (`b0ab830`):
- Causa (perfil de CPU con la misma sonda): `desambigua` (R19-AUD-07) hacía 13 reemplazos sobre el texto completo de cada
  receta, en cada llamada. Sumaba unos 4,1 s de CPU propios en la medición.
- Arreglo: cada regla exige una palabra completa (leche, queso, crema, pan, milk, butter, nuez, estilo, choclo…). Un texto sin
  ninguna sale igual, así que se devuelve sin recorrerlo (91 % de los textos de los datos). El resultado depende solo del texto
  y se recuerda (memoria acotada a 20.000 textos). Después del arreglo, `desambigua` suma unos 0,34 s.
- Mismo resultado: `equivalencia_desambigua.cjs` compara la regla original con la nueva en 89.470 casos: 43.939 textos del
  catálogo y del módulo de datos, sus versiones sin tildes, casos armados y pares unidos con « | », como arma la app el texto de
  una receta. Resultado: **0 diferencias**. Control: si se quita «pan» de la lista, el script encuentra 145 diferencias
  («pan-broiled»), así que la prueba no es vacía.

**Lo que queda:**
- La revisión sigue un 20 % más lenta que en `437324c` (24 % en la primera pasada) y la semana un 7 %.
- El resto del tiempo está repartido en funciones que ya existían (búsqueda de palabras, `sinTildes`, las reglas de elaborados) y
  en las reglas nuevas de los bloques A y B. No hay otro punto caliente nuevo.
- En la app, el resultado de cada receta se recuerda hasta el siguiente cambio de datos (`SEG_MEMO`), así que ese costo se paga
  una vez por cambio, no en cada pantalla.
- No se midió en un teléfono: en uno de gama baja todo puede ser varias veces más lento (**NOT_RUN**).

**Por qué hay 70 recetas no ofrecidas de más** (1.136 → 1.206): no es una regresión, pero tiene costo de uso.
- Se comprobó con los motivos completos de cada receta.
- La causa es la entrada fdc:171319 «Especias, ají en polvo» (en la fuente, «Spices, chili powder»: la mezcla de ají, comino,
  ajo, orégano y sal). El bloque B la pasó a «elaborado» (§15.3).
- Las recetas con motivo «producto envasado sin revisar (Especias)» pasaron de 26 a 136. 120 recetas de la biblioteca usan esa
  entrada.
- Esas recetas piden revisar una vez la etiqueta del ají en polvo en «Alimentos»; después se ofrecen. Ver §15.11.

### 15.9 Validaciones externas pendientes

- Res. 427 MINSAL, Reglamento Sanitario de los Alimentos (DS 977, art. 107), manual de rotulación e ISP: **no accesibles** desde
  este entorno (fuera de la lista de sitios permitidos). Lo que la app hace con sulfitos, clara/yema, mariscos chilenos y platos
  queda **Pendiente de validación externa**. Ningún umbral de rotulación se usa como umbral seguro para una persona.
- Teléfonos físicos y navegadores reales: **NOT_RUN**. Ver §15.11.

### 15.10 Problemas abiertos

- R19-AUD-11, 12, 13 (lotes, consumos, uniones): sin reproducción nueva; falta el caso concreto del auditor.
- R19-AUD-16, 17 (hogares mixtos, dimensiones separadas): no trabajados en esta ronda.
- R19-AUD-22: combinatoria parcial.
- R18-AUD-13: abierto mientras R19-AUD-11..13 sigan abiertos.
- Carrera entre pestañas (R19-AUD-18/19): probada con intercalado de funciones, no con dos navegadores, servidor y recarga.
- Rendimiento: la revisión de recetas sigue un 20 % más lenta que en `437324c` y la semana un 7 % (§15.8); sin medición en un
  teléfono.
- Otros riesgos conocidos:
  - «aceite vegetal» se trata como simple;
  - «crema de zapallo» da «contiene leche» (exceso de protección);
  - una palabra que solo existe en el catálogo es desconocida hasta que el catálogo carga (queda «sin confirmar»);
  - un envase ilegible publicado por la tienda solo afecta a las rutas de la tienda (R19-AUD-10).

### 15.11 Decisiones del propietario

1. D16-01 (mostrar lo que la app entendió bajo cada campo): el mandato 7 lo pidió; quedó implementado. ¿Se mantiene?
2. Exceso de protección en 4 entradas de la tabla (§15.3): ¿se aceptan como «elaboradas»?
2b. «Especias, ají en polvo» (fdc:171319) como elaborado: la fuente es la mezcla estadounidense («chili powder»), así que lo
   correcto es pedir la etiqueta. En Chile, «ají en polvo» suele ser ají puro. Hoy 120 recetas piden revisar esa etiqueta una vez.
   ¿Se mantiene así, o se agrega un «ají en polvo puro» simple como alternativa? Agregarlo es un dato nuevo: necesita una
   fuente.
3. Una restricción sin confirmar deja **toda** receta «sin confirmar» hasta que se corrija la frase: el planificador no propone
   nada como seguro. Es lo más seguro, pero bloquea el uso. ¿Se acepta?
4. Versión de prueba con datos solo sintéticos para teléfonos físicos y navegadores reales: el mandato la pide «cuando se cierren
   los defectos críticos». R19-AUD-18 (crítico) está corregido, pero R19-AUD-11..13 y 16/17 siguen abiertos. Publicar una versión de
   prueba es un despliegue: **necesita autorización del propietario** y no se hizo.

## 16. Auditoría 9: mandato de estabilización (hallazgos R20-AUD-01 … 24)

Base auditada por ChatGPT:
- código `9bacad6`, evidencia `ae9c024`;
- HTML `68cf26cf…` (1.124.170 bytes).

**Aviso sobre los identificadores.** El mandato nombra R20-AUD-01 … 24, pero no trae el texto completo de cada hallazgo. Por eso,
la correspondencia entre número y tema de esta sección es **inferida** a partir de los temas del mandato (clasificación,
inventario, nutrición, sincronización, pruebas). Si la auditoría independiente numeró distinto, la tabla 16.1 sirve igual por
tema, y hay que corregir el número.

Reglas del mandato que se respetaron:
- no se fusionó, no se publicó, no se integró el PR #5 y no hay cambios comerciales;
- `PROTOCOLO_NUTRICIONAL` sigue en `null` y `PROTO_MINIMO_GLOBAL` sigue sin definirse (inactivo);
- `app/datos/incrustados.js` y `app/datos/catalogo.json` sin cambios (integridad «ok» antes de cada commit);
- ningún ejemplo se corrigió con una excepción individual: cada corrección está en la regla común (ver la columna «Causa»);
- datos sintéticos en todas las pruebas; el PR #4 sigue en borrador;
- la evidencia anterior no se sobrescribió: lo nuevo está en `qa/fase3/regresion_r14/auditoria_9/`.

Método, el mismo para cada hallazgo:
1. reproducirlo en `9bacad6` con una prueba negativa, con el valor esperado escrito a mano;
2. agregar un control positivo independiente;
3. corregir la causa en un solo lugar;
4. correr la misma prueba antes (`9bacad6`) y después (rama);
5. correr las pruebas del mismo tema y la ronda 14 completa;
6. agregar un mutante que deshace la corrección y comprobar que la prueba lo detecta.

Commits (código, y su evidencia):

| Bloque | Código | Evidencia | Grupo nuevo: `9bacad6` → rama | Ronda 14 completa con ese HTML |
|---|---|---|---|---|
| A · seguridad alimentaria (R20-AUD-01..09, AUD9-N1) | `321eca6` | `321eca6` | AUD9A-R20: 5/24 → 24/24 | 328 PASS · 1 NO_APLICA (`d4b94df8…`) |
| B · inventario y finanzas (R20-AUD-10..14, AUD9-N2, N3) | `48a9f13` | `0483e82` | AUD9B-R20: 8/29 → 29/29 | 357 PASS · 1 NO_APLICA (`2f89d0ba…`) |
| C+D · hogares mixtos, sincronización y privacidad (R20-AUD-15..20) | `b280ae9` | `b280ae9` | AUD9C-R20: 5/16 → 16/16 · AUD9D-R20: 4/11 → 11/11 | 385 PASS · 1 NO_APLICA · 6 FAIL (`4ccee953…`; los 6 FAIL son AUD9E, del bloque E que aún no estaba) |
| E · memorias y pruebas (R20-AUD-21..24, AUD9-N4, N5) | `5af7d49` | `5af7d49` | AUD9E-R20: 1/7 → 7/7 | 391 PASS · 1 NO_APLICA (`3289c80f…`) |
| Regresiones de A y E halladas en la regresión completa (16.2) | `3c5274c` | `3c5274c` y el commit de cierre de esta sección | AUD9A-R20 con A7b y A9d: 5/26 → (`5af7d49`) 24/26 → 26/26 | 393 PASS · 1 NO_APLICA (`13e8e3a2…`, final) |

### 16.1 Registro por hallazgo

Las líneas son del HTML final (`13e8e3a2…`). «Corregido» significa:
- el defecto se reprodujo en `9bacad6`;
- la prueba pasa en la rama;
- el mutante que deshace la corrección se detecta.

**El cierre definitivo lo decide la auditoría independiente.**

| ID | Tema | Causa común | Corrección | Pruebas: negativas / control | Mutantes | Estado |
|---|---|---|---|---|---|---|
| R20-AUD-01 | Texto desconocido, mezcla incompleta o declaración vaga contaban como composición confirmada | Una palabra no reconocida dentro de una lista se leía como «sin nada de lo restringido» | Vocabulario estricto de la composición: lo no reconocido deja la lista «sin confirmar» | A1a, A1b FAIL → PASS · A1c PASS en 9b (no reproducido, ver 16.3) · control A12 | M31 detectado | Corregido |
| R20-AUD-02 | Paréntesis múltiples, anidados o rotos | La lectura de paréntesis no cubría varios seguidos, anidados ni rotos | Lectura por grupos y por capas; un paréntesis roto no es lista confirmada | A2a, A2b FAIL → PASS · control A2c | M32 detectado · M32a sobrevive (capa redundante) | Corregido |
| R20-AUD-03 | `desambigua` borraba un alimento real («choclo cremoso») | La regla de «estilo cremoso» tapaba el ingrediente | Las reglas de nombres ambiguos conservan el alimento (`desambigua`) | A3a, A3b FAIL → PASS | M33 detectado · M33a sobrevive (regla redundante) | Corregido |
| R20-AUD-04 | Códigos E/INS y sulfitos | Los códigos se buscaban escritos de una sola forma | Normalización única de E223 / E-223 / E 223 / INS 223; sulfitos por código; frutas sulfitadas de la tabla | A4a, A4b, A11 (AUD9-N1) FAIL → PASS | M34, M36 detectados | Corregido |
| R20-AUD-05 | Lo habitual de un plato contra lo declarado | «Tortilla» → «contiene huevo» aunque nadie lo declaró | Lo habitual da «puede contener» (sin confirmar), lo declarado manda | A5a FAIL → PASS · A5b PASS en 9b (no reproducido) | M35 detectado | Corregido |
| R20-AUD-06 | Identificadores comerciales escritos de otra forma | `origen: personal` con «EAN:…» o una URL con espacio saltaba la revisión | Señales comerciales normalizadas; también por la ruta real de importación | A6a, A6b FAIL → PASS | M37 detectado | Corregido |
| R20-AUD-07 | `frescoSinEtiqueta` | Un producto fresco seguía «sin etiqueta» aunque publicara variedad, elaboración o envase | `frescoSinEtiqueta` (l. 4672) mira variedad, elaboración, envase y composición. Un código de FÁBRICA es envase; el que la tienda asigna a lo fresco suelto (balanza GS1, PLU, código interno) no (`codigoDeTienda`, l. 4670; corrige la regresión de 16.2) | A7, A7b FAIL → PASS · ALE-R6, ALE-R7, ALI-R8 (históricas) PASS | M38, M75, M76 detectados | Corregido |
| R20-AUD-08 | Aditivos posibles del catálogo | «Puede tener aditivos» se trataba como simple | Esas entradas quedan «sin confirmar» | A8 FAIL → PASS | M39 detectado | Corregido |
| R20-AUD-09 | Carga de la tienda y números estrictos | La carga perdía ingredientes, trazas y envases inválidos; «500abc» valía 500 | La carga conserva todos los campos; contrato numérico estricto | A9a, A9b, A9c, A9d FAIL → PASS · ETQ-R12 B.5 y UI (históricas) PASS | M40–M42, M77 detectados | Corregido. Desde `3c5274c`, la revisión se anula solo si la tienda publica, con el mismo código, un envase ilegible o ninguno igual al revisado (`pubsHoy`, l. 10010; corrige la regresión de 16.2) |
| R20-AUD-10 | Dos correcciones divergentes del mismo lote | Se elegía una sola, sin aviso | Queda EN DISPUTA hasta que la persona confirma con la casilla (AUD9-N2) | 10a, 10c–10f FAIL → PASS · control 10b | M44, M45 detectados | Corregido |
| R20-AUD-11 | Un lote antiguo sin base revivía un lote consumido | La unión no tenía base para saber qué cambió | `uneLoteSinBase` (l. 2992); unión de tres vías de los datos descriptivos (AUD9-N3) | 11a, 11b, 11e FAIL → PASS · controles 11c, 11d (ruta real de importación y dos pestañas) | M43, M47, M47b detectados · M47a sobrevive (probablemente equivalente) | Corregido |
| R20-AUD-12 | Dos cocciones parciales de la misma comida | Cada cocción se contaba como comida entera | `porcionesCocinadas` (l. 3041) | 12a, 12c FAIL → PASS · control 12b | M46 detectado | Corregido |
| R20-AUD-13 | Costo desconocido mostrado como $0 | Las pantallas sumaban un precio desconocido como 0 y mostraban el subtotal como total | `clpAl` (l. 366): «≥ $X» o «precio desconocido» en Semana, Quincena/Mes, diario, Estadísticas, Presupuesto, semanas guardadas y resumen | 13a–13d, 13f, TXT E.25.3 FAIL → PASS · controles 13e (gratis = $0 conocido), 13g | M48–M50 detectados | Corregido |
| R20-AUD-14 | Una sola asignación; caso 40.000 | Cada pantalla calculaba aparte | `finanzasSemana` (l. 6504) en Inicio, diario, Compras, Presupuesto y resumen: $43.000, exceso $3.000; también $0, sin límite, sin precio y cantidades en disputa | 14a–14f FAIL → PASS · control 14g | M51–M55 detectados | Corregido |
| R20-AUD-15 | Suficiencia en hogares mixtos | La revisión de la semana miraba solo al titular | `verificaCandidato` (l. 10593) con `coberturaIntegrantes` (l. 10628): a ningún protegido le baja energía ni proteína, ningún día; con poco presupuesto la semana no se recorta | 15a, 15c, 15d FAIL → PASS · control 15b | M57 detectado | Corregido |
| R20-AUD-16 | Metas o déficit automáticos para protegidos | El menú simple de menor costo repartía a todos el menú de las metas del titular | `compraHogarMenu` (l. 4828) deja fuera a los protegidos | 16d FAIL → PASS · 16a–16c PASS en 9b (no reproducidos) | M63 detectado | Corregido en la ruta reproducida |
| R20-AUD-17 | Comparación consigo misma y comparaciones vencidas | La referencia era la misma semana, o una semana armada con otros precios o con otro perfil | `mismo` en `verificaCandidato` → sin dato; `referenciaSemana` (l. 10723) guarda versión, huella del perfil y huella de costos (`huellaCostos`, l. 10736); el resumen usa cifras vivas | 17a–17g FAIL → PASS · control 17c (referencia independiente) | M56, M58–M62 detectados | Corregido |
| R20-AUD-18 | Intenciones de borrado | Un borrado hecho sin conexión se perdía al recargar o cerrar la pestaña | Intención persistente (`anotaIntencionBorrado` l. 1078, `cierraIntenciones` l. 1088); un registro sellado que falta sin lápida vuelve a bajarse (`faltanSellados` l. 7105) | 18a, 18b, 18d FAIL → PASS · control 18c (ausencia temporal) | M65–M67a detectados | Corregido |
| R20-AUD-19 | Identidad y base entre pestañas | La base de la unión no viajaba con la revisión más nueva | `mezclaSync` copia `base`/`baseV` | 19a FAIL → PASS | M68 detectado | Corregido |
| R20-AUD-20 | Fallo de sección, confirmación antigua, privacidad | Un fallo sin momento valía 0 (cualquier copia lo soltaba); el diario compartido nombraba protegidos | Momento desconocido = primer momento visto (`VISTO_FALLO`, l. 1287); línea constante en el diario (l. 11653) | 20a, 20f FAIL → PASS · 20b control · 20c–20e PASS en 9b (no reproducidos) | M64, M69 detectados | Corregido en la ruta reproducida |
| R20-AUD-21 | Memorias sin todas sus dependencias | Claves armadas con cantidades o solo con el titular | `infoExp` (l. 3813, AUD9-N4), filtro de Explorar (l. 3846), `envaseMinDe` (l. 10519), `SEG_VOCAB` (l. 1673), fecha del diario (`alineaFechaHoy`, l. 1910, AUD9-N5) | AUD9E 21a–21f FAIL → PASS · control 21g | M70–M74 detectados | Corregido |
| R20-AUD-22 | Pruebas que se comparan consigo mismas | — | AUD6E.E3 ya no usa `verificaCandidato(base, base)` como control positivo (bloque C); las pruebas nuevas usan valores escritos a mano | Ver 16.4 | — | Hecho, con límite (16.4) |
| R20-AUD-23 | Limpiezas artificiales de memoria y rutas reales | 98 limpiezas manuales en pruebas históricas | AUD9E cambia los datos por formularios, botones y sincronización; corrida completa con las 98 neutralizadas | Ver 16.4 | — | Hecho |
| R20-AUD-24 | Mutantes, rendimiento y tamaño | — | 52 mutantes (M31–M77 y variantes); medición alternada; tamaño | Ver 16.5–16.7 | 49 detectados · 3 sobreviven | Hecho |

Hallazgos propios de esta auditoría:
- **AUD9-N1**: con alergia a sulfitos, «avena, pasas» o «lechuga, vinagre de vino» quedaban compatibles (bloque A).
- **AUD9-N2**: la cantidad en disputa la resuelve la persona con la casilla del formulario (bloque B).
- **AUD9-N3**: unión de tres vías del lugar y el vencimiento de un lote (bloque B).
- **AUD9-N4 (P0)**: la memoria de «Explorar recetas» y su filtro miraban solo al titular. Con un integrante alérgico al huevo,
  «Huevos al plato con tomate y pimentón» seguía sin aviso en la grilla y en la ficha (bloque E).
- **AUD9-N5**: con la pestaña abierta pasada la medianoche, lo anotado quedaba con la fecha de ayer (bloque E).

### 16.2 Defectos que causé yo en esta ronda

**Los más importantes: tres regresiones de la aplicación**, que solo mostró la regresión completa del HTML `3289c80f…`
(`5af7d49`), porque los bloques A y E se cerraron sin correr todas las suites históricas. Las pruebas históricas pedían lo
correcto, así que se corrigió la aplicación en `3c5274c` y no se tocó ninguna prueba (`CAMBIOS_PRUEBAS_HISTORICAS.md`, última
sección):
- **Lo fresco con el código de la tienda pedía etiqueta (bloque A, R20-AUD-07).** La regla nueva tomaba CUALQUIER código como
  envase de fábrica. «Tomate granel kg», con el código que imprime la balanza (`2000000000011`), y «Lechuga granel kg», con un
  código interno corto, pasaron a «producto envasado sin revisar». FAIL en ALE-R6, ALE-R7 (R6-03) y ALI-R8 (R7-03); eran PASS
  en `9bacad6`. El efecto era quitar frutas y verduras sueltas de las rutas de la tienda (exceso de protección, no un riesgo para
  la seguridad). Corrección: `codigoDeTienda`. La balanza GS1 de circulación restringida (13 dígitos que empiezan por 2, 02 o 04;
  12 que empiezan por 2 o 4; 8 que empiezan por 0 o 2), el PLU y el código interno de menos de 8 dígitos no son envase. Un código
  de fábrica, uno con letras o uno de largo raro siguen siéndolo. Prueba nueva AUD9.A7b (12 casos); mutantes M75 y M76.
- **Una revisión válida quedaba sin uso (bloque A, R20-AUD-09).** La revisión de 300 g se anulaba en todas las rutas si la
  tienda publicaba, con el mismo código, también el envase de 1,5 kg. FAIL en ETQ-R12 B.5 (control positivo) y en la prueba del
  botón «Revisé el envase»; eran PASS en `9bacad6`. Peor aún, tras recargar, sin los datos de la tienda cargados, el mismo
  producto volvía a «compatible»: el resultado dependía del estado de carga. Corrección: la revisión se anula si hay un envase
  ilegible o si NINGUNO de los publicados con ese código es el revisado. El otro envase es otro producto, y cada ruta de la tienda
  lo evalúa por separado. Prueba nueva AUD9.A9d; mutante M77.
- **El bloque EXPLORAR dejó de funcionar solo (bloque E, AUD9-N4).** Usaba `hayRestricciones`, `VER_DATOS` e `idObj`, que no
  existen cuando `tests/test_db.py` lo corre aislado. Resultado: `test_app_recetario_vitrina` FAIL con «ReferenceError». En la
  app no fallaba. Es el mismo tipo de defecto que el del planificador aislado (abajo), y por eso se repitió. Corrección: lo de
  fuera del bloque se lee con `typeof`, y sin ello queda la regla anterior.
- **Lección, que no se cumplió en los bloques A y E:** cada bloque se cierra con la regresión completa (todas las suites y
  pytest), no solo con la ronda 14 y algunas suites.

Los demás:

- **Planificador aislado (bloque C).** `referenciaSemana` llamaba a `versionPlan` y `huellaCostos`, que no existen cuando
  `tests/test_db.py` corre el planificador solo. Hicieron fallar 3 pruebas de pytest (`pytest_bloqueCD_defecto_733b1b67.log`).
  En la app no fallaba. Se corrigió antes del commit: si falta una de esas funciones, el valor queda null, y una referencia sin
  versión no se presenta como vigente. pytest volvió a 93 passed · 1 skipped (`pytest_bloqueCD.log`).
- **Claves de memoria más débiles (bloque E, antes del commit).** La primera versión de las claves nuevas de `infoExp` y
  `envaseMinDe` reemplazaba la clave anterior en vez de sumarse a ella. Así se perdía la protección ante un cambio hecho sin
  guardar. Se repuso la parte anterior y se repitieron AUD9E y los mutantes M70–M74 con el HTML final.
- **Ronda 13 no corrida al cerrar los bloques C y D.** El contrato nuevo del bloque C (una comparación de costo de una semana
  que no es la puesta no se presenta) hizo fallar CMP-COSTO-R13 6.1 y 6.2. Esa prueba histórica dibujaba el resumen sin poner la
  semana, una ruta que la app no tiene. Se vio recién en la regresión final. Se corrigió la prueba por contrato, sin quitar
  aserciones (`CAMBIOS_PRUEBAS_HISTORICAS.md`), y se repitió: 11/11 en 9bacad6 y en la rama. La lección: cerrar cada bloque
  con la regresión completa, no solo con la ronda 14.
- **Primera corrección de 18c (bloque D).** Solo cubría la descarga, no el atajo «nada cambió», y no alcanzaba. La prueba la
  detectó antes del commit.

### 16.3 Casos no reproducidos (no se marcan como corregidos por eso)

| Prueba | Entrada usada en `9bacad6` | Qué pasó |
|---|---|---|
| AUD9.A1c | «Arroz, ingrediente secreto», «Arroz, otros», «Arroz, ingredientes varios», con alergia al maní | Ya daba «desconocido» |
| AUD9.A5b | «Lasaña congelada QA9», envasado sin revisar, con alergia a la leche | Ya daba «sin confirmar» y, revisada sin leche, «compatible» |
| AUD9.A10 | Formulario del titular «kiwi, xyzqua»; integrante «maní, frutlla», «choclo» en «No come» | Ya mostraba y aplicaba la lectura |
| AUD9C.16a | Titular con 500 kcal fijadas (factor 0,75) en un hogar con embarazo y un niño | Porciones 2,35; reparto 1 y 0,6 a los protegidos: el déficit no les llegaba |
| AUD9C.16b | Titular con embarazo, objetivo «bajar», 800 kcal escritas y otro adulto | Sin metas ni déficit (3,6 porciones); sin «meta 800» |
| AUD9C.16c | Titular de 15 años, objetivo «bajar», 800 kcal | Sin metas ni déficit (2,6 porciones) |
| AUD9D.20c | Almacenamiento lleno: la pestaña 1 no guarda ni la lista ni el momento | El fallo seguía en la pestaña 1 |
| AUD9D.20d | Fallo a las 23:30 del 3 de abril de 2027, en el cambio de hora de Chile | Una copia anterior no lo soltaba; una posterior sí |
| AUD9D.20e | El reloj del teléfono retrocede 1 hora | Una copia en ese momento no soltaba el fallo |

Si la auditoría independiente tiene otra entrada para R20-AUD-16 o R20-AUD-20 (fuera del menú simple y del fallo sin momento),
hace falta esa entrada.

### 16.4 Auditoría de las pruebas (R20-AUD-22 y 23)

Pruebas que se comparan consigo mismas:
- Se buscó en `qa/fase3/r14/*.mjs` una misma función a los dos lados de una comparación, y llamadas `verificaCandidato(x, x)`.
- Hallazgos:
  - AUD6E.E3 (12): el control positivo era `verificaCandidato(base, base)`. Se cambió en el bloque C por una semana distinta y
    se agregó que la comparación consigo misma dé «sin dato» (`CAMBIOS_PRUEBAS_HISTORICAS.md`).
  - C.13.1 y C.13.2 (04): usan `verificaCandidato(r, r)`, pero prueban porciones inválidas, que no dependen de la referencia.
    Se dejaron así y se anotaron.
- Límite: la búsqueda es por texto. Una prueba que calcula su valor esperado con otra función de la app que comparte la misma
  causa no se detecta así. Las pruebas nuevas de esta auditoría (AUD9A–E) tienen sus valores escritos a mano.

Limpiezas artificiales de memoria:
- Las pruebas de `qa/fase3/r14/` vacían a mano `SEG_MEMO`, `COMPRA_MEMO`, `ASIG_MEMO`, `EXP_CACHE` o `ENVASE_CACHE` en 99
  lugares. Eran 98 al cerrar el bloque E; AUD9.A9d suma 1, copiado del patrón de A9b. El conteo por archivo está en
  `sin_memorias_conteo.txt`.
- `auditoria_9/sin_memorias.py` hace una copia de todas esas pruebas con las 99 limpiezas neutralizadas. Con esa copia se corrió
  la ronda 14 completa sobre el HTML final:
  - resultado: **393 PASS · 1 NO_APLICA, igual que la corrida normal**, verificación por verificación (0 diferencias en 394;
    `resultado_ronda14_sin_memorias.json`);
  - ninguna prueba pasa solo porque vacía una memoria a mano.
- Límite: la copia solo neutraliza las formas escritas de esas limpiezas. Una prueba que recarga la página o cambia de cuenta
  también vacía las memorias, pero eso es una ruta real de la app.
- Las pruebas nuevas del bloque E no vacían ninguna memoria y cambian los datos por su ruta real.

Revisión de las memorias: `auditoria_9/MEMORIAS_BLOQUE_E.md`, 15 filas, 4 con defecto: Explorar (AUD9-N4), el envase más
barato y la seguridad de un producto (R20-AUD-21) y la fecha del diario (AUD9-N5).

Cambios en pruebas históricas: `auditoria_9/CAMBIOS_PRUEBAS_HISTORICAS.md` y `cambios_pruebas_historicas.diff`. Cada cambio se
hizo por contrato, no por resultado, y no se quitó ninguna aserción.

### 16.5 Mutantes M31–M77

| Bloque | Mutantes | Detectados | Sobreviven |
|---|---|---|---|
| A | 14 (M31–M42, M32a, M33a) | 12 | M32a, M33a: una capa de una defensa con respaldo; documentados |
| B | 15 (M43–M55, M47a, M47b) | 14 | M47a: probablemente equivalente (la guarda quitada es redundante en todos los casos probados) |
| C+D | 15 (M56–M69, M67a) | 15 | — |
| E | 5 (M70–M74) | 5 | — |
| Regresiones de A y E (`3c5274c`) | 3 (M75–M77) | 3 | — (además se repitieron M38, M70 y M71 con el texto nuevo: detectados) |
| **Total** | **52** | **49** | **3** |

Archivos: `mutacion/mutantes.py`, `mutacion/resultado_bloque{A,B,CD,E}.txt` y `mutacion/resultado_regresiones.txt`. Cada mutante se corre contra el grupo de su
bloque; «detectado» = al menos una verificación falla.

### 16.6 Regresión completa (HTML final)

HTML `13e8e3a2…`, commit `3c5274c`. El snapshot sale de `git archive` (`app/` y `worker/` idénticos al repositorio, `diff -rq`).
Evidencia:
- `auditoria_9/regresion_final/` (todas las suites, `pytest.log` y `resumen.txt`);
- la corrida anterior sobre `5af7d49`, que mostró las regresiones de 16.2, en `auditoria_9/regresion_5af7d49/`.

| Suite | Auditoría 7 (`68cf26cf…`) | `5af7d49` (`3289c80f…`) | Final (`13e8e3a2…`) | ¿FAIL nuevo? |
|---|---|---|---|---|
| matriz (34 casos) | 26 PASS · 2 FAIL · 5 NOT_RUN · 1 BLOCKED | igual | 26 PASS · 2 FAIL (C01, C02: calendario 2027 del PR #5) · 5 NOT_RUN · 1 BLOCKED | no |
| ronda3 | 100 PASS · 1 BLOCKED · 1 NOT_RUN | igual | igual | no |
| ronda4 | 82 PASS · 4 NOT_RUN · 1 BLOCKED | igual | igual | no |
| ronda5 | 53 PASS · 1 NOT_RUN · 1 BLOCKED | igual | igual | no |
| ronda6 | 78 PASS · 1 NOT_RUN · 2 BLOCKED | 77 PASS · **1 FAIL** | 78 PASS · 1 NOT_RUN · 2 BLOCKED | no (corregido) |
| ronda7 | 111 PASS · 1 BLOCKED | 110 PASS · **1 FAIL** | 111 PASS · 1 BLOCKED | no (corregido) |
| ronda8 | 288 PASS · 3 NO_APLICA · 1 BLOCKED · 1 AUSENTE | 287 PASS · **1 FAIL** | 288 PASS · 3 NO_APLICA · 1 BLOCKED · 1 AUSENTE | no (corregido) |
| ronda9 | 55 PASS | igual | 55 PASS | no |
| ronda10 | 71 PASS | igual | 71 PASS | no |
| ronda11 | 65 PASS | igual | 65 PASS | no |
| ronda12 | 159 PASS · 1 NO_APLICA | 157 PASS · **2 FAIL** | 159 PASS · 1 NO_APLICA | no (corregido) |
| ronda13 | 139 PASS · 1 NOT_RUN | 137 PASS · **2 FAIL** | 139 PASS · 1 NOT_RUN | no (prueba corregida por contrato, 16.2) |
| ronda14 | 304 PASS · 1 NO_APLICA | 391 PASS · 1 NO_APLICA | **393 PASS · 1 NO_APLICA** (incluye las 89 verificaciones nuevas: AUD9A 26, AUD9B 29, AUD9C 16, AUD9D 11, AUD9E 7) | no |
| ronda14 con el código anterior (`1ca00aa`) | 103 PASS · 201 FAIL | 115 PASS · 276 FAIL | 115 PASS · 278 FAIL · 1 NO_APLICA | esperado: el código viejo no cumple las pruebas nuevas |
| pytest | 93 passed · 1 skipped | 92 passed · **1 failed** · 1 skipped | **93 passed · 1 skipped** | no (corregido) |

Los estados se informan por separado: PASS, FAIL, NOT_RUN, BLOCKED, NO_APLICA y AUSENTE.
- NOT_RUN, BLOCKED y AUSENTE son los mismos de las auditorías anteriores: teléfonos físicos, servicios externos, D1 real y
  calendario del PR #5.
- No hay FAIL nuevos.
- Los 2 FAIL de la matriz (C01 y C02) son del calendario del PR #5, que no se integró.

### 16.7 Tamaño y rendimiento

**Tamaño** (`scripts/tamano_html.mjs`):
- HTML: `9bacad6` 1.124.170 bytes → final 1.178.996 bytes (+54.826), 56,2 % de 2 MiB (quedan 918.156 bytes; el margen mínimo
  pedido es 20 %).
- Conjunto HTML + módulos: 2.515.026 bytes. `incrustados.js` (1.336.030 bytes) y `catalogo.json` sin cambios.

**Rendimiento** (`rendimiento/rendimiento.json`). Método:
- 5 corridas por versión, alternadas (`9bacad6`, final, `9bacad6`, final…), una a la vez, sin otras pruebas corriendo;
- sonda PI: la misma de la auditoría 6, sin cambios. Hace 3 revisiones de 1.560 recetas con un hogar de 7 personas y 2 semanas
  completas;
- sonda PX (`rendimiento/sonda_explorar.mjs`): Explorar en frío, en tibio y después de guardar, y el envase más barato.

| Medición (mediana) | `9bacad6` | Final | Cambio |
|---|---|---|---|
| Revisión de 1.560 recetas (15 pasadas) | 2.405 ms | 2.972 ms | +23,6 % |
| Primera revisión (5 pasadas) | 2.576 ms | 2.972 ms | +15,4 % |
| Semana completa, 7 personas (10) | 7.021 ms | 7.654 ms | +9,0 % |
| Explorar, 1.560 recetas en frío (5) | 975 ms | 1.085 ms | +11,3 % |
| Explorar después de guardar cualquier cosa (5) | 0 ms | 909 ms | ver abajo |
| Vista de Explorar ya calculada | 5 ms | 5 ms | igual |
| Envase más barato de 200 alimentos | 2–3 ms en frío, 0 en tibio | igual | igual |

Lectura:
- La revisión es más lenta por el vocabulario estricto y por las lecturas nuevas del bloque A. Se mantiene en ~1,9 ms por
  receta para 7 personas.
- **Explorar después de guardar: 0 → 909 ms. Es el costo de la corrección AUD9-N4.** En `9bacad6` la memoria no se rehacía al
  guardar. Por eso costaba 0 ms, y por eso mismo mostraba resultados viejos (con un integrante alérgico al huevo recién agregado,
  la receta seguía sin aviso). Ahora la memoria se rehace con CUALQUIER guardado, también con uno que no afecta a Explorar (una
  anotación del diario). En este contenedor eso cuesta 0,9 s la próxima vez que se abre Explorar; en un teléfono de gama baja
  puede ser 2–4 s. Queda como riesgo P2 (16.9), con una propuesta.
- Con este hogar, las recetas bloqueadas pasan de 1.206 a 1.204. Las 2 que cambian son «Crema de lentejas rojas y zanahoria» y
  «Crema de zanahoria y naranja». Su lista completa del recetario no tiene lácteos, y sus pasos no agregan crema. En `9bacad6`
  las bloqueaba solo el nombre «Crema». Es lo que pide R20-AUD-05: lo declarado manda (control AUD9.A5a `creD`). Ninguna receta
  pasa de bloqueada a permitida por otra causa, y ninguna en sentido contrario (`rendimiento/diferencia_incompatibles.json`,
  receta por receta).
- No se midió en un teléfono (16.10).

### 16.8 SHA-256 del HTML final y de los módulos

Final = commit `3c5274c`. De `app/` y `worker/`, solo el HTML cambió respecto de `9bacad6` (`git diff --stat 9bacad6 3c5274c -- app worker`).

| Archivo | SHA-256 | Bytes | ¿Cambió desde `9bacad6`? |
|---|---|---|---|
| `app/Mi alimentacion v1.4.html` | `13e8e3a2be718dbc47c4c5930c273bde051350b8fd041bbf34c447f1b401d87a` | 1.178.996 | sí (`9bacad6`: `68cf26cf4002c0676812fa4dbe55c98a4760c88383809ebaede1a3465f49f33e`) |
| `app/sw.js` | `d1b701eb89070ceeac89e47e522af5704a5e48c59e2851bc543c73c6b212c407` | 9.014 | no |
| `app/datos/incrustados.js` | `52e9921b564637534fd90858f42a81f9b6642ae2877e7a5666333bbdc609c1b2` | 1.336.030 | no |
| `app/datos/catalogo.json` | `9388094d3703256f45ba6d305ad0852775b75f64397561514a2ac079d5f3ec20` | 4.516.202 | no |
| `worker/index.js` | `327d4eddf0d11f43aa5b232c1a5ff884bf372ea2f8c3c7d8f2fc02c55fac45fd` | 14.457 | no |
| `worker/acceso.js` | `eb8f691125db9115852f4ab000b0900beecdf6c38ace68336650ee6681ccbba8` | 20.298 | no |

HTML intermedios de esta ronda:
- `d4b94df8…` (A);
- `2f89d0ba…` (B);
- `4ccee953…` (C+D);
- `3289c80f…` (E, `5af7d49`, con las regresiones de 16.2);
- `13e8e3a2…` (final).

### 16.9 Riesgos pendientes

- Inventario y dinero:
  - al resolver una disputa se acreditan todos los consumos anotados;
  - el peor caso de una disputa usa la versión menor;
  - crecimiento de `baseV` en el almacenamiento;
  - desempate de Lamport entre equipos;
  - el tope diario se lleva al saldo semanal.
- Seguridad alimentaria (bloque A):
  - aceite, almidón y lecitina quedan como decisión del propietario;
  - el vocabulario estricto deja «sin confirmar» palabras reales que no conoce;
  - polvo de hornear;
  - productos frescos con código: un código de la tienda (balanza, PLU) deja el producto como fresco si su nombre es solo el
    alimento. Una tienda que pusiera un código de balanza a un preparado con nombre de fruta o verdura simple (sin marca, variedad
    ni elaboración en el nombre) pasaría como fresco;
  - `frescoSinEtiqueta` decide por el nombre del producto, no por la entrada del catálogo enlazada: «Tomate granel kg» enlazado a
    «Tomate, pasta, en conserva» cuenta como fresco (igual que en `9bacad6`);
  - «la tienda publica hoy» se comprueba solo cuando los datos de la tienda están cargados. Sin ellos, la revisión se compara
    con la presentación del alimento guardado (regla R19-AUD-10);
  - Codex y RSA, pendientes de validación externa;
  - la unión de alergias en la sincronización.
- Nutrición:
  - D-AUD9-1 (decisión del propietario): `porcionesConAjuste` aplica el `factorDia` del titular a los adultos NO protegidos;
  - el menú barato con un titular protegido no se revisó;
  - `comparacionCosto` «cierta» o «no» no se muestran;
  - un resumen antiguo sin `referenciaLibre` no muestra comparaciones.
- Sincronización:
  - un reloj que retrocede deja el fallo puesto (lado seguro: la sección se vuelve a bajar);
  - con el almacenamiento lleno, las intenciones de borrado quedan solo en memoria.
- Privacidad: «sin meta» en el diario compartido podría insinuar que el titular es protegido.
- Textos: Explorar dice «Compatibles conmigo» o «Según tus preferencias» aunque la restricción sea de un integrante (P3).
- AUD9-N5: un formulario dejado abierto pasada la medianoche conserva la fecha anterior.
- El envase más barato es solo una pista para el puntaje del planificador, no un precio que se muestre.
- **Rendimiento (P2):**
  - Explorar se recalcula entero (0,9 s aquí) después de CUALQUIER guardado, porque su memoria se indexa con la versión global
    de los datos.
  - Propuesta: un contador de versión por sección (prefs, alimentos, recetas, precios, tiendas), para que una anotación del
    diario no rehaga Explorar.
  - No se hizo en esta ronda: tocar otra vez esa clave arriesga volver a AUD9-N4. Necesita sus pruebas (AUD9E 21a y 21b, M70 y
    M71) y una regresión completa.
- Rendimiento: la revisión de recetas está un 23,6 % más lenta que en `9bacad6` y la semana un 9 % (16.7). No se midió en
  teléfonos.

### 16.10 Plan para teléfonos físicos y navegadores reales (NOT_RUN)

Requiere una versión de prueba publicada con datos solo sintéticos. Es un despliegue: **necesita autorización del
propietario**, y no se hizo.

Propuesta:
1. Equipos:
   - Android de gama baja (2 GB de RAM) con Chrome;
   - Android de gama media con Chrome y Samsung Internet;
   - iPhone con Safari (iOS 16 o más reciente);
   - computador con Firefox y Safari.
2. Casos:
   - instalar como app;
   - modo sin conexión: borrar un lote, recargar, cerrar y volver (R20-AUD-18);
   - dos equipos con la misma cuenta (R20-AUD-10, 11, 19);
   - pestaña abierta pasada la medianoche (AUD9-N5);
   - almacenamiento casi lleno;
   - lector de pantalla (TalkBack y VoiceOver) en Explorar, Compras y el diario;
   - tiempos de la revisión de recetas, la semana y Explorar.
3. Registro por equipo: modelo, sistema, navegador, versión de la app (SHA del HTML), PASS, FAIL, NOT_RUN o BLOCKED, captura y
   hora.
4. Ningún dato real: cuentas y hogares sintéticos.

### 16.11 Decisiones del propietario

1. D-AUD9-1: ¿el déficit que el titular fija para sí debe aplicarse también a los otros adultos no protegidos del hogar? Hoy se
   aplica. No se cambió.
2. Aceite, almidón y lecitina: ¿se tratan como simples o se pide la etiqueta? (bloque A).
3. Versión de prueba para teléfonos físicos (16.10): necesita autorización.
4. El PR #4 sigue en borrador. Que las pruebas automáticas pasen **no** declara la aplicación lista para publicar.


## 17. Auditoría 10: mandato de estabilización (hallazgos R21-AUD-01 … 18)

Base auditada por ChatGPT:
- código `3c5274c`, documentos y evidencia `18579e2`;
- HTML `13e8e3a2…` (1.178.996 bytes).

Versión entregada:
- rama `qa/fase-3-p0` (PR #4, **en borrador**);
- HTML final `a0b37a5e8dafec8dfd715236966376beb73e24aa55f9a838feb3bc286f445609` (1.278.294 bytes), sin cambios desde `aafe390`;
- punto de restauración: rama `respaldo/antes-auditoria10` (= `3c5274c`).

Reglas del mandato que se respetaron:
- no se fusionó, no se publicó, no se desplegó, no se integró el PR #5 ni el calendario 2027 y no se tocó el PR #5;
- `PROTOCOLO_NUTRICIONAL` sigue en `null` y `PROTO_MINIMO_GLOBAL` sigue sin definirse: ningún protocolo de adecuación activo;
- sin funciones de producto nuevas ni rediseño: las funciones nuevas son internas (motor común) o pruebas;
- `app/datos/incrustados.js` y `app/datos/catalogo.json` sin cambios (`node scripts/integridad.mjs --verificar` → `"ok": true`
  antes de cada commit); recetario, imágenes y fuentes nutricionales intactos (D-R21-02: no se reescribió ninguna receta);
- datos sintéticos en todas las pruebas; ninguna credencial ni dato real; servidor del repositorio sobre SQLite en memoria;
- el registro usa **exactamente** los IDs R21-AUD-01 … 18 del mandato; los defectos propios llevan IDs R21-NEW-xx aparte;
- ninguna prueba se borró, se rebajó ni pasó a NO_APLICA para conseguir un PASS. Cada prueba histórica modificada está justificada
  una por una en `qa/fase3/regresion_r14/auditoria_10/CAMBIOS_PRUEBAS_HISTORICAS.md` (con su diff), y la condición antigua queda
  siempre como prueba negativa explícita;
- la primera pasada de la regresión final, con sus fallos, se conserva tal cual (17.4).

Método, el mismo para cada hallazgo:
1. reproducir en `3c5274c` con sondas propias en la app real (Chromium) y, cuando aplica, con dos equipos reales;
2. escribir A MANO lo esperado, antes de correr, desde la regla del propietario (nunca la salida del motor);
3. una prueba negativa y un control positivo independiente;
4. corregir la causa en el motor común, para todas las rutas que lo usan;
5. correr la misma prueba sobre la base (`ronda14 --app=<base>`) y sobre la rama;
6. un mutante que deshace la corrección (17.5);
7. regresión completa al final, con una segunda pasada solo para lo que cambió (17.4).

Commits (todos en `qa/fase-3-p0`):

| Commit | Contenido | Hallazgos |
|---|---|---|
| `ef6d539` | Listas ambiguas, aditivos y composición anidada; pasos que agregan un alérgeno | R21-AUD-04, 05 |
| `ef51f86` | Comparación por campo semántico, fresco sin etiqueta, presentación por oferta | R21-AUD-01, 02, 03 (y R21-NEW-01) |
| `11d3fe7` | Grupo AUD10A-R14 y controles históricos afectados | pruebas de 01–05 |
| `e00c8ed` | Lote en disputa y versión de la receta | R21-AUD-06, 07 |
| `82d2602` | Grupo AUD10B-R14, históricas más estrictas, R21-NEW-02 | pruebas de 06–07 |
| `64604d2` | Totales parciales | R21-AUD-08 |
| `c94e066` | Huella del plan | R21-AUD-09 |
| `028606d` | Nutrientes desconocidos | R21-AUD-10 |
| `7c73223` | Revalidación atómica del diálogo; meta y ajuste del titular | R21-AUD-11 (P0 y P1) |
| `dee362d` | Ficha causal de recepción; marca de fallo como unidad | R21-AUD-12, 13 |
| `1703227` | Intención de borrado antes que los datos | R21-AUD-14 |
| `6ea3794` | Cotización con el día civil | R21-AUD-15 |
| `2082cfd` | Formulario que recuerda su día | R21-AUD-16 |
| `879fe71` | pytest vuelve a correr completo | R21-NEW-04 |
| `a02e4ba` | Sinónimos del mismo alimento | R21-NEW-03 |
| `badf0bd` | Dependencias explícitas de Explorar | R21-AUD-18 |
| `d27a09c` | Memorias de lectura de textos (rendimiento) | R21-NEW-05 |
| `5e10d13` | Pruebas A1g, 17g-AB/BA, 17h, 18n-AB/BA | R21-AUD-01, 17 |
| `969a37c` | Mutación, herramientas, guion de validación manual | R21-AUD-17 |
| `308b17c` | Rutas que faltaban (A1h, A1i, A5e, A5f), controles históricos, primera y segunda pasada | R21-AUD-01, 05, 17 |
| `aafe390` | Alcance de la negación en los pasos de receta; prueba A5g; mutantes M96–M96e | R21-NEW-06 (corrige R21-AUD-05) |
| `ea936c6` | Tercera pasada en curso (resultados parciales) | R21-AUD-17 |
| `f8657b4` | Tercera pasada completa sobre el HTML final; matriz transversal | todos |
| `8698228` | Comparación de pasadas comprobación por comprobación (`compara_pasadas.mjs`) | R21-AUD-17 |
| `c443fbe` | Mutación definitiva (53 mutantes) y métricas por mutante | R21-AUD-17 |
| `a0c8165` | M47b (detección al azar), pruebas AUD10H.17i/17j, corrida histórica definitiva, auditoría de limpiezas de memoria | R21-AUD-17 |
| (este commit) | Este registro, rendimiento final, ronda14 completa con las pruebas finales, documentos de cierre | todos |

La aplicación (`app/`, `worker/`) no cambia después de `aafe390`: lo posterior son pruebas, herramientas y documentos. Entre
`d27a09c` y `aafe390` el HTML fue `840442c9…` (1.275.848 bytes); la primera y la segunda pasada se corrieron sobre ese HTML, y
la tercera, sobre el final.

### 17.1 Resumen por estado

| ID | Prioridad | Título (exacto, del mandato) | Estado |
|---|---|---|---|
| R21-AUD-01 | P0 | REVISIÓN ANTIGUA QUE SOBREVIVE A CAMBIOS DE COMPOSICIÓN | CERRADO CON EVIDENCIA |
| R21-AUD-02 | P0 | FRESCO SIN ETIQUETA CONFUNDE PROCESADOS Y CÓDIGOS DE TIENDA | CERRADO CON EVIDENCIA en el motor; revisión competente de la política: PENDIENTE EXTERNO |
| R21-AUD-03 | P0 | PRESENTACIÓN DESCONOCIDA HEREDA ENVASE REVISADO | CERRADO CON EVIDENCIA |
| R21-AUD-04 | P0 | LISTAS AMBIGUAS, ADITIVOS Y COMPOSICIÓN ANIDADA | CERRADO CON EVIDENCIA (+ D-R21-01) |
| R21-AUD-05 | P0 | RECETA DECLARADA SIN ALÉRGENO PERO LAS INSTRUCCIONES LO AÑADEN | CERRADO CON EVIDENCIA, incluida la corrección propia R21-NEW-06; S-R21-02 abierta como sospecha |
| R21-AUD-06 | P0 | RESOLVER CANTIDAD DE LOTE CONVIERTE CONSUMO DISCUTIDO EN VÁLIDO | **PARCIAL** («anular consumo» NOT_RUN: no existe y crearla es funcionalidad nueva, D-R21-03) |
| R21-AUD-07 | P1 | EL CONSUMO NO RESPETA VERSIÓN DE RECETA NI COBERTURA PARCIAL | CERRADO CON EVIDENCIA |
| R21-AUD-08 | P1 | RESÚMENES Y EXPORTACIONES MUESTRAN UN TOTAL PARCIAL COMO DEFINITIVO | CERRADO CON EVIDENCIA |
| R21-AUD-09 | P0 | LA HUELLA DEL PLAN IGNORA AJUSTE E INDIVIDUALIZACIÓN | CERRADO CON EVIDENCIA |
| R21-AUD-10 | P0 | NUTRIENTES DESCONOCIDOS SE CONVIERTEN EN COBERTURA APROBADA | CERRADO CON EVIDENCIA |
| R21-AUD-11 | P0/P1 | CAMBIO DE PERFIL DURANTE DIÁLOGO Y AJUSTES DE HOGAR | P0: CERRADO CON EVIDENCIA · P1: CERRADO CON EVIDENCIA (+ D-R21-06) |
| R21-AUD-12 | P0 | SINCRONIZACIÓN NORMAL NO CONSERVA MOMENTO DE RECEPCIÓN | CERRADO CON EVIDENCIA en el entorno de prueba; D1 real: PENDIENTE EXTERNO |
| R21-AUD-13 | P0 | MARCA DE FALLO Y MOMENTO SE GUARDAN POR SEPARADO | CERRADO CON EVIDENCIA en Chromium; Safari y teléfonos: PENDIENTE EXTERNO |
| R21-AUD-14 | P0 | INTENCIÓN DE BORRADO SOLO EN MEMORIA ANTE FALLO DE ESCRITURA | CERRADO CON EVIDENCIA en el entorno de prueba; D1 real: PENDIENTE EXTERNO |
| R21-AUD-15 | P0 | COTIZACIÓN MEMORIZADA IGNORA CAMBIO DE FECHA Y VENCIMIENTO | CERRADO CON EVIDENCIA |
| R21-AUD-16 | P1 | FORMULARIO ABIERTO ANTES DE MEDIANOCHE PUEDE GUARDAR EN FECHA INCORRECTA | CERRADO CON EVIDENCIA |
| R21-AUD-17 | P1 | DOS MUTANTES SOBREVIVIENTES NO SON EQUIVALENTES | CERRADO CON EVIDENCIA (incluye M47b, detectado al azar en su grupo original y cubierto en el cierre) |
| R21-AUD-18 | P2 | EXPLORAR SE RECALCULA TRAS CUALQUIER GUARDADO | CERRADO CON EVIDENCIA en el entorno de prueba; teléfonos: PENDIENTE EXTERNO |

Ningún ID queda ABIERTO ni NO REPRODUCIDO como un todo. Los casos puntuales que no se reprodujeron en `3c5274c` están en cada ficha
y en 17.6; quedan como controles y no se cuentan como corregidos. «CERRADO CON EVIDENCIA» quiere decir que hay prueba negativa
(FAIL en la base, PASS en la final), control positivo y rutas listadas. No quiere decir que no queden errores, ni que la app esté
lista para publicar.

### 17.2 Ficha por hallazgo (Bloque A del mandato: tabla exacta de los 18)

Cada ficha tiene las columnas que pide el mandato, en el mismo orden. Las abreviaturas son:
- **«base»**: el código auditado `3c5274c`.
- **«final»**: el HTML `a0b37a5e…` (commit `aafe390`).
- **Nivel de reproducción.**
  - «integración completa»: la app real cargada en Chromium, con sus funciones públicas y sus rutas de pantalla;
  - «dos equipos reales»: el arnés `dosEquipos`, con el servidor del repositorio sobre SQLite en memoria (no es D1).
- **Líneas.** Las «antes» son las del mandato sobre 3c5274c. Las «después» son las del HTML final.
- **Negativa «antes → después»**: el resultado de la prueba nueva sobre 3c5274c (`resultado_ronda14_antes.json`) y sobre el final
  (`resultado_ronda14.json`), los dos en `qa/fase3/regresion_r14/auditoria_10/regresion_final/`.

#### R21-AUD-01 — P0 — REVISIÓN ANTIGUA QUE SOBREVIVE A CAMBIOS DE COMPOSICIÓN
- **Causa original (auditor):** `publicaOtra` y `evidenciaRevision` comparaban la oferta nueva con la revisada por coincidencia de
  palabras. La ficha temporal mezclaba la composición antigua con la nueva.
- **Nivel de confirmación original:** auditoría aislada (ejecución del motor).
- **Pasos / entrada:** la del mandato.
  - Revisado: `qa21-arroz` «arroz, leche de coco», `ean:7800000000017`, 500 g.
  - Hogar con alergia a la leche.
  - Oferta posterior: «arroz, leche», «contiene leche», mismo EAN, 500 g.
  - Además, los negativos y positivos del mandato: `reproduccion/sondas/p01x.js`, con lo esperado escrito en la cabecera.
- **Observado en 3c5274c** (integración completa, `reproduccion/salidas/p01x_base_3c5274c.json`):
  - leche de coco → leche: `valida=true` y las 6 rutas lo ofrecen (directo, tarjeta, filtro, compra, ficha, sustituto).
    **Reproducido.**
  - También reproducidos:
    - un ingrediente menos;
    - otra procedencia;
    - dos ofertas incompatibles con la misma identificación: las dos heredan la revisión, en las 6 rutas;
    - precio guardado con la composición antigua: la compra se ofrece y la ficha mezcla «arroz, leche arroz, leche de coco».
  - No reproducidos (ya se rechazaban): otras trazas, un ingrediente nuevo, una contradicción explícita, otra marca, otra variante y
    «sin gluten» nuevo.
- **Esperado (escrito a mano):** ninguna ruta reutiliza la revisión. La leche declarada bloquea. La revisión queda solo como
  evidencia de otra composición. Los cambios de formato (espacios, mayúsculas, orden) mantienen la revisión.
- **Causa raíz comprobada:** no existía una comparación por campo semántico. Una palabra en común neutralizaba la diferencia, y
  `fichaPublicada` unía los textos de la oferta guardada y la de hoy en una sola ficha.
- **Corrección (motor común):**
  - `diferenciasComposicion`: compara por campo; ingredientes como conjunto canónico, alérgenos, trazas, código, marca, variedad,
    presentación y procedencia. Distingue «contiene», «puede contener», ausencia y «sin».
  - `compPublicada` y `fichaPublicada`: la ficha lleva las versiones por separado (`versiones`, `conflicto`) y nunca un texto
    mezclado.
  - `publicaOtra`: invalida con cualquier diferencia.
- **Archivos:líneas.**
  - Antes: HTML 4719–4721, 4746–4749, 4758–4793 y 9998–10029.
  - Después: `diferenciasComposicion` 5141, `fichaPublicada` 5095, `publicaOtra` 5159, `fichaSeguridad` 5170 y
    `evidenciaRevision` 10568.
- **Commit:** `ef51f86` (código). Pruebas: `11d3fe7` y `5e10d13` (A1g).
- **Prueba negativa, antes → después:**
  - AUD10.A1a, A1b, A1d, A1e y A1f: FAIL → PASS.
  - A1g (ficha temporal, M78): FAIL → PASS.
  - A1h (rutas de compra) y A1i (sincronización): FAIL → PASS (`reproduccion/resultado_aud10a_cierre_{base_3c5274c,final}.json`).
- **Control positivo:** A1c (otro orden, mayúsculas, lo mismo publicado, oferta sin trazas publicadas: ausencia ≠ «sin»): PASS en
  la base y en el final.
- **Rutas cubiertas:**
  - productoSeguro (filtro), tarjeta del menú, `precioProductoSeguro` (compra), ficha (detalle), sustitución y compatibilidad
    directa;
  - precio guardado (A1e), restauración desde un respaldo (A1f) y ficha temporal (A1g);
  - A1h: lista de compra (`opcionesCompra`), menú por tienda (`TIENDA_SOLO`), mayorista (`granelDe`), receta en la lista
    (`ingredientesSemana`), semana guardada (`filtraPlanSeguro`), plan manual (`puedeEntrarAlPlan`) y tarjeta del menú barato. Control:
    Jumbo 500 g y Alvi 2.500 g (cada envase con su revisión) se ofrecen y el mayorista recomienda Alvi;
  - A1i: sincronización entre dos equipos (la revisión hecha en A llega a B; B ve la composición nueva) × las 6 rutas;
  - granel por kilo de ODEPA o feria: no aplica (no tiene etiqueta que revisar). En la base, A1h falla también en el control: el
    envase de 2.500 g con su propia revisión no se ofrecía (el falso negativo de R21-AUD-03).
- **Riesgos:**
  - la composición se compara con el vocabulario de la app: una palabra que la app no conoce deja el producto «sin confirmar», que
    es el lado seguro;
  - la procedencia solo se compara cuando la oferta la publica.
- **Estado:** **CERRADO CON EVIDENCIA** (todas las rutas de la lista del mandato: productoSeguro, precioProductoSeguro, menú por tienda, barato, lista de compra, mayorista, granel, sustitución, detalle, restauración y sincronización).

#### R21-AUD-02 — P0 — FRESCO SIN ETIQUETA CONFUNDE PROCESADOS Y CÓDIGOS DE TIENDA
- **Causa original:** `frescoSinEtiqueta` decidía por el nombre del producto. No leía la clasificación enlazada y aceptaba
  «envasado» en texto.
- **Nivel original:** aislado (función).
- **Entrada:** los tres casos del mandato:
  - Damascos granel, `fdc:173941` (sulfitados);
  - Tomate granel, `fdc:170057` (salsa con queso);
  - Zanahorias granel, `ean:117`, con `envasado:"true"`.
  - Más los negativos y positivos del mandato: `sondas/p02x.js`.
- **Observado en 3c5274c** (`p02x_base_3c5274c.json`):
  - los tres dan `true`. **Reproducido.**
  - `envasado` = "true", "Sí", 1, «quizás» o un objeto también dan `true`. **Reproducido.** Solo el booleano `true` bloqueaba.
  - el código local 117 de Jumbo y el de Lider daban la MISMA referencia `ean:117`: la revisión de Jumbo valía en Lider.
    **Reproducido.**
  - No reproducidos (ya daban false): ensalada preparada, con aderezo, con aditivos y marinadas.
- **Esperado:** ninguno de los tres califica. Un valor inválido no se convierte en false. Un código local identifica solo dentro de
  su tienda.
- **Causa raíz:**
  - no había una lectura única de «envasado»;
  - la clasificación del catálogo enlazada no se consultaba;
  - los códigos locales no llevaban la tienda.
- **Corrección:**
  - `envasadoValor`: una sola lectura de «envasado»; lo inválido impide la excepción.
  - `catalogoSoloAlimento`: la entrada enlazada debe ser el alimento simple.
  - `codigoDeTienda` y `presentacionPublicada`: código local = tienda + código.
  - Líneas finales: 4997–5063 (`frescoSinEtiqueta` 5026 y 5063, `envasadoValor` 5012, `catalogoSoloAlimento` 5021).
- **Archivos:líneas.** Antes: 4670–4704, 9644–9653 y 9840–9850. Después: 4997–5063.
- **Commit:** `ef51f86`.
- **Negativa:** A2a, A2b y A2d: FAIL → PASS. A2c: PASS → PASS (ya correcto).
- **Control:** A2e, regresión de productos simples elegidos a mano (crudos, pelados, germinados): siguen frescos.
- **Rutas cubiertas:** `seguridadDe` → todas las rutas de producto; la revisión por tienda (A2d).
- **Riesgos:** las fuentes GS1, MINSAL, RSA e ISP no se consultaron en línea (no hay acceso permitido). La política de códigos queda
  documentada y pendiente de revisión competente (17.9).
- **Estado:** **CERRADO CON EVIDENCIA** en el motor. La revisión competente de la política de códigos de tienda (GS1, MINSAL, RSA, ISP) queda **PENDIENTE EXTERNO** (17.9).

#### R21-AUD-03 — P0 — PRESENTACIÓN DESCONOCIDA HEREDA ENVASE REVISADO
- **Causa original:** la ficha de la oferta B (`tam:null`) tomaba los 500 g de la oferta A revisada.
- **Nivel original:** aislado.
- **Entrada:** mismo EAN, A de 500 g revisada y B con `tam:null,u:null`; se elige B. Negativos y positivos del mandato en
  `sondas/p03x.js`.
- **Observado en 3c5274c** (`p03x_base_3c5274c.json`):
  - B hereda 500 g y `etiquetaOk:true`, y las 4 rutas de oferta lo recomiendan. **Reproducido.**
  - Lo mismo con B en otra tienda sin tamaño y con la oferta retirada. **Reproducido.**
  - No reproducidos: 1.500 g sin revisión (se rechazaba) y la importada sin procedencia (se rechazaba).
  - El positivo «1.500 g con SU revisión» se rechazaba (falso negativo): la app usaba el primer registro con ese código.
- **Esperado:** B queda con la presentación desconocida y sin la revisión. Se usa el registro de la oferta elegida.
- **Causa raíz:** el completado de atributos desde otra oferta, y la búsqueda del registro por el primer código coincidente.
- **Corrección:** `presentacionPublicada` (5007) y `alimentoDeOferta`: la revisión se asocia a la presentación concreta y el
  registro es el de la oferta elegida.
- **Archivos:líneas.** Antes: 4732–4743, 4765–4786 y 10010–10027. Después: 5007, y 5095–5170 (`fichaPublicada`,
  `fichaSeguridad`).
- **Commit:** `ef51f86`.
- **Negativa:** A3a y A3b: FAIL → PASS.
- **Control:** A3c (500 g y 1.500 g, cada una con su revisión): FAIL → PASS.
- **Rutas:** tarjeta, filtro, compra y ficha.
- **Riesgos:** una revisión importada sin procedencia queda «sin procedencia» (hay que revisar de nuevo).
- **Estado:** **CERRADO CON EVIDENCIA**.

#### R21-AUD-04 — P0 — LISTAS AMBIGUAS, ADITIVOS Y COMPOSICIÓN ANIDADA
- **Causa original:** `listaIngredientes` daba `ok:true` a listas ambiguas o mal formadas, y `enIngredienteAbierto` no veía los
  subingredientes.
- **Nivel original:** aislado.
- **Entrada:** las cinco listas del mandato, «mezcla (avena, pasas)» y las variantes de ortografía, espacios, puntuación y
  profundidad de `sondas/p04x.js`.
- **Observado en 3c5274c** (`p04x_base_3c5274c.json`):
  - `ok:true` para:
    - «arroz, aceite vegetal», con sus cuatro variantes, «aceite» a secas, «almidón», «fécula» y «proteína vegetal»;
    - «E9999», «e-9999» e «INS 9999»;
    - «salsa (tomate]», «salsa [tomate)» y «salsa (tomate) ()».

    **Reproducido.**
  - «mezcla (avena, pasas)», sus variantes con [], a dos niveles, sin espacios y en mayúsculas: `enIngredienteAbierto=false`, frente
    a `true` para «avena, pasas». **Reproducido.**
  - Positivo mal resuelto: «salsa {tomate, sal}» daba false.
- **Esperado:** lo ambiguo o ilegible no aprueba compatibilidad. Lo anidado no oculta un ingrediente. «Salsa (tomate, sal)», «aceite
  de oliva», E330 y «almidón de maíz» siguen siendo una lista completa.
- **Causa raíz:**
  - el parser no validaba el balance de paréntesis ni los grupos vacíos;
  - los nombres genéricos (aceite, almidón, proteína vegetal) no se trataban como ambiguos para la restricción a la que importan;
  - los códigos de aditivo no se comparaban con una tabla conocida.
- **Corrección:**
  - `parentesisOk` 10209;
  - `ambiguoDe` 10256, con `ambiguoToca`;
  - `hojasIng`;
  - `codigoConocido`;
  - `listaCompletaPara` 10362;
  - `enIngredienteAbierto` 10920.
  - No es una lista negra de las cadenas citadas: se probaron variantes.
- **Archivos:líneas.**
  - Antes: 9717–9736, 9740–9780, 9781–9821, 10349–10355 y 10377–10385.
  - Después: 10209–10380 y 10920–11027.
- **Commit:** `ef6d539`.
- **Negativa:** A4a, A4c, A4d y A4e: FAIL → PASS.
- **Control:** A4b. Lo explícito y bien anidado sigue siendo una lista completa.
- **Rutas:** producto revisado (A4d, A4e), preparación propia y compatibilidad de receta.
- **Riesgos:**
  - D-R21-01 (decisión del propietario): «aceite» a secas queda ambiguo, como pide el mandato. Puede dejar «sin confirmar»
    productos reales.
  - La lista de códigos E/INS es la de la app; falta validarla contra la RSA y el ISP (17.9).
  - Sulfitos: E220–E228 y metabisulfito se tratan como «contiene sulfitos».
- **Estado:** **CERRADO CON EVIDENCIA**. D-R21-01 («aceite» a secas) queda para el propietario (17.11).

#### R21-AUD-05 — P0 — RECETA DECLARADA SIN ALÉRGENO PERO LAS INSTRUCCIONES LO AÑADEN
- **Causa original:** la compatibilidad solo leía la lista de ingredientes. Una lista vacía se aprobaba.
- **Nivel original:** ejecución aislada del motor.
- **Entrada:** «Crema de zanahoria» (zanahoria 100 g) con el paso «Agrega 100 ml de leche.», y la misma sin ingredientes con
  «Agrega leche». Alergia a la leche. Más las variantes del mandato (`sondas/p05.js`, `p05rec.js`).
- **Observado en 3c5274c** (`p05_base_3c5274c.json`):
  - las dos, «compatible» sin motivos. **Reproducido.**
  - «Añade leche» y «Sirve con queso»: compatibles. **Reproducido.**
  - «No agregar leche»: compatible (control correcto).
- **Esperado:** contradicción o falta de composición: no se aprueba. «No agregar leche» y agua explícita sí se aprueban. Las cremas
  reales del recetario no se bloquean por la palabra «crema».
- **Causa raíz:** no había una validación central de la coherencia entre la lista y los pasos.
- **Corrección:**
  - `pasoAgrega` 10986 y `lecturaPasos` 10975, con `buscaPalabraPaso` 10964 y el alcance de la negación
    (`negacionAlcanza` 10945, R21-NEW-06).
  - La lista vacía con restricciones no se aprueba.
  - Las memorias de lectura de pasos de R21-NEW-05 (`d27a09c`) conservan el mismo veredicto (`sondas/difpasos.js`: 5 hogares ×
    1.560 recetas, misma huella).
- **Auditoría de las 1.560 recetas** (`p05rec_resumen_base_vs_rama.json`):
  - con 12 alergias más la exclusión «queso», solo cambian 24 veredictos (receta × restricción), en 14 recetas distintas;
  - los 24 pasan de compatible a desconocido, porque sus pasos agregan algo que su lista no tiene;
  - no se reescribió ninguna receta (D-R21-02, decisión del propietario).
- **Archivos:líneas.** Antes: 3539–3626, 10080–10083 y 10357–10441. Después: 10933–11032 (incluye R21-NEW-06: 10937–10973).
- **Commits:** `ef6d539`, `d27a09c` y `aafe390` (R21-NEW-06).
- **Negativa:** A5a, A5b, A5d, A5e, A5f y A5g: FAIL → PASS.
- **Control:** A5c (las cremas reales y el pastel de choclo).
- **Rutas:** `compatibilidad` (motor único), planificador (A5d no la ofrece), texto compartido (A5d no nombra a la integrante) y
  Explorar (AUD10I.18k: pasos editados en el mismo objeto); A5e (plan manual, semana guardada, estado de la semana, Semana, Inicio, Diario, texto
  para compartir, Recetas, planificador y planificador de una tienda; control con agua: sin marcas y el planificador de la tienda la
  elige) y A5f (Explorar con una receta REAL del recetario: fuera del filtro «compatibles» y tarjeta «Sin confirmar»; control sin
  alergias). Las dos: FAIL en la base → PASS en el final. Exportación: el texto para compartir es la exportación de la semana (A5e) y
  el de la receta (A5d).
- **Corrección incompleta hallada en el cierre (R21-NEW-06, P0):** en la primera versión, una negación o una «forma» anteriores en la
  MISMA frase tapaban lo que se agregaba después. Con alergia a la leche quedaban compatibles «Cocina sin tapa y agrega 100 ml de
  leche», «Sin dejar de revolver, agrega la leche», «No agregues sal, agrega leche», «Sirve sin hielo, con queso rallado», «Forma 12
  galletas y agrega queso», «Revuelve sin parar agregando la leche» y «No uses leche entera, usa leche descremada» (de cada palabra
  se miraba solo su primera aparición). Se corrigió en `pasoAgrega` con `negacionAlcanza`, `FORMA_OBJETO` y `todasPalabraPaso`
  (17.6). Prueba nueva AUD10.A5g: FAIL en la base y en la versión anterior a la corrección (`840442c9…`), PASS en la
  final. Las 1.560 recetas × 13 restricciones dan los mismos 20.280 veredictos antes y después de la corrección.
- **Riesgos:** la lectura de pasos no depende de un verbo («agrega», «añade»): cualquier alimento nombrado en un paso cuenta como
  agregado, salvo que lo cubra una negación cercana de su misma frase, una textura, una forma o algo ya formado. Quedan dos riesgos:
  una palabra de alimento que el vocabulario de la app no conoce no se detecta (el mismo límite de la composición), y una negación
  escrita de una forma que la app no conoce deja la receta sin confirmar (lado seguro). Anotado como S-R21-02.
- **Estado:** **CERRADO CON EVIDENCIA** en todas las pantallas que muestran recetas. El menú de menor costo no muestra recetas (`armaMenuBarato` 4938 no lee el recetario y `pasaMenuASemana` 5307 escribe solo alimentos simples, `tipo:"ref"`): no hay receta que bloquear allí y no se cuenta como PASS. S-R21-02 queda abierta como sospecha (17.6).

#### R21-AUD-06 — P0 — RESOLVER CANTIDAD DE LOTE CONVIERTE CONSUMO DISCUTIDO EN VÁLIDO
- **Causa original:** confirmar el saldo actual borraba la disputa y acreditaba todos los consumos. Al unir tres equipos, se perdía
  una base.
- **Nivel original:** aislado.
- **Entrada:** la del mandato:
  - E1: A100 / B150, cada uno cocina 100 g; luego se confirma que quedan 0 g.
  - E2: tres equipos A100 / B150 / C150.
  - Sonda: `sondas/p06.js`.
- **Observado en 3c5274c** (`p06_base_3c5274c.json`):
  - E1: el crédito pasa de 100 a 200 g, la disputa a 0 y lo pendiente a $0. **Reproducido.**
  - E2: se pierde una versión y un evento (2/3), y el crédito depende del orden (200 o 250 g). **Reproducido.**
- **Esperado:** confirmar el saldo no confirma los consumos pasados. Las bases y los consumos se resuelven por separado. Ningún gramo
  se acredita sin evidencia.
- **Causa raíz:** el lote guardaba UNA base ganadora (`disputaLoteG`), y la confirmación de cantidad sobrescribía los hechos.
- **Corrección:**
  - modelo de bases con todas las versiones (`baseV`) y eventos con id estable: `disputasLote` 3042, `eventosConocidos` 3057;
  - la unión es conmutativa, asociativa e idempotente;
  - la confirmación de cantidad solo fija el saldo;
  - elegir la base es una acción aparte;
  - `disputaLoteG` quedó sin llamadas: deuda de limpieza (ver M44v2).
- **Archivos:líneas.** Antes: 2839–2865, 2961–2970, 3030–3034 y 9112–9153. Después: 3000–3090 y el formulario de lote.
- **Commits:** `e00c8ed`, y `82d2602` (pruebas y R21-NEW-02).
- **Negativa:** B6a, B6b, B6d, B6e, B6f, B6h, B6i, B6j y B6k: FAIL → PASS.
- **Controles:** B6c (idempotencia) y B6g (300 g, base común, tres cocciones, crédito 300): PASS → PASS.
- **Rutas probadas:**
  - las 6 permutaciones y las dos agrupaciones;
  - reenvío;
  - dos y tres equipos reales sin conexión y al reconectar;
  - respaldo por la ruta real (Exportar/Importar);
  - compra real con otro id;
  - inventario, lista, costo y crédito.
- **No probado: «anular consumo».** La app no tiene esa acción para un consumo de lote, y crearla sería una funcionalidad nueva.
  Se buscó una ruta equivalente: el único consumo de lote es «Descontar de mi despensa» (`descuentaReceta` 3356, llamado en 12696),
  sin deshacer. Borrar una comida del Diario (`data-borra-reg`, 12615) no toca el lote, porque anotar lo comido y descontar de la
  despensa son acciones separadas. Queda **NOT_RUN** y como decisión del propietario (D-R21-03).
- **Riesgos:** con dos bases elegidas distintas, gana la menor («menor gana», D-R21-04).
- **Estado:** **PARCIAL**: todo lo pedido pasa salvo «anular consumo», que queda NOT_RUN. Por la condición de salida §14 del
  mandato, este P0 parcial impide declarar cerrada la ronda completa hasta que el propietario decida D-R21-03.

#### R21-AUD-07 — P1 — EL CONSUMO NO RESPETA VERSIÓN DE RECETA NI COBERTURA PARCIAL
- **Causa original:** el consumo se acreditaba por el id de la receta, sin la versión, y un registro parcial contaba como porción
  completa.
- **Nivel original:** análisis.
- **Entrada:**
  - cocinar R1 en su versión A (100 g de arroz) y luego editar R1 a la versión B;
  - arroz con pollo cocinado con SOLO el arroz;
  - las variantes del mandato (`sondas/p07.js`).
- **Observado en 3c5274c** (`p07_base_3c5274c.json`):
  - Reproducidos:
    - N1: editar la cantidad;
    - N2: agregar un ingrediente;
    - N3b: otro integrante;
    - N5: cocción parcial;
    - N8: vínculo sin evento;
    - N9: uso sin versión.
  - No reproducidos: N4 (receta recreada con otro id), N6 (otro día), N7 (dos cocciones sin conexión) y N3 (de 1 a 2 porciones, con
    lo esperado revisado; ver abajo).
- **Esperado:** un consumo histórico conserva su versión, fecha, ingredientes y cantidades. No cubre una versión nueva. Un registro
  parcial no convierte la comida en cocinada.
- **Causa raíz:** el uso (`usos`) no guardaba la versión (`rv`), y el crédito no comparaba los ingredientes efectivos.
- **Corrección:**
  - `versionReceta` 3336, `cocinadoPlanDe` 3076 y `usoCubre` 3083;
  - un uso antiguo sin `rv` queda indeterminado y no se reasigna en silencio.
- **Archivos:líneas.** Antes: 2846–2876 y 3041–3084. Después: 3065–3090 y 3336.
- **Commit:** `e00c8ed`.
- **Negativa:** B7a, B7b, B7d y B7f: FAIL → PASS.
- **Controles:** B7c y B7e (no reproducidos; quedan como controles) y el control de dos cocciones con la misma versión.
- **Revisión de un esperado:** N3 (de 1 a 2 porciones). Lo esperado escrito antes era $1.000. Se revisó a $500 porque lo cocinado
  cuenta como ración (INV-R14 B.11). Está en la cabecera de `p07.js` y como D-R21-05.
- **Estado:** **CERRADO CON EVIDENCIA**.

#### R21-AUD-08 — P1 — RESÚMENES Y EXPORTACIONES MUESTRAN UN TOTAL PARCIAL COMO DEFINITIVO
- **Causa original:** `textoDiarioSemanal` y `modalDiarioSemanal` sumaban los precios desconocidos como 0.
- **Nivel original:** cálculo aislado del informe.
- **Entrada:** arroz $500 más quínoa sin precio. Además, el ejemplo obligatorio $40.000 / $30.000 / $8.000 / $5.000, con y sin
  reserva, máximo $0 y máximo sin configurar.
- **Observado en 3c5274c** (`p08_base_3c5274c.json`):
  - el texto dice «Total del día … $500», «Semana: $500 (≈ $71 al día) · Mes ≈ $2.150» y «Supermercado: $500», **sin ninguna
    marca**: 7 cifras. **Reproducido.**
  - Las cifras del ejemplo obligatorio ya eran correctas: no reproducido; quedan como controles.
- **Esperado:** importe conocido $500, al menos un precio pendiente y total completo NULL. Se muestra «≥ $500 … falta al menos un
  precio».
- **Causa raíz:** el informe tenía su propia fórmula, con `||0` y `n()`, fuera del resultado financiero central.
- **Corrección:** el resultado central `Monto` (373) con su completitud. `cajaSemanaM` 12374 y `totalesDS` 12396 alimentan el texto
  compartido, el modal, Semana, Estadísticas y Presupuesto.
- **Archivos:líneas.** Antes: 11603–11629, 11634–11650 y 11659–11697. Después: 373, 12374–12442.
- **Commit:** `64604d2`.
- **Negativa:** C8a y C8b: FAIL → PASS.
- **Controles:**
  - C8c ($0 explícito = total completo): FAIL → PASS. En la base fallaba porque el campo `monto` no existía; su dinero ya era
    correcto.
  - C8d (reserva del 10 %) y C8e ($0, sin configurar, precio desconocido): PASS → PASS.
- **Estado:** **CERRADO CON EVIDENCIA**.

#### R21-AUD-09 — P0 — LA HUELLA DEL PLAN IGNORA AJUSTE E INDIVIDUALIZACIÓN
- **Causa original:** `versionPlan` no incluía el ajuste, las porciones individuales ni el integrante.
- **Nivel original:** aislado.
- **Entrada:** R1 sintética, de 1.000 kcal y 80 g de proteína por unidad (aritmética, no una recomendación). Plan A con ajuste 1 y
  plan B con ajuste 0,25.
- **Observado en 3c5274c** (`p09_base_3c5274c.json`):
  - la misma versión (`vtgkhhd-7`) para A y B, y B frente a A da cobertura null y ok true. **Reproducido.**
  - Tampoco cambiaba la versión con porciones 1 → 0, con la comida individual de un integrante o de otro, ni con individual sí/no.
    **Reproducido.**
  - Cambiar la receta con el mismo id sí cambiaba la versión: no reproducido.
- **Esperado:** versiones distintas. Se detecta la baja del 75 %. B no se aprueba. Reordenar las claves no cambia la versión.
- **Causa raíz:** la huella se armaba con una lista parcial de campos.
- **Corrección:** `canonComida` y `canonPlanValor` 12082, que incluyen todos los campos semánticos en forma canónica, y copias
  independientes. Las tolerancias de 2 pp y 1 pp no cambiaron.
- **Archivos:líneas.** Antes: 10487–10499, 10593–10639, 11342–11351 y 11426–11436. Después: 12082–12092.
- **Commit:** `c94e066`.
- **Negativa:** D9a, D9b, D9d y D9e: FAIL → PASS.
- **Control:** D9c: PASS → PASS.
- **Estado:** **CERRADO CON EVIDENCIA**.

#### R21-AUD-10 — P0 — NUTRIENTES DESCONOCIDOS SE CONVIERTEN EN COBERTURA APROBADA
- **Causa original:** los nulos se sumaban como 0. La comparación 0 contra 0 daba igualdad.
- **Nivel original:** aislado.
- **Entrada:** dos semanas con kcal y proteína null, y las variantes del mandato (`sondas/p10.js`).
- **Observado en 3c5274c** (`p10_base_3c5274c.json`): cobertura true y ok true en cuatro casos. **Reproducido en los cuatro:**
  - todo desconocido;
  - la referencia incompleta;
  - el perfil protegido con todo en 0 conocido;
  - la meta manual 0.
  
  Los casos parciales ya se rechazaban, pero por una razón equivocada.
- **Esperado:** cobertura y coberturaTitular null. ok false. La adecuación clínica siempre queda «no_validada» con el protocolo
  apagado.
- **Causa raíz:** no había un dato numérico estricto por dimensión.
- **Corrección:**
  - `nutDato` 1872 (desconocido, cero conocido, NaN, negativo o inválido);
  - `contraRef` 11318;
  - `adecuacionClinica: "no_validada"` 11362;
  - `datosNutricionales` 12190.
- **Recetario real** (`p10cat_recetario_base_3c5274c.json`): las 1.560 recetas tienen kcal y proteína completas. No hizo falta
  corregir datos.
- **Archivos:líneas.** Antes: 10605–10630, 11362–11380 y 11419–11436. Después: 1872, 11318–11367 y 12190–12292.
- **Commit:** `028606d`.
- **Negativa:** D10a, D10b y D10d: FAIL → PASS.
- **Controles:** D10c y D10e: FAIL → PASS. En la base fallaban porque exigían los estados nuevos separados; el comportamiento ya era
  correcto.
- **Estado:** **CERRADO CON EVIDENCIA**.

#### R21-AUD-11 — P0/P1 — CAMBIO DE PERFIL DURANTE DIÁLOGO Y AJUSTES DE HOGAR
- **Causa original:**
  - **P0:** `pasaMenuASemana` no revalidaba el titular justo antes de guardar.
  - **P1:** el Diario mostraba «de 0» como meta de un protegido, y `porcionesConAjuste` aplicaba el factor del titular a otros
    adultos.
- **Nivel original:**
  - P0: riesgo, sin reproducción de punta a punta.
  - P1: análisis estático.
- **Entrada:** dos pestañas reales de la misma cuenta. Con el diálogo «Menú de menor costo» abierto en A, la pestaña B cambia el
  titular, una exclusión, el presupuesto o la semana. Después, clic real en A y recarga.
- **Observado en 3c5274c** (`resultado_aud10e_base_3c5274c.json`, 5/14):
  - Con el titular cambiado a 15 años, embarazo, lactancia o edad sin dato, o con un cambio de exclusión, presupuesto o semana, el
    clic real **reemplaza** la semana con el menú de adulto (7 de 8 variantes). **Reproducido en integración.**
  - La alergia nueva ya se rechazaba, y el cambio de cuenta ya bloqueaba la pestaña: no reproducidos.
  - P1: «Diario y semanal» de un titular de 15 años dice «de 0». **Reproducido.**
  - P1: el ajuste del titular pasa al otro adulto. **Reproducido.**
  - La privacidad (no nombrar a la embarazada) ya era correcta: no reproducido; queda como control.
- **Esperado:** revalidación atómica antes de guardar. Si el contexto cambió, se rechaza sin escribir nada. «Sin meta automática» en
  vez de 0. El ajuste es solo del titular.
- **Causa raíz:** el candidato se validaba al abrir el diálogo, no al confirmar. El ajuste se leía del titular para todo el hogar.
- **Corrección:**
  - `contextoDecision` 5294 y `revalidaContexto` 5298 en `pasaMenuASemana` 5307, que lee lo guardado por otra pestaña
    (`absorbeOtraPestana`);
  - `metaTxt` 12414;
  - `porcionesConAjuste` 11144, que aplica el ajuste solo al titular.
  - No se activó ningún protocolo.
- **Archivos:líneas.**
  - Antes: 2574–2577, 2666–2675, 4828–4837, 4860–4903, 9232 y 11685–11686.
  - Después: 5294–5330, 11144 y 12414.
- **Commit:** `7c73223`.
- **P0, antes → después:** E11a-menor, E11a-embarazo, E11a-lactancia, E11a-edadSinDato, E11a-exclusion, E11a-presupuesto y
  E11a-semana: FAIL → PASS. E11a-alergia y E11c (cuenta): PASS → PASS.
- **P1, antes → después:** E11d y E11e: FAIL → PASS.
- **Controles:** E11b (sin cambios, el clic sí pasa el menú) y E11f (privacidad).
- **Revisión de semana importada:** cubierta por E11a-semana (la otra pestaña cambia la semana) y por AUD10D.D9e (semana guardada
  usada con «Usar»).
- **Riesgo:** D-AUD9-1 se resolvió así: el ajuste ya **no** pasa al resto del hogar, como pide el mandato. Si el propietario quiere
  otra cosa, es una decisión suya (D-R21-06).
- **Estado:** P0: **CERRADO CON EVIDENCIA**. P1: **CERRADO CON EVIDENCIA**; el alcance del ajuste (solo el titular) queda como D-R21-06 para el propietario.

#### R21-AUD-12 — P0 — SINCRONIZACIÓN NORMAL NO CONSERVA MOMENTO DE RECEPCIÓN
- **Causa original:** `sueltaFallo(undefined)` limpiaba la marca de fallo.
- **Nivel original:** aislado.
- **Entrada:** la respuesta se recibe en t=1000; un fallo nuevo ocurre en t=2000; la respuesta vieja se aplica en t=3000. Con
  pestañas y equipos reales, barreras deterministas y sin relojes artificiales para ocultar la carrera.
- **Observado en 3c5274c** (`resultado_aud10f_base_3c5274c.json`): 12a, 12c, 12d y 12e FAIL. **Reproducido.** 12b y 12f PASS (no
  reproducidos; quedan como controles).
- **Esperado:** solo una confirmación causal de la versión exacta, aplicada y guardada, suelta la marca.
- **Causa raíz:** la marca no tenía identidad causal. Se soltaba por el reloj de pared o sin datos de origen.
- **Corrección:**
  - `fichaRecepcion` 1344, `cubreFallo` 1392 y `sueltaFallo` 1397;
  - `aplicaSeccion` 8140 pasa la ficha;
  - sin ficha, la marca no se suelta.
- **Archivos:líneas.** Antes: 7688–7710, 7760–7786 y 7808–7825. Después: 1344–1400 y 8140–8170.
- **Commit:** `dee362d`. La primera versión de la rama fallaba 12e; se corrigió con la ficha causal (`reproduccion/dbg12e_*`).
- **Negativa:** 12a, 12c, 12d y 12e: FAIL → PASS. **Control:** 12f.
- **Estado:** **CERRADO CON EVIDENCIA** en el entorno de prueba (dos equipos reales, servidor del repositorio sobre SQLite). Con D1 real de Cloudflare: **PENDIENTE EXTERNO**.

#### R21-AUD-13 — P0 — MARCA DE FALLO Y MOMENTO SE GUARDAN POR SEPARADO
- **Causa original:** `persisteFallo` escribía la lista y el momento en dos claves.
- **Nivel original:** reproducción aislada.
- **Entrada:** la del mandato, con fallos selectivos de UNA clave de `localStorage`.
- **Observado en 3c5274c:** 13a, 13b y 13c FAIL. **Reproducido.** 13d (migración) y 13e (cuentas) PASS (no reproducidos).
- **Esperado:** la marca y su momento son una unidad por cuenta y sección. Si no se puede guardar, se avisa y no se pierde.
- **Corrección:** `escribeFalloUnidad` 1363 (una sola clave), migración conservadora y `avisoFalloSinGuardar`.
- **Archivos:líneas.** Antes: 1287–1314. Después: 1340–1400.
- **Commit:** `dee362d`.
- **Negativa:** 13a, 13b y 13c: FAIL → PASS. **Controles:** 13d y 13e.
- **Estado:** **CERRADO CON EVIDENCIA** en el entorno de prueba (fallos inyectados de `localStorage` en Chromium). En Safari y teléfonos: **PENDIENTE EXTERNO**.

#### R21-AUD-14 — P0 — INTENCIÓN DE BORRADO SOLO EN MEMORIA ANTE FALLO DE ESCRITURA
- **Causa original:** el borrado se aplicaba a los datos antes de guardar la intención (lápida).
- **Nivel original:** análisis estático, pendiente de reproducción de punta a punta.
- **Entrada:** la del mandato (L de 500 g ya sincronizado; falla solo la clave de la intención; recarga y reconexión), repetida con
  receta, boleta, compromiso y comida del plan.
- **Observado en 3c5274c:**
  - 14a–14e FAIL: el lote, la receta, la boleta, el compromiso y la comida del plan **reviven** al reconectar. **Reproducido de
    punta a punta.**
  - 14f, 14g y 14h PASS (no reproducidos; controles).
- **Esperado:** el registro no revive. Si no se puede asegurar el borrado, queda en conflicto visible.
- **Corrección:** `anotaBorrado` 7443 escribe la intención **antes** que los datos. Si no puede, `reponeBorrado` 1107 deshace el
  borrado y avisa.
- **Archivos:líneas.** Antes: 1078–1089, 1241–1251 y 7074–7096. Después: 1107 y 7443.
- **Commit:** `1703227`.
- **Negativa:** 14a–14e: FAIL → PASS. **Controles:** 14f, 14g y 14h.
- **No se declara D1 probado:** el servidor es el del repositorio sobre SQLite.
- **Estado:** **CERRADO CON EVIDENCIA** en el entorno de prueba. Con D1 real: **PENDIENTE EXTERNO**.

#### R21-AUD-15 — P0 — COTIZACIÓN MEMORIZADA IGNORA CAMBIO DE FECHA Y VENCIMIENTO
- **Causa original:** la clave de `COMPRA_MEMO` no tenía el día civil.
- **Nivel original:** ejecución aislada.
- **Entrada:** 4 de enero de 2027, 100 g de arroz, un lote que vence el 10 y reposición a $500. Se avanza al 11 sin editar el plan y
  sin vaciar memorias.
- **Observado en 3c5274c** (`resultado_aud10g_base_3c5274c.json`):
  - por la ruta normal (15a: la pestaña «despierta») **no se reproduce**: `alineaFechaHoy` ya redibujaba;
  - 15h (la primera consulta llega sin «despertar», p. ej. desde un temporizador): la memoria devuelve $0. **Reproducido.**
  - 15d (el diario mira otro día): **reproducido.**
  - No reproducidos: 15b, 15c, 15e y los controles 15f y 15g.
- **Esperado:** el lote vencido no cubre la demanda posterior: $500.
- **Corrección:**
  - `compraEstimadaSemana` 2639: la clave lleva `hoyISO()` y el lunes de la semana mirada;
  - `alineaFechaHoy` 2037 también alinea el día del diario.
  - Se revisaron `SEG_MEMO`, `IR_MEMO` y `ENVASE_CACHE`: no dependen de la fecha. `CAL_MEMO` nunca se declara (deuda menor).
- **Archivos:líneas.** Antes: 1871–1887, 2463–2474 y 2802–2810. Después: 2037 y 2639.
- **Commit:** `6ea3794`.
- **Negativa:** 15h y 15d: FAIL → PASS.
- **Controles:** 15a, 15b, 15c, 15e, 15f y 15g: PASS → PASS.
- **Mutante M91a** (quitar el día de la clave): equivalente. La compra solo depende del lunes de la semana y de la fecha de cada
  comida (17.5).
- **Estado:** **CERRADO CON EVIDENCIA** (15h y 15d; la ruta normal 15a no se reprodujo en la base).

#### R21-AUD-16 — P1 — FORMULARIO ABIERTO ANTES DE MEDIANOCHE PUEDE GUARDAR EN FECHA INCORRECTA
- **Causa original:** el formulario no fijaba la fecha que mostraba.
- **Nivel original:** escenario de riesgo pendiente de reproducción integral.
- **Entrada:** el formulario «Agregar lo que comí» se abre el 4 de enero a las 23:58 y se guarda el 5 a las 00:05, sin navegar. Más
  fin de año, cambio de hora en Chile, fecha elegida, gasto y pago.
- **Observado en 3c5274c:**
  - 16a (se anotaba el 5 sin aviso), 16b (fin de año), 16e (gasto con la fecha a la vista) y 16g (diario en «Hoy») FAIL.
    **Reproducido.**
  - No reproducidos: 16c (la fecha elegida ya se conservaba), 16d y 16f (un pago del 31/01 a las 22:30 ya quedaba en enero).
- **Esperado:** una fecha elegida se conserva. Si «hoy» cambia con el formulario abierto, se pregunta. El registro se guarda una sola
  vez.
- **Corrección:** `modalAnotaEnFecha` 2084 y `preguntaDiaModal` 2089. El formulario recuerda el día en que se abrió y pregunta si
  cambió. No se agregó ningún calendario.
- **Archivos:líneas.** Antes: 1910 y 2367–2373. Después: 2037–2100.
- **Commit:** `2082cfd`.
- **Negativa:** 16a, 16b, 16e y 16g: FAIL → PASS. **Controles:** 16c, 16d y 16f.
- **Estado:** **CERRADO CON EVIDENCIA**.

#### R21-AUD-17 — P1 — DOS MUTANTES SOBREVIVIENTES NO SON EQUIVALENTES
- **Causa original:** M32a y M47a sobrevivían porque ninguna prueba los distinguía. M33a se declaró equivalente solo porque
  sobrevivía.
- **Nivel original:** resultado de la prueba de mutación de la auditoría 9.
- **Observado en 3c5274c:**
  - M32a y M47a sobreviven a AUD9A y AUD9B. **Reproducido.**
  - Con la entrada del auditor para M47a (100 → 80, más 20 consumidos), el mutante ya da 60/60 en el código final: la cantidad se
    recalcula desde los consumos (R21-AUD-06).
  - El caso que distingue M47a es el lote con historial (17g/17h).
- **Corrección (pruebas, no código):**
  - AUD10H.17a (M32a);
  - 17e/17f (entrada del auditor, conservada);
  - 17g y 17h (M47a con historial);
  - 17b, 17c y 17d (M33a ampliado, más R21-NEW-03);
  - mutantes nuevos M78–M95c, uno por cada R21 crítico, y M96–M96e para R21-NEW-06.
- **Commits:** `a02e4ba` (R21-NEW-03), `5e10d13`, `969a37c`, `aafe390` (M96–M96e), `c443fbe` (corrida definitiva) y `a0c8165` (M47b,
  limpiezas).
- **Resultado** (corrida definitiva sobre el HTML final `a0b37a5e…`, `mutacion/resultado_final_a0b37a5e.txt`): 49/53 detectados.
  Los 4 sobrevivientes (M33a, M91a, M44v2 y M94b) son los mismos de la corrida anterior y son equivalentes, cada uno con su
  justificación (17.5). Ninguno rompe el arranque (0 ERROR_EJECUCION).
- **Corrida histórica definitiva y M47b** (cierre): los 82 mutantes de las auditorías 6, 7 y 9 sobre el HTML final dan los mismos
  resultados que sobre `840442c9…` salvo **M47b**, que pasó de detectado a sobrevive. No es equivalente (pierde sin aviso el
  vencimiento que puso el otro equipo). Su prueba original, AUD9B.11e, lo detecta solo cuando gana A el desempate de sellos, que
  usa un identificador de equipo aleatorio: reproducido con el mismo HTML mutado (FAIL, PASS, PASS). Se agregaron AUD10H.17i-ganaA,
  17i-ganaB y 17j, con lo esperado escrito antes de correr: con M47b fallan 17i-ganaA y 17j en 2 de 2 corridas; sin mutante, 13/13
  en la final (2 corridas) y 11/13 en la base (solo las negativas de R21-NEW-03). AUD9B.11e no se cambió. Commit `a0c8165`.
- **Auditoría de independencia de las pruebas** (17.4.3): las 13 suites con las 390 limpiezas manuales de memoria neutralizadas en
  78 archivos de prueba dan las 1.794 comprobaciones iguales a la tercera pasada (0 distintas). Ninguna prueba pasa gracias a una
  limpieza manual.
- **Rutas cubiertas:** los dos mutantes del auditor (M32a, M47a) con entrada propia y con la del auditor; M33a ampliado a frases,
  sinónimos y varias restricciones; un mutante por cada R21 crítico; los 82 históricos sin cambiarlos; M47b con los dos ganadores
  del desempate; suites ronda3–ronda14, matriz y pytest completas en tres pasadas; las mismas suites sin limpiezas de memoria.
- **Riesgos:** los 4 equivalentes dependen de la lectura del motor actual (si cambia, hay que volver a mirarlos); otras pruebas de
  dos equipos que no fijan el desempate pueden detectar un mutante solo a veces (M43 por 11a, M83 por B6i, M89 por 12e: los tres se
  detectan siempre por otras pruebas).
- **Estado:** **CERRADO CON EVIDENCIA**. Los dos mutantes del mandato se detectan con pruebas de comportamiento; los que sobreviven
  tienen una justificación que no es «sobrevive»; el único FAIL esporádico (M47b) está explicado, reproducido y cubierto.

#### R21-AUD-18 — P2 — EXPLORAR SE RECALCULA TRAS CUALQUIER GUARDADO
- **Causa original:** la memoria de Explorar se indexaba con la versión global de los datos.
- **Nivel original:** medición en el entorno de prueba de la auditoría 9.
- **Observado en 3c5274c** (`rendimiento/corrida1_*`): después de un guardado que no afecta Explorar, p50 1.589 ms (se rehace todo).
  **Reproducido.**
- **Esperado:** un cambio que no afecta no recalcula. Uno que sí, invalida de inmediato. La seguridad prima.
- **Corrección:**
  - dependencias explícitas: `depsExp` 4133, `hashExp` 4131, `memExp` 4145 e `infoExp` 4157;
  - la seguridad va separada de los filtros y del costo;
  - las memorias están acotadas y llevan la cuenta;
  - R21-NEW-05: memorias de lectura de textos (`ingWDe` 10985, `lecturaPasos` 10975, `compuestoTabla`), que se vacían al cambiar
    de cuenta (`vaciaMemoriasTexto` 1466).
- **Commits:** `badf0bd` y `d27a09c`.
- **Pruebas:** AUD10I.18a–18n (16 verificaciones). Cada resultado se compara con un oráculo sin memoria. Se conservan AUD9E.21a/b y
  AUD9-N4.
- **Rendimiento** (17.7, corrida alternada sobre el HTML final): Explorar tras un guardado que no lo afecta, p50 1.411 → 8 ms; tras
  uno que sí, 1.566 → 987 ms (recalcula); en frío 1.592 → 1.344 ms; semana de 7 integrantes 6.111 → 5.159 ms. La regresión propia
  R21-NEW-05 de la versión intermedia ya no aparece. Costo: unos 5 MB más de memoria (+12 %).
- **Rutas cubiertas:** guardados que no afectan (diario, plan, pago, compra, vencimiento, etiqueta de un alimento propio sin cambiar su
  nombre, precio y oferta propios); cambios relevantes con y sin guardar; filtros; importar respaldo; sincronización; cambio de cuenta; ediciones en el mismo
  objeto.
- **Riesgos:** medido solo en el Chromium del contenedor; los teléfonos (tiempo y memoria) quedan PENDIENTE EXTERNO. La memoria extra
  puede pesar en teléfonos con poca memoria.
- **Estado:** **CERRADO CON EVIDENCIA** en el entorno de prueba. Medición en teléfonos: PENDIENTE EXTERNO (no se ejecutó).


### 17.3 Resultados crudos, comandos y entorno (Bloque B del mandato)

Entorno de todas las corridas: este contenedor (Linux, 4 CPU), Node del contenedor, Chromium 158.0.8127.36 de Playwright, Python con
pytest, servidor del repositorio (`worker/index.js`) sobre SQLite en memoria. No hay semillas aleatorias: las pruebas usan datos
fijos y barreras deterministas (`h.ronda`, `dosEquipos`), sin relojes artificiales para ocultar carreras. **Nada se ejecutó en
teléfonos, Safari, lectores de pantalla ni D1 real** (17.9).

| Qué | Comando | Resultado crudo | HTML | Fecha (UTC) | Duración |
|---|---|---|---|---|---|
| Regresión completa, primera pasada (pruebas de `969a37c`) | `bash qa/fase3/regresion_r14/auditoria_10/herramientas/regresion_completa.sh qa/fase3/regresion_r14/auditoria_10/regresion_final <base>/app <base>/worker/index.js 3` | `regresion_final/` (`resultado_*.json`, `*.log`, `pytest.log`, `resumen.txt`, `conteos_primera_pasada.txt`) | `840442c9…` al inicio y al final | 2026-12-30 02:12:31 → 02:41:27 | 1.736 s |
| Segunda pasada, final | `bash …/herramientas/segunda_pasada.sh …/regresion_final/segunda_pasada - - 3 ronda14 ronda12 ronda8 ronda9 ronda7 ronda6` | `regresion_final/segunda_pasada/` | `840442c9…` | 02:42:51 → 02:55:43 | 772 s |
| Segunda pasada, base | `bash …/herramientas/segunda_pasada.sh …/segunda_pasada_base <base>/app <base>/worker/index.js 3 ronda12 ronda8 ronda9 ronda7 ronda6` | `regresion_final/segunda_pasada_base/` | `13e8e3a2…` | 02:55:43 → 03:08:00 | 737 s |
| **Tercera pasada (definitiva)** | `bash …/herramientas/regresion_completa.sh …/regresion_final/tercera_pasada <base>/app <base>/worker/index.js 3` | `regresion_final/tercera_pasada/`, `conteos_tercera_pasada.txt` | `a0b37a5e…` al inicio y al final | 2026-12-30 03:31:04 → 03:59:11 | 1.687 s |
| ronda14 completa con las pruebas finales (final y base, a la vez) | `node qa/fase3/ronda14.mjs --salida=…` y `… --app=<base>/app --worker=<base>/worker/index.js …` | `regresion_final/ronda14_pruebas_finales/` | `a0b37a5e…` y `13e8e3a2…` | 2026-12-30 04:47:00 → 04:59:54 | 757 s y 774 s |
| Pruebas sin limpiezas de memoria | 17.4.3 | `limpiezas_memoria/` | `a0b37a5e…` | 2026-12-30 04:17:02 → 04:36:25 | 1.162 s |
| Mutación, definitiva (53) | `bash qa/fase3/regresion_r14/auditoria_10/mutacion/corre.sh <tmp> 3` | `mutacion/resultado_final_a0b37a5e.txt`, `metricas_mutantes_a0b37a5e.txt` | mutantes de `a0b37a5e…` | 2026-12-30 03:59:11 → 04:07:36 | 505 s |
| Mutación histórica, definitiva (82) | `bash qa/fase3/regresion_r14/auditoria_10/mutacion/historicas.sh <tmp> 3` | `mutacion/resultado_historicas_a0b37a5e.txt` | mutantes de `a0b37a5e…` | 2026-12-30 04:07:36 → 04:17:02 | 566 s |
| M47b: reproducción y pruebas nuevas | `node qa/fase3/ronda14.mjs --solo=AUD9B-R20` (×3) y `--solo=AUD10H-R14` (×2) con el HTML mutado; `--solo=AUD10H-R14` en la final (×2) y la base | `reproduccion/salidas/m47b_*.json`, `aud10h_*.json` | mutante M47b de `a0b37a5e…`; final; base | 2026-12-30 04:22 → 04:37 | — |
| Mutación, corridas anteriores (se conservan) | `corre.sh` / `historicas.sh` | `mutacion/resultado_final.txt` (47), `resultado_primera_corrida.txt` (46), `resultado_historicas.txt`, `resultado_new06.txt`, `salidas/` | `840442c9…` y versiones intermedias | ver `mutacion/LEEME.md` | — |
| Rendimiento | `bash qa/fase3/regresion_r14/auditoria_10/rendimiento/corre.sh <base>/app <base>/worker/index.js app <salida> 5` | `rendimiento/corrida1_R21-18_antes_de_NEW-05/`, `rendimiento/corrida2_final/` | base y final alternados | corrida 2 (final): 2026-12-30 04:36:25 → 04:44:21; PF10/PM10: 04:44:21 → 04:45:34 | 476 s + 73 s |

`<base>` es una copia de `app/` y `worker/` de `3c5274c` sacada con `git archive`, con el mismo HTML `13e8e3a2…` del mandato.

Primera falla de cada prueba nueva: todas fallaron por primera vez sobre la base, en su commit (17.2, columna «negativa antes →
después»). Las que fallaron primero en la RAMA están en 17.6 (regresiones propias) y en 17.4.2 (controles históricos).

### 17.4 Regresión histórica (Bloque C del mandato)

#### 17.4.1 Línea base declarada por el mandato, verificada en archivos

| Suite | Mandato | Archivo verificado | Coincide |
|---|---|---|---|
| Auditoría 9, comprobaciones nuevas | 89/89 | `qa/fase3/regresion_r14/auditoria_9/` (AUD9A 26, AUD9B 29, AUD9C 16, AUD9D 11, AUD9E 7) | sí |
| ronda14 | 393 PASS + 1 NO_APLICA | `qa/fase3/regresion_r14/auditoria_9/regresion_final/resultado_ronda14.json` | sí |
| pytest | 93 PASS + 1 omitida | `qa/fase3/regresion_r14/auditoria_9/regresion_final/pytest.log` | sí |
| matriz | 26 PASS, 2 FAIL (C01/C02), 5 NOT_RUN, 1 BLOCKED | `…/auditoria_9/regresion_final/resultado_matriz.json` | sí |
| Mutación | 49/52 detectados | `docs/RONDA14_REGISTRO.md` §16.5 | sí (la auditoría 9 contó 52 con NO_APLICA aparte; ver 17.5) |

Verificación: `node qa/fase3/regresion_r14/auditoria_10/herramientas/resume_regresion.mjs qa/fase3/regresion_r14/auditoria_9/regresion_final`
(todas las suites con HTML `13e8e3a2…`) y el conteo de los grupos AUD9* dentro de su `resultado_ronda14.json` (26 + 29 + 16 + 11 + 7 = 89,
todas PASS). Estos números son históricos: no se presentan como ejecuciones nuevas.

#### 17.4.2 Ejecución nueva, por suite

| Suite | Auditoría 9 (final) | Primera pasada (`840442c9…`) | Segunda pasada (`840442c9…`) | Segunda pasada (base 3c5274c) | **Tercera pasada (final `a0b37a5e…`)** |
|---|---|---|---|---|---|
| matriz | 26 / 2 FAIL / 5 NR / 1 B | 26 / 2 FAIL (C01, C02) / 5 NR / 1 B | — | — | 26 / 2 FAIL (C01, C02) / 5 NR / 1 B |
| ronda3 | 100 / 1 NR / 1 B | 100 / 0 / 1 NR / 1 B | — | — | 100 / 0 / 1 NR / 1 B |
| ronda4 | 82 / 4 NR / 1 B | 82 / 0 / 4 NR / 1 B | — | — | 82 / 0 / 4 NR / 1 B |
| ronda5 | 53 / 1 NR / 1 B | 53 / 0 / 1 NR / 1 B | — | — | 53 / 0 / 1 NR / 1 B |
| ronda6 | 78 / 3 B | 76 / **2 FAIL** / 3 B | **80** / 0 / 3 B | 78 / 2 FAIL (las 2 negativas nuevas) / 3 B | **80** / 0 / 3 B |
| ronda7 | 111 / 1 B | 109 / **2 FAIL** / 1 B | **113** / 0 / 1 B | 111 / 2 FAIL (negativas nuevas) / 1 B | **113** / 0 / 1 B |
| ronda8 | 288 / 1 B / 3 NA / 1 AUSENTE | 287 / **1 FAIL** / 1 B / 3 NA / 1 AUS | **289** / 0 / 1 B / 3 NA / 1 AUS | 288 / 1 FAIL (negativa nueva) / 1 B / 3 NA / 1 AUS | **289** / 0 / 1 B / 3 NA / 1 AUS |
| ronda9 | 55 | 53 / **2 FAIL** | **56** / 0 | 55 / 1 FAIL (negativa nueva) | **56** / 0 |
| ronda10 | 71 | 71 | — | — | 71 |
| ronda11 | 65 | 65 | — | — | 65 |
| ronda12 | 159 / 1 NA | 158 / **1 FAIL** / 1 NA | **159** / 0 / 1 NA | 158 / 1 FAIL (B.3 con la clave nueva `conserva`: la base da «compatible») / 1 NA | **159** / 0 / 1 NA |
| ronda13 | 139 / 1 NR | 139 / 1 NR | — | — | 139 / 1 NR |
| ronda14 | 393 / 1 NA | 527 / 0 / 1 NA | **531** / 0 / 1 NA | `ronda14_antes`: 435 / 92 FAIL / 1 NA (con AUD10A de 25) | **532** / 0 / 1 NA (con A5g); `ronda14_antes`: 435 / 97 FAIL / 1 NA |
| pytest | 93 + 1 omitida | 93 + 1 omitida (331 s) | — | — | 93 + 1 omitida (281 s) |

(PASS / FAIL / NOT_RUN / BLOCKED / NO_APLICA / AUSENTE; «—» = no se volvió a correr en esa pasada porque ni la suite ni la app
cambiaron. La tercera pasada repite TODO sobre el HTML final, después de R21-NEW-06; es la que vale para el estado final.)

**Los 8 FAIL de la primera pasada** (fuera de C01/C02) eran controles positivos cuyo dato de prueba era el defecto que el auditor
marcó: una oferta sin tamaño que heredaba el envase revisado (R21-AUD-03: ETQ-R9 «control» y «caso 10b», ALE-R6 R5-05, ALE-R7
R6-04, ALI-R8 R7-03 memoria) y la primera entrada «Tomate…» del catálogo, que es pasta en conserva (R21-AUD-02: ALE-R6 R5-05 tomate,
ALE-R7 R6-03, ETQ-R12 B.3). Se reprodujeron en la base y en la final con sondas (`reproduccion/sondas/hist_*.js`, salidas
`reproduccion/salidas/hist_*`). No son regresiones de la app: son la consecuencia buscada de R21-AUD-02 y 03. El cambio de cada
prueba, uno por uno, y por qué no rebaja nada, está en `CAMBIOS_PRUEBAS_HISTORICAS.md` (sección «Regresión final») y en
`cambios_pruebas_historicas_cierre.diff`. La columna de la base confirma la lectura: con las pruebas corregidas, los controles pasan
también en `3c5274c` y solo fallan las negativas nuevas, que muestran el defecto original.

**Ninguna prueba histórica se perdió**: cada suite tiene en la final al menos tantas comprobaciones PASS como en la auditoría 9, y
las que cambiaron suman una negativa nueva cada una.

#### 17.4.3 Pruebas sin limpiezas artificiales de memoria (R21-AUD-17)

Qué se probó: si alguna prueba pasa SOLO porque vacía a mano las memorias de la app antes de mirar. Si fuera así, la memoria de la
app guardaría un resultado viejo que la persona sí vería, y la prueba lo ocultaría. Eso lo prohíbe el mandato en R21-AUD-17: «limpiar
memorias para evitar la condición».

Método:
1. Una copia aparte del repositorio (git worktree en el commit `aafe390`, HTML `a0b37a5e…` idéntico al final; `cmp` lo confirma).
2. En las pruebas de esa copia, y solo ahí, cada limpieza manual de memoria se reemplazó por `void 0` (no hace nada):
   249 `COMPRA_MEMO = null`, 134 `SEG_MEMO.clear()` y 7 `ASIG_MEMO = null`, en 78 archivos (lista en
   `limpiezas_memoria/archivos.txt`, diff completo en `limpiezas_memoria/neutralizacion.diff`). La app no se tocó: sus propias
   limpiezas (al guardar, al cambiar de cuenta) siguen funcionando.
3. Se corrieron todas las suites del navegador (matriz y ronda3–ronda14) sobre esa copia. pytest no tiene limpiezas de memoria.
4. Se compara, comprobación por comprobación, con la tercera pasada normal (`regresion_final/tercera_pasada/`).

Resultado (2026-12-30 04:17:02 → 04:36:25, 1.162 s, 3 suites en paralelo; `limpiezas_memoria/resultados/`): las 1.794
comprobaciones de las 13 suites dan **la misma clase** que en la tercera pasada normal, una por una: 0 distintas, 0 que falten, 0
nuevas (`limpiezas_memoria/comparacion_normal_vs_sin_limpiezas.txt`, hecho con `herramientas/compara_pasadas.mjs`). Totales: PASS
1.765 · FAIL 2 (C01, C02) · NOT_RUN 12 · BLOCKED 9 · NO_APLICA 5 · AUSENTE 1, iguales a la normal.

Conclusión: ninguna prueba de la regresión pasa gracias a una limpieza manual de memoria. Las limpiezas que tienen las pruebas son
redundantes con las que hace la app al guardar. Lo que esto NO prueba: no recorre combinaciones que ninguna prueba ejecuta; para
eso están las comparaciones con un cálculo sin memoria de AUD10I (18a–18n).

Quedan 46 apariciones de esas tres limpiezas en 21 archivos que las suites NO ejecutan (ningún ejecutor de suites los carga; se
comprobó con `grep`): 7 diffs o parches de documentación, 2 herramientas en Python (`mutantes.py`, `sin_memorias.py` de la
auditoría 9) y 12 sondas de evidencia que se corren aparte con `sonda.sh`. No se tocaron.

La comprobación se corrió sobre las pruebas de `aafe390`. Las tres comprobaciones agregadas después en AUD10H (17i-ganaA, 17i-ganaB y
17j, por M47b) no tienen ninguna limpieza manual de memoria.

Archivos: `qa/fase3/regresion_r14/auditoria_10/limpiezas_memoria/` (LEEME, lista, diff, resultados crudos y comparación).


### 17.5 Mutantes (Bloque D del mandato, primera parte)

Detalle completo en `qa/fase3/regresion_r14/auditoria_10/mutacion/LEEME.md`; resultados crudos en `mutacion/resultado_*.txt` y
`mutacion/salidas/`. Cada mutante es un cambio de texto del HTML final que deshace UNA corrección. Se corre el grupo de pruebas que
la protege; «DETECTADO» = al menos una verificación de COMPORTAMIENTO falla (nunca una búsqueda de texto en el código).

| Corrida | Mutantes | DETECTADO | SOBREVIVE | ERROR_EJECUCION | NO_APLICA |
|---|---|---|---|---|---|
| Esta ronda, primera corrida (antes de A1g, 17g/17h y 18n; HTML intermedio) | 46 | 39 | 7 | 0 | 0 |
| Esta ronda, final sobre `840442c9…` (M94c y M95c en su grupo correcto) | 47 | 43 | 4 | 0 | 0 |
| **Esta ronda, definitiva sobre `a0b37a5e…`** (incluye M96–M96e de R21-NEW-06) | **53** | **49** | **4** | 0 | 0 |
| M47b (auditoría 9) agregado a esta ronda con el grupo AUD10H-R14, corrido aparte (2 corridas) | 1 | 1 | 0 | 0 | 0 |
| Históricos de la auditoría 6 sobre `840442c9…` / sobre `a0b37a5e…` | 17 | 8 / 8 | 2 / 2 | 0 | 7 |
| Históricos de la auditoría 7, ídem | 13 | 8 / 8 | 0 / 0 | 0 | 5 |
| Históricos de la auditoría 9, ídem | 52 | 37 / **36** | 4 / **5** | 0 | 11 |

Comparación con la línea base del mandato (auditoría 9: 49/52 detectados): los 52 mutantes de entonces, corridos de nuevo contra el
HTML final `a0b37a5e…`, dan 36 DETECTADO, 5 SOBREVIVE y 11 NO_APLICA (el texto que mutaban ya no existe porque esta ronda
reescribió esa función; se portaron como «v2» los que corresponde, ver `CAMBIOS_PRUEBAS_HISTORICAS.md`, bloque G). Sobre
`840442c9…` dieron 37/4/11; la diferencia es M47b, explicada abajo. La corrida histórica usa solo el grupo ORIGINAL de cada mutante,
sin cambiarlo: por eso M32a, M33a, M47a, M47b, M54 (auditoría 9) y M04, M15 (auditoría 6) siguen ahí como SOBREVIVE, aunque varios
los detectan las pruebas nuevas de esta ronda (abajo).

**Mutantes no detectados y su explicación** (ninguno sin explicar):

| Mutante | Qué deshace | Por qué sobrevive | Clasificación |
|---|---|---|---|
| M33a `reglaRedundante` (aud. 9) | La regla «choclo cremoso» → «choclo estilo cremoso» | Una regla posterior de la misma lista ya separa «cremoso» del alimento en cualquier frase con «choclo». Diferencial de 450 veredictos (frases, mayúsculas, tildes, plurales, sinónimos, negaciones, varias restricciones): 0 diferencias (`reproduccion/sondas/m33a.js`) | Equivalente por dominio |
| M91a `compraSinDia` | El día civil de hoy en la clave de la compra (queda el lunes de la semana mirada) | Los vencimientos se comparan con la fecha de CADA comida; el total no tiene precios por día. Si la semana mirada sigue a hoy, el lunes cambia igual (`mutacion/sondas/m91a_*`) | Equivalente con el motor actual |
| M94b `firmaSinCuenta` | La cuenta en la firma de Explorar | `vaciaMemoriasTexto()` en `cambiaDueno` ya vacía Explorar al cambiar de cuenta. El mutante doble M94c (sin la cuenta y sin el vaciado) sí se detecta (AUD10I.18m) | Defensa redundante |
| M44v2 `sinDisputa` (aud. 9, portado) | `disputaLoteG` | La función quedó sin llamadas desde R21-AUD-06 (código muerto) | Equivalente; deuda: borrarla en una limpieza |
| M47b `nuloEsCambio` (aud. 9, histórico) | Un campo ausente y uno en `null` vuelven a ser «distintos» en la unión de tres vías | **No es equivalente**: pierde sin aviso el vencimiento que puso el otro equipo. AUD9B.11e lo detecta solo si gana A el desempate de sellos iguales, que usa el identificador de equipo, aleatorio (corridas: detectado, detectado, sobrevive; repetición controlada con el mismo HTML mutado: FAIL, PASS, PASS) | Se agregaron AUD10H.17i-ganaA/ganaB (desempate fijado en los dos sentidos) y 17j (unión directa en los dos órdenes): detectado en 2 de 2 corridas. AUD9B.11e no se cambió |
| M54 `revalidaPierdeSinPrecio` (aud. 9, histórico) | El «sin precio» guardado al revalidar | `textoResumenPlan` recalcula «sin precio» en vivo desde R20-AUD-17; el dato guardado solo se usa si ese recálculo lanza un error. Ya sobrevivía con el HTML y las pruebas de 3c5274c | Equivalente en uso normal; riesgo S-R21-01 |

Los que sobrevivían en la auditoría 9 y ahora se detectan: M32a (AUD10H.17a), M47a (AUD10H.17g y 17h, con un lote que ya trae
historial; con la entrada del auditor, 100 → 80 y 20 consumidos, el mutante da el mismo 60/60 porque la cantidad se recalcula desde
los consumos), M04 (AUD10A.A1d) y M15 (AUD10I.18f). M47b se detecta ahora siempre con AUD10H.17i/17j (arriba).

También varió, sin cambiar su clasificación, M43: detectado en las dos corridas, antes por AUD9B.11a, 11b y 11d y ahora por 11b y
11d. AUD9B.11a depende del mismo desempate al azar (lo dice su propio comentario); 11b y 11d unen en los dos órdenes.

**Variación entre corridas, solo con el mutante puesto:** M83 hizo fallar AUD10.B6i en la primera corrida y no en la final; M89 hizo
fallar AUD10F.12e en la primera y no en la final. Lo que esos mutantes rompen es justamente la independencia del orden (M83 pierde
una base; M89 suelta la marca sin la ficha), así que con dos equipos reales el resultado del mutante depende de qué copia llega
primero, y ese orden lo decide el arnés. Los dos se detectan en las dos corridas por otras pruebas (M83: B6b, B6c, B6k; M89: 12a,
12b, 12c, 13a, 13b). Sin mutante, B6i y 12e pasan en todas las corridas registradas (primera y segunda pasada de la regresión, y
las corridas de bloque).


### 17.6 Regresiones propias, sospechas y casos no reproducidos (Bloque E del mandato)

**Regresiones o defectos propios (IDs R21-NEW), todos con entrada, solución y prueba negativa:**

| ID | Tipo | Entrada | Observado | Solución | Prueba negativa | Commit |
|---|---|---|---|---|---|---|
| R21-NEW-01 | Regresión propia (bloque A, antes del commit) | La ficha propia de un alimento (sin oferta) con su envase revisado | La primera versión de R21-AUD-03 también le quitaba la presentación a la ficha propia: AUD6C pasó a FAIL | El motor distingue la ficha propia (conserva su presentación) de una oferta que no publica tamaño | AUD6C.C1/C1c/C3b (históricas) y AUD10A.A3 | `ef51f86` |
| R21-NEW-02 | Regresión propia (bloque B) | Lote con la disputa cerrada y el saldo confirmado | La despensa decía «cantidad por revisar; no se usa como disponible» | El texto lee el estado real de la disputa | AUD10B.10c y la despensa en AUD10B | `82d2602` |
| R21-NEW-03 | Defecto ANTERIOR a esta ronda, encontrado al construir AUD10H | Alergia o exclusión a «maíz» y una receta con «choclo» (también frutilla/fresa, palta/aguacate, cerdo/chancho, maní/cacahuate, soya/soja, sésamo/ajonjolí…) | 3c5274c: la receta quedaba compatible | `MISMO_ALIMENTO` y `DERIVADO_ALIMENTO`; `palAlergia`, `palExcluye` y `conocidaR` usan los sinónimos | AUD10H.17b y 17d: FAIL en 3c5274c → PASS | `a02e4ba` |
| R21-NEW-04 | Regresión propia de las pruebas (pytest no se corrió tras el bloque A) | `pytest tests/` | 5 pruebas dejaron de correr o de pasar: el bloque del motor superó el máximo de un argumento de Linux; dos recetas de prueba vacías ya no son compatibles (R21-AUD-05); `nutDato` fuera del bloque | Código por la entrada estándar; se exige el motivo «receta vacía»; se agrega la línea de la app | pytest 93 + 1 omitida (= línea base) | `879fe71` |
| R21-NEW-06 | **P0.** Corrección incompleta propia de R21-AUD-05, hallada al revisar el motor en el cierre | Alergia a la leche; receta con solo zanahoria declarada y el paso «Cocina sin tapa y agrega 100 ml de leche» (también «No agregues sal, agrega leche», «Sirve sin hielo, con queso rallado», «Forma 12 galletas y agrega queso», «Revuelve sin parar agregando la leche», «No uses leche entera, usa leche descremada») | `840442c9…`: compatible, sin motivos. La negación (o la «forma») valía para todo lo que seguía en el segmento, que solo se cortaba en punto, punto y coma, dos puntos o «pero / luego / después»; y de cada palabra se miraba solo su primera aparición | `negacionAlcanza`: la negación alcanza solo hasta el fin de su frase (coma, paréntesis, «y», «e», «con», «sino», «mientras», «cuando»), solo hasta 3 palabras y no más allá de un gerundio que abre otra acción ni de «por»; `FORMA_OBJETO`: la forma solo cubre su objeto (y su lista de formas entre paréntesis); `todasPalabraPaso`: todas las apariciones. Mismos 20.280 veredictos en el recetario que antes de la corrección | AUD10.A5g (17 negativas, 13 controles, ruta al plan): 3c5274c FAIL, `840442c9…` FAIL, final PASS; mutantes M96, M96a–e detectados | `aafe390` |
| R21-NEW-05 | Regresión propia de rendimiento (medida) | Explorar en frío y semana de 7 integrantes | Con R21-AUD-05, p50 1.799 → 2.925 ms y 7.401 → 10.891 ms | Memorias de lectura de textos acotadas, por texto exacto, vaciadas al cambiar de cuenta; misma huella del veredicto en 5 hogares × 1.560 recetas | AUD10I.18k, 18l, 18m, 18n-AB/BA (memoria) y la medición 17.7 | `d27a09c` |

Historial de fallos que NO eran regresiones de la app: los 8 FAIL de la primera pasada de la regresión final (17.4.2), y la primera
versión de AUD10F.12e en la rama (`reproduccion/dbg12e_*`), que llevó a la ficha causal de R21-AUD-12.

**Sospechas aún no reproducidas** (no son defectos confirmados ni casos aprobados):

| ID | Sospecha | Por qué no está confirmada | Plan de investigación |
|---|---|---|---|
| S-R21-01 | Si el recálculo en vivo de «sin precio» lanza un error, el resumen del plan usaría el dato guardado (M54) | No se encontró una entrada real que haga fallar el recálculo | Inyectar un error en `textoResumenPlan` y ver qué muestra el resumen; si muestra un total como definitivo, es P1 |
| S-R21-02 | Lectura de los pasos: (a) un alimento nombrado con una palabra que el vocabulario de la app no conoce no se detecta; (b) una frase con una negación lejana o sin separadores («sin tapa agrega leche», sin «y» ni coma) depende del límite de 3 palabras | La lectura no depende de un verbo (cualquier alimento nombrado cuenta, salvo una negación cercana de su frase); R21-NEW-06 mostró que el alcance de la negación era la parte frágil. Se probaron 30 frases escritas a mano (A5g: 17 negativas y 13 controles) y las 1.560 recetas, no un corpus de recetas escritas por personas | Corpus de pasos escritos por personas (sintéticos) con alérgenos después de negaciones, formas y texturas; cada receta que quede compatible se revisa a mano |
| S-R21-03 | Una prueba antigua cuyo NEGATIVO de tienda use una oferta sin tamaño puede pasar por la razón equivocada (tamaño desconocido) aunque la regla que dice probar se rompa | Se corrigieron las tocadas en 17.4.2; no se revisaron una por una todas las ofertas sin tamaño de ronda3–ronda14 | Listar las ofertas de prueba sin `tam` y correr cada negativo con la oferta del tamaño revisado |

**Casos del mandato no reproducidos en 3c5274c** (quedan como controles; no se marcan como corregidos por eso): están en la fila
«Observado en 3c5274c» de cada ficha (17.2). Los principales: R21-AUD-01 otras trazas, ingrediente nuevo, contradicción explícita,
otra marca, otra variante y «sin gluten» nuevo; R21-AUD-02 ensalada preparada, con aderezo, con aditivos y marinadas; R21-AUD-03
1.500 g sin revisión e importada sin procedencia; R21-AUD-11 alergia nueva y cambio de cuenta; R21-AUD-12 12b y 12f; R21-AUD-13 13d
y 13e; R21-AUD-14 14f–14h; R21-AUD-15 la ruta normal 15a, 15b, 15c, 15e; R21-AUD-16 16c, 16d, 16f.

### 17.7 Tamaño, SHA-256 y rendimiento (Bloque D del mandato, segunda parte)

**Tamaño y SHA-256** (base `3c5274c` frente a la final; `sha256sum` y `stat`):

| Archivo | Base: bytes · SHA-256 | Final: bytes · SHA-256 | ¿Cambia? |
|---|---|---|---|
| `app/Mi alimentacion v1.4.html` | 1.178.996 · `13e8e3a2be71…` | **1.278.294** · `a0b37a5e8daf…` | sí (+99.298 bytes; `git diff --stat 3c5274c` → 1.024 líneas agregadas, 251 quitadas) |
| `app/datos/catalogo.json` | 4.516.202 · `9388094d3703…` | igual | no |
| `app/datos/incrustados.js` | 1.336.030 · `52e9921b5646…` | igual | no |
| `app/datos/supermercados.json` | 8.900.513 · `0b016e84e264…` | igual | no |
| `app/datos/recetas_fotos.json` | 313.650 · `34a3d50d3694…` | igual | no |
| `app/datos/precios_alimento.json`, `odepa.json`, `fotos_piloto.json` | 81.317 / 26.210 / 832 | iguales | no |
| `app/sw.js` | 9.014 · `d1b701eb8907…` | igual | no (sin cambios del service worker) |
| `app/integridad.json` | 478 · `361dca3b630a…` | igual | no |
| `app/index.html`, `manifest.webmanifest`, `fotos-revisar.html`, `prueba-fotos.html`, iconos | — | iguales | no |
| `worker/*.js` (8 archivos) | — | iguales | no |

El HTML queda en el **61,0 %** del máximo de 2 MiB (818.858 bytes libres; antes 56,2 % y 918.156 libres). No se minificó, no se
duplicó ningún motor y no se separaron módulos: todo el aumento es lógica del motor común y sus comentarios. `node
scripts/integridad.mjs --verificar` → `"ok": true` en cada commit (catálogo, datos incrustados, recetario y fotos intactos). Como
`sw.js` y los módulos no cambian, no hay migración nueva ni cambio de caché; la carga sin internet y las versiones antiguas se
siguen probando en SW-R7, VER-R12 e INT-R8 (tercera pasada: PASS, con sus NO_APLICA de siempre).

**Tamaño transferido estimado** (compresión local con `zlib` de Node: gzip nivel 9 y brotli por omisión; Cloudflare comprime con
sus propios niveles, así que es una estimación, no una medición de red; salida en `rendimiento/tam_transferido.txt`):

| Archivo o conjunto | Base: bytes · gzip · brotli | Final: bytes · gzip · brotli |
|---|---|---|
| HTML | 1.178.996 · 385.055 · 300.358 | 1.278.294 · 419.110 · 326.256 |
| `datos/incrustados.js` | 1.336.030 · 118.251 · 85.523 | igual |
| Arranque (index, HTML, incrustados.js, manifest, 2 iconos, sw.js) | 2.542.823 · 524.960 · 406.885 | 2.642.121 · 559.015 · 432.783 |

Lo que la app pide al usarse (recetario, precios, supermercados, nutrientes) no cambia. Service worker: `sw.js` no cambia (caché
`ma-2026-12-30-r12`) y el HTML conserva `VERSION_APP = "2026-12-30-r12"`. Con internet el HTML se pide primero a la red, así que
el nuevo reemplaza al anterior en la misma caché. Esta ronda no hizo una prueba nueva de actualización: la cubren las suites de
siempre (SW-R7, VER-R12, INT-R8), que pasan en la tercera pasada con sus NO_APLICA de siempre. Que el HTML cambie y la versión no,
significa que una pestaña antigua y una nueva se ven como la misma versión. Ya pasaba desde la 12.ª ronda (`f39e2b0`); queda anotado
como riesgo para cuando se publique (17.12).

**Rendimiento** (R21-AUD-18 y R21-NEW-05). Sonda de medición PX10 (`rendimiento/sonda_r21.mjs`), Chromium sin pantalla del
contenedor de pruebas, recetario de 1.560 recetas, hogar de 4 personas con restricciones para Explorar y de 1, 4 y 7 para la semana.
Base `3c5274c` y final `a0b37a5e…` **alternadas** en el mismo contenedor (base_1, final_1, base_2 …), 5 corridas de cada una;
2026-12-30 04:36:25 → 04:44:21; `rendimiento/corrida2_final/` (`resumen.txt` y los 10 resultados crudos). p50 = mediana; p95 por
rango más cercano. Milisegundos.

| Medida | Base p50 · p95 | Final p50 · p95 | Cambio del p50 |
|---|---|---|---|
| Abrir la app hasta que queda lista | 287 · 312 | 295 · 339 | +8 ms (+3 %) |
| Explorar en frío | 1.592 · 1.617 | 1.344 · 1.382 | −16 % |
| Explorar repetido sin cambios | 2 · 3 | 1 · 2 | = |
| **Explorar tras un guardado que NO lo afecta** (R21-AUD-18) | **1.411 · 2.071** | **8 · 9** | **−99 %** (ya no recalcula) |
| Explorar tras un guardado que SÍ lo afecta (alergias) | 1.566 · 2.220 | 987 · 1.589 | −37 % (recalcula, como debe) |
| Vista completa de Explorar tras esos guardados | 1.423 · 2.049 | 11 · 18 | −99 % |
| Semana, 1 integrante | 3.263 · 5.189 | 3.098 · 3.464 | −5 % |
| Semana, 4 integrantes | 5.561 · 5.758 | 4.510 · 4.834 | −19 % |
| Semana, 7 integrantes | 6.111 · 6.687 | 5.159 · 5.995 | −16 % |

Perfil de CPU de `compatibilidad()` sobre todas las recetas del hogar con la memoria de seguridad vacía (PF10, 2 corridas de cada
una, `rendimiento/perfil/corrida2_final/`): base 2.707 y 2.534 ms, final 2.217 y 2.507 ms. Memoria del montón de JavaScript (PM10,
`rendimiento/memoria_corrida2_final/`): después de Explorar, base 42,7 y 42,6 MB, final 47,5 y 47,1 MB; al final, después de
guardados y semanas, base 43,1 y 43,1 MB, final 48,4 y 48,4 MB. **La final usa unos 5 MB más (+12 %)**: son las memorias de lectura
de textos de R21-NEW-05, acotadas y vaciadas al cambiar de cuenta. Es el precio de la mejora de tiempo; queda como riesgo para
teléfonos con poca memoria (17.12).

Cómo leer estas cifras, sin exagerarlas:
- Son de un contenedor Linux sin pantalla, no de un teléfono. En teléfonos de gama media se espera que todo tarde varias veces más;
  **no se midió en ningún teléfono** (NOT_RUN, Bloque F).
- La comparación vale solo dentro de la misma corrida alternada. Entre corridas cambia la máquina: la base dio 1.799 ms en frío
  en la corrida 1 (2026-12-29) y 1.592 ms en esta.
- La corrida 1 (`rendimiento/corrida1_R21-18_antes_de_NEW-05/`, sobre una versión intermedia) mostró la regresión R21-NEW-05 (Explorar
  en frío 1.799 → 2.925 ms, semana de 7 7.401 → 10.891 ms). En esta corrida, sobre el HTML final, ya no aparece: todo es igual o
  más rápido que la base, salvo abrir la app (+8 ms, dentro del ruido: el p95 de la base es 312).
- Un descuido mío en el orden: la primera corrida de la base (base_1, 04:36:25 → 04:37:20) coincidió 32 s con el final de una
  corrida de AUD10H. Sus valores no se apartan de las otras cuatro, y sin ella los p50 de la base casi no cambian (Explorar en frío
  1.474, tras guardado irrelevante 1.441, semana de 7 6.111). La conclusión es la misma.
- `dcl_ms`, `load_ms` y la memoria de PX10 salen `null` en las dos versiones: el navegador del arnés no entrega esas entradas a la
  sonda. La memoria se midió aparte con PM10. Las «tareas largas» que registra PX10 (máximo 53 s en la base y 34 s en la final) son
  la propia sonda, que corre todas las mediciones en un único bloque; no son algo que la persona viva así. No se usan como medida.
- Que Explorar sea correcto con la memoria, y no solo rápido, lo prueban AUD10I.18a–18n: cada resultado se compara con un cálculo
  sin memoria, y un cambio que sí afecta (alergia del titular o de un integrante, equipamiento, vocabulario, respaldo importado,
  sincronización, cambio de cuenta, pasos o nombres editados en el mismo objeto) cambia el resultado de inmediato.

### 17.8 Matriz transversal (§12 del mandato)

La matriz se generó con `herramientas/matriz_transversal.mjs` sobre los resultados FINALES (la tercera pasada, completa, sobre el
HTML `a0b37a5e…`): `qa/fase3/regresion_r14/auditoria_10/MATRIZ_TRANSVERSAL.md`. Cada fila
cuenta las comprobaciones ejecutadas cuyo NOMBRE trata esa dimensión. Es una búsqueda por texto: dice que existen pruebas del tema,
no que cada combinación de la matriz cruzada esté probada. Lo que no se ejecutó en ningún lado queda NOT_RUN.

Resultado (44 filas, 1.794 comprobaciones de 13 archivos de resultados):
- las 44 dimensiones de §12 tienen al menos una comprobación ejecutada que pasa;
- **ningún FAIL fuera de C01/C02**: la única fila con FAIL («7 Fechas: enero/febrero; semana que cruza diciembre/enero») lo toma de
  la matriz, cuyos únicos FAIL son C01 y C02 (calendario 2027 del PR #5, que no se integra);
- filas con un NOT_RUN entre sus comprobaciones: hogar mixto con menor, preparaciones y comidas guardadas, semana sin presión de
  precio, menú barato y estado persistido. Esos NOT_RUN son de la matriz (C03, C04, T01–T03) y de HOG-R4 / INV-R4 / CAL-R4, y quedan
  como NOT_RUN;
- la columna «hueco» marca el Mes del calendario 2027 (C01/C02) y la instalación en Safari/teléfonos;
- lo que ninguna fila puede cubrir (Safari, teléfonos, lectores de pantalla, D1 real, revisión competente) queda NOT_RUN (17.9).

### 17.9 Validaciones externas (Bloque F del mandato)

Ninguna se ejecutó: no hay en este entorno Safari/WebKit real, teléfonos físicos, lectores de pantalla, D1 real ni una persona
competente en política nutricional y de alérgenos. Ninguna se cuenta como PASS. Chromium no sustituye Safari y SQLite no sustituye D1.

| Validación | Estado | Qué falta | Guion |
|---|---|---|---|
| Safari / WebKit real (macOS e iPhone) | NOT_RUN | Un equipo Apple | `GUION_VALIDACION_MANUAL.md` |
| iPhone físico | NOT_RUN | El teléfono | ídem |
| Android físico de gama baja | NOT_RUN | El teléfono; también para medir rendimiento (17.7) | ídem |
| VoiceOver | NOT_RUN | iPhone o Mac | ídem |
| TalkBack | NOT_RUN | Android | ídem |
| NVDA | NOT_RUN | Windows | ídem |
| D1 real de Cloudflare (R21-AUD-12, 13, 14 y sincronización) | NOT_RUN | Un entorno de prueba aislado en Cloudflare: requiere autorización del propietario (servicio externo) | ídem |
| Accesibilidad completa (zoom real, teclado físico, contraste en pantalla real) | BLOCKED en las suites (A11Y-R6, A11Y-R8, SIM-R7 K, matriz C06) | Navegador con ventana y personas usuarias | ídem |
| Revisión competente de la política nutricional y de alérgenos (códigos de tienda, «aceite» a secas, trazas, frescos) | NOT_RUN | Nutricionista o persona competente | ídem |

`qa/fase3/regresion_r14/auditoria_10/GUION_VALIDACION_MANUAL.md` tiene, para cada una, las entradas (datos sintéticos), las acciones
y el resultado esperado.

### 17.10 Conteo por estado (Bloque G del mandato)

Suites del navegador sobre el HTML final (tercera pasada, `regresion_final/conteos_tercera_pasada.txt`; sin `ronda14_antes`):

| Estado | Cantidad | Detalle |
|---|---|---|
| PASS | 1.765 | matriz 26, ronda3 100, ronda4 82, ronda5 53, ronda6 80, ronda7 113, ronda8 289, ronda9 56, ronda10 71, ronda11 65, ronda12 159, ronda13 139, ronda14 532 |
| FAIL | 2 | C01 y C02 de la matriz (calendario 2027 del PR #5; no se integra, no se tocan) |
| NOT_RUN | 12 | matriz C03, C04, T01–T03; ronda3 D1 real; ronda4 HOG-R4, SYNC-R4, INV-R4, CAL-R4; ronda5 SYNC-R5; ronda13 PRO-R13 (D1 real) |
| BLOCKED | 9 | matriz C06; A11Y de ronda3, 4, 5 y 6 (3), SIM-R7 K, A11Y-R8 (lectores de pantalla, Safari, zoom real, teléfonos) |
| NO_APLICA | 5 | ronda8 ESQ-R8 G, PROP-R8, REC-R8 recorrido 7; ronda12 VER-R12 H; ronda14 AUD2.4g (D14-02) |
| AUSENTE | 1 | ronda8 REC-R8 recorrido 1 «registra ingresos»: la app no tiene registro de ingresos y no se agrega (sería funcionalidad nueva) |

pytest: 93 passed + 1 skipped (281 s). Todos los NO_APLICA y AUSENTE ya existían en la auditoría 9; ninguno se creó en esta ronda.

**Con las pruebas finales** (las 3 comprobaciones de M47b agregadas en `a0c8165`; la app no cambió), `ronda14` se volvió a correr
entera sobre la final y sobre la base (`regresion_final/ronda14_pruebas_finales/`, 2026-12-30 04:47:00 → 04:59:54): final 536
comprobaciones, **PASS 535 · NO_APLICA 1**; base 536, PASS 438 · FAIL 97 · NO_APLICA 1. Frente a la tercera pasada: 533 iguales, 0
distintas, 3 nuevas (pasan en las dos). **Totales de las suites del navegador sobre el HTML final con las pruebas finales: PASS 1.768 ·
FAIL 2 · NOT_RUN 12 · BLOCKED 9 · NO_APLICA 5 · AUSENTE 1** (1.797 comprobaciones; la matriz transversal de 17.8 se generó sobre la
tercera pasada y no incluye esas 3).

Por hallazgo (17.1), de R21-AUD-01 a 16: 15 CERRADO CON EVIDENCIA (con partes PENDIENTE EXTERNO en 02, 12, 13 y 14) y 1 PARCIAL
(06); R21-AUD-17 y 18: 2 CERRADO CON EVIDENCIA (18 con la medición en teléfonos PENDIENTE EXTERNO). En total: **17 CERRADO CON EVIDENCIA
y 1 PARCIAL (R21-AUD-06)**; 0 ABIERTO; 0 NO REPRODUCIDO como un todo (los casos puntuales no reproducidos están en cada ficha).

Pruebas finales sobre la base `3c5274c` (`ronda14_antes`): 435 PASS, 97 FAIL, 1 NO_APLICA. De las 97 FAIL, 94 son comprobaciones
de los grupos AUD10 (en la base pasan 45 de 139: AUD10A 3/30, B 5/18, C 3/6, D 2/11, E 5/14, F 8/19, G 9/15, H 8/10, I 2/16; en la
final 139/139) y 3 son pruebas históricas cuya expectativa cambió por una regla del mandato (INV-R14 B.12 por R21-AUD-07; AUD9B.10c
y 10f por R21-AUD-06; cada cambio justificado en `CAMBIOS_PRUEBAS_HISTORICAS.md`). Las 45 de AUD10 que pasan en la base son los
controles positivos y los casos del mandato no reproducidos.

Ningún ID se declara cerrado si su prueba solo cubre una parte: R21-AUD-06 queda PARCIAL por «anular consumo» (NOT_RUN), y las
partes que dependen de D1 real, Safari o teléfonos quedan PENDIENTE EXTERNO dentro de la ficha.

### 17.11 Decisiones pendientes del propietario (Bloque H del mandato)

No se tomó ninguna decisión clínica, no se activó ningún protocolo y no se cambió ninguna política para conseguir más menús baratos.

| ID | Decisión | Qué hace hoy la app (lo más seguro) | Hallazgo |
|---|---|---|---|
| D-R21-01 | ¿«aceite» a secas, sin tipo, debe dejar sin confirmar una receta propia para alergias al maní o a la soya? | Sí: queda «sin confirmar» con el motivo ««aceite» no dice de qué es» | R21-AUD-04 |
| D-R21-02 | ¿Corregir las 14 recetas del recetario (24 veredictos receta × restricción) cuyos pasos agregan algo que su lista no tiene? | No se reescribió ninguna (el mandato prohíbe tocar el recetario sin justificación validada); quedan «sin confirmar» para las alergias afectadas | R21-AUD-05 |
| D-R21-03 | ¿Agregar una acción «anular consumo» para un consumo de lote? | No existe; crearla es funcionalidad nueva | R21-AUD-06 |
| D-R21-04 | Con dos bases elegidas distintas para el mismo lote, ¿gana la menor? | Gana la menor («menor gana»): nunca se acredita más de lo que una base respalda | R21-AUD-06 |
| D-R21-05 | ¿Una porción N3 cuenta como ración consumida? | Se mantiene la regla vigente (INV-R14 B.11) | R21-AUD-07 |
| D-R21-06 | ¿El ajuste del titular debe pasar al resto del hogar? | No pasa, como pide el mandato (D-AUD9-1 resuelta así) | R21-AUD-11 |
| D-R21-07 | Probar en D1 real de Cloudflare y en teléfonos | Pendiente: requiere autorización (servicio externo, equipos) | 17.9 |

Siguen vigentes las decisiones anteriores registradas en `docs/DECISIONS.md` (por ejemplo D14-02, exclusión «leche» con «Queso», que
mantiene el NO_APLICA de AUD2.4g).

### 17.12 Riesgos pendientes

- **No se declara la aplicación lista para publicar.** Faltan la auditoría independiente y todas las validaciones de 17.9.
- La seguridad alimentaria depende del vocabulario de la app. Lo desconocido queda «sin confirmar» (lado seguro), pero un alimento
  nombrado en un paso con una palabra que la app no conoce no se detecta, y el alcance de una negación en los pasos se decide con
  reglas de frase (R21-NEW-06), probadas con 30 frases escritas a mano y el recetario, no con recetas escritas por personas
  (S-R21-02).
- La procedencia de un producto solo se compara cuando la oferta la publica (R21-AUD-01).
- Los códigos de tienda (GS1, PLU, internos) siguen una política propia documentada, sin revisión competente (R21-AUD-02).
- Las 14 recetas del recetario (24 veredictos) con pasos que agregan algo que su lista no tiene quedan «sin confirmar» para las alergias afectadas
  hasta que el propietario decida (D-R21-02).
- `disputaLoteG` es código muerto (M44v2); borrarlo es una limpieza pendiente.
- La sincronización y las intenciones de borrado se probaron con el servidor del repositorio sobre SQLite, no con D1.
- El rendimiento se midió en un contenedor Linux con Chromium, no en teléfonos (17.7). La final usa unos 5 MB más de memoria
  (+12 %, memorias de lectura de textos); en un teléfono con poca memoria podría notarse.
- Algunas pruebas antiguas de dos equipos no fijan quién gana el desempate de sellos iguales (decide un identificador aleatorio).
  Para los mutantes conocidos hay siempre otra prueba que los detecta (M47b con AUD10H.17i/17j; M43, M83 y M89 con otras); un
  mutante nuevo de ese tipo podría detectarse solo a veces. No se cambiaron las pruebas antiguas.
- El HTML cambió y su `VERSION_APP` («2026-12-30-r12») y la caché del service worker no: una pestaña abierta con el HTML anterior y
  otra con el nuevo se ven como la misma versión. Ya pasaba desde la 12.ª ronda: la versión se cambió por última vez en `f39e2b0` y
  ni la 13.ª, ni la 14.ª, ni las auditorías la cambiaron. Antes de cualquier publicación hay que subirla y repetir SW-R7 y VER-R12.
- C01 y C02 de la matriz (calendario 2027) siguen FAIL a propósito: pertenecen al PR #5, que no se integra.

### 17.13 Cierre de la ronda y siguiente paso controlado

- **La ronda no se considera cerrada** según §14 del mandato: R21-AUD-06 (P0) queda PARCIAL hasta la decisión D-R21-03 («anular
  consumo» no existe y crearla es funcionalidad nueva). Los otros 17 hallazgos tienen evidencia de cierre en el entorno de prueba,
  con las partes PENDIENTE EXTERNO de 17.1.
- Comprobaciones de §14: no queda un P0/P1 confirmado sin investigar; no se perdió ninguna prueba histórica (17.4); no se mezclan
  cuentas (AUD10I.18i/18m y las suites de aislamiento); ningún costo desconocido se muestra como definitivo (R21-AUD-08); ninguna
  composición desconocida se da por compatible (R21-AUD-01 … 05); no se duplica ni desaparece inventario ni pago (R21-AUD-06, 07,
  14 y el caso 40.000); no se cambiaron las protecciones del perfil para ajustar precios (R21-AUD-11).
- **No se declara el producto listo para publicar.** PR #4 sigue en borrador; no se fusionó, no se publicó, no se desplegó, no se
  integró el PR #5 ni el calendario 2027; el protocolo y `PROTO_MINIMO_GLOBAL` siguen apagados.
- **Siguiente paso controlado** (solo si el propietario lo autoriza después de la auditoría independiente): pruebas en teléfonos
  reales con datos sintéticos, siguiendo `qa/fase3/regresion_r14/auditoria_10/GUION_VALIDACION_MANUAL.md`, en un entorno de prueba
  aislado y sin datos reales de personas. Antes, subir `VERSION_APP` y repetir SW-R7 y VER-R12, para que los teléfonos carguen la
  versión probada.


## 18. Auditoría 11: mandato de estabilización (hallazgos R22-AUD-01 … 13)

Base auditada por ChatGPT:
- código `aafe390` y evidencia `dec25d2`;
- HTML `a0b37a5e8dafec8dfd715236966376beb73e24aa55f9a838feb3bc286f445609` (1.278.294 bytes);
- comparación anterior: `3c5274c`, evidencia `18579e2`, HTML `13e8e3a2…`.

Versión entregada:
- rama `qa/fase-3-p0` (PR #4, **en borrador**);
- HTML candidato final `0bb3de5f3de97aa7da9580ba9ecef21df0fcc396bb2b4938199c1f35dacd51f6` (1.316.193 bytes), commit `6b12c20`.
  El HTML anterior de esta ronda (`46a49623…`, 1.314.112 bytes, commit `84bb440`) es el de la segunda pasada;
- punto de restauración: rama `respaldo/antes-auditoria11` (= `19cc874`, código `aafe390`).

Reglas del mandato que se respetaron:
- no se fusionó, no se publicó, no se desplegó y no se tocó el PR #5. La autorización permanente de publicación (2026-12-14) **no** se
  usó, porque este mandato lo prohíbe;
- `PROTOCOLO_NUTRICIONAL` sigue en `null` y `PROTO_MINIMO_GLOBAL` sigue sin definirse;
- no se cambiaron tolerancias; no se rebajó la suficiencia por precio; no hay metas ni déficit para perfiles protegidos;
- sin funciones de producto nuevas. Lo nuevo es interno (motor común) o pruebas. D-R21-03 se mantiene: no existe «anular consumo»;
- `app/datos/incrustados.js` y `app/datos/catalogo.json` sin cambios: `node scripts/integridad.mjs --verificar` → `"ok": true` antes
  de cada commit;
- solo datos sintéticos; ninguna credencial; servidor del repositorio sobre SQLite en memoria (no es D1);
- se usan **exactamente** los IDs R22-AUD-01 … 13 del mandato. Los errores propios llevan IDs R22-NEW-xx;
- ninguna prueba negativa antigua se quitó. Cada prueba histórica modificada está en
  `qa/fase3/regresion_r14/auditoria_11/CAMBIOS_PRUEBAS_HISTORICAS.md`, con su diff;
- la primera pasada de la regresión, con sus fallos, se conserva tal cual (`regresion_final/primera_pasada`).

Método, el mismo para cada hallazgo:
1. reproducir en `aafe390` antes de tocar código, con una sonda por hallazgo y lo esperado escrito a mano en su encabezado
   (`auditoria_11/reproduccion/`);
2. corregir la causa en el motor común, para todas las rutas que lo usan;
3. prueba negativa (FAIL en `aafe390`, PASS en el candidato), control positivo y rutas;
4. un mutante que deshace la corrección;
5. regresión completa, comparada **comprobación por comprobación** (por ID), no solo por totales.

Commits (todos en `qa/fase-3-p0`):

| Commit | Contenido | Hallazgos |
|---|---|---|
| `fad9d4c` | Etapa 0: sondas y reproducción sobre `aafe390`; rama de restauración | todos |
| `fd00530` | Etapa 1: pasos de receta, lote en disputa, gramos por evento, marca de fallo por acto, intención de borrado causal, versión rotada | 01, 02, 03, 09, 10, 12 |
| `601964e` | Etapas 2 y 3: sello de la marca de fallo, P1, memoria de Explorar, pruebas 35–38, históricas más estrictas | 04–08, 09, 11, 13 |
| `84bb440` | Tres regresiones propias encontradas por la primera pasada, corregidas (R22-NEW-01…03); pruebas B10h, B10i, D8a, A1j, E.26.2b | 08, 10, 13 |
| `ce3e0bd` | Pruebas AUD11E (R21-AUD-16 en navegador real), mutante M116, CAMBIOS_PRUEBAS_HISTORICAS y segunda pasada parcial (cortada por el reinicio del contenedor) | 13, R21-16 |
| `5022e40` | Segunda pasada completa, prueba D11c, mutantes M111c y M111d | 11, 13 |
| `6b12c20` | Etapa 3: dos fallas nuevas de restauración corregidas (R22-NEW-08 y 09), versión r14, se quita `disputaLoteG` (M44v2), pruebas A1k, B9f y B10j–B10p, mutantes M109e, M110h–j, M111e y M111f, primera corrida de mutación | 01, 09, 10, 11, 12, 13 |
| `b7ce742` | Sonda M91a sobre el mutante y registro de las pruebas cambiadas en la etapa 3 | 13 |
| `7d60672` | Tercera pasada de la regresión completa sobre el HTML final | 13 |
| (cierre) | Mutación final, registro §18, documentos y prompt de la auditoría siguiente | 13 |

El HTML cambió por última vez en `6b12c20`. La tercera pasada y la mutación final son sobre ese HTML.

### 18.1 Resumen por estado

| ID | Prioridad | Título | Estado |
|---|---|---|---|
| R22-AUD-01 | P0 | Pasos de receta que agregan el alérgeno salen compatibles | CERRADO CON EVIDENCIA (motor y 7 rutas) |
| R22-AUD-02 | P0 | Consumo en disputa contado como cocinado | CERRADO CON EVIDENCIA |
| R22-AUD-03 | P0 | Un evento de 10 g acredita 100 g | CERRADO CON EVIDENCIA |
| R22-AUD-04 | P1 | Explorar muestra un precio desconocido como $0 | CERRADO CON EVIDENCIA (+ D-R22-01 sobre cantidades menores a 3 g) |
| R22-AUD-05 | P1 | Presupuesto sin configurar mostrado como «sin límite» | CERRADO CON EVIDENCIA |
| R22-AUD-06 | P1 | Un recálculo fallido muestra montos guardados | CERRADO CON EVIDENCIA (mata M54) |
| R22-AUD-07 | P1 | Nutrientes parciales exportados como totales | CERRADO CON EVIDENCIA |
| R22-AUD-08 | P1 (P0 si factible por error) | Ventana vieja por dinero o stock | CERRADO CON EVIDENCIA (incluye la regresión propia R22-NEW-01) |
| R22-AUD-09 | P0 | Marcas de fallo de dos pestañas se pisan | CERRADO CON EVIDENCIA en Chromium; Safari y teléfonos: PENDIENTE EXTERNO |
| R22-AUD-10 | P0 | Intención de borrado confirmada por presencia en copia antigua | CERRADO CON EVIDENCIA en el entorno de prueba (incluye R22-NEW-02, 03, 08 y 09); D1 real: PENDIENTE EXTERNO |
| R22-AUD-11 | P2 | Memoria de Explorar por identidad + largo | CERRADO CON EVIDENCIA en Chromium; teléfono físico: PENDIENTE EXTERNO |
| R22-AUD-12 | P0 BLOQUEO | VERSION_APP y service worker sin rotar | CERRADO CON EVIDENCIA servido aislado (`aafe390` real frente al candidato; marca final r14); despliegue real: no hecho (prohibido) |
| R22-AUD-13 | P2 | Calidad de la evidencia | CERRADO CON EVIDENCIA, salvo la reconciliación 12/9 frente a 13/8: falta la lista por ID del auditor (18.4) |

«CERRADO CON EVIDENCIA» quiere decir que hay:
- una prueba negativa que falla en `aafe390` y pasa en el candidato;
- un control positivo;
- las rutas listadas;
- un mutante que se detecta.

No quiere decir que la app esté terminada ni que se pueda publicar.

### 18.2 Ficha por hallazgo

Abreviaturas:
- «base» = `aafe390`;
- «candidato» = `6b12c20` (HTML `0bb3de5f…`, el final; 18.1);
- «sonda» = `auditoria_11/reproduccion/sondas/<archivo>`, con su salida sobre la base en `reproduccion/salidas/*_aafe390.json`.

Para cada prueba, «antes → después» es el resultado de la **tercera pasada** (la del HTML final):
- `resultado_ronda14_antes.json` (base) frente a `resultado_ronda14.json` (candidato);
- los dos en `auditoria_11/regresion_final/tercera_pasada/`. La primera y la segunda pasada se conservan (18.5).

#### R22-AUD-01 — P0 — PASOS DE RECETA CON EL ALÉRGENO SALEN COMPATIBLES
- **Reproducido en la base** (sonda `r22_01.js`, integración completa): adulto con alergia a leche, «Crema de zanahoria».
  - Las 4 frases del auditor salen «compatible» en el motor y en Explorar: «Agrega leche espesa.», «Agrega crema espesa.», «No remuevas
    agrega leche.» y «Cocina sin sal agrega leche.».
  - Lo mismo con añade, vierte, incorpora y mezcla, y con el diminutivo «lechita».
- **Causa raíz comprobada:**
  - la negación tapaba las 3 palabras siguientes, fuera cual fuera la acción negada («No remuevas agrega leche»);
  - una palabra de textura («espesa», «crema») se leía siempre como resultado de la preparación, también cuando era el objeto de «agrega»;
  - las reglas de desambiguación de productos («choclo cremoso») se aplicaban a los pasos aunque el producto no estuviera declarado.
- **Corrección (motor común, `compatibilidad` y lo que usa):**
  - **alcance local de la negación:** solo niega la acción que la sigue, hasta una coma o un verbo nuevo;
  - **acción que rige la palabra:** `rigePaso` toma la acción más cercana en su frase («agrega», «resultado», otra);
  - **textura** solo como resultado («hasta formar una crema espesa»), nunca como objeto de agregar;
  - **diminutivos:** el diminutivo de la misma palabra cuenta como ella;
  - **«quita» y «saca»** ya no son negaciones;
  - **productos en los pasos:** se leen como producto solo si están declarados en los ingredientes (`desambiguaPaso`, marca «§nd»);
  - **pasos ilegibles:** un paso que no es texto, o una lista que no es lista, deja la receta «sin confirmar».
  - No es una lista de frases: es la regla de acción, objeto y alcance.
- **Diferencial sobre los datos reales:** 1.560 recetas × 9 hogares: 0 cambios de estado (commit `fd00530`).
- **Pruebas:** AUD11.A1a–A1g y A1j (35_auditoria11a.mjs). FAIL → PASS: A1a–A1g, las siete. A1b también fallaba en la base, porque
  aprobaba «Agrega leche de coco.» sin declararla.
  - A1b (controles): «No agregar leche.», «Agrega agua.» y «Tritura hasta formar una crema espesa.» se aprueban. «Agrega leche de coco.»
    sin declarar no se aprueba; con «Leche de coco QA22» declarada (coco, agua), sí.
  - A1j (M33a): el producto declarado nombrado de otra forma («choclo estilo crema») se aprueba, y sin declararlo no.
  - A1k (escrita en la etapa 3 porque el mutante M101c **sobrevivió** a la primera corrida de mutación; 18.6): con alergia al trigo y
    un alimento «Choclo QA22» declarado, los verbos que agregan con su objeto detrás («Cubre con pasta de choclo.», «Rellena con masa
    de choclo.», «Vierte masa de choclo.», «Mezcla harina de choclo.», «Espolvorea harina de choclo.») no se aprueban, con el motivo
    «pasos agregan trigo». Controles: «Cubre con la pasta de choclo.» y «Muele el choclo hasta formar una pasta de choclo.» se
    aprueban. FAIL en la base (las cinco salían compatibles: es R22-AUD-01 otra vez), PASS en el candidato, FAIL con M101c.
    La sonda `m101c_verbos_agrega.js` (18 frases) muestra por qué la primera prueba no lo detectaba: con «crema de zanahoria» el
    mutante y el candidato daban lo mismo.
- **Rutas** (A1f y A1g):
  - compatibilidad directa;
  - tarjeta y detalle de Recetas;
  - filtro «compatibles» de Explorar y su tarjeta;
  - plan manual y semana guardada;
  - sugerencias para cambiar una comida (sustituto);
  - planificador general y por tienda (menú);
  - Diario y texto para compartir (exportación).
- **Mutantes:** M101a (negación sin alcance), M101b (textura sin «resultado»), M101c (agregar sin objeto; sobrevivió a la primera
  corrida, lo detecta A1k), M101d (pasos ilegibles aceptados) y M101e (producto sin declarar), en 18.6.
- **Riesgos:**
  - el vocabulario de verbos y palabras es el de la app. Una palabra regional que no conoce no se aprueba ni se rechaza por intuición:
    sigue la regla general;
  - **sospecha S-R22-01** (no corregida: sería ampliar el vocabulario por intuición, §5 del mandato). «Agrega choclo cremoso.» con el
    choclo cremoso sin declarar se aprueba con alergia a leche, porque «cremoso» se lee como adjetivo del choclo. Decide el propietario
    o el auditor (18.9);
  - **límite observado** (lado seguro): «Sirve la crema.» en la receta «Crema de choclo» sale «sin confirmar» (desconocido) y no
    «compatible». Es más estricto de lo necesario; no aprueba nada inseguro. No se cambió (sería ampliar el vocabulario).
- **Estado:** **CERRADO CON EVIDENCIA.**

#### R22-AUD-02 — P0 — CONSUMO EN DISPUTA CONTADO COMO COCINADO
- **Reproducido** (sonda `r22_02_03.js`), con el montaje del auditor:
  - `usosPlanLote` daba almuerzo 100 / cena 0 (disputa 100);
  - pero `porcionesCocinadas` daba almuerzo 1 y cena 1, en los dos órdenes y también después de confirmar 0.
- **Causa:** `porcionesCocinadas` leía `planUsos.g` crudo y no lo acreditado.
- **Corrección:** lo cocinado para el plan sale de una sola cuenta, `usosPlanLote`. Esa cuenta usa lo acreditado y los gramos que el
  registro del lote confirma (`gramosEventos`). La usan la lista de compras, la caja, la despensa y las porciones.
- **Pruebas:**
  - FAIL → PASS: A2a (montaje del auditor, los dos órdenes), A2d (2 ingredientes en 2 lotes), A2e (idempotencia), A2f (guardar y
    recargar) y A3c (propiedades con 40 semillas).
  - A2b (tres equipos, 6 órdenes) y A2c (bases 100/120 con saldo 20, sin reasignar) ya pasaban en la base: son controles. Lo que fallaba
    era el conteo de porciones, no la unión.
  - Históricas que siguen: INV-R14 B.12 (A3e), AUD9B.10c (80 g máximo, disputa 120, saldo 20) y AUD9B.10f (casilla q0/q20), sin
    cambios.
- **Mutante:** M102a (porciones sin la cuenta común).
- **Estado:** **CERRADO CON EVIDENCIA.** D-R21-03 se mantiene: no hay «anular consumo».

#### R22-AUD-03 — P0 — UN EVENTO DE 10 g ACREDITA 100 g
- **Reproducido:** un evento de 10 g con un vínculo de 100 g acreditaba 100 g y 1 porción (saldo 90).
- **Causa:** el vínculo con el plan guardaba la cantidad pedida, no la consumida, y nada la acotaba.
- **Corrección:**
  - lo acreditado es como máximo lo que el evento consumió de verdad (`gramosEventos`);
  - la base de cada versión guarda los gramos de cada evento que incorporó (`base.incG`);
  - la unión de copias los conserva (`uneIncG`);
  - la despensa muestra «vínculo con el plan mayor que su consumo: … de más».
- **Pruebas:**
  - FAIL → PASS: A3a (10 g: como máximo 0,1 porción, saldo 90 visible), A3b (unidades sin gramos: 0), A3d (importar con el botón real)
    y A3c (propiedades: lo acreditado nunca supera los eventos; asociativa, conmutativa e idempotente).
  - Controles 10 → 10 y 100 → 100 en A3c.
- **Mutantes:** M103a (sin tope) y M103b (saldo invisible).
- **Estado:** **CERRADO CON EVIDENCIA.**

#### R22-AUD-04 — P1 — EXPLORAR MUESTRA UN PRECIO DESCONOCIDO COMO $0
- **Reproducido:** una referencia inexistente daba «$0 /porción»; un ingrediente conocido de $500 más uno inexistente daba «$500»
  (sin «≥»).
- **Corrección:** `costoExp` cuenta un ingrediente fuera del catálogo como precio que falta.
  - `costo` es el total solo si se conocen todos los precios; si no, `null`, y no se ordena ni se compara como total.
  - `costoMin` es lo conocido.
  - La tarjeta dice «$500 /porción», «≥ $500 /porción» o «precio desconocido».
- **Prueba:** AUD11.D4a, FAIL → PASS. Cubre tarjeta, ficha, orden por precio y filtros, con los controles del auditor.
- **Mutantes:** M104a (desconocido = 0) y M104b (mínimo sin «≥»).
- **Decisión pendiente D-R22-01:** `costoExp` (código de antes, sin cambios) sigue sin contar como faltantes, sin precio:
  - los ingredientes de la lista `NO_COSTEA` (sal, agua, especias…);
  - los de **menos de 3 g**.
  - En el recetario real son 112 recetas. Si deben mostrarse con «≥», lo decide el propietario (18.9).
- **Estado:** **CERRADO CON EVIDENCIA** para lo que pidió el auditor; D-R22-01 abierta.

#### R22-AUD-05 — P1 — PRESUPUESTO SIN CONFIGURAR MOSTRADO COMO «SIN LÍMITE»
- **Reproducido:** un resumen sin `maximo` (de una versión anterior), o guardado con «sin límite», hacía decir a la tarjeta «elegiste
  «Sin límite»» aunque el estado actual fuera «sin configurar».
- **Corrección:**
  - la tarjeta (`textoResumenPlan`) usa el estado **actual** del máximo (`maxSemanaUI`): «sin límite» solo si se eligió, «sin
    configurar», «$0» o el monto;
  - si el máximo cambió desde que se armó la semana, lo dice («máximo actual $30.000 … revalídala»).
- **Pruebas:**
  - D5a (sin configurar en Semana, Inicio, presupuesto, informe y alternativas) y D5b (elegido, $0, real, cambio de $40.000 a $30.000,
    mes que falta).
  - El caso 40.000/30.000/8.000/5.000 sigue en AUD9B.14a y 14b sin cambios: 43.000, excede por 3.000; con 10 % de reserva el operativo
    es 36.000 y excede por 7.000.
  - Histórica adaptada por contrato del auditor: E.26.2, más la negativa nueva E.26.2b, y la prueba de pytest correspondiente
    (CAMBIOS_PRUEBAS_HISTORICAS.md).
- **Mutante:** M105a.
- **Estado:** **CERRADO CON EVIDENCIA.**

#### R22-AUD-06 — P1 — UN RECÁLCULO FALLIDO MUESTRA MONTOS GUARDADOS
- **Reproducido:** con una excepción en `sinPrecioPlan()`, la tarjeta mostraba «Esta semana: $500» y «Pagas hoy: $500» del resumen
  guardado, sin aviso.
- **Corrección:**
  - si el recálculo falla, la tarjeta dice «no se pudieron recalcular», sin ningún monto actual;
  - lo guardado aparece solo como «Historial» con su fecha, y con «≥» si al guardarlo faltaba un precio.
- **Prueba:** D6a, FAIL → PASS, con dos casos: completo, y faltando un precio revalidado. Mata **M54**, que el auditor dijo que no era
  equivalente.
- **Mutante:** M106a.
- **Estado:** **CERRADO CON EVIDENCIA.**

#### R22-AUD-07 — P1 — NUTRIENTES PARCIALES EXPORTADOS COMO TOTALES
- **Reproducido:** con la proteína y las kcal de la zanahoria desconocidas, el texto exportado decía «80 g proteína · 1.000 kcal» sin
  «≥».
- **Corrección:** `nutDS` marca cada dimensión por separado: «≥ 80 g proteína», «≥ 1.000 kcal» o «sin dato de …».
  - Aplica a la comida, el total del día y la semana, en la pantalla y en el texto exportado, con la nota «≥ = falta el dato…».
  - Para perfiles protegidos, ni metas ni porcentajes.
- **Pruebas:** D7a (adulto) y D7b (embarazo), FAIL → PASS.
- **Mutante:** M107a.
- **Estado:** **CERRADO CON EVIDENCIA.**

#### R22-AUD-08 — P1 (P0 si factible por error) — VENTANA VIEJA POR DINERO O STOCK
- **Reproducido:** con pagos 30.000 + compromiso 8.000, un precio quitado o el stock cambiado, `revalidaContexto` daba `ok:true`. El
  contexto guardaba solo dueño, huella, seguro, presupuesto y plan, sin la fecha.
- **Corrección:** el contexto de la ventana guarda además una huella de los datos que deciden la factibilidad, más el día civil. Al
  aplicar se vuelve a validar; un rechazo no cambia nada.
  - Datos de la huella: pagos y compromisos de la semana, despensa, precios (por contenido, sin id y en cualquier orden: R22-NEW-01)
    y lista marcada.
  - Motivos de rechazo: «datos» y «día».
- **Pruebas:** FAIL → PASS:
  - D8a: montaje del auditor; precio que pasa a desconocido; stock; precios rehechos con ids nuevos, que no rechazan, y con otro
    valor, que sí;
  - D8b: dos pestañas reales;
  - D8c: 23:59 → 00:00 con un lote que vence ese día.
- **Mutantes:** M108a (sin datos), M108b (sin día) y M108c (precios por id, R22-NEW-01).
- **Estado:** **CERRADO CON EVIDENCIA.**

#### R22-AUD-09 — P0 — MARCAS DE FALLO DE DOS PESTAÑAS SE PISAN
- **Reproducido:** leer A, leer B, escribir A, escribir B → quedaba solo «despensa»; «recetas» se perdía.
- **Corrección:** la marca deja de ser una lista que cada pestaña lee, modifica y reescribe entera.
  - Cada fallo es un **registro indivisible por sección y por acto**: `…/fallo_sec/<sección>/<op>`, con un sello `…/s`. Marcar es crear
    un registro; soltar es quitar los registros que la ficha de recepción cubre.
  - No hay marcas de tiempo que comparar.
  - Una pestaña que no puede escribir su registro quita los sellos de la sección (solo borra). Un registro sin sello queda «roto» y
    necesita una ficha posterior.
  - La lista anterior queda como espejo (v:4), para volver a una versión antigua; la migración es idempotente.
  - Sin espacio, el fallo queda en la memoria de la pestaña y el navegador pregunta antes de cerrar.
- **Pruebas:**
  - FAIL → PASS: B9a y B9b (barrera en los dos órdenes) y B9c (marcar contra soltar).
  - PASS en la base y en el candidato:
    - B9d, dos pestañas reales: el navegador no reprodujo la carrera sin barrera. Queda como control, no como prueba de la corrección;
    - B9e, almacenamiento lleno y cambio de cuenta: control.
  - B9f (etapa 3, por el mutante M109d): marcar y soltar 5 veces seguidas no deja ningún registro ni sello bajo la clave de fallos.
    FAIL en la base (formato anterior, sin sellos), PASS en el candidato.
  - AUD10F.12a–f y 13a–d (históricas) siguen.
- **Mutantes:** M109a–e. M109d (soltar sin quitar el sello) **sobrevive y es equivalente**: `sueltaFallo` termina en `refrescaFallo`,
  que lee los registros con `leeRegistrosFallo(hu)` y quita los sellos sin registro (la nota de la etapa 2 que decía que `huerfanos`
  nunca se pasaba era **errónea**; 18.8). Es una defensa doble; el mutante M109e quita las dos y lo detecta B9f.
- **Estado:** **CERRADO CON EVIDENCIA** en Chromium. Safari y teléfonos: PENDIENTE EXTERNO.

#### R22-AUD-10 — P0 — INTENCIÓN DE BORRADO CONFIRMADA POR PRESENCIA EN UNA COPIA ANTIGUA
- **Reproducido:** `cierraIntenciones` con una copia antigua que tenía r quitaba la intención nueva de borrar r.
- **Corrección:** cada intención de borrado es un **acto con identidad propia** (`op`), guardado como registro indivisible
  (`…/borrar_int/<sección>/<registro>/<op>`).
  - `sellaLocal` sella en la lápida los actos que esa lápida representa.
  - `cierraIntenciones` confirma solo los actos sellados en una lápida que el servidor aceptó. Un ACK de una subida anterior no confirma
    un acto nuevo.
  - La presencia de r en una copia ya no cierra nada.
  - Una restauración expresa (`restauraBorrado`) cancela el acto de ESE registro.
  - Si un registro reaparece con un acto sin sellar y sin restauración, es una copia antigua: se quita y el borrado sigue.
  - Si no se pudo escribir la intención y no hay copia para reponer, no se persiste la ausencia y se muestra el estado bloqueado.
  - Dos regresiones propias corregidas en `84bb440` (R22-NEW-02 y 03):
    - una unión que **conserva** un registro de seguridad (integrante con alergia nueva) cancela ese mismo acto al aplicarla;
    - la cuarentena del plan no es un borrado de la persona.
  - Dos fallas más, encontradas en la etapa 3 al revisar los mutantes que sobrevivían, corregidas en `6b12c20`:
    - **R22-NEW-08** (ya estaba en la base): restaurar en una pestaña mientras OTRA pestaña abierta del mismo teléfono sincroniza
      primero perdía la restauración. La marca de restauración (`RESTAURA`) vive solo en el estado de la pestaña que restauró; la
      otra veía el registro con su lápida y sin restauración y lo quitaba como «copia anterior». Ahora `restauraBorrado` **sella** el
      registro vivo en el estado de sincronización que comparten las pestañas (sello mayor que el de la lápida), y `sellaLocal` suelta
      la marca cuando el registro ya quedó sellado vivo (la restauración no queda vigente para siempre);
    - **R22-NEW-09**: después de restaurar y volver a borrar, una copia de la misma versión que vuelve con un respaldo se quitaba
      (bien), pero **no quedaba «por revisar»**: su id (que sale de la versión) era el de la entrada ya restaurada, y la lápida de
      esa entrada en la lista sincronizada la ocultaba en silencio. Ahora la entrada nueva lleva un id libre (`~n`) y se reconoce sin
      duplicar por su id de origen.
- **Pruebas:**
  - FAIL → PASS:
    - B10a (montaje del auditor);
    - B10b (dos borrados intercalados);
    - B10c (ACK antiguo de verdad);
    - B10d (reloj que retrocede 2 días);
    - B10f (importar y reaparición de la copia anterior; la restauración expresa no se confunde con revivir).
  - B10e (500 y luego 409) y B10g (otra cuenta; control positivo: el borrado confirmado permanece tras recargar) pasan también en la
    base: controles.
  - B10h (unión que conserva) y B10i (cuarentena): regresiones propias; PASS en el candidato.
  - Etapa 3 (una por mutante sobreviviente o por falla nueva; resultados por ID en 18.5):
    - **B10j** (M110b): la subida de A queda retenida; una segunda pestaña difiere la escritura de los datos y borra r1; se cae la
      red, se suelta la respuesta, se cierra la pestaña y se abre otra. r1 no vuelve y la intención de r1 sigue hasta que una lápida
      la confirme;
    - **B10k** (M110a, ruta real): borrar (acto 1) con la subida retenida; en otra pestaña importar un respaldo, restaurar y borrar
      otra vez (acto 2); soltar y recargar: r1 no vuelve. Pasa también en la base: control;
    - **B10l** (M110c): borrar sin red, importar, error 500 solo en la subida de «recetas», restaurar, dos rondas y recargar: r1 está
      una vez en A y en B y no queda intención;
    - **B10m** (R22-NEW-08): restaurar en A con A2 abierta, y A2 sincroniza primero; recargar A2: r1 está una vez en A, A2 y B;
    - **B10n** (M110d, montaje en la página): r1 solo en memoria y la escritura de la intención falla (`QuotaExceededError`): la
      intención queda en la memoria, nada guardado, el navegador pregunta antes de cerrar y se avisa «No pude anotar…». Control con
      espacio: el acto se guarda, sin pregunta ni aviso;
    - **B10o** (M110a, montaje en la página): r sellado con el acto 1 y un acto 2 del mismo registro; al llegar el ACK se confirma solo
      el acto 1 y el acto 2 sigue. **Es una prueba de contrato** de una defensa en profundidad: hoy ninguna ruta crea un segundo acto
      mientras hay uno (`anotaIntencionBorrado` no anota un registro que ya tiene intención). En la base no corre (la función no
      existe);
    - **B10p** (R22-NEW-09 y M110i): restaurar a propósito, sincronizar, borrar otra vez, sincronizar e importar el respaldo antiguo:
      r1 no vuelve en A ni en B y la copia queda «por revisar». En la base falla porque ya el primer paso revivía en silencio.
  - AUD10F.14a–h (intención que no se pudo escribir) siguen.
- **Mutantes:** M110a–j (18.6). M110a sobrevive como **equivalente** en las rutas reales (invariante de un acto por registro); lo
  detecta el montaje B10o. M110h (restaurar sin sellar), M110i (la restauración queda vigente) y M110j (id fijo de «por revisar») son
  los de las dos correcciones nuevas.
- **Estado:** **CERRADO CON EVIDENCIA** en el entorno de prueba. D1 real, Safari y teléfonos: PENDIENTE EXTERNO.

#### R22-AUD-11 — P2 — MEMORIA DE EXPLORAR POR IDENTIDAD + LARGO
- **Reproducido:** tras cambiar los pasos de «rec:caldillo-congrio» en su lugar, `infoExp` seguía «compatible» e `infoExpDirecto` daba
  «desconocido».
- **Corrección:** se eligió inmutabilidad + reemplazo entero + versión, sin pasar un hash por las 1.560 recetas en cada guardado.
  - El recetario y el catálogo son **inmutables**: `congelaRecetario`, y el catálogo se congela después de agregarle `_n`, `_o` y
    `_crudo`.
  - Solo se reemplazan enteros: `ponRecetario` y `ponCatalogo`.
  - Cada reemplazo sube `VER_PUB`, que va en la clave de la memoria.
- **Pruebas:**
  - D11a, FAIL → PASS: cambiar una receta real en su lugar da error (`TypeError`); reemplazar el recetario la saca de «compatibles» en
    el acto.
  - D11b (costo: 40 guardados sin tocar el recetario no recalculan ninguna receta; mediana 2 ms y p90 4 ms en este Chromium): PASS en
    la base y en el candidato.
  - D11c (escrita después de la segunda pasada; 18.5): FAIL en la base, PASS en el candidato. Cubre:
    - catálogo **actualizado** (reemplazado, con 100 kcal más en el arroz): +100 kcal en el acto;
    - el mismo alimento **cambiado en su lugar**: en la base Explorar queda en 483 y el cálculo directo da 1; en el candidato no tiene
      efecto;
    - **precio del mismo alimento** reemplazado: $5 → $8 en el acto;
    - **otra cuenta**: A sin alergias / B con alergia a leche no comparten la memoria de seguridad.
  - AUD10I.18a ahora exige exactamente una pasada en frío (R22-AUD-13).
  - Rutas que podrían cambiar los datos públicos en su lugar, revisadas con `grep` en el HTML:
    - `RECETARIO`, `CATALOGO`, `PA` y `SW` solo se asignan enteros;
    - en `SW` solo se escriben índices derivados (`_pa`, `_porAl`, `_porEan`, `_porUrl`).
    - No se encontró ninguna ruta de la interfaz que cambie una receta, un alimento o un precio público en su lugar.
- **Mutantes:** M111a (recetario sin congelar), M111b (recetario sin `VER_PUB`), M111c (catálogo sin congelar) y M111d (catálogo sin
  `VER_PUB`). M111b y M111d sobreviven: **defensa doble**, porque la clave de la memoria también lleva la identidad del arreglo nuevo
  (`id(RECETARIO)`, `id(ct)`). M111e y M111f quitan las dos defensas a la vez (versión e identidad) y se detectan (18.6).
- **Estado:** **CERRADO CON EVIDENCIA** en Chromium. Medición en un teléfono físico: PENDIENTE EXTERNO.

#### R22-AUD-12 — P0 BLOQUEO — VERSIÓN DE LA APP Y DEL SERVICE WORKER SIN ROTAR
- **Reproducido:** `VERSION_APP` «2026-12-30-r12» (HTML l. 328) y `sw.js` «ma-2026-12-30-r12» (l. 20), sin rotar desde `f39e2b0`;
  52 commits cambiaron el HTML después.
- **Corrección:** `VERSION_APP` y service worker rotados juntos; integridad regenerada.
  - Etapa 1: «2026-12-30-r13» / «ma-2026-12-30-r13».
  - Etapa 3: el HTML volvió a cambiar (B10m, B10p, limpieza de `disputaLoteG`), así que se rotó otra vez: **«2026-12-30-r14» /
    «ma-2026-12-30-r14»** (commit `6b12c20`). Así un teléfono que ya tuviera r13 de una prueba también recibe el HTML nuevo.
- **Prueba:** SWR-R22 (37_auditoria11c.mjs), con el commit anterior REAL (`aafe390`) y el candidato servidos aislados (sin desplegar):
  - SWR.0: marcas distintas;
  - SWR.1: instala `aafe390` con datos sintéticos;
  - SWR.2: publicar el candidato con `aafe390` abierta;
  - SWR.3: recargar y abrir sin internet;
  - SWR.4: módulo alterado o ausente;
  - SWR.5: volver atrás;
  - SWR.6: reproducción del defecto sin rotar.
  - FAIL → PASS en todas menos SWR.1, que es el montaje.
  - VER-R12 (histórica) sigue.
- **Mutante:** M112 (vuelve a la marca «r12»; ajustado a r14).
- **Estado:** **CERRADO CON EVIDENCIA** servido aislado. No se desplegó (prohibido).

#### R22-AUD-13 — P2 — CALIDAD DE LA EVIDENCIA
- **Reconciliación 12/9 frente a 13/8:** 18.4.
- **Pytest:** fuera de la cuenta de comprobaciones de navegador, como pide el mandato. Se informa aparte.
- **AUD10I.18a:** ahora exige **exactamente** una pasada en frío (`===`, antes `<=`), con la memoria vaciada antes.
- **AUD6C.C2:** se deja tal cual y se agrega **C2d**: 500 g, unidad válida, composición declarada, mismo precio y tienda que el control,
  y el motivo del maní en **cada** ruta que da motivo.
- **Ids de equipo fijos en los dos órdenes:** AUD9B.11a (M43), AUD10.B6i (M83) y AUD10F.12e (M89), con la corrida original
  (ids sorteados) conservada. La corrida final de mutación y dos repeticiones muestran que, frente a M89a, las variantes con ids
  fijos de 12e todavía varían entre corridas: depende también del momento de las respuestas. M89a sigue detectado siempre por
  12a, 12b, 13a y 13b (18.6). Lo mismo con AUD9B.11e frente a M47b (3 de 4 corridas); 17i-ganaA y 17j lo detectan siempre.
- **Consistencia de costos:** se informa como consistencia, no como corrección.
- **Higiene:** «sin errores de página» se cuenta como higiene; `clasifica.mjs` no cuenta un mutante como detectado solo por ella.
- **Primeras corridas:** se conservan las primeras corridas y sus fallos (primera pasada, `corridas/`, `h2_…_contaminado`, primera
  corrida de mutación en `mutacion/resultado_primera_corrida.txt` con sus salidas).
- **M44v2 (`disputaLoteG`):** el `grep` del HTML daba una sola aparición (la definición). Se revisaron referencias dinámicas (ninguna
  llamada por nombre armado, `window[…]` ni texto), pruebas y documentos: solo la usaban dos ayudas de medición de
  `35_auditoria11a.mjs`. Se **quitó** de la app y esas pruebas usan ahora una ayuda local `__disG22` con la misma cuenta (cambio
  histórico anotado en `CAMBIOS_PRUEBAS_HISTORICAS.md`). La sonda `r22_02_03.js` la usa y se conserva como evidencia de la base,
  donde la función existe. El mutante M44v2 se retira de la corrida final (en la primera lo detectaron justamente esas ayudas).
- **M91a:** la sonda `m91a_misma_semana.js` (10 escenarios: oferta hasta hoy, granel, 60 días, lotes que vencen, sobras) da el mismo
  resultado, carácter por carácter, en el candidato y en el mutante (`reproduccion/salidas/m91a_*.json`). Es equivalente en lo que
  se puede observar hoy; se documenta como tal y no se inventa una prueba que lo «mate».
- **M54** no es equivalente (lo detecta AUD11D; R22-AUD-06). **M47b**: AUD9B.11e no se suavizó. **M94b/c**: M94c (las dos defensas
  juntas) se detecta; M94b sobrevive como defensa doble esperada.
- **Estado:** **CERRADO CON EVIDENCIA**, salvo la reconciliación, que necesita la lista por ID del auditor.

### 18.3 Matriz R21 → R22 (los 18 hallazgos de la auditoría 10, con el veredicto del auditor)

| R21 | Título corto | Veredicto del auditor (R22 §3) | R22 vinculado | Qué faltaba | Qué se hizo en esta ronda | Pruebas | Estado ahora |
|---|---|---|---|---|---|---|---|
| R21-AUD-01 | Revisión antigua y cambios de composición | CERRADO (motor) | — | — | Nada; sigue en la regresión | AUD10A-R14 | CERRADO |
| R21-AUD-02 | Fresco sin etiqueta | PENDIENTE EXTERNO | — | Revisión profesional de la política de frescos | Nada: la política la decide un profesional | AUD10A-R14 | PENDIENTE EXTERNO |
| R21-AUD-03 | Presentación desconocida | CERRADO | — | — | Nada | AUD10A-R14 | CERRADO |
| R21-AUD-04 | Listas ambiguas, aditivos | CERRADO (casos probados) | — | — | Nada; M33a revisado (18.6) | AUD10A-R14, A1j | CERRADO (casos probados) |
| R21-AUD-05 | Pasos que añaden el alérgeno | ABIERTO | R22-AUD-01 | Acción, objeto, alcance de la negación y textura | R22-AUD-01 | A1a–A1g, A1j, A1k | CERRADO CON EVIDENCIA |
| R21-AUD-06 | Lote en disputa | PARCIAL | R22-02, 03 | Porciones desde lo acreditado; gramos por evento | R22-AUD-02 y 03 | A2a–A3e | CERRADO CON EVIDENCIA («anular consumo» sigue AUSENTE, D-R21-03) |
| R21-AUD-07 | Versión de receta y cobertura parcial | PARCIAL | R22-02, 03 | Lo mismo | R22-AUD-02 y 03 | A2d, A3a, A3e | CERRADO CON EVIDENCIA |
| R21-AUD-08 | Totales parciales | PARCIAL | R22-04, 05, 06, 07 | Explorar, presupuesto, recálculo y nutrientes | R22-AUD-04 a 07 | D4a–D7b | CERRADO CON EVIDENCIA |
| R21-AUD-09 | Huella del plan | CERRADO | — | — | Nada | AUD10C | CERRADO |
| R21-AUD-10 | Nutrientes desconocidos | PARCIAL | R22-07 | Exportación por dimensión | R22-AUD-07 | D7a, D7b | CERRADO CON EVIDENCIA |
| R21-AUD-11 | Perfil durante el diálogo | PARCIAL | R22-08 | Dinero, stock y día de la ventana | R22-AUD-08 | D8a–D8c | CERRADO CON EVIDENCIA |
| R21-AUD-12 | Momento de recepción | PENDIENTE EXTERNO | — | D1 real | Nada (necesita autorización) | AUD10F.12 | PENDIENTE EXTERNO |
| R21-AUD-13 | Marca de fallo y momento | PARCIAL | R22-09 | Carrera entre pestañas | R22-AUD-09 | B9a–B9f, AUD10F.13 | CERRADO CON EVIDENCIA en Chromium; Safari y teléfonos PENDIENTE EXTERNO |
| R21-AUD-14 | Intención de borrado | ABIERTO | R22-10 | Identidad causal del acto | R22-AUD-10 | B10a–B10p, AUD10F.14 | CERRADO CON EVIDENCIA en el entorno de prueba; D1 real PENDIENTE EXTERNO |
| R21-AUD-15 | Cotización y fecha | CERRADO | — | — | Nada | AUD10G.15 | CERRADO |
| R21-AUD-16 | Formulario a medianoche | PARCIAL (sin R22) | — | Clic real, teclado, nuevo dibujo y recarga | Pruebas nuevas AUD11.E16a–e en el navegador real; sin cambio de código | E16a–e: PASS en la base y en el candidato; el mutante M116 las hace fallar (4 de 5) | CERRADO CON EVIDENCIA en Chromium; teléfono físico PENDIENTE EXTERNO |
| R21-AUD-17 | Mutantes sobrevivientes | PARCIAL | R22-06 | M54 no es equivalente si el recálculo falla | D6a mata M54 | D6a | CERRADO CON EVIDENCIA (18.6) |
| R21-AUD-18 | Explorar se recalcula | PARCIAL | R22-04, 11 | $0 y memoria por identidad | R22-AUD-04 y 11 | D4a, D11a–D11c, AUD10I.18a | CERRADO CON EVIDENCIA en Chromium; teléfono PENDIENTE EXTERNO |

### 18.4 Reconciliación 12 NOT_RUN / 9 BLOCKED frente a 13 / 8 (R22-AUD-13)

Herramienta: `auditoria_11/herramientas/conteo_por_id.mjs <carpeta>`. Lista **por ID** cada comprobación que no es PASS ni FAIL, con:
- el estado de su prueba;
- los campos literales del JSON (`ok` / `clase`);
- la clase con que la cuenta `resume_regresion.mjs`.

Se corrió sobre:
- la tercera pasada de la auditoría 10: `auditoria_11/conteo_por_id_r21_tercera_pasada.txt`;
- las dos pasadas de esta ronda: `regresion_final/*/conteos_por_id.txt`.

Resultado, idéntico en las tres:

| Forma de contar | NOT_RUN | BLOCKED | NO_APLICA | AUSENTE |
|---|---|---|---|---|
| Por comprobación, con la clase contada (lo que informamos) | 12 | 9 | 5 | 1 |
| Por comprobación, con la clase literal de cada una | 12 | 9 | 5 | 1 |
| Una vez por PRUEBA (no por comprobación) | 12 | 7 | 4 | 1 |

Los 12 NOT_RUN:
- matriz C03, C04, T01, T02 y T03;
- PRO-R13 n.º 7 (D1 real);
- r3_c4_d1_real;
- HOG-R4 n.º 5, SYNC-R4 n.º 15, INV-R4 n.º 9 y CAL-R4 n.º 8;
- SYNC-R5 n.º 9.

Los 9 BLOCKED:
- matriz C06;
- r3_c8_accesibilidad n.º 6;
- A11Y-R4 n.º 9 y A11Y-R5 n.º 4;
- A11Y-R6 n.º 2, 7 y 8;
- SIM-R7 n.º 15;
- A11Y-R8 n.º 8.

Con ninguna de las tres formas de contar salen 13 / 8. La diferencia es una sola comprobación que el auditor contó como NOT_RUN y
nosotros como BLOCKED. Sin la lista por ID del auditor no se puede saber cuál es. Se le pide en el prompt de devolución.

Candidatas razonables, porque son pruebas que no se pueden ejecutar aquí:
- matriz C06;
- A11Y-R6 n.º 2 (zoom con Ctrl +).

pytest no está dentro de las comprobaciones de navegador (R22-AUD-13): se informa aparte (18.5).

### 18.5 Regresión completa

#### Tercera pasada (HTML final `0bb3de5f…`, commit `6b12c20`)

Comando: `bash qa/fase3/regresion_r14/auditoria_10/herramientas/regresion_completa.sh <salida> <base aafe390> <worker base> 3`.

Salida: `auditoria_11/regresion_final/tercera_pasada/`. 2026-12-30 18:16:00 → 18:49:10 UTC (1.990 s). El HTML es el mismo al inicio y
al final, y `app/` y `worker/` son iguales al commit (`resumen.txt`).

| Suite | PASS | FAIL | NOT_RUN | BLOCKED | NO_APLICA | AUSENTE |
|---|---|---|---|---|---|---|
| matriz | 26 | 2 (C01, C02: calendario 2027 del PR #5, a propósito) | 5 | 1 | 0 | 0 |
| ronda3 | 100 | 0 | 1 | 1 | 0 | 0 |
| ronda4 | 82 | 0 | 4 | 1 | 0 | 0 |
| ronda5 | 53 | 0 | 1 | 1 | 0 | 0 |
| ronda6 | 80 | 0 | 0 | 3 | 0 | 0 |
| ronda7 | 113 | 0 | 0 | 1 | 0 | 0 |
| ronda8 | 289 | 0 | 0 | 1 | 3 | 1 |
| ronda9 | 56 | 0 | 0 | 0 | 0 | 0 |
| ronda10 | 71 | 0 | 0 | 0 | 0 | 0 |
| ronda11 | 65 | 0 | 0 | 0 | 0 | 0 |
| ronda12 | 159 | 0 | 0 | 0 | 1 | 0 |
| ronda13 | 139 | 0 | 1 | 0 | 0 | 0 |
| ronda14 (incluye AUD11A, B, D, E y SWR) | 611 | 0 | 0 | 0 | 1 | 0 |
| **Candidato, total** | **1.844** | **2** | **12** | **9** | **5** | **1** |
| ronda14 sobre `aafe390` (mismas pruebas) | 559 | 52 | 0 | 0 | 1 | 0 |

- **pytest:** 93 passed y 1 skipped. Se informa aparte y **no** está dentro de las 1.873 comprobaciones de navegador (R22-AUD-13).
- **Grupos de esta ronda, base → candidato** (PASS / total, con las comprobaciones de higiene): AUD11A 4/21 → 21/21 · AUD11B 5/22 →
  22/22 · SWR 1/7 → 7/7 · AUD11D 2/13 → 13/13 · AUD11E 5/5 → 5/5 (control de R21-AUD-16).
- **ronda14 sobre la base:** las 52 FAIL son las negativas de R22 y E.26.2b. Ninguna prueba histórica falla en la base. B10k pasa en la
  base (control).
- **Comparación por ID con la segunda pasada** (`tercera_pasada/comparacion_segunda_vs_tercera.txt`):
  - 1.859 iguales, **0 distintas**, 4 solo en la segunda y 14 solo en la tercera;
  - **0** comprobaciones de PASS a FAIL;
  - «solo en una»: SWR.2–5 cambiaron de nombre porque el nombre lleva la versión (r13 → r14); las otras 10 son nuevas: A1k, B9f,
    B10j–B10p y D11c (que en la segunda pasada se corrió aparte).
- **Base, segunda → tercera** (`tercera_pasada/comparacion_base_segunda_vs_tercera.txt`): 602 iguales, 0 distintas y 10 nuevas (9 FAIL
  y B10k PASS).
- **Conteos por ID** (`tercera_pasada/conteos_por_id.txt`): los mismos 27 IDs que en la segunda pasada y en la tercera de la auditoría 10
  (18.4).

#### Pasadas anteriores, conservadas tal cual

- **Primera pasada** (`regresion_final/primera_pasada`, commit `601964e`): con sus fallos; ahí aparecieron R22-NEW-01 … 04 (18.7).
- **Segunda pasada** (`regresion_final/segunda_pasada`, HTML `46a49623…`, commit `84bb440`):
  - PASS 1.834 · FAIL 2 · NOT_RUN 12 · BLOCKED 9 · NO_APLICA 5 · AUSENTE 1; base 558 / 43;
  - el contenedor se reinició a mitad y cortó ronda12, ronda14, ronda14 sobre la base y pytest; se corrieron otra vez con el mismo
    commit y el mismo HTML (17:07:36 → 17:28:46 UTC), y los logs cortados quedan como `*_interrumpido_por_reinicio.log`;
  - comparada por ID con la primera: 1.829 iguales, 22 distintas (todas FAIL → PASS: MENU-R5 R4-09, TAB-R9 caso 8, MEZ-R10 caso 6,
    CUA-R8 «reemplazada» y 18 de AUD10F), 3 solo en la primera y 12 solo en la segunda; 0 de PASS a FAIL;
  - comparada con la tercera pasada de la auditoría 10: 1.793 iguales, 0 distintas y 70 nuevas.
- Por qué hubo una tercera: después de la segunda, la mutación dejó 10 sobrevivientes; al escribir pruebas para ellos aparecieron
  R22-NEW-08 y 09, y el HTML cambió (`6b12c20`).

### 18.6 Mutantes

Herramientas: `auditoria_11/mutacion/mutantes.py` (cada mutante: el texto exacto que cambia, que debe aparecer una sola vez, y los grupos
que deben detectarlo), `corre.sh` (corre TODOS los grupos de cada mutante, también los de otros arneses: `r5:MENU-R5`, `r8:CUA-R8`,
`r9:TAB-R9`, `r10:MEZ-R10`) y `clasifica.mjs` (DETECTADO solo si falla una comprobación de comportamiento; «sin errores de página» es
higiene y no cuenta).

Dos corridas, las dos conservadas:
- **primera corrida**, sobre el HTML `46a49623…` (después de la segunda pasada): 47 mutantes, **37 detectados y 10 sobreviven**
  (`mutacion/resultado_primera_corrida.txt`, salidas de los sobrevivientes en `mutacion/salidas/primera_corrida/`);
- **corrida final**, sobre el HTML final `0bb3de5f…`: 52 mutantes, **47 detectados y 5 sobreviven**, 0 errores de ejecución
  (`mutacion/resultado_mutacion.txt`, salidas en `mutacion/salidas/final/`).

Qué se hizo con cada sobreviviente de la primera corrida:
- **M101c, M110b, M110c y M110d**: no eran equivalentes; faltaban pruebas. Se escribieron A1k, B10j, B10l y B10n. Al escribir la de
  M110c apareció la falla real R22-NEW-08 (B10m), y al revisar la restauración, R22-NEW-09 (B10p). Las dos se corrigieron en
  `6b12c20`, con sus mutantes M110h, M110i y M110j.
- **M110a**: en las rutas reales es equivalente, porque hoy hay a lo más un acto de borrado por registro (`anotaIntencionBorrado`
  solo anota si no hay intención). B10k recorre la ruta real con un acto nuevo después de restaurar y pasa también con el mutante.
  Para no dejar la regla sin vigilar, B10o la prueba con un montaje en la página. Queda DETECTADO por un montaje, no por una ruta.
- **M109d, M111b y M111d**: defensas dobles. El mutante quita una y la otra sigue: `refrescaFallo` quita los sellos sin registro;
  la clave de la memoria de Explorar lleva la identidad del recetario o del catálogo además de la versión. Los mutantes M109e,
  M111e y M111f quitan las dos defensas juntas y se detectan.
- **M91a**: la sonda `m91a_misma_semana.js` (10 escenarios de la misma semana) da el mismo resultado, carácter por carácter, en el
  candidato y en el mutante. Equivalente en lo observable; no se escribió una prueba artificial.
- **M94b**: defensa doble esperada desde la auditoría 10; M94c (las dos juntas) se detecta.
- **M44v2**: se retiró de la corrida final porque la función que cambiaba (`disputaLoteG`) se quitó de la app (R22-AUD-13).

Diferencias de detección entre las dos corridas, en mutantes que siguen DETECTADOS (no se cambió ninguna de esas pruebas):
- **M47b**: en la primera corrida también fallaba AUD9B.11e, y en la final no. M47b solo se ve cuando gana la copia de A, y en 11e
  eso depende de los ids de equipo sorteados. AUD10H.17i-ganaA (FAIL) y 17i-ganaB (PASS) fijan los dos órdenes y dan lo mismo en las
  dos corridas. AUD9B.11e **no se suavizó**. Se repitió AUD9B-R20 dos veces más con el mutante final (`salidas/final/repeticiones/M47b_*.json`):
  11e falló en las dos. Resultado: 11e detecta M47b en 3 de 4 corridas; las que lo detectan siempre son 17i-ganaA y 17j.
- **M89a**: AUD10F.12e fallaba en sus 3 variantes en la primera corrida y en la final solo en «ids fijos A<B<C». Se repitió AUD10F-R14 dos veces más con el mutante final
  (`salidas/final/repeticiones/M89a_*.json`): «C<A<B» falló en las dos y «A<B<C» en una. O sea, frente a M89a la variante de 12e
  depende también del **momento** en que llegan las respuestas, no solo de los ids: fijar los ids (R22-AUD-13) redujo la variación
  pero no la quitó. En el candidato, 12e pasa en sus 3 variantes en las tres pasadas de la regresión. M89a sigue
  detectado por AUD10F.12a, 12b, 13a y 13b.

| Mutante | Grupos | Primera corrida (`46a49623…`) | Corrida final (`0bb3de5f…`) | Detectado por (final) | Nota |
|---|---|---|---|---|---|
| M101a_negacionSinAlcance | AUD11A-R22, AUD10A-R14 | DETECTADO | DETECTADO | AUD11.A1a, AUD11.A1f, AUD10.A5g |  |
| M101b_texturaSinResultado | AUD11A-R22, AUD10A-R14 | DETECTADO | DETECTADO | AUD11.A1a, AUD11.A1c, AUD11.A1j, AUD11.A1e, AUD11.A1f |  |
| M101c_agregarSinObjeto | AUD11A-R22, AUD10A-R14 | SOBREVIVE | DETECTADO | AUD11.A1k | Sobrevivió a la primera corrida; prueba nueva A1k |
| M101d_pasosIlegiblesOk | AUD11A-R22 | DETECTADO | DETECTADO | AUD11.A1d |  |
| M101e_productoSinDeclarar | AUD11A-R22, AUD10A-R14 | DETECTADO | DETECTADO | AUD11.A1b, AUD11.A1j |  |
| M102a_porcionesSinUnion | AUD11A-R22, AUD9B-R20, AUD10B-R14 | DETECTADO | DETECTADO | AUD11.A2a, AUD11.A2d, AUD11.A2e, AUD11.A3a, AUD11.A3b, AUD11.A2f, AUD11.A3d |  |
| M103a_vinculoSinTope | AUD11A-R22, AUD9B-R20, AUD10B-R14 | DETECTADO | DETECTADO | AUD11.A2d, AUD11.A3a, AUD11.A3b, AUD11.A3c, AUD11.A2f, AUD11.A3d |  |
| M103b_saldoInvisible | AUD11A-R22 | DETECTADO | DETECTADO | AUD11.A3a |  |
| M109a_sinSello | AUD11B-R22, AUD10F-R14 | DETECTADO | DETECTADO | AUD11.B9f, AUD10F.13b |  |
| M109b_noRompeSellos | AUD11B-R22, AUD10F-R14 | DETECTADO | DETECTADO | AUD10F.13b |  |
| M109c_firmaSinRoto | AUD11B-R22, AUD10F-R14 | DETECTADO | DETECTADO | AUD10F.13b |  |
| M109d_sueltaDejaSello | AUD11B-R22, AUD10F-R14 | SOBREVIVE | SOBREVIVE | ninguna falla | Equivalente: refrescaFallo quita los sellos sin registro (defensa doble); ver M109e |
| M110a_ackViejoConfirmaNuevo | AUD11B-R22, AUD10F-R14 | SOBREVIVE | DETECTADO | AUD11.B10o | Rutas reales: equivalente (un acto por registro); lo detecta el montaje B10o |
| M110b_presenciaCierra | AUD11B-R22, AUD10F-R14 | SOBREVIVE | DETECTADO | AUD11.B10j | Sobrevivió a la primera corrida; prueba nueva B10j |
| M110c_restauraSinCancelar | AUD11B-R22, AUD10F-R14 | SOBREVIVE | DETECTADO | AUD11.B10l | Sobrevivió a la primera corrida; prueba nueva B10l (y al escribirla apareció R22-NEW-08) |
| M110d_sinCopiaSinMemoria | AUD11B-R22, AUD10F-R14 | SOBREVIVE | DETECTADO | AUD11.B10n | Sobrevivió a la primera corrida; prueba nueva B10n |
| M110e_reapareceRevive | AUD11B-R22, AUD10F-R14 | DETECTADO | DETECTADO | AUD11.B10f, AUD11.B10j, AUD11.B10l, AUD11.B10m, AUD11.B10p |  |
| M110f_unionNoCancela | AUD11B-R22, r9:TAB-R9, r10:MEZ-R10 | DETECTADO | DETECTADO | AUD11.B10h, R8-01(TAB-R9), R9-01(MEZ-R10) |  |
| M110g_cuarentenaEsBorrado | AUD11B-R22, r8:CUA-R8 | DETECTADO | DETECTADO | AUD11.B10i, R7-07(CUA-R8) |  |
| M112_versionSinRotar | SWR-R22 | DETECTADO | DETECTADO | ejecución | Ajustado a r14 |
| M104a_desconocidoCero | AUD11D-R22, AUD10I-R14 | DETECTADO | DETECTADO | AUD11.D4a |  |
| M104b_minimoSinSigno | AUD11D-R22 | DETECTADO | DETECTADO | AUD11.D4a |  |
| M105a_sinDatoEsSinLimite | AUD11D-R22, AUD9B-R20 | DETECTADO | DETECTADO | AUD11.D5a, AUD11.D5b |  |
| M106a_fallaOculta | AUD11D-R22 | DETECTADO | DETECTADO | AUD11.D6a |  |
| M107a_parcialComoTotal | AUD11D-R22 | DETECTADO | DETECTADO | AUD11.D7a, AUD11.D7b |  |
| M108a_sinDatos | AUD11D-R22 | DETECTADO | DETECTADO | AUD11.D8a, AUD11.D8b |  |
| M108b_sinDia | AUD11D-R22 | DETECTADO | DETECTADO | AUD11.D8c |  |
| M108c_preciosPorId | AUD11D-R22, r5:MENU-R5 | DETECTADO | DETECTADO | AUD11.D8a, R4-09(MENU-R5) |  |
| M111a_sinCongelar | AUD11D-R22, AUD10I-R14 | DETECTADO | DETECTADO | AUD11.D11a |  |
| M111b_sinVersionPub | AUD11D-R22, AUD10I-R14 | SOBREVIVE | SOBREVIVE | ninguna falla | Defensa doble: la clave lleva id(RECETARIO); ver M111e |
| M111c_catalogoSinCongelar | AUD11D-R22, AUD10I-R14 | DETECTADO | DETECTADO | AUD11.D11c |  |
| M111d_catalogoSinVersionPub | AUD11D-R22, AUD10I-R14 | SOBREVIVE | SOBREVIVE | ninguna falla | Defensa doble: la clave lleva id(ct); ver M111f |
| M32a_soloUnaCapa | AUD10H-R14, AUD9A-R20 | DETECTADO | DETECTADO | AUD10H.17a |  |
| M33a_reglaRedundante | AUD10H-R14, AUD9A-R20, AUD11A-R22 | DETECTADO | DETECTADO | AUD11.A1j |  |
| M116_medianocheApagada | AUD11E-R22, AUD10G-R14 | DETECTADO | DETECTADO | AUD11.E16a, AUD11.E16b, AUD11.E16c, AUD11.E16e, AUD10G.16a, AUD10G.16b, AUD10G.16e |  |
| M43_uneLoteSinBaseApagado | AUD9B-R20 | DETECTADO | DETECTADO | AUD9B.11a, AUD9B.11b, AUD9B.11d |  |
| M44v2_sinDisputa | AUD9B-R20, AUD11A-R22 | DETECTADO | (retirado) | — | Retirado: se quitó disputaLoteG (sin llamadas). En la primera corrida lo detectaban solo ayudas de medición |
| M47a_tresViasCopiaInventario | AUD10H-R14, AUD9B-R20 | DETECTADO | DETECTADO | AUD10H.17g-AB, AUD10H.17g-BA, AUD10H.17h |  |
| M47b_nuloEsCambio | AUD9B-R20, AUD10H-R14 | DETECTADO | DETECTADO | AUD10H.17i-ganaA, AUD10H.17j |  |
| M54_revalidaPierdeSinPrecio | AUD9B-R20, AUD11D-R22 | DETECTADO | DETECTADO | AUD11.D6a | No es equivalente (R22-AUD-06) |
| M83_terceraBasePerdida | AUD10B-R14 | DETECTADO | DETECTADO | AUD10.B6b, AUD10.B6c, AUD10.B6i, AUD10.B6i, AUD10.B6k |  |
| M89_sueltaSinFicha | AUD10F-R14 | DETECTADO | DETECTADO | AUD10F.12c |  |
| M89a_sueltaSinCubrir | AUD10F-R14, AUD11B-R22 | DETECTADO | DETECTADO | AUD10F.12a, AUD10F.12b, AUD10F.12e, AUD10F.13a, AUD10F.13b |  |
| M91a_compraSinDia | AUD10G-R14, AUD11D-R22 | SOBREVIVE | SOBREVIVE | ninguna falla | Equivalente observable: sonda de 10 escenarios igual carácter por carácter |
| M94b_firmaSinCuenta | AUD10I-R14 | SOBREVIVE | SOBREVIVE | ninguna falla | Defensa doble esperada; M94c (las dos juntas) se detecta |
| M94c_firmaSinCuentaNiVaciado | AUD10I-R14 | DETECTADO | DETECTADO | AUD10I.18m | Las dos defensas de M94b juntas |
| M94d_sinVaciadoConFirma | AUD10I-R14 | DETECTADO | DETECTADO | AUD10I.18m |  |
| M109e_sueltaSinSelloNiLimpieza | AUD11B-R22, AUD10F-R14 | (nuevo) | DETECTADO | AUD11.B9f | Las dos defensas de M109d juntas |
| M110h_restauraSinSellar | AUD11B-R22, AUD10F-R14 | (nuevo) | DETECTADO | AUD11.B10m | Corrección R22-NEW-08 |
| M110i_restauraQuedaVigente | AUD11B-R22, AUD10F-R14 | (nuevo) | DETECTADO | AUD11.B10p | Corrección R22-NEW-08 (la restauración deja de valer al sellarse) |
| M110j_revisarIdFijo | AUD11B-R22, AUD10F-R14 | (nuevo) | DETECTADO | AUD11.B10p | Corrección R22-NEW-09 |
| M111e_recetarioSinVersionNiIdentidad | AUD11D-R22, AUD10I-R14 | (nuevo) | DETECTADO | AUD11.D11a | Las dos defensas de M111b juntas |
| M111f_catalogoSinVersionNiIdentidad | AUD11D-R22, AUD10I-R14 | (nuevo) | DETECTADO | AUD11.D11c | Las dos defensas de M111d juntas |

Primera corrida: {"DETECTADO":37,"SOBREVIVE":10} · Final: {"DETECTADO":47,"SOBREVIVE":5}

### 18.7 Errores propios de esta ronda (R22-NEW)

| ID | Qué pasó | Cómo se encontró | Corrección |
|---|---|---|---|
| R22-NEW-01 | La huella de R22-AUD-08 incluía los **ids** de `S.precios`. Los precios de referencia online se rehacen con ids nuevos cada vez que se prepara el planificador, así que el menú por tienda se rechazaba **siempre** («cambiaron tus pagos…») | Primera pasada: MENU-R5 R4-09 PASS → FAIL, comparado por ID | Huella por contenido sin id y en cualquier orden. Prueba nueva: control de D8a. Mutante M108c |
| R22-NEW-02 | Un integrante borrado en una pestaña y con alergia nueva («maní») en la otra se **conservaba** en la unión (regla de seguridad), pero el acto de borrado seguía anotado. `sellaLocal` lo tomaba por una copia antigua que reaparece y lo quitaba: la alergia se perdía tras recargar y en el tercer equipo | Primera pasada: TAB-R9 caso 8 y MEZ-R10 caso 6 PASS → FAIL | Al **aplicar** una unión que conserva un registro de seguridad, se cancela ESE acto (identidad del acto, no presencia). Prueba nueva: B10h. Mutante M110f |
| R22-NEW-03 | El lugar del plan que sale por **cuarentena** quedaba anotado como acto de borrado de la persona y terminaba borrando, en los tres equipos, la comida que otro equipo había puesto en ese lugar | Primera pasada: CUA-R8 «reemplazada» PASS → FAIL | La cuarentena lleva su propio registro y no anota un borrado. Prueba nueva: B10i. Mutante M110g |
| R22-NEW-04 | Un comentario `//` puesto a mitad de línea en la prueba 31 tapó `await prep(D.A.pag); await prep(D.B.pag);`. Es el mismo tipo de error que en la ronda anterior | Primera pasada: AUD10F 18 FAIL con `__p10f is not defined` | Corregido. Se revisaron todas las líneas agregadas desde `19cc874`: ningún otro código después de `//` |
| R22-NEW-05 | D11a usaba «Crema de lentejas rojas y zanahoria», que pide licuadora, así que no salía «compatible» por eso y no por la leche: la prueba no probaba lo que decía | Primera pasada: D11a FAIL | Usa «Cazuela de vacuno», sin equipos especiales |
| R22-NEW-07 | Primera versión de D11c: en la base, el reemplazo del catálogo se hacía con `CATALOGO = x` sin vaciar el índice `CAT_ID`. Por eso la base fallaba por un error de la prueba (Explorar y el cálculo directo daban 383) y no por el defecto. El JSON de esa primera corrida se sobrescribió y no se conserva; los valores quedan anotados aquí | Al leer el detalle: `k1 = k1d = 383` | La prueba vacía `CAT_ID` en la base, igual que `ponCatalogo` en el candidato. Ahora la base falla por la razón correcta (483 frente a 1) |
| R22-NEW-06 | La prueba antigua E.26.2 y una de pytest esperaban el contrato anterior (máximo guardado); se vieron recién en la regresión completa | Primera pasada | Adaptadas por el contrato R22-AUD-05, con la condición antigua como negativa (E.26.2b) |
| R22-NEW-08 | **Falla de la app que ya estaba en `aafe390`**: restaurar un eliminado en una pestaña mientras otra pestaña abierta del mismo teléfono sincroniza primero perdía la restauración (la marca de restauración vivía solo en la pestaña que restauró) | Etapa 3, al escribir la prueba que mata el mutante M110c (B10m) | `restauraBorrado` sella el registro vivo en el estado compartido; `sellaLocal` suelta la marca cuando ya está sellado. Prueba B10m. Mutantes M110h y M110i |
| R22-NEW-09 | Restaurar, volver a borrar e importar un respaldo con la misma versión: la copia se quitaba bien, pero no quedaba «por revisar», porque la lápida de la entrada ya restaurada la ocultaba | Etapa 3, prueba nueva B10p (fallaba en el candidato `84bb440`: `n1 = n0 = 0`; diagnóstico en `corridas/etapa3_sobrevivientes/b10p_diagnostico_*`) | Id libre `~n` para la entrada nueva, reconocida sin duplicar por su id de origen. Mutante M110j |
| R22-NEW-10 | En el análisis de la etapa 2 escribí que `refrescaFallo` nunca recibía los sellos huérfanos. Era **falso**: `refrescaFallo` llama a `leeRegistrosFallo(hu)` y los quita. Por eso M109d sobrevivía | Sonda `m109d_sello_huerfano.js` sobre el mutante | Se corrigió la nota: M109d es una defensa doble; M109e quita las dos y lo detecta B9f |
| R22-NEW-11 | Errores al escribir pruebas de la etapa 3, encontrados antes de usarlas como evidencia: (a) la primera versión de B10l ponía el error 500 en la primera subida, que era de «prefs», y la de «recetas» nunca corría (id nulo); (b) la primera versión de A1k usaba «crema de zanahoria» y no distinguía M101c; (c) las pruebas nuevas quedaron primero dentro del cuerpo de la función `dosPestanas` (`node --check` no lo detecta) | Al leer el detalle de cada corrida exploratoria | (a) el 500 va solo a la subida de «recetas»; (b) frases con «Choclo QA22» (sonda de 18 frases); (c) insertadas al final del grupo. Las corridas exploratorias se conservan |

Lección:
- las correcciones de R22-AUD-08 y R22-AUD-10 pasaban sus pruebas propias y rompían comportamientos ya validados;
- por eso la regresión completa se compara por ID y no solo por totales: los totales de la primera pasada (PASS 2.336) escondían
  4 regresiones reales.

### 18.8 Riesgos

- **Vocabulario de los pasos (R22-01):** la regla es acción + objeto + alcance, pero las palabras que reconoce son las de la app. Una
  forma regional desconocida sigue la regla general y no se amplía por intuición. Sospecha abierta: S-R22-01.
- **Intenciones de borrado (R22-10):**
  - probado con el servidor del repositorio sobre SQLite en memoria, no con D1;
  - la restauración ahora se sella en el momento (R22-NEW-08). Si otro EQUIPO borra el mismo registro después, gana el sello mayor,
    como cualquier otro cambio; no se probó con relojes de equipos muy distintos más allá de B10d;
  - los ids «~n» de «por revisar» (R22-NEW-09) dependen de las lápidas que este equipo conoce de esa lista; dos equipos que todavía no
    se han sincronizado pueden ver la misma copia como entradas separadas hasta la próxima sincronización (se ve dos veces, no se pierde);
  - B10o prueba una defensa que hoy ninguna ruta usa (dos actos del mismo registro a la vez);
  - el orden real de las respuestas de Cloudflare y las reconexiones de un teléfono pueden no coincidir.
- **Marcas de fallo (R22-09):** probadas en Chromium. Safari en iPhone limpia el almacenamiento con otras reglas: no se probó.
- **Inmutabilidad (R22-11):** un código futuro que intente cambiar una receta en su lugar recibe un `TypeError` en modo estricto, o un
  cambio que no se aplica en modo no estricto. Es intencional, pero puede ocultar un error de programación. Las pruebas D11a lo vigilan.
- **Versión (R22-12):**
  - la rotación se probó sirviendo `aafe390` y el candidato aislados;
  - el comportamiento real de Cloudflare (caché del borde, encabezados) no se probó, porque está prohibido desplegar.
- **Pruebas que dependen del momento:** frente a M89a y M47b, AUD10F.12e y AUD9B.11e detectan el mutante en unas corridas y en
  otras no (18.6). En el candidato pasan siempre, pero eso no prueba que el candidato sea correcto en todos los órdenes: lo cubren
  las pruebas que fijan el orden (12a, 12b, 13a, 13b, 17i-ganaA/ganaB, 17j). Un teléfono real puede dar otros órdenes.
- **Rendimiento:** medido en el Chromium del contenedor (D11b: mediana 2 ms, p90 4 ms); falta un teléfono físico.

### 18.9 Decisiones que necesitan al propietario (o al auditor)

| ID | Pregunta | Qué hace hoy la app | Opción segura si no se decide |
|---|---|---|---|
| D-R22-01 | En Explorar, un ingrediente sin precio de **menos de 3 g**, o de la lista «no se cobra» (sal, agua, especias…), ¿cuenta como «precio que falta» («≥ $X»)? | No cuenta: el costo sale exacto (código anterior, sin cambios). 112 recetas del recetario | Mostrar «≥» también en esos casos. Cambia la tarjeta de esas 112 recetas |
| D-R22-02 | Un registro de seguridad (integrante, alergia) que vuelve en una copia antigua después de un borrado confirmado, ¿se conserva para revisar o se borra? | Queda «por revisar» (no se borra en silencio ni revive) | Igual que hoy |
| D-R22-03 | Sin espacio de almacenamiento, la marca de fallo queda solo en la memoria de la pestaña (el navegador pregunta antes de cerrar). ¿Es suficiente? | Así | Igual que hoy, más un aviso permanente |
| S-R22-01 | «Agrega choclo cremoso.» sin el choclo cremoso declarado, con alergia a leche: ¿«sin confirmar»? | Se aprueba («cremoso» como adjetivo del choclo) | «Sin confirmar» (habría que ampliar el vocabulario: el mandato pide no hacerlo por intuición) |
| (vigentes) | D-R21-02 a 06, política de frescos (necesita un profesional), D1 real, protocolo nutricional | Sin cambios | — |

Nota sobre intenciones de cuarentena «espurias»:
- el código intermedio de esta ronda (`fd00530` y `601964e`) anotaba la cuarentena como borrado;
- esos commits nunca se publicaron, así que no hay datos reales con esas intenciones;
- no hace falta una migración.

### 18.10 Validaciones externas o físicas que siguen pendientes (Etapa 4)

No se desplegó nada. No se puede afirmar que la app se pueda publicar ni dar una fecha. Pendientes:
1. sincronización con el **D1 real** de Cloudflare, en un entorno de prueba separado (necesita autorización: NOT_RUN);
2. **teléfonos físicos** (Android e iPhone): marcas de fallo, intenciones de borrado, formulario a medianoche, rendimiento de Explorar,
   actualización del service worker con una pestaña vieja abierta;
3. **Safari / WebKit** y lectores de pantalla reales (VoiceOver, TalkBack, NVDA): BLOCKED;
4. revisión **profesional** de la política de frescos sin etiqueta (R21-AUD-02) y de cualquier protocolo nutricional;
5. actualización real en Cloudflare (`aafe390` → candidato), con usuarios reales: la autorización es del propietario;
6. respuesta del auditor sobre 18.4 (ID de la diferencia 12/9 frente a 13/8) y sobre D-R22-01 y S-R22-01.

### 18.11 Tamaños

Medido con `node scripts/tamano_html.mjs`; límite de 2 MiB = 2.097.152 bytes, exigido por `tests/test_db.py`.

| Archivo | Bytes | % de 2 MiB | Cambio en esta ronda |
|---|---|---|---|
| `app/Mi alimentacion v1.4.html` | 1.316.193 | 62,76 % (quedan 780.959) | +37.899 (aafe390: 1.278.294; 60,95 %) |
| `app/datos/incrustados.js` | 1.336.030 | 63,71 % | sin cambio (huella `86f0cfb184c7`) |
| `app/sw.js` | 9.014 | 0,43 % | solo la versión |
| `app/integridad.json` | 478 | 0,02 % | regenerado |
| `app/index.html` · `manifest.webmanifest` | 513 · 614 | 0,02 % · 0,03 % | sin cambio |
| `app/datos/catalogo.json` | 4.516.202 | (se descarga aparte) | sin cambio |
| `app/datos/supermercados.json` | 8.900.513 | (se descarga aparte) | sin cambio |
| `app/datos/recetas_fotos.json` · `precios_alimento.json` · `odepa.json` · `fotos_piloto.json` | 313.650 · 81.317 · 26.210 · 832 | — | sin cambio |
| **HTML + módulo que se carga con él** | 2.652.223 | — | +37.899 |

- De lo que creció el HTML, la mayor parte son comentarios que explican cada corrección: los comentarios de bloque suman hoy 286.719
  bytes (aproximado).
- No se volvió al HTML único: los datos siguen en los módulos.

## 19. Auditoría 12: mandato de estabilización (hallazgos R23-AUD-01 … 12)

Mandato completo, tal como llegó: `qa/fase3/regresion_r14/auditoria_12/MANDATO_AUDITORIA_12.txt`.

Versión auditada por ChatGPT (el «candidato» de la auditoría 11):
- código `6b12c20`, evidencia `af77c99`;
- HTML `0bb3de5f3de97aa7da9580ba9ecef21df0fcc396bb2b4938199c1f35dacd51f6` (1.316.193 bytes), `VERSION_APP` 2026-12-30-r14,
  `sw.js` ma-2026-12-30-r14;
- base anterior: `aafe390` (HTML `a0b37a5e…`).

Versión entregada en esta ronda:
- rama `qa/fase-3-p0` (PR #4, **en borrador**);
- HTML final `19d1f96197fad801dac1b2f93b6843bacbc787c423feb0d185c2f81f578fc94f` (1.350.071 bytes), commit `961ea72`. `VERSION_APP` 2026-12-31-r15 y `sw.js` ma-2026-12-31-r15;
- punto de restauración: rama `respaldo/antes-auditoria12` (= `af77c99`, código `6b12c20`).

En esta sección:
- «antes» = `6b12c20`, el candidato auditado, copiado sin cambios en un directorio aparte;
- «después» = el HTML final;
- «la base» = `aafe390`, solo cuando el auditor la cita.

Reglas del mandato que se respetaron:
- no se fusionó, no se publicó, no se desplegó y no se tocó el PR #5. La autorización permanente de publicación (2026-12-14) **no** se
  usó, porque este mandato lo prohíbe;
- no se usó D1 de producción. El servidor de las pruebas es el `worker/` del repositorio sobre SQLite en memoria; no es D1;
- solo datos sintéticos (ids `qa23-…`); ninguna credencial;
- `PROTOCOLO_NUTRICIONAL` sigue en `null` y `PROTO_MINIMO_GLOBAL` sigue sin definirse. No hay metas ni déficit para perfiles
  protegidos. No se rebajó la suficiencia por precio. No se cambió ninguna tolerancia;
- sin funciones nuevas. D-R21-03 se mantiene: no existe «anular consumo»;
- `app/datos/incrustados.js` y `app/datos/catalogo.json` sin cambios: `node scripts/integridad.mjs --verificar` → `"ok": true` antes
  de cada commit;
- los IDs son **exactamente** R23-AUD-01 … 12. Los errores propios llevan R23-NEW-xx (19.8);
- ninguna prueba se quitó. Cada prueba histórica que cambió está en `auditoria_12/CAMBIOS_PRUEBAS_HISTORICAS.md`, con su diff y la
  entrada original conservada como negativa;
- las primeras corridas se conservan tal cual, también las que fallaron por errores del montaje de la prueba.

Método, el mismo para cada hallazgo:
1. escribir la prueba negativa **antes** de corregir, con lo esperado escrito a mano en su texto;
2. correrla sobre `6b12c20` y guardar la salida (`auditoria_12/corridas/*_candidato_6b12c20.json`). Si no falla, es «NO REPRODUCIDO»;
3. corregir la causa en el motor común, para todas las rutas que lo usan;
4. controles positivos, rutas de interfaz con clic real y recarga;
5. mutantes que deshacen cada corrección (19.6);
6. regresión completa, comparada comprobación por comprobación (19.5).

Commits (todos en `qa/fase-3-p0`):

| Commit | Bloque | Hallazgos |
|---|---|---|
| `9a11330` | A: pasos de receta (negación, nombre del plato, artículo sin antecedente, choclo cremoso) | 01, 02, 03 |
| `d48a1e7` | B: gramos por unidad de cada evento, fijos al nacer | 04 |
| `ef94785` | C: huella completa de la ventana, marca de fallo condicional, restauración en etapas, NEW-09 | 05, 06, 10 |
| `4cfe46a` | D: cantidades y porciones inválidas, ingredientes sin precio, macros por dimensión | 07, 08, 09 |
| `961ea72` | E: versión rotada (HTML y SW juntos), pruebas débiles reforzadas, conteo por ID, herramientas de mutación y rendimiento | 11, 12 |
| `71630bb` | cierre 1/2: pytest (R23-NEW-14), C5f y las 7 pruebas por los sobrevivientes de mutación (A2d, A2e, B1k, B1l, D6h, D6i, D6j), evidencia de regresión, mutación y sondas | 02, 04, 05, 06, 11 y R23-NEW-14 |
| (el commit que agrega esta sección) | cierre 2/2: rendimiento, registro §19, documentos y prompt | 06, 07, 11, 12 |

El HTML cambió por última vez en `961ea72` (la rotación de versión). La regresión, la mutación y el rendimiento de 19.5–19.7 son sobre
ese HTML. Los dos commits de cierre solo tocan pruebas, herramientas, evidencia y documentos.

### 19.1 Resumen por estado

| ID | Prioridad | Título | Estado |
|---|---|---|---|
| R23-AUD-01 | P0 | Negación que reconoce un alérgeno ya usado u opcional como ausente | CERRADO (motor, 9 rutas y Explorar); revisión profesional del vocabulario: PENDIENTE EXTERNO |
| R23-AUD-02 | P0 | Nombre de receta usado como prueba de ingrediente declarado | CERRADO (motor y rutas); recetas importadas con el botón: sin prueba propia (19.9) |
| R23-AUD-03 | P0 | Artículo hace pasar producto no declarado; choclo cremoso (S-R22-01) | CERRADO (motor y rutas); revisión profesional: PENDIENTE EXTERNO |
| R23-AUD-04 | P0 | Evento anterior gana gramos al cambiar gramosPorUnidad | CERRADO (motor, formulario real, recarga, importar, sincronización en los dos órdenes) |
| R23-AUD-05 | P1 | Ventana obsoleta por verificación y reserva de inventario | CERRADO (motor, ventana real y montos del mandato en C5f) |
| R23-AUD-06 | P0 | Desaparece la única marca durable de un fallo nuevo al soltar una antigua | **PARCIAL**: la intercalación del auditor quedó cerrada; quedan dos ventanas más estrechas (sonda de cierre, 19.2) |
| R23-AUD-07 | P1 | Cantidad inválida en Explorar convertida en cero, negativo o exactitud ficticia | **PARCIAL**: Explorar cerrado; Mis recetas sigue con «porciones ‖ 1» (R23-NEW-13) |
| R23-AUD-08 | P1 | NO_COSTEA y menos de 3 g sin precio presentan total exacto | CERRADO sin política nueva (incertidumbre: total NULL y «≥»); D-R22-01 sigue con el propietario |
| R23-AUD-09 | P1 | Macros parciales aparecen como ceros exactos en Explorar | CERRADO (Explorar, ficha, Mis recetas, Diario, Inicio, informe, menú) |
| R23-AUD-10 | P0 | Restauración se sella antes de persistir el dato | CERRADO en el entorno de prueba (Chromium, SQLite en memoria); D1 real y cierre en teléfono: PENDIENTE EXTERNO |
| R23-AUD-11 | P2 | Clasificación agregada errónea, controles débiles y mutantes | CERRADO para el conteo y los refuerzos; mutantes en 19.6 |
| R23-AUD-12 | P1 | Caché y validación externa | PENDIENTE EXTERNO (rotación hecha y probada servida aislada; sin despliegue; Safari/iOS y teléfonos sin probar) |

«CERRADO» quiere decir que hay:
- una prueba negativa que falla en `6b12c20` y pasa en el HTML final;
- controles positivos con lo esperado escrito a mano;
- las rutas listadas, con clic real donde se indica;
- mutantes que deshacen la corrección y se detectan (19.6).

No quiere decir que la app esté terminada, ni que se pueda publicar, ni que un teléfono real se comporte igual.

### 19.2 Ficha por hallazgo (tabla R23-AUD-01 … 12 del mandato, §6.8)

Cada ficha tiene los campos que pide el mandato:
- texto íntegro del mandato;
- prioridad y estado;
- entrada exacta;
- observado antes (`6b12c20`) y después;
- esperado independiente;
- causa;
- archivo:línea (del HTML final);
- negativa, control, mutante, rutas y riesgo.

Las pruebas están en `qa/fase3/r14/40…46_auditoria12*.mjs`. Sus corridas sobre `6b12c20` y sobre el arreglo están en
`auditoria_12/corridas/`.

#### R23-AUD-01 — P0 — NEGACIÓN QUE RECONOCE UN ALÉRGENO YA USADO U OPCIONAL COMO AUSENTE

Texto del mandato, íntegro:

> R23-AUD-01 — P0 — Negación que reconoce un alérgeno ya usado u opcional como ausente
> Estado ABIERTO. Confirmado motor.
> Líneas 11161–11199 (PON_TOK, ENTRE_NEG, TRAS_NEG, negacionAlcanza), 11244–11270 (pasoAgrega).
> Entrada exacta: adulto, alergia leche; único ingrediente zanahoria 100 g; receta «Crema de zanahoria»; paso «No agregues leche porque ya la echaste.» Observado base y candidato: compatible. Esperado sin confirmar, no recomendado. «No hace falta agregar leche.» también compatible; no es prohibición inequívoca y puede expresar opcionalidad.
> Causa: acepta porque/ya/para y no modela referencia pronominal a ingrediente previo, ni diferencia opcionalidad de ausencia. No reparar frases literales. Distinguir prohibición, ingrediente previo, acción posterior, condición, sustitución y referencia. Frente a contradicción o ambigüedad, no confirmar. Negativas: «No añadas leche porque la incorporaste antes», «No agregues más leche», «No agregues leche todavía», «Es opcional agregar leche», «No agregues leche; vierte crema». Controles: «No agregar leche.», «Agrega agua.», «No uses leche; incorpora agua.», «Tritura hasta formar una crema espesa». Si ingrediente consta, una negación en pasos no borra su presencia. Verificar tarjeta, detalle, Explorar, plan, tienda, sustituto, menú, Diario y exportación. No bloquear por otros motivos (equipos, envase, precio). Mutar regla de referencia pronominal y opcionalidad.

- **Estado:** CERRADO (motor, rutas y Explorar). La revisión profesional del vocabulario sigue PENDIENTE EXTERNO.
- **Entrada exacta:** adulto con alergia a leche; único ingrediente zanahoria 100 g; receta «Crema de zanahoria»; paso «No agregues leche
  porque ya la echaste.». También «No hace falta agregar leche.».
- **Observado antes:** compatible. La sonda `reproduccion/sondas/r23_01_03.js` (23 frases del mandato, esperado escrito a mano) da
  12 de 23 correctas en `6b12c20` y 8 de 23 en `aafe390`. Para R23-01: 8 de 11 en `6b12c20`.
- **Esperado independiente:** sin confirmar (desconocido), no recomendada.
- **Observado después:** las 23 de 23. Para la frase del auditor: «desconocido», con el motivo «receta que se contradice: los pasos
  agregan leche (…) y no está en los ingredientes».
- **Causa:** una negación valía por estar escrita, aunque el resto de la frase dijera que el alimento ya iba («porque ya la echaste»,
  «la incorporaste antes») o que era opcional. «No hace falta» y «Es opcional» se leían como prohibición.
- **Corrección** (`app/Mi alimentacion v1.4.html`): la negación solo vale si es FIRME (`negacionFirme`, línea 11388). No es firme si la
  frase o el paso:
  - habla de tiempo o condición («todavía», «si», «opcional»);
  - dice que el alimento ya se agregó;
  - lo retoma con un pronombre («agrégala»);
  - lo agrega en la frase siguiente.
  «No hace falta», «No es necesario» y «Es opcional» ya no son prohibiciones. Lo usa `pasoAgrega` (línea 11468).
  No es una lista de frases: es la regla de alcance.
- **Negativa:** AUD12.A1a (montaje del auditor), A1b (las 5 negativas del mandato) y A1d (hogar: la alergia es de un integrante y la
  exclusión «crema» de otro). FAIL en `6b12c20`, PASS en el final.
- **Control:** AUD12.A1c. «No agregar leche.», «Agrega agua.», «No uses leche; incorpora agua.», «Tritura hasta formar una crema
  espesa», «Nunca agregues leche.» y «No agregues leche porque se corta.» se aprueban. Si el ingrediente está declarado, la negación de
  los pasos no lo borra. PASS en las dos versiones, como se espera de un control.
- **Rutas:** AUD12.A4a y A4b (FAIL → PASS):
  - plan manual y semana guardada;
  - sugerencias para cambiar una comida (sustituto);
  - planificador general y por tienda;
  - tarjeta y detalle de Recetas;
  - Diario y texto para compartir (exportación);
  - Explorar: filtro «compatibles», tarjeta y cálculo directo.
  No se bloquea por otro motivo: el motivo nombra la leche (A4a compara el motivo).
- **Diferencial sobre los datos reales:** 1.560 recetas × 9 hogares, 0 cambios de veredicto (`corridas/dif_recetario_bloqueA.json`).
- **Mutantes:** M123a (negación sin firmeza) y M123b (opcional = prohibición), más los históricos M101a–e y M33a. Resultado en 19.6.
- **Riesgo:** el vocabulario de verbos y palabras es el de la app. Una expresión regional que no conoce no se aprueba por intuición:
  sigue la regla general (sin confirmar si es ambigua). Falta la revisión profesional de esa regla (PENDIENTE EXTERNO).

#### R23-AUD-02 — P0 — NOMBRE DE RECETA USADO COMO PRUEBA DE INGREDIENTE DECLARADO

Texto del mandato, íntegro:

> R23-AUD-02 — P0 — Nombre de receta usado como prueba de ingrediente declarado
> Estado ABIERTO. Confirmado motor.
> Líneas 10864–10867 desambiguaPaso; 11227–11236 lecturaPasos, decl.
> Entrada adulto alergia leche, receta «Arroz con leche de coco», único ingrediente Arroz 100 g, paso «Agrega leche de coco.»; otro caso mismo contenido con nombre «Arroz blanco». Candidato: primer compatible, segundo desconocido. Esperado ambos desconocidos hasta que el producto añadido esté realmente declarado y tenga la evidencia exigida. Título no acredita composición, cantidad ni etiqueta.
> Causa decl concatena nombre desambiguado con ingredientes. Solución: separar ingrediente comprobado de nombre del plato y preparación producida en pasos anteriores. Control positivo con bebida de coco realmente declarada y válida para restricción (no presumir por nombre); cambio de nombre sin tocar ingredientes mantiene veredicto. Variantes de envase, marcas, recetas importadas, etiqueta cambiada, producto declarado pero desconocido. Mutante autoriza por coincidencia de nombre. Si composición declara alérgeno, bloquear incluso nombre vegetal.

- **Estado:** CERRADO (motor y rutas).
- **Entrada exacta:** adulto con alergia a leche; receta «Arroz con leche de coco»; único ingrediente Arroz 100 g; paso «Agrega leche de
  coco.». El mismo contenido con el nombre «Arroz blanco».
- **Observado antes:** «Arroz con leche de coco» compatible y «Arroz blanco» desconocido (sonda: 1 de 2 correctas en `6b12c20`, 0 de 2
  en `aafe390`).
- **Esperado independiente:** los dos desconocidos, hasta que la bebida esté declarada y tenga la evidencia que se exige.
- **Observado después:** los dos «desconocido».
- **Causa:** el texto «declarado» juntaba el nombre del plato con los ingredientes, así que el nombre acreditaba una composición.
- **Corrección:** el nombre del plato ya no cuenta como ingrediente declarado. Solo la cabeza del nombre identifica el plato
  (`lecturaPasos`, línea 11456; `desambiguaPaso`, línea 11051).
- **Negativa:** AUD12.A2a (montaje del auditor) y A2b. A2b prueba las variantes:
  - «Agrega una lata de leche de coco.»;
  - «Agrega leche de coco Marca QA.»;
  - el nombre «Leche de coco con arroz»;
  - una «Bebida de coco QA23» declarada pero sin composición conocida.
  FAIL en `6b12c20`, PASS en el final.
  Escrita DESPUÉS de la primera corrida de mutación, porque M123d sobrevivía: AUD12.A2d. «Sirve la crema.» cuenta como el plato
  solo si «crema» es la PRIMERA palabra del nombre. En «Arroz con crema» (sin crema declarada) no se aprueba; en «Crema de
  zanahoria» con la zanahoria declarada se aprueban «Sirve la crema.» y «Sirve la crema de zanahoria.»; «Sirve la crema de leche.»
  no se aprueba. PASS en el final; en `6b12c20` FAIL por el control («Sirve la crema.» en «Crema de zanahoria» quedaba desconocido).
  A2d NO detectó M123d (segunda corrida): «Arroz con crema» ya se rechaza por el nombre («con crema»), así que no llega a la regla
  del plato. La sonda `reproduccion/sondas/m123d_plato_otra_palabra.js` (salidas `m123d_plato_otra_palabra_final.json` y
  `_mutante.json`) encontró la entrada que separa: en «Sopa con crema de zanahoria», «Sirve la crema de zanahoria.» y «Sirve la
  crema.» quedan desconocidos en el final y COMPATIBLES con el mutante. Con eso se escribió AUD12.A2e (las dos no se aprueban;
  control: los mismos pasos en «Crema de zanahoria» sí). PASS en el final; en `6b12c20` FAIL («Sirve la crema de zanahoria.» en
  «Sopa con crema de zanahoria» se aprobaba: el mismo defecto). A2d y A2e no están en los conteos de la regresión (19.4): se
  corrieron aparte (`corridas/aud12ab_tras_mutacion_*` y `corridas/aud12ad_tras_mutacion2_*`).
- **Control:** AUD12.A2c. Con «Bebida de coco QA23» declarada (coco y agua) y su etiqueta revisada, la receta se aprueba con los dos
  nombres: cambiar el nombre no cambia el veredicto. Además:
  - si después la etiqueta cambia («leche en polvo»), deja de aprobarse;
  - una «Bebida de almendra QA23» cuya composición declara leche bloquea, aunque el nombre sea vegetal.
- **Rutas:** las de R23-01 (AUD12.A4a y A4b).
- **Mutantes:** M123c (el nombre declara) y M123d (el plato por cualquier palabra del nombre). Resultado en 19.6.
- **Riesgo:** las recetas importadas usan el mismo motor (`compatibilidad`), pero no hay una prueba que pase por el botón de importar
  receta con este caso (19.9).

#### R23-AUD-03 — P0 — ARTÍCULO HACE PASAR PRODUCTO NO DECLARADO Y CHOCLO CREMOSO (S-R22-01)

Texto del mandato, íntegro:

> R23-AUD-03 — P0 — Artículo hace pasar producto no declarado y choclo cremoso (S-R22-01)
> Estado ABIERTO. Confirmado motor.
> Líneas 10842–10867 AMBIGUO_RE/desambiguaPaso; 11252–11270 excepción ARTICULO_FIN y md.
> Entrada: alergias trigo y leche, ingrediente único «Choclo QA22» 100 g, receta «Choclo QA22». Candidato: «Agrega choclo cremoso.» compatible; «Agrega pasta de choclo.» desconocido; «Agrega la pasta de choclo.» compatible; «Añade la harina de choclo.» compatible; «Cubre con la pasta de choclo.» compatible; «Muele el choclo hasta formar una pasta de choclo.» compatible.
> Esperado: producto añadido no declarado queda sin confirmar con o sin artículo. La pasta producida por el único ingrediente conocido sí es control positivo. «Choclo cremoso» podría ser formulado; no afirmar que contiene leche/trigo, sino composición desconocida.
> Causa: artículo tomado por prueba de referente sin formación previa; marca §nd conserva una palabra, pero choclo cremoso carece de términos literales de leche/trigo y pasa. Solución: modelar referentes comprobados, procesamiento y productos no declarados de forma conservadora, no lista de frases. Negativas «Añade la harina de choclo que compraste», «Abre el tarro de choclo cremoso y agrégalo», «Vierte esta pasta de choclo». Positivo dos pasos «Muele el choclo hasta formar una pasta de choclo.» y «Cubre con la pasta de choclo»; otro positivo harina declarada y revisada. AUD11.A1k acepta «cubre con la pasta» sin antecedente: ajustar control para incluir formación previa y conservar entrada original como nueva negativa, documentar contrato. Revisar [] y pasos vacíos/incompletos: distinguir dato ausente de composición verificada. Todas rutas y mutantes de referencia/acción. Revisión profesional pendiente.

- **Estado:** CERRADO (motor y rutas). La revisión profesional sigue PENDIENTE EXTERNO.
- **Entrada exacta:** alergias a trigo y leche; único ingrediente «Choclo QA22» 100 g; receta «Choclo QA22». Pasos «Agrega choclo
  cremoso.», «Agrega pasta de choclo.», «Agrega la pasta de choclo.», «Añade la harina de choclo.», «Cubre con la pasta de choclo.» y
  «Muele el choclo hasta formar una pasta de choclo.».
- **Observado antes:** todas compatibles menos «Agrega pasta de choclo.» (sonda: 3 de 10 correctas en `6b12c20`, 2 de 10 en
  `aafe390`).
- **Esperado independiente:**
  - un producto agregado que no está declarado queda sin confirmar, con artículo o sin él;
  - la pasta que se forma con el único ingrediente conocido sí es un control positivo;
  - «choclo cremoso» puede ser un producto formulado: composición desconocida. No se afirma que tenga leche o trigo.
- **Observado después:** 10 de 10 como se esperaba.
- **Causa:** el artículo («la pasta») se tomaba como prueba de que la cosa ya existía, aunque nada la hubiera formado antes. «Choclo
  cremoso» no tiene palabras de leche ni de trigo y pasaba.
- **Corrección:**
  - «la pasta de choclo» vale solo si está declarada, o si antes se formó o procesó con ese alimento y nada dice que se compró
    («tarro», «que compraste»);
  - un producto nombrado en los pasos y no declarado queda sin confirmar;
  - «Agrega» sin objeto también.
  Líneas 11406 y 11500 (`ARTICULO_FIN`) y la lectura de referentes en `pasoAgrega` (11468 y siguientes).
- **Negativa:** AUD12.A3a (montaje del auditor), A3b (las 3 negativas del mandato y la de una sola alergia) y A3d. A3d cubre los pasos
  vacíos o incompletos: «Agrega» o «Añade 100 ml de» sin objeto no se aprueban. FAIL en `6b12c20`, PASS en el final.
- **Control:**
  - AUD12.A3c: los dos pasos «Muele el choclo hasta formar una pasta de choclo.» y luego «Cubre con la pasta de choclo.» se aprueban;
    también la harina declarada y revisada;
  - A3d: sin pasos ([] o «») la receta se juzga por los ingredientes declarados. Un dato ausente no es una composición verificada.
- **Contrato cambiado:** AUD11.A1k aceptaba «Cubre con la pasta de choclo» sin antecedente. Ahora el control incluye la formación previa,
  y la entrada original se conserva como negativa. Lo mismo con AUD10.A5g c11 y AUD11.A1d. Detalle y diff en `CAMBIOS_PRUEBAS_HISTORICAS.md`.
- **Rutas:** las de R23-01 (AUD12.A4a y A4b, con «Agrega choclo cremoso.»).
- **Mutantes:** M123e (el artículo basta) y M123f (lo comprado cuenta como formado). Resultado en 19.6.
- **Riesgo:** S-R22-01 queda resuelta con el criterio del auditor: desconocido, sin atribuir el alérgeno. Falta la revisión profesional
  de frescos y procesados (19.10).

#### R23-AUD-04 — P0 — EVENTO ANTERIOR GANA GRAMOS AL CAMBIAR GRAMOSPORUNIDAD

Texto del mandato, íntegro:

> R23-AUD-04 — P0 — Evento anterior gana gramos al cambiar gramosPorUnidad
> Estado ABIERTO. Confirmado motor; edición de factor existe en interfaz (5916/5955), secuencia completa por recorrer.
> Líneas 3116 gramosLote; 3171–3182 gramosEventos; 3184–3204 usosPlanLote; 3333 corrigeCantidadLote.
> Entrada: alimento a con gramosPorUnidad=100; lote {id:"l",alim:"a",cantidad:0,unidad:"un",base:{ep:"B",c:1},consumos:{e:1},planUsos:{e:{f:"2027-01-04",ref:"0|Almuerzo",g:200}}}. El vínculo pide 200g, se consumió 1 unidad que equivalía a 100g. Candidato antes de edición: e=100, acredita 100, sobreEvento=100. Editar solo alimento.gramosPorUnidad=200 sin nuevo consumo. Después e=200, acredita 200, sobreEvento=0. Esperado: mantener los 100g históricos o indeterminado si no se pueden probar; jamás acreditar 100g adicionales sin evento.
> Causa: convierte consumos y versiones con el factor ACTUAL, aunque incG conserva parte de la historia y max toma el mayor. Solución: almacenar magnitud física, unidad y factor conocido por evento cuando nace; migraciones antiguas sin evidencia histórica = desconocido/por revisar. Corrección explícita trazable, no reasignación. UI: alta 100g/un, compra y consumo, editar a 200g/un, recargar, importar, sincronizar en ambos órdenes. Control nueva unidad consumida después de cambio, cambio g/kg/l, cantidad exacta. Probar incG, disputas, dos ingredientes, varios lotes y eventos duplicados. Propiedades: no exceder consumo/capacidad histórica; conmutativa, asociativa, idempotente. Mutante lee factor actual.

- **Estado:** CERRADO.
- **Entrada exacta:** la del mandato. Alimento a de 100 g por unidad; lote {cantidad 0 un, base 1 un, consumo e = 1 un, vínculo con
  el almuerzo de 200 g}. Después se cambia solo `gramosPorUnidad` a 200.
- **Observado antes** (AUD12.B1a en `6b12c20`): el consumo pasaba de 100 a 200 g y se acreditaban 100 g más sin ningún evento nuevo.
- **Esperado independiente:** se mantienen los 100 g históricos. Si no se puede probar, queda indeterminado. Nunca se acreditan
  gramos de más.
- **Observado después:** 100 g acreditados con 50, 100, 200 o 400 g por unidad.
- **Causa:** los consumos, reservas y disputas en unidades se convertían a gramos con el factor de HOY.
- **Corrección:**
  - cada evento en unidades guarda su factor al nacer (`registraConsumo`, línea 3418, anota `factorEv[ev]`);
  - `factorEvDe` y `gramosEvento` (3174–3175) lo usan;
  - `gramosEventos` (3238), las disputas, `usosPlanLote`, `cuentasLote` y `gramosDeInc` usan el factor de cada evento;
  - un evento antiguo sin factor queda desconocido («por revisar»), nunca 0;
  - la unión de copias (`uneFactorEv`, línea 3180, usada en 3448) es conmutativa, asociativa e idempotente. Dos copias con factores
    distintos dan desconocido.
- **Negativa:** AUD12.B1a, B1b (consumo real con `registraConsumo`), B1c (tres equipos), B1e (incG), B1f (disputa), B1g (varios lotes),
  B1h (datos antiguos sin factor), B1i (formulario real de Alimentos, clic en Guardar y recarga) y B1j (importar con el botón real).
  9 FAIL en `6b12c20`, todas PASS en el final.
  Escritas DESPUÉS de la primera corrida de mutación, porque M124c y M124b sobrevivían:
  - AUD12.B1k: el mismo consumo llega en dos copias con pesos de nacimiento distintos (100 y 200 g/un). Unidas en los dos órdenes,
    el peso de ese evento queda null y no se acredita nada (0 acreditado, 300 g sin cantidad), también con el peso actual en 200.
    La copia unida consigo misma conserva 100 g/un;
  - AUD12.B1l: un consumo antiguo de 1 un, sin peso conocido y FUERA del plan. Lo consumido fuera del plan es null, no 0 g, y lo que
    una corrección guardaría en gramos también. Control: un consumo real de 1 un a 100 g/un da 100 g en los dos.
  Las dos PASS en el final y FAIL en `6b12c20`. No están en los conteos de la regresión (19.4): se corrieron aparte
  (`corridas/aud12ab_tras_mutacion_*`).
- **Control:** AUD12.B1d (lotes en g, kg y l: no dependen del factor), PASS en las dos. Las propiedades conmutativa, asociativa e
  idempotente están en B1c y B1g.
- **Rutas:** formulario de Alimentos con recarga, importación, sincronización en los dos órdenes, consumo real.
- **Mutantes:** M124a (factor de hoy), M124b (sin factor = 0), M124c (unión que no absorbe) y M124d (no anota el factor). Además los
  históricos M102, M103, M43, M47 y M83. Resultado en 19.6.
- **Riesgo:** los consumos guardados antes de esta versión no tienen factor: quedan «por revisar» y no se acreditan con el factor
  actual. Esto es el lado seguro, pero la persona verá esos consumos como indeterminados.

#### R23-AUD-05 — P1 (P0 si una alternativa se presenta factible por error) — VENTANA OBSOLETA POR VERIFICACIÓN Y RESERVA DE INVENTARIO

Texto del mandato, íntegro:

> R23-AUD-05 — P1 (P0 si alternativa presentada factible por error) — Ventana obsoleta por verificación y reserva de inventario
> Estado ABIERTO. Confirmado motor.
> Líneas 5456–5480 huellaDecision/contextoDecision/revalidaContexto, 3094–3103 lotesDe/tengoEnCasaPara, 5481–5525 pasaMenuASemana.
> Entrada: adulto sin restricciones, presupuesto 40.000, sinLimite=false; lote {id:"l",alim:"a",cantidad:100,unidad:"g",verificado:true,lugar:"despensa",vence:"2099-01-01"}. Demanda [{f:hoyISO(),g:100}]. Tomar contexto. Caso A editar verificado=false; caso B independiente restaurar verificado=true y editar reservadoG=100. Observado ambos: comprarG 0→100, huella idéntica y revalidaContexto {ok:true}. Esperado rechazo motivo datos sin efectos o recalcular completamente y solicitar confirmación nueva. No basta revalidar después de modificar plan. No afirmar recorrido UI de factibilidad ya reproducido.
> Causa: huella proyecta id/alim/cantidad/unidad/vence/agotado/revisarCantidad/lugar, omite verificado/reservadoG; revisar también desde/revisarId/conversiones, eventos, compromisos y referencias, edición de alimentos/recetas, filtros de tienda, datos de seguridad y fecha efectiva. Solución: instantánea causal de todas dependencias reales o cálculo final completo sobre dato vigente inmediatamente antes de aplicar. Preservar igualdad semántica de precios regenerados con nuevo ID.
> Negativa UI: 40.000 límite, 30.000 pagado, 8.000 comprometido, compra 2.000 con stock; nuevo estado del stock sube compra a 5.000 → total 43.000, exceso 3.000; reserva presupuesto 10% operativo 36.000, exceso 7.000. No factible. No cambiar plan, alimentos, recetas, precios, compras, pagos en rechazo. Riesgo adicional no confirmado: pasaMenuASemana prepara alimentos/precios/recetas antes de último puedeEntrarAlPlan; provocar fallo en ese último chequeo y comparar TODAS las secciones, no solo plan. Control sin cambios aplica una vez y un precio equivalente con id nuevo no rechaza. Mutantes omiten verificado, reserva y recálculo final.

- **Estado:** CERRADO.
- **Entrada exacta:** la del mandato. Adulto sin restricciones, presupuesto 40.000, `sinLimite` false; lote de 100 g verificado; la
  semana pide 100 g hoy. Caso A: el lote pasa a no verificado. Caso B: `reservadoG` = 100.
- **Observado antes** (AUD12.C5a en `6b12c20`): la compra pasaba de 0 a 100 g, la huella no cambiaba y la ventana se aplicaba.
- **Esperado independiente:** se rechaza con motivo «datos», sin ningún efecto. Lo mismo para cada dato que cambie la decisión.
- **Observado después:** rechazo con motivo «datos». Ninguna sección cambia, ni en memoria ni en lo guardado.
- **Causa:** la huella miraba solo algunos campos de cada lote (no `verificado` ni `reservadoG`).
- **Corrección:**
  - la huella de la decisión (`huellaDecision`, línea 5587; `contextoDecision` 5595 y `revalidaContexto` 5599) cubre todos los
    campos que cambian la factibilidad: lotes por id con `verificado` y `reservadoG`, compras y compromisos, pagos, alimentos, recetas,
    tiendas y precios;
  - los precios rehechos con ids nuevos y el mismo contenido no la cambian (`PORID`/`ESTABLE`, 5583–5586);
  - `pasaMenuASemana` (5610) prepara todo en una caja aislada (copias y `guardar()` diferido, `GUARDA_DIFERIDO` línea 1588). Si la
    última revisión rechaza, no queda nada a medias.
- **Negativa:**
  - AUD12.C5a (montaje del auditor);
  - C5b (cada dato de la decisión por separado: desde, revisarId, consumos, compromisos, pagos, gramos por unidad, receta, tienda…);
  - C5d (la última revisión `puedeEntrarAlPlan` falla: antes quedaban alimentos, precios y recetas nuevos guardados);
  - C5e (ventana real «Menú de menor costo» con clic en «Pasar este menú a mi semana»);
  - **C5f** (escrita al cerrar): los montos de la negativa del mandato. Límite 40.000, pagado 30.000 y comprometido 8.000. Con stock,
    la compra es $2.000 y el total 40.000. Sin el stock verificado, la compra es $5.000, el total 43.000 y el exceso 3.000. Con reserva
    del 10 %, el operativo es 36.000 y el exceso 7.000. Se rechaza sin cambios. Resultado: FAIL en `6b12c20` y PASS en el final. En `6b12c20` los montos calzan con los escritos a mano, pero la ventana vieja igual aplica el menú (las dos revisiones dicen `ok: true` y el estado cambia). En el final, las dos revisiones rechazan con `motivo: "datos"` y el estado no cambia. Corridas: `corridas/aud12c_c5f_6b12c20.json` (grupo 2/7) y `corridas/aud12c_c5f_final.json` (7/7). C5f no está en las cuentas de la regresión de 19.5.
  C5a, C5b, C5d y C5e: FAIL en `6b12c20`, PASS en el final.
- **Control:** AUD12.C5c. Sin cambios se aplica una vez; los mismos precios con ids nuevos y en otro orden también. PASS en las dos.
- **Rutas:** menú de menor costo y menú por tienda (los dos usan `pasaMenuASemana`).
- **Mutantes:** M125a (huella de lotes solo por id) y M125b (sin caja aislada), más los históricos M108 y M54. Resultado en 19.6.
- **Riesgo:** la huella es amplia. Un cambio que no afecta la decisión, en un dato que sí está en la huella, también rechaza; la persona
  vuelve a abrir la ventana. Es el lado seguro.

#### R23-AUD-06 — P0 — DESAPARECE LA ÚNICA MARCA DURABLE DE UN FALLO NUEVO AL SOLTAR UNA ANTIGUA

Texto del mandato, íntegro:

> R23-AUD-06 — P0 — Desaparece única marca durable de fallo nuevo al soltar marca antigua
> Estado ABIERTO. Confirmado por dos instancias aisladas de motor, localStorage compartido y barrera/inyección de cuota, NO navegador físico/D1.
> Líneas 1456–1459 guardaRegistroFallo/rompeSellosFallo; 1492–1507 marcaFallo/sueltaFallo.
> Secuencia exacta reproducida:
> 1 A de una cuenta marca fallo recetas rev=1, registro y sello guardados. B de la misma cuenta lee marcas. A toma fichaRecepcion(1) posterior.
> 2 A entra sueltaFallo("recetas",ficha). Ya comprobó es.every(cubreFallo) y está a punto de eliminar clave original.
> 3 En barrera durante removeItem del registro original, B marca nuevo fallo rev=2; falla setItem de las claves nuevas /fallo_sec/recetas/ por cuota simulada. B guarda fallo en FALLO_SOLO_MEM y rompe sellos. El registro viejo queda roto.
> 4 A retoma removeItem sobre clave previamente validada; borra registro y sello, refresca.
> 5 Observado sueltaFallo=true; tercer contexto nuevo leeFalloGuardado()=[] y estadoSeccion("recetas")="vacia" (fixture sin recetas); B aún tiene rev=2 en memoria. Si B se cierra sin escritura, ya no hay indicador durable de rev2.
> Esperado: no confirmar fiable hasta aplicar y guardar rev>=2 o mantener estado bloqueado/persistente. Un ACK rev1 no puede cerrar rev2. No se probó pérdida consumada de datos personales, sí pérdida de señal persistente de fallo bajo intercalación.
> Causa: validación y borrado de claves localStorage sin transacción; romper sello no invalida instantánea ya comprobada. Un segundo read reduce ventana, no la elimina. Solución: operación causal, limpieza condicional atómica por cuenta (estudiar IndexedDB transaccional, exclusión entre pestañas con alternativa segura), conciliación tras recarga. Si todas escrituras fallan no prometer persistencia: mantener bloqueo y aviso, impedir efectos irreversibles, recuperar de copia/servidor verificado cuando posible. D-R22-03 requiere política de cierre seguro; beforeunload no garantiza persistencia en móviles.
> Negativas ambos órdenes, rev2 entre lectura/limpieza, dos fallos nuevos, cuota selectiva/total, sellos huérfanos, cierre de B y apertura C, cambio cuenta, reloj retrocede, offline/reconexión. Barreras reales, no depender de azar. Control único rev1 correctamente aplicado se limpia; rev2 queda hasta su ACK. Mantener caso marcas secciones distintas. Mutante quita atomicidad/identidad causal.

- **Estado:** **PARCIAL.** La intercalación exacta del auditor quedó cerrada y probada con barreras y pestañas reales. Quedan dos ventanas
  más estrechas que el almacenamiento del navegador no permite cerrar sin un bloqueo entre pestañas.
- **Entrada exacta:** la secuencia de 5 pasos del mandato. A tiene el fallo de «recetas» (rev 1) y una copia que lo cubre. Justo antes
  de que A borre el registro, B (sin espacio) marca un fallo nuevo (rev 2), no puede guardarlo y quita el sello.
- **Observado antes** (AUD12.D6a en `6b12c20`): A soltaba la sección y una tercera pestaña no veía ningún fallo.
- **Esperado independiente:** el ACK de rev 1 no cierra rev 2. La sección sigue en fallo para todas las pestañas hasta que rev 2 tenga
  su propio ACK, o queda bloqueada con aviso.
- **Observado después:** A no suelta; la tercera pestaña ve «recetas» en fallo.
- **Causa:** la comprobación y el borrado no eran una sola operación. Quitar el sello no invalidaba la comprobación que A ya había hecho.
- **Corrección:**
  - `sueltaFallo` (línea 1532) hace una limpieza CONDICIONAL, registro por registro:
    1. si el registro ya no tiene sello, no se toca;
    2. se borra el registro y se vuelve a mirar el sello;
    3. si otra pestaña lo quitó en ese momento, el registro se REPONE sin sello y no se suelta;
    4. solo entonces se quita el sello;
  - un registro «roto» se guarda sin sello (`guardaRegistroFallo`, línea 1474);
  - lo que no se pudo guardar como registro vive en una memoria por cuenta (`FALLO_MEM_POR`, 1424; ya no se vacía al cambiar de
    cuenta) y en una copia de la sesión de la pestaña (`guardaFalloSesion`, 1430), que sobrevive a recargar;
  - si tampoco esa copia se puede guardar, la sección queda BLOQUEADA (`FALLO_BLOQUEADO`, 1426), con aviso visible y pregunta antes de
    cerrar.
- **Negativa** (FAIL en `6b12c20`, PASS en el final):
  - AUD12.D6a (montaje del auditor, con barrera real en `removeItem` y tercera pestaña real);
  - D6c (dos fallos nuevos en una pestaña real sin espacio, y recarga);
  - D6d (sin espacio en ninguna parte: bloqueo);
  - D6g (cuentas A y B).
- **Control** (PASS en las dos versiones):
  - D6b (el otro orden);
  - D6e (sellos huérfanos y registros sin sello);
  - D6f (un fallo único se limpia con su ACK; rev 2 queda hasta su ACK; con el reloj una hora atrás da lo mismo).
- **Escritas DESPUÉS de la primera corrida de mutación**, porque M126c, M126b y M109c sobrevivían (19.6). Lo esperado sale de la
  regla, escrita a mano: un fallo que no se pudo guardar no se pierde en silencio, ni al cambiar de cuenta ni para las otras
  pestañas, y una copia pedida antes de ver un fallo no lo suelta:
  - D6h: sin espacio en ninguna parte, la cuenta A marca un fallo de «plan»; se cambia a B y se vuelve a A. En B no se ve; en A
    sigue en fallo y bloqueada, con el espacio aún lleno y también si se liberó antes de volver (entonces queda su registro);
  - D6i: un registro SIN sello y una copia pedida después de verlo. No se suelta y el registro sigue en el almacenamiento, con
    espacio libre y con el espacio lleno (no se puede volver a escribir);
  - D6j: mientras A limpia, otra pestaña sin espacio quita el sello y A no puede volver a escribir el registro: el fallo queda en
    la memoria de A. Una segunda vez con la MISMA copia no suelta; una copia pedida después sí (control).
  Las tres PASS en el final. En `6b12c20` fallan, pero por `ReferenceError` (`FALLO_MEM_POR` y `FALLO_BLOQUEADO` no existían): eso
  no es una comparación de comportamiento. No están en los conteos de la regresión (19.4): se corrieron aparte
  (`corridas/aud12ad_tras_mutacion2_*`).
- **Rutas:** las marcas de fallo de todas las secciones guardadas; tres pestañas reales del mismo navegador.
- **Ventana residual** (sonda de cierre `reproduccion/sondas/r23_06_ventana_residual.js`, salida
  `reproduccion/salidas/r23_06_ventana_residual_final.json`): 
  | Caso | `6b12c20` | Final |
  |---|---|---|
  | Control: la intercalación del auditor (B borra los sellos mientras A quita el registro) | se suelta la marca; no queda nada guardado; A dice «pendiente» | **no** se suelta; queda el registro de A; A dice «fallo» |
  | W1: B lee la lista de registros después de que A quitó el suyo | se suelta; no queda nada | se suelta; no queda nada |
  | W2: B leyó antes y borra los sellos después de que A quitó el sello | se suelta; no queda nada | se suelta; no queda nada |

  El arreglo cierra el caso del auditor. W1 y W2 siguen abiertos en las dos versiones: una pestaña nueva no ve el fallo nuevo de B.
  Por eso R23-AUD-06 queda **PARCIAL**. Salida de `6b12c20`: `r23_06_ventana_residual_6b12c20.json`.
- **Mutantes:** M126a (limpieza sin volver a mirar), M126b (sin sello se borra), M126c (la memoria se vacía al cambiar de cuenta),
  M126d (sin copia de sesión) y M126e (sin bloqueo), más los históricos M109 y M89. Resultado en 19.6.
- **Riesgo y lo que falta:**
  - cerrar las dos ventanas necesita una exclusión entre pestañas (Web Locks) o una base transaccional (IndexedDB). Eso cambia la
    marca de fallo de síncrona a asíncrona y toca todas sus rutas: no se hizo en esta ronda;
  - en esas ventanas no se pierden datos guardados: lo que queda sin señal compartida es un fallo NUEVO que solo existe en la memoria
    de B. B lo sigue mostrando, lo conserva al recargar y pregunta antes de cerrar;
  - al cerrar la pestaña, un teléfono puede no preguntar (D-R22-03: la memoria sola no es persistencia; falta la política);
  - Safari y teléfonos físicos: PENDIENTE EXTERNO.

#### R23-AUD-07 — P1 — CANTIDAD INVÁLIDA EN EXPLORAR CONVERTIDA EN CERO, NEGATIVO O EXACTITUD FICTICIA

Texto del mandato, íntegro:

> R23-AUD-07 — P1 — Cantidad inválida en Explorar convertida en cero, negativo o exactitud ficticia
> Estado ABIERTO. Confirmado motor.
> Líneas 4295–4308 baseExp/costoExp y 4316–4320 textoCostoExp.
> Entrada catálogo [{i:"qa-a",n:"Arroz QA",c:"Cereales",k:100,p:10}], PA_ESTADO="listo", SW no listo, PA.p={"qa-a":[5]} (5 CLP/g), receta porciones:1, ing:[{ref:"qa-a",g:valor}]. Candidato: g=100 costo 500 correcto; g=null o "mal" costo 0, sinPrecio=[]; g=-10 costo -50; g=0 costo 0; 2g válidos con precio costo 10. Esperado cantidad inválida/negativa = costo NULL/receta mal formada, no ordenarla como barata ni confirmar nutrientes ficticios. Cero explícito requiere contrato para distinguir ingrediente ausente vs inválido. Porciones null/0/negativas/ilegibles no asumir 1 por ||.
> Causa (+i.g||0)/por y r.porciones||1. Solución validador único cantidad/porción en carga/importación/cálculo, total exacto únicamente si cantidades y precios válidos. Controles $500, $10, división por porciones válida, gratuito explícito=0; desconocido NULL. UI tarjeta, ficha, filtros, orden, planificador. Mutante reintroduce ||0.

- **Estado:** **PARCIAL.** Explorar quedó cerrado. Mis recetas sigue con «porciones ‖ 1» en el formulario y en el cálculo (R23-NEW-13),
  así que el «validador único» que pide el mandato no cubre todavía todas las rutas.
- **Entrada exacta:** la del mandato. Catálogo [{qa-a «Arroz QA», k 100, p 10}], tabla de precios {qa-a: $5/g}, receta de 1 porción con
  g = valor.
- **Observado antes** (AUD12.F7a en `6b12c20`): g = 100 → $500; g null o «mal» → $0; g = −10 → «$-50 /porción»; g = 0 → $0.
- **Esperado independiente:** g = 100 → $500 exacto; g = 2 → $10. Una cantidad nula, ilegible, 0 o negativa deja la receta mal formada,
  con costo y nutrientes desconocidos. Las porciones null, 0, negativas o ilegibles no se toman como 1.
- **Observado después:** lo esperado.
- **Causa:** `(+i.g||0)/por` y `r.porciones||1`.
- **Corrección:**
  - `numPosRec` y `malFormadaRec` (líneas 4375–4376) deciden qué es válido;
  - `baseExp` (4383) y `costoExp` (4400) no dan nutrientes ni costo a una receta inválida;
  - la tarjeta dice «⚠ cantidades inválidas» y «precio desconocido»;
  - la ficha avisa y no calcula;
  - «Agregar a mis recetas» no la agrega y dice por qué.
- **Negativa:** AUD12.F7a, F7b (porciones), F7d (orden y filtros: las mal formadas nunca antes que una válida), F7e y F7e2 (interfaz real:
  tarjeta, ficha, Agregar y recarga). FAIL en `6b12c20`, PASS en el final.
- **Control:** AUD12.F7c. Un ingrediente con precio gratis explícito (0) cuesta $0 exacto. PASS en las dos versiones.
- **Rutas:** tarjeta, ficha, filtros y orden de Explorar; Agregar a mis recetas. El planificador recibe recetas de Explorar solo a
  través de Mis recetas.
- **Mutantes:** M128a (inválida = 0), M128b (porciones = 1) y M128c (el recetario acepta mal formadas), más los históricos M104, M107,
  M111 y M94 de esta zona. Resultado en 19.6.
- **Lo que falta (R23-NEW-13):** en Mis recetas, el formulario guarda «Porciones» con `n(valor)||1` (−2 se guarda como −2, vacío
  como 1), y `calculaReceta` (línea 2056) y otras 14 líneas usan `rec.porciones||1`. Sonda
  `reproduccion/sondas/r23_NEW13_porciones.js`: con un alimento sintético de 100 kcal y $500, `calculaReceta` da lo mismo en `6b12c20` y en el final:
  - porciones 2 → 50 kcal y $250 por porción (correcto);
  - porciones −2 → **−50 kcal y −$250 por porción**;
  - porciones 0 o null → 1 porción en silencio (100 kcal y $500);
  - porciones «mal» → por porción null.

  El formulario guarda −2 como −2, y vacío, 0 o texto como 1 (`n(valor)||1`, línea 4091). Importar una receta también pasa por ese
  formulario (línea 7124, `r.porciones||2`). `grep -n "porciones *|| *1"` encuentra 27 líneas (30 apariciones), entre ellas
  `calculaReceta` (2057 y 2072). Salidas: `reproduccion/salidas/r23_NEW13_porciones_final.json` y `_6b12c20.json`. El arreglo que
  corresponde: porciones inválidas = desconocido (NULL por porción) en `calculaReceta` y en sus 21 llamadas, y el formulario no guarda
  un valor inválido. Debe ir con su negativa primero. No se corrigió en esta ronda: `calculaReceta` alimenta el plan, la lista de
  compras y los totales, y cambiarlo al cierre, sin su propia negativa y su regresión, era más riesgoso que dejarlo documentado.

#### R23-AUD-08 — P1 — NO_COSTEA Y MENOS DE 3 G SIN PRECIO PRESENTAN TOTAL EXACTO

Texto del mandato, íntegro:

> R23-AUD-08 — P1 — NO_COSTEA y <3g sin precio presentan total exacto
> Estado ABIERTO, política D-R22-01 pendiente. Confirmado motor.
> Líneas 4303–4308. Entrada catálogo {i:"qa-s",n:"Sal",c:"Especias",k:0,p:0}, 1g, tabla de precios cargada con otros alimentos pero sin esa entrada. Candidato costo 0 y sinPrecio=[]. Esperado precio desconocido; arroz conocido $500 + sal desconocida => subtotal ≥$500, total exacto NULL. Igual 2g de otro alimento sin precio; 2g con $5/g sí $10.
> Opinión: no decir que sal cuesta mucho ni comprarla cada semana. Diferenciar subtotal de ingredientes principales o estimación explícita, costo consumido y caja efectiva. Si stock probado cubre demanda, caja $0 puede ser legítima; no implica costo unitario conocido. Gratuito requiere evidencia. Revisar las 112 recetas informadas, impacto sin inventar precio. No implementar política nueva sin autorización: mantener incertidumbre y elevar decisión si es necesario. Casos agua/condimentos/umbral con precio conocido, desconocido, stock y gratis; mutante omite incertidumbre por nombre/umbral.

- **Estado:** CERRADO, sin política nueva. Se mantuvo la incertidumbre: total exacto NULL y «≥ mínimo». La decisión D-R22-01 sigue con el
  propietario (19.10).
- **Entrada exacta:** la del mandato. Catálogo {qa-s «Sal», Especias, k 0, p 0}, 1 g, tabla de precios cargada sin esa entrada. Arroz
  conocido $500 + sal desconocida.
- **Observado antes** (AUD12.F8a en `6b12c20`): costo 0 y `sinPrecio` vacío; con arroz, «$500 /porción» exacto.
- **Esperado independiente:** precio desconocido. Arroz $500 + sal sin precio = «≥ $500», total exacto NULL. Lo mismo con 2 g de otro
  alimento sin precio. 2 g con $5/g = $10.
- **Observado después:** lo esperado.
- **Causa:** `costoExp` omitía en silencio los ingredientes de la lista NO_COSTEA y los de menos de 3 g.
- **Corrección:** `costoExp` (4400–4406) ya no los omite. Sin precio, el total es desconocido y la tarjeta muestra «≥ $mínimo».
  `NO_COSTEA` (4280) queda solo como la lista de «ingredientes menores» para la decisión D-R22-01.
- **Negativa:** AUD12.F8a, F8c (con sal en la despensa: tener stock no da el costo unitario), F8d (interfaz real: tarjeta, ficha y orden)
  y F8e (recetario real de 1.560 recetas con la tabla de precios real). FAIL en `6b12c20`, PASS en el final.
- **Control:** AUD12.F8b. Con precio conocido sí suma: arroz + zapallo 2 g a $5/g = $510; sal a $1/g = $501; sal gratis explícita = $500.
  PASS en las dos versiones.
- **Impacto en el recetario real** (`reproduccion/salidas/r23_D_dif_recetario.json`, sonda `r23_D_recetario.js`):
  - 562 recetas tienen al menos un ingrediente que antes se omitía: 532 apariciones de la lista NO_COSTEA y 113 de menos de 3 g;
  - de ellas, **38** se mostraban con total exacto y ahora con «≥»;
  - las otras 524 ya mostraban «≥» o «precio desconocido» por otro ingrediente sin precio;
  - ningún valor de nutrientes cambia.
  La cifra 112 de la auditoría 11 contaba otra cosa: recetas con algo de menos de 3 g sin precio (`auditoria_11/reproduccion/LEEME.md`).
  La sonda nueva cuenta apariciones de ingredientes (113).
- **Mutantes:** M128d (NO_COSTEA se omite) y M128e (menos de 3 g se omite). Resultado en 19.6.
- **Riesgo:** 38 recetas que antes parecían de costo exacto ahora dicen «≥». Si el propietario decide otra política (por ejemplo, una
  estimación explícita de la sal), se cambia en un solo lugar.

#### R23-AUD-09 — P1 — MACROS PARCIALES APARECEN COMO CEROS EXACTOS EN EXPLORAR

Texto del mandato, íntegro:

> R23-AUD-09 — P1 — Macros parciales aparecen como ceros exactos en Explorar
> Estado ABIERTO. Confirmado motor.
> Líneas 4295–4298 y 4451–4452. Catálogo {i:"qa",n:"Arroz",c:"Cereales",k:100,p:10,h:null,g:null}; receta 100g, porción 1. Observado base y final kcal=100, prot=10, carb=0, gras=0, sinDato=false. Esperado kcal/proteína conocidos; grasa y carb NULL (o subtotal conocido si hay otros ingredientes), no 0 ni porcentajes completos. Cero real comprobado se preserva. Causa sinDato solo evalúa k/p, h/g falsy a cero.
> Solución estado por dimensión, en Explorar/ficha, informe, Diario, Inicio, menú, sin distribución total si falta macro. Sin metas para protegidos. Negativas kcal sí/prot no, viceversa, ambos desconocidos, grasa/carb parcial, valor no numérico, cantidad desconocida. Positivos 0 real y cálculo independiente por g. No aprobar adecuación. Mutante solo comprueba k/p o null=>0.

- **Estado:** CERRADO.
- **Entrada exacta:** la del mandato. Catálogo {qa «Arroz», Cereales, k 100, p 10, h null, g null}; receta de 100 g y 1 porción.
- **Observado antes** (AUD12.F9a en `6b12c20`): kcal 100, proteína 10, hidratos 0 y grasas 0, `sinDato` false.
- **Esperado independiente:** kcal y proteína conocidas; hidratos y grasas NULL (o el subtotal conocido como mínimo si hay otros
  ingredientes). Sin porcentajes completos. Un 0 real comprobado se conserva.
- **Observado después:** lo esperado.
- **Causa:** `sinDato` miraba solo kcal y proteína; un hidrato o grasa desconocido se sumaba como 0.
- **Corrección:**
  - `baseExp` (4383–4390) suma cada macro por separado; lo desconocido es «falta», no 0;
  - `macrosFicha` (4509) muestra un mínimo con «≥», o «—» y «sin dato»;
  - los anillos de Inicio (`valorAnillo`, 9376) dicen «sin dato» o «al menos»;
  - el informe semanal no muestra el reparto si falta un macro (`faltaReparto`, 6598);
  - el menú de menor costo dice «≥ N g de grasa (falta el dato…)» o «grasa sin dato»;
  - el orden por proteína deja al final las recetas sin dato.
- **Negativa:** AUD12.F9a, F9b (kcal sí y proteína no, al revés, nada conocido, parcial), F9c (Explorar real), F9d (Mis recetas), F9f
  (Inicio), F9g (informe), F9h (menú, motor) y F9j (diálogo real del menú). FAIL en `6b12c20`, PASS en el final.
- **Control:**
  - AUD12.F9e: el Diario ya lo hacía bien; PASS en las dos versiones;
  - F9i: con un perfil protegido no se muestran metas ni «% del día»; PASS en las dos.
- **Rutas:** Explorar (tarjeta y ficha), Mis recetas, Diario, Inicio, informe y menú.
- **Mutantes:** M129a (nulo = 0), M129b (mínimo 0 en la ficha), M129c (reparto sin comprobar), M129d (menú sin «falta») y M129e (anillo
  en 0). Resultado en 19.6.
- **Riesgo:** no se aprueba ninguna adecuación: el protocolo sigue apagado. Un valor no numérico del catálogo se trata como
  desconocido; el catálogo real no tiene ninguno (sonda del recetario: `macroIncompleta` 0 en las 4 dimensiones).

#### R23-AUD-10 — P0 — RESTAURACIÓN SE SELLA ANTES DE PERSISTIR EL DATO

Texto del mandato, íntegro:

> R23-AUD-10 — P0 — Restauración se sella antes de persistir dato; riesgo de cierre
> Estado ABIERTO/PARCIAL en garantía de durabilidad. Inconsistencia confirmada en inyección, pérdida definitiva en navegador NO comprobada.
> Líneas 7665–7677 restauraBorrado; 7521 guardaSync; 1540–1570 guardar/guardaPendienteYa; 1267–1272 retiene, espejoRetenidos; 7610–7612 idRevisarLibre.
> Entrada exacta: SYNC.codigo="QA"; SYNC.est={recetas:{}}; SYNC.tum={recetas:{"i:r":[5,"QA"]},prefs:{}}; SYNC.L=5, SYNC.dev="QA"; S.recetas=[]; S.prefs.borradosRevisar=[{id:"br-r",k:"recetas",c:"i:r",valor:{id:"r",nombre:"Receta QA",ing:[]}}]. Persistir estado inicial. Inyectar error setItem solo ma_8/local/recetas (otras claves admiten escritura). Ejecutar restauraBorrado("br-r"), guardaPendienteYa().
> Observado candidato: restauraBorrado=true, guardaPendienteYa=false; disco recetas=[] y prefs.borradosRevisar=[]; sync.est["i:r"] contiene sello v6, sync.tum.recetas vacío; copia en RETENIDOS/memoria/sessionStorage y sucio.recetas. Base también retiraba revisión, pero conservaba lápida.
> Esperado: no confirmar restauración ni retirar copia durable hasta que registro vivo, sello, cancelación exacta y cuarentena estén comprometidos coherentemente. sessionStorage de una pestaña es defensa temporal, no garantía tras cierre. Si falla escritura conservar restauración pendiente y avisar/bloquear confirmación. NEW-08 resuelve aspecto importante pero no debe sellar registro que aún no existe en datos compartidos.
> Solución: transacción/operación causal idempotente con etapas durables y conciliación; no retirar revisión prematura ni cancelar actos ajenos. Probar B10m/B10p + fallo recetas, sync, prefs por separado y juntos; cierre restauradora y otra sube primero, 409/500, dos restauraciones y re-borrado con copia antigua y actualización posterior de otro equipo, cuentas aisladas. NEW-09: br-r y br-r~1 con lápidas => br-r~2, verificado solo motor; probar tombstones aún no recibidas, nueva aparición tras restauración, importación repetida sin duplicado; revisión con id libre no debe desaparecer por lápida anterior. Control restauración exitosa exactamente una vez, causal, durable. Mutante sello antes de datos y retirada anticipada de revisión. No ignorar RETENIDOS ni avisos existentes; reproducir cierre y nueva pestaña distinta antes de afirmar pérdida definitiva.

- **Estado:** CERRADO en el entorno de prueba (Chromium real, servidor del repositorio sobre SQLite en memoria). D1 real y cierre de la
  pestaña en un teléfono: PENDIENTE EXTERNO.
- **Entrada exacta:** la del mandato. `SYNC.codigo` «QA», lápida de «i:r» (L 5), «Receta QA» por revisar; el almacenamiento no deja
  guardar `ma_8/<cuenta>/recetas`; `restauraBorrado("br-r")` y `guardaPendienteYa()`.
- **Observado antes** (AUD12.D10a en `6b12c20`): restaurar devolvía true. En disco la receta no estaba y la revisión había salido de la
  lista, pero el sello de restauración ya estaba puesto.
- **Esperado independiente:** no se confirma ni se retira la copia hasta que el registro, el sello, la cancelación y la cuarentena
  queden guardados juntos. Si una escritura falla, la restauración queda pendiente y se avisa.
- **Observado después:** restaurar se RECHAZA con aviso. La receta sigue fuera, la revisión sigue en la lista y no hay ningún sello, en
  memoria y en lo guardado.
- **Causa:** el sello y la salida de «por revisar» se escribían antes de comprobar que el registro se había guardado.
- **Corrección:** `restauraBorrado` (línea 7821) va en etapas, en este orden:
  1. el registro guardado;
  2. la entrada fuera de «por revisar», guardada;
  3. el sello y RESTAURA, guardados (`guardaSync`, 7661, dice si quedó guardado);
  4. recién entonces se cancela la intención de borrado.
  Si una etapa falla, se deshacen las anteriores, solo para ESE registro, y se rechaza con aviso.
  NEW-09: `reclaveRevisar` (7769) devuelve a la cola, con un id libre «~n», la entrada por revisar que se iba a perder por una lápida
  aún no recibida de otra entrada con el mismo id.
- **Negativa:**
  - AUD12.D10a (montaje del auditor);
  - D10b (falla solo prefs, solo sync, o las tres juntas);
  - E10a (la restauración no se pudo guardar; la otra pestaña A2 sincroniza primero, después B y A);
  - E10f (lápida aún no recibida: la carrera de NEW-09).
  FAIL en `6b12c20`, PASS en el final.
- **Control** (PASS en las dos versiones):
  - D10b, segunda parte: con espacio, restaurar funciona una vez;
  - E10b: errores 500 y 409 del servidor y luego normal, r1 una vez;
  - E10c: dos restauraciones y la misma dos veces; cuentas aisladas;
  - E10d: la lápida llega en la misma vuelta;
  - E10e: importar dos veces sin duplicar.
- **Rutas:** «Restaurar» de la lista por revisar; sincronización real de dos equipos y dos pestañas con el servidor de prueba;
  importación repetida.
- **Mutantes:** M127a (restaura sin guardar los datos), M127b (retira sin guardar), M127c (sello sin comprobar) y M127d (sin reclave),
  más los históricos M110 (incluye M110a, detectado por B10o). Resultado en 19.6.
- **Riesgo:** «guardado» quiere decir escrito en el almacenamiento del navegador. Que un teléfono no lo pierda al cerrar la app no se
  probó (D-R22-03).

#### R23-AUD-11 — P2 (P1 si hay falsa evidencia crítica) — CLASIFICACIÓN AGREGADA ERRÓNEA, CONTROLES DÉBILES Y MUTANTES

Texto del mandato, íntegro:

> R23-AUD-11 — P2 (P1 si falsa evidencia crítica) — Clasificación agregada errónea, controles débiles y mutantes
> Estado ABIERTO, confirmado por JSON y conteo independiente. Solución exacta sección 3.
> conteo_por_id.mjs líneas 8–10, registro §18.4–18.5. A11Y-R6[2] NOT_RUN en detalle, grupo BLOCKED. Resultado crudo ronda6: 80 PASS,1 NOT_RUN,2 BLOCKED. El agregador informa 80 PASS y 3 BLOCKED. Clasificar por comprobación; clase explícita, luego prefijo explícito en detalle, después grupo. No reclasificar producto para cuadrar números. fixture mixto, comprobar registros con pruebas o grupos, guardar JSON por ID. Nunca convertir NO_APLICA/AUSENTE en PASS. Higiene por separado.
> Pruebas débiles: D8a cambia cantidad, no verificación/reserva; A1k artículo sin antecedente; D11a compara directo/cache (añadir veredicto esperado independiente); B9f serial, no carrera R23-06; D4a no cantidad ilegible ni NO_COSTEA; D7a/b no carb/grasas Explorar; B10m no fallo de persistencia restaurada. Fortalecer sin quitar. C2d debe demostrar motivo maní en cada ruta que lo expone, no otro bloqueo. E.26.2b conserva negativa de máximo antiguo, 18a más estricta, cambios de arnés legítimos solo para nueva representación. tests/test_qa_fase2.py que busca texto es guarda estructural, no prueba funcional aislada. Conservar primeras corridas y resultados por ID, pruebas negativas genuinas y mutantes. No contar higiene como garantía.

- **Estado:** CERRADO para el conteo y para los refuerzos pedidos. Los mutantes están en 19.6.
- **Conteo por ID:** `auditoria_12/herramientas/conteo_por_id.mjs`.
  - La versión de la auditoría 11 se conserva sin cambios.
  - La regla nueva clasifica cada comprobación, en este orden: su clase explícita; un prefijo explícito al comienzo de su detalle
    (NOT_RUN:, BLOCKED:, NO_APLICA:, AUSENTE:); ok → PASS; el estado de su prueba o grupo; FAIL.
  - Nunca convierte NO_APLICA ni AUSENTE en PASS. La higiene se lista aparte.
  - `--prueba` corre un fixture mixto.
  - Sobre la tercera pasada de la auditoría 11 reproduce exactamente al auditor (`auditoria_12/reconciliacion/`): NOT_RUN 13, BLOCKED 8,
    NO_APLICA 5, AUSENTE 1, PASS 1.844, FAIL 2, total 1.873. La única diferencia con el conteo anterior es A11Y-R6[2].
- **Pruebas débiles reforzadas.** No se quitó nada: el diff solo agrega líneas (`cambios_pruebas/refuerzos_R23-11.diff`, 0 líneas
  quitadas).

  | Prueba | Lo que le faltaba | Refuerzo | `6b12c20` → final |
  |---|---|---|---|
  | AUD11.D8a | cambiaba la cantidad, no `verificado` ni la reserva | D8a2: lote no verificado (motivo «datos»), reserva (motivo «presupuesto»), compromiso nuevo; control sin cambios | FAIL → PASS |
  | AUD11.A1k | aceptaba el artículo sin antecedente | contrato nuevo (formación previa) y la entrada original como negativa (Bloque A) | FAIL → PASS |
  | AUD11.D11a | comparaba directo con la memoria (autocomparación) | D11a2: veredicto esperado escrito a mano, antes y después de cambiar el recetario | PASS → PASS (control; ver nota) |
  | AUD11.B9f | era serial, no la carrera de R23-06 | comentario que apunta a AUD12.D6a–c y a M126a–e (la carrera está ahí) | — |
  | AUD11.D4a | sin cantidad ilegible ni NO_COSTEA | D4a2: g «mal» → precio desconocido; arroz + Sal real 1 g → «≥ $500»; control 100 + 2 g → $510 | FAIL → PASS |
  | AUD11.D7a/b | sin hidratos ni grasas en Explorar | D7c: «≥» sin porcentaje incondicional; kcal y proteína exactas; perfil protegido sin «% del día» | FAIL → PASS |
  | AUD11.B10m | sin fallo de persistencia en la restauración | comentario que apunta a AUD12.E10a (el fallo está ahí) | — |
  | AUD6C.C2d | no mostraba el motivo del maní en cada ruta | C2e: en las 6 rutas el motivo nombra el maní y ningún otro bloqueo; sin la alergia, se ofrece en las 6 | PASS → PASS (control; ver nota) |
  | tests/test_qa_fase2.py | busca texto | el docstring dice que es una guarda estructural, no evidencia funcional; ninguna aserción cambió | 7 passed |

  Nota: D11a2 y C2e pasan también en `6b12c20`. Son refuerzos del control, no negativas, y así se declaran. La primera versión de D11a2
  esperaba «incompatible», que contradice el contrato de R22-AUD-01 («desconocido: receta que se contradice»). Se corrigió el esperado y
  la primera corrida se conserva (`corridas/refuerzos_AUD11D_primera_con_D11a2_esperado_mal.json`).
- **E.26.2b y 18a:** se mantienen como el auditor los aceptó. E.26.2b conserva la negativa del máximo antiguo; 18a sigue más estricta.
- **Mutantes:** 19.6. Los 5 sobrevivientes históricos quedan descritos con su alcance.
- **Riesgo:** la higiene (comprobaciones «sin errores de página») se cuenta aparte y no cierra ningún hallazgo.

#### R23-AUD-12 — P1 (P0 si mezcla datos o versiones) — CACHÉ Y VALIDACIÓN EXTERNA

Texto del mandato, íntegro:

> R23-AUD-12 — P1 (P0 si mezcla datos/versiones) — Caché y validación externa
> Estado PENDIENTE EXTERNO, sin fallo nuevo de SW confirmado independientemente.
> HTML 328 y sw.js 20 verificadas r14. M112 informado detectado, no re-ejecutado. Tras cambiar HTML/módulo rotar versiones juntas y manifest/SRI si corresponde. Servir anterior REAL y candidato por origen aislado. Pestaña vieja/nueva, offline/online, módulo faltante/alterado, cambio de usuario, recarga, restauración y datos conservados, rollback. Repetir SW-R7, VER-R12 y SWR-R22 con hashes. No desplegar. Rotación sola no demuestra seguridad de migración ni actualización de pestaña vieja sin red. Safari/iOS, lectores y teléfonos pendientes.

- **Estado:** PENDIENTE EXTERNO. La rotación se hizo y se probó con la versión anterior REAL servida aislada. No se desplegó.
- **Qué cambió:** las dos marcas se rotaron juntas.
  - `app/Mi alimentacion v1.4.html` línea 330: `VERSION_APP` 2026-12-30-r14 → 2026-12-31-r15;
  - `app/sw.js` línea 20: `VERSION` ma-2026-12-30-r14 → ma-2026-12-31-r15;
  - `app/integridad.json` regenerado: solo cambian la marca y el SHA del SW. El módulo de datos y su SRI siguen iguales.
- **Pruebas repetidas, con hashes** (`auditoria_12/corridas/version_sw/`, `sw_hashes.txt`):
  - SW-R7: 9/9;
  - VER-R12: 6 PASS y 1 NO_APLICA (el de siempre: H);
  - SWR-R22: 7/7 (versión anterior real `aafe390`);
  - **SWR-R23** (nueva, `46_auditoria12g.mjs`): 7/7. Usa la versión anterior REAL `6b12c20` y cubre:
    - pestaña vieja y nueva;
    - sin internet;
    - módulo alterado o que falta;
    - volver atrás y adelante;
    - la reproducción del defecto sin rotar.
  - en `6b12c20` (sin rotar) SWR-R23 da 1/7: la pestaña antigua no pasa a «solo para mirar» y escribe. Eso es lo que la rotación
    corrige.
- **R23-NEW-12:** la PRIMERA corrida de SWR-R23 (terminó 15:26 UTC, después de SWR-R22) se colgó hasta el tope de 600 s, sin decir
  dónde.
  - Las 7 corridas siguientes pasaron 7/7:
    - con una copia de depuración: 1 sola, 1 combinada con SWR-R22 y 3 repeticiones seguidas;
    - con las pruebas del repositorio: 1 combinada sin traza y 1 combinada con la traza nueva.
  - El mensaje del commit `961ea72` dice «las 5 siguientes»: contaba solo las de depuración.
  - Se conserva como FAIL (`swr_primera_corrida_SWR-R23_colgada_600s.*`).
  - Se agregó una traza por paso en la salida de errores (`37_auditoria11c.mjs`), sin cambiar ninguna condición, para que un cuelgue
    futuro diga en qué paso fue.
  - La causa no se determinó; no se ocultó con reintentos.
- **Mutante:** M130a (versión sin rotar, grupo SWR-R23) y el histórico M112. El arnés de mutación cambia solo el HTML; `sw.js` se usa
  tal cual. Resultado en 19.6.
- **Lo que falta (PENDIENTE EXTERNO):**
  - el ciclo real en el dominio, que necesita un despliegue y está prohibido en esta ronda;
  - Safari/iOS, Android y lectores de pantalla.
  La rotación sola no demuestra una migración segura de una pestaña vieja sin red en un teléfono.

### 19.3 Matriz R22 → R23 (los 13 hallazgos de la auditoría 11, con el veredicto del auditor)

| R22 | Veredicto del auditor | Qué se hizo en esta ronda |
|---|---|---|
| R22-AUD-01 | PARCIAL | R23-AUD-01, 02 y 03 (Bloque A) |
| R22-AUD-02 | CERRADO CON EVIDENCIA DE MOTOR | se conserva; «anular consumo» sigue AUSENTE (D-R21-03); el defecto adyacente es R23-AUD-04 |
| R22-AUD-03 | PARCIAL | R23-AUD-04 (Bloque B) |
| R22-AUD-04 | PARCIAL | R23-AUD-07 y 08 (Bloque D) |
| R22-AUD-05 | CERRADO CON EVIDENCIA DE MOTOR | se conservan las pruebas de cero, sin límite, reserva y fecha civil (en la regresión de 19.5) |
| R22-AUD-06 | CERRADO CON EVIDENCIA DE MOTOR | se conservan D6a y M54 (M54 en la mutación de 19.6) |
| R22-AUD-07 | PARCIAL | R23-AUD-09 (Bloque D) |
| R22-AUD-08 | PARCIAL | R23-AUD-05 (Bloque C) |
| R22-AUD-09 | PARCIAL | R23-AUD-06 (Bloque C): sigue PARCIAL (19.2) |
| R22-AUD-10 | PARCIAL | R23-AUD-10 (Bloque C), con la carrera completa de NEW-09 (AUD12.E10f) |
| R22-AUD-11 | CERRADO CON EVIDENCIA DE MOTOR | se conserva; dispositivos PENDIENTE EXTERNO; M111b/d en 19.6 |
| R22-AUD-12 | PARCIAL / PENDIENTE EXTERNO | R23-AUD-12 (Bloque E): rotación r15 y SWR-R23 con `6b12c20` real |
| R22-AUD-13 | PARCIAL | R23-AUD-11 (Bloque E) |

### 19.4 Reconciliación NOT_RUN / BLOCKED (§3 del mandato)

- Herramienta: `auditoria_12/herramientas/conteo_por_id.mjs` (regla en R23-AUD-11). Salidas en `auditoria_12/reconciliacion/`.
- **Sobre la tercera pasada de la auditoría 11** (la que vio el auditor): NOT_RUN 13 y BLOCKED 8, con los mismos IDs del mandato.
  - NOT_RUN: matriz C03, C04, T01, T02 y T03; ronda3 r3_c4_d1_real[0]; ronda4 HOG-R4[5], SYNC-R4[15], INV-R4[9] y CAL-R4[8];
    ronda5 SYNC-R5[9]; ronda6 A11Y-R6[2]; ronda13 PRO-R13[7].
  - BLOCKED: matriz C06; ronda3 r3_c8_accesibilidad[6]; ronda4 A11Y-R4[9]; ronda5 A11Y-R5[4]; ronda6 A11Y-R6[7] y [8]; ronda7
    SIM-R7[15]; ronda8 A11Y-R8[8].
  - Totales: PASS 1.844, FAIL 2 (C01 y C02, del PR #5 no integrado), NOT_RUN 13, BLOCKED 8, NO_APLICA 5, AUSENTE 1. Total 1.873.
  - No es un cambio del producto: se reclasifica una sola comprobación (A11Y-R6[2]).
  - El conteo anterior (12 y 9) se conserva en §18.4. Las dos clasificaciones quedan escritas; la nueva es la del detalle de cada
    comprobación.
- **Sobre la regresión de esta ronda:** 19.5.
- HOG-R4[5] sigue NOT_RUN: HOG-R7 cubre otra prueba y no lo convierte en PASS.
- Ningún NOT_RUN ni BLOCKED se cuenta como aprobado.

### 19.5 Regresión completa

- **Qué se corrió:** `auditoria_10/herramientas/regresion_completa.sh` sobre el HTML final (commit `961ea72`, HTML `19d1f961…`). Una
  sola pasada, conservada tal cual: `auditoria_12/regresion_final/primera_pasada/` (empezó a las 15:40 UTC). Suites: matriz (34
  casos), ronda3 … ronda14, ronda14 sobre `6b12c20` («ronda14_antes», con los mismos archivos de prueba) y pytest.
- **Por suite** (`resumen.txt`):

| Suite | Resultado |
|---|---|
| matriz | PASS 26 · FAIL 2 (C01 y C02: calendario 2027, PR #5 no integrado) · NOT_RUN 5 · BLOCKED 1 |
| ronda3 | PASS 100 · NOT_RUN 1 · BLOCKED 1 |
| ronda4 | PASS 82 · NOT_RUN 4 · BLOCKED 1 |
| ronda5 | PASS 53 · NOT_RUN 1 · BLOCKED 1 |
| ronda6 | PASS 80 · BLOCKED 3 (el conteo por ID pasa A11Y-R6[2] a NOT_RUN; 19.4) |
| ronda7 | PASS 113 · BLOCKED 1 |
| ronda8 | PASS 289 · NO_APLICA 3 · BLOCKED 1 · AUSENTE 1 |
| ronda9 | PASS 56 |
| ronda10 | PASS 71 |
| ronda11 | PASS 65 |
| ronda12 | PASS 159 · NO_APLICA 1 |
| ronda13 | PASS 139 · NOT_RUN 1 |
| ronda14 (final) | PASS 692 · NO_APLICA 1 · **FAIL 0** |
| ronda14 sobre `6b12c20` | PASS 631 · NO_APLICA 1 · FAIL 61 (las pruebas nuevas y reforzadas de esta ronda, que es lo esperado) |
| pytest, primera corrida | **90 PASS · 3 FAIL** · 1 omitida (R23-NEW-14, abajo) |
| pytest, después de R23-NEW-14 | 93 PASS · 1 omitida (`pytest_tras_R23-NEW-14.log`) |

- **Por ID** (`conteo_por_id.mjs`, `conteos_por_id.txt`): PASS 1.925 · FAIL 2 (C01 y C02) · NOT_RUN 13 · BLOCKED 8 · NO_APLICA 5 ·
  AUSENTE 1. Total 1.954 = 1.873 de la tercera pasada de la auditoría 11 + 81 comprobaciones nuevas de ronda14. Los 13 NOT_RUN y los
  8 BLOCKED son exactamente los IDs de 19.4.
- **Comparación por ID con la tercera pasada de la auditoría 11** (`comparacion_a11_tercera_vs_a12_primera.txt`):
  - matriz y ronda3 … ronda13: todas iguales, 0 distintas, 0 nuevas y 0 que falten;
  - ronda14: 605 iguales, **0 con clase distinta** (ninguna de PASS a FAIL), 7 «solo en A» y 88 «solo en B»;
  - las 7 «solo en A» no se quitaron: son comprobaciones a las que les cambió el texto (AUD10.A5g, AUD11.A1k y AUD11.A1d por las
    frases que agregó el Bloque A; SWR.2 … 5 por la versión r14 → r15). Cada una está en las dos pasadas, en PASS
    (`comparacion_textos_cambiados.txt`). Las 88 «solo en B» son esas 7 con su texto nuevo más las 81 nuevas.
- **`6b12c20` hoy contra `6b12c20` en la auditoría 11** (`comparacion_6b12c20_a11_vs_hoy.txt`, la misma ronda14 del candidato):
  609 iguales, 0 con clase distinta. Lo que falla hoy en `6b12c20` son solo comprobaciones nuevas o reforzadas. Por grupo,
  `6b12c20` → final: AUD10A 29/30 → 30/30 · AUD11A 19/21 → 21/21 · AUD11D 14/17 → 17/17 · AUD12A 3/14 → 14/14 · AUD12B 2/11 → 11/11 ·
  AUD12C 2/6 → 6/6 · AUD12D 4/10 → 10/10 · AUD12E 4/6 → 6/6 · AUD12F 5/22 → 22/22 · SWR-R23 1/7 → 7/7.
- **C01 y C02** siguen FAIL, como pide el mandato.
- **SWR-R23** pasó 7/7 dentro de la regresión, sin colgarse (R23-NEW-12 sigue sin causa conocida).
- **C5f** (19.2, R23-AUD-05) se escribió después de esta pasada. Lo mismo las 7 pruebas que pidió la mutación (A2d, A2e, B1k, B1l,
  D6h, D6i y D6j; 19.6). Se corrieron aparte en las dos versiones y no están en las cuentas de arriba.
- **R23-NEW-14 (error propio, encontrado por esta regresión):**
  - el Bloque D (R23-AUD-09) hizo que el bloque del menú más barato (`armaMenuBarato`) y Explorar (`baseExp`) usen `nutDato`;
  - tres pruebas de pytest copian solo esos bloques del HTML y no tenían `nutDato`: `test_app_menu_mas_barato`,
    `test_app_recetario_vitrina` y `test_menu_barato_minimos_y_reparto_en_la_semana` fallaron con
    `ReferenceError: nutDato is not defined`;
  - en la app real no falla, porque `nutDato` es global (línea 2027); ronda14 lo confirma (AUD12D y AUD12F en PASS);
  - no lo vi en el Bloque D porque ahí no corrí pytest completo;
  - arreglo: las tres pruebas toman la línea `const nutDato =` del propio HTML, como ya lo hacían tres pruebas de la auditoría 10
    (`tests/test_db.py:484`, `:552` y `:1333`). No se cambió ninguna aserción;
  - las 3 pasan; pytest completo da otra vez 93 PASS y 1 omitida. La primera corrida (`pytest.log`) se conserva.

### 19.6 Mutantes

Herramientas (las mismas de la auditoría 11): `auditoria_12/mutacion/mutantes.py`, `corre.sh` y
`auditoria_11/mutacion/clasifica.mjs`.
- Cada mutante es el texto exacto que cambia (debe aparecer una sola vez) más los grupos que deben detectarlo.
- Los 52 históricos se leen tal cual de la auditoría 11. Siete se ADAPTARON porque esta ronda cambió su texto (mismo defecto,
  texto nuevo): M109a, M109b, M110c, M110h, M112, M104a y M108c.
- Los 32 nuevos (M123–M130) deshacen, cada uno, una corrección de esta ronda.
- DETECTADO solo si falla una comprobación de comportamiento. «Sin errores de página» es higiene y no cuenta.

Tres corridas, las tres conservadas tal como salieron, todas sobre el HTML final `19d1f961…`:

| Corrida | Hora (UTC) | Mutantes | Pruebas | DETECTADO | SOBREVIVE | ERROR_EJECUCION | NO_APLICA | Archivo |
|---|---|---|---|---|---|---|---|---|
| primera | 16:30:42–17:22:50 | 84 (52 históricos y 32 nuevos) | las de la regresión (19.4) | 73 | 11 | 0 | 0 | `mutacion/resultado_mutacion.txt` |
| segunda | 17:29:19–17:39:58 | 13: los 11 sobrevivientes y los combinados M126f y M126g | + A2d, B1k, B1l | 3 | 10 | 0 | 0 | `mutacion/resultado_mutacion_segunda_corrida.txt` |
| tercera | 17:43:09–17:51:24 | 5: M109c, M123d, M126b, M126c y M126f | + A2e, D6h, D6i, D6j | 5 | 0 | 0 | 0 | `mutacion/resultado_mutacion_tercera_corrida.txt` |

Las horas salen de `m.json` y del último resultado de cada corrida. En las salidas completas de la segunda y la tercera,
`clasifica.mjs` lista como «ERROR_EJECUCION sin resultado» los mutantes que el filtro no corrió. No son errores: no se corrieron, y
los archivos `resultado_*` los omiten. Los JSON por mutante están en `mutacion/salidas/primera_corrida/` (los 11 sobrevivientes),
`salidas/segunda_corrida/` y `salidas/tercera_corrida/`.

Estado de cada mutante en su última corrida: **86 definidos, 81 detectados, 5 sobreviven, 0 errores de ejecución, 0 que no
aplican.** Los 73 detectados en la primera corrida no se volvieron a correr: las pruebas que los detectaron no cambiaron, y las
pruebas nuevas solo agregan comprobaciones.

**M110a** (el mandato lo pide): DETECTADO en la primera corrida por AUD11.B10o, como en la auditoría 11. En las rutas reales sigue
siendo equivalente (hay a lo más un acto de borrado por registro); B10o lo prueba con un montaje en la página.

**Los 11 sobrevivientes de la primera corrida, uno por uno.** Seis no eran equivalentes: faltaba una prueba. Cada prueba nueva
tiene lo esperado escrito a mano desde la regla del hallazgo, pasa en el final y detecta su mutante:

| Mutante | Qué cambia | ¿Equivalente? | Entrada que lo separa | Prueba | Detectado en |
|---|---|---|---|---|---|
| M124b_sinFactorEsCero (nuevo) | un consumo en unidades sin peso conocido vale 0 g | **No.** Lo fuera del plan (`cuentasLote`, 3285 y 3293) y lo que una corrección guarda en gramos (`gramosDeInc`, 3387) daban 0 en vez de desconocido (NULL) | lote en unidades con un consumo antiguo de 1 un sin peso, fuera del plan | AUD12.B1l | segunda (B1l) |
| M124c_uneFactorSinAbsorber (nuevo) | dos copias con pesos de nacimiento distintos para el mismo consumo: gana el mayor | **No.** Se acreditaban 200 g de un consumo cuyo peso no se sabe | el mismo consumo con 100 y 200 g/un en dos copias | AUD12.B1k | segunda (B1k) |
| M123d_platoCualquierPalabra (nuevo) | el plato se reconoce por CUALQUIER palabra del nombre | **No, y toca seguridad.** Con alergia a leche, en «Sopa con crema de zanahoria», «Sirve la crema de zanahoria.» y «Sirve la crema.» se APROBABAN | sonda `reproduccion/sondas/m123d_plato_otra_palabra.js` (salidas `_final` y `_mutante`) | AUD12.A2e (A2d no bastó: «Arroz con crema» ya se rechaza por el nombre) | tercera (A2e) |
| M126b_sinSelloSeBorra (nuevo) | la limpieza ya no se salta un registro sin sello | **No, con el espacio lleno**, que es justo la condición en que otra pestaña quita el sello: el registro desaparecía del almacenamiento y las otras pestañas dejaban de ver el fallo | registro sin sello, copia pedida después de verlo, espacio lleno | AUD12.D6i | tercera (D6i) |
| M126c_memoriaSeVacia (nuevo) | la memoria de la cuenta se vacía al volver a ella | **No, si tampoco la copia de la sesión se pudo guardar** (bloqueo): al cambiar de cuenta y volver, el fallo se perdía | sin espacio en ninguna parte, cuenta A → B → A | AUD12.D6h | tercera (D6h) |
| M109c_firmaSinRoto (histórico) | la firma de un fallo «roto» ya no lleva «#roto» | **No.** En la auditoría 11 lo detectaba AUD10F.13b. Ahora el registro sin sello se respeta antes (1547), así que 13b ya no llega. Pero si el registro no se puede volver a escribir, el fallo vive solo en la memoria, y sin «#roto» la MISMA copia pedida antes lo soltaba | barrera en `removeItem` + otra pestaña sin espacio + espacio lleno; segunda limpieza con la misma copia | AUD12.D6j | tercera (D6j) |

Los dos combinados:
- **M126f** (M109c y M126b juntos) sobrevivió a la segunda corrida: la nueva revisión después de borrar (1550, la que deshace M126a)
  vuelve a poner el registro. Es una defensa de tres capas. La tercera corrida lo detecta con D6i y D6j.
- **M126g** (M126c y además sin copia de la sesión) se detecta (D6c, D6d, D6g), pero **no prueba nada sobre M126c**: M126d solo
  (sin copia de la sesión) ya se detectaba en la primera corrida. Se conserva como está y se informa como no informativo. Lo que
  separa M126c es D6h.

**Los 5 que siguen vivos son los mismos de la auditoría 11.** Alcance de su equivalencia:
- **M109d_sueltaDejaSello**: defensa doble. Al final de `sueltaFallo` se llama `refrescaFallo`, que quita los sellos sin registro.
  M109e (las dos defensas juntas) se detectó en la primera corrida (AUD11.B9f, AUD12.D6e y D6f). La sonda `auditoria_11/reproduccion/sondas/m109d_sello_huerfano.js` se volvió a correr sobre este HTML y sobre el mutante (salidas `reproduccion/salidas/m109d_sello_huerfano_a12_*`). Con el id aleatorio del fallo normalizado, las dos dan lo mismo: al terminar no queda ningún sello sin registro. Alcance: el estado después de que `sueltaFallo` termina. Entre el borrado del registro y el `refrescaFallo` del final hay un instante con un sello sin registro, y un sello así no cuenta como fallo (D6e).
- **M111b_sinVersionPub y M111d_catalogoSinVersionPub**: defensa doble. La clave de la memoria de Explorar lleva la identidad del
  recetario (o del catálogo) además de su versión. M111e y M111f (las dos juntas) se detectaron (AUD11.D11a y D11a2; D11c). Alcance:
  vale mientras todo cambio del recetario o del catálogo cree un objeto nuevo. Están congelados, y M111a y M111c (sin congelar) se
  detectan.
- **M91a_compraSinDia**: equivalente en lo observable dentro de la misma semana. La sonda `auditoria_11/reproduccion/sondas/m91a_misma_semana.js` (10 escenarios de la misma semana; en ninguno cambia la compra de un día al otro) se volvió a correr sobre este HTML y sobre el mutante: 2.963 caracteres, iguales carácter por carácter (salidas `reproduccion/salidas/m91a_misma_semana_a12_*`). Alcance: esos 10 escenarios. No se escribió una prueba artificial.
- **M94b_firmaSinCuenta**: defensa doble (al cambiar de cuenta la memoria se vacía y además la firma lleva la cuenta). M94c (las dos
  juntas) se detectó (AUD10I.18m).

Las 7 pruebas nuevas (A2d, A2e, B1k, B1l, D6h, D6i, D6j) se escribieron DESPUÉS de la regresión: no están en sus conteos (19.4).
Corridas: `corridas/aud12ab_tras_mutacion_*` (A y B) y `corridas/aud12ad_tras_mutacion2_*` (A y D), en el final y en `6b12c20`:

| Grupo | final | `6b12c20` |
|---|---|---|
| AUD12A-R23 | 16/16 | 3/16 (A2d y A2e FAIL por comportamiento) |
| AUD12B-R23 | 13/13 | 2/13 (B1k y B1l FAIL por comportamiento) |
| AUD12D-R23 | 13/13 | 4/13 (D6h, D6i y D6j FAIL por `ReferenceError`: `FALLO_MEM_POR` y `FALLO_BLOQUEADO` no existían en `6b12c20`; no es una comparación de comportamiento) |

El primer intento de AUD12D en el final tuvo D6h mal escrita: un error de sintaxis de la prueba (`/\/s$/` dentro de un texto de
plantilla quedó como comentario). Se conserva (`corridas/aud12ad_tras_mutacion2_final_intento1_D6h_sintaxis.*`); se corrigió con
`endsWith("/s")`, sin cambiar lo esperado.

### 19.7 Tamaño y rendimiento

Sonda de medición PX10, la MISMA de la auditoría 10 (`auditoria_10/rendimiento/sonda_r21.mjs`, sin cambios). Condiciones:
- Chromium sin pantalla del contenedor de pruebas, recetario de 1.560 recetas, hogar de 4 personas con restricciones para Explorar
  y de 1, 4 y 7 para la semana;
- base `6b12c20` y final (HTML `19d1f961…`) **alternadas** en el mismo contenedor (base_1, final_1, base_2 …), 5 corridas de cada
  una, sin otras pruebas en paralelo;
- 2026-12-31 19:40:43 → 19:48:08 UTC; `rendimiento/corrida/` (`resumen.txt`, `resumen.json`, `tiempos.txt` y los 10 resultados).

Primera corrida conservada: `rendimiento/corrida_interrumpida_reinicio/`. El contenedor se reinició durante final_4 (17:58:36 UTC):
quedan base_1–4 y final_1–3 completas, y no se resumió.

p50 = mediana; p90 y p95 por rango más cercano. Con 5 valores, p90 y p95 son el valor más alto. Milisegundos.

| Medida | n por versión | Base p50 · p90 · p95 | Final p50 · p90 · p95 | Cambio del p50 |
|---|---|---|---|---|
| Abrir la app hasta que queda lista | 5 | 291 · 511 · 511 | 315 · 329 · 329 | +24 (+8 %) |
| Explorar en frío | 5 | 1.535 · 1.762 · 1.762 | 1.443 · 1.646 · 1.646 | −92 (−6 %) |
| Explorar repetido sin cambios | 30 | 1 · 2 · 3 | 2 · 3 · 3 | +1 (+100 %) |
| Explorar tras un guardado que no lo afecta | 30 | 8 · 9 · 11 | 8 · 13 · 14 | +0 (+0 %) |
| Explorar tras un guardado que sí lo afecta (alergias) | 30 | 1.250 · 1.495 · 1.674 | 1.263 · 1.951 · 2.175 | +13 (+1 %) |
| Vista completa de Explorar | 5 | 12 · 14 · 14 | 13 · 22 · 22 | +1 (+8 %) |
| Semana, 1 integrante | 10 | 3.259 · 3.881 · 4.124 | 3.510 · 3.929 · 5.913 | +251 (+8 %) |
| Semana, 4 integrantes | 10 | 6.022 · 7.147 · 7.672 | 4.474 · 5.210 · 5.375 | −1.548 (−26 %) |
| Semana, 7 integrantes | 10 | 5.495 · 5.742 · 7.351 | 5.806 · 6.657 · 6.670 | +311 (+6 %) |
| Tareas largas (cantidad) | 5 | 7 · 7 · 7 | 7 · 8 · 8 | +0 (+0 %) |
| Tarea larga más larga | 5 | 38.865 · 43.497 · 43.497 | 37.980 · 44.726 · 44.726 | −885 (−2 %) |

Cómo leerlo:
- **No hay una mejora ni un retroceso que se pueda afirmar con 5 corridas.** La variación entre corridas de la MISMA versión es
  grande. Ejemplos: abrir en la base va de 264 a 511 ms; semana de 4 en la base va de 4.262 a 7.672 ms, y es más lenta en sus tres
  primeras corridas (6.022–7.672) que en las dos últimas (4.262–5.251). La diferencia de −26 % en la semana de 4 sale sobre todo de
  esas tres corridas. No la atribuyo al código.
- Lo que esta ronda cambió en el camino medido (la lectura de pasos en `compatibilidad` y `nutDato` en Explorar)
  no muestra un costo visible: Explorar en frío −6 %; Explorar tras un guardado que no lo afecta, 8 ms en las dos versiones.
- La cola alta de Explorar tras un guardado que SÍ lo afecta: p90 1.495 → 1.951 y p95 1.674 → 2.175, con la mediana casi igual
  (1.250 → 1.263). Queda anotado como algo para volver a medir, no como un retroceso probado.
- «Tarea larga más larga» (≈ 38 s en las dos) no es lo que ve una persona: la sonda hace todo lo medido (Explorar varias veces y
  las semanas de 1, 4 y 7) dentro de una sola evaluación de la página. Coincide con la suma de esas medidas. Sirve solo para comparar
  base con final.
- `dcl_ms`, `load_ms` y `memoria_fin_mb` salen null en las dos versiones: este Chromium no entrega esos datos a la sonda. No se
  informan.

Tamaño:
- HTML 1.350.071 bytes, 64,38 % de 2 MiB. En `6b12c20` eran 1.316.193 (62,76 %): +33.878 bytes.
- Sin cambios frente a `6b12c20`: `app/datos/incrustados.js` (1.336.030 bytes, sha `52e9921b…`), `catalogo.json`,
  `supermercados.json`, `precios_alimento.json`, `odepa.json`, `recetas_fotos.json` y `fotos_piloto.json`. Mismo sha256 en las dos.
- Cambian `sw.js` (9.014 → 9.085 bytes, por la versión r15 de R23-AUD-12) e `integridad.json` (los hashes nuevos).
- Lo medido es el Chromium del contenedor, no un teléfono físico (PENDIENTE EXTERNO, R23-AUD-12).

### 19.8 Errores propios de esta ronda (R23-NEW)

Detalle, con las primeras corridas conservadas, en `auditoria_12/CAMBIOS_PRUEBAS_HISTORICAS.md`.

| ID | Qué pasó | Cómo se encontró | Estado |
|---|---|---|---|
| R23-NEW-01 | Regresión propia: AUD10I.18n («Agregar la leche de espelta» con «Bebida de espelta» declarada) dejó de aprobarse con el arreglo de R23-03 | ronda14 completa antes de adjudicar (`corridas/ronda14_bloquesAB_antes_de_adjudicar.*`) | corregido en el código (leche, bebida y yogur «de Y» son el mismo producto); la prueba no se tocó |
| R23-NEW-02 | AUD12.A1c tenía un control «ni crema» mal planteado (por R21-NEW-06, «ni» extiende la negación) | primera corrida | control quitado antes del arreglo; corrida conservada |
| R23-NEW-03 | AUD12.A2c y A3c: a la bebida y a la harina declaradas les faltaba el envase | primera corrida | montaje corregido |
| R23-NEW-04 | AUD12.A4a: la ayuda `__rutas23` llamaba a `__adulto()`, que borra las alergias | primera corrida | montaje corregido |
| R23-NEW-05 | AUD12.B1c: el filtro dejaba fuera los registros «ABC…» | primera corrida | filtro corregido, no lo esperado; corrida conservada |
| R23-NEW-06 | AUD12.D10b: la primera versión esperaba guardar la receta aunque fallara prefs (dejaba un duplicado posible) | revisión antes de corregir el código | cambiada ANTES del arreglo, a «todo o nada»; corrida conservada |
| R23-NEW-07 | AUD12.E10d tenía una condición previa errónea | primera corrida | condición quitada; la carrera real es E10f |
| R23-NEW-08 | E10f mostró que la corrección R22-NEW-09 no cubría la lápida aún no recibida: la entrada por revisar se perdía | E10f sobre el arreglo previo (`corridas/aud12e_bloqueC_antes_de_NEW09.json`) | corregido (`reclaveRevisar`) |
| R23-NEW-09 | Errores de montaje en 45 (ids, barras invertidas, menú sin solución, regex «10g», diseño de F9j) | primeras corridas | corregidos; corrida conservada |
| R23-NEW-10 | AUD11.D11a2 esperaba «incompatible»; el contrato dice «desconocido» | primera corrida | esperado corregido al contrato; corrida conservada |
| R23-NEW-11 | Un `PROC_RE` declarado dos veces rompía la carga del HTML durante el Bloque A | comprobación de sintaxis antes de probar | renombrado `PROCESA_PASO_RE` |
| R23-NEW-12 | SWR-R23 se colgó hasta el tope de 600 s en su primera corrida | primera corrida | **sin causa**; FAIL conservado; traza por paso agregada; 7 corridas siguientes 7/7 |
| R23-NEW-13 | Mis recetas guarda porciones negativas y calcula con `porciones‖1` | revisión al cerrar R23-AUD-07 | **abierto** (19.2, R23-AUD-07) |
| R23-NEW-14 | El Bloque D hizo que el menú más barato y Explorar usen `nutDato`; tres pruebas de pytest que copian solo esos bloques fallaron (`ReferenceError`) | pytest de la regresión completa (19.5): 90 PASS · 3 FAIL | corregido en las pruebas, igual que en la auditoría 10 (toman `nutDato` del HTML); sin cambiar aserciones; 93 PASS · 1 omitida. Primera corrida conservada |
| R23-NEW-15 | AUD12.A2d, escrita para M123d, no lo detectó: «Arroz con crema» ya se rechaza por el nombre («con crema») y no llega a la regla del plato | segunda corrida de mutación (19.6) | sonda `m123d_plato_otra_palabra.js` y AUD12.A2e, que sí lo detecta; A2d se conserva |
| R23-NEW-16 | El combinado M126g (M126c sin copia de la sesión) no informa nada sobre M126c: M126d solo ya se detectaba | revisión de la segunda corrida | se conserva y se informa como no informativo; lo que separa M126c es D6h |
| R23-NEW-17 | La primera versión de AUD12.D6h tenía un error de sintaxis: `/\/s$/` dentro de un texto de plantilla quedó como comentario | primera corrida de AUD12D con las pruebas nuevas | corregido con `endsWith("/s")`, sin cambiar lo esperado; corrida conservada (`corridas/aud12ad_tras_mutacion2_final_intento1_D6h_sintaxis.*`) |
| R23-NEW-18 | En el encabezado de la segunda corrida de mutación escribí una hora de término (17:58) que no había medido | revisión de las horas de los archivos (17:39:58) | corregido antes de usarlo como evidencia |

### 19.9 Riesgos

- **R23-AUD-06 (P0, PARCIAL):** dos ventanas residuales entre pestañas (19.2). Arreglarlas bien necesita Web Locks o IndexedDB.
- **R23-NEW-13 (P1, abierto):** porciones en Mis recetas.
- **R23-NEW-12:** un cuelgue sin causa en la prueba del service worker. Puede ser del arnés o de la app.
- **R23-AUD-02:** no hay prueba que pase por el botón de importar receta con el nombre engañoso. El motor es el mismo.
- **Vocabulario de los pasos (R23-01/02/03):** reglas generales sobre las palabras que la app conoce; falta la revisión profesional.
- **Recetario:** 38 recetas pasan de exacto a «≥» (R23-AUD-08).
- **Consumos antiguos sin factor (R23-AUD-04):** quedan «por revisar».
- **Huella amplia (R23-AUD-05):** puede rechazar una ventana por un cambio que no la afectaba. Es el lado seguro.
- **Rendimiento (19.7):** con 5 corridas no se puede afirmar mejora ni retroceso; queda volver a medir la cola de Explorar tras un
  guardado que sí lo afecta (p95 1.674 → 2.175 ms).
- **El entorno de prueba no es D1 ni un teléfono.** Todo lo de persistencia está probado en Chromium con SQLite en memoria.

### 19.10 Decisiones que necesitan al propietario

| ID | Pregunta | Qué hay ahora | Recomendación |
|---|---|---|---|
| D-R22-01 | Un ingrediente sin precio de la lista «no se cobra» (sal, agua, especias) o de menos de 3 g, ¿cómo se muestra? | Se mantiene la incertidumbre: total exacto NULL y «≥ mínimo» (38 recetas cambian). No hay política nueva | La del auditor: total NULL y «≥». Si se quiere otra cosa (una estimación explícita, separar costo consumido y caja), decídelo tú |
| D-R22-02 | ¿Qué hacer con una copia de seguridad antigua que está «por revisar»? | Se conserva «por revisar», sin imponerla ni borrar la protección actual | Mantenerla así; la persona autorizada decide, con trazabilidad |
| D-R22-03 | Sin espacio en el teléfono, ¿qué debe hacer la app? | Estado bloqueado y aviso; la copia de la sesión sobrevive a recargar, no a cerrar. No se promete persistencia | Falta una política y una pantalla aprobadas. Afecta también a la ventana residual de R23-AUD-06 |
| D-R21-03 | ¿Agregar «anular consumo»? | AUSENTE (no se agregó: el mandato lo prohíbe en esta ronda) | Decidirlo después; mientras, no se acredita un consumo en disputa |
| Frescos | Revisión profesional de frescos sin etiqueta, alérgenos, trazas y exclusiones | Pendiente; protocolo apagado | Revisión por un profesional con referencias chilenas vigentes |

### 19.11 Validaciones externas o físicas que siguen pendientes

Ninguna de estas se hizo. Ninguna se cuenta como aprobada.
- iPhone/Safari y Android de gama baja: service worker, pestaña vieja sin red, almacenamiento lleno, cierre de la app.
- VoiceOver, TalkBack y NVDA; zoom físico.
- D1 de prueba separado, con datos sintéticos (nunca producción).
- El ciclo real de actualización en el dominio (necesita un despliegue; prohibido en esta ronda).
- La revisión profesional de la política alimentaria.

### 19.12 Criterios para preparar la validación manual (§7 del mandato) y cierre

- **P0 y P1 del alcance:** quedan dos abiertos (R23-AUD-06 PARCIAL y R23-AUD-07 PARCIAL, con R23-NEW-13). Por eso **no** se cumplen
  todavía las condiciones internas para pedir permiso de preparar la validación manual. No se pide ese permiso en esta ronda.
- No se fija ningún porcentaje de preparación y no se promete un 100 %.
- El PR #4 sigue en borrador. El PR #5 (calendario: C01 y C02 siguen FAIL) queda aparte.
- Integrar, publicar o desplegar y agregar funciones son decisiones posteriores del propietario.
- Prompt para la auditoría independiente siguiente: `auditoria_12/PROMPT_AUDITORIA_INDEPENDIENTE.md`.


## 20. Auditoría 13: mandato de estabilización (hallazgos R24-AUD-01 … 13)

Mandato completo, tal como llegó: `qa/fase3/regresion_r14/auditoria_13/MANDATO_AUDITORIA_13.txt`.

Versión auditada (el «candidato»):
- commit `d3c7f79129977758a02a4f985947462ab2c4ffcf` (código `961ea72`);
- HTML `19d1f96197fad801dac1b2f93b6843bacbc787c423feb0d185c2f81f578fc94f` (1.350.071 bytes), `VERSION_APP` 2026-12-31-r15;
- `sw.js` `5308563abc264372a5a45e9b14a79dfea7aa5dfeb44e8306b12f15d67226ee89` (ma-2026-12-31-r15);
- punto de restauración: rama `respaldo/antes-auditoria13` = `d3c7f79`.

Versión entregada:
- rama `qa/fase-3-p0` (PR #4, **en borrador**);
- HTML final `5224d679ef54ba4505053f6f2ff41c9f69a96f7bfc0cdc492eb74f1c158216e9` (1.385.611 bytes), commit `636d0c9`;
- `VERSION_APP` 2027-01-01-r17, `sw.js` ma-2027-01-01-r17, `app/integridad.json` regenerado (los datos no cambian).

Reglas del mandato que se respetaron:
- no se fusionó, no se publicó, no se desplegó, no se tocó el PR #5. La autorización permanente de publicación (2026-12-14) **no**
  se usó, porque este mandato lo prohíbe;
- ningún D1 de producción: el servidor de las pruebas es `worker/` sobre SQLite en memoria; solo datos sintéticos (`qa24-…`);
- `PROTOCOLO_NUTRICIONAL` sigue en `null` y `PROTO_MINIMO_GLOBAL` sin definir; sin metas ni déficit para perfiles protegidos;
  ninguna tolerancia cambió; la suficiencia no se rebaja por precio; lo desconocido no se usa como cero;
- sin funciones nuevas ni cambios de interfaz: los textos nuevos son avisos o «sin dato» en pantallas que ya existían;
  D-R21-03 sigue AUSENTE (no existe «anular consumo»);
- `app/datos/incrustados.js` y `app/datos/catalogo.json` sin cambios: `node scripts/integridad.mjs --verificar` → `"ok": true`
  antes de cada commit;
- los IDs son exactamente R24-AUD-01 … 13; los errores propios llevan R24-NEW-xx (20.7);
- ninguna prueba se quitó; las históricas cuyo montaje cambió están en `auditoria_13/CAMBIOS_PRUEBAS_HISTORICAS.md`; las primeras
  corridas se conservan, también las que fallaron por errores míos.

Método por hallazgo: prueba negativa escrita **antes** de corregir y corrida sobre el candidato (sondas de
`auditoria_13/reproduccion/` y pruebas `qa/fase3/r14/47…53`), con lo esperado escrito a mano; arreglo en el motor común; controles
positivos; rutas con clic real donde se indica; mutante que deshace el arreglo; regresión completa comparada por ID.

Commits (todos en `qa/fase-3-p0`):

| Commit | Bloque | Hallazgos |
|---|---|---|
| `e168df0` | Etapa 0: restauración, copia del mandato, sondas sobre el candidato | todos |
| `81a243e` | A: pasos de receta (pronombre entre pasos, proceso negado, producto comprado y regionalismos) | 01, 02, 03, 12 (A2d/A2e) |
| `2846cf5` | B: peso de nacimiento en conflicto (incG) y porciones no válidas; NEW-06 | 04, 08, 12 (B1k/B1l) |
| `dff7d0c` | C: diario transaccional IndexedDB (W1/W2), marca rota causal, restauración con «hay que subir» en la misma escritura | 06, 07, 11, 12 (D6h/D6i/D6j) |
| `a81cd96` | migración y vuelta atrás del esquema del diario (commit aparte, como pide el mandato) | 06, 13 |
| `bb70234` | D: tienda de otra pestaña (lista única), ingrediente eliminado, compartir receta por dimensión | 05, 09, 10 |
| `c2a8c35` | rotación conjunta r16 (HTML, SW, integridad) y SWR-R24 | 13 |
| `636d0c9` | regresiones propias de la regresión completa (NEW-09…12), rotación r17, primera pasada | 08, 06, 12, 13 |
| `f748c27` | cierre 1/2: segunda pasada de la regresión, sondas de M91a, M111 y M94, guion de ensayo | 12 |
| (el commit que agrega esta sección) | cierre 2/2: pruebas AUD13.H1–H3 (tras la mutación), tercera corrida de ronda14, mutación, rendimiento, documentos y prompt | 03, 06, 07, 09, 12 |

### 20.1 Resumen por estado

| ID | Prioridad | Título | Estado |
|---|---|---|---|
| R24-AUD-01 | P0 | Pronombre entre pasos no seguido | CERRADO (motor, hogar, 9 rutas y Explorar); revisión profesional del vocabulario: PENDIENTE EXTERNO |
| R24-AUD-02 | P0 | Proceso negado crea un antecedente falso | CERRADO (motor, rutas y Explorar) |
| R24-AUD-03 | P0 | Producto comprado hereda la preparación casera; regionalismos | CERRADO (regla común «composición no confirmada»); lista de regionalismos: PENDIENTE EXTERNO (revisión competente) |
| R24-AUD-04 | P0 | Peso de nacimiento en conflicto acreditado otra vez por incG | CERRADO (motor, tres equipos, seis órdenes, histórico y cambio de unidad) |
| R24-AUD-05 | P1/P0 | Tienda desactivada en otra pestaña no absorbida | CERRADO en Chromium (clic real antes y después del aviso); el orden exacto de tareas en otros navegadores: PENDIENTE EXTERNO |
| R24-AUD-06 | P0 | W1/W2: una tercera pestaña no veía rev 2 | CERRADO con límites documentados (cuota total sin ningún almacenamiento; pestaña de versión anterior) |
| R24-AUD-07 | P1 | Marca rota bloqueada para siempre | CERRADO (recuperación causal con copia posterior aplicada y durable; rev simultánea queda pendiente); sin IndexedDB sigue en fallo (límite) |
| R24-AUD-08 | P0 | Porciones no válidas | CERRADO (validador único, formulario real, rutas, histórico); contrato D-R24-02: DECIDE EL PROPIETARIO |
| R24-AUD-09 | P1/P0 | Ingrediente eliminado no marca nutrientes incompletos | CERRADO (motor, alergia, 7 rutas, Explorar y Mis recetas); D-R24-03: DECIDE EL PROPIETARIO |
| R24-AUD-10 | P1 | «0 g de proteína» por un dato desconocido al compartir | CERRADO (botón real «Compartir receta», por dimensión) |
| R24-AUD-11 | P0 a investigar | Interrupción entre escrituras de restauración | CERRADO en el entorno de prueba (corte tras cada una de las 8 escrituras, 500/409, nueva caída, dos restauraciones); D1 real y teléfono: PENDIENTE EXTERNO |
| R24-AUD-12 | P2 | Calidad de evidencia, pruebas tardías y mutantes | CERRADO para lo pedido (ver 20.2 y 20.5); las pruebas físicas siguen NOT_RUN |
| R24-AUD-13 | P1 | Versiones rotadas juntas; validación externa | Rotación y SWR: CERRADO en Chromium aislado; despliegue, Safari/iOS, teléfonos, lectores de pantalla: PENDIENTE EXTERNO |

«CERRADO» = prueba negativa que falla en el candidato y pasa en el final, controles escritos a mano, rutas listadas y mutante
detectado. No quiere decir que la app esté terminada, que se pueda publicar ni que un teléfono real se comporte igual.

### 20.2 Ficha por hallazgo

Campos de cada ficha: gravedad · nivel de confirmación · causa raíz · entrada exacta · esperado (a mano) · observado candidato /
final · archivo:línea (HTML final) · commit · negativa / control · rutas · riesgos · mutantes · estado.

**R24-AUD-01 — P0 — Pronombre entre pasos no seguido**
- Confirmación: motor + interfaz (hogar) + Explorar.
- Causa raíz: la negación firme de un paso («No agregues leche.») se aceptaba sin mirar los pasos POSTERIORES; «Incorpórala al
  final.» retoma «la leche» con un pronombre y la vuelve a agregar.
- Entrada exacta: alergia a leche; «Crema de zanahoria» con zanahoria 100 g; pasos `["No agregues leche.", "Incorpórala al final."]`.
- Esperado: desconocido / sin confirmar (no compatible).
- Observado: candidato «compatible» (sonda `r24_01_03`, AUD13.A1a FAIL); final «sin confirmar» (PASS).
- Archivo:línea: `retomaEntrePasos` HTML:11578; su uso en la negación firme, en la lectura de pasos (~HTML:11700).
- Commit: `81a243e`.
- Negativas: A1a, A1b (proclítico «La incorporas», «Incorporarla», «Agrégala», sin tilde…). Controles: A1c («No agregar leche.»
  solo; con otro paso que no la retoma; pronombre con otro antecedente). Hogar: A1d (la alergia es de un integrante).
- Rutas: motor, entrada al plan, semana guardada/importada/sincronizada, compra, caja, Explorar (A4a, A4b).
- Riesgos: el vocabulario de pronombres es finito; un giro no listado queda del lado seguro solo si algún otro control lo detecta.
- Mutante: M131a (retomaEntrePasos siempre false) — ver 20.5.
- Estado: CERRADO; revisión profesional del vocabulario PENDIENTE EXTERNO.

**R24-AUD-02 — P0 — Proceso negado crea un antecedente falso**
- Confirmación: motor + rutas + Explorar.
- Causa raíz: `procesadosEn` registraba «moler el choclo → pasta/masa» aunque la oración lo negara («No muelas el choclo.»); luego
  «Añade la harina» parecía la propia masa casera.
- Entrada exacta: alergias trigo y leche; único ingrediente «Choclo QA22» 100 g; `["No muelas el choclo.", "Añade la harina…"]`.
- Esperado: sin confirmar.
- Observado: candidato compatible (A2a FAIL); final sin confirmar (PASS).
- Archivo:línea: `PROC_CLASE` HTML:11647, filtro `NO_PROCESO_ANTES` HTML:11652.
- Commit: `81a243e`.
- Negativas: A2a, A2b («No tritures», «Cocina sin moler», «Si quieres, muele» = condicional). Controles: A2c (molienda real que forma
  la pasta); AUD13.A2d (con R20-AUD-05: «Licúa el choclo.» + «Agrega la crema de choclo.» queda sin confirmar por la leche).
- Rutas: A4a/A4b. Mutante: M131b. Estado: CERRADO.

**R24-AUD-03 — P0 — Producto comprado hereda la preparación casera; regionalismos**
- Confirmación: motor + rutas.
- Causa raíz: un producto con señal de compra («del tarro», «de la tienda», «comprada») o un nombre regional de producto elaborado
  se leía como la pasta formada en casa. Regla común nueva: todo producto comprado o regional es **composición no confirmada**.
- Entrada exacta: alergias trigo y leche; «Choclo QA22» 100 g; `["Muele el choclo hasta formar una pasta de choclo.", "Agrega la pasta de choclo del tarro."]`.
- Esperado: sin confirmar («los pasos agregan … un producto comprado»).
- Observado: candidato compatible (A3a FAIL); final sin confirmar (PASS).
- Archivo:línea: `REGIONAL_ELABORADO` HTML:11757, `compradoTras` HTML:11765, `productoElaboradoPaso` HTML:11771.
- Commit: `81a243e`.
- Negativas: A3a, A3b (tarro, tienda, bolsa, comprada, regionalismos). Controles: A3c («Agrega sal.», «Vierte la mezcla»).
- Rutas: A4a/A4b. Mutantes: M131c, M131d; históricos adaptados M123e/M123f. M131c sobrevivió a la primera corrida (ninguna
  prueba tenía «…que compraste» con un producto genérico): prueba añadida AUD13.H1, ahora detectado (20.5). M123f ya no se detecta:
  la regla común lo cubre (doble defensa, 20.5). Riesgos: la lista de regionalismos es finita.
- Estado: CERRADO; lista de regionalismos PENDIENTE EXTERNO (revisión competente).

**R24-AUD-04 — P0 — Peso de nacimiento en conflicto acreditado otra vez por incG**
- Confirmación: motor.
- Causa raíz: la unión de lotes dejaba `factorEv` en null cuando las copias chocaban (100 vs 200 g/un), pero `incG` (gramos del
  histórico incorporado) volvía a acreditar ese evento con uno de los dos pesos.
- Entrada exacta: lote 3 un; consumo e = 1 un (100 g); copia A nació a 100 g/un, B a 200 g/un; C = A corregida.
- Esperado: peso null, 0 g acreditados, 100 g «sin cantidad»; lo mismo en los 6 órdenes y con tres equipos.
- Observado: candidato acreditaba (B1a FAIL); final null/0/100 (PASS).
- Archivo:línea: `gramosEventos`, HTML:3391 (un factor de nacimiento en conflicto anula también incG).
- Commit: `2846cf5`.
- Negativas: B1a, B1b (tres equipos, seis órdenes), B1d (histórico incorporado, cambio de unidad). Controles: B1c (copias que no
  chocan siguen acreditando 100 g; lote en gramos corregido).
- Mutante: M132a. Estado: CERRADO.

**R24-AUD-05 — P1/P0 — Tienda desactivada en otra pestaña no absorbida**
- Confirmación: interfaz con clic real en dos pestañas.
- Causa raíz: `revalidaContexto` absorbía de la otra pestaña una lista de secciones escrita a mano que no incluía todas las que
  forman el contexto (tiendas activas). Arreglo: una sola lista de dependencias (`CLAVES`).
- Entrada exacta: A abre «Menú de menor costo» con Jumbo activa; B desactiva Jumbo con clic real; A toca «Pasar a la semana».
- Esperado: no se aplica, aviso «cambiaron tus pagos…», 0 cambios; lo guardado no se toca.
- Observado: candidato aplicaba (D5a FAIL); final no aplica (PASS).
- Archivo:línea: `absorbeOtraPestana` HTML:5748, llamada con `CLAVES` HTML:5757.
- Commit: `bb70234`.
- Negativas: D5a (antes del aviso de almacenamiento), D5c (tienda activada), D5f (solo la tienda, a nivel función). Controles:
  D5b (después del aviso), D5d (oferta retirada), D5e (sin cambios: aplica).
- Riesgos: «antes del aviso» en Chromium real depende del orden de tareas; se forzó con un oyente registrado antes de la app
  (R24-NEW-08). C5f (40.000/30.000/8.000/5.000 → 43.000, exceso 3.000; reserva 10 % → 36.000, exceso 7.000; control compra 2.000)
  sigue en la regresión (20.4).
- Mutante: M132b. Estado: CERRADO en Chromium.

**R24-AUD-06 — P0 — W1/W2: una tercera pestaña no veía rev 2**
- Confirmación: tres contextos reales (A, B, C) con barreras.
- Causa raíz: localStorage no tiene transacciones entre pestañas; la pestaña sin espacio (B) solo podía avisar quitando sellos y,
  según el orden (W1: A ya borró el registro; W2: B quitó el sello tarde), no quedaba marca durable.
- Arreglo: diario transaccional IndexedDB `ma_diario` (esquema 1, tiendas «fallos» y «meta»); marcar escribe ahí cuando el
  registro no cabe; soltar se hace DENTRO de una transacción que vuelve a leer todo. C nunca confirma rev 2 con una copia rev 1.
- Entrada exacta: A con fallo «recetas» rev 1 y su copia rev 1; B sin espacio marca rev 2 en W1 y en W2.
- Esperado: C ve «fallo»; rev 1 no suelta; cero marcas huérfanas.
- Observado: candidato C veía la sección buena (C6a/C6b FAIL); final fallo (PASS).
- Archivo:línea: HTML:1592 (`DIARIO_NOMBRE`), `diarioAnota` :1627, `diarioSuelta` :1636, `sueltaFallo` :1548, `diarioListo` :1661.
- Commits: `dff7d0c`, migración y vuelta atrás `a81cd96` (AUD13.G1–G4: migración idempotente, rollback a d3c7f79 y vuelta,
  esquema mayor, `onversionchange`), R24-NEW-10 `636d0c9`.
- Negativas: C6a, C6b, C6d (cierre abrupto, mandato D6h). Controles: C6c (B con espacio), C6e (cuota total: no se promete marca
  universal), C7d (fallo normal se suelta al instante; otra cuenta no ve).
- Límites documentados: sin localStorage, IndexedDB ni sesión no hay marca universal; una pestaña de versión anterior no lee el
  diario (sigue con los sellos quitados, lado seguro).
- Mutantes: M133a, M133b; históricos M109d/M126g con notas (20.5). M133b sobrevivió a la primera corrida: faltaba la carrera en
  que el aviso de B aún no llega a A; prueba añadida AUD13.H2, ahora detectado. Estado: CERRADO con límites.

**R24-AUD-07 — P1 — Marca rota bloqueada para siempre**
- Causa raíz: un registro sin sello no se podía conciliar nunca (D6i codificaba el bloqueo permanente).
- Arreglo: recuperación causal. Una copia pedida DESPUÉS de ver el registro roto, recibida, aplicada y guardada lo cubre, y solo
  dentro de la transacción del diario; un rev simultáneo (rev 8) queda pendiente. Nunca un sello ficticio ni una ficha aceptada
  solo por su número.
- Entrada exacta: registro rev 1 roto; copia anterior y copia posterior; rev 8 simultáneo.
- Observado: candidato: bloqueo permanente (C7a FAIL); final: la posterior suelta, la anterior no, rev 8 queda (PASS).
- Archivo:línea: HTML:1548 (`x.diario || x.roto` → `diarioSuelta`).
- Commit: `dff7d0c`. Negativas: C7a, C7b. Controles: C7c (sin IndexedDB sigue en fallo), C7d.
- Mutante: M133c. Estado: CERRADO; sin IndexedDB sigue bloqueado (límite, lado seguro).

**R24-AUD-08 — P0 — Porciones no válidas**
- Causa raíz: `porciones||1` convertía 0, null o «» en 1 sin aviso y −2 dividía (−50 kcal, −$250, la receta entraba al plan).
- Arreglo: validador único `porcionesNum`/`porcionesReceta` (HTML:2169/2176): número finito > 0, ≤ 1000, en cuartos; todo lo demás
  es desconocido. Una línea interna sin id y sin el campo es 1 porción (R24-NEW-09). Receta con porciones no válidas: se conserva
  «por revisar», no se calcula por porción, no entra al plan, no se compra ni se descuenta.
- Entrada exacta: Arroz QA24 100 g (100 kcal, 10 g, $500), receta con porciones −2.
- Esperado: costo por porción null (incompleto), 6 dimensiones desconocidas, no entra al plan.
- Observado: candidato −50 kcal, −$250, entra (B2a FAIL); final desconocido (PASS).
- Commits: `2846cf5`; `636d0c9` (NEW-09).
- Negativas: B2a, B2b (0, null, «», «mal», NaN, ∞, −0,5, 1/3, 1e9, «1.5.2», «2 porciones»). Controles: B2c (1, 2, 0,5, «1,5»,
  $0 explícito). Rutas: B2d (plan manual, semana guardada/importada/sincronizada, compra, caja, detalle). Formulario real con
  clics: B2e. Histórico: B2f.
- Decisión del propietario: D-R24-02 (contrato: positivo, ≤ 1000, en cuartos). Mutantes: M134a, M134b, M139a. Estado: CERRADO.

**R24-AUD-09 — P1/P0 — Ingrediente eliminado no marca nutrientes incompletos**
- Causa raíz: un ingrediente que ya no existe solo marcaba el costo; los nutrientes quedaban «exactos».
- Arreglo: en `calculaReceta` (HTML:2196) un ingrediente ausente deja TODAS las dimensiones incompletas (subtotal «≥»), peso
  incompleto y costo exacto null; en el diario (`nutItem`, HTML:2737) es desconocido, no 0.
- Entrada exacta: arroz 100 g (100 kcal, 10 g prot, 20 carb, 1 gras, 1 fib, 1 sod, $500) + referencia «noexiste» 100 g.
- Esperado: todas incompletas, ≥ 100 kcal y ≥ 10 g, peso incompleto, costo null; con alergia no confirmada. Control: solo arroz exacto.
- Observado: candidato nut.falta = [] y 100 kcal exactas (D9a FAIL); final incompleto (PASS).
- Commit: `bb70234`. Negativas: D9a, D9c (rutas: guardada y recargada, importada, plan, diario, exportación, Explorar y Mis recetas
  con el mismo contrato). Control con alergia: D9b.
- Decisión del propietario: D-R24-03 (sin restricciones no se bloquea del plan, solo queda incompleta). Mutantes: M135a, M135b (M135b
  sobrevivió a la primera corrida; prueba añadida AUD13.H3 con clic real, ahora detectado).
- Estado: CERRADO.

**R24-AUD-10 — P1 — Compartir receta imprime «0 g de proteína» por un dato desconocido**
- Causa raíz: `textoReceta` usaba `p.prot||0`.
- Arreglo: por dimensión (HTML:7104): «proteína sin dato» si no se sabe; «≥» si es subtotal; 0 real se conserva; cantidad
  ilegible «cantidad sin dato»; ingrediente eliminado «(ingrediente eliminado: sin dato)».
- Entrada exacta: arroz 100 g (100 kcal, prot null); `textoReceta({nombre:"QA", porciones:1, ing:[{alim:"a", g:100}]})`.
- Esperado: «100 kcal y proteína sin dato por porción».
- Observado: candidato «0 g de proteína» (D10a FAIL); final «proteína sin dato» (PASS), probado con el botón real «Compartir receta»
  y el portapapeles capturado.
- Commit: `bb70234`. Mutante: M136a. Estado: CERRADO.

**R24-AUD-11 — P0 a investigar — Interrupción entre escrituras de restauración**
- Causa raíz confirmada: la marca «hay que subir» (SYNC.sucio) se ponía en OTRA escritura después del sello; si la pestaña se
  cerraba entre las dos, el registro quedaba sellado solo en ese teléfono (corte tras la escritura 7: C11b.7 FAIL en el candidato).
- Arreglo: el paso 3 de `restauraBorrado` pone SYNC.sucio en la misma escritura del estado (HTML:8020), con vuelta atrás si falla.
- Entrada exacta: sincronización con la lápida de «i:r», restauración completa; se cierra A tras cada una de las 8 escrituras
  durables; una pestaña C nueva sincroniza primero.
- Esperado: antes del sello, restaurable o recuperación pendiente; después, un solo registro vivo con sello mayor que la lápida,
  sin intención activa; sin duplicados ni reapariciones silenciosas.
- Observado: candidato falla C11b.7, C11d (500/409), C11e (nueva caída); final 12/12.
- Commit: `dff7d0c`. Se mantienen D10a/b y E10a–f (PASS en la regresión). Mutante: M137a.
- Estado: CERRADO en el entorno de prueba; D1 real y teléfono: PENDIENTE EXTERNO.

**R24-AUD-12 — P2 — Calidad de evidencia, pruebas tardías y mutantes**
- A11Y-R6 comprobación «zoom con Ctrl +» es **NOT_RUN** (ronda6.mjs:646), no BLOCKED, aunque su grupo esté BLOCKED (20.4).
- A2d/A2e reforzadas: A5a (causa única del bloqueo de A2d), A5b (rutas de A2e). B1k/B1l: B1b (tres equipos), B1d (histórico y unidad).
- D6h → C6d (cierre abrupto y C). D6i ya no codifica un bloqueo permanente: su contrato lo reemplazan C7a/C7b/C7c (D6i sigue
  pasando porque mira el instante síncrono). D6j: B auténtica rev 2 en C6a/C6b; el montaje de D6j se ajustó (R24-NEW-11).
- Notas M109d/M111b/M111d/M91a/M94b/M126g: 20.5. Mutantes nuevos M131–M139: 20.5 (97 de 104 detectados tras las pruebas
  AUD13.H1–H3, escritas después de la primera corrida porque 3 sobrevivientes no eran equivalentes).
- C5f, las 7 pruebas tardías y las suites históricas corrieron sobre el MISMO HTML final (segunda pasada) y se compararon por ID (20.4).
- C01/C02 siguen FAIL (PR #5), no se esconden.
- Estado: CERRADO para lo pedido.

**R24-AUD-13 — P1 — Versiones rotadas juntas; validación externa**
- Rotación conjunta VERSION_APP (HTML:330), `sw.js` VERSION (sw.js:20) e `integridad.json`: r15 → r16 (`c2a8c35`) → r17 (`636d0c9`,
  porque el código cambió otra vez con NEW-09/10).
- SWR-R24 (51_auditoria13e.mjs): d3c7f79 instalado → candidato publicado → sin internet → módulo alterado/ausente → vuelta atrás →
  reproducción del defecto sin rotar (SWR.6). Candidato 1/7, final 7/7. SW-R7, VER-R12 y SWR-R22 en la regresión.
- Esquema del diario: migración idempotente y vuelta atrás (AUD13.G1–G4, `auditoria_13/migracion/MIGRACION_Y_VUELTA_ATRAS.md`).
- Mutante: M138a (marca sin rotar), históricos M112/M130a adaptados.
- PENDIENTE EXTERNO (no es PASS): D1 aislado autorizado, Safari/WebKit, iPhone, Android de gama baja, VoiceOver/TalkBack/NVDA, zoom
  físico, actualización real, rendimiento y memoria en teléfonos, revisión competente de alérgenos y frescos.

### 20.3 Requisitos del mandato para R24-AUD-12 (uno por uno)

| Pide el mandato | Qué se hizo | Dónde |
|---|---|---|
| Conteo 1925/2/13/8/5/1 y A11Y-R6 n.º 2 (zoom Ctrl +) como NOT_RUN, no BLOCKED | `conteo_por_id.mjs` lo cuenta así (columna «clase contada»); `ronda6.mjs:646` | 20.4 |
| No sumar pytest ni las tardías al total | pytest va aparte; las tardías están dentro de ronda14 y se cuentan una vez, por ID | 20.4 |
| A2d: causa única; A2e: rutas con importación | AUD13.A5a (nombre sin «crema» y sin leche: el bloqueo viene SOLO de «Sirve la crema.»), AUD13.A5b (todas las rutas, incluida la importación) | `47_auditoria13a.mjs` |
| B1k: incG y tres equipos; B1l: histórico incorporado y cambio de unidad | AUD13.B1b (tres equipos, 6 órdenes), AUD13.B1d | `48_auditoria13b.mjs` |
| D6h: cierre abrupto y C | AUD13.C6d | `49_auditoria13c.mjs` |
| D6i: no codificar bloqueo permanente | D6i sigue igual (mira el instante); el contrato de recuperación está en AUD13.C7a/C7b/C7c | `CAMBIOS_PRUEBAS_HISTORICAS.md` |
| D6j: B auténtica rev 2; C debe ver | AUD13.C6a/C6b con tres pestañas reales; el montaje de D6j se ajustó (R24-NEW-11) | 20.7 |
| M109d: no equivalente en carrera o cierre | Se mantiene SIN declarar equivalente (20.5) | 20.5 |
| M111b/M111d: probar hidratación, importación, reemplazo del mismo largo, catálogo, memoria caliente, otra cuenta, actualización del SW | Sonda `m111_m94_r24.js`, 10 pasos, final y 6 mutantes | 20.5 |
| M91a: medianoche, semana que cruza de mes, vencimientos, vigencia de promoción, reloj atrás; mantener el día | Sonda `m91a_r24.js`, 11 escenarios, final, mutante y candidato; el día SE MANTIENE (y R24-NEW-13) | 20.5 |
| M94b: cambio de cuenta con recálculo interrumpido, vuelta, sin conexión | En la misma sonda (pasos 8–10) | 20.5 |
| M126g: sin mérito adicional | No se le atribuye: M126d solo ya se detecta | 20.5 |
| «Mutación no es éxito si falla el arnés» | ERROR_EJECUCION se informa aparte y no cuenta como detectado (0 en la corrida completa); los «sin resultado» de la corrida filtrada no se cuentan | 20.5 |
| Mutantes de 01, 02, 03, 04, 05, 06/07, 08, 09, 10, 11 y 13 | M131a–M139b (20.5); los 3 que sobrevivieron sin ser equivalentes tienen prueba nueva (AUD13.H1–H3) | `mutacion/mutantes.py`, `54_auditoria13h.mjs` |
| C5f y las 7 tardías + suites históricas en el MISMO HTML final, comparadas por ID | Segunda pasada sobre `5224d679…` | 20.4 |
| C01/C02 FAIL sin esconder | Siguen FAIL | 20.4 |
| Revisar pytest `nutDato` (arnés, sin rebajar aserciones) | Arnés de pytest ajustado por `porcionesReceta` (R24-NEW-12); ninguna aserción cambió | 20.7 |
| No tratar guardas de texto o existencia como garantía funcional | Las pruebas nuevas miran el resultado del motor o la interfaz real; las comprobaciones de «higiene» se cuentan aparte (9) y no cierran nada | 20.4 |

### 20.4 Regresión completa sobre el HTML final

Herramienta: `auditoria_13/herramientas/regresion_completa.sh`. Evidencia: `auditoria_13/regresion_final/`.

- **Primera pasada** (sobre `c2a8c35`, HTML r16, conservada): encontró R24-NEW-09, 10, 11 y 12 (20.7). Fallos: ronda6 6, ronda8 1,
  ronda12 1, ronda14 2, pytest 5.
- **Segunda pasada** (sobre `636d0c9`, HTML `5224d679…`, el final): 2.582 s; el HTML era el mismo al empezar y al terminar; app/ y
  worker/ iguales al commit.

| Suite | Resultado (segunda pasada) |
|---|---|
| ronda3 | 100 PASS · 1 BLOCKED · 1 NOT_RUN |
| ronda4 | 82 PASS · 4 NOT_RUN · 1 BLOCKED |
| ronda5 | 53 PASS · 1 NOT_RUN · 1 BLOCKED |
| ronda6 | 80 PASS · 3 BLOCKED (uno se cuenta NOT_RUN: zoom con Ctrl +) |
| matriz | 26 PASS · 2 FAIL (C01, C02: calendario 2027 del PR #5, a propósito) · 5 NOT_RUN · 1 BLOCKED |
| ronda7 | 113 PASS · 1 BLOCKED |
| ronda8 | 289 PASS · 3 NO_APLICA · 1 BLOCKED · 1 AUSENTE |
| ronda9 | 56 PASS |
| ronda10 | 71 PASS |
| ronda11 | 65 PASS |
| ronda12 | 159 PASS · 1 NO_APLICA |
| ronda13 | 139 PASS · 1 NOT_RUN |
| ronda14 | 769 PASS · 1 NO_APLICA (incluye C5f y las 7 tardías: A2d, A2e, B1k, B1l, D6h, D6i, D6j, todas PASS) |
| pytest | 93 PASS · 1 omitida (aparte, no se suma) |
| integridad | `"ok": true` |

Conteo por ID (`conteos_por_id.txt`): **PASS 2.002 · FAIL 2 · NOT_RUN 13 · BLOCKED 8 · NO_APLICA 5 · AUSENTE 1**, n = 2.031
(= 1.954 de la auditoría 12 + 77 comprobaciones nuevas netas); 9 comprobaciones de higiene dentro de los PASS. NOT_RUN 13 y
BLOCKED 8: los mismos IDs de la auditoría 12.

Comparación por ID (`compara_pasadas.mjs`):
- con la primera pasada de la auditoría 12: **0 cambios de clase**; 85 comprobaciones nuevas (todas PASS); 8 solo cambiaron de texto
  (el número de versión r15 → r17 en SWR-R22 y SWR-R23), y siguen PASS;
- con la primera pasada de esta auditoría: 10 de FAIL a PASS (los de R24-NEW-09, 10 y 11), 0 de PASS a otra clase; 13 solo de texto
  (versión r16 → r17 y un id aleatorio de C11b.3).

La candidata (`d3c7f79`) con los mismos archivos de prueba: ronda14 727 PASS · 42 FAIL · 1 NO_APLICA. Los 42 FAIL son las pruebas
nuevas de esta auditoría (reproducción de los hallazgos) y se esperan.

- **Tercera corrida, solo ronda14** (`regresion_final/tercera_pasada_ronda14/`, 2027-01-02, mismo HTML `5224d679…` al empezar y al
  terminar), porque después de la mutación se agregó el grupo AUD13H-R24 (20.5): final **772 PASS · 1 NO_APLICA** (773; 1.410 s);
  candidata 727 PASS · 45 FAIL · 1 NO_APLICA (los 42 de antes + H1, H2, H3). Comparada por ID con la segunda pasada: 769 iguales,
  **0 cambios de clase**, 3 nuevas (H1–H3, PASS) y el texto de C11b.3 (id aleatorio) distinto.

**Conteo final por ID** (`regresion_final/conteo_final_combinado/`: la segunda pasada con ronda14 y ronda14_antes de la tercera
corrida): **PASS 2.005 · FAIL 2 · NOT_RUN 13 · BLOCKED 8 · NO_APLICA 5 · AUSENTE 1**, n = 2.034; 9 de higiene dentro de los PASS.
pytest (93 PASS, 1 omitida) va aparte y no se suma.

### 20.5 Prueba de mutación, sondas y notas del mandato

Herramienta: `auditoria_13/mutacion/corre.sh` (el mismo arnés y el mismo `clasifica.mjs` de las auditorías 11 y 12), lista
`auditoria_13/mutacion/mutantes.py`: la lista final de la auditoría 12 adaptada donde el texto cambió, más los 18 nuevos
M131a–M139b. Un mutante deshace UN arreglo en una copia del HTML final; se corren todos los grupos que lo deberían notar.
«ERROR_EJECUCION» (el arnés no terminó) **no** cuenta como detectado.

**Primera corrida** (2027-01-01 23:28Z → 2027-01-02 00:51Z, 104 mutantes, 111 trabajos, 3 en paralelo;
`mutacion/resultado_mutacion.txt` y `resultado_mutacion_salida_completa.txt`):

| DETECTADO | SOBREVIVE | ERROR_EJECUCION | NO_APLICA |
|---|---|---|---|
| 94 | 10 | 0 | 0 |

Sobrevivientes de la primera corrida, uno por uno:

| Mutante | Qué deshace | ¿Equivalente? | Qué se hizo |
|---|---|---|---|
| M131c_compradoNoCuenta (nuevo) | `productoElaboradoPaso` ya no mira «comprado» | **No, y toca seguridad.** Con alergia a leche y solo zanahoria declarada, «Agrega la mezcla que compraste.», «Agrega el caldo que compraste.» y «Agrega la base que compraste.» se APROBABAN (sonda `sobrevivientes_r24.js`) | prueba nueva AUD13.H1 |
| M133b_sueltaSinCubrir (nuevo) | la transacción del diario ya no vuelve a revisar si la copia cubre todo | **No.** Si el aviso de otra pestaña (B, sin espacio, fallo rev 8) todavía no llegó, una copia rev 5 BORRABA la entrada rev 8 de B: el fallo desaparecía para todas las pestañas | prueba nueva AUD13.H2 (carrera real: el aviso entre pestañas es asíncrono) |
| M135b_diarioEliminadoCero (nuevo) | «Agregar lo que comí» con una receta eliminada vale 0 | **No.** Sumada con clic real y eliminada antes de guardar, quedaba «0 kcal» exactas en el diario | prueba nueva AUD13.H3 |
| M123f_compradoNoCuenta (histórico) | la excepción de lo «formado en un paso anterior» ya no mira la compra | **Equivalente en el estado, no en el texto.** En la auditoría 12 lo detectaba AUD12.A3b; ahora la regla común de R24-AUD-03 (`productoElaboradoPaso`) detiene el mismo caso: el estado sigue «no confirmado» y solo cambia el motivo («producto comprado» en vez de «receta que se contradice: trigo»), sonda `sobrevivientes_r24.js`, caso `pastaDeLaBolsa` | se conservan las dos defensas; no se declara mérito |
| M126b_sinSelloSeBorra (histórico) | la limpieza ya no se salta un registro sin sello | **No alcanzable en Chromium desde R24-AUD-06.** Un registro sin sello ya se marca «roto» (HTML:1464) y `sueltaFallo` lo manda al diario antes (HTML:1548), en la MISMA tarea síncrona: el sello no puede cambiar entre las dos lecturas (otra pestaña escribe entre tareas, medido). En la auditoría 12 lo detectaba D6i; ahora D6i pasa por el diario | se conserva (defensa para navegadores donde el almacenamiento cambie dentro de una tarea: no probado) |
| M109d_sueltaDejaSello (histórico) | la limpieza deja el sello | **No se declara equivalente** (lo pide el mandato). En serie, `refrescaFallo` quita el sello huérfano; en una carrera o un cierre, un sello huérfano solo no crea ni suelta un fallo, y desde R24-AUD-06 la pestaña sin espacio usa el diario. No se encontró una entrada que lo distinga; eso no demuestra que no exista | SOBREVIVE, se conserva el borrado del sello |
| M111b_sinVersionPub / M111d_catalogoSinVersionPub (históricos) | la memoria de Explorar ya no mira la versión publicada del recetario / del catálogo | **Doble defensa, no equivalencia global.** Sonda `m111_m94_r24.js` (10 pasos con la memoria caliente: hidratación, reemplazo del mismo largo, mismo objeto, catálogo del mismo largo, alergia nueva, importación, actualización del SW, otra cuenta, vuelta con recálculo interrumpido, sin conexión): final, M111b y M111d, 0 resultados viejos. Sin versión Y sin identidad: M111e (2 viejos en reemplazo y mismo objeto) y M111f (catálogo, alergia, importación: 1 cada uno) | se conservan las dos (versión e identidad) |
| M94b_firmaSinCuenta (histórico) | la firma de la memoria ya no lleva la cuenta | **Doble defensa.** Misma sonda, pasos 8–10: 0 viejos. Sin cuenta NI vaciado (M94c) lo detecta AUD10I.18m | se conservan las dos |
| M91a_compraSinDia (histórico) | la memoria de la compra ya no lleva el día | **No se demuestra independencia.** Sonda `m91a_r24.js`, 11 escenarios con reloj fijo (medianoche, vencimiento hoy, promoción hasta hoy, precio de 60 días, semana que cruza de mes con promoción y vencimiento, reloj atrás, semana elegida): en los 11, igual en el final, el mutante y el candidato. Pero `vistaCompras` usa `diasDesde`, `esAntiguo` y `finanzasSemana`, que dependen del día | SOBREVIVE, el día SE MANTIENE en la clave. La sonda encontró R24-NEW-13 (20.7) |

M126g (M126c + M126d juntos): detectado, pero M126d solo ya se detecta (AUD12.D6d, D6h, AUD13.C6e): **no se le atribuye mérito
adicional**.

Mutantes nuevos M131a–M139b (uno o más por hallazgo): 18; en la primera corrida 15 detectados y 3 sobrevivientes (M131c, M133b,
M135b, arriba).

**Pruebas escritas DESPUÉS de la mutación** (`qa/fase3/r14/54_auditoria13h.mjs`, grupo AUD13H-R24; lo esperado escrito a mano
antes de correr):
- AUD13.H1 (R24-AUD-03): los tres «…que compraste» no son compatibles; controles «Agrega la mezcla.» compatible y, sin
  restricciones, compatible.
- AUD13.H2 (R24-AUD-06/07): A no vio rev 8 (premisa comprobada: `vio8=false`); la copia rev 5 no borra la entrada rev 8 del diario y
  la sección sigue en fallo; al leer el diario, una copia rev 8 suelta todo sin marcas.
- AUD13.H3 (R24-AUD-09): receta sumada con clic y eliminada antes de guardar: las 6 dimensiones «sin dato»; control 100 kcal.

| Versión | H1 | H2 | H3 |
|---|---|---|---|
| final (`5224d679…`) | PASS | PASS | PASS |
| M131c | **FAIL** | PASS | PASS |
| M133b | PASS | **FAIL** | PASS |
| M135b | PASS | PASS | **FAIL** |
| candidato `d3c7f79` | FAIL | FAIL (no tiene diario) | FAIL |

Salidas: `reproduccion/salidas/aud13h/`. **Segunda corrida** solo de esos 3 (filtro `^(M131c|M133b|M135b)`,
`mutacion/resultado_mutacion_tras_AUD13H.txt`): los 3 DETECTADO (AUD13.H1, H2, H3). `clasifica.mjs` lista los 101 no corridos
como «sin resultado»; no son fallas del arnés y no se cuentan.

Resultado después de las dos corridas: **97 DETECTADO · 7 SOBREVIVE (M91a, M94b, M109d, M111b, M111d, M123f, M126b) · 0
ERROR_EJECUCION · 0 NO_APLICA**, de 104. No se declara equivalente ninguno de los 7: cuatro son defensas dobles comprobadas, uno
no es alcanzable en Chromium, dos quedan sin demostrar.

### 20.6 Rendimiento y tamaño

Misma sonda PX10 de las auditorías 10 y 12 (recetario de 1.560 recetas, hogar de 4 con restricciones para Explorar, semanas de 1, 4
y 7 integrantes), con `auditoria_12/rendimiento/corre.sh`: base `d3c7f79` y final alternadas, 5 corridas de cada una, **solas** (sin
otras pruebas corriendo), 2027-01-02 01:24:33Z → 01:31:01Z. Evidencia: `auditoria_13/rendimiento/corrida/` (`resumen.txt`,
`resumen.json`, `rangos_min_max.txt`).

| Medida (ms) | base p50 / p90 | final p50 / p90 | mínimo–máximo base | mínimo–máximo final |
|---|---|---|---|---|
| abrir | 272 / 378 | 263 / 278 | 264–378 | 242–278 |
| Explorar en frío | 1.434 / 1.443 | 1.452 / 1.512 | 1.424–1.443 | 1.375–1.512 |
| Explorar tras guardar algo relevante (30 medidas) | 1.114 / 1.333 | 1.206 / 1.389 | 923–1.364 | 922–1.847 |
| semana, 1 integrante (10 medidas) | 2.930 / 3.496 | 2.927 / 3.311 | 2.280–3.604 | 2.662–3.546 |
| semana, 4 integrantes | 4.608 / 5.019 | 4.440 / 4.760 | 3.854–5.261 | 4.129–4.977 |
| semana, 7 integrantes | 5.041 / 5.645 | 5.339 / 5.678 | 4.833–5.937 | 4.848–6.717 |

Explorar con la memoria tibia: 2 ms en las dos; tareas largas: 7 en las dos. Lectura honesta: **no se puede afirmar ni una mejora ni
un retroceso**. En todas las medidas los rangos de base y final se superponen, y la variación entre corridas de la MISMA versión
(p. ej. semana de 1 integrante en la base: 2.280–3.604) es mayor que la diferencia entre versiones. El máximo de la final en «tras
guardar algo relevante» (1.847) y en la semana de 7 (6.717) son medidas sueltas; el p90 está cerca del de la base. Son medidas en un
contenedor, no en un teléfono: el rendimiento en teléfonos sigue PENDIENTE EXTERNO.

Tamaño (calculado con un script): HTML final 1.385.611 bytes = 66,07 % de 2 MiB; +35.540 bytes frente al candidato (1.350.071).
El módulo de datos no cambió.

### 20.7 Errores propios (R24-NEW-01 … 13)

En pruebas o sondas nuevas (la primera corrida se conserva; lo esperado no cambió):
- **R24-NEW-01** (sonda de la Etapa 0): el «agua» de dos controles se montó como «Bebidas» sin etiqueta revisada; corregido en la v2.
- **R24-NEW-03** (`47_auditoria13a.mjs`, AUD13.A2d): el primer control esperaba aprobado «Licúa el choclo.» + «Agrega la crema de
  choclo.» con alergia a leche, contra la regla R20-AUD-05 (crema = producto no declarado). Se conserva como negativa.
- **R24-NEW-04** (`48_auditoria13b.mjs`): «1,5» en un campo numérico se leía 15 y un precio 0 sin `gratis:true` (contrato R7-10).
- **R24-NEW-05** (`50_auditoria13d.mjs`, C11d): la ruta 500/409 se instalaba después de la primera sincronización de C (no probaba nada).
- **R24-NEW-07 / 07b** (`52_auditoria13f.mjs`): comparaciones contra el estado equivocado (lo de antes, o la memoria de B).
- **R24-NEW-08** (`52_auditoria13f.mjs`): el oyente que retiene el aviso de almacenamiento se registraba después de los de la app.

En el código, encontrados y corregidos antes de entregar:
- **R24-NEW-02** (Bloque A): la primera regla de producto elaborado era demasiado amplia; se midió en todo el recetario (sonda
  `r24_A_dif`, 9 hogares: 0 recetas cambian de estado con la regla final) antes de usarla.
- **R24-NEW-06** (Bloque B, lo encontró AUD13.D5): la regla de porciones se aplicaba también a objetos de UN producto, sin porciones; el
  «Menú de menor costo» decía que las restricciones dejaban fuera 18 alimentos en un hogar sin restricciones.
- **R24-NEW-09** (lo encontró la regresión: ronda6 INV-R6 ×5, IND-R6, ronda8 REC-R8): una línea interna sin id ni porciones
  (`descuentaReceta({ing}, 1)`) quedó con porciones desconocidas y no descontaba nada. Misma raíz que NEW-06, ahora en un solo lugar:
  `porcionesReceta` (HTML:2176).
- **R24-NEW-10** (lo encontró la regresión: ronda12 COM-R12 E.2; bisección en `corridas/regresiones_propias/`): desde el diario, la
  sección queda «pendiente» hasta leerlo, y la conciliación de compras al arrancar la saltaba; una marca «comprado» de una compra
  anulada volvía a cobrarse. Arreglo: `iniciar()` espera el diario (`diarioListo`, tope 4 s) antes de conciliar (HTML:1661, :14099).

En pruebas históricas cuyo MONTAJE supone el almacenamiento anterior (lo esperado no cambia; diff en `CAMBIOS_PRUEBAS_HISTORICAS.md`):
- **R24-NEW-11**: AUD10F.13c llena localStorage para que la marca no se pueda guardar; con el diario la marca sí queda (en IndexedDB):
  el montaje ahora llena también el diario. AUD12.D6j heredaba entradas del diario de casos anteriores (la app, bien, seguía en fallo):
  el montaje ahora parte con el diario vacío y espera su cola.
- **R24-NEW-12** (pytest): las pruebas que copian solo un bloque del HTML no tenían `porcionesReceta`; y dos fixtures de planificador
  tenían una receta con id sin porciones. Arnés ajustado; ninguna aserción cambió (93 PASS, 1 omitida).

Encontrado al cierre y **no corregido** (preexistente, fuera de los IDs del mandato):
- **R24-NEW-13 — P1 — ABIERTO.** La compra estimada de la semana usa el precio de una OFERTA cuyo «hasta» ya pasó. Entrada (sonda
  `m91a_r24.js`, escenario `cruceDeMesPromo`): arroz 400 g × 7 almuerzos; precio pagado $200/100 g (31-03) y oferta de referencia
  $5.000 por 5 kg (31-03, `oferta:true`, `hasta:"2027-03-31"`); el 1-04 la compra estimada es **$5.000** (con la oferta vencida),
  cuando sin ella es $5.600. Igual en la candidata `d3c7f79` (preexistente). Causa: `vigentesPorTienda` (HTML:1995) toma el registro
  más reciente de cada formato sin mirar `hasta`; solo la recomendación de granel (`precioVigenteGranel`, HTML:3777) lo mira.
  Efecto: el gasto de la semana se subestima (el presupuesto es una restricción obligatoria). Arreglo recomendado (no aplicado, toca 5
  llamadas y cambia totales; necesita su negativa primero y una regresión completa): una oferta con `hasta` pasado no es vigente; si
  no queda otro precio de ese formato, el precio es desconocido («≥»). Queda para la próxima ronda, con decisión D-R24-04.

### 20.8 Riesgos y límites que quedan (documentados, no ocultos)

- Sin localStorage, sin IndexedDB y sin copia de la sesión (cuota total) no hay marca universal: la pestaña que falla sigue en fallo
  y avisa; otra pestaña nueva puede no enterarse (AUD13.C6e lo prueba sin prometer más).
- Una pestaña de una versión ANTERIOR (r15) no lee el diario: ve los sellos quitados (lado seguro) pero no las marcas solo del diario.
- Sin IndexedDB, un registro roto no se puede conciliar: la sección sigue en fallo (AUD13.C7c).
- «Antes del aviso de almacenamiento» (R24-AUD-05) depende del orden de tareas de Chromium; otros navegadores: sin probar.
- Si el diario no responde en 4 s al arrancar, la conciliación de compras de ese arranque se salta (lado seguro: no se cobra ni se
  descuenta nada; se hace en la próxima).
- Con localStorage lleno y el diario sano, el aviso sigue diciendo «no cierres ni recargues» (conservador; no se cambió texto).
- Vocabulario de pronombres, procesos y regionalismos: finito; revisión competente pendiente.
- R24-NEW-13 (arriba) sigue ABIERTO.

### 20.9 Decisiones del propietario

- **D-R22-01** (total NULL y «≥» con ingredientes menores sin precio): sigue como recomendación.
- **D-R22-03** (sin espacio, la marca vive en la pestaña): sigue como recomendación; con el diario, la marca ya es durable cuando hay
  IndexedDB.
- **D-R21-03** («anular consumo»): sigue AUSENTE (no se agregó).
- **D-R24-02 (nueva)**: contrato de porciones = número positivo, como máximo 1.000, en cuartos (0,25). Aplicado así; el propietario
  puede cambiar el máximo o el paso.
- **D-R24-03 (nueva)**: una receta con un ingrediente eliminado, en un hogar SIN restricciones, queda incompleta («≥», costo sin total
  exacto) pero puede entrar al plan; con restricciones queda sin confirmar y no entra. Aplicado así.
- **D-R24-04 (nueva)**: qué hacer con una oferta vencida en la compra estimada (R24-NEW-13). Recomendación: no usarla; si no hay otro
  precio, desconocido.

### 20.10 Validación externa (PENDIENTE EXTERNO, no es PASS)

D1 aislado autorizado; Safari/WebKit real; iPhone; Android de gama baja; VoiceOver, TalkBack y NVDA; zoom físico; actualización real
publicada; rendimiento y memoria en teléfonos; revisión competente de alérgenos, frescos y vocabulario. Guion y propuesta:
`auditoria_13/GUION_ENSAYO_Y_VALIDACION_MANUAL.md` (todo NOT_RUN; necesita autorización del propietario, que no se pidió en esta ronda).

### 20.11 Cierre

- Los P0 y P1 del mandato quedan cerrados en el entorno de prueba, con los límites de 20.8; R24-NEW-13 (P1, preexistente) queda
  ABIERTO. Por eso no se pide todavía el permiso para preparar la validación manual: la propuesta queda escrita para cuando el
  propietario y el auditor lo decidan.
- No se fija un porcentaje de preparación y no se promete un 100 %.
- El PR #4 sigue en borrador; el PR #5 (C01 y C02 FAIL) queda aparte. Integrar, publicar o desplegar son decisiones del propietario.
- Prompt para la auditoría independiente: `auditoria_13/PROMPT_AUDITORIA_INDEPENDIENTE.md`.
