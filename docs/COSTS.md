# Costos

Sin gastos a la fecha. Todo lo usado es gratuito (GitHub, Claude Code según suscripción).
Cualquier servicio pagado requiere autorización previa del propietario.

## 2026-12-10 · Fotos 2 (3 opciones + revisión automática)
- Workers AI, tope propio de 8.000 neuronas estimadas al día (tramo gratis 10.000; en el plan gratis se rechaza, no se cobra).
- Estimado por receta: 3 imágenes FLUX schnell 4 pasos (~58 c/u, según precio por mosaico y paso) + 3 revisiones
  (~12–20 c/u según tokens) ≈ 210–235 neuronas. SDXL-Lightning figura a $0 por paso. Cifras estimadas: medir el
  primer día en el panel de Cloudflare (Workers AI → uso) y ajustar NEU en worker/fotos_reales.js.
- Costo: $0.

## 2026-12-10 · Fotos de recetas con Workers AI
- Workers AI: $0 dentro del tramo gratis diario (10.000 neuronas). En el plan gratis de Workers no se cobra: al pasar el tramo, se rechaza la llamada. Costo real por imagen: medir en el panel de Cloudflare tras la prueba antes de generar las 1.500.
- Fotos diarias: Wikimedia Commons es gratis; la IA usa ~10 imágenes al día (tope 20) dentro del tramo gratis de Workers AI.
