// M91a (clave de la compra sin el día civil): escenarios que pide el mandato 13 (R24-AUD-12) además de los 10 de la misma semana de la
// auditoría 11: medianoche exacta, semana que cruza de mes, vencimiento hoy, promoción vigente hasta hoy, precio que cumple 60 días y
// reloj que vuelve atrás; y la semana elegida a mano mientras hoy sale de ella. Reloj FIJO (hora de Chile calculada con Intl), datos
// sintéticos, sin aleatoriedad. Por cada escenario: a = compra en t1 (memoria vacía); b = compra en t2 SIN vaciar la memoria (lo que ve
// la persona); c = compra en t2 con la memoria vacía (el cálculo correcto). «vieja» = b distinto de c: la memoria muestra un resultado
// que ya no corresponde. En el HTML final «vieja» debe ser false siempre; en el mutante, si es true en algún escenario, M91a NO es
// equivalente.
const RD = Date.now.bind(Date); let T = RD(); Date.now = () => T;
const at = (f, h) => { for(const o of ["-03:00", "-04:00"]){ const t = Date.parse(f + "T" + h + o);
  const p = new Intl.DateTimeFormat("en-CA", {timeZone:"America/Santiago", year:"numeric", month:"2-digit", day:"2-digit", hour:"2-digit", minute:"2-digit", second:"2-digit", hourCycle:"h23"}).format(new Date(t));
  if(p.replace(",", "") === f + " " + h) return t; } throw new Error("hora no encontrada " + f + " " + h); };
const AR = "qa24-ar91"; __adulto(); S.prefs.franjas = ["Almuerzo"]; S.prefs.alergias = []; S.prefs.miembros = []; if(typeof sincronizaHogar==="function") sincronizaHogar();
S.prefs.presupuesto = 80000; S.prefs.sinLimite = false;
S.alimentos = S.alimentos.filter(x=>x.id!==AR).concat({id:AR, nombre:"Arroz QA24 noventa y uno", cat:"Cereales", kcal:360, prot:7, carb:78, gras:1});
S.recetas = S.recetas.filter(r=>r.id!=="qa24-r91").concat({id:"qa24-r91", nombre:"Arroz QA24 M91a", porciones:1, ing:[{alim:AR, g:400}], pasos:["Cocer."], franja:["Almuerzo"]});
const plan = {}; for(let d = 0; d < 7; d++) plan[d + "|Almuerzo"] = {rec:"qa24-r91", porciones:1};
const pag = (fecha) => ({id:"qa24-p91a", alim:AR, tienda:"Jumbo", tipo:"pag", precio:200, cant:100, unidad:"g", fecha});
const out = {};
const caso = (nm, t1, t2, precios, desp, elegida) => {
  S.plan = JSON.parse(JSON.stringify(plan)); S.precios = S.precios.filter(p=>p.alim!==AR).concat(precios); S.despensa = desp || [];
  FECHA_ELEGIDA = elegida || null; guardar("plan","recetas","alimentos","precios","despensa","prefs");
  T = t1; COMPRA_MEMO = null; const a = compraEstimadaSemana(); const hoy1 = hoyISO(), lun1 = lunesISO(FECHA);
  T = t2; const b = compraEstimadaSemana(); const hoy2 = hoyISO(), lun2 = lunesISO(FECHA);
  COMPRA_MEMO = null; const c = compraEstimadaSemana();
  const J = JSON.stringify; out[nm] = {hoy1, hoy2, lun1, lun2, a, b, c, cambia: J(a)!==J(c), vieja: J(b)!==J(c)}; };
const m30 = at("2027-03-30", "23:59:59"), m31 = at("2027-03-31", "00:00:01");
caso("medianoche", m30, m31, [pag("2027-03-30")]);
caso("medianocheVenceHoy", m30, m31, [pag("2027-03-30")], [{id:"qa24-L91", nombre:"Arroz QA24 lote", alim:AR, cantidad:1000, unidad:"g", fecha:"2027-03-29", compra:"2027-03-29", verificado:true, lugar:"despensa", vence:"2027-03-30"}]);
caso("medianochePromoHastaHoy", m30, m31, [pag("2027-03-30"), {id:"qa24-p91b", alim:AR, tienda:"Jumbo", tipo:"ref", precio:5000, cant:5, unidad:"kg", fecha:"2027-03-30", oferta:true, hasta:"2027-03-30"}]);
caso("medianochePrecio60", m30, m31, [pag("2027-01-29")]);   // 60 días antes del 30 de marzo: cumple 61 en el 31
caso("cruceDeMes", at("2027-03-31", "12:00:00"), at("2027-04-01", "12:00:00"), [pag("2027-03-31")]);
caso("cruceDeMesPromo", at("2027-03-31", "12:00:00"), at("2027-04-01", "12:00:00"), [pag("2027-03-31"), {id:"qa24-p91b", alim:AR, tienda:"Jumbo", tipo:"ref", precio:5000, cant:5, unidad:"kg", fecha:"2027-03-31", oferta:true, hasta:"2027-03-31"}]);
caso("cruceDeMesVence", at("2027-03-31", "12:00:00"), at("2027-04-01", "12:00:00"), [pag("2027-03-31")], [{id:"qa24-L92", nombre:"Arroz QA24 lote", alim:AR, cantidad:1000, unidad:"g", fecha:"2027-03-29", compra:"2027-03-29", verificado:true, lugar:"despensa", vence:"2027-03-31"}]);
caso("relojAtras", at("2027-04-01", "12:00:00"), at("2027-03-31", "12:00:00"), [pag("2027-03-31"), {id:"qa24-p91b", alim:AR, tienda:"Jumbo", tipo:"ref", precio:5000, cant:5, unidad:"kg", fecha:"2027-03-31", oferta:true, hasta:"2027-03-31"}]);
caso("relojAtrasPrecio60", at("2027-04-01", "12:00:00"), at("2027-03-31", "12:00:00"), [pag("2027-01-31")]);
caso("semanaElegidaHoySale", at("2027-03-28", "23:59:59"), at("2027-03-29", "00:00:01"), [pag("2027-03-28")], null, "2027-03-24");
caso("semanaElegidaPrecio60", at("2027-03-28", "23:59:59"), at("2027-03-29", "00:00:01"), [pag("2027-01-27")], null, "2027-03-24");
S.plan = {}; FECHA_ELEGIDA = null; guardar("plan"); Date.now = RD; COMPRA_MEMO = null;
out.resumen = {escenarios: Object.keys(out).length, cambian: Object.entries(out).filter(([k,v])=>v.cambia).map(([k])=>k), viejas: Object.entries(out).filter(([k,v])=>v.vieja).map(([k])=>k)};
return out;
