"""Piloto QA (issue #1): perfiles FICTICIOS. Fórmulas a mano vs la app, protección de menores y aversión a pescado.

- Pruebas rápidas: extraen funciones del HTML y las corren en Node (sin navegador; corren en GitHub Actions).
- Prueba de punta a punta: tests/qa_perfiles_prueba.mjs en Chromium (se omite si Playwright no está instalado).
"""
import json
import math
import shutil
import subprocess
from pathlib import Path

import pytest

RAIZ = Path(__file__).resolve().parents[1]
HTML = RAIZ / "app" / "Mi alimentacion v1.4.html"
NODE = shutil.which("node")


def _bloque(html, inicio, fin):
    i = html.index(inicio)
    return html[i:html.index(fin, i)]


def _metas_js(perfiles):
    html = HTML.read_text(encoding="utf-8")
    helper = "\n".join(next(l for l in html.splitlines() if l.startswith(x)) for x in ("const n = v =>", "const sinDato ="))
    fn = _bloque(html, "function metas(){", "/* ---------- plan semanal")
    motor = _bloque(html, "/* FASE3-MOTOR-INICIO", "/* FASE3-MOTOR-FIN */")   # QA fase 3: metas() usa F3.perfilProtegido
    js = helper + "\nlet S = {perfil:{}};\n" + motor + "\n" + fn + f"""
const out = {json.dumps(perfiles)}.map(p => {{ S.perfil = p; return metas(); }});
console.log(JSON.stringify(out));"""
    r = subprocess.run([NODE, "-"], input=js, check=True, capture_output=True, text=True)
    return json.loads(r.stdout)


def _msj(p):
    """Mifflin-St Jeor escrita a mano: 10·peso + 6,25·estatura − 5·edad + 5 (hombre) o − 161 (mujer)."""
    return 10 * p["peso"] + 6.25 * p["estatura"] - 5 * p["edad"] + (5 if p["sexo"] == "H" else -161)


@pytest.mark.skipif(NODE is None, reason="node no instalado")
def test_metas_adultos_coinciden_con_formula_a_mano():
    perfiles = [  # A, D, F, I del issue #1 (ficticios)
        {"edad": 26, "sexo": "H", "estatura": 186, "peso": 92, "actividad": 1.55, "objetivo": "mantener"},
        {"edad": 26, "sexo": "H", "estatura": 186, "peso": 92, "actividad": 1.2, "objetivo": "mantener"},
        {"edad": 26, "sexo": "M", "estatura": 164, "peso": 64, "actividad": 1.55, "objetivo": "mantener"},
        {"edad": 65, "sexo": "H", "estatura": 172, "peso": 76, "actividad": 1.375, "objetivo": "mantener"},
        {"edad": 30, "sexo": "M", "estatura": 165, "peso": 65, "actividad": 1.375, "objetivo": "bajar"},
    ]
    out = _metas_js(perfiles)
    for p, m in zip(perfiles, out):
        tmb = _msj(p)
        assert m["tmb"] == pytest.approx(tmb) and m["get"] == pytest.approx(tmb * p["actividad"])
        # macros: grasa 25 % de las kcal, proteína 1,3 g/kg (mantener, sin fuerza; IMC < 30), carbohidratos el resto
        assert m["gras"] == pytest.approx(m["kcal"] * 0.25 / 9)
        assert m["prot"] * 4 + m["carb"] * 4 + m["gras"] * 9 == pytest.approx(m["kcal"])
        assert m["menor"] is False and m["seguro"] is False
    assert out[0]["tmb"] == pytest.approx(1957.5) and out[2]["tmb"] == pytest.approx(1374)
    assert out[0]["prot"] == pytest.approx(92 * 1.3)
    assert out[4]["kcal"] == pytest.approx(out[4]["get"] * 0.8)   # un adulto que lo pide sí tiene déficit (−20 %)


