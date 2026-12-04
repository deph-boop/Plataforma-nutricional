"""Recetas propias, quinta tanda (texto original, redactado con ayuda de IA). Mismo formato y reglas que propias.py:
PROPUESTAS PENDIENTES DE REVISIÓN (MASTER_SPEC §16); sin valores nutricionales escritos a mano; sin fotos.
Prioriza cocina chilena casera y económica, legumbres, pescado y preparaciones para llevar."""

R = [
# ---------------- desayunos ----------------
("porridge-platano-canela", "Avena cocida con plátano y canela", "desayuno", 1, 2, 6, "casera",
 "avena:50, leche:250, platano:100, canela:1, nueces:10",
 ["Cuece la avena en la leche 5 minutos, revolviendo.", "Agrega el plátano en rodajas, la canela y las nueces."], "Caliente para mañanas frías."),
("tortilla-espinaca-queso", "Tortilla de huevo con espinaca y queso fresco", "desayuno", 1, 5, 6, "casera",
 "huevo:100, espinaca:50, queso_fresco:30, aceite:4, sal:1",
 ["Saltea la espinaca 2 minutos en el aceite.", "Agrega los huevos batidos con sal y el queso en cubos.", "Cocina tapado a fuego bajo 4 minutos."], "Rápida y saciante."),
("yogur-griego-frutillas-chia", "Yogur griego con frutillas y chía", "desayuno", 1, 4, 0, "casera",
 "yogur_griego:170, frutilla:100, chia:10, miel:5",
 ["Pica las frutillas.", "Sirve el yogur con las frutillas, la chía y la miel."], "Sin cocción."),
("sandwich-pavo-tomate", "Sándwich integral de pavo molido y tomate", "desayuno", 2, 6, 8, "casera",
 "pan_int:120, pavo_molido:120, tomate:100, lechuga:30, oregano:1, aceite:4, sal:1",
 ["Forma 2 hamburguesas delgadas con el pavo, orégano y sal.", "Dóralas 4 minutos por lado en el aceite.", "Arma los sándwiches con tomate y lechuga."], "Desayuno alto en proteína."),
# ---------------- colaciones ----------------
("manzana-yogur-avena-tostada", "Manzana con yogur y avena tostada", "colacion", 1, 4, 3, "casera",
 "manzana:150, yogur:120, avena:20, canela:1",
 ["Tuesta la avena 3 minutos en sartén seco.", "Corta la manzana y sírvela con el yogur, la avena y canela."], "Colación de media tarde."),
("pepino-yogur-menta", "Bastones de pepino y zanahoria con salsa de yogur", "colacion", 2, 8, 0, "mediterranea",
 "pepino:150, zanahoria:120, yogur_griego:150, ajo:2, limon:5, sal:1",
 ["Corta pepino y zanahoria en bastones.", "Mezcla el yogur con ajo rallado, limón y sal.", "Sirve para untar."], "Fresca y liviana."),
("queso-fresco-tomate-oregano", "Queso fresco con tomate y orégano", "colacion", 1, 4, 0, "chilena",
 "queso_fresco:60, tomate:120, oregano:1, aceite_oliva:3, sal:1",
 ["Corta el tomate y el queso en rodajas.", "Aliña con aceite, orégano y sal."], "Colación salada y simple."),
# ---------------- almuerzos ----------------
("merluza-horno-papas", "Merluza al horno con papas", "almuerzo", 4, 15, 35, "chilena",
 "merluza:600, papa:700, cebolla:120, limon:20, aceite:15, oregano:1, sal:4",
 ["Corta las papas en rodajas finas y hornéalas con la cebolla y la mitad del aceite, 20 minutos.", "Pon encima la merluza con limón, orégano, sal y el resto del aceite.",
  "Hornea 15 minutos más."], "Pescado blanco económico."),
("arroz-con-jurel", "Arroz graneado con jurel y verduras", "almuerzo", 4, 10, 20, "chilena",
 "arroz:300, jurel:400, cebolla:100, zanahoria:100, arvejas:100, aceite:10, sal:3",
 ["Sofríe cebolla y zanahoria, agrega el arroz y 600 ml de agua; cuece 18 minutos.", "Suma las arvejas y el jurel desmenuzado al final, tapa 3 minutos."],
 "Usa jurel en conserva: barato y con omega 3."),
("garbanzos-espinaca-guiso", "Guiso de garbanzos con espinaca", "almuerzo", 4, 10, 25, "mediterranea",
 "garbanzos_conserva:800, espinaca:200, tomate:300, cebolla:120, ajo:6, pimenton:3, comino:1, aceite_oliva:12, sal:3",
 ["Sofríe cebolla y ajo, agrega pimentón y comino.", "Suma el tomate picado, 8 minutos.", "Agrega garbanzos y espinaca; cuece 10 minutos."],
 "Vegetariano y rendidor."),
# ---------------- cenas ----------------
("crema-zapallo-camote", "Crema de zapallo y camote", "cena", 4, 10, 25, "casera",
 "zapallo:600, camote:300, cebolla:100, leche:200, aceite:8, sal:3, pan:80",
 ["Sofríe la cebolla, agrega zapallo y camote en cubos con agua justa para cubrir; 20 minutos.", "Licúa con la leche y la sal.", "Sirve con pan tostado."],
 "Suave y económica."),
("ensalada-chilena-porotos", "Ensalada chilena con porotos", "cena", 2, 10, 0, "chilena",
 "tomate:300, cebolla:80, porotos:120, cilantro:6, aceite:8, sal:2",
 ["Usa porotos ya cocidos.", "Corta el tomate en gajos y la cebolla en pluma (lávala con agua caliente).", "Mezcla con los porotos, cilantro, aceite y sal."],
 "Cena fresca con proteína vegetal."),
("salmon-plancha-ensalada", "Salmón a la plancha con ensalada de repollo", "cena", 2, 10, 8, "casera",
 "salmon:300, repollo:200, zanahoria:80, limon:15, aceite:6, sal:2",
 ["Ralla el repollo y la zanahoria; aliña con limón, aceite y sal.", "Cocina el salmón 4 minutos por lado.", "Sirve con la ensalada."], "Rico en omega 3."),
# ---------------- post-entreno ----------------
("batido-platano-avena-leche", "Batido de plátano, avena y leche", "postentreno", 1, 4, 0, "casera",
 "leche:300, platano:120, avena:30, yogur_griego:100",
 ["Licúa todo hasta que quede cremoso."], "Carbohidratos y proteína después de entrenar."),
]
