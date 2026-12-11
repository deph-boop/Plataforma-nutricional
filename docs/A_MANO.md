# A mano: prompt maestro, prompt de imágenes y Excel de recetas

> Generado por `python3 scripts/a_mano.py`. No editar a mano: si cambian los originales, volver a correr el script.
> Originales: `docs/MASTER_SPEC.md` (prompt maestro) y `data/fotos/recetas_prompts.csv` (Excel de recetas con prompts).

## 1. Prompt maestro

- Archivo completo: **`docs/MASTER_SPEC.md`** (1029 líneas, 56 secciones).
- Ahí está el texto íntegro para copiar y pegar. Nota: el original que pegaste llegó cortado al final de la §47;
  las secciones 48 a 56 se agregaron después con tus pedidos.

Secciones:

- 1. ROL Y RESPONSABILIDADES
- 2. CONTINUIDAD DEL PROYECTO EXISTENTE
- 3. MEMORIA PERMANENTE DEL PROYECTO
- 4. VISIÓN GENERAL
- 5. CONFIGURACIÓN GENERAL
- 6. OBJETIVOS DE VOLUMEN Y ESCALABILIDAD
- 7. RECOPILACIÓN EXHAUSTIVA DE INFORMACIÓN
- 8. FUENTES NUTRICIONALES PRIORITARIAS
- 9. BASE MAESTRA DE ALIMENTOS GENÉRICOS
- 10. INFORMACIÓN NUTRICIONAL COMPLETA
- 11. SISTEMA UNIVERSAL DE PESOS Y MEDIDAS
- 12. BASE DE PRODUCTOS COMERCIALES
- 13. SUPERMERCADOS Y COMERCIOS CHILENOS
- 14. RECOPILACIÓN PRIORITARIA DE LÍDER
- 15. ACTUALIZACIÓN AUTOMÁTICA DE PRECIOS
- 16. RECETARIO GASTRONÓMICO MASIVO
- 17. CATEGORÍAS DEL RECETARIO
- 18. GASTRONOMÍA CHILENA
- 19. FOTOGRAFÍAS Y DISEÑO GASTRONÓMICO
- 20. EXPERIENCIA INICIAL DEL CONSUMIDOR
- 21. MOTOR AUTOMÁTICO DE PLANIFICACIÓN
- 22. APROVECHAMIENTO DE INGREDIENTES
- 23. MOTOR CENTRALIZADO DE COSTOS
- 24. CALENDARIO ALIMENTICIO
- 25. LISTA DE COMPRAS INTELIGENTE
- 26. COMPARACIÓN DE SUPERMERCADOS
- 27. PRESUPUESTO Y AHORRO
- 28. DESPENSA E INVENTARIO DOMÉSTICO
- 29. MODO ¿QUÉ PUEDO COCINAR?
- 30. COSTOS DE ARTEFACTOS Y PREPARACIÓN
- 31. FICHA COMPLETA DE RECETA
- 32. LIBROS DE RECETAS Y FAVORITOS
- 33. ESTADÍSTICAS NUTRICIONALES
- 34. EXPERIENCIA VISUAL Y NAVEGACIÓN
- 35. BASE DE DATOS E INFRAESTRUCTURA
- 36. MODELO DE DATOS (orientativo)
- 37. AUTOMATIZACIÓN INDEPENDIENTE DE CLAUDE
- 38. AHORRO DE TOKENS Y EFICIENCIA
- 39. PANEL DE ADMINISTRACIÓN
- 40. CALIDAD Y TRAZABILIDAD DE DATOS
- 41. SEGURIDAD Y PRIVACIDAD
- 42. PRUEBAS Y CRITERIOS DE ACEPTACIÓN
- 43. ORDEN DE EJECUCIÓN
- 44. REGLAS DE AUTONOMÍA
- 45. PROTOCOLO DE INICIO Y CIERRE DE SESIÓN
- 46. FORMATO DE RESPUESTAS
- 47. INSTRUCCIÓN DE EJECUCIÓN INMEDIATA
- 48. CONTUNDENCIA, SACIEDAD Y PROTEÍNA (agregada el 2026-12-07 a pedido del propietario)
- 49. ESTRUCTURA DE COMIDAS, ORGANIZACIÓN DE LA SEMANA Y PRESUPUESTO BAJO (2026-12-07, a pedido del propietario)
- 50. BEBIDAS Y AYUDAS DE SACIEDAD, CATÁLOGO COMPLETO, COMPARACIÓN ENTRE SUPERMERCADOS Y PRECIOS DIARIOS (2026-12-07, a pedido del propietario)
- 51. DISEÑO PIXEL, PERSONAJE Y FOTOS DE PLATOS (2026-12-10, a pedido del propietario)
- 52. RESUMEN DE TODO LO PEDIDO HASTA EL 2026-12-10 (para retomar sin depender de la memoria)
- 53. SISTEMA AUTOMATIZADO DE FOTOS GASTRONÓMICAS CON IA (2026-12-10, especificación del propietario, secciones 1–20)
- 54. DICTADO LIBRE DE COMIDAS Y COMPRAS (2026-12-10, pedido del propietario)
- 55. MENÚ MÁS BARATO QUE CUMPLA MIS METAS (2026-12-11, pedido del propietario)
- 56. FOTOS AUTOMÁTICAS CON OPENAI (DE PAGO, APAGADO POR DEFECTO) (2026-12-11, pedido del propietario)

