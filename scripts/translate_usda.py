#!/usr/bin/env python3
"""Traduce al español los nombres de alimentos USDA y sus medidas caseras, sin usar IA por registro.

Uso: python3 scripts/translate_usda.py data/nutricion.db

Fuentes de traducción, en orden:
 1. Corpus: los ~7.000 alimentos USDA que la app v1.4 ya tenía traducidos (inglés ↔ español, segmento por segmento).
 2. Glosario curado reutilizable: data/mappings/glosario_usda_es.csv.
 3. Marcas y nombres propios: se conservan.
 4. Reglas: "with X" → "con X", "without X" → "sin X", "X and Y" → "X y Y", paréntesis.
Resultado: foods.name en español; review_status = 'traduccion_automatica' (todo traducido) o
'traduccion_parcial' (quedó algún segmento en inglés). name_original conserva el inglés. Idempotente.
"""
import collections
import csv
import pathlib
import re
import sqlite3
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
GLOSSARY = ROOT / "data" / "mappings" / "glosario_usda_es.csv"

BRANDS = {
    "mead johnson", "enfamil", "abbott nutrition", "similac", "kfc", "burger king", "gerber", "popeyes", "denny's",
    "applebee's", "subway", "taco bell", "cracker barrel", "digiorno pizza", "t.g.i. friday's", "isomil",
    "pbm products", "on the border", "olive garden", "carrabba's italian grill", "prosobee", "enfagrow",
    "protect plus", "lipil", "premium lipil", "good start supreme", "gentlease", "toddler transitions", "nutramigen",
    "chick-fil-a", "good start soy", "good start", "gerber good start 2", "good start 2", "good start 2 soy",
    "enfacare", "alimentum", "pediasure", "ar", "pregestimil", "puramino", "earths best organic whole grain",
    "mcdonald's", "enfamil for supplementing", "wendy's", "arby's", "sonic", "dairy queen", "jack in the box",
    "pizza hut", "domino's", "papa john's", "little caesars", "school lunch",
}
PIZZA = re.compile(r"^(pizza hut|domino's|papa john's|little caesars) (\d+)\" (cheese|pepperoni|sausage|supreme) pizza$")
PIZZA_ES = {"cheese": "queso", "pepperoni": "pepperoni", "sausage": "salchicha", "supreme": "suprema"}

# Medidas caseras: frases (más largas primero) y palabras.
UNITS = {
    "fl oz": "oz líq.", "nlea serving": "porción NLEA", "cubic inch": "pulgada cúbica", "cup slices": "taza de rebanadas",
    "yield from": "rendimiento de", "ready-to-cook": "listo para cocinar", "extra large": "extra grande",
    "cup": "taza", "cups": "tazas", "tbsp": "cda.", "tablespoon": "cucharada", "tablespoons": "cucharadas",
    "tsp": "cdta.", "teaspoon": "cucharadita", "teaspoons": "cucharaditas", "oz": "oz", "lb": "lb",
    "piece": "trozo", "pieces": "trozos", "slice": "rebanada", "slices": "rebanadas", "serving": "porción",
    "servings": "porciones", "portion": "porción", "steak": "bistec", "roast": "asado", "fillet": "filete",
    "jar": "frasco", "bar": "barra", "chop": "chuleta", "medium": "mediano", "large": "grande", "small": "pequeño",
    "package": "paquete", "can": "lata", "item": "unidad", "cookie": "galleta", "breast": "pechuga",
    "scoop": "cucharón", "unit": "unidad", "packet": "sobre", "wing": "ala", "container": "envase",
    "quart": "cuarto de galón", "drumstick": "trutro corto", "thigh": "trutro largo", "patty": "hamburguesa",
    "leaf": "hoja", "leaves": "hojas", "sandwich": "sándwich", "cracker": "galleta salada", "chicken": "pollo",
    "inch": "pulgada", "yields": "rinde", "chopped": "picado", "diced": "en cubos", "sliced": "en rebanadas",
    "whole": "entero", "shredded": "rallado", "mashed": "puré", "raw": "crudo", "cooked": "cocido",
    "with": "con", "without": "sin", "and": "y", "or": "o", "stalk": "tallo", "clove": "diente", "pat": "porción",
    "head": "cabeza", "bunch": "atado", "sprig": "ramita", "spear": "lanza", "pod": "vaina", "egg": "huevo",
    "fruit": "fruta", "bag": "bolsa", "box": "caja", "bottle": "botella", "loaf": "pan", "roll": "pancito",
    "muffin": "muffin", "pie": "pie", "cake": "torta", "wedge": "gajo", "strip": "tira", "strips": "tiras",
    "link": "unidad", "sausage": "salchicha", "bun": "pan", "tortilla": "tortilla", "cube": "cubo",
    "dash": "pizca", "pinch": "pizca", "drop": "gota", "liter": "litro", "milliliter": "mililitro",
    "gallon": "galón", "pint": "pinta", "envelope": "sobre", "individual": "individual", "boneless": "sin hueso",
    "bone": "hueso", "skin": "piel", "meat": "carne", "only": "solo", "yield": "rendimiento", "approx": "aprox.",
    "about": "aprox.", "each": "cada uno", "half": "mitad", "quarter": "cuarto", "lean": "magro", "fat": "grasa",
}


