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
| **Jumbo** (jumbo.cl) | Bloquea parámetros de filtros/búsqueda; fichas de producto no bloqueadas. T&C (Cencosud Retail, act. 03-08-2026): sin cláusula sobre acceso automatizado ni propiedad intelectual; precios "exclusivos y vigentes para la Plataforma", no necesariamente en tiendas físicas | **Posible con condiciones, requiere autorización del propietario** (ver abajo). Hoy: boleta / ingreso manual |
| **Santa Isabel** (santaisabel.cl) | Bloquea `/api/`; `Crawl-delay: 1`. T&C (Cencosud Retail, act. 09-12-2025): mismo texto que Jumbo, sin cláusula sobre acceso automatizado | **Posible con condiciones, requiere autorización del propietario** (ver abajo). Nunca `/api/` |
| **Tottus** (tottus.cl) | robots.txt bloquea solo carro/cuenta. T&C §11 Propiedad intelectual: las "compilaciones de datos" son de Tottus y ningún producto "puede ser reproducido, duplicado, copiado… o explotado para ningún fin… sin el consentimiento escrito y previo de Tottus"; §6: precios dependen de la ciudad de entrega | **No se automatiza** sin permiso escrito de Tottus. Vías: boleta / ingreso manual / pedir permiso |

Revisión de términos y condiciones: 2026-12-03 (páginas oficiales `…/informaciones-legales/terminos-y-condiciones`
de Jumbo y Santa Isabel; `…/tottus-cl/content/terminos-y-condiciones`). No es asesoría legal.

**Condiciones si el propietario autoriza Jumbo / Santa Isabel:** solo fichas de producto públicas (nunca búsqueda,
filtros ni `/api/`); lista curada corta (~100 productos de la canasta), una vez por semana, ≥ 2 s entre visitas;
programa identificado; guardar como precio **online** (no atribuido a Temuco), con fecha y URL; detenerse si el sitio
bloquea, pide login/captcha o cambian sus términos. Alternativa más segura: escribir a Cencosud pidiendo permiso.

Mientras tanto, la referencia automatizada de precios para Temuco es ODEPA: supermercados (promedio por sector),
ferias, carnicerías, panaderías y Vega. ODEPA no identifica la cadena del supermercado.
