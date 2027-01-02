#!/usr/bin/env python3
"""Tabla de la 13.ª ronda para docs/QA_FASE_3.md §19, calculada desde los JSON (ninguna cifra a mano).

Uso: python3 qa/fase3/tabla_r13.py [antes.json] [despues.json]
Imprime, por grupo, los conteos antes (b6b7aa2) y después. NOT_RUN / BLOCKED / NO_APLICA / AUSENTE van aparte, nunca como PASS.
"""
import json, sys
from collections import Counter
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
A = Path(sys.argv[1]) if len(sys.argv) > 1 else RAIZ / "qa/fase3/resultado_ronda13_antes.json"
D = Path(sys.argv[2]) if len(sys.argv) > 2 else RAIZ / "qa/fase3/resultado_ronda13.json"


def clase(c):
    if c.get("clase"):
        return c["clase"]
    if c.get("ok") is True:
        return "PASS"
    if c.get("ok") is False:
        return "FAIL"
    d = c.get("detalle")
    d = d if isinstance(d, str) else json.dumps(d, ensure_ascii=False)
    for k in ("BLOCKED", "AUSENTE", "NO_APLICA"):
        if d.startswith(k):
            return k
    return "NOT_RUN"


carga = lambda p: {g["id"]: g for g in json.loads(p.read_text())["grupos"]}
a, d = carga(A), carga(D)
fmt = lambda cnt: " / ".join(f"{v} {k}" for k, v in sorted(cnt.items()))
print("| Grupo | Antes (b6b7aa2) | Después |")
print("|---|---|---|")
ta, td = Counter(), Counter()
for gid in d:
    ca = Counter(clase(c) for c in a.get(gid, {}).get("checks", []))
    cd = Counter(clase(c) for c in d[gid].get("checks", []))
    ta.update(ca); td.update(cd)
    print(f"| {gid} | {fmt(ca) or 'no corrió'} | {fmt(cd)} |")
print(f"| **Total** | {fmt(ta)} | {fmt(td)} |")
