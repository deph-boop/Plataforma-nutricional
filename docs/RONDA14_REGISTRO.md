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
