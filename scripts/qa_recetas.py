#!/usr/bin/env python3
"""QA fase 2 (§10): auditoría automática de las recetas del recetario incrustado en la app.

Lee window.__DATOS["recetario.json"] del HTML y app/datos/catalogo.json. No modifica nada: escribe
qa/fase2/recetas_auditoria.json (cifras + ejemplos) y lo resume por consola. Las reglas marcan *señales* para revisar;
un hallazgo heurístico no es un error confirmado."""
import json, re, sys, unicodedata, collections
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent)); import datos_app  # noqa: E402  (7.ª ronda: datos en app/datos/incrustados.js)

RAIZ = Path(__file__).resolve().parent.parent
HTML = RAIZ / "app" / "Mi alimentacion v1.4.html"
CAT = RAIZ / "app" / "datos" / "catalogo.json"
SALIDA = RAIZ / "qa" / "fase2" / "recetas_auditoria.json"

def plano(t):
    t = unicodedata.normalize("NFD", str(t or "").lower())
    return "".join(c for c in t if unicodedata.category(c) != "Mn")

def recetario():
    for linea in datos_app.archivo_datos(HTML).read_text(encoding="utf-8").split("\n"):
        if linea.startswith("window.__DATOS="):
            txt = linea[len("window.__DATOS="):].rstrip()
            txt = re.sub(r";?\s*(</script>)?\s*$", "", txt)
            return json.loads(txt)["recetario.json"]["recetas"]
    raise SystemExit("No encontré window.__DATOS en el HTML")

# Palabras de ingredientes frecuentes: si la preparación las nombra y ningún ingrediente las tiene, se marca.
VOCAB = ["huevo", "leche", "queso", "arroz", "pollo", "atun", "aceite", "ajo", "cebolla", "tomate", "palta", "limon",
         "azucar", "harina", "mantequilla", "crema", "yogur", "avena", "miel", "mani", "nuez", "nueces", "almendra",
         "pan", "papa", "zanahoria", "pimenton", "espinaca", "lechuga", "merluza", "salmon", "carne", "cerdo", "pavo",
         "lenteja", "garbanzo", "poroto", "quinoa", "fideo", "pasta", "tofu", "soya", "sesamo", "camaron", "chia",
         "platano", "manzana", "frutilla", "cacao", "chocolate", "coco", "maicena", "vinagre", "mostaza", "mayonesa"]
# Para comparar con los nombres del catálogo (inglés traducido / variantes)
SINONIMO = {"huevo": ["huevo", "clara", "yema"], "mani": ["mani", "cacahuate"], "nuez": ["nuez", "nueces", "frutos secos"],
            "nueces": ["nuez", "nueces", "frutos secos"], "almendra": ["almendra", "frutos secos"], "atun": ["atun"],
            "pan": ["pan", "marraqueta", "hallulla", "tortilla", "baguette"], "fideo": ["fideo", "pasta", "espagueti", "tallarin"],
            "pasta": ["pasta", "fideo", "espagueti", "tallarin"], "carne": ["vacuno", "carne", "res", "cerdo", "cordero", "posta"],
            "pimenton": ["pimenton", "pimiento", "aji"], "yogur": ["yogur", "yoghurt"], "poroto": ["poroto", "frijol"],
            "camaron": ["camaron", "crustaceo"], "papa": ["papa", "patata"], "platano": ["platano", "banana"],
            "palta": ["palta", "aguacate"], "maicena": ["maicena", "almidon de maiz", "fecula"], "soya": ["soya", "soja", "tofu"],
            "chocolate": ["chocolate", "cacao"], "cacao": ["cacao", "chocolate"], "azucar": ["azucar", "miel", "endulzante"]}
EQUIPO = {"horno": r"\bhorn(o|ea|ear|eado|ear)\b", "microondas": r"microondas", "air fryer": r"air ?fryer|freidora de aire",
          "licuadora": r"licua|licuadora|procesador|mixer|minipimer"}

