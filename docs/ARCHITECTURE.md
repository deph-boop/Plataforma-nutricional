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

## Worker y sincronización (2026-12-04)
- `wrangler.jsonc`: `main: worker/index.js` + `assets: app/`. Los archivos de la app se sirven igual que antes (sin pasar
  por el Worker); lo que no es un archivo (`/api/*`) ejecuta el Worker. No usar `run_worker_first` como lista: el
  constructor de Cloudflare usa wrangler 3, que solo acepta true/false (falló el despliegue del 2026-12-04).
- D1 (binding `DB`): tablas `sync_seccion` (cuenta, clave, t, partes, tam) y `sync_parte` (cuenta, clave, n, datos);
  el Worker las crea si no existen. Detalle de seguridad en SECURITY.md.
- Sin la base enlazada, `/api/estado` responde `{activa:false}` y la app lo explica.
- `package.json` fija wrangler 4.171.0 para Workers Builds (sin él usa wrangler 3). La base D1 no lleva `database_id`:
  wrangler 4 la crea al publicar (primer despliegue con base: 2026-12-04, build exitoso).

## Datos estáticos por partes (paso intermedio antes de D1)
- `app/datos/catalogo.json`: índice de búsqueda con todos los alimentos (formato de la app v1.4). Desde el 2026-12-14
  es la única copia (ya no va dentro del HTML). `app/sw.js` + `app/manifest.webmanifest`: app instalable y sin internet (§66).
- `app/datos/nutrientes/_meta.json` + `00.json`…`63.json`: nutrientes extra; parte = hash(id) mod 64
  (h = h·31 + código, mod 2³², igual en Python y JS). La app descarga solo la parte del alimento abierto.
- `app/datos/odepa.json`: precios ODEPA semanales.
- `app/datos/supermercados.json`: catálogo online completo de Jumbo y Santa Isabel (precio, oferta, tarjeta,
  precio por kilo/litro); se carga solo al abrir "Supermercado online". Workflow semanal `precios-supermercados.yml`.
Todos tienen respaldo: si fallan, la app usa sus datos internos.

## Despliegue actual
Cloudflare Workers Builds conectado a GitHub (deph-boop/Plataforma-nutricional, rama main). Deploy command: `npx wrangler deploy`; `wrangler.jsonc` sirve `app/` como assets estáticos. Sin token en el repositorio.
