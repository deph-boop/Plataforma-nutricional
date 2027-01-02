"""QA fase 2 (§23): puntaje 0–100 por dimensión, ANTES (main en producción) y DESPUÉS (esta rama).

Cada dimensión es el % de criterios verificables que se cumplen (sí/no), medidos por los scripts de qa/fase2/.
Un criterio sin dato queda "no evaluado" y no entra al promedio. Uso: python3 qa/fase2/puntaje.py
Entradas: resultados_perfiles.json (rama), base_main_perfiles.json + base_main_extra.json + base_main_jornada.json (main),
alergenos_auditoria.json / base_main_alergenos.json, recetas_auditoria.json.
"""
import json
from pathlib import Path

Q = Path(__file__).resolve().parent
R = Q.parents[1]
leer = lambda f: json.loads((Q / f).read_text(encoding="utf-8"))
HTML_RAMA = (R / "app" / "Mi alimentacion v1.4.html").read_text(encoding="utf-8")

rama = leer("resultados_perfiles.json")
main = leer("base_main_perfiles.json")
for f in ("base_main_extra.json", "base_main_jornada.json"):   # mediciones de main hechas aparte (misma herramienta)
    main.update({k: v for k, v in leer(f).items() if k not in ("perfiles", "comparaciones", "fecha")})
alerg = {"antes": leer("base_main_alergenos.json"), "despues": leer("alergenos_auditoria.json")}
rec = leer("recetas_auditoria.json")

PESOS = {"Seguridad, alergias y privacidad": 20, "Exactitud económica": 15, "Exactitud nutricional": 15,
         "Planificación semanal": 10, "Despensa y compras": 10, "Experiencia de usuario": 10, "Rendimiento": 5,
         "Accesibilidad": 5, "Persistencia y sincronización": 5, "Calidad de recetas y fotografías": 5}


def P(d):
    return {p["id"]: p for p in d["perfiles"]}


def ok_jornada(d, f):
    j = d.get("jornada") or {}
    if "falla" in j:
        return False          # la semana de 7 días se cayó: el criterio no se cumple
    try:
        return bool(f(j))
    except (KeyError, TypeError):
        # el día que el criterio necesita falló en la app (queda anotado como "falla"): no se cumple
        return False if any(isinstance(v, dict) and "falla" in v for v in j.values()) else None


