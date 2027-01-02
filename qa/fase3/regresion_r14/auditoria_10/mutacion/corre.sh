#!/usr/bin/env bash
# Prueba de mutación de la auditoría 10 (M78– y los sobrevivientes M32a, M33a, M47a). Uso, desde la raíz del repositorio:
#   bash qa/fase3/regresion_r14/auditoria_10/mutacion/corre.sh <carpeta-temporal> [paralelo=3] [filtro]
#   [filtro]: expresión regular sobre el nombre del mutante (p. ej. "^M(7[89]|8[0-2]|96)"); sin filtro, todos.
# 1) mutantes.py crea una copia del HTML por mutante (cada una deshace UNA corrección); 2) el resto de app/ se enlaza;
# 3) se corre el grupo de ronda14 de ese bloque contra la copia; 4) clasifica.mjs separa: DETECTADO (falla al menos una verificación
# de comportamiento), SOBREVIVE (todas pasan), ERROR_EJECUCION (la app no arranca o solo falla «sin errores de página»).
set -u; T=${1:?carpeta temporal}; P=${2:-3}; FIL=${3:-.}; mkdir -p "$T"
python3 qa/fase3/regresion_r14/auditoria_10/mutacion/mutantes.py "app/Mi alimentacion v1.4.html" "$T/m" > "$T/m.json"
for d in "$T"/m/*/app; do for f in app/* app/.assetsignore; do b=$(basename "$f"); [ "$b" = "Mi alimentacion v1.4.html" ] && continue; ln -sfn "$(pwd)/$f" "$d/$b"; done; done
node -e "const d=require('$T/m.json'), re=new RegExp(process.argv[1]); for(const [k,v] of Object.entries(d)) if(v.grupo && re.test(k)) console.log(k+' '+v.grupo)" "$FIL" \
  | xargs -P "$P" -L 1 bash -c 'timeout 1800 node qa/fase3/ronda14.mjs --solo=$1 --app="'"$T"'/m/$0/app" --salida="'"$T"'/m/$0.json" > "'"$T"'/m/$0.log" 2>&1; echo "$0 listo"'
node qa/fase3/regresion_r14/auditoria_10/mutacion/clasifica.mjs "$T"
