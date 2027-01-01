"""Pruebas de la base SQLite construida desde la app v1.4.

Ejecutar desde la raíz:  python3 -m pytest -q tests
Requiere haber subido app/Mi alimentacion v1.4.html (los datos se extraen en una carpeta temporal).
"""
import json
import pathlib
import sqlite3
import subprocess
import sys

import pytest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import build_db  # noqa: E402
import datos_app  # noqa: E402  (7.ª ronda: los datos incrustados viven en app/datos/incrustados.js)

HTML = ROOT / "app" / "Mi alimentacion v1.4.html"


@pytest.fixture(scope="session")
def built(tmp_path_factory):
    tmp = tmp_path_factory.mktemp("db")
    extracted = tmp / "extracted"
    subprocess.run([sys.executable, str(ROOT / "scripts" / "extract_html_data.py"), str(HTML), str(extracted)],
                   check=True, capture_output=True)
    db = tmp / "test.db"
    stats = build_db.build(str(extracted), str(db))
    con = sqlite3.connect(db)
    con.execute("PRAGMA foreign_keys = ON")
    yield con, stats, extracted
    con.close()


def catalog(extracted):
    return json.loads((extracted / "catalogo.json").read_text(encoding="utf-8"))



def _porciones(html):
    """auditoría 13 (R24-AUD-08 / R24-NEW-09): el cálculo y la compatibilidad validan las porciones con porcionesReceta (definida fuera de
    los bloques que copian estas pruebas): se usa la de la app, como nutDato. Solo cambia el texto que se extrae, no las aserciones."""
    return html[html.index("const PORC_MAX = 1000;"):html.index("function calculaReceta(")]

def test_all_catalog_items_imported(built):
    con, stats, extracted = built
    assert stats["foods"] == len(catalog(extracted))
    assert stats["products"] == sum(1 for r in catalog(extracted) if r["f"] == "OFF")


def test_unknown_nutrients_are_not_stored_as_zero(built):
    con, _, extracted = built
    cat = catalog(extracted)
    expected_fiber = sum(1 for r in cat if r.get("fi") is not None)
    got = con.execute("SELECT COUNT(*) FROM food_nutrients WHERE nutrient_code='fiber'").fetchone()[0]
    assert got == expected_fiber
    missing = next(r for r in cat if r.get("fi") is None)
    row = con.execute("SELECT amount FROM food_nutrients WHERE food_id=? AND nutrient_code='fiber'",
                      (missing["i"],)).fetchone()
    assert row is None


def test_foreign_keys_are_consistent(built):
    con, _, _ = built
    assert con.execute("PRAGMA foreign_key_check").fetchall() == []


def test_every_recipe_has_ingredients_and_steps(built):
    con, _, _ = built
    assert con.execute(
        "SELECT COUNT(*) FROM recipes r WHERE NOT EXISTS (SELECT 1 FROM recipe_ingredients i WHERE i.recipe_id=r.id)"
    ).fetchone()[0] == 0
    assert con.execute(
        "SELECT COUNT(*) FROM recipes r WHERE NOT EXISTS (SELECT 1 FROM recipe_steps s WHERE s.recipe_id=r.id)"
    ).fetchone()[0] == 0


def test_recipe_nutrition_formula(built):
    """nutriente por porción = Σ(nutriente por 100 g × gramos / 100) / porciones"""
    con, _, _ = built
    rid = con.execute("SELECT id FROM recipes ORDER BY id LIMIT 1").fetchone()[0]
    servings = con.execute("SELECT servings FROM recipes WHERE id=?", (rid,)).fetchone()[0]
    manual = 0.0
    for food_id, grams in con.execute("SELECT food_id, grams FROM recipe_ingredients WHERE recipe_id=?", (rid,)):
        row = con.execute("SELECT amount FROM food_nutrients WHERE food_id=? AND nutrient_code='energy_kcal'",
                          (food_id,)).fetchone()
        manual += row[0] * grams / 100 if row else 0
    view = con.execute("SELECT amount_per_serving FROM recipe_nutrition WHERE recipe_id=? AND nutrient_code='energy_kcal'",
                       (rid,)).fetchone()[0]
    assert view == pytest.approx(manual / servings)


def test_prices_are_positive_and_dated(built):
    con, stats, _ = built
    assert stats["price_observations"] > 0
    assert con.execute("SELECT COUNT(*) FROM price_observations WHERE price_clp<=0 OR observed_date IS NULL").fetchone()[0] == 0


def test_online_prices_not_attributed_to_temuco(built):
    con, _, _ = built
    assert con.execute(
        "SELECT COUNT(*) FROM price_observations WHERE channel='online' AND commune IS NOT NULL").fetchone()[0] == 0


@pytest.mark.parametrize("code,ok", [("7801234567893", False), ("4006381333931", True),
                                     ("96385074", True), ("0021000026326", True), ("abc", False)])
def test_ean_validation(code, ok):
    assert build_db.ean_valid(code) is ok


def test_recipe_images_written(built):
    con, _, _ = built
    for (path,) in con.execute("SELECT image_path FROM recipes WHERE image_path IS NOT NULL"):
        assert (ROOT / path).stat().st_size > 1000


USDA_SR = next((ROOT / "data" / "raw" / "usda_sr").glob("FoodData_Central_*"), None) if (ROOT / "data" / "raw" / "usda_sr").exists() else None


@pytest.mark.skipif(USDA_SR is None, reason="Descarga USDA SR no disponible (ver docs/IMPORT_STATUS.md)")
def test_usda_import_adds_nutrients_and_is_idempotent(built, tmp_path):
    import shutil
    import import_usda
    _, _, extracted = built
    db = tmp_path / "usda.db"
    build_db.build(str(extracted), str(db))
    first = import_usda.run(str(db), str(USDA_SR), "sr", "2018-04")
    second = import_usda.run(str(db), str(USDA_SR), "sr", "2018-04")
    assert first["nutrients_inserted"] > 100000
    assert second["foods_inserted"] == 0 and second["nutrients_inserted"] == 0
    con = sqlite3.connect(db)
    # Un valor ya existente en la app no se sobrescribe; y se agregan vitaminas que antes no existían.
    assert con.execute("SELECT COUNT(*) FROM food_nutrients WHERE nutrient_code='thiamin'").fetchone()[0] > 5000
    assert con.execute("PRAGMA foreign_key_check").fetchall() == []
    assert con.execute("SELECT status FROM import_jobs ORDER BY id DESC LIMIT 1").fetchone()[0] == "completado"


ODEPA_HEADER = ('"Anio","Mes","Semana","Fecha inicio","Fecha termino","ID region","Region","Sector",'
                '"Tipo de punto monitoreo","Grupo","Producto","Unidad","Precio minimo","Precio maximo","Precio promedio"\n')


def _globales_seguridad(html):
    """12.ª ronda (R11-06): la regla de «envasado» del bloque del planificador usa constantes globales de la app (PROCESADO,
    PROCESO_EXTRA, CAT_PROCESADA) y el reparto por integrante usa miembrosHogar(); se toman tal cual del HTML (no son stubs)."""
    # 13.ª ronda (R12-02): la clasificación de composición usa también PALABRAS_CANTIDAD (palabras neutras de cantidad)
    # 13.ª ronda (R12-08): la regla de proceso es una sola, por palabra (palabraProceso / muestraProceso), para lo manual y la tienda
    pref = ("const PROCESADO =", "const PROCESO_EXTRA =", "const CAT_PROCESADA =", "const PALABRAS_CANTIDAD =", "function miembrosHogar(){",
            "let PROC_PAL =", "const palabraProceso =", "const muestraProceso =")
    lineas = html.splitlines()   # en versiones anteriores (4bcb714) alguna no existe: se omite
    # auditoría 13 (R24-NEW-12): compatibilidad valida las porciones con porcionesReceta (varias líneas, fuera de los tramos copiados):
    # se toma el bloque de la app si existe (no existe en versiones anteriores a la auditoría 13). No cambia ninguna aserción.
    porc = _porciones(html) if "const PORC_MAX = 1000;" in html else ""
    return "\n".join(l for l in (next((l for l in lineas if l.startswith(x)), None) for x in pref) if l) + "\n" + porc + "\n"


def _odepa_csv(path, rows):
    path.write_text(ODEPA_HEADER + "".join(
        ",".join(f'"{v}"' for v in r) + "\n" for r in rows), encoding="utf-8-sig")


def test_odepa_import_is_idempotent_and_exports_first_quality(built, tmp_path):
    import import_odepa
    import export_app_odepa
    _, _, extracted = built
    db = tmp_path / "odepa.db"
    build_db.build(str(extracted), str(db))
    tpl = json.loads(export_app_odepa.TEMPLATE.read_text(encoding="utf-8"))
    fid, entry = next((k, v[0]) for k, v in tpl["refs"].items()
                      if v[0]["t"] == "Supermercado (prom. Temuco)" and v[0]["d"].endswith("· $/kilo")
                      and " / " not in v[0]["d"])
    name = entry["d"].split(" · ")[0]
    product, variety = (name, "Sin especificar")
    base = ["2026", "11", "48", "2026-11-23", "2026-11-27", "9", "Región de La Araucanía", "Centro-Estación",
            "Supermercado", "Frutas"]
    csv_path = tmp_path / "odepa.csv"
    _odepa_csv(csv_path, [
        base + [f"{product}|{variety}|Primera", "$/kilo", "1000", "3000", "2000,000000"],
        base + [f"{product}|{variety}|Segunda", "$/kilo", "500", "900", "700,000000"],
        base + [f"{product}|{variety}|Primera", "$/kilo", "", "", ""],          # rechazado: sin precio
    ])
    first = import_odepa.run(str(db), str(csv_path))
    again = import_odepa.run(str(db), str(csv_path))
    assert first["new_price_rows"] == 2 and first["records_rejected"] == 1
    assert again["new_price_rows"] == 0
    out = tmp_path / "app_odepa.json"
    stats = export_app_odepa.run(str(db), str(out))
    data = json.loads(out.read_text(encoding="utf-8"))
    assert data["version"] == "2026-s48" and data["fecha"] == "2026-11-27"
    got = next(e for e in data["refs"][fid] if e["t"] == entry["t"])
    assert got["p"] == 2000            # solo calidad primera, no promedia la segunda
    assert got["c"] == entry["c"] and got["u"] == entry["u"] and got["m"] == entry["m"]
    assert stats["omitidos_sin_datos_recientes"] > 0   # los demás alimentos no tienen datos en este CSV: se omiten


def test_translator_rules(built, tmp_path):
    import translate_usda
    _, _, extracted = built
    db = tmp_path / "tr.db"
    build_db.build(str(extracted), str(db))
    con = sqlite3.connect(db)
    tr = translate_usda.Translator(con)
    assert tr.name("Babyfood, meat, chicken, junior") == ("Alimento infantil, carne, pollo, etapa junior", True)
    assert tr.name('PAPA JOHN\'S 14" Cheese Pizza, Original Crust')[0] == 'Pizza de queso de 14" (PAPA JOHN\'S), masa original'
    es, ok = tr.name("Infant formula, Zzzunknownbrand, xyzzy plain")
    assert not ok and "xyzzy plain" in es             # lo desconocido no se inventa: queda en inglés y se marca parcial
    assert tr.portion("2 tbsp, chopped") == "2 cda., picado"
    assert tr.portion("1 can (12 fl oz)") == "1 lata (12 oz líq.)"


def test_app_catalog_export_keeps_values_and_chunks(built, tmp_path):
    """El catálogo exportado conserva los valores de la app y cada alimento queda en la parte que calcula la app."""
    import export_app_catalogo as E
    _, _, extracted = built
    db = tmp_path / "cat.db"
    build_db.build(str(extracted), str(db))
    stats = E.run(str(db), str(extracted / "catalogo.json"), str(tmp_path / "datos"))
    legacy = {r["i"]: r for r in catalog(extracted)}
    out = json.loads((tmp_path / "datos" / "catalogo.json").read_text(encoding="utf-8"))
    assert stats["alimentos_en_catalogo"] == len(out)
    diffs = [x["i"] for x in out if x["i"] in legacy
             for k in ("k", "p", "h", "g", "fi", "s") if x.get(k) != legacy[x["i"]].get(k)]
    assert diffs == []
    # Sin dato = ausente, nunca 0
    sin_fibra = next(r for r in legacy.values() if r.get("fi") is None)
    assert "fi" not in next(x for x in out if x["i"] == sin_fibra["i"])
    for n in range(E.CHUNKS):
        part = json.loads((tmp_path / "datos" / "nutrientes" / f"{n:02d}.json").read_text(encoding="utf-8"))
        assert all(E.chunk_of(fid) == n for fid in part)
    # Mismo hash que la app (valor calculado en JavaScript con parteDe)
    assert E.chunk_of("fdc:169655") == 23 and E.chunk_of("off:7804300122959") == 47


@pytest.mark.skipif(__import__("shutil").which("node") is None, reason="node no instalado")
def test_app_unknown_nutrient_is_not_zero_in_totals():
    """En la app, un nutriente sin dato no se suma como 0 completo: el total queda marcado como incompleto."""
    html = HTML.read_text(encoding="utf-8")
    helper = next(l for l in html.splitlines() if l.startswith("const n = v =>"))
    block = html[html.index("const NUT_K"):html.index("const incompleto")]
    js = helper + "\n" + block + """
const x = nutrientesPorGramos({kcal:100, prot:"5,5", carb:20, gras:1, fib:null, sod:""}, 200);
const y = escalaNut(sumaNut(x, nutrientesPorGramos({kcal:50,prot:1,carb:1,gras:1,fib:2,sod:10}, 100)), 0.5);
const ok = sumaNut(nutCero(), nutrientesPorGramos({kcal:0,prot:0,carb:0,gras:0,fib:0,sod:0}, 100));
console.log(JSON.stringify({x, y, ok}));"""
    out = json.loads(subprocess.run(["node", "-"], input=js, check=True, capture_output=True, text=True).stdout)
    assert out["x"]["kcal"] == 200 and out["x"]["prot"] == 11
    assert sorted(out["x"]["falta"]) == ["fib", "sod"]
    assert out["y"]["fib"] == 1 and sorted(out["y"]["falta"]) == ["fib", "sod"]   # la marca sobrevive a sumas y porciones
    assert out["ok"]["falta"] == []                                               # un 0 real sí es un dato


@pytest.mark.skipif(__import__("shutil").which("node") is None, reason="node no instalado")
def test_app_receipt_parser():
    """Lector de boletas: cantidades, granel, descuentos, tamaño, total, tienda, fecha y sugerencia de alimento."""
    html = HTML.read_text(encoding="utf-8")
    lines = html.splitlines()
    helpers = [next(l for l in lines if l.startswith(s)) for s in ("const n = v =>", "const normaliza =")]
    block = html[html.index("// BOLETA-INICIO"):html.index("// BOLETA-FIN")]
    receipt = "\\n".join([
        "HIPER LIDER TEMUCO", "RUT 76.000.000-0", "FECHA 28/11/2026 18:42",
        "7801234500011 LECHE ENTERA 1L    1.090",
        "PAN MARRAQUETA", "2 X 1.290      2.580",
        "TOMATE GRANEL", "0,734 KG X 1.990 /KG   1.461",
        "ARROZ GRADO 2 1 KG   1.590", "DESCUENTO   -300",
        "YOGHURT NATURAL 125 G   1.560", "4 X 390",
        "SUBTOTAL   9.281", "TOTAL   8.981", "VUELTO   1.019"])
    js = "\n".join(helpers) + "\n" + block + f"""
const r = leeBoleta("{receipt}");
const foods = [{{id:"leche",nombre:"Leche entera"}},{{id:"pan",nombre:"Pan marraqueta"}},{{id:"molde",nombre:"Pan de molde"}},
               {{id:"arroz",nombre:"Arroz",variedad:"grado 2"}},{{id:"tomate",nombre:"Tomate"}}];
r.sugeridos = r.items.map(i => adivinaAlimento(i.desc, foods, {{}}));
r.conAlias = adivinaAlimento("YOGHURT NATURAL 125 G", foods, {{"yoghurt natural 125 g":"leche"}});
console.log(JSON.stringify(r));"""
    r = json.loads(subprocess.run(["node", "-"], input=js, check=True, capture_output=True, text=True).stdout)
    assert (r["tienda"], r["fecha"], r["total"]) == ("Líder", "2026-11-28", 8981)
    got = [(i["desc"], i["precio"], i["cant"], i["unidad"]) for i in r["items"]]
    assert got == [("LECHE ENTERA 1L", 1090, 1, "l"), ("PAN MARRAQUETA", 1290, 1, "un"),
                   ("TOMATE GRANEL", 1461, 0.734, "kg"), ("ARROZ GRADO 2 1 KG", 1290, 1, "kg"),
                   ("YOGHURT NATURAL 125 G", 390, 125, "g")]
    assert r["items"][1]["n"] == 2 and r["items"][4]["n"] == 4 and r["items"][3]["descuento"] == 300
    assert r["sugeridos"] == ["leche", "pan", "tomate", "arroz", ""]      # sin parecido suficiente: no adivina
    assert r["conAlias"] == "leche"                                        # recuerda la elección anterior


