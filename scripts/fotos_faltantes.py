"""Lista exacta de las recetas que todavía no tienen foto propia, para generar solo esas (sin duplicar).

Lee el recetario dentro de app/Mi alimentacion v1.4.html y el CSV de prompts del propietario (N°, nombre original,
categoría, prompt). Escribe:
  data/fotos/faltantes.csv  — numero; id_app; receta; categoria; estado; archivo_jpg; prompt   (separador ;)
  data/fotos/FALTANTES.md   — resumen con conteos, tramos de N° y cómo entregar las fotos.
estado = "recuperar" si el N° es menor que el último N° de las entregas registradas en data/fotos/indices/ (columna
numero o nombre de lote "recetas_A_a_B"): ya se generó y no llegó (p. ej. el lote 820–859); "generar" si va después. archivo_jpg = nombre con el que la foto se
asocia sola a su receta (el ID sin el prefijo casa:/fit:/rec:).
Uso: python3 scripts/fotos_faltantes.py        (lo corre también scripts/importa_fotos.py después de importar)
"""
import csv, json, re, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent)); import datos_app  # noqa: E402  (7.ª ronda: datos en app/datos/incrustados.js)

RAIZ = Path(__file__).resolve().parent.parent
HTML = RAIZ / "app" / "Mi alimentacion v1.4.html"
PROMPTS = RAIZ / "data" / "fotos" / "recetas_prompts.csv"
SALIDA = RAIZ / "data" / "fotos" / "faltantes.csv"
SALIDA_PROMPTS = RAIZ / "data" / "fotos" / "faltantes_prompts.csv"   # lo mismo + el prompt de cada receta (más pesado)
INDICES = RAIZ / "data" / "fotos" / "indices"
RESUMEN = RAIZ / "data" / "fotos" / "FALTANTES.md"
MARCA = "window.__DATOS="
URL = "https://raw.githubusercontent.com/deph-boop/Plataforma-nutricional/main/data/fotos/faltantes.csv"

def tramos(nums):
    out = []
    for x in sorted(nums):
        if out and x == out[-1][1] + 1: out[-1][1] = x
        else: out.append([x, x])
    return out

def txt_tramos(ts): return ", ".join(f"{a}–{b}" if a != b else str(a) for a, b in ts)

def ultimo_entregado(carpeta=INDICES):
    """Mayor N° de receta en las entregas registradas (columna numero, o B en un lote "recetas_A_a_B.zip")."""
    tope = 0
    for f in sorted(Path(carpeta).glob("indice_*.csv")):
        with open(f, encoding="utf-8-sig", newline="") as fh:
            for row in csv.DictReader(fh):
                if (row.get("numero") or "").strip().isdigit(): tope = max(tope, int(row["numero"]))
                m = re.search(r"(\d+)_a_(\d+)", row.get("lote") or "")
                if m: tope = max(tope, int(m.group(2)))
    return tope

def calcula(html=HTML, prompts=PROMPTS, indices=INDICES):
    s = datos_app.archivo_datos(html).read_text(encoding="utf-8")
    i = s.index(MARCA) + len(MARCA); datos, _ = json.JSONDecoder().raw_decode(s, i)
    recetas = datos["recetario.json"]["recetas"]
    csv.field_size_limit(10**8)
    with open(prompts, encoding="utf-8-sig", newline="") as f:
        filas = [r for r in csv.DictReader(f, delimiter=";") if r.get("ID PDF", "").strip().isdigit()]
    por_nombre = {r["Receta"].strip(): r for r in filas}
    con = sin = 0; falt = []; con_num = set()
    for r in recetas:
        p = por_nombre.get(r["nombre"].strip())
        n = int(p["ID PDF"]) if p else None
        if str(r.get("img", "")).startswith("datos/fotos_propias/"):
            con += 1
            if n: con_num.add(n)
            continue
        falt.append({"numero": n, "id_app": r["id"], "receta": p["Receta"].strip() if p else r["nombre"].strip(),
                     "categoria": (p or {}).get("Categoría", "").strip(), "archivo_jpg": r["id"].split(":", 1)[-1] + ".jpg",
                     "prompt": (p or {}).get("Prompt", "").strip()})
    tope = ultimo_entregado(indices)   # hasta aquí ya se generaron y entregaron fotos: lo que falta antes es "recuperar"
    for x in falt: x["estado"] = "recuperar" if x["numero"] and x["numero"] < tope else "generar"
    falt.sort(key=lambda x: (x["numero"] is None, x["numero"] or 0, x["id_app"]))
    return {"total": len(recetas), "con_foto": con, "faltantes": falt, "tope": tope}

def main():
    r = calcula(); falt = r["faltantes"]
    SALIDA.parent.mkdir(parents=True, exist_ok=True)
    campos = ["numero", "id_app", "receta", "categoria", "estado", "archivo_jpg"]
    with open(SALIDA, "w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=campos, delimiter=";", extrasaction="ignore"); w.writeheader(); w.writerows(falt)
    with open(SALIDA_PROMPTS, "w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=campos + ["prompt"], delimiter=";"); w.writeheader(); w.writerows(falt)
    rec = [x["numero"] for x in falt if x["estado"] == "recuperar"]
    gen = [x["numero"] for x in falt if x["estado"] == "generar" and x["numero"]]
    sin_num = [x for x in falt if not x["numero"]]
    md = f"""# Fotos que faltan

Generado por `scripts/fotos_faltantes.py` desde la app (no editar a mano). Se actualiza solo cada vez que se importan fotos.
- Lista (N°, ID, nombre original, categoría, estado, archivo): [faltantes.csv](faltantes.csv) — enlace directo: {URL}
- La misma lista con el prompt de cada receta: [faltantes_prompts.csv](faltantes_prompts.csv)

| | Recetas |
|---|---|
| Total del recetario | {r["total"]} |
| Con foto propia en la app | {r["con_foto"]} |
| **Faltan** | **{len(falt)}** |
| — por recuperar (N° antes del último entregado, {r["tope"]}: ya generadas, no llegaron) | {len(rec)} · N° {txt_tramos(tramos(rec)) or "—"} |
| — por generar | {len(gen)} · N° {txt_tramos(tramos(gen)) or "—"} |
{f"| — sin N° en el CSV de prompts | {len(sin_num)} |" + chr(10) if sin_num else ""}
## Cómo entregar las fotos
- Una foto por receta de esta lista; **solo estas** (las demás ya están en la app).
- Nombre del archivo = columna `archivo_jpg` (así se asocia sola a su receta). JPG.
- Formato 5:4 horizontal. Tamaño recomendado **1250 × 1000 px** (mínimo 1000 × 800): la app las guarda a 1000 × 800.
- En el zip, un `inventario_maestro.csv` con `lote,archivo,sha256` (como el del 2026-12-21).
- Si una receta de la lista ya tiene foto generada en ChatGPT, se recupera esa (estado `recuperar`) en vez de generar otra.
"""
    RESUMEN.write_text(md, encoding="utf-8")
    print(json.dumps({"total": r["total"], "con_foto": r["con_foto"], "faltan": len(falt), "recuperar": len(rec), "generar": len(gen),
                      "sin_numero": len(sin_num), "tramos_recuperar": txt_tramos(tramos(rec)), "tramos_generar": txt_tramos(tramos(gen))}, ensure_ascii=False))

if __name__ == "__main__":
    main()
