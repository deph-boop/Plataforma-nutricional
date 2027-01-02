#!/usr/bin/env bash
# Prueba de mutación de la auditoría 7 (M18–M30). Uso (desde la raíz del repositorio): bash qa/fase3/regresion_r14/auditoria_7/mutacion/corre.sh <carpeta-temporal>
# 1) mutantes.py crea una copia del HTML por mutante (cada una deshace UNA corrección); 2) el resto de app/ se enlaza;
# 3) se corre el grupo de pruebas de ese bloque contra la copia. Un mutante está «detectado» si al menos una verificación falla.
set -u; T=${1:?carpeta temporal}; mkdir -p "$T"
python3 qa/fase3/regresion_r14/auditoria_7/mutacion/mutantes.py "app/Mi alimentacion v1.4.html" "$T/m" > "$T/m.json"
for d in "$T"/m/*/app; do for f in app/* app/.assetsignore; do b=$(basename "$f"); [ "$b" = "Mi alimentacion v1.4.html" ] && continue; ln -sfn "$(pwd)/$f" "$d/$b"; done; done
node -e "const d=require('$T/m.json'); for(const [k,v] of Object.entries(d)) if(v.grupo) console.log(k+' '+v.grupo)" | while read k g; do
  timeout 1200 node qa/fase3/ronda14.mjs --solo=$g --app="$T/m/$k/app" --salida="$T/m/$k.json" > "$T/m/$k.log" 2>&1
  echo "$k $g $(node -e "const c=require('$T/m/$k.json').grupos[0].checks; console.log(c.filter(x=>x.clase!=='PASS').map(x=>x.nombre.split(' ')[0]).join(',')||'NINGUNO-FALLA (mutante sobrevive)')")"
done
