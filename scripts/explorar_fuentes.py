#!/usr/bin/env python3
"""Explora (sin evadir nada) qué permite cada supermercado: robots.txt, si la portada responde y en qué plataforma
está hecho el sitio. Una visita a robots.txt y una a la portada por sitio. Para decidir fuentes (docs/SOURCES.md).

Uso: python3 scripts/explorar_fuentes.py > informe.md
No guarda nada de los sitios: solo un resumen (códigos de respuesta, reglas de robots.txt relevantes, plataforma).
"""
import re
import sys
import time
import urllib.error
import urllib.request

UA = "PlataformaNutricional-precios/1.0 (uso personal; revision de robots.txt)"
SITIOS = ["www.jumbo.cl", "www.santaisabel.cl", "www.unimarc.cl", "www.alvi.cl", "www.mayorista10.cl", "www.okmarket.cl",
          "www.lider.cl", "super.lider.cl", "www.acuenta.cl", "www.tottus.cl", "www.cugat.cl", "cugat.cl",
          "www.supermercadoscugat.cl", "www.eltit.cl", "www.super10.cl", "www.centralmayorista.cl", "www.sernac.cl"]
TERMINOS = ["www.unimarc.cl", "www.alvi.cl", "www.mayorista10.cl", "www.super10.cl", "www.acuenta.cl", "www.centralmayorista.cl", "www.eltit.cl"]
PLATAFORMAS = {"VTEX": r"vtex", "Salesforce Commerce": r"demandware|sfcc", "Shopify": r"cdn\.shopify|shopify",
               "Magento": r"mage/|magento", "WooCommerce": r"woocommerce", "Instaleap": r"instaleap", "Next.js": r"__NEXT_DATA__|/_next/"}


def get(url, limite=600_000):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "es-CL"})
    try:
        with urllib.request.urlopen(req, timeout=25) as r:
            return r.status, r.read(limite).decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, ""
    except Exception as e:  # noqa: BLE001
        return type(e).__name__, ""


def buscar_terminos(s):
    """Direcciones de términos de uso halladas en los sitemaps (de robots.txt) o en rutas habituales (máx. ~12 visitas)."""
    _, rob = get(f"https://{s}/robots.txt", 100_000); time.sleep(2)
    pend = re.findall(r"(?im)^sitemap:\s*(\S+)", rob)[:2] or [f"https://{s}/sitemap.xml"]
    hall, vistos = [], 0
    while pend and vistos < 6 and not hall:
        u = pend.pop(0); vistos += 1
        _, xml = get(u, 3_000_000); time.sleep(2)
        locs = re.findall(r"<loc>\s*([^<\s]+)", xml)
        hall = [l for l in locs if re.search(r"(?i)termin|condicion|legal|politica", l)]
        pend += [l for l in locs if l.endswith(".xml") and re.search(r"(?i)page|static|institu|content|pagina", l)][:3]
    for ruta in ([] if hall else ["/terminos-y-condiciones", "/terminos-condiciones", "/terminos", "/legal"]):
        c, _ = get(f"https://{s}{ruta}", 50_000); time.sleep(2)
        if c == 200:
            hall.append(ruta); break
    return hall[:4]


def main():
    print("| Sitio | robots.txt | Portada | Plataforma | Reglas relevantes (Disallow de productos/categorías/búsqueda/api, Crawl-delay, Sitemap) |")
    print("|---|---|---|---|---|")
    for s in (SITIOS if not {"--solo-terminos", "--terminos-render"} & set(sys.argv) else []):
        c1, rob = get(f"https://{s}/robots.txt", 200_000)
        time.sleep(2)
        c2, html = get(f"https://{s}/")
        time.sleep(2)
        plat = ", ".join(k for k, rx in PLATAFORMAS.items() if re.search(rx, html, re.I)) or "—"
        reglas = []
        if c1 == 200:
            for l in rob.splitlines():
                l = l.strip()
                if re.match(r"(?i)(user-agent:\s*\*|crawl-delay|sitemap)", l) or (
                        re.match(r"(?i)disallow", l) and re.search(r"(?i)product|catalog|categor|search|busq|api|/p\b|\*", l)):
                    reglas.append(l)
        txt = " · ".join(reglas[:14]).replace("|", "/") or "—"
        print(f"| {s} | {c1} | {c2} | {plat} | {txt[:700]} |")
    # Términos de uso: busca en la portada los enlaces a "términos", los abre y muestra solo los trozos que hablan de
    # uso automatizado, copia o propiedad intelectual (para leer lo justo, sin gastar en textos largos).
    print("\n## Términos de uso (trozos relevantes)")
    for s in (TERMINOS if "--terminos-render" not in sys.argv else []):
        c, html = get(f"https://{s}/"); time.sleep(2)
        links = sorted(set(re.findall(r"""href=["']([^"']*(?:termino|condicion|legal)[^"']*)["']""", html, re.I)))[:4]
        if not links:   # la portada se arma con JavaScript: buscar en los sitemaps y en direcciones habituales
            links = buscar_terminos(s)
        print(f"\n### {s} (portada {c}) · enlaces: {', '.join(links) or 'ninguno en el HTML'}")
        for l in links[:2]:
            url = l if l.startswith("http") else f"https://{s}{l if l.startswith('/') else '/' + l}"
            c2, t = get(url); time.sleep(2)
            t = re.sub(r"<script[^>]*>.*?</script>", " ", t, flags=re.S) if len(t) > 200_000 else t
            t = re.sub(r"<[^>]+>", " ", t); t = re.sub(r"\s+", " ", t)
            trozos = [t[max(0, m.start() - 160):m.end() + 220] for m in re.finditer(
                r"(?i)robot|automatizad|extrac|scrap|propiedad intelectual|reproduc|copiar|compilaci", t)]
            print(f"- {url} → {c2}, {len(t)} caracteres, {len(trozos)} trozos")
            for z in trozos[:5]:
                print("  >", z.replace("|", "/"))
    # SERNAC: de dónde carga sus datos el cotizador (solo nombres de archivos y direcciones, no los datos)
    c, html = get("https://www.sernac.cl/app/cotizador-alimentos/")
    print(f"\nSERNAC cotizador-alimentos: {c}")
    for u in sorted(set(re.findall(r"""(?:src|href)=["']([^"']+\.(?:js|json)[^"']*)""", html)))[:20]:
        print("- recurso:", u)
    for u in sorted(set(re.findall(r"""https?://[^"'\s<>]*(?:api|json|datos|data)[^"'\s<>]*""", html, re.I)))[:20]:
        print("- direccion:", u)


if __name__ == "__main__":
    sys.exit(main())
