const r=require(require("path").resolve(process.argv[2])); const o=r.grupos[0].checks[0].detalle.r||r.grupos[0].checks[0].detalle;
console.log(JSON.stringify(o.resumen)); for(const [k,v] of Object.entries(o)) if(k!=="resumen") console.log(k.padEnd(24), v.hoy1, v.hoy2, v.lun1, v.lun2, "a", v.a&&v.a.total, "b", v.b&&v.b.total, "c", v.c&&v.c.total, v.cambia?"CAMBIA":"", v.vieja?"VIEJA":"");