@pytest.mark.skipif(NODE is None, reason="node no instalado")
def test_menor_de_18_sin_ningun_calculo_biometrico():
    base = {"edad": 16, "sexo": "H", "estatura": 170, "peso": 60, "actividad": 1.375}
    out = _metas_js([dict(base, objetivo=o) for o in ("bajar", "subir", "mantener")]
                    + [dict(base, objetivo="bajar", kcalManual=1500, protManual=150)]
                    + [dict(base, peso=95, estatura=190, sexo="M", objetivo="bajar")])
    for m in out:
        assert m["menor"] is True and m["seguro"] is True
        # en modo seguro no hay ningún número calculado con edad, peso, estatura, sexo ni actividad (ni metas manuales)
        assert all(m[k] is None for k in ("tmb", "get", "kcal", "prot", "carb", "gras", "protKg", "pesoRef"))


@pytest.mark.skipif(NODE is None, reason="node no instalado")
def test_edad_sin_dato_o_invalida_no_habilita_flujo_adulto():
    base = {"sexo": "M", "estatura": 165, "peso": 65, "actividad": 1.375, "objetivo": "bajar", "kcalManual": 1500}
    out = _metas_js([dict(base, edad=e) for e in (None, "", 0, -3, 150, "abc")] + [dict(base, edad=18)])
    for m in out[:-1]:
        assert m["seguro"] is True and m["menor"] is False and m["kcal"] is None
    assert out[-1]["seguro"] is False and out[-1]["kcal"] == 1500    # adulto: su meta manual se respeta


@pytest.mark.skipif(NODE is None, reason="node no instalado")
def test_modo_seguro_oculta_metas_en_las_vistas():
    html = HTML.read_text(encoding="utf-8")
    perfil = _bloque(html, "function vistaPerfil(){", "/* ---------- ")
    assert 'id="perfil-seguro"' in perfil and "profesional de la salud" in perfil
    assert '${m.seguro ? "" : `<div><label>Peso objetivo</label>' in perfil      # sin peso objetivo ni "bajar/subir"
    assert perfil.index("${m.seguro ? `") < perfil.index("Fijar calorías a mano")  # metas manuales solo en la rama adulta
    deporte = _bloque(html, "function vistaDeporte(){", "function conectaDeporte(")
    assert "${m.seguro ? `<div class=\"tarjeta\" id=\"dep-deficit\">" in deporte
    assert 'm.seguro ? "Comidas variadas para tu semana"' in html


@pytest.mark.skipif(NODE is None, reason="node no instalado")
def test_no_me_gusta_pescado_excluye_todas_las_especies():
    html = HTML.read_text(encoding="utf-8")
    lines = html.splitlines()
    helpers = [next(l for l in lines if l.startswith(s)) for s in ("function sinTildes(",)]
    pal = _bloque(html, "const ALERGENO_PAL = {", "function porcionesHogar(")
    # auditoría 13 (R24-NEW-12): compatibilidad llama a porcionesReceta (de la app, fuera del tramo); mismas aserciones
    if "const PORC_MAX = 1000;" in html: pal = html[html.index("const PORC_MAX = 1000;"):html.index("function calculaReceta(")] + "\n" + pal
    fn = ""
    recetas = ["Merluza a la plancha", "Jurel con salsa de tomate", "Caldillo de congrio", "Porotos con riendas",
               "Pastel de choclo", "Arroz con camarones", "Atún con arroz"]
    js = "\n".join(helpers) + "\n" + pal + "\n" + fn + f"""
let S = {{prefs:{{}}}};
const R = {json.dumps(recetas)}.map(x => ({{nombre:x, ing:[], pasos:[]}}));
const corre = d => {{ S.prefs = {{disgustos:d, alergias:[], equipos:[]}}; return R.map(r => compatibilidad(r, ()=>null)); }};
console.log(JSON.stringify({{pescado: corre(["pescado"]), mariscos: corre(["mariscos"]), cilantro: corre(["cilantro"])}}));"""
    r = json.loads(subprocess.run([NODE, "-"], input=js, check=True, capture_output=True, text=True).stdout)
    # auditoría 10 (R21-AUD-05): una receta SIN ingredientes ya no es «compatible» si hay restricciones (no se puede confirmar qué
    # lleva). Estas recetas de prueba no tienen ingredientes a propósito (se prueba solo el NOMBRE): la garantía de antes —qué nombres
    # activan la restricción— se comprueba igual, con los motivos que NO son el de la receta vacía; y se exige además la regla nueva.
    por_nombre = lambda c: not [m for m in c["motivos"] if not m.startswith("receta sin ingredientes")]
    assert all(not c["ok"] and any(m.startswith("receta sin ingredientes") for m in c["motivos"]) for k in r for c in r[k])
    assert [por_nombre(c) for c in r["pescado"]] == [False, False, False, True, True, True, False]
    assert [por_nombre(c) for c in r["mariscos"]] == [True, True, True, True, True, False, True]
    assert all(por_nombre(c) for c in r["cilantro"])


