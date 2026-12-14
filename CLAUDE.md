# Plataforma Nutricional Chile — instrucciones permanentes

## Objetivo
Plataforma de nutrición, recetas, supermercados y presupuesto familiar para Chile
(español de Chile, CLP, America/Santiago, pruebas en Temuco). Responde:
"¿Cómo me alimento toda la semana con mi presupuesto, en mi supermercado,
con mi equipamiento, mi despensa y mis objetivos nutricionales?"

## Tecnologías (objetivo; ver docs/ARCHITECTURE.md)
- Frontend actual: HTML/CSS/JS (carpeta app/). Migración progresiva, sin romper lo que funciona.
- Infraestructura propuesta: Cloudflare Pages + Workers + D1 + R2 + Cron Triggers.
- Importadores y procesos: scripts en scripts/, ejecutables sin Claude (GitHub Actions / Cron).

## Inicio de sesión (siempre)
1. Leer este archivo.
2. Leer docs/PROGRESS.md (estado y próxima acción).
3. Tomar la tarea prioritaria de docs/TASKS.md.
4. Consultar SOLO la sección necesaria de docs/MASTER_SPEC.md.

## Cierre de sesión (siempre)
- Actualizar PROGRESS.md, TASKS.md, IMPORT_STATUS.md y, si aplica, MEMORY.md y DECISIONS.md.
- Commit con mensaje claro y push. Dejar el proyecto recuperable.

## Reglas de trabajo
- No eliminar funcionalidades ni registros útiles; respaldar antes de cambios grandes (backups/).
- No inventar datos: dato desconocido = NULL, nunca 0. Separar datos simulados de reales.
- Toda cifra informada debe salir de un script/consulta, no de una estimación.
- No declarar terminado nada sin pruebas (docs/TESTING.md).
- Las alergias, exclusiones y presupuesto máximo son restricciones obligatorias.

## Reglas de datos y fuentes
- Registrar fuente, licencia, fecha y método de cada importación (docs/SOURCES.md).
- Respetar términos de uso de cada sitio. NO evadir bloqueos, captchas, logins
  ni controles de acceso (p. ej. Líder). Si una fuente está bloqueada: registrarlo
  en SOURCES.md, usar alternativas permitidas y seguir con otras tareas.

## Seguridad
- Nunca guardar claves, tokens ni contraseñas en el repositorio. Usar secretos
  de GitHub Actions / Cloudflare. No publicar datos personales.
- Pedir autorización al propietario para: gastos, servicios pagados, borrado de
  datos, migraciones destructivas, despliegues a producción.
- Autorización permanente del propietario (2026-12-14): se pueden publicar en producción, sin
  preguntar, cambios que pasen todas las pruebas, no borren datos ni funciones, no gasten dinero
  y no toquen claves. Lo demás sigue pidiendo autorización. Detalle en docs/PLAN_AUTONOMO.md.

## Ahorro de tokens
- Procesar datos con scripts; mostrar solo conteos, muestras pequeñas y errores.
- No cargar bases completas ni archivos enormes en el contexto.
- Editar secciones, no reescribir archivos completos. Sin agentes en paralelo por defecto.

## Comunicación con el propietario
- Está aprendiendo programación: explicar decisiones en lenguaje simple, en español.
- Formato de respuesta: ESTADO / COMPLETADO / DATOS / PRUEBAS / LIMITACIONES / COSTOS / SIGUIENTE PASO.

## Documentación (docs/)
MASTER_SPEC · PROGRESS · TASKS · MEMORY · ARCHITECTURE · DATA_SCHEMA · SOURCES ·
DECISIONS · CHANGELOG · TESTING · IMPORT_STATUS · COSTS · ROADMAP · DATA_QUALITY · SECURITY
