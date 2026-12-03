# Tareas

Estados: Pendiente · En ejecución · Parcialmente implementado · Implementado sin verificar ·
Implementado y probado · Bloqueado · Requiere autorización

## Fase 0 — Memoria, auditoría y respaldo
| # | Tarea | Estado | Depende de |
|---|-------|--------|-----------|
| 0.1 | Crear CLAUDE.md y docs/ | Implementado sin verificar | — |
| 0.2 | Guardar prompt maestro en docs/MASTER_SPEC.md | Implementado sin verificar (transcrito del chat; original cortado al final) | — |
| 0.3 | Subir aplicación HTML existente a app/ | Implementado y probado | — |
| 0.4 | Respaldo del HTML original en backups/ | Implementado y probado | 0.3 |
| 0.5 | Auditoría: contar registros (docs/AUDITORIA.md) | Implementado y probado | 0.3 |
| 0.6 | Clasificar datos reales / simulados / incompletos | Implementado y probado | 0.5 |
| 0.7 | Matriz de cumplimiento app vs especificación | Implementado sin verificar | 0.5 |
| 0.9 | Decidir perfil por defecto con datos personales en repo público | Requiere autorización | — |
| 0.8 | Instalar Claude GitHub App con permiso de escritura (para push) | Implementado y probado | — |

## Fase 1 — Arquitectura y base de datos
| 1.1 | Extraer datos del HTML a JSON/SQLite con script | Pendiente | 0.5 |
| 1.2 | Esquema inicial (docs/DATA_SCHEMA.md) | Pendiente | 0.5 |
| 1.3 | Cuenta Cloudflare + D1 (requiere autorización del propietario) | Requiere autorización | 1.2 |

## Fase 2 — Recopilación de datos (piloto)
| 2.1 | Importador USDA FoodData Central (descarga masiva) | Pendiente | 1.2 |
| 2.2 | Importador Open Food Facts filtrado a Chile | Pendiente | 1.2 |
| 2.3 | Investigar fuentes chilenas (INTA, BDNAC) y licencias | Pendiente | — |
| 2.4 | Líder: investigar vías permitidas (términos, alianzas, CSV/boletas) | Pendiente | — |
