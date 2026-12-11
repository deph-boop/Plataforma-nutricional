#!/usr/bin/env python3
"""Enlaza productos de supermercado (retailer_products) con alimentos del catálogo (foods), sin inventar.

Uso: python3 scripts/match_supermercado.py data/nutricion.db [--muestra N]

Dos métodos, en orden:
 1. "etiqueta": mismo producto en Open Food Facts (catálogo off:…): primero por código de barras exacto (leído de la
    ficha del sitio, data/supermercados/fichas.jsonl); si no, misma marca y nombre casi igual
    (similitud ponderada ≥ UMBRAL, sin palabras de sabor/variedad distintas). Da la nutrición de la etiqueta.
 2. "generico": reglas curadas en data/mappings/super_genericos.csv para alimentos cuyo tipo define la nutrición
    (fruta, verdura, carne cruda, leche, arroz, harina, legumbres, huevos…). Da un alimento genérico (USDA/INTA).
Lo demás queda sin enlace (food_id NULL): galletas, chocolates, salsas… de marcas sin etiqueta en el catálogo.
Solo categorías de alimentos y bebidas. Idempotente: recalcula todos los enlaces automáticos en cada ejecución.
"""
import collections
import csv
import json
import math
import pathlib
import random
import re
import sqlite3
import sys
import unicodedata

ROOT = pathlib.Path(__file__).resolve().parent.parent
REGLAS = ROOT / "data" / "mappings" / "super_genericos.csv"
FICHAS = ROOT / "data" / "supermercados" / "fichas.jsonl"
NO_ALIMENTO = {"belleza-y-cuidado-personal", "cuidado-personal-y-bebe", "limpieza", "mascotas", "farmacia",
               "jugueteria", "electro-y-tecnologia", "hogar", "hogar-jugueteria-y-libreria"}
UMBRAL = 0.75
# Las reglas genéricas se aplican al COMIENZO del nombre ("Leche…", no "Galletas con leche"), admitiendo "Pack 6 un." o "Caja 30 un." antes.
PREFIJO = r"^ (?:(?:pack|caja|display|multipack|six pack) (?:x )?\d+ (?:(?:un|unid|unidades) )?(?:x )?)?"
RELLENO = {"de", "del", "la", "el", "los", "las", "en", "y", "con", "al", "a", "para", "x", "caja", "botella", "bolsa",
           "pack", "pote", "lata", "sachet", "doypack", "desechable", "envase", "unid", "un", "u", "unidades", "g", "gr",
           "grs", "kg", "ml", "cc", "l", "lt", "lts", "litro", "litros", "kilo", "aprox", "tetra", "brik", "pet",
           "vidrio", "frasco", "bandeja", "malla", "granel", "formato", "familiar", "individual", "multipack", "display",
           "retornable", "no", "neto", "drenado"}
# Palabras que cambian la nutrición: si aparecen en un nombre y no en el otro, no es el mismo producto.
VARIEDAD = {"chocolate", "frutilla", "vainilla", "platano", "manjar", "light", "zero", "descremada", "descremado",
            "semidescremada", "semidescremado", "entera", "entero", "lactosa", "azucar", "proteina", "protein",
            "natural", "griego", "batido", "diet", "integral", "sal", "sodio", "durazno", "frambuesa", "mora",
            "arandano", "naranja", "limon", "manzana", "pina", "coco", "almendra", "nuez", "mani", "miel", "cafe",
            "caramelo", "cereza", "mango", "berries", "frutos", "rojos", "kids", "omega", "fibra", "avena", "trigo",
            "maiz", "arroz", "soya", "cero", "original", "clasico", "clasica", "picante", "ahumado", "cocido", "crudo"}


def norm(s):
    s = unicodedata.normalize("NFD", (s or "").lower()).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9 ]+", " ", s)


def tokens(s, quitar=()):
    out = []
    for t in norm(s).split():
        if t in RELLENO or t in quitar or re.fullmatch(r"\d+([.,]\d+)?|\d+(g|gr|kg|ml|cc|l|lt|un|u)", t):
            continue
        out.append(t)
    return out


def cargar_reglas():
    reglas = []
    with open(REGLAS, encoding="utf-8") as fh:
        for r in csv.DictReader(fh):
            reglas.append({"patron": re.compile(PREFIJO + r["patron"]), "excluir": re.compile(r["excluir"]) if r["excluir"] else None,
                           "categorias": set(filter(None, r["categorias"].split("|"))), "food_id": r["food_id"],
                           "nota": r["nota"]})
    return reglas


def codigos_de_fichas(path=FICHAS):
    """{ruta: código de barras} de las fichas ya leídas."""
    return {r: c for r, (c, _) in fichas_codigo_kcal(path).items()}


def fichas_codigo_kcal(path=FICHAS):
    """{ruta: (código de barras, kcal por 100 g/ml de la etiqueta del sitio o None)} de las fichas ya leídas."""
    import fichas_supermercado as F
    out = {}
    p = pathlib.Path(path)
    if p.exists():
        for linea in p.read_text(encoding="utf-8").splitlines():
            if linea.strip():
                d = json.loads(linea)
                if d.get("gtin"):
                    e = F.etiqueta_app(d) if not d.get("sin_ficha") else None
                    out[d["ruta"]] = (d["gtin"], e[0] if e else None)
    return out


