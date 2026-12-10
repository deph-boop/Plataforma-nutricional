#!/usr/bin/env python3
"""Suma los productos leídos de Unimarc y Alvi (data/supermercados/smu/*.jsonl, scripts/lector_smu.py) a
app/datos/supermercados.json, para que la app los muestre junto a Jumbo y Santa Isabel (vista Supermercado y
"precio en la otra tienda" por código de barras). Reemplaza solo las filas de esas tiendas.

Uso: python3 scripts/agrega_smu_app.py app/datos/supermercados.json data/supermercados/smu
- Tamaño: se lee del nombre (misma función que Jumbo/Santa Isabel); si no se puede, queda vacío.
- Precio por kilo/litro: el que informa Unimarc ("$2.990 x Kg"); Alvi no lo informa (queda vacío y la app lo calcula
  del tamaño si lo hay).
- Sin precio → el producto no se agrega (precio desconocido nunca es 0).
"""
import datetime
import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from import_supermercado import tamano  # noqa: E402

TIENDAS = {"unimarc": ("Unimarc", "https://www.unimarc.cl"), "alvi": ("Alvi", "https://www.alvi.cl")}
MEDIDA = {"kg": "kg", "kilo": "kg", "g": "kg", "l": "l", "lt": "l", "litro": "l", "ml": "l", "un": "un", "unidad": "un"}


def run(app_json, carpeta):
    d = json.loads(pathlib.Path(app_json).read_text(encoding="utf-8"))
    if "escalones" not in d["campos"]:            # precios por cantidad (Alvi): [[desde, precio c/u], ...]
        d["campos"].append("escalones")
        d["p"] = [r + [None] for r in d["p"]]
    k = {c: i for i, c in enumerate(d["campos"])}
    cats = d["cats"]
    idx = {c: i for i, c in enumerate(cats)}
    leidas = {}
    for archivo, (tienda, base) in TIENDAS.items():
        f = pathlib.Path(carpeta) / f"{archivo}.jsonl"
        if f.exists():
            leidas[tienda] = (base, [json.loads(x) for x in f.read_text(encoding="utf-8").splitlines() if x.strip()])
    if not leidas:
        print("No hay lecturas de Unimarc ni Alvi.")
        return 0
    d["p"] = [r for r in d["p"] if r[k["tienda"]] not in leidas]
    # Enlace a alimentos y etiqueta: si el mismo código de barras (EAN) está en Jumbo o Santa Isabel ya enlazado,
    # se copia ese enlace (es el mismo producto). Sin EAN en común, queda sin enlazar (no se adivina por nombre).
    por_ean = {}
    for r in d["p"]:
        e = r[k["ean"]] if "ean" in k else None
        if e and (r[k["alimento"]] or (r[k["etiqueta"]] if "etiqueta" in k else None)) and e not in por_ean:
            por_ean[e] = r
    agregados = {}
    for tienda, (base, filas) in leidas.items():
        fechas = [x.get("fecha") for x in filas if x.get("fecha")]
        d["tiendas"][tienda] = {"base": base, "fecha": max(fechas) if fechas else None}
        n = 0
        for x in filas:
            if not x.get("precio") or not x.get("nombre") or not x.get("ruta"):
                continue
            cat = (x.get("categoria") or "otros").split("/")[-1]
            if cat not in idx:
                idx[cat] = len(cats); cats.append(cat)
            qty, unit = tamano(x["nombre"])
            r = [None] * len(d["campos"])
            vals = {"tienda": tienda, "ruta": x["ruta"], "nombre": x["nombre"], "marca": x.get("marca") or "",
                    "cat": idx[cat], "precio": x["precio"], "precio_normal": x.get("precio_normal"),
                    "precio_tarjeta": None, "tamano": round(qty, 1) if qty is not None else None, "unidad": unit,
                    "disponible": 1, "precio_medida": x.get("precio_medida"),
                    "medida": MEDIDA.get((x.get("medida") or "").lower()) if x.get("precio_medida") else None,
                    "alimento": None, "enlace": None, "ean": x.get("ean") or None, "etiqueta": None,
                    "escalones": [e for e in (x.get("escalones") or []) if e[0] > 1] or None}
            igual = por_ean.get(vals["ean"]) if vals["ean"] else None
            if igual is not None:
                for c in ("alimento", "enlace", "etiqueta"):
                    if c in k:
                        vals[c] = igual[k[c]]
            for c, v in vals.items():
                if c in k:
                    r[k[c]] = v
            d["p"].append(r); n += 1
        agregados[tienda] = n
    d["generado"] = datetime.date.today().isoformat()
    d["version"] = "super-web-" + max((t["fecha"] or "") for t in d["tiendas"].values())
    pathlib.Path(app_json).write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    enl = sum(1 for r in d["p"] if r[k["tienda"]] in leidas and r[k["alimento"]])
    print(f"Agregados a {app_json}: {agregados}; enlazados a un alimento por código de barras: {enl}")
    return sum(agregados.values())


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    run(*sys.argv[1:])
