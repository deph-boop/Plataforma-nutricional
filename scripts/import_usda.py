#!/usr/bin/env python3
"""Importa USDA FoodData Central (SR Legacy o Foundation Foods, CSV) sobre la base SQLite.

Uso:
  python3 scripts/import_usda.py data/nutricion.db data/raw/usda_sr/<carpeta_csv> sr 2018-04
  python3 scripts/import_usda.py data/nutricion.db data/raw/usda_ff/<carpeta_csv> ff 2026-10-29

Idempotente: se puede volver a ejecutar; no duplica alimentos, nutrientes ni porciones.
- Alimentos ya existentes: conserva los valores que ya tenían y agrega los nutrientes que faltaban.
- Alimentos nuevos: se agregan con nombre en inglés y review_status='pendiente_traduccion'.
- Nutrientes sin dato en USDA no se guardan (NULL). Un 0 publicado por USDA sí se guarda (cero confirmado).
Fuente: dominio público (U.S. Department of Agriculture, Agricultural Research Service).
"""
import csv
import pathlib
import sqlite3
import sys

# número USDA -> (código, nombre en español, grupo). Los nutrientes no listados se guardan con nombre en inglés.
ES = {
    "208": ("energy_kcal", "Energía", "energia"), "268": ("energy_kj", "Energía (kJ)", "energia"),
    "203": ("protein", "Proteínas", "macro"), "204": ("fat", "Grasas totales", "macro"),
    "205": ("carbohydrate", "Carbohidratos totales", "macro"), "291": ("fiber", "Fibra alimentaria", "macro"),
    "269": ("sugars_total", "Azúcares totales", "macro"), "539": ("sugars_added", "Azúcares añadidos", "macro"),
    "209": ("starch", "Almidón", "macro"), "255": ("water", "Agua", "macro"), "207": ("ash", "Cenizas", "macro"),
    "221": ("alcohol", "Alcohol", "otro"), "262": ("caffeine", "Cafeína", "otro"), "263": ("theobromine", "Teobromina", "otro"),
    "601": ("cholesterol", "Colesterol", "macro"),
    "606": ("fat_saturated", "Grasas saturadas", "acido_graso"), "645": ("fat_monounsaturated", "Grasas monoinsaturadas", "acido_graso"),
    "646": ("fat_polyunsaturated", "Grasas poliinsaturadas", "acido_graso"), "605": ("fat_trans", "Grasas trans", "acido_graso"),
    "629": ("epa", "EPA (20:5 n-3)", "acido_graso"), "621": ("dha", "DHA (22:6 n-3)", "acido_graso"),
    "631": ("dpa", "DPA (22:5 n-3)", "acido_graso"), "851": ("ala", "ALA (18:3 n-3)", "acido_graso"),
    "675": ("linoleic", "Ácido linoleico (18:2 n-6)", "acido_graso"), "619": ("ala_undiff", "18:3 sin diferenciar", "acido_graso"),
    "618": ("linoleic_undiff", "18:2 sin diferenciar", "acido_graso"),
    "301": ("calcium", "Calcio", "mineral"), "303": ("iron", "Hierro", "mineral"), "304": ("magnesium", "Magnesio", "mineral"),
    "305": ("phosphorus", "Fósforo", "mineral"), "306": ("potassium", "Potasio", "mineral"), "307": ("sodium", "Sodio", "mineral"),
    "309": ("zinc", "Zinc", "mineral"), "312": ("copper", "Cobre", "mineral"), "315": ("manganese", "Manganeso", "mineral"),
    "317": ("selenium", "Selenio", "mineral"), "313": ("fluoride", "Flúor", "mineral"), "314": ("iodine", "Yodo", "mineral"),
    "320": ("vitamin_a_rae", "Vitamina A (RAE)", "vitamina"), "318": ("vitamin_a_iu", "Vitamina A (UI)", "vitamina"),
    "319": ("retinol", "Retinol", "vitamina"), "321": ("beta_carotene", "Betacaroteno", "vitamina"),
    "322": ("alpha_carotene", "Alfacaroteno", "vitamina"), "334": ("beta_cryptoxanthin", "Betacriptoxantina", "vitamina"),
    "337": ("lycopene", "Licopeno", "otro"), "338": ("lutein_zeaxanthin", "Luteína + zeaxantina", "otro"),
    "401": ("vitamin_c", "Vitamina C", "vitamina"), "328": ("vitamin_d", "Vitamina D (D2 + D3)", "vitamina"),
    "324": ("vitamin_d_iu", "Vitamina D (UI)", "vitamina"), "325": ("vitamin_d2", "Vitamina D2", "vitamina"),
    "326": ("vitamin_d3", "Vitamina D3", "vitamina"), "323": ("vitamin_e", "Vitamina E (alfa-tocoferol)", "vitamina"),
    "573": ("vitamin_e_added", "Vitamina E añadida", "vitamina"), "430": ("vitamin_k1", "Vitamina K1 (filoquinona)", "vitamina"),
    "428": ("vitamin_k2_mk4", "Vitamina K2 (MK-4)", "vitamina"),
    "404": ("thiamin", "Vitamina B1 (tiamina)", "vitamina"), "405": ("riboflavin", "Vitamina B2 (riboflavina)", "vitamina"),
    "406": ("niacin", "Vitamina B3 (niacina)", "vitamina"), "410": ("pantothenic_acid", "Vitamina B5 (ácido pantoténico)", "vitamina"),
    "415": ("vitamin_b6", "Vitamina B6", "vitamina"), "416": ("biotin", "Vitamina B7 (biotina)", "vitamina"),
    "417": ("folate", "Folato total (B9)", "vitamina"), "431": ("folic_acid", "Ácido fólico", "vitamina"),
    "432": ("folate_food", "Folato de alimentos", "vitamina"), "435": ("folate_dfe", "Folato (DFE)", "vitamina"),
    "418": ("vitamin_b12", "Vitamina B12", "vitamina"), "578": ("vitamin_b12_added", "Vitamina B12 añadida", "vitamina"),
    "421": ("choline", "Colina", "vitamina"), "454": ("betaine", "Betaína", "otro"),
    "501": ("tryptophan", "Triptófano", "aminoacido"), "502": ("threonine", "Treonina", "aminoacido"),
    "503": ("isoleucine", "Isoleucina", "aminoacido"), "504": ("leucine", "Leucina", "aminoacido"),
    "505": ("lysine", "Lisina", "aminoacido"), "506": ("methionine", "Metionina", "aminoacido"),
    "507": ("cystine", "Cistina", "aminoacido"), "508": ("phenylalanine", "Fenilalanina", "aminoacido"),
    "509": ("tyrosine", "Tirosina", "aminoacido"), "510": ("valine", "Valina", "aminoacido"),
    "511": ("arginine", "Arginina", "aminoacido"), "512": ("histidine", "Histidina", "aminoacido"),
    "513": ("alanine", "Alanina", "aminoacido"), "514": ("aspartic_acid", "Ácido aspártico", "aminoacido"),
    "515": ("glutamic_acid", "Ácido glutámico", "aminoacido"), "516": ("glycine", "Glicina", "aminoacido"),
    "517": ("proline", "Prolina", "aminoacido"), "518": ("serine", "Serina", "aminoacido"),
    "521": ("hydroxyproline", "Hidroxiprolina", "aminoacido"),
}
# Si el alimento no trae energía 208 (frecuente en Foundation), se usa Atwater específico (958) o general (957).
ENERGY_FALLBACK = ("958", "957")
UNITS = {"G": "g", "MG": "mg", "UG": "µg", "KCAL": "kcal", "KJ": "kJ", "IU": "UI", "MG_ATE": "mg", "SP_GR": "sp_gr"}

