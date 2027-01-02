#!/usr/bin/env bash
# Corridas ALTERNADAS (base, final, base, final…), de a una, en el mismo contenedor y sin otras pruebas corriendo.
# Uso: bash corre.sh <app-base> <worker-base> <app-final> <salida-dir> [repeticiones=5]
set -u; AB=$1; WB=$2; AF=$3; OUT=$4; R=${5:-5}; mkdir -p "$OUT/r14"; cp qa/fase3/regresion_r14/auditoria_10/rendimiento/sonda_r21.mjs "$OUT/r14/90_px10.mjs"
for i in $(seq 1 "$R"); do
  node qa/fase3/ronda14.mjs --r14="$OUT/r14" --solo=PX10 --app="$AB" --worker="$WB" --salida="$OUT/base_$i.json" > "$OUT/base_$i.log" 2>&1
  node qa/fase3/ronda14.mjs --r14="$OUT/r14" --solo=PX10 --app="$AF" --salida="$OUT/final_$i.json" > "$OUT/final_$i.log" 2>&1
done
node qa/fase3/regresion_r14/auditoria_10/rendimiento/resume.mjs "$OUT" "$R"
