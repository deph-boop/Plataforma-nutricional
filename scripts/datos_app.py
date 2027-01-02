#!/usr/bin/env python3
"""Datos incrustados de la app (window.__DATOS: recetario, ODEPA y supermercados resumido).

Desde la 7.ª ronda de QA (2026-12-24) estos datos no van dentro del HTML: viven en app/datos/incrustados.js. El HTML
los carga con
    <script id="datos-app" src="datos/incrustados.js?v=HUELLA" data-huella="HUELLA" integrity="sha256-…"></script>
(integrity desde la 8.ª ronda: el navegador rechaza bytes que no calzan) y, antes de arrancar, comprueba que el archivo cargado tenga esa misma HUELLA (window.__DATOS_HUELLA). Así el HTML y los
datos se publican y se guardan sin conexión como un conjunto: nunca se mezcla un HTML nuevo con datos viejos
(docs/MODULOS.md).

Este módulo es la ÚNICA forma de ubicar, leer y volver a sellar esos datos desde los scripts:
- archivo_datos(ruta): recibe el HTML o el propio incrustados.js y devuelve el archivo que contiene window.__DATOS=
  (los HTML antiguos, de una sola pieza, siguen sirviendo: se devuelve el mismo HTML).
- lee(ruta): devuelve (datos, texto, inicio, fin) para leer o reemplazar el JSON sin tocar el resto del archivo.
- sella(html): recalcula la HUELLA del JSON y la escribe en incrustados.js y en el HTML. Se llama después de escribir.
- separa(html): migración única e idempotente de un HTML de una sola pieza al formato separado.
- arma_copia(html, salida): arma la «copia independiente» de un solo archivo (datos dentro del HTML).

Uso: python3 scripts/datos_app.py [--separa | --sella | --copia SALIDA | --verifica] [ruta_html]
"""
import base64
import hashlib
import json
import pathlib
import re
import sys

RAIZ = pathlib.Path(__file__).resolve().parents[1]
HTML = RAIZ / "app" / "Mi alimentacion v1.4.html"
MARCA = "window.__DATOS="
RELATIVO = "datos/incrustados.js"
# 8.ª ronda (R7-22): la etiqueta lleva además integrity="sha256-…" (Subresource Integrity, SRI) de los BYTES del módulo:
# el navegador no ejecuta un módulo cuyo contenido no calza (modificado aunque conserve la huella declarada, incompleto,
# de otra versión). La huella (?v=) sigue sirviendo para nombrar la versión; la protección la da integrity.
ETIQUETA = re.compile(r'<script id="datos-app" src="datos/incrustados\.js\?v=([0-9a-f]+)" data-huella="([0-9a-f]+)"(?: integrity="(sha256-[A-Za-z0-9+/=]+)")?></script>')
COPIA_EXTRA = ["datos/catalogo.json", "datos/precios_alimento.json"]
LINEA_HUELLA = re.compile(r'^window\.__DATOS_HUELLA="([0-9a-f]*)";$', re.M)


def archivo_datos(ruta=HTML):
    p = pathlib.Path(ruta)
    s = p.read_text(encoding="utf-8")
    if MARCA in s:
        return p
    if ETIQUETA.search(s):
        return p.resolve().parent / RELATIVO
    raise SystemExit(f"No encontré window.__DATOS ni la etiqueta de {RELATIVO} en {p}")


def lee(ruta=HTML):
    p = archivo_datos(ruta)
    s = p.read_text(encoding="utf-8")
    i = s.index(MARCA) + len(MARCA)
    datos, fin = json.JSONDecoder().raw_decode(s, i)
    return datos, s, i, fin


def huella_de(texto_json):
    return hashlib.sha256(texto_json.encode("utf-8")).hexdigest()[:12]


def sri_de(bytes_modulo):
    """Valor de integrity (SRI) de los bytes exactos del módulo."""
    return "sha256-" + base64.b64encode(hashlib.sha256(bytes_modulo).digest()).decode("ascii")


def sella(html=HTML):
    html = pathlib.Path(html)
    d = html.resolve().parent / RELATIVO
    s = d.read_text(encoding="utf-8")
    i = s.index(MARCA) + len(MARCA)
    _, fin = json.JSONDecoder().raw_decode(s, i)
    h = huella_de(s[i:fin])
    s2 = LINEA_HUELLA.sub(f'window.__DATOS_HUELLA="{h}";', s)
    if s2 != s:
        d.write_text(s2, encoding="utf-8")
    t = html.read_text(encoding="utf-8")
    sri = sri_de(d.read_bytes())
    t2 = ETIQUETA.sub(f'<script id="datos-app" src="{RELATIVO}?v={h}" data-huella="{h}" integrity="{sri}"></script>', t)
    if t2 != t:
        html.write_text(t2, encoding="utf-8")
    actualiza_manifest(html)
    return h


