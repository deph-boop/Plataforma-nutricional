#!/usr/bin/env python3
"""Lee el catálogo online completo de Jumbo y Santa Isabel (autorizado por el propietario, ver docs/SOURCES.md).

Uso:
  python3 scripts/import_supermercado.py data/nutricion.db [--tiendas jumbo,santaisabel] [--max-paginas N] [--pausa 2]

Cómo lee (sin evadir nada):
  - Descubre las categorías principales desde el sitemap y el menú de la portada.
  - Recorre cada categoría página por página (?page=N) y toma los datos schema.org (JSON-LD "ItemList")
    que el propio sitio publica para buscadores: nombre, marca, URL, precio, precio tachado, precio con tarjeta,
    disponibilidad. 40 productos por visita.
  - Respeta robots.txt: nunca usa /api/, búsqueda ni filtros (map=, ps=, sc=); pausa ≥ 2 s (o el Crawl-delay).
  - Se detiene si el sitio responde 403/429, pide captcha/login o deja de entregar los datos.
Idempotente: un producto por URL; un precio por producto y día.
Los precios son los del sitio web sin tienda elegida: precio ONLINE, no de una tienda de Temuco.
"""
import datetime
import gzip
import json
import math
import re
import sqlite3
import sys
import time
import urllib.error
import urllib.request
import urllib.robotparser

UA = "PlataformaNutricional-precios/1.0 (uso personal, lectura semanal)"
TIENDAS = {
    "jumbo": {"retailer": "Jumbo", "base": "https://www.jumbo.cl", "source": "jumbo_web"},
    "santaisabel": {"retailer": "Santa Isabel", "base": "https://www.santaisabel.cl", "source": "santaisabel_web"},
}
NO_CATEGORIA = {"recetas", "locales", "compromisos-jumbo", "informaciones-legales", "institucional", "jumbo-ofertas",
                "ofertas", "login", "mi-cuenta", "mi-carro", "checkout", "busqueda", "cyber", "black-friday",
                "venta-empresa", "medios-de-pago", "la-cava-3d", "home-qa", "admin", "private", "api", "_next",
                # colecciones que repiten productos de otras categorías (evita visitas de más)
                "marcas-exclusivas", "libres-de", "productos-importados"}
PROHIBIDO = re.compile(r"/api/|[?&](map|ps|sc)=|\?.*\?", re.I)
PER_PAGE = 40


class Detenido(Exception):
    pass


class Lector:
    def __init__(self, base, pausa):
        self.base = base
        self.rp = urllib.robotparser.RobotFileParser(base + "/robots.txt")
        self.rp.read()
        self.pausa = max(pausa, float(self.rp.crawl_delay(UA) or 0))
        self.ultimo = 0.0
        self.visitas = 0

    def get(self, url):
        if PROHIBIDO.search(url) or not self.rp.can_fetch(UA, url):
            raise Detenido(f"robots.txt no permite {url}")
        espera = self.ultimo + self.pausa - time.time()
        if espera > 0:
            time.sleep(espera)
        req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Encoding": "gzip",
                                                   "Accept-Language": "es-CL"})
        for intento in range(2):
            try:
                with urllib.request.urlopen(req, timeout=60) as r:
                    data = r.read()
                    if r.headers.get("Content-Encoding") == "gzip":
                        data = gzip.decompress(data)
                    self.ultimo = time.time()
                    self.visitas += 1
                    return data.decode("utf-8", "ignore")
            except urllib.error.HTTPError as e:
                self.ultimo = time.time()
                if e.code in (403, 429, 503):
                    raise Detenido(f"el sitio respondió {e.code} en {url}")
                if e.code == 404:
                    return None
                if intento:
                    raise
            except (urllib.error.URLError, TimeoutError):
                if intento:
                    raise
            time.sleep(30)


def ld_json(html):
    out = []
    for m in re.finditer(r'<script[^>]*application/ld\+json[^>]*>(.*?)</script>', html, re.S):
        try:
            d = json.loads(m.group(1))
        except ValueError:
            continue
        out.extend(d if isinstance(d, list) else [d])
    return out


def productos_de(html):
    for d in ld_json(html):
        if d.get("@type") == "ItemList":
            return [e.get("item") or e for e in d.get("itemListElement", [])]
    return None


