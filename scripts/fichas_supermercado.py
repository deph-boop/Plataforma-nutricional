#!/usr/bin/env python3
"""Lee la ficha de cada producto de alimentos de Jumbo / Santa Isabel: código de barras (EAN), tabla nutricional
de la etiqueta (por 100 g/ml y por porción), porción, ingredientes, contenido neto y país de origen.

Uso:
  python3 scripts/fichas_supermercado.py leer app/datos/supermercados.json data/supermercados/fichas.jsonl [--max N] [--horas H]
  python3 scripts/fichas_supermercado.py cargar data/nutricion.db data/supermercados/fichas.jsonl
  python3 scripts/fichas_supermercado.py fusionar data/supermercados/fichas.jsonl OTRO.jsonl

leer:   toma la lista de productos de app/datos/supermercados.json (o de una base .db) y abre fichas que aún no están en el archivo (o leídas hace más de --dias, 180 por defecto), de a una, con la
        misma cortesía que el lector de categorías (robots.txt, ≥ 2 s entre visitas, se detiene ante 403/429/503).
        Cada ficha se agrega al archivo apenas se lee: si se corta, la próxima vez sigue donde quedó.
        Jumbo y Santa Isabel comparten muchas fichas (misma dirección): se lee una vez y vale para ambas.
cargar: pasa el archivo a la base (tablas retailer_labels y retailer_label_nutrients). Idempotente.

El archivo (texto, una ficha por línea, ordenado) se guarda en git: la base se regenera, las fichas no se vuelven a leer.
Sin dato = null (nunca 0). Los valores se guardan tal como los publica la etiqueta.
"""
import datetime
import json
import pathlib
import re
import sqlite3
import sys
import time

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import import_supermercado as I  # noqa: E402
from match_supermercado import NO_ALIMENTO  # noqa: E402

# Nombre en la etiqueta chilena → código de nutriente de la base. Lo que no está aquí se guarda igual con su nombre.
NUTRIENTES = {
    "energia": ("energy_kcal", "kcal"), "energia kcal": ("energy_kcal", "kcal"), "energia kj": ("energy_kj", "kJ"),
    "proteinas": ("protein", "g"), "grasas totales": ("fat", "g"), "grasa total": ("fat", "g"),
    "grasas saturadas": ("fat_saturated", "g"), "grasa saturada": ("fat_saturated", "g"),
    "grasas monoinsaturadas": ("fat_monounsaturated", "g"), "grasas poliinsaturadas": ("fat_polyunsaturated", "g"),
    "grasas trans": ("fat_trans", "g"), "acidos grasos trans": ("fat_trans", "g"), "colesterol": ("cholesterol", "mg"),
    # En Chile se declaran hidratos "disponibles" (sin fibra); USDA da "totales". Se guardan aparte.
    "hidratos de carbono disponibles": ("carbohydrate_available", "g"), "hidratos de carbono": ("carbohydrate_available", "g"),
    "carbohidratos disponibles": ("carbohydrate_available", "g"), "carbohidratos": ("carbohydrate_available", "g"),
    "azucares totales": ("sugars_total", "g"), "azucares": ("sugars_total", "g"), "azucares anadidos": ("sugars_added", "g"),
    "fibra dietetica total": ("fiber", "g"), "fibra dietetica": ("fiber", "g"), "fibra": ("fiber", "g"),
    "fibra alimentaria": ("fiber", "g"), "sodio": ("sodium", "mg"), "calcio": ("calcium", "mg"), "hierro": ("iron", "mg"),
    "potasio": ("potassium", "mg"), "magnesio": ("magnesium", "mg"), "zinc": ("zinc", "mg"), "fosforo": ("phosphorus", "mg"),
    "vitamina c": ("vitamin_c", "mg"), "vitamina d": ("vitamin_d", "µg"), "vitamina a": ("vitamin_a_rae", "µg"),
    "vitamina b12": ("vitamin_b12", "µg"), "acido folico": ("folate", "µg"), "folatos": ("folate", "µg"),
}
FACTOR = {("mg", "g"): 1000, ("g", "mg"): 0.001, ("µg", "mg"): 1000, ("mg", "µg"): 0.001, ("ug", "mg"): 1000,
          ("mcg", "mg"): 1000}
# Orden de lectura: primero lo que más sirve para recetas.
PRIORIDAD = ["despensa", "lacteos-y-quesos", "lacteos-huevos-y-congelados", "carniceria", "carnes-y-pescados",
             "frutas-y-verduras", "quesos-y-fiambres", "fiambreria-y-encurtidos", "panaderia-y-pasteleria",
             "congelados", "comidas-preparadas", "mundo-bio-natura", "bebidas-aguas-y-jugos"]
