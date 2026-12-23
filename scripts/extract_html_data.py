#!/usr/bin/env python3
"""Extrae window.__DATOS del HTML de la app y lo guarda como archivos JSON separados.

Uso: python3 scripts/extract_html_data.py "app/Mi alimentacion v1.4.html" data/extracted
Luego: python3 scripts/audit_data.py data/extracted

Desde el 2026-12-14 el catálogo de alimentos ya no va dentro del HTML (MASTER_SPEC §66): si falta, se copia
app/datos/catalogo.json (la versión completa que usa la app), así build_db.py y las pruebas siguen igual.
"""
import json
import pathlib
import sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent)); import datos_app  # noqa: E402  (7.ª ronda)

MARK = "window.__DATOS="


def catalogo_app(html_path: str) -> list:
    """Catálogo de la app (app/datos/catalogo.json, junto al HTML)."""
    return json.loads((pathlib.Path(html_path).resolve().parent / "datos" / "catalogo.json").read_text(encoding="utf-8"))


def main(html_path: str, out_dir: str) -> None:
    text = datos_app.archivo_datos(html_path).read_text(encoding="utf-8")
    start = text.index(MARK) + len(MARK)
    obj, _end = json.JSONDecoder().raw_decode(text, start)
    if "catalogo.json" not in obj:
        obj = {"catalogo.json": catalogo_app(html_path), **obj}
    out = pathlib.Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    for name, value in obj.items():
        safe = name.replace("/", "__")
        (out / safe).write_text(json.dumps(value, ensure_ascii=False, indent=0), encoding="utf-8")
        size = len(value) if hasattr(value, "__len__") else 1
        print(f"{name}\t{type(value).__name__}\t{size}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