def precios(offers):
    venta = lista = tarjeta = None
    if not offers:
        return None, None, None, None
    venta = offers.get("price")
    for s in offers.get("priceSpecification") or []:
        if s.get("validForMemberTier"):
            tarjeta = s.get("price")
        elif str(s.get("priceType", "")).endswith("StrikethroughPrice"):
            lista = s.get("price")
        elif venta is None:
            venta = s.get("price")
    disp = offers.get("availability", "")
    stock = 1 if disp.endswith("InStock") else 0 if disp.endswith("OutOfStock") else None
    ent = lambda v: int(round(float(v))) if v not in (None, "") and float(v) > 0 else None
    return ent(venta), ent(lista), ent(tarjeta), stock


TAMANO = re.compile(r"(?:(\d+)\s*[x×]\s*)?(\d+(?:[.,]\d+)?)\s*(kg|kilo|grs?|g|gr|lts?|l|litros?|ml|cc|un|unid|unidades|u)\b",
                    re.I)


CUENTA = re.compile(r"(\d+)\s*(?:un|unid|unidades)\b\.?", re.I)
SUMA = re.compile(r"(\d+(?:[.,]\d+)?)\s*\+\s*(\d+(?:[.,]\d+)?)\s*(kg|grs?|g|ml|cc)\b", re.I)


def tamano(nombre):
    """'Leche Entera 1 L' → (1000, 'ml'); 'Pack 6 x 200 g' y 'Pack 6 un. Leche 200 ml' → contenido total;
    'Nutella 750 + 75 g' → 825 g; sin tamaño → (None, None)."""
    s = SUMA.search(nombre)
    if s:                                      # "750 + 75 g" (envase con regalo): el contenido es la suma
        nombre = nombre[:s.start()] + f"{float(s.group(1).replace(',', '.')) + float(s.group(2).replace(',', '.')):g} {s.group(3)}" + nombre[s.end():]
    m = None
    for m in TAMANO.finditer(nombre):
        pass                                   # el último tamaño del nombre suele ser el del envase
    if not m:
        return None, None
    mult = int(m.group(1)) if m.group(1) else 1
    u = m.group(3).lower()
    if not m.group(1) and u not in ("un", "unid", "unidades", "u"):
        # "Pack 6 un. Leche 200 ml", "Yogurt 3 un. 115 g", "(8 un. x 18 g)": el tamaño es de cada unidad
        cuentas = [c for c in CUENTA.finditer(nombre[:m.start()]) if not re.search(r"\ba\s*$", nombre[:c.start()])]
        if cuentas and not re.search(r"aprox", nombre[cuentas[-1].end():cuentas[-1].end() + 8], re.I):
            mult = int(cuentas[-1].group(1))
    q = float(m.group(2).replace(",", ".")) * mult
    if u in ("kg", "kilo"):
        return q * 1000, "g"
    if u in ("g", "gr", "grs"):
        return q, "g"
    if u in ("l", "lt", "lts", "litro", "litros"):
        return q * 1000, "ml"
    if u in ("ml", "cc"):
        return q, "ml"
    return q, "un"


PRECIO_MEDIDA = re.compile(r"\$\s?([\d.]+)\s*x\s*([\d.,]+)?\s*(kg|g|gr|lt|l|ml|cc|un|unid)\b", re.I)


def cantidad(q):
    """Cantidad del texto de la tienda: "500" → 500; "1.300" (miles) → 1300; "1.3" o "1,3" (decimal) → 1.3.
    Antes "1.3 kg" se leía como 13 kg (carnes al vacío "1.3 kg aprox.")."""
    q = q.strip(".,")
    if re.fullmatch(r"\d{1,3}(\.\d{3})+(,\d+)?", q):
        return float(q.replace(".", "").replace(",", "."))
    return float(q.replace(",", "."))