## 2. Prompt para imágenes (plantilla)

Los 1560 prompts del Excel siguen la misma plantilla. Se arma con 4 bloques: datos de la receta,
reglas fijas (1 versión), orientación según tipo de plato (9 variantes) y estilo fijo (1 versión).
Reemplaza lo que va entre {llaves} y elige la orientación del tipo de plato.

```text
Genera UNA fotografía de {RECETA}, categoría {CATEGORÍA}. La receta original rinde {PORCIONES} porciones; fotografía solamente UNA porción. Ingredientes por porción, pesos de partida según el documento (no son pesos finales cocidos): {INGREDIENTES POR PORCIÓN}. Preparación original para el total de porciones: {PREPARACIÓN ORIGINAL}
Interpreta las instrucciones a escala individual, incluidos los líquidos de cocción especificados en los pasos; no apliques el total a un solo plato. Antes de componer, identifica cortes, cocción, hidratación, pérdida de agua, ingredientes integrados, rellenos y acompañamientos. Convierte mentalmente los pesos en volúmenes de servicio plausibles según densidad y rendimiento; no iguales porcentaje de masa a superficie del plato. Si hay alternativas genéricas en los pasos, usa solo el ingrediente específico registrado y el método coherente con el nombre. No inventes gramajes finales ni adornos, salsas, guarniciones, especias o ingredientes ausentes. Los condimentos disueltos o absorbidos no deben verse separados. Si hay contradicción, prioriza ingredientes y técnica explícita; no introduzcas alimentos para completar el aspecto.
Orientación de presentación (subordinada a la receta): {ORIENTACIÓN SEGÚN TIPO DE PLATO}
Fotografía gastronómica editorial fotorrealista de una comida casera realmente preparada. Estética de la referencia: vajilla mate oscura cuando corresponda, fondo de piedra gris carbón, luz natural lateral suave, sombras auténticas, color equilibrado, texturas orgánicas y encuadre cercano. Formato horizontal 5:4, una sola fotografía; plato completo con margen moderado, cámara oblicua a 55 grados por defecto, perspectiva natural de lente 50–85 mm. No copiar los alimentos de la referencia. Sin texto, personas, logotipos ni marcas de agua.
```

### Orientación según tipo de plato

