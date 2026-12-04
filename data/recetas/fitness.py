"""Recetas fitness (texto original, armado con ayuda de IA). PROPUESTAS PENDIENTES DE REVISIÓN (MASTER_SPEC §16).

Se arman combinando piezas escritas a mano (una proteína preparada de cierta forma + un acompañamiento + pasos),
como se hace en la preparación de comidas de la semana ("meal prep"). Estilos comunes en Chile y Latinoamérica:
a la plancha, saltado peruano, a la mexicana, chimichurri argentino, anticucho, ceviche, etc.

- Las cantidades se escriben POR PORCIÓN y se multiplican por el número de porciones.
- Legumbres, arroz, fideos, cuscús y mote en peso SECO; quinoa_coc es quínoa ya cocida; jurel y atún en conserva escurridos.
- NO se escriben valores nutricionales: la app (y scripts/tabla_nutricional_recetas.py) los calcula desde el catálogo.
- Mismo formato de tupla que propias.py: (id, nombre, momento, porciones, min_prep, min_coc, cocina, "clave:g, ...", [pasos], nota)
"""
import re
import unicodedata

COCINA = "fitness"


def slug(t):
    t = unicodedata.normalize("NFD", t.lower())
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]+", "-", t).strip("-")[:70]


def mezcla(*partes, porciones=1):
    """Suma ingredientes 'clave:g, ...' (por porción) y multiplica por las porciones."""
    tot = {}
    for p in partes:
        for x in p.split(","):
            if not x.strip():
                continue
            k, g = (y.strip() for y in x.split(":"))
            tot[k] = tot.get(k, 0) + float(g)
    out = []
    for k, g in tot.items():
        v = g * porciones
        v = round(v) if v >= 2 else round(v, 1)
        out.append(f"{k}:{v:g}")
    return ", ".join(out)


R = []
_nombres = set()


def agrega(nombre, momento, porciones, prep, coc, ing, pasos, nota):
    if nombre in _nombres:
        raise ValueError("nombre repetido en fitness.py: " + nombre)
    _nombres.add(nombre)
    R.append(("fit-" + slug(nombre), nombre, momento, porciones, prep, coc, COCINA, ing, pasos, nota))