def main():
    rs, cat = recetario(), {c["i"]: c for c in json.loads(CAT.read_text(encoding="utf-8"))}
    H = collections.defaultdict(list)          # hallazgo -> ejemplos
    def marca(clave, r, det=""):
        H[clave].append(f'{r.get("id")} · {r.get("nombre")}' + (f" · {det}" if det else ""))
    ids = collections.Counter(r.get("id") for r in rs)
    nombres = collections.defaultdict(list)
    for r in rs: nombres[re.sub(r"\s+", " ", plano(r.get("nombre"))).strip()].append(r.get("id"))
    origen = collections.Counter((r.get("origen") or "curada", "revisada" if r.get("revisada") or not r.get("origen") else "por revisar") for r in rs)
    momento = collections.Counter(r.get("momento") or "—" for r in rs)
    for r in rs:
        if ids[r.get("id")] > 1: marca("P1 id repetido", r)
        if not (r.get("nombre") or "").strip(): marca("P1 sin nombre", r)
        if not r.get("momento"): marca("P3 sin categoría (momento)", r)
        por = r.get("porciones")
        if not isinstance(por, (int, float)) or por <= 0: marca("P1 porciones inválidas", r, str(por))
        ing = r.get("ing") or []
        if not ing: marca("P1 sin ingredientes", r)
        if not r.get("pasos"): marca("P2 sin preparación", r)
        if r.get("minPrep") is None and r.get("minCoc") is None: marca("P3 sin tiempo", r)
        refs = collections.Counter(i.get("ref") for i in ing)
        for ref, k in refs.items():
            if k > 1: marca("P2 ingrediente repetido", r, cat.get(ref, {}).get("n", ref))
        kcal = prot = carb = gras = 0; sinDato = False
        for i in ing:
            g = i.get("g")
            if not isinstance(g, (int, float)) or g <= 0: marca("P1 gramaje cero o negativo", r, f'{i.get("ref")} = {g}')
            c = cat.get(i.get("ref"))
            if not c: marca("P1 ingrediente fuera del catálogo", r, str(i.get("ref"))); sinDato = True; continue
            if c.get("k") is None or c.get("p") is None: sinDato = True
            f = (g or 0) / (por or 1) / 100
            kcal += (c.get("k") or 0) * f; prot += (c.get("p") or 0) * f
            carb += max(0, c.get("h") or 0) * f; gras += (c.get("g") or 0) * f
            if g and g > 1500: marca("P2 gramaje muy alto (> 1,5 kg)", r, f'{c["n"][:40]} {g} g')
        if sinDato: marca("P3 ingrediente sin kcal o proteína (la app muestra «≥»)", r)
        if ing and kcal < 40: marca("P2 menos de 40 kcal por porción", r, f"{kcal:.0f} kcal")
        if kcal > 1400: marca("P2 más de 1.400 kcal por porción", r, f"{kcal:.0f} kcal")
        if prot * 4 > kcal * 1.05 + 5: marca("P1 proteína incoherente con las kcal", r, f"{prot:.0f} g / {kcal:.0f} kcal")
        nombresIng = " | ".join(plano(cat[i["ref"]]["n"]) for i in ing if i.get("ref") in cat)
        pasos = plano(" ".join(r.get("pasos") or []))
        nomRec = plano(r.get("nombre"))
        generico = bool(re.search(r"si corresponde|segun el paquete|\((\w+, ){2,}", pasos))
        if generico: marca("P2 preparación genérica de plantilla (no nombra lo que lleva)", r)
        for w in VOCAB:
            sin = SINONIMO.get(w, [w])
            if not generico and re.search(rf"\b{w}(s|es)?\b", pasos) and not any(s in nombresIng for s in sin) and not (w == "pasta" and "pasta de choclo" in pasos):
                if re.search(rf"\b(sin|o|opcional|reemplaza\w*|en vez de)\s+(\w+\s+){{0,2}}{w}", pasos): continue
                marca("P2 la preparación nombra un ingrediente que no está en la lista", r, w)
            if re.search(rf"\b{w}(s|es)?\b", nomRec) and not any(s in nombresIng for s in sin) and not (w == "crema" and re.match(r"crema de", nomRec)):
                marca("P2 el nombre nombra un ingrediente que no está en la lista", r, w)
        for eq, rx in EQUIPO.items():
            if re.search(rx, pasos): H["info equipo usado: " + eq].append(r.get("id"))
    dup = {k: v for k, v in nombres.items() if len(v) > 1}
    for k, v in dup.items(): H["P3 nombre repetido"].append(f"{k} → {', '.join(v)}")
    resumen = {k: len(v) for k, v in sorted(H.items())}
    out = {"recetas": len(rs), "origen_revisada": {f"{o}|{rv}": n for (o, rv), n in origen.items()},
           "momento": dict(momento), "conteo": resumen,
           "ejemplos": {k: (v[:25] if not k.startswith("info") else []) for k, v in H.items()}}
    SALIDA.parent.mkdir(parents=True, exist_ok=True)
    SALIDA.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print(json.dumps({"recetas": out["recetas"], "origen_revisada": out["origen_revisada"], "conteo": resumen}, ensure_ascii=False, indent=1))

if __name__ == "__main__":
    main()
