#!/usr/bin/env python3
"""Importa ODEPA "Precios al Consumidor" (CSV anual, licencia CC BY) a la base SQLite.

Uso:
  python3 scripts/import_odepa.py data/nutricion.db data/raw/odepa/precio_consumidor_2026.csv [--descargar 2026]

--descargar AÑO  baja primero el CSV desde datos.odepa.gob.cl (API CKAN) a la ruta indicada.

Idempotente: la clave (producto, año, semana, región, sector, tipo de punto) evita duplicados;
si ODEPA corrige un valor, se actualiza. Enlace producto→alimento: data/mappings/odepa_productos.csv
(curado; los productos sin enlace se guardan con food_id NULL, sin inventar coincidencias).
"""
import csv
import json
import pathlib
import sqlite3
import sys
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
MAPPING = ROOT / "data" / "mappings" / "odepa_productos.csv"
CKAN = "https://datos.odepa.gob.cl/api/3/action/package_show?id=precios-consumidor"


def download(year: str, dest: pathlib.Path) -> str:
    with urllib.request.urlopen(CKAN, timeout=60) as r:
        pkg = json.load(r)["result"]
    res = next(x for x in pkg["resources"] if x["name"].strip().endswith(year))
    dest.parent.mkdir(parents=True, exist_ok=True)
    urllib.request.urlretrieve(res["url"], dest)
    return res.get("last_modified") or res.get("created") or ""


def normalize(name: str) -> str:
    """'Ajo|Chino|Primera' -> 'Ajo Chino'; 'Brócoli|Sin especificar|Segunda' -> 'Brócoli'."""
    if "|" in name:
        product, variety, *_ = name.split("|")
        return product if variety == "Sin especificar" else f"{product} {variety}"
    return name


def num(s: str):
    s = (s or "").strip().replace(",", ".")
    return float(s) if s else None


def run(db_path: str, csv_path: str, version: str = "") -> dict:
    mapping = {r["producto_odepa_normalizado"]: (r["food_id"], r["metodo"])
               for r in csv.DictReader(open(MAPPING, encoding="utf-8"))}
    con = sqlite3.connect(db_path)
    con.execute("PRAGMA foreign_keys = ON")
    cur = con.cursor()
    known_foods = {r[0] for r in cur.execute("SELECT id FROM foods")}
    cur.execute("INSERT INTO import_jobs(source_id,dataset_version) VALUES ('odepa',?)",
                (version or pathlib.Path(csv_path).name,))
    job = cur.lastrowid

    products = {(p, u): i for i, p, u in cur.execute("SELECT id, producto, unidad FROM odepa_products")}
    before = cur.execute("SELECT COUNT(*) FROM odepa_prices").fetchone()[0]
    processed = rejected = 0
    batch = []
    with open(csv_path, encoding="utf-8-sig", newline="") as fh:
        for r in csv.DictReader(fh):
            processed += 1
            avg = num(r["Precio promedio"])
            if avg is None or avg <= 0:
                rejected += 1
                continue
            key = (r["Producto"], r["Unidad"])
            if key not in products:
                food_id, method = mapping.get(normalize(r["Producto"]), (None, None))
                if food_id not in known_foods:
                    food_id, method = None, None
                cur.execute("INSERT INTO odepa_products(producto,grupo,unidad,food_id,map_method) VALUES (?,?,?,?,?)",
                            (r["Producto"], r["Grupo"], r["Unidad"], food_id, method))
                products[key] = cur.lastrowid
            batch.append((products[key], int(r["Anio"]), int(r["Semana"]), r["Fecha inicio"], r["Fecha termino"],
                          int(r["ID region"]), r["Region"], r["Sector"], r["Tipo de punto monitoreo"],
                          num(r["Precio minimo"]), num(r["Precio maximo"]), avg))
            if len(batch) >= 20000:
                _flush(cur, batch)
    _flush(cur, batch)
    after = cur.execute("SELECT COUNT(*) FROM odepa_prices").fetchone()[0]
    stats = {"records_available": processed, "new_price_rows": after - before, "records_rejected": rejected,
             "products": len(products),
             "products_linked": cur.execute("SELECT COUNT(*) FROM odepa_products WHERE food_id IS NOT NULL").fetchone()[0],
             "latest_week_end": cur.execute("SELECT MAX(fecha_termino) FROM odepa_prices").fetchone()[0]}
    cur.execute("UPDATE import_jobs SET finished_at=datetime('now'), status='completado', records_available=?, "
                "records_processed=?, records_rejected=?, notes=? WHERE id=?",
                (processed, processed, rejected, json.dumps(stats, ensure_ascii=False), job))
    con.commit()
    con.close()
    return stats


def _flush(cur, batch):
    cur.executemany(
        "INSERT INTO odepa_prices VALUES (?,?,?,?,?,?,?,?,?,?,?,?) "
        "ON CONFLICT(product_id,anio,semana,region_id,sector,tipo_punto) DO UPDATE SET "
        "precio_min=excluded.precio_min, precio_max=excluded.precio_max, precio_prom=excluded.precio_prom", batch)
    batch.clear()


if __name__ == "__main__":
    args = sys.argv[1:]
    version = ""
    if "--descargar" in args:
        i = args.index("--descargar")
        year = args[i + 1]
        del args[i:i + 2]
        version = f"{year} (modificado {download(year, pathlib.Path(args[1]))})"
    for k, v in run(args[0], args[1], version).items():
        print(f"{k}\t{v}")