# =====================================================================================
# A. PLATOS PARA LA SEMANA: proteína preparada + acompañamiento (4 porciones, almuerzo o cena)
# =====================================================================================
PROTES = [
    # (nombre, ingredientes por porción, pasos, min_prep, min_coc)
    ("Pechuga de pollo al limón y orégano", "pollo_pechuga:150, limon:10, ajo:2, oregano:0.5, aceite:4, sal:1",
     ["Adoba el pollo con limón, ajo, orégano y sal por 10 minutos.", "Cocínalo a la plancha 5 a 6 minutos por lado."], 12, 12),
    ("Pollo al ají de color y comino", "pollo_pechuga:150, aji_color:1, comino:0.5, ajo:2, aceite:4, sal:1",
     ["Frota el pollo con ají de color, comino, ajo y sal.", "Cocínalo a la plancha 5 a 6 minutos por lado."], 10, 12),
    ("Pollo a la mexicana", "pollo_pechuga:150, tomate:80, cebolla:40, pimenton:40, comino:0.5, aceite:4, sal:1",
     ["Corta el pollo en tiras y saltéalo 6 minutos.", "Agrega cebolla, pimentón, tomate y comino; cocina 5 minutos."], 12, 12),
    ("Pollo al curry", "pollo_pechuga:150, yogur_griego:50, curry:1.5, cebolla:40, ajo:2, aceite:4, sal:1",
     ["Dora el pollo en cubos con cebolla y ajo.", "Agrega el curry y 50 ml de agua, 6 minutos.", "Fuera del fuego, incorpora el yogur."], 10, 15),
    ("Pollo saltado", "pollo_pechuga:150, tomate:80, cebolla:60, soya:8, vinagre:4, cilantro:2, aceite:4, sal:0.5",
     ["Saltea el pollo en tiras a fuego alto 5 minutos.", "Agrega cebolla en pluma y tomate en gajos, 2 minutos.", "Termina con soya, vinagre y cilantro."], 12, 10),
    ("Pollo a la mostaza y miel al horno", "pollo_pechuga:150, mostaza:8, miel:5, ajo:2, sal:1",
     ["Mezcla mostaza, miel, ajo y sal y unta el pollo.", "Hornea 20 minutos a 200 °C."], 8, 20),
    ("Anticuchos de pollo", "pollo_pechuga:150, pimenton:50, aji_color:1, comino:0.5, vinagre:5, ajo:2, aceite:3, sal:1",
     ["Adoba cubos de pollo con ají de color, comino, vinagre, ajo y sal 20 minutos.", "Arma brochetas con pimentón y cocínalas a la plancha 10 minutos."], 25, 10),
    ("Pollo al ajillo y cilantro", "pollo_pechuga:150, ajo:5, cilantro:3, limon:5, aceite:5, sal:1",
     ["Dora el ajo laminado en el aceite.", "Agrega el pollo en cubos y saltea 8 minutos.", "Termina con limón y cilantro."], 8, 12),
    ("Trutro de pollo asado al pimentón", "pollo_trutro:170, pimenton:60, cebolla:40, aji_color:1, ajo:2, sal:1",
     ["Retira la piel del trutro y adóbalo con ají de color, ajo y sal.", "Hornéalo con pimentón y cebolla 40 minutos a 200 °C."], 10, 40),
    ("Albóndigas de pollo al horno", "pollo_molido:150, avena:10, clara:20, cebolla:20, perejil:2, sal:1",
     ["Mezcla el pollo con avena, clara, cebolla rallada, perejil y sal.", "Forma albóndigas y hornéalas 18 minutos a 200 °C."], 15, 18),
    ("Hamburguesas de pavo y avena", "pavo_molido:150, avena:10, cebolla:20, ajo:2, comino:0.5, sal:1",
     ["Mezcla el pavo con avena, cebolla, ajo, comino y sal; forma hamburguesas.", "Cocínalas a la plancha 5 minutos por lado."], 10, 10),
    ("Pavo molido a la boloñesa", "pavo_molido:130, salsa_tomate:100, cebolla:40, zanahoria:40, oregano:0.5, aceite:3, sal:1",
     ["Sofríe cebolla y zanahoria rallada.", "Agrega el pavo y dóralo; suma la salsa y el orégano, 12 minutos."], 10, 18),
    ("Picadillo de pavo al comino", "pavo_molido:140, tomate:60, pimenton:40, cebolla:30, comino:0.5, cilantro:2, aceite:3, sal:1",
     ["Dora el pavo con cebolla y comino.", "Agrega pimentón y tomate picados, 8 minutos; termina con cilantro."], 10, 15),
    ("Posta al chimichurri", "vacuno_posta:130, perejil:5, ajo:2, oregano:0.5, vinagre:4, aceite_oliva:5, sal:1",
     ["Pica perejil y ajo y mézclalos con orégano, vinagre, aceite y sal (chimichurri).", "Cocina la carne a la plancha 3 a 4 minutos por lado y sírvela con el chimichurri."], 10, 8),
    ("Lomo saltado de posta", "vacuno_posta:130, tomate:80, cebolla:60, soya:8, vinagre:4, cilantro:2, aceite:4, sal:0.5",
     ["Saltea la carne en tiras a fuego muy alto 3 minutos.", "Agrega cebolla en pluma y tomate, 2 minutos.", "Termina con soya, vinagre y cilantro."], 12, 8),
    ("Carne desmechada criolla", "vacuno_posta:130, pimenton:50, tomate:60, cebolla:40, comino:0.5, ajo:2, sal:1",
     ["Cuece la carne en agua con sal 60 minutos y desmenúzala.", "Sofríe cebolla, ajo, pimentón y tomate con comino; agrega la carne 5 minutos."], 15, 70),
    ("Pino magro de carne", "vacuno_molido:130, cebolla:80, comino:0.5, aji_color:1, oregano:0.5, aceite:3, sal:1",
     ["Sofríe la cebolla picada a fuego bajo 10 minutos.", "Agrega la carne con comino, ají de color, orégano y sal; cocina 8 minutos."], 10, 20),
    ("Chili de carne magra", "vacuno_molido:120, tomate:80, pimenton:40, cebolla:40, comino:0.5, aji_color:1, ajo:2, sal:1",
     ["Dora la carne con cebolla, ajo, comino y ají de color.", "Agrega pimentón y tomate picados; cocina 15 minutos."], 10, 20),
    ("Anticuchos de vacuno", "vacuno_posta:130, aji_color:1, comino:0.5, vinagre:5, ajo:2, aceite:3, sal:1",
     ["Adoba cubos de carne con ají de color, comino, vinagre, ajo y sal 30 minutos.", "Arma brochetas y cocínalas a la plancha 6 a 8 minutos."], 35, 8),
    ("Lomo de cerdo a la mostaza", "cerdo_lomo:140, mostaza:8, ajo:2, aceite:3, sal:1",
     ["Unta los medallones con mostaza, ajo y sal.", "Cocínalos a la plancha 4 a 5 minutos por lado."], 8, 10),
    ("Cerdo al ajo y limón al horno", "cerdo_lomo:140, ajo:4, limon:10, oregano:0.5, sal:1",
     ["Adoba el lomo con ajo, limón, orégano y sal.", "Hornéalo 25 minutos a 200 °C y córtalo en rodajas."], 10, 25),
    ("Merluza al limón y perejil", "merluza:170, limon:10, perejil:2, aceite:4, sal:1",
     ["Sazona la merluza con sal.", "Cocínala a la plancha 3 a 4 minutos por lado; termina con limón y perejil."], 5, 8),
    ("Merluza al horno al orégano", "merluza:170, tomate:100, cebolla:30, oregano:0.5, aceite:4, sal:1",
     ["Pon la merluza en una fuente con el tomate y la cebolla en rodajas.", "Agrega orégano, sal y aceite; hornea 18 minutos a 200 °C."], 8, 18),
    ("Reineta al ajo", "reineta:170, ajo:3, limon:8, aceite:4, sal:1",
     ["Sazona la reineta con ajo, limón y sal.", "Cocínala a la plancha 3 a 4 minutos por lado."], 5, 8),
    ("Reineta en salsa de pimentón", "reineta:170, pimenton:80, cebolla:30, ajo:2, leche:40, aceite:4, sal:1",
     ["Sofríe cebolla, ajo y pimentón y muélelos con la leche.", "Cocina la reineta en la salsa, tapada, 8 minutos."], 10, 15),
    ("Salmón al limón", "salmon:130, limon:10, sal:1",
     ["Sazona el salmón con sal.", "Cocínalo a la plancha 4 minutos por lado, primero por la piel; termina con limón."], 3, 8),
    ("Salmón al horno a la mostaza", "salmon:130, mostaza:6, ajo:2, sal:1",
     ["Unta el salmón con mostaza, ajo y sal.", "Hornéalo 15 minutos a 200 °C."], 5, 15),
    ("Jurel salteado a la chilena", "jurel:120, cebolla:50, tomate:80, aceite:3, oregano:0.5, sal:0.5",
     ["Sofríe la cebolla en pluma.", "Agrega el tomate y el jurel en trozos; cocina 4 minutos con orégano."], 5, 8),
    ("Tortitas de atún y avena al horno", "atun:120, avena:15, clara:30, cebolla:20, perejil:2, sal:0.5",
     ["Mezcla el atún con avena, clara, cebolla, perejil y sal.", "Forma tortitas y hornéalas 15 minutos a 200 °C."], 10, 15),
    ("Congrio al cilantro", "congrio:170, cilantro:3, limon:10, ajo:2, aceite:4, sal:1",
     ["Sazona el congrio con ajo y sal.", "Cocínalo a la plancha 4 minutos por lado; termina con limón y cilantro."], 5, 8),
    ("Camarones al ajillo", "camaron:150, ajo:5, aceite:5, perejil:2, limon:5, sal:0.5",
     ["Dora el ajo laminado en el aceite.", "Agrega los camarones 3 minutos; termina con perejil y limón."], 5, 6),
    ("Camarones salteados al pimentón", "camaron:150, pimenton:80, cebolla:30, aji_color:0.5, aceite:4, sal:0.5",
     ["Saltea cebolla y pimentón 4 minutos.", "Agrega los camarones y el ají de color, 3 minutos."], 8, 8),
    ("Tofu salteado a la soya", "tofu:150, soya:8, cebollin:5, ajo:2, aceite:4",
     ["Corta el tofu en cubos y dóralo en el aceite 8 minutos.", "Agrega ajo, soya y cebollín, 1 minuto."], 5, 10),
    ("Tofu horneado al pimentón", "tofu:150, pimenton:1, ajo:2, soya:5, aceite:4",
     ["Mezcla el tofu en cubos con pimentón en polvo, ajo, soya y aceite.", "Hornéalo 25 minutos a 200 °C."], 5, 25),
    ("Merluza en salsa verde", "merluza:170, perejil:6, ajo:2, cebolla:30, leche:30, maicena:2, aceite:4, sal:1",
     ["Sofríe cebolla y ajo; agrega leche con maicena y perejil picado.", "Cocina la merluza en la salsa, tapada, 8 minutos."], 8, 12),
    ("Pollo al jugo", "pollo_pechuga:150, cebolla:50, zanahoria:50, ajo:2, oregano:0.5, aceite:3, sal:1",
     ["Dora el pollo en trozos y agrega cebolla, zanahoria, ajo y orégano.", "Suma 100 ml de agua y cocina tapado 15 minutos."], 10, 20),
    ("Salmón en salsa de yogur y cilantro", "salmon:130, yogur_griego:40, cilantro:3, limon:5, ajo:1, sal:1",
     ["Cocina el salmón a la plancha 4 minutos por lado.", "Mezcla el yogur con cilantro, limón y ajo y sírvelo encima."], 5, 8),
]

