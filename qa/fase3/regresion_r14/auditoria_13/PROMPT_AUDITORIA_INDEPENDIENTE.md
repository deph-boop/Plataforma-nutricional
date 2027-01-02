Eres un auditor independiente de «Mi alimentación». Es un planificador chileno de alimentación, recetas, supermercados y presupuesto
familiar, en español de Chile, en CLP y con la zona America/Santiago.

Te entrego el resultado del «MANDATO DE ESTABILIZACIÓN — AUDITORÍA 13» (hallazgos R24-AUD-01 … 13). Verifícalo de forma
independiente: no confíes en mis conclusiones, reprodúcelas. Si algo no lo puedes ejecutar, dilo y no lo cuentes como aprobado.

No pido fusionar, publicar ni desplegar; eso lo decide solo el propietario. Usa solo datos sintéticos. No uses el D1 de producción.
`PROTOCOLO_NUTRICIONAL` y `PROTO_MINIMO_GLOBAL` deben seguir apagados.

1. VERSIONES EXACTAS
- Repositorio: https://github.com/deph-boop/Plataforma-nutricional, rama `qa/fase-3-p0`, PR #4 (BORRADOR, sin fusionar).
- Candidato que auditaste («antes»): commit `d3c7f79129977758a02a4f985947462ab2c4ffcf` (código `961ea72`); HTML SHA-256
  `19d1f96197fad801dac1b2f93b6843bacbc787c423feb0d185c2f81f578fc94f` (1.350.071 bytes), `VERSION_APP` 2026-12-31-r15; `sw.js`
  `5308563abc264372a5a45e9b14a79dfea7aa5dfeb44e8306b12f15d67226ee89` (ma-2026-12-31-r15). Punto de restauración: rama
  `respaldo/antes-auditoria13` (= `d3c7f79`).
- Final («después»): commit `636d0c9` (sin cambios en `app/` ni `worker/` después); HTML SHA-256
  `5224d679ef54ba4505053f6f2ff41c9f69a96f7bfc0cdc492eb74f1c158216e9` (1.385.611 bytes), `VERSION_APP` 2027-01-01-r17; `sw.js`
  ma-2027-01-01-r17; `app/integridad.json` regenerado; `incrustados.js` y `catalogo.json` sin cambios
  (`node scripts/integridad.mjs --verificar` → ok).
- Evidencia: la punta de `qa/fase-3-p0` (el commit que agrega este archivo). Índice: `qa/fase3/regresion_r14/auditoria_13/LEEME.md`.
  Registro completo: `docs/RONDA14_REGISTRO.md` §20 (ficha por ID en §20.2).
- Commits: `e168df0` Etapa 0 · `81a243e` Bloque A (01/02/03) · `2846cf5` Bloque B (04/08) · `dff7d0c` Bloque C (06/07/11) ·
  `a81cd96` migración y vuelta atrás del diario · `bb70234` Bloque D (05/09/10) · `c2a8c35` rotación r16 · `636d0c9` regresiones
  propias NEW-09…12 y rotación r17 · `f748c27` cierre 1/2 (segunda pasada, sondas, guion) · cierre 2/2 (pruebas AUD13H tras la
  mutación, tercera corrida de ronda14, mutación, rendimiento, documentos y este prompt).
- Lo que no se hizo: no se tocó el PR #5 (C01 y C02 siguen FAIL a propósito); no se cambiaron tolerancias; no hay funciones nuevas ni
  cambios de interfaz (solo textos «sin dato» o avisos en pantallas existentes); «anular consumo» sigue AUSENTE (D-R21-03); no se
  publicó ni se desplegó; el servidor de las pruebas es `worker/` sobre SQLite en memoria (no es D1).

2. ESTADO POR ID (ficha completa en §20.2: entrada exacta, esperado a mano, observado antes/después, causa, archivo:línea, commit,
negativa/control, rutas, riesgos, mutantes)

