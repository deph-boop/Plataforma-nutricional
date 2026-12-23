"""Importa las fotos de recetas hechas por el propietario (ChatGPT) desde un .zip o una carpeta.

Cada imagen se reconoce por su nombre de archivo:
  1) número al inicio = N° de la receta en el Excel / CSV de prompts (columna "ID PDF"), p. ej. "0001_arroz-caldoso.png";
  2) si no trae número, el nombre de la receta ("Avena cocida con pera y canela.jpg"); si no calza exacto se busca el
     nombre más parecido (≥ 0,85) y queda marcada "aproximada" para revisarla.
Con --indice (CSV del propietario con columnas id_app y ruta_zip/archivo_jpg, y sha256 opcional) cada imagen se asocia
por el ID exacto de la receta y se revisa su hash; las que no están en el índice no se importan.
Cada foto se recorta al centro a 5:4, se achica a 1000×800 (sin agrandar las más chicas) y se guarda en JPEG (≈ 160 KB) en app/datos/fotos_propias/,
más una miniatura 480×384 (≈ 30 KB) en app/datos/fotos_propias/min/ para la cuadrícula de recetas,
y la receta del recetario (dentro de la app) pasa a usarla con el crédito "Propietario · imagen generada con IA (ChatGPT)".
Las recetas que ya tienen foto propia no se tocan, salvo con --reemplazar.
También arma una hoja de contacto (cuadrícula con N° y nombre) para revisar la tanda de un vistazo.

El .zip se lee en memoria (no se descomprime en disco) y solo se aceptan imágenes JPG, PNG o WebP.
Uso:
  python3 scripts/importa_fotos.py tanda1.zip --hoja hoja_tanda1.jpg            # importa
  python3 scripts/importa_fotos.py tanda1.zip --probar --hoja hoja_tanda1.jpg   # solo muestra qué haría
  python3 scripts/importa_fotos.py parte1.zip --indice indice_parte_1.csv      # asocia por id_app exacto
  python3 scripts/importa_fotos.py                                               # solo crea las miniaturas que falten
"""
import argparse, csv, difflib, hashlib, io, json, re, subprocess, sys, unicodedata, zipfile
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps
sys.path.insert(0, str(Path(__file__).resolve().parent)); import datos_app  # noqa: E402  (7.ª ronda: datos en app/datos/incrustados.js)

RAIZ = Path(__file__).resolve().parent.parent
HTML = RAIZ / "app" / "Mi alimentacion v1.4.html"
DESTINO = RAIZ / "app" / "datos" / "fotos_propias"
PROMPTS = RAIZ / "data" / "fotos" / "recetas_prompts.csv"
MARCA = "window.__DATOS="
ANCHO, ALTO, CALIDAD = 1000, 800, 80
MINI_ANCHO, MINI_ALTO, MINI_CALIDAD = 480, 384, 72
EXT = {".jpg", ".jpeg", ".png", ".webp"}
MAX_BYTES = 30_000_000
CREDITO = {"autor": "Propietario", "licencia": "imagen generada con IA (ChatGPT)", "url": ""}

def normaliza(t):
    t = unicodedata.normalize("NFD", str(t).lower())
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]+", " ", t).strip()

def numeros(csv_path):
    """N° (ID PDF) → nombre de receta, desde el CSV de prompts del propietario."""
    csv.field_size_limit(10**8)
    with open(csv_path, encoding="utf-8-sig", newline="") as f:
        return {int(r["ID PDF"]): r["Receta"].strip() for r in csv.DictReader(f, delimiter=";") if r.get("ID PDF", "").strip().isdigit()}

def archivos(origen):
    """(nombre, bytes) de cada imagen del .zip o de la carpeta. Ignora carpetas ocultas y __MACOSX."""
    p = Path(origen)
    if p.is_dir():
        for f in sorted(p.rglob("*")):
            if f.is_file() and f.suffix.lower() in EXT and not any(x.startswith((".", "__MACOSX")) for x in f.parts):
                if f.stat().st_size <= MAX_BYTES: yield f.name, f.read_bytes()
        return
    with zipfile.ZipFile(p) as z:
        for i in sorted(z.infolist(), key=lambda i: i.filename):
            nombre = i.filename.replace("\\", "/").split("/")[-1]
            if i.is_dir() or "__MACOSX" in i.filename or nombre.startswith(".") or Path(nombre).suffix.lower() not in EXT: continue
            if i.file_size > MAX_BYTES: continue
            yield nombre, z.read(i)

def lee_indice(rutas):
    """Índices CSV del propietario → {archivo: (id_app, sha256 o None)}. Error si un archivo o un ID se repite."""
    out, ids = {}, set()
    for ruta in rutas:
        with open(ruta, encoding="utf-8-sig", newline="") as f:
            for row in csv.DictReader(f):
                arch = (row.get("ruta_zip") or row.get("archivo_jpg") or "").replace("\\", "/").split("/")[-1].strip()
                idr = (row.get("id_app") or "").strip()
                if not arch or not idr: continue
                if arch in out or idr in ids: raise ValueError(f"índice repetido: {arch} / {idr}")
                out[arch] = (idr, (row.get("sha256") or "").strip().lower() or None); ids.add(idr)
    return out

