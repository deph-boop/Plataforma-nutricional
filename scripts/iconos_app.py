"""Dibuja los íconos de la app (plato blanco con hoja verde sobre fondo verde) en app/iconos/.
Uso: python3 scripts/iconos_app.py   (Pillow). Se dibuja a 1024 px y se achica, para bordes suaves."""
import math
from pathlib import Path
from PIL import Image, ImageDraw

VERDE, VERDE_OSC, BLANCO, PLATO = (47, 122, 62), (31, 92, 44), (255, 255, 255), (234, 244, 236)
DEST = Path(__file__).resolve().parent.parent / "app" / "iconos"

def dibuja(escala_plato=1.0):
    n = 1024; im = Image.new("RGB", (n, n), VERDE); d = ImageDraw.Draw(im)
    c = n / 2; r = 330 * escala_plato
    d.ellipse([c - r, c - r, c + r, c + r], fill=BLANCO)                 # plato
    r2 = r * 0.78; d.ellipse([c - r2, c - r2, c + r2, c + r2], fill=PLATO)  # fondo del plato
    # hoja: intersección de dos círculos, inclinada 45°
    L = r * 1.05; w = L * 0.36; R = (L * L / 4 + w * w) / (2 * w); ang = math.radians(-45)
    pts = []
    for lado in (1, -1):
        cy = lado * (R - w)                                                # centro del arco (eje local)
        a0 = math.asin((L / 2) / R)
        for k in range(61):
            t = -a0 + 2 * a0 * k / 60
            x, y = R * math.sin(t), cy - lado * R * math.cos(t)
            if lado == -1: x = -x
            pts.append((x, y))
    rot = [(c + x * math.cos(ang) - y * math.sin(ang), c + x * math.sin(ang) + y * math.cos(ang)) for x, y in pts]
    d.polygon(rot, fill=VERDE)
    a, b = (-L / 2 * 0.82, 0), (L / 2 * 0.95, 0)                           # nervio central
    seg = [(c + x * math.cos(ang) - y * math.sin(ang), c + x * math.sin(ang) + y * math.cos(ang)) for x, y in (a, b)]
    d.line(seg, fill=PLATO, width=int(r * 0.05))
    return im

def main():
    DEST.mkdir(parents=True, exist_ok=True)
    normal, mask = dibuja(), dibuja(0.8)                                    # "maskable": todo dentro del 80 % central
    for t in (180, 192, 512): normal.resize((t, t), Image.LANCZOS).save(DEST / f"icono-{t}.png", optimize=True)
    mask.resize((512, 512), Image.LANCZOS).save(DEST / "icono-maskable-512.png", optimize=True)
    print(sorted(p.name for p in DEST.glob("*.png")))

if __name__ == "__main__":
    main()
