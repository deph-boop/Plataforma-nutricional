"""Recetas fitness, segunda tanda (texto original, armado con ayuda de IA). PROPUESTAS PENDIENTES DE REVISIÓN (MASTER_SPEC §16).
Mismas reglas que fitness.py: piezas escritas a mano, cantidades POR PORCIÓN, legumbres/arroz/fideos/cuscús/mote en peso seco,
sin valores nutricionales escritos (los calcula la app y scripts/tabla_nutricional_recetas.py)."""
import fitness as F
from fitness import mezcla, slug

COCINA = "fitness"
R = []
_nombres = {r[1] for r in F.R}


def agrega(nombre, momento, porciones, prep, coc, ing, pasos, nota):
    if nombre in _nombres:
        raise ValueError("nombre repetido: " + nombre)
    _nombres.add(nombre)
    R.append(("fit2-" + slug(nombre), nombre, momento, porciones, prep, coc, COCINA, ing, pasos, nota))


PIE = "Reparte en 4 platos o potes: dura 3 días en el refrigerador."
NOTA_PLATO = "Plato para la semana: proteína magra, carbohidrato y verdura."

# ---------------- A1. preparaciones de fitness.py con 3 acompañamientos más ----------------
for i, (pn, ping, ppasos, pprep, pcoc) in enumerate(F.PROTES):
    for t in range(5, 8):
        an, aing, apasos = F.ACOMP[(i * 5 + t * 3) % len(F.ACOMP)]
        agrega(f"{pn} con {an}", "almuerzo" if (i + t) % 2 == 0 else "cena", 4, pprep + 5, max(pcoc, 20),
               mezcla(ping, aing, porciones=4), ppasos + apasos + [PIE], NOTA_PLATO)

