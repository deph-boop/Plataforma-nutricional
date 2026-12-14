# Programa de trabajo autónomo (2026-12-14)

Pedido del propietario: "un programa completo para revisar cómo puedes continuar sin mi autorización". Este documento
dice **qué puede hacer Claude solo, qué hace y avisa, y qué necesita permiso**, con la cola de tareas en orden y el
ciclo que se sigue en cada una. Se apoya en CLAUDE.md (manda sobre este documento si se contradicen).

## 1. Semáforo de permisos

🟢 **Lo hago solo** (se puede deshacer, no gasta, no borra datos, pasa las pruebas):
- Mejoras de la app que no quitan funciones: diseño, textos, orden, accesibilidad, velocidad.
- Pruebas automáticas, auditorías (`scripts/auditoria_app.mjs`), scripts de datos, documentación.
- Arreglar flujos de GitHub Actions que fallan (p. ej. el correo de error de cada mañana).
- Investigar con fuentes públicas (con enlaces) y escribir estudios.
- Leer y enlazar datos de fuentes ya permitidas (Jumbo, Santa Isabel, Unimarc, Alvi, ODEPA, USDA, Open Food Facts).

🟡 **Lo hago y te aviso en el resumen**:
- Publicar en el sitio (cada push a main se publica solo). CLAUDE.md pide autorización para "despliegues a producción";
  hasta ahora se ha tomado tu "continúa" como autorización para publicar cambios **probados que no borran nada**.
  Si estás de acuerdo, se agrega esa regla a CLAUDE.md para que quede escrita (ver §5). Si no, se trabaja en una rama y
  tú apruebas cada publicación.
- Cambios grandes de estructura (p. ej. sacar el catálogo del HTML): con respaldo y pruebas antes.

🔴 **Necesito tu autorización** (nunca lo hago solo):
- Gastar dinero: OpenAI u otros servicios pagados, subir topes de gasto, planes de Cloudflare.
- Borrar datos o registros, migraciones que destruyen datos, quitar funciones.
- Claves y secretos (crear, cambiar, borrar); configuración de cuentas.
- Escribir a terceros: cartas a supermercados, solicitudes a SERNAC, publicar en redes.
- Fuentes bloqueadas (Líder, Tottus, Cugat): no se leen aunque se pida.
- Automatizar ChatGPT/Gemini en la web; guardar datos personales o de salud.

## 2. Ciclo de cada tarea (siempre igual)
1. Leer docs/PROGRESS.md y docs/TASKS.md; tomar la primera tarea 🟢 de la cola (§3).
2. Hacer el cambio por partes pequeñas; respaldar antes si es grande (backups/).
3. Probar: `python3 -m pytest -q tests` + prueba en iPhone simulado + `node scripts/auditoria_app.mjs` si es visual
   (meta: 0 fallas de contraste, 0 textos < 11 px, 0 errores de JavaScript).
4. Documentar: MASTER_SPEC (sección nueva si cambia el comportamiento), TASKS, PROGRESS, CHANGELOG.
5. Commit y push; revisar que el despliegue de Cloudflare y las pruebas de GitHub terminen bien.
6. Informe corto: ESTADO / COMPLETADO / DATOS / PRUEBAS / LIMITACIONES / COSTOS / SIGUIENTE PASO, con captura.
Si algo no se puede terminar, se deja anotado en PROGRESS.md con el motivo y se pasa a la siguiente tarea.

## 3. Cola de tareas autónomas (en orden)
Criterio del orden: primero lo que más cambia la experiencia de quien abre la app por primera vez, después velocidad,
después funciones nuevas. Todas 🟢 salvo que se indique.

| # | Tarea | Por qué | Terminado cuando | TASKS |
|---|---|---|---|---|
| 1 | Bienvenida corta (3–4 preguntas y semana armada al final) | 16 preguntas espantan (estudio A2) | se llega a la semana en < 1 min; las demás preguntas aparecen después | 4.63 |
| 2 | Botones y chips ≥ 44 px; tono sin culpa; sello "Solo en este equipo" fuera de los títulos | 134 botones bajo 44 px (auditoría) | auditoría: botones < 44 px cerca de 0 | 4.64 |
| 3 | Escala de letra de 7 tamaños + números tabulares | 30 tamaños en el CSS | auditoría: ≤ 7 tamaños | 4.67 |
| 4 | Precios compactos por alimento para la vitrina (E2) | abrir Recetas baja 1,7 MB | Recetas carga precios con < 200 KB | 4.68 |
| 5 | Miniaturas 480 px para la vitrina (E3) | fotos de ~250 KB en tarjetas chicas | tarjetas usan miniatura; vista previa la grande | 4.68 |
| 6 | Catálogo fuera del HTML (E1) 🟡 | página de 5,35 MB | página < 2 MB, todas las pruebas pasan | 4.68 |
| 7 | App instalable (manifest + service worker) | ícono en el iPhone, abre sin internet | Safari ofrece "Agregar a inicio" con ícono | 4.65 |
| 8 | Sellos "ALTO EN" y nota simple en recetas y productos | lo que la gente entiende en Chile | sellos según Ley 20.606 con prueba | 4.65 |
| 9 | Ahorro como cifra estrella; modo tienda; compartir menú como imagen | estudio B7, B8, B10 | probado en iPhone simulado | 4.65 |
| 10 | Menú barato → semana y lista de compras, con mínimos por alimento | pedido anterior | botón pasa el menú a la semana | 4.57 |
| 11 | "Proteína más barata hoy" y comparar carrito entre supermercados | pedido anterior | lista diaria con precio por 10 g de proteína | 4.14 |
| 12 | Etiqueta del supermercado como alimento | 22.700 productos con tabla | se pueden usar en recetas y registro | 4.22 |
| 13 | Saciedad (agua, fibra, proteína) y "¿quedaste con hambre?" | §48 | índice visible en recetas | 4.13, 4.16 |
| 14 | Agua y ejercicio (registro simple) | §51.5 | registro diario con prueba | 4.39, 4.40 |
| 15 | Calidad de datos: enlaces producto↔alimento dudosos | precios correctos | informe y correcciones | DATA_QUALITY |
| 16 | `prefers-contrast` y revisión verde/rojo para daltonismo | estudio visual C2–C3 | sin información solo por color | 4.67 |

**Rutina semanal (sola):** el flujo "Auditoría de la app" corre los lunes y deja el informe para descargar; los flujos
diarios (precios, fichas) mandan correo si fallan → se arreglan primero que todo lo demás.

## 4. Lo que solo tú puedes hacer
- Fotos de ChatGPT: hacer las tandas y subir el .zip (data/fotos/entrada/ o un Release si pesa más de 25 MB).
- Decidir gastos (OpenAI: hoy apagado, tope US$ 0).
- Probar en tu iPhone y contar qué no se entiende (vale más que cualquier estudio).
- Borrar las ramas viejas `prueba-importa-fotos` y `prueba-importa-fotos2` en GitHub → Branches (Claude no puede).

## 5. Regla propuesta para CLAUDE.md (solo si el propietario la aprueba)
> Autorización permanente (2026-12-14): se pueden publicar en producción, sin preguntar, cambios que pasen todas las
> pruebas, no borren datos ni funciones, no gasten dinero y no toquen claves. Lo demás sigue pidiendo autorización.