# Categoría USDA -> (categoría de la app, subcategoría en español). None = no se importa.
CATEGORY = {
    "1": ("Lácteos", "Lácteos y huevos"), "2": ("Condimentos", "Especias y hierbas"), "3": ("Otros", "Alimentos infantiles"),
    "4": ("Aceites", "Grasas y aceites"), "5": ("Carnes", "Aves"), "6": ("Abarrotes", "Sopas, salsas y jugos de carne"),
    "7": ("Carnes", "Cecinas y embutidos"), "8": ("Cereales", "Cereales de desayuno"), "9": ("Frutas", "Frutas y jugos"),
    "10": ("Carnes", "Cerdo"), "11": ("Verduras", "Verduras y hortalizas"), "12": ("Frutos secos", "Frutos secos y semillas"),
    "13": ("Carnes", "Vacuno"), "14": ("Bebidas", "Bebidas"), "15": ("Pescados", "Pescados y mariscos"),
    "16": ("Legumbres", "Legumbres"), "17": ("Carnes", "Cordero, ternera y caza"), "18": ("Cereales", "Panadería y pastelería"),
    "19": ("Abarrotes", "Dulces"), "20": ("Cereales", "Cereales, granos y pastas"), "21": ("Otros", "Comida rápida"),
    "22": ("Otros", "Platos preparados"), "23": ("Abarrotes", "Snacks"), "24": ("Otros", "Alimentos tradicionales de pueblos originarios de EE.UU."),
    "25": ("Otros", "Comida de restaurante"), "26": ("Otros", "Productos de marca"), "27": None, "28": ("Bebidas", "Bebidas alcohólicas"),
}