# ---------------- A2. preparaciones nuevas × acompañamientos ----------------
PROTES2 = [
    ("Pollo a la naranja", "pollo_pechuga:150, naranja:80, soya:5, ajo:2, maicena:2, aceite:3",
     ["Dora el pollo en cubos.", "Agrega el jugo de naranja con soya, ajo y maicena; cocina 4 minutos hasta espesar."], 10, 12),
    ("Pollo a la provenzal", "pollo_pechuga:150, ajo:5, perejil:5, aceite:4, sal:1",
     ["Cocina el pollo a la plancha 5 a 6 minutos por lado.", "Pica ajo y perejil y mézclalos con el aceite; ponlos encima."], 10, 12),
    ("Pollo en salsa de champiñones", "pollo_pechuga:150, champinon:80, cebolla:30, leche:60, maicena:3, aceite:4, sal:1",
     ["Dora el pollo y sácalo.", "Saltea cebolla y champiñones; agrega la leche con maicena y vuelve el pollo 6 minutos."], 10, 15),
    ("Pollo encebollado", "pollo_pechuga:150, cebolla:100, oregano:0.5, aceite:4, sal:1",
     ["Cocina la cebolla en pluma a fuego bajo 12 minutos.", "Agrega el pollo en tiras y cocina 8 minutos con orégano."], 10, 20),
    ("Pollo al pesto", "pollo_pechuga:150, albahaca:8, parmesano:6, nueces:5, aceite_oliva:5, ajo:1, sal:1",
     ["Muele albahaca, parmesano, nueces, ajo y aceite (pesto).", "Cocina el pollo a la plancha y cúbrelo con el pesto."], 10, 12),
    ("Pollo a la criolla", "pollo_pechuga:150, tomate:80, cebolla:40, pimenton:40, aji_color:1, aceite:4, sal:1",
     ["Sofríe cebolla, pimentón y ají de color.", "Agrega el tomate y el pollo en cubos; cocina 12 minutos."], 12, 18),
    ("Pavo al curry", "pavo_molido:140, curry:1.5, cebolla:40, tomate:60, aceite:3, sal:1",
     ["Sofríe la cebolla con el curry.", "Agrega el pavo y el tomate; cocina 12 minutos."], 8, 15),
    ("Albóndigas de pavo en salsa de tomate", "pavo_molido:140, avena:10, salsa_tomate:100, oregano:0.5, sal:1",
     ["Mezcla el pavo con avena y sal y forma albóndigas.", "Cuécelas en la salsa con orégano 15 minutos."], 15, 15),
    ("Pavo a la mexicana", "pavo_molido:140, tomate:70, cebolla:30, pimenton:40, comino:0.5, cilantro:2, aceite:3, sal:1",
     ["Dora el pavo con cebolla y comino.", "Agrega pimentón y tomate, 8 minutos; termina con cilantro."], 10, 15),
    ("Posta a la jardinera", "vacuno_posta:130, arvejas:50, zanahoria:50, cebolla:30, tomate:50, aceite:3, sal:1",
     ["Dora la carne en cubos con la cebolla.", "Agrega zanahoria, tomate y 150 ml de agua; cocina 30 minutos.", "Suma las arvejas 5 minutos."], 12, 40),
    ("Bistec encebollado", "vacuno_posta:130, cebolla:100, aceite:4, sal:1",
     ["Cocina la cebolla en pluma a fuego bajo hasta dorar.", "Haz la carne a la plancha 3 minutos por lado y sírvela con la cebolla."], 8, 15),
    ("Posta al ajo y orégano", "vacuno_posta:130, ajo:3, oregano:0.5, vinagre:3, aceite:3, sal:1",
     ["Adoba la carne con ajo, orégano, vinagre y sal 15 minutos.", "Cocínala a la plancha 3 a 4 minutos por lado."], 20, 8),
    ("Hamburguesas de vacuno magro y avena", "vacuno_molido:130, avena:10, cebolla:20, sal:1",
     ["Mezcla la carne con avena, cebolla y sal; forma hamburguesas.", "Cocínalas a la plancha 4 minutos por lado."], 10, 8),
    ("Cerdo saltado", "cerdo_lomo:140, tomate:80, cebolla:60, soya:8, vinagre:4, cilantro:2, aceite:4",
     ["Saltea el cerdo en tiras a fuego alto 5 minutos.", "Agrega cebolla y tomate, 2 minutos; termina con soya, vinagre y cilantro."], 12, 10),
    ("Lomo de cerdo a la naranja", "cerdo_lomo:140, naranja:80, ajo:2, miel:3, sal:1",
     ["Dora los medallones 4 minutos por lado.", "Agrega jugo de naranja, ajo y miel; reduce 4 minutos."], 8, 14),
    ("Merluza a la provenzal", "merluza:170, ajo:4, perejil:5, limon:8, aceite:4, sal:1",
     ["Cocina la merluza a la plancha 3 a 4 minutos por lado.", "Cúbrela con ajo y perejil picados con aceite y limón."], 8, 8),
    ("Merluza al curry", "merluza:170, curry:1.5, cebolla:30, leche:60, tomate:50, aceite:3, sal:1",
     ["Sofríe la cebolla con el curry; agrega tomate y leche.", "Cocina la merluza en la salsa, tapada, 8 minutos."], 8, 14),
    ("Reineta al horno a la mostaza", "reineta:170, mostaza:6, limon:5, sal:1",
     ["Unta la reineta con mostaza, limón y sal.", "Hornéala 15 minutos a 200 °C."], 5, 15),
    ("Salmón a la naranja", "salmon:130, naranja:60, soya:4, ajo:1",
     ["Cocina el salmón a la plancha 4 minutos por lado.", "Agrega el jugo de naranja con soya y ajo y reduce 2 minutos."], 5, 10),
    ("Salmón al ajo y perejil", "salmon:130, ajo:3, perejil:4, limon:5, sal:1",
     ["Cocina el salmón a la plancha 4 minutos por lado.", "Termina con ajo, perejil y limón."], 5, 8),
    ("Congrio en salsa de tomate", "congrio:170, tomate:120, cebolla:30, ajo:2, oregano:0.5, aceite:3, sal:1",
     ["Sofríe cebolla y ajo; agrega el tomate picado 8 minutos.", "Cocina el congrio en la salsa, tapado, 8 minutos."], 8, 18),
    ("Jurel en salsa de tomate", "jurel:120, salsa_tomate:80, cebolla:30, oregano:0.5, aceite:3",
     ["Sofríe la cebolla y agrega la salsa con orégano.", "Suma el jurel en trozos y calienta 4 minutos."], 5, 8),
    ("Camarones a la criolla", "camaron:150, tomate:80, cebolla:30, pimenton:40, aji_color:0.5, aceite:4, sal:0.5",
     ["Sofríe cebolla, pimentón y ají de color; agrega el tomate.", "Suma los camarones 3 minutos."], 10, 12),
    ("Tofu a la mexicana", "tofu:150, tomate:70, cebolla:30, pimenton:40, comino:0.5, aceite:4, sal:0.5",
     ["Dora el tofu en cubos.", "Agrega cebolla, pimentón, tomate y comino; cocina 6 minutos."], 8, 15),
    ("Huevos a la ranchera", "huevo:100, clara:60, tomate:100, cebolla:30, pimenton:30, comino:0.3, aceite:3, sal:0.5",
     ["Sofríe cebolla y pimentón; agrega tomate y comino, 6 minutos.", "Abre huecos, agrega el huevo y las claras y tapa 5 minutos."], 8, 12),
]
ACOMP2 = [
    ("arroz con zanahoria y ensalada de pepino", "arroz:55, zanahoria:50, pepino:100, limon:4",
     ["Cuece el arroz con la zanahoria rallada 18 minutos.", "Corta el pepino y alíñalo con limón."]),
    ("quínoa y ensalada chilena", "quinoa_coc:150, tomate:120, cebolla:20",
     ["Calienta la quínoa cocida.", "Mezcla tomate y cebolla en pluma."]),
    ("papas cocidas y brócoli", "papa:200, brocoli:150",
     ["Cuece las papas 20 minutos.", "Cocina el brócoli al vapor 5 minutos."]),
    ("camote y porotos verdes", "camote:180, porotos_verdes:120",
     ["Cuece el camote en cubos 15 minutos.", "Cuece los porotos verdes 6 minutos."]),
    ("fideos integrales y zapallo italiano", "fideos_int:65, zapallo_italiano:150, ajo:1",
     ["Cuece los fideos integrales.", "Saltea el zapallo italiano con ajo 5 minutos."]),
    ("arroz integral y espinaca", "arroz_int:60, espinaca:100, ajo:1",
     ["Cuece el arroz integral 35 minutos.", "Saltea la espinaca con ajo 2 minutos."]),
    ("puré de papas y ensalada de lechuga", "papa:200, leche:30, lechuga:80, tomate:60",
     ["Cuece las papas y muélelas con la leche.", "Mezcla lechuga y tomate."]),
    ("mote y porotos verdes", "mote:55, porotos_verdes:120",
     ["Cuece el mote 25 minutos.", "Cuece los porotos verdes 6 minutos."]),
    ("garbanzos y ensalada de pepino", "garbanzos_conserva:100, pepino:100, limon:5",
     ["Calienta los garbanzos.", "Corta el pepino y alíñalo con limón."]),
    ("cuscús y zanahoria rallada", "cuscus:55, zanahoria:80, limon:5",
     ["Hidrata el cuscús con agua hirviendo 5 minutos.", "Ralla la zanahoria y alíñala con limón."]),
]
TODOS = ACOMP2 + F.ACOMP
for i, (pn, ping, ppasos, pprep, pcoc) in enumerate(PROTES2):
    for t in range(5):
        an, aing, apasos = TODOS[(i * 7 + t * 5) % len(TODOS)]
        agrega(f"{pn} con {an}", "almuerzo" if (i + t) % 2 else "cena", 4, pprep + 5, max(pcoc, 20),
               mezcla(ping, aing, porciones=4), ppasos + apasos + [PIE], NOTA_PLATO)

