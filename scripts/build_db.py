#!/usr/bin/env python3
"""Construye la base SQLite normalizada a partir de los datos extraídos del HTML v1.4.

Uso:
  python3 scripts/extract_html_data.py "app/Mi alimentacion v1.4.html" data/extracted
  python3 scripts/build_db.py data/extracted data/nutricion.db

El esquema (db/schema.sql) usa SQL compatible con SQLite y Cloudflare D1.
Regla: un nutriente desconocido NO se guarda (ausencia = NULL); nunca se rellena con 0.
Las fotos incrustadas en base64 se escriben como archivos en data/images/recetas/.
"""
import base64
import json
import pathlib
import sqlite3
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SCHEMA = ROOT / "db" / "schema.sql"
IMG_DIR = ROOT / "data" / "images" / "recetas"

SOURCES = {
    "usda_sr": ("USDA FoodData Central — SR Legacy (2018)", "Dominio público (EE.UU.)", "https://fdc.nal.usda.gov/"),
    "usda_ff": ("USDA FoodData Central — Foundation Foods", "Dominio público (EE.UU.)", "https://fdc.nal.usda.gov/"),
    "inta": ("INTA, Universidad de Chile — Vida Nutritiva (2018)", "Por verificar", "https://inta.uchile.cl/"),
    "off": ("Open Food Facts", "ODbL (datos) / CC BY-SA (imágenes)", "https://world.openfoodfacts.org/"),
    "odepa": ("ODEPA — Precios al Consumidor", "CC BY", "https://datos.odepa.gob.cl/"),
    "web_retail": ("Precios publicados en sitios web de supermercados (consulta manual)", "Referencia puntual", None),
    "app_v14": ("App Mi alimentación v1.4 (recetario propio)", "Propio", None),
    "propias_ia": ("Recetas propias del proyecto redactadas con ayuda de IA (data/recetas/propias.py)", "Propio", None),
}
SOURCE_BY_FLAG = {"SR": "usda_sr", "FF": "usda_ff", "INTA": "inta", "OFF": "off"}

# código en la app -> (código estándar, nombre, unidad por 100 g)
NUTRIENTS = {
    "k": ("energy_kcal", "Energía", "kcal", "208", "energia"),
    "p": ("protein", "Proteínas", "g", "203", "macro"),
    "h": ("carbohydrate", "Carbohidratos totales", "g", "205", "macro"),
    "g": ("fat", "Grasas totales", "g", "204", "macro"),
    "fi": ("fiber", "Fibra alimentaria", "g", "291", "macro"),
    "s": ("sodium", "Sodio", "mg", "307", "mineral"),
    "ca": ("calcium", "Calcio", "mg", "301", "mineral"),
    "fe": ("iron", "Hierro", "mg", "303", "mineral"),
    "mg": ("magnesium", "Magnesio", "mg", "304", "mineral"),
    "po": ("potassium", "Potasio", "mg", "306", "mineral"),
    "zn": ("zinc", "Zinc", "mg", "309", "mineral"),
    "vc": ("vitamin_c", "Vitamina C", "mg", "401", "vitamina"),
    "va": ("vitamin_a_rae", "Vitamina A", "µg", "320", "vitamina"),
    "vd": ("vitamin_d", "Vitamina D", "µg", "328", "vitamina"),
    "b12": ("vitamin_b12", "Vitamina B12", "µg", "418", "vitamina"),
    "fol": ("folate", "Folato", "µg", "417", "vitamina"),
    "az": ("sugars_total", "Azúcares totales", "g", "269", "macro"),
    "sat": ("fat_saturated", "Grasas saturadas", "g", "606", "acido_graso"),
    "col": ("cholesterol", "Colesterol", "mg", "601", "macro"),
    "ag": ("water", "Agua", "g", "255", "macro"),
}
MEAL = {"desayuno": "desayuno", "almuerzo": "almuerzo", "cena": "cena", "colacion": "colacion", "postentreno": "post_entreno"}


def ean_valid(code: str) -> bool:
    if not code.isdigit() or len(code) not in (8, 12, 13, 14):
        return False
    d = [int(x) for x in code][::-1]
    s = sum(v * (1 if i % 2 else 3) for i, v in enumerate(d[1:]))
    return (10 - s % 10) % 10 == d[0]


