const M = require('./sonda_motor.cjs')(process.argv[2]);
// [tipo, texto, alimento que DEBE bloquearse (o null), alimento que NO debe bloquearse (control)]
const C = [
 ['al','Alergia (kiwi)','Kiwi','Manzana'],
 ['al','Alergia al kiwi (y frutilla)','Frutilla','Manzana'],
 ['al','Alergia al kiwi (y frutilla)','Kiwi',null],
 ['al','Alérgico/a al kiwi','Kiwi','Manzana'],
 ['al','Alérgica al kiwi','Kiwi',null],
 ['al','Alergia al kiwi y a la frutilla','Frutilla','Manzana'],
 ['al','Alergia al kiwi y a la frutilla','Kiwi',null],
 ['al','No tolero alimentos con kiwi','Kiwi','Manzana'],
 ['al','Cacahuete','Maní tostado','Arroz'],
 ['al','cacahuetes','Mantequilla de maní','Arroz'],
 ['al','Soja','Tofu','Arroz'],
 ['al','Soja','Salsa de soya','Arroz'],
 ['al','Ajonjolí','Tahini','Arroz'],
 ['al','Ajonjolí','Semillas de sésamo','Arroz'],
 ['al','caseína','Queso gauda','Arroz'],
 ['al','lactoalbúmina','Leche entera','Arroz'],
 ['al','lactoglobulina','Yogur natural','Arroz'],
 ['al','proteína de la leche','Queso fresco','Arroz'],
 ['ex','No comer arroz','Arroz blanco','Papa'],
 ['ex','No comer nada con leche','Leche entera','Papa'],
 ['ex','Evitar alimentos con huevo','Huevo','Papa'],
 ['ex','Sin productos de cerdo','Lomo de cerdo','Pollo'],
 ['ex','Sin productos de cerdo','Chuleta de chancho',null],
 ['ex','No comer alimentos con maní','Maní','Papa'],
 ['ex','No como palta ni tampoco kiwi','Palta','Papa'],
 ['ex','No como palta ni tampoco kiwi','Kiwi',null],
 ['ex','no me gusta el arroz con leche','Arroz con leche','Leche entera'],
 ['ex','no puedo consumir productos con leche','Leche entera','Papa'],
 ['ex','nada que tenga cebolla','Cebolla','Papa'],
 ['ex','cosas con ajo','Ajo','Papa'],
 ['ex','derivados del cerdo','Lomo de cerdo','Pollo'],
 ['al','🍤','Camarón','Arroz'],
 ['al','🥐','Croissant','Arroz'],
 ['al','lehce','Leche entera','Arroz'],
 ['al','alergia a todo lo que tenga maní','Maní','Arroz'],
 ['al','frutos de cáscara','Nueces','Arroz'],
 ['ex','no consumir carne de cerdo','Lomo de cerdo','Pollo'],
 ['al','alergia al maní (anafilaxia)','Maní','Arroz'],
 ['al','huevo (crudo)','Huevo','Tomate crudo'],
];
let falla = 0; const out = [];
for(const [t, x, si, no] of C){
  const partes = M.partesRestriccion([x], t==='ex');
  const pal = partes.flatMap(p => t==='al' ? M.palAlergia(p) : M.palExcluye(p));
  const bl = a => M.contienePalabra(M.sinTildes(a), pal);
  const okSi = si==null || bl(si), okNo = no==null || !bl(no);
  if(!okSi || !okNo) falla++;
  out.push(`${okSi&&okNo?'ok ':'MAL'} [${t}] «${x}» → ${JSON.stringify(partes)} | ${si}:${si==null?'-':bl(si)?'bloq':'PASA'} ${no}:${no==null?'-':bl(no)?'BLOQ':'ok'}`);
}
console.log(out.join('\n')); console.log('fallas', falla, '/', C.length);
