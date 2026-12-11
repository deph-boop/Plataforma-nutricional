"""Genera docs/A_MANO.md: prompt maestro, prompt de imágenes y resumen del Excel de recetas.

Todo sale de los archivos del repositorio (nada se escribe a mano):
  - docs/MASTER_SPEC.md          → prompt maestro (índice de secciones)
  - data/fotos/recetas_prompts.csv → Excel de recetas con un prompt por receta
Uso: python3 scripts/a_mano.py
"""
import collections, csv, pathlib, re

RAIZ = pathlib.Path(__file__).resolve().parent.parent
SPEC = RAIZ / "docs" / "MASTER_SPEC.md"
CSV = RAIZ / "data" / "fotos" / "recetas_prompts.csv"
SALIDA = RAIZ / "docs" / "A_MANO.md"

MARCA_ORIENT = "Orientación de presentación (subordinada a la receta): "
MARCA_ESTILO = "Fotografía gastronómica"
MARCA_REGLAS = "Interpreta las instrucciones"
MARCA_PREP = "Preparación original para el total de porciones: "


def partes(prompt):
    """Separa un prompt en: inicio (datos de la receta), reglas fijas, orientación y estilo fijo."""
    i_reg = prompt.index(MARCA_REGLAS)
    i_ori = prompt.index(MARCA_ORIENT)
    i_est = prompt.index(MARCA_ESTILO)
    return (prompt[:i_reg].strip(), prompt[i_reg:i_ori].strip(),
            prompt[i_ori + len(MARCA_ORIENT):i_est].strip(), prompt[i_est:].strip())


def plantilla_inicio(fila):
    """Reemplaza los datos de una receta por marcadores {…} para mostrar la plantilla."""
    ini = partes(fila["Prompt"])[0]
    reemplazos = [
        (fila["Receta"], "{RECETA}"), (fila["Categoría"], "{CATEGORÍA}"),
        (f"rinde {fila['Porciones originales']} porciones", "rinde {PORCIONES} porciones"),
        (fila["Ingredientes por porción (g)"], "{INGREDIENTES POR PORCIÓN}"),
        (fila["Preparación original"], "{PREPARACIÓN ORIGINAL}"),
    ]
    for viejo, nuevo in reemplazos:
        ini = ini.replace(viejo, nuevo, 1)
    return ini


def main():
    filas = list(csv.DictReader(CSV.open(encoding="utf-8-sig"), delimiter=";"))
    spec = SPEC.read_text(encoding="utf-8")
    secciones = re.findall(r"^## (\d+\..*)$", spec, re.M)

    reglas = collections.Counter(partes(f["Prompt"])[1] for f in filas)
    estilos = collections.Counter(partes(f["Prompt"])[3] for f in filas)
    orient = collections.defaultdict(lambda: {"n": 0, "cat": collections.Counter(), "ej": None})
    for f in filas:
        o = orient[partes(f["Prompt"])[2]]
        o["n"] += 1; o["cat"][f["Categoría"]] += 1; o["ej"] = o["ej"] or f["Receta"]
    cats = collections.Counter(f["Categoría"] for f in filas)
    sin_revisar = collections.Counter(f["Propuesta sin revisar"] for f in filas)
    largo = [len(f["Prompt"]) for f in filas]
    ejemplo = next(f for f in filas if f["Receta"].startswith("Avena caliente con cacao"))

    L = []
    L += ["# A mano: prompt maestro, prompt de imágenes y Excel de recetas", "",
          "> Generado por `python3 scripts/a_mano.py`. No editar a mano: si cambian los originales, volver a correr el script.",
          "> Originales: `docs/MASTER_SPEC.md` (prompt maestro) y `data/fotos/recetas_prompts.csv` (Excel de recetas con prompts).", ""]

    L += ["## 1. Prompt maestro", "",
          f"- Archivo completo: **`docs/MASTER_SPEC.md`** ({len(spec.splitlines())} líneas, {len(secciones)} secciones).",
          "- Ahí está el texto íntegro para copiar y pegar. Nota: el original que pegaste llegó cortado al final de la §47;",
          "  las secciones 48 a 56 se agregaron después con tus pedidos.", "", "Secciones:", ""]
    L += [f"- {s}" for s in secciones]
    L += [""]

    L += ["## 2. Prompt para imágenes (plantilla)", "",
          f"Los {len(filas)} prompts del Excel siguen la misma plantilla. Se arma con 4 bloques: datos de la receta,",
          f"reglas fijas ({len(reglas)} versión), orientación según tipo de plato ({len(orient)} variantes) y estilo fijo ({len(estilos)} versión).",
          "Reemplaza lo que va entre {llaves} y elige la orientación del tipo de plato.", "",
          "```text", plantilla_inicio(ejemplo), reglas.most_common(1)[0][0],
          "Orientación de presentación (subordinada a la receta): {ORIENTACIÓN SEGÚN TIPO DE PLATO}",
          estilos.most_common(1)[0][0], "```", "",
          "### Orientación según tipo de plato", "",
          "| # | Recetas | Categorías más comunes | Ejemplo | Texto de la orientación |", "|---|---|---|---|---|"]
    for n, (texto, o) in enumerate(sorted(orient.items(), key=lambda kv: -kv[1]["n"]), 1):
        top = ", ".join(f"{c} {v}" for c, v in o["cat"].most_common(3))
        L.append(f"| {n} | {o['n']} | {top} | {o['ej']} | {texto} |")
    L += ["", "### Ejemplo completo (tal como está en el Excel)", "",
          f"Receta: **{ejemplo['Receta']}**", "", "```text", ejemplo["Prompt"], "```", ""]

    L += ["## 3. Resumen del Excel de recetas", "",
          f"- Archivo: **`data/fotos/recetas_prompts.csv`** (se abre en Excel; separador `;`, UTF-8).",
          f"- Recetas: **{len(filas)}** · con prompt: {sum(1 for f in filas if f['Prompt'].strip())}"
          f" · con nombre de archivo de foto: {sum(1 for f in filas if f['Archivo foto'].strip())}.",
          f"- Columna \"Propuesta sin revisar\": Sí = {sin_revisar.get('Sí', 0)} · No = {sin_revisar.get('No', 0)}.",
          f"- Largo de los prompts: mínimo {min(largo)}, promedio {sum(largo)//len(largo)}, máximo {max(largo)} caracteres.", "",
          "| Categoría | Recetas |", "|---|---|"]
    L += [f"| {c} | {v} |" for c, v in cats.most_common()]
    L += [f"| **Total** | **{len(filas)}** |", "", "Columnas:", ""]
    L += [f"- {c}" for c in filas[0].keys()]
    L += ["", "Muestra (primeras 5 filas):", "",
          "| ID | Receta | Categoría | Porciones | Ingredientes por porción |", "|---|---|---|---|---|"]
    for f in filas[:5]:
        L.append(f"| {f['ID PDF']} | {f['Receta']} | {f['Categoría']} | {f['Porciones originales']} | {f['Ingredientes por porción (g)']} |")
    L += ["", "Dónde se usa: la app copia cada prompt a `app/datos/recetas_detalle/` y la IA de fotos lo usa tal cual",
          "(MASTER_SPEC §53.5 y §56). En `/fotos-revisar.html` está el botón \"Copiar prompt\" para usarlo en ChatGPT.", ""]

    SALIDA.write_text("\n".join(L), encoding="utf-8")
    print(f"OK {SALIDA.relative_to(RAIZ)}: {len(filas)} recetas, {len(secciones)} secciones, {len(orient)} orientaciones")


if __name__ == "__main__":
    main()
