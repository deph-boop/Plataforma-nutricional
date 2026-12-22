"""Etapa 1 del prompt maestro complementario (docs/ETAPA_1_CALENDARIO.md): calendario civil, plan por fecha, panel del
día (3 círculos, Planificado/Consumido), presupuesto del día y caso práctico (§8).

- Pruebas rápidas en Node: extraen funciones puras del HTML.
- Prueba de punta a punta: qa/etapa1/etapa1.mjs en Chromium (reloj fijo 2027-01-04, ~40 s); su resultado completo
  queda en qa/etapa1/resultado.json cuando se corre a mano.
"""
import json
import shutil
import subprocess
import tempfile
from pathlib import Path

import pytest

RAIZ = Path(__file__).resolve().parents[1]
HTML = RAIZ / "app" / "Mi alimentacion v1.4.html"
NODE = shutil.which("node")


def _bloque(html, inicio, fin):
    i = html.index(inicio)
    return html[i:html.index(fin, i)]


def _playwright():
    if NODE is None:
        return False
    return subprocess.run([NODE, "-e", "require('playwright')"], capture_output=True, text=True, cwd=RAIZ).returncode == 0


@pytest.mark.skipif(NODE is None, reason="node no instalado")
def test_plan_por_fecha_archiva_y_carga_semanas():
    html = HTML.read_text(encoding="utf-8")
    motor = _bloque(html, "/* FASE3-MOTOR-INICIO", "/* FASE3-MOTOR-FIN */")
    cal = _bloque(html, "/* CALENDARIO-INICIO", "const MESES_C")
    js = motor + """
let hoy = "2027-01-06"; const hoyISO = () => hoy; let guardados = []; const n = v => Number(v)||0;
function guardar(...c){ guardados.push(c.join(",")); if(c.includes("plan") && !SIN_ARCHIVO) archivaPlan(); }   // como la app
const S = {prefs:{}, plan:{"0|Almuerzo":{rec:"a", porciones:1}, "6|Cena":{rec:"b", porciones:2, fijo:true}}};
const store = {}; globalThis.localStorage = {getItem:k=>store[k]??null, setItem:(k,v)=>{ store[k] = String(v); }};
""" + cal + """
migraPlanFechas();
const r1 = {lunes:S.prefs.planLunes, pf:Object.keys(planFechas()).sort()};
cargaSemana("2027-01-25"); const vacia = Object.keys(S.plan).length;
S.plan["6|Almuerzo"] = {rec:"c", porciones:1}; guardar("plan");
cargaSemana("2027-01-04"); const vuelta = JSON.stringify(S.plan);
const r2 = {vacia, vuelta, del31: (x=>x && sinT(x))(planDeFecha("2027-01-31","Almuerzo")), del4: planDeFecha("2027-01-04","Almuerzo")};
const t1 = JSON.stringify([S.plan, S.prefs]); migraPlanFechas(); const idem = t1===JSON.stringify([S.plan, S.prefs]);
// cambio de semana real: el lunes 11 la semana del 4 queda guardada con fecha; la del 11 (sin plan) sigue la plantilla
hoy = "2027-01-11"; const pf = planFechas(); migraPlanFechas();
const r3 = {lunes:S.prefs.planLunes, copia:S.prefs.planCopiaDe, guardada4: !!pf["2027-01-04|Almuerzo"], n:Object.keys(S.plan).length};
const rev = revierteMigracionPlan();
const plantilla = S.prefs.planPlantilla;
console.log(JSON.stringify({r1, r2, idem, r3, rev, trasRev: JSON.stringify(S.plan), pfTras: S.prefs.planFechas===undefined, plantilla,
  guardadoAparte: Object.keys(S.prefs.planFechasRevertido.planFechas).sort()}));"""
    r = json.loads(subprocess.run([NODE, "-e", js], check=True, capture_output=True, text=True).stdout)
    # miércoles 6: el lunes 4 ya pasó → NO se fecha (auditoría E1); queda solo en la plantilla
    assert r["r1"] == {"lunes": "2027-01-04", "pf": ["2027-01-10|Cena"]}
    assert r["plantilla"] == {"0|Almuerzo": {"rec": "a", "porciones": 1}, "6|Cena": {"rec": "b", "porciones": 2, "fijo": True}}
    assert r["r2"]["vacia"] == 0 and r["r2"]["del31"] == {"rec": "c", "porciones": 1}
    assert r["r2"]["del4"] is None and '"6|Cena"' in r["r2"]["vuelta"]
    assert r["idem"] is True
    assert r["r3"] == {"lunes": "2027-01-11", "copia": "2027-01-04", "guardada4": False, "n": 1}
    # revertir: vuelve el plan original y lo editado después (31/01) queda guardado aparte, no se pierde
    assert r["rev"]["ok"] is True and r["rev"]["posteriores"] >= 1 and r["pfTras"] is True
    assert "2027-01-31|Almuerzo" in r["guardadoAparte"]
    assert json.loads(r["trasRev"]) == {"0|Almuerzo": {"rec": "a", "porciones": 1}, "6|Cena": {"rec": "b", "porciones": 2, "fijo": True}}