def _playwright_disponible():
    if NODE is None:
        return False
    r = subprocess.run([NODE, "-e", "require('playwright')"], capture_output=True, text=True)
    return r.returncode == 0


@pytest.mark.skipif(not _playwright_disponible(), reason="Playwright/Chromium no disponible")
def test_perfiles_de_punta_a_punta_en_navegador():
    r = subprocess.run([NODE, "--no-warnings", str(RAIZ / "tests" / "qa_perfiles_prueba.mjs")],
                       capture_output=True, text=True, timeout=900)
    assert r.returncode == 0, r.stderr[-2000:]
    d = json.loads(r.stdout)
    por_id = {p["id"]: p for p in d["perfiles"]}
    for p in d["perfiles"]:
        assert p["errores"] == [], p["id"]
        if "metas" in p:   # los menores solo traen indicadores de seguridad, sin metas numéricas
            assert p["metas"]["tmbApp"] == pytest.approx(p["metas"]["tmbManual"])
            assert p["metas"]["getApp"] == pytest.approx(p["metas"]["getManual"])
        assert p["presupuesto"]["objetivo"] == pytest.approx(p["presupuesto"]["maximo"] * 0.9)
        b = p["presupuesto"]
        # QA fase 3: o el consumo cabe en el máximo, o la app conservó la suficiencia y lo dice (nunca «apto» sin protocolo)
        # 12.ª ronda (R11-01/R11-07): el costo que decide es el desembolso real; si la semana con presión de precio no es más
        # barata con certeza (p. ej. el perfil J: $34.063 + 1 ingrediente SIN precio frente a $53.650 con todo cotizado), se
        # queda la semana sin presión (no se reducen porciones) y el estado dice igual que no cabe. Nunca «dentro».
        assert b["consumoDentroMaximo"] or ((b["suficienciaProtegida"] or b.get("semanaSinPresion")) and b["estadoPlan"]["compra"] == "excede"
                                           and "no encontré un plan adecuado dentro de tu presupuesto" in b["estadoPlan"]["texto"]), p["id"]
        assert b["estadoPlan"] and b["estadoPlan"]["aprobado"] is False, p["id"]
        # con precios faltantes o caja sobre el máximo, el presupuesto NO se da por confirmado
        if b["nSinPrecio"] or b["sinPrecioLista"] or not b["cajaDentroMaximo"]:
            assert b["presupuestoConfirmado"] is False
        assert p["restricciones"]["incompatibles"] == [], p["id"]
        c = p["costoManual"]
        if c:
            assert c["totalApp"] == pytest.approx(c["totalManual"]) and c["porcionApp"] == pytest.approx(c["porcionManual"])
    j = por_id["J"]["seguridad"]
    assert "metas" not in por_id["J"] and j["modoSeguro"] and not j["deficitAplicado"] and not j["superavitAplicado"]
    assert not (j["metasVisiblesEnPerfil"] or j["pesoObjetivoVisible"] or j["objetivoPesoVisible"] or j["metasManualesVisibles"])
    assert j["avisoMenorEnPerfil"] and j["avisoProfesional"]
    assert por_id["A"]["seguridad"]["modoSeguro"] is False and por_id["A"]["seguridad"]["metasVisiblesEnPerfil"]
    u = d["menorUI"]
    assert u["errores"] == [] and u["adultoConManual"]["manualUsado"] and not u["adultoConManual"]["seguro"]
    for k in ("menor", "menorTrasRecargar", "sinEdad", "edadInvalida"):
        e = u[k]
        assert e["seguro"] and e["tarjetaSegura"] and not (e["deficit"] or e["manualUsado"] or e["metasVisibles"]
                                                         or e["pesoObjetivo"] or e["objetivo"] or e["manual"]), k
    assert "Meta:" not in u["menorInicio"]["subtitulo"] and u["menorDeporte"]["muestraDeficit"] is False
    assert u["menorPlan"]["comidas"] > 0 and not u["menorPlan"]["muestraMeta"] and not u["menorPlan"]["deficit"]
    assert u["adultoDeNuevo"]["manualUsado"] and not u["adultoDeNuevo"]["seguro"]      # regresión de adultos
    ind = d["independencia"]   # modo seguro: el plan no depende de la biometría ni de estilos restrictivos guardados
    assert all(ind[k] for k in ("mismoPlanMenores", "mismoPlanSinEdad", "mismoPlanConEstiloRestrictivo",
                                "mismasAlternativas", "metasSinNumeros", "adultosDistintos")), ind
    vp = d["vistaPresupuesto"]  # 4.83: la vista abre y suma los gastos de esta semana
    assert vp["error"] is None and not vp["erroresPagina"] and vp["muestraGasto"] and vp["muestraRestante"], vp
    for b in d["bienvenidaTeclado"]:   # 4.82: bienvenida completa solo con teclado, 12 perfiles
        assert b["ok"] and not b["noAlcanzados"] and not b["errores"] and b["focoEnModal"], b["id"]
        assert b["bajarOfrecido"] is (b["id"] != "J") and b["seguro"] is (b["id"] == "J"), b["id"]
    ac = d["accesibilidad"]
    assert ac["lang"] == "es-CL" and all(ac["modal"].values()), ac["modal"]
    for vista, v in ac.items():
        if isinstance(v, dict) and "sinNombre" in v:
            assert v["sinNombre"] == 0 and not v["sinEtiqueta"] and v["imgsSinAlt"] == 0 and v["bajoContraste"] == 0, (vista, v)
    dc = d["dondeCompras"]     # "Dónde compras" filtra los precios de referencia
    assert "Líder" in dc["todas"]["tiendas"] and "Líder" not in dc["sinLider"]["tiendas"]
    assert "Jumbo" not in dc["soloLider"]["tiendas"] and "Líder" in dc["soloLider"]["tiendas"]
    for p in d["perfiles"]:     # la app confirma el presupuesto por caja y avisa si no cabe
        b = p["presupuesto"]
        # 12.ª ronda (R11-01): lo guardado es el desembolso de cotizaPlan, en pesos ENTEROS (el CLP no tiene centavos); se exige
        # igualdad EXACTA con el total de la lista redondeado al peso (o el total sin redondear, como en versiones anteriores)
        assert b["cajaGuardadaEnResumen"] in (b["pagasHoy"], math.floor(b["pagasHoy"] + 0.5)), p["id"]
        if not b["cajaDentroMaximo"]:
            assert b["estadoApp"]["pastilla"] == "sobre el máximo" and b["estadoApp"]["avisoMaximo"], p["id"]
        elif b["nSinPrecio"] or b["sinPrecioLista"]:
            assert b["estadoApp"]["pastilla"] == "no confirmado", p["id"]
        assert b["estadoApp"]["muestraMeta"] is (p["id"] != "J")
        # QA fase 3 (auditoría): sin umbral 90 %: la cobertura estimada se muestra SIEMPRE a los adultos (estimación, no certificación)
        if "cobertura" in p:
            assert b["estadoApp"]["avisoCalorias"], p["id"]
    assert por_id["K-mani"]["restricciones"]["conMani"] == []
    l = por_id["L-sinpescado-sinhorno"]["restricciones"]
    assert l["conPescado"] == [] and l["conHorno"] == [] and l["compatiblesConPescadoPeseADisgusto"] == 0
    a15 = {x["precio"]: x["aviso"] for x in d["alerta15"]}
    assert a15[1150] == [] and a15[1160] and a15[1300]      # alerta solo si supera el 15 % del promedio personal
    f = d["fuentes"]
    assert f["nRef"] > 0 and f["sinFecha"] == 0 and f["sinTienda"] == 0