def medidas_de(html):
    """Por cada ficha de la página: porción que compra el precio ("$1.025 x 500 g") y precio por medida
    que calcula la tienda ("$2.050 x kg"). Devuelve {ruta: [(precio, cantidad|None, unidad), ...]}."""
    out = {}
    marcas = list(re.finditer(r'href="(/[^"?#]+/p)"', html))
    for i, m in enumerate(marcas):
        ruta = m.group(1)
        if ruta in out:
            continue
        fin = marcas[i + 1].start() if i + 1 < len(marcas) else min(len(html), m.end() + 8000)
        texto = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", html[m.end():fin]))
        out[ruta] = [(int(p.replace(".", "")), cantidad(q) if q else None, u.lower())
                     for p, q, u in PRECIO_MEDIDA.findall(texto)]
    return out


def a_base(q, u):
    """(500, 'g') → (500, 'g'); (1, 'kg') → (1000, 'g'); (1, 'lt') → (1000, 'ml'); (3, 'un') → (3, 'un')."""
    if u in ("kg",):
        return q * 1000, "g"
    if u in ("g", "gr"):
        return q, "g"
    if u in ("l", "lt"):
        return q * 1000, "ml"
    if u in ("ml", "cc"):
        return q, "ml"
    return q, "un"


def paso_y_medida(entradas, venta):
    """Porción que compra el precio de venta y precio por medida (kg, l, un) según la ficha de la página."""
    paso = medida = None
    for precio, cant, unidad in entradas:
        if paso is None and venta and abs(precio - venta) <= 1:
            paso = a_base(cant or 1, unidad)
        if cant is None and unidad in ("kg", "lt", "l", "un", "unid"):
            medida = (precio, {"lt": "l", "unid": "un"}.get(unidad, unidad))
    return paso, medida


def categorias(lector):
    cands = []
    sm = lector.get(lector.base + "/sitemap.xml") or ""
    for loc in re.findall(r"<loc>([^<]+)</loc>", sm):
        cands.append(loc.replace(lector.base, ""))
    home = lector.get(lector.base + "/") or ""
    cands += re.findall(r'href="(/[a-z0-9\-]+)"', home)
    vistos, out = set(), []
    for path in cands:
        seg = path.strip("/").split("/")
        # Solo rutas simples de categoría: nunca búsqueda (?ft=), filtros ni rutas que robots.txt no permite.
        if len(seg) != 1 or not re.fullmatch(r"[a-z0-9\-]+", seg[0]) or seg[0] in NO_CATEGORIA \
                or "oferta" in seg[0] or seg[0] in vistos or not lector.rp.can_fetch(UA, f"{lector.base}/{seg[0]}"):
            continue
        vistos.add(seg[0])
        out.append(seg[0])
    return out


