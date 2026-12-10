#!/usr/bin/env python3
"""Agrega omega 3 y omega 6 ("n3", "n6", g por 100 g) al campo "m" de app/datos/catalogo.json sin regenerar el resto
(misma regla que export_app_catalogo.omegas). Uso: python3 scripts/agrega_omega_catalogo.py data/nutricion.db app/datos/catalogo.json"""
import collections
import json
import pathlib
import sqlite3
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from export_app_catalogo import omegas  # noqa: E402

COD = ("ala", "ala_undiff", "epa", "dpa", "dha", "linoleic", "linoleic_undiff", "usda_853", "usda_620")


def run(db, cat_path):
    con = sqlite3.connect(db)
    v = collections.defaultdict(dict)
    q = f"SELECT food_id, nutrient_code, amount FROM food_nutrients WHERE nutrient_code IN ({','.join('?' * len(COD))})"
    for fid, code, amount in con.execute(q, COD):
        v[fid][code] = amount
    cat = json.loads(pathlib.Path(cat_path).read_text(encoding="utf-8"))
    n = 0
    for x in cat:
        n3, n6 = omegas(v.get(x["i"], {}))
        if n3 is None and n6 is None:
            continue
        m = x.setdefault("m", {})
        if n3 is not None:
            m["n3"] = n3
        if n6 is not None:
            m["n6"] = n6
        n += 1
    pathlib.Path(cat_path).write_text(json.dumps(cat, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{n} de {len(cat)} alimentos con omega 3 u omega 6 → {cat_path}")


if __name__ == "__main__":
    run(*sys.argv[1:3])
