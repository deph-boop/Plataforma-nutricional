#!/usr/bin/env python3
"""Historial de precios de supermercados (MASTER_SPEC §50.4, tarea 4.25).

Uso: python3 scripts/historial_precios.py PREVIO.json NUEVO.json data/supermercados/historial

Escribe un archivo por mes (historial/AAAA-MM.csv) para que ningún archivo crezca demasiado.

Compara la lectura anterior de app/datos/supermercados.json con la nueva y agrega al CSV una fila por cada
producto cuyo precio cambió, que es nuevo o que dejó de aparecer. Así el historial crece poco (solo cambios) y
permite ver la evolución de cualquier producto: el precio de un día es la última fila anterior o igual a ese día.

- Clave del producto: tienda + ruta (la dirección del producto en el sitio).
- Precio desconocido = vacío (nunca 0). "evento": inicial / nuevo / cambio / retirado.
- La primera vez (carpeta sin archivos) se guarda la foto completa como "inicial"; después solo cambios.
"""
import csv
import json
import pathlib
import sys

CAMPOS = ["fecha", "tienda", "ruta", "ean", "precio", "precio_normal", "precio_tarjeta", "evento"]
VAL = ("precio", "precio_normal", "precio_tarjeta")


def filas(ruta):
    p = pathlib.Path(ruta)
    if not p.exists():
        return None
    d = json.loads(p.read_text(encoding="utf-8"))
    out = {}
    for r in d["p"]:
        x = dict(zip(d["campos"], r))
        out[(x["tienda"], x["ruta"])] = x
    return d.get("generado"), out


def cambios(previo, nuevo):
    """Lista de filas para el historial. previo puede ser None (primera vez)."""
    fecha, nue = nuevo
    if previo is None:
        return [fila(fecha, x, "inicial") for x in nue.values()]
    _, ant = previo
    out = []
    for k, x in nue.items():
        a = ant.get(k)
        if a is None:
            out.append(fila(fecha, x, "nuevo"))
        elif any(a.get(c) != x.get(c) for c in VAL):
            out.append(fila(fecha, x, "cambio"))
    tiendas = {k[0] for k in nue}
    for k, a in ant.items():
        if k not in nue and k[0] in tiendas:   # una tienda que no se pudo leer no cuenta como "retirados"
            out.append({"fecha": fecha, "tienda": k[0], "ruta": k[1], "ean": a.get("ean") or "",
                        "precio": "", "precio_normal": "", "precio_tarjeta": "", "evento": "retirado"})
    return out


def fila(fecha, x, evento):
    return {"fecha": fecha, "tienda": x["tienda"], "ruta": x["ruta"], "ean": x.get("ean") or "",
            **{c: "" if x.get(c) is None else x.get(c) for c in VAL}, "evento": evento}


def main(previo, nuevo, carpeta):
    car = pathlib.Path(carpeta)
    nue = filas(nuevo)
    hay = sorted(car.glob("*.csv")) if car.exists() else []
    ant = filas(previo) if hay else None
    if hay and ant and ant[0] == nue[0]:
        print(f"La lectura {nue[0]} ya está en el historial; no se agrega nada.")
        return 0
    nuevas = cambios(ant, nue)
    car.mkdir(parents=True, exist_ok=True)
    sal = car / f"{nue[0][:7]}.csv"
    nuevo_archivo = not sal.exists() or sal.stat().st_size == 0
    with open(sal, "a", encoding="utf-8", newline="") as fh:
        w = csv.DictWriter(fh, CAMPOS)
        if nuevo_archivo:
            w.writeheader()
        w.writerows(nuevas)
    cuenta = {}
    for f in nuevas:
        cuenta[f["evento"]] = cuenta.get(f["evento"], 0) + 1
    print(f"Historial {nue[0]}: {len(nuevas)} filas {cuenta} → {sal}")
    return len(nuevas)


if __name__ == "__main__":
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    main(*sys.argv[1:])