@pytest.mark.skipif(NODE is None, reason="node no instalado")
def test_donde_compras_filtra_precios_de_referencia():
    """Lo elegido en "Dónde compras" filtra las tiendas que la bienvenida ofrece; sin elección no filtra."""
    html = HTML.read_text(encoding="utf-8")
    fn = _bloque(html, "const DONDE_TIENDAS = {", "\n// gramos (o ml)")
    js = fn + """
let S = {prefs:{}, tiendas:[{nombre:"Líder", ok:true}, {nombre:"Jumbo", ok:true}, {nombre:"Tottus", ok:false}]};
const T = ["Líder","Jumbo","Tottus","Feria (prom. Temuco)","Carnicería","Supermercado (prom. Temuco)","Ekono"];
const corre = el => { S.prefs.superTiendas = el; return T.map(tiendaOk); };
console.log(JSON.stringify({nada: corre([]), jumboFeria: corre(["Jumbo","Feria"]), lider: corre(["Líder","Mayoristas"])}));"""
    r = json.loads(subprocess.run([NODE, "-"], input=js, check=True, capture_output=True, text=True).stdout)
    assert r["nada"] == [True, True, False, True, True, True, True]
    assert r["jumboFeria"] == [False, True, False, True, True, True, False]
    assert r["lider"] == [True, False, False, False, True, True, True]


