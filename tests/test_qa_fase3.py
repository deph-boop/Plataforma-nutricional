"""QA fase 3 (docs/QA_FASE_3.md): regresión de los arreglos P0 (dinero, fechas civiles, perfiles protegidos, estados).

Pruebas rápidas: extraen el bloque FASE3-MOTOR del HTML (funciones puras) y lo corren en Node, sin navegador.
La matriz completa de 34 casos en Chromium (reloj fijo, snapshot de precios) es qa/fase3/matriz.mjs; su último
resultado queda en qa/fase3/resultado_matriz.json.
"""
import json
import shutil
import subprocess
from pathlib import Path

import pytest

RAIZ = Path(__file__).resolve().parents[1]
HTML = RAIZ / "app" / "Mi alimentacion v1.4.html"
NODE = shutil.which("node")
MATRIZ = RAIZ / "tests" / "fixtures" / "qa_fase3_matriz.json"

pytestmark = pytest.mark.skipif(NODE is None, reason="node no instalado")


def _bloque(html, inicio, fin):
    i = html.index(inicio)
    return html[i:html.index(fin, i)]


def _f3(expr):
    """Evalúa `expr` (JS) con el motor F3 cargado y devuelve el JSON."""
    html = HTML.read_text(encoding="utf-8")
    motor = _bloque(html, "/* FASE3-MOTOR-INICIO", "/* FASE3-MOTOR-FIN */")
    js = motor + f"\nconsole.log(JSON.stringify(({expr})));"
    return json.loads(subprocess.run([NODE, "-e", js], check=True, capture_output=True, text=True).stdout)


def test_f01_monto_clp_valido_e_invalido():
    r = _f3('["40.000", "$ 40.000", "40000", "0", "-1", "NaN", "Infinity", "40.00", "1,5", "", "abc"].map(F3.leeCLP)')
    ok = [(x.get("ok"), x.get("valor")) for x in r]
    assert ok[:4] == [(True, 40000), (True, 40000), (True, 40000), (True, 0)]       # 0 es un máximo real
    assert all(not x["ok"] for x in r[4:])                                          # negativo, NaN, ∞, decimales, vacío
    assert _f3("F3.leeCLP(null)")["sinLimite"] is True                              # solo null = «Sin límite»


def test_f02_envases_enteros_desembolso_vs_consumido():
    r = _f3("F3.compraConStock({precio:1800, gEnvase:1000, stockG:0, demandas:[300]})")
    assert (r["desembolso"], r["consumido"], r["stock"]) == (1800, 540, 700)
    r2 = _f3("F3.compraConStock({precio:1800, gEnvase:1000, stockG:700, demandas:[300]})")
    assert r2["desembolso"] == 0 and r2["envases"] == 0                             # el saldo se usa antes de comprar
    r3 = _f3("F3.compraConStock({precio:null, gEnvase:1000, demandas:[300]})")
    assert r3["sinPrecio"] is True and r3["pasos"][0]["desembolso"] is None          # desconocido ≠ $0


def test_f03_f04_estado_compra_nunca_dentro_con_faltantes():
    r = _f3("""[F3.estadoCompra({maximo:40000, conocido:45000, desconocidos:2}),
               F3.estadoCompra({maximo:40000, conocido:30000, desconocidos:2}),
               F3.estadoCompra({maximo:40000, conocido:30000, desconocidos:0}),
               F3.estadoCompra({maximo:0, conocido:100, desconocidos:0}),
               F3.estadoCompra({maximo:null, conocido:90000, desconocidos:1})]""")
    assert r[0]["estado"] == "excede" and r[0]["excesoMin"] == 5000
    assert r[1]["estado"] == "incompleta" and r[1]["exacto"] is False
    assert r[2]["estado"] == "dentro" and r[2]["saldoMax"] == 10000
    assert r[3]["estado"] == "excede"                                               # 0 no es «sin límite»
    assert r[4]["estado"] == "sin_limite_incompleta"


