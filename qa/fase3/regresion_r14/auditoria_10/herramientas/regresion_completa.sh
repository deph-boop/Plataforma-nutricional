#!/usr/bin/env bash
# Auditoría 10: regresión COMPLETA sobre el HTML del árbol de trabajo (debe ser igual al del commit: se comprueba al inicio y al final).
# Uso, desde la raíz del repositorio:
#   bash qa/fase3/regresion_r14/auditoria_10/herramientas/regresion_completa.sh <salida> <app-base> <worker-base> [paralelo=3]
# <salida>: carpeta donde quedan resultado_*.json, *.log, pytest.log y resumen.txt (p. ej. qa/fase3/regresion_r14/auditoria_10/regresion_final)
# <app-base>/<worker-base>: copia del commit base (3c5274c) para «ronda14_antes» (lo mismo con el código anterior a esta ronda).
# Suites: matriz (34 casos), ronda3 … ronda14 (todas las verificaciones históricas y las de la auditoría 10) y pytest (tests/).
set -u; O=${1:?salida}; AB=${2:?app base}; WB=${3:?worker base}; P=${4:-3}; mkdir -p "$O"
H="app/Mi alimentacion v1.4.html"; sha(){ sha256sum "$H" | cut -d' ' -f1; }
S0=$(sha); git diff --quiet HEAD -- app worker && IG=si || IG=no
echo "== HTML al inicio: $S0 $(stat -c %s "$H") bytes; app/ y worker/ iguales al commit $(git rev-parse --short HEAD): $IG; $(date -u +%FT%TZ)" > "$O/resumen.txt"
T0=$(date +%s)
cuenta(){ node -e 'try{ const r=require(process.argv[1]); const c={}; const add=k=>{c[k]=(c[k]||0)+1};
  /* ronda3–7 guardan {pruebas:[{status, checks:[{ok}]}]} y no tienen grupos (antes salían «{}»): cada comprobación cuenta con la
     clase de su prueba cuando no pasó (BLOCKED / NOT_RUN) o FAIL. Lo mismo que herramientas/resume_regresion.mjs */
  if(Array.isArray(r.casos)) r.casos.forEach(x=>add(x.status||x.estado));
  else if(Array.isArray(r.grupos)) r.grupos.forEach(g=>(g.checks||[]).forEach(x=>add(x.clase||(x.ok?"PASS":"FAIL"))));
  else (r.pruebas||[]).forEach(p=>(p.checks||[]).forEach(x=>add(x.ok===true ? "PASS" : (p.status && p.status!=="PASS" && p.status!=="FAIL" ? p.status : "FAIL"))));
  console.log(JSON.stringify(c)); }catch(e){ console.log("sin resultado: "+e.message); }' "$(realpath "$1")"; }
corre(){ local n=$1; shift; local t=$(date +%s); timeout 3600 "$@" > "$O/$n.log" 2>&1; local s=$?; echo "== $n salida=$s $(( $(date +%s) - t )) s $(cuenta "$O/resultado_$n.json")" >> "$O/resumen.txt"; }
export -f corre cuenta; export O
{
  echo "matriz node qa/fase3/matriz.mjs --salida=$O/resultado_matriz.json"
  echo "ronda3 node qa/fase3/ronda3.mjs --salida=$O/resultado_ronda3.json"
  for k in 4 5 6 7; do echo "ronda$k node qa/fase3/ronda$k.mjs --salida=$O/resultado_ronda$k.json"; done
  for k in 8 9 10 11 12 13 14; do echo "ronda$k node qa/fase3/ronda$k.mjs --salida=$O/resultado_ronda$k.json"; done
  echo "ronda14_antes node qa/fase3/ronda14.mjs --app=$AB --worker=$WB --salida=$O/resultado_ronda14_antes.json"
} | xargs -P "$P" -L 1 bash -c 'corre "$@"' _
echo "== pytest" >> "$O/resumen.txt"; timeout 3600 python3 -m pytest -q tests > "$O/pytest.log" 2>&1; tail -1 "$O/pytest.log" >> "$O/resumen.txt"
S1=$(sha); echo "== fin $(( $(date +%s) - T0 )) s; HTML al final: $S1 (igual al inicio: $([ "$S0" = "$S1" ] && echo si || echo no)); $(date -u +%FT%TZ)" >> "$O/resumen.txt"
