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
            pag.on("request", lambda q: print(f"  petición {q.method} {q.url[:200]} {(q.post_data or '')[:300]}")
                   if "bff" in q.url and q.resource_type in ("xhr", "fetch") else None)
            try:
                pag.goto(url, wait_until="domcontentloaded", timeout=60000)
                time.sleep(12)
            except Exception as e:  # noqa: BLE001
                print(f"\n## {url}: {type(e).__name__}")
            print(f"\n## {url}: {len(vistos)} respuestas JSON con precios")
            try:
                texto = pag.inner_text("body")
                precios = re.findall(r"\$\s?\d{1,3}(?:\.\d{3})+|\$\s?\d{3,}", texto)
                enlaces = pag.eval_on_selector_all("a[href]", "as => as.map(a => a.getAttribute('href'))")
                prods = sorted({e for e in enlaces if e and re.search(r"/product/|/p$|/p/", e)})
                print(f"Título: {pag.title()[:80]} · precios visibles: {len(precios)} (ej. {precios[:4]}) · enlaces a productos: {len(prods)} (ej. {prods[:3]})")
                nd = pag.eval_on_selector("#__NEXT_DATA__", "e => e.textContent") if pag.query_selector("#__NEXT_DATA__") else None
                if nd:
                    print("NEXT_DATA:", len(nd), "caracteres; campos:", claves(json.loads(nd))[:30])
                    rutas = []

                    def busca(o, pref=""):
                        if len(rutas) > 12:
                            return
                        if isinstance(o, dict):
                            for k, v in o.items():
                                if re.fullmatch(r"(?i)(price|sellingPrice|listPrice|precio)", k) and not isinstance(v, (dict, list)):
                                    rutas.append(f"{pref}{k}={str(v)[:30]}")
                                busca(v, f"{pref}{k}.")
                        elif isinstance(o, list):
                            for i, x in enumerate(o[:2]):
                                busca(x, f"{pref}[{i}].")
                    busca(json.loads(nd))
                    print("Precios dentro de NEXT_DATA:", rutas)
                    tot = re.findall(r'"(?:total|totalProducts|recordsFiltered|count|productCount)"\s*:\s*(\d+)', nd)[:5]
                    print("Posibles totales:", tot)
                cats = sorted({e for e in enlaces if e and "/category/" in e})
                print(f"Categorías enlazadas: {len(cats)} (ej. {cats[:6]})")
            except Exception as e:  # noqa: BLE001
                print("No se pudo leer la página:", type(e).__name__)
            for m, u, st, n, ks, post in vistos[:6]:
                print(f"- {m} {u[:300]} → {st}, {n} caracteres")
                if "unimarc" in u:
                    print("  (unimarc) cuerpo completo:", post)
                if post:
                    print(f"  cuerpo enviado: {post}")
                print(f"  campos: {ks}")
            pag.close()
            time.sleep(3)
        nav.close()


if __name__ == "__main__":
    main(sys.argv[1:])
