# Pruebas

Ejecutar: `python3 -m pytest -q tests`

| Fecha | Suite | Resultado |
|---|---|---|
| 2026-12-03 | Prueba de humo Playwright (5 pestañas, móvil) sobre v1.4 | 0 errores (antes y después de cambiar el perfil por defecto) |
| 2026-12-03 | tests/test_db.py (13 pruebas: importación completa, NULL≠0, claves foráneas, fórmula nutricional de recetas, precios, EAN, fotos) | 13/13 OK |
