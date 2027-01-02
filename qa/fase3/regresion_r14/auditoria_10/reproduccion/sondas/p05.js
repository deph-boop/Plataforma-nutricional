await new Promise(ok=>cargaCatalogo(()=>ok()));
__h21({al:["leche"]});
const zan = desdeCatalogo(catPorId("fdc:170393")), agua = (S.alimentos.find(z=>/^agua\b/i.test(z.nombre))||{}).id || null;
const f = r => { if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear(); const c = compatibilidad(r); return {estado: c.estado, ok: c.ok, motivos: c.motivosEstrictos}; };
return {zan, zanNombre: alimento(zan).nombre, agua, ids: S.alimentos.slice(0,8).map(z=>z.id+":"+z.nombre),
  c1: f({nombre:"Crema de zanahoria", ing:[{alim: zan, g:100}], pasos:["Cocina la zanahoria.","Agrega 100 ml de leche."]}),
  c2: f({nombre:"Crema de zanahoria", ing:[], pasos:["Agrega leche"]}),
  anade: f({nombre:"Zanahoria cocida", ing:[{alim: zan, g:100}], pasos:["Cocina la zanahoria.","Añade leche al final."]}),
  sirve: f({nombre:"Zanahoria cocida", ing:[{alim: zan, g:100}], pasos:["Cocina la zanahoria.","Sirve con queso rallado."]}),
  noAgregar: f({nombre:"Zanahoria cocida", ing:[{alim: zan, g:100}], pasos:["Cocina la zanahoria en agua.","No agregar leche."]}),
  ctrl: f({nombre:"Zanahoria cocida", ing:[{alim: zan, g:100}], pasos:["Cocina la zanahoria en agua."]})};
