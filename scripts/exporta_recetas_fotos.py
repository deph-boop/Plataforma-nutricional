"""Lista de recetas para las fotos diarias (worker/fotos_reales.js): app/datos/recetas_fotos.json.

Deja id, nombre, momento e ingredientes principales (para el texto de la imagen). Primero las recetas sin foto;
al final las que ya traen una (para poder reemplazar las que no se ven bien), salvo las 3 de referencia.
Uso: python3 scripts/exporta_recetas_fotos.py
"""
import csv, json, re, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent)); import datos_app  # noqa: E402  (7.ª ronda: datos en app/datos/incrustados.js)

RAIZ = Path(__file__).resolve().parent.parent
HTML = RAIZ / "app" / "Mi alimentacion v1.4.html"
SALIDA = RAIZ / "app" / "datos" / "recetas_fotos.json"
DETALLE = RAIZ / "app" / "datos" / "recetas_detalle"   # bloques de 100 recetas con ingredientes completos y pasos (ficha visual)
BLOQUE = 100
CATALOGO = RAIZ / "app" / "datos" / "catalogo.json"
PROMPTS = RAIZ / "data" / "fotos" / "recetas_prompts.csv"   # prompts del propietario (hechos con ChatGPT, 2026-12-10), por nombre de receta

def prompts_propietario():
    if not PROMPTS.exists(): return {}
    csv.field_size_limit(10**8)
    with PROMPTS.open(encoding="utf-8-sig", newline="") as f:
        return {row["Receta"].strip(): row["Prompt"].strip() for row in csv.DictReader(f, delimiter=";") if row.get("Prompt")}

def recetas(html):
    dec = json.JSONDecoder(); vistos = {}
    for m in re.finditer(r'\{"id":"', html):
        try: o, _ = dec.raw_decode(html, m.start())
        except ValueError: continue
        if isinstance(o, dict) and o.get("nombre") and isinstance(o.get("ing"), list) and o["id"] not in vistos:
            vistos[o["id"]] = o
    return list(vistos.values())

# 2026-12-10: el propietario pidió dejar solo SUS fotos; ya no hay fotos de referencia que se excluyan
REFERENCIAS = ()
NO_SE_VE = re.compile(r"^(sal|aceite|agua|especias|pimienta|oregano|comino|vinagre|caldo)", re.I)

def main():
    html = HTML.read_text(encoding="utf-8")
    if datos_app.archivo_datos(HTML) != HTML: html += "\n" + datos_app.archivo_datos(HTML).read_text(encoding="utf-8")
    cat = {m.group(1): m.group(2) for m in re.finditer(r'\{"i":"([^"]+)","n":"([^"]+)"', html)}
    if CATALOGO.exists():   # desde 2026-12-14 (§66) el catálogo ya no va dentro del HTML: app/datos/catalogo.json
        cat.update({x["i"]: x["n"] for x in json.loads(CATALOGO.read_text(encoding="utf-8")) if x.get("i") and x.get("n")})
    alims = {m.group(1): m.group(2) for m in re.finditer(r'\{"id":"([^"]+)","nombre":"([^"]+)","cat"', html)}
    rs = recetas(html)
    def ings(r):
        xs = []
        for i in r.get("ing", []):
            nom = cat.get(i.get("ref")) or alims.get(i.get("alim")) or ""
            nom = nom.split(",")[0].strip()
            if nom and not NO_SE_VE.match(nom): xs.append((float(i.get("g") or 0), nom))
        vistos, out = set(), []
        for g, nom in sorted(xs, reverse=True):
            if nom.lower() not in vistos: vistos.add(nom.lower()); out.append(nom)
        return out[:5]
    con = lambda r: bool(r.get("foto") or r.get("img"))
    lista = [{"id": r["id"], "nombre": r["nombre"], "momento": r.get("momento"), "ing": ings(r), **({"tieneFoto": True} if con(r) else {})}
             for r in rs if not any(k in r["id"] for k in REFERENCIAS)]
    lista.sort(key=lambda r: (bool(r.get("tieneFoto")), r["id"].startswith("casa:fit"), r["id"]))
    # detalle para la ficha visual: nombre del catálogo y gramos de TODA la receta (la ficha divide por porciones)
    por_id = {r["id"]: r for r in rs}
    pp = prompts_propietario(); con_prompt = 0
    DETALLE.mkdir(parents=True, exist_ok=True)
    for f in DETALLE.glob("*.json"): f.unlink()
    for k in range(0, len(lista), BLOQUE):
        bloque = {}
        for x in lista[k:k + BLOQUE]:
            r = por_id[x["id"]]; x["b"] = k // BLOQUE
            bloque[r["id"]] = {"porciones": r.get("porciones"), "pasos": r.get("pasos", []),
                "ing": [{"n": cat.get(i.get("ref")) or alims.get(i.get("alim")) or "?", "g": i.get("g")} for i in r.get("ing", [])]}
            if r["nombre"] in pp: bloque[r["id"]]["prompt"] = pp[r["nombre"]]; con_prompt += 1
        (DETALLE / f"{k // BLOQUE:02d}.json").write_text(json.dumps(bloque, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    SALIDA.write_text(json.dumps({"recetas": lista}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    sin_ing = sum(1 for r in lista if not r["ing"])
    print(f"{len(rs)} recetas · {len(lista)} en la lista ({sum(1 for r in lista if r.get('tieneFoto'))} ya con foto, al final) · "
          f"{sin_ing} sin ingredientes reconocidos · {con_prompt} con prompt del propietario (de {len(pp)} en el CSV) · {SALIDA.stat().st_size // 1024} KB")

if __name__ == "__main__":
    sys.exit(main())
