// M111b / M111d (VER_PUB) y M94b (la cuenta en la firma de seguridad de Explorar): rutas que pide el mandato 13 (R24-AUD-12).
// Cada paso compara la memoria de Explorar (infoExp) con el cálculo SIN memoria (infoExpDirecto) en las mismas recetas, con la memoria
// CALIENTE (se lee antes de cada cambio; no se vacía a mano). «vieja» = la memoria devuelve algo distinto del cálculo directo.
// En el HTML final debe ser 0 en todos los pasos; si un mutante da algo distinto de 0, no es equivalente en esa ruta.
await new Promise(res => cargaCatalogo(res));
const J = JSON.stringify, out = {pasos: []};
const cat0 = CATALOGO, rec0 = RECETARIO;
const c1 = cat0[0], c2 = cat0[1];
const mk = (id, ref, g, pasos) => ({id, nombre: "Receta QA24 " + id, porciones: 1, ing: [{ref, g}], pasos: pasos || ["Cocer."]});
const lista = () => (RECETARIO && RECETARIO.recetas) || [];
const compara = (paso) => { const rs = lista(); let viejas = 0; const ej = [];
  for(const r of rs){ const a = J(infoExp(r)), b = J(infoExpDirecto(r)); if(a!==b){ viejas++; if(ej.length < 2) ej.push({id: r.id, memoria: a.slice(0, 160), directo: b.slice(0, 160)}); } }
  out.pasos.push({paso, recetas: rs.length, viejas, ej}); };
const calienta = () => { for(const r of lista()) infoExp(r); };
__adulto(); S.prefs.alergias = []; S.prefs.miembros = []; if(typeof sincronizaHogar==="function") sincronizaHogar(); guardar("prefs");
// 1) hidratación: primer recetario
ponRecetario({recetas: [mk("qa24-x1", c1.i, 100), mk("qa24-x2", c2.i, 50)]}); calienta(); compara("hidratacion");
// 2) reemplazo con el MISMO largo y los mismos ids (otro contenido: otra cantidad y otro ingrediente)
ponRecetario({recetas: [mk("qa24-x1", c2.i, 300), mk("qa24-x2", c1.i, 10)]}); compara("reemplazoMismoLargo");
// 3) el mismo objeto otra vez (congelado): nada cambia
calienta(); ponRecetario(RECETARIO); compara("mismoObjeto");
// 4) catálogo nuevo: mismo largo, el primer alimento con otras calorías y otro nombre (un alérgeno)
calienta(); const cm = cat0.map((x, k) => k===0 ? Object.assign({}, x, {n: "Leche entera QA24", k: (x.k||0) + 123, c: "Lácteos"}) : x);
ponCatalogo(cm); compara("catalogoMismoLargo");
// 5) memoria caliente y alergia nueva (misma cuenta)
calienta(); S.prefs.alergias = ["leche"]; guardar("prefs"); compara("alergiaNueva");
// 6) importación: recetas y preferencias de un respaldo (se aplican como al importar: objetos nuevos)
calienta(); S.prefs = Object.assign({}, S.prefs, {alergias: []}); S.recetas = (S.recetas||[]).slice(); guardar("prefs", "recetas"); compara("importacion");
// 7) actualización del service worker: el recetario llega de nuevo (otro objeto, mismo contenido que el anterior)
calienta(); ponRecetario(JSON.parse(J({recetas: lista()}))); compara("actualizacionSW");
// 8) otra cuenta (M94b): A con alergia a leche, se calienta; cambio a B sin alergias; vuelta a A
const A = DUENO; S.prefs.alergias = ["leche"]; guardar("prefs"); calienta(); const segA = lista().map(r=>infoExp(r).compat && infoExp(r).compat.estado);
cambiaDueno("qa24-otra-cuenta"); S.prefs.alergias = []; guardar("prefs"); compara("otraCuenta");
// 9) cambio de cuenta con el recálculo a medias: se calcula la primera receta, se cambia de cuenta y se sigue
const rs = lista(); infoExp(rs[0]); cambiaDueno(A); compara("retornoRecalculoInterrumpido");
out.segA = segA; out.segAVuelta = lista().map(r=>infoExp(r).compat && infoExp(r).compat.estado);
// 10) sin conexión: el estado del catálogo de supermercados pasa a «error» (no se pudo cargar)
calienta(); const sw0 = SW_ESTADO; SW_ESTADO = "error"; compara("sinConexion"); SW_ESTADO = sw0;
// restaurar
ponCatalogo(cat0); if(rec0) ponRecetario(rec0); else RECETARIO = null; S.prefs.alergias = []; guardar("prefs");
out.resumen = {pasos: out.pasos.length, conViejas: out.pasos.filter(p=>p.viejas).map(p=>p.paso + ":" + p.viejas)};
return out;
