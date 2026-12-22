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

## 5. Resultado de la matriz (34 casos)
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
| QA3-01 | Con presupuesto ajustado (P02, P04) la semana cubre 65–74 % de la meta estimada. Se avisa y se ofrece el «menú más barato que cumpla mis metas», pero el plan mostrado sigue siendo ese | Decidir: ¿priorizar suficiencia (como con $0) y marcar «fuera de presupuesto»? Relacionado con QA2-10 |
| QA3-02 | P06: restricciones y perfiles por persona del hogar | Diseñar «miembros del hogar» (P1, cambio grande) |
| QA3-03 | P15: capacidad de congelador | Campo en Equipamiento + tope de lotes congelados (P1) |
| QA3-04 | C01–C04: vista mensual civil y plan por fecha | Usar `F3.mesCivil`; guardar `S.planFechas` con migración no destructiva (P1) |
| QA3-05 | Vista previa de Cloudflare fallida en PR #3 (0a5e584) **y en esta rama** (f40f24b); el check «pruebas» de GitHub sí pasa. `wrangler.jsonc` declara D1 sin `database_id` (las versiones de vista previa no crean la base solas; hipótesis aún no confirmada con el registro) | El propietario copia el `database_id` de «mialimentacion-datos» desde el panel de Cloudflare (no es una clave) para agregarlo a `wrangler.jsonc`, o revisa el registro del build |
| QA3-06 | C06 en Safari real y VoiceOver | Prueba manual en el iPhone del propietario |
| — | Fusionar / publicar | **No se hizo.** Requiere la autorización del propietario |
