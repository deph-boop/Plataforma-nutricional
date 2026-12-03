# Progreso

## Estado actual (2026-12-03)
- **Publicada** en Cloudflare Workers (assets estáticos de app/, wrangler.jsonc), conectada a GitHub: cada push a main se despliega solo. Primer despliegue OK el 2026-12-03. URL: https://plataforma-nutricional.mialimentacion.workers.dev
- Fase 0 completa: memoria, MASTER_SPEC.md, respaldo, auditoría, perfil por defecto neutralizado.
- Fase 1 iniciada: base SQLite normalizada (db/schema.sql + scripts/build_db.py), 13 pruebas OK.
- App: `app/Mi alimentacion v1.4.html` (7 MB, funciona sin errores en las 5 pestañas).
- Detalle completo y matriz de cumplimiento: docs/AUDITORIA.md.

## Cantidades reales de registros (verificadas por script, 2026-12-03)
- Alimentos/ítems: 13.146 (8.243 USDA · 26 INTA · 4.903 productos Open Food Facts). 1.107 nuevos pendientes de traducir.
- Valores nutricionales: 700.312; nutrientes distintos: 461 (vitaminas B1–B12, E, K, colina, minerales, EPA/DHA/ALA, 19 aminoácidos).
- Porciones domésticas: 15.942 (las de USDA en inglés, traducción pendiente).
- Precios: 293 observaciones (ODEPA Temuco + Líder/Jumbo web de una consulta). Recetas: 66.

## Archivos modificados en esta sesión
CLAUDE.md, README.md, .gitignore, docs/*, scripts/extract_html_data.py, app/ (subido por el propietario), backups/.

## Pruebas
- tests/test_db.py: 14/14 OK (incluye importación USDA idempotente).
- Prueba de humo Playwright de la app: 0 errores.

## Próxima acción concreta
1. Precios: importador ODEPA automatizado (datos.odepa.gob.cl, CC BY) + revisar condiciones de uso de cada supermercado.
2. Traducir al español los 1.107 alimentos nuevos y las porciones USDA (diccionario + revisión).
3. Corregir en la app el bug "nutriente desconocido = 0" (tarea 1.4).
