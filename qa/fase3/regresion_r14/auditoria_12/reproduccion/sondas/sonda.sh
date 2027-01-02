# uso: sonda.sh <archivo.js> [app-dir] [salida]   (imprime el resultado JSON)
# app-dir por omisión: el candidato auditado 6b12c20 copiado en el scratchpad. La base aafe390 está en $SP/r22/base/app.
cd /home/user/pn-p0; SP=/tmp/claude-0/-home-user/276729ca-61cb-5f7a-a3fe-606b839eea53/scratchpad
APP=${2:-$SP/r23/c6b/app}; W=$(dirname $APP)/worker/index.js; [ -f $W ] || W=/home/user/pn-p0/worker/index.js
O=${3:-$SP/r23/out/$(basename $1 .js)_$(basename $(dirname $APP)).json}
SONDA_PRE=qa/fase3/regresion_r14/auditoria_12/reproduccion/sondas/pre.js SONDA_JS=$1 timeout 900 node qa/fase3/ronda14.mjs --solo=SONDA --app=$APP --worker=$W --r14=$SP/r23/sonda --salida=$O > ${O%.json}.log 2>&1 || tail -5 ${O%.json}.log
node -e 'const r=require(require("path").resolve(process.argv[1])); console.log(JSON.stringify(r.grupos[0].checks[0].detalle, null, 1))' $O   # ruta relativa o absoluta (antes fallaba con una relativa)
