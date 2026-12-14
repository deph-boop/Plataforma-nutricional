# Auditoría automática de la app (2026-12-14)

Generado por `node scripts/auditoria_app.mjs` (iPhone 13 simulado, CPU 4× más lenta, sin datos del usuario).
No editar a mano: se reescribe en cada corrida. Umbrales y fuentes: docs/ESTUDIO_EFICIENCIA_VISUAL.md.

## 1. Velocidad de carga
| Medida | Valor | Meta | |
|---|---|---|---|
| Tamaño de la página (HTML con datos) | 5.1 MB | lo menor posible | 🔴 |
| Lista para usar (DOMContentLoaded) | 1556 ms | — | |
| Pintura principal (LCP) | 1620 ms | ≤ 2.500 ms | 🟢 |
| Saltos de diseño (CLS) | 0 | ≤ 0,1 | 🟢 |
| Memoria JavaScript | 17 MB | — | |
| Archivos extra cargados | 3 (26 KB) | — | |

## 2. Por pantalla (tema claro; contraste también en oscuro)
| Pantalla | Cambio de pestaña | Elementos | Textos | Letra < 16 px | Contraste malo (claro) | Contraste malo (oscuro) | Botones < 44 px | Campos < 16 px (zoom iPhone) | Colores distintos |
|---|---|---|---|---|---|---|---|---|---|
| Inicio | 31 ms 🟢 | 365 | 87 | 61 (0 < 11 px) | 0 🟢 | 0 🟢 | 0 / 20 (0 < 24) | 0 | 9 |
| Mi semana | 40 ms 🟢 | 147 | 62 | 45 (0 < 11 px) | 0 🟢 | 0 🟢 | 0 / 30 (0 < 24) | 0 | 10 |
| Recetas | 43 ms 🟢 | 223 | 122 | 119 (0 < 11 px) | 0 🟢 | 0 🟢 | 0 / 49 (0 < 24) | 0 | 10 |
| Compras | 30 ms 🟢 | 38 | 13 | 9 (0 < 11 px) | 0 🟢 | 0 🟢 | 0 / 9 (0 < 24) | 0 | 7 |
| Despensa | 18 ms 🟢 | 41 | 13 | 10 (0 < 11 px) | 0 🟢 | 0 🟢 | 0 / 8 (0 < 24) | 0 | 6 |
| Mi perfil | 60 ms 🟢 | 454 | 260 | 230 (0 < 11 px) | 0 🟢 | 0 🟢 | 0 / 133 (0 < 24) | 0 | 9 |
| Ficha de receta | 36 ms 🟢 | 145 | 69 | 44 (0 < 11 px) | 0 🟢 | 0 🟢 | 0 / 12 (0 < 24) | 0 | 9 |

## 3. Tipografía
- Familias: -apple-system (626).
- Tamaños en pantalla (px → cantidad de textos): 11: 72 · 13: 402 · 15: 44 · 16: 70 · 18: 8 · 22: 21 · 26: 9.
- Tamaños distintos escritos en el CSS: 9 (escala ordenada: 6–8).
- Altura de línea mediana: Inicio 1.45 · Mi semana 1.45 · Recetas 1.45 · Compras 1.45 · Despensa 1.45 · Mi perfil 1.45 · Ficha de receta 1.45 (cuerpo de texto: 1,4–1,5).
- Números tabulares (precios alineados): 2 regla(s) en el CSS.

## 4. Color
- Variables de color en :root: 18 · colores escritos fijos fuera de :root: 6.
- Modo oscuro: sí · menos movimiento: sí · más contraste (prefers-contrast): no.
- Pares de color con contraste insuficiente (texto sobre fondo; meta 4,5:1, o 3:1 en letra grande):

| Tema | Texto sobre fondo | Contraste | Veces | Dónde | Ejemplo |
|---|---|---|---|---|---|
| — | ninguno | | | | |

## 5. Botones y zonas táctiles (meta Apple 44 × 44)
Ejemplos bajo 44 px (lado menor): ninguno.

## 6. Instalable y errores
- Manifest (instalar en el inicio del teléfono): no.
- Errores de JavaScript: ninguno.