def actualiza_manifest(html=HTML):
    """8.ª ronda (R7-22): rehace app/integridad.json (scripts/integridad.mjs) si hay node; si no, lo avisa."""
    import shutil
    import subprocess
    if not shutil.which("node"):
        print("aviso: sin node no se actualizó integridad.json (ejecutar node scripts/integridad.mjs)", file=sys.stderr)
        return False
    r = subprocess.run(["node", str(RAIZ / "scripts" / "integridad.mjs"), f"--html={pathlib.Path(html).resolve()}"], stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True)
    if r.returncode != 0:   # p. ej. una carpeta de prueba sin sw.js: no se escribe un manifest a medias
        print("aviso: integridad.json no se actualizó: " + r.stderr.strip()[:200], file=sys.stderr)
    return r.returncode == 0


def separa(html=HTML):
    """Saca el bloque <script>window.__DATOS=… y su reemplazo de fetch</script> a app/datos/incrustados.js."""
    html = pathlib.Path(html)
    t = html.read_text(encoding="utf-8")
    if ETIQUETA.search(t) and MARCA not in t:
        return sella(html)                                     # ya separado: solo se vuelve a sellar
    i = t.index(MARCA)
    a = t.rindex("<script>", 0, i)
    b = t.index("</script>", i)
    interior = t[a + len("<script>"):b].strip("\n")
    lineas = interior.split("\n")
    lineas = [l for l in lineas if not l.startswith("/* Copia independiente")]
    js = ("/* Mi alimentación · datos incrustados (recetario, ODEPA y supermercados resumido).\n"
          "   Generado y sellado por scripts/datos_app.py: no editar a mano. El HTML exige la misma huella. */\n"
          + "\n".join(lineas) + "\n")
    # la huella va después de los datos y antes del reemplazo de fetch
    j = js.index(MARCA) + len(MARCA)
    _, fin = json.JSONDecoder().raw_decode(js, j)
    k = js.index("\n", fin) + 1
    js = js[:k] + 'window.__DATOS_HUELLA="";\n' + js[k:]
    d = html.resolve().parent / RELATIVO
    d.parent.mkdir(parents=True, exist_ok=True)
    d.write_text(js, encoding="utf-8")
    etiqueta = f'<script id="datos-app" src="{RELATIVO}?v=0" data-huella="0"></script>'
    html.write_text(t[:a] + etiqueta + t[b + len("</script>"):], encoding="utf-8")
    return sella(html)


def arma_copia(html=HTML, salida=None):
    """Copia independiente: el mismo HTML con los datos dentro (funciona como archivo suelto, sin carpeta datos/)."""
    html = pathlib.Path(html)
    t = html.read_text(encoding="utf-8")
    m = ETIQUETA.search(t)
    if not m:
        raise SystemExit("El HTML no tiene la etiqueta de datos separados")
    js = (html.resolve().parent / RELATIVO).read_text(encoding="utf-8")
    # 8.ª ronda (R7-23): la copia lleva también los datos LOCALES que la app necesita sin internet (catálogo de alimentos,
    # del que depende el recetario, y precios por alimento). Lo que requiere internet por diseño o es demasiado grande
    # para un solo archivo queda fuera y la app lo informa: detalle de nutrientes (datos/nutrientes/, ~9 MB) y vitrina de
    # supermercados (datos/supermercados.json, ~9 MB).
    extra = ""
    for rel in COPIA_EXTRA:
        f = html.resolve().parent / rel
        if f.exists():
            extra += f'window.__DATOS[{json.dumps(rel)}]=' + f.read_text(encoding="utf-8").strip() + ";\n"
    copia = (t[:m.start()] + "<script>\n" + (js + extra).replace("</script", "<\\/script") + "</script>" + t[m.end():])
    salida = pathlib.Path(salida or RAIZ / "dist" / "Mi alimentacion (copia independiente).html")
    salida.parent.mkdir(parents=True, exist_ok=True)
    salida.write_text(copia, encoding="utf-8")
    return salida


def verifica(html=HTML):
    """True si el HTML y incrustados.js tienen la misma huella y esta corresponde al JSON."""
    html = pathlib.Path(html)
    m = ETIQUETA.search(html.read_text(encoding="utf-8"))
    d = html.resolve().parent / RELATIVO
    if not m or not d.exists():
        return False
    s = d.read_text(encoding="utf-8")
    i = s.index(MARCA) + len(MARCA)
    _, fin = json.JSONDecoder().raw_decode(s, i)
    h = huella_de(s[i:fin])
    lh = LINEA_HUELLA.search(s)
    return m.group(1) == m.group(2) == h and bool(lh) and lh.group(1) == h and m.group(3) == sri_de(d.read_bytes())


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    ruta = args[0] if args and "--copia" not in sys.argv else HTML
    if "--separa" in sys.argv:
        print(json.dumps({"huella": separa(ruta)}))
    elif "--sella" in sys.argv:
        print(json.dumps({"huella": sella(ruta)}))
    elif "--copia" in sys.argv:
        print(json.dumps({"copia": str(arma_copia(HTML, args[0] if args else None))}))
    else:
        ok = verifica(ruta)
        print(json.dumps({"coherente": ok}))
        sys.exit(0 if ok else 1)