def test_supermarket_reader_parsing_and_export(built, tmp_path):
    """Lector de catálogo online: datos schema.org, precios (oferta/tarjeta), tamaño, reglas y exportación."""
    import import_supermercado as I
    import export_app_supermercados as X
    html = """<html><script type="application/ld+json">{"@type":"ItemList","itemListElement":[
      {"@type":"ListItem","item":{"@type":"Product","name":"Leche Entera Marca 1 L","url":"https://www.jumbo.cl/leche-x/p",
        "brand":{"@type":"Brand","name":"Marca"},"offers":{"@type":"Offer","price":980,
        "availability":"https://schema.org/InStock","priceSpecification":[{"price":980},
        {"price":1100,"priceType":"https://schema.org/StrikethroughPrice"},
        {"price":825,"validForMemberTier":{"@id":"#tarjeta"}}]}}},
      {"@type":"ListItem","item":{"@type":"Product","name":"Palta Hass Granel","url":"https://www.jumbo.cl/palta/p",
        "offers":{"@type":"Offer","price":3490,"availability":"https://schema.org/OutOfStock"}}}]}</script></html>"""
    items = I.productos_de(html)
    assert [i["name"] for i in items] == ["Leche Entera Marca 1 L", "Palta Hass Granel"]
    assert I.precios(items[0]["offers"]) == (980, 1100, 825, 1)
    assert I.precios(items[1]["offers"]) == (3490, None, None, 0)
    assert I.productos_de("<html>sin datos</html>") is None
    assert I.tamano("Yoghurt Pack 6 x 120 g") == (720, "g")
    assert I.tamano("Bebida 1,5 L") == (1500, "ml")
    assert I.tamano("Huevos Blancos 12 unid") == (12, "un")
    assert I.tamano("Palta Hass Granel") == (None, None)          # sin tamaño: no se inventa
    for url in ["https://www.santaisabel.cl/api/x", "https://www.jumbo.cl/x?map=c", "https://www.jumbo.cl/x?PS=50",
                "https://www.jumbo.cl/x?a=1?b=2"]:
        assert I.PROHIBIDO.search(url)
    assert not I.PROHIBIDO.search("https://www.jumbo.cl/lacteos?page=3")

    _, _, extracted = built
    db = tmp_path / "super.db"
    build_db.build(str(extracted), str(db))
    con = sqlite3.connect(db)
    rid = con.execute("SELECT id FROM retailers WHERE name='Jumbo'").fetchone()[0]
    con.execute("INSERT INTO retailer_products(id,retailer_id,url,name,brand,category,size_qty,size_unit,first_seen,last_seen) "
                "VALUES (1,?,?,?,?,?,?,?,?,?)", (rid, "https://www.jumbo.cl/leche-x/p", "Leche Entera Marca 1 L", "Marca",
                                                 "lacteos", 1000, "ml", "2026-12-01", "2026-12-03"))
    con.execute("INSERT INTO retailer_products(id,retailer_id,url,name,category,first_seen,last_seen) "
                "VALUES (2,?,?,?,?,?,?)", (rid, "https://www.jumbo.cl/vieja/p", "Producto retirado", "lacteos",
                                           "2026-10-01", "2026-10-01"))
    con.executemany("INSERT INTO retailer_prices(product_id,observed_date,price_clp,list_price_clp,card_price_clp,in_stock,"
                    "unit_price_clp,unit_price_per) VALUES (?,?,?,?,?,?,?,?)",
                    [(1, "2026-12-01", 1050, None, None, 1, 1050, "l"), (1, "2026-12-03", 980, 1100, 825, 1, 980, "l"),
                     (2, "2026-10-01", 500, None, None, 1, None, None)])
    con.commit()
    out = tmp_path / "super.json"
    st = X.run(str(db), str(out))
    d = json.loads(out.read_text(encoding="utf-8"))
    assert st["productos"] == 1                                     # el retirado (no visto hace >14 días) no sale
    fila = dict(zip(d["campos"], d["p"][0]))
    assert fila["precio"] == 980 and fila["precio_normal"] == 1100 and fila["precio_tarjeta"] == 825   # último precio
    assert fila["ruta"] == "/leche-x/p" and d["tiendas"]["Jumbo"]["base"] == "https://www.jumbo.cl"
    assert (fila["precio_medida"], fila["medida"]) == (980, "l")

    # Porción de venta y precio por medida tomados de la ficha de la página (granel: "$1.025 x 500 g", "$2.050 x kg")
    ficha = ('<a href="/tomate-granel/p">Tomate</a><span>$ 1.025 x 500 g</span><span>$2.050 x kg</span>'
             '<a href="/ajo-3-unid/p">Ajo</a><span>$1.190</span><span>$397 x un</span>')
    f = I.medidas_de(ficha)
    assert I.paso_y_medida(f["/tomate-granel/p"], 1025) == ((500, "g"), (2050, "kg"))
    assert I.paso_y_medida(f["/ajo-3-unid/p"], 1190) == (None, (397, "un"))   # el tamaño sale del nombre
    f = I.medidas_de('<a href="/sobrecostilla/p">x</a><span>$11.947 x 1.3 kg</span><span>$9.190 x kg</span>')
    assert f["/sobrecostilla/p"][0] == (11947, 1.3, "kg")                      # "1.3 kg" es 1,3 kg, no 13 kg
    assert [I.cantidad(q) for q in ("500", "1.300", "1,3")] == [500, 1300, 1.3]


def test_supermarket_matching_links_without_guessing(built, tmp_path):
    """Enlace producto de supermercado → alimento: por etiqueta (mismo producto) o regla genérica anclada al inicio."""
    import import_supermercado as I
    import match_supermercado as M
    import export_app_supermercados as X
    assert I.tamano("Pack 6 un. Leche Entera 200 ml") == (1200, "ml")          # el tamaño del nombre es por unidad
    assert I.tamano("Jalea 4 un. de 110 g") == (440, "g")
    assert I.tamano("Crema 750 + 75 g") == (825, "g")
    assert I.tamano("Pechuga de Pollo kg (6 a 7 un. Aprox)") == (7, "un")    # "aprox" no multiplica

    _, _, extracted = built
    import shutil
    ex = tmp_path / "ex"                                  # como el proceso semanal: base con el catálogo completo de la app
    shutil.copytree(extracted, ex)
    shutil.copy(ROOT / "app" / "datos" / "catalogo.json", ex / "catalogo.json")
    db = tmp_path / "match.db"
    build_db.build(str(ex), str(db))
    con = sqlite3.connect(db)
    rid = con.execute("SELECT id FROM retailers WHERE name='Jumbo'").fetchone()[0]
    off = con.execute("""SELECT f.id, f.name, p.brand FROM foods f JOIN products p ON p.food_id=f.id
                         JOIN food_nutrients n ON n.food_id=f.id AND n.nutrient_code='energy_kcal'
                         WHERE p.brand IS NOT NULL AND p.brand <> '' LIMIT 1""").fetchone()
    casos = [  # nombre, marca, categoría, alimento esperado, método esperado
        ("Arroz Grado 2 Marca Uno 1 kg", "Marca Uno", "despensa", "fdc:168877", "generico"),
        ("Pack 6 un. Leche Colun Entera 200 ml", "Colun", "lacteos-y-quesos", "fdc:171265", "generico"),
        ("Leche Soprole Proteína Chocolate 1 L", "Soprole", "lacteos-y-quesos", None, None),   # saborizada: no
        ("Galletas con Leche 120 g", "Otra", "chocolates-galletas-y-dulces", None, None),       # no empieza con "leche"
        ("Tomate Granel", "", "frutas-y-verduras", "fdc:170457", "generico"),
        ("Charquicán Congelado 750 g", "", "lacteos-y-quesos", None, None),
        ("Shampoo Leche y Miel 400 ml", "X", "belleza-y-cuidado-personal", None, None),          # no es alimento
        ("Garbanzos 230 g drenado, 390 g neto", "", "despensa", None, None),       # en lata: no son garbanzos secos
        ("Lentejas 6 mm Marca Uno 1 kg", "Marca Uno", "despensa", "fdc:172420", "generico"),
        (off[1].split(" — ")[0] + " 500 g", off[2], "despensa", off[0], "etiqueta"),
    ]
    for i, (name, brand, cat, *_ ) in enumerate(casos, 1):
        con.execute("INSERT INTO retailer_products(id,retailer_id,url,name,brand,category,first_seen,last_seen) "
                    "VALUES (?,?,?,?,?,?,?,?)", (i, rid, f"https://www.jumbo.cl/p{i}/p", name, brand, cat,
                                                 "2026-12-03", "2026-12-03"))
        con.execute("INSERT INTO retailer_prices(product_id,observed_date,price_clp) VALUES (?,?,?)", (i, "2026-12-03", 1000))
    con.commit()
    con.close()
    st = M.run(str(db))
    assert st["no_alimento"] == 1
    # código de barras con una ficha de Open Food Facts que no cuadra con la etiqueta del sitio: no se enlaza
    assert M.kcal_distintas(3, 457) and M.kcal_distintas(457, 3) and not M.kcal_distintas(100, 120)
    assert not M.kcal_distintas(None, 457) and not M.kcal_distintas(20, 45)
    con = sqlite3.connect(db)
    got = {r[0]: (r[1], r[2]) for r in con.execute("SELECT id, food_id, food_match FROM retailer_products")}
    for i, (name, _, _, fid, how) in enumerate(casos, 1):
        assert got[i] == (fid, how), name
    assert M.run(str(db)) == st                                                # idempotente
    con.close()
    out = tmp_path / "s.json"
    assert X.run(str(db), str(out))["con_nutricion"] == 5   # 4 + las lentejas secas
    d = json.loads(out.read_text(encoding="utf-8"))
    filas = [dict(zip(d["campos"], f)) for f in d["p"]]
    arroz = next(f for f in filas if f["nombre"].startswith("Arroz"))
    assert (arroz["alimento"], arroz["enlace"]) == ("fdc:168877", "g")
    assert all(f["alimento"] is None and f["enlace"] is None for f in filas if f["nombre"].startswith("Galletas"))
    app = {x["i"] for x in json.loads((ROOT / "app" / "datos" / "catalogo.json").read_text(encoding="utf-8"))}
    assert all(f["alimento"] in app for f in filas if f["alimento"])           # la app puede mostrar su nutrición


def test_supermarket_product_page_label(built, tmp_path):
    """Ficha de producto: código de barras, tabla nutricional (por 100 g y porción), porción; sin dato = None."""
    import fichas_supermercado as F
    import export_app_supermercados as X
    esc = lambda s: s.replace('"', '\\"')
    tabla = esc(json.dumps([{"key": "Energía (kCal)", "gramsMilliliters": "363", "onePortion": "181,5"},
                            {"key": "Proteínas (g)", "gramsMilliliters": "6,40", "onePortion": "3,20"},
                            {"key": "Hidratos de Carbono disponibles (g)", "gramsMilliliters": "79,7", "onePortion": "39,85"},
                            {"key": "Fibra (g)", "gramsMilliliters": "trazas", "onePortion": ""},
                            {"key": "Sodio (mg)", "gramsMilliliters": "1.250", "onePortion": "625"},
                            {"key": "portionsByContainer", "gramsMilliliters": "20"}], ensure_ascii=False, separators=(",", ":")))
    html = ('<script type="application/ld+json">{"@type":"Product","name":"Arroz G2 1 kg","sku":"16773",'
            '"gtin":"7807910006596"}</script><script>self.__next_f.push([1,"'
            + esc('{"key":"ingredients","value":["arroz grado 2"]},{"key":"portion","value":["1/4 taza (50 g)"]},'
                  '{"key":"portionsByContainer","value":["20"]},{"key":"País de Origen","value":["Argentina"]}')
            + ',\\"nutritionalTableList\\":' + tabla + '"])</script>')
    d = F.leer_ficha(html)
    assert d["gtin"] == "7807910006596" and d["sku"] == "16773"
    assert (d["ingredientes"], d["porcion"], d["porcion_g"], d["porciones"], d["origen"]) == \
        ("arroz grado 2", "1/4 taza (50 g)", 50, 20, "Argentina")
    assert "portionsByContainer" not in d["nut"]
    n = F.nutrientes_de(d["nut"])
    assert n["energy_kcal"] == (363, 181.5) and n["protein"] == (6.4, 3.2) and n["sodium"] == (1250, 625)
    assert n["carbohydrate_available"] == (79.7, 39.85) and n["fiber"] == (None, None)   # "trazas" no es 0
    assert F.leer_ficha("<html>sin ficha</html>") is None

    # 2026-12-14: con Unimarc/Alvi en la exportación el lector se caía (KeyError: 'Unimarc'); ahora se saltan
    exp = tmp_path / "exp.json"
    exp.write_text(json.dumps({"campos": ["tienda", "ruta", "cat"], "cats": ["despensa"],
        "tiendas": {"Unimarc": {"base": "https://www.unimarc.cl"}, "Jumbo": {"base": "https://www.jumbo.cl"}},
        "p": [["Unimarc", "/arroz-u/p", 0], ["Jumbo", "/arroz-j/p", 0]]}), encoding="utf-8")
    class Falso:
        def __init__(self, base, pausa): self.base = base
        def get(self, url): return html
    viejo, F.I.Lector = F.I.Lector, Falso
    try: res = F.leer(str(exp), str(tmp_path / "f.jsonl"))
    finally: F.I.Lector = viejo
    assert res["leidas"] == 1 and res["con_tabla"] == 1 and res["pendientes"] == 0
    assert F.numero("<0,5") is None and F.numero("1.250,5") == 1250.5 and F.numero("0") == 0

    # archivo de fichas: unir lecturas (queda la más reciente) y anexarlas a la exportación de la app
    a, b = tmp_path / "a.jsonl", tmp_path / "b.jsonl"
    F.guardar_ordenado(a, {"/arroz/p": {"ruta": "/arroz/p", "tienda": "Jumbo", "fecha": "2026-12-01", "sin_ficha": True}})
    F.guardar_ordenado(b, {"/arroz/p": dict(d, ruta="/arroz/p", tienda="Jumbo", fecha="2026-12-04"),
                           "/otro/p": {"ruta": "/otro/p", "tienda": "Jumbo", "fecha": "2026-12-04"}})
    assert F.fusionar(a, b) == {"fichas": 2}
    data = {"campos": ["tienda", "ruta", "nombre"], "p": [["Jumbo", "/arroz/p", "Arroz"], ["Jumbo", "/otro/p", "Otro"],
                                                          ["Jumbo", "/nunca/p", "X"]]}
    assert X.anexar_etiquetas(data, a) == 1
    fila = dict(zip(data["campos"], data["p"][0]))
    assert fila["ean"] == "7807910006596"
    assert fila["etiqueta"] == [363, 6.4, 79.7, None, None, None, None, 1250, 50, 20]
    assert data["p"][1][-1] is None and data["p"][2][-2:] == [None, None]
    # QA 4.76: las filas de tiendas sin lector de fichas (Unimarc, Alvi) conservan su código de barras
    data["p"].append(["Unimarc", "/u/p", "U", "7801234567890", None])
    X.anexar_etiquetas(data, a)
    assert data["p"][3][data["campos"].index("ean")] == "7801234567890"

    # carga a la base
    _, _, extracted = built
    db = tmp_path / "fichas.db"
    build_db.build(str(extracted), str(db))
    con = sqlite3.connect(db)
    rid = con.execute("SELECT id FROM retailers WHERE name='Jumbo'").fetchone()[0]
    con.execute("INSERT INTO retailer_products(id,retailer_id,url,name,first_seen,last_seen) VALUES (1,?,?,?,?,?)",
                (rid, "https://www.jumbo.cl/arroz/p", "Arroz", "2026-12-04", "2026-12-04"))
    con.commit()
    con.close()
    st = F.cargar(str(db), a)
    assert st["productos_con_ficha"] == 1 and st["con_energia_por_100"] == 1
    assert F.cargar(str(db), a) == st                                          # idempotente
    con = sqlite3.connect(db)
    assert con.execute("SELECT gtin, portion_g FROM retailer_labels").fetchone() == ("7807910006596", 50)
    assert con.execute("SELECT per_100 FROM retailer_label_nutrients WHERE nutrient_code='fiber'").fetchone() is None
    con.close()


