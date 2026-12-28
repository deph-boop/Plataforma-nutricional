// Auditoría 6 · BLOQUE G (R18-AUD-20) — la misma restricción se ve igual en todas las pantallas y los textos que salen del hogar
// no revelan datos de sus integrantes.
//  G1  hogar con una integrante cuya restricción se escribió como «Alergia al kiwi (y frutilla)» (bloque A) y una receta con
//      frutilla en la semana: Semana, Inicio, Mes (semana actual), Recetas y el informe «Diario y semanal» la marcan; ninguna la
//      presenta como apta. Control: la misma receta sin la restricción no se marca en ninguna.
//  G2  «Compartir receta»: lleva el aviso genérico (revisar ingredientes y etiquetas según quien la coma) y NO dice el nombre de la
//      integrante ni su restricción; «Compartir lista» tampoco los dice.
// Datos SINTÉTICOS.
export default h => {
  const {abre, paso, cierra} = h;
  const PREP = String.raw`
  window.__g6 = (conRestriccion) => { __adulto(); S.prefs.alergias = []; S.prefs.estilo = ""; S.prefs.disgustos = [];
    S.prefs.miembros = [{id:"qa6g-m", nombre:"QA6G-Josefa", edad:34, sexo:"F", peso:60, alergias: conRestriccion ? ["Alergia al kiwi (y frutilla)"] : []}]; sincronizaHogar();
    S.prefs.franjas = ["Desayuno","Almuerzo","Once","Cena"];
    S.alimentos = S.alimentos.filter(a=>!/^qa6g-/.test(a.id)).concat({id:"qa6g-fr", nombre:"Frutilla", cat:"Frutas", kcal:32, prot:0.7, carb:7.7, gras:0.3, fib:2}, {id:"qa6g-ar", nombre:"Arroz QA6G", cat:"Cereales", kcal:360, prot:7, carb:79, gras:0.6, fib:1.3});
    S.recetas = S.recetas.filter(r=>!/^qa6g-/.test(r.id)).concat({id:"qa6g-r", nombre:"Postre QA6G de frutillas", porciones:1, ing:[{alim:"qa6g-fr", g:150}], pasos:["Lavar y servir."], franja:["Almuerzo"]}, {id:"qa6g-r2", nombre:"Arroz QA6G graneado", porciones:1, ing:[{alim:"qa6g-ar", g:80}], pasos:["Cocer."], franja:["Cena"]});
    const d = (new Date(FECHA+"T12:00:00").getDay()+6)%7; S.plan = {[d + "|Almuerzo"]: {rec:"qa6g-r", porciones:1}, [d + "|Cena"]: {rec:"qa6g-r2", porciones:1}}; guardar("perfil","prefs","alimentos","recetas","plan"); COMPRA_MEMO = null; if(typeof SEG_MEMO!=="undefined") SEG_MEMO.clear();
    const div = h => { const x = document.createElement("div"); x.innerHTML = h; return x; };
    const sem = div(vistaSemana()), ini = div(vistaInicio()), mes = div(vistaCalLarga(4)), rec = div(vistaRecetas());
    const tarjetaRec = [...rec.querySelectorAll("*")].find(e=>e.textContent.includes("Postre QA6G") && e.querySelector && /no cumple|⚠|no apta|no es compatible/i.test(e.textContent) && e.textContent.length < 600);
    const ds = textoDiarioSemanal(diaDS(d), DIAS.map((_,i)=>diaDS(i)), metas(), null);
    return {semana: !!sem.querySelector('[data-choca="qa6g-r"]'), inicio: !!ini.querySelector('[data-choca="qa6g-r"]'), mes: n(mes.querySelector('[data-cal-semana="0"]') && mes.querySelector('[data-cal-semana="0"]').dataset.calBloqueadas) > 0,
      recetas: !!tarjetaRec, diario: /Postre QA6G de frutillas ⚠ NO CUMPLE/.test(ds), aptoEnAlguna: [sem, ini, mes].some(x=>/\bapto\b|\bapta\b/i.test(x.textContent.replace(/no (?:es )?apt[oa]/gi, "")))}; };
  window.__g6txt = () => { LISTA_ULT = null; try{ vistaCompras(); }catch(e){} const t = textoReceta(receta("qa6g-r")), l = textoLista() || "";
    return {aviso: /revisa los ingredientes y las etiquetas seg[uú]n las alergias y restricciones de quien la vaya a comer/.test(t), receta: t,
      fugaReceta: /QA6G-Josefa|kiwi|alergia al/i.test(t.replace(/según las alergias y restricciones/i, "")), fugaLista: /QA6G-Josefa|kiwi/i.test(l), listaConArroz: /Arroz QA6G/.test(l), lista: l.slice(0, 300)}; };
  `;
  const corre = (pag, fn) => pag.evaluate(async ([P, f])=>{ (0,eval)(P); return await (0,eval)("(" + f + ")")(); }, [PREP, fn]);
  return {
  async "AUD6G-R14"(nav, base){
    const E = await abre(nav, base); const {pag} = E; const cs = [];
    const caso = async (nombre, fn, f) => paso(cs, nombre, async ()=>{ const r = await corre(pag, fn); return {ok: !!f(r), det: r}; });
    try{
    await caso("AUD6G.G1 «Alergia al kiwi (y frutilla)» de una integrante: la receta con frutilla queda marcada en Semana, Inicio, Mes, Recetas y en el informe «Diario y semanal»; ninguna pantalla la llama apta",
      `()=>__g6(true)`, r=>r.semana && r.inicio && r.mes && r.recetas && r.diario && !r.aptoEnAlguna);
    await caso("AUD6G.G1b control: sin esa restricción, la misma receta no se marca en ninguna de esas pantallas",
      `()=>__g6(false)`, r=>!r.semana && !r.inicio && !r.mes && !r.recetas && !r.diario);
    await caso("AUD6G.G2 «Compartir receta» lleva el aviso genérico y no revela el nombre de la integrante ni su restricción; «Compartir lista» (con productos: no vacía) tampoco",
      `()=>{ __g6(true); return __g6txt(); }`, r=>r.aviso && !r.fugaReceta && r.listaConArroz && !r.fugaLista);
    } finally { await cierra(E); }
    return {checks: cs};
  }};
};
