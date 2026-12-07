#!/usr/bin/env python3
"""Bebidas y "trucos" de saciedad baratos (MASTER_SPEC §50): jugos en polvo, bebidas zero/light, aguas y gelatina sin
azúcar, con su precio por litro, por lata de 350 ml o por porción, desde los datos de supermercados del proyecto.

Uso: python3 scripts/bebidas_saciedad.py app/datos/supermercados.json data/supermercados/fichas.jsonl data/analisis/bebidas_saciedad.csv

- Precio: el precio web vigente de la lectura (Jumbo / Santa Isabel, sin tienda elegida; ver docs/SOURCES.md).
  Si hay precio con tarjeta se informa aparte, no se usa para ordenar.
- Volumen: se lee del NOMBRE del producto ("Pack 6 un. … Lata 350 cc", "3 L"); si no se puede leer, queda vacío
  (no se adivina). Calorías y porciones: de la etiqueta del producto (fichas.jsonl).
- Jugo en polvo y gelatina: precio por porción según la etiqueta ("porciones por envase"). La etiqueta no dice
  cuántos ml es cada porción, así que no se calcula precio por litro.
- Solo se listan bebidas con ≤ 5 kcal por 100 ml (zero / light / agua) y polvos con ≤ 10 kcal por porción.
"""
import csv
import json
import pathlib
import re
import sys

GRUPOS = {
    "bebida zero o light": {"Bebidas Gaseosas Zero", "Bebidas Gaseosas Light", "Bebidas Gaseosas", "Aguas Tónicas",
                            "Bebidas Retornables", "Té Helados", "Bebidas Isotónicas"},
    "agua": {"Aguas Minerales sin Gas", "Aguas Minerales con Gas", "Aguas Purificadas", "Aguas Saborizadas"},
    "jugo en polvo": {"Jugos en Polvo"},
    "gelatina sin azúcar": {"Gelatinas", "Jaleas", "Jalea"},
}
POR_VOLUMEN = {"bebida zero o light", "agua"}


def kcal_de(ficha):
    for k, v in (ficha.get("nut") or {}).items():
        if k.lower().startswith("energía") and "kcal" in k.lower():
            return v
    return None


def ml_de(nombre):
    """ml totales leídos del nombre: cantidad de unidades × tamaño de cada una. None si no se puede leer."""
    t = nombre.lower().replace(",", ".")
    tam = re.findall(r"(\d+(?:\.\d+)?)\s*(l|lt|lts|litro|litros|cc|ml)\b", t)
    if not tam:
        return None, None
    v, u = tam[-1]
    ml = float(v) * (1000 if u.startswith("l") else 1)
    m = re.search(r"pack\s*(\d+)|(\d+)\s*un\b|x\s*(\d+)\b", t)
    k = int(next(g for g in m.groups() if g)) if m else 1
    if "+" in t and not m:          # "Coca-Cola Zero 3 L + Fanta 3 L": dos botellas
        k = len(tam)
    return ml * k, ml


def main(sup, fichas, salida):
    d = json.load(open(sup, encoding="utf-8"))
    prods = [dict(zip(d["campos"], r)) for r in d["p"]]
    fx = {}
    for linea in open(fichas, encoding="utf-8"):
        f = json.loads(linea)
        fx[f["ruta"]] = f
    filas = []
    for p in prods:
        f = fx.get(p["ruta"])
        if not f or not p.get("precio") or p.get("disponible") == 0:
            continue
        grupo = next((g for g, tipos in GRUPOS.items() if f.get("tipo") in tipos), None)
        if not grupo:
            continue
        kcal = kcal_de(f)  # [por 100 g/ml, por porción]
        if not kcal or kcal[0] is None:
            continue
        precio = p["precio"]
        fila = {"grupo": grupo, "tienda": p["tienda"], "producto": p["nombre"], "precio": precio,
                "precio_tarjeta": p.get("precio_tarjeta") or "", "kcal_100": kcal[0], "kcal_porcion": kcal[1],
                "porciones": f.get("porciones"), "ml_total": None, "precio_litro": None, "precio_350ml": None,
                "precio_porcion": None, "lata": "", "enlace": p.get("enlace") or ""}
        if grupo in POR_VOLUMEN:
            if kcal[0] > 5:
                continue
            ml, ml_u = ml_de(p["nombre"])
            if not ml:
                continue
            fila.update(ml_total=round(ml), precio_litro=round(precio / ml * 1000),
                        precio_350ml=round(precio / ml * 350), lata="sí" if "lata" in p["nombre"].lower() else "")
            if fila["lata"]:
                fila["precio_por_lata"] = round(precio / (ml / ml_u))
        else:
            if kcal[1] is None or kcal[1] > 10 or not f.get("porciones"):
                continue
            fila["precio_porcion"] = round(precio / f["porciones"])
        filas.append(fila)
    clave = lambda x: (x["grupo"], x["precio_litro"] if x["precio_litro"] is not None else x["precio_porcion"])
    filas.sort(key=clave)
    pathlib.Path(salida).parent.mkdir(parents=True, exist_ok=True)
    campos = ["grupo", "tienda", "producto", "precio", "precio_tarjeta", "kcal_100", "kcal_porcion", "porciones",
              "ml_total", "precio_litro", "precio_350ml", "lata", "precio_por_lata", "precio_porcion", "enlace"]
    with open(salida, "w", encoding="utf-8-sig", newline="") as fh:
        w = csv.DictWriter(fh, campos, delimiter=";", extrasaction="ignore")
        w.writeheader()
        for f in filas:
            w.writerow({k: ("" if f.get(k) is None else str(f.get(k)).replace(".", ",") if isinstance(f.get(k), float) else f.get(k, ""))
                        for k in campos})
    print(f"{len(filas)} productos → {salida} (precios del {d.get('generado')})")
    for g in GRUPOS:
        xs = [f for f in filas if f["grupo"] == g]
        print(f"\n## {g}: {len(xs)}")
        for f in xs[:6]:
            extra = (f"${f['precio_litro']}/L · ${f['precio_350ml']} por 350 ml" if f["precio_litro"] is not None
                     else f"${f['precio_porcion']} por porción ({f['porciones']:g} porciones, {f['kcal_porcion']} kcal c/u)")
            print(f"  {f['tienda'][:5]} ${f['precio']} {f['producto'][:55]} → {extra}")
        latas = sorted((f for f in xs if f.get("precio_por_lata")), key=lambda f: f["precio_por_lata"])
        if latas:
            print("  latas más baratas:", "; ".join(f"{f['producto'][:40]} ${f['precio_por_lata']}/lata" for f in latas[:4]))


if __name__ == "__main__":
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    main(*sys.argv[1:])