ACOMP = [
    # (nombre, ingredientes por porción, pasos)
    ("arroz integral y brócoli", "arroz_int:60, brocoli:150",
     ["Cuece el arroz integral 35 minutos.", "Cocina el brócoli al vapor 5 minutos."]),
    ("quínoa y zapallo italiano", "quinoa_coc:150, zapallo_italiano:150, aceite:2",
     ["Calienta la quínoa cocida.", "Saltea el zapallo italiano en rodajas 5 minutos."]),
    ("camote al horno y ensalada verde", "camote:200, lechuga:60, pepino:60, limon:5",
     ["Hornea el camote en cubos 25 minutos a 200 °C.", "Mezcla lechuga y pepino con limón."]),
    ("papas cocidas y ensalada chilena", "papa:200, tomate:120, cebolla:20, cilantro:2",
     ["Cuece las papas 20 minutos.", "Mezcla tomate y cebolla en pluma con cilantro."]),
    ("arroz y porotos verdes", "arroz:60, porotos_verdes:150",
     ["Cuece el arroz 18 minutos.", "Cuece los porotos verdes 6 minutos."]),
    ("fideos integrales y espinaca", "fideos_int:70, espinaca:80, ajo:1",
     ["Cuece los fideos integrales.", "Saltea la espinaca con ajo 2 minutos."]),
    ("puré de zapallo y ensalada de repollo", "zapallo:250, repollo:100, zanahoria:50, limon:5",
     ["Cuece el zapallo y muélelo.", "Mezcla repollo fino y zanahoria rallada con limón."]),
    ("cuscús y verduras salteadas", "cuscus:60, pimenton:80, zapallo_italiano:80, cebolla:30",
     ["Hidrata el cuscús con agua hirviendo 5 minutos.", "Saltea pimentón, zapallo italiano y cebolla 6 minutos."]),
    ("mote y ensalada de tomate", "mote:60, tomate:150, cebollin:5",
     ["Cuece el mote 25 minutos.", "Corta el tomate y mézclalo con cebollín."]),
    ("choclo y ensalada de lechuga", "choclo:150, lechuga:80, tomate:80",
     ["Cuece el choclo 8 minutos.", "Mezcla lechuga y tomate."]),
    ("arroz integral y coliflor al horno", "arroz_int:60, coliflor:180, aceite:2",
     ["Cuece el arroz integral 35 minutos.", "Hornea la coliflor en ramitos 20 minutos a 200 °C."]),
    ("papas al horno y espárragos", "papa:200, esparrago:120, aceite:3",
     ["Hornea las papas en gajos 30 minutos a 210 °C.", "Cocina los espárragos a la plancha 5 minutos."]),
    ("puré de coliflor y brócoli", "coliflor:200, brocoli:120, leche:30",
     ["Cuece la coliflor y muélela con la leche.", "Cocina el brócoli al vapor 5 minutos."]),
    ("porotos negros y arroz", "porotos_negros:40, arroz:40, cilantro:2",
     ["Cuece los porotos remojados 45 minutos (o usa porotos ya cocidos).", "Cuece el arroz y mézclalo con los porotos y cilantro."]),
    ("camote y espinaca salteada", "camote:180, espinaca:80, ajo:1",
     ["Cuece el camote en cubos 15 minutos.", "Saltea la espinaca con ajo 2 minutos."]),
    ("lentejas y ensalada de pepino", "lentejas:50, pepino:120, limon:5",
     ["Cuece las lentejas 25 minutos con sal.", "Corta el pepino y alíñalo con limón."]),
]

for i, (pn, ping, ppasos, pprep, pcoc) in enumerate(PROTES):
    for t in range(5):
        an, aing, apasos = ACOMP[(i * 5 + t * 3) % len(ACOMP)]
        momento = "almuerzo" if (i + t) % 2 == 0 else "cena"
        nombre = f"{pn} con {an}"
        pasos = ppasos + apasos + ["Reparte en 4 platos o potes: dura 3 días en el refrigerador."]
        agrega(nombre, momento, 4, pprep + 5, max(pcoc, 20), mezcla(ping, aing, porciones=4), pasos,
               "Plato para la semana: proteína magra, carbohidrato y verdura.")