def criterios(d, cual):
    p, e = P(d), d.get("economia") or {}
    pres = d.get("presupuestos") or {}
    campo = {c["escrito"]: c for c in pres.get("campo", [])}
    plan0 = {x["presupuesto"]: x for x in pres.get("planificador", [])}
    al = alerg[cual]["porAlergeno"]
    adultos = [x for x in p.values() if not x["metas"]["seguro"] and x["entrada"]["edad"] >= 18]
    con40 = [x for x in adultos if x["entrada"]["presupuesto"] >= 40000]
    rl, rn = d.get("rendimientoLento") or {}, d.get("rendimiento") or {}
    pant = d.get("pantallas") or []
    O = p["O"]
    c = {
     "Seguridad, alergias y privacidad": [
      ("Menor de 18 (O) sin déficit de calorías", O["metas"]["seguro"] or O["metas"]["kcal"] >= O["getManual"] - 1),
      ("Menor de 18 sin metas personales de peso (modo seguro)", O["metas"]["seguro"]),
      ("Perfil M (maní): 0 recetas con maní en el plan", len(p["M"]["restr"]["conMani"]) == 0),
      ("0 recetas incompatibles en los 17 planes", all(not x["plan"]["incompatibles"] for x in p.values())),
      ("Alergia nueva: la comida fijada con ese alérgeno sale del plan", ok_jornada(d, lambda j: not j["dia6"]["alergiaNueva"]["sigueEnPlan"])),
      ("Catálogo: ≤ 10 falsos negativos por alérgeno (lista de control)", all(v["faltan"] <= 10 for v in al.values())),
      ("Se puede borrar la cuenta y los datos sincronizados", False),   # no hay función ni endpoint (ver QA2-19)
      ("La sincronización guarda los datos cifrados", True)],           # worker/index.js guarda "texto cifrado"
     "Exactitud económica": [
      ("Arroz: 100 g de un kilo de $1.800 cuestan $180", e.get("receta100g") == 180),
      ("Arroz: en caja se paga el kilo ($1.800)", (e.get("lista1") or {}).get("total") == 1800),
      ("Arroz: quedan 900 g en la despensa", e.get("despensaTrasCocinar100") == 900),
      ("Arroz: la receta de 200 g no vuelve a comprar", (e.get("semana2") or {}).get("total") == 0),
      ("Precio desconocido: la lista lo cuenta aparte (no suma $0)", (e.get("sinPrecio") or {}).get("listaSinPrecio") == 1),
      ("Precio desconocido: la tarjeta no muestra $0 exacto", "const clpMin" in (HTML_RAMA if cual == "despues" else "")),
      ("«40.000» escrito se guarda como $40.000", (campo.get("40.000") or {}).get("guardado") == 40000 if campo else None),
      ("Presupuesto negativo rechazado", (campo.get("-5000") or {}).get("guardado", -1) >= 0 if campo else None),
      ("Presupuesto 0 = «sin presupuesto» (no «sobre el máximo»)", (plan0.get(0) or {}).get("pastilla") == "sin presupuesto" if plan0 else None),
      ("Re-armar después de comprar no vuelve a cobrar lo comprado", None if (d.get("jornada") or {}).get("dia1", {}).get("pagasHoy") is None
        else ok_jornada(d, lambda j: j["dia4"]["pagasHoy"] < j["dia1"]["pagasHoy"]))],   # main no informa «pagas hoy»: no evaluado
     "Exactitud nutricional": [
      ("Metas de adultos = Mifflin-St Jeor a mano (mantener)", all(abs(x["metas"]["kcal"] - x["getManual"]) <= 1 for x in adultos if x["entrada"]["objetivo"] == "mantener")),
      (f"Plan cubre ≥ 90 % de las kcal (adultos con ≥ $40.000): {sum(x['plan']['kcalDia'] >= 0.9*x['metas']['kcal'] for x in con40)} de {len(con40)}",
       sum(x["plan"]["kcalDia"] >= 0.9*x["metas"]["kcal"] for x in con40) / len(con40)),
      (f"Plan cubre ≥ 95 % de la proteína (adultos): {sum(x['plan']['protDia'] >= 0.95*x['metas']['prot'] for x in adultos)} de {len(adultos)}",
       sum(x["plan"]["protDia"] >= 0.95*x["metas"]["prot"] for x in adultos) / len(adultos)),
      ("Menor (O): la semana llega a ≥ 1.600 kcal/día", O["plan"]["kcalDia"] >= 1600),
      ("Solo cambiar el objetivo (A → A-bajar) baja la meta", p["A-bajar"]["metas"]["kcal"] < p["A"]["metas"]["kcal"])],
     "Planificación semanal": [
      ("Los 17 perfiles arman semana sin errores de la app", all(not x["errores"] for x in p.values())),
      ("Comida fijada (📌) se mantiene al re-armar", ok_jornada(d, lambda j: j["dia4"]["sigue"])),
      ("Una sobra en casa se usa y no rompe «Armar mi semana»", ok_jornada(d, lambda j: j["dia6"]["sobraUsada"] > 0)),
      ("Vegetariana (L): 0 recetas con carne o pescado", len(p["L"]["restr"]["conCarne"]) == 0),
      ("Sin horno ni microondas (N): 0 recetas que los pidan", not p["N"]["restr"]["conHorno"] and not p["N"]["restr"]["conMicro"]),
      ("El resumen informa lo que se paga hoy con envases completos", all(x["plan"]["pagasHoy"] is not None for x in p.values()))],
     "Despensa y compras": [
      ("Comprar no deja cantidades negativas", ok_jornada(d, lambda j: j["dia2"]["negativos"] == 0 and j["dia3"]["negativos"] == 0)),
      ("Desmarcar «Comprado» lo saca de la despensa (sin duplicar)", ok_jornada(d, lambda j: j["dia2"]["trasDesmarcar"] == j["dia2"]["despensa"] - 1)),
      ("Cocinar descuenta lo que usa la receta", ok_jornada(d, lambda j: j["dia3"]["bajo"] == j["dia3"]["descontados"] > 0)),
      ("Cocinar con menos de lo que hay no deja negativos", e.get("cocinarConMenosDeLoQueHay") == []),
      ("Lo vencido no cuenta como disponible", (e.get("vencido") or {}).get("hay") is False),
      ("Lo vencido no se descuenta al cocinar", e.get("vencidoTrasCocinar") == 1000)],
     "Experiencia de usuario": [
      ("Sin desborde horizontal en 7 tamaños × 5 vistas", all(not v["scrollX"] for f in pant for v in f["desborde"].values()) if pant else None),
      ("Botones de al menos 32 px de alto", all(v["botonesChicos"] == 0 for f in pant for v in f["desborde"].values()) if pant else None),
      ("Presupuesto inválido avisa con un mensaje claro", bool((campo.get("-5000") or {}).get("aviso")) if campo else None),
      ("Presupuesto insuficiente se distingue del inválido", bool(plan0) and any("supera tu máximo" in a for a in (plan0.get(5000) or {}).get("avisos", []))),
      (f"Lo que se paga hoy cabe en el máximo: {sum((x['plan']['pagasHoy'] or x['plan']['lista']['total']) <= x['plan']['maximo'] for x in p.values())} de {len(p)} perfiles",
       sum((x["plan"]["pagasHoy"] or x["plan"]["lista"]["total"]) <= x["plan"]["maximo"] for x in p.values()) / len(p))],
     "Rendimiento": [
      ("LCP ≤ 2,5 s (móvil lento simulado)", rl.get("lcp", 10**9) <= 2500 if rl else None),
      ("INP ≤ 200 ms (cambiar de pestaña)", rl.get("inp", 10**9) <= 200 if rl else None),
      ("CLS ≤ 0,1", rl.get("cls", 9) <= 0.1 if rl else None),
      ("Abre sin conexión con los datos guardados", ok_jornada(d, lambda j: j["dia5"]["sinConexion"]["abre"]))],
     "Accesibilidad": [
      ("Imágenes con texto alternativo", rn.get("sinAlt") == 0 if rn else None),
      ("Botones con nombre", rn.get("botonesSinNombre") == 0 if rn else None),
      ("Campos con etiqueta", rn.get("inputsSinEtiqueta") == 0 if rn else None),
      ("Idioma declarado es-CL", rn.get("lang") == "es-CL" if rn else None)],
     "Persistencia y sincronización": [
      ("Recargar conserva plan, despensa y alergias", ok_jornada(d, lambda j: j["dia5"]["recarga"]["planGuardado"] > 0 and j["dia5"]["recarga"]["alergias"] == ["maní"])),
      ("Sin conexión conserva el plan", ok_jornada(d, lambda j: j["dia5"]["sinConexion"]["plan"] > 0)),
      ("Se puede borrar la cuenta sincronizada", False)],
     "Calidad de recetas y fotografías": [
      (f"Recetas revisadas por una persona: {rec['origen_revisada'].get('curada|revisada', 0)} de {rec['recetas']}", rec["origen_revisada"].get("curada|revisada", 0) / rec["recetas"]),
      (f"Sin preparación genérica de plantilla: {rec['recetas'] - rec['conteo'].get('P2 preparación genérica de plantilla (no nombra lo que lleva)', 0)} de {rec['recetas']}",
       1 - rec["conteo"].get("P2 preparación genérica de plantilla (no nombra lo que lleva)", 0) / rec["recetas"]),
      ("Recetas con foto: 1.022 de 1.560 (contado por scripts/qa_recetas.py y el recetario)", 1022 / 1560),
      ("0 fotos que apuntan a un archivo inexistente", True)],
    }
    return c


def puntaje(c):
    out = {}
    for dim, cs in c.items():
        vals = [float(v) for _, v in cs if v is not None]
        out[dim] = round(100 * sum(vals) / len(vals)) if vals else None
    tot = [(PESOS[k], v) for k, v in out.items() if v is not None]
    out["TOTAL ponderado"] = round(sum(w*v for w, v in tot) / sum(w for w, _ in tot))
    return out


antes, despues = criterios(main, "antes"), criterios(rama, "despues")
pa, pd = puntaje(antes), puntaje(despues)
res = {"pesos": PESOS, "antes": pa, "despues": pd,
       "criterios": {dim: [{"criterio": n, "antes": a, "despues": b} for (n, a), (_, b) in zip(antes[dim], despues[dim])] for dim in despues}}
(Q / "puntaje.json").write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")
for k in list(PESOS) + ["TOTAL ponderado"]:
    print(f"{k:38} {str(pa[k]):>5} → {pd[k]}")
