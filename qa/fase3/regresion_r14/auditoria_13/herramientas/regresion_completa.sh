#!/usr/bin/env bash
# Auditoría 13 · regresión completa sobre el HTML del commit (no se edita app/ mientras corre). Mismo formato de resumen que las
# auditorías 11 y 12 (qa/fase3/regresion_r14/auditoria_12/regresion_final/primera_pasada/resumen.txt).
# Uso: bash regresion_completa.sh <carpeta_salida> <app_candidato_anterior> <worker_candidato_anterior>
set -u; O=${1:?salida}; AB=${2:?app base}; WB=${3:?worker base}; H="app/Mi alimentacion v1.4.html"; mkdir -p "$O"
sha(){ sha256sum "$H" | cut -d' ' -f1; }
S0=$(sha); echo "== HTML al inicio: $S0 $(stat -c %s "$H") bytes; commit $(git rev-parse --short HEAD); app/ y worker/ iguales al commit: $(git diff --quiet HEAD -- app worker && echo si || echo no); $(date -u +%FT%TZ)" > "$O/resumen.txt"; T0=$(date +%s)
cuenta(){ node -e 'try{ const r=require(process.argv[1]); const c={}; const add=k=>{c[k]=(c[k]||0)+1};
  if(Array.isArray(r.casos)) r.casos.forEach(x=>add(x.status||x.estado));
  else if(Array.isArray(r.grupos)) r.grupos.forEach(g=>(g.checks||[]).forEach(x=>add(x.clase||(x.ok?"PASS":"FAIL"))));
  else (r.pruebas||[]).forEach(p=>(p.checks||[]).forEach(x=>add(x.ok===true ? "PASS" : (p.status && p.status!=="PASS" && p.status!=="FAIL" ? p.status : "FAIL"))));
  console.log(JSON.stringify(c)); }catch(e){ console.log("sin resultado: "+e.message); }' "$(realpath "$1")"; }
corre(){ local n=$1; shift; local t=$(date +%s); timeout 3600 "$@" > "$O/$n.log" 2>&1; local s=$?; echo "== $n salida=$s $(( $(date +%s) - t )) s $(cuenta "$O/resultado_$n.json")" >> "$O/resumen.txt"; }
export -f corre cuenta; export O
{ for r in 4 3 5 6; do echo "ronda$r node qa/fase3/ronda$r.mjs --salida=$O/resultado_ronda$r.json"; done
  echo "matriz node qa/fase3/matriz.mjs --salida=$O/resultado_matriz.json"
  for r in 7 9 11 10 8 13 12; do echo "ronda$r node qa/fase3/ronda$r.mjs --salida=$O/resultado_ronda$r.json"; done
  echo "ronda14 node qa/fase3/ronda14.mjs --salida=$O/resultado_ronda14.json"
  echo "ronda14_antes node qa/fase3/ronda14.mjs --app=$AB --worker=$WB --salida=$O/resultado_ronda14_antes.json"; } | xargs -P 3 -L 1 bash -c 'corre "$@"' _
echo "== pytest" >> "$O/resumen.txt"; timeout 3600 python3 -m pytest -q tests > "$O/pytest.log" 2>&1; tail -1 "$O/pytest.log" >> "$O/resumen.txt"
echo "== integridad $(node scripts/integridad.mjs --verificar | grep -o '"ok": *[a-z]*')" >> "$O/resumen.txt"
S1=$(sha); echo "== fin $(( $(date +%s) - T0 )) s; HTML al final: $S1 (igual al inicio: $([ "$S0" = "$S1" ] && echo si || echo no)); $(date -u +%FT%TZ)" >> "$O/resumen.txt"