# ---------------- B. salteados al wok con arroz (2 porciones) ----------------
PROT_WOK = [("pollo", "pollo_pechuga:130"), ("carne", "vacuno_posta:120"), ("cerdo", "cerdo_lomo:120"),
            ("camarones", "camaron:140"), ("tofu", "tofu:150"), ("pavo", "pavo_molido:130")]
VEG_WOK = [("brócoli y zanahoria", "brocoli:100, zanahoria:50"), ("pimentón y cebolla", "pimenton:80, cebolla:50"),
           ("repollo y zanahoria", "repollo:100, zanahoria:50"), ("champiñones y zapallo italiano", "champinon:70, zapallo_italiano:80"),
           ("porotos verdes y pimentón", "porotos_verdes:90, pimenton:50")]
for a, (pn, pi) in enumerate(PROT_WOK):
    for b, (vn, vi) in enumerate(VEG_WOK):
        agrega(f"Salteado de {pn} con {vn}", "cena" if (a + b) % 2 else "almuerzo", 2, 12, 12,
               mezcla(pi, vi, "arroz:55, soya:6, ajo:2, aceite:4", porciones=2),
               ["Cuece el arroz.", f"Saltea {pn} en tiras o cubos con el aceite a fuego alto 5 minutos.",
                "Agrega las verduras y el ajo, 4 minutos; termina con soya.", "Sirve sobre el arroz."],
               "Salteado rápido al estilo chifa, con poca grasa.")

# ---------------- C. pastas, cuscús y quínoa (2 porciones) ----------------
BASES_P = [("Fideos integrales con", "fideos_int:70", "Cuece los fideos integrales."),
           ("Cuscús con", "cuscus:60", "Hidrata el cuscús con agua hirviendo 5 minutos."),
           ("Quínoa salteada con", "quinoa_coc:160", "Calienta la quínoa cocida en la sartén.")]
TOP_P = [("pollo y espinaca", "pollo_pechuga:120, espinaca:60"), ("atún, tomate y aceitunas", "atun:100, tomate:80, aceitunas:15"),
         ("pavo y zapallo italiano", "pavo_molido:120, zapallo_italiano:100"), ("camarones y pimentón", "camaron:130, pimenton:80"),
         ("salmón y brócoli", "salmon:100, brocoli:100"), ("huevo y champiñones", "huevo:100, champinon:80")]