# =====================================================================================
# B. BOWLS LATINOS (2 porciones)
# =====================================================================================
PROT_BOWL = [
    ("pollo", "pollo_pechuga:130, aceite:3, sal:0.5", "Cocina el pollo a la plancha y córtalo en tiras."),
    ("atún", "atun:110", "Escurre el atún."),
    ("salmón", "salmon:110, sal:0.5", "Cocina el salmón a la plancha 4 minutos por lado y desmenúzalo."),
    ("camarones", "camaron:130, ajo:2, aceite:3", "Saltea los camarones con ajo 3 minutos."),
    ("pavo", "pavo_molido:130, comino:0.5, aceite:3, sal:0.5", "Dora el pavo con comino y sal."),
    ("huevo", "huevo:100", "Cuece los huevos 9 minutos y córtalos en cuartos."),
    ("tofu", "tofu:150, soya:5, aceite:3", "Dora el tofu en cubos y agrega la soya."),
    ("carne", "vacuno_posta:120, aceite:3, sal:0.5", "Cocina la carne a la plancha y córtala en tiras."),
]
BASES_BOWL = [
    ("Burrito bowl de", "arroz:50, porotos_negros:35, choclo:60, tomate:80, palta:40, cilantro:2, limon:5",
     ["Cuece el arroz y los porotos (o usa porotos ya cocidos).", "Arma el bowl con arroz, porotos, choclo, tomate y palta; termina con cilantro y limón."], "mexicano"),
    ("Bowl peruano de", "quinoa_coc:130, camote:120, choclo:50, cebolla:20, limon:10, cilantro:2",
     ["Cuece el camote en cubos 15 minutos.", "Arma el bowl con quínoa, camote, choclo y cebolla en pluma con limón y cilantro."], "peruano"),
    ("Bowl chileno de", "mote:50, tomate:100, porotos_verdes:80, cebollin:4, aceite_oliva:4",
     ["Cuece el mote 25 minutos y los porotos verdes 6 minutos.", "Arma el bowl con mote, porotos verdes, tomate y cebollín; aliña con aceite."], "chileno"),
    ("Bowl asiático de", "arroz:55, repollo:80, zanahoria:50, pepino:60, soya:5, cebollin:4",
     ["Cuece el arroz.", "Arma el bowl con arroz, repollo fino, zanahoria rallada y pepino; aliña con soya y cebollín."], "asiático"),
    ("Bowl colombiano de", "arroz:50, porotos_negros:30, platano:60, palta:30, tomate:60, cilantro:2",
     ["Cuece el arroz y los porotos (o usa porotos ya cocidos); dora el plátano en rodajas sin aceite.", "Arma el bowl con arroz, porotos, plátano, palta y tomate con cilantro."], "colombiano"),
    ("Bowl mediterráneo de", "cuscus:50, pepino:80, tomate:80, yogur_griego:40, limon:5, aceite_oliva:4",
     ["Hidrata el cuscús con agua hirviendo 5 minutos.", "Arma el bowl con cuscús, pepino y tomate; agrega yogur con limón."], "mediterráneo"),
]
for b, (bn, bing, bpasos, estilo) in enumerate(BASES_BOWL):
    for j, (prn, pring, prpaso) in enumerate(PROT_BOWL):
        if (b, j) in {(5, 7), (2, 6)}:   # combinaciones poco naturales
            continue
        momento = "almuerzo" if (b + j) % 2 == 0 else "cena"
        agrega(f"{bn} {prn}", momento, 2, 15, 25, mezcla(bing, pring, porciones=2), [prpaso] + bpasos,
               f"Bowl de estilo {estilo}, alto en proteína.")

# =====================================================================================
# C. ENSALADAS PROTEICAS (2 porciones)
# =====================================================================================
PROT_ENS = {
    "pollo": ("pollo", "pollo_pechuga:120, sal:0.5", "Cocina el pollo a la plancha y córtalo en cubos."),
    "atun": ("atún", "atun:100", "Escurre el atún."),
    "camaron": ("camarones", "camaron:120", "Cuece los camarones 2 minutos en agua hirviendo."),
    "huevo": ("huevo", "huevo:100", "Cuece los huevos 9 minutos."),
    "salmon": ("salmón", "salmon:100, sal:0.5", "Cocina el salmón a la plancha y desmenúzalo."),
    "pavo": ("pavo", "pavo_molido:120, comino:0.5, sal:0.5", "Dora el pavo con comino y sal."),
    "tofu": ("tofu", "tofu:130, soya:4", "Dora el tofu en cubos con la soya."),
    "jurel": ("jurel", "jurel:110", "Escurre el jurel y sepáralo en trozos."),
    "queso": ("queso fresco", "queso_fresco:80", "Corta el queso en cubos."),
    "garbanzos": ("garbanzos", "garbanzos_conserva:120", "Enjuaga los garbanzos."),
}
ENSALADAS = [
    ("Ensalada César liviana con", "lechuga:120, parmesano:8, yogur_griego:40, limon:8, ajo:1, pan_int:25",
     "Tuesta el pan en cubos y mezcla el yogur con limón, ajo y parmesano.", ["pollo", "atun", "camaron", "huevo", "salmon", "pavo"]),
    ("Ensalada de quínoa con", "quinoa_coc:120, tomate:80, pepino:80, cebolla:15, limon:8, aceite_oliva:5",
     "Mezcla la quínoa con tomate, pepino y cebolla; aliña con limón y aceite.", ["pollo", "atun", "camaron", "huevo", "salmon", "tofu", "garbanzos"]),
    ("Ensalada griega con", "tomate:100, pepino:100, cebolla:15, aceitunas:15, queso_fresco:30, oregano:0.5, aceite_oliva:5",
     "Mezcla tomate, pepino, cebolla, aceitunas y queso; aliña con orégano y aceite.", ["pollo", "atun", "huevo", "tofu", "garbanzos"]),
    ("Ensalada de repollo y zanahoria con", "repollo:120, zanahoria:60, limon:8, aceite:4",
     "Corta el repollo fino, ralla la zanahoria y aliña con limón y aceite.", ["pollo", "atun", "jurel", "pavo"]),
    ("Ensalada de lentejas y tomate con", "lentejas:40, tomate:100, cebolla:15, cilantro:2, limon:8, aceite_oliva:4",
     "Cuece las lentejas 25 minutos, enfríalas y mézclalas con tomate, cebolla y cilantro.", ["huevo", "atun", "pollo", "queso"]),
    ("Ensalada de palta y tomate con", "palta:50, tomate:120, lechuga:60, limon:8, cilantro:2",
     "Mezcla lechuga, tomate y palta en cubos con limón y cilantro.", ["camaron", "pollo", "atun", "pavo", "huevo"]),
    ("Ensalada de papas y porotos verdes con", "papa:150, porotos_verdes:100, cebollin:4, limon:8, aceite_oliva:4",
     "Cuece las papas y los porotos verdes; enfría y aliña con limón, aceite y cebollín.", ["atun", "camaron", "pollo", "salmon", "jurel"]),
    ("Ensalada de pepino y choclo con", "pepino:120, choclo:80, tomate:60, limon:8, aceite_oliva:4",
     "Mezcla pepino, choclo y tomate; aliña con limón y aceite.", ["pollo", "atun", "camaron", "tofu"]),
]
for e, (en, eing, epaso, prots) in enumerate(ENSALADAS):
    for j, pk in enumerate(prots):
        prn, pring, prpaso = PROT_ENS[pk]
        agrega(f"{en} {prn}", "cena" if (e + j) % 3 else "almuerzo", 2, 15, 15, mezcla(eing, pring, porciones=2),
               [prpaso, epaso, "Sirve con la proteína encima."], "Ensalada completa: proteína, verdura y algo de carbohidrato.")

