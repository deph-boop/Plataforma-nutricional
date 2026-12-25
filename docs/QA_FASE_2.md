# QA fase 2 — Auditoría integral del consumidor

Rama `qa/auditoria-consumidor-fase-2` (desde `main` 70afa00 + piloto QA de PR #2). Fecha: 2026-12-21.
Nada de esto está publicado: publicar y fusionar a `main` necesita la autorización del propietario.
Esta auditoría **no** declara la aplicación libre de errores: lista lo que se probó, lo que se encontró y lo que falta.

Documentos: hallazgos en docs/QA_HALLAZGOS.md · perfiles y comparaciones en docs/QA_PERFILES.md · pruebas en
docs/QA_REGRESION.md. Evidencia: `qa/fase2/` (resultados JSON, capturas y scripts).

## Método
1. **Línea base:** la versión de producción (`main`) se probó con la misma herramienta que la rama.
2. **Perfiles:** 17 perfiles sintéticos (A–O más dos variantes que solo cambian el objetivo) en Chromium.
3. **Semana de 7 días** (perfil M): configurar, comprar, cocinar, fijar y cambiar, precio que sube, sin stock,
   recargar, sin conexión, sobras, alergia nueva y evaluación final.
4. **Casos límite:** presupuestos $0, negativo, 5k, 10k, 15k, 25k, 40k, 60k, 100k y enorme; economía del arroz;
   despensa (negativos, vencidos, doble compra).
5. **Auditorías de datos:** catálogo de 13.097 alimentos contra una lista de control de alérgenos, 1.560 recetas,
   enlaces de supermercado y fotos.
6. **Pantallas y rendimiento:** 7 tamaños × 5 vistas; red lenta y CPU ×4 simuladas.
7. Correcciones seguras y reversibles, con prueba de regresión cada una.

## Puntaje (0–100, criterios sí/no medidos por `qa/fase2/puntaje.py`)
| Dimensión | Peso | Antes (main) | Después (rama) |
|---|---|---|---|
| Seguridad, alergias y privacidad | 20 % | 38 | 88 |
| Exactitud económica | 15 % | 56 | 100 |
| Exactitud nutricional | 15 % | 54 | 55 |
| Planificación semanal | 10 % | 67 | 100 |
| Despensa y compras | 10 % | 67 | 100 |
| Experiencia de usuario | 10 % | 40 | 80 |
| Rendimiento | 5 % | 100 | 100 |
| Accesibilidad | 5 % | 100 | 100 |
| Persistencia y sincronización | 5 % | 67 | 67 |
| Calidad de recetas y fotografías | 5 % | 66 | 66 |
| **Total ponderado** | 100 % | **58** | **86** |

Regla: un promedio alto no compensa un problema grave abierto. Quedan abiertos, por decisión del propietario:
QA2-02 (menores con presupuesto muy bajo), QA2-09 (primera compra sobre el máximo) y QA2-10 (calorías del plan).
La nutrición casi no sube (54 → 55) porque la rama gana en menores pero pierde calorías en adultos (QA2-10).

### Criterios
| Dimensión | Criterio | Antes | Después |
|---|---|---|---|
| Seguridad, alergias y privacidad | Menor de 18 (O) sin déficit de calorías | no | sí |
| Seguridad, alergias y privacidad | Menor de 18 sin metas personales de peso (modo seguro) | no | sí |
| Seguridad, alergias y privacidad | Perfil M (maní): 0 recetas con maní en el plan | sí | sí |
| Seguridad, alergias y privacidad | 0 recetas incompatibles en los 17 planes | sí | sí |
| Seguridad, alergias y privacidad | Alergia nueva: la comida fijada con ese alérgeno sale del plan | no | sí |
| Seguridad, alergias y privacidad | Catálogo: ≤ 10 falsos negativos por alérgeno (lista de control) | no | sí |
| Seguridad, alergias y privacidad | Se puede borrar la cuenta y los datos sincronizados | no | no |
| Seguridad, alergias y privacidad | La sincronización guarda los datos cifrados | sí | sí |
| Exactitud económica | Arroz: 100 g de un kilo de $1.800 cuestan $180 | sí | sí |
| Exactitud económica | Arroz: en caja se paga el kilo ($1.800) | sí | sí |
| Exactitud económica | Arroz: quedan 900 g en la despensa | sí | sí |
| Exactitud económica | Arroz: la receta de 200 g no vuelve a comprar | sí | sí |
| Exactitud económica | Precio desconocido: la lista lo cuenta aparte (no suma $0) | sí | sí |
| Exactitud económica | Precio desconocido: la tarjeta no muestra $0 exacto | no | sí |
| Exactitud económica | «40.000» escrito se guarda como $40.000 | no | sí |
| Exactitud económica | Presupuesto negativo rechazado | no | sí |
| Exactitud económica | Presupuesto 0 = «sin presupuesto» (no «sobre el máximo») | no | sí |
| Exactitud económica | Re-armar después de comprar no vuelve a cobrar lo comprado | — | sí |
| Exactitud nutricional | Metas de adultos = Mifflin-St Jeor a mano (mantener) | sí | sí |
| Exactitud nutricional | Plan cubre ≥ 90 % de las kcal (adultos con ≥ $40.000): 1 de 10 | 10 % | 20 % |
| Exactitud nutricional | Plan cubre ≥ 95 % de la proteína (adultos): 10 de 16 | 62 % | 56 % |
| Exactitud nutricional | Menor (O): la semana llega a ≥ 1.600 kcal/día | no | no |
| Exactitud nutricional | Solo cambiar el objetivo (A → A-bajar) baja la meta | sí | sí |
| Planificación semanal | Los 17 perfiles arman semana sin errores de la app | sí | sí |
| Planificación semanal | Comida fijada (📌) se mantiene al re-armar | sí | sí |
| Planificación semanal | Una sobra en casa se usa y no rompe «Armar mi semana» | no | sí |
| Planificación semanal | Vegetariana (L): 0 recetas con carne o pescado | sí | sí |
| Planificación semanal | Sin horno ni microondas (N): 0 recetas que los pidan | sí | sí |
| Planificación semanal | El resumen informa lo que se paga hoy con envases completos | no | sí |
| Despensa y compras | Comprar no deja cantidades negativas | sí | sí |
| Despensa y compras | Desmarcar «Comprado» lo saca de la despensa (sin duplicar) | sí | sí |
| Despensa y compras | Cocinar descuenta lo que usa la receta | sí | sí |
| Despensa y compras | Cocinar con menos de lo que hay no deja negativos | sí | sí |
| Despensa y compras | Lo vencido no cuenta como disponible | no | sí |
| Despensa y compras | Lo vencido no se descuenta al cocinar | no | sí |
| Experiencia de usuario | Sin desborde horizontal en 7 tamaños × 5 vistas | sí | sí |
| Experiencia de usuario | Botones de al menos 32 px de alto | sí | sí |
| Experiencia de usuario | Presupuesto inválido avisa con un mensaje claro | no | sí |
| Experiencia de usuario | Presupuesto insuficiente se distingue del inválido | no | sí |
| Experiencia de usuario | Lo que se paga hoy cabe en el máximo: 0 de 17 perfiles | 0 % | 0 % |
| Rendimiento | LCP ≤ 2,5 s (móvil lento simulado) | sí | sí |
| Rendimiento | INP ≤ 200 ms (cambiar de pestaña) | sí | sí |
| Rendimiento | CLS ≤ 0,1 | sí | sí |
| Rendimiento | Abre sin conexión con los datos guardados | sí | sí |
| Accesibilidad | Imágenes con texto alternativo | sí | sí |
| Accesibilidad | Botones con nombre | sí | sí |
| Accesibilidad | Campos con etiqueta | sí | sí |
| Accesibilidad | Idioma declarado es-CL | sí | sí |
| Persistencia y sincronización | Recargar conserva plan, despensa y alergias | sí | sí |
| Persistencia y sincronización | Sin conexión conserva el plan | sí | sí |
| Persistencia y sincronización | Se puede borrar la cuenta sincronizada | no | no |
| Calidad de recetas y fotografías | Recetas revisadas por una persona: 66 de 1560 | 4 % | 4 % |
| Calidad de recetas y fotografías | Sin preparación genérica de plantilla: 1489 de 1560 | 95 % | 95 % |
| Calidad de recetas y fotografías | Recetas con foto: 1.022 de 1.560 (contado por scripts/qa_recetas.py y el recetario) | 66 % | 66 % |
| Calidad de recetas y fotografías | 0 fotos que apuntan a un archivo inexistente | sí | sí |

## Alergias en el recetario (recetas excluidas, `alergias_recetario.mjs`)
| Alergia | main | rama |
|---|---|---|
| leche | 616 | 624 |
| huevo | 303 | 304 |
| trigo | 352 | 455 |
| gluten | 543 | 645 |
| maní | 5 | 6 |
| frutos secos | 68 | 69 |
| soya | 127 | 140 |
| pescado | 264 | 265 |
| crustáceos | 55 | 56 |
| moluscos | 2 | 3 |
| sésamo | 5 | 13 |

La mayor diferencia viene de las reglas del piloto (salsa de soya y embutidos «pueden contener» trigo; hummus lleva
sésamo). Excluir de más es el lado seguro; el usuario puede revisar el envase y marcarlo.

## Lo que no se pudo probar
Teléfonos reales y Safari, sincronización entre dispositivos, borrado de cuenta (no existe), lector de pantalla
real, rendimiento con usuarios reales y precios en vivo (no se hicieron nuevas extracciones).
