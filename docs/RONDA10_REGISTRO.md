# Registro de trabajo · 10.ª ronda (para retomar si se corta la sesión)

Base auditada `a3a0eac` (evidencia `b08d6b7`). Rama `qa/fase-3-p0`, PR #4 en borrador. No fusionar, no publicar, no
integrar el PR #5. Copia «antes»: `git archive a3a0eac app worker`. Arnés: `node qa/fase3/ronda10.mjs [--solo=…]
[--app=<copia>/app --worker=<copia>/worker/index.js]`. Tabla: `python3 qa/fase3/tabla_r10.py`.

| Bloque | Hallazgos | Estado | Prueba | Notas |
|---|---|---|---|---|
| A | R9-01, R9-02 | Hecho | MEZ-R10 (30), IMP-R10 (3) | La primera versión de la corrección falló 1 de 30 de forma intermitente (carrera del aviso `storage` entre pestañas); se agregó la huella del padre a cada escritura (`pestana_meta/`) y pasó 30/30 en tres corridas seguidas. |
| B | R9-03 … R9-06 | Hecho | ETQ-R10 (12) | R9-03 se prueba con `aa6fb3a` servida en el mismo origen. En la regresión, la regla nueva de marca hizo fallar el control RUT-R9 (marca publicada, producto revisado sin marca): se corrigió en la app (marca/nombre original ausentes no contradicen) y la prueba nueva de marca se precisó para comparar con una marca DECLARADA. |
| C | R9-07 … R9-09 | Hecho | SES-R10 (4) | Servidor de cuentas real (`worker/acceso.js`) sobre SQLite en memoria, cuentas sintéticas. |
| D | R9-10 … R9-12 | Hecho | COL-R10 (16) | Motor real y servidor real; cada petición anotada. La prueba de 301 copias (recorte) se agregó al final; en a3a0eac quedan 300 de 301. |
| E | R8-N1 (matriz P02), regresión 40.000 | Hecho | matriz P01/P02/P03, DIN-R10 (6) | Tolerancia de la matriz sin cambios. En la regresión, el texto de la búsqueda que revisa `ronda3` (tolerancias unificadas) se conservó tal cual; el segundo intento sin holgura va en una rama aparte. |
| F | ronda10, antes/después, §16 | Hecho | cadena completa | Una corrida de la cadena se detuvo a mitad porque se corrigió el HTML mientras corría; se descartó entera y se volvió a correr desde cero sobre el código final. |

Regresiones encontradas durante la ronda (todas corregidas en la app, ninguna prueba anterior se cambió):
- ETQ-R9 caso 9 (tres composiciones): la unión por campos armaba una composición mezclada → ahora, si las dos versiones
  cambiaron la composición, se conservan las dos en conflicto.
- PER-R8 R7-01 E (30 en A, 12 en B): la unión por campos tomaba 12 sin anotar el conflicto → una edad o etapa que cruza
  la frontera de protección no se pliega (se anotan los dos valores).
- TAB-R9 caso 7 (edad 9 → 10 frente a una alergia nueva): la regla anterior era demasiado amplia → solo se retiene si
  cruza la frontera.
- RUT-R9 control (marca publicada sin marca revisada) → ver bloque B.
- ronda3 «tolerancias unificadas» → ver bloque E.
