# Auditoría automática de la app (2026-12-23)

Generado por `node scripts/auditoria_app.mjs` (iPhone 13 simulado, CPU 4× más lenta, sin datos del usuario).
No editar a mano: se reescribe en cada corrida. Umbrales y fuentes: docs/ESTUDIO_EFICIENCIA_VISUAL.md.

## 1. Velocidad de carga
| Medida | Valor | Meta | |
|---|---|---|---|
| Tamaño de la página (HTML con datos) | 0.8 MB | lo menor posible | 🟢 |
| Lista para usar (DOMContentLoaded) | 758 ms | — | |
| Pintura principal (LCP) | 880 ms | ≤ 2.500 ms | 🟢 |
| Saltos de diseño (CLS) | 0 | ≤ 0,1 | 🟢 |
| Memoria JavaScript | 10 MB | — | |
| Archivos extra cargados | 4 (1331 KB) | — | |

## 2. Por pantalla (tema claro; contraste también en oscuro)
| Pantalla | Cambio de pestaña | Elementos | Textos | Letra < 16 px | Contraste malo (claro) | Contraste malo (oscuro) | Botones < 44 px | Campos < 16 px (zoom iPhone) | Colores distintos |
|---|---|---|---|---|---|---|---|---|---|
| Inicio | 67 ms 🟢 | 375 | 87 | 61 (0 < 11 px) | 0 🟢 | 0 🟢 | 0 / 20 (0 < 24) | 0 | 9 |
| Mi semana | 112 ms 🟢 | 176 | 75 | 48 (0 < 11 px) | 0 🟢 | 0 🟢 | 0 / 30 (0 < 24) | 0 | 10 |
| Recetas | 45 ms 🟢 | 234 | 123 | 120 (0 < 11 px) | 0 🟢 | 0 🟢 | 0 / 49 (0 < 24) | 0 | 10 |
| Compras | 43 ms 🟢 | 48 | 13 | 9 (0 < 11 px) | 0 🟢 | 0 🟢 | 0 / 9 (0 < 24) | 0 | 7 |
| Despensa | 32 ms 🟢 | 56 | 16 | 12 (0 < 11 px) | 0 🟢 | 0 🟢 | 0 / 10 (0 < 24) | 0 | 6 |
| Mi perfil | 146 ms 🟢 | 487 | 271 | 239 (0 < 11 px) | 0 🟢 | 0 🟢 | 0 / 138 (0 < 24) | 0 | 9 |
| Ficha de receta | 138 ms 🟢 | 133 | 54 | 36 (0 < 11 px) | 0 🟢 | 0 🟢 | 0 / 12 (0 < 24) | 0 | 9 |

## 3. Tipografía
- Familias: -apple-system (639).
- Tamaños en pantalla (px → cantidad de textos): 11: 72 · 13: 414 · 15: 39 · 16: 76 · 18: 8 · 22: 21 · 26: 9.
- Tamaños distintos escritos en el CSS: 9 (escala ordenada: 6–8).
- Altura de línea mediana: Inicio 1.45 · Mi semana 1.45 · Recetas 1.45 · Compras 1.45 · Despensa 1.45 · Mi perfil 1.45 · Ficha de receta 1.45 (cuerpo de texto: 1,4–1,5).
- Números tabulares (precios alineados): 2 regla(s) en el CSS.

## 4. Color
- Variables de color en :root: 18 · colores escritos fijos fuera de :root: 7.
- Modo oscuro: sí · menos movimiento: sí · más contraste (prefers-contrast): no.
- Pares de color con contraste insuficiente (texto sobre fondo; meta 4,5:1, o 3:1 en letra grande):

| Tema | Texto sobre fondo | Contraste | Veces | Dónde | Ejemplo |
|---|---|---|---|---|---|
| — | ninguno | | | | |

## 5. Botones y zonas táctiles (meta Apple 44 × 44)
Ejemplos bajo 44 px (lado menor): ninguno.

## 6. Instalable y errores
- Manifest (instalar en el inicio del teléfono): sí.
- Errores de JavaScript: ninguno.
