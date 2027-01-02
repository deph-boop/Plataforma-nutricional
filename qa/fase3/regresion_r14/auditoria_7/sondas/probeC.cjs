const M = require(__dirname + '/motor7.cjs')(process.argv[2], ['interpretaRestriccion','palExcluye']);
for(const x of process.argv.slice(3)){ const r = M.interpretaRestriccion(x, "exclusion"); console.log(x, "→", JSON.stringify(r.partes), JSON.stringify(r.noReconocidas), r.partes.flatMap(M.palExcluye).slice(0,30).join(",")); }
