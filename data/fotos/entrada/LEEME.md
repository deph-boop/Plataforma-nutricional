# Fotos para importar

Sube aquí el .zip (o las imágenes sueltas) que te entregó ChatGPT. Al subirlo, GitHub corre solo
`scripts/importa_fotos.py` (flujo "Importar fotos de recetas"): cada imagen se reconoce por el N° de 4 dígitos al
inicio del nombre (0001_arroz-caldoso.png) o por el nombre exacto de la receta, se achica a 1000×800 y queda como
foto de su receta en la app. El archivo subido se borra de esta carpeta cuando termina, y la hoja de contacto
para revisar la tanda queda en `data/fotos/hojas/`. Las recetas que ya tienen foto no se cambian.
