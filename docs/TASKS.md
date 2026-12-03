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
| 0.9 | Perfil por defecto con datos personales → valores neutros | Implementado y probado | — |
| 0.8 | Instalar Claude GitHub App con permiso de escritura (para push) | Implementado y probado | — |

## Fase 1 — Arquitectura y base de datos
| 1.1 | Extraer datos del HTML a SQLite con script (scripts/build_db.py) | Implementado y probado | 0.5 |
| 1.2 | Esquema inicial (db/schema.sql, docs/DATA_SCHEMA.md) | Implementado y probado | 0.5 |
| 1.4 | Corregir bug: nutriente desconocido sumado como 0 en la app | Implementado y probado | — |
| 1.5 | API de lectura (Worker + D1) con búsqueda paginada | Pendiente | 1.3 |
| 1.6 | Pruebas automáticas en GitHub Actions | Pendiente | — |
| 1.3 | Cuenta Cloudflare + D1 (requiere autorización del propietario) | Requiere autorización | 1.2 |

## Fase 2 — Recopilación de datos (piloto)
| 2.1 | Importador USDA FoodData Central (SR Legacy + Foundation) | Implementado y probado | 1.2 |
| 2.1b | Traducir 1.107 alimentos USDA nuevos y porciones (scripts/translate_usda.py) | Implementado y probado (214 parciales por revisar) | 2.1 |
| 2.1c | Exportar base a la app por partes (catalogo.json + nutrientes/NN.json) y mostrar "Todos los nutrientes" | Implementado y probado | 2.1 |
| 2.2 | Importador Open Food Facts filtrado a Chile | Pendiente | 1.2 |
| 2.3 | Investigar fuentes chilenas (INTA, BDNAC) y licencias | Pendiente | — |
| 2.4 | Líder: robots.txt prohíbe productos/categorías → no automatizar; vías alternativas | Bloqueado (fuente) | — |
| 2.5 | Importador ODEPA + exportación a la app + GitHub Actions semanal | Implementado y probado (ejecución manual OK) | 1.2 |
| 2.6 | Revisar términos de Jumbo, Santa Isabel, Tottus | Implementado (Tottus: no; Jumbo/Santa Isabel: posible con condiciones) | — |
| 2.6b | Lector semanal del catálogo completo Jumbo/Santa Isabel + vista "Supermercado online" | Implementado y probado (autorizado 2026-12-03; workflow semanal sin ejecutar aún en GitHub) | 2.6 |
| 2.6c | Enlazar productos del supermercado con alimentos del catálogo (nutrición automática) | Implementado y probado (3.239 de 19.296 productos de alimentos; ampliar reglas en data/mappings/super_genericos.csv) | 2.6b |
| 2.7 | Ingreso de precios por boleta/CSV para cadenas sin acceso automatizado | Implementado y probado (boleta: texto pegado vía "Texto en vivo"; OCR propio pendiente) | — |
