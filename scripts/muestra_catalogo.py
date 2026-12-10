#!/usr/bin/env python3
"""Muestra cómo publica su catálogo un supermercado permitido (pocas visitas, con pausas), para diseñar su lector.

Uso: python3 scripts/muestra_catalogo.py www.alvi.cl [www.unimarc.cl ...]

Por sitio: lee robots.txt → sitemaps (índice y hasta 3 hijos), cuenta direcciones de productos, abre 2 productos y dice
si el precio viene en JSON-LD (schema.org/Product) o en __NEXT_DATA__ (Next.js), con las claves encontradas.
Máximo ~10 visitas por sitio, 3 s entre visitas. Solo imprime conteos y nombres de campos, no guarda datos.
"""
import json
import re
import sys
import time
import urllib.error
import urllib.request

UA = "PlataformaNutricional-precios/1.0 (uso personal; revision de robots.txt)"


def get(url, limite=8_000_000):
    time.sleep(3)
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "es-CL"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, r.read(limite).decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, ""
    except Exception as e:  # noqa: BLE001
        return type(e).__name__, ""


def claves(o, pref="", prof=0, out=None):
    out = [] if out is None else out
    if prof > 6 or len(out) > 60:
        return out
    if isinstance(o, dict):
        for k, v in o.items():
            if re.search(r"(?i)price|precio|sku|ean|gtin|name|brand|measurement|unit", k):
                out.append(f"{pref}{k}={str(v)[:50]}" if not isinstance(v, (dict, list)) else f"{pref}{k}")
            claves(v, f"{pref}{k}.", prof + 1, out)
    elif isinstance(o, list) and o:
        claves(o[0], f"{pref}[0].", prof + 1, out)
    return out


def sitio(s):
    print(f"\n## {s}")
    c, rob = get(f"https://{s}/robots.txt", 200_000)
    sms = re.findall(r"(?im)^sitemap:\s*(\S+)", rob) or [f"https://{s}/sitemap.xml"]
    print(f"robots {c}; sitemaps: {sms[:4]}")
    pend, prods, vistos = list(sms[:2]), [], 0
    while pend and vistos < 5:
        u = pend.pop(0); vistos += 1
        c, xml = get(u)
        locs = re.findall(r"<loc>\s*([^<\s]+)", xml)
        hijos = [l for l in locs if l.endswith(".xml") or "sitemap" in l.lower()]
        p = [l for l in locs if l not in hijos]
        print(f"- {u} → {c}: {len(locs)} direcciones ({len(hijos)} sitemaps hijos), ej.: {[l for l in (hijos or p)[:3]]}")
        pend += [h for h in hijos if re.search(r"(?i)product|sku|item|\bp\b", h)][:3] or hijos[:2]
        prods += [l for l in p if re.search(r"(?i)/p$|/product|/producto|-\d{4,}", l)]
    print(f"direcciones de producto vistas: {len(prods)}; ej.: {prods[:2]}")
    for u in prods[:2]:
        c, html = get(u, 3_000_000)
        ld = re.findall(r'<script[^>]+application/ld\+json[^>]*>(.*?)</script>', html, re.S)
        nd = re.search(r'<script id="__NEXT_DATA__"[^>]*>(.*?)</script>', html, re.S)
        print(f"- producto {u} → {c}, {len(html)} caracteres, JSON-LD: {len(ld)}, __NEXT_DATA__: {bool(nd)}")
        for j in ld[:2]:
            try:
                print("  JSON-LD:", claves(json.loads(j))[:15])
            except Exception:  # noqa: BLE001
                pass
        if nd:
            try:
                print("  NEXT:", claves(json.loads(nd.group(1)))[:25])
            except Exception:  # noqa: BLE001
                pass


if __name__ == "__main__":
    for s in sys.argv[1:] or ["www.alvi.cl"]:
        sitio(s)
