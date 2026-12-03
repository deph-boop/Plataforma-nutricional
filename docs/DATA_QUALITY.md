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
