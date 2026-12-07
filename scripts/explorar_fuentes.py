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


def main():
    print("| Sitio | robots.txt | Portada | Plataforma | Reglas relevantes (Disallow de productos/categorías/búsqueda/api, Crawl-delay, Sitemap) |")
    print("|---|---|---|---|---|")
    for s in SITIOS:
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
    # SERNAC: de dónde carga sus datos el cotizador (solo nombres de archivos y direcciones, no los datos)
    c, html = get("https://www.sernac.cl/app/cotizador-alimentos/")
    print(f"\nSERNAC cotizador-alimentos: {c}")
    for u in sorted(set(re.findall(r"""(?:src|href)=["']([^"']+\.(?:js|json)[^"']*)""", html)))[:20]:
        print("- recurso:", u)
    for u in sorted(set(re.findall(r"""https?://[^"'\s<>]*(?:api|json|datos|data)[^"'\s<>]*""", html, re.I)))[:20]:
        print("- direccion:", u)


if __name__ == "__main__":
    sys.exit(main())
