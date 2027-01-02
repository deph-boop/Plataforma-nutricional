"""Excel para hacer las fotos de recetas en ChatGPT por tandas de 10 (pedido del propietario, 2026-12-14).

Hojas: "Cómo usar" (pasos y mensajes para ChatGPT), "Por hacer" (recetas sin foto propia, en tandas de 10, con el
mensaje listo para copiar: N°, nombre del archivo y el prompt del propietario tal cual) y "Listas" (las que ya tienen
foto en app/datos/fotos_propias/). Se rehace después de cada importación (scripts/importa_fotos.py).
Uso: python3 scripts/excel_prompts_fotos.py salida.xlsx
"""
import csv, json, re, sys, unicodedata
from pathlib import Path
from openpyxl import Workbook
sys.path.insert(0, str(Path(__file__).resolve().parent)); import datos_app  # noqa: E402  (7.ª ronda: datos en app/datos/incrustados.js)
from openpyxl.styles import Alignment, Font, PatternFill

RAIZ = Path(__file__).resolve().parent.parent
HTML = RAIZ / "app" / "Mi alimentacion v1.4.html"
PROMPTS = RAIZ / "data" / "fotos" / "recetas_prompts.csv"
MARCA = "window.__DATOS="
TANDA = 10

def archivo(num, receta):
    t = unicodedata.normalize("NFD", receta.lower())
    t = re.sub(r"[^a-z0-9]+", "-", "".join(c for c in t if unicodedata.category(c) != "Mn")).strip("-")
    return f"{num:04d}_{t[:50].rstrip('-')}.png"

INICIAL = ("Te adjunto fotos de referencia de ESTILO de mi app de recetas (fondo de piedra gris carbón, vajilla mate oscura, "
  "luz natural lateral suave, encuadre cercano). En este chat te voy a mandar prompts de recetas, uno por mensaje. Por cada prompt "
  "genera UNA sola fotografía horizontal 5:4 siguiendo el prompt al pie de la letra: solo los alimentos de la receta, una sola "
  "porción, sin texto, sin personas, sin logos. No copies los alimentos de las fotos de referencia, solo su estilo. Cada mensaje "
  "empieza con el N° y el nombre de archivo de esa receta: guarda la imagen con ese nombre exacto. No me hagas preguntas: genera directamente.")
FINAL = ("Ahora entrégame un archivo .zip con todas las imágenes que generaste en este chat, cada una con el nombre de archivo "
  "que te indiqué (por ejemplo 0001_arroz-caldoso-con-huevo-y-cebollin.png).")

def main(salida):
    csv.field_size_limit(10**8)
    with PROMPTS.open(encoding="utf-8-sig", newline="") as f:
        filas = list(csv.DictReader(f, delimiter=";"))
    s = datos_app.archivo_datos(HTML).read_text(encoding="utf-8"); i = s.index(MARCA) + len(MARCA)
    rec = {r["nombre"].strip(): r for r in json.JSONDecoder().raw_decode(s, i)[0]["recetario.json"]["recetas"]}
    lista = lambda r: str(r.get("img", "")).startswith("datos/fotos_propias/")
    wb = Workbook(); B = Font(bold=True); W = Alignment(wrap_text=True, vertical="top"); H = PatternFill("solid", fgColor="DDEBDA")
    ws = wb.active; ws.title = "Cómo usar"
    pasos = ["Fotos de recetas con ChatGPT Plus — Mi alimentación", "",
      "1) Abre un chat nuevo en ChatGPT por cada tanda (10 recetas).",
      "2) Primer mensaje: adjunta 2 o 3 fotos de referencia (fotos_referencia.zip) y pega el MENSAJE INICIAL de abajo.",
      "3) Luego pega, de a uno, el 'Mensaje para ChatGPT' de cada receta de la tanda (hoja 'Por hacer'). Espera cada imagen.",
      "4) Al terminar la tanda, pega el MENSAJE FINAL para que ChatGPT te entregue el .zip (si no puede, descarga las imágenes).",
      "5) Mándame el .zip en el chat de Claude, o súbelo en GitHub a data/fotos/entrada/ y se importa solo.",
      "6) Revisamos la hoja de contacto de la tanda; las que no sirvan se rehacen. Marca 'Hecha' con una X.", "",
      "MENSAJE INICIAL (copiar y pegar):", INICIAL, "", "MENSAJE FINAL (copiar y pegar):", FINAL, "",
      "Si ChatGPT avisa que llegaste al límite de imágenes, para y sigue más tarde: ChatGPT Plus no publica un número fijo."]
    for k, t in enumerate(pasos, 1):
        c = ws.cell(k, 1, t); c.alignment = W
        if k == 1 or t.startswith("MENSAJE"): c.font = B
    ws.column_dimensions["A"].width = 110
    hecha = wb.create_sheet("Por hacer"); listas = wb.create_sheet("Listas")
    hecha.append(["Tanda", "N°", "Receta", "Categoría", "Hecha (X)", "Nota", "Mensaje para ChatGPT", "Archivo", "ID en la app"])
    listas.append(["N°", "Receta", "Categoría", "ID en la app", "Foto"])
    for c in [*hecha[1], *listas[1]]: c.font = B; c.fill = H
    k = 0
    for x in filas:
        nom = x["Receta"].strip(); r = rec.get(nom); num = int(x["ID PDF"])
        if r and lista(r): listas.append([num, nom, x["Categoría"], r["id"], "app/" + r["img"]]); continue
        k += 1; arch = archivo(num, nom)
        hecha.append([(k - 1) // TANDA + 1, num, nom, x["Categoría"], "", "", f"N° {num:04d} — nombre del archivo: {arch}\n\n{x['Prompt'].strip()}",
                      arch, r["id"] if r else "(no está en la app)"])
    for col, w in zip("ABCDEFGHI", [7, 7, 45, 18, 10, 25, 110, 45, 34]): hecha.column_dimensions[col].width = w
    for col, w in zip("ABCDE", [7, 50, 18, 40, 55]): listas.column_dimensions[col].width = w
    hecha.freeze_panes = "C2"; hecha.auto_filter.ref = f"A1:I{hecha.max_row}"
    wb.save(salida)
    print(f"por hacer {k} en {(k + TANDA - 1) // TANDA} tandas · listas {listas.max_row - 1}")

if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "prompts_fotos_recetas.xlsx")
