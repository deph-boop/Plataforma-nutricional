// sonda de la auditoría 7: carga el motor (desde ALERGENO_PAL hasta restriccionesHogar) con stubs mínimos y devuelve funciones por nombre
const fs = require('fs');
module.exports = function carga(html, nombres){
  const s = fs.readFileSync(html, 'utf8').split('\n');
  const idx = re => s.findIndex(l => re.test(l));
  const a = idx(/^const ALERGENO_PAL = \{/), b = idx(/^function restriccionesHogar\(\)/);
  const st = s.find(l => /^function sinTildes/.test(l));
  const i0 = idx(/^function contienePalabra/); let cp = []; for(let i=i0;i<i0+12;i++){ cp.push(s[i]); if(/^}/.test(s[i])) break; }
  const tc = s.find(l => /^const txtCampo =/.test(l)) || 'const txtCampo = v => Array.isArray(v) ? v.join(", ") : v==null ? "" : String(v);';
  const src = [st, cp.join('\n'), s.slice(a, b).join('\n'), 'return {' + nombres.map(n=>`${n}: typeof ${n}!=="undefined" ? ${n} : null`).join(', ') + '};'].join('\n');
  return new Function('S','CATALOGO','catPorId','alimento', src)({prefs:{}, alimentos:[], recetas:[]}, null, ()=>null, ()=>null);
};