def load_corpus(con):
    seg = collections.defaultdict(collections.Counter)
    word = collections.defaultdict(collections.Counter)
    for en, es in con.execute("SELECT name_original, name FROM foods WHERE source_id LIKE 'usda%' "
                              "AND review_status='heredado' AND name_original IS NOT NULL"):
        a, b = en.split(", "), es.split(", ")
        if len(a) != len(b):
            continue
        for x, y in zip(a, b):
            seg[x.lower()][y] += 1
            if " " not in x:
                word[x.lower()][y.lower()] += 1
    return ({k: v.most_common(1)[0][0] for k, v in seg.items()},
            {k: v.most_common(1)[0][0] for k, v in word.items()})


class Translator:
    def __init__(self, con):
        self.seg, self.word = load_corpus(con)
        with open(GLOSSARY, encoding="utf-8") as fh:
            self.glossary = {r["en"].lower(): r["es"] for r in csv.DictReader(fh)}

    def segment(self, s):
        """Devuelve (texto, traducido_ok)."""
        low = s.lower().strip()
        if not low:
            return s, True
        for table in (self.glossary, self.seg):
            if low in table:
                return table[low], True
        if low in BRANDS:
            return s.strip(), True
        m = PIZZA.match(low)
        if m:
            brand = next(b for b in BRANDS if low.startswith(b))
            return f'pizza de {PIZZA_ES[m.group(3)]} de {m.group(2)}" ({s[:len(brand)]})', True
        m = re.match(r"^(.*?)\s*(\([^()]*\))$", s.strip())
        if m and m.group(1):
            a, ok1 = self.segment(m.group(1))
            b, ok2 = self.segment(m.group(2))
            return f"{a} {b}", ok1 and ok2
        if low.startswith("(") and low.endswith(")"):
            inner, ok = self.segment(s.strip()[1:-1])
            return f"({inner})", ok
        for prefix, es in (("with ", "con "), ("without ", "sin "), ("and ", "y "), ("in ", "en "), ("from ", "de ")):
            if low.startswith(prefix):
                rest, ok = self.segment(s.strip()[len(prefix):])
                return es + rest, ok
        if "; " in low:
            parts = [self.segment(p) for p in s.split("; ")]
            return "; ".join(p[0] for p in parts), all(p[1] for p in parts)
        for sep, es in ((" with ", " con "), (" without ", " sin "), (" on ", " en "), (" in ", " en ")):
            if sep in low:
                i = low.index(sep)
                a, ok1 = self.segment(s.strip()[:i])
                b, ok2 = self.segment(s.strip()[i + len(sep):])
                return a + es + b, ok1 and ok2
        if " and " in low:
            parts = [self.segment(p) for p in re.split(r"(?i) and ", s)]
            return " y ".join(p[0] for p in parts), all(p[1] for p in parts)
        if " " not in low and low in self.word:
            return self.word[low], True
        return s.strip(), False

    def name(self, en):
        segs = en.split(", ")
        parts = [self.segment(p) for p in segs]
        fixed = []
        for i, ((es, _), src) in enumerate(zip(parts, segs)):
            # Mayúscula inicial solo al comienzo del nombre (salvo marcas/siglas en mayúsculas).
            if i > 0 and src[:1].islower() and es[:1].isupper() and es[1:2].islower():
                es = es[:1].lower() + es[1:]
            fixed.append(es)
        text = ", ".join(fixed)
        return text[:1].upper() + text[1:], all(p[1] for p in parts)

    def portion(self, label):
        out = label
        for en in sorted(UNITS, key=len, reverse=True):
            out = re.sub(rf"(?<![\w-]){re.escape(en)}(?![\w-])", UNITS[en], out, flags=re.I)
        def repl(m):
            w = m.group(0)
            return self.word.get(w.lower(), w)
        return re.sub(r"[A-Za-z][A-Za-z'-]+", repl, out)


def run(db_path):
    con = sqlite3.connect(db_path)
    tr = Translator(con)
    stats = collections.Counter()
    for fid, en in con.execute("SELECT id, name_original FROM foods WHERE review_status IN "
                               "('pendiente_traduccion','traduccion_automatica','traduccion_parcial')").fetchall():
        es, ok = tr.name(en)
        status = "traduccion_automatica" if ok else "traduccion_parcial"
        con.execute("UPDATE foods SET name=?, review_status=? WHERE id=?", (es, status, fid))
        stats[status] += 1
    for fid, label in con.execute("SELECT food_id, unit_name FROM food_portions WHERE unit_name_es IS NULL").fetchall():
        con.execute("UPDATE food_portions SET unit_name_es=? WHERE food_id=? AND unit_name=?",
                    (tr.portion(label), fid, label))
        stats["porciones_traducidas"] += 1
    con.commit()
    con.close()
    return dict(stats)


if __name__ == "__main__":
    for k, v in run(sys.argv[1]).items():
        print(f"{k}\t{v}")