def test_f05_pagos_idempotentes():
    r = _f3("""F3.libroCompras([{evento:"e1", tipo:"cotiza", id:"o1", monto:10000},
                                {evento:"e2", tipo:"paga", id:"o1", monto:10500},
                                {evento:"e2", tipo:"paga", id:"o1", monto:10500},
                                {evento:"e3", tipo:"paga", id:"o1", monto:10500}])""")
    assert r["pagado"] == 10500
    assert [h["efecto"] for h in r["historial"]] == ["cotizada", "pagada", "repetido_ignorado", "pago_repetido_ignorado"]
    assert r["historial"][1]["diferencia"] == 500


def test_f06_lote_no_verificado_o_vencido_no_cuenta():
    # 3.ª ronda (C5): solo cuenta lo VERIFICADO; un lote sin estado (desconocido) tampoco se descuenta
    r = _f3("""F3.cubreConLotes([{id:"a", g:400, vence:"2027-01-10", verificado:true}, {id:"b", g:600, verificado:false},
                                 {id:"c", g:500, vence:"2027-01-03", verificado:true}, {id:"d", g:900}], 1000, "2027-01-05")""")
    assert r["aptos"] == ["a"] and set(r["noAptos"]) == {"b", "c", "d"} and r["comprarG"] == 600
    e = _f3('[F3.estadoLote({verificado:true}), F3.estadoLote({verificado:false}), F3.estadoLote({}), F3.loteApto({g:1, verificado:true, desde:"2027-01-08"}, "2027-01-05")]')
    assert e == ["verificado", "no_verificado", "desconocido", False]


def test_f07_presupuesto_mensual_civil_suma_exacta():
    r = _f3('F3.repartePresupuesto({inicio:"2027-01-01", fin:"2027-01-31", monto:150000, reservaPct:10})')
    assert r["reserva"] == 15000 and r["operativo"] == 135000 and r["dias"] == 31
    assert sum(d["monto"] for d in r["porDia"]) == 135000 and all(isinstance(d["monto"], int) for d in r["porDia"])
    sem = [(w["lunes"], w["dias"]) for w in r["semanas"]]
    assert sem == [("2026-12-28", 3), ("2027-01-04", 7), ("2027-01-11", 7), ("2027-01-18", 7), ("2027-01-25", 7)]
    assert sum(w["monto"] for w in r["semanas"]) == 135000


def test_c01_c02_mes_civil():
    r = _f3("[F3.mesCivil(2027,1), F3.mesCivil(2027,2).dias, F3.mesCivil(2028,2).dias, F3.mesCivil(2027,4).dias]")
    ene = r[0]
    assert len(ene["filas"]) == 5 and ene["filas"][0][0]["fecha"] == "2026-12-28" and ene["filas"][-1][-1]["fecha"] == "2027-01-31"
    assert sum(c["enMes"] for f in ene["filas"] for c in f) == 31
    assert r[1:] == [28, 29, 30]
    # cambio de horario de Chile: la aritmética civil nunca corre un día
    assert _f3('[F3.sumaDias("2027-04-03", 1), F3.sumaDias("2027-09-04", 1), F3.diaSemana("2027-01-04")]') == ["2027-04-04", "2027-09-05", 0]


def test_perfiles_protegidos_sin_metas():
    r = _f3("""[{edad:15}, {edad:30, etapa:"embarazo"}, {edad:30, etapa:"lactancia"}, {edad:30, etapa:"condicion"},
               {edad:30, etapa:"tca"}, {edad:null}, {edad:"abc"}, {edad:30}].map(F3.perfilProtegido)""")
    assert [x["protegido"] for x in r] == [True] * 7 + [False]