| ID | Prio | Causa raíz corregida | Prueba negativa (antes → después) | Estado |
|---|---|---|---|---|
| R24-AUD-01 | P0 | negación firme sin mirar pasos posteriores (`retomaEntrePasos`, HTML:11578) | AUD13.A1a/A1b/A1d FAIL → PASS | CERRADO; vocabulario: PENDIENTE EXTERNO |
| R24-AUD-02 | P0 | proceso negado creaba antecedente (`NO_PROCESO_ANTES`, HTML:11652) | A2a/A2b FAIL → PASS | CERRADO |
| R24-AUD-03 | P0 | comprado/regional heredaba lo casero (`compradoTras`, `productoElaboradoPaso`, HTML:11765/11771) | A3a/A3b FAIL → PASS | CERRADO; regionalismos: PENDIENTE EXTERNO |
| R24-AUD-04 | P0 | incG acreditaba un peso en conflicto (HTML:3391) | B1a/B1b/B1d FAIL → PASS | CERRADO |
| R24-AUD-05 | P1/P0 | lista de dependencias escrita a mano (`absorbeOtraPestana(CLAVES)`, HTML:5757) | D5a/D5c/D5f FAIL → PASS | CERRADO en Chromium |
| R24-AUD-06 | P0 | localStorage sin transacciones entre pestañas → diario IndexedDB (HTML:1592–1661) | C6a/C6b/C6d FAIL → PASS; G1–G4 | CERRADO con límites (§20.8) |
| R24-AUD-07 | P1 | marca rota sin recuperación → recuperación causal en transacción (HTML:1548) | C7a/C7b FAIL → PASS | CERRADO; sin IndexedDB sigue en fallo |
| R24-AUD-08 | P0 | `porciones‖1` → validador único (HTML:2169/2176) | B2a–B2f FAIL → PASS | CERRADO; D-R24-02 |
| R24-AUD-09 | P1/P0 | ingrediente eliminado solo marcaba costo (HTML:2196, 2737) | D9a/D9c FAIL → PASS | CERRADO; D-R24-03 |
| R24-AUD-10 | P1 | `p.prot‖0` al compartir (HTML:7104) | D10a FAIL → PASS (botón real) | CERRADO |
| R24-AUD-11 | P0 | «hay que subir» en otra escritura (HTML:8020) | C11b.7, C11d, C11e FAIL → PASS | CERRADO en prueba; D1/teléfono: PENDIENTE EXTERNO |
| R24-AUD-12 | P2 | evidencia: tardías, contratos, mutantes | §20.3 punto por punto | CERRADO para lo pedido |
| R24-AUD-13 | P1 | versión sin rotar | SWR.0–SWR.6 1/7 → 7/7 | rotación CERRADA; despliegue y equipos: PENDIENTE EXTERNO |

«CERRADO» = negativa que falla en el candidato y pasa en el final, controles a mano, rutas listadas y mutante detectado. No quiere
decir que la app esté terminada.

3. REGRESIÓN (registro §20.4; `auditoria_13/regresion_final/segunda_pasada/`)
- Todo sobre el MISMO HTML final (`5224d679…`, igual al empezar y al terminar), incluidas C5f y las 7 tardías (A2d, A2e, B1k, B1l,
  D6h, D6i, D6j): todas PASS.
- Después de la mutación se agregaron 3 pruebas (AUD13H-R24) y se volvió a correr ronda14 entera (`tercera_pasada_ronda14/`, mismo
  HTML): final 772 PASS · 1 NO_APLICA; candidata 727 PASS · 45 FAIL · 1 NO_APLICA; 0 cambios de clase frente a la segunda pasada.
- Conteo final por ID (`regresion_final/conteo_final_combinado/conteos_por_id.txt`): PASS 2.005 · FAIL 2 (C01, C02) · NOT_RUN 13 ·
  BLOCKED 8 · NO_APLICA 5 · AUSENTE 1 · n 2.034 (9 de higiene dentro de los PASS). A11Y-R6 n.º 2 (zoom Ctrl +) contado NOT_RUN.
  pytest aparte: 93 PASS, 1 omitida (no se suma).
- Por ID frente a tu primera pasada de la auditoría 12: 0 cambios de clase; 85 nuevas (PASS); 8 solo de texto (número de versión).
- La primera pasada (sobre `c2a8c35`) encontró 4 regresiones propias (R24-NEW-09…12); se corrigieron y se conserva.

4. MUTANTES (registro §20.5; `auditoria_13/mutacion/`)
- Primera corrida completa (`resultado_mutacion.txt`): 104 mutantes (111 trabajos): DETECTADO 94 · SOBREVIVE 10 · ERROR_EJECUCION 0
  · NO_APLICA 0. Nuevos M131a–M139b: 18, de ellos 15 detectados.
- 3 sobrevivientes NO eran equivalentes y tocaban las correcciones: M131c («…que compraste» con un producto genérico se aprobaba con
  alergia a leche), M133b (la transacción del diario sin la segunda revisión borraba el fallo rev 8 de otra pestaña cuyo aviso aún no
  llegaba), M135b (receta eliminada antes de «Guardar comida» = 0 kcal). Pruebas nuevas AUD13.H1/H2/H3 (`qa/fase3/r14/54_auditoria13h.mjs`):
  cada una falla SOLO en su mutante y en el candidato, pasa en el final. Segunda corrida filtrada (`resultado_mutacion_tras_AUD13H.txt`):
  los 3 DETECTADO (los 101 no corridos aparecen como «sin resultado» y no se cuentan).
- Después de las dos corridas: 97 DETECTADO · 7 SOBREVIVE · 0 ERROR_EJECUCION · 0 NO_APLICA. Ninguno se declara equivalente:
  M111b, M111d, M94b (doble defensa comprobada con la sonda `m111_m94_r24.js`, 10 pasos: 0 resultados viejos; sin la segunda defensa,
  M111e, M111f y M94c sí se detectan); M123f (la regla común de R24-AUD-03 detiene el mismo caso: cambia el motivo, no el estado; en la
  auditoría 12 lo detectaba A3b); M126b (no alcanzable en Chromium desde R24-AUD-06: el registro sin sello ya se marca «roto» y va al
  diario en la misma tarea; en la auditoría 12 lo detectaba D6i); M109d (no se encontró entrada que lo distinga; no se declara
  equivalente); M91a (11 escenarios de reloj sin diferencia, pero no se demuestra independencia del día: el día se mantiene en la clave;
  la sonda encontró R24-NEW-13).
