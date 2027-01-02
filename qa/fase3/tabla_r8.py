#!/usr/bin/env python3
"""Tablas de la 8.ª ronda para docs/QA_FASE_3.md §14, calculadas desde los JSON (ninguna cifra a mano).

Uso: python3 qa/fase3/tabla_r8.py [antes.json] [despues.json]
"""
import json, re, sys
from collections import Counter, defaultdict
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
A = Path(sys.argv[1]) if len(sys.argv) > 1 else RAIZ / "qa/fase3/resultado_ronda8_antes.json"
D = Path(sys.argv[2]) if len(sys.argv) > 2 else RAIZ / "qa/fase3/resultado_ronda8.json"


def clase(c):
    if c.get("ok") is True:
        return "PASS"
    if c.get("ok") is False:
        return "FAIL"
    d = c.get("detalle")
    d = d if isinstance(d, str) else json.dumps(d, ensure_ascii=False)
    for k in ("BLOCKED", "AUSENTE", "NO_APLICA", "NOT_RUN"):
        if d.startswith(k):
            return k
    return "FAIL"


def carga(p):
    j = json.loads(p.read_text())
    return j, {g["id"]: g for g in j["grupos"]}


ja, ga = carga(A)
jd, gd = carga(D)
ESTADOS = ["PASS", "FAIL", "NOT_RUN", "BLOCKED", "AUSENTE", "NO_APLICA"]

que = lambda j: f"HTML sha256 {j.get('html_sha256', '?')[:16]}… ({'el del repositorio' if j.get('app_es_repo') else 'copia externa: ' + str(j.get('app'))}), pruebas del commit {j.get('commit_repo', '?')}"
print("**Por grupo.** Antes: %s. Después: %s.\n" % (que(ja), que(jd)))
print("| Grupo | Antes | Después |")
print("|---|---|---|")
tot = {"a": Counter(), "d": Counter()}
for gid in gd:
    fa = Counter(clase(c) for c in ga[gid]["checks"]) if gid in ga else None
    fd = Counter(clase(c) for c in gd[gid]["checks"])
    tot["d"].update(fd)
    if fa:
        tot["a"].update(fa)
    fmt = lambda f: "—" if f is None else " · ".join(f"{k} {f[k]}" for k in ESTADOS if f[k])
    print(f"| {gid} | {fmt(fa)} | {fmt(fd)} |")
fmt = lambda f: " · ".join(f"{k} {f[k]}" for k in ESTADOS if f[k])
print(f"| **Total** | **{fmt(tot['a'])}** | **{fmt(tot['d'])}** |\n")

print("**Por hallazgo** (comprobaciones cuyo nombre lleva el ID; PASS/total):\n")
print("| ID | Antes | Después |")
print("|---|---|---|")
ids = defaultdict(lambda: {"a": Counter(), "d": Counter()})
for lado, gs in (("a", ga), ("d", gd)):
    for g in gs.values():
        for c in g["checks"]:
            for m in set(re.findall(r"R[67]-\d\d", c.get("nombre", ""))):
                ids[m][lado][clase(c)] += 1
orden = lambda k: (k[:2], int(k[3:]))
for k in sorted(ids, key=orden):
    a, d = ids[k]["a"], ids[k]["d"]
    s = lambda f: f"{f['PASS']}/{sum(f.values())}" + ("" if not (sum(f.values()) - f["PASS"] - f["FAIL"]) else f" (+{sum(f.values()) - f['PASS'] - f['FAIL']} no ejecutadas)")
    print(f"| {k} | {s(a) if sum(a.values()) else '—'} | {s(d)} |")
