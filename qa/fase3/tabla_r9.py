#!/usr/bin/env python3
"""Tabla de la 9.ª ronda para docs/QA_FASE_3.md §15, calculada desde los JSON (ninguna cifra a mano).

Uso: python3 qa/fase3/tabla_r9.py [antes.json] [despues.json]
Imprime, por grupo, los conteos antes (aa6fb3a) y después, y la lista de verificaciones que cambiaron de estado.
"""
import json, sys
from collections import Counter
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
A = Path(sys.argv[1]) if len(sys.argv) > 1 else RAIZ / "qa/fase3/resultado_ronda9_antes.json"
D = Path(sys.argv[2]) if len(sys.argv) > 2 else RAIZ / "qa/fase3/resultado_ronda9.json"
HALLAZGO = {"TAB-R9": "R8-01", "ETQ-R9": "R8-02", "RUT-R9": "R8-03", "CTA-R9": "R8-04 / R8-05"}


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
print("| Grupo | Hallazgo | Antes (aa6fb3a) | Después |")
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