- M126g: detectado, pero M126d solo ya se detecta: sin mérito adicional.

5. RENDIMIENTO Y TAMAÑO (registro §20.6)
- Sonda PX10 (la de las auditorías 10 y 12), base `d3c7f79` y final alternadas, 5 corridas de cada una, solas
  (`auditoria_13/rendimiento/corrida/`). p50 base → final: abrir 272 → 263 ms; Explorar en frío 1.434 → 1.452; tras guardar algo
  relevante 1.114 → 1.206; semana de 1, 4 y 7 integrantes 2.930 → 2.927, 4.608 → 4.440, 5.041 → 5.339. En todas las medidas los rangos
  mínimo–máximo se superponen y la variación dentro de una misma versión es mayor que la diferencia: no afirmo mejora ni retroceso.
  Medido en un contenedor, no en un teléfono.
- Tamaño: 1.385.611 bytes = 66,07 % de 2 MiB (+35.540 frente al candidato). Módulo de datos sin cambios.

6. ERRORES PROPIOS (registro §20.7): R24-NEW-01 … 13
- En el código y corregidos: NEW-02 (regla de elaborados demasiado amplia), NEW-06 (porciones aplicadas a objetos de un producto),
  NEW-09 (línea interna sin porciones no descontaba inventario; lo encontró la regresión), NEW-10 (conciliación de compras al arrancar
  antes de leer el diario; lo encontró la regresión).
- En pruebas: NEW-01, 03, 04, 05, 07, 08 (montajes de pruebas nuevas), NEW-11 (montaje de AUD10F.13c y AUD12.D6j con el diario; lo
  esperado no cambia, diff en `CAMBIOS_PRUEBAS_HISTORICAS.md`), NEW-12 (arnés de pytest; ninguna aserción cambió).
- **NEW-13 — P1 — ABIERTO, preexistente**: la compra estimada usa una OFERTA cuyo «hasta» ya pasó (`vigentesPorTienda`, HTML:1995, no
  mira `hasta`; solo la recomendación de granel lo hace). Entrada: arroz 400 g × 7; $200/100 g y oferta $5.000 por 5 kg con
  `hasta:"2027-03-31"`; el 1-04 estima $5.000 en vez de $5.600. Igual en `d3c7f79`. No se corrigió al cierre (cambia totales en 5
  llamadas); decisión D-R24-04.

7. DECISIONES, RIESGOS Y PENDIENTES EXTERNOS
- Decisiones: D-R22-01 y D-R22-03 (recomendación); D-R21-03 AUSENTE; nuevas D-R24-02 (porciones: positivo, ≤ 1.000, en cuartos),
  D-R24-03 (ingrediente eliminado sin restricciones: incompleta, no bloqueada) y D-R24-04 (oferta vencida en la compra estimada).
- Límites (§20.8): cuota total sin ningún almacenamiento; pestaña de versión anterior; sin IndexedDB la marca rota no se concilia;
  orden de tareas de Chromium; tope de 4 s del diario al arrancar; texto conservador del aviso.
- PENDIENTE EXTERNO: D1 aislado, Safari/WebKit, iPhone, Android de gama baja, lectores de pantalla, zoom físico, actualización real,
  rendimiento en teléfono, revisión competente. Guion y propuesta: `auditoria_13/GUION_ENSAYO_Y_VALIDACION_MANUAL.md` (NOT_RUN).

8. LO QUE TE PIDO
1. Reproduce cada R24-AUD en `d3c7f79` y en el final, y ataca las correcciones con casos que yo no probé: otros pronombres y giros
   (01), procesos negados con otro verbo o en otro paso (02), procedencias compradas no listadas (03), pesos en conflicto por otra ruta
   (04), dependencias del menú que no estén en `CLAVES` (05), intercalaciones del diario distintas de W1/W2 y cierres en otro punto
   (06/07/11), pantallas que aún usen «‖ 1» o «‖ 0» para porciones o nutrientes (08/09/10).
2. Revisa R24-NEW-13 y si ves otros precios vencidos usados como vigentes.
3. Revisa los mutantes vivos y mi descripción de su alcance (§20.5).
4. Confirma el conteo por ID.
5. Da tu opinión técnica sobre D-R22-01, D-R22-03, D-R24-02, D-R24-03 y D-R24-04, sin decidir por el propietario.
6. Formato de cada hallazgo nuevo: ID R25-AUD-xx, prioridad, confirmación (motor / interfaz / inyección), entrada exacta, observado,
   esperado a mano, archivo:línea, qué hacer; estados ABIERTO, PARCIAL, CERRADO o PENDIENTE EXTERNO.
7. No declares la app terminada porque las pruebas pasen, y no des un porcentaje de preparación.
