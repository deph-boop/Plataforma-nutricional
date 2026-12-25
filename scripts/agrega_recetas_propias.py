#!/usr/bin/env python3
"""Agrega las recetas propias (data/recetas/propias.py) al recetario incluido en la app.

Fuentes: data/recetas/propias.py, propias2.py, propias3.py, propias4.py … propias7.py fitness.py y fitness2.py (recetas fitness armadas por combinación) ensaladas.py (acompañamiento del almuerzo, §49) y postres.py (postre opcional).
Uso: python3 scripts/agrega_recetas_propias.py "app/Mi alimentacion v1.4.html"

- Cada ingrediente se traduce con data/recetas/ingredientes.json (clave -> id del catálogo) y se verifica
  que el alimento exista en el catálogo con kcal. Si falta alguno, el script se detiene sin escribir nada.
- Las recetas quedan con origen "propuesta-ia" y revisada=false (MASTER_SPEC §16): la app las marca
  "Propuesta, pendiente de revisión".
- Es idempotente: reemplaza las recetas "casa:*" de una ejecución anterior y deja intactas las demás.
- No escribe valores nutricionales: la app los calcula desde el catálogo.
"""
import json
import pathlib
import re
import sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent)); import datos_app  # noqa: E402  (7.ª ronda)

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "data" / "recetas"))
from propias import R as R1  # noqa: E402
from propias2 import R as R2  # noqa: E402
from propias3 import R as R3  # noqa: E402
from propias4 import R as R4  # noqa: E402
from propias5 import R as R5  # noqa: E402
from propias6 import R as R6  # noqa: E402
from propias7 import R as R7  # noqa: E402
from fitness import R as R8  # noqa: E402
from fitness2 import R as R9  # noqa: E402
from ensaladas import R as R10  # noqa: E402
from postres import R as R11  # noqa: E402

R = R1 + R2 + R3 + R4 + R5 + R6 + R7 + R8 + R9 + R10 + R11

MOMENTOS = {"desayuno", "almuerzo", "cena", "colacion", "postentreno", "ensalada", "postre"}
MARCA = "window.__DATOS="


def construye(ingredientes, catalogo):
    vistos, salida, errores = set(), [], []
    for (rid, nombre, momento, porciones, prep, coc, cocina, ing, pasos, nota) in R:
        if rid in vistos:
            errores.append(f"id repetido: {rid}")
        vistos.add(rid)
        if momento not in MOMENTOS:
            errores.append(f"{rid}: momento {momento}")
        lista = []
        for parte in ing.split(","):
            clave, g = (x.strip() for x in parte.split(":"))
            ref = ingredientes.get(clave)
            if not ref or ref not in catalogo:
                errores.append(f"{rid}: ingrediente {clave} sin alimento en el catálogo")
                continue
            if catalogo[ref].get("k") is None:
                errores.append(f"{rid}: {clave} ({ref}) sin kcal")
            lista.append({"ref": ref, "g": float(g) if "." in g else int(g)})
        if not pasos:
            errores.append(f"{rid}: sin pasos")
        salida.append({"id": "casa:" + rid, "momento": momento, "nombre": nombre, "porciones": porciones,
                       "minPrep": prep, "minCoc": coc, "nota": nota, "ing": lista, "pasos": pasos,
                       "cocina": cocina, "origen": "propuesta-ia", "revisada": False})
    return salida, errores


def main(html_path):
    html = pathlib.Path(html_path)
    p = datos_app.archivo_datos(html)          # 7.ª ronda: app/datos/incrustados.js (o el HTML antiguo de una pieza)
    s = p.read_text(encoding="utf-8")
    i = s.index(MARCA) + len(MARCA)
    datos, fin = json.JSONDecoder().raw_decode(s, i)
    cat = datos.get("catalogo.json") or json.loads((html.resolve().parent / "datos" / "catalogo.json").read_text(encoding="utf-8"))
    catalogo = {x["i"]: x for x in cat}   # desde el 2026-12-14 el catálogo va en app/datos/catalogo.json (§66)
    ingredientes = json.loads((ROOT / "data" / "recetas" / "ingredientes.json").read_text(encoding="utf-8"))
    nuevas, errores = construye(ingredientes, catalogo)
    rc = datos["recetario.json"]
    previas = [r for r in rc["recetas"] if not r["id"].startswith("casa:")]
    nombres = {re.sub(r"\W+", " ", r["nombre"].lower()).strip() for r in previas}
    for r in nuevas:
        k = re.sub(r"\W+", " ", r["nombre"].lower()).strip()
        if k in nombres:
            errores.append(f"nombre ya existe en el recetario: {r['nombre']}")
        nombres.add(k)
    if errores:
        print("\n".join(errores))
        sys.exit(1)
    # conserva las fotos propias del propietario (app/datos/fotos_propias/, 2026-12-10) al regenerar las recetas
    fotos = {r["id"]: (r["img"], r.get("credito")) for r in rc["recetas"]
             if r["id"].startswith("casa:") and str(r.get("img", "")).startswith("datos/fotos_propias/")}
    for r in nuevas:
        if r["id"] in fotos: r["img"], r["credito"] = fotos[r["id"]]
    rc["recetas"] = previas + nuevas
    rc["version"] = "4.1"
    rc["propias"] = {"cantidad": len(nuevas), "estado": "propuesta pendiente de revisión",
                     "nota": "Recetas originales redactadas con ayuda de IA; sin fotos."}
    nuevo = json.dumps(datos, ensure_ascii=False, separators=(",", ":"))
    p.write_text(s[:i] + nuevo + s[fin:], encoding="utf-8")
    if p != html: datos_app.sella(html)        # HTML y datos quedan con la misma huella
    from collections import Counter
    print(f"recetario {rc['version']}: {len(previas)} anteriores + {len(nuevas)} propias = {len(rc['recetas'])}")
    print(dict(Counter(r["momento"] for r in nuevas)))


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else str(ROOT / "app" / "Mi alimentacion v1.4.html"))