for a, (bn, bi, bp) in enumerate(BASES_P):
    for b, (tn, ti) in enumerate(TOP_P):
        agrega(f"{bn} {tn}", "almuerzo" if (a + b) % 2 else "cena", 2, 10, 15, mezcla(bi, ti, "ajo:2, aceite_oliva:5, sal:1", porciones=2),
               [bp, "Saltea la proteína con ajo en el aceite hasta que esté cocida y agrega la verdura 4 minutos.", "Mezcla todo y sirve."],
               "Carbohidrato y proteína en un solo plato.")

# ---------------- D. ceviches (2 porciones) ----------------
for nombre, pi in [("merluza", "merluza:150"), ("reineta", "reineta:150"), ("salmón", "salmon:120"),
                   ("camarones", "camaron:150"), ("merluza y camarones", "merluza:90, camaron:70"), ("champiñones", "champinon:180")]:
    agrega(f"Ceviche peruano de {nombre}", "almuerzo", 2, 25, 15,
           mezcla(pi, "limon:40, cebolla:40, cilantro:4, aji_color:0.5, camote:150, choclo:60, lechuga:30, sal:1", porciones=2),
           ["Corta el pescado o mariscos en cubos y cúbrelos con jugo de limón y sal; refrigera 15 minutos (los camarones, cocidos 2 minutos antes).",
            "Agrega cebolla en pluma fina, cilantro y ají de color.", "Sirve con camote cocido, choclo y hojas de lechuga."],
           "Usa pescado muy fresco. Bajo en grasa y alto en proteína.")

# ---------------- E. guisos fit (4 porciones) ----------------
PROT_G = {"pollo": ("pollo", "pollo_pechuga:90"), "pavo": ("pavo", "pavo_molido:90"), "vacuno": ("carne", "vacuno_posta:90"),
          "huevo": ("huevo", "huevo:50"), "tofu": ("tofu", "tofu:100"), "cerdo": ("cerdo", "cerdo_lomo:90"), "atun": ("atún", "atun:90")}
GUISOS = [
    ("Lentejas fit con", "lentejas:60, zanahoria:40, cebolla:30, pimenton:30, comino:0.5, aceite:3, sal:1",
     ["Sofríe cebolla, pimentón y zanahoria con comino.", "Agrega las lentejas y 300 ml de agua por porción; cuece 30 minutos.", "Suma la proteína cocida o en cubos los últimos 10 minutos (el huevo, duro al servir)."],
     ["pollo", "pavo", "vacuno", "huevo", "tofu"]),
    ("Porotos fit con", "porotos:55, zapallo:80, cebolla:30, aji_color:1, aceite:3, sal:1",
     ["Remoja los porotos la noche anterior y cuécelos 50 minutos con el zapallo.", "Sofríe cebolla con ají de color y agrégalo.", "Suma la proteína cocida los últimos 10 minutos (el huevo, duro al servir)."],
     ["pollo", "pavo", "vacuno", "huevo"]),
    ("Garbanzos fit con", "garbanzos_conserva:130, tomate:60, espinaca:40, cebolla:30, comino:0.5, aceite:3, sal:1",
     ["Sofríe cebolla y comino; agrega el tomate 5 minutos.", "Suma garbanzos, espinaca y la proteína en cubos con 100 ml de agua; cocina 12 minutos."],
     ["pollo", "pavo", "vacuno", "huevo", "tofu"]),
    ("Estofado fit de", "papa:120, zanahoria:50, arvejas:40, cebolla:30, tomate:50, oregano:0.5, aceite:3, sal:1",
     ["Dora la proteína en cubos con la cebolla.", "Agrega papa, zanahoria, tomate, orégano y 150 ml de agua por porción; cocina 25 minutos.", "Suma las arvejas 5 minutos."],
     ["pollo", "pavo", "vacuno", "cerdo", "tofu"]),
    ("Tomaticán fit con", "tomate:150, choclo:60, cebolla:40, papa:100, aji_color:1, aceite:3, sal:1",
     ["Sofríe la cebolla con ají de color y la proteína en cubos.", "Agrega tomate y choclo; cocina 10 minutos.", "Sirve con papas cocidas."],
     ["pollo", "pavo", "vacuno", "huevo"]),
    ("Zapallo italiano relleno fit de", "zapallo_italiano:250, cebolla:20, tomate:40, queso_fresco:15, sal:1",
     ["Corta los zapallos a lo largo y vacíalos.", "Saltea la pulpa con cebolla, tomate y la proteína picada.", "Rellena, pon el queso y hornea 25 minutos a 190 °C."],
     ["pollo", "atun", "vacuno"]),
    ("Pimentón relleno fit de", "pimenton:200, arroz:25, cebolla:20, tomate:50, sal:1",
     ["Cuece el arroz 10 minutos.", "Mezcla con la proteína picada y cocida, cebolla y tomate.", "Rellena los pimentones y hornea 30 minutos a 190 °C."],
     ["pollo", "pavo", "atun"]),
]
for gn, gi, gp, prots in GUISOS:
    for j, k in enumerate(prots):
        prn, pri = PROT_G[k]
        agrega(f"{gn} {prn}", "almuerzo" if j % 2 == 0 else "cena", 4, 15, 35, mezcla(gi, pri, porciones=4), gp,
               "Guiso casero con más proteína y menos grasa.")

