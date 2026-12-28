// Extrae del HTML el motor de restricciones (desde ALERGENO_PAL hasta restriccionesHogar) y lo evalúa en Node.
const fs = require('fs');
module.exports = function carga(html){
  const s = fs.readFileSync(html, 'utf8').split('\n');
  const idx = re => s.findIndex(l => re.test(l));
  const a = idx(/^const ALERGENO_PAL = \{/), b = idx(/^function restriccionesHogar\(\)/);
  const st = s.find(l => /^function sinTildes/.test(l));
  const i0 = idx(/^function contienePalabra/); let cp = []; for(let i=i0;i<i0+12;i++){ cp.push(s[i]); if(/^}/.test(s[i])) break; }
  const src = [st, cp.join('\n'), s.slice(a, b).join('\n'),
    'return {partesRestriccion, palAlergia, palExcluye, llaveAlergia, contienePalabra, sinTildes, grupoDe, typeof interpretaRestriccion!=="undefined"?interpretaRestriccion:null};'].join('\n');
  const f = new Function('S','CATALOGO','catPorId', src.replace('return {partesRestriccion, palAlergia, palExcluye, llaveAlergia, contienePalabra, sinTildes, grupoDe, typeof interpretaRestriccion!=="undefined"?interpretaRestriccion:null};',
    'return {motivoElaboradoTabla: typeof motivoElaboradoTabla!=="undefined"?motivoElaboradoTabla:null, compuestoTabla: typeof compuestoTabla!=="undefined"?compuestoTabla:null, COMPUESTO_TABLA: typeof COMPUESTO_TABLA!=="undefined"?COMPUESTO_TABLA:null, MARCA_ORIGINAL: typeof MARCA_ORIGINAL!=="undefined"?MARCA_ORIGINAL:null, partesRestriccion, palAlergia, palExcluye, llaveAlergia, contienePalabra, sinTildes, grupoDe, interpreta: typeof interpretaRestriccion!=="undefined"?interpretaRestriccion:null};'));
  return f({prefs:{}}, null, null);
};