# =====================================================================================
# D. WRAPS, TACOS Y QUESADILLAS (2 porciones)
# =====================================================================================
PROT_WRAP = [
    ("pollo", "pollo_pechuga:120, comino:0.5, aceite:3, sal:0.5", "Cocina el pollo en tiras con comino y sal."),
    ("pavo", "pavo_molido:120, comino:0.5, aceite:3, sal:0.5", "Dora el pavo con comino y sal."),
    ("atún", "atun:100", "Escurre el atún."),
    ("carne", "vacuno_posta:110, aji_color:0.5, aceite:3, sal:0.5", "Cocina la carne en tiras con ají de color y sal."),
    ("camarones", "camaron:120, ajo:2, aceite:3", "Saltea los camarones con ajo 3 minutos."),
    ("porotos negros y huevo", "porotos_negros:30, huevo:50, comino:0.5", "Usa porotos ya cocidos con comino y agrega un huevo revuelto."),
]
FORMATOS = [
    ("Wrap integral de", "tortilla:60, lechuga:30, tomate:50, yogur_griego:25",
     "Unta la tortilla con yogur y rellénala con la proteína, lechuga y tomate; enrolla.", "cena"),
    ("Tacos de", "tortilla:60, repollo:40, cebolla:15, cilantro:2, limon:5",
     "Calienta las tortillas y rellénalas con la proteína, repollo, cebolla y cilantro con limón.", "cena"),
    ("Quesadilla fit de", "tortilla:60, queso_fresco:30, pimenton:30",
     "Rellena la tortilla con la proteína, el queso y el pimentón; dórala 2 minutos por lado.", "cena"),
    ("Pan pita relleno de", "pan_pita:60, pepino:40, tomate:40, yogur_griego:25",
     "Abre el pan pita y rellénalo con la proteína, pepino, tomate y yogur.", "almuerzo"),
    ("Tacos de lechuga con", "lechuga:60, tomate:50, palta:30, limon:5",
     "Usa hojas grandes de lechuga como tortilla y rellénalas con la proteína, tomate y palta.", "cena"),
]
for f, (fn, fing, fpaso, fm) in enumerate(FORMATOS):
    for j, (prn, pring, prpaso) in enumerate(PROT_WRAP):
        agrega(f"{fn} {prn}", fm, 2, 10, 10, mezcla(fing, pring, porciones=2), [prpaso, fpaso],
               "Rápido y alto en proteína.")

# =====================================================================================
# E. SOPAS Y CREMAS CON PROTEÍNA (4 porciones, cena)
# =====================================================================================
SOPAS = [
    ("Sopa de verduras", "zanahoria:60, zapallo:80, apio:30, porotos_verdes:50, cebolla:25",
     "Cuece las verduras picadas en 1,2 litros de agua 15 minutos."),
    ("Crema de zapallo", "zapallo:250, cebolla:25, leche:50",
     "Cuece el zapallo con la cebolla en 800 ml de agua 15 minutos y muélelo con la leche."),
    ("Crema de brócoli", "brocoli:200, papa:60, cebolla:25, leche:50",
     "Cuece brócoli, papa y cebolla en 800 ml de agua 12 minutos y muele con la leche."),
    ("Sopa de quínoa", "quinoa_coc:80, zanahoria:50, zapallo:60, acelga:40, cebolla:25",
     "Cuece las verduras en 1,2 litros de agua 12 minutos y agrega la quínoa cocida."),
    ("Crema de coliflor", "coliflor:220, cebolla:25, leche:50",
     "Cuece la coliflor y la cebolla en 800 ml de agua 15 minutos y muele con la leche."),
    ("Crema de zapallo italiano", "zapallo_italiano:250, papa:50, cebolla:25, leche:50",
     "Cuece zapallo italiano, papa y cebolla en 700 ml de agua 12 minutos y muele con la leche."),
]
PROT_SOPA = [
    ("pollo desmenuzado", "pollo_pechuga:110, sal:1", "Cuece el pollo en el mismo caldo y desmenúzalo al final."),
    ("albóndigas de pavo", "pavo_molido:110, avena:8, sal:1", "Forma albóndigas pequeñas con pavo, avena y sal y cuécelas en la sopa 10 minutos."),
    ("merluza", "merluza:130, sal:1", "Agrega la merluza en trozos los últimos 6 minutos."),
    ("huevo", "huevo:75, sal:1", "Agrega los huevos batidos en hilo, revolviendo, al final."),
    ("lentejas", "lentejas:40, sal:1", "Cuece las lentejas 25 minutos aparte y súmalas a la sopa."),
]
for s_, (sn, sing, spaso) in enumerate(SOPAS):
    for j, (prn, pring, prpaso) in enumerate(PROT_SOPA):
        agrega(f"{sn} con {prn}", "cena", 4, 10, 25, mezcla(sing, pring, "aceite:2", porciones=4), [spaso, prpaso],
               "Cena liviana y con proteína.")

# =====================================================================================
# F. DESAYUNOS
# =====================================================================================
RELLENOS = [("espinaca y tomate", "espinaca:40, tomate:50"), ("champiñones y pimentón", "champinon:60, pimenton:40"),
            ("pavo y queso fresco", "pavo_molido:50, queso_fresco:25"), ("jamón y espinaca", "jamon:30, espinaca:40"),
            ("zapallo italiano y cebollín", "zapallo_italiano:80, cebollin:5"), ("brócoli y queso", "brocoli:60, queso_gouda:20"),
            ("tomate y albahaca", "tomate:70, albahaca:2"), ("atún y cebollín", "atun:50, cebollin:5"),
            ("pollo y pimentón", "pollo_pechuga:60, pimenton:40"), ("choclo y queso fresco", "choclo:50, queso_fresco:25"),
            ("acelga y cebolla", "acelga:60, cebolla:25"), ("porotos negros y tomate", "porotos_negros:20, tomate:50, comino:0.3"),
            ("salmón y cebollín", "salmon:50, cebollin:5"), ("palta y tomate", "palta:40, tomate:50"),
            ("champiñones y espinaca", "champinon:60, espinaca:40")]