def run(db_path, tiendas=("jumbo", "santaisabel"), max_paginas=None, pausa=2.0, log=print):
    hoy = datetime.date.today().isoformat()
    con = sqlite3.connect(db_path)
    con.execute("PRAGMA foreign_keys = ON")
    cur = con.cursor()
    resumen = {}
    for clave in tiendas:
        cfg = TIENDAS[clave]
        cur.execute("INSERT OR IGNORE INTO data_sources(id,name,license,url) VALUES (?,?,?,?)",
                    (cfg["source"], f"{cfg['retailer']} — catálogo online (datos schema.org)",
                     "Términos del sitio; uso personal autorizado por el propietario del proyecto", cfg["base"]))
        rid = cur.execute("SELECT id FROM retailers WHERE name=?", (cfg["retailer"],)).fetchone()[0]
        cur.execute("INSERT INTO import_jobs(source_id,dataset_version) VALUES (?,?)", (cfg["source"], hoy))
        job = cur.lastrowid
        con.commit()
        st = {"categorias": 0, "paginas": 0, "productos_vistos": 0, "productos_nuevos": 0, "precios": 0,
              "sin_precio": 0, "estado": "completado", "motivo": ""}
        lector = None
        try:
            lector = Lector(cfg["base"], pausa)
            cats = categorias(lector)
            log(f"{cfg['retailer']}: {len(cats)} categorías candidatas, pausa {lector.pausa}s")
            vistos, canonicas = set(), set()
            for cat in cats:
                url = f"{cfg['base']}/{cat}"
                html = lector.get(url)
                if not html or '"pageType":"plp"' not in html.replace("&quot;", '"'):
                    continue
                canon = re.search(r'<link rel="canonical" href="([^"]+)"', html)
                canon = (canon.group(1) if canon else url).rstrip("/")
                if canon in canonicas:             # alias de una categoría ya leída: no repetir visitas
                    continue
                canonicas.add(canon)
                total = re.search(r'data-cnstrc-num-results="(\d+)"', html)
                paginas = math.ceil(int(total.group(1)) / PER_PAGE) if total else 1
                if max_paginas:
                    paginas = min(paginas, max_paginas)
                st["categorias"] += 1
                log(f"  {cat}: {total.group(1) if total else '?'} productos, {paginas} páginas")
                for pag in range(1, paginas + 1):
                    if pag > 1:
                        html = lector.get(f"{url}?page={pag}")
                    items = productos_de(html or "")
                    if items is None:
                        if pag == 1:
                            break
                        raise Detenido(f"{url}?page={pag} no trae la lista de productos (¿captcha o cambio del sitio?)")
                    st["paginas"] += 1
                    fichas = medidas_de(html)
                    for it in items:
                        purl = (it.get("url") or "").split("?")[0]
                        nombre = (it.get("name") or "").strip()
                        if not purl or not nombre:
                            continue
                        if purl in vistos:
                            continue
                        vistos.add(purl)
                        st["productos_vistos"] += 1
                        marca = (it.get("brand") or {}).get("name") if isinstance(it.get("brand"), dict) else it.get("brand")
                        venta, lista, tarjeta, stock = precios(it.get("offers"))
                        ruta = re.sub(r"^https?://[^/]+", "", purl)
                        paso, medida = paso_y_medida(fichas.get(ruta, []), venta)
                        q, u = paso if paso else tamano(nombre)
                        existe = cur.execute("SELECT id FROM retailer_products WHERE url=?", (purl,)).fetchone()
                        if existe:
                            pid = existe[0]
                            cur.execute("UPDATE retailer_products SET name=?, brand=?, category=?, size_qty=?, size_unit=?,"
                                        " last_seen=? WHERE id=?", (nombre, marca, cat, q, u, hoy, pid))
                        else:
                            cur.execute("INSERT INTO retailer_products(retailer_id,url,name,brand,category,size_qty,size_unit,"
                                        "first_seen,last_seen) VALUES (?,?,?,?,?,?,?,?,?)",
                                        (rid, purl, nombre, marca, cat, q, u, hoy, hoy))
                            pid = cur.lastrowid
                            st["productos_nuevos"] += 1
                        if venta is None:
                            st["sin_precio"] += 1
                            continue
                        cur.execute("INSERT INTO retailer_prices VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(product_id,observed_date) "
                                    "DO UPDATE SET price_clp=excluded.price_clp, list_price_clp=excluded.list_price_clp, "
                                    "card_price_clp=excluded.card_price_clp, in_stock=excluded.in_stock, "
                                    "unit_price_clp=excluded.unit_price_clp, unit_price_per=excluded.unit_price_per",
                                    (pid, hoy, venta, lista if lista and lista > venta else None,
                                     tarjeta if tarjeta and tarjeta < venta else None, stock,
                                     medida[0] if medida else None, medida[1] if medida else None))
                        st["precios"] += 1
                    con.commit()
        except Detenido as e:
            st["estado"], st["motivo"] = "detenido", str(e)
            log(f"  DETENIDO: {e}")
        st["visitas"] = lector.visitas if lector else 0
        cur.execute("UPDATE import_jobs SET finished_at=datetime('now'), status=?, records_available=?, "
                    "records_processed=?, records_rejected=?, notes=? WHERE id=?",
                    (st["estado"], st["productos_vistos"], st["precios"], st["sin_precio"],
                     json.dumps(st, ensure_ascii=False), job))
        con.commit()
        resumen[clave] = st
    con.close()
    return resumen


if __name__ == "__main__":
    args = sys.argv[1:]
    opts = {"--tiendas": "jumbo,santaisabel", "--max-paginas": None, "--pausa": "2"}
    for k in list(opts):
        if k in args:
            i = args.index(k)
            opts[k] = args[i + 1]
            del args[i:i + 2]
    res = run(args[0], tuple(opts["--tiendas"].split(",")),
              int(opts["--max-paginas"]) if opts["--max-paginas"] else None, float(opts["--pausa"]))
    print(json.dumps(res, ensure_ascii=False, indent=1))
