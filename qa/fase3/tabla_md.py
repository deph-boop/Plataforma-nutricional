"""Tabla «esperado vs obtenido» de la matriz QA fase 3, generada desde qa/fase3/resultado_matriz.json (sin cifras a mano).
Uso: python3 qa/fase3/tabla_md.py > /tmp/tabla.md"""
import json, pathlib
R = pathlib.Path(__file__).resolve().parents[2]
res = json.loads((R / "qa/fase3/resultado_matriz.json").read_text(encoding="utf-8"))
fix = {c["id"]: c for c in json.loads((R / "tests/fixtures/qa_fase3_matriz.json").read_text(encoding="utf-8"))["cases"]}
print(f"Commit analizado `{res['base_commit']}` · HTML `{res['html']}` sha256[:12] `{res['html_sha']}` "
      f"(igual al commit: {'sí' if res.get('html_igual_a_commit') else 'NO'}) · snapshot `{res['snapshot_id']}` · reloj {res['reloj']} {res['zona']}\n")
print("Resumen: " + " · ".join(f"{k} {v}" for k, v in sorted(res["resumen"].items())) + "\n")
print("| Caso | Prioridad | Estado | Esperado (matriz del propietario) | Obtenido | Comprobaciones |")
print("|---|---|---|---|---|---|")
for c in res["casos"]:
    ch = c["evidence"]["checks"]; ok = sum(x["ok"] for x in ch)
    esp = (fix[c["id"]].get("expected") or [""])[0].replace("|", "/")
    falla = [x["nombre"] for x in ch if not x["ok"]]
    obt = "todas pasan" if not falla else "falla: " + "; ".join(falla)
    print(f"| {c['id']} | {c['priority']} | {c['status']} | {esp[:140]} | {obt.replace('|','/')[:200]} | {ok}/{len(ch)} |")