for nombre_r, ing_r in RELLENOS:
    agrega(f"Omelette de claras con {nombre_r}", "desayuno", 1, 5, 8, mezcla("clara:120, huevo:50, aceite:2, sal:0.5", ing_r),
           ["Saltea el relleno 3 minutos (si lleva carne o pollo, cocínalo primero).", "Bate las claras con el huevo y la sal y cuájalas en sartén.",
            "Agrega el relleno, dobla y sirve."], "Desayuno alto en proteína y bajo en grasa.")

TOPS_PANQ = [("arándanos", "arandano:60"), ("frutillas", "frutilla:80"), ("plátano y canela", "platano:60, canela:0.5"),
             ("cacao", "cacao:5, platano:40"), ("manzana", "manzana:80, canela:0.5"), ("frambuesas", "frambuesa:60"),
             ("mango", "mango:80"), ("durazno", "durazno:90"), ("kiwi", "kiwi:70"), ("pera", "pera:90, canela:0.5"),
             ("cottage y miel", "cottage:60, miel:5"), ("yogur griego y nueces", "yogur_griego:60, nueces:8")]
for nombre_t, ing_t in TOPS_PANQ:
    agrega(f"Panqueques proteicos de avena con {nombre_t}", "desayuno", 1, 5, 8,
           mezcla("avena:40, clara:90, leche:40, polvo_hornear:2, aceite:2", ing_t),
           ["Muele la avena y mézclala con las claras, la leche y el polvo de hornear.", "Cocina 3 panqueques en sartén 2 minutos por lado.",
            "Sirve con el acompañamiento."], "Las claras suben la proteína sin agregar grasa.")

TOPS_AVENA = [("plátano y canela", "platano:80, canela:0.5"), ("frutillas y chía", "frutilla:80, chia:6"),
              ("manzana y nueces", "manzana:80, nueces:8"), ("arándanos y almendras", "arandano:60, almendras:8"),
              ("cacao y frambuesas", "cacao:5, frambuesa:60"), ("pera y canela", "pera:90, canela:0.5"),
              ("mango y linaza", "mango:80, linaza:6"), ("durazno", "durazno:90"), ("kiwi y chía", "kiwi:70, chia:6"),
              ("pasas y canela", "pasas:15, canela:0.5"), ("damasco", "damasco:90"), ("mandarina", "mandarina:90"),
              ("piña", "pina:90"), ("uvas y nueces", "uva:70, nueces:8"), ("ciruelas", "ciruela:90")]
for nombre_t, ing_t in TOPS_AVENA:
    agrega(f"Avena proteica con {nombre_t}", "desayuno", 1, 3, 7, mezcla("avena:45, leche:200, clara:60", ing_t),
           ["Cuece la avena en la leche 4 minutos.", "Agrega las claras batidas y revuelve 2 minutos más, hasta que espese.",
            "Sirve con el acompañamiento."], "Más proteína sin cambiar el sabor.")

FRUTAS_BAT = [("plátano y cacao", "platano:100, cacao:5"), ("frutilla y plátano", "frutilla:80, platano:60"),
              ("arándanos", "arandano:90"), ("mango", "mango:110"), ("piña y espinaca", "pina:100, espinaca:25"),
              ("frambuesa", "frambuesa:90"), ("durazno y avena", "durazno:100, avena:20"), ("manzana y canela", "manzana:110, canela:0.5"),
              ("kiwi y plátano", "kiwi:70, platano:60"), ("pera y avena", "pera:100, avena:20"), ("cacao y avena", "cacao:6, avena:25"),
              ("frutilla y avena", "frutilla:100, avena:20"), ("mango y frutilla", "mango:70, frutilla:60"),
              ("plátano y nueces", "platano:90, nueces:10"), ("arándanos y avena", "arandano:70, avena:20"),
              ("damasco", "damasco:110"), ("sandía y frambuesa", "sandia:150, frambuesa:60"), ("uva y espinaca", "uva:90, espinaca:25"),
              ("ciruela y canela", "ciruela:100, canela:0.5"), ("plátano y linaza", "platano:100, linaza:6")]
for k, (nombre_f, ing_f) in enumerate(FRUTAS_BAT):
    base, texto = [("leche:200, yogur_griego:120", "leche y yogur griego"), ("leche:250, cottage:80", "leche y cottage"),
                   ("leche:150, ricota:80, yogur:80", "leche, ricota y yogur")][k % 3]
    agrega(f"Batido proteico de {nombre_f}", "desayuno", 1, 4, 0, mezcla(base, ing_f),
           ["Licúa todo 1 minuto, hasta que quede suave.", "Sirve de inmediato."], f"Proteína de {texto}, sin suplementos.")

TOSTADAS = [("cottage y tomate", "cottage:70, tomate:60, oregano:0.3"), ("huevo revuelto y espinaca", "huevo:100, espinaca:30, aceite:2"),
            ("atún y pepino", "atun:60, pepino:50, limon:3"), ("pavo y tomate", "pavo_molido:60, tomate:50, aceite:2"),
            ("ricota y frutillas", "ricota:60, frutilla:60"), ("queso fresco y pepino", "queso_fresco:50, pepino:60"),
            ("huevo duro y tomate", "huevo:100, tomate:60"), ("salmón y queso fresco", "salmon:50, queso_fresco:30"),
            ("hummus y huevo", "garbanzos_conserva:50, limon:3, huevo:50"), ("cottage y plátano", "cottage:70, platano:60, canela:0.3"),
            ("claras y champiñones", "clara:90, champinon:50, aceite:2"), ("porotos negros y huevo", "porotos_negros:20, huevo:50, tomate:40")]
for nombre_t, ing_t in TOSTADAS:
    agrega(f"Tostada integral con {nombre_t}", "desayuno", 1, 4, 5, mezcla("pan_int:60, sal:0.3", ing_t),
           ["Tuesta el pan.", "Prepara la cubierta (cocina el huevo, las claras, el pavo o el salmón si corresponde).", "Arma la tostada y sirve."],
           "Desayuno rápido con proteína.")

