#!/usr/bin/env python3
"""Lector de catálogo de Unimarc y Alvi (grupo SMU), MASTER_SPEC §50.4 / tarea 4.25, solución 1.

Permitido: robots.txt de Alvi permite todo y Unimarc no tiene robots.txt; sus términos de uso (leídos el 2026-12-10,
ver docs/SOURCES.md) no prohíben la lectura automática ni la reproducción. Se leen SOLO las páginas públicas de
categoría, igual que una persona (sin cuentas, sin servicios internos, sin evadir nada), con pausa ≥ 3 s entre visitas.
Si un sitio responde 403/429 o pide verificación, el lector se detiene y lo informa.

Uso:
  python3 scripts/lector_smu.py www.unimarc.cl salida.jsonl [--max-paginas N] [--muestra]
Cada línea de salida: {"tienda","ruta","nombre","marca","ean","sku","precio","precio_normal","precio_medida",
"medida","categoria","fecha"}. Precio desconocido = null (nunca 0).
"""
import datetime
import json
import re
import sys
import time
import urllib.error
import urllib.request

UA = "PlataformaNutricional-precios/1.0 (uso personal; revision de robots.txt)"
TIENDAS = {"www.unimarc.cl": "Unimarc", "www.alvi.cl": "Alvi", "www.mayorista10.cl": "Mayorista 10"}
# Secciones de alimentos (las demás —aseo, mascotas, bebé no alimentario, hogar— no se leen)
NO_ALIMENTOS = re.compile(r"(?i)aseo|limpieza|mascota|perro|gato|higiene|cuidado-personal|belleza|hogar|bazar|"
                          r"electro|ferreter|libreria|juguet|pañal|panal|farmacia|cervezas|vinos-y-licores|cigarr|"
                          r"perfumeria|store-locator|mundo-bebe|bebes-y-ninos")
# Categorías de primer nivel vistas en la portada de Unimarc con navegador (2026-12-10); se suman a las halladas.
# Una que no exista solo devuelve 0 productos.
EXTRA = {"www.unimarc.cl": ["/category/bebidas-y-licores", "/category/frutas-y-verduras", "/category/panaderia-y-pasteleria",
                            "/category/carnes", "/category/congelados", "/category/desayuno-y-dulces", "/category/despensa",
                            "/category/lacteos-huevos-y-refrigerados", "/category/quesos-y-fiambres"]}
PAUSA = 3


class Bloqueado(Exception):
    pass


def get(url):
    time.sleep(PAUSA)
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "es-CL"})
    try:
        with urllib.request.urlopen(req, timeout=40) as r:
            return r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        if e.code in (401, 403, 429):
            raise Bloqueado(f"{url} → {e.code}") from e
        return ""


def next_data(html):
    m = re.search(r'<script id="__NEXT_DATA__"[^>]*>(.*?)</script>', html, re.S)
    return json.loads(m.group(1)) if m else None


def productos_de(nd):
    """Lista de productos ('availableProducts') dentro de los datos de la página."""
    try:
        qs = nd["props"]["pageProps"]["dehydratedState"]["queries"]
    except (KeyError, TypeError):
        return []
    for q in qs:
        d = ((q or {}).get("state") or {}).get("data")
        if isinstance(d, dict) and isinstance(d.get("availableProducts"), list):
            return d["availableProducts"]
    return []


def plata(v):
    """'$1.495' o 1495 → 1495; vacío/0 → None."""
    if v is None:
        return None
    if isinstance(v, (int, float)):
        return int(v) if v > 0 else None
    d = re.sub(r"[^\d]", "", str(v).split("x")[0])
    return int(d) if d and int(d) > 0 else None


def num(v):
    if isinstance(v, (int, float)):
        return v if v > 0 else None
    return plata(v)


def escalones(p):
    """Precios por cantidad (Alvi: 'priceSteps'): [[desde_unidades, precio_por_unidad], ...] ordenado; None si no hay.
    Se aceptan varios nombres de campo porque el formato no está documentado; lo que no se entiende se descarta."""
    pasos = p.get("priceSteps") or (p.get("item") or {}).get("priceSteps")
    if not isinstance(pasos, list):
        return None
    out = []
    for st in pasos:
        if not isinstance(st, dict):
            continue
        q = next((num(st[k]) for k in ("minQuantity", "quantity", "from", "min", "minimumQuantity", "cantidad", "qty", "units") if k in st and num(st[k])), None)
        pr = next((num(st[k]) for k in ("promotionalPrice", "price", "unitPrice", "priceUnit", "precio", "value", "sellingPrice") if k in st and num(st[k])), None)
        if q and pr:
            out.append([int(q), pr])
    out = sorted({tuple(x) for x in out})
    return [list(x) for x in out] or None


