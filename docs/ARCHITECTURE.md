# Arquitectura

## Hoy (v1.4)
Un HTML autónomo con todos los datos incrustados (`window.__DATOS`, 7 MB). Datos del usuario en el dispositivo
(`claude.use("db")` cuando corre como artifact de claude.ai, o `localStorage`).

## Objetivo (migración progresiva, sin romper la app)
1. **Fase 1 (en curso):** datos maestros en SQLite normalizado (`db/schema.sql`), construido por scripts y probado.
2. API de lectura (Cloudflare Worker + D1) con búsqueda paginada: el navegador deja de descargar todo.
3. Frontend en Cloudflare Pages consumiendo la API; fotos en R2.
4. Importadores programados (GitHub Actions o Cron Triggers) que funcionan sin Claude.

Requiere cuenta Cloudflare (plan gratuito para empezar). Ningún servicio pagado sin autorización.

## Despliegue actual
Cloudflare Workers Builds conectado a GitHub (deph-boop/Plataforma-nutricional, rama main). Deploy command: `npx wrangler deploy`; `wrangler.jsonc` sirve `app/` como assets estáticos. Sin token en el repositorio.