CAMPOS_FICHA = {"ingredients": "ingredientes", "portion": "porcion", "portionsByContainer": "porciones",
                "Contenido Neto": "neto", "Contenido Drenado": "drenado", "País de Origen": "origen",
                "Tipo de Producto": "tipo", "Almacenamiento": "almacenamiento"}


def plano(s):
    import unicodedata
    s = unicodedata.normalize("NFD", s.lower()).encode("ascii", "ignore").decode()
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9 ]+", " ", s)).strip()


def numero(v):
    """'6,40' → 6.4; '1.250,5' → 1250.5; '<0,5', 'trazas', '' → None (no se inventa)."""
    if v is None:
        return None
    s = str(v).strip().replace(" ", "")
    if not re.fullmatch(r"\d{1,3}(\.\d{3})*(,\d+)?|\d+([.,]\d+)?", s):
        return None
    if re.fullmatch(r"\d{1,3}(\.\d{3})+(,\d+)?", s):
        s = s.replace(".", "")
    return float(s.replace(",", "."))


def _desescapa(s):
    try:
        return json.loads('"' + s + '"')
    except ValueError:
        return s


def leer_ficha(html):
    """Extrae los datos de la ficha. Devuelve dict (posiblemente sin tabla) o None si la página no es una ficha."""
    prod = next((d for d in I.ld_json(html) if isinstance(d, dict) and d.get("@type") == "Product"), None)
    if not prod:
        return None
    out = {"gtin": str(prod.get("gtin") or prod.get("gtin13") or "") or None, "sku": str(prod.get("sku") or "") or None}
    # Los datos de la ficha vienen como JSON escapado dentro de la página (\"key\":\"…\",\"value\":[\"…\"])
    for k, v in re.findall(r'\\"key\\":\\"((?:[^"\\]|\\\\.)+)\\",\\"value\\":\[\\"((?:[^"\\]|\\\\.)*)\\"', html):
        k = _desescapa(k)
        if k in CAMPOS_FICHA and CAMPOS_FICHA[k] not in out:
            out[CAMPOS_FICHA[k]] = _desescapa(_desescapa(v)).strip() or None
        elif re.match(r"(?i)sello|advertencia|alto en", k) and v:
            out.setdefault("sellos", []).append(_desescapa(v))
    m = re.search(r'nutritionalTableList\\":(\[.*?\])', html)
    nut = {}
    if m:
        try:
            tabla = json.loads(m.group(1).replace('\\"', '"'))
        except ValueError:
            tabla = []
        for fila in tabla:
            nombre = str(fila.get("key") or "")
            if "(" not in nombre:                        # p. ej. "portionsByContainer": no es un nutriente
                continue
            nut[nombre] = [numero(fila.get("gramsMilliliters")), numero(fila.get("onePortion"))]
    out["nut"] = nut or None
    sellos = sorted(set(re.findall(r"ALTO EN (AZ[UÚ]CARES|GRASAS SATURADAS|SODIO|CALOR[IÍ]AS)", html)))
    if sellos:
        out["sellos"] = sorted(set(out.get("sellos", []) + [f"ALTO EN {s}" for s in sellos]))
    if out.get("porcion"):
        g = re.search(r"(\d+(?:[.,]\d+)?)\s*(g|gr|ml|cc)\b", out["porcion"], re.I)
        out["porcion_g"] = numero(g.group(1)) if g else None
    if out.get("porciones") is not None:
        out["porciones"] = numero(out["porciones"])
    return out


def nutrientes_de(nut):
    """{'Energía (kCal)': [363, 181.5], …} → {codigo: (por100, porPorcion)} con unidades de la base."""
    res = {}
    for nombre, (p100, ppor) in (nut or {}).items():
        u = re.search(r"\(([^)]+)\)\s*$", nombre)
        unidad = (u.group(1).strip() if u else "").replace("mcg", "µg").replace("ug", "µg")
        base = plano(re.sub(r"\([^)]*\)\s*$", "", nombre))
        clave = f"{base} {unidad.lower()}" if f"{base} {unidad.lower()}" in NUTRIENTES else base
        if clave not in NUTRIENTES:
            continue
        code, u_base = NUTRIENTES[clave]
        f = 1
        if unidad and unidad.lower() not in (u_base.lower(), "kcal", "kj"):
            f = FACTOR.get((unidad.lower(), u_base.lower()))
            if f is None:
                continue                                   # unidad desconocida: no se adivina
            f = 1 / f
        if code not in res:
            res[code] = (None if p100 is None else round(p100 * f, 4), None if ppor is None else round(ppor * f, 4))
    return res