@pytest.mark.skipif(__import__("shutil").which("node") is None, reason="node no instalado")
def test_app_planner_respects_constraints():
    """Planificador: nunca elige recetas con alérgenos, estilo o equipamiento incompatibles, respeta el presupuesto,
    usa sobras en días sin cocina y da siempre el mismo resultado con los mismos datos."""
    html = HTML.read_text(encoding="utf-8")
    block = html[html.index("// PLANIFICADOR-INICIO"):html.index("// PLANIFICADOR-FIN")]
    # auditoría 10 (R21-AUD-10): el planificador lee los nutrientes con nutDato (definida fuera del bloque): se usa la de la app
    block = next(l for l in html.splitlines() if l.startswith("const nutDato =")) + "\n" + block
    js = """
function vencidoDesp(){ return false; } function despensaUtil(){ return S.despensa||[]; }   // QA fase 2: lo vencido no cuenta (stub)
const n = v => { const x = parseFloat(String(v).replace(",",".")); return isFinite(x) ? x : 0; };
const sinTildes = t => String(t||"").toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g,"");
const DIAS = ["Lunes","Martes","Miércoles","Jueves","Viernes","Sábado","Domingo"];
const hoyISO = () => "2026-12-04";
const A = {pollo:{id:"pollo",nombre:"Pollo",cat:"Carnes"}, mani:{id:"mani",nombre:"Mantequilla de maní",cat:"Frutos secos"},
  lenteja:{id:"lenteja",nombre:"Lentejas",cat:"Legumbres"}, avena:{id:"avena",nombre:"Avena",cat:"Cereales"},
  berenjena:{id:"berenjena",nombre:"Berenjena",nombreOriginal:"Eggplant, raw",cat:"Verduras"}, arroz:{id:"arroz",nombre:"Arroz",cat:"Cereales"}};
const R = [];
const mk = (id, momento, ing, kcal, prot, costo, pasos, min) => R.push({id, nombre:id, momento, porciones:1, ing:ing.map(a=>({alim:a,g:100})),
  pasos:pasos||["Mezcla."], minPrep:min||10, minCoc:0, _k:kcal, _p:prot, _c:costo});
for(let i=0;i<6;i++) mk("desayuno"+i, "desayuno", ["avena"], 450, 20, 600+i*50);
mk("desayuno-mani", "desayuno", ["avena","mani"], 600, 25, 300);
for(let i=0;i<8;i++) mk("plato"+i, i%2?"cena":"almuerzo", [i%3?"lenteja":"pollo","arroz"], 700, 40, 1500+i*120);
mk("plato-horno", "almuerzo", ["pollo"], 750, 55, 900, ["Hornea 40 minutos."]);
mk("plato-mani", "cena", ["pollo","mani"], 800, 50, 800);
mk("plato-berenjena", "almuerzo", ["berenjena","arroz"], 650, 15, 1400);
const S = {recetas:R, plan:{}, despensa:[],
  prefs:{franjas:["Desayuno","Almuerzo","Cena"], alergias:["maní","huevo"], estilo:"", disgustos:[], equipos:["Microondas"],
    diasCocina:[0,2,4,6], presupuesto:40000, reserva:10, minSemana:30, minFinde:60}};
const alimento = id => A[id];
const receta = id => R.find(r=>r.id===id);
const hogar = () => ({adultos:1, adolescentes:0, ninos:0});
const minutosReceta = r => (n(r.minPrep)||0)+(n(r.minCoc)||0) || null;
const despensaPorVencer = () => [];
const metas = () => ({kcal:2000, prot:110, fib:25});
const maxSemana = () => S.prefs.sinLimite ? null : Math.max(0, n(S.prefs.presupuesto));   // QA fase 3 (stub)
const reservaSemanal = () => S.prefs.reserva==null ? 10 : n(S.prefs.reserva);   // QA fase 3 (stub)
const margenPlanificador = reservaSemanal;   // 8.ª ronda: el planificador usa su meta (sin reserva elegida, 90 % del máximo), el mismo valor de antes (stub)
var F3 = {huellaPerfil: () => "{}"};   // QA fase 3 (stub: huella del perfil)
const calculaReceta = r => ({porPorcion:{kcal:r._k, prot:r._p, carb:50, fib:8}, costoPorcion:r._c, sinPrecio:[], faltan:[]});
""" + _globales_seguridad(html) + block + """
const a = planificaSemana("equilibrado"), b = planificaSemana("equilibrado"), e = planificaSemana("economico");
S.prefs.estilo = "vegetariana"; const v = planificaSemana("equilibrado");
console.log(JSON.stringify({a, igual: JSON.stringify(a.plan)===JSON.stringify(b.plan), eco: e.resumen.costo,
  veg: Object.values(v.plan).map(s=>s.rec), compBerenjena: compatibilidad(receta("plato-berenjena")),
  aprov: (()=>{ S.prefs.estilo = ""; const con = planificaSemana("economico").resumen.nCompra;
    PLAN_PESOS.economico.aprov = 0; const sin = planificaSemana("economico").resumen.nCompra; return [con, sin]; })()}));"""
    r = json.loads(subprocess.run(["node", "-"], input=js, check=True, capture_output=True, text=True).stdout)
    plan, res = r["a"]["plan"], r["a"]["resumen"]
    elegidas = {s["rec"] for s in plan.values()}
    assert not elegidas & {"desayuno-mani", "plato-mani", "plato-horno"}          # alergia y horno: nunca
    assert r["compBerenjena"]["ok"] is True                                        # "eggplant" no es huevo
    assert len(plan) == 21 and r["igual"] is True                                  # semana completa y reproducible
    assert res["costo"] <= res["maximo"] and r["eco"] <= res["costo"] + 1          # económico no sale más caro
    sobras = {k: s for k, s in plan.items() if s.get("sobraDe") is not None}
    assert {k.split("|")[0] for k in sobras} == {"1", "3", "5"}                    # martes, jueves y sábado comen sobras
    assert all(plan[f'{s["sobraDe"]}|{k.split("|")[1]}']["rec"] == s["rec"] for k, s in sobras.items())
    # 13.ª ronda (R12-02): «Mantequilla de maní» anotada a mano (sin ingredientes) es además de composición DESCONOCIDA: las 2
    # recetas con maní suman ese motivo; los demás descartes no cambian.
    desc = {k: v for k, v in res["descartes"].items() if k.startswith("composición desconocida (Mantequilla de maní)")}
    assert {k: v for k, v in res["descartes"].items() if k not in desc} == {"contiene maní": 2, "necesita horno": 1}
    assert list(desc.values()) == [2]
    assert r["aprov"][0] <= r["aprov"][1]                                          # §22: menos ingredientes distintos
    assert all(x.startswith(("desayuno", "plato")) and "pollo" not in x for x in r["veg"]) and \
        not set(r["veg"]) & {"plato0", "plato3", "plato6"}                         # vegetariana: sin recetas con pollo



@pytest.mark.skipif(__import__("shutil").which("node") is None, reason="node no instalado")
def test_app_planner_almuerzo_con_ensalada_y_reparto():
    """§49: almuerzo = plato de fondo + ensalada (si el fondo ya trae ensalada, no se agrega otra); las ensaladas de
    acompañamiento nunca ocupan el lugar del plato de fondo. §48: el almuerzo no queda chico (reparto por comida)."""
    html = HTML.read_text(encoding="utf-8")
    block = html[html.index("// PLANIFICADOR-INICIO"):html.index("// PLANIFICADOR-FIN")]
    # auditoría 10 (R21-AUD-10): el planificador lee los nutrientes con nutDato (definida fuera del bloque): se usa la de la app
    block = next(l for l in html.splitlines() if l.startswith("const nutDato =")) + "\n" + block
    js = """
function vencidoDesp(){ return false; } function despensaUtil(){ return S.despensa||[]; }   // QA fase 2: lo vencido no cuenta (stub)
const n = v => { const x = parseFloat(String(v).replace(",",".")); return isFinite(x) ? x : 0; };
const sinTildes = t => String(t||"").toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g,"");
const DIAS = ["Lunes","Martes","Miércoles","Jueves","Viernes","Sábado","Domingo"];
const hoyISO = () => "2026-12-07";
const A = {pollo:{id:"pollo",nombre:"Pollo",cat:"Carnes"}, avena:{id:"avena",nombre:"Avena",cat:"Cereales"},
  lechuga:{id:"lechuga",nombre:"Lechuga",cat:"Verduras"}, arroz:{id:"arroz",nombre:"Arroz",cat:"Cereales"}};
const R = [];
const mk = (id, nombre, momento, ing, kcal, prot, costo) => R.push({id, nombre, momento, porciones:1, ing:ing.map(a=>({alim:a,g:100})),
  pasos:["Mezcla."], minPrep:10, minCoc:0, _k:kcal, _p:prot, _c:costo});
for(let i=0;i<7;i++) mk("des"+i, "Desayuno "+i, "desayuno", ["avena"], 450, 20, 500+i*10);
for(let i=0;i<7;i++) mk("chico"+i, "Plato chico "+i, "almuerzo", ["pollo"], 250, 18, 600+i*10);      // barato pero chico
for(let i=0;i<7;i++) mk("fondo"+i, "Plato de fondo "+i, "almuerzo", ["pollo","arroz"], 700, 40, 1300+i*10);
mk("fondo-ens", "Pollo con arroz y ensalada chilena", "almuerzo", ["pollo","arroz","lechuga"], 750, 42, 1250);
for(let i=0;i<7;i++) mk("cena"+i, "Cena "+i, "cena", ["pollo","arroz"], 600, 35, 1200+i*10);
for(let i=0;i<6;i++) mk("ens"+i, "Ensalada "+i, "ensalada", ["lechuga"], 60, 2, 250+i*10);
for(let i=0;i<4;i++) mk("sopa"+i, "Crema de zapallo "+i, "cena", ["lechuga"], 180, 6, 400+i*10);
for(let i=0;i<4;i++) mk("pos"+i, "Postre "+i, "postre", ["avena"], 90, 2, 200+i*10);
const S = {recetas:R, plan:{}, despensa:[], perfil:{peso:70},
  prefs:{franjas:["Desayuno","Almuerzo","Ensalada","Cena"], alergias:[], estilo:"", disgustos:[], equipos:["Microondas"],
    diasCocina:[0,1,2,3,4,5,6], presupuesto:60000, reserva:10, minSemana:30, minFinde:60}};
const alimento = id => A[id];
const receta = id => R.find(r=>r.id===id);
const hogar = () => ({adultos:1, adolescentes:0, ninos:0});
const minutosReceta = r => (n(r.minPrep)||0)+(n(r.minCoc)||0) || null;
const despensaPorVencer = () => [];
const metas = () => ({kcal:2000, prot:110, fib:25});
const maxSemana = () => S.prefs.sinLimite ? null : Math.max(0, n(S.prefs.presupuesto));   // QA fase 3 (stub)
const reservaSemanal = () => S.prefs.reserva==null ? 10 : n(S.prefs.reserva);   // QA fase 3 (stub)
const margenPlanificador = reservaSemanal;   // 8.ª ronda: el planificador usa su meta (sin reserva elegida, 90 % del máximo), el mismo valor de antes (stub)
var F3 = {huellaPerfil: () => "{}"};   // QA fase 3 (stub: huella del perfil)
const calculaReceta = r => ({porPorcion:{kcal:r._k, prot:r._p, carb:50, fib:8}, costoPorcion:r._c, sinPrecio:[], faltan:[]});
""" + _globales_seguridad(html) + block + """
const p1 = planificaSemana("equilibrado").plan;
S.prefs.franjas = ["Desayuno","Entrada","Almuerzo","Ensalada","Postre","Cena"]; S.prefs.sopaFrec = "aveces"; S.prefs.postreFrec = "todos";
console.log(JSON.stringify([p1, planificaSemana("equilibrado").plan]));"""
    plan, plan2 = json.loads(subprocess.run(["node", "-"], input=js, check=True, capture_output=True, text=True).stdout)
    for d in range(7):                                                             # §49.2 sopa algunos días, postre todos
        assert (f"{d}|Entrada" in plan2) == (d in (0, 2, 4)), d
        assert d not in (0, 2, 4) or plan2[f"{d}|Entrada"]["rec"].startswith("sopa")
        assert plan2[f"{d}|Postre"]["rec"].startswith("pos") and plan2[f"{d}|Almuerzo"]["rec"].startswith("fondo")
    for d in range(7):
        alm = plan[f"{d}|Almuerzo"]["rec"]
        assert alm.startswith("fondo"), (d, alm)                                   # nunca un plato chico ni una ensalada
        ens = plan.get(f"{d}|Ensalada")
        if alm == "fondo-ens":
            assert ens is None                                                     # ya trae su ensalada
        else:
            assert ens and ens["rec"].startswith("ens"), (d, ens)                  # fondo + ensalada
        assert not plan[f"{d}|Cena"]["rec"].startswith("ens")

def test_own_recipes_are_marked_and_complete(built):
    """§16: las recetas propias quedan como propuesta pendiente de revisión, con ingredientes que existen
    en el catálogo (con kcal), pasos, nombres e ids únicos, y sin valores nutricionales escritos a mano."""
    _, _, extracted = built
    rec = json.loads((extracted / "recetario.json").read_text(encoding="utf-8"))["recetas"]
    cat = {r["i"]: r for r in catalog(extracted)}
    propias = [r for r in rec if r["id"].startswith("casa:")]
    assert len(propias) >= 90
    assert len({r["id"] for r in rec}) == len(rec)
    assert len({r["nombre"].lower() for r in rec}) == len(rec)
    for r in propias:
        assert r["origen"] == "propuesta-ia" and r["revisada"] is False, r["id"]
        assert r["pasos"] and r["ing"] and r["porciones"] > 0, r["id"]
        assert all(i["ref"] in cat and cat[i["ref"]].get("k") is not None and i["g"] > 0 for i in r["ing"]), r["id"]
        assert not ({"kcal", "prot", "nutricion"} & set(r)), r["id"]
        # §19: sin fotos de licencia dudosa; solo se admiten las del propietario (hechas por él con ChatGPT, 2026-12-10)
        assert "img" not in r or (r["img"].startswith("datos/fotos_propias/") and r["credito"]["autor"] == "Propietario"), r["id"]
    berenjena = next(r for r in cat.values() if r["n"] == "Berenjena, crudo")
    assert berenjena["c"] == "Verduras"                                            # no es huevo


@pytest.mark.skipif(__import__("shutil").which("node") is None, reason="node no instalado")
def test_app_recipe_import_and_timer():
    """§32 pegar receta: reconoce nombre, porciones, ingredientes con unidades (g, kg, taza, cucharada, unidades)
    y pasos; lo que no tiene gramos queda sin gramos (no se inventa). §31: minutos del paso para el temporizador."""
    html = HTML.read_text(encoding="utf-8")
    bloque = html[html.index("// IMPORTA-INICIO"):html.index("// IMPORTA-FIN")]
    timer = html[html.index("// TIMER-INICIO"):html.index("// TIMER-FIN")]
    js = """
const n = v => { const x = parseFloat(String(v).replace(",",".")); return isFinite(x) ? x : 0; };
const plano = t => String(t==null?"":t).toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g,"");
const sinTildes = plano;
const palabrasDe = t => plano(t).match(/[a-z0-9]+/g) || [];
const raizDe = w => w.length > 4 ? w.replace(/(es|s)$/,"").replace(/[ao]$/,"") : w;
const S = {alimentos:[{id:"h", nombre:"Huevo, entero, crudo", gramosPorUnidad:50}, {id:"a", nombre:"Arroz, blanco, crudo"},
  {id:"j", nombre:"Jurel en conserva en aceite"}, {id:"l", nombre:"Leche, entera"}, {id:"z", nombre:"Zapallo, crudo"}]};
const CAT = [{i:"c1", n:"Aceite, canola"}, {i:"c2", n:"Sal de mesa"}];
const buscaCatalogo = (q, max) => CAT.filter(x => palabrasDe(x.n).map(raizDe).includes(raizDe(palabrasDe(q)[0]||"")));
""" + bloque + timer + """
const r = leeRecetaTexto(`Arroz con huevo
Rinde 3 porciones
Ingredientes
- 200 g de arroz
- 3 huevos
- 1 cucharada de aceite
- 1/2 taza de leche
- 1 zapallo chico
- Sal a gusto
Preparación
1. Cuece el arroz 18 minutos.
2. Fríe los huevos.`);
console.log(JSON.stringify({nombre:r.nombre, porciones:r.porciones, pasos:r.pasos,
  ing:r.ing.map(x=>[x.enc ? (x.enc.a ? x.enc.a.id : x.enc.x.i) : null, x.g, x.aprox]),
  min:[minutosEnPaso("Cocina 8 minutos destapado."), minutosEnPaso("Hornea 25 a 30 min."), minutosEnPaso("Sirve."), minutosEnPaso("Deja 600 minutos")]}));
"""
    r = json.loads(subprocess.run(["node", "-"], input=js, check=True, capture_output=True, text=True).stdout)
    assert r["nombre"] == "Arroz con huevo" and r["porciones"] == 3
    assert r["pasos"] == ["Cuece el arroz 18 minutos.", "Fríe los huevos."]
    assert r["ing"] == [["a", 200, False], ["h", 150, True], ["c1", 15, True], ["l", 100, True],
                        ["z", None, False], ["c2", None, False]]                   # aceite ≠ "jurel en aceite"
    assert r["min"] == [8, 30, None, None]


def test_app_aportes_micros():
    """§33 lo bueno de lo que comes: % del Valor Diario por alimento; sin dato no cuenta (nunca 0)."""
    html = HTML.read_text(encoding="utf-8")
    bloque = html[html.index("// APORTES-INICIO"):html.index("// APORTES-FIN")]
    js = """
const VD_MICROS = {ca:1300, fe:18, mg:420, po:4700, zn:11, vc:90, va:900, vd:20, b12:2.4, fol:400};
""" + bloque + """
const zan = {id:"z", nombre:"Zanahoria, cruda", micro:{va:835, vc:5.9, ca:33}};
const len = {id:"l", nombre:"Lentejas, cocidas", micro:{fe:3.3, fol:181, va:null}};
const sin = {id:"s", nombre:"Sin datos", micro:null};
const ap = aportesMicros([{a:zan, g:100, donde:"almuerzo"}, {a:len, g:200, donde:"cena"}, {a:sin, g:500, donde:"cena"}]);
console.log(JSON.stringify(ap.map(x => [x.k, Math.round(x.pct), x.a.id, x.donde])));
"""
    r = json.loads(subprocess.run(["node", "-"], input=js, check=True, capture_output=True, text=True).stdout)
    assert r[0] == ["va", 93, "z", "almuerzo"]      # 835/900, ordenado de mayor a menor
    assert r[1] == ["fol", 91, "l", "cena"]         # 181·2/400
    d = {k: (p, a) for k, p, a, _ in r}
    assert d["va"] == (93, "z") and d["fe"] == (37, "l") and d["vc"] == (7, "z") and d["ca"] == (3, "z")
    assert "b12" not in d and "zn" not in d          # nadie tiene dato: no aparece (no se muestra 0)


