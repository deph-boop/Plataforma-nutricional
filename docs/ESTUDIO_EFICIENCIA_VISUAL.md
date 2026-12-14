# Estudio de eficiencia, organización visual, tipografía y color (2026-12-14)

Complementa docs/ESTUDIO_DISENO_MARKETING.md. Pedido del propietario: "recopila información de eficiencias en las
aplicaciones y además organización visual, tipografía y colorimetría".

Método: (1) lectura de fuentes (abajo); (2) **programa de auditoría automática** `scripts/auditoria_app.mjs`, que abre la
app en un iPhone 13 simulado con el procesador 4 veces más lento (teléfono de gama media), recorre las 6 pestañas en tema
claro y oscuro y mide velocidad, tamaños de letra, contraste de cada texto, tamaño de cada botón y colores. Su informe
queda en docs/AUDITORIA_APP.md y las cifras en data/auditoria/ultima.json. Toda cifra de este documento sale de ahí o de
un script indicado. Evidencia: **[fuerte]** = norma o guía oficial; **[débil]** = estudios con resultados mezclados o
blogs de práctica.

## 1. Lo que dicen las fuentes

### Eficiencia (velocidad)
- Metas de Google para una página "buena", medidas en el 75 % de las visitas: pintura principal (LCP) ≤ 2,5 s, respuesta al
  tocar (INP) ≤ 200 ms, saltos de diseño (CLS) ≤ 0,1. Mismas metas en teléfono y computador. [fuerte]
- Imágenes: `loading="lazy"` solo en las que están fuera de la primera pantalla; nunca en la imagen principal; a la
  principal se le puede dar `fetchpriority="high"` (máximo 1–2). Cargar de más compite con lo importante. [fuerte]
- Movimiento: respetar `prefers-reduced-motion: reduce` (quitar animaciones a quien lo pidió). [fuerte]

### Organización visual
- Espaciado con una escala fija (múltiplos de 8, con pasos de 4 para ajustes finos): Material, IBM Carbon y Atlassian lo
  usan; da consistencia y es fácil de aplicar. [débil, práctica común]
- Zonas táctiles: Apple pide 44 × 44 pt para todo lo que se toca; la norma WCAG 2.2 (nivel AA) exige al menos 24 × 24. [fuerte]

### Tipografía
- Apple (iOS): letra por defecto 17 pt, mínima 11 pt; permitir agrandar texto hasta 200 %. [fuerte]
- Cuerpo de texto 16 px con altura de línea 1,4–1,5; en teléfono, 40–50 letras por línea. Escala ordenada de tamaños
  (Material 3: 5 roles — display, titular, título, cuerpo, etiqueta — con 3 tamaños cada uno; cuerpo 16/14/12, etiqueta
  14/12/11). [fuerte para Apple/Material, débil para los números exactos de línea]
- Campos de texto con letra < 16 px hacen que el iPhone haga zoom al escribir. [fuerte, comportamiento conocido de Safari]
- Precios y cantidades con **números tabulares** (`font-variant-numeric: tabular-nums`): todos los dígitos del mismo
  ancho, las columnas quedan alineadas. Solo para números, no para palabras. [fuerte]

### Color
- Contraste mínimo (WCAG 2.2 AA): 4,5:1 para texto normal, 3:1 para letra grande (≥ 24 px, o ≥ 18,7 px en negrita) y
  para íconos y bordes de controles. 4,47 no cumple: no se redondea. [fuerte]
- No comunicar solo con color (WCAG 1.4.1): el par verde/rojo es el que más confunde (daltonismo rojo-verde, ~8 % de los
  hombres); acompañar con texto o ícono y revisar que funcione en gris. [fuerte]
- Colores como variables (tokens) en un solo lugar y modo oscuro cambiando solo esas variables; fondo casi negro, no negro
  puro. [fuerte, MDN]
- OKLCH: espacio de color donde un mismo "paso" de luminosidad se ve igual en todos los tonos; sirve para armar escalas de
  verde/ámbar/rojo con contraste predecible. Tailwind 4 ya lo usa. [débil, práctica reciente]