def kcal_distintas(a, b):
    """La etiqueta del sitio y la de Open Food Facts no cuadran: más de 40 kcal y más del 50 % de diferencia
    (p. ej. un agua saborizada de 3 kcal enlazada por código a una ficha de Open Food Facts con 457 kcal)."""
    if a is None or b is None:
        return False
    return abs(a - b) > 40 and abs(a - b) > 0.5 * max(a, b)


def run(db_path, muestra=0, fichas=FICHAS):
    con = sqlite3.connect(db_path)
    con.execute("PRAGMA foreign_keys = ON")
    cols = {r[1] for r in con.execute("PRAGMA table_info(retailer_products)")}
    for col, tipo in (("food_match", "TEXT"), ("food_score", "REAL")):
        if col not in cols:                                   # bases creadas antes de esta versión
            con.execute(f"ALTER TABLE retailer_products ADD COLUMN {col} {tipo}")
    foods = {r[0] for r in con.execute("SELECT id FROM foods")}
    # Solo se enlaza a alimentos con energía conocida: son los que la app incluye en su catálogo.
    con_energia = {r[0] for r in con.execute("SELECT food_id FROM food_nutrients WHERE nutrient_code='energy_kcal'")}

    # --- Open Food Facts: índice por marca
    off = collections.defaultdict(list)
    for fid, name, brand in con.execute("SELECT f.id, f.name, p.brand FROM foods f JOIN products p ON p.food_id=f.id "
                                        "WHERE p.brand IS NOT NULL AND p.brand <> ''"):
        b = norm(brand).strip()
        if b and fid in con_energia:
            off[b].append((fid, name.split(" — ")[0]))
    prods = con.execute("SELECT id, name, brand, category, url FROM retailer_products").fetchall()
    codigos = fichas_codigo_kcal(fichas)
    kcal_off = {r[0]: r[1] for r in con.execute("SELECT food_id, amount FROM food_nutrients WHERE nutrient_code='energy_kcal'")}
    df = collections.Counter()
    for _, name, brand, _, _ in prods:
        df.update(set(tokens(name)))
    n_docs = len(prods)
    idf = lambda t: math.log((n_docs + 1) / (df[t] + 1)) + 1

    def similitud(a, b):
        sa, sb = set(a), set(b)
        if not sa or not sb:
            return 0.0
        if (sa ^ sb) & VARIEDAD:                              # distinto sabor o variedad: otro producto
            return 0.0
        inter = sum(idf(t) for t in sa & sb)
        union = sum(idf(t) for t in sa | sb)
        return inter / union

    reglas = cargar_reglas()
    faltan = [r["food_id"] for r in reglas if r["food_id"] not in foods or r["food_id"] not in con_energia]
    if faltan:
        raise SystemExit(f"Reglas con alimentos inexistentes o sin energía: {faltan}")

    stats = collections.Counter()
    ejemplos = collections.defaultdict(list)
    cambios = []
    for pid, name, brand, cat, url in prods:
        if cat in NO_ALIMENTO:
            cambios.append((None, None, None, pid))
            stats["no_alimento"] += 1
            continue
        stats["alimentos"] += 1
        enlace = None
        ruta = re.sub(r"^https?://[^/]+", "", url or "")
        cod, kcal_sitio = codigos.get(ruta, (None, None))
        if cod and f"off:{cod}" in con_energia:               # mismo código de barras: el mismo producto
            if kcal_distintas(kcal_sitio, kcal_off.get(f"off:{cod}")):
                stats["codigo_no_cuadra"] += 1                # la ficha de Open Food Facts trae otro producto o datos malos
            else:
                enlace = (f"off:{cod}", "etiqueta", 1.0)
                stats["por_codigo"] += 1
        b = norm(brand or "").strip()
        if not enlace and b and b in off:
            quitar = set(b.split())
            a = tokens(name, quitar)
            mejor = max(((similitud(a, tokens(n, quitar)), fid, n) for fid, n in off[b]), default=(0, None, None))
            if mejor[0] >= UMBRAL:
                enlace = (mejor[1], "etiqueta", round(mejor[0], 3))
                ejemplos["etiqueta"].append((name, brand, mejor[2], mejor[0]))
        if not enlace:
            nn = " " + " ".join(norm(name).split()) + " "
            for r in reglas:
                if (not r["categorias"] or cat in r["categorias"]) and r["patron"].search(nn) \
                        and not (r["excluir"] and r["excluir"].search(nn)):
                    enlace = (r["food_id"], "generico", None)
                    ejemplos["generico"].append((name, cat, r["food_id"], r["nota"]))
                    break
        if enlace:
            stats[enlace[1]] += 1
            cambios.append((*enlace, pid))
        else:
            stats["sin_enlace"] += 1
            cambios.append((None, None, None, pid))
    con.executemany("UPDATE retailer_products SET food_id=?, food_match=?, food_score=? WHERE id=?", cambios)
    con.commit()
    con.close()
    if muestra:
        rnd = random.Random(int(__import__("os").environ.get("SEMILLA", "7")))
        for k, l in ejemplos.items():
            print(f"--- muestra {k}")
            for e in rnd.sample(l, min(muestra, len(l))):
                print("  ", e)
    return dict(stats)


if __name__ == "__main__":
    args = sys.argv[1:]
    m = 0
    if "--muestra" in args:
        i = args.index("--muestra")
        m = int(args[i + 1])
        del args[i:i + 2]
    print(json.dumps(run(args[0], m), ensure_ascii=False))