# ---------------- F. bandejas al horno (4 porciones) ----------------
PROT_B = [("pollo", "pollo_pechuga:150", 25), ("salmón", "salmon:130", 15), ("merluza", "merluza:170", 15),
          ("cerdo", "cerdo_lomo:140", 25), ("tofu", "tofu:150", 25)]
MIX_B = [("papas y zapallo italiano", "papa:180, zapallo_italiano:120"), ("camote y cebolla", "camote:180, cebolla:50"),
         ("zapallo y pimentón", "zapallo:200, pimenton:80"), ("coliflor y zanahoria", "coliflor:150, zanahoria:80, papa:100")]
for a, (pn, pi, minp) in enumerate(PROT_B):
    for b, (mn, mi) in enumerate(MIX_B):
        agrega(f"Bandeja al horno de {pn} con {mn}", "cena" if (a + b) % 2 else "almuerzo", 4, 15, 40,
               mezcla(pi, mi, "aceite:5, ajo:2, oregano:0.5, sal:1", porciones=4),
               ["Corta las verduras en trozos parejos y mézclalas con aceite, ajo, orégano y sal en una lata.",
                f"Hornea 20 minutos a 210 °C; agrega {pn} encima y hornea {minp} minutos más."],
               "Todo en una sola lata: poca loza.")

# ---------------- G. frittatas al horno (4 porciones) ----------------
FRIT = [("espinaca y queso fresco", "espinaca:60, queso_fresco:25"), ("zapallo italiano y tomate", "zapallo_italiano:80, tomate:50"),
        ("papa y cebolla", "papa:80, cebolla:30"), ("brócoli y pavo", "brocoli:60, pavo_molido:40"),
        ("champiñones y cebollín", "champinon:70, cebollin:5"), ("pimentón y choclo", "pimenton:50, choclo:40"),
        ("acelga y queso", "acelga:70, queso_gouda:15"), ("atún y tomate", "atun:40, tomate:50"),
        ("porotos verdes y cebolla", "porotos_verdes:70, cebolla:30"), ("camote y espinaca", "camote:70, espinaca:40"),
        ("pollo y pimentón", "pollo_pechuga:50, pimenton:50"),
        ("tomate y albahaca", "tomate:80, albahaca:2, queso_fresco:20")]
for n_, i_ in FRIT:
    agrega(f"Frittata al horno de {n_}", "cena", 4, 10, 25, mezcla("huevo:75, clara:60, leche:20, aceite:2, sal:0.5", i_, porciones=4),
           ["Cocina o saltea las verduras (y la carne si lleva) 4 minutos.", "Bate huevos, claras, leche y sal; mezcla con el relleno.",
            "Hornea en fuente aceitada 25 minutos a 180 °C y corta en 4."], "Se come fría o caliente; dura 3 días.")

# ---------------- H. brochetas con ensalada (2 porciones) ----------------
for pn, pi in [("pollo", "pollo_pechuga:140"), ("carne", "vacuno_posta:130"), ("cerdo", "cerdo_lomo:130"), ("camarones", "camaron:150"),
               ("salmón", "salmon:120")]:
    agrega(f"Brochetas de {pn} y verduras con ensalada", "cena", 2, 20, 12,
           mezcla(pi, "pimenton:60, cebolla:40, zapallo_italiano:60, limon:5, aceite:4, sal:1, lechuga:60, tomate:80", porciones=2),
           ["Corta la proteína y las verduras en cubos y arma brochetas.", "Adóbalas con aceite, limón y sal y cocínalas a la plancha 10 minutos, girando.",
            "Sirve con lechuga y tomate."], "Para la parrilla o la plancha.")

# ---------------- I. desayunos ----------------
for n_, i_ in [("espinaca", "espinaca:40"), ("tomate y cebollín", "tomate:60, cebollin:4"), ("champiñones", "champinon:60"),
               ("pimentón", "pimenton:50"), ("queso fresco", "queso_fresco:30"), ("jamón", "jamon:25"), ("palta", "palta:30"),
               ("zapallo italiano", "zapallo_italiano:70"), ("choclo", "choclo:50"), ("porotos negros", "porotos_negros:20, comino:0.3"),
               ("atún", "atun:40"), ("pavo", "pavo_molido:50"), ("acelga", "acelga:50"), ("brócoli", "brocoli:60"), ("salmón", "salmon:40")]:
    agrega(f"Revuelto de huevo y claras con {n_} y pan integral", "desayuno", 1, 4, 6,
           mezcla("huevo:50, clara:90, pan_int:50, aceite:2, sal:0.5", i_),
           ["Saltea o calienta el ingrediente 2 a 3 minutos (si es carne o pescado, cocínalo bien).", "Agrega el huevo y las claras batidos con sal y revuelve a fuego bajo.",
            "Sirve con el pan tostado."], "Más volumen y proteína con poca grasa.")