def test_app_conservacion():
    """Conservación por alimento (tabla FDA): clasificación, traducción de tiempos y plazo máximo; sin dato = nada."""
    html = HTML.read_text(encoding="utf-8")
    bloque = html[html.index("// CONSERVA-INICIO"):html.index("// CONSERVA-FIN")]
    js = """
const n = v => { const x = parseFloat(String(v).replace(",",".")); return isFinite(x) ? x : 0; };
const plano = t => String(t==null?"":t).toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g,"");
""" + bloque + """
const casos = ["Huevos", "Huevo, entero, crudo", "Huevo duro", "Pollo, pechuga, carne sola, crudo", "Pollo entero",
  "Carne de res, molida, 80% magra", "Jurel en conserva en aceite", "Jurel en conserva en aceite|abierto", "Salmón",
  "Merluza", "Jamón de pierna laminado", "Vienesas|abierto", "Chuleta de cerdo", "Posta negra", "Leche, entera",
  "Pulpa de mango", "Pechuga de pavo", "Pechuga de pavo laminada", "Lentejas, cocidas", "Tocino", "Cazuela de vacuno"];
console.log(JSON.stringify({
  c: casos.map(x => { const [nom, ab] = x.split("|"); return claveConserva(nom, !!ab); }),
  t: [tiempoES("3 - 5 weeks"), tiempoES("Don't freeze"), tiempoES("1 year"), tiempoES("Drained, 1 month"), tiempoES("9 months"), tiempoES("1 day")],
  p: [plazoMax("3 - 5 weeks"), plazoMax("1 - 2 days"), plazoMax("6 - 12 months"), plazoMax("Don't freeze")],
  s: [sumaPlazo("2026-12-04", {n:5, u:"d"}), sumaPlazo("2026-12-04", {n:2, u:"m"})],
  filas: Object.keys(CONSERVA).length}));
"""
    r = json.loads(subprocess.run(["node", "-"], input=js, check=True, capture_output=True, text=True).stdout)
    assert r["c"] == ["huevo_cascara", "huevo_cascara", "huevo_duro", "ave_presas", "ave_entera", "molida",
                      None, "conserva_mar_abierta", "pescado_graso", "pescado_magro", "jamon_laminas", "vienesas_abierto",
                      "chuletas", "bistec", None, None, "ave_presas", "fiambre_cerrado", None, "tocino", "sopa_guiso"]
    assert r["t"] == ["3 a 5 semanas", "no congelar", "1 año", "escurrida, 1 mes", "9 meses", "1 día"]
    assert r["p"] == [{"n": 35, "u": "d"}, {"n": 2, "u": "d"}, {"n": 12, "u": "m"}, None]
    assert r["s"] == ["2026-12-09", "2027-02-04"]
    assert r["filas"] == 46


def test_recetas_fitness():
    """Las 500 recetas fitness: nombres únicos, ingredientes conocidos y presentes en la app."""
    import importlib, json, pathlib, sys
    raiz = pathlib.Path(__file__).resolve().parents[1]
    sys.path.insert(0, str(raiz / "data" / "recetas"))
    R = importlib.import_module("fitness").R
    ing = json.loads((raiz / "data" / "recetas" / "ingredientes.json").read_text(encoding="utf-8"))
    assert len(R) == 500 and len({r[1] for r in R}) == 500 and len({r[0] for r in R}) == 500
    assert all(p.split(":")[0].strip() in ing for r in R for p in r[7].split(","))
    assert all(r[6] == "fitness" and r[8] for r in R)
    html = datos_app.archivo_datos(raiz / "app" / "Mi alimentacion v1.4.html").read_text(encoding="utf-8")   # 7.ª ronda: datos aparte
    assert html.count('"id":"casa:fit-') == 500


def test_recetas_fitness2():
    """Segunda tanda fitness: 500 más, sin nombres repetidos con la primera."""
    import importlib, json, pathlib, sys
    raiz = pathlib.Path(__file__).resolve().parents[1]
    sys.path.insert(0, str(raiz / "data" / "recetas"))
    R1 = importlib.import_module("fitness").R
    R2 = importlib.import_module("fitness2").R
    ing = json.loads((raiz / "data" / "recetas" / "ingredientes.json").read_text(encoding="utf-8"))
    assert len(R2) == 500 and len({r[1] for r in R1 + R2}) == 1000 and len({r[0] for r in R1 + R2}) == 1000
    assert all(p.split(":")[0].strip() in ing for r in R2 for p in r[7].split(","))
    html = datos_app.archivo_datos(raiz / "app" / "Mi alimentacion v1.4.html").read_text(encoding="utf-8")   # 7.ª ronda: datos aparte
    assert html.count('"id":"casa:fit2-') == 500


def test_historial_precios_solo_cambios(tmp_path):
    """El historial guarda la foto inicial y después solo cambios, nuevos y retirados (precio desconocido = vacío)."""
    import importlib.util
    spec = importlib.util.spec_from_file_location("hp", ROOT / "scripts" / "historial_precios.py")
    hp = importlib.util.module_from_spec(spec); spec.loader.exec_module(hp)
    campos = ["tienda", "ruta", "ean", "precio", "precio_normal", "precio_tarjeta"]
    def foto(nombre, fecha, filas):
        f = tmp_path / nombre
        f.write_text(json.dumps({"generado": fecha, "campos": campos, "p": filas}), encoding="utf-8")
        return f
    a = foto("a.json", "2026-12-01", [["Jumbo", "/a", "1", 1000, None, None], ["Jumbo", "/b", "2", 500, None, None],
                                      ["Santa Isabel", "/c", "3", 700, None, None]])
    b = foto("b.json", "2026-12-02", [["Jumbo", "/a", "1", 900, 1000, None], ["Jumbo", "/d", "4", 300, None, None]])
    car = tmp_path / "hist"
    assert hp.main("no-existe", a, car) == 3
    assert hp.main(a, b, car) == 3          # /a cambió, /d nuevo, /b retirado; Santa Isabel no se leyó: no cuenta
    assert hp.main(b, b, car) == 0
    import csv as _csv
    filas = list(_csv.DictReader(open(car / "2026-12.csv", encoding="utf-8")))
    ev = {(f["ruta"], f["evento"]) for f in filas if f["fecha"] == "2026-12-02"}
    assert ev == {("/a", "cambio"), ("/d", "nuevo"), ("/b", "retirado")}
    assert [f["precio"] for f in filas if f["evento"] == "retirado"] == [""]


def test_lector_smu_lee_productos_de_la_pagina():
    """Unimarc/Alvi: los productos vienen en __NEXT_DATA__ (dehydratedState); precio desconocido = None, nunca 0."""
    import importlib.util
    spec = importlib.util.spec_from_file_location("smu", ROOT / "scripts" / "lector_smu.py")
    smu = importlib.util.module_from_spec(spec); spec.loader.exec_module(smu)
    nd = {"props": {"pageProps": {"dehydratedState": {"queries": [{"state": {"data": {"x": 1}}}, {"state": {"data": {
        "availableProducts": [
            {"item": {"nameComplete": "Palta hass malla 1 Kg", "ean": "2050003852524", "brand": "Frutas Y Verduras",
                      "sku": "280", "detailUrl": "/product/palta-hass-malla-1-kg"},
             "sellers": [{"price": 3500, "listPrice": 3550}], "price": {"ppumListPrice": "$3.550 x Kg"}},
            {"item": {"name": "Sin precio", "sku": "9"}, "sellers": [{"price": 0}], "price": {}}]}}}]}}}}
    html = f'<html><script id="__NEXT_DATA__" type="application/json">{json.dumps(nd)}</script></html>'
    ps = smu.productos_de(smu.next_data(html))
    assert len(ps) == 2
    f = smu.fila(ps[0], "Unimarc", "frutas-y-verduras", "2026-12-10")
    assert (f["precio"], f["precio_normal"], f["precio_medida"], f["medida"], f["ruta"]) == (3500, 3550, 3550, "kg", "/product/palta-hass-malla-1-kg")
    g = smu.fila(ps[1], "Unimarc", "x", "2026-12-10")
    assert g["precio"] is None and g["precio_normal"] is None
    assert smu.plata("$1.495") == 1495 and smu.plata("") is None and smu.plata(0) is None
    assert smu.NO_ALIMENTOS.search("/category/aseo-y-limpieza") and not smu.NO_ALIMENTOS.search("/category/despensa")
    h = smu.fila({"nameComplete": "Arroz grado 2 1 kg", "brand": "Tucapel", "ean": "780", "itemId": "55",
                  "detailUrl": "/arroz/p", "sellers": [{"price": 1290, "listPrice": 1290}]}, "Alvi", "abarrotes", "2026-12-10")
    assert (h["nombre"], h["marca"], h["ean"], h["sku"], h["precio"], h["precio_normal"]) == ("Arroz grado 2 1 kg", "Tucapel", "780", "55", 1290, None)


def test_agrega_smu_a_la_app(tmp_path):
    """Unimarc/Alvi se suman al JSON de la app sin tocar Jumbo; sin precio no se agrega; tamaño desde el nombre."""
    import importlib.util
    spec = importlib.util.spec_from_file_location("ag", ROOT / "scripts" / "agrega_smu_app.py")
    ag = importlib.util.module_from_spec(spec); spec.loader.exec_module(ag)
    campos = ["tienda", "ruta", "nombre", "marca", "cat", "precio", "precio_normal", "precio_tarjeta", "tamano", "unidad",
              "disponible", "precio_medida", "medida", "alimento", "enlace", "ean", "etiqueta"]
    app = tmp_path / "s.json"
    app.write_text(json.dumps({"version": "v", "generado": "2026-12-09", "tiendas": {"Jumbo": {"base": "b", "fecha": "2026-12-09"}},
                               "cats": ["despensa"], "campos": campos,
                               "p": [["Jumbo", "/x/p", "Arroz 1 kg", "", 0, 1000, None, None, 1000, "g", 1, 1000, "kg", None, None, "780", None],
                                     ["Unimarc", "/viejo/p", "Viejo", "", 0, 1, None, None, None, None, 1, None, None, None, None, None, None]]}),
                   encoding="utf-8")
    smu = tmp_path / "smu"; smu.mkdir()
    (smu / "unimarc.jsonl").write_text("\n".join(json.dumps(x) for x in [
        {"tienda": "Unimarc", "ruta": "/arroz/p", "nombre": "Arroz grado 2 1 kg", "marca": "Tucapel", "ean": "780",
         "precio": 1290, "precio_normal": 1490, "precio_medida": 1290, "medida": "kg", "categoria": "/category/despensa", "fecha": "2026-12-10",
         "escalones": [[1, 1290], [3, 1190]]},
        {"tienda": "Unimarc", "ruta": "/sin/p", "nombre": "Sin precio", "precio": None, "categoria": "/category/despensa", "fecha": "2026-12-10"}]),
        encoding="utf-8")
    assert ag.run(app, smu) == 1
    d = json.loads(app.read_text(encoding="utf-8"))
    filas = [dict(zip(campos, r)) for r in d["p"]]
    assert [f["tienda"] for f in filas] == ["Jumbo", "Unimarc"]          # la fila vieja de Unimarc se reemplaza
    u = filas[1]
    assert (u["tamano"], u["unidad"], u["medida"], u["precio_normal"], u["ean"], d["cats"][u["cat"]]) == (1000, "g", "kg", 1490, "780", "despensa")
    assert d["tiendas"]["Unimarc"] == {"base": "https://www.unimarc.cl", "fecha": "2026-12-10"}
    esc = dict(zip(d["campos"], d["p"][1]))["escalones"]
    assert d["campos"][-1] == "escalones" and esc == [[3, 1190]] and len(d["p"][0]) == len(d["campos"])


def test_lector_smu_precios_por_cantidad():
    """Alvi 'priceSteps': [[desde, precio c/u]] ordenado; lo que no se entiende se descarta."""
    import importlib.util
    spec = importlib.util.spec_from_file_location("ls", ROOT / "scripts" / "lector_smu.py")
    ls = importlib.util.module_from_spec(spec); spec.loader.exec_module(ls)
    p = {"priceSteps": [{"promotionalPrice": 1390, "minQuantity": 3, "percentualDiscount": 32, "ppum": "$1.544 x L"},
                        {"promotionalPrice": 1450, "minQuantity": 1, "percentualDiscount": 29}, {"raro": 1}, "x"]}
    assert ls.escalones(p) == [[1, 1450], [3, 1390]]
    assert ls.escalones({}) is None and ls.escalones({"priceSteps": []}) is None


@pytest.mark.skipif(__import__("shutil").which("node") is None, reason="node no instalado")
def test_app_comida_por_texto():
    """Escribir lo que comí: separa por comida y por coma, usa los gramos escritos (también entre paréntesis);
    hojas, tapitas o porciones quedan sin gramos para que la persona los escriba (no se inventa un peso)."""
    html = HTML.read_text(encoding="utf-8")
    bloque = html[html.index("// IMPORTA-INICIO"):html.index("// IMPORTA-FIN")]
    comida = html[html.index("// COMIDA-TEXTO-INICIO"):html.index("// COMIDA-TEXTO-FIN")]
    js = """
const n = v => { const x = parseFloat(String(v).replace(",",".")); return isFinite(x) ? x : 0; };
const plano = t => String(t==null?"":t).toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g,"");
const palabrasDe = t => plano(t).match(/[a-z0-9]+/g) || [];
const raizDe = w => w.length > 4 ? w.replace(/(es|s)$/,"").replace(/[ao]$/,"") : w;
const FRANJAS = ["Desayuno","Colación","Almuerzo","Once","Cena"];
const S = {alimentos:[{id:"h", nombre:"Huevo, entero, crudo", gramosPorUnidad:50}, {id:"p", nombre:"Pan, 100% integral"},
  {id:"l", nombre:"Leche, entera"}, {id:"c", nombre:"Lechuga, hoja verde, cruda", gramosPorUnidad:360}, {id:"g", nombre:"Garbanzos, en conserva"},
  {id:"y", nombre:"Yogur, natural"}, {id:"d", nombre:"Durazno, crudo", gramosPorUnidad:150}]};
const buscaCatalogo = () => [];
""" + bloque + comida + """
const f = leeComidaTexto(`Desayuno: 2 huevos (120 g), 2 tapitas de pan integral, 100 ml de leche, 2 hojas de lechuga
Almuerzo: 230 g de garbanzos y 1 yogur
4 duraznos
cena 2 huevos`, "Once");
console.log(JSON.stringify(f.map(x => [x.franja, x.enc ? x.enc.a.id : null, x.g, x.pieza])));
"""
    r = json.loads(subprocess.run(["node", "-"], input=js, check=True, capture_output=True, text=True).stdout)
    assert r == [["Desayuno", "h", 120, False], ["Desayuno", "p", None, True], ["Desayuno", "l", 100, False],
                 ["Desayuno", "c", None, True],                                    # no 2 × 360 g de lechuga
                 ["Almuerzo", "g", 230, False], ["Almuerzo", "y", None, False],
                 ["Almuerzo", "d", 600, False],                                    # sin "Comida:" sigue la anterior
                 ["Cena", "h", 100, False]]                                        # dictado sin dos puntos


@pytest.mark.skipif(__import__("shutil").which("node") is None, reason="node no instalado")
def test_app_sobras_en_el_plan():
    """§22 sobras: van desde hoy, una comida por día, sin pasar la fecha de vencimiento ni pisar lo fijado (📌)."""
    html = HTML.read_text(encoding="utf-8")
    bloque = html[html.index("// SOBRAS-INICIO"):html.index("// SOBRAS-FIN")]
    js = """
const n = v => { const x = parseFloat(String(v).replace(",",".")); return isFinite(x) ? x : 0; };
function fechaMenos(iso, k){ const d = new Date(iso+"T12:00:00"); d.setDate(d.getDate()-k); return d.toISOString().slice(0,10); }
""" + bloque + """
const plan = {"2|Almuerzo": {rec:"fijada", fijo:true}};
const u = colocaSobras(plan, [{id:"s1", rec:"porotos", porciones:5, vence:"2026-12-11"}, {id:"s2", rec:"cazuela", porciones:1, vence:null}],
  ["Desayuno","Almuerzo","Cena"], 2, "2026-12-07", 2);
console.log(JSON.stringify({plan: Object.fromEntries(Object.entries(plan).map(([k,s]) => [k, [s.rec, s.porciones || null, !!s.sobraCasa]])), u}));
"""
    r = json.loads(subprocess.run(["node", "-"], input=js, check=True, capture_output=True, text=True).stdout)
    # hoy = miércoles 9 (2); el almuerzo del miércoles está fijado → porotos a la cena; vencen el viernes 11 (último día)
    assert r["plan"] == {"2|Almuerzo": ["fijada", None, False], "2|Cena": ["porotos", 2, True], "3|Almuerzo": ["porotos", 2, True],
                         "4|Almuerzo": ["porotos", 1, True], "3|Cena": ["cazuela", 1, True]}
    assert r["u"] == {"s1": 5, "s2": 1}


