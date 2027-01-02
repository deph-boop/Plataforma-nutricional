# Auditoría 11 (R22) · reproducción ANTES de cambiar código

Todo lo de esta carpeta se ejecutó sobre el código auditado **aafe390** (HTML SHA-256 `a0b37a5e8dafec8dfd715236966376beb73e24aa55f9a838feb3bc286f445609`,
1.278.294 bytes) antes de tocar una línea. Punto de restauración: rama `respaldo/antes-auditoria11` (= 19cc874, código aafe390).

- `sondas/` — una sonda por hallazgo, con el montaje del auditor y lo ESPERADO escrito a mano en el encabezado antes de ejecutar.
  `sonda.sh <sonda.js> <carpeta app> <salida.json>` las corre dentro de la página real (Chromium sin interfaz, reloj fijo del arnés
  ronda14, datos sintéticos). `grupo_sonda.mjs` es el grupo que evalúa la sonda; `pre.js`, ayudas comunes.
- `salidas/*_aafe390.json` — la salida íntegra de cada sonda sobre aafe390 (sin editar).

| Hallazgo | Sonda | Resultado sobre aafe390 |
|---|---|---|
| R22-AUD-01 | r22_01.js | Reproducido: las 4 frases del auditor salen «compatible» (motor y Explorar); también con añade/vierte/incorpora/mezcla, «No calientes la leche», «Sin tapar agrega la leche», «Nunca hiervas la leche», «Agrega lechita», «Agrega leche de coco» sin declararla y pasos ilegibles (null u objeto). 17 de 37 filas como lo esperado. |
| R22-AUD-02 | r22_02_03.js | Reproducido: usosPlanLote da almuerzo 100 / cena 0 (disputa 100) y porcionesCocinadas da almuerzo 1 y cena 1, en los dos órdenes y después de confirmar 0. |
| R22-AUD-03 | r22_02_03.js | Reproducido: evento de 10 g con vínculo de 100 g acredita 100 g y 1 porción (saldo 90). |
| R22-AUD-04 | r22_04.js | Reproducido: referencia inexistente → «$0 /porción»; con un conocido de $500 más uno inexistente → «$500» (sin «≥»). En el recetario real: 0 recetas con referencia inexistente, 112 con algo de menos de 3 g sin precio y 463 con sal/especias sin precio (omitidos sin decirlo). |
| R22-AUD-05 | r22_05_06.js | Reproducido con el resumen guardado: si el resumen no trae `maximo` (copia anterior) o trae «sin límite», la tarjeta dice «elegiste «Sin límite»» aunque el estado actual sea «sin configurar». Las vistas Semana, Inicio, Presupuesto e informe ya dicen «sin configurar». |
| R22-AUD-06 | r22_05_06.js | Reproducido: con una excepción solo en sinPrecioPlan(), la tarjeta muestra «Esta semana: $500» y «Pagas hoy: $500» del resumen guardado, sin aviso. |
| R22-AUD-07 | r22_07.js | Reproducido: con proteína y kcal desconocidas de la zanahoria, el texto exportado dice «80 g proteína · 1.000 kcal» y «Total del día: 80 g…» sin «≥» (solo el dinero lleva «≥»). |
| R22-AUD-08 | r22_08.js | Reproducido: pagos 30.000 + compromiso 8.000, un precio quitado o el stock cambiado → revalidaContexto ok:true; el contexto guarda solo dueño, huella, seguro, presupuesto y plan (sin fecha). |
| R22-AUD-09 | r22_09_10.js | Reproducido: leer A, leer B, escribir A, escribir B → queda solo «despensa» (se pierde «recetas»). |
| R22-AUD-10 | r22_09_10.js | Reproducido: cierraIntenciones con la copia antigua que tenía r quita la intención nueva de borrar r. |
| R22-AUD-11 | r22_11.js | Reproducido: tras cambiar los pasos de «rec:caldillo-congrio» en su lugar, infoExp sigue «compatible» y infoExpDirecto da «desconocido». |
| R22-AUD-12 | salidas/r22_12_aafe390.txt | Reproducido: VERSION_APP «2026-12-30-r12» (HTML l.328) y sw.js «ma-2026-12-30-r12» (l.20) sin rotar desde f39e2b0; 52 commits cambiaron el HTML después. |
| R22-AUD-13 | (registro §18.2) | Conteo 12/9 frente a 13/8: ver la reconciliación por ID en el registro. |
