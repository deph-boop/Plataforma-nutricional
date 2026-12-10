#!/usr/bin/env python3
"""Abre UNA página de categoría por sitio en un navegador (como una persona) y lista qué datos JSON pide la propia página
para mostrar productos y precios (dirección, método y nombres de campos), para diseñar un lector liviano.

Uso: python3 scripts/red_catalogo.py URL [URL ...]      (en GitHub Actions; requiere playwright)
No guarda datos; solo imprime direcciones y nombres de campos.
"""
import json
import re
import sys
import time

UA = "PlataformaNutricional-precios/1.0 (uso personal; revision de robots.txt)"


def claves(o, pref="", prof=0, out=None):
    out = [] if out is None else out
    if prof > 5 or len(out) > 40:
        return out
    if isinstance(o, dict):
        for k, v in o.items():
            if isinstance(v, (dict, list)):
                if re.search(r"(?i)product|item|price|precio|sku|result|data|hits|availab", k):
                    out.append(f"{pref}{k}" + (f"[{len(v)}]" if isinstance(v, list) else ""))
                claves(v, f"{pref}{k}.", prof + 1, out)
            elif re.search(r"(?i)price|precio|sku|ean|name|brand|unit|measure|total|count", k):
                out.append(f"{pref}{k}={str(v)[:40]}")
    elif isinstance(o, list) and o:
        claves(o[0], f"{pref}[0].", prof + 1, out)
    return out


def main(urls):
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        nav = pw.chromium.launch()
        for url in urls:
            pag = nav.new_page(user_agent=UA, locale="es-CL")
            vistos = []

            def resp(r):
                ct = r.headers.get("content-type", "")
                if "json" in ct and r.request.resource_type in ("xhr", "fetch"):
                    try:
                        cuerpo = r.json()
                    except Exception:  # noqa: BLE001
                        return
                    texto = json.dumps(cuerpo)[:3_000_000]
                    if re.search(r'(?i)"(price|precio|listPrice|sellingPrice)', texto):
                        vistos.append((r.request.method, r.url, r.status, len(texto), claves(cuerpo)[:30],
                                       (r.request.post_data or "")[:400]))
            pag.on("response", resp)
            try:
                pag.goto(url, wait_until="domcontentloaded", timeout=60000)
                time.sleep(12)
            except Exception as e:  # noqa: BLE001
                print(f"\n## {url}: {type(e).__name__}")
            print(f"\n## {url}: {len(vistos)} respuestas JSON con precios")
            for m, u, st, n, ks, post in vistos[:6]:
                print(f"- {m} {u[:300]} → {st}, {n} caracteres")
                if post:
                    print(f"  cuerpo enviado: {post}")
                print(f"  campos: {ks}")
            pag.close()
            time.sleep(3)
        nav.close()


if __name__ == "__main__":
    main(sys.argv[1:])