def test_app_inicio_anillos_e_iconos():
    """Inicio: el anillo se llena según lo comido y no pasa del 100 %; Despensa: ícono según el producto."""
    html = HTML.read_text(encoding="utf-8")
    inicio = html[html.index("/* INICIO-DISENO-INICIO"):html.index("/* INICIO-DISENO-FIN")]
    iconos = html[html.index("/* ICONOS-INICIO"):html.index("/* ICONOS-FIN")]
    js = """
const r0 = x => Math.round(x), esc = s => String(s);
const sinTildes = s => String(s).normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").toLowerCase();
const alimento = id => id==="x" ? {cat:"Pescados"} : null;
""" + inicio + iconos + """
const off = svg => { const m = svg.match(/stroke-dasharray="([\\d.]+)" stroke-dashoffset="([\\d.]+)"/); return m ? +(1 - m[2]/m[1]).toFixed(2) : 0; };
console.log(JSON.stringify({
  mitad: off(anilloSVG({v:50, meta:100}, 100, 10)), lleno: off(anilloSVG({v:300, meta:100}, 100, 10)),
  pasa: anilloSVG({v:300, meta:100, tope:true}, 100, 10).includes("pasa"), sinMeta: off(anilloSVG({v:30, meta:null}, 100, 10)),
  textos: [textoAnillo("kcal",{v:1500,meta:2000}), textoAnillo("kcal",{v:2200,meta:2000}), textoAnillo("prot",{v:170,meta:160}), textoAnillo("mov",{v:0,meta:null})],
  iconos: [iconoProducto("Huevos"), iconoProducto("Pechuga de pollo"), iconoProducto("Lentejas"), iconoProducto("Palta hass"),
           iconoProducto("Cosa rara"), iconoProducto("Cosa rara","x"), iconoProducto("Pan de molde"), iconoProducto("Papas")]}));
"""
    r = json.loads(subprocess.run(["node", "-"], input=js, check=True, capture_output=True, text=True).stdout)
    assert r["mitad"] == 0.5 and r["lleno"] == 1 and r["pasa"] is True and r["sinMeta"] == 0
    assert r["textos"] == ["te quedan 500 kcal", "200 kcal sobre la meta", "¡meta cumplida!", "hoy no tienes rutina"]
    assert r["iconos"] == ["🥚", "🍗", "🫘", "🥑", None, "🐟", "🍞", "🥔"]


@pytest.mark.skipif(__import__("shutil").which("node") is None, reason="node no instalado")
def test_app_menu_mas_barato():
    """Menú más barato que cumpla las metas: precio sin tarjeta de la tienda, productos por alimento (sin enlatados en
    legumbres, sin pechuga con hueso), huevos y atún por pieza, y el símplex da el mínimo exacto (comparado a mano)."""
    html = HTML.read_text(encoding="utf-8")
    pm = html[html.index("function porMedida(x){"):html.index("// MENU-BARATO-INICIO")]
    bloque = html[html.index("// MENU-BARATO-INICIO"):html.index("// MENU-BARATO-FIN")]
    # auditoría 12 (R23-AUD-09): el menú más barato lee los nutrientes con nutDato (definida fuera del bloque): se usa la de la app, como arriba
    bloque = next(l for l in html.splitlines() if l.startswith("const nutDato =")) + "\n" + bloque
    js = """
const n = v => { const x = parseFloat(String(v).replace(",",".")); return isFinite(x) ? x : 0; };
const normaliza = s => String(s||"").toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").trim();
const medidaDe = x => x.pm > 0 && x.med ? x.med : (x.u==="g" ? "kg" : x.u==="ml" ? "l" : "un");
""" + pm + bloque + """
const out = {};
// Jumbo informa el precio por litro con su tarjeta: leche $1.000 (tarjeta $750) → $1.000 el litro, no $750
out.leche = porMedida({precio:1000, tarjeta:750, tam:1000, u:"ml", pm:750, med:"l"});
out.huevo = porMedida({precio:3190, tarjeta:2790, tam:12, u:"un", pm:233, med:"un"});
out.granel = porMedida({precio:4041, tarjeta:3600, tam:1, u:"un", pm:4000, med:"kg"});     // sin tamaño comparable: se escala
out.normal = porMedida({precio:2490, tam:1000, u:"g", pm:2490, med:"kg"});
// símplex: min x+y con x+2y>=4, 3x+y>=6 → (1,6; 1,2); sin solución → null
out.lp = simplexMin([1,1],[{a:[1,2],op:">=",b:4},{a:[3,1],op:">=",b:6}],[10,10]).map(v=>Math.round(v*1000)/1000);
out.lp2 = simplexMin([1],[{a:[1],op:">=",b:5}],[3]);
const nut = (k,p,g,fi) => ({k,p,g,h:0,fi});
const P = (nombre, precio, tam, u, pm, med, et) => ({nombre, precio, tam, u, pm, med, et, disp:1, pk: porMedida({precio, tam, u, pm, med})});
const items = [
  P("Lentejas 6 mm Marca 1 kg", 2490, 1000, "g", 2490, "kg", [352,24.6,52,1.1,null,2,10.7,6,100,10]),
  P("Lentejas 230 g drenado, 390 g neto", 990, 390, "g", 2538, "kg", [116,9,20,0.4,null,0,4,200,100,2]),
  P("Pechuga de Pollo Entera kg", 4490, 1, "un", 4490, "kg", [172,20.9,0,9.3,null,0,0,60,100,null]),
  P("Pechuga Deshuesada de Pollo kg", 6590, 1, "un", 6590, "kg", [105,21.7,0,2,null,0,0,60,100,null]),
  P("Huevos Grandes Blancos 12 un.", 3190, 12, "un", null, null, [149,12,2.8,9.8,null,0.5,null,150,51,12]),
  P("Atún Desmenuzado en Agua 104 g drenado, 160 g neto", 730, 160, "g", 7019, "kg", [128,23.6,0,3,null,0,null,400,60,2]),
];
const nutDe = x => x.et ? {k:x.et[0], p:x.et[1], h:x.et[2], g:x.et[3], fi:x.et[6], porcion:x.et[8], porciones:x.et[9]} : null;
const c = k => candidatosMenu(MENU_BASE.find(i=>i.k===k), items, nutDe, ()=>null);
out.lentejas = c("lentejas").map(c=>c.x.nombre);
out.pollo = c("pollo").map(c=>c.x.nombre);
out.huevo1 = c("huevo").map(c=>[Math.round(c.pg*1000), c.gPieza, c.gCompra]);
out.atun = c("atun").map(c=>[Math.round(c.pg*1000), c.gPieza]);
const filas = ["lentejas","pollo","huevo","atun"].map(k=>({it:MENU_BASE.find(i=>i.k===k), c:c(k)[0]}));
const r = armaMenuBarato({kcal:1200, prot:120, fib:10}, filas);
out.menu = r && {costo:Math.round(r.costo), prot:Math.round(r.prot), kcal:Math.round(r.kcal), g:r.lineas.map(l=>[l.it.k, Math.round(l.g)])};
out.imposible = armaMenuBarato({kcal:1200, prot:400, fib:10}, filas);
out.semana = compraSemanaMenu({g:50, c:c("atun")[0], it:MENU_BASE.find(i=>i.k==="atun")}, 7);
console.log(JSON.stringify(out));
"""
    r = json.loads(subprocess.run(["node", "-"], input=js, check=True, capture_output=True, text=True).stdout)
    assert r["leche"] == 1000 and r["normal"] == 2490
    assert abs(r["huevo"] - 3190/12) < 0.01 and abs(r["granel"] - 4000*4041/3600) < 0.01
    assert r["lp"] == [1.6, 1.2] and r["lp2"] is None
    assert r["lentejas"] == ["Lentejas 6 mm Marca 1 kg"]                       # las de lata ("drenado") no son secas
    assert r["pollo"] == ["Pechuga Deshuesada de Pollo kg"]                    # "entera" trae hueso y piel
    assert r["huevo1"] == [[5212, 51, 612]]                                    # $3.190 / (12 × 51 g)
    assert r["atun"] == [[7019, 104]]                                          # precio por gramo drenado
    # mínimo a mano: lentejas y pollo al tope (120 g, 400 g) no alcanzan 120 g de proteína → falta huevo o atún
    m = r["menu"]
    assert m and m["prot"] >= 119.9 and 1150 <= m["kcal"] <= 1250, m
    assert m["costo"] == 3970 and m["g"] == [["lentejas", 120], ["pollo", 343], ["huevo", 204], ["atun", 50]]   # = scipy linprog
    assert dict(m["g"])["atun"] <= 50 and dict(m["g"])["lentejas"] <= 120
    assert r["imposible"] is None
    assert r["semana"] == {"envases": 4, "costo": 2920}                        # 350 g drenados → 4 latas de 104 g


def test_importa_fotos_del_propietario(tmp_path):
    """Zip de ChatGPT → fotos 1000×800 en fotos_propias y la receta del recetario apunta a ellas (scripts/importa_fotos.py)."""
    import io, json, shutil, sys, zipfile
    Image = pytest.importorskip("PIL.Image")       # pillow: lo instala el flujo "pruebas"
    sys.path.insert(0, str(ROOT / "scripts"))
    import importa_fotos as imp
    html = tmp_path / "app.html"
    # copia de la app sin foto en las 3 recetas de la prueba (puede que ya la tengan de verdad) y con foto en "Avena caliente"
    s0 = datos_app.archivo_datos(ROOT / "app" / "Mi alimentacion v1.4.html").read_text(encoding="utf-8"); i0 = s0.index(imp.MARCA) + len(imp.MARCA)
    d0, f0 = json.JSONDecoder().raw_decode(s0, i0)
    for x in d0["recetario.json"]["recetas"]:
        if x["nombre"] in ("Arroz caldoso con huevo y cebollín", "Avena cocida con pera y canela", "Avena cocida con plátano y canela"):
            x.pop("img", None); x.pop("credito", None)
        if x["nombre"] == "Avena caliente con cacao y plátano": x["img"] = "datos/fotos_propias/avena-cacao-platano.jpg"
    html.write_text(s0[:i0] + json.dumps(d0, ensure_ascii=False, separators=(",", ":")) + s0[f0:], encoding="utf-8")
    original = html.read_bytes()
    def img(w, h, fmt="PNG"):
        b = io.BytesIO(); Image.new("RGB", (w, h), (200, 120, 40)).save(b, fmt); return b.getvalue()
    z = tmp_path / "tanda1.zip"
    with zipfile.ZipFile(z, "w") as f:
        f.writestr("tanda1/0001_arroz-caldoso.png", img(1536, 1024))            # por número
        f.writestr("Avena cocida con pera y canela.jpg", img(1024, 1536, "JPEG"))   # por nombre, vertical
        f.writestr("avena cocida con platano y canelaa.webp", img(1200, 960, "WEBP"))  # nombre aproximado
        f.writestr("0002 avena cacao.png", img(1200, 960))                       # ya tenía foto propia
        f.writestr("0001 otra vez.png", img(1200, 960))                          # repetida
        f.writestr("IMG_1234.png", img(1200, 960))                               # sin receta
        f.writestr("9999.png", img(1200, 960))                                   # N° inexistente
        f.writestr("0003.jpg", b"no es imagen")                                  # error
        f.writestr("__MACOSX/._0004.png", b"x"); f.writestr("nota.txt", b"hola")
    hoja = tmp_path / "hoja.jpg"
    r = imp.main([str(z), "--html", str(html), "--destino", str(tmp_path / "fotos"), "--hoja", str(hoja)])
    assert sorted(r["importadas"]) == ["Arroz caldoso con huevo y cebollín", "Avena cocida con pera y canela", "Avena cocida con plátano y canela"]
    assert r["aproximadas"] == ["avena cocida con platano y canelaa.webp → Avena cocida con plátano y canela"]
    assert r["ya_tenian"] == ["Avena caliente con cacao y plátano"] and len(r["repetidas"]) == 1 and len(r["errores"]) == 1
    assert sorted(r["sin_receta"]) == ["9999.png: el N° 9999 no existe", "IMG_1234.png: no se reconoce la receta"]
    s = html.read_text(encoding="utf-8"); i = s.index(imp.MARCA) + len(imp.MARCA)
    rec = {x["nombre"]: x for x in json.JSONDecoder().raw_decode(s, i)[0]["recetario.json"]["recetas"]}
    a = rec["Arroz caldoso con huevo y cebollín"]
    assert a["img"].startswith("datos/fotos_propias/") and a["credito"]["licencia"] == "imagen generada con IA (ChatGPT)"
    f = tmp_path / "fotos" / a["img"].split("/")[-1]
    assert Image.open(f).size == (1000, 800) and Image.open(tmp_path / "fotos" / rec["Avena cocida con pera y canela"]["img"].split("/")[-1]).size == (1000, 800)
    assert rec["Avena caliente con cacao y plátano"]["img"] == "datos/fotos_propias/avena-cacao-platano.jpg"   # no se reemplaza
    assert Image.open(hoja).size[0] == 3 * 330 + 10
    # §64: miniatura 480×384 para la cuadrícula; sin origen, el script solo crea las que falten
    mini = tmp_path / "fotos" / "min" / f.name
    assert Image.open(mini).size == (480, 384) and mini.stat().st_size < f.stat().st_size
    mini.unlink(); assert imp.main(["--destino", str(tmp_path / "fotos")]) == {"miniaturas_creadas": 1} and mini.exists()
    assert imp.main(["--destino", str(tmp_path / "fotos")]) == {"miniaturas_creadas": 0}
    # --probar no guarda nada
    html2 = tmp_path / "app2.html"; html2.write_bytes(original)
    r2 = imp.main([str(z), "--html", str(html2), "--destino", str(tmp_path / "f2"), "--probar"])
    assert len(r2["importadas"]) == 3 and not (tmp_path / "f2").exists() and html2.read_bytes() == original


def test_excel_prompts_fotos(tmp_path):
    """Excel por tandas de 10: las que ya tienen foto propia van a 'Listas'; cada nombre de archivo lo reconoce el importador."""
    import sys
    load_workbook = pytest.importorskip("openpyxl").load_workbook
    sys.path.insert(0, str(ROOT / "scripts"))
    import excel_prompts_fotos as ex, importa_fotos as imp
    x = tmp_path / "p.xlsx"; ex.main(str(x))
    wb = load_workbook(x); h, l = wb["Por hacer"], wb["Listas"]
    filas = list(h.iter_rows(min_row=2, values_only=True))
    assert len(filas) + l.max_row - 1 == 1560 and l.max_row - 1 >= 10
    assert ex.archivo(1, "Arroz caldoso con huevo y cebollín") == "0001_arroz-caldoso-con-huevo-y-cebollin.png"
    if filas:                                      # desde el 2026-12-22 las 1.560 tienen foto: 'Por hacer' puede quedar vacía
        assert [f[0] for f in filas[:11]] == ([1] * 10 + [2])[:len(filas)] and [f[1] for f in filas] == sorted(f[1] for f in filas)
        n0 = filas[0][1]
        assert filas[0][6].startswith(f"N° {n0:04d} — nombre del archivo: {n0:04d}_") and f"Genera UNA fotografía de {filas[0][2]}" in filas[0][6]
    assert {l.cell(k, 2).value for k in range(2, l.max_row + 1)} >= {"Charquicán", "Cazuela de vacuno"}
    pn = imp.numeros(imp.PROMPTS); pnom = {imp.normaliza(v): v for v in pn.values()}
    assert all(imp.identifica(f[7], pn, pnom)[0] == f[2] for f in filas)


