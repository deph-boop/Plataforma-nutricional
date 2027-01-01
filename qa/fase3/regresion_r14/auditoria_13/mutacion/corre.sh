#!/usr/bin/env bash
# Prueba de mutación de la auditoría 13 (R24): igual a la de las auditorías 11 y 12 (mismo arnés y mismo clasifica.mjs), con la lista de
# auditoria_13/mutacion/mutantes.py (la lista final de la auditoría 12, adaptada donde el texto cambió, más los nuevos M131–M138). Uso:
#   bash qa/fase3/regresion_r14/auditoria_13/mutacion/corre.sh <carpeta-temporal> [paralelo=3] [filtro]
#   [filtro]: expresión regular sobre el nombre del mutante (p. ej. "^M10[19]"); sin filtro, todos.
# 1) mutantes.py crea una copia del HTML por mutante; 2) el resto de app/ se enlaza; 3) por mutante se corren TODOS sus grupos: los de
# ronda14 en una sola corrida (--solo=G1,G2), los de otro arnés («r9:TAB-R9» → ronda9.mjs) aparte; 4) clasifica.mjs junta los resultados.
set -u; T=${1:?carpeta temporal}; P=${2:-3}; FIL=${3:-.}; mkdir -p "$T"
python3 qa/fase3/regresion_r14/auditoria_13/mutacion/mutantes.py "app/Mi alimentacion v1.4.html" "$T/m" > "$T/m.json"
for d in "$T"/m/*/app; do for f in app/* app/.assetsignore; do b=$(basename "$f"); [ "$b" = "Mi alimentacion v1.4.html" ] && continue; ln -sfn "$(pwd)/$f" "$d/$b"; done; done
node -e "const d=require('$T/m.json'), re=new RegExp(process.argv[1]); for(const [k,v] of Object.entries(d)){ if(!v.grupos || !re.test(k)) continue;
  const r14 = v.grupos.filter(g=>!g.includes(':')); if(r14.length) console.log(k+' r14 '+r14.join(','));
  v.grupos.filter(g=>g.includes(':')).forEach(g=>{ const [h, id] = g.split(':'); console.log(k+' '+h+' '+id); }); }" "$FIL" \
  | xargs -P "$P" -L 1 bash -c 'k=$0; h=$1; g=$2; case $h in r14) js=qa/fase3/ronda14.mjs;; r5) js=qa/fase3/ronda5.mjs;; r8) js=qa/fase3/ronda8.mjs;; r9) js=qa/fase3/ronda9.mjs;; r10) js=qa/fase3/ronda10.mjs;; r6) js=qa/fase3/ronda6.mjs;; r12) js=qa/fase3/ronda12.mjs;; *) echo "arnés desconocido $h"; exit 0;; esac
    timeout 2400 node $js --solo=$g --app="'"$T"'/m/$k/app" --salida="'"$T"'/m/$k.$h.json" > "'"$T"'/m/$k.$h.log" 2>&1; echo "$k $h listo"'
node qa/fase3/regresion_r14/auditoria_11/mutacion/clasifica.mjs "$T"