def identifica(nombre, por_num, por_nombre):
    """Devuelve (nombre de receta, cómo se reconoció) o (None, motivo)."""
    base = Path(nombre).stem
    m = re.match(r"^(?:n[°º.]?\s*)?(\d{1,4})(?!\d)", base, re.I)     # "0001_...", "N°12 ...", no "IMG_1234"
    if m and int(m.group(1)) in por_num: return por_num[int(m.group(1))], "número"
    if m: return None, f"el N° {int(m.group(1))} no existe"
    k = normaliza(base)
    if k in por_nombre: return por_nombre[k], "nombre"
    cerca = difflib.get_close_matches(k, list(por_nombre), n=1, cutoff=0.85)
    if cerca: return por_nombre[cerca[0]], "aproximada"
    return None, "no se reconoce la receta"

def recorta_5x4(im, ancho=ANCHO):
    """Recorte al centro a 5:4, achicado a lo más a `ancho` px (nunca se agranda: no gana nitidez y pesa más)."""
    w = min(im.width, round(im.height * 5 / 4), ancho)
    return ImageOps.fit(im, (w, round(w * 4 / 5)), Image.LANCZOS, centering=(0.5, 0.5))

def prepara(datos):
    """Imagen → JPEG 5:4 de hasta 1000×800, recortado al centro. Error si no es una imagen."""
    im = Image.open(io.BytesIO(datos)); im.load()
    im = ImageOps.exif_transpose(im).convert("RGB")
    if im.width < 400 or im.height < 300: raise ValueError(f"muy chica ({im.width}×{im.height})")
    im = recorta_5x4(im)
    out = io.BytesIO(); im.save(out, "JPEG", quality=CALIDAD, optimize=True, progressive=True)
    return out.getvalue(), im

def miniatura(im):
    """Foto ya recortada a 5:4 → JPEG 480×384 para la cuadrícula (la ficha usa la grande)."""
    out = io.BytesIO(); recorta_5x4(im, MINI_ANCHO).save(out, "JPEG", quality=MINI_CALIDAD, optimize=True, progressive=True)
    return out.getvalue()

def miniaturas_faltantes(destino, rehacer=()):
    """Crea destino/min/<foto>.jpg para cada foto que no tenga (o esté en rehacer). Devuelve cuántas creó."""
    destino = Path(destino); n = 0
    if not destino.is_dir(): return 0
    for f in sorted(destino.glob("*.jpg")):
        m = destino / "min" / f.name
        if m.exists() and f.name not in rehacer: continue
        try:
            with Image.open(f) as im: im = recorta_5x4(im.convert("RGB"))
        except Exception as e:                     # archivo dañado: se informa y se sigue con las demás
            print(f"miniatura omitida: {f.name} ({str(e)[:60]})", file=sys.stderr); continue
        m.parent.mkdir(exist_ok=True); m.write_bytes(miniatura(im)); n += 1
    return n

