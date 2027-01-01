"""QA fase 2 (docs/QA_FASE_2.md): regresión de los arreglos verificados.

Pruebas rápidas: extraen funciones del HTML y las corren en Node (sin navegador). La simulación completa de los
perfiles A–O es qa/fase2/perfiles_fase2.mjs (Chromium, varios minutos; resultados en qa/fase2/resultados_perfiles.json).

Auditoría 12 (R23-AUD-11): las que solo BUSCAN TEXTO en el HTML (``assert "…" in html``, p. ej.
test_campo_presupuesto_valida_negativos_y_personas, test_fijada_que_choca_con_alergia_no_se_respeta,
test_modo_seguro_no_deja_dias_muy_chicos_y_sin_presupuesto_no_es_exceso, test_sobras_en_casa_no_rompen_armar_semana y parte de
test_precio_desconocido_no_se_muestra_como_cero) son GUARDAS ESTRUCTURALES: avisan si alguien borra o renombra el arreglo, pero NO
prueban su comportamiento por sí solas y no cuentan como evidencia funcional de ningún hallazgo. La prueba funcional de esos
comportamientos está en el navegador (qa/fase3/ronda*.mjs y qa/fase3/r14/*.mjs). Se conservan sin cambios.
"""
import json
import shutil
import subprocess
from pathlib import Path

import pytest

RAIZ = Path(__file__).resolve().parents[1]
HTML = RAIZ / "app" / "Mi alimentacion v1.4.html"
NODE = shutil.which("node")


def _linea(html, inicio):
    return next(l for l in html.splitlines() if l.startswith(inicio))


def _bloque(html, inicio, fin):
    i = html.index(inicio)
    return html[i:html.index(fin, i)]


def _node(js):
    return json.loads(subprocess.run([NODE, "-e", js], check=True, capture_output=True, text=True).stdout)


@pytest.mark.skipif(NODE is None, reason="node no instalado")
def test_presupuesto_escrito_a_la_chilena():
    """"40.000" es cuarenta mil pesos (no $40); un decimal real se respeta; negativo sigue negativo (se rechaza en la UI)."""
    html = HTML.read_text(encoding="utf-8")
    js = _linea(html, "const n = v =>") + "\n" + _linea(html, "const montoCLP =") + """
console.log(JSON.stringify(["40.000", "$40.000", "40000", "1.250.000", "-5.000", "-5000", "500", "", "abc", "12,5"].map(montoCLP)));"""
    assert _node(js) == [40000, 40000, 40000, 1250000, -5000, -5000, 500, 0, 0, 12.5]


@pytest.mark.skipif(NODE is None, reason="node no instalado")
def test_campo_presupuesto_valida_negativos_y_personas():
    """El campo de Mi perfil no guarda un presupuesto negativo ni 0 personas; avisa con un mensaje claro."""
    html = HTML.read_text(encoding="utf-8")
    h = _bloque(html, 'on("[data-prefs]","change", e=>{', 'on("[data-prefs-texto]"')
    assert "x < 0" in h and 'k==="personas"' in h and "no puede ser negativo" in h
    # QA fase 3 (F01): el presupuesto ya no usa n()/montoCLP sino el validador único leeMontoUI → F3.leeCLP
    # (negativo, NaN, Infinity y decimales se rechazan; ver tests/test_qa_fase3.py)
    assert "leeMontoUI(v)" in h and "Si quisiste escribir" in h
    assert "no puede ser negativo" in html[html.index("const MSG_MONTO"):html.index("function leeMontoUI")]


