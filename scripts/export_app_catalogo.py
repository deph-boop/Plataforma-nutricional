#!/usr/bin/env python3
"""Exporta la base SQLite a archivos estáticos que la app carga por partes.

Uso: python3 scripts/export_app_catalogo.py data/nutricion.db data/extracted/catalogo.json app/datos

Genera:
  app/datos/catalogo.json           índice de búsqueda en el formato de la app v1.4 (todos los alimentos)
  app/datos/nutrientes/_meta.json   nombre, unidad y grupo de cada nutriente
  app/datos/nutrientes/NN.json      todos los nutrientes de cada alimento, repartidos en 64 partes;
                                    la app descarga solo la parte del alimento que se abre.
La parte se calcula con el mismo hash en Python y JavaScript: h = (h*31 + código) mod 2^32; parte = h mod 64.
Nutriente sin dato = ausente (nunca 0).
"""
import collections
import json
import pathlib
import sqlite3
import sys

CHUNKS = 64
CORE = {"energy_kcal": "k", "protein": "p", "carbohydrate": "h", "fat": "g", "fiber": "fi", "sodium": "s"}
MICRO = {"calcium": "ca", "iron": "fe", "magnesium": "mg", "potassium": "po", "zinc": "zn", "vitamin_c": "vc",
         "vitamin_a_rae": "va", "vitamin_d": "vd", "vitamin_b12": "b12", "folate": "fol", "sugars_total": "az",
         "fat_saturated": "sat", "cholesterol": "col", "water": "ag"}
FLAG = {"usda_sr": "SR", "usda_ff": "FF", "off": "OFF", "inta": "INTA"}
# Unidades USDA escritas para personas (la base guarda el código original).
UNIT_LABEL = {"kj": "kJ", "umol_te": "µmol TE", "mcg_re": "µg RE", "mg_gae": "mg GAE", "sp_gr": "densidad", "ph": "pH"}
GROUP_ORDER = ["energia", "macro", "vitamina", "mineral", "acido_graso", "aminoacido", "otro"]


def omegas(v):
    """Omega 3 y omega 6 (g por 100 g) desde los ácidos grasos de USDA. Se usa el valor n-3/n-6 específico cuando
    existe y, si no, el sin diferenciar (18:3 sin diferenciar es casi todo ALA; 18:2 sin diferenciar, casi todo
    linoleico): aproximación documentada en DATA_QUALITY.md. Sin ningún dato → None (nunca 0)."""
    def s(*partes):
        vals = [v.get(p) for p in partes]
        return None if all(x is None for x in vals) else sum(x for x in vals if x is not None)
    ala = v.get("ala") if v.get("ala") is not None else v.get("ala_undiff")
    n3 = s("epa", "dpa", "dha")
    n3 = None if ala is None and n3 is None else (ala or 0) + (n3 or 0)
    la = v.get("linoleic") if v.get("linoleic") is not None else v.get("linoleic_undiff")
    aa = v.get("usda_853") if v.get("usda_853") is not None else v.get("usda_620")
    n6 = None if la is None and aa is None else (la or 0) + (aa or 0)
    return (round(n3, 3) if n3 is not None else None), (round(n6, 3) if n6 is not None else None)


def chunk_of(food_id: str) -> int:
    h = 0
    for ch in food_id:
        h = (h * 31 + ord(ch)) & 0xFFFFFFFF
    return h % CHUNKS


def num(v):
    return float(f"{v:.4g}") if v is not None else None


def run(db_path, legacy_catalog, out_dir):
    out = pathlib.Path(out_dir)
    (out / "nutrientes").mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(db_path)
    legacy = {r["i"]: r for r in json.loads(pathlib.Path(legacy_catalog).read_text(encoding="utf-8"))}

    values = collections.defaultdict(dict)
    for fid, code, amount in con.execute("SELECT food_id, nutrient_code, amount FROM food_nutrients"):
        # Valores principales exactos (como en la app v1.4); el resto, 4 cifras significativas.
        values[fid][code] = amount if (code in CORE or code in MICRO) else num(amount)
    portions = {}
    for fid, label, grams in con.execute(
            "SELECT food_id, COALESCE(unit_name_es, unit_name), grams FROM food_portions ORDER BY food_id, grams"):
        portions.setdefault(fid, (label, grams))

    catalog = []
    chunks = collections.defaultdict(dict)
    rows = con.execute("SELECT id, name, name_original, category, subcategory, list_kind, source_id, review_status, "
                       "us_product, label_incomplete, note FROM foods ORDER BY rowid").fetchall()
    for fid, name, original, cat, sub, kind, source, status, us, incomplete, note in rows:
        v = values.get(fid, {})
        item = dict(legacy.get(fid, {}))           # conserva campos curados de la app (marca, contenido, unidad…)
        item.update({"i": fid, "n": name, "o": original or name, "c": cat, "f": FLAG[source],
                     "sc": sub or cat, "l": "b" if kind == "basico" else "s"})
        for code, key in CORE.items():
            if v.get(code) is not None:
                item[key] = v[code]
            else:
                item.pop(key, None)
        micro = {key: v[code] for code, key in MICRO.items() if v.get(code) is not None}
        n3, n6 = omegas(v)
        if n3 is not None:
            micro["n3"] = n3
        if n6 is not None:
            micro["n6"] = n6
        if micro:
            item["m"] = micro
        else:
            item.pop("m", None)
        if fid not in legacy:
            if us:
                item["x"] = 1
            if incomplete:
                item["v"] = 1
            if note:
                item["nota"] = note
            if fid in portions and portions[fid][1] > 0:
                item["u"], item["ul"] = round(portions[fid][1], 1), portions[fid][0]
        if status in ("traduccion_automatica", "traduccion_parcial"):
            item["tr"] = 1 if status == "traduccion_automatica" else 2
        if "k" not in item:                        # la app necesita energía para usar el alimento
            continue
        catalog.append(item)
        extra = {c: a for c, a in v.items() if c not in CORE and c not in MICRO}
        if extra:
            chunks[chunk_of(fid)][fid] = extra

    (out / "catalogo.json").write_text(json.dumps(catalog, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    meta = {}
    for code, name, unit, grp in con.execute("SELECT code, name_es, unit, COALESCE(grp,'otro') FROM nutrients"):
        if code not in CORE and code not in MICRO:
            meta[code] = [name, UNIT_LABEL.get(unit, unit), grp]
    meta = dict(sorted(meta.items(), key=lambda kv: (GROUP_ORDER.index(kv[1][2]) if kv[1][2] in GROUP_ORDER else 99, kv[1][0])))
    (out / "nutrientes" / "_meta.json").write_text(json.dumps({"partes": CHUNKS, "nutrientes": meta}, ensure_ascii=False,
                                                              separators=(",", ":")), encoding="utf-8")
    for n in range(CHUNKS):
        (out / "nutrientes" / f"{n:02d}.json").write_text(
            json.dumps(chunks.get(n, {}), ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    sizes = [(out / "nutrientes" / f"{n:02d}.json").stat().st_size for n in range(CHUNKS)]
    return {"alimentos_en_catalogo": len(catalog), "omitidos_sin_energia": len(rows) - len(catalog),
            "catalogo_kb": round((out / "catalogo.json").stat().st_size / 1024),
            "nutrientes_extra": len(meta), "partes": CHUNKS, "parte_max_kb": round(max(sizes) / 1024),
            "total_partes_kb": round(sum(sizes) / 1024)}


if __name__ == "__main__":
    for k, v in run(*sys.argv[1:4]).items():
        print(f"{k}\t{v}")