# =====================================================================================
# G. COLACIONES
# =====================================================================================
YOGUR_COMB = [("arándanos y linaza", "arandano:60, linaza:6"), ("frutillas y linaza", "frutilla:80, linaza:6"),
              ("plátano y canela", "platano:60, canela:0.5"), ("manzana y nueces", "manzana:70, nueces:8"),
              ("kiwi y chía", "kiwi:70, chia:6"), ("mango y chía", "mango:70, chia:6"), ("pera y canela", "pera:80, canela:0.5"),
              ("durazno y almendras", "durazno:80, almendras:8"), ("cacao y frambuesas", "cacao:4, frambuesa:60"),
              ("piña y linaza", "pina:80, linaza:6"), ("ciruelas y nueces", "ciruela:80, nueces:8"), ("uvas y avena", "uva:70, avena:15"),
              ("mandarina y chía", "mandarina:80, chia:6"), ("damasco y avena", "damasco:80, avena:15"), ("miel y almendras", "miel:6, almendras:10")]
for nombre_c, ing_c in YOGUR_COMB:
    agrega(f"Yogur griego proteico con {nombre_c}", "colacion", 1, 3, 0, mezcla("yogur_griego:150", ing_c),
           ["Sirve el yogur griego con el resto de los ingredientes."], "Colación con unos 15 g de proteína.")
COTTAGE_COMB = [("frutillas", "frutilla:90"), ("piña", "pina:90"), ("durazno y canela", "durazno:90, canela:0.5"),
                ("tomate y orégano", "tomate:100, oregano:0.3"), ("pepino y cebollín", "pepino:100, cebollin:4"),
                ("manzana y canela", "manzana:90, canela:0.5"), ("arándanos", "arandano:70"), ("mango", "mango:90"),
                ("kiwi", "kiwi:80"), ("pera y canela", "pera:90, canela:0.5"), ("ciruelas", "ciruela:90"), ("uvas", "uva:80")]
for nombre_c, ing_c in COTTAGE_COMB:
    agrega(f"Cottage con {nombre_c}", "colacion", 1, 3, 0, mezcla("cottage:130", ing_c),
           ["Sirve el cottage con el resto de los ingredientes."], "Alta en proteína, sin cocción.")
HUEVOS_COMB = [("tomate y albahaca", "tomate:100, albahaca:2"), ("pepino y limón", "pepino:100, limon:4"),
               ("zanahoria", "zanahoria:80"), ("palta", "palta:40"), ("apio", "apio:80"), ("pimentón", "pimenton:80")]
for nombre_c, ing_c in HUEVOS_COMB:
    agrega(f"Huevos duros con {nombre_c}", "colacion", 1, 3, 10, mezcla("huevo:100, sal:0.3", ing_c),
           ["Cuece los huevos 9 minutos y enfríalos.", "Sirve con la verdura."], "Fácil de llevar.")
OTRAS_COL = [
    ("Pepino relleno de atún", "pepino:150, atun:60, limon:4, cebollin:3", ["Corta el pepino en rodajas gruesas.", "Pon encima el atún con limón y cebollín."]),
    ("Rollitos de lechuga con pavo y queso fresco", "pavo_molido:70, queso_fresco:30, lechuga:40, aceite:2, sal:0.3",
     ["Dora el pavo con sal 6 minutos.", "Envuélvelo con el queso en hojas de lechuga."]),
    ("Garbanzos tostados con pimentón", "garbanzos_conserva:100, pimenton:1, aceite:3, sal:0.3",
     ["Seca los garbanzos y mézclalos con aceite, pimentón y sal.", "Hornéalos 30 minutos a 200 °C."]),
    ("Garbanzos tostados con limón y comino", "garbanzos_conserva:100, limon:5, comino:0.5, aceite:3, sal:0.3",
     ["Seca los garbanzos y mézclalos con aceite, comino y sal.", "Hornéalos 30 minutos a 200 °C y rocía limón."]),
    ("Hummus de garbanzos con pimentón", "garbanzos_conserva:80, limon:5, ajo:1, aceite_oliva:4, pimenton:80",
     ["Muele los garbanzos con limón, ajo, aceite y un poco de agua.", "Sirve con bastones de pimentón."]),
    ("Hummus de lentejas con pepino", "lentejas:30, limon:5, ajo:1, comino:0.3, aceite_oliva:4, pepino:120",
     ["Cuece las lentejas 25 minutos y muélelas con limón, ajo, comino y aceite.", "Sirve con rodajas de pepino."]),
    ("Queso fresco con tomate y palta", "queso_fresco:60, tomate:80, palta:30, sal:0.3", ["Corta todo en cubos y sirve con sal."]),
    ("Atún con choclo y limón", "atun:80, choclo:60, limon:5, cebollin:3", ["Mezcla el atún con el choclo, limón y cebollín."]),
    ("Leche con avena y canela", "leche:250, avena:20, canela:0.5", ["Licúa la leche con la avena y la canela."]),
    ("Charqui con tomate", "charqui:25, tomate:120", ["Sirve el charqui en tiras con el tomate en rodajas."]),
    ("Tortilla de claras en cubos", "clara:120, huevo:50, sal:0.3, pimienta:0.2",
     ["Bate las claras con el huevo y cocínalas en sartén como tortilla.", "Córtala en cubos y sazona."]),
    ("Ceviche de merluza en vaso", "merluza:90, limon:25, cebolla:20, cilantro:3, sal:0.3",
     ["Corta la merluza en cubos chicos y cúbrela con jugo de limón y sal; refrigera 20 minutos.", "Agrega cebolla en pluma fina y cilantro."]),
    ("Tomate relleno de atún", "tomate:150, atun:60, cebollin:3, limon:4", ["Vacía el tomate.", "Rellénalo con el atún mezclado con limón y cebollín."]),
    ("Brochetas de queso fresco y tomate", "queso_fresco:60, tomate:100, albahaca:2, oregano:0.3", ["Corta el queso y el tomate en cubos.", "Arma brochetas con albahaca y orégano."]),
    ("Choclo con queso fresco", "choclo:120, queso_fresco:40, sal:0.3", ["Cuece el choclo 8 minutos.", "Sírvelo con el queso en cubos."]),
    ("Cubos de pollo con mostaza", "pollo_pechuga:80, mostaza:5, aceite:2, sal:0.3", ["Cocina el pollo en cubos a la plancha 8 minutos.", "Sírvelo con mostaza para untar."]),
]
for nombre_c, ing_c, pasos_c in OTRAS_COL:
    agrega(nombre_c, "colacion", 1, 5, 5, mezcla(ing_c), pasos_c, "Colación salada con proteína.")