@pytest.mark.skipif(NODE is None, reason="node no instalado")
def test_vencido_no_cuenta_como_disponible():
    """Lo vencido sigue listado en la despensa, pero no cuenta para la lista de compras ni se descuenta al cocinar."""
    html = HTML.read_text(encoding="utf-8")
    # QA fase 3 · 3.ª ronda: la aptitud de un lote sale del motor F3 (F3.loteApto) y solo cuenta lo verificado
    fns = [_bloque(html, "/* FASE3-MOTOR-INICIO", "/* FASE3-MOTOR-FIN */"), "let FECHA = \"2026-12-21\";",
           _linea(html, "const n = v =>"), _bloque(html, "function gramosDespensa(x){", "// HUEVOS-INICIO"),
           # QA fase 3 · 7.ª ronda (R6-18): la firma pasó a descuentaReceta(rec, factor, fecha) (fecha efectiva de uso;
           # sin fecha = hoy); solo cambia el texto que se extrae, las aserciones son las mismas
           _bloque(html, "function descuentaReceta(rec, factor, fecha, delPlan){", "/* §25 elegir"),   # 14.ª ronda: 4.º parámetro (consumo del plan)
           # auditoría 13 (R24-NEW-12): descuentaReceta valida las porciones con porcionesReceta (de la app); mismas aserciones
           html[html.index("const PORC_MAX = 1000;"):html.index("function calculaReceta(")],
           _bloque(html, "function diasHasta(iso){", "function etiquetaVence("),
           # QA fase 3 · 6.ª ronda (R5-08/R5-11): el consumo se anota como evento del lote (registraConsumo) y el lote
           # agotado se conserva; se agregan esas funciones de la app (mismas aserciones de antes)
           # 7.ª ronda (R6-24): uid ocupa dos líneas (crypto + contador UID_N): se extrae el bloque completo
           _bloque(html, "let UID_N = 0;", "\nconst n = v =>"), _bloque(html, "function hashTxt(t){", "\n  return (h2>>>0)") + "\n  return (h2>>>0).toString(36) + (h1>>>0).toString(36); }",
           _bloque(html, "const agotadoLote = x =>", "/* Cocinar descuenta")]
    js = "\n".join(fns) + """
const hoyISO = () => "2026-12-21";
const alimento = id => ({id, nombre:"Arroz"});
let S = {despensa: [{id:"v", alim:"arroz", cantidad:1000, unidad:"g", vence:"2026-12-20", verificado:true},
                    {id:"b", alim:"arroz", cantidad:300, unidad:"g", vence:"2026-12-23", verificado:true},
                    {id:"s", alim:"leche", cantidad:1, unidad:"l", vence:null, verificado:true}]};
const t = tengoEnCasa("arroz"), leche = tengoEnCasa("leche");
descuentaReceta({ing:[{alim:"arroz", g:100}]}, 1);
console.log(JSON.stringify({t, leche, vencidoIntacto: S.despensa.find(x=>x.id==="v").cantidad, bueno: S.despensa.find(x=>x.id==="b").cantidad,
  porVencer: despensaPorVencer(3).map(x=>x.id)}));"""
    r = _node(js)
    assert r["t"] == {"hay": True, "g": 300}          # solo el que no venció
    assert r["leche"]["g"] == 1000
    assert r["vencidoIntacto"] == 1000 and r["bueno"] == 200
    assert r["porVencer"] == ["b"]                     # lo vencido no es "por vencer": va aparte


def test_fijada_que_choca_con_alergia_no_se_respeta():
    """Una comida fijada (📌) se respeta, salvo que choque con una alergia (restricción obligatoria); el resumen lo avisa."""
    html = HTML.read_text(encoding="utf-8")
    p = _bloque(html, "function planificaSemanaBase(modo, evita, opc = {}){", "// espacios a decidir")
    # QA fase 3 (auditoría): toda restricción ESTRICTA (alergia, dieta estricta, exclusión) manda sobre fijadas y sobras
    assert "const cc = compatibilidad(receta(s.rec));" in p and "if(cc.estricta)" in p and "fijosQuitados.push" in p
    c = _bloque(html, "function compatibilidad(rec, busca = alimento){", "function porcionesHogar(")
    assert "return {ok: !motivos.length, motivos, alergia, estricta" in c
    assert "choca" in _bloque(html, "function textoResumenPlan(u){", "/* §67 Vista")


