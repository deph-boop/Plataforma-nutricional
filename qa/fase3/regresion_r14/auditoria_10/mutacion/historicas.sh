#!/usr/bin/env bash
# Vuelve a correr, SIN CAMBIARLOS, los mutantes de las auditorías 6, 7 y 9 contra el HTML actual (R21-AUD-17: no perder garantías).
# Uso, desde la raíz del repositorio: bash qa/fase3/regresion_r14/auditoria_10/mutacion/historicas.sh <carpeta-temporal> [paralelo=3]
# Cada mutantes.py histórico crea sus copias; los que ya no encuentran su texto quedan NO_APLICA (su idea se reescribió como «v2»
# en auditoria_10/mutacion/mutantes.py cuando el cambio es de esta ronda). Se corre en paralelo y se clasifica con clasifica.mjs.
set -u; T=${1:?carpeta temporal}; P=${2:-3}; mkdir -p "$T"
for s in auditoria_6 auditoria_7 auditoria_9; do
  mkdir -p "$T/$s"; python3 "qa/fase3/regresion_r14/$s/mutacion/mutantes.py" "app/Mi alimentacion v1.4.html" "$T/$s/m" > "$T/$s/m.json"
  for d in "$T/$s"/m/*/app; do [ -d "$d" ] || continue; for f in app/* app/.assetsignore; do b=$(basename "$f"); [ "$b" = "Mi alimentacion v1.4.html" ] && continue; ln -sfn "$(pwd)/$f" "$d/$b"; done; done
  node -e "const d=require('$T/$s/m.json'); for(const [k,v] of Object.entries(d)) if(v.grupo) console.log('$s '+k+' '+v.grupo)"
done | xargs -P "$P" -L 1 bash -c 'timeout 1800 node qa/fase3/ronda14.mjs --solo=$2 --app="'"$T"'/$0/m/$1/app" --salida="'"$T"'/$0/m/$1.json" > "'"$T"'/$0/m/$1.log" 2>&1; echo "$0 $1 listo"'
for s in auditoria_6 auditoria_7 auditoria_9; do echo "## $s"; node qa/fase3/regresion_r14/auditoria_10/mutacion/clasifica.mjs "$T/$s"; done
