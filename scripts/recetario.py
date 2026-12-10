"""Recetario completo en PDF: todas las recetas de la app con ingredientes (gramos) y preparación.

Lee las recetas de app/Mi alimentacion v1.4.html, arma un HTML imprimible y lo convierte a PDF con Playwright.
Uso: python3 scripts/recetario.py [salida.pdf]   (por omisión: recetario.pdf en la carpeta actual)
"""
import html as H, json, re, subprocess, sys, tempfile
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from exporta_recetas_fotos import HTML, recetas  # noqa: E402

MOMENTOS = [("desayuno", "Desayunos"), ("almuerzo", "Almuerzos"), ("cena", "Cenas"), ("ensalada", "Ensaladas"),
            ("colacion", "Colaciones"), ("postentreno", "Después de entrenar"), ("postre", "Postres")]

def nombre_ing(n):
    """'Pescado, atún, light, en agua' -> 'Pescado, atún' (las dos primeras partes del nombre del catálogo)."""
    partes = [p.strip() for p in n.split(",") if p.strip()]
    return ", ".join(partes[:2]) if partes else "?"

def gramos(g):
    if g is None: return "cantidad sin dato"
    g = float(g)
    return f"{g:.0f} g" if g >= 10 or g == int(g) else f"{g:.1f} g".replace(".", ",")