- Color y apetito: el color del plato o del fondo cambia cómo se percibe la comida (p. ej. postres en plato blanco o
  negro), pero los resultados sobre cuánto se come son mezclados; rojo "abre el apetito" y azul "lo baja" no es
  consistente. Conclusión práctica: fotos sobre fondos neutros que hagan contraste con la comida; no basar decisiones
  en "psicología del color". [débil]

## 2. Cómo está la app hoy (auditoría, 2026-12-14, iPhone 13 simulado, CPU 4×)

| Área | Resultado | Meta | Estado |
|---|---|---|---|
| Pintura principal (LCP) | 1,9–2,8 s según la corrida | ≤ 2,5 s | 🟡 al límite |
| Saltos de diseño (CLS) | 0–0,013 | ≤ 0,1 | 🟢 |
| Cambio de pestaña | 20–170 ms | ≤ 200 ms | 🟢 |
| Tamaño de la página | 5,35 MB (0,96 MB comprimida); 3,77 MB son el catálogo de alimentos | lo menor posible | 🔴 |
| Precios para la vitrina | supermercados.json: 8,6 MB (1,7 MB comprimido) se baja al abrir Recetas | — | 🔴 en datos móviles |
| Fotos | ~250 KB cada una (1000×800); la tarjeta se ve a ~280 px de ancho | miniatura ~40 KB | 🟡 |
| Contraste | Antes: 1 par malo en todas las pantallas ("Solo en este equipo", 3,67:1). **Ahora 0** en claro y oscuro | 4,5:1 | 🟢 arreglado |
| Letra < 11 px | Antes: 51 textos (menú inferior 9,9 px, logros 9,3 px, gráfico 9 px). **Ahora 0** | ≥ 11 | 🟢 arreglado |
| Tamaños de letra distintos | 30 en el CSS; en pantalla 13 tamaños, el más usado 13 px | escala de 6–7 | 🟡 |
| Números tabulares | 1 regla (solo el temporizador) | todos los precios | 🟡 |
| Botones < 44 px | 134 de 249 (92 en Mi perfil: chips de opciones); ninguno < 24 px | 0 | 🟡 cumple WCAG, no Apple |
| Campos < 16 px | 0 (no hay zoom al escribir) | 0 | 🟢 |
| Modo oscuro / menos movimiento | sí / sí | sí | 🟢 |
| prefers-contrast (más contraste) | no | deseable | 🟡 |
| Colores en variables | 18 variables; 5 colores fijos fuera de ellas | 0 fijos | 🟢 casi |
| Instalable (manifest) | no | sí | 🔴 |
| Errores de JavaScript | 0 | 0 | 🟢 |

## 3. Arreglado hoy (sin cambiar funciones)
- "Solo en este equipo": texto ámbar claro → ámbar oscuro (`--aviso-tx`): contraste 3,67 → ≥ 4,5.
- Menú inferior 9,9 → 11 px; texto de logros 9,3 → 11 px; días del gráfico de gasto 9 → 11 px.

## 4. Recomendaciones (en orden; todas se pueden hacer sin gastar)

**Eficiencia**
- E1. Sacar el catálogo de alimentos (3,77 MB) del HTML y cargarlo aparte, con caché: la página baja de 5,35 MB a ~1,5 MB
  y abre antes. Riesgo: medio (todo usa el catálogo) → con pruebas.
- E2. Archivo compacto de precios por alimento (mediana sin tarjeta por tienda) para la vitrina y el costo de recetas, en
  vez de bajar los 8,6 MB de productos al abrir Recetas. Lo genera el flujo diario de precios.
- E3. Miniaturas de 480 px (~40 KB) para las tarjetas; la foto grande solo en la vista previa. Con 1.560 fotos, recorrer
  la vitrina gasta ~6 veces menos datos.
- E4. App instalable (manifest + service worker): ícono en el inicio del iPhone y abre sin internet (estudio B9).

