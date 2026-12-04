# Auditoría de la app existente — `app/Mi alimentacion v1.4.html` (2026-12-03)

Cifras obtenidas con `scripts/extract_html_data.py` + análisis por script. Respaldo intacto:
`backups/Mi_alimentacion_v1.4_original_2026-12-03.html` (sha256 99a5568f3ae08395…).

## Estructura técnica
- Un solo archivo HTML de 7,0 MB y 2.011 líneas. El 98% es la línea 103: `window.__DATOS`, un JSON con 4 conjuntos
  (catalogo.json, odepa.json, super.json, recetario.json) que intercepta `fetch()` para funcionar sin conexión.
- 87 funciones JS; 5 pestañas: Hoy · Semana · Recetas · Alimentos · Perfil.
- Almacenamiento del usuario: `claude.use("db")` (artifact de claude.ai) con respaldo en `localStorage` (prefijo `ma_`).
  Datos del usuario solo en ese dispositivo ("Solo en este equipo"). Sin backend, sin cuentas, sin API propia.
- Prueba de humo (Playwright, viewport móvil): las 5 pestañas cargan, **0 errores de consola**.

## Conteo real de registros
| Conjunto | Cantidad | Detalle |
|---|---|---|
| Catálogo total | **12.039** | IDs únicos 12.039; nombres únicos 12.036 |
| · Alimentos genéricos USDA (SR Legacy + Foundation) | 7.110 | `fdc:` 6.803 SR + 307 FF |
| · Alimentos INTA (Chile) | 26 | `inta:` |
| · Productos comerciales Open Food Facts | 4.903 | 3.545 con código chileno (780…); 4.875 con EAN válido; 4.674 con marca; 4.281 con nutrientes extra |
| Precios ODEPA (Temuco, sem. 45–48 2026, CC BY) | 190 observaciones / 102 alimentos | supermercado prom., feria, carnicería, vega, panadería |
| Precios Líder/Jumbo online (3-dic-2026) | 105 observaciones / 80 alimentos | Líder 73, Jumbo 24; precio web, no tienda física |
| Recetas | **66** | 54 "fitness" + 12 chilenas; 415 ingredientes, 103 distintos, **todos enlazados** al catálogo |
| Fotos de recetas | 38 incrustadas (base64) / 28 sin foto | Créditos Unsplash/Wikimedia en 62 recetas |
| Supermercados/comercios configurados | 25 | 23 activos; Tottus y Montserrat desactivados |

Lo que el prompt llamaba "~5.000 registros" son en realidad ~4.900 productos OFF dentro de 12.039 ítems de catálogo.

## Calidad de datos
- Real (fuente citada): USDA, OFF, INTA, ODEPA, precios web Líder/Jumbo. **No se detectaron datos simulados** en los conjuntos.
- Nutrientes por ítem: kcal, proteína, grasa, carbohidratos (11 nulos), fibra (3.042 nulos), sodio (979 nulos) y
  14 micronutrientes en `m` (cobertura 39–86%). Faltan aminoácidos, omega 3/6, vitaminas B1–B6, E, K, etc.
- Los nulos se mantienen como ausentes (bien: no se rellenan con 0).
- 28 códigos OFF con dígito verificador inválido; 3 nombres duplicados; 2 referencias ODEPA a IDs fuera del catálogo.
- Conversiones domésticas (`u`/`ul`, ej. "rebanada = 13 g"): solo 1.388 ítems.
- Precios: muy baja cobertura (≈180 de 12.039 ítems) y son referencias puntuales, sin historial ni actualización automática.

## Matriz de cumplimiento (resumen) — ✅ hecho · 🟡 parcial · ❌ falta
> Foto del 2026-12-03. La versión al día está en docs/AVANCE.md.
| Módulo de MASTER_SPEC | Estado | Nota |
|---|---|---|
| §3 Memoria del proyecto | ✅ | CLAUDE.md + docs/ (esta sesión) |
| §5 Config Chile (CLP, es-CL, Temuco) | ✅ | |
| §9–10 Base de alimentos y nutrientes | 🟡 | 7.136 genéricos; nutrientes parciales; sin estados crudo/cocido sistemáticos |
| §11 Pesos y medidas | 🟡 | gramos + algunas unidades domésticas |
| §12 Productos comerciales | 🟡 | 4.903 OFF con EAN; sin precio por producto |
| §13 Supermercados | 🟡 | 25 comercios en lista; sin sucursales/regiones |
| §14 Líder | 🟡 | 73 precios web manuales; sin LiderProvider |
| §15 Precios automáticos | ❌ | Carga ODEPA/Líder embebida, sin actualización programada |
| §16–18 Recetario | 🟡 | 66 recetas (meta etapa 1: 500) |
| §19 Fotos | 🟡 | 38 con licencia registrada |
| §20 Onboarding paso a paso | 🟡 | Perfil y preferencias existen, no como asistente de 18 pasos |
| §21 Motor de planificación | 🟡 | Plan semanal manual por espacios; sin optimizador automático |
| §23 Costos | 🟡 | costo por gramo, mejor tienda, opciones de compra |
| §24 Calendario | 🟡 | vista Semana |
| §25 Lista de compras | 🟡 | vista Compras con marcados por tienda |
| §26 Comparación de supermercados | 🟡 | "Dónde conviene comprar" |
| §27 Presupuesto | 🟡 | presupuesto semanal y sobrante |
| §28 Despensa | ❌ | |
| §29 ¿Qué puedo cocinar? | ❌ | |
| §30 Costos de artefactos | ❌ | solo lista de equipos |
| §33 Estadísticas | 🟡 | totales del día y semana, metas |
| §35 Base de datos/backend | ❌ | todo embebido en el HTML |
| §37 Automatización sin Claude | ❌ | |
| §39 Panel admin | ❌ | |
| §41 Seguridad/multiusuario | ❌ | sin cuentas |
| §42 Pruebas automáticas | ❌ | solo prueba de humo de esta auditoría |

## Hallazgos que requieren decisión del propietario
1. El repositorio es **público** y el HTML trae un perfil por defecto con datos corporales (edad, sexo, estatura, peso).
   Recomendación: reemplazarlos por valores neutros o dejar el repositorio privado.
2. Arquitectura: mover los datos del HTML a una base (SQLite → Cloudflare D1) es la Fase 1; requiere cuenta Cloudflare (gratis).
