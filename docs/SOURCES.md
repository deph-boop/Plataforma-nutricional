# Fuentes de datos

| Fuente | Tipo | Licencia / condiciones | Método | Estado (2026-12-03) |
|--------|------|------------------------|--------|--------|
| USDA FoodData Central SR Legacy 2018-04 | Nutrición | Dominio público (EE.UU.) | CSV masivo, `scripts/import_usda.py` | **Integrado** (7.793 alimentos) |
| USDA Foundation Foods 2026-10-29 | Nutrición | Dominio público | CSV masivo, `scripts/import_usda.py` | **Integrado** (424 alimentos) |
| ODEPA Precios al Consumidor (datos.odepa.gob.cl) | Precios semanales por región, sector y tipo de comercio | CC BY (citar ODEPA) | CSV anual vía API CKAN, `scripts/import_odepa.py` | **Integrado y automatizado** (GitHub Actions, sábados) |
| Open Food Facts | Productos / etiquetas | ODbL (datos), CC BY-SA (imágenes) | Dump masivo | Heredado (4.903); re-importación pendiente |
| INTA / BDNAC Chile | Nutrición chilena | Por investigar | — | Heredado (26); por investigar |

## Supermercados: precios por producto

Revisión de `robots.txt` (reglas públicas que cada sitio fija para programas automáticos), 2026-12-03.
No se evaden bloqueos ni controles (MASTER_SPEC §7).

| Supermercado | Resultado | Decisión |
|---|---|---|
| **Líder** (lider.cl) | `Disallow: /search*`, `/catalogo/product*`, `/catalogo/category*` → prohíbe recorrer productos y categorías con programas | **No se automatiza.** Vías permitidas: precios ingresados por el usuario, **boleta (implementado: texto de la boleta, 2026-12-03)**, importación CSV ("Pegar lista"), solicitar acceso a Walmart Chile |
| **Unimarc** (unimarc.cl) | Responde 403 (bloquea acceso automatizado) | **No se automatiza.** Mismas vías alternativas |
| **Jumbo** (jumbo.cl) | Bloquea parámetros de filtros/búsqueda; fichas de producto no bloqueadas | Pendiente: leer términos y condiciones antes de construir nada |
| **Santa Isabel** (santaisabel.cl) | Bloquea `/api/`; `Crawl-delay: 1` | Pendiente: términos y condiciones |
| **Tottus** (tottus.cl) | Bloquea carro/cuenta; resto permitido | Pendiente: términos y condiciones |

Mientras tanto, la referencia automatizada de precios para Temuco es ODEPA: supermercados (promedio por sector),
ferias, carnicerías, panaderías y Vega. ODEPA no identifica la cadena del supermercado.
