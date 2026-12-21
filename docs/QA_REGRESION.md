# QA fase 2 — Pruebas de regresión

## Cómo correrlas
| Qué | Comando | Tiempo | Resultado (2026-12-21, rama) |
|---|---|---|---|
| Todas las pruebas (incluye el piloto e2e en Chromium) | `python3 -m pytest -q tests` | ≈ 3 min | ver «Última corrida» |
| Solo los arreglos de la fase 2 | `python3 -m pytest -q tests/test_qa_fase2.py` | < 1 s | 7 pasan |
| Simulación de los 17 perfiles, semana de 7 días, pantallas y rendimiento | `node qa/fase2/perfiles_fase2.mjs --capturas` | ≈ 5 min | 17 perfiles, 0 errores de la app |
| Lo mismo contra otra versión (línea base) | copiar la versión a `app/qa-base-main.html` y `QA_HTML=/qa-base-main.html QA_SALIDA=base_main_perfiles.json node qa/fase2/perfiles_fase2.mjs --solo=A,…,O,economia,jornada,presupuestos` | ≈ 4 min | `qa/fase2/base_main_*.json` |
| Falsos negativos de alergias en el catálogo | `node qa/fase2/alergenos_auditoria.mjs [html] [salida]` | < 5 s | 11 (antes 1.452) |
| Exclusiones del recetario por alergia (antes/después) | `node qa/fase2/alergias_recetario.mjs [viejo.html]` | < 5 s | tabla en QA_FASE_2.md |
| Auditoría de recetas | `python3 scripts/qa_recetas.py` | < 5 s | `qa/fase2/recetas_auditoria.json` |
| Puntaje por dimensión | `python3 qa/fase2/puntaje.py` | < 1 s | `qa/fase2/puntaje.json` (58 → 86) |

## Pruebas nuevas de esta fase (tests/test_qa_fase2.py)
| Prueba | Protege |
|---|---|
| test_presupuesto_escrito_a_la_chilena | «40.000» = $40.000, no $40 (QA2-12) |
| test_campo_presupuesto_valida_negativos_y_personas | negativo y 0 personas no se guardan (QA2-12) |
| test_vencido_no_cuenta_como_disponible | lista, cocina y «por vencer» ignoran lo vencido (QA2-06) |
| test_fijada_que_choca_con_alergia_no_se_respeta | alergias por sobre las comidas fijadas (QA2-03) |
| test_modo_seguro_no_deja_dias_muy_chicos_y_sin_presupuesto_no_es_exceso | menores y presupuesto 0 (QA2-02, QA2-13) |
| test_sobras_en_casa_no_rompen_armar_semana | «Me sobró» ya no rompe el plan (QA2-05) |
| test_precio_desconocido_no_se_muestra_como_cero | «≥ $X» / «sin precio»; lo comprado no se recobra (QA2-07, QA2-08) |

Además, en tests/test_db.py se agregó un reemplazo mínimo (`despensaUtil`, `vencidoDesp`) en 4 pruebas que extraen
partes del código, y tests/test_qa_perfiles.py (piloto) usa `u.compra` para «lo que pagas hoy».
Las pruebas de alergias (test_alergias_sin_falsos_negativos_conocidos, test_alergias_trigo_oculto_y_puede_contener)
quedaron en tests/test_db.py y tests/test_qa_perfiles.py.

## Última corrida
- `python3 -m pytest -q tests`: **81 passed** en 162 s (2026-12-21, con todos los arreglos de esta fase).
- `node scripts/auditoria_app.mjs`: 0 errores, contraste malo 0, botones < 44 px 0, letra < 11 px 0.
- `node qa/fase2/perfiles_fase2.mjs --capturas`: 17 perfiles, 0 errores de la app; semana de 7 días completa.

## Lo que NO se probó
- Teléfonos reales (solo emulación de Chromium); Safari/WebKit no está instalado en este entorno.
- Sincronización entre dos teléfonos (necesita la cuenta y la base de producción).
- Lector de pantalla real y navegación solo con teclado (se revisaron nombres, etiquetas, alt, idioma y contraste automático).
- Rendimiento con usuarios reales (solo laboratorio: red lenta y CPU ×4 simuladas).
- Precios en vivo de supermercados (no se hicieron nuevas extracciones).
