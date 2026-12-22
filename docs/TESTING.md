# Pruebas

Ejecutar: `python3 -m pytest -q tests`

| Fecha | Suite | Resultado |
|---|---|---|
| 2026-12-03 | Prueba de humo Playwright (5 pestañas, móvil) sobre v1.4 | 0 errores (antes y después de cambiar el perfil por defecto) |
| 2026-12-03 | tests/test_db.py (13 pruebas: importación completa, NULL≠0, claves foráneas, fórmula nutricional de recetas, precios, EAN, fotos) | 13/13 OK |
| 2026-12-17 | Piloto QA: tests/test_qa_perfiles.py (4 en Node + 1 de punta a punta en Chromium con 12 perfiles ficticios) | 5/5 OK; suite completa 61 OK, 1 omitida (USDA). En GitHub Actions la de navegador se omite (sin Playwright) |
| 2026-12-17 | Piloto QA ronda 2: test_qa_perfiles.py (5 en Node + 1 de punta a punta, con flujo de menor por la interfaz) | 6/6 OK; suite completa 62 OK, 1 omitida (USDA) |
| 2026-12-17 | Piloto QA, cambios autorizados: test_qa_perfiles.py (5 en Node + 1 de punta a punta con independencia de biometría y estado de caja) | 6/6 OK; suite completa 62 OK, 1 omitida (USDA) |
| 2026-12-17 | Piloto QA, observaciones restantes: test_qa_perfiles.py (7 en Node + 1 de punta a punta: Dónde compras, vista Presupuesto, bienvenida solo con teclado ×12, accesibilidad en 10 vistas) y test_db.py (EAN de Unimarc/Alvi se conservan) | 8/8 OK; suite completa 64 OK, 1 omitida (USDA) |
| 2026-12-22 | QA fase 3 · P0: tests/test_qa_fase3.py (12, Node) + matriz qa/fase3/matriz.mjs (34 casos, Chromium, reloj fijo) | 12/12 OK; suite completa 92 OK, 1 omitida (USDA); matriz 24 PASS, 4 FAIL, 5 NOT_RUN, 1 BLOCKED (docs/QA_FASE_3.md) |
| 2026-12-22 | QA fase 3 · 2.ª ronda: matriz qa/fase3/matriz.mjs con 260 comprobaciones desde la UI real (commit e886dd6, html d9d8002aa7c3) | matriz 24 PASS, 4 FAIL, 5 NOT_RUN, 1 BLOCKED (P0 23/25); suite completa 92 OK, 1 omitida (USDA); auditoría 0 errores |
| 2026-12-22 | QA fase 3 · 3.ª ronda: qa/fase3/ronda3.mjs (9 grupos, 101 comprobaciones, Chromium, reloj fijo, servidor de sincronización real con D1 en SQLite) + matriz (268 comprobaciones) en 12d53cb, html 1ffcb37da551 | ronda3 99 PASS, 1 BLOCKED, 1 NOT_RUN; matriz 26 PASS, 2 FAIL (C01/C02, PR #5), 5 NOT_RUN, 1 BLOCKED, sin regresiones; pytest 92 OK, 1 omitida; auditoría 0 errores |
| 2026-12-22 | Etapa 1, auditoría E1: qa/etapa1/etapa1.mjs (25 grupos, 144 comprobaciones por valores; commit c4b4b11, html 5c1a4f82afba) + matriz fase 3 | etapa 1: 142 PASS, 0 FAIL, 1 NOT_RUN (servidor D1 real), 1 BLOCKED (Safari/VoiceOver); matriz 27 PASS, 2 FAIL (P06, P15), 4 NOT_RUN, 1 BLOCKED (254/261 comprobaciones); pytest 96 OK, 1 omitida (USDA); auditoría 0 errores |
| 2026-12-22 | Etapa 2, auditoría E1 del PR #5: qa/etapa2/etapa2.mjs (25 grupos, 126 comprobaciones por valores; dos equipos contra worker/index.js sobre SQLite; relojes desfasados; antes/después con --app) + etapa 1 + matriz + ronda 3 (commit 9980c38, html cdbf83b1d259) | etapa 2: 125 PASS, 1 NOT_RUN (D1 real); antes con 41ffd82: 17/43; etapa 1: 144/146 (1 NOT_RUN, 1 BLOCKED); matriz 29 PASS, 4 NOT_RUN, 1 BLOCKED (264/269); ronda 3: 99/101; pytest 96 OK, 1 omitida (USDA, sin red); auditoría 0 errores |
| 2026-12-22 | Etapa 1 calendario: tests/test_etapa1_calendario.py (3 en Node + 1 de punta a punta) + qa/etapa1/etapa1.mjs (6 grupos, Chromium, reloj fijo) | etapa 1: 6/6 PASS; suite completa 96 OK, 1 omitida (USDA); matriz fase 3: 27 PASS, 2 FAIL, 4 NOT_RUN, 1 BLOCKED |
