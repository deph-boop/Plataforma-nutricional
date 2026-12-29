# Auditoría 10 · reproducciones (Bloque A: R21-AUD-01 a 05)

Todo se ejecutó en un navegador Chromium sin conexión, con el arnés `qa/fase3/ronda14.mjs` y datos sintéticos.

- `sondas/`: el código que se ejecutó dentro de la página (`p01x.js` = R21-AUD-01, `p02x.js`/`p02cat.js` = 02, `p03x.js` = 03,
  `p04x.js` = 04, `p05.js`/`p05rec.js` = 05), el preámbulo común `pre.js` (6 rutas: directo, tarjeta, filtro, compra, ficha,
  sustituto) y `sonda.sh` (uso: `bash sonda.sh <sonda.js> <carpeta app>`). Tipo de ejecución: **integración completa** (la app
  real cargada, sus funciones públicas y las 6 rutas de la interfaz), no funciones aisladas.
- `salidas/<sonda>_base_3c5274c.json`: el mismo código sobre la versión auditada (3c5274c). `salidas/<sonda>_rama.json`: sobre la
  rama corregida. `p05rec_resumen_base_vs_rama.json`: las 1.560 recetas × 12 alergias + exclusión «queso» (solo cambian 24, todas
  de compatible a desconocido, por pasos que agregan algo que la lista no tiene).
- `resultado_aud10a_base_3c5274c.json`: grupo AUD10A-R14 sobre 3c5274c (3/24: fallan los 21 casos negativos de los hallazgos).
  `resultado_aud10a_rama_bloqueA.json`: la rama (24/24).
- `resultado_ronda14_primera_rama_con_regresion_AUD6C.json`: la primera regresión completa con el Bloque A; mostró la regresión
  R21-NEW-01 (AUD6C 4/8) y los 4 controles con «aceite» a secas (ver `../CAMBIOS_PRUEBAS_HISTORICAS.md`).
- `resultado_historicas_*`: AUD6C, AUD7A, AUD9A, AUD9B y AUD10A tras el arreglo, en la base y en la rama.
