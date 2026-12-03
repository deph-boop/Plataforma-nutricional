#!/usr/bin/env python3
"""Genera app/datos/odepa.json (precios de referencia de Temuco para la app) desde la base SQLite.

Uso: python3 scripts/export_app_odepa.py data/nutricion.db app/datos/odepa.json [semanas=4]

Toma la plantilla curada data/mappings/odepa_app_plantilla.json (qué productos ODEPA corresponden a cada
alimento, tipo de comercio, conversión de unidad y merma) y le pone los precios de las últimas N semanas
publicadas por ODEPA para La Araucanía (sectores de Temuco y Padre Las Casas). Un alimento sin datos en esas
semanas se omite: no se muestran precios viejos como vigentes.
"""
import json
import pathlib
import sqlite3
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
TEMPLATE = ROOT / "data" / "mappings" / "odepa_app_plantilla.json"
TIPO = {"Supermercado (prom. Temuco)": "Supermercado", "Feria (prom. Temuco)": "Feria libre", "Carnicería": "Carnicería",
        "Vega / mercado mayorista": "Mercado Mayorista", "Vega / mercado minorista": "Mercado Minorista",
        "Panadería": "Panadería"}
REGION = 9  # La Araucanía


def normalize(name):
    if "|" in name:
        product, variety, *_ = name.split("|")
        return product if variety == "Sin especificar" else f"{product} {variety}"
    return name


def run(db_path, out_path, weeks=4):
    tpl = json.loads(TEMPLATE.read_text(encoding="utf-8"))
    con = sqlite3.connect(db_path)
    ends = [r[0] for r in con.execute(
        "SELECT DISTINCT fecha_termino FROM odepa_prices WHERE region_id=? ORDER BY fecha_termino DESC LIMIT ?", (REGION, weeks))]
    if not ends:
        raise SystemExit("No hay precios ODEPA de La Araucanía en la base.")
    rows = con.execute(
        "SELECT op.producto, op.unidad, p.tipo_punto, p.precio_min, p.precio_max, p.precio_prom, p.anio, p.semana, p.fecha_inicio "
        "FROM odepa_prices p JOIN odepa_products op ON op.id=p.product_id "
        f"WHERE p.region_id=? AND p.fecha_termino IN ({','.join('?' * len(ends))})", (REGION, *ends)).fetchall()
    idx = {}
    for prod, unit, tipo, pmin, pmax, prom, *_ in rows:
        parts = prod.split("|")
        if len(parts) > 2 and not parts[2].startswith(("Primera", "1a")):
            continue  # misma regla que la app v1.4: solo calidad primera
        idx.setdefault((normalize(prod), unit, tipo), []).append((pmin, pmax, prom))
    weeks_info = sorted({(r[6], r[7], r[8]) for r in rows})
    refs, kept, dropped = {}, 0, 0
    for fid, entries in tpl["refs"].items():
        out = []
        for e in entries:
            names = [x.strip() for x in e["d"].split(" · ")[0].split(" / ")]
            unit_text = e["d"].split(" · ", 1)[1] if " · " in e["d"] else ""
            tipo = TIPO.get(e["t"])
            obs = [o for (n, u, t), v in idx.items() if n in names and t == tipo and unit_text.startswith(u) for o in v]
            if not obs:
                dropped += 1
                continue
            new = dict(e)
            new["p"] = round(sum(o[2] for o in obs) / len(obs))
            mins = [o[0] for o in obs if o[0]]
            maxs = [o[1] for o in obs if o[1]]
            if "min" in e or mins:
                new["min"] = round(min(mins)) if mins else e.get("min")
                new["max"] = round(max(maxs)) if maxs else e.get("max")
            out.append(new)
            kept += 1
        if out:
            refs[fid] = out
    first, last = weeks_info[0], weeks_info[-1]
    result = {
        "version": f"{last[0]}-s{last[1]:02d}",
        "fecha": ends[0],
        "periodo": f"semanas {first[1]} a {last[1]} ({first[2]} al {ends[0]})",
        "fuente": tpl["fuente"],
        "refs": refs,
        "base": tpl.get("base", {}),
    }
    out = pathlib.Path(out_path)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    return {"version": result["version"], "periodo": result["periodo"], "alimentos": len(refs),
            "precios": kept, "omitidos_sin_datos_recientes": dropped}


if __name__ == "__main__":
    for k, v in run(sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 4).items():
        print(f"{k}\t{v}")
