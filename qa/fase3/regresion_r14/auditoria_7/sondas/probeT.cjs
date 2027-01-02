const M = require(__dirname + '/motor7.cjs')(process.argv[2], ['motivoElaboradoTabla','compuestoTabla','tablaVerificada','clasificaComposicion','esEnvasado']);
const c = require(__dirname + '/../../../../../app/datos/catalogo.json');
const ids = (process.argv[3]||"fdc:169411,fdc:170180,fdc:169215,fdc:168478").split(",");
for(const id of ids){ const x = c.find(z=>z.i===id); const a = {id:"t", ref:x.i, nombre:x.n, nombreOriginal:x.o, cat:x.c};
  let cl=null, mo=null, ct=null; try{ cl = M.clasificaComposicion(a); }catch(e){ cl = "ERR "+e.message; } try{ mo = M.motivoElaboradoTabla ? M.motivoElaboradoTabla(a) : null; }catch(e){ mo="ERR "+e.message; } try{ ct = M.compuestoTabla ? M.compuestoTabla(a) : null; }catch(e){ ct = "ERR "+e.message; }
  console.log(id, "|", x.n.slice(0,70), "| clase:", JSON.stringify(cl), "| elab:", JSON.stringify(mo), "| comp:", JSON.stringify(ct)); }
