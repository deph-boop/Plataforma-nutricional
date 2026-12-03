#!/usr/bin/env python3
"""Extrae window.__DATOS del HTML de la app y lo guarda como archivos JSON separados.

Uso: python3 scripts/extract_html_data.py "app/Mi alimentacion v1.4.html" data/extracted
Luego: python3 scripts/audit_data.py data/extracted
"""
import json
import pathlib
import sys

MARK = "window.__DATOS="


def main(html_path: str, out_dir: str) -> None:
    text = pathlib.Path(html_path).read_text(encoding="utf-8")
    start = text.index(MARK) + len(MARK)
    obj, _end = json.JSONDecoder().raw_decode(text, start)
    out = pathlib.Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    for name, value in obj.items():
        safe = name.replace("/", "__")
        (out / safe).write_text(json.dumps(value, ensure_ascii=False, indent=0), encoding="utf-8")
        size = len(value) if hasattr(value, "__len__") else 1
        print(f"{name}\t{type(value).__name__}\t{size}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