def test_metas_modo_seguro_y_sin_piso_universal():
    html = HTML.read_text(encoding="utf-8")
    met = _bloque(html, "function metas(){", "/* ---------- plan semanal")
    motor = _bloque(html, "/* FASE3-MOTOR-INICIO", "/* FASE3-MOTOR-FIN */")
    helper = "\n".join(next(l for l in html.splitlines() if l.startswith(x)) for x in ("const n = v =>", "const sinDato ="))
    js = helper + "\nlet S = {perfil:{}};\n" + motor + "\n" + met + """
const P = [{edad:15, sexo:"M", peso:55, estatura:160, actividad:1.55, objetivo:"bajar"},
           {edad:30, sexo:"M", peso:65, estatura:162, actividad:1.4, objetivo:"bajar", etapa:"embarazo"},
           {edad:30, sexo:"M", peso:65, estatura:162, actividad:1.4, objetivo:"bajar"}];
console.log(JSON.stringify(P.map(p=>{ S.perfil = p; const m = metas(); return {seguro:m.seguro, kcal:m.kcal}; })));"""
    r = json.loads(subprocess.run([NODE, "-e", js], check=True, capture_output=True, text=True).stdout)
    assert r[0] == {"seguro": True, "kcal": None} and r[1] == {"seguro": True, "kcal": None}
    assert r[2]["seguro"] is False and r[2]["kcal"] > 0
    plan = _bloque(html, "function planificaSemana(modo, evita){", "function recetasDelDia(d)")
    assert "REF_GENERAL" not in plan                                                 # mandato: sin piso universal de kcal


def test_estado_plan_no_confirma_sin_protocolo():
    r = _f3("""[F3.estadoPlan({compra:{estado:"dentro"}}), F3.estadoPlan({adecuacion:"PASS", compra:{estado:"excede", excesoMin:500}}),
               F3.estadoPlan({adecuacion:"PASS", compra:F3.estadoCompra({maximo:100, conocido:50}), meta:100, logrado:80}),
               F3.estadoBusqueda({resultado:"sin_solucion"}), F3.estadoBusqueda({resultado:"sin_solucion", exhaustiva:true, prueba:true}),
               F3.estadoBusqueda({resultado:"encontrado", datosCompletos:false})]""")
    assert r[0]["aprobado"] is False and r[0]["texto"].startswith("No podemos confirmar que este plan cubra tus necesidades.")
    assert r[1]["estado"] == "fuera_presupuesto"
    assert r[2]["aprobado"] is True and "80%" in r[2]["texto"] and "déficit" not in r[2]["texto"]
    assert [x["estado"] for x in r[3:]] == ["no_encontrado", "inviable_demostrado", "informacion_insuficiente"]


def test_app_usa_el_motor_en_dinero_y_resumen():
    """La app conecta el motor: un solo validador del presupuesto, sin tope Math.min en la tarjeta semanal,
    0 ≠ sin límite en el planificador y aviso de adecuación no confirmada en el resumen."""
    html = HTML.read_text(encoding="utf-8")
    sem = _bloque(html, "function vistaSemana(", "\nfunction ")
    assert "Math.min(tot.costo, cajaSem)" not in sem and "finanzasSemana(cmpS)" in sem and "compraEstimadaSemana()" in sem
    plan = _bloque(html, "function planificaSemana(modo, evita){", "// PLANIFICADOR-FIN")
    assert "const maxP = maxSemana()" in plan and "maximo:maxP, sinLimite: maxP==null" in plan
    t = _bloque(html, "function textoResumenPlan(u){", "/* §67 Vista")
    assert "avisoEstadoPlan(ef)" in t and "const ef = estadoPlanActual(u);" in t and "no es prueba de que no exista" in t
    assert html.count("leeMontoUI(") >= 4                                           # perfil, bienvenida, editar, mes
    assert "function registraGasto(g)" in html and 'estadoLote(l)==="verificado"' in html


def test_matriz_fase3_fixture_integra():
    d = json.loads(MATRIZ.read_text(encoding="utf-8"))
    assert d["case_count"] == 34
