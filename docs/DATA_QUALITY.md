# Calidad de datos

Ver conteos en docs/AUDITORIA.md.

## Problemas detectados (2026-12-03)
- **Bug en la app v1.4:** `nutrientesPorGramos()` usa `(a.kcal||0)`: un nutriente desconocido se suma como 0
  (contradice MASTER_SPEC §10). **Corregido 2026-12-03:** los totales marcan el dato
  faltante ("≥ X" / "sin dato") y las fichas muestran "sin dato". Prueba: tests/test_db.py.
- 28 productos OFF con dígito verificador de EAN inválido (marcados `barcode_valid=0`).
- 2 observaciones ODEPA apuntan a alimentos ausentes del catálogo (omitidas al construir la base).
- 3 nombres de alimento repetidos con IDs distintos (revisar).
- Fibra desconocida en 3.042 ítems; sodio en 979.
- Precios: solo ≈180 alimentos con precio; precios web de Líder/Jumbo son de una consulta puntual.

## Traducciones (2026-12-03)
- `scripts/translate_usda.py`: corpus de ~7.000 traducciones heredadas de la app + glosario `data/mappings/glosario_usda_es.csv` (~440 términos) + reglas.
- 893 nombres `traduccion_automatica`, 214 `traduccion_parcial` (segmentos en inglés; 78 comida rápida, 73 infantil, 32 pueblos originarios EE.UU.).
- Sin IA por registro. Lo desconocido queda en inglés y marcado; no se inventa.
- Para mejorar: agregar filas al glosario y volver a ejecutar el script (idempotente).

## Omega 3 y omega 6 (2026-12-10)
- En `app/datos/catalogo.json` (campo `m.n3` / `m.n6`, g por 100 g), 7.184 de 13.097 alimentos, solo de USDA.
- Omega 3 = ALA (18:3 n-3) + EPA + DPA + DHA. Si el alimento no tiene ALA específico se usa "18:3 sin diferenciar"
  (casi todo ALA; puede incluir algo de GLA, que es omega 6): aproximación.
- Omega 6 = linoleico (18:2 n-6) + araquidónico (20:4 n-6). Si no hay valores específicos se usan "18:2 sin diferenciar"
  y "20:4" (pueden incluir isómeros trans): aproximación.
- Sin ningún dato → ausente (nunca 0). Script: `scripts/agrega_omega_catalogo.py`; la regla vive en
  `scripts/export_app_catalogo.py` (`omegas`) para las próximas exportaciones.


## 2026-12-11 · Precios con tarjeta y enlaces que no cuadraban
- Jumbo informa "precio por kilo/litro" calculado con el precio de su tarjeta en 1.081 productos (p. ej. leche
  Loncoleche descremada 1 L: $1.000, con tarjeta $750, el sitio dice "$750 el litro"). La app ahora usa el precio normal.
- 132 productos enlazados por código de barras a fichas de Open Food Facts con otra nutrición (agua Aquarius pera →
  "Pera" 457 kcal; sopas en polvo con valores "preparado"; té con 107 kcal). Ya no se enlazan si la etiqueta del sitio
  difiere en más de 40 kcal y 50 %; la nutrición sigue saliendo de la etiqueta del sitio.
- 6 productos en lata o de palmito ("drenado") estaban enlazados a legumbres secas o pasta seca (garbanzos y lentejas
  230 g drenado, lasaña de palmito). Corregido en las reglas.