def rows(folder: pathlib.Path, name: str):
    with open(folder / name, newline="", encoding="utf-8") as fh:
        yield from csv.DictReader(fh)


def ensure_nutrients(cur, folder):
    """Devuelve {nutrient_id USDA: código interno} creando los nutrientes que falten."""
    by_number = {r[0]: r[1] for r in cur.execute("SELECT usda_number, code FROM nutrients WHERE usda_number IS NOT NULL")}
    mapping = {}
    for r in rows(folder, "nutrient.csv"):
        nbr = (r["nutrient_nbr"] or "").split(".")[0] or None
        unit = UNITS.get(r["unit_name"], r["unit_name"].lower())
        if nbr in by_number:
            code = by_number[nbr]
        elif nbr in ES:
            code, name_es, grp = ES[nbr]
            cur.execute("INSERT OR IGNORE INTO nutrients(code,name_es,unit,usda_number,name_en,grp) VALUES (?,?,?,?,?,?)",
                        (code, name_es, unit, nbr, r["name"], grp))
            cur.execute("UPDATE nutrients SET usda_number=COALESCE(usda_number,?), name_en=COALESCE(name_en,?) WHERE code=?",
                        (nbr, r["name"], code))
            by_number[nbr] = code
        else:
            code = f"usda_{nbr or 'id' + r['id']}"
            cur.execute("INSERT OR IGNORE INTO nutrients(code,name_es,unit,usda_number,name_en,grp) VALUES (?,?,?,?,?,?)",
                        (code, r["name"], unit, nbr, r["name"], "otro"))
            if nbr:
                by_number[nbr] = code
        mapping[r["id"]] = (code, nbr)
    return mapping