@pytest.mark.skipif(NODE is None, reason="node no instalado")
def test_torta_de_macros_y_titulos():
    html = HTML.read_text(encoding="utf-8")
    fn = _bloque(html, "function repartoMacros(nut){", "function tortaSVG(")
    js = fn + """
console.log(JSON.stringify([repartoMacros({prot:198.7, carb:294.2, gras:77.2}), repartoMacros({prot:0, carb:0, gras:0}),
  repartoMacros({prot:10, carb:0, gras:0})]));"""
    r = json.loads(subprocess.run([NODE, "-e", js], check=True, capture_output=True, text=True).stdout)
    assert (r[0]["p"], r[0]["c"], r[0]["g"]) == (30, 44, 26)          # caso práctico §8
    assert r[1] is None                                                 # sin datos: no se inventa un reparto
    assert (r[2]["p"], r[2]["c"], r[2]["g"]) == (100, 0, 0)


def test_panel_distingue_tres_costos_y_no_usa_cero_por_desconocido():
    html = HTML.read_text(encoding="utf-8")
    p = _bloque(html, "function presupuestoDia(", "/* --- acciones del calendario")
    # guarda rápida de rótulos; los VALORES se comprueban en qa/etapa1/etapa1.mjs (e1_p1_costos_separados, panel_dia_y_presupuesto)
    for txt in ("Costo de referencia", "Costo proporcional con tus precios", "Sale de tu despensa (ya pagado)", "Por comprar para este día",
                "Pagado este día", "Proyección de la semana", "no se puede comparar: faltan precios", "cada compra se cuenta una sola vez"):
        assert txt in p, txt
    c = _bloque(html, "function costosReceta(", "const HORA_FRANJA")
    assert "faltaRef++" in c and "faltaReal++" in c                     # precio desconocido se cuenta, no vale $0


@pytest.mark.skipif(not _playwright(), reason="Playwright/Chromium no disponible")
def test_etapa1_de_punta_a_punta():
    with tempfile.TemporaryDirectory() as d:
        salida = Path(d) / "etapa1.json"
        r = subprocess.run([NODE, str(RAIZ / "qa" / "etapa1" / "etapa1.mjs"), f"--salida={salida}"],
                           capture_output=True, text=True, timeout=600, cwd=RAIZ)
        assert r.returncode == 0, r.stderr[-2000:]
        res = json.loads(salida.read_text(encoding="utf-8"))
    # FAIL = alguna comprobación falsa. BLOCKED/NOT_RUN (Safari, VoiceOver, servidor real) no aprueban ni fallan.
    malas = {p["id"]: [c["nombre"] for c in p["checks"] if c["ok"] is False] for p in res["pruebas"] if p["status"] == "FAIL"}
    assert not malas, malas
    caso = next(p for p in res["pruebas"] if p["id"] == "caso_practico_seccion_8")["actual"]["comparacion"]
    assert caso["kcal"][0] == 2648 and caso["costo"][0] == 5843       # verificado contra el repositorio vigente
