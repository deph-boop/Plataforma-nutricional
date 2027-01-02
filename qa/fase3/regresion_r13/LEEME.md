# Regresión completa de la 13.ª ronda

- **Segunda pasada (código final):** archivos de esta carpeta. Commit del código probado: ver `docs/QA_FASE_3.md` §19
  (SHA-256 del HTML comprobado antes y después de la corrida: igual).
- **Primera pasada:** `primera_pasada/`. Ahí fallaron pytest (6) y la matriz P09 por R13-NEW-03, una regresión de esta
  misma ronda. Causa y corrección en `docs/RONDA13_REGISTRO.md`.
- `pruebas_historicas.diff`: cambios a pruebas históricas desde la evidencia `8725500`.
- Tabla: `python3 qa/fase3/tabla_regresion_r12.py qa/fase3/regresion_r13` (sirve para cualquier carpeta) y
  `python3 qa/fase3/tabla_r13.py` para antes/después de la ronda 13.
- Todo con datos sintéticos, Chromium sin interfaz y servidores locales sobre SQLite en memoria. No hubo Safari, teléfonos,
  lectores de pantalla ni D1 real.
