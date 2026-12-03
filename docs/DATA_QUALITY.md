# Calidad de datos

Ver conteos en docs/AUDITORIA.md.

## Problemas detectados (2026-12-03)
- **Bug en la app v1.4:** `nutrientesPorGramos()` usa `(a.kcal||0)`: un nutriente desconocido se suma como 0
  (contradice MASTER_SPEC §10). Corregir mostrando cobertura en vez de 0. Pendiente.
- 28 productos OFF con dígito verificador de EAN inválido (marcados `barcode_valid=0`).
- 2 observaciones ODEPA apuntan a alimentos ausentes del catálogo (omitidas al construir la base).
- 3 nombres de alimento repetidos con IDs distintos (revisar).
- Fibra desconocida en 3.042 ítems; sodio en 979.
- Precios: solo ≈180 alimentos con precio; precios web de Líder/Jumbo son de una consulta puntual.