| # | Recetas | Categorías más comunes | Ejemplo | Texto de la orientación |
|---|---|---|---|---|
| 1 | 975 | Almuerzos 368, Cenas 367, Colaciones 117 | Huevos a la copa con pan y palta | Vajilla y ángulo adaptados al resultado real. Si la receta tiene plato principal y acompañamientos separados, distribuirlos por volumen de servicio estimado; si es mezcla, relleno o masa, integrarlos según los pasos. Mantener una sola ración. |
| 2 | 170 | Desayunos 94, Colaciones 60, Después de entrenar 12 | Avena caliente con cacao y plátano | Recipiente según la preparación: cuenco, vaso, frasco o plato; cereal hidratado si corresponde, coberturas solo cuando se indiquen, fruta con el corte real. No representar leche absorbida como un vaso extra. |
| 3 | 114 | Desayunos 38, Después de entrenar 27, Cenas 23 | Burrito de desayuno con huevo y porotos negros | Representar el pan, tortilla o formato exacto indicado, si está presente en la receta; relleno integrado, corte natural opcional si permite ver su estructura. Si es hamburguesa sin pan, no añadir pan. |
| 4 | 90 | Cenas 47, Ensaladas 24, Almuerzos 18 | Ensalada César liviana con huevo | Cuenco o plato acorde a la ración; verduras con cortes naturales, volumen aireado, aderezo integrado, no agregar hojas verdes si no aparecen en ingredientes. |
| 5 | 74 | Después de entrenar 40, Desayunos 32, Colaciones 2 | Batido de durazno, yogur y avena | Un vaso transparente de tamaño acorde al volumen, cámara a 30–45 grados; mezcla homogénea según preparación, sin fruta entera decorativa, pajilla ni hielo si no se indican. |
| 6 | 48 | Almuerzos 37, Cenas 10, Ensaladas 1 | Carbonada | Plato hondo según consistencia; integrar los componentes cocidos como indican los pasos, respetar los acompañamientos separados cuando estén indicados; no convertir en una ensalada de ingredientes crudos. |
| 7 | 38 | Cenas 26, Almuerzos 10, Desayunos 1 | Arroz caldoso con huevo y cebollín | Un plato hondo o cuenco de capacidad adecuada; caldo y sólidos parcialmente sumergidos, tamaño de piezas según corte indicado; no mostrar los ingredientes crudos aparte. |
| 8 | 38 | Cenas 38 | Crema de apio y papa | Cuenco individual; textura triturada uniforme si los pasos indican licuar, con los agregados que se sirven aparte únicamente si la preparación lo indica. |
| 9 | 13 | Almuerzos 8, Cenas 2, Desayunos 1 | Avena horneada con manzana y nueces | Porción individual del horneado; superficie y bordes coherentes con la cocción; si existen capas o relleno, mostrarlos solo mediante un corte natural, no desarmar el alimento. |

### Ejemplo completo (tal como está en el Excel)

Receta: **Avena caliente con cacao y plátano**

