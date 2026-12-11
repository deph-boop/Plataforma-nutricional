# Costos

Sin gastos a la fecha. Todo lo usado es gratuito (GitHub, Claude Code según suscripción).
Cualquier servicio pagado requiere autorización previa del propietario.

## 2026-12-10 · Dictado de comidas
- Workers AI llama-3.3-70b: ~1.500 tokens de entrada y ~400 de salida por dictado ≈ 120–160 neuronas (se mide con los
  tokens reales y se guarda en ia_uso). Fotos bajan a 7.500/día; el dictado cabe en el resto (tope global 9.500). Costo $0.

## 2026-12-10 · Fotos 2 (3 opciones + revisión automática)
- Workers AI, tope propio de 8.000 neuronas estimadas al día (tramo gratis 10.000; en el plan gratis se rechaza, no se cobra).
- Estimado por receta: 3 imágenes FLUX schnell 4 pasos (~58 c/u, según precio por mosaico y paso) + 3 revisiones
  (~12–20 c/u según tokens) ≈ 210–235 neuronas. SDXL-Lightning figura a $0 por paso. Cifras estimadas: medir el
  primer día en el panel de Cloudflare (Workers AI → uso) y ajustar NEU en worker/fotos_reales.js.
- Costo: $0.

## 2026-12-10 · Fotos de recetas con Workers AI
- Workers AI: $0 dentro del tramo gratis diario (10.000 neuronas). En el plan gratis de Workers no se cobra: al pasar el tramo, se rechaza la llamada. Costo real por imagen: medir en el panel de Cloudflare tras la prueba antes de generar las 1.500.
- Fotos diarias: Wikimedia Commons es gratis; la IA usa ~10 imágenes al día (tope 20) dentro del tramo gratis de Workers AI.

## 2026-12-10 · Fotos 4: piloto IA con ficha visual (§53)
- Por intento: 1 imagen FLUX.2 klein 1024×816 (4 mosaicos × 26,05 ≈ 105 neuronas, precio publicado) + 1 revisión
  (se mide con los tokens que devuelve el modelo; estimado 20–40). Por receta, 1 a 3 intentos ≈ 125–435 neuronas.
- Piloto 20 recetas: ≤ ~8.700 neuronas en el peor caso; el tope propio de 8.000/día lo reparte en 1–2 días. Costo $0.
- Todas (1.556), estimado con ~2 intentos por receta (≈270 neuronas): ~420.000 neuronas.
  · Gratis: ~30 recetas/día → ~2 meses. $0.
  · Workers Paid (US$5/mes + US$0,011 por 1.000 neuronas sobre 10.000/día): ≈ US$5 de uso + el plan. REQUIERE AUTORIZACIÓN.
  · OpenAI gpt-image-1.5 calidad media (US$0,034/imagen): ≈ US$55–110 según 1–2 intentos. REQUIERE AUTORIZACIÓN.
- Cifras estimadas con precios publicados; medir el uso real del piloto en el panel de Cloudflare antes de decidir.

## 2026-12-10 · Fotos hechas por el propietario en ChatGPT
- $0 para el proyecto: las genera el propietario con su propia cuenta de ChatGPT y las sube a la app (D1, ~200 KB c/u;
  1.556 fotos ≈ 300 MB, dentro de lo gratis de D1 de 5 GB). La IA del Worker sigue en el tramo gratis.

## 2026-12-11 · Fotos 10: OpenAI automático (de pago, apagado)
- Costo hoy: US$ 0 (sin clave y con tope 0 no se llama a OpenAI).
- Si el propietario lo enciende: se cobra en SU cuenta de OpenAI. El sitio estima US$ 0,02 (baja) o 0,07 (media) por imagen
  1536x1024, por encima del precio publicado, y se detiene al llegar al tope de US$ o de imágenes por día.
- Referencia: 1.560 recetas × 0,02 ≈ US$ 31 como máximo en calidad baja (estimado alto). Requiere autorización (MASTER_SPEC §18).
