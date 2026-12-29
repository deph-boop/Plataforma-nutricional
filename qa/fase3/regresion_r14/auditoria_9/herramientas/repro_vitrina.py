import sys, re, json, subprocess, pathlib
sys.path.insert(0, "/home/user/pn-p0/tests"); sys.path.insert(0, "/home/user/pn-p0")
src = pathlib.Path("/home/user/pn-p0/tests/test_db.py").read_text(encoding="utf-8")
html_path = pathlib.Path(sys.argv[1]); out = pathlib.Path(sys.argv[2]); out.mkdir(exist_ok=True)
import importlib.util
spec = importlib.util.spec_from_file_location("tdb", "/home/user/pn-p0/tests/test_db.py"); tdb = importlib.util.module_from_spec(spec); spec.loader.exec_module(tdb)
tdb.HTML = html_path
# copia de la función con captura de stderr
orig = subprocess.run
def run(*a, **k):
    k["check"] = False; r = orig(*a, **k)
    if r.returncode: print("STDERR:", r.stderr[-1500:]); raise SystemExit(1)
    return r
tdb.subprocess.run = run
try:
    tdb.test_app_recetario_vitrina(out); print("PASS")
except AssertionError as e: print("ASSERT", e)