def test_app_recetario_vitrina(tmp_path):
    """Recetas como vitrina (estudio A1): filtro de alergias sobre los ingredientes del recetario, rápidas ≤ 20 min,
    destacadas = con foto primero, precio por gramo = mediana sin tarjeta, y costo NULL mientras no hay precios."""
    html = HTML.read_text(encoding="utf-8")
    datos = datos_app.lee(HTML)[0]   # 7.ª ronda: datos en app/datos/incrustados.js
    (tmp_path / "cat.json").write_text((ROOT / "app" / "datos" / "catalogo.json").read_text(encoding="utf-8"), encoding="utf-8")
    (tmp_path / "rec.json").write_text(json.dumps(datos["recetario.json"]), encoding="utf-8")
    compat = html[html.index("const ALERGENO_PAL = {"):html.index("function compatibilidad(")]
    fin = html.index("\n}\n", html.index("function compatibilidad("))
    compat += html[html.index("function compatibilidad("):fin + 2]
    # auditoría 13 (R24-NEW-12): la lectura de pasos (R24-AUD-03, compradoTras) usa palabraNeutra, que lee PALABRAS_CANTIDAD (definida
    # fuera del tramo copiado): se toma la línea de la app. Solo cambia el texto que se extrae, no las aserciones.
    compat = next(l for l in html.splitlines() if l.startswith("const PALABRAS_CANTIDAD =")) + "\n" + compat
    bloque = html[html.index("/* ---------- EXPLORAR-INICIO"):html.index("/* ---------- EXPLORAR-FIN")]
    # auditoría 12 (R23-AUD-09): Explorar (baseExp) lee los nutrientes con nutDato (definida fuera del bloque): se usa la de la app, como arriba
    bloque = next(l for l in html.splitlines() if l.startswith("const nutDato =")) + "\n" + bloque
    bloque = _porciones(html) + "\n" + bloque   # auditoría 13 (R24-NEW-12): porcionesReceta viene de la app
    js = """
const fs = require("fs");
const n = v => { const x = parseFloat(String(v).replace(",",".")); return isFinite(x) ? x : 0; };
function sinTildes(t){ return String(t||"").toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g,""); }
function minutosReceta(r){ const m = (n(r.minPrep)||0) + (n(r.minCoc)||0); return m>0 ? m : null; }
const medidaDe = x => x.pm > 0 && x.med ? x.med : (x.u==="g" ? "kg" : x.u==="ml" ? "l" : "un");
const srcFoto = r => r.img || null, alimento = () => null;
let CATALOGO = JSON.parse(fs.readFileSync(process.argv[1] + "/cat.json")), CAT_ID = null, CAT_ESTADO = "listo";
const catPorId = i => { if(!CAT_ID) CAT_ID = new Map(CATALOGO.map(c=>[c.i,c])); return CAT_ID.get(i) || null; };
let RECETARIO = JSON.parse(fs.readFileSync(process.argv[1] + "/rec.json")), REC_ESTADO = "listo";
let SW = null, SW_ESTADO = "cargando";
const S = {prefs:{alergias:[], estilo:"", disgustos:[], equipos:["Horno","Sartén","Licuadora","Microondas","Olla a presión"]}, recetas:[]};
""" + compat + bloque + """
const out = {}, huevo = r => r.ing.some(i => /huevo|\\beggs?\\b/i.test((catPorId(i.ref)||{}).n + " " + (catPorId(i.ref)||{}).o));
out.total = listaExplorar().lista.length;
out.conFoto = RECETARIO.recetas.filter(r=>r.img).length;
out.primeras = listaExplorar().lista.slice(0, out.conFoto).every(y=>y.r.img);
out.sinPrecios = listaExplorar().lista.every(y=>y.x.costo === null);
S.prefs.alergias = ["huevo"];
const l = listaExplorar();
out.compatAuto = l.compat; out.sinHuevo = l.lista.length; out.huevoFiltrado = l.lista.filter(y=>huevo(y.r)).map(y=>y.r.nombre);
out.conHuevoTotal = RECETARIO.recetas.filter(huevo).length;
EXP_COMPAT = false; out.apagado = listaExplorar().lista.length; EXP_COMPAT = null; S.prefs.alergias = [];
EXP_RAPIDA = true; out.rapidas = listaExplorar().lista.every(y=>y.x.min != null && y.x.min <= 20); out.nRapidas = listaExplorar().lista.length; EXP_RAPIDA = false;
EXP_MOM = "postre"; out.postres = listaExplorar().lista.every(y=>y.r.momento === "postre"); EXP_MOM = "";
EXP_BUSCA = "CAZUELA"; out.busca = listaExplorar().lista.every(y=>/cazuela/i.test(y.r.nombre)) && listaExplorar().lista.length > 0; EXP_BUSCA = "";
// precios: arroz $1.000/$3.000/$2.000 el kilo (mediana $2.000 → $2 el gramo); huevo solo por unidad: $300 ÷ 60 g
const arroz = RECETARIO.recetas.flatMap(r=>r.ing).map(i=>catPorId(i.ref)).find(c=>c && /^arroz/i.test(c.n));
const hv = CATALOGO.find(c=>/^huevo/i.test(c.n) && c.u > 0);
SW = {items:[{al:arroz.i, pk:1000, u:"g"}, {al:arroz.i, pk:3000, u:"g"}, {al:arroz.i, pk:2000, u:"g"}, {al:arroz.i, pk:500, u:"g", disp:0},
             {al:hv.i, pk:300, u:"un"}]};
SW_ESTADO = "listo";
out.pgArroz = precioGramoRef(arroz.i); out.pgHuevo = precioGramoRef(hv.i) * hv.u; out.pgNada = precioGramoRef("fdc:no-existe");
// todos los ingredientes con precio salvo la carne de vacuno → esas recetas quedan al final ("≥")
const refs = [...new Set(RECETARIO.recetas.flatMap(r=>r.ing.map(i=>i.ref)))].filter(i=>i!==arroz.i && i!==hv.i);
SW.items.push(...refs.filter(i=>!/^(carne de )?vacuno|^beef/i.test((catPorId(i)||{}).n||"")).map((i,k)=>({al:i, pk:1000 + (k%7)*500, u:"g"})));
SW._pa = null;   // auditoría 10 (R21-AUD-18): ya no se vacía la memoria de Explorar a mano (EXP_CLAVE no existe): el cambio de precios la invalida sola
EXP_ORDEN = "barata";
const cs = listaExplorar().lista.map(y=>y.x.sinPrecio.length ? null : y.x.costo);
const conPrecio = cs.filter(c=>c != null);
out.barataOrden = conPrecio.every((c,i)=>!i || conPrecio[i-1] <= c) && cs.indexOf(null) >= conPrecio.length;
out.nConPrecio = conPrecio.length; out.nSinPrecio = cs.length - conPrecio.length;
// §63: el archivo liviano (PA) da los mismos costos que la lista completa de supermercados (SW)
PA = {p: preciosPorAlimento(SW.items)}; PA_ESTADO = "listo"; SW = null; SW_ESTADO = "sin cargar";   // (R21-AUD-18: sin vaciar la memoria a mano)
const cs2 = listaExplorar().lista.map(y=>y.x.sinPrecio.length ? null : y.x.costo);
out.mismoConPA = JSON.stringify(cs2) === JSON.stringify(cs);
console.log(JSON.stringify(out));
"""
    # Auditoría 7: el código armado pasó los 128 KiB que Linux acepta en UN argumento («Argument list too long»). Se entrega
    # por archivo y se evalúa igual que con «-e»: mismo código, mismas aserciones, mismo process.argv[1] (la carpeta temporal).
    (tmp_path / "prueba.js").write_text(js, encoding="utf-8")
    r = json.loads(subprocess.run(["node", "-e", 'eval(require("fs").readFileSync(process.argv[1] + "/prueba.js", "utf8"))', str(tmp_path)], check=True, capture_output=True, text=True).stdout)
    assert r["total"] == len(datos["recetario.json"]["recetas"]) >= 1500
    assert r["primeras"] and r["conFoto"] >= 1 and r["sinPrecios"]          # sin precios cargados: costo NULL, no $0
    assert r["compatAuto"] is True and r["huevoFiltrado"] == []              # alergia: filtro automático y sin huevo
    assert r["conHuevoTotal"] > 50 and r["sinHuevo"] <= r["total"] - r["conHuevoTotal"]
    assert r["apagado"] == r["total"]
    assert r["rapidas"] and 0 < r["nRapidas"] < r["total"] and r["postres"] and r["busca"]
    assert r["pgArroz"] == 2 and r["pgHuevo"] == 300 and r["pgNada"] is None
    assert r["barataOrden"] and r["nConPrecio"] > 1000 and r["nSinPrecio"] >= 1, r
    assert r["mismoConPA"]


def test_app_bienvenida_corta():
    """Estudio A2: la primera vez son 4 preguntas (con alergias, restricción obligatoria) + resumen; "afinar" pregunta
    las otras 11; "completa" las 16; quien iba a medio camino de la larga sigue en la larga."""
    html = HTML.read_text(encoding="utf-8")
    js = html[html.index("const BV_PASOS = ["):html.index("function hogar(){")] + """
const ids = () => pasosBV().map(p=>p.id), out = {};
BV_MODO = "corta"; out.corta = ids();
BV_MODO = "afinar"; out.afinar = ids();
BV_MODO = "completa"; out.completa = ids().length;
out.modos = [modoBV({}), modoBV({paso:5}), modoBV({paso:2, modo:"corta"}), modoBV({modo:"afinar"})];
console.log(JSON.stringify(out));
"""
    r = json.loads(subprocess.run(["node", "-"], input=js, check=True, capture_output=True, text=True).stdout)
    assert r["corta"] == ["super", "personas", "alergias", "presupuesto", "resumen"]
    assert len(r["afinar"]) == 12 and r["afinar"][-1] == "resumen" and "alergias" not in r["afinar"]
    assert r["completa"] == 16
    assert r["modos"] == ["corta", "completa", "corta", "afinar"]


def test_app_tono_y_botones():
    """Estudio A3–A5: lo que se come nunca va en rojo, sin "te pasaste", sin sello en el título, zonas táctiles de 44 px."""
    html = HTML.read_text(encoding="utf-8")
    barra = html[html.index("function barraMeta("):html.index("function selectAlimentos(")]
    fila = html[html.index("function filaMeta("):html.index("function filaMeta(") + 400]
    assert '"exceso"' not in barra and '"exceso"' not in fila
    assert "te pasaste" not in html.lower()
    assert 'id="estado" hidden' in html
    for regla in (".btn.chica{", ".chips button{", "input,select,textarea{"):
        i = html.index(regla)
        assert "min-height:44px" in html[i:html.index("}", i)], regla


def test_app_escala_de_letra():
    """Estudio visual T1–T2: todos los tamaños de letra salen de la escala --t1…--t8 (salvo los puntos del calendario)
    y los números son tabulares."""
    import re
    html = HTML.read_text(encoding="utf-8")
    codigo = html                    # 7.ª ronda: los datos ya no van dentro del HTML (app/datos/incrustados.js)
    assert "window.__DATOS=" not in codigo
    tamanos = set(re.findall(r'font-size:\s*([^;}"]+)', codigo))
    assert tamanos <= {f"var(--t{k})" for k in range(1, 9)} | {".5rem"}, tamanos
    assert "--t1:.6875rem" in codigo and "font-variant-numeric:tabular-nums" in codigo


def test_app_ficha_receta():
    """§62: la ficha de receta (mis recetas y recetario) va en orden foto grande → macros → ingredientes → preparación,
    la foto se abre en grande y no se perdió ningún botón de la ficha anterior."""
    html = HTML.read_text(encoding="utf-8")
    for ini, fin in (("function vistaRecetaDetalle2(", "\nfunction modalReceta("), ("function vistaFichaRecetario(", "\nfunction conectaFichaRecetario(")):
        f = html[html.index(ini):html.index(fin)]
        orden = [f.index(x) for x in ("heroFicha(", "macrosFicha(", "Ingredientes</h3>", "Preparación</h3>")]
        assert orden == sorted(orden), (ini, orden)
    mia = html[html.index("function vistaRecetaDetalle2("):html.index("\nfunction modalReceta(")]
    for i in ("volver-recetas", "rec-a-libro", "editar-receta", "por-menos", "por-mas", "rec-revisada", "modo-cocina",
              "cocinada", "rec-compartir", "descuenta-desp", "data-sust", "data-valor", "htmlLoBuenoReceta", "costoEnergiaReceta",
              "costoAguaReceta", "Cómo guardar las sobras", "pesoFinal"):
        assert i in mia, i
    assert "data-foto-grande" in html and "function verFotoGrande(" in html
    assert "function modalVistaReceta(id){ abreFichaRecetario(id); }" in html


def test_precios_alimento_al_dia(tmp_path):
    """§63: app/datos/precios_alimento.json (78 KB) es el resumen exacto de supermercados.json (8,6 MB) que usa la
    vitrina de Recetas; se regenera con las mismas funciones de la app y debe coincidir con el archivo publicado."""
    sal = tmp_path / "pa.json"
    subprocess.run(["node", str(ROOT / "scripts" / "precios_alimento.mjs"), str(ROOT / "app" / "datos" / "supermercados.json"), str(sal)],
                   check=True, capture_output=True, text=True)
    nuevo = json.loads(sal.read_text(encoding="utf-8"))
    viejo = json.loads((ROOT / "app" / "datos" / "precios_alimento.json").read_text(encoding="utf-8"))
    assert nuevo == viejo, "precios_alimento.json desactualizado: correr node scripts/precios_alimento.mjs"
    assert len(viejo["p"]) > 1000
    for f in viejo["p"].values():   # [por gramo | null, por unidad | null, n.º] — nunca 0 inventado
        assert len(f) == 3 and f[2] >= 1 and (f[0] is None or f[0] > 0) and (f[1] is None or f[1] > 0)
    html = HTML.read_text(encoding="utf-8")
    vit = html[html.index("function vistaExplorar("):html.index("function conectaExplorar(")]
    assert "cargaPreciosAlimento(" in vit and "cargaSuperWeb(" not in vit, "la vitrina no debe bajar los 8,6 MB"


def test_miniaturas_fotos_propias():
    """§64: cada foto propia publicada tiene su miniatura 480×384 (o del ancho de la foto, si es más chica) y la cuadrícula la usa, con vuelta a la grande si falta."""
    Image = pytest.importorskip("PIL.Image")
    d = ROOT / "app" / "datos" / "fotos_propias"
    for f in d.glob("*.jpg"):
        m = d / "min" / f.name
        assert m.exists(), f"falta la miniatura de {f.name}: python3 scripts/importa_fotos.py"
        w, h = Image.open(m).size; W, H = Image.open(f).size
        assert w == min(480, W) and abs(w * 4 / 5 - h) <= 1 and m.stat().st_size < 80_000   # 5:4, sin agrandar
    html = HTML.read_text(encoding="utf-8")
    tr = html[html.index("function tarjetaReceta("):html.index("function fotoReceta(")]
    assert 'imgFoto(src, "rfoto")' in tr and "data-grande" in html and 't.src = g' in html
    ficha = html[html.index("function heroFicha("):html.index("function macrosFicha(")]
    assert "imgFoto(" not in ficha and "/min/" not in ficha     # la ficha muestra la foto grande


def test_importa_fotos_por_indice(tmp_path):
    """Importación por id_app exacto (índice CSV del propietario): revisa hash, no agranda fotos chicas, no pisa archivos
    y deja intactos los demás datos de la receta."""
    import hashlib, io, json, sys, zipfile
    Image = pytest.importorskip("PIL.Image")
    sys.path.insert(0, str(ROOT / "scripts"))
    import importa_fotos as imp
    s0 = datos_app.archivo_datos(ROOT / "app" / "Mi alimentacion v1.4.html").read_text(encoding="utf-8"); i0 = s0.index(imp.MARCA) + len(imp.MARCA)
    d0, f0 = json.JSONDecoder().raw_decode(s0, i0)
    rs = d0["recetario.json"]["recetas"]
    sin = ([x for x in rs if not str(x.get("img", "")).startswith("datos/fotos_propias/")] + rs)[:4]   # todas con foto: se quita a 4
    for x in sin: x.pop("img", None); x.pop("credito", None)
    html = tmp_path / "app.html"; html.write_text(s0[:i0] + json.dumps(d0, ensure_ascii=False, separators=(",", ":")) + s0[f0:], encoding="utf-8")
    def img(w, h):
        b = io.BytesIO(); Image.new("RGB", (w, h), (90, 140, 60)).save(b, "JPEG"); return b.getvalue()
    fotos = {"a.jpg": img(570, 456), "b.jpg": img(697, 370), "c.jpg": img(1400, 1120), "d.jpg": img(800, 640), "x.jpg": img(800, 640)}
    z = tmp_path / "p.zip"
    with zipfile.ZipFile(z, "w") as f:
        for n, b in fotos.items(): f.writestr("fotos/" + n, b)
    ind = tmp_path / "indice.csv"
    filas = [("a.jpg", sin[0]["id"], hashlib.sha256(fotos["a.jpg"]).hexdigest()), ("b.jpg", sin[1]["id"], ""),
             ("c.jpg", sin[2]["id"], "0" * 64), ("d.jpg", "casa:no-existe", "")]
    ind.write_text("numero,id_app,ruta_zip,sha256\n" + "".join(f"{k},{i},fotos/{a},{h}\n" for k, (a, i, h) in enumerate(filas)), encoding="utf-8")
    dest = tmp_path / "fotos"; dest.mkdir()
    slug3 = sin[3]["id"].split(":", 1)[-1]
    r = imp.main([str(z), "--html", str(html), "--destino", str(dest), "--indice", str(ind)])
    assert sorted(r["importadas"]) == sorted([sin[0]["id"], sin[1]["id"]])
    assert r["errores"] == ["c.jpg: el hash no coincide con el índice"]
    assert sorted(r["sin_receta"]) == ["d.jpg: el ID casa:no-existe no existe o no es único (0)", "x.jpg: no está en el índice"]
    s = html.read_text(encoding="utf-8"); i = s.index(imp.MARCA) + len(imp.MARCA)
    d1 = json.JSONDecoder().raw_decode(s, i)[0]
    rec = {x["id"]: x for x in d1["recetario.json"]["recetas"]}
    a = dest / rec[sin[0]["id"]]["img"].split("/")[-1]; b = dest / rec[sin[1]["id"]]["img"].split("/")[-1]
    assert Image.open(a).size == (570, 456) and Image.open(b).size == (462, 370)          # sin agrandar, recortada a 5:4
    assert Image.open(dest / "min" / a.name).size == (480, 384) and Image.open(dest / "min" / b.name).size == (462, 370)
    for x in d0["recetario.json"]["recetas"]:                                              # nada más cambió
        y = rec[x["id"]]
        assert {k: v for k, v in x.items() if k not in ("img", "credito")} == {k: v for k, v in y.items() if k not in ("img", "credito")}
    # un archivo que ya existe en el destino no se pisa
    (dest / f"{slug3}.jpg").write_bytes(b"otra"); ind.write_text(f"id_app,ruta_zip\n{sin[3]['id']},fotos/x.jpg\n", encoding="utf-8")
    r2 = imp.main([str(z), "--html", str(html), "--destino", str(dest), "--indice", str(ind)])
    assert r2["importadas"] == [] and r2["errores"] == [f"x.jpg: ya existe {slug3}.jpg en el destino"] and (dest / f"{slug3}.jpg").read_bytes() == b"otra"