def run(db_path: str, folder: str, kind: str, version: str) -> dict:
    folder = pathlib.Path(folder)
    source = {"sr": "usda_sr", "ff": "usda_ff"}[kind]
    con = sqlite3.connect(db_path)
    con.execute("PRAGMA foreign_keys = ON")
    cur = con.cursor()
    cur.execute("INSERT INTO import_jobs(source_id,dataset_version) VALUES (?,?)", (source, version))
    job = cur.lastrowid
    nut = ensure_nutrients(cur, folder)

    if kind == "ff":
        wanted = {r["fdc_id"] for r in rows(folder, "foundation_food.csv")}
    else:
        wanted = {r["fdc_id"] for r in rows(folder, "food.csv") if r["data_type"] == "sr_legacy_food"}

    foods = {r["fdc_id"]: r for r in rows(folder, "food.csv") if r["fdc_id"] in wanted}
    existing = {r[0] for r in cur.execute("SELECT id FROM foods")}
    inserted_foods = rejected = 0
    for fdc, r in foods.items():
        fid = f"fdc:{fdc}"
        cat = CATEGORY.get(r["food_category_id"] or "", ("Otros", None))
        if cat is None:
            rejected += 1
            continue
        if fid not in existing:
            category, sub = cat
            if category == "Lácteos" and r["description"].lower().startswith("egg"):
                category = "Huevos"
            cur.execute(
                "INSERT INTO foods(id,name,name_original,category,subcategory,list_kind,source_id,source_ref,review_status) "
                "VALUES (?,?,?,?,?,?,?,?,?)",
                (fid, r["description"], r["description"], category, sub, "basico", source, fdc, "pendiente_traduccion"))
            existing.add(fid)
            inserted_foods += 1

    # Nutrientes: se guardan solo los que el alimento no tenía.
    have = {(f, n) for f, n in cur.execute("SELECT food_id, nutrient_code FROM food_nutrients")}
    energy_alt = {}
    batch = []
    for r in rows(folder, "food_nutrient.csv"):
        if r["fdc_id"] not in foods or f"fdc:{r['fdc_id']}" not in existing or r["amount"] in ("", None):
            continue
        code, nbr = nut.get(r["nutrient_id"], (None, None))
        if code is None:
            continue
        fid = f"fdc:{r['fdc_id']}"
        if nbr in ENERGY_FALLBACK:
            energy_alt.setdefault(fid, {})[nbr] = float(r["amount"])
        if (fid, code) in have:
            continue
        have.add((fid, code))
        batch.append((fid, code, float(r["amount"])))
    for fid, alts in energy_alt.items():
        if (fid, "energy_kcal") not in have:
            value = alts.get("958", alts.get("957"))
            batch.append((fid, "energy_kcal", value))
            have.add((fid, "energy_kcal"))
    cur.executemany("INSERT INTO food_nutrients(food_id,nutrient_code,amount) VALUES (?,?,?)", batch)

    # Porciones domésticas (en inglés por ahora; traducción pendiente).
    units = {r["id"]: r["name"] for r in rows(folder, "measure_unit.csv")}
    before = cur.execute("SELECT COUNT(*) FROM food_portions").fetchone()[0]
    for r in rows(folder, "food_portion.csv"):
        fid = f"fdc:{r['fdc_id']}"
        if r["fdc_id"] not in foods or fid not in existing or not r["gram_weight"]:
            continue
        grams = float(r["gram_weight"])
        if grams <= 0:
            continue
        unit = units.get(r["measure_unit_id"], "")
        unit = "" if unit == "undetermined" else unit
        label = " ".join(x for x in [r["amount"] or "", unit, r["portion_description"] or "", r["modifier"] or ""] if x).strip()
        cur.execute("INSERT OR IGNORE INTO food_portions(food_id,unit_name,grams) VALUES (?,?,?)", (fid, label or "porción", grams))
    portions = cur.execute("SELECT COUNT(*) FROM food_portions").fetchone()[0] - before

    stats = {"records_available": len(foods), "foods_inserted": inserted_foods, "nutrients_inserted": len(batch),
             "portions_inserted": portions, "records_rejected": rejected}
    cur.execute("UPDATE import_jobs SET finished_at=datetime('now'), status='completado', records_available=?, "
                "records_processed=?, foods_inserted=?, nutrients_inserted=?, portions_inserted=?, records_rejected=? WHERE id=?",
                (len(foods), len(foods), inserted_foods, len(batch), portions, rejected, job))
    con.commit()
    con.close()
    return stats


if __name__ == "__main__":
    for k, v in run(*sys.argv[1:5]).items():
        print(f"{k}\t{v}")
