"""QA fase 2 (docs/QA_FASE_2.md): regresión de los arreglos verificados.

Pruebas rápidas: extraen funciones del HTML y las corren en Node (sin navegador). La simulación completa de los
perfiles A–O es qa/fase2/perfiles_fase2.mjs (Chromium, varios minutos; resultados en qa/fase2/resultados_perfiles.json).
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
    assert "montoCLP(v)" in h and "Si quisiste escribir" in h


@pytest.mark.skipif(NODE is None, reason="node no instalado")
def test_vencido_no_cuenta_como_disponible():
    """Lo vencido sigue listado en la despensa, pero no cuenta para la lista de compras ni se descuenta al cocinar."""
    html = HTML.read_text(encoding="utf-8")
    fns = [_linea(html, "const n = v =>"), _bloque(html, "function gramosDespensa(x){", "// HUEVOS-INICIO"),
           _bloque(html, "function descuentaReceta(rec, factor){", "/* §25 elegir"),
           _bloque(html, "function diasHasta(iso){", "function etiquetaVence(")]
    js = "\n".join(fns) + """
const hoyISO = () => "2026-12-21";
const alimento = id => ({id, nombre:"Arroz"});
let S = {despensa: [{id:"v", alim:"arroz", cantidad:1000, unidad:"g", vence:"2026-12-20"},
                    {id:"b", alim:"arroz", cantidad:300, unidad:"g", vence:"2026-12-23"},
                    {id:"s", alim:"leche", cantidad:1, unidad:"l", vence:null}]};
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
    p = _bloque(html, "function planificaSemana(modo, evita){", "// espacios a decidir")
    assert "compatibilidad(receta(s.rec)).alergia" in p and "fijosQuitados.push" in p
    c = _bloque(html, "function compatibilidad(rec, busca = alimento){", "function porcionesHogar(")
    assert "return {ok: !motivos.length, motivos, alergia};" in c
    assert "choca" in _bloque(html, "function textoResumenPlan(u){", "/* §67 Vista")


def test_modo_seguro_no_deja_dias_muy_chicos_y_sin_presupuesto_no_es_exceso():
    """Menores: referencia GENERAL de 2.000 kcal (no personal) para no dejar días muy chicos; nunca achica porciones.
    Sin presupuesto (0) el resumen no dice «sobre el máximo»."""
    html = HTML.read_text(encoding="utf-8")
    p = _bloque(html, "function planificaSemana(modo, evita){", "function recetasDelDia(d)")
    assert "const REF_GENERAL = 2000;" in p and "Math.max(1, Math.round(REF_GENERAL/kcal*4)/4)" in p
    t = _bloque(html, "function textoResumenPlan(u){", "/* §67 Vista")
    assert "const sinMax = !(u.maximo > 0);" in t and "sin presupuesto" in t and "quedan chicas para alguien en crecimiento" in t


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
    assert "S.compras.marcados = []" in a and "finally{ if(marc.length) S.compras.marcados = marc; }" in a