ETIQUETA = ["energy_kcal", "protein", "carbohydrate_available", "fat", "fat_saturated", "sugars_total", "fiber",
            "sodium"]


def etiqueta_app(f):
    """Ficha → [kcal, prot, hidratos disp., grasa, grasa sat., azúcares, fibra, sodio (por 100 g/ml), porción g,
    porciones por envase], o None si la etiqueta no trae energía. Sin dato = None."""
    nuts = nutrientes_de(f.get("nut"))
    if not nuts.get("energy_kcal") or nuts["energy_kcal"][0] is None:
        return None
    return [nuts[c][0] if c in nuts else None for c in ETIQUETA] + [f.get("porcion_g"), f.get("porciones")]


def cargar_archivo(path):
    fichas = {}
    p = pathlib.Path(path)
    if p.exists():
        for linea in p.read_text(encoding="utf-8").splitlines():
            if linea.strip():
                d = json.loads(linea)
                fichas[d["ruta"]] = d
    return fichas


def guardar_ordenado(path, fichas):
    p = pathlib.Path(path)
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text("".join(json.dumps(fichas[k], ensure_ascii=False, sort_keys=True) + "\n" for k in sorted(fichas)),
                 encoding="utf-8")


def fusionar(archivo, otro):
    """Une dos archivos de fichas (p. ej. tras leer en dos lugares): por ficha queda la lectura más reciente."""
    a, b = cargar_archivo(archivo), cargar_archivo(otro)
    for k, v in b.items():
        if k not in a or v.get("fecha", "") > a[k].get("fecha", ""):
            a[k] = v
    guardar_ordenado(archivo, a)
    return {"fichas": len(a)}


def productos(fuente):
    """[(tienda, url, categoría)] desde la exportación de la app (.json) o desde la base (.db)."""
    bases = {c["retailer"]: c["base"] for c in I.TIENDAS.values()}
    if str(fuente).endswith(".json"):
        d = json.loads(pathlib.Path(fuente).read_text(encoding="utf-8"))
        k = {c: i for i, c in enumerate(d["campos"])}
        return sorted(((f[k["tienda"]], d["tiendas"].get(f[k["tienda"]], {}).get("base", bases.get(f[k["tienda"]], ""))
                        + f[k["ruta"]], d["cats"][f[k["cat"]]]) for f in d["p"]), key=lambda x: x[0])
    con = sqlite3.connect(fuente)
    filas = con.execute("""SELECT r.name, p.url, p.category FROM retailer_products p JOIN retailers r ON r.id=p.retailer_id
                           ORDER BY r.name""").fetchall()   # Jumbo antes que Santa Isabel
    con.close()
    return filas


def leer(fuente, archivo, max_n=None, horas=None, pausa=2.0, dias=180):
    hoy = datetime.date.today()
    fichas = cargar_archivo(archivo)
    limite = (hoy - datetime.timedelta(days=dias)).isoformat()
    bases = {c["retailer"]: c["base"] for c in I.TIENDAS.values()}
    pendientes, vistos, otras = [], set(), 0
    prio = {c: i for i, c in enumerate(PRIORIDAD)}
    for tienda, url, cat in productos(fuente):
        if cat in NO_ALIMENTO:
            continue
        if tienda not in bases:       # 2026-12-14: Unimarc y Alvi (lector aparte, precios-smu) no tienen este lector de fichas;
            otras += 1                # antes se caía con KeyError: 'Unimarc' y no avanzaba ninguna ficha
            continue
        ruta = url[len(bases.get(tienda, "")):] if url.startswith(bases.get(tienda, "")) else url
        if ruta in vistos:
            continue
        vistos.add(ruta)
        f = fichas.get(ruta)
        if f and f.get("fecha", "") >= limite:
            continue
        pendientes.append((prio.get(cat, 99), tienda, url, ruta))
    pendientes.sort(key=lambda x: x[0])
    print(f"Fichas en el archivo: {len(fichas)} · pendientes: {len(pendientes)} · sin lector de fichas (otras tiendas): {otras}", flush=True)
    lectores, fin = {}, (time.time() + horas * 3600) if horas else None
    n = con_tabla = 0
    p = pathlib.Path(archivo)
    p.parent.mkdir(parents=True, exist_ok=True)
    motivo = "completado"
    with open(p, "a", encoding="utf-8") as fh:
        for _, tienda, url, ruta in pendientes:
            if (max_n and n >= max_n) or (fin and time.time() > fin):
                motivo = "límite de esta tanda"
                break
            if tienda not in lectores:
                lectores[tienda] = I.Lector(bases[tienda], pausa)
            try:
                html = lectores[tienda].get(url)
            except I.Detenido as e:
                motivo = f"detenido: {e}"
                break
            except Exception as e:                       # red caída u otro error puntual: se sigue con la próxima
                print("  error", url, e, flush=True)
                continue
            n += 1
            d = leer_ficha(html) if html else None
            reg = {"ruta": ruta, "tienda": tienda, "fecha": hoy.isoformat()}
            if d is None:
                reg["sin_ficha"] = True                  # 404 o la página cambió: se reintenta en --dias
            else:
                reg.update({k: v for k, v in d.items() if v not in (None, [], {})})
                con_tabla += bool(d.get("nut"))
            fichas[ruta] = reg
            fh.write(json.dumps(reg, ensure_ascii=False, sort_keys=True) + "\n")
            fh.flush()
            if n % 100 == 0:
                print(f"  {n} fichas leídas ({con_tabla} con tabla nutricional)", flush=True)
    guardar_ordenado(archivo, fichas)          # deja el archivo sin duplicados y ordenado (diferencias chicas en git)
    return {"leidas": n, "con_tabla": con_tabla, "total_archivo": len(fichas),
            "pendientes": max(0, len(pendientes) - n), "motivo": motivo}