for n_, i_ in [("plátano y cacao", "platano:100, cacao:5"), ("frutilla", "frutilla:120"), ("mango", "mango:120"), ("arándanos", "arandano:100"),
               ("frambuesa", "frambuesa:100"), ("piña y plátano", "pina:80, platano:60"), ("kiwi y espinaca", "kiwi:80, espinaca:20"),
               ("durazno", "durazno:120"), ("cacao y frutilla", "cacao:5, frutilla:100"), ("pera y canela", "pera:110, canela:0.5"),
               ("manzana y avena", "manzana:100, avena:15"), ("frutilla y mango", "frutilla:70, mango:60")]:
    agrega(f"Smoothie bowl proteico de {n_}", "desayuno", 1, 6, 0, mezcla("yogur_griego:150, leche:50, avena:20, chia:5", i_),
           ["Licúa el yogur, la leche y la fruta (congelada si quieres más espeso).", "Sirve en un bowl con la avena y la chía encima."],
           "Desayuno frío y alto en proteína.")
for n_, i_ in [("frutillas", "frutilla:80"), ("plátano y cacao", "platano:70, cacao:4"), ("manzana y canela", "manzana:80, canela:0.5"),
               ("arándanos", "arandano:70"), ("mango", "mango:80"), ("pera y nueces", "pera:80, nueces:8"), ("frambuesas", "frambuesa:70"),
               ("kiwi", "kiwi:70"), ("durazno y almendras", "durazno:80, almendras:8"), ("piña", "pina:80"), ("pasas y canela", "pasas:15, canela:0.5"),
               ("ciruelas", "ciruela:80")]:
    agrega(f"Avena nocturna proteica con {n_}", "desayuno", 1, 5, 0, mezcla("avena:40, yogur_griego:120, leche:80, chia:5", i_),
           ["Mezcla la avena, el yogur griego, la leche y la chía en un frasco.", "Refrigera toda la noche y agrega la fruta en la mañana."],
           "Se deja lista la noche anterior.")
for n_, i_ in [("huevo y porotos negros", "huevo:100, porotos_negros:20, tomate:40"), ("huevo y espinaca", "huevo:100, espinaca:40"),
               ("claras y pavo", "clara:120, pavo_molido:50"), ("huevo y queso fresco", "huevo:100, queso_fresco:30"),
               ("huevo, tomate y palta", "huevo:100, tomate:50, palta:25"), ("claras y champiñones", "clara:120, champinon:60"),
               ("huevo y pimentón", "huevo:100, pimenton:50"), ("claras y jamón", "clara:120, jamon:25"), ("huevo y choclo", "huevo:100, choclo:40")]:
    agrega(f"Wrap de desayuno con {n_}", "desayuno", 1, 5, 6, mezcla("tortilla:60, aceite:2, sal:0.5", i_),
           ["Cocina el relleno en la sartén (revuelto).", "Rellena la tortilla, enróllala y dórala 1 minuto por lado."], "Para comer en el camino.")
for n_, i_ in [("frutillas", "frutilla:80"), ("plátano", "platano:80"), ("arándanos", "arandano:60"), ("manzana y canela", "manzana:80, canela:0.5"),
               ("cottage y miel", "cottage:60, miel:5"), ("ricota y frambuesas", "ricota:40, frambuesa:50"), ("espinaca y queso fresco", "espinaca:40, queso_fresco:30"),
               ("jamón y queso fresco", "jamon:25, queso_fresco:25"), ("cacao y plátano", "cacao:4, platano:60"), ("durazno", "durazno:90"),
               ("mango", "mango:80"), ("pera", "pera:90")]:
    agrega(f"Crepes de avena y claras con {n_}", "desayuno", 1, 5, 8, mezcla("avena:30, clara:120, leche:40, aceite:2", i_),
           ["Muele la avena y licúala con las claras y la leche.", "Cocina 3 crepes delgadas en sartén antiadherente, 1 minuto por lado.",
            "Rellénalas y dóblalas."], "Crepes livianas y con proteína.")

