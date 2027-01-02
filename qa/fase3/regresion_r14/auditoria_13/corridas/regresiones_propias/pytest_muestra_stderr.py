import sys, subprocess, importlib, traceback, tempfile, pathlib
sys.path.insert(0, "tests"); sys.path.insert(0, ".")
_run = subprocess.run
def run(*a, **k):
    chk = k.pop("check", False); r = _run(*a, **k)
    if r.returncode != 0:
        e = r.stderr if isinstance(r.stderr, str) else (r.stderr or b"").decode()
        print("   STDERR:", [l for l in e.splitlines() if "Error" in l][:2])
        if chk: raise subprocess.CalledProcessError(r.returncode, a[0], r.stdout, r.stderr)
    return r
subprocess.run = run
for spec in sys.argv[1:]:
    mod, fn = spec.split("::"); m = importlib.import_module(mod)
    f = getattr(m, fn); import inspect
    args = [pathlib.Path(tempfile.mkdtemp())] if "tmp_path" in inspect.signature(f).parameters else []
    print(fn)
    try: f(*args); print("   PASS")
    except Exception as ex: print("   FAIL", type(ex).__name__)