def fila(p, tienda, categoria, fecha):
    it = p.get("item") or p          # Unimarc/Alvi traen los datos del producto en el primer nivel
    sel = (p.get("sellers") or [{}])[0] or {}
    pr = p.get("price") or {}
    det = p.get("priceDetail") or {}
    precio = plata(sel.get("price")) or plata(pr.get("price"))
    normal = plata(sel.get("listPrice")) or plata(pr.get("listPrice")) or plata(det.get("listPrice"))
    ppum = str(pr.get("ppumListPrice") or det.get("ppumListPrice") or "")
    med = re.search(r"x\s*(\w+)", ppum)
    ruta = it.get("detailUrl") or it.get("slug") or p.get("detailUrl") or p.get("slug") or ""
    if ruta and not ruta.startswith("/"):
        ruta = "/product/" + ruta
    return {"tienda": tienda, "ruta": ruta or None, "nombre": it.get("nameComplete") or it.get("name"),
            "marca": it.get("brand"), "ean": it.get("ean") or None, "sku": it.get("sku") or it.get("itemId") or it.get("productId"),
            "precio": precio, "precio_normal": normal if normal and precio and normal > precio else None,
            "precio_medida": plata(ppum) if ppum else None, "medida": med.group(1).lower() if med else None,
            "categoria": categoria, "escalones": escalones(p), "fecha": fecha}


def categorias(sitio):
    """Categorías de alimentos (primer nivel): del mapa del sitio si existe; si no, de los datos de la portada."""
    xml = get(f"https://{sitio}/sitemap/category-1.xml")
    cats = re.findall(r"<loc>\s*https?://[^/]+(/category/[a-z0-9\-/]+)", xml)
    if not cats:
        html = get(f"https://{sitio}/")
        cats = re.findall(r'(/category/[a-z0-9\-]+)(?=["?/\\])', html)
    raiz = sorted({"/".join(c.split("/")[:3]) for c in cats} | set(EXTRA.get(sitio, [])))
    return [c for c in raiz if not NO_ALIMENTOS.search(c)]


def leer(sitio, salida, max_paginas=400, muestra=False):
    tienda = TIENDAS[sitio]
    fecha = datetime.date.today().isoformat()
    vistos, total = set(), 0
    cats = categorias(sitio)
    print(f"{tienda}: {len(cats)} categorías de alimentos: {cats}")
    with open(salida, "w", encoding="utf-8") as fh:
        for c in cats:
            n_cat = 0
            for pag in range(1, max_paginas + 1):
                html = get(f"https://{sitio}{c}?page={pag}")
                nd = next_data(html) if html else None
                ps = productos_de(nd) if nd else []
                if muestra and pag == 1 and ps:
                    print(f"  muestra de campos ({c}): producto={sorted(ps[0].keys())[:25]} item={sorted((ps[0].get('item') or {}).keys())[:30]}")
                    print("  fila:", json.dumps(fila(ps[0], tienda, c, fecha), ensure_ascii=False)[:400])
                    con = next((p for p in ps if p.get("priceSteps")), None)
                    if con:
                        print("  priceSteps:", json.dumps(con.get("priceSteps"), ensure_ascii=False)[:500])
                nuevos = 0
                for p in ps:
                    f = fila(p, tienda, c.split("/")[2], fecha)
                    k = f["sku"] or f["ruta"] or f["nombre"]
                    if k in vistos:
                        continue
                    vistos.add(k); nuevos += 1
                    fh.write(json.dumps(f, ensure_ascii=False) + "\n")
                n_cat += nuevos
                if not ps or not nuevos:
                    break
            total += n_cat
            print(f"  {c}: {n_cat} productos ({pag} páginas)")
    print(f"{tienda}: {total} productos → {salida}")
    return total


if __name__ == "__main__":
    a = sys.argv[1:]
    if len(a) < 2:
        sys.exit(__doc__)
    mp = int(a[a.index("--max-paginas") + 1]) if "--max-paginas" in a else 400
    try:
        leer(a[0], a[1], mp, "--muestra" in a)
    except Bloqueado as e:
        print(f"El sitio bloqueó la lectura ({e}); se detiene sin reintentar (§7).")
        sys.exit(2)
