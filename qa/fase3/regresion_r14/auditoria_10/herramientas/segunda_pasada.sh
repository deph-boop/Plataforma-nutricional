#!/usr/bin/env bash
# Auditoría 10: vuelve a correr SOLO las suites indicadas (las que cambiaron después de la primera pasada) sobre una versión de la app.
# Uso: bash qa/fase3/regresion_r14/auditoria_10/herramientas/segunda_pasada.sh <salida> <app|-> <worker|-> [paralelo] suite...
#   app/worker «-» = los del repositorio. suite = ronda6 … ronda14 (cada una con --salida=<salida>/resultado_<suite>.json).
# Deja <salida>/resumen.txt con el SHA del HTML al inicio y al final, la duración y el conteo de cada suite (resume_regresion.mjs).
set -u; O=${1:?salida}; A=${2:?app}; W=${3:?worker}; P=${4:-3}; shift 4; mkdir -p "$O"
H="${A/#-/app}"; [ "$A" = "-" ] && H="app"; H="$H/Mi alimentacion v1.4.html"
EX=""; [ "$A" != "-" ] && EX="--app=$A --worker=$W"
echo "== inicio $(date -u +%FT%TZ); HTML $(sha256sum "$H" | cut -d' ' -f1) $(stat -c %s "$H") bytes; commit $(git rev-parse --short HEAD); pruebas sin commit: $(git status --short qa/fase3 | wc -l)" > "$O/resumen.txt"
T0=$(date +%s)
export O EX
corre(){ local s=$1; local t=$(date +%s); timeout 3600 node qa/fase3/$s.mjs $EX --salida="$O/resultado_$s.json" > "$O/$s.log" 2>&1; echo "== $s salida=$? $(( $(date +%s) - t )) s" >> "$O/resumen.txt"; }
export -f corre
printf "%s\n" "$@" | xargs -P "$P" -L 1 bash -c 'corre "$@"' _
echo "== fin $(( $(date +%s) - T0 )) s; HTML $(sha256sum "$H" | cut -d' ' -f1); $(date -u +%FT%TZ)" >> "$O/resumen.txt"
node "$(dirname "$0")/resume_regresion.mjs" "$O" "$@" >> "$O/resumen.txt" 2>&1