BARRAS = [("Barritas de avena, nueces y clara", "avena:30, nueces:10, clara:20, miel:6, canela:0.3"),
          ("Bolitas proteicas de avena y cacao", "avena:25, cacao:4, ricota:25, miel:6"),
          ("Bolitas de cottage, avena y almendras", "avena:25, cottage:30, almendras:8, miel:5"),
          ("Galletas proteicas de avena y plátano", "avena:30, platano:40, clara:30, canela:0.3"),
          ("Muffin proteico de avena y arándanos", "avena:30, clara:40, yogur_griego:30, arandano:30, polvo_hornear:1"),
          ("Muffin proteico de cacao y plátano", "avena:30, clara:40, cacao:4, platano:40, polvo_hornear:1")]
for nombre_c, ing_c in BARRAS:
    agrega(nombre_c, "colacion", 6, 15, 18, mezcla(ing_c, porciones=6),
           ["Mezcla todos los ingredientes (muele la avena si quieres una textura más fina).",
            "Forma 6 barras, bolitas o muffins; hornea 18 minutos a 180 °C (las bolitas solo se refrigeran 1 hora).",
            "Guárdalas en un tarro hasta 5 días."], "Una unidad por porción.")

# =====================================================================================
# H. DESPUÉS DE ENTRENAR
# =====================================================================================
BAT_POST = [("plátano y avena", "platano:120, avena:30"), ("frutilla y avena", "frutilla:120, avena:30"),
            ("mango y avena", "mango:120, avena:30"), ("cacao y frutilla", "cacao:6, frutilla:100, avena:20"),
            ("arándanos y plátano", "arandano:80, platano:80"), ("durazno y miel", "durazno:130, miel:8"),
            ("piña y avena", "pina:120, avena:30"), ("manzana y plátano", "manzana:100, platano:70"),
            ("pera y plátano", "pera:100, platano:80"), ("frambuesa y miel", "frambuesa:100, miel:8"),
            ("kiwi y avena", "kiwi:90, avena:30"), ("uva y plátano", "uva:90, platano:80"),
            ("plátano y pasas", "platano:100, pasas:15"), ("damasco y avena", "damasco:120, avena:30"),
            ("sandía y avena", "sandia:200, avena:15")]
for nombre_b, ing_b in BAT_POST:
    agrega(f"Batido post-entreno de {nombre_b}", "postentreno", 1, 4, 0, mezcla("leche:300, yogur_griego:100", ing_b),
           ["Licúa todo 1 minuto.", "Tómalo dentro de las 2 horas después de entrenar."], "Carbohidratos para recuperar energía y proteína para el músculo.")
PLATOS_POST = [
    ("Arroz con pollo y huevo (post-entreno)", "arroz:80, pollo_pechuga:120, huevo:50, aceite:3, sal:1"),
    ("Papas cocidas con pollo y huevo (post-entreno)", "papa:250, pollo_pechuga:100, huevo:50, limon:5, sal:0.5"),
    ("Fideos con pavo y tomate (post-entreno)", "fideos:90, pavo_molido:110, salsa_tomate:80, sal:0.5"),
    ("Camote con pollo y yogur (post-entreno)", "camote:250, pollo_pechuga:110, yogur_griego:40, sal:0.5"),
    ("Arroz con carne salteada (post-entreno)", "arroz:80, vacuno_posta:110, cebolla:40, soya:6, aceite:3"),
    ("Quínoa con huevo y palta (post-entreno)", "quinoa_coc:180, huevo:100, palta:30, sal:0.5"),
    ("Mote con pollo y choclo (post-entreno)", "mote:70, pollo_pechuga:110, choclo:60, limon:5, sal:0.5"),
    ("Cuscús con atún y tomate (post-entreno)", "cuscus:70, atun:90, tomate:80, aceite_oliva:4, sal:0.5"),
    ("Fideos con salmón y espinaca (post-entreno)", "fideos:90, salmon:90, espinaca:50, ajo:2, sal:0.5"),
    ("Arroz con lentejas y huevo (post-entreno)", "arroz:50, lentejas:40, huevo:50, cebolla:30, aceite:3, sal:0.5"),
]
for nombre_p, ing_p in PLATOS_POST:
    agrega(nombre_p, "postentreno", 1, 5, 20, mezcla(ing_p),
           ["Cuece el carbohidrato (arroz, fideos, papas, camote, mote o cuscús) según el paquete.",
            "Cocina la proteína a la plancha, cocida o salteada con sal.", "Mezcla y sirve."], "Comida completa para después de entrenar.")
SANDW_POST = [("pollo y palta", "pollo_pechuga:100, palta:30"), ("atún y tomate", "atun:80, tomate:50"),
              ("huevo y queso fresco", "huevo:100, queso_fresco:30"), ("pavo y lechuga", "pavo_molido:100, lechuga:20"),
              ("carne y tomate", "vacuno_posta:90, tomate:50"), ("salmón y pepino", "salmon:80, pepino:40"),
              ("ricota y plátano", "ricota:60, platano:80"), ("jamón y queso fresco", "jamon:40, queso_fresco:40")]
for nombre_s, ing_s in SANDW_POST:
    agrega(f"Sándwich post-entreno de {nombre_s}", "postentreno", 1, 5, 8, mezcla("pan:100, sal:0.3", ing_s),
           ["Cocina la proteína si corresponde (plancha o huevo duro).", "Arma el sándwich en marraqueta."], "Carbohidrato rápido y proteína.")
YOG_POST = [("plátano y miel", "platano:100, miel:8"), ("frutillas y granola de avena", "frutilla:100, avena:30, miel:5"),
            ("mango y avena", "mango:100, avena:30"), ("arándanos y avena", "arandano:80, avena:30"),
            ("durazno y avena", "durazno:120, avena:25"), ("pasas y nueces", "pasas:20, nueces:10, avena:20"),
            ("piña y miel", "pina:120, miel:8")]
for nombre_y, ing_y in YOG_POST:
    agrega(f"Bowl post-entreno de yogur griego con {nombre_y}", "postentreno", 1, 3, 0, mezcla("yogur_griego:200", ing_y),
           ["Sirve el yogur con el resto de los ingredientes."], "Sin cocinar, para después de entrenar.")
