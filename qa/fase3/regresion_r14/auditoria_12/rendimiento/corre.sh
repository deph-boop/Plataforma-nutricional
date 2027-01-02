#!/usr/bin/env bash
# Auditoría 12 (bloque E): rendimiento con la MISMA sonda PX10 de la auditoría 10 (auditoria_10/rendimiento/sonda_r21.mjs, sin
# cambios: recetario de 1.560 recetas, hogar de 4 con restricciones para Explorar y semanas de 1, 4 y 7 integrantes). Corridas
# ALTERNADAS (base, final, base, final…), de a una, en el mismo contenedor y SIN otras pruebas corriendo. Resumen con p50/p90/p95.
# Uso: bash corre.sh <app-base> <worker-base> <app-final> <salida-dir> [repeticiones=5]
set -u; AB=$1; WB=$2; AF=$3; OUT=$4; R=${5:-5}; mkdir -p "$OUT/r14"; cp qa/fase3/regresion_r14/auditoria_10/rendimiento/sonda_r21.mjs "$OUT/r14/90_px10.mjs"
echo "inicio $(date -u +%FT%TZ)" > "$OUT/tiempos.txt"
for i in $(seq 1 "$R"); do
  echo "base_$i $(date -u +%T)" >> "$OUT/tiempos.txt"; node qa/fase3/ronda14.mjs --r14="$OUT/r14" --solo=PX10 --app="$AB" --worker="$WB" --salida="$OUT/base_$i.json" > "$OUT/base_$i.log" 2>&1
  echo "final_$i $(date -u +%T)" >> "$OUT/tiempos.txt"; node qa/fase3/ronda14.mjs --r14="$OUT/r14" --solo=PX10 --app="$AF" --salida="$OUT/final_$i.json" > "$OUT/final_$i.log" 2>&1
done
echo "fin $(date -u +%FT%TZ)" >> "$OUT/tiempos.txt"
node qa/fase3/regresion_r14/auditoria_12/rendimiento/resume.mjs "$OUT" "$R" | tee "$OUT/resumen.txt"
