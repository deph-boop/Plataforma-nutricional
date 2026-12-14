# Auditoría automática de la app (2026-12-14)

Generado por `node scripts/auditoria_app.mjs` (iPhone 13 simulado, CPU 4× más lenta, sin datos del usuario).
No editar a mano: se reescribe en cada corrida. Umbrales y fuentes: docs/ESTUDIO_EFICIENCIA_VISUAL.md.

## 1. Velocidad de carga
| Medida | Valor | Meta | |
|---|---|---|---|
| Tamaño de la página (HTML con datos) | 5.1 MB | lo menor posible | 🔴 |
| Lista para usar (DOMContentLoaded) | 1892 ms | — | |
| Pintura principal (LCP) | 1952 ms | ≤ 2.500 ms | 🟢 |
| Saltos de diseño (CLS) | 0.014 | ≤ 0,1 | 🟢 |
| Memoria JavaScript | 17 MB | — | |
| Archivos extra cargados | 3 (26 KB) | — | |

## 2. Por pantalla (tema claro; contraste también en oscuro)
| Pantalla | Cambio de pestaña | Elementos | Textos | Letra < 16 px | Contraste malo (claro) | Contraste malo (oscuro) | Botones < 44 px | Campos < 16 px (zoom iPhone) | Colores distintos |
|---|---|---|---|---|---|---|---|---|---|
| Inicio | 47 ms 🟢 | 365 | 88 | 62 (0 < 11 px) | 0 🟢 | 0 🟢 | 6 / 20 (0 < 24) | 0 | 11 |
| Mi semana | 80 ms 🟢 | 147 | 63 | 46 (0 < 11 px) | 0 🟢 | 0 🟢 | 20 / 30 (0 < 24) | 0 | 12 |
| Recetas | 32 ms 🟢 | 223 | 123 | 120 (0 < 11 px) | 0 🟢 | 0 🟢 | 15 / 49 (0 < 24) | 0 | 11 |
| Compras | 27 ms 🟢 | 38 | 14 | 10 (0 < 11 px) | 0 🟢 | 0 🟢 | 1 / 9 (0 < 24) | 0 | 9 |
| Despensa | 18 ms 🟢 | 41 | 14 | 11 (0 < 11 px) | 0 🟢 | 0 🟢 | 0 / 8 (0 < 24) | 0 | 8 |
| Mi perfil | 86 ms 🟢 | 454 | 261 | 231 (0 < 11 px) | 0 🟢 | 0 🟢 | 92 / 133 (0 < 24) | 0 | 11 |

## 3. Tipografía
- Familias: -apple-system (563).
- Tamaños en pantalla (px → cantidad de textos): 11: 64 · 12: 84 · 13: 289 · 14: 38 · 15: 5 · 16: 41 · 17: 9 · 18: 8 · 20: 7 · 21: 1 · 22: 9 · 24: 7 · 26: 1.
- Tamaños distintos escritos en el CSS: 29 (una escala ordenada usa 5–7).
- Altura de línea mediana: Inicio 1.45 · Mi semana 1.45 · Recetas 1.45 · Compras 1.45 · Despensa 1.45 · Mi perfil 1.45 (cuerpo de texto: 1,4–1,5).
- Números tabulares (precios alineados): 1 regla(s) en el CSS.

## 4. Color
- Variables de color en :root: 18 · colores escritos fijos fuera de :root: 5.
- Modo oscuro: sí · menos movimiento: sí · más contraste (prefers-contrast): no.
- Pares de color con contraste insuficiente (texto sobre fondo; meta 4,5:1, o 3:1 en letra grande):

| Tema | Texto sobre fondo | Contraste | Veces | Dónde | Ejemplo |
|---|---|---|---|---|---|
| — | ninguno | | | | |

## 5. Botones y zonas táctiles (meta Apple 44 × 44)
Ejemplos bajo 44 px (lado menor): "Ver semana" 32 px · "‹ Anterior" 32 px · "Siguiente ›" 32 px · "proteínas: faltan 85 g" 30 px · "fibra: faltan 25 g" 30 px · "calorías: faltan 1884 kcal" 30 px · "Lun14 · —" 43 px · "Mar15 · —" 43 px · "Mié16 · —" 43 px · "Jue17 · —" 43 px · "Vie18 · —" 43 px · "Sáb19 · —" 43 px.

## 6. Instalable y errores
- Manifest (instalar en el inicio del teléfono): no.
- Errores de JavaScript: ninguno.