def cargar(db_path, archivo):
    con = sqlite3.connect(db_path)
    con.executescript("""
    CREATE TABLE IF NOT EXISTS retailer_labels (
      product_id INTEGER PRIMARY KEY REFERENCES retailer_products(id),
      gtin TEXT, sku TEXT, ingredients TEXT, portion_text TEXT, portion_g REAL, portions_per_pack REAL,
      net_content TEXT, origin_country TEXT, warnings TEXT, label_date TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS retailer_label_nutrients (
      product_id INTEGER NOT NULL REFERENCES retailer_products(id), nutrient_code TEXT NOT NULL,
      per_100 REAL, per_portion REAL, PRIMARY KEY (product_id, nutrient_code)) WITHOUT ROWID;
    CREATE INDEX IF NOT EXISTS idx_retailer_labels_gtin ON retailer_labels(gtin);
    """)
    fichas = cargar_archivo(archivo)
    bases = {c["retailer"]: c["base"] for c in I.TIENDAS.values()}
    ids = {}
    for pid, tienda, url in con.execute("SELECT p.id, r.name, p.url FROM retailer_products p "
                                        "JOIN retailers r ON r.id=p.retailer_id"):
        b = bases.get(tienda, "")
        ids.setdefault(url[len(b):] if b and url.startswith(b) else url, []).append(pid)
    con.execute("DELETE FROM retailer_label_nutrients")
    con.execute("DELETE FROM retailer_labels")
    n = nn = 0
    for ruta, f in fichas.items():
        if f.get("sin_ficha"):
            continue
        nuts = nutrientes_de(f.get("nut"))
        for pid in ids.get(ruta, []):
            con.execute("INSERT INTO retailer_labels VALUES (?,?,?,?,?,?,?,?,?,?,?)",
                        (pid, f.get("gtin"), f.get("sku"), f.get("ingredientes"), f.get("porcion"), f.get("porcion_g"),
                         f.get("porciones"), f.get("neto"), f.get("origen"),
                         "; ".join(f["sellos"]) if f.get("sellos") else None, f["fecha"]))
            n += 1
            for code, (a, b) in nuts.items():
                if a is not None or b is not None:
                    con.execute("INSERT INTO retailer_label_nutrients VALUES (?,?,?,?)", (pid, code, a, b))
                    nn += 1
    con.commit()
    con_tabla = con.execute("SELECT COUNT(DISTINCT product_id) FROM retailer_label_nutrients "
                            "WHERE nutrient_code='energy_kcal' AND per_100 IS NOT NULL").fetchone()[0]
    con.close()
    return {"fichas_archivo": len(fichas), "productos_con_ficha": n, "con_energia_por_100": con_tabla,
            "valores": nn}


if __name__ == "__main__":
    args = sys.argv[1:]
    opts = {"--max": None, "--horas": None, "--pausa": "2", "--dias": "180"}
    for key in list(opts):
        if key in args:
            i = args.index(key)
            opts[key] = args[i + 1]
            del args[i:i + 2]
    if args[0] == "leer":
        r = leer(args[1], args[2], int(opts["--max"]) if opts["--max"] else None,
                 float(opts["--horas"]) if opts["--horas"] else None, float(opts["--pausa"]), int(opts["--dias"]))
    elif args[0] == "fusionar":
        r = fusionar(args[1], args[2])
    else:
        r = cargar(args[1], args[2])
    print(json.dumps(r, ensure_ascii=False))