**Tipografía**
- T1. Escala de 7 tamaños: 11 (etiquetas mínimas) · 13 (secundario) · 16 (cuerpo) · 18 (título de tarjeta) · 22 (título
  de sección) · 28 (título de pantalla) · 40 (cifra grande). Reemplazar los 30 tamaños actuales por variables.
- T2. Números tabulares en todos los precios, gramos y kcal.

**Color**
- C1. Mantener la auditoría en 0 fallas de contraste (se corre en cada cambio visual).
- C2. Agregar `prefers-contrast: more` (bordes y textos grises más oscuros para quien lo pide).
- C3. Revisar verde/rojo: barras de progreso y "te pasaste" deben llevar texto o ícono además del color (revisar con
  simulación de daltonismo).
- C4. Pasar los 5 colores fijos a variables; a futuro, escalas en OKLCH.
- C5. Fotos de comida sobre fondo neutro y oscuro (como las 10 actuales): hace resaltar la comida.

**Organización**
- O1. Botones y chips ≥ 44 px de alto (sobre todo Mi perfil) — es el estudio A5.
- O2. Espaciado con escala de 4/8 px en variables.

## 5. Fuentes
- web.dev, umbrales de Core Web Vitals: https://web.dev/articles/defining-core-web-vitals-thresholds
- Google Search Console, informe Core Web Vitals: https://support.google.com/webmasters/answer/9205520?hl=en
- web.dev, carga diferida de imágenes y LCP: https://web.dev/articles/lcp-lazy-loading?hl=en · https://web.dev/lazy-loading/
- Chrome for Developers, prioridad de imágenes: https://developer.chrome.com/docs/modern-web-guidance/guides/performance/optimize-image-priority
- Chrome for Developers, tipografía: https://developer.chrome.com/docs/modern-web-guidance/guides/visual-design/typography.md.txt
- W3C, contraste mínimo 1.4.3: https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html
- W3C, novedades WCAG 2.2: https://w3.org/WAI/standards-guidelines/wcag/new-in-22/
- WebAIM, contraste: https://webaim.org/articles/contrast/ · WCAG 2.2: https://webaim.org/standards/wcag/wcag22
- Apple HIG, tipografía: https://developer.apple.com/design/human-interface-guidelines/typography.md
- Apple, accesibilidad (44 pt): https://developer-rno.apple.com/design/human-interface-guidelines/foundations/accessibility
- Smashing Magazine, tipografía móvil: https://www.smashingmagazine.com/2018/06/reference-guide-typography-mobile-web-design/
- Digital.gov, zonas táctiles: https://digital.gov/guides/mobile-principles/tap-targets
- Android, Material 3 en Compose: https://developer.android.com/develop/ui/compose/designsystems/material3
- MDN, font-variant-numeric: https://developer.mozilla.org/docs/Web/CSS/font-variant-numeric
- Guía de visualización de datos de la UE, números: https://data.europa.eu/apps/data-visualisation-guide/fonts-for-numbers
- MDN, media queries de accesibilidad: https://developer.mozilla.org/en-US/docs/Web/CSS/Media_Queries/Using_media_queries_for_accessibility
- web.dev, prefers-reduced-motion: https://web.dev/prefers-reduced-motion
- Evil Martians, OKLCH: https://evilmartians.com/chronicles/exploring-the-oklch-ecosystem-and-its-tools
- LogRocket, OKLCH: https://blog.logrocket.com/oklch-css-consistent-accessible-color-palettes
- Atlassian, espaciado: https://atlassian.design/foundations/spacing
- Smashing Magazine, daltonismo: https://smashingmagazine.com/2024/02/designing-for-colorblindness
- Level Access, daltonismo: https://www.levelaccess.com/blog/color-blindness-accessibility-what-designers-need-to-know/
- Ensayo con platos de colores (PubMed 29679981): https://pubmed.ncbi.nlm.nih.gov/29679981/
- Color y alimentación, revisión (PMC7658407): https://pmc.ncbi.nlm.nih.gov/articles/PMC7658407
- Postres en plato blanco o negro (Flavour 2013): https://link.springer.com/article/10.1186/2044-7248-2-24