def main():
    salida = Path(sys.argv[1] if len(sys.argv) > 1 else "recetario.pdf").resolve()
    src = HTML.read_text(encoding="utf-8")
    cat = {m.group(1): m.group(2) for m in re.finditer(r'\{"i":"([^"]+)","n":"([^"]+)"', src)}
    alims = {m.group(1): m.group(2) for m in re.finditer(r'\{"id":"([^"]+)","nombre":"([^"]+)","cat"', src)}
    rs = recetas(src)
    e = H.escape
    grupos = {k: sorted([r for r in rs if r.get("momento") == k], key=lambda r: r["nombre"].lower()) for k, _ in MOMENTOS}
    otros = [r for r in rs if r.get("momento") not in grupos]
    if otros: grupos["otros"] = otros
    titulos = dict(MOMENTOS, otros="Otras")
    sin_ing = sum(1 for r in rs if not r.get("ing")); sin_pasos = sum(1 for r in rs if not r.get("pasos"))
    propuestas = sum(1 for r in rs if r.get("origen") == "propuesta-ia" and not r.get("revisada"))

    indice, cuerpo, k = [], [], 0
    for clave, lista in grupos.items():
        indice.append(f'<h3>{e(titulos[clave])} ({len(lista)})</h3><ol class="idx" start="{k + 1}">')
        cuerpo.append(f'<h2 class="seccion">{e(titulos[clave])} · {len(lista)} recetas</h2>')
        for r in lista:
            k += 1
            indice.append(f'<li><a href="#r{k}">{e(r["nombre"])}</a></li>')
            ings = "".join(f'<li>{e(nombre_ing(cat.get(i.get("ref")) or alims.get(i.get("alim")) or "?"))} — {gramos(i.get("g"))}</li>'
                           for i in r.get("ing", [])) or "<li>Sin ingredientes.</li>"
            pasos = "".join(f"<li>{e(p)}</li>" for p in r.get("pasos", [])) or "<li>Sin pasos escritos.</li>"
            tiempos = " · ".join(x for x in [(f'{r["porciones"]} porción' if r["porciones"] == 1 else f'{r["porciones"]} porciones') if r.get("porciones") else "",
                                             f'preparación {r["minPrep"]} min' if r.get("minPrep") is not None else "",
                                             f'cocción {r["minCoc"]} min' if r.get("minCoc") else ""] if x)
            marca = ' <span class="prop">propuesta sin revisar</span>' if r.get("origen") == "propuesta-ia" and not r.get("revisada") else ""
            cuerpo.append(f'<article id="r{k}"><h4>{k}. {e(r["nombre"])}{marca}</h4><div class="meta">{e(tiempos)}</div>'
                          + (f'<div class="nota">{e(r["nota"])}</div>' if r.get("nota") else "")
                          + f'<div class="cols"><div><b>Ingredientes</b> <span class="meta">(receta completa)</span><ul>{ings}</ul></div>'
                          + f'<div><b>Preparación</b><ol>{pasos}</ol></div></div></article>')
        indice.append("</ol>")

    doc = f"""<!doctype html><html lang="es"><meta charset="utf-8"><title>Recetario · Mi alimentación</title><style>
@page {{ size: A4; margin: 14mm 13mm 16mm; }}
body {{ font: 10pt/1.38 "DejaVu Sans", Arial, sans-serif; color: #1d1d1d; }}
h1 {{ font-size: 26pt; margin: 40mm 0 4mm; }} .portada p {{ font-size: 11pt; max-width: 150mm; }}
.portada {{ page-break-after: always; }} .indice {{ columns: 2; column-gap: 9mm; font-size: 8.4pt; page-break-after: always; }}
.indice h3 {{ font-size: 10.5pt; margin: 3mm 0 1mm; break-after: avoid; }} .idx {{ margin: 0; padding-left: 9mm; }}
a {{ color: inherit; text-decoration: none; }}
h2.seccion {{ page-break-before: always; font-size: 17pt; border-bottom: 2px solid #2d6a4f; color: #2d6a4f; padding-bottom: 2mm; }}
article {{ break-inside: avoid; border-bottom: 1px solid #ddd; padding: 2.5mm 0 3mm; }}
h4 {{ font-size: 11.5pt; margin: 0 0 .6mm; }} .meta {{ color: #666; font-size: 8.5pt; }}
.nota {{ font-style: italic; color: #444; font-size: 9pt; margin: .6mm 0; }}
.cols {{ display: grid; grid-template-columns: 38% 1fr; gap: 6mm; margin-top: 1.2mm; }}
ul, ol {{ margin: .6mm 0 0; padding-left: 5mm; }} li {{ margin-bottom: .4mm; }}
.prop {{ font-size: 7pt; font-weight: normal; color: #8a5a00; border: 1px solid #d9b46a; border-radius: 3px; padding: 0 1.2mm; vertical-align: middle; }}
</style><body>
<section class="portada"><h1>Recetario<br>Mi alimentación</h1>
<p><b>{len(rs)} recetas</b> con sus ingredientes y su preparación, ordenadas por momento del día y por nombre.</p>
<p>Las cantidades son para la receta completa (ver el número de porciones de cada una), en gramos de producto crudo.
Los nombres de los ingredientes vienen del catálogo nutricional de la app.</p>
<p>{propuestas} recetas están marcadas como <span class="prop">propuesta sin revisar</span>: se redactaron con ayuda de IA
y ninguna persona las ha revisado todavía. Revisa cantidades, tiempos y pasos antes de cocinarlas.</p>
<p class="meta">Generado el {date.today().strftime('%d-%m-%Y')} con scripts/recetario.py · {sin_ing} recetas sin ingredientes · {sin_pasos} sin pasos escritos.</p></section>
<section class="indice"><h2>Índice</h2>{''.join(indice)}</section>
{''.join(cuerpo)}</body></html>"""

    with tempfile.TemporaryDirectory() as tmp:
        pagina = Path(tmp) / "recetario.html"
        pagina.write_text(doc, encoding="utf-8")
        js = ("const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();"
              f"await p.goto({json.dumps(pagina.as_uri())});await p.pdf({{path:{json.dumps(str(salida))},format:'A4',printBackground:true,"
              "displayHeaderFooter:true,headerTemplate:'<span></span>',footerTemplate:'<div style=\"font-size:7pt;width:100%;text-align:center;color:#888\">"
              "Recetario Mi alimentación · página <span class=pageNumber></span> de <span class=totalPages></span></div>',"
              "margin:{top:'14mm',bottom:'16mm',left:'13mm',right:'13mm'}});await b.close();})();")
        subprocess.run(["node", "-e", js], check=True)
    print(f"{len(rs)} recetas · {sin_ing} sin ingredientes · {sin_pasos} sin pasos · {propuestas} propuestas sin revisar · "
          f"{salida} ({salida.stat().st_size // 1024} KB)")

if __name__ == "__main__":
    sys.exit(main())
