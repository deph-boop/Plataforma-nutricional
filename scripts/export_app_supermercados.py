#!/usr/bin/env python3
"""Exporta el catálogo online de supermercados (tablas retailer_*) a un archivo compacto para la app.

Uso: python3 scripts/export_app_supermercados.py data/nutricion.db app/datos/supermercados.json [--dias 14] [--previo ARCHIVO]

--previo: si una tienda no tiene datos en la base (p. ej. el sitio bloqueó la lectura), se conservan sus productos
del archivo anterior con su fecha original (la app los mostrará con esa fecha, no como nuevos).

Incluye cada producto visto en los últimos N días (por tienda, desde su última lectura) con su precio más reciente.
Formato (listas en vez de objetos para que pese menos):
  {"version", "generado", "tiendas": {"Jumbo": {"base": url, "fecha": "AAAA-MM-DD"}, ...},
   "cats": [slug, ...],
   "campos": [...],  # nombres de las columnas de "p"
   "p": [[tienda, ruta, nombre, marca, cat, precio, precio_normal, precio_tarjeta, tamaño, unidad, disponible,
          precio_medida, medida], ...]}   # precio_medida: el que muestra la tienda por kg, l o un
Sin dato = null (nunca 0).
"""
import datetime
import json
import pathlib
import sqlite3
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from import_supermercado import TIENDAS  # noqa: E402

BASES = {c["retailer"]: c["base"] for c in TIENDAS.values()}
CAMPOS = ["tienda", "ruta", "nombre", "marca", "cat", "precio", "precio_normal", "precio_tarjeta", "tamano", "unidad",
          "disponible", "precio_medida", "medida"]


def run(db_path, out_path, dias=14, previo=None):
    con = sqlite3.connect(db_path)
    tiendas, cats, filas = {}, [], []
    cat_idx = {}
    stores = con.execute("""SELECT r.id, r.name, MAX(rp.last_seen) FROM retailer_products rp
                            JOIN retailers r ON r.id = rp.retailer_id GROUP BY r.id ORDER BY r.name""").fetchall()
    for rid, nombre, ultima in stores:
        base = BASES.get(nombre, "")
        desde = (datetime.date.fromisoformat(ultima) - datetime.timedelta(days=dias)).isoformat()
        tiendas[nombre] = {"base": base, "fecha": ultima}
        for url, name, brand, cat, qty, unit, price, lst, card, stock, uprice, uper in con.execute("""
                SELECT p.url, p.name, p.brand, p.category, p.size_qty, p.size_unit,
                       x.price_clp, x.list_price_clp, x.card_price_clp, x.in_stock, x.unit_price_clp, x.unit_price_per
                FROM retailer_products p
                JOIN retailer_prices x ON x.product_id = p.id
                 AND x.observed_date = (SELECT MAX(observed_date) FROM retailer_prices WHERE product_id = p.id)
                WHERE p.retailer_id = ? AND p.last_seen >= ?
                ORDER BY p.category, p.name""", (rid, desde)):
            if cat not in cat_idx:
                cat_idx[cat] = len(cats)
                cats.append(cat)
            ruta = url[len(base):] if base and url.startswith(base) else url
            filas.append([nombre, ruta, name, brand, cat_idx[cat], price, lst, card,
                          round(qty, 1) if qty is not None else None, unit, stock, uprice, uper])
    if previo and pathlib.Path(previo).exists():
        old = json.loads(pathlib.Path(previo).read_text(encoding="utf-8"))
        k = {c: i for i, c in enumerate(old["campos"])}
        for tienda, info in old.get("tiendas", {}).items():
            if tienda in tiendas:
                continue
            tiendas[tienda] = info
            for f in old["p"]:
                if f[k["tienda"]] != tienda:
                    continue
                f = list(f)
                cat = old["cats"][f[k["cat"]]]
                if cat not in cat_idx:
                    cat_idx[cat] = len(cats)
                    cats.append(cat)
                f[k["cat"]] = cat_idx[cat]
                filas.append(f)
    data = {"version": "super-web-" + max((t["fecha"] for t in tiendas.values()), default=""),
            "generado": datetime.date.today().isoformat(), "tiendas": tiendas, "cats": cats, "campos": CAMPOS,
            "p": filas}
    out = pathlib.Path(out_path)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    con.close()
    por_tienda = {t: sum(1 for f in filas if f[0] == t) for t in tiendas}
    return {"productos": len(filas), "por_tienda": por_tienda, "categorias": len(cats),
            "kb": round(out.stat().st_size / 1024)}


if __name__ == "__main__":
    args = sys.argv[1:]
    opts = {"--dias": "14", "--previo": None}
    for key in list(opts):
        if key in args:
            i = args.index(key)
            opts[key] = args[i + 1]
            del args[i:i + 2]
    print(json.dumps(run(args[0], args[1], int(opts["--dias"]), opts["--previo"]), ensure_ascii=False))