# ---------------- J. colaciones ----------------
for n_, i_ in [("frutillas", "frutilla:80"), ("plátano y canela", "platano:70, canela:0.5"), ("arándanos", "arandano:60"),
               ("cacao y miel", "cacao:4, miel:5"), ("pera", "pera:90"), ("durazno", "durazno:90"), ("kiwi", "kiwi:70"),
               ("mango", "mango:80"), ("manzana y nueces", "manzana:80, nueces:8"), ("piña", "pina:80")]:
    agrega(f"Ricota batida con {n_}", "colacion", 1, 3, 0, mezcla("ricota:100", i_),
           ["Bate la ricota con un tenedor hasta que quede cremosa.", "Sirve con el resto de los ingredientes."], "Cremosa y con proteína.")
for n_, i_ in [("frutillas y avena", "frutilla:80, avena:15"), ("plátano y nueces", "platano:70, nueces:8"), ("arándanos y chía", "arandano:60, chia:6"),
               ("manzana y canela", "manzana:80, canela:0.5"), ("kiwi y avena", "kiwi:70, avena:15"), ("pera y almendras", "pera:80, almendras:8"),
               ("durazno y linaza", "durazno:80, linaza:6"), ("frambuesas y avena", "frambuesa:60, avena:15"), ("mango y chía", "mango:70, chia:6"),
               ("cacao y plátano", "cacao:4, platano:60")]:
    agrega(f"Yogur natural con {n_}", "colacion", 1, 3, 0, mezcla("yogur:170", i_),
           ["Sirve el yogur con el resto de los ingredientes."], "Más barato que el yogur griego.")
for n_, i_ in [("atún", "atun:60, tomate:40"), ("pollo", "pollo_pechuga:70, tomate:40"), ("huevo duro", "huevo:100, cebollin:3"),
               ("cottage y tomate", "cottage:80, tomate:50"), ("jurel", "jurel:60, limon:4")]:
    agrega(f"Rollitos de lechuga con {n_}", "colacion", 1, 5, 5, mezcla("lechuga:50, sal:0.3", i_),
           ["Cocina la proteína si corresponde.", "Envuélvela con el resto en hojas grandes de lechuga."], "Colación salada y liviana.")
for n_, i_ in [("atún", "atun:40, limon:3"), ("cottage y cebollín", "cottage:40, cebollin:3"), ("ricota y pimentón", "ricota:30, pimenton:20"),
               ("jurel y cilantro", "jurel:40, cilantro:2")]:
    agrega(f"Huevos rellenos de {n_}", "colacion", 1, 8, 10, mezcla("huevo:100, sal:0.3", i_),
           ["Cuece los huevos 9 minutos y pártelos por la mitad.", "Mezcla las yemas con el relleno y vuelve a rellenar las claras."], "Dos mitades por porción.")
for n_, i_ in [("frutilla y kiwi", "frutilla:60, kiwi:60"), ("piña y mango", "pina:60, mango:60"), ("uva y frutilla", "uva:60, frutilla:60"),
               ("plátano y frutilla", "platano:60, frutilla:60"), ("durazno y uva", "durazno:60, uva:60")]:
    agrega(f"Brochetas de {n_} con yogur griego", "colacion", 1, 6, 0, mezcla("yogur_griego:100", i_),
           ["Corta la fruta en cubos y arma brochetas.", "Sirve con el yogur griego para untar."], "Colación entretenida para niños y grandes.")
for n_, i_ in [("Mini ensalada de atún y choclo", "atun:60, choclo:50, tomate:50, limon:4"),
               ("Mini ensalada de huevo y tomate", "huevo:50, tomate:100, cebollin:3, aceite_oliva:2"),
               ("Mini ensalada de garbanzos y pepino", "garbanzos_conserva:70, pepino:80, limon:4"),
               ("Mini ensalada de pollo y apio", "pollo_pechuga:60, apio:60, yogur_griego:30"),
               ("Mini ensalada de queso fresco y pepino", "queso_fresco:50, pepino:100, oregano:0.3")]:
    agrega(n_, "colacion", 1, 6, 5, mezcla(i_, "sal:0.3"), ["Cocina la proteína si corresponde.", "Mezcla todo y aliña."], "Cabe en un pote chico.")
for n_, i_ in [("pavo y tomate", "pavo_molido:50, tomate:40"), ("cottage y pepino", "cottage:60, pepino:40"), ("atún y cebollín", "atun:50, cebollin:3"),
               ("huevo y palta", "huevo:50, palta:20"), ("ricota y frutillas", "ricota:40, frutilla:40")]:
    agrega(f"Media tostada integral con {n_}", "colacion", 1, 4, 3, mezcla("pan_int:30", i_),
           ["Tuesta el pan.", "Pon la cubierta encima (cocina el pavo o el huevo si corresponde)."], "Colación chica con proteína.")
