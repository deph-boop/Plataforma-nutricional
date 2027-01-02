"""Auditoría 9 · bloque E (R20-AUD-23): copia las pruebas de qa/fase3/r14 a otra carpeta con las limpiezas ARTIFICIALES de
memoria neutralizadas (SEG_MEMO.clear(), COMPRA_MEMO = null, ASIG_MEMO = null). Si una prueba histórica pasara solo porque
vacía la memoria a mano, con esta copia fallaría.

Uso: python3 sin_memorias.py <carpeta-origen> <carpeta-destino>
Después: node qa/fase3/ronda14.mjs --r14=<carpeta-destino> --salida=X.json
"""
import os, re, shutil, sys

PATRONES = [
    re.compile(r'if\s*\(\s*typeof\s+(SEG_MEMO|ASIG_MEMO|COMPRA_MEMO|EXP_CACHE|ENVASE_CACHE)\s*!==\s*"undefined"\s*\)\s*'
               r'(?:SEG_MEMO\.clear\(\)|[A-Z_]+\s*=\s*null)'),
    re.compile(r'\bSEG_MEMO\.clear\(\)'),
    re.compile(r'\b(COMPRA_MEMO|ASIG_MEMO|EXP_CACHE|ENVASE_CACHE)\s*=\s*null\b'),
]

def neutraliza(txt):
    n = 0
    for p in PATRONES:
        txt, k = p.subn('void 0/*sin-memo*/', txt); n += k
    return txt, n

def main(org, dst):
    os.makedirs(dst, exist_ok=True); total = 0
    for f in sorted(os.listdir(org)):
        if not f.endswith('.mjs'): continue
        txt = open(os.path.join(org, f), encoding='utf-8').read()
        nuevo, n = neutraliza(txt); total += n
        open(os.path.join(dst, f), 'w', encoding='utf-8').write(nuevo)
        if n: print(f'{f}: {n}')
    print(f'total: {total}')

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
