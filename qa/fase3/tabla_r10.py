#!/usr/bin/env python3
"""Tabla de la 10.ª ronda para docs/QA_FASE_3.md §16, calculada desde los JSON (ninguna cifra a mano).

Uso: python3 qa/fase3/tabla_r10.py [antes.json] [despues.json]
Imprime, por grupo, los conteos antes (a3a0eac) y después, y la lista de verificaciones que cambiaron de estado.
"""
import json, sys
from collections import Counter
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
A = Path(sys.argv[1]) if len(sys.argv) > 1 else RAIZ / "qa/fase3/resultado_ronda10_antes.json"
D = Path(sys.argv[2]) if len(sys.argv) > 2 else RAIZ / "qa/fase3/resultado_ronda10.json"
HALLAZGO = {"MEZ-R10": "R9-01", "ETQ-R10": "R9-03 … R9-06", "SES-R10": "R9-07 … R9-09", "COL-R10": "R9-10 … R9-12", "DIN-R10": "regresión 40.000", "IMP-R10": "R9-02 (importar)"}


def clase(c):
    if c.get("clase"):
        return c["clase"]
    if c.get("ok") is True:
        return "PASS"
    d = c.get("detalle")
    d = d if isinstance(d, str) else json.dumps(d, ensure_ascii=False)
    for k in ("BLOCKED", "AUSENTE", "NO_APLICA", "NOT_RUN"):
        if d.startswith(k):
            return k
    return "FAIL"


def carga(p):
    j = json.loads(p.read_text())
    return {g["id"]: g for g in j["grupos"]}


a, d = carga(A), carga(D)
fmt = lambda cnt: " / ".join(f"{v} {k}" for k, v in sorted(cnt.items()))
print("| Grupo | Hallazgo | Antes (a3a0eac) | Después |")
print("|---|---|---|---|")
ta, td = Counter(), Counter()
for gid in d:
    ca = Counter(clase(c) for c in a.get(gid, {}).get("checks", []))
    cd = Counter(clase(c) for c in d[gid].get("checks", []))
    ta.update(ca); td.update(cd)
    print(f"| {gid} | {HALLAZGO.get(gid, '')} | {fmt(ca) or 'no corrió'} | {fmt(cd)} |")
print(f"| **Total** | | {fmt(ta)} | {fmt(td)} |")
print()
print("Cambios de estado (antes → después):")
for gid in d:
    antes = {c["nombre"]: clase(c) for c in a.get(gid, {}).get("checks", [])}
    for c in d[gid].get("checks", []):
        x, y = antes.get(c["nombre"], "—"), clase(c)
        if x != y:
            print(f"- {gid}: {x} → {y} · {c['nombre'][:150]}")

# por hallazgo (el id sale del nombre de cada verificación: «R9-0x …»; controles aparte)
import re as _re
print()
print("| Hallazgo | Antes (a3a0eac) | Después |")
print("|---|---|---|")
def _por_id(gs):
    out = {}
    for g in gs.values():
        for c in g.get("checks", []):
            m = _re.match(r"\s*(R9-\d\d)", c["nombre"])
            k = m.group(1) if m else ("control / regresión (" + g["id"] + ")")
            out.setdefault(k, Counter())[clase(c)] += 1
    return out
pa, pd = _por_id(a), _por_id(d)
for k in sorted(pd):
    print(f"| {k} | {fmt(pa.get(k, Counter())) or 'no corrió'} | {fmt(pd[k])} |")