for n_, i_ in [("Bolitas de ricota, avena y cacao", "ricota:30, avena:20, cacao:4, miel:5"),
               ("Bolitas de cottage, avena y canela", "cottage:30, avena:20, canela:0.3, miel:5"),
               ("Barritas de avena, almendras y clara", "avena:25, almendras:8, clara:25, miel:5"),
               ("Galletas de avena, cacao y clara", "avena:25, cacao:4, clara:25, platano:30"),
               ("Muffin de avena, zanahoria y clara", "avena:25, zanahoria:30, clara:35, canela:0.3, polvo_hornear:1"),
               ("Muffin salado de claras y verduras", "clara:70, espinaca:20, tomate:20, queso_fresco:15")]:
    agrega(n_, "colacion", 6, 15, 18, mezcla(i_, porciones=6),
           ["Mezcla todos los ingredientes.", "Forma 6 unidades (bolitas, barras, galletas o muffins); hornea 18 minutos a 180 °C (las bolitas solo se refrigeran 1 hora).",
            "Guárdalas en un tarro hasta 5 días."], "Una unidad por porción.")

# ---------------- K. después de entrenar ----------------
for n_, i_ in [("plátano", "platano:120, avena:25"), ("frutilla", "frutilla:130, avena:25"), ("mango", "mango:130, avena:20"),
               ("durazno", "durazno:140, avena:20"), ("piña", "pina:130, avena:20"), ("cacao y plátano", "cacao:6, platano:110"),
               ("arándanos", "arandano:100, avena:20"), ("pera", "pera:130, avena:20"), ("kiwi y plátano", "kiwi:80, platano:70"),
               ("manzana", "manzana:130, avena:20"), ("uva", "uva:120, avena:20"), ("damasco", "damasco:140, avena:20"),
               ("frambuesa y plátano", "frambuesa:70, platano:70"), ("mango y frutilla", "mango:70, frutilla:70")]:
    agrega(f"Licuado de recuperación de {n_}", "postentreno", 1, 4, 0, mezcla("leche:300, cottage:80, miel:5", i_),
           ["Licúa todo 1 minuto.", "Tómalo dentro de las 2 horas después de entrenar."], "Proteína de leche y cottage, sin suplementos.")
for n_, i_ in [("Arroz con atún y choclo (post-entreno)", "arroz:80, atun:90, choclo:60, limon:5"),
               ("Fideos con pollo y tomate (post-entreno)", "fideos:90, pollo_pechuga:110, tomate:100, ajo:2, aceite:3"),
               ("Papas con carne y ensalada (post-entreno)", "papa:250, vacuno_posta:110, tomate:80, aceite:3"),
               ("Camote con huevo y espinaca (post-entreno)", "camote:250, huevo:100, espinaca:40, aceite:2"),
               ("Quínoa con pollo y choclo (post-entreno)", "quinoa_coc:180, pollo_pechuga:100, choclo:50"),
               ("Arroz con salmón y pepino (post-entreno)", "arroz:80, salmon:90, pepino:60, soya:5"),
               ("Mote con atún y tomate (post-entreno)", "mote:70, atun:90, tomate:80, limon:5"),
               ("Cuscús con pollo y pimentón (post-entreno)", "cuscus:70, pollo_pechuga:100, pimenton:60, aceite:3"),
               ("Fideos con huevo y queso fresco (post-entreno)", "fideos:90, huevo:100, queso_fresco:30, aceite:2"),
               ("Arroz con pavo y arvejas (post-entreno)", "arroz:80, pavo_molido:110, arvejas:50, aceite:3")]:
    agrega(n_, "postentreno", 1, 5, 20, mezcla(i_, "sal:0.5"),
           ["Cuece el carbohidrato (arroz, fideos, papas, camote, quínoa, mote o cuscús).", "Cocina la proteína y mezcla con el resto."],
           "Comida completa para después de entrenar.")
for n_, i_ in [("pollo y lechuga", "pollo_pechuga:100, lechuga:20"), ("atún y choclo", "atun:80, choclo:40"), ("pavo y tomate", "pavo_molido:100, tomate:50"),
               ("huevo y palta", "huevo:100, palta:25"), ("carne y pimentón", "vacuno_posta:90, pimenton:40"), ("salmón y lechuga", "salmon:80, lechuga:20"),
               ("porotos negros y queso fresco", "porotos_negros:30, queso_fresco:40"), ("camarones y repollo", "camaron:100, repollo:40"),
               ("jamón y queso fresco", "jamon:40, queso_fresco:30"), ("tofu y zanahoria", "tofu:100, zanahoria:40")]:
    agrega(f"Wrap post-entreno de {n_}", "postentreno", 1, 5, 8, mezcla("tortilla:70, sal:0.3", i_),
           ["Cocina la proteína si corresponde.", "Rellena la tortilla y enróllala."], "Carbohidrato y proteína fáciles de llevar al gimnasio.")