```text
Genera UNA fotografía de Avena caliente con cacao y plátano, categoría Desayunos. La receta original rinde 1 porciones; fotografía solamente UNA porción. Ingredientes por porción, pesos de partida según el documento (no son pesos finales cocidos): Avena: 50 g; Leche, bajo en grasa: 250 g; Cacao, polvo seco: 8 g; Plátanos, crudo: 100 g; Miel: 5 g. Preparación original para el total de porciones: 1. Cuece la avena con la leche y el cacao 5 minutos revolviendo. 2. Sirve con el plátano en rodajas y la miel. Interpreta las instrucciones a escala individual, incluidos los líquidos de cocción especificados en los pasos; no apliques el total a un solo plato. Antes de componer, identifica cortes, cocción, hidratación, pérdida de agua, ingredientes integrados, rellenos y acompañamientos. Convierte mentalmente los pesos en volúmenes de servicio plausibles según densidad y rendimiento; no iguales porcentaje de masa a superficie del plato. Si hay alternativas genéricas en los pasos, usa solo el ingrediente específico registrado y el método coherente con el nombre. No inventes gramajes finales ni adornos, salsas, guarniciones, especias o ingredientes ausentes. Los condimentos disueltos o absorbidos no deben verse separados. Si hay contradicción, prioriza ingredientes y técnica explícita; no introduzcas alimentos para completar el aspecto. Orientación de presentación (subordinada a la receta): Recipiente según la preparación: cuenco, vaso, frasco o plato; cereal hidratado si corresponde, coberturas solo cuando se indiquen, fruta con el corte real. No representar leche absorbida como un vaso extra. Fotografía gastronómica editorial fotorrealista de una comida casera realmente preparada. Estética de la referencia: vajilla mate oscura cuando corresponda, fondo de piedra gris carbón, luz natural lateral suave, sombras auténticas, color equilibrado, texturas orgánicas y encuadre cercano. Formato horizontal 5:4, una sola fotografía; plato completo con margen moderado, cámara oblicua a 55 grados por defecto, perspectiva natural de lente 50–85 mm. No copiar los alimentos de la referencia. Sin texto, personas, logotipos ni marcas de agua.
```

## 3. Resumen del Excel de recetas

- Archivo: **`data/fotos/recetas_prompts.csv`** (se abre en Excel; separador `;`, UTF-8).
- Recetas: **1560** · con prompt: 1560 · con nombre de archivo de foto: 1560.
- Columna "Propuesta sin revisar": Sí = 1494 · No = 66.
- Largo de los prompts: mínimo 2002, promedio 2303, máximo 2697 caracteres.

| Categoría | Recetas |
|---|---|
| Cenas | 513 |
| Almuerzos | 456 |
| Desayunos | 222 |
| Colaciones | 193 |
| Después de entrenar | 116 |
| Ensaladas | 46 |
| Postres | 14 |
| **Total** | **1560** |

Columnas:

- ID PDF
- Receta
- Categoría
- Página original
- Porciones originales
- Propuesta sin revisar
- Ingredientes por porción (g)
- Preparación original
- Archivo foto
- Página catálogo
- Prompt

Muestra (primeras 5 filas):

| ID | Receta | Categoría | Porciones | Ingredientes por porción |
|---|---|---|---|---|
| 1 | Arroz caldoso con huevo y cebollín | Desayunos | 2 | Arroz, blanco: 40 g; Huevo, entero: 50 g; Cebollas, cebollín (incluye hojas y bulbo): 7.5 g; Salsa de soya (tamari): 5 g; Ajo, crudo: 2 g; Sal, de mesa: 0.5 g |
| 2 | Avena caliente con cacao y plátano | Desayunos | 1 | Avena: 50 g; Leche, bajo en grasa: 250 g; Cacao, polvo seco: 8 g; Plátanos, crudo: 100 g; Miel: 5 g |
| 3 | Avena cocida con arándanos y almendras | Desayunos | 1 | Avena: 50 g; Leche, bajo en grasa: 250 g; Arándanos, crudo: 80 g; Frutos secos, almendras: 12 g; Miel: 5 g |
| 4 | Avena cocida con manzana y nueces | Desayunos | 1 | Avena: 50 g; Leche, bajo en grasa: 250 g; Manzanas, crudo: 120 g; Frutos secos, nueces: 15 g |
| 5 | Avena cocida con pera y canela | Desayunos | 1 | Avena: 50 g; Leche, bajo en grasa: 250 g; Peras, crudo: 120 g; Especias, canela: 1 g; Frutos secos, almendras: 10 g |

Dónde se usa: la app copia cada prompt a `app/datos/recetas_detalle/` y la IA de fotos lo usa tal cual
(MASTER_SPEC §53.5 y §56). En `/fotos-revisar.html` está el botón "Copiar prompt" para usarlo en ChatGPT.