def test_modo_seguro_no_deja_dias_muy_chicos_y_sin_presupuesto_no_es_exceso():
    """ACTUALIZADA en QA fase 3 (el mandato de fase 3 prohíbe «un piso universal de kcal» y pide 0 ≠ ilimitado):
    - modo seguro: SIN el piso REF_GENERAL de 2.000 kcal; porciones generales (factor 1) y solo se evita un plato
      mucho más chico que la porción típica del recetario para esa comida (refFranja);
    - «sin límite» solo si la persona lo elige (maximo null); 0 es un máximo real (sin dinero nuevo)."""
    html = HTML.read_text(encoding="utf-8")
    p = _bloque(html, "function planificaSemanaBase(modo, evita, opc = {}){", "function recetasDelDia(d)")
    assert "REF_GENERAL" not in p and "const factorDia = kcal => seg ? 1 :" in p and "0.7*refFranja[f]" in p
    t = _bloque(html, "function textoResumenPlan(u){", "/* §67 Vista")
    # auditoría 11 (R22-AUD-05): la tarjeta toma el estado del máximo de AHORA (maxSemanaUI), no el guardado en el resumen (un resumen
    # sin «maximo», de una versión anterior, decía «sin límite» con el presupuesto sin configurar). La regla es la misma: «sin límite»
    # solo si la persona lo eligió; 0 es un máximo real («cero»); sin configurar es otro estado («sin_dato»), ni $0 ni sin límite.
    assert "const sinMax = u.maximo==null || u.sinLimite===true;" not in t
    assert 'const muR = maxSemanaUI(), sinMax = muR.estado==="sin_limite";' in t and "sin presupuesto" not in t
    ui = _bloque(html, "const maxSemanaUI = lunes =>", "const textoDeMaximo")
    assert 'if(i.origen==="sin_limite") return {estado:"sin_limite"' in ui and 'i.monto===0 ? "cero" : "monto"' in ui
    assert "quedan chicas para alguien en crecimiento" not in t and "avisoEstadoPlan(ef)" in t and "profesional de salud" in t


@pytest.mark.skipif(NODE is None, reason="node no instalado")
def test_sobras_en_casa_no_rompen_armar_semana():
    """Con una sobra en la despensa, «Armar mi semana» fallaba (RangeError): conSobras pasaba un Date a colocaSobras."""
    html = HTML.read_text(encoding="utf-8")
    con = _bloque(html, "function conSobras(fn){", "\n}")
    assert "lunesISO(FECHA)" in con and "lunesDe(FECHA)" not in con
    js = "\n".join([_linea(html, "const n = v =>"), _linea(html, "function fechaMenos("), _linea(html, "function lunesISO("),
                    _bloque(html, "// SOBRAS-INICIO", "// SOBRAS-FIN")]) + """
const plan = {}; const u = colocaSobras(plan, [{id:"s1", rec:"porotos", porciones:2, vence:"2026-12-25"}], ["Almuerzo","Cena"], 2, lunesISO("2026-12-23"), 1);
console.log(JSON.stringify({lunes: lunesISO("2026-12-23"), puestos: Object.keys(plan)}));"""
    r = _node(js)
    assert r["lunes"] == "2026-12-21" and r["puestos"] == ["2|Almuerzo", "3|Almuerzo"]   # una porción por día, antes de que venza


@pytest.mark.skipif(NODE is None, reason="node no instalado")
def test_precio_desconocido_no_se_muestra_como_cero():
    """Un costo con precios faltantes se muestra «≥ $X» o «sin precio», nunca $0 exacto; lo ya comprado no se vuelve a pagar."""
    html = HTML.read_text(encoding="utf-8")
    js = "\n".join([_linea(html, "const r0 ="), _linea(html, "const clp ="), _linea(html, "const clpMin =")]) + """
console.log(JSON.stringify([clpMin(0, 1), clpMin(1500, 2), clpMin(1500, 0), clpMin(0, 0)]));"""
    assert _node(js) == ["sin precio", "≥ $1.500", "$1.500", "$0"]
    a = _bloque(html, "function anotaCaja(u){", "function textoResumenPlan(u){")
    # 12.ª ronda (R11-01): «lo ya comprado no se vuelve a pagar» ya no se logra vaciando los marcados un momento y tomando el
    # total de la lista (otra cifra para lo mismo): anotaCaja usa el contrato único cotizaPlan, cuyo desembolso es lo
    # PENDIENTE de la lista (lo marcado como comprado no se cobra otra vez). Lo comprueban por comportamiento FIN-R12 (A10)
    # y SIM-R12 (r5: desembolso = pendiente de la lista en 22 perfiles).
    assert "cotizaPlan(S.plan)" in a and "u.compra = c.desembolso" in a
    c = _bloque(html, "function cotizaPlan(plan){", "function anotaCaja(u){")
    assert "out.desembolso = Math.round(l.pendiente)" in c