def test_catalogo_fuera_del_html(tmp_path):
    """§66: el catálogo de alimentos ya no va dentro del HTML (5,3 → 1,6 MB); la app lo baja de datos/catalogo.json y los
    scripts que lo leían del HTML lo toman de ese archivo."""
    html = HTML.read_text(encoding="utf-8")
    datos = datos_app.lee(HTML)[0]   # 7.ª ronda: app/datos/incrustados.js, con la misma huella que el HTML
    assert datos_app.verifica(HTML) and 'id="datos-app" src="datos/incrustados.js?v=' in html and "window.__DATOS=" not in html
    assert "catalogo.json" not in datos and {"recetario.json", "odepa.json", "super.json"} <= set(datos)
    assert HTML.stat().st_size < 2 * 1024 * 1024
    carga = html[html.index("function cargaCatalogo("):html.index("const palabrasDe")]
    assert 'traer("datos/catalogo.json")' in carga and 'traer("catalogo.json")' not in carga
    app = json.loads((ROOT / "app" / "datos" / "catalogo.json").read_text(encoding="utf-8"))
    ex = tmp_path / "ex"
    subprocess.run([sys.executable, str(ROOT / "scripts" / "extract_html_data.py"), str(HTML), str(ex)], check=True, capture_output=True)
    assert json.loads((ex / "catalogo.json").read_text(encoding="utf-8")) == app and (ex / "recetario.json").exists()


def test_app_instalable_y_sin_internet():
    """§66: manifest + íconos + sw.js. El sw.js pide primero a internet, guarda solo respuestas correctas y nunca
    /api/, la página de ingreso, redirecciones ni lo que no es GET."""
    Image = pytest.importorskip("PIL.Image")
    html = HTML.read_text(encoding="utf-8")
    cab = html[:html.index("<style>")]
    for x in ('rel="manifest" href="manifest.webmanifest" crossorigin="use-credentials"', 'rel="apple-touch-icon" href="iconos/icono-180.png"',
              'name="apple-mobile-web-app-capable" content="yes"', 'name="theme-color"'):
        assert x in cab, x
    assert 'navigator.serviceWorker.register("sw.js")' in html and 'location.protocol === "https:"' in html
    m = json.loads((ROOT / "app" / "manifest.webmanifest").read_text(encoding="utf-8"))
    assert m["display"] == "standalone" and m["start_url"] == "./Mi%20alimentacion%20v1.4.html" and m["lang"] == "es-CL"
    for ic in m["icons"]:
        t = int(ic["sizes"].split("x")[0]); assert Image.open(ROOT / "app" / ic["src"]).size == (t, t)
    assert any(ic.get("purpose") == "maskable" for ic in m["icons"])
    assert Image.open(ROOT / "app" / "iconos" / "icono-180.png").size == (180, 180)
    sw = (ROOT / "app" / "sw.js").read_text(encoding="utf-8")
    assert 'url.pathname.startsWith("/api/")' in sw and 'url.pathname === "/ingresar"' in sw and 'req.method !== "GET"' in sw
    assert "!r.redirected" in sw and 'r.type === "basic"' in sw and "r.status === 200" in sw
    assert "k !== VERSION" in sw                                   # versiones viejas se borran al activar
    # 7.ª ronda (R6-31): el HTML y sus módulos se guardan como conjunto y un módulo se busca por su URL exacta
    assert "guardaConjunto" in sw and "modulosDe" in sw and 'url.searchParams.has("v")' in sw
    subprocess.run(["node", "--check", str(ROOT / "app" / "sw.js")], check=True)


@pytest.mark.skipif(__import__("shutil").which("node") is None, reason="node no instalado")
def test_dictar_despensa():
    """§67 Dictar la despensa: separa por comas, "y" y líneas; reconoce cantidad (número, palabra, docena, medio kilo,
    coma decimal) y unidad; sin cantidad queda null (nunca 0); busca el alimento que usan las recetas y no confunde
    "porotos" con porotos verdes."""
    html = HTML.read_text(encoding="utf-8")
    block = html[html.index("// DESPENSA-TEXTO-INICIO"):html.index("// DESPENSA-TEXTO-FIN")]
    js = """
const plano = t => String(t==null?"":t).toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g,"");
const palabrasDe = t => plano(t).match(/[a-z0-9]+/g) || [];
const raizDe = w => w.length > 4 ? w.replace(/(es|s)$/,"").replace(/[ao]$/,"") : w;
const IMP_RUIDO = new Set(["de","del","la","el","y","un","una"]);
const buscaAlimImp = () => null;
const AL = [{id:"hv",nombre:"Huevo, entero, crudo"}, {id:"pv",nombre:"Porotos, verde, crudo"}, {id:"pn",nombre:"Porotos, negro, granos secos, crudo"},
  {id:"co",nombre:"Especias, comino"}, {id:"pm",nombre:"Pimientos, rojo"}, {id:"pi",nombre:"Especias, pimienta, negra"}, {id:"le",nombre:"Lentejas, crudo"}, {id:"ar",nombre:"Arroz, blanco"}, {id:"lc",nombre:"Leche, entera"}];
const S = {alimentos: AL, recetas: [{ing:[{alim:"hv"},{alim:"pv"},{alim:"pv"},{alim:"pv"},{alim:"pn"},{alim:"co"},{alim:"pm"},{alim:"pm"},{alim:"pi"},{alim:"le"},{alim:"ar"},{alim:"lc"}]}]};
""" + block + """
console.log(JSON.stringify(leeDespensaTexto("Tengo 160 huevos, 2 kilos de lentejas, medio kilo de arroz, 1,5 litros de leche, comino y porotos. Pimienta\\nuna docena de huevos")
  .map(f=>[f.nombre, f.cantidad, f.unidad, f.enc ? f.enc.a.id : null])));"""
    r = json.loads(subprocess.run(["node", "-"], input=js, check=True, capture_output=True, text=True).stdout)
    assert r == [["huevos", 160, "un", "hv"], ["lentejas", 2, "kg", "le"], ["arroz", 0.5, "kg", "ar"], ["leche", 1.5, "l", "lc"],
                 ["comino", None, "un", "co"], ["porotos", None, "un", "pn"], ["pimienta", None, "un", "pi"], ["huevos", 12, "un", "hv"]]


@pytest.mark.skipif(__import__("shutil").which("node") is None, reason="node no instalado")
def test_colacion_de_proteina_y_costo_en_caja():
    """§67 Si a un día le falta proteína, la colación se elige para cubrirla con lo más barato en caja (lo que ya tienes
    en la despensa cuenta $0), sin pasar las calorías del día en más de 5 %; el resumen informa lo que pagas en caja."""
    html = HTML.read_text(encoding="utf-8")
    block = html[html.index("// PLANIFICADOR-INICIO"):html.index("// PLANIFICADOR-FIN")]
    # auditoría 10 (R21-AUD-10): el planificador lee los nutrientes con nutDato (definida fuera del bloque): se usa la de la app
    block = next(l for l in html.splitlines() if l.startswith("const nutDato =")) + "\n" + block
    block = _porciones(html) + "\n" + block   # auditoría 13 (R24-NEW-12): porcionesReceta viene de la app
    js = """
function vencidoDesp(){ return false; } function despensaUtil(){ return S.despensa||[]; }   // QA fase 2: lo vencido no cuenta (stub)
const n = v => { const x = parseFloat(String(v).replace(",",".")); return isFinite(x) ? x : 0; };
const sinTildes = t => String(t||"").toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g,"");
const DIAS = ["Lunes","Martes","Miércoles","Jueves","Viernes","Sábado","Domingo"];
const hoyISO = () => "2026-12-21";
const A = {huevo:{id:"huevo",nombre:"Huevo",cat:"Huevos"}, fruta:{id:"fruta",nombre:"Manzana",cat:"Frutas"}, atun:{id:"atun",nombre:"Atún",cat:"Pescados"},
  avena:{id:"avena",nombre:"Avena",cat:"Cereales"}, pollo:{id:"pollo",nombre:"Pollo",cat:"Carnes"}, arroz:{id:"arroz",nombre:"Arroz",cat:"Cereales"}};
const PRECIO = {huevo:2, fruta:1, atun:8, avena:1, pollo:6, arroz:1};
const R = [];
const mk = (id, momento, ing, kcal, prot, costo) => R.push({id, nombre:id, momento, porciones:1, ing:ing.map(a=>({alim:a,g:100})),
  pasos:["Mezcla."], minPrep:10, minCoc:0, _k:kcal, _p:prot, _c:costo});
for(let i=0;i<7;i++) mk("des"+i, "desayuno", ["avena","huevo"], 500, 20, 500+i*10);
for(let i=0;i<7;i++) mk("alm"+i, "almuerzo", ["pollo","arroz"], 800, 45, 1500+i*10);
for(let i=0;i<7;i++) mk("cen"+i, "cena", ["pollo","arroz"], 700, 40, 1400+i*10);
mk("fruta", "colacion", ["fruta"], 150, 1, 100);
mk("huevos-duros", "colacion", ["huevo"], 150, 13, 200);
mk("atun-lata", "colacion", ["atun"], 150, 25, 800);
const S = {recetas:R, plan:{}, despensa:[], perfil:{peso:80},
  prefs:{franjas:["Desayuno","Colación","Almuerzo","Cena"], alergias:[], estilo:"", disgustos:[], equipos:["Microondas"],
    diasCocina:[0,1,2,3,4,5,6], presupuesto:60000, reserva:10, minSemana:30, minFinde:60}};
const alimento = id => A[id];
const receta = id => R.find(r=>r.id===id);
const hogar = () => ({adultos:1, adolescentes:0, ninos:0});
const minutosReceta = r => (n(r.minPrep)||0)+(n(r.minCoc)||0) || null;
const despensaPorVencer = () => [];
const metas = () => ({kcal:2300, prot:150, fib:25});
const maxSemana = () => S.prefs.sinLimite ? null : Math.max(0, n(S.prefs.presupuesto));   // QA fase 3 (stub)
const reservaSemanal = () => S.prefs.reserva==null ? 10 : n(S.prefs.reserva);   // QA fase 3 (stub)
const margenPlanificador = reservaSemanal;   // 8.ª ronda: el planificador usa su meta (sin reserva elegida, 90 % del máximo), el mismo valor de antes (stub)
var F3 = {huellaPerfil: () => "{}"};   // QA fase 3 (stub: huella del perfil)
const calculaReceta = r => ({porPorcion:{kcal:r._k, prot:r._p, carb:50, fib:8}, costoPorcion:r._c, sinPrecio:[], faltan:[]});
const costoElegido = id => PRECIO[id];
const tengoEnCasa = id => { const x = S.despensa.find(d=>d.alim===id); return {hay: !!x, g: x ? x.g : null}; };
""" + block + """
const a = planificaSemana("equilibrado");
S.despensa = [{alim:"huevo", g:5000}];   // QA fase 3: solo el stock con cantidad conocida se descuenta de la caja
const b = planificaSemana("equilibrado");
S.despensa = [{alim:"huevo", g:null}];
const c = planificaSemana("equilibrado");
console.log(JSON.stringify({a, b, c}));"""
    r = json.loads(subprocess.run(["node", "-"], input=js, check=True, capture_output=True, text=True).stdout)
    for k in ("a", "b"):
        plan, res = r[k]["plan"], r[k]["resumen"]
        cols = [plan[f"{d}|Colación"] for d in range(7)]
        assert all(c["rec"] != "fruta" for c in cols), cols                        # la fruta no cubre la proteína
        assert res["colProt"] >= 1 and any(c.get("protCol") for c in cols)
        for d in range(7):                                                          # nunca +5 % sobre las calorías
            kc = sum({"des": 500, "alm": 800, "cen": 700}.get(s["rec"][:3], 150) * s["porciones"]
                     for kk, s in plan.items() if kk.startswith(f"{d}|"))
            assert kc <= 2300 * 1.05 + 1, (d, kc)
            pr = sum({"des": 20, "alm": 45, "cen": 40, "fru": 1, "hue": 13, "atu": 25}[s["rec"][:3]] * s["porciones"]
                     for kk, s in plan.items() if kk.startswith(f"{d}|"))
            assert pr >= 150 * 0.97, (d, pr)                                        # la colación completa la proteína
    assert r["a"]["resumen"]["caja"] == pytest.approx(r["a"]["resumen"]["costo"])  # sin despensa: caja = valor
    rb = r["b"]["resumen"]
    assert rb["caja"] < rb["costo"] - 7 * 150                                      # tus huevos no se vuelven a pagar
    rc = r["c"]["resumen"]
    assert rc["caja"] == pytest.approx(rc["costo"])                                # sin cantidad anotada no es gratis


def test_despensa_sin_cantidad_se_compra_y_se_avisa():
    """QA fase 3 (auditoría, reemplaza la regla §67 anterior): solo se descuenta stock CUANTIFICADO, verificado y apto en la
    fecha del consumo. Lo anotado sin cantidad ("tengo avena") ya no se da por tenido: se compra y la lista lo avisa."""
    html = HTML.read_text(encoding="utf-8")
    assert "if(t.hay && t.g==null)" not in html                                      # la regla antigua ya no está
    # 14.ª ronda (R13-AUD B.12): lista y resumen de la compra usan asignaInventario (lo cocinado para el plan + tengoEnCasaPara
    # sobre lo que queda). Antes eran 3 llamadas directas a tengoEnCasaPara.
    # Auditoría 7 (R19-AUD-14): la caja (asignacionStock) también usa asignaInventario: una sola fuente. Antes quedaba 1 llamada
    # directa a tengoEnCasaPara en la caja, que volvía a cobrar lo ya cocinado (prueba AUD7D.H14b). Ahora son 3 y 0.
    assert html.count("asignaInventario(id, demandasDe(id, mapa[id]))") == 3 and html.count("tengoEnCasaPara(id, demandasDe(id, mapa[id]))") == 0
    assert "Object.assign({}, tengoEnCasaPara(id, resto), {cocinadoG, cocinadoPorRef})" in html                  # la misma regla de lotes por debajo
    assert "data-sin-cantidad" in html
    assert 'id="dicta-desp"' in html and 'id="ver-diario"' in html


def test_detalle_recetas_con_nombres_de_ingredientes():
    """§66/§68: el catálogo ya no va en el HTML; exporta_recetas_fotos.py debe leer app/datos/catalogo.json para que la
    ficha de cada receta muestre el nombre de sus ingredientes (nunca "?")."""
    import glob
    n = malos = 0
    for f in glob.glob(str(ROOT / "app" / "datos" / "recetas_detalle" / "*.json")):
        for r in json.loads(pathlib.Path(f).read_text(encoding="utf-8")).values():
            for i in r.get("ing", []):
                n += 1; malos += i.get("n") in (None, "", "?")
    assert n > 10000 and malos == 0, (n, malos)
    assert "catalogo.json" in (ROOT / "scripts" / "exporta_recetas_fotos.py").read_text(encoding="utf-8")


def test_lista_de_fotos_faltantes_al_dia():
    """§69 data/fotos/faltantes.csv = exactamente las recetas sin foto propia (N°, ID, nombre original), sin repetidos;
    el archivo sugerido no pisa ninguna foto que ya está en la app."""
    import csv
    sys.path.insert(0, str(ROOT / "scripts"))
    import fotos_faltantes
    r = fotos_faltantes.calcula()
    with open(ROOT / "data" / "fotos" / "faltantes.csv", encoding="utf-8", newline="") as f:
        filas = list(csv.DictReader(f, delimiter=";"))
    assert [x["id_app"] for x in filas] == [x["id_app"] for x in r["faltantes"]]     # al día con la app
    assert len(filas) + r["con_foto"] == r["total"]
    assert len({x["id_app"] for x in filas}) == len(filas) == len({x["archivo_jpg"] for x in filas})
    assert all(x["numero"].isdigit() and x["receta"] and x["estado"] in ("recuperar", "generar") for x in filas)
    assert not any((ROOT / "app" / "datos" / "fotos_propias" / x["archivo_jpg"]).exists() for x in filas)