def load(src: pathlib.Path, name: str):
    return json.loads((src / name).read_text(encoding="utf-8"))


def build(src_dir: str, db_path: str) -> dict:
    src = pathlib.Path(src_dir)
    db = pathlib.Path(db_path)
    if db.exists():
        db.unlink()
    con = sqlite3.connect(db)
    con.executescript(SCHEMA.read_text(encoding="utf-8"))
    cur = con.cursor()

    cur.executemany("INSERT INTO data_sources(id,name,license,url) VALUES (?,?,?,?)",
                    [(k, *v) for k, v in SOURCES.items()])
    cur.executemany("INSERT INTO nutrients(code,name_es,unit,usda_number,grp) VALUES (?,?,?,?,?)", list(NUTRIENTS.values()))

    # ---- catálogo: alimentos genéricos y productos
    catalog = load(src, "catalogo.json")
    for r in catalog:
        fid = r["i"]
        source = SOURCE_BY_FLAG[r["f"]]
        cur.execute(
            "INSERT INTO foods(id,name,name_original,category,subcategory,list_kind,source_id,source_ref,"
            "is_product,us_product,label_incomplete,note) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",
            (fid, r["n"], r.get("o"), r["c"], r.get("sc"), {"b": "basico", "s": "supermercado"}[r["l"]], source,
             fid.split(":", 1)[1], int(r["f"] == "OFF" or r.get("x") == 1), int(r.get("x") == 1),
             int(r.get("v") == 1), r.get("nota")))
        values = {k: r.get(k) for k in ("k", "p", "h", "g", "fi", "s")}
        values.update(r.get("m") or {})
        cur.executemany("INSERT INTO food_nutrients(food_id,nutrient_code,amount) VALUES (?,?,?)",
                        [(fid, NUTRIENTS[k][0], float(v)) for k, v in values.items()
                         if v is not None and k in NUTRIENTS])   # n3/n6 son calculados (no se guardan como nutriente)
        if r["f"] == "OFF":
            code = fid.split(":", 1)[1]
            cur.execute("INSERT INTO products(food_id,barcode,barcode_valid,brand,quantity_text) VALUES (?,?,?,?,?)",
                        (fid, code, int(ean_valid(code)), r.get("b"), r.get("q")))
        if r.get("u"):
            cur.execute("INSERT INTO food_portions(food_id,unit_name,grams,unit_name_es) VALUES (?,?,?,?)",
                        (fid, r.get("ul") or "unidad", float(r["u"]), r.get("ul") or "unidad"))

    # ---- precios
    def retailer_id(name: str, kind: str) -> int:
        row = cur.execute("SELECT id FROM retailers WHERE name=?", (name,)).fetchone()
        if row:
            return row[0]
        cur.execute("INSERT INTO retailers(name,kind) VALUES (?,?)", (name, kind))
        return cur.lastrowid

    known_ids = {r["i"] for r in catalog}
    skipped = 0
    odepa = load(src, "odepa.json")
    for fid, obs in odepa["refs"].items():
        if fid not in known_ids:
            skipped += len(obs)
            continue
        for o in obs:
            cur.execute(
                "INSERT INTO price_observations(food_id,retailer_id,price_clp,quantity,unit,waste_pct,price_min,price_max,"
                "description,observed_date,period,channel,region,commune,source_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
                (fid, retailer_id(o["t"], "referencia_odepa"), o["p"], o["c"], o["u"], o.get("m") or 0, o.get("min"),
                 o.get("max"), o.get("d"), odepa["fecha"], odepa["periodo"], "presencial",
                 "La Araucanía", "Temuco", "odepa"))
    for code, fid in odepa.get("base", {}).items():
        cur.execute("INSERT OR IGNORE INTO food_external_ids(food_id,system,code) VALUES (?,?,?)", (fid, "odepa", code))

    sup = load(src, "super.json")
    for fid, obs in sup["refs"].items():
        if fid not in known_ids:
            skipped += len(obs)
            continue
        for o in obs:
            is_online = o["t"] in ("Líder", "Jumbo")
            cur.execute(
                "INSERT INTO price_observations(food_id,retailer_id,price_clp,quantity,unit,waste_pct,description,"
                "observed_date,channel,region,commune,source_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",
                (fid, retailer_id(o["t"], "supermercado" if is_online else "referencia_odepa"), o["p"], o["c"], o["u"],
                 o.get("m") or 0, o.get("d"), sup["fecha"], "online" if is_online else "presencial",
                 None if is_online else "La Araucanía", None if is_online else "Temuco",
                 "web_retail" if is_online else "odepa"))

    # ---- recetas
    IMG_DIR.mkdir(parents=True, exist_ok=True)
    rec = load(src, "recetario.json")
    for r in rec["recetas"]:
        img_path = None
        img = r.get("img") or ""
        if img.startswith("data:image/"):
            header, b64 = img.split(",", 1)
            ext = header.split("/")[1].split(";")[0].replace("jpeg", "jpg")
            fname = r["id"].replace(":", "_") + "." + ext
            (IMG_DIR / fname).write_bytes(base64.b64decode(b64))
            img_path = f"data/images/recetas/{fname}"
        elif img.startswith("datos/"):
            img_path = "app/" + img          # fotos propias del propietario (app/datos/fotos_propias/)
        cred = r.get("credito") or {}
        cur.execute(
            "INSERT INTO recipes(id,name,meal_type,cuisine,servings,prep_min,cook_min,note,image_path,image_author,"
            "image_license,image_url,source_id,review_status) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (r["id"], r["nombre"], MEAL.get(r["momento"], r["momento"]), r.get("cocina"), r.get("porciones"),
             r.get("minPrep"), r.get("minCoc"), r.get("nota"), img_path, cred.get("autor"), cred.get("licencia"),
             cred.get("url"), *(("propias_ia", "propuesta_ia") if r.get("origen") == "propuesta-ia" else ("app_v14", "heredado"))))
        cur.executemany("INSERT INTO recipe_ingredients(recipe_id,position,food_id,grams) VALUES (?,?,?,?)",
                        [(r["id"], i, x["ref"], x["g"]) for i, x in enumerate(r["ing"], 1)])
        cur.executemany("INSERT INTO recipe_steps(recipe_id,position,text) VALUES (?,?,?)",
                        [(r["id"], i, t) for i, t in enumerate(r.get("pasos", []), 1)])

    # Comercios configurados en la app (lista TIENDAS_BASE)
    for name, kind, active in STORES:
        cur.execute("INSERT OR IGNORE INTO retailers(name,kind) VALUES (?,?)", (name, kind))
        cur.execute("UPDATE retailers SET active=? WHERE name=?", (int(active), name))

    con.commit()
    stats = {t: con.execute(f"SELECT COUNT(*) FROM {t}").fetchone()[0] for t in (
        "foods", "food_nutrients", "products", "food_portions", "retailers", "price_observations",
        "recipes", "recipe_ingredients", "recipe_steps")}
    stats["price_observations_skipped_unknown_food"] = skipped
    con.close()
    return stats


STORES = [
    ("Líder", "supermercado", True), ("Jumbo", "supermercado", True), ("Santa Isabel", "supermercado", True),
    ("Unimarc", "supermercado", True), ("Tottus", "supermercado", False), ("Montserrat", "supermercado", False),
    ("Mayorista 10", "mayorista", True), ("Alvi", "mayorista", True), ("Economax", "mayorista", True),
    ("Super Bodega aCuenta", "mayorista", True), ("Ekono", "mayorista", True), ("Superoferta", "mayorista", True),
    ("Cugat", "regional", True), ("Trébol", "regional", True), ("Eltit", "regional", True),
    ("Feria Pinto", "feria", True), ("Verdulería", "feria", True), ("Carnicería", "especializada", True),
    ("Frutos secos", "especializada", True), ("Almacén", "otro", True), ("Panadería", "especializada", True),
]

if __name__ == "__main__":
    for k, v in build(sys.argv[1], sys.argv[2]).items():
        print(f"{k}\t{v}")
