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
| 2026-12-22 | QA fase 3 · 4.ª ronda: qa/fase3/ronda4.mjs (FIN/NUT/HOG/SYNC/INV/CAL/A11Y-R4, clics reales, valores esperados calculados en la prueba, servidor de sincronización real con SQLite) en 7688def, html e3579fa0c346 | ronda4 83/87 PASS, 3 NOT_RUN, 1 BLOCKED (en 90fedc5: 19/60 PASS, 38 FAIL, 2 NOT_RUN, 1 BLOCKED); ronda3 99/101 PASS, 1 NOT_RUN, 1 BLOCKED; matriz 26 PASS, 2 FAIL (C01/C02, calendario del PR #5), 5 NOT_RUN, 1 BLOCKED; 260/268 comprobaciones; pytest 92 OK, 1 omitida (USDA); auditoría 0 errores |
| 2026-12-23 | QA fase 3 · 5.ª ronda: qa/fase3/ronda5.mjs (SYNC/FIN/MENU/PORC/DAT/PRES/CAJA/PERS/A11Y-R5, clics reales, valores esperados calculados en la prueba, worker de sincronización del repositorio sobre SQLite) en ced9c81, html 62f0263f7f0b | ronda5 53/55 PASS, 1 NOT_RUN (D1 real), 1 BLOCKED (lector de pantalla/Safari) (en 7688def: 12/54 PASS, 40 FAIL, 1 NOT_RUN, 1 BLOCKED); ronda4 83/87 PASS, 3 NOT_RUN, 1 BLOCKED; ronda3 99/101 PASS, 1 NOT_RUN, 1 BLOCKED; matriz 26 PASS, 2 FAIL (C01/C02, PR #5), 5 NOT_RUN, 1 BLOCKED, 260/268; pytest 92 OK, 1 omitida; auditoría 0 errores |