@pytest.mark.skipif(__import__("shutil").which("node") is None, reason="node no instalado")
def test_claras_desde_huevos_de_la_despensa():
    """§70 Si tienes huevos enteros, las claras (y yemas) de las recetas salen de ellos (clara = 66 % del huevo, del
    catálogo USDA) y no se compran; si no alcanzan, se compran como siempre."""
    html = HTML.read_text(encoding="utf-8")
    block = html[html.index("// HUEVOS-INICIO"):html.index("// HUEVOS-FIN")]
    js = """
function vencidoDesp(){ return false; } function despensaUtil(){ return S.despensa||[]; }   // QA fase 2: lo vencido no cuenta (stub)
const plano = t => String(t==null?"":t).toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g,"");
const A = {h:{id:"h", nombre:"Huevo, entero, crudo, fresco", cat:"Huevos", gramosPorUnidad:44}, c:{id:"c", nombre:"Huevos, grado A, grande, clara", cat:"Huevos"},
  y:{id:"y", nombre:"Huevo, yema, crudo, fresco", cat:"Huevos"}, d:{id:"d", nombre:"Huevo, entero, deshidratado", cat:"Huevos"}, p:{id:"p", nombre:"Pollo", cat:"Carnes"}};
const alimento = id => A[id];
const S = {despensa: []};
const tengoEnCasa = id => { const x = S.despensa.find(d=>d.alim===id); return {hay: !!x, g: x ? x.g : null}; };
""" + block + """
const mapa = {h: 500, c: 660, p: 300};
const sin = conHuevosEnCasa(mapa);
S.despensa = [{alim:"h", g: 2000}]; const con = conHuevosEnCasa(mapa);
S.despensa = [{alim:"h", g: 1000}]; const poco = conHuevosEnCasa(mapa);
console.log(JSON.stringify({sin, con, poco, partes: ["c","y","d","p"].map(i=>parteDeHuevo(A[i])), entero: ["h","d"].map(i=>esHuevoEntero(A[i]))}));"""
    r = json.loads(subprocess.run(["node", "-"], input=js, check=True, capture_output=True, text=True).stdout)
    assert r["sin"]["mapa"] == {"h": 500, "c": 660, "p": 300} and r["sin"]["desde"] == {}
    assert "c" not in r["con"]["mapa"] and r["con"]["mapa"]["h"] == pytest.approx(500 + 660 / (1 - 17 / 50.3))
    assert r["poco"]["mapa"] == {"h": 500, "c": 660, "p": 300}                    # 1 kg no alcanza: se compran claras
    assert r["partes"][0] == pytest.approx(1 - 17 / 50.3) and r["partes"][1] == pytest.approx(17 / 50.3)
    assert r["partes"][2:] == [None, None] and r["entero"] == [True, False]


def test_sellos_alto_en():
    """§71 Sellos «ALTO EN» (Ley 20.606): límites por 100 g / 100 ml, dato que falta no se inventa (azúcares ≤ hidratos y
    saturadas ≤ grasas sirven de tope), y un plato con arroz o legumbres crudas que se cuecen en agua queda en «quizás»."""
    html = HTML.read_text(encoding="utf-8")
    block = html[html.index("/* ---------- SELLOS-INICIO"):html.index("/* ---------- SELLOS-FIN")]
    js = """
const sinTildes = t => String(t==null?"":t).toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g,"");
const esc = s => s; const CAT_ESTADO = "listo";
const CAT = {q:{i:"q", n:"Queso fresco", k:250, s:600, h:3, g:18, m:{az:null, sat:11}}, p:{i:"p", n:"Pan, marraqueta", k:270, s:550, h:55, g:2, m:{az:2, sat:0.4}},
  t:{i:"t", n:"Tomate, crudo", k:18, s:5, h:3.9, g:0.2, m:{az:2.6, sat:0.03}}, a:{i:"a", n:"Arroz, blanco, crudo", k:360, s:1, h:80, g:0.6, m:{sat:0.2}}};
const catPorId = i => CAT[i];
""" + block + """
const prod = (et, nombre, u) => sellosProducto({nombre, u, cat:"despensa"}, {k:et[0], s:et[1], az:et[2], sat:et[3], h:et[4], g:et[5], tipo:"ficha"});
console.log(JSON.stringify({
  galleta: prod([447, 700, 8, 9, 70, 17], "Galletas 140 g", "g"),
  bebida: prod([42, 10, 10.6, 0, 10.6, 0], "Bebida cola 1,5 L", "g"),
  sinAz: prod([380, 5, null, 0.5, 8, 1], "Maní 200 g", "g"),
  azSD: prod([360, 5, null, 0.5, 70, 1], "Harina 1 kg", "g"),
  vino: prod([81, null, null, null, null, null], "Vino Malbec 13,5° 750 cc", "ml"),
  generico: sellosProducto({nombre:"Pan", u:"g"}, {k:270, tipo:"generico"}),
  tostada: sellosRecetario({nombre:"Tostada con queso", ing:[{ref:"p", g:60}, {ref:"q", g:50}], pasos:["Tuesta el pan"]}),
  ensalada: sellosRecetario({nombre:"Ensalada de tomate", ing:[{ref:"t", g:200}], pasos:["Corta"]}),
  arroz: sellosRecetario({nombre:"Arroz", ing:[{ref:"a", g:80}, {ref:"t", g:20}], pasos:["Cuece el arroz en agua"]})
}));"""
    r = json.loads(subprocess.run(["node", "-"], input=js, check=True, capture_output=True, text=True).stdout)
    assert r["galleta"] == {"altos": ["sat", "s", "k"], "sinDato": []}
    assert r["bebida"]["altos"] == ["az"]                     # líquido por el «1,5 L»: límite 5 g, 70 kcal
    assert r["sinAz"] == {"altos": ["k"], "sinDato": []}     # 8 g de hidratos: el azúcar no puede pasar de 10
    assert r["azSD"]["sinDato"] == ["az"] and "az" not in r["azSD"]["altos"]
    assert r["vino"] is None and r["generico"] is None
    t = r["tostada"]                                          # queso sin dato de azúcar, pero 3 g de hidratos: se descarta
    assert t["altos"] == ["sat", "s"] and t["sinDato"] == [] and t["quizas"] == []
    assert r["ensalada"]["altos"] == [] and r["ensalada"]["sinDato"] == []
    a = r["arroz"]                                            # 291 kcal/100 g con peso crudo, pero el arroz absorbe agua
    assert a["altos"] == [] and a["quizas"] == ["k"] and a["sinDato"] == ["az"] and a["faltan"] == ["Arroz"]


def test_menu_barato_minimos_y_reparto_en_la_semana():
    """§72 Menú barato: un mínimo por alimento («quiero huevos») se respeta sin pasar su tope, y al pasarlo a la semana
    cada alimento cae en su comida; si la persona no usa «Once», va a la comida más cercana (almuerzo)."""
    html = HTML.read_text(encoding="utf-8")
    block = html[html.index("// MENU-BARATO-INICIO"):html.index("// MENU-BARATO-FIN")]
    # auditoría 12 (R23-AUD-09): el menú más barato lee los nutrientes con nutDato (definida fuera del bloque): se usa la de la app, como arriba
    block = next(l for l in html.splitlines() if l.startswith("const nutDato =")) + "\n" + block
    i = html.index("const REPARTO_MENU")
    reparto = html[i:html.index("\n", html.index("]];", i))]
    js = reparto + """
const n = v => { const x = parseFloat(String(v==null?"":v).replace(",", ".")); return isFinite(x) ? x : 0; };
const normaliza = t => String(t).toLowerCase(); const medidaDe = () => "kg";
""" + block + """
const fila = (k, grupo, max, nut, pg) => ({it:{k, nombre:k, grupo, max}, c:{nut, pg, x:{}}});
const filas = [fila("lentejas","leg",150,{k:350,p:24,g:1,fi:11,h:50},0.002), fila("huevo","huevo",204,{k:143,p:12.6,g:9.5,fi:0,h:0.7},0.006),
  fila("arroz","cer",300,{k:360,p:7,g:0.6,fi:1,h:80},0.0012), fila("aceite","grasa",40,{k:884,p:0,g:100,fi:0,h:0},0.003),
  fila("tomate","verd",400,{k:18,p:0.9,g:0.2,fi:1.2,h:3.9},0.0015), fila("platano","fruta",300,{k:89,p:1.1,g:0.3,fi:2.6,h:23},0.0011)];
const meta = {kcal:2000, prot:80, fib:25};
const libre = armaMenuBarato(meta, filas), conMin = armaMenuBarato(Object.assign({min:{huevo:150, platano:9999}}, meta), filas);
const g = (r,k) => (r.lineas.find(l=>l.it.k===k)||{g:0}).g;
const lineas = ["huevo","avena","lentejas","pan","pollo","aceite"].map(k=>({it:{k}, g:100}));
const rep = f => Object.fromEntries(Object.entries(repartoMenuSemana(lineas, f)).map(([c, ls])=>[c, ls.map(x=>x.l.it.k+":"+x.g)]));
console.log(JSON.stringify({huevoLibre:g(libre,"huevo"), huevoMin:g(conMin,"huevo"), platanoMin:g(conMin,"platano"), costoLibre:libre.costo, costoMin:conMin.costo,
  protMin:conMin.prot, todas:rep(["Desayuno","Almuerzo","Once","Cena"]), sinOnce:rep(["Desayuno","Almuerzo","Ensalada","Cena"]), nada:repartoMenuSemana(lineas, ["Ensalada"])}));"""
    r = json.loads(subprocess.run(["node", "-"], input=js, check=True, capture_output=True, text=True).stdout)
    assert r["huevoMin"] >= 150 - 1e-6 and r["huevoMin"] > r["huevoLibre"]
    assert abs(r["platanoMin"] - 300) < 1e-6                       # un mínimo mayor que el tope queda en el tope
    assert r["costoMin"] >= r["costoLibre"] - 1e-9 and r["protMin"] >= 80 - 1e-6
    assert r["todas"] == {"Desayuno": ["huevo:100", "avena:100"], "Almuerzo": ["lentejas:100", "aceite:50"],
                          "Once": ["pan:100"], "Cena": ["pollo:100", "aceite:50"]}
    assert r["sinOnce"]["Almuerzo"] == ["lentejas:100", "pan:100", "aceite:50"] and "Once" not in r["sinOnce"]
    assert r["nada"] is None


def test_alergias_sin_falsos_negativos_conocidos():
    """§73 QA fase 2: nombres que llevan el alérgeno aunque no lo digan (especies de pescado, «Moluscos, …», hummus,
    pesto, lasaña, mayonnaise…) se detectan; los platos compuestos se buscan en los ingredientes y no en el nombre de una
    receta casera; un producto envasado no se da por seguro hasta revisar su etiqueta; «tamari» no calza con «tamarindo»."""
    html = HTML.read_text(encoding="utf-8")
    tr = lambda a, b: html[html.index(a):html.index(b, html.index(a))]
    js = """
const sinTildes = t => String(t==null?"":t).toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g,"");
const S = {prefs:{alergias:[], equipos:["Horno"]}};
""" + _globales_seguridad(html) + next(l for l in html.splitlines() if l.startswith("const n = v =>")) + "\n" + tr("const ALERGENO_PAL", "const CARNE_PAL") + "const ESTILO_EXCLUYE = {};" + tr("const EQUIPO_PASOS", "function porcionesHogar") + tr("function hashTxt(t){", "function equipoSync(){") + """
const A = {}; let nA = 0;   // 12.ª ronda: el contador ya no se llama «n» (la regla de presentación usa n() de la app)
// auditoría 6 (R18-AUD-10): la fuente anotada ya NO prueba la procedencia; la prueba es la entrada del catálogo (como en la app,
// donde desdeCatalogo crea el alimento desde esa entrada). Cada alimento de tabla de esta prueba queda en el catálogo de prueba.
let CATALOGO = [], CAT_ID = null; """ + next(l for l in html.splitlines() if l.startswith("const catPorId =")) + """
const enCatalogo = x => { CATALOGO.push({i:x.ref, n:x.nombre, o:x.nombreOriginal||""}); CAT_ID = null; return x; };
// 13.ª ronda (R12-02): un nombre de tabla («Plátanos, crudo», «Abadejo de Alaska, crudo») es un alimento de TABLA de composición:
// lleva su referencia (fdc:). Sin ella, sin categoría ni ingredientes, la app lo trata ahora como composición desconocida.
// 14.ª ronda (R13-AUD A.3): el prefijo fdc: ya no basta; un alimento copiado de la tabla lleva su fuente (como lo deja
// desdeCatalogo: «… · FDC <id>»), que es lo que se verifica cuando el catálogo no está cargado.
const rec = (nombre, ...ing) => ({nombre, pasos:[], ing: ing.map(x=>{ const id = "a"+(nA++); A[id] = typeof x === "string" ? enCatalogo({nombre:x, ref:"fdc:"+id, fuente:"USDA FoodData Central (prueba) · FDC "+id}) : x; return {alim:id}; })});
const prueba = (al, r) => { S.prefs.alergias = [al]; return compatibilidad(r, id=>A[id]); };
const casos = {
  pescado: prueba("pescado", rec("Pescado al horno", "Abadejo de Alaska, crudo")).ok,
  moluscos: prueba("moluscos", rec("Salteado", "Moluscos, jibia, especies mixtas, crudo")).ok,
  mariscos: prueba("crustáceos", rec("Arroz", "Surtido de mariscos al agua")).ok,
  hummus: prueba("sésamo", rec("Tostada", "Hummus, comercial")).ok,
  pesto: prueba("frutos secos", rec("Fideos", "Pesto, listo para servir")).ok,
  lasana: prueba("trigo", rec("Almuerzo", "Lasaña vegetal, congelado")).ok,
  mayo: prueba("huevo", rec("Sándwich", {nombre:"Aderezo", nombreOriginal:"Real Mayo Mayonnaise"})).ok,
  panqueCasero: prueba("trigo", rec("Panqueques de avena y plátano", "Avena", "Plátanos, crudo", "Huevo, entero, crudo")).ok,
  envasado: prueba("maní", rec("Colación", {nombre:"Barra Quinoa Cacao", ref:"ean:7801234567890"})).motivos.join(" "),
  // 8.ª ronda (R7-02): la revisión de la etiqueta queda atada a la composición revisada (como el botón «Revisé el envase»)
  // 11.ª ronda (R10-02): y lleva su procedencia (equipo y producto), como la deja ese botón (revisionEtiqueta)
  envasadoRevisado: prueba("maní", rec("Colación", ((x)=>{ if(typeof versionComposicion==="function") x.etiquetaOk.version = versionComposicion(x); if(typeof procedenciaRevision==="function") Object.assign(x.etiquetaOk, {alimento: x.id || null, ref: x.ref || "", equipo: typeof equipoSync==="function" ? equipoSync() : "e-qa-equipo-de-prueba"}); /* 12.ª ronda (R11-02): con la presentación revisada (200 g), como la anota el botón */ if(typeof presentacionRevisada==="function") Object.assign(x.etiquetaOk, {envase: 200, envaseU: "g"}); return x; })({nombre:"Barra Quinoa Cacao", ref:"ean:7801234567891", gramosPorUnidad: 200, etiquetaOk:{alergias:["maní"], fecha:"2026-12-21"}}))).ok,
  revisadoOtraAlergia: prueba("leche", rec("Colación", {nombre:"Barra Quinoa Cacao", ref:"ean:7801234567892", etiquetaOk:{alergias:["maní"]}})).ok,
  tamarindo: prueba("soya", rec("Jugo", "Tamarindos, crudo")).ok,
  sinAlergia: (S.prefs.alergias = [], compatibilidad(rec("Colación", {nombre:"Barra", ref:"ean:1"}), id=>A[id]).ok),
  // auditoría 6 (R18-AUD-10): la MISMA receta, con la misma fuente anotada, mientras el catálogo NO está cargado: no se da por
  // segura (antes la fuente «… · FDC <id>» bastaba). Va al final: deja el catálogo sin cargar.
  panqueSinCatalogo: (()=>{ const r = rec("Panqueques de avena y plátano", "Avena", "Plátanos, crudo", "Huevo, entero, crudo");
    CATALOGO = null; CAT_ID = null; return prueba("trigo", r).ok; })()
};
console.log(JSON.stringify(casos));"""
    r = json.loads(subprocess.run(["node", "-"], input=js, check=True, capture_output=True, text=True).stdout)
    for k in ["pescado", "moluscos", "mariscos", "hummus", "pesto", "lasana", "mayo", "revisadoOtraAlergia"]:
        assert r[k] is False, k
    assert r["panqueCasero"] is True and r["tamarindo"] is True and r["envasadoRevisado"] is True and r["sinAlergia"] is True
    assert r["panqueSinCatalogo"] is False   # auditoría 6 (R18-AUD-10)
    assert "producto envasado sin revisar" in r["envasado"]


def test_integridad_conjunto_r8():
    """8.ª ronda (R7-22): al construir, el HTML exige integrity (SRI) de los bytes reales del módulo de datos y
    app/integridad.json corresponde a los archivos actuales (scripts/integridad.mjs --verificar)."""
    import shutil
    import subprocess
    if not shutil.which("node"):
        import pytest
        pytest.skip("sin node")
    r = subprocess.run(["node", str(ROOT / "scripts" / "integridad.mjs"), "--verificar"], capture_output=True, text=True)
    assert r.returncode == 0, r.stdout + r.stderr
    assert datos_app.verifica(ROOT / "app" / "Mi alimentacion v1.4.html")
