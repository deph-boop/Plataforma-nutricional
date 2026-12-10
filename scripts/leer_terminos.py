#!/usr/bin/env python3
"""Lee los términos de uso de supermercados que se arman con JavaScript (abre cada página una vez en un navegador,
como una persona) y muestra solo los párrafos sobre uso automatizado, copia, propiedad intelectual o bases de datos.

Uso (en GitHub Actions, workflow explorar-fuentes con opción --terminos-render):
    python3 scripts/leer_terminos.py
Requiere: pip install playwright && python -m playwright install --with-deps chromium
"""
import re
import sys
import time

PAGINAS = [
    "https://www.unimarc.cl/terminos-condiciones",
    "https://www.mayorista10.cl/static/terminos-condiciones",
    "https://www.super10.cl/static/terminos-condiciones",
    "https://www.acuenta.cl/terminos-y-condiciones",
    "https://www.centralmayorista.cl/terminos-y-condiciones",
]
CLAVES = re.compile(r"(?i)robot|automatiz|extrac|scrap|propiedad intelectual|reproduc|copia|compilaci|base[s]? de datos|"
                    r"uso comercial|fines comerciales|contenido del sitio|prohib")
UA = "PlataformaNutricional-precios/1.0 (uso personal; revision de terminos de uso)"


def main():
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        nav = pw.chromium.launch()
        pag = nav.new_page(user_agent=UA, locale="es-CL")
        for url in PAGINAS:
            try:
                r = pag.goto(url, wait_until="domcontentloaded", timeout=60000)
                time.sleep(10)     # deja que el JavaScript arme el texto
                texto = pag.inner_text("body")
                estado = r.status if r else "?"
            except Exception as e:  # noqa: BLE001
                print(f"\n### {url}\nNo se pudo abrir: {type(e).__name__}")
                continue
            parrafos = [p.strip() for p in texto.split("\n") if len(p.strip()) > 40]
            fecha = re.findall(r"(?i)(?:actualiz|vigen|versi)[^\n]{0,80}", texto)[:2]
            print(f"\n### {url} → {estado}, {len(texto)} caracteres, {len(parrafos)} párrafos")
            if fecha:
                print("Fecha/versión:", " | ".join(fecha))
            hits = [p for p in parrafos if CLAVES.search(p)]
            for p in hits[:12]:
                print(">", p[:700].replace("|", "/"))
            if not hits:
                print("(ningún párrafo menciona uso automatizado, copia, propiedad intelectual ni bases de datos)")
                print("Primeros títulos:", " · ".join(p[:60] for p in parrafos[:8]))
            time.sleep(3)
        nav.close()


if __name__ == "__main__":
    sys.exit(main())
