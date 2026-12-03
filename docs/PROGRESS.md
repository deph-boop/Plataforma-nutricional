# Progreso

## Estado actual (2026-12-03)
- **Publicada** en Cloudflare Workers (assets estáticos de app/, wrangler.jsonc), conectada a GitHub: cada push a main se despliega solo. Primer despliegue OK el 2026-12-03. URL: https://plataforma-nutricional.mialimentacion.workers.dev
- Fase 0 completa: memoria, MASTER_SPEC.md, respaldo, auditoría, perfil por defecto neutralizado.
- Fase 1 iniciada: base SQLite normalizada (db/schema.sql + scripts/build_db.py), 13 pruebas OK.
- App: `app/Mi alimentacion v1.4.html` (7 MB, funciona sin errores en las 5 pestañas).
- Detalle completo y matriz de cumplimiento: docs/AUDITORIA.md.

## Cantidades reales de registros (verificadas por script)
- Catálogo: 12.039 (7.110 USDA · 26 INTA · 4.903 productos Open Food Facts).
- Precios: 190 obs. ODEPA Temuco + 105 obs. Líder/Jumbo web (≈180 ítems con precio).
- Recetas: 66 (38 con foto). Comercios configurados: 25.

## Archivos modificados en esta sesión
CLAUDE.md, README.md, .gitignore, docs/*, scripts/extract_html_data.py, app/ (subido por el propietario), backups/.

## Pruebas
- Prueba de humo Playwright (móvil 390×844): 5 pestañas, 0 errores.
- tests/test_db.py: 13/13 OK.

## Próxima acción concreta
1. Corregir en la app el bug "nutriente desconocido = 0" (tarea 1.4).
2. Fase 2 piloto: importador USDA FoodData Central completo (vitaminas B, E, K, omega, aminoácidos) sobre la base.
3. Cuando el propietario cree la cuenta Cloudflare (gratis): API Worker + D1 (tarea 1.3/1.5).
