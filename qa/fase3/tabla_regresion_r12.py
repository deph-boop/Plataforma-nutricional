"""Tabla de la regresión completa de la 12.ª ronda a partir de los JSON de una carpeta (sin estimar nada).
Uso: python3 qa/fase3/tabla_regresion_r12.py [carpeta]   (por defecto qa/fase3/regresion_r12)
Cuenta comprobaciones: `comprobaciones` (ronda3–7), `grupos[].checks` (ronda8 en adelante, misma clasificación que
tabla_r12.py) o `casos[].status` (matriz). Un estado ausente o desconocido cuenta como FAIL, nunca como PASS."""
import json
import sys
from collections import Counter
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
C = Path(sys.argv[1]) if len(sys.argv) > 1 else RAIZ / "qa/fase3/regresion_r12"
EST = ["PASS", "FAIL", "NOT_RUN", "BLOCKED", "NO_APLICA", "AUSENTE"]


def clase(c):
    if c.get("clase"):
        return c["clase"]
    if c.get("ok") is True:
        return "PASS"
    if c.get("ok") is None and "ok" in c:
        return "NO_APLICA"
    d = c.get("detalle")
    d = d if isinstance(d, str) else json.dumps(d, ensure_ascii=False)
    for k in ("BLOCKED", "AUSENTE", "NO_APLICA", "NOT_RUN"):
        if d.startswith(k):
            return k
    return "FAIL"


def cuenta(j):
    if isinstance(j.get("comprobaciones"), dict):
        return Counter({k: v for k, v in j["comprobaciones"].items() if k != "total"})
    if isinstance(j.get("grupos"), list):
        return Counter(clase(c) for g in j["grupos"] for c in g.get("checks", []))
    if isinstance(j.get("casos"), list):
        return Counter(c.get("status") if c.get("status") in EST else "FAIL" for c in j["casos"])
    return None


print("| Archivo | total | " + " | ".join(EST) + " |")
print("|---|---" + "|---" * len(EST) + "|")
for p in sorted(C.glob("*.json")):
    j = json.loads(p.read_text())
    n = cuenta(j)
    if n is None:
        continue
    print(f"| {p.stem} | {sum(n.values())} | " + " | ".join(str(n.get(k, 0)) for k in EST) + " |")