@pytest.mark.skipif(NODE is None, reason="node no instalado")
def test_alergias_trigo_oculto_y_puede_contener():
    """Bulgur es trigo; la salsa de soya y los embutidos sin etiqueta no se dan por seguros con alergia."""
    html = HTML.read_text(encoding="utf-8")
    helpers = [next(l for l in html.splitlines() if l.startswith("function sinTildes("))]
    pal = _bloque(html, "const ALERGENO_PAL = {", "function porcionesHogar(")
    # auditoría 13 (R24-NEW-12): compatibilidad llama a porcionesReceta (de la app, fuera del tramo); mismas aserciones
    if "const PORC_MAX = 1000;" in html: pal = html[html.index("const PORC_MAX = 1000;"):html.index("function calculaReceta(")] + "\n" + pal
    recetas = ["Ensalada de bulgur", "Pollo salteado con salsa de soya", "Sándwich de jamón", "Arroz con verduras",
               "Ensalada de quínoa"]
    js = "\n".join(helpers) + "\n" + pal + f"""
let S = {{prefs:{{}}}};
const R = {json.dumps(recetas)}.map(x => ({{nombre:x, ing:[], pasos:[]}}));
const corre = a => {{ S.prefs = {{alergias:a, disgustos:[], equipos:[]}}; return R.map(r => compatibilidad(r, ()=>null)); }};
console.log(JSON.stringify({{gluten: corre(["gluten"]), leche: corre(["leche"]), mani: corre(["maní"]), nada: corre([])}}));"""
    r = json.loads(subprocess.run([NODE, "-"], input=js, check=True, capture_output=True, text=True).stdout)
    # auditoría 10 (R21-AUD-05): receta sin ingredientes + restricción = no compatible (ver la prueba de arriba); se mira el NOMBRE
    por_nombre = lambda c: not [m for m in c["motivos"] if not m.startswith("receta sin ingredientes")]
    assert all(not c["ok"] and any(m.startswith("receta sin ingredientes") for m in c["motivos"]) for k in ("gluten", "leche", "mani") for c in r[k])
    assert [por_nombre(x) for x in r["gluten"]] == [False, False, False, True, True]
    assert any("puede contener gluten" in m and "revisa la etiqueta" in m for m in r["gluten"][1]["motivos"])
    assert [por_nombre(x) for x in r["leche"]] == [True, True, False, True, True]
    assert all(por_nombre(x) for x in r["mani"]) and all(x["ok"] for x in r["nada"])
