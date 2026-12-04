"""Calcula el porcentaje de avance desde las tablas de docs/AVANCE.md.

✅ = 1, 🟡 = 0,5, ❌ = 0. Uso: python3 scripts/avance.py
"""
import pathlib, re

DOC = pathlib.Path(__file__).resolve().parent.parent / "docs" / "AVANCE.md"
PESO = {"✅": 1.0, "🟡": 0.5, "❌": 0.0}


def tablas(texto):
    """Devuelve {título de sección: [estados]} para cada tabla bajo un encabezado '## '."""
    out, actual = {}, None
    for linea in texto.splitlines():
        if linea.startswith("## "):
            actual = linea[3:].strip(); out[actual] = []
        elif actual and linea.startswith("|"):
            celdas = [c.strip() for c in linea.strip("|").split("|")]
            if len(celdas) >= 2 and celdas[1] in PESO:
                out[actual].append(celdas[1])
    return {k: v for k, v in out.items() if v}


def resumen(estados):
    total = len(estados)
    pct = 100 * sum(PESO[e] for e in estados) / total
    return {"filas": total, "hecho": estados.count("✅"), "parcial": estados.count("🟡"),
            "falta": estados.count("❌"), "porcentaje": round(pct)}


if __name__ == "__main__":
    for titulo, estados in tablas(DOC.read_text()).items():
        r = resumen(estados)
        print(f"{titulo}: {r['porcentaje']}% ({r['hecho']} hechas, {r['parcial']} parciales, {r['falta']} faltan, de {r['filas']})")