def hoja_contacto(items, ruta, cols=3, tw=320, th=256):
    """Cuadrícula con cada foto, su N° y el nombre de la receta, para revisar una tanda de un vistazo."""
    if not items: return
    alto_txt = 46; filas = (len(items) + cols - 1) // cols
    hoja = Image.new("RGB", (cols * (tw + 10) + 10, filas * (th + alto_txt + 10) + 10), "white")
    d = ImageDraw.Draw(hoja)
    fuente = None
    for f in ("DejaVuSans.ttf", "LiberationSans-Regular.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", "Arial.ttf"):
        try: fuente = ImageFont.truetype(f, 15); break      # con tildes y ñ (la fuente por defecto no las tiene)
        except OSError: pass
    if fuente is None:
        try: fuente = ImageFont.load_default(size=15)
        except TypeError: fuente = ImageFont.load_default()
    for k, (num, receta, im) in enumerate(items):
        x = 10 + (k % cols) * (tw + 10); y = 10 + (k // cols) * (th + alto_txt + 10)
        hoja.paste(im.resize((tw, th), Image.LANCZOS), (x, y))
        texto = f"N° {num} · {receta}" if num else receta
        lineas, linea = [], ""
        for w in texto.split():
            if d.textlength(linea + " " + w, font=fuente) > tw and linea: lineas.append(linea); linea = w
            else: linea = (linea + " " + w).strip()
        lineas.append(linea)
        d.multiline_text((x, y + th + 3), "\n".join(lineas[:2]), fill="black", font=fuente, spacing=2)
    hoja.save(ruta, "JPEG", quality=85)

def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("origen", nargs="?", help=".zip o carpeta con las imágenes (sin esto: solo crea las miniaturas que falten)")
    ap.add_argument("--html", default=str(HTML)); ap.add_argument("--destino", default=str(DESTINO))
    ap.add_argument("--prompts", default=str(PROMPTS))
    ap.add_argument("--reemplazar", action="store_true", help="cambia también las fotos propias que ya existen")
    ap.add_argument("--probar", action="store_true", help="no guarda nada; solo informa")
    ap.add_argument("--hoja", help="ruta de la hoja de contacto (JPEG) para revisar la tanda")
    ap.add_argument("--indice", action="append", help="CSV con id_app y ruta_zip (se puede repetir): asocia por ID exacto")
    a = ap.parse_args(argv)
    if not a.origen:
        n = miniaturas_faltantes(a.destino); print(json.dumps({"miniaturas_creadas": n})); return {"miniaturas_creadas": n}

    html = Path(a.html); fuente = datos_app.archivo_datos(html); s = fuente.read_text(encoding="utf-8")
    i = s.index(MARCA) + len(MARCA); datos, fin = json.JSONDecoder().raw_decode(s, i)
    recetas = datos["recetario.json"]["recetas"]
    por_receta = {r["nombre"].strip(): r for r in recetas}
    por_num = {n: nom for n, nom in numeros(a.prompts).items() if nom in por_receta}
    num_de = {nom: n for n, nom in por_num.items()}
    por_nombre = {normaliza(nom): nom for nom in por_receta}
    indice = lee_indice(a.indice) if a.indice else None
    por_id = {}
    for r in recetas: por_id.setdefault(r["id"], []).append(r)
    destino = Path(a.destino)
    res = {"importadas": [], "reemplazadas": [], "ya_tenian": [], "aproximadas": [], "repetidas": [], "sin_receta": [], "errores": []}
    vistos, hoja = set(), []
    for nombre, b in archivos(a.origen):
        if indice is not None:
            if nombre not in indice: res["sin_receta"].append(f"{nombre}: no está en el índice"); continue
            idr, sha = indice[nombre]
            if len(por_id.get(idr, [])) != 1: res["sin_receta"].append(f"{nombre}: el ID {idr} no existe o no es único ({len(por_id.get(idr, []))})"); continue
            if sha and hashlib.sha256(b).hexdigest() != sha: res["errores"].append(f"{nombre}: el hash no coincide con el índice"); continue
            r = por_id[idr][0]; receta, como = idr, "id"
        else:
            receta, como = identifica(nombre, por_num, por_nombre)
            r = por_receta.get(receta)
        if not receta: res["sin_receta"].append(f"{nombre}: {como}"); continue
        if receta in vistos: res["repetidas"].append(f"{nombre} → {receta}"); continue
        vistos.add(receta)
        try: jpg, im = prepara(b)
        except Exception as e: res["errores"].append(f"{nombre}: no es una imagen válida ({str(e)[:80]})"); continue
        hoja.append((num_de.get(r["nombre"].strip()), r["nombre"], im))
        if como == "aproximada": res["aproximadas"].append(f"{nombre} → {receta}")
        tenia = str(r.get("img", "")).startswith("datos/fotos_propias/")
        if tenia and not a.reemplazar: res["ya_tenian"].append(receta); continue
        slug = re.sub(r"[^a-z0-9-]+", "-", r["id"].split(":", 1)[-1].lower()).strip("-")
        if not tenia and (destino / f"{slug}.jpg").exists():   # nunca se pisa un archivo que no es de esta receta
            res["errores"].append(f"{nombre}: ya existe {slug}.jpg en el destino"); continue
        if not a.probar:
            destino.mkdir(parents=True, exist_ok=True)
            (destino / f"{slug}.jpg").write_bytes(jpg)
            (destino / "min").mkdir(exist_ok=True); (destino / "min" / f"{slug}.jpg").write_bytes(miniatura(im))
            r["img"] = f"datos/fotos_propias/{slug}.jpg"; r["credito"] = dict(CREDITO)
        res["reemplazadas" if tenia else "importadas"].append(receta)
    if not a.probar and (res["importadas"] or res["reemplazadas"]):
        fuente.write_text(s[:i] + json.dumps(datos, ensure_ascii=False, separators=(",", ":")) + s[fin:], encoding="utf-8")
        if fuente != html: datos_app.sella(html)   # 7.ª ronda: HTML y datos con la misma huella
        if html.resolve() == HTML.resolve():       # la lista de fotos del servidor deja estas recetas al final de la cola
            subprocess.run([sys.executable, str(RAIZ / "scripts" / "exporta_recetas_fotos.py")], check=True)
            subprocess.run([sys.executable, str(RAIZ / "scripts" / "fotos_faltantes.py")], check=True)   # lista de las que faltan
    if a.hoja: hoja_contacto(hoja, a.hoja)
    antiguas = 0 if a.probar else miniaturas_faltantes(destino)   # fotos de antes que aún no tenían miniatura
    total = sum(1 for r in recetas if str(r.get("img", "")).startswith("datos/fotos_propias/"))
    print(json.dumps({**{k: len(v) for k, v in res.items()}, "miniaturas_antiguas": antiguas, "recetas_con_foto_propia": total, "de": len(recetas),
                      "detalle": {k: v[:20] for k, v in res.items() if v and k not in ("importadas", "reemplazadas")}}, ensure_ascii=False, indent=1))
    return res

if __name__ == "__main__":
    main()
