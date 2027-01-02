#!/usr/bin/env python3
"""Exporta el catálogo online de supermercados (tablas retailer_*) a un archivo compacto para la app.

Uso: python3 scripts/export_app_supermercados.py data/nutricion.db app/datos/supermercados.json [--dias 14] [--previo ARCHIVO]
                                                [--fichas data/supermercados/fichas.jsonl]
     python3 scripts/export_app_supermercados.py --solo-etiquetas app/datos/supermercados.json [--fichas …]

--previo: si una tienda no tiene datos en la base (p. ej. el sitio bloqueó la lectura), se conservan sus productos
del archivo anterior con su fecha original (la app los mostrará con esa fecha, no como nuevos).

Incluye cada producto visto en los últimos N días (por tienda, desde su última lectura) con su precio más reciente.
Formato (listas en vez de objetos para que pese menos):
  {"version", "generado", "tiendas": {"Jumbo": {"base": url, "fecha": "AAAA-MM-DD"}, ...},
   "cats": [slug, ...],
   "campos": [...],  # nombres de las columnas de "p"
   "p": [[tienda, ruta, nombre, marca, cat, precio, precio_normal, precio_tarjeta, tamaño, unidad, disponible,
          precio_medida, medida, alimento, enlace], ...]}   # precio_medida: el que muestra la tienda por kg, l o un
  alimento: id del catálogo de la app (datos/catalogo.json) con la nutrición; enlace: "e" = misma etiqueta
  (Open Food Facts), "g" = alimento genérico parecido (aprox.). Ambos null si no hay enlace.
  ean: código de barras de la ficha del sitio; etiqueta: tabla nutricional de la ficha del sitio
  [kcal, prot, hidratos disp., grasa, grasa sat., azúcares, fibra, sodio (por 100 g/ml), porción g, porciones]
  (scripts/fichas_supermercado.py; null si aún no se lee o no trae tabla).
Sin dato = null (nunca 0).
"""
import datetime
import json
import pathlib
import sqlite3
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from import_supermercado import TIENDAS  # noqa: E402
import fichas_supermercado as F  # noqa: E402

FICHAS = pathlib.Path(__file__).resolve().parent.parent / "data" / "supermercados" / "fichas.jsonl"

BASES = {c["retailer"]: c["base"] for c in TIENDAS.values()}
CAMPOS = ["tienda", "ruta", "nombre", "marca", "cat", "precio", "precio_normal", "precio_tarjeta", "tamano", "unidad",
          "disponible", "precio_medida", "medida", "alimento", "enlace", "ean", "etiqueta"]
ENLACE = {"etiqueta": "e", "generico": "g"}


def anexar_etiquetas(data, fichas_path=FICHAS):
    """Agrega a cada producto su código de barras y la tabla nutricional de su ficha (si ya se leyó)."""
    fichas = F.cargar_archivo(fichas_path)
    k = {c: i for i, c in enumerate(data["campos"])}
    for c in ("ean", "etiqueta"):
        if c not in k:
            data["campos"].append(c)
            k[c] = len(data["campos"]) - 1
    n = 0
    for f in data["p"]:
        while len(f) < len(data["campos"]):
            f.append(None)
        if f[k["tienda"]] not in BASES:   # Unimarc y Alvi traen su EAN de su propio lector: no se tocan (QA 4.76)
            n += f[k["etiqueta"]] is not None
            continue
        fi = fichas.get(f[k["ruta"]])
        f[k["ean"]] = fi.get("gtin") if fi else None
        f[k["etiqueta"]] = F.etiqueta_app(fi) if fi and not fi.get("sin_ficha") else None
        n += f[k["etiqueta"]] is not None
    return n


def run(db_path, out_path, dias=14, previo=None, fichas=FICHAS):
    con = sqlite3.connect(db_path)
    cols = {r[1] for r in con.execute("PRAGMA table_info(retailer_products)")}
    enlace = "p.food_id, p.food_match" if "food_match" in cols else "NULL, NULL"   # base sin enlazar aún
    tiendas, cats, filas = {}, [], []
    cat_idx = {}
    stores = con.execute("""SELECT r.id, r.name, MAX(rp.last_seen) FROM retailer_products rp
                            JOIN retailers r ON r.id = rp.retailer_id GROUP BY r.id ORDER BY r.name""").fetchall()
    for rid, nombre, ultima in stores:
        base = BASES.get(nombre, "")
        desde = (datetime.date.fromisoformat(ultima) - datetime.timedelta(days=dias)).isoformat()
        tiendas[nombre] = {"base": base, "fecha": ultima}
        for url, name, brand, cat, qty, unit, price, lst, card, stock, uprice, uper, fid, match in con.execute(f"""
                SELECT p.url, p.name, p.brand, p.category, p.size_qty, p.size_unit,
                       x.price_clp, x.list_price_clp, x.card_price_clp, x.in_stock, x.unit_price_clp, x.unit_price_per,
                       {enlace}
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
                          round(qty, 1) if qty is not None else None, unit, stock, uprice, uper,
                          fid if match else None, ENLACE.get(match), None, None])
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
                cat = old["cats"][f[k["cat"]]]
                if cat not in cat_idx:
                    cat_idx[cat] = len(cats)
                    cats.append(cat)
                f = [f[k[c]] if c in k else None for c in CAMPOS]   # el archivo anterior puede tener menos columnas
                f[CAMPOS.index("cat")] = cat_idx[cat]
                filas.append(f)
    data = {"version": "super-web-" + max((t["fecha"] for t in tiendas.values()), default=""),
            "generado": datetime.date.today().isoformat(), "tiendas": tiendas, "cats": cats, "campos": CAMPOS,
            "p": filas}
    con_etiqueta = anexar_etiquetas(data, fichas)
    out = pathlib.Path(out_path)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    con.close()
    por_tienda = {t: sum(1 for f in filas if f[0] == t) for t in tiendas}
    return {"productos": len(filas), "por_tienda": por_tienda, "categorias": len(cats),
            "con_nutricion": sum(1 for f in filas if f[CAMPOS.index("alimento")]), "con_etiqueta": con_etiqueta,
            "kb": round(out.stat().st_size / 1024)}


def solo_etiquetas(json_path, fichas=FICHAS):
    p = pathlib.Path(json_path)
    data = json.loads(p.read_text(encoding="utf-8"))
    n = anexar_etiquetas(data, fichas)
    p.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    return {"productos": len(data["p"]), "con_etiqueta": n, "kb": round(p.stat().st_size / 1024)}


if __name__ == "__main__":
    args = sys.argv[1:]
    opts = {"--dias": "14", "--previo": None, "--fichas": str(FICHAS)}
    for key in list(opts):
        if key in args:
            i = args.index(key)
            opts[key] = args[i + 1]
            del args[i:i + 2]
    if args[0] == "--solo-etiquetas":
        print(json.dumps(solo_etiquetas(args[1], opts["--fichas"]), ensure_ascii=False))
    else:
        print(json.dumps(run(args[0], args[1], int(opts["--dias"]), opts["--previo"], opts["--fichas"]),
                         ensure_ascii=False))
