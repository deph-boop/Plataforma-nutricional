"""Genera las tablas de docs/QA_PERFILES.md desde los resultados (ninguna cifra se escribe a mano)."""
import json
from pathlib import Path
Q = Path(__file__).resolve().parent
r = json.loads((Q / "resultados_perfiles.json").read_text(encoding="utf-8"))
b = {p["id"]: p for p in json.loads((Q / "base_main_perfiles.json").read_text(encoding="utf-8"))["perfiles"]}
m = lambda v: "—" if v is None else f"${v:,.0f}".replace(",", ".")
k = lambda v: f"{v:,.0f}".replace(",", ".")
out = ["| Perfil | Meta kcal / prot (app) | Gasto diario a mano | Plan kcal / prot por día | Se come (consumo) | Pagas hoy (envases) | Máximo | Resumen de la app | Plan en main (kcal) |",
       "|---|---|---|---|---|---|---|---|---|"]
for p in r["perfiles"]:
    q, mt = p["plan"], p["metas"]
    meta = "modo seguro (sin metas)" if mt["seguro"] else f"{k(mt['kcal'])} / {mt['prot']} g"
    out.append(f"| {p['id']} | {meta} | {k(p['getManual'])} | {k(q['kcalDia'])} / {q['protDia']} g | {m(q['costoConsumo'])} | {m(q['pagasHoy'])} | {m(q['maximo'])} | {q['pastilla']} | {k(b[p['id']]['plan']['kcalDia']) if p['id'] in b else '—'} |")
out += ["", "| Comparación | Qué cambia | Meta kcal | Meta prot | Plan kcal/día | Plan prot/día | Se come | Pagas hoy |", "|---|---|---|---|---|---|---|---|"]
for c in r["comparaciones"]:
    f = lambda xs, fn=k: " → ".join(fn(x) if x is not None else "—" for x in xs)
    out.append(f"| {c['a']} → {c['b']} | {c['que']} | {f(c['kcal'])} | {f(c['prot'])} | {f(c['kcalPlan'])} | {f(c['protPlan'])} | {f(c['costo'], m)} | {f(c['pagasHoy'], m)} |")
out += ["", "| Presupuesto (perfil A) | Resumen | Se come | Pagas hoy | kcal/día | prot/día |", "|---|---|---|---|---|---|"]
for x in r["presupuestos"]["planificador"]:
    out.append(f"| {m(x['presupuesto'])} | {x['pastilla']} | {m(x['costo'])} | {m(x['pagasHoy'])} | {k(x['kcalDia'])} | {x['protDia']} g |")
out += ["", "| Escrito en Mi perfil | Se guarda | Aviso |", "|---|---|---|"]
for x in r["presupuestos"]["campo"]:
    out.append(f"| `{x['escrito']}` | {m(x['guardado'])} | {(x['aviso'] or '—').replace('Entendido','')[:110]} |")
print("\n".join(out))
