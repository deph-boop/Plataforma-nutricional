#!/usr/bin/env python3
"""Tabla nutricional POR PORCIÓN de las recetas incluidas en la app (calculada desde el catálogo, no escrita a mano).

Uso: python3 scripts/tabla_nutricional_recetas.py "app/Mi alimentacion v1.4.html" data/recetas/tabla_nutricional_recetas.csv [--solo-fitness]

- Suma, para cada ingrediente, (gramos / 100) × valor por 100 g del alimento en el catálogo embebido (USDA FDC, INTA, Open Food Facts).
- Si un ingrediente no tiene un nutriente en el catálogo, ese total queda VACÍO (dato desconocido), nunca 0.
- Divide por el número de porciones de la receta. Separador ";" y coma decimal (Excel/Sheets en Chile).
- Igual que en la app, es una estimación: no considera pérdidas por cocción ni el agua que se evapora.
"""
import csv
import json
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent)); import datos_app  # noqa: E402  (7.ª ronda: datos en app/datos/incrustados.js)

MARCA = "window.__DATOS="
CAMPOS = [("k", "kcal"), ("p", "proteina_g"), ("h", "carbohidratos_g"), ("g", "grasa_g"), ("fi", "fibra_g"), ("s", "sodio_mg")]
MOMENTO = {"desayuno": "Desayuno", "almuerzo": "Almuerzo", "cena": "Cena", "colacion": "Colación", "postentreno": "Después de entrenar"}


def main(html, salida, solo_fitness):
    s = datos_app.archivo_datos(html).read_text(encoding="utf-8")
    i = s.index(MARCA) + len(MARCA)
    datos, _ = json.JSONDecoder().raw_decode(s, i)
    lista = datos.get("catalogo.json") or json.loads((Path(html).resolve().parent / "datos" / "catalogo.json").read_text(encoding="utf-8"))
    cat = {x["i"]: x for x in lista}   # desde el 2026-12-14 el catálogo va en app/datos/catalogo.json (§66)
    filas, incompletas = [], 0
    for r in datos["recetario.json"]["recetas"]:
        if solo_fitness and not r["id"].startswith(("casa:fit-", "casa:fit2-")):
            continue
        tot = {}
        for campo, _ in CAMPOS:
            vals = [cat[x["ref"]].get(campo) for x in r["ing"]]
            tot[campo] = None if any(v is None for v in vals) else \
                sum(cat[x["ref"]][campo] * x["g"] / 100 for x in r["ing"]) / r["porciones"]
        if any(v is None for v in tot.values()):
            incompletas += 1
        kcal, prot = tot["k"], tot["p"]
        pct_prot = round(prot * 4 / kcal * 100) if kcal and prot is not None else None
        filas.append([r["nombre"], MOMENTO.get(r["momento"], r["momento"]), r["porciones"]]
                     + [None if tot[c] is None else (round(tot[c]) if c in ("k", "s") else round(tot[c], 1)) for c, _ in CAMPOS]
                     + [pct_prot, "sí" if r["id"].startswith(("casa:fit-", "casa:fit2-")) else "", "propuesta pendiente de revisión" if not r.get("revisada", True) else ""])
    filas.sort(key=lambda f: (f[1], f[0]))
    with open(salida, "w", encoding="utf-8-sig", newline="") as fh:
        w = csv.writer(fh, delimiter=";")
        w.writerow(["receta", "momento", "porciones"] + [n for _, n in CAMPOS] + ["pct_kcal_de_proteina", "fitness", "estado"])
        for f in filas:
            w.writerow(["" if v is None else (str(v).replace(".", ",") if isinstance(v, float) else v) for v in f])
    print(f"{len(filas)} recetas · {incompletas} con algún nutriente desconocido (celda vacía) → {salida}")
    if filas:
        fk = [f for f in filas if f[3] is not None and f[4] is not None]
        print("proteína por porción: mín", min(f[4] for f in fk), "g · máx", max(f[4] for f in fk), "g")
        print("kcal por porción: mín", min(f[3] for f in fk), "· máx", max(f[3] for f in fk))


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if len(args) != 2:
        sys.exit(__doc__)
    main(args[0], args[1], "--solo-fitness" in sys.argv)
